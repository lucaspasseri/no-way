# Question generation prompt ablation

**Keep the eight-seed baseline as the default.** The strongest operational evidence is still the matched ten-question run. Baseline completed both packs in eight requests. The bundled topic-memory strategy completed neither in fourteen. In the new two-question geometry cohort, four seeds gave the best observed yield, but the answers included misleading wording and a reused seed fact. Adding memory to the intact baseline did not improve repeat-pack completion. [Historical comparison](2026-12-15-report.md)

## What changed in the historical comparison

The baseline prompt contains **two worked examples** (viola strings and marathon distance) and **eight rotating public seed questions** described as already covered. The first eight seeds in this cohort were astronomy questions. The worked examples demonstrate output conventions. The seeds can influence style even though their stated purpose is avoidance.

For custom topics, historical B removed both sets, replaced full current-pack text with bounded labels, added cross-pack label storage and screening, rewrote generation guidance, and changed the wire schema. B requested a fact label and reconstructed locale, measurement and fixed difficulty locally. It aimed for the requested count and compressed preferences and prior rejection guidance. A explicitly asked for the exact count, a silent verification step and full measurement metadata. Both allowed partial batches at the schema level.

The historical full-size runs screened 24 candidates for A and 40 for B. A rejected two duplicate texts and two unit/measurement errors. B rejected eleven duplicate texts, three label matches, ten wording failures and one unit error. The saved review identified an accepted repeated hexagon fact in A and both a repeated tetrahedron fact and an incorrect prism answer in B. The historical manifests preserve traces and reasons but omit raw completions and exact per-dispatch prompts. The implementation and saved review establish these differences, but cannot recover the wording of every historical rejection. The new synthetic manifests include prompt, response schema, returned text, accepted questions and screening outcomes.

## Matched geometry cohort

All five arms used easy English elementary geometry, original units, the same seed bank, two slots per pack, two attempts per pack and a 45-second deadline. Each arm started with empty isolated history and reused only its own history for the repeat. Cold order was A, M, R, F, T. Repeat order was reversed. The registry verified a zero-price Nvidia endpoint for Nemotron 3.5 Super VL and requests pinned that route. This was an engine pilot below the public pack size. Fourteen of twenty reserved requests were used. Every request reported tokens and zero cost. [Geometry prompts, responses and traces](2026-12-15-components.json)

| Arm | Cold / repeat accepted | Complete | Accepted / screened | Accepted / call | Reviewed unique / call | Duplicate rejections / screened | Input / output tokens | Mean HTTP / pack seconds |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A · eight seeds | 2 / 2 | 2/2 | 4/5 | 4/3 = 1.33 | 4/3 = 1.33 | 1/5 | 2,402 / 453 | 1.92 / 2.97 |
| M · A plus fact memory | 2 / 1 | 1/2 | 3/5 | 3/3 = 1.00 | 2/3 = 0.67 | 0/5 | 2,507 / 595 | 2.35 / 3.54 |
| R · omit fixed locale and difficulty | 2 / 2 | 2/2 | 4/5 | 4/3 = 1.33 | 3/3 = 1.00 | 1/5 | 2,395 / 391 | 1.89 / 2.85 |
| F · four seeds | 2 / 2 | 2/2 | 4/4 | 4/2 = 2.00 | 3/2 = 1.50 | 0/4 | 1,434 / 394 | 3.92 / 3.93 |
| T · two seeds | 1 / 2 | 1/2 | 3/6 | 3/3 = 1.00 | 2/3 = 0.67 | 0/6 | 2,042 / 608 | 2.18 / 3.28 |

The separate, unblinded review covered all 18 geometry accepts. It checked the answer and explanation against elementary geometry, looked for the same subject and property in the seed bank, worked examples and prior accepts within the arm, and assessed topic, wording and easy difficulty. Each manifest annotation records distinctness and observed defects. An off-topic answer can be distinct. No paid judge was used.

- **A** returned correct, easy, on-topic questions. Its repeat asked for the interior-angle counts of two different polygons. These are distinct facts with limited structural variety. Screening caught a rephrased seed question about the triangle angle sum.
- **M** received the two cold fact labels on its repeat. The cold triangle angle sum had already appeared in the seed bank. The repeat twice returned the correct pentagon angle sum of 540 with unit `count`; both failed the unit check. The sole repeat accept concerned boiling water. Its label included “elementary geometry,” illustrating why label text cannot establish relevance. The sole distinct, on-topic accept across M was the dodecagon side count. There were no label-based rejections.
- **R** saved 62 output tokens across the same number of requests and accepts as A. Its four numeric answers were correct and easy, but two questions asked how many degrees make a full rotation. Earlier screening caught a triangle-sum duplicate and missed this paraphrase. Measurement remained explicit because independently checking a supplied measurement and inferring one locally are different validation conditions.
- **F** returned four correct numeric answers. The triangle angle sum duplicates a seed and its explanation omits the Euclidean qualification. Two side-count questions incorrectly invoke the International System of Units as the authority. F needed only two calls but had the longest mean request latency.
- **T** accepted a centimeter conversion that duplicates a seed and falls outside geometry. Its repeat delivered two clear, easy polygon/polyhedron counts. The rejected candidates included degrees labeled as a count, square centimeters encoded as a length, and an ounce conversion that failed unit screening. A lower automatic duplicate rate did not establish greater diversity.

## Second custom topic

The orchestral-instruments cohort used the same route and reserved eight calls for A and M, stopping after three on HTTP 429. A completed its cold pack in two calls, accepting two of three candidates with 1,620 input and 290 output tokens, $0 reported cost, mean HTTP latency 1.97 s and pack time 4.15 s. The clarinet transposition failed the unit check. Viola and cello string counts were correct, easy and relevant, but closely patterned. The viola question copied a worked example and was categorized as human body. Reviewed unique yield was 1/2 per call despite zero automatic duplicate rejections. M's first call returned no candidates or usage. Its cost is unknown. Neither repeat ran. This cohort supplies no matched estimate of memory's effect. [Music prompts, responses and traces](2026-12-15-music.json), [Philharmonia viola guide](https://philharmonia.co.uk/resources/instruments/viola/), [Philharmonia cello guide](https://philharmonia.co.uk/resources/instruments/cello/)

## Retention decision

Four seeds merit a full-size replication. Fixed metadata removal reduced output tokens in this sample but has yet to demonstrate quality parity. Two seeds and additive memory both lost completion in geometry. The repeat memory prompt proves history reached the model, while the repeated unit error shows that history alone could not repair that batch. The benefit of full current-pack text versus labels, the two worked examples, measurement reconstruction, and the rewritten instructions remain unresolved. The worked examples plausibly help with formatting and can also induce copying, as observed in music.

Keep all treatments opt-in, including canonical fact normalization and adaptive retries. Before changing the default, repeat A versus M on supported pack sizes and multiple topics across quota windows. Hold examples, wire fields and instructions fixed in a separate comparison of full current-pack text against labels. Rotate arm order and compare reviewed unique on-topic yield alongside completion and reported usage. A single model, one completed topic cohort and one repeat per arm cannot establish a reliable ranking.

Reproduce the geometry fixture with `node --env-file=.env --import ./tests/register.mjs scripts/lab-efficiency-pilot.mjs <new-file> A M R F T`. Set `LAB_BENCHMARK_TOPIC` to change the synthetic topic. Run `node scripts/lab-generation-benchmark.mjs <manifest>` for per-arm metrics. Reviewed unique yield is available after all accepted questions in an arm receive distinctness annotations.
