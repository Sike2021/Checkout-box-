# PROJECT_MAP.md

Architecture and codebase reference for **Sike's Cricket Manager 25**.

---

## 1. Source File and Folder Structure

The active Vite/TypeScript build compiles from the project root (`/`). `tsconfig.json` explicitly excludes `/src` (an uncompiled legacy mirror).

```text
/
├── index.html                  # App shell, Tailwind CDN, CSS theme tokens, fonts, SW registration
├── index.tsx                   # React root mount + ErrorBoundary + FirebaseProvider
├── App.tsx                     # Top-level app state (MAIN_MENU / TEAM_SELECTION / AUCTION / CAREER_HUB), save/load/theme
├── types.ts                    # Core domain types (GameData, MatchResult, LiveMatchState, Player, Team, TeamKit)
├── data.ts                     # Default teams, grounds, brands, TV channels, initial stats generators
├── constants.ts                # Format constants, skill tiers, shared configuration
├── utils.ts                    # Player/team lookups, NRR/stats helpers, spinners, formatting utilities
├── geminiService.ts            # Root-level Gemini helper wrapper
├── sw.js / manifest.json       # PWA service worker and web manifest
├── package.json / tsconfig.json / vite.config.ts / vercel.json / metadata.json
├── firebase-blueprint.json / firestore.rules / firebase-applet-config.json / security_spec.md
│
├── hooks/
│   ├── useLiveMatch.ts         # Ball-by-ball live match state machine, AI tactics, DRS, milestones
│   └── useSimulation.ts        # Fast format simulation, rain/DLS impact, post-match stat & table updater
│
├── models/
│   ├── CricketPlayerRig.ts     # Modular Three.js articulated player rig (LHB/RHB, gear, shadows)
│   └── CricketUmpireRig.ts     # Modular Three.js umpire rig with animated signals
│
├── textures/
│   └── cricketAssetTextures.ts # Procedural THREE.CanvasTexture generators & TEAM_PRESETS / UMPIRE_PRESETS
│
├── services/
│   ├── firebase.ts             # Firebase Auth + Firestore cloud save/load helpers
│   └── geminiService.ts        # @google/genai client wrapper
│
├── data/
│   ├── commentaryBank.ts       # Ball-by-ball commentary templates
│   └── fieldingPresets.ts      # Named tactical fielding preset coordinates (FIELD_PRESETS)
│
├── utils/
│   ├── interactiveGameplayEngine.ts  # Ball delivery generation & shot-vs-delivery/fielder outcome math
│   ├── highlightEngine.ts      # Builds MatchHighlightsPackage & HighlightMoment chapters
│   ├── wagonWheelHelper.ts     # Generates shotAngle, shotDistance, and shotZone telemetry
│   ├── soundManager.ts         # Web Audio SFX & Web Speech API commentary synthesis
│   ├── lineupManager.ts        # Playing XI validation, LU1/LU2/LU3 presets, AI lineup adaptation, MatchDay XI builder
│   ├── kitManager.ts           # TeamKit presets, palettes, crests, and SVG jersey renderer
│   ├── faceManager.ts          # Procedural SVG player portrait generator
│   ├── broadcastUtils.ts       # Broadcast color/visual helpers & player nationality mapping
│   ├── storage.ts              # IndexedDB primary persistence with localStorage fallback
│   ├── playerRegistry.ts / playerTypes.ts / internationalRosterPart1.ts / internationalRosterPart2.ts
│   ├── foreignPlayerSystem.ts / draftAiEngine.ts / inactivePlayerStats.ts
│   ├── advancedStatsUtils.ts / awardUtils.ts / dynamicNewsEngine.ts
│   ├── seasonEvaluation.ts / seasonTransition.ts / sikeShareUtils.ts
│   └── championsLeague.ts / worldLeague.ts
│
├── components/ (64 files)
│   ├── Live Match & Visual Engines:
│   │   ├── LiveMatchScreen.tsx          # Primary match shell (toss, HUD, Match Centre, replay modal, DRS)
│   │   ├── LiveMatch3DStadium.tsx       # Full Three.js 3D stadium, players, ball physics & post-processing
│   │   ├── LiveMatch2DCanvas.tsx        # HTML5 2D top-down/hybrid match renderer + Web Audio SFX
│   │   ├── LiveMatchTacticalHub.tsx     # Pre-ball tactical hub wrapper
│   │   ├── LiveMatchTacticalControls.tsx# Batting shot wheel/power/loft & bowling line/length/field controls
│   │   ├── AndroidCricketEngine.tsx     # Standalone lightweight Three.js engine (currently unmounted)
│   │   ├── DRSModal.tsx / DRSOverlay.tsx / HawkEyeVisual.tsx / GameplanView.tsx
│   ├── Highlights, Celebrations & Analysis:
│   │   ├── CricketHighlightsTheatre.tsx / CricketField2DHighlight.tsx / CricketField3DHighlight.tsx
│   │   ├── MatchCelebration2D.tsx / MatchCelebration3D.tsx / MatchHighlights.tsx / MatchHighlightsModal.tsx
│   │   ├── ShotSelectionWagonWheel.tsx
│   ├── Career, Draft & Management UI:
│   │   ├── MainMenu.tsx / TeamSelection.tsx / AuctionRoom.tsx / CareerHub.tsx / Dashboard.tsx
│   │   ├── MatchDayModal.tsx / SimProgressModal.tsx / Schedule.tsx / Standings.tsx
│   │   ├── MatchResultScreen.tsx / ForwardResultsScreen.tsx / EndOfFormatScreen.tsx
│   │   ├── Lineups.tsx / Transfers.tsx / SeasonTransitionHub.tsx
│   │   ├── Editor.tsx / JerseyEditor.tsx / CustomizationHub.tsx / PlayerKitShowcaseModal.tsx
│   │   ├── PlayerDatabase.tsx / PlayerProfile.tsx / PlayerCard.tsx / Stats.tsx / ComparisonScreen.tsx
│   │   ├── AwardsRecordsScreen.tsx / HallOfFameDisplay.tsx / TeamOfTheSeasonSelector.tsx / SkillProgressionView.tsx
│   │   ├── WorldLeagueScreen.tsx / ChampionsLeagueScreen.tsx / SponsorRoom.tsx
│   │   ├── News.tsx / SikeShare.tsx / SignifyAI.tsx / Assistant.tsx / Settings.tsx
│   └── Shared UI & Infrastructure:
│       ├── BroadcastGraphics.tsx / Icons.tsx / CommonUI.tsx / SharedUI.tsx / ConfirmModal.tsx
│       ├── ErrorBoundary.tsx / FirebaseProvider.tsx / PWAInstallPrompt.tsx
│       ├── TacticsVisualsGuideModal.tsx / UniversalFilterBar.tsx
│
├── public/
│   ├── sw.js / manifest.json / favicon.ico
│   └── assets/aistudio/        # Reference screenshots + loading screen HTML snippet
├── src/                        # Legacy template directory (excluded from tsconfig.json)
└── migrated_prompt_history/    # Prompt archive JSON snapshots
```

