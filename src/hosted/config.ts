import {accessSync,constants,mkdirSync} from "node:fs";
import {resolve} from "node:path";
import {z} from "zod";

const positiveInt=z.coerce.number().int().positive();
const envSchema=z.object({
 HOSTED_PUBLIC_URL:z.string().url(),HOSTED_ALLOWED_ORIGINS:z.string().min(1),HOSTED_ALLOWED_HOSTS:z.string().optional(),
 HOSTED_ISSUER:z.string().url(),HOSTED_AUDIENCE:z.string().min(1),HOSTED_JWKS_URL:z.string().url(),HOSTED_ENCRYPTION_KEY:z.string().min(1),
 HOSTED_DATA_DIR:z.string().default(".hosted-data"),HOSTED_PORT:z.coerce.number().int().min(1).max(65535).default(3000),
 HOSTED_RATE_LIMIT_PER_MINUTE:positiveInt.default(60),HOSTED_RETENTION_DAYS:z.coerce.number().int().min(0).max(3650).default(30),
 HOSTED_MAX_BODY_BYTES:positiveInt.max(10_000_000).default(1_000_000),NODE_ENV:z.string().optional()
});

const csv=(value:string)=>[...new Set(value.split(",").map(item=>item.trim()).filter(Boolean))];
const secureUrl=(name:string,value:string,production:boolean)=>{const url=new URL(value);if(production&&url.protocol!=="https:")throw new Error(`${name} must use HTTPS in production`);return url};
export function loadHostedConfig(env:NodeJS.ProcessEnv=process.env){
 const parsed=envSchema.safeParse(env);if(!parsed.success)throw new Error(`Invalid hosted configuration: ${parsed.error.issues.map(issue=>`${issue.path.join(".")}: ${issue.message}`).join("; ")}`);
 const value=parsed.data,production=value.NODE_ENV==="production",publicUrl=secureUrl("HOSTED_PUBLIC_URL",value.HOSTED_PUBLIC_URL,production),issuer=secureUrl("HOSTED_ISSUER",value.HOSTED_ISSUER,production),jwks=secureUrl("HOSTED_JWKS_URL",value.HOSTED_JWKS_URL,production),allowedOrigins=csv(value.HOSTED_ALLOWED_ORIGINS);
 for(const origin of allowedOrigins){const parsedOrigin=secureUrl("HOSTED_ALLOWED_ORIGINS",origin,production);if(parsedOrigin.origin!==origin)throw new Error("HOSTED_ALLOWED_ORIGINS entries must be origins without a path");}
 const allowedHosts=new Set(csv(value.HOSTED_ALLOWED_HOSTS??publicUrl.host));allowedHosts.add(publicUrl.host);
 const dataDir=resolve(value.HOSTED_DATA_DIR);mkdirSync(dataDir,{recursive:true,mode:0o700});accessSync(dataDir,constants.R_OK|constants.W_OK);
 return {publicUrl:publicUrl.toString().replace(/\/$/,""),issuer:issuer.toString(),jwksUrl:jwks.toString(),audience:value.HOSTED_AUDIENCE,encryptionKey:value.HOSTED_ENCRYPTION_KEY,dataDir,port:value.HOSTED_PORT,rateLimitPerMinute:value.HOSTED_RATE_LIMIT_PER_MINUTE,retentionDays:value.HOSTED_RETENTION_DAYS,maxBodyBytes:value.HOSTED_MAX_BODY_BYTES,allowedOrigins:new Set(allowedOrigins),allowedHosts,production};
}
export type HostedConfig=ReturnType<typeof loadHostedConfig>;
