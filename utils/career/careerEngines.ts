import { BatterVsBowlerRecord, Format, GameData, Inning, MatchResult, PlayerRole, PlayerVsTeamRecord, Team, TeamVsTeamRecord, Player, PlayerSeasonEvaluation, DirectSigningRolePromise } from '../../types';

// --- recordsEngine.ts ---
export const parseBestBowlingFigures = (figures?: string): { wickets: number; runs: number } => {
    if (!figures || typeof figures !== 'string') return { wickets: 0, runs: 999 };
    const clean = figures.trim();
    if (clean === '-' || clean === '' || !clean.includes('/')) return { wickets: 0, runs: 999 };
    const [wStr, rStr] = clean.split('/');
    const wickets = Number(wStr);
    const runs = Number(rStr);
    if (!Number.isFinite(wickets) || !Number.isFinite(runs)) return { wickets: 0, runs: 999 };
    return { wickets, runs };
};

export const compareBestBowlingFigures = (a?: string, b?: string): number => {
    const fa = parseBestBowlingFigures(a);
    const fb = parseBestBowlingFigures(b);
    if (fa.wickets !== fb.wickets) return fa.wickets - fb.wickets;
    return fb.runs - fa.runs; // lower runs conceded is better for same wickets
};

export type MatchRecordsBundle = {
    batterVsBowler: BatterVsBowlerRecord[];
    teamVsTeam: TeamVsTeamRecord[];
    playerVsTeam: PlayerVsTeamRecord[];
};

const getOpponentTeam = (inningTeamId: string, result: MatchResult): { id: string; name: string } => {
    const inn1 = result.firstInning;
    const inn2 = result.secondInning;
    if (inningTeamId === inn1.teamId) {
        return { id: inn2.teamId, name: inn2.teamName };
    }
    return { id: inn1.teamId, name: inn1.teamName };
};

/**
 * Incrementally updates Team-vs-Team, Player-vs-Team, and Batter-vs-Bowler records
 * from a single completed match result.
 */
