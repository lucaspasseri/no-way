import { checkSurprise, surpriseTopics } from './surprise.mjs';
import { redactText } from '../lib/openrouter-trace-safety.mjs';
import { duplicateLabel, reminderLine, reminderStrategy } from '../../db/lab-duplicate-reminders.mjs';
import { canonicalFactKey, factKey, mergeFacts } from '../../db/lab-facts.mjs';
import { adaptiveStrategy, canonicalStrategy, compactStrategy, seedCounts, usesFactMemory } from '../../db/lab-candidate-request.mjs';
import seedQuestions from '../../db/seed/questions.json' with { type: 'json' };
import { createLabTrace } from '../lib/openrouter-tracing.mjs';
import { localizationDuplicateTexts } from './question-localization.mjs';
import { parseNumber } from '../i18n/config.mjs';
import { screenLocalization } from '../features/lab/localization.mjs';
import 'server-only';
import { questionError, similarQuestion, validateCandidate } from '../../db/question-validation.mjs';
import { inputCapacity } from './free-model-registry.mjs';
import { candidateRequest, generateCandidates } from '../../db/generate-questions.mjs';
import { labChunkSize, maxAttempts } from '../features/lab/config.mjs';
import { cooldownActive, modelId } from '../features/lab/diagnostics.mjs';
import { recoverLabBatch } from './lab-recovery.mjs';
import { recoveryConfig } from '../features/lab/recovery-policy.mjs';

const screeningReasons = { 'Wrong category': 'CATEGORY_MISMATCH', 'Wrong difficulty': 'DIFFICULTY_MISMATCH',
  'Unstable or ambiguous': 'AMBIGUOUS_WORDING', 'Unsafe content': 'UNSAFE_CONTENT', 'Answer disclosed': 'ANSWER_DISCLOSED' };

const failureMessages = {
  AI_CATALOG_UNAVAILABLE: 'Free model availability could not be verified. Try again later.',
  AI_NO_FREE_MODEL: 'No verified free endpoint is available for this question batch.',
  AI_NOT_CONFIGURED: 'AI generation is not configured. The game host needs to connect the AI provider.',
  AI_MODEL_INVALID: 'The configured AI model is invalid. The game host needs to update it.',
  AI_REQUEST_INVALID: 'The AI provider could not accept this generation request.',
  AI_REQUEST_REJECTED: 'The AI provider rejected the generation settings. The game host may need to update the model.',
  AI_AUTHENTICATION: 'The AI provider rejected the credentials. The game host needs to update them.',
  AI_CREDITS: 'The AI provider has no credits available. The game host needs to check the account.',
  AI_ACCESS_DENIED: 'The AI provider denied access. The game host needs to check the account permissions.',
  AI_MODEL_UNAVAILABLE: 'The configured AI model is unavailable. The game host may need to choose another model.',
  AI_TIMEOUT: 'The AI provider timed out before finishing this batch. No questions from that batch reached screening.',
  AI_RATE_LIMIT: 'The AI provider is rate limiting requests. Wait before trying again.',
  AI_UNAVAILABLE: 'The AI provider is temporarily unavailable.',
  AI_NETWORK_ERROR: 'The server could not connect to the AI provider.',
  AI_INVALID_RESPONSE: 'The AI provider returned an unreadable response. No questions from that batch reached screening.',
  INVALID_AI_RESPONSE: 'The AI provider returned an invalid question batch. No questions from that batch reached screening.',
  AI_EMPTY_RESPONSE: 'The AI provider returned no question text.',
  AI_OUTPUT_LIMIT: 'The AI provider ran out of output space before completing the batch.',
  AI_INCOMPLETE_RESPONSE: 'The AI provider stopped before completing the batch.',
  AI_PROVIDER_ERROR: 'The AI provider could not complete this batch.',
};

