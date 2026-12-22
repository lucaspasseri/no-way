// Apply to the final input after the selected seed and reminder strategy.
export function measurementInput(input, locale, enabled = false) {
  if (!enabled) return input;
  const suffix = locale === 'pt-BR'
    ? 'Use valores exatos e verificáveis. Para medidas, especifique unidade, referência e condições necessárias.'
    : 'Use exact, verifiable values. For measurements, specify the unit, reference and necessary conditions.';
  return input + '\n' + suffix;
}

// Deliberately narrow: "How many degrees of freedom" is a count.
export function angularUnitMismatch({ question, unit }) {
  return unit === 'count' && /^how many degrees\b/i.test(question.replace(/^Under [^,]+, /i, ''))
    && /\b(angle|rotation)\b/i.test(question) && !/degrees of freedom/i.test(question);
}

// Frequency-period reciprocity only when the stem explicitly supplies Hz and asks for one cycle.
export function periodMismatch({question, answer, unit}) {
  const match = /at (\d+(?:\.\d+)?) hertz to complete one full cycle\?/i.exec(question);
  return Boolean(match && unit === 'seconds' && Number(match[1]) > 0
    && Number.isFinite(answer) && !/round|approximate/i.test(question)
    && Math.abs(answer * Number(match[1]) - 1) > 1e-10);
}
