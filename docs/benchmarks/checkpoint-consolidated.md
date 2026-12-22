# AI Question Lab checkpoint, December 19 UTC

Keep eight public seeds and the current batch policy provisionally. Finishing the reminder comparison is the next operational step. The initial two versus four trial is the highest-priority new experiment. Neither larger-batch quality nor a general reminder benefit has been established.

## Live boundary and evidence

After the scheduled reset, both runners independently reached catalog verification and stopped before dispatch. The public endpoint listing for nvidia/nemotron-3.5-super-vl:free showed tag nvidia, zero prompt and completion prices, and endpoint status −5. The registry requires status 0. Substituting a provider would break the match. This session added zero inference requests, tokens or cost. The seed and reminder checkpoints contain 170 dispatches, 166 successes, 138,922 reported input and 43,889 output tokens (182,811 total), and USD 0 reported. Four refusals omitted usage. These totals cover the two validation manifests.

All 24 seed packs and their assessments survive. The reminder manifest has five finished packs, one partial and 18 unstarted. All 57 retained questions already have assessments. Both initial-size arms have zero dispatches, zero approvals, zero reported consumption and undefined rates. Their independent schedule alternates order within cohorts and reverses it for repeats. Only the first requested count changes. Count-dependent schema and output allowance scale as before. The existing screening, eight seeds, examples, subsequent sizes, route, timeout and seven-attempt budget apply to both arms.

[Arm and category-language metrics](checkpoint-arm-metrics.csv) use all started packs. Rates are fractions. Reported-token ratios exclude missing usage from token sums. Zero-success counts exclude refusals, zero-all includes them. Technical completion means ten retained after screening, quality completion means ten approved. Distinctness failures use screened candidates as denominator and automated duplicate rejects use all returned candidates. These rates describe different stages. Request latency uses recorded dispatch through response-body read, nearest-rank p95. Seed latency was not instrumented. A missing category has zero observations.

| Arm | Approved / dispatches | Approved / 1k tokens | Approved / started pack | Technical completion | Quality completion |
|---|---:|---:|---:|---:|---:|
| Eight seeds |53/66|0.736|4.42|10/12|0/12|
| Four seeds |55/73|0.718|4.58|8/12|0/12|
| Reminder control |16/16|0.911|5.33|2/3|0/3|
| Reminder enabled |19/15|1.138|6.33|3/3|0/3|

Eight seeds gained 0.050 pooled approvals per dispatch and saved 34 known tokens per approval, with two fewer approvals overall. The six-cohort cluster bootstrap interval for the pooled yield difference was approximately −0.019 to +0.126. Only English geometry has complete reminder pairs. Cold tied at 7/5 versus 7/5. Repeat yielded 7/5 enabled versus 6/6 control. Together that is 1.40 versus 1.18 per dispatch and 789 versus 973 reported tokens per approval. Cold and repeat share history within arm. A between-cohort uncertainty interval is unavailable from one cohort.

## Reminder reach

One of 15 enabled dispatches carried a suffix (64 UTF-8 bytes). It was English repeat geometry attempt two. All four candidates screened, three passed review, and none drew a duplicate flag on that request. Across treatment, three predecessor batches had automatic duplicates. Both Portuguese history batches had two duplicates apiece and their follow-ups got no suffix. The rule requires an automated duplicate, a similarity match and a shared recognized bilingual fact label. The two later geometry attempts each passed a semantic repeat through screening. Those failures cannot activate this rule. The cold geometry pair never received treatment. These observations support limited reach, particularly where paraphrases pass the screen or labels are missing. They cannot identify which duplicates a suffix prevented, the incremental billed tokens, or how often a broader trigger would suppress a genuinely new question. Audit unlabelled duplicate pairs offline before widening the dictionary. No activation-only causal estimate is available.

## Where Strings loses approvals

Original seed trial, both arms pooled. A successful zero returned a usable batch and ended with no approved candidates.

| Category | Dispatches | Successful zeros / successes | Returned | Screened | Approved / screened |
|---|---:|---:|---:|---:|---:|
| Geometry |45|8/44 (18%)|108|79|59/79|
| History |48|21/47 (45%)|112|77|30/77|
| Strings |46|31/45 (69%)|114|78|19/78|

Strings supplied roughly a third of dispatches but over half the successful zeros. Screening rejected 36/114, including 23 duplicates, seven ambiguity flags, four invalid measurements, one missing unit and one disclosed answer. Review rejected another 59/78. Overlapping failed checks were ambiguity 38, correctness 27, measurement 24, distinctness 19 and relevance 18. Overall approved yield was 19/114 (17%). The 31 zeros used 34,746 reported tokens, 53% of the original trial's 65,503 successful-zero tokens.

| Strings subset | Dispatches | Successful zeros / successes | Returned | Screened | Approved |
|---|---:|---:|---:|---:|---:|
| English |22|14/21|50|39|9|
| Brazilian Portuguese |24|17/24|64|39|10|
| Cold |20|10/20|48|40|14|
| Repeat |26|21/25|66|38|5|

Both languages lost about three quarters of screened candidates. The cold/repeat gap is larger. Approval fell from 14/40 to 5/38 after screening, while automated acceptance fell from 40/48 to 38/66. Repeat histories contain the cold pack's questions. That narrows the supply of obvious distinct facts, although there is no independent estimate of its causal effect. All eight fourth attempts yielded zero, as did all six sixth/seventh attempts. Attempt three yielded eight approvals from 28 candidates. Stopping at a specific attempt would discard productive requests in other cohorts.

