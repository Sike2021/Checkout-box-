import React, { useState, useMemo } from 'react';
import { GameData, Format, Player } from '../../types';
import { getRoleFullName, getRoleColor } from '../../utils';
import {
    MAX_RETAINED_NATIONAL_PLAYERS,
    MAX_RETAINED_FOREIGN_PLAYERS,
} from '../../data';
import { MatchCelebration3D } from './MatchCelebration3D';
import { PressConferenceModal } from '../social/PressConferenceModal';
import { getTeamVisuals } from '../../utils/match/matchHelpers';
import { Trophy, Sparkles, ChevronRight, UserCheck, AlertCircle, Ban, Mic } from 'lucide-react';

interface EndOfFormatScreenProps {
    gameData: GameData;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
    handleFormatChange: (newFormat: Format) => void;
    handleEndSeason: (retainedPlayers: Player[]) => void;
    onNavigateToScreen?: (screen: any) => void;
}

const EndOfFormatScreen: React.FC<EndOfFormatScreenProps> = ({
    gameData,
    setGameData,
    showFeedback,
    handleFormatChange,
    handleEndSeason,
    onNavigateToScreen,
}) => {
    const [view, setView] = useState<'awards' | 'retention'>('awards');
    const [retainedIds, setRetainedIds] = useState<Set<string>>(new Set());
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [showTrophyPresser, setShowTrophyPresser] = useState(false);

    const userTeam = useMemo(() => gameData.teams.find(t => t.id === gameData.userTeamId), [gameData]);
    const lastAward = gameData.awardsHistory[gameData.awardsHistory.length - 1];
    const winnerTeam = useMemo(
        () => gameData.teams.find(t => t.id === lastAward?.winnerTeamId || t.name === lastAward?.winnerTeamName),
        [gameData.teams, lastAward?.winnerTeamId, lastAward?.winnerTeamName]
    );
    const winnerVis = getTeamVisuals(winnerTeam?.id || lastAward?.winnerTeamName || gameData.userTeamId, gameData);
    const winnerKit = winnerTeam?.kit || {
        primaryColor: winnerVis.primaryColor,
        secondaryColor: winnerVis.secondaryColor,
        accentColor: '#fbbf24',
        trousersColor: '#0f172a',
        padsColor: '#f8fafc',
        helmetColor: winnerVis.primaryColor,
        capColor: winnerVis.primaryColor,
        pattern: 'stripes' as const,
        brandId: 'sike_sports',
    };

    const formatsOrder = [
        Format.T10, Format.T20, Format.ODI, Format.SHIELD
    ];

    const currentIdx = formatsOrder.indexOf(gameData.currentFormat);
    const nextFormat = currentIdx !== -1 && currentIdx < formatsOrder.length - 1 ? formatsOrder[currentIdx + 1] : null;

    // Standard Retention Players (National Only, Max 5)
    const retainedPlayersList = useMemo(() => {
        return userTeam?.squad.filter(p => !p.isForeign && retainedIds.has(p.id)) || [];
    }, [userTeam, retainedIds]);

    const nationalCount = retainedPlayersList.length;

    const toggleRetention = (id: string) => {
        const player = userTeam?.squad.find(p => p.id === id);
        if (!player) return;
        setErrorMessage(null);

        if (player.isForeign) {
            setErrorMessage(`Foreign players cannot be retained! All foreign players must enter the Draft pool.`);
            return;
        }

        setRetainedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                if (nationalCount >= MAX_RETAINED_NATIONAL_PLAYERS) {
                    setErrorMessage(`Maximum ${MAX_RETAINED_NATIONAL_PLAYERS} national players can be retained! All others will enter the Draft.`);
                    return prev;
                }
                next.add(id);
            }
            return next;
        });
    };

    const finalizeSeason = () => {
        const finalRetained = userTeam?.squad.filter(p => !p.isForeign && retainedIds.has(p.id)) || [];
        handleEndSeason(finalRetained);
    };

    if (view === 'retention') {
        return (
            <div className="p-3 sm:p-4 md:p-6 bg-slate-950 text-white flex-1 min-h-0 h-full android-scroll pb-24 space-y-5">
                <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-slate-950 p-5 rounded-3xl border border-teal-500/30 shadow-2xl space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                            <div className="flex items-center gap-2 text-xs font-black uppercase text-teal-400 tracking-widest">
                                <Sparkles size={16} />
                                <span>Pre-Season Retentions • Season {gameData.currentSeason + 1}</span>
                            </div>
                            <h2 className="text-2xl font-black uppercase tracking-tight text-white mt-1">
                                National Core Retentions (Max 5)
                            </h2>
                            <p className="text-xs text-slate-400">
                                Only <span className="text-teal-300 font-bold">5 National players</span> can be retained. All Foreign players and remaining Domestic players enter the Draft.
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="bg-slate-900 border border-teal-500/40 px-3 py-2 rounded-2xl text-center">
                                <div className="text-[10px] text-slate-400 font-bold uppercase">Total Kept</div>
                                <div className="text-base font-black text-teal-400">{retainedPlayersList.length} / {MAX_RETAINED_NATIONAL_PLAYERS}</div>
                            </div>
                            <div className="bg-slate-900 border border-amber-500/40 px-3 py-2 rounded-2xl text-center opacity-75">
                                <div className="text-[10px] text-slate-400 font-bold uppercase">✈️ Foreign</div>
                                <div className="text-xs font-black text-amber-400 mt-1">All in Draft (0/{MAX_RETAINED_FOREIGN_PLAYERS})</div>
                            </div>
                            <div className="bg-slate-900 border border-cyan-500/40 px-3 py-2 rounded-2xl text-center">
                                <div className="text-[10px] text-slate-400 font-bold uppercase">🏠 National</div>
                                <div className="text-base font-black text-cyan-400">{nationalCount} / {MAX_RETAINED_NATIONAL_PLAYERS}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {errorMessage && (
                    <div className="bg-red-950/60 border border-red-500/50 p-3 rounded-2xl text-xs text-red-200 flex items-center gap-2 font-mono">
                        <AlertCircle size={16} className="text-red-400 shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                )}

                <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <UserCheck size={16} className="text-teal-400" />
                            <span>Select Up to 5 National Players from {userTeam?.name} Squad</span>
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto pr-1">
                        {userTeam?.squad.map(p => {
                            const isForeign = p.isForeign;
                            const isRetained = !isForeign && retainedIds.has(p.id);
                            const topSkill = Math.max(p.battingSkill, p.secondarySkill);

                            return (
                                <div
                                    key={p.id}
                                    onClick={() => toggleRetention(p.id)}
                                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                                        isForeign
                                            ? 'bg-slate-900/40 border-slate-800/80 text-slate-500 opacity-60 hover:opacity-80'
                                            : isRetained
                                                ? 'bg-teal-950/60 border-teal-400 text-white shadow-lg'
                                                : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                                    }`}
                                >
                                    <div>
                                        <div className="font-bold text-sm flex items-center gap-1.5">
                                            <span className={isForeign ? 'text-slate-400' : 'text-white'}>{p.name}</span>
                                            {isForeign ? (
                                                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-extrabold flex items-center gap-1">
                                                    ✈️ Foreign • Draft Pool
                                                </span>
                                            ) : (
                                                <span className="text-[9px] bg-cyan-500/20 text-cyan-300 px-1 py-0.2 rounded font-extrabold">🏠 National</span>
                                            )}
                                        </div>
                                        <div className={`text-[10px] font-semibold ${isForeign ? 'text-slate-500' : getRoleColor(p.role)}`}>
                                            {getRoleFullName(p.role)} • Rating {topSkill} {p.nationality ? `(${p.nationality})` : ''}
                                        </div>
                                    </div>

                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                                        isForeign
                                            ? 'bg-slate-800 text-slate-500'
                                            : isRetained
                                                ? 'bg-teal-400 text-slate-950'
                                                : 'bg-slate-800 text-slate-400'
                                    }`}>
                                        {isForeign ? <Ban size={12} /> : isRetained ? '✓' : '+'}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <button
                    onClick={finalizeSeason}
                    className="w-full bg-gradient-to-r from-teal-400 to-emerald-400 py-4 rounded-2xl text-slate-950 font-black text-sm uppercase tracking-wider shadow-2xl hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                    <span>Confirm Retentions ({nationalCount}/5) & Enter Season {gameData.currentSeason + 1} Draft</span>
                    <ChevronRight size={18} />
                </button>
            </div>
        );
    }

    return (
        <div className="p-3 sm:p-4 md:p-6 text-center flex flex-col justify-between flex-1 min-h-0 h-full android-scroll pb-24 bg-slate-950 text-white space-y-6">
            <div className="space-y-5 max-w-4xl mx-auto w-full">
                <div className="space-y-2">
                    <div className="text-xs font-black uppercase text-teal-400 tracking-widest flex items-center justify-center gap-2">
                        <Trophy size={18} className="text-amber-400" />
                        <span>Tournament Concluded</span>
                    </div>
                    <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white">
                        {lastAward?.format || gameData.currentFormat} Champions & Awards
                    </h2>
                </div>

                {/* 3D Trophy Lift & Stadium Fireworks Celebration */}
                <div className="h-64 sm:h-80 w-full rounded-3xl overflow-hidden border-2 border-amber-400/40 shadow-2xl">
                    <MatchCelebration3D
                        winningTeamName={lastAward?.winnerTeamName || userTeam?.name || 'Champions'}
                        winningKit={winnerKit}
                        trophyTitle={`${lastAward?.format || gameData.currentFormat} Champions Trophy`}
                        marginText={`Season ${gameData.currentSeason} Champions`}
                        motmName={lastAward?.playerOfSeason?.playerName}
                        isTrophyWin={true}
                    />
                </div>

                <div className="bg-gradient-to-b from-amber-500/20 to-slate-900 border-2 border-amber-500/40 rounded-3xl p-5 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-center sm:text-left">
                        <p className="text-xs font-black uppercase tracking-widest text-amber-300">Champions Trophy</p>
                        <p className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
                            {lastAward?.winnerTeamName || 'TBD'}
                        </p>
                    </div>
                    {setGameData && (
                        <button
                            type="button"
                            onClick={() => setShowTrophyPresser(true)}
                            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shrink-0 shadow-lg"
                        >
                            <Mic size={15} />
                            <span>Hold Championship Press Conference</span>
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-slate-900/90 border border-blue-500/40 rounded-2xl p-4 space-y-1 text-center shadow-lg">
                        <p className="font-black text-blue-400 text-xs uppercase">Orange Cap (Top Batter)</p>
                        <p className="font-bold text-white truncate text-sm">{lastAward?.bestBatter?.playerName || 'N/A'}</p>
                        <p className="text-2xl font-black text-white">{lastAward?.bestBatter?.runs ?? 0} Runs</p>
                    </div>

                    <div className="bg-slate-900/90 border border-purple-500/40 rounded-2xl p-4 space-y-1 text-center shadow-lg">
                        <p className="font-black text-purple-400 text-xs uppercase">Purple Cap (Top Bowler)</p>
                        <p className="font-bold text-white truncate text-sm">{lastAward?.bestBowler?.playerName || 'N/A'}</p>
                        <p className="text-2xl font-black text-white">{lastAward?.bestBowler?.wickets ?? 0} Wickets</p>
                    </div>

                    <div className="bg-slate-900/90 border border-orange-500/40 rounded-2xl p-4 space-y-1 text-center shadow-lg">
                        <p className="font-black text-orange-400 text-xs uppercase">Power Hitter Award</p>
                        <p className="font-bold text-white truncate text-sm">{lastAward?.powerHitter?.playerName || 'N/A'}</p>
                        <p className="text-2xl font-black text-white">{lastAward?.powerHitter?.sixes ?? 0} Sixes</p>
                    </div>

                    <div className="bg-slate-900/90 border border-teal-500/40 rounded-2xl p-4 space-y-1 text-center shadow-lg">
                        <p className="font-black text-teal-400 text-xs uppercase">Tournament MVP</p>
                        <p className="font-bold text-white truncate text-sm">{lastAward?.playerOfSeason?.playerName || 'N/A'}</p>
                        <p className="text-2xl font-black text-white">{lastAward?.playerOfSeason?.impact ?? 0} Pts</p>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto w-full pt-4">
                {nextFormat ? (
                    <button
                        onClick={() => handleFormatChange(nextFormat)}
                        className="w-full min-h-[48px] bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 font-black py-4 px-8 text-base rounded-2xl shadow-xl uppercase tracking-wider hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <span>Proceed to Next Tournament: {nextFormat}</span>
                        <ChevronRight size={20} />
                    </button>
                ) : (
                    <button
                        onClick={() => {
                            if (onNavigateToScreen) onNavigateToScreen('SEASON_TRANSITION');
                            else setView('retention');
                        }}
                        className="w-full min-h-[48px] bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 font-black py-3.5 px-6 text-sm sm:text-base rounded-2xl shadow-xl uppercase tracking-wider hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <span>Proceed to Season Wrap, End-of-Season Transfers &amp; Retentions</span>
                        <ChevronRight size={20} />
                    </button>
                )}
            </div>

            {setGameData && (
                <PressConferenceModal
                    isOpen={showTrophyPresser}
                    topic="TROPHY_WIN"
                    contextSummary={`${lastAward?.winnerTeamName || userTeam?.name} won ${lastAward?.format || gameData.currentFormat} Season ${gameData.currentSeason}. MVP: ${lastAward?.playerOfSeason?.playerName || 'Star'}.`}
                    gameData={gameData}
                    setGameData={setGameData}
                    onFeedback={showFeedback}
                    onClose={() => setShowTrophyPresser(false)}
                />
            )}
        </div>
    );
};

export default EndOfFormatScreen;
