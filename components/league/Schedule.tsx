import React, { useState, useEffect, useMemo } from 'react';
import { GameData, Team, MatchResult, Format, Match, WorldLeagueMatch, WorldLeagueTeam } from '../../types';
import { Category, getFormatsForCategory, getCategoryForFormat, resolveMatch, getMatchRainImpact, restartTournament } from '../../utils';
import { initializeWorldLeague, resolveWorldLeagueMatch, updateWorldLeagueWithResult, WORLD_CITY_LOGOS } from '../../utils/career/worldLeague';
import { useSimulation } from '../../hooks/useSimulation';
import { CategoryTabs, FormatDropdown } from '../ui/SharedUI';
import { ConfirmModal } from '../ui/SharedUI';
import { Swords, ShieldAlert, BarChart3, CloudRain, Trophy, Users, X, Sparkles, TrendingUp, RotateCcw, Globe, Play, Film } from 'lucide-react';
import { playSFX } from '../../utils/core/coreServices';
import { BroadcastBackdrop, BroadcastTeamShield } from '../match/BroadcastGraphics';
import { getTeamVisuals } from '../../utils/match/matchHelpers';

interface ScheduleProps {
    gameData: GameData;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
    userTeam: Team | null;
    viewMatchResult: (result: MatchResult) => void;
    handleSimulateMatch?: () => void;
    handleSimulateFormat?: (f?: Format) => void;
    handleSimulateSeason?: () => void;
    handlePlayMatch?: () => void;
    handleForwardDay?: () => void;
    handleOpenSimModal?: (mode?: any) => void;
}

interface PreMatchModalProps {
    match: Match | WorldLeagueMatch;
    resolved: Match | WorldLeagueMatch;
    format: Format;
    gameData: GameData;
    onClose: () => void;
}

