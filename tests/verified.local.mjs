// Run only with a private, disposable local server and DB.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import pg from 'pg';
import {createHash,randomUUID} from 'node:crypto';
const url='http://127.0.0.1:3417';
assert.equal(process.env.DATABASE_URL,'postgres://nw@127.0.0.1:55942/postgres');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
const browser=await chromium.launch();
const page=await browser.newPage();
page.setDefaultTimeout(6000);
const click=s=>page.locator(s+':visible').first().click();
const post=data=>page.request.post(url+'/api/play',{headers:{origin:url},data}).then(r=>r.status());
let inference=0;
page.on('request',r=>{if(/openrouter|question-lab/.test(r.url()) && r.method()==='POST') inference++;});
async function round(){
  await click('button[aria-pressed=false]');
  const field=page.locator('input[name=guess]:visible');
  await field.fill('999999999');
  await field.press('Enter');
  await click('.button-challenge');
  await page.locator('[id$=result-title]:visible').waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
async function report(){
  await page.getByText(/Report questionable answer|Sinalizar resposta duvidosa/).filter({visible:true}).first().click();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator('select[name=category]:visible').selectOption('answer');
  await page.locator('input[name=answer]:visible').fill('123');
  await click('details form button.button');
  await page.getByText(/Question reported|Pergunta sinalizada/).filter({visible:true}).first().waitFor();
}
try {
  const ids=new Set();
  for(let i=0;i<3;i++){
    const locale=i===1?'pt-BR':'en';
    await page.setViewportSize({width:i===1?375:1280,height:850});
    await page.context().addCookies([{name:'no-way-preferences',value:encodeURIComponent(JSON.stringify({locale,unitSystem:'original'})),url}]);
    await page.goto(url);
    if(i===0) {await round();await page.goto(url);}
    const solar = page.getByRole('button', { name: /Solar System|Sistema Solar/ });
    assert.equal(await solar.count(), 0);
    await page.getByRole('button', { name: /Game settings|Configurações do jogo/ }).click();
    await solar.click();
    await page.waitForURL('**/verified/*');
    const id=page.url().split('/').pop();
    const {rows:[{data}]}=await db.query('SELECT data FROM verified_packs WHERE id=$1',[id]);
    const body={action:'feedback',verified:true,id,questionId:1,category:'answer'};
    assert.equal(await post(body),403);
    const challenge={...body,action:'challenge',guess:data.questions[0].answer};
    delete challenge.category;
    const equal=await page.request.post(url+'/api/play',{headers:{origin:url},data:challenge});
    assert.deepEqual(await equal.json(),{result:{success:false}});
    assert.equal(await post(body),403);
    assert.equal(await post({...body,category:'bogus'}),400);
    for(const q of data.questions){
      assert.equal(q.locale,locale);
      ids.add(q.factId);
      await page.getByText(q.question,{exact:true}).filter({visible:true}).first().waitFor();
      await round();
      if(q.id===1){await report();assert.equal(await post(body),409);}
      if(q.id<10) await page.getByRole('button',{name:/Play another round|Jogar outra rodada/}).click();
    }
    console.log(locale,ids.size);
  }
  assert.equal(ids.size,30);
  assert.equal(inference,0);
  const token=(await page.context().cookies()).find(c=>c.name==='no-way-lab').value;
  const owner=createHash('sha256').update(token).digest('hex'), id=randomUUID();
  await db.query('INSERT INTO question_lab_packs(id,owner_hash,config,data) VALUES($1,$2,$3,$4)',[id,owner,
    {locale:'en',count:10,topicMode:'custom',topic:'Games',unitSystem:'original'},
    {attempts:1,rejected:0,status:'partial',questions:[{id:1,question:'How many squares are on a chessboard in the starting grid?',unit:'squares',answer:64}]}]);
  await page.goto(url+'/question-lab/play/'+id);
  await round();await report();
  const {rows}=await db.query('SELECT * FROM question_reports WHERE owner_hash=$1',[owner]);
  assert.equal(rows.length,4);
  assert(rows.every(r=>r.feedback.answer===123 && r.status==='pending'));
  const snapshot=rows.find(r=>r.context.origin==='verified');
  await db.query("UPDATE verified_packs SET data=jsonb_set(data,'{questions,0,answer}','123') WHERE id=$1",[snapshot.pack_id]);
  const saved=await db.query('SELECT context FROM question_reports WHERE id=$1',[snapshot.id]);
  assert.deepEqual(saved.rows[0].context,snapshot.context);
  console.log('Lab and verified reports saved');

  // Simulate an existing installation before the additive migration.
  await db.query('ALTER TABLE verified_packs RENAME TO test_packs; ALTER TABLE question_reports RENAME TO test_reports');
  try {
    await page.goto(url);
    await page.getByRole('button', { name: 'Game settings' }).click();
    assert.equal(await page.getByRole('button', { name: /Solar System/ }).count(), 0);
    await page.keyboard.press('Escape');
    await round();
    await page.goto(url + '/question-lab/play/' + id);
    await round();
    assert.equal(await page.getByText('Report questionable answer', { exact: true }).count(), 0);
    assert.equal(await page.locator('form [name=category]').count(), 0);
    console.log('Classic and Lab play work with optional controls hidden');
  } finally {
    await db.query('ALTER TABLE test_packs RENAME TO verified_packs; ALTER TABLE test_reports RENAME TO question_reports');
  }
} catch(e){console.log((await page.locator('body').innerText()).slice(-900));throw e;}
finally {await browser.close();await db.end();}
