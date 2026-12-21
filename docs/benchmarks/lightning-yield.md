# Lightning yield checkpoint, 21 December 2026

Recovery base e8e7225. Development only. Keep compatibility off by default. No production approval.

## Contract review

In generateCandidates the prompt route sends instancePrompt as input, without the full schema. The SDK guard still enforces verified free routing. The prompt requests exactly N distinct family-friendly questions in the selected language on different subjects, treats preferences and exclusions as data, permits an empty list for inappropriate topics, limits questions to explicit calendar years or object counts, forbids answer leakage and measurements, requests 20–150 character explanations and lists allowed English metadata IDs. It embeds eight rotating public questions followed by saved pack text and the preferences object. It shows a single placeholder object. Local validation allows a bounded partial list and keeps the original explanation schema (20–4000).

Current and selected mixed custom-topic response, illustrated with one item

```json
{"candidates":[{"question":"Em que ano começou a Revolução Francesa?","answer":1789,"category":"history","difficulty":"medium","explanation":"A tomada da Bastilha ocorreu em julho de 1789."}]}
```

Potential smaller response only when the caller fixes both history and medium

```json
{"candidates":[{"question":"Em que ano começou a Revolução Francesa?","answer":1789,"explanation":"A tomada da Bastilha ocorreu em julho de 1789."}]}
```

Question, numeric answer and explanation carry essential content. Category and difficulty require model judgments here. A custom topic does not fix a category. For fixed selections the IDs are redundant, but omitting them would remove an independent mismatch check. Retain both. The adapter now reads singleton schema constants as well as enums. Locale comes from preferences. Unit follows the explicit localized stem. Measurement is null for this restricted domain. Source URL and reference date are nullable and remain absent as evidence, represented by null. The wrapper enforces batch shape. No redundant per-item fields remain for this pack.

## Ranked decisions

1. Independent prompt item validation. Both wire and restored schema checks could discard every sibling. One missing explanation in the baseline and an earlier category failure establish exposure. Exact historical salvage is unknown. Low complexity, zero added prompt tokens, bounded risk from accepting previously hidden content. Implemented with strict envelope, item checks, restored schema and normal screening. All-invalid nonempty batches still enter recovery. Invalid siblings count toward the existing rejection policy. Synthetic two-item replay with one missing explanation yields one instead of zero. No broken JSON repair.
2. Duplicate prevention. Four prior losses give an optimistic ceiling of +4/7 per dispatch if each were replaced successfully. Attribution was unavailable. Existing exclusions already include prior accepted text. Additional reminders would cost tokens with uncertain benefit. More aggressive matching risks false positives and lower acceptance. No change.
3. Further compression. No expected field savings for this configuration. Fixed-only savings unmeasured. Changing the wire format adds compatibility risk. No change to mixed-topic prompts.

## One live pack

Normal questionLab.create and advance service loop, seeded disposable PostgreSQL, mixed pt-BR custom topic “História mundial: anos de grandes acontecimentos históricos”. Seven Lightning HTTP 200 responses, each reporting USD 0. Unchanged 2/4 policy capped by remaining slots, three attempts per advance and 22-second advance deadline. No probes.

| Call | Requested / returned | Input / output | Accepted | Loss |
|---|---|---|---|---|
|1|2 / 2|441 / 155|2|none|
|2|2 / 2|441 / 120|2|none|
|3|2 / 2|444 / 100|1|missing explanation|
|4|4 / 4|441 / 309|4|none|
|5|1 / 1|520 / 70|0|prior pack item|
|6|1 / 1|526 / 97|0|prior pack item|
|7|1 / 1|546 / 60|1|none|

| Metric | Bilingual verification | New |
|---|---:|---:|
| Fully valid responses | 3/7 | 6/7 |
| Responses with screenable candidates | 3/7 | 7/7 |
| Screenable candidates per call | 8/7 | 12/7 |
| Raw candidates per call | unknown | 13/7 |
| Whole batches lost / valid siblings lost | 4 / unknown | 0 / 0 |
| Duplicate rejects per screened | 4/8 | 2/12 |
| Accepted per call | 4/7 | 10/7 |
| Total tokens per accepted | 1069.5 | 427 |
| Completion | 4/10 | 10/10 |
| Reported USD | 0 | 0 |

In-memory comparison using the screening matcher identified both duplicates as earlier accepted items in this pack. Neither matched the localized seed bank. Both calls requested one item so neither was within-batch. No historical packs existed in this database. Other active packs are screened privately and their text is withheld. Eight public exclusions cover only a sample. Prior pack text was available and insufficient. No raw provider bodies retained.

Only one additional schema-valid sibling is directly attributable to recovery on these responses. It passed screening but was factually wrong. The other differences reflect different outputs and evolving batch sizes. No causal estimate of repeat completion.

## Manual quality review

Baseline had three plausible years and one ambiguous sports count outside scope. New pack had ten historical year questions, including a sports milestone. Eight answers look straightforward including two versions of the first Moon landing. The Roman division date 395 fits the [succession after Theodosius](https://penelope.uchicago.edu/encyclopaedia_romana/romanforum/aemiliacoin.html), but the question lacks that qualifier. The recovered Great Wall answer of zero is wrong and its explanation conflicts with [UNESCO's construction chronology](https://whc.unesco.org/en/list/438/). The Bastille explanation also vaguely refers to the start of a regime. At most eight distinct defensible answers, seven straightforward. This is a manual assessment, not certification. Retain Lightning as fallback only.