* The prompt's worked example asks how many strings a standard viola has. The outputs repeatedly ask the same property of the viola, cello, violin and bass. Portuguese repeats include the same violin count with a new tuning preamble. A question about a four-string bass sometimes discloses its own answer. Test a domain-neutral example and ask for a different **property** of an instrument after a duplicate.
* English candidates ask for a single standard cello vibrating length or the number of basses in a typical orchestra. Portuguese candidates ask for the body length of a 4/4 cello. The review found unspecified setup, dimensions or ensemble size. Test requiring a named specification and precision for measurements, or choosing a different exact fact when these are unavailable. Merely correcting unit spelling would leave these questions ambiguous.
* A cello C2 frequency lacks a reference pitch and rounding convention. An oboe tuning question also drifted into woodwinds. Portuguese output wandered into electric bass and viola da gamba. An English question switched to ISSN digits altogether. Test a short bilingual scope definition listing the modern bowed orchestral string section and qualifying historical or electric variants only when explicitly requested. The existing reviews accepted a concert harp in one case. Settle that boundary before rescoring or comparing changed prompts.
* Prompt anchoring and the category's limited supply of easy numerical properties are hypotheses. Both languages received the same underlying instructions and there was no randomized example or definition change. Test each edit separately with the original evidence frozen.

Repeated input on later original attempts totaled 96,956 tokens. That volume overlaps the successful-zero totals and includes necessary history. It is an opportunity to save dispatches, not an achievable caching estimate. Neither validation trial produced a quality-complete pack.

## Future batch protocol and offline estimates

First finish initial two versus four. For each subsequent trial, pair an independent baseline with one treatment across the same six topic-language cohorts and both cold and repeat scenarios. Reuse the schedule and separate arm histories. Freeze model, templates, examples, review rubric, eight seeds, seven attempts, 20-second deadline and screening. Fixed arms request min(remaining, 4) or min(remaining, 5) on every call. The proposed adaptive arm starts at four, then uses five if cumulative screened/returned in this pack is below 0.70 and four otherwise, capped by remaining slots. With no returned candidates retain four. Only observable counts enter that decision. Freeze the threshold before inference.

Illustrative simulation, 12,000 packs per policy, Python random seed 18, equally weighting the 12 original eight-seed packs. For each simulated pack, independently resample candidate outcomes with replacement from its corresponding historical successful calls (screen rejection, screened-only, approved). Stop at ten screened or seven calls. Historical approvals score the simulation only. The simulated baseline uses the actual two/four rejection rule.

| Simulated policy | Dispatches / pack | Candidates / pack | Approvals / pack | Technical completion |
|---|---:|---:|---:|---:|
| Baseline |5.462|13.437|4.396|91.9%|
| Fixed four |4.170|13.519|4.416|95.6%|
| Fixed five |3.534|13.562|4.432|97.3%|
| Adaptive |4.026|13.562|4.424|96.6%|

Projected dispatch savings versus simulated baseline are 24%, 35% and 26%. This assumes quality and acceptance are invariant to batch size, position, history and candidate correlation. It omits refusals, tail latency and truncation. Even simulated baseline completion exceeds observed 83%. It cannot answer whether larger batches compromise quality. Actual historical four-candidate calls followed rejection, so their yield is confounded. Prioritize initial four before testing fixed four. Compare candidate position, duplicate frequency, malformed or partial batches, quality approvals per pack and both completion measures alongside dispatch and token yield. Report paired differences and bootstrap whole cohorts, preserving both scenarios. Favor a default change only with replicated efficiency gains and comparable quality and reliability.

## Resume from repository root

Use one runner at a time. Exit 75 means stop all live trials until the saved quota reset. A catalog failure requires the pinned route to regain eligibility. Finish and assess the reminder run before the independent batch trial. Each invocation skips finished packs. The manifest paths below are part of review IDs.

```sh
node --env-file=.env --import ./tests/register.mjs scripts/lab-seed-validation.mjs --reminders
node scripts/lab-seed-review.mjs docs/benchmarks/reminder-validation.json > /tmp/reminder-blind.json
```

Select only unreviewed IDs for blind annotation, preserving the original notes. With jq, run the following, then fill the five Boolean checks and notes in the new worksheet without consulting the manifest or arm metrics.

```sh
jq --slurpfile prior docs/benchmarks/reminder-validation-review.json '($prior[0] | map(.id)) as $ids | map(select(.id as $id | $ids | index($id) == null))' /tmp/reminder-blind.json > /tmp/reminder-new.json
jq -s 'add' docs/benchmarks/reminder-validation-review.json /tmp/reminder-new.json > /tmp/reminder-merged.json
node scripts/lab-seed-review.mjs docs/benchmarks/reminder-validation.json /tmp/reminder-merged.json && cp /tmp/reminder-merged.json docs/benchmarks/reminder-validation-review.json
node --env-file=.env --import ./tests/register.mjs scripts/lab-seed-validation.mjs --initial-batch
node scripts/lab-seed-review.mjs docs/benchmarks/initial-batch.json > /tmp/initial-batch-blind.json
```

After completing the blinded batch worksheet, validate and save it.

```sh
node scripts/lab-seed-review.mjs docs/benchmarks/initial-batch.json /tmp/initial-batch-blind.json && cp /tmp/initial-batch-blind.json docs/benchmarks/initial-batch-review.json
node --import ./tests/register.mjs --test scripts/lab*.test.mjs db/lab-efficiency.test.mjs src/server/lab-recovery.test.mjs src/server/lab-topic-memory.test.mjs
```
