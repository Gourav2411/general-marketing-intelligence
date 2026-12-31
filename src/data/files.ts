import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeStatePath } from "../runtime/paths.js";
export const localFiles=["search-console.csv","google-ads.csv","conversions.csv"] as const;
export const bundledDataDirectory=join(dirname(fileURLToPath(import.meta.url)),"../../data");
/** Local rows load once per process, so a process shared between tenants must never read them. GMI_DATA_MODE=demo turns them off whatever DATA_MODE and GMI_DATA_DIR say. It is read once, at startup, and a misspelt value stops the server instead of silently allowing local files. */
export const demoOnly=(()=>{
 const mode=process.env.GMI_DATA_MODE?.trim().toLowerCase();
 if(mode&&mode!=="demo")throw new Error(`GMI_DATA_MODE accepts only "demo"; received "${mode}".`);
 return mode==="demo";
})();
const complete=(directory:string)=>localFiles.every(file=>existsSync(join(directory,file)));
/** Imports live outside the installed package so npm upgrades cannot delete them. A source checkout keeps using data/local once files are imported there. */
export function localDataDirectory():string{
 if(process.env.GMI_DATA_DIR)return resolve(process.env.GMI_DATA_DIR);
 const checkout=join(bundledDataDirectory,"local");
 return complete(checkout)?checkout:runtimeStatePath("data");
}
export const localDataReady=()=>!demoOnly&&complete(localDataDirectory());
