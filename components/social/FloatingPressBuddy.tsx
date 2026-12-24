import React, { useEffect, useRef, useState } from 'react';
import {
  PRESS_BUDDY_EVENT,
  PressBuddyPrefs,
  PressBuddySkin,
  loadPressBuddyPrefs,
} from '../../utils/social/socialEngine';

export const PressBuddyGlyph: React.FC<{
  skin: PressBuddySkin;
  accentColor: string;
  customInitial: string;
  customName: string;
  compact?: boolean;
}> = ({ skin, accentColor, customInitial, customName, compact = false }) => {
  const iconSize = compact ? 30 : 38;

  if (skin === 'ball') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <radialGradient id="cbGrad" cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ff6b7a" />
            <stop offset="48%" stopColor={accentColor} />
            <stop offset="100%" stopColor="#4c0519" />
          </radialGradient>
        </defs>
        <circle cx="24" cy="24" r="20" fill="url(#cbGrad)" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" />
        <path d="M10 14 Q24 24 38 34" fill="none" stroke="#fff7ed" strokeWidth="2.4" strokeDasharray="3 2.5" strokeLinecap="round" />
        <path d="M12 11.5 Q25.5 21.5 40 31.5" fill="none" stroke="#fed7aa" strokeWidth="1.1" strokeDasharray="2 3" strokeLinecap="round" opacity="0.85" />
        <ellipse cx="17" cy="14" rx="5" ry="2.6" transform="rotate(-28 17 14)" fill="#ffffff" opacity="0.35" />
      </svg>
    );
  }

  if (skin === 'bat') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <g transform="rotate(-38 24 24)">
          <rect x="21.5" y="4" width="5" height="12" rx="2.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.8" />
          <line x1="21.5" y1="8" x2="26.5" y2="8" stroke={accentColor} strokeWidth="1.8" />
          <line x1="21.5" y1="12" x2="26.5" y2="12" stroke={accentColor} strokeWidth="1.8" />
          <rect x="17" y="15.5" width="14" height="27" rx="3" fill="#f5deb3" stroke="#92400e" strokeWidth="1.4" />
          <path d="M24 16 L24 41" stroke="#b45309" strokeWidth="1.2" opacity="0.55" />
          <rect x="18.2" y="21" width="11.6" height="5" rx="1" fill={accentColor} opacity="0.9" />
        </g>
      </svg>
    );
  }

  if (skin === 'helmet') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <path d="M9 28 C9 14, 18 8, 28 8 C36 8, 40 14, 40 24 L37 28 Z" fill={accentColor} stroke="#ffffff" strokeWidth="1.3" strokeOpacity="0.5" />
        <path d="M27 23 L43 24 L42 27.5 L26 26.5 Z" fill="#0f172a" />
        <path d="M27 26.5 L27 36 C33 38, 39 35, 41 28" fill="none" stroke="#e2e8f0" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="27" y1="30.5" x2="40" y2="30.5" stroke="#e2e8f0" strokeWidth="1.5" />
        <line x1="33" y1="26.5" x2="33" y2="36.5" stroke="#cbd5e1" strokeWidth="1.4" />
        <circle cx="23" cy="21" r="2.2" fill="#f8fafc" opacity="0.85" />
      </svg>
    );
  }

  if (skin === 'player') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#0f172a" stroke={accentColor} strokeWidth="2.2" />
        <circle cx="22" cy="14" r="5" fill={accentColor} stroke="#fde68a" strokeWidth="1.2" />
        <path d="M16 20 L28 20 L31 32 L25 32 L24 27 L20 38 L15 38 L17 27 L14 27 Z" fill="#f8fafc" />
        <path d="M26 22 L38 14" stroke="#f5deb3" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (skin === 'robo') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <line x1="24" y1="5" x2="24" y2="11" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="24" cy="5" r="2.8" fill="#fbbf24" />
        <rect x="8" y="19" width="4" height="10" rx="2" fill={accentColor} />
        <rect x="36" y="19" width="4" height="10" rx="2" fill={accentColor} />
        <rect x="11" y="11" width="26" height="24" rx="8" fill="#f8fafc" stroke={accentColor} strokeWidth="2.4" />
        <rect x="15" y="17" width="18" height="10" rx="4" fill="#0f172a" />
        <circle cx="20" cy="22" r="2.4" fill="#38bdf8" />
        <circle cx="28" cy="22" r="2.4" fill="#38bdf8" />
        <path d="M20 30 Q24 33 28 30" fill="none" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
        <rect x="18" y="36" width="12" height="5" rx="2" fill={accentColor} />
      </svg>
    );
  }

  if (skin === 'bird') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <path d="M8 24 C14 10, 28 9, 36 16 L43 18 L37 22 C35 32, 24 36, 12 31 Z" fill={accentColor} stroke="#fff" strokeWidth="1.2" strokeOpacity="0.4" />
        <path d="M12 22 C16 14, 24 14, 29 21 C24 25, 17 26, 12 22 Z" fill="#fef3c7" opacity="0.92" />
        <circle cx="32.5" cy="17.5" r="2" fill="#0f172a" />
        <circle cx="33.1" cy="17" r="0.7" fill="#fff" />
        <path d="M6 27 L13 24 L11 31 Z" fill="#0f172a" opacity="0.7" />
      </svg>
    );
  }

  if (skin === 'mic') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <rect x="18" y="6" width="12" height="20" rx="6" fill={accentColor} stroke="#fff" strokeWidth="1.4" />
        <line x1="20" y1="12" x2="28" y2="12" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.3" />
        <line x1="20" y1="16" x2="28" y2="16" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.3" />
        <line x1="20" y1="20" x2="28" y2="20" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.3" />
        <path d="M13 22 C13 30, 35 30, 35 22" fill="none" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="24" y1="29" x2="24" y2="39" stroke="#e2e8f0" strokeWidth="2.6" />
        <line x1="16" y1="39" x2="32" y2="39" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (skin === 'flag') {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 48 48" aria-hidden="true">
        <rect x="10" y="7" width="3.5" height="35" rx="1.5" fill="#e2e8f0" />
        <circle cx="11.75" cy="7" r="3" fill="#fbbf24" />
        <path d="M13.5 10 L40 13 L34 20 L40 27 L13.5 28 Z" fill={accentColor} stroke="#fff" strokeWidth="1.2" />
        <path d="M13.5 19 L34 20" stroke="#fde047" strokeWidth="2.4" />
      </svg>
    );
  }

  if (skin === 'initial') {
    const ch = (customInitial || 'P').trim().toUpperCase().slice(0, 2);
    return (
      <div
        style={{ background: accentColor }}
        className={`${compact ? 'w-8 h-8 text-sm' : 'w-11 h-11 text-base'} rounded-full flex items-center justify-center font-broadcast font-black text-white border-2 border-white/80 shadow-lg select-none`}
      >
        {ch}
      </div>
    );
  }

  // 'name' skin
  const label = (customName || 'Press').trim().slice(0, 16) || 'Press';
  return (
    <div
      style={{ background: accentColor }}
      className="px-3 py-1.5 rounded-full border-2 border-white/80 text-white font-broadcast font-extrabold text-xs uppercase tracking-wider shadow-lg flex items-center gap-1.5 whitespace-nowrap select-none"
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="22" />
      </svg>
      <span>{label}</span>
    </div>
  );
};

