
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameData, Player, PlayerRole, Format, BattingStyle, ScoreLimits, Ground, PlayerFaceAttributes, PlayerStats } from '../../types';
import { getBatterTier, BATTING_PROFILES, getBatterProfile, getRoleColor, getRoleFullName, getBattingStyleLabel, BATTING_STYLE_OPTIONS } from '../../utils';
import { PITCH_TYPES, generateInitialStats } from '../../data';
import { generateProceduralAvatar } from '../../utils/players/kitManager';
import { 
    SKIN_TONES, 
    HAIR_COLORS, 
    HAIR_STYLES, 
    BEARD_STYLES, 
    HEADGEAR_OPTIONS, 
    REALISTIC_FACE_PRESETS, 
    deriveDefaultFaceAttributes, 
    generateRealisticFaceSVG 
} from '../../utils/players/faceManager';
import { Camera, Upload, Trash2, Link as LinkIcon, Sparkles, Smile, Shuffle, ChevronDown, ChevronUp, UserCheck, Shirt, User, MapPin, ScrollText, Wrench } from 'lucide-react';
import { JerseyEditor } from './JerseyEditor';
import { BroadcastBackdrop } from '../match/BroadcastGraphics';

interface EditorProps {
    gameData: GameData;
    handleUpdatePlayer: (player: Player) => void;
    handleCreatePlayer: (player: Player) => void;
    handleUpdateGround: (code: string, updates: Partial<Ground> | string) => void;
    handleUpdateScoreLimits: (groundCode: string, format: Format, field: keyof ScoreLimits, value: any, inning: number) => void;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    initialPlayer?: Player | null;
}

