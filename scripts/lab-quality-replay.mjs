import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { screenLabCandidate, screeningFailure } from '../src/server/lab-generation.mjs';
import rows from './lab-quality.json' with { type: 'json' };

const read = path => JSON.parse(readFileSync(path));
const seed = read('docs/benchmarks/seed-validation.json');
const manifest = 'docs/benchmarks/reminder-validation.json';
const reviews = new Map(read('docs/benchmarks/reminder-validation-review.json').map(r => [r.id, r]));

function original(samples, saved) {
  for (const sample of samples) {
    if (sample.status !== 200) continue;
    const batch = JSON.parse(JSON.parse(sample.response).output.at(-1).content[0].text);
    const match = batch.candidates.find(c => c.question === saved.question && c.answer === saved.answer
      && c.explanation === saved.explanation && c.unit === saved.unit);
    if (match) return match;
  }
  throw Error('Saved question missing from recorded responses');
}

export const dataset = [
  ...rows.map(row => ({ ...row, topic: seed.packs[row.pack].topic, split: 'development' })),
  ...read(manifest).packs.flatMap(({ topic, state, samples }, i) => state.questions.map((q, j) => {
    const id = createHash('sha256').update(manifest + '/' + i + '/' + j).digest('hex').slice(0,16);
    const candidate = original(samples, q);
    return { candidate, review: reviews.get(id), topic, pack: 'holdout-' + i, split: 'holdout' };
  })),
].map(row => ({ ...row, originallyAccepted: true,
  failures: Object.keys(row.review).filter(k => row.review[k] === false) }));

export function replay() {
  const packs = new Map(), rejected = {};
  for (const { pack, review, candidate } of dataset) {
    const prior = packs.get(pack) ?? [], diagnostic = {};
    try {
      screenLabCandidate(candidate, prior, { locale: candidate.locale, difficulty: 'mixed' }, diagnostic);
    } catch (error) {
      rejected[review.id] = screeningFailure(error, diagnostic).reason;
    }
    prior.push(candidate);
    packs.set(pack, prior);
  }
  return rejected;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const current = replay();
  if (process.argv.includes('--snapshot')) console.log(JSON.stringify(current, null, 2));
  else {
    const baseline = read('scripts/lab-quality-checkpoint.json');
    for (const split of ['development', 'holdout', 'all']) {
      const group = dataset.filter(r => split === 'all' || r.split === split);
      for (const key of ['all','en','pt-BR', ...new Set(group.flatMap(r => r.failures))]) {
        const selected = group.filter(r => key === 'all' || r.candidate.locale === key || r.failures.includes(key));
        const bad = selected.filter(r => r.failures.length);
        const count = (list, results) => list.filter(r => results[r.review.id]).length;
        console.log({ split, key, total: selected.length, flagged: bad.length,
          before: count(bad, baseline), after: count(bad, current),
          lostControls: count(selected,current) - count(bad,current) });
      }
    }
  }
}
