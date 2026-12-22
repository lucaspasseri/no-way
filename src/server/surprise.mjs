import { questionError } from '../../db/question-validation.mjs';

// Suggest subjects, never supply answers. Rotate by pack and attempt, then
// prefer categories that have actually appeared least often in this pack.
const themes = [
  ['nature', 'animal survival tricks', 'unusual animal senses'],
  ['culture', 'behind the scenes of a famous film', 'an unexpected detail on a famous album'],
  ['science', 'a space mission milestone', 'a pioneering deep sea dive'],
  ['history', 'a daring expedition', 'a turning point in a famous voyage'],
  ['technology', 'an invention in its original form', 'a limitation of an early video game'],
  ['human-body', 'a hidden feature of human anatomy', 'a change from infancy to adulthood'],
  ['sports', 'a memorable moment in a named final', 'an unusual event at a specific Olympics'],
  ['everyday', 'a design detail hiding in plain sight', 'the original design of a familiar toy'],
  ['geography', 'an unusual border or island', 'a city split by a river'],
  ['mathematics', 'a pattern in a familiar game', 'symmetry in a familiar object'],
];

export function surpriseTopics({ questions, attempts }, count, packId) {
  const seed = parseInt(packId?.slice(0, 8), 16) || 0;
  const offset = (seed + attempts * 3) % themes.length;
  const variation = Math.floor(seed / themes.length);
  const counts = new Map();
  for (const { category } of questions) counts.set(category, (counts.get(category) ?? 0) + 1);
  const frequency = category => counts.get(category) ?? 0;
  return [...themes.slice(offset), ...themes.slice(0, offset)]
    .sort(([a], [b]) => frequency(a) - frequency(b))
    .slice(0, count).map(([category, first, second]) => {
      const topic = (variation + frequency(category)) % 2 ? second : first;
      return category + ' — ' + topic;
    }).join(' / ');
}

// A bare year is not an event. A team size repeated for another sport is
// still the same guessing task, even when the wording evades duplicate checks.
const unnamedEdition = /\b(?:in the \d{4} edition|na edição de \d{4})\s*[,?]/iu;
const teamSize = /\b(?:how many players|quantos jogadores)\b.*\b(?:per side|per team|each side|each team|por lado|por equipe|por time|cada equipe|cada time)\b/iu;
// Match a direct "how many <units> in one <unit>?" exercise, not a
// measurement about a named object or event.
const smallUnits = /^(?:us |imperial )?(?:fluid ounces|ounces|onças(?: fluidas)?|milliliters|mililitros|liters|litros|centimeters|centímetros|meters|metros|inches|polegadas|feet|pés|yards|jardas|grams|gramas|minutes|minutos|seconds|segundos)(?: americanas| imperiais)?$/iu;
const largeUnits = /^(?:us |imperial )?(?:gallon|galão|liter|litro|meter|metro|kilometer|quilômetro|foot|pé|yard|jarda|mile|milha|kilogram|quilograma|pound|libra|hour|hora|minute|minuto)(?: americano| imperial)?$/iu;
function conversion(text) {
  const match = /\b(?:how many|quant[oa]s) (.{1,40}?) (?:are (?:there )?in|in|há em|existem em|tem|em) (?:one|a|an|um|uma|1) (.{1,32})\?$/iu.exec(text);
  return match && smallUnits.test(match[1]) && largeUnits.test(match[2]);
}

export function checkSurprise(question, pack) {
  if (unnamedEdition.test(question)) throw questionError('AMBIGUOUS_QUESTION', 'Name the event or work whose edition matters.');
  if (conversion(question)) throw questionError('UNSAFE_CONVERSION', 'Choose a real-world fact instead of a unit conversion.');
  if (teamSize.test(question) && pack.some(q => teamSize.test(q.question))) {
    throw questionError('REPEATED_FORMAT', 'Choose a different kind of question instead of another team size.');
  }
}

// Deal one question per category before repeating. Preserve each stored ID
// so challenges and feedback still resolve to the original snapshot.
export function mixSurprise(questions) {
  const seen = new Map();
  return questions.map(question => {
    const turn = seen.get(question.category) ?? 0;
    seen.set(question.category, turn + 1);
    return { question, turn };
  }).sort((a, b) => a.turn - b.turn).map(item => item.question);
}
