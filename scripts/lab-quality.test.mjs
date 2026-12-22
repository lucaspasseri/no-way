import assert from 'node:assert/strict';
import { it } from 'node:test';
import rows from './lab-quality.json' with { type: 'json' };
import { screenLabCandidate } from '../src/server/lab-generation.mjs';

import { dataset, replay } from './lab-quality-replay.mjs';
import expected from './lab-quality-expected.json' with { type: 'json' };
import checkpoint from './lab-quality-checkpoint.json' with { type: 'json' };
import latest from './lab-quality-dec22.json' with { type: 'json' };

it('replays reviewed candidates with historical pack context and preserves controls', () => {
  assert.equal(new Set(dataset.map(r => r.review.id)).size, 291);
  assert.equal(dataset.filter(r => r.split === 'holdout').length, 57);
  assert.equal(latest.rows.length, 24);
  assert.equal(latest.rows.filter(r => r.assessment === 'Pass').length, 16);
  const current = replay();
  assert.deepEqual(current, expected);
  for (const [id, reason] of Object.entries(checkpoint)) assert.equal(current[id], reason);
  const controls = dataset.filter(r => !r.failures.length);
  assert.equal(controls.length, 143);
  for (const row of controls) assert.equal(current[row.review.id], undefined);
});

it('distinguishes measured quantities from counts of objects with measurements', () => {
  const screen = (question, locale = 'en') => screenLabCandidate({
    ...rows[0].candidate, question, locale, unit: 'count',
  }, [], { locale, difficulty: 'mixed' });
  assert.throws(() => screen('Quantos graus mede o ângulo reto?', 'pt-BR'), { code: 'INVALID_MEASUREMENT' });
  assert.throws(() => screen('How many hours did the journey last?'), { code: 'INVALID_MEASUREMENT' });
  screen('How many degrees did the university award in 1980?');
  screen('Quantos ângulos do quadrado medem 90 graus?', 'pt-BR');
});

it('requires rounding for estimates and separates calendar context from the requested unit', () => {
  const screen = (question, explanation, answer, unit, locale = 'en') => screenLabCandidate({
    ...rows[0].candidate, question, explanation, answer, unit, locale,
  }, [], { locale, difficulty: 'mixed' });
  const estimate = 'The survey reported about 1,250 birds.';
  assert.throws(() => screen('How many birds were observed?', estimate, 1250, 'count'), { code: 'IMPRECISE_QUESTION' });
  screen('How many birds were observed, rounded to the nearest ten?', estimate, 1250, 'count');
  screen('How many birds were tagged?', 'Of about 1,250 birds, precisely ten were tagged.', 10, 'count');
  assert.throws(() => screen('Qual era a duração em horas?', 'A duração foi de cerca de 2,5 horas.', 2.5, 'horas', 'pt-BR'), { code: 'IMPRECISE_QUESTION' });
  assert.throws(() => screen('No ano de 1990, quantas ilhas havia?', 'O censo registrou dez ilhas.', 10, 'ano', 'pt-BR'), { code: 'INVALID_MEASUREMENT' });
  screen('No ano de 1990, quantos anos tinha Ana?', 'Ana completou dez anos naquele ano.', 10, 'ano', 'pt-BR');
  assert.throws(() => screen('Which year saw the first launch?', 'The first launch was about 1900.', 1900, 'year'), /Unstable/);
});

it('matches Portuguese possession paraphrases while keeping qualifiers and properties', () => {
  const screen = question => screenLabCandidate({ ...rows[0].candidate, locale: 'pt-BR', question },
    [{ question: 'Na bicicleta urbana, quantas rodas ela possui?' }], { locale: 'pt-BR', difficulty: 'mixed' });
  assert.throws(() => screen('Quantas rodas tem uma bicicleta urbana?'), { code: 'DUPLICATE_QUESTION' });
  screen('Quantas rodas tem uma bicicleta infantil?');
  screen('Quantas marchas tem uma bicicleta urbana?');
});
