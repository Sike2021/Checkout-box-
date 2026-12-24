import { 
    GameData, 
    Team, 
    Player, 
    Format, 
    PlayerRole, 
    SeasonTransitionReport, 
    Award, 
    Standing, 
    NewsArticle,
    SeasonHallOfFame,
    SeasonTeamsOfTournament,
    SkillProgressionSummary
} from '../../types';
import { calculatePlayerSeasonEvaluation } from './careerEngines';
import { 
    calculateSeasonAwards, 
    generateSeasonHallOfFame, 
    generateAutoTeamOfTheTournament, 
    calculateDynamicSkillProgression 
} from './awardUtils';
import { analyzeSquadComposition } from '../market/marketRules';
import { getCountryForeignLimit, FOREIGN_COUNTRY_RULES, getPlayerSubRole } from '../market/marketRules';
import { populateStatsForInactivePlayers, autoAssignTeamCaptainsAndViceCaptains } from './inactivePlayerStats';
import { clampHappiness, evaluateRetentionWillingness, getPlayerHappiness } from './careerEngines';
import { 
    DRAFT_SQUAD_SIZE, 
    DRAFT_FOREIGN_PLAYERS, 
    DRAFT_NATIONAL_PLAYERS, 
    INITIAL_SPONSORSHIPS,
    MAX_RETAINED_NATIONAL_PLAYERS,
    MAX_RETAINED_FOREIGN_PLAYERS,
    MAX_RETAINED_TOTAL_PLAYERS
} from '../../data';
import { computeMarqueePlayerIds, generateLeagueSchedule, getPlayerBasePrice, getPlayerMarketPrice } from '../../utils';

export interface PlayerEvaluationCategory {
    category: 'EXCELLENT' | 'AVERAGE' | 'POOR';
    score: number;
    grade: string;
    action: 'RETAIN' | 'CONSIDER' | 'RELEASE';
    reason: string;
    ratingDelta: number;
    draftValueMultiplier: number;
}

/**
 * Evaluates an individual player for season-end retention, release, and progression.
 */
export const evaluatePlayerForEndSeason = (
    player: Player,
    team: Team,
    seasonNumber: number
): PlayerEvaluationCategory => {
    const evalData = calculatePlayerSeasonEvaluation(player, seasonNumber);
    const score = evalData.totalScore;
    const grade = evalData.grade;
    const age = player.age || 26;
    const potential = player.potential || (age < 24 ? 88 : 75);
    const primarySkill = Math.max(player.battingSkill, player.secondarySkill);

    let category: 'EXCELLENT' | 'AVERAGE' | 'POOR' = 'AVERAGE';
    let action: 'RETAIN' | 'CONSIDER' | 'RELEASE' = 'CONSIDER';
    let reason = '';
    let ratingDelta = 0;
    let draftValueMultiplier = 1.0;

    // 1. Excellent Performers (Score >= 75 or S+/S/A+)
    if (score >= 75 || grade === 'S+' || grade === 'S' || grade === 'A+') {
        category = 'EXCELLENT';
        action = 'RETAIN';
        draftValueMultiplier = 1.35 + ((score - 75) * 0.02); // 1.35x to 1.8x draft value

        // Potential rating progression: Young or developing players get skill boosts
        if (age <= 25 && primarySkill < potential) {
            ratingDelta = Math.min(3, Math.max(1, Math.round((potential - primarySkill) * 0.25) + 1));
            reason = `Outstanding season (${score} pts, Grade ${grade})! Emerging star developed +${ratingDelta} rating boost.`;
        } else if (age <= 29) {
            ratingDelta = 1;
            reason = `Prime elite performer (${score} pts, Grade ${grade})! Retained as franchise cornerstone.`;
        } else {
            ratingDelta = 0;
            reason = `Veteran masterclass (${score} pts, Grade ${grade}) maintaining elite championship form.`;
        }
    } 
    // 2. Average / Reliable Performers (Score 40 - 74 or A/B+/B/C)
    else if (score >= 40 || grade === 'A' || grade === 'B+' || grade === 'B') {
        category = 'AVERAGE';
        draftValueMultiplier = 0.95 + ((score - 40) * 0.01);

        if (age <= 23 && primarySkill < potential) {
            action = 'RETAIN';
            ratingDelta = 1;
            reason = `Promising youngster (${score} pts, Grade ${grade}) continuing steady development (+1 rating).`;
        } else if (age >= 34) {
            action = 'CONSIDER';
            ratingDelta = -1;
            reason = `Aging veteran (${score} pts, Grade ${grade}) facing physical decline (-1 rating).`;
        } else {
            action = 'CONSIDER';
            ratingDelta = 0;
            reason = `Reliable squad contributor (${score} pts, Grade ${grade}). Subject to squad composition.`;
        }
    } 
    // 3. Poor Performers (Score < 40 or D/E/F)
    else {
        category = 'POOR';
        draftValueMultiplier = Math.max(0.6, 0.9 - ((40 - score) * 0.01));

        if (age >= 32) {
            action = 'RELEASE';
            ratingDelta = -2;
            reason = `Sharp physical and technical decline (${score} pts, Grade ${grade}). Released (-2 rating).`;
        } else if (score < 40) {
            action = 'RELEASE';
            reason = `Sub-par campaign (${score} pts, Grade ${grade}). Released to re-enter draft.`;
        } else {
            action = 'RELEASE';
            reason = `Underperformed expectations (${score} pts). Released into draft pool.`;
        }
    }

    return {
        category,
        score,
        grade,
        action,
        reason,
        ratingDelta,
        draftValueMultiplier
    };
};

