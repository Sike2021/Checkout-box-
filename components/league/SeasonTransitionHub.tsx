import React, { useState, useMemo } from 'react';
import { 
    GameData, 
    Player, 
    Team, 
    CareerScreen, 
    SeasonTransitionReport,
    Format,
    SeasonTeamsOfTournament
} from '../../types';
import { 
    evaluatePlayerForEndSeason, 
    completeSeasonTransition, 
    generateDraftPools, 
    PlayerEvaluationCategory 
} from '../../utils/career/seasonTransition';
import { getCountryForeignLimit, FOREIGN_COUNTRY_RULES } from '../../utils/market/marketRules';
import { 
    calculateSeasonAwards, 
    generateSeasonHallOfFame, 
    generateAutoTeamOfTheTournament, 
    calculateDynamicSkillProgression 
} from '../../utils/career/awardUtils';
import { 
    DRAFT_SQUAD_SIZE, 
    DRAFT_FOREIGN_PLAYERS, 
    DRAFT_NATIONAL_PLAYERS,
    MAX_RETAINED_NATIONAL_PLAYERS,
    MAX_RETAINED_FOREIGN_PLAYERS,
    MAX_RETAINED_TOTAL_PLAYERS
} from '../../data';
import { 
    Trophy, 
    Award, 
    Sparkles, 
    ArrowRight, 
    UserCheck, 
    UserX, 
    TrendingUp, 
    Globe, 
    Users, 
    Calendar, 
    ShieldCheck, 
    Zap, 
    CheckCircle2, 
    AlertTriangle,
    Crown,
    Flame
} from 'lucide-react';
import { playSFX } from '../../utils/core/coreServices';
import { openEndOfSeasonTransferWindow } from '../../utils/market/transferMarketEngine';
import Transfers from '../market/Transfers';
import HallOfFameDisplay from './HallOfFameDisplay';
import TeamOfTheSeasonSelector from './TeamOfTheSeasonSelector';
import SkillProgressionView from './SkillProgressionView';

interface SeasonTransitionHubProps {
    gameData: GameData;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    setScreen: (screen: CareerScreen) => void;
    showFeedback: (msg: string, type?: 'success' | 'error') => void;
}

