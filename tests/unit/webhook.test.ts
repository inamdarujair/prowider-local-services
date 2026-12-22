import test from "node:test";
import assert from "node:assert/strict";
import {
  signWebhookPayload,
  verifyWebhookSignature,
} from "../../src/backend/services/webhook.service";

test("signWebhookPayload and verifyWebhookSignature validate HMAC-SHA256", () => {
  const secret = "test-webhook-secret";
  const payload = JSON.stringify({
    eventId: "evt_101",
    eventType: "payment.succeeded",
    providerId: "prov_1",
  });

  const sig = signWebhookPayload(payload, secret);
  assert.equal(verifyWebhookSignature(payload, sig, secret), true);
});

test("verifyWebhookSignature rejects tampered payload, wrong secret, or missing header", () => {
  const secret = "test-webhook-secret";
  const payload = JSON.stringify({ eventId: "evt_102", eventType: "payment.succeeded" });
  const sig = signWebhookPayload(payload, secret);

  assert.equal(
    verifyWebhookSignature(payload.replace("evt_102", "evt_999"), sig, secret),
    false
  );
  assert.equal(verifyWebhookSignature(payload, sig, "wrong-secret"), false);
  assert.equal(verifyWebhookSignature(payload, null, secret), false);
  assert.equal(verifyWebhookSignature(payload, "short", secret), false);
});
