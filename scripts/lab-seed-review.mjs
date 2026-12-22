// Print a strategy-blind worksheet, then score a completed copy.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { reminderMetrics } from './lab-reminder-metrics.mjs';
import { reminderStrategy } from '../db/lab-duplicate-reminders.mjs';
const [manifest, worksheet] = process.argv.slice(2);
const run = JSON.parse(await readFile(manifest));
const checks = ['correct', 'distinct', 'relevant', 'unambiguous', 'measurementAccurate'];
const rows = run.packs.flatMap((p, i) => p.state.questions.map((q, j) => ({
  id: createHash('sha256').update(manifest + '/' + i + '/' + j).digest('hex').slice(0,16),
  topic:p.topic, locale:p.locale, question:q.question, answer:q.answer, unit:q.unit,
  explanation:q.explanation, measurement:q.measurement, sourceUrl:q.sourceUrl,
  earlierQuestions:run.packs.slice(0,i).filter(x => x.topic === p.topic && x.arm === p.arm)
    .flatMap(x => x.state.questions.map(y => y.question)).concat(p.state.questions.slice(0,j).map(y => y.question)),
  ...Object.fromEntries(checks.map(key => [key,null])), notes:'',
  pack:i,
})));
if (!worksheet) {
  console.log(JSON.stringify(rows.toSorted((a,b) => a.id.localeCompare(b.id)).map(({pack,...row}) => row),null,2));
} else {
  const annotations = new Map(JSON.parse(await readFile(worksheet)).map(r => [r.id,r]));
  if (run.experiment === reminderStrategy || ['initial-batch-2-vs-4', 'universal-prompt'].includes(run.experiment)) {
    const passes = new Map(run.packs.map(pack => [pack, []]));
    for (const row of rows) {
      const annotation = annotations.get(row.id);
      if (!checks.every(key => typeof annotation?.[key] === 'boolean') || !annotation.notes?.trim()) {
        throw Error('Incomplete review for ' + row.id);
      }
      passes.get(run.packs[row.pack]).push(checks.every(key => annotation[key]));
    }
    for (const arm of ['A', 'B']) {
      const packs = run.packs.filter(pack => pack.arm === arm);
      const matched = packs.filter(pack => pack.finished && run.packs.some(other =>
        other.finished && other.arm !== arm && other.topic === pack.topic &&
        other.locale === pack.locale && other.repeat === pack.repeat));
      console.log(JSON.stringify({ arm, all: reminderMetrics(packs, passes),
        matched: reminderMetrics(matched, passes),
        byPack: packs.map(pack => ({ topic: pack.topic, locale: pack.locale,
          repeat: pack.repeat, ...reminderMetrics([pack], passes) })) }, null, 2));
    }
  } else {
    for (const arm of ['A','F']) {
      const packs = run.packs.filter(p => p.arm === arm);
      const items = rows.filter(r => run.packs[r.pack].arm === arm);
      const good = items.filter(r => {
        const a = annotations.get(r.id);
        if (!checks.every(k => typeof a?.[k] === 'boolean')) throw Error('Incomplete review for ' + r.id);
        return checks.every(k => a[k]);
      });
      const calls = packs.flatMap(p => p.samples.filter(s => s.request));
      const tokens = calls.map(s => { try { return JSON.parse(s.response).usage?.total_tokens; } catch { return null; } });
      console.log({arm, started:packs.length, finished:packs.filter(p=>p.finished).length,
        complete:packs.filter(p=>p.state.questions.length===10).length, calls:calls.length,
        screenedAccepted:items.length, reviewedAccepted:good.length,
        reviewedPerRequest:calls.length ? good.length/calls.length : null,
        missingUsage:tokens.filter(t=>!Number.isFinite(t)).length,
        tokensPerReviewed:good.length && tokens.every(Number.isFinite) ? tokens.reduce((a,b)=>a+b,0)/good.length : null});
    }
  }
}
