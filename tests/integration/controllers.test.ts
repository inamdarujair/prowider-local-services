import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { leadController } from "../../src/backend/controllers/lead.controller";
import { authController } from "../../src/backend/controllers/auth.controller";
import { allocationController } from "../../src/backend/controllers/allocation.controller";
import {
  AppError,
  handleApiError,
} from "../../src/backend/middleware/errorHandler";

test("leadController.create returns 400 for invalid mobile number", async () => {
  const req = new NextRequest("http://localhost:3000/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Test User",
      mobile: "12345",
      city: "Bengaluru",
      serviceName: "Service 1",
      description: "Valid description with enough length",
    }),
  });

  const res = await leadController.create(req);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /10-digit Indian mobile/);
});

test("authController.login returns 400 for missing credentials", async () => {
  const req = new NextRequest("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "", password: "" }),
  });

  const res = await authController.login(req);
  assert.equal(res.status, 400);
});

test("allocationController.process returns 401 when unauthenticated", async () => {
  const req = new NextRequest("http://localhost:3000/api/allocation/process", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });

  const res = await allocationController.process(req);
  assert.equal(res.status, 401);
});

test("leadController.list returns 401 when unauthenticated", async () => {
  const req = new NextRequest("http://localhost:3000/api/leads", {
    method: "GET",
  });

  const res = await leadController.list(req);
  assert.equal(res.status, 401);
});

test("handleApiError maps AppError status codes and hides unexpected details", async () => {
  const appRes = handleApiError(new AppError("Conflict", 409), "test");
  assert.equal(appRes.status, 409);
  assert.deepEqual(await appRes.json(), { error: "Conflict" });

  const unknownRes = handleApiError(new Error("DB boom"), "test", "Safe error");
  assert.equal(unknownRes.status, 500);
  assert.deepEqual(await unknownRes.json(), { error: "Safe error" });
});
