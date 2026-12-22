import { it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultLabConfig } from '../features/lab/config.mjs';
import { advanceGeneration, screenLabCandidate } from './lab-generation.mjs';
import { labCandidates } from '../../tests/fixtures/lab-candidates.mjs';
import { labCandidatesPt } from '../../tests/fixtures/lab-candidates-pt.mjs';
import { openrouterResponse } from '../../tests/fixtures/openrouter-responses.mjs';
import { candidateRequest } from '../../db/generate-questions.mjs';
import { restoreCandidate, topicMemoryStrategy as strategy } from '../../db/lab-candidate-request.mjs';
import { factContextBytes, mergeFacts, promptFacts, topicKey } from '../../db/lab-facts.mjs';

const config = { ...defaultLabConfig, topicMode: 'custom', topic: 'Geometry', count: 20 };
const initial = { status: 'generating', questions: [], attempts: 0, rejected: 0 };
const preferences = { topic: config.topic, difficulty: 'easy', locale: 'pt-BR', unitSystem: 'metric' };
const wire = ({ locale: _locale, measurement: _measurement, ...candidate }, fact) => ({ ...candidate, fact });

it('compares actual SDK request bytes using the real seed bank and a mocked OpenRouter response', async t => {
  const old = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'offline-fixture';
  t.after(() => { if (old === undefined) delete process.env.OPENROUTER_API_KEY; else process.env.OPENROUTER_API_KEY = old; });
  const bodies = [];
  const model = 'fixture/fallback:free';
  let candidate;
  t.mock.method(globalThis, 'fetch', async request => {
    const payload = await request.text();
    const body = JSON.parse(payload);
    bodies.push({ body, bytes: Buffer.byteLength(payload) });
    return Response.json(openrouterResponse(JSON.stringify({ candidates: [candidate] }), { model }));
  });

  const fact = 'octahedron face count';
  const fixture = { ...labCandidatesPt[0], question: 'Quantas faces tem um octaedro regular?' };
  const fixedWire = wire(fixture, fact);
  delete fixedWire.difficulty;
  const cfg = { ...config, locale: 'pt-BR', unitSystem: 'metric', difficulty: 'easy' };
  for (const history of [0, 12]) {
    const oldQuestions = labCandidates.slice(1, history + 1);
    const data = { ...initial, questions: oldQuestions };
    const privateQuestions = [{ question: 'Another player private question?' }];
    candidate = fixture;
    const options = { persist: async () => {} };
    const baseline = await advanceGeneration(cfg, data, privateQuestions, undefined, { options });
    candidate = fixedWire;
    assert.ok(Buffer.byteLength(JSON.stringify(candidate)) < Buffer.byteLength(JSON.stringify(fixture)));
    const optimized = await advanceGeneration(cfg, { ...data, strategy }, privateQuestions, undefined, {
      options, topicFacts: Array.from({ length: history }, (_, index) => `polygon ${index} vertex count`),
    });
    assert.equal(baseline.questions.at(-1).model, model);
    assert.equal(optimized.questions.length, history + 1);
    assert.equal(optimized.questions.at(-1).model, model);
    assert.equal(optimized.questions.at(-1).difficulty, 'easy');
    const [a, b] = bodies.slice(-2);
    assert.ok(b.bytes < a.bytes);
    assert.doesNotMatch(b.body.input, /publicQuestions|Another player private question/);
    if (history) {
      assert.ok(a.body.input.includes(oldQuestions[0].question));
      assert.ok(!b.body.input.includes(oldQuestions[0].question));
      assert.match(b.body.input, /polygon 0 vertex count/);
    }
    assert.equal(b.body.max_output_tokens, a.body.max_output_tokens);
    t.diagnostic(`Prior questions ${history}. SDK request bytes A=${a.bytes}, B=${b.bytes}. Fixture candidate bytes A=${Buffer.byteLength(JSON.stringify(fixture))}, B=${Buffer.byteLength(JSON.stringify(fixedWire))}.`);
  }
});

it('rejects reworded facts across and within packs while keeping unrelated facts and private text local', async () => {
  const paraphrase = { ...labCandidates[0], question: 'What number of faces can be counted on a regular octahedron?', unit: 'faces' };
  const next = await advanceGeneration(config, { ...initial, strategy }, [{ question: 'Another player private question?' }], async options => {
    assert.deepEqual(options.facts, ['octahedron face count']);
    assert.deepEqual(options.avoid, []);
    assert.ok(!options.existing.length);
    return { candidates: [paraphrase, labCandidates[1], labCandidates[2]], model: 'fixture/model',
      factLabels: ['Octahedron-face count', 'tetrahedron edge count', 'Tetrahedron edge count'] };
  }, { topicFacts: ['octahedron face count'] });
  assert.equal(next.questions.length, 1);
  assert.deepEqual(next.lastBatch.reasons, { DUPLICATE_FACT: 2 });
  assert.deepEqual(next.facts, ['tetrahedron edge count']);
});

