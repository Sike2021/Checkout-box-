import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { GameData, Team, Format, Player, PlayerRole, CareerScreen, LineupPresetKey } from '../../types';
import { Icons } from '../ui/Icons';
import { getRoleColor, generateAutoXI, getPlayerBadges } from '../../utils';
import { playSFX } from '../../utils/core/coreServices';
import { isAssociateNation } from '../../utils/market/marketRules';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { getTeamLineupPresets, setActiveLineupPreset, updateLineupPresetXI, generateFormatPresets, isLongFormat, getMaxForeignPlayersForFormat } from '../../utils/career/lineupManager';
import { Shield, Swords, Target, CheckCircle2, Star, RefreshCw } from 'lucide-react';
import { BroadcastBackdrop, BroadcastTeamShield, CountryFlag } from '../match/BroadcastGraphics';

const ROLE_OPTIONS = [
    { id: 'WK', label: 'Wicket-keeper', icon: '🤲' },
    { id: 'CA', label: 'Captain', icon: '⭐' },
    { id: 'VC', label: 'Vice-Captain', icon: '🎖️' },
    { id: 'OP', label: 'Opening Batter', icon: '🏏' },
];

interface LineupsProps {
    gameData: GameData;
    userTeam: Team | null;
    handleUpdatePlayingXI: (teamId: string, format: Format, newXI: string[]) => void;
    handleUpdateCaptain: (teamId: string, format: Format, playerId: string) => void;
    showFeedback: (message: string, type?: 'success' | 'error') => void;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    setSelectedPlayer?: (player: Player) => void;
    setScreen?: (screen: CareerScreen) => void;
}