export const updateRecordsWithMatchResult = (
    existingRecords: MatchRecordsBundle | undefined,
    result: MatchResult,
    format: Format,
    teams: Team[]
): MatchRecordsBundle => {
    const teamVsTeam: TeamVsTeamRecord[] = [...(existingRecords?.teamVsTeam || [])];
    const playerVsTeam: PlayerVsTeamRecord[] = [...(existingRecords?.playerVsTeam || [])];
    const batterVsBowler: BatterVsBowlerRecord[] = [...(existingRecords?.batterVsBowler || [])];

    const teamAId = result.firstInning?.teamId;
    const teamBId = result.secondInning?.teamId;
    if (!teamAId || !teamBId || teamAId === teamBId) {
        return { teamVsTeam, playerVsTeam, batterVsBowler };
    }

    const teamAName = result.firstInning.teamName || teams.find(t => t.id === teamAId)?.name || teamAId;
    const teamBName = result.secondInning.teamName || teams.find(t => t.id === teamBId)?.name || teamBId;

    // 1. Canonical Team-vs-Team (sorted by id so pair always merges)
    const [canonAId, canonBId, canonAName, canonBName] =
        teamAId < teamBId
            ? [teamAId, teamBId, teamAName, teamBName]
            : [teamBId, teamAId, teamBName, teamAName];

    let tvtIdx = teamVsTeam.findIndex(
        r => (r.teamAId === canonAId && r.teamBId === canonBId) || (r.teamAId === canonBId && r.teamBId === canonAId)
    );
    if (tvtIdx === -1) {
        teamVsTeam.push({
            teamAId: canonAId,
            teamBId: canonBId,
            teamAName: canonAName,
            teamBName: canonBName,
            matches: 0,
            teamAWins: 0,
            teamBWins: 0,
            draws: 0,
            byFormat: {},
        });
        tvtIdx = teamVsTeam.length - 1;
    }

    const rec = { ...teamVsTeam[tvtIdx] };
    const isFlipped = rec.teamAId !== canonAId;
    const winnerId = result.winnerId;
    const isDraw = Boolean(result.isDraw || !winnerId);
    rec.matches += 1;
    const teamAWon = winnerId === rec.teamAId;
    const teamBWon = winnerId === rec.teamBId;
    rec.teamAWins = (rec.teamAWins || 0) + (teamAWon ? 1 : 0);
    rec.teamBWins = (rec.teamBWins || 0) + (teamBWon ? 1 : 0);
    rec.draws = (rec.draws || 0) + (isDraw ? 1 : 0);

    const fmtBucket = { ...(rec.byFormat?.[format] || { matches: 0, teamAWins: 0, teamBWins: 0, draws: 0 }) };
    fmtBucket.matches += 1;
    if (teamAWon) fmtBucket.teamAWins += 1;
    else if (teamBWon) fmtBucket.teamBWins += 1;
    else if (isDraw) fmtBucket.draws += 1;
    rec.byFormat = { ...(rec.byFormat || {}), [format]: fmtBucket };
    if (!isFlipped) {
        rec.teamAName = canonAName;
        rec.teamBName = canonBName;
    }
    teamVsTeam[tvtIdx] = rec;

    // Helper for player role lookup
    const roleMap = new Map<string, PlayerRole>();
    teams.forEach(t => t.squad.forEach(p => roleMap.set(p.id, p.role)));

    const upsertPlayerVsTeam = (playerId: string, playerName: string, vsTeamId: string, vsTeamName: string) => {
        let idx = playerVsTeam.findIndex(r => r.playerId === playerId && r.vsTeamId === vsTeamId);
        if (idx === -1) {
            playerVsTeam.push({
                playerId,
                playerName,
                playerRole: roleMap.get(playerId) || PlayerRole.BATSMAN,
                vsTeamId,
                vsTeamName,
                runs: 0,
                balls: 0,
                dismissals: 0,
                wickets: 0,
                runsConceded: 0,
                ballsBowled: 0,
            });
            idx = playerVsTeam.length - 1;
        }
        return idx;
    };

    const upsertH2H = (batterId: string, batterName: string, bowlerId: string, bowlerName: string) => {
        let idx = batterVsBowler.findIndex(r => r.batterId === batterId && r.bowlerId === bowlerId);
        if (idx === -1) {
            batterVsBowler.push({
                batterId,
                batterName,
                bowlerId,
                bowlerName,
                runs: 0,
                balls: 0,
                dismissals: 0,
            });
            idx = batterVsBowler.length - 1;
        }
        return idx;
    };

    const allInnings = [result.firstInning, result.secondInning, result.thirdInning, result.fourthInning].filter(
        Boolean
    ) as Inning[];

    const bowlerNameById = new Map<string, string>();
    allInnings.forEach(inn => inn.bowling?.forEach(b => bowlerNameById.set(b.playerId, b.playerName)));

    allInnings.forEach(inn => {
        const opp = getOpponentTeam(inn.teamId, result);
        const bowlingTeamId = inn.teamId;
        const bowlingTeamName = inn.teamName || teams.find(t => t.id === bowlingTeamId)?.name || bowlingTeamId;

        inn.batting?.forEach(bat => {
            if (!bat.playerId) return;
            const idx = upsertPlayerVsTeam(bat.playerId, bat.playerName, opp.id, opp.name);
            const cur = { ...playerVsTeam[idx] };
            cur.runs += bat.runs || 0;
            cur.balls += bat.balls || 0;
            cur.dismissals += bat.isOut ? 1 : 0;
            playerVsTeam[idx] = cur;

            // If no ball-by-ball deliveries are stored, still capture bowler dismissal H2H
            if ((!inn.deliveries || inn.deliveries.length === 0) && bat.isOut && bat.dismissal?.bowlerId) {
                const bowlerId = bat.dismissal.bowlerId;
                const bowlerName = bowlerNameById.get(bowlerId) || 'Bowler';
                const hIdx = upsertH2H(bat.playerId, bat.playerName, bowlerId, bowlerName);
                const h = { ...batterVsBowler[hIdx] };
                h.dismissals += 1;
                h.balls += Math.max(1, Math.min(bat.balls || 1, 6));
                batterVsBowler[hIdx] = h;
            }
        });

        inn.bowling?.forEach(bowl => {
            if (!bowl.playerId) return;
            const idx = upsertPlayerVsTeam(bowl.playerId, bowl.playerName, bowlingTeamId, bowlingTeamName);
            const cur = { ...playerVsTeam[idx] };
            cur.wickets += bowl.wickets || 0;
            cur.runsConceded += bowl.runsConceded || 0;
            cur.ballsBowled += bowl.ballsBowled || 0;
            playerVsTeam[idx] = cur;
        });

        if (inn.deliveries && inn.deliveries.length > 0) {
            inn.deliveries.forEach(del => {
                if (!del.strikerId || !del.bowlerId) return;
                const hIdx = upsertH2H(del.strikerId, del.strikerName, del.bowlerId, del.bowlerName);
                const h = { ...batterVsBowler[hIdx] };
                h.runs += del.runs || 0;
                h.balls += 1;
                if (del.isWicket) h.dismissals += 1;
                batterVsBowler[hIdx] = h;
            });
        }
    });

    return { teamVsTeam, playerVsTeam, batterVsBowler };
};

/**
 * Backfills empty or stale head-to-head records from all saved match results.
 * Safe and idempotent for migrating legacy career saves.
 */