const PreMatchModal: React.FC<PreMatchModalProps> = ({ match, resolved, format, gameData, onClose }) => {
    const isWorldLeague = format === Format.WLT20;
    
    // Look up teams
    const teamA = isWorldLeague
        ? gameData.worldLeague?.teams.find(t => t.name.toLowerCase() === resolved.teamA.toLowerCase())
        : gameData.teams.find(t => t.name.toLowerCase() === resolved.teamA.toLowerCase());

    const teamB = isWorldLeague
        ? gameData.worldLeague?.teams.find(t => t.name.toLowerCase() === resolved.teamB.toLowerCase())
        : gameData.teams.find(t => t.name.toLowerCase() === resolved.teamB.toLowerCase());

    const standings = isWorldLeague
        ? (gameData.worldLeague?.standings || [])
        : (gameData.standings[format] || []);

    const standingA = standings.find(s => s.teamName.toLowerCase() === resolved.teamA.toLowerCase());
    const standingB = standings.find(s => s.teamName.toLowerCase() === resolved.teamB.toLowerCase());

    const teamAData = gameData.allTeamsData?.find(t => t.name.toLowerCase() === resolved.teamA.toLowerCase());
    const ground = teamAData ? gameData.grounds?.find(g => g.code === teamAData.homeGround) : gameData.grounds?.[0];

    const rainImpact = getMatchRainImpact(match.matchNumber, format, gameData.currentSeason);

    // Calculate team ratings
    const getAvgSkill = (t?: Team | WorldLeagueTeam) => {
        if (!t || !t.squad || t.squad.length === 0) return { bat: 75, bowl: 75 };
        const bat = Math.round(t.squad.reduce((acc, p) => acc + p.battingSkill, 0) / t.squad.length);
        const bowl = Math.round(t.squad.reduce((acc, p) => acc + p.secondarySkill, 0) / t.squad.length);
        return { bat, bowl };
    };

    const ratingA = getAvgSkill(teamA);
    const ratingB = getAvgSkill(teamB);

    // Key players
    const keyPlayerA = teamA?.squad?.slice().sort((a,b) => b.battingSkill - a.battingSkill)[0];
    const keyPlayerB = teamB?.squad?.slice().sort((a,b) => b.battingSkill - a.battingSkill)[0];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 animate-fadeIn">
            <div className="w-full max-w-lg bg-slate-900 border border-teal-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-100">
                {/* Header */}
                <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-cyan-950 border-b border-teal-500/30 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Swords className="w-5 h-5 text-teal-400" />
                        <h3 className="font-extrabold text-base tracking-wide text-white uppercase">Pre-Match Intelligence</h3>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
                    {/* Match Versus Card */}
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                        <div className="flex-1 text-center">
                            <p className="font-extrabold text-sm text-teal-400 truncate">{resolved.teamA}</p>
                            <span className="text-[10px] text-slate-400 font-mono">
                                Pos: #{standingA ? standings.indexOf(standingA as any) + 1 : '-'} ({standingA?.points || 0} pts)
                            </span>
                        </div>
                        <div className="px-2 py-1 bg-teal-500/20 text-teal-300 rounded font-black text-xs uppercase border border-teal-500/30">
                            VS
                        </div>
                        <div className="flex-1 text-center">
                            <p className="font-extrabold text-sm text-cyan-400 truncate">{resolved.teamB}</p>
                            <span className="text-[10px] text-slate-400 font-mono">
                                Pos: #{standingB ? standings.indexOf(standingB as any) + 1 : '-'} ({standingB?.points || 0} pts)
                            </span>
                        </div>
                    </div>

                    {/* Ground & Weather Info */}
                    <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between text-slate-300">
                            <span className="font-semibold flex items-center gap-1.5 text-teal-300">
                                <Trophy className="w-3.5 h-3.5" />
                                Venue: {ground?.name || (isWorldLeague ? `${resolved.teamA} International Arena` : 'Central Stadium')}
                            </span>
                            <span className="text-[10px] bg-slate-700 px-2 py-0.5 rounded text-slate-200">
                                {ground?.pitch || 'Balanced Sporting Pitch'}
                            </span>
                        </div>
                        
                        <div className="flex items-center justify-between pt-1 border-t border-slate-700/50">
                            <span className="flex items-center gap-1.5 text-cyan-300 font-medium">
                                <CloudRain className="w-3.5 h-3.5" />
                                Weather Forecast:
                            </span>
                            <span className={`font-bold px-2 py-0.5 rounded ${
                                rainImpact?.willRain 
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}>
                                {rainImpact?.willRain ? `☔ ${rainImpact.rainProb}% Rain Risk (DLS Active)` : '☀️ Clear Sky (0% Rain)'}
                            </span>
                        </div>
                    </div>

                    {/* Team Strength Comparison */}
                    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-3">
                        <h4 className="font-bold text-slate-300 uppercase tracking-wider text-[10px] flex items-center gap-1">
                            <BarChart3 className="w-3.5 h-3.5 text-teal-400" />
                            Squad Skill Index
                        </h4>

                        {/* Batting Rating */}
                        <div>
                            <div className="flex justify-between text-[11px] font-semibold mb-1">
                                <span>{resolved.teamA} ({ratingA.bat})</span>
                                <span className="text-slate-400">Avg Batting Skill</span>
                                <span>{resolved.teamB} ({ratingB.bat})</span>
                            </div>
                            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                                <div className="bg-teal-500 h-full" style={{ width: `${(ratingA.bat / Math.max(1, ratingA.bat + ratingB.bat)) * 100}%` }}></div>
                                <div className="bg-cyan-500 h-full" style={{ width: `${(ratingB.bat / Math.max(1, ratingA.bat + ratingB.bat)) * 100}%` }}></div>
                            </div>
                        </div>

                        {/* Bowling Rating */}
                        <div>
                            <div className="flex justify-between text-[11px] font-semibold mb-1">
                                <span>{resolved.teamA} ({ratingA.bowl})</span>
                                <span className="text-slate-400">Avg Bowling Skill</span>
                                <span>{resolved.teamB} ({ratingB.bowl})</span>
                            </div>
                            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                                <div className="bg-teal-500 h-full" style={{ width: `${(ratingA.bowl / Math.max(1, ratingA.bowl + ratingB.bowl)) * 100}%` }}></div>
                                <div className="bg-cyan-500 h-full" style={{ width: `${(ratingB.bowl / Math.max(1, ratingA.bowl + ratingB.bowl)) * 100}%` }}></div>
                            </div>
                        </div>
                    </div>

                    {/* Key Players to Watch */}
                    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2">
                        <h4 className="font-bold text-slate-300 uppercase tracking-wider text-[10px] flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                            Key Players to Watch
                        </h4>
                        <div className="grid grid-cols-2 gap-2">
                            {keyPlayerA && (
                                <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg">
                                    <span className="text-[9px] text-teal-400 font-bold block">{resolved.teamA}</span>
                                    <p className="font-extrabold text-white text-xs truncate">{keyPlayerA.name}</p>
                                    <span className="text-[10px] text-slate-400">Skill: {keyPlayerA.battingSkill} | {keyPlayerA.role}</span>
                                </div>
                            )}
                            {keyPlayerB && (
                                <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg">
                                    <span className="text-[9px] text-cyan-400 font-bold block">{resolved.teamB}</span>
                                    <p className="font-extrabold text-white text-xs truncate">{keyPlayerB.name}</p>
                                    <span className="text-[10px] text-slate-400">Skill: {keyPlayerB.battingSkill} | {keyPlayerB.role}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-3 bg-slate-950 border-t border-slate-800">
                    <button onClick={onClose} className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider transition-all">
                        Close Preview
                    </button>
                </div>
            </div>
        </div>
    );
};

const MatchItem: React.FC<{
    match: Match;
    resolved: Match;
    result?: MatchResult;
    isUserMatch: boolean;
    isNextMatch: boolean;
    userTeamName?: string;
    gameData: GameData;
    onViewResult: (result: MatchResult) => void;
    onWatchHighlights: (result: MatchResult) => void;
    onSimAndWatch?: () => void;
    onOpenPreMatch: () => void;
}> = ({ match, resolved, result, isUserMatch, isNextMatch, userTeamName, gameData, onViewResult, onWatchHighlights, onSimAndWatch, onOpenPreMatch }) => {
    const teamAVis = getTeamVisuals(resolved.teamA, gameData);
    const teamBVis = getTeamVisuals(resolved.teamB, gameData);

    return (
        <div className={`broadcast-glass broadcast-chamfer-br rounded-xl overflow-hidden text-white shadow-lg transition-all ${isNextMatch ? 'ring-2 ring-amber-400' : ''}`}>
            <div className="flex justify-between items-center px-3 py-1.5 bg-black/40 border-b border-white/15 font-broadcast text-xs uppercase tracking-widest text-fuchsia-200">
                <span className="font-extrabold">MATCH {match.matchNumber}{isNextMatch ? ' · UP NEXT' : ''}</span>
                <span>{match.date}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
                <div
                    className="px-3 py-2.5 flex items-center justify-between gap-2"
                    style={{ background: `linear-gradient(90deg, ${teamAVis.primaryColor}a6 0%, transparent 90%)` }}
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <BroadcastTeamShield teamNameOrId={resolved.teamA} gameData={gameData} size="xs" />
                        <span className={`font-broadcast text-lg font-extrabold uppercase tracking-wide truncate ${isUserMatch && resolved.teamA === userTeamName ? 'text-amber-300' : 'text-white'}`}>
                            {resolved.teamA}
                        </span>
                    </div>
                    {result && (
                        <span className="font-broadcast text-lg font-extrabold tabular-nums shrink-0">
                            {result.firstInning.teamName === resolved.teamA
                                ? `${result.firstInning.score}-${result.firstInning.wickets}`
                                : result.secondInning?.teamName === resolved.teamA
                                    ? `${result.secondInning.score}-${result.secondInning.wickets}`
                                    : ''}
                        </span>
                    )}
                </div>

                <div
                    className="px-3 py-2.5 flex items-center justify-between gap-2"
                    style={{ background: `linear-gradient(270deg, ${teamBVis.primaryColor}a6 0%, transparent 90%)` }}
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <BroadcastTeamShield teamNameOrId={resolved.teamB} gameData={gameData} size="xs" />
                        <span className={`font-broadcast text-lg font-extrabold uppercase tracking-wide truncate ${isUserMatch && resolved.teamB === userTeamName ? 'text-amber-300' : 'text-white'}`}>
                            {resolved.teamB}
                        </span>
                    </div>
                    {result && (
                        <span className="font-broadcast text-lg font-extrabold tabular-nums shrink-0">
                            {result.firstInning.teamName === resolved.teamB
                                ? `${result.firstInning.score}-${result.firstInning.wickets}`
                                : result.secondInning?.teamName === resolved.teamB
                                    ? `${result.secondInning.score}-${result.secondInning.wickets}`
                                    : ''}
                        </span>
                    )}
                </div>
            </div>

            {result ? (
                <div className="px-3 py-2 bg-black/40 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2">
                    <p className="font-broadcast text-sm font-extrabold uppercase tracking-wide text-amber-300">{result.summary}</p>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            onClick={() => onViewResult(result)}
                            className="bg-white/15 hover:bg-white/25 border border-white/25 text-white px-3 py-1 font-broadcast text-xs font-bold rounded-md transition-all uppercase tracking-wider cursor-pointer"
                        >
                            Match Summary
                        </button>
                    </div>
                </div>
            ) : (
                <div className="px-3 py-2 bg-black/35 border-t border-white/15 flex items-center justify-center gap-2">
                    <button
                        onClick={onOpenPreMatch}
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-3 py-1 font-broadcast text-xs font-bold rounded-md transition-all uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <Swords className="w-3.5 h-3.5 text-fuchsia-300" />
                        Pre-Match
                    </button>
                    {onSimAndWatch && (
                        <button
                            onClick={onSimAndWatch}
                            className="bg-gradient-to-r from-fuchsia-600 to-purple-700 hover:from-fuchsia-500 hover:to-purple-600 text-white border border-white/25 px-3 py-1 font-broadcast text-xs font-extrabold rounded-md transition-all uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                            title="Simulate and watch highlights in 2D and 3D"
                        >
                            <span>⚡ Sim &amp; Watch 2D/3D</span>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

const WorldLeagueMatchItem: React.FC<{
    match: WorldLeagueMatch;
    resolved: WorldLeagueMatch;
    isNextMatch: boolean;
    onViewResult: (result: MatchResult) => void;
    onWatchHighlights: (result: MatchResult) => void;
    onSimAndWatch?: () => void;
    onOpenPreMatch: () => void;
}> = ({ match, resolved, isNextMatch, onViewResult, onWatchHighlights, onSimAndWatch, onOpenPreMatch }) => {
    const logoA = WORLD_CITY_LOGOS[resolved.teamA];
    const logoB = WORLD_CITY_LOGOS[resolved.teamB];

    return (
        <div className={`p-3.5 rounded-xl shadow-md border transition-all ${match.result ? 'bg-white dark:bg-gray-800/60 border-slate-700/50' : 'bg-gray-100 dark:bg-slate-900/60 border-slate-800'} ${isNextMatch ? 'ring-2 ring-cyan-400' : ''}`}>
            <div className="flex justify-between items-center text-[10px] mb-1.5 text-slate-400 uppercase tracking-wider font-extrabold">
                <div className="flex items-center gap-1.5">
                    <span className="bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded font-black">{match.stage}</span>
                    {match.group && <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">{match.group}</span>}
                </div>
                <span>{match.date} • {match.matchNumber}</span>
            </div>
            <div className="flex items-center justify-between py-2 px-3 bg-slate-200/50 dark:bg-slate-950/70 rounded-xl">
                <div className="flex items-center gap-2 flex-1">
                    {logoA && <div className="w-6 h-6 shrink-0" dangerouslySetInnerHTML={{ __html: logoA }} />}
                    <span className="font-extrabold text-sm sm:text-base truncate text-slate-900 dark:text-slate-100">{resolved.teamA}</span>
                </div>
                <span className="mx-2 text-xs font-black uppercase text-slate-400">VS</span>
                <div className="flex items-center gap-2 flex-1 justify-end">
                    <span className="font-extrabold text-sm sm:text-base truncate text-slate-900 dark:text-slate-100 text-right">{resolved.teamB}</span>
                    {logoB && <div className="w-6 h-6 shrink-0" dangerouslySetInnerHTML={{ __html: logoB }} />}
                </div>
            </div>
            {match.result ? (
                <div className="text-center text-xs mt-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <p className="font-bold text-cyan-600 dark:text-cyan-400 mb-2 italic">{match.result.summary}</p>
                    <div className="flex items-center justify-center gap-2">
                        <button 
                            onClick={() => onViewResult(match.result!)}
                            className="bg-cyan-500/20 hover:bg-cyan-500 hover:text-slate-950 text-cyan-400 px-3 py-1.5 text-xs font-bold rounded-lg uppercase tracking-wider transition-all cursor-pointer"
                        >
                            Scorecard
                        </button>
                    </div>
                </div>
            ) : (
                <div className="text-center text-xs mt-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-center gap-2">
                        <button 
                            onClick={onOpenPreMatch}
                            className="bg-slate-800/80 hover:bg-slate-700 text-cyan-400 border border-cyan-500/30 px-3 py-1 text-xs font-bold rounded-lg transition-all uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            <Swords className="w-3.5 h-3.5" />
                            Pre-Match
                        </button>
                        {onSimAndWatch && (
                            <button 
                                onClick={onSimAndWatch}
                                className="bg-cyan-500/20 hover:bg-cyan-500 hover:text-slate-950 text-cyan-400 border border-cyan-500/40 px-3 py-1 text-xs font-black rounded-lg transition-all uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                            >
                                <span>⚡ Sim &amp; Watch 2D/3D</span>
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const Schedule: React.FC<ScheduleProps> = ({ 
    gameData, 
    setGameData, 
    showFeedback, 
    userTeam, 
    viewMatchResult, 
    handleSimulateMatch, 
    handleSimulateFormat, 
    handleSimulateSeason, 
    handlePlayMatch,
    handleForwardDay,
    handleOpenSimModal
}) => {
    const [category, setCategory] = useState<Category>(getCategoryForFormat(gameData.currentFormat));
    const [selectedFormat, setSelectedFormat] = useState<Format>(gameData.currentFormat);
    const [selectedPreMatch, setSelectedPreMatch] = useState<{ match: any; resolved: any } | null>(null);
    const [selectedWlGroup, setSelectedWlGroup] = useState<'ALL' | 'Group A' | 'Group B' | 'Group C' | 'Group D'>('ALL');
    const [selectedWlStage, setSelectedWlStage] = useState<'ALL' | 'Group Stage' | 'Quarter-Finals' | 'Semi-Finals' | 'Final'>('ALL');

    const { runSimulationForCurrentFormat } = useSimulation(gameData, setGameData || (() => {}));

    useEffect(() => {
        setCategory(getCategoryForFormat(gameData.currentFormat));
        setSelectedFormat(gameData.currentFormat);
    }, [gameData.currentFormat]);

    useEffect(() => {
        const formats = getFormatsForCategory(category);
        if (!formats.includes(selectedFormat)) {
            setSelectedFormat(formats[0]);
        }
    }, [category]);

    const isWorldLeague = selectedFormat === Format.WLT20;

    // Load or initialize World League state
    const wlState = useMemo(() => {
        if (!isWorldLeague) return null;
        if (gameData.worldLeague && gameData.worldLeague.teams && gameData.worldLeague.teams.length > 0) {
            return gameData.worldLeague;
        }
        return initializeWorldLeague(gameData);
    }, [gameData, isWorldLeague]);

    const schedule = gameData.schedule[selectedFormat] || [];

    const [showConfirmRestart, setShowConfirmRestart] = useState(false);

    const handleSimAndWatchFixture = (match: Match, resolved: Match) => {
        try {
            const dummyMatch = {
                matchNumber: resolved.matchNumber,
                teamA: resolved.teamA,
                teamB: resolved.teamB,
                vs: 'vs',
                date: resolved.date,
                group: match.group || 'Round-Robin'
            };
            const simResult = runSimulationForCurrentFormat(dummyMatch as any, gameData);
            if (setGameData) {
                setGameData(prev => {
                    if (!prev) return null;
                    const existing = prev.matchResults[selectedFormat] || [];
                    return {
                        ...prev,
                        matchResults: {
                            ...prev.matchResults,
                            [selectedFormat]: [...existing.filter(r => String(r.matchNumber) !== String(match.matchNumber)), simResult]
                        }
                    };
                });
            }
            viewMatchResult(simResult);
            playSFX('success');
            if (showFeedback) showFeedback(`Simulated match — scorecard ready!`, 'success');
        } catch (e) {
            console.error('Sim error:', e);
            if (showFeedback) showFeedback(`Error simulating fixture`, 'error');
        }
    };

    const handleSimAndWatchWLFixture = (match: WorldLeagueMatch, resolved: WorldLeagueMatch) => {
        if (!wlState) return;
        try {
            const dummyMatch = {
                matchNumber: resolved.matchNumber,
                teamA: resolved.teamA,
                teamB: resolved.teamB,
                vs: 'vs',
                date: resolved.date,
                group: 'Round-Robin' as const
            };
            const effectiveGameData = { ...gameData, currentFormat: 'World League' as any, worldLeague: wlState };
            const simResult = runSimulationForCurrentFormat(dummyMatch, effectiveGameData);
            if (setGameData) {
                const matchIdx = wlState.matches.findIndex(m => m.id === match.id);
                const updatedWl = updateWorldLeagueWithResult(wlState, matchIdx >= 0 ? matchIdx : wlState.currentMatchIndex, simResult);
                setGameData(prev => prev ? { ...prev, worldLeague: updatedWl } : null);
            }
            viewMatchResult(simResult);
            playSFX('success');
            if (showFeedback) showFeedback(`World League scorecard ready!`, 'success');
        } catch (e) {
            console.error('WL sim error:', e);
            if (showFeedback) showFeedback(`Error simulating fixture`, 'error');
        }
    };

    const handleRestartCurrentTournament = () => {
        if (!setGameData) return;
        playSFX('click');
        setShowConfirmRestart(true);
    };

    const confirmRestart = () => {
        if (!setGameData) return;
        setShowConfirmRestart(false);
        if (isWorldLeague) {
            const freshWl = initializeWorldLeague(gameData);
            setGameData(prev => prev ? { ...prev, worldLeague: freshWl } : null);
            playSFX('success');
            if (showFeedback) showFeedback(`World League tournament restarted successfully!`, 'success');
            return;
        }
        const updated = restartTournament(gameData, selectedFormat);
        setGameData(updated);
        playSFX('success');
        if (showFeedback) showFeedback(`${selectedFormat} tournament restarted successfully!`, 'success');
    };

    // World League Simulation Handlers
    const handleSimulateWorldLeagueSingleMatch = () => {
        if (!setGameData || !wlState) return;
        const currentMatch = wlState.matches[wlState.currentMatchIndex];
        if (!currentMatch) {
            if (showFeedback) showFeedback('World League tournament already completed!', 'success');
            return;
        }
        const resolved = resolveWorldLeagueMatch(currentMatch, wlState);
        if (resolved.teamA.includes('Winner') || resolved.teamB.includes('Winner') || resolved.teamA.includes('1st') || resolved.teamB.includes('1st') || resolved.teamA.includes('2nd') || resolved.teamB.includes('2nd')) {
            if (showFeedback) showFeedback('Knockout teams not determined yet. Complete prior stage matches.', 'error');
            return;
        }

        try {
            const dummyMatch = {
                matchNumber: resolved.matchNumber,
                teamA: resolved.teamA,
                teamB: resolved.teamB,
                vs: 'vs',
                date: resolved.date,
                group: 'Round-Robin' as const
            };

            const effectiveGameData = { ...gameData, currentFormat: 'World League' as any, worldLeague: wlState };
            const result = runSimulationForCurrentFormat(dummyMatch, effectiveGameData);

            const updatedWl = updateWorldLeagueWithResult(wlState, wlState.currentMatchIndex, result);
            setGameData(prev => prev ? { ...prev, worldLeague: updatedWl } : null);
            playSFX('success');
            if (showFeedback) showFeedback(`Match simulated: ${result.summary}`, 'success');
        } catch (e) {
            console.error('World league sim error:', e);
            if (showFeedback) showFeedback('Error during simulation', 'error');
        }
    };

    const handleSimulateWorldLeagueAllMatches = () => {
        if (!setGameData || !wlState) return;
        let currentState = { ...wlState };
        let count = 0;

        while (currentState.status !== 'completed' && currentState.currentMatchIndex < currentState.matches.length) {
            const currentMatch = currentState.matches[currentState.currentMatchIndex];
            const resolved = resolveWorldLeagueMatch(currentMatch, currentState);
            if (resolved.teamA.includes('Winner') || resolved.teamB.includes('Winner') || resolved.teamA.includes('1st') || resolved.teamB.includes('1st') || resolved.teamA.includes('2nd') || resolved.teamB.includes('2nd')) {
                break;
            }

            const dummyMatch = {
                matchNumber: resolved.matchNumber,
                teamA: resolved.teamA,
                teamB: resolved.teamB,
                vs: 'vs',
                date: resolved.date,
                group: 'Round-Robin' as const
            };

            const effectiveGameData = { ...gameData, currentFormat: 'World League' as any, worldLeague: currentState };
            const result = runSimulationForCurrentFormat(dummyMatch, effectiveGameData);

            currentState = updateWorldLeagueWithResult(currentState, currentState.currentMatchIndex, result);
            count++;
        }

        setGameData(prev => prev ? { ...prev, worldLeague: currentState } : null);
        playSFX('success');
        if (showFeedback) showFeedback(`Simulated ${count} World League matches!`, 'success');
    };

    // Filter World League matches
    const filteredWlMatches = useMemo(() => {
        if (!wlState) return [];
        return wlState.matches.filter(m => {
            if (selectedWlStage !== 'ALL' && m.stage !== selectedWlStage) return false;
            if (selectedWlGroup !== 'ALL' && m.group && m.group !== selectedWlGroup) return false;
            return true;
        });
    }, [wlState, selectedWlStage, selectedWlGroup]);

    return (
        <div className="p-3 sm:p-4 flex flex-col h-full relative">
            <BroadcastBackdrop className="rounded-xl border border-white/20 px-4 py-3 mb-3 flex justify-between items-center shadow-lg">
                <div>
                    <span className="font-broadcast text-[11px] uppercase tracking-[0.2em] text-fuchsia-300 block">
                        BROADCAST CALENDAR
                    </span>
                    <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
                        FIXTURES &amp; SCHEDULE
                    </h2>
                </div>
                {setGameData && (
                    <button
                        onClick={handleRestartCurrentTournament}
                        className="flex items-center gap-1 px-3 py-1.5 bg-black/40 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/40 rounded-lg font-broadcast text-xs uppercase tracking-wider font-extrabold transition-all active:scale-95 shadow-sm cursor-pointer"
                        title="Restart this tournament"
                    >
                        <RotateCcw size={12} />
                        <span>Restart Tournament</span>
                    </button>
                )}
            </BroadcastBackdrop>
            
            <CategoryTabs category={category} setCategory={setCategory} />
            <FormatDropdown category={category} selectedFormat={selectedFormat} setSelectedFormat={setSelectedFormat} />

            {/* World League Filters */}
            {isWorldLeague ? (
                <div className="space-y-2 my-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Stage:</span>
                        {(['ALL', 'Group Stage', 'Quarter-Finals', 'Semi-Finals', 'Final'] as const).map(stg => (
                            <button
                                key={stg}
                                onClick={() => setSelectedWlStage(stg)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase whitespace-nowrap transition-all ${selectedWlStage === stg ? 'bg-cyan-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
                            >
                                {stg}
                            </button>
                        ))}
                    </div>
                    {selectedWlStage === 'ALL' || selectedWlStage === 'Group Stage' ? (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Group:</span>
                            {(['ALL', 'Group A', 'Group B', 'Group C', 'Group D'] as const).map(grp => (
                                <button
                                    key={grp}
                                    onClick={() => setSelectedWlGroup(grp)}
                                    className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase whitespace-nowrap transition-all ${selectedWlGroup === grp ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'bg-slate-900 text-slate-400 hover:text-slate-200'}`}
                                >
                                    {grp}
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>
            ) : (
                /* Season Calendar Window Banner */
                <div className="my-2 p-2.5 rounded-xl bg-slate-900/90 border border-teal-500/30 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                        <span className="text-base">📅</span>
                        <div>
                            <span className="font-extrabold text-teal-400 uppercase tracking-wider block">
                                {selectedFormat} Season {gameData.currentSeason} Window
                            </span>
                            <span className="text-[11px] text-slate-300 font-medium">
                                {gameData.currentSeason % 2 !== 0 ? (
                                    selectedFormat === Format.T10 ? '1 April – 20 April' :
                                    selectedFormat === Format.T20 ? '8 May – 15 June' :
                                    selectedFormat === Format.ODI ? '25 June – 30 July' : '3 August – 30 September'
                                ) : (
                                    selectedFormat === Format.T10 ? '10 October – 30 October' :
                                    selectedFormat === Format.T20 ? '6 November – 15 December' :
                                    selectedFormat === Format.ODI ? '25 December – 1 February' : '5 February – 30 March'
                                )}
                            </span>
                        </div>
                    </div>
                    <span className="text-[10px] bg-teal-950 text-teal-300 font-bold px-2 py-1 rounded-md border border-teal-500/20 uppercase font-mono">
                        {gameData.currentSeason % 2 !== 0 ? 'Odd Season Schedule' : 'Even Season Schedule'}
                    </span>
                </div>
            )}

            {/* All Teams 2D & 3D Highlights Gallery Bar */}
            <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-amber-950/60 p-2.5 rounded-xl border border-teal-500/30 my-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Film className="w-4 h-4 text-amber-400" />
                    <div>
                        <span className="text-xs font-black uppercase tracking-wider text-white block">All Teams 2D &amp; 3D Highlights</span>
                        <span className="text-[10px] text-slate-400">Click any team to watch their latest match highlights reel</span>
                    </div>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                    {(isWorldLeague ? (wlState?.teams || []) : (gameData.teams || [])).map(team => {
                        const teamResults = isWorldLeague
                            ? (wlState?.matches || []).filter(m => m.result && (m.teamA.toLowerCase() === team.name.toLowerCase() || m.teamB.toLowerCase() === team.name.toLowerCase())).map(m => m.result!)
                            : (gameData.matchResults[selectedFormat] || []).filter(r => r.firstInning.teamId === team.id || r.secondInning?.teamId === team.id);
                        const latestResult = teamResults[teamResults.length - 1];

                        return (
                            <button
                                key={team.id}
                                onClick={() => {
                                    if (latestResult) {
                                        viewMatchResult(latestResult);
                                        playSFX('click');
                                    } else if (showFeedback) {
                                        showFeedback(`No completed match for ${team.name} yet. Click 'Sim & Watch 2D/3D' on their fixture below!`, 'error');
                                    }
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all flex items-center gap-1 ${latestResult ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md cursor-pointer active:scale-95' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
                                title={latestResult ? `Watch ${team.name} 2D/3D Highlights` : `${team.name} - No match played yet`}
                            >
                                <span>{team.name}</span>
                                {latestResult && <span className="text-[9px]">🎬</span>}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Simulation Action Toolbar */}
            <div className="my-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {isWorldLeague ? (
                    <>
                        <button 
                            onClick={handleSimulateWorldLeagueSingleMatch}
                            className="bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 border border-cyan-500/30 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                        >
                            <span>⚡ Sim WL Match</span>
                        </button>
                        <button 
                            onClick={handleSimulateWorldLeagueAllMatches}
                            className="bg-teal-500/10 hover:bg-teal-500 text-teal-400 hover:text-slate-950 border border-teal-500/30 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                        >
                            <span>🏆 Sim All WL</span>
                        </button>
                        {handleOpenSimModal && (
                            <button 
                                onClick={() => handleOpenSimModal(null)}
                                className="bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                            >
                                <span>⚙️ Sim Suite</span>
                            </button>
                        )}
                        {handleSimulateSeason && (
                            <button 
                                onClick={() => handleOpenSimModal ? handleOpenSimModal('SIM_SEASON') : handleSimulateSeason()}
                                className="bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                            >
                                <span>🌟 Sim Season</span>
                            </button>
                        )}
                    </>
                ) : (
                    <>
                        <button 
                            onClick={() => handleOpenSimModal ? handleOpenSimModal('TAKE_ME_TO_MY_MATCH') : (handleForwardDay ? handleForwardDay() : undefined)}
                            className="bg-gradient-to-r from-teal-600/30 to-emerald-600/30 hover:from-teal-500 hover:to-emerald-500 text-teal-300 hover:text-slate-950 border border-teal-500/40 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                            title="Fast-forwards intervening AI fixtures up to your next scheduled game"
                        >
                            <span>🎯 To My Match</span>
                        </button>

                        <button 
                            onClick={() => handleOpenSimModal ? handleOpenSimModal('SIM_1_MATCH') : (handleSimulateMatch && handleSimulateMatch())}
                            className="bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 border border-cyan-500/30 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                            title="Simulate the next fixture with immediate scorecard details"
                        >
                            <span>⚡ Sim Match</span>
                        </button>

                        <button 
                            onClick={() => handleOpenSimModal ? handleOpenSimModal('SIM_FORMAT') : (handleSimulateFormat && handleSimulateFormat(selectedFormat))}
                            className="bg-teal-500/10 hover:bg-teal-500 text-teal-400 hover:text-slate-950 border border-teal-500/30 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                            title="Simulate all remaining fixtures in active format"
                        >
                            <span>🏆 Sim Format</span>
                        </button>

                        <button 
                            onClick={() => handleOpenSimModal ? handleOpenSimModal('SIM_SEASON') : (handleSimulateSeason && handleSimulateSeason())}
                            className="bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 font-bold py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                            title="Simulate all formats across the international calendar year"
                        >
                            <span>🌟 Sim Season</span>
                        </button>
                    </>
                )}
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700">
                {isWorldLeague ? (
                    filteredWlMatches.map((match, index) => {
                        const resolved = wlState ? resolveWorldLeagueMatch(match, wlState) : match;
                        const isNextMatch = wlState?.currentMatchIndex === wlState?.matches.findIndex(m => m.id === match.id);

                        return (
                            <WorldLeagueMatchItem
                                key={match.id || index}
                                match={match}
                                resolved={resolved}
                                isNextMatch={isNextMatch}
                                onViewResult={viewMatchResult}
                                onWatchHighlights={(res) => viewMatchResult(res)}
                                onSimAndWatch={() => handleSimAndWatchWLFixture(match, resolved)}
                                onOpenPreMatch={() => setSelectedPreMatch({ match, resolved })}
                            />
                        );
                    })
                ) : (
                    schedule.map((match, index) => {
                        const resolved = resolveMatch(match, gameData, selectedFormat);
                        const result = gameData.matchResults[selectedFormat]?.find(r => String(r.matchNumber) === String(match.matchNumber));
                        const isUserMatch = !!userTeam && (resolved.teamA === userTeam.name || resolved.teamB === userTeam.name);
                        const isNextMatch = selectedFormat === gameData.currentFormat && index === gameData.currentMatchIndex[selectedFormat];
                        
                        return (
                            <MatchItem 
                                key={`${selectedFormat}-${match.matchNumber}-${index}`}
                                match={match}
                                resolved={resolved}
                                result={result}
                                isUserMatch={isUserMatch}
                                isNextMatch={isNextMatch}
                                userTeamName={userTeam?.name}
                                gameData={gameData}
                                onViewResult={viewMatchResult}
                                onWatchHighlights={(res) => viewMatchResult(res)}
                                onSimAndWatch={() => handleSimAndWatchFixture(match, resolved)}
                                onOpenPreMatch={() => setSelectedPreMatch({ match, resolved })}
                            />
                        );
                    })
                )}

                {((isWorldLeague && filteredWlMatches.length === 0) || (!isWorldLeague && schedule.length === 0)) && (
                    <div className="text-center py-10 text-gray-500">
                        No matches scheduled for this format.
                    </div>
                )}
            </div>

            {selectedPreMatch && (
                <PreMatchModal 
                    match={selectedPreMatch.match}
                    resolved={selectedPreMatch.resolved}
                    format={selectedFormat}
                    gameData={gameData}
                    onClose={() => setSelectedPreMatch(null)}
                />
            )}

            <ConfirmModal 
                isOpen={showConfirmRestart}
                title={`Restart ${isWorldLeague ? 'World League' : selectedFormat}?`}
                message={`This will reset all match fixtures, results, and league standings for ${isWorldLeague ? 'World League' : selectedFormat} back to Match Day 1.`}
                confirmText="Restart Tournament"
                icon="restart"
                onConfirm={confirmRestart}
                onCancel={() => setShowConfirmRestart(false)}
            />
        </div>
    );
};

export default Schedule;
