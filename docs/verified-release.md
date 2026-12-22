# Verified play and feedback · 22 December 2026

## Decisions

The existing repository validates candidates, detects normalized duplicates and records editorial review. Generated and validated rows remain ineligible for ordinary public selection until curated. The replay found retained errors even after screening. Neither screening nor curation authorizes verified play. The eight public defaults and Lab provider, custom topic, cost, recovery and deadline settings remain unchanged.

The home screen opens directly on the original game. **Settings → Solar System** creates a private verified pack when the runtime database role can use the pack table. Lab remains experimental. The server uses the existing guest identity, public field projection, Game, pack navigation, guess reducer and strict greater-than challenge resolution. A separate snapshot table keeps the Lab generator and its mutation routes out of verified packs. Only the checked manifest can populate it. No model, retrieval, conversion or dynamic question-bank fallback. A missing tenth distinct fact returns HTTP 422.

History counts issued questions, including skips, in a rolling 24-hour guest window. Selection takes unseen IDs first and then the least recently issued. A transaction lock orders concurrent issues. Clearing cookies or changing browsers resets continuity. Pack language and units stay fixed. Expired snapshots are purged at the next creation. No permanent score archive was added.

## Inventory

The [original evidence review](benchmarks/verified-solar.md) covers the 15 solar seed IDs. The other 15 were checked against the [NASA metric table](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) on 2026-12-22 at displayed precision. Mars distance overlaps an existing seed and is counted once. Earth–Moon distance and Jupiter distance are candidates for separate review. Keep source-specific values scoped to the cited publication, especially where tables differ. Each row links to its reference. Increment means the last displayed place, with calendar years exact.

