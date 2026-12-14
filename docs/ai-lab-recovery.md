# AI Questions Lab routing and recovery

The Lab uses one application-controlled cross-model recovery loop. Each inference call requests one model and one provider endpoint. The SDK disables retries. Native ordered routing can recover within a single HTTP call and report the final responder, but does not consistently expose every intermediate provider attempt. The Lab needs independent cooldowns, per-call attempt accounting and screening outcomes to keep partially completed packs usable. [OpenRouter routing](https://openrouter.ai/docs/guides/routing/model-fallbacks)

```mermaid
flowchart TD
    Pack[Private pack and remaining attempts] --> Registry[Warm-instance registry]
    Catalog[Public model catalog and endpoint metadata] --> Registry
    Registry --> Select[Select eligible free models]
    Limits[Existing shared PostgreSQL cooldowns] --> Select
    Select -->|None| Stop[Return reason and retain accepted questions]
    Select --> Send[Pin one model and endpoint with zero price ceilings]
    Send -->|Model-specific failure| Limits
    Limits -->|Alternative within budget| Send
    Send -->|Account limit or terminal error| Stop
    Send --> Parse[Parse schema and identify responder]
    Parse --> Screen[Validate numbers, category, difficulty, locale and duplicates]
    Screen --> Save[Save accepted questions as generated and unverified]
    Screen --> Registry
```

## Selection

1. Fetch the public model catalog and shortlist text models with zero advertised prices and support for strict structured output, response format, token limits and reasoning. Ignore router aliases. Check up to 12 shortlisted models' endpoint descriptions concurrently. Preferences take priority. Rotate the remaining shortlist across refreshes.
2. Require a matching model ID, operational endpoint status, a usable provider tag, zero pricing and the required parameters on the endpoint. Check prompt, context and completion capacity against the actual prompt, schema and batch output cap. The input calculation uses UTF-8 bytes plus framing overhead as a conservative estimate. Missing price or output-capacity evidence excludes the endpoint. [Endpoint metadata](https://openrouter.ai/docs/api/api-reference/endpoints/list-all-endpoints-for-a-model)
3. Rank eligible models by recent screening yield, then configured preference and observed latency. Malformed responses lower a model's score. A nonempty, schema-valid batch establishes observed compatibility. Candidates must independently pass screening. Generated questions stay unverified and follow the existing human review workflow.
4. Check shared cooldowns before each call. Send one model with one allowed provider tag, required parameter support, fallback disabled, and zero ceilings for prompt, completion and per-request charges. Verify the serialized price and routing restrictions before dispatch. Accept only a response that identifies its model. [OpenRouter provider controls](https://openrouter.ai/docs/guides/routing/provider-selection)

Each warm instance shares an in-flight metadata refresh and caches its result for 60 seconds. Discovery gets at most three seconds or one quarter of the recovery deadline, whichever is shorter. Completed endpoint checks remain usable when other endpoint checks fail. A failed catalog refresh backs off for three seconds. Expired metadata cannot authorize inference. Cold starts fetch fresh metadata and start with empty quality history. Recent observations influence selection for an hour. Shared cooldowns survive cold starts. There are no periodic inference probes.

## Recovery and verification

| Evidence | Decision |
| --- | --- |
| Explicit model or free-variant withdrawal, missing endpoints for the pinned model, or recognized endpoint parameter incompatibility | Temporarily exclude that model, invalidate its cached endpoints and try an eligible alternative |
| Unrelated HTTP 404, invalid request/schema, authentication or access failure | Stop |
| Upstream capacity limit for one model | Cool down that model and consider an alternative |
| Daily free quota or credential budget restriction | Stop across all free models for the credential |
| Free-tier minute limit | Wait only when feasible within the existing deadline |
| Unknown 429 scope | Apply a shared Lab request cooldown across selection order changes |
| Transient 408/5xx | Prefer an untried alternative, then bounded retry |
| Timeout or interrupted response after possible dispatch | Stop automatic replay |
| Malformed output or screened-out candidate | Record the failure or rejection and retain prior accepted questions |

After a batch with screening rejections, the next advance requests up to four candidates, capped by the remaining pack size. Clean batches request up to two.

Each advance permits up to three calls inside the remaining pack budget. The default deadline is 22 seconds including discovery. The maximum provider call timeout is 20 seconds. Provider retry timing takes precedence over local jitter and the default 30-second cooldown. PostgreSQL coordinates cooldowns across instances using the same credential. Trace retention and pack writes use the existing infrastructure.

Player diagnostics show the shortlist, request-eligible models, exclusions, observed schema compatibility and remaining pack budget. Recovery steps identify actual request targets. Provider-reported attempts and successful response identity are separate fields. Traces retain HTTP outcomes, timing, accepted/rejected counts and sanitized error details. Use `npm run openrouter:traces -- recovery RECOVERY_UUID` for an existing recovery.

## Local configuration and checks

Set server-only `OPENROUTER_API_KEY` in the ignored root `.env`. The Lab discovers models when both preference variables are empty. Set `OPENROUTER_MODEL` for a first preference and `OPENROUTER_FALLBACK_MODELS` for additional comma-separated preferences. Every preference passes the same price and eligibility checks. Existing recovery, cooldown and trace-retention variables are documented in `.env.example`. Operator CLI commands have their own legacy routing behavior. Use the guarded Lab check below for free-only verification.

```sh
npm test
npm run lint
npm run test:db:local
npm run test:selection:local
npm run test:lab:local
npm run test:traces:local
node --env-file=.env --import ./tests/register.mjs scripts/free-model-live-check.mjs
```

The local database suites create disposable PostgreSQL clusters. Set `PG_BIN` to the local PostgreSQL binary directory if `pg_config` is outside PATH. The live check uses the local key, one free inference call and in-memory tracing. It requires no database. Its screen uses an empty duplicate bank. Local key access and candidate acceptance say nothing about production-key quota or factual accuracy.

## Production readiness

- Verify the existing pack, trace and cooldown schema and the application role's permissions using a read-only transaction. This change adds no migration.
- For development diagnostics, reuse the application connection in a read-only transaction.
- Independently verify the production key's access, quota and serverless egress to the catalog, endpoint metadata and Responses API under separate authorization.
- Inspect initial sanitized traces for the actual responder, reported cost, accepted questions, cooldown behavior and remaining pack budget. Keep generated content in the existing review workflow.

## Operating limits and retention

| Setting | Default | Bounds |
|---|---:|---|
| `AI_RECOVERY_ENABLED` | true | Set false to allow one eligible model and one attempt |
| `AI_RECOVERY_MAX_ATTEMPTS` | 3 | 1–3 per advance, subject to remaining pack budget |
| `AI_RECOVERY_MAX_DURATION_MS` | 22000 | 100–22000 ms |
| `AI_RECOVERY_BASE_DELAY_MS` | 1000 | 1–4000 ms |
| `AI_RECOVERY_MAX_DELAY_MS` | 4000 | 1–4000 ms |
| `AI_RECOVERY_DEFAULT_COOLDOWN_MS` | 30000 | 1000–300000 ms for locally assigned waits |

Trace persistence uses independent connections. A trace write failure leaves screening and operational cooldowns available. A cooldown store failure stops dispatch. The application respects the provider's reset time and uses an application-assigned wait when timing is unknown. The default trace retention is 14 days. Existing bounded cleanup commands are `npm run openrouter:traces -- cleanup --limit 1000` and `npm run openrouter:traces -- cleanup-cooldowns --limit 1000`.
