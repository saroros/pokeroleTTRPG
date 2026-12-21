// Komplettes Backup aller Tabellen als JSON (nur lesend).
// Aufruf: node --env-file=.env.production-db scripts/backup-db.mjs <zielordner>
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL fehlt");
const outDir = process.argv[2] ?? ".";

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const { rows: tables } = await client.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name"
  );
  const dump = { createdAt: new Date().toISOString(), tables: {} };
  for (const { table_name } of tables) {
    const { rows } = await client.query(`SELECT * FROM "${table_name}"`);
    dump.tables[table_name] = rows;
  }
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `pokerole-backup-${dump.createdAt.replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify(dump, null, 2));
  console.log("Backup:", file);
  for (const [t, rows] of Object.entries(dump.tables)) console.log(`  ${t}: ${rows.length}`);
} finally {
  await client.end();
}
