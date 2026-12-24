import { GameData, Format, Player, PlayerRole, Team, MatchResult, LineupPresetKey, TeamFormatLineups } from '../../types';
import { generateAutoXI } from '../../utils';

/**
 * Universal format detectors to ensure One-Day, T20, 6ixty, and First-Class
 * are never confused and always enforce exact overs and rules.
 */
export const isTheSixtyFormat = (format?: Format | string | null): boolean => {
    if (!format) return false;
    const str = String(format);
    return str === Format.T10 || str.includes('6ixty') || str.includes('Sixty') || str.includes('T10');
};

export const isT20Format = (format?: Format | string | null): boolean => {
    if (!format) return false;
    const str = String(format);
    return str === Format.T20 || str === Format.WLT20 || str.includes('T20');
};

export const isOneDayFormat = (format?: Format | string | null): boolean => {
    if (!format) return false;
    const str = String(format).toLowerCase();
    return format === Format.ODI || str.includes('one-day') || str.includes('one day') || str.includes('list') || str.includes('odi') || str.includes('cup');
};

export const isFirstClassFormat = (format?: Format | string | null): boolean => {
    if (!format) return false;
    const str = String(format).toLowerCase();
    return format === Format.SHIELD || str.includes('shield') || str.includes('first-class') || str.includes('first class') || str.includes('fc') || str.includes('test');
};

/**
 * Returns the exact max overs for any format:
 * - The Sixty: 10 overs (60 balls)
 * - T20: 20 overs (120 balls)
 * - One-Day (List A / ODI): EXACTLY 50 overs (300 balls). Never more!
 * - First-Class (Shield): 90 overs
 */
export const getMaxOversForFormat = (format?: Format | string | null, overrideMaxOvers?: number | null): number => {
    if (overrideMaxOvers && overrideMaxOvers > 0) return overrideMaxOvers;
    if (isTheSixtyFormat(format)) return 10;
    if (isT20Format(format)) return 20;
    if (isOneDayFormat(format)) return 50;
    if (isFirstClassFormat(format)) return 90;
    return 50;
};

/**
 * Returns the maximum overs a single bowler can bowl in a match/inning for the given format:
 * - The Sixty (T10): 2 overs (12 balls)
 * - T20: 4 overs (24 balls)
 * - One-Day (List A / ODI): 10 overs (60 balls)
 * - First-Class (Shield): 25 overs (spell/workload limit per innings)
 */
export const getOverLimitForFormat = (format?: Format | string | null): number => {
    if (isTheSixtyFormat(format)) return 2;
    if (isT20Format(format)) return 4;
    if (isOneDayFormat(format)) return 10;
    if (isFirstClassFormat(format)) return 25;
    return 10;
};

/**
 * Returns the maximum foreign / overseas players allowed in the Playing XI for a format:
 * - The Sixty (T10): 5 foreign players
 * - T20 (T20 League, World League): 4 foreign players
 * - FC (First Class / Shield) and One-Day (ODI / List A): strictly 3 foreign players
 */
export const getMaxForeignPlayersForFormat = (format?: Format | string | null): number => {
    if (!format) return 4;
    if (isTheSixtyFormat(format)) {
        return 5;
    }
    if (isT20Format(format)) {
        return 4;
    }
    if (isFirstClassFormat(format) || isOneDayFormat(format)) {
        return 3;
    }
    return 4;
};

/**
 * Checks if a format favors Test / First-Class classical anchor batting
 */
export const isLongFormat = (format: Format | string): boolean => {
    return isFirstClassFormat(format) || isOneDayFormat(format);
};

/**
 * Scores a player for long format batting (FC & ODI)
 * Favors Defensive ('D') and Balanced ('N') styles, high batting skill, and patience (Test Batters)
 */
export const getTestBatterScore = (p: Player): number => {
    let score = p.battingSkill * 1.5;
    if (p.style === 'D') score += 20; // Classical defensive technique
    if (p.style === 'N') score += 12; // Balanced anchor
    if (p.style === 'A') score -= 8;  // Wild aggressive hitters get penalty in red ball / List A
    if (p.isOpener) score += 10;
    if (p.form) score += (p.form - 70) * 0.2;
    return score;
};

/**
 * Scores a player for short format batting (T20 & T10)
 * Favors Aggressive ('A'/'NA') styles, power-hitters, finishers
 */
export const getLimitedOversBatterScore = (p: Player): number => {
    let score = p.battingSkill * 1.2;
    if (p.style === 'A' || p.style === 'NA') score += 20;
    if (p.isPowerHitter) score += 15;
    if (p.isFinisher) score += 12;
    if (p.style === 'D') score -= 10;
    if (p.form) score += (p.form - 70) * 0.2;
    return score;
};

/**
 * Generates 3 distinct lineup presets for a squad tailored to a specific format:
 * - LU 1: Star First-Choice XI (Optimal standard with format specialists)
 * - LU 2: Tactical Squad Rotation & Bench Depth (Rotates 3-5 reserves/bench players into the XI)
 * - LU 3: Bowling Strike Force & Restriction (Maximum frontline attack & death bowling)
 */
