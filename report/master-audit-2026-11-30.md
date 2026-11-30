# Master audit — Seclusa Word Puzzle (2026-11-30)

Stack: static offline PWA. Version **0.4.2**. No files were changed by this audit.

## Verdicts

| § | Topic | Verdict |
|---|---|---|
| 1 | Inventory | GOOD — `index.html`, `offline.html`, `sw.js`, `manifest.json`, `static/js/*`, `static/css/*`, `_headers`, `.htaccess` |
| 2 | Security | GOOD — no attacker script sinks |
| 3 | XSS | GOOD — `textContent` / `safeWordLabel`; static `innerHTML` shells only |
| 4 | Untrusted input | GOOD — difficulty clamped; storage JSON guarded |
| 5 | Storage | GOOD — try/catch; corrupt JSON dropped |
| 6 | Async | MEDIUM — Scrabble/Blanks Play again leaks `keydown` listeners (`app.js` `startRound` overwrites `session` without `cleanupSession`) |
| 7 | Timezone | GOOD |
| 8 | Falsy | GOOD — high scores gated on `score > 0` |
| 9 | Logic | MEDIUM — Puzzle Back abandons a live round without `endRound` (no XP/score); Quit does both. HIGH — SW install can succeed if `words.js` fails to cache (`sw.js` REQUIRED omits dictionary) |
| 10 | Errors | GOOD |
| 11 | Dead code | See dead-code section |
| 12 | Performance | INFO — `words.js` is the large offline dictionary |
| 13 | Docs | INFO — `AUDIT-REPORT.md` still says `frame-ancestors 'none'`; live headers use `'self'` |
| 14 | Tests | GOOD — 14/14 unit tests. Playwright stress 21/21, 0 console errors (shared Playwright, not `test/stress` npm install) |
| 15 | Network | GOOD — `connect-src 'none'` |
| 16 | Data at rest | LOW — erase leaves shared theme key `ssc.pref_key_night_mode` (documented) |
| 17 | Permissions | GOOD |
| 18 | Referrer | GOOD |
| 19 | Import/export | N/A |
| 20 | CSP | GOOD meta. MEDIUM host: GitHub Pages does not send `_headers` / `.htaccess` (`frame-ancestors`) |
| 21 | Service worker | HIGH gap on REQUIRED list (see §9) |
| 22 | Clickjacking | MEDIUM on Pages (no frame header). Local impact only (erase / play) |
| 23 | Manifest | GOOD — uses `icons/` |
| 24 | Cookies | GOOD |
| 25 | URL sinks | GOOD |
| 26 | Secrets | GOOD |
| 27 | Mixed content | GOOD |
| 28 | Cache poisoning | GOOD — GET, same-origin, bounded queries |
| 29 | Trusted Types | INFO |
| 30 | Supply chain | GOOD — no runtime deps |
| 31 | Android | N/A |
| 32 | Resume | GOOD — timer catch-up on hide is in `puzzle.js` |
| 33 | README | GOOD — three games, offline, 0.4.2 |

Privacy posture: **PASS**. Nothing is sent at runtime. External links are user taps only.

## Changes made

None. Audit only.

## Open questions

1. Should Puzzle Back save the round the same way Quit does, or stay “discard”?
2. Add `words.js` and `dict.js` to the service-worker REQUIRED list?
3. Call `cleanupSession()` at the start of Scrabble/Blanks `startRound`?
