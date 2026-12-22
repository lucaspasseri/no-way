import { factKey, mergeFacts } from './lab-facts.mjs';

export const reminderStrategy = 'duplicate-reminders';
export const reminderBytes = 160;

// Only emit known labels. Unknown subjects and ambiguous qualifiers are skipped.
const facts = [
  [/\b(?:triangle|triangulo)\b/, /\b(?:sum|soma)\b/, /\b(?:acute|agudos)\b/, 'right triangle | acute angle sum', 'triângulo retângulo | soma dos agudos'],
  [/\b(?:triangle|triangulo)\b/, /\b(?:sum|soma)\b/, /\b(?:interior|internos|interiores)\b/, 'triangle | interior angle sum', 'triângulo | soma dos ângulos internos'],
  [/\b(?:cube|cubo)\b/, /\b(?:edges|arestas)\b/, null, 'cube | edges', 'cubo | arestas'],
  [/\b(?:tetrahedron|tetraedro)\b/, /\bfaces\b/, null, 'tetrahedron | faces', 'tetraedro | faces'],
  [/\b(?:tordesillas|tordesilhas)\b/, /\b(?:signed|assinad[oa])\b/, /\b(?:year|ano)\b/, 'Tordesillas | signing year', 'Tordesilhas | ano da assinatura'],
  [/\b(?:brazil|brasil)\b/, /\b(?:republic|republica)\b/, /\b(?:year|ano)\b.*\b(?:proclamada|proclaimed)\b/, 'Brazil | republic proclamation year', 'Brasil | ano da proclamação da República'],
  [/\b(?:world war i|first world war|primeira guerra mundial)\b/, /\b(?:began|started|comecou)\b/, /\b(?:year|ano)\b/, 'WWI | start year', 'Primeira Guerra Mundial | ano inicial'],
  [/\b(?:western roman empire|imperio romano do ocidente)\b/, /\b(?:fall|caiu|queda)\b/, /\b(?:year|ano)\b/, 'Western Rome | fall year', 'Roma ocidental | ano da queda'],
  [/\bconstantinopl[ae]\b/, /\b(?:fall|queda)\b/, /\b(?:year|ano)\b/, 'Constantinople | fall year', 'Constantinopla | ano da queda'],
];

const instruments = [
  [/\b(?:violin|violino)\b/, 'violin', 'violino'],
  [/\bviola\b/, 'viola', 'viola'],
  [/\b(?:cello|violoncelo)\b/, 'cello', 'violoncelo'],
  [/\b(?:double bass|contrabaixo)\b/, 'double bass', 'contrabaixo'],
];

export function duplicateLabel(question, locale) {
  const text = factKey(question);
  const pt = locale === 'pt-BR';
  const years = text.match(/\b\d{4}\b/g) ?? [];
  if (/\b(?:flag|bandeira)\b/.test(text) && /\b(?:stars|estrelas)\b/.test(text)
      && /\b(?:united states|estados unidos)\b/.test(text) && years.length === 1) {
    return (pt ? 'EUA | estrelas da bandeira | ' : 'US flag | stars | ') + years[0];
  }
  if (years.length || /\b(?:spherical|esferico|hyperbolic|hiperbolico)\b/.test(text)) return;
  if (/\b(?:strings|cordas)\b/.test(text) && /\b(?:standard|padrao)\b/.test(text)
      && !/\b(?:electric|eletrico|baroque|barroco|sympathetic|simpaticas)\b/.test(text)) {
    const matches = instruments.filter(([pattern]) => pattern.test(text));
    if (matches.length === 1) {
      const [, en, br] = matches[0];
      return pt ? br + ' padrão | cordas' : 'standard ' + en + ' | strings';
    }
  }
  if (/\b(?:square|quadrado)\b/.test(text) && /\b(?:degrees|graus)\b/.test(text)) {
    if (/\b(?:interior|interno)\b/.test(text)) return pt ? 'quadrado | ângulo interno' : 'square | interior angle';
    if (/\b(?:exterior|externo)\b/.test(text)) return pt ? 'quadrado | ângulo externo' : 'square | exterior angle';
  }
  for (const [subject, property, qualifier, en, br] of facts) {
    if (subject.test(text) && property.test(text) && (!qualifier || qualifier.test(text))) return pt ? br : en;
  }
}

export function reminderLine(labels, locale) {
  const prefix = locale === 'pt-BR' ? '\nMesmo tema, evite estes fatos: ' : '\nStay on topic. Avoid these facts: ';
  const selected = [];
  for (const label of mergeFacts([], labels).slice(0, 3)) {
    if (Buffer.byteLength(prefix + [...selected, label].join('; ')) <= reminderBytes) selected.push(label);
  }
  return selected.length ? prefix + selected.join('; ') : '';
}
