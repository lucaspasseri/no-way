# AI Question Lab review · 22 December 2026

## Independent review

Numbers follow saved order. Pass means acceptable for this review only. All saved questions remain generated and unverified. Quoted precision matters because the game compares guesses against a single numeric threshold.

### Geometria elementar · pt-BR

| # | Answer | Review |
|---|---|---|
| 1 | 7 sides | Pass. Definition of heptagon. Regularity is unnecessary. |
| 2 | 300 | Reject. The era appears only in the explanation. An approximate ancient date cannot support an exact publication year. The history question also misses the intended geometry skill. |
| 3 | 10 m | Pass. 6² + 8² = 100 square metres. The explanation would read better with a square root symbol. |
| 4 | 5 cm | Pass. A square with perimeter 20 cm has four equal sides. |
| 5 | 5 angles | Pass. One per pentagon vertex. |
| 6 | 300 | Reject. Same claim as 2 with a different description of Euclid. |
| 7 | 20 vertices | Pass. Twelve pentagons give 60 corner incidences, three per vertex. The supplied explanation does not establish the number. |
| 8 | 12 faces | Pass by definition. Distinct from 7 but repeats the solid. |
| 9 | 5 cm | Pass. 5³ = 125 cm³ for a side measured in cm. |
| 10 | 10 sides | Pass by definition. Repeats the skill in 1. |

