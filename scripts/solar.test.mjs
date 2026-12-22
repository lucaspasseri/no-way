import { it } from 'node:test';
import assert from 'node:assert/strict';
import { solarFacts, solarPack } from './verified/solar.mjs';
import { publicQuestion } from '../src/server/questions.mjs';
import { resolveChallenge } from '../src/features/game/game-rules.mjs';
import { nextPackQuestion } from '../src/features/lab/config.mjs';

for (const locale of ['en', 'pt-BR']) {
  it(`screens every ten-fact rotation and resolves finite play in ${locale}`, () => {
    const facts = solarFacts(locale);
    assert.equal(new Set(facts.map(f => f.subject + '/' + f.property)).size, 15);
    for (const [offset, fact] of facts.entries()) {
      const pack = solarPack(locale, offset);
      assert.equal(pack.length, 10);
      assert.equal(pack[0].id, fact.id);
      assert.deepEqual(pack, solarPack(locale, offset));
      const cards = pack.map(publicQuestion);
      const seen = [];
      for (const question of pack) {
        const card = nextPackQuestion(cards, seen);
        assert.equal(card.id, question.id);
        assert.equal(card.contentLocale, locale);
        assert.equal(card.question, question.question);
        for (const field of ['answer', 'explanation', 'src', 'measurement']) assert.ok(!(field in card));
        assert.deepEqual(resolveChallenge(question.answer, question), { success: false });
        const result = resolveChallenge(question.answer + 1, question);
        assert.equal(result.answer, question.answer);
        assert.equal(result.question.src, question.sourceUrl);
        seen.push(card.id);
      }
      assert.equal(nextPackQuestion(cards, seen), null);
    }
  });
}

it('keeps scoring keys aligned across languages', () => {
  const keys = locale => solarFacts(locale).map(({ id, increment, candidate }) =>
    [id, increment, candidate.answer, candidate.sourceUrl, candidate.measurement]);
  assert.deepEqual(keys('en'), keys('pt-BR'));
  assert.throws(() => solarPack('pt'));
  assert.throws(() => solarPack('en', 15));
});
