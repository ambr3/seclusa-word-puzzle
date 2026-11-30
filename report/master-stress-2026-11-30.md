# Master stress — Seclusa Word Puzzle (2026-11-30)

PWA only. Version **0.4.2**.

## What ran

- Unit tests: `node --test test/logic.test.mjs test/puzzle.test.mjs` — **14/14 pass**
- Playwright: shared install via `tools/pkg/playwright/load.mjs` (app `test/stress` has no local `node_modules`; ESM cannot use `NODE_PATH`)
- Loop: 21 hub → play → back cycles across Puzzle, Scrabble, Blanks, then Theme sheet System/Light/Dark, then reload

## Results

| Metric | Value |
|---|---|
| Duration | 9192 ms |
| Iterations | 21 |
| Crashes | 0 |
| ANRs | n/a (browser) |
| Console errors | 0 |
| Page errors | 0 |
| Failed requests | 0 |
| Peak memory | not captured |
| CPU | not captured |
| Severity | none |

Footer after reload: v0.4.2.

The in-repo harness `test/stress/run.mjs` was not executed as-is because `import 'playwright'` does not resolve. The same walk was run through the shared Playwright loader.
