const ratio = (value, count) => count ? value / count : null;

export function reminderMetrics(packs, passes) {
  const calls = packs.flatMap(pack => pack.samples.filter(sample => sample.request));
  const latencies = calls.map(call => call.latencyMs).filter(Number.isFinite);
  let reviewed = 0, screened = 0, zero = 0, unknown = 0, received = 0, duplicates = 0;
  let input = 0, output = 0, missingUsage = 0;
  for (const pack of packs) {
    const outcomes = passes.get(pack);
    reviewed += outcomes.filter(Boolean).length;
    screened += outcomes.length;
    let offset = 0;
    for (const call of pack.samples) {
      if (!call.request) continue;
      const batch = call.batch;
      if (!Number.isInteger(batch?.accepted)) {
        unknown++;
        continue;
      }
      received += batch.received ?? 0;
      duplicates += batch.reasons?.DUPLICATE_QUESTION ?? 0;
      const end = offset + batch.accepted;
      if (!outcomes.slice(offset, end).some(Boolean)) zero++;
      offset = end;
    }
    if (offset !== outcomes.length) throw Error('Question and batch counts disagree.');
  }
  for (const call of calls) {
    let usage;
    try { usage = JSON.parse(call.response).usage; } catch { /* Interrupted request */ }
    if (!Number.isFinite(usage?.input_tokens) || !Number.isFinite(usage?.output_tokens)) {
      missingUsage++;
      continue;
    }
    input += usage.input_tokens;
    output += usage.output_tokens;
  }
  const complete = packs.filter(pack => pack.state.questions.length === 10).length;
  const bytes = calls.reduce((sum, call) => sum + call.reminderBytes, 0);
  return {
    started: packs.length, finished: packs.filter(pack => pack.finished).length,
    complete, completionRate: ratio(complete, packs.length), attempted: calls.length,
    reviewed, reviewedPerAttempt: ratio(reviewed, calls.length), screened,
    approvalRate: ratio(reviewed, screened), received, duplicates,
    duplicateRate: ratio(duplicates, received), zeroReviewed: zero, unknownOutcomes: unknown,
    inputTokens: input, outputTokens: output, missingUsage,
    tokensPerReviewed: missingUsage ? null : ratio(input + output, reviewed),
    reminderCalls: calls.filter(call => call.reminderBytes > 0).length,
    reminderBytes: bytes, bytesPerAttempt: ratio(bytes, calls.length),
    timedCalls: latencies.length, meanLatencyMs: ratio(latencies.reduce((a,b) => a+b, 0), latencies.length),
  };
}
