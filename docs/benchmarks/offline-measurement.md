# Offline generation and measurement investigation

At the December 17 checkpoint, 14 of 19 finished packs reached ten screened questions. None reached ten blinded passes. Across 20 started packs the corresponding rates were 70% and 0%. The technical completions contained 2, 3, 4, 5, 6, 8 or 9 passes in respectively 1, 3, 2, 1, 2, 3 and 2 packs. Mean yield was 4.80 per started pack or 5.05 per finished pack. Four scheduled packs have no observations. These totals preserve the saved distinctness judgment including the disputed equilateral-angle pass.

## Dispatch accounting

108 successful requests generated 257 candidates (2.38/success). Screening accepted 185 (1.67/dispatch, 1.71/success). Review approved 96 (0.865/dispatch). Reported input/output were 89,678/26,909 tokens, equivalent to 454 per generated, 630 per screened and 1,214 per approved candidate. Three refusals lack usage. Of 43 zero-pass dispatches, 40 successes consumed 42,527 reported tokens, 36.5% of known usage. At constant pooled yield, ten passes require 11.56 dispatches on average. This extrapolation assumes continuing after the current stop, stable difficulty, sufficient distinct facts and comparable quota interruptions. Actual runs stop at ten screened or seven attempts.

Run `node scripts/lab-offline-efficiency.mjs` for every attempt and remaining-slot group. Attempts 2–4 returned 65 passes in 57 calls; attempts 5–7 returned 19 in 34. With one slot left, 15 calls returned six passes for 15,497 tokens. Late groups select difficult histories and smaller requests. Changing the retry limit could sacrifice good questions.

Allocating each successful batch's total usage equally among candidates, then dividing a failed review share equally among failed checks, attributes about 29,427 tokens to duplicates (19,414 screening plus 10,014 review, rounded), 8,232 to factual errors, 7,987 to ambiguity including screening, 7,153 to irrelevance and 5,071 to reviewed measurement errors. Screening also attributed 8,328 to missing units and 5,044 to invalid measurements. These include shared request overhead. Avoiding a defect saves only the marginal retries or generation it actually prevents.

Proportional allocation of measured input by prompt character length gives approximately 64k instructions and other prose, 12.1k seed lines, 9.5k other lists/history and 3.7k preferences. Newlines account for the small remainder. Schema and provider framing are unmetered separately and implicitly distributed by this proxy. Portuguese tokenization and text density can shift shares. Earlier two-slot ablations and ten-slot topic-memory runs had different schemas, conditions and review methods. Their shorter requests sometimes required more retries, so they are historical sensitivity evidence rather than additional blinded observations.

## Measurement audit

The following groups exhaust the 30 measurement failures. Pack/question coordinates are zero-based in the saved original. The assigned primary mechanism avoids counting a row twice.

| Mechanism | Coordinates | Observation and prevention |
|---|---|---|
|Incorrect or missing answer unit|0/2, 0/4, 0/6, 2/7, 5/9, 10/3, 12/4|Degrees and weeks represented as count, karat fineness as count, postulate count as year. Bind unit to the requested property. A present but wrong unit can omit the meaningful dimension.|
|Incorrect arithmetic, conversion or precision|5/0, 5/2, 5/3, 7/1, 7/5, 17/7|Six days is less than a week; inclusive year labels do not determine elapsed whole years; period is reciprocal frequency. Require exact endpoints and compatible units.|
|Undefined or impossible premise|2/5, 13/8|Circle symmetry axes have no finite count; IFAB field has no stated standard square. Verify that the property exists and admits a finite answer.|
|Uncertain historical value presented as exact|0/3, 10/1, 18/4|Euclid composition date, invasion force and endpin invention year. Choose documented dated events or exact enumerations.|
|Missing reference or qualifier|6/2, 8/5|Census date changes state count; ground and base are different torch-height origins. Specify date, endpoints and precision.|
|Variable physical dimension|16/1, 16/2, 16/5, 16/7, 16/9, 18/3, 18/5, 18/8|Viola, cello, violin and bass vibrating lengths depend on instrument and setup. Name a documented model and endpoints or select another fact.|
|Reference pitch and rounding|17/3, 18/7|65 and 65.41 Hz depend on tuning reference, temperament and precision. Specify all three or use an exact defined pitch.|

