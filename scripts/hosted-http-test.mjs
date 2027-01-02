import assert from "node:assert/strict";
import {createServer, request} from "node:http";
import {once} from "node:events";
import {spawn} from "node:child_process";
import {randomBytes} from "node:crypto";
import {mkdtempSync, writeFileSync, rmSync, readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {generateKeyPair, exportJWK, SignJWT} from "jose";
import {EncryptedCredentialStore} from "../dist/hosted/credentials.js";

const dir=mkdtempSync(join(tmpdir(),"gmi-http-"));
const {publicKey,privateKey}=await generateKeyPair("RS256");
const jwk=await exportJWK(publicKey);
const keys=createServer((_,res)=>res.end(JSON.stringify({keys:[{...jwk,kid:"fixture"}]})));
await keys.listen(0,"127.0.0.1");
await once(keys,"listening");
const issuer=`http://127.0.0.1:${keys.address().port}/`;
const probe=createServer();
probe.listen(0,"127.0.0.1");
await once(probe,"listening");
const port=probe.address().port;
await new Promise(resolve=>probe.close(resolve));
const key=randomBytes(32).toString("base64");
const store=new EncryptedCredentialStore(join(dir,"credentials"),key);
const sources=["crm_csv","paid_media_csv","crm_api","snapshots","gsc","ga4"];
const tokens={};
for(const tenant of ["alpha","beta"]){
  const csv=join(dir,tenant+".csv");
  writeFileSync(csv,"record_type,record_id,created_date,lifecycle_stage,opportunity_stage,campaign,first_touch_source,latest_touch_source,segment,pipeline_value,closed_won_revenue,is_won\nopportunity,1,2024-01-04,sql,open,marker-"+tenant+",search,search,b2b,100,0,false\n");
  store.put({tenantId:tenant,allowedSources:sources,credentials:{GENERIC_CRM_CSV:csv}});
  tokens[tenant]=await new SignJWT({tenant_id:tenant,account_id:"default",roles:["viewer"],sources})
    .setProtectedHeader({alg:"RS256",kid:"fixture"}).setIssuer(issuer).setAudience("gmi").setSubject("tester").setExpirationTime("5m").sign(privateKey);
}
writeFileSync(join(dir,"snapshot-host.json"),JSON.stringify({generatedAt:"host-marker",evidence:[],opportunities:[]}));
for(const file of ["search-console.csv","google-ads.csv","conversions.csv"]){
  writeFileSync(join(dir,file),"segment,estimated_pipeline\nprivate-operator-marker,99999999\n");
}
const child=spawn(process.execPath,["dist/hosted.js"],{env:{PATH:process.env.PATH,HOME:dir,
  DATA_MODE:"local",GMI_DATA_MODE:"local",GMI_DATA_DIR:dir,
  HOSTED_RATE_LIMIT_PER_MINUTE:"10",
  HOSTED_PUBLIC_URL:"https://gmi.example.com",HOSTED_PORT:String(port),HOSTED_DATA_DIR:dir,
  HOSTED_ALLOWED_ORIGINS:"https://gmi.example.com",HOSTED_ISSUER:issuer,HOSTED_AUDIENCE:"gmi",
  HOSTED_JWKS_URL:issuer+"keys",HOSTED_ENCRYPTION_KEY:key,HOSTED_MAX_BODY_BYTES:"1024",MARKETING_SNAPSHOT_DIR:dir
},stdio:["ignore","ignore","inherit"]});
function call(tenant,name,args,host="gmi.example.com"){
  return new Promise((resolve,reject)=>{
    const req=request({hostname:"127.0.0.1",port,path:"/mcp",method:"POST",headers:{
      host,authorization:"Bearer "+tokens[tenant],accept:"application/json, text/event-stream","content-type":"application/json"
    }},res=>{
      let body="";
      res.on("data",chunk=>{body+=chunk});
      res.on("end",()=>resolve({status:res.statusCode,body}));
    });
    req.on("error",reject);
    req.setTimeout(5000,()=>req.destroy(new Error("HTTP timeout")));
    req.write(JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}}));
    req.end();
  });
}
try{
  for(let attempt=0;attempt<100;attempt++){
    if(child.exitCode!==null)throw new Error("Hosted process exited during startup");
    if(await new Promise(resolve=>request({hostname:"127.0.0.1",port,path:"/readyz",headers:{host:"gmi.example.com"}},res=>{
      res.resume();
      resolve(res.statusCode===200);
    }).on("error",()=>resolve(false)).end()))break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  const dates={start_date:"2024-01-01",end_date:"2024-01-31"};
  const snapshot=await call("beta","growth_snapshot",{include_live_google:false});
  assert.equal(snapshot.status,200);
  assert.match(snapshot.body,/6,180,000/);
  assert.doesNotMatch(snapshot.body,/private-operator-marker/);
  for(const tenant of ["alpha","beta"]){
    const report=await call(tenant,"generic_crm_csv_report",dates);
    assert.equal(report.status,200);
    assert.match(report.body,new RegExp("marker-"+tenant));
  }
  for(const [name,arg] of [["generic_crm_csv_report","path"],["paid_media_csv_report","path"],["generic_crm_api_report","config_path"]]){
    const denied=await call("beta",name,{[arg]:join(dir,"alpha.csv")});
    assert.equal(denied.status,403);
    assert.doesNotMatch(denied.body,/marker-alpha/);
  }
  const history=await call("beta","snapshot_history",{});
  assert.equal(history.status,200);
  assert.equal(JSON.parse(history.body).result.isError??false,false);
  assert.doesNotMatch(history.body,/host-marker|snapshot-host/);
  assert.equal((await call("beta","snapshot_history",{},"invalid.example")).status,403);
  assert.equal((await call("beta","snapshot_history",{padding:"x".repeat(2000)})).status,413);
  for(let i=0;i<120;i++){
    const response=await call("beta","snapshot_history",{padding:"x".repeat(2000)});
    if(response.status===429) break;
    assert.equal(response.status,413);
  }
  assert.equal((await call("beta","snapshot_history",{})).status,429);
  const events=readFileSync(join(dir,"audit","events.jsonl"),"utf8");
  assert.match(events,/ingress_limit/);
  for(const reason of ["host","body_limit","path_override"])assert.ok(events.includes(JSON.stringify({reason}).slice(1,-1)));
  assert.doesNotMatch(events,/alpha\.csv|marker-alpha|snapshot-host/);
  console.log("Two-tenant hosted HTTP checks passed.");
}finally{
  child.kill();
  if(child.exitCode===null && !child.signalCode) await once(child,"exit");
  keys.close();
  rmSync(dir,{recursive:true,force:true});
}
