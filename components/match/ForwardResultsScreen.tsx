import React from 'react';
import { MatchResult, GameData } from '../../types';
import { BroadcastBackdrop, BroadcastTeamShield } from './BroadcastGraphics';
import { getTeamVisuals, getTopBatters, getTopBowlers } from '../../utils/match/matchHelpers';

interface ForwardResultsScreenProps {
    results: MatchResult[];
    onBack: () => void;
    userTeamId: string;
    gameData?: GameData;
}

const ForwardResultsScreen: React.FC<ForwardResultsScreenProps> = ({ results, onBack, userTeamId, gameData }) => {
    return (
        <BroadcastBackdrop className="p-3 sm:p-4 h-[calc(100vh-80px)] flex flex-col">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/15">
                <div>
                    <span className="font-broadcast text-[11px] uppercase tracking-widest text-fuchsia-300 block">
                        SIMULATION CENTER
                    </span>
                    <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
                        MATCHDAY RESULTS
                    </h2>
                </div>
                <span className="font-broadcast text-xs uppercase tracking-widest text-white/75">
                    {results.length} {results.length === 1 ? 'MATCH' : 'MATCHES'}
                </span>
            </div>

            <div className="flex-grow overflow-y-auto space-y-3 pr-1">
                {results.map((result, index) => {
                    const teamAVis = getTeamVisuals(result.firstInning.teamId || result.firstInning.teamName, gameData);
                    const teamBVis = getTeamVisuals(result.secondInning?.teamId || result.secondInning?.teamName, gameData);
                    const isUserMatch =
                        result.firstInning.teamId === userTeamId ||
                        result.secondInning?.teamId === userTeamId;
                    const topBat = getTopBatters(result.firstInning, 1)[0] || getTopBatters(result.secondInning, 1)[0];
                    const topBowl = getTopBowlers(result.firstInning, 1)[0] || getTopBowlers(result.secondInning, 1)[0];

                    return (
                        <div
                            key={index}
                            className={`broadcast-glass broadcast-chamfer-br overflow-hidden ${isUserMatch ? 'ring-1 ring-amber-400/70' : ''}`}
                        >
                            {/* Header Bar */}
                            <div className="px-3 py-1 bg-black/35 border-b border-white/15 flex items-center justify-between text-[11px] font-broadcast uppercase tracking-widest text-white/80">
                                <span>MATCH {result.matchNumber} {isUserMatch ? '· YOUR TEAM' : ''}</span>
                                <span className="text-amber-300">POTM · {result.manOfTheMatch?.playerName || 'TBC'}</span>
                            </div>

                            {/* Scoreboard Rows */}
                            <div className="divide-y divide-white/10">
                                <div
                                    className="flex items-center justify-between px-3 py-2"
                                    style={{
                                        background: `linear-gradient(90deg, ${teamAVis.primaryColor}88 0%, transparent 75%)`,
                                    }}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <BroadcastTeamShield teamNameOrId={result.firstInning.teamId || result.firstInning.teamName} gameData={gameData} size="xs" />
                                        <span className="font-broadcast text-lg font-extrabold uppercase text-white truncate">
                                            {result.firstInning.teamName}
                                        </span>
                                    </div>
                                    <div className="font-broadcast text-xl font-extrabold text-white tabular-nums shrink-0">
                                        {result.firstInning.score}-{result.firstInning.wickets}
                                        <span className="text-xs font-bold text-white/75 ml-1.5">
                                            ({result.firstInning.overs})
                                        </span>
                                    </div>
                                </div>

                                {result.secondInning && (
                                    <div
                                        className="flex items-center justify-between px-3 py-2"
                                        style={{
                                            background: `linear-gradient(90deg, ${teamBVis.primaryColor}88 0%, transparent 75%)`,
                                        }}
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <BroadcastTeamShield teamNameOrId={result.secondInning.teamId || result.secondInning.teamName} gameData={gameData} size="xs" />
                                            <span className="font-broadcast text-lg font-extrabold uppercase text-white truncate">
                                                {result.secondInning.teamName}
                                            </span>
                                        </div>
                                        <div className="font-broadcast text-xl font-extrabold text-white tabular-nums shrink-0">
                                            {result.secondInning.score}-{result.secondInning.wickets}
                                            <span className="text-xs font-bold text-white/75 ml-1.5">
                                                ({result.secondInning.overs})
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Result Footer & Top Performers */}
                            <div className="px-3 py-2 bg-black/40 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                <span className="font-broadcast text-base font-extrabold uppercase tracking-wide text-white">
                                    {result.summary}
                                </span>
                                <div className="flex items-center gap-3 font-broadcast text-xs text-white/80 uppercase tabular-nums">
                                    {topBat && <span>BAT: {topBat.playerName} {topBat.runs}({topBat.balls})</span>}
                                    {topBowl && <span>BOWL: {topBowl.playerName} {topBowl.wickets}-{topBowl.runsConceded}</span>}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <button
                onClick={onBack}
                className="w-full mt-3 bg-gradient-to-r from-fuchsia-600 to-purple-700 hover:from-fuchsia-500 hover:to-purple-600 text-white font-broadcast text-lg uppercase tracking-widest font-extrabold py-2.5 px-4 rounded-xl border border-white/25 shadow-lg cursor-pointer"
            >
                Continue
            </button>
        </BroadcastBackdrop>
    );
};

export default ForwardResultsScreen;
