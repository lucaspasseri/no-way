import { createLabTrace } from '../src/lib/openrouter-tracing.mjs';
// One Lab-shaped request. No database connection or pack writes.
import { freeModelRegistry } from '../src/server/free-model-registry.mjs';
import { generateCandidates } from '../db/generate-questions.mjs';
import { screenLabCandidate, screeningFailure } from '../src/server/lab-generation.mjs';
import { defaultLabConfig } from '../src/features/lab/config.mjs';
let record;
const trace = createLabTrace({ attemptNumber: 1, requestedCount: 1 }, { persist: async row => { record = row; } });
try {
  const selection = await freeModelRegistry.select({ output: 1000 });
  const model = process.argv.includes('--alternative') ? selection.models[1] : selection.models[0];
  console.log(JSON.stringify({ discovered: selection.discovered, eligible: selection.models, excluded: selection.excluded }));
  if (!model) throw Object.assign(new Error(), { code: 'AI_NO_FREE_MODEL' });
  const batch = await generateCandidates({ trace, selection, model, count: 1, preferences: defaultLabConfig,
    allowPartial: true, timeoutMs: 20000 });
  const accepted = batch.candidates.filter(candidate => {
    const diagnostic = {};
    try { screenLabCandidate(candidate, [], defaultLabConfig, diagnostic); return true; }
    catch (error) { console.error(JSON.stringify(screeningFailure(error, diagnostic))); return false; }
  });
  console.log(JSON.stringify({ model: batch.model, cost: record?.response?.cost, schema: batch.compatible, received: batch.candidates.length, accepted: accepted.length }));
} catch (error) { console.error(error.code ?? 'CHECK_FAILED', record?.http?.status); process.exitCode = 1; }
