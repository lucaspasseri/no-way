import seeds from '../../db/seed/questions.json' with { type: 'json' };
import translations from '../../db/seed/question-localizations.json' with { type: 'json' };
import { screenLabCandidate } from '../../src/server/lab-generation.mjs';
import { measurementFromUnit } from '../../src/features/lab/localization.mjs';
import { validateQuestions } from '../../src/features/game/validate-questions.mjs';

// Pin the checked NASA figures separately from the seed so edits cannot silently
// change the scoring key. Precision is the published increment, not uncertainty.
const rows = [
  [12, 'Mercury', 'Mercúrio', 'orbit', 88],
  [20, 'Saturn', 'Saturno', 'diameter', 120500, 100],
  [23, 'Uranus', 'Urano', 'discovery', 1781],
  [19, 'Jupiter', 'Júpiter', 'spin', 9.9, 0.1],
  [26, 'the Moon', 'a Lua', 'radius', 1740, 10],
  [202, 'Venus', 'Vênus', 'spin', 243],
  [25, 'Neptune', 'Netuno', 'flyby', 1989],
  [16, 'Mars', 'Marte', 'orbit', 687],
  [18, 'Jupiter', 'Júpiter', 'radius', 69911],
  [13, 'Venus', 'Vênus', 'diameter', 12104],
  [11, 'Mercury', 'Mercúrio', 'radius', 2440],
  [21, 'Saturn', 'Saturno', 'orbit', 10756],
  [22, 'Uranus', 'Urano', 'diameter', 51118],
  [201, 'Mars', 'Marte', 'spin', 24.6, 0.1],
  [24, 'Neptune', 'Netuno', 'diameter', 49528],
];

const portuguese = { kilometers: 'quilômetros', hours: 'horas', 'Earth days': 'dias terrestres', year: 'ano' };

export function solarFacts(locale) {
  if (!['en', 'pt-BR'].includes(locale)) throw new Error('Unsupported locale');
  const pt = locale === 'pt-BR';
  return rows.map(([id, subject, name, property, answer, increment = 1]) => {
    const seed = seeds.find(row => row.id === id);
    const translation = translations.find(row => row.seedId === id && row.locale === 'pt-BR');
    if (seed.review?.verifiedAnswer !== answer || !seed.review.independentlyVerified ||
        Number(seed.answer) !== answer || translation.sourceAnswer !== seed.answer ||
        translation.source !== seed.question || translation.sourceUnit !== seed.unit ||
        translation.sourceExplanation !== seed.explanation || seed.review.sourceUrl !== seed.src) {
      throw new Error('Recheck solar fact ' + id);
    }
    const copy = pt ? translation : seed;
    const unit = pt ? portuguese[seed.unit] : seed.unit;
    const size = property === 'radius' ? ['radius', 'raio'] : ['equatorial diameter', 'diâmetro equatorial'];
    const clauses = {
      size: [`what is the ${size[0]} of ${subject} in ${unit}`,
        `qual é o ${size[1]} ${name === 'a Lua' ? 'da Lua' : 'de ' + name}, em ${unit}`],
      orbit: [`how many ${unit} does ${subject} take to orbit the Sun`,
        `quanto dura o ano de ${name} em ${unit}`],
      spin: [`how many ${unit} does ${subject} take to spin once on its axis`,
        `qual é o período de rotação de ${name} em ${unit}`],
      discovery: ['in what year did William Herschel discover Uranus', 'em que ano William Herschel descobriu Urano'],
      flyby: ['in what year did Voyager 2 fly past Neptune', 'em que ano a Voyager 2 passou por Netuno'],
    };
    const variants = {
      12: 'quantos dias terrestres Mercúrio leva para orbitar o Sol',
      16: 'qual é o período orbital de Marte em dias terrestres',
      201: 'quantas horas Marte leva para girar em torno do próprio eixo',
    };
    const template = ['diameter', 'radius'].includes(property) ? 'size' : property;
    const clause = (pt && variants[id]) || clauses[template][Number(pt)];
    const rounding = {
      0.1: ['to one decimal place', 'com uma casa decimal'],
      1: ['to the nearest whole unit', 'sem decimais'],
      10: ['to the nearest ten', 'com arredondamento para a dezena mais próxima'],
      100: ['to the nearest hundred', 'com arredondamento para a centena mais próxima'],
    };
    const asPublished = seed.unit === 'year' || (seed.unit === 'kilometers' && increment === 1);
    const suffix = asPublished ? '' : ', ' + rounding[increment][Number(pt)];
    const alternative = [20, 21].includes(id) ? copy.question.slice(0, -1) + suffix + '?' : copy.question;
    return { id, subject, property, increment, scope: clause, alternative,
      candidate: { question: (pt ? 'Segundo a NASA, ' : 'According to NASA, ') + clause + suffix + '?',
        locale, answer, unit, measurement: measurementFromUnit(unit, answer),
        category: seed.category, difficulty: seed.difficulty, explanation: copy.explanation,
        sourceUrl: seed.src, referenceDate: null } };
  });
}

export function solarPack(locale, offset = 0, wording = null) {
  const facts = solarFacts(locale);
  if (!Number.isInteger(offset) || offset < 0 || offset >= facts.length) throw new Error('Invalid offset');
  const selected = facts.slice(offset).concat(facts.slice(0, offset)).slice(0, 10);
  const questions = [];
  const seen = new Set();
  for (const { id, subject, property, candidate, alternative } of selected) {
    const key = subject + '/' + property;
    if (seen.has(key)) throw new Error('Repeated solar fact');
    seen.add(key);
    const question = wording ? wording[questions.length] : candidate.question;
    if (question !== candidate.question && question !== alternative) throw new Error('Unreviewed wording');
    const accepted = screenLabCandidate({ ...candidate, question }, questions, { locale, difficulty: 'mixed' });
    if (accepted.referenceDate === null) delete accepted.referenceDate;
    questions.push({ ...accepted, id, locale, src: accepted.sourceUrl });
  }
  validateQuestions(questions);
  return questions;
}
