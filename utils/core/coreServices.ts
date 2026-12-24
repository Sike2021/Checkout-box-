

// --- loadingManager.ts ---
export type LoadingReason =
  | 'boot'
  | 'cache-download'
  | 'save-load'
  | 'match-prep'
  | 'async-wait';

export interface ActiveLoadingEntry {
  reason: LoadingReason;
  label: string;
  progress?: number | null;
  startedAt: number;
}

export interface LoadingSnapshot {
  isActive: boolean;
  label: string;
  progress: number | null;
  reason: LoadingReason | null;
  entries: ActiveLoadingEntry[];
}

type LoadingListener = (snapshot: LoadingSnapshot) => void;

const REASON_PRIORITY: Record<LoadingReason, number> = {
  boot: 5,
  'save-load': 4,
  'match-prep': 3,
  'cache-download': 2,
  'async-wait': 1,
};

const activeMap = new Map<LoadingReason, ActiveLoadingEntry>();
const listeners = new Set<LoadingListener>();

function buildSnapshot(): LoadingSnapshot {
  if (activeMap.size === 0) {
    return {
      isActive: false,
      label: '',
      progress: null,
      reason: null,
      entries: [],
    };
  }

  const entries = Array.from(activeMap.values()).sort(
    (a, b) => (REASON_PRIORITY[b.reason] || 0) - (REASON_PRIORITY[a.reason] || 0)
  );
  const top = entries[0];
  return {
    isActive: true,
    label: top.label,
    progress: typeof top.progress === 'number' ? Math.max(0, Math.min(100, Math.round(top.progress))) : null,
    reason: top.reason,
    entries,
  };
}

function notify() {
  const snap = buildSnapshot();
  listeners.forEach(fn => {
    try {
      fn(snap);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

export function beginLoading(reason: LoadingReason, label: string, progress?: number | null) {
  const existing = activeMap.get(reason);
  activeMap.set(reason, {
    reason,
    label,
    progress: progress !== undefined ? progress : existing?.progress ?? null,
    startedAt: existing?.startedAt ?? Date.now(),
  });
  notify();
}

export function updateLoadingProgress(reason: LoadingReason, progress: number | null, label?: string) {
  const existing = activeMap.get(reason);
  if (!existing) {
    if (label) beginLoading(reason, label, progress);
    return;
  }
  activeMap.set(reason, {
    ...existing,
    label: label ?? existing.label,
    progress,
  });
  notify();
}

export function endLoading(reason: LoadingReason) {
  if (!activeMap.has(reason)) return;
  activeMap.delete(reason);
  notify();
}

export function getLoadingSnapshot(): LoadingSnapshot {
  return buildSnapshot();
}

export function subscribeLoading(listener: LoadingListener): () => void {
  listeners.add(listener);
  listener(buildSnapshot());
  return () => {
    listeners.delete(listener);
  };
}

export async function withGlobalLoading<T>(
  reason: LoadingReason,
  label: string,
  task: () => Promise<T>
): Promise<T> {
  beginLoading(reason, label);
  try {
    return await task();
  } finally {
    endLoading(reason);
  }
}

// --- storage.ts ---
// Pure TypeScript IndexedDB & LocalStorage hybrid storage manager
// Guarantees unlimited save capacity (IndexedDB) without 5MB quota errors.

const DB_NAME = 'CricketManagerDB';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const SAVE_KEY = 'cricketManagerSave';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in this environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB'));
    };
  });
}

/**
 * Saves game data into IndexedDB (primary) and attempts localStorage (backup).
 * Catches quota exceeded errors gracefully without throwing.
 */
export async function saveGameLocally(gameData: unknown): Promise<boolean> {
  let savedToIdb = false;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(gameData, SAVE_KEY);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    savedToIdb = true;
  } catch (err) {
    console.warn('IndexedDB write failed, trying fallback:', err);
  }

  // Also try saving to localStorage as a synchronous fallback if possible
  try {
    const serialized = JSON.stringify(gameData);
    localStorage.setItem(SAVE_KEY, serialized);
  } catch (err) {
    // QuotaExceededError is expected on large careers (>5MB).
    // As long as IndexedDB saved, we are completely safe!
    if (savedToIdb) {
      console.info('localStorage quota reached; state safely persisted in IndexedDB.');
    } else {
      console.warn('Failed to save to both IndexedDB and localStorage:', err);
    }
  }

  return savedToIdb;
}

/**
 * Loads game data from IndexedDB (first) or localStorage (fallback/migration).
 */
