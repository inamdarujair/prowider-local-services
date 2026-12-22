import { existsSync } from "fs";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

import { connectDB } from "../src/backend/config/db";
import { User } from "../src/backend/models";
import { hashPassword } from "../src/backend/services/auth.service";

async function main() {
  const adminPassword = process.env.ADMIN_NEW_PASSWORD;
  const providerPassword = process.env.PROVIDER_NEW_PASSWORD;

  if (!adminPassword && !providerPassword) {
    console.error(
      "Provide ADMIN_NEW_PASSWORD and/or PROVIDER_NEW_PASSWORD environment variables."
    );
    process.exit(1);
  }

  await connectDB();

  let updatedAdmins = 0;
  let updatedProviders = 0;

  if (adminPassword) {
    if (adminPassword.length < 10) {
      throw new Error("ADMIN_NEW_PASSWORD must be at least 10 characters.");
    }
    const hash = await hashPassword(adminPassword);
    const res = await User.updateMany(
      { role: "admin" },
      { $set: { passwordHash: hash } }
    );
    updatedAdmins = res.modifiedCount;
  }

  if (providerPassword) {
    if (providerPassword.length < 10) {
      throw new Error("PROVIDER_NEW_PASSWORD must be at least 10 characters.");
    }
    const hash = await hashPassword(providerPassword);
    const res = await User.updateMany(
      { role: "provider" },
      { $set: { passwordHash: hash } }
    );
    updatedProviders = res.modifiedCount;
  }

  console.log("Password rotation complete:", {
    updatedAdmins,
    updatedProviders,
  });
  process.exit(0);
}

main().catch((err) => {
  console.error("Password rotation failed:", err);
  process.exit(1);
});
