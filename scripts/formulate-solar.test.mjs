import { it } from 'node:test';
import assert from 'node:assert/strict';
import { requestOpenRouter } from './openrouter.mjs';
import { solarFacts, solarPack } from './verified/solar.mjs';
import { formulateSolarPack } from './verified/formulate.mjs';

for (const locale of ['en', 'pt-BR']) {
  it(`uses the existing provider offline and binds only reviewed ${locale} text`, async t => {
    const questions = solarFacts(locale).slice(0, 10).map(f => f.alternative);
    const previous = process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_API_KEY = 'fixture';
    t.after(() => {
      if (previous === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = previous;
    });
    t.mock.method(globalThis, 'fetch', async request => {
      const body = await request.clone().json();
      const facts = JSON.parse(body.input.split('Facts: ')[1]);
      assert.equal(facts.length, 10);
      assert.equal(facts[0].value, 88);
      assert.ok(facts.every(f => !('id' in f)));
      assert.deepEqual(Object.keys(body.text.format.schema.properties), ['questions']);
      return Response.json({ id: 'resp_fixture', object: 'response', created_at: 1,
        status: 'completed', model: 'test/model', completed_at: 2, error: null,
        incomplete_details: null, frequency_penalty: null, presence_penalty: null,
        temperature: null, top_p: null, instructions: null, metadata: null,
        parallel_tool_calls: false, tool_choice: 'auto', tools: [],
        output: [{ id: 'msg_fixture', type: 'message', role: 'assistant', status: 'completed',
          content: [{ type: 'output_text', text: JSON.stringify({ questions }), annotations: [] }] }] });
    });
    const pack = await formulateSolarPack(locale, options => requestOpenRouter({ ...options, model: 'test/model' }));
    assert.deepEqual(pack, solarPack(locale).map((q, i) => ({ ...q, question: questions[i] })));
  });
}

it('rejects semantic drift, leakage, reordering and metadata injection atomically', async () => {
  const questions = solarPack('en').map(q => q.question);
  const reject = payload => assert.rejects(formulateSolarPack('en', async () => ({ text: JSON.stringify(payload) })));
  for (const [from, to] of [
    ['Mercury', 'Venus'], ['orbit the Sun', 'rotate once'], ['the Sun', 'Earth'],
    ['NASA', 'NASA in 2020'], ['Earth days', 'hours'], ['whole unit', 'tenth'],
    ['?', ' (88)?'], ['?', ' (eighty-eight)?'], ['orbit', 'not orbit'],
  ]) {
    await reject({ questions: [questions[0].replace(from, to), ...questions.slice(1)] });
  }
  await reject({ questions: questions.toReversed() });
  await reject({ questions: questions.slice(1) });
  await reject({ questions: questions.with(1, questions[0]) });
  await reject({ questions: solarPack('pt-BR').map(q => q.question) });
  for (const field of ['id', 'unit', 'answer']) await reject({ questions, [field]: 1 });
  await reject({ questions: questions.with(0, { question: questions[0], answer: 1 }) });
});
