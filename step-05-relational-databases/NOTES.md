Live MCP URL: https://learn-mcp-step-05.ehtishamazing.workers.dev/mcp

# Step 05 Notes

Interim deviation, stated honestly: the README requires Neon Postgres.
No Neon account exists yet and creating one is the account owner's step,
so this step is built and deployed on free Cloudflare D1 (SQLite) with the
same schema design, migrations, seed data and read-only tools. When the
Neon account is created, db/migrations/0001_sales.sql ports to Postgres
with type changes only, and auth/org scoping from step 04 is wired back in
(rows already carry org_id; demo org is used until then). Nothing paid.

Built: flat_sales staging table (102 order lines, one year, customer and
product facts repeated on every row, Ali Khan deliberately in two cities),
then normalized categories, customers, products, orders, order_items with
composite (org_id, id) primary keys, org-scoped foreign keys, UNIQUE email
per org, CHECK quantity/price > 0. Tools: describe_schema,
answer_business_question (10 named fixed parameterized queries, no raw SQL
from the model), compare_designs (shows the two-cities update anomaly).
Verified live: tools/list, best_customers, compare_designs.

## Normalization walkthrough
1NF: one value per cell, no repeating product groups; each order line is
its own row. 2NF: with composite key (order_id, product_id), customer and
product facts depend on only part of the key, so they move to customers and
products. 3NF: category name depends on category, city on customer; each
fact stored once. Copy on purpose: order_items.unit_price freezes the sale
price even if catalog_price changes later.

## ER diagram
```mermaid
erDiagram
  categories ||--o{ products : contains
  customers ||--o{ orders : places
  orders ||--o{ order_items : has
  products ||--o{ order_items : "sold in"
```

Screenshots: TODO claude.png and chatgpt.png (schema explanation plus a
business question).

## Reflection
TODO (Ehtisham, in your own words): what I learned, what was hard and how I
got past it, what I will learn next on my own.
