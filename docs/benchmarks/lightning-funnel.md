# Lightning recovery funnel

Reconstructed before new inference from the previous turn's outputs and [checkpoint](lightning-recovery.md). The disposable database and unlogged bodies are unavailable. Requested counts are inferred from the unchanged 2/4 policy, including requests that returned 429.

| Run | Dispatches | HTTP 200 / 429 | Requested | Schema-valid batches | Screened | Missing unit | Answer disclosed | Accepted |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Diagnostic probes | 9 | 7 / 2 | 18 | 2 | 4 | 1 | 0 | 3 |
| Browser English | 3 | 2 / 1 | 8 | 2 | 4 | 1 | 0 | 3 |
| Browser Portuguese | 7 | 7 / 0 | 26 | 6 | 13 | 9 | 1 | 3 |
| Browser Portuguese follow-up | 1 | 1 / 0 | 2 | 0 | 0 | 0 | 0 | 0 |

The follow-up was bounded to one request. Browser runs spanned adapter revisions. Of 17 HTTP successes, ten batches passed schema checks. Four more probe outputs were visibly JSON (one schema echo and three two-item batches with invalid fields), leaving three unresolved parse versus schema failures. Thus at least 14 valid JSON bodies, zero confirmed syntax failures and at least 27 candidate objects including six structurally rejected. Exact raw totals cannot be recovered. No duplicate rejection, though a war-duration fact recurred between runs. No observed timeout (2.33–12.40 s versus 20 s transport and 22 s recovery). Seven attempts capped the Portuguese pack. English stopped at a 429. There was no confirmed daily exhaustion.

Browser batches reaching screening delivered 17 of 26 requested candidates (2+2 English and 2+4+4+4+4+4 Portuguese). Missing units caused 10 of 11 screening losses. Even perfect recovery of these would not guarantee completion. One English answer was demonstrably wrong, another matched historical dates, a Portuguese duration gave away the arithmetic and Olympic trivia drifted from the requested topic. Full correctness and relevance rates are unavailable.

## Controlled verification

The single change replaces redundant Lightning fields with a five-field strict contract. The server derives locale, null metadata and units for explicit localized year/count stems, then checks the complete original schema and existing screening. Unrecognized stems fail the batch. Strict and JSON Object generation are unchanged. Use the [previous development setup](lightning-recovery.md) with a seeded local database. Leave compatibility unset for strict-only behavior.

On 21 December 2026, Playwright used the normal custom-topic Lab UI on isolated PostgreSQL. Each pack requested ten questions with mixed difficulty, eight exclusions and the existing two/four policy. A single attempt per advance was retained. No separate probes.

| Topic | HTTP 200 | Requested | Valid batches | Screened | Accepted | Input / output tokens |
|---|---:|---:|---:|---:|---:|---:|
| English world history, years of major events | 6 | 11 | 6 | 11 | 10 | 2545 / 743 |
| Portuguese world history, same scope | 3 | 6 | 2 | 4 | 4 | 1256 / 484 |
| Portuguese Brazilian history, years of major events | 2 | 4 | 1 | 2 | 2 | 837 / 323 |

All 11 Lightning dispatches reported zero USD and took 1.31–11.86 seconds. One duplicate rejection and zero missing-unit rejections. Both Portuguese runs ended in INVALID_AI_RESPONSE. Safe traces omit generated bodies and combine syntax, wire and full-schema errors, so the precise defect is unknown. The browser harness chose to keep each partial pack after the first failure instead of resuming it. Neither exhausted its seven attempts. Stopped with three unused dispatches. All three saved packs supported a successful challenge on replay using unchanged copies in the disposable database. The second Portuguese pack also completed a challenge directly.

Manual review of question and answer pairs found nine distinct English facts. The Berlin Wall, London fire, Titanic, Hastings, Columbus, Cuban missile crisis, Waterloo and Constantinople dates looked correct. The London fire repeated. The 48-minute [NBA regulation duration](https://official.nba.com/rule-no-5-scoring-and-timing) was off-topic and classified as a count. The Portuguese Moon landing and Berlin Wall dates were correct but each appeared twice. Brazil's republic date was correct. The World Cup question was ambiguous because Brazil hosted in both 1950 and 2014. No factual promotion. These small runs differ in topic and stopping conditions and cannot establish reliability.

282 tests plus 11 isolated Lab tests, lint and production build passed. Next priority is to distinguish Portuguese parse failures from contract failures using redacted validation codes before spending more inference. No production release.