---

## 2. Technologies and Dependencies

- **Core Stack**: React `^19.1.1`, React DOM `^19.1.1`, TypeScript `~5.8.2`, Vite `^6.2.0`.
- **3D Rendering**: `three` (`^0.186.0`) and `@types/three` (`^0.186.0`) using `WebGLRenderer`, `EffectComposer`, `RenderPass`, and `UnrealBloomPass`.
- **2D Graphics & Charts**: HTML5 Canvas (`LiveMatch2DCanvas.tsx`, highlight/celebration canvases), inline SVG (`kitManager.ts`, `faceManager.ts`, `BroadcastGraphics.tsx`), `recharts` (`^3.8.1`).
- **Styling, Motion & UI**: Tailwind CSS (loaded via CDN in `index.html` with `darkMode: 'class'`), `clsx`, `tailwind-merge`, `motion` (`^12.38.0`), `lucide-react` (`^0.577.0`), `@hello-pangea/dnd` (`^18.0.1`).
- **Audio & Speech**: Web Audio API procedural sound synthesis (`soundManager.ts`, `LiveMatch2DCanvas.tsx`) and Web Speech API (`speechSynthesis`) for optional commentary TTS.
- **Persistence & Cloud**: IndexedDB primary store (`CricketManagerDB`) with `localStorage` fallback (`utils/storage.ts`); `firebase` (`^12.13.0`) for Google Auth & Firestore cloud saves (`services/firebase.ts`).
- **AI & PWA**: `@google/genai` (`^1.46.0` in `services/geminiService.ts`), PWA manifest & service worker (`sw.js`).

