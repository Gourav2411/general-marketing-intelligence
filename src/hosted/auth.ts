import { createRemoteJWKSet, jwtVerify } from "jose";
import type { HostedRole, Principal } from "./policy.js";

const strings=(value:unknown)=>Array.isArray(value)?value.filter((v):v is string=>typeof v==="string"):typeof value==="string"?value.split(/[ ,]+/).filter(Boolean):[];
const scopedId=(name:string,value:unknown)=>{if(typeof value!=="string"||!/^[a-zA-Z0-9_.-]{1,100}$/.test(value))throw new Error(`Token must include a valid ${name} claim`);return value};
export function createTokenVerifier(config:{issuer:string;audience:string;jwksUrl:string}){const jwks=createRemoteJWKSet(new URL(config.jwksUrl));return async(header:string|undefined):Promise<Principal>=>{if(!header?.startsWith("Bearer "))throw new Error("Missing bearer token");const {payload}=await jwtVerify(header.slice(7),jwks,{issuer:config.issuer,audience:config.audience,algorithms:["RS256","ES256"]});return {tenantId:scopedId("tenant_id",payload.tenant_id),accountId:scopedId("account_id",payload.account_id),actorId:scopedId("sub",payload.sub),roles:strings(payload.roles) as HostedRole[],sources:strings(payload.sources)};};}