/**
 * Evaluates all squads for AI teams, retaining top performers and releasing poor/redundant players.
 * Applies the user-requested dynamic 10 Best Gainers & 10 Worst Losers per role.
 */
export const executeEndSeasonSquadEvaluations = (
    gameData: GameData,
    userRetainedIds?: Set<string>
): {
    updatedTeams: Team[];
    updatedAllPlayers: Player[];
    retentionReports: SeasonTransitionReport['retentions'];
    progressionHighlights: SeasonTransitionReport['progressionHighlights'];
    skillProgressionSummary: SkillProgressionSummary;
} => {
    const currentSeason = gameData.currentSeason;
    const retentionReports: SeasonTransitionReport['retentions'] = [];
    const progressionHighlights: SeasonTransitionReport['progressionHighlights'] = [];

    // Calculate dynamic 10 Gaining and 10 Losing per role (Batters, Bowlers, All-Rounders)
    const skillProgressionSummary = calculateDynamicSkillProgression(gameData, currentSeason);

    // Build lookup map for exact skill modifications
    const skillDeltaMap = new Map<string, { batDelta: number; bowlDelta: number; reason: string }>();

    const registerProgression = (
        list: typeof skillProgressionSummary.gainingBatters
    ) => {
        list.forEach(item => {
            skillDeltaMap.set(item.playerId, {
                batDelta: item.battingSkillDelta,
                bowlDelta: item.bowlingSkillDelta,
                reason: item.reason
            });
            progressionHighlights.push({
                playerId: item.playerId,
                playerName: item.playerName,
                teamName: item.teamName,
                ratingChange: item.battingSkillDelta !== 0 ? item.battingSkillDelta : item.bowlingSkillDelta,
                reason: item.reason
            });
        });
    };

    registerProgression(skillProgressionSummary.gainingBatters);
    registerProgression(skillProgressionSummary.losingBatters);
    registerProgression(skillProgressionSummary.gainingBowlers);
    registerProgression(skillProgressionSummary.losingBowlers);
    registerProgression(skillProgressionSummary.gainingAllRounders);
    registerProgression(skillProgressionSummary.losingAllRounders);

    // Map of updated players with ratings/form updates
    const playerUpdateMap = new Map<string, Player>();

    // 0. Ensure all players (including those who didn't play a match) have 5-match auto-generated baseline stats for each format
    const playersWithPopulatedStats = populateStatsForInactivePlayers(gameData.allPlayers);

    // Pre-compute post-progression OVR set so Marquee 5 Cr tier stays strictly capped at top 3-4 players
    const tempPostSkills = playersWithPopulatedStats.map(p => {
        const d = skillDeltaMap.get(p.id);
        return {
            ...p,
            age: p.age + 1,
            battingSkill: d ? Math.min(99, Math.max(30, p.battingSkill + d.batDelta)) : p.battingSkill,
            secondarySkill: d ? Math.min(99, Math.max(30, p.secondarySkill + d.bowlDelta)) : p.secondarySkill,
        };
    });
    const nextMarqueeIds = computeMarqueePlayerIds(tempPostSkills);

    // 1. Process all players globally
    playersWithPopulatedStats.forEach(player => {
        const dummyTeam: Team = { id: '', name: '', squad: [], captains: {}, purse: 50 };
        const evalResult = evaluatePlayerForEndSeason(player, dummyTeam, currentSeason);
        const evalStats = calculatePlayerSeasonEvaluation(player, currentSeason);

        let newBattingSkill = player.battingSkill;
        let newSecondarySkill = player.secondarySkill;

        // Apply strict 10-gain / 10-loss progression if player is among the top/bottom 10
        const explicitDelta = skillDeltaMap.get(player.id);
        const skillFloor = player.isEmerging ? 40 : 30;
        if (explicitDelta) {
            newBattingSkill = Math.min(99, Math.max(skillFloor, player.battingSkill + explicitDelta.batDelta));
            newSecondarySkill = Math.min(99, Math.max(skillFloor, player.secondarySkill + explicitDelta.bowlDelta));
        } else if (player.isEmerging && evalStats.totalScore >= 50) {
            // Emerging players grow +1 to +5 based on season performance
            const emergingBonus = Math.min(5, Math.max(1, Math.round((evalStats.totalScore - 40) / 10)));
            const isBowler = player.role === PlayerRole.FAST_BOWLER || player.role === PlayerRole.SPIN_BOWLER;
            const isAllRounder = player.role === PlayerRole.ALL_ROUNDER;
            if (isAllRounder) {
                newBattingSkill = Math.min(99, player.battingSkill + Math.max(1, Math.round(emergingBonus * 0.6)));
                newSecondarySkill = Math.min(99, player.secondarySkill + Math.max(1, Math.round(emergingBonus * 0.6)));
            } else if (isBowler) {
                newSecondarySkill = Math.min(99, player.secondarySkill + emergingBonus);
            } else {
                newBattingSkill = Math.min(99, player.battingSkill + emergingBonus);
            }
            progressionHighlights.push({
                playerId: player.id,
                playerName: player.name,
                teamName: '',
                ratingChange: emergingBonus,
                reason: `Emerging prospect boosted +${emergingBonus} after ${evalStats.totalScore} pts season.`,
            });
        }
        if (player.isEmerging) {
            newBattingSkill = Math.max(40, newBattingSkill);
            newSecondarySkill = Math.max(40, newSecondarySkill);
        }

        // Form update
        let newForm = Math.min(99, Math.max(50, Math.round(evalResult.score * 0.85 + (player.age < 26 ? 10 : 5))));

        // Injury decrement
        let updatedInjury = player.injury;
        if (updatedInjury && updatedInjury.durationType === 'seasons') {
            const nextVal = updatedInjury.durationValue - 1;
            updatedInjury = nextVal <= 0 ? null : { ...updatedInjury, durationValue: nextVal };
        }

        const history = player.seasonEvaluationsHistory || {};
        history[currentSeason] = evalStats;

        const baseCandidate: Player = {
            ...player,
            age: player.age + 1, // Advance age by 1 year
            battingSkill: newBattingSkill,
            secondarySkill: newSecondarySkill,
            form: newForm,
            injury: updatedInjury,
            healthStatus: updatedInjury ? 'injured' : 'fit',
            seasonPerformanceScore: evalStats,
            seasonEvaluationsHistory: history,
            previousSeasonPerformance: evalStats.totalScore
        };

        // Base price ALWAYS resets purely from current OVR tier (never compounded from previous seasons)
        const updatedPlayer: Player = {
            ...baseCandidate,
            basePrice: getPlayerBasePrice(baseCandidate, nextMarqueeIds),
            marketValue: getPlayerMarketPrice(baseCandidate, nextMarqueeIds),
        };

        playerUpdateMap.set(player.id, updatedPlayer);
    });

    // 2. Evaluate Team Squads (Retain Core / Release Underperformers)
    const updatedTeams = gameData.teams.map(team => {
        const isUserTeam = team.id === gameData.userTeamId;
        const currentSquad = team.squad.map(p => playerUpdateMap.get(p.id) || p);

        const retained: { playerId: string; playerName: string; score: number; reason: string }[] = [];
        const released: { playerId: string; playerName: string; score: number; reason: string }[] = [];

        let finalSquad: Player[] = [];

        if (isUserTeam && userRetainedIds) {
            // User explicitly designated retentions (Max 5 National, 0 Foreign)
            let nationalRetained = 0;
            currentSquad.forEach(p => {
                const evalResult = evaluatePlayerForEndSeason(p, team, currentSeason);
                const willingness = evaluateRetentionWillingness(p, team, currentSeason);
                if (p.isForeign) {
                    // All foreign players MUST be released to the Draft
                    released.push({ playerId: p.id, playerName: p.name, score: evalResult.score, reason: 'Foreign player released into Draft pool' });
                } else if (willingness.refuses) {
                    // Player refuses retention due to broken promise, chronic benching, or low happiness
                    const departed: Player = {
                        ...p,
                        happiness: clampHappiness(getPlayerHappiness(p) - 6),
                        happinessReason: willingness.reason,
                        retentionRefusal: { refused: true, reason: willingness.reason, season: currentSeason },
                    };
                    playerUpdateMap.set(p.id, departed);
                    released.push({ playerId: p.id, playerName: p.name, score: evalResult.score, reason: `Refused retention: ${willingness.reason}` });
                } else if (userRetainedIds.has(p.id) && nationalRetained < MAX_RETAINED_NATIONAL_PLAYERS) {
                    retained.push({ playerId: p.id, playerName: p.name, score: evalResult.score, reason: 'Retained National Core' });
                    finalSquad.push({ ...p, retentionRefusal: null });
                    nationalRetained++;
                } else {
                    released.push({ playerId: p.id, playerName: p.name, score: evalResult.score, reason: 'Released into Draft Pool' });
                }
            });
        } else {
            // AI Squad Management Strategy:
            // 1. All Foreign Players are released into the Draft (0 Foreign Retentions)
            // 2. Score all National Players and retain only the top 5 willing National performers
            const foreignPlayers: Player[] = [];
            const nationalPlayers: { player: Player; evalResult: ReturnType<typeof evaluatePlayerForEndSeason>; score: number }[] = [];

            currentSquad.forEach(p => {
                const evalResult = evaluatePlayerForEndSeason(p, team, currentSeason);
                if (p.isForeign) {
                    foreignPlayers.push(p);
                    released.push({ playerId: p.id, playerName: p.name, score: evalResult.score, reason: 'Foreign player released into Draft pool' });
                } else {
                    const willingness = evaluateRetentionWillingness(p, team, currentSeason);
                    if (willingness.refuses) {
                        const departed: Player = {
                            ...p,
                            happiness: clampHappiness(getPlayerHappiness(p) - 6),
                            happinessReason: willingness.reason,
                            retentionRefusal: { refused: true, reason: willingness.reason, season: currentSeason },
                        };
                        playerUpdateMap.set(p.id, departed);
                        released.push({ playerId: p.id, playerName: p.name, score: evalResult.score, reason: `Refused retention: ${willingness.reason}` });
                    } else {
                        nationalPlayers.push({
                            player: p,
                            evalResult,
                            score: evalResult.score
                        });
                    }
                }
            });

            // Sort national players by performance score descending
            nationalPlayers.sort((a, b) => b.score - a.score);

            nationalPlayers.forEach((item, idx) => {
                const p = item.player;
                const evalRes = item.evalResult;

                // Retain up to MAX_RETAINED_NATIONAL_PLAYERS (5)
                if (finalSquad.length < MAX_RETAINED_NATIONAL_PLAYERS) {
                    finalSquad.push({ ...p, retentionRefusal: null });
                    retained.push({ 
                        playerId: p.id, 
                        playerName: p.name, 
                        score: evalRes.score, 
                        reason: `Retained as Top National Core (#${idx + 1}, ${evalRes.grade})` 
                    });
                } else {
                    released.push({ 
                        playerId: p.id, 
                        playerName: p.name, 
                        score: evalRes.score, 
                        reason: evalRes.reason || 'Domestic roster limit reached (Released to Draft)' 
                    });
                }
            });
        }

        retentionReports.push({
            teamId: team.id,
            teamName: team.name,
            retained,
            released
        });

        return {
            ...team,
            squad: finalSquad,
            firstAidKits: (team.firstAidKits || 0) + 1
        };
    });

    const updatedAllPlayers = Array.from(playerUpdateMap.values());

    return {
        updatedTeams: autoAssignTeamCaptainsAndViceCaptains(updatedTeams),
        updatedAllPlayers,
        retentionReports,
        progressionHighlights,
        skillProgressionSummary
    };
};

