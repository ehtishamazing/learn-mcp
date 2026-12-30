Live MCP URL: https://learn-mcp-step-04.ehtishamazing.workers.dev/mcp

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

Deployed 26 December 2026 on the Cloudflare free tier: D1
learn-mcp-step-04-auth created, migrations/0001_auth.sql applied (15 auth
tables), BETTER_AUTH_SECRET set as a Worker secret (value never committed),
Worker learn-mcp-step-04 deployed with KV + D1 bindings. Bundling note:
esbuild output failed Cloudflare startup validation (zod class init order);
rolldown with codeSplitting disabled produced the working bundle.

Verified live against the deployed URL: /mcp without a token returns 401
with WWW-Authenticate pointing at /.well-known/oauth-protected-resource/mcp;
that document names the resource and authorization server; authorization
server metadata lists authorize, token, jwks and registration endpoints;
unauthenticated authorize redirects to /sign-in and resumes to /consent
after sign-up; a test account signed up, a client registered by Dynamic
Client Registration, consent was granted, an access token was issued, and
tools/list, create_note, list_notes and admin-only list_company_members
all returned 200 with the test user as admin of their personal company.
Test notes belong to the test account only. TypeScript typecheck and the
isolation/role unit tests (test/isolation.test.ts, 3 tests) also pass.

Screenshots: claude.png and chatgpt.png added 30 December 2026. Both show
the Step04 connector saving the note "Step 04 sign-in works" (tag general),
listing my notes, and listing company members after sign-in and consent.
Defence video: TODO link (script ready, steps 1 to 4).

## Reflection

I learned that auth is not just a login screen. The client has to register,
I sign in, I allow consent, and only then do the tools work with my own
notes. The hard part was understanding why a connector can be added but
still do nothing until consent is done. Seeing create_note, list_notes and
list_company_members work in both Claude and ChatGPT made it click. Next I
want to understand tokens and roles better, especially admin-only tools.
