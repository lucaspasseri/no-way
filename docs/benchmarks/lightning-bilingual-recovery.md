# Lightning bilingual recovery · 21 December 2026

Partial checkpoint following [the previous funnel](lightning-funnel.md). No production enablement or deployment. The prior English pack completed in six calls. English compatibility passed offline in this pass. No new English generation.

## Failure and correction

An invalid provider batch previously followed the non-retryable content_failure branch. The API responded with 502, which exited the browser loop. The earlier test harness then explicitly kept partial packs. The affected packs still had attempts left before that choice. The previous diagnostic override of one attempt per advance would also prevent retry.

The prompt-only Lab adapter now explicitly requires exact English metadata IDs for Portuguese. Invalid IDs still fail. Private traces record only bounded failure labels and remaining pack calls, batch calls and milliseconds at failure. HTTP status, provider error, output limit, deadline, recovery steps and application result remain separate. Possible truncation from a JSON parser is a heuristic. No raw model text is added. Completed HTTP 200 responses rejected by this adapter can retry the outstanding batch through existing verified free routing. Other failures retain their existing policy. A batch with accepted candidates is never replayed by this logic.

## Browser evidence

Seeded disposable PostgreSQL, normal Lab UI, ten questions, mixed difficulty, custom topic “História mundial: anos de grandes acontecimentos históricos”, pt-BR. Both runs used NVIDIA Lightning. All ten requests returned HTTP 200 and reported USD 0. No deadline, quota or provider error occurred.

| Stage | Dispatches | Input / output tokens | Result |
|---|---:|---:|---|
| Diagnosis, one attempt per advance | 3 | 1,258 / 436 | Two valid batches, then category schema failure. Four accepted. Four pack calls and 20,388 ms left, no batch calls left. |
| Verification, project defaults | 7 | 3,033 / 1,245 | Three valid batches. Eight screened, four duplicate rejections, four accepted. Partial pack at attempt cap. |

Verification attempts 1–3 returned invalid JSON, wrong structure, then two accepted. Attempt 4 added one after a duplicate. Attempts 5–7 returned invalid JSON, missing explanation, then one accepted out of four. The last two failures left 18,467 and 12,411 ms respectively. Existing accepted questions survived both retries. The final application stop-reason field was added after this run and tested offline. No evidence that a Portuguese translation caused the category mismatch. JSON and structural failures are general contract risks. Prior English probes also had contract failures. The experiment does not establish a language-specific failure rate.

The four saved questions covered different facts. The dates for da Gama reaching India (1498), the Berlin Wall falling (1989) and the [first iPhone](https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone.html) (2007) look correct. The sports question used “vitórias” ambiguously for [five men's World Cup titles](https://www.fifa.com/en/tournaments/mens/worldcup/articles/teams-most-wins-titles-trophies), and drifted from historical years. Answers remain unverified. Direct play, lock, guess 3000 and successful challenge revealing 1498 passed.

## Reproduction and rollback

With a local seeded Lab database and existing server credentials, leave AI_RECOVERY_MAX_ATTEMPTS unset for the built-in maximum of three per advance. The seven-call pack limit and 22-second advance deadline are unchanged. No additional inference allowance remains for this task.

```sh
LAB_FREE_COMPATIBILITY=true OPENROUTER_MODEL=nvidia/nemotron-3.5-lightning:free npm run dev -- -H 127.0.0.1
```

Unset LAB_FREE_COMPATIBILITY and restart to disable. The rollback patch is relative to the preceding dirty working tree. Reverse only this pass with git apply -R after checking applicability. 284 automated tests, 11 isolated database tests, lint and production build passed. The main remaining blocker is response contract compliance. Four failed responses left only eight screenable candidates even before duplicate rejection.
