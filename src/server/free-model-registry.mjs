// Public catalog information only. No credentials or inference probes.
const base = 'https://openrouter.ai/api/v1/models';
const lightning = 'nvidia/nemotron-3.5-lightning:free';
const nemotron = 'nvidia/nemotron-3.5-super-vl:free';
const zero = value => value === 0 || (typeof value === 'string' && /^0(?:\.0+)?$/.test(value));
const slug = /^[a-z0-9._-]+\/[a-z0-9._:-]+$/i;
const required = ['structured_outputs', 'response_format', 'max_tokens', 'reasoning'];
const canDisableReasoning = item => item.reasoning?.mandatory !== true
  && (!Array.isArray(item.reasoning?.supported_efforts) || item.reasoning.supported_efforts.includes('none'));
function formatFor(item, allowAlternatives) {
  const params = item.supported_parameters ?? [];
  if (!canDisableReasoning(item) || !['max_tokens', 'reasoning'].every(p => params.includes(p))) return null;
  if (required.every(p => params.includes(p))) return 'json_schema';
  if (!allowAlternatives) return null;
  return params.includes('response_format') ? 'json_object' : 'prompt';
}
const free = prices => prices && zero(prices.prompt) && zero(prices.completion)
  && Object.entries(prices).every(([key, value]) => key === 'discount' || zero(value));

export function preferences(env = process.env) {
  return [...new Set([env.OPENROUTER_MODEL, ...(env.OPENROUTER_FALLBACK_MODELS || '').split(',')]
    .map(value => value?.trim()).filter(value => value && slug.test(value)))];
}
const unavailable = () => Object.assign(new Error('Free model metadata is temporarily unavailable.'), { code: 'AI_CATALOG_UNAVAILABLE' });

