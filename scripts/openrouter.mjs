import { freeProvider, inputCapacity } from '../src/server/free-model-registry.mjs';
// Node-only smoke test. Credentials are read at request time and never logged.
import { pathToFileURL } from 'node:url';
import { HTTPClient } from '@openrouter/sdk/lib/http.js';
import { OpenRouter } from '@openrouter/sdk';

export const DEFAULT_MODEL = 'particle-ai/particle-1:free';
export const DEFAULT_FALLBACK_MODELS = Object.freeze([
  'nvidia/nemotron-3.5-super-vl:free',
]);
const DEFAULT_PROMPT = 'Reply with exactly: OK';

export class OpenRouterRequestError extends Error {
  constructor(message, code = 'AI_PROVIDER_ERROR') {
    super(message);
    this.name = 'OpenRouterRequestError';
    this.code = code;
  }
}

function requestError(error) {
  const messages = {
    400: 'OpenRouter rejected the request. Check the model slug and request parameters.',
    401: 'OpenRouter authentication failed. Check OPENROUTER_API_KEY at https://openrouter.ai/keys.',
    402: 'OpenRouter requires more credits. Check the account balance and key spending limit.',
    403: 'OpenRouter denied access. Check the key permissions and provider privacy settings.',
    404: 'The OpenRouter model or endpoint is unavailable. Choose a slug from https://openrouter.ai/models.',
    408: 'OpenRouter timed out. Please try again.',
    429: 'OpenRouter rate limit reached. Wait before retrying or choose another model.',
    422: 'OpenRouter rejected the request parameters.',
  };
  const codes = { 400: 'AI_REQUEST_REJECTED', 401: 'AI_AUTHENTICATION', 402: 'AI_CREDITS', 403: 'AI_ACCESS_DENIED',
    404: 'AI_MODEL_UNAVAILABLE', 408: 'AI_TIMEOUT', 422: 'AI_REQUEST_REJECTED', 429: 'AI_RATE_LIMIT' };
  if (messages[error?.statusCode]) return new OpenRouterRequestError(messages[error.statusCode], codes[error.statusCode]);
  if (error?.statusCode >= 500) return new OpenRouterRequestError('OpenRouter or its provider is temporarily unavailable. Please try again.', 'AI_UNAVAILABLE');
  if (['RequestTimeoutError', 'RequestAbortedError', 'TimeoutError', 'AbortError'].includes(error?.name)) {
    return new OpenRouterRequestError('OpenRouter timed out or the request was cancelled. Please try again.', 'AI_TIMEOUT');
  }
  if (['ResponseValidationError', 'SyntaxError'].includes(error?.name)) {
    return new OpenRouterRequestError('OpenRouter returned an unreadable response. Please try again.', 'AI_INVALID_RESPONSE');
  }
  // SDK errors can include request/response details. Never forward or log them.
  return new OpenRouterRequestError('OpenRouter request failed. Check network connectivity and model availability.',
    error?.name === 'ConnectionError' ? 'AI_NETWORK_ERROR' : 'AI_PROVIDER_ERROR');
}

export function selectedModels({ model, models } = {}) {
  let values;
  if (models !== undefined) {
    if (model != null || !Array.isArray(models) || !models.length) {
      throw new OpenRouterRequestError('Provide either one model override or an ordered model list.', 'AI_MODEL_INVALID');
    }
    values = models;
  } else if (model != null && model !== '') {
    // An explicit CLI/operator override stays pinned to the requested model.
    values = [model];
  } else {
    const fallbacks = process.env.OPENROUTER_FALLBACK_MODELS;
    values = [process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL,
      ...(fallbacks === undefined ? DEFAULT_FALLBACK_MODELS : fallbacks.trim() ? fallbacks.split(',') : [])];
  }
  if (values.some(value => typeof value !== 'string' || value.trim().length > 200
    || !/^[a-z0-9~][a-z0-9._~-]*\/[a-z0-9][a-z0-9._:~/-]*$/i.test(value.trim()))) {
    throw new OpenRouterRequestError('Use valid model slugs such as particle-ai/particle-1:free from https://openrouter.ai/models.', 'AI_MODEL_INVALID');
  }
  const unique = [...new Set(values.map(value => value.trim()))];
  if (unique.length > 3) throw new OpenRouterRequestError('Choose at most three models, including the primary model.', 'AI_MODEL_INVALID');
  return unique;
}

/** One bounded SDK request. OpenRouter routes the ordered list; no client retry loop.
 * @param {{ model?: string, models?: string[], prompt?: string, responseSchema?: object, maxOutputTokens?: number, timeoutMs?: number }} options
 */