/**
 * Organizes players into distinct categorized draft pools for the upcoming draft.
 * Enforces foreign nationality restrictions based on completed seasons.
 */
export const generateDraftPools = (
    allPlayers: Player[],
    teams: Team[],
    seasonNumber: number
): {
    batters: Player[];
    bowlers: Player[];
    allRounders: Player[];
    wicketKeepers: Player[];
    foreignPlayers: Player[];
    nationalPlayers: Player[];
    expiredCountryPlayers: Player[];
    availableDraftPool: Player[];
} => {
    // Find all players already retained by any team
    const retainedIds = new Set<string>();
    teams.forEach(t => t.squad.forEach(p => retainedIds.has(p.id) ? null : retainedIds.add(p.id)));

    // Available uncontracted players
    const freeAgents = allPlayers.filter(p => !retainedIds.has(p.id));

    const expiredCountryPlayers: Player[] = [];
    const eligibleFreeAgents: Player[] = [];

    // Enforce Nationality availability rules
    freeAgents.forEach(p => {
        if (p.isForeign) {
            const limitCheck = getCountryForeignLimit(p.nationality, seasonNumber);
            if (limitCheck.isExpired || limitCheck.limit <= 0) {
                expiredCountryPlayers.push(p);
                return;
            }
        }
        eligibleFreeAgents.push(p);
    });

    const batters = eligibleFreeAgents.filter(p => p.role === PlayerRole.BATSMAN);
    const bowlers = eligibleFreeAgents.filter(p => p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER);
    const allRounders = eligibleFreeAgents.filter(p => p.role === PlayerRole.ALL_ROUNDER);
    const wicketKeepers = eligibleFreeAgents.filter(p => p.role === PlayerRole.WICKET_KEEPER);
    const foreignPlayers = eligibleFreeAgents.filter(p => p.isForeign);
    const nationalPlayers = eligibleFreeAgents.filter(p => !p.isForeign);

    return {
        batters,
        bowlers,
        allRounders,
        wicketKeepers,
        foreignPlayers,
        nationalPlayers,
        expiredCountryPlayers,
        availableDraftPool: eligibleFreeAgents
    };
};

