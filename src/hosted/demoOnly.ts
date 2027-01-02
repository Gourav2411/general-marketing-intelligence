// CSV rows are cached at import time, before any request has a tenant identity.
process.env.GMI_DATA_MODE = "demo";
process.env.DATA_MODE = "demo";
delete process.env.GMI_DATA_DIR;
export {};
