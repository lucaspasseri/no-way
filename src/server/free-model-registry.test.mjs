import assert from 'node:assert/strict';
import { it } from 'node:test';
import { createFreeRegistry, freeProvider } from './free-model-registry.mjs';

const id = 'example/model';
const pricing = { prompt: '0', completion: '0' };
const supported_parameters = ['response_format','structured_outputs','max_tokens','reasoning'];
const model = { id, pricing, supported_parameters, architecture: { input_modalities: ['text'], output_modalities: ['text'] } };
const endpoint = { model_id: id, pricing, supported_parameters, status: 0, tag: 'provider', context_length: 64000, max_completion_tokens: 16000 };
it('shares cold refreshes and rejects changed prices, expired evidence and missing capabilities', async () => {
  let clock = Date.now(), calls = 0, endpoints = [endpoint], offline = false;
  const registry = createFreeRegistry({ ttl: 1000, now: () => clock, fetcher: async url => {
    calls++;
    if (offline) throw Error();
    return Response.json({ data: url.endsWith('/models') ? [model, { ...model, id:'another/paid:free', pricing: { ...pricing, request:'1' } }]
      : { id, endpoints } });
  } });
  const [first, second] = await Promise.all([registry.select(), registry.select()]);
  assert.equal(calls,2);
  assert.deepEqual(first.models,[id]); assert.deepEqual(second.confirmed,[]);
  registry.observe(id,1,1,true);
  assert.deepEqual((await registry.select()).confirmed,[id]);
  assert.deepEqual(freeProvider(first,id,300,900),{ only:['provider'], requireParameters:true, allowFallbacks:false,
    maxPrice:{prompt:'0',completion:'0',request:'0'} });
  assert.throws(()=>freeProvider({...first,expires:0},id,300,900),{code:'AI_NO_FREE_MODEL'});
  for (const patch of [{ pricing:{...pricing,completion:'0.00001'} },{ supported_parameters:['response_format'] },
    { status:-1 },{ max_completion_tokens:100 },{ context_length:1000 },{ pricing:{} }]) {
    clock += 1100; endpoints=[{...endpoint,...patch}];
    assert.deepEqual((await registry.select()).models,[]);
  }
  endpoints=[endpoint]; clock+=1100; offline=true;
  await assert.rejects(registry.select(),{code:'AI_CATALOG_UNAVAILABLE'});
  offline=false; clock+=3100;
  assert.deepEqual((await registry.select()).models,[id]);
});

it('bounds discovery and lets a short-deadline caller leave a shared refresh early', async () => {
  let queries = 0, unblock;
  const gate = new Promise(resolve => { unblock = resolve; });
  const registry = createFreeRegistry({fetcher:async url => {
    queries++;
    if (url.endsWith('/models')) {
      await gate;
      return Response.json({data:Array.from({length:35},(_,i)=>({...model,id:'example/model-'+i}))});
    }
    const id = url.split('/models/')[1].split('/endpoints')[0];
    return Response.json({data:{id,endpoints:[{...endpoint,model_id:id}]}});
  }});
  const first = registry.select();
  await assert.rejects(registry.select({timeout:10}),{code:'AI_CATALOG_UNAVAILABLE'});
  unblock();
  assert.equal((await first).models.length,12);
  assert.equal(queries,13);
});

it('skips explicit reasoning conflicts before endpoint lookup and checks endpoint overrides', async () => {
  const catalog = [{ ...model, reasoning:{mandatory:false} },
    { ...model, id:'test/mandatory', reasoning:{mandatory:true} },
    { ...model, id:'test/efforts', reasoning:{supported_efforts:['high','low']} }];
  let checks = 0;
  const registry = createFreeRegistry({ fetcher:async url => {
    if (url.endsWith('/models')) return Response.json({data:catalog});
    checks++;
    return Response.json({data:{id, endpoints:[{...endpoint,reasoning:{mandatory:true}}]}});
  }});
  assert.deepEqual((await registry.select()).models,[]);
  assert.equal(checks,1);
});

it('moves a low-yield model behind an untested alternative and expires stale scores', async () => {
  let clock = Date.now();
  const other = 'example/alternative';
  const registry = createFreeRegistry({ now: () => clock, fetcher: async url => {
    if (url.endsWith('/models')) return Response.json({data: [model, {...model, id: other}]});
    const modelId = url.split('/models/')[1].split('/endpoints')[0];
    return Response.json({data: {id: modelId, endpoints: [{...endpoint, model_id: modelId}]}});
  }});
  assert.equal((await registry.select()).models[0], id);
  registry.observe(id, 1, 4, true, 1000);
  assert.equal((await registry.select()).models[0], other);
  registry.observe(other, 4, 4, true, 2000);
  assert.equal((await registry.select()).models[0], other);
  clock += 3600001;
  assert.deepEqual((await registry.select()).confirmed, []);
});
