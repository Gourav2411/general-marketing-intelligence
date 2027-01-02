import assert from "node:assert/strict";
import {createServer, request} from "node:http";
import {once} from "node:events";
import {spawn} from "node:child_process";
import {randomBytes} from "node:crypto";
import {mkdtempSync, writeFileSync, rmSync} from "node:fs";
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
  writeFileSync(csv,"record_type,record_id,created_date,lifecycle_stage,opportunity_stage,campaign,first_touch_source,latest_touch_source,segment,pipeline_value,closed_won_revenue,is_won\nopportunity,1,2026-12-20,sql,open,marker-"+tenant+",search,search,b2b,"+(tenant==="alpha"?1111:2222)+",0,false\n");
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

  const names=["growth_snapshot","weekly_growth_brief","opportunity_radar","find_seo_opportunities"];
  const calls=[];for(let r=0;r<3;r++)for(const name of names)for(const tenant of ["alpha","beta"])calls.push([name,tenant]);
  const out=await Promise.all(calls.map(([name,tenant])=>call(tenant,name,{live_days:365})));
  const bad=[];
  out.forEach((res,i)=>{const [name,tenant]=calls[i],mine=tenant==="alpha"?"1111":"2222",other=tenant==="alpha"?"2222":"1111";
    const check=(ok,why)=>{if(!ok)bad.push(tenant+" "+name+": "+why)};
    check(res.status===200&&!JSON.parse(res.body).result?.isError,"error "+res.status);
    check(/Connected sources: Generic CRM CSV/.test(res.body),"source not named");
    check(!/6,180,000|private-operator-marker|99999999/.test(res.body),"demo or operator rows present");
    check(res.body.includes(mine),"own pipeline missing");check(!res.body.includes(other),"OTHER TENANT DATA")});
  assert.deepEqual(bad,[]);
  const off=await call("alpha","growth_snapshot",{include_live_google:false});
  assert.equal(off.status,200);
  const demo=JSON.parse(off.body).result.content[0].text;
  assert.match(demo,/Synthetic demo data only/);
  assert.doesNotMatch(demo,/private-operator-marker|1111|2222/);
  console.log("24 concurrent connected calls and explicit demo isolation passed.");
}finally{
  child.kill();
  if(child.exitCode===null && !child.signalCode) await once(child,"exit");
  keys.close();
  rmSync(dir,{recursive:true,force:true});
}
