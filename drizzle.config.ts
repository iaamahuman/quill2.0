import { defineConfig } from "drizzle-kit";
import { join } from 'path';

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "better-sqlite",
  driver: "better-sqlite",
  dbCredentials: {
    url: "./notes.db"
  }
});
