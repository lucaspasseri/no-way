// One dispatch per model and locale. All generated questions stay in memory.
import bank from '../db/seed/questions.json' with { type: 'json' };
import { generateCandidates } from '../db/generate-questions.mjs';
import { createFreeRegistry } from '../src/server/free-model-registry.mjs';
import { advanceGeneration } from '../src/server/lab-generation.mjs';
import { defaultLabConfig } from '../src/features/lab/config.mjs';
import { recoveryConfig } from '../src/features/lab/recovery-policy.mjs';

const registry = createFreeRegistry({ allowAlternatives: true });
const selection = await registry.select();
const controller = new AbortController();
const cooldowns = [];
let dispatchBudget = 10;
for (const locale of ['en', 'pt-BR']) {
  for (const model of selection.models) {
    if (controller.signal.aborted || dispatchBudget <= 0) break;
    const pinned = Object.create(registry);
    pinned.select = async options => {
      const fresh = await registry.select(options);
      return { ...fresh, models: fresh.models.filter(id => id === model) };
    };
    const rows = new Map();
    const pack = await advanceGeneration({ ...defaultLabConfig, locale, topicMode: 'categories', categories: ['history'] },
      { questions: [], attempts: 0, rejected: 0, reports: [], status: 'generating' }, bank, generateCandidates,
      { options: { persist: async row => {
        rows.set(row.id, row);
        if ([401,402,403,429].includes(row.http?.status) || row.response?.cost > 0) controller.abort();
      } }, recovery: { registry: pinned, signal: controller.signal,
        cooldowns: { active: async () => cooldowns.filter(c => Date.parse(c.until) > Date.now()),
          put: async (_key, _scope, entry) => cooldowns.push(entry) },
        config: { ...recoveryConfig(), maxAttempts: 1 } } });
    dispatchBudget -= pack.attempts;
    const row = [...rows.values()].at(-1);
    console.log(JSON.stringify({ model, locale, route: selection.eligible.find(r => r.model === model),
      attempts: pack.attempts, accepted: pack.questions.length, error: pack.lastErrorCode, status: row?.http?.status,
      response: row?.response, validation: row?.validation, ms: row?.durationMs, questions: pack.questions.map(q => [q.question,q.answer]) }));
  }
}
