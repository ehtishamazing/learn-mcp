import { betterAuth } from "better-auth";
import { jwt, organization } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";

// Step 04: OAuth sign-in with Better Auth, users/sessions/clients in D1.
// Better Auth is free and open source and runs inside this Worker, so no
// paid identity provider account is needed. D1 and KV are Cloudflare free
// tier. The only secret is BETTER_AUTH_SECRET, a Worker secret.
export interface Env {
  NOTES: KVNamespace;
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL?: string;
}

export const RESOURCE = "https://learn-mcp-step-04.ehtishamazing.workers.dev/mcp";

export function createAuth(env: Env) {
  return betterAuth({
    // D1 is used only for auth data (users, sessions, OAuth clients,
    // organizations, members). Business data (notes) stays in KV.
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL ?? "https://learn-mcp-step-04.ehtishamazing.workers.dev",
    emailAndPassword: { enabled: true },
    // Session JWTs share the access-token signing key; disabling /token
    // stops a session JWT being replayed as an MCP access token.
    disabledPaths: ["/token"],
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      // Companies (tenants) and roles: member or admin.
      organization(),
      mcp({
        loginPage: "/sign-in",
        consentPage: "/consent",
        resource: RESOURCE,
        // CIMD is preferred by the 2026-07-28 spec, but @better-auth/cimd
        // needs a custom SSRF-safe fetch transport on Workers (resolve once,
        // pin address, refuse redirects). Until that transport is written,
        // Dynamic Client Registration stays enabled as the fallback the spec
        // still allows, so Claude and ChatGPT can register themselves.
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
      }),
    ],
  });
}

export interface Identity {
  userId: string;
  orgId: string;
  role: string;
}

// Resolve company and role from the membership table on every request, so
// removal or demotion takes effect on the next call. Identity comes from
// the verified token (sub), never from a tool argument. A first sign-in
// creates a personal company where the user is admin (owner).
export async function resolveIdentity(env: Env, userId: string): Promise<Identity> {
  const row = await env.DB.prepare(
    "SELECT organizationId, role FROM member WHERE userId = ? ORDER BY createdAt ASC LIMIT 1",
  ).bind(userId).first<{ organizationId: string; role: string }>();
  if (row) return { userId, orgId: row.organizationId, role: row.role };

  const orgId = crypto.randomUUID();
  const now = new Date().toISOString();
  const user = await env.DB.prepare("SELECT name, email FROM user WHERE id = ?")
    .bind(userId).first<{ name: string; email: string }>();
  const name = user?.name ? `${user.name}'s company` : "Personal company";
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO organization (id, name, slug, createdAt) VALUES (?, ?, ?, ?)",
    ).bind(orgId, name, `personal-${orgId.slice(0, 8)}`, now),
    env.DB.prepare(
      "INSERT INTO member (id, organizationId, userId, role, createdAt) VALUES (?, ?, ?, 'admin', ?)",
    ).bind(crypto.randomUUID(), orgId, userId, now),
  ]);
  return { userId, orgId, role: "admin" };
}
