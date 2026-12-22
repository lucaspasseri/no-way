# Where generation tokens went

Offline audit · December 16, 2026 · Interim snapshot

**Keep eight public seeds.** Four saved 451 tokens over the same number of successful calls within each pair. Five additional calls then spent 5,467 tokens for zero reviewed passes. The best next test is whether targeted reminders about recently repeated facts can prevent those retries. Finish the existing comparison under its original protocol first.

## Evidence and limits

I aligned candidates in response order to each pack's accepted question sequence in the [manifest](seed-validation.json), checked the unmatched count against every batch, and joined the [blinded assessments](seed-validation-review.json) by the [worksheet ID calculation](../../scripts/lab-seed-review.mjs). Counts below describe the first 55 dispatches. Two account quota refusals have no usage. All 53 successful responses reported zero cost. No live calls were made for this audit.

The eight finished packs in the first four pairs cover English geometry and Portuguese history, each cold and repeat. The English history cold pair is interrupted. Its eight successes add 21 candidates, 15 screened accepts, five reviewed passes, 6,551 input and 2,164 output tokens. They enter the overall failure inventory only. Language and topic are confounded, and multiple calls in a pack depend on earlier answers. These observations cannot isolate a causal seed-count effect.

## What screening removed

Across the snapshot, 134 candidates yielded 41 automated rejections, 93 accepted questions and 47 passes on all five review checks. Each automated rejection has one recorded reason. The reason totals come from batch counters. The examples below interpret the raw candidates, including batches with multiple reasons.

| Recorded reason | Eight matched | Four matched | Interrupted pair | Total | Underlying issue |
|---|---:|---:|---:|---:|---|
| Duplicate question | 5 | 16 | 3 | 24 | Reused public facts, earlier pack questions, and loops within the same pack. High word overlap can also merge different editions. |
| Missing unit | 5 | 4 | 1 | 10 | Five angle sums labeled count, one missing degree wording, two Portuguese contagem labels, one population in thousands with count and one year/years mismatch. |
| Invalid measurement | 0 | 3 | 1 | 4 | Two areas encoded as length, 155 vs 155,000 meters, and yards encoded as miles. |
| Answer disclosed | 0 | 2 | 0 | 2 | A 50-star flag gives away 50. A radius of 3 was also flagged in a question using π = 3.14. |
| Reference date required | 0 | 0 | 1 | 1 | A 2010 census question supplied the year but lacked the required full date in both fields. |

The radius calculation is 18.84 / (2 × 3.14) = 3. The [answer check](../../src/server/lab-generation.mjs) can match the integer part of a decimal. Likewise, the 1959 US flag with 49 stars was rejected after a 1960 version with 50. Treat these as potential over-rejections in regression fixtures. The rejected set lacks independent blind labels, so neither precision nor recall can be estimated from these counts.

## What screening passed

| Matched packs | Received | Screened in | Passed review | Factual failures | Distinctness | Relevance | Clarity | Measurement |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Eight cold | 27 | 20 | 8 | 5 | 3 | 5 | 3 | 8 |
| Eight repeat | 23 | 20 | 11 | 2 | 8 | 0 | 2 | 1 |
| Four cold | 28 | 19 | 14 | 0 | 3 | 1 | 2 | 0 |
| Four repeat | 35 | 19 | 9 | 6 | 2 | 0 | 2 | 4 |

Failures overlap. Eight retained 80% of candidates but only 47.5% of those passed review. Four retained 60.3% and 60.5% of those passed. Full ten-question packs before review were 4/4 and 2/4 respectively. Both strategies produced about 0.37 reviewed passes per candidate. A screen-only change can raise the pass fraction while increasing requests to fill a pack.

The [unit rule](../../db/question-validation.mjs) allows count after “How many”, even in “How many degrees”. This explains how three eight-seed cold answers with correct angle values failed only measurement review. Duration arithmetic is a separate issue. One answer gives nine years for 1756–1763. Another counts six days as a full week. Exact numeric fields cannot verify the explanation. Custom topic screening also admitted a marathon distance into history, reproducing a worked example.

