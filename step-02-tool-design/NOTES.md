Live MCP URL: https://learn-mcp-step-02.ehtishamazing.workers.dev/mcp

# Step 02 Notes

Deployed: 26 December 2026, Cloudflare Workers free tier, worker learn-mcp-step-02.

Tools: list_notes, get_note, create_note, delete_note. Notes are stored in a
Workers KV namespace bound as NOTES, not in Worker memory, because Cloudflare
may run many copies of the Worker and a note kept in one copy's memory would
be missing when another copy answers.

Design choices: names use the user's words (notes), descriptions say when to
use each tool, tag and sort are enums, title/body/id have length limits, each
tool returns structuredContent plus a short text summary, read tools are
readOnlyHint and delete_note is destructiveHint. A missing note returns a
recoverable error telling the model to call list_notes. Bad-vs-good
comparison: bad-vs-good.md (bad version in src/bad-design.ts, not registered).

Verified live: tools/list returns the four tools; create_note, list_notes,
get_note and delete_note exercised against the deployed URL.

Screenshots: TODO claude.png and chatgpt.png showing the model choosing the
right notes tool in Claude and ChatGPT.

## Reflection

TODO (Ehtisham, in your own words): what I learned, what was hard and how I got past it, what I will learn next on my own.
