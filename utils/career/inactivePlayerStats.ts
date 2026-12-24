import { Player, Format, PlayerRole, PlayerStats, Team } from '../../types';
import { generateSingleFormatInitialStats } from '../../data';
import { applyPromiseEnforcementToTeam } from './careerEngines';

/**
 * Generates realistic 5-match auto-generated baseline stats for a player for a given format
 * if the player has not played any matches.
 */
export const generateSimulated5MatchStats = (player: Player, format: Format): PlayerStats => {
    const base = generateSingleFormatInitialStats();
    const isBatter = player.role === PlayerRole.BATSMAN || player.role === PlayerRole.WICKET_KEEPER;
    const isAllRounder = player.role === PlayerRole.ALL_ROUNDER;
    const isBowler = player.role === PlayerRole.FAST_BOWLER || player.role === PlayerRole.SPIN_BOWLER;

    const batSkill = Math.max(30, Math.min(99, player.battingSkill || 50));
    const bowlSkill = Math.max(30, Math.min(99, player.secondarySkill || 50));
    const batNorm = batSkill / 100;
    const bowlNorm = bowlSkill / 100;
    const formNorm = (player.form || 70) / 100;

    const matches = 5;

    if (format === Format.T10) {
        // --- THE 6IXTY (T10) ---
        let inningsBatting = 0;
        let runs = 0;
        let highestScore = 0;
        let ballsFaced = 0;
        let dismissals = 0;
        let fours = 0;
        let sixes = 0;
        let thirties = 0;
        let fifties = 0;

        let inningsBowling = 0;
        let ballsBowled = 0;
        let runsConceded = 0;
        let wickets = 0;
        let bestBowlingWickets = 0;
        let bestBowlingRuns = 0;
        let threeWicketHauls = 0;

        if (isBatter || isAllRounder) {
            inningsBatting = isBatter ? 5 : 4;
            dismissals = Math.max(1, inningsBatting - (batNorm > 0.8 ? 2 : 1));
            const avgPerInning = 14 + (batNorm * 22) * formNorm;
            runs = Math.round(inningsBatting * avgPerInning);
            const sr = 135 + (batNorm * 45) + (player.style === 'A' ? 15 : player.style === 'D' ? -15 : 0);
            ballsFaced = Math.max(runs, Math.round((runs / sr) * 100));
            highestScore = Math.min(runs, Math.round(runs * 0.42 + 12));
            fours = Math.max(1, Math.round(runs * 0.11));
            sixes = Math.max(1, Math.round(runs * 0.08));
            thirties = runs >= 60 ? (highestScore >= 50 ? 1 : Math.min(2, Math.floor(runs / 35))) : 0;
            fifties = highestScore >= 50 ? 1 : 0;
        } else {
            // Bowler batting at tail
            inningsBatting = 2;
            dismissals = 2;
            runs = Math.round(8 + (batNorm * 12));
            ballsFaced = Math.round(runs * 0.85);
            highestScore = runs;
            fours = 1;
        }

        if (isBowler || isAllRounder) {
            inningsBowling = 5;
            ballsBowled = isBowler ? 60 : 48; // 10 or 8 overs
            const economy = parseFloat((11.8 - (bowlNorm * 3.5) * formNorm).toFixed(2));
            runsConceded = Math.round((ballsBowled / 6) * economy);
            wickets = Math.max(1, Math.round((isBowler ? 3.5 : 2.5) + (bowlNorm * 4.5) * formNorm));
            bestBowlingWickets = Math.min(wickets, Math.max(1, Math.round(wickets * 0.55)));
            bestBowlingRuns = Math.max(6, Math.round(bestBowlingWickets * (economy * 0.85)));
            threeWicketHauls = bestBowlingWickets >= 3 ? 1 : 0;
        }

        const average = dismissals > 0 ? parseFloat((runs / dismissals).toFixed(2)) : runs;
        const strikeRate = ballsFaced > 0 ? parseFloat(((runs / ballsFaced) * 100).toFixed(2)) : 0;
        const economy = ballsBowled > 0 ? parseFloat(((runsConceded / (ballsBowled / 6))).toFixed(2)) : 0;
        const bowlingAverage = wickets > 0 ? parseFloat((runsConceded / wickets).toFixed(2)) : 0;

        return {
            ...base,
            matches,
            inningsBatting,
            inningsBowling,
            runs,
            highestScore,
            average,
            strikeRate,
            ballsFaced,
            dismissals,
            fours,
            sixes,
            thirties,
            fifties,
            fastestFifty: fifties > 0 ? 19 + Math.floor((100 - batSkill) * 0.12) : 0,
            wickets,
            ballsBowled,
            runsConceded,
            economy,
            bowlingAverage,
            bestBowling: bestBowlingWickets > 0 ? `${bestBowlingWickets}/${bestBowlingRuns}` : '-',
            bestBowlingWickets,
            bestBowlingRuns,
            threeWicketHauls,
            catches: isBatter ? 2 : 1,
            runOuts: 0,
            manOfTheMatchAwards: (runs > 120 || wickets >= 6) ? 1 : 0
        };
    } else if (format === Format.T20) {
        // --- PREMIER T20 LEAGUE ---
        let inningsBatting = 0;
        let runs = 0;
        let highestScore = 0;
        let ballsFaced = 0;
        let dismissals = 0;
        let fours = 0;
        let sixes = 0;
        let thirties = 0;
        let fifties = 0;

        let inningsBowling = 0;
        let ballsBowled = 0;
        let runsConceded = 0;
        let wickets = 0;
        let bestBowlingWickets = 0;
        let bestBowlingRuns = 0;
        let threeWicketHauls = 0;

        if (isBatter || isAllRounder) {
            inningsBatting = 5;
            dismissals = Math.max(1, isBatter ? 4 : 3);
            const avgVal = 22 + (batNorm * 30) * formNorm;
            runs = Math.round(dismissals * avgVal);
            const sr = 125 + (batNorm * 38) + (player.style === 'A' ? 12 : player.style === 'D' ? -12 : 0);
            ballsFaced = Math.round((runs / sr) * 100);
            highestScore = Math.min(runs, Math.round(runs * 0.48 + 18));
            fours = Math.max(2, Math.round(runs * 0.10));
            sixes = Math.max(1, Math.round(runs * 0.05));
            fifties = highestScore >= 50 ? (runs > 150 ? 2 : 1) : 0;
            thirties = Math.min(3, Math.floor(runs / 40));
        } else {
            inningsBatting = 2;
            dismissals = 2;
            runs = Math.round(12 + (batNorm * 18));
            ballsFaced = Math.round(runs * 0.9);
            highestScore = runs;
            fours = 1;
        }

        if (isBowler || isAllRounder) {
            inningsBowling = 5;
            ballsBowled = isBowler ? 120 : 96; // 20 or 16 overs
            const economy = parseFloat((9.2 - (bowlNorm * 2.6) * formNorm).toFixed(2));
            runsConceded = Math.round((ballsBowled / 6) * economy);
            wickets = Math.max(2, Math.round((isBowler ? 4.5 : 3.0) + (bowlNorm * 5.5) * formNorm));
            bestBowlingWickets = Math.min(wickets, Math.max(2, Math.round(wickets * 0.5)));
            bestBowlingRuns = Math.max(14, Math.round(bestBowlingWickets * (economy * 0.9)));
            threeWicketHauls = bestBowlingWickets >= 3 ? 1 : 0;
        }

        const average = dismissals > 0 ? parseFloat((runs / dismissals).toFixed(2)) : runs;
        const strikeRate = ballsFaced > 0 ? parseFloat(((runs / ballsFaced) * 100).toFixed(2)) : 0;
        const economy = ballsBowled > 0 ? parseFloat(((runsConceded / (ballsBowled / 6))).toFixed(2)) : 0;
        const bowlingAverage = wickets > 0 ? parseFloat((runsConceded / wickets).toFixed(2)) : 0;

        return {
            ...base,
            matches,
            inningsBatting,
            inningsBowling,
            runs,
            highestScore,
            average,
            strikeRate,
            ballsFaced,
            dismissals,
            fours,
            sixes,
            thirties,
            fifties,
            fastestFifty: fifties > 0 ? 26 + Math.floor((100 - batSkill) * 0.15) : 0,
            wickets,
            ballsBowled,
            runsConceded,
            economy,
            bowlingAverage,
            bestBowling: bestBowlingWickets > 0 ? `${bestBowlingWickets}/${bestBowlingRuns}` : '-',
            bestBowlingWickets,
            bestBowlingRuns,
            threeWicketHauls,
            catches: isBatter ? 3 : 1,
            runOuts: 0,
            manOfTheMatchAwards: (runs > 160 || wickets >= 8) ? 1 : 0
        };
    } else if (format === Format.ODI) {
        // --- PREMIER ONE-DAY CUP (50 OVERS) ---
        let inningsBatting = 0;
        let runs = 0;
        let highestScore = 0;
        let ballsFaced = 0;
        let dismissals = 0;
        let fours = 0;
        let sixes = 0;
        let fifties = 0;
        let hundreds = 0;

        let inningsBowling = 0;
        let ballsBowled = 0;
        let runsConceded = 0;
        let wickets = 0;
        let bestBowlingWickets = 0;
        let bestBowlingRuns = 0;

        if (isBatter || isAllRounder) {
            inningsBatting = 5;
            dismissals = Math.max(1, isBatter ? 4 : 4);
            const avgVal = 28 + (batNorm * 36) * formNorm;
            runs = Math.round(dismissals * avgVal);
            const sr = 80 + (batNorm * 25) + (player.style === 'A' ? 8 : player.style === 'D' ? -8 : 0);
            ballsFaced = Math.round((runs / sr) * 100);
            highestScore = Math.min(runs, Math.round(runs * 0.52 + 25));
            fours = Math.max(3, Math.round(runs * 0.09));
            sixes = Math.max(0, Math.round(runs * 0.02));
            hundreds = highestScore >= 100 ? 1 : 0;
            fifties = highestScore >= 50 ? (hundreds > 0 ? (runs > 220 ? 1 : 0) : Math.min(2, Math.floor(runs / 70))) : 0;
        } else {
            inningsBatting = 3;
            dismissals = 3;
            runs = Math.round(20 + (batNorm * 25));
            ballsFaced = Math.round(runs * 1.2);
            highestScore = Math.min(runs, 18);
            fours = 2;
        }

        if (isBowler || isAllRounder) {
            inningsBowling = 5;
            ballsBowled = isBowler ? 270 : 210; // 45 or 35 overs
            const economy = parseFloat((5.8 - (bowlNorm * 1.6) * formNorm).toFixed(2));
            runsConceded = Math.round((ballsBowled / 6) * economy);
            wickets = Math.max(2, Math.round((isBowler ? 5.5 : 4.0) + (bowlNorm * 6.5) * formNorm));
            bestBowlingWickets = Math.min(wickets, Math.max(2, Math.round(wickets * 0.45 + 1)));
            bestBowlingRuns = Math.max(25, Math.round(bestBowlingWickets * (economy * 1.1)));
        }

        const average = dismissals > 0 ? parseFloat((runs / dismissals).toFixed(2)) : runs;
        const strikeRate = ballsFaced > 0 ? parseFloat(((runs / ballsFaced) * 100).toFixed(2)) : 0;
        const economy = ballsBowled > 0 ? parseFloat(((runsConceded / (ballsBowled / 6))).toFixed(2)) : 0;
        const bowlingAverage = wickets > 0 ? parseFloat((runsConceded / wickets).toFixed(2)) : 0;

        return {
            ...base,
            matches,
            inningsBatting,
            inningsBowling,
            runs,
            highestScore,
            average,
            strikeRate,
            ballsFaced,
            dismissals,
            fours,
            sixes,
            fifties,
            hundreds,
            fastestFifty: fifties > 0 ? 34 + Math.floor((100 - batSkill) * 0.22) : 0,
            fastestHundred: hundreds > 0 ? 72 + Math.floor((100 - batSkill) * 0.38) : 0,
            wickets,
            ballsBowled,
            runsConceded,
            economy,
            bowlingAverage,
            bestBowling: bestBowlingWickets > 0 ? `${bestBowlingWickets}/${bestBowlingRuns}` : '-',
            bestBowlingWickets,
            bestBowlingRuns,
            threeWicketHauls: bestBowlingWickets >= 3 ? 1 : 0,
            fiveWicketHauls: bestBowlingWickets >= 5 ? 1 : 0,
            catches: isBatter ? 3 : 1,
            runOuts: 0,
            manOfTheMatchAwards: (runs > 220 || wickets >= 9) ? 1 : 0
        };
    } else {
        // --- PREMIER FIRST-CLASS SHIELD (4-DAY) ---
        let inningsBatting = 0;
        let runs = 0;
        let highestScore = 0;
        let ballsFaced = 0;
        let dismissals = 0;
        let fours = 0;
        let sixes = 0;
        let fifties = 0;
        let hundreds = 0;

        let inningsBowling = 0;
        let ballsBowled = 0;
        let runsConceded = 0;
        let wickets = 0;
        let bestBowlingWickets = 0;
        let bestBowlingRuns = 0;
        let fiveWicketHauls = 0;

        if (isBatter || isAllRounder) {
            inningsBatting = 8;
            dismissals = Math.max(1, 7);
            const avgVal = 30 + (batNorm * 38) * formNorm;
            runs = Math.round(dismissals * avgVal);
            const sr = 48 + (batNorm * 18) + (player.style === 'A' ? 6 : player.style === 'D' ? -6 : 0);
            ballsFaced = Math.round((runs / sr) * 100);
            highestScore = Math.min(runs, Math.round(runs * 0.42 + 45));
            fours = Math.max(10, Math.round(runs * 0.11));
            sixes = Math.max(0, Math.round(runs * 0.01));
            hundreds = Math.max(0, Math.min(2, Math.floor(runs / 180)));
            fifties = Math.min(3, Math.max(1, Math.floor((runs - (hundreds * 100)) / 60)));
        } else {
            inningsBatting = 6;
            dismissals = 6;
            runs = Math.round(40 + (batNorm * 45));
            ballsFaced = Math.round(runs * 1.8);
            highestScore = Math.min(runs, 28);
            fours = 4;
        }

        if (isBowler || isAllRounder) {
            inningsBowling = 9;
            ballsBowled = isBowler ? 840 : 540; // 140 or 90 overs
            const economy = parseFloat((3.4 - (bowlNorm * 0.8) * formNorm).toFixed(2));
            runsConceded = Math.round((ballsBowled / 6) * economy);
            wickets = Math.max(5, Math.round((isBowler ? 14 : 9) + (bowlNorm * 12) * formNorm));
            bestBowlingWickets = Math.min(wickets, Math.max(3, Math.round(wickets * 0.32 + 2)));
            bestBowlingRuns = Math.max(40, Math.round(bestBowlingWickets * (economy * 1.25)));
            fiveWicketHauls = bestBowlingWickets >= 5 ? 1 : 0;
        }

        const average = dismissals > 0 ? parseFloat((runs / dismissals).toFixed(2)) : runs;
        const strikeRate = ballsFaced > 0 ? parseFloat(((runs / ballsFaced) * 100).toFixed(2)) : 0;
        const economy = ballsBowled > 0 ? parseFloat(((runsConceded / (ballsBowled / 6))).toFixed(2)) : 0;
        const bowlingAverage = wickets > 0 ? parseFloat((runsConceded / wickets).toFixed(2)) : 0;

        return {
            ...base,
            matches,
            inningsBatting,
            inningsBowling,
            runs,
            highestScore,
            average,
            strikeRate,
            ballsFaced,
            dismissals,
            fours,
            sixes,
            fifties,
            hundreds,
            fastestFifty: fifties > 0 ? 58 + Math.floor((100 - batSkill) * 0.35) : 0,
            fastestHundred: hundreds > 0 ? 125 + Math.floor((100 - batSkill) * 0.5) : 0,
            wickets,
            ballsBowled,
            runsConceded,
            economy,
            bowlingAverage,
            bestBowling: bestBowlingWickets > 0 ? `${bestBowlingWickets}/${bestBowlingRuns}` : '-',
            bestBowlingWickets,
            bestBowlingRuns,
            threeWicketHauls: bestBowlingWickets >= 3 ? 1 : 0,
            fiveWicketHauls,
            catches: isBatter ? 5 : 2,
            runOuts: 0,
            manOfTheMatchAwards: (runs > 350 || wickets >= 20) ? 1 : 0
        };
    }
};