export const generateFormatPresets = (
    squad: Player[],
    format: Format
): { LU1: string[]; LU2: string[]; LU3: string[] } => {
    if (!squad || squad.length === 0) {
        return { LU1: [], LU2: [], LU3: [] };
    }

    const maxForeignAllowed = getMaxForeignPlayersForFormat(format);
    const isTestOrOdi = isLongFormat(format);
    const availablePool = squad.filter(p => !p.injury && !(p.contractClauses?.restMatchesRemaining && p.contractClauses.restMatchesRemaining > 0));
    const activeSquad = availablePool.length >= 11 ? availablePool : squad;

    // Helper: Select 11 players adhering to format foreign players rule (5 for 6ixty, 4 for T20, 3 for FC/ODI)
    const pickEleven = (
        prioritySorter: (a: Player, b: Player) => number,
        composition: { minBatters: number; minWk: number; minAR: number; minBowlers: number },
        forcedIncludes: Player[] = []
    ): string[] => {
        const selected = new Set<string>();
        let foreignCount = 0;
        let emergingCount = 0;

        const tryAdd = (p: Player): boolean => {
            if (!p || selected.has(p.id)) return false;
            if (p.isForeign && foreignCount >= maxForeignAllowed) return false;
            if (p.isEmerging && emergingCount >= 1) return false;
            selected.add(p.id);
            if (p.isForeign) foreignCount++;
            if (p.isEmerging) emergingCount++;
            return true;
        };

        // 0. Forced rotation includes (if specified for LU2)
        forcedIncludes.forEach(p => tryAdd(p));

        // 1. Guaranteed Wicket-Keeper (1 required)
        const wks = activeSquad
            .filter(p => p.role === PlayerRole.WICKET_KEEPER)
            .sort((a, b) => b.battingSkill - a.battingSkill);
        for (const wk of wks) {
            if (tryAdd(wk)) break;
        }

        // 2. Openers (2 required)
        const openers = activeSquad
            .filter(p => p.isOpener || p.role === PlayerRole.BATSMAN)
            .sort((a, b) => {
                const sA = (a.isOpener ? 25 : 0) + (isTestOrOdi ? getTestBatterScore(a) : getLimitedOversBatterScore(a));
                const sB = (b.isOpener ? 25 : 0) + (isTestOrOdi ? getTestBatterScore(b) : getLimitedOversBatterScore(b));
                return sB - sA;
            });
        let openersAdded = 0;
        for (const op of openers) {
            if (openersAdded >= 2) break;
            if (tryAdd(op)) openersAdded++;
        }

        // 3. Specialist Batters
        const batters = activeSquad
            .filter(p => p.role === PlayerRole.BATSMAN && !selected.has(p.id))
            .sort((a, b) => {
                const sA = isTestOrOdi ? getTestBatterScore(a) : getLimitedOversBatterScore(a);
                const sB = isTestOrOdi ? getTestBatterScore(b) : getLimitedOversBatterScore(b);
                return sB - sA;
            });
        let battersAdded = 0;
        for (const b of batters) {
            if (battersAdded >= composition.minBatters) break;
            if (tryAdd(b)) battersAdded++;
        }

        // 4. All-Rounders
        const ars = activeSquad
            .filter(p => p.role === PlayerRole.ALL_ROUNDER && !selected.has(p.id))
            .sort((a, b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill));
        let arsAdded = 0;
        for (const ar of ars) {
            if (arsAdded >= composition.minAR) break;
            if (tryAdd(ar)) arsAdded++;
        }

        // 5. Specialist Bowlers
        const bowlers = activeSquad
            .filter(p => (p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER) && !selected.has(p.id))
            .sort((a, b) => {
                // In T20 favor death bowlers, in Test favor high secondarySkill + seam/spin control
                let bA = a.secondarySkill;
                let bB = b.secondarySkill;
                if (!isTestOrOdi && a.isDeathBowler) bA += 10;
                if (!isTestOrOdi && b.isDeathBowler) bB += 10;
                return bB - bA;
            });
        let bowlersAdded = 0;
        for (const bl of bowlers) {
            if (bowlersAdded >= composition.minBowlers) break;
            if (tryAdd(bl)) bowlersAdded++;
        }

        // 6. Fill up to 11 using custom prioritySorter
        const remaining = activeSquad.filter(p => !selected.has(p.id)).sort(prioritySorter);
        for (const p of remaining) {
            if (selected.size >= 11) break;
            tryAdd(p);
        }

        // Fallback if strict criteria couldn't reach 11 (e.g. foreign limits)
        if (selected.size < 11) {
            for (const p of activeSquad) {
                if (selected.size >= 11) break;
                if (!selected.has(p.id)) selected.add(p.id);
            }
        }

        // Order the selected 11 logically: Openers (1-2), Batters/WK (3-6), AR (7-8), Bowlers (9-11)
        const selectedList = Array.from(selected).map(id => activeSquad.find(p => p.id === id)!).filter(Boolean);
        const ordered: Player[] = [];
        const added = new Set<string>();

        const addP = (p: Player) => {
            if (p && !added.has(p.id)) {
                added.add(p.id);
                ordered.push(p);
            }
        };

        // Openers
        selectedList.filter(p => p.isOpener).forEach(addP);
        // Top Batters & WK
        selectedList.filter(p => p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER).forEach(addP);
        // All-Rounders
        selectedList.filter(p => p.role === PlayerRole.ALL_ROUNDER).forEach(addP);
        // Bowlers
        selectedList.filter(p => p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER).forEach(addP);
        // Any remaining
        selectedList.forEach(addP);

        return ordered.slice(0, 11).map(p => p.id);
    };

    // --- PRESET 1: Format Optimal (Standard Star XI) ---
    // Uses Test batters in FC/ODI, aggressive dashers in T20/T10, 1-2 ARs, 4 bowlers
    const lu1Ids = pickEleven(
        (a, b) => {
            const valA = Math.max(a.battingSkill, a.secondarySkill);
            const valB = Math.max(b.battingSkill, b.secondarySkill);
            return valB - valA;
        },
        { minBatters: isTestOrOdi ? 4 : 3, minWk: 1, minAR: 2, minBowlers: 3 }
    );

    // --- PRESET 2: Squad Rotation & Bench Depth XI ---
    // Specifically crafted so LU 1 and LU 2 are NOT identical across teams:
    // Actively rotates 4-6 reserves / bench depth players into the lineup (alternate keeper, bench AR, reserve pacer/spinner, bench batters)
    const lu1IdSet = new Set(lu1Ids);
    const benchReserves = activeSquad.filter(p => !lu1IdSet.has(p.id));

    const selectedLU2 = new Set<string>();
    let foreignInLU2 = 0;

    const tryAddLU2 = (p?: Player): boolean => {
        if (!p || selectedLU2.has(p.id)) return false;
        if (p.isForeign && foreignInLU2 >= maxForeignAllowed) return false;
        selectedLU2.add(p.id);
        if (p.isForeign) foreignInLU2++;
        return true;
    };

    // 1. Alternate/Backup Wicket-Keeper:
    // If a backup WK is on the bench, prioritize them in LU 2!
    const backupWK = benchReserves.find(p => p.role === PlayerRole.WICKET_KEEPER);
    if (backupWK) {
        tryAddLU2(backupWK);
    } else {
        const primaryWK = activeSquad.find(p => p.role === PlayerRole.WICKET_KEEPER && lu1IdSet.has(p.id));
        if (primaryWK) tryAddLU2(primaryWK);
    }

    // 2. Bench Bowlers (rotate in 2 bench bowlers: pacers and spinners)
    const benchBowlers = benchReserves
        .filter(p => p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER)
        .sort((a, b) => b.secondarySkill - a.secondarySkill);
    for (const bl of benchBowlers.slice(0, 2)) {
        tryAddLU2(bl);
    }

    // 3. Bench All-Rounder (rotate in 1-2 bench ARs)
    const benchARs = benchReserves
        .filter(p => p.role === PlayerRole.ALL_ROUNDER)
        .sort((a, b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill));
    for (const ar of benchARs.slice(0, 2)) {
        tryAddLU2(ar);
    }

    // 4. Bench Batters / Openers (rotate in 1-2 bench batters)
    const benchBatters = benchReserves
        .filter(p => (p.role === PlayerRole.BATSMAN || p.isOpener) && !selectedLU2.has(p.id))
        .sort((a, b) => (isTestOrOdi ? getTestBatterScore(b) : getLimitedOversBatterScore(b)) - (isTestOrOdi ? getTestBatterScore(a) : getLimitedOversBatterScore(a)));
    for (const b of benchBatters.slice(0, 2)) {
        tryAddLU2(b);
    }

    // 5. Additional bench reserves up to 5-6 rotated players if squad is large
    for (const remBench of benchReserves) {
        if (selectedLU2.size >= 6) break;
        tryAddLU2(remBench);
    }

    // 6. Ensure at least 4 bowling options (Pacers, Spinners, All-Rounders)
    const currentBowlers = Array.from(selectedLU2)
        .map(id => activeSquad.find(p => p.id === id)!)
        .filter(p => p && (p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER || p.role === PlayerRole.ALL_ROUNDER));
    if (currentBowlers.length < 4) {
        const lu1Bowlers = lu1Ids
            .map(id => activeSquad.find(p => p.id === id)!)
            .filter(p => p && (p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER));
        for (const bl of lu1Bowlers) {
            if (selectedLU2.size >= 11) break;
            tryAddLU2(bl);
        }
    }

    // 7. Fill remainder from LU 1 stars
    for (const id of lu1Ids) {
        if (selectedLU2.size >= 11) break;
        tryAddLU2(activeSquad.find(x => x.id === id));
    }

    // Fallback if needed
    for (const p of activeSquad) {
        if (selectedLU2.size >= 11) break;
        tryAddLU2(p);
    }

    // Order logically (Openers -> Middle Order -> All Rounders -> Bowlers)
    const lu2List = Array.from(selectedLU2).map(id => activeSquad.find(p => p.id === id)!).filter(Boolean);
    const orderedLU2: Player[] = [];
    const addedLU2 = new Set<string>();
    const pushLU2 = (p?: Player) => {
        if (p && !addedLU2.has(p.id)) {
            addedLU2.add(p.id);
            orderedLU2.push(p);
        }
    };
    lu2List.filter(p => p.isOpener).forEach(pushLU2);
    lu2List.filter(p => p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER).forEach(pushLU2);
    lu2List.filter(p => p.role === PlayerRole.ALL_ROUNDER).forEach(pushLU2);
    lu2List.filter(p => p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER).forEach(pushLU2);
    lu2List.forEach(pushLU2);
    const lu2Ids = orderedLU2.slice(0, 11).map(p => p.id);

    // --- PRESET 3: Bowling Strike Force & Run Restriction ---
    // Tailored for recovering from heavy run margin defeats:
    // Maximum frontline strike bowlers (4-5 bowlers) + tight bowling all-rounders
    const lu3Ids = pickEleven(
        (a, b) => b.secondarySkill - a.secondarySkill,
        { minBatters: 3, minWk: 1, minAR: 1, minBowlers: 5 }
    );

    return {
        LU1: lu1Ids.length === 11 ? lu1Ids : generateAutoXI(squad, format).map(p => p.id),
        LU2: lu2Ids.length === 11 ? lu2Ids : lu1Ids,
        LU3: lu3Ids.length === 11 ? lu3Ids : lu1Ids,
    };
};

