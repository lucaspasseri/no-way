import 'server-only';
import { solarFacts } from '../../scripts/verified/solar.mjs';

const sourceUrl = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
const properties = {
  density: ['mean density', 'densidade média', 'kg/m³', 1],
  gravity: ['gravity', 'gravidade', 'm/s²'],
  escape: ['escape velocity', 'velocidade de escape', 'km/s'],
  speed: ['orbital speed', 'velocidade orbital', 'km/s'],
  tilt: ['axial tilt', 'inclinação axial', '°'],
  temperature: ['mean temperature', 'temperatura média', '°C', 1],
  mass: ['mass', 'massa', '10²⁴ kg', 0.01],
  distance: ['distance from the Sun', 'distância ao Sol', 'million km'],
  pressure: ['surface pressure', 'pressão na superfície', 'bar', 1],
};
// NASA Planetary Fact Sheet, metric columns checked directly on 2026-12-22.
const measurements = [
  ['Earth','da Terra','density',5514], ['Mars','de Marte','gravity',3.7],
  ['Jupiter','de Júpiter','escape',59.5], ['Mercury','de Mercúrio','speed',47.4],
  ['Uranus','de Urano','tilt',97.8], ['Venus','de Vênus','temperature',464],
  ['Saturn','de Saturno','density',687], ['Neptune','de Netuno','speed',5.4],
  ['Earth','da Terra','mass',5.97], ['the Moon','da Lua','escape',2.4],
  ['Mars','de Marte','distance',228.0], ['Venus','de Vênus','pressure',92],
  ['Pluto','de Plutão','tilt',119.5], ['Earth','da Terra','temperature',15],
  ['Neptune','de Netuno','gravity',11.0],
];

export function catalog(locale) {
  const pt = locale === 'pt-BR';
  const solar = solarFacts(locale).map(({id, increment, candidate, subject, property}) =>
    ({...candidate, factId: 'solar:'+id, increment, subject, property}));
  return solar.flatMap((record,i) => {
    const [subject,name,property,answer] = measurements[i];
    const [en,br,symbol,increment=0.1] = properties[property];
    const unit = pt && property === 'distance' ? 'milhões de km' : symbol;
    const decimals = -Math.log10(increment);
    const precision = pt ? ['sem decimais','uma casa decimal','duas casas decimais'] : ['whole number','one decimal place','two decimal places'];
    const question = pt
      ? `Segundo a tabela métrica da NASA, qual é a ${br} ${name} em ${unit} (${precision[decimals]})?`
      : `According to NASA’s metric fact sheet, what is the ${en} of ${subject} in ${unit} (${precision[decimals]})?`;
    return [record,{factId: subject+':'+property, subject, property, answer, increment, unit, locale, question, sourceUrl}];
  }).map(record => ({...record, version:'2026-12-22.1', reviewed:'2026-12-22', method:'NASA table or article comparison'}));
}

export function diagonals(n, locale) {
  if (!Number.isInteger(n) || n < 4 || n > 20) throw new RangeError();
  const pt = locale === 'pt-BR';
  return {factId:'polygon:diagonals:'+n, version:'1', locale, answer:n*(n-3)/2,
    unit:pt?'diagonais':'diagonals',
    question:pt ? `Quantas diagonais tem um polígono convexo de ${n} lados?` : `How many diagonals does a convex ${n}-sided polygon have?`,
    explanation:(pt ? 'Cada vértice se liga a todos menos ele próprio e seus dois vizinhos. Cada diagonal aparece duas vezes.' :
      'Each vertex connects to all except itself and its two neighbors. Each diagonal is counted twice.') + ' '+n+' × ('+n+' − 3) / 2.'};
}

export function selectPack(records, recent) {
  const unique = [...new Map(records.map(r=>[r.factId,r])).values()];
  if (unique.length < 10) throw new RangeError('Insufficient verified facts');
  return unique.sort((a,b)=>recent.lastIndexOf(a.factId)-recent.lastIndexOf(b.factId))
    .slice(0,10).map((record,i)=>({...record,id:i+1}));
}