/**
 * Checks all players and populates 5-match auto-generated stats for each format
 * for any player who has not played a single match in the whole season.
 */
export const populateStatsForInactivePlayers = (players: Player[]): Player[] => {
    const formats = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];

    return players.map(player => {
        const currentStats = player.stats || ({} as Record<Format, PlayerStats>);
        
        // Check total matches played across all active formats
        const totalMatches = formats.reduce((sum, f) => sum + (currentStats[f]?.matches || 0), 0);

        if (totalMatches === 0) {
            // Player did not play a single match in the entire season!
            // Generate 5 matches of simulated realistic stats for each format.
            const updatedStats: Record<Format, PlayerStats> = { ...currentStats } as Record<Format, PlayerStats>;
            formats.forEach(f => {
                updatedStats[f] = generateSimulated5MatchStats(player, f);
            });

            // Also calculate a baseline performance rating based on stats
            const topSkill = Math.max(player.battingSkill, player.secondarySkill);
            const form = player.form || 70;
            const simulatedPerfScore = Math.min(95, Math.max(45, Math.round((topSkill * 0.6) + (form * 0.3) + 5)));

            return {
                ...player,
                stats: updatedStats,
                previousSeasonPerformance: simulatedPerfScore
            };
        }

        // If player played in some formats but has 0 in others, ensure empty format has valid object
        const updatedStats: Record<Format, PlayerStats> = { ...currentStats } as Record<Format, PlayerStats>;
        formats.forEach(f => {
            if (!updatedStats[f] || updatedStats[f].matches === 0) {
                updatedStats[f] = generateSimulated5MatchStats(player, f);
            }
        });

        return {
            ...player,
            stats: updatedStats
        };
    });
};

