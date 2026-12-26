# Bad design vs good design

Bad version: `src/bad-design.ts` — one tool named `manage`, description
"Manages stuff.", loose free-text inputs, no annotations, text-only output.

Good version: `src/index.ts` — `list_notes`, `get_note`, `create_note`,
`delete_note`.

Why the good version gets called correctly more often:

- **Names are search keys.** Clients load tools on demand by searching for
  words from the user's request. "Show my notes" matches `list_notes`;
  nothing in a user's words matches `manage`.
- **Descriptions say when to use each tool.** The model picks from names,
  descriptions and schemas, never from code. "Use when the user asks to
  save a note" beats "Manages stuff."
- **Schemas are guardrails.** `tag` and `sort` are enums, title and body
  have length limits, `id` is required where needed. A wrong value fails
  early with a clear message instead of deep in the handler.
- **One job per tool.** Each tool has its own schema and annotations, so
  the host can treat a read-only list differently from a destructive
  delete (`readOnlyHint` vs `destructiveHint`) and ask before deleting.
- **Structured output.** Results carry ids and fields in
  `structuredContent` plus a short text summary, so the next call (get or
  delete) uses a real id instead of guessing from prose.
- **Recoverable errors.** A missing note returns "No note exists with id
  X. Call list_notes..." — the model can fix the call. The bad version
  would return an opaque failure and the user hears "server is down".
