# Four versus eight public seeds

Latest checkpoint and nine-pair comparison: [December 17 UTC report](seed-validation-dec17.md).

## Interim results · December 16, 2026

Keep eight public seeds. Four won both cold comparisons on reviewed questions per dispatch and lost both repeats. Only two topic-language cohorts have finished. The registry verified free model and endpoint prices. All 55 saved requests pinned Nvidia with zero price caps and disabled fallbacks. The 53 HTTP 200 responses reported $0. Two daily quota refusals have no usage. OpenRouter reported 0 remaining and a December 17 00:00 UTC reset (December 16 at 21:00 São Paulo).

Nine packs finished, seven filled all ten slots. The unmatched English history cold pair has eight seeds finished (10 screened, 4 reviewed passes, 5 requests, 5,645 tokens) and four seeds interrupted (5 screened, 1 pass, 3 successes plus one 429, 3,070 reported tokens). Fourteen packs await their first attempt.

### Four matched pairs

Cells show reviewed passes / dispatched requests. The first eight-seed geometry request was a quota refusal.

| Topic | Stage | Eight | Four |
|---|---|---:|---:|
| English geometry | Cold | 6/6 | 9/5 |
| English geometry | Repeat | 6/5 | 5/7 |
| Portuguese history | Cold | 2/4 | 5/7 |
| Portuguese history | Repeat | 5/6 | 4/6 |

| Matched metric | Eight | Four |
|---|---:|---:|
| Full packs | 4/4 | 2/4 |
| Screened / received | 40/50 | 38/63 |
| Duplicate text rejections / received | 5/50 | 16/63 |
| Passed all checks / screened | 19/40 | 23/38 |
| Passes per dispatch | 0.905 | 0.920 |
| Passes per HTTP 200 | 0.950 | 0.920 |
| Reported tokens (coverage) | 21,962 (20/21) | 26,978 (25/25) |
| Reported tokens per pass, HTTP 200 only | 1,156 | 1,173 |
| Failed factual / distinctness / relevance / clarity / measurement checks | 7 / 11 / 5 / 5 / 9 | 6 / 5 / 1 / 4 / 4 |

Four produced more reviewed passes but used 23% more reported tokens. The small yield lead reverses when excluding the quota refusal. Active inference duration cannot be isolated from saved start times. Missing usage stays unknown.

The [blinded annotations](seed-validation-review.json) cover all 93 screened questions. Join by worksheet ID using the relative manifest path below. Preserve existing assessments when adding new rows. Failures overlap. Review included explanations, treated unsupported attributions as factual failures and counted present-day institutional trivia without historical framing as off-topic. Raw measurement fields were cross-checked after scoring. Reference checks included [UNESCO](https://www.unesco.org/en/memory-world/treaty-tordesillas), [the Census Bureau](https://www.census.gov/programs-surveys/decennial-census/decade/1790/about-1790.html), [Hansard](https://hansard.parliament.uk/Lords/2005-06-20/debates/b776cb58-d9ce-4053-8a03-317f83eacff1/EuropeanCouncil16%E2%80%9317June) and [Berlin's city government](https://www.berlin.de/en/attractions-and-sights/3561866-3104052-berlin-wall.en.html).

## Paired design and review

Each topic-language cohort has a cold and repeat pack for each arm. Run the command below from the repository root, with only one writer per manifest. The runner uses the local generation engine and screens repeats against prior questions in the same arm and topic. Each ten-question pack gets seven attempts of up to 20 seconds each. A quota response consumes an attempt and pauses the run. Resume in the next quota window with the same command. Active request time excludes the quota wait. The design measures engine output under a fixed route without endpoint recovery. Requests contain the two worked examples, four or eight rotating public question texts, synthetic preferences, screening reason counts and generated current-pack question texts. The provider receives the schema and generation settings. Previous pack texts stay in local screening.

The runner requires the verified Nvidia route for nvidia/nemotron-3.5-super-vl:free through OpenRouter. It records outbound JSON bodies and raw response bodies without request headers. Generate the worksheet before looking at the manifest. Check distinctness against the public seed bank, worked examples and supplied earlier questions. Record a source or calculation in notes. Treat an unverifiable answer as failing factual review. Mark measurement accuracy only when value, scale, unit and dimension fit the question. For a dimensionless count, check that the count itself makes sense. Review wording and explanations as well as answers. Score both arms only after review. Compare within topic, language and repeat before interpreting pooled ratios. With incomplete quota coverage, report paired results separately from interrupted packs.

```sh
node --env-file=.env --import ./tests/register.mjs scripts/lab-seed-validation.mjs docs/benchmarks/seed-validation.json
node scripts/lab-seed-review.mjs docs/benchmarks/seed-validation.json > review.json
# Complete the five Boolean assessments and notes for each row.
node scripts/lab-seed-review.mjs docs/benchmarks/seed-validation.json review.json
```

## Offline findings

Scanning the 18 accepted geometry pilot questions for SI authority attached to side counts, triangle interior-angle sums and water boiling surfaced five questions. Two four-seed questions cited SI for polygon side counts. One memory question and one four-seed question repeated the public Euclidean triangle angle sum. One memory question asked about boiling water. These rules were derived from the observed failures. Their hit counts give no independent estimate of precision or recall, especially in Portuguese.

A unit compatibility check can catch an angle requested in degrees but returned as a count. The existing screen already rejected both such memory candidates. A valid count with a spurious SI attribution needs a separate wording check. A duplicate signature should capture subject, property and qualifiers: the seed bank contains both the sum of all interior angles of a triangle and the sum of the two acute angles of a right triangle. Matching the words “sum” and “triangle” alone conflates them. For relevance, a narrow geometry rule can flag the boiling-point question for review. Rejecting every question lacking the category name would also reject legitimate polygon questions.

The saved memory prompt carried earlier labels into the repeat, yet the model repeated a unit failure and supplied an off-topic question with a geometry label. Historical canonical and adaptive variants each filled only one of two pilot packs. Compact prompt memory alone cannot enforce correctness. Server-side screening can prevent emitting known duplicates but consumes an attempt when the model repeatedly proposes them. A hybrid of short verified-history hints and qualifier-aware server checks is the most plausible follow-up, with no demonstrated efficiency advantage. Evaluate signatures against bilingual paraphrases and near misses offline first. Keep memory, normalization and adaptive retries opt-in.
