// Read only the seed bank. All generated content, cooldowns and traces stay in memory.
import bank from '../db/seed/questions.json' with { type: 'json' };
import { generateCandidates } from '../db/generate-questions.mjs';
import { freeModelRegistry } from '../src/server/free-model-registry.mjs';
import { advanceGeneration } from '../src/server/lab-generation.mjs';
import { defaultLabConfig, maxAttempts } from '../src/features/lab/config.mjs';
import { recoveryConfig } from '../src/features/lab/recovery-policy.mjs';

delete process.env.OPENROUTER_MODEL;
delete process.env.OPENROUTER_FALLBACK_MODELS;
const seen = [...bank], controller = new AbortController(), limits = [];
const cooldowns = { active:async () => limits.filter(item => Date.parse(item.until) > Date.now()),
  put:async (_key,_scope,entry) => { limits.push(entry); } };
let total = 0;
for (const [difficulty,categories,sample] of [
  ['medium',['history','geography'],true], ['easy',['science','mathematics'],false], ['hard',['culture','nature'],false],
]) {
  const config = {...defaultLabConfig, difficulty, categories, topicMode:'categories'};
  let pack = {questions:[], attempts:0, rejected:0, reports:[], status:'generating'};
  while (!controller.signal.aborted && pack.status === 'generating' && total < 15) {
    const records = new Map();
    const generate = async options => {
      const batch = await generateCandidates(options);
      console.log(JSON.stringify({difficulty, schema:batch.compatible, candidates:batch.candidates.length}));
      return batch;
    };
    const previous = pack.attempts;
    pack = await advanceGeneration(config,pack,seen,generate,{options:{persist:async row => {
      records.set(row.id,row);
      if ([401,402,403,429].includes(row.http?.status) || row.response?.cost > 0) controller.abort();
    }}, recovery:{registry:freeModelRegistry, cooldowns, signal:controller.signal,
      config:{...recoveryConfig(),maxAttempts:Math.min(sample ? 1 : 3,15-total)}}});
    total += pack.attempts - previous;
    for (const row of records.values()) console.log(JSON.stringify({difficulty,model:row.request?.primaryModel,
      provider:row.response?.provider,status:row.http?.status,cost:row.response?.cost,ms:row.durationMs,
      validation:row.validation,fallback:row.recovery?.steps?.some(step=>step.action==='fallback')}));
    if (sample || pack.attempts === previous || pack.attempts >= maxAttempts(config.count)) break;
  }
  seen.push(...pack.questions);
  console.log(JSON.stringify({difficulty,sample,accepted:pack.questions.length,attempts:pack.attempts,status:pack.status,code:pack.lastErrorCode}));
  if (controller.signal.aborted) break;
}