export async function loadGameLocally(): Promise<any | null> {
  // 1. Try IndexedDB first
  try {
    const db = await openDatabase();
    const result = await new Promise<any>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SAVE_KEY);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (result) {
      return result;
    }
  } catch (err) {
    console.warn('IndexedDB read failed, trying localStorage fallback:', err);
  }

  // 2. Fallback to localStorage (for migration of existing saves)
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migrate to IndexedDB for future larger saves
      saveGameLocally(parsed).catch(console.error);
      return parsed;
    }
  } catch (err) {
    console.error('Failed to parse localStorage save:', err);
  }

  return null;
}

/**
 * Checks if a local save exists in either IndexedDB or localStorage.
 */
export async function hasLocalSave(): Promise<boolean> {
  try {
    const db = await openDatabase();
    const result = await new Promise<any>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SAVE_KEY);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (result) return true;
  } catch {
    // ignore
  }

  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
}

/**
 * Completely clears local save data from IndexedDB and localStorage.
 */
export async function deleteLocalSave(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(SAVE_KEY);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB delete failed:', err);
  }

  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (err) {
    console.warn('localStorage removeItem failed:', err);
  }
}

// --- soundManager.ts ---
// Web Audio API Synthesizer Sound Manager
// Generates procedural sounds for game actions to avoid external assets dependency

export type SFXType =
    | 'click'
    | 'success'
    | 'error'
    | 'four'
    | 'six'
    | 'wicket'
    | 'cheer'
    | 'bounce'
    | 'stroke'
    | 'bowled'
    | 'catch'
    | 'fifty'
    | 'hundred'
    | 'drs_beep'
    | 'drs_verdict'
    | 'firework'
    | 'celebration'
    | 'appeal'
    | 'umpire_out'
    | 'umpire_not_out'
    | 'bid_tuktuk'
    | 'gavel';

let audioContext: AudioContext | null = null;
let sfxEnabled = true;
let musicEnabled = false;
let darkLoadingAudioEnabled = true;
let bidTukTukEnabled = true;

// TTS Settings
let ttsEnabled = true;
let ttsVolume = 1.0;
let ttsRate = 1.1;
let ttsPitch = 1.0;
let ttsVoiceName = '';

// Safe localStorage helper
const safeStorage = {
    getItem: (key: string): string | null => {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    },
    setItem: (key: string, value: string): void => {
        try {
            localStorage.setItem(key, value);
        } catch {
            // ignore
        }
    }
};

// Initialize settings from localStorage if available
if (typeof window !== 'undefined') {
    sfxEnabled = safeStorage.getItem('cricket_sfx_enabled') !== 'false';
    musicEnabled = safeStorage.getItem('cricket_music_enabled') === 'true';
    darkLoadingAudioEnabled = safeStorage.getItem('cricket_dark_loading_audio_enabled') !== 'false';
    bidTukTukEnabled = safeStorage.getItem('cricket_bid_tuktuk_enabled') !== 'false';
    ttsEnabled = safeStorage.getItem('cricket_tts_enabled') !== 'false';
    ttsVolume = parseFloat(safeStorage.getItem('cricket_tts_volume') || '1.0');
    ttsRate = parseFloat(safeStorage.getItem('cricket_tts_rate') || '1.1');
    ttsPitch = parseFloat(safeStorage.getItem('cricket_tts_pitch') || '1.0');
    ttsVoiceName = safeStorage.getItem('cricket_tts_voice') || '';
}

function getAudioContext(): AudioContext | null {
    try {
        if (!audioContext && typeof window !== 'undefined') {
            // @ts-ignore
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                audioContext = new AudioCtx();
            }
        }
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume().catch(() => {});
        }
        return audioContext;
    } catch {
        return null;
    }
}

