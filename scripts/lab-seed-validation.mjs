// Run one process per manifest. Re-run the same command to resume.
import { execFileSync } from 'node:child_process';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { advanceGeneration } from '../src/server/lab-generation.mjs';
import { freeModelRegistry } from '../src/server/free-model-registry.mjs';
import { defaultLabConfig, maxAttempts } from '../src/features/lab/config.mjs';
import { generateCandidates } from '../db/generate-questions.mjs';
import seeds from '../db/seed/questions.json' with { type: 'json' };

import { reminderStrategy } from '../db/lab-duplicate-reminders.mjs';

const reminders = process.argv[2] === '--reminders';
const initial = process.argv[2] === '--initial-batch';
const universal = process.argv[2] === '--universal-prompt';
const experiment = reminders || initial || universal;
const treatment = reminders ? reminderStrategy : universal ? 'universal-prompt' : undefined;
const model = process.env.LAB_COHORT_MODEL;
const tag = process.env.LAB_COHORT_PROVIDER;
if ((model || tag) && (!(initial || universal) || !/^[a-z0-9._-]+\/[a-z0-9._:-]+$/i.test(model ?? '') || !/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(tag ?? ''))) {
  throw Error('Specify both cohort identifiers for an independent experiment.');
}
const cohort = model ? '-' + encodeURIComponent(model) + '@' + encodeURIComponent(tag) : '';
const protocol = initial ? 'initial-batch-2-vs-4' : universal ? 'universal-prompt' : reminderStrategy;
const file = universal ? `docs/benchmarks/universal-prompt${cohort}.json` : initial ? `docs/benchmarks/initial-batch${cohort}.json` : reminders ? 'docs/benchmarks/reminder-validation.json' : process.argv[2];
const prepare = process.argv[3] === '--prepare';
if (experiment && !prepare) {
  const original = JSON.parse(await readFile('docs/benchmarks/seed-validation.json', 'utf8'));
  if (original.packs.length !== 24 || !original.packs.every(pack => pack.finished)) {
    throw Error('Finish the original 24 packs before starting reminder inference.');
  }
  execFileSync(process.execPath, ['scripts/lab-seed-review.mjs',
    'docs/benchmarks/seed-validation.json', 'docs/benchmarks/seed-validation-review.json']);
}
if (!file) throw Error('Supply a manifest path.');
const topics = [
  ['en', 'Elementary geometry'], ['pt-BR', 'História mundial'],
  ['en', 'World history'], ['pt-BR', 'Geometria elementar'],
  ['en', 'Orchestral string instruments'], ['pt-BR', 'Instrumentos de cordas da orquestra'],
];
const schedule = topics.flatMap(([locale, topic], index) =>
  (index % 2 ? ['F','A','A','F'] : ['A','F','F','A']).map((arm, i) => ({
    locale, topic, arm: experiment && arm === 'F' ? 'B' : arm, repeat: i >= 2,
  })));
let run;
try { run = JSON.parse(await readFile(file, 'utf8')); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  run = { ...(experiment && { experiment: protocol }), schedule, attemptsPerPack: maxAttempts(10), timeoutMs: 20000, packs: [] };
  await writeFile(file, JSON.stringify(run), {flag:'wx'});
}
if (JSON.stringify(schedule) !== JSON.stringify(run.schedule)) throw Error('Schedule mismatch.');
async function save() {
  await writeFile(file + '.tmp', JSON.stringify(run, null, 2) + '\n');
  await rename(file + '.tmp', file);
}
const route = model ? { model, tag } : { model: 'nvidia/nemotron-3.5-super-vl:free', tag: 'nvidia' };
if (experiment) {
  if (run.experiment !== protocol || run.timeoutMs !== 20000 || run.attemptsPerPack !== maxAttempts(10)
      || (run.route && (run.route.model !== route.model || run.route.tag !== route.tag))) {
    throw Error('Reminder protocol mismatch.');
  }
  for (const [index, pack] of run.packs.entries()) {
    const job = schedule[index];
    if (!job || Object.keys(job).some(key => pack[key] !== job[key])
        || pack.state.strategy !== (job.arm === 'B' ? treatment : undefined)) {
      throw Error('Reminder pack mismatch.');
    }
  }
  const limit = run.packs.at(-1)?.quotaDetails?.rateLimit;
  if (!prepare && Date.parse(limit?.retryAt ?? limit?.resetAt) > Date.now()) process.exit(75);
}
if (prepare) process.exit(0);
const fetchOriginal = globalThis.fetch;
let sample;
globalThis.fetch = async (url, init) => {
  if (!sample || url.url !== 'https://openrouter.ai/api/v1/responses') return fetchOriginal(url, init);
  sample.request = await url.clone().json();
  await save();
  const started = performance.now();
  const response = await fetchOriginal(url, init);
  sample.status = response.status;
  sample.response = await response.clone().text();
  if (experiment) sample.latencyMs = Math.round(performance.now() - started);
  await save();
  return response;
};
for (const [index, job] of schedule.entries()) {
  let pack = run.packs[index];
  if (pack?.finished) continue;
  const selection = await freeModelRegistry.select();
  run.route ??= route;
  selection.eligible = selection.eligible.filter(e => e.model === run.route?.model && e.tag === run.route.tag);
  if (!selection.eligible.length) throw Error('Pinned free route unavailable.');
  if (!pack) {
    pack = { ...job, samples: [], state: { strategy: job.arm === 'B' ? treatment : job.arm === 'F' ? 'four-seeds' : undefined,
      attempts: 0, questions: [], rejected: 0, status: 'generating' } };
    run.packs.push(pack);
  }
  const config = { ...defaultLabConfig, ...job, count:10, topicMode:'custom', difficulty:'easy' };
  const previous = run.packs.slice(0,index).filter(p => p.topic === job.topic && p.arm === job.arm);
  const existing = [...seeds, ...previous.flatMap(p => p.state.questions)];
  // An interrupted dispatch still consumes budget, even if its outcome is unknown.
  pack.state.attempts = pack.samples.length;
  while (pack.state.attempts < run.attemptsPerPack && pack.state.status === 'generating') {
    const verified = await freeModelRegistry.select();
    verified.eligible = verified.eligible.filter(e => e.model === run.route.model && e.tag === run.route.tag);
    if (!verified.eligible.length) throw Error('Pinned free route unavailable.');
    sample = { startedAt: new Date().toISOString() };
    if (experiment) sample.reminderBytes = Buffer.byteLength(pack.state.reminder ?? '');
    pack.samples.push(sample);
    pack.state = await advanceGeneration(config, pack.state, existing, options =>
      generateCandidates({ ...options, model:run.route.model, selection:verified, timeoutMs:run.timeoutMs }),
      {initialBatchFour: initial && job.arm === 'B', packId: 'validation-' + index, options:{persist:async () => {}}});
    sample.batch = pack.state.lastBatch;
    sample.error = pack.state.lastErrorCode;
    sample = null;
    const quota = pack.state.lastErrorCode === 'AI_RATE_LIMIT';
    if (experiment && quota) pack.quotaDetails = pack.state.errorDetails;
    if (quota && pack.state.attempts < run.attemptsPerPack) {
      pack.state.status = 'generating';
      pack.quotaDetails = pack.state.errorDetails;
      pack.state.errorDetails = null;
    }
    await save();
    console.log(index, job.arm, pack.state.attempts, pack.state.questions.length, pack.state.lastErrorCode);
    if (quota) process.exit(75);
  }
  pack.finished = true;
  if (pack.state.status === 'generating') pack.state.status = pack.state.questions.length ? 'partial' : 'failed';
  await save();
}
