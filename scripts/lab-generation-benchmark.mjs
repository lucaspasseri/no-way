import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const ratio = (numerator, denominator) => denominator ? numerator / denominator : null;

function reported(values) {
  const known = values.filter(Number.isFinite);
  const sum = known.reduce((total, value) => total + value, 0);
  return { samples: known.length, reportedTotal: known.length ? sum : null, mean: ratio(sum, known.length) };
}

function summarize(packs, traces) {
  const ids = new Set(packs.map(pack => pack.id));
  const requests = traces.filter(trace => ids.has(trace.packId) && (trace.eventType ?? 'http_request') === 'http_request');
  const accepted = packs.reduce((total, pack) => total + pack.accepted, 0);
  const reviewed = packs.flatMap(pack => pack.acceptedQuestions ?? []).filter(q => typeof q.review?.unique === 'boolean');
  const received = requests.reduce((total, trace) => total + (trace.validation?.received ?? 0), 0);
  const duplicateQuestions = requests.reduce((total, trace) => total + (trace.validation?.reasons?.DUPLICATE_QUESTION ?? 0), 0);
  const duplicateFacts = requests.reduce((total, trace) => total + (trace.validation?.reasons?.DUPLICATE_FACT ?? 0), 0);
  const usage = requests.map(trace => trace.response?.usage);
  const input = reported(usage.map(item => item?.input_tokens ?? item?.inputTokens));
  const output = reported(usage.map(item => item?.output_tokens ?? item?.outputTokens));
  const total = reported(usage.map(item => item?.total_tokens ?? item?.totalTokens));
  const cost = reported(requests.map(trace => trace.response?.cost));
  const completed = packs.filter(pack => pack.status === 'ready').length;
  const rejectionReasons = {};
  for (const request of requests) {
    for (const [reason, count] of Object.entries(request.validation?.reasons ?? {})) {
      rejectionReasons[reason] = (rejectionReasons[reason] ?? 0) + count;
    }
  }
  const perAccepted = metric => metric.samples && metric.samples === requests.length ? ratio(metric.reportedTotal, accepted) : null;
  return {
    reviewedAccepted: reviewed.length,
    reviewedUniquePerRequest: reviewed.length > 0 && reviewed.length === accepted
      ? ratio(reviewed.filter(q => q.review.unique).length, requests.length) : null,
    completed, requestsPerCompletedPack: ratio(requests.length, completed),
    rejectionReasons, acceptanceRate: ratio(accepted, received),
    inputTokensPerAccepted: perAccepted(input), outputTokensPerAccepted: perAccepted(output),
    packs: packs.length, requests: requests.length, accepted, received, duplicateQuestions, duplicateFacts,
    acceptedPerRequest: ratio(accepted, requests.length),
    completionRate: ratio(completed, packs.length),
    duplicateRejectionRate: ratio(duplicateQuestions + duplicateFacts, received),
    commonDuplicateRejectionRate: ratio(duplicateQuestions, received),
    inputTokensPerRequest: input, outputTokensPerRequest: output, totalTokens: total,
    reportedTokensPerAccepted: total.reportedTotal === null ? null : ratio(total.reportedTotal, accepted),
    requestLatencyMs: reported(requests.map(trace => trace.durationMs)),
    packLatencyMs: reported(packs.map(pack => pack.durationMs)),
    requestCostUsd: cost,
  };
}

export function compareGeneration({ packs, traces }) {
  const unique = new Map(traces.map(trace => [trace.id, trace]));
  const records = [...unique.values()];
  const arms = new Set(packs.map(pack => pack.arm));
  return Object.fromEntries([...arms].map(arm => [arm, summarize(packs.filter(pack => pack.arm === arm), records)]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = JSON.parse(await readFile(process.argv[2], 'utf8'));
  console.log(JSON.stringify(compareGeneration(input), null, 2));
}
