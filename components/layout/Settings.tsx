
import React, { useState, useEffect } from 'react';
import { Save, Database, Volume2, VolumeX, Music, Mic, Play, Sparkles, RotateCcw, RefreshCw, Trophy } from 'lucide-react';
import { GameData, Format } from '../../types';
import { restartTournament } from '../../utils';
import { ConfirmModal } from '../ui/SharedUI';
import { 
    isSFXEnabled, isMusicEnabled, setSFXEnabled, setMusicEnabled, playSFX,
    isDarkLoadingAudioEnabled, setDarkLoadingAudioEnabled,
    isBidTukTukEnabled, setBidTukTukEnabled,
    isTTSEnabled, setTTSEnabled, getTTSRate, setTTSRate, getTTSPitch, setTTSPitch,
    getTTSVolume, setTTSVolume, getTTSVoice, setTTSVoice, getAvailableVoices, speakCommentary
} from '../../utils/core/coreServices';
import { beginLoading, endLoading } from '../../utils/core/coreServices';
import { BroadcastBackdrop } from '../match/BroadcastGraphics';
import { isMatchDayPopupEnabled, setMatchDayPopupEnabled } from '../../utils/match/matchHelpers';
import {
    PRESS_BUDDY_COLORS,
    PRESS_BUDDY_SKIN_OPTIONS,
    PressBuddyMotion,
    PressBuddyPrefs,
    PressBuddySize,
    loadPressBuddyPrefs,
    savePressBuddyPrefs,
} from '../../utils/social/socialEngine';
import { PressBuddyGlyph } from '../social/FloatingPressBuddy';

interface SettingsProps {
    gameData?: GameData;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    setScreen?: (screen: any) => void;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
    onResetGame: () => void;
    theme: 'light' | 'dark';
    setTheme: (theme: 'light' | 'dark') => void;
    saveGame: () => void;
    loadGame: () => void;
}