/**
 * Automatically assigns Captain and Vice-Captain for all teams immediately after the draft.
 * Selects the top leadership candidates based on skill, form, role, and experience.
 */
export const autoAssignTeamCaptainsAndViceCaptains = (teams: Team[]): Team[] => {
    const formats = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];

    return teams.map(team => {
        const squad = team.squad || [];
        if (squad.length === 0) return team;

        // Calculate a leadership score for each player
        const scored = squad.map(p => {
            const topSkill = Math.max(p.battingSkill, p.secondarySkill);
            const form = p.form || 70;
            const ageBonus = (p.age >= 24 && p.age <= 34) ? 10 : 5;
            const roleBonus = (p.role === PlayerRole.ALL_ROUNDER ? 6 : p.role === PlayerRole.BATSMAN ? 4 : 2);
            const leadershipScore = (topSkill * 0.6) + (form * 0.25) + ageBonus + roleBonus;
            return { player: p, score: leadershipScore };
        });

        // Sort descending by leadership score
        scored.sort((a, b) => b.score - a.score);

        const promisedCaptain = squad.find(
            p => p.contractClauses?.rolePromise === 'CAPTAIN' && (!p.contractClauses.promisedTeamId || p.contractClauses.promisedTeamId === team.id)
        );
        const existingCaptain = team.captainId ? squad.find(p => p.id === team.captainId) : undefined;
        const captain = promisedCaptain || existingCaptain || scored[0]?.player;

        const promisedVC = squad.find(
            p =>
                p.id !== captain?.id &&
                p.contractClauses?.rolePromise === 'VICE_CAPTAIN' &&
                (!p.contractClauses.promisedTeamId || p.contractClauses.promisedTeamId === team.id)
        );
        const existingVC = team.viceCaptainId && team.viceCaptainId !== captain?.id ? squad.find(p => p.id === team.viceCaptainId) : undefined;
        const viceCaptain = promisedVC || existingVC || scored.find(s => s.player.id !== captain?.id)?.player || captain;

        const captainsObj: { [key in Format]?: string } = {};
        const viceCaptainsObj: { [key in Format]?: string } = {};

        formats.forEach(f => {
            if (captain) captainsObj[f] = captain.id;
            if (viceCaptain) viceCaptainsObj[f] = viceCaptain.id;
        });

        const baseAssigned: Team = {
            ...team,
            captainId: captain ? captain.id : null,
            viceCaptainId: viceCaptain ? viceCaptain.id : null,
            captains: captainsObj,
            viceCaptains: viceCaptainsObj
        };

        return applyPromiseEnforcementToTeam(baseAssigned);
    });
};