export const playSFX = (type: SFXType) => {
    if (!sfxEnabled) return;

    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        switch (type) {
            case 'click': {
                // Short, snappy tap
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(450, now);
                osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);

                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
                break;
            }
            case 'bounce': {
                // Short organic wood bat knock
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.linearRampToValueAtTime(80, now + 0.07);

                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.07);
                break;
            }
            case 'error': {
                // Low descending tone for validation error
                [320, 240, 180].forEach((freq, index) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(freq, now + index * 0.08);

                    gain.gain.setValueAtTime(0.04, now + index * 0.08);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.12);

                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + index * 0.08);
                    osc.stop(now + index * 0.08 + 0.12);
                });
                break;
            }
            case 'success': {
                // Happy chord arpeggio
                [440, 554, 659, 880].forEach((freq, index) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + index * 0.06);

                    gain.gain.setValueAtTime(0.05, now + index * 0.06);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.06 + 0.25);

                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + index * 0.06);
                    osc.stop(now + index * 0.06 + 0.25);
                });
                break;
            }
            case 'four': {
                // Punchy 4-beat stadium brass/synth boundary music + brief crowd lift
                const riff = [
                    { freq: 392.0, t: 0.0, d: 0.14 },
                    { freq: 523.25, t: 0.1, d: 0.14 },
                    { freq: 659.25, t: 0.2, d: 0.16 },
                    { freq: 783.99, t: 0.32, d: 0.38 },
                ];
                riff.forEach(note => {
                    const osc = ctx.createOscillator();
                    const sub = ctx.createOscillator();
                    const filter = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    sub.type = 'triangle';
                    osc.frequency.setValueAtTime(note.freq, now + note.t);
                    sub.frequency.setValueAtTime(note.freq / 2, now + note.t);
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(2100, now + note.t);
                    filter.frequency.exponentialRampToValueAtTime(750, now + note.t + note.d);
                    gain.gain.setValueAtTime(0.001, now + note.t);
                    gain.gain.linearRampToValueAtTime(0.075, now + note.t + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);
                    osc.connect(filter);
                    sub.connect(filter);
                    filter.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + note.t);
                    sub.start(now + note.t);
                    osc.stop(now + note.t + note.d + 0.02);
                    sub.stop(now + note.t + note.d + 0.02);
                });
                const bufLen = Math.floor(ctx.sampleRate * 0.55);
                const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
                const data = buf.getChannelData(0);
                for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
                const noise = ctx.createBufferSource();
                noise.buffer = buf;
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(750, now);
                bp.frequency.exponentialRampToValueAtTime(1600, now + 0.25);
                const ng = ctx.createGain();
                ng.gain.setValueAtTime(0.001, now);
                ng.gain.linearRampToValueAtTime(0.06, now + 0.12);
                ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
                noise.connect(bp);
                bp.connect(ng);
                ng.connect(ctx.destination);
                noise.start(now);
                noise.stop(now + 0.56);
                break;
            }
            case 'six': {
                // Massive stadium anthem drop: sub-boom + soaring chord fanfare + crowd roar
                const boom = ctx.createOscillator();
                const boomGain = ctx.createGain();
                boom.type = 'sine';
                boom.frequency.setValueAtTime(140, now);
                boom.frequency.exponentialRampToValueAtTime(42, now + 0.42);
                boomGain.gain.setValueAtTime(0.18, now);
                boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
                boom.connect(boomGain);
                boomGain.connect(ctx.destination);
                boom.start(now);
                boom.stop(now + 0.45);

                const anthem = [
                    [523.25, 659.25, 783.99],
                    [587.33, 739.99, 880.0],
                    [659.25, 783.99, 1046.5],
                ];
                anthem.forEach((chord, cIdx) => {
                    const start = now + cIdx * 0.15;
                    const dur = cIdx === 2 ? 0.65 : 0.18;
                    chord.forEach(freq => {
                        const osc = ctx.createOscillator();
                        const filter = ctx.createBiquadFilter();
                        const gain = ctx.createGain();
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(freq, start);
                        osc.frequency.exponentialRampToValueAtTime(freq * (cIdx === 2 ? 1.01 : 1), start + dur);
                        filter.type = 'lowpass';
                        filter.frequency.setValueAtTime(2600, start);
                        filter.frequency.exponentialRampToValueAtTime(900, start + dur);
                        gain.gain.setValueAtTime(0.001, start);
                        gain.gain.linearRampToValueAtTime(0.055, start + 0.025);
                        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
                        osc.connect(filter);
                        filter.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(start);
                        osc.stop(start + dur + 0.02);
                    });
                });

                const roarLen = Math.floor(ctx.sampleRate * 0.95);
                const roarBuf = ctx.createBuffer(1, roarLen, ctx.sampleRate);
                const rData = roarBuf.getChannelData(0);
                for (let i = 0; i < roarLen; i++) rData[i] = Math.random() * 2 - 1;
                const roar = ctx.createBufferSource();
                roar.buffer = roarBuf;
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(500, now);
                bp.frequency.exponentialRampToValueAtTime(1900, now + 0.35);
                bp.frequency.exponentialRampToValueAtTime(520, now + 0.95);
                const rg = ctx.createGain();
                rg.gain.setValueAtTime(0.001, now);
                rg.gain.linearRampToValueAtTime(0.11, now + 0.16);
                rg.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
                roar.connect(bp);
                bp.connect(rg);
                rg.connect(ctx.destination);
                roar.start(now);
                roar.stop(now + 0.96);
                break;
            }
            case 'wicket': {
                // Sad dramatic falling pitch
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(250, now);
                osc.frequency.linearRampToValueAtTime(60, now + 0.5);

                const filter = ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(500, now);
                filter.frequency.linearRampToValueAtTime(100, now + 0.5);

                gain.gain.setValueAtTime(0.07, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

                osc.connect(filter);
                filter.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.5);
                break;
            }
            case 'cheer': {
                // Simulates white noise whoosh / crowd roar arpeggios
                const bufferSize = ctx.sampleRate * 0.8; // 0.8s roar
                const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = Math.random() * 2 - 1;
                }

                const noise = ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(400, now);
                filter.frequency.exponentialRampToValueAtTime(1500, now + 0.3);
                filter.frequency.exponentialRampToValueAtTime(300, now + 0.8);

                const gain = ctx.createGain();
                gain.gain.setValueAtTime(0.0, now);
                gain.gain.linearRampToValueAtTime(0.08, now + 0.1);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(ctx.destination);
                noise.start(now);
                noise.stop(now + 0.8);
                break;
            }
            case 'stroke': {
                // Leather on willow: crisp wood impact + pop
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(340, now);
                osc.frequency.exponentialRampToValueAtTime(90, now + 0.06);

                gain.gain.setValueAtTime(0.22, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

                const bufferSize = ctx.sampleRate * 0.02;
                const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                const noiseData = noiseBuffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) noiseData[i] = Math.random() * 2 - 1;

                const noise = ctx.createBufferSource();
                noise.buffer = noiseBuffer;
                const noiseGain = ctx.createGain();
                noiseGain.gain.setValueAtTime(0.15, now);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

                osc.connect(gain);
                gain.connect(ctx.destination);
                noise.connect(noiseGain);
                noiseGain.connect(ctx.destination);

                osc.start(now);
                osc.stop(now + 0.06);
                noise.start(now);
                noise.stop(now + 0.02);
                break;
            }
            case 'bowled': {
                // Stumps timber crash & rattling metal noise
                [130, 190, 260, 320, 480].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = idx % 2 === 0 ? 'square' : 'sawtooth';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.012);
                    osc.frequency.exponentialRampToValueAtTime(45, now + 0.35);

                    gain.gain.setValueAtTime(0.12, now + idx * 0.012);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.012);
                    osc.stop(now + 0.35);
                });

                const bufferSize = ctx.sampleRate * 0.35;
                const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                const data = noiseBuffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

                const noise = ctx.createBufferSource();
                noise.buffer = noiseBuffer;
                const filter = ctx.createBiquadFilter();
                filter.type = 'highpass';
                filter.frequency.setValueAtTime(900, now);

                const noiseGain = ctx.createGain();
                noiseGain.gain.setValueAtTime(0.18, now);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

                noise.connect(filter);
                filter.connect(noiseGain);
                noiseGain.connect(ctx.destination);
                noise.start(now);
                noise.stop(now + 0.35);
                break;
            }
            case 'catch': {
                // Leather glove thud & snap
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(240, now);
                osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);

                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

                const bufferSize = ctx.sampleRate * 0.025;
                const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                const data = noiseBuffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

                const noise = ctx.createBufferSource();
                noise.buffer = noiseBuffer;
                const noiseGain = ctx.createGain();
                noiseGain.gain.setValueAtTime(0.18, now);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

                osc.connect(gain);
                gain.connect(ctx.destination);
                noise.connect(noiseGain);
                noiseGain.connect(ctx.destination);

                osc.start(now);
                osc.stop(now + 0.08);
                noise.start(now);
                noise.stop(now + 0.025);
                break;
            }
            case 'fifty': {
                // Half-century celebratory fanfare
                const notes = [523.25, 659.25, 783.99, 659.25, 1046.50];
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.09);

                    const duration = idx === notes.length - 1 ? 0.5 : 0.12;
                    gain.gain.setValueAtTime(0.1, now + idx * 0.09);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + duration);

                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.09);
                    osc.stop(now + idx * 0.09 + duration);
                });
                break;
            }
            case 'hundred': {
                // Century grand triumphant fanfare
                const notes = [523.25, 659.25, 783.99, 1046.50, 880.00, 987.77, 1318.51];
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.11);

                    const duration = idx === notes.length - 1 ? 0.8 : 0.15;
                    gain.gain.setValueAtTime(0.12, now + idx * 0.11);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + duration);

                    const filter = ctx.createBiquadFilter();
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(2200, now);

                    osc.connect(filter);
                    filter.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.11);
                    osc.stop(now + idx * 0.11 + duration);
                });
                break;
            }
            case 'drs_beep': {
                // High-tech TV broadcast scanner telemetry pulse
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, now);
                osc.frequency.exponentialRampToValueAtTime(1760, now + 0.08);

                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
                break;
            }
            case 'drs_verdict': {
                // Low dramatic broadcast sub-bass thud + brass gong
                [110, 165, 220, 440].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now);
                    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, now + 0.6);

                    gain.gain.setValueAtTime(0.12, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.65);
                });
                break;
            }
            case 'firework': {
                // High whistle followed by resonant boom
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(1200, now + 0.2);

                gain.gain.setValueAtTime(0.06, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.22);

                // Boom burst
                const bufferSize = ctx.sampleRate * 0.4;
                const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                const data = noiseBuffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

                const noise = ctx.createBufferSource();
                noise.buffer = noiseBuffer;
                const filter = ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(260, now + 0.18);
                filter.frequency.exponentialRampToValueAtTime(50, now + 0.5);

                const noiseGain = ctx.createGain();
                noiseGain.gain.setValueAtTime(0.0, now);
                noiseGain.gain.setValueAtTime(0.2, now + 0.18);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

                noise.connect(filter);
                filter.connect(noiseGain);
                noiseGain.connect(ctx.destination);
                noise.start(now + 0.18);
                noise.stop(now + 0.55);
                break;
            }
            case 'celebration': {
                // Joyous celebratory horn fanfare + crowd applause
                const chords = [
                    [523.25, 659.25, 783.99],
                    [587.33, 739.99, 880.00],
                    [659.25, 830.61, 987.77],
                    [783.99, 987.77, 1174.66, 1567.98]
                ];
                chords.forEach((chord, cIdx) => {
                    chord.forEach((freq) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(freq, now + cIdx * 0.18);

                        const dur = cIdx === chords.length - 1 ? 0.9 : 0.16;
                        gain.gain.setValueAtTime(0.08, now + cIdx * 0.18);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + cIdx * 0.18 + dur);

                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now + cIdx * 0.18);
                        osc.stop(now + cIdx * 0.18 + dur);
                    });
                });
                break;
            }
            case 'appeal': {
                // Multi-voice formant player appeal shout ("HOWZZZAT!")
                [0, 0.045, 0.09].forEach((offset, idx) => {
                    const osc = ctx.createOscillator();
                    const f1 = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    const base = 185 + idx * 38;
                    osc.frequency.setValueAtTime(base, now + offset);
                    osc.frequency.exponentialRampToValueAtTime(base * 2.15, now + offset + 0.24);
                    osc.frequency.exponentialRampToValueAtTime(base * 0.85, now + offset + 0.58);
                    f1.type = 'bandpass';
                    f1.frequency.setValueAtTime(620 + idx * 180, now + offset);
                    f1.frequency.exponentialRampToValueAtTime(1180 + idx * 160, now + offset + 0.24);
                    f1.Q.setValueAtTime(2.8, now + offset);
                    gain.gain.setValueAtTime(0.001, now + offset);
                    gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.09);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.62);
                    osc.connect(f1);
                    f1.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + offset);
                    osc.stop(now + offset + 0.64);
                });
                break;
            }
            case 'umpire_out': {
                // Authoritative low-brass drop + sharp downward verdict + brief roar
                [220, 164.81, 110].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const filter = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.03);
                    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.72);
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(950, now);
                    filter.frequency.exponentialRampToValueAtTime(260, now + 0.72);
                    gain.gain.setValueAtTime(0.001, now + idx * 0.03);
                    gain.gain.linearRampToValueAtTime(0.1, now + idx * 0.03 + 0.04);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
                    osc.connect(filter);
                    filter.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.03);
                    osc.stop(now + 0.76);
                });
                const bufLen = Math.floor(ctx.sampleRate * 0.55);
                const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
                const d = buf.getChannelData(0);
                for (let i = 0; i < bufLen; i++) d[i] = Math.random() * 2 - 1;
                const noise = ctx.createBufferSource();
                noise.buffer = buf;
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(680, now + 0.12);
                bp.frequency.exponentialRampToValueAtTime(1450, now + 0.38);
                const ng = ctx.createGain();
                ng.gain.setValueAtTime(0.001, now + 0.12);
                ng.gain.linearRampToValueAtTime(0.08, now + 0.24);
                ng.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
                noise.connect(bp);
                bp.connect(ng);
                ng.connect(ctx.destination);
                noise.start(now + 0.12);
                noise.stop(now + 0.66);
                break;
            }
            case 'umpire_not_out': {
                // Clean upward neutral-relief twin-chime + gentle exhale
                [392.0, 523.25].forEach((freq, idx) => {
                    const t = now + idx * 0.13;
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, t);
                    gain.gain.setValueAtTime(0.001, t);
                    gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(t);
                    osc.stop(t + 0.44);
                });
                break;
            }
            case 'bid_tuktuk': {
                // Double woodblock "tuk-tuk" auction pulse preview
                [0, 0.14].forEach((offset, idx) => {
                    const t = now + offset;
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(idx === 0 ? 640 : 510, t);
                    osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 290 : 210, t + 0.055);
                    gain.gain.setValueAtTime(0.16, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(t);
                    osc.stop(t + 0.07);
                });
                break;
            }
            case 'gavel': {
                // Crisp wooden auction gavel strike
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(220, now);
                osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);
                const filter = ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(880, now);
                gain.gain.setValueAtTime(0.18, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                osc.connect(filter);
                filter.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.2);

                const bufLen = Math.floor(ctx.sampleRate * 0.045);
                const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
                const d = buf.getChannelData(0);
                for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.3));
                const crack = ctx.createBufferSource();
                crack.buffer = buf;
                const cg = ctx.createGain();
                cg.gain.setValueAtTime(0.22, now);
                crack.connect(cg);
                cg.connect(ctx.destination);
                crack.start(now);
                break;
            }
        }
    } catch (e) {
        console.warn('Audio contextual playback skipped/failed:', e);
    }
};