---

## 3. Match Gameplay Engine and Entry Points

### Interactive Ball-by-Ball Engine
- **`hooks/useLiveMatch.ts`**: Owns `LiveMatchState` (`status`, `innings`, `currentBatters`, `currentBowlerId`, `waitingFor`, `strategies`, `pendingBowlerDelivery`, `pendingDrsOpportunity`, `gameplayMoments`) and exports actions: `startMatch`, `proceedToMatch`, `playBall`, `playOver`, `autoSimulate`, `simulateInning`, `simulateMatch`, `selectOpeners`, `selectNextBatter`, `selectNextBowler`, `setBattingStrategy`, `setBowlingStrategy`, `toggleExploitWeakness`, `requestDrsReview`, `dismissDrsOpportunity`, `resolveDrsReview`.
- **`utils/interactiveGameplayEngine.ts`**: Computes `generatePendingBowlerDelivery` and resolves tactical batting/bowling inputs (`LiveTacticalInput` — shot angle, zone, power, loft vs. bowling length, line, variation, and `FIELD_PRESETS`) against player ratings, pitch, weather, and fielder proximity.
- **`components/LiveMatchScreen.tsx`**: Hosts `useLiveMatch`, renders pre-match/toss/selection/DRS modals, `BroadcastScorebug`/`BroadcastCornerBugs`, Match Centre drawer (scorecards, wagon wheel, run rate chart, overs history, commentary), `LiveMatchTacticalControls`, and switches replay visualization (`'2d' | '3d'`).

### Fast Simulation Engine
- **`hooks/useSimulation.ts`**:
  - `runSimulationForCurrentFormat(match, gameData)` simulates a complete match synchronously and outputs `MatchResult`.
  - `getMatchRainImpact` calculates weather delays, reduced overs, or washouts.
  - `updateStatsFromMatch(result, format, gameData)` reconciles player/team stats, standings, and news after any live or simulated match.

### Entry Points
- **`CareerHub.tsx`**:
  - `screen === 'LIVE_MATCH'` mounts `<LiveMatchScreen match={...} gameData={gameData} savedState={gameData.activeMatch} onMatchComplete={handleLiveMatchComplete} onExit={handleLiveMatchExit} />`.
  - Triggered from `Dashboard.tsx`, `Schedule.tsx`, or `SimProgressModal.tsx` via `handlePlayMatch`, `handleForwardDay`, `handleSimulateMatch`, `handleSimulateFormat`, or `handleSimulateSeason`.
  - Pre-match flow opens `MatchDayModal.tsx` (weather/pitch conditions + `buildConditionedXI`) when enabled in settings and no `activeMatch` is paused.
  - `Format.SHIELD` (First-Class) currently routes through `handleSimulateMatch` rather than live ball-by-ball play.

---

## 4. Player Rendering and Animation System

- **Modular 3D Rigs (`models/CricketPlayerRig.ts` & `models/CricketUmpireRig.ts`)**:
  - `CricketPlayerRig` constructs a hierarchical `THREE.Group` skeleton (`pelvisGroup`, `torsoGroup`, `headGroup`, upper/lower arms, legs/shins, helmet/cap, bat, drop shadow) with LHB/RHB mirroring and procedural kit textures from `textures/cricketAssetTextures.ts`.
  - `CricketUmpireRig` handles bowler-end and square-leg umpires with clicker prop and animated signals (`IDLE`, `OUT`, `FOUR`, `SIX`, `WIDE`, `NO_BALL`, `DEAD_BALL`).
- **3D Match Scene Animation (`components/LiveMatch3DStadium.tsx`)**:
  - Imports `CricketPlayerRig` and `CricketUmpireRig` and also builds articulated 3D players/equipment inline (procedural willow bat, pads, jerseys, trousers) driven by shot states (`NONE`, `DEFENCE`, `DRIVE`, `PULL`, `SIX`, `BOWLED`, `CAUGHT`), bowler run-up/delivery arcs, and fielder intercepts synced to Web Audio SFX.
