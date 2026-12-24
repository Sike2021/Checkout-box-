import { playSFX } from '../core/coreServices';
import { GameData, Inning, BattingPerformance, BowlingPerformance, MatchDelivery, Format } from '../../types';
import { TEAMS } from '../../data';
import { WORLD_CITY_LOGOS } from '../career/worldLeague';

// --- broadcastAudio.ts ---
class BroadcastAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private volume: number = 0.45;

  constructor() {
    try {
      const saved = localStorage.getItem('cricket_sfx_muted');
      if (saved === 'true') this.muted = true;
    } catch {}
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem('cricket_sfx_muted', String(m));
    } catch {}
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType = 'triangle', gainScale = 0.25) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), ctx.currentTime + dur);
      }
      gain.gain.setValueAtTime(this.volume * gainScale, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {}
  }

  private noiseBurst(dur: number, filterFreq: number, gainScale = 0.22) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp((-i / bufferSize) * 4);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      gain.gain.value = this.volume * gainScale;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch {}
  }

  public playCrispClick() {
    this.tone(720, 480, 0.06, 'sine', 0.14);
  }

  public playConfirmSelect() {
    this.tone(520, 780, 0.09, 'triangle', 0.18);
  }

  public playRunup() {
    this.tone(130, 85, 0.08, 'sine', 0.12);
  }

  public playBatCrack() {
    this.noiseBurst(0.11, 1450, 0.42);
    this.tone(360, 140, 0.07, 'triangle', 0.25);
  }

  public playWicket() {
    this.noiseBurst(0.24, 2200, 0.45);
    this.tone(820, 260, 0.26, 'sawtooth', 0.22);
    if (!this.muted) playSFX('umpire_out');
  }

  public playAppeal() {
    if (!this.muted) playSFX('appeal');
  }

  public playUmpireOut() {
    if (!this.muted) playSFX('umpire_out');
  }

  public playUmpireNotOut() {
    if (!this.muted) playSFX('umpire_not_out');
  }

  public playSix() {
    if (!this.muted) playSFX('six');
    else {
      this.tone(523.25, 659.25, 0.16, 'triangle', 0.26);
    }
  }

  public playFour() {
    if (!this.muted) playSFX('four');
    else {
      this.tone(587.33, 880, 0.15, 'triangle', 0.22);
    }
  }

  public playRun() {
    this.tone(440, 520, 0.06, 'sine', 0.1);
  }

  public playDot() {
    this.tone(200, 140, 0.07, 'sine', 0.12);
  }

  public playCue(cue: string) {
    if (cue === 'runup') this.playRunup();
    else if (cue === 'batCrack') this.playBatCrack();
    else if (cue === 'wicket') this.playWicket();
    else if (cue === 'appeal') this.playAppeal();
    else if (cue === 'umpire_out') this.playUmpireOut();
    else if (cue === 'umpire_not_out') this.playUmpireNotOut();
    else if (cue === 'six') this.playSix();
    else if (cue === 'four') this.playFour();
    else if (cue === 'run') this.playRun();
    else if (cue === 'dot') this.playDot();
  }
}

export const broadcastAudio = new BroadcastAudioEngine();

// --- broadcastUtils.ts ---
export interface TeamVisualInfo {
    id: string;
    name: string;
    shortCode: string;
    primaryColor: string;
    secondaryColor: string;
    logoSvg: string;
}

const SHORT_CODE_MAP: Record<string, string> = {
    kings: 'KNG',
    stars: 'STR',
    sixers: 'SXR',
    gladiators: 'GLD',
    eagles: 'EAG',
    hawks: 'HWK',
    knights: 'KNT',
    lions: 'LIO',
};

const COLOR_MAP: Record<string, { primary: string; secondary: string }> = {
    kings: { primary: '#d97706', secondary: '#78350f' },
    stars: { primary: '#059669', secondary: '#064e3b' },
    sixers: { primary: '#db2777', secondary: '#831843' },
    gladiators: { primary: '#7c3aed', secondary: '#4c1d95' },
    eagles: { primary: '#1d4ed8', secondary: '#1e3a8a' },
    hawks: { primary: '#ea580c', secondary: '#7c2d12' },
    knights: { primary: '#0284c7', secondary: '#1e293b' },
    lions: { primary: '#b45309', secondary: '#7f1d1d' },
};

