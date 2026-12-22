import { z } from 'zod';
import { solarFacts, solarPack } from './solar.mjs';

const response = z.strictObject({ questions: z.array(z.string().min(20).max(1000)).length(10) });

// No default transport. Tests inject requestOpenRouter with an offline HTTP fixture.
export async function formulateSolarPack(locale, request) {
  const facts = solarFacts(locale).slice(0, 10).map(({ subject, property, scope, increment, candidate }) => ({
    subject, property, scope, increment, value: candidate.answer, unit: candidate.unit,
    referenceDate: candidate.referenceDate, source: candidate.sourceUrl,
  }));
  const result = await request({
    prompt: `Write ten numerical trivia questions in ${locale === 'en' ? 'English' : 'Brazilian Portuguese'}.
Return only question strings in the supplied order under "questions". Preserve each scope, subject,
property, unit and date. Use NASA's published figures. Years are exact. State rounding for durations
and increments other than one. Never disclose answers or hints. Facts: ${JSON.stringify(facts)}`,
    responseSchema: z.toJSONSchema(response, { target: 'draft-7' }),
    maxOutputTokens: 1600,
  });
  const { questions } = response.parse(JSON.parse(result.text));
  // Position binds each string to one local fact. Only reviewed full sentences
  // may reach normal screening, even if a new paraphrase looks plausible.
  return solarPack(locale, 0, questions);
}