// Procedural background chord generator representing background music
let musicTimer: any = null;
let currentChord = 0;
const chords = [
    [130.81, 164.81, 196.00], // C major reference low
    [146.83, 174.61, 220.00], // D minor
    [164.81, 196.00, 246.94], // E minor
    [174.61, 220.00, 261.63], // F major
];

export const startMusicLoop = () => {
    if (!musicEnabled) return;
    if (musicTimer) clearInterval(musicTimer);

    const playChordStep = () => {
        try {
            const ctx = getAudioContext();
            const now = ctx.currentTime;
            const currentFreqs = chords[currentChord];

            currentFreqs.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = 'triangle';
                // Very clean cozy pad sound
                osc.frequency.setValueAtTime(freq * 2, now);
                
                gain.gain.setValueAtTime(0, now);
                // Slow ambient fade-in
                gain.gain.linearRampToValueAtTime(0.015, now + 0.4); 
                // Warm sustain and slow decay
                gain.gain.setValueAtTime(0.015, now + 1.2);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 2.0);
            });

            currentChord = (currentChord + 1) % chords.length;
        } catch (e) {
            console.warn('Procedural Ambient music playback failed:', e);
        }
    };

    // Play right away and schedule every 2 seconds
    playChordStep();
    musicTimer = setInterval(playChordStep, 2000);
};

