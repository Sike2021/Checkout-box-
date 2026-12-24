import React, { useState, useEffect, useMemo } from 'react';
import { GameData, Format, Standing, Match, WorldLeagueStanding, WorldLeagueMatch } from '../../types';
import { Category, getFormatsForCategory, getCategoryForFormat, resolveMatch, restartTournament } from '../../utils';
import { initializeWorldLeague, resolveWorldLeagueMatch, WORLD_CITY_LOGOS } from '../../utils/career/worldLeague';
import { CategoryTabs, FormatDropdown } from '../ui/SharedUI';
import { ConfirmModal } from '../ui/SharedUI';
import { RotateCcw, Globe, ShieldCheck, Trophy, Sparkles, Filter, Maximize2 } from 'lucide-react';
import { playSFX } from '../../utils/core/coreServices';
import { BroadcastBackdrop, BroadcastTeamShield } from '../match/BroadcastGraphics';
import { getTeamVisuals } from '../../utils/match/matchHelpers';

interface StandingsProps {
    gameData: GameData;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
    onViewResult?: (result: any) => void;
}

const StandingRow: React.FC<{ standing: Standing; index: number; isFirstClass: boolean; gameData: GameData }> = ({ standing, index, isFirstClass, gameData }) => {
    const teamVis = getTeamVisuals(standing.teamId || standing.teamName, gameData);
    return (
        <tr className={`border-b dark:border-white/10 transition-colors hover:bg-gray-50 dark:hover:bg-white/5 tabular-nums ${index < 4 ? 'bg-fuchsia-500/5' : ''}`}>
            <td className="p-3 font-semibold whitespace-nowrap">
                <div className="flex items-center gap-2.5">
                    <span className={`font-broadcast text-xs font-extrabold w-5 text-center ${index < 4 ? 'text-fuchsia-500 dark:text-amber-300' : 'text-gray-400'}`}>
                        {index + 1}
                    </span>
                    <div
                        className="w-6 h-6 shrink-0 rounded-sm bg-black/20 border border-white/20 p-0.5 flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: teamVis.logoSvg }}
                    />
                    <span className="font-broadcast text-base font-extrabold uppercase tracking-wide truncate max-w-[130px] sm:max-w-none">{standing.teamName}</span>
                </div>
            </td>
            <td className="p-3 text-center whitespace-nowrap font-semibold">{standing.played}</td>
            <td className="p-3 text-center whitespace-nowrap text-emerald-600 dark:text-emerald-400 font-semibold">{standing.won}</td>
            <td className="p-3 text-center whitespace-nowrap text-rose-500 font-semibold">{standing.lost}</td>
            {isFirstClass && <td className="p-3 text-center whitespace-nowrap">{standing.drawn}</td>}
            <td className="p-3 text-center font-broadcast text-lg font-extrabold text-fuchsia-600 dark:text-amber-300 whitespace-nowrap">{standing.points}</td>
            <td className="p-3 text-center font-mono text-xs whitespace-nowrap">{standing.netRunRate > 0 ? `+${standing.netRunRate.toFixed(2)}` : standing.netRunRate.toFixed(2)}</td>
        </tr>
    );
};

