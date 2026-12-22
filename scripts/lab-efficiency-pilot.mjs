// Run with --env-file=.env --import ./tests/register.mjs. Each output file is a fresh cohort.
import { writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { advanceGeneration } from '../src/server/lab-generation.mjs';
import { ablationArms } from '../db/lab-candidate-request.mjs';
import { candidateRequest, generateCandidates } from '../db/generate-questions.mjs';
import { freeModelRegistry } from '../src/server/free-model-registry.mjs';
import { defaultLabConfig } from '../src/features/lab/config.mjs';
import seeds from '../db/seed/questions.json' with { type: 'json' };

const [output, ...arms] = process.argv.slice(2);
const strategies = { ...ablationArms, B: 'topic-memory', C: 'canonical-memory', D: 'adaptive-memory' };
if (!arms.length) arms.push('A','B');
if (!output || arms.length < 2 || new Set(arms).size !== arms.length || arms.some(arm => !Object.hasOwn(strategies, arm))) throw Error('Supply a new output path and distinct valid arms.');
const config = { ...defaultLabConfig, count: 2, locale: 'en', topicMode: 'custom', topic: process.env.LAB_BENCHMARK_TOPIC || 'Elementary geometry', difficulty: 'easy' };
const manifest = { config, requestCap: 4 * arms.length, packDeadlineMs: 45000, attemptsPerPack: 2, packs: [], traces: [] };
await writeFile(output, JSON.stringify(manifest), { flag: 'wx' });
const history = new Map();
const records = new Map();
async function save() {
  manifest.traces = [...records.values()];
  await writeFile(output, JSON.stringify(manifest, null, 2) + '\n');
}
for (const arm of [...arms, ...arms.toReversed()]) {
  const previous = history.get(arm) ?? { questions: [], facts: [] };
  let state = { strategy: strategies[arm], attempts: 0, rejected: 0, questions: [], status: 'generating' };
  const pack = { arm, id: arm + '-' + manifest.packs.length, accepted: 0, status: 'generating', repeat: history.has(arm) };
  manifest.packs.push(pack);
  const start = performance.now();
  while (state.status === 'generating' && state.attempts < 2 && performance.now() - start < manifest.packDeadlineMs) {
    state = await advanceGeneration(config, state, [...seeds, ...previous.questions], async options => {
      const selection = await freeModelRegistry.select();
      manifest.route ??= selection.eligible[0];
      selection.eligible = selection.eligible.filter(e => e.model === manifest.route?.model && e.tag === manifest.route.tag);
      if (!selection.eligible.length) throw Object.assign(Error(), { code: 'AI_NO_FREE_MODEL' });
      const sample = { request: candidateRequest(options) };
      (pack.samples ??= []).push(sample);
      return generateCandidates({ ...options, observeBenchmarkResponse: text => { sample.response = text; }, selection, model: manifest.route.model, timeoutMs: Math.max(1, Math.min(20000, Math.floor(manifest.packDeadlineMs - (performance.now() - start)))) });
    }, { packId: pack.id, topicFacts: previous.facts, options: { persist: async t => {
      records.set(t.id, { id: t.id, packId: t.packId, eventType: t.eventType, durationMs: t.durationMs, status: t.effectiveStatus,
        validation: t.validation, response: { model: t.response?.model, provider: t.response?.provider, usage: t.response?.usage, cost: t.response?.cost } });
    } } });
    pack.acceptedQuestions = state.questions.map(({question, answer, unit, explanation}) => ({question, answer, unit, explanation}));
    Object.assign(pack, { accepted: state.questions.length, status: state.status, error: state.lastErrorCode, durationMs: Math.round(performance.now() - start) });
    await save();
    if (state.lastErrorCode) break;
  }
  if (pack.status === 'generating') pack.status = pack.accepted ? 'partial' : 'failed';
  history.set(arm, { questions: [...previous.questions, ...state.questions], facts: [...(state.facts ?? []), ...previous.facts] });
  console.log(arm, state.questions.map(q => [q.question, q.answer]), pack.error);
  await save();
  if (pack.error && !['INVALID_AI_RESPONSE','AI_INVALID_RESPONSE','AI_OUTPUT_LIMIT','AI_TIMEOUT'].includes(pack.error)) break;
}
