
import { useState, useEffect, useCallback, useRef } from 'react';
import { GameData, Match, Player, Format, Team, Inning, MatchResult, PlayerRole, BattingPerformance, BowlingPerformance, Strategy, LiveMatchState, DRSReviewEvent, LiveTacticalInput, MatchDelivery, MatchOverSummary } from '../types';
import { LiveBallOutcome2D } from '../utils/match/broadcastEngine';
import { PITCH_MODIFIERS, formatOvers, getPlayerById, generateAutoXI, getBatterTier, BATTING_PROFILES, getBatterProfile, getCommentary, getMatchRainImpact } from '../utils';
import { EXPANDED_COMMENTARY_BANK, getRandomExpandedLine, CommentaryContext } from '../data/commentaryBank';
import { playSFX, speakCommentary } from '../utils/core/coreServices';
import { generateRealisticShotData } from '../utils/match/wagonWheelHelper';
import { getMaxOversForFormat, getOverLimitForFormat, isOneDayFormat, isTheSixtyFormat, isT20Format, isFirstClassFormat, selectDynamicMatchXI, validateOrRepairXI } from '../utils/career/lineupManager';
import { computeDuelMatchupStats } from '../utils/career/rivalryEngine';
import { getPlayerOfTheMatch } from '../utils/career/awardUtils';
import { calculateDlsRevisedTarget, getDlsResourceRemaining, getInningsResourceUsed, getMaxOversForDlsFormat, parseOversToDecimal } from '../utils/match/matchHelpers';

