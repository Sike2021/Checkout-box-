import React, { useMemo, useRef, useState } from 'react';
import {
    Cloud,
    CloudRain,
    Droplets,
    Flame,
    Play,
    SlidersHorizontal,
    Sparkles,
    Sun,
    X,
    AlertTriangle,
    ArrowLeftRight,
    ArrowUp,
    ArrowDown,
    Check,
    ExternalLink,
} from 'lucide-react';
import { GameData, Ground, Match, Player, PlayerRole, Team } from '../../types';
import { INITIAL_SPONSORSHIPS, PITCH_TYPES, TOURNAMENT_LOGOS } from '../../data';
import { playSFX } from '../../utils/core/coreServices';
import { getTeamVisuals, getPlayerNationality } from '../../utils/match/matchHelpers';
import { BroadcastTeamShield, CountryFlag } from './BroadcastGraphics';
import {
    buildConditionedXI,
    describeConditionStrategy,
    getMaxForeignPlayersForFormat,
    getTeamLineupPresets,
    updateLineupPresetXI,
} from '../../utils/career/lineupManager';
import { getRoleColor } from '../../utils';

interface MatchDayModalProps {
    match: Match;
    gameData: GameData;
    userTeam: Team;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    onStartMatch: () => void;
    onOpenLineups: () => void;
    onClose: () => void;
    showFeedback: (message: string, type?: 'success' | 'error') => void;
}

const WEATHER_OPTIONS: Array<{
    value: NonNullable<Ground['weather']>;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    hint: string;
}> = [
    { value: 'Sunny', label: 'Sunny', icon: Sun, hint: 'True carry & batting bounce' },
    { value: 'Overcast', label: 'Overcast', icon: Cloud, hint: 'Extra swing & seam movement' },
    { value: 'Rainy', label: 'Rainy', icon: CloudRain, hint: 'DLS overs risk & damp pitch' },
    { value: 'Humid', label: 'Humid', icon: Droplets, hint: 'Early drift & reverse swing' },
    { value: 'Dry', label: 'Dry', icon: Flame, hint: 'Extra spin grip & turn' },
];

const OUTFIELD_OPTIONS: Array<NonNullable<Ground['outfieldSpeed']>> = ['Slow', 'Medium', 'Fast', 'Lightning'];