Four failed measurement alone. Perfectly correcting those lifts pass yield from 96/185 (51.9%) to 100/185 (54.1%) and 0.901 passes/dispatch at fixed volume. The other 26 still fail another check.

## Experimental comparison

The suffix in scripts/lab-measurement.mjs is opt-in and applies after seed exclusions and reminders. A shorter candidate, “Use exact values.” / “Use valores exatos.” (~4–5 tokens at four characters/token), repeats existing guidance without addressing reference or conditions. The selected bilingual text names unit, reference and necessary conditions (~25 tokens in either language). A longer alternative appends “Name endpoints, tuning or rounding when relevant.” / “Indique extremos, afinação ou arredondamento quando pertinente.” (~37–42 tokens total); these examples may steer topic choice. All overheads are estimates.

After both current experiments are scored, freeze their chosen seed count and reminder policy for both arms. Preview paired wire bodies offline with `node scripts/lab-measurement-plan.mjs 8 off` (also accepts 4 and on, plus optional triggered labels). Fixtures use saved inputs; live histories must develop independently in each arm. Reuse the six topic-language cohorts, counterbalanced cold/repeat order, route, timeout, seven attempts, ten slots, schema, screening and blinded rubric. Append the suffix only in treatment on every generation. Use a new manifest and separate reviews. Compare paired approved yield/dispatch, reported tokens/pass, completion, failure overlap, topic breadth and cohort heterogeneity. The fixture prepares the comparison; live dispatch integration and causal validation remain pending.

## Offline deterministic replay

Four explicit degree/count mismatches and one explicit Hz-to-period mismatch were flagged among all 185 reviewed questions. Precision 5/5, measurement recall 5/30, coverage 5/185, approved false rejects 0/96. These are in-sample checks designed from the failures. Five screened slots would need replacements to retain the original fill levels, potentially absorbed by later batches; at 1.67 accepts/dispatch that is about three pooled dispatches, with pack boundaries and caps potentially preventing refill. Rejection alone adds zero passes.

Normalize decimal representations only with known locale and dimension. Comparing 1 m with 100 cm is sound for the same property and endpoints; matching values across distinct objects cannot establish duplication. Counts need no physical unit. Axis counts, durations and historical populations need scope or dated evidence. Avoid generic bounds on instrument size and blanket rejection of fractional counts or dates mentioned in stems. Existing missing-unit checks already rejected candidates upstream; the 185 reviewed rows cannot establish their precision on those rejects.

## Priority and resumption

|Order|Experiment|Expected quality, requests and tokens|Complexity / false-positive risk / evidence|
|---|---|---|---|
|1|Finish seed comparison|Mixed quality and request yield; token winner unresolved|Low / low / nine finished matched pairs|
|2|Run unchanged reminder comparison|Duplicate loss largest; fewer repeats could save retries and tokens, trigger reach uncertain|Already prepared / label scope limited / offline trigger evidence only|
|3|Measurement instruction|Four isolated quality losses recoverable at fixed volume; small overhead on every call, net savings unknown|Low / possible category narrowing / 30 reviewed failures|
|4|Trial narrow unit checks on held-out data|Five detectable errors; increased refill demand likely|Low / zero observed false positives, small in-sample set|
|5|Ablate one repeated instruction or adjust last-slot batching separately|Large input cost and late retry loss; possible loss of variety or quality|Moderate / moderate / observational, previous bundled compression underperformed|

After reset, use one writer from repository root. Exit 75 means pause until the next provider window. Generate a new blind worksheet separately, merge existing assessments by ID, complete new rows blind and score before starting reminders.

```sh
node --env-file=.env --import ./tests/register.mjs scripts/lab-seed-validation.mjs docs/benchmarks/seed-validation.json
node scripts/lab-seed-review.mjs docs/benchmarks/seed-validation.json > /tmp/original-worksheet.json
node scripts/lab-seed-review.mjs docs/benchmarks/seed-validation.json docs/benchmarks/seed-validation-review.json
node --env-file=.env --import ./tests/register.mjs scripts/lab-seed-validation.mjs --reminders
```

Offline verification uses `npm test` and `node scripts/lab-offline-efficiency.mjs`. No live comparison was dispatched.
