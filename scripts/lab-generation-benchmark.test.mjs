import { it } from 'node:test';
import assert from 'node:assert/strict';
import fixture from '../docs/examples/openrouter-trace-success.json' with { type: 'json' };
import { compareGeneration } from './lab-generation-benchmark.mjs';

it('aggregates sanitized trace usage and committed outcomes and exposes missing usage', () => {
  const { A, B } = compareGeneration({
    packs: [{ id: fixture.packId, arm: 'A', accepted: 2, status: 'ready', durationMs: 20 },
      { id: 'treatment', arm: 'B', accepted: 0, status: 'failed' }],
    traces: [fixture, fixture, { id: 'rate-limit', packId: fixture.packId, durationMs: 10 },
      { id: 'decision', packId: 'treatment', eventType: 'recovery_decision' }],
  });
  assert.equal(A.requests, 2);
  assert.equal(A.acceptedPerRequest, 1);
  assert.equal(A.completionRate, 1);
  assert.deepEqual(A.inputTokensPerRequest, { samples: 1, reportedTotal: 640, mean: 640 });
  assert.equal(A.reportedTokensPerAccepted, 420);
  assert.equal(A.requestLatencyMs.mean, 8);
  assert.equal(A.requestCostUsd.reportedTotal, 0);
  assert.equal(B.requests, 0);
  assert.equal(B.completionRate, 0);
  assert.equal(B.requestCostUsd.reportedTotal, null);
});

it('uses all requests for completion efficiency and requires complete token coverage for arm-wide ratios', () => {
  const { C } = compareGeneration({ packs: [
    { id: 'cold', arm: 'C', accepted: 2, status: 'ready' },
    { id: 'warm', arm: 'C', accepted: 0, status: 'failed' },
  ], traces: [
    { id: '1', packId: 'cold', response: { usage: { input_tokens: 10, output_tokens: 4 } }, validation: { received: 2 } },
    { id: '2', packId: 'warm', response: { usage: { output_tokens: 6 } }, validation: { received: 2, reasons: { DUPLICATE_FACT: 2 } } },
  ] });
  assert.equal(C.requestsPerCompletedPack, 2);
  assert.equal(C.inputTokensPerAccepted, null);
  assert.equal(C.outputTokensPerAccepted, 5);
  assert.equal(C.acceptanceRate, 0.5);
  assert.deepEqual(C.rejectionReasons, { DUPLICATE_FACT: 2 });
});