/**
 * Retrieves the lineup presets for a team and format, initializing them with format presets if absent.
 */
export const getTeamLineupPresets = (
    gameData: GameData,
    teamId: string,
    format: Format,
    teamSquad?: Player[]
): TeamFormatLineups => {
    const existing = gameData.lineupPresets?.[teamId]?.[format];
    const squad = teamSquad || gameData.teams.find(t => t.id === teamId)?.squad || [];

    if (existing && existing.LU1?.length === 11 && existing.LU2?.length === 11 && existing.LU3?.length === 11) {
        // If squad has >= 15 players and LU 1 and LU 2 are almost identical (>= 9 overlap),
        // regenerate LU 2 and LU 3 with distinct tactical bench rotation!
        if (squad.length >= 15) {
            const overlapCount = existing.LU2.filter(id => existing.LU1.includes(id)).length;
            if (overlapCount >= 9) {
                const generated = generateFormatPresets(squad, format);
                return {
                    ...existing,
                    LU2: generated.LU2,
                    LU3: generated.LU3,
                };
            }
        }
        return existing;
    }

    // Generate fresh tactical presets for this format
    const generated = generateFormatPresets(squad, format);
    const existingActiveXI = gameData.playingXIs?.[teamId]?.[format];

    const activeXI = (existingActiveXI && existingActiveXI.length === 11) ? existingActiveXI : generated.LU1;

    return {
        active: 'LU1',
        LU1: activeXI.length === 11 ? activeXI : generated.LU1,
        LU2: generated.LU2,
        LU3: generated.LU3,
        consecutiveLosses: 0,
        lastLossMarginType: null,
        tacticalNote: isLongFormat(format)
            ? 'Format Preset: Test anchor batting & classical technique configured.'
            : 'Format Preset: High strike-rate & aggressive dashers configured.'
    };
};