export const backfillRecordsFromGameData = (gameData: GameData): MatchRecordsBundle => {
    let records: MatchRecordsBundle = { teamVsTeam: [], playerVsTeam: [], batterVsBowler: [] };
    const seen = new Set<string>();

    const allFormats = Object.values(Format);
    allFormats.forEach(fmt => {
        const list = gameData.matchResults?.[fmt] || [];
        list.forEach(res => {
            if (!res?.firstInning?.teamId || !res?.secondInning?.teamId) return;
            const key = `${fmt}-${res.season ?? gameData.currentSeason}-${res.matchNumber}-${res.firstInning.teamId}-${res.secondInning.teamId}`;
            if (seen.has(key)) return;
            seen.add(key);
            records = updateRecordsWithMatchResult(records, res, fmt, gameData.teams || []);
        });
    });

    return records;
};

// --- seasonEvaluation.ts ---
/**
 * Computes the Season Performance Evaluation for a player across all formats played in a season.
 * Evaluates Batters, Bowlers, All-rounders, and Fielders with composite ratings and creates a 0-100 Performance Score.
 */
export const calculatePlayerSeasonEvaluation = (
    player: Player,
    seasonNumber: number,
    matchResultsThisSeason?: MatchResult[]
): PlayerSeasonEvaluation => {
    const formats: Format[] = [Format.T10, Format.T20, Format.ODI, Format.SHIELD, Format.WLT20];

    // Aggregate stats across formats for the current season
    let totalMatches = 0;
    let totalRuns = 0;
    let totalBallsFaced = 0;
    let totalDismissals = 0;
    let highestScore = 0;
    let totalFifties = 0;
    let totalHundreds = 0;
    let totalFours = 0;
    let totalSixes = 0;
    let totalPOTMs = 0;

    let totalWickets = 0;
    let totalBallsBowled = 0;
    let totalRunsConceded = 0;
    let total3W = 0;
    let total5W = 0;

    let totalCatches = 0;
    let totalRunOuts = 0;

    // Phase aggregates
    let ppBatRuns = 0, ppBatBalls = 0, ppBatOuts = 0;
    let doBatRuns = 0, doBatBalls = 0, doBatOuts = 0;
    let ppBowlWkts = 0, ppBowlRuns = 0, ppBowlBalls = 0;
    let doBowlWkts = 0, doBowlRuns = 0, doBowlBalls = 0;

    formats.forEach(f => {
        const s = player.stats[f];
        if (!s) return;

        totalMatches += s.matches || 0;
        totalRuns += s.runs || 0;
        totalBallsFaced += s.ballsFaced || 0;
        totalDismissals += s.dismissals || 0;
        if ((s.highestScore || 0) > highestScore) highestScore = s.highestScore;
        totalFifties += s.fifties || 0;
        totalHundreds += s.hundreds || 0;
        totalFours += s.fours || 0;
        totalSixes += s.sixes || 0;
        totalPOTMs += s.manOfTheMatchAwards || 0;

        totalWickets += s.wickets || 0;
        totalBallsBowled += s.ballsBowled || 0;
        totalRunsConceded += s.runsConceded || 0;
        total3W += s.threeWicketHauls || 0;
        total5W += s.fiveWicketHauls || 0;

        totalCatches += s.catches || 0;
        totalRunOuts += s.runOuts || 0;

        if (s.phaseStats) {
            ppBatRuns += s.phaseStats.batting.pp.runs || 0;
            ppBatBalls += s.phaseStats.batting.pp.balls || 0;
            ppBatOuts += s.phaseStats.batting.pp.dismissals || 0;

            doBatRuns += s.phaseStats.batting.do.runs || 0;
            doBatBalls += s.phaseStats.batting.do.balls || 0;
            doBatOuts += s.phaseStats.batting.do.dismissals || 0;

            ppBowlWkts += s.phaseStats.bowling.pp.wickets || 0;
            ppBowlRuns += s.phaseStats.bowling.pp.runsConceded || 0;
            ppBowlBalls += s.phaseStats.bowling.pp.ballsBowled || 0;

            doBowlWkts += s.phaseStats.bowling.do.wickets || 0;
            doBowlRuns += s.phaseStats.bowling.do.runsConceded || 0;
            doBowlBalls += s.phaseStats.bowling.do.ballsBowled || 0;
        }
    });

    // Also integrate player.worldLeagueStats if player participated in World League T20
    if (player.worldLeagueStats && player.worldLeagueStats.matches > 0) {
        const ws = player.worldLeagueStats;
        totalMatches += ws.matches;
        totalRuns += ws.runs;
        totalBallsFaced += ws.ballsFaced;
        totalDismissals += ws.dismissals;
        if (ws.highestScore > highestScore) highestScore = ws.highestScore;
        totalFifties += ws.fifties;
        totalHundreds += ws.hundreds;
        totalFours += ws.fours;
        totalSixes += ws.sixes;
        totalPOTMs += ws.manOfTheMatchAwards;

        totalWickets += ws.wickets;
        totalBallsBowled += ws.ballsBowled;
        totalRunsConceded += ws.runsConceded;
        total3W += ws.threeWicketHauls;
        total5W += ws.fiveWicketHauls;

        totalCatches += ws.catches;
        totalRunOuts += ws.runOuts;
    }

    // Batting Calculations
    const battingAverage = totalDismissals > 0 ? (totalRuns / totalDismissals) : totalRuns;
    const battingSR = totalBallsFaced > 0 ? (totalRuns / totalBallsFaced) * 100 : (player.battingSkill > 60 ? 120 : 90);

    // Consistency rating: Ratio of runs to innings and milestone frequency
    const totalInnings = Math.max(1, totalDismissals > 0 ? totalDismissals : Math.ceil(totalMatches * 0.8));
    const runsPerInning = totalRuns / totalInnings;
    const milestoneBonus = (totalFifties * 10) + (totalHundreds * 25);
    const consistencyRating = Math.min(100, Math.round(
        (Math.min(60, battingAverage) / 60) * 45 +
        (Math.min(50, runsPerInning) / 50) * 35 +
        (Math.min(50, milestoneBonus) / 50) * 20
    ));

    // Match Winning Innings (POTMs or significant scores)
    const matchWinningInnings = totalPOTMs + Math.floor(totalHundreds * 0.8) + Math.floor(totalFifties * 0.4);

    // Batting Score (0 - 100)
    // Weighted: Runs (30%), Average (25%), Strike Rate (20%), Milestones (15%), Match-winning impact (10%)
    let rawBattingScore = 0;
    if (totalRuns > 0 || player.role === PlayerRole.BATSMAN || player.role === PlayerRole.WICKET_KEEPER || player.role === PlayerRole.ALL_ROUNDER) {
        const runComponent = Math.min(100, (totalRuns / 450) * 100);
        const avgComponent = Math.min(100, (battingAverage / 45) * 100);
        const srComponent = Math.min(100, (battingSR / 160) * 100);
        const milestoneComponent = Math.min(100, ((totalFifties * 20 + totalHundreds * 45) / 150) * 100);
        const impactComponent = Math.min(100, (matchWinningInnings / 4) * 100);

        rawBattingScore = (runComponent * 0.30) + (avgComponent * 0.25) + (srComponent * 0.20) + (milestoneComponent * 0.15) + (impactComponent * 0.10);
        
        // Base baseline if player was lightly played but has strong skill
        if (totalMatches === 0) {
            rawBattingScore = Math.max(30, player.battingSkill * 0.85);
        }
    } else {
        rawBattingScore = Math.max(10, player.battingSkill * 0.5);
    }
    const battingScore = Math.min(100, Math.max(10, Math.round(rawBattingScore)));

    // Bowling Calculations
    const bowlingEconomy = totalBallsBowled > 0 ? (totalRunsConceded / totalBallsBowled) * 6 : 8.0;
    const bowlingAverage = totalWickets > 0 ? (totalRunsConceded / totalWickets) : (totalRunsConceded > 0 ? totalRunsConceded : 30.0);
    const bowlingSR = totalWickets > 0 ? (totalBallsBowled / totalWickets) : (totalBallsBowled > 0 ? totalBallsBowled : 24.0);
    const fourWicketHauls = total3W; // using 3W+ / 4W haul trackers
    const fiveWicketHauls = total5W;

    // Powerplay & Death over ratings
    const ppEcon = ppBowlBalls > 0 ? (ppBowlRuns / ppBowlBalls) * 6 : 7.2;
    const powerplayRating = Math.min(100, Math.max(20, Math.round(
        Math.max(0, 100 - (ppEcon * 8)) + (ppBowlWkts * 6)
    )));

    const doEcon = doBowlBalls > 0 ? (doBowlRuns / doBowlBalls) * 6 : 9.5;
    const deathOverRating = Math.min(100, Math.max(20, Math.round(
        Math.max(0, 100 - (doEcon * 7)) + (doBowlWkts * 8)
    )));

    // Bowling Score (0 - 100)
    // Weighted: Wickets (35%), Economy (25%), Average/SR (20%), Hauls (10%), Phase rating (10%)
    let rawBowlingScore = 0;
    if (totalWickets > 0 || totalBallsBowled > 0 || player.role === PlayerRole.FAST_BOWLER || player.role === PlayerRole.SPIN_BOWLER || player.role === PlayerRole.ALL_ROUNDER) {
        const wicketComponent = Math.min(100, (totalWickets / 22) * 100);
        const econComponent = Math.min(100, Math.max(0, 100 - (bowlingEconomy - 5.0) * 16));
        const avgSrComponent = Math.min(100, Math.max(0, 100 - (bowlingAverage - 15) * 2.5));
        const haulsComponent = Math.min(100, (fourWicketHauls * 30 + fiveWicketHauls * 60));
        const phaseComponent = (powerplayRating * 0.5) + (deathOverRating * 0.5);

        rawBowlingScore = (wicketComponent * 0.35) + (econComponent * 0.25) + (avgSrComponent * 0.20) + (haulsComponent * 0.10) + (phaseComponent * 0.10);
        
        if (totalMatches === 0) {
            rawBowlingScore = Math.max(30, player.secondarySkill * 0.85);
        }
    } else {
        rawBowlingScore = Math.max(10, player.secondarySkill * 0.4);
    }
    const bowlingScore = Math.min(100, Math.max(10, Math.round(rawBowlingScore)));

    // Fielding Calculations
    const stumpings = (player.role === PlayerRole.WICKET_KEEPER) ? Math.floor(totalCatches * 0.35) : 0;
    const totalDismissalsFielding = totalCatches + totalRunOuts + stumpings;
    const fieldingEfficiency = Math.min(99, Math.max(50, 70 + (totalDismissalsFielding * 2.5) + (player.age < 27 ? 6 : -4)));
    const fieldingScore = Math.min(100, Math.max(30, Math.round((totalDismissalsFielding * 6) + (fieldingEfficiency * 0.4))));

    // Composite Total Season Performance Score based on Role
    let compositeTotal = 50;
    if (player.role === PlayerRole.BATSMAN) {
        compositeTotal = (battingScore * 0.80) + (fieldingScore * 0.20);
    } else if (player.role === PlayerRole.WICKET_KEEPER) {
        compositeTotal = (battingScore * 0.65) + (fieldingScore * 0.35);
    } else if (player.role === PlayerRole.FAST_BOWLER || player.role === PlayerRole.SPIN_BOWLER) {
        compositeTotal = (bowlingScore * 0.80) + (fieldingScore * 0.15) + (battingScore * 0.05);
    } else if (player.role === PlayerRole.ALL_ROUNDER) {
        // Combined All-Rounder Performance
        compositeTotal = (battingScore * 0.46) + (bowlingScore * 0.46) + (fieldingScore * 0.08);
    }

    const totalScore = Math.min(99, Math.max(35, Math.round(compositeTotal)));

    // Assign Letter Grade
    let grade: 'S+' | 'S' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' = 'B';
    if (totalScore >= 92) grade = 'S+';
    else if (totalScore >= 85) grade = 'S';
    else if (totalScore >= 78) grade = 'A+';
    else if (totalScore >= 70) grade = 'A';
    else if (totalScore >= 62) grade = 'B+';
    else if (totalScore >= 52) grade = 'B';
    else if (totalScore >= 42) grade = 'C';
    else grade = 'D';

    return {
        season: seasonNumber,
        totalScore,
        battingScore,
        bowlingScore,
        fieldingScore,
        runs: totalRuns,
        average: parseFloat(battingAverage.toFixed(2)),
        strikeRate: parseFloat(battingSR.toFixed(2)),
        fifties: totalFifties,
        hundreds: totalHundreds,
        highestScore,
        consistencyRating,
        matchWinningInnings,
        wickets: totalWickets,
        economy: parseFloat(bowlingEconomy.toFixed(2)),
        bowlingAverage: parseFloat(bowlingAverage.toFixed(2)),
        bowlingStrikeRate: parseFloat(bowlingSR.toFixed(2)),
        fourWicketHauls,
        fiveWicketHauls,
        powerplayRating,
        deathOverRating,
        catches: totalCatches,
        runOuts: totalRunOuts,
        stumpings,
        fieldingEfficiency: parseFloat(fieldingEfficiency.toFixed(1)),
        grade
    };
};

