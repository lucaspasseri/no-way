# Verified Solar System packs · 22 December 2026

**Recommendation A. Use deterministic templates for a bounded verified mode.** Keep open-ended Lab generation available for custom topics. The cost of this approach is editorial coverage and repetition. The AI experiment showed how to protect the scoring key but gave no evidence of a benefit from live inference.

## Reproduce offline

From the repository root, print both ten-question packs, including their private scoring keys for review.

```sh
node --import ./tests/register.mjs --input-type=module -e "
  import { solarPack } from './scripts/verified/solar.mjs';
  for (const locale of ['en', 'pt-BR'])
    console.table(solarPack(locale), ['id', 'question', 'answer', 'unit']);
"
node --import ./tests/register.mjs --test scripts/solar.test.mjs scripts/formulate-solar.test.mjs
```

The module lives outside the app. No UI entry point, writes, promotion, provider defaults or new runtime dependencies. Use publicQuestion for cards. Never serialize the private pack to players. IDs refer to the seed within this experiment, not database row IDs.

## Evidence and scoring

I checked each pinned answer directly against the linked NASA Science page on 2026-12-22, independently of the seed review. This checks agreement with the named source, not independent observations from multiple agencies. The seed supplies difficulty, source, explanations and alternate wording. The manifest pins IDs and values. The numbers below use NASA's displayed precision. Retain published whole kilometers unless a coarser rounding rule appears. Day durations use whole Earth days, hour durations one decimal and calendar years exact. Stable properties and completed events have null reference dates in screening. The check date is not a measurement epoch.

| Source | Seed ID and verified quantity |
|---|---|
| [Mercury](https://science.nasa.gov/mercury/facts/) | 11 radius 2,440 km · 12 solar orbit 88 days |
| [Venus](https://science.nasa.gov/venus/venus-facts/) | 13 equatorial diameter 12,104 km · 202 axial rotation 243 days |
| [Mars](https://science.nasa.gov/mars/facts/) | 16 solar orbit 687 days · 201 axial rotation 24.6 hours |
| [Jupiter](https://science.nasa.gov/jupiter/jupiter-facts/) | 18 radius 69,911 km · 19 axial rotation 9.9 hours |
| [Saturn](https://science.nasa.gov/saturn/facts/) | 20 equatorial diameter 120,500 km (nearest hundred) · 21 solar orbit 10,756 days |
| [Uranus](https://science.nasa.gov/uranus/facts/) | 22 equatorial diameter 51,118 km · 23 Herschel discovery 1781 |
| [Neptune](https://science.nasa.gov/neptune/neptune-facts/) | 24 equatorial diameter 49,528 km · 25 Voyager 2 flyby 1989 |
| [Moon](https://science.nasa.gov/moon/facts/) | 26 radius 1,740 km (nearest ten) |

## What was measured

* All 15 starting offsets in each language produced ten distinct screened questions. These are rotations of 15 facts, not 300 independent observations. Each default pack covers eight bodies, six properties and four unit labels. Any two packs must overlap by at least five facts. Three Portuguese variants address similarity rejections without weakening screening.
* Existing Lab candidate and localization checks ran against earlier questions within each pack. Existing gameplay validation ran on the private result. The prototype deliberately reuses seed facts, so it cannot count as fresh generation against the global seed bank.
* In temporary Chromium runs the existing Game component displayed both packs with English controls. Each of 20 rounds accepted a guess, challenged it, revealed the expected number and progressed to completion. Playwright intercepted the Lab endpoint and used resolveChallenge. No persistent pack was created. Regression tests also checked equality, hidden fields and exhaustion. The temporary page was removed. Lab's AI warning is unsuitable for a verified release.
* The real OpenRouter adapter and SDK processed two synthetic HTTP successes, one per locale. The tests deliberately supplied known alternate sentences. A further 17 malformed or incompatible payloads were rejected, including changes to subject, property, scope, date, unit, rounding, negation, language, order and protected fields. No live model, latency, acceptance rate, reader preference or learning effect was measured.
* The [earlier offline replay](quality-replay.md) retained 143 rubric passes among 264 screened historical candidates. That rubric includes more than numerical accuracy. Sampling and review differ, so this is context only and cannot establish a comparative accuracy gain.
* Verification passed with 302 main tests, 28 isolated PostgreSQL suite tests, two database checks on a disposable seeded cluster, development and production streaming checks (two applicable tests each), lint and production build.

## Architectural assessment

| Dimension | Open-ended Lab | Verified templates | Grounded wording |
|---|---|---|---|
| Numerical reliability | Model supplies values and proposed evidence | Pinned value, vulnerable to source or editorial error | Same value, conditional on correct wording |
| Clarity | Variable definitions and scope | Explicit units, repeated NASA attribution | Only reviewed sentences accepted |
| Variety | Wide potential topic and phrasing range | Six properties, recurring sentence patterns | At most two accepted forms per slot |
| Semantic duplication | Screening and recent fact memory are approximate | Stable ID and subject/property checks per pack | Same checks plus fixed slot binding |
| Bilingual support | Prompt and locale screening | Parallel reviewed text, shared scoring | Separate language-specific allowlists |
| Difficulty | Flexible targeting with uneven calibration | Seed labels, default mix 1 easy, 7 medium, 2 hard | Can change reading level within approved copy |
| Runtime | Provider, retries, screening, storage | Local selection and screening | Adds provider request and whole-pack rejection |
| Maintenance | Prompts, diagnostics, recovery, review | Source checks, translations and templates | Same editorial work plus approved variants and inference |
| Inference | Required for fresh generations | None | Would require inference for live wording |
| Custom topics | Broad coverage | Only indexed topics | Still needs verified coverage |
| Gameplay | Established Lab flow | Compatible cards and scoring, needs mode integration | Same after acceptance |

The formulation request supplies ordered facts without IDs. Strict JSON admits only ten strings. The server compares each full sentence to the template or reviewed alternative at that position before ordinary screening. This rejects additions such as a new epoch even when all important nouns remain. It also rejects harmless punctuation or valid novel language. No general semantic equivalence detector was established. Dated facts would require explicit date-bearing reviewed templates and tests. Keep source, translation and alternative edits under joint review.

AI could help editors draft age-specific wording, idiomatic Portuguese or less repetitive introductions across a much larger catalog. Those benefits would need blind reader evaluation and a measured reduction in review time. The current guard would discard novel prose at runtime. Reviewed variants can be served directly.

## Release estimate

Allow **2–4 person-weeks** for a narrow first release assuming one engineer with bilingual editorial help and existing gameplay infrastructure. Budget 3–5 working days for opt-in selection, server-side pack identity and challenge lookup, accurate labels and disclosure. Allow 5–10 days to expand and review roughly 60–100 stable facts across a few topics, check translations and tune repetition and difficulty. Reserve 2–5 days for mobile and bilingual playthroughs, failure cases and regression coverage. These are planning estimates, not measured throughput. Arbitrary verified custom topics and ongoing source maintenance fall outside that estimate.
