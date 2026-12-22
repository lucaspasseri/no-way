# Offline question quality review

## Scope and reproduction

Run `node --import ./tests/register.mjs scripts/lab-quality-replay.mjs` from the repository root. Add `--snapshot` for current rejections by blind review ID. The exported dataset joins original accepted candidates to independent assessments, notes, language, topic and pack. A missing ID in the checkpoint or expected rejection map means accept. Neither map is a factual label.

* Development uses the 234 saved rows in scripts/lab-quality.json from 24 seed-validation packs. All match their recorded packs. There are 108 all-pass controls.
* Evaluation uses 57 saved rows in six reminder-validation packs, including 35 controls. The join follows lab-seed-review's manifest path and pack/position ID convention. Original response text restores structured measurements omitted from saved state. These packs were reserved by experiment before implementing rules. One exact question overlaps development and topics recur. This is a separate run with limited independence.
* [December 22](../lab-review-2026-12-22.md) contributes 24 additional observations in scripts/lab-quality-dec22.json with displayed answers, assessments and source notes. Original prompts and explanations were unavailable in the repository. Never substitute reconstructed questions. Of 38 generated, 14 were screened out without individual reviews. Of 24 saved, 16 passed, five were rejected, one required revision and two lacked verification. Geometry passed 8/10, Solar System 6/9 and geography 2/5. Historical yield remains 16/30. The two Portuguese packs together passed 10/15.

Replay screens each original acceptance against earlier saved questions in its pack, even if a previous row now fails. It isolates candidate screening from routing, retries, cross-pack memory and public seeds. Distinctness reviews can include earlier packs and seeds. Unreviewed rejected candidates cannot estimate original screening sensitivity. The separate 53-response reminder test restores recorded prefixes and checks exact batch deltas, including the first batch with three recorded acceptances, two after angle validation alone and one after checkpoint date validation. No historical results were rewritten.

## Results

Any failed rubric item counts once as a flagged row. Precision below means the fraction of rejections flagged by review. Retained approval measures the fraction of retained questions passing every check.

| Metric | Recorded | 3c88360 | Updated |
|---|---:|---:|---:|
| Retained |291|278|264|
| Flagged retained |148|135|121|
| Flagged detected |0|13|27|
| Detection / 148 |0%|8.8%|18.2%|
| Rejection precision |—|13/13|27/27|
| Approved retained |143|143|143|
| False positives / 143 |0|0|0|
| Retained approval |49.1%|51.4%|54.2%|
| Usable / 291 |49.1%|49.1%|49.1%|

| Slice | Approved retained / original | Flagged | Caught before → after | Missed now | Retained approval before → after |
|---|---:|---:|---:|---:|---:|
| Development |108/108|126|7 → 21|105|47.6% → 50.7%|
| Evaluation |35/35|22|6 → 6|16|68.6% → 68.6%|
| English |76/76|80|12 → 21|59|52.8% → 56.3%|
| Brazilian Portuguese |67/67|68|1 → 6|62|50.0% → 51.9%|

The checkpoint caught ten measurement errors and three uncertain dates. New detections comprise 12 unqualified estimates, one year used for an object count and one Portuguese paraphrase. Nine gains came from English and five from Portuguese. The 14 additional rejections remove 10.4% of previously missed flags. No new gain replicated in evaluation. Zero observed false positives does not establish zero risk. No additional usable questions were generated and replacement costs, live approval and completion remain unknown.

## Failure analysis and priorities

Counts overlap. Caught means rejected for any reason. Language columns give caught now / flagged. The original correctness check includes attribution, explanations and uncertain claims.

| Review failure | Frequency | Caught before → after | EN | pt-BR | Prevention and risk |
|---|---:|---:|---:|---:|---|
| Ambiguous |63|4 → 16|12/28|4/35|Request endpoints, definition, edition and rounding. Missing qualifiers sometimes detectable. Broad bans risk valid conventions.|
| Measurement |56|13 → 25|21/35|4/21|Match units and estimate precision locally. Ask for native units. Variable specifications need evidence.|
| Correctness |56|4 → 12|10/30|2/26|Prompt for stable facts. Verify numbers, explanations and source scope externally. Guessing correctness locally has high risk.|
| Duplicate |48|0 → 2|1/26|1/22|Prompt with covered properties. Exact paraphrases are cheap. Subject-only matching loses distinctions.|
| Relevance |44|1 → 1|1/23|0/21|Specify the requested skill. Keyword gates risk excluding valid applications. Topic fit needs contextual judgment.|

