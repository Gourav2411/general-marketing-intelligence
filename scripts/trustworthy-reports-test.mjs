// Runs the built server the way a user does and checks that reports never pass off demo, won or thin evidence as something stronger.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {existsSync,mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

const root=mkdtempSync(join(tmpdir(),"gmi-trust-")),entry=resolve("dist/stdio.js");
const baseEnv=name=>({PATH:process.env.PATH,HOME:root,GMI_STATE_DIR:join(root,name),GMI_DATA_DIR:join(root,name,"data"),AI_PROVIDER:"none"});
const session=async(name,env,run)=>{const client=new Client({name:"trust",version:"1"});await client.connect(new StdioClientTransport({command:process.execPath,args:[entry],cwd:root,stderr:"inherit",env:{...baseEnv(name),...env}}));try{await run(async(tool,args={})=>{const result=await client.callTool({name:tool,arguments:args});return {text:result.content[0].text,isError:Boolean(result.isError)}})}finally{await client.close()}};
const cli=(name,...args)=>spawnSync(process.execPath,[entry,...args],{encoding:"utf8",timeout:20000,cwd:root,env:baseEnv(name)});
const demoPipeline=/6,180,000/;
try{
 const recent=new Date(Date.now()-5*86400000).toISOString().slice(0,10),crm=join(root,"crm.csv");
 writeFileSync(crm,`record_type,record_id,created_date,lifecycle_stage,opportunity_stage,campaign,first_touch_source,latest_touch_source,segment,pipeline_value,closed_won_revenue,is_won
opportunity,1,${recent},,proposal,A,x,x,Bakery,5000,0,false
opportunity,2,${recent},,closedwon,A,x,x,Bakery,3000,3000,true
opportunity,3,${recent},,Closed Lost,A,x,x,Bakery,7000,0,false
`);
 await Promise.all([
  session("demo",{},async call=>{
   const snapshot=await call("growth_snapshot");assert.match(snapshot.text,/Synthetic demo data only/);assert.match(snapshot.text,demoPipeline);
   assert.match((await call("diagnose_setup")).text,/DEMO DATA ONLY/);
   for(const [tool,args] of [["build_growth_bet",{segment:"Local bakery"}],["build_growth_bet",{opportunity:"Local bakery"}],["growth_snapshot",{segment:"Local bakery"}],["audit_paid_search",{segment:"Local bakery"}]]){const result=await call(tool,args);assert.ok(result.isError,`${tool} must reject an unknown selection`);assert.match(result.text,/Local bakery.*Enterprise/s)}
   assert.match((await call("build_growth_bet",{segment:"smb"})).text,/Growth Bet — SMB/);
   const [audit,review,budget,bet,brief]=(await Promise.all([call("audit_paid_search"),call("paid_performance_review"),call("budget_allocator",{incremental_budget:100000}),call("build_growth_bet",{segment:"Enterprise",budget:100000}),call("weekly_growth_brief")])).map(row=>row.text);
   for(const text of [audit,review])assert.match(text,/### Enterprise Workflow[\s\S]*?Run a controlled scale test[\s\S]*### Mid-Market Productivity[\s\S]*?Hold and validate/);
   for(const text of [budget,bet,brief]){assert.match(text,/\*\*Cap:\*\* \$18,000/);assert.match(text,/\*\*First tranche:\*\* \$4,500/);assert.match(text,/Stop rule:\*\* not set/);assert.doesNotMatch(text,/weekly release|weekly tranche/i)}
   assert.match(budget,/\$82,000 — Reserve/);
   const ruled=(await call("budget_allocator",{incremental_budget:10000,max_cost_per_sql:5000,maturity_days:30})).text;
   assert.match(ruled,/\*\*Cap:\*\* \$8,500/);assert.match(ruled,/baseline already breaches/);assert.match(ruled,/30 days after the first tranche is fully spent/);
   assert.match((await call("build_growth_bet",{segment:"Mid-Market"})).text,/do not add paid budget/);
   const experiment=async(bs,cs,bc,cc,extra={})=>(await call("experiment_review",{name:"T",baseline_spend:bs,current_spend:cs,baseline_conversions:bc,current_conversions:cc,...extra})).text;
   assert.match(await experiment(100,100,2,3),/Decision:\*\* INSUFFICIENT EVIDENCE/);
   assert.match(await experiment(1000,1000,100,115),/Decision:\*\* INSUFFICIENT EVIDENCE/);
   assert.match(await experiment(1000,1000,200,300),/Decision:\*\* SCALE CONTROLLED/);
   const partial=await experiment(1000,1000,200,250);assert.match(partial,/Decision:\*\* CONTINUE TEST/);assert.match(partial,/positive lift:\*\* Yes/);assert.match(partial,/Clears the 10\.0% target:\*\* Not established/);assert.match(partial,/independent Poisson counts and spend as fixed/);
   assert.match(await experiment(1000,1000,200,250,{success_threshold:0}),/Decision:\*\* SCALE CONTROLLED/);
   const fell=await experiment(1000,1000,300,200,{success_threshold:-.4});assert.match(fell,/Decision:\*\* INSUFFICIENT EVIDENCE/);assert.match(fell,/positive lift:\*\* No, it fell/);
   assert.match(await experiment(1000,1000,300,200),/Decision:\*\* ITERATE OR STOP/);
   assert.match(await experiment(1000,2000,200,600,{baseline_pipeline:1000,current_pipeline:1500}),/Decision:\*\* INSUFFICIENT EVIDENCE/);
   assert.match((await call("marketing_intelligence_router",{question:"Why did my organic traffic drop?"})).text,/google_search_console_report/);
   const option=(id,scores={})=>({id,name:`Option ${id}`,summary:"Summary",expected_upside:"Up",downside:"Down",risk_level:"low",reversibility:"high",...scores}),decide=async options=>(await call("create_marketing_decision",{question:"Which option?",diagnosis:"Unknown",objective:"Pipeline",candidate_strategies:options,expected_outcome:"Clarity",primary_metric:"SQLs",confidence:"LOW",review_window:"30 days",stop_rule:"breach",continue_rule:"hold",scale_rule:"lift"})).text;
   assert.match(await decide([option("a"),option("b")]),/Recommendation:\*\* insufficient_evidence/);
   const scored=await decide([option("a",{growth_score:.9,finance_score:.2}),option("b",{growth_score:.1,finance_score:.8})]);
   assert.match(scored,/2 supplied score\(s\) read by 4 of 9 lenses/);assert.match(scored,/tied/);
  }),
  session("missing",{DATA_MODE:"local"},async call=>{const {text}=await call("growth_snapshot");assert.match(text,/Synthetic demo data only.*DATA_MODE=local was requested/);assert.doesNotMatch(text,/supplied by the operator/)}),
  session("shared",{GENERIC_CRM_CSV:crm,GMI_DATA_MODE:"demo"},async call=>{const {text}=await call("growth_snapshot");assert.match(text,/imported files are turned off on this server/);assert.doesNotMatch(text,/import <folder>|DATA_MODE=local|6,180,000/)}),
  session("crm",{GENERIC_CRM_CSV:crm},async call=>{
   assert.match((await call("growth_snapshot")).text,/import <folder>.*DATA_MODE=local/);
   for(const tool of ["growth_snapshot","weekly_growth_brief","opportunity_radar","find_seo_opportunities"]){const {text}=await call(tool);assert.doesNotMatch(text,/6,180,000|Enterprise|No production data/,`${tool} mixed demo with connected data`);assert.match(text,/CRM open pipeline \| 5000\.00/)}
   const review=(await call("executive_growth_review")).text;assert.match(review,/Open pipeline observed: \*\*5000\.00/);assert.match(review,/revenue observed: \*\*3000\.00/);assert.doesNotMatch(review,/independent evaluator/i);
   assert.match((await call("audit_paid_search")).text,/connected sources \(Generic CRM CSV\) are not included/);
   assert.match((await call("diagnose_setup")).text,/Overall:\*\* READY/);
  })
 ]);
 const help=cli("cli","--help");assert.equal(help.status,0);assert.match(help.stdout,/import <folder>/);
 assert.equal(cli("cli","nonsense").status,1);
 const failed=cli("cli","import",join(root,"absent"));assert.equal(failed.status,1);assert.match(failed.stderr,/Missing required file/);assert.ok(!existsSync(join(root,"cli","data")));
 const imported=cli("cli","import",resolve("test-upload"));assert.equal(imported.status,0,imported.stderr);
 for(const file of ["search-console.csv","google-ads.csv","conversions.csv"])assert.ok(existsSync(join(imported.stdout.match(/Imported into (.+)/)[1],file)));
 await session("cli",{DATA_MODE:"local"},async call=>assert.match((await call("growth_snapshot")).text,/supplied by the operator/));
 await session("cli",{DATA_MODE:"local",GMI_DATA_MODE:"demo"},async call=>{const {text}=await call("growth_snapshot");assert.match(text,/Synthetic demo data only.*Imported CSV files are turned off/);assert.match(text,demoPipeline);assert.doesNotMatch(text,/supplied by the operator/)});
 const misspelt=spawnSync(process.execPath,[entry],{encoding:"utf8",timeout:20000,cwd:root,input:"",env:{...baseEnv("cli"),DATA_MODE:"local",GMI_DATA_MODE:"dmeo"}});assert.notEqual(misspelt.status,0);assert.match(misspelt.stderr,/GMI_DATA_MODE accepts only "demo"/);
 const {retrievePrecedents}=await import("../dist/intelligence/knowledge.js"),question="How should a B2B SaaS company expand enterprise adoption?";
 assert.deepEqual(retrievePrecedents(question,5,undefined,{objective:undefined,industry:undefined}),retrievePrecedents(question));
}finally{rmSync(root,{recursive:true,force:true})}
console.log("✓ data labels, open pipeline, selections, paid decisions, experiments, scoring, routing and import commands");
