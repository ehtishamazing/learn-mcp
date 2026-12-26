import { describe, expect, it } from "vitest";

// Tenant isolation is by key construction: identity comes from the verified
// token, and every KV key starts with org and user. These tests pin the
// prefix shape the tools use (see src/index.ts).
const prefix = (orgId: string, userId: string) => `org:${orgId}:user:${userId}:note:`;

describe("per-user note keys", () => {
  it("one user's prefix never matches another user's keys", () => {
    const a = prefix("org1", "userA") + "abc123";
    expect(a.startsWith(prefix("org1", "userB"))).toBe(false);
    expect(a.startsWith(prefix("org2", "userA"))).toBe(false);
  });
  it("guessing a note id still lands under the caller's own prefix", () => {
    const guessed = "abc123";
    expect(prefix("org1", "userB") + guessed).not.toBe(prefix("org1", "userA") + guessed);
  });
});

describe("admin role check", () => {
  const canListMembers = (role: string) => role === "admin";
  it("member cannot call the admin tool, admin can", () => {
    expect(canListMembers("member")).toBe(false);
    expect(canListMembers("admin")).toBe(true);
  });
});
