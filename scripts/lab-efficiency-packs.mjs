// Run with the local key, tests/register.mjs, and PG_BIN pointing to PostgreSQL binaries.
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { ablationArms } from '../db/lab-candidate-request.mjs';
import { temporaryPostgres } from '../tests/temporary-postgres.mjs';
import { seedQuestions } from '../db/seed.mjs';
import { closeTracePool } from '../db/openrouter-traces.mjs';
import { createLabService } from '../src/server/question-lab.mjs';
import { freeModelRegistry } from '../src/server/free-model-registry.mjs';
import { defaultLabConfig } from '../src/features/lab/config.mjs';

const [file, left = 'A', right = 'B'] = process.argv.slice(2);
const variants = { ...ablationArms, B: 'topic-memory', C: 'canonical-memory', D: 'adaptive-memory' };
if (!file || !Object.hasOwn(variants,left) || !Object.hasOwn(variants,right) || left === right) throw Error('Supply a new output file and two distinct arms.');
const config = { ...defaultLabConfig, topicMode: 'custom', topic: 'Elementary geometry', locale: 'en', difficulty: 'easy' };
const manifest = { config, attemptsPerPack: 7, requestCap: 28, deadlinePerAdvanceMs: 22000, packs: [], traces: [] };
await writeFile(file, JSON.stringify(manifest), { flag: 'wx' });
const databases = new Map();
const registry = { ...freeModelRegistry, async select(options) {
  const result = await freeModelRegistry.select(options);
  manifest.route ??= result.eligible[0];
  const eligible = result.eligible.filter(e => e.model === manifest.route?.model && e.tag === manifest.route.tag);
  return { ...result, eligible, models: eligible.map(e => e.model) };
} };
try {
  for (const arm of [left,right,right,left]) {
    let db = databases.get(arm);
    if (!db) {
      db = await temporaryPostgres();
      databases.set(arm, db);
      await seedQuestions(db.pool);
    }
    process.env.DATABASE_URL = db.connectionString;
    const service = createLabService({ pool: () => db.pool, options: async () => ({categories: []}), strategy: variants[arm], recovery: { registry } });
    const start = performance.now();
    const owner = 'benchmark';
    let pack = await service.create(randomUUID(), owner, config);
    const row = { id: pack.id, arm, repeat: manifest.packs.some(p => p.arm === arm) };
    manifest.packs.push(row);
    let blocked;
    do {
      pack = await service.advance(pack.id, owner, pack.attempts);
      blocked = Boolean(pack.lastErrorCode);
      if (blocked && pack.status === 'generating') {
        row.error = pack.lastErrorCode;
        pack = await service.finish(pack.id, owner);
      }
      Object.assign(row, { accepted: pack.accepted, status: pack.status, durationMs: Math.round(performance.now() - start) });
      const { rows } = await db.pool.query('SELECT details FROM public.openrouter_request_traces WHERE pack_id=$1 ORDER BY started_at',[pack.id]);
      manifest.traces = [...manifest.traces.filter(t => t.packId !== pack.id), ...rows.map(({details:t}) => ({
        id:t.id, packId:t.packId, eventType:t.eventType, status:t.effectiveStatus, durationMs:t.durationMs, validation:t.validation,
        response:{model:t.response?.model, provider:t.response?.provider, usage:t.response?.usage, cost:t.response?.cost}
      }))];
      await writeFile(file, JSON.stringify(manifest,null,2) + '\n');
    } while (pack.status === 'generating');
    console.log(arm, row, (await db.pool.query('SELECT data FROM public.question_lab_packs WHERE id=$1',[pack.id])).rows[0].data.questions.map(q => [q.question,q.answer]));
    await closeTracePool();
    if (blocked) break;
  }
} finally {
  await closeTracePool();
  for (const db of databases.values()) await db.close();
}