/**
 * Runs full league evaluation on all players at season end.
 * Attaches evaluations to each player and updates previousSeasonPerformance & Champions League scores.
 */
export const evaluateAllPlayersForSeason = (
    allPlayers: Player[],
    seasonNumber: number,
    matchResults?: MatchResult[]
): Player[] => {
    return allPlayers.map(player => {
        const evaluation = calculatePlayerSeasonEvaluation(player, seasonNumber, matchResults);
        
        // Compute Champions League performance score (based on top tier matches / T20 performance)
        const t20Stats = player.stats[Format.T20];
        let clScore = evaluation.totalScore;
        if (t20Stats && t20Stats.matches > 0) {
            const clRuns = t20Stats.runs || 0;
            const clWkts = t20Stats.wickets || 0;
            clScore = Math.min(99, Math.round((clRuns * 0.15) + (clWkts * 3.5) + (evaluation.totalScore * 0.6)));
        }

        const history = player.seasonEvaluationsHistory || {};
        history[seasonNumber] = evaluation;

        return {
            ...player,
            seasonPerformanceScore: evaluation,
            seasonEvaluationsHistory: history,
            previousSeasonPerformance: evaluation.totalScore,
            championsLeaguePerformance: Math.max(40, clScore),
            form: Math.min(99, Math.max(45, Math.round(evaluation.totalScore * 0.85 + (player.age < 26 ? 10 : 5))))
        };
    });
};