export const SeasonTransitionHub: React.FC<SeasonTransitionHubProps> = ({
    gameData,
    setGameData,
    setScreen,
    showFeedback
}) => {
    const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
    const [userTeamOfSeason, setUserTeamOfSeason] = useState<SeasonTeamsOfTournament['userTeamOfTheSeason'] | undefined>(
        gameData.teamOfTheSeasonHistory?.[gameData.currentSeason]?.userTeamOfTheSeason
    );

    const [retainedUserIds, setRetainedUserIds] = useState<Set<string>>(() => {
        // Default retain top National performers (Max 5, 0 foreign)
        const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
        const topRetained = new Set<string>();
        if (userTeam) {
            const nationals = userTeam.squad.filter(p => !p.isForeign);
            nationals.sort((a, b) => {
                const scoreA = evaluatePlayerForEndSeason(a, userTeam, gameData.currentSeason).score;
                const scoreB = evaluatePlayerForEndSeason(b, userTeam, gameData.currentSeason).score;
                return scoreB - scoreA;
            });
            nationals.slice(0, MAX_RETAINED_NATIONAL_PLAYERS).forEach(p => topRetained.add(p.id));
        }
        return topRetained;
    });

    const userTeam = useMemo(() => gameData.teams.find(t => t.id === gameData.userTeamId), [gameData]);
    const awards = useMemo(() => calculateSeasonAwards(gameData), [gameData]);
    const seasonHallOfFame = useMemo(() => generateSeasonHallOfFame(gameData, gameData.currentSeason, Format.T20), [gameData]);
    const skillProgressionSummary = useMemo(() => calculateDynamicSkillProgression(gameData, gameData.currentSeason), [gameData]);

    const nextSeason = gameData.currentSeason + 1;

    // Evaluated squad list for user's team
    const evaluatedUserSquad = useMemo(() => {
        if (!userTeam) return [];
        return userTeam.squad.map(p => ({
            player: p,
            eval: evaluatePlayerForEndSeason(p, userTeam, gameData.currentSeason)
        }));
    }, [userTeam, gameData]);

    // Retained counts (National Only, Max 5)
    const retainedPlayers = useMemo(() => {
        return userTeam?.squad.filter(p => !p.isForeign && retainedUserIds.has(p.id)) || [];
    }, [userTeam, retainedUserIds]);

    const nationalRetainedCount = retainedPlayers.length;

    const toggleRetention = (id: string) => {
        const player = userTeam?.squad.find(p => p.id === id);
        if (!player) return;

        if (player.isForeign) {
            showFeedback(`Foreign players cannot be retained! All foreign players enter the Draft pool.`, 'error');
            return;
        }

        setRetainedUserIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                if (nationalRetainedCount >= MAX_RETAINED_NATIONAL_PLAYERS) {
                    showFeedback(`Maximum ${MAX_RETAINED_NATIONAL_PLAYERS} national players can be retained! All others enter the Draft.`, 'error');
                    return prev;
                }
                next.add(id);
            }
            return next;
        });
    };

    const draftPoolPreview = useMemo(() => {
        return generateDraftPools(gameData.allPlayers, gameData.teams, nextSeason);
    }, [gameData, nextSeason]);

    // Foreign availability overview for next season
    const countryQuotas = useMemo(() => {
        return Object.entries(FOREIGN_COUNTRY_RULES).map(([country, rule]) => {
            const check = getCountryForeignLimit(country, nextSeason);
            return {
                country,
                limit: check.limit,
                isExpired: check.isExpired,
                notes: rule.notes || (check.isExpired ? `Unavailable after Year ${rule.maxCompletedSeasons}` : `${check.limit} players`)
            };
        });
    }, [nextSeason]);

    const goToEndOfSeasonTransfers = () => {
        setGameData(prev => (prev ? openEndOfSeasonTransferWindow(prev) : null));
        setStep(4);
    };

    const handleFinalizeAndProceedToDraft = () => {
        const { updatedGameData, transitionReport } = completeSeasonTransition(gameData, retainedUserIds, userTeamOfSeason);
        setGameData(updatedGameData);
        playSFX('success');
        showFeedback(`Season ${nextSeason} initialized! Inducted Hall of Fame & applied skill progression. Entering Draft Room...`, 'success');
        setScreen('AUCTION_ROOM');
    };

    return (
        <div className="p-3 sm:p-4 md:p-6 bg-slate-950 text-white flex-1 min-h-0 h-full android-scroll pb-24 space-y-5">
            {/* Header Career Loop Banner */}
            <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-amber-950 p-4 sm:p-6 rounded-3xl border border-teal-500/40 shadow-2xl space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="min-w-0 pr-8 sm:pr-0">
                        <div className="flex items-center gap-2 text-xs font-black uppercase text-teal-400 tracking-widest">
                            <Sparkles size={16} />
                            <span>Year-To-Year Career Loop · Season Transition</span>
                        </div>
                        <h1 className="text-xl sm:text-3xl font-black uppercase tracking-tight text-white mt-1 break-words">
                            Season {gameData.currentSeason} Wrap-up &amp; Season {nextSeason} Onboarding
                        </h1>
                        <p className="text-xs text-slate-300 break-words">
                            Hall of Fame, Team of the Tournament, skill progressions, End-of-Season Transfer Window, and National retentions.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            onClick={handleFinalizeAndProceedToDraft}
                            className="min-h-[44px] px-4 sm:px-5 py-2.5 bg-gradient-to-r from-teal-400 to-amber-400 hover:from-teal-300 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl active:scale-95 transition-all cursor-pointer"
                        >
                            <span>1-Click Launch Season {nextSeason} Auction</span>
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </div>

                {/* Progress Steps */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-slate-800">
                    {[
                        { stepNum: 1, label: 'Hall of Fame' },
                        { stepNum: 2, label: 'Team of Season' },
                        { stepNum: 3, label: 'Skill Growth' },
                        { stepNum: 4, label: 'EOS Transfers' },
                        { stepNum: 5, label: 'Retentions' },
                        { stepNum: 6, label: 'Foreign & Draft' }
                    ].map(s => (
                        <button
                            key={s.stepNum}
                            onClick={() => (s.stepNum === 4 ? goToEndOfSeasonTransfers() : setStep(s.stepNum as any))}
                            className={`min-h-[44px] p-2 rounded-xl text-center transition-all cursor-pointer ${
                                step === s.stepNum
                                    ? 'bg-teal-500 text-slate-950 font-black'
                                    : 'bg-slate-900/80 text-slate-400 hover:text-white'
                            }`}
                        >
                            <div className="text-[10px] font-extrabold uppercase">Step {s.stepNum}</div>
                            <div className="text-xs font-bold truncate">{s.label}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* STEP 1: Season Recap, Champion & Hall of Fame */}
            {step === 1 && (
                <div className="space-y-6">
                    {/* Trophy & Champions summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-slate-900/80 border border-amber-500/40 p-5 rounded-3xl space-y-2">
                            <div className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
                                <Trophy size={16} />
                                <span>Champion Franchise</span>
                            </div>
                            <div className="text-xl font-black text-white">{awards.winnerTeamName || 'Champions'}</div>
                            <div className="text-xs text-slate-400">Domestic League Title Holders</div>
                        </div>

                        <div className="bg-slate-900/80 border border-teal-500/40 p-5 rounded-3xl space-y-2">
                            <div className="text-xs font-black uppercase text-teal-400 flex items-center gap-1.5">
                                <Award size={16} />
                                <span>Player of the Season</span>
                            </div>
                            <div className="text-xl font-black text-white">{awards.playerOfSeason?.playerName || 'MVP'}</div>
                            <div className="text-xs text-teal-300 font-mono font-bold">Impact Rating: {awards.playerOfSeason?.impact} pts</div>
                        </div>

                        <div className="bg-slate-900/80 border border-cyan-500/40 p-5 rounded-3xl space-y-2">
                            <div className="text-xs font-black uppercase text-cyan-400 flex items-center gap-1.5">
                                <Zap size={16} />
                                <span>Top Run Scorer</span>
                            </div>
                            <div className="text-xl font-black text-white">{awards.bestBatter.playerName}</div>
                            <div className="text-xs text-cyan-300 font-mono font-bold">{awards.bestBatter.runs} Runs Scored</div>
                        </div>

                        <div className="bg-slate-900/80 border border-emerald-500/40 p-5 rounded-3xl space-y-2">
                            <div className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
                                <ShieldCheck size={16} />
                                <span>Top Wicket Taker</span>
                            </div>
                            <div className="text-xl font-black text-white">{awards.bestBowler.playerName}</div>
                            <div className="text-xs text-emerald-300 font-mono font-bold">{awards.bestBowler.wickets} Wickets Taken</div>
                        </div>
                    </div>

                    {/* Hall of Fame Inductions Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <Crown className="text-amber-400" size={20} />
                            <h3 className="text-lg font-black uppercase tracking-wider text-amber-400">
                                Season {gameData.currentSeason} Hall of Fame Class (4 Role Legends)
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Best Batter */}
                            <div className="bg-gradient-to-b from-amber-950/60 via-slate-900 to-slate-900 border border-amber-500/40 p-5 rounded-3xl space-y-3 shadow-lg">
                                <div className="text-[10px] font-black uppercase text-amber-400 flex items-center gap-1.5">
                                    <Zap size={14} /> Best Batter Inductee
                                </div>
                                <div className="text-lg font-black text-white">{seasonHallOfFame.bestBatter.playerName}</div>
                                <div className="text-xs text-teal-300">{seasonHallOfFame.bestBatter.teamName}</div>
                                <div className="bg-slate-950/80 p-2 rounded-xl text-center text-xs font-mono">
                                    <span className="text-white font-bold">{seasonHallOfFame.bestBatter.seasonRuns} Runs</span> (Avg {seasonHallOfFame.bestBatter.battingAverage || '-'})
                                </div>
                                <div className="text-[11px] text-slate-300 italic">
                                    "{seasonHallOfFame.bestBatter.achievementHighlight}"
                                </div>
                            </div>

                            {/* Best Bowler */}
                            <div className="bg-gradient-to-b from-cyan-950/60 via-slate-900 to-slate-900 border border-cyan-500/40 p-5 rounded-3xl space-y-3 shadow-lg">
                                <div className="text-[10px] font-black uppercase text-cyan-400 flex items-center gap-1.5">
                                    <ShieldCheck size={14} /> Best Bowler Inductee
                                </div>
                                <div className="text-lg font-black text-white">{seasonHallOfFame.bestBowler.playerName}</div>
                                <div className="text-xs text-teal-300">{seasonHallOfFame.bestBowler.teamName}</div>
                                <div className="bg-slate-950/80 p-2 rounded-xl text-center text-xs font-mono">
                                    <span className="text-cyan-400 font-bold">{seasonHallOfFame.bestBowler.seasonWickets} Wickets</span> (Econ {seasonHallOfFame.bestBowler.bowlingEconomy || '-'})
                                </div>
                                <div className="text-[11px] text-slate-300 italic">
                                    "{seasonHallOfFame.bestBowler.achievementHighlight}"
                                </div>
                            </div>

                            {/* Best All-Rounder */}
                            <div className="bg-gradient-to-b from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/40 p-5 rounded-3xl space-y-3 shadow-lg">
                                <div className="text-[10px] font-black uppercase text-emerald-400 flex items-center gap-1.5">
                                    <Flame size={14} /> Best All-Rounder Inductee
                                </div>
                                <div className="text-lg font-black text-white">{seasonHallOfFame.bestAllRounder.playerName}</div>
                                <div className="text-xs text-teal-300">{seasonHallOfFame.bestAllRounder.teamName}</div>
                                <div className="bg-slate-950/80 p-2 rounded-xl text-center text-xs font-mono">
                                    <span className="text-white font-bold">{seasonHallOfFame.bestAllRounder.seasonRuns}r</span> • <span className="text-emerald-400 font-bold">{seasonHallOfFame.bestAllRounder.seasonWickets}w</span>
                                </div>
                                <div className="text-[11px] text-slate-300 italic">
                                    "{seasonHallOfFame.bestAllRounder.achievementHighlight}"
                                </div>
                            </div>

                            {/* Best Foreign */}
                            <div className="bg-gradient-to-b from-purple-950/60 via-slate-900 to-slate-900 border border-purple-500/40 p-5 rounded-3xl space-y-3 shadow-lg">
                                <div className="text-[10px] font-black uppercase text-purple-400 flex items-center gap-1.5">
                                    <Globe size={14} /> Best Foreign Inductee
                                </div>
                                <div className="text-lg font-black text-white">{seasonHallOfFame.bestForeign.playerName}</div>
                                <div className="text-xs text-purple-300">✈️ {seasonHallOfFame.bestForeign.nationality} • {seasonHallOfFame.bestForeign.teamName}</div>
                                <div className="bg-slate-950/80 p-2 rounded-xl text-center text-xs font-mono">
                                    <span className="text-purple-300 font-bold">{seasonHallOfFame.bestForeign.evaluationScore} Impact Pts</span>
                                </div>
                                <div className="text-[11px] text-slate-300 italic">
                                    "{seasonHallOfFame.bestForeign.achievementHighlight}"
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            onClick={() => setStep(2)}
                            className="px-5 py-2.5 bg-teal-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-teal-400 transition-all"
                        >
                            <span>Next: Team of the Tournament</span>
                            <ArrowRight size={15} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 2: Team of the Tournament (Auto & User Selector) */}
            {step === 2 && (
                <div className="space-y-4">
                    <TeamOfTheSeasonSelector 
                        gameData={gameData}
                        season={gameData.currentSeason}
                        format={Format.T20}
                        savedUserTeam={userTeamOfSeason}
                        onSaveUserTeam={(team) => {
                            setUserTeamOfSeason(team);
                            showFeedback("Your Team of the Season has been saved! 🏏", "success");
                        }}
                    />

                    <div className="flex justify-between pt-4 border-t border-slate-800">
                        <button
                            onClick={() => setStep(1)}
                            className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl text-xs uppercase"
                        >
                            Back
                        </button>
                        <button
                            onClick={() => setStep(3)}
                            className="px-5 py-2.5 bg-teal-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-teal-400 transition-all"
                        >
                            <span>Next: Dynamic Skill Progression</span>
                            <ArrowRight size={15} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 3: Dynamic Skill Progression (10 Best & 10 Worst per role) */}
            {step === 3 && (
                <div className="space-y-4">
                    <SkillProgressionView 
                        gameData={gameData} 
                        summary={skillProgressionSummary} 
                    />

                    <div className="flex justify-between pt-4 border-t border-slate-800">
                        <button
                            onClick={() => setStep(2)}
                            className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl text-xs uppercase"
                        >
                            Back
                        </button>
                        <button
                            onClick={goToEndOfSeasonTransfers}
                            className="min-h-[44px] px-5 py-2.5 bg-teal-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-teal-400 transition-all cursor-pointer"
                        >
                            <span>Next: End-of-Season Transfers</span>
                            <ArrowRight size={15} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 4: End-of-Season Transfer Window (After Awards, Before Retentions) */}
            {step === 4 && (
                <div className="space-y-4">
                    <Transfers
                        gameData={gameData}
                        userTeam={userTeam || null}
                        setGameData={setGameData}
                        showFeedback={showFeedback}
                        embeddedEndOfSeason={true}
                        onCompleteEndOfSeasonWindow={() => setStep(5)}
                    />
                    <div className="flex justify-between pt-4 border-t border-slate-800">
                        <button
                            onClick={() => setStep(3)}
                            className="min-h-[44px] px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl text-xs uppercase cursor-pointer"
                        >
                            Back
                        </button>
                        <button
                            onClick={() => setStep(5)}
                            className="min-h-[44px] px-5 py-2.5 bg-teal-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-teal-400 transition-all cursor-pointer"
                        >
                            <span>Next: Squad Retentions</span>
                            <ArrowRight size={15} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 5: Squad Retentions & Releases */}
            {step === 5 && (
                <div className="space-y-4">
                    <div className="bg-gradient-to-r from-slate-900 to-teal-950/60 p-4 rounded-2xl border border-teal-500/30 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="min-w-0">
                            <h3 className="font-black text-sm uppercase tracking-wider text-white flex items-center gap-2">
                                <UserCheck size={16} className="text-teal-400 shrink-0" />
                                <span>{userTeam?.name} National Core Retentions (Max 5)</span>
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5 break-words">
                                Only <span className="text-teal-300 font-bold">5 National players</span> (including newly signed End-of-Season targets) can be retained. All Foreign and remaining players enter the Draft.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <div className="bg-slate-900 border border-teal-500/40 px-3 py-1.5 rounded-xl text-center">
                                <div className="text-[9px] text-slate-400 uppercase font-bold">Total Kept</div>
                                <div className="text-sm font-black text-teal-400">{nationalRetainedCount} / {MAX_RETAINED_NATIONAL_PLAYERS}</div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {evaluatedUserSquad.map(({ player, eval: evalRes }) => {
                            const isRetained = !player.isForeign && retainedUserIds.has(player.id);
                            return (
                                <div
                                    key={player.id}
                                    onClick={() => toggleRetention(player.id)}
                                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                        player.isForeign 
                                            ? 'bg-slate-950/40 border-slate-800/50 opacity-60' 
                                            : isRetained 
                                                ? 'bg-teal-950/50 border-teal-500/60 shadow-lg' 
                                                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                                    }`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                            player.isForeign ? 'bg-amber-500/20 text-amber-300' :
                                            isRetained ? 'bg-teal-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                                        }`}>
                                            {player.isForeign ? '✈️' : isRetained ? '✓' : evalRes.grade}
                                        </div>

                                        <div className="truncate">
                                            <div className="font-bold text-xs text-white flex items-center gap-1.5">
                                                <span className="truncate">{player.name}</span>
                                                {player.isForeign && <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded font-bold">✈️ Foreign</span>}
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                                <span>{player.role}</span> • <span>Bat {player.battingSkill} | Bowl {player.secondarySkill}</span>
                                            </div>
                                            <div className="text-[10px] text-slate-500 italic mt-0.5">
                                                {player.isForeign ? 'Must enter draft (Foreign rule)' : evalRes.reason}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <div className={`text-xs font-bold uppercase ${
                                            player.isForeign ? 'text-amber-400' : isRetained ? 'text-teal-400' : 'text-slate-500'
                                        }`}>
                                            {player.isForeign ? 'Draft' : isRetained ? 'Retained' : 'Release'}
                                        </div>
                                        <div className="text-[10px] text-slate-400 font-mono">
                                            {evalRes.score} pts
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex justify-between pt-4 border-t border-slate-800">
                        <button
                            onClick={goToEndOfSeasonTransfers}
                            className="min-h-[44px] px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl text-xs uppercase cursor-pointer"
                        >
                            Back to EOS Transfers
                        </button>
                        <button
                            onClick={() => setStep(6)}
                            className="min-h-[44px] px-5 py-2.5 bg-teal-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-teal-400 transition-all cursor-pointer"
                        >
                            <span>Next: Foreign Quotas &amp; Draft Pools</span>
                            <ArrowRight size={15} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 6: Foreign Nationality Rules & Draft Pools */}
            {step === 6 && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Nationality Expirations */}
                        <div className="bg-slate-900/80 p-5 rounded-3xl border border-slate-800 space-y-3">
                            <h4 className="font-black text-xs uppercase tracking-wider text-amber-400 flex items-center gap-2">
                                <Globe size={15} />
                                <span>Country Foreign Quotas &amp; Rules (Season {nextSeason})</span>
                            </h4>
                            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1 text-xs">
                                {countryQuotas.map(cq => (
                                    <div key={cq.country} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
                                        <div>
                                            <div className="font-bold text-white flex items-center gap-1.5">
                                                <span>{cq.country}</span>
                                                {cq.isExpired && <span className="text-[9px] bg-rose-500/20 text-rose-300 px-1 rounded font-bold">Expired</span>}
                                            </div>
                                            <div className="text-[10px] text-slate-400">{cq.notes}</div>
                                        </div>
                                        <div className={`font-mono font-black ${cq.isExpired ? 'text-rose-400' : 'text-teal-400'}`}>
                                            {cq.isExpired ? '0 / Expired' : `${cq.limit} Max`}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Draft Pools Overview */}
                        <div className="bg-slate-900/80 p-5 rounded-3xl border border-slate-800 space-y-3">
                            <h4 className="font-black text-xs uppercase tracking-wider text-teal-400 flex items-center gap-2">
                                <Users size={15} />
                                <span>Available Draft Pool for Season {nextSeason}</span>
                            </h4>

                            <div className="grid grid-cols-2 gap-2 text-center text-xs">
                                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                                    <div className="text-[10px] text-slate-400 uppercase font-bold">Total Available</div>
                                    <div className="text-xl font-black text-white">{draftPoolPreview.availableDraftPool.length}</div>
                                </div>
                                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                                    <div className="text-[10px] text-slate-400 uppercase font-bold">Foreign Pool</div>
                                    <div className="text-xl font-black text-amber-400">{draftPoolPreview.foreignPlayers.length}</div>
                                </div>
                                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                                    <div className="text-[10px] text-slate-400 uppercase font-bold">Batters / WK</div>
                                    <div className="text-xl font-black text-cyan-400">{draftPoolPreview.batters.length + draftPoolPreview.wicketKeepers.length}</div>
                                </div>
                                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                                    <div className="text-[10px] text-slate-400 uppercase font-bold">Bowlers / AR</div>
                                    <div className="text-xl font-black text-emerald-400">{draftPoolPreview.bowlers.length + draftPoolPreview.allRounders.length}</div>
                                </div>
                            </div>

                            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-[11px] text-slate-300">
                                18–{DRAFT_SQUAD_SIZE}-Player Squad &amp; PKR 200 Cr Purse rules active (18 min, 24 max). Each team builds up to {DRAFT_FOREIGN_PLAYERS} Foreign (from the 100-player shortlist) and {DRAFT_NATIONAL_PLAYERS} National players.
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                        <button
                            onClick={() => setStep(5)}
                            className="min-h-[44px] px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl text-xs uppercase cursor-pointer"
                        >
                            Back
                        </button>
                        <button
                            onClick={handleFinalizeAndProceedToDraft}
                            className="px-6 py-3 bg-gradient-to-r from-teal-400 via-amber-400 to-cyan-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-2xl active:scale-95 transition-all"
                        >
                            <span>Lock All &amp; Enter Season {nextSeason} Draft</span>
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SeasonTransitionHub;