export const stopMusicLoop = () => {
    if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
    }
};

export const setSFXEnabled = (enabled: boolean) => {
    sfxEnabled = enabled;
    safeStorage.setItem('cricket_sfx_enabled', enabled ? 'true' : 'false');
    if (enabled) {
        playSFX('click');
    }
};

export const isSFXEnabled = () => sfxEnabled;

export const setMusicEnabled = (enabled: boolean) => {
    musicEnabled = enabled;
    safeStorage.setItem('cricket_music_enabled', enabled ? 'true' : 'false');
    if (enabled) {
        startMusicLoop();
    } else {
        stopMusicLoop();
    }
};

export const isMusicEnabled = () => musicEnabled;

// --- Dark-Series Loading Ambient Drone (Auto-attempts on load, unlocks cleanly on first gesture) ---
let darkAmbientNodes: {
    master: GainNode;
    oscs: OscillatorNode[];
    lfoTimer: any;
} | null = null;
let darkAmbientWanted = false;
let darkGestureAttached = false;

const detachDarkGestureUnlock = () => {
    if (!darkGestureAttached || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', handleDarkGestureUnlock);
    window.removeEventListener('keydown', handleDarkGestureUnlock);
    window.removeEventListener('touchstart', handleDarkGestureUnlock);
    darkGestureAttached = false;
};

const handleDarkGestureUnlock = () => {
    if (!darkAmbientWanted || !darkLoadingAudioEnabled) {
        detachDarkGestureUnlock();
        return;
    }
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
            if (darkAmbientWanted && !darkAmbientNodes) {
                startDarkLoadingAmbient();
            }
            detachDarkGestureUnlock();
        }).catch(() => {});
    } else if (darkAmbientWanted && !darkAmbientNodes) {
        startDarkLoadingAmbient();
        detachDarkGestureUnlock();
    } else {
        detachDarkGestureUnlock();
    }
};

