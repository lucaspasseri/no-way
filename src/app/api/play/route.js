import { z } from 'zod';
import { getPool } from '../../../../db/pool.mjs';
import { requestIdentity, newIdentity, identityCookie, readLabBody } from '@/server/lab-http.mjs';
import { catalog, selectPack } from '@/server/verified.mjs';
import { playAvailability } from '@/server/play-availability.mjs';
import { publicQuestion } from '@/server/questions.mjs';
import { questionLab } from '@/server/question-lab.mjs';
import { validateGuess, resolveChallenge } from '@/features/game/game-rules.mjs';
import { categories } from '@/features/game/report.mjs';

const key = {id:z.uuid(), questionId:z.int().min(1).max(20), verified:z.boolean()};
const schema = z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('start'), locale:z.enum(['en','pt-BR'])}),
  z.strictObject({...key, action:z.literal('challenge'), guess:z.number().refine(n=>!validateGuess(n))}),
  z.strictObject({...key, action:z.literal('feedback'), category:z.enum(Object.keys(categories)),
    correction:z.string().trim().max(500).optional(), explanation:z.string().trim().max(500).optional(),
    answer:z.number().optional(), url:z.httpUrl().max(500).optional()}),
]);

const fail = status => Response.json({error:status},{status});
export async function POST(request) {
  const origin = request.headers.get('origin');
  const url = new URL(request.url);
  const protocol = request.headers.get('x-forwarded-proto') === 'https' ? 'https:' : url.protocol;
  if (origin !== protocol+'//'+(request.headers.get('host') ?? url.host)) return fail(403);
  let body;
  try { body = await readLabBody(request,schema); } catch { return fail(400); }
  const {action,id,questionId,verified,...fields} = body;
  let identity = requestIdentity(request);
  if (!identity.owner && action==='start') identity=newIdentity();
  const {owner,token}=identity;
  if (!owner) return fail(403);
  const pool=getPool();
  if (action==='challenge') {
    try {
      let result;
      if (verified) {
        const {rows:[row]}=await pool.query('SELECT data FROM public.verified_packs WHERE id=$1 AND owner_hash=$2 AND expires_at>now()',[id,owner]);
        const q=row?.data.questions.find(q=>q.id===questionId);
        if (!q) return fail(404);
        result=resolveChallenge(fields.guess,{...publicQuestion(q),answer:q.answer,src:q.sourceUrl,explanation:q.explanation,verification:'verified'});
      } else result=await questionLab.challenge(id,owner,questionId,fields.guess);
      if (result.success && (await playAvailability()).reporting) {
        const table = verified ? 'verified_packs' : 'question_lab_packs';
        try {
          const reveal = await pool.query(`UPDATE public.${table}
            SET data=jsonb_set(data,ARRAY[$3::text],'true')
            WHERE id=$1 AND owner_hash=$2 AND expires_at>now()`, [id, owner, 'shown'+questionId]);
          result.canReport = reveal.rowCount === 1;
        } catch {
          // A failed reveal marker disables feedback, not the completed round.
          result.canReport = false;
        }
      }
      return Response.json({result});
    } catch { return fail(503); }
  }
  const client=await pool.connect();
  let committed=false;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(751901)');
    const table=action==='start'?'verified_packs':'question_reports';
    const {rows:[counts]}=await client.query(`SELECT count(*) AS total,count(*) FILTER(WHERE owner_hash=$1) AS personal
      FROM public.${table} WHERE created_at>now()-interval '1 hour'`,[owner]);
    if (+counts.total>=1000 || +counts.personal>=40) return fail(429);
    if (action==='start') {
      await client.query('DELETE FROM public.verified_packs WHERE expires_at<=now()');
      const {rows}=await client.query('SELECT data FROM public.verified_packs WHERE owner_hash=$1 ORDER BY created_at',[owner]);
      const recent=rows.flatMap(row=>row.data.questions.map(q=>q.factId));
      const questions=selectPack(catalog(fields.locale),recent);
      const {rows:[pack]}=await client.query('INSERT INTO public.verified_packs(owner_hash,data) VALUES($1,$2) RETURNING id',[owner,{questions}]);
      await client.query('COMMIT'); committed=true;
      return Response.json(pack,{headers:{'Set-Cookie':identityCookie(token)}});
    }
    const {rows:[row]}=await client.query(`SELECT data,${verified?'NULL':'config->>\'locale\''} AS locale
      FROM public.${verified?'verified_packs':'question_lab_packs'} WHERE id=$1 AND owner_hash=$2 AND expires_at>now()`,[id,owner]);
    const q=row?.data.questions.find(q=>q.id===questionId);
    if (!q || !row.data['shown'+questionId]) return fail(403);
    const context={question:q.question,answer:q.answer,unit:q.unit,locale:row.locale??q.locale??'en',
      origin:verified?'verified':'ai',version:q.version,source:q.sourceUrl};
    const saved=await client.query(`INSERT INTO public.question_reports(pack_id,question_id,owner_hash,fact_id,context,feedback)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,[id,questionId,owner,q.factId??id+':'+questionId,context,fields]);
    await client.query('COMMIT'); committed=true;
    return saved.rowCount ? Response.json({saved:true}) : fail(409);
  } catch(error) { return fail(error instanceof RangeError?422:503); }
  finally { try { if (!committed) await client.query('ROLLBACK'); } finally { client.release(); } }
}