- **2D Canvas & Highlights (`components/LiveMatch2DCanvas.tsx`, `CricketField2DHighlight.tsx`, `CricketField3DHighlight.tsx`, `MatchCelebration2D.tsx`, `MatchCelebration3D.tsx`)**:
  - 2D Canvas draws articulated batters, bowlers, umpires, and fielders with stride/swing animation and dynamic fielding rings (`getFieldPositionsForPhase`).
- **UI Portraits (`utils/faceManager.ts`)**:
  - Generates deterministic SVG player portraits (`getRealisticFaceForPlayer`) as UTF-8 SVG data URIs using skin tone, hair, beard, expression, and headgear attributes.

---

## 5. Stadium Rendering System

- **3D Stadium (`components/LiveMatch3DStadium.tsx`)**:
  - `WebGLRenderer` + `EffectComposer` + `RenderPass` + `UnrealBloomPass` with dynamic camera presets and `ResizeObserver` viewport sizing.
  - Renders 52m concentric mowed turf oval, 22-yard procedural pitch (`createTurfPitchTexture` with crease markings), 46m boundary rope & animated LED perimeter boards (`createBoundaryLedTexture`), wickets/bails, North/South sight screens, team dugouts, tiered grandstands (`createCrowdTexture`), 4 floodlight towers, dual 2D-canvas stadium Jumbotrons (`renderScoreboardCanvas`), and on-field DRS Ball-Tracking/UltraEdge graphics.
- **2D Stadium (`components/LiveMatch2DCanvas.tsx`)**:
  - Renders concentric turf bands, cushioned boundary rope, dashed 30-yard circle, 22-yard pitch, stumps, umpires, and 11 fielders.
- **Venue Metadata (`data.ts` -> `GROUNDS` & `types.ts` -> `Ground`)**:
  - Defines 7 venues (`HCG`, `KCG`, `SG`, `TG`, `LWG`, `HGG`, `MCG`) with `pitch`, `weather`, `boundarySize`, `outfieldSpeed`, `dimensions`, and `capacity`.

---

## 6. Jersey and Kit Customization System

- **Model (`types.ts` -> `TeamKit`)**: Stores `primaryColor`, `secondaryColor`, `accentColor`, `trousersColor`, `padsColor`, `helmetColor`, `capColor`, `pattern` (9 `JerseyPattern` options: `stripes`, `sash`, `split`, `chevrons`, `solid`, `hoops`, `gradient`, `camo`, `panels`), `collarColor`, `sleeveColor`, `patternColor`, `jerseyNumberColor`, `logoStyle`, `logoUrl`, `logoColor`, `sponsorText`, `sponsorLogoUrl`, and `neckType`.
- **2D & Emblem Engine (`utils/kitManager.ts`)**: Provides `LEAGUE_TEAM_KITS`, `WORLD_CITY_KITS`, `CRICKET_COLOR_PALETTES`, `CRICKET_LOGO_PRESETS`, `getTeamKit()`, `renderCrestEmblemSVG()`, and `renderJerseySVG()` (front/back SVG with player name, number, crest, and sponsor).
- **3D Texture Mapping (`textures/cricketAssetTextures.ts` & `LiveMatch3DStadium.tsx`)**: Paints `TeamKit` colors/patterns onto `THREE.CanvasTexture` materials (`createJerseyTexture`, `createTrousersTexture`).
- **Customization UI (`components/JerseyEditor.tsx`, `Editor.tsx`, `CustomizationHub.tsx`, `PlayerKitShowcaseModal.tsx`)**: Allows palette/pattern editing, preset or uploaded custom crest (`FileReader` data URL stored in `TeamKit.logoUrl`), and writes updates into `gameData.teams` and `gameData.allTeamsData`.

---

## 7. Career, Auction, and Squad Management Architecture

