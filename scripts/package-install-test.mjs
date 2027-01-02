// Packs the npm tarball, installs it in an empty project and runs the published
// executable, so files missing from the package fail here and not for users.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

const manifest=JSON.parse(readFileSync("package.json","utf8")),server=JSON.parse(readFileSync("server.json","utf8"));
assert.equal(server.name,manifest.mcpName,"server.json name must match package.json mcpName");
const owner=manifest.repository.url.match(/github\.com\/([^/]+)\//)[1];
assert.ok(manifest.mcpName.startsWith(`io.github.${owner}/`),"The MCP Registry namespace must match the GitHub login, including its case");
assert.equal(server.version,manifest.version);
for(const entry of server.packages){assert.equal(entry.identifier,manifest.name);assert.equal(entry.version,manifest.version)}

const root=mkdtempSync(join(tmpdir(),"gmi-package-")),project=join(root,"project"),home=join(root,"home");
for(const path of [project,home])mkdirSync(path);
try{
 const [packed]=JSON.parse(execFileSync("npm",["pack","--json","--ignore-scripts","--pack-destination",root],{encoding:"utf8"}));
 const files=packed.files.map(file=>file.path);
 // data/ also holds private imports and snapshots, so only the demo files may ship.
 assert.deepEqual(files.filter(file=>file.startsWith("data/")).sort(),["data/conversions.csv","data/google-ads.csv","data/search-console.csv"]);
 assert.deepEqual(files.filter(file=>/(^|\/)\.env|\.sqlite$|service-account/i.test(file)),[]);
 writeFileSync(join(project,"package.json"),JSON.stringify({private:true}));
 execFileSync("npm",["install","--omit=dev","--no-audit","--no-fund","--prefer-offline",join(root,packed.filename)],{cwd:project,stdio:["ignore","ignore","inherit"]});
 const transport=new StdioClientTransport({command:join(project,"node_modules",".bin",manifest.name),cwd:project,stderr:"inherit",env:{PATH:process.env.PATH,HOME:home}});
 const client=new Client({name:"gmi-package-test",version:"1.0.0"});await client.connect(transport);
 assert.equal(client.getServerVersion().version,manifest.version);
 assert.ok((await client.listTools()).tools.length>0);
 for(const [name,args] of [["growth_snapshot",{}],["weekly_growth_brief",{}],["build_growth_bet",{segment:"Enterprise"}],["retrieve_marketing_precedents",{question:"How should a B2B SaaS company validate demand?"}],["inspect_account_learning",{}],["connection_status",{}],["diagnose_setup",{}]]){
  const result=await client.callTool({name,arguments:args});assert.ok(!result.isError,`${name} failed from the installed package`);
 }
 await client.close();
 const imported=execFileSync(join(project,"node_modules",".bin",manifest.name),["import",resolve("test-upload")],{cwd:project,encoding:"utf8",env:{PATH:process.env.PATH,HOME:home}});
 assert.ok(imported.includes(join(home,".general-marketing-intelligence","data")),"npm imports must be stored outside the package");
}finally{rmSync(root,{recursive:true,force:true})}
console.log("Packed npm install, registry identity and packaged tool checks passed.");