/**
 * Sets the active lineup preset ('LU1', 'LU2', or 'LU3') for a team and format,
 * syncing playingXIs so all simulation routes pick it up immediately.
 */
export const setActiveLineupPreset = (
    gameData: GameData,
    teamId: string,
    format: Format,
    presetKey: LineupPresetKey
): GameData => {
    const newGameData = { ...gameData };
    if (!newGameData.lineupPresets) newGameData.lineupPresets = {};
    if (!newGameData.lineupPresets[teamId]) newGameData.lineupPresets[teamId] = {};

    const team = newGameData.teams.find(t => t.id === teamId);
    const currentPresets = getTeamLineupPresets(newGameData, teamId, format, team?.squad);

    const chosenXI = currentPresets[presetKey] || currentPresets.LU1;

    newGameData.lineupPresets[teamId][format] = {
        ...currentPresets,
        active: presetKey
    };

    if (!newGameData.playingXIs) newGameData.playingXIs = {};
    if (!newGameData.playingXIs[teamId]) newGameData.playingXIs[teamId] = {};
    newGameData.playingXIs[teamId][format] = [...chosenXI];

    return newGameData;
};

/**
 * Updates the players of a specific preset (LU 1, LU 2, or LU 3) for a team and format.
 */
export const updateLineupPresetXI = (
    gameData: GameData,
    teamId: string,
    format: Format,
    presetKey: LineupPresetKey,
    newXI: string[]
): GameData => {
    const newGameData = { ...gameData };
    if (!newGameData.lineupPresets) newGameData.lineupPresets = {};
    if (!newGameData.lineupPresets[teamId]) newGameData.lineupPresets[teamId] = {};

    const team = newGameData.teams.find(t => t.id === teamId);
    const currentPresets = getTeamLineupPresets(newGameData, teamId, format, team?.squad);

    newGameData.lineupPresets[teamId][format] = {
        ...currentPresets,
        [presetKey]: [...newXI]
    };

    // If updating the currently active preset, sync playingXIs as well
    if (currentPresets.active === presetKey) {
        if (!newGameData.playingXIs) newGameData.playingXIs = {};
        if (!newGameData.playingXIs[teamId]) newGameData.playingXIs[teamId] = {};
        newGameData.playingXIs[teamId][format] = [...newXI];
    }

    return newGameData;
};

/**
 * Automatically adapts AI team lineups after a match according to the user specification:
 * - If team lost by bigger margin of wickets -> automatically change to LU 2
 * - If team lost by bigger margin of runs -> automatically change to LU 3
 * - If both didn't work (lost again on LU 2 or LU 3) -> back to LU 1
 * - If team won -> keep current winning lineup!
 */
export const adaptAiLineupsAfterMatch = (
    gameData: GameData,
    matchResult: MatchResult,
    format: Format
): { updatedGameData: GameData; tacticalChanges: string[] } => {
    const newGameData = { ...gameData };
    const tacticalChanges: string[] = [];

    if (!matchResult.winnerId || !matchResult.loserId) {
        return { updatedGameData: newGameData, tacticalChanges };
    }

    const loserId = matchResult.loserId;
    const winnerId = matchResult.winnerId;

    // AI team winning: retain lineup and reset consecutive losses
    if (winnerId !== newGameData.userTeamId) {
        const winPresets = getTeamLineupPresets(newGameData, winnerId, format);
        if (!newGameData.lineupPresets) newGameData.lineupPresets = {};
        if (!newGameData.lineupPresets[winnerId]) newGameData.lineupPresets[winnerId] = {};
        newGameData.lineupPresets[winnerId][format] = {
            ...winPresets,
            consecutiveLosses: 0,
            lastLossMarginType: null,
            tacticalNote: `Winning Momentum: Retained ${winPresets.active} after victory.`
        };
    }

    // Only auto-adapt AI teams (or user team if user enabled AI tactical manager)
    if (loserId === newGameData.userTeamId) {
        return { updatedGameData: newGameData, tacticalChanges };
    }

    const loserTeam = newGameData.teams.find(t => t.id === loserId);
    if (!loserTeam) return { updatedGameData: newGameData, tacticalChanges };

    const presets = getTeamLineupPresets(newGameData, loserId, format, loserTeam.squad);
    const summary = (matchResult.summary || '').toLowerCase();

    // Determine margin type and magnitude
    const isWicketLoss = summary.includes('wicket');
    const isRunLoss = summary.includes('run');

    let marginVal = 0;
    const numMatch = summary.match(/(\d+)\s*(?:wickets?|runs?)/i);
    if (numMatch && numMatch[1]) {
        marginVal = parseInt(numMatch[1], 10);
    }

    // Determine big margins:
    // Wickets: 5+ wickets (or any wicket defeat if unparsed)
    // Runs: >= 20 runs in T10/T20, >= 35 in ODI, >= 50 in FC
    const isBigWicketDefeat = isWicketLoss && (marginVal >= 4 || marginVal === 0 || summary.includes('innings'));
    const runThreshold = (format === Format.T10 || format === Format.T20) ? 20 : (format === Format.ODI ? 35 : 50);
    const isBigRunDefeat = isRunLoss && (marginVal >= runThreshold || marginVal === 0);

    const currentActive = presets.active || 'LU1';
    let nextPreset: LineupPresetKey = 'LU1';
    let reason = '';

    if (currentActive === 'LU1') {
        if (isBigWicketDefeat) {
            nextPreset = 'LU2';
            reason = `Suffered wicket collapse (${marginVal > 0 ? `${marginVal} wkts` : 'heavy'}). Tactical shift to LU 2 (Batting Depth & Anchor Resilience).`;
        } else if (isBigRunDefeat) {
            nextPreset = 'LU3';
            reason = `Conceded heavy runs (${marginVal > 0 ? `${marginVal} runs` : 'big margin'}). Tactical shift to LU 3 (Bowling Strike Force & Run Restriction).`;
        } else if (isWicketLoss) {
            nextPreset = 'LU2';
            reason = `Lost wickets chasing. Switched to LU 2 for batting stability.`;
        } else {
            nextPreset = 'LU3';
            reason = `Defending total failed. Switched to LU 3 for bowling firepower.`;
        }
    } else if (currentActive === 'LU2') {
        // "if both didn't worked back to LU 1"
        if (isBigRunDefeat) {
            nextPreset = 'LU3';
            reason = `LU 2 conceded heavy runs. Attempting tactical switch to LU 3.`;
        } else {
            nextPreset = 'LU1';
            reason = `LU 2 batting depth failed to secure victory. Reverting back to LU 1 format standard.`;
        }
    } else if (currentActive === 'LU3') {
        // "if both didn't worked back to LU 1"
        if (isBigWicketDefeat) {
            nextPreset = 'LU2';
            reason = `LU 3 suffered batting collapse. Attempting tactical switch to LU 2.`;
        } else {
            nextPreset = 'LU1';
            reason = `LU 3 bowling attack failed to prevent defeat. Reverting back to LU 1 format standard.`;
        }
    }

    if (!newGameData.lineupPresets) newGameData.lineupPresets = {};
    if (!newGameData.lineupPresets[loserId]) newGameData.lineupPresets[loserId] = {};

    newGameData.lineupPresets[loserId][format] = {
        ...presets,
        active: nextPreset,
        consecutiveLosses: (presets.consecutiveLosses || 0) + 1,
        lastLossMarginType: isWicketLoss ? 'wickets' : 'runs',
        lastMarginValue: marginVal,
        tacticalNote: reason
    };

    // Sync to playingXIs for upcoming matches
    const newXI = presets[nextPreset] && presets[nextPreset].length === 11 ? presets[nextPreset] : presets.LU1;
    if (!newGameData.playingXIs) newGameData.playingXIs = {};
    if (!newGameData.playingXIs[loserId]) newGameData.playingXIs[loserId] = {};
    newGameData.playingXIs[loserId][format] = [...newXI];

    tacticalChanges.push(`${loserTeam.name}: Switched from ${currentActive} to ${nextPreset} [${reason}]`);

    return { updatedGameData: newGameData, tacticalChanges };
};