const WorldLeagueStandingRow: React.FC<{ standing: WorldLeagueStanding; index: number }> = ({ standing, index }) => {
    const isQualified = index < 2;
    const logoSvg = WORLD_CITY_LOGOS[standing.teamName];

    return (
        <tr className={`border-b dark:border-white/10 transition-colors hover:bg-gray-50 dark:hover:bg-white/5 tabular-nums ${isQualified ? 'bg-cyan-500/5' : ''}`}>
            <td className="p-3 font-semibold whitespace-nowrap">
                <div className="flex items-center gap-2.5">
                    <span className={`font-broadcast text-sm font-extrabold w-5 text-center ${isQualified ? 'text-cyan-400' : 'text-gray-400'}`}>
                        {index + 1}
                    </span>
                    {logoSvg ? (
                        <div className="w-6 h-6 shrink-0" dangerouslySetInnerHTML={{ __html: logoSvg }} />
                    ) : (
                        <Globe size={16} className="text-cyan-400 shrink-0" />
                    )}
                    <div className="flex items-center gap-2">
                        <span className="font-broadcast text-base font-extrabold uppercase tracking-wide truncate text-slate-900 dark:text-slate-100">{standing.teamName}</span>
                        {isQualified && (
                            <span className="font-broadcast text-[10px] text-emerald-500 dark:text-emerald-300 font-extrabold uppercase tracking-widest">
                                · QF
                            </span>
                        )}
                    </div>
                </div>
            </td>
            <td className="p-3 text-center font-semibold whitespace-nowrap">{standing.played}</td>
            <td className="p-3 text-center text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">{standing.won}</td>
            <td className="p-3 text-center text-rose-500 font-semibold whitespace-nowrap">{standing.lost}</td>
            <td className="p-3 text-center font-broadcast text-lg font-extrabold text-cyan-600 dark:text-amber-300 whitespace-nowrap">{standing.points}</td>
            <td className="p-3 text-center font-mono text-xs whitespace-nowrap">{standing.netRunRate > 0 ? `+${standing.netRunRate.toFixed(2)}` : standing.netRunRate.toFixed(2)}</td>
        </tr>
    );
};