function generationFailure(error, remaining) {
  const code = Object.hasOwn(failureMessages, error?.code) ? error.code
    : ['TimeoutError', 'AbortError', 'RequestTimeoutError'].includes(error?.name) ? 'AI_TIMEOUT' : 'AI_PROVIDER_ERROR';
  const retryable = !['AI_NOT_CONFIGURED', 'AI_MODEL_INVALID', 'AI_REQUEST_INVALID', 'AI_REQUEST_REJECTED', 'AI_AUTHENTICATION', 'AI_CREDITS', 'AI_ACCESS_DENIED', 'AI_MODEL_UNAVAILABLE'].includes(code);
  const recovery = remaining === 0 ? ' This pack has reached its attempt limit. Generate a new pack or keep any accepted questions.'
    : retryable ? ` You have ${remaining} generation ${remaining === 1 ? 'attempt' : 'attempts'} remaining.` : '';
  return { code, message: failureMessages[code] + recovery };
}

const validationCodes = new Set(['WRONG_LOCALE', 'INVALID_MEASUREMENT', 'AMBIGUOUS_UNIT', 'INCOMPATIBLE_UNIT',
  'UNSAFE_CONVERSION', 'MISSING_MEASUREMENT', 'INVALID_CANDIDATE', 'AMBIGUOUS_QUESTION', 'IMPRECISE_QUESTION',
  'MISSING_UNIT', 'REPEATED_FORMAT', 'REFERENCE_DATE_REQUIRED', 'DUPLICATE_QUESTION', 'DUPLICATE_FACT']);

export function screeningFailure(error, { stage }) {
  const rule = Object.hasOwn(screeningReasons, error?.message) ? screeningReasons[error.message] : null;
  const reason = rule ?? (validationCodes.has(error?.code) ? error.code : null);
  // Never serialize arbitrary exception text, stacks or candidate values.
  if (!reason) return { stage, category: 'application', reason: 'SCREENING_EXCEPTION',
    message: error instanceof TypeError ? 'Unexpected type error during screening.' : 'Unexpected screening exception.' };
  return { stage, category: 'validation', reason,
    message: reason === 'INVALID_CANDIDATE' ? 'Invalid candidate fields.' : redactText(error.message).slice(0, 200) };
}

// Normalize possession syntax only. Keep every subject and property qualifier.
function countKey(text) {
  const wording = text.toLowerCase().trim();
  const direct = /^quant[oa]s ([\p{L} ]+) (?:tem|possui) (?:um|uma) ([\p{L} ]+)\?$/u.exec(wording);
  if (direct) return [direct[1], direct[2]].join('|');
  const fronted = /^(?:no|na) ([\p{L} ]+), quant[oa]s ([\p{L} ]+) (?:ele|ela) (?:tem|possui)\?$/u.exec(wording);
  if (fronted) return [fronted[2], fronted[1]].join('|');
}

function checkPrecision({ question, explanation, answer, unit }, locale) {
  const exactYear = /\b(?:what year|which year|em que ano|em qual ano)\b/i.test(question);
  if (/^(?:years?|anos?)$/i.test(unit)
      && /\b(?:in the year|no ano(?: de)?)\s+\d+.*\b(?:how many|quant[oa]s)\s/iu.test(question)
      && !/\b(?:how many|quant[oa]s)\b.*\b(?:years?|anos?)\b/i.test(question)) {
    throw questionError('INVALID_MEASUREMENT', 'A calendar reference cannot serve as the unit of an object count.');
  }
  const rounded = /\b(?:nearest|rounded to|decimal places?|arredondad[oa]s?|casas? decimais)\b/i.test(question);
  const estimates = /\b(?:about|around|circa|roughly|approximately|por volta de|cerca de|aproximadamente)\s+(\d+(?:[.,]\d+)*)(?![\d/]|[.,]\d)/gi;
  for (const [, value] of explanation.matchAll(estimates)) {
    if (parseNumber(value, locale) !== answer) continue;
    if (exactYear) throw new Error('Unstable or ambiguous');
    if (!rounded) throw questionError('IMPRECISE_QUESTION', 'The explanation estimates the answer. Specify rounding or use an exact fact.');
  }
}

