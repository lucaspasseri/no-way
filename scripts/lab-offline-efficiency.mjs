// Read-only checkpoint analysis. Run from repository root.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { angularUnitMismatch, periodMismatch } from './lab-measurement.mjs';
const file = 'docs/benchmarks/seed-validation.json';
const read = path => JSON.parse(readFileSync(path));
const reviews = new Map(read(file.replace('.json','-review.json')).map(r => [r.id,r]));
const keys = ['correct','distinct','unambiguous','relevant','measurementAccurate'];
const groups = {}, waste = {}, input = {}, distribution = {};
let started = 0, finished = 0, technical = 0, quality = 0;
let zeroTokens = 0, only = 0, flags = 0, falseFlags = 0;
for (const [i,p] of read(file).packs.entries()) {
  let cursor = 0, passes = 0;
  for (const s of p.samples.filter(s => s.request)) {
    const remaining = 10-cursor;
    const b = s.batch, n = b.received ?? 0;
    const usage = JSON.parse(s.response).usage;
    const tokens = usage?.total_tokens ?? 0;
    const share = n ? tokens/n : 0;
    let approved = 0;
    for (const [reason,count] of Object.entries(b.reasons ?? {}))
      waste[reason] = (waste[reason] ?? 0) + count*share;
    for (let j=0;j<b.accepted;j++,cursor++) {
      const id = createHash('sha256').update(file+'/'+i+'/'+cursor).digest('hex').slice(0,16);
      const r = reviews.get(id);
      if (!keys.every(k => typeof r?.[k] === 'boolean')) throw Error('Incomplete review '+id);
      const failures = keys.filter(k => !r[k]);
      if (!failures.length) approved++;
      if (failures.join() === 'measurementAccurate') only++;
      for (const k of failures) waste[k] = (waste[k] ?? 0) + share/failures.length;
      if (angularUnitMismatch(p.state.questions[cursor]) || periodMismatch(p.state.questions[cursor])) {
        flags++;
        if (r.measurementAccurate) falseFlags++;
      }
    }
    passes += approved;
    if (!approved) zeroTokens += tokens;
    for (const label of ['all','attempt '+b.attemptNumber,'remaining '+remaining]) {
      const row = groups[label] ??= {calls:0, generated:0, screened:0, passes:0, tokens:0, zero:0};
      row.calls++; row.generated+=n; row.screened+=b.accepted; row.passes+=approved;
      row.tokens+=tokens; row.zero+=Number(!approved);
    }
    const prompt = s.request.input;
    for (const line of prompt.split('\n')) {
      const component = /public seed/i.test(line) ? 'seed' : /^Preferences:/.test(line) ? 'preferences'
        : /\[/.test(line) ? 'other list/history' : 'instructions and other text';
      input[component] = (input[component] ?? 0) + (usage?.input_tokens ?? 0)*line.length/prompt.length;
    }
  }
  if (cursor !== p.state.questions.length) throw Error('Batch alignment');
  started++;
  finished += Number(Boolean(p.finished));
  technical += Number(cursor === 10);
  quality += Number(passes === 10);
  if (cursor === 10) distribution[passes] = (distribution[passes] ?? 0)+1;
}
console.table(groups);
console.log({zeroTokens, only, flags, falseFlags, distribution, waste, input});
const total = groups.all;
console.log({started, finished, technical, quality, qualityCompletionRate:quality/started,
  averageApprovedPerStartedPack:total.passes/started,
  projectedDispatchesForTen:10*total.calls/total.passes});