// --- happinessEngine.ts ---
export const DEFAULT_PLAYER_HAPPINESS = 75;
export const RETENTION_REFUSAL_THRESHOLD = 42;

export const clampHappiness = (val: number): number => Math.max(10, Math.min(100, Math.round(val)));

export const getPlayerHappiness = (player: Player): number => {
    return typeof player.happiness === 'number' && Number.isFinite(player.happiness)
        ? clampHappiness(player.happiness)
        : DEFAULT_PLAYER_HAPPINESS;
};

export const getHappinessLabel = (happiness: number): { label: string; colorClass: string } => {
    if (happiness >= 80) return { label: 'Thrilled', colorClass: 'text-emerald-400' };
    if (happiness >= 65) return { label: 'Content', colorClass: 'text-teal-300' };
    if (happiness >= 50) return { label: 'Unsettled', colorClass: 'text-amber-300' };
    if (happiness >= 35) return { label: 'Unhappy', colorClass: 'text-orange-400' };
    return { label: 'Furious', colorClass: 'text-rose-400' };
};

export interface PromiseEvaluation {
    status: 'KEPT' | 'AT_RISK' | 'BROKEN' | 'NONE';
    notes: string;
    brokenFormats: string[];
    keptFormats: string[];
}

/**
 * Evaluates whether a team is currently honouring a player's Direct Signing
 * captaincy / vice-captaincy promises (per-format and legacy overall).
 */