### Repetition by source

Manual classification of the 16 matched distinctness failures using the earlier questions and reviewer notes gives five public/example overlaps, five within-pack repetitions and six returns to a cold-pack fact. The six returns are four eight-seed geometry facts, one four-seed geometry fact and the eight-seed Hundred Years' War duration. In geometry, regular versus convex hexagon diagonal counts describe the same calculation. Interior and exterior angles of a square are different properties despite both equaling 90°. Preserve the property and qualifiers when matching.

**Review discrepancy.** The eight-seed geometry cold pack asks for the equilateral triangle interior angle twice (positions 3 and 8). The later wording passed all five checks despite the earlier count-unit error on the same fact. The existing annotations and all primary metrics above retain that decision. Counting the later question as a duplicate would reduce eight to 18 passes and raise its tokens per pass to 1,220, reversing the narrow token ranking. Independently adjudicate this pair before interpreting the final comparison.

The eight-seed geometry repeat passed automated screening 10/10 with four prior facts still present. In contrast, four-seed geometry ended with two identical tetrahedron face questions rejected in succession. Four-seed Portuguese history repeatedly returned the 1960 flag and Tordesillas signing year even when their full text was in the prompt. The final Tordesillas paraphrase passed the [word-overlap check](../../db/question-validation.mjs) and failed distinctness. The two problems need different tests. A prior-pack reminder can cover absent facts. Repetition despite visible history calls for a targeted retry instruction.

## Token accounting

Reported usage for matched HTTP 200 responses only. A follow-up means the preceding batch had at least one rejection. It can also be normal pack filling. These rows are overlapping views of the totals.

| Scope | Eight calls | Input | Output | Four calls | Input | Output |
|---|---:|---:|---:|---:|---:|---:|
| All | 20 | 17,006 | 4,956 | 25 | 20,417 | 6,561 |
| Cold | 9 | 7,495 | 2,559 | 12 | 9,759 | 2,883 |
| Repeat | 11 | 9,511 | 2,397 | 13 | 10,658 | 3,678 |
| After rejection | 8 | 6,985 | 2,497 | 15 | 12,827 | 4,474 |
| Zero screened accepts | 1 | 838 | 233 | 7 | 5,881 | 1,263 |
| Zero reviewed passes | 3 | 2,481 | 774 | 9 | 7,734 | 1,794 |

Four averaged 817 input tokens per call versus 850 for eight. Output averaged 262 versus 248. Output per candidate was much closer at 104 versus 99. The [runner](../../src/server/lab-generation.mjs) increases the target from two to up to four after rejection, capped by remaining slots. Four returned 43 candidates on follow-ups versus 26 for eight. No matched input cache hits were reported.

Pair successful calls by ordinal within each cohort and stage, keeping the first 5, 5, 4 and 6 per arm respectively. Four used 1,246 fewer input tokens and 795 more output tokens over those 20 calls. Its remaining five calls added 4,657 input and 810 output tokens. This reconciles the entire difference of 5,016 tokens (22.8%). Two extra calls came from geometry repeat and three from history cold. Seven of eight candidates were duplicate rejections and the last failed blinded distinctness. This is a retrospective decomposition. Stopping early based on hindsight would bias the comparison.

Eight used 1,156 tokens per pass and four used 1,173. Successful-call yield was 0.950 vs 0.920. Counting the earlier eight-seed quota refusal gives 0.905 vs 0.920 per dispatch. Keep both denominators visible. Active latency and the exact marginal tokens of any prompt fragment are unavailable.

## Prompt audit and proposed experiments

The [prompt builder](../../db/generate-questions.mjs) keeps both worked examples in both arms. Seeds are rotating exclusions. The stride is eight in both arms, so four skips half of each block. The first successful eight-seed geometry request listed astronomy questions. The previous quota refusal also advanced its rotation. Differences in which exclusions were visible complicate attribution.

