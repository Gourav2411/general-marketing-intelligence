import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeStatePath } from "../runtime/paths.js";
export const localFiles=["search-console.csv","google-ads.csv","conversions.csv"] as const;
export const bundledDataDirectory=join(dirname(fileURLToPath(import.meta.url)),"../../data");
const complete=(directory:string)=>localFiles.every(file=>existsSync(join(directory,file)));
/** Imports live outside the installed package so npm upgrades cannot delete them. A source checkout keeps using data/local once files are imported there. */
export function localDataDirectory():string{
 if(process.env.GMI_DATA_DIR)return resolve(process.env.GMI_DATA_DIR);
 const checkout=join(bundledDataDirectory,"local");
 return complete(checkout)?checkout:runtimeStatePath("data");
}
export const localDataReady=()=>complete(localDataDirectory());
