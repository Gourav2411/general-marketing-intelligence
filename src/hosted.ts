#!/usr/bin/env node
import { createHash, randomUUID } from "node:crypto";
import { join } from "node:path";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import "./hosted/demoOnly.js";
import { AuditLog } from "./hosted/audit.js";
import { createTokenVerifier } from "./hosted/auth.js";
import { EncryptedCredentialStore } from "./hosted/credentials.js";
import { authorizeTool, credentialsForSources } from "./hosted/policy.js";
import { withScopedCredentials } from "./hosted/scopedEnv.js";
import { loadHostedConfig } from "./hosted/config.js";
import { emitTelemetry } from "./observability/telemetry.js";

const {createMarketingServer}=await import("./index.js");
const config=loadHostedConfig(),{port,publicUrl,dataDir,allowedOrigins}=config,maxRequests=config.rateLimitPerMinute,issuer=config.issuer;
const store=new EncryptedCredentialStore(join(dataDir,"credentials"),config.encryptionKey,config.retentionDays);
delete process.env.HOSTED_ENCRYPTION_KEY;
const audit=new AuditLog(join(dataDir,"audit","events.jsonl"));
const verify=createTokenVerifier({issuer,audience:config.audience,jwksUrl:config.jwksUrl});
const buckets=new Map<string,{minute:number;count:number}>(),app=express();
const reject=(res:any,status:number,message:string,requestId:string)=>res.status(status).json({jsonrpc:"2.0",error:{code:-32000,message,data:{requestId}},id:null});
const toolCalls=(body:any):string[]=>{const messages=Array.isArray(body)?body:[body];return messages.filter(value=>value?.method==="tools/call"&&typeof value?.params?.name==="string").map(value=>value.params.name)};
const protectedResource=(_req:any,res:any)=>res.json({resource:`${publicUrl}/mcp`,authorization_servers:[issuer],bearer_methods_supported:["header"],scopes_supported:["marketing:read"]});

