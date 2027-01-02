#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const [command,...rest]=process.argv.slice(2),name="general-marketing-intelligence";
const usage=`${name}: a read-first marketing MCP server

Usage:
  ${name}                    Start the MCP server on stdio (run by your MCP client)
  ${name} import <folder>    Validate and import search-console.csv, google-ads.csv and conversions.csv
  ${name} --help
  ${name} --version

Without imported or connected data, reports use bundled synthetic demo figures.
After importing, set DATA_MODE=local in your MCP client's environment and restart it.
GMI_DATA_DIR overrides where imported files are stored.`;

if(command===undefined){
 const { createMarketingServer }=await import("./index.js");
 await createMarketingServer().connect(new StdioServerTransport());
}else if(command==="--help"||command==="-h"||command==="help")console.log(usage);
else if(command==="--version"||command==="-v")console.log((await import("./index.js")).SERVER_VERSION);
else if(command==="import"&&rest.length===1){
 try{
  const { importCsvFolder }=await import("./data/importCsv.js"),{ destination,rows }=importCsvFolder(rest[0]);
  console.log(`${Object.entries(rows).map(([file,count])=>`✓ ${file}: ${count} rows validated`).join("\n")}\n\nImported into ${destination}\nSet DATA_MODE=local in your MCP client's environment and restart it.`);
 }catch(error){console.error(`Import failed: ${error instanceof Error?error.message:"Unknown error"}`);process.exitCode=1}
}else{console.error(`${command==="import"?"import needs exactly one folder.":`Unknown command: ${command}`}\n\n${usage}`);process.exitCode=1}
