import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

function loadRootEnv(rootDir: string): void {
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^"(.*)"$/, "$1");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

export default async function globalSetup() {
  const rootDir = path.resolve(currentDir, "../../../..");
  loadRootEnv(rootDir);

  const testDbUrl =
    process.env.TEST_DATABASE_URL ??
    "postgresql://nocturne:nocturne_dev_pass@localhost:5432/nocturne_test?schema=public";

  execSync(
    'pnpm --filter @nocturne/api exec prisma db execute --stdin --schema prisma/schema.prisma <<\'SQL\'\nTRUNCATE TABLE "bookings", "refresh_tokens", "events", "users" RESTART IDENTITY CASCADE;\nSQL',
    {
      cwd: rootDir,
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: testDbUrl },
    },
  );

  execSync("pnpm --filter @nocturne/api db:seed", {
    cwd: rootDir,
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: testDbUrl, BCRYPT_SALT_ROUNDS: "4" },
  });
}
