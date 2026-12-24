import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
    Radio,
    Sparkles,
    SlidersHorizontal,
    Eye,
    EyeOff,
    Volume2,
    VolumeX,
    Maximize2,
    Minimize2,
    ArrowLeft,
    Play,
    Pause,
    Zap,
    ChevronRight,
    CheckSquare,
    Square,
    Camera,
    Tv,
} from 'lucide-react';
import {
    Match,
    GameData,
    MatchResult,
    Strategy,
    LiveMatchState,
    Player,
    Format,
    HighlightMoment,
    MomentFilterPreferences,
    DEFAULT_MOMENT_FILTER_PREFERENCES,
} from '../../types';
import { useLiveMatch } from '../../hooks/useLiveMatch';
import { Icons } from '../ui/Icons';
import { TV_CHANNELS, INITIAL_SPONSORSHIPS, TOURNAMENT_LOGOS, generateSingleFormatInitialStats } from '../../data';
import { getPlayerById, LoadingSpinner, formatOvers } from '../../utils';
import { DarkTriquetraLoader } from '../ui/DarkTriquetraLoader';
import { computeDuelMatchupStats } from '../../utils/career/rivalryEngine';
import { getMaxOversForFormat, getOverLimitForFormat, resolvePlayerRoleBadges } from '../../utils/career/lineupManager';
import { BroadcastWalkoutOverlay, WalkoutCue } from './BroadcastWalkoutOverlay';
import { GameplanView } from './GameplanView';
import { DRSOverlay } from './DRSOverlay';
import { LiveMatchTacticalHub } from './LiveMatchTacticalHub';
import { calculateFirstInningsDlsPar, calculateDlsLiveParScore } from '../../utils/match/matchHelpers';
import {
    BroadcastScorebug,
    BroadcastTeamShield,
    BroadcastBackdrop,
    CountryFlag,
} from './BroadcastGraphics';
import { getTeamVisuals, getPlayerNationality } from '../../utils/match/matchHelpers';
import {
    BattingHand2D,
    BowlingDeliveryId,
    BowlingSide,
    CameraAngleId,
    CanvasBallOutcome,
    FieldPresetId2D,
    LightPhase,
    LiveBallOutcome2D,
    MatchTimeOfDay,
    WeatherCondition2D,
    deriveBattingHand2D,
    derivePlayerBowlingProfile,
    derivePlayerStance,
    getShortPlayerName,
    mapAppPitchTo2D,
    mapAppWeatherTo2D,
} from '../../utils/match/broadcastEngine';
import {
    BOWLING_DELIVERIES,
    FIELD_PRESETS_2D,
    WEATHER_PROFILES_2D,
    computeLivePitchTelemetry,
    computeMatchLightPhase,
    getBowlerPitchSynergy,
    getBowlingStyleShortCode,
    getDefaultBowlingSide,
    getHandednessMatchup,
    getSafePitchProfile,
    pickAiDelivery,
    pickDefaultDeliveryForBowler,
    resolveLiveBall2D,
    toCanvasBallOutcome,
} from '../../utils/match/broadcastEngine';
import {
    BROADCAST_ASSETS_MANIFEST,
    StadiumSimState,
    StadiumSpritePack,
    createInitialStadiumSim,
    createStadiumSpritePack,
    drawStadiumScene,
    setFieldFormationTargets,
    syncMatchHandednessToSim,
    syncMatchKitsToSim,
    syncPitchTelemetryToSim,
    teamKitToStadiumKit,
    triggerDeliveryAnimation,
    updateStadiumSim,
} from '../../utils/match/StadiumCanvasRenderer';
import { LiveMatch3DStriker, ShotTimingGrade, Striker3DTrigger } from './LiveMatch3DStriker';
import { resolveMatchKitsForTeams, deriveClubInitials } from '../../utils/players/kitCatalog';
import { broadcastAudio } from '../../utils/match/matchHelpers';

interface LiveMatchScreenProps {
    match: Match;
    gameData: GameData;
    onMatchComplete: (result: MatchResult) => void;
    onExit: (stateToSave?: LiveMatchState) => void;
    savedState?: LiveMatchState | null;
}

const CAMERA_ORDER: CameraAngleId[] = ['BROADCAST', 'OVERHEAD', 'CREASE_CAM', 'COVER_SIDE'];
const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

