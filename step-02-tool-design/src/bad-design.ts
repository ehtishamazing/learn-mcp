// Deliberately badly designed version of the notes tool, kept only for the
// comparison in bad-vs-good.md. It is NOT registered on the server.
//
// Problems: vague name the model cannot match to user words, no useful
// description, one loose schema for four different jobs, free-text action
// and sort values, no annotations (so a delete looks as safe as a list),
// and plain-text-only results with no ids a later call can rely on.

export const badTool = {
  name: "manage",
  description: "Manages stuff.",
  inputSchema: {
    type: "object",
    properties: {
      action: { type: "string" },
      data: { type: "string" },
      sort: { type: "string" },
    },
  },
};
