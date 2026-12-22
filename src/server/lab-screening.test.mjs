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

it('rejects approximate support for an exact year in both languages', () => {
  const candidate = { locale: 'pt-BR', question: 'Em qual ano Euclides publicou os Elementos?',
    explanation: 'Os Elementos são datados por volta de 300 a.C.', answer: 300,
    category: 'history', difficulty: 'medium', sourceUrl: null, referenceDate: null, unit: 'ano' };
  assert.throws(() => screenLabCandidate(candidate, [], candidate), /Unstable or ambiguous/);
  const english = { ...candidate, locale: 'en', unit: 'year',
    question: 'In what year did Euclid publish the Elements?',
    explanation: 'The Elements date from around 300 BCE.' };
  assert.throws(() => screenLabCandidate(english, [], english), /Unstable or ambiguous/);
  assert.doesNotThrow(() => screenLabCandidate({ ...english, answer: 1969,
    question: 'In which year did Apollo 11 land on the Moon?',
    explanation: 'Around 600 million people watched the landing in 1969.' }, [], english));
});
