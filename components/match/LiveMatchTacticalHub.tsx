import React, { useState, useMemo } from 'react';
import { LiveMatchState, GameData, Player, Format } from '../../types';
import { 
    WAGON_ZONES_CONFIG, 
    WagonZoneKey, 
    calculateWagonWheelAnalytics, 
    getCareerWagonWheelDeliveries, 
    ensureInningDeliveriesAndOvers 
} from '../../utils/match/wagonWheelHelper';
import { Target, BarChart2, ListFilter, Users, Radio, Sparkles, ChevronDown, ChevronUp, Eye, Activity, Shield, Award } from 'lucide-react';
import { playSFX } from '../../utils/core/coreServices';

interface LiveMatchTacticalHubProps {
    state: LiveMatchState;
    gameData: GameData;
    allPlayers: Player[];
    isUserBatting: boolean;
    isUserBowling: boolean;
    initialTab?: TacticalTab;
}

type TacticalTab = 'wagon' | 'runrate' | 'overs' | 'scorecard' | 'commentary';
type WagonFilterType = 'all' | 'boundaries' | 'sixes' | 'fours' | 'singles' | 'wickets';
type WagonMode = 'match' | 'player' | 'career';

export const LiveMatchTacticalHub: React.FC<LiveMatchTacticalHubProps> = ({
    state,
    gameData,
    allPlayers,
    isUserBatting,
    isUserBowling,
    initialTab,
}) => {
    const [activeTab, setActiveTab] = useState<TacticalTab>(initialTab || 'wagon');
    const [selectedInningIndex, setSelectedInningIndex] = useState<number>(state.currentInningIndex);
    
    // Wagon Wheel state
    const [wagonMode, setWagonMode] = useState<WagonMode>('match');
    const [selectedPlayerId, setSelectedPlayerId] = useState<string>(state.currentBatters.strikerId);
    const [shotFilter, setShotFilter] = useState<WagonFilterType>('all');
    const [hoveredDeliveryId, setHoveredDeliveryId] = useState<string | null>(null);
    const [selectedSectorKey, setSelectedSectorKey] = useState<WagonZoneKey | null>(null);

    // Overs History state
    const [expandedOverNum, setExpandedOverNum] = useState<number | null>(null);

    // Inning data resolution
    const activeInning = state.innings[selectedInningIndex] || state.innings[0];
    const isSecondInning = state.currentInningIndex === 1;

    // Ensure deliveries and overs history are available
    const { deliveries: resolvedDeliveries, oversHistory: resolvedOvers } = useMemo(() => {
        return ensureInningDeliveriesAndOvers(activeInning, allPlayers);
    }, [activeInning, allPlayers]);

    // Active Batters & Bowler
    const striker = activeInning.batting.find(b => b.playerId === state.currentBatters.strikerId);
    const nonStriker = activeInning.batting.find(b => b.playerId === state.currentBatters.nonStrikerId);
    const bowler = activeInning.bowling.find(b => b.playerId === state.currentBowlerId);

    // Selected player object
    const selectedPlayerObj = useMemo(() => {
        return allPlayers.find(p => p.id === selectedPlayerId) || 
               allPlayers.find(p => p.id === state.currentBatters.strikerId) || 
               allPlayers[0];
    }, [allPlayers, selectedPlayerId, state.currentBatters.strikerId]);

    // Wagon Wheel deliveries resolution based on mode and filters
    const wagonDeliveries = useMemo(() => {
        let baseList = resolvedDeliveries;

        if (wagonMode === 'career' && selectedPlayerObj) {
            baseList = getCareerWagonWheelDeliveries(selectedPlayerObj, gameData.currentFormat);
        } else if (wagonMode === 'player') {
            baseList = resolvedDeliveries.filter(d => d.strikerId === selectedPlayerId);
        }

        // Apply shot filter
        return baseList.filter(d => {
            if (shotFilter === 'boundaries') return d.isBoundary;
            if (shotFilter === 'sixes') return d.runs === 6;
            if (shotFilter === 'fours') return d.runs === 4;
            if (shotFilter === 'singles') return d.runs === 1 || d.runs === 2 || d.runs === 3;
            if (shotFilter === 'wickets') return d.isWicket;
            return true; // 'all'
        });
    }, [resolvedDeliveries, wagonMode, selectedPlayerId, selectedPlayerObj, gameData.currentFormat, shotFilter]);

    // Analytics for current wagon wheel set
    const wagonAnalytics = useMemo(() => {
        return calculateWagonWheelAnalytics(wagonDeliveries);
    }, [wagonDeliveries]);

    // Maximum overs for run rate chart
    const maxMatchOvers = state.reducedOvers || (
        gameData.currentFormat === Format.T10 ? 10 :
        gameData.currentFormat.includes('T20') ? 20 : 50
    );

    // Worm chart comparison data (Innings 1 vs Innings 2)
    const wormData = useMemo(() => {
        const inn1 = ensureInningDeliveriesAndOvers(state.innings[0], allPlayers).oversHistory;
        const inn2 = state.innings[1] ? ensureInningDeliveriesAndOvers(state.innings[1], allPlayers).oversHistory : [];

        const points = [];
        const maxOversCount = Math.max(inn1.length, inn2.length, 1);

        for (let i = 1; i <= maxOversCount; i++) {
            const o1 = inn1.find(o => o.overNumber === i);
            const o2 = inn2.find(o => o.overNumber === i);
            points.push({
                over: i,
                inn1Score: o1 ? o1.scoreAtEnd : null,
                inn2Score: o2 ? o2.scoreAtEnd : null,
                inn1Wickets: o1 ? o1.wicketsAtEnd : null,
                inn2Wickets: o2 ? o2.wicketsAtEnd : null,
                inn1Runs: o1 ? o1.runs : 0,
                inn2Runs: o2 ? o2.runs : 0,
            });
        }
        return points;
    }, [state.innings, allPlayers]);

    // Hovered delivery detail
    const activeHoveredDelivery = useMemo(() => {
        if (!hoveredDeliveryId) return null;
        return wagonDeliveries.find(d => `${d.overFormatted}-${d.ballNumber}-${d.strikerId}` === hoveredDeliveryId) || null;
    }, [hoveredDeliveryId, wagonDeliveries]);

    return (
        <div className="flex-1 min-h-0 flex flex-col bg-slate-950 text-white select-none overflow-hidden">
            {/* Top Navigation Tabs & Innings Switcher */}
            <div className="bg-slate-900 border-b border-slate-800 px-2 py-1.5 flex items-center justify-between gap-1.5 flex-wrap flex-shrink-0">
                {/* Main Hub Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-0.5">
                    {[
                        { id: 'wagon', label: 'Wagon Wheel', icon: Target },
                        { id: 'runrate', label: 'Run Rate & Chart', icon: BarChart2 },
                        { id: 'overs', label: 'Overs History', icon: ListFilter },
                        { id: 'scorecard', label: 'HUD & Scorecard', icon: Users },
                        { id: 'commentary', label: 'Commentary', icon: Radio },
                    ].map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    playSFX('click');
                                    setActiveTab(tab.id as TacticalTab);
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                    isActive
                                        ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 shadow-md font-extrabold'
                                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Innings Selector if match has 2 innings */}
                {state.innings.length > 1 && (
                    <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px] font-bold">
                        <span className="text-slate-500 px-1 hidden sm:inline">INNINGS:</span>
                        <button
                            onClick={() => {
                                playSFX('click');
                                setSelectedInningIndex(0);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase transition-all cursor-pointer ${
                                selectedInningIndex === 0 ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            1st Inn ({state.innings[0].teamName.slice(0, 3)})
                        </button>
                        <button
                            onClick={() => {
                                playSFX('click');
                                setSelectedInningIndex(1);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase transition-all cursor-pointer ${
                                selectedInningIndex === 1 ? 'bg-teal-400 text-slate-950' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            2nd Inn ({state.innings[1].teamName.slice(0, 3)})
                        </button>
                    </div>
                )}
            </div>

            {/* TAB CONTENT CONTAINER */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-3">
                {/* ======================================================== */}
                {/* 1. WAGON WHEEL TAB */}
                {/* ======================================================== */}
                {activeTab === 'wagon' && (
                    <div className="space-y-3 max-w-4xl mx-auto">
                        {/* Wagon Wheel Controls Header */}
                        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-2 shadow-lg">
                            {/* Mode Toggle: Match Innings | Player | Career */}
                            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full sm:w-auto">
                                <button
                                    onClick={() => { playSFX('click'); setWagonMode('match'); }}
                                    className={`flex-1 sm:flex-none px-3 py-1 rounded-lg text-xs font-black uppercase transition-all cursor-pointer ${
                                        wagonMode === 'match' ? 'bg-teal-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                                    }`}
                                >
                                    Innings Shots
                                </button>
                                <button
                                    onClick={() => { playSFX('click'); setWagonMode('player'); }}
                                    className={`flex-1 sm:flex-none px-3 py-1 rounded-lg text-xs font-black uppercase transition-all cursor-pointer ${
                                        wagonMode === 'player' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                                    }`}
                                >
                                    Player Wagon
                                </button>
                                <button
                                    onClick={() => { playSFX('click'); setWagonMode('career'); }}
                                    className={`flex-1 sm:flex-none px-3 py-1 rounded-lg text-xs font-black uppercase transition-all cursor-pointer ${
                                        wagonMode === 'career' ? 'bg-purple-500 text-white shadow' : 'text-slate-400 hover:text-white'
                                    }`}
                                >
                                    Career Wagon
                                </button>
                            </div>

                            {/* Player Selector (visible when player or career mode) */}
                            {(wagonMode === 'player' || wagonMode === 'career') && (
                                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                                    <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Batter:</span>
                                    <select
                                        value={selectedPlayerId}
                                        onChange={(e) => {
                                            playSFX('click');
                                            setSelectedPlayerId(e.target.value);
                                        }}
                                        className="bg-slate-950 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl border border-slate-700 outline-none flex-1 sm:w-48"
                                    >
                                        <optgroup label="Current Batters">
                                            {striker && <option value={striker.playerId}>⭐ {striker.playerName} (Striker)</option>}
                                            {nonStriker && <option value={nonStriker.playerId}>{nonStriker.playerName} (Non-Striker)</option>}
                                        </optgroup>
                                        <optgroup label="Innings Lineup">
                                            {activeInning.batting
                                                .filter(b => b.playerId !== state.currentBatters.strikerId && b.playerId !== state.currentBatters.nonStrikerId)
                                                .map(b => (
                                                    <option key={b.playerId} value={b.playerId}>
                                                        {b.playerName} ({b.runs}r, {b.balls}b)
                                                    </option>
                                                ))}
                                        </optgroup>
                                    </select>
                                </div>
                            )}

                            {/* Shot Type Filters */}
                            <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide w-full sm:w-auto">
                                {[
                                    { id: 'all', label: 'All', count: wagonAnalytics.totalDeliveries },
                                    { id: 'boundaries', label: '4s & 6s', count: wagonAnalytics.foursCount + wagonAnalytics.sixesCount },
                                    { id: 'sixes', label: '6s', count: wagonAnalytics.sixesCount, color: 'text-purple-400' },
                                    { id: 'fours', label: '4s', count: wagonAnalytics.foursCount, color: 'text-emerald-400' },
                                    { id: 'singles', label: '1s & 2s', count: wagonAnalytics.scoringDeliveries - (wagonAnalytics.foursCount + wagonAnalytics.sixesCount) },
                                    { id: 'wickets', label: 'Out', count: wagonDeliveries.filter(d => d.isWicket).length, color: 'text-red-400' },
                                ].map(f => (
                                    <button
                                        key={f.id}
                                        onClick={() => { playSFX('click'); setShotFilter(f.id as WagonFilterType); }}
                                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                                            shotFilter === f.id
                                                ? 'bg-slate-700 text-white border border-slate-500'
                                                : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
                                        }`}
                                    >
                                        <span className={f.color}>{f.label}</span>
                                        <span className="ml-1 opacity-70 font-mono">({f.count})</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Interactive SVG Wagon Wheel Oval & Summary Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                            {/* SVG FIELD CANVAS (7 cols) */}
                            <div className="md:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-3 sm:p-4 shadow-2xl relative flex flex-col items-center justify-center">
                                {/* Off Side / Leg Side Header Banner */}
                                <div className="w-full flex justify-between items-center text-[10px] font-black uppercase tracking-wider px-4 mb-1">
                                    <span className="text-cyan-400 flex items-center gap-1">
                                        <span>🛡️ OFF-SIDE</span>
                                        <strong className="text-white bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-800 font-mono">{wagonAnalytics.offSidePct}%</strong>
                                    </span>
                                    <span className="text-slate-500 font-mono text-[9px]">PITCH CORRIDOR</span>
                                    <span className="text-emerald-400 flex items-center gap-1">
                                        <strong className="text-white bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800 font-mono">{wagonAnalytics.onSidePct}%</strong>
                                        <span>ON-SIDE (LEG) ⚔️</span>
                                    </span>
                                </div>

                                {/* SVG Canvas */}
                                <svg 
                                    viewBox="0 0 400 400" 
                                    className="w-full max-w-[340px] sm:max-w-[370px] aspect-square select-none overflow-visible"
                                >
                                    <defs>
                                        {/* Grass Texture Gradient */}
                                        <radialGradient id="turfGradient" cx="50%" cy="50%" r="50%">
                                            <stop offset="0%" stopColor="#14532d" />
                                            <stop offset="65%" stopColor="#0f3d21" />
                                            <stop offset="100%" stopColor="#052e16" />
                                        </radialGradient>
                                        <filter id="glowShot">
                                            <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
                                            <feMerge>
                                                <feMergeNode in="coloredBlur"/>
                                                <feMergeNode in="SourceGraphic"/>
                                            </feMerge>
                                        </filter>
                                    </defs>

                                    {/* Outer Outfield Turf */}
                                    <circle cx="200" cy="200" r="185" fill="url(#turfGradient)" stroke="#16a34a" strokeWidth="2.5" />

                                    {/* Boundary Rope (R = 175) */}
                                    <circle cx="200" cy="200" r="172" fill="none" stroke="#fef08a" strokeWidth="2" strokeDasharray="5 5" opacity="0.9" />

                                    {/* 30-Yard Infield Fielding Circle (R = 105) */}
                                    <circle cx="200" cy="200" r="105" fill="none" stroke="#86efac" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.5" />

                                    {/* Vertical Stumps Crease Line (Dividing Off and Leg) */}
                                    <line x1="200" y1="28" x2="200" y2="372" stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="4 4" />

                                    {/* Center Pitch */}
                                    <rect x="193" y="165" width="14" height="70" fill="#eab308" stroke="#ca8a04" strokeWidth="1" rx="2" />
                                    <line x1="193" y1="175" x2="207" y2="175" stroke="#ffffff" strokeWidth="1" />
                                    <line x1="193" y1="225" x2="207" y2="225" stroke="#ffffff" strokeWidth="1" />

                                    {/* 8 Radial Sector Lines & Labels */}
                                    {Object.values(WAGON_ZONES_CONFIG).map((z) => {
                                        const rad = (z.midAngle * Math.PI) / 180;
                                        const boundaryX = 200 + Math.cos(rad) * 170;
                                        const boundaryY = 200 + Math.sin(rad) * 170;
                                        const labelX = 200 + Math.cos(rad) * 188;
                                        const labelY = 200 + Math.sin(rad) * 188;

                                        const isSelected = selectedSectorKey === z.id;
                                        return (
                                            <g key={z.id}>
                                                {/* Sector boundary rays */}
                                                <line
                                                    x1="200"
                                                    y1="200"
                                                    x2={boundaryX}
                                                    y2={boundaryY}
                                                    stroke={isSelected ? z.colorCode : "rgba(255,255,255,0.12)"}
                                                    strokeWidth={isSelected ? 2 : 1}
                                                    strokeDasharray="2 3"
                                                />
                                                {/* Sector Name Badge */}
                                                <text
                                                    x={labelX}
                                                    y={labelY}
                                                    fill={isSelected ? '#38bdf8' : '#94a3b8'}
                                                    fontSize="7.5px"
                                                    fontWeight="bold"
                                                    textAnchor="middle"
                                                    dominantBaseline="central"
                                                    className="cursor-pointer hover:fill-teal-300"
                                                    onClick={() => {
                                                        playSFX('click');
                                                        setSelectedSectorKey(prev => prev === z.id ? null : z.id);
                                                    }}
                                                >
                                                    {z.shortName}
                                                </text>
                                            </g>
                                        );
                                    })}

                                    {/* SHOT TRAJECTORY VECTORS */}
                                    {wagonDeliveries.map((delivery, idx) => {
                                        const isLeftHanded = selectedPlayerObj?.battingHand === 'L';
                                        const angle = delivery.shotAngle;
                                        const rad = (angle * Math.PI) / 180;

                                        // Scaling distance: max 110m -> 170px radius
                                        const visualDist = Math.min(170, Math.max(15, (delivery.shotDistance / 110) * 170));
                                        const endX = 200 + Math.cos(rad) * visualDist;
                                        const endY = 200 + Math.sin(rad) * visualDist;

                                        const isHovered = hoveredDeliveryId === `${delivery.overFormatted}-${delivery.ballNumber}-${delivery.strikerId}`;
                                        const isSix = delivery.runs === 6;
                                        const isFour = delivery.runs === 4;
                                        const isWicket = delivery.isWicket;

                                        // Color mapping
                                        const strokeColor = isWicket ? '#ef4444' :
                                                            isSix ? '#c084fc' :
                                                            isFour ? '#34d399' :
                                                            delivery.runs >= 2 ? '#fbbf24' :
                                                            delivery.runs === 1 ? '#38bdf8' :
                                                            'rgba(148, 163, 184, 0.4)';

                                        const strokeW = isHovered ? 3.5 : isSix ? 2.5 : isFour ? 2 : 1.2;

                                        return (
                                            <g 
                                                key={idx}
                                                className="cursor-pointer group"
                                                onMouseEnter={() => setHoveredDeliveryId(`${delivery.overFormatted}-${delivery.ballNumber}-${delivery.strikerId}`)}
                                                onMouseLeave={() => setHoveredDeliveryId(null)}
                                                onClick={() => {
                                                    playSFX('click');
                                                    setHoveredDeliveryId(`${delivery.overFormatted}-${delivery.ballNumber}-${delivery.strikerId}`);
                                                }}
                                            >
                                                {/* Trajectory vector */}
                                                <line
                                                    x1="200"
                                                    y1="200"
                                                    x2={endX}
                                                    y2={endY}
                                                    stroke={strokeColor}
                                                    strokeWidth={strokeW}
                                                    strokeLinecap="round"
                                                    filter={isSix || isHovered ? "url(#glowShot)" : undefined}
                                                    opacity={isHovered ? 1 : 0.85}
                                                />

                                                {/* Landing Marker */}
                                                {isWicket ? (
                                                    <g transform={`translate(${endX}, ${endY})`}>
                                                        <line x1="-3" y1="-3" x2="3" y2="3" stroke="#ef4444" strokeWidth="2" />
                                                        <line x1="3" y1="-3" x2="-3" y2="3" stroke="#ef4444" strokeWidth="2" />
                                                    </g>
                                                ) : isSix ? (
                                                    <circle
                                                        cx={endX}
                                                        cy={endY}
                                                        r={isHovered ? 4.5 : 3}
                                                        fill="#a855f7"
                                                        stroke="#ffffff"
                                                        strokeWidth="1"
                                                    />
                                                ) : isFour ? (
                                                    <circle
                                                        cx={endX}
                                                        cy={endY}
                                                        r={isHovered ? 3.5 : 2.5}
                                                        fill="#10b981"
                                                        stroke="#ffffff"
                                                        strokeWidth="0.8"
                                                    />
                                                ) : (
                                                    <circle
                                                        cx={endX}
                                                        cy={endY}
                                                        r={isHovered ? 3 : 1.5}
                                                        fill={strokeColor}
                                                    />
                                                )}
                                            </g>
                                        );
                                    })}

                                    {/* Batting Crease Origin Center Dot */}
                                    <circle cx="200" cy="200" r="3.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1" />
                                </svg>

                                {/* Legend Key Bar */}
                                <div className="mt-2 flex items-center justify-center gap-3 text-[10px] font-bold flex-wrap">
                                    <span className="flex items-center gap-1 text-purple-300">
                                        <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block"></span> 6s (Max)
                                    </span>
                                    <span className="flex items-center gap-1 text-emerald-300">
                                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> 4s (Boundary)
                                    </span>
                                    <span className="flex items-center gap-1 text-amber-300">
                                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span> 2s &amp; 3s
                                    </span>
                                    <span className="flex items-center gap-1 text-cyan-300">
                                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block"></span> 1s (Singles)
                                    </span>
                                    <span className="flex items-center gap-1 text-red-400">
                                        <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span> W (Wicket)
                                    </span>
                                </div>
                            </div>

                            {/* ANALYTICS & SECTOR BREAKDOWN (5 cols) */}
                            <div className="md:col-span-5 space-y-3">
                                {/* Hovered Delivery Tooltip Card */}
                                {activeHoveredDelivery ? (
                                    <div className="bg-slate-900 border-2 border-teal-500/80 p-3 rounded-2xl shadow-xl animate-pop-in">
                                        <div className="flex items-center justify-between text-[10px] text-teal-400 uppercase font-black">
                                            <span>BALL {activeHoveredDelivery.overFormatted}</span>
                                            <span className="bg-teal-950 px-1.5 py-0.5 rounded font-mono text-white">
                                                {activeHoveredDelivery.runs === 6 ? '🚀 6 RUNS' : 
                                                 activeHoveredDelivery.runs === 4 ? '⚡ 4 RUNS' : 
                                                 activeHoveredDelivery.isWicket ? '🔴 WICKET' : 
                                                 `${activeHoveredDelivery.runs} RUNS`}
                                            </span>
                                        </div>
                                        <div className="text-sm font-black text-white mt-1">
                                            {activeHoveredDelivery.strikerName} off {activeHoveredDelivery.bowlerName}
                                        </div>
                                        <div className="text-xs text-slate-300 mt-1 flex items-center gap-2">
                                            <span>Zone: <strong className="text-cyan-400 uppercase">{activeHoveredDelivery.shotZone}</strong></span>
                                            <span>•</span>
                                            <span>Distance: <strong className="text-amber-300">{activeHoveredDelivery.shotDistance}m</strong></span>
                                        </div>
                                        {activeHoveredDelivery.commentary && (
                                            <p className="text-[11px] text-slate-400 italic mt-1.5 border-t border-slate-800 pt-1">
                                                "{activeHoveredDelivery.commentary}"
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    /* Primary Scoring & Boundary Breakdown */
                                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl shadow-lg space-y-2">
                                        <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
                                            <span className="text-[11px] font-black uppercase text-amber-400 flex items-center gap-1">
                                                <Sparkles className="w-3.5 h-3.5" />
                                                <span>Wagon Wheel Summary</span>
                                            </span>
                                            <span className="text-xs font-mono font-bold text-white">
                                                {wagonAnalytics.totalRuns} Runs ({wagonAnalytics.totalDeliveries}b)
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-center text-xs">
                                            <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                                                <div className="text-[10px] text-slate-400 uppercase">Boundaries</div>
                                                <div className="text-base font-black text-emerald-400">
                                                    {wagonAnalytics.foursCount} <span className="text-xs text-slate-400">4s</span> • {wagonAnalytics.sixesCount} <span className="text-xs text-purple-400">6s</span>
                                                </div>
                                            </div>
                                            <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                                                <div className="text-[10px] text-slate-400 uppercase">Boundary Runs %</div>
                                                <div className="text-base font-black text-cyan-400">
                                                    {wagonAnalytics.boundaryPercentage}%
                                                </div>
                                            </div>
                                        </div>

                                        {/* Prime Sector Card */}
                                        <div className="bg-gradient-to-r from-teal-950/60 to-cyan-950/60 border border-teal-500/30 p-2.5 rounded-xl flex items-center justify-between">
                                            <div>
                                                <div className="text-[10px] text-teal-400 uppercase font-black">Top Scoring Sector</div>
                                                <div className="text-sm font-bold text-white">{wagonAnalytics.topZone?.zone.name}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-base font-mono font-black text-amber-400">{wagonAnalytics.topZone?.runs}r</div>
                                                <div className="text-[10px] text-slate-400">{wagonAnalytics.topZone?.percentage}% of total</div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* 8 Sector Breakdown Grid */}
                                <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl shadow-lg">
                                    <div className="text-[10px] text-slate-400 uppercase font-bold mb-2">
                                        Field Sector Distribution (Runs / 4s / 6s)
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                                        {wagonAnalytics.sectorStats.map((s) => (
                                            <div
                                                key={s.zone.id}
                                                onClick={() => {
                                                    playSFX('click');
                                                    setSelectedSectorKey(prev => prev === s.zone.id ? null : s.zone.id);
                                                }}
                                                className={`p-1.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                                                    selectedSectorKey === s.zone.id
                                                        ? 'bg-teal-500/20 border-teal-400 text-white'
                                                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                                                }`}
                                            >
                                                <div className="min-w-0 pr-1">
                                                    <div className="font-bold text-[11px] truncate flex items-center gap-1">
                                                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.zone.colorCode }}></span>
                                                        <span>{s.zone.shortName}</span>
                                                    </div>
                                                    <div className="text-[9px] text-slate-500">
                                                        4s:{s.fours} • 6s:{s.sixes}
                                                    </div>
                                                </div>
                                                <div className="text-right font-mono shrink-0">
                                                    <div className="font-black text-xs text-white">{s.runs}r</div>
                                                    <div className="text-[9px] text-teal-400 font-bold">{s.percentage}%</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ======================================================== */}
                {/* 2. RUN RATE & CHARTS TAB */}
                {/* ======================================================== */}
                {activeTab === 'runrate' && (
                    <div className="space-y-4 max-w-4xl mx-auto">
                        {/* Over-by-Over Run Rate Bar Chart */}
                        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 shadow-xl">
                            <div className="flex justify-between items-center mb-3">
                                <div>
                                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                                        <BarChart2 className="w-4 h-4 text-teal-400" />
                                        <span>Over-By-Over Run Rate (Manhattan)</span>
                                    </h3>
                                    <p className="text-[10px] text-slate-400 font-mono">
                                        Bars indicate runs scored in each over. Red badge indicates wicket fallen.
                                    </p>
                                </div>
                                <div className="text-right font-mono">
                                    <span className="text-xs font-bold text-amber-400">
                                        CRR: {resolvedOvers.length > 0 ? (activeInning.score / (resolvedDeliveries.length / 6)).toFixed(2) : '0.00'}
                                    </span>
                                </div>
                            </div>

                            {/* Manhattan Bars Container */}
                            <div className="h-44 w-full flex items-end gap-1.5 pt-6 pb-2 px-2 overflow-x-auto border-b border-slate-800">
                                {resolvedOvers.map((over) => {
                                    const maxRuns = 36;
                                    const heightPct = Math.max(8, Math.min(100, (over.runs / 24) * 100));
                                    
                                    const barColor = over.runs >= 12 ? 'bg-gradient-to-t from-emerald-600 to-emerald-400' :
                                                     over.runs >= 7  ? 'bg-gradient-to-t from-teal-600 to-cyan-400' :
                                                     over.runs >= 1  ? 'bg-gradient-to-t from-slate-700 to-slate-500' :
                                                     'bg-slate-800';

                                    return (
                                        <div key={over.overNumber} className="flex-1 min-w-[28px] max-w-[48px] flex flex-col items-center group relative cursor-pointer">
                                            {/* Runs on top */}
                                            <span className="text-[10px] font-mono font-bold text-slate-300 mb-1">
                                                {over.runs}
                                            </span>

                                            {/* Wicket Badge if any */}
                                            {over.wickets > 0 && (
                                                <div className="mb-0.5 bg-red-600 text-white text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-md animate-bounce">
                                                    {over.wickets > 1 ? `${over.wickets}W` : 'W'}
                                                </div>
                                            )}

                                            {/* Bar */}
                                            <div 
                                                className={`w-full rounded-t-lg transition-all ${barColor} group-hover:brightness-125`}
                                                style={{ height: `${heightPct}%` }}
                                            />

                                            {/* Over Number */}
                                            <span className="text-[9px] font-mono text-slate-500 mt-1">
                                                {over.overNumber}
                                            </span>

                                            {/* Hover Tooltip */}
                                            <div className="absolute bottom-full mb-8 hidden group-hover:flex flex-col items-center z-30 pointer-events-none">
                                                <div className="bg-slate-950 border border-slate-700 p-2 rounded-xl text-[10px] text-white shadow-2xl whitespace-nowrap font-sans">
                                                    <div className="font-bold text-teal-400">Over {over.overNumber} ({over.bowlerName})</div>
                                                    <div>Runs: <strong className="text-white">{over.runs}</strong> • Wickets: <strong className="text-red-400">{over.wickets}</strong></div>
                                                    <div>Score at end: <strong className="text-amber-400">{over.scoreAtEnd}/{over.wicketsAtEnd}</strong></div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mt-2 px-2">
                                <span>Overs Bowled: {resolvedOvers.length} / {maxMatchOvers}</span>
                                <span>Total Extras: {activeInning.extras || 0}</span>
                            </div>
                        </div>

                        {/* Cumulative Runs Progression (Worm Chart) */}
                        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 shadow-xl">
                            <div className="flex justify-between items-center mb-3">
                                <div>
                                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                                        <Activity className="w-4 h-4 text-amber-400" />
                                        <span>Cumulative Run Progression (Worm Chart)</span>
                                    </h3>
                                    <p className="text-[10px] text-slate-400 font-mono">
                                        Progression curve across overs. Compares 1st vs 2nd Innings.
                                    </p>
                                </div>
                                {state.target && (
                                    <div className="text-right">
                                        <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                                            Target: {state.target}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* SVG Worm Graphic */}
                            <div className="h-44 w-full bg-slate-950/80 rounded-2xl p-3 border border-slate-800/80 flex items-center justify-center relative">
                                <svg viewBox="0 0 500 160" className="w-full h-full overflow-visible select-none">
                                    {/* Grid Lines */}
                                    {[30, 60, 90, 120].map((y, idx) => (
                                        <line key={idx} x1="20" y1={y} x2="480" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />
                                    ))}

                                    {/* Target Line if in 2nd Innings */}
                                    {state.target && (() => {
                                        const maxScoreDisplay = Math.max(state.target + 20, 180);
                                        const targetY = 150 - (state.target / maxScoreDisplay) * 130;
                                        return (
                                            <g>
                                                <line x1="20" y1={targetY} x2="480" y2={targetY} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 4" />
                                                <text x="485" y={targetY + 3} fill="#f59e0b" fontSize="8px" fontWeight="bold">Target {state.target}</text>
                                            </g>
                                        );
                                    })()}

                                    {/* Polyline for Innings 1 */}
                                    {wormData.length > 0 && (() => {
                                        const maxScore = Math.max(state.target || 0, activeInning.score + 20, 140);
                                        const validPts1 = wormData.filter(d => d.inn1Score !== null);
                                        if (validPts1.length === 0) return null;

                                        const pointsStr = [
                                            '20,150',
                                            ...validPts1.map(d => {
                                                const x = 20 + (d.over / maxMatchOvers) * 460;
                                                const y = 150 - ((d.inn1Score || 0) / maxScore) * 130;
                                                return `${x},${y}`;
                                            })
                                        ].join(' ');

                                        return (
                                            <polyline
                                                points={pointsStr}
                                                fill="none"
                                                stroke="#a855f7"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                            />
                                        );
                                    })()}

                                    {/* Polyline for Innings 2 */}
                                    {wormData.length > 0 && isSecondInning && (() => {
                                        const maxScore = Math.max(state.target || 0, activeInning.score + 20, 140);
                                        const validPts2 = wormData.filter(d => d.inn2Score !== null);
                                        if (validPts2.length === 0) return null;

                                        const pointsStr = [
                                            '20,150',
                                            ...validPts2.map(d => {
                                                const x = 20 + (d.over / maxMatchOvers) * 460;
                                                const y = 150 - ((d.inn2Score || 0) / maxScore) * 130;
                                                return `${x},${y}`;
                                            })
                                        ].join(' ');

                                        return (
                                            <polyline
                                                points={pointsStr}
                                                fill="none"
                                                stroke="#14b8a6"
                                                strokeWidth="3"
                                                strokeLinecap="round"
                                            />
                                        );
                                    })()}
                                </svg>
                            </div>

                            {/* Worm Legend */}
                            <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 mt-2 px-1">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-3 h-0.5 bg-purple-400 inline-block"></span>
                                    <span>1st Innings: {state.innings[0].teamName} ({state.innings[0].score}/{state.innings[0].wickets})</span>
                                </span>
                                {isSecondInning && (
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-3 h-0.5 bg-teal-400 inline-block"></span>
                                        <span>2nd Innings: {state.innings[1]?.teamName} ({state.innings[1]?.score}/{state.innings[1]?.wickets})</span>
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ======================================================== */}
                {/* 3. OVERS HISTORY TAB */}
                {/* ======================================================== */}
                {activeTab === 'overs' && (
                    <div className="space-y-3 max-w-3xl mx-auto">
                        <div className="flex justify-between items-center px-1">
                            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                                <ListFilter className="w-4 h-4 text-teal-400" />
                                <span>Complete Overs History ({resolvedOvers.length} Overs Bowled)</span>
                            </h3>
                            <span className="text-xs font-mono text-slate-400">
                                {activeInning.score}/{activeInning.wickets} ({activeInning.overs} Ov)
                            </span>
                        </div>

                        {/* List of overs in reverse order (newest first) */}
                        <div className="space-y-2">
                            {[...resolvedOvers].reverse().map((over) => {
                                const isExpanded = expandedOverNum === over.overNumber;
                                return (
                                    <div
                                        key={over.overNumber}
                                        className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-3 shadow-md transition-all"
                                    >
                                        {/* Over Header Bar */}
                                        <div 
                                            className="flex items-center justify-between cursor-pointer"
                                            onClick={() => {
                                                playSFX('click');
                                                setExpandedOverNum(prev => prev === over.overNumber ? null : over.overNumber);
                                            }}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <div className="bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-xl text-center">
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block">OVER</span>
                                                    <span className="text-sm font-black text-teal-400 font-mono">{over.overNumber}</span>
                                                </div>
                                                <div>
                                                    <div className="text-xs font-bold text-white flex items-center gap-1">
                                                        <span>{over.bowlerName}</span>
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-mono">
                                                        Over Total: <strong className="text-amber-300">{over.runs} Runs</strong>
                                                        {over.wickets > 0 && <span className="text-red-400 font-bold ml-1.5">• {over.wickets} Wicket{over.wickets > 1 ? 's' : ''}</span>}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Ball Tokens in this over */}
                                            <div className="flex items-center gap-1.5">
                                                <div className="flex items-center gap-1 overflow-x-auto py-0.5">
                                                    {over.balls.map((b, bIdx) => (
                                                        <div
                                                            key={bIdx}
                                                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black font-mono-tab shadow-sm ${
                                                                b.isWicket ? 'bg-red-600 text-white ring-1 ring-red-300' :
                                                                b.runs === 6 ? 'bg-purple-600 text-white' :
                                                                b.runs === 4 ? 'bg-emerald-600 text-white' :
                                                                b.runs >= 2 ? 'bg-amber-500 text-slate-950 font-bold' :
                                                                b.runs === 1 ? 'bg-cyan-600 text-white' :
                                                                'bg-slate-800 text-slate-400'
                                                            }`}
                                                            title={`Ball ${b.overFormatted}: ${b.runs} runs (${b.strikerName})`}
                                                        >
                                                            {b.label}
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="text-right pl-2 font-mono shrink-0 hidden sm:block">
                                                    <div className="text-xs font-black text-white">{over.scoreAtEnd}/{over.wicketsAtEnd}</div>
                                                    <div className="text-[9px] text-slate-500">CRR: {over.runRateSoFar}</div>
                                                </div>

                                                <div className="text-slate-400 ml-1">
                                                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Expanded Ball-by-Ball Breakdown */}
                                        {isExpanded && (
                                            <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-1.5 animate-slide-up">
                                                {over.balls.map((ball, bIdx) => (
                                                    <div
                                                        key={bIdx}
                                                        className="bg-slate-950/70 p-2 rounded-xl flex items-center justify-between text-xs border border-slate-800/80"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-slate-500 text-[10px]">
                                                                {ball.overFormatted}
                                                            </span>
                                                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black ${
                                                                ball.isWicket ? 'bg-red-600 text-white' :
                                                                ball.runs === 6 ? 'bg-purple-600 text-white' :
                                                                ball.runs === 4 ? 'bg-emerald-600 text-white' :
                                                                'bg-slate-800 text-slate-300'
                                                            }`}>
                                                                {ball.label}
                                                            </span>
                                                            <span className="font-bold text-white">
                                                                {ball.strikerName}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400 hidden sm:inline">
                                                                to {ball.shotZone} ({ball.shotDistance}m)
                                                            </span>
                                                        </div>

                                                        <div className="text-right text-[11px] text-slate-400 italic truncate max-w-[200px]">
                                                            {ball.commentary || `${ball.runs} run${ball.runs === 1 ? '' : 's'}`}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ======================================================== */}
                {/* 4. TACTICAL HUD & SCORECARD TAB */}
                {/* ======================================================== */}
                {activeTab === 'scorecard' && (
                    <div className="space-y-4 max-w-4xl mx-auto">
                        {/* Batters & Bowler HUD */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {/* Current Batters */}
                            <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl shadow-lg space-y-2">
                                <div className="flex justify-between items-center text-[10px] font-black uppercase text-amber-400 border-b border-slate-800 pb-1">
                                    <span>🏏 CURRENT BATTERS</span>
                                    <span className="font-mono text-slate-400">R (B) • 4s • 6s • SR</span>
                                </div>

                                {/* Striker */}
                                <div className="bg-amber-500/10 border border-amber-500/30 p-2 rounded-xl flex items-center justify-between text-xs">
                                    <div>
                                        <div className="font-bold text-white flex items-center gap-1">
                                            <span>{striker?.playerName || 'Striker'}</span>
                                            <span className="text-amber-400 font-black">★</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400">4s:{striker?.fours || 0} • 6s:{striker?.sixes || 0}</span>
                                    </div>
                                    <div className="text-right font-mono">
                                        <div className="text-sm font-black text-amber-300">
                                            {striker?.runs || 0} <span className="text-[10px] text-slate-400">({striker?.balls || 0})</span>
                                        </div>
                                        <div className="text-[10px] text-slate-400">
                                            SR: {striker?.balls ? ((striker.runs / striker.balls) * 100).toFixed(1) : '0.0'}
                                        </div>
                                    </div>
                                </div>

                                {/* Non-Striker */}
                                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                                    <div>
                                        <div className="font-bold text-slate-200">
                                            {nonStriker?.playerName || 'Non-Striker'}
                                        </div>
                                        <span className="text-[10px] text-slate-400">4s:{nonStriker?.fours || 0} • 6s:{nonStriker?.sixes || 0}</span>
                                    </div>
                                    <div className="text-right font-mono">
                                        <div className="text-sm font-black text-white">
                                            {nonStriker?.runs || 0} <span className="text-[10px] text-slate-400">({nonStriker?.balls || 0})</span>
                                        </div>
                                        <div className="text-[10px] text-slate-400">
                                            SR: {nonStriker?.balls ? ((nonStriker.runs / nonStriker.balls) * 100).toFixed(1) : '0.0'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Current Bowler */}
                            <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl shadow-lg space-y-2">
                                <div className="flex justify-between items-center text-[10px] font-black uppercase text-cyan-400 border-b border-slate-800 pb-1">
                                    <span>⚾ CURRENT BOWLER</span>
                                    <span className="font-mono text-slate-400">W-R (O) • Eco</span>
                                </div>

                                <div className="bg-cyan-500/10 border border-cyan-500/30 p-2.5 rounded-xl flex items-center justify-between text-xs">
                                    <div>
                                        <div className="font-bold text-white text-sm">{bowler?.playerName || 'Bowler'}</div>
                                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                            Eco: <span className="text-cyan-300 font-bold">{bowler?.ballsBowled ? ((bowler.runsConceded / bowler.ballsBowled) * 6).toFixed(2) : '0.00'}</span>
                                        </div>
                                    </div>
                                    <div className="text-right font-mono">
                                        <div className="text-base font-black text-cyan-400">
                                            {bowler?.wickets ?? 0}-{bowler?.runsConceded ?? 0}
                                        </div>
                                        <div className="text-[10px] text-slate-400">({bowler?.overs ?? '0.0'} Ov)</div>
                                    </div>
                                </div>

                                {/* Current Partnership */}
                                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                                    <span className="text-[10px] text-slate-400 uppercase font-bold">Partnership:</span>
                                    <span className="font-mono font-bold text-amber-300">
                                        {state.currentPartnership?.runs || 0} runs ({state.currentPartnership?.balls || 0} balls)
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Full Inning Batting Scorecard Table */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-lg">
                            <h4 className="text-xs font-black uppercase text-amber-400 mb-2 border-b border-slate-800 pb-1">
                                Batting Scorecard — {activeInning.teamName}
                            </h4>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead>
                                        <tr className="text-[10px] text-slate-400 uppercase border-b border-slate-800">
                                            <th className="pb-1.5">Batter</th>
                                            <th className="pb-1.5 text-right font-mono">R</th>
                                            <th className="pb-1.5 text-right font-mono">B</th>
                                            <th className="pb-1.5 text-right font-mono">4s</th>
                                            <th className="pb-1.5 text-right font-mono">6s</th>
                                            <th className="pb-1.5 text-right font-mono">SR</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60 font-mono">
                                        {activeInning.batting.map(b => (
                                            <tr key={b.playerId} className={b.isOut ? 'text-slate-500' : 'text-white'}>
                                                <td className="py-1.5 font-sans">
                                                    <div className="font-bold flex items-center gap-1">
                                                        <span>{b.playerName}</span>
                                                        {b.playerId === state.currentBatters.strikerId && <span className="text-amber-400">★</span>}
                                                    </div>
                                                    <div className="text-[9px] text-slate-500">{b.dismissalText}</div>
                                                </td>
                                                <td className="py-1.5 text-right font-black text-amber-300">{b.runs}</td>
                                                <td className="py-1.5 text-right text-slate-400">{b.balls}</td>
                                                <td className="py-1.5 text-right">{b.fours}</td>
                                                <td className="py-1.5 text-right text-purple-400">{b.sixes}</td>
                                                <td className="py-1.5 text-right">{b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Full Inning Bowling Figures Table */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-lg">
                            <h4 className="text-xs font-black uppercase text-cyan-400 mb-2 border-b border-slate-800 pb-1">
                                Bowling Figures
                            </h4>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead>
                                        <tr className="text-[10px] text-slate-400 uppercase border-b border-slate-800">
                                            <th className="pb-1.5">Bowler</th>
                                            <th className="pb-1.5 text-right font-mono">O</th>
                                            <th className="pb-1.5 text-right font-mono">M</th>
                                            <th className="pb-1.5 text-right font-mono">R</th>
                                            <th className="pb-1.5 text-right font-mono text-cyan-400">W</th>
                                            <th className="pb-1.5 text-right font-mono">Econ</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60 font-mono">
                                        {activeInning.bowling.filter(b => b.ballsBowled > 0 || b.playerId === state.currentBowlerId).map(b => (
                                            <tr key={b.playerId} className={b.playerId === state.currentBowlerId ? 'text-cyan-300 font-bold' : 'text-slate-300'}>
                                                <td className="py-1.5 font-sans font-medium flex items-center gap-1">
                                                    {b.playerId === state.currentBowlerId && <span>▶</span>}
                                                    {b.playerName}
                                                </td>
                                                <td className="py-1.5 text-right">{b.overs}</td>
                                                <td className="py-1.5 text-right text-slate-500">{b.maidens}</td>
                                                <td className="py-1.5 text-right">{b.runsConceded}</td>
                                                <td className="py-1.5 text-right font-black text-cyan-400">{b.wickets}</td>
                                                <td className="py-1.5 text-right">{b.ballsBowled > 0 ? ((b.runsConceded / b.ballsBowled) * 6).toFixed(1) : '0.0'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* ======================================================== */}
                {/* 5. COMMENTARY STREAM TAB */}
                {/* ======================================================== */}
                {activeTab === 'commentary' && (
                    <div className="space-y-2 max-w-2xl mx-auto">
                        <div className="flex justify-between items-center text-xs font-bold text-slate-400 pb-1">
                            <span className="uppercase">Ball-By-Ball Commentary Stream</span>
                            <span>{state.commentary.length} Events</span>
                        </div>
                        <div className="space-y-1.5">
                            {state.commentary.map((line, idx) => (
                                <div 
                                    key={idx} 
                                    className={`p-2.5 rounded-xl text-xs font-mono-tab border transition-all ${
                                        idx === 0 
                                            ? 'bg-slate-900 border-fuchsia-500/50 text-white font-bold shadow' 
                                            : 'bg-slate-950/70 border-slate-800 text-slate-300'
                                    }`}
                                >
                                    {line}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LiveMatchTacticalHub;
