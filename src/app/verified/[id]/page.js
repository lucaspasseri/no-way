import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { z } from 'zod';
import { getPool } from '../../../../db/pool.mjs';
import { publicQuestion } from '@/server/questions.mjs';
import { labCookie, ownerHash } from '@/server/lab-http.mjs';
import Game from '@/components/Game';
import styles from '@/app/page.module.css';
import { playAvailability } from '@/server/play-availability.mjs';
import UnavailablePack from '@/components/QuestionLab/UnavailablePack';
import Start from '@/components/Game/Start';

export default async function Verified({params}) {
  await connection();
  const { verified } = await playAvailability();
  if (!verified) return <main className={styles.main}><UnavailablePack /></main>;
  const {id}=await params;
  const owner=ownerHash((await cookies()).get(labCookie)?.value);
  const {rows:[row]}=owner && z.uuid().safeParse(id).success ?
    await getPool().query('SELECT data FROM public.verified_packs WHERE id=$1 AND owner_hash=$2 AND expires_at>now()',[id,owner]) : {rows:[]};
  if (!row) return <main className={styles.main}><Start expired /></main>;
  const questions=row.data.questions.map(publicQuestion);
  return <main className={styles.main}><Game key={id} questions={questions} options={{categories:[],difficulties:[],pools:[],total:questions.length}} pack={{id,verified:true,questions}} /></main>;
}