const Settings: React.FC<SettingsProps> = ({ gameData, setGameData, setScreen, showFeedback, onResetGame, theme, setTheme, saveGame, loadGame }) => {
    const [sfx, setSfx] = useState(isSFXEnabled());
    const [music, setMusic] = useState(isMusicEnabled());
    const [darkLoadingAudio, setDarkLoadingAudio] = useState(isDarkLoadingAudioEnabled());
    const [bidTukTuk, setBidTukTuk] = useState(isBidTukTukEnabled());
    const [tts, setTts] = useState(isTTSEnabled());
    const [ttsRate, setTtsRateState] = useState(getTTSRate());
    const [ttsPitch, setTtsPitchState] = useState(getTTSPitch());
    const [ttsVolume, setTtsVolumeState] = useState(getTTSVolume());
    const [ttsVoice, setTtsVoiceState] = useState(getTTSVoice());
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [showMatchDayPopup, setShowMatchDayPopup] = useState(isMatchDayPopupEnabled());
    const [pressBuddy, setPressBuddy] = useState<PressBuddyPrefs>(() => loadPressBuddyPrefs());

    const updatePressBuddy = (patch: Partial<PressBuddyPrefs>) => {
        setPressBuddy(prev => {
            const next = { ...prev, ...patch };
            savePressBuddyPrefs(next);
            return next;
        });
    };

    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        confirmText?: string;
        isDanger?: boolean;
        icon?: 'warning' | 'restart' | 'danger';
        onConfirm: () => void;
    }>({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => {}
    });

    const openConfirm = (
        title: string, 
        message: string, 
        onConfirm: () => void, 
        opts?: { confirmText?: string; isDanger?: boolean; icon?: 'warning' | 'restart' | 'danger' }
    ) => {
        setModalConfig({
            isOpen: true,
            title,
            message,
            onConfirm: () => {
                onConfirm();
                setModalConfig(prev => ({ ...prev, isOpen: false }));
            },
            confirmText: opts?.confirmText || 'Confirm',
            isDanger: opts?.isDanger || false,
            icon: opts?.icon || 'warning'
        });
    };

    useEffect(() => {
        const updateVoices = () => {
            const avail = getAvailableVoices();
            setVoices(avail);
        };
        updateVoices();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.onvoiceschanged = updateVoices;
        }
    }, []);

    const handleToggleSFX = () => {
        const nextState = !sfx;
        setSfx(nextState);
        setSFXEnabled(nextState);
    };

    const handleToggleMusic = () => {
        const nextState = !music;
        setMusic(nextState);
        setMusicEnabled(nextState);
    };

    const handleToggleTTS = () => {
        const nextState = !tts;
        setTts(nextState);
        setTTSEnabled(nextState);
        if (nextState) {
            speakCommentary("TTS Commentary reader enabled!");
        }
    };

    const handleToggleMatchDayPopup = () => {
        playSFX('click');
        const nextState = !showMatchDayPopup;
        setShowMatchDayPopup(nextState);
        setMatchDayPopupEnabled(nextState);
        if (showFeedback) {
            showFeedback(
                nextState
                    ? 'Match Day pre-match pop-up enabled.'
                    : 'Match Day pre-match pop-up disabled.',
                'success'
            );
        }
    };

    return (
        <div className="p-3 sm:p-6 max-w-2xl mx-auto space-y-5">
            <BroadcastBackdrop className="rounded-2xl border border-white/15 p-4 shadow-xl">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">
                    System &amp; Audio Preferences
                </div>
                <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold tracking-wide uppercase text-white mt-0.5">
                    Settings
                </h2>
            </BroadcastBackdrop>
            
            <div className="space-y-4">
                {/* Theme */}
                <div className="flex justify-between items-center bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 p-3.5 rounded-xl shadow-sm">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">Appearance Theme</span>
                    <div className="flex bg-slate-100 dark:bg-black/40 p-1 rounded-lg gap-1" role="group" aria-label="Appearance Theme">
                        <button type="button" onClick={() => { playSFX('click'); setTheme('light'); }} aria-pressed={theme === 'light'} className={`min-h-[36px] px-4 py-1.5 rounded-md text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${theme === 'light' ? 'bg-fuchsia-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`}>Light</button>
                        <button type="button" onClick={() => { playSFX('click'); setTheme('dark'); }} aria-pressed={theme === 'dark'} className={`min-h-[36px] px-4 py-1.5 rounded-md text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${theme === 'dark' ? 'bg-fuchsia-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`}>Dark</button>
                    </div>
                </div>

                {/* Match Day Pre-Match Pop-up */}
                <div className="flex justify-between items-center gap-3 bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 p-3.5 rounded-xl shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Trophy size={18} className={showMatchDayPopup ? 'text-fuchsia-600 dark:text-amber-300 shrink-0' : 'text-slate-400 shrink-0'} aria-hidden="true" />
                        <div className="min-w-0">
                            <span className="font-bold text-sm text-slate-900 dark:text-white block">Match Day Pop-up</span>
                            <span className="text-xs text-slate-500 dark:text-purple-200/70 block">
                                Show Match Day graphic, home weather &amp; Condition Playing XI before each match
                            </span>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleToggleMatchDayPopup}
                        aria-pressed={showMatchDayPopup}
                        aria-label={`Match Day Pop-up ${showMatchDayPopup ? 'On' : 'Off'}`}
                        className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider min-w-[74px] shrink-0 transition-all cursor-pointer ${showMatchDayPopup ? 'bg-fuchsia-600 text-white shadow-sm' : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}
                    >
                        {showMatchDayPopup ? 'ON' : 'OFF'}
                    </button>
                </div>

                {/* Floating Press Companion Customization */}
                <div className="bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 p-4 rounded-xl space-y-4 shadow-sm">
                    <div className="flex justify-between items-center gap-3 border-b border-slate-200 dark:border-white/10 pb-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="p-1.5 rounded-xl bg-slate-950/90 border border-white/15 shrink-0 flex items-center justify-center min-w-[46px] min-h-[46px]">
                                <PressBuddyGlyph
                                    skin={pressBuddy.skin}
                                    accentColor={pressBuddy.accentColor}
                                    customInitial={pressBuddy.customInitial}
                                    customName={pressBuddy.customName}
                                    compact
                                />
                            </div>
                            <div className="min-w-0">
                                <span className="font-bold text-sm text-slate-900 dark:text-white block">
                                    Floating Press Companion
                                </span>
                                <span className="text-xs text-slate-500 dark:text-purple-200/70 block">
                                    Tap the moving icon anytime to jump straight into the Press Room
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                playSFX('click');
                                const nextEnabled = !pressBuddy.enabled;
                                updatePressBuddy({ enabled: nextEnabled });
                                showFeedback?.(
                                    nextEnabled ? 'Floating Press companion enabled.' : 'Floating Press companion hidden.',
                                    'success'
                                );
                            }}
                            aria-pressed={pressBuddy.enabled}
                            aria-label={`Floating Press Companion ${pressBuddy.enabled ? 'On' : 'Off'}`}
                            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider min-w-[74px] shrink-0 transition-all cursor-pointer ${
                                pressBuddy.enabled
                                    ? 'bg-fuchsia-600 text-white shadow-sm'
                                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            {pressBuddy.enabled ? 'ON' : 'OFF'}
                        </button>
                    </div>

                    <div className="space-y-2">
                        <p className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-purple-200/80">
                            Choose Style (10 Options)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {PRESS_BUDDY_SKIN_OPTIONS.map(opt => {
                                const active = pressBuddy.skin === opt.id;
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => {
                                            playSFX('click');
                                            updatePressBuddy({ skin: opt.id });
                                        }}
                                        className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 min-h-[68px] cursor-pointer transition-all ${
                                            active
                                                ? 'bg-fuchsia-600/15 border-fuchsia-500 ring-1 ring-fuchsia-400 text-fuchsia-700 dark:text-amber-300'
                                                : 'bg-slate-50 dark:bg-black/30 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-fuchsia-400/50'
                                        }`}
                                    >
                                        <PressBuddyGlyph
                                            skin={opt.id}
                                            accentColor={pressBuddy.accentColor}
                                            customInitial={pressBuddy.customInitial}
                                            customName={pressBuddy.customName}
                                            compact
                                        />
                                        <span className="text-[10px] font-extrabold uppercase tracking-wide">
                                            {opt.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="space-y-1 block">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-purple-200/80">
                                Custom Initial (1–2 letters)
                            </span>
                            <input
                                type="text"
                                maxLength={2}
                                value={pressBuddy.customInitial}
                                onChange={e => updatePressBuddy({ customInitial: e.target.value.toUpperCase().slice(0, 2) })}
                                placeholder="e.g. SK"
                                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-slate-100 dark:bg-black/40 border border-slate-300 dark:border-white/15 text-sm font-black uppercase text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                            />
                        </label>
                        <label className="space-y-1 block">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-purple-200/80">
                                Custom Name / Label
                            </span>
                            <input
                                type="text"
                                maxLength={16}
                                value={pressBuddy.customName}
                                onChange={e => updatePressBuddy({ customName: e.target.value.slice(0, 16) })}
                                placeholder="Name it anything..."
                                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-slate-100 dark:bg-black/40 border border-slate-300 dark:border-white/15 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
                            />
                        </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/75 block">
                                Color
                            </span>
                            <div className="flex items-center gap-1.5">
                                {PRESS_BUDDY_COLORS.map(c => (
                                    <button
                                        key={c.hex}
                                        type="button"
                                        title={c.label}
                                        aria-label={`Set color ${c.label}`}
                                        onClick={() => {
                                            playSFX('click');
                                            updatePressBuddy({ accentColor: c.hex });
                                        }}
                                        style={{ backgroundColor: c.hex }}
                                        className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                                            pressBuddy.accentColor === c.hex
                                                ? 'border-white scale-110 shadow-md'
                                                : 'border-transparent opacity-80 hover:opacity-100'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/75 block">
                                Movement
                            </span>
                            <div className="flex bg-slate-100 dark:bg-black/40 p-1 rounded-lg gap-1">
                                {(['drift', 'float', 'still'] as PressBuddyMotion[]).map(m => (
                                    <button
                                        key={m}
                                        type="button"
                                        onClick={() => {
                                            playSFX('click');
                                            updatePressBuddy({ motion: m });
                                        }}
                                        className={`min-h-[32px] px-2.5 rounded-md text-[10px] font-black uppercase cursor-pointer transition ${
                                            pressBuddy.motion === m
                                                ? 'bg-fuchsia-600 text-white'
                                                : 'text-slate-600 dark:text-slate-300'
                                        }`}
                                    >
                                        {m === 'still' ? 'Fixed' : m}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-purple-200/75 block">
                                Size
                            </span>
                            <div className="flex bg-slate-100 dark:bg-black/40 p-1 rounded-lg gap-1">
                                {(['sm', 'md', 'lg'] as PressBuddySize[]).map(sz => (
                                    <button
                                        key={sz}
                                        type="button"
                                        onClick={() => {
                                            playSFX('click');
                                            updatePressBuddy({ size: sz });
                                        }}
                                        className={`min-h-[32px] px-2.5 rounded-md text-[10px] font-black uppercase cursor-pointer transition ${
                                            pressBuddy.size === sz
                                                ? 'bg-fuchsia-600 text-white'
                                                : 'text-slate-600 dark:text-slate-300'
                                        }`}
                                    >
                                        {sz}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sound & Audio Effects Controls */}
                <div className="bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 p-4 rounded-xl space-y-4 shadow-sm">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/10 pb-2">
                        <p className="text-[11px] text-slate-600 dark:text-purple-200/75 uppercase font-black tracking-wider">Audio Effects &amp; Music</p>
                        <span className="text-[11px] text-fuchsia-700 dark:text-amber-300 font-bold">Web Audio</span>
                    </div>

                    <div className="flex justify-between items-center gap-3">
                        <div className="flex items-center gap-2.5">
                            {sfx ? <Volume2 size={18} className="text-fuchsia-600 dark:text-amber-300 shrink-0" aria-hidden="true" /> : <VolumeX size={18} className="text-slate-400 shrink-0" aria-hidden="true" />}
                            <div>
                                <span className="text-sm font-bold text-slate-900 dark:text-white block">Sound Effects</span>
                                <span className="text-xs text-slate-500 dark:text-purple-200/70 block">Strokes, bowled, catches, 50/100 celebrations</span>
                            </div>
                        </div>
                        <button 
                            type="button"
                            onClick={handleToggleSFX}
                            aria-pressed={sfx}
                            aria-label={`Sound Effects ${sfx ? 'On' : 'Off'}`}
                            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider min-w-[74px] transition-all cursor-pointer ${sfx ? 'bg-fuchsia-600 text-white shadow-sm' : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}
                        >
                            {sfx ? 'ON' : 'OFF'}
                        </button>
                    </div>

                    {sfx && (
                        <div className="p-3 bg-slate-100 dark:bg-black/30 rounded-lg space-y-2 border border-slate-200 dark:border-white/10">
                            <p className="text-[11px] font-bold text-slate-600 dark:text-purple-200/80 uppercase tracking-wider">Test Match &amp; Auction Sounds</p>
                            <div className="flex flex-wrap gap-1.5">
                                <button type="button" onClick={() => playSFX('stroke')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-fuchsia-600 hover:text-white transition-all cursor-pointer">Stroke</button>
                                <button type="button" onClick={() => playSFX('bowled')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-fuchsia-600 hover:text-white transition-all cursor-pointer">Bowled</button>
                                <button type="button" onClick={() => playSFX('catch')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-fuchsia-600 hover:text-white transition-all cursor-pointer">Catch</button>
                                <button type="button" onClick={() => playSFX('appeal')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-amber-600 hover:text-white transition-all cursor-pointer">Player Shout</button>
                                <button type="button" onClick={() => playSFX('umpire_out')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-rose-600 hover:text-white transition-all cursor-pointer">Umpire OUT</button>
                                <button type="button" onClick={() => playSFX('umpire_not_out')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-emerald-600 hover:text-white transition-all cursor-pointer">NOT OUT</button>
                                <button type="button" onClick={() => playSFX('four')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-fuchsia-600 hover:text-white transition-all cursor-pointer">FOUR Music</button>
                                <button type="button" onClick={() => playSFX('six')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-fuchsia-600 hover:text-white transition-all cursor-pointer">SIX Music</button>
                                <button type="button" onClick={() => playSFX('bid_tuktuk')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-amber-600 hover:text-white transition-all cursor-pointer">Bid Tuk Tuk</button>
                                <button type="button" onClick={() => playSFX('gavel')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-amber-700 hover:text-white transition-all cursor-pointer">Gavel</button>
                                <button type="button" onClick={() => playSFX('fifty')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-fuchsia-600 hover:text-white transition-all cursor-pointer">50</button>
                                <button type="button" onClick={() => playSFX('hundred')} className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-white/10 text-xs font-bold rounded hover:bg-fuchsia-600 hover:text-white transition-all cursor-pointer">100</button>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-white/10 gap-3">
                        <div className="flex items-center gap-2.5">
                            <Music size={18} className={music ? 'text-fuchsia-600 dark:text-amber-300' : 'text-slate-400'} aria-hidden="true" />
                            <span className="text-sm font-bold text-slate-900 dark:text-white">Background Music</span>
                        </div>
                        <button 
                            type="button"
                            onClick={handleToggleMusic}
                            aria-pressed={music}
                            aria-label={`Background Music ${music ? 'On' : 'Off'}`}
                            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider min-w-[74px] transition-all cursor-pointer ${music ? 'bg-fuchsia-600 text-white shadow-sm' : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}
                        >
                            {music ? 'ON' : 'OFF'}
                        </button>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-white/10 gap-3">
                        <div className="flex items-center gap-2.5">
                            <Sparkles size={18} className={darkLoadingAudio ? 'text-red-500 dark:text-red-400' : 'text-slate-400'} aria-hidden="true" />
                            <div>
                                <span className="text-sm font-bold text-slate-900 dark:text-white block">Dark Loading Ambient</span>
                                <span className="text-xs text-slate-500 dark:text-purple-200/70 block">Plays during boot, cache downloads, and waits</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    beginLoading('async-wait', 'Dark Triquetra Preview');
                                    window.setTimeout(() => endLoading('async-wait'), 3200);
                                }}
                                className="min-h-[38px] px-3 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-red-950/70 border border-red-500/40 text-red-100 hover:bg-red-900/70 cursor-pointer"
                            >
                                Preview
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const next = !darkLoadingAudio;
                                    setDarkLoadingAudio(next);
                                    setDarkLoadingAudioEnabled(next);
                                }}
                                aria-pressed={darkLoadingAudio}
                                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider min-w-[74px] transition-all cursor-pointer ${darkLoadingAudio ? 'bg-red-700 text-white shadow-sm' : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}
                            >
                                {darkLoadingAudio ? 'ON' : 'OFF'}
                            </button>
                        </div>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-white/10 gap-3">
                        <div className="flex items-center gap-2.5">
                            <Play size={18} className={bidTukTuk ? 'text-amber-500 dark:text-amber-300' : 'text-slate-400'} aria-hidden="true" />
                            <div>
                                <span className="text-sm font-bold text-slate-900 dark:text-white block">Bid &ldquo;Tuk Tuk&rdquo; Music</span>
                                <span className="text-xs text-slate-500 dark:text-purple-200/70 block">Escalating rhythm in Auction &amp; Direct Signing</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                const next = !bidTukTuk;
                                setBidTukTuk(next);
                                setBidTukTukEnabled(next);
                                if (next) playSFX('bid_tuktuk');
                            }}
                            aria-pressed={bidTukTuk}
                            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider min-w-[74px] transition-all cursor-pointer ${bidTukTuk ? 'bg-amber-600 text-white shadow-sm' : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}
                        >
                            {bidTukTuk ? 'ON' : 'OFF'}
                        </button>
                    </div>
                </div>

                {/* Offline Device TTS Commentary Reader */}
                <div className="bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 p-4 rounded-xl space-y-4 shadow-sm">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/10 pb-2 gap-3">
                        <div className="flex items-center gap-2.5">
                            <Mic size={18} className={tts ? 'text-fuchsia-600 dark:text-amber-300' : 'text-slate-400'} aria-hidden="true" />
                            <div>
                                <p className="text-[11px] text-slate-500 dark:text-purple-200/70 uppercase font-black tracking-wider">Device Offline TTS Reader</p>
                                <span className="text-xs font-bold text-slate-900 dark:text-white block">Live Commentary Voice Reader</span>
                            </div>
                        </div>
                        <button 
                            type="button"
                            onClick={handleToggleTTS}
                            aria-pressed={tts}
                            aria-label={`Commentary Voice ${tts ? 'On' : 'Off'}`}
                            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider min-w-[74px] transition-all cursor-pointer ${tts ? 'bg-fuchsia-600 text-white shadow-sm' : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}
                        >
                            {tts ? 'ON' : 'OFF'}
                        </button>
                    </div>

                    {tts && (
                        <div className="space-y-3 pt-1">
                            {/* Voice Selector */}
                            {voices.length > 0 && (
                                <div>
                                    <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Select Commentary Voice ({voices.length} voices found)</label>
                                    <select 
                                        value={ttsVoice}
                                        onChange={(e) => {
                                            const v = e.target.value;
                                            setTtsVoiceState(v);
                                            setTTSVoice(v);
                                            speakCommentary("Voice selected for match commentary.");
                                        }}
                                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium p-2 rounded-lg text-slate-800 dark:text-slate-200"
                                    >
                                        <option value="">Default System Voice</option>
                                        {voices.map(v => (
                                            <option key={v.name} value={v.name}>
                                                {v.name} ({v.lang})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Speed Slider */}
                            <div>
                                <div className="flex justify-between text-xs font-bold mb-1">
                                    <span>Commentary Speed</span>
                                    <span className="text-teal-500">{ttsRate.toFixed(1)}x</span>
                                </div>
                                <input 
                                    type="range"
                                    min="0.7"
                                    max="2.0"
                                    step="0.1"
                                    value={ttsRate}
                                    onChange={(e) => {
                                        const r = parseFloat(e.target.value);
                                        setTtsRateState(r);
                                        setTTSRate(r);
                                    }}
                                    className="w-full accent-teal-500 cursor-pointer"
                                />
                            </div>

                            {/* Pitch Slider */}
                            <div>
                                <div className="flex justify-between text-xs font-bold mb-1">
                                    <span>Voice Pitch</span>
                                    <span className="text-teal-500">{ttsPitch.toFixed(1)}</span>
                                </div>
                                <input 
                                    type="range"
                                    min="0.6"
                                    max="1.5"
                                    step="0.1"
                                    value={ttsPitch}
                                    onChange={(e) => {
                                        const p = parseFloat(e.target.value);
                                        setTtsPitchState(p);
                                        setTTSPitch(p);
                                    }}
                                    className="w-full accent-teal-500 cursor-pointer"
                                />
                            </div>

                            {/* Test Button */}
                            <button 
                                onClick={() => speakCommentary("Sike smashed it over deep midwicket for SIX! What a massive blow!")}
                                className="w-full flex items-center justify-center gap-2 py-2 bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 rounded-lg text-xs font-bold transition-all border border-teal-500/30"
                            >
                                <Play size={12} />
                                Test Commentary Voice
                            </button>
                        </div>
                    )}
                </div>

                {/* Tournament Restarter Controls */}
                {gameData && setGameData && (
                    <div className="bg-white dark:bg-[#150833]/90 border border-slate-200 dark:border-white/15 p-4 rounded-xl space-y-3 shadow-sm">
                        <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/10 pb-2">
                            <div className="flex items-center gap-2">
                                <RotateCcw size={16} className="text-amber-500" aria-hidden="true" />
                                <div>
                                    <p className="text-[11px] text-slate-500 dark:text-purple-200/70 uppercase font-black tracking-wider">Tournament Restarter</p>
                                    <span className="text-xs font-bold text-slate-900 dark:text-white block">Reset Any Tournament Progress</span>
                                </div>
                            </div>
                            <span className="text-[11px] text-amber-600 dark:text-amber-300 font-bold uppercase">Fresh Start</span>
                        </div>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            Select a tournament format below to restart its schedule, matches, and standings for the current season.
                        </p>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                            {[
                                { format: Format.T10, label: 'The 6ixty (T10)', icon: '🏏', color: 'from-purple-600 to-indigo-600' },
                                { format: Format.T20, label: 'T20 League', icon: '⚡', color: 'from-amber-600 to-orange-600' },
                                { format: Format.ODI, label: 'List A (ODI) Cup', icon: '🏆', color: 'from-blue-600 to-cyan-600' },
                                { format: Format.SHIELD, label: 'First Class (Shield)', icon: '🛡️', color: 'from-emerald-600 to-teal-600' },
                            ].map((item) => (
                                <button
                                    key={item.format}
                                    onClick={() => {
                                        playSFX('click');
                                        openConfirm(
                                            `Restart ${item.label}?`,
                                            `This will reset all match fixtures, results, and league standings for ${item.label} back to Match Day 1.`,
                                            () => {
                                                const updated = restartTournament(gameData, item.format);
                                                setGameData(updated);
                                                playSFX('success');
                                                if (showFeedback) showFeedback(`${item.label} tournament restarted!`, 'success');
                                                if (setScreen) setScreen('SCHEDULE');
                                            },
                                            { confirmText: 'Restart Format', icon: 'restart' }
                                        );
                                    }}
                                    className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/60 rounded-lg hover:border-amber-500/50 hover:bg-amber-500/5 transition-all active:scale-95 text-left group"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="text-base">{item.icon}</span>
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-amber-500 transition-colors">{item.label}</span>
                                    </div>
                                    <RotateCcw size={12} className="text-slate-400 group-hover:text-amber-500 transition-colors" />
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => {
                                playSFX('click');
                                openConfirm(
                                    'Restart ALL Tournaments?',
                                    'DANGER: This will reset all schedules, match logs, and standings across T10, T20, ODI, and Shield back to Match Day 1.',
                                    () => {
                                        const updated = restartTournament(gameData, 'ALL');
                                        setGameData(updated);
                                        playSFX('success');
                                        if (showFeedback) showFeedback('ALL tournaments restarted successfully!', 'success');
                                        if (setScreen) setScreen('SCHEDULE');
                                    },
                                    { confirmText: 'Restart ALL Tournaments', isDanger: true, icon: 'restart' }
                                );
                            }}
                            className="w-full flex items-center justify-center gap-2 py-2.5 mt-2 bg-gradient-to-r from-amber-600/20 to-orange-600/20 hover:from-amber-600 hover:to-orange-600 text-amber-600 dark:text-amber-400 hover:text-white border border-amber-500/30 rounded-lg text-xs font-black uppercase tracking-wider transition-all active:scale-95"
                        >
                            <RefreshCw size={14} />
                            Restart ALL Tournaments
                        </button>
                    </div>
                )}
                
                <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => { playSFX('click'); saveGame(); }} className="flex flex-col items-center justify-center gap-1 bg-white dark:bg-slate-800 border-2 border-dashed border-teal-500/30 text-teal-600 dark:text-teal-400 font-black py-3 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-500/5 transition-all active:scale-95">
                        <Save size={18} />
                        <span className="text-[10px] uppercase tracking-tighter">Save Local</span>
                    </button>
                    <button onClick={() => { playSFX('click'); loadGame(); }} className="flex flex-col items-center justify-center gap-1 bg-white dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 font-black py-3 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-all active:scale-95">
                        <Database size={18} />
                        <span className="text-[10px] uppercase tracking-tighter">Load Save</span>
                    </button>
                </div>

                <button 
                    onClick={() => {
                        playSFX('click');
                        openConfirm(
                            'Exit to Main Menu?',
                            'Your progress is saved automatically.',
                            () => window.location.reload(),
                            { confirmText: 'Exit Game', icon: 'warning' }
                        );
                    }} 
                    className="w-full bg-slate-800 dark:bg-white text-white dark:text-slate-900 font-black py-3.5 px-4 rounded-xl shadow-lg transition-all active:scale-95 uppercase text-xs tracking-widest"
                >
                    EXIT TO MAIN MENU
                </button>

                <div className="pt-8 mt-4 border-t border-slate-200 dark:border-white/5">
                    <p className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-black mb-3 px-1 tracking-widest text-center">DANGER ZONE</p>
                    <button 
                        onClick={() => {
                            playSFX('click');
                            openConfirm(
                                'Delete All Saved Data?',
                                'PERMANENT: This will delete your current game save completely.',
                                () => onResetGame(),
                                { confirmText: 'Delete Everything', isDanger: true, icon: 'danger' }
                            );
                        }} 
                        className="w-full bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-600/20 font-black py-3.5 px-4 rounded-xl transition-all text-xs uppercase tracking-widest"
                    >
                        DELETE ALL DATA
                    </button>
                </div>

                <ConfirmModal 
                    isOpen={modalConfig.isOpen}
                    title={modalConfig.title}
                    message={modalConfig.message}
                    confirmText={modalConfig.confirmText}
                    isDanger={modalConfig.isDanger}
                    icon={modalConfig.icon}
                    onConfirm={modalConfig.onConfirm}
                    onCancel={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
                />
            </div>
        </div>
    );
};

export default Settings;
