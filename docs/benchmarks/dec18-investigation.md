# Original seed comparison and next experiment

All 24 packs finished. The 28 additional dispatches consumed 23,909 input and 8,064 output tokens and yielded 12 approvals. Across 12 matched cold/repeat pairs, eight seeds achieved 53/66 versus 55/73 approvals/dispatch. Eight filled 10/12 packs versus 8/12. Neither arm filled any pack with ten approved questions. Reported tokens per approval were 1,358 versus 1,392. Three historical quota refusals lack usage. Eight won six pairs, tied one and lost five. The equal-weight mean paired difference was +0.009 versus +0.050 pooling dispatches. A percentile bootstrap resampling six whole topic-language cohorts with replacement (10,000 draws, seed 18) gives approximately −0.019 to +0.126 for the pooled difference. Six cohorts give weak coverage. Removing the disputed equilateral-angle approval puts eight at 52/66, 0.788 per dispatch and 1,384 known tokens per approval. Keep eight provisionally.

The request ledger includes reasons for every zero. Of 60 successful zero-approval calls, 21 lost every candidate at screening. Across the 60, 65/135 candidates failed screening and the other 70 failed blinded review. Nine candidate texts on these calls exactly repeated a previously rejected question in the same pack, ignoring case. Paraphrases and cross-pack recurrence could increase that figure. Counts by failure overlap. No successful response was malformed, incomplete or cut off. The largest concentration was strings (31 zero successes across 46 dispatches). Review flags depend on reviewer judgment, including how strictly to interpret standard sizes, approximate dates and topical scope.

The original 2.32 candidates per dispatch was 257/111. The final 334/139 is 2.40. The runner asks for two by default, four immediately after any screening rejection, always capped at remaining slots. Every successful response returned exactly its requested count and all returned rows reached screening. The three refusals account for the eight missing candidates. The limit scales as max(1000,600 × count). The runner uses one request per advance with a seven-attempt budget and no within-attempt recovery. Screening ends generation at ten. Later attempts consumed 96,956 input tokens, including both repeated instructions and changing history. That is retry input volume, not a measured saving from caching.

After a successful reviewed zero, 51 subsequent dispatches yielded 34 approvals. After two or more consecutive successful zeros, 19 yielded seven. This is an offline diagnosis only. The runtime sees screening counts and reasons, prompt history, remaining slots and response status. It cannot see blinded outcomes. Attempt yield peaks at attempt three and rebounds at six. Late requests select harder packs with fewer slots, so a monotonic decline or causal effect of retrying is unsupported.

## Next controlled experiment, prepared offline

1. **Larger initial batch.** Compare an initial request for four against two. Four-candidate calls delivered 43 passes in 37 dispatches, but all followed screening rejection. A first-attempt comparison removes that selection effect. Under constant 234/334 screening acceptance and 108/334 reviewed yield, two extra initial candidates would add 1.40 screened and 0.65 approved per successful first call before displacement. These are gross projections. Later candidates displaced, correlated duplicates and first-attempt quality can erase gains.
2. **Adaptive sizing.** A subsequent experiment could request ceil(remaining / observed screening acceptance), capped at four, using pooled historical acceptance until a pack has observations. This allows limited overgeneration near completion. Record excess screened candidates separately and count approvals only for retained slots. The current data contain no such overfill treatment.
3. **Compact cross-batch fact memory.** Repeated rejected text and semantic review failures justify a separate trial. Measure both history cost and false suppression of different facts.
4. **Retry-specific instructions.** Use observable screening reasons, particularly duplicates or unit failures. The ongoing reminder trial tests one such instruction. Human-only factual and relevance failures cannot trigger a live intervention.
5. **Measurement accuracy.** Keep the existing bilingual offline protocol. Frequent overlap with other failures bounds the benefit of isolated corrections.
6. **Prompt compression.** Repeated input is expensive, but lost constraints may induce paid-in-tokens retries. Test only after freezing generation strategy.

