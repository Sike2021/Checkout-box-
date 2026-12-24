import React, { useState, useMemo } from 'react';
import { GameData, Format, Player, PlayerStats } from '../../types';
import { aggregateStats } from '../../utils';
import { Search, Filter, Trophy, Sparkles, Star, Zap, Award, Target, ChevronDown, Shield, Flame, Medal } from 'lucide-react';
import { BroadcastBackdrop, CountryFlag } from '../match/BroadcastGraphics';

interface StatsProps {
    gameData: GameData;
    viewPlayerProfile: (player: Player, format: Format) => void;
}

type StatFormatOption = 'Overall' | Format.T10 | Format.T20 | Format.ODI | Format.SHIELD | Format.WLT20;

export const Stats: React.FC<StatsProps> = ({ gameData, viewPlayerProfile }) => {
    const [statType, setStatType] = useState<'batting' | 'bowling' | 'fielding' | 'rankings' | 'milestones' | 'phase'>('batting');
    const [rankingSubTab, setRankingSubTab] = useState<'batting' | 'bowling' | 'allrounder'>('batting');
    const [selectedFormatOption, setSelectedFormatOption] = useState<StatFormatOption>(gameData.currentFormat || Format.T20);
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'ascending' | 'descending' }>({ key: 'runs', direction: 'descending' });
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTeamId, setSelectedTeamId] = useState<string>('ALL');

    const formatTabs: { id: StatFormatOption; label: string; shortLabel: string }[] = [
        { id: 'Overall', label: 'Overall Career', shortLabel: 'Overall' },
        { id: Format.T10, label: 'The 6ixty (T10)', shortLabel: 'The 6ixty' },
        { id: Format.T20, label: 'Premier T20', shortLabel: 'T20' },
        { id: Format.ODI, label: 'Premier One-Day', shortLabel: 'One-Day' },
        { id: Format.SHIELD, label: 'First-Class Shield', shortLabel: 'First Class' },
        { id: Format.WLT20, label: 'World League T20', shortLabel: 'World League' }
    ];

    const allPlayersWithStats = useMemo(() => {
        return gameData.allPlayers.map(p => {
            const team = gameData.teams.find(t => t.squad.some(sp => sp.id === p.id));
            let stats: PlayerStats;

            if (selectedFormatOption === 'Overall') {
                stats = aggregateStats(p, Object.values(Format));
            } else {
                stats = p.stats[selectedFormatOption as Format] || aggregateStats(p, [selectedFormatOption as Format]);
            }

            return { 
                ...p, 
                teamName: team?.name || 'Free Agent', 
                teamId: team?.id || 'FA',
                displayStats: stats 
            };
        }).filter(p => p.displayStats && p.displayStats.matches > 0);
    }, [gameData, selectedFormatOption]);

    const filteredPlayers = useMemo(() => {
        return allPlayersWithStats.filter(p => {
            if (selectedTeamId !== 'ALL' && p.teamId !== selectedTeamId) {
                return false;
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const matchName = p.name.toLowerCase().includes(q);
                const matchTeam = p.teamName.toLowerCase().includes(q);
                if (!matchName && !matchTeam) return false;
            }
            return true;
        });
    }, [allPlayersWithStats, selectedTeamId, searchQuery]);

    const requestSort = (key: string) => {
        let direction: 'ascending' | 'descending' = 'descending';
        if (sortConfig.key === key && sortConfig.direction === 'descending') {
            direction = 'ascending';
        } else if (sortConfig.key !== key && ['average', 'bowlingAverage', 'economy'].includes(key)) {
            direction = 'ascending';
        }
        setSortConfig({ key, direction });
    };

    const handleStatTypeChange = (type: 'batting' | 'bowling' | 'fielding' | 'rankings' | 'milestones' | 'phase') => {
        setStatType(type);
        if (type === 'batting' || type === 'phase') {
            setSortConfig({ key: 'runs', direction: 'descending' });
        } else if (type === 'bowling') {
            setSortConfig({ key: 'wickets', direction: 'descending' });
        } else if (type === 'fielding') {
            setSortConfig({ key: 'catches', direction: 'descending' });
        }
    };
    
    const getSortIndicator = (key: string) => {
        if (sortConfig.key !== key) return null;
        return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    };

    const sortedPlayers = useMemo(() => {
        if (statType === 'milestones') return [];

        let sortablePlayers = [...filteredPlayers];

        sortablePlayers.sort((a, b) => {
            if (sortConfig.key === 'name') {
                 if (a.name < b.name) return sortConfig.direction === 'ascending' ? -1 : 1;
                 if (a.name > b.name) return sortConfig.direction === 'ascending' ? 1 : -1;
                 return 0;
            }

            const aStat = a.displayStats;
            const bStat = b.displayStats;
            
            if (sortConfig.key === 'bestBowling') {
                if (!aStat.bestBowling || aStat.bestBowling === '-') return 1;
                if (!bStat.bestBowling || bStat.bestBowling === '-') return -1;
                const [aWickets, aRuns] = aStat.bestBowling.split('/').map(Number);
                const [bWickets, bRuns] = bStat.bestBowling.split('/').map(Number);

                if (aWickets !== bWickets) {
                    return sortConfig.direction === 'ascending' ? aWickets - bWickets : bWickets - aWickets;
                }
                return sortConfig.direction === 'ascending' ? bRuns - aRuns : aRuns - bRuns;
            }

            if (sortConfig.key === 'totalDismissals') {
                const aTotal = (aStat.catches || 0) + (aStat.runOuts || 0);
                const bTotal = (bStat.catches || 0) + (bStat.runOuts || 0);
                return sortConfig.direction === 'ascending' ? aTotal - bTotal : bTotal - aTotal;
            }

            if (sortConfig.key === 'overs') {
                const aBalls = aStat.ballsBowled || 0;
                const bBalls = bStat.ballsBowled || 0;
                return sortConfig.direction === 'ascending' ? aBalls - bBalls : bBalls - aBalls;
            }

            if (sortConfig.key === 'bowlingStrikeRate') {
                const aSr = aStat.wickets > 0 ? (aStat.ballsBowled / aStat.wickets) : 999;
                const bSr = bStat.wickets > 0 ? (bStat.ballsBowled / bStat.wickets) : 999;
                return sortConfig.direction === 'ascending' ? aSr - bSr : bSr - aSr;
            }

            if (sortConfig.key === 'notOuts') {
                const aNO = Math.max(0, (aStat.inningsBatting || aStat.matches || 0) - (aStat.dismissals || 0));
                const bNO = Math.max(0, (bStat.inningsBatting || bStat.matches || 0) - (bStat.dismissals || 0));
                return sortConfig.direction === 'ascending' ? aNO - bNO : bNO - aNO;
            }

            // @ts-ignore
            const valA = aStat[sortConfig.key] ?? 0;
            // @ts-ignore
            const valB = bStat[sortConfig.key] ?? 0;

            if (valA < valB) {
                return sortConfig.direction === 'ascending' ? -1 : 1;
            }
            if (valA > valB) {
                return sortConfig.direction === 'ascending' ? 1 : -1;
            }
            return 0;
        });

        return sortablePlayers;
    }, [filteredPlayers, sortConfig, statType]);

    const [milestoneCategory, setMilestoneCategory] = useState<'all' | 'speed' | 'centuries' | 'scores' | 'bowling'>('all');

    const sortedFastestFifties = useMemo(() => {
        return filteredPlayers
            .filter(p => p.displayStats.fastestFifty > 0)
            .sort((a,b) => a.displayStats.fastestFifty - b.displayStats.fastestFifty);
    }, [filteredPlayers]);

    const sortedFastestHundreds = useMemo(() => {
        return filteredPlayers
            .filter(p => p.displayStats.fastestHundred > 0)
            .sort((a,b) => a.displayStats.fastestHundred - b.displayStats.fastestHundred);
    }, [filteredPlayers]);

    const sortedMostCenturies = useMemo(() => {
        return filteredPlayers
            .filter(p => (p.displayStats.hundreds || 0) > 0 || (p.displayStats.fifties || 0) > 0)
            .sort((a, b) => {
                const cDiff = (b.displayStats.hundreds || 0) - (a.displayStats.hundreds || 0);
                if (cDiff !== 0) return cDiff;
                const fDiff = (b.displayStats.fifties || 0) - (a.displayStats.fifties || 0);
                if (fDiff !== 0) return fDiff;
                return (b.displayStats.runs || 0) - (a.displayStats.runs || 0);
            });
    }, [filteredPlayers]);

    const sortedHighestScores = useMemo(() => {
        return filteredPlayers
            .filter(p => (p.displayStats.highestScore || 0) >= 50)
            .sort((a, b) => (b.displayStats.highestScore || 0) - (a.displayStats.highestScore || 0));
    }, [filteredPlayers]);

    const sortedFiveWicketHauls = useMemo(() => {
        return filteredPlayers
            .filter(p => (p.displayStats.fiveWicketHauls || 0) > 0 || (p.displayStats.threeWicketHauls || 0) > 0)
            .sort((a, b) => {
                const fDiff = (b.displayStats.fiveWicketHauls || 0) - (a.displayStats.fiveWicketHauls || 0);
                if (fDiff !== 0) return fDiff;
                const tDiff = (b.displayStats.threeWicketHauls || 0) - (a.displayStats.threeWicketHauls || 0);
                if (tDiff !== 0) return tDiff;
                return (b.displayStats.wickets || 0) - (a.displayStats.wickets || 0);
            });
    }, [filteredPlayers]);

    const sortedBestBowling = useMemo(() => {
        return filteredPlayers
            .filter(p => (p.displayStats.bestBowlingWickets || 0) >= 3)
            .sort((a, b) => {
                const wDiff = (b.displayStats.bestBowlingWickets || 0) - (a.displayStats.bestBowlingWickets || 0);
                if (wDiff !== 0) return wDiff;
                return (a.displayStats.bestBowlingRuns || 999) - (b.displayStats.bestBowlingRuns || 999);
            });
    }, [filteredPlayers]);

    const playerRankings = useMemo(() => {
        const allResults = Object.values(gameData.matchResults || {}).flat();
        const playerMotmCounts: Record<string, number> = {};
        const playerWonMatchContribs: Record<string, number> = {};

        allResults.forEach((r: any) => {
            if (r.manOfTheMatch?.playerId) {
                playerMotmCounts[r.manOfTheMatch.playerId] = (playerMotmCounts[r.manOfTheMatch.playerId] || 0) + 1;
            }
            const winnerTeamName = r.summary?.split(' won ')[0]?.trim();
            const winnerTeam = gameData.teams.find(t => t.name === winnerTeamName);
            if (winnerTeam) {
                winnerTeam.squad.forEach(sp => {
                    playerWonMatchContribs[sp.id] = (playerWonMatchContribs[sp.id] || 0) + 1;
                });
            }
        });

        const rankedPlayers = filteredPlayers.map(p => {
            const stats = p.displayStats;
            const motms = playerMotmCounts[p.id] || stats.manOfTheMatchAwards || 0;
            const wins = playerWonMatchContribs[p.id] || 0;

            const batPts = stats.matches > 0 
                ? Math.round((stats.runs * 1.0) + (stats.average * 2.2) + (stats.strikeRate * 0.45) + (stats.hundreds * 60) + (stats.fifties * 25) + (motms * 90) + (wins * 20)) 
                : 0;

            let bestBwlBonus = 0;
            if (stats.bestBowling && stats.bestBowling.includes('/')) {
                const [w] = stats.bestBowling.split('/').map(Number);
                if (w >= 5) bestBwlBonus = 65;
                else if (w >= 3) bestBwlBonus = 30;
            }

            const bowlPts = stats.matches > 0 
                ? Math.round((stats.wickets * 34) + (Math.max(0, 10 - (stats.economy || 8)) * 22) + bestBwlBonus + (motms * 90) + (wins * 20)) 
                : 0;

            const arPts = (stats.runs > 15 || stats.wickets > 0) 
                ? Math.round((batPts * 0.55) + (bowlPts * 0.55) + (motms * 45)) 
                : 0;

            return {
                ...p,
                motms,
                wins,
                batPts,
                bowlPts,
                arPts
            };
        });

        const batters = [...rankedPlayers].filter(p => p.displayStats.matches > 0).sort((a,b) => b.batPts - a.batPts);
        const bowlers = [...rankedPlayers].filter(p => p.displayStats.matches > 0).sort((a,b) => b.bowlPts - a.bowlPts);
        const allRounders = [...rankedPlayers].filter(p => p.displayStats.matches > 0 && (p.displayStats.runs > 20 || p.displayStats.wickets > 0)).sort((a,b) => b.arPts - a.arPts);

        return { batters, bowlers, allRounders };
    }, [filteredPlayers, gameData]);

    const ThSortable = ({ label, sortKey, title, className = "" }: { label: string; sortKey: string; title?: string; className?: string }) => (
        <th 
            className={`p-2 text-center cursor-pointer select-none hover:bg-slate-200 dark:hover:bg-slate-700/60 transition-colors whitespace-nowrap ${sortConfig.key === sortKey ? 'text-teal-600 dark:text-teal-400 font-extrabold' : 'text-slate-600 dark:text-slate-400 font-semibold'} ${className}`} 
            onClick={() => requestSort(sortKey)}
            title={title || `Sort by ${label}`}
        >
            <div className="inline-flex items-center gap-0.5 justify-center">
                <span>{label}</span>
                <span className="text-[10px] text-amber-500 font-bold">{getSortIndicator(sortKey)}</span>
            </div>
        </th>
    );

    return (
        <div className="h-full flex flex-col min-h-0 bg-slate-50 dark:bg-[#0d051f] text-slate-900 dark:text-slate-100 overflow-hidden">
            {/* Header & Controls Bar */}
            <div className="shrink-0 p-3 pb-2 border-b border-slate-200 dark:border-white/15 bg-white/80 dark:bg-[#140a2b]/95 backdrop-blur-sm space-y-2.5">
                <BroadcastBackdrop className="rounded-xl border border-white/20 px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap shadow-md">
                    <div>
                        <span className="font-broadcast text-[11px] uppercase tracking-[0.2em] text-fuchsia-300 block">
                            CAREER &amp; TOURNAMENT ARCHIVE
                        </span>
                        <h2 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white leading-none">
                            PLAYER &amp; TOURNAMENT STATS
                        </h2>
                    </div>

                    <div className="font-broadcast text-xs font-bold uppercase tracking-widest text-amber-300 tabular-nums">
                        {filteredPlayers.length} ACTIVE PLAYERS
                    </div>
                </BroadcastBackdrop>

                {/* 1. Format Category Selection Pills (NEVER COLLAPSE) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar shrink-0">
                    {formatTabs.map((f) => {
                        const isSelected = selectedFormatOption === f.id;
                        return (
                            <button
                                key={f.id}
                                onClick={() => setSelectedFormatOption(f.id)}
                                className={`shrink-0 px-3 py-1.5 rounded-xl font-extrabold text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                                    isSelected 
                                        ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 shadow-md shadow-teal-500/20 scale-[1.02]' 
                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700/60'
                                }`}
                            >
                                <span>{f.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* 2. Stat Type Navigation Pills (NEVER COLLAPSE) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar shrink-0">
                    <button 
                        onClick={() => handleStatTypeChange('batting')} 
                        className={`shrink-0 px-3.5 py-1.5 rounded-xl font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                            statType === 'batting' 
                                ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20' 
                                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-white'
                        }`}
                    >
                        <span>🏏 Batting</span>
                    </button>
                    <button 
                        onClick={() => handleStatTypeChange('bowling')} 
                        className={`shrink-0 px-3.5 py-1.5 rounded-xl font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                            statType === 'bowling' 
                                ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20' 
                                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-white'
                        }`}
                    >
                        <span>🎯 Bowling</span>
                    </button>
                    <button 
                        onClick={() => handleStatTypeChange('fielding')} 
                        className={`shrink-0 px-3.5 py-1.5 rounded-xl font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                            statType === 'fielding' 
                                ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20' 
                                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-white'
                        }`}
                    >
                        <span>🧤 Fielding</span>
                    </button>
                    <button 
                        onClick={() => handleStatTypeChange('rankings')} 
                        className={`shrink-0 px-3.5 py-1.5 rounded-xl font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                            statType === 'rankings' 
                                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black' 
                                : 'bg-slate-200/70 dark:bg-slate-800 text-amber-500 dark:text-amber-400 hover:text-amber-300'
                        }`}
                    >
                        <span>⭐ Impact Rankings</span>
                    </button>
                    <button 
                        onClick={() => handleStatTypeChange('phase')} 
                        className={`shrink-0 px-3.5 py-1.5 rounded-xl font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                            statType === 'phase' 
                                ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20' 
                                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-white'
                        }`}
                    >
                        <span>⏱️ Phases</span>
                    </button>
                    <button 
                        onClick={() => handleStatTypeChange('milestones')} 
                        className={`shrink-0 px-3.5 py-1.5 rounded-xl font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                            statType === 'milestones' 
                                ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20' 
                                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-white'
                        }`}
                    >
                        <span>⚡ Milestones</span>
                    </button>
                </div>

                {/* 3. Search and Team Filter Bar */}
                <div className="flex items-center gap-2 shrink-0">
                    <div className="relative flex-1 min-w-[130px]">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search player or team..."
                            className="w-full text-xs pl-8 pr-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-teal-500 font-medium"
                        />
                    </div>

                    <div className="shrink-0 w-36 sm:w-48">
                        <select
                            value={selectedTeamId}
                            onChange={(e) => setSelectedTeamId(e.target.value)}
                            className="w-full text-xs p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold focus:outline-none focus:border-teal-500 cursor-pointer"
                        >
                            <option value="ALL">All Teams</option>
                            {gameData.teams.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Main Scrollable Content */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-3">
                {statType === 'rankings' ? (
                    <div className="space-y-4 max-w-4xl mx-auto pb-16">
                        <div className="flex justify-center gap-2 mb-2">
                            <button onClick={() => setRankingSubTab('batting')} className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${rankingSubTab === 'batting' ? 'bg-amber-500 text-slate-950 shadow-lg' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>🏏 Batters</button>
                            <button onClick={() => setRankingSubTab('bowling')} className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${rankingSubTab === 'bowling' ? 'bg-amber-500 text-slate-950 shadow-lg' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>🎯 Bowlers</button>
                            <button onClick={() => setRankingSubTab('allrounder')} className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${rankingSubTab === 'allrounder' ? 'bg-amber-500 text-slate-950 shadow-lg' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>⚡ All-Rounders</button>
                        </div>

                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 text-xs text-amber-900 dark:text-amber-200/90 text-center font-medium">
                            ⭐ <strong>Impact Rating System</strong>: Evaluates performance based on runs, wickets, strike rate, economy rate, plus heavy bonuses for <strong>Match Wins</strong> and <strong>Man of the Match (MOTM)</strong> performances!
                        </div>

                        <div className="space-y-2">
                            {(rankingSubTab === 'batting' ? playerRankings.batters : rankingSubTab === 'bowling' ? playerRankings.bowlers : playerRankings.allRounders).slice(0, 50).map((p, idx) => {
                                const pts = rankingSubTab === 'batting' ? p.batPts : rankingSubTab === 'bowling' ? p.bowlPts : p.arPts;
                                const rankBadge = idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`;
                                return (
                                    <div 
                                        key={p.id} 
                                        onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} 
                                        className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-3 flex justify-between items-center cursor-pointer hover:border-amber-500/50 transition shadow-sm active:scale-[0.99]"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className={`font-mono font-black text-xs px-2.5 py-1 rounded-lg ${
                                                idx === 0 ? 'bg-amber-500/20 text-amber-500 border border-amber-500/40' : 
                                                idx === 1 ? 'bg-slate-400/20 text-slate-300 border border-slate-400/40' : 
                                                idx === 2 ? 'bg-amber-800/20 text-amber-600 border border-amber-800/40' : 
                                                'bg-slate-700/20 text-slate-400'
                                            }`}>
                                                {rankBadge}
                                            </span>
                                            <div>
                                                <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                                                    <CountryFlag nationality={p.nationality} className="w-[15px] h-[10px]" />
                                                    <span>{p.name}</span>
                                                </h4>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                                    <span className="font-semibold text-slate-700 dark:text-slate-300">{p.teamName}</span>
                                                    <span>•</span>
                                                    <span>{p.role}</span>
                                                    {p.motms > 0 && <span className="text-amber-500 font-bold ml-1">🎖️ {p.motms} MOTM</span>}
                                                    {p.wins > 0 && <span className="text-emerald-500 font-bold ml-1">🏆 {p.wins} Wins</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <div className="text-sm font-black font-mono text-amber-500">{pts} <span className="text-[10px] text-slate-400 font-normal">pts</span></div>
                                            <div className="text-[11px] text-slate-400 font-mono">
                                                {rankingSubTab === 'batting' ? `${p.displayStats.runs} runs @ ${p.displayStats.average.toFixed(1)}` : rankingSubTab === 'bowling' ? `${p.displayStats.wickets} wkts @ ${p.displayStats.economy.toFixed(2)}` : `${p.displayStats.runs}r / ${p.displayStats.wickets}w`}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : statType === 'batting' ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm pb-16">
                        <div className="overflow-x-auto w-full">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-slate-800/90 text-left border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                                        <th className="p-2.5 cursor-pointer sticky left-0 bg-slate-100 dark:bg-slate-800/90 z-20 whitespace-nowrap min-w-[130px]" onClick={() => requestSort('name')}>
                                            Player{getSortIndicator('name')}
                                        </th>
                                        <ThSortable label="M" sortKey="matches" title="Matches Played" />
                                        <ThSortable label="Inn" sortKey="inningsBatting" title="Innings Batted" />
                                        <ThSortable label="NO" sortKey="notOuts" title="Not Outs" />
                                        <ThSortable label="Runs" sortKey="runs" title="Total Runs Scored" />
                                        <ThSortable label="Avg" sortKey="average" title="Batting Average" />
                                        <ThSortable label="SR" sortKey="strikeRate" title="Batting Strike Rate" />
                                        <ThSortable label="HS" sortKey="highestScore" title="Highest Score" />
                                        <ThSortable label="100s" sortKey="hundreds" title="Centuries" />
                                        <ThSortable label="50s" sortKey="fifties" title="Half-Centuries" />
                                        <ThSortable label="4s" sortKey="fours" title="Total Fours" />
                                        <ThSortable label="6s" sortKey="sixes" title="Total Sixes" />
                                        <ThSortable label="BF" sortKey="ballsFaced" title="Balls Faced" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {sortedPlayers.length === 0 ? (
                                        <tr>
                                            <td colSpan={13} className="p-8 text-center text-slate-400">
                                                No batting statistics found matching current filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedPlayers.slice(0, 100).map((p, idx) => {
                                            const s = p.displayStats;
                                            const notOuts = Math.max(0, (s.inningsBatting || s.matches || 0) - (s.dismissals || 0));
                                            return (
                                                <tr 
                                                    key={p.id} 
                                                    onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} 
                                                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                                                >
                                                    <td className="p-2.5 font-bold whitespace-nowrap sticky left-0 bg-white dark:bg-slate-900 group-hover:bg-slate-50 z-10 border-r border-slate-100 dark:border-slate-800">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-slate-400 w-4 font-mono">{idx + 1}</span>
                                                            <div>
                                                                <span className="text-slate-900 dark:text-white font-bold">{p.name}</span>
                                                                <span className="block text-[10px] text-slate-500 font-normal">{p.teamName} • {p.role}</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.matches}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.inningsBatting || s.matches}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{notOuts}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-black font-mono text-teal-600 dark:text-teal-400 text-sm">{s.runs}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono font-semibold">{s.average.toFixed(2)}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.strikeRate.toFixed(1)}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono font-bold">{s.highestScore}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.hundreds || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.fifties || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono text-slate-400">{s.fours || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono text-amber-500 font-bold">{s.sixes || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono text-slate-400">{s.ballsFaced || 0}</td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : statType === 'bowling' ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm pb-16">
                        <div className="overflow-x-auto w-full">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-slate-800/90 text-left border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                                        <th className="p-2.5 cursor-pointer sticky left-0 bg-slate-100 dark:bg-slate-800/90 z-20 whitespace-nowrap min-w-[130px]" onClick={() => requestSort('name')}>
                                            Player{getSortIndicator('name')}
                                        </th>
                                        <ThSortable label="M" sortKey="matches" title="Matches" />
                                        <ThSortable label="Inn" sortKey="inningsBowling" title="Innings Bowled" />
                                        <ThSortable label="Overs" sortKey="overs" title="Overs Bowled" />
                                        <ThSortable label="Wkts" sortKey="wickets" title="Wickets Taken" />
                                        <ThSortable label="Avg" sortKey="bowlingAverage" title="Bowling Average" />
                                        <ThSortable label="Econ" sortKey="economy" title="Economy Rate" />
                                        <ThSortable label="SR" sortKey="bowlingStrikeRate" title="Bowling Strike Rate" />
                                        <ThSortable label="Best" sortKey="bestBowling" title="Best Bowling In Inning" />
                                        <ThSortable label="Runs" sortKey="runsConceded" title="Runs Conceded" />
                                        <ThSortable label="3W" sortKey="threeWicketHauls" title="3 Wicket Hauls" />
                                        <ThSortable label="5W" sortKey="fiveWicketHauls" title="5 Wicket Hauls" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {sortedPlayers.length === 0 ? (
                                        <tr>
                                            <td colSpan={12} className="p-8 text-center text-slate-400">
                                                No bowling statistics found matching current filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedPlayers.slice(0, 100).map((p, idx) => {
                                            const s = p.displayStats;
                                            const oversStr = `${Math.floor((s.ballsBowled || 0) / 6)}.${(s.ballsBowled || 0) % 6}`;
                                            const srVal = s.wickets > 0 ? (s.ballsBowled / s.wickets).toFixed(1) : '-';
                                            return (
                                                <tr 
                                                    key={p.id} 
                                                    onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} 
                                                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                                                >
                                                    <td className="p-2.5 font-bold whitespace-nowrap sticky left-0 bg-white dark:bg-slate-900 group-hover:bg-slate-50 z-10 border-r border-slate-100 dark:border-slate-800">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-slate-400 w-4 font-mono">{idx + 1}</span>
                                                            <div>
                                                                <span className="text-slate-900 dark:text-white font-bold">{p.name}</span>
                                                                <span className="block text-[10px] text-slate-500 font-normal">{p.teamName} • {p.role}</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.matches}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.inningsBowling || s.matches}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{oversStr}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-black font-mono text-cyan-600 dark:text-cyan-400 text-sm">{s.wickets}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono font-semibold">{s.bowlingAverage ? s.bowlingAverage.toFixed(2) : '-'}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono font-semibold">{s.economy ? s.economy.toFixed(2) : '-'}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{srVal}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono font-bold text-amber-500">{s.bestBowling || '-'}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono text-slate-400">{s.runsConceded || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.threeWicketHauls || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono text-red-500 font-bold">{s.fiveWicketHauls || 0}</td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : statType === 'fielding' ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm pb-16">
                        <div className="overflow-x-auto w-full">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-slate-800/90 text-left border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                                        <th className="p-2.5 cursor-pointer sticky left-0 bg-slate-100 dark:bg-slate-800/90 z-20 whitespace-nowrap min-w-[130px]" onClick={() => requestSort('name')}>
                                            Player{getSortIndicator('name')}
                                        </th>
                                        <ThSortable label="Matches" sortKey="matches" title="Matches" />
                                        <ThSortable label="Catches" sortKey="catches" title="Catches Taken" />
                                        <ThSortable label="Run Outs" sortKey="runOuts" title="Direct & Assisted Run Outs" />
                                        <ThSortable label="Total Dismissals" sortKey="totalDismissals" title="Total Fielding Dismissals" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {sortedPlayers.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="p-8 text-center text-slate-400">
                                                No fielding statistics found matching current filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedPlayers.slice(0, 100).map((p, idx) => {
                                            const s = p.displayStats;
                                            const totalFld = (s.catches || 0) + (s.runOuts || 0);
                                            return (
                                                <tr 
                                                    key={p.id} 
                                                    onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} 
                                                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                                                >
                                                    <td className="p-2.5 font-bold whitespace-nowrap sticky left-0 bg-white dark:bg-slate-900 group-hover:bg-slate-50 z-10 border-r border-slate-100 dark:border-slate-800">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-slate-400 w-4 font-mono">{idx + 1}</span>
                                                            <div>
                                                                <span className="text-slate-900 dark:text-white font-bold">{p.name}</span>
                                                                <span className="block text-[10px] text-slate-500 font-normal">{p.teamName} • {p.role}</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono">{s.matches}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono font-bold text-teal-600 dark:text-teal-400 text-sm">{s.catches || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono text-cyan-500 font-semibold">{s.runOuts || 0}</td>
                                                    <td className="p-2 text-center whitespace-nowrap font-mono font-black text-amber-500 text-sm">{totalFld}</td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : statType === 'phase' ? (
                    <div className="space-y-3 max-w-4xl mx-auto pb-16">
                        {sortedPlayers.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                                No phase statistics recorded for current filters.
                            </div>
                        ) : (
                            sortedPlayers.slice(0, 50).map(p => {
                                const ps = p.displayStats.phaseStats;
                                if (!ps) return null;
                                const b = ps.batting;
                                const bl = ps.bowling;
                                return (
                                    <div 
                                        key={p.id} 
                                        onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} 
                                        className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-teal-500/50 transition cursor-pointer"
                                    >
                                        <div className="flex justify-between items-start mb-2.5">
                                            <div>
                                                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h4>
                                                <p className="text-[11px] text-slate-500">{p.teamName}</p>
                                            </div>
                                            <span className={`text-[10px] px-2 py-0.5 rounded font-black text-white ${p.role === 'BT' ? 'bg-blue-600' : p.role === 'BL' ? 'bg-red-600' : 'bg-amber-600'}`}>{p.role}</span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/50">
                                                <p className="text-[10px] text-teal-600 dark:text-teal-400 uppercase font-black mb-1">Powerplay (Overs 1-6)</p>
                                                <p className="text-xs font-mono">Bat: <span className="font-black text-slate-900 dark:text-white">{b.pp.runs}r</span> ({b.pp.balls}b, {b.pp.dismissals}w)</p>
                                                <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400 font-bold">Bowl: {bl.pp.wickets}w / {bl.pp.runsConceded}r</p>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/50">
                                                <p className="text-[10px] text-amber-600 dark:text-amber-400 uppercase font-black mb-1">Middle (Overs 7-15)</p>
                                                <p className="text-xs font-mono">Bat: <span className="font-black text-slate-900 dark:text-white">{b.mo.runs}r</span> ({b.mo.balls}b, {b.mo.dismissals}w)</p>
                                                <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400 font-bold">Bowl: {bl.mo.wickets}w / {bl.mo.runsConceded}r</p>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/50">
                                                <p className="text-[10px] text-red-500 uppercase font-black mb-1">Death (Overs 16-20)</p>
                                                <p className="text-xs font-mono">Bat: <span className="font-black text-slate-900 dark:text-white">{b.do.runs}r</span> ({b.do.balls}b, {b.do.dismissals}w)</p>
                                                <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400 font-bold">Bowl: {bl.do.wickets}w / {bl.do.runsConceded}r</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                ) : (
                    <div className="space-y-4 max-w-4xl mx-auto pb-16">
                        {/* Milestone Sub-Category Selector */}
                        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                            {[
                                { id: 'all', label: 'All Records', icon: '🏆' },
                                { id: 'speed', label: 'Fastest 50s & 100s', icon: '⚡' },
                                { id: 'centuries', label: 'Most 100s & 50s', icon: '💯' },
                                { id: 'scores', label: 'Highest Individual Scores', icon: '🌟' },
                                { id: 'bowling', label: '5-Wkt Hauls & Best Bowling', icon: '🎯' },
                            ].map(cat => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setMilestoneCategory(cat.id as any)}
                                    className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                        milestoneCategory === cat.id
                                            ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 shadow-sm'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <span>{cat.icon}</span>
                                    <span>{cat.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* 1. Fastest Fifties */}
                        {(milestoneCategory === 'all' || milestoneCategory === 'speed') && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                    <h3 className="font-black text-sm uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-2">
                                        <Zap className="w-4 h-4 text-amber-500" />
                                        <span>Fastest Half-Centuries (50s)</span>
                                    </h3>
                                    <span className="text-xs text-slate-400 font-mono font-bold">Balls Faced</span>
                                </div>
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left bg-slate-50 dark:bg-slate-900/50 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                                            <th className="p-2.5">Player</th>
                                            <th className="p-2.5 text-center">Format</th>
                                            <th className="p-2.5 text-right">Balls to 50</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {sortedFastestFifties.length === 0 ? (
                                            <tr><td colSpan={3} className="p-6 text-center text-slate-400 italic">No half-centuries recorded in {selectedFormatOption} yet.</td></tr>
                                        ) : (
                                            sortedFastestFifties.slice(0, 30).map((p, idx) => (
                                                <tr key={p.id} onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                                                    <td className="p-2.5 font-bold">
                                                        <span className="text-slate-400 mr-2 font-mono">{idx + 1}</span>
                                                        <span className="text-slate-900 dark:text-white">{p.name}</span>
                                                        <span className="text-[11px] text-slate-400 font-normal block">{p.teamName}</span>
                                                    </td>
                                                    <td className="p-2.5 text-center text-slate-400 font-medium">{selectedFormatOption}</td>
                                                    <td className="p-2.5 text-right font-black font-mono text-sm text-amber-500 dark:text-amber-400">{p.displayStats.fastestFifty} balls</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* 2. Fastest Centuries */}
                        {(milestoneCategory === 'all' || milestoneCategory === 'speed') && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                    <h3 className="font-black text-sm uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-2">
                                        <Sparkles className="w-4 h-4 text-cyan-400" />
                                        <span>Fastest Centuries (100s)</span>
                                    </h3>
                                    <span className="text-xs text-slate-400 font-mono font-bold">Balls Faced</span>
                                </div>
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left bg-slate-50 dark:bg-slate-900/50 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                                            <th className="p-2.5">Player</th>
                                            <th className="p-2.5 text-center">Format</th>
                                            <th className="p-2.5 text-right">Balls to 100</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {sortedFastestHundreds.length === 0 ? (
                                            <tr><td colSpan={3} className="p-6 text-center text-slate-400 italic">No centuries recorded in {selectedFormatOption} yet.</td></tr>
                                        ) : (
                                            sortedFastestHundreds.slice(0, 30).map((p, idx) => (
                                                <tr key={p.id} onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                                                    <td className="p-2.5 font-bold">
                                                        <span className="text-slate-400 mr-2 font-mono">{idx + 1}</span>
                                                        <span className="text-slate-900 dark:text-white">{p.name}</span>
                                                        <span className="text-[11px] text-slate-400 font-normal block">{p.teamName}</span>
                                                    </td>
                                                    <td className="p-2.5 text-center text-slate-400 font-medium">{selectedFormatOption}</td>
                                                    <td className="p-2.5 text-right font-black font-mono text-sm text-cyan-500 dark:text-cyan-400">{p.displayStats.fastestHundred} balls</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* 3. Most Centuries & Fifties (Essential for One-Day & FC) */}
                        {(milestoneCategory === 'all' || milestoneCategory === 'centuries') && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                    <h3 className="font-black text-sm uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-2">
                                        <Trophy className="w-4 h-4 text-yellow-500" />
                                        <span>Most Centuries (100s) & Fifties (50s)</span>
                                    </h3>
                                    <span className="text-xs text-slate-400 font-mono font-bold">100s / 50s</span>
                                </div>
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left bg-slate-50 dark:bg-slate-900/50 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                                            <th className="p-2.5">Player</th>
                                            <th className="p-2.5 text-center">Innings</th>
                                            <th className="p-2.5 text-center">Runs</th>
                                            <th className="p-2.5 text-center font-bold text-yellow-500">100s</th>
                                            <th className="p-2.5 text-center font-bold text-amber-500">50s</th>
                                            <th className="p-2.5 text-right">HS</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {sortedMostCenturies.length === 0 ? (
                                            <tr><td colSpan={6} className="p-6 text-center text-slate-400 italic">No milestone scores recorded in {selectedFormatOption} yet.</td></tr>
                                        ) : (
                                            sortedMostCenturies.slice(0, 30).map((p, idx) => (
                                                <tr key={p.id} onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                                                    <td className="p-2.5 font-bold">
                                                        <span className="text-slate-400 mr-2 font-mono">{idx + 1}</span>
                                                        <span className="text-slate-900 dark:text-white">{p.name}</span>
                                                        <span className="text-[11px] text-slate-400 font-normal block">{p.teamName}</span>
                                                    </td>
                                                    <td className="p-2.5 text-center text-slate-400 font-mono">{p.displayStats.inningsBatting || p.displayStats.matches}</td>
                                                    <td className="p-2.5 text-center font-bold text-slate-900 dark:text-white font-mono">{p.displayStats.runs}</td>
                                                    <td className="p-2.5 text-center font-black font-mono text-yellow-500 dark:text-yellow-400">{p.displayStats.hundreds || 0}</td>
                                                    <td className="p-2.5 text-center font-black font-mono text-amber-500 dark:text-amber-400">{p.displayStats.fifties || 0}</td>
                                                    <td className="p-2.5 text-right font-black font-mono text-teal-600 dark:text-teal-400">{p.displayStats.highestScore}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* 4. Highest Individual Scores (Key for FC 200s and ODI 150s) */}
                        {(milestoneCategory === 'all' || milestoneCategory === 'scores') && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                    <h3 className="font-black text-sm uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-2">
                                        <Award className="w-4 h-4 text-emerald-500" />
                                        <span>Highest Individual Scores (HS)</span>
                                    </h3>
                                    <span className="text-xs text-slate-400 font-mono font-bold">Top Inning Score</span>
                                </div>
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left bg-slate-50 dark:bg-slate-900/50 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                                            <th className="p-2.5">Player</th>
                                            <th className="p-2.5 text-center">Format</th>
                                            <th className="p-2.5 text-center">Total Runs</th>
                                            <th className="p-2.5 text-center">Average</th>
                                            <th className="p-2.5 text-right">Highest Score</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {sortedHighestScores.length === 0 ? (
                                            <tr><td colSpan={5} className="p-6 text-center text-slate-400 italic">No 50+ scores recorded in {selectedFormatOption} yet.</td></tr>
                                        ) : (
                                            sortedHighestScores.slice(0, 30).map((p, idx) => (
                                                <tr key={p.id} onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                                                    <td className="p-2.5 font-bold">
                                                        <span className="text-slate-400 mr-2 font-mono">{idx + 1}</span>
                                                        <span className="text-slate-900 dark:text-white">{p.name}</span>
                                                        <span className="text-[11px] text-slate-400 font-normal block">{p.teamName}</span>
                                                    </td>
                                                    <td className="p-2.5 text-center text-slate-400 font-medium">{selectedFormatOption}</td>
                                                    <td className="p-2.5 text-center font-bold text-slate-900 dark:text-white font-mono">{p.displayStats.runs}</td>
                                                    <td className="p-2.5 text-center text-slate-400 font-mono font-medium">{p.displayStats.average?.toFixed(1) || '0.0'}</td>
                                                    <td className="p-2.5 text-right font-black font-mono text-base text-emerald-600 dark:text-emerald-400">{p.displayStats.highestScore}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* 5. Five-Wicket Hauls & Best Bowling Figures (Crucial FC & One-Day Bowling Milestones) */}
                        {(milestoneCategory === 'all' || milestoneCategory === 'bowling') && (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                    <h3 className="font-black text-sm uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-2">
                                        <Flame className="w-4 h-4 text-rose-500" />
                                        <span>5-Wicket Hauls & Best Bowling Figures</span>
                                    </h3>
                                    <span className="text-xs text-slate-400 font-mono font-bold">5w / BBI</span>
                                </div>
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left bg-slate-50 dark:bg-slate-900/50 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                                            <th className="p-2.5">Bowler</th>
                                            <th className="p-2.5 text-center">Wickets</th>
                                            <th className="p-2.5 text-center font-bold text-rose-500">5-fers</th>
                                            <th className="p-2.5 text-center font-bold text-cyan-500">3-fers</th>
                                            <th className="p-2.5 text-center">Econ</th>
                                            <th className="p-2.5 text-right">Best Bowling</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {sortedFiveWicketHauls.length === 0 ? (
                                            <tr><td colSpan={6} className="p-6 text-center text-slate-400 italic">No multi-wicket hauls recorded in {selectedFormatOption} yet.</td></tr>
                                        ) : (
                                            sortedFiveWicketHauls.slice(0, 30).map((p, idx) => (
                                                <tr key={p.id} onClick={() => viewPlayerProfile(p, selectedFormatOption === 'Overall' ? Format.T20 : selectedFormatOption)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                                                    <td className="p-2.5 font-bold">
                                                        <span className="text-slate-400 mr-2 font-mono">{idx + 1}</span>
                                                        <span className="text-slate-900 dark:text-white">{p.name}</span>
                                                        <span className="text-[11px] text-slate-400 font-normal block">{p.teamName}</span>
                                                    </td>
                                                    <td className="p-2.5 text-center font-bold text-slate-900 dark:text-white font-mono">{p.displayStats.wickets}</td>
                                                    <td className="p-2.5 text-center font-black font-mono text-rose-500 dark:text-rose-400">{p.displayStats.fiveWicketHauls || 0}</td>
                                                    <td className="p-2.5 text-center font-black font-mono text-cyan-500 dark:text-cyan-400">{p.displayStats.threeWicketHauls || 0}</td>
                                                    <td className="p-2.5 text-center text-slate-400 font-mono">{p.displayStats.economy?.toFixed(2) || '0.00'}</td>
                                                    <td className="p-2.5 text-right font-black font-mono text-sm text-rose-600 dark:text-rose-400">{p.displayStats.bestBowling || '-'}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Stats;
