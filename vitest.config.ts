import { defineConfig } from "vitest/config";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";

// Integration tests use the real Cloud SQL database and buckets from .env.local;
// they skip themselves when those variables are missing.
if (existsSync(".env.local")) loadEnvFile(".env.local");

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
