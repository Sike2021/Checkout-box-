# Cricket Manager 26 Beta — Complete Technical & Functional Documentation Export

> **Audit Mode**: Strictly Read-Only Reverse-Documentation  
> **Project Root**: `/` (`tsconfig.json` excludes `node_modules`, `dist`, and legacy `src/`)  
> **Application Identity**: `Cricket manager 26 Beta` (`metadata.json`) / `sike's-cricket-manager-25` (`package.json`) / `Cricket Manager 26` (`vite.config.ts` PWA manifest)  
> **Document Deliverable**: Dual identical copy at `/CRICKET_MANAGER_COMPLETE_DOCUMENTATION.md` and `/public/CRICKET_MANAGER_COMPLETE_DOCUMENTATION.md`  
> **Integrity Notice**: No existing application file was modified, deleted, renamed, or redesigned during this audit. All bugs and discrepancies are reported verbatim without fixes.

---

## Table of Contents
1. [Complete Game Overview](#1-complete-game-overview)
2. [Full Feature Inventory](#2-full-feature-inventory)
3. [All Game Modes](#3-all-game-modes)
4. [Team Management](#4-team-management)
5. [Player Management](#5-player-management)
6. [Match Engine (Simulation Logic & Exact Formulas)](#6-match-engine-simulation-logic--exact-formulas)
7. [Tournament System](#7-tournament-system)
8. [Statistics & Records](#8-statistics--records)
9. [User Interface & Navigation](#9-user-interface--navigation)
10. [Settings & Persistence Keys](#10-settings--persistence-keys)
11. [PWA & Offline Functionality](#11-pwa--offline-functionality)
12. [Technical Architecture](#12-technical-architecture)
13. [Data Structures](#13-data-structures)
14. [Feature Interactions](#14-feature-interactions)
15. [Bugs, Contradictions & Limitations](#15-bugs-contradictions--limitations)
16. [Unverified Functionality](#16-unverified-functionality)
17. [Source-Code References](#17-source-code-references)
18. [Final Project Coverage Report](#18-final-project-coverage-report)
19. [Separate Legacy & Archive Section](#19-separate-legacy--archive-section)

---

## 1. Complete Game Overview

### 1.1 Game Identity & Concept
**Cricket Manager 26 Beta** is a single-player franchise cricket management and interactive live-match simulation web/PWA application built with React 19, TypeScript, Vite 6, Tailwind CSS v4, Three.js, Express 5, Firebase (optional cloud sync), and server-proxied Gemini AI (`@google/genai` Interactions API).

The player selects one of **8 franchises** (Kings, Stars, Sixers, Gladiators, Eagles, Hawks, Knights, Lions), manages squads, playing XIs, format-specific captains/vice-captains, budgets (`PKR 200 Cr` starting purse), player retentions, pre-auction Direct Signings (with per-format C/VC promises and contract clauses), Mega Auctions, an active Transfer Market, sponsorships, rivalries, dynamic news, a live in-game social network (**Sike Share**), interactive press conferences & fan polls, and multi-format domestic and global tournaments.

### 1.2 Main Objectives
- Build and manage a balanced 18–24 player franchise squad (max 15 National, max 9 Foreign) within the `PKR 200 Cr` salary cap.
- Compete across 4 domestic tournament formats per season (**The 6ixty / T10**, **Premier T20 League**, **Premier One-Day Cup / ODI**, **Premier First-Class Shield / 4-Day**) plus the **World League T20** (20 city teams).
- Win league titles, induct legends into the Hall of Fame, manage player development/aging, and maintain fan buzz/popularity through Sike Share and interactive Press Rooms.

### 1.3 Gameplay Structure
```
MAIN_MENU (New Career / Resume / Google Sign-In / Fullscreen / PWA Install / Wipe Save)
   └── TEAM_SELECTION (Choose 1 of 8 franchises)
          └── CAREER_HUB (Persistent shell with BottomNavBar + FloatingPressBuddy + Modals)
                 ├── Season 1 New Game → Mega Auction / Direct Signing (0/18 squad start)
                 ├── Regular Season (Schedule, Lineups, Standings, Transfers, News, Stats)
                 ├── Live Match (Interactive 3D Striker + 2D Tactical Broadcast + DRS + Walk-outs)
                 │      └── Post-Match (MatchResultScreen, MOM Ceremony, Highlights Theatre, Press Room)
                 ├── Fast Simulation (SimProgressModal: Take Me To My Match / Sim 1 / Format / Season)
                 ├── Pre-Semifinal Exchange Gate (zero-match player exchange modal before knockouts)
                 ├── End of Format (Awards, Team of Tournament, Format Switch / Trophy Celebration)
                 └── Season Transition Hub (Skill Progression, Hall of Fame, Retentions, World League T20, Next Season Auction)
```

### 1.4 Supported Platforms & Offline Capabilities
- **Web / Mobile PWA**: Responsive mobile-first layout (`viewport-fit`, standalone PWA manifest `"Cricket Manager 26"` / `"Cricket 26"`, `theme_color: "#0d051f"`).
- **Offline Capabilities**: Full offline gameplay via Workbox service worker precaching (`vite-plugin-pwa`), IndexedDB primary persistence (`CricketManagerDB`), `localStorage` fallback/preferences, device Web Speech API TTS commentary, Web Audio API procedural sound effects, and deterministic offline fallbacks for Press Room Q&A, Official Press Releases, Fan Polls, and Sike Share posts whenever `/api/gemini/*` is unreachable.

### 1.5 Branding / Nomenclature Notes
- `metadata.json`: `"Cricket manager 26 Beta"`
- `package.json`: `"name": "sike's-cricket-manager-25"`, `"version": "0.0.0"`
- `vite.config.ts` PWA manifest: `"name": "Cricket Manager 26"`, `"short_name": "Cricket 26"`
- Currency: Displayed in **PKR** (`formatPKR` and alias `formatINR = formatPKR` in `utils/franchiseEconomy.ts:79-91` both format `PKR X Cr` / `PKR Y L`).

---

## 2. Full Feature Inventory

Status legend:
- `Fully implemented` — Complete working code verified in active build graph.
- `Partially implemented` — Exists and wired, but missing sub-features, contains stubs/simplified math, or has known bugs.
- `UI only` — Interface present without real backing computation.
- `Planned` — Declared in types/docs/copy but not built/routed.
- `Broken` — Implemented with a mathematically broken rule or unreachable bug.
- `Unverified` — Runtime behavior could not be confirmed statically.

| Feature | Category | Description | Status | Evidence |
|---|---|---|---|---|
| Main Menu & Franchise Selection | Core UI | New Career, Resume, Google Sign-In, Fullscreen toggle, PWA Install, Wipe Save, 8-team picker | Fully implemented | `App.tsx`, `components/MainMenu.tsx`, `components/TeamSelection.tsx` |
| Career Hub Navigation Shell | Core UI | 5-tab BottomNavBar (`HOME`, `STANDINGS`, `FIXTURES`, `STATS`, `SETTINGS`), top back bar, animated Framer/Motion transitions | Fully implemented | `components/CareerHub.tsx:66-1112` |
| 5 Cricket Formats | Tournament | T10 (`The 6ixty`), T20 (`Premier T20 League`), ODI (`Premier One-Day Cup`), First-Class (`Premier First-Class Shield`), `World League T20` | Fully implemented | `types.ts`, `data.ts`, `utils/lineupManager.ts` |
| Fixed OVR Auction Base Price Tiers | Economy | Resets every season by OVR (`5 Cr` Marquee max 4, `2 Cr` Platinum, `1 Cr` Gold, `50L` Silver, `20L` Bronze); hard cap `40 Cr` | Fully implemented | `utils.ts`, `utils/franchiseEconomy.ts:18-24,137,181` |
| Realistic Season Value Growth | Economy | Performance (`+5..+10%` / `0%` / `-5%`) minus Age Penalty (`-8%/yr` at 32+, max `-40%`), clamped `[0.55, 1.10]` | Fully implemented | `utils.ts` (`computeRealisticGrowthMultiplier`) |
| Mega Auction Room & 8 Pools | Auction | Fresh Season 1 empty-squad start, 8 auction pools, AI franchise profiles, live bidding, log, `PressConferenceModal`, Sike Share reaction posts | Fully implemented | `components/AuctionRoom.tsx` (1942L), `utils/franchiseEconomy.ts` |
| Direct Signing Stage | Auction | Pre-auction negotiations (3 rounds), per-format Captain/VC offers (`captainFormats`/`viceCaptainFormats`), Guaranteed XI, batting slot, performance bonus, No-Trade, Brand Ambassador, optional rest | Fully implemented | `components/DirectSigningStage.tsx` (1221L), `utils/franchiseEconomy.ts` |
| Retention System | Economy | Max 5 National retained, 0 Foreign retained before Season 2+ Mega Auction | Fully implemented | `components/SeasonTransitionHub.tsx`, `components/AuctionRoom.tsx:117-119`, `data.ts` |
| Transfer Market (9 Tabs) | Transfers | Interested, Incoming, Outgoing, Negotiations, Other Teams' Interest, Completed, Rejected, Rumours, History, Free Agent Drawer, AI ticks, First-Match Deadline Gate | Fully implemented | `components/Transfers.tsx` (1249L), `utils/transferMarketEngine.ts` (1665L), `components/FirstMatchDeadlineModal.tsx` |
| Pre-Semifinal Exchange Modal | Transfers | Forces/allows exchanging 0-match players before knockout Semi-Finals | Fully implemented | `components/PreSemifinalExchangeModal.tsx`, `components/CareerHub.tsx:1215-1244` |
| Lineups & Playing XI (Drag & Drop) | Team Mgmt | `@hello-pangea/dnd` reorder, Auto-XI, WK/C/VC/OP assignments, format foreign XI caps | Fully implemented | `components/Lineups.tsx`, `utils/lineupManager.ts` (1098L) |
| Live Interactive 3D Striker Match | Match Engine | Three.js 3D stadium with 12 camera presets (6 Playing, 6 Broadcast), Follow-Ball toggle, `V` hotkey, timing grades, day/day-night/night lighting | Fully implemented | `components/LiveMatch3DStriker.tsx` (1584L), `utils/stadium3DEnvironment.ts`, `models/CricketPlayerRig.ts`, `models/CricketUmpireRig.ts`, `textures/cricketAssetTextures.ts` |
| Live Match Hub & Tactical Controls | Match Engine | Shot/delivery selection, batting/bowling strategies, exploit weakness, walk-out overlays, match commentary, over boxes, wagon wheel, Manhattan chart, scorecard, analysis | Fully implemented | `components/LiveMatchScreen.tsx` (3061L), `components/LiveMatchTacticalHub.tsx`, `components/BroadcastWalkoutOverlay.tsx`, `components/GameplanView.tsx` |
| DRS (Decision Review System) | Match Engine | 18% umpire error chance on LBW/caught-behind, UltraEdge + Ball Tracking verdict, 2 reviews/team, user prompt or AI auto-review | Fully implemented | `hooks/useLiveMatch.ts:1277-1322`, `components/DRSOverlay.tsx` |
| Super Over / Double Super Over | Match Engine | Triggered when `currentInning.score === target` (where `target = firstInning.score`); sudden-death coin flip if tied twice | Fully implemented | `hooks/useLiveMatch.ts:1704-1799` |
| Fast Match Simulator | Match Engine | Sim 1 Match, To My Match, Sim Format, Sim Season with live progress modal | Fully implemented | `hooks/useSimulation.ts` (1003L), `components/SimProgressModal.tsx` |
| Fast-Sim Standings & NRR | Tournament | Standings sorted by `points` only; `netRunRate`, `runsFor`, `runsAgainst`, `drawn` never updated in `updateStatsFromMatch` | Broken | `hooks/useSimulation.ts:117-123` |
| Rain Delays & DLS | Match Engine | Two conflicting `getMatchRainImpact` functions; fast-sim labels `(DLS Method)` without scaling target score | Partially implemented | `utils.ts:232`, `hooks/useSimulation.ts:10,499-504` |
| Balanced Batting-Order Scoring & Wickets | Match Engine | Order- & ball-age-aware wicket multipliers and middle/lower-order scoring boosts in both live and fast-sim engines | Fully implemented | `hooks/useSimulation.ts`, `hooks/useLiveMatch.ts` |
| Match Highlights Theatre (2D & 3D) | Match Engine | Multi-chapter replay (`toss`, `lineups`, `milestones`, `boundaries`, `wickets`, `chances`, `appeals`, `reviews`, `celebration`) | Partially implemented (synthesizes fake drops/DRS for simmed matches & mutates `inning.batting`) | `components/CricketHighlightsTheatre.tsx`, `components/CricketField2DHighlight.tsx`, `components/CricketField3DHighlight.tsx`, `utils/highlightEngine.ts:258-263,451-476` |
| MOM Ceremony & Celebrations | Match Engine | 3D/2D victory & trophy celebrations + Man of the Match presentation on user matches | Fully implemented | `components/MOMCeremonyModal.tsx`, `components/MatchCelebration3D.tsx`, `components/MatchCelebration2D.tsx`, `components/MatchResultScreen.tsx` |
| World League T20 | Tournament | 20 global city teams, 4 groups (A–D, 40 matches), QF1–4, SF1–2, Grand Final; accessed via SeasonTransitionHub | Partially implemented (NRR uses `played*20` approximation; `isUserTeam` left `false`) | `utils/worldLeague.ts` (685L), `components/WorldLeagueScreen.tsx` (966L), `utils/championsLeague.ts` (wrapper) |
| Awards, Hall of Fame & Team of Season | Progression | Season Awards, Top 10/Bottom 10 skill progression, Hall of Fame (4 inductees/season), Team of the Tournament selector | Fully implemented | `components/AwardsRecordsScreen.tsx`, `components/HallOfFameDisplay.tsx`, `components/TeamOfTheSeasonSelector.tsx`, `components/SkillProgressionView.tsx`, `utils/awardUtils.ts`, `utils/seasonEvaluation.ts` |
| Player Database & Editor Studio | Player Mgmt | Full searchable database, create/edit players, edit grounds & score limits, Jersey Editor (52 patterns, 12 brands, 4 collars) | Fully implemented | `components/PlayerDatabase.tsx`, `components/Editor.tsx`, `components/JerseyEditor.tsx`, `components/JerseySvg.tsx`, `components/CricketerPreview.tsx`, `utils/kitCatalog.ts` |
| Player Profile & Wagon Wheel Analytics | Stats | Career stats, Recharts visualizations, career wagon wheel, captaincy/vs-team/team-history analytics | Fully implemented | `components/PlayerProfile.tsx` (1700L), `utils/advancedStatsUtils.ts` (1566L), `utils/wagonWheelHelper.ts` |
| Shot Lab (`ShotSelectionWagonWheel`) | Match Engine | Standalone interactive length/line/zone shot compatibility & wagon wheel lab | Fully implemented | `components/ShotSelectionWagonWheel.tsx` (1787L), `utils/interactiveGameplayEngine.ts` (622L) |
| Sike Share Social Network | Social / AI | Living feed (0 starting followers), likes/reposts/polls/replies, hashtags, viral moments, leaderboard, Hall of Fame, Gemini multi-persona reactions + offline fallback | Fully implemented | `components/SikeShare.tsx` (1365L), `utils/sikeShareUtils.ts`, `geminiService.ts`, `server.ts` |
| Press Room (Live Q&A, Release, Fan Polls) | Press / AI | 2 modes (`LIVE_QA`, `PRESS_RELEASE`), persistent `pressMemory` (promises/buzz/briefings), Audience Player Polls (100%-normalized votes), Gemini + deterministic offline fallback | Fully implemented | `components/PressConferenceModal.tsx` (1062L), `geminiService.ts`, `server.ts` |
| Floating Press Companion (Press Buddy) | UI / Press | Movable floating shortcut to Press Room; 10 skins (`ball`, `bat`, `helmet`, `player`, `robo`, `bird`, `mic`, `flag`, `initial`, `name`), color/motion/size/custom initial & name settings | Fully implemented | `components/FloatingPressBuddy.tsx`, `utils/pressBuddyPrefs.ts`, `components/Settings.tsx:248-436` |
| Rivalries, Derbies & Dynamic News | Narrative | 11 mapped derbies, H2H tracking, duel stats (batter vs bowler/team, chasing vs setting, SR tempo tag), milestone-deduplicated dynamic news | Fully implemented | `utils/rivalryEngine.ts` (806L), `utils/dynamicNewsEngine.ts` (350L), `components/News.tsx` |
| Player Rankings (`calculatePlayerRankings`) | Stats | Exported stub returning unsorted identical arrays with hardcoded `teamName: "Team"` | UI only / Stub | `utils.ts:892-895` |
| Sponsorship Negotiation | Economy | `negotiateSponsorships` ignores popularity, hardcodes `BRANDS[0]`, `"Cup"`, `TV_CHANNELS[0]` | Partially implemented / Stub | `utils.ts:870-876`, `components/SponsorRoom.tsx` |
| Audio SFX / Music / Offline TTS | Audio | Web Audio procedural SFX & ambient chords + Web Speech API TTS commentary with voice/rate/pitch controls | Partially implemented (3 fragmented audio modules & mute keys) | `utils/soundManager.ts`, `utils/broadcastAudio.ts`, `components/LiveMatch2DCanvas.tsx` |
| IndexedDB + localStorage Persistence | Storage | Primary `CricketManagerDB` v1 (`saves` / `cricketManagerSave`) with synchronous `localStorage` backup & migration | Fully implemented | `utils/storage.ts`, `App.tsx` |
| Firebase Auth + Firestore Cloud Sync | Cloud | Google Popup Auth + Firestore autosave doc `/users/{userId}/saves/autosave` | Broken on updates (`createdAt == request.time` conflicts with immutable update rule) + 1 MiB doc risk | `services/firebase.ts`, `firestore.rules:40,54,65-67,77-79`, `firebase-blueprint.json` |
| PWA Install & Offline Service Worker | PWA | Auto-update SW, Workbox precache (12 MiB limit), Google Fonts CacheFirst, in-app install prompt, `cm26_sw_reloaded` reload guard | Fully implemented | `vite.config.ts`, `index.tsx`, `hooks/usePWAInstall.ts`, `components/PWAInstallPrompt.tsx`, `components/OfflineIndicator.tsx` |
| Legacy Direct Gemini Client (`services/geminiService.ts`) | AI (Unused) | Uses `process.env.API_KEY` + legacy model `gemini-3-flash-preview` client-side; zero imports in active app | Unused / Security Risk | `services/geminiService.ts` |
| Unrouted Screens (`CUSTOMIZATION`, `COMPARISON_SLOT_*`, `RETENTION`, `WORLD_LEAGUE`, `SIGNIFY_AI`) | Navigation | Declared in `CareerScreen` union but missing cases or aliased in `CareerHub.tsx` | Planned / Dead Routes | `types.ts:21`, `components/CareerHub.tsx:991-1075` |
| Orphaned Components (11 files) | Tech Debt | Present in `/components` but never imported by any active file | Unused / Legacy | See Section 9.4 |

---

## 3. All Game Modes

### 3.1 Domestic Multi-Format Career (4 Formats)
Defined via `Format` enum in `types.ts` and format rules in `utils/lineupManager.ts` / `data.ts`:
- **The 6ixty (`Format.T10`)**: 10 overs/innings, max 2 overs per bowler, max 5 foreign players in XI. *(Note: `generateLeagueSchedule` ignores `doubleRoundRobin` for `Format.T10`.)*
- **Premier T20 League (`Format.T20`)**: 20 overs/innings, max 4 overs per bowler, max 4 foreign players in XI.
- **Premier One-Day Cup (`Format.ODI`)**: 50 overs/innings, max 10 overs per bowler, max 3 foreign players in XI.
- **Premier First-Class Shield (`Format.SHIELD`)**: 90 overs/day format, 4-inning match structure, max 25 overs per bowler, max 3 foreign players in XI. *(Dashboard Play button displays `"Result"` tooltip noting First-Class produces tournament results directly.)*

### 3.2 World League T20 (`Format.WLT20`)
- 20 global city franchises (London, Sydney, Melbourne, Cape Town, Johannesburg, Auckland, Bridgetown, Kingston, Dubai, Toronto, Karachi, Lahore, Mumbai, Delhi, Colombo, Dhaka, Edinburgh, Amsterdam, Kathmandu, Dallas) with custom kits (`WORLD_CITY_KITS` in `utils/kitManager.ts:142-163`).
- 4 Groups (A–D, 5 teams/group = 40 group matches) → QF1–4 → SF1–2 → World Grand Final.
- 20 overs/innings, max 4 overs per bowler, max 4 foreign players in XI.
- Accessed through `SeasonTransitionHub` (`components/WorldLeagueScreen.tsx`); `utils/championsLeague.ts` is a compatibility re-export wrapper around `utils/worldLeague.ts`.

### 3.3 Live Interactive Match Mode
- Player plays ball-by-ball or auto-plays over/inning/match inside `LiveMatchScreen` with `LiveMatch3DStriker` (Three.js 3D renderer, 12 cameras) + `LiveMatchTacticalHub`.
- Supports batting strategy, bowling strategy, exploit weakness, delivery/length/line selection, shot timing, DRS reviews, walk-out stat cards, and Super Overs.

### 3.4 Fast Simulation Mode
- `SimProgressModal` offers `TAKE_ME_TO_MY_MATCH`, `SIM_1_MATCH`, `SIM_FORMAT`, and `SIM_SEASON` powered by `hooks/useSimulation.ts`.

### 3.5 Mega Auction, Retention & Direct Signing Mode
- Triggered automatically for fresh Season 1 careers (0/18 squad start, no retention) and seasonally via `SeasonTransitionHub` (Season 2+ allows retaining up to 5 National players before Direct Signing + 8-pool Mega Auction).

### 3.6 Shot Lab (Tactical Sandbox)
- Standalone interactive screen (`SHOT_SELECTION` → `ShotSelectionWagonWheel.tsx`) testing delivery length/line/zone vs batter stance and fielder angles.

---

## 4. Team Management

- **8 Franchises (`team1`–`team8`)** in `data.ts`: Kings, Stars, Sixers, Gladiators, Eagles, Hawks, Knights, Lions.
- **Starting Purse**: `PKR 200 Cr` (`FRANCHISE_STARTING_PURSE_CR = 200` in `utils/franchiseEconomy.ts:24`).
- **Squad Limits**:
  - Min squad: `18` (`FRANCHISE_MIN_SQUAD`)
  - Max squad: `24` (`FRANCHISE_MAX_SQUAD`)
  - Max National: `15` (`FRANCHISE_MAX_NATIONAL`)
  - Max Foreign: `9` (`FRANCHISE_MAX_FOREIGN`)
- **Retention Rules**: Max `5` National players, `0` Foreign players (`MAX_RETAINED_NATIONAL_PLAYERS = 5`).
- **Direct Signing Quotas**: Max `3` National (`DIRECT_SIGN_MAX_NATIONAL`), max `2` Foreign (`DIRECT_SIGN_MAX_FOREIGN`).
- **Playing XI & Leadership** (`components/Lineups.tsx`, `utils/lineupManager.ts`):
  - Drag-and-drop batting order via `@hello-pangea/dnd`.
  - Per-format Captain (`captains[format]`) and Vice-Captain (`viceCaptains[format]`).
  - Automatic captain/VC assignment post-auction (`autoAssignTeamCaptainsAndViceCaptains` in `utils/inactivePlayerStats.ts:424-475`) using:
    `leadershipScore = topSkill * 0.6 + form * 0.25 + ageBonus (10 if 24..34 else 5) + roleBonus (AR:6, BT:4, else:2)`.
    *(Limitation: only checks legacy `contractClauses.rolePromise`, not per-format `captainFormats`/`viceCaptainFormats`!)*
  - Match Day injury & optional workload rest guard (`CareerHub.tsx:1158-1171`) blocks match launch if any selected XI player is injured or has `contractClauses.restMatchesRemaining > 0`.
- **Kit & Identity Customization** (`components/JerseyEditor.tsx`, `utils/kitCatalog.ts`, `utils/kitManager.ts`):
  - **52 jersey patterns** across 5 categories (`Classic`, `Stripes`, `Chevrons`, `Geometric`, `Modern`).
  - **12 sponsor/gear brands** (`SIKE SPORTS GROUP`, `SigNify Study`, `Sike's Gold Trading`, `Sike's Games`, `Sike Teacher`, `Sikandar Ali Studios`, `SigNify AI`, `Sike`, `Malik`, `Flower`, `Kestrel`, `Vortex`).
  - **4 collar styles** (`vneck`, `polo`, `crew`, `mandarin`), **20 color swatches**, per-format kit pairs (`FormatKitPair`).
- **Team Records & H2H**: Calculated dynamically from enriched match logs (`utils/advancedStatsUtils.ts`).
- **Foreign Player Restrictions** (`utils/foreignPlayerSystem.ts` & `utils/franchiseEconomy.ts`):
  - Draft pool shortlist selects exactly `100` foreign players (`99` from major eligible nations + `1` Associate).
  - **India and Afghanistan** are strictly restricted (`initialLimit: 0`, cannot enter draft/auction).
  - *(Contradiction: `franchiseEconomy.ts` `ELIGIBLE_MAJOR_FOREIGN_NATIONS` omits `New Zealand` and `Ireland`, whereas `foreignPlayerSystem.ts` includes both in `TEST_NATIONS` with limit `10`.)*

---

## 5. Player Management

### 5.1 Player Pool Composition
- Core players in `data.ts` + parsed extra players via `utils/playerRegistry.ts`:
  - `utils/playerRegistry.ts`: **124** raw entries (`RAW_DATA_INTERNATIONAL`, `RAW_DATA_SPINNERS`, `RAW_DATA_ALLROUNDERS`, `RAW_DATA_WK`, `RAW_DATA_FAST`, `RAW_DATA_BT`).
  - `utils/internationalRosterPart1.ts`: **124** entries (WI, SL, SA, EN, AU, NZ; attributes capped at 69).
  - `utils/internationalRosterPart2.ts`: **220** entries (India, Netherlands, Scotland, USA, Nepal, Namibia, Oman, Canada, UAE, Bangladesh, Afghanistan, Ireland, Zimbabwe; attributes capped at 69).
  - Total raw entries across the 3 registry modules: **468** (plus baseline players in `data.ts`).

### 5.2 Attributes, Roles & Handedness
- **Roles (`PlayerRole`)**: `BT` (Batsman), `WK` (Wicket-Keeper), `AR` (All-Rounder), `BL` (Fast Bowler), `SB` (Spin Bowler).
- **Styles (`BattingStyle`)**: `A` (Aggressive), `D` (Defensive), `N` (Neutral), `NA`.
- **Bowling Sub-Types (`BowlingSubType`)**: `ls`, `os`, `lals`, `laos`, `lac`, `mv`, `fb`, `fbs`, `m`.
- **9 Batting Stances (`utils/broadcastEngineTypes.ts:48-57`)**: `Classic Orthodox`, `Tall Upright`, `Deep Crouch`, `Open-Chest Power`, `High-Backlift Aggressive`, `Wide-Base Anchor`, `Closed-Off Technical`, `Trigger-Step Shuffle`, `Unorthodox Front-On`.
- **Special Flags**: `isOpener`, `isFinisher`, `isPowerHitter`, `isForeign`, `weaknesses: BowlingSubType[]`.
- **Face Customization (`utils/faceManager.ts`)**: 8 skin tones, 6 hair colors, 8 hair styles, 5 beard styles, 4 eye colors, 5 headgear options, 8 regional presets.

### 5.3 Fixed OVR Base Price Tiers & Realistic Growth (`utils.ts`, `utils/franchiseEconomy.ts`)
- **Hard Cap**: `MAX_PLAYER_PRICE_CR = 40` (`PKR 40 Cr`).
- **Marquee Limit**: `MARQUEE_MAX_PLAYERS = 4` (top 4 players overall with `OVR >= 90`).
- **Base Price Tiers (Reset Every Season — Never Compounded)**:
  - `MARQUEE` (top 4 with `OVR >= 90`): **`5.0 Cr`**
  - `PLATINUM` (`OVR 82–89`, or remaining `>= 90`): **`2.0 Cr`**
  - `GOLD` (`OVR 75–81`): **`1.0 Cr`**
  - `SILVER` (`OVR 68–74`): **`0.5 Cr` (`50 Lac`)**
  - `BRONZE` (`OVR < 68`): **`0.2 Cr` (`20 Lac`)**
- **Realistic Season Growth Multiplier (`computeRealisticGrowthMultiplier`)**:
  - Performance factor:
    - `perf >= 75`: `+5%` to `+10%`
    - `50 <= perf < 75`: `0%`
    - `perf < 50`: `-5%`
  - Age penalty:
    - `age 28–31`: `0%`
    - `age >= 32`: `-8%` per year over 31 (capped at `-40%`)
  - Clamped to **`[0.55, 1.10]`**.
- **Market Price Anchors (`getPlayerMarketPrice`, before bonuses & growth)**:
  - Marquee: `26–33 Cr` | Platinum: `16–29 Cr` | Gold: `4.5–11 Cr` | Silver: `1.1–3.3 Cr` | Bronze: `0.25–0.90 Cr`
  - Bonuses applied for `AR` / `PowerHitter` / `Finisher` / Death Bowler; clamped `[basePrice, 40]`.
- **Direct Signing Asking Price (`getDirectSigningAskingPrice`)**:
  - Floor: `8.0 Cr` (`OVR >= 82`), `3.0 Cr` (`>= 75`), `1.0 Cr` (`>= 68`), `0.2 Cr` (`< 68`).
  - `perfPremium`: `1.12` / `1.05` / `1.0`.
  - `roleDemand`: `1.18` / `1.14` / `1.10` / `1.05`.
  - Hard-capped at **`40 Cr`**.

### 5.4 Season Progression & Inactive Player Stats
- **Composite Evaluation (`utils/seasonEvaluation.ts`)**: Scores players `0–100` (`S+` `>= 92` down to `D` `< 42`).
- **Skill Progression (`utils/awardUtils.ts`)**: Top 10 performers per role gain skills / Bottom 10 lose skills (Batters & Bowlers `±1..±2`; All-Rounders `±1..±3` in both batting & bowling skills).
- **Inactive Player Auto-Simulation (`utils/inactivePlayerStats.ts:8-418`)**: Any player with `0` matches in a format at season end receives synthetic 5-match baseline stats calibrated to `batSkill`, `bowlSkill`, `form`, and `style`.

### 5.5 Contracts & Clauses (Direct Signing)
- `DirectSigningExtraClauses` (`components/DirectSigningStage.tsx:48-56`):
  - `formatRolePromises`: Per-format `CAPTAIN` / `VICE_CAPTAIN` / `NONE` across `T20`, `ODI`, `T10`, `SHIELD`.
  - `guaranteedXI`, `battingSlotGuarantee` (`'NONE' | 'TOP_ORDER' | 'MIDDLE_ORDER'`), `performanceBonusCr`, `noTradeClause`, `brandAmbassador`, `extraClauses: string[]`.
  - Optional workload rest (`restMatchesRemaining`).

---

## 6. Match Engine (Simulation Logic & Exact Formulas)

The application has **two parallel simulation engines** (`hooks/useSimulation.ts` for fast-sim and `hooks/useLiveMatch.ts` + `utils/broadcastEngineData.ts` for live matches) plus a **shot-physics helper** (`utils/interactiveGameplayEngine.ts`).

### 6.1 Fast Simulation Engine (`hooks/useSimulation.ts`)
- **Base Run/Dot Outcome Probabilities** (before skill, position, aggression modifiers):
  - Default: `0: 0.32, 1: 0.40, 2: 0.08, 3: 0.02, 4: 0.12, 6: 0.06`
  - T20: `0: 0.30, 1: 0.40, 2: 0.08, 3: 0.02, 4: 0.12, 6: 0.08`
  - ODI: `0: 0.35, 1: 0.42, 2: 0.09, 3: 0.02, 4: 0.08, 6: 0.04`
  - First-Class (`SHIELD`): `0: 0.70, 1: 0.22, 2: 0.03, 3: 0.01, 4: 0.04, 6: 0.00`
- **Batting-Order & Ball-Age Wicket Multipliers** (shared design across fast-sim & live):
  - Openers (`#1–2`): `1.24x` (`< 12` balls, new-ball pace) / `1.10x` / `1.12x` / `0.92x` (`>= 20` balls, settled).
  - Middle order (`#3–6`): `0.78x – 0.90x` (more resilient than before to prevent quick collapses).
  - Lower order (`#7–9`): `0.80x – 0.86x` (`0.90x` at `>= 8` balls).
  - Tailenders (`#10–11`): `0.96x – 1.05x`.
  - Early crisis guard: `0.85x` after `3+` early wickets.
  - Final wicket probability clamped to **`[0.012, 0.26]`**.
- **Pitch Modifiers**: Loaded from `PITCH_MODIFIERS` in `data.ts` across 7 grounds (`HCG`, `KCG`, `SG`, `TG`, `LWG`, `HGG`, `MCG`).

### 6.2 Live Match Engine (`hooks/useLiveMatch.ts`, 2,792 lines)
- **Target Semantics (Verified)**: `newState.target = currentInning.score` (lines 429, 1647, 2314) — i.e., **the first-inning score to beat**, NOT `score + 1`.
  - Win: `currentInning.score > target` (margin = `10 - wickets` wickets).
  - Tie: `currentInning.score === target` → launches **Super Over** (`while (sBalls < 6 && sWkts < 2)`). If tied again → sudden-death Double Super Over (50/50 `Math.random() > 0.5`).
  - Loss: `target - currentInning.score` runs.
- **Super Over Formula (`hooks/useLiveMatch.ts:1739-1763`)**:
  - `aggFactor = 1.45`
  - `wProbability = clamp(0.16 + (bowlSkill * activeBowlerForm - bSkill * activeStrikerForm) / 400, 0.05, 0.40)`
  - Runs (if not wicket): `0` (`< 0.28`), `1` (`< 0.52`), `2` (`< 0.65`), `4` (`< 0.86`), `6` (`>= 0.86`).
- **DRS Logic (`hooks/useLiveMatch.ts:1280-1322`)**:
  - Triggers on `lbw` or `caught_keeper` dismissals if reviewing team has `> 0` reviews (default `2`) and not in full inning/match auto-sim.
  - Umpire error probability: `isFaulty = Math.random() < 0.18` (18%).
  - If `isFaulty`: LBW shows `OUTSIDE_LEG` / `MISSING`, Caught Behind shows `hasEdge: false`, verdict `OVERTURNED`, review **retained**.
  - User batting team: pauses auto-play and shows `pendingDrsOpportunity`; AI team challenges if `isFaulty || Math.random() < 0.22`.
- **Bowler Rotation**: `selectRealisticNextBowler` respects format max overs/bowler and prevents consecutive overs.
- **Interactive 2D/3D Delivery Resolution (`utils/broadcastEngineData.ts`, `utils/interactiveGameplayEngine.ts`)**:
  - 9 deliveries: `INSWINGER`, `OUTSWINGER`, `SEAM_UP`, `YORKER`, `BOUNCER`, `SLOWER`, `OFF_BREAK`, `LEG_BREAK`, `ARM_BALL`.
  - 7 pitch profiles: `BALANCED_SPORTING`, `ACTION_TRACK_50M`, `GREEN_TOP`, `DUSTY_SPINNER`, `BATTING_PARADISE`, `DEAD_SLOW`, `CRACKED_WORN`.
  - 7 weather conditions: `SUNNY`, `OVERCAST`, `HUMID`, `DRY`, `LIGHT_DRIZZLE`, `HEAVY_RAIN`, `BAD_LIGHT`.
  - 3 time-of-day modes: `DAY`, `DAY_NIGHT`, `NIGHT` → computes `LightPhase` (`MORNING`, `DAY`, `TWILIGHT`, `NIGHT`).
  - Fielder angle computed via `getFielderAngle` from batter crease `(200, 225)`.
  - Shot compatibility matrix (`yorker`/`short`/`full`/`good`); fatal error chance `0.75 - skillAdvantage * 0.3`; direct-at-fielder catch/stop threshold `< 14°`.
  - 10 tactical fielding presets in `data/fieldingPresets.ts`.

### 6.3 3D Rendering Pipeline (`components/LiveMatch3DStriker.tsx` + `utils/stadium3DEnvironment.ts` + `models/` + `textures/`)
- Uses `three ^0.186.0` with `CricketPlayerRig.ts` (1,234L articulated player skeleton, bat brands `KOOKABURRA`/`MRF`/`GRAY_NICOLLS`/`SG`, batting/bowling/keeper/fielder stances) and `CricketUmpireRig.ts` (596L, 6 signals).
- Procedural canvas textures in `textures/cricketAssetTextures.ts` (`TEAM_PRESETS` + `UMPIRE_PRESETS` + 1024×1024 jersey textures).
- **12 Selectable 3D Camera Presets** (`CAMERA_PRESETS_3D` in `LiveMatch3DStriker.tsx:80-95`):
  - **6 Playing**: `STRIKER` (FOV 48), `BATTER_HELMET` (58), `BOWLER_RUN` (46), `KEEPER` (50), `NON_STRIKER` (46), `SLIP_CORDON` (44).
  - **6 Broadcast**: `BROADCAST_END` (38), `SIDE_SQUARE` (42), `STUMP_CAM` (62), `SPIDERCAM` (46, tracks ball), `DEEP_BOUNDARY` (36, tracks ball), `FULL_STADIUM` (48).
  - Hotkey `V` cycles presets; optional `Follow` ball override toggle.
- **Venue Themes (`utils/stadium3DEnvironment.ts`)**: Custom grass mowing patterns (`stripes`, `rings`, `checker`, `diagonal`), roof styles (`cantilever`, `arch`, `pavilion`, `gantry`, `terrace`, `heritage`, `modern`), and skylines (`floodlights`, `trees`, `lake`, `mosque`, `city`) for all 7 domestic grounds (`HCG`, `KCG`, `SG`, `TG`, `LWG`, `HGG`, `MCG`) plus deterministic hash fallback for World League stadiums.

### 6.4 Match Highlights Engine (`utils/highlightEngine.ts`)
- Builds `MatchHighlightsPackage` chapters: `toss`, `lineups`, `milestones`, `boundaries`, `wickets`, `chances`, `appeals`, `reviews`, `celebration`.
- Rendered via `CricketHighlightsTheatre.tsx` (supports both `CricketField2DHighlight` and `CricketField3DHighlight`, plus `MatchCelebration2D` and `MatchCelebration3D`).
- *(See Section 15 for in-place mutation and synthetic DRS/drop bugs.)*

### 6.5 AI Commentary & Press Backend (`server.ts`, `geminiService.ts`)
- Express 5 server on port `3000`:
  - `MODEL = 'gemini-4-hydrogen'`
  - `FAST_MODEL = 'gemini-3.5-flash-lite'`
  - Uses `ai.interactions.create` (`store: false`, 24s timeout in `createFastJsonInteraction`).
- Endpoints:
  - `GET /api/health`
  - `POST /api/gemini/text`
  - `POST /api/gemini/chat-stream` (SSE)
  - `POST /api/gemini/press-conference` (modes: `START_QA`, `EVALUATE_QA`, `PLAYER_POLL`, `OPENING`, `REACT`)
  - `POST /api/gemini/press-release`
  - `POST /api/gemini/sike-share` (`POST_REPLY` or 4-persona reaction feed)
- Client `geminiService.ts` wraps every endpoint with fetch timeout + full deterministic offline fallback.

---

## 7. Tournament System

- **Schedule Generator (`utils.ts`)**: Round-robin fixtures + knockout placeholders (`1st`, `2nd`, `3rd`, `4th`, `SF1`, `SF2`, `Final`) resolved dynamically at match time in `Dashboard.tsx:100-120` and `CareerHub.tsx:1055-1069`.
- **Seasonal Calendar Display (`Dashboard.tsx:161-171`)**:
  - Odd seasons: T10 (`1–20 Apr`), T20 (`8 May–15 Jun`), ODI (`25 Jun–30 Jul`), Shield (`3 Aug–30 Sep`).
  - Even seasons: T10 (`10–30 Oct`), T20 (`6 Nov–15 Dec`), ODI (`25 Dec–1 Feb`), Shield (`5 Feb–30 Mar`).
- **Pre-Semifinal Exchange Window**: Modal gate before knockouts (`PreSemifinalExchangeModal.tsx`).
- **End of Format (`EndOfFormatScreen.tsx`)**: Trophy celebration, switch to next format, or trigger End of Season.
- **Season Transition Hub (`SeasonTransitionHub.tsx`)**: Houses Hall of Fame, Skill Progression, Team of the Tournament, World League T20 entry, Transfers window, Retentions, and transition to next season's Auction.
- **Tournament Restarter (`Settings.tsx:598-672`, `Dashboard.tsx:67-95`)**: Can reset any single format or ALL formats to Match Day 1.
- **World League T20 (`utils/worldLeague.ts`)**: 20 city teams, 4 groups (A–D, 5 teams/group), 40 group matches, QF1–4, SF1–2, Grand Final.

---

## 8. Statistics & Records

- **Player Stats (`PlayerStats` in `types.ts:23-53`)**:
  - Per-format totals (`matches`, `inningsBatting`, `inningsBowling`, `runs`, `highestScore`, `average`, `strikeRate`, `ballsFaced`, `dismissals`, `hundreds`, `fifties`, `thirties`, `fours`, `sixes`, `fastestFifty`, `fastestHundred`, `wickets`, `economy`, `bestBowling`, `bowlingAverage`, `ballsBowled`, `runsConceded`, `threeWicketHauls`, `fiveWicketHauls`, `catches`, `runOuts`, `manOfTheMatchAwards`).
  - Phase breakdowns (`pp` Powerplay, `mo` Middle Overs, `do` Death Overs) for both batting and bowling.
  - Batting-position breakdowns (`positionStats`).
- **Advanced Analytics (`utils/advancedStatsUtils.ts`, 1,566L)**:
  - `getAllEnrichedMatches`
  - `calculatePlayerCaptaincyRecords`
  - `calculatePlayerVsTeamRecords`
  - `calculatePlayerTeamHistory`
  - `calculateTeamHeadToHead`
  - `calculateBestPlayersAgainstTeam`
  - `calculatePlayerVsPlayerMatchup`
  - `calculateTeamRecords`
  - `calculateAllTimeRecords`
- **Rivalry & Duel Telemetry (`utils/rivalryEngine.ts`, 806L)**:
  - `getMatchRivalryInfo` (11 named derbies + dynamic H2H/table position labels).
  - `DuelMatchupStats`: Batter vs Bowler H2H, Batter vs Team, Bowler vs Team, Chasing vs Setting splits, Tempo tags (`BLISTERING SR`, `HIGH SR`, `BALANCED`, `LOW SR ANCHOR`).
- **Wagon Wheel (`utils/wagonWheelHelper.ts`)**: 8 sectors (`third_man`, `point`, `cover`, `mid_off`, `mid_on`, `mid_wicket`, `square_leg`, `fine_leg`), off-side vs on-side percentages, synthetic career wheel & fallback over-synthesis (`ensureInningDeliveriesAndOvers`).
- **Charts**: `recharts ^3.8.1` used in `PlayerProfile.tsx` (Manhattan/comparison charts across views).

---

## 9. User Interface & Navigation

### 9.1 Design System & Fonts (`index.html`, `index.css`)
- Tailwind CSS **v4.3.5** via `@tailwindcss/vite` (`@import "tailwindcss";` in `index.css`).
- Fonts: `Plus Jakarta Sans` (body), `Barlow Condensed` (`.font-broadcast`), `JetBrains Mono` (`.font-mono-tab`).
- Light / Dark theme via `html.dark` class and `--cm-*` CSS variables.

### 9.2 Complete `CareerScreen` Route Map (29 Defined in `types.ts:21`)
| Route | Rendered Component | Status |
|---|---|---|
| `DASHBOARD` | `Dashboard` | Active |
| `LEAGUES` | `Standings` | Active |
| `SCHEDULE` | `Schedule` | Active |
| `LINEUPS` | `Lineups` | Active |
| `EDITOR` | `Editor` | Active |
| `PLAYER_DATABASE` | `PlayerDatabase` | Active |
| `NEWS` | `News` | Active |
| `STATS` | `Stats` | Active |
| `SETTINGS` | `Settings` | Active |
| `PLAYER_PROFILE` | `PlayerProfile` | Active |
| `MATCH_RESULT` | `MatchResultScreen` | Active |
| `FORWARD_RESULTS` | `ForwardResultsScreen` | Active |
| `AWARDS_RECORDS` | `AwardsAndRecordsScreen` | Active |
| `END_OF_FORMAT` | `EndOfFormatScreen` | Active |
| `SEASON_TRANSITION` | `SeasonTransitionHub` | Active |
| `TRANSFERS` | `Transfers` | Active |
| `COMPARISON` | `ComparisonScreen` | Active |
| `SPONSOR_ROOM` | `SponsorRoom` | Active |
| `SIKE_SHARE` | `SikeShare` | Active |
| `AUCTION_ROOM` | `AuctionRoom` | Active |
| `SHOT_SELECTION` | `ShotSelectionWagonWheel` | Active |
| `LIVE_MATCH` | `LiveMatchScreen` | Active |
| `SIGNIFY_AI` | Aliased to `Dashboard` | Redirected / Dead (`SignifyAI.tsx` orphaned) |
| `CHAMPIONS_LEAGUE` | Aliased to `SeasonTransitionHub` | Redirected (`ChampionsLeagueScreen.tsx` imported in `CareerHub.tsx:39` but never rendered) |
| `CUSTOMIZATION` | Falls through to `default: Coming Soon` | Unrouted (`CustomizationHub.tsx` orphaned) |
| `RETENTION` | Falls through to `default: Coming Soon` | Unrouted (handled inside `AuctionRoom`/`SeasonTransitionHub`) |
| `WORLD_LEAGUE` | Falls through to `default: Coming Soon` | Unrouted (rendered via `SeasonTransitionHub`) |
| `SELECT_PLAYER_FOR_COMPARISON_SLOT_1` | Falls through to `default: Coming Soon` | Unrouted |
| `SELECT_PLAYER_FOR_COMPARISON_SLOT_2` | Falls through to `default: Coming Soon` | Unrouted |

### 9.3 Persistent Global UI Elements
- `BottomNavBar` (hidden during `LIVE_MATCH`).
- Top Back Bar (hidden on root tabs via `HIDE_TOP_BACK_BAR`).
- `FloatingPressBuddy` (10 customizable skins: `ball`, `bat`, `helmet`, `player`, `robo`, `bird`, `mic`, `flag`, `initial`, `name`; 6 colors; `drift`/`float`/`still` motion; `sm`/`md`/`lg` size; opens quick `PressConferenceModal`).
- `PWAInstallPrompt` & `OfflineIndicator`.
- Global modals in `CareerHub.tsx`: `SimProgressModal`, `MatchDayModal`, `FirstMatchDeadlineModal`, `PreSemifinalExchangeModal`, `PressConferenceModal`.

### 9.4 Component Wiring Status (75 Active Files in `/components`)
- **64 components imported/wired** into the active app tree (including `App.tsx` and `index.tsx` roots: `CareerHub`, `MainMenu`, `TeamSelection`, `ErrorBoundary`, `FirebaseProvider`, `OfflineIndicator`).
- **11 truly unimported (orphaned) components** in `/components`:
  1. `AndroidCricketEngine.tsx` (714L, Three.js)
  2. `Assistant.tsx` (99L, AI)
  3. `CommonUI.tsx` (50L)
  4. `CustomizationHub.tsx` (190L)
  5. `DRSModal.tsx` (273L — holds sole import of `HawkEyeVisual.tsx`, making it transitively unused)
  6. `LiveMatch3DStadium.tsx` (3,900L, Three.js — holds sole import of `LiveMatch2DCanvas.tsx` [2,238L] and is one of two importers of `PlayerKitShowcaseModal.tsx` [823L]; active live match uses `LiveMatch3DStriker.tsx` instead!)
  7. `LiveMatchTacticalControls.tsx` (979L)
  8. `MatchHighlightsModal.tsx` (42L)
  9. `PlayerCard.tsx` (77L)
  10. `SignifyAI.tsx` (605L, AI)
  11. `TacticsVisualsGuideModal.tsx` (359L)

---

## 10. Settings & Persistence Keys

### 10.1 Settings Screen Controls (`components/Settings.tsx`)
- **Google Account**: Sign In / Sign Out (Firebase Auth popup).
- **Appearance Theme**: Light / Dark toggle.
- **Match Day Pop-up**: ON / OFF toggle (pre-match graphic, weather & Condition Playing XI gate).
- **Floating Press Companion**: ON / OFF toggle, 10 skin styles, custom initial (1–2 chars), custom label (up to 16 chars), 6 accent colors, motion (`drift` / `float` / `still`), size (`sm` / `md` / `lg`).
- **Audio Effects & Music**: SFX ON/OFF + 7 test buttons (`stroke`, `bowled`, `catch`, `four`, `six`, `fifty`, `hundred`), Background Music ON/OFF.
- **Offline Device TTS Reader**: ON/OFF, system voice selector, speed slider (`0.7x–2.0x`), pitch slider (`0.6–1.5`), Test button.
- **Tournament Restarter**: Reset T10 / T20 / ODI / Shield individually or ALL formats.
- **Save Actions**: Sync Save, Load Save, Exit to Main Menu (`window.location.reload()`), Danger Zone Delete All Data (`localStorage.clear()`).

### 10.2 Complete Storage Key Registry
| Store | Key Name | Purpose | Source |
|---|---|---|---|
| IndexedDB | `CricketManagerDB` v1 / store `saves` / key `cricketManagerSave` | Primary game save persistence | `utils/storage.ts` |
| `localStorage` | `cricketManagerSave` | Sync backup & migration fallback | `utils/storage.ts`, `components/ErrorBoundary.tsx` |
| `localStorage` | `cricketManagerTheme` | `'light' \| 'dark'` UI theme | `App.tsx:83,103` |
| `localStorage` | `psl_press_buddy_prefs_v1` | JSON prefs for Floating Press Buddy | `utils/pressBuddyPrefs.ts:26` |
| `localStorage` | `cm26_show_matchday_popup` | Pre-match popup toggle (`'true' \| 'false'`) | `utils/broadcastUtils.ts:200` |
| `localStorage` | `disable_after_match_highlights` | Disable post-match highlights (`'true' \| 'false'`) | `components/MatchResultScreen.tsx:152`, `components/MatchHighlights.tsx:38` |
| `localStorage` | `cricket_sfx_enabled` | `soundManager` SFX toggle | `utils/soundManager.ts:37` |
| `localStorage` | `cricket_music_enabled` | `soundManager` ambient music toggle | `utils/soundManager.ts:38` |
| `localStorage` | `cricket_tts_enabled` | Web Speech TTS toggle | `utils/soundManager.ts:39` |
| `localStorage` | `cricket_tts_volume` | TTS volume float | `utils/soundManager.ts:40` |
| `localStorage` | `cricket_tts_rate` | TTS speech rate float | `utils/soundManager.ts:41` |
| `localStorage` | `cricket_tts_pitch` | TTS pitch float | `utils/soundManager.ts:42` |
| `localStorage` | `cricket_tts_voice` | TTS voice name | `utils/soundManager.ts:43` |
| `localStorage` | `cricket_sfx_muted` | Separate `broadcastAudio` mute flag | `utils/broadcastAudio.ts:8,34` |
| `localStorage` | `cricket_2d_sfx_muted` | Separate `LiveMatchScreen` 2D mute flag | `components/LiveMatchScreen.tsx:535,651` |
| `localStorage` | `cricket_auto_reel_enabled` | Post-ball auto reel toggle | `components/LiveMatchScreen.tsx:528,692` |
| `sessionStorage` | `cm26_sw_reloaded` | Once-per-session SW `controllerchange` reload guard | `index.tsx:39-40` |
| Firestore | `/users/{userId}` & `/users/{userId}/saves/autosave` | Cloud backup save (DB `ai-studio-68411688-4d4d-4f81-b3da-6d3d05bc8511`) | `services/firebase.ts`, `firebase-applet-config.json` |

---

## 11. PWA & Offline Functionality

- **Config (`vite.config.ts`)**: `vite-plugin-pwa ^2.0.0`, `registerType: 'autoUpdate'`, `clientsClaim: true`, `skipWaiting: true`, `devOptions: { enabled: true, type: 'module' }`, `maximumFileSizeToCacheInBytes: 12 MiB`, `navigateFallback: '/index.html'`.
- **Manifest**: `name: "Cricket Manager 26"`, `short_name: "Cricket 26"`, `theme_color: "#0d051f"`, `display: "standalone"`, `start_url: "/"`, shortcut `/?screen=PLAY_MATCH`.
- **Workbox Precaching**: `**/*.{js,css,html,ico,svg,woff,woff2}`, `sprites/*.png`, `pwa-*.png`, `apple-touch-icon.png`; explicitly ignores `**/assets/aistudio/**`.
- **Runtime Caching**: `CacheFirst` (1 year TTL, max 10 entries each) for `fonts.googleapis.com` and `fonts.gstatic.com`.
- **Runtime Guards (`index.tsx`)**: Polyfills `CanvasRenderingContext2D.prototype.roundRect`; reloads once on service worker `controllerchange` guarded by `sessionStorage['cm26_sw_reloaded']`.
- **Install Flow**: `hooks/usePWAInstall.ts` + `components/PWAInstallPrompt.tsx` + `components/OfflineIndicator.tsx`.
- **Generated Dev SW Artifacts**: `dev-dist/sw.js` and `dev-dist/workbox-afac4cd2.js` (NOT located inside `public/`).

---

## 12. Technical Architecture

- **Frontend Stack**: React `^19.1.1`, TypeScript `~5.8.2`, Vite `^6.2.0`, Tailwind CSS `^4.3.5` (`@tailwindcss/vite`), Three.js `^0.186.0`, Recharts `^3.8.1`, Lucide React `^0.577.0`, Motion `^12.38.0`, `@hello-pangea/dnd ^18.0.1`, `clsx`, `tailwind-merge`.
- **Backend Stack**: Express `^5.3.0` (`server.ts`, 737L, run via `tsx server.ts` in dev; `vite.middlewares` mounted in dev; serves `dist/` SPA fallback in prod), Port `3000`.
- **AI Stack**: `@google/genai ^2.32.0` (`ai.interactions.create` server-side proxy in `server.ts`, client wrapper with timeouts/offline fallbacks in root `geminiService.ts`).
- **Cloud Stack**: Firebase `^12.13.0` (Auth Google Popup + Firestore database `ai-studio-68411688-4d4d-4f81-b3da-6d3d05bc8511`).
- **TypeScript Inclusion (`tsconfig.json`)**: Includes `*.ts`, `*.tsx`, `components/**/*`, `hooks/**/*`, `utils/**/*`; excludes `node_modules`, `dist`, `src`.

---

## 13. Data Structures

Primary TypeScript interfaces live in `types.ts` (1,406 lines):
- **`GameData`**: Top-level save root containing `userTeamId`, `teams: Team[]`, `grounds: Ground[]`, `allTeamsData: TeamData[]`, `allPlayers: Player[]`, `schedule: Record<Format, Match[]>`, `currentMatchIndex: Record<Format, number>`, `standings: Record<Format, Standing[]>`, `matchResults: Record<Format, MatchResult[]>`, `matchHistory`, `playingXIs`, `currentSeason`, `currentFormat`, `awardsHistory`, `hallOfFame`, `records`, `popularity`, `sponsorships`, `news`, `registeredMilestones`, `activeMatch: LiveMatchState | null`, `sikeShareData: SikeShareState`, `pressMemory: PressMemoryState`, `transferMarket: TransferMarketState`, `worldLeague`, `championsLeague`, `seasonTransitionReports`, `seasonAppearances`, `transfersMadeThisSeason`.
- **`Team`**: `id`, `name`, `shortName`, `primaryColor`, `secondaryColor`, `squad: Player[]`, `purse`, `captains`, `viceCaptains`, `captainId`, `viceCaptainId`, `kit?: TeamKit`.
- **`Player`**: `id`, `name`, `age`, `nationality`, `role: PlayerRole`, `battingSkill`, `secondarySkill`, `style`, `battingHand`, `bowlingHand`, `isOpener`, `isForeign`, `isFinisher`, `isPowerHitter`, `bowlingSubType`, `weaknesses`, `form`, `potential`, `injury`, `healthStatus`, `marketValue`, `contractPrice`, `contractClauses` (includes `rolePromise`, `captainFormats`, `viceCaptainFormats`, `restMatchesRemaining`, etc.), `stats: Record<Format, PlayerStats>`, `performanceHistory`, `previousSeasonPerformance`, `championsLeaguePerformance`, `seasonPerformanceScore`.
- **`MatchResult` / `Inning` / `MatchDelivery` / `MatchOverSummary`**: Full scorecard + ball-by-ball vectors (`shotAngle`, `shotDistance`, `shotZone`, `isBoundary`, `isSix`, `speed`) + `gameplayMoments` + `manOfTheMatch` + `tossWinnerId`/`tossDecision`.
- **`SikeShareState`**: `posts: SikePost[]`, `playerSocials`, `teamSocials`, `followedHandles`, `trendingHashtags`, `viralMoments`, `hallOfFameStats`.
- **`PressMemoryState`**: `currentBuzzPct`, `askedQuestions`, `promises: PressPromiseRecord[]`, `expectationNotes`, `briefings: PressBriefingArchiveItem[]`, player polls (`PressPlayerPollRecord`).
- **`TransferMarketState`**: Season-scoped market offers, rumours, completed/rejected transfers, shortlist, pre-season phase (`OPEN`/`LOCKED`), `deadlineRunning`, `firstMatchConfirmedBySeason`, `preSemifinalExchangeDone`.

---

## 14. Feature Interactions

1. **Match Completion Pipeline (`CareerHub.tsx` / `useSimulation.ts` / `useLiveMatch.ts`)**:
   - Match ends → updates `matchResults` & `matchHistory` → updates `standings` & player `stats` → runs `evaluateDynamicNews` (deduplicated via `registeredMilestones`) → triggers `generateRivalryNewsAndTrolls` & `generateRivalrySikePosts` → calls `processMatchSikeShareUpdate` (followers, fan happiness, MOTM/100/5W posts, journalist press question, Gemini 4-persona reactions) → navigates to `MatchResultScreen` (opens `MOMCeremonyModal` automatically for user matches, links to `CricketHighlightsTheatre` & `PressConferenceModal`).
2. **Direct Signing → Auction → Transfer Market → Match Day**:
   - Direct Signing applies `contractClauses` (per-format C/VC, guaranteed XI, rest) → Mega Auction completes (`onAuctionComplete`) → `autoAssignTeamCaptainsAndViceCaptains` runs → syncs `teams` back into `allPlayers` → initializes `transferMarket` → `FirstMatchDeadlineModal` triggers `DEADLINE_SURGE` AI tick before first match → `MatchDayModal` checks injuries & `restMatchesRemaining` before launching `LiveMatchScreen`.
3. **Press Room ↔ Sike Share ↔ Popularity**:
   - Press answers & official releases update `pressMemory.currentBuzzPct`, log `promises` & `expectationNotes`, boost `popularity`, and publish headlines/fan polls directly into `sikeShareData.posts`.
4. **Auto-Save Loop (`App.tsx`)**:
   - Every `gameData` update writes to IndexedDB `CricketManagerDB` (+ `localStorage` fallback) and attempts Firestore sync when signed in.

---

## 15. Bugs, Contradictions & Limitations

*(Reported strictly as-is — NO files were modified or fixed.)*

1. **CRITICAL — `firestore.rules` Mathematically Rejects Every Update** (`firestore.rules:40,54,65-67,77-79`): `isValidUser` and `isValidSaveGame` assert `data.createdAt == request.time`, while `update` rules simultaneously require `incoming().createdAt == existing().createdAt` — impossible after the creation timestamp. Also `firebase-blueprint.json` declares ISO `date-time` strings while rules require Firestore `timestamp`. `isVerified()` also blocks unverified accounts without UI feedback.
2. **CRITICAL — Firestore 1 MiB Document Limit Risk** (`services/firebase.ts`): Writes the entire `GameData` tree (including duplicated `allPlayers` + `teams[i].squad`, full `matchResults`, `oversHistory`, and base64 custom `logoUrl` URIs) into a single document `/users/{uid}/saves/autosave`.
3. **Deployment Gap — `vercel.json` SPA-Only Rewrite**: Rewrites `/(.*)` to `/index.html`, so Express `/api/gemini/*` routes will 404/return HTML on static Vercel hosting.
4. **Security — Unused Legacy Client Gemini Service** (`services/geminiService.ts`): Uses `new GoogleGenAI({ apiKey: process.env.API_KEY })` and legacy `gemini-3-flash-preview` directly on the client. Confirmed zero imports in active code.
5. **Fast-Sim Standings & NRR Broken** (`hooks/useSimulation.ts:117-123`): `updateStatsFromMatch` never updates `netRunRate`, `runsFor`, `runsAgainst`, or `drawn`, and sorts strictly by `points` with no NRR tie-breaker.
6. **Fast-Sim Matches Counter Bug** (`hooks/useSimulation.ts`): `stats.matches +=` only increments for batters present in `inning.batting` (fast-sim slices to `wickets + 2`, so unbatted players miss match appearances).
7. **Conflicting Rain / Missing DLS Scaling** (`utils.ts:232` vs `hooks/useSimulation.ts:10,499-504`): Two distinct `getMatchRainImpact` implementations exist; fast-sim prints `(DLS Method)` in summary without scaling target score.
8. **Data Corruption — `PRE_BUILT_SQUADS` Duplicate Player IDs** (`data.ts:240-243`): `'team8'` (Lions) duplicates `'ar-1'` and `'ar-3'` already assigned to `'team1'` (Kings) and `'team3'` (Sixers).
9. **Nation Eligibility Contradiction** (`utils/franchiseEconomy.ts:35` vs `utils/foreignPlayerSystem.ts:19-21,62,68`): `ELIGIBLE_MAJOR_FOREIGN_NATIONS` omits `New Zealand` and `Ireland`, while `foreignPlayerSystem.ts` treats both as `TEST_NATIONS` with limit 10.
10. **In-Place Mutation & Synthetic Fake Events in Highlights** (`utils/highlightEngine.ts:258-263,451-476`): Mutates `inning.batting` objects directly (`ts.fours = ...; ts.sixes = ...`) when synthesizing missing highlights, and fabricates DRS reviews (first always `DECISION OVERTURNED`), dropped catches, and appeals even for fast-simulated matches where none occurred.
11. **Per-Format C/VC Promise Gap** (`utils/inactivePlayerStats.ts:444-457`): `autoAssignTeamCaptainsAndViceCaptains` only checks legacy `contractClauses.rolePromise`, ignoring per-format `captainFormats` / `viceCaptainFormats`.
12. **Stale `INITIAL_NEWS` Copy** (`data.ts:247-250`): Claims 6 franchises, 22-player squads, 10 foreign/12 domestic, max 3 transfers — contradicts active 8-team, 18–24 squad, 9 foreign/15 national, `MAX_TRANSFERS_PER_SEASON = 25` rules.
13. **`utils.ts` Stubs & Bugs**:
    - `calculatePlayerRankings` (`utils.ts:892-895`): Unsorted stub with hardcoded `teamName: "Team"`.
    - `negotiateSponsorships` (`utils.ts:870-876`): Ignores `popularity`, hardcodes `BRANDS[0]`, `"Cup"`, `TV_CHANNELS[0]`.
    - `getPlayerBadges` (`utils.ts:124`): `const odiStats = player.stats[Format.T20] || player.stats[Format.ODI];` reads T20 stats instead of ODI.
    - `generateLeagueSchedule`: Ignores `doubleRoundRobin` for `Format.T10`.
    - `LoadingSpinner` (`utils.ts:551-598`): Contains an embedded personal motif (`"GS"` trefoil with heart/kiss/hug emojis).
14. **World League NRR & `isUserTeam` Bugs** (`utils/worldLeague.ts:136,391-394`): NRR divides run differential by `played * 20` instead of true overs faced/bowled (`RF/OF - RA/OB`), and leaves `isUserTeam: false` even when `userTeam` is passed.
15. **Dead Code & Unused Data**:
    - `utils/wagonWheelHelper.ts:235-244`: `zoneWeights` computed and never used.
    - `data/fieldingPresets.ts:337`: `format.includes('The 6ixty')` branch is unreachable because `if (format === Format.T10)` already returns on line 324.
    - `utils/kitManager.ts:30,199-204`: Stale "6 franchises" comment; name-lookup fallback omits `knight` and `lion` (ID lookup works).
    - `components/CareerHub.tsx:39`: `ChampionsLeagueScreen` imported but never rendered.
    - 11 orphaned components in `/components` (including 3,900L `LiveMatch3DStadium.tsx` + 2,238L `LiveMatch2DCanvas.tsx`).
16. **Fragmented Audio Architecture**: Three independent Web Audio / mute mechanisms (`utils/soundManager.ts` `cricket_sfx_enabled`, `utils/broadcastAudio.ts` `cricket_sfx_muted`, `components/LiveMatchScreen.tsx` `cricket_2d_sfx_muted`).
17. **Destructive Reset (`App.tsx:431`)**: `resetGame()` invokes `localStorage.clear()`, wiping theme, Press Buddy customization, TTS, and popup preferences alongside save data.
18. **Inconsistent Sike Share Initial Followers** (`utils/sikeShareUtils.ts:39-51` vs `220-228,298-307`): `initSikeShareData` sets all players to `0` followers, but lazy initialization inside `processMatchSikeShareUpdate` starts missing players at `5000` followers / `50` popularity / `70` fanHappiness.
19. **Production Start Script** (`package.json`): `"start": "node server.ts"` relies on Node native TypeScript type-stripping (fails on older Node versions without `tsx` or build compilation).
20. **Stale `PROJECT_MAP.md`**: Lists 64 components (actually 75), claims Tailwind CDN in `index.html` (actually bundled v4), claims `public/sw.js` & `public/manifest.json` exist (generated by `vite-plugin-pwa`).
21. **Data Duplication**: `GameData.allPlayers` and `teams[i].squad` both serialize full player records and stats trees in every save.

---

## 16. Unverified Functionality

The following items could not be runtime-verified under this strictly read-only static audit:
- Live end-to-end execution of Express `/api/gemini/*` endpoints with live Gemini API credentials (`GEMINI_API_KEY`).
- Real browser rendering of WebGL shaders, FPS performance, shadow maps, and camera damping inside `LiveMatch3DStriker.tsx` (1,584L), `CricketField3DHighlight.tsx`, and `MatchCelebration3D.tsx`.
- Every individual 2D canvas draw path inside `utils/StadiumCanvasRenderer.ts` (4,863L) and `components/LiveMatch2DCanvas.tsx` (2,238L, orphaned).
- Live Google Auth OAuth popup flow & Firestore security rule rejection behavior against the live Firebase project.
- Browser-specific offline PWA install prompt availability & Service Worker cache eviction behavior on iOS Safari / Android Chrome.
- Historical prompt log contents inside `migrated_prompt_history/*.json` (multi-megabyte JSON archives, inventoried by filename/size only).
- Archived snapshot files inside `public/assets/aistudio/` (51 files, inventoried by filename only).
- Lockfile contents (`bun.lock`, `package-lock.json`) and binary icon images.

---

## 17. Source-Code References

- **Entry & Config**: `index.html`, `index.tsx`, `index.css`, `App.tsx`, `vite.config.ts`, `tsconfig.json`, `package.json`, `metadata.json`, `vercel.json`, `.env.example`
- **Backend & Cloud**: `server.ts` (737L), `geminiService.ts` (1,281L), `services/firebase.ts` (136L), `services/geminiService.ts` (60L, unused), `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `security_spec.md`
- **Schemas, Data & Constants**: `types.ts` (1,406L), `constants.ts` (15L), `data.ts` (254L), `data/fieldingPresets.ts` (409L), `data/commentaryBank.ts` (319L)
- **Core Hooks**: `hooks/useLiveMatch.ts` (2,792L), `hooks/useSimulation.ts` (1,003L), `hooks/usePWAInstall.ts` (123L)
- **3D Models & Textures**: `models/CricketPlayerRig.ts` (1,234L), `models/CricketUmpireRig.ts` (596L), `textures/cricketAssetTextures.ts` (441L)
- **All 34 Utilities (`/utils`)**: `advancedStatsUtils.ts` (1,566L), `awardUtils.ts` (769L), `broadcastAudio.ts` (142L), `broadcastEngineData.ts` (1,721L), `broadcastEngineTypes.ts` (352L), `broadcastUtils.ts` (219L), `championsLeague.ts` (14L), `draftAiEngine.ts` (258L), `dynamicNewsEngine.ts` (349L), `faceManager.ts` (545L), `foreignPlayerSystem.ts` (325L), `franchiseEconomy.ts` (494L), `highlightEngine.ts` (590L), `inactivePlayerStats.ts` (475L), `interactiveGameplayEngine.ts` (621L), `internationalRosterPart1.ts` (141L), `internationalRosterPart2.ts` (251L), `kitCatalog.ts` (489L), `kitManager.ts` (618L), `lineupManager.ts` (1,097L), `playerRegistry.ts` (269L), `playerTypes.ts` (14L), `pressBuddyPrefs.ts` (108L), `rivalryEngine.ts` (805L), `seasonEvaluation.ts` (279L), `seasonTransition.ts` (554L), `sikeShareUtils.ts` (464L), `soundManager.ts` (650L), `stadium3DEnvironment.ts` (926L), `StadiumCanvasRenderer.ts` (4,863L), `storage.ts` (165L), `transferMarketEngine.ts` (1,664L), `wagonWheelHelper.ts` (461L), `worldLeague.ts` (684L)
- **Core Active UI (`/components`)**: All 75 files inventoried in Section 9.4 (64 wired, 11 orphaned).

---

## 18. Final Project Coverage Report

### 18.1 Exact Workspace File Inventory (Excl. `node_modules`, `.git`, `dist`, `.aistudio`)
| Directory | File Count | Role |
|---|---:|---|
| `(root)` | 26 | Config, entry, types, data, utils, Express server, docs, lockfiles, favicon |
| `components/` | 75 | Active UI components (64 imported/wired, 11 orphaned) |
| `utils/` | 34 | Economy, roster, stats, rendering, storage, social, audio, rivalry engines |
| `hooks/` | 3 | `useLiveMatch`, `useSimulation`, `usePWAInstall` |
| `services/` | 2 | `firebase.ts` (active), `geminiService.ts` (unused legacy) |
| `models/` | 2 | `CricketPlayerRig.ts`, `CricketUmpireRig.ts` |
| `data/` | 2 | `commentaryBank.ts`, `fieldingPresets.ts` |
| `textures/` | 1 | `cricketAssetTextures.ts` |
| `src/` | 28 | Excluded legacy mirror (`tsconfig.json` excludes `src`) |
| `public/` | 75 | 6 root icons + 18 active sprites + 51 archived snapshots in `public/assets/aistudio/` |
| `migrated_prompt_history/` | 6 | Historical JSON prompt logs (Jan–Feb 2026) |
| `dev-dist/` | 2 | Generated dev SW & Workbox bundle |
| **TOTAL** | **256** | **142 active code/config files + 114 legacy/asset/archive/lock files** |

### 18.2 Quantitative Coverage Metrics
- **Accessible files**: `256` (exact verified walk count)
- **Active code/config files audited/inventoried**: `142 / 142` (`100%` inventoried & import-graph checked; ~58 read completely/deeply, ~84 structurally inspected via exports/grep/head windows)
- **Discovered screen states**: `32` (`3` `AppState` + `29` `CareerScreen`) — **`32 / 32` inspected (`100%`)**
- **Discovered active components**: `75` — **`75 / 75` inventoried (`100%`)** (64 wired, 11 orphaned verified by static import graph)
- **Unexplored / Archive-only**: Multi-MB `migrated_prompt_history/` JSON bodies, 51 archived snapshot files in `public/assets/aistudio/`, binary lockfiles/icons, and low-level canvas draw calls inside `StadiumCanvasRenderer.ts` (4,863L) / `LiveMatch3DStriker.tsx` (1,584L).
- **Honest Estimated Documentation Coverage of Active Implemented Functionality**: **~92%** *(supported by full static import verification, core formula extraction, and inspection of every active screen, hook, backend route, storage key, and utility module — while transparently noting runtime/WebGL/canvas draw-loop internals left unverified).*

---

## 19. Separate Legacy & Archive Section

### 19.1 Excluded Legacy `src/` Directory (28 Files)
Explicitly excluded from active TypeScript builds (`tsconfig.json` `"exclude": ["node_modules", "dist", "src"]`):
- `src/App.tsx`, `src/main.tsx`, `src/index.css`, `src/types.ts`, `src/utils.ts`, `src/geminiService.ts`
- `src/data/fieldingPresets.ts`, `src/hooks/useSimulation.ts`, `src/utils/highlightEngine.ts`
- `src/assets/images/cricket_player_showcase_1790247690512.jpg`
- 18 components: `CareerHub.tsx`, `CricketField2DHighlight.tsx`, `CricketField3DHighlight.tsx`, `CricketHighlightsTheatre.tsx`, `CustomizationHub.tsx`, `Dashboard.tsx`, `GameComponents.tsx`, `Gameplay2DScreen.tsx`, `LiveMatchScreen.tsx`, `MatchCelebration2D.tsx`, `MatchCelebration3D.tsx`, `MatchHighlights.tsx`, `MatchHighlightsModal.tsx`, `MatchResultScreen.tsx`, `Schedule.tsx`, `SponsorRoom.tsx`, `Standings.tsx`, `Stats.tsx`.
- Key difference vs active root app: Older mobile-framed `max-w-md` shell reading directly from `localStorage['cricketManagerSave']` without IndexedDB, Firebase, Auction/Direct Signing, Sike Share, Press Room, or World League.

### 19.2 `public/` Assets & Archived AI Studio Snapshots (75 Files)
- **Root icons (6)**: `apple-touch-icon.png`, `favicon.ico`, `icon.svg`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`.
- **Active 2D sprites (`public/sprites/`, 18 PNGs)**: Home/rival batters, bowlers, fielders, umpires (idle/attack), wickets, pitch crest badge, stadium oval background.
- **Archived reference copies (`public/assets/aistudio/`, 51 files)**: Duplicated sprites, 9 mobile screenshots (2026-11-22 through 2026-12-18), prior `.tsx`/`.html`/`.css`/`.json`/`.md` exports including `STORYCROWD_10K_COMPLETE_GUIDE_f4b7c1d1.md`, `THIRD_PARTY_NOTICES_d6a6ba6a.md`, and `Thunder_XI___Striker_and_Broadcast_Replay-1_83285bb6.html`. Excluded from Workbox precaching (`vite.config.ts`).

### 19.3 `migrated_prompt_history/` (6 Files, ~6.6 MB)
- `prompt_2026-01-02T01:45:46.503Z.json` (1.55 MB)
- `prompt_2026-01-22T00:39:41.441Z.json` (2.76 MB)
- `prompt_2026-01-22T05:26:08.277Z.json` (0.90 MB)
- `prompt_2026-02-03T23:41:44.678Z.json` (0.80 MB)
- `prompt_2026-02-04T00:17:59.617Z.json` (0.62 MB)
- `prompt_2026-02-04T00:21:12.438Z.json` (7.1 KB)

### 19.4 Unused Root `services/geminiService.ts`
Contains legacy client-side `@google/genai` initialization targeting `gemini-3-flash-preview` via `process.env.API_KEY`. Superseded by root `geminiService.ts` + Express proxy `server.ts`.