const attachDarkGestureUnlock = () => {
    if (darkGestureAttached || typeof window === 'undefined') return;
    darkGestureAttached = true;
    window.addEventListener('pointerdown', handleDarkGestureUnlock, { passive: true });
    window.addEventListener('keydown', handleDarkGestureUnlock, { passive: true });
    window.addEventListener('touchstart', handleDarkGestureUnlock, { passive: true });
};

export const startDarkLoadingAmbient = () => {
    darkAmbientWanted = true;
    if (!darkLoadingAudioEnabled || typeof window === 'undefined') return;
    if (darkAmbientNodes) return;

    try {
        const ctx = getAudioContext();
        if (!ctx) return;

        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
            attachDarkGestureUnlock();
        }

        const now = ctx.currentTime;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.14, now + 0.9);
        master.connect(ctx.destination);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(280, now);
        filter.Q.setValueAtTime(2.1, now);
        filter.connect(master);

        // Deep brooding minor fifths + detuned sci-fi bowed drone
        const freqs: Array<{ f: number; type: OscillatorType; g: number }> = [
            { f: 55.0, type: 'sine', g: 0.55 },     // A1 sub root
            { f: 82.41, type: 'triangle', g: 0.25 }, // E2 fifth
            { f: 110.4, type: 'sawtooth', g: 0.1 },  // detuned A2
            { f: 130.81, type: 'sawtooth', g: 0.08 }, // C3 minor third
        ];

        const oscs: OscillatorNode[] = [];
        freqs.forEach(spec => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = spec.type;
            osc.frequency.setValueAtTime(spec.f, now);
            g.gain.setValueAtTime(spec.g, now);
            osc.connect(g);
            g.connect(filter);
            osc.start(now);
            oscs.push(osc);
        });

        // Subtle breathing filter sweep + distant eerie metallic pulse
        let step = 0;
        const lfoTimer = setInterval(() => {
            if (!darkAmbientNodes || ctx.state !== 'running') return;
            const t = ctx.currentTime;
            const cutoff = step % 2 === 0 ? 440 : 210;
            filter.frequency.cancelScheduledValues(t);
            filter.frequency.linearRampToValueAtTime(cutoff, t + 1.5);

            // Distant ticking clock pulse (subtle Dark-series vibe)
            const tick = ctx.createOscillator();
            const tg = ctx.createGain();
            tick.type = 'sine';
            tick.frequency.setValueAtTime(step % 2 === 0 ? 1180 : 880, t);
            tick.frequency.exponentialRampToValueAtTime(240, t + 0.07);
            tg.gain.setValueAtTime(0.025, t);
            tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
            tick.connect(tg);
            tg.connect(master);
            tick.start(t);
            tick.stop(t + 0.1);
            step++;
        }, 1600);

        darkAmbientNodes = { master, oscs, lfoTimer };
    } catch {
        attachDarkGestureUnlock();
    }
};