const PitchMeterBar: React.FC<{
    label: string;
    value: number;
    barClass: string;
    valueText?: string;
}> = ({ label, value, barClass, valueText }) => {
    const pct = Math.max(4, Math.min(100, Math.round(value)));
    return (
        <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-emerald-100/80">{label}</span>
                <span className="font-black font-mono text-white tabular-nums">{valueText ?? `${pct}`}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden border border-white/10">
                <div className={`h-full rounded-full transition-all duration-300 ${barClass}`} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
};

const PreMatchPanel = ({ match, gameData, onStart }: { match: Match; gameData: GameData; onStart: () => void }) => {
    const sponsorship = gameData.sponsorships?.[gameData.currentFormat] || INITIAL_SPONSORSHIPS[gameData.currentFormat];
    const teamA = gameData.teams.find(t => t.name === match.teamA);
    const teamB = gameData.teams.find(t => t.name === match.teamB);
    const ground = gameData.grounds.find(g => g.code === (gameData.allTeamsData.find(t => t.name === match.teamA)?.homeGround || 'KCG'));

    const formatStandings = gameData.standings?.[gameData.currentFormat] || [];
    const teamARank = formatStandings.find(s => s.teamId === teamA?.id)?.points || 0;
    const teamBRank = formatStandings.find(s => s.teamId === teamB?.id)?.points || 0;
    const winProbA = 50 + (teamARank - teamBRank) * 2;

    const getWeatherIcon = (w?: string) => {
        switch (w) {
            case 'Sunny': return '☀️';
            case 'Overcast': return '☁️';
            case 'Rainy': return '🌧️';
            case 'Humid': return '🌫️';
            default: return '🌤️';
        }
    };

    return (
        <BroadcastBackdrop className="absolute inset-0 z-[120] flex flex-col items-center justify-center p-4 sm:p-6">
            <div className="w-full max-w-lg mb-4 flex justify-between items-center border-b border-white/20 pb-3">
                <div className={`w-11 h-11 ${sponsorship.logoColor || 'text-white'}`} dangerouslySetInnerHTML={{ __html: sponsorship.tournamentLogo || TOURNAMENT_LOGOS[0].svg }} />
                <div className="text-center">
                    <h2 className="font-broadcast text-xs font-bold text-fuchsia-300 uppercase tracking-widest">{gameData.currentFormat}</h2>
                    <h1 className="font-broadcast text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-wide">{sponsorship.sponsorName} {sponsorship.tournamentName}</h1>
                </div>
                <div className="font-broadcast text-sm font-extrabold italic text-emerald-400">
                    {sponsorship.tvChannel || 'LIVE TV'}
                </div>
            </div>

            <div className="w-full max-w-lg broadcast-glass broadcast-chamfer-br overflow-hidden">
                <div className="flex justify-between items-center p-5 sm:p-6 bg-black/25 border-b border-white/15">
                    <div className="flex flex-col items-center w-1/3">
                        <BroadcastTeamShield teamNameOrId={teamA?.id || match.teamA} gameData={gameData} size="lg" className="mb-2" />
                        <h3 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase text-white text-center truncate w-full">{teamA?.name || match.teamA}</h3>
                    </div>
                    <div className="text-center w-1/3">
                        <div className="font-broadcast text-3xl font-extrabold text-fuchsia-300 tracking-widest">VS</div>
                        <div className="text-[11px] text-white/75 font-semibold uppercase mt-1">{ground?.name || 'Neutral Venue'}</div>
                    </div>
                    <div className="flex flex-col items-center w-1/3">
                        <BroadcastTeamShield teamNameOrId={teamB?.id || match.teamB} gameData={gameData} size="lg" className="mb-2" />
                        <h3 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase text-white text-center truncate w-full">{teamB?.name || match.teamB}</h3>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-px bg-white/15">
                    <div className="bg-[#140b2c]/90 p-3.5 text-center">
                        <p className="font-broadcast text-[11px] text-fuchsia-300 uppercase font-bold tracking-wider">Pitch Report</p>
                        <p className="text-white font-bold text-sm mt-0.5">{ground?.pitch || 'Sporting Pitch'}</p>
                        <p className="text-[10px] text-white/60 mt-0.5">Favors {ground?.pitch?.includes('Spin') ? 'Spin' : ground?.pitch?.includes('Green') ? 'Pace' : 'Batting'}</p>
                    </div>
                    <div className="bg-[#140b2c]/90 p-3.5 text-center">
                        <p className="font-broadcast text-[11px] text-fuchsia-300 uppercase font-bold tracking-wider">Conditions</p>
                        <p className="text-white font-bold text-sm flex items-center justify-center gap-1.5 mt-0.5">
                            <span>{getWeatherIcon(ground?.weather)}</span> {ground?.weather || 'Clear'}
                        </p>
                        <p className="text-[10px] text-white/60 mt-0.5">{ground?.outfieldSpeed || 'Medium'} Outfield</p>
                    </div>
                    <div className="bg-[#140b2c]/90 p-3.5 text-center">
                        <p className="font-broadcast text-[11px] text-fuchsia-300 uppercase font-bold tracking-wider">Win Probability</p>
                        <div className="flex items-center justify-center gap-2 mt-1 tabular-nums">
                            <div className="h-2 w-20 bg-white/15 rounded-full overflow-hidden">
                                <div className="h-full bg-fuchsia-500" style={{ width: `${Math.min(100, Math.max(0, winProbA))}%` }} />
                            </div>
                            <span className="font-broadcast text-sm font-extrabold text-white">{Math.round(Math.min(100, Math.max(0, winProbA)))}%</span>
                        </div>
                    </div>
                    <div className="bg-[#140b2c]/90 p-3.5 text-center">
                        <p className="font-broadcast text-[11px] text-fuchsia-300 uppercase font-bold tracking-wider">Boundaries</p>
                        <p className="text-white font-bold text-sm mt-0.5">{ground?.dimensions || '65m / 70m'}</p>
                        <p className="text-[10px] text-white/60 mt-0.5">{ground?.boundarySize || 'Medium'} Size</p>
                    </div>
                </div>

                <button onClick={onStart} className="w-full py-3.5 bg-gradient-to-r from-fuchsia-600 to-purple-700 hover:from-fuchsia-500 hover:to-purple-600 text-white font-broadcast text-xl font-extrabold uppercase tracking-widest transition-all cursor-pointer">
                    Start Match Broadcast
                </button>
            </div>
        </BroadcastBackdrop>
    );
};

const PostTossInfoScreen = ({ state, gameData, onProceed }: { state: LiveMatchState; gameData: GameData; onProceed: () => void }) => {
    const teamA = state.innings[0].teamName === state.battingTeam.name ? state.battingTeam : state.bowlingTeam;
    const teamB = state.innings[0].teamName === state.battingTeam.name ? state.bowlingTeam : state.battingTeam;

    const h2hRecord = gameData.records?.teamVsTeam?.find(
        r => (r.teamAId === teamA.id && r.teamBId === teamB.id) || (r.teamAId === teamB.id && r.teamBId === teamA.id)
    );
    const matches = h2hRecord?.matches || 0;
    const winsA = h2hRecord ? (h2hRecord.teamAId === teamA.id ? h2hRecord.teamAWins : h2hRecord.matches - h2hRecord.teamAWins) : 0;
    const winsB = h2hRecord ? (h2hRecord.teamAId === teamB.id ? h2hRecord.teamAWins : h2hRecord.matches - h2hRecord.teamAWins) : 0;

    const recentResults = (gameData.matchResults?.[gameData.currentFormat] || [])
        .filter(r => (r.winnerId === teamA.id && r.loserId === teamB.id) || (r.winnerId === teamB.id && r.loserId === teamA.id))
        .slice(-5)
        .map(r => (r.winnerId === teamA.id ? teamA.name.slice(0, 3).toUpperCase() : teamB.name.slice(0, 3).toUpperCase()));

    while (recentResults.length < 5) {
        recentResults.push(Math.random() > 0.5 ? teamA.name.slice(0, 3).toUpperCase() : teamB.name.slice(0, 3).toUpperCase());
    }

    const getInForm = (teamId: string) => {
        const team = gameData.teams.find(t => t.id === teamId);
        if (!team) return { batters: [], bowlers: [] };
        const format = gameData.currentFormat;
        const batters = [...team.squad]
            .filter(p => p.role === 'BT' || p.role === 'AR' || p.role === 'WK')
            .sort((a, b) => (b.stats[format]?.runs || 0) - (a.stats[format]?.runs || 0))
            .slice(0, 2);
        const bowlers = [...team.squad]
            .filter(p => p.role === 'BL' || p.role === 'SB' || p.role === 'AR')
            .sort((a, b) => (b.stats[format]?.wickets || 0) - (a.stats[format]?.wickets || 0))
            .slice(0, 2);
        return { batters, bowlers };
    };

    const inFormA = getInForm(teamA.id);
    const inFormB = getInForm(teamB.id);

    const getWatchPlayer = (teamId: string) => {
        const team = gameData.teams.find(t => t.id === teamId);
        return team?.squad.slice().sort((a, b) => b.battingSkill + b.secondarySkill - (a.battingSkill + a.secondarySkill))[0];
    };

    const watchA = getWatchPlayer(teamA.id);
    const watchB = getWatchPlayer(teamB.id);

    const fullTeamA = gameData.teams.find(t => t.id === teamA.id) || teamA;
    const fullTeamB = gameData.teams.find(t => t.id === teamB.id) || teamB;
    const xiPlayersA: Player[] = state.innings[0].batting.map(b => gameData.allPlayers.find(p => p.id === b.playerId) || teamA.squad.find(p => p.id === b.playerId)).filter(Boolean) as Player[];
    const xiPlayersB: Player[] = state.innings[1].batting.map(b => gameData.allPlayers.find(p => p.id === b.playerId) || teamB.squad.find(p => p.id === b.playerId)).filter(Boolean) as Player[];
    const prevXIA = state.previousXIIds?.[teamA.id] ?? gameData.lastMatchPlayingXIs?.[teamA.id]?.[gameData.currentFormat] ?? [];
    const prevXIB = state.previousXIIds?.[teamB.id] ?? gameData.lastMatchPlayingXIs?.[teamB.id]?.[gameData.currentFormat] ?? [];
    const wkA = xiPlayersA.find(p => p.role === 'WK')?.id;
    const wkB = xiPlayersB.find(p => p.role === 'WK')?.id;
    const tossWinnerName = state.tossWinnerId === teamA.id ? teamA.name : teamB.name;

    return (
        <div className="absolute inset-0 z-[110] bg-slate-950 flex flex-col p-3 sm:p-6 overflow-y-auto android-scroll">
            <div className="max-w-4xl mx-auto w-full space-y-5 py-3 sm:py-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 border border-teal-500/30 rounded-2xl p-4 shadow-xl">
                    <div>
                        <h2 className="text-teal-400 font-bold uppercase tracking-widest text-xs mb-0.5">Post-Toss Broadcast Show · {gameData.currentFormat}</h2>
                        <h1 className="text-xl sm:text-3xl font-black text-white italic">
                            {tossWinnerName} won toss &amp; chose to {state.tossDecision === 'bat' ? 'BAT' : 'BOWL'}
                        </h1>
                    </div>
                    <button
                        onClick={onProceed}
                        className="min-h-[44px] px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black uppercase tracking-wider text-xs sm:text-sm rounded-xl transition-all shadow-lg active:scale-[0.98] cursor-pointer shrink-0"
                    >
                        Start Match · Take the Field →
                    </button>
                </div>

                {/* CONFIRMED PLAYING XIs WITH C / VC / WK / F / NEW BADGES */}
                <div className="bg-slate-900/95 rounded-2xl p-4 sm:p-5 border border-slate-700/80 shadow-xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-800">
                        <h3 className="text-white text-xs sm:text-sm font-black uppercase tracking-widest">Confirmed Playing XIs</h3>
                        <div className="flex items-center flex-wrap gap-1.5 text-[9px] font-black uppercase">
                            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">C Captain</span>
                            <span className="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950">VC Vice-Capt</span>
                            <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950">WK Keeper</span>
                            <span className="px-1.5 py-0.5 rounded bg-purple-500 text-white">F Foreign</span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950">NEW Added</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            { team: fullTeamA, players: xiPlayersA, prevXI: prevXIA, wkId: wkA, tag: 'Batting First' },
                            { team: fullTeamB, players: xiPlayersB, prevXI: prevXIB, wkId: wkB, tag: 'Bowling First' },
                        ].map((side) => (
                            <div key={side.team.id} className="bg-slate-950/80 rounded-xl border border-slate-800 p-3">
                                <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-800">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <BroadcastTeamShield teamNameOrId={side.team.id} gameData={gameData} size="xs" />
                                        <span className="font-broadcast text-base font-black text-white uppercase truncate">{side.team.name}</span>
                                    </div>
                                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                                        {side.tag}
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    {side.players.map((p, idx) => {
                                        const badges = resolvePlayerRoleBadges(p, side.team, gameData.currentFormat, side.prevXI, side.wkId);
                                        return (
                                            <div
                                                key={p.id}
                                                className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs ${
                                                    badges.isNew ? 'bg-emerald-950/45 border border-emerald-500/35' : 'bg-slate-900/60'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="text-[10px] font-mono text-slate-400 w-4 shrink-0 tabular-nums">{idx + 1}.</span>
                                                    <CountryFlag nationality={getPlayerNationality(p.id, gameData)} className="w-[15px] h-[10px] shrink-0" />
                                                    <span className="font-bold text-white truncate">{p.name}</span>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    {badges.isNew && <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[8.5px]">NEW</span>}
                                                    {badges.isCaptain && <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[8.5px]">C</span>}
                                                    {badges.isViceCaptain && <span className="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[8.5px]">VC</span>}
                                                    {badges.isWicketKeeper && <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-black text-[8.5px]">WK</span>}
                                                    {badges.isForeign && <span className="px-1.5 py-0.5 rounded bg-purple-500 text-white font-black text-[8.5px]">F</span>}
                                                    <span className="text-[9.5px] font-bold text-slate-400 ml-0.5">{p.role}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
                    <h3 className="text-center text-slate-400 text-xs font-bold uppercase tracking-widest mb-4">HEAD TO HEAD</h3>
                    <div className="flex justify-between items-center mb-5">
                        <div className="text-center w-1/3">
                            <h4 className="text-white font-bold text-lg">{teamA.name}</h4>
                            <p className="text-3xl font-black text-teal-400">{winsA}</p>
                            <p className="text-[10px] text-slate-500 uppercase">Wins</p>
                        </div>
                        <div className="bg-slate-700/50 p-3 rounded-lg text-center">
                            <p className="text-[10px] text-slate-400 uppercase">Total Matches</p>
                            <p className="text-xl font-bold text-white">{matches}</p>
                        </div>
                        <div className="text-center w-1/3">
                            <h4 className="text-white font-bold text-lg">{teamB.name}</h4>
                            <p className="text-3xl font-black text-white">{winsB}</p>
                            <p className="text-[10px] text-slate-500 uppercase">Wins</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-2">Last 5 Results</p>
                        <div className="flex gap-2">
                            {recentResults.reverse().map((res, i) => (
                                <div key={i} className={`flex-1 py-1 text-center font-bold text-xs rounded ${res === teamA.name.slice(0, 3).toUpperCase() ? 'bg-teal-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                                    {res}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
                    <div className="flex justify-between items-center mb-5">
                        <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">IN-FORM PLAYERS</h3>
                        <span className="text-[9px] bg-teal-500/20 text-teal-400 px-2 py-0.5 rounded border border-teal-500/30 font-bold">CURRENT SEASON</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {[
                            { team: teamA, opp: teamB, form: inFormA, accent: 'text-fuchsia-300 border-fuchsia-500/40' },
                            { team: teamB, opp: teamA, form: inFormB, accent: 'text-white border-white/25' },
                        ].map((side) => (
                            <div key={side.team.id}>
                                <h4 className={`font-broadcast text-base font-extrabold mb-3 pb-1 border-b uppercase tracking-wider ${side.accent}`}>{side.team.name}</h4>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-[9px] text-slate-500 uppercase font-black mb-2 tracking-widest">In-Form Batters</p>
                                        {side.form.batters.map(p => {
                                            const h2h = gameData.records?.playerVsTeam?.find(r => r.playerId === p.id && r.vsTeamId === side.opp.id) || { runs: 0 };
                                            return (
                                                <div key={p.id} className="flex justify-between items-center mb-2 pb-1 border-b border-slate-700/30">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-white">{p.name}</span>
                                                        <span className="text-[9px] text-slate-500">Season: {p.stats[gameData.currentFormat]?.runs || 0}r</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-teal-400 font-black text-xs">{h2h.runs}</div>
                                                        <div className="text-[8px] text-slate-600 uppercase font-bold">Vs {side.opp.name.slice(0, 3)}</div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div>
                                        <p className="text-[9px] text-slate-500 uppercase font-black mb-2 tracking-widest">In-Form Bowlers</p>
                                        {side.form.bowlers.map(p => {
                                            const h2h = gameData.records?.playerVsTeam?.find(r => r.playerId === p.id && r.vsTeamId === side.opp.id) || { wickets: 0 };
                                            return (
                                                <div key={p.id} className="flex justify-between items-center mb-2 pb-1 border-b border-slate-700/30">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-white">{p.name}</span>
                                                        <span className="text-[9px] text-slate-500">Season: {p.stats[gameData.currentFormat]?.wickets || 0}w</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-cyan-400 font-black text-xs">{h2h.wickets}</div>
                                                        <div className="text-[8px] text-slate-600 uppercase font-bold">Vs {side.opp.name.slice(0, 3)}</div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
                    <div className="flex justify-between items-center mb-5">
                        <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">PLAYERS TO WATCH</h3>
                        <span className="text-[9px] bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded border border-yellow-500/30 font-bold">VS OPPONENT H2H</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            { player: watchA, team: teamA, vsTeam: teamB },
                            { player: watchB, team: teamB, vsTeam: teamA },
                        ].map((item, idx) => {
                            const vsStats = gameData.records?.playerVsTeam?.find(r => r.playerId === item.player?.id && r.vsTeamId === item.vsTeam.id);
                            return (
                                <div key={idx} className={`bg-slate-900 p-4 rounded-lg flex flex-col border-t-4 ${idx === 0 ? 'border-teal-500' : 'border-slate-500'}`}>
                                    <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">{item.team.name}</p>
                                    <p className="text-lg font-black text-white italic">{item.player?.name} ⭐</p>
                                    <div className="mt-3 bg-slate-800/50 rounded p-2 border border-slate-700/50">
                                        <p className="text-[9px] text-slate-500 uppercase font-black mb-1">H2H vs {item.vsTeam.name.slice(0, 3)}</p>
                                        <div className="flex justify-between text-[11px]">
                                            {item.player?.role === 'BL' || item.player?.role === 'SB' ? (
                                                <>
                                                    <span className="text-slate-400">Wickets: <span className="text-yellow-400 font-bold">{vsStats?.wickets || 0}</span></span>
                                                    <span className="text-slate-400">Econ: <span className="text-teal-400 font-bold">{vsStats?.ballsBowled ? ((vsStats.runsConceded / vsStats.ballsBowled) * 6).toFixed(1) : '0.0'}</span></span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className="text-slate-400">Runs: <span className="text-yellow-400 font-bold">{vsStats?.runs || 0}</span></span>
                                                    <span className="text-slate-400">Avg: <span className="text-teal-400 font-bold">{vsStats?.dismissals ? (vsStats.runs / vsStats.dismissals).toFixed(1) : (vsStats?.runs || '0.0')}</span></span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <button onClick={onProceed} className="w-full py-4 bg-teal-600 hover:bg-teal-500 text-white font-black uppercase tracking-widest rounded-xl transition-all shadow-lg active:scale-[0.98] cursor-pointer">
                    Continue to Match
                </button>
            </div>
        </div>
    );
};

const LiveMatchScreen: React.FC<LiveMatchScreenProps> = ({ match, gameData, onMatchComplete, onExit, savedState }) => {
    const {
        state,
        applyResolvedBall2D,
        playOver,
        simulateInning,
        simulateMatch,
        setBattingStrategy,
        setBowlingStrategy,
        toggleExploitWeakness,
        selectOpeners,
        selectNextBatter,
        selectNextBowler,
        requestDrsReview,
        dismissDrsOpportunity,
        resolveDrsReview,
        startMatch,
        proceedToMatch,
    } = useLiveMatch(match, gameData, onMatchComplete, savedState);

    const commentaryRef = useRef<HTMLDivElement>(null);
    const stageContainerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const canvasDimsRef = useRef<{ w: number; h: number }>({ w: 960, h: 600 });
    const assetsRef = useRef<Record<string, HTMLImageElement>>({});
    const spritePackRef = useRef<StadiumSpritePack>(createStadiumSpritePack());
    const simRef = useRef<StadiumSimState | null>(null);
    const pinchDistRef = useRef<number | null>(null);

    // Match Centre & Modals State
    const [showMatchCentre, setShowMatchCentre] = useState(false);
    const [activeTab, setActiveTab] = useState<'wagon' | 'manhattan' | 'overs' | 'scorecard' | 'commentary' | 'analysis' | 'gameplan'>('manhattan');
    const [broadcastHudCompact, setBroadcastHudCompact] = useState(false);
    const [momentFilters, setMomentFilters] = useState<MomentFilterPreferences>(DEFAULT_MOMENT_FILTER_PREFERENCES);
    const [showMomentFiltersModal, setShowMomentFiltersModal] = useState(false);
    const [autoReplayMode, setAutoReplayMode] = useState<'off' | 'wickets' | 'boundaries_wickets' | 'filtered_moments'>('off');
    const lastReplayedMomentIdRef = useRef<string | null>(null);

    // Auto-Reel highlights modal toggle (never disables live 2D/3D ball animations), SFX mute, Fullscreen
    const [autoReelEnabled, setAutoReelEnabledState] = useState<boolean>(() => {
        try {
            return localStorage.getItem('cricket_auto_reel_enabled') !== 'false';
        } catch {
            return true;
        }
    });
    const [sfxMuted, setSfxMuted] = useState<boolean>(() => {
        try {
            return localStorage.getItem('cricket_2d_sfx_muted') === 'true';
        } catch {
            return false;
        }
    });
    const [isMatchFullscreen, setIsMatchFullscreen] = useState(false);

    // 2D Broadcast Stadium Gameplay Controls State
    const [assetsReady, setAssetsReady] = useState(false);
    const [isBallAnimating, setIsBallAnimating] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [cameraAngle, setCameraAngle] = useState<CameraAngleId>('BROADCAST');
    const [zoomUi, setZoomUi] = useState<{ mode: 'AUTO' | 'MANUAL'; zoom: number }>({ mode: 'AUTO', zoom: 1.14 });
    const zoomUiRef = useRef<{ mode: 'AUTO' | 'MANUAL'; zoom: number }>({ mode: 'AUTO', zoom: 1.14 });
    const [battingAggression, setBattingAggression] = useState<number>(55);
    const [bowlingIntensity, setBowlingIntensity] = useState<number>(58);
    const [selectedDeliveryId, setSelectedDeliveryId] = useState<BowlingDeliveryId>('SEAM_UP');
    const [bowlingSide, setBowlingSide] = useState<BowlingSide>('OVER');
    const [autoPickBowling, setAutoPickBowling] = useState<boolean>(true);
    const [fieldPreset, setFieldPreset] = useState<FieldPresetId2D>('BALANCED');
    const [showBowlerMenu, setShowBowlerMenu] = useState<boolean>(false);
    const [showPitchReport, setShowPitchReport] = useState<boolean>(false);
    const [showDuelDetails, setShowDuelDetails] = useState<boolean>(true);
    const [lastOutcomeMeta, setLastOutcomeMeta] = useState<LiveBallOutcome2D | null>(null);
    const [stadiumEngineMode, setStadiumEngineMode] = useState<'2D_BROADCAST' | '3D_STRIKER'>('2D_BROADCAST');
    const [striker3DTrigger, setStriker3DTrigger] = useState<Striker3DTrigger | null>(null);
    const pendingOutcomeRef = useRef<{ outcome: LiveBallOutcome2D; apply: () => void } | null>(null);

    // Pre-match, Toss & Selection Modals
    const [selectedOpener1, setSelectedOpener1] = useState('');
    const [selectedOpener2, setSelectedOpener2] = useState('');
    const [selectedBatter, setSelectedBatter] = useState('');
    const [selectedBowler, setSelectedBowler] = useState('');
    const [tossState, setTossState] = useState<'coin' | 'result'>('coin');
    const [showPreMatch, setShowPreMatch] = useState(false);
    const [drsCountdown, setDrsCountdown] = useState<number>(5);

    // Skippable Broadcast Arrival / Walk-Out / Bowler 1st Over Sequence Queue
    const [walkoutQueue, setWalkoutQueue] = useState<WalkoutCue[]>([]);
    const seenArrivalInningsRef = useRef<Set<number>>(new Set());
    const seenBattersRef = useRef<Set<string>>(new Set());
    const seenBowlersRef = useRef<Set<string>>(new Set());

    const dismissWalkout = useCallback(() => {
        setWalkoutQueue(prev => prev.slice(1));
    }, []);
    const skipAllWalkouts = useCallback(() => {
        setWalkoutQueue([]);
    }, []);

    // Match Ground & Pitch / Weather derivation
    const matchGround = useMemo(
        () => gameData.grounds.find(g => g.code === (gameData.allTeamsData.find(t => t.name === match.teamA)?.homeGround || 'KCG')) || gameData.grounds[0],
        [gameData.grounds, gameData.allTeamsData, match.teamA]
    );
    const pitch2D = useMemo(() => mapAppPitchTo2D(matchGround?.pitch), [matchGround?.pitch]);
    const weather2D: WeatherCondition2D = useMemo(() => mapAppWeatherTo2D(matchGround?.weather), [matchGround?.weather]);
    const matchStartTime: MatchTimeOfDay = useMemo(() => {
        if (gameData.currentFormat === Format.T20 || gameData.currentFormat === Format.T10 || gameData.currentFormat === Format.WLT20) {
            return 'DAY_NIGHT';
        }
        return 'DAY';
    }, [gameData.currentFormat]);

    // Initialize simulation state once
    if (!simRef.current) {
        simRef.current = createInitialStadiumSim(
            pitch2D,
            fieldPreset,
            true,
            cameraAngle,
            matchStartTime === 'DAY' ? 'DAY' : 'TWILIGHT',
            weather2D
        );
    }

    // Preload all 18 broadcast sprite assets
    useEffect(() => {
        let mounted = true;
        const entries = Object.entries(BROADCAST_ASSETS_MANIFEST);
        let loaded = 0;

        const finishCheck = () => {
            if (mounted && loaded >= entries.length) {
                setAssetsReady(true);
            }
        };

        entries.forEach(([key, src]) => {
            const img = new Image();
            img.onload = () => {
                assetsRef.current[key] = img;
                loaded += 1;
                finishCheck();
            };
            img.onerror = () => {
                loaded += 1;
                finishCheck();
            };
            img.src = src;
        });

        const fallbackTimer = window.setTimeout(() => {
            if (mounted) setAssetsReady(true);
        }, 900);

        return () => {
            mounted = false;
            window.clearTimeout(fallbackTimer);
        };
    }, []);

    // Sync SFX mute state
    useEffect(() => {
        broadcastAudio.setMuted(sfxMuted);
        try {
            localStorage.setItem('cricket_2d_sfx_muted', String(sfxMuted));
        } catch {}
    }, [sfxMuted]);

    // Fullscreen change listener
    useEffect(() => {
        const handleFsChange = () => setIsMatchFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleFsChange);
        document.addEventListener('webkitfullscreenchange', handleFsChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFsChange);
            document.removeEventListener('webkitfullscreenchange', handleFsChange);
        };
    }, []);

    const toggleMatchFullscreen = () => {
        try {
            const willBeFs = !isMatchFullscreen && !document.fullscreenElement;
            setIsMatchFullscreen(willBeFs);
            if (willBeFs) {
                if (document.documentElement.requestFullscreen) {
                    document.documentElement.requestFullscreen().catch(() => {});
                } else if ((document.documentElement as any).webkitRequestFullscreen) {
                    (document.documentElement as any).webkitRequestFullscreen();
                }
            } else {
                if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                } else if ((document as any).webkitExitFullscreen) {
                    (document as any).webkitExitFullscreen();
                }
            }
        } catch {
            setIsMatchFullscreen(prev => !prev);
        }
    };

    const toggleAutoReelEnabled = useCallback((nextVal?: boolean) => {
        setAutoReelEnabledState(prev => {
            const resolved = typeof nextVal === 'boolean' ? nextVal : !prev;
            try {
                localStorage.setItem('cricket_auto_reel_enabled', String(resolved));
            } catch {}
            return resolved;
        });
    }, []);

    // DRS 5-second countdown
    useEffect(() => {
        if (state?.pendingDrsOpportunity) {
            setDrsCountdown(5);
            const interval = window.setInterval(() => {
                setDrsCountdown(prev => {
                    if (prev <= 1) {
                        window.clearInterval(interval);
                        dismissDrsOpportunity();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => window.clearInterval(interval);
        }
    }, [state?.pendingDrsOpportunity?.id, dismissDrsOpportunity]);

    useEffect(() => {
        if (state?.status === 'ready' && showPreMatch) setShowPreMatch(false);
    }, [state?.status, showPreMatch]);

    // Pre-fill selection modals
    useEffect(() => {
        if (!state) return;
        const currentInning = state.innings[state.currentInningIndex];
        if (state.waitingFor === 'openers') {
            const available = currentInning.batting.filter(b => !b.isOut);
            if (available.length >= 2) {
                setSelectedOpener1(available[0].playerId);
                setSelectedOpener2(available[1].playerId);
            }
        } else if (state.waitingFor === 'batter') {
            const nextP = currentInning.batting.find(
                b => !b.isOut && b.playerId !== state.currentBatters.strikerId && b.playerId !== state.currentBatters.nonStrikerId
            );
            if (nextP) setSelectedBatter(nextP.playerId);
        } else if (state.waitingFor === 'bowler') {
            const overLimit = getOverLimitForFormat(gameData.currentFormat);
            const validBowlers = currentInning.bowling.filter(
                b => b.playerId !== state.currentBowlerId && b.ballsBowled < overLimit * 6
            );
            const nextB = validBowlers[0] || currentInning.bowling.find(b => b.playerId !== state.currentBowlerId);
            if (nextB) setSelectedBowler(nextB.playerId);
        }
    }, [state?.waitingFor, state?.currentInningIndex, state?.innings, state?.currentBatters, state?.currentBowlerId, gameData.currentFormat]);

    useEffect(() => {
        if (activeTab === 'commentary' && commentaryRef.current) {
            commentaryRef.current.scrollTop = 0;
        }
    }, [state?.commentary, activeTab]);

    // Active Inning & Player References
    const currentInning = state ? state.innings[state.currentInningIndex] : undefined;
    const isUserBatting = state?.battingTeam?.id === gameData.userTeamId;
    const isUserBowling = state?.bowlingTeam?.id === gameData.userTeamId;

    const strikerPerf = currentInning?.batting.find(b => b.playerId === state?.currentBatters.strikerId);
    const nonStrikerPerf = currentInning?.batting.find(b => b.playerId === state?.currentBatters.nonStrikerId);
    const bowlerPerf = currentInning?.bowling.find(b => b.playerId === state?.currentBowlerId);

    const strikerPlayer: Player | undefined = useMemo(
        () => (strikerPerf ? getPlayerById(strikerPerf.playerId, gameData.allPlayers) : undefined),
        [strikerPerf?.playerId, gameData.allPlayers]
    );
    const nonStrikerPlayer: Player | undefined = useMemo(
        () => (nonStrikerPerf ? getPlayerById(nonStrikerPerf.playerId, gameData.allPlayers) : undefined),
        [nonStrikerPerf?.playerId, gameData.allPlayers]
    );
    const bowlerPlayer: Player | undefined = useMemo(
        () => (bowlerPerf ? getPlayerById(bowlerPerf.playerId, gameData.allPlayers) : undefined),
        [bowlerPerf?.playerId, gameData.allPlayers]
    );

    // Overs & Telemetry calculations
    const maxMatchOvers = state?.reducedOvers || getMaxOversForFormat(gameData.currentFormat);
    const maxMatchBalls = maxMatchOvers * 6;
    const ballsBowledTotal = useMemo(() => {
        if (!currentInning?.overs) return 0;
        const [o, b] = currentInning.overs.split('.').map(Number);
        return (o || 0) * 6 + (b || 0);
    }, [currentInning?.overs]);

    const inningsNumber: 1 | 2 = state?.currentInningIndex === 1 ? 2 : 1;
    const lightPhase: LightPhase = useMemo(
        () => computeMatchLightPhase(matchStartTime, inningsNumber, ballsBowledTotal, maxMatchBalls),
        [matchStartTime, inningsNumber, ballsBowledTotal, maxMatchBalls]
    );

    const pitchTelemetry = useMemo(
        () =>
            computeLivePitchTelemetry({
                pitch: pitch2D,
                ground: matchGround,
                weatherCondition: weather2D,
                lightPhase,
                startTime: matchStartTime,
                format: gameData.currentFormat,
                inningsNumber,
                ballsBowled: ballsBowledTotal,
                maxBalls: maxMatchBalls,
            }),
        [pitch2D, matchGround, weather2D, lightPhase, matchStartTime, gameData.currentFormat, inningsNumber, ballsBowledTotal, maxMatchBalls]
    );

    const duelStats = useMemo(() => {
        if (!state || !strikerPlayer || !bowlerPlayer) return null;
        return computeDuelMatchupStats(
            strikerPlayer,
            bowlerPlayer,
            state.bowlingTeam?.id,
            state.bowlingTeam?.name,
            state.battingTeam?.name,
            state.currentInningIndex === 1,
            gameData.currentFormat,
            gameData,
            strikerPerf?.runs,
            strikerPerf?.balls
        );
    }, [state, strikerPlayer, bowlerPlayer, gameData, strikerPerf?.runs, strikerPerf?.balls]);

    // Trigger skippable Field Arrivals, Batter Career Walk-Outs, and Bowler 1st-Over Intro Cards
    useEffect(() => {
        if (!state) return;
        if (state.autoPlayType === 'inning' || state.autoPlayType === 'match' || state.status === 'completed') {
            setWalkoutQueue([]);
            return;
        }
        if (state.status !== 'ready' && state.status !== 'inprogress') return;
        if (state.waitingFor) return;

        const cuesToAdd: WalkoutCue[] = [];
        const innIdx = state.currentInningIndex;
        const batTeamFull = gameData.teams.find(t => t.id === state.battingTeam.id) || state.battingTeam;
        const bowlTeamFull = gameData.teams.find(t => t.id === state.bowlingTeam.id) || state.bowlingTeam;
        const prevBatXI = state.previousXIIds?.[batTeamFull.id] ?? gameData.lastMatchPlayingXIs?.[batTeamFull.id]?.[gameData.currentFormat] ?? [];
        const prevBowlXI = state.previousXIIds?.[bowlTeamFull.id] ?? gameData.lastMatchPlayingXIs?.[bowlTeamFull.id]?.[gameData.currentFormat] ?? [];

        // 1. Players Arriving on Field at start of 1st Inning & 2nd Inning
        if (!seenArrivalInningsRef.current.has(innIdx) && ballsBowledTotal === 0) {
            seenArrivalInningsRef.current.add(innIdx);
            cuesToAdd.push({
                id: `arrival-${innIdx}-${Date.now()}`,
                kind: 'FIELD_ARRIVAL',
                inningsNumber: innIdx === 1 ? 2 : 1,
                fieldingTeam: state.bowlingTeam,
                battingTeam: state.battingTeam,
                target: state.target,
                venueName: matchGround?.name || 'Stadium Ground',
                lightPhase,
            });
        }

        // 2. Batter Career Stats Walk-Out (Openers at start + every incoming new batter after a wicket)
        if (strikerPlayer && strikerPerf) {
            const batKey = `${innIdx}:${strikerPlayer.id}`;
            if (!seenBattersRef.current.has(batKey)) {
                seenBattersRef.current.add(batKey);
                cuesToAdd.push({
                    id: `bat-${innIdx}-${strikerPlayer.id}-${Date.now()}`,
                    kind: 'BATTER_WALKOUT',
                    inningsNumber: innIdx === 1 ? 2 : 1,
                    player: strikerPlayer,
                    team: batTeamFull,
                    badges: resolvePlayerRoleBadges(strikerPlayer, batTeamFull, gameData.currentFormat, prevBatXI),
                    battingPosition: strikerPerf.battingPosition,
                });
            }
        }
        // Also introduce non-striker opener when inning begins so both openers get stats cards
        if (ballsBowledTotal === 0 && nonStrikerPlayer && nonStrikerPerf) {
            const nonBatKey = `${innIdx}:${nonStrikerPlayer.id}`;
            if (!seenBattersRef.current.has(nonBatKey)) {
                seenBattersRef.current.add(nonBatKey);
                cuesToAdd.push({
                    id: `bat-ns-${innIdx}-${nonStrikerPlayer.id}-${Date.now()}`,
                    kind: 'BATTER_WALKOUT',
                    inningsNumber: innIdx === 1 ? 2 : 1,
                    player: nonStrikerPlayer,
                    team: batTeamFull,
                    badges: resolvePlayerRoleBadges(nonStrikerPlayer, batTeamFull, gameData.currentFormat, prevBatXI),
                    battingPosition: nonStrikerPerf.battingPosition,
                });
            }
        }

        // 3. Bowler 1st Over Intro Card
        if (bowlerPlayer && bowlerPerf) {
            const bowlKey = `${innIdx}:${bowlerPlayer.id}`;
            if (!seenBowlersRef.current.has(bowlKey)) {
                seenBowlersRef.current.add(bowlKey);
                cuesToAdd.push({
                    id: `bowl-${innIdx}-${bowlerPlayer.id}-${Date.now()}`,
                    kind: 'BOWLER_FIRST_OVER',
                    inningsNumber: innIdx === 1 ? 2 : 1,
                    player: bowlerPlayer,
                    team: bowlTeamFull,
                    badges: resolvePlayerRoleBadges(bowlerPlayer, bowlTeamFull, gameData.currentFormat, prevBowlXI),
                    overNumber: Math.floor(ballsBowledTotal / 6) + 1,
                });
            }
        }

        if (cuesToAdd.length > 0) {
            setWalkoutQueue(prev => [...prev, ...cuesToAdd]);
        }
    }, [
        state?.status,
        state?.waitingFor,
        state?.autoPlayType,
        state?.currentInningIndex,
        state?.battingTeam,
        state?.bowlingTeam,
        state?.target,
        state?.previousXIIds,
        ballsBowledTotal,
        strikerPlayer?.id,
        nonStrikerPlayer?.id,
        bowlerPlayer?.id,
        strikerPerf,
        nonStrikerPerf,
        bowlerPerf,
        matchGround?.name,
        lightPhase,
        gameData.teams,
        gameData.currentFormat,
        gameData.lastMatchPlayingXIs,
    ]);

    // Resolve Home & Away kits (colors, sponsors, initials, stadium banners) with clash protection
    const resolvedStadiumKits = useMemo(() => {
        const homeTeamObj =
            gameData.teams.find(t => t.name === match.teamA || t.id === match.teamA) ||
            state?.battingTeam;
        const awayTeamObj =
            gameData.teams.find(t => t.name === match.teamB || t.id === match.teamB) ||
            state?.bowlingTeam;
        const homeDataObj = gameData.allTeamsData?.find(
            td => td.id === homeTeamObj?.id || td.name === match.teamA
        );
        const awayDataObj = gameData.allTeamsData?.find(
            td => td.id === awayTeamObj?.id || td.name === match.teamB
        );
        const homeMerged = { ...homeDataObj, ...homeTeamObj };
        const awayMerged = { ...awayDataObj, ...awayTeamObj };

        const pair = resolveMatchKitsForTeams(homeMerged, awayMerged, gameData.currentFormat);
        const homeCode = pair.homeKit.clubInitials || deriveClubInitials(homeMerged?.name, homeMerged?.shortName);
        const awayCode = pair.awayKit.clubInitials || deriveClubInitials(awayMerged?.name, awayMerged?.shortName);

        const homeStadium = teamKitToStadiumKit(pair.homeKit, homeCode);
        const awayStadium = teamKitToStadiumKit(pair.awayKit, awayCode);

        const isTeamABatting =
            !state ||
            state.battingTeam.name === match.teamA ||
            state.battingTeam.id === homeTeamObj?.id;

        return {
            battingKit: isTeamABatting ? homeStadium : awayStadium,
            fieldingKit: isTeamABatting ? awayStadium : homeStadium,
        };
    }, [
        gameData.teams,
        gameData.allTeamsData,
        gameData.currentFormat,
        match.teamA,
        match.teamB,
        state?.battingTeam?.id,
        state?.battingTeam?.name,
        state?.bowlingTeam?.id,
    ]);

    // Sync Team Kits, Sponsors, Initials, Banners, Weather & Pitch Telemetry to 2D Stadium Sim
    useEffect(() => {
        const sim = simRef.current;
        if (!sim || !state) return;

        syncMatchKitsToSim(sim, resolvedStadiumKits.battingKit, resolvedStadiumKits.fieldingKit);
        sim.weatherCondition = weather2D;
        sim.lightPhase = lightPhase;
        syncPitchTelemetryToSim(sim, pitch2D, pitchTelemetry);
    }, [
        resolvedStadiumKits,
        state,
        weather2D,
        pitch2D,
        pitchTelemetry,
        lightPhase,
    ]);

    // Sync Batter / Bowler handedness & default delivery whenever active players change
    useEffect(() => {
        const sim = simRef.current;
        if (!sim || !strikerPlayer || !bowlerPlayer) return;
        const prof = derivePlayerBowlingProfile(bowlerPlayer);
        syncMatchHandednessToSim(sim, {
            strikerHand: deriveBattingHand2D(strikerPlayer),
            nonStrikerHand: deriveBattingHand2D(nonStrikerPlayer),
            strikerStance: derivePlayerStance(strikerPlayer),
            bowlerArm: prof.arm,
            bowlerCategory: prof.category,
            bowlerStyle: prof.styleLabel,
            bowlingSide,
        });
    }, [
        strikerPlayer?.id,
        nonStrikerPlayer?.id,
        bowlerPlayer?.id,
        bowlingSide,
        strikerPlayer?.style,
        strikerPlayer?.isPowerHitter,
        strikerPlayer?.isFinisher,
        strikerPlayer?.isOpener,
        strikerPlayer?.role,
        strikerPlayer?.battingSkill,
    ]);

    // Auto-select sensible delivery & side when bowler changes
    useEffect(() => {
        if (!bowlerPlayer) return;
        const defId = pickDefaultDeliveryForBowler(bowlerPlayer);
        const defSide = getDefaultBowlingSide(bowlerPlayer, strikerPlayer);
        setSelectedDeliveryId(defId);
        setBowlingSide(defSide);
        if (simRef.current) {
            simRef.current.targetDelivery = BOWLING_DELIVERIES.find(d => d.id === defId) || BOWLING_DELIVERIES[2];
        }
    }, [bowlerPlayer?.id]);

    // Sync stage container dimensions dynamically via ResizeObserver (fills mobile & desktop seamlessly)
    useEffect(() => {
        const el = stageContainerRef.current;
        if (!el) return;

        const updateSize = () => {
            const rect = el.getBoundingClientRect();
            const w = Math.max(240, Math.round(rect.width));
            const h = Math.max(180, Math.round(rect.height));
            canvasDimsRef.current = { w, h };
        };
        updateSize();

        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(updateSize);
            ro.observe(el);
            return () => ro.disconnect();
        }
        window.addEventListener('resize', updateSize);
        return () => window.removeEventListener('resize', updateSize);
    }, [state?.status, showPreMatch, stadiumEngineMode]);

    // Persistent 60fps Canvas Render Loop
    useEffect(() => {
        let rafId = 0;
        let lastTime = performance.now();

        const loop = (now: number) => {
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;

            const sim = simRef.current;
            const canvas = canvasRef.current;
            if (sim && canvas) {
                updateStadiumSim(sim, spritePackRef.current, dt);
                while (sim.pendingSfx.length > 0) {
                    const cue = sim.pendingSfx.shift();
                    if (cue) broadcastAudio.playCue(cue);
                }

                const stageEl = stageContainerRef.current;
                let w = canvasDimsRef.current.w;
                let h = canvasDimsRef.current.h;
                if (stageEl && stageEl.clientWidth > 0 && stageEl.clientHeight > 0) {
                    w = stageEl.clientWidth;
                    h = stageEl.clientHeight;
                    canvasDimsRef.current = { w, h };
                }

                const dpr = Math.min(2, window.devicePixelRatio || 1);
                const targetW = Math.max(1, Math.round(w * dpr));
                const targetH = Math.max(1, Math.round(h * dpr));
                if (canvas.width !== targetW || canvas.height !== targetH) {
                    canvas.width = targetW;
                    canvas.height = targetH;
                }

                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    drawStadiumScene(ctx, sim, spritePackRef.current, assetsRef.current, w, h);
                }

                const roundedZoom = Number(sim.camZoom.toFixed(2));
                if (Math.abs(roundedZoom - zoomUiRef.current.zoom) > 0.015 || sim.zoomMode !== zoomUiRef.current.mode) {
                    const nextUi = { mode: sim.zoomMode, zoom: roundedZoom };
                    zoomUiRef.current = nextUi;
                    setZoomUi(nextUi);
                }
            }

            rafId = window.requestAnimationFrame(loop);
        };

        rafId = window.requestAnimationFrame(loop);
        return () => window.cancelAnimationFrame(rafId);
    }, []);

    // Zoom handlers
    const applyManualZoom = useCallback((nextZoom: number) => {
        const sim = simRef.current;
        if (!sim) return;
        const clamped = Math.max(0.7, Math.min(2.5, Number(nextZoom.toFixed(2))));
        sim.zoomMode = 'MANUAL';
        sim.manualZoom = clamped;
        const nextUi = { mode: 'MANUAL' as const, zoom: clamped };
        zoomUiRef.current = nextUi;
        setZoomUi(nextUi);
    }, []);

    // Native non-passive wheel zoom listener for 2D Broadcast stage
    useEffect(() => {
        const el = stageContainerRef.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            if (stadiumEngineMode !== '2D_BROADCAST') return;
            e.preventDefault();
            if (!simRef.current) return;
            const factor = e.deltaY < 0 ? 1.1 : 0.9;
            applyManualZoom(simRef.current.camZoom * factor);
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, [stadiumEngineMode, applyManualZoom, state?.status, showPreMatch]);

    const resetAutoZoom = useCallback(() => {
        const sim = simRef.current;
        if (!sim) return;
        broadcastAudio.playCrispClick();
        sim.zoomMode = 'AUTO';
        const nextUi = { mode: 'AUTO' as const, zoom: Number(sim.camZoom.toFixed(2)) };
        zoomUiRef.current = nextUi;
        setZoomUi(nextUi);
    }, []);

    const handleChangeCamera = useCallback((cam: CameraAngleId) => {
        broadcastAudio.playCrispClick();
        setCameraAngle(cam);
        if (simRef.current) simRef.current.cameraAngle = cam;
    }, []);

    // Sync slider aggression/intensity to hook strategy cleanly
    const handleChangeAggression = useCallback(
        (val: number) => {
            setBattingAggression(val);
            const strat: Strategy = val < 38 ? 'defensive' : val > 72 ? 'attacking' : 'balanced';
            setBattingStrategy(strat);
        },
        [setBattingStrategy]
    );

    const handleChangeIntensity = useCallback(
        (val: number) => {
            setBowlingIntensity(val);
            const strat: Strategy = val < 38 ? 'defensive' : val > 72 ? 'attacking' : 'balanced';
            setBowlingStrategy(strat);
        },
        [setBowlingStrategy]
    );

    // Core Play Ball Trigger (runs full 2D broadcast sprite delivery when Highlights ON, or instant apply when OFF)
    const handlePlayBall = useCallback(() => {
        if (!state || state.status === 'completed' || isBallAnimating || isPaused || state.waitingFor) return;
        if (!strikerPlayer || !bowlerPlayer || !currentInning) return;

        const sim = simRef.current;
        const deliveryDef = !isUserBatting && !autoPickBowling
            ? BOWLING_DELIVERIES.find(d => d.id === selectedDeliveryId) || BOWLING_DELIVERIES[2]
            : pickAiDelivery({
                bowler: bowlerPlayer,
                pitch: pitch2D,
                weatherCondition: weather2D,
                ballsBowled: ballsBowledTotal,
                maxBalls: maxMatchBalls,
            });

        if (autoPickBowling || isUserBatting) {
            setSelectedDeliveryId(deliveryDef.id);
        }

        const effectiveAggression = isUserBatting ? battingAggression : (state.strategies.batting === 'attacking' ? 76 : state.strategies.batting === 'defensive' ? 28 : 54);
        const effectiveIntensity = isUserBowling ? bowlingIntensity : (state.strategies.bowling === 'attacking' ? 78 : state.strategies.bowling === 'defensive' ? 32 : 56);

        const outcome = resolveLiveBall2D({
            batter: strikerPlayer,
            bowler: bowlerPlayer,
            format: gameData.currentFormat,
            pitch: pitch2D,
            ground: matchGround,
            fieldPreset,
            battingAggression: effectiveAggression,
            bowlingIntensity: effectiveIntensity,
            pitchWear: pitchTelemetry.pitchWear / 100,
            wicketsLost: currentInning.wickets,
            ballsBowled: ballsBowledTotal,
            maxBalls: maxMatchBalls,
            inningsNumber,
            lightPhase,
            startTime: matchStartTime,
            pitchTelemetry,
            deliveryDef,
            weatherCondition: weather2D,
            bowlingSide,
        });

        const canvasOutcome = toCanvasBallOutcome(outcome);
        canvasOutcome.nonStrikerHand = deriveBattingHand2D(nonStrikerPlayer);
        if (strikerPerf && !outcome.isWicket && outcome.extraType !== 'BYE') {
            if (strikerPerf.runs < 50 && strikerPerf.runs + outcome.runs >= 50) canvasOutcome.milestoneReached = '50';
            else if (strikerPerf.runs < 100 && strikerPerf.runs + outcome.runs >= 100) canvasOutcome.milestoneReached = '100';
        }

        setLastOutcomeMeta(outcome);

        if (stadiumEngineMode === '3D_STRIKER') {
            setIsBallAnimating(true);
            broadcastAudio.playRunup();
            pendingOutcomeRef.current = {
                outcome,
                apply: () => applyResolvedBall2D(outcome),
            };
            setStriker3DTrigger({
                nonce: Date.now() + Math.random(),
                outcome: canvasOutcome,
            });
        } else if (sim) {
            setIsBallAnimating(true);
            broadcastAudio.playRunup();
            pendingOutcomeRef.current = {
                outcome,
                apply: () => applyResolvedBall2D(outcome),
            };
            triggerDeliveryAnimation(sim, deliveryDef, canvasOutcome, () => {
                if (!pendingOutcomeRef.current) return;
                const pending = pendingOutcomeRef.current;
                pendingOutcomeRef.current = null;
                setIsBallAnimating(false);
                pending.apply();
            });
        } else {
            if (outcome.isWicket) {
                broadcastAudio.playAppeal();
                setTimeout(() => broadcastAudio.playWicket(), 240);
            }
            else if (outcome.runs === 6) broadcastAudio.playSix();
            else if (outcome.runs === 4) broadcastAudio.playFour();
            else if (outcome.runs > 0) broadcastAudio.playRun();
            else broadcastAudio.playDot();

            applyResolvedBall2D(outcome);
        }
    }, [
        state,
        isBallAnimating,
        isPaused,
        strikerPlayer,
        nonStrikerPlayer,
        bowlerPlayer,
        currentInning,
        isUserBatting,
        isUserBowling,
        autoPickBowling,
        selectedDeliveryId,
        pitch2D,
        weather2D,
        ballsBowledTotal,
        maxMatchBalls,
        battingAggression,
        bowlingIntensity,
        matchGround,
        fieldPreset,
        pitchTelemetry,
        inningsNumber,
        lightPhase,
        matchStartTime,
        bowlingSide,
        gameData.currentFormat,
        strikerPerf,
        stadiumEngineMode,
        applyResolvedBall2D,
    ]);

    const handleShotTimingLocked = useCallback(
        (grade: ShotTimingGrade): CanvasBallOutcome | void => {
            const pending = pendingOutcomeRef.current;
            if (!pending || grade === 'AUTO') return;
            const cur = pending.outcome;
            if (cur.extraType !== 'NONE') return;

            const nextOutcome: LiveBallOutcome2D = { ...cur };
            if (grade === 'PERFECT') {
                if (nextOutcome.isWicket && nextOutcome.dismissalType !== 'BOWLED') {
                    nextOutcome.isWicket = false;
                    nextOutcome.dismissalType = undefined;
                    nextOutcome.howOutText = '';
                    nextOutcome.runs = 4;
                    nextOutcome.shotPower = 0.92;
                    nextOutcome.shotDistanceRatio = 1.05;
                    nextOutcome.lofted = false;
                    nextOutcome.shotType = 'GROUND';
                    nextOutcome.bannerText = 'PERFECT TIMING • FOUR!';
                    nextOutcome.bannerTone = 'gold';
                    nextOutcome.umpireSignal = 'FOUR';
                } else if (!nextOutcome.isWicket) {
                    if (nextOutcome.runs <= 1) {
                        nextOutcome.runs = 4;
                        nextOutcome.shotPower = 0.92;
                        nextOutcome.shotDistanceRatio = 1.05;
                        nextOutcome.lofted = false;
                        nextOutcome.shotType = 'GROUND';
                        nextOutcome.bannerText = 'CRISP TIMING • FOUR!';
                        nextOutcome.bannerTone = 'gold';
                        nextOutcome.umpireSignal = 'FOUR';
                    } else {
                        nextOutcome.runs = 6;
                        nextOutcome.shotPower = 1.0;
                        nextOutcome.shotDistanceRatio = 1.25;
                        nextOutcome.lofted = true;
                        nextOutcome.shotType = 'LOFTED';
                        nextOutcome.bannerText = 'PURE TIMING • SIX!';
                        nextOutcome.bannerTone = 'gold';
                        nextOutcome.umpireSignal = 'SIX';
                    }
                }
            } else if (grade === 'GOOD') {
                if (!nextOutcome.isWicket && nextOutcome.runs === 0) {
                    nextOutcome.runs = 1;
                    nextOutcome.shotPower = Math.max(0.52, nextOutcome.shotPower);
                    nextOutcome.shotDistanceRatio = Math.max(0.45, nextOutcome.shotDistanceRatio ?? 0.45);
                    nextOutcome.shotType = 'GROUND';
                    nextOutcome.bannerText = 'SOLID CONTACT • 1 RUN';
                    nextOutcome.bannerTone = 'emerald';
                } else if (!nextOutcome.isWicket && nextOutcome.runs === 1) {
                    nextOutcome.runs = 2;
                    nextOutcome.shotPower = Math.max(0.68, nextOutcome.shotPower);
                    nextOutcome.shotDistanceRatio = Math.max(0.68, nextOutcome.shotDistanceRatio ?? 0.68);
                    nextOutcome.bannerText = 'GOOD PLACEMENT • 2 RUNS';
                    nextOutcome.bannerTone = 'emerald';
                }
            } else if (!nextOutcome.isWicket && nextOutcome.runs >= 4) {
                nextOutcome.runs = 1;
                nextOutcome.shotPower = 0.46;
                nextOutcome.shotDistanceRatio = 0.46;
                nextOutcome.lofted = false;
                nextOutcome.shotType = 'GROUND';
                nextOutcome.bannerText = grade === 'EARLY' ? 'EARLY SWING • SINGLE' : 'LATE ON IT • SINGLE';
                nextOutcome.bannerTone = 'neutral';
                nextOutcome.umpireSignal = 'NONE';
            }

            pendingOutcomeRef.current = {
                outcome: nextOutcome,
                apply: () => applyResolvedBall2D(nextOutcome),
            };
            setLastOutcomeMeta(nextOutcome);
            return toCanvasBallOutcome(nextOutcome);
        },
        [applyResolvedBall2D]
    );

    const handleSimOver = useCallback(() => {
        if (!state || state.status === 'completed' || isBallAnimating) return;
        broadcastAudio.playConfirmSelect();
        playOver();
    }, [state?.status, isBallAnimating, playOver]);

    const handleSimInnings = useCallback(() => {
        if (!state || state.status === 'completed' || isBallAnimating) return;
        broadcastAudio.playConfirmSelect();
        simulateInning();
    }, [state?.status, isBallAnimating, simulateInning]);

    const handleSimMatch = useCallback(() => {
        if (!state || state.status === 'completed' || isBallAnimating) return;
        broadcastAudio.playConfirmSelect();
        simulateMatch();
    }, [state?.status, isBallAnimating, simulateMatch]);

    // Keyboard shortcuts (Space = Play Ball, S = Sim Over, C = Cycle Camera, +/-/0 = Zoom)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement | null)?.tagName;
            if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
            if (!state || state.status === 'toss' || state.status === 'post_toss' || state.status === 'completed') return;
            if (showMatchCentre || showMomentFiltersModal || state.waitingFor || state.milestoneEvent || state.activeDrsModal) {
                return;
            }
            if (e.code === 'Space') {
                e.preventDefault();
                handlePlayBall();
            } else if (e.code === 'KeyS') {
                e.preventDefault();
                handleSimOver();
            } else if (e.code === 'KeyC') {
                e.preventDefault();
                const idx = CAMERA_ORDER.indexOf(cameraAngle);
                const nextCam = CAMERA_ORDER[(idx + 1) % CAMERA_ORDER.length];
                handleChangeCamera(nextCam);
            } else if (e.key === '+' || e.key === '=') {
                e.preventDefault();
                if (simRef.current) applyManualZoom(simRef.current.camZoom + 0.18);
            } else if (e.key === '-' || e.key === '_') {
                e.preventDefault();
                if (simRef.current) applyManualZoom(simRef.current.camZoom - 0.18);
            } else if (e.key === '0') {
                e.preventDefault();
                resetAutoZoom();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [
        state,
        showMatchCentre,
        showMomentFiltersModal,
        cameraAngle,
        handlePlayBall,
        handleSimOver,
        handleChangeCamera,
        applyManualZoom,
        resetAutoZoom,
    ]);

    // Team lookups for Highlights Theatre
    const teamA = useMemo(() => gameData.teams.find(t => t.name === match.teamA), [gameData.teams, match.teamA]);
    const teamB = useMemo(() => gameData.teams.find(t => t.name === match.teamB), [gameData.teams, match.teamB]);

    const currentLiveMatchResult: MatchResult = useMemo(() => {
        if (!state) {
            return {
                matchNumber: match.matchNumber,
                format: gameData.currentFormat,
                winnerId: null,
                loserId: null,
                summary: 'Match in progress',
                firstInning: { score: 0, wickets: 0, overs: '0.0', teamId: match.teamA, teamName: match.teamA, batting: [], bowling: [], extras: 0 },
                secondInning: { score: 0, wickets: 0, overs: '0.0', teamId: match.teamB, teamName: match.teamB, batting: [], bowling: [], extras: 0 },
                manOfTheMatch: { playerId: '', playerName: 'Player of Match', teamId: '', summary: '' },
                gameplayMoments: [],
            };
        }
        const inn1 = state.innings[0] || { score: 0, wickets: 0, overs: '0.0', teamId: match.teamA, teamName: match.teamA, batting: [], bowling: [], extras: 0 };
        const inn2 = state.innings[1] || { score: 0, wickets: 0, overs: '0.0', teamId: match.teamB, teamName: match.teamB, batting: [], bowling: [], extras: 0 };
        return {
            matchNumber: match.matchNumber,
            format: gameData.currentFormat,
            season: gameData.currentSeason,
            winnerId: state.status === 'completed' ? (state.target && inn1.score > state.target ? state.battingTeam?.id : state.bowlingTeam?.id) : null,
            loserId: state.status === 'completed' ? (state.target && inn1.score > state.target ? state.bowlingTeam?.id : state.battingTeam?.id) : null,
            summary: state.status === 'completed'
                ? state.lastBallCommentary || 'Match completed'
                : `${state.battingTeam?.name || ''} ${state.innings?.[state.currentInningIndex]?.score || 0}/${state.innings?.[state.currentInningIndex]?.wickets || 0} (${state.innings?.[state.currentInningIndex]?.overs || '0.0'} ov)`,
            firstInning: inn1,
            secondInning: inn2,
            manOfTheMatch: {
                playerId: state.currentBatters?.strikerId || '',
                playerName: 'Match Star',
                teamId: state.battingTeam?.id || '',
                summary: 'Live Match Performance',
            },
            gameplayMoments: state.gameplayMoments || [],
        };
    }, [state, match.matchNumber, match.teamA, match.teamB, gameData.currentFormat, gameData.currentSeason]);

    // Auto-replay Highlights listener
    useEffect(() => {
        if (!autoReelEnabled || !state?.gameplayMoments?.length || autoReplayMode === 'off') return;
        const latestMoment = state.gameplayMoments[state.gameplayMoments.length - 1];
        if (!latestMoment || latestMoment.id === lastReplayedMomentIdRef.current) return;

        let shouldReplay = false;
        if (autoReplayMode === 'wickets' && latestMoment.type === 'wicket') shouldReplay = true;
        else if (autoReplayMode === 'boundaries_wickets' && (latestMoment.type === 'wicket' || latestMoment.type === 'four' || latestMoment.type === 'six')) shouldReplay = true;
        else if (autoReplayMode === 'filtered_moments') {
            if (latestMoment.type === 'wicket' && momentFilters.wickets) shouldReplay = true;
            if (latestMoment.type === 'six' && momentFilters.sixes) shouldReplay = true;
            if (latestMoment.type === 'four' && momentFilters.fours) shouldReplay = true;
            if ((latestMoment.type === 'fifty' || latestMoment.type === 'hundred') && momentFilters.milestones) shouldReplay = true;
            if (latestMoment.type === 'celebration' && momentFilters.matchWinning) shouldReplay = true;
            if ((latestMoment.type === 'chance' || latestMoment.chapter === 'chances') && momentFilters.chances) shouldReplay = true;
            if ((latestMoment.type === 'appeal' || latestMoment.chapter === 'appeals') && momentFilters.appeals) shouldReplay = true;
            if ((latestMoment.type === 'review' || latestMoment.chapter === 'reviews') && momentFilters.reviews) shouldReplay = true;
        }
        if (shouldReplay) {
            lastReplayedMomentIdRef.current = latestMoment.id;
        }
    }, [state?.gameplayMoments, autoReplayMode, momentFilters, autoReelEnabled]);

    // Predictions & Match Phase analytics for Match Centre Analysis tab
    const predictions = useMemo(() => {
        if (!state || !currentInning) return null;
        const ballsRem = Math.max(0, maxMatchBalls - ballsBowledTotal);
        const crr = ballsBowledTotal > 0 ? (currentInning.score / ballsBowledTotal) * 6 : 0;

        let winProb = 50;
        if (state.target !== null) {
            const runsNeed = state.target - currentInning.score + 1;
            const reqRate = ballsRem > 0 ? (runsNeed / ballsRem) * 6 : 99;
            if (runsNeed <= 0) winProb = 100;
            else if (ballsRem <= 0) winProb = 0;
            else {
                const rateDiff = crr - reqRate;
                const wicketsFactor = (10 - currentInning.wickets) * 5;
                const dlsPar = state.dlsState
                    ? calculateDlsLiveParScore({
                          formatOvers: state.dlsState.formatOvers,
                          firstInningsScore: state.innings[0]?.score || 0,
                          firstInningsResourcePct: state.dlsState.firstInningResourcePct,
                          secondInningsAllocatedOvers: state.dlsState.secondInningMaxOvers,
                          currentOversBowled: ballsBowledTotal / 6,
                          wicketsLost: currentInning.wickets,
                      })
                    : null;
                const parBonus = dlsPar !== null ? (currentInning.score - dlsPar) * 0.7 : 0;
                winProb = 50 + rateDiff * 9 + (wicketsFactor - 25) + parBonus;
                if (currentInning.wickets >= 9) winProb -= 30;
            }
        } else {
            const projScore = currentInning.score + crr * (ballsRem / 6);
            const parScore = calculateFirstInningsDlsPar(
                maxMatchOvers,
                ballsBowledTotal / 6,
                currentInning.wickets
            );
            winProb = 50 + (projScore - parScore) / 2;
        }
        winProb = Math.max(0, Math.min(100, winProb));

        const projCurrent = Math.round(currentInning.score + crr * (ballsRem / 6));
        const proj8 = Math.round(currentInning.score + 8 * (ballsRem / 6));
        const proj10 = Math.round(currentInning.score + 10 * (ballsRem / 6));
        const expectedBalls = ballsRem * 0.4;
        const currentSR = strikerPerf && strikerPerf.balls > 0 ? strikerPerf.runs / strikerPerf.balls : 0.8;
        const playerProj = strikerPerf ? Math.round(strikerPerf.runs + expectedBalls * currentSR) : 0;

        return { winProb: Math.round(winProb), projCurrent, proj8, proj10, playerProj };
    }, [state, currentInning, maxMatchBalls, ballsBowledTotal, maxMatchOvers, strikerPerf]);

    if (!state || !currentInning) {
        return <DarkTriquetraLoader fullscreen label="Preparing Match Broadcast" />;
    }

    const { battingTeam, bowlingTeam, currentBatters, currentBowlerId, recentBalls, commentary, target, waitingFor } = state;

    const handleExit = () => {
        if (state.status !== 'completed') onExit(state);
        else onExit();
    };

    if (showPreMatch && state.status === 'ready') {
        return <PreMatchPanel match={match} gameData={gameData} onStart={() => setShowPreMatch(false)} />;
    }

    if (state.status === 'post_toss') {
        return <PostTossInfoScreen state={state} gameData={gameData} onProceed={() => proceedToMatch()} />;
    }

    if (state.status === 'toss') {
        return (
            <BroadcastBackdrop className="absolute inset-0 z-[100] flex flex-col items-center justify-center p-6">
                <div className="mb-4 text-center">
                    <span className="font-broadcast text-xs uppercase tracking-[0.25em] text-fuchsia-300 block">
                        LIVE MATCH BROADCAST
                    </span>
                    <h2 className="font-broadcast text-4xl font-extrabold uppercase tracking-wide text-white">
                        COIN TOSS
                    </h2>
                </div>
                <div className="broadcast-glass broadcast-chamfer-br p-6 sm:p-8 w-full max-w-md text-center relative">
                    <div className="flex justify-between items-center mb-6 gap-3">
                        <div className="flex flex-col items-center flex-1 min-w-0">
                            <BroadcastTeamShield teamNameOrId={match.teamA} gameData={gameData} size="md" className="mb-1.5" />
                            <span className="font-broadcast text-lg font-extrabold uppercase text-white truncate w-full">{match.teamA}</span>
                        </div>
                        <span className="font-broadcast text-2xl font-extrabold text-fuchsia-300">VS</span>
                        <div className="flex flex-col items-center flex-1 min-w-0">
                            <BroadcastTeamShield teamNameOrId={match.teamB} gameData={gameData} size="md" className="mb-1.5" />
                            <span className="font-broadcast text-lg font-extrabold uppercase text-white truncate w-full">{match.teamB}</span>
                        </div>
                    </div>
                    {tossState === 'coin' ? (
                        <button
                            onClick={() => {
                                broadcastAudio.playConfirmSelect();
                                const winner = Math.random() > 0.5
                                    ? gameData.teams.find(t => t.name === match.teamA)
                                    : gameData.teams.find(t => t.name === match.teamB);
                                if (winner?.id === gameData.userTeamId) {
                                    setTossState('result');
                                } else {
                                    const decision = Math.random() > 0.5 ? 'bat' : 'bowl';
                                    startMatch(winner!.id, decision);
                                }
                            }}
                            className="w-full bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-broadcast text-2xl font-extrabold uppercase tracking-wider py-3.5 px-8 rounded-xl shadow-xl transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                        >
                            🪙 FLIP MATCH COIN
                        </button>
                    ) : (
                        <div className="space-y-4 animate-fade-in">
                            <p className="font-broadcast text-2xl font-extrabold uppercase text-emerald-400">You Won The Toss!</p>
                            <p className="text-sm text-white/80">Choose your opening call for the match broadcast:</p>
                            <div className="flex gap-3">
                                <button onClick={() => startMatch(gameData.userTeamId, 'bat')} className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 py-3 rounded-xl font-broadcast text-xl uppercase font-extrabold text-white cursor-pointer">BAT 🏏</button>
                                <button onClick={() => startMatch(gameData.userTeamId, 'bowl')} className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 py-3 rounded-xl font-broadcast text-xl uppercase font-extrabold text-white cursor-pointer">BOWL ⚾</button>
                            </div>
                        </div>
                    )}
                </div>
            </BroadcastBackdrop>
        );
    }

    // Milestone Celebration Popup
    const renderCelebration = () => {
        if (!state.milestoneEvent) return null;
        const { title, playerId } = state.milestoneEvent;
        const p = gameData.allPlayers.find(pl => pl.id === playerId);
        if (!p) return null;

        const currentFormat = gameData.currentFormat;
        const stats = p.stats?.[currentFormat] || generateSingleFormatInitialStats();
        const currentBatPerf = strikerPerf?.playerId === p.id ? strikerPerf : nonStrikerPerf?.playerId === p.id ? nonStrikerPerf : null;
        const currentBowlPerf = bowlerPerf?.playerId === p.id ? bowlerPerf : null;

        const livingRuns = stats.runs + (currentBatPerf?.runs || 0);
        const livingHighest = Math.max(stats.highestScore, currentBatPerf?.runs || 0);
        const livingStrikeRate = stats.ballsFaced + (currentBatPerf?.balls || 0) > 0
            ? (livingRuns / (stats.ballsFaced + (currentBatPerf?.balls || 0))) * 100
            : 0;
        const livingDismissals = stats.dismissals + (currentBatPerf?.isOut ? 1 : 0);
        const livingAvg = livingDismissals > 0 ? livingRuns / livingDismissals : livingRuns;
        const livingFifties = stats.fifties + (currentBatPerf && currentBatPerf.runs >= 50 && currentBatPerf.runs < 100 ? 1 : 0);
        const livingHundreds = stats.hundreds + (currentBatPerf && currentBatPerf.runs >= 100 ? 1 : 0);

        const teamVis = getTeamVisuals(p.teamName || teamA?.name, gameData);
        const nat = getPlayerNationality(p.id, gameData);

        return (
            <div className="absolute inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in" onClick={() => proceedToMatch()}>
                <div className="relative broadcast-studio-bg border border-white/30 broadcast-chamfer-br shadow-2xl text-center w-full max-w-md overflow-hidden">
                    <div
                        className="px-5 py-3 flex items-center justify-between border-b border-white/20"
                        style={{
                            background: `linear-gradient(90deg, ${teamVis.primaryColor}e6 0%, ${teamVis.secondaryColor}d9 75%, rgba(15,8,35,0.95) 100%)`,
                        }}
                    >
                        <div className="flex items-center gap-2.5">
                            <BroadcastTeamShield teamNameOrId={teamVis.id} gameData={gameData} size="xs" />
                            <span className="font-broadcast text-base font-extrabold uppercase tracking-wider text-white">
                                {teamVis.name}
                            </span>
                        </div>
                        <span className="font-broadcast text-xs font-bold uppercase tracking-widest text-amber-300">
                            {currentFormat}
                        </span>
                    </div>

                    <div className="p-5 sm:p-6">
                        <div className="space-y-1 mb-5">
                            <span className="font-broadcast text-xs uppercase tracking-[0.2em] text-fuchsia-300 block">
                                MILESTONE REACHED
                            </span>
                            <h2 className="font-broadcast text-3xl sm:text-4xl font-extrabold uppercase tracking-tight leading-none text-white">
                                {title}
                            </h2>
                            <div className="flex items-center justify-center gap-2 pt-1">
                                <CountryFlag nationality={nat} />
                                <h3 className="font-broadcast text-2xl font-extrabold uppercase text-amber-300">{p.name}</h3>
                            </div>
                        </div>

                        <div className="bg-black/35 rounded-lg p-3 mb-5 border border-white/15 tabular-nums">
                            {currentBatPerf ? (
                                <p className="text-white font-medium text-sm">
                                    <span className="font-broadcast text-2xl font-extrabold text-white">{currentBatPerf.runs}{currentBatPerf.isOut ? '' : '*'}</span>
                                    <span className="text-white/75 text-xs ml-1.5">off {currentBatPerf.balls} balls</span>
                                    <span className="mx-2 text-white/30">·</span>
                                    <span className="text-xs text-amber-300 font-bold">{currentBatPerf.fours}×4 · {currentBatPerf.sixes}×6</span>
                                </p>
                            ) : currentBowlPerf ? (
                                <p className="text-white font-medium text-sm">
                                    <span className="font-broadcast text-2xl font-extrabold text-cyan-300">{currentBowlPerf.wickets}-{currentBowlPerf.runsConceded}</span>
                                    <span className="text-white/75 text-xs ml-1.5">in {currentBowlPerf.overs} ovs</span>
                                </p>
                            ) : (
                                <p className="text-white/70 text-sm">Career Milestone</p>
                            )}
                        </div>

                        <div className="grid grid-cols-3 border border-white/20 rounded-lg overflow-hidden divide-x divide-y divide-white/15 tabular-nums">
                            {[
                                { label: 'Matches', val: stats.matches + 1 },
                                { label: 'Total Runs', val: livingRuns },
                                { label: 'Strike Rate', val: livingStrikeRate.toFixed(1) },
                                { label: 'Average', val: livingAvg.toFixed(1) },
                                { label: '50s / 100s', val: `${livingFifties}/${livingHundreds}` },
                                { label: 'High Score', val: livingHighest },
                            ].map((s, i) => (
                                <div key={i} className="bg-black/30 p-2.5">
                                    <p className="font-broadcast text-[11px] text-fuchsia-200/80 uppercase font-bold tracking-wider mb-0.5">{s.label}</p>
                                    <p className="font-broadcast text-white font-extrabold text-lg sm:text-xl leading-none">{s.val}</p>
                                </div>
                            ))}
                        </div>

                        <button className="mt-5 w-full py-3 bg-white/15 hover:bg-white/25 text-white border border-white/25 font-broadcast uppercase text-sm font-extrabold tracking-widest rounded-lg transition-all cursor-pointer">
                            TAP TO CONTINUE
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const renderSelectionModal = (
        title: string,
        options: any[],
        onConfirm: () => void,
        selectedValue: string,
        setValue: (v: string) => void,
        extraSelect?: React.ReactNode
    ) => {
        if (state.autoPlayType === 'inning' || state.autoPlayType === 'match') {
            return (
                <div role="status" className="absolute inset-0 bg-[#0d051f]/80 backdrop-blur-xs z-50 flex items-center justify-center text-white font-broadcast text-xl uppercase tracking-widest">
                    Simulating...
                </div>
            );
        }
        return (
            <div className="absolute inset-0 bg-black/90 z-[100] flex flex-col items-center justify-center p-6">
                <h3 className="text-xl font-bold mb-3 text-white text-center">{title}</h3>
                <div className="w-full max-w-sm space-y-4 bg-[#0a241c] border border-emerald-700/60 p-4 rounded-xl shadow-2xl">
                    {extraSelect}
                    <select
                        className="w-full p-2.5 bg-slate-950 text-white rounded-lg border border-emerald-700/60 font-bold text-sm"
                        value={selectedValue}
                        onChange={e => setValue(e.target.value)}
                    >
                        <option value="">Select Player</option>
                        {options.map(p => (
                            <option key={p.playerId} value={p.playerId}>
                                {p.playerName} {p.overs ? `(${p.overs} overs)` : ''}
                            </option>
                        ))}
                    </select>
                    <button
                        disabled={!selectedValue || (Boolean(extraSelect) && !selectedOpener1)}
                        onClick={onConfirm}
                        className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black uppercase tracking-wider py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        Confirm Selection
                    </button>
                </div>
            </div>
        );
    };

    // Match Centre Overlay (Preserves Manhattan & RR, Overs History, Wagon Wheel, Scorecard, Analysis, Commentary, Tactics)
    const renderMatchCentre = () => (
        <div className="absolute inset-0 bg-slate-900/95 z-40 flex flex-col p-3 sm:p-4 animate-fade-in">
            <div className="flex justify-between items-center gap-2 mb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                    <button
                        type="button"
                        onClick={() => setShowMatchCentre(false)}
                        aria-label="Back to live match"
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                    </button>
                    <h2 className="text-lg sm:text-xl font-bold text-teal-400 truncate">Match Centre</h2>
                </div>
                <button
                    type="button"
                    onClick={() => setShowMatchCentre(false)}
                    aria-label="Close Match Centre"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded-full cursor-pointer shrink-0"
                >
                    <Icons.X className="h-5 w-5" />
                </button>
            </div>

            <div className="flex bg-slate-800 rounded-lg p-1 mb-4 overflow-x-auto gap-1 shrink-0">
                {[
                    { id: 'manhattan', label: 'Manhattan & RR' },
                    { id: 'overs', label: 'Overs History' },
                    { id: 'wagon', label: 'Wagon Wheel' },
                    { id: 'scorecard', label: 'Scorecard' },
                    { id: 'analysis', label: 'Analysis' },
                    { id: 'commentary', label: 'Commentary' },
                    { id: 'gameplan', label: 'Tactics' },
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`px-3 py-2 text-xs font-bold whitespace-nowrap uppercase rounded-md transition-colors cursor-pointer ${
                            activeTab === tab.id ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
                {activeTab === 'wagon' && (
                    <div className="h-full flex flex-col min-h-[480px]">
                        <LiveMatchTacticalHub key="wagon" state={state} gameData={gameData} allPlayers={gameData.allPlayers} isUserBatting={isUserBatting} isUserBowling={isUserBowling} initialTab="wagon" />
                    </div>
                )}

                {activeTab === 'manhattan' && (
                    <div className="h-full flex flex-col min-h-[480px]">
                        <LiveMatchTacticalHub key="manhattan" state={state} gameData={gameData} allPlayers={gameData.allPlayers} isUserBatting={isUserBatting} isUserBowling={isUserBowling} initialTab="runrate" />
                    </div>
                )}

                {activeTab === 'overs' && (
                    <div className="h-full flex flex-col min-h-[480px]">
                        <LiveMatchTacticalHub key="overs" state={state} gameData={gameData} allPlayers={gameData.allPlayers} isUserBatting={isUserBatting} isUserBowling={isUserBowling} initialTab="overs" />
                    </div>
                )}

                {activeTab === 'scorecard' && (
                    <div className="space-y-4">
                        <div className="bg-slate-800 rounded-lg p-3">
                            <h3 className="text-sm font-bold text-yellow-400 mb-2 border-b border-slate-700 pb-1">Batting ({currentInning.teamName})</h3>
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="text-slate-500 text-left">
                                        <th className="pb-1">Batter</th>
                                        <th className="text-right pb-1">R</th>
                                        <th className="text-right pb-1">B</th>
                                        <th className="text-right pb-1">4s</th>
                                        <th className="text-right pb-1">6s</th>
                                        <th className="text-right pb-1">SR</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentInning.batting.map(b => (
                                        <tr key={b.playerId} className={`border-b border-slate-700/50 ${b.isOut ? 'text-slate-400' : 'text-white'}`}>
                                            <td className="py-1.5 font-medium">
                                                <div className="flex items-center gap-1.5">
                                                    <CountryFlag nationality={getPlayerNationality(b.playerId, gameData)} className="w-[14px] h-[9px]" />
                                                    <span>{b.playerName}{b.playerId === currentBatters.strikerId ? '*' : ''}</span>
                                                </div>
                                                {b.dismissalText && <div className="text-[9px] text-slate-500 font-normal pl-5">{b.dismissalText}</div>}
                                            </td>
                                            <td className="text-right font-bold tabular-nums">{b.runs}</td>
                                            <td className="text-right tabular-nums">{b.balls}</td>
                                            <td className="text-right tabular-nums">{b.fours}</td>
                                            <td className="text-right tabular-nums">{b.sixes}</td>
                                            <td className="text-right tabular-nums">{b.balls > 0 ? Math.round((b.runs / b.balls) * 100) : 0}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="bg-slate-800 rounded-lg p-3">
                            <h3 className="text-sm font-bold text-blue-400 mb-2 border-b border-slate-700 pb-1">Bowling</h3>
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="text-slate-500 text-left">
                                        <th className="pb-1">Bowler</th>
                                        <th className="text-right pb-1">O</th>
                                        <th className="text-right pb-1">M</th>
                                        <th className="text-right pb-1">R</th>
                                        <th className="text-right pb-1">W</th>
                                        <th className="text-right pb-1">Econ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentInning.bowling.filter(b => parseFloat(b.overs) > 0 || b.playerId === currentBowlerId).map(b => (
                                        <tr key={b.playerId} className="border-b border-slate-700/50 text-white">
                                            <td className="py-1.5 font-medium">
                                                <div className="flex items-center gap-1.5">
                                                    <CountryFlag nationality={getPlayerNationality(b.playerId, gameData)} className="w-[14px] h-[9px]" />
                                                    <span>{b.playerName} {b.playerId === currentBowlerId ? '●' : ''}</span>
                                                </div>
                                            </td>
                                            <td className="text-right tabular-nums">{b.overs}</td>
                                            <td className="text-right tabular-nums">{b.maidens}</td>
                                            <td className="text-right tabular-nums">{b.runsConceded}</td>
                                            <td className="text-right font-bold text-yellow-400 tabular-nums">{b.wickets}</td>
                                            <td className="text-right tabular-nums">{b.ballsBowled > 0 ? ((b.runsConceded / b.ballsBowled) * 6).toFixed(1) : '0.0'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'commentary' && (
                    <div className="space-y-2" ref={commentaryRef}>
                        {commentary.map((line, i) => (
                            <div
                                key={i}
                                className={`border p-2.5 rounded-lg text-xs font-mono ${
                                    line.includes('DERBY DUEL') || line.includes('KEY CLASH')
                                        ? 'bg-gradient-to-r from-rose-950/90 to-amber-950/80 border-amber-400/50 text-amber-200 font-bold'
                                        : 'bg-slate-900/90 border-white/10 text-slate-200'
                                }`}
                            >
                                {line}
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'analysis' && predictions && (
                    <div className="space-y-4">
                        <div className="bg-slate-800 rounded-lg p-4">
                            <h3 className="text-sm font-bold text-white mb-3">Win Probability</h3>
                            <div className="h-4 bg-slate-700 rounded-full overflow-hidden relative">
                                <div className="h-full bg-teal-500 transition-all duration-700" style={{ width: `${battingTeam.id === gameData.userTeamId ? predictions.winProb : 100 - predictions.winProb}%` }} />
                            </div>
                            <div className="flex justify-between text-xs mt-1 font-bold tabular-nums">
                                <span className="text-teal-400">{gameData.userTeamId === battingTeam.id ? battingTeam.name : bowlingTeam.name} {battingTeam.id === gameData.userTeamId ? predictions.winProb : 100 - predictions.winProb}%</span>
                                <span className="text-slate-400">{gameData.userTeamId !== battingTeam.id ? battingTeam.name : bowlingTeam.name} {battingTeam.id !== gameData.userTeamId ? predictions.winProb : 100 - predictions.winProb}%</span>
                            </div>
                        </div>

                        <div className="bg-slate-800 rounded-lg p-4">
                            <h3 className="text-sm font-bold text-white mb-3">Projected Score</h3>
                            <div className="grid grid-cols-2 gap-3 text-center tabular-nums">
                                <div className="bg-slate-700/50 p-2 rounded">
                                    <div className="text-[10px] text-slate-400 uppercase">Current Rate</div>
                                    <div className="text-xl font-bold text-white">{predictions.projCurrent}</div>
                                </div>
                                <div className="bg-slate-700/50 p-2 rounded">
                                    <div className="text-[10px] text-slate-400 uppercase">At 8 RPO</div>
                                    <div className="text-xl font-bold text-white">{predictions.proj8}</div>
                                </div>
                                <div className="bg-slate-700/50 p-2 rounded">
                                    <div className="text-[10px] text-slate-400 uppercase">At 10 RPO</div>
                                    <div className="text-xl font-bold text-white">{predictions.proj10}</div>
                                </div>
                                <div className="bg-slate-700/50 p-2 rounded border border-yellow-600/30">
                                    <div className="text-[10px] text-yellow-400 uppercase">Safe Score</div>
                                    <div className="text-xl font-bold text-yellow-400">
                                        {gameData.currentFormat === Format.T10 ? 125 : gameData.currentFormat.includes('T20') ? 175 : 285}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-800 rounded-lg p-4">
                            <h3 className="text-sm font-bold text-white mb-2">Player Prediction</h3>
                            <div className="flex justify-between items-center tabular-nums">
                                <span className="text-sm text-slate-300">{strikerPerf?.playerName} to score</span>
                                <span className="text-xl font-bold text-teal-400">{predictions.playerProj}</span>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'gameplan' && (
                    <GameplanView
                        state={state}
                        gameData={gameData}
                        onToggleExploit={toggleExploitWeakness}
                        onSetBattingStrategy={setBattingStrategy}
                        onSetBowlingStrategy={setBowlingStrategy}
                        onSelectNextBowler={selectNextBowler}
                        isUserBatting={isUserBatting}
                        isUserBowling={isUserBowling}
                    />
                )}
            </div>
        </div>
    );

    // Live Scoreboard Derived Figures
    const sponsorship = gameData.sponsorships?.[gameData.currentFormat];
    const liveBallsRemaining = Math.max(0, maxMatchBalls - ballsBowledTotal);
    const liveCRR = ballsBowledTotal > 0 ? ((currentInning.score / ballsBowledTotal) * 6).toFixed(2) : '0.00';
    const liveRunsNeeded = target !== null ? Math.max(0, target - currentInning.score + 1) : 0;
    const liveRRR = target !== null && liveBallsRemaining > 0 ? ((liveRunsNeeded / liveBallsRemaining) * 6).toFixed(2) : target !== null ? '99.00' : '0.00';
    const currentOversCompleted = parseInt((currentInning.overs || '0').split('.')[0], 10) || 0;
    const ppEndOver = gameData.currentFormat === Format.T10 ? 2 : gameData.currentFormat === Format.ODI ? 10 : 6;
    const isPowerplay = currentOversCompleted < ppEndOver;

    const strikerHand = deriveBattingHand2D(strikerPlayer);
    const nonStrikerHand = deriveBattingHand2D(nonStrikerPlayer);
    const bowlerProf = derivePlayerBowlingProfile(bowlerPlayer);
    const bowlStyleCode = getBowlingStyleShortCode(bowlerPlayer);
    const pitchProf = getSafePitchProfile(pitch2D);
    const activeBowlerSynergy = getBowlerPitchSynergy(bowlerPlayer, pitch2D, pitchTelemetry);
    const matchup = getHandednessMatchup({
        batter: strikerPlayer,
        bowler: bowlerPlayer,
        pitch: pitch2D,
        weatherCondition: weather2D,
        bowlingSide,
        pitchTelemetry,
    });

    const overLimit = getOverLimitForFormat(gameData.currentFormat);
    const eligibleChangeBowlers = currentInning.bowling.filter(
        b => b.playerId !== currentBowlerId && (b.ballsBowled < overLimit * 6 || currentInning.bowling.every(x => x.playerId === currentBowlerId || x.ballsBowled >= overLimit * 6))
    );

    return (
        <div className="fixed inset-0 z-40 w-full h-[100dvh] max-h-[100dvh] flex flex-col bg-[#061a14] text-white font-sans overflow-hidden select-none">
            {/* Hawk-Eye DRS Overlay */}
            {state.activeDrsModal && (
                <DRSOverlay
                    event={state.activeDrsModal}
                    onClose={() => resolveDrsReview(state.activeDrsModal!)}
                />
            )}
            {renderCelebration()}
            {showMatchCentre && renderMatchCentre()}

            {/* Openers / Batter / Bowler Selection Modals */}
            {waitingFor === 'openers' && renderSelectionModal(
                'Select Opening Pair',
                currentInning.batting.filter(p => !p.isOut && p.playerId !== selectedOpener1),
                () => {
                    selectOpeners(selectedOpener1, selectedOpener2);
                    setSelectedOpener1('');
                    setSelectedOpener2('');
                },
                selectedOpener2,
                setSelectedOpener2,
                <div>
                    <label className="text-sm text-emerald-100/80 block mb-1">Striker</label>
                    <select className="w-full p-2.5 bg-slate-950 text-white rounded-lg border border-emerald-700/60 font-bold text-sm" value={selectedOpener1} onChange={e => setSelectedOpener1(e.target.value)}>
                        <option value="">Select Player</option>
                        {currentInning.batting.filter(p => !p.isOut).map(p => <option key={p.playerId} value={p.playerId}>{p.playerName}</option>)}
                    </select>
                </div>
            )}
            {waitingFor === 'batter' && renderSelectionModal(
                'Select Next Batter',
                currentInning.batting.filter(p => !p.isOut && p.playerId !== currentBatters.nonStrikerId && p.playerId !== currentBatters.strikerId),
                () => {
                    selectNextBatter(selectedBatter);
                    setSelectedBatter('');
                },
                selectedBatter,
                setSelectedBatter
            )}
            {waitingFor === 'bowler' && renderSelectionModal(
                'Select Next Bowler',
                eligibleChangeBowlers,
                () => {
                    selectNextBowler(selectedBowler);
                    setSelectedBowler('');
                },
                selectedBowler,
                setSelectedBowler
            )}

            {/* TOP BROADCAST HEADER BAR */}
            <header className="bg-[#04140f] border-b border-emerald-900/70 px-2 sm:px-3 py-1.5 flex items-center justify-between gap-1.5 shrink-0 z-20">
                <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-broadcast text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-amber-300 shrink-0">
                        {gameData.currentFormat}
                    </span>
                    <span className="text-emerald-700 hidden sm:inline">·</span>
                    <span className="font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-wide text-white truncate hidden sm:inline">
                        {match.teamA} vs {match.teamB}
                    </span>
                </div>

                <div className="flex items-center gap-1 shrink-0 overflow-x-auto no-scrollbar justify-end">
                    {/* Quick 2D Broadcast vs 3D Striker Toggle */}
                    <div
                        className="flex items-center rounded-lg bg-[#0d2d24] border border-teal-500/40 p-0.5 shrink-0"
                        role="group"
                        aria-label="Gameplay Engine Switch"
                    >
                        {(['2D_BROADCAST', '3D_STRIKER'] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                onClick={() => {
                                    if (mode === stadiumEngineMode) return;
                                    broadcastAudio.playCrispClick();
                                    if (pendingOutcomeRef.current) {
                                        const pending = pendingOutcomeRef.current;
                                        pendingOutcomeRef.current = null;
                                        setIsBallAnimating(false);
                                        pending.apply();
                                    }
                                    setStadiumEngineMode(mode);
                                }}
                                className={`min-h-[26px] sm:min-h-[28px] px-2 rounded-md text-[10px] font-black uppercase tracking-wider cursor-pointer whitespace-nowrap transition ${
                                    stadiumEngineMode === mode
                                        ? 'bg-teal-400 text-slate-950 shadow'
                                        : 'text-emerald-200 hover:text-white'
                                }`}
                            >
                                {mode === '2D_BROADCAST' ? '2D Broadcast' : '3D Striker'}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowMatchCentre(true)}
                        className="min-h-[30px] sm:min-h-[32px] px-2 sm:px-2.5 rounded-lg bg-gradient-to-r from-amber-300 to-yellow-400 hover:from-amber-200 hover:to-yellow-300 text-slate-950 font-broadcast text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1 shadow cursor-pointer whitespace-nowrap"
                    >
                        <Icons.ChartPie className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                        <span>Match Centre</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => toggleAutoReelEnabled()}
                        className={`min-h-[30px] sm:min-h-[32px] px-2 rounded-lg text-[10px] font-black uppercase tracking-wider border flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            autoReelEnabled
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                                : 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                        }`}
                        title="Toggle auto highlights reel popup (live bowling always stays ON)"
                    >
                        {autoReelEnabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span className="hidden sm:inline">Auto-Reel:</span> {autoReelEnabled ? 'ON' : 'OFF'}
                    </button>

                    <button
                        type="button"
                        onClick={() => handleChangeCamera(CAMERA_ORDER[(CAMERA_ORDER.indexOf(cameraAngle) + 1) % CAMERA_ORDER.length])}
                        className="min-h-[30px] sm:min-h-[32px] px-2 rounded-lg bg-[#0d2d24] hover:bg-[#144235] border border-emerald-800/70 text-amber-300 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        title={`Cycle Camera (${cameraAngle}) · Key C`}
                        aria-label={`Cycle camera angle (${cameraAngle})`}
                    >
                        <Camera className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{cameraAngle.replace('_', ' ')}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setBroadcastHudCompact(v => !v)}
                        className={`min-h-[30px] sm:min-h-[32px] px-2 rounded-lg border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            broadcastHudCompact
                                ? 'bg-amber-400 text-slate-950 border-amber-200'
                                : 'bg-[#0d2d24] hover:bg-[#144235] border-emerald-800/70 text-emerald-100'
                        }`}
                        title={broadcastHudCompact ? 'Show full Broadcast HUD' : 'Toggle clean Broadcast view'}
                        aria-label="Toggle Broadcast view"
                    >
                        <Tv className="w-3.5 h-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowMomentFiltersModal(true)}
                        className="min-h-[30px] sm:min-h-[32px] px-2 rounded-lg bg-[#0d2d24] hover:bg-[#144235] border border-emerald-800/70 text-emerald-100 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        title="Configure Moments Filters"
                    >
                        <SlidersHorizontal className="w-3 h-3 text-teal-300" />
                        <span className="hidden md:inline">Filters</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setSfxMuted(m => !m)}
                        className="min-h-[30px] min-w-[30px] sm:min-h-[32px] sm:min-w-[32px] px-1.5 rounded-lg bg-[#0d2d24] hover:bg-[#144235] border border-emerald-800/70 text-emerald-100 flex items-center justify-center cursor-pointer"
                        title={sfxMuted ? 'Unmute Broadcast SFX' : 'Mute Broadcast SFX'}
                    >
                        {sfxMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-300" />}
                    </button>

                    <button
                        type="button"
                        onClick={toggleMatchFullscreen}
                        className="min-h-[30px] min-w-[30px] sm:min-h-[32px] sm:min-w-[32px] px-1.5 rounded-lg bg-[#0d2d24] hover:bg-[#144235] border border-emerald-800/70 text-emerald-100 flex items-center justify-center cursor-pointer"
                        title={isMatchFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                    >
                        {isMatchFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-amber-300" /> : <Maximize2 className="w-3.5 h-3.5 text-emerald-200" />}
                    </button>

                    <button
                        type="button"
                        onClick={handleExit}
                        className="min-h-[30px] sm:min-h-[32px] px-2 sm:px-2.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 font-broadcast text-[10px] sm:text-[11px] font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                    >
                        {state.status === 'completed' ? 'Exit' : 'Save'}
                    </button>
                </div>
            </header>

            {/* RAIN INTERRUPTED BANNER */}
            {state.reducedOvers && (
                <div className="bg-sky-950/90 border-b border-sky-500/50 text-sky-200 px-3 py-1 text-center text-[11px] font-bold flex items-center justify-center gap-2 shrink-0 z-10">
                    <span>☔</span>
                    <span>Rain Interrupted Match: Reduced to <strong className="text-yellow-300">{state.reducedOvers} Overs</strong> per side (DLS Method)</span>
                </div>
            )}

            {/* MAIN BROADCAST SPLIT STAGE: 2D STADIUM CANVAS + RIGHT TACTICAL PANEL */}
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden bg-[#0b331d]">
                {/* LEFT/CENTER: 2D STADIUM CANVAS + LOWER-THIRD BROADCAST SCOREBUG */}
                <div className="shrink-0 lg:flex-1 min-w-0 lg:min-h-0 flex flex-col">
                    <div
                        ref={stageContainerRef}
                        className="relative h-[42dvh] min-h-[250px] sm:h-[48dvh] lg:h-auto lg:flex-1 lg:min-h-0 flex items-center justify-center overflow-hidden bg-[#0d3b21]"
                        onTouchStart={(e) => {
                            if (e.touches.length === 2) {
                                const dx = e.touches[0].clientX - e.touches[1].clientX;
                                const dy = e.touches[0].clientY - e.touches[1].clientY;
                                pinchDistRef.current = Math.hypot(dx, dy);
                            }
                        }}
                        onTouchMove={(e) => {
                            if (e.touches.length === 2 && pinchDistRef.current !== null && simRef.current) {
                                const dx = e.touches[0].clientX - e.touches[1].clientX;
                                const dy = e.touches[0].clientY - e.touches[1].clientY;
                                const dist = Math.hypot(dx, dy);
                                const ratio = dist / Math.max(10, pinchDistRef.current);
                                pinchDistRef.current = dist;
                                applyManualZoom(simRef.current.camZoom * ratio);
                            }
                        }}
                        onTouchEnd={() => {
                            pinchDistRef.current = null;
                        }}
                    >
                        {stadiumEngineMode === '3D_STRIKER' ? (
                            <LiveMatch3DStriker
                                battingTeamName={battingTeam.name}
                                bowlingTeamName={bowlingTeam.name}
                                battingKit={resolvedStadiumKits.battingKit}
                                fieldingKit={resolvedStadiumKits.fieldingKit}
                                strikerName={strikerPerf?.playerName || 'Striker'}
                                strikerNumber={strikerPlayer?.id ? Number(strikerPlayer.id.replace(/\D/g, '').slice(-2)) || 7 : 7}
                                nonStrikerName={nonStrikerPerf?.playerName || 'Non-Striker'}
                                nonStrikerNumber={nonStrikerPlayer?.id ? Number(nonStrikerPlayer.id.replace(/\D/g, '').slice(-2)) || 24 : 24}
                                bowlerName={bowlerPerf?.playerName || 'Bowler'}
                                bowlerNumber={bowlerPlayer?.id ? Number(bowlerPlayer.id.replace(/\D/g, '').slice(-2)) || 18 : 18}
                                battingHand={strikerHand}
                                strikerStance={derivePlayerStance(strikerPlayer)}
                                bowlerArm={bowlerProf.arm}
                                bowlerCategory={bowlerProf.category}
                                lightPhase={lightPhase}
                                weatherCondition={weather2D}
                                ground={matchGround}
                                tournamentSponsor={sponsorship?.sponsorName}
                                tournamentName={sponsorship?.tournamentName}
                                matchStatusText={`${battingTeam.name} ${currentInning.score}/${currentInning.wickets} (${currentInning.overs})`}
                                outcomeTrigger={striker3DTrigger}
                                onShotTimingLocked={handleShotTimingLocked}
                                onAnimationComplete={() => {
                                    if (!pendingOutcomeRef.current) {
                                        setIsBallAnimating(false);
                                        return;
                                    }
                                    const pending = pendingOutcomeRef.current;
                                    pendingOutcomeRef.current = null;
                                    setIsBallAnimating(false);
                                    pending.apply();
                                }}
                            />
                        ) : (
                            <>
                                {!assetsReady && (
                                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0d3b21]/90 text-emerald-200 text-xs font-bold uppercase tracking-widest">
                                        Loading Broadcast Stadium...
                                    </div>
                                )}

                                <canvas
                                    ref={canvasRef}
                                    className="w-full h-full block"
                                />

                                {/* BOTTOM-RIGHT ZOOM IN / AUTO / ZOOM OUT PILL */}
                                <div className="absolute right-2 bottom-2 z-10 flex items-center gap-0.5 rounded-lg bg-[#04140f]/85 backdrop-blur-sm border border-teal-400/45 p-0.5 shadow-md">
                                    <button
                                        type="button"
                                        onClick={() => simRef.current && applyManualZoom(simRef.current.camZoom - 0.18)}
                                        aria-label="Zoom Out"
                                        title="Zoom Out (-)"
                                        className="min-w-[34px] min-h-[34px] rounded-md bg-[#0d2d24]/90 hover:bg-[#144235] text-white font-black text-sm flex items-center justify-center border border-emerald-700/50 cursor-pointer"
                                    >
                                        -
                                    </button>
                                    <button
                                        type="button"
                                        onClick={resetAutoZoom}
                                        title="Reset / Auto Zoom (0)"
                                        className={`min-h-[34px] px-2.5 rounded-md text-[10px] font-black tracking-tight border whitespace-nowrap cursor-pointer tabular-nums ${
                                            zoomUi.mode === 'AUTO'
                                                ? 'bg-amber-400 text-slate-950 border-amber-200'
                                                : 'bg-[#0d2d24]/90 text-teal-200 border-teal-500/40'
                                        }`}
                                    >
                                        {`${zoomUi.zoom.toFixed(2)}x • ${zoomUi.mode}`}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => simRef.current && applyManualZoom(simRef.current.camZoom + 0.18)}
                                        aria-label="Zoom In"
                                        title="Zoom In (+)"
                                        className="min-w-[34px] min-h-[34px] rounded-md bg-[#0d2d24]/90 hover:bg-[#144235] text-white font-black text-sm flex items-center justify-center border border-emerald-700/50 cursor-pointer"
                                    >
                                        +
                                    </button>
                                </div>
                            </>
                        )}

                        {/* BOTTOM-LEFT DRS OPPORTUNITY FLOATING PROMPT */}
                        {state.pendingDrsOpportunity && (
                            <div className="absolute left-2 bottom-2 z-20 max-w-xs bg-[#04140f]/95 border-2 border-cyan-400 rounded-xl p-2.5 shadow-2xl flex items-center gap-2.5">
                                <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
                                <div className="min-w-0">
                                    <div className="text-[10px] font-black text-cyan-300 uppercase tabular-nums">
                                        DRS Review ({drsCountdown}s)
                                    </div>
                                    <div className="text-[11px] font-bold text-white truncate">
                                        Umpire: {state.pendingDrsOpportunity.onFieldDecision}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => requestDrsReview()}
                                        className="px-2 py-1 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-[10px] uppercase rounded-md cursor-pointer"
                                    >
                                        Review
                                    </button>
                                    <button
                                        type="button"
                                        onClick={dismissDrsOpportunity}
                                        className="px-2 py-1 bg-slate-800 text-slate-300 font-bold text-[10px] rounded-md cursor-pointer"
                                    >
                                        No
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* SKIPPABLE BROADCAST WALK-OUT / ARRIVAL / BOWLER 1ST OVER CARD */}
                        {walkoutQueue.length > 0 && !isBallAnimating && (
                            <BroadcastWalkoutOverlay
                                cue={walkoutQueue[0]}
                                format={gameData.currentFormat}
                                gameData={gameData}
                                onDismiss={dismissWalkout}
                                onSkipAll={skipAllWalkouts}
                                hasMoreInQueue={walkoutQueue.length > 1}
                            />
                        )}
                    </div>

                    {/* LOWER-THIRD TV BROADCAST SCOREBUG */}
                    <div className="shrink-0 bg-[#04140f] border-t border-amber-400/50">
                        <BroadcastScorebug
                            battingTeamName={battingTeam.name}
                            battingTeamId={battingTeam.id}
                            bowlingTeamName={bowlingTeam.name}
                            bowlingTeamId={bowlingTeam.id}
                            score={currentInning.score}
                            wickets={currentInning.wickets}
                            overs={currentInning.overs}
                            target={target !== null ? target + 1 : null}
                            crr={liveCRR}
                            rrr={liveRRR}
                            striker={strikerPerf}
                            nonStriker={nonStrikerPerf}
                            bowler={bowlerPerf}
                            currentInning={currentInning}
                            recentBalls={recentBalls}
                            isPowerplay={isPowerplay}
                            gameData={gameData}
                            compact
                        />

                        {/* Compact Telemetry & Last Delivery Strip */}
                        <div className="px-2.5 py-1 bg-black/40 border-t border-emerald-900/50 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <span
                                    title={matchup.label}
                                    className={`px-1.5 py-0.5 rounded border font-black ${
                                        matchup.tone === 'bowler'
                                            ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                                            : matchup.tone === 'batter'
                                                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                                : 'bg-slate-800/80 border-slate-600/60 text-slate-300'
                                    }`}
                                >
                                    {matchup.shortLabel}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-900/70 border border-emerald-600/50 font-bold text-emerald-200">
                                    {pitchProf.shortName} · Wear {pitchTelemetry.pitchWear}%
                                    {pitchTelemetry.dewFactor > 20 ? ` · Dew ${pitchTelemetry.dewFactor}%` : ''} · {lightPhase} · {WEATHER_PROFILES_2D[weather2D].shortName}
                                </span>
                                {lastOutcomeMeta && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 font-black text-amber-300 tabular-nums">
                                        {lastOutcomeMeta.deliverySpeedKmh} km/h · {lastOutcomeMeta.turnDeg > 0 ? `Turn ${lastOutcomeMeta.turnDeg.toFixed(1)}°` : lastOutcomeMeta.seamDeg > 0 ? `Seam ${lastOutcomeMeta.seamDeg.toFixed(1)}°` : lastOutcomeMeta.deliveryName} · {lastOutcomeMeta.bounceLabel} · {lastOutcomeMeta.shotName}
                                    </span>
                                )}
                            </div>
                            <div className="font-bold text-amber-300 tabular-nums shrink-0">
                                {target !== null
                                    ? `Target ${target + 1} · Need ${liveRunsNeeded} off ${liveBallsRemaining}b (RRR ${liveRRR})`
                                    : `CRR ${liveCRR} · ${liveBallsRemaining}b left · Extras ${currentInning.extras || 0}`}
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT/BOTTOM: TACTICAL SIDEBAR PANEL (Duplicate Scoreboard Removed) */}
                <aside className="w-full lg:w-[376px] xl:w-[400px] flex-1 min-h-0 lg:flex-none shrink-0 border-t lg:border-t-0 lg:border-l border-emerald-900/70 bg-[#071f18] flex flex-col gap-2 p-2.5 sm:p-3 overflow-y-auto lg:max-h-full">
                    {/* Live Star Duel & Situational Stats Card */}
                    {duelStats && (
                        <div className={`rounded-xl border p-2 flex flex-col gap-1.5 ${
                            duelStats.isDerby || duelStats.isStarShowdown
                                ? 'border-amber-400/50 bg-gradient-to-br from-[#23102b] via-[#132223] to-[#0a231c]'
                                : 'border-emerald-800/60 bg-[#0c2d23]'
                        }`}>
                            <button
                                type="button"
                                onClick={() => setShowDuelDetails(v => !v)}
                                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider">
                                        <span className={duelStats.isDerby ? 'text-rose-300' : duelStats.isStarShowdown ? 'text-amber-300' : 'text-teal-300'}>
                                            {duelStats.isDerby ? `🔥 ${duelStats.derbyTitle}` : duelStats.isStarShowdown ? '⚔️ Star Showdown' : 'Live Matchup'}
                                        </span>
                                        <span className={`px-1 py-0.5 rounded text-[8px] font-black ${
                                            duelStats.batterTempoTag === 'BLISTERING SR' || duelStats.batterTempoTag === 'HIGH SR'
                                                ? 'bg-emerald-500/25 text-emerald-300'
                                                : duelStats.batterTempoTag === 'LOW SR ANCHOR'
                                                    ? 'bg-amber-500/25 text-amber-300'
                                                    : 'bg-slate-700/70 text-slate-200'
                                        }`}>
                                            {duelStats.batterTempoTag}
                                        </span>
                                    </div>
                                    <div className="font-broadcast text-xs font-extrabold uppercase tracking-wide text-white truncate">
                                        {duelStats.bowlerName} <span className="text-amber-300">vs</span> {duelStats.batterName}
                                    </div>
                                </div>
                                <span className="text-[10px] font-black text-amber-300 shrink-0">
                                    {showDuelDetails ? 'Hide ▲' : 'Stats ▼'}
                                </span>
                            </button>

                            {showDuelDetails && (
                                <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-white/10 text-[10px] tabular-nums">
                                    <div className="bg-black/35 rounded-lg p-1.5">
                                        <div className="text-[8px] font-bold uppercase text-amber-300/90">Head-to-Head</div>
                                        {duelStats.h2h.balls > 0 ? (
                                            <>
                                                <div className="font-black text-white">{duelStats.h2h.runs} ({duelStats.h2h.balls})</div>
                                                <div className="text-[9px] text-slate-300">SR {duelStats.h2h.strikeRate} · {duelStats.h2h.dismissals}w</div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="font-bold text-slate-200">Fresh Duel</div>
                                                <div className="text-[9px] text-slate-400">OVR {duelStats.batterOvr} v {duelStats.bowlerOvr}</div>
                                            </>
                                        )}
                                    </div>

                                    <div className="bg-black/35 rounded-lg p-1.5">
                                        <div className="text-[8px] font-bold uppercase text-cyan-300/90">vs Opponent</div>
                                        <div className="font-black text-white">
                                            {duelStats.batterVsTeam.matches > 0
                                                ? `${duelStats.batterVsTeam.runs}r @ ${duelStats.batterVsTeam.average}`
                                                : '0 prev bat'}
                                        </div>
                                        <div className="text-[9px] text-slate-300">
                                            {duelStats.bowlerVsTeam.matches > 0
                                                ? `Bowl ${duelStats.bowlerVsTeam.wickets}w (${duelStats.bowlerVsTeam.economy})`
                                                : '0 prev bowl'}
                                        </div>
                                    </div>

                                    <div className="bg-black/35 rounded-lg p-1.5">
                                        <div className="text-[8px] font-bold uppercase text-emerald-300/90">
                                            {duelStats.batterSituational.activeMode === 'CHASING' ? 'Chasing' : 'Setting'}
                                        </div>
                                        <div className="font-black text-white">
                                            SR {duelStats.batterSituational.activeSR || duelStats.batterSituational.chasingSR || '—'}
                                        </div>
                                        <div className="text-[9px] text-slate-300">
                                            {duelStats.batterSituational.chasingBalls > 0 || duelStats.batterSituational.settingBalls > 0
                                                ? `Ch ${duelStats.batterSituational.chasingSR} / St ${duelStats.batterSituational.settingSR}`
                                                : `Avg ${duelStats.batterSituational.activeAvg || '—'}`}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Live Pitch Telemetry Accordion (hidden in Clean Broadcast View) */}
                    {!broadcastHudCompact && (
                    <div className="rounded-xl border border-emerald-800/60 bg-[#0c2d23] p-2 flex flex-col gap-1.5">
                        <button
                            type="button"
                            onClick={() => setShowPitchReport(v => !v)}
                            className="w-full flex items-center justify-between gap-1.5 text-left cursor-pointer"
                        >
                            <div className="flex flex-wrap items-center gap-1 min-w-0">
                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border ${pitchProf.badgeClass}`}>{pitchProf.shortName}</span>
                                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/40 tabular-nums">Wear {pitchTelemetry.pitchWear}%</span>
                                <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-black/25 text-orange-300 tabular-nums">Bnc {pitchTelemetry.paceBounce}</span>
                                <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-black/25 text-emerald-300 tabular-nums">Seam {pitchTelemetry.seamSwing}</span>
                                <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-black/25 text-purple-300 tabular-nums">Spin {pitchTelemetry.spinTurn}</span>
                            </div>
                            <span className="text-[10px] font-black text-teal-400 shrink-0">
                                {showPitchReport ? 'Hide ▲' : 'Pitch ▼'}
                            </span>
                        </button>

                        {showPitchReport && (
                            <div className="pt-1.5 border-t border-emerald-900/50 flex flex-col gap-2">
                                <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
                                    <PitchMeterBar label="Pace / Bounce" value={pitchTelemetry.paceBounce} barClass="bg-gradient-to-r from-orange-500 to-amber-400" />
                                    <PitchMeterBar label="Seam / Swing" value={pitchTelemetry.seamSwing} barClass="bg-gradient-to-r from-emerald-500 to-teal-300" />
                                    <PitchMeterBar label="Spin / Turn" value={pitchTelemetry.spinTurn} barClass="bg-gradient-to-r from-purple-500 to-fuchsia-400" />
                                    <PitchMeterBar label="Batting Ease" value={pitchTelemetry.battingEase} barClass="bg-gradient-to-r from-amber-400 to-yellow-300" />
                                    <PitchMeterBar label="Surface Wear" value={pitchTelemetry.pitchWear} barClass="bg-gradient-to-r from-amber-700 to-rose-500" valueText={`${pitchTelemetry.pitchWear}%`} />
                                    <PitchMeterBar label="Dew Factor" value={pitchTelemetry.dewFactor} barClass="bg-gradient-to-r from-sky-500 to-cyan-300" valueText={`${pitchTelemetry.dewFactor}%`} />
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-emerald-100/80">
                                    <span>
                                        Outfield:{' '}
                                        <strong className="text-amber-300">
                                            {pitchTelemetry.outfieldSpeed >= 1.06 ? 'Fast' : pitchTelemetry.outfieldSpeed <= 0.9 ? 'Slow / Heavy' : 'Medium'}
                                        </strong>
                                    </span>
                                    {lastOutcomeMeta?.pitchNote && (
                                        <span className="font-black text-teal-300">Last: {lastOutcomeMeta.pitchNote}</span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                    )}

                    {/* Compact Two-Icon Broadcast & Camera Bar + Unified Single Aggression System */}
                    <div className="rounded-xl border border-emerald-800/60 bg-[#0c2d23] p-2.5 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                                {isUserBatting ? 'Batting Tempo' : 'Bowling Tempo'}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setBroadcastHudCompact(v => !v)}
                                    title={broadcastHudCompact ? 'Full Broadcast HUD' : 'Clean Broadcast View'}
                                    aria-label="Broadcast View"
                                    className={`min-h-[30px] px-2 rounded-lg border text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                                        broadcastHudCompact
                                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                                            : 'bg-[#071f18] border-emerald-800/60 text-emerald-100 hover:text-white'
                                    }`}
                                >
                                    <Tv className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleChangeCamera(CAMERA_ORDER[(CAMERA_ORDER.indexOf(cameraAngle) + 1) % CAMERA_ORDER.length])}
                                    title={`Camera: ${cameraAngle} (C)`}
                                    aria-label="Cycle Camera Angle"
                                    className="min-h-[30px] px-2 rounded-lg border bg-[#071f18] border-emerald-800/60 text-amber-300 hover:text-amber-200 text-[10px] font-black flex items-center gap-1 cursor-pointer"
                                >
                                    <Camera className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">{cameraAngle === 'BROADCAST' ? 'TV' : cameraAngle === 'OVERHEAD' ? 'TOP' : cameraAngle === 'CREASE_CAM' ? 'CREASE' : 'SIDE'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Single Unified Aggression Control (Def / Bal / Att / Power) */}
                        <div className="grid grid-cols-4 gap-1">
                            {(
                                [
                                    { label: 'Def', val: 25 },
                                    { label: 'Bal', val: 55 },
                                    { label: 'Att', val: 78 },
                                    { label: 'Power', val: 95 },
                                ] as const
                            ).map(mode => {
                                const currentVal = isUserBatting ? battingAggression : bowlingIntensity;
                                const active = Math.abs(currentVal - mode.val) <= 10;
                                return (
                                    <button
                                        key={mode.label}
                                        type="button"
                                        onClick={() => {
                                            handleChangeAggression(mode.val);
                                            handleChangeIntensity(mode.val);
                                        }}
                                        className={`min-h-[34px] px-1 rounded-lg text-[11px] font-black uppercase tracking-wider border transition cursor-pointer ${
                                            active
                                                ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-sm'
                                                : 'bg-[#071f18] border-emerald-800/60 text-emerald-100/80 hover:text-white'
                                        }`}
                                    >
                                        {mode.label}
                                    </button>
                                );
                            })}
                        </div>
                        {state.dlsState && (
                            <div className="text-[10px] font-mono text-cyan-200/90 bg-cyan-950/50 border border-cyan-500/30 rounded-lg px-2 py-1">
                                DLS: {state.dlsState.note}
                                {state.target !== null && ` · Par ${calculateDlsLiveParScore({
                                    formatOvers: state.dlsState.formatOvers,
                                    firstInningsScore: state.innings[0]?.score || 0,
                                    firstInningsResourcePct: state.dlsState.firstInningResourcePct,
                                    secondInningsAllocatedOvers: state.dlsState.secondInningMaxOvers,
                                    currentOversBowled: ballsBowledTotal / 6,
                                    wicketsLost: currentInning.wickets,
                                })}`}
                            </div>
                        )}

                        {/* Bowling Delivery Selector & Field Presets when User Bowling */}
                        {!isUserBatting && (
                            <div className="flex flex-col gap-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="text-[10px] font-black uppercase text-sky-400">
                                        Delivery ({bowlerProf.arm})
                                    </span>
                                    <div className="flex items-center gap-1 flex-wrap">
                                        <button
                                            type="button"
                                            disabled={isBallAnimating}
                                            onClick={() => {
                                                broadcastAudio.playCrispClick();
                                                setAutoPickBowling(v => !v);
                                            }}
                                            className={`min-h-[26px] px-2 rounded-md text-[9px] font-black border transition cursor-pointer ${
                                                autoPickBowling
                                                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                                    : 'bg-[#071f18] border-emerald-800/60 text-emerald-100/80'
                                            }`}
                                        >
                                            Auto Pick: {autoPickBowling ? 'ON' : 'OFF'}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isBallAnimating}
                                            onClick={() => {
                                                broadcastAudio.playCrispClick();
                                                const picked = pickAiDelivery({
                                                    bowler: bowlerPlayer,
                                                    pitch: pitch2D,
                                                    weatherCondition: weather2D,
                                                    ballsBowled: ballsBowledTotal,
                                                    maxBalls: maxMatchBalls,
                                                });
                                                const side = getDefaultBowlingSide(bowlerPlayer, strikerPlayer);
                                                setSelectedDeliveryId(picked.id);
                                                setBowlingSide(side);
                                                if (simRef.current) simRef.current.targetDelivery = picked;
                                            }}
                                            className="min-h-[26px] px-2 rounded-md text-[9px] font-black border bg-sky-500/20 text-sky-200 border-sky-400/60 hover:bg-sky-500/35 cursor-pointer"
                                        >
                                            Pick Now
                                        </button>
                                        {(['OVER', 'AROUND'] as BowlingSide[]).map(side => (
                                            <button
                                                key={side}
                                                type="button"
                                                disabled={isBallAnimating}
                                                onClick={() => {
                                                    broadcastAudio.playCrispClick();
                                                    setBowlingSide(side);
                                                }}
                                                className={`min-h-[26px] px-2 rounded-md text-[9px] font-black border transition cursor-pointer ${
                                                    bowlingSide === side
                                                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                                                        : 'bg-[#071f18] border-emerald-800/60 text-emerald-100/80'
                                                }`}
                                            >
                                                {side === 'OVER' ? 'Over' : 'Around'}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                    {BOWLING_DELIVERIES.map(del => {
                                        const active = selectedDeliveryId === del.id;
                                        return (
                                            <button
                                                key={del.id}
                                                type="button"
                                                disabled={isBallAnimating}
                                                onClick={() => {
                                                    broadcastAudio.playCrispClick();
                                                    setAutoPickBowling(false);
                                                    setSelectedDeliveryId(del.id);
                                                    if (simRef.current) simRef.current.targetDelivery = del;
                                                }}
                                                className={`min-h-[28px] px-1 rounded-md text-[9px] font-black border transition truncate cursor-pointer ${
                                                    active
                                                        ? 'bg-sky-400 text-slate-950 border-sky-200'
                                                        : 'bg-[#071f18] border-emerald-800/60 text-emerald-100/80 hover:text-white'
                                                }`}
                                            >
                                                {del.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Field Placement Presets */}
                        <div className="grid grid-cols-3 gap-1">
                            {(['ATTACKING', 'BALANCED', 'BOUNDARY'] as FieldPresetId2D[]).map(fp => (
                                <button
                                    key={fp}
                                    type="button"
                                    disabled={isBallAnimating}
                                    onClick={() => {
                                        broadcastAudio.playCrispClick();
                                        setFieldPreset(fp);
                                        if (simRef.current) setFieldFormationTargets(simRef.current, fp);
                                    }}
                                    className={`min-h-[32px] px-1.5 rounded-lg text-[10px] font-black border transition cursor-pointer ${
                                        fieldPreset === fp
                                            ? 'bg-teal-600 text-white border-teal-400'
                                            : 'bg-[#071f18] border-emerald-800/60 text-emerald-100/80'
                                    }`}
                                >
                                    {FIELD_PRESETS_2D[fp].shortName}
                                </button>
                            ))}
                        </div>

                        {/* Active Bowler + Change Bowler */}
                        <div className="flex items-center justify-between gap-2 text-xs pt-1 border-t border-emerald-900/60">
                            <div className="truncate flex items-center gap-1 flex-wrap min-w-0">
                                <CountryFlag nationality={bowlerPerf ? getPlayerNationality(bowlerPerf.playerId, gameData) : 'Pakistan'} className="w-[14px] h-[9px]" />
                                <span className="font-black text-rose-400 truncate">{getShortPlayerName(bowlerPerf?.playerName || 'Bowler')}</span>
                                <span
                                    className={`text-[9px] font-black px-1 py-0.5 rounded border ${
                                        bowlerProf.category === 'Spin'
                                            ? 'bg-purple-500/20 text-purple-300 border-purple-400/50'
                                            : bowlerProf.category === 'Fast'
                                                ? 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                                                : 'bg-orange-500/20 text-orange-300 border-orange-400/50'
                                    }`}
                                >
                                    {bowlStyleCode}
                                </span>
                                <span className="font-mono text-[11px] tabular-nums">
                                    {bowlerPerf ? `${bowlerPerf.overs}-${bowlerPerf.maidens}-${bowlerPerf.runsConceded}-${bowlerPerf.wickets}` : '0.0-0-0-0'}
                                </span>
                                {activeBowlerSynergy.tag !== 'NEUTRAL' && (
                                    <span
                                        title={activeBowlerSynergy.reason}
                                        className={`text-[8px] font-black px-1.5 py-0.5 rounded border ${
                                            activeBowlerSynergy.tag === 'SUITS'
                                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
                                                : 'bg-amber-500/20 text-amber-300 border-amber-400/60'
                                        }`}
                                    >
                                        {activeBowlerSynergy.label}
                                    </span>
                                )}
                            </div>
                            {!isUserBatting && (
                                <button
                                    type="button"
                                    onClick={() => setShowBowlerMenu(v => !v)}
                                    className="min-h-[30px] px-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-400/50 text-[10px] font-black shrink-0 cursor-pointer"
                                >
                                    Change Bowler
                                </button>
                            )}
                        </div>

                        {showBowlerMenu && !isUserBatting && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-40 overflow-y-auto pt-1">
                                {eligibleChangeBowlers.map(bw => {
                                    const pl = getPlayerById(bw.playerId, gameData.allPlayers);
                                    const code = getBowlingStyleShortCode(pl);
                                    const syn = getBowlerPitchSynergy(pl, pitch2D, pitchTelemetry);
                                    const prof = derivePlayerBowlingProfile(pl);
                                    return (
                                        <button
                                            key={bw.playerId}
                                            type="button"
                                            title={syn.reason}
                                            onClick={() => {
                                                broadcastAudio.playCrispClick();
                                                selectNextBowler(bw.playerId);
                                                setShowBowlerMenu(false);
                                            }}
                                            className={`min-h-[42px] px-2 py-1 rounded-lg border text-left text-[10px] font-bold flex flex-col gap-0.5 cursor-pointer ${
                                                bw.playerId === currentBowlerId
                                                    ? 'border-amber-400 bg-amber-500/20'
                                                    : 'bg-[#071f18] border-emerald-800/60 hover:border-teal-400/60'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-1">
                                                <span className="font-black truncate">{getShortPlayerName(bw.playerName)}</span>
                                                <span
                                                    className={`text-[8px] font-black px-1 py-0.5 rounded border shrink-0 ${
                                                        prof.category === 'Spin'
                                                            ? 'bg-purple-500/20 text-purple-300 border-purple-400/50'
                                                            : prof.category === 'Fast'
                                                                ? 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                                                                : 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                                                    }`}
                                                >
                                                    {code}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between gap-1 text-[9px] text-emerald-100/70 tabular-nums">
                                                <span>BWL {pl.secondarySkill} · {bw.overs} ov</span>
                                                {syn.tag !== 'NEUTRAL' && (
                                                    <span className={`font-black px-1 rounded ${syn.tag === 'SUITS' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                                                        {syn.label}
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* MATCH CONTROLS: PLAY BALL / PAUSE / SIM OVER / SIM INNINGS / SIM MATCH */}
                    {state.status === 'completed' ? (
                        <button
                            type="button"
                            onClick={handleExit}
                            className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg cursor-pointer"
                        >
                            Match Complete · View Summary
                        </button>
                    ) : (
                        <div className="grid grid-cols-2 gap-1.5">
                            <button
                                type="button"
                                disabled={isBallAnimating || isPaused || Boolean(waitingFor)}
                                onClick={handlePlayBall}
                                className="col-span-2 min-h-[46px] rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-50 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 border border-amber-200 shadow cursor-pointer"
                            >
                                <Play size={16} />
                                {isBallAnimating ? 'DELIVERING...' : 'Play Ball'}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    broadcastAudio.playCrispClick();
                                    setIsPaused(p => !p);
                                }}
                                className="min-h-[38px] rounded-xl border border-emerald-800/60 bg-[#0c2d23] hover:bg-[#134234] text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                            >
                                <Pause size={14} />
                                {isPaused ? 'Resume' : 'Pause'}
                            </button>

                            <button
                                type="button"
                                disabled={isBallAnimating}
                                onClick={handleSimOver}
                                className="min-h-[38px] rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                            >
                                <span>⏭</span> Sim Over
                            </button>

                            <button
                                type="button"
                                disabled={isBallAnimating}
                                onClick={handleSimInnings}
                                className="min-h-[36px] rounded-xl border border-emerald-800/60 bg-[#0c2d23] hover:bg-[#134234] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                                <span>⏩</span> Sim Innings
                            </button>

                            <button
                                type="button"
                                disabled={isBallAnimating}
                                onClick={handleSimMatch}
                                className="min-h-[36px] rounded-xl border border-emerald-800/60 bg-[#0c2d23] hover:bg-[#134234] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                                <Zap size={14} className="text-amber-400" /> Sim Match
                            </button>
                        </div>
                    )}

                    {/* LIVE COMMENTARY FEED */}
                    <div className="rounded-xl border border-emerald-800/60 bg-[#0c2d23] p-2 flex flex-col gap-1 max-h-36 overflow-y-auto">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-wider text-teal-400">Commentary</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTab('commentary');
                                    setShowMatchCentre(true);
                                }}
                                className="text-[10px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-0.5 cursor-pointer"
                            >
                                Full <ChevronRight className="w-3 h-3" />
                            </button>
                        </div>
                        {commentary.slice(0, 12).map((line, i) => {
                            const isDuel = line.includes('DERBY DUEL') || line.includes('KEY CLASH');
                            return (
                                <div
                                    key={i}
                                    className={`text-xs leading-relaxed ${
                                        isDuel
                                            ? 'bg-gradient-to-r from-rose-950/90 to-amber-950/75 border border-amber-400/40 rounded px-2 py-1 text-amber-200 font-bold'
                                            : i === 0
                                                ? 'font-bold text-white'
                                                : 'text-emerald-100/70'
                                    }`}
                                >
                                    {line}
                                </div>
                            );
                        })}
                    </div>
                </aside>
            </div>

            {/* MOMENTS FILTER MODAL */}
            {showMomentFiltersModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in">
                    <div className="bg-slate-900 border border-teal-500/40 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl flex flex-col space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div>
                                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                                    <SlidersHorizontal className="w-5 h-5 text-teal-400" />
                                    <span>Moments &amp; Stats Filter Options</span>
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Select which match moments to highlight in the Highlights Reel.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowMomentFiltersModal(false)}
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
                            >
                                <Icons.X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Presets:</span>
                            <button
                                type="button"
                                onClick={() => setMomentFilters({ wickets: true, sixes: true, fours: true, milestones: true, matchWinning: true, chances: true, appeals: true, reviews: true })}
                                className="px-2.5 py-1 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/40 text-xs font-bold cursor-pointer"
                            >
                                Select All (8/8)
                            </button>
                            <button
                                type="button"
                                onClick={() => setMomentFilters({ wickets: true, sixes: false, fours: false, milestones: true, matchWinning: true, chances: true, appeals: true, reviews: true })}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold cursor-pointer"
                            >
                                Drama &amp; Chances Only
                            </button>
                            <button
                                type="button"
                                onClick={() => setMomentFilters({ wickets: true, sixes: true, fours: false, milestones: true, matchWinning: true, chances: false, appeals: false, reviews: false })}
                                className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/40 text-xs font-bold cursor-pointer"
                            >
                                Wickets &amp; Milestones
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {[
                                { key: 'wickets', label: 'Wickets', desc: 'Bowled, Caught, LBW, Run Outs & Stumped', color: 'border-rose-500/40 text-rose-300 bg-rose-950/20' },
                                { key: 'sixes', label: 'Sixes (6s)', desc: 'Maximums & Towering Hits into the stands', color: 'border-amber-500/40 text-amber-300 bg-amber-950/20' },
                                { key: 'fours', label: 'Fours (4s)', desc: 'Boundary Drives, Cuts & Ground Strokes', color: 'border-cyan-500/40 text-cyan-300 bg-cyan-950/20' },
                                { key: 'milestones', label: '50s & 100s', desc: 'Half-centuries, Hundreds & 5-wicket hauls', color: 'border-purple-500/40 text-purple-300 bg-purple-950/20' },
                                { key: 'matchWinning', label: 'Match Winning', desc: 'Winning runs & post-match trophy hoist', color: 'border-emerald-500/40 text-emerald-300 bg-emerald-950/20' },
                                { key: 'chances', label: 'Chances', desc: 'Dropped Catches, Missed Run-outs & Edges', color: 'border-orange-500/40 text-orange-300 bg-orange-950/20' },
                                { key: 'appeals', label: 'Appeals', desc: 'Turned-down shouts, LBW & caught behind shouts', color: 'border-sky-500/40 text-sky-300 bg-sky-950/20' },
                                { key: 'reviews', label: 'DRS Reviews', desc: 'UltraEdge, Hawk-Eye ball tracking & Decisions', color: 'border-teal-500/40 text-teal-300 bg-teal-950/20' },
                            ].map(item => {
                                const isChecked = momentFilters[item.key as keyof MomentFilterPreferences];
                                return (
                                    <div
                                        key={item.key}
                                        onClick={() => setMomentFilters(prev => ({ ...prev, [item.key]: !prev[item.key as keyof MomentFilterPreferences] }))}
                                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                                            isChecked ? `${item.color} ring-1 ring-teal-400/40 font-bold shadow-md` : 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-60'
                                        }`}
                                    >
                                        <div className="min-w-0 pr-2">
                                            <span className="font-bold text-xs text-white block">{item.label}</span>
                                            <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{item.desc}</p>
                                        </div>
                                        <div className="shrink-0">
                                            {isChecked ? <CheckSquare className="w-5 h-5 text-teal-400" /> : <Square className="w-5 h-5 text-slate-600" />}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                            <div>
                                <span className="text-xs font-black text-white block">Auto-Show Theatre On Key Moments</span>
                                <span className="text-[11px] text-slate-400">Open full Highlights Theatre automatically on wickets or milestones</span>
                            </div>
                            <select
                                value={autoReplayMode}
                                onChange={e => setAutoReplayMode(e.target.value as any)}
                                className="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer"
                            >
                                <option value="off">Off (Manual Reel button)</option>
                                <option value="filtered_moments">Auto-Show for Selected Moments</option>
                                <option value="wickets">Auto-Show Wickets Only</option>
                                <option value="boundaries_wickets">Auto-Show 4s, 6s &amp; Wickets</option>
                            </select>
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                            <button
                                type="button"
                                onClick={() => setShowMomentFiltersModal(false)}
                                className="px-5 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg cursor-pointer"
                            >
                                Apply &amp; Return
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default LiveMatchScreen;