Portuguese is understandable but repeatedly adds “segundo a definição elementar”. Three computations, five shape properties and two versions of a historical claim give limited variety. [MacTutor’s Euclid biography](https://mathshistory.st-andrews.ac.uk/Biographies/Euclid/) explains the uncertainty of the chronology.

### Solar System · en

| # | Answer | Review |
|---|---|---|
| 1 | 6,792 km | Pass at whole-kilometre precision for the equatorial diameter. [NASA Mars quick facts](https://mars.nasa.gov/files/resources/Planet-Mars-Quick-Facts_Mars-nasa-gov.pdf) |
| 2 | 2015 | Pass. Impact on April 30. [NASA MESSENGER](https://science.nasa.gov/mission/messenger/) |
| 3 | 95 moons | Reject. Undated changing count. [NASA Jupiter moons](https://science.nasa.gov/jupiter/jupiter-moons/) lists 115 recognized satellites at review. |
| 4 | 464 °C | Revise. The value is an average and the question omits that qualifier. [NASA Venus fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html) |
| 5 | 8 planets | Pass under the stated definition. [NASA planets](https://science.nasa.gov/solar-system/planets/) |
| 6 | 88 Earth days | Pass to the nearest day. [NASA comparison table](https://nssdc.gsfc.nasa.gov/planetary/factsheet/index.html) |
| 7 | 9.58 AU | Pass at the cited table precision. [NASA mean distances](https://science.nasa.gov/learn/basics-of-space-flight/chapter1-2/) |
| 8 | 92 bar | Unverified as a maximum. [NASA comparison table](https://nssdc.gsfc.nasa.gov/planetary/factsheet/index.html) gives surface pressure. A multiple of Earth pressure also differs from a value in bars. |
| 9 | 384,400 km | Pass for the mean centre-to-centre distance. [NASA Moon comparison](https://science.nasa.gov/moon/by-the-numbers/) |

The English is clear but formulaic. Topics span spacecraft, classification and physical quantities with no repeated fact. Several measurements would benefit from an explicit rounding instruction.

### Geografia brasileira · pt-BR

| # | Answer | Review |
|---|---|---|
| 1 | 1,559,158.91 km² | Reject as undated. [IBGE’s 2025 area](https://www.ibge.gov.br/en/cities-and-states/am/.html) is 1,558,704.331 km². The explanation gives no edition. |
| 2 | 1669 | Pass for the [municipal founding convention](https://www2.manaus.am.gov.br/docs/portal/secretarias/fme/Documento%20Base%20PME%20junho%202015.pdf#page=16). More local history than geography. |
| 3 | 1817 | Reject as ambiguous. [Alagoas’s cultural department](https://cultura.al.gov.br/municipios/bandeiras-e-brasoes/brasoes-de-alagoas/o-brasao-de-alagoas) associates 1817 with provincial status. The question asks about statehood. |
| 4 | 884 km | Unverified. [DNIT](https://www.gov.br/dnit/pt-br/assuntos/portais-tematicos/br-319-am-ro/noticias/47-anos-da-br-319) reports 885 km. The explanation claims a fixed length without endpoints or survey edition sufficient to settle the discrepancy. |
| 5 | 92 municipalities | Pass at review. [CEPERJ](https://www.rj.gov.br/ceperj/historico-caracteristicas) confirms the count. |

Natural Portuguese overall. No repeated fact, but two historical dates and three questions connected to Amazonas in a short pack. Explanations frequently restate the answer.

## Live evidence

**B. Functional and improved, with reliability and accuracy limitations.** 24/30 automatically accepted, 16/24 passed review. The prior single pack yielded 6/10 in seven calls (0.86 per dispatch), with four Particle failures. Here the three packs averaged 8/10 and 1.14 per dispatch. Different topics, timing and provider availability preclude a causal estimate.

The normal Lab service used eight public seeds, standard batches, automatic discovery, strict zero ceilings, Lightning off, the existing NVIDIA exception and unchanged pack and batch budgets. P means Particle 429, N means completed Nemotron 200 and T means Nemotron 200 headers followed by a timeout. Numbers after N give received/accepted.

| Pack | Dispatch order | Saved | Saved/call | Input + output tokens reported | Active seconds | Passed review |
|---|---|---|---|---|---|---|
| Geometry | P N2/0 P N4/3 N4/3 N4/3 N1/1 | 10/10 | 1.43 | 4,534 + 1,814 | 74.60 | 8 |
| Solar System | P N2/0 P N4/4 N2/1 N4/2 N3/2 | 9/10 | 1.29 | 4,206 + 1,852 | 87.31 | 6 |
| Geography | P T then P N2/2 N2/0 P N4/3 | 5/10 | 0.71 | 2,399 + 930 | 73.87 | 2 |

Times include service admission or reopening through final generation, excluding review, gameplay and the pause before one explicit resume of the same retryable geography pack. No replacement packs. Thirteen completed responses reported 15,735 tokens and $0. All seven 429s and the timeout lacked usage and cost. The 38 screened candidates exclude any unseen timed-out content.

- Geometry rejected one each for ambiguity, missing measurement, invalid measurement, disclosed answer and duplicate.
- Solar System rejected two invalid measurements, three missing reference dates and one duplicate.
- Geography rejected one missing unit and two invalid measurements.

All three packs reopened from PostgreSQL and resolved a gameplay challenge. Chromium reopened geometry through the production build, locked a question, sent a guess and challenged it, confirming the generated-answer label.

## Engineering findings

The recovery baseline 77ff39f already contained the restricted Nemotron exception and screening diagnostics. Existing uncommitted work concerned experiments and remains separate. Discovery ranks status before quality, so an expired model cooldown restored Particle to first place. 25df450 prefers the last productive eligible route within the pack. When screening rejected every candidate, the first two packs still retried Particle. 6a504b4 gives a completed model-limit fallback one extra batch in this case. Initial ordering, cooldown checks, shared quota handling and eligibility gates remain intact. Multiple empty batches or uncertain completion can still restore the original order. The first two packs preceded this follow-up. Geography resumed with it. No additional live comparison was attempted.

3b7b95a increases independent pool acquisition from 750 to 2,500 ms. Fresh connections measured 1,094 and 1,227 ms against a pooled checkout below 1 ms. Normal fresh-process creation succeeded without warming. Initialization alone can exceed the old bound. Database wake-up time was not isolated. Query and statement timeouts remain unchanged.

c0e4a10 checks whether an explanation gives only an approximate date for an exact year. This post-observation change caught two independently flagged historical examples in the existing 234-row replay, retaining all 108 clean controls and the original five measurement rejections. It does not generally detect paraphrases or verify claims. The saved packs were left unchanged.

The isolated tracked suite passed 271/271. Lint and production build passed. The working tree passed 292/293 versus 289/290 before edits. The same untracked reminder replay expects three acceptances where the baseline already returns two. A triangle angle labelled as a count triggers INVALID_MEASUREMENT. Preserve that rejection and version the historical expectations separately.

Next, test dated counts, source editions, rounding and semantic duplicates against reviewed examples before another bounded live comparison. Keep the Lab experimental. Three packs cannot establish sustained reliability.