export const evaluatePromiseStatusForPlayer = (player: Player, team: Team): PromiseEvaluation => {
    const clauses = player.contractClauses;
    if (!clauses) return { status: 'NONE', notes: '', brokenFormats: [], keptFormats: [] };
    if (clauses.promisedTeamId && clauses.promisedTeamId !== team.id) {
        return { status: 'NONE', notes: '', brokenFormats: [], keptFormats: [] };
    }

    const fmtPromises = clauses.formatRolePromises;
    const activeEntries = fmtPromises
        ? (Object.entries(fmtPromises) as [Format, DirectSigningRolePromise][]).filter(
              ([, role]) => role === 'CAPTAIN' || role === 'VICE_CAPTAIN'
          )
        : [];

    const brokenFormats: string[] = [];
    const keptFormats: string[] = [];

    if (activeEntries.length > 0) {
        const hasFmtCaps = Boolean(team.captains && Object.keys(team.captains).length > 0);
        const hasFmtVCs = Boolean(team.viceCaptains && Object.keys(team.viceCaptains).length > 0) || (hasFmtCaps && team.viceCaptains !== undefined);
        activeEntries.forEach(([fmt, promisedRole]) => {
            const actualCap = hasFmtCaps ? team.captains?.[fmt] : team.captainId;
            const actualVC = hasFmtVCs ? team.viceCaptains?.[fmt] : team.viceCaptainId;
            if (promisedRole === 'CAPTAIN') {
                if (actualCap === player.id) keptFormats.push(`${fmt} (C)`);
                else brokenFormats.push(`${fmt} (C)`);
            } else if (promisedRole === 'VICE_CAPTAIN') {
                if (actualVC === player.id || actualCap === player.id) keptFormats.push(`${fmt} (VC)`);
                else brokenFormats.push(`${fmt} (VC)`);
            }
        });
    } else if (clauses.rolePromise === 'CAPTAIN' || clauses.rolePromise === 'VICE_CAPTAIN') {
        const isCapAnywhere =
            team.captainId === player.id || Object.values(team.captains || {}).includes(player.id);
        const isVCAnywhere =
            team.viceCaptainId === player.id || Object.values(team.viceCaptains || {}).includes(player.id);
        if (clauses.rolePromise === 'CAPTAIN') {
            if (isCapAnywhere) keptFormats.push('Squad (C)');
            else brokenFormats.push('Squad (C)');
        } else {
            if (isVCAnywhere || isCapAnywhere) keptFormats.push('Squad (VC)');
            else brokenFormats.push('Squad (VC)');
        }
    } else {
        return { status: 'NONE', notes: '', brokenFormats: [], keptFormats: [] };
    }

    if (brokenFormats.length === 0) {
        return {
            status: 'KEPT',
            notes: `Leadership promise honoured: ${keptFormats.join(', ')}`,
            brokenFormats,
            keptFormats,
        };
    }
    if (keptFormats.length > 0) {
        return {
            status: 'AT_RISK',
            notes: `Partially broken (${brokenFormats.join(', ')} missing)`,
            brokenFormats,
            keptFormats,
        };
    }
    return {
        status: 'BROKEN',
        notes: `Broken promise: ${brokenFormats.join(', ')} not honoured`,
        brokenFormats,
        keptFormats,
    };
};

