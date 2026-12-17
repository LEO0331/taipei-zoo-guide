# Session Progress Log

## Current State

**Last Updated:** 2026-08-13 Asia/Taipei
**Active Feature:** none

## Completed

- [x] Added the separate Riverfront Bird Observations / 河濱鳥類 historical-survey explorer and local static data pipeline.
- [x] Downloaded and preserved the official 14-field CSV, converted EPSG:3826 TWD97/TM2 coordinates to validated WGS84, and generated JSON, GeoJSON, and metadata.
- [x] Added bird, region, month, residency, endemic, and alien filters; dynamic regional and seasonal insights; a table; and filtered CSV export.
- [x] Completed cleanup and review fixes: status-token parsing, combined-summary coverage, cross-platform test discovery, readable bird pipeline logic, and regression tests.
- [x] Added Riverfront Reptile Observations as a separate historical ecology module, including static CSV conversion, EPSG:3826-to-WGS84 conversion, discovery filters, insights, CSV export, detail drawer, and map layer.
- [x] Improved tab responsiveness: data now loads on demand by active tab, map-only wildlife layers load on enable, and the service worker no longer precaches bulk datasets.
- [x] Replaced the long flat tab strip with responsive grouped navigation: Explore Zoo, Nature & Wildlife, Plan Your Visit, and Data & Notes. Each group exposes at most three context-specific sub-tabs.
- [x] Removed the 113 MB biodiversity raw-record download from the default tab and overview path. Both now use the existing compact summary; detailed search, filters, and rows are available only after an explicit load action.
- [x] Prevented blank post-deployment loads: service-worker navigations are network-first, while new workers skip waiting and claim clients immediately so cached HTML cannot keep referencing retired hashed bundles.
- [x] Kept the `台北動物園導覽` hero title on one line with responsive sizing (`white-space: nowrap` plus a viewport-aware mobile font size).
- [x] Replaced CARTO basemap tiles with OpenStreetMap tiles to remove the API-key-required watermark while retaining required attribution.
- [x] Made the Biodiversity tab's Most Recorded Species chart language-consistent: Chinese names display in Traditional Chinese mode and English common names in English mode; source-only names use same-language fallbacks.
- [x] Made Riverfront Bird and Reptile observation tables responsive: headers stay on one line, use 經度／緯度 in Traditional Chinese, and scroll horizontally on narrow screens instead of compressing columns.
- [x] Formatted Riverfront Bird and Reptile table longitude/latitude values to four decimal places; full-precision values remain in map calculations and CSV exports.
- [x] Added matching English and Traditional Chinese Mermaid architecture diagrams to the READMEs, showing official sources, the static data pipeline, React/Leaflet runtime, service-worker cache behavior, and GitHub Pages delivery.
- [x] Completed the operational-advisory remediation: added a bounded Riverfront Ecology comparison, reptile Overview totals, historical-method Data Notes, source-derived bird/reptile metadata, a browser smoke-test checklist, and a resolution audit.
- [x] Verified 90-day sequence steps 1–3: clean moderate-severity audit and service-worker freshness, current desktop browser smoke coverage, and the bounded Riverfront Ecology comparison. The current-monitoring authority/budget decision remains open.
- [x] Closed 90-day step 4: no budget currently exists for a repeatable monitoring dataset, so the dashboard remains a historical-learning tool and does not imply current wildlife presence.
- [x] Added safe ingestion for newer English Taipeizoo animal/display-area files: retained all 313 animal and 17 exhibit records, enriched verified matches, and recorded unmatched rows or coordinate shifts over 100 m for review rather than publishing them automatically.

- [x] Added `臺北市生物多樣性` as a separate citywide biodiversity survey point module.
- [x] Fetched 2017-2024 annual CSV resources from Taipei Open Data.
- [x] Added parsing for survey dates, species class groups, species names, observation counts, survey methods, coordinate uncertainty, WGS84/TWD97 coordinate handling, Taipei bounds, and Taipei Zoo proximity context.
- [x] Generated records, summary, and latest-year JSON.
- [x] Added Biodiversity tab with filters, summary cards, charts, bounded table, notes, and detail panel.
- [x] Added biodiversity clustered map layer, disabled by default.
- [x] Updated README, feature list, service-worker cache, package scripts, footer/disclaimers, and handoff.

## Generated Data

- Biodiversity survey point records: 72,286.
- Annual resources: 2017-2024.
- Unique species names: 2,318.
- Records within Taipei bounds: 70,067.
- Records near Taipei Zoo area: 833.
- Coordinate systems: 70,067 WGS84, 0 TWD97, 2,219 unknown/missing.

## Verification

