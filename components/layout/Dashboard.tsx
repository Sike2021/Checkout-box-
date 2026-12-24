
import React, { useState } from 'react';
import { GameData, Team, CareerScreen, Format } from '../../types';
import { Icons } from '../ui/Icons';
import { SPONSOR_THRESHOLDS, TOURNAMENT_LOGOS } from '../../data';
import { RotateCcw, Trophy, RadioTower, Newspaper, Target } from 'lucide-react';
import { restartTournament } from '../../utils';
import { playSFX } from '../../utils/core/coreServices';
import { ConfirmModal } from '../ui/SharedUI';
import { BroadcastBackdrop, BroadcastTeamShield } from '../match/BroadcastGraphics';
import { getTeamVisuals } from '../../utils/match/matchHelpers';
import { getMatchRivalryInfo, pickKeyDuelPlayers } from '../../utils/career/rivalryEngine';

interface DashboardProps {
    gameData: GameData;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
    userTeam: Team | null;
    setScreen: (screen: CareerScreen) => void;
    handlePlayMatch: () => void;
    handleForwardDay: () => void;
    handleSimulateMatch?: () => void;
    handleSimulateFormat?: (f?: Format) => void;
    handleSimulateSeason?: () => void;
    handleFormatChange?: (f: Format) => void;
    handleOpenSimModal?: (mode?: any) => void;
    optimizeAllSquads: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
    gameData, 
    setGameData, 
    showFeedback, 
    userTeam, 
    setScreen, 
    handlePlayMatch, 
    handleForwardDay, 
    handleSimulateMatch,
    handleSimulateFormat,
    handleSimulateSeason,
    handleFormatChange,
    handleOpenSimModal,
    optimizeAllSquads 
}) => {
    const [showConfirmRestart, setShowConfirmRestart] = useState(false);
    const currentSchedule = gameData.schedule[gameData.currentFormat] || [];
    const matchIndex = gameData.currentMatchIndex[gameData.currentFormat] || 0;
    const sponsorship = gameData.sponsorships?.[gameData.currentFormat];
    const popularity = gameData.popularity || 0;
    const currentThresholds = SPONSOR_THRESHOLDS[gameData.currentFormat] || {};

    const availableFormats = [
        { label: 'Premier T20', value: Format.T20 },
        { label: 'One-Day Cup', value: Format.ODI },
        { label: 'First-Class Shield', value: Format.SHIELD },
        { label: 'The 6ixty', value: Format.T10 },
    ];

    if (matchIndex >= currentSchedule.length) {
        return (
            <div className="p-6 text-center h-full flex flex-col items-center justify-center gap-4 bg-slate-900 text-white">
                <Trophy size={56} className="text-amber-400 animate-bounce" />
                <h3 className="text-2xl font-black uppercase tracking-tight">{gameData.currentFormat} Season Concluded!</h3>
                <p className="text-sm text-slate-300 max-w-xs leading-relaxed">
                    All matches for this tournament format have been completed. You can restart this tournament for a fresh season.
                </p>
                {setGameData && (
                    <button
                        onClick={() => {
                            playSFX('click');
                            setShowConfirmRestart(true);
                        }}
                        className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all text-sm uppercase tracking-wide"
                    >
                        <RotateCcw size={18} />
                        <span>Restart Tournament</span>
                    </button>
                )}

                <ConfirmModal 
                    isOpen={showConfirmRestart}
                    title={`Restart ${gameData.currentFormat}?`}
                    message={`This will reset all match fixtures, results, and league standings for ${gameData.currentFormat} back to Match Day 1.`}
                    confirmText="Restart Tournament"
                    icon="restart"
                    onConfirm={() => {
                        setShowConfirmRestart(false);
                        const updated = restartTournament(gameData, gameData.currentFormat);
                        setGameData(updated);
                        playSFX('success');
                        if (showFeedback) showFeedback(`${gameData.currentFormat} tournament restarted!`, 'success');
                    }}
                    onCancel={() => setShowConfirmRestart(false)}
                />
            </div>
        );
    }

    let nextMatch = currentSchedule[matchIndex] ? { ...currentSchedule[matchIndex] } : { id: 'm-default', group: 'Round-Robin', teamA: 'TBD', teamB: 'TBD', matchNumber: '1', date: 'Day 1' };
    if (nextMatch.group !== 'Round-Robin') {
        const standings = gameData.standings?.[gameData.currentFormat] || [];
        const getTeamName = (pos: number) => standings.length >= pos ? standings[pos - 1]?.teamName : `TBD ${pos}`;
        const resolvePlaceholder = (placeholder: string) => {
            if (['1st', '2nd', '3rd', '4th'].includes(placeholder)) {
                return getTeamName(parseInt(placeholder[0], 10));
            }
            if (placeholder.startsWith('SF')) {
                const sfMatchNumber = placeholder.split(' ')[0];
                const formatResults = gameData.matchResults?.[gameData.currentFormat] || [];
                const sfResult = formatResults.find(r => r.matchNumber === sfMatchNumber);
                if (sfResult?.winnerId) {
                    return gameData.teams.find(t => t.id === sfResult.winnerId)?.name || 'TBD';
                }
                return `Winner of ${sfMatchNumber}`;
            }
            return placeholder;
        };
        nextMatch.teamA = resolvePlaceholder(nextMatch.teamA);
        nextMatch.teamB = resolvePlaceholder(nextMatch.teamB);
    }

    // Safety fix: Case-insensitive and trimmed name comparison for user match detection
    const isUserMatch = userTeam ? (
        nextMatch.teamA.trim().toLowerCase() === userTeam.name.trim().toLowerCase() || 
        nextMatch.teamB.trim().toLowerCase() === userTeam.name.trim().toLowerCase()
    ) : false;
    
    const teamAData = gameData.allTeamsData.find(t => t.name === nextMatch.teamA);
    const homeGround = teamAData ? gameData.grounds.find(g => g.code === teamAData.homeGround) : null;

    const teamAVis = getTeamVisuals(nextMatch.teamA, gameData);
    const teamBVis = getTeamVisuals(nextMatch.teamB, gameData);
    const teamAObj = gameData.teams.find(t => t.name === nextMatch.teamA);
    const teamBObj = gameData.teams.find(t => t.name === nextMatch.teamB);
    const rivalryInfo = getMatchRivalryInfo(nextMatch.teamA, nextMatch.teamB, gameData, nextMatch.group);
    const keyDuels = pickKeyDuelPlayers(teamAObj, teamBObj);

    return (
        <div className="p-2.5 sm:p-3 space-y-2.5 relative">
            {/* Broadcast Tournament Studio Header (Compact Horizontal Layout) */}
            <BroadcastBackdrop
                className="rounded-xl border border-white/20 px-3 py-2.5 shadow-lg"
                watermarkSvg={sponsorship?.tournamentLogo || TOURNAMENT_LOGOS[0].svg}
            >
                <button
                    onClick={optimizeAllSquads}
                    className="absolute top-2.5 right-2.5 p-1.5 bg-black/40 hover:bg-black/60 rounded-lg border border-white/25 text-amber-300 hover:scale-105 active:scale-95 transition-all z-10 cursor-pointer"
                    title="Universal Optimize"
                >
                    <div className="w-3.5 h-3.5" dangerouslySetInnerHTML={{ __html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>` }} />
                </button>

                <div className="flex items-center gap-3 pr-8">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 text-white drop-shadow" dangerouslySetInnerHTML={{ __html: sponsorship?.tournamentLogo || TOURNAMENT_LOGOS[0].svg }} />
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-broadcast text-[10px] font-bold uppercase tracking-[0.18em] text-fuchsia-200 leading-none">
                            <span>S{gameData.currentSeason}</span>
                            <span className="text-white/40">·</span>
                            <span>{gameData.currentFormat}</span>
                            <span className="text-white/40">·</span>
                            <span className="text-emerald-300">
                                {gameData.currentSeason % 2 !== 0 ? (
                                    gameData.currentFormat === Format.T10 ? '1–20 Apr' :
                                    gameData.currentFormat === Format.T20 ? '8 May–15 Jun' :
                                    gameData.currentFormat === Format.ODI ? '25 Jun–30 Jul' : '3 Aug–30 Sep'
                                ) : (
                                    gameData.currentFormat === Format.T10 ? '10–30 Oct' :
                                    gameData.currentFormat === Format.T20 ? '6 Nov–15 Dec' :
                                    gameData.currentFormat === Format.ODI ? '25 Dec–1 Feb' : '5 Feb–30 Mar'
                                )}
                            </span>
                        </div>
                        {sponsorship ? (
                            <h1 className="font-broadcast text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-white drop-shadow truncate leading-tight mt-0.5">
                                {sponsorship.sponsorName} <span className="text-amber-300">{sponsorship.tournamentName}</span>
                            </h1>
                        ) : (
                            <h1 className="font-broadcast text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-white truncate leading-tight mt-0.5">{gameData.currentFormat}</h1>
                        )}
                        <p className="text-[11px] text-white/80 font-medium truncate">
                            Manager: <strong className="text-white">{userTeam?.name || 'N/A'}</strong>
                        </p>
                    </div>
                </div>
            </BroadcastBackdrop>

            {/* Next Match Broadcast Matchup Card */}
            <div className="broadcast-glass broadcast-chamfer-br rounded-xl overflow-hidden text-white">
                <div className="px-3 py-1.5 bg-black/40 border-b border-white/15 flex justify-between items-center font-broadcast text-[11px] uppercase tracking-wider">
                    <span className="text-amber-300 font-extrabold tabular-nums">
                        MATCH {matchIndex + 1} / {currentSchedule.length}
                    </span>
                    <span className="text-fuchsia-200 font-bold truncate ml-2">
                        {homeGround?.name || 'Neutral Venue'} · {nextMatch.date}
                    </span>
                </div>

                {/* Split Team Gradient Header Strips (Compact Side-by-Side) */}
                <div className="grid grid-cols-2 divide-x divide-white/15">
                    <div
                        className="px-2.5 py-2 flex items-center gap-2 min-w-0"
                        style={{ background: `linear-gradient(90deg, ${teamAVis.primaryColor}cc 0%, transparent 92%)` }}
                    >
                        <BroadcastTeamShield teamNameOrId={nextMatch.teamA} gameData={gameData} size="xs" />
                        <div className="min-w-0">
                            <span className="font-broadcast text-[9px] uppercase tracking-widest text-white/70 block leading-none">HOME</span>
                            <p className="font-broadcast text-sm sm:text-lg font-extrabold uppercase tracking-wide text-white truncate leading-tight mt-0.5">
                                {nextMatch.teamA}
                            </p>
                        </div>
                    </div>
                    <div
                        className="px-2.5 py-2 flex items-center justify-end gap-2 min-w-0"
                        style={{ background: `linear-gradient(270deg, ${teamBVis.primaryColor}cc 0%, transparent 92%)` }}
                    >
                        <div className="min-w-0 text-right">
                            <span className="font-broadcast text-[9px] uppercase tracking-widest text-white/70 block leading-none">AWAY</span>
                            <p className="font-broadcast text-sm sm:text-lg font-extrabold uppercase tracking-wide text-white truncate leading-tight mt-0.5">
                                {nextMatch.teamB}
                            </p>
                        </div>
                        <BroadcastTeamShield teamNameOrId={nextMatch.teamB} gameData={gameData} size="xs" />
                    </div>
                </div>

                {/* Derby / Rivalry / Real-Life Situation Strip */}
                {(rivalryInfo.isDerby || rivalryInfo.intensity !== 'COMPETITIVE' || (keyDuels.batterA && keyDuels.bowlerB)) && (
                    <div className="px-3 py-1.5 bg-gradient-to-r from-rose-950/85 via-[#1f0a34]/90 to-amber-950/80 border-t border-white/10 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-broadcast font-extrabold uppercase tracking-wider text-rose-300 shrink-0">
                                {rivalryInfo.isDerby ? `🔥 ${rivalryInfo.derbyTitle}` : `⚡ ${rivalryInfo.situationLabel}`}
                            </span>
                            {rivalryInfo.totalMeetings > 0 && (
                                <span className="font-mono-tab text-white/75 shrink-0">
                                    H2H {rivalryInfo.headToHeadWinsA}-{rivalryInfo.headToHeadWinsB}
                                </span>
                            )}
                        </div>
                        {keyDuels.batterA && keyDuels.bowlerB && (
                            <span className="font-broadcast font-bold uppercase tracking-wider text-amber-300 truncate">
                                Duel: {keyDuels.batterA.name.split(' ').slice(-1)[0]} vs {keyDuels.bowlerB.name.split(' ').slice(-1)[0]}
                            </span>
                        )}
                    </div>
                )}

                {/* Simulation Action Grid */}
                <div className="p-2 bg-black/35 border-t border-white/15 grid grid-cols-2 gap-1.5">
                    <button
                        onClick={handlePlayMatch}
                        className="col-span-1 bg-gradient-to-r from-amber-300 to-yellow-400 hover:from-amber-200 hover:to-yellow-300 text-slate-950 font-broadcast font-extrabold py-2 px-2.5 rounded-lg shadow-md flex items-center justify-center space-x-1 transition-all active:scale-95 text-sm uppercase tracking-wider cursor-pointer"
                        title={gameData.currentFormat === Format.SHIELD ? "First-Class matches produce tournament results directly" : "Play Live Match"}
                    >
                        <Icons.PlayMatch />
                        <span className="truncate">{gameData.currentFormat === Format.SHIELD ? 'Result' : 'Play Match'}</span>
                    </button>

                    <button
                        onClick={() => handleOpenSimModal ? handleOpenSimModal('TAKE_ME_TO_MY_MATCH') : handleForwardDay()}
                        className="col-span-1 bg-gradient-to-r from-fuchsia-600 to-purple-700 hover:from-fuchsia-500 hover:to-purple-600 text-white font-broadcast font-extrabold py-2 px-2.5 rounded-lg border border-white/25 shadow-md flex items-center justify-center space-x-1 transition-all active:scale-95 text-sm uppercase tracking-wider cursor-pointer"
                        title="Fast-forward intervening AI fixtures up to your next scheduled game"
                    >
                        <span className="truncate">🎯 To My Match</span>
                    </button>

                    <button
                        onClick={() => handleOpenSimModal ? handleOpenSimModal('SIM_1_MATCH') : (handleSimulateMatch ? handleSimulateMatch() : handleForwardDay())}
                        className="col-span-1 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-broadcast font-bold py-1.5 px-2 rounded-lg text-xs uppercase tracking-wider flex items-center justify-center space-x-1 transition-all active:scale-95 cursor-pointer"
                        title="Simulate the next fixture with immediate scorecard details"
                    >
                        <span>⚡ Sim 1 Match</span>
                    </button>

                    <button
                        onClick={() => handleOpenSimModal ? handleOpenSimModal('SIM_FORMAT') : (handleSimulateFormat && handleSimulateFormat(gameData.currentFormat))}
                        className="col-span-1 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-broadcast font-bold py-1.5 px-2 rounded-lg text-xs uppercase tracking-wider flex items-center justify-center space-x-1 transition-all active:scale-95 cursor-pointer"
                        title="Simulate all remaining fixtures in active format"
                    >
                        <span>🏆 Sim Format</span>
                    </button>

                    <button
                        onClick={() => handleOpenSimModal ? handleOpenSimModal('SIM_SEASON') : (handleSimulateSeason && handleSimulateSeason())}
                        className="col-span-1 bg-white/10 hover:bg-white/20 border border-white/20 text-amber-300 font-broadcast font-bold py-1.5 px-2 rounded-lg text-xs uppercase tracking-wider flex items-center justify-center space-x-1 transition-all active:scale-95 cursor-pointer"
                        title="Simulate all formats across the international calendar year"
                    >
                        <span>🌟 Sim Season</span>
                    </button>

                    <button
                        onClick={() => handleOpenSimModal ? handleOpenSimModal(null) : null}
                        className="col-span-1 bg-white/10 hover:bg-white/20 border border-white/20 text-fuchsia-200 font-broadcast font-bold py-1.5 px-2 rounded-lg text-xs uppercase tracking-wider flex items-center justify-center space-x-1 transition-all active:scale-95 cursor-pointer"
                    >
                        <span>⚙️ Sim Hub</span>
                    </button>
                </div>
            </div>

            {/* SIKE SHARE Live Social Feed Banner */}
            <div
                onClick={() => setScreen('SIKE_SHARE')}
                className="broadcast-studio-bg border border-white/20 hover:border-fuchsia-400/60 px-3 py-2 rounded-xl shadow-md flex items-center justify-between cursor-pointer transition-all active:scale-[0.98] group"
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-fuchsia-500 to-cyan-400 flex items-center justify-center text-slate-950 font-black shadow shrink-0">
                        <RadioTower className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <h4 className="font-broadcast text-sm sm:text-base font-extrabold uppercase tracking-wider text-white leading-none">
                                SIKE SHARE
                            </h4>
                            <span className="font-broadcast text-[10px] font-bold uppercase tracking-widest text-fuchsia-300">
                                · SOCIAL PULSE
                            </span>
                        </div>
                        <p className="text-[11px] text-white/75 truncate max-w-[220px] sm:max-w-sm mt-0.5">
                            {gameData.sikeShareData?.posts?.[0]?.content || "Followers, Fan Polls & Viral Cricket Moments"}
                        </p>
                    </div>
                </div>
                <div className="bg-white/15 border border-white/25 text-white px-2 py-1 rounded-lg text-xs font-bold group-hover:translate-x-0.5 transition-transform shrink-0">
                    →
                </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
                 <button onClick={() => setScreen('LINEUPS')} className="bg-white dark:bg-gray-800/60 p-2 rounded-xl shadow-sm flex flex-col items-center justify-center space-y-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-center group active:scale-95 cursor-pointer">
                    <div className="group-hover:scale-110 transition-transform"><Icons.Lineups /></div>
                    <span className="font-semibold text-[10px] sm:text-[11px] truncate w-full">Lineups</span>
                </button>
                 <button onClick={() => setScreen('PLAYER_DATABASE')} className="bg-white dark:bg-gray-800/60 p-2 rounded-xl shadow-sm flex flex-col items-center justify-center space-y-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-center group active:scale-95 cursor-pointer">
                    <div className="group-hover:scale-110 transition-transform"><Icons.Database /></div>
                    <span className="font-semibold text-[10px] sm:text-[11px] truncate w-full">Database</span>
                </button>
                 <button onClick={() => setScreen('EDITOR')} className="bg-white dark:bg-gray-800/60 p-2 rounded-xl shadow-sm flex flex-col items-center justify-center space-y-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-center group active:scale-95 cursor-pointer">
                    <div className="group-hover:scale-110 transition-transform"><Icons.Editor /></div>
                    <span className="font-semibold text-[10px] sm:text-[11px] truncate w-full">Editor</span>
                </button>
                <button onClick={() => setScreen('TRANSFERS')} className="bg-white dark:bg-gray-800/60 p-2 rounded-xl shadow-sm flex flex-col items-center justify-center space-y-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-center group active:scale-95 cursor-pointer">
                    <div className="group-hover:scale-110 transition-transform"><Icons.Transfers /></div>
                    <span className="font-semibold text-[10px] sm:text-[11px] truncate w-full">Transfers</span>
                </button>
                 <button onClick={() => setScreen('LEAGUES')} className="bg-white dark:bg-gray-800/60 p-2 rounded-xl shadow-sm flex flex-col items-center justify-center space-y-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-center group active:scale-95 cursor-pointer">
                    <div className="group-hover:scale-110 transition-transform"><Icons.Leagues /></div>
                    <span className="font-semibold text-[10px] sm:text-[11px] truncate w-full">Leagues</span>
                </button>
                 <button onClick={() => setScreen('NEWS')} className="bg-white dark:bg-gray-800/60 p-2 rounded-xl shadow-sm flex flex-col items-center justify-center space-y-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-center group active:scale-95 cursor-pointer">
                    <Newspaper className="w-5 h-5 text-teal-400 group-hover:scale-110 transition-transform" />
                    <span className="font-semibold text-[10px] sm:text-[11px] truncate w-full">News</span>
                </button>
                <button onClick={() => setScreen('COMPARISON')} className="bg-white dark:bg-gray-800/60 p-2 rounded-xl shadow-sm flex flex-col items-center justify-center space-y-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-center group active:scale-95 cursor-pointer">
                    <div className="group-hover:scale-110 transition-transform"><Icons.Compare /></div>
                    <span className="font-semibold text-[10px] sm:text-[11px] truncate w-full">Compare</span>
                </button>
            </div>
        </div>
    );
};

export default Dashboard;