export function createFreeRegistry({ fetcher = (...args) => fetch(...args), now = Date.now, allowAlternatives = false, alternativeModel, ttl = 60000 } = {}) {
  let snapshot;
  let pending;
  let retryAfter = 0;
  let offset = 0;
  const history = new Map();
  async function json(url, signal) {
    const response = await fetcher(url, { signal, redirect: 'error', cache: 'no-store' });
    if (!response.ok) throw unavailable();
    return (await response.json()).data;
  }
  async function refresh(timeout) {
    const signal = AbortSignal.timeout(timeout);
    const catalog = await json(base, signal);
    const shortlist = catalog.filter(item => typeof item.id === 'string' && item.id.length <= 200 && slug.test(item.id) && item.architecture?.tokenizer !== 'Router'
      && item.architecture?.input_modalities?.includes('text') && item.architecture?.output_modalities?.includes('text')
      && (item.id !== lightning || allowAlternatives) && free(item.pricing) && formatFor(item, allowAlternatives));
    const preferred = preferences();
    const rotated = [...shortlist.slice(offset), ...shortlist.slice(0, offset)];
    offset = (offset + 8) % Math.max(1, shortlist.length);
    const rank = id => preferred.includes(id) ? preferred.indexOf(id) : Infinity;
    const tier = item => formatFor(item, allowAlternatives) === 'json_schema' ? 0 : 1;
    const checked = rotated.sort((a,b) => tier(a) - tier(b) || rank(a.id) - rank(b.id)).slice(0, 12);
    const results = await Promise.allSettled(checked.map(async model => {
      const detail = await json(base + '/' + model.id + '/endpoints', signal);
      if (detail.id !== model.id) return [];
      return detail.endpoints.filter(e => e.model_id === model.id && free(e.pricing)
        && (e.status === 0 || (e.status === -2 && model.id === nemotron && e.tag === 'nvidia'
          && formatFor(model, false) && formatFor(e, false)))
        && Number.isSafeInteger(e.context_length) && Number.isSafeInteger(e.max_completion_tokens)
        && (e.max_prompt_tokens == null || Number.isSafeInteger(e.max_prompt_tokens))
        && formatFor(e, allowAlternatives) && typeof e.tag === 'string' && /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(e.tag))
        .map(e => ({ model: model.id, tag: e.tag, status: e.status,
          ...(allowAlternatives && { format: ['prompt', 'json_object', 'json_schema'].find(f =>
            [formatFor(e, true), formatFor(model, true)].includes(f)) }), context: e.context_length, output: e.max_completion_tokens,
          input: e.max_prompt_tokens ?? e.context_length }));
    }));
    if (results.length && results.every(result => result.status === 'rejected')) throw unavailable();
    return { expires: now() + ttl, discovered: shortlist.map(m => m.id), checked: checked.map(m => m.id), endpoints: results.flatMap(r => r.value ?? []) };
  }
  return {
    async select({ timeout = 3000, output = 3000, input = 8192 } = {}) {
      if (!snapshot || snapshot.expires <= now()) {
        if (retryAfter > now()) throw unavailable();
        pending ??= refresh(Math.max(1, Math.min(timeout, 3000))).then(result => snapshot = result)
          .catch(() => { retryAfter = now() + 3000; throw unavailable(); }).finally(() => { pending = null; });
        // An in-flight refresh may belong to a caller with a longer deadline.
        let timer;
        try {
          await Promise.race([pending, new Promise((_, reject) => {
            timer = setTimeout(() => reject(unavailable()), Math.max(1, timeout));
          })]);
        } finally { clearTimeout(timer); }
      }
      const capable = snapshot.endpoints.filter(e => (!allowAlternatives || !alternativeModel || e.format === 'json_schema' || e.model === alternativeModel)
        && e.context >= input + output && e.output >= output && e.input >= input);
      // A model uses one request adapter. Never expose a prompt route alongside
      // a usable strict endpoint for that model.
      const strict = new Set(capable.filter(e => !allowAlternatives || e.format === 'json_schema').map(e => e.model));
      // Pin the best capable endpoint before ranking models and selecting a provider.
      const priority = e => e.model === lightning || (e.format && e.format !== 'json_schema') ? 2 : e.status === -2 ? 1 : 0;
      const eligible = capable.filter(e => !strict.has(e.model) || !allowAlternatives || e.format === 'json_schema')
        .sort((a,b) => priority(a) - priority(b));
      const tiers = new Map(eligible.map(e => [e.model, priority(e)]).reverse());
      const prefs = preferences();
      const recent = id => {
        const stat = history.get(id);
        return stat && now() - stat.checked < 3600000 ? stat : null;
      };
      const score = id => recent(id)?.quality ?? 0;
      const rank = id => prefs.includes(id) ? prefs.indexOf(id) : Infinity;
      const latency = id => recent(id)?.latency ?? Infinity;
      const models = [...new Set(eligible.map(e => e.model))].sort((a,b) =>
        tiers.get(a) - tiers.get(b) || score(b) - score(a) || rank(a) - rank(b) || latency(a) - latency(b));
      return { models, discovered: snapshot.discovered, eligible, expires: snapshot.expires,
        excluded: snapshot.discovered.filter(id => !models.includes(id)).map(id => ({ id,
          reason: !snapshot.checked.includes(id) ? 'Endpoint check deferred' : snapshot.endpoints.some(e => e.model === id)
            ? 'Insufficient token capacity' : 'No verified free compatible endpoint' })),
        confirmed: models.filter(id => recent(id)?.confirmed) };
    },
    observe(model, accepted, received, compatible, latency) {
      if (!model) return;
      const last = history.get(model);
      const previous = last && now() - last.checked < 3600000 ? last : null;
      if (history.size >= 128 && !last) history.delete(history.keys().next().value);
      // A ten-question pack needs roughly 70% yield at two candidates per
      // request within the seven-request budget. Untried models start neutral.
      const yieldScore = compatible && received ? accepted / received - 0.7 : -1;
      history.set(model, {
        checked: now(), latency: latency ?? previous?.latency,
        confirmed: compatible || previous?.confirmed,
        quality: (previous?.quality ?? 0) * 0.5 + yieldScore,
      });
    },
    invalidate(model) {
      if (snapshot) snapshot = { ...snapshot, endpoints: snapshot.endpoints.filter(e => e.model !== model) };
    },
  };
}
export const freeModelRegistry = createFreeRegistry({
  alternativeModel: lightning,
  allowAlternatives: process.env.NODE_ENV === 'development' && process.env.LAB_FREE_COMPATIBILITY === 'true',
});

export function inputCapacity({ prompt, responseSchema }) {
  return Buffer.byteLength(prompt) + Buffer.byteLength(JSON.stringify(responseSchema)) + 256;
}

export function freeProvider(selection, model, input, output) {
  const route = selection?.eligible?.find(e => e.model === model && e.context >= input + output && e.input >= input && e.output >= output);
  if (!route || !(selection.expires > Date.now())) {
    throw Object.assign(new Error('No current free endpoint can serve this request.'), { code: 'AI_NO_FREE_MODEL' });
  }
  return { only: [route.tag], allowFallbacks: false, requireParameters: true,
    maxPrice: { prompt: '0', completion: '0', request: '0' } };
}
