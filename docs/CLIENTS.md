# Connect Claude and OpenAI Codex

Build the server first:

```bash
npm install
npm run build
```

Or use the guided flow:

```bash
npm run setup
npm run doctor
npm run doctor:live
```

`npm run setup -- --apply-claude` backs up and updates the macOS Claude Desktop configuration. Generated snippets and commands are stored with restrictive permissions in git-ignored `setup-output/`.

Both clients receive repository-level instructions through `AGENTS.md` and `CLAUDE.md`. Ask them to act as the setup assistant, or use the ready-to-use prompt in [`AI_SETUP_ASSISTANT.md`](AI_SETUP_ASSISTANT.md), to generate a source-specific checklist and verify each layer interactively.

Use `AI_PROVIDER=none` when Claude or Codex is the MCP host. The host model should interpret the deterministic tool output directly. Enable embedded OpenAI only for Inspector or another client that does not provide its own reasoning model.

## OpenAI Codex

Run this with the repository's real absolute path:

```bash
codex mcp add general-marketing-intelligence \
  --env DATA_MODE=local \
  --env AI_PROVIDER=none \
  --env CURRENCY_CODE=USD \
  --env NUMBER_LOCALE=en-US \
  -- node "/absolute/path/to/general-marketing-intelligence/dist/stdio.js"
```

Verify:

```bash
codex mcp get general-marketing-intelligence
codex mcp list
```

Restart Codex, then ask: “Use General Marketing Intelligence to give me the weekly growth brief.”

## Claude Code

The repository includes `.mcp.json` for project-scoped demo mode. Open Claude Code from the repository, approve the project MCP server, and inspect it with `/mcp`.

For a user-scoped local-data installation:

```bash
claude mcp add --scope user --transport stdio \
  --env DATA_MODE=local \
  --env AI_PROVIDER=none \
  --env CURRENCY_CODE=USD \
  --env NUMBER_LOCALE=en-US \
  general-marketing-intelligence \
  -- node "/absolute/path/to/general-marketing-intelligence/dist/stdio.js"
```

Verify:

```bash
claude mcp get general-marketing-intelligence
claude mcp list
```

## Claude Desktop

Add this inside `mcpServers` in the Claude Desktop configuration, using absolute paths:

```json
{
  "mcpServers": {
    "general-marketing-intelligence": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/general-marketing-intelligence/dist/stdio.js"],
      "env": {
        "DATA_MODE": "demo",
        "AI_PROVIDER": "none",
        "CURRENCY_CODE": "USD",
        "NUMBER_LOCALE": "en-US"
      }
    }
  }
}
```

Restart Claude Desktop after saving the configuration.

Use `DATA_MODE=demo` for direct GSC and GA4 reporting when no CSV files have been imported. Change it to `local` only after `npm run import:csv` has installed all three validated CSV inputs. Missing local files fall back to demo data so the MCP server remains available.

## Enable direct Google data

GSC and GA4 use the same Google Cloud service-account JSON file. Keep that file outside the repository, grant the service-account email access to the Search Console property and GA4 property, then add these variables to the MCP client's `env` block:

```json
{
  "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/google-service-account.json",
  "GSC_SITE_URL": "sc-domain:example.com",
  "GA4_PROPERTY_ID": "123456789"
}
```

For a URL-prefix Search Console property, use the exact registered URL such as `https://www.example.com/`. `GA4_PROPERTY_ID` is the numeric property ID, not a Measurement ID such as `G-ABC123`.

Restart Claude or Codex after changing environment variables. Then ask it to call `connection_status`, followed by `google_search_console_report` or `ga4_acquisition_report`. These tools fetch live read-only data at invocation time; they do not copy credentials or Google data into this repository.

For Google Ads and CRM variables, roles and limitations, see [`CONNECTORS.md`](CONNECTORS.md). Keep `AI_PROVIDER=none` in Claude and Codex so the host model interprets structured, code-calculated MCP evidence directly.

## Demo versus local data

- `DATA_MODE=demo`: bundled synthetic examples.
- `DATA_MODE=local`: files imported with `general-marketing-intelligence import "/path/to/folder"`, or `npm run import:csv -- "/path/to/folder"` in a source checkout. They are stored in `data/local` in a source checkout, or outside the installed package for npm users (`GMI_DATA_DIR` overrides the location).

The MCP server loads data on startup. Restart the host after importing replacement files.

## Embedded OpenAI (optional)

For Inspector or a model-less MCP client only:

```text
AI_PROVIDER=openai
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-5.6-terra
```

Do not place real keys in committed configuration files.

## Cloud access for teams

This repository currently implements local stdio. Every user must clone, install, build and configure it locally. A one-click Claude.ai or remotely managed Codex connection requires a hosted Streamable HTTP transport plus authentication, tenant isolation, encrypted data storage, rate limits, audit logging and a deployment environment. Do not expose the current local server directly to the public internet.
