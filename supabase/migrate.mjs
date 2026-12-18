import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

if (fs.existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const directUrl = process.env.DIRECT_URL;
if (!directUrl) {
  console.error("Error: DIRECT_URL belum diisi di .env.local");
  process.exit(1);
}

const schemaPath = path.join(process.cwd(), "supabase", "schema.sql");
const sql = fs.readFileSync(schemaPath, "utf8");

const client = new Client({
  connectionString: directUrl,
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  console.log("Terhubung ke PostgreSQL Supabase...");
  await client.query(sql);
  console.log("Migrasi supabase/schema.sql berhasil dijalankan.");
} catch (error) {
  console.error("Gagal menjalankan migrasi:", error);
  process.exitCode = 1;
} finally {
  await client.end();
}