Across 45 calls, the instruction prefix before public exclusions occupied 116,697 of 167,919 UTF-8 input bytes (69.5%). Public lines used 22,661 and current-question lines 17,672. These are string bytes excluding schema overhead. The prefix repeats exactness, estimates and single-answer requirements. “Replace duplicate topics entirely” conflicts with the fixed custom topic. A plural-unit instruction competes with singular year and literal count. The schema has no area dimension. The worked marathon can anchor an unrelated answer. Rejection counts omit the offending fact, and prior packs are local only.

### Ranked opportunities and hypotheses

1. **Target repeated facts on retries · low to moderate complexity.** For the next separate test, keep eight seeds and append one short line only after duplicate rejection. Derive up to three labels locally from the rejected synthetic candidates, newest first, deduplicated. Use the topic language, subject, property and essential qualifier. For example, “Evite estes fatos: bandeira EUA | estrelas | 1960; Tordesilhas | ano da assinatura. Mantenha o tema.” Drop the oldest whole label above 160 UTF-8 bytes. Omit uncertain labels. Retain labels only within that synthetic pack and never include answers, IDs or player text. Use no extra model call. The two observed loops consumed 5,467 tokens. Preventing one roughly 1,000-token call per four pairs would save about 2% of pooled usage before reminder overhead. Four accounted for all five extra calls, so benefit on eight remains uncertain.
2. **Clarify units and supported quantities · low complexity.** Test a short explicit distinction between object counts, degrees and calendar years. Exclude unsupported areas and require identical answer and measurement values. Fourteen of 41 rejects concern units or measurement. Four matched questions failed only measurement review. Correcting all four would raise passes from 42 to 46 at fixed output, an optimistic ceiling for those rows. Test decimal and edition near misses offline before changing checks.
3. **Carry compact cold-pack history · moderate complexity.** In a separate arm, use the same labels for prior screened facts within the same synthetic topic, locale and strategy. Prefer validated facts, omit unsupported claims, and label the property only. Keep at most six under 240 bytes, replacing the oldest first. Preserve distinct qualifiers such as triangle interior sum versus right-triangle acute sum. Six of 38 repeat accepts revisited cold facts. Five of those failed distinctness alone. Replacing all five with good alternatives could lift repeat passes from 20 to 25. A label can also prime repetition. Test against full-text and near-miss fixtures before live use.
4. **Compress fixed instructions · low complexity.** Consolidate the exactness rules and remove empty preference fields in an isolated variant. A 15% prefix reduction would remove about 17.5 KB across 45 prompts, roughly 10% of input text bytes. Measure real token deltas and review quality before claiming savings. Keep schema and examples fixed for that test.
5. **Check factual and topic consistency · moderate to high complexity.** Start offline with explicit year differences, invalid authority claims and unrelated worked-example copies. Thirteen matched factual failures and six relevance failures overlap other defects. Only two factual-only and one relevance-only failures could become passes by fixing just those individual checks. Additional screening alone can increase refill cost. Evaluate on fresh bilingual examples before adopting rules derived from these cases.

### Next controlled comparison

After completing the original 24 packs, run a separate paired eight-seed baseline versus the duplicate-triggered reminder in item 1, subject to fresh authorization. Use the same three topics, two languages, cold and repeat stages, balanced order, model, schema, budgets, screening and blind rubric. Preserve current full question history in both arms. Only the reminder changes. Record trigger frequency and added bytes locally. Include all assigned packs in the primary comparison, even those with no trigger.

Compare reviewed passes per dispatch and per successful call, reported tokens per pass, completion, duplicate rejections, blinded distinctness and factual failures. Report matched differences by topic, language and stage, separating quota interruptions. Require lower tokens per pass and higher yield without worse completion or quality across repeated cohorts before adoption. Sparse triggers or gains limited to one cohort warrant another window. The original eight-seed default remains the reference.