export interface PlayingConditionInputs {
    weather?: 'Sunny' | 'Overcast' | 'Rainy' | 'Humid' | 'Dry' | string;
    pitch?: string;
    outfieldSpeed?: 'Fast' | 'Medium' | 'Slow' | 'Lightning' | string;
}

const SPIN_SUBTYPES = new Set(['ls', 'os', 'lals', 'laos', 'lac']);
const PACE_SUBTYPES = new Set(['fb', 'fbs', 'm', 'mv']);

const isSpinAllRounder = (p: Player): boolean => {
    if (p.role !== PlayerRole.ALL_ROUNDER) return false;
    const sub = (p.bowlingSubType || '').toLowerCase();
    return SPIN_SUBTYPES.has(sub) || sub.includes('ob') || sub.includes('lb') || sub.includes('sla') || sub.includes('spin');
};

const isPaceAllRounder = (p: Player): boolean => {
    if (p.role !== PlayerRole.ALL_ROUNDER) return false;
    const sub = (p.bowlingSubType || '').toLowerCase();
    return PACE_SUBTYPES.has(sub) || (!isSpinAllRounder(p) && Boolean(sub));
};

export const describeConditionStrategy = (conditions: PlayingConditionInputs): string => {
    const weather = (conditions.weather || 'Sunny').toLowerCase();
    const pitch = (conditions.pitch || '').toLowerCase();
    const outfield = (conditions.outfieldSpeed || 'Medium').toLowerCase();

    const favorsPace = weather === 'overcast' || weather === 'humid' || pitch.includes('green');
    const favorsSpin = weather === 'dry' || pitch.includes('dusty') || pitch.includes('spin') || pitch.includes('cracked') || pitch.includes('slow');
    const rainDls = weather === 'rainy';
    const favorsBatting = weather === 'sunny' || pitch.includes('batting') || pitch.includes('50m') || outfield === 'fast' || outfield === 'lightning';

    if (rainDls) return 'Rain / DLS Setup: Packed all-rounders, explosive hitters at #1–#4 & death bowlers';
    if (favorsPace && !favorsSpin) return 'Pace & Seam Setup: Extra fast bowlers, seam all-rounders & technical top order';
    if (favorsSpin && !favorsPace) return 'Spin Trap Setup: Extra spinners, spin all-rounders & middle-overs stroke-makers';
    if (favorsBatting) return 'Deep Batting Setup: Extra specialist batters, power-hitters promoted up the order';
    return 'Balanced Match Setup: Equal pace/spin bowling options & structured batting core';
};

/**
 * Builds an optimal, injury-free, foreign-quota-compliant Playing XI conditioned
 * for the active match's weather, pitch type, and outfield speed.
 */
