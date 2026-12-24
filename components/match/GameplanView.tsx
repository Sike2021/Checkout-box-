import React, { useState } from 'react';
import { LiveMatchState, GameData, BowlingSubType, Strategy, Format } from '../../types';
import { Icons } from '../ui/Icons';
import { getPlayerById } from '../../utils';
import { FIELD_PRESETS } from '../../data/fieldingPresets';

interface GameplanViewProps {
    state: LiveMatchState;
    gameData: GameData;
    onToggleExploit: (val: boolean) => void;
    onSetBattingStrategy?: (strategy: Strategy) => void;
    onSetBowlingStrategy?: (strategy: Strategy) => void;
    onSelectNextBowler?: (bowlerId: string) => void;
    isUserBatting?: boolean;
    isUserBowling?: boolean;
}

const bowlingTypeLabels: Record<BowlingSubType, string> = {
    'ls': 'Leg Spin',
    'os': 'Off Spin',
    'lals': 'Left Arm Leg Spin',
    'laos': 'Left Arm Off Spin',
    'lac': 'Chinaman',
    'mv': 'Medium Variant',
    'fb': 'Fast Baller',
    'fbs': 'Fast Control',
    'm': 'Medium',
    'none': 'Standard'
};

export const GameplanView: React.FC<GameplanViewProps> = ({ 
    state, 
    gameData, 
    onToggleExploit,
    onSetBattingStrategy,
    onSetBowlingStrategy,
    onSelectNextBowler,
    isUserBatting = true,
    isUserBowling = false
}) => {
    const { currentBatters, currentBowlerId, isExploitingWeakness, strategies, currentInningIndex, innings } = state;
    const currentInning = innings[currentInningIndex];
    const striker = getPlayerById(currentBatters?.strikerId || '', gameData.allPlayers);
    const nonStriker = getPlayerById(currentBatters?.nonStrikerId || '', gameData.allPlayers);
    const bowler = getPlayerById(currentBowlerId || '', gameData.allPlayers);

    // Interactive tactical settings state
    const [selectedLength, setSelectedLength] = useState<'yorker' | 'full' | 'good' | 'short'>('good');
    const [selectedLine, setSelectedLine] = useState<'off' | 'middle' | 'leg'>('off');
    const [shotIntent, setShotIntent] = useState<'ground' | 'lofted' | 'power'>('ground');
    const [shotSector, setShotSector] = useState<'off' | 'straight' | 'leg' | 'fine'>('off');
    const [activeFieldPreset, setActiveFieldPreset] = useState<string>('ring_balanced');
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

    const isMatch = striker?.weaknesses?.includes(bowler?.bowlingSubType!) || nonStriker?.weaknesses?.includes(bowler?.bowlingSubType!);

    const maxOversPerBowler = gameData.currentFormat.includes('T20') ? 4 : gameData.currentFormat === Format.T10 ? 2 : 10;
    const availableBowlers = currentInning?.bowling?.filter(b => b.ballsBowled < maxOversPerBowler * 6) || [];

    const handleApplyTactics = (msg: string) => {
        setFeedbackMessage(msg);
        setTimeout(() => setFeedbackMessage(null), 3000);
    };

    return (
        <div className="space-y-5 animate-fade-in pb-20 text-slate-100">
            {/* Header Tactical HUD Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/80 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-xl">
                <div>
                    <h3 className="text-white font-black text-lg flex items-center gap-2">
                        <Icons.Target className="text-teal-400" /> TACTICAL GAMEPLAN &amp; STRATEGY HUB
                    </h3>
                    <p className="text-xs text-slate-400">
                        Adjust live in-match strategies, bowling line &amp; length, shot targets, and field presets
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button 
                        onClick={() => {
                            onToggleExploit(!isExploitingWeakness);
                            handleApplyTactics(isExploitingWeakness ? 'Weakness focus neutralized' : 'Now actively targeting batter weakness!');
                        }}
                        className={`px-3.5 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-lg flex items-center gap-1.5 cursor-pointer ${
                            isExploitingWeakness 
                                ? 'bg-red-600 text-white shadow-red-600/30 ring-2 ring-red-400' 
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                        }`}
                    >
                        <span>{isExploitingWeakness ? '⚡ Exploiting Weakness' : 'Focus Neutral'}</span>
                    </button>
                </div>
            </div>

            {/* Notification Toast */}
            {feedbackMessage && (
                <div className="bg-teal-500/20 border border-teal-500/60 text-teal-300 px-4 py-2.5 rounded-xl text-xs font-bold animate-fade-in flex items-center justify-between">
                    <span>✓ {feedbackMessage}</span>
                    <button onClick={() => setFeedbackMessage(null)} className="text-teal-400 hover:text-white">✕</button>
                </div>
            )}

            {/* SECTION 1: EDIT TEAM STRATEGIES */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="font-black text-xs uppercase tracking-wider text-teal-400 flex items-center gap-2">
                        <span>⚙️ EDIT IN-MATCH TACTICS</span>
                    </h4>
                    <span className="text-[10px] text-slate-400 font-mono">Immediate Effect</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Batting Strategy Editor */}
                    <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-2.5">
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                                <span>🏏 Batting Strategy:</span>
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black uppercase">
                                {strategies?.batting || 'Balanced'}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                            {(['defensive', 'balanced', 'attacking'] as Strategy[]).map(strat => (
                                <button
                                    key={strat}
                                    onClick={() => {
                                        onSetBattingStrategy?.(strat);
                                        handleApplyTactics(`Batting Strategy set to ${strat.toUpperCase()}`);
                                    }}
                                    className={`py-2 text-xs font-extrabold uppercase rounded-lg border transition-all cursor-pointer ${
                                        strategies?.batting === strat
                                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20 font-black'
                                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
                                    }`}
                                >
                                    {strat === 'defensive' ? '🛡️ Def' : strat === 'balanced' ? '⚖️ Bal' : '⚡ Att'}
                                </button>
                            ))}
                        </div>
                        <p className="text-[10px] text-slate-400">
                            {strategies?.batting === 'defensive' && "Focus on wicket preservation and rotating strike."}
                            {strategies?.batting === 'balanced' && "Calculated risk-taking; targeting boundary balls."}
                            {strategies?.batting === 'attacking' && "Attacking field; maximizing boundary hitting rate."}
                        </p>
                    </div>

                    {/* Bowling Strategy Editor */}
                    <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-2.5">
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-cyan-300 flex items-center gap-1">
                                <span>⚾ Bowling Strategy:</span>
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-black uppercase">
                                {strategies?.bowling || 'Balanced'}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                            {(['defensive', 'balanced', 'attacking'] as Strategy[]).map(strat => (
                                <button
                                    key={strat}
                                    onClick={() => {
                                        onSetBowlingStrategy?.(strat);
                                        handleApplyTactics(`Bowling Strategy set to ${strat.toUpperCase()}`);
                                    }}
                                    className={`py-2 text-xs font-extrabold uppercase rounded-lg border transition-all cursor-pointer ${
                                        strategies?.bowling === strat
                                            ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20 font-black'
                                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
                                    }`}
                                >
                                    {strat === 'defensive' ? '🧱 Def' : strat === 'balanced' ? '⚖️ Bal' : '🎯 Att'}
                                </button>
                            ))}
                        </div>
                        <p className="text-[10px] text-slate-400">
                            {strategies?.bowling === 'defensive' && "Tight containment lines; protecting boundaries."}
                            {strategies?.bowling === 'balanced' && "Mix of dot ball pressure and attacking channels."}
                            {strategies?.bowling === 'attacking' && "Attacking stumps and slips; hunting wickets."}
                        </p>
                    </div>
                </div>
            </div>

            {/* SECTION 2: EDIT BOWLING DELIVERY TARGETS & FIELD PRESETS */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="font-black text-xs uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                        <span>🎯 BOWLING CORRIDOR &amp; FIELD PLACEMENT</span>
                    </h4>
                    <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded font-mono font-bold">
                        Targeting {bowler?.name || 'Bowler'}
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Delivery Length & Line Selection */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-3">
                        <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                                Delivery Length
                            </label>
                            <div className="grid grid-cols-4 gap-1">
                                {[
                                    { id: 'yorker', label: 'Yorker', icon: '🎯' },
                                    { id: 'full', label: 'Full', icon: '🏏' },
                                    { id: 'good', label: 'Good', icon: '📏' },
                                    { id: 'short', label: 'Short', icon: '⚡' },
                                ].map(len => (
                                    <button
                                        key={len.id}
                                        onClick={() => {
                                            setSelectedLength(len.id as any);
                                            handleApplyTactics(`Bowling length targeted to ${len.label}`);
                                        }}
                                        className={`py-1.5 px-1 rounded-lg text-xs font-bold transition-all cursor-pointer text-center ${
                                            selectedLength === len.id
                                                ? 'bg-teal-500 text-slate-950 shadow-sm'
                                                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                                        }`}
                                    >
                                        <div>{len.icon}</div>
                                        <div className="text-[10px]">{len.label}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                                Delivery Line
                            </label>
                            <div className="grid grid-cols-3 gap-1">
                                {[
                                    { id: 'off', label: 'Outside Off' },
                                    { id: 'middle', label: 'Stumps Line' },
                                    { id: 'leg', label: 'Leg Stump / Pad' },
                                ].map(line => (
                                    <button
                                        key={line.id}
                                        onClick={() => {
                                            setSelectedLine(line.id as any);
                                            handleApplyTactics(`Bowling line targeted to ${line.label}`);
                                        }}
                                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center ${
                                            selectedLine === line.id
                                                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                                                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                                        }`}
                                    >
                                        <span className="text-[10px]">{line.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Field Placement Presets */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Field Placement Preset
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                            {FIELD_PRESETS.slice(0, 4).map(preset => (
                                <button
                                    key={preset.id}
                                    onClick={() => {
                                        setActiveFieldPreset(preset.id);
                                        handleApplyTactics(`Field preset applied: ${preset.name}`);
                                    }}
                                    className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                                        activeFieldPreset === preset.id
                                            ? 'bg-amber-500/20 border-amber-500/80 text-amber-200'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                                    }`}
                                >
                                    <div className="text-[11px] font-black">{preset.name}</div>
                                    <div className="text-[9px] text-slate-500 truncate">{preset.description}</div>
                                </button>
                            ))}
                        </div>

                        {/* Bowler Rotation / Change */}
                        {availableBowlers.length > 0 && onSelectNextBowler && (
                            <div className="pt-2 border-t border-slate-800">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                    Change Active Bowler:
                                </label>
                                <select
                                    value={currentBowlerId || ''}
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            onSelectNextBowler(e.target.value);
                                            handleApplyTactics(`Bowler rotated to ${availableBowlers.find(b => b.playerId === e.target.value)?.playerName}`);
                                        }
                                    }}
                                    className="w-full text-xs p-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold"
                                >
                                    {availableBowlers.map(b => (
                                        <option key={b.playerId} value={b.playerId}>
                                            {b.playerName} ({b.overs} ov, {b.wickets}-{b.runsConceded})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* SECTION 3: BATTING INTENT & SHOT DIRECTION */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="font-black text-xs uppercase tracking-wider text-amber-400 flex items-center gap-2">
                        <span>🏏 BATTING SHOT TARGET &amp; INTENT</span>
                    </h4>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono font-bold">
                        Striker: {striker?.name || 'Batsman'}
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Shot Elevation & Power */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Shot Elevation &amp; Risk
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                            {[
                                { id: 'ground', label: 'Ground Stroke', desc: 'Low risk, gap finder' },
                                { id: 'lofted', label: 'Lofted Hit', desc: 'Over the infield' },
                                { id: 'power', label: 'Maximum Power', desc: 'Fence clearing' },
                            ].map(intent => (
                                <button
                                    key={intent.id}
                                    onClick={() => {
                                        setShotIntent(intent.id as any);
                                        handleApplyTactics(`Batting intent: ${intent.label}`);
                                    }}
                                    className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                                        shotIntent === intent.id
                                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-black'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                                    }`}
                                >
                                    <div className="text-[11px] font-bold">{intent.label}</div>
                                    <div className={`text-[9px] ${shotIntent === intent.id ? 'text-slate-900' : 'text-slate-500'}`}>{intent.desc}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Sector Direction Targeting */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Target Field Sector (Wagon Wheel)
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                            {[
                                { id: 'off', label: 'Off Side', icon: '↗️', area: 'Cover / Point' },
                                { id: 'straight', label: 'Straight', icon: '⬆️', area: 'Long-Off / On' },
                                { id: 'leg', label: 'Leg Side', icon: '↖️', area: 'Midwicket' },
                                { id: 'fine', label: 'Behind', icon: '↙️', area: 'Third Man / Fine' },
                            ].map(sec => (
                                <button
                                    key={sec.id}
                                    onClick={() => {
                                        setShotSector(sec.id as any);
                                        handleApplyTactics(`Target sector: ${sec.label} (${sec.area})`);
                                    }}
                                    className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                                        shotSector === sec.id
                                            ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md font-black'
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                                    }`}
                                >
                                    <div className="text-sm">{sec.icon}</div>
                                    <div className="text-[10px] font-bold">{sec.label}</div>
                                    <div className={`text-[8px] truncate ${shotSector === sec.id ? 'text-slate-900' : 'text-slate-500'}`}>{sec.area}</div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* SECTION 4: VULNERABILITIES & MATCHUP RECON */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Batters Weaknesses */}
                <div className="space-y-3">
                    <h4 className="font-broadcast text-xs text-amber-400 uppercase font-extrabold tracking-widest">
                        Batting Pair Vulnerabilities
                    </h4>
                    
                    {[striker, nonStriker].filter(Boolean).map((p, i) => (
                        <div key={p.id} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 relative overflow-hidden">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-white font-bold text-sm">{p.name} {i === 0 ? '★ (Strike)' : ''}</p>
                                    <p className="text-[10px] text-slate-400 uppercase">{p.role}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Skill</span>
                                    <span className="text-base font-black text-yellow-400">{p.battingSkill}</span>
                                </div>
                            </div>

                            <div className="mt-2.5">
                                <span className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Identified Weaknesses:</span>
                                <div className="flex flex-wrap gap-1.5">
                                    {p.weaknesses && p.weaknesses.length > 0 ? (
                                        p.weaknesses.map(w => (
                                            <span 
                                                key={w} 
                                                className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                                                    bowler?.bowlingSubType === w 
                                                        ? 'bg-red-500/25 border-red-400 text-red-200 ring-1 ring-red-400/40' 
                                                        : 'bg-slate-800 border-slate-700 text-slate-300'
                                                }`}
                                            >
                                                {bowler?.bowlingSubType === w ? 'EXPLOIT: ' : ''}{bowlingTypeLabels[w] || w}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-[10px] text-slate-500 italic">No major vulnerabilities</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Bowler Capabilities */}
                <div className="space-y-3">
                    <h4 className="font-broadcast text-xs text-cyan-400 uppercase font-extrabold tracking-widest">
                        Current Bowler Tactical Profile
                    </h4>
                    
                    {bowler && (
                        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-white font-bold text-sm">{bowler.name}</p>
                                    <p className="text-[10px] text-cyan-400 uppercase font-bold">{bowlingTypeLabels[bowler.bowlingSubType!] || bowler.role}</p>
                                </div>
                                <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-500/30">
                                    Skill: {bowler.secondarySkill}
                                </span>
                            </div>

                            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-lg text-xs leading-relaxed text-slate-300">
                                {isMatch ? (
                                    <span className="text-amber-300 font-medium">
                                        ⚡ HIGH IMPACT MATCHUP: Bowler variation matches the current batter's known structural vulnerability. Maintain aggressive lines.
                                    </span>
                                ) : (
                                    <span>
                                        Standard tactical balance. Mix lengths between Good and Yorker to induce false strokes.
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
