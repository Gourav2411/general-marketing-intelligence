# Production system plan and acceptance gates

General Marketing Intelligence is a local-first MCP with a production foundation. “Live” means more than exposing an HTTP endpoint: every layer below has an explicit acceptance gate. The hosted implementation is still a reference deployment until the external infrastructure items are completed.

## Capability map

| Product capability | Implemented foundation | Production acceptance gate |
| --- | --- | --- |
| Hosted MCP | Stateless Streamable HTTP at `/mcp`, OAuth protected-resource metadata, `/healthz`, `/readyz`, graceful shutdown | TLS reverse proxy, load test, independent security review |
| Authentication | JWT verification through HTTPS JWKS, issuer/audience checks, RS256/ES256 allowlist | Managed OAuth 2.1/OIDC provider, key rotation and revocation drill |
| Multi-tenant workspaces | Required `tenant_id` and `account_id` claims; encrypted tenant credentials; account-scoped runtime state | Managed secret store, database row-level security, tenant-deletion drill |
| Connector setup | `setup`, `connect:google`, `doctor`, catalog and diagnostics | Browser consent flows and managed token refresh |
| Normalized data | Versioned semantic model, evidence provenance, lineage, snapshots and deterministic calculations | Contract tests for every connector version and migration rehearsal |
| Storage and jobs | SQLite locally, Postgres repositories for hosted evidence/decisions, resumable idempotent monitoring jobs | Hosted queue, scheduler, dead-letter policy, backup and restore test |
| Intelligence | Governed corpus, deterministic retrieval fallback, optional embeddings, nine evaluators and numeric provenance | Blinded benchmark thresholds and editorial review cadence |
| Account memory | Decision, outcome and learning loop; final measured outcomes update account priors | Retention/export/delete controls verified per tenant |
| Human approval | Preview, immutable payload hash, expiry, explicit approval, separate execution and audit | Admin RBAC, break-glass policy and adapter-specific rollback drills |
| Decision interface | Router and executive decision tools with evidence, alternatives, guardrails and stop/scale rules | Hosted web workflow for review, comments and approval |
| Dashboards | User-defined local boards and live GA4/GSC charts | Authenticated hosted dashboard with saved views and tenant sharing |
| Operations | Privacy-filtered telemetry, request IDs, rate limits, body limits, host/origin validation, CI/security workflows | Central metrics/traces, alert routing, SLOs, incident response and on-call |

## Hosted token contract

Every access token must include:

```json
{
  "sub": "user-123",
  "tenant_id": "organization-123",
  "account_id": "brand-or-business-unit-123",
  "roles": ["viewer"],
  "sources": ["gsc", "ga4"]
}
```

Roles are hierarchical:

- `viewer`: read evidence, reports, decisions, learning, dashboards and audit summaries.
- `analyst`: viewer access plus snapshots, monitoring cycles, decisions, outcomes and action previews.
- `admin`: analyst access plus approval and execution of enabled bounded adapters.

The hosted tool policy is an explicit allowlist. A newly registered MCP tool is denied until its sources and minimum role are reviewed and added to `src/hosted/policy.ts`. CI tests require all public tools to have a hosted policy.

## Deployment boundary

The included `Dockerfile` runs as a non-root user and exposes only the hosted process. Persist `HOSTED_DATA_DIR` on an encrypted volume for a single-instance reference deployment. For a real multi-instance service, replace filesystem credentials, JSONL audit storage, SQLite monitoring state and process-memory rate limiting with managed services before scaling horizontally.

Set `NODE_ENV=production`. Production configuration rejects non-HTTPS public, issuer, JWKS and origin URLs. Set `HOSTED_ALLOWED_HOSTS` to the externally forwarded host and configure the proxy to overwrite, not append, forwarding headers.

## Definition of done

The system is production-ready only when all external gates in the table are evidenced in release notes. A passing unit test or working demo does not by itself satisfy availability, security, privacy, recovery or operational-readiness requirements.
