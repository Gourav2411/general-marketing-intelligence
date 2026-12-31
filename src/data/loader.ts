import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
import type { AdsRow, ConversionRow, SearchRow } from "../types.js";
import { connectedSources, dataMode } from "../connectors/config.js";
import { bundledDataDirectory, demoOnly, localDataDirectory } from "./files.js";

/** Decided once, when the rows are read, so labels always describe the rows actually loaded. */
export const usingLocalData = dataMode()==="local";
const localRequested = process.env.DATA_MODE==="local";
const root = usingLocalData?localDataDirectory():bundledDataDirectory;
const numeric = new Set(["impressions","clicks","ctr","average_position","current_period","previous_period","spend","cpc","leads","mqls","sqls","estimated_pipeline","opportunities"]);
function load<T>(file:string):T[] {
  const rows=parse(readFileSync(join(root,file),"utf8"),{columns:true,skip_empty_lines:true,trim:true,bom:true}) as Record<string,string>[];
  return rows.map(row=>Object.fromEntries(Object.entries(row).map(([key,value])=>[key,numeric.has(key)?Number(value):value]))) as T[];
}
export const data = { search:load<SearchRow>("search-console.csv"), ads:load<AdsRow>("google-ads.csv"), conversions:load<ConversionRow>("conversions.csv") };
export function dataLabel():string {
  if(usingLocalData)return "Local CSV data supplied by the operator. Verify source, freshness and definitions before making decisions.";
  const missing=localRequested?demoOnly?" Imported CSV files are turned off on this server.":" DATA_MODE=local was requested, but the three imported CSV files were not found.":"",sources=connectedSources();
  return `Synthetic demo data only. No production data was used.${missing}${sources.length?` Your connected sources (${sources.join(", ")}) are not included in these figures.`:""}`;
}
export class UnknownSelectionError extends Error {}
const list=(values:string[])=>[...new Set(values)].join(", ")||"none";
/** Matches ignoring case, and never substitutes a different segment for one it does not know. */
export function resolveSegment(segment:string):string {
  const known=[...data.search,...data.ads,...data.conversions].map(row=>row.segment),match=known.find(value=>value.toLowerCase()===segment.trim().toLowerCase());
  if(!match)throw new UnknownSelectionError(`No ${usingLocalData?"imported":"demo"} data exists for segment "${segment}". Available segments: ${list(known)}.`);
  return match;
}
/** An opportunity can be named by its segment, title, search query, keyword theme or campaign. */
export function resolveOpportunity(opportunity:string):string {
  const wanted=opportunity.trim().toLowerCase(),names=[...data.search.map(row=>({segment:row.segment,labels:[row.segment,row.query]})),...data.ads.map(row=>({segment:row.segment,labels:[row.segment,row.campaign,row.keyword_or_theme]}))];
  const match=names.find(row=>row.labels.some(label=>label.toLowerCase()===wanted))??names.find(row=>wanted===`validate and grow ${row.segment}`.toLowerCase());
  if(!match)throw new UnknownSelectionError(`No ${usingLocalData?"imported":"demo"} evidence matches opportunity "${opportunity}". Use one of these search themes or campaigns: ${list([...data.search.map(row=>row.query),...data.ads.map(row=>row.campaign)])}.`);
  return match.segment;
}
