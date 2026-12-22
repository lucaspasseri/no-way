import assert from 'node:assert/strict';
import { it } from 'node:test';
import { screenLabCandidate, screeningFailure } from './lab-generation.mjs';

it('keeps screening stage and validation reason without exposing unexpected exception text', () => {
  const diagnostic = {};
  assert.throws(() => screenLabCandidate({ locale: 'en' }, [], { locale: 'pt-BR' }, diagnostic), error => {
    assert.deepEqual(screeningFailure(error, diagnostic), { stage: 'localization', category: 'validation',
      reason: 'WRONG_LOCALE', message: 'Wrong question language.' });
    return true;
  });
  assert.equal(screeningFailure(Error('Answer disclosed'), { stage: 'pack_rules' }).reason, 'ANSWER_DISCLOSED');
  const failure = screeningFailure(new TypeError('private question sk-secret'), diagnostic);
  assert.equal(failure.category, 'application');
  assert.equal(failure.reason, 'SCREENING_EXCEPTION');
  assert.doesNotMatch(JSON.stringify(failure), /private|secret/);
});