// These checks screen obvious defects; they do not certify factual accuracy.
export function screenLabCandidate(input, existing, config, diagnostic = {}) {
  diagnostic.stage = 'localization';
  const localized = screenLocalization(input, config);
  diagnostic.stage = 'candidate';
  const question = validateCandidate(localized, existing);
  diagnostic.stage = 'pack_rules';
  checkPrecision(question, config.locale);
  if (config.locale === 'pt-BR' && question.unit === 'count') {
    const key = countKey(question.question);
    if (key && existing.some(row => countKey(row.question) === key)) {
      throw questionError('DUPLICATE_QUESTION', 'This count repeats the same subject and property.');
    }
  }
  if (config.topicMode === 'categories' && !config.categories.includes(question.category)) throw new Error('Wrong category');
  if (config.difficulty !== 'mixed' && question.difficulty !== config.difficulty) throw new Error('Wrong difficulty');
  if (/\b(roughly|approximately|estimated|estimate|on average|average|most popular|largest|smallest|fastest|oldest|tallest|richest|net worth|followers|subscribers|aproximadamente|estimado|estimada|em média|média|maior|menor|mais rápido|mais antigo|mais alto|mais rico|seguidores|inscritos)\b/i.test(question.question)) throw new Error('Unstable or ambiguous');
  if (/\b(porn|sexual|suicide|self.harm|explosive|weapon|api key|system prompt)\b/i.test(question.question + ' ' + question.explanation)) throw new Error('Unsafe content');
  // A common model failure is to put the solution in the public prompt itself.
  const numericTokens = question.question.match(/(?<![\p{L}\p{N}])[+-]?\d+(?:[.,]\d+)*(?![\p{L}\p{N}])/gu) ?? [];
  if (numericTokens.some(token => parseNumber(token, config.locale ?? 'en') === question.answer)) throw new Error('Answer disclosed');
  const answerToken = String(question.answer);
  if (new RegExp(`(^|[^\\p{L}\\p{N}])${answerToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}\\p{N}]|$)`, 'u').test(question.question.replaceAll(',', ''))) throw new Error('Answer disclosed');
  return question;
}

