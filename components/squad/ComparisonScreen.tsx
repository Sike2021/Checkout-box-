import React, { useState, useMemo } from 'react';
import { GameData, Format } from '../../types';
import { BroadcastBackdrop, BroadcastTeamShield, CountryFlag } from '../match/BroadcastGraphics';
import { backfillRecordsFromGameData, compareBestBowlingFigures } from '../../utils/career/careerEngines';

interface ComparisonScreenProps {
    gameData: GameData;
}

const EMPTY_FORMAT_STATS = {
    matches: 0, runs: 0, average: 0, strikeRate: 0, highestScore: 0, hundreds: 0, fifties: 0,
    wickets: 0, bowlingAverage: 0, economy: 0, bestBowling: '-', ballsFaced: 0, ballsBowled: 0,
    runsConceded: 0, dismissals: 0,
};

const ComparisonScreen: React.FC<ComparisonScreenProps> = ({ gameData }) => {
    const [comparisonType, setComparisonType] = useState<'player-vs-player' | 'team-vs-team' | 'player-vs-team'>('player-vs-player');
    const [selection1, setSelection1] = useState('');
    const [selection2, setSelection2] = useState('');
    const [pvpFormat, setPvpFormat] = useState<Format>(gameData.currentFormat);

    const sortedPlayers = useMemo(() => [...gameData.allPlayers].sort((a, b) => a.name.localeCompare(b.name)), [gameData.allPlayers]);
    const sortedTeams = useMemo(() => [...gameData.teams].sort((a, b) => a.name.localeCompare(b.name)), [gameData.teams]);

    // Ensure comparisons always have accurate records even for older saves without populated records
    const resolvedRecords = useMemo(() => {
        const stored = gameData.records;
        if (stored && (stored.teamVsTeam?.length > 0 || stored.playerVsTeam?.length > 0)) {
            return stored;
        }
        return backfillRecordsFromGameData(gameData);
    }, [gameData]);

    const handleTypeChange = (type: 'player-vs-player' | 'team-vs-team' | 'player-vs-team') => {
        setComparisonType(type);
        setSelection1('');
        setSelection2('');
    };

    const renderSelectionDropdowns = () => {
        let options1: any[] = [];
        let options2: any[] = [];
        let label1 = '', label2 = '';

        switch (comparisonType) {
            case 'player-vs-player':
                options1 = sortedPlayers;
                options2 = sortedPlayers;
                label1 = 'Player 1';
                label2 = 'Player 2';
                break;
            case 'team-vs-team':
                options1 = sortedTeams;
                options2 = sortedTeams;
                label1 = 'Team 1';
                label2 = 'Team 2';
                break;
            case 'player-vs-team':
                options1 = sortedPlayers;
                options2 = sortedTeams;
                label1 = 'Player';
                label2 = 'Team';
                break;
        }

        return (
            <div className="flex items-end gap-2 sm:gap-4 my-3">
                <div className="flex-1 min-w-0">
                    <label htmlFor="cmp-select-1" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-purple-200/80 mb-1">{label1}</label>
                    <select
                        id="cmp-select-1"
                        value={selection1}
                        onChange={e => setSelection1(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white dark:bg-[#150833] border border-slate-300 dark:border-white/20 text-sm font-semibold text-slate-900 dark:text-white"
                    >
                        <option value="">Select {label1}...</option>
                        {options1.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                </div>
                <span className="font-broadcast text-lg font-extrabold text-fuchsia-600 dark:text-amber-300 pb-2 shrink-0">VS</span>
                <div className="flex-1 min-w-0">
                    <label htmlFor="cmp-select-2" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-purple-200/80 mb-1">{label2}</label>
                    <select
                        id="cmp-select-2"
                        value={selection2}
                        onChange={e => setSelection2(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-white dark:bg-[#150833] border border-slate-300 dark:border-white/20 text-sm font-semibold text-slate-900 dark:text-white"
                    >
                        <option value="">Select {label2}...</option>
                        {options2.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                </div>
            </div>
        );
    };

    const StatRow = ({
        label,
        value1,
        value2,
        mode = 'higher',
    }: {
        label: string;
        value1: number | string;
        value2: number | string;
        mode?: 'higher' | 'lower' | 'bowlingFigures';
    }) => {
        const display1 = typeof value1 === 'number' ? Number(value1.toFixed(2)) : (value1 || '-');
        const display2 = typeof value2 === 'number' ? Number(value2.toFixed(2)) : (value2 || '-');

        let isBetter1 = false;
        let isBetter2 = false;

        if (mode === 'bowlingFigures') {
            const cmp = compareBestBowlingFigures(String(value1), String(value2));
            isBetter1 = cmp > 0;
            isBetter2 = cmp < 0;
        } else {
            const n1 = typeof value1 === 'number' ? value1 : Number(value1) || 0;
            const n2 = typeof value2 === 'number' ? value2 : Number(value2) || 0;
            if (mode === 'lower') {
                isBetter1 = n1 > 0 && (n2 === 0 || n1 < n2);
                isBetter2 = n2 > 0 && (n1 === 0 || n2 < n1);
            } else {
                isBetter1 = n1 > n2;
                isBetter2 = n2 > n1;
            }
        }

        return (
            <div className="flex justify-between items-center py-2 px-2 border-b border-slate-200 dark:border-white/10 text-sm tabular-nums">
                <span className={`w-1/3 text-left font-mono-tab font-bold ${isBetter1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>{display1}</span>
                <span className="w-1/3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/75">{label}</span>
                <span className={`w-1/3 text-right font-mono-tab font-bold ${isBetter2 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>{display2}</span>
            </div>
        );
    };

    const renderComparisonResult = () => {
        if (!selection1 || !selection2 || selection1 === selection2) {
            return (
                <div className="bg-white dark:bg-[#150833]/80 border border-slate-200 dark:border-white/15 rounded-2xl p-8 text-center mt-4">
                    <p className="font-broadcast text-lg uppercase tracking-wide text-slate-700 dark:text-white">Select Two Sides or Players</p>
                    <p className="text-xs text-slate-500 dark:text-purple-200/70 mt-1">Choose two distinct entries above to compare career numbers and head-to-head records.</p>
                </div>
            );
        }

        switch (comparisonType) {
            case 'player-vs-player': {
                const p1 = gameData.allPlayers.find(p => p.id === selection1);
                const p2 = gameData.allPlayers.find(p => p.id === selection2);
                if (!p1 || !p2) return null;

                const s1 = { ...EMPTY_FORMAT_STATS, ...(p1.stats?.[pvpFormat] || {}) };
                const s2 = { ...EMPTY_FORMAT_STATS, ...(p2.stats?.[pvpFormat] || {}) };
                const h2hForward = resolvedRecords.batterVsBowler.find(r => r.batterId === p1.id && r.bowlerId === p2.id);
                const h2hReverse = resolvedRecords.batterVsBowler.find(r => r.batterId === p2.id && r.bowlerId === p1.id);

                const batAvg1 = s1.average || (s1.dismissals > 0 ? s1.runs / s1.dismissals : s1.runs);
                const batAvg2 = s2.average || (s2.dismissals > 0 ? s2.runs / s2.dismissals : s2.runs);
                const sr1 = s1.strikeRate || (s1.ballsFaced > 0 ? (s1.runs / s1.ballsFaced) * 100 : 0);
                const sr2 = s2.strikeRate || (s2.ballsFaced > 0 ? (s2.runs / s2.ballsFaced) * 100 : 0);
                const bowlAvg1 = s1.wickets > 0 ? (s1.bowlingAverage || s1.runsConceded / s1.wickets) : 0;
                const bowlAvg2 = s2.wickets > 0 ? (s2.bowlingAverage || s2.runsConceded / s2.wickets) : 0;
                const econ1 = s1.economy || (s1.ballsBowled > 0 ? (s1.runsConceded / s1.ballsBowled) * 6 : 0);
                const econ2 = s2.economy || (s2.ballsBowled > 0 ? (s2.runsConceded / s2.ballsBowled) * 6 : 0);

                return (
                    <div className="bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 rounded-2xl p-4 space-y-4">
                        <div className="flex justify-between items-center font-broadcast text-xl uppercase tracking-wide pb-2 border-b border-slate-200 dark:border-white/15">
                           <div className="w-2/5 flex items-center gap-2 min-w-0">
                               <CountryFlag nationality={p1.nationality} size="sm" />
                               <span className="truncate text-slate-900 dark:text-white font-extrabold">{p1.name}</span>
                           </div>
                           <span className="w-1/5 text-center text-sm text-fuchsia-600 dark:text-amber-300 font-extrabold">VS</span>
                           <div className="w-2/5 flex items-center justify-end gap-2 min-w-0">
                               <span className="truncate text-slate-900 dark:text-white font-extrabold text-right">{p2.name}</span>
                               <CountryFlag nationality={p2.nationality} size="sm" />
                           </div>
                        </div>

                        <div>
                            <h4 className="font-broadcast text-xs uppercase tracking-widest text-fuchsia-700 dark:text-amber-300 mb-1">Batting Career</h4>
                            <StatRow label="Matches" value1={s1.matches} value2={s2.matches} mode="higher" />
                            <StatRow label="Runs" value1={s1.runs} value2={s2.runs} mode="higher" />
                            <StatRow label="Bat Avg" value1={batAvg1} value2={batAvg2} mode="higher" />
                            <StatRow label="SR" value1={sr1} value2={sr2} mode="higher" />
                            <StatRow label="HS" value1={s1.highestScore} value2={s2.highestScore} mode="higher" />
                            <StatRow label="100s" value1={s1.hundreds} value2={s2.hundreds} mode="higher" />
                            <StatRow label="50s" value1={s1.fifties} value2={s2.fifties} mode="higher" />
                        </div>

                        <div>
                            <h4 className="font-broadcast text-xs uppercase tracking-widest text-fuchsia-700 dark:text-amber-300 mb-1">Bowling Career</h4>
                            <StatRow label="Wickets" value1={s1.wickets} value2={s2.wickets} mode="higher" />
                            <StatRow label="Bowl Avg" value1={bowlAvg1} value2={bowlAvg2} mode="lower" />
                            <StatRow label="Econ" value1={econ1} value2={econ2} mode="lower" />
                            <StatRow label="Best" value1={s1.bestBowling || '-'} value2={s2.bestBowling || '-'} mode="bowlingFigures" />
                        </div>

                        {(h2hForward || h2hReverse) && (
                            <div className="space-y-2">
                                {[h2hForward, h2hReverse].filter(Boolean).map((h2h, idx) => (
                                    <div key={idx} className="p-3.5 bg-slate-100 dark:bg-black/35 border border-slate-200 dark:border-white/10 rounded-xl text-center">
                                        <h4 className="font-broadcast text-xs uppercase tracking-widest text-amber-600 dark:text-amber-300 mb-1">Direct Matchup</h4>
                                        <p className="text-sm text-slate-800 dark:text-slate-100">
                                            <strong>{h2h!.batterName}</strong> batting vs <strong>{h2h!.bowlerName}</strong>
                                        </p>
                                        <p className="mt-1 font-mono-tab text-sm text-slate-900 dark:text-white">
                                            <strong>{h2h!.runs}</strong> runs · <strong>{h2h!.balls}</strong> balls · SR <strong>{h2h!.balls > 0 ? ((h2h!.runs / h2h!.balls) * 100).toFixed(1) : '0.0'}</strong> · <strong className="text-rose-600 dark:text-rose-400">{h2h!.dismissals}</strong> wkts
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            }
            case 'team-vs-team': {
                const t1 = gameData.teams.find(t => t.id === selection1);
                const t2 = gameData.teams.find(t => t.id === selection2);
                if (!t1 || !t2) return null;

                const record = resolvedRecords.teamVsTeam.find(
                    r => (r.teamAId === t1.id && r.teamBId === t2.id) || (r.teamAId === t2.id && r.teamBId === t1.id)
                );
                const t1IsA = record ? record.teamAId === t1.id : true;
                const t1Wins = record ? (t1IsA ? record.teamAWins : (record.teamBWins ?? (record.matches - record.teamAWins - (record.draws || 0)))) : 0;
                const t2Wins = record ? (t1IsA ? (record.teamBWins ?? (record.matches - record.teamAWins - (record.draws || 0))) : record.teamAWins) : 0;
                const draws = record?.draws || 0;
                const total = record?.matches || 0;
                const t1Pct = total > 0 ? Math.round((t1Wins / total) * 100) : 0;
                const t2Pct = total > 0 ? Math.round((t2Wins / total) * 100) : 0;

                const formatEntries = record?.byFormat
                    ? (Object.entries(record.byFormat) as [Format, { matches: number; teamAWins: number; teamBWins: number; draws: number }][]).filter(([, v]) => v.matches > 0)
                    : [];

                return (
                    <div className="bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 rounded-2xl p-6 text-center space-y-4">
                        <div className="flex items-center justify-center gap-4">
                            <div className="flex flex-col items-center gap-1.5">
                                <BroadcastTeamShield teamNameOrId={t1.id} gameData={gameData} size="md" />
                                <span className="font-broadcast text-lg font-extrabold uppercase text-slate-900 dark:text-white">{t1.name}</span>
                                <span className="text-[11px] font-mono text-slate-500 dark:text-purple-200/70">{t1Pct}% win</span>
                            </div>
                            <span className="font-broadcast text-2xl font-extrabold text-amber-500">VS</span>
                            <div className="flex flex-col items-center gap-1.5">
                                <BroadcastTeamShield teamNameOrId={t2.id} gameData={gameData} size="md" />
                                <span className="font-broadcast text-lg font-extrabold uppercase text-slate-900 dark:text-white">{t2.name}</span>
                                <span className="text-[11px] font-mono text-slate-500 dark:text-purple-200/70">{t2Pct}% win</span>
                            </div>
                        </div>
                        <p className="text-xs uppercase tracking-widest text-slate-500 dark:text-purple-200/75 font-bold">All-Time Head-to-Head</p>
                        <div className="font-mono-tab text-5xl font-extrabold tabular-nums">
                            <span className={t1Wins > t2Wins ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}>{t1Wins}</span>
                            <span className="mx-4 text-slate-400">-</span>
                            <span className={t2Wins > t1Wins ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}>{t2Wins}</span>
                        </div>
                        <p className="text-xs font-mono-tab text-slate-600 dark:text-slate-300">
                            Matches: {total}{draws > 0 ? ` · Draws/NR: ${draws}` : ''}
                        </p>

                        {formatEntries.length > 0 && (
                            <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-1.5 text-left">
                                <div className="text-[10px] font-black uppercase tracking-widest text-amber-500 text-center mb-1">Format Breakdown</div>
                                {formatEntries.map(([fmt, b]) => {
                                    const w1 = t1IsA ? b.teamAWins : b.teamBWins;
                                    const w2 = t1IsA ? b.teamBWins : b.teamAWins;
                                    return (
                                        <div key={fmt} className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-black/30 tabular-nums">
                                            <span className="font-semibold text-slate-700 dark:text-purple-100 truncate pr-2">{fmt}</span>
                                            <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0">
                                                {w1} - {w2}{b.draws > 0 ? ` (${b.draws} D/NR)` : ''}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            }
            case 'player-vs-team': {
                const player = gameData.allPlayers.find(p => p.id === selection1);
                const team = gameData.teams.find(t => t.id === selection2);
                if (!player || !team) return null;

                const record = resolvedRecords.playerVsTeam.find(r => r.playerId === player.id && r.vsTeamId === team.id);

                if (!record) {
                    return (
                        <div className="bg-white dark:bg-[#150833]/80 border border-slate-200 dark:border-white/15 rounded-2xl p-6 text-center mt-4">
                            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{player.name} has no recorded matches against {team.name}.</p>
                        </div>
                    );
                }

                const batAvg = record.dismissals > 0 ? (record.runs / record.dismissals).toFixed(2) : (record.runs > 0 ? `${record.runs}*` : '0.00');
                const batSr = record.balls > 0 ? ((record.runs / record.balls) * 100).toFixed(1) : '0.0';
                const bowlEcon = record.ballsBowled > 0 ? ((record.runsConceded / record.ballsBowled) * 6).toFixed(2) : '0.00';
                const bowlAvg = record.wickets > 0 ? (record.runsConceded / record.wickets).toFixed(2) : '-';

                return (
                    <div className="bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 rounded-2xl p-4 space-y-4">
                        <div className="flex items-center justify-center gap-3 pb-2 border-b border-slate-200 dark:border-white/15">
                            <CountryFlag nationality={player.nationality} size="sm" />
                            <h3 className="font-broadcast text-xl font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                                {player.name} vs {team.name}
                            </h3>
                            <BroadcastTeamShield teamNameOrId={team.id} gameData={gameData} size="xs" />
                        </div>
                        <div>
                            <h4 className="font-broadcast text-xs uppercase tracking-widest text-fuchsia-700 dark:text-amber-300 mb-2">Batting vs {team.name}</h4>
                            <div className="grid grid-cols-4 gap-2 text-center bg-slate-100 dark:bg-black/35 p-3 rounded-xl tabular-nums">
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{record.runs}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">Runs</p></div>
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{batAvg}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">Avg</p></div>
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{batSr}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">SR</p></div>
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{record.dismissals}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">Outs</p></div>
                            </div>
                        </div>
                        <div>
                            <h4 className="font-broadcast text-xs uppercase tracking-widest text-fuchsia-700 dark:text-amber-300 mb-2">Bowling vs {team.name}</h4>
                            <div className="grid grid-cols-4 gap-2 text-center bg-slate-100 dark:bg-black/35 p-3 rounded-xl tabular-nums">
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{record.wickets}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">Wkts</p></div>
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{record.runsConceded}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">Runs</p></div>
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{bowlAvg}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">Avg</p></div>
                                <div><p className="font-mono-tab font-extrabold text-lg text-slate-900 dark:text-white">{bowlEcon}</p><p className="text-[11px] text-slate-500 dark:text-purple-200/75">Econ</p></div>
                            </div>
                        </div>
                    </div>
                );
            }
            default: return null;
        }
    };

    return (
        <div className="p-3 sm:p-5 space-y-4">
            <BroadcastBackdrop className="rounded-2xl border border-white/15 p-4 shadow-xl">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">Head-to-Head Analytics</div>
                <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white mt-0.5">
                    Comparison Center
                </h2>
            </BroadcastBackdrop>

            <div role="tablist" aria-label="Comparison Mode" className="grid grid-cols-3 gap-1 p-1 bg-slate-200 dark:bg-white/10 rounded-xl">
                <button type="button" role="tab" aria-selected={comparisonType === 'player-vs-player'} onClick={() => handleTypeChange('player-vs-player')} className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-broadcast font-extrabold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${comparisonType === 'player-vs-player' ? 'bg-fuchsia-600 text-white shadow' : 'text-slate-700 dark:text-purple-100'}`}>Player / Player</button>
                <button type="button" role="tab" aria-selected={comparisonType === 'team-vs-team'} onClick={() => handleTypeChange('team-vs-team')} className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-broadcast font-extrabold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${comparisonType === 'team-vs-team' ? 'bg-fuchsia-600 text-white shadow' : 'text-slate-700 dark:text-purple-100'}`}>Team / Team</button>
                <button type="button" role="tab" aria-selected={comparisonType === 'player-vs-team'} onClick={() => handleTypeChange('player-vs-team')} className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-broadcast font-extrabold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${comparisonType === 'player-vs-team' ? 'bg-fuchsia-600 text-white shadow' : 'text-slate-700 dark:text-purple-100'}`}>Player / Team</button>
            </div>

            {renderSelectionDropdowns()}

            {comparisonType === 'player-vs-player' && selection1 && selection2 && (
                <div role="tablist" aria-label="Format Filter" className="flex justify-center items-center gap-1.5 overflow-x-auto pb-1">
                    {Object.values(Format).map(f => (
                        <button type="button" role="tab" aria-selected={pvpFormat === f} key={f} onClick={() => setPvpFormat(f)} className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${pvpFormat === f ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'}`}>{f}</button>
                    ))}
                </div>
            )}

            <div>
                {renderComparisonResult()}
            </div>
        </div>
    );
};

export default ComparisonScreen;
