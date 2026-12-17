# Changelog

All notable changes to **Seclusa Word Puzzle**.

## 0.6.2 — 2026-12-17

### Changed
- Start-up screen is dark (black, white logo, orange accents) instead of orange; no white box around the logo.
- Splash and theme colours are dark (`#0a0a0a`).
- Install icons stay black logo on white; the start-up screen uses its own white logo (`icons/boot-logo.png`).

## 0.6.1 — 2026-12-16

### Added
- Animated start-up screen (logo pop, name, tagline, pulsing ring, spinner). Skipped with reduced motion.

### Fixed
- No white flash on launch: the splash and theme colours are now ember orange.

## 0.6.0 — 2026-12-16

### Added
- Crossword: a fourth game with about 1,400 original, neutral general-knowledge clues in 28 topics, stored on the device. Easy, Medium and Hard grids, built fresh each round.
- Help: HINT (shows a letter), CHECK (marks wrong letters), SHOW WORD and SHOW ALL (press three times). Topic and length shown with each clue.
- Trophies: Crossword, and No help.
- Landscape crossword layout; on a phone held upright the crossword turns sideways.

### Changed
- Nothing scrolls any more: the hub and every game fit one screen, with wide layouts in landscape and a shrink-to-fit safety net (`fit.js`).
- Hub shows four games in a 2x2 grid (or a two-column layout in landscape).

## 0.5.0 — 2026-12-16

### Changed
- New skin: dim warm sand instead of white, ember orange, raised 3D cards, tiles, buttons and dock (`skin.css`).
- New glossy icons (dock, daily, trophies, flame, Blanks meters) and drawn poster art for the three games.
- Both looks (orange / white) share the new dim palette.

### Fixed
- Puzzle, Scrabble and Blanks no longer overlap or clip when the browser is zoomed to 125% or more; the game scrolls instead.
- Hub poster art and trophy icons stay inside their cards on short screens.
- Puzzle path glow lines up with the tiles.

## 0.4.5 — 2026-12-15

### Changed
- White app on orange ground (flip in Settings → Colours).
- Rounded frame around the app; soft cards, dock, and play chrome.
- Three hub games first; difficulty after pick. Back sits inside the play card.

## 0.4.4 — 2026-12-14

### Changed
- Exact hub layout (Easy / Medium / Hard → Games sheet → Puzzle / Scrabble / Blanks).
- Fixed white + orange look; Settings is Sounds, Dictionary, and Erase only (no Theme).
- Hub scrolls inside the screen so the dock no longer covers content on short landscape.

### Fixed
- Dock vs hub overlap on 740×360 and the 1px trophy clip on desktop.

## 0.4.3 — 2026-11-30

### Fixed
- Service worker refuses to install unless the dictionary and game scripts are cached.
- Back during a Puzzle round ends it the same way Quit does, so the score is kept.
- Scrabble and Blanks “Play again” no longer stacks keyboard listeners.
- Hard Blanks only uses lengths that have words, and does not swap an 8-letter miss for a 7.
- Found-word list stays capped. High scores ignore junk stored values.
- Removed unused dictionary helpers, unused pill CSS, the duplicate `static/icons` set, and the unused word blocklist file.

## 0.4.2 — 2026-11-30

### Changed
- Simplified README in plain English and added hobbyist/AI disclaimer.

## 0.4.1 — 2026-11-17

### Changed
- Hub is a typographic stage with three posters (Puzzle, Scrabble, Blanks); Ladder and Guess removed.
- Play and start menus fill the window; Puzzle board scales with a found-words side rail.
- Blanks hub poster art uses W_R_D instead of C_A_T.

### Fixed
- Hard Blanks no longer fails when length 8 is chosen against the 4–7 common pool.
- Classic/Rush countdown catches up after the tab was hidden (wall-clock).
- Play root keeps `is-result` when remounting a finished round.
- Playwright stress selectors updated for `.poster` hub and Theme sheet.

## 0.4.0 — 2026-11-15

### Changed
- Stationery hub UI (peach lined paper in Light, cream settings cards, segmented Theme control).
- Stronger per-mode heroes and play chrome; mobile hub hides side previews on narrow cards.

### Fixed
- Help toggle no longer destroys the stationery Help button markup.
- Erase button label stays “Erase data” through arm/disarm.
- Classic/Rush timeout no longer counts as a hub “cleared” win.
- Featured Puzzle preview no longer hidden by the narrow-card container query.
- Mode cards no longer force cream backgrounds in dark mode.
- Erase theme reset relies on Theme.set("system") instead of stripping data-theme afterward.

## 0.3.9 — 2026-11-14

### Changed
- Version bump for GitHub Pages publish.

## 0.3.8 — 2026-11-14

### Added
- `apple-mobile-web-app-status-bar-style` set to `black` for a solid iOS home-screen status bar.

## 0.3.7 — 2026-11-13

### Changed
- Version bump for GitHub Pages publish (ENABLE1-only dictionary, review fixes, offensive-term scrub, credit link).

## 0.3.6 — 2026-11-13

### Changed
- Dictionary credit: ENABLE1 link only (no author names in the UI copy).

## 0.3.5 — 2026-11-13

### Changed
- Dictionary is ENABLE1 only (public domain). Removed the separate curated Word Puzzle common list; targets are ENABLE1 lengths 4–7.
- Disclaimer wording: public domain (not “open source”); summary says offensive terms only.

## 0.3.4 — 2026-11-13

### Changed
- Dictionary disclaimer now names the original sources: curated Seclusa Word Puzzle common list, and ENABLE1 (public domain) for the accept list.

## 0.3.3 — 2026-11-13