const FixtureItem: React.FC<{ match: Match; resolved: Match; result?: any; gameData: GameData; onViewResult?: (result: any) => void; onWatchHighlights?: (result: any) => void }> = ({ match, resolved, result, gameData, onViewResult, onWatchHighlights }) => {
    const teamAVis = getTeamVisuals(resolved.teamA, gameData);
    const teamBVis = getTeamVisuals(resolved.teamB, gameData);

    return (
        <div className="broadcast-glass broadcast-chamfer-br rounded-xl overflow-hidden text-white shadow-lg">
            <div className="flex justify-between items-center px-3 py-1.5 bg-black/40 border-b border-white/15 font-broadcast text-xs uppercase tracking-widest text-fuchsia-200">
                <span>MATCH {match.matchNumber}</span>
                <span>{match.date}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
                <div
                    className="px-3 py-2 flex items-center justify-between gap-2"
                    style={{ background: `linear-gradient(90deg, ${teamAVis.primaryColor}99 0%, transparent 90%)` }}
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <BroadcastTeamShield teamNameOrId={resolved.teamA} gameData={gameData} size="xs" />
                        <span className="font-broadcast text-lg font-extrabold uppercase truncate">{resolved.teamA}</span>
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
                    className="px-3 py-2 flex items-center justify-between gap-2"
                    style={{ background: `linear-gradient(270deg, ${teamBVis.primaryColor}99 0%, transparent 90%)` }}
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <BroadcastTeamShield teamNameOrId={resolved.teamB} gameData={gameData} size="xs" />
                        <span className="font-broadcast text-lg font-extrabold uppercase truncate">{resolved.teamB}</span>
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
            {result && (
                <div className="px-3 py-2 bg-black/40 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2">
                    <p className="font-broadcast text-sm font-extrabold uppercase tracking-wide text-amber-300">{result.summary}</p>
                    <div className="flex items-center gap-1.5 shrink-0">
                        {onViewResult && (
                            <button
                                onClick={() => onViewResult(result)}
                                className="font-broadcast text-xs bg-white/15 hover:bg-white/25 border border-white/25 text-white px-3 py-1 rounded-md font-bold uppercase tracking-wider transition-all cursor-pointer"
                            >
                                Broadcast Summary
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const WorldLeagueFixtureItem: React.FC<{ match: WorldLeagueMatch; resolved: WorldLeagueMatch; onViewResult?: (result: any) => void; onWatchHighlights?: (result: any) => void }> = ({ match, resolved, onViewResult, onWatchHighlights }) => {
    const logoA = WORLD_CITY_LOGOS[resolved.teamA];
    const logoB = WORLD_CITY_LOGOS[resolved.teamB];

    return (
        <div className={`p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm transition-all ${match.result ? 'bg-white dark:bg-gray-800/60' : 'bg-gray-50 dark:bg-gray-900/40'}`}>
            <div className="flex justify-between items-center text-[10px] mb-1.5 text-gray-400 uppercase tracking-wider font-extrabold">
                <div className="flex items-center gap-1.5">
                    <span className="bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded text-[9px] font-black">{match.stage}</span>
                    {match.group && <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded text-[9px]">{match.group}</span>}
                </div>
                <span>{match.date} • {match.matchNumber}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 px-2 bg-slate-100 dark:bg-slate-950/60 rounded-lg">
                <div className="flex items-center gap-2 flex-1">
                    {logoA && <div className="w-5 h-5 shrink-0" dangerouslySetInnerHTML={{ __html: logoA }} />}
                    <span className="font-bold text-sm truncate text-slate-900 dark:text-slate-100">{resolved.teamA}</span>
                </div>
                <span className="mx-2 text-xs text-gray-400 font-bold uppercase">vs</span>
                <div className="flex items-center gap-2 flex-1 justify-end">
                    <span className="font-bold text-sm truncate text-slate-900 dark:text-slate-100 text-right">{resolved.teamB}</span>
                    {logoB && <div className="w-5 h-5 shrink-0" dangerouslySetInnerHTML={{ __html: logoB }} />}
                </div>
            </div>
            {match.result && (
                <div className="text-center text-[11px] mt-2 pt-1.5 border-t border-gray-200/50 dark:border-gray-700/50">
                    <p className="text-cyan-600 dark:text-cyan-400 font-bold italic mb-1.5">{match.result.summary}</p>
                    <div className="flex items-center justify-center gap-1.5">
                        {onViewResult && (
                            <button 
                                onClick={() => onViewResult(match.result)}
                                className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-1 rounded-full font-bold uppercase tracking-wider transition-all"
                            >
                                Scorecard
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const Standings: React.FC<StandingsProps> = ({ gameData, setGameData, showFeedback, onViewResult }) => {
    const [category, setCategory] = useState<Category>(getCategoryForFormat(gameData.currentFormat));
    const [selectedFormat, setSelectedFormat] = useState<Format>(gameData.currentFormat);
    const [view, setView] = useState<'standings' | 'fixtures'>('standings');
    const [selectedWlGroup, setSelectedWlGroup] = useState<'ALL' | 'Group A' | 'Group B' | 'Group C' | 'Group D'>('ALL');
    const [selectedWlStage, setSelectedWlStage] = useState<'ALL' | 'Group Stage' | 'Quarter-Finals' | 'Semi-Finals' | 'Final'>('ALL');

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

    const standings = gameData.standings[selectedFormat] || [];
    const schedule = gameData.schedule[selectedFormat] || [];
    const isFirstClass = selectedFormat === Format.SHIELD;

    const [showConfirmRestart, setShowConfirmRestart] = useState(false);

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

    // Filter World League Standings
    const wlGroups: ('Group A' | 'Group B' | 'Group C' | 'Group D')[] = ['Group A', 'Group B', 'Group C', 'Group D'];
    const activeWlGroups = selectedWlGroup === 'ALL' ? wlGroups : [selectedWlGroup];

    // Filter World League Matches
    const filteredWlMatches = useMemo(() => {
        if (!wlState) return [];
        return wlState.matches.filter(m => {
            if (selectedWlStage !== 'ALL' && m.stage !== selectedWlStage) return false;
            if (selectedWlGroup !== 'ALL' && m.group && m.group !== selectedWlGroup) return false;
            return true;
        });
    }, [wlState, selectedWlStage, selectedWlGroup]);

    return (
        <div className="p-3 sm:p-4 flex flex-col h-full overflow-hidden">
            <BroadcastBackdrop className="rounded-xl border border-white/20 px-4 py-3 mb-3 flex justify-between items-center shadow-lg">
                <div>
                    <span className="font-broadcast text-[11px] uppercase tracking-[0.2em] text-fuchsia-300 block">
                        TOURNAMENT TABLE
                    </span>
                    <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
                        LEAGUES &amp; STANDINGS
                    </h2>
                </div>
                {setGameData && (
                    <button
                        onClick={handleRestartCurrentTournament}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-black/40 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/40 rounded-lg font-broadcast text-xs uppercase tracking-wider font-extrabold transition-all active:scale-95 shadow-sm cursor-pointer"
                        title="Restart this tournament"
                    >
                        <RotateCcw size={13} />
                        <span>Restart Tournament</span>
                    </button>
                )}
            </BroadcastBackdrop>
            
            <CategoryTabs category={category} setCategory={setCategory} />
            <FormatDropdown category={category} selectedFormat={selectedFormat} setSelectedFormat={setSelectedFormat} />

            {/* View Switcher: Standings vs Fixtures */}
            <div className="flex justify-center mb-4 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg self-center">
                <button 
                    onClick={() => setView('standings')} 
                    className={`px-6 py-1.5 text-xs font-bold rounded-md transition-all ${view === 'standings' ? 'bg-white dark:bg-gray-700 shadow-sm text-teal-500' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                    Standings
                </button>
                <button 
                    onClick={() => setView('fixtures')} 
                    className={`px-6 py-1.5 text-xs font-bold rounded-md transition-all ${view === 'fixtures' ? 'bg-white dark:bg-gray-700 shadow-sm text-teal-500' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                    Fixtures &amp; Results
                </button>
            </div>

            {/* World League Filters */}
            {isWorldLeague && view === 'standings' && (
                <div className="flex items-center justify-center gap-1.5 mb-4 overflow-x-auto pb-1">
                    <button
                        onClick={() => setSelectedWlGroup('ALL')}
                        className={`px-3 py-1 rounded-lg text-xs font-black uppercase transition-all ${selectedWlGroup === 'ALL' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
                    >
                        All Groups
                    </button>
                    {wlGroups.map(grp => (
                        <button
                            key={grp}
                            onClick={() => setSelectedWlGroup(grp)}
                            className={`px-3 py-1 rounded-lg text-xs font-black uppercase transition-all ${selectedWlGroup === grp ? 'bg-cyan-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
                        >
                            {grp}
                        </button>
                    ))}
                </div>
            )}

            {isWorldLeague && view === 'fixtures' && (
                <div className="flex items-center justify-center gap-1.5 mb-4 overflow-x-auto pb-1">
                    {(['ALL', 'Group Stage', 'Quarter-Finals', 'Semi-Finals', 'Final'] as const).map(stg => (
                        <button
                            key={stg}
                            onClick={() => setSelectedWlStage(stg)}
                            className={`px-3 py-1 rounded-lg text-xs font-black uppercase whitespace-nowrap transition-all ${selectedWlStage === stg ? 'bg-cyan-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
                        >
                            {stg}
                        </button>
                    ))}
                </div>
            )}

            <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700">
                {isWorldLeague ? (
                    view === 'standings' ? (
                        <div className="space-y-6">
                            {activeWlGroups.map(groupName => {
                                const groupStandings = (wlState?.standings || [])
                                    .filter(s => s.group === groupName)
                                    .sort((a, b) => b.points !== a.points ? b.points - a.points : b.netRunRate - a.netRunRate);

                                return (
                                    <div key={groupName} className="bg-white dark:bg-gray-800/30 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm">
                                        <div className="bg-slate-900 px-4 py-2.5 border-b border-gray-800 flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Trophy size={14} className="text-cyan-400" />
                                                <h3 className="font-black text-sm uppercase text-white tracking-wider">{groupName} Table</h3>
                                            </div>
                                            <span className="text-[10px] text-cyan-300 font-bold bg-cyan-950/80 border border-cyan-500/30 px-2 py-0.5 rounded">
                                                Top 2 Advance to QF
                                            </span>
                                        </div>
                                        <div className="overflow-x-auto w-full">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-gray-50 dark:bg-gray-800/50">
                                                    <tr>
                                                        <th className="p-3 font-bold text-xs uppercase tracking-wider text-gray-500">City Franchise</th>
                                                        <th className="p-3 text-center font-bold text-xs uppercase tracking-wider text-gray-500">P</th>
                                                        <th className="p-3 text-center font-bold text-xs uppercase tracking-wider text-gray-500">W</th>
                                                        <th className="p-3 text-center font-bold text-xs uppercase tracking-wider text-gray-500">L</th>
                                                        <th className="p-3 text-center font-bold text-xs uppercase tracking-wider text-gray-500">Pts</th>
                                                        <th className="p-3 text-center font-bold text-xs uppercase tracking-wider text-gray-500">NRR</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {groupStandings.map((s, index) => (
                                                        <WorldLeagueStandingRow key={s.teamId} standing={s} index={index} />
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {filteredWlMatches.map((match, index) => (
                                <WorldLeagueFixtureItem 
                                    key={match.id || index}
                                    match={match}
                                    resolved={wlState ? resolveWorldLeagueMatch(match, wlState) : match}
                                    onViewResult={onViewResult}
                                />
                            ))}
                            {filteredWlMatches.length === 0 && (
                                <div className="text-center py-10 text-gray-500 text-sm">
                                    No World League fixtures found for this filter.
                                </div>
                            )}
                        </div>
                    )
                ) : (
                    view === 'standings' ? (
                        <div className="bg-white dark:bg-[#140a2b] rounded-xl border border-gray-200 dark:border-white/20 overflow-x-auto w-full shadow-lg">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-100 dark:bg-black/40 border-b border-gray-200 dark:border-white/15">
                                    <tr>
                                        <th className="p-3 font-broadcast font-extrabold text-xs uppercase tracking-wider text-gray-600 dark:text-fuchsia-200">Team</th>
                                        <th className="p-3 text-center font-broadcast font-extrabold text-xs uppercase tracking-wider text-gray-600 dark:text-fuchsia-200">P</th>
                                        <th className="p-3 text-center font-broadcast font-extrabold text-xs uppercase tracking-wider text-gray-600 dark:text-fuchsia-200">W</th>
                                        <th className="p-3 text-center font-broadcast font-extrabold text-xs uppercase tracking-wider text-gray-600 dark:text-fuchsia-200">L</th>
                                        {isFirstClass && <th className="p-3 text-center font-broadcast font-extrabold text-xs uppercase tracking-wider text-gray-600 dark:text-fuchsia-200">D</th>}
                                        <th className="p-3 text-center font-broadcast font-extrabold text-xs uppercase tracking-wider text-gray-600 dark:text-fuchsia-200">Pts</th>
                                        <th className="p-3 text-center font-broadcast font-extrabold text-xs uppercase tracking-wider text-gray-600 dark:text-fuchsia-200">NRR</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {standings.map((s, index) => (
                                        <StandingRow key={s.teamId} standing={s} index={index} isFirstClass={isFirstClass} gameData={gameData} />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {schedule.map((match, index) => (
                                <FixtureItem 
                                    key={`${selectedFormat}-fixture-${index}`}
                                    match={match}
                                    resolved={resolveMatch(match, gameData, selectedFormat)}
                                    result={gameData.matchResults[selectedFormat]?.find(r => String(r.matchNumber) === String(match.matchNumber))}
                                    gameData={gameData}
                                    onViewResult={onViewResult}
                                />
                            ))}
                        </div>
                    )
                )}
            </div>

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

export default Standings;
