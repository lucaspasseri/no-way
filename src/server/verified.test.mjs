import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog, selectPack, diagonals} from './verified.mjs';

test('three complete packs share a bilingual rotation',()=>{
  const records=catalog('en'), recent=[];
  assert.deepEqual(records.map(r=>[r.factId,r.answer]),catalog('pt-BR').map(r=>[r.factId,r.answer]));
  for(const locale of ['en','pt-BR','en']) recent.push(...selectPack(catalog(locale),recent).map(r=>r.factId));
  assert.equal(new Set(recent).size,30);
  assert.deepEqual(selectPack(records,recent).map(r=>r.factId),recent.slice(0,10));
  assert.throws(()=>selectPack(records.slice(0,9).concat(records[0]),[]));
});
test('convex polygon diagonals',()=>{
  for(const n of [3,21,5.5]) assert.throws(()=>diagonals(n,'en'));
  for(const [n,count] of [[4,2],[5,5],[6,9],[20,170]]) for(const locale of ['en','pt-BR'])
    assert.equal(diagonals(n,locale).answer,count);
});
