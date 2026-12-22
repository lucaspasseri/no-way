import { it } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalFactKey } from './lab-facts.mjs';
import { candidateRequest } from './generate-questions.mjs';

it('unifies known subject-property variants and preserves qualifiers and numeric distinctions', () => {
  for (const label of ['Número de arestas do cubo', 'Edge count of a cube', 'CUBE—edges']) {
    assert.equal(canonicalFactKey(label), 'cube edge count');
  }
  assert.equal(canonicalFactKey('U.S.A. population 2000'), canonicalFactKey('United States population 2000'));
  for (const [a,b] of [['cube edges', 'cube faces'], ['edges of a triangular prism','edges of a square prism'],
    ['USA population 2000','USA population 2020'], ['triangle exterior angle','triangle interior angle']]) {
    assert.notEqual(canonicalFactKey(a), canonicalFactKey(b));
  }
});

it('targets the two most frequent actionable reasons and leaves cold requests equal', () => {
  const common = { allowPartial:true, preferences:{difficulty:'mixed',locale:'en'} };
  const build = (strategy, screeningFeedback) => candidateRequest({...common,strategy,screeningFeedback}).prompt;
  assert.equal(build('canonical-memory'),build('adaptive-memory'));
  const retry = build('adaptive-memory',{DUPLICATE_FACT:4, MISSING_UNIT:2,INVALID_AI_RESPONSE:1});
  assert.match(retry,/Choose a new subject/);
  assert.match(retry,/same explicit localized unit/);
  assert.doesNotMatch(retry,/every required field/);
  assert.match(build('adaptive-memory',{INVALID_AI_RESPONSE:1}),/every required field/);
});