export const stopDarkLoadingAmbient = (fadeMs = 450) => {
    darkAmbientWanted = false;
    detachDarkGestureUnlock();
    if (!darkAmbientNodes) return;

    const nodes = darkAmbientNodes;
    darkAmbientNodes = null;
    if (nodes.lfoTimer) clearInterval(nodes.lfoTimer);

    try {
        const ctx = getAudioContext();
        const now = ctx ? ctx.currentTime : 0;
        const fadeSec = Math.max(0.05, fadeMs / 1000);
        if (ctx) {
            nodes.master.gain.cancelScheduledValues(now);
            nodes.master.gain.setValueAtTime(Math.max(0.0001, nodes.master.gain.value), now);
            nodes.master.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        }
        setTimeout(() => {
            nodes.oscs.forEach(o => {
                try {
                    o.stop();
                    o.disconnect();
                } catch {}
            });
            try {
                nodes.master.disconnect();
            } catch {}
        }, fadeMs + 60);
    } catch {}
};

export const isDarkLoadingAudioEnabled = () => darkLoadingAudioEnabled;
export const setDarkLoadingAudioEnabled = (enabled: boolean) => {
    darkLoadingAudioEnabled = enabled;
    safeStorage.setItem('cricket_dark_loading_audio_enabled', enabled ? 'true' : 'false');
    if (!enabled) {
        stopDarkLoadingAmbient(220);
    }
};

// --- Auction & Direct Signing Bid "Tuk Tuk" Escalating Rhythm Loop ---
let bidTukTukTimer: any = null;
let bidTukTukIntensity: 1 | 2 | 3 = 1;
let bidTukTukStep = 0;

