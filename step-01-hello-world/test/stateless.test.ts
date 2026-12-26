import { describe, expect, it } from "vitest";
import worker from "../src/index";

function call(name: string) {
  return worker.fetch(new Request("http://localhost/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", host: "localhost", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "greet", arguments: { name } } }),
  }), {}, {} as never);
}

describe("stateless greet", () => {
  it("20 concurrent calls keep their own names", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `Person${i}`);
    const texts = await Promise.all(names.map(async (n) => (await call(n)).text()));
    texts.forEach((t, i) => expect(t).toContain(names[i]));
  });
});
