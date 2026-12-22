// Offline paired request fixture. Both arms inherit the same chosen configuration.
import { readFileSync } from 'node:fs';
import { measurementInput } from './lab-measurement.mjs';
import { reminderLine } from '../db/lab-duplicate-reminders.mjs';
const [seedCount, reminder, ...labels] = process.argv.slice(2);
if (!['4','8'].includes(seedCount) || !['on','off'].includes(reminder))
  throw Error('Usage: node scripts/lab-measurement-plan.mjs 4|8 on|off [triggered labels...]');
const run = JSON.parse(readFileSync('docs/benchmarks/seed-validation.json'));
for (const pack of run.packs.filter(p => p.arm === (seedCount === '4' ? 'F' : 'A'))) {
  const request = pack.samples.find(s => s.request).request;
  const input = request.input + (reminder === 'on' ? reminderLine(labels, pack.locale) : '');
  console.log(JSON.stringify({topic: pack.topic, locale:pack.locale, repeat:pack.repeat,
    control:{...request,input}, treatment:{...request,input:measurementInput(input,pack.locale,true)}}));
}
