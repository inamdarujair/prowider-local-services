import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
} from "../../src/backend/services/auth.service";
import { webhookController } from "../../src/backend/controllers/webhook.controller";

test("password hashing and verification round-trip", async () => {
  const hash = await hashPassword("Provider@123");
  assert.equal(await verifyPassword("Provider@123", hash), true);
  assert.equal(await verifyPassword("WrongPassword", hash), false);
});

test("JWT session token sign and verify preserves userId and role", async () => {
  const token = await signSessionToken(
    {
      userId: "user_1",
      email: "admin@prowider.in",
      name: "Prowider Admin",
      role: "admin",
    },
    true
  );

  const decoded = await verifySessionToken(token);
  assert.ok(decoded);
  assert.equal(decoded.userId, "user_1");
  assert.equal(decoded.role, "admin");
  assert.equal(await verifySessionToken("tampered.token.value"), null);
});

test("webhookController returns 400 for invalid JSON body", async () => {
  const req = new NextRequest("http://localhost:3000/api/webhook/payment-success", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not-valid-json",
  });

  const res = await webhookController.handlePaymentSuccess(req);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /Invalid JSON payload/);
});
