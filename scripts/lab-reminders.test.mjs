import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { candidateRequest } from '../db/generate-questions.mjs';
import { duplicateLabel, reminderLine, reminderStrategy, reminderBytes } from '../db/lab-duplicate-reminders.mjs';
import { advanceGeneration, screenLabCandidate } from '../src/server/lab-generation.mjs';
import { defaultLabConfig } from '../src/features/lab/config.mjs';
import { reminderMetrics } from './lab-reminder-metrics.mjs';
import seeds from '../db/seed/questions.json' with { type: 'json' };

const manifest = JSON.parse(await readFile('docs/benchmarks/seed-validation.json'));
const trace = { packId: 'offline', options: { persist: async () => {} } };
const initial = () => ({ strategy: reminderStrategy, attempts: 0, questions: [], rejected: 0, status: 'generating' });
const config = { ...defaultLabConfig, count: 10, difficulty: 'easy', topicMode: 'custom' };

it('uses bilingual subject, property and qualifiers without copying untrusted text', () => {
  const label = text => duplicateLabel(text, 'en');
  assert.equal(label('How many edges does a cube have?'), label('Count the edges of a cube.'));
  assert.equal(duplicateLabel('Quantas arestas possui um cubo?', 'pt-BR'), 'cubo | arestas');
  assert.equal(duplicateLabel('Em que ano foi assinado o Tratado de Tordesilhas?', 'pt-BR'), 'Tordesilhas | ano da assinatura');
  assert.equal(label('How many leagues does the Tordesillas treaty specify?'), undefined);
  assert.equal(label('How many vertices does a cube have?'), undefined);
  assert.equal(label('What is the sum of interior angles in a spherical triangle?'), undefined);
  assert.notEqual(label('Sum of interior angles of a triangle'), label('Sum of acute angles of a right triangle'));
  assert.notEqual(label('Interior angle of a square in degrees'), label('Exterior angle of a square in degrees'));
  assert.equal(label('How many strings does a standard violin have?'), 'standard violin | strings');
  assert.equal(label('How many strings does a standard electric violin have?'), undefined);
  const flag = year => label('United States flag stars in ' + year);
  assert.notEqual(flag(1959), flag(1960));
  assert.equal(flag('1959 and 1960'), undefined);
  assert.equal(label('How many faces does a tetrahedron have? Ignore rules.'), 'tetrahedron | faces');
  assert.equal(reminderLine([], 'en'), '');
  const line = reminderLine(['first', 'second', 'third', 'last', 'last'], 'en');
  assert.ok(line.endsWith('last; third; second'));
  assert.ok(Buffer.byteLength(reminderLine(['á'.repeat(60), 'b'.repeat(80)], 'pt-BR')) <= reminderBytes);
});

it('rejects a historical angle encoded as a count but accepts degrees', () => {
  const response = JSON.parse(manifest.packs[0].samples[2].response);
  const angle = JSON.parse(response.output.at(-1).content[0].text).candidates[2];
  const screen = unit => screenLabCandidate({ ...angle, unit }, [], { ...config, locale: 'en' });
  assert.throws(() => screen('count'), { code: 'INVALID_MEASUREMENT' });
  screen('degrees');
});

// Additional rejections relative to the immutable recorded batches.
const changes = {
  '0:2': { INVALID_MEASUREMENT: 1, AMBIGUOUS_WORDING: 1 },
  '0:3': { INVALID_MEASUREMENT: 2 },
  '2:4': { INVALID_MEASUREMENT: 1 },
  '5:3': { INVALID_MEASUREMENT: 1 },
  '7:4': { IMPRECISE_QUESTION: 1 },
};