app.use((req:any,res:any,next:()=>void)=>{
  if(!config.allowedHosts.has(req.header("host"))) {
    const requestId=randomUUID();
    audit.write({requestId,tenantId:"unknown",actorId:"unknown",action:"mcp_request",outcome:"denied",reason:"host"});
    return reject(res,403,"Host is not allowed",requestId);
  }
  next();
});
// Bound unauthenticated work before parsing or checking tokens. Keep the
// per-principal quota below for clients that share a reverse proxy.
app.use("/mcp",rateLimit({
  windowMs: 60_000,
  limit: Math.max(120, maxRequests * 10),
  legacyHeaders: false,
  standardHeaders: "draft-7",
  handler: (_req, res) => {
    const requestId=randomUUID();
    audit.write({requestId,tenantId:"unknown",actorId:"unknown",action:"mcp_request",outcome:"denied",reason:"ingress_limit"});
    return reject(res,429,"Request limit exceeded",requestId);
  }
}));
app.use("/mcp",express.json({limit:config.maxBodyBytes}));
app.use((error:any,_req:any,res:any,_next:unknown)=>{
  const large=error?.type==="entity.too.large";
  const requestId=randomUUID();
  audit.write({requestId,tenantId:"unknown",actorId:"unknown",action:"mcp_request",outcome:"denied",reason:large?"body_limit":"invalid_body"});
  return reject(res,large?413:400,large?"Request body is too large":"Invalid request body",requestId);
});
app.get("/healthz",(_req:any,res:any)=>res.json({status:"ok",transport:"streamable-http",credentialStoreVersion:1}));
app.get("/readyz",(_req:any,res:any)=>res.json({status:"ready",transport:"streamable-http",credentialStoreVersion:1,policy:"explicit-allowlist"}));
app.get("/.well-known/oauth-protected-resource",protectedResource);
app.get("/.well-known/oauth-protected-resource/mcp",protectedResource);
app.all("/mcp",async(req:any,res:any)=>{
  const requestId=randomUUID(),started=Date.now(),origin=req.header("origin"),host=req.header("host"),contentLength=Number(req.header("content-length")??0);
  res.setHeader("X-Request-Id",requestId);
  if(!host||!config.allowedHosts.has(host)){audit.write({requestId,tenantId:"unknown",actorId:"unknown",action:"mcp_request",outcome:"denied",reason:"host"});return reject(res,403,"Host is not allowed",requestId)}
  if(origin&&!allowedOrigins.has(origin)){audit.write({requestId,tenantId:"unknown",actorId:"unknown",action:"mcp_request",outcome:"denied",reason:"origin"});return reject(res,403,"Origin is not allowed",requestId)}
  if(!Number.isFinite(contentLength)||contentLength>config.maxBodyBytes)return reject(res,413,"Request body is too large",requestId);
  let principal;
  try{principal=await verify(req.header("authorization"))}catch{audit.write({requestId,tenantId:"unknown",actorId:"unknown",action:"mcp_request",outcome:"denied",reason:"authentication"});res.setHeader("WWW-Authenticate",`Bearer resource_metadata=\"${publicUrl}/.well-known/oauth-protected-resource/mcp\"`);return reject(res,401,"Invalid or missing access token",requestId)}
  const minute=Math.floor(Date.now()/60000),key=`${principal.tenantId}:${principal.actorId}`,bucket=buckets.get(key);
  if(bucket?.minute===minute){bucket.count++;if(bucket.count>maxRequests){res.setHeader("Retry-After",String(60-new Date().getSeconds()));audit.write({requestId,tenantId:principal.tenantId,actorId:principal.actorId,action:"mcp_request",outcome:"denied",reason:"rate_limit"});return reject(res,429,"Rate limit exceeded",requestId)}}else buckets.set(key,{minute,count:1});
  const tenant=store.get(principal.tenantId);
  if(!tenant||tenant.revokedAt){audit.write({requestId,tenantId:principal.tenantId,actorId:principal.actorId,action:"mcp_request",outcome:"denied",reason:"credentials unavailable or revoked"});return reject(res,403,"Tenant credentials are unavailable or revoked",requestId)}
  try{
    const authorized=toolCalls(req.body).map(tool=>({tool,sources:authorizeTool(principal,tool,tenant.allowedSources)}));
    for(const message of Array.isArray(req.body)?req.body:[req.body]){
      const args=message?.params?.arguments;
      if(message?.method==="tools/call" && args && (Object.hasOwn(args,"path")||Object.hasOwn(args,"config_path"))){
        audit.write({requestId,tenantId:principal.tenantId,actorId:principal.actorId,action:"mcp_request",outcome:"denied",reason:"path_override"});
        return reject(res,403,"Hosted tools require operator-configured paths",requestId);
      }
    }
    for(const {tool,sources} of authorized) audit.write({requestId,tenantId:principal.tenantId,actorId:principal.actorId,action:`tool:${tool}`,source:sources.join(","),outcome:"allowed"});
    if(req.method!=="POST")return reject(res,405,"Stateless hosted mode accepts POST only",requestId);
    const effectiveSources=principal.sources.filter(source=>tenant.allowedSources.includes(source));
    const tenantDirectory=join(dataDir,"tenants",createHash("sha256").update(principal.tenantId).digest("hex"),createHash("sha256").update(principal.accountId).digest("hex"));
    const credentials={...credentialsForSources(tenant.credentials,effectiveSources),MARKETING_TENANT_ID:principal.tenantId,MARKETING_ACCOUNT_ID:principal.accountId,GMI_STATE_DIR:tenantDirectory,MCP_ACTION_DIR:join(tenantDirectory,"actions"),MARKETING_DRAFT_DIR:join(tenantDirectory,"drafts"),MARKETING_TELEMETRY_FILE:join(tenantDirectory,"telemetry","events.jsonl")};
    const result=await withScopedCredentials(credentials,join(dataDir,"runtime"),async()=>{const server=createMarketingServer(),transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});await server.connect(transport);try{await transport.handleRequest(req,res,req.body)}finally{await transport.close();await server.close()}});emitTelemetry("hosted_request",{requestId,tenantId:principal.tenantId,actorId:principal.actorId,status:"ok",durationMs:Date.now()-started});return result;
  }catch(error){const reason=error instanceof Error?error.message:"unknown";audit.write({requestId,tenantId:principal.tenantId,actorId:principal.actorId,action:"mcp_request",outcome:"error",reason});emitTelemetry("hosted_request",{requestId,tenantId:principal.tenantId,actorId:principal.actorId,status:"error",durationMs:Date.now()-started,errorType:error instanceof Error?error.name:"unknown"});if(!res.headersSent)return reject(res,403,reason,requestId)}
});

const bindAddress=process.env.HOSTED_BIND_ADDRESS==="0.0.0.0"?"0.0.0.0":"127.0.0.1";
const listener=app.listen(port,bindAddress,(error:any)=>{if(error)throw error;console.error("General Marketing Intelligence hosted MCP listening")});
const shutdown=(signal:string)=>{console.error(`Received ${signal}; stopping hosted MCP`);listener.close((error?:Error)=>process.exit(error?1:0));setTimeout(()=>process.exit(1),10_000).unref()};
process.once("SIGTERM",()=>shutdown("SIGTERM"));process.once("SIGINT",()=>shutdown("SIGINT"));
