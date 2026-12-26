export default {
  name: "learn-mcp-step-02",
  main: "src/index.ts",
  compatibilityDate: "2026-12-26",
  // Notes are stored in Workers KV (bound as NOTES), not Worker memory,
  // so every copy of the Worker reads the same notes.
  kvNamespaces: [
    { binding: "NOTES", id: "e679473220814dd682985eae2e3aae1a" },
  ],
};
