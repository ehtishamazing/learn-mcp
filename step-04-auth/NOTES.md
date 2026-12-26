Live MCP URL: https://learn-mcp-step-04.ehtishamazing.workers.dev/mcp (not deployed yet, see blocker below)

# Step 04 Notes

What was built: the step 03 notes server behind OAuth sign-in. Better Auth
(free, open source, runs inside the Worker, no paid identity provider) with
the mcp() plugin as OAuth server, jwt() plugin, and organization() plugin
for companies and roles (member/admin). D1 holds only auth data (users,
sessions, OAuth clients, organizations, members); schema generated from the
plugins is in migrations/0001_auth.sql (15 tables). Notes stay in a new KV
namespace learn-mcp-step-04-notes, every key prefixed
org:<orgId>:user:<userId>:note:<noteId>, so each user lists and reads only
their own notes. Identity comes from the verified token subject; company
and role are re-read from the member table on every request, so removal or
demotion applies on the next call. First sign-in creates a personal company
with the user as admin. New admin-only list_company_members tool checks the
role in the handler on every call and returns a 403-style error for members.
Sign-in and consent pages are served by the Worker at /sign-in and /consent
(email and password, free). /mcp without a token returns 401 with RFC 9728
discovery info via requireMcpAuth; audience is bound to the /mcp resource.

Client registration: CIMD is preferred by the 2026-07-28 spec, but
@better-auth/cimd on Workers needs a custom SSRF-safe fetch transport
(resolve once, pin address, refuse redirects), which is not written yet.
Dynamic Client Registration is enabled as the fallback the spec still
allows, so Claude and ChatGPT register themselves. Which one each client
used will be recorded here after the first real sign-in.

SSO / Enterprise-Managed Authorization: not built (optional step 9). SSO
proves who a person is through their company identity provider; the server
still decides company and role. Enterprise-Managed Authorization differs:
the company IdP grants access for employees up front (ID-JAG), so no
per-employee consent screen; the auth server would verify the ID-JAG
against the IdP keys, issuer, audience and expiry, map subject/email to a
user and company, then issue its own token. No free test IdP account was
created for this step.

Verified so far: TypeScript typecheck passes, isolation/role unit tests
pass (test/isolation.test.ts, 3 tests), esbuild bundle builds, auth schema
SQL generated from the exact plugin set. Live OAuth flow not yet verified.

BLOCKER (deploy): the Cloudflare API token (panaversity-mcp-deploy, Edit
Cloudflare Workers template) has no D1 permission: D1 list/create return
401 Authentication error. KV namespace was created fine. Fix, one minute:
Cloudflare dashboard, My Profile, API Tokens, edit panaversity-mcp-deploy,
add permission Account > D1 > Edit, save. Then: create D1
learn-mcp-step-04-auth, apply migrations/0001_auth.sql, set
BETTER_AUTH_SECRET as a Worker secret, deploy learn-mcp-step-04 with KV +
D1 bindings, verify 401/discovery/sign-in, screenshots, tag step-04-done.

Screenshots: TODO claude.png and chatgpt.png showing signing in and using
own notes in Claude and ChatGPT, after deploy.
Defence video: TODO link (script ready, steps 1 to 4).

## Reflection

TODO (Ehtisham, in your own words): what I learned, what was hard and how I got past it, what I will learn next on my own.