/**
 * Enforces Direct Signing per-format captaincy & vice-captaincy promises onto a team
 * without overwriting other players' promised formats.
 */
export const applyPromiseEnforcementToTeam = (team: Team): Team => {
    const squad = team.squad || [];
    if (squad.length === 0) return team;

    const formats = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];
    const squadIds = new Set(squad.map(p => p.id));

    const captains: { [key in Format]?: string } = { ...(team.captains || {}) };
    const viceCaptains: { [key in Format]?: string } = { ...(team.viceCaptains || {}) };

    // Remove captains/VCs who are no longer on this squad
    formats.forEach(fmt => {
        if (captains[fmt] && !squadIds.has(captains[fmt]!)) delete captains[fmt];
        if (viceCaptains[fmt] && !squadIds.has(viceCaptains[fmt]!)) delete viceCaptains[fmt];
    });

    // Apply explicit per-format promises first
    formats.forEach(fmt => {
        const promisedCap = squad.find(
            p =>
                p.contractClauses?.formatRolePromises?.[fmt] === 'CAPTAIN' &&
                (!p.contractClauses.promisedTeamId || p.contractClauses.promisedTeamId === team.id)
        );
        if (promisedCap) {
            captains[fmt] = promisedCap.id;
        }

        const promisedVC = squad.find(
            p =>
                p.id !== captains[fmt] &&
                p.contractClauses?.formatRolePromises?.[fmt] === 'VICE_CAPTAIN' &&
                (!p.contractClauses.promisedTeamId || p.contractClauses.promisedTeamId === team.id)
        );
        if (promisedVC) {
            viceCaptains[fmt] = promisedVC.id;
        }
    });

    // Apply legacy single rolePromise only for formats without an explicit promise
    const legacyCap = squad.find(
        p =>
            !p.contractClauses?.formatRolePromises &&
            p.contractClauses?.rolePromise === 'CAPTAIN' &&
            (!p.contractClauses.promisedTeamId || p.contractClauses.promisedTeamId === team.id)
    );
    const legacyVC = squad.find(
        p =>
            !p.contractClauses?.formatRolePromises &&
            p.contractClauses?.rolePromise === 'VICE_CAPTAIN' &&
            (!p.contractClauses.promisedTeamId || p.contractClauses.promisedTeamId === team.id)
    );

    formats.forEach(fmt => {
        if (!captains[fmt] && legacyCap) captains[fmt] = legacyCap.id;
        if (!viceCaptains[fmt] && legacyVC && legacyVC.id !== captains[fmt]) viceCaptains[fmt] = legacyVC.id;
    });

    const primaryCap = captains[Format.T20] || captains[Format.ODI] || captains[Format.T10] || captains[Format.SHIELD] || (team.captainId && squadIds.has(team.captainId) ? team.captainId : null);
    const primaryVC = viceCaptains[Format.T20] || viceCaptains[Format.ODI] || viceCaptains[Format.T10] || viceCaptains[Format.SHIELD] || (team.viceCaptainId && squadIds.has(team.viceCaptainId) ? team.viceCaptainId : null);

    // Sync promiseStatus on each squad member
    const updatedSquad = squad.map(p => {
        const evalTeam: Team = { ...team, captains, viceCaptains, captainId: primaryCap, viceCaptainId: primaryVC };
        const pEval = evaluatePromiseStatusForPlayer(p, evalTeam);
        if (pEval.status === 'NONE') return p;
        return {
            ...p,
            contractClauses: {
                ...(p.contractClauses || {}),
                promiseStatus: pEval.status,
                promiseNotes: pEval.notes,
            },
        };
    });

    return {
        ...team,
        squad: updatedSquad,
        captains,
        viceCaptains,
        captainId: primaryCap,
        viceCaptainId: primaryVC,
    };
};

/**
 * Updates player happiness, benching counters, and promise statuses after a match.
 */