const Editor: React.FC<EditorProps> = ({ gameData, handleUpdatePlayer, handleCreatePlayer, handleUpdateGround, handleUpdateScoreLimits, setGameData, initialPlayer }) => {
    const [editType, setEditType] = useState<'players' | 'jerseys' | 'grounds' | 'rules'>('players');
    const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(initialPlayer || null);
    const [isCreating, setIsCreating] = useState(false);
    const [editorFormatTab, setEditorFormatTab] = useState<Format>(Format.T20);
    const [playerSubTab, setPlayerSubTab] = useState<'profile' | 'stats'>('profile');
    const [showUrlInput, setShowUrlInput] = useState(false);
    const [faceEditorOpen, setFaceEditorOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (initialPlayer) {
            setSelectedPlayer(initialPlayer);
            setEditType('players');
        }
    }, [initialPlayer]);

    const handleStatChange = (field: string, value: string) => {
        if (!selectedPlayer) return;
        const numVal = value === '' ? 0 : parseFloat(value);

        setSelectedPlayer(prev => {
            if (!prev) return null;
            const currentStats = (prev.stats || {}) as any;
            const initialForFormat = generateInitialStats()[editorFormatTab] || {
                matches: 0, runs: 0, ballsFaced: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0,
                highestScore: 0, average: 0, strikeRate: 0, wickets: 0, overs: '0.0', maidens: 0,
                runsConceded: 0, ballsBowled: 0, bowlingAverage: 0, economy: 0, bowlingStrikeRate: 0,
                bestBowling: '0/0', threeWicketHauls: 0, fiveWicketHauls: 0, catches: 0, runOuts: 0,
                totalDismissals: 0, notOuts: 0, dismissals: 0, inningsBatting: 0, inningsBowling: 0,
                fastestFifty: 0, fastestHundred: 0
            };
            const formatStats = { ...(currentStats[editorFormatTab] || initialForFormat) };
            formatStats[field] = field === 'bestBowling' || field === 'overs' ? value : isNaN(numVal) ? 0 : numVal;
            return {
                ...prev,
                stats: {
                    ...currentStats,
                    [editorFormatTab]: formatStats
                }
            } as Player;
        });
    };

    const getPlayerProfileForFormat = useCallback((player: Player, format: Format) => {
        const custom = player.customProfiles?.[format];
        if (custom && custom.avg > 0 && custom.sr > 0) {
            return custom;
        }
        const tier = getBatterTier(player.battingSkill);
        const style = player.style;
        return getBatterProfile(format, tier, style);
    }, []);

    const handleProfileChange = (field: 'avg' | 'sr', value: string) => {
        if (!selectedPlayer) return;
        const numericValue = value ? parseFloat(value) : 0;
        if (isNaN(numericValue)) return;

        setSelectedPlayer(prev => {
            if (!prev) return null;
            const newProfiles = { ...(prev.customProfiles || {}) };
            const newFormatProfile = { avg: 0, sr: 0, ...(newProfiles[editorFormatTab] || {}) };
            newFormatProfile[field] = numericValue;

            if (newFormatProfile.avg <= 0 && newFormatProfile.sr <= 0) {
                delete newProfiles[editorFormatTab];
            } else {
                newProfiles[editorFormatTab] = newFormatProfile;
            }

            if (Object.keys(newProfiles).length === 0) {
                const updatedPlayer = {...prev};
                delete updatedPlayer.customProfiles;
                return updatedPlayer;
            }
            return { ...prev, customProfiles: newProfiles };
        });
    };

    const handleSelectPlayer = (playerId: string) => {
        setIsCreating(false);
        setSelectedPlayer(gameData.allPlayers.find(p => p.id === playerId) || null);
    };

    const handleAddNewPlayer = () => {
        setIsCreating(true);
        setSelectedPlayer({
            id: `new-player-${Date.now()}`,
            name: '',
            age: 22,
            nationality: 'Local',
            role: PlayerRole.BATSMAN,
            battingSkill: 50,
            secondarySkill: 10,
            style: 'N',
            isOpener: false,
            isForeign: false,
            stats: generateInitialStats()
        });
    }

    const savePlayer = () => {
        if (!selectedPlayer) return;
        if (isCreating) {
            handleCreatePlayer(selectedPlayer);
        } else {
            handleUpdatePlayer(selectedPlayer);
        }
        setSelectedPlayer(null);
        setIsCreating(false);
    }

    const handleGroundChange = (code: string, field: keyof Ground, value: any) => {
        if (field === 'pitch') {
            // Maintain backward compatibility if the function expects a string for pitch only
            // But prefer object update
            handleUpdateGround(code, { pitch: value });
        } else {
            handleUpdateGround(code, { [field]: value });
        }
    };

    const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !selectedPlayer) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            if (dataUrl) {
                setSelectedPlayer(prev => prev ? { ...prev, image: dataUrl, avatar: dataUrl } : null);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files?.[0];
        if (!file || !selectedPlayer) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            if (dataUrl) {
                setSelectedPlayer(prev => prev ? { ...prev, image: dataUrl, avatar: dataUrl } : null);
            }
        };
        reader.readAsDataURL(file);
    };

    const renderPlayerEditor = () => {
        if (!selectedPlayer) return null;
        const defaultProfile = getPlayerProfileForFormat(selectedPlayer, editorFormatTab);
        const customAvg = selectedPlayer.customProfiles?.[editorFormatTab]?.avg;
        const customSR = selectedPlayer.customProfiles?.[editorFormatTab]?.sr;

        const currentFormatStats: any = (selectedPlayer.stats?.[editorFormatTab] as any) || {
            matches: 0, inningsBatting: 0, inningsBowling: 0, runs: 0, ballsFaced: 0, fours: 0, sixes: 0,
            highestScore: 0, average: 0, strikeRate: 0, fifties: 0, hundreds: 0, notOuts: 0,
            wickets: 0, overs: '0.0', maidens: 0, runsConceded: 0, bowlingAverage: 0, ballsBowled: 0,
            economy: 0, bestBowling: '0/0', threeWicketHauls: 0, fiveWicketHauls: 0,
            catches: 0, runOuts: 0
        };

        return (
            <div className="p-2 sm:p-4 space-y-3 max-w-xl mx-auto">
                 {/* Player Sub-Tab Switcher: Profile vs Stats */}
                 <div className="flex bg-gray-200 dark:bg-gray-800 p-1 rounded-xl mb-3 border border-gray-300 dark:border-gray-700">
                     <button
                         type="button"
                         onClick={() => setPlayerSubTab('profile')}
                         className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                             playerSubTab === 'profile' ? 'bg-teal-500 text-white shadow' : 'text-gray-600 dark:text-gray-400 hover:text-white'
                         }`}
                     >
                         👤 Profile &amp; Appearance
                     </button>
                     <button
                         type="button"
                         onClick={() => setPlayerSubTab('stats')}
                         className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                             playerSubTab === 'stats' ? 'bg-teal-500 text-white shadow' : 'text-gray-600 dark:text-gray-400 hover:text-white'
                         }`}
                     >
                         📊 Career Stats &amp; Ratings
                     </button>
                 </div>

                 {playerSubTab === 'profile' ? (
                     <>
                 {/* Player Photo / Avatar Card */}
                 <div className="bg-slate-100 dark:bg-gray-800/90 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col sm:flex-row items-center gap-4">
                     <div 
                         onDragOver={e => e.preventDefault()}
                         onDrop={handleDrop}
                         onClick={() => fileInputRef.current?.click()}
                         className="relative group w-24 h-24 rounded-2xl overflow-hidden border-2 border-dashed border-teal-500/70 bg-slate-900 flex items-center justify-center shadow-md cursor-pointer shrink-0"
                         title="Click to upload or drag & drop a photo"
                     >
                         <img 
                             src={
                                 selectedPlayer.image ||
                                 (selectedPlayer.faceAttributes
                                     ? generateRealisticFaceSVG(selectedPlayer.faceAttributes, undefined, { playerName: selectedPlayer.name, role: selectedPlayer.role })
                                     : generateProceduralAvatar(selectedPlayer))
                             } 
                             alt={selectedPlayer.name || 'Player Avatar'} 
                             className="w-full h-full object-cover" 
                         />
                         <div className="absolute inset-0 bg-slate-950/75 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold">
                             <Camera className="w-5 h-5 mb-0.5 text-teal-400" />
                             <span>Change</span>
                         </div>
                     </div>

                     <div className="flex-1 w-full space-y-2 text-left">
                         <div className="flex items-center justify-between">
                             <div>
                                 <span className="text-xs font-bold text-gray-800 dark:text-gray-200">Player Photo</span>
                                 <span className="text-[10px] text-gray-500 dark:text-gray-400 ml-1.5">
                                     {selectedPlayer.image ? 'Custom Photo' : 'Procedural Kit Avatar'}
                                 </span>
                             </div>
                             {selectedPlayer.image && (
                                 <button
                                     type="button"
                                     onClick={() => setSelectedPlayer(prev => prev ? { ...prev, image: undefined, avatar: undefined } : null)}
                                     className="text-[11px] text-red-500 hover:text-red-400 flex items-center gap-1 font-semibold cursor-pointer"
                                 >
                                     <Trash2 className="w-3 h-3" /> Reset
                                 </button>
                             )}
                         </div>

                         <div className="flex flex-wrap gap-2">
                             <button
                                 type="button"
                                 onClick={() => fileInputRef.current?.click()}
                                 className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                             >
                                 <Upload className="w-3.5 h-3.5" /> Upload Photo
                             </button>
                             <button
                                 type="button"
                                 onClick={() => setFaceEditorOpen(prev => !prev)}
                                 className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                             >
                                 <Smile className="w-3.5 h-3.5" /> {faceEditorOpen ? 'Hide Face Studio' : 'Realistic Face Studio'}
                             </button>
                             <button
                                 type="button"
                                 onClick={() => setShowUrlInput(prev => !prev)}
                                 className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                             >
                                 <LinkIcon className="w-3.5 h-3.5" /> {showUrlInput ? 'Hide URL' : 'Image URL'}
                             </button>
                         </div>

                         {/* Realistic Face Studio Expansion Panel */}
                         {faceEditorOpen && (() => {
                             const currentAttrs = selectedPlayer.faceAttributes || deriveDefaultFaceAttributes(selectedPlayer);

                             const updateAttrs = (patch: Partial<PlayerFaceAttributes>) => {
                                 setSelectedPlayer(prev => {
                                     if (!prev) return null;
                                     const base = prev.faceAttributes || deriveDefaultFaceAttributes(prev);
                                     return {
                                         ...prev,
                                         faceAttributes: { ...base, ...patch },
                                         image: undefined,
                                         avatar: undefined
                                     };
                                 });
                             };

                             const updateAttr = <K extends keyof PlayerFaceAttributes>(key: K, val: PlayerFaceAttributes[K]) => {
                                 updateAttrs({ [key]: val });
                             };

                             const applyPreset = (preset: typeof REALISTIC_FACE_PRESETS[0]) => {
                                 setSelectedPlayer(prev => prev ? {
                                     ...prev,
                                     faceAttributes: { ...preset.attributes },
                                     image: undefined,
                                     avatar: undefined
                                 } : null);
                             };

                             const randomizeFace = () => {
                                 const randomSkin = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
                                 const randomHair = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)].id;
                                 const randomHairColor = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)].hex;
                                 const randomBeard = BEARD_STYLES[Math.floor(Math.random() * BEARD_STYLES.length)].id;
                                 const randomHeadgear = HEADGEAR_OPTIONS[Math.floor(Math.random() * HEADGEAR_OPTIONS.length)].id;
                                 const expressions: PlayerFaceAttributes['expression'][] = ['focused', 'smiling', 'fierce', 'calm'];
                                 const randomExpr = expressions[Math.floor(Math.random() * expressions.length)];

                                 setSelectedPlayer(prev => prev ? {
                                     ...prev,
                                     faceAttributes: {
                                         ...currentAttrs,
                                         skinToneId: randomSkin.id,
                                         skinTone: randomSkin.base,
                                         hairStyle: randomHair,
                                         hairColor: randomHairColor,
                                         beardStyle: randomBeard,
                                         headgear: randomHeadgear,
                                         expression: randomExpr
                                     },
                                     image: undefined,
                                     avatar: undefined
                                 } : null);
                             };

                             return (
                                 <div className="mt-3 p-3 bg-white dark:bg-gray-900 rounded-xl border border-indigo-500/30 shadow-inner space-y-3">
                                     <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-2">
                                         <span className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                                             <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                             Realistic Face & Facial Hair Studio
                                         </span>
                                         <button
                                             type="button"
                                             onClick={randomizeFace}
                                             className="px-2 py-1 text-[11px] font-semibold bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg flex items-center gap-1 text-gray-700 dark:text-gray-300"
                                         >
                                             <Shuffle className="w-3 h-3 text-indigo-400" /> Randomize
                                         </button>
                                     </div>

                                     {/* Quick Star Presets */}
                                     <div>
                                         <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Star Face Presets</span>
                                         <div className="flex gap-1.5 overflow-x-auto pb-1">
                                             {REALISTIC_FACE_PRESETS.map(preset => (
                                                 <button
                                                     key={preset.id}
                                                     type="button"
                                                     onClick={() => applyPreset(preset)}
                                                     className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-indigo-500/20 hover:text-indigo-400 text-[11px] font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap shrink-0 border border-transparent hover:border-indigo-500/40 transition-colors"
                                                 >
                                                     {preset.name}
                                                 </button>
                                             ))}
                                         </div>
                                     </div>

                                     {/* Skin Tone Selector */}
                                     <div>
                                         <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Skin Tone</span>
                                         <div className="flex gap-2 items-center flex-wrap">
                                             {SKIN_TONES.map(tone => {
                                                 const currentHex = (currentAttrs.skinTone || SKIN_TONES.find(t => t.id === currentAttrs.skinToneId)?.base || '').toLowerCase();
                                                 const isSelected = (currentAttrs.skinToneId === tone.id) || (currentHex !== '' && currentHex === tone.base.toLowerCase());
                                                 return (
                                                     <button
                                                         key={tone.id}
                                                         type="button"
                                                         onClick={() => updateAttrs({ skinToneId: tone.id, skinTone: tone.base })}
                                                         className={`w-6 h-6 rounded-full border-2 transition-transform ${isSelected ? 'scale-110 border-indigo-500 shadow-md ring-2 ring-indigo-400/40' : 'border-white/50 hover:scale-105'}`}
                                                         style={{ backgroundColor: tone.base }}
                                                         title={tone.name}
                                                     />
                                                 );
                                             })}
                                         </div>
                                     </div>

                                     {/* Hair Style & Color */}
                                     <div className="grid grid-cols-2 gap-2">
                                         <div>
                                             <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Hair Cut</label>
                                             <select
                                                 value={currentAttrs.hairStyle}
                                                 onChange={e => updateAttr('hairStyle', e.target.value as any)}
                                                 className="w-full text-xs p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 font-semibold"
                                             >
                                                 {HAIR_STYLES.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                                             </select>
                                         </div>
                                         <div>
                                             <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Hair Color</label>
                                             <select
                                                 value={currentAttrs.hairColor}
                                                 onChange={e => updateAttr('hairColor', e.target.value)}
                                                 className="w-full text-xs p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 font-semibold"
                                             >
                                                 {HAIR_COLORS.map(c => <option key={c.id} value={c.hex}>{c.name}</option>)}
                                             </select>
                                         </div>
                                     </div>

                                     {/* Beard & Facial Hair */}
                                     <div className="grid grid-cols-2 gap-2">
                                         <div>
                                             <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Beard & Stubble</label>
                                             <select
                                                 value={currentAttrs.beardStyle}
                                                 onChange={e => updateAttr('beardStyle', e.target.value as any)}
                                                 className="w-full text-xs p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 font-semibold"
                                             >
                                                 {BEARD_STYLES.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                             </select>
                                         </div>
                                         <div>
                                             <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Headgear</label>
                                             <select
                                                 value={currentAttrs.headgear}
                                                 onChange={e => updateAttr('headgear', e.target.value as any)}
                                                 className="w-full text-xs p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 font-semibold"
                                             >
                                                 {HEADGEAR_OPTIONS.map(hg => <option key={hg.id} value={hg.id}>{hg.name}</option>)}
                                             </select>
                                         </div>
                                     </div>

                                     {/* Expression & Eye Color */}
                                     <div className="grid grid-cols-2 gap-2">
                                         <div>
                                             <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Expression</label>
                                             <select
                                                 value={currentAttrs.expression}
                                                 onChange={e => updateAttr('expression', e.target.value as any)}
                                                 className="w-full text-xs p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 font-semibold capitalize"
                                             >
                                                 <option value="focused">Focused</option>
                                                 <option value="smiling">Smiling Friendly</option>
                                                 <option value="fierce">Fierce Competitor</option>
                                                 <option value="calm">Calm Composure</option>
                                             </select>
                                         </div>
                                         <div>
                                             <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Eye Iris</label>
                                             <select
                                                 value={currentAttrs.eyeColor}
                                                 onChange={e => updateAttr('eyeColor', e.target.value)}
                                                 className="w-full text-xs p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 font-semibold"
                                             >
                                                 <option value="#2b1a11">Dark Espresso</option>
                                                 <option value="#4a2e1b">Amber Hazel</option>
                                                 <option value="#2e4a32">Emerald Green</option>
                                                 <option value="#26425a">Steel Blue</option>
                                             </select>
                                         </div>
                                     </div>
                                 </div>
                             );
                         })()}

                         {showUrlInput && (
                             <div className="flex items-center gap-2 pt-1">
                                 <input
                                     type="text"
                                     placeholder="Paste image URL (https://...)"
                                     value={selectedPlayer.image || ''}
                                     onChange={e => setSelectedPlayer(prev => prev ? { ...prev, image: e.target.value, avatar: e.target.value } : null)}
                                     className="flex-1 text-xs p-1.5 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 focus:outline-none focus:border-teal-500"
                                 />
                             </div>
                         )}

                         <input
                             type="file"
                             ref={fileInputRef}
                             onChange={handleImageFileUpload}
                             accept="image/*"
                             className="hidden"
                         />
                         <p className="text-[10px] text-gray-500 dark:text-gray-400">
                             Supports PNG, JPG, WebP. Click avatar or Upload button.
                         </p>
                     </div>
                 </div>

                 <input type="text" value={selectedPlayer.name} onChange={e => setSelectedPlayer({...selectedPlayer, name: e.target.value})} placeholder="Name" className="w-full p-2 rounded bg-white dark:bg-gray-800" />
                 <select value={selectedPlayer.role} onChange={e => setSelectedPlayer({...selectedPlayer, role: e.target.value as PlayerRole})} className="w-full p-2 rounded bg-white dark:bg-gray-800">
                    {Object.values(PlayerRole).map(r => <option key={r} value={r}>{getRoleFullName(r)}</option>)}
                 </select>
                <select value={selectedPlayer.style} onChange={e => setSelectedPlayer({...selectedPlayer, style: e.target.value as BattingStyle})} className="w-full p-2 rounded bg-white dark:bg-gray-800">
                    {BATTING_STYLE_OPTIONS.map(s => <option key={s} value={s}>{getBattingStyleLabel(s)}</option>)}
                 </select>

                 {/* Handedness & Bowling Style */}
                 <div className="grid grid-cols-2 gap-2">
                     <div>
                         <label className="text-[11px] font-semibold text-gray-500 uppercase block mb-1">Batting Hand</label>
                         <select 
                             value={selectedPlayer.battingHand || 'R'} 
                             onChange={e => setSelectedPlayer({...selectedPlayer, battingHand: e.target.value as 'R' | 'L'})}
                             className="w-full p-2 rounded bg-white dark:bg-gray-800 text-sm font-medium border border-gray-300 dark:border-gray-700"
                         >
                             <option value="R">Right Hand Bat (RHB)</option>
                             <option value="L">Left Hand Bat (LHB)</option>
                         </select>
                     </div>
                     <div>
                         <label className="text-[11px] font-semibold text-gray-500 uppercase block mb-1">Bowling Arm</label>
                         <select 
                             value={selectedPlayer.bowlingHand || 'R'} 
                             onChange={e => setSelectedPlayer({...selectedPlayer, bowlingHand: e.target.value as 'R' | 'L'})}
                             className="w-full p-2 rounded bg-white dark:bg-gray-800 text-sm font-medium border border-gray-300 dark:border-gray-700"
                         >
                             <option value="R">Right Arm (RA)</option>
                             <option value="L">Left Arm (LA)</option>
                         </select>
                     </div>
                 </div>

                 <div>
                     <label className="text-[11px] font-semibold text-gray-500 uppercase block mb-1">Bowling Style / Variation</label>
                     <select 
                         value={selectedPlayer.bowlingSubType || 'none'} 
                         onChange={e => setSelectedPlayer({...selectedPlayer, bowlingSubType: e.target.value === 'none' ? undefined : e.target.value as any})}
                         className="w-full p-2 rounded bg-white dark:bg-gray-800 text-sm font-medium border border-gray-300 dark:border-gray-700"
                     >
                         <option value="none">Standard / Unspecified</option>
                         <option value="fb">Fast Bowler (Express Pace)</option>
                         <option value="fbs">Fast Medium (Seam & Swing)</option>
                         <option value="m">Medium Pacer (Control)</option>
                         <option value="os">Off Spin (Finger Spin)</option>
                         <option value="ls">Leg Spin (Wrist Spin)</option>
                         <option value="laos">Left-Arm Orthodox Spin</option>
                         <option value="lac">Left-Arm Chinaman (Wrist Spin)</option>
                     </select>
                 </div>
                 <div className="flex items-center space-x-2"><span>Batting</span><input type="range" min="1" max="99" value={selectedPlayer.battingSkill} onChange={e => setSelectedPlayer({...selectedPlayer, battingSkill: +e.target.value})} className="w-full" /><span>{selectedPlayer.battingSkill}</span></div>
                 <div className="flex items-center space-x-2"><span>Bowling</span><input type="range" min="1" max="99" value={selectedPlayer.secondarySkill} onChange={e => setSelectedPlayer({...selectedPlayer, secondarySkill: +e.target.value})} className="w-full" /><span>{selectedPlayer.secondarySkill}</span></div>
                 <div className="flex items-center justify-between"><label>Is Opener?</label><input type="checkbox" checked={selectedPlayer.isOpener} onChange={e => setSelectedPlayer({...selectedPlayer, isOpener: e.target.checked})} className="h-5 w-5" /></div>
                 <div className="flex items-center justify-between"><label>Is Foreign?</label><input type="checkbox" checked={selectedPlayer.isForeign} onChange={e => setSelectedPlayer({...selectedPlayer, isForeign: e.target.checked})} className="h-5 w-5" /></div>
                 <div className="border-t border-gray-300 dark:border-gray-700 pt-2 mt-3">
                    <p className="text-center font-semibold text-sm mb-1">Custom Batting Profile</p>
                    <div className="flex justify-center overflow-x-auto border-b border-gray-300 dark:border-gray-700 mb-2 pb-2">
                        {Object.values(Format).map(f => (
                            <button key={f} onClick={() => setEditorFormatTab(f)} className={`px-3 py-1 text-xs font-semibold whitespace-nowrap ${editorFormatTab === f ? 'border-b-2 border-teal-500 text-teal-500' : 'text-gray-500'}`}>{f}</button>
                        ))}
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                        <span>Target Avg</span>
                        <input type="number" value={customAvg || ''} onChange={e => handleProfileChange('avg', e.target.value)} placeholder={`Default: ${defaultProfile.avg}`} className="w-full p-1 rounded bg-white dark:bg-gray-800" />
                    </div>
                    <div className="flex items-center space-x-2 text-sm mt-1">
                        <span>Target SR</span>
                        <input type="number" value={customSR || ''} onChange={e => handleProfileChange('sr', e.target.value)} placeholder={`Default: ${defaultProfile.sr}`} className="w-full p-1 rounded bg-white dark:bg-gray-800" />
                    </div>
                 </div>
                 </>
                 ) : (
                 /* TAB 2: CAREER STATS & RATINGS EDITOR */
                 <div className="space-y-4">
                     {/* Format Switcher */}
                     <div className="bg-slate-100 dark:bg-gray-800/90 p-2 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col gap-2">
                         <div className="flex items-center justify-between text-xs font-bold text-gray-700 dark:text-gray-300">
                             <span>Select Match Format to Edit:</span>
                             <span className="text-teal-500 font-extrabold">{editorFormatTab}</span>
                         </div>
                         <div className="flex bg-gray-200 dark:bg-gray-900 p-1 rounded-lg overflow-x-auto gap-1">
                             {Object.values(Format).map(fmt => (
                                 <button
                                     key={fmt}
                                     type="button"
                                     onClick={() => setEditorFormatTab(fmt)}
                                     className={`flex-1 py-1.5 px-2.5 rounded text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                                         editorFormatTab === fmt
                                             ? 'bg-teal-500 text-white shadow'
                                             : 'text-gray-600 dark:text-gray-400 hover:text-white'
                                     }`}
                                 >
                                     {fmt}
                                 </button>
                             ))}
                         </div>
                     </div>

                     {/* Quick Utility Tools */}
                     <div className="flex flex-wrap gap-2 items-center justify-between bg-teal-500/10 border border-teal-500/30 p-2.5 rounded-xl">
                         <span className="text-xs font-bold text-teal-400">Quick Tools:</span>
                         <div className="flex flex-wrap gap-1.5">
                             <button
                                 type="button"
                                 onClick={() => {
                                     const cur = currentFormatStats;
                                     const outs = Math.max(1, (cur.inningsBatting || 1) - (cur.notOuts || 0));
                                     const calcAvg = Number(((cur.runs || 0) / outs).toFixed(2));
                                     const calcSR = cur.ballsFaced ? Number((((cur.runs || 0) / cur.ballsFaced) * 100).toFixed(1)) : 0;
                                     const oversFloat = parseFloat(String(cur.overs)) || 0;
                                     const totalBallsBowled = cur.ballsBowled || Math.floor(oversFloat) * 6 + Math.round((oversFloat % 1) * 10);
                                     const calcEco = totalBallsBowled > 0 ? Number((((cur.runsConceded || 0) / totalBallsBowled) * 6).toFixed(2)) : 0;
                                     const calcBowlAvg = (cur.wickets || 0) > 0 ? Number(((cur.runsConceded || 0) / cur.wickets).toFixed(2)) : 0;
                                     const calcBowlSR = (cur.wickets || 0) > 0 && totalBallsBowled > 0 ? Number((totalBallsBowled / cur.wickets).toFixed(1)) : 0;

                                     handleStatChange('average', String(calcAvg));
                                     handleStatChange('strikeRate', String(calcSR));
                                     handleStatChange('economy', String(calcEco));
                                     handleStatChange('bowlingAverage', String(calcBowlAvg));
                                     handleStatChange('bowlingStrikeRate', String(calcBowlSR));
                                 }}
                                 className="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold rounded-lg shadow-sm cursor-pointer"
                             >
                                 ⚡ Auto-Calculate Avg &amp; SR
                             </button>
                             <button
                                 type="button"
                                 onClick={() => {
                                     // Populate typical professional stats based on player skills
                                     const isBat = selectedPlayer.role === PlayerRole.BATSMAN || selectedPlayer.role === PlayerRole.WICKET_KEEPER;
                                     const isBowl = selectedPlayer.role === PlayerRole.FAST_BOWLER || selectedPlayer.role === PlayerRole.SPIN_BOWLER;
                                     const isAll = selectedPlayer.role === PlayerRole.ALL_ROUNDER;

                                     const matches = 45;
                                     const inngs = Math.round(matches * (isBat ? 0.95 : isAll ? 0.8 : 0.4));
                                     const avg = isBat ? (selectedPlayer.battingSkill > 85 ? 46.5 : 34.0) : isAll ? 29.5 : 14.0;
                                     const runs = Math.round(inngs * avg * 0.85);
                                     const sr = editorFormatTab.includes('T20') || editorFormatTab === Format.T10 ? 138.5 : 88.0;
                                     const balls = Math.round((runs / sr) * 100);
                                     const fours = Math.round(runs * 0.10);
                                     const sixes = Math.round(runs * 0.025);
                                     const fifties = Math.max(1, Math.floor(runs / 320));
                                     const hundreds = isBat ? Math.max(0, Math.floor(runs / 1100)) : 0;

                                     const bowlInngs = isBowl ? Math.round(matches * 0.92) : isAll ? Math.round(matches * 0.8) : 5;
                                     const overs = bowlInngs * (editorFormatTab.includes('T20') ? 3.8 : 8.0);
                                     const wkts = isBowl ? Math.round(bowlInngs * 1.45) : isAll ? Math.round(bowlInngs * 0.9) : 2;
                                     const eco = isBowl ? 7.35 : 8.40;
                                     const runsConc = Math.round(overs * eco);

                                     handleStatChange('matches', String(matches));
                                     handleStatChange('inningsBatting', String(inngs));
                                     handleStatChange('runs', String(runs));
                                     handleStatChange('ballsFaced', String(balls));
                                     handleStatChange('highestScore', String(isBat ? 112 : isAll ? 78 : 34));
                                     handleStatChange('average', String(avg));
                                     handleStatChange('strikeRate', String(sr));
                                     handleStatChange('fours', String(fours));
                                     handleStatChange('sixes', String(sixes));
                                     handleStatChange('fifties', String(fifties));
                                     handleStatChange('hundreds', String(hundreds));
                                     handleStatChange('inningsBowling', String(bowlInngs));
                                     handleStatChange('overs', String(overs.toFixed(1)));
                                     handleStatChange('wickets', String(wkts));
                                     handleStatChange('runsConceded', String(runsConc));
                                     handleStatChange('economy', String(eco));
                                     handleStatChange('bowlingAverage', wkts > 0 ? String((runsConc / wkts).toFixed(2)) : '0.00');
                                     handleStatChange('catches', String(Math.round(matches * 0.45)));
                                 }}
                                 className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold rounded-lg shadow-sm cursor-pointer"
                             >
                                 🎲 Fill Pro Baseline
                             </button>
                         </div>
                     </div>

                     {/* BATTING STATISTICS GRID */}
                     <div className="bg-slate-50 dark:bg-gray-800/80 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-3">
                         <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-1.5">
                             <span className="text-xs font-black uppercase text-amber-500 flex items-center gap-1.5">
                                 🏏 Batting Statistics ({editorFormatTab})
                             </span>
                             <span className="text-[10px] text-gray-500">Edit any number directly</span>
                         </div>

                         <div className="grid grid-cols-3 gap-2.5">
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Matches</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.matches ?? 0}
                                     onChange={e => handleStatChange('matches', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Innings</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.inningsBatting ?? 0}
                                     onChange={e => handleStatChange('inningsBatting', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Not Outs</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.notOuts ?? 0}
                                     onChange={e => handleStatChange('notOuts', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>

                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Total Runs</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.runs ?? 0}
                                     onChange={e => handleStatChange('runs', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-black text-amber-500"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Balls Faced</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.ballsFaced ?? 0}
                                     onChange={e => handleStatChange('ballsFaced', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Highest Score</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.highestScore ?? 0}
                                     onChange={e => handleStatChange('highestScore', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>

                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Batting Avg</label>
                                 <input
                                     type="number"
                                     step="0.01"
                                     value={currentFormatStats.average ?? 0}
                                     onChange={e => handleStatChange('average', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-extrabold text-teal-400"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Strike Rate</label>
                                 <input
                                     type="number"
                                     step="0.1"
                                     value={currentFormatStats.strikeRate ?? 0}
                                     onChange={e => handleStatChange('strikeRate', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-extrabold text-cyan-400"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Fours (4s)</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.fours ?? 0}
                                     onChange={e => handleStatChange('fours', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>

                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Sixes (6s)</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.sixes ?? 0}
                                     onChange={e => handleStatChange('sixes', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold text-purple-400"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Fifties (50s)</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.fifties ?? 0}
                                     onChange={e => handleStatChange('fifties', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Hundreds (100s)</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.hundreds ?? 0}
                                     onChange={e => handleStatChange('hundreds', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold text-amber-400"
                                 />
                             </div>
                         </div>
                     </div>

                     {/* BOWLING STATISTICS GRID */}
                     <div className="bg-slate-50 dark:bg-gray-800/80 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-3">
                         <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-1.5">
                             <span className="text-xs font-black uppercase text-cyan-400 flex items-center gap-1.5">
                                 ⚾ Bowling Statistics ({editorFormatTab})
                             </span>
                             <span className="text-[10px] text-gray-500">Economy &amp; Wickets</span>
                         </div>

                         <div className="grid grid-cols-3 gap-2.5">
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Innings Bowling</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.inningsBowling ?? 0}
                                     onChange={e => handleStatChange('inningsBowling', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Overs (e.g. 14.2)</label>
                                 <input
                                     type="text"
                                     value={currentFormatStats.overs ?? '0.0'}
                                     onChange={e => handleStatChange('overs', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold font-mono"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Maidens</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.maidens ?? 0}
                                     onChange={e => handleStatChange('maidens', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>

                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Wickets</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.wickets ?? 0}
                                     onChange={e => handleStatChange('wickets', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-black text-rose-500"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Runs Conceded</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.runsConceded ?? 0}
                                     onChange={e => handleStatChange('runsConceded', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Best Bowling</label>
                                 <input
                                     type="text"
                                     value={currentFormatStats.bestBowling ?? '0/0'}
                                     onChange={e => handleStatChange('bestBowling', e.target.value)}
                                     placeholder="e.g. 5/18"
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold font-mono text-amber-400"
                                 />
                             </div>

                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Bowling Avg</label>
                                 <input
                                     type="number"
                                     step="0.01"
                                     value={currentFormatStats.bowlingAverage ?? 0}
                                     onChange={e => handleStatChange('bowlingAverage', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Economy</label>
                                 <input
                                     type="number"
                                     step="0.01"
                                     value={currentFormatStats.economy ?? 0}
                                     onChange={e => handleStatChange('economy', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-extrabold text-cyan-400"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">3-Wkt Hauls</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.threeWicketHauls ?? 0}
                                     onChange={e => handleStatChange('threeWicketHauls', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                         </div>
                     </div>

                     {/* FIELDING & WEAKNESSES */}
                     <div className="bg-slate-50 dark:bg-gray-800/80 p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-3">
                         <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-1.5">
                             <span className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
                                 🧤 Fielding &amp; Weaknesses
                             </span>
                         </div>

                         <div className="grid grid-cols-2 gap-2.5">
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Catches</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.catches ?? 0}
                                     onChange={e => handleStatChange('catches', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                             <div>
                                 <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Run Outs</label>
                                 <input
                                     type="number"
                                     value={currentFormatStats.runOuts ?? 0}
                                     onChange={e => handleStatChange('runOuts', e.target.value)}
                                     className="w-full text-xs p-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 font-bold"
                                 />
                             </div>
                         </div>

                         {/* Weaknesses Toggle Pills */}
                         <div>
                             <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1.5">
                                 Vulnerable Against (Exploited by AI Bowlers in Match):
                             </label>
                             <div className="flex flex-wrap gap-1.5">
                                 {[
                                     { id: 'fb', label: 'Express Pace (Fast)' },
                                     { id: 'fbs', label: 'Swing & Seam' },
                                     { id: 'os', label: 'Off Spin' },
                                     { id: 'ls', label: 'Leg Spin' },
                                     { id: 'laos', label: 'Left-Arm Orthodox' },
                                     { id: 'lac', label: 'Left-Arm Chinaman' },
                                     { id: 'short_length', label: 'Short Pitch Bouncer' }
                                 ].map(wk => {
                                     const hasWeakness = (selectedPlayer.weaknesses || []).includes(wk.id as any);
                                     return (
                                         <button
                                             key={wk.id}
                                             type="button"
                                             onClick={() => {
                                                 const currentW = selectedPlayer.weaknesses || [];
                                                 const nextW = hasWeakness 
                                                     ? currentW.filter(w => w !== wk.id) 
                                                     : [...currentW, wk.id as any];
                                                 setSelectedPlayer({ ...selectedPlayer, weaknesses: nextW });
                                             }}
                                             className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                                 hasWeakness
                                                     ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-sm'
                                                     : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-gray-300 dark:border-gray-700 hover:border-gray-500'
                                             }`}
                                         >
                                             {hasWeakness ? '⚠️ ' : '+ '}{wk.label}
                                         </button>
                                     );
                                 })}
                             </div>
                         </div>
                     </div>
                 </div>
                 )}
                 <div className="flex pt-4 space-x-2">
                     <button onClick={savePlayer} className="flex-grow bg-green-500 hover:bg-green-600 text-white font-bold p-2.5 rounded-xl shadow cursor-pointer transition-colors">Save Player</button>
                     <button onClick={() => setSelectedPlayer(null)} className="flex-grow bg-gray-500 hover:bg-gray-600 text-white font-bold p-2.5 rounded-xl shadow cursor-pointer transition-colors">Cancel</button>
                 </div>
            </div>
        );
    };

    return (
        <div className="p-2 sm:p-3 h-full flex flex-col overflow-hidden max-w-7xl mx-auto w-full select-none min-h-0">
            {/* Top Editor Options Line - Always Visible in a Single Clean Line Moved to Top */}
            <BroadcastBackdrop className="shrink-0 sticky top-0 z-30 rounded-xl border border-fuchsia-500/25 px-3 py-2.5 mb-2 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                    <h2 className="font-broadcast text-base sm:text-lg font-extrabold italic uppercase tracking-wider text-white flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-fuchsia-400 shrink-0" aria-hidden="true" />
                        <span>Master Game Editor</span>
                    </h2>
                    {selectedPlayer && editType === 'players' && (
                        <span className="text-[11px] font-bold text-amber-300 border-b border-amber-400/50 pb-0.5 truncate max-w-[200px]">
                            {isCreating ? 'Creating Player' : selectedPlayer.name}
                        </span>
                    )}
                </div>

                {/* The 4 Editor Options Written in a Line */}
                <div role="tablist" aria-label="Editor sections" className="grid grid-cols-4 gap-1.5 sm:gap-2 p-1 bg-black/35 border border-white/10 rounded-xl">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={editType === 'players'}
                        onClick={() => setEditType('players')}
                        className={`min-h-[42px] py-1.5 px-1.5 sm:px-3 rounded-lg text-center transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
                            editType === 'players'
                                ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-black shadow-md shadow-fuchsia-600/25 ring-1 ring-fuchsia-400/70'
                                : 'bg-white/5 text-white/75 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                    >
                        <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                        <span className="text-[10px] sm:text-xs font-bold tracking-tight leading-tight truncate sm:overflow-visible">Player editor</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={editType === 'jerseys'}
                        onClick={() => setEditType('jerseys')}
                        className={`min-h-[42px] py-1.5 px-1.5 sm:px-3 rounded-lg text-center transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
                            editType === 'jerseys'
                                ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-black shadow-md shadow-fuchsia-600/25 ring-1 ring-fuchsia-400/70'
                                : 'bg-white/5 text-white/75 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                    >
                        <Shirt className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                        <span className="text-[10px] sm:text-xs font-bold tracking-tight leading-tight truncate sm:overflow-visible">Jerseys editor</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={editType === 'grounds'}
                        onClick={() => setEditType('grounds')}
                        className={`min-h-[42px] py-1.5 px-1.5 sm:px-3 rounded-lg text-center transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
                            editType === 'grounds'
                                ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-black shadow-md shadow-fuchsia-600/25 ring-1 ring-fuchsia-400/70'
                                : 'bg-white/5 text-white/75 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                    >
                        <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                        <span className="text-[10px] sm:text-xs font-bold tracking-tight leading-tight truncate sm:overflow-visible">Stadium editor</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={editType === 'rules'}
                        onClick={() => setEditType('rules')}
                        className={`min-h-[42px] py-1.5 px-1.5 sm:px-3 rounded-lg text-center transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
                            editType === 'rules'
                                ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-black shadow-md shadow-fuchsia-600/25 ring-1 ring-fuchsia-400/70'
                                : 'bg-white/5 text-white/75 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                    >
                        <ScrollText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                        <span className="text-[10px] sm:text-xs font-bold tracking-tight leading-tight truncate sm:overflow-visible">Scores rules editor</span>
                    </button>
                </div>
            </BroadcastBackdrop>

            {/* Active Editor Panel */}
            <div className="flex-1 min-h-0 overflow-y-auto">
                {editType === 'players' && (
                    selectedPlayer ? (
                        <div className="space-y-3 pb-20">
                            {/* Pinned sub-header with quick actions for Player Editor */}
                            <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-900/90 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 max-w-xl mx-auto shadow-sm sticky top-0 z-20 backdrop-blur-md">
                                <button
                                    type="button"
                                    onClick={() => { setSelectedPlayer(null); setIsCreating(false); }}
                                    className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                    &larr; Back to Player List
                                </button>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300 hidden sm:inline">
                                        {isCreating ? '➕ Creating Player' : `Editing: ${selectedPlayer.name}`}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={savePlayer}
                                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1 rounded-lg text-xs shadow-sm cursor-pointer transition-colors"
                                    >
                                        Save
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setSelectedPlayer(null); setIsCreating(false); }}
                                        className="bg-gray-500 hover:bg-gray-600 text-white font-semibold px-2.5 py-1 rounded-lg text-xs cursor-pointer transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                            {renderPlayerEditor()}
                        </div>
                    ) : (
                        <div className="flex-grow overflow-y-auto pb-20">
                            <div className="flex justify-between items-center mb-3 gap-2">
                                <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
                                    Player Registry ({gameData.allPlayers.length} players)
                                </h3>
                                <button 
                                    onClick={handleAddNewPlayer} 
                                    className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                                >
                                    <span>➕ Add New Player</span>
                                </button>
                            </div>
                            <ul className="space-y-1.5">
                            {gameData.allPlayers.map(p => (
                                <li key={p.id} onClick={() => handleSelectPlayer(p.id)} className="flex items-center gap-2.5 bg-gray-100 dark:bg-gray-800/50 hover:bg-gray-200 dark:hover:bg-gray-700/60 p-2 rounded-xl cursor-pointer transition-colors">
                                    <div className="w-8 h-8 rounded-xl overflow-hidden shrink-0 border border-gray-300 dark:border-gray-600 bg-slate-900 flex items-center justify-center">
                                        <img 
                                            src={p.image || generateProceduralAvatar(p)} 
                                            alt={p.name} 
                                            className="w-full h-full object-cover" 
                                        />
                                    </div>
                                    <span className={`font-bold w-7 text-xs ${getRoleColor(p.role)}`}>{p.role}</span>
                                    <span className="flex-grow font-medium text-sm text-gray-900 dark:text-gray-100">{p.name} {p.isForeign ? '(F)' : ''}</span>
                                    <span className="font-semibold text-xs text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">{p.battingSkill}</span>
                                </li>
                            ))}
                            </ul>
                        </div>
                    )
                )}

            {editType === 'jerseys' && (
                <div className="flex-grow overflow-y-auto min-h-0 pb-12">
                    <JerseyEditor 
                        gameData={gameData} 
                        setGameData={setGameData || (() => {})} 
                    />
                </div>
            )}

            {editType === 'grounds' && (
                 <div className="space-y-4 overflow-y-auto pb-20">
                    {gameData.grounds.map(g => (
                        <div key={g.code} className="bg-gray-100 dark:bg-gray-800/50 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-2">
                                <p className="font-bold text-lg">{g.name}</p>
                                <span className="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">{g.code}</span>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-3">
                                <div>
                                    <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Pitch Type</label>
                                    <select value={g.pitch} onChange={e => handleGroundChange(g.code, 'pitch', e.target.value)} className="w-full p-2 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-sm">
                                        {PITCH_TYPES.map(pt => <option key={pt} value={pt}>{pt}</option>)}
                                    </select>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Weather</label>
                                        <select value={g.weather || 'Sunny'} onChange={e => handleGroundChange(g.code, 'weather', e.target.value)} className="w-full p-2 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-sm">
                                            {['Sunny', 'Overcast', 'Rainy', 'Humid', 'Dry'].map(w => <option key={w} value={w}>{w}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Outfield</label>
                                        <select value={g.outfieldSpeed || 'Medium'} onChange={e => handleGroundChange(g.code, 'outfieldSpeed', e.target.value)} className="w-full p-2 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-sm">
                                            {['Fast', 'Medium', 'Slow', 'Lightning'].map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Boundaries</label>
                                        <select value={g.boundarySize || 'Medium'} onChange={e => handleGroundChange(g.code, 'boundarySize', e.target.value)} className="w-full p-2 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-sm">
                                            {['Small', 'Medium', 'Large'].map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Dimensions</label>
                                        <input type="text" value={g.dimensions || ''} onChange={e => handleGroundChange(g.code, 'dimensions', e.target.value)} className="w-full p-2 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-sm" placeholder="e.g. 70m / 65m" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                 </div>
            )}

             {editType === 'rules' && (
                 <div className="space-y-3 overflow-y-auto">
                    {gameData.grounds.map(g => (
                        <div key={g.code} className="bg-gray-100 dark:bg-gray-800/50 p-3 rounded-md">
                            <p className="font-bold mb-2">{g.name}</p>
                            {Object.values(Format).map(format => (
                                <div key={format} className="mb-2 last:mb-0">
                                    <p className="font-semibold text-sm">{format}</p>
                                    {(format === Format.SHIELD ? [1, 2, 3, 4] : [1, 2]).map(inning => (
                                        <div key={inning} className="pl-2 mt-1">
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Inning {inning}</p>
                                            <div className="flex space-x-2 mt-1">
                                                <input 
                                                    type="number" 
                                                    placeholder="Max Runs"
                                                    value={gameData.scoreLimits?.[g.code]?.[format]?.[inning]?.maxRuns || ''}
                                                    onChange={(e) => handleUpdateScoreLimits(g.code, format, 'maxRuns', e.target.value, inning)}
                                                    className="w-1/2 p-1 rounded bg-white dark:bg-gray-900 text-sm"
                                                />
                                                <input 
                                                    type="number"
                                                    placeholder="Max Wkts"
                                                    value={gameData.scoreLimits?.[g.code]?.[format]?.[inning]?.maxWickets || ''}
                                                    onChange={(e) => handleUpdateScoreLimits(g.code, format, 'maxWickets', e.target.value, inning)}
                                                    className="w-1/2 p-1 rounded bg-white dark:bg-gray-900 text-sm"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    ))}
                 </div>
            )}
            </div>
        </div>
    );
};

export default Editor;