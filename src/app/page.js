import { requestLocalization } from '@/i18n/server.mjs';
import styles from "./page.module.css";
import { connection } from "next/server";
import { selectQuestion, getQuestionOptions } from "@/server/questions.mjs";
import { playAvailability } from '@/server/play-availability.mjs';
import Game from "@/components/Game";

export default async function Home() {
  // Read live curated questions only on a real request, never during a build.
  await connection();
  const [question, options, availability] = await Promise.all([
    selectQuestion(await requestLocalization()), getQuestionOptions(), playAvailability(),
  ]);
  return <main className={styles.main}><Game questions={question ? [question] : []} options={options} verifiedAvailable={availability.verified} /></main>;
}
