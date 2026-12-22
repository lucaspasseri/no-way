# Lab recovery checkpoint · 21 December 2026

Partial development recovery only. No release or database changes required. Keep the existing server-only OpenRouter key and use a local database with the existing Lab schema and curated seeds. To reproduce the bounded development setup run

```sh
LAB_FREE_COMPATIBILITY=true OPENROUTER_MODEL=nvidia/nemotron-3.5-lightning:free AI_RECOVERY_MAX_ATTEMPTS=1 npm run dev -- -H 127.0.0.1
```

Open /question-lab?configure=1, choose ten questions and My own topic. Test English with World history and famous inventions or Brazilian Portuguese with História do Brasil. Normal generation spends multiple dispatches. This investigation's allowance is exhausted. Unset these overrides and restart to restore strict discovery and default recovery. Production ignores the compatibility switch. Earlier benchmark files and experimental strategies remain separate.

Strict discovery found no eligible endpoints. Both Google models returned 429. Lightning echoed a schema in 894 tokens on one diagnostic request. This is consistent with the earlier truncation but doesn't establish what was in that incomplete response. A localized object template for normal prompt-only Lab batches avoids sending the schema as output instructions. The full schema is still checked on the server. No increase to output limits, no change to seed count, batch policy, pricing or validation. The development option limits non-strict eligibility to Lightning after the English run switched to a rate-limited alternative. No confirmed daily quota exhaustion.

## Observations across revisions

20 dispatches including nine probes. 17 HTTP 200 responses reported 12,126 input and 4,687 output tokens and USD 0 total, 2.33–12.40 seconds per provider request. Three 429s took 0.48–1.30 seconds with usage and cost unreported. Probes yielded three accepted questions in total. No duplicate rejection in screened batches. A Hundred Years' War duration question recurred across independent runs.

The seeded disposable browser runs accepted 3/4 screened English candidates before a 429 and 3/13 Portuguese candidates before an invalid batch. Ten missing-unit rejections and one disclosed answer overall in the UI. The localized year template was introduced during the Portuguese run. A subsequent Portuguese request failed parsing or schema validation. No complete pack. Browser playback was verified separately with an unchanged copy of the Portuguese partial pack in a fresh temporary session. Lock, guess 2000, challenge and reveal 1933 succeeded. This verifies mechanics only.

Quality is unsuitable for unattended use. The model gave 118 years between [Magna Carta](https://www.parliament.uk/magnacarta/) and [Agincourt](https://royalarmouries.org/objects-and-stories/stories/the-hundred-years-war-1337-1453), whose calendar years differ by 200. The 116-year span for the Hundred Years' War matches 1337–1453. The Portuguese duration 1985 minus 1964 was correct but trivial from the wording. Preserve unit failures, topic drift and factual accuracy as backlog issues.

282 automated tests and 11 temporary PostgreSQL Lab tests passed, including malformed responses, unavailable routes, cooldowns and partial recovery. ESLint, production build and diff whitespace check passed. No long-term reliability conclusion. Recheck strict availability before authorizing further inference.
