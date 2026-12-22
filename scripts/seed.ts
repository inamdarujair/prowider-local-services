import { existsSync } from "fs";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

import { seedDatabase } from "../src/backend/jobs/seed";

async function main() {
  try {
    const result = await seedDatabase();
    console.log("Seed completed:", result);
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
}

main();
