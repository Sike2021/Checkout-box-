import React, { useState, useMemo } from 'react';
import { MatchResult, GameData } from '../../types';
import { BroadcastTeamShield, CountryFlag } from './BroadcastGraphics';
import { MatchCelebration3D } from './MatchCelebration3D';
import { getTeamVisuals, getPlayerNationality } from '../../utils/match/matchHelpers';
import { Trophy, Award, Mic, Sparkles, X, ChevronRight } from 'lucide-react';

interface MOMCeremonyModalProps {
    result: MatchResult;
    gameData?: GameData;
    isFinalMatch?: boolean;
    onOpenPressConference: () => void;
    onClose: () => void;
}

export const MOMCeremonyModal: React.FC<MOMCeremonyModalProps> = ({
    result,
    gameData,
    isFinalMatch = false,
    onOpenPressConference,
    onClose,
}) => {
    const [show3DStage, setShow3DStage] = useState(false);

    const motm = result.manOfTheMatch;
    const winnerTeam = useMemo(
        () => gameData?.teams.find(t => t.id === result.winnerId),
        [gameData?.teams, result.winnerId]
    );
    const motmPlayer = useMemo(
        () => gameData?.allPlayers.find(p => p.id === motm?.playerId),
        [gameData?.allPlayers, motm?.playerId]
    );
    const winnerVis = getTeamVisuals(result.winnerId || result.firstInning.teamId, gameData);
    const motmNationality = motmPlayer?.nationality || getPlayerNationality(motm?.playerId || '', gameData);

    // Extract actual match batting & bowling figures for the Man of the Match
    const matchPerf = useMemo(() => {
        const innings = [result.firstInning, result.secondInning, result.thirdInning, result.fourthInning].filter(Boolean);
        let batLine = '';
        let bowlLine = '';
        let teamName = winnerTeam?.name || '';
        innings.forEach(inn => {
            if (!inn) return;
            const bat = inn.batting.find(b => b.playerId === motm?.playerId);
            if (bat && bat.balls > 0) {
                teamName = inn.teamName;
                batLine = `${bat.runs} (${bat.balls}b · ${bat.fours}x4 · ${bat.sixes}x6)`;
            }
            const bowl = inn.bowling.find(b => b.playerId === motm?.playerId);
            if (bowl && parseFloat(bowl.overs) > 0) {
                teamName = inn.teamName;
                bowlLine = `${bowl.wickets}/${bowl.runsConceded} (${bowl.overs} ov)`;
            }
        });
        return { batLine, bowlLine, teamName };
    }, [result, motm?.playerId, winnerTeam?.name]);

    const winningKit = winnerTeam?.kit || {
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

    return (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-fade-in">
            <div className="bg-slate-950 border border-amber-400/35 rounded-3xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden text-white shadow-2xl">
                {/* Header */}
                <div
                    className="px-4 sm:px-6 py-4 border-b border-white/15 flex items-center justify-between gap-3 shrink-0"
                    style={{
                        background: `linear-gradient(120deg, ${winnerVis.primaryColor}cc 0%, #1e1038 58%, #070b18 100%)`,
                    }}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-lg">
                            {isFinalMatch ? <Trophy size={22} /> : <Award size={22} />}
                        </div>
                        <div className="min-w-0">
                            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                                {isFinalMatch ? 'Championship Final Presentation' : 'Post-Match Presentation Ceremony'} · {result.matchNumber}
                            </div>
                            <h2 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase tracking-wide truncate">
                                {isFinalMatch ? 'Champions Trophy & Player of the Match' : 'Man of the Match Presentation'}
                            </h2>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close ceremony"
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-black/35 hover:bg-black/55 flex items-center justify-center text-white/85 cursor-pointer shrink-0"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Scrollable Ceremony Body */}
                <div className="flex-1 min-h-0 android-scroll p-4 sm:p-6 space-y-5">
                    {/* Match Result Summary Strip */}
                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                        <div className="flex items-center gap-3 min-w-0">
                            <BroadcastTeamShield teamNameOrId={result.winnerId || result.firstInning.teamId} gameData={gameData} size="sm" />
                            <div className="min-w-0">
                                <div className="text-xs text-slate-400 font-medium">Official Result</div>
                                <div className="text-sm sm:text-base font-bold text-white break-words">{result.summary}</div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShow3DStage(s => !s)}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            <Sparkles size={14} />
                            <span>{show3DStage ? 'Hide 3D Stage' : isFinalMatch ? '3D Trophy Lift' : '3D Stadium'}</span>
                        </button>
                    </div>

                    {/* Optional Embedded 3D Stadium Celebration */}
                    {show3DStage && (
                        <div className="h-72 sm:h-80 w-full rounded-2xl overflow-hidden border border-amber-400/35">
                            <MatchCelebration3D
                                winningTeamName={winnerTeam?.name || result.firstInning.teamName}
                                winningKit={winningKit}
                                trophyTitle={isFinalMatch ? `${result.format || 'League'} Championship Trophy` : 'Player of the Match Stage'}
                                marginText={result.summary}
                                motmName={motm?.playerName}
                                isTrophyWin={isFinalMatch}
                            />
                        </div>
                    )}

                    {/* Man of the Match Spotlight Stage */}
                    <div className="rounded-2xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-950 border border-amber-400/40 p-5 sm:p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center font-broadcast text-2xl font-black shrink-0 shadow-lg">
                                    {motm?.playerName?.charAt(0) || '★'}
                                </div>
                                <div className="min-w-0">
                                    <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                                        Player of the Match Award
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        {motmNationality && <CountryFlag nationality={motmNationality} size="sm" />}
                                        <h3 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white truncate">
                                            {motm?.playerName || 'Match Hero'}
                                        </h3>
                                    </div>
                                    <div className="text-xs text-slate-300 mt-1 flex items-center gap-2 flex-wrap">
                                        <span>{matchPerf.teamName || winnerTeam?.name || 'Franchise XI'}</span>
                                        {motmPlayer?.role && (
                                            <>
                                                <span aria-hidden="true">·</span>
                                                <span>{motmPlayer.role}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="text-left sm:text-right font-mono tabular-nums bg-black/35 px-4 py-3 rounded-xl border border-white/10 shrink-0">
                                <div className="text-[11px] font-sans text-slate-400 uppercase font-semibold">Match Impact</div>
                                <div className="text-sm sm:text-base font-extrabold text-amber-300 mt-0.5">
                                    {motm?.summary || 'Match-Winning Display'}
                                </div>
                            </div>
                        </div>

                        {(matchPerf.batLine || matchPerf.bowlLine) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/10 font-mono tabular-nums">
                                <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                                    <div className="font-sans text-[11px] text-slate-400 uppercase font-semibold">Batting Performance</div>
                                    <div className="text-sm font-bold text-white mt-0.5">
                                        {matchPerf.batLine || 'Did not bat / Minor cameo'}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                                    <div className="font-sans text-[11px] text-slate-400 uppercase font-semibold">Bowling Performance</div>
                                    <div className="text-sm font-bold text-white mt-0.5">
                                        {matchPerf.bowlLine || 'Did not bowl'}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Action Footer */}
                <div className="p-4 border-t border-white/15 bg-slate-950/95 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onOpenPressConference();
                        }}
                        className="min-h-[46px] px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Mic size={16} />
                        <span>Hold Post-Match Press Conference</span>
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-broadcast font-extrabold uppercase tracking-wider text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <span>Continue to Scorecard</span>
                        <ChevronRight size={17} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MOMCeremonyModal;