export const useLiveMatch = (
    match: Match,
    gameData: GameData,
    onMatchComplete: (result: MatchResult) => void,
    initialState?: LiveMatchState | null
) => {
    const [state, setState] = useState<LiveMatchState | null>(initialState || null);
    const matchIdRef = useRef<string | number | null>(initialState ? initialState.match.matchNumber : null);
    const autoPlayRef = useRef<any>(null); 
    const lastAutoPlayTypeRef = useRef<'regular' | 'inning' | 'match' | null>(null);
    const lastDuelCalloutRef = useRef<string | null>(null);
    const [allPlayers, setAllPlayers] = useState<Player[]>([]);
    const [groundPitch, setGroundPitch] = useState("Balanced Sporting Pitch");
    const [groundWeather, setGroundWeather] = useState<string>("Sunny");
    const [groundOutfield, setGroundOutfield] = useState<string>("Medium");
    const [groundCode, setGroundCode] = useState("KCG");

    // Initialization
    useEffect(() => {
        if (state) {
             // Restore players context if resuming
             const teamAData = gameData.teams.find(t => t.id === state.match.teamAId) || gameData.teams.find(t => t.name === state.match.teamA);
             const teamBData = gameData.teams.find(t => t.id === state.match.teamBId) || gameData.teams.find(t => t.name === state.match.teamB);
             
             if (teamAData && teamBData) {
                 const allP = [...teamAData.squad, ...teamBData.squad];
                 // Hydrate full player objects
                 const hydratedPlayers = allP.map(p => gameData.allPlayers.find(gp => gp.id === p.id) || p);
                 setAllPlayers(hydratedPlayers);
             }
             return;
        }

        if (matchIdRef.current === match.matchNumber) return;

        const teamAData = gameData.teams.find(t => t.id === (match as any).teamAId) ||
                          gameData.teams.find(t => t.name?.toLowerCase() === match.teamA?.toLowerCase()) ||
                          gameData.teams.find(t => t.name === match.teamA) ||
                          gameData.teams[0];
        const teamBData = gameData.teams.find(t => t.id === (match as any).teamBId) ||
                          gameData.teams.find(t => t.name?.toLowerCase() === match.teamB?.toLowerCase()) ||
                          gameData.teams.find(t => t.name === match.teamB) ||
                          gameData.teams[1] || gameData.teams[0];
        
        if (!teamAData || !teamBData) {
            console.error("Teams not found for live match:", match.teamA, match.teamB);
            return;
        }

        const homeGround = gameData.grounds.find(g => g.code === gameData.allTeamsData.find(t => t.name === match.teamA)?.homeGround);
        const matchConditions = {
            pitch: homeGround?.pitch || "Balanced Sporting Pitch",
            weather: homeGround?.weather || "Sunny",
            outfieldSpeed: homeGround?.outfieldSpeed || "Medium",
        };
        setGroundPitch(matchConditions.pitch);
        setGroundWeather(matchConditions.weather);
        setGroundOutfield(matchConditions.outfieldSpeed);
        setGroundCode(homeGround?.code || "KCG");

        const getPlayingXI = (team: Team) => {
            if (team.id === gameData.userTeamId) {
                const customXI = gameData.playingXIs?.[team.id]?.[gameData.currentFormat];
                return validateOrRepairXI(team.squad, customXI, gameData.currentFormat, matchConditions);
            }
            const prevAIXI = gameData.lastMatchPlayingXIs?.[team.id]?.[gameData.currentFormat];
            return selectDynamicMatchXI(team, gameData.currentFormat, matchConditions, prevAIXI, match.matchNumber);
        };

        const teamAPlayers = getPlayingXI(teamAData);
        const teamBPlayers = getPlayingXI(teamBData);
        const matchPlayers = [...teamAPlayers, ...teamBPlayers];
        setAllPlayers(matchPlayers);

        const initInning = (team: Team, opponent: Team): Inning => {
            const battingLineup: BattingPerformance[] = team.squad.map(p => {
                const d = getPlayerById(p.id, matchPlayers);
                return { playerId: d.id, playerName: d.name, runs: 0, balls: 0, fours: 0, sixes: 0, isOut: false, dismissalText: 'not out', dismissal: { type: 'not out', bowlerId: '' } };
            });
            
            const bowlingLineup: BowlingPerformance[] = opponent.squad
                .filter(p => getPlayerById(p.id, matchPlayers).role !== PlayerRole.WICKET_KEEPER)
                .map(p => {
                     const d = getPlayerById(p.id, matchPlayers);
                     return { playerId: d.id, playerName: d.name, overs: '0.0', maidens: 0, runsConceded: 0, wickets: 0, ballsBowled: 0 };
                });

            if (bowlingLineup.length === 0) {
                 const p = getPlayerById(opponent.squad[0].id, matchPlayers);
                 bowlingLineup.push({ playerId: p.id, playerName: p.name, overs: '0.0', maidens: 0, runsConceded: 0, wickets: 0, ballsBowled: 0 });
            }

            return {
                teamId: team.id,
                teamName: team.name,
                score: 0,
                wickets: 0,
                overs: '0.0',
                batting: battingLineup,
                bowling: bowlingLineup,
                extras: 0
            };
        };

        const teamA = { ...teamAData, squad: teamAPlayers };
        const teamB = { ...teamBData, squad: teamBPlayers };
        
        const firstInning = initInning(teamA, teamB);
        const secondInning = initInning(teamB, teamA);
        
        matchIdRef.current = match.matchNumber;
        
        setState({
            status: 'toss',
            match: { ...match, teamAId: teamA.id, teamBId: teamB.id }, // Ensure IDs are set
            currentInningIndex: 0,
            innings: [firstInning, secondInning],
            target: null,
            currentBatters: { strikerId: teamAPlayers[0].id, nonStrikerId: teamAPlayers[1].id },
            currentBowlerId: secondInning.bowling[0].playerId, 
            recentBalls: [],
            commentary: ["Welcome to the live coverage!", "The players are walking out to the middle."],
            battingTeam: teamA,
            bowlingTeam: teamB,
            requiredRunRate: 0,
            currentPartnership: { runs: 0, balls: 0 },
            fallOfWickets: [],
            waitingFor: 'openers',
            strategies: { batting: 'balanced', bowling: 'balanced' },
            autoPlayType: null,
            tossWinnerId: null,
            tossDecision: null,
            drsReviews: { [teamA.id]: 2, [teamB.id]: 2 },
            pendingDrsOpportunity: null,
            activeDrsModal: null,
            previousXIIds: {
                [teamA.id]: gameData.lastMatchPlayingXIs?.[teamA.id]?.[gameData.currentFormat] || [],
                [teamB.id]: gameData.lastMatchPlayingXIs?.[teamB.id]?.[gameData.currentFormat] || [],
            },
        });

    }, [match.matchNumber, match.teamA, match.teamB, gameData, state]);

    const startMatch = (winnerId: string, decision: 'bat' | 'bowl') => {
        setState(prev => {
            if (!prev) return null;
            // Determine who bats first
            let battingTeam, bowlingTeam;
            const teamA = prev.battingTeam.id === prev.match.teamAId ? prev.battingTeam : prev.bowlingTeam;
            const teamB = prev.battingTeam.id === prev.match.teamBId ? prev.battingTeam : prev.bowlingTeam;

            if (winnerId === teamA.id) {
                battingTeam = decision === 'bat' ? teamA : teamB;
                bowlingTeam = decision === 'bat' ? teamB : teamA;
            } else {
                battingTeam = decision === 'bat' ? teamB : teamA;
                bowlingTeam = decision === 'bat' ? teamA : teamB;
            }

            // Re-initialize innings preserving the matchday resolved Playing XIs
            const initInning = (team: Team, opponent: Team): Inning => {
                const squadXI = team.squad.length === 11
                    ? team.squad
                    : generateAutoXI(team.squad, gameData.currentFormat);
                const oppXI = opponent.squad.length === 11
                    ? opponent.squad
                    : generateAutoXI(opponent.squad, gameData.currentFormat);

                const battingLineup: BattingPerformance[] = squadXI.map((p, idx) => {
                    const d = getPlayerById(p.id, allPlayers);
                    return { 
                        playerId: d.id, 
                        playerName: d.name, 
                        runs: 0, balls: 0, fours: 0, sixes: 0, 
                        isOut: false, dismissalText: 'not out', 
                        dismissal: { type: 'not out', bowlerId: '' },
                        injury: d.injury,
                        healthStatus: d.healthStatus,
                        battingPosition: idx + 1
                    };
                });
                
                const bowlingLineup: BowlingPerformance[] = oppXI
                    .filter(p => getPlayerById(p.id, allPlayers).role !== PlayerRole.WICKET_KEEPER)
                    .map(p => {
                         const d = getPlayerById(p.id, allPlayers);
                         return { 
                            playerId: d.id, 
                            playerName: d.name, 
                            overs: '0.0', maidens: 0, runsConceded: 0, wickets: 0, ballsBowled: 0,
                            injury: d.injury,
                            healthStatus: d.healthStatus
                         };
                    });

                if (bowlingLineup.length === 0) {
                     const p = getPlayerById(oppXI[0].id, allPlayers);
                     bowlingLineup.push({ playerId: p.id, playerName: p.name, overs: '0.0', maidens: 0, runsConceded: 0, wickets: 0, ballsBowled: 0 });
                }

                return {
                    teamId: team.id,
                    teamName: team.name,
                    score: 0,
                    wickets: 0,
                    overs: '0.0',
                    batting: battingLineup,
                    bowling: bowlingLineup,
                    extras: 0
                };
            };

            const firstInning = initInning(battingTeam, bowlingTeam);
            const secondInning = initInning(bowlingTeam, battingTeam);

            // Auto-select initial batters and bowler for AI
            let openers = { strikerId: firstInning.batting[0].playerId, nonStrikerId: firstInning.batting[1].playerId };
            let bowlerId = firstInning.bowling[0].playerId;
            let waitingFor: LiveMatchState['waitingFor'] = null;
            
            const isUserBatting = battingTeam.id === gameData.userTeamId;
            if (isUserBatting) {
                waitingFor = 'openers';
            } else {
                // AI starts: Defaults already set above
                if (bowlingTeam.id === gameData.userTeamId) {
                    waitingFor = 'bowler';
                }
            }

            const rainImpact = getMatchRainImpact(match.matchNumber, gameData.currentFormat, gameData.currentSeason);
            const activeWeather = (groundWeather || 'Sunny').toLowerCase();
            let reducedOvers: number | null = null;
            if (activeWeather === 'rainy') {
                const maxFmtOvers = getMaxOversForFormat(gameData.currentFormat);
                const minFmtOvers = (gameData.currentFormat === Format.T10 || gameData.currentFormat === Format.T20) ? 5 : 23;
                const rainSeed = ((Number(match.matchNumber) || 1) * 17 + gameData.currentSeason * 31) % Math.max(2, Math.floor(maxFmtOvers / 2));
                reducedOvers = rainImpact?.willRain ? rainImpact.reducedOversA : Math.max(minFmtOvers, maxFmtOvers - Math.max(2, rainSeed));
            } else if (activeWeather === 'overcast') {
                reducedOvers = rainImpact?.willRain ? rainImpact.reducedOversA : null;
            } else {
                reducedOvers = null; // Sunny, Dry, Humid keep scheduled overs clear
            }

            const winnerTeamName = winnerId === teamA.id ? teamA.name : teamB.name;
            const loserTeamName = winnerId === teamA.id ? teamB.name : teamA.name;

            const tossCtx: CommentaryContext = {
                winner: winnerTeamName,
                loser: loserTeamName,
                decision: decision === 'bat' ? 'bat' : 'bowl'
            };
            const tossCommentary = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.toss, tossCtx);

            // Line reader commentary for openers
            const openerStriker = getPlayerById(firstInning.batting[0].playerId, allPlayers);
            const openerBowler = getPlayerById(firstInning.bowling[0].playerId, allPlayers);

            const openerBatCtx: CommentaryContext = {
                batsman: openerStriker.name,
                battingSkill: openerStriker.battingSkill,
                runs: (openerStriker.stats[gameData.currentFormat]?.runs || 0),
                team: battingTeam.name
            };
            const openerBatCommentary = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.line_reader.opener_batsman, openerBatCtx);

            const openerBowlCtx: CommentaryContext = {
                bowler: openerBowler.name,
                bowlingSkill: openerBowler.secondarySkill,
                team: bowlingTeam.name
            };
            const openerBowlCommentary = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.line_reader.opener_bowler, openerBowlCtx);

            const extraCommentary: string[] = [];
            if (reducedOvers) {
                extraCommentary.push(`☔ RAIN INTERRUPTION! Match reduced to ${reducedOvers} overs per side under DLS Method.`);
            }

            // Read toss and opener line reader via TTS
            speakCommentary(tossCommentary);
            setTimeout(() => speakCommentary(openerBatCommentary), 2200);
            setTimeout(() => speakCommentary(openerBowlCommentary), 4400);

            return {
                ...prev,
                status: 'post_toss',
                tossWinnerId: winnerId,
                tossDecision: decision,
                battingTeam,
                bowlingTeam,
                innings: [firstInning, secondInning],
                currentInningIndex: 0,
                currentBatters: openers,
                currentBowlerId: bowlerId,
                waitingFor: waitingFor,
                autoPlayType: null, 
                reducedOvers,
                dlsState: reducedOvers ? {
                    formatOvers: getMaxOversForDlsFormat(gameData.currentFormat),
                    firstInningMaxOvers: reducedOvers,
                    secondInningMaxOvers: reducedOvers,
                    firstInningResourcePct: getDlsResourceRemaining(getMaxOversForDlsFormat(gameData.currentFormat), reducedOvers, 0),
                    secondInningResourcePct: getDlsResourceRemaining(getMaxOversForDlsFormat(gameData.currentFormat), reducedOvers, 0),
                    firstInningInterrupted: true,
                    secondInningInterrupted: true,
                    revisedTarget: null,
                    parScore: null,
                    note: `DLS active: ${reducedOvers} overs per side`,
                } : null,
                pendingBowlerDelivery: null,
                lastShotFeedback: null,
                milestoneEvent: reducedOvers ? {
                    title: "☔ Rain Interruption (DLS Method)",
                    message: `Rain interrupted play right after the toss! The match has been reduced to ${reducedOvers} overs per side.`,
                    type: "match_winner" as const,
                    playerId: ""
                } : null,
                drsReviews: { [battingTeam.id]: 2, [bowlingTeam.id]: 2 },
                pendingDrsOpportunity: null,
                activeDrsModal: null,
                commentary: [
                    openerBowlCommentary,
                    openerBatCommentary,
                    tossCommentary,
                    ...extraCommentary,
                    `Match Started!`,
                    ...prev.commentary
                ]
            };
        });
    };

    const proceedToMatch = () => {
        setState(prev => prev ? { ...prev, status: prev.status === 'post_toss' ? 'ready' : prev.status, milestoneEvent: null } : null);
    };

    const stopAutoPlay = (clearLastMode = false) => {
        if (autoPlayRef.current) {
            clearTimeout(autoPlayRef.current);
            clearInterval(autoPlayRef.current);
            autoPlayRef.current = null;
        }
        if (clearLastMode) {
            lastAutoPlayTypeRef.current = null;
        }
    };

    const selectRealisticNextBowler = useCallback((
        bowlingLineup: BowlingPerformance[],
        curBowlerId: string,
        format: Format | string,
        wickets: number,
        totalBalls: number
    ): BowlingPerformance => {
        if (!bowlingLineup || bowlingLineup.length === 0) {
            return { playerId: '', playerName: 'Bowler', overs: '0.0', maidens: 0, runsConceded: 0, wickets: 0, ballsBowled: 0 };
        }
        const overLimit = getOverLimitForFormat(format);
        // 1. Bowler CANNOT be the bowler who bowled the preceding over (strictly required in cricket)
        // 2. Bowler has not exceeded format over quota (2 in T10, 4 in T20, 10 in One-Day, 25 in FC)
        const eligibleBowlers = bowlingLineup.filter(b => b.playerId !== curBowlerId && b.ballsBowled < overLimit * 6);

        const candidates = eligibleBowlers.length > 0 
            ? eligibleBowlers 
            : bowlingLineup.filter(b => b.playerId !== curBowlerId);

        if (candidates.length === 0) {
            return bowlingLineup[0];
        }

        let bestBowler = candidates[0];
        let bestScore = -Infinity;

        for (const b of candidates) {
            const pDetails = getPlayerById(b.playerId, allPlayers);
            let score = pDetails?.secondarySkill || 60;

            const oversSoFar = totalBalls / 6;
            if (oversSoFar < 6) {
                if (pDetails?.role === PlayerRole.FAST_BOWLER) score += 12;
            } else if (oversSoFar < 16) {
                if (pDetails?.role === PlayerRole.SPIN_BOWLER) score += 10;
                else if (pDetails?.role === PlayerRole.ALL_ROUNDER) score += 5;
            } else {
                if (pDetails?.role === PlayerRole.FAST_BOWLER) score += 8;
            }

            // Fatigue / over sharing penalty so 4-6 bowlers rotate realistically across the 2nd inning
            score -= (b.ballsBowled / 6) * 3.5;
            score += Math.random() * 6;

            if (score > bestScore) {
                bestScore = score;
                bestBowler = b;
            }
        }

        return bestBowler;
    }, [allPlayers]);

    const simulateBallInternal = useCallback((prevState: LiveMatchState, tacticalInput?: LiveTacticalInput, isBatchSimulation = false): LiveMatchState => {
        if (!prevState || prevState.status === 'completed') {
             stopAutoPlay(true);
             return prevState;
        }
        
        const isSimulating = prevState.autoPlayType === 'match' || prevState.autoPlayType === 'inning' || prevState.autoPlayType === 'regular' || isBatchSimulation;

            if (!isSimulating && (prevState.activeDrsModal || prevState.pendingDrsOpportunity)) {
                stopAutoPlay(false);
                return prevState;
            }

            if (prevState.waitingFor && !isSimulating) {
                stopAutoPlay(true);
                return prevState;
            }
            
            const newState = isBatchSimulation ? prevState : (JSON.parse(JSON.stringify(prevState)) as LiveMatchState);
            const { currentInningIndex, innings, battingTeam, bowlingTeam, currentBatters, currentBowlerId, target, strategies } = newState;
            const currentInning = innings[currentInningIndex];

            const maxAllowedOvers = newState.reducedOvers || getMaxOversForFormat(gameData.currentFormat);
            const maxAllowedBalls = maxAllowedOvers * 6;
            const currentTotalBalls = currentInning.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);

            if (currentTotalBalls >= maxAllowedBalls || currentInning.wickets >= 10 || (target !== null && currentInning.score > target)) {
                if (currentInningIndex === 0) {
                    const fmtOvers = getMaxOversForDlsFormat(gameData.currentFormat);
                    const inn1Max = newState.dlsState?.firstInningMaxOvers || maxAllowedOvers;
                    const inn2Max = newState.dlsState?.secondInningMaxOvers || maxAllowedOvers;
                    let chasePar = currentInning.score;
                    if (newState.reducedOvers || newState.dlsState) {
                        const r1 = getInningsResourceUsed(fmtOvers, inn1Max, parseOversToDecimal(currentInning.overs || inn1Max), currentInning.wickets || 0, inn1Max < fmtOvers ? inn1Max : null);
                        const r2 = getDlsResourceRemaining(fmtOvers, inn2Max, 0);
                        const dls = calculateDlsRevisedTarget({ formatOvers: fmtOvers, firstInningsScore: currentInning.score, firstInningsResourcePct: r1, secondInningsResourcePct: r2 });
                        chasePar = dls.parScore;
                        newState.dlsState = {
                            formatOvers: fmtOvers,
                            firstInningMaxOvers: inn1Max,
                            secondInningMaxOvers: inn2Max,
                            firstInningResourcePct: dls.resource1Pct,
                            secondInningResourcePct: dls.resource2Pct,
                            firstInningInterrupted: inn1Max < fmtOvers,
                            secondInningInterrupted: inn2Max < fmtOvers,
                            revisedTarget: dls.target,
                            parScore: dls.parScore,
                            note: dls.note,
                        };
                    }
                    newState.currentInningIndex = 1;
                    newState.target = chasePar;
                    newState.battingTeam = bowlingTeam;
                    newState.bowlingTeam = battingTeam;
                    const inn2Batters = innings[1].batting.slice(0, 2);
                    const inn2Bowler = selectRealisticNextBowler(innings[1].bowling, '', gameData.currentFormat, 0, 0);
                    newState.currentBatters = { strikerId: inn2Batters[0]?.playerId || '', nonStrikerId: inn2Batters[1]?.playerId || '' };
                    newState.currentBowlerId = inn2Bowler?.playerId || innings[1].bowling[0]?.playerId || '';
                    newState.recentBalls = [];
                    newState.currentPartnership = { runs: 0, balls: 0 };
                    newState.waitingFor = null;
                    return newState;
                } else {
                    newState.status = 'completed';
                    return newState;
                }
            }
            
            const pitchMods = PITCH_MODIFIERS[groundPitch as keyof typeof PITCH_MODIFIERS] || PITCH_MODIFIERS["Balanced Sporting Pitch"];
            const formatMods = pitchMods[gameData.currentFormat];
            
            let striker = currentInning.batting.find(b => b.playerId === currentBatters.strikerId);
            let bowler = currentInning.bowling.find(b => b.playerId === currentBowlerId);
            
             // --- EMERGENCY AUTO-SELECT FOR MATCH/INNING SIMULATION ---
            if (isSimulating || !striker || striker.isOut || !bowler) {
                if (!striker || striker.isOut) {
                    const available = currentInning.batting.filter(b => !b.isOut && b.playerId !== currentBatters.nonStrikerId);
                    if (available.length > 0) {
                        const nextB = available[0];
                        newState.currentBatters.strikerId = nextB.playerId;
                        striker = nextB;
                        newState.waitingFor = null;
                    }
                }
                if (!bowler) {
                    const overLimit = getOverLimitForFormat(gameData.currentFormat);
                    const validBowlers = currentInning.bowling.filter(b => b.ballsBowled < overLimit * 6);
                    if (validBowlers.length > 0) {
                        const nextBowler = validBowlers[0];
                        newState.currentBowlerId = nextBowler.playerId;
                        bowler = nextBowler;
                        newState.waitingFor = null;
                    }
                }
            }

            if (!striker || !bowler) {
                 if (!isSimulating) stopAutoPlay();
                 return newState;
            }

            const strikerDetails = getPlayerById(currentBatters.strikerId, allPlayers);
            const bowlerDetails = getPlayerById(currentBowlerId, allPlayers);

            // Algorithmic Weakness Logic
            let weaknessSkillMod = 1.0;
            if (strikerDetails.weaknesses && bowlerDetails.bowlingSubType && strikerDetails.weaknesses.includes(bowlerDetails.bowlingSubType)) {
                weaknessSkillMod = 1.25;
            }

            // Bowling Speed Calculation (Real range: 130-160 for Fast, 60-100 for Spin)
            let speed = 0;
            if (bowlerDetails.role === PlayerRole.FAST_BOWLER) {
                // Base 130, scale up to +30 based on skill (160 max)
                speed = 130 + (bowlerDetails.secondarySkill / 100 * 26) + (Math.random() * 4);
            } else if (bowlerDetails.role === PlayerRole.SPIN_BOWLER) {
                // Base 65, scale up to +30 based on skill (95-100 max)
                speed = 65 + (bowlerDetails.secondarySkill / 100 * 25) + (Math.random() * 10 - 5);
            } else {
                speed = 115 + (Math.random() * 15);
            }
            const ballSpeed = Number(speed.toFixed(1));

            const isUserBatting = battingTeam.id === gameData.userTeamId;
            let requiredRR = 0;
            if (target) {
                const totalFormatBalls = gameData.currentFormat === Format.T10 ? 60 : gameData.currentFormat.includes('T20') ? 120 : 300;
                const ballsLeft = totalFormatBalls - (currentInning.bowling.reduce((a,b)=>a+b.ballsBowled,0));
                const runsNeeded = target - currentInning.score;
                if (ballsLeft > 0) requiredRR = (runsNeeded / ballsLeft) * 6;
            }

            if (!isUserBatting) {
                // Aggressive floor: If score is very low, AI bats more attacking to avoid < 100 totals
                if (!target && currentInning.score < 55 && (currentInning.overs.split('.')[0] === '10' || currentInning.overs.split('.')[0] === '15')) {
                    strategies.batting = 'attacking';
                }

                if (target && requiredRR > 8.5) strategies.batting = 'attacking';
                else if (target && requiredRR < 4.5) strategies.batting = 'balanced';
                else strategies.batting = Math.random() > 0.65 ? 'attacking' : 'balanced';
            }
            
            if (battingTeam.id !== gameData.userTeamId && bowlingTeam.id === gameData.userTeamId) {
                 const recentWickets = newState.fallOfWickets.filter(w => w.score > currentInning.score - 20).length;
                 if (recentWickets > 0) {
                     strategies.bowling = 'attacking';
                 } else {
                     const ballsBowledTotal = currentInning.bowling.reduce((a, b) => a + b.ballsBowled, 0);
                     if (ballsBowledTotal > 0 && (currentInning.score / (ballsBowledTotal / 6)) > 10) {
                         strategies.bowling = 'defensive';
                     } else {
                         strategies.bowling = 'balanced';
                     }
                 }
            }

            let strategyRunMod = 1.0;
            let strategyWicketMod = 1.0;

            if (strategies.batting === 'attacking') { 
                strategyRunMod *= 1.45; 
                // Skilled batters take less risk when attacking
                const riskMitigation = (strikerDetails.battingSkill - 50) / 100;
                strategyWicketMod *= Math.max(1.15, 1.55 - riskMitigation); 
            }
            else if (strategies.batting === 'defensive') { strategyRunMod *= 0.75; strategyWicketMod *= 0.65; }

            if (strategies.bowling === 'attacking') { strategyWicketMod *= 1.25; strategyRunMod *= 1.35; } 
            else if (strategies.bowling === 'defensive') { strategyWicketMod *= 0.85; strategyRunMod *= 0.85; }

            let healthMult = 1.0;
            if (strikerDetails.healthStatus === 'temporary_fit') healthMult *= 0.85;
            if (bowlerDetails.healthStatus === 'temporary_fit') healthMult *= 0.85;

            const batterProfile = getPlayerById(striker.playerId, allPlayers).customProfiles?.[gameData.currentFormat] || getBatterProfile(gameData.currentFormat, getBatterTier(strikerDetails.battingSkill), strikerDetails.style);
            
            let formatFloorBoost = gameData.currentFormat === Format.SHIELD ? 1.0 : 1.25;
            
            // Auto-Aggression for chasing - ignore chase penalty if pressure is high
            let chaseAggression = 1.0;
            let effectiveChasePenalty = target !== null ? pitchMods.chasePenalty : 1;
            if (target) {
                if (requiredRR > 11) {
                    chaseAggression = 1.4;
                    effectiveChasePenalty = 1.0; // Desperation ignores pitch caution
                }
                else if (requiredRR > 9) {
                    chaseAggression = 1.25;
                    effectiveChasePenalty = Math.max(1.0, effectiveChasePenalty);
                }
                else if (requiredRR > 7) chaseAggression = 1.05;
            }

            const expectedRunsPerBall = (batterProfile.sr / 100) * effectiveChasePenalty * strategyRunMod * healthMult * formatFloorBoost * chaseAggression * (newState.isExploitingWeakness ? 1.05 : 1.0) / (weaknessSkillMod > 1 ? 1.1 : 1.0);
            let baseWicketProb = (batterProfile.avg > 0 ? expectedRunsPerBall / (batterProfile.avg * healthMult) : 0.05) * strategyWicketMod * weaknessSkillMod * (newState.isExploitingWeakness ? 1.1 : 1.0);
            
            // Apply tactical input modifiers
            let tacticalRunBonus = 0;
            let tacticalBoundaryMultiplier = 1.0;
            let tacticalCatchRiskMultiplier = 1.0;

            if (tacticalInput) {
                if (tacticalInput.isBatting) {
                    if (tacticalInput.isLofted) {
                        tacticalBoundaryMultiplier = 1.5;
                        tacticalCatchRiskMultiplier = 1.35;
                    } else if (tacticalInput.shotCategory === 'Placement') {
                        tacticalRunBonus = 0.15;
                        tacticalCatchRiskMultiplier = 0.4;
                    } else if (tacticalInput.shotCategory === 'Defensive') {
                        tacticalCatchRiskMultiplier = 0.3;
                    }
                } else {
                    // User Bowling
                    if (tacticalInput.bowlingLength === 'yorker') {
                        baseWicketProb *= 1.2;
                        tacticalBoundaryMultiplier = 0.65;
                    } else if (tacticalInput.bowlingLength === 'short') {
                        baseWicketProb *= 1.15;
                        tacticalCatchRiskMultiplier = 1.3;
                    } else if (tacticalInput.bowlingLength === 'good') {
                        baseWicketProb *= 1.1;
                    }
                }
            }

            let wicketProbability = baseWicketProb * formatMods.wicketChance * tacticalCatchRiskMultiplier;
            const weatherKey = (groundWeather || 'Sunny').toLowerCase();
            const isFastOrMedium = bowlerDetails.role === PlayerRole.FAST_BOWLER || (bowlerDetails.role === PlayerRole.ALL_ROUNDER && bowlerDetails.bowlingSubType === 'fb');
            const isSpinnerRole = bowlerDetails.role === PlayerRole.SPIN_BOWLER;
            if (weatherKey === 'overcast' && isFastOrMedium) {
                wicketProbability *= 1.14;
            } else if (weatherKey === 'humid' && isFastOrMedium) {
                wicketProbability *= 1.08;
            } else if (weatherKey === 'dry' && isSpinnerRole) {
                wicketProbability *= 1.14;
            } else if (weatherKey === 'rainy') {
                wicketProbability *= 1.07;
            }
            
            // Pressure factor in Live match
            if (target && requiredRR > 10) {
                const skillClutchness = (strikerDetails.battingSkill - 60) / 100;
                wicketProbability *= (1 + Math.max(0, (requiredRR - 10) * 0.05 - skillClutchness));
            }
            
            // Balanced Batting-Order & Ball-Age Physics (replaces invincible opener armor!)
            const currentOver = parseInt(currentInning.overs.split('.')[0]);
            const strikerPos = striker.battingPosition || (currentInning.batting.findIndex(b => b.playerId === striker.playerId) + 1) || 1;
            const strikerBalls = striker.balls || 0;
            const isT10Phase = gameData.currentFormat === Format.T10 || gameData.currentFormat.includes('6ixty') || gameData.currentFormat.includes('T10');
            const isT20Phase = gameData.currentFormat === Format.T20 || gameData.currentFormat === Format.WLT20 || gameData.currentFormat.includes('T20');
            const totalOversLive = isT10Phase ? 10 : isT20Phase ? 20 : 50;
            const isNewBallOver = currentOver < (isT10Phase ? 2 : isT20Phase ? 6 : 10);

            if (gameData.currentFormat !== Format.SHIELD) {
                if (strikerPos <= 2) {
                    // Openers face genuine new-ball seam/swing movement
                    if (isNewBallOver && isFastOrMedium) {
                        wicketProbability *= strikerBalls < 12 ? 1.24 : 1.1;
                    } else if (strikerBalls < 6) {
                        wicketProbability *= 1.12;
                    } else if (strikerBalls >= 20) {
                        wicketProbability *= 0.92;
                    }
                } else if (strikerPos <= 6) {
                    // Middle-order batters rebuild, settle, and play authentic 25–65+ knocks
                    if (currentInning.wickets >= 2 && strikerBalls < 12) {
                        wicketProbability *= 0.78;
                    } else if (strikerBalls < 10) {
                        wicketProbability *= 0.84;
                    } else if (strikerBalls >= 16) {
                        wicketProbability *= 0.86;
                    } else {
                        wicketProbability *= 0.9;
                    }
                } else if (strikerPos <= 9) {
                    // Lower-order all-rounders & fighters resist collapse and play cameos
                    wicketProbability *= currentInning.wickets >= 5 ? 0.8 : 0.86;
                    if (strikerBalls >= 8) wicketProbability *= 0.9;
                } else {
                    // Tailenders stay gettable with occasional gritty stand
                    wicketProbability *= currentInning.wickets >= 8 ? 0.96 : 1.05;
                }

                // Modest crisis stabilizer after rapid collapse (never invincible 0.01x!)
                if (currentInning.wickets >= 3 && currentOver < Math.round(totalOversLive * 0.45)) {
                    wicketProbability *= 0.85;
                }

                if (target && requiredRR > 10) {
                    const skillClutchness = (strikerDetails.battingSkill - 60) / 100;
                    wicketProbability *= (1 + Math.max(0, (requiredRR - 10) * 0.03 - skillClutchness));
                }
            }

            wicketProbability = Math.max(0.012, Math.min(0.26, wicketProbability));

            let runs = 0;
            let isOut = false;
            let ballLabel = "";
            let commentary = "";
            let determinedDismissalType: 'caught' | 'caught_keeper' | 'lbw' | 'bowled' | 'stumped' | 'run_out' = 'caught';
            
            // Pick active wicketkeeper and fielders from bowling squad
            const keeperPlayer = bowlingTeam.squad.find(p => p.role === PlayerRole.WICKET_KEEPER) || bowlingTeam.squad[1] || bowlingTeam.squad[0];
            const activeKeeperName = keeperPlayer?.name || 'the keeper';
            const candidateFielders = bowlingTeam.squad.filter(p => p.id !== bowlerDetails.id && p.id !== keeperPlayer?.id);
            const activeFielder = candidateFielders[Math.floor(Math.random() * (candidateFielders.length || 1))] || bowlingTeam.squad[0];
            const activeFielderName = activeFielder?.name || 'cover';

            if (Math.random() < wicketProbability) {
                 isOut = true;
                 ballLabel = "W";
                 
                 const isSpinner = bowlerDetails.role === PlayerRole.SPIN_BOWLER || bowlerDetails.role?.toLowerCase().includes('spin');

                 if (tacticalInput && !tacticalInput.isBatting && tacticalInput.bowlingLength === 'yorker') {
                     determinedDismissalType = 'bowled';
                     commentary = `🎯 PINPOINT YORKER! ${bowlerDetails.name} nails the toe-crushing yorker on ${tacticalInput.bowlingLine || 'middle'} stump - clean bowled ${strikerDetails.name}!`;
                 } else if (tacticalInput && tacticalInput.isBatting && tacticalInput.isLofted) {
                     determinedDismissalType = 'caught';
                     commentary = `💥 In the air... and TAKEN! ${strikerDetails.name} goes for the lofted ${tacticalInput.shotType || 'shot'} towards ${tacticalInput.shotZone || 'the boundary'} but finds ${activeFielderName} on the fence!`;
                 } else {
                     const randD = Math.random();
                     if (isSpinner) {
                         if (randD < 0.35) determinedDismissalType = 'caught';
                         else if (randD < 0.60) determinedDismissalType = 'lbw';
                         else if (randD < 0.80) determinedDismissalType = 'stumped';
                         else if (randD < 0.94) determinedDismissalType = 'bowled';
                         else determinedDismissalType = 'caught_keeper';
                     } else {
                         if (randD < 0.40) determinedDismissalType = 'caught';
                         else if (randD < 0.65) determinedDismissalType = 'caught_keeper';
                         else if (randD < 0.82) determinedDismissalType = 'lbw';
                         else if (randD < 0.94) determinedDismissalType = 'bowled';
                         else determinedDismissalType = 'run_out';
                     }

                     commentary = getCommentary(0, true, strikerDetails.name, bowlerDetails.name, undefined, {
                         batsman: strikerDetails.name,
                         bowler: bowlerDetails.name,
                         team: battingTeam.name,
                         runs: striker.runs,
                         balls: striker.balls + 1,
                         wickets_down: currentInning.wickets + 1,
                         partnership_runs: newState.currentPartnership.runs,
                         partnership_balls: newState.currentPartnership.balls + 1,
                         dismissalType: determinedDismissalType,
                         fielder: activeFielderName,
                         keeper: activeKeeperName,
                         speed: ballSpeed
                     });
                 }
             } else {
                 const rand = Math.random();
                 
                 // Dynamic Probabilities based on skills & conditions
                 let p_dot=0.32, p_1=0.40, p_2=0.08, p_3=0.02, p_4=0.12, p_6=0.06;
                 
                 const skillDiff = (strikerDetails.battingSkill - bowlerDetails.secondarySkill) / 100;
                 p_dot -= skillDiff * 0.1;
                 p_4 += skillDiff * 0.05;
                 p_6 += skillDiff * 0.03;

                 p_4 *= tacticalBoundaryMultiplier;
                 p_6 *= tacticalBoundaryMultiplier;
                 if (tacticalRunBonus > 0) {
                     p_1 += tacticalRunBonus;
                     p_2 += tacticalRunBonus * 0.5;
                 }

                 if (!target && gameData.currentFormat !== Format.SHIELD && currentInning.score < 60) {
                    p_dot *= 0.7; p_4 *= 1.3; p_6 *= 1.2; // Aggressive boost for low totals
                 }

                 if (strategies.batting === 'attacking') { p_dot *= 0.8; p_4 *= 1.4; p_6 *= 1.6; }
                 if (strategies.batting === 'defensive') { p_dot *= 1.6; p_4 *= 0.5; p_6 *= 0.3; }
                 if (strategies.bowling === 'defensive') { p_dot *= 1.2; p_1 *= 1.1; p_4 *= 0.8; p_6 *= 0.7; }

                 const outfieldKey = (groundOutfield || 'Medium').toLowerCase();
                 if (outfieldKey === 'lightning') { p_4 *= 1.15; p_3 *= 0.7; }
                 else if (outfieldKey === 'fast') { p_4 *= 1.07; }
                 else if (outfieldKey === 'slow') { p_4 *= 0.88; p_1 *= 1.08; p_2 *= 1.08; }

                 const weatherCarry = (groundWeather || 'Sunny').toLowerCase();
                 if (weatherCarry === 'sunny') { p_4 *= 1.05; p_dot *= 0.96; }
                 else if (weatherCarry === 'rainy') { p_4 *= 0.92; p_dot *= 1.05; }

                 // Batting-Order Scoring Balance: authentic middle-order rotation & lower-order cameos
                 if (gameData.currentFormat !== Format.SHIELD) {
                     if (strikerPos >= 3 && strikerPos <= 6) {
                         p_dot *= strikerBalls >= 6 ? 0.82 : 0.92;
                         p_1 *= 1.15; p_2 *= 1.2;
                         p_4 *= strikerBalls >= 10 ? 1.2 : 1.06;
                         p_6 *= strikerBalls >= 14 ? 1.25 : 1.05;
                     } else if (strikerPos >= 7 && strikerPos <= 9) {
                         p_dot *= 0.86;
                         p_1 *= 1.12; p_2 *= 1.15;
                         p_4 *= 1.25; p_6 *= currentOver >= Math.round(totalOversLive * 0.65) ? 1.45 : 1.16;
                     } else if (strikerPos >= 10 && currentOver >= Math.round(totalOversLive * 0.78)) {
                         p_4 *= 1.16; p_6 *= 1.22;
                     }
                 }

                 const totalP = p_dot + p_1 + p_2 + p_3 + p_4 + p_6;
                 const normRand = rand * totalP;

                 if (normRand < p_dot) runs = 0;
                 else if (normRand < p_dot + p_1) runs = 1;
                 else if (normRand < p_dot + p_1 + p_2) runs = 2;
                 else if (normRand < p_dot + p_1 + p_2 + p_3) runs = 3;
                 else if (normRand < p_dot + p_1 + p_2 + p_3 + p_4) runs = 4;
                 else runs = 6;
                 
                 // Occasional "Chaos" Runs (Overthrows/Misfields)
                 if (runs === 0 && Math.random() < 0.02) {
                     runs = 1;
                     commentary = `Misfield by ${activeFielderName}! ${strikerDetails.name} steals a quick single.`;
                 } else if (runs === 1 && Math.random() < 0.01) {
                     runs = 2;
                     commentary = `Overthrows from ${activeFielderName}! Extra run taken by ${strikerDetails.name}.`;
                 }
                 
                 ballLabel = runs.toString();
                 if (!commentary) {
                     if (tacticalInput?.isBatting && runs >= 4) {
                         commentary = runs === 6 
                            ? `🚀 MAXIMUM! ${strikerDetails.name} connects cleanly with a powerful ${tacticalInput.shotType || 'shot'} flying way back over ${tacticalInput.shotZone || 'the boundary'} for SIX!`
                            : `⚡ CRACKING SHOT! ${strikerDetails.name} drills the ${tacticalInput.shotType || 'drive'} right into the gap at ${tacticalInput.shotZone || 'the fence'} for FOUR!`;
                     } else if (tacticalInput && !tacticalInput.isBatting && runs === 0) {
                         commentary = `🧤 BEATEN! ${bowlerDetails.name} tests the batter with a superb ${tacticalInput.bowlingLength || 'good length'} ${tacticalInput.bowlingVariation || 'delivery'} on ${tacticalInput.bowlingLine || 'off'} stump - dot ball!`;
                     } else {
                         const isT10Fmt = gameData.currentFormat === Format.T10 || gameData.currentFormat.includes('6ixty') || gameData.currentFormat.includes('T10');
                         const isT20Fmt = gameData.currentFormat === Format.T20 || gameData.currentFormat === Format.WLT20 || gameData.currentFormat.includes('T20');
                         const isOdiFmt = gameData.currentFormat === Format.ODI || gameData.currentFormat.includes('One-Day') || gameData.currentFormat.includes('ODI') || gameData.currentFormat.includes('List');
                         const totalOversMax = newState.reducedOvers || (isT10Fmt ? 10 : isT20Fmt ? 20 : isOdiFmt ? 50 : 90);
                         const totalInningBallsSoFar = currentInning.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
                         const remainingBalls = Math.max(0, totalOversMax * 6 - (totalInningBallsSoFar + 1));
                         const remainingRuns = target ? Math.max(0, target - currentInning.score - runs) : undefined;
                         const isMilestoneFifty = striker.runs < 50 && (striker.runs + runs) >= 50;
                         const isMilestoneHundred = striker.runs < 100 && (striker.runs + runs) >= 100;
                         
                         commentary = getCommentary(runs, false, strikerDetails.name, bowlerDetails.name, undefined, {
                             batsman: strikerDetails.name,
                             bowler: bowlerDetails.name,
                             team: battingTeam.name,
                             runs: striker.runs + runs,
                             balls: striker.balls + 1,
                             wickets_down: currentInning.wickets,
                             partnership_runs: newState.currentPartnership.runs + runs,
                             partnership_balls: newState.currentPartnership.balls + 1,
                             remaining_runs: remainingRuns,
                             remaining_balls: remainingBalls,
                             isMilestoneFifty,
                             isMilestoneHundred,
                             fielder: activeFielderName,
                             keeper: activeKeeperName
                         });
                     }
                 }

                 // Save tactical execution log
                 if (tacticalInput) {
                     newState.lastTacticalExecution = {
                         mode: tacticalInput.isBatting ? 'batting' : 'bowling',
                         shotName: tacticalInput.shotType,
                         shotAngle: tacticalInput.shotAngle,
                         shotZone: tacticalInput.shotZone,
                         isLofted: tacticalInput.isLofted,
                         bowlingLength: tacticalInput.bowlingLength,
                         bowlingLine: tacticalInput.bowlingLine,
                         bowlingVariation: tacticalInput.bowlingVariation,
                         runsScored: runs,
                         isWicket: isOut,
                         quality: isOut ? (tacticalInput.isLofted ? 'Edged' : 'Trapped') : (runs >= 4 ? 'Perfect Timing' : runs >= 2 ? 'Well Placed' : 'Good Connection'),
                         summary: tacticalInput.isBatting 
                            ? `${strikerDetails.name} • ${tacticalInput.shotType || 'Shot'} (${tacticalInput.shotZone || 'Gap'}) -> ${runs} Run${runs === 1 ? '' : 's'}`
                            : `${bowlerDetails.name} • ${tacticalInput.bowlingLength || 'Good'} (${tacticalInput.bowlingLine || 'Off'}, ${tacticalInput.bowlingVariation || 'Standard'}) -> ${runs} Run${runs === 1 ? '' : 's'}${isOut ? ' [WICKET]' : ''}`
                     };
                 }

                 // Record real gameplay highlights for boundaries, wickets, and milestones
                 if (!newState.gameplayMoments) {
                     newState.gameplayMoments = [];
                 }

                 const overStr = currentInning.overs;
                 const currScoreStr = `${currentInning.score + runs}/${currentInning.wickets + (isOut ? 1 : 0)}`;

                 if (runs === 4 || runs === 6) {
                     const isSix = runs === 6;
                     const distanceVal = isSix ? (90 + Math.floor(Math.random() * 25)) : (65 + Math.floor(Math.random() * 22));
                     const trajectoryAngle = tacticalInput?.shotAngle ?? (isSix ? 345 : 45);
                     const shotLabel = tacticalInput?.shotType || (isSix ? 'Lofted Maximum' : 'Boundary Drive');

                     newState.gameplayMoments.push({
                         id: `gameplay-moment-${currentInningIndex + 1}-${overStr}-${ballLabel}-${Date.now()}`,
                         chapter: 'boundaries',
                         type: isSix ? 'six' : 'four',
                         title: `${isSix ? '🚀 MAXIMUM (6)' : '⚡ BOUNDARY (4)'} — ${strikerDetails.name}`,
                         subtitle: `${shotLabel} (${distanceVal}m) off ${bowlerDetails.name}`,
                         inningNumber: currentInningIndex + 1,
                         teamName: battingTeam.name,
                         teamId: battingTeam.id,
                         batterName: strikerDetails.name,
                         bowlerName: bowlerDetails.name,
                         runs,
                         over: overStr,
                         shotType: shotLabel,
                         distance: `${distanceVal}m`,
                         trajectoryAngle,
                         scoreAtMoment: currScoreStr,
                         commentary: commentary || (isSix ? `Massive six launched by ${strikerDetails.name}!` : `Superb boundary drilled by ${strikerDetails.name}!`)
                     });
                 }

                 if (isOut) {
                     newState.gameplayMoments.push({
                         id: `gameplay-wicket-${currentInningIndex + 1}-${overStr}-${strikerDetails.id}-${Date.now()}`,
                         chapter: 'wickets',
                         type: 'wicket',
                         title: `💥 WICKET — ${strikerDetails.name} OUT`,
                         subtitle: `${determinedDismissalType.replace('_', ' ').toUpperCase()} b ${bowlerDetails.name}`,
                         inningNumber: currentInningIndex + 1,
                         teamName: bowlingTeam.name,
                         teamId: bowlingTeam.id,
                         batterName: strikerDetails.name,
                         bowlerName: bowlerDetails.name,
                         over: overStr,
                         dismissalText: `${determinedDismissalType.replace('_', ' ')} off ${bowlerDetails.name}`,
                         scoreAtMoment: currScoreStr,
                         commentary: commentary || `${strikerDetails.name} dismissed by ${bowlerDetails.name}!`
                     });
                 }

                 if (striker.runs < 50 && (striker.runs + runs) >= 50) {
                     newState.gameplayMoments.push({
                         id: `gameplay-fifty-${strikerDetails.id}-${Date.now()}`,
                         chapter: 'milestones',
                         type: 'fifty',
                         title: `⭐ GLORIOUS HALF-CENTURY — ${strikerDetails.name}`,
                         subtitle: `${striker.runs + runs} Runs off ${striker.balls + 1} Balls`,
                         inningNumber: currentInningIndex + 1,
                         teamName: battingTeam.name,
                         teamId: battingTeam.id,
                         batterName: strikerDetails.name,
                         runs: striker.runs + runs,
                         over: overStr,
                         commentary: `Sensational fifty reached during gameplay by ${strikerDetails.name}!`
                     });
                 }

                 if (striker.runs < 100 && (striker.runs + runs) >= 100) {
                     newState.gameplayMoments.push({
                         id: `gameplay-hundred-${strikerDetails.id}-${Date.now()}`,
                         chapter: 'milestones',
                         type: 'hundred',
                         title: `💯 MASTERCLASS CENTURY — ${strikerDetails.name}`,
                         subtitle: `${striker.runs + runs} Runs off ${striker.balls + 1} Balls`,
                         inningNumber: currentInningIndex + 1,
                         teamName: battingTeam.name,
                         teamId: battingTeam.id,
                         batterName: strikerDetails.name,
                         runs: striker.runs + runs,
                         over: overStr,
                         commentary: `Magnificent century scored in live match play by ${strikerDetails.name}!`
                     });
                 }

                 if (striker.runs < 150 && (striker.runs + runs) >= 150) {
                     newState.gameplayMoments.push({
                         id: `gameplay-150-${strikerDetails.id}-${Date.now()}`,
                         chapter: 'milestones',
                         type: 'hundred',
                         title: `👑 COLOSSAL 150+ RUNS — ${strikerDetails.name}`,
                         subtitle: `${striker.runs + runs} Runs off ${striker.balls + 1} Balls`,
                         inningNumber: currentInningIndex + 1,
                         teamName: battingTeam.name,
                         teamId: battingTeam.id,
                         batterName: strikerDetails.name,
                         runs: striker.runs + runs,
                         over: overStr,
                         commentary: `Towering individual score of 150+ reached by ${strikerDetails.name}!`
                     });
                 }

                 if (striker.runs < 200 && (striker.runs + runs) >= 200) {
                     newState.gameplayMoments.push({
                         id: `gameplay-double-ton-${strikerDetails.id}-${Date.now()}`,
                         chapter: 'milestones',
                         type: 'hundred',
                         title: `🏆 HISTORIC DOUBLE CENTURY — ${strikerDetails.name}`,
                         subtitle: `${striker.runs + runs} Runs off ${striker.balls + 1} Balls`,
                         inningNumber: currentInningIndex + 1,
                         teamName: battingTeam.name,
                         teamId: battingTeam.id,
                         batterName: strikerDetails.name,
                         runs: striker.runs + runs,
                         over: overStr,
                         commentary: `Immortal double hundred hammered by ${strikerDetails.name}! Standing ovation!`
                     });
                 }

                 // Record dramatic chances (dropped catches, run-out misses)
                 if (!isOut && (runs === 0 || runs === 1) && Math.random() < 0.04) {
                     const isDrop = Math.random() < 0.6;
                     newState.gameplayMoments.push({
                         id: `gameplay-chance-${currentInningIndex + 1}-${overStr}-${Date.now()}`,
                         chapter: 'chances',
                         type: 'chance',
                         title: isDrop ? `🧤 DROPPED CATCH! — Life for ${strikerDetails.name}` : `⚡ CLOSE RUN OUT CHANCE!`,
                         subtitle: isDrop ? `Edge shelled in the cordon off ${bowlerDetails.name}` : `Direct hit missed by inches`,
                         inningNumber: currentInningIndex + 1,
                         teamName: bowlingTeam.name,
                         teamId: bowlingTeam.id,
                         batterName: strikerDetails.name,
                         bowlerName: bowlerDetails.name,
                         over: overStr,
                         commentary: isDrop 
                             ? `BIG REPRIEVE! ${strikerDetails.name} edges towards the cordon, but the catch is put down!`
                             : `CLOSE CALL! Desperate dive from ${strikerDetails.name} as the direct throw grazes the stumps!`
                     });
                 }

                 // Record dramatic appeals
                 if (!isOut && runs === 0 && Math.random() < 0.05) {
                     const isLBWAppeal = Math.random() < 0.6;
                     newState.gameplayMoments.push({
                         id: `gameplay-appeal-${currentInningIndex + 1}-${overStr}-${Date.now()}`,
                         chapter: 'appeals',
                         type: 'appeal',
                         title: isLBWAppeal ? `🗣️ LOUD LBW APPEAL! — Umpire Calls Not Out` : `🗣️ CAUGHT BEHIND SHOUT!`,
                         subtitle: `${bowlerDetails.name} appeals emphatically against ${strikerDetails.name}`,
                         inningNumber: currentInningIndex + 1,
                         teamName: bowlingTeam.name,
                         teamId: bowlingTeam.id,
                         batterName: strikerDetails.name,
                         bowlerName: bowlerDetails.name,
                         over: overStr,
                         commentary: `DEAFENING APPEAL! ${bowlerDetails.name} and the fielders cry out in hope, but the umpire shakes his head!`
                     });
                 }

                 // --- INJURY SYSTEM ---
                 const triggerInjury = () => {
                     const baseChance = 0.003; // ~0.3% ball-by-ball chance
                     const fitness = strikerDetails.fitness || 100;
                     const fitnessMod = fitness < 70 ? 0.01 : 0;
                     
                     let actionMod = 0;
                     if (runs >= 2) actionMod += 0.005;
                     
                     const finalChance = baseChance + fitnessMod + actionMod;

                     if (Math.random() < finalChance) {
                         const severityRand = Math.random();
                         let injury: any = null;

                         if (severityRand < 0.003) { // Major
                             const seasons = Math.floor(Math.random() * 3) + 1;
                             injury = { type: 'Major', text: 'Severe ligament tear', dType: 'seasons', dVal: seasons };
                         } else if (severityRand < 0.05) { // Medium
                             injury = { type: 'Medium', text: 'Fracture', dType: 'seasons', dVal: 1 };
                         } else if (severityRand < 0.3) { // Short
                             injury = { type: 'Short', text: 'Hamstring pull', dType: 'matches', dVal: Math.floor(Math.random() * 4) + 2 };
                         } else { // Minor
                             injury = { type: 'Minor', text: 'Muscle strain', dType: 'matches', dVal: 1 };
                         }

                         if (injury) {
                             striker.injury = { durationType: injury.dType, durationValue: injury.dVal, text: injury.text };
                             newState.commentary.unshift(`⚠️ INJURY ALERT: ${strikerDetails.name} suffered a ${injury.text}. Recovery: ${injury.dVal} ${injury.dType}.`);
                             
                             if (injury.type !== 'Minor') {
                                 striker.isOut = true;
                                 striker.dismissalText = 'retired hurt';
                                 currentInning.wickets++;
                                 newState.fallOfWickets.push({ score: currentInning.score, wicket: currentInning.wickets, over: formatOvers(bowler.ballsBowled + (parseInt(currentInning.overs.split('.')[0]) * 6)), player: strikerDetails.name });
                                 // Next batter logic will be handled below by the standard wicket logic
                             }
                         }
                     }
                 };
                 triggerInjury();
             }

            const isT10Live = gameData.currentFormat === Format.T10 || gameData.currentFormat.includes('6ixty');
            const isT20Live = gameData.currentFormat.includes('T20') || gameData.currentFormat.includes('Premier T20 League');
            const isODILive = gameData.currentFormat.includes('One-Day') || gameData.currentFormat.includes('Premier One-Day Cup') || gameData.currentFormat.includes('Cup');
            const totalBallsInning = currentInning.bowling.reduce((sum, b) => sum + b.ballsBowled, 0) + 1;
            let currentPhase: 'pp' | 'mo' | 'do' | null = null;
            if (isT10Live) {
                if (totalBallsInning <= 12) currentPhase = 'pp';
                else if (totalBallsInning <= 48) currentPhase = 'mo';
                else currentPhase = 'do';
            } else if (isT20Live) {
                if (totalBallsInning <= 36) currentPhase = 'pp';
                else if (totalBallsInning <= 90) currentPhase = 'mo';
                else currentPhase = 'do';
            } else if (isODILive) {
                if (totalBallsInning <= 60) currentPhase = 'pp';
                else if (totalBallsInning <= 240) currentPhase = 'mo';
                else currentPhase = 'do';
            }

            if (currentPhase) {
                const prefix = currentPhase;
                if (currentInning[`${prefix}Runs`] === undefined) currentInning[`${prefix}Runs`] = 0;
                if (currentInning[`${prefix}Wickets`] === undefined) currentInning[`${prefix}Wickets`] = 0;
                if (currentInning[`${prefix}Balls`] === undefined) currentInning[`${prefix}Balls`] = 0;
                if (currentInning[`${prefix}Dots`] === undefined) currentInning[`${prefix}Dots`] = 0;
                if (currentInning[`${prefix}Fours`] === undefined) currentInning[`${prefix}Fours`] = 0;
                if (currentInning[`${prefix}Sixes`] === undefined) currentInning[`${prefix}Sixes`] = 0;

                currentInning[`${prefix}Balls`]++;
                if (isOut) {
                    currentInning[`${prefix}Wickets`]++;
                } else {
                    currentInning[`${prefix}Runs`] += runs;
                    if (runs === 0) currentInning[`${prefix}Dots`]++;
                    else if (runs === 4) currentInning[`${prefix}Fours`]++;
                    else if (runs === 6) currentInning[`${prefix}Sixes`]++;
                }

                if (currentPhase === 'pp') {
                    striker.ppBalls = (striker.ppBalls || 0) + 1;
                    bowler.ppBallsBowled = (bowler.ppBallsBowled || 0) + 1;
                    if (isOut) {
                        striker.ppDismissals = (striker.ppDismissals || 0) + 1;
                        bowler.ppWickets = (bowler.ppWickets || 0) + 1;
                    } else {
                        striker.ppRuns = (striker.ppRuns || 0) + runs;
                        bowler.ppRunsConceded = (bowler.ppRunsConceded || 0) + runs;
                    }
                } else if (currentPhase === 'mo') {
                    striker.moBalls = (striker.moBalls || 0) + 1;
                    bowler.moBallsBowled = (bowler.moBallsBowled || 0) + 1;
                    if (isOut) {
                        striker.moDismissals = (striker.moDismissals || 0) + 1;
                        bowler.moWickets = (bowler.moWickets || 0) + 1;
                    } else {
                        striker.moRuns = (striker.moRuns || 0) + runs;
                        bowler.moRunsConceded = (bowler.moRunsConceded || 0) + runs;
                    }
                } else if (currentPhase === 'do') {
                    striker.doBalls = (striker.doBalls || 0) + 1;
                    bowler.doBallsBowled = (bowler.doBallsBowled || 0) + 1;
                    if (isOut) {
                        striker.doDismissals = (striker.doDismissals || 0) + 1;
                        bowler.doWickets = (bowler.doWickets || 0) + 1;
                    } else {
                        striker.doRuns = (striker.doRuns || 0) + runs;
                        bowler.doRunsConceded = (bowler.doRunsConceded || 0) + runs;
                    }
                }
            }

            currentInning.score += runs;
            bowler.runsConceded += runs;
            bowler.ballsBowled++;
            const oldRuns = striker.runs;
            striker.runs += runs;
            striker.balls++;

            // --- MILESTONE DETECTION ---
            const triggerMilestone = (title: string, message: string, type: any, playerId: string) => {
                newState.milestoneEvent = { title, message, type, playerId };
                // Pause simulation for big milestones
                if (newState.autoPlayType === 'match' || newState.autoPlayType === 'inning') {
                     // We could pause or just let it flash. 
                     // User didn't specify pausing, but "celebration popups" imply visibility.
                }
            };

            const formats: Format[] = Object.values(Format);
            const getCareerRuns = (p: Player) => {
                let total = 0;
                formats.forEach(f => total += (p.stats[f]?.runs || 0));
                return total;
            };
            const getCareerWickets = (p: Player) => {
                let total = 0;
                formats.forEach(f => total += (p.stats[f]?.wickets || 0));
                return total;
            };

            // Batting Milestones
            if (oldRuns < 50 && striker.runs >= 50) {
                triggerMilestone("FIFTY!", `${strikerDetails.name} reaches 50 runs.`, 'batting', strikerDetails.id);
                striker.ballsToFifty = striker.balls;
                if (!isSimulating) {
                    playSFX('fifty');
                    playSFX('cheer');
                }
            } else if (oldRuns < 100 && striker.runs >= 100) {
                triggerMilestone("CENTURY!", `${strikerDetails.name} scores 100!`, 'batting', strikerDetails.id);
                striker.ballsToHundred = striker.balls;
                if (!isSimulating) {
                    playSFX('hundred');
                    playSFX('cheer');
                }
            } else if (oldRuns < 150 && striker.runs >= 150) {
                triggerMilestone("150 MILESTONE!", `${strikerDetails.name} reaches a monumental 150 runs!`, 'batting', strikerDetails.id);
                if (!isSimulating) {
                    playSFX('hundred');
                    playSFX('cheer');
                }
            } else if (oldRuns < 200 && striker.runs >= 200) {
                triggerMilestone("DOUBLE CENTURY!", `${strikerDetails.name} scores a legendary DOUBLE CENTURY (200)!`, 'batting', strikerDetails.id);
                if (!isSimulating) {
                    playSFX('hundred');
                    playSFX('cheer');
                }
            }

            // Career Batting Milestones
            const careerRunsBefore = getCareerRuns(strikerDetails);
            const careerRunsAfter = careerRunsBefore + runs;
            [1000, 2000, 5000].forEach(m => {
                if (careerRunsBefore < m && careerRunsAfter >= m) {
                    triggerMilestone("CAREER MILESTONE!", `${strikerDetails.name} completes ${m} career runs.`, 'career', strikerDetails.id);
                }
            });

            // Form Milestones
            const currentFormat = gameData.currentFormat;
            if (striker.runs >= 50 && oldRuns < 50) {
                const recentResults = gameData.matchResults[currentFormat]
                    .filter(r => {
                        const innings = [r.firstInning, r.secondInning, r.thirdInning, r.fourthInning].filter(Boolean);
                        return innings.some(inn => inn.batting.some(b => b.playerId === strikerDetails.id));
                    })
                    .slice(-11);
                
                const pastFifties = recentResults.filter(r => {
                    const innings = [r.firstInning, r.secondInning, r.thirdInning, r.fourthInning].filter(Boolean);
                    return innings.some(inn => {
                        const ps = inn.batting.find(b => b.playerId === strikerDetails.id);
                        return ps && ps.runs >= 50;
                    });
                }).length;
                
                if (pastFifties + 1 >= 3) {
                    triggerMilestone("HOT FORM!", `${strikerDetails.name} records his ${pastFifties + 1}th fifty in 12 games!`, 'batting', strikerDetails.id);
                }
            }

            // Tournament Leader Detection (Runs)
            const currentTourneyRuns = (strikerDetails.stats[currentFormat]?.runs || 0) + striker.runs;
            const otherPlayers = gameData.allPlayers.filter(p => p.id !== strikerDetails.id);
            const maxRunsExisting = Math.max(0, ...otherPlayers.map(p => p.stats[currentFormat]?.runs || 0));
            
            if (currentTourneyRuns > maxRunsExisting && careerRunsBefore + runs > maxRunsExisting) {
                // If they weren't the leader before this run
                const currentTourneyRunsBefore = currentTourneyRuns - runs;
                if (currentTourneyRunsBefore <= maxRunsExisting) {
                    triggerMilestone("TOURNAMENT LEADER!", `${strikerDetails.name} now has the most runs in the tournament!`, 'leader', strikerDetails.id);
                }
            }

            // Bowling Milestones (to be checked after results)
            
            newState.currentPartnership.runs += runs;
            newState.currentPartnership.balls++;

            if (runs === 4) striker.fours++;
            if (runs === 6) striker.sixes++;

            if (isOut) {
                currentInning.wickets++;
                const oldWickets = bowler.wickets;
                bowler.wickets++;
                striker.isOut = true;
                
                const dismissalType: 'caught' | 'caught_keeper' | 'lbw' | 'bowled' | 'stumped' | 'run_out' = determinedDismissalType;

                if (!isSimulating) {
                    if (dismissalType === 'bowled') {
                        playSFX('bowled');
                    } else if (dismissalType === 'caught' || dismissalType === 'caught_keeper') {
                        playSFX('catch');
                    } else {
                        playSFX('wicket');
                    }
                }

                let dismissalStr = '';
                if (dismissalType === 'bowled') dismissalStr = `b ${bowlerDetails.name}`;
                else if (dismissalType === 'lbw') dismissalStr = `lbw b ${bowlerDetails.name}`;
                else if (dismissalType === 'caught_keeper') dismissalStr = `c †${activeKeeperName} b ${bowlerDetails.name}`;
                else if (dismissalType === 'caught') dismissalStr = `c ${activeFielderName} b ${bowlerDetails.name}`;
                else if (dismissalType === 'stumped') dismissalStr = `st †${activeKeeperName} b ${bowlerDetails.name}`;
                else dismissalStr = `run out (${activeFielderName})`;

                striker.dismissalText = dismissalStr;

                const isLBW = dismissalType === 'lbw';
                const isEdge = dismissalType === 'caught_keeper'; // Edges / Caught behind

                if (isLBW || isEdge) {
                    // DRS Opportunity for Batting Team on OUT decision
                    const isFaulty = Math.random() < 0.18; // 18% chance umpire error
                    const drsEvent: DRSReviewEvent = {
                        id: Math.random().toString(),
                        type: isLBW ? 'LBW' : 'CAUGHT',
                        onFieldDecision: 'OUT',
                        reviewingTeamId: battingTeam.id,
                        reviewingTeamName: battingTeam.name,
                        batterId: strikerDetails.id,
                        batterName: strikerDetails.name,
                        bowlerId: bowlerDetails.id,
                        bowlerName: bowlerDetails.name,
                        ballDetails: { runs: 0, over: formatOvers(bowler.ballsBowled), speed: ballSpeed },
                        ultraEdge: {
                            hasEdge: isLBW ? false : !isFaulty,
                            spikeFrame: 5
                        },
                        ballTracking: {
                            pitching: isLBW ? (isFaulty ? 'OUTSIDE_LEG' : 'IN_LINE') : 'IN_LINE',
                            impact: 'IN_LINE',
                            wickets: isLBW ? (isFaulty ? 'MISSING' : 'HITTING') : 'HITTING'
                        },
                        isFaultyUmpireDecision: isFaulty,
                        finalDecision: isFaulty ? 'OVERTURNED' : 'UPHELD',
                        reviewResultText: isFaulty ? 'DECISION OVERTURNED - NOT OUT!' : 'DECISION UPHELD - OUT!',
                        wasReviewRetained: isFaulty
                    };

                    const battingTeamReviews = newState.drsReviews?.[battingTeam.id] ?? 2;
                    const isSimulatingInningOrMatch = newState.autoPlayType === 'inning' || newState.autoPlayType === 'match';
                    if (battingTeamReviews > 0 && !isSimulatingInningOrMatch) {
                        if (battingTeam.id === gameData.userTeamId) {
                            newState.pendingDrsOpportunity = drsEvent;
                            stopAutoPlay();
                        } else {
                            if (isFaulty || Math.random() < 0.22) {
                                newState.activeDrsModal = drsEvent;
                                stopAutoPlay();
                            }
                        }
                    }
                }

                // --- BOWLING MILESTONE DETECTION ---
                if (oldWickets < 3 && bowler.wickets === 3) {
                    triggerMilestone("3-WICKET HAUL!", `${bowlerDetails.name} takes 3 wickets.`, 'bowling', bowlerDetails.id);
                } else if (oldWickets < 5 && bowler.wickets === 5) {
                    triggerMilestone("FIVE-FOR!", `${bowlerDetails.name} takes 5 wickets!`, 'bowling', bowlerDetails.id);
                } else if (oldWickets < 7 && bowler.wickets === 7) {
                    triggerMilestone("7-WICKET HEROIC!", `${bowlerDetails.name} grabs 7 wickets in a magical spell!`, 'bowling', bowlerDetails.id);
                }

                // Career Bowling Milestones
                const careerWicketsBefore = getCareerWickets(bowlerDetails);
                const careerWicketsAfter = careerWicketsBefore + 1;
                [50, 100].forEach(m => {
                    if (careerWicketsBefore < m && careerWicketsAfter >= m) {
                        triggerMilestone("CAREER MILESTONE!", `${bowlerDetails.name} reaches ${m} career wickets.`, 'career', bowlerDetails.id);
                    }
                });

                // Tournament Leader Detection (Wickets)
                const currentTourneyWickets = (bowlerDetails.stats[currentFormat]?.wickets || 0) + bowler.wickets;
                const otherBowlers = gameData.allPlayers.filter(p => p.id !== bowlerDetails.id);
                const maxWicketsExisting = Math.max(0, ...otherBowlers.map(p => p.stats[currentFormat]?.wickets || 0));

                if (currentTourneyWickets > maxWicketsExisting) {
                    const currentTourneyWicketsBefore = currentTourneyWickets - 1;
                    if (currentTourneyWicketsBefore <= maxWicketsExisting) {
                        triggerMilestone("TOP WICKET TAKER!", `${bowlerDetails.name} leads the wicket charts!`, 'leader', bowlerDetails.id);
                    }
                }
                
                newState.fallOfWickets.push({
                    score: currentInning.score,
                    wicket: currentInning.wickets,
                    over: formatOvers(bowler.ballsBowled + (parseInt(currentInning.overs.split('.')[0]) * 6)),
                    player: strikerDetails.name
                });

                if (currentInning.wickets < 10) {
                     const isUserBattingNow = battingTeam.id === gameData.userTeamId;
                     
                     // Tactical advice check for dugout
                     const unbatters = currentInning.batting.filter(b => !b.isOut && b.playerId !== currentBatters.strikerId && b.playerId !== currentBatters.nonStrikerId);
                     if (unbatters.length > 1) {
                         const nextStandard = unbatters[0];
                         const nextStandardPlayer = getPlayerById(nextStandard.playerId, allPlayers);
                         
                         const sortedBySkill = [...unbatters].sort((a,b) => {
                             const pa = getPlayerById(a.playerId, allPlayers);
                             const pb = getPlayerById(b.playerId, allPlayers);
                             return pb.battingSkill - pa.battingSkill;
                         });
                         const bestSkillPlayer = getPlayerById(sortedBySkill[0].playerId, allPlayers);
                         
                         if (bestSkillPlayer.id !== nextStandardPlayer.id && Math.random() < 0.65) {
                             const totalOversMax = newState.reducedOvers || (gameData.currentFormat === Format.T10 ? 10 : (gameData.currentFormat.includes('T20') ? 20 : 50));
                             const totalBallsPlayed = currentInning.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
                             const remainingBalls = Math.max(1, totalOversMax * 6 - totalBallsPlayed);
                             const remainingRuns = target ? Math.max(0, target - currentInning.score) : undefined;
                             const reqRate = remainingRuns ? Number(((remainingRuns / remainingBalls) * 6).toFixed(2)) : undefined;

                             const tacticalCtx: CommentaryContext = {
                                 team: battingTeam.name,
                                 rate: reqRate || '8.5',
                                 wickets_down: currentInning.wickets,
                                 suggestedBatter: bestSkillPlayer.name,
                                 otherBatter: nextStandardPlayer.name
                             };

                             const adviceLine = (currentInning.wickets >= 4 && (!reqRate || reqRate < 7))
                                 ? getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.tactical_advice.stabilize, tacticalCtx)
                                 : getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.tactical_advice.accelerate, tacticalCtx);

                             newState.commentary.unshift(adviceLine);
                             if (!isSimulating) {
                                 speakCommentary(adviceLine);
                             }
                         }
                     }

                     if (isUserBattingNow && !isSimulating) {
                         newState.waitingFor = 'batter'; 
                         stopAutoPlay();
                     } else {
                         // Auto Select Batter
                         const nextBatter = currentInning.batting.find(b => !b.isOut && b.playerId !== currentBatters.strikerId && b.playerId !== currentBatters.nonStrikerId);
                         if (nextBatter) {
                             newState.currentBatters.strikerId = nextBatter.playerId;
                             newState.commentary.unshift(`${nextBatter.playerName} comes to the crease.`);
                         }
                     }
                }
            } else {
                if (runs % 2 !== 0) {
                    const temp = currentBatters.strikerId;
                    currentBatters.strikerId = currentBatters.nonStrikerId;
                    currentBatters.nonStrikerId = temp;
                }

                // DRS Opportunity for Bowling Team on NOT OUT dot ball appeal (~12% chance)
                if (runs === 0 && Math.random() < 0.12) {
                    const isLBW = Math.random() < 0.6;
                    const isFaulty = Math.random() < 0.12; // 12% chance umpire missed a real wicket
                    const drsEvent: DRSReviewEvent = {
                        id: Math.random().toString(),
                        type: isLBW ? 'LBW' : 'EDGE',
                        onFieldDecision: 'NOT_OUT',
                        reviewingTeamId: bowlingTeam.id,
                        reviewingTeamName: bowlingTeam.name,
                        batterId: strikerDetails.id,
                        batterName: strikerDetails.name,
                        bowlerId: bowlerDetails.id,
                        bowlerName: bowlerDetails.name,
                        ballDetails: { runs: 0, over: formatOvers(bowler.ballsBowled), speed: ballSpeed },
                        ultraEdge: {
                            hasEdge: isLBW ? false : isFaulty,
                            spikeFrame: 5
                        },
                        ballTracking: {
                            pitching: 'IN_LINE',
                            impact: 'IN_LINE',
                            wickets: isLBW ? (isFaulty ? 'HITTING' : 'MISSING') : 'MISSING'
                        },
                        isFaultyUmpireDecision: isFaulty,
                        finalDecision: isFaulty ? 'OVERTURNED' : 'UPHELD',
                        reviewResultText: isFaulty ? 'DECISION OVERTURNED - OUT!' : 'DECISION UPHELD - NOT OUT!',
                        wasReviewRetained: isFaulty
                    };

                    const bowlingTeamReviews = newState.drsReviews?.[bowlingTeam.id] ?? 2;
                    const isSimulatingInningOrMatch = newState.autoPlayType === 'inning' || newState.autoPlayType === 'match';
                    if (bowlingTeamReviews > 0 && !isSimulatingInningOrMatch) {
                        if (bowlingTeam.id === gameData.userTeamId) {
                            newState.pendingDrsOpportunity = drsEvent;
                            commentary = `⚡ HUGE APPEAL for ${isLBW ? 'LBW' : 'Caught Behind'}! Umpire says NOT OUT. (DRS Review Available)`;
                            stopAutoPlay();
                        } else {
                            if (isFaulty || Math.random() < 0.15) {
                                newState.activeDrsModal = drsEvent;
                                stopAutoPlay();
                            }
                        }
                    }
                }
            }

            if (!isOut && !isSimulating) {
                if (runs === 6) {
                    playSFX('six');
                    playSFX('cheer');
                } else if (runs === 4) {
                    playSFX('four');
                } else {
                    playSFX('stroke');
                }
            }

            newState.ballByBallId = Math.random().toString();
            newState.lastBallSpeed = ballSpeed;

            newState.recentBalls = [ballLabel, ...newState.recentBalls].slice(0, 12);
            const duelKey = `${currentInningIndex}:${strikerDetails.id}:${bowlerDetails.id}`;
            if (lastDuelCalloutRef.current !== duelKey) {
                const duelStats = computeDuelMatchupStats(
                    strikerDetails,
                    bowlerDetails,
                    newState.bowlingTeam?.id,
                    newState.bowlingTeam?.name,
                    newState.battingTeam?.name,
                    currentInningIndex === 1,
                    gameData.currentFormat,
                    gameData,
                    striker.runs,
                    striker.balls
                );
                if (duelStats.isStarShowdown || duelStats.isDerby || duelStats.h2h.balls > 0) {
                    lastDuelCalloutRef.current = duelKey;
                    newState.commentary = [commentary, duelStats.commentaryLine, ...newState.commentary].slice(0, 50);
                } else {
                    newState.commentary = [commentary, ...newState.commentary].slice(0, 50);
                }
            } else {
                newState.commentary = [commentary, ...newState.commentary].slice(0, 50);
            }
            newState.lastBallCommentary = commentary;
            if (!isSimulating) {
                speakCommentary(commentary);
            }

            const formatMaxAllowedOvers = newState.reducedOvers || getMaxOversForFormat(gameData.currentFormat);
            const formatMaxAllowedBalls = formatMaxAllowedOvers * 6;
            const totalBalls = innings[currentInningIndex].bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
            currentInning.overs = formatOvers(Math.min(totalBalls, formatMaxAllowedBalls));
            bowler.overs = formatOvers(bowler.ballsBowled);

            // Record detailed delivery for wagon wheel and over breakdown
            if (!currentInning.deliveries) currentInning.deliveries = [];
            if (!currentInning.oversHistory) currentInning.oversHistory = [];

            const isLeftHanded = strikerDetails.battingHand === 'L';
            const shotData = generateRealisticShotData(runs, isOut, isLeftHanded, tacticalInput ? {
                shotAngle: tacticalInput.shotAngle,
                shotZone: tacticalInput.shotZone,
                shotType: tacticalInput.shotType,
                isLofted: tacticalInput.isLofted
            } : undefined);

            const ballNumInOver = ((totalBalls - 1) % 6) + 1;
            const overNumCurrent = Math.floor((totalBalls - 1) / 6) + 1;

            const deliveryRecord: MatchDelivery = {
                ballNumber: ballNumInOver,
                overNumber: overNumCurrent,
                overFormatted: `${Math.floor((totalBalls - 1) / 6)}.${ballNumInOver}`,
                runs,
                isWicket: isOut,
                dismissalText: isOut ? striker.dismissalText : undefined,
                strikerId: strikerDetails.id,
                strikerName: strikerDetails.name,
                bowlerId: bowlerDetails.id,
                bowlerName: bowlerDetails.name,
                label: ballLabel,
                shotAngle: shotData.angle,
                shotDistance: shotData.distance,
                shotZone: shotData.zone,
                isBoundary: shotData.isBoundary,
                isSix: shotData.isSix,
                commentary,
                speed: ballSpeed
            };
            currentInning.deliveries.push(deliveryRecord);

            let overSummary = currentInning.oversHistory.find(o => o.overNumber === overNumCurrent);
            if (!overSummary) {
                overSummary = {
                    overNumber: overNumCurrent,
                    bowlerId: bowlerDetails.id,
                    bowlerName: bowlerDetails.name,
                    balls: [],
                    runs: 0,
                    wickets: 0,
                    scoreAtEnd: currentInning.score,
                    wicketsAtEnd: currentInning.wickets,
                    runRateSoFar: totalBalls > 0 ? Number(((currentInning.score / totalBalls) * 6).toFixed(2)) : 0
                };
                currentInning.oversHistory.push(overSummary);
            }
            overSummary.balls.push(deliveryRecord);
            overSummary.runs += runs;
            if (isOut) overSummary.wickets += 1;
            overSummary.scoreAtEnd = currentInning.score;
            overSummary.wicketsAtEnd = currentInning.wickets;
            overSummary.runRateSoFar = totalBalls > 0 ? Number(((currentInning.score / totalBalls) * 6).toFixed(2)) : 0;

            const isT10Match = isTheSixtyFormat(gameData.currentFormat);
            const isT20Match = isT20Format(gameData.currentFormat);
            const isOdiMatch = isOneDayFormat(gameData.currentFormat);
            const maxOvers = newState.reducedOvers || getMaxOversForFormat(gameData.currentFormat);
            const maxBalls = maxOvers * 6;
            const overLimit = getOverLimitForFormat(gameData.currentFormat);

            // End of Over Logic
            if (totalBalls % 6 === 0 && totalBalls < maxBalls) { 
                if (!isOut) {
                    const temp = currentBatters.strikerId;
                    currentBatters.strikerId = currentBatters.nonStrikerId;
                    currentBatters.nonStrikerId = temp;
                }
                
                newState.commentary.unshift(`End of over ${totalBalls/6}. ${battingTeam.name} are ${currentInning.score}/${currentInning.wickets}.`);
                
                if (currentInning.wickets < 10) {
                     const isUserBowlingNow = bowlingTeam.id === gameData.userTeamId;
                     if (isUserBowlingNow && !isSimulating) {
                         newState.waitingFor = 'bowler';
                         stopAutoPlay(); 
                     } else {
                         // Auto Select Bowler with realistic rotation across the bowling unit
                         const nextBowler = selectRealisticNextBowler(
                             currentInning.bowling,
                             currentBowlerId,
                             gameData.currentFormat,
                             currentInning.wickets,
                             totalBalls
                         );

                         if (nextBowler) {
                            newState.currentBowlerId = nextBowler.playerId;
                            newState.commentary.unshift(`${nextBowler.playerName} will bowl the next over.`);
                         }
                     }
                }
            } else if (totalBalls % 6 === 0 && isOut && currentInning.wickets < 10) {
                // Double Event: Wicket on Last Ball
                const isUserBowlingNow = bowlingTeam.id === gameData.userTeamId;
                if (isUserBowlingNow && !isSimulating) {
                     if (!newState.waitingFor) {
                         newState.waitingFor = 'bowler';
                         stopAutoPlay();
                     }
                } else {
                     // Auto Select Bowler
                     const nextBowler = selectRealisticNextBowler(
                         currentInning.bowling,
                         currentBowlerId,
                         gameData.currentFormat,
                         currentInning.wickets,
                         totalBalls
                     );
                     if (nextBowler) newState.currentBowlerId = nextBowler.playerId;
                }
            }

            let matchEnded = false;
            let resultText = "";
            let actualWinnerId = "";
            let actualLoserId = "";

            if (currentInning.wickets >= 10 || totalBalls >= maxBalls || (target !== null && currentInning.score > target)) {
                newState.waitingFor = null;
                if (newState.autoPlayType !== 'match') stopAutoPlay();
                
                if (currentInningIndex === 0) {
                    const fmtOvers = getMaxOversForDlsFormat(gameData.currentFormat);
                    const inn1Max = newState.dlsState?.firstInningMaxOvers || maxOvers;
                    const inn2Max = newState.dlsState?.secondInningMaxOvers || maxOvers;
                    let chasePar = currentInning.score;
                    if (newState.reducedOvers || newState.dlsState) {
                        const r1 = getInningsResourceUsed(fmtOvers, inn1Max, parseOversToDecimal(currentInning.overs || inn1Max), currentInning.wickets || 0, inn1Max < fmtOvers ? inn1Max : null);
                        const r2 = getDlsResourceRemaining(fmtOvers, inn2Max, 0);
                        const dls = calculateDlsRevisedTarget({ formatOvers: fmtOvers, firstInningsScore: currentInning.score, firstInningsResourcePct: r1, secondInningsResourcePct: r2 });
                        chasePar = dls.parScore;
                        newState.dlsState = {
                            formatOvers: fmtOvers,
                            firstInningMaxOvers: inn1Max,
                            secondInningMaxOvers: inn2Max,
                            firstInningResourcePct: dls.resource1Pct,
                            secondInningResourcePct: dls.resource2Pct,
                            firstInningInterrupted: inn1Max < fmtOvers,
                            secondInningInterrupted: inn2Max < fmtOvers,
                            revisedTarget: dls.target,
                            parScore: dls.parScore,
                            note: dls.note,
                        };
                    }
                    newState.currentInningIndex = 1;
                    newState.target = chasePar;
                    newState.status = 'inprogress';
                    newState.battingTeam = bowlingTeam;
                    newState.bowlingTeam = battingTeam;
                    
                    const inn2Batters = innings[1].batting.slice(0, 2);
                    const inn2Bowler = selectRealisticNextBowler(innings[1].bowling, '', gameData.currentFormat, 0, 0);
                    
                    newState.currentBatters = { strikerId: inn2Batters[0]?.playerId || '', nonStrikerId: inn2Batters[1]?.playerId || '' };
                    newState.currentBowlerId = inn2Bowler?.playerId || innings[1].bowling[0]?.playerId || '';
                    
                    newState.recentBalls = [];
                    newState.currentPartnership = { runs: 0, balls: 0 };
                    
                    const score = currentInning.score;
                    const targetScore = chasePar + 1;
                    const reqRate = Number((targetScore / inn2Max).toFixed(2));

                    const midCtx: CommentaryContext = {
                        battingTeam: battingTeam.name,
                        bowlingTeam: bowlingTeam.name,
                        score: score,
                        wickets: currentInning.wickets,
                        target: targetScore,
                        overs: maxOvers,
                        rate: reqRate
                    };

                    let midLine = "";
                    const highBenchmark = gameData.currentFormat === Format.ODI ? 6.2 : (gameData.currentFormat === Format.T10 ? 11.0 : 8.8);
                    const lowBenchmark = gameData.currentFormat === Format.ODI ? 4.2 : (gameData.currentFormat === Format.T10 ? 7.5 : 6.2);

                    if (reqRate >= highBenchmark) {
                        midLine = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.mid_innings.high_target, midCtx);
                    } else if (reqRate <= lowBenchmark) {
                        midLine = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.mid_innings.low_target, midCtx);
                    } else {
                        midLine = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.mid_innings.moderate_target, midCtx);
                    }

                    newState.commentary.unshift(midLine);
                    
                    if (!isSimulating) {
                        if (bowlingTeam.id === gameData.userTeamId) {
                            newState.waitingFor = 'openers';
                        } else if (battingTeam.id === gameData.userTeamId) {
                            newState.waitingFor = 'bowler';
                        } else {
                            newState.waitingFor = null;
                        }
                    } else {
                        newState.waitingFor = null;
                    }
                }
 else {
                    newState.status = 'completed';
                    matchEnded = true;
                    if (currentInning.score > target!) {
                        resultText = `${battingTeam.name} won by ${10 - currentInning.wickets} wickets`;
                        actualWinnerId = battingTeam.id;
                        actualLoserId = bowlingTeam.id;
                    } else if (currentInning.score === target!) {
                        // Match Tied! Run modern Super Over shootout
                        const playerForms: Record<string, number> = {};
                        allPlayers.forEach(p => playerForms[p.id] = 0.9 + (Math.random() * 0.2));
                        
                        const format = gameData.currentFormat;
                        
                        const simulateSuperOverInningLive = (
                            battingT: Team,
                            bowlingT: Team,
                            targetVal: number | null
                        ) => {
                            let sScore = 0, sWkts = 0, sBalls = 0;
                            const topBatters = (battingT.squad || []).slice(0, 3).map(p => allPlayers.find(ap => ap.id === p.id)!).filter(Boolean);
                            const bestBowler = [...(bowlingT.squad || [])]
                                .map(p => allPlayers.find(ap => ap.id === p.id)!)
                                .filter(Boolean)
                                .filter(p => p.role !== PlayerRole.WICKET_KEEPER)
                                .sort((a, b) => b.secondarySkill - a.secondarySkill)[0] || allPlayers.find(ap => ap.id === bowlingT.squad[0].id);

                            let sStrikerIdx = 0;
                            let sNonStrikerIdx = 1;

                            while (sBalls < 6 && sWkts < 2) {
                                if (targetVal && sScore >= targetVal) break;

                                const activeStriker = topBatters[sStrikerIdx] || topBatters[0];
                                if (!activeStriker) break;
                                const activeStrikerForm = playerForms[activeStriker.id] || 1.0;
                                const activeBowlerForm = bestBowler ? (playerForms[bestBowler.id] || 1.0) : 1.0;

                                const aggFactor = 1.45;
                                const bSkill = activeStriker.battingSkill || 50;
                                const bTier = getBatterTier(bSkill * activeStrikerForm);
                                const bStyle = activeStriker.style || 'N';
                                const bProfile = getBatterProfile(format, bTier, bStyle);

                                const bowlSkill = bestBowler ? (bestBowler.secondarySkill || 50) : 50;
                                let wProbability = 0.16 + (bowlSkill * activeBowlerForm - bSkill * activeStrikerForm) / 400;
                                wProbability = Math.max(0.05, Math.min(0.40, wProbability));

                                sBalls++;

                                if (Math.random() < wProbability) {
                                    sWkts++;
                                    sStrikerIdx = Math.max(sStrikerIdx, sNonStrikerIdx) + 1;
                                } else {
                                    const rRand = Math.random();
                                    let rScored = 0;
                                    if (rRand < 0.28) rScored = 0;
                                    else if (rRand < 0.52) rScored = 1;
                                    else if (rRand < 0.65) rScored = 2;
                                    else if (rRand < 0.86) rScored = 4;
                                    else rScored = 6;

                                    sScore += rScored;

                                    if (rScored % 2 !== 0) {
                                        const tmp = sStrikerIdx;
                                        sStrikerIdx = sNonStrikerIdx;
                                        sNonStrikerIdx = tmp;
                                    }
                                }
                            }
                            return { score: sScore, wickets: sWkts };
                        };

                        // bowlingTeam was batting first in the main match, so they bat first in the Super Over
                        const superA = simulateSuperOverInningLive(bowlingTeam, battingTeam, null);
                        // battingTeam bats second in Super Over with target superA.score + 1
                        const superB = simulateSuperOverInningLive(battingTeam, bowlingTeam, superA.score + 1);

                        if (superB.score > superA.score) {
                            actualWinnerId = battingTeam.id;
                            actualLoserId = bowlingTeam.id;
                            resultText = `Match Tied. ${battingTeam.name} won via Super Over (${battingTeam.name}: ${superB.score}/${superB.wickets} vs ${bowlingTeam.name}: ${superA.score}/${superA.wickets})`;
                        } else if (superA.score > superB.score) {
                            actualWinnerId = bowlingTeam.id;
                            actualLoserId = battingTeam.id;
                            resultText = `Match Tied. ${bowlingTeam.name} won via Super Over (${bowlingTeam.name}: ${superA.score}/${superA.wickets} vs ${battingTeam.name}: ${superB.score}/${superB.wickets})`;
                        } else {
                            const drawRand = Math.random();
                            if (drawRand > 0.5) {
                                actualWinnerId = bowlingTeam.id;
                                actualLoserId = battingTeam.id;
                                resultText = `Match Tied. ${bowlingTeam.name} won via Double Super Over (Sudden Death)`;
                            } else {
                                actualWinnerId = battingTeam.id;
                                actualLoserId = bowlingTeam.id;
                                resultText = `Match Tied. ${battingTeam.name} won via Double Super Over (Sudden Death)`;
                            }
                        }
                    } else {
                        resultText = `${bowlingTeam.name} won by ${target! - currentInning.score} runs`;
                        actualWinnerId = bowlingTeam.id;
                        actualLoserId = battingTeam.id;
                    }
                }
            }

            if (matchEnded) {
                stopAutoPlay(); // Ensure stopped
                
                // Identify Match Winner Performance
                const winId = actualWinnerId || bowlingTeam?.id;
                const winningTeamInningAsBatter = innings.find(inn => inn?.teamId === winId);
                const winningTeamInningAsBowler = innings.find(inn => inn && inn.teamId !== winId);
                
                const winnerBatters = winningTeamInningAsBatter?.batting || [];
                const winnerBowlers = winningTeamInningAsBowler?.bowling || [];
                
                const bestBatter = winnerBatters.length > 0 ? [...winnerBatters].sort((a,b) => (b?.runs ?? 0) - (a?.runs ?? 0))[0] : null;
                const bestBowler = winnerBowlers.length > 0 ? [...winnerBowlers].sort((a,b) => (b?.wickets ?? 0) - (a?.wickets ?? 0))[0] : null;
                
                if (bestBatter && (bestBatter.runs ?? 0) >= 40) {
                   triggerMilestone("MATCH WINNING PERFORMANCE!", `${bestBatter.playerName} guides his team to victory with ${bestBatter.runs} runs!`, 'match_winner', bestBatter.playerId);
                } else if (bestBowler && (bestBowler.wickets ?? 0) >= 3) {
                   triggerMilestone("MATCH WINNING SPELL!", `${bestBowler.playerName} takes ${bestBowler.wickets} wickets to clinch the win!`, 'match_winner', bestBowler.playerId);
                }

                const result: MatchResult = {
                    matchNumber: match.matchNumber,
                    summary: resultText,
                    firstInning: innings[0],
                    secondInning: innings[1],
                    winnerId: actualWinnerId,
                    loserId: actualLoserId,
                    manOfTheMatch: { playerId: '', playerName: 'TBD', teamId: '', summary: '' },
                    tossWinnerId: newState.tossWinnerId || undefined,
                    tossDecision: newState.tossDecision || undefined,
                    gameplayMoments: newState.gameplayMoments || []
                };
                result.manOfTheMatch = getPlayerOfTheMatch(result);

                // End of Match Commentary Generation
                let allBatting: { name: string; runs: number; balls: number }[] = [];
                let allBowling: { name: string; wickets: number; runsConceded: number }[] = [];

                [innings[0], innings[1]].forEach(inn => {
                    if (inn) {
                        inn.batting.forEach(b => { if (b.balls > 0) allBatting.push({ name: b.playerName, runs: b.runs, balls: b.balls }); });
                        inn.bowling.forEach(bw => { if (bw.ballsBowled > 0) allBowling.push({ name: bw.playerName, wickets: bw.wickets, runsConceded: bw.runsConceded }); });
                    }
                });

                allBatting.sort((a,b) => b.runs - a.runs);
                allBowling.sort((a,b) => b.wickets !== a.wickets ? b.wickets - a.wickets : a.runsConceded - b.runsConceded);

                const topBatter = allBatting[0] || { name: 'N/A', runs: 0, balls: 0 };
                const topBowler = allBowling[0] || { name: 'N/A', wickets: 0, runsConceded: 0 };

                const potmName = result.manOfTheMatch?.playerName || topBatter.name;

                const endCtx: CommentaryContext = {
                    resultText: resultText,
                    potmName: potmName,
                    topBatterName: topBatter.name,
                    topBatterRuns: topBatter.runs,
                    topBatterBalls: topBatter.balls,
                    topBowlerName: topBowler.name,
                    topBowlerWickets: topBowler.wickets,
                    topBowlerRuns: topBowler.runsConceded
                };

                const endSummary = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.end_of_match.summary, endCtx);
                const scorecardBreakdown = getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.end_of_match.scorecard_breakdown, endCtx);

                newState.commentary.unshift(scorecardBreakdown);
                newState.commentary.unshift(endSummary);
                if (!isSimulating) {
                    speakCommentary(endSummary);
                }
                
                setTimeout(() => onMatchComplete(result), 1500);
            }

            return newState;
    }, [allPlayers, gameData, groundPitch, onMatchComplete]);

    const playBall = useCallback((tacticalInput?: LiveTacticalInput) => {
        setState(prevState => {
            if (!prevState || prevState.status === 'completed') {
                stopAutoPlay(true);
                return prevState;
            }
            return simulateBallInternal(prevState, tacticalInput, false);
        });
    }, [simulateBallInternal]);

    // Fast synchronous over simulation: completes the remaining balls of the over immediately
    const playOver = useCallback(() => {
        stopAutoPlay(true);
        setState(prev => {
            if (!prev || prev.status === 'completed') return prev;
            let curr = JSON.parse(JSON.stringify(prev)) as LiveMatchState;
            const currentInning = curr.innings[curr.currentInningIndex];
            const ballsBowledTotal = currentInning.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
            const ballsRemainingInOver = 6 - (ballsBowledTotal % 6);
            const ballsToSim = ballsRemainingInOver === 0 ? 6 : ballsRemainingInOver;

            for (let i = 0; i < ballsToSim; i++) {
                if (curr.status === 'completed') break;
                curr = simulateBallInternal(curr, undefined, true);
                if (curr.waitingFor && curr.status !== 'completed') break;
            }
            return { ...curr };
        });
    }, [simulateBallInternal]);

    const autoSimulate = useCallback(() => {
        if (autoPlayRef.current) return;
        lastAutoPlayTypeRef.current = 'regular';
        setState(prev => prev ? { ...prev, autoPlayType: 'regular' } : null);
        autoPlayRef.current = setInterval(() => {
            playBall();
        }, 50);
    }, [playBall]);
    
    // Instant high-speed inning simulation in a single synchronous batch (~15ms)
    const simulateInning = useCallback(() => {
        stopAutoPlay(true);
        setState(prev => {
            if (!prev || prev.status === 'completed') return prev;
            const innIdx = prev.currentInningIndex;
            let curr = JSON.parse(JSON.stringify(prev)) as LiveMatchState;
            curr.autoPlayType = 'inning';
            const maxAllowed = getMaxOversForFormat(gameData.currentFormat) * 6 + 60;
            let count = 0;
            while (curr.status !== 'completed' && curr.currentInningIndex === innIdx && count < maxAllowed) {
                count++;
                curr = simulateBallInternal(curr, undefined, true);
                if (curr.waitingFor && curr.status !== 'completed' && curr.currentInningIndex === innIdx) {
                    if (curr.waitingFor === 'bowler') {
                        const curInn = curr.innings[curr.currentInningIndex];
                        const tBalls = curInn.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
                        const nextB = selectRealisticNextBowler(curInn.bowling, curr.currentBowlerId, gameData.currentFormat, curInn.wickets, tBalls);
                        if (nextB) curr.currentBowlerId = nextB.playerId;
                    } else if (curr.waitingFor === 'batter') {
                        const curInn = curr.innings[curr.currentInningIndex];
                        const nextBat = curInn.batting.find(b => !b.isOut && b.playerId !== curr.currentBatters.strikerId && b.playerId !== curr.currentBatters.nonStrikerId);
                        if (nextBat) curr.currentBatters.strikerId = nextBat.playerId;
                    } else if (curr.waitingFor === 'openers') {
                        const curInn = curr.innings[curr.currentInningIndex];
                        const avail = curInn.batting.filter(b => !b.isOut);
                        if (avail.length >= 2) {
                            curr.currentBatters = { strikerId: avail[0].playerId, nonStrikerId: avail[1].playerId };
                        }
                    }
                    curr = { ...curr, waitingFor: null };
                }
            }
            return { ...curr, autoPlayType: null };
        });
    }, [simulateBallInternal, selectRealisticNextBowler, gameData.currentFormat]);

    // Instant high-speed match simulation in a single synchronous batch (~30ms)
    const simulateMatch = useCallback(() => {
        stopAutoPlay(true);
        setState(prev => {
            if (!prev || prev.status === 'completed') return prev;
            let curr = JSON.parse(JSON.stringify(prev)) as LiveMatchState;
            curr.autoPlayType = 'match';
            const maxAllowed = getMaxOversForFormat(gameData.currentFormat) * 12 + 120;
            let count = 0;
            while (curr.status !== 'completed' && count < maxAllowed) {
                count++;
                curr = simulateBallInternal(curr, undefined, true);
                if (curr.waitingFor && curr.status !== 'completed') {
                    if (curr.waitingFor === 'bowler') {
                        const curInn = curr.innings[curr.currentInningIndex];
                        const tBalls = curInn.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
                        const nextB = selectRealisticNextBowler(curInn.bowling, curr.currentBowlerId, gameData.currentFormat, curInn.wickets, tBalls);
                        if (nextB) curr.currentBowlerId = nextB.playerId;
                    } else if (curr.waitingFor === 'batter') {
                        const curInn = curr.innings[curr.currentInningIndex];
                        const nextBat = curInn.batting.find(b => !b.isOut && b.playerId !== curr.currentBatters.strikerId && b.playerId !== curr.currentBatters.nonStrikerId);
                        if (nextBat) curr.currentBatters.strikerId = nextBat.playerId;
                    } else if (curr.waitingFor === 'openers') {
                        const curInn = curr.innings[curr.currentInningIndex];
                        const avail = curInn.batting.filter(b => !b.isOut);
                        if (avail.length >= 2) {
                            curr.currentBatters = { strikerId: avail[0].playerId, nonStrikerId: avail[1].playerId };
                        }
                    }
                    curr = { ...curr, waitingFor: null };
                }
            }
            return { ...curr, autoPlayType: null };
        });
    }, [simulateBallInternal, selectRealisticNextBowler, gameData.currentFormat]);
    
    useEffect(() => {
        return () => {
            if (autoPlayRef.current) clearInterval(autoPlayRef.current);
        };
    }, []);

    const setBattingStrategy = (s: Strategy) => setState(prev => prev ? { ...prev, strategies: { ...prev.strategies, batting: s } } : null);
    const setBowlingStrategy = (s: Strategy) => setState(prev => prev ? { ...prev, strategies: { ...prev.strategies, bowling: s } } : null);
    const toggleExploitWeakness = (val: boolean) => setState(prev => prev ? { ...prev, isExploitingWeakness: val } : null);

    const selectOpeners = (strikerId: string, nonStrikerId: string) => {
        setState(prev => {
            if (!prev) return null;
            
            return {
                ...prev,
                currentBatters: { strikerId, nonStrikerId },
                currentPartnership: { runs: 0, balls: 0 },
                waitingFor: null,
            };
        });
    };

    const selectNextBatter = (batterId: string) => {
        setState(prev => {
            if (!prev) return null;
            const currentInning = prev.innings[prev.currentInningIndex];
            const strikerOut = currentInning.batting.find(b => b.playerId === prev.currentBatters.strikerId)?.isOut;
            
            const newBatters = { ...prev.currentBatters };
            if (strikerOut) newBatters.strikerId = batterId;
            else newBatters.nonStrikerId = batterId;

            const totalBalls = currentInning.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
            let nextWaitingFor: LiveMatchState['waitingFor'] = null;
            let nextBowlerId = prev.currentBowlerId;
            
            if (totalBalls % 6 === 0 && totalBalls > 0) {
                 if (prev.bowlingTeam.id === gameData.userTeamId && prev.autoPlayType !== 'inning' && prev.autoPlayType !== 'match') {
                      nextWaitingFor = 'bowler';
                 } else {
                      const nextBowler = selectRealisticNextBowler(
                          currentInning.bowling,
                          prev.currentBowlerId,
                          gameData.currentFormat,
                          currentInning.wickets,
                          totalBalls
                      );
                      if (nextBowler) nextBowlerId = nextBowler.playerId;
                 }
            }

            return {
                ...prev,
                currentBatters: newBatters, 
                currentBowlerId: nextBowlerId,
                currentPartnership: { runs: 0, balls: 0 },
                waitingFor: nextWaitingFor,
                commentary: [`${getPlayerById(batterId, allPlayers).name} is the new batter.`, ...prev.commentary]
            };
        });
    };

    const selectNextBowler = (bowlerId: string) => {
        setState(prev => {
            if (!prev) return null;
            return {
                ...prev,
                currentBowlerId: bowlerId,
                waitingFor: null,
                commentary: [`${getPlayerById(bowlerId, allPlayers).name} comes into the attack.`, ...prev.commentary]
            };
        });
    };

    const requestDrsReview = (event?: DRSReviewEvent) => {
        stopAutoPlay();
        setState(prev => {
            if (!prev) return null;
            const evt = event || prev.pendingDrsOpportunity;
            if (!evt) return prev;
            return {
                ...prev,
                activeDrsModal: evt,
                pendingDrsOpportunity: null
            };
        });
    };

    const dismissDrsOpportunity = () => {
        setState(prev => prev ? { ...prev, pendingDrsOpportunity: null } : null);
    };

    const resolveDrsReview = (evt: DRSReviewEvent) => {
        setState(prev => {
            if (!prev) return null;
            const currentInning = { ...prev.innings[prev.currentInningIndex] };
            currentInning.batting = currentInning.batting.map(b => ({ ...b }));
            currentInning.bowling = currentInning.bowling.map(b => ({ ...b }));
            const drsReviews = { ...(prev.drsReviews || { [prev.battingTeam.id]: 2, [prev.bowlingTeam.id]: 2 }) };

            const reviewingTeamId = evt.reviewingTeamId;
            const wasSuccessful = evt.finalDecision === 'OVERTURNED';

            if (!wasSuccessful && evt.finalDecision !== 'UMPIRES_CALL') {
                drsReviews[reviewingTeamId] = Math.max(0, (drsReviews[reviewingTeamId] ?? 2) - 1);
            }

            let newWaitingFor = prev.waitingFor;
            let commentaryMsg = '';

            if (evt.onFieldDecision === 'OUT') {
                const striker = currentInning.batting.find(b => b.playerId === evt.batterId);
                const bowler = currentInning.bowling.find(b => b.playerId === evt.bowlerId);

                if (wasSuccessful) {
                    if (striker) {
                        striker.isOut = false;
                        striker.dismissalText = 'not out';
                    }
                    if (bowler && bowler.wickets > 0) {
                        bowler.wickets--;
                    }
                    if (currentInning.wickets > 0) {
                        currentInning.wickets--;
                    }
                    const newFOW = prev.fallOfWickets.filter(f => f.player !== evt.batterName);
                    
                    // FIX BATTER ROTATION BUG: Ensure original batter is restored onto crease
                    const newBatters = { ...prev.currentBatters };
                    if (newBatters.strikerId !== evt.batterId && newBatters.nonStrikerId !== evt.batterId) {
                        newBatters.strikerId = evt.batterId;
                    }

                    commentaryMsg = `📺 DRS OVERTURNED! Decision overturned to NOT OUT for ${evt.batterName}. Review retained! (${drsReviews[reviewingTeamId]} left)`;
                    
                    return {
                        ...prev,
                        currentBatters: newBatters,
                        innings: prev.innings.map((inn, idx) => idx === prev.currentInningIndex ? currentInning : inn),
                        drsReviews,
                        activeDrsModal: null,
                        pendingDrsOpportunity: null,
                        fallOfWickets: newFOW,
                        waitingFor: null,
                        commentary: [commentaryMsg, ...prev.commentary]
                    };
                } else {
                    commentaryMsg = `📺 DRS UPHELD! Decision stands. OUT for ${evt.batterName}! Review lost (${drsReviews[reviewingTeamId]} left).`;
                    return {
                        ...prev,
                        drsReviews,
                        activeDrsModal: null,
                        pendingDrsOpportunity: null,
                        commentary: [commentaryMsg, ...prev.commentary]
                    };
                }
            } else {
                const striker = currentInning.batting.find(b => b.playerId === evt.batterId);
                const bowler = currentInning.bowling.find(b => b.playerId === evt.bowlerId);

                if (wasSuccessful) {
                    if (striker) {
                        striker.isOut = true;
                        striker.dismissalText = `${evt.type === 'LBW' ? 'lbw' : 'c keeper'} b ${evt.bowlerName}`;
                    }
                    if (bowler) {
                        bowler.wickets++;
                    }
                    currentInning.wickets++;
                    const newFOW = [
                        ...prev.fallOfWickets,
                        { score: currentInning.score, wicket: currentInning.wickets, over: currentInning.overs, player: evt.batterName }
                    ];

                    if (currentInning.wickets < 10) {
                        if (prev.battingTeam.id === gameData.userTeamId) {
                            newWaitingFor = 'batter';
                        } else {
                            const nextBatter = currentInning.batting.find(b => !b.isOut && b.playerId !== prev.currentBatters.strikerId && b.playerId !== prev.currentBatters.nonStrikerId);
                            if (nextBatter) {
                                prev.currentBatters.strikerId = nextBatter.playerId;
                            }
                        }
                    }

                    commentaryMsg = `📺 DRS OVERTURNED! Decision overturned to OUT! ${evt.batterName} is OUT! Review retained! (${drsReviews[reviewingTeamId]} left)`;
                    return {
                        ...prev,
                        innings: prev.innings.map((inn, idx) => idx === prev.currentInningIndex ? currentInning : inn),
                        drsReviews,
                        activeDrsModal: null,
                        pendingDrsOpportunity: null,
                        fallOfWickets: newFOW,
                        waitingFor: newWaitingFor,
                        commentary: [commentaryMsg, ...prev.commentary]
                    };
                } else {
                    commentaryMsg = `📺 DRS UPHELD! Decision stands. NOT OUT! Review lost (${drsReviews[reviewingTeamId]} left).`;
                    return {
                        ...prev,
                        drsReviews,
                        activeDrsModal: null,
                        pendingDrsOpportunity: null,
                        commentary: [commentaryMsg, ...prev.commentary]
                    };
                }
            }
        });

        const lastMode = lastAutoPlayTypeRef.current;
        if (lastMode) {
            setTimeout(() => {
                if (lastMode === 'match') simulateMatch();
                else if (lastMode === 'inning') simulateInning();
                else if (lastMode === 'regular') autoSimulate();
            }, 100);
        }
    };

    const applyResolvedBall2D = useCallback((outcome: LiveBallOutcome2D) => {
        setState(prevState => {
            if (!prevState || prevState.status === 'completed') return prevState;

            const newState: LiveMatchState = {
                ...prevState,
                recentBalls: [...prevState.recentBalls],
                commentary: [...prevState.commentary],
                fallOfWickets: [...prevState.fallOfWickets],
                gameplayMoments: [...(prevState.gameplayMoments || [])],
                currentBatters: { ...prevState.currentBatters },
                currentPartnership: { ...prevState.currentPartnership },
            };

            const innings = [...newState.innings];
            newState.innings = innings;
            const currentInningIndex = newState.currentInningIndex;
            const currentInning: Inning = {
                ...innings[currentInningIndex],
                batting: innings[currentInningIndex].batting.map(b => ({ ...b })),
                bowling: innings[currentInningIndex].bowling.map(b => ({ ...b })),
                deliveries: [...(innings[currentInningIndex].deliveries || [])],
                oversHistory: (innings[currentInningIndex].oversHistory || []).map(o => ({ ...o, balls: [...o.balls] })),
            };
            innings[currentInningIndex] = currentInning;

            const { currentBatters, currentBowlerId, target, battingTeam, bowlingTeam } = newState;
            const striker = currentInning.batting.find(b => b.playerId === currentBatters.strikerId) || currentInning.batting[0];
            const bowler = currentInning.bowling.find(b => b.playerId === currentBowlerId) || currentInning.bowling[0];
            if (!striker || !bowler) return prevState;

            const strikerDetails = getPlayerById(striker.playerId, allPlayers);
            const bowlerDetails = getPlayerById(bowler.playerId, allPlayers);
            const keeperPlayer = bowlingTeam.squad.find(p => p.role === PlayerRole.WICKET_KEEPER);
            const activeKeeperName = keeperPlayer ? keeperPlayer.name : (bowlingTeam.squad[0]?.name || 'Keeper');
            const fieldingSquad = bowlingTeam.squad.filter(p => p.id !== bowlerDetails.id && p.id !== keeperPlayer?.id);
            const activeFielder = fieldingSquad.length > 0 ? fieldingSquad[Math.floor(Math.random() * fieldingSquad.length)] : bowlingTeam.squad[0];
            const activeFielderName = activeFielder ? activeFielder.name : 'Fielder';

            const triggerMilestone = (title: string, message: string, type: 'batting' | 'bowling' | 'career' | 'leader' | 'match_winner', playerId: string) => {
                newState.milestoneEvent = { title, message, type, playerId };
            };

            const finalizeEndedMatch = (actualWinnerId: string, actualLoserId: string, resultText: string) => {
                newState.status = 'completed';
                newState.waitingFor = null;
                stopAutoPlay(true);

                const winId = actualWinnerId || bowlingTeam?.id;
                const winningTeamInningAsBatter = innings.find(inn => inn?.teamId === winId);
                const winningTeamInningAsBowler = innings.find(inn => inn && inn.teamId !== winId);
                const winnerBatters = winningTeamInningAsBatter?.batting || [];
                const winnerBowlers = winningTeamInningAsBowler?.bowling || [];
                const bestBatter = winnerBatters.length > 0 ? [...winnerBatters].sort((a, b) => (b?.runs ?? 0) - (a?.runs ?? 0))[0] : null;
                const bestBowler = winnerBowlers.length > 0 ? [...winnerBowlers].sort((a, b) => (b?.wickets ?? 0) - (a?.wickets ?? 0))[0] : null;

                if (bestBatter && (bestBatter.runs ?? 0) >= 40) {
                    triggerMilestone('MATCH WINNING PERFORMANCE!', `${bestBatter.playerName} guides his team to victory with ${bestBatter.runs} runs!`, 'match_winner', bestBatter.playerId);
                } else if (bestBowler && (bestBowler.wickets ?? 0) >= 3) {
                    triggerMilestone('MATCH WINNING SPELL!', `${bestBowler.playerName} takes ${bestBowler.wickets} wickets to clinch the win!`, 'match_winner', bestBowler.playerId);
                }

                const result: MatchResult = {
                    matchNumber: match.matchNumber,
                    summary: resultText,
                    firstInning: innings[0],
                    secondInning: innings[1],
                    winnerId: actualWinnerId,
                    loserId: actualLoserId,
                    manOfTheMatch: { playerId: '', playerName: 'TBD', teamId: '', summary: '' },
                    tossWinnerId: newState.tossWinnerId || undefined,
                    tossDecision: newState.tossDecision || undefined,
                    gameplayMoments: newState.gameplayMoments || [],
                };

                result.manOfTheMatch = getPlayerOfTheMatch(result);

                newState.commentary.unshift(`RESULT: ${resultText}`);
                setTimeout(() => onMatchComplete(result), 1500);
            };

            const resolveInning1To2 = () => {
                const maxOvers = newState.reducedOvers || getMaxOversForFormat(gameData.currentFormat);
                const fmtOvers = getMaxOversForDlsFormat(gameData.currentFormat);
                const inn1Max = newState.dlsState?.firstInningMaxOvers || maxOvers;
                const inn2Max = newState.dlsState?.secondInningMaxOvers || maxOvers;
                let chasePar = currentInning.score;
                if (newState.reducedOvers || newState.dlsState) {
                    const r1 = getInningsResourceUsed(fmtOvers, inn1Max, parseOversToDecimal(currentInning.overs || inn1Max), currentInning.wickets || 0, inn1Max < fmtOvers ? inn1Max : null);
                    const r2 = getDlsResourceRemaining(fmtOvers, inn2Max, 0);
                    const dls = calculateDlsRevisedTarget({ formatOvers: fmtOvers, firstInningsScore: currentInning.score, firstInningsResourcePct: r1, secondInningsResourcePct: r2 });
                    chasePar = dls.parScore;
                    newState.dlsState = {
                        formatOvers: fmtOvers,
                        firstInningMaxOvers: inn1Max,
                        secondInningMaxOvers: inn2Max,
                        firstInningResourcePct: dls.resource1Pct,
                        secondInningResourcePct: dls.resource2Pct,
                        firstInningInterrupted: inn1Max < fmtOvers,
                        secondInningInterrupted: inn2Max < fmtOvers,
                        revisedTarget: dls.target,
                        parScore: dls.parScore,
                        note: dls.note,
                    };
                }
                newState.waitingFor = null;
                newState.currentInningIndex = 1;
                newState.target = chasePar;
                newState.status = 'inprogress';
                newState.battingTeam = bowlingTeam;
                newState.bowlingTeam = battingTeam;

                const inn2Batters = innings[1].batting.slice(0, 2);
                const inn2Bowler = selectRealisticNextBowler(innings[1].bowling, '', gameData.currentFormat, 0, 0);

                newState.currentBatters = { strikerId: inn2Batters[0]?.playerId || '', nonStrikerId: inn2Batters[1]?.playerId || '' };
                newState.currentBowlerId = inn2Bowler?.playerId || innings[1].bowling[0]?.playerId || '';
                newState.recentBalls = [];
                newState.currentPartnership = { runs: 0, balls: 0 };

                const score = currentInning.score;
                const targetScore = chasePar + 1;
                newState.commentary.unshift(`Innings Break: ${battingTeam.name} posted ${score}/${currentInning.wickets}. Target for ${bowlingTeam.name}: ${targetScore} runs${newState.dlsState ? ` (DLS: ${newState.dlsState.note})` : ''}.`);

                if (bowlingTeam.id === gameData.userTeamId) {
                    newState.waitingFor = 'openers';
                } else if (battingTeam.id === gameData.userTeamId) {
                    newState.waitingFor = 'bowler';
                } else {
                    newState.waitingFor = null;
                }
            };

            const resolveEndOfMatch = () => {
                if (currentInning.score > target!) {
                    finalizeEndedMatch(battingTeam.id, bowlingTeam.id, `${battingTeam.name} won by ${10 - currentInning.wickets} wickets`);
                } else if (currentInning.score === target!) {
                    const superScoreA = 8 + Math.floor(Math.random() * 10);
                    const superScoreB = 8 + Math.floor(Math.random() * 10);
                    if (superScoreB > superScoreA) {
                        finalizeEndedMatch(battingTeam.id, bowlingTeam.id, `Match Tied. ${battingTeam.name} won via Super Over (${superScoreB} vs ${superScoreA})`);
                    } else if (superScoreA > superScoreB) {
                        finalizeEndedMatch(bowlingTeam.id, battingTeam.id, `Match Tied. ${bowlingTeam.name} won via Super Over (${superScoreA} vs ${superScoreB})`);
                    } else {
                        const batWins = Math.random() > 0.5;
                        finalizeEndedMatch(
                            batWins ? battingTeam.id : bowlingTeam.id,
                            batWins ? bowlingTeam.id : battingTeam.id,
                            `Match Tied. ${(batWins ? battingTeam : bowlingTeam).name} won via Super Over Boundary Count`
                        );
                    }
                } else {
                    finalizeEndedMatch(bowlingTeam.id, battingTeam.id, `${bowlingTeam.name} won by ${target! - currentInning.score} runs`);
                }
            };

            // Handle illegal delivery (WIDE / NO_BALL) without advancing legal ball count
            if (!outcome.isLegalDelivery) {
                const extra = Math.max(1, outcome.extraRuns || 1);
                currentInning.extras += extra;
                currentInning.score += extra;
                bowler.runsConceded += extra;
                newState.currentPartnership.runs += extra;
                newState.lastBallSpeed = outcome.deliverySpeedKmh;
                newState.ballByBallId = Math.random().toString();
                newState.recentBalls = [outcome.eventTag, ...newState.recentBalls].slice(0, 12);
                newState.commentary = [outcome.commentary, ...newState.commentary].slice(0, 50);
                newState.lastBallCommentary = outcome.commentary;

                if (target !== null && currentInning.score > target) {
                    if (currentInningIndex === 0) resolveInning1To2();
                    else resolveEndOfMatch();
                }
                return newState;
            }

            // Legal delivery
            const runs = outcome.runs;
            const isBye = outcome.extraType === 'BYE';
            const extraRuns = isBye ? Math.max(1, outcome.extraRuns || 1) : 0;
            const totalScored = runs + extraRuns;
            const isOut = outcome.isWicket;
            const ballSpeed = outcome.deliverySpeedKmh;
            const ballLabel = outcome.eventTag;

            // Phase stats
            const isT10Live = gameData.currentFormat === Format.T10 || gameData.currentFormat.includes('6ixty');
            const isT20Live = gameData.currentFormat.includes('T20') || gameData.currentFormat.includes('Premier T20 League');
            const isODILive = gameData.currentFormat.includes('One-Day') || gameData.currentFormat.includes('Premier One-Day Cup') || gameData.currentFormat.includes('Cup');
            const totalBallsInningBefore = currentInning.bowling.reduce((sum, b) => sum + b.ballsBowled, 0);
            const totalBallsInningAfter = totalBallsInningBefore + 1;
            let currentPhase: 'pp' | 'mo' | 'do' | null = null;
            if (isT10Live) {
                currentPhase = totalBallsInningAfter <= 12 ? 'pp' : totalBallsInningAfter <= 48 ? 'mo' : 'do';
            } else if (isT20Live) {
                currentPhase = totalBallsInningAfter <= 36 ? 'pp' : totalBallsInningAfter <= 90 ? 'mo' : 'do';
            } else if (isODILive) {
                currentPhase = totalBallsInningAfter <= 60 ? 'pp' : totalBallsInningAfter <= 240 ? 'mo' : 'do';
            }
            if (currentPhase) {
                currentInning[`${currentPhase}Runs`] = (currentInning[`${currentPhase}Runs`] || 0) + (isOut ? 0 : totalScored);
                currentInning[`${currentPhase}Wickets`] = (currentInning[`${currentPhase}Wickets`] || 0) + (isOut ? 1 : 0);
                currentInning[`${currentPhase}Balls`] = (currentInning[`${currentPhase}Balls`] || 0) + 1;
                if (!isOut && totalScored === 0) currentInning[`${currentPhase}Dots`] = (currentInning[`${currentPhase}Dots`] || 0) + 1;
                if (!isOut && runs === 4 && !isBye) currentInning[`${currentPhase}Fours`] = (currentInning[`${currentPhase}Fours`] || 0) + 1;
                if (!isOut && runs === 6 && !isBye) currentInning[`${currentPhase}Sixes`] = (currentInning[`${currentPhase}Sixes`] || 0) + 1;

                if (currentPhase === 'pp') {
                    striker.ppBalls = (striker.ppBalls || 0) + 1;
                    bowler.ppBallsBowled = (bowler.ppBallsBowled || 0) + 1;
                    if (isOut) {
                        striker.ppDismissals = (striker.ppDismissals || 0) + 1;
                        if (outcome.dismissalType !== 'RUN_OUT') bowler.ppWickets = (bowler.ppWickets || 0) + 1;
                    } else {
                        striker.ppRuns = (striker.ppRuns || 0) + (isBye ? 0 : runs);
                        bowler.ppRunsConceded = (bowler.ppRunsConceded || 0) + (isBye ? 0 : runs);
                    }
                } else if (currentPhase === 'mo') {
                    striker.moBalls = (striker.moBalls || 0) + 1;
                    bowler.moBallsBowled = (bowler.moBallsBowled || 0) + 1;
                    if (isOut) {
                        striker.moDismissals = (striker.moDismissals || 0) + 1;
                        if (outcome.dismissalType !== 'RUN_OUT') bowler.moWickets = (bowler.moWickets || 0) + 1;
                    } else {
                        striker.moRuns = (striker.moRuns || 0) + (isBye ? 0 : runs);
                        bowler.moRunsConceded = (bowler.moRunsConceded || 0) + (isBye ? 0 : runs);
                    }
                } else {
                    striker.doBalls = (striker.doBalls || 0) + 1;
                    bowler.doBallsBowled = (bowler.doBallsBowled || 0) + 1;
                    if (isOut) {
                        striker.doDismissals = (striker.doDismissals || 0) + 1;
                        if (outcome.dismissalType !== 'RUN_OUT') bowler.doWickets = (bowler.doWickets || 0) + 1;
                    } else {
                        striker.doRuns = (striker.doRuns || 0) + (isBye ? 0 : runs);
                        bowler.doRunsConceded = (bowler.doRunsConceded || 0) + (isBye ? 0 : runs);
                    }
                }
            }

            currentInning.score += totalScored;
            if (isBye) currentInning.extras += extraRuns;
            else bowler.runsConceded += runs;
            bowler.ballsBowled++;
            const oldRuns = striker.runs;
            if (!isBye) striker.runs += runs;
            striker.balls++;
            if (!isBye && runs === 4) striker.fours++;
            if (!isBye && runs === 6) striker.sixes++;
            newState.currentPartnership.runs += totalScored;
            newState.currentPartnership.balls++;

            // Milestones (all formats)
            if (oldRuns < 50 && striker.runs >= 50) {
                striker.ballsToFifty = striker.balls;
                triggerMilestone('FIFTY!', `${strikerDetails.name} reaches 50 runs.`, 'batting', strikerDetails.id);
                newState.gameplayMoments!.push({
                    id: `gameplay-fifty-${strikerDetails.id}-${Date.now()}`,
                    chapter: 'milestones',
                    type: 'fifty',
                    title: `HALF-CENTURY — ${strikerDetails.name}`,
                    subtitle: `${striker.runs} Runs off ${striker.balls} Balls`,
                    inningNumber: currentInningIndex + 1,
                    teamName: battingTeam.name,
                    teamId: battingTeam.id,
                    batterName: strikerDetails.name,
                    runs: striker.runs,
                    over: currentInning.overs,
                    commentary: `Fifty up for ${strikerDetails.name}!`,
                });
            } else if (oldRuns < 100 && striker.runs >= 100) {
                striker.ballsToHundred = striker.balls;
                triggerMilestone('CENTURY!', `${strikerDetails.name} scores 100!`, 'batting', strikerDetails.id);
                newState.gameplayMoments!.push({
                    id: `gameplay-hundred-${strikerDetails.id}-${Date.now()}`,
                    chapter: 'milestones',
                    type: 'hundred',
                    title: `CENTURY — ${strikerDetails.name}`,
                    subtitle: `${striker.runs} Runs off ${striker.balls} Balls`,
                    inningNumber: currentInningIndex + 1,
                    teamName: battingTeam.name,
                    teamId: battingTeam.id,
                    batterName: strikerDetails.name,
                    runs: striker.runs,
                    over: currentInning.overs,
                    commentary: `Magnificent century by ${strikerDetails.name}!`,
                });
            } else if (oldRuns < 150 && striker.runs >= 150) {
                triggerMilestone('150 MILESTONE!', `${strikerDetails.name} reaches a monumental 150 runs!`, 'batting', strikerDetails.id);
            } else if (oldRuns < 200 && striker.runs >= 200) {
                triggerMilestone('DOUBLE CENTURY!', `${strikerDetails.name} scores a legendary DOUBLE CENTURY (200)!`, 'batting', strikerDetails.id);
            }

            // Boundary highlight moments
            const overStrBefore = formatOvers(totalBallsInningBefore);
            const currScoreStr = `${currentInning.score}/${currentInning.wickets + (isOut ? 1 : 0)}`;
            if (!isBye && (runs === 4 || runs === 6)) {
                const isSix = runs === 6;
                newState.gameplayMoments!.push({
                    id: `gameplay-moment-${currentInningIndex + 1}-${overStrBefore}-${ballLabel}-${Date.now()}`,
                    chapter: 'boundaries',
                    type: isSix ? 'six' : 'four',
                    title: `${isSix ? 'MAXIMUM (6)' : 'BOUNDARY (4)'} — ${strikerDetails.name}`,
                    subtitle: `${outcome.shotName} (${outcome.shotDistance}m) off ${bowlerDetails.name}`,
                    inningNumber: currentInningIndex + 1,
                    teamName: battingTeam.name,
                    teamId: battingTeam.id,
                    batterName: strikerDetails.name,
                    bowlerName: bowlerDetails.name,
                    runs,
                    over: overStrBefore,
                    shotType: outcome.shotName,
                    distance: `${outcome.shotDistance}m`,
                    trajectoryAngle: outcome.shotAngleDeg,
                    scoreAtMoment: currScoreStr,
                    commentary: outcome.commentary,
                });
            }

            if (isOut) {
                currentInning.wickets++;
                const oldWickets = bowler.wickets;
                if (outcome.dismissalType !== 'RUN_OUT') {
                    bowler.wickets++;
                }
                striker.isOut = true;

                let dismissalStr = `c ${activeFielderName} b ${bowlerDetails.name}`;
                if (outcome.dismissalType === 'BOWLED') dismissalStr = `b ${bowlerDetails.name}`;
                else if (outcome.dismissalType === 'LBW') dismissalStr = `lbw b ${bowlerDetails.name}`;
                else if (outcome.dismissalType === 'STUMPED') dismissalStr = `st †${activeKeeperName} b ${bowlerDetails.name}`;
                else if (outcome.dismissalType === 'RUN_OUT') dismissalStr = `run out (${activeFielderName})`;
                striker.dismissalText = dismissalStr;

                newState.gameplayMoments!.push({
                    id: `gameplay-wicket-${currentInningIndex + 1}-${overStrBefore}-${strikerDetails.id}-${Date.now()}`,
                    chapter: 'wickets',
                    type: 'wicket',
                    title: `WICKET — ${strikerDetails.name} OUT`,
                    subtitle: dismissalStr,
                    inningNumber: currentInningIndex + 1,
                    teamName: bowlingTeam.name,
                    teamId: bowlingTeam.id,
                    batterName: strikerDetails.name,
                    bowlerName: bowlerDetails.name,
                    over: overStrBefore,
                    dismissalText: dismissalStr,
                    scoreAtMoment: currScoreStr,
                    commentary: outcome.commentary,
                });

                if (oldWickets < 3 && bowler.wickets === 3) {
                    triggerMilestone('3-WICKET HAUL!', `${bowlerDetails.name} takes 3 wickets.`, 'bowling', bowlerDetails.id);
                } else if (oldWickets < 5 && bowler.wickets === 5) {
                    triggerMilestone('FIVE-FOR!', `${bowlerDetails.name} takes 5 wickets!`, 'bowling', bowlerDetails.id);
                }

                // DRS Opportunity on LBW or Caught Behind
                if (outcome.dismissalType === 'LBW' || outcome.dismissalType === 'CAUGHT') {
                    const isLBW = outcome.dismissalType === 'LBW';
                    const isFaulty = Math.random() < 0.16;
                    const drsEvent: DRSReviewEvent = {
                        id: Math.random().toString(),
                        type: isLBW ? 'LBW' : 'CAUGHT',
                        onFieldDecision: 'OUT',
                        reviewingTeamId: battingTeam.id,
                        reviewingTeamName: battingTeam.name,
                        batterId: strikerDetails.id,
                        batterName: strikerDetails.name,
                        bowlerId: bowlerDetails.id,
                        bowlerName: bowlerDetails.name,
                        ballDetails: { runs: 0, over: formatOvers(totalBallsInningAfter), speed: ballSpeed },
                        ultraEdge: { hasEdge: isLBW ? false : !isFaulty, spikeFrame: 5 },
                        ballTracking: {
                            pitching: isLBW ? (isFaulty ? 'OUTSIDE_LEG' : 'IN_LINE') : 'IN_LINE',
                            impact: 'IN_LINE',
                            wickets: isLBW ? (isFaulty ? 'MISSING' : 'HITTING') : 'HITTING',
                        },
                        isFaultyUmpireDecision: isFaulty,
                        finalDecision: isFaulty ? 'OVERTURNED' : 'UPHELD',
                        reviewResultText: isFaulty ? 'DECISION OVERTURNED - NOT OUT!' : 'DECISION UPHELD - OUT!',
                        wasReviewRetained: isFaulty,
                    };
                    const battingTeamReviews = newState.drsReviews?.[battingTeam.id] ?? 2;
                    if (battingTeamReviews > 0) {
                        if (battingTeam.id === gameData.userTeamId) {
                            newState.pendingDrsOpportunity = drsEvent;
                            stopAutoPlay();
                        } else if (isFaulty || Math.random() < 0.18) {
                            newState.activeDrsModal = drsEvent;
                            stopAutoPlay();
                        }
                    }
                }

                newState.fallOfWickets.push({
                    score: currentInning.score,
                    wicket: currentInning.wickets,
                    over: formatOvers(totalBallsInningAfter),
                    player: strikerDetails.name,
                });

                if (currentInning.wickets < 10) {
                    const isUserBattingNow = battingTeam.id === gameData.userTeamId;
                    if (isUserBattingNow) {
                        newState.waitingFor = 'batter';
                        stopAutoPlay();
                    } else {
                        const nextBatter = currentInning.batting.find(
                            b => !b.isOut && b.playerId !== currentBatters.strikerId && b.playerId !== currentBatters.nonStrikerId
                        );
                        if (nextBatter) {
                            newState.currentBatters.strikerId = nextBatter.playerId;
                            newState.commentary.unshift(`${nextBatter.playerName} comes to the crease.`);
                        }
                    }
                }
            } else {
                if (totalScored % 2 !== 0) {
                    const tmp = currentBatters.strikerId;
                    currentBatters.strikerId = currentBatters.nonStrikerId;
                    currentBatters.nonStrikerId = tmp;
                }

                if (totalScored === 0 && Math.random() < 0.08) {
                    const isLBW = Math.random() < 0.6;
                    const isFaulty = Math.random() < 0.12;
                    const drsEvent: DRSReviewEvent = {
                        id: Math.random().toString(),
                        type: isLBW ? 'LBW' : 'EDGE',
                        onFieldDecision: 'NOT_OUT',
                        reviewingTeamId: bowlingTeam.id,
                        reviewingTeamName: bowlingTeam.name,
                        batterId: strikerDetails.id,
                        batterName: strikerDetails.name,
                        bowlerId: bowlerDetails.id,
                        bowlerName: bowlerDetails.name,
                        ballDetails: { runs: 0, over: formatOvers(totalBallsInningAfter), speed: ballSpeed },
                        ultraEdge: { hasEdge: isLBW ? false : isFaulty, spikeFrame: 5 },
                        ballTracking: {
                            pitching: 'IN_LINE',
                            impact: 'IN_LINE',
                            wickets: isLBW ? (isFaulty ? 'HITTING' : 'MISSING') : 'MISSING',
                        },
                        isFaultyUmpireDecision: isFaulty,
                        finalDecision: isFaulty ? 'OVERTURNED' : 'UPHELD',
                        reviewResultText: isFaulty ? 'DECISION OVERTURNED - OUT!' : 'DECISION UPHELD - NOT OUT!',
                        wasReviewRetained: isFaulty,
                    };
                    const bowlingTeamReviews = newState.drsReviews?.[bowlingTeam.id] ?? 2;
                    if (bowlingTeamReviews > 0) {
                        if (bowlingTeam.id === gameData.userTeamId) {
                            newState.pendingDrsOpportunity = drsEvent;
                            stopAutoPlay();
                        } else if (isFaulty || Math.random() < 0.12) {
                            newState.activeDrsModal = drsEvent;
                            stopAutoPlay();
                        }
                    }
                }
            }

            newState.ballByBallId = Math.random().toString();
            newState.lastBallSpeed = ballSpeed;
            newState.recentBalls = [ballLabel, ...newState.recentBalls].slice(0, 12);
            newState.commentary = [outcome.commentary, ...newState.commentary].slice(0, 50);
            newState.lastBallCommentary = outcome.commentary;

            const maxOvers = newState.reducedOvers || getMaxOversForFormat(gameData.currentFormat);
            const maxBalls = maxOvers * 6;
            const totalBalls = currentInning.bowling.reduce((acc, b) => acc + b.ballsBowled, 0);
            currentInning.overs = formatOvers(Math.min(totalBalls, maxBalls));
            bowler.overs = formatOvers(bowler.ballsBowled);

            // Delivery & over summary for Wagon Wheel, Manhattan & Overs HUD
            const ballNumInOver = ((totalBalls - 1) % 6) + 1;
            const overNumCurrent = Math.floor((totalBalls - 1) / 6) + 1;
            const deliveryRecord: MatchDelivery = {
                ballNumber: ballNumInOver,
                overNumber: overNumCurrent,
                overFormatted: `${Math.floor((totalBalls - 1) / 6)}.${ballNumInOver}`,
                runs: totalScored,
                isWicket: isOut,
                dismissalText: isOut ? striker.dismissalText : undefined,
                strikerId: strikerDetails.id,
                strikerName: strikerDetails.name,
                bowlerId: bowlerDetails.id,
                bowlerName: bowlerDetails.name,
                label: ballLabel,
                shotAngle: outcome.shotAngleDeg,
                shotDistance: outcome.shotDistance,
                shotZone: outcome.shotZone,
                isBoundary: !isBye && runs === 4,
                isSix: !isBye && runs === 6,
                commentary: outcome.commentary,
                speed: ballSpeed,
            };
            currentInning.deliveries!.push(deliveryRecord);

            let overSummary = currentInning.oversHistory!.find(o => o.overNumber === overNumCurrent);
            if (!overSummary) {
                overSummary = {
                    overNumber: overNumCurrent,
                    bowlerId: bowlerDetails.id,
                    bowlerName: bowlerDetails.name,
                    balls: [],
                    runs: 0,
                    wickets: 0,
                    scoreAtEnd: currentInning.score,
                    wicketsAtEnd: currentInning.wickets,
                    runRateSoFar: totalBalls > 0 ? Number(((currentInning.score / totalBalls) * 6).toFixed(2)) : 0,
                };
                currentInning.oversHistory!.push(overSummary);
            }
            overSummary.balls.push(deliveryRecord);
            overSummary.runs += totalScored;
            if (isOut) overSummary.wickets += 1;
            overSummary.scoreAtEnd = currentInning.score;
            overSummary.wicketsAtEnd = currentInning.wickets;
            overSummary.runRateSoFar = totalBalls > 0 ? Number(((currentInning.score / totalBalls) * 6).toFixed(2)) : 0;

            // End of Over rotation
            if (totalBalls % 6 === 0 && totalBalls < maxBalls) {
                if (!isOut) {
                    const tmp = currentBatters.strikerId;
                    currentBatters.strikerId = currentBatters.nonStrikerId;
                    currentBatters.nonStrikerId = tmp;
                }
                newState.commentary.unshift(`End of over ${totalBalls / 6}. ${battingTeam.name} are ${currentInning.score}/${currentInning.wickets}.`);

                if (currentInning.wickets < 10) {
                    const isUserBowlingNow = bowlingTeam.id === gameData.userTeamId;
                    if (isUserBowlingNow) {
                        if (!newState.waitingFor) {
                            newState.waitingFor = 'bowler';
                            stopAutoPlay();
                        }
                    } else {
                        const nextBowler = selectRealisticNextBowler(
                            currentInning.bowling,
                            currentBowlerId,
                            gameData.currentFormat,
                            currentInning.wickets,
                            totalBalls
                        );
                        if (nextBowler) {
                            newState.currentBowlerId = nextBowler.playerId;
                            newState.commentary.unshift(`${nextBowler.playerName} will bowl the next over.`);
                        }
                    }
                }
            }

            // End of Innings / Match Check
            if (currentInning.wickets >= 10 || totalBalls >= maxBalls || (target !== null && currentInning.score > target)) {
                if (currentInningIndex === 0) resolveInning1To2();
                else resolveEndOfMatch();
            }

            return newState;
        });
    }, [allPlayers, gameData, match.matchNumber, onMatchComplete, selectRealisticNextBowler]);

    return {
        state,
        playBall,
        applyResolvedBall2D,
        playOver,
        autoSimulate,
        simulateInning,
        simulateMatch,
        setBattingStrategy,
        setBowlingStrategy,
        toggleExploitWeakness,
        selectOpeners,
        selectNextBatter,
        selectNextBowler,
        requestDrsReview,
        dismissDrsOpportunity,
        resolveDrsReview,
        startMatch,
        proceedToMatch
    };
};
