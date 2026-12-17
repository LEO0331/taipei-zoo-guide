# Session Handoff

## Current Objective

- `feat-021` completed a defensive audit of main `d20f2f7` and applied local fixes for Pages permissions, cache isolation, and riverfront CSV formula handling. The map renders the base layer while default data loads. See `progress.md` for the remaining CI hardening and live data refresh findings.
- Features `feat-011`, `feat-012`, and `feat-013` are implemented.
- The app now includes a separate Taipei biodiversity survey point module for urban ecology learning.
- Feature `feat-012` adds a separate Riverfront Bird Observations module for historical 2012–2015 riverfront surveys.

## Data Pipeline

- `npm run data:fetch:biodiversity` downloads all configured annual CSV resources from the official Taipei Open Data dataset.
- `npm run convert:data` converts animals, exhibit areas, events, plants, biodiversity survey points, summaries, then the combined guide summary.
- Biodiversity raw input: `data/raw/taipei-biodiversity-species-survey-points/`
- Frontend runtime reads only `public/data/*.json`.
- Riverfront birds: `data/raw/riverfront-bird-observations.csv` is converted by `npm run data:convert:riverfront-birds` to `public/data/riverfront-bird-observations/`; source TWD97/TM2 is converted to WGS84 during conversion.
- Riverfront reptiles: `data/raw/riverfront-reptile-observations.csv` is converted by `npm run data:convert:riverfront-reptiles` to `public/data/riverfront-reptile-observations/`; it preserves source taxonomy/date/time fields and converts TWD97/TM2 to WGS84 during conversion.
- Runtime performance: `useZooGuideData` lazily loads datasets for the active tab. The map loads its default small layers on entry and requests biodiversity/reptile data only when those map layers are enabled. The service worker is network-first for navigations and `/data/` with offline fallback, cache-first for static assets, and immediately activates new versions to prevent stale HTML referencing retired bundles.
- Biodiversity performance: the Biodiversity and Overview tabs load `taipei-biodiversity-species-survey-point-summary.json` first (about 10 KB). The 72,286-record `taipei-biodiversity-species-survey-points.json` file (about 113 MB) is only requested after the visitor selects **Load detailed records**; the map layer remains opt-in.
- Navigation: the primary row has four destination groups (Explore Zoo, Nature & Wildlife, Plan Your Visit, Data & Notes). Selecting one opens a context row of two or three tabs. Through tablet widths, the context row uses equal-width buttons with centered icon-and-label groups; wide desktops use compact content-width tabs.
- Hero title: `台北動物園導覽` is intentionally single-line. Its mobile font size scales with viewport width so the no-wrap treatment does not overflow narrow screens.
- Map base layer: uses OpenStreetMap raster tiles with contributor attribution, avoiding the CARTO API-key-required watermark. Keep the attribution visible and review OpenStreetMap tile usage policy before scaling traffic.
- Biodiversity chart labels: `src/utils/biodiversitySpeciesLabels.ts` maps common high-ranking source species to Traditional Chinese and English labels. If a future source species has no mapping, the chart uses a same-language "unavailable" fallback rather than mixing scripts; add verified pairs to the registry as needed.
- Riverfront observation tables: Bird and reptile tables use the shared `observation-table` class. Keep its wide minimum width and single-line headers so the existing `table-wrap` horizontal scroll remains the narrow-screen behavior; localize longitude and latitude as 經度／緯度 in Traditional Chinese. Table values display four decimal places, but map calculations and CSV exports intentionally retain source precision.
- Architecture documentation: `README.md` and `README-zh.md` contain matching Mermaid diagrams. When changing the data pipeline, runtime loading, service-worker policy, or deployment, update both diagrams so the documented boundaries remain accurate.
- Operational advisory remediation: `RiverfrontEcologyComparison` uses `buildRiverfrontEcologyComparison` to compare only bird/reptile species counts by shared region and month, with a visible detectability caveat. Overview now has separate reptile totals. Data Notes name riverfront historical-data limits. `docs/browser-smoke-test.md` provides the manual release checklist. The source conversion scripts derive coverage and `sourceFileModifiedAt` from their checked-in input; do not reintroduce literal freshness claims.
- 90-day sequence: all four items are complete and documented in the customer advisory. The current decision is that no budget exists for a repeatable monitoring dataset; retain historical-learning language and revisit only if funding and data-governance authority change.
- E2E: `npm run test:e2e` first builds the standard production bundle, then runs Playwright through `vite preview`. CI installs Chromium, validates both build variants before E2E, uploads screenshots/traces on failure, then rebuilds the Pages artifact for deployment. Keep `docs/browser-smoke-test.md` for manual map/offline release checks.
- English supplements: `npm run data:fetch:english-supplements` downloads the current English-only animal and display-area CSVs. `convert:data` merges only verified matches into the Chinese canonical source, preserves all current records/rich fields, and rejects coordinate movements over 100 m into `conversion-report.json` for review. Do not promote unmatched supplement rows without verified Chinese canonical records.

