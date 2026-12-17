# AGENTS.md

Lightweight harness for agent-assisted work on the Taipei Zoo Animal Guide.

## Startup Workflow

Before editing:

1. Confirm the repo: `pwd`
2. Read this file and `README.md`
3. Read `feature_list.json`, `progress.md`, and `session-handoff.md`
4. Review recent work: `git status --short` and `git log --oneline -5`
5. Run `./init.sh` unless the user asked for a read-only task

If baseline verification fails, fix that before adding new scope.

## Project Facts

- Stack: Vite + React + TypeScript + Leaflet, static frontend only.
- Data pipeline: `scripts/fetchZooAnimalData.ts` downloads raw Taipei Open Data JSON; `scripts/convertZooAnimalData.ts` writes static JSON under `public/data/`.
- Frontend must read local static JSON only. Do not call Taipei Open Data from React runtime.
- Traditional Chinese is the default language; English toggle persists in `localStorage`.
- Multimedia fields are outside the dataset open-license scope. Do not download, re-host, or inline copied media assets; keep them as original external links with licensing notice.
- Map coordinates are exhibit/guide locations, not real-time animal positions.
- GitHub Pages builds use `GITHUB_PAGES=true npm run build` and deploy `dist/`.

## Working Rules

- Work on one feature at a time from `feature_list.json`.
- Keep changes scoped to the active feature and its tests/docs.
- Add or update tests for behavior changes in `src/utils` or reusable logic.
- Prefer static data regeneration with `npm run convert:data`; use live fetch only when refreshing source data or validating the API.
- Do not add backend, database, login, admin UI, or Google Maps dependencies.
- Before ending a session, update `progress.md`, `feature_list.json`, and `session-handoff.md`.

## Verification

Default local verification:

```bash
./init.sh
```

This runs install, conversion from checked-in raw data, tests, production build, GitHub Pages build, and audit.

Live data refresh verification:

```bash
npm run fetch:data
# Review pending candidate; promote only in an explicitly authorized source PR.
# After promotion, verify retained manifest and run conversion/tests/build.
```

Live refresh commands stage candidates only. Never refresh or promote sources automatically during releases. See docs/engineering-readiness.md.

## Definition of Done

A feature is done only when:

- Target behavior is implemented.
- Static data, PWA, deployment, and licensing constraints still hold.
- Required verification ran and evidence is recorded.
- `feature_list.json` and `progress.md` reflect the final status.
- Next session can restart from `./init.sh`.

## Escalation

Ask the user only for genuinely branching choices, destructive actions, new dependencies, or changes that would contradict the product constraints above.

## Engineering assurance
- Read docs/engineering-readiness.md and engineeringBacklog in feature_list.json. Do not mark an item complete without final-head evidence.
- Maintain unavailable vs empty vs valid states. Preserve source-defined unknowns and historical survey limitations. Never convert historical locations into live sighting predictions or expose additional location precision.
- All new data paths and multimedia need explicit privacy/license review; do not re-host external media. Keep local diagnostics free of source identifiers, URLs, species/location and user data.
- `npm run generate:schemas` derives runtime schemas from models. `npm run convert:data` checks retained sources and stages complete conversion. `npm run lint`, `npm test`, `npm run test:mutation`, `npm run build`, `npm run check:architecture`, `npm run check:budgets`, `npm run test:e2e`, and CI formal checks are required. Review golden changes, do not regenerate merely to pass CI.
- Do not merge, deploy, update branch protection, promote sources or broaden public data without explicit authorization.