- **App Lifecycle (`App.tsx`)**: `MAIN_MENU` -> `TEAM_SELECTION` (`initializeNewGame`) -> `AUCTION` (`AuctionRoom.tsx`) -> `CAREER_HUB` (`CareerHub.tsx`).
- **Retention & Snake Draft (`components/AuctionRoom.tsx`)**:
  - Phase 1 (`RETENTION`): Retain up to 5 domestic players.
  - Phase 2 (`DRAFT`): Snake draft to a 18-player squad (`10` National + `8` Foreign), enforcing `utils/foreignPlayerSystem.ts` country caps and AI picks via `utils/draftAiEngine.ts`.
- **Season & Multi-Format Hub (`components/CareerHub.tsx`, `types.ts` -> `GameData`)**:
  - Manages 5 formats (`Format.T10`, `T20`, `ODI`, `SHIELD`, `WLT20`), fixtures, standings, match results, sponsors (`SponsorRoom.tsx`), transfers (`Transfers.tsx`, max 3/season), awards/records/HoF (`AwardsRecordsScreen.tsx`, `HallOfFameDisplay.tsx`, `TeamOfTheSeasonSelector.tsx`), and inter-season transitions (`SeasonTransitionHub.tsx`, `utils/seasonEvaluation.ts`, `utils/seasonTransition.ts`).
  - Also includes `WorldLeagueScreen.tsx` and `ChampionsLeagueScreen.tsx` tournament modes.
- **Lineups (`components/Lineups.tsx`, `utils/lineupManager.ts`)**: Enforces role/foreign-player constraints per format, manages `LU1`/`LU2`/`LU3` presets, runs `adaptAiLineupsAfterMatch`, and generates `buildConditionedXI` from `MatchDayModal.tsx`.

---

## 8. How Matches Are Launched and Results Are Saved

### Match Launch
1. User initiates play from `Dashboard.tsx`, `Schedule.tsx`, or `SimProgressModal.tsx` -> `CareerHub.handlePlayMatch()`.
2. Knockout bracket placeholders are resolved (`resolveMatch` / `resolvePlaceholder`).
3. If `Format.SHIELD`, routes to `handleSimulateMatch()`. Otherwise, for user matches without a paused `activeMatch`, `MatchDayModal.tsx` may open (if enabled in `Settings.tsx`) to pick weather/pitch and conditioned XI.
4. `CareerHub` sets `screen = 'LIVE_MATCH'` and mounts `LiveMatchScreen` with `savedState={gameData.activeMatch}`.
5. Pausing/exiting mid-match invokes `onExit(state)` -> `CareerHub.handleLiveMatchExit`, storing the snapshot in `gameData.activeMatch`.

### Completion & Persistence
1. `LiveMatchScreen` / `useLiveMatch` emits `onMatchComplete(result: MatchResult)` -> `CareerHub.handleLiveMatchComplete`.
2. `useSimulation.updateStatsFromMatch(result, format, gameData)` updates `allPlayers` and `teams[i].squad` stats (including phase and batting-position splits), league standings/NRR, `matchResults[format]`, dynamic news (`dynamicNewsEngine.ts`), and AI lineups (`adaptAiLineupsAfterMatch`).
3. `CareerHub` advances `currentMatchIndex[format]`, clears `activeMatch = null`, triggers `processMatchSikeShareUpdate` (`SikeShare`), and navigates to `MATCH_RESULT`.
4. **Auto-Save (`App.tsx`)**: Any `gameData` state change automatically persists to IndexedDB (`CricketManagerDB` / `saves`, with `localStorage` fallback via `utils/storage.ts`) and syncs to Firestore (`users/{uid}/saves/autosave` via `services/firebase.ts`) when signed in.

---

## 9. Interfaces & Data Structures to Replace the Match Engine

To swap out `LiveMatchScreen` / `useLiveMatch` (and/or `runSimulationForCurrentFormat`) while keeping Career, Stats, Standings, Highlights, Broadcast, and SikeShare working:

### Required Inputs to Live Match Component (`LiveMatchScreenProps`)
- `match: Match` (`matchNumber`, `teamA`, `teamAId`, `teamB`, `teamBId`, `date`, `group`)
- `gameData: GameData` (reads `currentFormat`, `teams`, `allPlayers`, `playingXIs`, `grounds`, `scoreLimits`, `sponsorships`, `userTeamId`)
- `savedState?: LiveMatchState | null` (required only if preserving mid-match pause/resume in `gameData.activeMatch`)
- `onMatchComplete: (result: MatchResult) => void`
- `onExit: (stateToSave?: LiveMatchState) => void`