More specific evidence counts below are conservative examples within those axes. Sparse notes prevent exhaustive attribution. Indices are zero-based in scripts/lab-quality.json.

* At least four numerical contradictions are directly supported by review reasoning (25, 48, 50, 173). For example 1756 to 1763 cannot span nine years. At 137 the cube edge count is correct but the explanation is false. At least six questionable source attributions (58, 82, 83, 162, 171, 175) need evidence before deciding the number. Preserve the distinction.
* Three exact-year answers have explicitly approximate support across the two replay sets. A further 12 unrounded answers match approximate numbers in explanations, including two explicit rounding concerns at 76 and 169. These are precision issues even if numerically close. Dates missing uncertainty cues remain invisible.
* December 22 tags overlap across eight non-passes. Six lack context, two involve historical uncertainty, one repeats a claim, two miss the skill, one uses a changing satellite count, one lacks an area edition, one confuses political status, one has a pressure comparison without support for a maximum and one has conflicting road lengths. The last two remain unresolved. A date alone cannot validate a count. Require a matching source edition for changing figures in future grounded tasks.

Ranked by expected benefit relative to cost and rejection risk:

1. Explicit estimate/answer agreement and unit consistency. Low cost, strongest observed gain. The locale-aware check exempts explicit rounding for non-year estimates. It cannot prove correct rounding or identify every number's referent. A coincidentally equal estimate elsewhere could cause rejection. Existing ambiguity checks still apply.
2. Source and scope instructions within the existing request. Low complexity and no direct rejection risk. Prefer one dated source, one property and an explicit precision convention. Effects on adherence and token use are unmeasured. Preserve current prompts until a controlled comparison.
3. Strict possession paraphrases. Low cost and small gain. Comparing existing reminder labels alone within packs yielded seven repeated labels, six flagged duplicates and one valid distinction between viola da gamba and viola de arco. Preserve qualifiers and word order within each phrase. Avoid fuzzy rejection.
4. Wider date, edition and variable-size blacklists. Medium maintenance, high risk for stable historical counts and standard dimensions. Defer. Source grounding offers broader potential at higher initial cost.

## Architecture assessment

Of 121 missed reviews, 44 still fail correctness and 71 fail at least one of correctness, ambiguity or measurement. These 71 are a triage pool for evidence and scope checks, not a forecast of recoverable yield. The other 50 fail only relevance or distinctness. External verification alone would leave those issues.

| Approach | Reliability and custom topics | Work and upkeep | EN / pt-BR, tokens and cost |
|---|---|---|---|
| Improve instructions | Broad reach, weak evidence guarantee | Small prompt and evaluation changes | Bilingual examples add input tokens. Compatible with free routes. |
| Model supplies references, then verify | Broad but invented or mismatched links possible | High. Resolve, safely fetch, extract and compare claim, unit and edition | Both languages need extraction. More output tokens, variable fetch availability and possible inference cost for interpretation. |
| Authoritative APIs | Strong for mapped fields, narrow for arbitrary topics | Medium to high per adapter, schema, quota and version maintenance | Translate labels separately. Local comparisons need no extra model tokens. Fees and uptime depend on source. |
| Obtain facts before generation | Strong numeric control if binding is enforced. Coverage follows retrieval | Medium for one source, high across domains. Track revisions and licenses | One bilingual formulation call with compact fact input. Retrieval may incur costs or outages. |
| Local verified facts | Strong within reviewed scope, limited long tail | Simple runtime, ongoing editorial and expiry work | Shared numbers with two sets of wording. Small input, no runtime source fee or dependency. |
| Hybrid | Strong on covered topics, uneven elsewhere | Highest complexity, cache, deduplication and explicit fallback policy | Compatible with free inference if enrichment is offline. External cost depends on refresh policy. |

**Recommendation B.** Prototype source-grounded generation with a small local set of reviewed numerical records. Before inference select topic-matching, distinct facts with an ID, subject, property, value, unit, qualifiers, precision, edition/date, evidence excerpt and source locator. Exclude expired or conflicting records. Supply compact records to the existing generation call and request localized wording keyed by ID. Bind the numeric answer and unit locally, check wording preserves scope and run ordinary screening. Review explanations and translated qualifiers independently. Record uncovered topics separately. Keep generated output unverified. Compare against ordinary generation on fresh bilingual topics using blind review, usable questions per request, coverage and tokens. Consider source adapters only if coverage warrants them.

No integration, live inference, model changes, migrations or content promotion occurred. The eight public seeds, standard batches, attempt budgets and recovery behavior remain intact.
