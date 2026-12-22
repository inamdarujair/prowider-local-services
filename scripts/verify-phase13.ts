import { existsSync } from "fs";
import assert from "node:assert/strict";
import { io as ioClient } from "socket.io-client";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

import { connectDB } from "../src/backend/config/db";
import {
  User,
  Service,
  Provider,
  Lead,
  LeadAssignment,
  AllocationCounter,
  Subscription,
  Payment,
  PaymentEvent,
  Notification,
} from "../src/backend/models";
import { seedDatabase } from "../src/backend/jobs/seed";
import { signWebhookPayload } from "../src/backend/services/webhook.service";

const BASE_URL = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3097";

async function cleanupTestData() {
  await Promise.all([
    Lead.deleteMany({}),
    LeadAssignment.deleteMany({}),
    Payment.deleteMany({}),
    PaymentEvent.deleteMany({}),
    Notification.deleteMany({}),
    AllocationCounter.updateMany({}, { $set: { rotationPosition: 0 } }),
    Provider.updateMany(
      {},
      { $set: { monthlyLeadCount: 0, isActive: true, subscriptionStatus: "active" } }
    ),
  ]);
}

async function main() {
  console.log("=== PHASE 13: LIVE MONGODB ATLAS VERIFICATION ===");

  // 1. Connectivity & Health Endpoint (wait briefly for server readiness)
  await connectDB();
  let healthRes: Response | null = null;
  for (let i = 0; i < 15; i++) {
    try {
      healthRes = await fetch(`${BASE_URL}/api/health`);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  assert.ok(healthRes, "Server did not become ready on " + BASE_URL);
  const healthData = await healthRes.json();
  assert.equal(healthRes.status, 200);
  assert.equal(healthData.dbConnected, true);
  console.log("PASS [Health]:", healthData);

  // 2. Idempotent Seed Verification
  const seed2 = await seedDatabase();
  assert.equal(seed2.servicesCount, 3);
  assert.equal(seed2.providersCount, 8);
  console.log("PASS [Idempotent Seed]:", seed2);

  // 3. Ensure Indexes & Verify Collections
  const models = [
    User,
    Service,
    Provider,
    Lead,
    LeadAssignment,
    AllocationCounter,
    Subscription,
    Payment,
    PaymentEvent,
    Notification,
  ];
  for (const m of models) {
    await m.syncIndexes();
  }
  const leadIndexes = await Lead.collection.indexes();
  const assignmentIndexes = await LeadAssignment.collection.indexes();
  const eventIndexes = await PaymentEvent.collection.indexes();

  assert.ok(
    leadIndexes.some((idx) => idx.unique && idx.key?.mobile === 1 && idx.key?.serviceId === 1),
    "Lead unique compound index (mobile + serviceId) missing"
  );
  assert.ok(
    assignmentIndexes.some((idx) => idx.unique && idx.key?.leadId === 1 && idx.key?.providerId === 1),
    "LeadAssignment unique index (leadId + providerId) missing"
  );
  assert.ok(
    eventIndexes.some((idx) => idx.unique && idx.key?.eventId === 1),
    "PaymentEvent unique index (eventId) missing"
  );
  console.log("PASS [Collections & Unique Indexes]: All 10 models & unique indexes verified.");

  // Start from clean lead/quota state
  await cleanupTestData();

  // 4. Socket.IO two-session connection
  const clientA = ioClient(BASE_URL, { path: "/socket.io", transports: ["websocket", "polling"] });
  const clientB = ioClient(BASE_URL, { path: "/socket.io", transports: ["websocket", "polling"] });

  const eventsA: string[] = [];
  const eventsB: string[] = [];
  clientA.on("lead:created", () => eventsA.push("lead:created"));
  clientA.on("lead:assigned", () => eventsA.push("lead:assigned"));
  clientA.on("quota:updated", () => eventsA.push("quota:updated"));
  clientB.on("lead:created", () => eventsB.push("lead:created"));
  clientB.on("lead:assigned", () => eventsB.push("lead:assigned"));
  clientB.on("quota:updated", () => eventsB.push("quota:updated"));

  await Promise.all([
    new Promise<void>((res) => clientA.on("connect", () => res())),
    new Promise<void>((res) => clientB.on("connect", () => res())),
  ]);
  console.log("PASS [Socket.IO]: 2 client sessions connected.");

  // 5. Customer Enquiry Creation, Retrieval & Service 1 Allocation
  const mobile1 = "9876543210";
  const createRes1 = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Aarav Sharma",
      mobile: mobile1,
      city: "Bengaluru",
      serviceName: "Service 1",
      description: "Need full residential electrical wiring inspection.",
    }),
  });
  const createData1 = await createRes1.json();
  assert.equal(createRes1.status, 201);
  assert.equal(createData1.allocationStatus, "allocated");
  assert.equal(createData1.assignedProviders.length, 3);
  const s1Names = createData1.assignedProviders.map((p: { providerName: string }) => p.providerName);
  assert.ok(s1Names.includes("Provider 1"));
  assert.ok(s1Names.every((n: string) => ["Provider 1", "Provider 2", "Provider 3", "Provider 4"].includes(n)));

  // Wait briefly for Socket.IO broadcast delivery
  await new Promise((r) => setTimeout(r, 400));
  assert.ok(eventsA.includes("lead:created") && eventsA.includes("lead:assigned") && eventsA.includes("quota:updated"));
  assert.ok(eventsB.includes("lead:created") && eventsB.includes("lead:assigned") && eventsB.includes("quota:updated"));
  console.log("PASS [CRUD + Service 1 + Socket.IO 2-client broadcast]:", s1Names);

  // 6. Duplicate mobile + same service prevention (HTTP 409)
  const dupRes = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Aarav Duplicate",
      mobile: mobile1,
      city: "Bengaluru",
      serviceName: "Service 1",
      description: "Duplicate attempt for same mobile and Service 1.",
    }),
  });
  assert.equal(dupRes.status, 409);
  console.log("PASS [Duplicate mobile + Service 1 rejected]: HTTP 409");

  // 7. Same mobile + DIFFERENT service allowed (Service 2 & Service 3)
  const createRes2 = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Aarav Sharma",
      mobile: mobile1,
      city: "Bengaluru",
      serviceName: "Service 2",
      description: "Commercial HVAC inspection for office suite.",
    }),
  });
  const createData2 = await createRes2.json();
  assert.equal(createRes2.status, 201);
  assert.equal(createData2.allocationStatus, "allocated");
  const s2Names = createData2.assignedProviders.map((p: { providerName: string }) => p.providerName);
  assert.ok(s2Names.includes("Provider 5"));
  assert.ok(s2Names.every((n: string) => ["Provider 5", "Provider 6", "Provider 7", "Provider 8"].includes(n)));

  const createRes3 = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Aarav Sharma",
      mobile: mobile1,
      city: "Bengaluru",
      serviceName: "Service 3",
      description: "Enterprise multi-domain compliance audit project.",
    }),
  });
  const createData3 = await createRes3.json();
  assert.equal(createRes3.status, 201);
  assert.equal(createData3.allocationStatus, "allocated");
  const s3Names = createData3.assignedProviders.map((p: { providerName: string }) => p.providerName);
  assert.ok(s3Names.includes("Provider 1") && s3Names.includes("Provider 4"));
  assert.equal(new Set(s3Names).size, 3);
  console.log("PASS [Same mobile different services + S2/S3 rules]:", { s2Names, s3Names });

  // 8. Inactive provider & Mandatory provider quota exhaustion
  await Provider.updateOne({ providerName: "Provider 5" }, { $set: { isActive: false } });
  const inactiveMandatoryRes = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Inactive Test",
      mobile: "9876543211",
      city: "Mumbai",
      serviceName: "Service 2",
      description: "Should become pending because mandatory Provider 5 is inactive.",
    }),
  });
  const inactiveMandatoryData = await inactiveMandatoryRes.json();
  assert.equal(inactiveMandatoryRes.status, 201);
  assert.equal(inactiveMandatoryData.allocationStatus, "pending");
  assert.match(inactiveMandatoryData.failureReason || "", /Provider 5 is inactive/);
  await Provider.updateOne({ providerName: "Provider 5" }, { $set: { isActive: true } });

  await Provider.updateOne({ providerName: "Provider 1" }, { $set: { monthlyLeadCount: 10 } });
  const exhaustedRes = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Quota Exhausted Test",
      mobile: "9876543212",
      city: "Delhi",
      serviceName: "Service 1",
      description: "Should become pending because Provider 1 quota is exhausted.",
    }),
  });
  const exhaustedData = await exhaustedRes.json();
  assert.equal(exhaustedData.allocationStatus, "pending");
  assert.match(exhaustedData.failureReason || "", /exhausted monthly quota/);
  console.log("PASS [Inactive mandatory + Quota exhaustion -> pending]: Verified.");

  // 9. Reset clean state and run 10 + 20 REAL concurrent database lead requests
  await cleanupTestData();

  const runLiveConcurrent = async (count: number, prefix: string) => {
    const services = ["Service 1", "Service 2", "Service 3"];
    const responses = await Promise.all(
      Array.from({ length: count }, (_, idx) =>
        fetch(`${BASE_URL}/api/leads`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: `${prefix} ${idx + 1}`,
            mobile: `9${prefix === "C10" ? "1" : "2"}${String(10000000 + idx)}`,
            city: "Pune",
            serviceName: services[idx % 3],
            description: `Live concurrent Atlas request #${idx + 1} for ${services[idx % 3]}`,
          }),
        }).then((r) => r.json())
      )
    );
    return responses;
  };

  const batch10 = await runLiveConcurrent(10, "C10");
  const allocated10 = batch10.filter((r) => r.allocationStatus === "allocated");
  assert.equal(allocated10.length, 10);
  for (const r of allocated10) {
    assert.equal(r.assignedProviders.length, 3);
  }

  const batch20 = await runLiveConcurrent(20, "C20");
  const providersAfter = await Provider.find({}).lean();
  for (const p of providersAfter) {
    assert.ok(
      p.monthlyLeadCount <= p.monthlyQuota,
      `${p.providerName} exceeded quota: ${p.monthlyLeadCount}/${p.monthlyQuota}`
    );
  }
  const totalPendingAfter20 = batch20.filter((r) => r.allocationStatus === "pending").length;
  console.log("PASS [Real 10 + 20 Concurrent Atlas Transactions]:", {
    batch10Allocated: allocated10.length,
    batch20Allocated: batch20.length - totalPendingAfter20,
    batch20PendingDueToQuota: totalPendingAfter20,
    providerCounts: providersAfter.map((p) => `${p.providerName}:${p.monthlyLeadCount}/${p.monthlyQuota}`),
  });

  // 10. Payment Webhook Verification (Invalid sig -> Valid activation -> Duplicate idempotency)
  const p1 = await Provider.findOne({ providerName: "Provider 1" });
  assert.ok(p1);
  const subRes = await fetch(`${BASE_URL}/api/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ providerId: p1._id.toString() }),
  });
  const subData = await subRes.json();
  assert.equal(subRes.status, 201);
  assert.equal(subData.payment.status, "pending");

  const eventId = `evt_live_${Date.now()}`;
  const whPayload = JSON.stringify({
    eventId,
    eventType: "payment.succeeded",
    paymentId: subData.payment._id,
    providerId: p1._id.toString(),
  });

  // Invalid signature
  const invRes = await fetch(`${BASE_URL}/api/webhook/payment-success`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-prowider-signature": "tampered",
    },
    body: whPayload,
  });
  assert.equal(invRes.status, 401);

  // Valid signature
  const validSig = signWebhookPayload(whPayload);
  const okWhRes = await fetch(`${BASE_URL}/api/webhook/payment-success`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-prowider-signature": validSig,
    },
    body: whPayload,
  });
  assert.equal(okWhRes.status, 200);
  const p1AfterWebhook = await Provider.findById(p1._id).lean();
  assert.equal(p1AfterWebhook?.monthlyLeadCount, 0, "Webhook must reset quota to 0");

  // Duplicate webhook idempotency
  const dupWhRes = await fetch(`${BASE_URL}/api/webhook/payment-success`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-prowider-signature": validSig,
    },
    body: whPayload,
  });
  const dupWhData = await dupWhRes.json();
  assert.equal(dupWhRes.status, 200);
  assert.equal(dupWhData.status, "duplicate");
  console.log("PASS [Payment Webhook Security + Quota Reset + Idempotency]: Verified.");

  // 11. Auth & Protected Admin Test Tools + Dashboard Data Retrieval
  const unauthTools = await fetch(`${BASE_URL}/api/test-tools/quotas`);
  assert.equal(unauthTools.status, 401);

  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: "admin@prowider.in",
      password: "Admin@123",
    }),
  });
  assert.equal(loginRes.status, 200);
  const cookie = loginRes.headers.get("set-cookie")?.split(";")[0] || "";
  assert.ok(cookie.includes("prowider_session="));

  const authTools = await fetch(`${BASE_URL}/api/test-tools/quotas`, {
    headers: { cookie },
  });
  assert.equal(authTools.status, 200);

  const dashLeads = await fetch(`${BASE_URL}/api/leads?page=1&limit=8`);
  const dashLeadsData = await dashLeads.json();
  assert.equal(dashLeads.status, 200);
  assert.ok(dashLeadsData.leads.length > 0);
  console.log("PASS [Auth, Protected Admin APIs & Dashboard Data]: Verified.");

  clientA.disconnect();
  clientB.disconnect();

  // Leave clean seeded state for user demo
  await cleanupTestData();
  await seedDatabase();
  console.log("=== ALL PHASE 13 LIVE CHECKS PASSED ===");
  process.exit(0);
}

main().catch((err) => {
  console.error("PHASE 13 VERIFICATION FAILED:", err);
  process.exit(1);
});
