import test from "node:test";
import assert from "node:assert/strict";
import {
  selectProvidersForRule,
  type ProviderCandidate,
} from "../../src/backend/services/allocation.service";
import { SERVICE_ALLOCATION_RULES } from "../../src/shared/constants/services";

async function runConcurrentBatch(batchSize: number) {
  const providers: ProviderCandidate[] = Array.from({ length: 8 }, (_, i) => ({
    id: `p${i + 1}`,
    providerName: `Provider ${i + 1}`,
    isActive: true,
    monthlyLeadCount: 0,
    monthlyQuota: 10,
  }));

  const rotationState: Record<string, number> = {
    "Service 1": 0,
    "Service 2": 0,
    "Service 3": 0,
  };

  let lock = Promise.resolve();
  const runAtomic = <T>(fn: () => T): Promise<T> => {
    const next = lock.then(fn);
    lock = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  };

  const services = ["Service 1", "Service 2", "Service 3"] as const;
  const requests = Array.from({ length: batchSize }, (_, idx) => {
    const svc = services[idx % services.length];
    return runAtomic(() => {
      const outcome = selectProvidersForRule(
        svc,
        SERVICE_ALLOCATION_RULES[svc],
        providers,
        rotationState[svc]
      );
      if (!outcome.ok) {
        return {
          success: false,
          service: svc,
          reason: outcome.failureReason,
          selected: [] as string[],
        };
      }

      for (const p of outcome.selected) {
        const target = providers.find((x) => x.id === p.id)!;
        assert.ok(
          target.monthlyLeadCount < target.monthlyQuota,
          `${target.providerName} exceeded quota`
        );
        target.monthlyLeadCount += 1;
      }
      rotationState[svc] = outcome.nextRotationPosition;

      return {
        success: true,
        service: svc,
        selected: outcome.selected.map((p) => p.providerName),
      };
    });
  });

  const results = await Promise.all(requests);
  const succeeded = results.filter((r) => r.success);
  const pending = results.filter((r) => !r.success);

  assert.ok(succeeded.length > 0, "Expected allocations to succeed");
  for (const s of succeeded) {
    assert.equal(s.selected.length, 3, "Each allocated lead must have 3 providers");
    assert.equal(new Set(s.selected).size, 3, "Assigned providers must be unique");
  }

  for (const p of providers) {
    assert.ok(
      p.monthlyLeadCount <= p.monthlyQuota,
      `${p.providerName} assigned ${p.monthlyLeadCount} > ${p.monthlyQuota}`
    );
  }

  for (const p of pending) {
    assert.ok(p.reason && p.reason.length > 0, "Pending lead must record reason");
  }
}

test("10 simultaneous allocations enforce quota cap of 10 and 3 unique providers", async () => {
  await runConcurrentBatch(10);
});

test("20 simultaneous allocations enforce quota cap of 10 and 3 unique providers", async () => {
  await runConcurrentBatch(20);
});