/**
 * Completely executes the Year-to-Year transition into the new season.
 */
export const completeSeasonTransition = (
    gameData: GameData,
    userRetainedIds?: Set<string>,
    userTeamOfSeason?: SeasonTeamsOfTournament['userTeamOfTheSeason']
): {
    updatedGameData: GameData;
    transitionReport: SeasonTransitionReport;
} => {
    const currentSeason = gameData.currentSeason;
    const nextSeason = currentSeason + 1;

    // 1. Calculate Season Awards for the finished season
    const seasonAwards = calculateSeasonAwards(gameData);

    // 2. Generate Hall of Fame (1 Best Batter, 1 Best Bowler, 1 Best All-Rounder, 1 Best Foreign)
    const seasonHallOfFame = generateSeasonHallOfFame(gameData, currentSeason, Format.T20);

    // 3. Generate Auto Team of the Tournament (11 Players, max 4 foreign)
    const autoTeamOfTournament = generateAutoTeamOfTheTournament(gameData, currentSeason, Format.T20);

    const teamsOfTournament: SeasonTeamsOfTournament = {
        season: currentSeason,
        format: Format.T20,
        autoTeamOfTheTournament: autoTeamOfTournament,
        userTeamOfTheSeason: userTeamOfSeason
    };

    // 4. Perform Squad Evaluations, Dynamic 10 Skill Gains & 10 Skill Losses per role, & Retentions
    const { 
        updatedTeams, 
        updatedAllPlayers, 
        retentionReports, 
        progressionHighlights,
        skillProgressionSummary
    } = executeEndSeasonSquadEvaluations(gameData, userRetainedIds);

    // 5. Collect expired countries for next season
    const expiredCountries: string[] = [];
    Object.entries(FOREIGN_COUNTRY_RULES).forEach(([country, rule]) => {
        const check = getCountryForeignLimit(country, nextSeason);
        if (check.isExpired) {
            expiredCountries.push(`${country} (Quota expired after Year ${rule.maxCompletedSeasons})`);
        }
    });

    const transitionReport: SeasonTransitionReport = {
        season: currentSeason,
        completedAt: new Date().toLocaleDateString(),
        awards: seasonAwards,
        hallOfFame: seasonHallOfFame,
        teamsOfTournament,
        skillProgressionSummary,
        worldLeagueWinner: 'N/A',
        championsLeagueWinner: 'N/A',
        retentions: retentionReports,
        progressionHighlights,
        expiredCountries
    };

    const initialStandings = (teams: Team[]): Standing[] => teams.map(team => ({
        teamId: team.id,
        teamName: team.name,
        played: 0,
        won: 0,
        lost: 0,
        drawn: 0,
        points: 0,
        netRunRate: 0,
        runsFor: 0,
        runsAgainst: 0
    }));

    const seasonNews: NewsArticle = {
        id: `s${nextSeason}-welcome`,
        headline: `Season ${nextSeason} Commences with New Hall of Fame Inductees!`,
        date: new Date().toLocaleDateString(),
        excerpt: `Hall of Fame honors ${seasonHallOfFame.bestBatter.playerName} & ${seasonHallOfFame.bestBowler.playerName}. Top players earn skill upgrades!`,
        content: `Season ${currentSeason} has concluded. Four legends inducted into the prestigious Hall of Fame: Batter ${seasonHallOfFame.bestBatter.playerName}, Bowler ${seasonHallOfFame.bestBowler.playerName}, All-Rounder ${seasonHallOfFame.bestAllRounder.playerName}, and Foreign Superstar ${seasonHallOfFame.bestForeign.playerName}. League skill progression upgraded top performers and recalibrated struggling players. Enter the 22-player draft now!`,
        type: 'league'
    };

    const updatedGameData: GameData = {
        ...gameData,
        currentSeason: nextSeason,
        currentFormat: Format.T10,
        transfersMadeThisSeason: 0,
        currentMatchIndex: { [Format.T10]: 0, [Format.T20]: 0, [Format.ODI]: 0, [Format.SHIELD]: 0, [Format.WLT20]: 0 } as Record<Format, number>,
        matchResults: { [Format.T10]: [], [Format.T20]: [], [Format.ODI]: [], [Format.SHIELD]: [], [Format.WLT20]: [] } as Record<Format, any[]>,
        standings: {
            [Format.T10]: initialStandings(updatedTeams),
            [Format.T20]: initialStandings(updatedTeams),
            [Format.ODI]: initialStandings(updatedTeams),
            [Format.SHIELD]: initialStandings(updatedTeams),
            [Format.WLT20]: []
        },
        schedule: {
            [Format.T10]: generateLeagueSchedule(updatedTeams, Format.T10, true),
            [Format.T20]: generateLeagueSchedule(updatedTeams, Format.T20, true),
            [Format.ODI]: generateLeagueSchedule(updatedTeams, Format.ODI, true),
            [Format.SHIELD]: generateLeagueSchedule(updatedTeams, Format.SHIELD, true),
            [Format.WLT20]: []
        },
        teams: autoAssignTeamCaptainsAndViceCaptains(updatedTeams),
        allPlayers: updatedAllPlayers,
        awardsHistory: [...(gameData.awardsHistory || []), seasonAwards],
        seasonTransitionReports: [...(gameData.seasonTransitionReports || []), transitionReport],
        hallOfFameHistory: [...(gameData.hallOfFameHistory || []), seasonHallOfFame],
        teamOfTheSeasonHistory: {
            ...(gameData.teamOfTheSeasonHistory || {}),
            [currentSeason]: teamsOfTournament
        },
        skillProgressionHistory: {
            ...(gameData.skillProgressionHistory || {}),
            [currentSeason]: skillProgressionSummary
        },
        news: [seasonNews, ...(gameData.news || [])].slice(0, 50),
        seasonAppearances: {},
        transferMarket: gameData.transferMarket
            ? {
                  ...gameData.transferMarket,
                  season: nextSeason,
                  preSeasonPhase: 'PHASE_1_OPEN',
                  deadlineSecondsRemaining: 180,
                  deadlineRunning: false,
                  seasonForeignShortlistIds: [],
                  offers: [],
                  transferBattles: [],
                  completedTransfers: [],
                  rejectedOffers: [],
                  transferHistory: gameData.transferMarket.transferHistory || [],
              }
            : undefined,
        worldLeague: undefined, // Reset for new season
        championsLeague: undefined
    };

    return {
        updatedGameData,
        transitionReport
    };
};