- [x] `npm run data:fetch:biodiversity`: prepared 8 resources.
- [x] `npm run convert:data`: generated biodiversity records, summary, latest-year JSON, guide summary, and conversion report.
- [x] `npm test`: 3 files, 20 tests passed.
- [x] `npm run build`: passed with bundled Node 24.
- [x] `GITHUB_PAGES=true npm run build`: passed.
- [x] Browser QA: Biodiversity tab, bounded table, detail panel, clustered map layer, and no horizontal overflow passed.
- [x] `./init.sh`: passed with bundled Node 24, including install, conversion, tests, builds, Pages build, and audit.
- [x] Responsive grouped-navigation QA: at 390px, four primary groups and all current sub-tabs fit without horizontal overflow; at 768px, every secondary icon-and-label group is centered in an equal-width button; desktop layout and Nature & Wildlife group switching passed.
- [x] `npm test`: 4 files, 21 tests passed.
- [x] `npm run build` and `GITHUB_PAGES=true npm run build`: passed.
- [x] Language-consistent biodiversity labels: 5 test files, 24 tests passed; local and GitHub Pages builds passed.
- [x] Operational-advisory remediation: `npm audit --audit-level=moderate` passed with no reportable advisories; 6 test files, 25 tests passed; bird/reptile metadata conversion, local build, GitHub Pages build, and diff checks passed.
- [x] 2026-09-04 local desktop browser smoke test: grouped navigation, biodiversity summary, bird/reptile filters and localized tables, Overview comparison/totals, map controls, and OpenStreetMap attribution passed.
- [x] English supplement refresh: 27 unit tests, 14 Playwright E2E checks, standard and GitHub Pages builds, `npm audit --audit-level=moderate`, and diff checks passed.
- [x] Added Playwright production-preview E2E coverage for desktop and 390px mobile flows, service-worker reloads, and CI failure artifacts; the manual browser checklist remains the offline-navigation fallback.
- [x] `npm run test:e2e`: 14 Playwright production-preview checks passed across desktop and 390px mobile. Offline navigation remains a manual fallback because Chromium's artificial offline mode preempts service-worker navigation.

## Remaining Risk

- Security audit of `d20f2f7` on 2026-11-16 found no high or critical issues in the reviewed source or common credential patterns in tracked files. The npm advisory scan reported zero vulnerabilities.
- GitHub Actions still uses mutable release tags. Pinning direct actions to verified commit SHAs can reduce supply-chain exposure.
- Automatic Taipei Open Data refresh still depends on the upstream service. The animal fetcher has no request timeout or page limit and removes prior raw pages before a successful refresh. A bounded download staged before replacement would improve reliability for CI and local refreshes.

- The default system Node at `/usr/local/bin/node` is v20.2.0 and cannot run current Vite/Rolldown. Use the bundled Node path or upgrade local Node to satisfy Vite's engine requirement.
- Biodiversity coordinates are historical survey points only; they are not current sightings, zoo exhibit locations, population estimates, or habitat boundaries.

## Next

- `feat-021` restricted Pages write and OIDC permissions to the deploy job, disabled persisting checkout credentials, isolated service worker reads and cleanup, and escaped formula-like text in both riverfront CSV exports. A scan of the 12,146 current bird and reptile records found no affected export values.
- The map uses the canonical OpenStreetMap tile endpoint and starts displaying tiles while the default datasets load. The production-preview test held the plant response and verified that tiles rendered first on desktop and mobile. Live tile latency was outside that measurement. Verification passed with 40 unit tests, 16 E2E checks, both build variants, and zero npm advisories.

No active task remains. The next session can restart from `./init.sh` with a Node version that satisfies Vite.

## 2026-12-17 Engineering readiness (draft PR #8)
- Baseline 3e3e8222 (semver update already present); original audit baseline 40 regression tests/16 E2E. Dedicated branch only; no merge/deployment/source refresh.
- 201310a: typed repository, loading state and generic aggregation. 8ebd06a: CI gate, main-only retained deployment, privacy allowlist and hash-bound cache; first run exposed ws advisory and TS project-reference issues.
- abe3b19: complete staged conversion and atomic file writes, source admission, observation contracts. e47f2fa: corrected TS include; resolver found outdated minimatch dependency in initial parser version. e936407: moved parser to audit-recommended 8.76.0; resolver passed.
- 865e4ce: split features into lazy modules. b86d797: committed CI-resolved audited lock; quality run 49954818644 passed 43 tests/16 E2E/audit zero, 28 modules/91 edges.
- b54b85e: generated schemas, lint/format, property/differential/mutation/codemod and local diagnostics. One property callback corrected in 3ed94cb, which also stages every refresh, adds stable content identities, corrects retained riverfront date scope, checks release reproduction. Run 49955566489 passed.
- 6276550: year partitions and worker parsing; run 49955879698 passed (49 tests, 16 E2E, 3 targeted mutants, 33 modules/100 edges, 427618 bytes JS, 1216806 required offline bytes, nine partitions, max 17497007 bytes). Full legacy dataset still accessible.
- 8d6d9fa: VM fault simulation, formal model, synthetic data golden and expanded browser checks. Run 49956097685: 52 tests, 3 mutants, formal (349 distinct TLC states, SMT unsat) passed; browser build blocked by Playwright reducedMotion fixture option. 422f4ad fixes option and pins 21 retained source identities. Final-head CI and reviewed visual PNGs pending.

- 422f4ad run 49956383873: source admission verified 21 retained files, 52 tests, 3 targeted mutations, build/reproduction and formal passed. Browser 22 passed, 2 failed only because golden PNGs were intentionally absent; both PNGs visually reviewed, exact retry bytes matched, then committed. Removed golden bootstrap; require exact comparison. Final head still requires CI.