interface FloatingPressBuddyProps {
  onOpenPress: () => void;
}

export const FloatingPressBuddy: React.FC<FloatingPressBuddyProps> = ({ onOpenPress }) => {
  const [prefs, setPrefs] = useState<PressBuddyPrefs>(() => loadPressBuddyPrefs());
  const [pos, setPos] = useState({ x: 24, y: 180 });
  const [hovered, setHovered] = useState(false);

  const posRef = useRef({ x: 24, y: 180 });
  const velRef = useRef({ vx: 24, vy: 18 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });
  const baseYRef = useRef(180);

  // Sync live updates from Settings
  useEffect(() => {
    const onPrefsUpdate = (e: Event) => {
      const detail = (e as CustomEvent<PressBuddyPrefs>).detail;
      if (detail) setPrefs(detail);
      else setPrefs(loadPressBuddyPrefs());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'psl_press_buddy_prefs_v1') {
        setPrefs(loadPressBuddyPrefs());
      }
    };
    window.addEventListener(PRESS_BUDDY_EVENT, onPrefsUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PRESS_BUDDY_EVENT, onPrefsUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Place safely near bottom-right on first mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initX = Math.max(12, window.innerWidth - 88);
    const initY = Math.max(96, window.innerHeight - 170);
    posRef.current = { x: initX, y: initY };
    baseYRef.current = initY;
    setPos({ x: initX, y: initY });
  }, []);

  // Gentle motion loop (pauses when hovered, dragged, or motion === 'still')
  useEffect(() => {
    if (!prefs.enabled || prefs.motion === 'still') return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (!dragRef.current.active && !hovered) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const padX = prefs.skin === 'name' ? 128 : 74;
        const minX = 10;
        const maxX = Math.max(minX + 10, w - padX);
        const minY = 76;
        const maxY = Math.max(minY + 10, h - 148);

        if (prefs.motion === 'drift') {
          let nx = posRef.current.x + velRef.current.vx * dt;
          let ny = posRef.current.y + velRef.current.vy * dt;
          if (nx < minX || nx > maxX) {
            velRef.current.vx *= -1;
            nx = Math.max(minX, Math.min(maxX, nx));
          }
          if (ny < minY || ny > maxY) {
            velRef.current.vy *= -1;
            ny = Math.max(minY, Math.min(maxY, ny));
          }
          posRef.current = { x: nx, y: ny };
          setPos({ x: nx, y: ny });
        } else {
          // gentle vertical float around current resting Y
          const bobY = Math.max(minY, Math.min(maxY, baseYRef.current + Math.sin(now * 0.0022) * 10));
          posRef.current = { x: posRef.current.x, y: bobY };
          setPos({ x: posRef.current.x, y: bobY });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [prefs.enabled, prefs.motion, prefs.skin, hovered]);

  if (!prefs.enabled) return null;

  const sizeScale = prefs.size === 'sm' ? 'scale-90' : prefs.size === 'lg' ? 'scale-110' : 'scale-100';

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
    }
    const maxX = Math.max(12, window.innerWidth - (prefs.skin === 'name' ? 128 : 74));
    const maxY = Math.max(80, window.innerHeight - 140);
    const nx = Math.max(8, Math.min(maxX, dragRef.current.origX + dx));
    const ny = Math.max(68, Math.min(maxY, dragRef.current.origY + dy));
    posRef.current = { x: nx, y: ny };
    baseYRef.current = ny;
    setPos({ x: nx, y: ny });
  };

  const handlePointerUp = () => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      onOpenPress();
    }
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={`Open Press Room (${prefs.customName || 'Press'})`}
      aria-label={`Open Press Room via ${prefs.customName || 'Press'} companion`}
      style={{
        left: `${Math.round(pos.x)}px`,
        top: `${Math.round(pos.y)}px`,
        touchAction: 'none',
      }}
      className={`fixed z-40 group flex items-center justify-center rounded-full cursor-pointer select-none transition-transform duration-150 ${sizeScale} ${
        prefs.skin === 'name'
          ? 'p-0 bg-transparent'
          : 'p-1.5 bg-slate-950/75 border border-white/25 shadow-[0_8px_28px_rgba(0,0,0,0.45)] hover:scale-110'
      }`}
    >
      <PressBuddyGlyph
        skin={prefs.skin}
        accentColor={prefs.accentColor}
        customInitial={prefs.customInitial}
        customName={prefs.customName}
      />
      {prefs.skin !== 'name' && (
        <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950/90 border border-white/15 text-[9px] font-bold uppercase tracking-wider text-amber-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
          {prefs.customName || 'Press'}
        </span>
      )}
    </button>
  );
};

export default FloatingPressBuddy;