const Lineups: React.FC<LineupsProps> = ({ gameData, userTeam, handleUpdatePlayingXI, handleUpdateCaptain, showFeedback, setGameData, setSelectedPlayer, setScreen }) => {
    const [selectedTeamId, setSelectedTeamId] = useState(userTeam?.id || '');
    const selectedTeam = useMemo(() => gameData.teams.find(t => t.id === selectedTeamId), [gameData.teams, selectedTeamId]);
    const [category, setCategory] = useState<'The 6ixty' | 'T20' | 'List A' | 'First Class'>('The 6ixty');
    const [selectedFormat, setSelectedFormat] = useState<Format>(gameData.currentFormat);
    const [selectedPreset, setSelectedPreset] = useState<LineupPresetKey>('LU1');
    const [playingXI, setPlayingXI] = useState<Player[]>([]);
    const [bench, setBench] = useState<Player[]>([]);
    const [playerToSwap, setPlayerToSwap] = useState<Player | null>(null);
    const [showFirstAidModal, setShowFirstAidModal] = useState<{playerId: string, name: string} | null>(null);
    const [headerPos, setHeaderPos] = useState<{ x: number; y: number } | null>(() => {
        try {
            const raw = localStorage.getItem('cm_lineup_header_pos_v1');
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
                return { x: parsed.x, y: parsed.y };
            }
            return null;
        } catch {
            return null;
        }
    });
    const headerDragRef = React.useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
    const headerCardRef = React.useRef<HTMLDivElement | null>(null);

    const clampHeaderPos = useCallback((x: number, y: number) => {
        const el = headerCardRef.current;
        const w = el?.offsetWidth || 320;
        const h = el?.offsetHeight || 72;
        const maxX = Math.max(8, window.innerWidth - Math.min(w, window.innerWidth - 16) - 8);
        const maxY = Math.max(8, window.innerHeight - h - 8);
        return {
            x: Math.max(8, Math.min(maxX, x)),
            y: Math.max(8, Math.min(maxY, y)),
        };
    }, []);

    useEffect(() => {
        const handleResize = () => {
            setHeaderPos(prev => (prev ? clampHeaderPos(prev.x, prev.y) : null));
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [clampHeaderPos]);

    const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        // Ignore drags originating on interactive controls like the team dropdown
        const target = e.target as HTMLElement;
        if (target.closest('select, button, input, option')) return;
        const el = headerCardRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        headerDragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: headerPos ? headerPos.x : rect.left,
            origY: headerPos ? headerPos.y : rect.top,
        };
        el.setPointerCapture?.(e.pointerId);
    };

    const onHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!headerDragRef.current) return;
        const nextX = headerDragRef.current.origX + (e.clientX - headerDragRef.current.startX);
        const nextY = headerDragRef.current.origY + (e.clientY - headerDragRef.current.startY);
        const clamped = clampHeaderPos(nextX, nextY);
        setHeaderPos(clamped);
    };

    const onHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!headerDragRef.current) return;
        const el = headerCardRef.current;
        el?.releasePointerCapture?.(e.pointerId);
        headerDragRef.current = null;
        setHeaderPos(prev => {
            if (!prev) return null;
            try {
                localStorage.setItem('cm_lineup_header_pos_v1', JSON.stringify(prev));
            } catch {}
            return prev;
        });
    };

    const resetHeaderPosition = () => {
        setHeaderPos(null);
        try {
            localStorage.removeItem('cm_lineup_header_pos_v1');
        } catch {}
    };

    // Sync selectedTeamId if userTeam changes
    useEffect(() => {
        if (userTeam && !selectedTeamId) {
            setSelectedTeamId(userTeam.id);
        }
    }, [userTeam, selectedTeamId]);

    // Helper to get formats for a category
    const getFormatsForCategory = (cat: 'The 6ixty' | 'T20' | 'List A' | 'First Class') => {
        switch(cat) {
            case 'The 6ixty': return [Format.T10];
            case 'T20': return [Format.T20];
            case 'List A': return [Format.ODI];
            case 'First Class': return [Format.SHIELD];
        }
    };

    // Auto-switch selected format when category changes
    useEffect(() => {
        const formats = getFormatsForCategory(category);
        if (!formats.includes(selectedFormat)) {
            setSelectedFormat(formats[0]);
        }
    }, [category, selectedFormat]);

    const maxForeignAllowed = getMaxForeignPlayersForFormat(selectedFormat);

    useEffect(() => {
        setPlayerToSwap(null);
    }, [selectedTeamId, selectedFormat, selectedPreset]);

    // Squad records for the selected team
    const currentSquad = useMemo(() => {
        if (!selectedTeam) return [];
        const squadMap = new Map<string, Player>();
        if (selectedTeam.squad) {
            selectedTeam.squad.forEach(sp => {
                const latest = gameData.allPlayers.find(ap => ap.id === sp.id) || sp;
                squadMap.set(latest.id, latest);
            });
        }
        return Array.from(squadMap.values());
    }, [selectedTeam, gameData.allPlayers]);

    // Retrieve presets for the selected team and format
    const teamPresets = useMemo(() => {
        if (!selectedTeam) return null;
        return getTeamLineupPresets(gameData, selectedTeam.id, selectedFormat, currentSquad);
    }, [gameData, selectedTeam, selectedFormat, currentSquad]);

    // When format or team changes, sync selectedPreset to team's active preset
    useEffect(() => {
        if (teamPresets?.active) {
            setSelectedPreset(teamPresets.active);
        }
    }, [selectedTeamId, selectedFormat, teamPresets?.active]);

    // Synchronize playingXI & bench for the currently selected preset tab
    useEffect(() => {
        if (!selectedTeam || currentSquad.length === 0) return;

        const presetXIIds = teamPresets ? teamPresets[selectedPreset] : [];
        let xiPlayers: Player[] = [];

        if (presetXIIds && presetXIIds.length === 11) {
            const foundPlayers = presetXIIds.map(id => currentSquad.find(p => p.id === id)).filter(Boolean) as Player[];
            const uniqueFound = Array.from(new Set(foundPlayers));
            if (uniqueFound.length === 11) {
                xiPlayers = uniqueFound;
            } else {
                const fresh = generateFormatPresets(currentSquad, selectedFormat)[selectedPreset];
                xiPlayers = fresh.map(id => currentSquad.find(p => p.id === id)).filter(Boolean) as Player[];
            }
        } else {
            const fresh = generateFormatPresets(currentSquad, selectedFormat)[selectedPreset];
            xiPlayers = fresh.map(id => currentSquad.find(p => p.id === id)).filter(Boolean) as Player[];
        }

        // Ensure unique
        const uniqueXI: Player[] = [];
        const xiSeen = new Set<string>();
        xiPlayers.forEach(p => {
            if (p && !xiSeen.has(p.id)) {
                xiSeen.add(p.id);
                uniqueXI.push(p);
            }
        });

        // Fill up to 11 if needed from squad
        if (uniqueXI.length < 11) {
            currentSquad.forEach(p => {
                if (uniqueXI.length < 11 && !xiSeen.has(p.id)) {
                    xiSeen.add(p.id);
                    uniqueXI.push(p);
                }
            });
        }

        setPlayingXI(uniqueXI);
        const xiIdSet = new Set(uniqueXI.map(p => p.id));
        setBench(currentSquad.filter(p => !xiIdSet.has(p.id)));
    }, [selectedTeamId, selectedFormat, selectedPreset, teamPresets, currentSquad]);

    const captainId = selectedTeam?.captains?.[selectedFormat] || selectedTeam?.captainId || '';
    const viceCaptainId = selectedTeam?.viceCaptains?.[selectedFormat] || selectedTeam?.viceCaptainId || '';

    // Persists any XI change to the current preset, and syncs active playingXI if active
    const persistXIChange = useCallback((newXI: Player[]) => {
        if (!selectedTeam) return;
        const newXIIds = newXI.map(p => p.id);
        setPlayingXI(newXI);
        const xiIdSet = new Set(newXIIds);
        setBench(currentSquad.filter(p => !xiIdSet.has(p.id)));

        const updatedGameData = updateLineupPresetXI(gameData, selectedTeam.id, selectedFormat, selectedPreset, newXIIds);
        setGameData(updatedGameData);

        if (teamPresets?.active === selectedPreset) {
            handleUpdatePlayingXI(selectedTeam.id, selectedFormat, newXIIds);
        }
    }, [gameData, selectedTeam, selectedFormat, selectedPreset, currentSquad, teamPresets?.active, setGameData, handleUpdatePlayingXI]);

    const handleOnDragEnd = (result: DropResult) => {
        if (!result.destination) return;
        const items: Player[] = Array.from(playingXI);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);
        persistXIChange(items);
        playSFX('click');
    };

    const handleSetActiveMatchLineup = () => {
        if (!selectedTeam) return;
        playSFX('success');
        const updatedGameData = setActiveLineupPreset(gameData, selectedTeam.id, selectedFormat, selectedPreset);
        setGameData(updatedGameData);
        handleUpdatePlayingXI(selectedTeam.id, selectedFormat, playingXI.map(p => p.id));
        showFeedback(`Activated ${selectedPreset} as official Match Lineup for ${selectedFormat}! ⭐`, "success");
    };

    const handleRegenerateTacticalPreset = () => {
        if (!selectedTeam || currentSquad.length === 0) return;
        playSFX('click');
        const freshPresets = generateFormatPresets(currentSquad, selectedFormat);
        const freshIds = freshPresets[selectedPreset];
        const xiPlayers = freshIds.map(id => currentSquad.find(p => p.id === id)).filter(Boolean) as Player[];
        persistXIChange(xiPlayers);
        showFeedback(`Regenerated tactical ${selectedPreset} preset for ${selectedFormat}! 🔘`, "success");
    };

    const setViceCaptain = (playerId: string | null) => {
        if (!selectedTeam) return;
        setGameData(prev => {
            if (!prev) return null;
            const newTeams = prev.teams.map(t => {
                if (t.id === selectedTeam.id) {
                    const newVCs = { ...(t.viceCaptains || {}) };
                    if (playerId) newVCs[selectedFormat] = playerId;
                    else delete newVCs[selectedFormat];
                    return { ...t, viceCaptains: newVCs, viceCaptainId: playerId };
                }
                return t;
            });
            return { ...prev, teams: newTeams };
        });
        if (playerId) {
            const player = playingXI.find(p => p.id === playerId);
            showFeedback(`${player?.name} appointed as Vice-Captain! 🎖️`, "success");
        } else {
            showFeedback("Vice-Captain removed.", "success");
        }
    };

    const toggleRole = (playerId: string, role: string) => {
        if (!selectedTeam) return;
        
        if (role === 'CA') {
            setCaptain(playerId === captainId ? null : playerId);
        } else if (role === 'VC') {
            setViceCaptain(playerId === viceCaptainId ? null : playerId);
        } else if (role === 'WK') {
            const player = playingXI.find(p => p.id === playerId);
            if (player?.role !== PlayerRole.WICKET_KEEPER) {
                showFeedback(`Warning: ${player?.name} is not a specialist Wicket-keeper!`, "error");
            }
            showFeedback(`${player?.name} assigned as active Wicket-keeper 🤲`, "success");
        } else if (role === 'OP') {
            const index = playingXI.findIndex(p => p.id === playerId);
            if (index < 2) {
                showFeedback(`${playingXI[index].name} is already an opening batter.`, "success");
                return;
            }
            
            const newXI = [...playingXI];
            const [player] = newXI.splice(index, 1);
            newXI.splice(0, 0, player);
            persistXIChange(newXI);
            showFeedback(`${player.name} moved to Opening Slot 🏏`, "success");
        }
    };

    const setCaptain = (playerId: string | null) => {
        if (playerId) {
            const player = playingXI.find(p => p.id === playerId);
            handleUpdateCaptain(selectedTeam!.id, selectedFormat, playerId);
            showFeedback(`${player?.name} appointed as Captain!`, "success");
        } else {
            handleUpdateCaptain(selectedTeam!.id, selectedFormat, "");
            showFeedback("Captain removed.", "success");
        }
    };

    const selectPlayerForSwap = (player: Player) => {
        if (playerToSwap && playerToSwap.id === player.id) {
            setPlayerToSwap(null);
        } else {
            setPlayerToSwap(player);
            showFeedback(`Selected ${player.name} to swap. Select a player from the bench below to finish.`, "success");
        }
    };

    const completeSwap = (playerFromBench: Player) => {
        if (!playerToSwap || !selectedTeam) return;
        if (playerFromBench.injury) {
            showFeedback(`Cannot select ${playerFromBench.name} as they are injured!`, "error");
            return;
        }
        
        if (playingXI.some(p => p.id === playerFromBench.id)) {
            showFeedback(`${playerFromBench.name} is already in the Playing XI!`, "error");
            setPlayerToSwap(null);
            return;
        }

        const newXI = playingXI.map(p => p.id === playerToSwap.id ? playerFromBench : p);
        const foreignInNewXI = newXI.filter(p => p.isForeign).length;
        if (foreignInNewXI > maxForeignAllowed) {
            showFeedback(`Maximum ${maxForeignAllowed} foreign players allowed in ${selectedFormat} Playing XI!`, "error");
            return;
        }
        const emergingInNewXI = newXI.filter(p => p.isEmerging).length;
        if (emergingInNewXI > 1) {
            showFeedback(`Maximum 1 Emerging player allowed in the Playing XI!`, "error");
            return;
        }

        persistXIChange(newXI);
        setPlayerToSwap(null);
        showFeedback("Players swapped successfully!", "success");
    };

    const useFirstAid = (playerId: string) => {
        const player = selectedTeam?.squad.find(p => p.id === playerId);
        if (!player) return;
        setShowFirstAidModal({ playerId, name: player.name });
    };

    const handleFirstAidAction = (action: 'quick' | 'emergency' | 'save') => {
        if (!showFirstAidModal || !setGameData) return;
        const playerId = showFirstAidModal.playerId;
        setGameData(prev => {
            if (!prev) return null;
            const newTeams = prev.teams.map(t => {
                if (t.id === prev.userTeamId) {
                    return { ...t, firstAidKits: Math.max(0, (t.firstAidKits || 0) - 1) };
                }
                return t;
            });
            const updatePlayer = (p: Player) => {
                if (p.id !== playerId) return p;
                const newP = { ...p };
                if (action === 'quick') {
                    if (newP.injury) newP.injury = { ...newP.injury, durationValue: Math.max(1, Math.floor(newP.injury.durationValue / 2)) };
                } else if (action === 'emergency') {
                    newP.healthStatus = 'temporary_fit';
                    newP.injury = null;
                } else if (action === 'save') {
                    if (newP.injury && newP.injury.durationType === 'seasons') newP.injury = { ...newP.injury, durationValue: 1 };
                }
                return newP;
            };
            return {
                ...prev,
                teams: newTeams.map(t => ({ ...t, squad: t.squad.map(updatePlayer) })),
                allPlayers: prev.allPlayers.map(updatePlayer)
            };
        });
        setShowFirstAidModal(null);
        showFeedback("Medical treatment applied!", "success");
    };

    const isCurrentActive = teamPresets?.active === selectedPreset;

    return (
        <div className="p-2 flex-1 h-full min-h-0 flex flex-col bg-[#0d051f] text-white overflow-hidden">
            {/* Spacer keeps layout balanced when header is detached & floating */}
            {headerPos && <div className="mb-3 h-[70px] shrink-0" aria-hidden="true" />}

            {/* Separate, independently draggable header — exact original design preserved */}
            <div
                ref={headerCardRef}
                onPointerDown={onHeaderPointerDown}
                onPointerMove={onHeaderPointerMove}
                onPointerUp={onHeaderPointerUp}
                onPointerCancel={onHeaderPointerUp}
                onDoubleClick={resetHeaderPosition}
                title="Drag to reposition header · Double-click to reset"
                className={`${headerPos ? 'fixed z-[120] w-[calc(100vw-24px)] max-w-xl cursor-grab active:cursor-grabbing' : 'relative mb-3 shrink-0 cursor-grab active:cursor-grabbing'} touch-none select-none`}
                style={headerPos ? { left: `${headerPos.x}px`, top: `${headerPos.y}px` } : undefined}
            >
                <BroadcastBackdrop className="rounded-2xl border border-white/15 p-3 shadow-lg">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <BroadcastTeamShield teamNameOrId={selectedTeamId} gameData={gameData} size="sm" />
                            <div className="min-w-0">
                                <div className="text-[9px] font-bold uppercase tracking-[0.22em] text-amber-400">
                                    Squad &amp; Batting Order
                                </div>
                                <h2 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white truncate">
                                    {selectedTeam?.name || 'Team & Lineup'}
                                </h2>
                            </div>
                        </div>
                        <select 
                            value={selectedTeamId} 
                            onChange={(e) => setSelectedTeamId(e.target.value)}
                            className="bg-black/40 border border-white/20 text-white px-2.5 py-2 rounded-lg font-broadcast text-sm tracking-wide max-w-[160px] cursor-pointer"
                        >
                            {gameData.teams.map(team => <option key={team.id} value={team.id} className="bg-[#150833] text-white">{team.name}</option>)}
                        </select>
                    </div>
                </BroadcastBackdrop>
            </div>

            {/* Medical status if user team */}
            {selectedTeam?.id === gameData.userTeamId && (
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-3 rounded-xl mb-3 border border-slate-700/50 flex justify-between items-center shadow-lg">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center text-xl">🚑</div>
                        <div>
                            <p className="text-white font-bold text-sm uppercase">Medical Facility</p>
                            <p className="text-slate-400 text-[10px]">Active Kits: {selectedTeam.firstAidKits || 0}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Format Selection */}
            <div className="grid grid-cols-4 gap-1 mb-3 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 overflow-x-auto">
                {['The 6ixty', 'T20', 'List A', 'First Class'].map((cat) => (
                    <button 
                        key={cat}
                        onClick={() => setCategory(cat as any)}
                        className={`py-2 text-[10px] uppercase font-black rounded-lg transition-all ${category === cat ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-md scale-[1.02]' : 'text-slate-500'}`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* 3 Lineup Presets Bar (LU 1, LU 2, LU 3) */}
            <div className="mb-3 space-y-2">
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200 dark:bg-slate-900 rounded-2xl border border-slate-300 dark:border-slate-800">
                    <button
                        onClick={() => setSelectedPreset('LU1')}
                        className={`py-2 px-1 text-center rounded-xl transition-all flex flex-col items-center justify-center relative ${
                            selectedPreset === 'LU1'
                                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-md font-black scale-[1.02]'
                                : 'text-slate-500 hover:text-slate-300 font-bold'
                        }`}
                    >
                        <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider">
                            <span>⚔️ LU 1</span>
                            {teamPresets?.active === 'LU1' && (
                                <span className="w-2 h-2 rounded-full bg-emerald-400" title="Active Match Lineup"></span>
                            )}
                        </div>
                        <span className="text-[9px] text-slate-400 font-medium">Standard</span>
                    </button>

                    <button
                        onClick={() => setSelectedPreset('LU2')}
                        className={`py-2 px-1 text-center rounded-xl transition-all flex flex-col items-center justify-center relative ${
                            selectedPreset === 'LU2'
                                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-md font-black scale-[1.02]'
                                : 'text-slate-500 hover:text-slate-300 font-bold'
                        }`}
                    >
                        <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider">
                            <span>🛡️ LU 2</span>
                            {teamPresets?.active === 'LU2' && (
                                <span className="w-2 h-2 rounded-full bg-emerald-400" title="Active Match Lineup"></span>
                            )}
                        </div>
                        <span className="text-[9px] text-slate-400 font-medium">Batting Depth</span>
                    </button>

                    <button
                        onClick={() => setSelectedPreset('LU3')}
                        className={`py-2 px-1 text-center rounded-xl transition-all flex flex-col items-center justify-center relative ${
                            selectedPreset === 'LU3'
                                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-md font-black scale-[1.02]'
                                : 'text-slate-500 hover:text-slate-300 font-bold'
                        }`}
                    >
                        <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider">
                            <span>🎯 LU 3</span>
                            {teamPresets?.active === 'LU3' && (
                                <span className="w-2 h-2 rounded-full bg-emerald-400" title="Active Match Lineup"></span>
                            )}
                        </div>
                        <span className="text-[9px] text-slate-400 font-medium">Bowling Strike</span>
                    </button>
                </div>

                {/* Tactical Callout Banner & Action Controls */}
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs text-slate-300 gap-2">
                    <div className="flex items-center gap-2 truncate">
                        <span className="text-teal-400 shrink-0 font-black">
                            {selectedPreset === 'LU1' ? '⚔️ LU 1' : selectedPreset === 'LU2' ? '🛡️ LU 2' : '🎯 LU 3'}:
                        </span>
                        <span className="truncate text-[11px] text-slate-300">
                            {selectedPreset === 'LU1'
                                ? (isLongFormat(selectedFormat) ? 'Test anchor batters & format specialists.' : 'Aggressive dashers & power hitters.')
                                : selectedPreset === 'LU2'
                                ? 'Extended batting depth & anchor resistance (AI uses after collapse defeats).'
                                : 'Wicket-taking strike attack & run restriction (AI uses after run defeats).'}
                        </span>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                        {isCurrentActive ? (
                            <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full text-[10px] font-black uppercase flex items-center gap-1">
                                <CheckCircle2 size={12} />
                                <span>Match Active</span>
                            </span>
                        ) : (
                            <button
                                onClick={handleSetActiveMatchLineup}
                                className="px-3 py-1 bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-[10px] rounded-lg uppercase tracking-wider shadow transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                            >
                                <Star size={12} />
                                <span>Set Active</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex-1 flex flex-col min-h-0">
                <div className="flex justify-between items-center mb-2 px-1">
                    <div className="flex items-center gap-2">
                        <h3 className="font-black text-xs uppercase tracking-widest text-slate-500">
                            {selectedPreset} XI <span className="text-teal-500">[{playingXI.length}/11]</span>
                        </h3>
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${playingXI.filter(p => p.isForeign).length <= maxForeignAllowed ? 'bg-sky-500/10 text-sky-400 border-sky-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'}`}>
                            ✈️ Foreign: {playingXI.filter(p => p.isForeign).length}/{maxForeignAllowed}
                        </span>
                    </div>
                    <button
                        onClick={handleRegenerateTacticalPreset}
                        className="text-[10px] bg-teal-600 hover:bg-teal-500 text-white font-black px-3 py-1 rounded-full uppercase transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                        title="Auto-select optimal format specialists for this preset"
                    >
                         <RefreshCw size={11} />
                         <span>Tactical Preset 🔘</span>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                    <DragDropContext onDragEnd={handleOnDragEnd}>
                        <Droppable droppableId="lineup">
                            {(provided) => (
                                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-1.5">
                                    {playingXI.map((player, index) => (
                                        <Draggable {...({ draggableId: player.id, index: index } as any)} key={player.id}>
                                            {(provided: any, snapshot: any) => (
                                                <div
                                                    ref={provided.innerRef}
                                                    {...provided.draggableProps}
                                                    className={`group relative flex items-center bg-white dark:bg-slate-900 border ${snapshot.isDragging ? 'border-teal-400 ring-4 ring-teal-500/25 shadow-2xl scale-[1.01] z-50' : 'border-slate-200 dark:border-slate-800'} p-2 rounded-xl transition-shadow ${playerToSwap?.id === player.id ? 'bg-teal-50 dark:bg-teal-900/30' : ''}`}
                                                >
                                                    {/* Wide Touch-Friendly Drag Zone (Handle + Order Number) */}
                                                    <div
                                                        {...provided.dragHandleProps}
                                                        className="flex items-center justify-center gap-1.5 mr-2 px-2 py-2.5 -my-1 -ml-1 rounded-lg bg-slate-100/70 dark:bg-white/5 hover:bg-teal-500/20 text-slate-400 dark:text-slate-400 hover:text-teal-300 transition-colors touch-none cursor-grab active:cursor-grabbing shrink-0 select-none min-w-[54px]"
                                                        title="Drag to reorder batting position"
                                                    >
                                                        <Icons.DragHandle />
                                                        <div className="flex flex-col items-center w-5">
                                                            <span className="text-[11px] font-black text-slate-600 dark:text-slate-200 tabular-nums">{index + 1}</span>
                                                            <div className="w-1.5 h-1.5 rounded-full bg-teal-400/50 mt-0.5"></div>
                                                        </div>
                                                    </div>

                                                    <div 
                                                        className="flex-1 min-w-0 cursor-pointer hover:opacity-80 transition-all"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (setSelectedPlayer && setScreen) {
                                                                playSFX('click');
                                                                setSelectedPlayer(player);
                                                                setScreen('PLAYER_PROFILE');
                                                            }
                                                        }}
                                                        title="Click to view Player Performance & Stats Trend"
                                                    >
                                                        {/* Player Name at top with country flag */}
                                                        <div className="mb-1 flex items-center gap-1.5 min-w-0">
                                                            <CountryFlag nationality={player.nationality} size="xs" />
                                                            <span className="font-broadcast text-sm text-slate-900 dark:text-white truncate block tracking-wide uppercase">
                                                                {player.name}
                                                            </span>
                                                        </div>

                                                        {/* Badges & Player Details underneath */}
                                                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black text-white shrink-0 ${getRoleColor(player.role)}`}>{player.role}</span>
                                                            {player.id === captainId && (
                                                                <span className="bg-yellow-500 text-[9px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                                    <span>⭐ C</span>
                                                                </span>
                                                            )}
                                                            {player.id === viceCaptainId && (
                                                                <span className="bg-amber-600 text-[9px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                                    <span>🎖️ VC</span>
                                                                </span>
                                                            )}
                                                            {player.role === PlayerRole.WICKET_KEEPER && (
                                                                <span className="bg-purple-600 text-[9px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                                    <span>🧤 WK</span>
                                                                </span>
                                                            )}
                                                            {index < 2 && (
                                                                <span className="bg-teal-600 text-[9px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                                    <span>🏏 OP</span>
                                                                </span>
                                                            )}
                                                            {player.isForeign && (
                                                                isAssociateNation(player.nationality)
                                                                    ? <span className="text-[8px] bg-emerald-600 text-white font-extrabold px-1.5 py-0.5 rounded shadow-sm shrink-0">🌐 ASSOC</span>
                                                                    : <span className="text-[8px] bg-sky-500 text-white font-extrabold px-1.5 py-0.5 rounded shadow-sm shrink-0">✈️ F</span>
                                                            )}
                                                            <div className="flex items-center gap-2 text-[9px] text-slate-400 font-bold ml-1 flex-wrap">
                                                                <span>Age {player.age}</span>
                                                                <span>·</span>
                                                                <span className="text-slate-600 dark:text-slate-300">Bat {player.battingSkill}</span>
                                                                <span>·</span>
                                                                <span className="text-teal-600 dark:text-teal-400">Bowl {player.secondarySkill}</span>
                                                                {(player.contractClauses?.restMatchesRemaining || 0) > 0 ? (
                                                                    <>
                                                                        <span>·</span>
                                                                        <span className="text-rose-400">REST {player.contractClauses?.restMatchesRemaining}m</span>
                                                                    </>
                                                                ) : player.contractClauses?.allowOptionalRest ? (
                                                                    <>
                                                                        <span>·</span>
                                                                        <span className="text-cyan-400">Flex-Rest</span>
                                                                    </>
                                                                ) : null}
                                                                {player.nationality && (
                                                                    <>
                                                                        <span>·</span>
                                                                        <span>{player.nationality}</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Role Assignment Buttons */}
                                                    <div className="flex items-center gap-1 shrink-0 ml-2">
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); toggleRole(player.id, 'OP'); }}
                                                            className={`p-1.5 rounded-lg transition-all ${index < 2 ? 'bg-teal-500 text-white' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                                            title={index < 2 ? "Opening Batter" : "Move to Opener"}
                                                        >
                                                            <span className="text-[10px] font-black">OP</span>
                                                        </button>
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); setCaptain(player.id === captainId ? null : player.id); }}
                                                            className={`p-1.5 rounded-lg transition-all ${player.id === captainId ? 'bg-yellow-500 text-white shadow-sm' : 'text-slate-400 hover:bg-yellow-500/10 hover:text-yellow-500'}`}
                                                            title={player.id === captainId ? "Remove Captain" : "Make Captain"}
                                                        >
                                                            <Icons.Trophy className="h-4 w-4" />
                                                        </button>
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); setViceCaptain(player.id === viceCaptainId ? null : player.id); }}
                                                            className={`p-1.5 rounded-lg transition-all ${player.id === viceCaptainId ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-400 hover:bg-amber-500/10 hover:text-amber-500'}`}
                                                            title={player.id === viceCaptainId ? "Remove Vice-Captain" : "Make Vice-Captain"}
                                                        >
                                                            <span className="text-[10px] font-black">VC</span>
                                                        </button>
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); selectPlayerForSwap(player); }}
                                                            className={`p-1.5 rounded-lg transition-all text-red-500 hover:bg-red-500/10`}
                                                            title="Swap with bench"
                                                        >
                                                            <Icons.RemoveCircle className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </Draggable>
                                    ))}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </DragDropContext>

                    {/* Bench Section */}
                    <div className="mt-8">
                        <div className="sticky top-0 bg-[#0d051f]/95 z-10 py-2 border-b border-white/10 mb-3 flex justify-between items-center">
                            <h3 className="font-broadcast text-xs uppercase tracking-widest text-purple-200/70">Subs &amp; Reserves</h3>
                            {playerToSwap && (
                                <span className="text-[10px] bg-fuchsia-600 text-white px-2.5 py-0.5 rounded font-black uppercase">Select replacement</span>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            {bench.map((player) => (
                                <div key={player.id} className={`flex items-center bg-slate-900 border ${player.injury ? 'border-amber-500/60' : 'border-slate-800'} p-2 rounded-xl`}>
                                    <div 
                                        className="flex-1 min-w-0 ml-1 cursor-pointer hover:opacity-80 transition-all"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (setSelectedPlayer && setScreen) {
                                                playSFX('click');
                                                setSelectedPlayer(player);
                                                setScreen('PLAYER_PROFILE');
                                            }
                                        }}
                                        title="Click to view Player Performance & Stats Trend"
                                    >
                                        {/* Player Name at top with country flag */}
                                        <div className="mb-1 flex items-center gap-1.5 min-w-0">
                                            <CountryFlag nationality={player.nationality} size="xs" />
                                            <span className="font-broadcast text-sm text-white truncate block tracking-wide uppercase">
                                                {player.name}
                                            </span>
                                        </div>

                                        {/* Badges & Player Details underneath */}
                                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black text-white shrink-0 ${getRoleColor(player.role)}`}>{player.role}</span>
                                            {player.isForeign && (
                                                isAssociateNation(player.nationality)
                                                    ? <span className="text-[8px] bg-emerald-600 text-white font-extrabold px-1.5 py-0.5 rounded shadow-sm shrink-0">🌐 ASSOC</span>
                                                    : <span className="text-[8px] bg-sky-500 text-white font-extrabold px-1.5 py-0.5 rounded shadow-sm shrink-0">✈️ F</span>
                                            )}
                                            <div className="flex items-center gap-2 text-[9px] text-slate-400 font-bold ml-1 tabular-nums">
                                                <span>Age {player.age}</span>
                                                <span>•</span>
                                                <span className="text-slate-300">Bat {player.battingSkill}</span>
                                                <span>•</span>
                                                <span className="text-teal-400">Bowl {player.secondarySkill}</span>
                                                {player.nationality && (
                                                    <>
                                                        <span>•</span>
                                                        <span>{player.nationality}</span>
                                                    </>
                                                )}
                                                {player.injury && <span className="text-[9px] text-amber-400 font-black">! INJURED</span>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {player.injury && (
                                            <button 
                                                onClick={() => useFirstAid(player.id)}
                                                className="p-1 px-2.5 bg-red-600 text-white text-[8px] font-black rounded-lg hover:bg-red-500 transition-colors uppercase shadow-sm"
                                            >
                                                Medic
                                            </button>
                                        )}
                                        <button 
                                            disabled={!playerToSwap || !!player.injury || Boolean(playerToSwap && !playerToSwap.isForeign && player.isForeign && playingXI.filter(p => p.isForeign).length >= maxForeignAllowed)}
                                            onClick={() => completeSwap(player)}
                                            className={`p-2 rounded-xl transition-all ${playerToSwap ? 'bg-teal-600 text-white shadow-lg shadow-teal-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}
                                        >
                                            <Icons.PlusCircle className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Medical treatment modal */}
            {showFirstAidModal && (
                <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-800 rounded-3xl border border-slate-700 w-full max-w-sm p-6 shadow-2xl scale-in-center">
                        <h3 className="text-white font-black text-xl mb-2">Medical Emergency</h3>
                        <p className="text-slate-400 text-sm mb-6">Select treatment for <span className="text-teal-400 font-bold">{showFirstAidModal.name}</span>:</p>
                        <div className="space-y-2">
                            {['quick', 'emergency', 'save'].map((action) => (
                                <button 
                                    key={action}
                                    onClick={() => handleFirstAidAction(action as any)}
                                    className="w-full p-4 bg-slate-700/50 hover:bg-teal-600 border border-slate-600/50 hover:border-teal-400 rounded-2xl text-left transition-all flex items-center gap-4 group"
                                >
                                    <span className="text-2xl group-hover:scale-110 transition-transform">{action === 'quick' ? '⚡' : action === 'emergency' ? '🚑' : '🏛️'}</span>
                                    <div>
                                        <p className="text-white font-bold text-sm capitalize">{action} Mode</p>
                                        <p className="text-[10px] text-slate-400 uppercase">{action === 'quick' ? 'Speed up recovery' : action === 'emergency' ? 'Play immediately' : 'Season rescue'}</p>
                                    </div>
                                </button>
                            ))}
                            <button 
                                onClick={() => setShowFirstAidModal(null)}
                                className="w-full py-4 text-slate-500 font-bold hover:text-white transition-colors text-sm"
                            >
                                Dismiss
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Lineups;
