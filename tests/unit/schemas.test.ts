import test from "node:test";
import assert from "node:assert/strict";
import {
  createLeadSchema,
  updateLeadStatusSchema,
} from "../../src/shared/schemas/lead.schema";
import {
  createProviderSchema,
  updateProviderSchema,
} from "../../src/shared/schemas/provider.schema";
import { loginSchema } from "../../src/shared/schemas/auth.schema";
import {
  processAllocationSchema,
  webhookPayloadSchema,
} from "../../src/shared/schemas/allocation.schema";

test("createLeadSchema accepts valid Indian mobile and requirement", () => {
  const result = createLeadSchema.safeParse({
    customerName: "Aarav Sharma",
    mobile: "9876543210",
    city: "Bengaluru",
    serviceName: "Service 1",
    description: "Need electrical wiring inspection for 3BHK flat.",
  });
  assert.equal(result.success, true);
});

test("createLeadSchema rejects invalid Indian mobile numbers", () => {
  for (const badMobile of ["1234567890", "98765", "abcdefghij", "5999999999"]) {
    const result = createLeadSchema.safeParse({
      customerName: "Aarav Sharma",
      mobile: badMobile,
      city: "Bengaluru",
      serviceName: "Service 1",
      description: "Need electrical wiring inspection for 3BHK flat.",
    });
    assert.equal(result.success, false, `Expected ${badMobile} to fail`);
  }
});

test("loginSchema defaults rememberMe to true and requires identifier + password", () => {
  const ok = loginSchema.safeParse({
    identifier: "admin@prowider.in",
    password: "Admin@123",
  });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.rememberMe, true);
  }

  const bad = loginSchema.safeParse({ identifier: "", password: "" });
  assert.equal(bad.success, false);
});

test("processAllocationSchema and webhookPayloadSchema validate correctly", () => {
  assert.equal(
    processAllocationSchema.safeParse({ leadId: "lead_123" }).success,
    true
  );
  assert.equal(processAllocationSchema.safeParse({ leadId: "" }).success, false);

  assert.equal(
    webhookPayloadSchema.safeParse({
      eventId: "evt_1",
      eventType: "payment.succeeded",
    }).success,
    true
  );
  assert.equal(
    webhookPayloadSchema.safeParse({
      eventId: "evt_1",
      eventType: "unknown.event",
    }).success,
    false
  );
});

test("createProviderSchema, updateProviderSchema, and updateLeadStatusSchema validate", () => {
  assert.equal(
    createProviderSchema.safeParse({
      providerName: "MetroFix Services",
      ownerName: "Rohan Kale",
      city: "Pune",
      contactEmail: "metro@prowider.in",
      contactMobile: "9876543210",
      password: "Password@123",
      serviceIds: ["svc_1"],
      monthlyQuota: 15,
    }).success,
    true
  );

  assert.equal(
    updateProviderSchema.safeParse({ isActive: false, monthlyQuota: 20 })
      .success,
    true
  );
  assert.equal(
    updateLeadStatusSchema.safeParse({ leadStatus: "In Progress" }).success,
    true
  );
  assert.equal(
    updateLeadStatusSchema.safeParse({ leadStatus: "InvalidStatus" }).success,
    false
  );
});
