import assert from 'node:assert/strict';
import { it } from 'node:test';
import rows from './lab-quality.json' with { type: 'json' };
import { screenLabCandidate } from '../src/server/lab-generation.mjs';

it('replays reviewed candidates with their original preceding pack questions', () => {
  const packs = new Map();
  const rejected = [], controls = [], uncertainYears = [];
  for (const { pack, review, candidate } of rows) {
    const prior = packs.get(pack) ?? [];
    const clean = !Object.values(review).includes(false);
    if (clean) controls.push(review.id);
    try {
      screenLabCandidate(candidate, prior, { locale: candidate.locale, difficulty: 'mixed' });
    } catch (error) {
      if (error.message === 'Unstable or ambiguous') {
        assert.equal(review.unambiguous, false, review.id);
        assert.equal(review.correct, false, review.id);
        uncertainYears.push(review.id);
      } else {
        assert.equal(error.code, 'INVALID_MEASUREMENT', review.id);
        rejected.push(review.id);
      }
      assert.equal(review.measurementAccurate, false, review.id);
    }
    prior.push(candidate);
    packs.set(pack, prior);
  }
  console.log({ total: rows.length, controls: controls.length, rejected });
  assert.equal(rows.length, 234);
  assert.equal(controls.length, 108);
  assert.equal(rejected.length, 5);
  assert.deepEqual(uncertainYears, ['9059923557dc9485', 'cc4096903ab030ed']);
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
