import { it, mock } from 'node:test';
import assert from 'node:assert/strict';
let text, sent;
mock.module('./openrouter.mjs', { exports: { selectedModels: () => [], requestOpenRouter: async request => (sent = request,
  ({ model: 'fixture/free', alternativeFormat: request.instancePrompt ? 'prompt' : 'json_object', text })) } });
const { generateCandidates } = await import('../db/generate-questions.mjs');
const candidate = { question: 'How many strings does a standard viola have?', answer: 4,
  unit: 'count', category: 'culture', difficulty: 'easy',
  explanation: 'A standard viola has four strings.', sourceUrl: null, referenceDate: null };
it('validates the entire alternative-format reply before normalization', async () => {
  const valid = JSON.stringify({ candidates: [candidate] });
  text = valid;
  assert.deepEqual((await generateCandidates()).candidates, [candidate]);
  for (text of [valid.slice(0,-1), 'bad JSON', '```json\n'+valid+'\n```',
    JSON.stringify([candidate]), JSON.stringify({ candidates: [] }),
    ...[{ answer: '4' }, { answer: -1 }, { sourceUrl: undefined }, { unexpected: true }]
      .map(patch => JSON.stringify({ candidates: [{ ...candidate, ...patch }] }))]) {
    await assert.rejects(generateCandidates(), { code: 'INVALID_AI_RESPONSE' });
  }
});

it('uses a localized instance template for prompt-only Lab requests and rejects schema echoes', async () => {
  const model = 'fixture/free';
  const selection = { eligible: [{ model, format: 'prompt' }] };
  for (const locale of ['en', 'pt-BR']) {
    text = '{"candidates":[]}';
    const options = { model, selection, preferences: { locale }, allowPartial: true, avoid: ['excluded'] };
    await generateCandidates(options);
    const template = JSON.parse(sent.instancePrompt.split('\n').at(-1)).candidates[0];
    const item = { ...template, question: locale === 'en' ? 'How many strings does a standard viola have?' : 'Em que ano foi proclamada a República no Brasil?', answer: locale === 'en' ? 4 : 1889, explanation: candidate.explanation };
    text = JSON.stringify({ candidates: [item] });
    const [restored] = (await generateCandidates(options)).candidates;
    assert.equal(restored.locale, locale);
    const { screenLabCandidate } = await import('../src/server/lab-generation.mjs');
    assert.doesNotThrow(() => screenLabCandidate(restored, [], { locale, difficulty: 'mixed' }));
    assert.throws(() => screenLabCandidate(restored, [restored.question], { locale, difficulty: 'mixed' }));
    for (const patch of [{ unit: 'count' }, { answer: '4' }, { question: 'What was the first year of this event?' }, { category: 'unknown' }]) {
      text = JSON.stringify({ candidates: [{ ...item, ...patch }] });
      await assert.rejects(generateCandidates(options), { code: 'INVALID_AI_RESPONSE' });
    }
    assert.equal(restored.unit, locale === 'en' ? 'count' : 'ano');
    assert.match(sent.instancePrompt, /excluded/);
    text = JSON.stringify(sent.responseSchema);
    await assert.rejects(generateCandidates(options), { code: 'INVALID_AI_RESPONSE' });
  }
});

it('classifies prompt failures without forwarding model values or arbitrary field names', async () => {
  const model = 'fixture/free';
  const selection = { eligible: [{ model, format: 'prompt' }] };
  const item = { question: 'Em que ano ocorreu a queda do Muro de Berlim?', answer: 1989,
    category: 'history', difficulty: 'easy', explanation: 'O muro caiu em novembro de 1989.' };
  const batch = patch => JSON.stringify({ candidates: [{ ...item, ...patch }] });
  for (const [body, expected] of [
    ['not JSON', 'invalid_json'], ['{"candidates":[', 'possible_truncation'],
    ['[]', 'structure'], [batch({ privateName: 'secret' }), 'structure'],
    [batch({ category: undefined }), 'missing:category'], [batch({ category: 1 }), 'type:category'],
    [batch({ category: 'História' }), 'schema:category'], [batch({ answer: '1989' }), 'type:answer'],
    [batch({ question: 'Quando ocorreu a queda do Muro de Berlim?' }), 'localized_unit'],
  ]) {
    text = body;
    let reason;
    const trace = { addSensitive() {}, failure: (_error, _stage, _code, value) => { reason = value; }, flush() {} };
    await assert.rejects(generateCandidates({ model, selection, preferences: { locale: 'pt-BR' },
      allowPartial: true, trace }), { code: 'INVALID_AI_RESPONSE' });
    assert.equal(reason, expected);
  }
});
