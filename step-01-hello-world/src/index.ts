import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// Fresh server per request: nothing request-scoped lives in module scope.
function createServer() {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "0.1.0" });

  server.registerTool(
    "greet",
    {
      title: "Greet",
      description: "Greet a person by name. Use when the user asks for a greeting for someone.",
      inputSchema: z.object({ name: z.string().min(1).describe("Name of the person to greet") }),
      annotations: { readOnlyHint: true },
    },
    async ({ name }) => ({
      content: [{ type: "text" as const, text: `Assalamu alaikum, ${name}! Welcome to Stockroom.` }],
    }),
  );

  server.registerTool(
    "get_time",
    {
      title: "Get current time",
      description: "Get the current time, optionally in an IANA timezone such as Asia/Karachi. Use when the user asks what time it is.",
      inputSchema: z.object({ timezone: z.string().optional().describe("IANA timezone, e.g. Asia/Karachi") }),
      annotations: { readOnlyHint: true },
    },
    async ({ timezone }) => {
      const tz = timezone ?? "UTC";
      try {
        const text = new Intl.DateTimeFormat("en-GB", { timeZone: tz, dateStyle: "full", timeStyle: "long" }).format(new Date());
        return { content: [{ type: "text" as const, text: `${text} (${tz})` }] };
      } catch {
        return { content: [{ type: "text" as const, text: `Unknown timezone "${tz}". Use an IANA name such as Asia/Karachi.` }], isError: true };
      }
    },
  );

  return server;
}

const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
  fetch(request: Request, env: unknown, ctx: never) {
    return handler(request, env, ctx);
  },
};
