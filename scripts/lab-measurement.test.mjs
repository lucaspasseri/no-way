import test from 'node:test';
import assert from 'node:assert/strict';
import { measurementInput, angularUnitMismatch } from './lab-measurement.mjs';
test('suffix composes with either existing input and defaults off', () => {
  for (const locale of ['en','pt-BR']) {
    assert.equal(measurementInput('existing', locale), 'existing');
    assert.ok(measurementInput('existing', locale, true).startsWith('existing\n'));
  }
});
test('angular unit mismatch excludes freedom counts and explicit units', () => {
  const question = 'How many degrees is each interior angle?';
  assert.ok(angularUnitMismatch({question, unit:'count'}));
  assert.ok(!angularUnitMismatch({question, unit:'degrees'}));
  assert.ok(!angularUnitMismatch({question:'How many degrees of freedom does rotation allow?',unit:'count'}));
});
import { periodMismatch } from './lab-measurement.mjs';
test('period relationship requires an explicit reference frequency', () => {
  const q = {question:'How many seconds at 440 hertz to complete one full cycle?', unit:'seconds'};
  assert.ok(periodMismatch({...q, answer:1}));
  assert.ok(!periodMismatch({...q, answer:1/440}));
  assert.ok(!periodMismatch({...q, question:'How many seconds per cycle?', answer:1}));
});