## Verification Evidence

| Check | Result |
|---|---|
| Biodiversity fetch | 8 resources prepared |
| Conversion | 72,286 biodiversity records |
| Years | 2017-2024 |
| Unique species names | 2,318 |
| Unit tests | 20 passed |
| Local build | Passed with bundled Node 24 |
| GitHub Pages build | Passed |
| Browser QA | Biodiversity tab, bounded table, detail panel, clustered map layer, and no horizontal overflow passed |
| Final `./init.sh` | Passed with bundled Node 24 |
| Responsive grouped navigation | 390px and desktop browser checks passed; Nature & Wildlife exposes biodiversity, bird, and reptile sub-tabs |
| Latest unit tests | 4 files, 21 tests passed |
| Latest local and Pages builds | Passed |
| Biodiversity chart-label localization | 5 test files, 24 tests passed; local and Pages builds passed |
| Operational-advisory remediation | `npm audit --audit-level=moderate` clean; 6 test files, 25 tests passed; local and Pages builds passed |
| 90-day sequence validation | Current local desktop browser smoke run passed; repeat the documented 390px check before each release |
| Automated browser E2E | 14 Playwright production-preview checks passed across desktop and 390px mobile; CI uploads screenshots/traces on failure |
| English source supplements | 313 animals and 17 areas retained; 254 animal and 15 exhibit matches enriched; exceptions remain in conversion report |
| Security audit and map display | 40 unit tests, 16 E2E checks, standard and GitHub Pages builds, zero npm advisories |

## Decisions

- No new dependency was added.
- Biodiversity records stay separate from zoo animals, zoo exhibits, plants, and events.
- The map clusters biodiversity survey points and defaults the layer off.
- Observation count is shown as source count, not population size.
- Zoo proximity is educational context only, using a 2 km threshold from a reference coordinate.

## Remaining Risk

- `/usr/local/bin/node` is v20.2.0 and fails current Vite/Rolldown. Use `/Users/Leo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin` on `PATH` or upgrade Node before running verification.
- Official Taipei Open Data resource URLs may change; update `scripts/biodiversityResources.ts` if the dataset resource list changes.

## Restart

Run `PATH=/Users/Leo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH ./init.sh`.

## Engineering assurance PR #8
Branch engineering/zoo-guide-readiness, draft only. See docs/engineering-readiness.md, feature_list.json engineeringBacklog and progress.md. Latest green full gate was 6276550 (49 tests, 16 browser, audit zero, byte-for-byte release reproduction); later 8d6d9fa passed 52 tests, 3 mutants and formal, but Playwright typecheck failed; 422f4ad corrected it and added retained source pins. Verify latest CI and reviewed golden comparisons. All 24 items have increments; not all acceptance criteria complete. Keep branch draft; no merge/deploy, raw source promotion, or settings change. User location is never logged or transmitted by diagnostics. Preserve official-source media restrictions and historical ecological limitations.
