import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { EncryptedCredentialStore } from "../dist/hosted/credentials.js";
import { authorizeTool, credentialsForSources, hostedToolPolicies } from "../dist/hosted/policy.js";
import { loadHostedConfig } from "../dist/hosted/config.js";
const directory=mkdtempSync(join(tmpdir(),"gmi-hosted-")),store=new EncryptedCredentialStore(directory,randomBytes(32).toString("base64"));
store.put({tenantId:"tenant-a",allowedSources:["gsc"],credentials:{TOKEN:"secret-a"}});
store.put({tenantId:"tenant-b",allowedSources:["ga4"],credentials:{TOKEN:"secret-b"}});
assert.equal(store.get("tenant-a")?.credentials.TOKEN,"secret-a");
assert.equal(store.get("tenant-b")?.credentials.TOKEN,"secret-b");
assert.deepEqual(credentialsForSources({GSC_SITE_URL:"gsc",GA4_PROPERTY_ID:"ga4",CURRENCY_CODE:"USD"},["gsc"]),{GSC_SITE_URL:"gsc",CURRENCY_CODE:"USD"});
assert.deepEqual(credentialsForSources({MCP_ACCESS_MODE:"read_write",MCP_ACTION_POLICY_FILE:"/unsafe",UNKNOWN_SECRET:"secret"},["gsc"]),{});
assert.deepEqual(credentialsForSources({MCP_ACCESS_MODE:"draft_only"},["actions"]),{MCP_ACCESS_MODE:"draft_only"});
const principal=(roles,sources)=>({tenantId:"tenant-a",accountId:"account-a",actorId:"u",roles,sources});
assert.throws(()=>authorizeTool(principal(["viewer"],["gsc"]),"ga4_acquisition_report",["gsc"]));
assert.deepEqual(authorizeTool(principal(["viewer"],["gsc"]),"google_search_console_report",["gsc"]),["gsc"]);
assert.throws(()=>authorizeTool(principal(["viewer"],["gsc"]),"preview_marketing_action",["gsc"]));
assert.throws(()=>authorizeTool(principal(["viewer"],["actions"]),"preview_marketing_action",["actions"]),/Analyst role required/);
assert.throws(()=>authorizeTool(principal(["analyst"],["actions"]),"execute_approved_action",["actions"]),/Admin role required/);
assert.deepEqual(authorizeTool(principal(["admin"],["actions"]),"execute_approved_action",["actions"]),["actions"]);
assert.throws(()=>authorizeTool(principal(["admin"],[]),"future_unreviewed_tool",[]),/not approved/);
const index=readFileSync(new URL("../src/index.ts",import.meta.url),"utf8"),registered=[...index.matchAll(/server\.registerTool\("([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual(registered.filter(name=>!hostedToolPolicies[name]),[],"Every registered MCP tool must have an explicit hosted policy");
const hostedEnv={HOSTED_PUBLIC_URL:"http://127.0.0.1:3000",HOSTED_ALLOWED_ORIGINS:"http://localhost:3000",HOSTED_ISSUER:"http://identity.local",HOSTED_AUDIENCE:"gmi",HOSTED_JWKS_URL:"http://identity.local/jwks",HOSTED_ENCRYPTION_KEY:randomBytes(32).toString("base64"),HOSTED_DATA_DIR:join(directory,"runtime")};
const config=loadHostedConfig(hostedEnv);assert.ok(config.allowedHosts.has("127.0.0.1:3000"));assert.equal(config.maxBodyBytes,1_000_000);
assert.throws(()=>loadHostedConfig({...hostedEnv,NODE_ENV:"production"}),/HTTPS/);
assert.equal(store.revoke("tenant-a"),true);
assert.ok(store.get("tenant-a")?.revokedAt);
import { withScopedCredentials } from "../dist/hosted/scopedEnv.js";
process.env.HUBSPOT_ACCESS_TOKEN = "fixture-host";
process.env.GOOGLE_APPLICATION_CREDENTIALS = "/fixture/host.json";
await assert.rejects(withScopedCredentials({HUBSPOT_ACCESS_TOKEN:"fixture-account"}, directory, async () => {
  assert.equal(process.env.HUBSPOT_ACCESS_TOKEN, "fixture-account");
  assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
  throw new Error("fixture failure");
}), /fixture failure/);
await withScopedCredentials({}, directory, async () => {
  assert.equal(process.env.HUBSPOT_ACCESS_TOKEN, undefined);
  assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
});
assert.equal(process.env.HUBSPOT_ACCESS_TOKEN, "fixture-host");
assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, "/fixture/host.json");
await withScopedCredentials({GOOGLE_APPLICATION_CREDENTIALS:"/fixture/account.json", GOOGLE_SERVICE_ACCOUNT_JSON:"{}"}, directory, async () => {
  assert.equal(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS,"utf8"),"{}");
});
assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, "/fixture/host.json");
import {writeFileSync} from "node:fs";
import {loadActionPolicy} from "../dist/actions/policy.js";
const policyPath=join(directory,"operator.json");
process.env.MCP_ACTION_POLICY_FILE=policyPath;
for(const [operator,tenant,expected] of [["read_only","read_write","read_only"],["read_write","draft_only","draft_only"],["read_write","read_write","read_write"]]){
  writeFileSync(policyPath,JSON.stringify({version:1,mode:operator,approvalTtlMinutes:5,sources:{hubspot:{read:true,draft:true,write:false}}}));
  await withScopedCredentials({MCP_ACCESS_MODE:tenant},directory,async()=>{
    const policy=loadActionPolicy();
    assert.equal(policy.mode,expected);
    assert.equal(policy.sources.hubspot.write,false);
    assert.equal(policy.sources.hubspot.draft,expected!=="read_only");
  });
}
console.log("Hosted credential and policy checks passed.");
