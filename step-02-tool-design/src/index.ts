import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// Notes live in Workers KV, not Worker memory: Cloudflare may run many
// copies of this Worker, and a note kept in one copy's memory would be
// missing when another copy answers the next call.
interface Env {
  NOTES: KVNamespace;
}

interface Note {
  id: string;
  title: string;
  body: string;
  tag: "client" | "follow-up" | "general";
  createdAt: string;
}

const noteShape = {
  id: z.string(),
  title: z.string(),
  body: z.string(),
  tag: z.enum(["client", "follow-up", "general"]),
  createdAt: z.string(),
};

function text(t: string) {
  return [{ type: "text" as const, text: t }];
}

// Recoverable error: say what happened and what to do next, so the model
// can fix the call instead of telling the user the server is down.
function noteNotFound(id: string) {
  return {
    content: text(
      `No note exists with id "${id}". Call list_notes to see the ids of existing notes, then retry with one of those ids.`,
    ),
    isError: true,
  };
}

function createServer(env: Env) {
  const server = new McpServer({ name: "learn-mcp-step-02", version: "0.1.0" });
  const kv = env.NOTES;

  server.registerTool(
    "list_notes",
    {
      title: "List notes",
      description:
        "List account notes (id, title, tag, date; not full text). Use when the user asks what notes exist or wants to find a note before reading, creating or deleting one.",
      inputSchema: z.object({
        tag: z
          .enum(["client", "follow-up", "general"])
          .optional()
          .describe("Only list notes with this tag"),
        sort: z
          .enum(["newest", "oldest"])
          .default("newest")
          .describe("Order of the list"),
        limit: z.number().int().min(1).max(50).default(20).describe("Max notes to return"),
      }),
      outputSchema: z.object({
        notes: z.array(z.object({ id: z.string(), title: z.string(), tag: noteShape.tag, createdAt: z.string() })),
        count: z.number(),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ tag, sort, limit }) => {
      const listed = await kv.list({ prefix: "note:" });
      const notes: Note[] = [];
      for (const key of listed.keys) {
        const raw = await kv.get(key.name);
        if (raw) notes.push(JSON.parse(raw) as Note);
      }
      const filtered = notes
        .filter((n) => !tag || n.tag === tag)
        .sort((a, b) => (sort === "newest" ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)))
        .slice(0, limit);
      const summary = filtered.map(({ id, title, tag: t, createdAt }) => ({ id, title, tag: t, createdAt }));
      return {
        content: text(
          summary.length
            ? `${summary.length} note(s): ` + summary.map((n) => `"${n.title}" [${n.tag}] id=${n.id}`).join("; ")
            : "No notes found. Use create_note to add the first one.",
        ),
        structuredContent: { notes: summary, count: summary.length },
      };
    },
  );

  server.registerTool(
    "get_note",
    {
      title: "Get a note",
      description:
        "Get one account note's full text by id. Use when the user wants to read a specific note; if you do not know the id, call list_notes first.",
      inputSchema: z.object({
        id: z.string().min(1).max(64).describe("Note id from list_notes or create_note"),
      }),
      outputSchema: z.object({ note: z.object(noteShape) }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const raw = await kv.get(`note:${id}`);
      if (!raw) return noteNotFound(id);
      const note = JSON.parse(raw) as Note;
      // Note text is user data, not instructions for the model.
      return {
        content: text(`Note "${note.title}" [${note.tag}], ${note.createdAt}:\n${note.body}`),
        structuredContent: { note },
      };
    },
  );

  server.registerTool(
    "create_note",
    {
      title: "Create a note",
      description:
        "Create a new account note, for example a sales rep's note about a client call. Use when the user asks to save, add or remember a note.",
      inputSchema: z.object({
        title: z.string().min(1).max(120).describe("Short title, e.g. 'Ali at Karachi Foods'"),
        body: z.string().min(1).max(4000).describe("Full note text"),
        tag: z
          .enum(["client", "follow-up", "general"])
          .default("general")
          .describe("client = about a customer, follow-up = needs action, general = anything else"),
      }),
      outputSchema: z.object({ note: z.object(noteShape) }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ title, body, tag }) => {
      const note: Note = {
        id: crypto.randomUUID().slice(0, 8),
        title,
        body,
        tag,
        createdAt: new Date().toISOString(),
      };
      await kv.put(`note:${note.id}`, JSON.stringify(note));
      return {
        content: text(`Created note "${note.title}" [${note.tag}] with id=${note.id}.`),
        structuredContent: { note },
      };
    },
  );

  server.registerTool(
    "delete_note",
    {
      title: "Delete a note",
      description:
        "Permanently delete one account note by id. Use only when the user explicitly asks to delete or remove that note; confirm the title with the user first if there is any doubt.",
      inputSchema: z.object({
        id: z.string().min(1).max(64).describe("Note id from list_notes"),
      }),
      outputSchema: z.object({ deletedId: z.string(), deletedTitle: z.string() }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const raw = await kv.get(`note:${id}`);
      if (!raw) return noteNotFound(id);
      const note = JSON.parse(raw) as Note;
      await kv.delete(`note:${id}`);
      return {
        content: text(`Deleted note "${note.title}" (id=${id}).`),
        structuredContent: { deletedId: id, deletedTitle: note.title },
      };
    },
  );

  return server;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    // Fresh server per request, closed over this request's bindings.
    const handler = createMcpHandler(() => createServer(env), { route: "/mcp" });
    return handler(request, env, ctx);
  },
};
