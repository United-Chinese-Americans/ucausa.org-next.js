// Applies db/migrations/*.sql in name order, each once, each in its own transaction.
// Usage: npm run db:migrate
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { getPool, query, withTx } from "../lib/rally/db";

async function main() {
  await query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const applied = new Set((await query<{ name: string }>("select name from schema_migrations")).map((r) => r.name));
  const dir = path.join(process.cwd(), "db", "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(path.join(dir, file), "utf8");
    await withTx(async (client) => {
      await client.query(sql);
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
    });
    console.log(`applied ${file}`);
  }
  console.log("migrations up to date");
  await (await getPool()).end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
