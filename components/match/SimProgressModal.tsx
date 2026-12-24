import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { GameData, Format, Match, MatchResult, Team, Player } from '../../types';
import { resolveMatch } from '../../utils';
import { useSimulation } from '../../hooks/useSimulation';
import { playSFX } from '../../utils/core/coreServices';
import { processMatchSikeShareUpdate, initSikeShareData } from '../../utils/social/socialEngine';
import { 
    FastForward, 
    Zap, 
    Trophy, 
    Calendar, 
    Play, 
    Pause, 
    RotateCcw, 
    CheckCircle2, 
    X, 
    ExternalLink, 
    Award, 
    ChevronRight, 
    Swords, 
    Sparkles, 
    Flame, 
    Gauge, 
    ArrowRight,
    Compass,
    SlidersHorizontal,
    Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type SimMode = 'TAKE_ME_TO_MY_MATCH' | 'SIM_1_MATCH' | 'SIM_FORMAT' | 'SIM_SEASON';

interface SimProgressModalProps {
    isOpen: boolean;
    onClose: () => void;
    gameData: GameData;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    userTeam: Team | null;
    initialMode?: SimMode | null;
    onViewResult?: (result: MatchResult) => void;
    onPlayMatch?: () => void;
    onNavigateToScreen?: (screen: any) => void;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
}

interface TickerItem {
    id: string;
    matchNumber: string | number;
    format: Format;
    teamA: string;
    teamB: string;
    scoreA: string;
    scoreB: string;
    summary: string;
    winnerId: string | null;
    motmName?: string;
    motmSummary?: string;
    result: MatchResult;
}

export const SimProgressModal: React.FC<SimProgressModalProps> = ({
    isOpen,
    onClose,
    gameData,
    setGameData,
    userTeam,
    initialMode = null,
    onViewResult,
    onPlayMatch,
    onNavigateToScreen,
    showFeedback
}) => {
    const [selectedMode, setSelectedMode] = useState<SimMode | null>(initialMode);
    const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
    const [progress, setProgress] = useState(0); // 0 - 100
    const [completedMatches, setCompletedMatches] = useState(0);
    const [totalMatches, setTotalMatches] = useState(0);
    const [simSpeed, setSimSpeed] = useState<'normal' | 'fast' | 'instant'>('fast');
    const [tickerFeed, setTickerFeed] = useState<TickerItem[]>([]);
    const [singleMatchResult, setSingleMatchResult] = useState<MatchResult | null>(null);
    const [activeSimFormat, setActiveSimFormat] = useState<Format>(gameData.currentFormat);
    const [seasonFormatCounts, setSeasonFormatCounts] = useState<Record<Format, { done: number; total: number }>>({
        [Format.T10]: { done: 0, total: 0 },
        [Format.T20]: { done: 0, total: 0 },
        [Format.ODI]: { done: 0, total: 0 },
        [Format.SHIELD]: { done: 0, total: 0 },
        [Format.WLT20]: { done: 0, total: 0 }
    });

    const isRunningRef = useRef(false);
    const isPausedRef = useRef(false);
    const shouldStopRef = useRef(false);
    const tickerScrollRef = useRef<HTMLDivElement>(null);

    const { runSimulationForCurrentFormat, updateStatsFromMatch } = useSimulation(gameData, setGameData);

    // Synchronize initial mode when opened
    useEffect(() => {
        if (isOpen) {
            setSelectedMode(initialMode || null);
            setStatus('idle');
            setProgress(0);
            setCompletedMatches(0);
            setTotalMatches(0);
            setTickerFeed([]);
            setSingleMatchResult(null);
            isRunningRef.current = false;
            isPausedRef.current = false;
            shouldStopRef.current = false;

            // Auto-run if opened with an explicit initial mode
            if (initialMode) {
                setTimeout(() => {
                    startSimulation(initialMode);
                }, 100);
            }
        }
    }, [isOpen, initialMode]);

    // Auto-scroll ticker to bottom on new items
    useEffect(() => {
        if (tickerScrollRef.current) {
            tickerScrollRef.current.scrollTop = tickerScrollRef.current.scrollHeight;
        }
    }, [tickerFeed]);

    // Helpers to inspect matches
    const isMatchForUser = useCallback((m: Match, teamName?: string) => {
        if (!teamName) return false;
        const normUser = teamName.trim().toLowerCase();
        return (
            m.teamA.trim().toLowerCase() === normUser || 
            m.teamB.trim().toLowerCase() === normUser
        );
    }, []);

    // Calculate how many AI matches are intervening before next user match
    const upcomingUserMatchInfo = useMemo(() => {
        if (!userTeam) return null;
        const schedule = gameData.schedule[gameData.currentFormat] || [];
        const currentIndex = gameData.currentMatchIndex[gameData.currentFormat] || 0;
        
        let interveningCount = 0;
        let targetIndex = -1;
        let targetMatch: Match | null = null;

        for (let i = currentIndex; i < schedule.length; i++) {
            const m = schedule[i];
            const resolved = resolveMatch(m, gameData, gameData.currentFormat);
            if (isMatchForUser(resolved, userTeam.name)) {
                targetIndex = i;
                targetMatch = resolved;
                break;
            }
            interveningCount++;
        }

        return {
            interveningCount,
            targetIndex,
            targetMatch,
            isUserMatchNext: targetIndex === currentIndex,
            hasUpcomingMatch: targetIndex !== -1
        };
    }, [gameData, userTeam, isMatchForUser]);

    // Remaining matches in current format
    const formatRemainingCount = useMemo(() => {
        const schedule = gameData.schedule[gameData.currentFormat] || [];
        const currentIndex = gameData.currentMatchIndex[gameData.currentFormat] || 0;
        return Math.max(0, schedule.length - currentIndex);
    }, [gameData]);

    // Remaining matches across entire season
    const seasonRemainingCount = useMemo(() => {
        const formats = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];
        return formats.reduce((acc, f) => {
            const s = gameData.schedule[f] || [];
            const idx = gameData.currentMatchIndex[f] || 0;
            return acc + Math.max(0, s.length - idx);
        }, 0);
    }, [gameData]);

    // Delay helper based on simSpeed
    const getDelayMs = (speed: 'normal' | 'fast' | 'instant') => {
        switch (speed) {
            case 'normal': return 160;
            case 'fast': return 35;
            case 'instant': return 0;
        }
    };

    // Format single ticker item
    const makeTickerItem = (result: MatchResult, format: Format): TickerItem => {
        const scoreA = `${result.firstInning.score}/${result.firstInning.wickets} (${result.firstInning.overs})`;
        const scoreB = `${result.secondInning.score}/${result.secondInning.wickets} (${result.secondInning.overs})`;
        return {
            id: `${format}-${result.matchNumber}-${Date.now()}-${Math.random()}`,
            matchNumber: result.matchNumber,
            format,
            teamA: result.firstInning.teamName,
            teamB: result.secondInning.teamName,
            scoreA,
            scoreB,
            summary: result.summary,
            winnerId: result.winnerId,
            motmName: result.manOfTheMatch?.playerName,
            motmSummary: result.manOfTheMatch?.summary,
            result
        };
    };

    // START SIMULATION RUNNER
    const startSimulation = async (mode: SimMode) => {
        if (isRunningRef.current) return;
        
        setSelectedMode(mode);
        setStatus('running');
        isRunningRef.current = true;
        isPausedRef.current = false;
        shouldStopRef.current = false;
        setTickerFeed([]);
        setProgress(0);
        setCompletedMatches(0);

        let workingData = JSON.parse(JSON.stringify(gameData)) as GameData;
        const speed = simSpeed;

        try {
            if (mode === 'SIM_1_MATCH') {
                const currentFormat = workingData.currentFormat;
                const schedule = workingData.schedule[currentFormat] || [];
                const currentIndex = workingData.currentMatchIndex[currentFormat] || 0;

                if (currentIndex >= schedule.length) {
                    if (showFeedback) showFeedback(`All matches in ${currentFormat} already concluded!`, 'error');
                    setStatus('idle');
                    isRunningRef.current = false;
                    return;
                }

                setTotalMatches(1);
                setProgress(20);

                let matchToSim = JSON.parse(JSON.stringify(schedule[currentIndex]));
                matchToSim = resolveMatch(matchToSim, workingData, currentFormat);

                if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') {
                    if (showFeedback) showFeedback('Knockout teams not determined yet. Waiting for preceding matches.', 'error');
                    setStatus('idle');
                    isRunningRef.current = false;
                    return;
                }

                if (speed !== 'instant') {
                    await new Promise(r => setTimeout(r, 120));
                }

                const result = runSimulationForCurrentFormat(matchToSim, workingData);
                workingData = updateStatsFromMatch(result, currentFormat, workingData);
                workingData.currentMatchIndex[currentFormat]++;

                const tickerItem = makeTickerItem(result, currentFormat);
                setTickerFeed([tickerItem]);
                setSingleMatchResult(result);
                setCompletedMatches(1);
                setProgress(100);

                // Update Sike Share
                processMatchSikeShareUpdate(result, workingData).then(sikeDiff => {
                    setGameData(prev => {
                        if (!prev) return null;
                        const currSike = prev.sikeShareData || initSikeShareData(prev);
                        return {
                            ...prev,
                            sikeShareData: {
                                ...currSike,
                                ...sikeDiff,
                                posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                            }
                        };
                    });
                });

                setGameData(workingData);
                playSFX('success');
                setStatus('completed');
                isRunningRef.current = false;
                return;
            }

            if (mode === 'TAKE_ME_TO_MY_MATCH') {
                const currentFormat = workingData.currentFormat;
                const schedule = workingData.schedule[currentFormat] || [];
                let currentIndex = workingData.currentMatchIndex[currentFormat] || 0;
                
                // Count intervening matches
                let countToSim = 0;
                for (let i = currentIndex; i < schedule.length; i++) {
                    const resolved = resolveMatch(schedule[i], workingData, currentFormat);
                    if (isMatchForUser(resolved, userTeam?.name)) break;
                    countToSim++;
                }

                if (countToSim === 0) {
                    setProgress(100);
                    setTotalMatches(0);
                    setCompletedMatches(0);
                    setStatus('completed');
                    isRunningRef.current = false;
                    playSFX('click');
                    return;
                }

                setTotalMatches(countToSim);
                let done = 0;
                let lastResult: MatchResult | null = null;

                while (currentIndex < schedule.length && !shouldStopRef.current) {
                    // Check pause
                    while (isPausedRef.current && !shouldStopRef.current) {
                        await new Promise(r => setTimeout(r, 100));
                    }
                    if (shouldStopRef.current) break;

                    let matchToSim = JSON.parse(JSON.stringify(schedule[currentIndex]));
                    matchToSim = resolveMatch(matchToSim, workingData, currentFormat);

                    if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') break;

                    // Stop if we hit the user match!
                    if (isMatchForUser(matchToSim, userTeam?.name)) {
                        break;
                    }

                    const result = runSimulationForCurrentFormat(matchToSim, workingData);
                    workingData = updateStatsFromMatch(result, currentFormat, workingData);
                    workingData.currentMatchIndex[currentFormat]++;
                    currentIndex++;
                    done++;
                    lastResult = result;

                    const tickerItem = makeTickerItem(result, currentFormat);
                    setTickerFeed(prev => [...prev.slice(-40), tickerItem]);
                    setCompletedMatches(done);
                    setProgress(Math.min(100, Math.round((done / countToSim) * 100)));

                    const delay = getDelayMs(simSpeed);
                    if (delay > 0) {
                        playSFX('click');
                        await new Promise(r => setTimeout(r, delay));
                    }
                }

                if (lastResult) {
                    processMatchSikeShareUpdate(lastResult, workingData).then(sikeDiff => {
                        setGameData(prev => {
                            if (!prev) return null;
                            const currSike = prev.sikeShareData || initSikeShareData(prev);
                            return {
                                ...prev,
                                sikeShareData: {
                                    ...currSike,
                                    ...sikeDiff,
                                    posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                                }
                            };
                        });
                    });
                }

                setGameData(workingData);
                playSFX('success');
                setStatus('completed');
                isRunningRef.current = false;
                return;
            }

            if (mode === 'SIM_FORMAT') {
                const formatToSim = workingData.currentFormat;
                setActiveSimFormat(formatToSim);
                const schedule = workingData.schedule[formatToSim] || [];
                let currentIndex = workingData.currentMatchIndex[formatToSim] || 0;
                const matchesRemaining = Math.max(0, schedule.length - currentIndex);

                if (matchesRemaining === 0) {
                    if (showFeedback) showFeedback(`Format ${formatToSim} already concluded!`, 'error');
                    setStatus('idle');
                    isRunningRef.current = false;
                    return;
                }

                setTotalMatches(matchesRemaining);
                let done = 0;
                let lastResult: MatchResult | null = null;

                while (currentIndex < schedule.length && !shouldStopRef.current) {
                    while (isPausedRef.current && !shouldStopRef.current) {
                        await new Promise(r => setTimeout(r, 100));
                    }
                    if (shouldStopRef.current) break;

                    let matchToSim = JSON.parse(JSON.stringify(schedule[currentIndex]));
                    matchToSim = resolveMatch(matchToSim, workingData, formatToSim);

                    if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') break;

                    const result = runSimulationForCurrentFormat(matchToSim, workingData);
                    workingData = updateStatsFromMatch(result, formatToSim, workingData);
                    workingData.currentMatchIndex[formatToSim]++;
                    currentIndex++;
                    done++;
                    lastResult = result;

                    const tickerItem = makeTickerItem(result, formatToSim);
                    setTickerFeed(prev => [...prev.slice(-50), tickerItem]);
                    setCompletedMatches(done);
                    setProgress(Math.min(100, Math.round((done / matchesRemaining) * 100)));

                    const delay = getDelayMs(simSpeed);
                    if (delay > 0) {
                        playSFX('click');
                        await new Promise(r => setTimeout(r, delay));
                    }
                }

                if (lastResult) {
                    processMatchSikeShareUpdate(lastResult, workingData).then(sikeDiff => {
                        setGameData(prev => {
                            if (!prev) return null;
                            const currSike = prev.sikeShareData || initSikeShareData(prev);
                            return {
                                ...prev,
                                sikeShareData: {
                                    ...currSike,
                                    ...sikeDiff,
                                    posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                                }
                            };
                        });
                    });
                }

                setGameData(workingData);
                playSFX('success');
                setStatus('completed');
                isRunningRef.current = false;
                return;
            }

            if (mode === 'SIM_SEASON') {
                const formats: Format[] = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];
                
                // Calculate total remaining
                const totalSeasonRemaining = formats.reduce((acc, f) => {
                    const s = workingData.schedule[f] || [];
                    const idx = workingData.currentMatchIndex[f] || 0;
                    return acc + Math.max(0, s.length - idx);
                }, 0);

                if (totalSeasonRemaining === 0) {
                    if (showFeedback) showFeedback('All formats in this season have concluded!', 'error');
                    setStatus('idle');
                    isRunningRef.current = false;
                    return;
                }

                setTotalMatches(totalSeasonRemaining);
                let overallDone = 0;
                let lastResult: MatchResult | null = null;

                const counts: Record<Format, { done: number; total: number }> = {
                    [Format.T10]: { done: 0, total: (workingData.schedule[Format.T10]?.length || 0) - (workingData.currentMatchIndex[Format.T10] || 0) },
                    [Format.T20]: { done: 0, total: (workingData.schedule[Format.T20]?.length || 0) - (workingData.currentMatchIndex[Format.T20] || 0) },
                    [Format.ODI]: { done: 0, total: (workingData.schedule[Format.ODI]?.length || 0) - (workingData.currentMatchIndex[Format.ODI] || 0) },
                    [Format.SHIELD]: { done: 0, total: (workingData.schedule[Format.SHIELD]?.length || 0) - (workingData.currentMatchIndex[Format.SHIELD] || 0) },
                    [Format.WLT20]: { done: 0, total: 0 }
                };
                setSeasonFormatCounts(counts);

                for (const f of formats) {
                    if (shouldStopRef.current) break;
                    setActiveSimFormat(f);
                    const schedule = workingData.schedule[f] || [];
                    let currentIndex = workingData.currentMatchIndex[f] || 0;

                    while (currentIndex < schedule.length && !shouldStopRef.current) {
                        while (isPausedRef.current && !shouldStopRef.current) {
                            await new Promise(r => setTimeout(r, 100));
                        }
                        if (shouldStopRef.current) break;

                        let matchToSim = JSON.parse(JSON.stringify(schedule[currentIndex]));
                        matchToSim = resolveMatch(matchToSim, workingData, f);

                        if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') break;

                        // Ensure currentFormat is f so limited/shield rules match correctly
                        const effData = { ...workingData, currentFormat: f };
                        const result = runSimulationForCurrentFormat(matchToSim, effData);
                        workingData = updateStatsFromMatch(result, f, workingData);
                        workingData.currentMatchIndex[f]++;
                        currentIndex++;
                        overallDone++;
                        counts[f].done++;
                        lastResult = result;

                        const tickerItem = makeTickerItem(result, f);
                        setTickerFeed(prev => [...prev.slice(-60), tickerItem]);
                        setCompletedMatches(overallDone);
                        setSeasonFormatCounts({ ...counts });
                        setProgress(Math.min(100, Math.round((overallDone / totalSeasonRemaining) * 100)));

                        const delay = getDelayMs(simSpeed);
                        if (delay > 0) {
                            playSFX('click');
                            await new Promise(r => setTimeout(r, delay));
                        }
                    }
                }

                if (lastResult) {
                    processMatchSikeShareUpdate(lastResult, workingData).then(sikeDiff => {
                        setGameData(prev => {
                            if (!prev) return null;
                            const currSike = prev.sikeShareData || initSikeShareData(prev);
                            return {
                                ...prev,
                                sikeShareData: {
                                    ...currSike,
                                    ...sikeDiff,
                                    posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                                }
                            };
                        });
                    });
                }

                setGameData(workingData);
                playSFX('cheer');
                setStatus('completed');
                isRunningRef.current = false;
                return;
            }
        } catch (err) {
            console.error('Simulation error in SimProgressModal:', err);
            if (showFeedback) showFeedback('Simulation encountered an issue', 'error');
            setStatus('idle');
            isRunningRef.current = false;
        }
    };

    const togglePause = () => {
        if (status === 'running') {
            isPausedRef.current = true;
            setStatus('paused');
            playSFX('click');
        } else if (status === 'paused') {
            isPausedRef.current = false;
            setStatus('running');
            playSFX('click');
        }
    };

    const stopSimulation = () => {
        shouldStopRef.current = true;
        isPausedRef.current = false;
        isRunningRef.current = false;
        setStatus('idle');
        playSFX('click');
    };

    if (!isOpen) return null;

    // Standings for current format or format leader
    const formatStandings = gameData.standings[activeSimFormat] || [];
    const leaderTeam = formatStandings[0];

    return (
        <div role="dialog" aria-modal="true" aria-label="Simulation Suite" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="w-full max-w-2xl bg-[#110627] border border-fuchsia-500/35 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-100"
            >
                {/* MODAL HEADER */}
                <div className="bg-gradient-to-r from-[#190a38] via-[#261152] to-[#190a38] border-b border-fuchsia-500/30 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40 rounded-xl shadow-inner">
                            <Zap className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-broadcast font-black text-lg md:text-xl tracking-wide uppercase text-white">
                                    Simulation Suite
                                </h3>
                                <span className="text-[10px] font-black text-amber-300 uppercase tracking-widest border-b border-amber-400/40 pb-0.5">
                                    CM26 Engine
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-300">
                                Fast-forward match days, simulate single games, whole formats, or the international calendar
                            </p>
                        </div>
                    </div>
                    <button 
                        type="button"
                        onClick={() => {
                            if (status === 'running') stopSimulation();
                            onClose();
                        }}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white border border-white/15 transition-all cursor-pointer"
                        aria-label="Close simulation suite"
                        title="Close"
                    >
                        <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>

                {/* MODE SELECTOR TABS (Visible when idle, or as a switch) */}
                <div className="bg-slate-950/60 p-2 border-b border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                    <button
                        disabled={status === 'running'}
                        onClick={() => {
                            setSelectedMode('TAKE_ME_TO_MY_MATCH');
                            setStatus('idle');
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-bold transition-all ${
                            selectedMode === 'TAKE_ME_TO_MY_MATCH'
                                ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 shadow-md font-black'
                                : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
                        }`}
                    >
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">To My Match</span>
                    </button>

                    <button
                        disabled={status === 'running'}
                        onClick={() => {
                            setSelectedMode('SIM_1_MATCH');
                            setStatus('idle');
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-bold transition-all ${
                            selectedMode === 'SIM_1_MATCH'
                                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow-md font-black'
                                : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
                        }`}
                    >
                        <Zap className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Sim 1 Match</span>
                    </button>

                    <button
                        disabled={status === 'running'}
                        onClick={() => {
                            setSelectedMode('SIM_FORMAT');
                            setStatus('idle');
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-bold transition-all ${
                            selectedMode === 'SIM_FORMAT'
                                ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md font-black'
                                : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
                        }`}
                    >
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Sim Format</span>
                    </button>

                    <button
                        disabled={status === 'running'}
                        onClick={() => {
                            setSelectedMode('SIM_SEASON');
                            setStatus('idle');
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-bold transition-all ${
                            selectedMode === 'SIM_SEASON'
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md font-black'
                                : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
                        }`}
                    >
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Sim Season</span>
                    </button>
                </div>

                {/* MODAL BODY */}
                <div className="p-4 overflow-y-auto flex-1 space-y-4">
                    
                    {/* NO MODE SELECTED: LANDING HUB */}
                    {!selectedMode && (
                        <div className="space-y-3 py-2">
                            <div className="text-center py-2">
                                <h4 className="text-lg font-black uppercase text-teal-400">Select Simulation Operation</h4>
                                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                                    Simulate automated games instantly, fast-forward directly to your fixture, or advance the international cricket calendar.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                {/* Card 1: Take Me to My Match */}
                                <div 
                                    onClick={() => startSimulation('TAKE_ME_TO_MY_MATCH')}
                                    className="p-4 rounded-2xl bg-gradient-to-br from-teal-950/40 via-slate-900 to-slate-950 border border-teal-500/30 hover:border-teal-400 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] group space-y-2 shadow-lg"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20 group-hover:bg-teal-500 group-hover:text-slate-950 transition-colors">
                                            <Compass className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300 bg-teal-950 px-2 py-0.5 rounded border border-teal-500/30">
                                            {upcomingUserMatchInfo?.isUserMatchNext ? 'Ready' : `${upcomingUserMatchInfo?.interveningCount || 0} AI Matches`}
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="font-extrabold text-white text-sm">Take Me to My Match</h5>
                                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                                            Fast-forwards intervening AI fixtures up to your next scheduled game with an animated progress bar and live match ticker.
                                        </p>
                                    </div>
                                    <div className="pt-2 flex items-center text-xs font-bold text-teal-400 group-hover:translate-x-1 transition-transform">
                                        <span>Fast-Forward Now →</span>
                                    </div>
                                </div>

                                {/* Card 2: Sim 1 Match */}
                                <div 
                                    onClick={() => startSimulation('SIM_1_MATCH')}
                                    className="p-4 rounded-2xl bg-gradient-to-br from-cyan-950/40 via-slate-900 to-slate-950 border border-cyan-500/30 hover:border-cyan-400 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] group space-y-2 shadow-lg"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 group-hover:bg-cyan-500 group-hover:text-slate-950 transition-colors">
                                            <Zap className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-500/30">
                                            Next Fixture
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="font-extrabold text-white text-sm">Sim 1 Match</h5>
                                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                                            Simulates the next fixture with immediate scorecard details, top batters, bowlers, and Man of the Match breakdown.
                                        </p>
                                    </div>
                                    <div className="pt-2 flex items-center text-xs font-bold text-cyan-400 group-hover:translate-x-1 transition-transform">
                                        <span>Simulate Match →</span>
                                    </div>
                                </div>

                                {/* Card 3: Sim Format */}
                                <div 
                                    onClick={() => startSimulation('SIM_FORMAT')}
                                    className="p-4 rounded-2xl bg-gradient-to-br from-teal-950/30 via-slate-900 to-slate-950 border border-slate-700/80 hover:border-teal-400 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] group space-y-2 shadow-lg"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20 group-hover:bg-teal-500 group-hover:text-slate-950 transition-colors">
                                            <Trophy className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 bg-slate-800 px-2 py-0.5 rounded">
                                            {formatRemainingCount} Fixtures Left
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="font-extrabold text-white text-sm">Sim Format</h5>
                                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                                            Simulates all remaining fixtures in the active format schedule ({gameData.currentFormat}) and crowns champion.
                                        </p>
                                    </div>
                                    <div className="pt-2 flex items-center text-xs font-bold text-teal-300 group-hover:translate-x-1 transition-transform">
                                        <span>Simulate Tournament →</span>
                                    </div>
                                </div>

                                {/* Card 4: Sim Season */}
                                <div 
                                    onClick={() => startSimulation('SIM_SEASON')}
                                    className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/30 via-slate-900 to-slate-950 border border-amber-500/30 hover:border-amber-400 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] group space-y-2 shadow-lg"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                                            <Calendar className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-950 px-2 py-0.5 rounded border border-amber-500/30">
                                            4 Formats • {seasonRemainingCount} Left
                                        </span>
                                    </div>
                                    <div>
                                        <h5 className="font-extrabold text-white text-sm">Sim Season</h5>
                                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                                            Simulates across all formats in the current international calendar year (T10, T20, ODI, First-Class Shield).
                                        </p>
                                    </div>
                                    <div className="pt-2 flex items-center text-xs font-bold text-amber-400 group-hover:translate-x-1 transition-transform">
                                        <span>Simulate Entire Season →</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* MODE ACTIVE VIEW */}
                    {selectedMode && (
                        <div className="space-y-3.5">
                            
                            {/* SPEED & EXECUTION BAR (When running or idle) */}
                            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                        <Gauge className="w-3.5 h-3.5 text-teal-400" />
                                        Sim Pace:
                                    </span>
                                    <div className="flex bg-slate-900 rounded-xl p-0.5 border border-slate-800">
                                        {(['normal', 'fast', 'instant'] as const).map(spd => (
                                            <button
                                                key={spd}
                                                onClick={() => {
                                                    setSimSpeed(spd);
                                                    playSFX('click');
                                                }}
                                                className={`px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase transition-all ${
                                                    simSpeed === spd
                                                        ? 'bg-teal-500 text-slate-950 font-black shadow'
                                                        : 'text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                {spd === 'normal' ? '1x' : spd === 'fast' ? '3x' : 'Instant'}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {status === 'running' && (
                                        <button
                                            onClick={togglePause}
                                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-lg border border-slate-700 flex items-center gap-1 transition-all"
                                        >
                                            <Pause className="w-3 h-3" />
                                            <span>Pause</span>
                                        </button>
                                    )}

                                    {status === 'paused' && (
                                        <button
                                            onClick={togglePause}
                                            className="px-2.5 py-1 bg-teal-500 hover:bg-teal-400 text-slate-950 font-black rounded-lg flex items-center gap-1 transition-all shadow"
                                        >
                                            <Play className="w-3 h-3" />
                                            <span>Resume</span>
                                        </button>
                                    )}

                                    {status === 'idle' && (
                                        <button
                                            onClick={() => startSimulation(selectedMode)}
                                            className="px-3 py-1.5 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black rounded-xl flex items-center gap-1.5 shadow-md uppercase tracking-wider text-xs"
                                        >
                                            <Play className="w-3.5 h-3.5 fill-current" />
                                            <span>Start Simulation</span>
                                        </button>
                                    )}

                                    {status === 'completed' && (
                                        <button
                                            onClick={() => {
                                                setStatus('idle');
                                                startSimulation(selectedMode);
                                            }}
                                            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg border border-slate-700 flex items-center gap-1"
                                        >
                                            <RotateCcw className="w-3 h-3" />
                                            <span>Re-Run</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* ANIMATED PROGRESS BAR */}
                            <div className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-3.5 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className={`w-2 h-2 rounded-full ${status === 'running' ? 'bg-amber-400' : status === 'completed' ? 'bg-emerald-400' : 'bg-slate-500'}`} aria-hidden="true" />
                                        <span className="font-extrabold uppercase tracking-wide text-white">
                                            {selectedMode === 'TAKE_ME_TO_MY_MATCH' && 'Take Me to My Match'}
                                            {selectedMode === 'SIM_1_MATCH' && 'Simulate 1 Match'}
                                            {selectedMode === 'SIM_FORMAT' && `Simulate Format (${activeSimFormat})`}
                                            {selectedMode === 'SIM_SEASON' && 'Simulate Entire Season'}
                                        </span>
                                    </div>
                                    <span className="font-mono-tab text-fuchsia-300 font-black">
                                        {completedMatches} / {totalMatches || 0} Matches ({progress}%)
                                    </span>
                                </div>

                                {/* The Progress Bar Track */}
                                <div className="w-full h-3.5 bg-slate-900 rounded-full overflow-hidden p-0.5 border border-slate-800">
                                    <motion.div 
                                        className="h-full rounded-full bg-gradient-to-r from-teal-500 via-cyan-400 to-emerald-400 shadow-[0_0_12px_rgba(20,184,166,0.6)]"
                                        initial={{ width: 0 }}
                                        animate={{ width: `${progress}%` }}
                                        transition={{ duration: simSpeed === 'instant' ? 0.05 : 0.2, ease: "easeOut" }}
                                    />
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-400">
                                    <span>
                                        {status === 'running' && 'Simulating match outcomes and updating stats...'}
                                        {status === 'paused' && 'Simulation paused by manager.'}
                                        {status === 'completed' && '✨ Simulation completed! Standings & player stats updated.'}
                                        {status === 'idle' && 'Ready to initialize simulation.'}
                                    </span>
                                    <span className="text-slate-400">
                                        Format: <strong className="text-teal-300 font-semibold">{activeSimFormat}</strong>
                                    </span>
                                </div>
                            </div>

                            {/* SEASON FORMAT STATUS CARDS (For SIM_SEASON mode) */}
                            {selectedMode === 'SIM_SEASON' && (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                    {[
                                        { f: Format.T10, label: 'The 6ixty' },
                                        { f: Format.T20, label: 'Premier T20' },
                                        { f: Format.ODI, label: 'One-Day Cup' },
                                        { f: Format.SHIELD, label: 'First-Class' },
                                    ].map(({ f, label }) => {
                                        const count = seasonFormatCounts[f];
                                        const isActive = activeSimFormat === f && status === 'running';
                                        const isDone = count.done >= count.total && count.total > 0;
                                        return (
                                            <div 
                                                key={f}
                                                className={`p-2.5 rounded-xl border transition-all ${
                                                    isActive 
                                                        ? 'bg-teal-950/60 border-teal-500/60 ring-1 ring-teal-400' 
                                                        : isDone 
                                                        ? 'bg-emerald-950/30 border-emerald-500/30' 
                                                        : 'bg-slate-950/50 border-slate-800'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="font-extrabold text-[11px] text-white truncate">{label}</span>
                                                    {isDone ? (
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                                                    ) : isActive ? (
                                                        <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" aria-hidden="true" />
                                                    ) : null}
                                                </div>
                                                <span className="text-[10px] text-slate-400 font-mono">
                                                    {count.done} / {count.total} fixtures
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* SPECIAL VIEW FOR "SIM 1 MATCH" IMMEDIATE SCORECARD DETAILS */}
                            {selectedMode === 'SIM_1_MATCH' && status === 'completed' && singleMatchResult && (
                                <motion.div 
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-slate-950/80 border border-teal-500/40 rounded-2xl p-4 space-y-3 shadow-xl"
                                >
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="p-1.5 bg-teal-500/20 text-teal-300 rounded-lg text-xs font-black">
                                                Match #{singleMatchResult.matchNumber}
                                            </span>
                                            <span className="text-xs font-extrabold text-white">
                                                {singleMatchResult.format || gameData.currentFormat}
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                                            Final Scorecard
                                        </span>
                                    </div>

                                    {/* Match Summary Banner */}
                                    <div className="text-center py-1">
                                        <h4 className="text-base font-black text-amber-300">
                                            {singleMatchResult.summary}
                                        </h4>
                                    </div>

                                    {/* Two Innings Score Breakdown */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                        {/* Inning 1 */}
                                        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
                                            <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5">
                                                <span className="font-extrabold text-teal-400 text-sm truncate">
                                                    {singleMatchResult.firstInning.teamName}
                                                </span>
                                                <span className="font-black text-white text-base">
                                                    {singleMatchResult.firstInning.score}/{singleMatchResult.firstInning.wickets}
                                                    <span className="text-[10px] text-slate-400 ml-1 font-mono">
                                                        ({singleMatchResult.firstInning.overs} ov)
                                                    </span>
                                                </span>
                                            </div>

                                            {/* Top Bat & Bowl */}
                                            {(() => {
                                                const topBat = [...(singleMatchResult.firstInning.batting || [])].sort((a,b) => b.runs - a.runs)[0];
                                                const topBowl = [...(singleMatchResult.firstInning.bowling || [])].sort((a,b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];
                                                return (
                                                    <div className="space-y-1 text-[11px]">
                                                        {topBat && (
                                                            <div className="flex justify-between text-slate-300">
                                                                <span className="truncate">🏏 {topBat.playerName}</span>
                                                                <span className="font-bold text-white font-mono">{topBat.runs} ({topBat.balls})</span>
                                                            </div>
                                                        )}
                                                        {topBowl && (
                                                            <div className="flex justify-between text-slate-400">
                                                                <span className="truncate">🎯 {topBowl.playerName}</span>
                                                                <span className="font-bold text-teal-300 font-mono">{topBowl.wickets}/{topBowl.runsConceded}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </div>

                                        {/* Inning 2 */}
                                        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
                                            <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5">
                                                <span className="font-extrabold text-cyan-400 text-sm truncate">
                                                    {singleMatchResult.secondInning.teamName}
                                                </span>
                                                <span className="font-black text-white text-base">
                                                    {singleMatchResult.secondInning.score}/{singleMatchResult.secondInning.wickets}
                                                    <span className="text-[10px] text-slate-400 ml-1 font-mono">
                                                        ({singleMatchResult.secondInning.overs} ov)
                                                    </span>
                                                </span>
                                            </div>

                                            {/* Top Bat & Bowl */}
                                            {(() => {
                                                const topBat = [...(singleMatchResult.secondInning.batting || [])].sort((a,b) => b.runs - a.runs)[0];
                                                const topBowl = [...(singleMatchResult.secondInning.bowling || [])].sort((a,b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];
                                                return (
                                                    <div className="space-y-1 text-[11px]">
                                                        {topBat && (
                                                            <div className="flex justify-between text-slate-300">
                                                                <span className="truncate">🏏 {topBat.playerName}</span>
                                                                <span className="font-bold text-white font-mono">{topBat.runs} ({topBat.balls})</span>
                                                            </div>
                                                        )}
                                                        {topBowl && (
                                                            <div className="flex justify-between text-slate-400">
                                                                <span className="truncate">🎯 {topBowl.playerName}</span>
                                                                <span className="font-bold text-cyan-300 font-mono">{topBowl.wickets}/{topBowl.runsConceded}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    </div>

                                    {/* Man of the Match Chip */}
                                    {singleMatchResult.manOfTheMatch && (
                                        <div className="bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="p-1.5 bg-amber-400 text-slate-950 rounded-lg font-black">
                                                    <Award className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <span className="font-black text-amber-300 block">
                                                        Player of the Match: {singleMatchResult.manOfTheMatch.playerName}
                                                    </span>
                                                    <span className="text-[11px] text-slate-300">
                                                        {singleMatchResult.manOfTheMatch.summary}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Action Buttons */}
                                    <div className="pt-2 flex items-center justify-end gap-2">
                                        {onViewResult && (
                                            <button
                                                onClick={() => {
                                                    onClose();
                                                    onViewResult(singleMatchResult);
                                                }}
                                                className="px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                <span>View Full Scorecard &amp; Highlights</span>
                                            </button>
                                        )}
                                        <button
                                            onClick={() => startSimulation('SIM_1_MATCH')}
                                            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-teal-300 font-bold rounded-xl text-xs flex items-center gap-1 border border-slate-700"
                                        >
                                            <Zap className="w-3.5 h-3.5" />
                                            <span>Sim Next Match</span>
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* SPECIAL VIEW FOR "TAKE ME TO MY MATCH" COMPLETION */}
                            {selectedMode === 'TAKE_ME_TO_MY_MATCH' && status === 'completed' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-gradient-to-br from-teal-950/60 via-slate-900 to-slate-950 border-2 border-teal-400/80 rounded-2xl p-4 space-y-3 shadow-xl"
                                >
                                    <div className="flex items-center gap-2 text-teal-400">
                                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                        <h4 className="font-black text-sm uppercase tracking-wide">
                                            Arrived at Your Next Scheduled Game!
                                        </h4>
                                    </div>

                                    {upcomingUserMatchInfo?.targetMatch ? (
                                        <div className="bg-slate-950/90 rounded-xl p-3 border border-teal-500/30 text-center space-y-1">
                                            <span className="text-[10px] font-black uppercase text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded-full border border-teal-500/20">
                                                Match #{upcomingUserMatchInfo.targetMatch.matchNumber} • {upcomingUserMatchInfo.targetMatch.date}
                                            </span>
                                            <p className="font-black text-lg text-white mt-1">
                                                {upcomingUserMatchInfo.targetMatch.teamA} <span className="text-teal-400 font-light italic">vs</span> {upcomingUserMatchInfo.targetMatch.teamB}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                {gameData.currentFormat} Window
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-300">
                                            All fixtures for your team in this tournament format are now concluded!
                                        </p>
                                    )}

                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        {onPlayMatch && upcomingUserMatchInfo?.targetMatch && (
                                            <button
                                                onClick={() => {
                                                    onClose();
                                                    onPlayMatch();
                                                }}
                                                className="px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-lg active:scale-95 transition-all uppercase tracking-wider"
                                            >
                                                <Play className="w-4 h-4 fill-current" />
                                                <span>Play Match Now</span>
                                            </button>
                                        )}
                                        <button
                                            onClick={onClose}
                                            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700"
                                        >
                                            Done
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* SPECIAL VIEW FOR "SIM FORMAT" COMPLETION */}
                            {selectedMode === 'SIM_FORMAT' && status === 'completed' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-slate-950/90 border border-teal-500/40 rounded-2xl p-4 space-y-3 shadow-xl"
                                >
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                        <div className="flex items-center gap-2">
                                            <Trophy className="w-5 h-5 text-amber-400 animate-bounce" />
                                            <h4 className="font-black text-sm uppercase tracking-wide text-white">
                                                {activeSimFormat} Completed!
                                            </h4>
                                        </div>
                                        <span className="text-[10px] font-bold text-teal-300 bg-teal-950 px-2 py-0.5 rounded border border-teal-500/30">
                                            Season {gameData.currentSeason}
                                        </span>
                                    </div>

                                    {/* Champion / Top Standings Preview */}
                                    {leaderTeam && (
                                        <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/15 via-teal-500/10 to-transparent border border-amber-500/30 flex items-center justify-between">
                                            <div>
                                                <span className="text-[10px] uppercase font-bold text-amber-400">Tournament Leader / Winner</span>
                                                <p className="font-black text-base text-white">{leaderTeam.teamName}</p>
                                                <p className="text-[11px] text-slate-400 font-mono">
                                                    P: {leaderTeam.played} | W: {leaderTeam.won} | L: {leaderTeam.lost} | PTS: {leaderTeam.points}
                                                </p>
                                            </div>
                                            <div className="text-3xl">🏆</div>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        {onNavigateToScreen && (
                                            <button
                                                onClick={() => {
                                                    onClose();
                                                    onNavigateToScreen('LEAGUES');
                                                }}
                                                className="px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1 shadow"
                                            >
                                                <span>View Full Standings Table</span>
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                        <button
                                            onClick={onClose}
                                            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs border border-slate-700"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* SPECIAL VIEW FOR "SIM SEASON" COMPLETION */}
                            {selectedMode === 'SIM_SEASON' && status === 'completed' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-gradient-to-br from-amber-950/50 via-slate-900 to-slate-950 border border-amber-500/40 rounded-2xl p-4 space-y-3 shadow-xl"
                                >
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                        <div className="flex items-center gap-2">
                                            <Sparkles className="w-5 h-5 text-amber-400" />
                                            <h4 className="font-black text-sm uppercase tracking-wide text-amber-300">
                                                Season {gameData.currentSeason} International Calendar Complete!
                                            </h4>
                                        </div>
                                        <span className="text-[10px] font-bold text-amber-300 bg-amber-950 px-2 py-0.5 rounded border border-amber-500/30">
                                            Annual Cycle
                                        </span>
                                    </div>

                                    {/* 4 Formats Champions Grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                        {[
                                            { f: Format.T10, title: 'The 6ixty' },
                                            { f: Format.T20, title: 'Premier T20' },
                                            { f: Format.ODI, title: 'One-Day Cup' },
                                            { f: Format.SHIELD, title: 'Shield' },
                                        ].map(({ f, title }) => {
                                            const winner = (gameData.standings[f] || [])[0];
                                            return (
                                                <div key={f} className="p-2.5 rounded-xl bg-slate-950/80 border border-amber-500/20 text-center space-y-0.5">
                                                    <span className="text-[9px] uppercase font-black text-amber-400 block tracking-wider">{title}</span>
                                                    <p className="font-black text-white text-xs truncate">{winner?.teamName || 'TBD'}</p>
                                                    <span className="text-[10px] text-slate-400 font-mono">{winner?.points || 0} pts</span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-2">
                                        {onNavigateToScreen && (
                                            <button
                                                onClick={() => {
                                                    onClose();
                                                    onNavigateToScreen('AWARDS_RECORDS');
                                                }}
                                                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1 shadow"
                                            >
                                                <Award className="w-3.5 h-3.5" />
                                                <span>Season Awards &amp; Records</span>
                                            </button>
                                        )}
                                        <button
                                            onClick={onClose}
                                            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs border border-slate-700"
                                        >
                                            Done
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* LIVE MATCH TICKER STREAM */}
                            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="inline-block h-2 w-2 rounded-full bg-fuchsia-400" aria-hidden="true"></span>
                                        <h4 className="text-[11px] font-black uppercase tracking-widest text-fuchsia-300">
                                            Live Match Ticker
                                        </h4>
                                    </div>
                                    <span className="text-[10px] font-mono-tab text-slate-400">
                                        {tickerFeed.length} Results Streamed
                                    </span>
                                </div>

                                {/* Scrollable Ticker Cards Container */}
                                <div 
                                    ref={tickerScrollRef}
                                    className="max-h-60 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-700"
                                >
                                    {tickerFeed.length === 0 ? (
                                        <div className="py-6 text-center text-slate-500 text-xs">
                                            {status === 'idle' 
                                                ? 'Press Start Simulation to begin streaming match scorecards.' 
                                                : 'Awaiting match execution...'}
                                        </div>
                                    ) : (
                                        tickerFeed.map((item) => (
                                            <motion.div
                                                key={item.id}
                                                initial={{ opacity: 0, x: -10, y: 5 }}
                                                animate={{ opacity: 1, x: 0, y: 0 }}
                                                transition={{ duration: 0.15 }}
                                                className="bg-slate-900/90 border border-slate-800/90 hover:border-teal-500/40 rounded-xl p-2.5 text-xs transition-colors space-y-1.5"
                                            >
                                                <div className="flex justify-between items-center text-[10px] text-slate-400">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="bg-teal-500/10 text-teal-300 px-1.5 py-0.5 rounded font-bold font-mono">
                                                            #{item.matchNumber}
                                                        </span>
                                                        <span className="font-semibold text-slate-300">{item.format}</span>
                                                    </div>
                                                    {item.motmName && (
                                                        <span className="text-amber-400 font-bold truncate max-w-[140px]">
                                                            ★ {item.motmName}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-between text-xs">
                                                    <div className="flex items-center gap-2 flex-1">
                                                        <span className="font-extrabold text-white truncate max-w-[120px] sm:max-w-[160px]">
                                                            {item.teamA}
                                                        </span>
                                                        <span className="text-[11px] font-mono text-slate-300">
                                                            {item.scoreA}
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] font-black uppercase text-slate-500 mx-2">vs</span>
                                                    <div className="flex items-center gap-2 flex-1 justify-end">
                                                        <span className="text-[11px] font-mono text-slate-300">
                                                            {item.scoreB}
                                                        </span>
                                                        <span className="font-extrabold text-white truncate max-w-[120px] sm:max-w-[160px] text-right">
                                                            {item.teamB}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-slate-800/80">
                                                    <span className="font-medium text-emerald-400 italic truncate">
                                                        {item.summary}
                                                    </span>
                                                    {onViewResult && (
                                                        <button 
                                                            onClick={() => {
                                                                onClose();
                                                                onViewResult(item.result);
                                                            }}
                                                            className="text-teal-400 hover:text-teal-300 font-bold ml-2 text-[10px] uppercase hover:underline shrink-0"
                                                        >
                                                            Scorecard →
                                                        </button>
                                                    )}
                                                </div>
                                            </motion.div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* MODAL FOOTER */}
                <div className="bg-slate-950 border-t border-slate-800 p-3.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                        {selectedMode && (
                            <button
                                disabled={status === 'running'}
                                onClick={() => {
                                    setSelectedMode(null);
                                    setStatus('idle');
                                    setTickerFeed([]);
                                }}
                                className="text-slate-400 hover:text-white flex items-center gap-1 font-bold disabled:opacity-40"
                            >
                                ← Back to Simulation Hub
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => {
                                if (status === 'running') stopSimulation();
                                onClose();
                            }}
                            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition-all"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default SimProgressModal;
