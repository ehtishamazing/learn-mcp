# Step 06 assessment (26 Dec 2026)

Step 06 cannot be completed on D1. It requires Neon Postgres specifically:
Hyperdrive in front of Neon, a least-privilege Postgres role with
NOBYPASSRLS, FORCE row-level security with USING/WITH CHECK policies on
current_setting('app.tenant_id'), cursor pagination, transactional
create_order, data-matrix tests. D1/SQLite has no RLS, roles, or Hyperdrive
Postgres pooling, so a D1 version would not meet the checklist.

Blocker: Neon account (free tier) must be created by Ehtisham.
Instructions: neon.com, Sign up (GitHub or email), free plan, create
project "learn-mcp", create branch "step-05" and "step-06", copy the
connection string for step-05 branch and store it via the secure entry
link Finch sends (never paste in chat, never commit). Then Finch ports
step 05 migrations to Postgres, builds step 06 tools + RLS + tests,
deploys learn-mcp-step-06 free on Cloudflare.

Cost: Neon free tier, Cloudflare free tier, Hyperdrive free tier. $0.