it('bounds UTF-8 memory from the newest facts and normalizes topic spelling conservatively', () => {
  const facts = Array.from({ length: 500 }, (_, index) => `descrição extensa da estrutura geométrica ${index}`);
  const retained = mergeFacts([], facts);
  assert.equal(retained.length, 64);
  assert.equal(retained[0], facts.at(-1));
  const input = promptFacts(retained);
  assert.ok(Buffer.byteLength(JSON.stringify(input)) <= factContextBytes);
  assert.ok(input.length < retained.length);
  const options = { strategy, allowPartial: true, preferences };
  assert.equal(candidateRequest({ ...options, facts: retained }).prompt,
    candidateRequest({ ...options, facts: [...retained, ...facts] }).prompt);
  assert.equal(topicKey(' GÉométrie  moderne '), topicKey('ge\u0301ome\u0301trie moderne'));
  assert.notEqual(topicKey('Geometry'), topicKey('History'));
});

it('reconstructs explicit measurements before the original localization and quality checks', () => {
  const candidate = { ...wire(labCandidatesPt[0], 'track lap distance'), question: 'Qual é a distância em metros de uma volta na pista padrão de atletismo?',
    answer: 400, unit: 'metros' };
  delete candidate.difficulty;
  const restored = restoreCandidate(candidate, preferences).candidate;
  assert.deepEqual(restored.measurement, { value: 400, unit: 'm', dimension: 'length' });
  assert.equal(screenLabCandidate(restored, [], preferences).answer, 400);
  for (const patch of [{ unit: 'milhas' }, { unit: 'galões' },
    { question: 'How many meters does a standard running track measure?' },
    { question: 'Qual é a distância em metros, aproximadamente, dessa pista?' },
    { question: 'Qual medida em metros equivale ao comprimento indicado?' },
    { question: 'Qual é a medida em metros de uma pista de 400 metros?' }]) {
    assert.throws(() => screenLabCandidate(restoreCandidate({ ...candidate, ...patch }, preferences).candidate, [], preferences));
  }
  assert.equal(restoreCandidate({ ...candidate, answer: -1 }, preferences), null);
});

it('uses canonical keys against legacy history and adapts the next advance after a malformed batch', async () => {
  const state = { ...initial, strategy:'adaptive-memory', lastErrorCode:'INVALID_AI_RESPONSE' };
  const result = await advanceGeneration(config, state, [], async options => {
    assert.match(candidateRequest(options).prompt, /every required field/);
    return { candidates:[labCandidates[0]], factLabels:['number of faces of a cube'], model:'fixture/model' };
  }, { topicFacts:['cube faces'], options:{ persist:async () => {} } });
  assert.deepEqual(result.lastBatch.reasons, { DUPLICATE_FACT:1 });
  assert.equal(result.attempts,1);
});

it('isolates seed count, memory and fixed metadata against the baseline', async () => {
  const requests = {};
  for (const arm of ['control', 'baseline-memory', 'four-seeds', 'two-seeds', 'fixed-metadata']) {
    await advanceGeneration({ ...config, difficulty: 'easy' }, {
      ...initial, strategy: arm, questions: [labCandidates[0]],
    }, [], async options => {
      requests[arm] = { ...candidateRequest(options), seeds: options.avoid };
      return { candidates: [], model: 'test' };
    }, { topicFacts: ['prior fact'], options: { persist: async () => {} } });
  }
  const base = requests.control;
  assert.equal(base.seeds.length, 8);
  for (const [arm, n] of [['four-seeds', 4], ['two-seeds', 2]]) {
    assert.deepEqual(requests[arm].seeds, base.seeds.slice(0, n));
    assert.equal(requests[arm].prompt, base.prompt.replace(JSON.stringify(base.seeds), JSON.stringify(base.seeds.slice(0, n))));
    assert.deepEqual(requests[arm].responseSchema, base.responseSchema);
  }
  const memory = requests['baseline-memory'];
  assert.ok(memory.prompt.startsWith(base.prompt));
  assert.ok(memory.prompt.includes('prior fact'));
  assert.ok(memory.prompt.includes(labCandidates[0].question));
  const fields = req => req.responseSchema.properties.candidates.items.required;
  assert.deepEqual(fields(memory), [...fields(base), 'fact']);
  const trimmed = requests['fixed-metadata'];
  assert.equal(trimmed.prompt, base.prompt.replace(' Return locale=en.', ''));
  assert.deepEqual(fields(trimmed), fields(base).filter(key => !['locale','difficulty'].includes(key)));
});