export const buildConditionedXI = (
    squad: Player[],
    format: Format,
    conditions: PlayingConditionInputs
): string[] => {
    if (!squad || squad.length === 0) return [];

    const maxForeignAllowed = getMaxForeignPlayersForFormat(format);
    const availablePlayers = squad.filter(p => !p.injury && !(p.contractClauses?.restMatchesRemaining && p.contractClauses.restMatchesRemaining > 0));
    const activePool = availablePlayers.length >= 11 ? availablePlayers : squad;
    const weather = (conditions.weather || 'Sunny').toLowerCase();
    const pitch = (conditions.pitch || '').toLowerCase();
    const outfield = (conditions.outfieldSpeed || 'Medium').toLowerCase();

    const favorsPace = weather === 'overcast' || weather === 'humid' || pitch.includes('green');
    const favorsSpin = weather === 'dry' || pitch.includes('dusty') || pitch.includes('spin') || pitch.includes('cracked') || pitch.includes('slow');
    const favorsBatting = weather === 'sunny' || pitch.includes('batting') || pitch.includes('50m') || outfield === 'fast' || outfield === 'lightning';
    const rainDls = weather === 'rainy';
    const isShortFormat = isTheSixtyFormat(format) || isT20Format(format);

    const scorePlayerForConditions = (p: Player): number => {
        let score = (p.battingSkill * 0.52) + (p.secondarySkill * 0.48);
        if (p.form) score += (p.form - 70) * 0.3;

        const isFast = p.role === PlayerRole.FAST_BOWLER;
        const isSpin = p.role === PlayerRole.SPIN_BOWLER;
        const isAR = p.role === PlayerRole.ALL_ROUNDER;
        const isBat = p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER;

        if (favorsPace) {
            if (isFast) score += 28;
            if (isPaceAllRounder(p)) score += 18;
            if (isSpin) score -= 12;
            if (isBat && (p.style === 'D' || p.style === 'N')) score += 12;
            if (isBat && p.style === 'A') score -= 4;
        }
        if (favorsSpin) {
            if (isSpin) score += 30;
            if (isSpinAllRounder(p)) score += 20;
            if (isFast) score -= 10;
            if (isBat && (p.style === 'N' || p.style === 'A')) score += 8;
        }
        if (favorsBatting) {
            if (isBat) score += 16;
            if (p.isPowerHitter) score += 18;
            if (p.isFinisher) score += 14;
            if (p.style === 'A') score += 12;
            if (p.style === 'D') score -= 8;
            if (isFast || isSpin) score -= 6;
        }
        if (rainDls) {
            if (isAR) score += 22;
            if (p.isPowerHitter) score += 16;
            if (p.isFinisher) score += 12;
            if (p.isDeathBowler) score += 14;
            if (p.style === 'A') score += 10;
            if (p.style === 'D') score -= 12;
        }
        if (isShortFormat && !favorsPace) {
            if (p.isPowerHitter) score += 6;
            if (p.isDeathBowler) score += 6;
        }
        if (outfield === 'slow' && isBat && p.style === 'D') {
            score += 6;
        }
        if (isAR) score += 6;
        return score;
    };

    const scoreBattingOrder = (p: Player): number => {
        let batRank = p.battingSkill;
        if (favorsBatting || rainDls) {
            if (p.isPowerHitter) batRank += 18;
            if (p.style === 'A') batRank += 12;
            if (p.isFinisher) batRank += 8;
            if (p.style === 'D') batRank -= 12;
        } else if (favorsPace) {
            if (p.style === 'D') batRank += 14;
            if (p.style === 'N') batRank += 10;
            if (p.isOpener) batRank += 8;
            if (p.style === 'A') batRank -= 4;
        } else if (favorsSpin) {
            if (p.style === 'N') batRank += 10;
            if (p.isFinisher) batRank += 6;
        }
        return batRank + (p.form ? (p.form - 70) * 0.2 : 0);
    };

    const selected = new Set<string>();
    let foreignCount = 0;
    let emergingCount = 0;

    const tryAdd = (p?: Player): boolean => {
        if (!p || selected.has(p.id)) return false;
        if (p.isForeign && foreignCount >= maxForeignAllowed) return false;
        if (p.isEmerging && emergingCount >= 1) return false;
        selected.add(p.id);
        if (p.isForeign) foreignCount++;
        if (p.isEmerging) emergingCount++;
        return true;
    };

    // 1. Wicket-Keeper (1)
    const wks = activePool
        .filter(p => p.role === PlayerRole.WICKET_KEEPER)
        .sort((a, b) => scorePlayerForConditions(b) - scorePlayerForConditions(a));
    for (const wk of wks) {
        if (tryAdd(wk)) break;
    }

    // 2. Two Openers (condition-ranked so aggressive vs anchor openers swap order & selection)
    const openers = activePool
        .filter(p => p.isOpener || p.role === PlayerRole.BATSMAN)
        .sort((a, b) => {
            const aOp = (a.isOpener ? 22 : 0) + scoreBattingOrder(a);
            const bOp = (b.isOpener ? 22 : 0) + scoreBattingOrder(b);
            return bOp - aOp;
        });
    let opCount = 0;
    for (const op of openers) {
        if (opCount >= 2) break;
        if (tryAdd(op)) opCount++;
    }

    // 3. Condition-driven Specialist Bowler Quotas
    const paceBowlers = activePool
        .filter(p => p.role === PlayerRole.FAST_BOWLER)
        .sort((a, b) => scorePlayerForConditions(b) - scorePlayerForConditions(a));
    const spinBowlers = activePool
        .filter(p => p.role === PlayerRole.SPIN_BOWLER)
        .sort((a, b) => scorePlayerForConditions(b) - scorePlayerForConditions(a));

    const targetPace = favorsPace && !favorsSpin ? 3 : favorsSpin && !favorsPace ? 1 : favorsBatting ? 2 : 2;
    const targetSpin = favorsSpin && !favorsPace ? 3 : favorsPace && !favorsSpin ? 1 : 1;

    let paceAdded = 0;
    for (const b of paceBowlers) {
        if (paceAdded >= targetPace || selected.size >= 11) break;
        if (tryAdd(b)) paceAdded++;
    }
    let spinAdded = 0;
    for (const b of spinBowlers) {
        if (spinAdded >= targetSpin || selected.size >= 11) break;
        if (tryAdd(b)) spinAdded++;
    }

    // 4. Condition-driven All-Rounders (seam ARs vs spin ARs vs batting/DLS ARs)
    const ars = activePool
        .filter(p => p.role === PlayerRole.ALL_ROUNDER)
        .sort((a, b) => scorePlayerForConditions(b) - scorePlayerForConditions(a));
    const targetARs = rainDls ? 3 : favorsBatting ? 2 : 2;
    let arAdded = 0;
    for (const ar of ars) {
        if (arAdded >= targetARs || selected.size >= 11) break;
        if (tryAdd(ar)) arAdded++;
    }

    // 5. Fill remaining slots by role preference for conditions
    const rest = [...activePool].sort((a, b) => scorePlayerForConditions(b) - scorePlayerForConditions(a));
    for (const p of rest) {
        if (selected.size >= 11) break;
        tryAdd(p);
    }

    // Fallback if foreign quota couldn't fill 11
    if (selected.size < 11) {
        for (const p of rest) {
            if (selected.size >= 11) break;
            selected.add(p.id);
        }
    }

    // Order realistically and dynamically by condition batting order:
    // Openers (sorted by condition) -> Top/Middle Batters & WK -> All-Rounders -> Bowlers
    const chosen = Array.from(selected).map(id => activePool.find(p => p.id === id)!).filter(Boolean);
    const ordered: Player[] = [];
    const seen = new Set<string>();
    const pushP = (p: Player) => {
        if (p && !seen.has(p.id)) {
            seen.add(p.id);
            ordered.push(p);
        }
    };

    const sortedOpeners = chosen
        .filter(p => p.isOpener && (p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER))
        .sort((a, b) => scoreBattingOrder(b) - scoreBattingOrder(a));
    sortedOpeners.forEach(pushP);

    chosen
        .filter(p => p.isOpener)
        .sort((a, b) => scoreBattingOrder(b) - scoreBattingOrder(a))
        .forEach(pushP);

    chosen
        .filter(p => p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER)
        .sort((a, b) => scoreBattingOrder(b) - scoreBattingOrder(a))
        .forEach(pushP);

    chosen
        .filter(p => p.role === PlayerRole.ALL_ROUNDER)
        .sort((a, b) => scoreBattingOrder(b) - scoreBattingOrder(a))
        .forEach(pushP);

    chosen
        .filter(p => p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER)
        .sort((a, b) => b.battingSkill - a.battingSkill)
        .forEach(pushP);

    chosen.forEach(pushP);

    return ordered.slice(0, 11).map(p => p.id);
};

