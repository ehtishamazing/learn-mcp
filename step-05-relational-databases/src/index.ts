import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
interface Env { DB: D1Database }
const ORG = "demo"; // interim: auth/org scoping returns with Neon step; see NOTES
const QUESTIONS: Record<string,string> = {
  monthly_revenue: "SELECT substr(o.order_date,1,7) month, SUM(i.quantity*i.unit_price) revenue FROM orders o JOIN order_items i ON i.org_id=o.org_id AND i.order_id=o.order_id WHERE o.org_id=? GROUP BY month ORDER BY month",
  top_products: "SELECT p.name, SUM(i.quantity) units, SUM(i.quantity*i.unit_price) revenue FROM order_items i JOIN products p ON p.org_id=i.org_id AND p.product_id=i.product_id WHERE i.org_id=? GROUP BY p.name ORDER BY revenue DESC LIMIT 5",
  best_customers: "SELECT c.name, c.city, COUNT(DISTINCT o.order_id) orders, SUM(i.quantity*i.unit_price) spent FROM customers c JOIN orders o ON o.org_id=c.org_id AND o.customer_id=c.customer_id JOIN order_items i ON i.org_id=o.org_id AND i.order_id=o.order_id WHERE c.org_id=? GROUP BY c.name,c.city ORDER BY spent DESC LIMIT 5",
  revenue_by_category: "SELECT cat.name category, SUM(i.quantity*i.unit_price) revenue FROM order_items i JOIN products p ON p.org_id=i.org_id AND p.product_id=i.product_id JOIN categories cat ON cat.org_id=p.org_id AND cat.category_id=p.category_id WHERE i.org_id=? GROUP BY cat.name ORDER BY revenue DESC",
  revenue_by_city: "SELECT c.city, SUM(i.quantity*i.unit_price) revenue FROM customers c JOIN orders o ON o.org_id=c.org_id AND o.customer_id=c.customer_id JOIN order_items i ON i.org_id=o.org_id AND i.order_id=o.order_id WHERE c.org_id=? GROUP BY c.city ORDER BY revenue DESC",
  order_count: "SELECT COUNT(*) orders FROM orders WHERE org_id=?",
  average_order_value: "SELECT ROUND(AVG(total)) avg_order_value FROM (SELECT SUM(i.quantity*i.unit_price) total FROM orders o JOIN order_items i ON i.org_id=o.org_id AND i.order_id=o.order_id WHERE o.org_id=? GROUP BY o.order_id)",
  units_by_product: "SELECT p.name, SUM(i.quantity) units FROM order_items i JOIN products p ON p.org_id=i.org_id AND p.product_id=i.product_id WHERE i.org_id=? GROUP BY p.name ORDER BY units DESC",
  customers_list: "SELECT name,email,city FROM customers WHERE org_id=? ORDER BY name",
  latest_orders: "SELECT o.order_id,o.order_date,c.name customer FROM orders o JOIN customers c ON c.org_id=o.org_id AND c.customer_id=o.customer_id WHERE o.org_id=? ORDER BY o.order_date DESC LIMIT 10",
};
function createServer(env: Env) {
  const server = new McpServer({ name: "learn-mcp-step-05", version: "0.1.0" });
  const out = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }], structuredContent: { result: data } as any });
  server.registerTool("describe_schema", { title: "Describe schema", description: "Explain the normalized sales schema: tables, keys, relationships. Use when asked how the database is designed.", inputSchema: z.object({}), annotations: { readOnlyHint: true } },
    async () => out({ tables: {
      categories: "PK (org_id, category_id), name",
      customers: "PK (org_id, customer_id), name, email UNIQUE per org, city",
      products: "PK (org_id, product_id), FK (org_id, category_id), name, catalog_price",
      orders: "PK (org_id, order_id), FK (org_id, customer_id), order_date",
      order_items: "PK (org_id, order_id, product_id), quantity, unit_price (copy on purpose: sale price frozen)",
      flat_sales: "staging spreadsheet, unnormalized, kept only for comparison" },
      normalForms: "1NF one value per cell; 2NF facts depend on whole composite key; 3NF each fact stored once" }));
  server.registerTool("answer_business_question", { title: "Answer business question", description: "Answer one named sales question with fixed parameterized SQL. Never accepts raw SQL.", inputSchema: z.object({ question: z.enum(Object.keys(QUESTIONS) as [string, ...string[]]) }), annotations: { readOnlyHint: true } },
    async ({ question }) => { const r = await env.DB.prepare(QUESTIONS[question]).bind(ORG).all(); return out({ question, rows: r.results }); });
  server.registerTool("compare_designs", { title: "Compare designs", description: "Show anomalies in flat spreadsheet vs normalized tables, e.g. a customer with two cities.", inputSchema: z.object({}), annotations: { readOnlyHint: true } },
    async () => {
      const flat = await env.DB.prepare("SELECT customer_name, COUNT(DISTINCT customer_city) cities, GROUP_CONCAT(DISTINCT customer_city) city_list FROM flat_sales GROUP BY customer_name HAVING cities>1").all();
      const norm = await env.DB.prepare("SELECT name, city FROM customers WHERE org_id=? AND name IN (SELECT customer_name FROM flat_sales GROUP BY customer_name HAVING COUNT(DISTINCT customer_city)>1)").bind(ORG).all();
      const counts = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM flat_sales) flat_rows,(SELECT COUNT(*) FROM orders WHERE org_id=?) orders,(SELECT COUNT(*) FROM customers WHERE org_id=?) customers").bind(ORG,ORG).first();
      return out({ anomaly: "update anomaly: same customer, two cities in flat table", flat: flat.results, normalized_single_source: norm.results, counts });
    });
  return server;
}
export default { fetch(request: Request, env: Env, ctx: ExecutionContext) { const handler = createMcpHandler(() => createServer(env), { route: "/mcp" }); return handler(request, env, ctx); } };
