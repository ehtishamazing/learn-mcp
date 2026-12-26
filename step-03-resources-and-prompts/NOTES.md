Live MCP URL: https://learn-mcp-step-03.ehtishamazing.workers.dev/mcp

# Step 03 Notes

Deployed: 26 December 2026, Cloudflare Workers free tier, worker
learn-mcp-step-03, own KV namespace learn-mcp-step-03-notes bound as NOTES.

What was built: the step 02 notes tools (list_notes, get_note, create_note,
delete_note) plus the other two MCP primitives over the same KV data.
Each note is a resource at note://{id} (resource template with list and id
completion; resources/list shows every note, resources/read returns its
text). One prompt, summarize_notes, takes an optional tag argument and
returns a ready-made user message telling the model to list and read notes
and summarize them grouped by client with follow-ups called out.
create_note and delete_note call sendResourceListChanged().

Tool, resource or prompt, feature by feature:
- Searching, listing, creating and deleting notes are tools, because the
  model decides when to act and passes arguments it chooses.
- A single note a rep wants in the chat is a resource, because it is fixed
  data at an address and the app or user chooses to attach it; the model
  does not read resources on its own.
- "Summarize my notes" is a prompt, because a person picks that ready-made
  request and supplies the tag. The server returns messages only; the model
  does the summarizing in the chat.
Nothing needs to move. Keeping the tools as well means the same data stays
reachable in clients that do not surface resources or prompts.

Why prompts are rarely used today: they are still in the spec, but few
clients surface them well. A skill served over MCP (step 10) differs in who
picks it and when it loads: the model loads the skill when the task needs
it, instead of the user picking a template from a menu, so the procedure
travels with the server and works across clients without retyping.

List-changed notification: it only reaches clients holding an open
subscriptions/listen stream on the same handler. This server is stateless
and creates a fresh server per request, so most clients will simply see the
new list next time they ask. That is fine for this step; the notification
call is in place for clients that do listen.

Verified live 26 December 2026: tools/list, create_note, resources/
templates/list (note://{id}), resources/list, resources/read of the created
note, prompts/list and prompts/get summarize_notes with tag=general all
answered correctly from the deployed URL.

Screenshots: TODO claude.png and chatgpt.png showing a note attached as a
resource and the summarize_notes prompt run in Claude and ChatGPT (or MCP
Inspector if a client does not show them).

## Reflection

TODO (Ehtisham, in your own words): what I learned, what was hard and how I got past it, what I will learn next on my own.
