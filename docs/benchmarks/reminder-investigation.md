# Duplicate reminders and the 46 review failures

Offline snapshot of the [original run](seed-validation.json) and [blinded assessments](seed-validation-review.json). The first 55 dispatches produced 134 candidates, 41 automated rejections and 93 screened accepts. Review passed 47/93 (50.5%). This diagnostic includes the interrupted pair and both seed counts. It is not a paired estimate of treatment effect. The earlier [discrepancy about an equilateral triangle](seed-validation-offline.md) remains outside these 46 because the saved review passed that row. Adjudicate it separately before the final original comparison.

## How the 46 failed

The five checks recorded 74 failures. The table separates the 27 single-check failures from the 19 with multiple defects. Examples reflect reviewer judgments and saved explanations. No new factual verification or rescoring was performed.

| Failed check | Any | Only | Examples and prevention hypotheses |
|---|---:|---:|---|
| Distinctness | 20 | 10 | Hexagon diagonals rephrased, repeated Tordesillas signing date, public triangle sum. Ask for a different property. Compare normalized subject, property and qualifiers locally. |
| Factual correctness | 15 | 3 | Nine years for 1756–1763, zero circle axes despite an explanation saying infinitely many. Ask for consistency and avoid gratuitous citations. Explicit arithmetic and contradiction checks cover a subset. |
| Relevance | 14 | 6 | A marathon in history, four variations on one year equaling one year, present-day institutional counts. Ask for a dated event when the topic is history. A narrow identity check can flag the tautologies. |
| Measurement | 14 | 4 | Four angles labeled count. Explicit degrees in the question with count as the unit is a deterministic conflict. Other cases include duration and historical scale errors. |
| Clarity | 11 | 4 | Versailles signature versus entry into force, two questions about Magna Carta, unspecified wall survey or rounding. Ask for one event and qualifying scope. Multiple interrogatives can flag candidates for review. |