export async function requestOpenRouter({ model, models, selection, instancePrompt, prompt = DEFAULT_PROMPT, responseSchema, maxOutputTokens = 128, timeoutMs = 30000, trace, signal } = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new OpenRouterRequestError('OPENROUTER_API_KEY is not set. Create a key at https://openrouter.ai/keys and add it to .env or your server environment.', 'AI_NOT_CONFIGURED');
  }
  const routingModels = selectedModels({ model, models });
  if (typeof prompt !== 'string' || !prompt.trim()) {
    throw new OpenRouterRequestError('Provide a nonempty text prompt.', 'AI_REQUEST_INVALID');
  }

  trace?.addSensitive([apiKey, prompt]);
  let response;
  // Keep one explicit deadline through both headers and response-body decoding.
  const timeout = AbortSignal.timeout(timeoutMs);
  const deadline = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    const provider = selection ? freeProvider(selection, model, inputCapacity({ prompt, responseSchema }), maxOutputTokens) : null;
    const format = selection?.eligible.find(e => e.model === model && e.tag === provider.only[0])?.format ?? 'json_schema';
    if (!['json_schema', 'json_object', 'prompt'].includes(format)) throw new OpenRouterRequestError('Unsupported response format.', 'AI_REQUEST_INVALID');
    const tracedFetch = trace?.transport({ models: routingModels, timeoutMs, maxOutputTokens, responseSchema, verifiedFree: Boolean(provider) });
    const transport = provider ? async request => {
      // Verify the serialized SDK payload before handing credentials or input to the network.
      const body = await request.clone().json();
      const guard = body.provider;
      if (selection.expires <= Date.now() || body.model !== model || body.models !== undefined
        || guard?.allow_fallbacks !== false || guard.require_parameters !== true
        || guard.only?.length !== 1 || guard.only[0] !== provider.only[0]
        || !['prompt','completion','request'].every(key => guard.max_price?.[key] === '0')) {
        throw new OpenRouterRequestError('Free endpoint restrictions could not be verified.', 'AI_NO_FREE_MODEL');
      }
      return (tracedFetch ?? globalThis.fetch)(request);
    } : tracedFetch;
    const client = new OpenRouter({
      apiKey,
      serverURL: 'https://openrouter.ai/api/v1',
      timeoutMs,
      retryConfig: { strategy: 'none' },
      ...(transport && { httpClient: new HTTPClient({ fetcher: transport }) }),
    });
    response = await client.responses.send({
      responsesRequest: {
        ...(routingModels.length === 1 ? { model: routingModels[0] } : { models: routingModels }),
        input: format === 'prompt' && instancePrompt ? instancePrompt
          : format === 'json_schema' ? prompt : prompt + '\nReturn only a JSON object matching this schema: ' + JSON.stringify(responseSchema),
        maxOutputTokens,
        ...(responseSchema && { ...(format !== 'prompt' && { text: { format: format === 'json_object' ? { type: format } : { type: 'json_schema', name: 'question_candidates', strict: true, schema: responseSchema } } }),
          provider: provider ?? { requireParameters: true } }),
        reasoning: { effort: 'none' },
        stream: false,
        store: false,
      },
    }, { signal: deadline });
    trace?.sdkParsed(response);

    if (response.status !== 'completed' || !Array.isArray(response.output)) {
      const limited = response.incompleteDetails?.reason === 'max_output_tokens';
      throw new OpenRouterRequestError('OpenRouter did not complete the response. Try a different model or a shorter prompt.', limited ? 'AI_OUTPUT_LIMIT' : 'AI_INCOMPLETE_RESPONSE');
    }
    const text = response.output
      .filter(item => item.type === 'message')
      .flatMap(item => item.content)
      .filter(part => part.type === 'output_text')
      .map(part => part.text)
      .join('');
    if (!text.trim()) throw new OpenRouterRequestError('OpenRouter returned no text. Try a different model or prompt.', 'AI_EMPTY_RESPONSE');
    if (!response.model?.trim() && (selection || routingModels.length > 1)) {
      throw new OpenRouterRequestError('OpenRouter did not identify the model used for this response.', 'AI_INVALID_RESPONSE');
    }
    return { model: response.model || routingModels[0], text, ...(format !== 'json_schema' && { alternativeFormat: format }) };
  } catch (error) {
    const timedOut = deadline.aborted;
    // Persist the original HTTP snapshot before mapping it to a public error.
    // A slow diagnostics write must not reclassify a 429 as a later timeout.
    await trace?.drain();
    const effectiveStatus = trace?.recoveryEvidence?.().effectiveStatus;
    const failure = effectiveStatus >= 400 ? requestError({ statusCode: effectiveStatus })
      : error instanceof OpenRouterRequestError ? error : requestError(timedOut ? { name: 'TimeoutError' } : error);
    trace?.failure(error, 'sdk', failure.code);
    await trace?.flush();
    throw failure;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [model, ...words] = process.argv.slice(2);
    const result = await requestOpenRouter({ model, ...(words.length && { prompt: words.join(' ') }) });
    console.log(`Model: ${result.model}\n${result.text}`);
  } catch (error) {
    console.error(error instanceof OpenRouterRequestError ? error.message : 'The OpenRouter test could not run. Check the SDK installation and server configuration.');
    process.exitCode = 1;
  }
}