### Fixed
- Erase saved data resets theme/background in the UI (not only storage).
- Puzzle high scores no longer store 0-point rounds.
- Sample headers allow same-origin framing again for the Seclusa Games launcher.
- Theme boot also reads `wordplay.settings.theme` when the shared night-mode key is missing.
- Puzzle play HUD sets the mode label with `textContent`.

### Changed
- Filtered offensive and racist terms from the offline word list (41 removed from the accept list).
- Added dictionary source disclaimer in the hub, README, and INSTRUCTIONS.
- Erase clears only this app’s data keys; theme reset is explicit via Theme.set("system").

## 0.3.2 — 2026-11-13

### Changed
- Per-game start menus and play chrome use the same coloured hero theme as the hub cards.

## 0.3.1 — 2026-11-13

### Changed
- Hub polish: distinct coloured game cards with mini previews, hero panel, and roomier Settings layout.

## 0.3.0 — 2026-11-13

### Changed
- Rebuilt as a multi-mode offline PWA: **Puzzle** (Classic / Rush / Zen / Challenge), Ladder, Scrabble, Guess, and Blanks.
- Same GitHub Pages repo and icons as the previous Word Puzzle app.
- Child-friendly How to play lists on every game start menu.
- Guess uses clear Wordle colours; Guess/Blanks use on-screen keys on touch and the physical keyboard on desktop.
- Bee and Grid modes removed (overlap with Puzzle / Scrabble).
- GPL-3.0 footer with Made with ❤️ 🇬🇧.

## 0.1.1 — 2026-11-06

### Fixed
- A word submitted while `words.js` is still loading is scored only on the round that submitted it.
- Quitting Classic, Rush, or Challenge says "Round ended". A score of 0 is not stored. Zen still says "Round Complete".
- Settings hides Sounds, because this game has none, and lists the accent palettes the theme already applies.
- The service worker is registered once. `LICENSE` is precached, so the footer link works offline.
- `_headers` and `.htaccess` are present again. They match the document CSP, with `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`. GitHub Pages does not send them.

### Changed
- **One version for the whole app.** There is no `?v=` cache-buster. The version lives in `index.html` (`meta name="version"`) and `manifest.json`. The service worker names its cache from the manifest, and About shows that version.
- The footer source link points at the GitHub repository. The offline page links to the author's page.
- The high-score button says "Clear scores and progress", which is what it clears.

### Fixed
- **The service worker no longer deletes other caches on the origin.** Its activate sweep filtered on `k !== CACHE_NAME`, which matched *every* cache that wasn't its own — measurably, opening this game emptied the Seclusa Games launcher's offline cache from 24 entries to 0. It is now scoped to the `word-puzzle-` prefix.
- `words.js` is now requested with a plain URL and the service worker precaches it with a plain URL. The request used to be `?v=0.1.5` while the worker precached `?v=0.1.6`, so the precached dictionary never matched a single real request.
- Offline navigation now falls back to the cache when an intermediary (proxy, captive portal, CDN) returns an HTTP error page instead of failing at the network level. Previously the error page was served to the page as though it were the game.
- Cache lookups are scoped to this worker's own cache rather than searching every cache on the origin.
- `X-Frame-Options: SAMEORIGIN` instead of `DENY` (in both `_headers` and `.htaccess`). `DENY` made the game impossible to frame by the Seclusa Games launcher in production while looking fine under a plain file server.
- `connect-src` in `.htaccess` was `'self'` while `_headers` said `'none'`; the two host paths enforced different policies. Both are now `'none'`.
- `frame-src 'none'` and `frame-ancestors 'self'` in the header CSP. A same-origin page can frame the game. The game cannot frame anything else.
- Hub ← Games pill styled correctly (CSP blocked inline bridge CSS)

## 0.1.5 — 2026-09-29

### Changed
- App icon: single glowing **W** tile (aurora theme) replacing the old WORDS! grid.

## 0.1.4 — 2026-09-29

### Added
- Install App button (Chrome/Edge `beforeinstallprompt`).
- iOS / mobile-web-app meta tags for Add to Home Screen.

### Fixed
- Manifest installability: PNG 192/512 with separate `any` + `maskable` purposes, stable `id`, `start_url`/`scope` `./`.
- Service worker offline navigate falls back to cached `index.html` first.

## 0.1.3 — 2026-09-29

### Changed
- Menu fits one viewport: How to Play collapsed, denser chrome, Play + High Scores side-by-side.
- In-game site header hidden on all devices; HUD stays visible; grid sized to leftover height.

### Fixed
- Gameplay HUD / header no longer clipped off the top of the screen.

## 0.1.2 — 2026-09-28

### Added
- Vowel-clamped letter deal (≈30–40% vowels) with retuned Easy / Mixed / Hard pools.
- Streak bonus that actually adds points (from ×3).
- Aurora UI theme: glass cards, gradient brand, glowing Play CTA, motion with reduced-motion respect.
- README with features, privacy table, local play, and deploy notes.
- Footer version line (`v0.1.2`).

### Fixed
- `endGame` double-fire could award XP / scores twice (Zen End Round).
- Challenge result title said “Time’s Up!” with no timer.
- Timer warning style leaked into Zen / Challenge.
- MIXED double-J and HARD thin D / Q–U balance.

### Changed
- Clear All Data wipes scores, progress, and saved difficulty.
- Privacy copy: no third-party requests (same-origin assets only).

## 0.1.1 — 2026-09-28

### Added
- Initial privacy-first word puzzle PWA: Classic / Rush / Zen / Challenge, difficulty 1–100, Ruzzle-style bonuses, offline service worker, local high scores.
- Master-audit hardening: GET + same-origin SW, offline fallback, storage validation, CSP / header samples, Clear data affordance.