For the initial-batch trial, freeze seed and reminder choices after the reminder review. Use a new opt-in manifest and independent arm histories for the same 24 counterbalanced packs. Change only requested count on attempt one and allow the existing output-limit formula to scale with it. Preserve pinned route, deadlines, ten slots, seven attempts, later rejection rules and blinded review. Report paired unique approvals per dispatch and known tokens per approval, both completion rates, latency, truncation, repeat rates, quality categories and unused candidates. Cluster uncertainty by topic-language cohort. Treat faster technical completion with fewer approved questions per pack as a trade-off. No live dispatch is authorized for this trial.

At the earlier 111-dispatch checkpoint, requested sizes one/two/three/four occurred 15/65/4/27 times (265 requested in total). The three refusals explain the entire gap from 265 requested to 257 returned.

## Reproduction

Run from the repository root. The seed runner skips finished packs. The reminder runner checks the saved cooldown and original review. Generate the worksheet to a separate file so existing annotations survive resumption.

```sh
node scripts/lab-seed-review.mjs docs/benchmarks/seed-validation.json docs/benchmarks/seed-validation-review.json
python3 scripts/lab-request-audit.py docs/benchmarks/seed-validation.json
node --env-file=.env --import ./tests/register.mjs scripts/lab-seed-validation.mjs --reminders
node scripts/lab-seed-review.mjs docs/benchmarks/reminder-validation.json > /tmp/reminder-worksheet.json
node scripts/lab-seed-review.mjs docs/benchmarks/reminder-validation.json docs/benchmarks/reminder-validation-review.json
node --import ./tests/register.mjs --test scripts/lab*.test.mjs db/lab-efficiency.test.mjs src/server/lab-recovery.test.mjs src/server/lab-topic-memory.test.mjs
```

### Matched original approvals / dispatches

| Cohort | Cold eight | Cold four | Repeat eight | Repeat four |
|---|---:|---:|---:|---:|
| Geometry EN |6/6|9/5|6/5|5/7|
| Geometry PT |9/6|8/5|8/5|8/6|
| History EN |4/5|4/7|3/7|3/6|
| History PT |2/4|5/7|5/6|4/6|
| Strings EN |3/5|3/5|2/5|1/7|
| Strings PT |3/5|5/5|2/7|0/7|

## Reminder checkpoint

Stopped at the first daily 429, remaining zero, reset December 19 00:00 UTC. Five packs finished; Portuguese history cold control has seven screened questions and two attempts left. Eighteen packs are unstarted. All 57 screened questions have offline assessments. Across 31 dispatches the 30 successes reported 25,335 input and 8,916 output tokens, USD 0. The refusal omitted usage.

| Matched English geometry | Control | Reminder |
|---|---:|---:|
| Cold approvals / dispatch |7/5|7/5|
| Repeat approvals / dispatch |6/6|7/5|
| Known tokens per approval |973|789|
| Technical / quality-complete packs |2 / 0|2 / 0|
| Automated duplicate rejects / candidates |4/31|1/27|
| Successful zero-approval calls |3|2|
| Mean dispatch latency, ms |4052|4352|

Both pairs share one topic and the repeat inherits the cold history. One tie and one favorable pair provide insufficient independent variation for a general effect estimate. Only one of 15 treatment requests activated the reminder. It added 64 UTF-8 bytes. Exact incremental billed tokens are unavailable because usage covers the entire request.

Across all started packs control/treatment had 16/19 approvals in 16/15 calls, 1/2 reviewed semantic duplicates, 8/5 automated duplicate rejects, and 5/4 successful zero calls consuming 5,923/4,102 tokens. Overlapping review failures for correctness, distinctness, relevance, clarity and measurement were respectively 2/1/2/6/8 for control and 4/2/2/4/6 for treatment. No pack reached ten passes. Nine zero successes produced 22 candidates, six screened, none approved; five calls lost every candidate at screening. No exact previous rejection recurred on these nine calls. Request-level outcomes, batch sizes, attempt numbers, prior outcomes and reported usage are in the companion ledgers and efficiency tables.

Overall 170 dispatches reported 138,922 input and 43,889 output tokens, USD 0, with four refusals missing usage. This resumption used 49,244 input and 16,980 output tokens, USD 0. Provider daily accounting cannot be reconstructed from the reported 50-request limit and local successful dispatch count.
