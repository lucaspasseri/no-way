# Free route compatibility, 21 December 2026

The default registry has zero eligible providers. Opt-in negotiation adds three metadata-eligible routes. Neither of the two attempted routes produced a complete question batch. Keep the initial-two-versus-four experiment paused until a route passes generation and screening under the intended settings. The existing pinned Nvidia endpoint changed from status −5 in the earlier checkpoint to −2. Neither satisfies the status 0 gate.

## Catalog and exclusions

The public catalog returned 482 entries with text output. Fifteen had explicitly zero prompt and completion prices and zero for every other listed price except discount. All fifteen accepted text. Fourteen IDs ended in `:free`. The remaining ID identified a router. Across the fifteen, six advertised structured outputs and ten advertised response format. The latter is a proxy for testing JSON Object mode, not proof of Responses API compatibility. These overlapping counts include aliases and the router. Six declared mandatory reasoning. Two tool-call models lacked the token and reasoning controls. Two aliases failed the ID grammar and one router failed the direct-model requirement. Of the remaining six, one supported strict mode, two advertised JSON Object capability and three required prompt-only generation. Three of the six failed provider health. None of the three surviving routes failed pricing, identity, provider-tag or capacity checks. The default filter lost five of the six at the format gate, then lost its sole strict endpoint at the health gate. [Model catalog](https://openrouter.ai/api/v1/models) · [Structured output documentation](https://openrouter.ai/docs/guides/features/structured-outputs)

The table omits the common `:free` suffix except on the unsuffixed router. Status values are observations. Negative values carry no inferred diagnosis.

| Model | Provider tag and status | Applicability |
|---|---|---|
| prime-intellect/intellect-4 | primeintellect/mxfp8 0 | Mandatory reasoning |
| scaledown/toolcall-fast | scaledown/us 0 | Only tool controls, missing max_tokens, reasoning and formats |
| ~recursive/flint-latest | No endpoint | Alias ID, mandatory reasoning, lacks strict format |
| recursive/flint-v1.1 | recursive/bf16 0 | Mandatory reasoning, lacks strict format |
| scaledown/toolcall | scaledown/us −2 | Only tool controls, also fails health |
| liquid/lfm-3-1.7b | liquid −2 | Mandatory reasoning, also fails health |
| nvidia/nemotron-3.5-super-vl | nvidia −2 | Strict format supported, fails health |
| ~z-ai/glm-latest | No endpoint | Alias ID, mandatory reasoning |
| z-ai/glm-5.3 | decart/fp4 0 | Mandatory reasoning |
| nvidia/nemotron-3.5-lightning | nvidia/nvfp4 0 | Prompt-only candidate |
| nvidia/nemotron-3-ultra-550b-a55b | nvidia −5 | Prompt-only, fails health |
| nvidia/nemotron-3-nano-omni-30b-a3b-reasoning | nvidia −5 | Prompt-only, fails health |
| google/gemma-4-26b-a4b-it | google-ai-studio 0 | JSON Object candidate |
| google/gemma-4-31b-it | google-ai-studio 0 | JSON Object candidate |
| openrouter/free | No direct endpoint | Router cannot pin a concrete model |

## Request and recovery

| Serialized Responses field | Purpose and compatibility decision |
|---|---|
| model | Routes to the single verified ID. The Lab suppresses native multi-model fallback to preserve accounting. |
| input | Carries the locale, generation rules, seeds and preferences. Alternative modes also put the exact schema in this text. |
| max_output_tokens | Bounds generation time and output consumption. Two initial candidates receive 1,200 tokens. Catalog capability is max_tokens. |
| text.format | Strict json_schema with name, strict flag and schema by default. Opt-in chooses json_object without schema arguments, or omits the entire field for prompt-only endpoints. |
| reasoning.effort | Model-specific control set to none. Removing it could consume the output budget on hidden tokens. |
| provider.only, allow_fallbacks | Essential identity and price controls. One exact tag, fallback false. |
| provider.max_price | Zero prompt, completion and request ceilings in addition to catalog checks of every listed price. |
| provider.require_parameters | True to prevent silently discarded controls. |
| stream, store | False for completed-response parsing and retention preference. Keep explicit for predictable behavior. |
| Sampling, tools and seed | No temperature, top-p, tools or sampling seed sent. They exclude no models. |

Strict schema remains preferred. The opt-in adapter intersects model and endpoint capabilities, attaches the requested schema as prompt data when necessary and checks parsed alternative output against that schema before normalization. Candidate screening still enforces locale, numeric constraints, safety, duplicate checks and status. Markdown fences and truncated or malformed output are rejected. Partial batches remain bounded by the existing Lab policy. An empty refusal yields no accepted question.

The same registry, transport and recovery loop can serve all three formats. Discovery defers incompatible endpoints before dispatch. Expiring discovery and cooldown records permit later reconsideration. Preserve the shared deadlines and attempt counters. A 429 can arise after successful discovery. Output-limit failures and screening rejections require separate accounting from unavailable routes. Current scoring and invalidation use model IDs, so a failure could penalize a healthy sibling provider. Before enabling this in production, record format and pinned tag explicitly in traces, and measure factual yield per route. The SDK responses interface and catalog parameter names differ, making a successful wire-level test important.

## Bounded live results

Each English history request asked for two candidates, with eight public exclusions, reasoning disabled, one pinned provider and the same output limit. The smoke harness allowed one attempt per route and stopped on the first rate-limit response.

| Model/provider (above) | Format | HTTP | Complete, schema-valid, accepted | Input/output tokens | Latency | Reported USD |
|---|---|---:|---|---|---:|---|
| Nvidia Lightning | Prompt | 200 | 0/1 complete, no parseable batch, 0 accepted | 1,408 / 1,200, zero reasoning tokens | 15,151 ms | 0 |
| Gemma 26B | JSON Object | 429 | 0/1 complete, no batch, 0 accepted | Unreported | 370 ms | Unreported |

Nvidia returned incomplete with max_output_tokens. The Google refusal did not establish a daily reset time in the retained summary. No retries, Portuguese requests or Gemma 31B calls followed. Neither response yielded a candidate for offline factual review. No benchmark cohort qualifies. Preserve eight seeds, identical settings across arms and independent manifests when a cohort qualifies. Do not pool models or providers.

## Seed relevance

The baseline rotates the curated bank by eight positions per attempt. Category mode filters by selected category first. Ordinary custom-topic mode uses the whole bank. The worked viola and marathon examples are fixed instructions independent of the seed selector. Seeds are duplicate exclusions. The server also screens against public database questions, other unexpired packs and the current pack. Text similarity can miss paraphrases.

In the original seed-count manifest, 20 of 820 seed occurrences matched the broad category of the historical topic (history, mathematics or culture). All 20 were history seeds. Broad category is only a relevance proxy. The 800 category-mismatched question strings consumed 55,683 UTF-8 bytes before JSON framing. Exact billed tokens for these strings cannot be separated from prompt usage. The earlier proportional estimate allocated about 12.1k input tokens to all seed lines. Existing evidence varies count and composition together and establishes no isolated benefit from unrelated seeds.

For a separate future trial, replay the saved cold and repeat requests offline under four arms: eight existing exclusions, zero exclusions, up to eight category-relevant exclusions, and compact fact labels for that same relevant set. Use existing category metadata and a general topic-to-category mapping frozen before scoring. Keep the two worked examples, duplicate corpus, screening, batch size, route, locale, deadlines and output budget identical. Measure prompt bytes and category coverage offline, then counterbalance order and blind factual and semantic-duplicate review if later authorized. Compare reported tokens per approved question, zero-yield dispatches and pack completion within paired cohorts. No seed-relevance inference was run.

## Alternative providers

Gemini offers free input and output for selected models. Its JavaScript SDK and structured-output schema support make a direct adapter plausible. Check model-specific free eligibility, project rate limits, supported schema keywords and data use before any trial. Groq provides JavaScript/OpenAI-compatible integration, model-specific structured outputs and organization-level request and token quotas. A direct integration needs independent free-tier verification, account cooldowns and transport tracing. Neither provider has measured bilingual trivia quality in this investigation. Screen the same fixtures and assess accepted facts before estimating quality or switching providers. [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [Groq structured outputs](https://console.groq.com/docs/structured-outputs) · [Groq rate limits](https://console.groq.com/docs/rate-limits)
