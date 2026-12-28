# General Marketing Intelligence MCP

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Verify](https://github.com/Gourav2411/general-marketing-intelligence/actions/workflows/verify.yml/badge.svg)](https://github.com/Gourav2411/general-marketing-intelligence/actions/workflows/verify.yml)
[![CodeQL](https://github.com/Gourav2411/general-marketing-intelligence/actions/workflows/codeql.yml/badge.svg)](https://github.com/Gourav2411/general-marketing-intelligence/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/Gourav2411/general-marketing-intelligence)](https://github.com/Gourav2411/general-marketing-intelligence/releases/latest)

![General Marketing Intelligence: evidence to decision](assets/launch/gmi-launch-cover.png)

**Ask one commercial question. Get an evidence trail, a calculated diagnosis, competing strategic views and a decision that still belongs to a human.**

General Marketing Intelligence is an open-source decision system for Claude, Codex and other MCP clients. It connects acquisition, web analytics and CRM evidence, performs calculations in code, and turns the results into decision-oriented marketing outputs.

**Code calculates. Evidence grounds. AI interprets. The marketing leader decides.**

> If this is the kind of open marketing infrastructure you want to exist, [star the repository](https://github.com/Gourav2411/general-marketing-intelligence) and help test it on real, permissioned data.

## See the decision, not another dashboard

**Question:** Where should the next month of acquisition effort go?

```text
Observed evidence
  Search A: 6.43x attributed pipeline/spend, 2.14x revenue/spend
  Social B: 3.81x attributed pipeline/spend, 0.95x revenue/spend

Calculated diagnosis
  Search A has stronger downstream progression.
  Social B shows weaker commercial progression and rising frequency.

Proposed decision
  Run a bounded +10% Search A scale test after the conversion-lag window.
  Hold Social B, rotate the creative hypothesis and inspect saturation.

Human control
  No platform change is executed. The owner approves the cap, guardrails,
  stop condition and review date in the advertising platform.
```

The figures above are synthetic and demonstrate the output contract, not product performance. Read the [complete anonymized analysis](docs/EXAMPLE_ANALYSIS.md), run `npm run demo -- growth-bet`, or follow the [60-second demonstration](docs/DEMO_60_SECOND.md).

```text
Evidence -> Diagnose -> Decide -> Act -> Learn
                ^                    |
                +---- updated prior--+
```

In under a minute: the system retrieves governed evidence, builds a tenant-scoped marketing graph, calculates the diagnosis, ranks precedents by structural transferability, exposes disagreement across nine rule-based evaluations, records the human decision, controls any action through risk-tiered approval, and learns only after an explicit outcome is recorded.

The current development version provides 62 MCP tools. It adds executable decision/outcome/learning records, automatic nine-evaluator councils in executive tools, optional embedding retrieval, SQLite local persistence, an optional Postgres hosted repository, complete tool-call telemetry, decision-oriented monitoring and one tightly bounded HubSpot task action. Read-only reporting remains the default and all consequential actions remain human-approved.

The trusted historical corpus currently contains 32 fully enriched ontology-v2 cases, with 40.6% classified as failed or mixed. Coverage now includes India and APAC, B2B SaaS, pricing and promotions, product launches, lifecycle, SEO, media allocation and documented PR crises. The first editorial milestone remains 250 cases; `npm run corpus -- status` reports progress and will not mark the corpus ready until count, balance and enrichment gates all pass.

## Why this exists

Marketing teams already have dashboards. The harder problem is combining search demand, website behavior, advertising cost and pipeline evidence into a defensible decision.

General Marketing Intelligence is designed to answer questions such as:

- What changed, and does it matter commercially?
- Which channel or landing page deserves attention?
- Are campaigns producing pipeline or merely inexpensive leads?
- Which measurement gaps prevent a confident decision?
- What should the team start, stop or continue?
- What is the next growth bet, and how should it be tested?

The MCP server retrieves and normalizes evidence. Deterministic TypeScript functions calculate comparisons, efficiency, scores, rankings, thresholds and allocations. The host model explains the evidence and helps form a strategy without becoming the source of the underlying numbers.

## Current capabilities

| Area | What is implemented |
|---|---|
| Search intelligence | Filtered GSC query and page reporting, pagination, country, device, search type, brand classification and period comparisons |
| Website behavior | GA4 acquisition, campaign, channel and landing-page evidence with sampling and quota metadata |
| Paid acquisition | Read-only Google Ads, Meta Insights and LinkedIn ad analytics, plus a normalized multi-platform CSV contract |
| Advertising strategy | Bayesian-shrunk conversion estimates, data-maturity checks and bounded suggestions across Google, Meta, LinkedIn, Microsoft, YouTube and programmatic campaign types |
| Commercial outcomes | HubSpot, Salesforce, vendor-neutral CRM CSV and configurable public HTTPS JSON APIs for pipeline and closed-won evidence |
| Guided routing | One business question maps to an ordered workflow across executive, acquisition, content, measurement, governance and visualization families |
| Executive decisions | Growth reviews, channel scorecards, landing-page opportunities, measurement audits, experiment reviews and growth-bet recommendations |
| Strategy and planning | Observed keyword opportunities, separate growth and marketing strategies, paid-search plans and email-sequence drafts |
| Human-controlled actions | Read/draft/write policy, immutable previews, exact expiring approvals, separate execution, revocation, audit history and an opt-in R2 HubSpot task adapter |
| Local dashboards | Live GSC/GA4 and CSV evidence, date comparisons, scorecards, trends, geo bubbles, ranked charts and browser-local layouts |
| Evidence governance | Tenant-scoped SQLite/Postgres warehouse, immutable normalized evidence, versioned lineage, retention/export/deletion controls and decision reconstruction |
| Canonical semantics | Versioned entity and metric definitions, evidence tiers and governed cross-source campaign, page, channel and lifecycle identities |
| AI safety | Typed observed, calculated, proposed and external-reference numbers; structured validation, prompt-injection boundaries and deterministic fallback |
| Strategic intelligence | Inspectable precedent transferability, provenance-bearing historical cases, nine rule-based evaluations, disagreement synthesis and red-team review |
| Account learning | Tenant-scoped Decision, Outcome and Learning records; no learning claim without an explicit measured outcome |
| Continuous monitoring | Idempotent evidence cycles, resumable checkpoints, connector/freshness/anomaly/pacing/leakage/decay signals and deduplicated alerts tied to business decisions |
| Marketing graph | Typed canonical entities and relationships with stable IDs, cross-source provenance, serialization and tenant isolation |
| Team architecture | Authenticated Streamable HTTP reference, external OIDC/JWKS verification, tenant/source permissions, encrypted credentials, revocation, audit events and rate limits |
| Engineering | Node 20/22 CI, CodeQL, dependency review, license policy, coverage, schema compatibility tests, SBOMs and build attestations |

## How it works

```text
GSC     GA4     Google Ads     CRM / CSV
 |       |          |              |
 +-------+----------+--------------+
                    |
          Normalized evidence layer
                    |
      Deterministic analysis and scoring
                    |
          MCP tools and structured data
                    |
              Claude or Codex
                    |
       Evidence-backed marketing decision
```

The server never changes advertising budgets, publishes content or sends email. It can save an approved private local campaign draft. One HubSpot task adapter is available only when write policy, `HUBSPOT_WRITE_ENABLED=true`, a token, R2 evidence, idempotency, preview, exact approval and separate execution all agree.

See [`docs/INTELLIGENCE_LAYER.md`](docs/INTELLIGENCE_LAYER.md) for ontology v2, evidence grading, rights review, staged contributions, duplicate detection, the 250-case release gate, private learning and evaluation limits. The seed corpus demonstrates the system; it is deliberately not presented as exhaustive knowledge of marketing history.

Architecture guides: [`PRODUCTION_SYSTEM.md`](docs/PRODUCTION_SYSTEM.md), [`ARCHITECTURE_V2.md`](docs/ARCHITECTURE_V2.md), [`SEMANTIC_LAYER.md`](docs/SEMANTIC_LAYER.md), [`EVIDENCE_WAREHOUSE.md`](docs/EVIDENCE_WAREHOUSE.md), [`MARKETING_GRAPH.md`](docs/MARKETING_GRAPH.md), [`DECISION_LOOP.md`](docs/DECISION_LOOP.md), [`EVALUATIONS.md`](docs/EVALUATIONS.md) and [`RISK_MODEL.md`](docs/RISK_MODEL.md).

Corpus and review guides: [`CORPUS_250_ROADMAP.md`](docs/CORPUS_250_ROADMAP.md) and [`HUMAN_EVALUATION_RUBRIC.md`](docs/HUMAN_EVALUATION_RUBRIC.md).

## Human-controlled action flow

Read-only is the default. Choose `MCP_ACCESS_MODE=read_only`, `draft_only` or `read_write`, or use the versioned example in [`config/action-policy.example.json`](config/action-policy.example.json). Even `read_write` cannot enable an adapter that has not been implemented.

Any executable action must pass through preview, the user's exact `APPROVE <approval_id>` phrase, and a separate execute decision. Approvals expire, are bound to the exact payload and cannot be replayed. See [`docs/HUMAN_APPROVALS.md`](docs/HUMAN_APPROVALS.md) for the security model and its explicit client trust boundary.

## Quick start

Requires Node.js >=20 and <23.

```bash
git clone https://github.com/Gourav2411/general-marketing-intelligence.git
cd general-marketing-intelligence
npm ci
npm run build
npm run demo -- growth-bet
```

Other demos:

```bash
npm run demo -- radar
npm run demo -- budget
npm run demo -- roundtable
```

Launch the local dashboard builder:

```bash
npm run build
npm run dashboard
```

Open `http://127.0.0.1:4173`. Ask Claude or Codex to call `build_dashboard` for a full board, or `build_dashboard_chart` for one graph. See [`docs/DASHBOARD.md`](docs/DASHBOARD.md).

If Google credentials already live in Claude Desktop configuration, use `npm run dashboard:claude`; it allowlists the required settings and never prints credential values.

For one step-by-step path covering every implemented connector, least-privilege roles, complete Claude/Codex configuration, verification prompts and troubleshooting, start with **[Connect your data](docs/CONNECT_YOUR_DATA.md)**. Claude and Codex can also run the repository's **[AI-guided setup assistant](docs/AI_SETUP_ASSISTANT.md)**, which discovers readiness, guides one connector at a time and verifies it without asking users to paste secrets into chat.

For an interactive private configuration flow:

```bash
npm run setup
npm run doctor
npm run doctor:live
```

Use `npm run connect:google` for GSC and GA4 only. Setup validates paths and identifiers, creates private Claude/Codex configuration output under git-ignored `setup-output/`, and can update Claude Desktop with a timestamped backup when invoked as `npm run setup -- --apply-claude`. It never prints credential contents.

For organization access, the separate hosted reference edition adds authenticated Streamable HTTP, tenant/source authorization, encrypted tenant credentials, audit events, rate limits, revocation and retention controls. It requires your own OIDC provider, TLS proxy and production storage/KMS adapters; do not expose the local stdio server. See [`docs/HOSTING.md`](docs/HOSTING.md) and [`docs/MIGRATIONS.md`](docs/MIGRATIONS.md).

## Ask an executive question

After connecting GSC and GA4, try:

> Use General Marketing Intelligence to review the last 28 completed days. Call `executive_growth_review`, `channel_health_scorecard`, `landing_page_opportunity_report`, `measurement_quality_audit` and `recommend_next_growth_bet`. Produce a 30-day plan that separates observed facts, interpretation, assumptions and recommendations. Include owners, success metrics, decision thresholds and review dates. Do not invent unavailable commercial metrics.

When Google Ads and CRM are also configured, add `campaign_to_pipeline_report` so platform conversions are evaluated against pipeline and closed-won evidence.

## Import your data

Create one folder containing:

- `search-console.csv`
- `google-ads.csv`
- `conversions.csv`

Copy the schemas from [`templates/`](templates/). `segment` is free text: product line, persona, region, vertical, use case, customer tier or another consistent grouping.

```bash
npm run import:csv -- "/absolute/path/to/csv-folder"
DATA_MODE=local npm run demo -- growth-bet
```

Imports validate required columns, numeric values, CTR, funnel order, clicks/impressions, non-empty segments and paid-campaign matching. Valid files go to git-ignored `data/local/`. Restart a running MCP server after each import.

## Connect Google Search Console and GA4 directly

The server includes read-only `google_search_console_report` and `ga4_acquisition_report` tools. Both use a service-account JSON file stored outside the repository on the local machine.

1. Create or select a Google Cloud project.
2. Enable the Search Console API and Google Analytics Data API.
3. Create a service account and download its JSON key locally.
4. Add the service-account email as a user on the Search Console property and as a Viewer on the GA4 property.
5. Configure the MCP host environment:

```bash
GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/service-account.json
GSC_SITE_URL=https://www.example.com/
GA4_PROPERTY_ID=123456789
```

Then restart Claude or Codex and ask it to invoke the direct Google tools. Never commit the service-account JSON or place its contents in a prompt.

Search Console compares the requested period with the immediately preceding period and returns query/page metrics. GA4 returns source/medium, campaign and landing-page performance with sessions, users, configured key events and revenue. These tools do not claim that GA4 events or revenue equal CRM pipeline.

Both tools support explicit periods, previous-period or year-over-year comparison, filters and row limits. GSC supports country, device, search type, page and query filters. GA4 supports country, device, landing page, campaign and default channel-group filters.

## Connect Google Ads and CRM

Google Ads uses read-only GAQL reports for campaign, ad-group, search-term, landing-page, device and geography evidence. Configure the variables documented in [`.env.example`](.env.example); an optional manager account uses `GOOGLE_ADS_LOGIN_CUSTOMER_ID`. There are no campaign mutation methods.

Choose one CRM source:

- `CRM_PROVIDER=hubspot` with a read-only HubSpot private-app token.
- `CRM_PROVIDER=salesforce` with an HTTPS instance URL and read-only OAuth access token.
- `CRM_PROVIDER=csv` with `GENERIC_CRM_CSV` pointing to the schema in [`templates/crm-funnel.csv`](templates/crm-funnel.csv).

CRM stages and attribution fields are organization-specific. Define and govern MQL, SQL, opportunity, pipeline and revenue semantics before using them for investment decisions. See [`docs/CONNECTORS.md`](docs/CONNECTORS.md) for scopes, limitations and setup details.

## Normalize cross-channel evidence

All implemented live connectors emit a shared evidence contract with source, property, period, retrieval time, segment mapping, metrics, provenance and limitations. Copy [`config/marketing-mapping.example.json`](config/marketing-mapping.example.json), customize it, and set `MARKETING_MAPPING_FILE` to its absolute path.

Without explicit mapping, URL-path inference is used and confidence is limited. Use `save_evidence_snapshot` deliberately to store a private local metric snapshot, then `content_decay_monitor` to compare snapshots. Snapshot and setup directories are git-ignored with restrictive file permissions. See [`docs/EVIDENCE_MODEL.md`](docs/EVIDENCE_MODEL.md).

### Claude Desktop: complete Google setup

#### 1. Create one read-only Google identity

1. In [Google Cloud Console](https://console.cloud.google.com/), create or select a project.
2. Enable **Google Analytics Data API** and **Google Search Console API** under **APIs & Services → Library**.
3. Under **IAM & Admin → Service Accounts**, create a service account such as `marketing-intelligence-reader`.
4. No Google Cloud IAM role is required for this service account.
5. Open the service account, select **Keys → Add key → Create new key → JSON**, and download the file.

Keep the JSON outside this repository. A downloaded file normally has this macOS path structure:

```text
/Users/YOUR_MAC_USERNAME/Downloads/FILENAME.json
```

For a permanent installation, move it to a private location such as:

```text
/Users/YOUR_MAC_USERNAME/.config/google/marketing-intelligence-reader.json
```

In Finder, hold **Option**, right-click the file, and select **Copy as Pathname** to obtain the exact path. Never paste the JSON contents into Claude or commit the file to Git.

#### 2. Grant the minimum product permissions

Copy the service-account email ending in `.iam.gserviceaccount.com`, then grant it:

- **GA4:** **Admin → Property access management → Add users → Viewer**.
- **Search Console:** **Settings → Users and permissions → Add user → Full**.

Do not grant Google Cloud Owner, Editor, Billing, Service Account Admin, GA4 Administrator, or Search Console Owner roles.

Record:

- The numeric GA4 **Property ID**, such as `123456789`—not the `G-...` Measurement ID.
- The exact Search Console property identifier. A domain property uses `sc-domain:example.com`; a URL-prefix property uses its exact registered value, such as `https://www.example.com/`.

#### 3. Configure Claude Desktop on macOS

Quit Claude Desktop with **Command-Q**. In Finder, press **Command-Shift-G** and open:

```text
~/Library/Application Support/Claude/
```

Edit `claude_desktop_config.json`. Add the following server under `mcpServers`, preserving any other servers already in the file:

```json
{
  "mcpServers": {
    "general-marketing-intelligence": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/absolute/path/to/general-marketing-intelligence/dist/stdio.js"
      ],
      "env": {
        "DATA_MODE": "demo",
        "AI_PROVIDER": "none",
        "CURRENCY_CODE": "USD",
        "NUMBER_LOCALE": "en-US",
        "GOOGLE_APPLICATION_CREDENTIALS": "/Users/YOUR_MAC_USERNAME/.config/google/marketing-intelligence-reader.json",
        "GSC_SITE_URL": "sc-domain:example.com",
        "GA4_PROPERTY_ID": "123456789"
      }
    }
  }
}
```

Use absolute paths. Claude Desktop does not expand shell aliases inside this configuration. `AI_PROVIDER=none` is intentional: Claude supplies the model reasoning while the MCP server supplies data and code-calculated metrics.

Use `DATA_MODE=demo` when testing the direct GSC and GA4 tools without CSV uploads. Change it to `local` only after importing all three required CSV files with `npm run import:csv`; if those files are missing, the server safely falls back to demo data instead of disconnecting.

Save the file and reopen Claude Desktop. In a new conversation, test in this order:

1. “Use General Marketing Intelligence and call `connection_status`.”
2. “Call `google_search_console_report` for the last 28 completed days.”
3. “Call `ga4_acquisition_report` for the last 28 days.”

If the server is disconnected, check the JSON syntax, confirm both absolute paths exist, run `npm run build` in the repository, and fully restart Claude. If a Google tool returns a permission error, confirm that the same service-account email was added to the exact GA4 and Search Console properties configured above.

## Currency

The default is USD. Override formatting without changing the input numbers:

```bash
CURRENCY_CODE=INR NUMBER_LOCALE=en-IN DATA_MODE=local npm run demo -- budget
```

## Optional OpenAI layer

```bash
cp .env.example .env
```

Configure the MCP host environment:

```bash
DATA_MODE=local
AI_PROVIDER=openai
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-5.6-terra
```

OpenAI receives observed facts, calculated metrics, deterministic scores, the selected evidence state and the unmodified deterministic output. Structured validation and numeric-integrity checks fail safely back to code-only output.

## Start the MCP server

```bash
npm run build
npm start
```

A stdio MCP server normally waits silently for a client.

## Connect Claude or OpenAI Codex

This server works as a local intelligence layer in both clients. When Claude or Codex is the host, use `AI_PROVIDER=none`: the host model interprets the deterministic MCP results, so there is no nested model call.

See [`docs/CLIENTS.md`](docs/CLIENTS.md) for exact Codex CLI, Claude Code and Claude Desktop configuration. The repository also includes a project-scoped [`.mcp.json`](.mcp.json) for Claude Code demo mode.

After connecting, try:

- “Use General Marketing Intelligence to give me the weekly growth brief.”
- “Audit paid search and explain which campaigns should scale or stop.”
- “Build a growth bet for the strongest segment.”

Local stdio is the recommended path for individual use. A shared team deployment can use the hosted reference entry point described below.

## Hosted reference edition

`npm run start:hosted` starts a loopback-only Streamable HTTP resource server. It includes external OIDC/JWKS token validation, Origin allowlisting, tenant and source permissions, AES-256-GCM credential envelopes, revocation, retention controls, rate limits and secret-free audit events.

It is deliberately not presented as a turnkey SaaS. Before public deployment, replace the reference filesystem and in-memory adapters with production KMS, secret-manager, database, distributed rate-limit and append-only audit services. Terminate TLS at a trusted proxy and complete a security review. See [`docs/HOSTING.md`](docs/HOSTING.md).

## MCP Inspector

```bash
npx -y @modelcontextprotocol/inspector@latest node dist/stdio.js
```

For local data:

```bash
DATA_MODE=local npx -y @modelcontextprotocol/inspector@latest node dist/stdio.js
```

Connect using **STDIO**, open **Tools**, invoke `connection_status`, then try `opportunity_radar` or `build_growth_bet`.

## Tools

| Tool | Decision |
|---|---|
| `growth_snapshot` | What materially changed? |
| `find_seo_opportunities` | Which organic themes deserve action? |
| `audit_paid_search` | What should scale, hold or reduce? |
| `opportunity_radar` | Which segments show joined demand and pipeline evidence? |
| `weekly_growth_brief` | What are the five next actions? |
| `paid_performance_review` | How do campaign economics compare? |
| `budget_allocator` | Where should incremental budget go? |
| `design_paid_experiment` | How should a controlled test run? |
| `content_strategy` | What content has a commercial job? |
| `create_campaign_asset` | What should a proof-safe asset contain? |
| `build_growth_bet` | How should channels coordinate around one opportunity? |
| `connection_status` / `diagnose_setup` | Which modes, credentials and APIs are ready? |
| `google_search_console_report` | What queries and pages drive Google demand, and how did they change? |
| `ga4_acquisition_report` | Which sources, campaigns and landing pages drive sessions and key events? |
| `google_ads_report` | How do campaigns, ad groups, search terms, landing pages, devices and geographies perform? |
| `hubspot_funnel_report` | What lifecycle and deal evidence exists in HubSpot? |
| `salesforce_funnel_report` | What lead and opportunity evidence exists in Salesforce? |
| `generic_crm_csv_report` | What funnel evidence exists in a vendor-neutral CRM export? |
| `connector_catalog` | Which normalized connectors are implemented or planned? |
| `live_opportunity_radar` | Which mapped GSC/GA4 opportunities deserve validation? |
| `save_evidence_snapshot` / `snapshot_history` | What historical evidence has been stored locally? |
| `executive_growth_review` | What matters commercially across all configured evidence? |
| `channel_health_scorecard` | Which channels have traffic, conversion or CRM evidence? |
| `landing_page_opportunity_report` | Which pages should be protected, validated or improved? |
| `brand_vs_nonbrand_search` | How do explicitly classified brand and non-brand queries compare? |
| `content_decay_monitor` | Which query/page signals declined across snapshots? |
| `campaign_to_pipeline_report` | Which paid campaigns match CRM pipeline and revenue? |
| `measurement_quality_audit` | Which evidence and governance gaps block confident decisions? |
| `experiment_review` | Did an experiment clear its explicit efficiency or pipeline threshold? |
| `recommend_next_growth_bet` | Which segment has the strongest evidence-weighted next bet? |
| `keyword_opportunity_research` | Which observed queries show SEO or paid-search opportunity and intent? |
| `derive_growth_strategy` | Which acquisition, activation and commercial-validation system should change? |
| `derive_marketing_strategy` | Which audience, position, demand-creation and demand-capture plan fits the evidence? |
| `build_paid_campaign_plan` / `build_email_campaign_plan` | What should a bounded campaign draft contain? |
| `build_dashboard_chart` | Which validated local graph matches the user's requested evidence view? |
| `build_dashboard` | Which validated set of GSC/GA4 scorecards, trends, geo views and tables answers the decision question? |
| `ad_strategy_review` | What recommendation-only strategy and bounded budget test fits normalized cross-platform campaign evidence? |
| `google_ads_strategy_review` | What does live read-only Google Ads evidence suggest, after data sufficiency and conversion lag are considered? |
| `marketing_intelligence_router` / `marketing_tool_catalog` | Which ordered tool workflow and family match one business question? |
| `create_marketing_decision` / `record_marketing_outcome` / `inspect_account_learning` | What was decided, what happened and which outcome-backed learning should affect the next decision? |

Account memory is closed-loop rather than conversational: a recommendation becomes learning only after a human records a measured outcome. Future decisions retrieve a bounded, tenant-scoped set ranked by question relevance, recency and outcome strength, with provenance IDs and contradiction flags. Pass the current business question to `inspect_account_learning` to preview the context the evaluators will use. Raw chats and unverified model prose are never promoted into account memory.
| `retrieve_marketing_precedents` | Which governed cases transfer structurally, with optional embedding similarity and deterministic fallback? |
| `paid_media_diagnostics` | Do daily observations indicate an anomaly, change point, pacing issue, saturation or creative fatigue? |
| `paid_media_csv_report` | What strategy follows from a normalized Google, Meta, LinkedIn, Microsoft, YouTube or programmatic export? |
| `meta_ads_report` / `linkedin_ads_report` | What campaign evidence is available from the configured read-only reporting API? |
| `generic_crm_api_report` | What normalized opportunity and revenue evidence is available from a mapped public HTTPS JSON endpoint? |
| `action_permission_status` | Which read, draft and write permissions are active? |
| `preview_hubspot_task_draft` | What exact one-task R2 HubSpot write is proposed for separate approval and execution? |
| `preview_marketing_action` / `approve_marketing_action` / `execute_approved_action` | What exact action is proposed, explicitly approved and separately executed? |
| `revoke_action_approval` / `action_audit_history` | Which approval should be cancelled, and what lifecycle events occurred? |
| `run_monitoring_cycle` | Which configured evidence changed enough to affect a marketing decision? |
| `monitoring_status` / `monitoring_alerts` | Which cycles ran, where can they resume and which deduplicated alerts need review? |

Monitoring is described in [`docs/MONITORING.md`](docs/MONITORING.md). It is recommendation-only and never changes external systems.

## Verification

```bash
npm run verify
```

This covers build, typecheck, deterministic decision cases, AI validation/fallback, local CSV behavior, mocked connectors, SQLite decisions, evaluator disagreement, telemetry, monitoring, the bounded HubSpot action, strategy and dashboard calculations, stdio discovery and the 62-tool compatibility contract.

Tagged releases additionally produce a CycloneDX software bill of materials, SHA-256 checksums and GitHub build-provenance attestations. Public tool compatibility is protected by an MCP schema contract test.

## Boundaries

- Search Console, GA4, Google Ads, Meta Ads, LinkedIn Ads, Salesforce, generic CRM and paid-media reporting paths are read-only. HubSpot reporting is read-only; only the separately gated single-task adapter can write.
- Mapping quality and source definitions determine whether cross-platform joins are trustworthy.
- Estimated pipeline is only as reliable as the supplied attribution and CRM definitions.
- Scores and confidence labels are transparent heuristics, not causal or statistical models.
- Advertising tools recommend and never change spend. The only external executor creates one explicitly approved HubSpot task when the opt-in write gate is enabled.
- [`SKILL.md`](skills/general-marketing-intelligence/SKILL.md) affects hosts that explicitly load project skills.

## Security

Never commit service-account JSON, `.env` files, API keys or customer data. Report vulnerabilities privately through the repository Security tab; see [`SECURITY.md`](SECURITY.md). Never expose the stdio entry point to the public internet. The hosted entry point remains a reference architecture until its local storage and process-level controls are replaced with production infrastructure.

Local telemetry, decisions, approvals, learning memory and snapshots default to `~/.general-marketing-intelligence`, independent of the MCP client's working directory. Set `GMI_STATE_DIR` to another absolute writable directory when the client uses a restricted filesystem. Individual `MARKETING_*` path variables still override their corresponding files or directories.

## Roadmap

Near-term priorities include:

- Browser-based OAuth and account/property discovery
- Stronger campaign and landing-page identity resolution across platforms
- Audited, least-privilege external write adapters only after client-native human confirmation and security review
- Meta Ads and additional normalized connector implementations
- Scheduled executive reviews and decision-history tracking
- More hosted HTTP, authentication and multi-tenant integration coverage
- Validation with real marketing teams and documented case studies

The project is open source so marketers, analysts and engineers can use it, question its assumptions and improve it. Issues and focused pull requests are welcome.

## Contributing

Contributions are welcome through issues and pull requests. Read [`CONTRIBUTING.md`](CONTRIBUTING.md), follow the [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), and sign every commit under the [`DCO.md`](DCO.md). Project decisions and reviewer responsibilities are described in [`GOVERNANCE.md`](GOVERNANCE.md). Marketing-case contributors should use the corpus issue and pull-request templates; AI-assisted drafts still require source verification and named human review.

## License

Copyright 2026 Gourav Kondadadi. Software is licensed under the [Apache License 2.0](LICENSE). The governed corpus has a separate [CC BY-SA 4.0 data license](DATA_LICENSE.md), which applies only to rights the project and contributors can license. The Apache license includes an express patent grant. Project branding is governed by the [trademark policy](TRADEMARKS.md); third-party trademarks remain with their respective owners. See [`NOTICE`](NOTICE).

The software is provided “AS IS”, without warranties or conditions of any kind. It provides analytical recommendations, not legal, financial or professional advice.