export const updateHappinessAfterMatch = (
    teams: Team[],
    allPlayers: Player[],
    result: MatchResult
): { teams: Team[]; allPlayers: Player[]; brokenPromiseEvents: { player: Player; team: Team; note: string }[] } => {
    const teamAId = result.firstInning?.teamId;
    const teamBId = result.secondInning?.teamId;
    const playingIds = new Set<string>();
    const highPerfIds = new Set<string>();

    [result.firstInning, result.secondInning, result.thirdInning, result.fourthInning]
        .filter(Boolean)
        .forEach(inn => {
            inn!.batting?.forEach(b => {
                playingIds.add(b.playerId);
                if (b.runs >= 45) highPerfIds.add(b.playerId);
            });
            inn!.bowling?.forEach(bw => {
                playingIds.add(bw.playerId);
                if (bw.wickets >= 3) highPerfIds.add(bw.playerId);
            });
        });

    const brokenPromiseEvents: { player: Player; team: Team; note: string }[] = [];
    const updatedPlayerMap = new Map<string, Player>();

    const updatedTeams = teams.map(team => {
        if (team.id !== teamAId && team.id !== teamBId) return team;
        const won = result.winnerId === team.id;
        const lost = Boolean(result.winnerId && result.winnerId !== team.id);

        const nextSquad = team.squad.map(p => {
            let h = getPlayerHappiness(p);
            let benched = p.benchedMatches || 0;
            let playedSeason = p.matchesPlayedThisSeason || 0;
            let reason = p.happinessReason || 'Steady camp morale';

            const played = playingIds.has(p.id);
            const isInjured = Boolean(p.injury);
            const isResting = (p.contractClauses?.restMatchesRemaining || 0) > 0;

            if (played) {
                benched = 0;
                playedSeason += 1;
                h += won ? 3 : lost ? -1 : 1;
                if (highPerfIds.has(p.id)) {
                    h += 3;
                    reason = 'Thriving after a strong match impact';
                } else if (won) {
                    reason = 'Boosted by team victory';
                }
            } else if (!isInjured && !isResting) {
                benched += 1;
                const ovr = Math.max(p.battingSkill, p.secondarySkill);
                const wantsXI = Boolean(p.contractClauses?.guaranteedXI) || ovr >= 78;
                if (benched >= 3 && wantsXI) {
                    h -= 5;
                    reason = `Frustrated after ${benched} straight matches on the bench`;
                } else if (benched >= 5) {
                    h -= 3;
                    reason = `Lacking game time (${benched} benched)`;
                }
            }

            const pEval = evaluatePromiseStatusForPlayer(p, team);
            let brokenCount = p.contractClauses?.brokenPromiseCount || 0;
            if (pEval.status === 'BROKEN') {
                h -= 7;
                brokenCount += 1;
                reason = pEval.notes;
                if (brokenCount === 1 || brokenCount % 3 === 0) {
                    brokenPromiseEvents.push({ player: p, team, note: pEval.notes });
                }
            } else if (pEval.status === 'AT_RISK') {
                h -= 3;
                reason = pEval.notes;
            } else if (pEval.status === 'KEPT') {
                h += 1;
            }

            const updated: Player = {
                ...p,
                happiness: clampHappiness(h),
                happinessReason: reason,
                benchedMatches: benched,
                matchesPlayedThisSeason: playedSeason,
                contractClauses: p.contractClauses
                    ? {
                          ...p.contractClauses,
                          promiseStatus: pEval.status === 'NONE' ? p.contractClauses.promiseStatus : pEval.status,
                          promiseNotes: pEval.notes || p.contractClauses.promiseNotes,
                          brokenPromiseCount: brokenCount,
                      }
                    : p.contractClauses,
            };
            updatedPlayerMap.set(p.id, updated);
            return updated;
        });

        return { ...team, squad: nextSquad };
    });

    const updatedAllPlayers = allPlayers.map(p => updatedPlayerMap.get(p.id) || p);
    return { teams: updatedTeams, allPlayers: updatedAllPlayers, brokenPromiseEvents };
};

export interface RetentionWillingnessResult {
    refuses: boolean;
    reason: string;
    happiness: number;
}

/**
 * Determines if a player refuses retention at the end of a season due to
 * broken promises, chronic benching, or low happiness.
 */
export const evaluateRetentionWillingness = (
    player: Player,
    team: Team,
    season: number
): RetentionWillingnessResult => {
    const happiness = getPlayerHappiness(player);
    const pEval = evaluatePromiseStatusForPlayer(player, team);
    const benched = player.benchedMatches || 0;
    const ovr = Math.max(player.battingSkill, player.secondarySkill);

    if (pEval.status === 'BROKEN') {
        return {
            refuses: true,
            reason: `Refuses retention: ${pEval.notes}`,
            happiness,
        };
    }

    if (benched >= 5 && ovr >= 76 && happiness < 58) {
        return {
            refuses: true,
            reason: `Refuses retention: Benched for ${benched} matches despite starter quality`,
            happiness,
        };
    }

    if (happiness < RETENTION_REFUSAL_THRESHOLD) {
        return {
            refuses: true,
            reason: player.happinessReason || `Refuses retention: Low happiness (${happiness}/100) in Season ${season}`,
            happiness,
        };
    }

    return {
        refuses: false,
        reason: 'Willing to re-sign',
        happiness,
    };
};
