import test from "node:test";
import assert from "node:assert/strict";
import {
  selectProvidersForRule,
  type ProviderCandidate,
} from "../../src/backend/services/allocation.service";
import { SERVICE_ALLOCATION_RULES } from "../../src/shared/constants/services";

function makeProviders(): ProviderCandidate[] {
  return Array.from({ length: 8 }, (_, idx) => ({
    id: `p${idx + 1}`,
    providerName: `Provider ${idx + 1}`,
    isActive: true,
    monthlyLeadCount: 0,
    monthlyQuota: 10,
  }));
}

test("Service 1 allocates Provider 1 + 2 rotated pool providers", () => {
  const providers = makeProviders();
  const rule = SERVICE_ALLOCATION_RULES["Service 1"];

  const first = selectProvidersForRule("Service 1", rule, providers, 0);
  assert.equal(first.ok, true);
  assert.deepEqual(
    first.selected.map((p) => p.providerName),
    ["Provider 1", "Provider 2", "Provider 3"]
  );

  const second = selectProvidersForRule(
    "Service 1",
    rule,
    providers,
    first.nextRotationPosition
  );
  assert.equal(second.ok, true);
  assert.deepEqual(
    second.selected.map((p) => p.providerName),
    ["Provider 1", "Provider 4", "Provider 2"]
  );
});

test("Service 2 allocates Provider 5 + 2 rotated pool providers", () => {
  const providers = makeProviders();
  const rule = SERVICE_ALLOCATION_RULES["Service 2"];

  const res = selectProvidersForRule("Service 2", rule, providers, 0);
  assert.equal(res.ok, true);
  assert.deepEqual(
    res.selected.map((p) => p.providerName),
    ["Provider 5", "Provider 6", "Provider 7"]
  );
});

test("Service 3 allocates Provider 1, Provider 4 + 1 rotated pool provider", () => {
  const providers = makeProviders();
  const rule = SERVICE_ALLOCATION_RULES["Service 3"];

  const first = selectProvidersForRule("Service 3", rule, providers, 0);
  assert.equal(first.ok, true);
  assert.deepEqual(
    first.selected.map((p) => p.providerName),
    ["Provider 1", "Provider 4", "Provider 2"]
  );

  const second = selectProvidersForRule(
    "Service 3",
    rule,
    providers,
    first.nextRotationPosition
  );
  assert.equal(second.ok, true);
  assert.deepEqual(
    second.selected.map((p) => p.providerName),
    ["Provider 1", "Provider 4", "Provider 3"]
  );
});

test("Mandatory provider quota exhaustion blocks allocation and records reason", () => {
  const providers = makeProviders();
  providers[0].monthlyLeadCount = 10; // Provider 1 at quota

  const res = selectProvidersForRule(
    "Service 1",
    SERVICE_ALLOCATION_RULES["Service 1"],
    providers,
    0
  );
  assert.equal(res.ok, false);
  assert.match(res.failureReason || "", /Provider 1.*exhausted monthly quota/);
});

test("Inactive pool provider is skipped; inactive mandatory provider blocks allocation", () => {
  const providers = makeProviders();
  providers[1].isActive = false; // Provider 2 inactive

  const res1 = selectProvidersForRule(
    "Service 1",
    SERVICE_ALLOCATION_RULES["Service 1"],
    providers,
    0
  );
  assert.equal(res1.ok, true);
  assert.deepEqual(
    res1.selected.map((p) => p.providerName),
    ["Provider 1", "Provider 3", "Provider 4"]
  );

  providers[0].isActive = false; // Provider 1 inactive
  const res2 = selectProvidersForRule(
    "Service 1",
    SERVICE_ALLOCATION_RULES["Service 1"],
    providers,
    0
  );
  assert.equal(res2.ok, false);
  assert.match(res2.failureReason || "", /Provider 1.*is inactive/);
});

test("Newly added dynamic provider joins eligible pool automatically", () => {
  const providers = makeProviders();
  // Mark Provider 3 & 4 inactive so only P2 + newly added business remain in pool
  providers[2].isActive = false;
  providers[3].isActive = false;
  providers.push({
    id: "p_new",
    providerName: "MetroFix Services",
    isActive: true,
    monthlyLeadCount: 0,
    monthlyQuota: 10,
  });

  const res = selectProvidersForRule(
    "Home Cleaning",
    SERVICE_ALLOCATION_RULES["Service 1"],
    providers,
    0
  );
  assert.equal(res.ok, true);
  assert.deepEqual(
    res.selected.map((p) => p.providerName),
    ["Provider 1", "Provider 2", "MetroFix Services"]
  );
});
