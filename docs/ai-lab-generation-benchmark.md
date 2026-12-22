# AI Lab generation experiment

The production service still creates baseline packs. The experimental strategy is available through `createLabService({ strategy: 'topic-memory' })` in an isolated benchmark process. The strategy is pinned when a pack is created. Older packs and callers that omit the option continue on the baseline path. The additive memory table is installed by the existing Lab schema installer. Apply it only to the isolated benchmark database for now.

## Request audit

The Lab builds a Zod-derived strict JSON schema and one input string, then submits them through the OpenRouter SDK to the Responses API. The request requires structured output, disables streaming and storage, and requests no reasoning. The free-model registry checks capacity against the same prompt and schema passed to the SDK. Recovery can issue another request under its existing quota, deadline and routing rules.

- **Static rules.** The baseline repeats uniqueness, ambiguity, answer format, verified-fact guidance and preference handling across multiple instructions and examples. Some prompt text duplicates constraints already in the schema. The experiment consolidates these rules and puts request-specific values in a single JSON block.
- **Preferences and schema.** Baseline requests repeat locale and fixed difficulty in the preferences and schema, then require the model to echo them. The experiment restores these values from server preferences and reconstructs recognized measurements from the explicit localized unit and numerical answer. It retains category selection, mixed difficulty, suggested sources and reference dates. The same localization, numerical, unit, duplicate-text, ambiguity and safety checks run afterward. Suggestions and answers still require factual review.
- **Public seeds.** The baseline rotates eight curated questions, category-filtered only in category mode. For custom topics, it draws from the general bank irrespective of the topic. The experiment omits public seeds for custom topics and uses up to two for category or surprise mode. Canonical and active pack text still participate in server-side duplicate screening.
- **Pack history.** The baseline sends complete current-pack question text. The experiment sends compact subject-and-property labels from screened candidates, including the current pack. Previous packs' full questions, explanations, answers and owner identifiers stay on the server. Other players' labels are excluded.
- **Rejection feedback.** The baseline sends per-reason counts and additional prose. The experiment sends distinct reason codes. It keeps the same adaptive batch sizes, attempt limits, output ceilings and free-routing checks, so the benchmark can isolate prompt, schema and memory effects.

## How memory behaves

Custom topics use the existing owner cookie identity and a hash of the normalized topic as the PostgreSQL key. Normalization handles Unicode equivalents, case and whitespace. The same topic can reuse English fact labels across supported languages. Renamed topics and separate cookies have independent histories. Existing baseline packs have no compact fact labels to backfill.

Each owner and topic retains the newest 64 distinct labels. The prompt takes the newest prefix that fits in **640 UTF-8 bytes**, including JSON array syntax. Exact normalized label matches are screened locally against the full retained set and earlier accepted candidates in the batch. This catches rewordings when their labels agree. Labels that describe the same fact with different synonyms may escape the check, and overly broad labels can cause collisions. The existing near-duplicate question check continues to run.

A topic advisory lock serializes concurrent generation for the same owner and topic. Accepted labels and their pack update commit together. The memory expires 24 hours after its last accepted write, independently of pack creation and expiry. Expired memory is ignored immediately and removed on subsequent experimental pack creation. Losing the cookie ends access to that identity's memory. Local-only checks of other active packs continue to use the existing screening rules.

## Historical traces and offline measurements

A read-only aggregate over retained production HTTP traces on December 14, 2026, found **17 requests**, with input usage reported on **7**. Mean reported input was **638.3 tokens**, mean reported output was **349.3 tokens**, and mean reported cost was **$0**. Each mean uses records with the corresponding field present. This is a historical reference across the retained traffic mix. The missing fields and small sample make it unsuitable as the controlled A arm.

The offline SDK test uses the real request builder, public question bank and mocked transport for an easy, metric, Brazilian Portuguese custom geometry topic. The counts below are serialized UTF-8 bytes. OpenRouter can route to different model tokenizers and its provider-side template is unavailable, so these measurements are reported as bytes.

| Fixture | A | B | Reduction |
| --- | ---: | ---: | ---: |
| First request, empty memory | 5,924 | 3,281 | 44.6% |
| Later request, 12 previous facts | 6,671 | 3,621 | 45.7% |
| One matching fixed-difficulty count candidate | 347 | 322 | 7.2% |

Output savings depend on the mix of fixed and mixed difficulty, measurement questions, and label length. The fixture does not measure provider tokens, output quality, live acceptance or cost.

## Live A/B protocol for when quota is available

1. Use an isolated benchmark database restored from the same curated bank for both arms. Use the baseline service for A and the opt-in service for B. Keep arm data separate so local duplicate screening cannot contaminate the other arm. Use the same model/provider eligibility, retry rules, timeout, pack sizes and free-only configuration. Record the actual model and provider for every call.
2. Pair identical locale, unit system, difficulty, audience, pack size and topic. Include repeated custom topics (first pack and successive packs), plus category and surprise controls. Use isolated synthetic owners. Alternate arm order across quota windows, predeclare a request budget and record quotas, fallbacks and aborted packs. Compare cold and repeated-topic packs separately as well as pooled.
3. Record the final committed public pack status and accepted count, pack wall-clock time, and all corresponding sanitized HTTP traces. Use the trace inspector to list a pack's records and fetch details by ID. Keep actual returned question content out of the measurement export. Separately review samples for factual accuracy, topic relevance and duplicates whose wording or labels differ.
4. Run `node scripts/lab-generation-benchmark.mjs /path/to/manifest.json` with a JSON object containing `packs` and `traces`. Each pack needs `id`, `arm` (A or B), `status`, `accepted` and optional `durationMs`. Put the stored trace detail objects in `traces`. Include every enrolled pack, including packs with zero calls or no accepted questions. The script reports input/output token means and coverage, reported tokens per committed accepted question, accepted questions per HTTP request, duplicate rejections per screened candidate, completion rate, request count, request and pack latency, and reported monetary cost.
5. Compare the common duplicate-text rejection rate and the combined rate including B's new fact rejections. Use the manual review to compare how many duplicates survive in each arm. Report usage coverage alongside token and cost comparisons. Separate quota and transport failures from successfully billed responses, and treat missing metrics as missing. Use the same number of enrolled packs or a paired analysis when comparing total requests and dollars.

Keep the baseline deployed pending live results. Evaluate whether B increases valid, unique accepted questions per request without increasing overall token consumption or monetary cost for matched work, and check that pack completion and factual quality hold up.

## December 15 live comparison

The baseline completed both ten-question packs. Topic memory completed neither. The canonical and adaptive variants remain opt-in. See the [live comparison, quality review and manifests](benchmarks/2026-12-15-report.md).
