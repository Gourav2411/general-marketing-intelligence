import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parse } from "csv-parse/sync";
import { localDataDirectory, localFiles } from "./files.js";

type LocalFile=typeof localFiles[number];
type Row=Record<string,string>;
const specs:Record<LocalFile,{required:string[];numeric:string[]}>={
 "search-console.csv":{required:["query","landing_page","segment","impressions","clicks","ctr","average_position","current_period","previous_period","commercial_intent"],numeric:["impressions","clicks","ctr","average_position","current_period","previous_period"]},
 "google-ads.csv":{required:["campaign","segment","keyword_or_theme","spend","impressions","clicks","cpc","leads","mqls","sqls","estimated_pipeline","landing_page"],numeric:["spend","impressions","clicks","cpc","leads","mqls","sqls","estimated_pipeline"]},
 "conversions.csv":{required:["source","campaign","landing_page","segment","leads","mqls","sqls","opportunities","estimated_pipeline"],numeric:["leads","mqls","sqls","opportunities","estimated_pipeline"]}
};
const allowedIntent=new Set(["low","medium","high"]);
const fail=(file:string,row:number,message:string):never=>{throw new Error(`${file} row ${row}: ${message}`)};
function validate(file:LocalFile,row:Row,line:number){
 const above=(a:string,b:string)=>Number(row[a])>Number(row[b]);
 for(const column of specs[file].numeric){const value=row[column];if(value===""||!Number.isFinite(Number(value))||Number(value)<0)fail(file,line,`${column} must be a non-negative number`)}
 if(!row.segment)fail(file,line,"segment must not be empty");
 if(file==="search-console.csv"){
  if(!allowedIntent.has(row.commercial_intent))fail(file,line,"commercial_intent must be low, medium or high");
  if(Number(row.ctr)>1)fail(file,line,"ctr must be between 0 and 1");
 }
 if(file!=="conversions.csv"&&above("clicks","impressions"))fail(file,line,"clicks cannot exceed impressions");
 if(file==="google-ads.csv"&&(above("mqls","leads")||above("sqls","mqls")))fail(file,line,"funnel counts must satisfy leads ≥ mqls ≥ sqls");
 if(file==="conversions.csv"&&(above("mqls","leads")||above("sqls","mqls")||above("opportunities","sqls")))fail(file,line,"funnel counts must satisfy leads ≥ mqls ≥ sqls ≥ opportunities");
}
/** Validates all three files before writing any of them. */
export function importCsvFolder(folder:string,destination=localDataDirectory()):{destination:string;rows:Record<string,number>}{
 const source=resolve(folder),parsed=new Map<LocalFile,Row[]>();
 for(const file of localFiles){
  const path=join(source,file);if(!existsSync(path))throw new Error(`Missing required file: ${path}`);
  const rows=parse(readFileSync(path,"utf8"),{columns:true,skip_empty_lines:true,trim:true,bom:true}) as Row[];if(!rows.length)throw new Error(`${file} must contain at least one data row`);
  const missing=specs[file].required.filter(column=>!(column in rows[0]));if(missing.length)throw new Error(`${file} missing columns: ${missing.join(", ")}`);
  rows.forEach((row,index)=>validate(file,row,index+2));parsed.set(file,rows);
 }
 const adCampaigns=new Set(parsed.get("google-ads.csv")!.map(row=>row.campaign));
 for(const [index,row] of parsed.get("conversions.csv")!.entries())if(row.source==="Paid Search"&&!adCampaigns.has(row.campaign))fail("conversions.csv",index+2,`Paid Search campaign '${row.campaign}' is missing from google-ads.csv`);
 mkdirSync(destination,{recursive:true,mode:0o700});
 if(resolve(destination)!==source)for(const file of localFiles)copyFileSync(join(source,file),join(destination,file));
 writeFileSync(join(destination,"import-metadata.json"),JSON.stringify({importedAt:new Date().toISOString(),sourceFolder:basename(source),files:localFiles},null,2));
 return {destination,rows:Object.fromEntries([...parsed].map(([file,rows])=>[file,rows.length]))};
}
