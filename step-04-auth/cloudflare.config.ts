export default {
  name: "learn-mcp-step-04",
  main: "src/index.ts",
  compatibilityDate: "2026-12-26",
  // Own KV namespace for notes and own D1 database for auth, so earlier
  // steps keep working while graded.
  kvNamespaces: [
    { binding: "NOTES", id: "a152531c87d44ff9bb8a66a05358ba2b" },
  ],
  d1Databases: [
    { binding: "DB", databaseName: "learn-mcp-step-04-auth", databaseId: "aa9ee7cd-8473-4410-a03f-1f8c075385e7" },
  ],
};