export interface PlayerRoleBadgeInfo {
    isCaptain: boolean;
    isViceCaptain: boolean;
    isWicketKeeper: boolean;
    isForeign: boolean;
    isNew: boolean;
}

/**
 * Resolves captain (C), vice-captain (VC), wicketkeeper (WK), foreign (F), and newly-introduced (NEW) badges
 * for any player inside a team's matchday Playing XI.
 */
export const resolvePlayerRoleBadges = (
    player: Player,
    team: Team | undefined,
    format: Format,
    previousXIIds?: string[],
    designatedWkId?: string
): PlayerRoleBadgeInfo => {
    const captainId = team?.captains?.[format] || team?.captainId || team?.squad.find(p => p.contractClauses?.rolePromise === 'CAPTAIN')?.id;
    const viceCaptainId = team?.viceCaptains?.[format] || team?.viceCaptainId || team?.squad.find(p => p.contractClauses?.rolePromise === 'VICE_CAPTAIN')?.id;

    const isCaptain = Boolean(captainId ? player.id === captainId : player.contractClauses?.rolePromise === 'CAPTAIN');
    const isViceCaptain = !isCaptain && Boolean(viceCaptainId ? player.id === viceCaptainId : player.contractClauses?.rolePromise === 'VICE_CAPTAIN');
    const isWicketKeeper = designatedWkId
        ? player.id === designatedWkId
        : player.role === PlayerRole.WICKET_KEEPER;
    const isForeign = Boolean(player.isForeign);
    const isNew = previousXIIds && previousXIIds.length > 0
        ? !previousXIIds.includes(player.id)
        : Boolean(player.contractClauses?.signedViaDirectPreAuction);

    return { isCaptain, isViceCaptain, isWicketKeeper, isForeign, isNew };
};

/**
 * Validates or repairs a team's saved Playing XI against current squad membership,
 * injuries, workload rest clauses, and format overseas quotas.
 */
export const validateOrRepairXI = (
    squad: Player[],
    savedXIIds: string[] | undefined,
    format: Format,
    conditions: PlayingConditionInputs
): Player[] => {
    if (!squad || squad.length === 0) return [];
    const maxForeignAllowed = getMaxForeignPlayersForFormat(format);
    const isEligible = (p: Player) => !p.injury && !(p.contractClauses?.restMatchesRemaining && p.contractClauses.restMatchesRemaining > 0);
    const healthyPool = squad.filter(isEligible);
    const pool = healthyPool.length >= 11 ? healthyPool : squad;

    const kept: Player[] = [];
    const seen = new Set<string>();
    let foreignCount = 0;
    let emergingCount = 0;

    if (savedXIIds && savedXIIds.length > 0) {
        for (const id of savedXIIds) {
            if (kept.length >= 11) break;
            const p = pool.find(sp => sp.id === id);
            if (!p || seen.has(p.id)) continue;
            if (p.isForeign && foreignCount >= maxForeignAllowed) continue;
            if (p.isEmerging && emergingCount >= 1) continue;
            seen.add(p.id);
            kept.push(p);
            if (p.isForeign) foreignCount++;
            if (p.isEmerging) emergingCount++;
        }
    }

    if (kept.length < 11) {
        const conditionedIds = buildConditionedXI(pool, format, conditions);
        for (const cid of conditionedIds) {
            if (kept.length >= 11) break;
            const p = pool.find(sp => sp.id === cid);
            if (!p || seen.has(p.id)) continue;
            if (p.isForeign && foreignCount >= maxForeignAllowed) continue;
            if (p.isEmerging && emergingCount >= 1) continue;
            seen.add(p.id);
            kept.push(p);
            if (p.isForeign) foreignCount++;
            if (p.isEmerging) emergingCount++;
        }
        for (const p of pool) {
            if (kept.length >= 11) break;
            if (seen.has(p.id)) continue;
            if (p.isForeign && foreignCount >= maxForeignAllowed) continue;
            if (p.isEmerging && emergingCount >= 1) continue;
            seen.add(p.id);
            kept.push(p);
            if (p.isForeign) foreignCount++;
            if (p.isEmerging) emergingCount++;
        }
        for (const p of squad) {
            if (kept.length >= 11) break;
            if (seen.has(p.id)) continue;
            seen.add(p.id);
            kept.push(p);
        }
    }

    return kept.slice(0, 11);
};

/**
 * Selects a dynamic, condition-aware, form-responsive Playing XI for AI franchises
 * every matchday so teams never run the exact same static 11 all season long.
 */