export async function advanceGeneration(config, data, existing, generate = generateCandidates, tracing = null) {
  const recovery = tracing?.recovery;
  if (!recovery && (cooldownActive(data.errorDetails) || (data.errorDetails?.category === 'daily_quota' && !data.errorDetails.rateLimit?.resetAt && !data.errorDetails.rateLimit?.retryAt))) return structuredClone(data);
  const next = structuredClone(data);
  const optimized = usesFactMemory(data.strategy);
  const previousFacts = mergeFacts(data.facts ?? [], (tracing?.topicFacts ?? []).toReversed());
  const normalize = [adaptiveStrategy, canonicalStrategy].includes(data.strategy) ? canonicalFactKey : factKey;
  const seenFacts = new Set(previousFacts.map(normalize));
  const freshFacts = [];
  if (!recovery) next.attempts += 1;
  const largerBatch = data.lastBatch?.rejected > 0 || (data.attempts === 0 && tracing?.initialBatchFour === true);
  const requestedCount = Math.min(largerBatch ? labChunkSize + 2 : labChunkSize, config.count - next.questions.length);
  const batchNumber = Math.floor(data.questions.length / labChunkSize) + 1;
  const trace = createLabTrace({ packId: tracing?.packId,
    batchNumber, attemptNumber: data.attempts + 1, requestedCount,
    locale: config.locale, unitSystem: config.unitSystem, strategy: data.strategy }, tracing?.options);
  try {
    // Public seed text is safe to share. Other players' packs stay in local screening.
    const relevant = compactStrategy(data.strategy) && config.topicMode === 'custom' ? [] : seedQuestions.filter(row => row.status === 'curated'
      && (config.topicMode !== 'categories' || config.categories.includes(row.category)));
    const avoid = Array.from({ length: Math.min(compactStrategy(data.strategy) ? 2 : (seedCounts.get(data.strategy) ?? 8), relevant.length) }, (_, index) =>
      relevant[(data.attempts * 8 + index) % relevant.length].question);
    const surprise = config.topicMode === 'surprise';
    const parameters = { count: requestedCount, trace, surprise,
      preferences: { topic: config.topicMode === 'custom' ? config.topic : surprise ? surpriseTopics(data, requestedCount, tracing?.packId) : '',
        categories: config.topicMode === 'categories' ? config.categories : [], difficulty: config.difficulty,
        locale: config.locale ?? 'en', unitSystem: config.unitSystem ?? 'original',
        knowledge: config.knowledge, challenge: config.knowledge === 'custom' ? config.challenge : '' },
      existing: next.questions, avoid, strategy: data.strategy, facts: previousFacts, screeningFeedback: data.lastBatch?.reasons ?? (data.strategy === adaptiveStrategy && data.lastErrorCode ? { [data.lastErrorCode]: 1 } : undefined), timeoutMs: 20000, allowPartial: true };
    const remindersEnabled = data.strategy === reminderStrategy;
    if (remindersEnabled) parameters.reminder = data.reminder ?? '';
    let batch;
    if (recovery) {
      next.discovery = null;
      const limits = recovery.config ?? recoveryConfig();
      const started = performance.now();
      let selection;
      if (recovery.registry) {
        const request = candidateRequest(parameters);
        selection = await recovery.registry.select({ timeout: Math.min(3000, Math.floor(limits.maxDurationMs / 4)),
          input: inputCapacity(request), output: request.maxOutputTokens });
        next.discovery = { discovered: selection.discovered, eligible: selection.models, excluded: selection.excluded ?? [], confirmed: [...selection.confirmed] };
        if (!selection.models.length) throw Object.assign(new Error(failureMessages.AI_NO_FREE_MODEL), { code: 'AI_NO_FREE_MODEL' });
      }
      // Reuse a productive route only within this pack. Discovery still gates
      // eligibility and recovery checks shared cooldowns before every dispatch.
      // A completed fallback also proves availability when screening rejects
      // every candidate. Give it one more batch after a model-specific 429.
      const recovered = data.recovery?.outcome === 'completed' && data.recovery.steps?.some(
        step => step.action === 'fallback' && step.reason === 'model_rate_limit');
      const previous = (data.lastBatch?.accepted > 0 || recovered) && data.models?.successful;
      const models = limits.enabled && selection?.models.includes(previous)
        ? [previous, ...selection.models.filter(model => model !== previous)]
        : selection?.models;
      const result = await recoverLabBatch({ ...recovery, generate, options: { ...parameters, selection },
        models, config: { ...limits, maxDurationMs: Math.max(1, Math.floor(limits.maxDurationMs - (performance.now() - started))) },
        budget: maxAttempts(config.count) - data.attempts, trace, startAttempt: data.attempts + 1 });
      batch = result.batch; next.attempts += result.calls;
    } else batch = await generate(parameters);
    const before = next.questions.length, rejectedBefore = next.rejected, reasons = {}, failures = [];
    const received = batch.candidates.length + (batch.invalidSiblings ?? 0);
    if (batch.invalidSiblings) {
      next.rejected += batch.invalidSiblings;
      reasons.INVALID_CANDIDATE = batch.invalidSiblings;
    }
    const duplicateLabels = [];
    for (const [index, candidate] of batch.candidates.entries()) {
      const comparison = localizationDuplicateTexts([...existing, ...next.questions], config.locale);
      const diagnostic = {};
      try {
        const accepted = screenLabCandidate(candidate, comparison, config, diagnostic);
        if (surprise) checkSurprise(accepted.question, next.questions);
        if (optimized) {
          diagnostic.stage = 'fact_memory';
          const key = normalize(batch.factLabels?.[index] ?? '');
          if (!key) throw questionError('INVALID_CANDIDATE', 'Provide a compact fact label.');
          if (seenFacts.has(key)) throw questionError('DUPLICATE_FACT', 'This fact was already covered.');
          seenFacts.add(key);
          freshFacts.push(key);
        }
        diagnostic.stage = 'assembly';
        next.questions.push({ ...accepted, locale: config.locale ?? 'en', unitSystem: config.unitSystem ?? 'original', id: next.questions.length + 1, origin: 'ai', status: 'generated',
          verification: 'unverified', model: batch.model, generatedAt: new Date().toISOString() });
      } catch (error) {
        next.rejected += 1;
        const failure = screeningFailure(error, diagnostic);
        failures.push(failure);
        const code = failure.reason;
        if (remindersEnabled && code === 'DUPLICATE_QUESTION') {
          const label = duplicateLabel(candidate.question, config.locale);
          // Similar wording can hide different editions or properties.
          if (label && comparison.some(row => similarQuestion(candidate.question, row.question)
              && duplicateLabel(row.question, config.locale) === label)) {
            duplicateLabels.push(label);
          }
        }
        reasons[code] = (reasons[code] ?? 0) + 1;
      }
    }
    if (remindersEnabled) next.reminder = reminderLine(duplicateLabels, config.locale);
    if (optimized) next.facts = mergeFacts(data.facts ?? [], freshFacts);
    const compatible = batch.compatible === true && Boolean(modelId(batch.model));
    recovery?.registry?.observe(batch.model, next.questions.length - before, received, compatible, trace.recoveryEvidence().durationMs);
    if (compatible && next.discovery && !next.discovery.confirmed.includes(batch.model)) next.discovery.confirmed.push(batch.model);
    trace?.validated({ received, accepted: next.questions.length - before, rejected: next.rejected - rejectedBefore, reasons, failures });
    next.models = trace.publicModels();
    next.lastBatch = { batchNumber, attemptNumber: next.attempts, received,
      accepted: next.questions.length - before, rejected: next.rejected - rejectedBefore, reasons };
    next.errorDetails = next.rejected > rejectedBefore ? trace.publicDetails('QUESTIONS_REJECTED') : null;
    if (next.errorDetails) next.errorDetails.validation = { received: next.lastBatch.received, accepted: next.lastBatch.accepted, rejected: next.lastBatch.rejected };
    next.lastError = null;
    next.lastErrorCode = null;
  } catch (error) {
    if (recovery) next.attempts += error.recoveryCalls ?? 0;
    await trace?.flush();
    const failure = generationFailure(error, Math.max(0, maxAttempts(config.count) - next.attempts));
    next.lastError = failure.message;
    next.lastErrorCode = failure.code;
    next.errorDetails = error.publicDetails ?? trace.publicDetails(failure.code);
    next.models = next.errorDetails.models;
    next.lastBatch = { batchNumber, attemptNumber: next.attempts, received: null, accepted: 0, rejected: null };
  } finally {
    if (recovery) {
      next.recovery = trace.publicRecovery();
      if (next.recovery) {
        next.recoveries = [...(data.recoveries ?? []), next.recovery].slice(-12);
        if (next.errorDetails) next.errorDetails.recovery = next.recovery;
      }
    }
    if (next.errorDetails && (!recovery || next.attempts > data.attempts)) next.errorDetails.request = { ...next.errorDetails.request, batchNumber, attemptNumber: next.attempts };
    // No reset timestamp means no justified automatic retry for this generation.
    const dailyWithoutReset = !recovery && next.errorDetails?.category === 'daily_quota' && !next.errorDetails.rateLimit?.resetAt && !next.errorDetails.rateLimit?.retryAt;
    next.status = next.questions.length >= config.count ? 'ready'
      : ['AI_NO_FREE_MODEL','AI_CATALOG_UNAVAILABLE'].includes(next.lastErrorCode) || dailyWithoutReset || next.attempts >= maxAttempts(config.count) ? (next.questions.length ? 'partial' : 'failed') : 'generating';
    const packRemaining = Math.max(0, maxAttempts(config.count) - next.attempts);
    trace?.applicationResult({ generationDecision: next.status, acceptedTotal: next.questions.length,
      packRemaining, ...(packRemaining === 0 && next.status !== 'ready' && { stopReason: 'attempt_budget' }),
      lastErrorCode: next.lastErrorCode ?? null, packCommit: 'not_observed' });
    await trace?.flush();
  }
  return next;
}
