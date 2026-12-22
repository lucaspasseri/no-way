# AI Lab recovery baseline, 22 December 2026

Run `npm test` or `node --import ./tests/register.mjs --test scripts/lab-quality.test.mjs src/server/free-model-registry.test.mjs`. No credentials or database required.

## Offline replay

The fixture freezes all 234 reviewed accepts from the December seed-validation manifest. Each raw candidate (including measurement) was matched within its pack by question, answer and explanation, then joined to its completed review by worksheet ID. No request bodies or credentials are needed. Replay supplies preceding accepted questions in the same pack even if the new check rejects one. It excludes public and cross-pack history. Historical rejects were not reviewed. This measures incremental screening on a selected sample, not general accuracy.

| Outcome | 3917c45 | Current |
|---|---:|---:|
| Rejected among 126 with at least one review concern | 0 | 5 |
| Rejected among 42 failing measurement review (subset) | 0 | 5 |
| Rejected among 108 passing all review checks | 0 | 0 |
| Passed deterministic checks | 234 | 229 |

Four angles and one duration used count instead of the requested unit. These are confirmed representation errors. The remaining 121 flagged accepts require manual triage, including known defects. The 108 controls have no detected review defect. All 234 retain unverified factual status. Review flags overlap and include relevance. No factual certification or new automatic semantic judgment is implied.

Examples by review ID prefix include a confirmed contradiction (087c46a0, one second versus 1/440 second), repeated angle fact (fdf1e3d8), ambiguous treaty date (8197f8ff), unsupported society attribution (aac7c366) and missing angular unit (2d264c3d). Only the last is caught. Unusual wording can evade the unit check and unrelated angle vocabulary could trigger it.

## Availability

One cold registry inspection at 11:40:56 UTC, standard ten-question pt-BR surprise pack, initial capacity 5,729 input and 1,200 output tokens. Of 488 catalog entries, only nvidia/nemotron-3.5-super-vl:free reached strict endpoint verification. Its sole nvidia endpoint had sufficient capacity and zero pricing but status -2 (required 0). Other zero-token-price entries failed on mandatory reasoning, missing required parameters (Lightning lacks structured_outputs and response_format), router aliases or nonzero request charges. No inference, persistence or play test ran.