export const MatchDayModal: React.FC<MatchDayModalProps> = ({
    match,
    gameData,
    userTeam,
    setGameData,
    onStartMatch,
    onOpenLineups,
    onClose,
    showFeedback,
}) => {
    const [showConditionXI, setShowConditionXI] = useState(false);
    const [selectedStarterId, setSelectedStarterId] = useState<string | null>(null);

    const format = gameData.currentFormat;
    const sponsorship = gameData.sponsorships?.[format] || INITIAL_SPONSORSHIPS[format];
    const teamAVis = getTeamVisuals(match.teamA, gameData);
    const teamBVis = getTeamVisuals(match.teamB, gameData);

    const teamAData = useMemo(() => {
        const nameLower = match.teamA.trim().toLowerCase();
        const foundData = gameData.allTeamsData.find(
            t =>
                (match.teamAId && t.id === match.teamAId) ||
                t.name.trim().toLowerCase() === nameLower
        );
        if (foundData) return foundData;
        const foundTeam = gameData.teams.find(
            t =>
                (match.teamAId && t.id === match.teamAId) ||
                t.name.trim().toLowerCase() === nameLower
        );
        return foundTeam
            ? gameData.allTeamsData.find(td => td.id === foundTeam.id || td.name.trim().toLowerCase() === foundTeam.name.trim().toLowerCase())
            : undefined;
    }, [gameData.allTeamsData, gameData.teams, match.teamA, match.teamAId]);

    const userTeamData = useMemo(() => {
        const nameLower = userTeam.name.trim().toLowerCase();
        return gameData.allTeamsData.find(t => t.id === userTeam.id || t.name.trim().toLowerCase() === nameLower);
    }, [gameData.allTeamsData, userTeam.id, userTeam.name]);

    const ground = useMemo(() => {
        return (
            gameData.grounds.find(g => g.code === teamAData?.homeGround) ||
            gameData.grounds.find(g => g.code === userTeamData?.homeGround) ||
            gameData.grounds[0]
        );
    }, [gameData.grounds, teamAData?.homeGround, userTeamData?.homeGround]);

    const isHomeGame = useMemo(() => {
        const isTeamAUser = match.teamA.trim().toLowerCase() === userTeam.name.trim().toLowerCase();
        const isUserGround = Boolean(userTeamData?.homeGround && ground?.code === userTeamData.homeGround);
        return isTeamAUser || isUserGround;
    }, [match.teamA, userTeam.name, userTeamData?.homeGround, ground?.code]);

    const activeWeather: NonNullable<Ground['weather']> = ground?.weather || 'Sunny';
    const activePitch: string = ground?.pitch || 'Balanced Sporting Pitch';
    const activeOutfield: NonNullable<Ground['outfieldSpeed']> = ground?.outfieldSpeed || 'Medium';

    const updateGroundField = <K extends keyof Ground>(field: K, value: Ground[K]) => {
        if (!ground) return;
        playSFX('click');
        setGameData(prev => {
            if (!prev) return null;
            return {
                ...prev,
                grounds: prev.grounds.map(g => (g.code === ground.code ? { ...g, [field]: value } : g)),
            };
        });
    };

    const hydratedSquad = useMemo(() => {
        return userTeam.squad.map(sp => gameData.allPlayers.find(ap => ap.id === sp.id) || sp);
    }, [userTeam.squad, gameData.allPlayers]);

    const currentXIIds = useMemo(() => {
        const saved = gameData.playingXIs?.[userTeam.id]?.[format];
        if (saved && saved.length === 11) return saved;
        return buildConditionedXI(hydratedSquad, format, {
            weather: activeWeather,
            pitch: activePitch,
            outfieldSpeed: activeOutfield,
        });
    }, [gameData.playingXIs, userTeam.id, format, hydratedSquad, activeWeather, activePitch, activeOutfield]);

    const baselineXIIdsRef = useRef<string[] | null>(null);
    if (!baselineXIIdsRef.current) {
        baselineXIIdsRef.current = [...currentXIIds];
    }
    const baselineSet = useMemo(() => new Set(baselineXIIdsRef.current || []), [currentXIIds]);

    const playingXIPlayers = useMemo(() => {
        return currentXIIds
            .map(id => hydratedSquad.find(p => p.id === id))
            .filter(Boolean) as Player[];
    }, [currentXIIds, hydratedSquad]);

    const benchPlayers = useMemo(() => {
        const xiSet = new Set(playingXIPlayers.map(p => p.id));
        return hydratedSquad.filter(p => !xiSet.has(p.id));
    }, [hydratedSquad, playingXIPlayers]);

    const injuredInXI = useMemo(() => playingXIPlayers.filter(p => Boolean(p.injury)), [playingXIPlayers]);
    const foreignCount = useMemo(() => playingXIPlayers.filter(p => p.isForeign).length, [playingXIPlayers]);
    const maxForeignAllowed = getMaxForeignPlayersForFormat(format);

    const persistNewXI = (nextXIIds: string[], note?: string) => {
        setGameData(prev => {
            if (!prev) return null;
            const presets = getTeamLineupPresets(prev, userTeam.id, format, hydratedSquad);
            const activeKey = presets.active || 'LU1';
            const withPreset = updateLineupPresetXI(prev, userTeam.id, format, activeKey, nextXIIds);
            return {
                ...withPreset,
                playingXIs: {
                    ...withPreset.playingXIs,
                    [userTeam.id]: {
                        ...(withPreset.playingXIs[userTeam.id] || {}),
                        [format]: nextXIIds,
                    },
                },
            };
        });
        if (note) {
            showFeedback(note, 'success');
        }
    };

    const handleConditionAutoPick = () => {
        const prevIds = [...currentXIIds];
        const conditionedIds = buildConditionedXI(hydratedSquad, format, {
            weather: activeWeather,
            pitch: activePitch,
            outfieldSpeed: activeOutfield,
        });
        if (conditionedIds.length !== 11) return;

        playSFX('success');
        const prevSet = new Set(prevIds);
        const swappedInCount = conditionedIds.filter(id => !prevSet.has(id)).length;
        const orderChangedCount = conditionedIds.filter((id, idx) => prevIds[idx] !== id).length;

        let message = `XI conditioned for ${activeWeather} & ${activePitch}`;
        if (swappedInCount > 0) {
            message = `Conditioned XI: ${swappedInCount} player${swappedInCount > 1 ? 's' : ''} rotated & batting order set`;
        } else if (orderChangedCount > 0) {
            message = `Conditioned XI: Batting order adjusted for ${activeWeather} & ${activePitch}`;
        } else if (benchPlayers.length === 0) {
            message = `All 11 fit squad players already optimal for ${activeWeather} conditions`;
        }

        persistNewXI(conditionedIds, message);
        setSelectedStarterId(null);
    };

    const handleMoveStarter = (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= currentXIIds.length) return;
        playSFX('click');
        const nextIds = [...currentXIIds];
        const [moved] = nextIds.splice(index, 1);
        nextIds.splice(targetIndex, 0, moved);
        persistNewXI(nextIds);
    };

    const handleSwapWithBench = (benchPlayer: Player) => {
        if (!selectedStarterId) return;
        const starterIndex = playingXIPlayers.findIndex(p => p.id === selectedStarterId);
        if (starterIndex === -1) return;
        const starter = playingXIPlayers[starterIndex];

        if (benchPlayer.injury) {
            playSFX('error');
            showFeedback(`${benchPlayer.name} is currently injured.`, 'error');
            return;
        }

        const nextForeignCount = foreignCount - (starter.isForeign ? 1 : 0) + (benchPlayer.isForeign ? 1 : 0);
        if (nextForeignCount > maxForeignAllowed) {
            playSFX('error');
            showFeedback(`Foreign limit is ${maxForeignAllowed} in ${format}.`, 'error');
            return;
        }

        const currentEmergingCount = playingXIPlayers.filter(p => p.isEmerging).length;
        const nextEmergingCount = currentEmergingCount - (starter.isEmerging ? 1 : 0) + (benchPlayer.isEmerging ? 1 : 0);
        if (nextEmergingCount > 1) {
            playSFX('error');
            showFeedback(`Only 1 Emerging player is allowed in the Playing XI.`, 'error');
            return;
        }

        playSFX('click');
        const nextIds = playingXIPlayers.map(p => p.id);
        nextIds[starterIndex] = benchPlayer.id;
        persistNewXI(nextIds, `Swapped ${benchPlayer.name} in for ${starter.name}`);
        setSelectedStarterId(null);
    };

    const conditionSummary = useMemo(() => {
        const wLower = activeWeather.toLowerCase();
        const pLower = activePitch.toLowerCase();
        const parts: string[] = [];
        if (wLower === 'overcast') parts.push('Pace bowlers gain +14% swing & seam assistance');
        else if (wLower === 'humid') parts.push('Moisture boosts early swing & seam drift');
        else if (wLower === 'dry') parts.push('Spinners gain +14% extra grip and turn');
        else if (wLower === 'rainy') parts.push('Rain threatens reduced overs (DLS) & damp seam');
        else parts.push('Clear skies offer true bounce & fluent strokeplay');

        if (pLower.includes('green')) parts.push('green track rewards seamers');
        else if (pLower.includes('dusty') || pLower.includes('cracked')) parts.push('surface breaks up for spin');
        else if (pLower.includes('batting') || pLower.includes('50m')) parts.push('high-scoring batting strip');

        if (activeOutfield === 'Lightning' || activeOutfield === 'Fast') {
            parts.push(`${activeOutfield.toLowerCase()} outfield speeds boundaries`);
        } else if (activeOutfield === 'Slow') {
            parts.push('slow outfield puts premium on running twos');
        }
        return parts.join(' · ');
    }, [activeWeather, activePitch, activeOutfield]);

    const strategyNote = useMemo(
        () =>
            describeConditionStrategy({
                weather: activeWeather,
                pitch: activePitch,
                outfieldSpeed: activeOutfield,
            }),
        [activeWeather, activePitch, activeOutfield]
    );

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Match Day Broadcast"
            className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4 overflow-y-auto"
        >
            <div className="w-full max-w-2xl bg-white dark:bg-[#12072b] border border-slate-200 dark:border-white/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94dvh] animate-scale-up text-slate-900 dark:text-slate-100">
                {/* 1. DIAGONAL SPLIT MATCH DAY GRAPHIC */}
                <div className="relative w-full h-48 sm:h-60 shrink-0 overflow-hidden bg-[#0a041a] select-none">
                    <div
                        className="absolute inset-0"
                        style={{
                            clipPath: 'polygon(0 0, 100% 0, 100% 27%, 0 73%)',
                            background: `linear-gradient(135deg, ${teamAVis.primaryColor} 0%, ${teamAVis.secondaryColor} 95%)`,
                        }}
                    >
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_35%,rgba(255,255,255,0.22),transparent_60%)]" />
                        <div
                            className="absolute -right-8 -top-6 w-48 h-48 opacity-15 pointer-events-none rotate-12"
                            dangerouslySetInnerHTML={{ __html: teamAVis.logoSvg }}
                        />
                        <span className="absolute left-3 bottom-10 font-broadcast text-5xl sm:text-6xl font-extrabold uppercase tracking-tight text-white/10 pointer-events-none">
                            {teamAVis.name}
                        </span>
                    </div>

                    <div
                        className="absolute inset-0"
                        style={{
                            clipPath: 'polygon(0 73%, 100% 27%, 100% 100%, 0 100%)',
                            background: `linear-gradient(135deg, ${teamBVis.secondaryColor} 0%, ${teamBVis.primaryColor} 95%)`,
                        }}
                    >
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_65%,rgba(255,255,255,0.18),transparent_60%)]" />
                        <div
                            className="absolute -left-6 -bottom-8 w-44 h-44 opacity-10 pointer-events-none -rotate-12"
                            dangerouslySetInnerHTML={{ __html: teamBVis.logoSvg }}
                        />
                        <span className="absolute right-3 top-6 font-broadcast text-5xl sm:text-6xl font-extrabold uppercase tracking-tight text-white/10 pointer-events-none">
                            {teamBVis.name}
                        </span>
                    </div>

                    <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full pointer-events-none z-10"
                        aria-hidden="true"
                    >
                        <line x1="0" y1="73" x2="100" y2="27" stroke="#ffffff" strokeWidth="1.15" />
                        <line x1="0" y1="73" x2="100" y2="27" stroke="rgba(255,255,255,0.35)" strokeWidth="2.6" />
                    </svg>

                    {/* Top Bar */}
                    <div className="relative z-20 flex items-start justify-between px-3 pt-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close Match Day pop-up"
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-black/45 hover:bg-black/70 text-white border border-white/25 backdrop-blur-sm transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-3 py-1 rounded-lg border border-white/15">
                            <div
                                className="w-6 h-6 shrink-0 text-white"
                                dangerouslySetInnerHTML={{ __html: sponsorship.tournamentLogo || TOURNAMENT_LOGOS[0].svg }}
                            />
                            <div className="text-left leading-none">
                                <div className="font-broadcast text-[10px] font-bold uppercase tracking-widest text-white/85">
                                    {sponsorship.sponsorName}
                                </div>
                                <div className="font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white">
                                    {sponsorship.tournamentName}
                                </div>
                            </div>
                        </div>

                        <div className="bg-black/35 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/20 font-broadcast text-xs font-extrabold italic tracking-wide text-emerald-300">
                            {sponsorship.tvChannel || 'LIVE TV'}
                        </div>
                    </div>

                    {/* Angled Frosted Glass Team Shields + Center VS */}
                    <div className="relative z-20 flex items-center justify-between px-5 sm:px-10 pt-2 sm:pt-3">
                        <div className="flex flex-col items-center">
                            <div
                                className="relative p-2 sm:p-3 rounded-xl border border-white/40 bg-white/12 backdrop-blur-md shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
                                style={{ transform: 'perspective(500px) rotateY(10deg)' }}
                            >
                                <BroadcastTeamShield teamNameOrId={match.teamA} gameData={gameData} size="lg" />
                            </div>
                            <span className="mt-1.5 font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                                {teamAVis.name}
                            </span>
                        </div>

                        <div className="flex flex-col items-center justify-center leading-[0.82] font-broadcast font-extrabold text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)] select-none -mt-3">
                            <span className="text-3xl sm:text-4xl -translate-x-2">V</span>
                            <span className="text-3xl sm:text-4xl translate-x-2">S</span>
                        </div>

                        <div className="flex flex-col items-center">
                            <div
                                className="relative p-2 sm:p-3 rounded-xl border border-white/40 bg-white/12 backdrop-blur-md shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
                                style={{ transform: 'perspective(500px) rotateY(-10deg)' }}
                            >
                                <BroadcastTeamShield teamNameOrId={match.teamB} gameData={gameData} size="lg" />
                            </div>
                            <span className="mt-1.5 font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                                {teamBVis.name}
                            </span>
                        </div>
                    </div>

                    <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 py-2 flex items-center justify-center gap-2 text-center">
                        <span className="font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-white truncate">
                            {ground?.name || 'Neutral Venue'}
                        </span>
                        <span className="text-white/50 text-xs" aria-hidden="true">·</span>
                        <span className="font-broadcast text-xs font-bold uppercase tracking-wider text-amber-300 whitespace-nowrap">
                            Match {match.matchNumber} · {format}
                        </span>
                    </div>
                </div>

                {/* 2. SCROLLABLE PRE-MATCH CONDITIONS & PLAYING XI BODY */}
                <div className="p-3 sm:p-4 overflow-y-auto flex-1 space-y-3.5">
                    <section aria-label="Playing Conditions" className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-2">
                            <div>
                                <h2 className="font-broadcast text-base sm:text-lg font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                                    Match Day Playing Conditions
                                </h2>
                                <p className="text-xs text-slate-600 dark:text-purple-200/75">
                                    {isHomeGame
                                        ? `Home Fixture at ${ground?.name || 'Venue'} — select weather, pitch & outfield`
                                        : `Away Fixture at ${ground?.name || 'Venue'} — customize conditions or use host defaults`}
                                </p>
                            </div>
                            <span className="font-broadcast text-xs font-bold uppercase tracking-wider text-fuchsia-700 dark:text-amber-300">
                                {isHomeGame ? 'Home Venue' : 'Venue Editable'}
                            </span>
                        </div>

                        {/* Weather Selector */}
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                                <span className="font-bold uppercase tracking-wider text-slate-600 dark:text-purple-200/80">
                                    Weather Forecast
                                </span>
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                    {WEATHER_OPTIONS.find(w => w.value === activeWeather)?.hint}
                                </span>
                            </div>
                            <div className="grid grid-cols-5 gap-1.5">
                                {WEATHER_OPTIONS.map(opt => {
                                    const Icon = opt.icon;
                                    const isActive = activeWeather === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => updateGroundField('weather', opt.value)}
                                            aria-pressed={isActive}
                                            className={`min-h-[44px] px-1 py-2 rounded-xl border flex flex-col sm:flex-row items-center justify-center gap-1 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                                                isActive
                                                    ? 'bg-fuchsia-600 border-fuchsia-500 text-white shadow-sm'
                                                    : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-fuchsia-400'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            <span className="whitespace-nowrap">{opt.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Pitch & Outfield Controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                                <label
                                    htmlFor="matchday-pitch-select"
                                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-purple-200/80 mb-1"
                                >
                                    Pitch Surface
                                </label>
                                <select
                                    id="matchday-pitch-select"
                                    value={activePitch}
                                    onChange={e => updateGroundField('pitch', e.target.value)}
                                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                                >
                                    {PITCH_TYPES.map(pt => (
                                        <option key={pt} value={pt} className="bg-white dark:bg-[#1a0b38] text-slate-900 dark:text-white">
                                            {pt}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-purple-200/80 mb-1">
                                    Outfield Speed
                                </span>
                                <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-black/30 p-1 rounded-xl border border-slate-200 dark:border-white/10">
                                    {OUTFIELD_OPTIONS.map(speed => {
                                        const isActive = activeOutfield === speed;
                                        return (
                                            <button
                                                key={speed}
                                                type="button"
                                                onClick={() => updateGroundField('outfieldSpeed', speed)}
                                                aria-pressed={isActive}
                                                className={`min-h-[34px] rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                                                    isActive
                                                        ? 'bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                                                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                                }`}
                                            >
                                                {speed}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-purple-100/80 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2">
                            <strong className="text-slate-900 dark:text-amber-300">Condition Report:</strong> {conditionSummary}.
                        </p>
                    </section>

                    {injuredInXI.length > 0 && (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 text-xs"
                        >
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                            <div>
                                <span className="font-bold">Injured Player in Playing XI:</span>{' '}
                                {injuredInXI.map(p => p.name).join(', ')}. Open <strong>Condition Playing XI</strong> below to replace them before kickoff.
                            </div>
                        </div>
                    )}

                    {/* Inline Condition Playing XI Workbench */}
                    {showConditionXI && (
                        <section
                            aria-label="Condition Playing XI"
                            className="border border-fuchsia-300/60 dark:border-fuchsia-500/35 bg-slate-50/90 dark:bg-black/30 rounded-2xl p-3 space-y-2.5"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="font-broadcast text-base font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                                        {userTeam.name} · Playing XI ({format})
                                    </h3>
                                    <p className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                                        Foreign: {foreignCount}/{maxForeignAllowed} · {strategyNote}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleConditionAutoPick}
                                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                                    >
                                        <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        Apply Conditions XI
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            playSFX('click');
                                            onOpenLineups();
                                        }}
                                        className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white dark:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                    >
                                        <span>Lineups</span>
                                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* Active 11 with Swap + Batting Order controls */}
                                <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/70">
                                        Starting XI (Tap to swap · ↑↓ order)
                                    </p>
                                    {playingXIPlayers.map((p, idx) => {
                                        const isSelected = selectedStarterId === p.id;
                                        const isNewlyRotatedIn = !baselineSet.has(p.id);
                                        return (
                                            <div
                                                key={p.id}
                                                className={`w-full min-h-[40px] px-2 py-1 rounded-lg border flex items-center justify-between gap-1.5 transition-colors ${
                                                    isSelected
                                                        ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-500 text-slate-900 dark:text-white'
                                                        : p.injury
                                                        ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-400/60'
                                                        : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-fuchsia-400'
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        playSFX('click');
                                                        setSelectedStarterId(isSelected ? null : p.id);
                                                    }}
                                                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer py-1"
                                                >
                                                    <span className="font-mono-tab text-[11px] font-bold text-slate-500 dark:text-slate-400 w-4 shrink-0">
                                                        {idx + 1}
                                                    </span>
                                                    <CountryFlag nationality={getPlayerNationality(p.id, gameData)} size="xs" />
                                                    <span className="text-xs font-bold truncate">
                                                        {p.name}
                                                    </span>
                                                    {isNewlyRotatedIn && (
                                                        <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase shrink-0">
                                                            IN
                                                        </span>
                                                    )}
                                                    {p.injury && (
                                                        <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                                                            INJ
                                                        </span>
                                                    )}
                                                </button>
                                                <div className="flex items-center gap-1 shrink-0 text-[11px] tabular-nums">
                                                    <span className={`font-bold ${getRoleColor(p.role)}`}>{p.role}</span>
                                                    <span className="font-mono-tab text-slate-600 dark:text-slate-300 hidden sm:inline">
                                                        {p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER
                                                            ? `BWL ${p.secondarySkill}`
                                                            : p.role === PlayerRole.ALL_ROUNDER
                                                            ? `${p.battingSkill}/${p.secondarySkill}`
                                                            : `BAT ${p.battingSkill}`}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label={`Move ${p.name} up batting order`}
                                                        disabled={idx === 0}
                                                        onClick={() => handleMoveStarter(idx, -1)}
                                                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                                    >
                                                        <ArrowUp className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={`Move ${p.name} down batting order`}
                                                        disabled={idx === playingXIPlayers.length - 1}
                                                        onClick={() => handleMoveStarter(idx, 1)}
                                                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                                                    >
                                                        <ArrowDown className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Bench Reserves */}
                                <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/70">
                                        Bench Reserves ({benchPlayers.length})
                                    </p>
                                    {benchPlayers.length === 0 ? (
                                        <p className="text-xs text-slate-500 py-4 text-center">No bench players available.</p>
                                    ) : (
                                        benchPlayers.map(p => (
                                            <button
                                                key={p.id}
                                                type="button"
                                                disabled={!selectedStarterId}
                                                onClick={() => handleSwapWithBench(p)}
                                                className={`w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                                                    selectedStarterId
                                                        ? 'bg-white dark:bg-white/10 border-fuchsia-300 dark:border-fuchsia-500/40 hover:bg-fuchsia-50 dark:hover:bg-fuchsia-500/20 cursor-pointer'
                                                        : 'bg-slate-100/70 dark:bg-white/5 border-slate-200 dark:border-white/5 opacity-75 cursor-default'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <CountryFlag nationality={getPlayerNationality(p.id, gameData)} size="xs" />
                                                    <span className="text-xs font-semibold truncate">{p.name}</span>
                                                    {p.isForeign && (
                                                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-300 shrink-0">OS</span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0 text-[11px] tabular-nums">
                                                    <span className={`font-bold ${getRoleColor(p.role)}`}>{p.role}</span>
                                                    <span className="font-mono-tab text-slate-600 dark:text-slate-300">
                                                        {p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER
                                                            ? `BWL ${p.secondarySkill}`
                                                            : p.role === PlayerRole.ALL_ROUNDER
                                                            ? `${p.battingSkill}/${p.secondarySkill}`
                                                            : `BAT ${p.battingSkill}`}
                                                    </span>
                                                    {selectedStarterId && (
                                                        <ArrowLeftRight className="w-3.5 h-3.5 text-fuchsia-500" aria-hidden="true" />
                                                    )}
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        </section>
                    )}
                </div>

                {/* 3. BOTTOM ACTION BAR */}
                <div className="p-3 sm:p-4 bg-slate-50 dark:bg-[#0d051f] border-t border-slate-200 dark:border-white/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => {
                            playSFX('click');
                            const willOpen = !showConditionXI;
                            setShowConditionXI(willOpen);
                            if (willOpen) {
                                handleConditionAutoPick();
                            }
                        }}
                        aria-expanded={showConditionXI}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-broadcast font-extrabold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                            showConditionXI
                                ? 'bg-fuchsia-600 border-fuchsia-500 text-white shadow-sm'
                                : 'bg-white dark:bg-white/10 border-slate-300 dark:border-white/20 text-slate-900 dark:text-white hover:border-fuchsia-400'
                        }`}
                    >
                        {showConditionXI ? <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> : <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        <span>Condition Playing XI</span>
                    </button>

                    <div className="flex items-center gap-2 ml-auto">
                        <button
                            type="button"
                            onClick={() => {
                                playSFX('click');
                                onClose();
                            }}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-800 dark:text-slate-200 font-broadcast text-sm font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                playSFX('success');
                                onStartMatch();
                            }}
                            className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 hover:from-amber-200 hover:to-yellow-300 text-slate-950 font-broadcast text-sm sm:text-base font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow-lg transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                        >
                            <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                            <span>Start Match</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MatchDayModal;
