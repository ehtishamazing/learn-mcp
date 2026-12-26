export default {
  name: "learn-mcp-step-04",
  main: "src/index.ts",
  compatibilityDate: "2026-12-26",
  // Own KV namespace for notes and own D1 database for auth, so earlier
  // steps keep working while graded. D1 id is filled in once the database
  // learn-mcp-step-04-auth exists (see NOTES.md blocker).
  kvNamespaces: [
    { binding: "NOTES", id: "a152531c87d44ff9bb8a66a05358ba2b" },
  ],
  d1Databases: [
    { binding: "DB", databaseName: "learn-mcp-step-04-auth", databaseId: "REPLACE_WITH_D1_ID" },
  ],
};