const createFallbackLogo = (code: string, primary: string, secondary: string): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <defs>
            <linearGradient id="g_${code}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="${primary}" />
                <stop offset="100%" stop-color="${secondary}" />
            </linearGradient>
        </defs>
        <path d="M50 6 L90 22 V56 C90 77 50 94 50 94 C50 94 10 77 10 56 V22 Z" fill="url(#g_${code})" stroke="#ffffff" stroke-width="4" stroke-opacity="0.7"/>
        <text x="50" y="61" font-family="Barlow Condensed, Arial, sans-serif" font-size="30" font-weight="800" fill="#ffffff" text-anchor="middle">${code}</text>
    </svg>`;
};

export const getTeamShortCode = (name?: string): string => {
    if (!name) return 'TBC';
    const clean = name.trim();
    const mapped = SHORT_CODE_MAP[clean.toLowerCase()];
    if (mapped) return mapped;
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
        if (words.length >= 3) {
            return (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
        }
        return (words[0][0] + words[1].slice(0, 2)).toUpperCase();
    }
    return clean.slice(0, 3).toUpperCase();
};

export const getTeamVisuals = (teamNameOrId?: string | null, gameData?: GameData | null): TeamVisualInfo => {
    const query = (teamNameOrId || '').trim().toLowerCase();
    const teamDataList = gameData?.allTeamsData?.length ? gameData.allTeamsData : TEAMS;
    const matchedData = teamDataList.find(
        t => t.id.toLowerCase() === query || t.name.toLowerCase() === query
    );
    const matchedTeam = gameData?.teams?.find(
        t => t.id.toLowerCase() === query || t.name.toLowerCase() === query
    );
    const wlTeam = gameData?.worldLeague?.teams?.find(
        t => t.id.toLowerCase() === query || t.name.toLowerCase() === query
    );

    const resolvedName = matchedData?.name || matchedTeam?.name || wlTeam?.name || teamNameOrId || 'Team';
    const resolvedId = matchedData?.id || matchedTeam?.id || wlTeam?.id || resolvedName.toLowerCase().replace(/\s+/g, '-');
    const shortCode =
        matchedTeam?.kit?.clubInitials ||
        matchedTeam?.shortName ||
        matchedData?.kit?.clubInitials ||
        getTeamShortCode(resolvedName);
    const defaultColors = COLOR_MAP[resolvedName.toLowerCase()] || { primary: '#2563eb', secondary: '#1e1b4b' };

    const primaryColor =
        matchedTeam?.kit?.primaryColor ||
        matchedTeam?.primaryColor ||
        matchedData?.kit?.primaryColor ||
        matchedData?.primaryColor ||
        defaultColors.primary;

    const secondaryColor =
        matchedTeam?.kit?.secondaryColor ||
        matchedTeam?.secondaryColor ||
        matchedData?.kit?.secondaryColor ||
        matchedData?.secondaryColor ||
        defaultColors.secondary;

    const wlLogo = WORLD_CITY_LOGOS[resolvedName] || '';
    const logoSvg = matchedData?.logo || wlLogo || createFallbackLogo(shortCode, primaryColor, secondaryColor);

    return {
        id: resolvedId,
        name: resolvedName,
        shortCode,
        primaryColor,
        secondaryColor,
        logoSvg,
    };
};

export const formatBroadcastPlayerName = (fullName?: string, mode: 'full' | 'initial' = 'full'): string => {
    if (!fullName) return 'PLAYER';
    const clean = fullName.trim();
    if (mode === 'full') return clean.toUpperCase();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].toUpperCase();
    const firstInitial = parts[0][0];
    const rest = parts.slice(1).join(' ');
    return `${firstInitial} ${rest}`.toUpperCase();
};

export const getPlayerNationality = (playerId: string, gameData?: GameData | null): string => {
    if (!gameData?.allPlayers) return 'Pakistan';
    const p = gameData.allPlayers.find(pl => pl.id === playerId);
    if (!p) return 'Pakistan';
    const raw = (p.nationality || '').trim();
    if (!p.isForeign && (!raw || ['local', 'national', 'domestic'].includes(raw.toLowerCase()))) {
        return 'Pakistan';
    }
    return raw || (p.isForeign ? 'International' : 'Pakistan');
};

export const getTopBatters = (inning?: Inning | null, limit = 4): BattingPerformance[] => {
    if (!inning?.batting) return [];
    return [...inning.batting]
        .filter(b => b.balls > 0 || b.runs > 0 || b.isOut)
        .sort((a, b) => {
            if (b.runs !== a.runs) return b.runs - a.runs;
            if (a.balls !== b.balls) return a.balls - b.balls;
            return (a.isOut ? 1 : 0) - (b.isOut ? 1 : 0);
        })
        .slice(0, limit);
};

export const getTopBowlers = (inning?: Inning | null, limit = 4): BowlingPerformance[] => {
    if (!inning?.bowling) return [];
    return [...inning.bowling]
        .filter(b => b.ballsBowled > 0 || parseFloat(b.overs || '0') > 0)
        .sort((a, b) => {
            if (b.wickets !== a.wickets) return b.wickets - a.wickets;
            if (a.runsConceded !== b.runsConceded) return a.runsConceded - b.runsConceded;
            return b.ballsBowled - a.ballsBowled;
        })
        .slice(0, limit);
};

export const formatMatchHeading = (matchNumber?: string | number): { top: string; bottom: string } => {
    const raw = String(matchNumber ?? '1').trim();
    if (/^sf/i.test(raw)) {
        return { top: raw.toUpperCase(), bottom: 'SUMMARY' };
    }
    if (/^qf/i.test(raw)) {
        return { top: raw.toUpperCase(), bottom: 'SUMMARY' };
    }
    if (/final/i.test(raw)) {
        return { top: 'FINAL', bottom: 'SUMMARY' };
    }
    return { top: `MATCH ${raw}`, bottom: 'SUMMARY' };
};

export const getCurrentOverBoxes = (
    currentInning?: Inning | null,
    recentBalls: string[] = []
): string[] => {
    if (!currentInning) return [];
    const deliveries: MatchDelivery[] = currentInning.deliveries || [];
    const [oversCompletedStr, ballsInOverStr] = (currentInning.overs || '0.0').split('.');
    const oversCompleted = parseInt(oversCompletedStr || '0', 10) || 0;
    const ballsInCurrentOver = parseInt(ballsInOverStr || '0', 10) || 0;

    if (deliveries.length > 0) {
        // Active over is oversCompleted + 1 unless ball 6 just completed (ballsInCurrentOver === 0 and deliveries > 0)
        const targetOverNum = ballsInCurrentOver === 0 ? oversCompleted : oversCompleted + 1;
        const overBalls = deliveries
            .filter(d => d.overNumber === targetOverNum)
            .map(d => d.label);
        if (overBalls.length > 0) {
            return overBalls.slice(-6);
        }
    }

    // Fallback to recentBalls (newest first in hooks/useLiveMatch)
    const count = ballsInCurrentOver > 0 ? ballsInCurrentOver : Math.min(6, recentBalls.length);
    if (count === 0) return [];
    return recentBalls.slice(0, count).reverse();
};

export const MATCHDAY_POPUP_STORAGE_KEY = 'cm26_show_matchday_popup';

export const isMatchDayPopupEnabled = (): boolean => {
    try {
        if (typeof window === 'undefined' || !window.localStorage) return true;
        const stored = window.localStorage.getItem(MATCHDAY_POPUP_STORAGE_KEY);
        return stored === null ? true : stored !== 'false';
    } catch {
        return true;
    }
};

export const setMatchDayPopupEnabled = (enabled: boolean): void => {
    try {
        if (typeof window === 'undefined' || !window.localStorage) return;
        window.localStorage.setItem(MATCHDAY_POPUP_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
        // Ignore storage errors cleanly
    }
};

// --- dlsEngine.ts ---
/**
 * Standardized Duckworth-Lewis-Stern (DLS) resource percentage curves.
 * Rows correspond to overs remaining (0 to 50 in standard ODI increments);
 * columns correspond to wickets lost (0 to 9).
 */
const DLS_RESOURCE_ANCHORS: { overs: number; resources: number[] }[] = [
    { overs: 50, resources: [100.0, 93.4, 85.1, 74.9, 62.7, 49.0, 34.9, 22.0, 11.9, 4.7] },
    { overs: 40, resources: [89.3, 84.2, 77.8, 69.6, 59.5, 47.6, 34.6, 22.0, 11.9, 4.7] },
    { overs: 30, resources: [75.1, 71.8, 67.3, 61.6, 54.1, 44.7, 33.6, 21.8, 11.9, 4.7] },
    { overs: 25, resources: [66.5, 63.9, 60.5, 56.0, 50.0, 42.2, 32.6, 21.6, 11.9, 4.7] },
    { overs: 20, resources: [56.6, 54.8, 52.4, 49.1, 44.6, 38.6, 30.8, 21.2, 11.9, 4.7] },
    { overs: 15, resources: [45.2, 44.1, 42.6, 40.5, 37.6, 33.5, 27.9, 20.4, 11.8, 4.7] },
    { overs: 12, resources: [37.6, 36.8, 35.8, 34.3, 32.2, 29.2, 25.0, 19.2, 11.5, 4.7] },
    { overs: 10, resources: [32.1, 31.6, 30.8, 29.8, 28.3, 26.1, 22.8, 17.9, 11.4, 4.7] },
    { overs: 8, resources: [26.4, 26.0, 25.5, 24.8, 23.8, 22.3, 19.9, 16.2, 10.9, 4.7] },
    { overs: 6, resources: [20.3, 20.1, 19.8, 19.4, 18.8, 17.8, 16.3, 13.8, 9.9, 4.6] },
    { overs: 5, resources: [17.2, 17.0, 16.8, 16.5, 16.1, 15.4, 14.3, 12.5, 9.4, 4.6] },
    { overs: 4, resources: [13.9, 13.8, 13.7, 13.5, 13.2, 12.7, 11.9, 10.7, 8.4, 4.4] },
    { overs: 3, resources: [10.6, 10.5, 10.4, 10.3, 10.1, 9.9, 9.4, 8.7, 7.2, 4.1] },
    { overs: 2, resources: [7.2, 7.1, 7.1, 7.0, 7.0, 6.8, 6.6, 6.2, 5.5, 3.7] },
    { overs: 1, resources: [3.6, 3.6, 3.6, 3.6, 3.6, 3.5, 3.5, 3.4, 3.2, 2.5] },
    { overs: 0, resources: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0] },
];

export const getDlsG50ForFormat = (formatOvers: number): number => {
    if (formatOvers <= 10) return 118;
    if (formatOvers <= 20) return 172;
    return 245;
};

/**
 * Returns raw DLS remaining resource percentage on the 50-over scale (0..100).
 */
export const getRawDlsResource = (oversRemaining: number, wicketsLost: number): number => {
    const ov = Math.max(0, Math.min(50, oversRemaining));
    const wkt = Math.max(0, Math.min(9, Math.floor(wicketsLost)));
    if (ov <= 0) return 0;

    for (let i = 0; i < DLS_RESOURCE_ANCHORS.length - 1; i++) {
        const hi = DLS_RESOURCE_ANCHORS[i];
        const lo = DLS_RESOURCE_ANCHORS[i + 1];
        if (ov <= hi.overs && ov >= lo.overs) {
            const t = hi.overs === lo.overs ? 0 : (ov - lo.overs) / (hi.overs - lo.overs);
            return lo.resources[wkt] + t * (hi.resources[wkt] - lo.resources[wkt]);
        }
    }
    return DLS_RESOURCE_ANCHORS[0].resources[wkt];
};

/**
 * Returns normalized DLS resource remaining for the active match format (0..100%).
 * Full overs at 0 wickets always equals 100%.
 */
export const getDlsResourceRemaining = (
    formatOvers: number,
    oversRemaining: number,
    wicketsLost: number
): number => {
    const fullFormat = Math.max(1, getRawDlsResource(Math.min(50, formatOvers), 0));
    const current = getRawDlsResource(Math.min(formatOvers, Math.max(0, oversRemaining)), wicketsLost);
    return Math.max(0, Math.min(100, Number(((current / fullFormat) * 100).toFixed(2))));
};

/**
 * Computes exact resource used by an innings, properly accounting for a mid-innings
 * interruption where fewer overs were actually available than initially scheduled.
 */
export const getInningsResourceUsed = (
    formatOvers: number,
    scheduledOversBeforeStop: number,
    oversPlayedBeforeStop: number,
    wicketsAtStop: number,
    revisedOversAfterStop?: number | null
): number => {
    const fullFormat = Math.max(1, getRawDlsResource(Math.min(50, formatOvers), 0));
    const rStart = getRawDlsResource(Math.min(50, scheduledOversBeforeStop), 0);

    if (revisedOversAfterStop !== undefined && revisedOversAfterStop !== null && revisedOversAfterStop < scheduledOversBeforeStop) {
        const ovRemainingBefore = Math.max(0, scheduledOversBeforeStop - oversPlayedBeforeStop);
        const ovRemainingAfter = Math.max(0, revisedOversAfterStop - oversPlayedBeforeStop);
        const rBefore = getRawDlsResource(ovRemainingBefore, wicketsAtStop);
        const rAfter = getRawDlsResource(ovRemainingAfter, wicketsAtStop);
        const used = Math.max(0, rStart - (rBefore - rAfter));
        return Math.max(0, Math.min(100, Number(((used / fullFormat) * 100).toFixed(2))));
    }

    return Math.max(0, Math.min(100, Number(((rStart / fullFormat) * 100).toFixed(2))));
};

export const parseOversToDecimal = (oversStr: string | number): number => {
    const num = typeof oversStr === 'string' ? parseFloat(oversStr) : oversStr;
    if (!Number.isFinite(num) || num <= 0) return 0;
    const completed = Math.floor(num);
    const balls = Math.round((num - completed) * 10);
    return completed + Math.min(5, Math.max(0, balls)) / 6;
};

export interface DlsTargetCalculation {
    target: number;
    parScore: number;
    resource1Pct: number;
    resource2Pct: number;
    note: string;
}

/**
 * Full two-innings DLS revised target calculation.
 * Works identically whether the 1st innings was interrupted, the 2nd innings was shortened, or both.
 */
export const calculateDlsRevisedTarget = (params: {
    formatOvers: number;
    firstInningsScore: number;
    firstInningsResourcePct: number;
    secondInningsResourcePct: number;
}): DlsTargetCalculation => {
    const r1 = Math.max(5, Math.min(100, params.firstInningsResourcePct));
    const r2 = Math.max(5, Math.min(100, params.secondInningsResourcePct));
    const g50 = getDlsG50ForFormat(params.formatOvers);

    let parFloat: number;
    let note: string;
    if (Math.abs(r2 - r1) < 0.05) {
        parFloat = params.firstInningsScore;
        note = 'Equal DLS resources — standard target applies';
    } else if (r2 < r1) {
        parFloat = params.firstInningsScore * (r2 / r1);
        note = `Team 2 has fewer resources (${r2.toFixed(1)}% vs ${r1.toFixed(1)}%) — target scaled down`;
    } else {
        parFloat = params.firstInningsScore + g50 * ((r2 - r1) / 100);
        note = `Team 2 has more resources (${r2.toFixed(1)}% vs ${r1.toFixed(1)}%) — G50(${g50}) uplift applied`;
    }

    const parScore = Math.max(0, Math.floor(parFloat));
    return {
        target: parScore + 1,
        parScore,
        resource1Pct: Number(r1.toFixed(1)),
        resource2Pct: Number(r2.toFixed(1)),
        note,
    };
};

/**
 * Live DLS par score at the current point in a chase (2nd innings).
 */
export const calculateDlsLiveParScore = (params: {
    formatOvers: number;
    firstInningsScore: number;
    firstInningsResourcePct: number;
    secondInningsAllocatedOvers: number;
    currentOversBowled: number;
    wicketsLost: number;
}): number => {
    const r1 = Math.max(5, Math.min(100, params.firstInningsResourcePct));
    const r2Total = Math.max(5, getDlsResourceRemaining(params.formatOvers, params.secondInningsAllocatedOvers, 0));
    const oversLeft = Math.max(0, params.secondInningsAllocatedOvers - params.currentOversBowled);
    const r2Remaining = getDlsResourceRemaining(params.formatOvers, oversLeft, params.wicketsLost);
    const r2Used = Math.max(0, r2Total - r2Remaining);
    const g50 = getDlsG50ForFormat(params.formatOvers);

    if (r2Total <= r1) {
        return Math.max(0, Math.floor(params.firstInningsScore * (r2Used / r1)));
    }
    const revisedTotal = params.firstInningsScore + g50 * ((r2Total - r1) / 100);
    return Math.max(0, Math.floor(revisedTotal * (r2Used / r2Total)));
};

/**
 * Expected 1st-innings par score using DLS resource consumption (replaces hardcoded static values).
 */
export const calculateFirstInningsDlsPar = (
    formatOvers: number,
    oversBowled: number,
    wicketsLost: number
): number => {
    const g50 = getDlsG50ForFormat(formatOvers);
    const oversLeft = Math.max(0, formatOvers - oversBowled);
    const rRem = getDlsResourceRemaining(formatOvers, oversLeft, wicketsLost);
    const rUsed = Math.max(0, 100 - rRem);
    // Project total from resources used so far scaled against expected total G50
    return Math.max(10, Math.round(g50 * (rUsed / 100)));
};

export const getMaxOversForDlsFormat = (format: Format | string): number => {
    if (format === Format.T10) return 10;
    if (format === Format.T20 || format === Format.WLT20) return 20;
    if (format === Format.ODI) return 50;
    return 90;
};
