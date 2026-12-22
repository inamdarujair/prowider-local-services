import { existsSync } from "fs";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

import { connectDB } from "../src/backend/config/db";
import { Lead, Provider, Service, User } from "../src/backend/models";
import {
  SAMPLE_BUSINESS_PROFILES,
  SERVICE_CATALOG,
  SERVICE_CODES,
} from "../src/shared/constants/services";

/**
 * Idempotent migration transforming existing service/provider/lead records
 * to the real local services marketplace identity while preserving all
 * existing _ids, leadAssignments, subscriptions, payments, and counters.
 */
async function runMigration() {
  await connectDB();

  let servicesUpdated = 0;
  for (const code of SERVICE_CODES) {
    const target = SERVICE_CATALOG[code];
    const doc = await Service.findOne({
      $or: [{ code }, { name: code }, { name: target.name }],
    });
    if (doc) {
      doc.code = target.code;
      doc.name = target.name;
      doc.description = target.description;
      await doc.save();
      servicesUpdated += 1;
    }
  }

  let providersUpdated = 0;
  for (let i = 1; i <= 8; i++) {
    const code = `Provider ${i}`;
    const profile = SAMPLE_BUSINESS_PROFILES[code];
    const prov = await Provider.findOne({
      $or: [
        { providerCode: code },
        { providerName: code },
        { providerName: profile.providerName },
      ],
    });
    if (prov) {
      prov.providerCode = code;
      prov.providerName = profile.providerName;
      prov.ownerName = prov.ownerName || profile.ownerName;
      prov.city = prov.city || profile.city;
      prov.contactEmail = prov.contactEmail || profile.email;
      prov.contactMobile = prov.contactMobile || profile.mobile;
      prov.isSample = true;
      await prov.save();

      await User.findByIdAndUpdate(prov.userId, {
        name: profile.providerName,
      });
      providersUpdated += 1;
    }
  }

  // Backfill referenceId, leadStatus, and isSample on existing leads without touching allocationStatus
  const leads = await Lead.find({}).sort({ createdAt: 1 });
  let leadsUpdated = 0;
  let seq = 1001;
  for (const lead of leads) {
    let changed = false;
    if (!lead.referenceId) {
      lead.referenceId = `PRW-${seq}`;
      changed = true;
    }
    if (!lead.leadStatus || lead.leadStatus === "New") {
      lead.leadStatus =
        lead.allocationStatus === "allocated"
          ? "Assigned"
          : "Pending Allocation";
      changed = true;
    }
    if (lead.mobile.startsWith("9820001") && !lead.isSample) {
      lead.isSample = true;
      changed = true;
    }
    if (changed) {
      await lead.save();
      leadsUpdated += 1;
    }
    seq += 1;
  }

  await Promise.all([Service.syncIndexes(), Provider.syncIndexes(), Lead.syncIndexes()]);

  console.log("=== SAAS MIGRATION COMPLETE ===");
  console.log({ servicesUpdated, providersUpdated, leadsUpdated });
  process.exit(0);
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