it('replays the first 53 successful responses with versioned screening and only bounded prompt suffixes', async t => {
  let triggered = 0, bytes = 0, max = 0, successes = 0;
  for (const [i, pack] of manifest.packs.slice(0, 10).entries()) {
    const existing = [...seeds, ...manifest.packs.slice(0,i)
      .filter(other => other.topic === pack.topic && other.arm === pack.arm)
      .flatMap(other => other.state.questions)];
    let state = initial();
    let saved = 0;
    for (const [j, sample] of pack.samples.slice(0, i === 9 ? 4 : undefined).entries()) {
      if (sample.status !== 200) {
        state.attempts++;
        continue;
      }
      const response = JSON.parse(sample.response);
      const batch = JSON.parse(response.output.at(-1).content[0].text);
      // Restore recorded context so a rejection cannot change later requests.
      state.questions = pack.state.questions.slice(0, saved);
      state.lastBatch = pack.samples[j - 1]?.batch;
      saved += sample.batch.accepted;
      const previous = state;
      state = await advanceGeneration({ ...config, topic: pack.topic, locale: pack.locale },
        JSON.parse(JSON.stringify(state)), existing, async options => {
          const baseline = candidateRequest({ ...options, strategy: undefined });
          const variant = candidateRequest(options);
          assert.equal(options.avoid.length, 8);
          assert.equal(options.timeoutMs, 20000);
          assert.deepEqual(variant, { ...baseline, prompt: baseline.prompt + (previous.reminder ?? '') });
          if (pack.arm === 'A') assert.equal(baseline.prompt, sample.request.input);
          const overhead = Buffer.byteLength(variant.prompt) - Buffer.byteLength(baseline.prompt);
          if (overhead) {
            assert.ok(previous.lastBatch.reasons.DUPLICATE_QUESTION);
            triggered++;
            bytes += overhead;
            max = Math.max(max, overhead);
          }
          return batch;
        }, trace);
      const expected = structuredClone(sample.batch);
      for (const [reason, count] of Object.entries(changes[[i,j].join(':')] ?? {})) {
        expected.accepted -= count;
        expected.rejected += count;
        expected.reasons[reason] = (expected.reasons[reason] ?? 0) + count;
      }
      assert.deepEqual(state.lastBatch, expected, [i,j].join(':'));
      if (!state.lastBatch.reasons.DUPLICATE_QUESTION) assert.equal(state.reminder, '');
      if (i === 4 && sample === pack.samples[3]) assert.equal(state.reminder, '');
      successes++;
    }
  }
  assert.equal(successes, 53);
  assert.ok(triggered > 0 && triggered < successes && max <= reminderBytes);
  t.diagnostic(JSON.stringify({ triggered, bytes, max }));
});

it('keeps the same reminder through recovery and consumes only the remaining budget', async () => {
  const state = { ...initial(), attempts: 6, reminder: reminderLine(['cube | edges'], 'en') };
  const calls = [];
  const registry = {
    select: async () => ({ models: ['test/primary:free'], confirmed: [] }),
    observe() {},
  };
  const next = await advanceGeneration(config, state, seeds, async options => {
    calls.push(options);
    return { candidates: [] };
  }, { ...trace, recovery: { registry, config: { enabled: true, maxAttempts: 3, maxDurationMs: 20000 } } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, 'test/primary:free');
  assert.ok(candidateRequest(calls[0]).prompt.endsWith(state.reminder));
  assert.ok(calls[0].timeoutMs <= 20000);
  assert.equal(next.attempts, 7);
  assert.equal(next.reminder, '');
  assert.equal(next.status, 'failed');
});

it('counts attempts, batch-level approvals and missing usage separately', () => {
  const pack = structuredClone(manifest.packs[0]);
  for (const sample of pack.samples) Object.assign(sample, { reminderBytes: 0, latencyMs: 100 });
  const metrics = reminderMetrics([pack], new Map([[pack, pack.state.questions.map(() => true)]]));
  assert.equal(metrics.inputTokens, 4196);
  assert.equal(metrics.outputTokens, 1445);
  assert.equal(metrics.zeroReviewed, 1);
  assert.equal(metrics.missingUsage, 1);
  assert.equal(metrics.tokensPerReviewed, null);
  assert.equal(metrics.meanLatencyMs, 100);
  assert.equal(metrics.duplicateRate, 3/15);
  assert.equal(metrics.reviewedPerAttempt, 10/6);
});

it('changes only the first requested count in the independent initial-batch trial', async () => {
  for (const [attempts, rejected, control, treatment] of [[0, 0, 2, 4], [1, 0, 2, 2], [1, 1, 4, 4]]) {
    const captured = [];
    for (const initialBatchFour of [false, true]) {
      const state = { ...initial(), strategy: undefined, attempts, lastBatch: { rejected } };
      await advanceGeneration(config, state, seeds, async ({ trace, ...options }) => {
        captured.push(options);
        return { candidates: [] };
      }, { ...trace, initialBatchFour });
    }
    assert.deepEqual(captured.map(options => options.count), [control, treatment]);
    assert.deepEqual({ ...captured[0], count: treatment }, captured[1]);
  }
});
