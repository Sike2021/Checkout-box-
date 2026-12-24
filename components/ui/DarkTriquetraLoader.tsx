import React, { useEffect, useState, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import darkBloodFogUrl from '../../assets/images/dark_blood_fog.jpg';
import { subscribeLoading, LoadingSnapshot, getLoadingSnapshot } from '../../utils/core/coreServices';
import {
  isDarkLoadingAudioEnabled,
  setDarkLoadingAudioEnabled,
  startDarkLoadingAmbient,
  stopDarkLoadingAmbient,
} from '../../utils/core/coreServices';

/**
 * Three interlocking glowing rings inspired by classic Dark-series Triquetra minimalism.
 * Zero initials, zero emojis.
 */
export const DarkTriquetraEmblem: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 124, className = '' }) => {
  const uid = useRef(`triq-${Math.random().toString(36).slice(2, 8)}`).current;

  return (
    <div
      className={`dark-triquetra-wrap ${size <= 82 ? 'dark-triquetra-wrap--compact' : ''} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div className="dark-triquetra-aura" />
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        className="dark-triquetra-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id={`${uid}-glow`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={`${uid}-ringA`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff4d4d" />
            <stop offset="55%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient id={`${uid}-ringB`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
        </defs>

        {/* Subtle outer orbital hairline */}
        <circle
          cx="60"
          cy="60"
          r="53"
          stroke="rgba(220,38,38,0.22)"
          strokeWidth="1"
          strokeDasharray="6 10"
          className="dark-triquetra-orbit"
        />

        {/* Three interlocking base rings (Triquetra geometry) */}
        <g filter={`url(#${uid}-glow)`}>
          {/* Top ring */}
          <circle cx="60" cy="40" r="24" className="dark-triquetra-track" />
          <circle
            cx="60"
            cy="40"
            r="24"
            pathLength={100}
            stroke={`url(#${uid}-ringA)`}
            className="dark-triquetra-car dark-triquetra-car--1"
          />

          {/* Bottom-left ring */}
          <circle cx="42.5" cy="70" r="24" className="dark-triquetra-track" />
          <circle
            cx="42.5"
            cy="70"
            r="24"
            pathLength={100}
            stroke={`url(#${uid}-ringB)`}
            className="dark-triquetra-car dark-triquetra-car--2"
          />

          {/* Bottom-right ring */}
          <circle cx="77.5" cy="70" r="24" className="dark-triquetra-track" />
          <circle
            cx="77.5"
            cy="70"
            r="24"
            pathLength={100}
            stroke={`url(#${uid}-ringA)`}
            className="dark-triquetra-car dark-triquetra-car--3"
          />

          {/* Faint central inner ring unifying the trio */}
          <circle
            cx="60"
            cy="60"
            r="10"
            stroke="rgba(254,202,202,0.45)"
            strokeWidth="1.2"
            className="dark-triquetra-core"
          />
        </g>

        {/* Central pinpoint ember */}
        <circle cx="60" cy="60" r="2.2" fill="#fee2e2" className="dark-triquetra-dot" />
      </svg>
    </div>
  );
};

export interface DarkTriquetraLoaderProps {
  compact?: boolean;
  fullscreen?: boolean;
  label?: string;
  progress?: number | null;
  showSoundToggle?: boolean;
}

export const DarkTriquetraLoader: React.FC<DarkTriquetraLoaderProps> = ({
  compact = false,
  fullscreen = false,
  label,
  progress = null,
  showSoundToggle = true,
}) => {
  const [audioOn, setAudioOn] = useState<boolean>(() => isDarkLoadingAudioEnabled());

  const handleToggleAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !audioOn;
    setAudioOn(next);
    setDarkLoadingAudioEnabled(next);
    if (next) {
      startDarkLoadingAmbient();
    } else {
      stopDarkLoadingAmbient(200);
    }
  };

  if (fullscreen) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label || 'Loading'}
        className="dark-blood-overlay fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#070204] select-none"
      >
        {/* Full-viewport blood-ink crimson fog backdrop (scaled to eliminate edge bars) */}
        <img
          src={darkBloodFogUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="dark-blood-bg pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div className="dark-blood-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

        {showSoundToggle && (
          <button
            type="button"
            onClick={handleToggleAudio}
            aria-label={audioOn ? 'Mute Dark loading audio' : 'Unmute Dark loading audio'}
            title={audioOn ? 'Mute ambient sound' : 'Unmute ambient sound'}
            className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-red-500/35 bg-black/55 text-red-100/90 backdrop-blur-md transition hover:border-red-400/70 hover:bg-red-950/60 hover:text-white cursor-pointer"
          >
            {audioOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-red-300/60" />}
          </button>
        )}

        <div className="relative z-10 flex flex-col items-center gap-6 px-6 text-center">
          <DarkTriquetraEmblem size={142} />

          <div className="flex flex-col items-center gap-2">
            <span className="font-broadcast text-lg sm:text-xl font-bold uppercase tracking-[0.28em] text-red-50/95 drop-shadow-[0_2px_12px_rgba(220,38,38,0.55)]">
              {label || 'Initializing'}
            </span>
            <div className="h-[2px] w-44 overflow-hidden rounded-full bg-red-950/90 border border-red-500/20">
              {typeof progress === 'number' ? (
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-red-400 to-amber-300 transition-[width] duration-300"
                  style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
                />
              ) : (
                <div className="dark-blood-bar h-full w-1/3 bg-gradient-to-r from-transparent via-red-400 to-transparent" />
              )}
            </div>
            {typeof progress === 'number' && (
              <span className="font-mono text-[11px] font-bold tracking-widest text-red-200/80 tabular-nums">
                {progress}%
              </span>
            )}
          </div>
        </div>

        <span className="sr-only">{label || 'Loading...'}</span>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center gap-2.5 h-full w-full"
      role="status"
      aria-label={label || 'Loading'}
    >
      <DarkTriquetraEmblem size={compact ? 74 : 118} />
      {label && (
        <span className="font-broadcast text-xs uppercase tracking-[0.22em] text-red-100/85">
          {label}
        </span>
      )}
      <span className="sr-only">{label || 'Loading...'}</span>
    </div>
  );
};

/**
 * Mounted once at app root; listens to global loading bus (boot, cache downloads,
 * save loads, match broadcast prep, and async waits) and smoothly fades both the
 * crimson blood-ink screen and Dark ambient sound in and out.
 */
export const GlobalDarkLoadingOverlay: React.FC = () => {
  const [snap, setSnap] = useState<LoadingSnapshot>(() => getLoadingSnapshot());
  const [visible, setVisible] = useState<boolean>(() => getLoadingSnapshot().isActive);
  const [fadingOut, setFadingOut] = useState<boolean>(false);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeLoading(next => {
      setSnap(next);
      if (next.isActive) {
        if (hideTimerRef.current !== null) {
          window.clearTimeout(hideTimerRef.current);
          hideTimerRef.current = null;
        }
        setFadingOut(false);
        setVisible(true);
        startDarkLoadingAmbient();
      } else {
        stopDarkLoadingAmbient(450);
        setFadingOut(true);
        if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = window.setTimeout(() => {
          setVisible(false);
          setFadingOut(false);
          hideTimerRef.current = null;
        }, 420);
      }
    });

    return () => {
      unsubscribe();
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      stopDarkLoadingAmbient(250);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <DarkTriquetraLoader
        fullscreen
        label={snap.label || 'Loading'}
        progress={snap.progress}
        showSoundToggle
      />
    </div>
  );
};
