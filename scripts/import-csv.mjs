import {existsSync} from "node:fs";
import {resolve} from "node:path";

if(!process.argv[2]){console.error('Usage: npm run import:csv -- "/path/to/folder"');process.exit(1)}
if(!existsSync("dist/data/importCsv.js")){console.error("Run npm run build first.");process.exit(1)}
const {importCsvFolder}=await import("../dist/data/importCsv.js");
const {destination,rows}=importCsvFolder(process.argv[2],process.env.GMI_DATA_DIR?undefined:resolve("data/local"));
for(const [file,count] of Object.entries(rows))console.log(`✓ ${file}: ${count} rows validated`);
console.log(`\nImported validated files into ${destination}`);console.log("Run with: DATA_MODE=local npm run demo -- growth-bet");
