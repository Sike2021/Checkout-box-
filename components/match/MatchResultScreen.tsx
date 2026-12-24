import React, { useState, useMemo } from 'react';
import { MatchResult, Inning, GameData, LiveMatchState } from '../../types';
import { LiveMatchTacticalHub } from './LiveMatchTacticalHub';
import { BroadcastMatchSummaryBoard, BroadcastTeamShield, CountryFlag } from './BroadcastGraphics';
import { getTeamVisuals, getPlayerNationality } from '../../utils/match/matchHelpers';
import { MOMCeremonyModal } from './MOMCeremonyModal';
import { PressConferenceModal } from '../social/PressConferenceModal';
import { Maximize2, Award, Mic } from 'lucide-react';

interface ScorecardDisplayProps {
    inning: Inning;
    inningNumber: number;
    gameData?: GameData;
}

const ScorecardDisplay: React.FC<ScorecardDisplayProps> = ({ inning, inningNumber, gameData }) => {
    const getBallsFromOvers = (overs: string) => {
        const parts = overs.split('.');
        const oversN = parseInt(parts[0], 10) || 0;
        const ballsN = parseInt(parts[1] || '0', 10);
        return (oversN * 6) + ballsN;
    };

    const sortedBatting = React.useMemo(() => {
        return [...inning.batting].sort((a, b) => {
            const posA = a.battingPosition ?? 999;
            const posB = b.battingPosition ?? 999;
            return posA - posB;
        });
    }, [inning.batting]);

    const teamVis = getTeamVisuals(inning.teamId || inning.teamName, gameData);

    return (
        <div className="mb-4 rounded-xl overflow-hidden border border-white/15 bg-slate-950/90 text-white shadow-xl">
            <div
                className="flex justify-between items-center px-3.5 py-2.5 border-b border-white/20"
                style={{
                    background: `linear-gradient(90deg, ${teamVis.primaryColor}e6 0%, ${teamVis.secondaryColor}d9 70%, rgba(16,12,36,0.95) 100%)`,
                }}
            >
                <div className="flex items-center gap-2.5">
                    <BroadcastTeamShield teamNameOrId={inning.teamId || inning.teamName} gameData={gameData} size="xs" />
                    <div>
                        <h3 className="font-broadcast text-lg sm:text-xl font-extrabold uppercase tracking-wide text-white leading-none">
                            {inning.teamName}
                        </h3>
                        <span className="font-broadcast text-[11px] uppercase tracking-widest text-white/80">
                            {inningNumber === 1 ? '1st' : inningNumber === 2 ? '2nd' : inningNumber === 3 ? '3rd' : '4th'} Innings
                        </span>
                    </div>
                </div>
                <div className="text-right tabular-nums">
                    <span className="font-broadcast text-2xl sm:text-3xl font-extrabold text-white leading-none">
                        {inning.score}-{inning.wickets}
                    </span>
                    <span className="font-broadcast text-sm sm:text-base font-bold text-white/85 ml-2">
                        ({inning.overs})
                    </span>
                </div>
            </div>
            <div className="p-3 text-xs bg-[#110a24]/90">
                <h4 className="font-broadcast text-sm uppercase tracking-wider text-fuchsia-300 mb-1.5">Batting</h4>
                <table className="w-full tabular-nums">
                    <thead className="text-slate-400">
                        <tr className="border-b border-white/15">
                            <th className="text-left font-bold py-1.5 uppercase text-[10px] tracking-wider">Batter</th>
                            <th className="text-left font-bold w-1/3 uppercase text-[10px] tracking-wider">Dismissal</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">R</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">B</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">SR</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedBatting.map(p => (
                            <tr key={p.playerId} className="border-b border-white/10 hover:bg-white/5">
                                <td className="py-1.5 font-semibold flex items-center gap-1.5">
                                    <CountryFlag nationality={getPlayerNationality(p.playerId, gameData)} className="w-[15px] h-[10px]" />
                                    <span className="truncate">{p.playerName}</span>
                                </td>
                                <td className="text-slate-400 text-[11px]">{p.dismissalText}</td>
                                <td className="text-right font-extrabold text-white">{p.runs}</td>
                                <td className="text-right text-slate-300">{p.balls}</td>
                                <td className="text-right text-slate-400">{p.balls > 0 ? ((p.runs / p.balls) * 100).toFixed(0) : 0}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <h4 className="font-broadcast text-sm uppercase tracking-wider text-cyan-300 mt-4 mb-1.5">Bowling</h4>
                <table className="w-full tabular-nums">
                    <thead className="text-slate-400">
                        <tr className="border-b border-white/15">
                            <th className="text-left font-bold py-1.5 uppercase text-[10px] tracking-wider">Bowler</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">O</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">M</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">R</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">W</th>
                            <th className="text-right font-bold uppercase text-[10px] tracking-wider">Econ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {inning.bowling.map(p => (
                            <tr key={p.playerId} className="border-b border-white/10 hover:bg-white/5">
                                <td className="py-1.5 font-semibold flex items-center gap-1.5">
                                    <CountryFlag nationality={getPlayerNationality(p.playerId, gameData)} className="w-[15px] h-[10px]" />
                                    <span className="truncate">{p.playerName}</span>
                                </td>
                                <td className="text-right text-slate-300">{p.overs}</td>
                                <td className="text-right text-slate-400">{p.maidens}</td>
                                <td className="text-right text-slate-300">{p.runsConceded}</td>
                                <td className="text-right font-extrabold text-amber-300">{p.wickets}</td>
                                <td className="text-right text-slate-400">{getBallsFromOvers(p.overs) > 0 ? ((p.runsConceded / getBallsFromOvers(p.overs)) * 6).toFixed(2) : '0.00'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

interface MatchResultScreenProps {
    result: MatchResult | null;
    onBack: () => void;
    userTeamId: string;
    gameData?: GameData;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
}

const MatchResultScreen: React.FC<MatchResultScreenProps> = ({
    result,
    onBack,
    userTeamId,
    gameData,
    setGameData,
    showFeedback,
}) => {
    const [view, setView] = useState<'summary' | 'manhattan' | 'overs' | 'wagon' | 'scorecard'>('summary');
    const isUserInvolved = Boolean(
        result && (result.firstInning.teamId === userTeamId || result.secondInning?.teamId === userTeamId)
    );
    const isFinalMatch = Boolean(result && String(result.matchNumber).toLowerCase().includes('final'));
    const [showMomCeremony, setShowMomCeremony] = useState<boolean>(isUserInvolved);
    const [showPressConference, setShowPressConference] = useState<boolean>(false);

    React.useEffect(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    }, []);

    const adaptedState: LiveMatchState | null = useMemo(() => {
        if (!result) return null;
        const teamA = gameData?.teams?.find(t => t.id === result.firstInning.teamId) || {
            id: result.firstInning.teamId,
            name: result.firstInning.teamName,
            captains: {},
            purse: 100,
            squad: []
        };
        const teamB = gameData?.teams?.find(t => t.id === result.secondInning?.teamId) || {
            id: result.secondInning?.teamId || 'teamB',
            name: result.secondInning?.teamName || 'Opposition',
            captains: {},
            purse: 100,
            squad: []
        };
        const innings = [result.firstInning, result.secondInning, result.thirdInning, result.fourthInning].filter(Boolean) as Inning[];

        return {
            status: 'completed',
            match: {
                matchNumber: result.matchNumber,
                teamA: result.firstInning.teamName,
                teamB: result.secondInning?.teamName || '',
                teamAId: result.firstInning.teamId,
                teamBId: result.secondInning?.teamId,
                date: 'Today',
                group: 'Round-Robin',
                vs: 'vs'
            },
            currentInningIndex: Math.max(0, innings.length - 1),
            innings,
            target: result.secondInning ? result.firstInning.score + 1 : null,
            currentBatters: {
                strikerId: result.firstInning.batting[0]?.playerId || '',
                nonStrikerId: result.firstInning.batting[1]?.playerId || ''
            },
            currentBowlerId: result.firstInning.bowling[0]?.playerId || '',
            recentBalls: [],
            commentary: [],
            battingTeam: teamA,
            bowlingTeam: teamB,
            requiredRunRate: 0,
            currentPartnership: { runs: 0, balls: 0 },
            fallOfWickets: [],
            waitingFor: null,
            strategies: { batting: 'balanced', bowling: 'balanced' },
            autoPlayType: null,
            tossWinnerId: result.tossWinnerId || null,
            tossDecision: result.tossDecision || null
        };
    }, [result, gameData]);

    if (!result) return <div className="p-4">No match result found. <button onClick={onBack}>Go Back</button></div>;
    const { firstInning, secondInning, thirdInning, fourthInning, summary, manOfTheMatch } = result;

    return (
        <div className="p-2 sm:p-3 h-[calc(100vh-80px)] flex flex-col">
            {/* Broadcast Match Result Banner */}
            <div className="broadcast-studio-bg border border-white/20 p-3 rounded-xl mb-2 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-white">
                <div className="flex items-center gap-3 min-w-0">
                    <BroadcastTeamShield teamNameOrId={result.winnerId || firstInning.teamId} gameData={gameData} size="sm" />
                    <div className="text-left min-w-0">
                        <h2 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white truncate">
                            {summary}
                        </h2>
                        <p className="text-xs font-bold text-amber-300 mt-0.5 truncate">
                            POTM · {manOfTheMatch.playerName} ({manOfTheMatch.summary})
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => setShowMomCeremony(true)}
                        className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-lg shadow flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer uppercase tracking-wider"
                    >
                        <Award className="w-3.5 h-3.5" />
                        <span>{isFinalMatch ? 'Trophy & MOM' : 'MOM Ceremony'}</span>
                    </button>

                    {gameData && setGameData && (
                        <button
                            type="button"
                            onClick={() => setShowPressConference(true)}
                            className="px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-black text-xs rounded-lg flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer uppercase tracking-wider"
                        >
                            <Mic className="w-3.5 h-3.5" />
                            <span>Press Room</span>
                        </button>
                    )}

                </div>
            </div>

            <div className="flex justify-center border-b border-gray-300 dark:border-white/15 mb-2 overflow-x-auto gap-1">
                <button onClick={() => setView('summary')} className={`px-3 py-2 font-broadcast text-sm uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${view === 'summary' ? 'border-b-2 border-fuchsia-500 text-fuchsia-600 dark:text-fuchsia-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-bold'}`}>📊 Summary</button>
                <button onClick={() => setView('manhattan')} className={`px-3 py-2 font-broadcast text-sm uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${view === 'manhattan' ? 'border-b-2 border-fuchsia-500 text-fuchsia-600 dark:text-fuchsia-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-bold'}`}>📈 Manhattan &amp; RR</button>
                <button onClick={() => setView('overs')} className={`px-3 py-2 font-broadcast text-sm uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${view === 'overs' ? 'border-b-2 border-fuchsia-500 text-fuchsia-600 dark:text-fuchsia-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-bold'}`}>⏱️ Overs History</button>
                <button onClick={() => setView('wagon')} className={`px-3 py-2 font-broadcast text-sm uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${view === 'wagon' ? 'border-b-2 border-fuchsia-500 text-fuchsia-600 dark:text-fuchsia-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-bold'}`}>🎯 Wagon Wheel</button>
                <button onClick={() => setView('scorecard')} className={`px-3 py-2 font-broadcast text-sm uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${view === 'scorecard' ? 'border-b-2 border-fuchsia-500 text-fuchsia-600 dark:text-fuchsia-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-bold'}`}>📋 Scorecard</button>
            </div>

            <div className={`flex-grow pr-1 ${['manhattan', 'overs', 'wagon'].includes(view) ? 'h-full flex flex-col min-h-0 overflow-hidden' : 'overflow-y-auto'}`}>
                {view === 'manhattan' && adaptedState && (
                    <div className="h-full flex flex-col min-h-[480px]">
                        <LiveMatchTacticalHub state={adaptedState} gameData={gameData || ({} as any)} allPlayers={gameData?.allPlayers || []} isUserBatting={false} isUserBowling={false} initialTab="runrate" />
                    </div>
                )}
                {view === 'overs' && adaptedState && (
                    <div className="h-full flex flex-col min-h-[480px]">
                        <LiveMatchTacticalHub state={adaptedState} gameData={gameData || ({} as any)} allPlayers={gameData?.allPlayers || []} isUserBatting={false} isUserBowling={false} initialTab="overs" />
                    </div>
                )}
                {view === 'wagon' && adaptedState && (
                    <div className="h-full flex flex-col min-h-[480px]">
                        <LiveMatchTacticalHub state={adaptedState} gameData={gameData || ({} as any)} allPlayers={gameData?.allPlayers || []} isUserBatting={false} isUserBowling={false} initialTab="wagon" />
                    </div>
                )}
                {view === 'summary' && (
                    <div className="pb-2">
                        <BroadcastMatchSummaryBoard result={result} gameData={gameData} userTeamId={userTeamId} />
                    </div>
                )}
                {view === 'scorecard' && (
                    <div>
                        <ScorecardDisplay inning={firstInning} inningNumber={1} gameData={gameData} />
                        {secondInning && <ScorecardDisplay inning={secondInning} inningNumber={2} gameData={gameData} />}
                        {thirdInning && <ScorecardDisplay inning={thirdInning} inningNumber={3} gameData={gameData} />}
                        {fourthInning && <ScorecardDisplay inning={fourthInning} inningNumber={4} gameData={gameData} />}
                    </div>
                )}
            </div>
            <button onClick={onBack} className="w-full mt-2 bg-gradient-to-r from-fuchsia-600 to-purple-700 hover:from-fuchsia-500 hover:to-purple-600 text-white font-broadcast text-lg uppercase tracking-widest font-extrabold py-2.5 px-4 rounded-xl border border-white/25 shadow-lg cursor-pointer transition-all active:scale-[0.99]">
                Continue
            </button>

            {showMomCeremony && (
                <MOMCeremonyModal
                    result={result}
                    gameData={gameData}
                    isFinalMatch={isFinalMatch}
                    onOpenPressConference={() => {
                        if (gameData && setGameData) setShowPressConference(true);
                    }}
                    onClose={() => setShowMomCeremony(false)}
                />
            )}

            {gameData && setGameData && (
                <PressConferenceModal
                    isOpen={showPressConference}
                    topic={isFinalMatch && result.winnerId === userTeamId ? 'TROPHY_WIN' : 'POST_MATCH'}
                    contextSummary={`${result.matchNumber}: ${result.summary}. Player of Match: ${manOfTheMatch.playerName} (${manOfTheMatch.summary}).`}
                    gameData={gameData}
                    setGameData={setGameData}
                    onFeedback={showFeedback}
                    onClose={() => setShowPressConference(false)}
                />
            )}

        </div>
    );
};

export default MatchResultScreen;