### Required Fast-Sim Hook Contract (`useSimulation`)
- `runSimulationForCurrentFormat(match: Match, gameData: GameData): MatchResult`
- `updateStatsFromMatch(result: MatchResult, format: Format, gameData: GameData): GameData` (preserve as-is on management side)

### Required Output Contract (`types.ts`)
- **`MatchResult`**:
  - `matchNumber: number | string`, `format?: Format`, `season?: number`
  - `winnerId: string | null`, `loserId: string | null`, `isDraw?: boolean`, `summary: string`
  - `firstInning: Inning`, `secondInning: Inning` (+ optional `thirdInning`, `fourthInning` for First-Class)
  - `manOfTheMatch: { playerId: string; playerName: string; teamId: string; summary: string }`
  - `tossWinnerId?: string`, `tossDecision?: 'bat' | 'bowl'`
  - Optional: `teamACaptainId`, `teamBCaptainId`, `highlights`, `highlightsPackage?: MatchHighlightsPackage`, `gameplayMoments?: HighlightMoment[]`
- **`Inning`**:
  - `teamId: string`, `teamName: string`, `score: number`, `wickets: number`, `overs: string` (e.g. `"19.4"`), `extras: number`
  - `batting: BattingPerformance[]`, `bowling: BowlingPerformance[]`
  - Optional (used by Match Centre, wagon wheel, highlights & phase stats): `oversHistory?: MatchOverSummary[]`, `deliveries?: MatchDelivery[]`, and phase aggregates (`ppRuns`/`ppWickets`/`ppBalls`/`ppDots`/`ppFours`/`ppSixes`, `mo*`, `do*`)
- **`BattingPerformance`**: `playerId`, `playerName`, `runs`, `balls`, `fours`, `sixes`, `isOut`, `dismissalText`, `dismissal: { type: 'not out' | 'bowled' | 'caught'; bowlerId: string; fielderId?: string }`, optional `ballsToFifty`, `ballsToHundred`, `battingPosition`, phase splits (`pp*`, `mo*`, `do*`)
- **`BowlingPerformance`**: `playerId`, `playerName`, `overs`, `maidens`, `runsConceded`, `wickets`, `ballsBowled`, optional phase splits (`pp*`, `mo*`, `do*`)

---

## 10. Files Containing Embedded Assets or Large Data

- **Runtime Base64 / Data-URI Generation**:
  - `components/JerseyEditor.tsx`: Converts user-uploaded crest images via `FileReader.readAsDataURL` into data URIs saved on `TeamKit.logoUrl` inside user save data.
  - `utils/faceManager.ts`: Generates dynamic SVG player portraits returned as `data:image/svg+xml;utf8,...` strings from embedded SVG facial/hair/gear templates.
- **Static Image & Media Files**:
  - `public/assets/aistudio/`: Five reference `.jpg` screenshots and `file_66dfe65c.html`.
  - `favicon.ico` and `public/favicon.ico`.
  - `src/assets/images/cricket_player_showcase_1790247690512.jpg` (inside excluded legacy `src/`).
- **Large Inline SVG / Procedural Graphic Modules**:
  - `data.ts`: Inline `<svg>` strings for `BRANDS`, `TV_CHANNELS`, `TOURNAMENT_LOGOS`, and default `TEAMS` logos.
  - `components/BroadcastGraphics.tsx`: Inline SVG country flags (`CountryFlag`) and broadcast overlays.
  - `utils/kitManager.ts` & `components/Icons.tsx`: Inline SVG crest, jersey, and UI icon templates.
  - `components/LiveMatch3DStadium.tsx`, `textures/cricketAssetTextures.ts`, `components/LiveMatch2DCanvas.tsx`, and `utils/soundManager.ts`: Procedurally generate textures and Web Audio SFX at runtime in code (no external texture/audio files).
- **Large Embedded Roster & Commentary Data**:
  - `utils/internationalRosterPart2.ts`, `utils/playerRegistry.ts`, `utils/internationalRosterPart1.ts`, and `data/commentaryBank.ts`.