Factual failures break down into six duration errors (Crimean War, Seven Years' War, two June 1967 war questions and Napoleon's two exiles), three other answer or scale defects (circle symmetry, census timing and statue height), three unsupported attributions (SI, Commons and Creasy edition), and three premise or explanation defects (Euclid's exact date, sealing versus signing Magna Carta and Hindenburg deaths). An unsupported citation failed the protocol even when the number was plausible. The Hindenburg total was correct, but the explanation put the ground fatality aboard. None of those distinctions follows from unit validation alone.

### Mutually exclusive combinations

Row numbers below are **one-based positions in the original 93-entry review file**. Each failed assessment appears exactly once. F = factual, D = distinctness, R = relevance, A = ambiguity, M = measurement.

| Checks | Questions | Review rows |
|---|---:|---|
| A | 4 | 30, 32, 72, 77 |
| D | 10 | 12, 15, 27, 36, 38, 46, 47, 57, 63, 81 |
| F | 3 | 34, 73, 88 |
| M | 4 | 3, 5, 9, 39 |
| R | 6 | 54, 83, 85, 87, 89, 92 |
| DA | 1 | 67 |
| DR | 4 | 21, 49, 50, 78 |
| FD | 2 | 64, 71 |
| FM | 6 | 16, 48, 53, 56, 69, 76 |
| DRA | 2 | 52, 90 |
| FAM | 2 | 58, 61 |
| FRAM | 1 | 6 |
| FDRAM | 1 | 80 |

### Potential upside at fixed volume

If every distinctness-only question could be replaced by an otherwise passing question, approval would rise to 57/93 (61.3%). That is a category ceiling. Several repeats were never rejected, so this reminder cannot directly address all ten. The four measurement-only questions are disjoint. Correcting those alone gives 51/93 (54.8%), or 61/93 (65.6%) together with all ten distinctness-only replacements. The other 32 failures remain in that scenario. A validator that merely removes bad rows adds zero approved questions and can increase refill costs. None of these scenarios forecasts live yield.

## Experimental behavior

Eight public exclusions remain the default. Only the B arm selects the [reminder strategy](../../db/lab-duplicate-reminders.mjs). The [generation engine](../../src/server/lab-generation.mjs) still uses its existing localized comparison pool and duplicate screen. On a duplicate rejection, both texts must match the same recognized label and the existing similarity test. The extractor normalizes accents and case with factKey, uses a closed bilingual vocabulary and preserves distinctions such as 1959 versus 1960 flag stars, acute versus interior sums and interior versus exterior square angles. It emits no raw sentences. Unrecognized facts are skipped. No new candidate is automatically rejected.

The newest three distinct labels share a 160 UTF-8 byte limit including separators, prefix and newline. Example: “Mesmo tema, evite estes fatos: Tordesilhas | ano da assinatura”. The line is appended after the existing prompt. It persists through transport failures and is replaced or cleared after the next screened batch. No cross-pack or database memory is used. The bound is on bytes, a conservative text budget. OpenRouter reports aggregate input tokens, so exact marginal reminder tokens are unavailable without the provider tokenizer. Compare actual input totals and report reminder bytes separately.

[Offline replay](../../scripts/lab-reminders.test.mjs) injected the 53 saved successful batches into eight-seed prompts, including responses originally generated with four seeds. Screening counts and reason maps matched throughout. Baseline prompts matched saved eight-seed inputs. Only 12 of 53 follow-ups or initial calls carried reminders, totaling 813 bytes (67.75 per triggered call, maximum 98). The mismatched flag editions generated no reminder. Tests also cover memory reset, deduplication, unsupported subjects, bilingual labels, recovery with one attempt left and missing usage. This replay holds responses fixed. It cannot establish changed generation, true semantic precision, latency, token savings or generalization to unseen music and Portuguese geometry prompts. The dictionary was developed against observed failures.

## Next live comparison, after separate authorization

Finish and score the original 24 packs first. The new runner checks all original packs are finished and invokes the original scorer against seed-validation-review.json before catalog access. Keep the repository-relative manifest path fixed for review IDs. Merge original annotations by ID when the original worksheet grows. The new [manifest](reminder-validation.json) was prepared offline with zero dispatches.

Use one writer. Run the following from the repository root only after authorization. The first command resumes the new comparison after a pause. Wait for the reported reset on exit 75. Generate the blind worksheet once, fill the five Boolean fields and evidence notes, then score. Avoid overwriting a partially reviewed worksheet.

```sh
node --env-file=.env --import ./tests/register.mjs scripts/lab-seed-validation.mjs --reminders
node scripts/lab-seed-review.mjs docs/benchmarks/reminder-validation.json > reminder-review.json
node scripts/lab-seed-review.mjs docs/benchmarks/reminder-validation.json reminder-review.json
```

The same six topic-language cohorts use counterbalanced A/B order for cold and repeat packs. Both arms retain ten questions, seven attempts, 20 seconds per request, registry verification, pinned free Nvidia route, disabled fallback, unchanged schema, examples, feedback, unit instructions and current-pack history. The single intervention is the suffix. Atomic saves retain request bodies and raw responses without headers. Interrupted dispatches consume budget. An uncommitted batch has an unknown outcome.

[Scoring](../../scripts/lab-reminder-metrics.mjs) reports all started packs, finished pairs and per-pack results. Primary yield is questions passing all five checks per captured attempted request, including quota refusals. Report total input and output, missing usage, tokens per pass only with full usage, ten-question completion per started pack, duplicate rejections per candidate received, zero-pass attempts, unknown outcomes, approvals per screened question, reminder frequency and bytes. Mean response latency covers transport through body read for timed calls, excluding quota waits and checkpoint writes. Inspect HTTP status and timing coverage before comparing. Compare paired cold and repeat results separately. Require replicated yield and token gains with no deterioration in completion or reviewed quality. Low trigger coverage or conflicting cohort results favor keeping A.