| ID | Subject | Property | Answer | Increment |
|---|---|---|---|---|
| [solar:12](https://science.nasa.gov/mercury/facts/) | Mercury | orbit | 88 Earth days | 1 |
| [Earth:density](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Earth | density | 5514 kg/m³ | 1 |
| [solar:20](https://science.nasa.gov/saturn/facts/) | Saturn | diameter | 120500 kilometers | 100 |
| [Mars:gravity](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Mars | gravity | 3.7 m/s² | 0.1 |
| [solar:23](https://science.nasa.gov/uranus/facts/) | Uranus | discovery | 1781 year | 1 |
| [Jupiter:escape](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Jupiter | escape | 59.5 km/s | 0.1 |
| [solar:19](https://science.nasa.gov/jupiter/jupiter-facts/) | Jupiter | spin | 9.9 hours | 0.1 |
| [Mercury:speed](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Mercury | speed | 47.4 km/s | 0.1 |
| [solar:26](https://science.nasa.gov/moon/facts/) | the Moon | radius | 1740 kilometers | 10 |
| [Uranus:tilt](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Uranus | tilt | 97.8 ° | 0.1 |
| [solar:202](https://science.nasa.gov/venus/venus-facts/) | Venus | spin | 243 Earth days | 1 |
| [Venus:temperature](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Venus | temperature | 464 °C | 1 |
| [solar:25](https://science.nasa.gov/neptune/neptune-facts/) | Neptune | flyby | 1989 year | 1 |
| [Saturn:density](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Saturn | density | 687 kg/m³ | 1 |
| [solar:16](https://science.nasa.gov/mars/facts/) | Mars | orbit | 687 Earth days | 1 |
| [Neptune:speed](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Neptune | speed | 5.4 km/s | 0.1 |
| [solar:18](https://science.nasa.gov/jupiter/jupiter-facts/) | Jupiter | radius | 69911 kilometers | 1 |
| [Earth:mass](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Earth | mass | 5.97 10²⁴ kg | 0.01 |
| [solar:13](https://science.nasa.gov/venus/venus-facts/) | Venus | diameter | 12104 kilometers | 1 |
| [the Moon:escape](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | the Moon | escape | 2.4 km/s | 0.1 |
| [solar:11](https://science.nasa.gov/mercury/facts/) | Mercury | radius | 2440 kilometers | 1 |
| [Mars:distance](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Mars | distance | 228.0 million km | 0.1 |
| [solar:21](https://science.nasa.gov/saturn/facts/) | Saturn | orbit | 10756 Earth days | 1 |
| [Venus:pressure](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Venus | pressure | 92 bar | 1 |
| [solar:22](https://science.nasa.gov/uranus/facts/) | Uranus | diameter | 51118 kilometers | 1 |
| [Pluto:tilt](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Pluto | tilt | 119.5 ° | 0.1 |
| [solar:201](https://science.nasa.gov/mars/facts/) | Mars | spin | 24.6 hours | 0.1 |
| [Earth:temperature](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Earth | temperature | 15 °C | 1 |
| [solar:24](https://science.nasa.gov/neptune/neptune-facts/) | Neptune | diameter | 49528 kilometers | 1 |
| [Neptune:gravity](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Neptune | gravity | 11.0 m/s² | 0.1 |

## Geometry

One offline rule in src/server/verified.mjs accepts integer side counts 4 through 20 for convex polygons. Each vertex excludes itself and two neighbors, and each pair occurs twice, giving n(n−3)/2. A pentagon has 5 diagonals, a hexagon 9 and a 20-gon 170. Both languages ask directly for a count. Keep this out of the Solar System collection. A future mixed pack should allow at most one example per rule family.

## Review procedure and evidence policy

The report form appears only when the runtime role can use the reports table and the server has recorded the reveal. If either check fails, the answer remains visible and the round can continue. After a successful doubt, guests can report answer, wording, unit, freshness, duplication, translation or another issue. Correction, suggested number, URL and explanation are optional. The endpoint checks origin, guest ownership, expiry and a server-side reveal marker. Payloads are limited to 4096 bytes. Each pack question accepts one durable report. Starts and reports each have hourly ceilings of 40 per owner and 1000 globally. Cookies can be reset. Monitor global saturation and restrict access to stored free text. The legacy Lab flag API only stores temporary markers.

Use psql as an authorized table owner. There is no player review endpoint. Inspect the exact snapshot and proposed evidence, treating user text and links as untrusted. Never fetch links automatically. Group by fact_id across editions and languages. Lab identity is local to a pack and question.

```sql
SELECT fact_id,id,created_at,context,feedback FROM public.question_reports
WHERE status='pending' ORDER BY fact_id,created_at;
-- Set report_id to the inspected row in psql. Use dismissed for an unsupported report.
UPDATE public.question_reports SET status='resolved'
WHERE id=:report_id AND status='pending' RETURNING id,status;
```

1. Independently check the quantity, unit, rounding, scope and both formulations. Prefer the responsible agency, original historical record, specialist technical manual or governing body's official rulebook. Record URL, edition, date and section where applicable. For math require a derivation, valid domain, bounds and independently enumerated examples.
2. Match conflicting sources by definition, epoch and edition. Narrow the question to a defensible source or withhold it. Date changing facts and schedule rechecks before reuse. Remove stale or unsupported records from eligibility until reviewed. Community consensus never suffices.
3. Correct the manifest and applicable seed, review evidence and translation together. Preserve identity for the same quantity, bump version and update method and review date. Use a fresh identity for a materially different scope. Review the diff, rerun tests and release before resolving. Leave pack and report snapshots untouched. A Lab report cannot promote a generated answer.
4. Future submissions can propose subject, property, number, unit, category, qualifications, source and edition. Map to a generated candidate with linked evidence, check semantic duplicates and use existing validation and editorial review. After independent verification only, pin the approved fields and review both localized templates against the same numeric key.

## Validation and operations

Local stages 5642236 and 9a2b71d. Node 26 measured 0.038 ms per catalog construction and ten-item selection averaged over 10,000 alternating locales with empty history, excluding HTTP and database work. 304 automated tests, 28 isolated PostgreSQL checks and two production HTTP checks passed. The development-only streaming check was skipped in production. Lint and production build passed. No live inference or provider benchmarking.

Chromium completed a curated round, three verified packs (1280 px English, 375 px Portuguese, 1280 px English) and a stored custom Lab fixture. All 30 fact IDs differed. No challenge interception. No inference path in verified generation and zero observed browser inference requests. Tests exercised equality, horizontal overflow at results, premature, invalid and repeated feedback, four persisted reports and snapshot independence. A fresh role lacked report read permission. A review update was tested inside a rolled-back transaction.

For reproduction use a disposable loopback PostgreSQL cluster with DATABASE_URL=postgres://nw@127.0.0.1:55942/postgres. Run node db/schema.mjs and node db/seed.mjs, then npm run build and npm start -- --hostname 127.0.0.1 -p 3417 with the same exported URL and no provider key. Run node tests/verified.local.mjs in another shell with that URL. The test writes a Lab fixture and modifies a disposable snapshot.

After authorization, back up the database and run psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/verified.sql as the application table owner before deploying over an existing installation. This additive transaction was tested twice. Ensure the runtime role can access both RLS tables and no public client roles have policies or privileged access. Use HTTPS for production cookies. Smoke-test starts, doubts and reporting. For rollback restore the previous app and retain both tables. Export reports securely before any separately authorized removal of question_reports and verified_packs. Never use the destructive schema export for upgrades.