const scheduleBidTukTuk = () => {
    if (!bidTukTukTimer && !bidTukTukEnabled) return;
    if (bidTukTukTimer) clearInterval(bidTukTukTimer);

    const intervalMs = bidTukTukIntensity === 3 ? 340 : bidTukTukIntensity === 2 ? 460 : 620;
    const playStep = () => {
        if (!bidTukTukEnabled) return;
        try {
            const ctx = getAudioContext();
            if (!ctx || ctx.state !== 'running') return;
            const now = ctx.currentTime;
            const accent = bidTukTukStep % 4 === 0;
            const subHit = bidTukTukStep % 2 === 0;

            // Crisp woodblock "tuk"
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            const highFreq = bidTukTukIntensity === 3 ? 760 : bidTukTukIntensity === 2 ? 670 : 590;
            const lowFreq = bidTukTukIntensity === 3 ? 540 : bidTukTukIntensity === 2 ? 480 : 420;
            osc.frequency.setValueAtTime(accent ? highFreq : lowFreq, now);
            osc.frequency.exponentialRampToValueAtTime(190, now + 0.05);
            g.gain.setValueAtTime(accent ? 0.11 : 0.075, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.065);

            // Second softer bounce "tuk" for signature tuk-tuk cadence
            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'triangle';
            const delay = intervalMs / 1000 * 0.48;
            osc2.frequency.setValueAtTime(lowFreq * 0.92, now + delay);
            osc2.frequency.exponentialRampToValueAtTime(160, now + delay + 0.045);
            g2.gain.setValueAtTime(0.055, now + delay);
            g2.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.052);
            osc2.connect(g2);
            g2.connect(ctx.destination);
            osc2.start(now + delay);
            osc2.stop(now + delay + 0.058);

            // Subtle tension bass pulse on alternate beats
            if (subHit) {
                const bass = ctx.createOscillator();
                const bg = ctx.createGain();
                bass.type = 'sine';
                bass.frequency.setValueAtTime(bidTukTukIntensity === 3 ? 98 : 82.4, now);
                bass.frequency.exponentialRampToValueAtTime(48, now + 0.18);
                bg.gain.setValueAtTime(bidTukTukIntensity === 3 ? 0.095 : 0.065, now);
                bg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                bass.connect(bg);
                bg.connect(ctx.destination);
                bass.start(now);
                bass.stop(now + 0.21);
            }
            bidTukTukStep++;
        } catch {}
    };

    playStep();
    bidTukTukTimer = setInterval(playStep, intervalMs);
};

export const startBidTukTuk = (intensity: 1 | 2 | 3 = 1) => {
    bidTukTukIntensity = intensity;
    if (!bidTukTukEnabled || typeof window === 'undefined') return;
    if (bidTukTukTimer) return;
    bidTukTukStep = 0;
    scheduleBidTukTuk();
};

export const setBidTukTukIntensity = (intensity: 1 | 2 | 3) => {
    if (bidTukTukIntensity === intensity) return;
    bidTukTukIntensity = intensity;
    if (bidTukTukTimer) {
        scheduleBidTukTuk();
    }
};

export const stopBidTukTuk = () => {
    if (bidTukTukTimer) {
        clearInterval(bidTukTukTimer);
        bidTukTukTimer = null;
    }
};

export const isBidTukTukEnabled = () => bidTukTukEnabled;
export const setBidTukTukEnabled = (enabled: boolean) => {
    bidTukTukEnabled = enabled;
    safeStorage.setItem('cricket_bid_tuktuk_enabled', enabled ? 'true' : 'false');
    if (!enabled) {
        stopBidTukTuk();
    }
};

// --- TTS Commentary Reader Engine ---
export const isTTSEnabled = () => ttsEnabled;
export const setTTSEnabled = (enabled: boolean) => {
    ttsEnabled = enabled;
    safeStorage.setItem('cricket_tts_enabled', enabled ? 'true' : 'false');
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
};

export const getTTSVolume = () => ttsVolume;
export const setTTSVolume = (vol: number) => {
    ttsVolume = vol;
    safeStorage.setItem('cricket_tts_volume', vol.toString());
};

export const getTTSRate = () => ttsRate;
export const setTTSRate = (rate: number) => {
    ttsRate = rate;
    safeStorage.setItem('cricket_tts_rate', rate.toString());
};

export const getTTSPitch = () => ttsPitch;
export const setTTSPitch = (pitch: number) => {
    ttsPitch = pitch;
    safeStorage.setItem('cricket_tts_pitch', pitch.toString());
};

export const getTTSVoice = () => ttsVoiceName;
export const setTTSVoice = (vName: string) => {
    ttsVoiceName = vName;
    safeStorage.setItem('cricket_tts_voice', vName);
};

export const getAvailableVoices = (): SpeechSynthesisVoice[] => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices();
};

export const speakCommentary = (text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
        window.speechSynthesis.cancel(); // Keep commentary real-time & clear previous
        if (!text || text.trim() === '') return;

        // Clean out emojis or symbols for smooth reading
        const cleanText = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim();
        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.volume = ttsVolume;
        utterance.rate = ttsRate;
        utterance.pitch = ttsPitch;

        const voices = window.speechSynthesis.getVoices();
        if (ttsVoiceName) {
            const found = voices.find(v => v.name === ttsVoiceName);
            if (found) utterance.voice = found;
        } else if (voices.length > 0) {
            const enVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('English')));
            if (enVoice) utterance.voice = enVoice;
        }

        window.speechSynthesis.speak(utterance);
    } catch (e) {
        console.warn('Speech synthesis error:', e);
    }
};

export const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
};
