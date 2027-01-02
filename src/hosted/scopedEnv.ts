import { mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
let queue=Promise.resolve();
import { scopedCredentialKeys } from "./policy.js";

export async function withScopedCredentials<T>(
  credentials: Record<string, string>,
  runtimeDir: string,
  operation: () => Promise<T>
): Promise<T> {
  let release!: () => void;
  const previous = queue;
  queue = new Promise<void>(resolve => { release = resolve });
  await previous;
  const originals = new Map<string, string | undefined>();
  const credentialFile = credentials.GOOGLE_SERVICE_ACCOUNT_JSON
    ? join(runtimeDir, `google-${process.pid}-${Date.now()}.json`) : undefined;
  try {
    mkdirSync(runtimeDir, { recursive: true, mode: 0o700 });
    const operatorMode = process.env.MCP_ACCESS_MODE;
    const operatorPolicy = process.env.MCP_ACTION_POLICY_FILE;
    // Missing grants must never fall back to the operator's connector settings.
    const overrides = Object.keys(process.env).filter(key => key.startsWith("MARKETING_") || key.startsWith("MCP_"));
    for (const key of new Set([...scopedCredentialKeys(), ...overrides, ...Object.keys(credentials), "GMI_HOSTED_REQUEST"])) {
      originals.set(key, process.env[key]);
      delete process.env[key];
    }
    for (const [key, value] of Object.entries(credentials)) {
      if (key !== "GOOGLE_SERVICE_ACCOUNT_JSON") process.env[key] = value;
    }
    process.env.GMI_HOSTED_REQUEST = "1";
    delete process.env.MCP_ACTION_POLICY_FILE;
    if (operatorPolicy) process.env.MCP_ACTION_POLICY_FILE = operatorPolicy;
    else {
      const modes = ["read_only", "draft_only", "read_write"];
      const rank = Math.min(modes.indexOf(operatorMode ?? ""), modes.indexOf(credentials.MCP_ACCESS_MODE ?? ""));
      process.env.MCP_ACCESS_MODE = modes[Math.max(0, rank)];
    }
    if (credentialFile) {
      writeFileSync(credentialFile, credentials.GOOGLE_SERVICE_ACCOUNT_JSON, { mode: 0o600 });
      process.env.GOOGLE_APPLICATION_CREDENTIALS = credentialFile;
    }
    return await operation();
  } finally {
    for (const [key, value] of originals) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    if (credentialFile) try { unlinkSync(credentialFile) } catch { /* already removed */ }
    release();
  }
}
