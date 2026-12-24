import React from 'react';
import { BroadcastBackdrop } from '../match/BroadcastGraphics';
import { TOURNAMENT_LOGOS } from '../../data';
import { PWAInstallButton } from '../ui/SharedUI';

interface MainMenuProps {
    onStartNewGame: () => void;
    onResumeGame: () => void;
    onResetGame: () => void;
    hasSaveData: boolean;
    isFullscreen?: boolean;
    onToggleFullscreen?: () => void;
}

const MainMenu: React.FC<MainMenuProps> = ({
    onStartNewGame,
    onResumeGame,
    onResetGame,
    hasSaveData,
    isFullscreen,
    onToggleFullscreen,
}) => (
    <BroadcastBackdrop
        className="h-full w-full flex flex-col items-center justify-center p-6 sm:p-8"
        watermarkSvg={TOURNAMENT_LOGOS[0].svg}
    >
        {/* Top Broadcast Utility Bar */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-30">
            <button
                onClick={onToggleFullscreen}
                className="flex items-center gap-1.5 broadcast-glass hover:border-white/50 text-white px-3.5 py-1.5 rounded-sm text-xs font-broadcast uppercase tracking-wider shadow-xl transition-all active:scale-95 cursor-pointer"
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Mode'}
            >
                {isFullscreen ? (
                    <>
                        <svg className="w-3.5 h-3.5 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                        </svg>
                        <span className="text-amber-300">Exit Fullscreen</span>
                    </>
                ) : (
                    <>
                        <svg className="w-3.5 h-3.5 text-fuchsia-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                        </svg>
                        <span>Full Screen</span>
                    </>
                )}
            </button>

            <span className="font-broadcast text-xs font-extrabold uppercase tracking-widest text-emerald-400 bg-black/45 px-3 py-1 rounded-sm border border-white/25 backdrop-blur-md">
                BROADCAST EDITION · CM 26
            </span>
        </div>

        {/* Center Split Broadcast Studio Title & Actions Card */}
        <div className="relative z-10 w-full max-w-md mt-8">
            <div className="broadcast-glass broadcast-sheen broadcast-chamfer-br p-6 sm:p-7 text-center">
                <div className="flex items-center justify-center gap-2.5 mb-2">
                    <div
                        className="w-9 h-9 text-amber-300 drop-shadow"
                        dangerouslySetInnerHTML={{ __html: TOURNAMENT_LOGOS[0].svg }}
                    />
                    <span className="font-broadcast text-sm font-bold uppercase tracking-[0.22em] text-amber-300">
                        SIKE&apos;S STUDIO BROADCAST
                    </span>
                </div>

                <h1 className="font-broadcast text-5xl sm:text-6xl font-extrabold uppercase tracking-tight text-white leading-[0.9]">
                    CRICKET MANAGER
                </h1>
                <div className="mt-1 mb-6 flex items-center justify-center gap-3">
                    <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-fuchsia-400" />
                    <span className="font-broadcast text-4xl font-extrabold text-fuchsia-300 tracking-widest">
                        2026
                    </span>
                    <span className="h-[2px] flex-1 bg-gradient-to-l from-transparent to-fuchsia-400" />
                </div>

                <div className="space-y-3">
                    {hasSaveData && (
                        <button
                            onClick={onResumeGame}
                            className="w-full py-3 px-6 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white font-broadcast text-2xl font-extrabold uppercase tracking-wider rounded-lg border border-white/35 shadow-xl transition-all active:scale-[0.98] cursor-pointer"
                        >
                            Resume Career
                        </button>
                    )}

                    <button
                        onClick={onStartNewGame}
                        className="w-full py-3 px-6 bg-white/95 hover:bg-white text-[#1a0836] font-broadcast text-2xl font-extrabold uppercase tracking-wider rounded-lg shadow-xl transition-all active:scale-[0.98] cursor-pointer"
                    >
                        {hasSaveData ? 'Start New Career' : 'Start Career'}
                    </button>

                    <div className="flex items-center justify-center gap-2">
                        <button
                            onClick={onToggleFullscreen}
                            className="flex-1 min-h-[40px] py-2 px-4 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-broadcast text-sm font-bold uppercase tracking-widest rounded-lg transition-all cursor-pointer"
                        >
                            {isFullscreen ? 'Exit Full Screen Mode' : 'Launch Full Screen Mode'}
                        </button>
                        <PWAInstallButton compact />
                    </div>

                    <button
                        onClick={onResetGame}
                        className="w-full bg-rose-600/20 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-500/35 font-broadcast text-xs font-bold uppercase tracking-widest py-2.5 px-4 rounded-lg transition-all cursor-pointer mt-2"
                    >
                        Wipe &amp; Clear All Saved Data
                    </button>
                </div>
            </div>
        </div>
    </BroadcastBackdrop>
);

export default MainMenu;