export const selectDynamicMatchXI = (
    team: Team,
    format: Format,
    conditions: PlayingConditionInputs,
    previousXIIds?: string[],
    matchSeed: number | string = 1
): Player[] => {
    const squad = team.squad || [];
    if (squad.length === 0) return [];
    if (squad.length <= 11) return validateOrRepairXI(squad, squad.map(p => p.id), format, conditions);

    const maxForeignAllowed = getMaxForeignPlayersForFormat(format);
    const isAvailable = (p: Player) => !p.injury && !(p.contractClauses?.restMatchesRemaining && p.contractClauses.restMatchesRemaining > 0);
    const healthyPool = squad.filter(isAvailable);
    const activePool = healthyPool.length >= 11 ? healthyPool : squad;

    // 1. Start from match-conditions tactical XI
    const baseIds = buildConditionedXI(activePool, format, conditions);
    const chosen = new Map<string, Player>();
    baseIds.forEach(id => {
        const p = activePool.find(sp => sp.id === id);
        if (p) chosen.set(p.id, p);
    });

    // Lock core anchors: captain, highest-rated WK, and promoted direct signings
    const captainId = team.captains?.[format] || team.captainId;
    const lockedIds = new Set<string>();
    if (captainId && chosen.has(captainId)) lockedIds.add(captainId);

    const activeWK = Array.from(chosen.values()).find(p => p.role === PlayerRole.WICKET_KEEPER);
    if (activeWK) lockedIds.add(activeWK.id);

    // Ensure captain if healthy is always in XI
    if (captainId && !chosen.has(captainId)) {
        const capPlayer = activePool.find(p => p.id === captainId);
        if (capPlayer) {
            const dropCandidate = Array.from(chosen.values()).reverse().find(p =>
                !lockedIds.has(p.id) && (capPlayer.isForeign ? p.isForeign || Array.from(chosen.values()).filter(x => x.isForeign).length < maxForeignAllowed : true)
            );
            if (dropCandidate) {
                chosen.delete(dropCandidate.id);
                chosen.set(capPlayer.id, capPlayer);
                lockedIds.add(capPlayer.id);
            }
        }
    }

    // 2. Deterministic per-match rotation check so AI franchises rotate 1-3 squad players based on form, fatigue & pitch match
    const seedStr = `${team.id}-${format}-${matchSeed}`;
    let seedHash = 0;
    for (let i = 0; i < seedStr.length; i++) {
        seedHash = ((seedHash << 5) - seedHash) + seedStr.charCodeAt(i);
        seedHash |= 0;
    }

    const prevSet = new Set(previousXIIds || []);
    const benchCandidates = activePool
        .filter(p => !chosen.has(p.id))
        .map(p => {
            const formScore = (p.form ?? 72) - 70;
            const overall = Math.max(p.battingSkill, p.secondarySkill) * 0.65 + (p.battingSkill + p.secondarySkill) * 0.2;
            const freshBoost = prevSet.size > 0 && !prevSet.has(p.id) ? 5 : 0;
            const clauseBoost = p.contractClauses?.signedViaDirectPreAuction ? 4 : 0;
            const jitter = Math.abs(Math.sin(seedHash + p.name.length * 13)) * 11;
            return { player: p, score: overall + formScore * 0.45 + freshBoost + clauseBoost + jitter };
        })
        .sort((a, b) => b.score - a.score);

    const rotatableInXI = Array.from(chosen.values())
        .filter(p => !lockedIds.has(p.id))
        .map(p => {
            const formPenalty = (p.form ?? 72) < 68 ? -10 : 0;
            const overall = Math.max(p.battingSkill, p.secondarySkill) * 0.65 + (p.battingSkill + p.secondarySkill) * 0.2;
            const fatigueDip = prevSet.has(p.id) ? -4.5 : 0;
            return { player: p, score: overall + formPenalty + fatigueDip };
        })
        .sort((a, b) => a.score - b.score);

    const maxSwaps = activePool.length >= 16 ? 3 : 2;
    let swapsDone = 0;
    for (const candidate of benchCandidates) {
        if (swapsDone >= maxSwaps) break;
        const foreignInChosen = Array.from(chosen.values()).filter(p => p.isForeign).length;

        const targetDrop = rotatableInXI.find(r => {
            if (!chosen.has(r.player.id)) return false;
            // Maintain role continuity (bowler for bowler/AR, batter for batter/AR) and overseas cap
            const sameSideRole =
                r.player.role === candidate.player.role ||
                candidate.player.role === PlayerRole.ALL_ROUNDER ||
                (r.player.role === PlayerRole.BATSMAN && candidate.player.role === PlayerRole.WICKET_KEEPER);
            if (!sameSideRole) return false;
            if (candidate.player.isForeign && !r.player.isForeign && foreignInChosen >= maxForeignAllowed) return false;
            return candidate.score >= r.score - 2; // rotates when equal/better matchday readiness
        });

        if (targetDrop) {
            chosen.delete(targetDrop.player.id);
            chosen.set(candidate.player.id, candidate.player);
            swapsDone++;
        }
    }

    // Reorder cleanly by batting order: Openers -> Top/Middle Batters & WK -> AR -> Bowlers
    const chosenList = Array.from(chosen.values());
    const ordered: Player[] = [];
    const pushed = new Set<string>();
    const addOrdered = (p: Player) => {
        if (p && !pushed.has(p.id)) {
            pushed.add(p.id);
            ordered.push(p);
        }
    };

    chosenList.filter(p => p.isOpener).sort((a, b) => b.battingSkill - a.battingSkill).forEach(addOrdered);
    chosenList.filter(p => p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER).sort((a, b) => b.battingSkill - a.battingSkill).forEach(addOrdered);
    chosenList.filter(p => p.role === PlayerRole.ALL_ROUNDER).sort((a, b) => b.battingSkill - a.battingSkill).forEach(addOrdered);
    chosenList.filter(p => p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER).sort((a, b) => b.battingSkill - a.battingSkill).forEach(addOrdered);
    chosenList.forEach(addOrdered);

    return ordered.slice(0, 11);
};
