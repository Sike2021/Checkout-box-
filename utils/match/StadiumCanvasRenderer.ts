import { TeamKit } from '../../types';
import { SIKE_SPONSOR_NETWORK } from '../../data';
import {
  BattingHand2D,
  BattingStanceId,
  BounceCharacteristic,
  BowlingArm2D,
  BowlingCategory2D,
  BowlingDeliveryDef,
  BowlingSide,
  CameraAngleId,
  CanvasBallOutcome,
  FieldPresetId2D,
  LightPhase,
  PitchTelemetry,
  PitchType2D,
  ShotSwingArcType,
  StadiumKitColors,
  UmpireSignalType,
  WeatherCondition2D,
} from './broadcastEngine';
import {
  BOWLING_DELIVERIES,
  WEATHER_PROFILES_2D,
  computeLivePitchTelemetry,
  getBattingStanceProfile,
  getBowlingStyleShortCode,
  getSafePitchProfile,
} from './broadcastEngine';

export const BROADCAST_ASSETS_MANIFEST: Record<string, string> = {
  stadium_oval_bg: '/sprites/stadium_oval_bg_b12cb43b.png',
  cricket_wickets: '/sprites/cricket_wickets_8fa16b34.png',
  pitch_crest_badge: '/sprites/pitch_crest_badge_03afc452.png',
  batter_home_idle: '/sprites/batter_home_idle_15f917ac.png',
  batter_home_attack: '/sprites/batter_home_attack_d4324210.png',
  batter_home_run: '/sprites/batter_home_run_f8b2e4be.png',
  batter_rival_attack: '/sprites/batter_rival_attack_f39e9694.png',
  batter_rival_run: '/sprites/batter_rival_run_9ac6427c.png',
  bowler_home_idle: '/sprites/bowler_home_idle_0b98b1dc.png',
  bowler_home_run: '/sprites/bowler_home_run_004ee81c.png',
  bowler_home_jump: '/sprites/bowler_home_jump_fa5fba9e.png',
  bowler_rival_idle: '/sprites/bowler_rival_idle_c9d3f6db.png',
  bowler_rival_run: '/sprites/bowler_rival_run_414691b4.png',
  fielder_home_jump: '/sprites/fielder_home_jump_4c2f1cf1.png',
  fielder_rival_idle: '/sprites/fielder_rival_idle_83488f2f.png',
  fielder_rival_run: '/sprites/fielder_rival_run_e66875bd.png',
  umpire_sprite_idle: '/sprites/umpire_sprite_idle_a72f4d22.png',
  umpire_sprite_attack: '/sprites/umpire_sprite_attack_fca0d328.png',
};

const RENDER_CONFIG = {
  assetCharacterFrameSize: 512,
  assetCharacterFrameCount: 16,
  deliveryAnimSpeed: 1.15,
  enableCameraShake: true,
  assetWicketsHeight: 48,
  assetWicketsAspectRatio: 1.0,
  assetCharacterDrawSize: 104,
  assetFielderDrawSize: 84,
  assetUmpireDrawSize: 90,
  assetCricketBallWidth: 11,
};

const RENDER_THEME = {
  bgDeep: '#061a14',
  fontDisplay: "'Chakra Petch', system-ui, sans-serif",
  fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
};

export const STADIUM_GEOMETRY = {
  centerX: 688,
  centerY: 384,
  pitchLeftX: 540,
  pitchRightX: 836,
  pitchTopY: 354,
  pitchBottomY: 414,
  leftWicketX: 564,
  rightWicketX: 812,
  bowlerMarkX: 468,
  bowlerReleaseX: 556,
  batterCreaseX: 794,
  nonStrikerCreaseX: 580,
  keeperX: 846,
  mainUmpireX: 532,
  mainUmpireY: 372,
  squareLegUmpireX: 774,
  squareLegUmpireY: 520,
  innerCircleRadius: 178,
  boundaryRx: 468,
  boundaryRy: 330,
};

interface FieldPresetWorldDef {
  positions: Array<{ x: number; y: number; label: string }>;
  wedgeAngles: Array<{ start: number; end: number; radius: number }>;
}

const gCx = STADIUM_GEOMETRY.centerX;
const gCy = STADIUM_GEOMETRY.centerY;

// Each preset places 9 outfielders (+1 Wicketkeeper +1 Bowler = Full 11 on field)
const FIELD_FORMATION_WORLD: Record<FieldPresetId2D, FieldPresetWorldDef> = {
  ATTACKING: {
    positions: [
      { x: gCx + 195, y: gCy - 64, label: '1st Slip' },
      { x: gCx + 210, y: gCy - 94, label: '2nd Slip' },
      { x: gCx + 150, y: gCy - 118, label: 'Gully' },
      { x: gCx + 145, y: gCy + 88, label: 'Short Leg' },
      { x: gCx + 38, y: gCy - 142, label: 'Cover' },
      { x: gCx + 24, y: gCy + 140, label: 'Mid-Wicket' },
      { x: gCx - 148, y: gCy - 108, label: 'Mid-Off' },
      { x: gCx - 152, y: gCy + 106, label: 'Mid-On' },
      { x: gCx + 245, y: gCy - 165, label: 'Third Man' },
    ],
    wedgeAngles: [
      { start: -0.5, end: 0.5, radius: 225 },
      { start: -2.1, end: -0.9, radius: 195 },
      { start: 0.9, end: 2.1, radius: 195 },
    ],
  },
  BALANCED: {
    positions: [
      { x: gCx + 245, y: gCy - 155, label: 'Third Man' },
      { x: gCx + 235, y: gCy + 170, label: 'Fine Leg' },
      { x: gCx + 45, y: gCy - 158, label: 'Point' },
      { x: gCx - 40, y: gCy - 185, label: 'Extra Cover' },
      { x: gCx + 25, y: gCy + 185, label: 'Square Leg' },
      { x: gCx - 175, y: gCy - 115, label: 'Mid-Off' },
      { x: gCx - 175, y: gCy + 115, label: 'Mid-On' },
      { x: gCx - 280, y: gCy - 195, label: 'Deep Cover' },
      { x: gCx - 275, y: gCy + 205, label: 'Deep Mid' },
    ],
    wedgeAngles: [
      { start: -1.35, end: -0.45, radius: 275 },
      { start: 0.45, end: 1.35, radius: 275 },
      { start: 2.25, end: 3.1, radius: 295 },
      { start: -3.1, end: -2.25, radius: 295 },
    ],
  },
  BOUNDARY: {
    positions: [
      { x: gCx + 335, y: gCy - 195, label: 'Deep Third' },
      { x: gCx + 335, y: gCy + 195, label: 'Deep Fine' },
      { x: gCx + 95, y: gCy - 275, label: 'Deep Point' },
      { x: gCx - 55, y: gCy - 295, label: 'Deep Cover' },
      { x: gCx + 80, y: gCy + 275, label: 'Deep Square' },
      { x: gCx - 70, y: gCy + 292, label: 'Deep Mid' },
      { x: gCx - 320, y: gCy - 210, label: 'Long-Off' },
      { x: gCx - 320, y: gCy + 210, label: 'Long-On' },
      { x: gCx - 150, y: gCy - 120, label: 'Ring Mid-Off' },
    ],
    wedgeAngles: [
      { start: -2.8, end: -0.35, radius: 345 },
      { start: 0.35, end: 2.8, radius: 345 },
    ],
  },
};

export interface SpriteActionConfig {
  imageUrl: string;
  totalFrames: number;
  frameWidth: number;
  frameHeight: number;
  fps: number;
  loop?: boolean;
  fixedFrame?: number;
  sourcePalette?: 'home_teal' | 'rival_crimson' | 'neutral';
}

export interface SpriteAnimationState {
  currentAction: string;
  currentFrame: number;
  timer: number;
}

export type SpriteImageSource = HTMLImageElement | HTMLCanvasElement;

export class SpriteRenderer {
  private configs: Record<string, SpriteActionConfig>;

  constructor(configs: Record<string, SpriteActionConfig>) {
    this.configs = configs;
  }

  getActionImageKey(action: string): string | null {
    return this.configs[action]?.imageUrl ?? null;
  }

  getActionSourcePalette(action: string): 'home_teal' | 'rival_crimson' | 'neutral' {
    return this.configs[action]?.sourcePalette ?? 'home_teal';
  }

  getNextState(
    currentState: SpriteAnimationState,
    deltaTime: number,
  ): SpriteAnimationState {
    const config = this.configs[currentState.currentAction];
    if (!config) return currentState;

    if (typeof config.fixedFrame === 'number') {
      return {
        ...currentState,
        currentFrame: Math.max(0, Math.min(config.totalFrames - 1, config.fixedFrame)),
        timer: 0,
      };
    }

    const nextState = { ...currentState };
    nextState.timer += deltaTime;
    const frameDuration = 1 / config.fps;

    if (nextState.timer >= frameDuration) {
      const framesToAdvance = Math.floor(nextState.timer / frameDuration);
      nextState.timer %= frameDuration;
      const rawNext = nextState.currentFrame + framesToAdvance;

      if (config.loop === false && rawNext >= config.totalFrames) {
        nextState.currentFrame = config.totalFrames - 1;
      } else {
        nextState.currentFrame = rawNext % config.totalFrames;
      }
    }
    return nextState;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    state: SpriteAnimationState,
    x: number,
    y: number,
    width: number,
    height: number,
    loadedImages: Record<string, SpriteImageSource | null | undefined>,
    overrideImage?: SpriteImageSource | null,
    pack?: StadiumSpritePack,
  ) {
    const config = this.configs[state.currentAction];
    if (!config) return;

    const rawImg = overrideImage ?? loadedImages[config.imageUrl];
    const img =
      rawImg instanceof HTMLImageElement && pack
        ? getPackedBaseGrid(rawImg, config.imageUrl, pack) ?? rawImg
        : rawImg;

    const imgW =
      img instanceof HTMLCanvasElement
        ? img.width
        : img && img.complete
          ? img.naturalWidth
          : 0;
    const imgH =
      img instanceof HTMLCanvasElement
        ? img.height
        : img && img.complete
          ? img.naturalHeight
          : 0;

    if (!img || imgW === 0 || imgH === 0) {
      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.arc(x + width / 2, y + height / 2, Math.max(4, width * 0.35), 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const isGrid4x4 = Math.abs(imgW - imgH) < imgW * 0.25;
    const framesPerRow = isGrid4x4 ? 4 : Math.max(1, Math.min(config.totalFrames, 16));
    const totalRows = Math.max(1, Math.ceil(config.totalFrames / framesPerRow));
    const actualFrameW = imgW / framesPerRow;
    const actualFrameH = imgH / totalRows;

    const rawFrame =
      typeof config.fixedFrame === 'number' ? config.fixedFrame : state.currentFrame;
    const safeFrame = Math.max(0, Math.min(config.totalFrames - 1, Math.floor(rawFrame)));
    const sourceX = (safeFrame % framesPerRow) * actualFrameW;
    const sourceY = Math.floor(safeFrame / framesPerRow) * actualFrameH;

    ctx.drawImage(img, sourceX, sourceY, actualFrameW, actualFrameH, x, y, width, height);
  }
}

export interface StadiumSpritePack {
  batterHome: SpriteRenderer;
  batterRival: SpriteRenderer;
  bowlerHome: SpriteRenderer;
  bowlerRival: SpriteRenderer;
  fielderHome: SpriteRenderer;
  fielderRival: SpriteRenderer;
  umpire: SpriteRenderer;
  processedSheets: Map<string, HTMLCanvasElement>;
  baseGrids: Map<string, HTMLCanvasElement>;
}

const MAX_RECOLOR_CACHE_ENTRIES = 32;

function hexToRgbTuple(color: string): [number, number, number] {
  const clean = (color || '').trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const rgbMatch = color.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
  if (rgbMatch) {
    return [
      Math.min(255, Number(rgbMatch[1])),
      Math.min(255, Number(rgbMatch[2])),
      Math.min(255, Number(rgbMatch[3])),
    ];
  }
  return [13, 148, 136];
}

function getRelativeLum(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function darkenHex(hex: string, factor: number): string {
  const [r0, g0, b0] = hexToRgbTuple(hex);
  const r = Math.max(0, Math.min(255, Math.round(r0 * (1 - factor))));
  const g = Math.max(0, Math.min(255, Math.round(g0 * (1 - factor))));
  const b = Math.max(0, Math.min(255, Math.round(b0 * (1 - factor))));
  return `rgb(${r}, ${g}, ${b})`;
}

export function makeTeamKitColors(
  primary: string,
  accent: string = '#f5c542',
  shortCode: string = 'TM',
  secondary?: string,
  trousers?: string,
  helmet?: string,
  pads?: string,
  extras?: {
    sponsorText?: string;
    clubInitials?: string;
    bannerText?: string;
    bannerBgColor?: string;
    bannerTextColor?: string;
  },
): StadiumKitColors {
  const pri = primary || '#0d9488';
  const sec = secondary || darkenHex(pri, 0.42);
  const derivedTrousers =
    trousers ||
    (sec.toLowerCase() !== pri.toLowerCase()
      ? sec
      : getRelativeLum(pri) > 0.72
        ? '#1e293b'
        : darkenHex(pri, 0.42));
  const code = (extras?.clubInitials || shortCode || 'TM').slice(0, 4).toUpperCase();
  return {
    primary: pri,
    secondary: sec,
    accent: accent || '#f5c542',
    trousers: derivedTrousers,
    helmet: helmet || darkenHex(pri, 0.18),
    pads: pads || '#f8fafc',
    shortCode: code.slice(0, 3),
    sponsorText: extras?.sponsorText || '',
    clubInitials: code,
    bannerText: extras?.bannerText || `${code} · PRO CRICKET`,
    bannerBgColor: extras?.bannerBgColor || sec,
    bannerTextColor: extras?.bannerTextColor || accent || '#f5c542',
  };
}

export function teamKitToStadiumKit(kit: TeamKit, shortCode: string): StadiumKitColors {
  return makeTeamKitColors(
    kit.primaryColor,
    kit.accentColor || '#f5c542',
    kit.clubInitials || shortCode,
    kit.secondaryColor,
    kit.trousersColor,
    kit.helmetColor,
    kit.padsColor,
    {
      sponsorText: kit.sponsorText || '',
      clubInitials: kit.clubInitials || shortCode,
      bannerText: kit.bannerText,
      bannerBgColor: kit.bannerBgColor,
      bannerTextColor: kit.bannerTextColor,
    },
  );
}

function getProcessedChromaKeyImage(
  img: HTMLImageElement | undefined,
  key: string,
  pack: StadiumSpritePack,
): HTMLCanvasElement | null {
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  const existing = pack.processedSheets.get(key);
  if (existing) return existing;

  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const magentaScore = r + b - 2 * g;
      if (r > 165 && b > 165 && g < 120 && magentaScore > 150) {
        data[i + 3] = 0;
      } else if (r > 125 && b > 125 && g < Math.min(r, b) - 25 && magentaScore > 80) {
        data[i + 3] = Math.round(data[i + 3] * 0.35);
      }
    }
    ctx.putImageData(imgData, 0, 0);
    pack.processedSheets.set(key, c);
    return c;
  } catch {
    return null;
  }
}

/**
 * Repacks 16-frame 8192x512 (or 4x4) spritesheets into GPU-safe 1024x1024
 * (4x4 grid, 256x256 per frame) canvases so mobile Android/iOS WebViews
 * (often capped at 4096px texture size) never drop players or umpires.
 */
function getPackedBaseGrid(
  img: HTMLImageElement,
  baseKey: string,
  pack: StadiumSpritePack,
): HTMLCanvasElement | null {
  const existing = pack.baseGrids.get(baseKey);
  if (existing) return existing;
  if (!img || !img.complete || img.naturalWidth === 0) return null;

  try {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const isInput4x4 = Math.abs(w - h) < w * 0.25;

    for (let idx = 0; idx < 16; idx++) {
      const sx = isInput4x4 ? (idx % 4) * (w / 4) : idx * (w / 16);
      const sy = isInput4x4 ? Math.floor(idx / 4) * (h / 4) : 0;
      const sw = isInput4x4 ? w / 4 : w / 16;
      const sh = isInput4x4 ? h / 4 : h;
      const dx = (idx % 4) * 256;
      const dy = Math.floor(idx / 4) * 256;
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, 256, 256);
    }

    pack.baseGrids.set(baseKey, c);
    return c;
  } catch {
    return null;
  }
}

function rgbToHueSatLum(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

function applyShadedTargetRgb(
  tr: number,
  tg: number,
  tb: number,
  srcLum: number,
): [number, number, number] {
  const shadeMult = Math.max(0.5, Math.min(1.32, 0.52 + (srcLum / 0.48) * 0.65));
  const darkLift = Math.max(0, srcLum - 0.36) * 44;
  return [
    Math.min(255, Math.max(0, Math.round(tr * shadeMult + darkLift))),
    Math.min(255, Math.max(0, Math.round(tg * shadeMult + darkLift))),
    Math.min(255, Math.max(0, Math.round(tb * shadeMult + darkLift))),
  ];
}

function getRecoloredSheetForKit(
  sheetKey: string | null,
  sourcePalette: 'home_teal' | 'rival_crimson' | 'neutral',
  assets: Record<string, HTMLImageElement | null | undefined>,
  kit: StadiumKitColors,
  recolorGoldTrim: boolean,
  pack: StadiumSpritePack,
): SpriteImageSource | null {
  if (!sheetKey) return null;
  const baseImg = assets[sheetKey];
  if (!baseImg || !baseImg.complete || baseImg.naturalWidth === 0) {
    return baseImg ?? null;
  }
  const baseGrid = getPackedBaseGrid(baseImg, sheetKey, pack);
  if (!baseGrid) return baseImg;
  if (sourcePalette === 'neutral' || typeof document === 'undefined') return baseGrid;

  const isDefaultTeal =
    sourcePalette === 'home_teal' &&
    kit.primary.toLowerCase() === '#0d9488' &&
    (!kit.trousers || kit.trousers.toLowerCase() === '#064e3b') &&
    (!recolorGoldTrim || kit.accent.toLowerCase() === '#f59e0b');
  if (isDefaultTeal) return baseGrid;

  const cacheKey = `${sheetKey}::${sourcePalette}::${kit.primary}::${kit.trousers}::${recolorGoldTrim ? kit.accent : 'nogold'}`;
  const cached = pack.processedSheets.get(cacheKey);
  if (cached) return cached;

  try {
    const w = baseGrid.width; // 1024
    const h = baseGrid.height; // 1024
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const cctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!cctx) return baseGrid;

    cctx.drawImage(baseGrid, 0, 0);
    const imgData = cctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const [pr, pg, pb] = hexToRgbTuple(kit.primary);
    const [tr, tg, tb] = hexToRgbTuple(kit.trousers);
    const [ar, ag, ab] = hexToRgbTuple(kit.accent);

    const frameHeight = 256;
    const legThreshold = 143; // 56% of 256px frame height across all 4 grid rows

    for (let y = 0; y < h; y++) {
      const isLowerBody = y % frameHeight >= legThreshold;
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x++) {
        const i = rowOff + x * 4;
        const a = data[i + 3];
        if (a < 24) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        if (sourcePalette === 'home_teal') {
          if (g >= r + 10 && b >= r + 8) {
            const { h: hue, s, l } = rgbToHueSatLum(r, g, b);
            if (hue >= 138 && hue <= 218 && s >= 0.12) {
              const [nr, ng, nb] = isLowerBody
                ? applyShadedTargetRgb(tr, tg, tb, l)
                : applyShadedTargetRgb(pr, pg, pb, l);
              data[i] = nr;
              data[i + 1] = ng;
              data[i + 2] = nb;
              continue;
            }
          }
          if (recolorGoldTrim && r > b + 60 && g > r * 0.7) {
            const { h: hue, s, l } = rgbToHueSatLum(r, g, b);
            if (hue >= 32 && hue <= 62 && s >= 0.32) {
              const [nr, ng, nb] = applyShadedTargetRgb(ar, ag, ab, l);
              data[i] = nr;
              data[i + 1] = ng;
              data[i + 2] = nb;
            }
          }
        } else {
          // rival_crimson (fielder_rival_idle / fielder_rival_run)
          const isCrimson = r > g + 26 && r > b + 24 && r > 80;
          const isDarkTrousers =
            isLowerBody &&
            r < 85 &&
            g < 88 &&
            b < 98 &&
            Math.abs(r - g) < 20 &&
            Math.abs(g - b) < 20 &&
            r > 18;
          if (isCrimson) {
            const { l } = rgbToHueSatLum(r, g, b);
            const [nr, ng, nb] = isLowerBody
              ? applyShadedTargetRgb(tr, tg, tb, l)
              : applyShadedTargetRgb(pr, pg, pb, l);
            data[i] = nr;
            data[i + 1] = ng;
            data[i + 2] = nb;
          } else if (isDarkTrousers) {
            const lum = r / 68;
            data[i] = Math.min(255, Math.round(tr * lum * 0.85));
            data[i + 1] = Math.min(255, Math.round(tg * lum * 0.85));
            data[i + 2] = Math.min(255, Math.round(tb * lum * 0.85));
          } else if (recolorGoldTrim && r > b + 60 && g > r * 0.7) {
            const { h: hue, s, l } = rgbToHueSatLum(r, g, b);
            if (hue >= 32 && hue <= 62 && s >= 0.32) {
              const [nr, ng, nb] = applyShadedTargetRgb(ar, ag, ab, l);
              data[i] = nr;
              data[i + 1] = ng;
              data[i + 2] = nb;
            }
          }
        }
      }
    }

    cctx.putImageData(imgData, 0, 0);
    if (pack.processedSheets.size >= MAX_RECOLOR_CACHE_ENTRIES) {
      const firstKey = pack.processedSheets.keys().next().value;
      if (firstKey && !firstKey.includes('wickets')) pack.processedSheets.delete(firstKey);
    }
    pack.processedSheets.set(cacheKey, canvas);
    return canvas;
  } catch {
    return baseGrid;
  }
}

const UMPIRE_UPRIGHT_IDLE_FRAME = 5;
const UMPIRE_SIGNAL_PEAK_FRAME = 8;

export function createStadiumSpritePack(): StadiumSpritePack {
  const frameSize = RENDER_CONFIG.assetCharacterFrameSize;
  const totalFrames = RENDER_CONFIG.assetCharacterFrameCount;

  const makeConfig = (
    imageUrl: string,
    fps: number,
    loop = true,
    fixedFrame?: number,
    sourcePalette: 'home_teal' | 'rival_crimson' | 'neutral' = 'home_teal',
  ): SpriteActionConfig => ({
    imageUrl,
    totalFrames,
    frameWidth: frameSize,
    frameHeight: frameSize,
    fps,
    loop,
    fixedFrame,
    sourcePalette,
  });

  // Mapped strictly to the 18 sprite PNGs present in /public/sprites/
  const batterConfigs = {
    idle: makeConfig('batter_home_idle', 8, false, 0, 'home_teal'),
    guard: makeConfig('batter_home_attack', 8, false, 0, 'home_teal'),
    backlift: makeConfig('batter_home_attack', 8, false, 1, 'home_teal'),
    highBacklift: makeConfig('batter_home_attack', 8, false, 15, 'home_teal'),
    attack: makeConfig('batter_home_attack', 28, false, undefined, 'home_teal'),
    run: makeConfig('batter_home_run', 18, true, undefined, 'home_teal'),
  };

  const bowlerConfigs = {
    idle: makeConfig('bowler_home_idle', 8, false, 0, 'home_teal'),
    bowl: makeConfig('bowler_home_idle', 24, false, undefined, 'home_teal'),
    run: makeConfig('bowler_home_run', 20, true, undefined, 'home_teal'),
    jump: makeConfig('bowler_home_jump', 34, false, undefined, 'home_teal'),
  };

  const fielderConfigs = {
    idle: makeConfig('fielder_rival_idle', 8, false, 0, 'rival_crimson'),
    run: makeConfig('fielder_rival_run', 20, true, undefined, 'rival_crimson'),
    jump: makeConfig('fielder_home_jump', 24, false, undefined, 'home_teal'),
  };

  return {
    batterHome: new SpriteRenderer(batterConfigs),
    batterRival: new SpriteRenderer(batterConfigs),
    bowlerHome: new SpriteRenderer(bowlerConfigs),
    bowlerRival: new SpriteRenderer(bowlerConfigs),
    fielderHome: new SpriteRenderer(fielderConfigs),
    fielderRival: new SpriteRenderer(fielderConfigs),
    umpire: new SpriteRenderer({
      idle: makeConfig('umpire_sprite_idle', 8, false, UMPIRE_UPRIGHT_IDLE_FRAME, 'neutral'),
      attack: makeConfig('umpire_sprite_attack', 18, false, undefined, 'neutral'),
    }),
    processedSheets: new Map(),
    baseGrids: new Map(),
  };
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  rot: number;
  vRot: number;
  shape: 'circle' | 'rect' | 'bail';
}

export interface WagonTrail {
  endX: number;
  endY: number;
  runs: number;
  isWicket: boolean;
  color?: string;
}

export type FielderActionMode =
  | 'READY'
  | 'WALK_IN'
  | 'CROUCH'
  | 'CHASE'
  | 'SLIDE_STOP'
  | 'GATHER'
  | 'THROW'
  | 'CATCH_DIVE'
  | 'DISAPPOINTED'
  | 'CELEBRATE'
  | 'BACKUP';

export type BowlerActionMode =
  | 'CALM_MARK'
  | 'RUNUP'
  | 'DELIVERY_RELEASE'
  | 'FOLLOW_THROUGH'
  | 'WATCH_PLAY'
  | 'APPEAL'
  | 'CELEBRATE';

export type KeeperActionMode =
  | 'CROUCH'
  | 'TRACK_RISE'
  | 'GATHER'
  | 'THROW_RETURN'
  | 'STUMPING'
  | 'APPEAL'
  | 'CELEBRATE';

export type StrikerActionMode =
  | 'GUARD'
  | 'BACKLIFT'
  | 'SHOT'
  | 'FOLLOW_THROUGH_HOLD'
  | 'RUN_PITCH'
  | 'WALK_OFF'
  | 'MILESTONE_SALUTE';

export type NonStrikerActionMode =
  | 'CALM_CREASE'
  | 'BACKING_UP'
  | 'RUN_PITCH'
  | 'APPLAUD';

export type ShotPoseCategory =
  | 'FRONT_DRIVE'
  | 'BACK_CUT'
  | 'PULL_HOOK'
  | 'SWEEP'
  | 'LOFTED_SIX'
  | 'SCOOP_RAMP'
  | 'DEFENSE'
  | 'LEAVE';

export interface FielderVisual {
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  walkInX: number;
  walkInY: number;
  targetX: number;
  targetY: number;
  facingRight: boolean;
  anim: SpriteAnimationState;
  mode: FielderActionMode;
  poseProgress: number;
  stridePhase: number;
  isChasing: boolean;
  isJumping: boolean;
  hasBall: boolean;
  breathOffset: number;
  label: string;
}

export interface UmpireVisual {
  x: number;
  y: number;
  facingRight: boolean;
  anim: SpriteAnimationState;
  signal: UmpireSignalType;
  signalTimer: number;
  signalProgress: number;
  isMain: boolean;
}

export type DeliveryPhase =
  | 'READY'
  | 'RUNUP'
  | 'RELEASE'
  | 'BALL_FLIGHT'
  | 'SHOT_IMPACT'
  | 'FIELDING_AND_RUNNING'
  | 'RETURN_THROW'
  | 'SIGNAL_AND_CELEBRATE'
  | 'RESET';

export interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

export interface RainSplash {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export interface StadiumSimState {
  phase: DeliveryPhase;
  phaseTimer: number;
  phaseDuration: number;
  playerIsBatting: boolean;
  battingKit: StadiumKitColors;
  fieldingKit: StadiumKitColors;
  strikerHand: BattingHand2D;
  nonStrikerHand: BattingHand2D;
  strikerStance: BattingStanceId;
  bowlerArm: BowlingArm2D;
  bowlerCategory: BowlingCategory2D;
  bowlerStyle: string;
  bowlingSide: BowlingSide;
  pitch: PitchType2D;
  pitchTelemetry: PitchTelemetry;
  fieldPreset: FieldPresetId2D;
  cameraAngle: CameraAngleId;
  camX: number;
  camY: number;
  camZoom: number;
  zoomMode: 'AUTO' | 'MANUAL';
  manualZoom: number;
  lightPhase: LightPhase;
  weatherCondition: WeatherCondition2D;
  pitchCoversActive: boolean;
  rainDrops: RainDrop[];
  rainSplashes: RainSplash[];
  powerSurgeActive: boolean;
  bowlerLowStamina: boolean;
  targetDelivery: BowlingDeliveryDef | null;
  activeOutcome: CanvasBallOutcome | null;
  onOutcomeComplete: (() => void) | null;
  bowlerX: number;
  bowlerY: number;
  bowlerFacingRight: boolean;
  bowlerAnim: SpriteAnimationState;
  bowlerMode: BowlerActionMode;
  bowlerPoseProgress: number;
  bowlerArmProgress: number;
  bowlerStridePhase: number;
  bowlerHasBall: boolean;
  keeperX: number;
  keeperY: number;
  keeperHomeX: number;
  keeperHomeY: number;
  keeperAnim: SpriteAnimationState;
  keeperMode: KeeperActionMode;
  keeperPoseProgress: number;
  keeperDiving: boolean;
  keeperHasBall: boolean;
  strikerX: number;
  strikerY: number;
  strikerFacingRight: boolean;
  strikerAnim: SpriteAnimationState;
  strikerMode: StrikerActionMode;
  strikerShotCategory: ShotPoseCategory;
  strikerPoseProgress: number;
  strikerStridePhase: number;
  strikerGroundingBat: boolean;
  nonStrikerX: number;
  nonStrikerY: number;
  nonStrikerFacingRight: boolean;
  nonStrikerAnim: SpriteAnimationState;
  nonStrikerMode: NonStrikerActionMode;
  nonStrikerPoseProgress: number;
  nonStrikerStridePhase: number;
  nonStrikerGroundingBat: boolean;
  mainUmpire: UmpireVisual;
  squareLegUmpire: UmpireVisual;
  fielders: FielderVisual[];
  chaserIndex: number;
  backupIndex: number;
  celebratorIndices: number[];
  returnThrowOrigin: 'KEEPER' | 'FIELDER' | 'NONE';
  returnThrowTarget: 'BOWLER' | 'KEEPER' | 'STUMPS';
  relayPending: boolean;
  relayCutoffX: number;
  relayCutoffY: number;
  milestoneCelebration: '50' | '100' | null;
  appealTriggered: boolean;
  signalTriggered: boolean;
  batSwingArcTimer: number;
  batSwingArcType: ShotSwingArcType;
  ballVisible: boolean;
  ballX: number;
  ballY: number;
  ballZ: number;
  ballStartX: number;
  ballStartY: number;
  ballBounceX: number;
  ballBounceY: number;
  ballEndX: number;
  ballEndY: number;
  ballPeakZ: number;
  ballTrail: Array<{ x: number; y: number; z: number; alpha: number }>;
  ballSpinAngle: number;
  bouncedTriggered: boolean;
  lastSpeedKmh: number | null;
  lastShotName: string;
  lastDeliveryName: string;
  lastTurnDeg: number;
  lastSeamDeg: number;
  lastBounceLabel: BounceCharacteristic | null;
  lastPitchNote: string;
  lastCommentary: string;
  pitchBounceHistory: Array<{
    normX: number;
    normY: number;
    swingCurve: number;
    spinTurn: number;
    color: string;
  }>;
  rightWicketBroken: boolean;
  wagonTrails: WagonTrail[];
  wagonWheelRays: Array<{ angleRad: number; runs: number; isWicket: boolean; isSix: boolean }>;
  particles: Particle[];
  shakeTimer: number;
  shakeIntensity: number;
  bannerText: string;
  bannerTone: 'gold' | 'emerald' | 'crimson' | 'neutral';
  bannerTimer: number;
  ambientTime: number;
  pendingSfx: string[];
}

const DEFAULT_HOME_KIT: StadiumKitColors = makeTeamKitColors(
  '#0d9488',
  '#f5c542',
  'HOME',
  '#064e3b',
  '#0f3f3a',
  '#0b6e65',
);

const DEFAULT_RIVAL_KIT: StadiumKitColors = makeTeamKitColors(
  '#be123c',
  '#fda4af',
  'AWAY',
  '#4c0519',
  '#4c0519',
  '#881337',
);

function createInitialRainDrops(): RainDrop[] {
  return Array.from({ length: 110 }, () => ({
    x: Math.random() * 1376,
    y: Math.random() * 768,
    len: 12 + Math.random() * 14,
    speed: 520 + Math.random() * 260,
  }));
}

export function getBowlerRunupGeometry(
  bowlerArm: BowlingArm2D,
  bowlerCategory: BowlingCategory2D,
  bowlingSide: BowlingSide,
): {
  markX: number;
  releaseY: number;
  nonStrikerY: number;
  runupSec: number;
  bowlSec: number;
} {
  const cy = STADIUM_GEOMETRY.centerY;
  const runsLeftOfStumps =
    (bowlerArm === 'Right-Arm' && bowlingSide === 'OVER') ||
    (bowlerArm === 'Left-Arm' && bowlingSide === 'AROUND');
  const releaseY = runsLeftOfStumps ? cy + 16 : cy - 16;
  const nonStrikerY = runsLeftOfStumps ? cy - 22 : cy + 22;

  if (bowlerCategory === 'Fast') {
    return { markX: 404, releaseY, nonStrikerY, runupSec: 0.62, bowlSec: 0.37 };
  }
  if (bowlerCategory === 'Fast-Medium') {
    return { markX: 438, releaseY, nonStrikerY, runupSec: 0.52, bowlSec: 0.42 };
  }
  if (bowlerCategory === 'Medium') {
    return { markX: 470, releaseY, nonStrikerY, runupSec: 0.44, bowlSec: 0.46 };
  }
  return { markX: 506, releaseY, nonStrikerY, runupSec: 0.36, bowlSec: 0.56 };
}

function classifyShotPose(
  shotName?: string,
  shotType?: CanvasBallOutcome['shotType'],
  arc?: ShotSwingArcType,
): ShotPoseCategory {
  if (shotType === 'LEAVE' || shotName === 'Leave') return 'LEAVE';
  if (shotType === 'DEFENSE' || shotName === 'Forward Defense') return 'DEFENSE';
  if (shotName === 'Scoop / Ramp' || arc === 'SCOOP') return 'SCOOP_RAMP';
  if (
    shotName === 'Sweep' ||
    shotName === 'Paddle Sweep' ||
    shotName === 'Slog Sweep' ||
    shotName === 'Reverse Sweep' ||
    shotName === 'Switch Hit' ||
    arc === 'SWEEP'
  ) {
    return 'SWEEP';
  }
  if (
    shotName === 'Pull Shot' ||
    shotName === 'Hook Shot' ||
    shotName === 'Cow Corner Slog' ||
    shotName === 'Helicopter Shot' ||
    arc === 'PULL'
  ) {
    return 'PULL_HOOK';
  }
  if (
    shotName === 'Square Cut' ||
    shotName === 'Late Cut' ||
    shotName === 'Upper Cut' ||
    shotName === 'Back-Foot Punch' ||
    shotName === 'Dab to Third Man' ||
    arc === 'CUT'
  ) {
    return 'BACK_CUT';
  }
  if (
    shotType === 'LOFTED' ||
    shotName === 'Lofted Extra Cover' ||
    shotName === 'Inside-Out Loft' ||
    shotName === 'Long-On Six' ||
    shotName === 'Down-the-Track Six'
  ) {
    return 'LOFTED_SIX';
  }
  return 'FRONT_DRIVE';
}

function computeWalkInCoord(homeX: number, homeY: number): { wx: number; wy: number } {
  const sx = STADIUM_GEOMETRY.batterCreaseX;
  const sy = STADIUM_GEOMETRY.centerY;
  const dx = sx - homeX;
  const dy = sy - homeY;
  const dist = Math.hypot(dx, dy);
  if (dist < 65) return { wx: homeX, wy: homeY };
  const stepDist = Math.min(20, dist * 0.09);
  return {
    wx: homeX + (dx / dist) * stepDist,
    wy: homeY + (dy / dist) * stepDist,
  };
}

function getGuardActionForStance(
  stance: BattingStanceId,
  isBackliftPhase: boolean,
): 'guard' | 'backlift' | 'highBacklift' {
  if (
    stance === 'High-Backlift Aggressive' ||
    (isBackliftPhase && stance === 'Open-Chest Power')
  ) {
    return 'highBacklift';
  }
  if (isBackliftPhase) return 'backlift';
  return 'guard';
}

export function projectPoint(
  sim: Pick<StadiumSimState, 'cameraAngle'>,
  wx: number,
  wy: number,
  wz = 0,
): { sx: number; sy: number; scale: number } {
  if (sim.cameraAngle !== 'BROADCAST') {
    return { sx: wx, sy: wy - wz, scale: 1 };
  }
  const cx = STADIUM_GEOMETRY.centerX;
  const cy = STADIUM_GEOMETRY.centerY;
  const dx = wx - cx;
  const dy = wy - cy;

  const u = -dy;
  const v = -dx;
  const vNorm = Math.max(-1, Math.min(1, v / 360));
  const perspScale = 1 + vNorm * 0.25;

  const sx = cx + u * 1.15 * perspScale;
  const sy = cy + v * 0.72 * (1 + vNorm * 0.14) - wz * perspScale;
  return { sx, sy, scale: perspScale };
}

function computeScreenFacing(
  sim: Pick<StadiumSimState, 'cameraAngle'>,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  prevFacing: boolean,
  deadzone = 5,
): boolean {
  const a = projectPoint(sim, fromX, fromY, 0);
  const b = projectPoint(sim, toX, toY, 0);
  const sdx = b.sx - a.sx;
  if (Math.abs(sdx) > deadzone) return sdx >= 0;
  return prevFacing;
}

export function createInitialStadiumSim(
  pitch: PitchType2D = 'BALANCED_SPORTING',
  fieldPreset: FieldPresetId2D = 'BALANCED',
  playerIsBatting: boolean = true,
  cameraAngle: CameraAngleId = 'BROADCAST',
  lightPhase: LightPhase = 'DAY',
  weatherCondition: WeatherCondition2D = 'SUNNY',
  strikerHand: BattingHand2D = 'RHB',
  bowlerArm: BowlingArm2D = 'Right-Arm',
  bowlerCategory: BowlingCategory2D = 'Fast-Medium',
  bowlerStyle: string = 'Right-Arm Fast-Medium',
  bowlingSide: BowlingSide = 'OVER',
  battingKit?: StadiumKitColors,
  fieldingKit?: StadiumKitColors,
  strikerStance: BattingStanceId = 'Classic Orthodox',
  nonStrikerHand: BattingHand2D = 'RHB',
): StadiumSimState {
  const preset = FIELD_FORMATION_WORLD[fieldPreset] || FIELD_FORMATION_WORLD.BALANCED;
  const cy = STADIUM_GEOMETRY.centerY;
  const runGeo = getBowlerRunupGeometry(bowlerArm, bowlerCategory, bowlingSide);
  const mirrorY = (y: number) => (strikerHand === 'LHB' ? cy - (y - cy) : y);
  const keeperHomeY = strikerHand === 'LHB' ? cy - 5 : cy + 5;

  return {
    phase: 'READY',
    phaseTimer: 0,
    phaseDuration: 0,
    playerIsBatting,
    battingKit: battingKit ?? (playerIsBatting ? DEFAULT_HOME_KIT : DEFAULT_RIVAL_KIT),
    fieldingKit: fieldingKit ?? (playerIsBatting ? DEFAULT_RIVAL_KIT : DEFAULT_HOME_KIT),
    strikerHand,
    nonStrikerHand,
    strikerStance,
    bowlerArm,
    bowlerCategory,
    bowlerStyle,
    bowlingSide,
    pitch,
    pitchTelemetry: computeLivePitchTelemetry({
      pitch,
      weatherCondition,
      lightPhase,
      startTime: lightPhase === 'NIGHT' ? 'NIGHT' : 'DAY_NIGHT',
      format: 'T20',
      inningsNumber: 1,
      ballsBowled: 0,
      maxBalls: 120,
    }),
    fieldPreset,
    cameraAngle,
    camX: STADIUM_GEOMETRY.centerX,
    camY: STADIUM_GEOMETRY.centerY - 8,
    camZoom: cameraAngle === 'BROADCAST' ? 1.14 : 1.0,
    zoomMode: 'AUTO',
    manualZoom: 1.18,
    lightPhase,
    weatherCondition,
    pitchCoversActive: false,
    rainDrops: createInitialRainDrops(),
    rainSplashes: [],
    powerSurgeActive: false,
    bowlerLowStamina: false,
    targetDelivery: BOWLING_DELIVERIES[2] || null,
    activeOutcome: null,
    onOutcomeComplete: null,
    bowlerX: runGeo.markX,
    bowlerY: runGeo.releaseY,
    bowlerFacingRight: true,
    bowlerAnim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
    bowlerMode: 'CALM_MARK',
    bowlerPoseProgress: 0,
    bowlerArmProgress: 0,
    bowlerStridePhase: 0,
    bowlerHasBall: true,
    keeperX: STADIUM_GEOMETRY.keeperX,
    keeperY: keeperHomeY,
    keeperHomeX: STADIUM_GEOMETRY.keeperX,
    keeperHomeY,
    keeperAnim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
    keeperMode: 'CROUCH',
    keeperPoseProgress: 0,
    keeperDiving: false,
    keeperHasBall: false,
    strikerX: STADIUM_GEOMETRY.batterCreaseX,
    strikerY: strikerHand === 'LHB' ? cy - 8 : cy + 8,
    strikerFacingRight: cameraAngle === 'BROADCAST' ? strikerHand !== 'LHB' : false,
    strikerAnim: {
      currentAction: getGuardActionForStance(strikerStance, false),
      currentFrame: 0,
      timer: 0,
    },
    strikerMode: 'GUARD',
    strikerShotCategory: 'FRONT_DRIVE',
    strikerPoseProgress: 0,
    strikerStridePhase: 0,
    strikerGroundingBat: false,
    nonStrikerX: STADIUM_GEOMETRY.nonStrikerCreaseX,
    nonStrikerY: runGeo.nonStrikerY,
    nonStrikerFacingRight: cameraAngle === 'BROADCAST' ? nonStrikerHand !== 'LHB' : true,
    nonStrikerAnim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
    nonStrikerMode: 'CALM_CREASE',
    nonStrikerPoseProgress: 0,
    nonStrikerStridePhase: 0,
    nonStrikerGroundingBat: false,
    mainUmpire: {
      x: STADIUM_GEOMETRY.mainUmpireX,
      y: STADIUM_GEOMETRY.mainUmpireY,
      facingRight: true,
      anim: { currentAction: 'idle', currentFrame: UMPIRE_UPRIGHT_IDLE_FRAME, timer: 0 },
      signal: 'NONE',
      signalTimer: 0,
      signalProgress: 0,
      isMain: true,
    },
    squareLegUmpire: {
      x: STADIUM_GEOMETRY.squareLegUmpireX,
      y: mirrorY(STADIUM_GEOMETRY.squareLegUmpireY),
      facingRight: false,
      anim: { currentAction: 'idle', currentFrame: UMPIRE_UPRIGHT_IDLE_FRAME, timer: 0 },
      signal: 'NONE',
      signalTimer: 0,
      signalProgress: 0,
      isMain: false,
    },
    fielders: preset.positions.map((pos, idx) => {
      const py = mirrorY(pos.y);
      const wi = computeWalkInCoord(pos.x, py);
      return {
        x: pos.x,
        y: py,
        vx: 0,
        vy: 0,
        homeX: pos.x,
        homeY: py,
        walkInX: wi.wx,
        walkInY: wi.wy,
        targetX: pos.x,
        targetY: py,
        facingRight:
          cameraAngle === 'BROADCAST'
            ? -(py - cy) <= 0
            : pos.x < STADIUM_GEOMETRY.batterCreaseX,
        anim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
        mode: 'READY',
        poseProgress: 0,
        stridePhase: idx * 0.7,
        isChasing: false,
        isJumping: false,
        hasBall: false,
        breathOffset: idx * 0.65,
        label: pos.label,
      };
    }),
    chaserIndex: -1,
    backupIndex: -1,
    celebratorIndices: [],
    returnThrowOrigin: 'NONE',
    returnThrowTarget: 'KEEPER',
    relayPending: false,
    relayCutoffX: STADIUM_GEOMETRY.centerX,
    relayCutoffY: STADIUM_GEOMETRY.centerY,
    milestoneCelebration: null,
    appealTriggered: false,
    signalTriggered: false,
    batSwingArcTimer: 0,
    batSwingArcType: 'DRIVE',
    ballVisible: false,
    ballX: STADIUM_GEOMETRY.bowlerReleaseX,
    ballY: STADIUM_GEOMETRY.centerY,
    ballZ: 18,
    ballStartX: STADIUM_GEOMETRY.bowlerReleaseX,
    ballStartY: STADIUM_GEOMETRY.centerY,
    ballBounceX: STADIUM_GEOMETRY.centerX + 50,
    ballBounceY: STADIUM_GEOMETRY.centerY,
    ballEndX: STADIUM_GEOMETRY.batterCreaseX,
    ballEndY: STADIUM_GEOMETRY.centerY,
    ballPeakZ: 24,
    ballTrail: [],
    ballSpinAngle: 0,
    bouncedTriggered: false,
    lastSpeedKmh: null,
    lastShotName: '',
    lastDeliveryName: '',
    lastTurnDeg: 0,
    lastSeamDeg: 0,
    lastBounceLabel: null,
    lastPitchNote: '',
    lastCommentary: '',
    pitchBounceHistory: [],
    rightWicketBroken: false,
    wagonTrails: [],
    wagonWheelRays: [],
    particles: [],
    shakeTimer: 0,
    shakeIntensity: 0,
    bannerText: '',
    bannerTone: 'neutral',
    bannerTimer: 0,
    ambientTime: 0,
    pendingSfx: [],
  };
}

export function syncMatchKitsToSim(
  sim: StadiumSimState,
  battingKit: StadiumKitColors,
  fieldingKit: StadiumKitColors,
): void {
  sim.battingKit = battingKit;
  sim.fieldingKit = fieldingKit;
}

export function syncPitchTelemetryToSim(
  sim: StadiumSimState,
  pitch: PitchType2D,
  telemetry: PitchTelemetry,
): void {
  sim.pitch = pitch;
  sim.pitchTelemetry = telemetry;
}

export function setFieldFormationTargets(
  sim: StadiumSimState,
  presetId: FieldPresetId2D,
): void {
  sim.fieldPreset = presetId;
  const preset = FIELD_FORMATION_WORLD[presetId] || FIELD_FORMATION_WORLD.BALANCED;
  const cy = STADIUM_GEOMETRY.centerY;
  const mirrorY = (y: number) => (sim.strikerHand === 'LHB' ? cy - (y - cy) : y);

  sim.fielders = preset.positions.map((pos, idx) => {
    const existing = sim.fielders[idx];
    const ty = mirrorY(pos.y);
    const wi = computeWalkInCoord(pos.x, ty);
    return {
      x: existing ? existing.x : pos.x,
      y: existing ? existing.y : ty,
      vx: 0,
      vy: 0,
      homeX: pos.x,
      homeY: ty,
      walkInX: wi.wx,
      walkInY: wi.wy,
      targetX: pos.x,
      targetY: ty,
      facingRight: computeScreenFacing(
        sim,
        pos.x,
        ty,
        STADIUM_GEOMETRY.batterCreaseX,
        STADIUM_GEOMETRY.centerY,
        pos.x < STADIUM_GEOMETRY.batterCreaseX,
        4,
      ),
      anim: existing ? existing.anim : { currentAction: 'idle', currentFrame: 0, timer: 0 },
      mode: 'READY',
      poseProgress: 0,
      stridePhase: existing ? existing.stridePhase : idx * 0.7,
      isChasing: false,
      isJumping: false,
      hasBall: false,
      breathOffset: existing ? existing.breathOffset : idx * 0.65,
      label: pos.label,
    };
  });
  sim.squareLegUmpire.y = mirrorY(STADIUM_GEOMETRY.squareLegUmpireY);
  sim.keeperHomeX = STADIUM_GEOMETRY.keeperX;
  sim.keeperHomeY = sim.strikerHand === 'LHB' ? cy - 5 : cy + 5;
  if (sim.phase === 'READY') {
    sim.keeperX = sim.keeperHomeX;
    sim.keeperY = sim.keeperHomeY;
  }
}

export function syncMatchHandednessToSim(
  sim: StadiumSimState,
  params: {
    strikerHand: BattingHand2D;
    nonStrikerHand?: BattingHand2D;
    strikerStance?: BattingStanceId | string;
    bowlerArm: BowlingArm2D;
    bowlerCategory: BowlingCategory2D;
    bowlerStyle: string;
    bowlingSide: BowlingSide;
  },
): void {
  const handChanged = sim.strikerHand !== params.strikerHand;
  sim.strikerHand = params.strikerHand;
  if (params.nonStrikerHand) sim.nonStrikerHand = params.nonStrikerHand;
  if (params.strikerStance) {
    sim.strikerStance = getBattingStanceProfile(params.strikerStance).id;
  }
  sim.bowlerArm = params.bowlerArm;
  sim.bowlerCategory = params.bowlerCategory;
  sim.bowlerStyle = params.bowlerStyle;
  sim.bowlingSide = params.bowlingSide;

  const cy = STADIUM_GEOMETRY.centerY;
  const runGeo = getBowlerRunupGeometry(sim.bowlerArm, sim.bowlerCategory, sim.bowlingSide);
  if (sim.phase === 'READY') {
    sim.bowlerX = runGeo.markX;
    sim.bowlerY = runGeo.releaseY;
    sim.nonStrikerY = runGeo.nonStrikerY;
    sim.nonStrikerFacingRight =
      sim.cameraAngle === 'BROADCAST' ? sim.nonStrikerHand !== 'LHB' : true;
    sim.strikerY = sim.strikerHand === 'LHB' ? cy - 8 : cy + 8;
    sim.strikerFacingRight =
      sim.cameraAngle === 'BROADCAST' ? sim.strikerHand !== 'LHB' : false;
    sim.strikerAnim = {
      currentAction: getGuardActionForStance(sim.strikerStance, false),
      currentFrame: 0,
      timer: 0,
    };
  }
  if (handChanged) {
    setFieldFormationTargets(sim, sim.fieldPreset);
  }
}

function spawnDust(
  sim: StadiumSimState,
  x: number,
  y: number,
  count = 4,
  dustyBurst = false,
) {
  const dustColor =
    sim.pitch === 'DUSTY_SPINNER' || sim.pitch === 'CRACKED_WORN'
      ? '#ebd5a7'
      : sim.pitch === 'ACTION_TRACK_50M'
        ? '#d9a17a'
        : sim.pitch === 'GREEN_TOP'
          ? '#cde2b4'
          : '#e7d2a8';
  for (let i = 0; i < count; i++) {
    sim.particles.push({
      x: x + (Math.random() * (dustyBurst ? 20 : 14) - (dustyBurst ? 10 : 7)),
      y: y + (Math.random() * (dustyBurst ? 12 : 8) - (dustyBurst ? 6 : 4)),
      vx: (Math.random() - 0.5) * (dustyBurst ? 48 : 32),
      vy: -(dustyBurst ? 16 : 10) - Math.random() * (dustyBurst ? 30 : 22),
      size: (dustyBurst ? 3.4 : 2.5) + Math.random() * (dustyBurst ? 4.4 : 3.5),
      color: dustColor,
      alpha: dustyBurst ? 0.85 : 0.72,
      life: 0,
      maxLife: (dustyBurst ? 0.48 : 0.34) + Math.random() * 0.22,
      gravity: dustyBurst ? 26 : 34,
      rot: 0,
      vRot: 0,
      shape: 'circle',
    });
  }
}

function spawnConfetti(
  sim: StadiumSimState,
  x: number,
  y: number,
  colors: string[],
  count: number,
) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 85 + Math.random() * 230;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 85,
      size: 5 + Math.random() * 5.5,
      color: colors[i % colors.length],
      alpha: 1,
      life: 0,
      maxLife: 0.85 + Math.random() * 0.55,
      gravity: 250,
      rot: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 14,
      shape: 'rect',
    });
  }
}

function spawnBails(sim: StadiumSimState, x: number, y: number) {
  for (let i = 0; i < 2; i++) {
    sim.particles.push({
      x: x + (i === 0 ? -4 : 4),
      y: y - 34,
      vx: 70 + Math.random() * 85,
      vy: -145 - Math.random() * 70,
      size: 13,
      color: '#f7d89c',
      alpha: 1,
      life: 0,
      maxLife: 0.95,
      gravity: 430,
      rot: 0,
      vRot: (i === 0 ? 1 : -1) * 18,
      shape: 'bail',
    });
  }
  spawnConfetti(sim, x, y - 22, ['#f7d89c', '#f5c542', '#e11d48'], 16);
}

function triggerUmpireSignal(sim: StadiumSimState, signal: UmpireSignalType) {
  if (signal === 'NONE') return;
  const dur = 1.65;
  sim.mainUmpire.signal = signal;
  sim.mainUmpire.signalTimer = dur;
  sim.mainUmpire.signalProgress = 0;
  sim.mainUmpire.anim = { currentAction: 'attack', currentFrame: 0, timer: 0 };
  if (signal === 'NO_BALL') {
    sim.squareLegUmpire.signal = 'NO_BALL';
    sim.squareLegUmpire.signalTimer = dur;
    sim.squareLegUmpire.signalProgress = 0;
    sim.squareLegUmpire.anim = { currentAction: 'attack', currentFrame: 0, timer: 0 };
  }
}

function snapAllRolesToReady(sim: StadiumSimState) {
  const cy = STADIUM_GEOMETRY.centerY;
  const runGeo = getBowlerRunupGeometry(sim.bowlerArm, sim.bowlerCategory, sim.bowlingSide);
  sim.phase = 'READY';
  sim.phaseTimer = 0;
  sim.phaseDuration = 0;
  sim.ballVisible = false;
  sim.rightWicketBroken = false;
  sim.chaserIndex = -1;
  sim.backupIndex = -1;
  sim.celebratorIndices = [];
  sim.returnThrowOrigin = 'NONE';
  sim.milestoneCelebration = null;
  sim.appealTriggered = false;
  sim.signalTriggered = false;

  sim.bowlerX = runGeo.markX;
  sim.bowlerY = runGeo.releaseY;
  sim.bowlerFacingRight = true;
  sim.bowlerMode = 'CALM_MARK';
  sim.bowlerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  sim.bowlerPoseProgress = 0;
  sim.bowlerArmProgress = 0;
  sim.bowlerHasBall = true;
  sim.relayPending = false;

  sim.keeperHomeX = STADIUM_GEOMETRY.keeperX;
  sim.keeperHomeY = sim.strikerHand === 'LHB' ? cy - 5 : cy + 5;
  sim.keeperX = sim.keeperHomeX;
  sim.keeperY = sim.keeperHomeY;
  sim.keeperMode = 'CROUCH';
  sim.keeperAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  sim.keeperPoseProgress = 0;
  sim.keeperDiving = false;
  sim.keeperHasBall = false;

  sim.strikerX = STADIUM_GEOMETRY.batterCreaseX;
  sim.strikerY = sim.strikerHand === 'LHB' ? cy - 8 : cy + 8;
  sim.strikerFacingRight =
    sim.cameraAngle === 'BROADCAST' ? sim.strikerHand !== 'LHB' : false;
  sim.strikerMode = 'GUARD';
  sim.strikerAnim = {
    currentAction: getGuardActionForStance(sim.strikerStance, false),
    currentFrame: 0,
    timer: 0,
  };
  sim.strikerPoseProgress = 0;
  sim.strikerGroundingBat = false;

  sim.nonStrikerX = STADIUM_GEOMETRY.nonStrikerCreaseX;
  sim.nonStrikerY = runGeo.nonStrikerY;
  sim.nonStrikerFacingRight =
    sim.cameraAngle === 'BROADCAST' ? sim.nonStrikerHand !== 'LHB' : true;
  sim.nonStrikerMode = 'CALM_CREASE';
  sim.nonStrikerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  sim.nonStrikerPoseProgress = 0;
  sim.nonStrikerGroundingBat = false;

  sim.mainUmpire.signal = 'NONE';
  sim.mainUmpire.signalTimer = 0;
  sim.mainUmpire.signalProgress = 0;
  sim.mainUmpire.anim = { currentAction: 'idle', currentFrame: UMPIRE_UPRIGHT_IDLE_FRAME, timer: 0 };
  sim.squareLegUmpire.signal = 'NONE';
  sim.squareLegUmpire.signalTimer = 0;
  sim.squareLegUmpire.signalProgress = 0;
  sim.squareLegUmpire.anim = { currentAction: 'idle', currentFrame: UMPIRE_UPRIGHT_IDLE_FRAME, timer: 0 };

  sim.fielders.forEach((f) => {
    f.targetX = f.homeX;
    f.targetY = f.homeY;
    f.x = f.homeX;
    f.y = f.homeY;
    f.vx = 0;
    f.vy = 0;
    f.mode = 'READY';
    f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    f.poseProgress = 0;
    f.isChasing = false;
    f.isJumping = false;
    f.hasBall = false;
    f.facingRight = computeScreenFacing(
      sim,
      f.homeX,
      f.homeY,
      STADIUM_GEOMETRY.batterCreaseX,
      STADIUM_GEOMETRY.centerY,
      f.facingRight,
      4,
    );
  });
}

export function triggerDeliveryAnimation(
  sim: StadiumSimState,
  delivery: BowlingDeliveryDef,
  outcome: CanvasBallOutcome,
  onComplete: () => void,
): void {
  const speedScale = Math.max(0.55, RENDER_CONFIG.deliveryAnimSpeed);
  if (outcome.battingHand) sim.strikerHand = outcome.battingHand;
  if (outcome.nonStrikerHand) sim.nonStrikerHand = outcome.nonStrikerHand;
  if (outcome.strikerStance) sim.strikerStance = getBattingStanceProfile(outcome.strikerStance).id;
  if (outcome.bowlingArm) sim.bowlerArm = outcome.bowlingArm;
  if (outcome.bowlingCategory) sim.bowlerCategory = outcome.bowlingCategory;
  if (outcome.bowlingStyle) sim.bowlerStyle = outcome.bowlingStyle;
  if (outcome.bowlingSide) sim.bowlingSide = outcome.bowlingSide;

  setFieldFormationTargets(sim, sim.fieldPreset);
  snapAllRolesToReady(sim);

  sim.targetDelivery = delivery;
  sim.activeOutcome = outcome;
  sim.onOutcomeComplete = onComplete;
  sim.bouncedTriggered = false;
  sim.ballTrail = [];
  sim.lastSpeedKmh = outcome.speedKmh;
  sim.lastShotName = outcome.shotName;
  sim.lastDeliveryName = outcome.deliveryName ?? delivery.name;
  sim.lastTurnDeg = outcome.turnDeg ?? 0;
  sim.lastSeamDeg = outcome.seamDeg ?? 0;
  sim.lastBounceLabel = outcome.bounceLabel ?? null;
  sim.lastPitchNote = outcome.pitchNote ?? '';
  sim.lastCommentary = outcome.commentary ?? '';
  sim.batSwingArcTimer = 0;
  sim.milestoneCelebration = outcome.milestoneReached ?? null;
  sim.strikerShotCategory = classifyShotPose(
    outcome.shotName,
    outcome.shotType,
    outcome.shotSwingArc,
  );

  const runGeo = getBowlerRunupGeometry(sim.bowlerArm, sim.bowlerCategory, sim.bowlingSide);

  sim.phase = 'RUNUP';
  sim.phaseTimer = 0;
  sim.phaseDuration = runGeo.runupSec / speedScale;
  sim.bowlerMode = 'RUNUP';
  sim.bowlerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
  sim.bowlerHasBall = true;
  sim.strikerMode = 'BACKLIFT';
  sim.strikerAnim = {
    currentAction: getGuardActionForStance(sim.strikerStance, true),
    currentFrame: 0,
    timer: 0,
  };
  sim.strikerPoseProgress = 0;
  sim.nonStrikerMode = 'BACKING_UP';
  sim.nonStrikerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
  sim.nonStrikerPoseProgress = 0;
  sim.keeperMode = 'CROUCH';
  sim.keeperAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };

  sim.fielders.forEach((f) => {
    f.mode = 'WALK_IN';
    f.anim = { currentAction: 'run', currentFrame: 0, timer: 0 };
    f.poseProgress = 0;
    f.targetX = f.walkInX;
    f.targetY = f.walkInY;
  });

  sim.pendingSfx.push('runup');
}

function getFielderLookTarget(sim: StadiumSimState, f: FielderVisual): { x: number; y: number } {
  if (f.mode === 'CHASE' || f.mode === 'BACKUP') {
    const spd = Math.hypot(f.vx, f.vy);
    if (spd > 15) return { x: f.x + f.vx * 0.25, y: f.y + f.vy * 0.25 };
    return { x: f.targetX, y: f.targetY };
  }
  if (f.mode === 'THROW') {
    if (sim.relayPending && sim.backupIndex >= 0) {
      const relay = sim.fielders[sim.backupIndex];
      if (relay && relay !== f) return { x: relay.x, y: relay.y };
    }
    return { x: sim.ballEndX, y: sim.ballEndY };
  }
  if (
    sim.phase === 'BALL_FLIGHT' ||
    sim.phase === 'SHOT_IMPACT' ||
    sim.phase === 'FIELDING_AND_RUNNING' ||
    sim.phase === 'RETURN_THROW'
  ) {
    return { x: sim.ballX, y: sim.ballY };
  }
  return { x: sim.strikerX, y: sim.strikerY };
}

function updateCameraTarget(sim: StadiumSimState, dt: number) {
  let targetX = STADIUM_GEOMETRY.centerX;
  let targetY = STADIUM_GEOMETRY.centerY;
  let targetZoom = 1.0;

  const isPitchPhase =
    sim.phase === 'RUNUP' ||
    sim.phase === 'RELEASE' ||
    sim.phase === 'BALL_FLIGHT' ||
    sim.phase === 'SHOT_IMPACT';

  const isFieldPhase =
    sim.phase === 'FIELDING_AND_RUNNING' || sim.phase === 'RETURN_THROW';

  if (sim.cameraAngle === 'OVERHEAD') {
    targetX = STADIUM_GEOMETRY.centerX;
    targetY = STADIUM_GEOMETRY.centerY;
    targetZoom = 1.0;
  } else if (sim.cameraAngle === 'BROADCAST') {
    if (isPitchPhase) {
      const p = projectPoint(sim, STADIUM_GEOMETRY.centerX + 20, STADIUM_GEOMETRY.centerY, 0);
      targetX = p.sx;
      targetY = p.sy;
      targetZoom = 1.36;
    } else if (isFieldPhase && sim.ballVisible) {
      const pBall = projectPoint(sim, sim.ballX, sim.ballY, sim.ballZ * 0.45);
      targetX = (STADIUM_GEOMETRY.centerX + pBall.sx) * 0.5;
      targetY = (STADIUM_GEOMETRY.centerY + pBall.sy) * 0.5;
      const isLoftedBoundary =
        (sim.activeOutcome?.runs ?? 0) >= 4 || sim.activeOutcome?.shotType === 'LOFTED';
      targetZoom = isLoftedBoundary ? 0.86 : 0.96;
    } else if (sim.phase === 'SIGNAL_AND_CELEBRATE') {
      const focusX = sim.milestoneCelebration
        ? STADIUM_GEOMETRY.batterCreaseX
        : sim.mainUmpire.signal !== 'NONE'
          ? STADIUM_GEOMETRY.centerX - 40
          : STADIUM_GEOMETRY.centerX;
      const p = projectPoint(sim, focusX, STADIUM_GEOMETRY.centerY, 0);
      targetX = (STADIUM_GEOMETRY.centerX + p.sx) * 0.5;
      targetY = (STADIUM_GEOMETRY.centerY + p.sy) * 0.5;
      targetZoom = 1.18;
    } else {
      targetX = STADIUM_GEOMETRY.centerX;
      targetY = STADIUM_GEOMETRY.centerY - 8;
      targetZoom = 1.14;
    }
  } else if (sim.cameraAngle === 'CREASE_CAM') {
    if (isFieldPhase && sim.ballVisible) {
      targetX = sim.ballX * 0.45 + STADIUM_GEOMETRY.batterCreaseX * 0.55;
      targetY = sim.ballY * 0.45 + STADIUM_GEOMETRY.centerY * 0.55;
      targetZoom = 1.38;
    } else {
      targetX = STADIUM_GEOMETRY.batterCreaseX - 35;
      targetY = STADIUM_GEOMETRY.centerY;
      targetZoom = 1.92;
    }
  } else if (sim.cameraAngle === 'COVER_SIDE') {
    if (isFieldPhase && sim.ballVisible) {
      targetX = sim.ballX * 0.5 + STADIUM_GEOMETRY.centerX * 0.5;
      targetY = sim.ballY * 0.5 + 325 * 0.5;
      targetZoom = 1.18;
    } else {
      targetX = STADIUM_GEOMETRY.centerX;
      targetY = 335;
      targetZoom = 1.34;
    }
  }

  if (sim.zoomMode === 'MANUAL') {
    targetZoom = Math.max(0.7, Math.min(2.5, sim.manualZoom));
  }

  const rate = 1 - Math.exp(-6.2 * dt);
  sim.camX += (targetX - sim.camX) * rate;
  sim.camY += (targetY - sim.camY) * rate;
  sim.camZoom += (targetZoom - sim.camZoom) * rate;
}

function computeBallPathInterceptPoint(
  fx: number,
  fy: number,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): { x: number; y: number; dist: number } {
  const vx = endX - startX;
  const vy = endY - startY;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1) return { x: endX, y: endY, dist: Math.hypot(fx - endX, fy - endY) };
  const rawT = ((fx - startX) * vx + (fy - startY) * vy) / lenSq;
  const t = Math.max(0.58, Math.min(1.0, rawT));
  const ix = startX + vx * t;
  const iy = startY + vy * t;
  return { x: ix, y: iy, dist: Math.hypot(fx - ix, fy - iy) };
}

function assignNearestFielders(
  sim: StadiumSimState,
  ballEndX: number,
  ballEndY: number,
  isCatch: boolean,
  willIntercept: boolean,
): { bestIdx: number; secondIdx: number } {
  const startX = STADIUM_GEOMETRY.batterCreaseX - 6;
  const startY = STADIUM_GEOMETRY.centerY;

  const ranked = sim.fielders
    .map((f, idx) => {
      const intercept = computeBallPathInterceptPoint(
        f.x,
        f.y,
        startX,
        startY,
        ballEndX,
        ballEndY,
      );
      const endDist = Math.hypot(f.x - ballEndX, f.y - ballEndY);
      return {
        idx,
        scoreDist: isCatch ? endDist : Math.min(endDist, intercept.dist * 1.04),
      };
    })
    .sort((a, b) => a.scoreDist - b.scoreDist);

  const bestIdx = ranked[0]?.idx ?? -1;
  const secondIdx = ranked[1]?.idx ?? -1;

  sim.chaserIndex = bestIdx;
  sim.backupIndex = secondIdx;

  const hitDist = Math.hypot(ballEndX - startX, ballEndY - startY);
  const needsRelay = willIntercept && !isCatch && hitDist > 260 && secondIdx >= 0;
  sim.relayPending = needsRelay;

  sim.fielders.forEach((f, idx) => {
    f.isChasing = false;
    f.isJumping = false;
    f.hasBall = false;
    f.vx = 0;
    f.vy = 0;
    if (idx === bestIdx) {
      f.mode = 'CHASE';
      f.isChasing = true;
      f.anim = { currentAction: 'run', currentFrame: 0, timer: 0 };
      const factor = isCatch ? 0.56 : willIntercept ? 0.98 : 0.78;
      f.targetX = f.x + (ballEndX - f.x) * factor;
      f.targetY = f.y + (ballEndY - f.y) * factor;
    } else if (idx === secondIdx && (willIntercept || isCatch)) {
      f.mode = 'BACKUP';
      f.anim = { currentAction: 'run', currentFrame: 0, timer: 0 };
      if (needsRelay) {
        const rx = (ballEndX + STADIUM_GEOMETRY.centerX) * 0.48;
        const ry = (ballEndY + STADIUM_GEOMETRY.centerY) * 0.48;
        f.targetX = rx;
        f.targetY = ry;
        sim.relayCutoffX = rx;
        sim.relayCutoffY = ry;
      } else {
        f.targetX = f.x + (ballEndX - f.x) * 0.36;
        f.targetY = f.y + (ballEndY - f.y) * 0.36;
      }
    } else {
      f.mode = 'READY';
      f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
      f.targetX = f.x;
      f.targetY = f.y;
      f.facingRight = computeScreenFacing(
        sim,
        f.x,
        f.y,
        ballEndX,
        ballEndY,
        f.facingRight,
        4,
      );
    }
  });

  return { bestIdx, secondIdx };
}

function getOutcomeShotDistRatio(out: CanvasBallOutcome): number {
  if (typeof out.shotDistanceRatio === 'number' && out.shotDistanceRatio > 0) {
    return out.shotDistanceRatio;
  }
  if (out.runs === 6) return 1.12;
  if (out.runs === 4) return 1.0;
  if (out.runs === 3) return 0.84;
  if (out.runs === 2) return 0.66;
  if (out.runs === 1) return 0.46;
  if (out.isWicket && out.dismissalType === 'CAUGHT') return 0.72;
  return 0.32;
}

function beginFieldingAndRunningPhase(sim: StadiumSimState, speedScale: number) {
  const out = sim.activeOutcome;
  sim.phase = 'FIELDING_AND_RUNNING';
  sim.phaseTimer = 0;

  if (!out) {
    sim.phaseDuration = 0.4 / speedScale;
    return;
  }

  sim.bannerText = out.milestoneReached
    ? `${out.milestoneReached}! ${out.bannerText}`
    : out.bannerText;
  sim.bannerTone = out.bannerTone;
  sim.bannerTimer = 1.55;
  sim.chaserIndex = -1;
  sim.backupIndex = -1;

  const isDefenseOrDotZero =
    !out.isWicket &&
    out.runs === 0 &&
    out.extraType === 'NONE' &&
    (out.shotType === 'DEFENSE' || out.shotName === 'Forward Defense' || out.shotPower < 0.25);

  if (out.shotType === 'EXTRA' || out.extraType === 'WIDE' || out.extraType === 'NO_BALL' || out.extraType === 'BYE' || out.shotType === 'LEAVE' || out.shotName === 'Leave' || isDefenseOrDotZero) {
    sim.phaseDuration = 0.48 / speedScale;
    const isDefense = out.shotType === 'DEFENSE' || out.shotName === 'Forward Defense';
    sim.ballStartX = STADIUM_GEOMETRY.batterCreaseX - 6;
    sim.ballStartY = sim.strikerY;
    if (isDefense) {
      sim.ballEndX = STADIUM_GEOMETRY.batterCreaseX - 74;
      sim.ballEndY = STADIUM_GEOMETRY.centerY + (sim.strikerHand === 'LHB' ? 24 : -24);
      sim.ballPeakZ = 6;
      sim.returnThrowOrigin = 'KEEPER';
      sim.returnThrowTarget = 'BOWLER';
      sim.keeperMode = 'TRACK_RISE';
      sim.bowlerMode = 'WATCH_PLAY';
    } else {
      sim.ballEndX = sim.keeperX - 6;
      sim.ballEndY =
        sim.keeperY +
        (out.umpireSignal === 'WIDE' ? (sim.strikerHand === 'LHB' ? -18 : 18) : 0);
      sim.ballPeakZ = 14;
      sim.keeperMode = 'GATHER';
      sim.keeperPoseProgress = 0;
      sim.returnThrowOrigin = 'KEEPER';
      sim.returnThrowTarget = 'BOWLER';
    }
    sim.ballVisible = true;
    sim.pendingSfx.push('dot');
    return;
  }

  if (out.isWicket) {
    if (out.dismissalType === 'BOWLED' || out.dismissalType === 'STUMPED') {
      sim.phaseDuration = 0.36 / speedScale;
      sim.ballVisible = false;
      sim.bowlerMode = 'CELEBRATE';
      sim.bowlerPoseProgress = 0;
      sim.strikerMode = 'WALK_OFF';
      sim.strikerPoseProgress = 0;
      sim.keeperMode = out.dismissalType === 'STUMPED' ? 'STUMPING' : 'CELEBRATE';
      sim.keeperPoseProgress = 0;
      return;
    }

    if (out.dismissalType === 'LBW') {
      sim.phaseDuration = 0.44 / speedScale;
      sim.ballStartX = STADIUM_GEOMETRY.batterCreaseX - 4;
      sim.ballStartY = STADIUM_GEOMETRY.centerY;
      sim.ballEndX = STADIUM_GEOMETRY.batterCreaseX - 28;
      sim.ballEndY = STADIUM_GEOMETRY.centerY + 24;
      sim.ballPeakZ = 10;
      sim.ballVisible = true;
      sim.bowlerMode = 'APPEAL';
      sim.bowlerPoseProgress = 0;
      sim.keeperMode = 'APPEAL';
      sim.keeperPoseProgress = 0;
      sim.appealTriggered = true;
      sim.pendingSfx.push('wicket');
      if (RENDER_CONFIG.enableCameraShake) {
        sim.shakeTimer = 0.22;
        sim.shakeIntensity = 5;
      }
      return;
    }

    if (out.dismissalType === 'RUN_OUT') {
      sim.phaseDuration = 0.58 / speedScale;
      const endX =
        STADIUM_GEOMETRY.centerX +
        Math.cos(out.shotAngleRad) * STADIUM_GEOMETRY.boundaryRx * 0.44;
      const endY =
        STADIUM_GEOMETRY.centerY +
        Math.sin(out.shotAngleRad) * STADIUM_GEOMETRY.boundaryRy * 0.44;
      sim.ballStartX = STADIUM_GEOMETRY.batterCreaseX - 6;
      sim.ballStartY = STADIUM_GEOMETRY.centerY;
      sim.ballEndX = endX;
      sim.ballEndY = endY;
      sim.ballPeakZ = 10;
      sim.ballVisible = true;
      assignNearestFielders(sim, endX, endY, false, true);
      sim.strikerMode = 'RUN_PITCH';
      sim.nonStrikerMode = 'RUN_PITCH';
      sim.strikerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
      sim.nonStrikerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
      sim.returnThrowOrigin = 'FIELDER';
      sim.returnThrowTarget = 'STUMPS';
      sim.pendingSfx.push('batCrack');
      return;
    }

    // CAUGHT
    sim.phaseDuration = 0.72 / speedScale;
    const distRatio = getOutcomeShotDistRatio(out);
    const desiredX =
      STADIUM_GEOMETRY.centerX +
      Math.cos(out.shotAngleRad) * STADIUM_GEOMETRY.boundaryRx * distRatio;
    const desiredY =
      STADIUM_GEOMETRY.centerY +
      Math.sin(out.shotAngleRad) * STADIUM_GEOMETRY.boundaryRy * distRatio;

    const { bestIdx } = assignNearestFielders(sim, desiredX, desiredY, true, false);
    const chaser = sim.fielders[bestIdx];
    const catchX = chaser ? chaser.x + (desiredX - chaser.x) * 0.48 : desiredX;
    const catchY = chaser ? chaser.y + (desiredY - chaser.y) * 0.48 : desiredY;
    if (chaser) {
      chaser.targetX = catchX;
      chaser.targetY = catchY;
      chaser.mode = 'CHASE';
      chaser.isChasing = true;
      chaser.anim = { currentAction: 'run', currentFrame: 0, timer: 0 };
    }

    sim.ballStartX = STADIUM_GEOMETRY.batterCreaseX - 6;
    sim.ballStartY = STADIUM_GEOMETRY.centerY;
    sim.ballEndX = catchX;
    sim.ballEndY = catchY;
    sim.ballPeakZ = 94;
    sim.ballVisible = true;
    sim.returnThrowOrigin = 'NONE';
    sim.pendingSfx.push('batCrack');
    return;
  }

  // SCORING SHOTS (or stroked 0)
  const distRatio = getOutcomeShotDistRatio(out);
  const endX =
    STADIUM_GEOMETRY.centerX +
    Math.cos(out.shotAngleRad) * STADIUM_GEOMETRY.boundaryRx * distRatio;
  const endY =
    STADIUM_GEOMETRY.centerY +
    Math.sin(out.shotAngleRad) * STADIUM_GEOMETRY.boundaryRy * distRatio;

  sim.ballStartX = STADIUM_GEOMETRY.batterCreaseX - 6;
  sim.ballStartY = STADIUM_GEOMETRY.centerY;
  sim.ballEndX = endX;
  sim.ballEndY = endY;
  sim.ballPeakZ = out.runs === 6 ? 135 : out.runs === 4 ? 20 : 16;
  sim.ballVisible = true;

  if (out.runs > 0) {
    sim.wagonTrails.push({
      endX,
      endY,
      runs: out.runs,
      isWicket: false,
      color: out.wagonColor,
    });
    if (sim.wagonTrails.length > 32) sim.wagonTrails.shift();
    sim.wagonWheelRays.push({
      angleRad: out.shotAngleRad,
      runs: out.runs,
      isWicket: false,
      isSix: out.runs === 6,
    });
    if (sim.wagonWheelRays.length > 36) sim.wagonWheelRays.shift();
  }

  const isBoundary = out.runs >= 4;
  sim.phaseDuration =
    (out.runs === 6
      ? 0.96
      : out.runs === 4
        ? 0.88
        : out.runs === 3
          ? 0.96
          : out.runs === 2
            ? 0.84
            : 0.7) / speedScale;

  assignNearestFielders(sim, endX, endY, false, !isBoundary);

  if (isBoundary) {
    sim.strikerMode = 'FOLLOW_THROUGH_HOLD';
    sim.strikerPoseProgress = 0;
    sim.nonStrikerMode = 'CALM_CREASE';
    sim.returnThrowOrigin = 'NONE';
    sim.pendingSfx.push('batCrack');
    if (out.runs === 6) {
      sim.pendingSfx.push('six');
      spawnConfetti(sim, endX, endY, ['#f5c542', '#14b8a6', '#fde68a', '#ffffff'], 32);
      if (RENDER_CONFIG.enableCameraShake) {
        sim.shakeTimer = 0.36;
        sim.shakeIntensity = 8;
      }
    } else {
      sim.pendingSfx.push('four');
      spawnConfetti(sim, endX, endY, ['#14b8a6', '#f5c542', '#6ee7b7'], 22);
      if (RENDER_CONFIG.enableCameraShake) {
        sim.shakeTimer = 0.22;
        sim.shakeIntensity = 5;
      }
    }
  } else if (out.runs >= 1) {
    sim.strikerMode = 'RUN_PITCH';
    sim.nonStrikerMode = 'RUN_PITCH';
    sim.strikerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
    sim.nonStrikerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
    sim.strikerStridePhase = 0;
    sim.nonStrikerStridePhase = 0;
    sim.returnThrowOrigin = 'FIELDER';
    sim.returnThrowTarget = out.runs % 2 === 1 ? 'KEEPER' : 'BOWLER';
    sim.pendingSfx.push('batCrack');
    sim.pendingSfx.push('run');
  } else {
    sim.strikerMode = 'FOLLOW_THROUGH_HOLD';
    sim.strikerPoseProgress = 0;
    sim.nonStrikerMode = 'CALM_CREASE';
    sim.returnThrowOrigin = 'FIELDER';
    sim.returnThrowTarget = 'BOWLER';
    sim.pendingSfx.push('batCrack');
    sim.pendingSfx.push('dot');
  }
}

function beginReturnThrowPhase(sim: StadiumSimState, speedScale: number) {
  sim.phase = 'RETURN_THROW';
  sim.phaseTimer = 0;
  sim.phaseDuration = (sim.relayPending ? 0.64 : 0.46) / speedScale;

  sim.strikerGroundingBat = false;
  sim.nonStrikerGroundingBat = false;
  if (sim.activeOutcome?.dismissalType !== 'RUN_OUT') {
    sim.strikerMode = 'GUARD';
    sim.nonStrikerMode = 'CALM_CREASE';
    sim.strikerAnim = {
      currentAction: getGuardActionForStance(sim.strikerStance, false),
      currentFrame: 0,
      timer: 0,
    };
    sim.nonStrikerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    sim.strikerFacingRight =
      sim.cameraAngle === 'BROADCAST' ? sim.strikerHand !== 'LHB' : false;
    sim.nonStrikerFacingRight =
      sim.cameraAngle === 'BROADCAST' ? sim.nonStrikerHand !== 'LHB' : true;
  }

  sim.fielders.forEach((f, idx) => {
    f.isJumping = false;
    if (idx === sim.chaserIndex && sim.returnThrowOrigin === 'FIELDER') {
      f.mode = 'THROW';
      f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
      f.poseProgress = 0;
    } else if (idx === sim.backupIndex && sim.relayPending) {
      f.mode = 'BACKUP';
      f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
      f.poseProgress = 0;
    } else {
      f.isChasing = false;
      f.mode = 'READY';
      f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    }
  });

  if (sim.returnThrowOrigin === 'KEEPER') {
    sim.relayPending = false;
    sim.keeperMode = 'THROW_RETURN';
    sim.keeperAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    sim.keeperPoseProgress = 0;
    sim.keeperHasBall = false;
    sim.bowlerMode = 'WATCH_PLAY';
    sim.bowlerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    sim.ballStartX = sim.keeperX;
    sim.ballStartY = sim.keeperY;
    sim.ballEndX = sim.bowlerX;
    sim.ballEndY = sim.bowlerY;
    sim.ballPeakZ = 42;
    sim.ballVisible = true;
    sim.ballTrail = [];
  } else if (sim.returnThrowOrigin === 'FIELDER' && sim.chaserIndex >= 0) {
    const chaser = sim.fielders[sim.chaserIndex];
    chaser.mode = 'THROW';
    chaser.hasBall = false;
    sim.ballStartX = chaser.x;
    sim.ballStartY = chaser.y;
    if (sim.returnThrowTarget === 'STUMPS') {
      sim.ballEndX = STADIUM_GEOMETRY.rightWicketX;
      sim.ballEndY = STADIUM_GEOMETRY.centerY + 4;
      sim.ballPeakZ = 22;
    } else if (sim.returnThrowTarget === 'BOWLER') {
      sim.ballEndX = sim.bowlerX;
      sim.ballEndY = sim.bowlerY;
      sim.ballPeakZ = 34;
    } else {
      sim.ballEndX = sim.keeperX - 6;
      sim.ballEndY = sim.keeperY;
      sim.ballPeakZ = 32;
      sim.keeperMode = 'TRACK_RISE';
    }
    sim.ballVisible = true;
    sim.ballTrail = [];
  }
}

function beginSignalAndCelebratePhase(sim: StadiumSimState, speedScale: number) {
  const out = sim.activeOutcome;
  sim.phase = 'SIGNAL_AND_CELEBRATE';
  sim.phaseTimer = 0;
  sim.ballVisible = false;
  sim.signalTriggered = false;

  sim.fielders.forEach((f) => {
    f.mode = 'READY';
    f.isChasing = false;
    f.isJumping = false;
    f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  });
  sim.keeperAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  sim.bowlerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  sim.strikerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  sim.nonStrikerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };

  const hasMilestone = Boolean(sim.milestoneCelebration && !out?.isWicket);
  const hasSignal = Boolean(out && out.umpireSignal !== 'NONE');
  const isWicket = Boolean(out?.isWicket);

  if (!hasMilestone && !hasSignal && !isWicket) {
    sim.phaseDuration = 0.16 / speedScale;
    return;
  }

  sim.phaseDuration = (hasMilestone ? 0.92 : isWicket ? 0.88 : 0.64) / speedScale;

  if (out && out.umpireSignal !== 'NONE' && out.dismissalType !== 'LBW') {
    triggerUmpireSignal(sim, out.umpireSignal);
    sim.signalTriggered = true;
  }

  if (isWicket && out) {
    sim.strikerMode = 'WALK_OFF';
    sim.strikerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
    sim.strikerPoseProgress = 0;

    if (out.dismissalType === 'CAUGHT' && sim.chaserIndex >= 0) {
      const catcher = sim.fielders[sim.chaserIndex];
      catcher.mode = 'CELEBRATE';
      catcher.isJumping = true;
      catcher.anim = { currentAction: 'jump', currentFrame: 0, timer: 0 };
      catcher.poseProgress = 0;
      catcher.hasBall = false;
      sim.ballVisible = true;
      sim.ballStartX = catcher.x;
      sim.ballStartY = catcher.y;
      sim.ballEndX = catcher.x;
      sim.ballEndY = catcher.y;
      sim.ballPeakZ = 62;
      sim.pendingSfx.push('wicket');
    } else if (out.dismissalType !== 'LBW') {
      sim.bowlerMode = 'CELEBRATE';
      sim.bowlerAnim = { currentAction: 'jump', currentFrame: 0, timer: 0 };
      sim.keeperMode = 'CELEBRATE';
    }
  } else if (hasMilestone) {
    sim.strikerMode = 'MILESTONE_SALUTE';
    sim.strikerPoseProgress = 0;
    sim.nonStrikerMode = 'APPLAUD';
    sim.nonStrikerPoseProgress = 0;
    sim.bannerText =
      sim.milestoneCelebration === '100'
        ? 'CENTURY! 100* — BAT RAISED!'
        : 'HALF-CENTURY! 50* — SALUTE!';
    sim.bannerTone = 'gold';
    sim.bannerTimer = 1.6;
    spawnConfetti(
      sim,
      sim.strikerX,
      sim.strikerY - 24,
      ['#f5c542', '#fde68a', '#ffffff', sim.battingKit.primary],
      28,
    );
  }
}

export function updateStadiumSim(
  sim: StadiumSimState,
  sprites: StadiumSpritePack,
  dt: number,
): void {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  sim.ambientTime += safeDt;
  const speedScale = Math.max(0.55, RENDER_CONFIG.deliveryAnimSpeed);

  const batterRenderer = sim.playerIsBatting ? sprites.batterHome : sprites.batterRival;
  const bowlerRenderer = sim.playerIsBatting ? sprites.bowlerRival : sprites.bowlerHome;
  const fielderRenderer = sim.playerIsBatting ? sprites.fielderRival : sprites.fielderHome;

  updateCameraTarget(sim, safeDt);

  if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - safeDt);
  if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - safeDt);
  if (sim.batSwingArcTimer > 0) {
    sim.batSwingArcTimer = Math.max(0, sim.batSwingArcTimer - safeDt);
  }

  // Weather rain updates
  const weatherProf = WEATHER_PROFILES_2D[sim.weatherCondition] || WEATHER_PROFILES_2D.SUNNY;
  const rainLevel = weatherProf.rainOpacity;
  if (rainLevel > 0) {
    const activeCount = Math.floor(sim.rainDrops.length * Math.min(1, rainLevel * 1.15));
    for (let i = 0; i < activeCount; i++) {
      const d = sim.rainDrops[i];
      d.x -= d.speed * 0.22 * safeDt;
      d.y += d.speed * safeDt;
      if (d.y > 768) {
        if (Math.random() < 0.22) {
          sim.rainSplashes.push({
            x: d.x,
            y: 120 + Math.random() * 540,
            r: 2,
            alpha: 0.65,
          });
          if (sim.rainSplashes.length > 36) sim.rainSplashes.shift();
        }
        d.y = -20;
        d.x = Math.random() * 1500;
      }
    }
  }
  for (let i = sim.rainSplashes.length - 1; i >= 0; i--) {
    const sp = sim.rainSplashes[i];
    sp.r += safeDt * 18;
    sp.alpha -= safeDt * 1.6;
    if (sp.alpha <= 0) sim.rainSplashes.splice(i, 1);
  }

  // Controlled Umpire signal animation
  [sim.mainUmpire, sim.squareLegUmpire].forEach((ump) => {
    if (ump.signalTimer > 0 && ump.signal !== 'NONE') {
      ump.signalTimer = Math.max(0, ump.signalTimer - safeDt);
      ump.signalProgress = Math.min(1, ump.signalProgress + safeDt * 3.8);
      if (ump.anim.currentAction !== 'attack') {
        ump.anim = { currentAction: 'attack', currentFrame: 0, timer: 0 };
      } else if (ump.anim.currentFrame < UMPIRE_SIGNAL_PEAK_FRAME) {
        const next = sprites.umpire.getNextState(ump.anim, safeDt);
        ump.anim = {
          ...next,
          currentFrame: Math.min(UMPIRE_SIGNAL_PEAK_FRAME, next.currentFrame),
        };
      }
      if (ump.signalTimer === 0) {
        ump.signal = 'NONE';
        ump.signalProgress = 0;
        ump.anim = { currentAction: 'idle', currentFrame: UMPIRE_UPRIGHT_IDLE_FRAME, timer: 0 };
      }
    } else {
      ump.anim = { currentAction: 'idle', currentFrame: UMPIRE_UPRIGHT_IDLE_FRAME, timer: 0 };
    }
  });

  // Particles
  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const p = sim.particles[i];
    p.life += safeDt;
    if (p.life >= p.maxLife) {
      sim.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * safeDt;
    p.x += p.vx * safeDt;
    p.y += p.vy * safeDt;
    p.rot += p.vRot * safeDt;
    p.alpha = Math.max(0, 1 - p.life / p.maxLife);
  }

  // Fade ball trail
  for (let i = sim.ballTrail.length - 1; i >= 0; i--) {
    sim.ballTrail[i].alpha -= safeDt * 2.1;
    if (sim.ballTrail[i].alpha <= 0) sim.ballTrail.splice(i, 1);
  }

  // Outfielders pursuit / backup / slide / jump / look target
  sim.fielders.forEach((f) => {
    if (f.mode === 'CHASE' || f.mode === 'BACKUP') {
      const maxSpd = (f.mode === 'CHASE' ? 318 : 238) * speedScale;
      const dx = f.targetX - f.x;
      const dy = f.targetY - f.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3.5) {
        const approachScale = dist < 34 ? 0.45 + 0.55 * (dist / 34) : 1;
        const desiredVx = (dx / dist) * maxSpd * approachScale;
        const desiredVy = (dy / dist) * maxSpd * approachScale;
        const accel = Math.min(1, safeDt * 13.5);
        f.vx += (desiredVx - f.vx) * accel;
        f.vy += (desiredVy - f.vy) * accel;
        const stepX = f.vx * safeDt;
        const stepY = f.vy * safeDt;
        if (Math.hypot(stepX, stepY) >= dist) {
          f.x = f.targetX;
          f.y = f.targetY;
          f.vx = 0;
          f.vy = 0;
        } else {
          f.x += stepX;
          f.y += stepY;
        }
        f.stridePhase += safeDt * (f.mode === 'CHASE' ? 11.5 : 8.8);
        if (f.anim.currentAction !== 'run') {
          f.anim = { currentAction: 'run', currentFrame: 0, timer: 0 };
        }
        f.anim = fielderRenderer.getNextState(
          f.anim,
          safeDt * (f.mode === 'CHASE' ? 1.15 : 0.92),
        );
      } else {
        f.vx *= 0.55;
        f.vy *= 0.55;
        f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
      }
    } else if (f.mode === 'SLIDE_STOP') {
      f.poseProgress = Math.min(1, f.poseProgress + safeDt * 3.2);
      const slideSpd = Math.max(0, 1 - f.poseProgress) * 145 * speedScale;
      const dx = f.targetX - f.x;
      const dy = f.targetY - f.y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        f.x += (dx / d) * Math.min(d, slideSpd * safeDt);
        f.y += (dy / d) * Math.min(d, slideSpd * safeDt);
      }
      if (Math.random() < 0.45) spawnDust(sim, f.x, f.y + 4, 1, false);
      f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    } else if (f.anim.currentAction === 'jump') {
      const next = fielderRenderer.getNextState(f.anim, safeDt * 1.15);
      if (next.currentFrame >= 15) {
        f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
        f.isJumping = false;
      } else {
        f.anim = next;
      }
    } else if (f.anim.currentAction === 'run' && f.mode === 'WALK_IN') {
      f.anim = fielderRenderer.getNextState(f.anim, safeDt * 0.85);
    } else {
      f.vx = 0;
      f.vy = 0;
      f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    }

    const look = getFielderLookTarget(sim, f);
    f.facingRight = computeScreenFacing(sim, f.x, f.y, look.x, look.y, f.facingRight, 5);
  });

  // Bowler facing
  if (sim.phase === 'READY' || sim.phase === 'RUNUP' || sim.phase === 'RELEASE') {
    sim.bowlerFacingRight = true;
  } else if (
    sim.phase === 'BALL_FLIGHT' ||
    sim.phase === 'FIELDING_AND_RUNNING' ||
    sim.phase === 'RETURN_THROW'
  ) {
    sim.bowlerFacingRight = computeScreenFacing(
      sim,
      sim.bowlerX,
      sim.bowlerY,
      sim.ballX,
      sim.ballY,
      sim.bowlerFacingRight,
      14,
    );
  } else {
    sim.bowlerFacingRight = true;
  }

  // Striker spritesheet frames
  if (sim.strikerAnim.currentAction === 'attack') {
    if (sim.strikerMode === 'FOLLOW_THROUGH_HOLD') {
      sim.strikerAnim = { currentAction: 'attack', currentFrame: 11, timer: 0 };
    } else {
      const next = batterRenderer.getNextState(sim.strikerAnim, safeDt);
      if (next.currentFrame >= 15) {
        sim.strikerAnim = {
          currentAction: getGuardActionForStance(sim.strikerStance, false),
          currentFrame: 0,
          timer: 0,
        };
      } else {
        sim.strikerAnim = next;
      }
    }
  } else if (sim.strikerAnim.currentAction === 'run') {
    const runRate = sim.strikerMode === 'WALK_OFF' ? 0.45 : 1.0;
    sim.strikerAnim = batterRenderer.getNextState(sim.strikerAnim, safeDt * runRate);
  } else if (sim.strikerMode === 'GUARD' || sim.strikerMode === 'BACKLIFT') {
    sim.strikerAnim = {
      currentAction: getGuardActionForStance(sim.strikerStance, sim.strikerMode === 'BACKLIFT'),
      currentFrame: 0,
      timer: 0,
    };
  } else if (sim.strikerMode === 'MILESTONE_SALUTE') {
    sim.strikerAnim = { currentAction: 'highBacklift', currentFrame: 0, timer: 0 };
  } else {
    sim.strikerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  }

  // Non-Striker frames
  if (sim.nonStrikerAnim.currentAction === 'run') {
    const runRate = sim.nonStrikerMode === 'BACKING_UP' ? 0.6 : 1.0;
    sim.nonStrikerAnim = batterRenderer.getNextState(sim.nonStrikerAnim, safeDt * runRate);
  } else {
    sim.nonStrikerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  }

  // Bowler frames
  if (sim.bowlerAnim.currentAction === 'run') {
    const baseRate =
      sim.bowlerCategory === 'Fast' ? 1.25 : sim.bowlerCategory === 'Spin' ? 0.78 : 1.0;
    const rate =
      sim.bowlerMode === 'FOLLOW_THROUGH'
        ? Math.max(0.35, baseRate * (1 - sim.bowlerPoseProgress * 0.65))
        : baseRate;
    sim.bowlerAnim = bowlerRenderer.getNextState(sim.bowlerAnim, safeDt * rate);
  } else if (sim.bowlerAnim.currentAction === 'bowl') {
    const next = bowlerRenderer.getNextState(sim.bowlerAnim, safeDt * 1.15);
    sim.bowlerAnim =
      next.currentFrame >= 14 ? { currentAction: 'bowl', currentFrame: 14, timer: 0 } : next;
  } else if (sim.bowlerAnim.currentAction === 'jump') {
    const next = bowlerRenderer.getNextState(sim.bowlerAnim, safeDt * 1.15);
    if (next.currentFrame >= 15) {
      sim.bowlerAnim =
        sim.bowlerMode === 'FOLLOW_THROUGH'
          ? { currentAction: 'run', currentFrame: 2, timer: 0 }
          : { currentAction: 'idle', currentFrame: 0, timer: 0 };
    } else {
      sim.bowlerAnim = next;
    }
  } else {
    sim.bowlerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  }

  // Keeper frames
  if (sim.keeperAnim.currentAction === 'jump') {
    const next = fielderRenderer.getNextState(sim.keeperAnim, safeDt);
    sim.keeperAnim =
      next.currentFrame >= 15 ? { currentAction: 'idle', currentFrame: 0, timer: 0 } : next;
  } else {
    sim.keeperAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
  }

  // ============================================================================
  // 9-PHASE DELIVERY STATE MACHINE
  // ============================================================================
  if (sim.phase === 'READY') return;

  if (sim.phase === 'RUNUP') {
    sim.phaseTimer += safeDt;
    const t = Math.min(1, sim.phaseTimer / Math.max(0.05, sim.phaseDuration));
    const runGeo = getBowlerRunupGeometry(sim.bowlerArm, sim.bowlerCategory, sim.bowlingSide);

    const easeIn = t * t * (2.6 - 1.6 * t);
    sim.bowlerX =
      runGeo.markX + (STADIUM_GEOMETRY.bowlerReleaseX - 16 - runGeo.markX) * easeIn;
    sim.bowlerY = runGeo.releaseY;
    sim.bowlerStridePhase = t * (sim.bowlerCategory === 'Fast' ? 14 : 7);
    if (Math.random() < (sim.bowlerCategory === 'Fast' ? 0.38 : 0.16)) {
      spawnDust(sim, sim.bowlerX - 6, sim.bowlerY + 4, 1);
    }

    const walkDur = Math.min(0.32, sim.phaseDuration * 0.65);
    const walkT = Math.min(1, sim.phaseTimer / Math.max(0.05, walkDur));
    const stillWalkingIn = sim.phaseTimer < walkDur;
    sim.fielders.forEach((f) => {
      f.x = f.homeX + (f.walkInX - f.homeX) * walkT;
      f.y = f.homeY + (f.walkInY - f.homeY) * walkT;
      if (stillWalkingIn) {
        f.mode = 'WALK_IN';
      } else {
        f.mode = 'CROUCH';
        f.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
      }
      f.facingRight = computeScreenFacing(
        sim,
        f.x,
        f.y,
        sim.strikerX,
        sim.strikerY,
        f.facingRight,
        5,
      );
    });

    sim.nonStrikerX = STADIUM_GEOMETRY.nonStrikerCreaseX + walkT * 18;
    if (!stillWalkingIn) {
      sim.nonStrikerMode = 'CALM_CREASE';
      sim.nonStrikerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    }

    sim.strikerMode = 'BACKLIFT';
    sim.strikerPoseProgress = Math.min(1, t * 1.25);

    if (t >= 1) {
      sim.phase = 'RELEASE';
      sim.phaseTimer = 0;
      sim.phaseDuration = (sim.bowlerCategory === 'Fast' ? 0.38 : 0.34) / speedScale;
      sim.bowlerMode = 'DELIVERY_RELEASE';
      sim.bowlerAnim = { currentAction: 'bowl', currentFrame: 2, timer: 0 };
      sim.bowlerPoseProgress = 0;
      sim.bowlerArmProgress = 0;
    }
    return;
  }

  if (sim.phase === 'RELEASE') {
    sim.phaseTimer += safeDt;
    const t = Math.min(1, sim.phaseTimer / Math.max(0.04, sim.phaseDuration));
    sim.bowlerPoseProgress = t;
    sim.bowlerArmProgress = t;
    sim.bowlerX = STADIUM_GEOMETRY.bowlerReleaseX - 16 + t * 18;

    if (t >= 1) {
      const runGeo = getBowlerRunupGeometry(sim.bowlerArm, sim.bowlerCategory, sim.bowlingSide);
      sim.phase = 'BALL_FLIGHT';
      sim.phaseTimer = 0;
      sim.phaseDuration = runGeo.bowlSec / speedScale;
      sim.bowlerMode = 'FOLLOW_THROUGH';
      sim.bowlerAnim = { currentAction: 'run', currentFrame: 0, timer: 0 };
      sim.bowlerPoseProgress = 0;
      sim.bowlerArmProgress = 1;
      sim.bowlerHasBall = false;
      spawnDust(sim, sim.bowlerX + 4, sim.bowlerY + 4, 4);

      sim.ballVisible = true;
      const armOffsetY = sim.bowlerArm === 'Left-Arm' ? -7 : 7;
      sim.ballStartX = sim.bowlerX + 10;
      sim.ballStartY = runGeo.releaseY + armOffsetY;
      const bRatio =
        sim.activeOutcome?.bounceNormX ??
        sim.targetDelivery?.pitchTargetRatio ??
        sim.targetDelivery?.bounceDistFrac ??
        0.72;
      const bY = (sim.activeOutcome?.bounceNormY ?? 0) * 14;
      sim.ballBounceX =
        STADIUM_GEOMETRY.leftWicketX +
        (STADIUM_GEOMETRY.batterCreaseX - STADIUM_GEOMETRY.leftWicketX) * bRatio;
      sim.ballBounceY = STADIUM_GEOMETRY.centerY + bY;
      sim.ballEndX = STADIUM_GEOMETRY.batterCreaseX - 6;

      const seamVisualScale = 0.7 + (sim.pitchTelemetry.seamSwing / 100) * 0.9;
      const spinVisualScale = 0.65 + (sim.pitchTelemetry.spinTurn / 100) * 0.95;
      const swingShift = (sim.activeOutcome?.swingCurve ?? 0) * 13 * seamVisualScale;
      const spinTurnShift =
        (sim.activeOutcome?.spinTurn ?? 0) *
        (sim.bowlerCategory === 'Spin' ? 27 * spinVisualScale : 10 * seamVisualScale);
      sim.ballEndY =
        STADIUM_GEOMETRY.centerY + bY * 0.45 + swingShift * 0.55 + spinTurnShift;

      const basePeakZ = sim.targetDelivery?.arcHeight ?? 24;
      sim.ballPeakZ =
        sim.bowlerCategory === 'Spin'
          ? Math.max(44, basePeakZ + 12)
          : sim.bowlerCategory === 'Fast'
            ? Math.max(12, basePeakZ * 0.78)
            : basePeakZ;
      sim.ballX = sim.ballStartX;
      sim.ballY = sim.ballStartY;
      sim.ballZ = sim.bowlerCategory === 'Fast' ? 46 : 42;

      if (sim.activeOutcome) {
        const bCol = sim.activeOutcome.isWicket
          ? '#fb7185'
          : sim.activeOutcome.runs >= 4
            ? '#f5c542'
            : sim.bowlerCategory === 'Spin'
              ? '#c084fc'
              : '#2dd4bf';
        sim.pitchBounceHistory.push({
          normX: bRatio,
          normY: sim.activeOutcome.bounceNormY ?? 0,
          swingCurve: sim.activeOutcome.swingCurve ?? 0,
          spinTurn: sim.activeOutcome.spinTurn ?? 0,
          color: bCol,
        });
        if (sim.pitchBounceHistory.length > 10) sim.pitchBounceHistory.shift();
      }
    }
    return;
  }

  if (sim.phase === 'BALL_FLIGHT') {
    sim.phaseTimer += safeDt;
    const t = Math.min(1, sim.phaseTimer / Math.max(0.05, sim.phaseDuration));

    const runGeo = getBowlerRunupGeometry(sim.bowlerArm, sim.bowlerCategory, sim.bowlingSide);
    const followDist = sim.bowlerCategory === 'Fast' ? 36 : sim.bowlerCategory === 'Spin' ? 14 : 26;
    const sideShift =
      (runGeo.releaseY >= STADIUM_GEOMETRY.centerY ? 1 : -1) *
      (sim.bowlerCategory === 'Fast' ? 12 : 6);
    const decelT = 1 - Math.pow(1 - t, 2.2);
    sim.bowlerPoseProgress = t;
    sim.bowlerArmProgress = Math.min(1.6, 1 + t * 0.6);
    sim.bowlerX = STADIUM_GEOMETRY.bowlerReleaseX + 2 + decelT * followDist;
    sim.bowlerY = runGeo.releaseY + decelT * sideShift;
    if (t > 0.78 && sim.bowlerAnim.currentAction === 'run') {
      sim.bowlerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
    }

    const bounceT = sim.bowlerCategory === 'Spin' ? 0.62 : 0.66;
    const swingAmp =
      (sim.activeOutcome?.swingCurve ?? sim.targetDelivery?.swingCurve ?? 0) *
      (sim.bowlerCategory === 'Spin' ? 7 : 15);
    if (t <= bounceT) {
      const subT = t / bounceT;
      sim.ballX = sim.ballStartX + (sim.ballBounceX - sim.ballStartX) * subT;
      sim.ballY =
        sim.ballStartY +
        (sim.ballBounceY - sim.ballStartY) * subT +
        Math.sin(subT * Math.PI) * swingAmp * 0.6;
      const arc = Math.sin(subT * Math.PI) * sim.ballPeakZ;
      sim.ballZ = Math.max(2, (1 - subT) * 36 + arc);
    } else {
      if (!sim.bouncedTriggered) {
        sim.bouncedTriggered = true;
        const isDustySurface =
          sim.pitch === 'DUSTY_SPINNER' ||
          sim.pitch === 'CRACKED_WORN' ||
          sim.pitchTelemetry.pitchWear >= 40;
        const dustCount = isDustySurface
          ? sim.bowlerCategory === 'Spin'
            ? 12
            : 9
          : sim.bowlerCategory === 'Spin'
            ? 7
            : 5;
        spawnDust(sim, sim.ballBounceX, sim.ballBounceY, dustCount, isDustySurface);
      }
      const subT = (t - bounceT) / (1 - bounceT);
      sim.ballX = sim.ballBounceX + (sim.ballEndX - sim.ballBounceX) * subT;
      sim.ballY =
        sim.ballBounceY +
        (sim.ballEndY - sim.ballBounceY) * Math.pow(subT, 0.82) +
        Math.sin(subT * Math.PI) * swingAmp * 0.35;
      const baseBounceRise =
        sim.bowlerCategory === 'Fast' ? 25 : sim.bowlerCategory === 'Spin' ? 20 : 19;
      const bounceMult =
        sim.activeOutcome?.bounceHeightMult ?? sim.pitchTelemetry.bounceHeightMult ?? 1.0;
      const isKeptLow = Boolean(sim.activeOutcome?.keptLow);
      const bounceRise = Math.max(
        6,
        baseBounceRise * bounceMult * (isKeptLow ? 0.58 : 1.0),
      );
      const skidFloor =
        isKeptLow || sim.pitch === 'DEAD_SLOW' || sim.pitchTelemetry.dewFactor >= 50 ? 3 : 6;
      sim.ballZ = Math.sin(subT * Math.PI * 0.85) * bounceRise + skidFloor;
    }

    sim.ballSpinAngle += safeDt * 24;
    sim.ballTrail.push({ x: sim.ballX, y: sim.ballY, z: sim.ballZ, alpha: 0.7 });

    sim.keeperMode = 'TRACK_RISE';
    sim.keeperPoseProgress = Math.max(0, (t - 0.45) / 0.55);
    const desiredKeeperY = Math.max(
      STADIUM_GEOMETRY.centerY - 26,
      Math.min(STADIUM_GEOMETRY.centerY + 26, sim.ballEndY),
    );
    sim.keeperY += (desiredKeeperY - sim.keeperY) * Math.min(1, safeDt * 8);

    const out = sim.activeOutcome;
    const isLeaveOrExtra =
      out?.shotType === 'LEAVE' || out?.shotName === 'Leave' || out?.shotType === 'EXTRA';
    if (t >= 0.74 && !isLeaveOrExtra && sim.strikerMode !== 'SHOT') {
      sim.strikerMode = 'SHOT';
      sim.strikerAnim = { currentAction: 'attack', currentFrame: 0, timer: 0 };
      sim.strikerPoseProgress = 0;
    }

    if (t >= 1) {
      sim.phase = 'SHOT_IMPACT';
      sim.phaseTimer = 0;
      sim.phaseDuration =
        (out?.isWicket &&
        (out.dismissalType === 'BOWLED' || out.dismissalType === 'STUMPED')
          ? 0.16
          : 0.12) / speedScale;

      if (!isLeaveOrExtra) {
        sim.batSwingArcTimer = 0.24;
        sim.batSwingArcType = out?.shotSwingArc ?? 'DRIVE';
      }

      if (
        out?.isWicket &&
        (out.dismissalType === 'BOWLED' || out.dismissalType === 'STUMPED')
      ) {
        sim.rightWicketBroken = true;
        if (out.dismissalType === 'STUMPED') {
          sim.keeperMode = 'STUMPING';
          sim.keeperPoseProgress = 0;
        }
        spawnBails(sim, STADIUM_GEOMETRY.rightWicketX, STADIUM_GEOMETRY.centerY + 6);
        sim.pendingSfx.push('wicket');
        if (RENDER_CONFIG.enableCameraShake) {
          sim.shakeTimer = 0.34;
          sim.shakeIntensity = 8.5;
        }
      }
    }
    return;
  }

  if (sim.phase === 'SHOT_IMPACT') {
    sim.phaseTimer += safeDt;
    const t = Math.min(1, sim.phaseTimer / Math.max(0.04, sim.phaseDuration));
    if (sim.strikerMode === 'SHOT') sim.strikerPoseProgress = 0.65 + t * 0.35;
    if (sim.keeperMode === 'STUMPING') sim.keeperPoseProgress = t;
    if (t >= 1) {
      sim.bowlerMode = 'WATCH_PLAY';
      sim.bowlerAnim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
      beginFieldingAndRunningPhase(sim, speedScale);
    }
    return;
  }

  if (sim.phase === 'FIELDING_AND_RUNNING') {
    sim.phaseTimer += safeDt;
    const t = Math.min(1, sim.phaseTimer / Math.max(0.05, sim.phaseDuration));
    const out = sim.activeOutcome;

    if (sim.strikerMode === 'FOLLOW_THROUGH_HOLD') {
      sim.strikerPoseProgress = Math.min(1, sim.strikerPoseProgress + safeDt * 2.5);
    } else if (sim.strikerMode === 'WALK_OFF') {
      sim.strikerPoseProgress = Math.min(1, t);
    }

    if (sim.bowlerMode === 'APPEAL') {
      sim.bowlerPoseProgress = Math.min(1, t * 2);
      sim.keeperPoseProgress = Math.min(1, t * 2);
    }

    if (sim.ballVisible && out) {
      const isLofted =
        out.runs === 6 ||
        out.shotType === 'LOFTED' ||
        out.lofted ||
        (out.isWicket && out.dismissalType === 'CAUGHT');
      const ease = isLofted ? t : 1 - Math.pow(1 - t, 1.9);
      sim.ballX = sim.ballStartX + (sim.ballEndX - sim.ballStartX) * ease;
      sim.ballY = sim.ballStartY + (sim.ballEndY - sim.ballStartY) * ease;

      if (isLofted) {
        sim.ballZ = Math.max(4, Math.sin(t * Math.PI) * sim.ballPeakZ + 6);
      } else {
        const bounceFreq = Math.max(1.5, (out.groundBounces ?? 2) * 1.1);
        const bounces = Math.abs(Math.sin(t * Math.PI * bounceFreq));
        sim.ballZ = Math.max(2, bounces * (1 - t) * 20 + 2);
      }
      sim.ballSpinAngle += safeDt * 28;
      sim.ballTrail.push({
        x: sim.ballX,
        y: sim.ballY,
        z: sim.ballZ,
        alpha: out.runs >= 4 ? 0.92 : 0.62,
      });

      if (sim.chaserIndex >= 0) {
        const chaser = sim.fielders[sim.chaserIndex];
        if (chaser) {
          if (out.isWicket && out.dismissalType === 'CAUGHT' && t > 0.68) {
            if (chaser.mode !== 'CATCH_DIVE') {
              chaser.mode = 'CATCH_DIVE';
              chaser.isJumping = true;
              chaser.anim = { currentAction: 'jump', currentFrame: 0, timer: 0 };
            }
            chaser.poseProgress = (t - 0.68) / 0.32;
            if (t > 0.94) chaser.hasBall = true;
          } else if (out.runs === 4 && t > 0.66) {
            if (chaser.mode !== 'SLIDE_STOP') {
              chaser.mode = 'SLIDE_STOP';
              chaser.poseProgress = 0;
            }
          } else if (out.runs >= 6 && t > 0.72) {
            chaser.mode = 'DISAPPOINTED';
            chaser.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
            chaser.poseProgress = (t - 0.72) / 0.28;
          } else if (!out.isWicket && out.runs >= 1 && out.runs <= 3 && t > 0.78) {
            chaser.mode = 'GATHER';
            chaser.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
            chaser.poseProgress = (t - 0.78) / 0.22;
            if (t > 0.92) chaser.hasBall = true;
          } else if (out.dismissalType === 'RUN_OUT' && t > 0.74) {
            chaser.mode = 'GATHER';
            chaser.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
            chaser.poseProgress = (t - 0.74) / 0.26;
            if (t > 0.92) chaser.hasBall = true;
          } else if (!out.isWicket && out.runs === 0 && t > 0.78) {
            chaser.mode = 'GATHER';
            chaser.anim = { currentAction: 'idle', currentFrame: 0, timer: 0 };
            chaser.poseProgress = (t - 0.78) / 0.22;
            if (t > 0.92) chaser.hasBall = true;
          }
        }
      }

      if (sim.keeperMode === 'GATHER') {
        sim.keeperPoseProgress = t;
        if (t > 0.85) sim.keeperHasBall = true;
      }
    }

    if (
      out &&
      ((!out.isWicket && out.runs >= 1 && out.runs <= 3 && out.extraType === 'NONE') ||
        out.dismissalType === 'RUN_OUT')
    ) {
      const legs = out.dismissalType === 'RUN_OUT' ? 1 : out.runs;
      const progress = t * legs;
      const legIdx = Math.min(legs - 1, Math.floor(progress));
      const legT = progress - legIdx;
      const evenLeg = legIdx % 2 === 0;
      const leftX = STADIUM_GEOMETRY.nonStrikerCreaseX;
      const rightX = STADIUM_GEOMETRY.batterCreaseX;
      const cy = STADIUM_GEOMETRY.centerY;

      sim.strikerX = evenLeg ? rightX + (leftX - rightX) * legT : leftX + (rightX - leftX) * legT;
      sim.strikerY = cy + 12;
      sim.strikerFacingRight = !evenLeg;
      sim.strikerGroundingBat = legT > 0.82;

      sim.nonStrikerX = evenLeg
        ? leftX + (rightX - leftX) * legT
        : rightX + (leftX - rightX) * legT;
      sim.nonStrikerY = cy - 12;
      sim.nonStrikerFacingRight = evenLeg;
      sim.nonStrikerGroundingBat = legT > 0.82;
    }

    if (t >= 1) {
      if (sim.returnThrowOrigin !== 'NONE') {
        beginReturnThrowPhase(sim, speedScale);
      } else {
        beginSignalAndCelebratePhase(sim, speedScale);
      }
    }
    return;
  }

  if (sim.phase === 'RETURN_THROW') {
    sim.phaseTimer += safeDt;
    const t = Math.min(1, sim.phaseTimer / Math.max(0.05, sim.phaseDuration));

    if (sim.returnThrowOrigin === 'KEEPER') {
      sim.keeperPoseProgress = t;
    } else if (sim.returnThrowOrigin === 'FIELDER' && sim.chaserIndex >= 0) {
      sim.fielders[sim.chaserIndex].poseProgress = Math.min(1, t * 2);
      if (sim.relayPending && sim.backupIndex >= 0 && t > 0.42) {
        sim.fielders[sim.backupIndex].poseProgress = Math.min(1, (t - 0.42) / 0.58);
      }
    }

    const throwT = Math.max(0, (t - 0.1) / 0.9);
    sim.ballVisible = throwT > 0;
    if (throwT > 0) {
      if (sim.relayPending && sim.backupIndex >= 0) {
        const relayF = sim.fielders[sim.backupIndex];
        if (throwT < 0.48) {
          const subT = throwT / 0.48;
          sim.ballX = sim.ballStartX + (relayF.x - sim.ballStartX) * subT;
          sim.ballY = sim.ballStartY + (relayF.y - sim.ballStartY) * subT;
          sim.ballZ = Math.max(10, Math.sin(subT * Math.PI) * 28 + 14);
        } else {
          const subT = (throwT - 0.48) / 0.52;
          sim.ballX = relayF.x + (sim.ballEndX - relayF.x) * subT;
          sim.ballY = relayF.y + (sim.ballEndY - relayF.y) * subT;
          sim.ballZ = Math.max(8, Math.sin(subT * Math.PI) * 24 + 14);
        }
      } else {
        sim.ballX = sim.ballStartX + (sim.ballEndX - sim.ballStartX) * throwT;
        sim.ballY = sim.ballStartY + (sim.ballEndY - sim.ballStartY) * throwT;
        sim.ballZ = Math.max(8, Math.sin(throwT * Math.PI) * sim.ballPeakZ + 14);
      }
      sim.ballSpinAngle += safeDt * 20;
      sim.ballTrail.push({ x: sim.ballX, y: sim.ballY, z: sim.ballZ, alpha: 0.45 });
    }

    if (t >= 1) {
      sim.ballVisible = false;
      sim.relayPending = false;
      if (sim.returnThrowTarget === 'STUMPS') {
        sim.rightWicketBroken = true;
        spawnBails(sim, STADIUM_GEOMETRY.rightWicketX, STADIUM_GEOMETRY.centerY + 6);
        sim.pendingSfx.push('wicket');
        if (RENDER_CONFIG.enableCameraShake) {
          sim.shakeTimer = 0.25;
          sim.shakeIntensity = 6;
        }
      } else if (sim.returnThrowTarget === 'BOWLER') {
        sim.bowlerHasBall = true;
      } else {
        sim.keeperHasBall = true;
      }
      beginSignalAndCelebratePhase(sim, speedScale);
    }
    return;
  }

  if (sim.phase === 'SIGNAL_AND_CELEBRATE') {
    sim.phaseTimer += safeDt;
    const t = Math.min(1, sim.phaseTimer / Math.max(0.05, sim.phaseDuration));
    const out = sim.activeOutcome;

    if (out?.dismissalType === 'LBW' && !sim.signalTriggered && t >= 0.34) {
      sim.signalTriggered = true;
      triggerUmpireSignal(sim, 'OUT');
      sim.bowlerMode = 'CELEBRATE';
      sim.bowlerAnim = { currentAction: 'jump', currentFrame: 0, timer: 0 };
      sim.keeperMode = 'CELEBRATE';
    }

    if (
      out?.isWicket &&
      out.dismissalType === 'CAUGHT' &&
      sim.chaserIndex >= 0 &&
      sim.ballVisible
    ) {
      const catcher = sim.fielders[sim.chaserIndex];
      const tossT = Math.min(1, t * 1.45);
      sim.ballX = catcher.x;
      sim.ballY = catcher.y;
      sim.ballZ = Math.max(16, Math.sin(tossT * Math.PI) * 56 + 18);
      if (tossT >= 1) sim.ballVisible = false;
    }

    if (sim.strikerMode === 'WALK_OFF') {
      sim.strikerPoseProgress = t;
      sim.strikerX += safeDt * 22;
      sim.strikerY -= safeDt * 16;
      sim.strikerFacingRight = true;
    }

    if (sim.strikerMode === 'MILESTONE_SALUTE') {
      sim.strikerPoseProgress = Math.min(1, t * 2.2);
      sim.nonStrikerPoseProgress = t;
    }

    if (t >= 1) {
      sim.phase = 'RESET';
      sim.phaseTimer = 0;
      sim.phaseDuration = 0.08;
    }
    return;
  }

  if (sim.phase === 'RESET') {
    sim.phaseTimer += safeDt;
    if (sim.phaseTimer >= sim.phaseDuration) {
      snapAllRolesToReady(sim);
      const cb = sim.onOutcomeComplete;
      sim.onOutcomeComplete = null;
      if (cb) cb();
    }
  }
}

// ============================================================================
// DRAWING HELPERS
// ============================================================================

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const cr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.lineTo(x + w - cr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
  ctx.lineTo(x + w, y + h - cr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
  ctx.lineTo(x + cr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
  ctx.lineTo(x, y + cr);
  ctx.quadraticCurveTo(x, y, x + cr, y);
  ctx.closePath();
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  rx: number,
  ry: number,
  alpha = 0.32,
) {
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(sx, sy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackViewFielderCapAndJersey(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  drawSize: number,
  perspScale: number,
  kit: StadiumKitColors,
  leanRad: number,
  scaleX: number,
  scaleY: number,
  facingRight: boolean,
  isBowlerNoCap = false,
) {
  if (isBowlerNoCap) return;
  ctx.save();
  ctx.translate(sx, sy);
  if (leanRad !== 0) ctx.rotate(leanRad * (facingRight ? 1 : -1));
  ctx.scale((facingRight ? 1 : -1) * scaleX, scaleY);

  const headY = -drawSize * 0.67;
  const headR = drawSize * 0.082;
  ctx.fillStyle = kit.helmet;
  ctx.beginPath();
  ctx.arc(0, headY, Math.max(2, headR), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  traceRoundedRect(ctx, -headR * 0.46, headY + headR * 0.2, headR * 0.92, headR * 0.3, 2);
  ctx.fill();
  ctx.fillStyle = kit.accent;
  ctx.fillRect(-headR * 0.25, headY + headR * 0.28, headR * 0.5, 1.4 * perspScale);
  ctx.restore();
}

function drawBowlerReleaseArmOverlay(
  ctx: CanvasRenderingContext2D,
  sim: StadiumSimState,
  sx: number,
  sy: number,
  drawSize: number,
  perspScale: number,
  bowlerFacing: boolean,
) {
  if (
    sim.bowlerMode !== 'DELIVERY_RELEASE' &&
    !(sim.bowlerMode === 'FOLLOW_THROUGH' && sim.bowlerPoseProgress < 0.35)
  ) {
    return;
  }
  const prog =
    sim.bowlerMode === 'DELIVERY_RELEASE'
      ? sim.bowlerPoseProgress
      : 1 + sim.bowlerPoseProgress * 0.8;
  const isLeftArm = sim.bowlerArm === 'Left-Arm';
  const isSpin = sim.bowlerCategory === 'Spin';
  const dir = bowlerFacing ? 1 : -1;
  const shoulderX = sx + (isLeftArm ? -4 : 5) * dir * perspScale;
  const shoulderY = sy - drawSize * 0.5;
  const sweepAngle = -2.35 + prog * (isSpin ? 2.55 : 3.05);
  const armLen = drawSize * (isSpin ? 0.25 : 0.31);
  const handX = shoulderX + Math.cos(sweepAngle) * armLen * dir;
  const handY = shoulderY + Math.sin(sweepAngle) * armLen;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = sim.fieldingKit.primary;
  ctx.lineWidth = Math.max(2.5, 4.4 * perspScale);
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  ctx.fillStyle = sim.fieldingKit.accent;
  ctx.beginPath();
  ctx.arc(
    shoulderX + (handX - shoulderX) * 0.78,
    shoulderY + (handY - shoulderY) * 0.78,
    Math.max(1.5, 2.3 * perspScale),
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (sim.bowlerMode === 'DELIVERY_RELEASE') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(handX, handY, Math.max(2, 3.2 * perspScale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawIllustratedSprite(
  ctx: CanvasRenderingContext2D,
  renderer: SpriteRenderer,
  animState: SpriteAnimationState,
  assets: Record<string, HTMLImageElement | null | undefined>,
  pack: StadiumSpritePack,
  sx: number,
  sy: number,
  baseSize: number,
  perspScale: number,
  facingRight: boolean,
  ambientTime: number,
  breathOffset: number,
  applyBreathing = true,
  kitRing?: StadiumKitColors,
  postureTransform?: {
    scaleX?: number;
    scaleY?: number;
    leanRad?: number;
    dx?: number;
    dy?: number;
  },
  recolorGoldTrim = false,
  showBackFacingView = false,
  isBowlerNoCap = false,
) {
  const drawSize = Math.max(16, baseSize * perspScale);
  const shadowRx = drawSize * 0.21;
  const shadowRy = drawSize * 0.068;
  const ox = (postureTransform?.dx ?? 0) * perspScale;
  const oy = (postureTransform?.dy ?? 0) * perspScale;

  drawGroundShadow(ctx, sx + ox, sy + oy, shadowRx, shadowRy, 0.34);

  if (kitRing) {
    ctx.save();
    ctx.strokeStyle = kitRing.primary;
    ctx.lineWidth = Math.max(1.2, 1.8 * perspScale);
    ctx.globalAlpha = 0.44;
    ctx.beginPath();
    ctx.ellipse(
      sx + ox,
      sy + oy,
      Math.max(2, shadowRx * 1.08),
      Math.max(1, shadowRy * 1.12),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();
  }

  const isCalmPose =
    animState.currentAction === 'idle' ||
    animState.currentAction === 'guard' ||
    animState.currentAction === 'backlift' ||
    animState.currentAction === 'highBacklift';
  const breathScaleY =
    applyBreathing && isCalmPose
      ? 1 + Math.sin(ambientTime * 2.4 + breathOffset) * 0.012
      : 1;
  const flipX = facingRight ? 1 : -1;
  const pScaleX = postureTransform?.scaleX ?? 1;
  const pScaleY = postureTransform?.scaleY ?? 1;
  const leanRad = postureTransform?.leanRad ?? 0;

  const sheetKey = renderer.getActionImageKey(animState.currentAction);
  const sourcePalette = renderer.getActionSourcePalette(animState.currentAction);
  const recoloredSheet = kitRing
    ? getRecoloredSheetForKit(sheetKey, sourcePalette, assets, kitRing, recolorGoldTrim, pack)
    : null;

  ctx.save();
  ctx.translate(sx + ox, sy + oy);
  if (leanRad !== 0) {
    ctx.rotate(leanRad * flipX);
  }
  ctx.scale(flipX * pScaleX, breathScaleY * pScaleY);
  renderer.draw(
    ctx,
    animState,
    -drawSize / 2,
    -drawSize + 4 * perspScale,
    drawSize,
    drawSize,
    assets,
    recoloredSheet,
    pack,
  );
  ctx.restore();

  if (showBackFacingView && kitRing) {
    drawBackViewFielderCapAndJersey(
      ctx,
      sx + ox,
      sy + oy,
      drawSize,
      perspScale,
      kitRing,
      leanRad,
      pScaleX,
      breathScaleY * pScaleY,
      facingRight,
      isBowlerNoCap,
    );
  }
}

function drawUmpireSignalBadge(
  ctx: CanvasRenderingContext2D,
  ump: UmpireVisual,
  sx: number,
  sy: number,
  scale: number,
) {
  if (ump.signal === 'NONE' || ump.signalTimer <= 0) return;
  const label =
    ump.signal === 'NO_BALL'
      ? 'NO BALL'
      : ump.signal === 'FOUR'
        ? 'FOUR'
        : ump.signal === 'SIX'
          ? 'SIX!'
          : ump.signal;
  const bg =
    ump.signal === 'OUT'
      ? '#be123c'
      : ump.signal === 'SIX'
        ? '#d97706'
        : ump.signal === 'FOUR'
          ? '#0d9488'
          : '#eab308';
  const textCol =
    ump.signal === 'WIDE' || ump.signal === 'NO_BALL' ? '#0f172a' : '#ffffff';

  ctx.save();
  ctx.translate(sx, sy - 68 * scale);
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  traceRoundedRect(ctx, -30, -11, 60, 20, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textCol;
  ctx.font = `900 11px ${RENDER_THEME.fontDisplay}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -1);
  ctx.restore();
}

function drawDynamicPitchSurface(
  ctx: CanvasRenderingContext2D,
  sim: StadiumSimState,
  drawCreaseLines: boolean,
) {
  const cy = STADIUM_GEOMETRY.centerY;
  const prof = getSafePitchProfile(sim.pitch);
  const stripBaseColor = prof.stripBaseColor || prof.surfaceTint || '#c9b485';
  const tintColor = prof.tintColor || 'rgba(132, 204, 22, 0.08)';
  const wear = sim.pitchTelemetry.pitchWear;
  const isWet =
    sim.weatherCondition === 'LIGHT_DRIZZLE' || sim.weatherCondition === 'HEAVY_RAIN';

  const p1 = projectPoint(sim, STADIUM_GEOMETRY.pitchRightX, STADIUM_GEOMETRY.pitchTopY, 0);
  const p2 = projectPoint(sim, STADIUM_GEOMETRY.pitchRightX, STADIUM_GEOMETRY.pitchBottomY, 0);
  const p3 = projectPoint(sim, STADIUM_GEOMETRY.pitchLeftX, STADIUM_GEOMETRY.pitchBottomY, 0);
  const p4 = projectPoint(sim, STADIUM_GEOMETRY.pitchLeftX, STADIUM_GEOMETRY.pitchTopY, 0);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p1.sx, p1.sy);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.lineTo(p3.sx, p3.sy);
  ctx.lineTo(p4.sx, p4.sy);
  ctx.closePath();

  ctx.fillStyle = stripBaseColor;
  ctx.fill();
  ctx.fillStyle = tintColor;
  ctx.fill();

  if (isWet || sim.pitch === 'DEAD_SLOW') {
    ctx.fillStyle = isWet ? 'rgba(30, 41, 35, 0.24)' : 'rgba(66, 52, 34, 0.16)';
    ctx.fill();
  }

  ctx.save();
  ctx.clip();

  const xMin = STADIUM_GEOMETRY.pitchLeftX;
  const xSpan = STADIUM_GEOMETRY.pitchRightX - STADIUM_GEOMETRY.pitchLeftX;
  const yTop = STADIUM_GEOMETRY.pitchTopY;
  const ySpan = STADIUM_GEOMETRY.pitchBottomY - STADIUM_GEOMETRY.pitchTopY;

  if (sim.pitch === 'GREEN_TOP' || sim.pitch === 'BALANCED_SPORTING') {
    const grassAlpha =
      sim.pitch === 'GREEN_TOP'
        ? Math.max(0.14, 0.56 - wear * 0.004)
        : Math.max(0.06, 0.22 - wear * 0.0018);
    const bladeCount = sim.pitch === 'GREEN_TOP' ? 42 : 18;
    ctx.strokeStyle = `rgba(34, 139, 58, ${grassAlpha.toFixed(2)})`;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < bladeCount; i++) {
      const fx = ((i * 37 + 13) % 97) / 97;
      const fy = ((i * 53 + 7) % 89) / 89;
      const wx = xMin + 10 + fx * (xSpan - 20);
      const wy = yTop + 4 + fy * (ySpan - 8);
      const a = projectPoint(sim, wx, wy, 0);
      const b = projectPoint(sim, wx + 7, wy + ((i % 3) - 1) * 1.6, 0);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
  } else if (sim.pitch === 'BATTING_PARADISE' || sim.pitch === 'ACTION_TRACK_50M') {
    const sheenA = projectPoint(sim, xMin + 12, cy - 10, 0);
    const sheenB = projectPoint(sim, xMin + xSpan - 12, cy + 10, 0);
    const sheenGrad = ctx.createLinearGradient(sheenA.sx, sheenA.sy, sheenB.sx, sheenB.sy);
    if (sim.pitch === 'BATTING_PARADISE') {
      sheenGrad.addColorStop(0, 'rgba(254, 240, 138, 0.14)');
      sheenGrad.addColorStop(0.5, 'rgba(255, 251, 235, 0.26)');
      sheenGrad.addColorStop(1, 'rgba(254, 240, 138, 0.14)');
    } else {
      sheenGrad.addColorStop(0, 'rgba(251, 146, 60, 0.10)');
      sheenGrad.addColorStop(0.5, 'rgba(254, 215, 170, 0.24)');
      sheenGrad.addColorStop(1, 'rgba(194, 65, 12, 0.12)');
    }
    ctx.fillStyle = sheenGrad;
    const minX = Math.min(p1.sx, p2.sx, p3.sx, p4.sx);
    const maxX = Math.max(p1.sx, p2.sx, p3.sx, p4.sx);
    const minY = Math.min(p1.sy, p2.sy, p3.sy, p4.sy);
    const maxY = Math.max(p1.sy, p2.sy, p3.sy, p4.sy);
    ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  }

  if (sim.pitch === 'DUSTY_SPINNER' || sim.pitch === 'CRACKED_WORN' || wear > 35) {
    const dustAlpha =
      sim.pitch === 'DUSTY_SPINNER'
        ? Math.min(0.45, 0.22 + wear * 0.0025)
        : Math.min(0.28, Math.max(0.12, (wear - 35) * 0.004));
    ctx.fillStyle = `rgba(245, 231, 198, ${dustAlpha.toFixed(2)})`;
    for (let i = 0; i < 28; i++) {
      const fx = ((i * 29 + 11) % 93) / 93;
      const fy = ((i * 47 + 19) % 83) / 83;
      const pt = projectPoint(sim, xMin + 14 + fx * (xSpan - 28), yTop + 5 + fy * (ySpan - 10), 0);
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, Math.max(0.8, (1.4 + (i % 3) * 0.6) * pt.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const roughVisibility =
    sim.pitch === 'DUSTY_SPINNER' || sim.pitch === 'CRACKED_WORN'
      ? Math.max(0.28, wear / 100)
      : Math.max(0, (wear - 12) / 90);
  if (roughVisibility > 0.05) {
    const roughSpots = [
      { wx: STADIUM_GEOMETRY.batterCreaseX - 42, wy: cy - 16, rx: 19, ry: 7.5 },
      { wx: STADIUM_GEOMETRY.batterCreaseX - 40, wy: cy + 16, rx: 18, ry: 7.2 },
      { wx: STADIUM_GEOMETRY.nonStrikerCreaseX + 36, wy: cy - 15, rx: 16, ry: 6.5 },
      { wx: STADIUM_GEOMETRY.nonStrikerCreaseX + 38, wy: cy + 15, rx: 16, ry: 6.5 },
    ];
    roughSpots.forEach((sp) => {
      const rp = projectPoint(sim, sp.wx, sp.wy, 0);
      const grow = 0.72 + roughVisibility * 0.55;
      ctx.fillStyle = `rgba(116, 82, 44, ${(roughVisibility * 0.42).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(
        rp.sx,
        rp.sy,
        Math.max(0, sp.rx * grow * rp.scale),
        Math.max(0, sp.ry * grow * rp.scale),
        sim.cameraAngle === 'BROADCAST' ? Math.PI * 0.5 : 0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    });
  }

  if (wear > 30 || sim.pitch === 'CRACKED_WORN') {
    const crackSeeds = [
      { x: 0.28, y: 0.34, len: 22, dy: 5 },
      { x: 0.46, y: 0.62, len: 26, dy: -6 },
      { x: 0.68, y: 0.41, len: 28, dy: 7 },
      { x: 0.76, y: 0.68, len: 20, dy: -5 },
      { x: 0.38, y: 0.24, len: 18, dy: 4 },
      { x: 0.61, y: 0.28, len: 24, dy: -6 },
      { x: 0.54, y: 0.52, len: 30, dy: 5 },
      { x: 0.81, y: 0.35, len: 22, dy: -4 },
    ];
    const effectiveWear = sim.pitch === 'CRACKED_WORN' ? Math.max(wear, 56) : wear;
    const activeCracks = effectiveWear > 60 ? crackSeeds.length : 4;
    const crackAlpha = Math.min(0.72, ((effectiveWear - 24) / 72) * 0.72);
    ctx.strokeStyle = `rgba(54, 34, 18, ${crackAlpha.toFixed(2)})`;
    ctx.lineWidth = effectiveWear > 60 ? 1.5 : 1.05;
    for (let i = 0; i < activeCracks; i++) {
      const c = crackSeeds[i];
      const wx1 = xMin + c.x * xSpan;
      const wy1 = yTop + c.y * ySpan;
      const wxMid = wx1 + c.len * 0.52;
      const wyMid = wy1 + c.dy * 0.65;
      const wx2 = wx1 + c.len;
      const wy2 = wy1 + c.dy * 0.15;
      const q1 = projectPoint(sim, wx1, wy1, 0);
      const qm = projectPoint(sim, wxMid, wyMid, 0);
      const q2 = projectPoint(sim, wx2, wy2, 0);
      ctx.beginPath();
      ctx.moveTo(q1.sx, q1.sy);
      ctx.lineTo(qm.sx, qm.sy);
      ctx.lineTo(q2.sx, q2.sy);
      ctx.stroke();
    }
  }

  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (drawCreaseLines) {
    const drawProjectedLine = (
      wx1: number,
      wy1: number,
      wx2: number,
      wy2: number,
      col = 'rgba(255,255,255,0.85)',
      lw = 2,
    ) => {
      const a = projectPoint(sim, wx1, wy1, 0);
      const b = projectPoint(sim, wx2, wy2, 0);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    };

    drawProjectedLine(STADIUM_GEOMETRY.rightWicketX, cy - 28, STADIUM_GEOMETRY.rightWicketX, cy + 28);
    drawProjectedLine(STADIUM_GEOMETRY.batterCreaseX, cy - 30, STADIUM_GEOMETRY.batterCreaseX, cy + 30);
    drawProjectedLine(STADIUM_GEOMETRY.leftWicketX, cy - 28, STADIUM_GEOMETRY.leftWicketX, cy + 28);
    drawProjectedLine(STADIUM_GEOMETRY.nonStrikerCreaseX, cy - 30, STADIUM_GEOMETRY.nonStrikerCreaseX, cy + 30);
  }
  ctx.restore();
}

function drawOutfieldDewSheen(ctx: CanvasRenderingContext2D, sim: StadiumSimState) {
  const dewIntensity = Math.min(1, (sim.pitchTelemetry.dewFactor - 30) / 60);
  if (dewIntensity <= 0) return;
  const cx = STADIUM_GEOMETRY.centerX;
  const cy = STADIUM_GEOMETRY.centerY;

  ctx.save();
  for (let i = 0; i < 36; i++) {
    const ang = (i * 1.71) % (Math.PI * 2);
    const radRatio = 0.34 + ((i * 23) % 58) / 100;
    const wx = cx + Math.cos(ang) * 430 * radRatio;
    const wy = cy + Math.sin(ang) * 280 * radRatio;
    const pt = projectPoint(sim, wx, wy, 0);
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(sim.ambientTime * 2.2 + i * 0.9));
    const alpha = dewIntensity * 0.34 * twinkle;
    ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy, Math.max(0.8, 2.1 * pt.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPerimeterLedBanners(
  ctx: CanvasRenderingContext2D,
  sim: StadiumSimState,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  boardCount = 12,
  boardW = 112,
  boardH = 15,
) {
  const batCode = sim.battingKit.clubInitials || sim.battingKit.shortCode || 'HOME';
  const fieldCode = sim.fieldingKit.clubInitials || sim.fieldingKit.shortCode || 'AWAY';
  const batSponsor = sim.battingKit.sponsorText ? ` • ${sim.battingKit.sponsorText.toUpperCase()}` : '';
  const fieldSponsor = sim.fieldingKit.sponsorText ? ` • ${sim.fieldingKit.sponsorText.toUpperCase()}` : '';

  const batLabel = (sim.battingKit.bannerText || `${batCode}${batSponsor || ' · PRO CRICKET'}`).toUpperCase().slice(0, 28);
  const fieldLabel = (sim.fieldingKit.bannerText || `${fieldCode}${fieldSponsor || ' · PREMIER LEAGUE'}`).toUpperCase().slice(0, 28);

  const batBg = sim.battingKit.bannerBgColor || sim.battingKit.secondary || '#0f172a';
  const batFg = sim.battingKit.bannerTextColor || sim.battingKit.accent || '#f5c542';
  const fieldBg = sim.fieldingKit.bannerBgColor || sim.fieldingKit.secondary || '#1e293b';
  const fieldFg = sim.fieldingKit.bannerTextColor || sim.fieldingKit.accent || '#38bdf8';

  const sponsorBoards: Array<{ bg: string; fg: string; label: string }> = [
    { bg: batBg, fg: batFg, label: batLabel },
    { bg: fieldBg, fg: fieldFg, label: fieldLabel },
    ...SIKE_SPONSOR_NETWORK.partners.map((p) => ({
      bg: p.bgColor,
      fg: p.textColor,
      label: p.shortBanner,
    })),
  ];

  ctx.save();
  ctx.font = `900 ${Math.max(8, Math.round(boardH * 0.58))}px ${RENDER_THEME.fontDisplay}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < boardCount; i++) {
    const theta = (i / boardCount) * Math.PI * 2;
    // Skip sightscreen zone behind far stumps in broadcast view (near top center: -PI/2)
    if (Math.abs(Math.sin(theta) + 1) < 0.08 && Math.abs(Math.cos(theta)) < 0.25) {
      continue;
    }
    const px = cx + Math.cos(theta) * rx;
    const py = cy + Math.sin(theta) * ry;
    const tx = -Math.sin(theta) * rx;
    const ty = Math.cos(theta) * ry;
    const angle = Math.atan2(ty, tx);

    const item = sponsorBoards[i % sponsorBoards.length];
    const bg = item.bg;
    const fg = item.fg;
    const label = item.label;

    ctx.save();
    ctx.translate(px, py);
    // Keep text readable upright even along the bottom half of the oval
    const uprightAngle = Math.cos(angle) < 0 ? angle + Math.PI : angle;
    ctx.rotate(uprightAngle);

    ctx.fillStyle = bg;
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.2;
    traceRoundedRect(ctx, -boardW / 2, -boardH / 2, boardW, boardH, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.fillText(label, 0, 0.5, boardW - 8);
    ctx.restore();
  }
  ctx.restore();
}

function drawBroadcastPerspectiveOval(ctx: CanvasRenderingContext2D, sim: StadiumSimState) {
  const cx = STADIUM_GEOMETRY.centerX;
  const cy = STADIUM_GEOMETRY.centerY;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 635, 365, 0, 0, Math.PI * 2);
  ctx.fillStyle = sim.lightPhase === 'NIGHT' ? '#1e293b' : '#334155';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#475569';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 598, 336, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.25)';
  ctx.lineWidth = 22;
  ctx.stroke();

  drawPerimeterLedBanners(ctx, sim, cx, cy + 4, 586, 326, 14, 110, 15);

  // Sightscreen behind far stumps
  ctx.fillStyle = '#e2e8f0';
  traceRoundedRect(ctx, cx - 76, cy - 332, 152, 26, 4);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  const turfGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 560);
  turfGrad.addColorStop(0, '#237b42');
  turfGrad.addColorStop(0.65, '#1b6637');
  turfGrad.addColorStop(1, '#144d29');
  ctx.beginPath();
  ctx.ellipse(cx, cy, 560, 305, 0, 0, Math.PI * 2);
  ctx.fillStyle = turfGrad;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 560, 305, 0, 0, Math.PI * 2);
  ctx.clip();

  for (let i = -8; i <= 8; i++) {
    if (i % 2 === 0) continue;
    const topX = cx + i * 54;
    const botX = cx + i * 86;
    ctx.fillStyle = 'rgba(134, 239, 172, 0.08)';
    ctx.beginPath();
    ctx.moveTo(topX - 24, cy - 320);
    ctx.lineTo(topX + 24, cy - 320);
    ctx.lineTo(botX + 38, cy + 320);
    ctx.lineTo(botX - 38, cy + 320);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(cx, cy, 535, 286, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy, 550, 298, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.7)';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.ellipse(cx, cy - 8, 225, 132, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  drawDynamicPitchSurface(ctx, sim, true);

  if (sim.pitchTelemetry.dewFactor > 30) {
    drawOutfieldDewSheen(ctx, sim);
  }

  ctx.restore();
}

function drawTopDownFieldOval(
  ctx: CanvasRenderingContext2D,
  sim: StadiumSimState,
  assets: Record<string, HTMLImageElement | null | undefined>,
) {
  const cx = STADIUM_GEOMETRY.centerX;
  const cy = STADIUM_GEOMETRY.centerY;

  const bgImg = assets['stadium_oval_bg'];
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 620, 415, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(bgImg, cx - 640, cy - 425, 1280, 850);
    ctx.restore();
  }

  // Clean clipped turf oval with mowed grass stripes & crisp rope
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, STADIUM_GEOMETRY.boundaryRx + 28, STADIUM_GEOMETRY.boundaryRy + 26, 0, 0, Math.PI * 2);
  ctx.clip();

  const turfGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 510);
  turfGrad.addColorStop(0, '#237b42');
  turfGrad.addColorStop(0.65, '#1b6637');
  turfGrad.addColorStop(1, '#144d29');
  ctx.fillStyle = turfGrad;
  ctx.fillRect(cx - 560, cy - 400, 1120, 800);

  for (let gx = cx - 540; gx <= cx + 540; gx += 46) {
    ctx.fillStyle = Math.abs(Math.round(gx / 46)) % 2 === 0 ? 'rgba(134, 239, 172, 0.08)' : 'rgba(6, 78, 59, 0.14)';
    ctx.fillRect(gx, cy - 400, 23, 800);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(cx, cy, STADIUM_GEOMETRY.boundaryRx, STADIUM_GEOMETRY.boundaryRy, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  drawPerimeterLedBanners(
    ctx,
    sim,
    cx,
    cy,
    STADIUM_GEOMETRY.boundaryRx + 17,
    STADIUM_GEOMETRY.boundaryRy + 16,
    14,
    102,
    14,
  );

  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, STADIUM_GEOMETRY.innerCircleRadius, STADIUM_GEOMETRY.innerCircleRadius * 0.78, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  const preset = FIELD_FORMATION_WORLD[sim.fieldPreset] || FIELD_FORMATION_WORLD.BALANCED;
  ctx.save();
  ctx.fillStyle =
    sim.fieldPreset === 'ATTACKING'
      ? 'rgba(244, 63, 94, 0.10)'
      : sim.fieldPreset === 'BOUNDARY'
        ? 'rgba(56, 189, 248, 0.10)'
        : 'rgba(245, 197, 66, 0.08)';
  ctx.strokeStyle =
    sim.fieldPreset === 'ATTACKING'
      ? 'rgba(251, 113, 133, 0.28)'
      : sim.fieldPreset === 'BOUNDARY'
        ? 'rgba(125, 211, 252, 0.28)'
        : 'rgba(245, 197, 66, 0.24)';
  ctx.lineWidth = 2;
  preset.wedgeAngles.forEach((w) => {
    const startA = sim.strikerHand === 'LHB' ? -w.end : w.start;
    const endA = sim.strikerHand === 'LHB' ? -w.start : w.end;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, Math.max(0, w.radius), startA, endA);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();

  drawDynamicPitchSurface(ctx, sim, true);
  if (sim.pitchTelemetry.dewFactor > 30) {
    drawOutfieldDewSheen(ctx, sim);
  }
}

function drawLightingAndWeatherOverlays(
  ctx: CanvasRenderingContext2D,
  sim: StadiumSimState,
  canvasWidth: number,
  canvasHeight: number,
) {
  if (sim.lightPhase === 'TWILIGHT') {
    const duskGrad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    duskGrad.addColorStop(0, 'rgba(234, 88, 12, 0.22)');
    duskGrad.addColorStop(0.55, 'rgba(245, 158, 11, 0.10)');
    duskGrad.addColorStop(1, 'rgba(15, 23, 42, 0.24)');
    ctx.fillStyle = duskGrad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  } else if (sim.lightPhase === 'NIGHT') {
    ctx.fillStyle = 'rgba(8, 18, 38, 0.34)';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const towers = [
      { x: Math.min(110, canvasWidth * 0.16), y: Math.min(78, canvasHeight * 0.15) },
      { x: Math.max(canvasWidth - 110, canvasWidth * 0.84), y: Math.min(78, canvasHeight * 0.15) },
      { x: Math.min(100, canvasWidth * 0.15), y: Math.max(canvasHeight - 70, canvasHeight * 0.85) },
      { x: Math.max(canvasWidth - 100, canvasWidth * 0.85), y: Math.max(canvasHeight - 70, canvasHeight * 0.85) },
    ];
    ctx.save();
    const turfPool = ctx.createRadialGradient(
      canvasWidth * 0.5,
      canvasHeight * 0.5,
      40,
      canvasWidth * 0.5,
      canvasHeight * 0.5,
      Math.max(canvasWidth, canvasHeight) * 0.65,
    );
    turfPool.addColorStop(0, 'rgba(254, 249, 195, 0.14)');
    turfPool.addColorStop(0.55, 'rgba(186, 230, 253, 0.05)');
    turfPool.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
    ctx.fillStyle = turfPool;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    towers.forEach((tw) => {
      const beam = ctx.createRadialGradient(tw.x, tw.y, 4, tw.x, tw.y, 220);
      beam.addColorStop(0, 'rgba(255, 255, 240, 0.65)');
      beam.addColorStop(0.18, 'rgba(254, 240, 138, 0.22)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(tw.x, tw.y, 220, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      traceRoundedRect(ctx, tw.x - 14, tw.y - 7, 28, 14, 4);
      ctx.fill();
    });
    ctx.restore();
  }

  const weatherProf = WEATHER_PROFILES_2D[sim.weatherCondition] || WEATHER_PROFILES_2D.SUNNY;
  if (weatherProf.skyOverlay && sim.weatherCondition !== 'SUNNY') {
    ctx.fillStyle = weatherProf.skyOverlay;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  if (weatherProf.rainOpacity > 0) {
    const rainIntensity = Math.min(1, weatherProf.rainOpacity * 1.15);
    ctx.save();
    ctx.strokeStyle = `rgba(203, 213, 225, ${(0.28 + rainIntensity * 0.35).toFixed(2)})`;
    ctx.lineWidth = rainIntensity > 0.6 ? 1.8 : 1.2;
    const count = Math.floor(sim.rainDrops.length * rainIntensity);
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const d = sim.rainDrops[i];
      const rx = (d.x / 1376) * canvasWidth;
      const ry = (d.y / 768) * canvasHeight;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - d.len * 0.22, ry + d.len);
    }
    ctx.stroke();

    sim.rainSplashes.forEach((sp) => {
      const sx = (sp.x / 1376) * canvasWidth;
      const sy = (sp.y / 768) * canvasHeight;
      ctx.strokeStyle = `rgba(226, 232, 240, ${Math.max(0, sp.alpha).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy, Math.max(0, sp.r), Math.max(0, sp.r * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }
}

export function drawStadiumScene(
  ctx: CanvasRenderingContext2D,
  sim: StadiumSimState,
  sprites: StadiumSpritePack,
  assets: Record<string, HTMLImageElement | null | undefined>,
  canvasWidth: number,
  canvasHeight: number,
): void {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  // Full-canvas sky/turf atmosphere fill first so mobile & ultra-wide never show blank margins
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  if (sim.lightPhase === 'NIGHT') {
    skyGrad.addColorStop(0, '#040a14');
    skyGrad.addColorStop(1, '#071a14');
  } else if (sim.lightPhase === 'TWILIGHT') {
    skyGrad.addColorStop(0, '#431407');
    skyGrad.addColorStop(0.4, '#7c2d12');
    skyGrad.addColorStop(1, '#08241b');
  } else {
    skyGrad.addColorStop(0, '#1e3a5f');
    skyGrad.addColorStop(0.35, '#0e362a');
    skyGrad.addColorStop(1, '#061a14');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const baseFitScale = Math.max(
    0.32,
    Math.min(1.08, Math.min(canvasWidth / 1220, canvasHeight / 700)),
  );

  ctx.save();
  ctx.translate(canvasWidth / 2, canvasHeight / 2);
  ctx.scale(sim.camZoom * baseFitScale, sim.camZoom * baseFitScale);
  ctx.translate(-sim.camX, -sim.camY);

  if (sim.shakeTimer > 0 && sim.shakeIntensity > 0) {
    const decay = sim.shakeTimer / 0.35;
    const mag = sim.shakeIntensity * Math.min(1, decay);
    ctx.translate((Math.random() - 0.5) * 2 * mag, (Math.random() - 0.5) * 2 * mag);
  }

  // 1. Background stadium oval (3D TV Broadcast vs Overhead/Crease/Cover)
  if (sim.cameraAngle === 'BROADCAST') {
    drawBroadcastPerspectiveOval(ctx, sim);
  } else {
    drawTopDownFieldOval(ctx, sim, assets);
  }

  // 2. Power Surge Pitch Glow & Delivery Target Marker
  ctx.save();
  if (sim.powerSurgeActive) {
    const pulse = 0.55 + Math.sin(sim.ambientTime * 6) * 0.25;
    ctx.strokeStyle = `rgba(245, 197, 66, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 4;
    const p1 = projectPoint(sim, STADIUM_GEOMETRY.pitchLeftX - 4, STADIUM_GEOMETRY.pitchTopY - 4);
    const p2 = projectPoint(sim, STADIUM_GEOMETRY.pitchRightX + 4, STADIUM_GEOMETRY.pitchTopY - 4);
    const p3 = projectPoint(sim, STADIUM_GEOMETRY.pitchRightX + 4, STADIUM_GEOMETRY.pitchBottomY + 4);
    const p4 = projectPoint(sim, STADIUM_GEOMETRY.pitchLeftX - 4, STADIUM_GEOMETRY.pitchBottomY + 4);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.lineTo(p3.sx, p3.sy);
    ctx.lineTo(p4.sx, p4.sy);
    ctx.closePath();
    ctx.stroke();
  }

  if (sim.targetDelivery) {
    const targetRatio =
      sim.targetDelivery.pitchTargetRatio ?? sim.targetDelivery.bounceDistFrac ?? 0.7;
    const markerWx =
      STADIUM_GEOMETRY.leftWicketX +
      (STADIUM_GEOMETRY.batterCreaseX - STADIUM_GEOMETRY.leftWicketX) * targetRatio;
    const mp = projectPoint(sim, markerWx, STADIUM_GEOMETRY.centerY, 0);
    const pulseR = (10 + Math.sin(sim.ambientTime * 7) * 2.5) * mp.scale;
    ctx.strokeStyle = sim.targetDelivery.color || '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(mp.sx, mp.sy, Math.max(0, pulseR * 1.4), Math.max(0, pulseR * 0.7), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Rain Delay Waterproof Pitch Covers
  if (sim.pitchCoversActive) {
    ctx.save();
    const c1 = projectPoint(sim, STADIUM_GEOMETRY.pitchLeftX - 18, STADIUM_GEOMETRY.pitchTopY - 12);
    const c2 = projectPoint(sim, STADIUM_GEOMETRY.pitchRightX + 18, STADIUM_GEOMETRY.pitchTopY - 12);
    const c3 = projectPoint(sim, STADIUM_GEOMETRY.pitchRightX + 18, STADIUM_GEOMETRY.pitchBottomY + 12);
    const c4 = projectPoint(sim, STADIUM_GEOMETRY.pitchLeftX - 18, STADIUM_GEOMETRY.pitchBottomY + 12);
    ctx.beginPath();
    ctx.moveTo(c1.sx, c1.sy);
    ctx.lineTo(c2.sx, c2.sy);
    ctx.lineTo(c3.sx, c3.sy);
    ctx.lineTo(c4.sx, c4.sy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.85)';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Wagon-Wheel historical shot lines
  ctx.save();
  const originP = projectPoint(sim, STADIUM_GEOMETRY.batterCreaseX - 4, STADIUM_GEOMETRY.centerY, 0);
  const trailsToDraw: WagonTrail[] =
    sim.wagonTrails.length > 0
      ? sim.wagonTrails
      : sim.wagonWheelRays.map((r) => {
          const distR = r.isSix ? 1.1 : r.runs === 4 ? 1.0 : 0.65;
          return {
            endX: STADIUM_GEOMETRY.centerX + Math.cos(r.angleRad) * STADIUM_GEOMETRY.boundaryRx * distR,
            endY: STADIUM_GEOMETRY.centerY + Math.sin(r.angleRad) * STADIUM_GEOMETRY.boundaryRy * distR,
            runs: r.runs,
            isWicket: r.isWicket,
            color: r.isSix ? '#f5c542' : r.runs === 4 ? '#2dd4bf' : undefined,
          };
        });
  trailsToDraw.forEach((tr) => {
    const endP = projectPoint(sim, tr.endX, tr.endY, 0);
    ctx.strokeStyle =
      tr.color ??
      (tr.runs === 6
        ? 'rgba(245, 197, 66, 0.45)'
        : tr.runs === 4
          ? 'rgba(20, 184, 166, 0.4)'
          : 'rgba(248, 250, 252, 0.22)');
    ctx.globalAlpha = tr.runs >= 4 ? 0.5 : 0.25;
    ctx.lineWidth = tr.runs >= 4 ? 2.6 : 1.5;
    ctx.beginPath();
    ctx.moveTo(originP.sx, originP.sy);
    ctx.lineTo(endP.sx, endP.sy);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.restore();

  // 5. Depth-sorted Wickets + All 15 Synchronized Real-Life Cricketers & Umpires
  interface RenderActor {
    y: number;
    draw: () => void;
  }
  const actors: RenderActor[] = [];

  const wicketsImg = getProcessedChromaKeyImage(
    assets['cricket_wickets'] ?? undefined,
    'cricket_wickets_clean',
    sprites,
  );
  const baseWicketH = RENDER_CONFIG.assetWicketsHeight;
  const pushWicketActor = (wx: number, wy: number, broken: boolean) => {
    const wp = projectPoint(sim, wx, wy, 0);
    const wicketH = baseWicketH * 0.88 * wp.scale;
    const wicketW = wicketH * RENDER_CONFIG.assetWicketsAspectRatio;
    actors.push({
      y: wp.sy,
      draw: () => {
        ctx.save();
        if (broken) {
          ctx.translate(wp.sx, wp.sy);
          ctx.rotate(0.28);
          ctx.translate(-wp.sx, -wp.sy);
        }
        if (wicketsImg) {
          ctx.drawImage(
            wicketsImg,
            wp.sx - wicketW / 2,
            wp.sy - wicketH + 8 * wp.scale,
            wicketW,
            wicketH,
          );
        } else {
          ctx.fillStyle = '#f3d9a4';
          ctx.fillRect(wp.sx - 7 * wp.scale, wp.sy - 38 * wp.scale, 3 * wp.scale, 38 * wp.scale);
          ctx.fillRect(wp.sx - 1.5 * wp.scale, wp.sy - 38 * wp.scale, 3 * wp.scale, 38 * wp.scale);
          ctx.fillRect(wp.sx + 4 * wp.scale, wp.sy - 38 * wp.scale, 3 * wp.scale, 38 * wp.scale);
        }
        ctx.restore();
      },
    });
  };

  pushWicketActor(STADIUM_GEOMETRY.leftWicketX, STADIUM_GEOMETRY.centerY + 6, false);
  pushWicketActor(STADIUM_GEOMETRY.rightWicketX, STADIUM_GEOMETRY.centerY + 6, sim.rightWicketBroken);

  const isBroadcast = sim.cameraAngle === 'BROADCAST';
  const strikerProj = projectPoint(sim, sim.strikerX, sim.strikerY, 0);

  const batterRenderer = sprites.batterHome;
  const bowlerRenderer = sprites.bowlerHome;
  const fielderRenderer = sprites.fielderHome;

  const charSize = RENDER_CONFIG.assetCharacterDrawSize;
  const fielderSize = RENDER_CONFIG.assetFielderDrawSize;
  const umpireSize = RENDER_CONFIG.assetUmpireDrawSize;

  // 9 Outfielders
  sim.fielders.forEach((f) => {
    const p = projectPoint(sim, f.x, f.y, 0);
    const look = getFielderLookTarget(sim, f);
    const lookProj = projectPoint(sim, look.x, look.y, 0);
    const sdx = lookProj.sx - p.sx;
    const sdy = lookProj.sy - p.sy;
    const facing = computeScreenFacing(sim, f.x, f.y, look.x, look.y, f.facingRight, 4);

    const isAwayFromCamera =
      isBroadcast &&
      sdy < -42 &&
      Math.abs(sdx) < Math.abs(sdy) * 0.56 &&
      (f.mode === 'READY' || f.mode === 'CROUCH' || f.mode === 'WALK_IN');

    const fielderPosture =
      f.mode === 'SLIDE_STOP'
        ? { scaleX: 1.08, scaleY: 0.78, leanRad: -0.34, dy: 5 }
        : f.mode === 'CATCH_DIVE'
          ? { scaleX: 1.12, scaleY: 0.84, leanRad: 0.36, dy: -2 }
          : f.mode === 'GATHER'
            ? { scaleX: 1.04, scaleY: 0.85, leanRad: 0.16, dy: 3 }
            : f.mode === 'THROW'
              ? {
                  scaleX: 1.02,
                  scaleY: 0.98,
                  leanRad: -0.14 + Math.sin(f.poseProgress * Math.PI) * 0.28,
                }
              : f.mode === 'CHASE' || f.mode === 'BACKUP'
                ? { scaleX: 1.02, scaleY: 0.96, leanRad: 0.12 }
                : f.mode === 'CROUCH' || f.mode === 'WALK_IN'
                  ? { scaleX: 1.04, scaleY: 0.91, leanRad: 0.08, dy: 2 }
                  : undefined;

    actors.push({
      y: p.sy,
      draw: () =>
        drawIllustratedSprite(
          ctx,
          fielderRenderer,
          f.anim,
          assets,
          sprites,
          p.sx,
          p.sy,
          fielderSize,
          p.scale,
          facing,
          sim.ambientTime,
          f.breathOffset,
          true,
          sim.fieldingKit,
          fielderPosture,
          true,
          isAwayFromCamera,
          false,
        ),
    });
  });

  // Wicketkeeper (Fielder #10)
  {
    const kp = projectPoint(sim, sim.keeperX, sim.keeperY, 0);
    const keeperLookX =
      sim.phase === 'BALL_FLIGHT' ||
      sim.phase === 'FIELDING_AND_RUNNING' ||
      sim.phase === 'RETURN_THROW'
        ? sim.ballX
        : sim.strikerX;
    const keeperLookY =
      sim.phase === 'BALL_FLIGHT' ||
      sim.phase === 'FIELDING_AND_RUNNING' ||
      sim.phase === 'RETURN_THROW'
        ? sim.ballY
        : sim.strikerY;
    const facing = isBroadcast
      ? computeScreenFacing(
          sim,
          sim.keeperX,
          sim.keeperY,
          keeperLookX,
          keeperLookY,
          sim.strikerHand !== 'LHB',
          4,
        )
      : false;
    const keeperPosture =
      sim.keeperMode === 'GATHER' || sim.keeperMode === 'STUMPING'
        ? { scaleX: 1.08, scaleY: 0.86, leanRad: 0.14, dy: 3 }
        : sim.keeperMode === 'THROW_RETURN'
          ? { scaleX: 1.0, scaleY: 0.98, leanRad: -0.1 }
          : { scaleX: 1.05, scaleY: 0.88, leanRad: 0.09, dy: 2 };
    actors.push({
      y: kp.sy,
      draw: () =>
        drawIllustratedSprite(
          ctx,
          fielderRenderer,
          sim.keeperAnim,
          assets,
          sprites,
          kp.sx,
          kp.sy,
          fielderSize + 6,
          kp.scale,
          facing,
          sim.ambientTime,
          0.4,
          true,
          sim.fieldingKit,
          keeperPosture,
          true,
          false,
          false,
        ),
    });
  }

  // Bowler (Fielder #11)
  {
    const bp = projectPoint(sim, sim.bowlerX, sim.bowlerY, 0);
    const bowlerFacing =
      sim.phase === 'READY' || sim.phase === 'RUNUP' || sim.phase === 'RELEASE'
        ? true
        : sim.bowlerFacingRight;
    const bowlerPosture =
      sim.bowlerMode === 'RUNUP'
        ? { scaleX: 1.02, scaleY: 0.97, leanRad: 0.14 }
        : sim.bowlerMode === 'DELIVERY_RELEASE'
          ? { scaleX: 1.04, scaleY: 1.03, leanRad: -0.06 + sim.bowlerPoseProgress * 0.22 }
          : sim.bowlerMode === 'FOLLOW_THROUGH'
            ? { scaleX: 1.02, scaleY: 0.95, leanRad: 0.18 * (1 - sim.bowlerPoseProgress) }
            : undefined;
    actors.push({
      y: bp.sy,
      draw: () => {
        drawIllustratedSprite(
          ctx,
          bowlerRenderer,
          sim.bowlerAnim,
          assets,
          sprites,
          bp.sx,
          bp.sy,
          charSize,
          bp.scale,
          bowlerFacing,
          sim.ambientTime,
          1.1,
          true,
          sim.fieldingKit,
          bowlerPosture,
          true,
          false,
          true,
        );
        drawBowlerReleaseArmOverlay(
          ctx,
          sim,
          bp.sx,
          bp.sy,
          charSize * bp.scale,
          bp.scale,
          bowlerFacing,
        );
        if (sim.bowlerLowStamina) {
          const pulse = 0.5 + Math.sin(sim.ambientTime * 8) * 0.4;
          ctx.save();
          ctx.fillStyle = `rgba(245, 158, 11, ${pulse.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(bp.sx + 16 * bp.scale, bp.sy - 68 * bp.scale, Math.max(0, 5 * bp.scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    });
  }

  // 2 Umpires
  [sim.mainUmpire, sim.squareLegUmpire].forEach((ump, idx) => {
    const up = projectPoint(sim, ump.x, ump.y, 0);
    const umpFacing = ump.isMain ? true : strikerProj.sx >= up.sx;
    actors.push({
      y: up.sy,
      draw: () => {
        drawIllustratedSprite(
          ctx,
          sprites.umpire,
          ump.anim,
          assets,
          sprites,
          up.sx,
          up.sy,
          umpireSize,
          up.scale,
          umpFacing,
          sim.ambientTime,
          idx * 1.4,
          true,
        );
        drawUmpireSignalBadge(ctx, ump, up.sx, up.sy - 14 * up.scale, up.scale);
      },
    });
  });

  // Non-Striker
  {
    const nsp = projectPoint(sim, sim.nonStrikerX, sim.nonStrikerY, 0);
    const isNsLhb = sim.nonStrikerHand === 'LHB';
    const nsFacing =
      sim.nonStrikerMode === 'RUN_PITCH'
        ? sim.nonStrikerFacingRight
        : isBroadcast
          ? !isNsLhb
          : true;
    actors.push({
      y: nsp.sy,
      draw: () =>
        drawIllustratedSprite(
          ctx,
          batterRenderer,
          sim.nonStrikerAnim,
          assets,
          sprites,
          nsp.sx,
          nsp.sy,
          charSize * 0.96,
          nsp.scale,
          nsFacing,
          sim.ambientTime,
          2.0,
          true,
          sim.battingKit,
        ),
    });
  }

  // Striker (9 Biomechanical Stances + Bat Tap + Bat Swing Arc Flash)
  {
    const stanceProf = getBattingStanceProfile(sim.strikerStance);
    const inBattingStance =
      sim.strikerMode === 'GUARD' ||
      sim.strikerMode === 'BACKLIFT' ||
      sim.strikerMode === 'SHOT' ||
      sim.strikerMode === 'FOLLOW_THROUGH_HOLD';
    const isRunupTrigger = sim.phase === 'RUNUP' || sim.phase === 'RELEASE';
    const triggerWave = isRunupTrigger
      ? Math.sin(Math.min(1, sim.strikerPoseProgress) * Math.PI)
      : 0;
    const batTapDy =
      sim.phase === 'RUNUP' || sim.phase === 'READY'
        ? Math.abs(Math.sin(sim.ambientTime * (sim.phase === 'RUNUP' ? 10 : 4.5))) *
          stanceProf.batTapAmp *
          (sim.phase === 'RUNUP' ? 0.65 : 0.35)
        : 0;
    const isLhb = sim.strikerHand === 'LHB';
    const stanceDx = inBattingStance
      ? stanceProf.creaseDx + (isLhb ? 1 : -1) * triggerWave * stanceProf.triggerStepAmp
      : 0;
    const stp = projectPoint(sim, sim.strikerX + stanceDx, sim.strikerY, 0);

    const strikerFacing =
      sim.strikerMode === 'RUN_PITCH' || sim.strikerMode === 'WALK_OFF'
        ? sim.strikerFacingRight
        : isBroadcast
          ? !isLhb
          : false;

    const postureTransform = inBattingStance
      ? {
          scaleX: stanceProf.scaleX,
          scaleY: stanceProf.scaleY - (isRunupTrigger ? triggerWave * 0.03 : 0),
          leanRad:
            stanceProf.leanRad * 1.45 +
            (sim.strikerMode === 'BACKLIFT' ? -0.03 * triggerWave : 0),
          dx: 0,
          dy: batTapDy,
        }
      : undefined;

    actors.push({
      y: stp.sy,
      draw: () => {
        drawIllustratedSprite(
          ctx,
          batterRenderer,
          sim.strikerAnim,
          assets,
          sprites,
          stp.sx,
          stp.sy,
          charSize,
          stp.scale,
          strikerFacing,
          sim.ambientTime,
          0.2,
          true,
          sim.battingKit,
          postureTransform,
        );
        if (sim.batSwingArcTimer > 0) {
          const arcAlpha = Math.min(1, sim.batSwingArcTimer * 4.5);
          ctx.save();
          ctx.globalAlpha = arcAlpha;
          ctx.translate(stp.sx, stp.sy - 38 * stp.scale * stanceProf.scaleY);
          if (!strikerFacing) ctx.scale(-1, 1);
          ctx.strokeStyle =
            sim.batSwingArcType === 'EDGE'
              ? '#fda4af'
              : sim.batSwingArcType === 'DEFENSE'
                ? '#94a3b8'
                : '#fde047';
          ctx.lineWidth = 3.2 * stp.scale;
          ctx.lineCap = 'round';
          const r = 30 * stp.scale * stanceProf.swingArcScale;
          const startA =
            sim.batSwingArcType === 'PULL' || sim.batSwingArcType === 'SWEEP' ? -0.2 : -2.4;
          const endA =
            sim.batSwingArcType === 'PULL' || sim.batSwingArcType === 'SWEEP' ? 1.9 : -0.45;
          ctx.beginPath();
          ctx.arc(-4 * stp.scale, 0, Math.max(0, r), startA, endA);
          ctx.stroke();
          ctx.restore();
        }
      },
    });
  }

  actors.sort((a, b) => a.y - b.y);
  actors.forEach((a) => a.draw());

  // 7. Active Cricket Ball & Glowing Trail
  if (sim.ballTrail.length > 1) {
    const out = sim.activeOutcome;
    const trailRgb =
      sim.phase === 'FIELDING_AND_RUNNING' && out?.runs === 6
        ? '245, 197, 66'
        : sim.phase === 'FIELDING_AND_RUNNING' && out?.runs === 4
          ? '45, 212, 191'
          : sim.phase === 'FIELDING_AND_RUNNING' && out?.isWicket
            ? '244, 63, 94'
            : '255, 255, 255';
    for (let i = 1; i < sim.ballTrail.length; i++) {
      const prev = sim.ballTrail[i - 1];
      const curr = sim.ballTrail[i];
      const pPrev = projectPoint(sim, prev.x, prev.y, prev.z);
      const pCurr = projectPoint(sim, curr.x, curr.y, curr.z);
      ctx.strokeStyle = `rgba(${trailRgb}, ${Math.max(0, curr.alpha * 0.85).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.5, (i / sim.ballTrail.length) * 5.5 * pCurr.scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pPrev.sx, pPrev.sy);
      ctx.lineTo(pCurr.sx, pCurr.sy);
      ctx.stroke();
    }
  }

  if (sim.ballVisible) {
    const ballSize = RENDER_CONFIG.assetCricketBallWidth;
    const shadowP = projectPoint(sim, sim.ballX, sim.ballY, 0);
    const ballP = projectPoint(sim, sim.ballX, sim.ballY, sim.ballZ);
    const heightScale = (1 + Math.min(0.42, sim.ballZ / 200)) * ballP.scale;
    const drawSize = Math.max(6, Math.min(18, ballSize * heightScale));

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(
      shadowP.sx,
      shadowP.sy,
      Math.max(1.5, ballSize * 0.38 * shadowP.scale),
      Math.max(1, ballSize * 0.18 * shadowP.scale),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(ballP.sx, ballP.sy);
    ctx.rotate(sim.ballSpinAngle);
    const r = Math.max(2.5, drawSize / 2);
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0.6, 0, 0, r);
    grad.addColorStop(0, '#fca5a5');
    grad.addColorStop(0.35, '#dc2626');
    grad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, -0.65, 1.35);
    ctx.stroke();
    ctx.restore();
  }

  // 8. Particles (turf dust, flying wooden bails, boundary confetti)
  sim.particles.forEach((p) => {
    const pp = projectPoint(sim, p.x, p.y, 0);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    ctx.translate(pp.sx, pp.sy);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    const sz = p.size * pp.scale;
    if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, sz), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'bail') {
      ctx.fillRect(-sz / 2, -2.5, sz, 5);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.strokeRect(-sz / 2, -2.5, sz, 5);
    } else {
      ctx.fillRect(-sz / 2, -sz * 0.3, sz, sz * 0.6);
    }
    ctx.restore();
  });

  ctx.restore(); // End Camera Transform

  // 8.5 Day/Twilight/Night & Rain / Bad Weather Screen-Space Atmosphere
  drawLightingAndWeatherOverlays(ctx, sim, canvasWidth, canvasHeight);

  // 9. SCREEN-SPACE TV BROADCAST HUD OVERLAYS (Responsively scaled so desktop & mobile never overlap)
  const hudScale =
    canvasWidth < 540
      ? Math.max(0.51, canvasWidth / 640)
      : canvasWidth < 820
        ? 0.78
        : 1;

  // Top-Left: Speed Gun, Handedness & Live Pitch Turn/Seam/Bounce Telemetry + Mini Pitch Map
  {
    const isExpress = (sim.lastSpeedKmh ?? 0) >= 140;
    const bowlCode = getBowlingStyleShortCode(sim.bowlerStyle);
    const sideStr = sim.bowlingSide === 'AROUND' ? 'AROUND' : 'OVER';
    const pitchProf = getSafePitchProfile(sim.pitch);
    const stanceProf = getBattingStanceProfile(sim.strikerStance);

    ctx.save();
    ctx.translate(10, 10);
    ctx.scale(hudScale, hudScale);

    ctx.fillStyle = isExpress ? 'rgba(42, 14, 10, 0.92)' : 'rgba(6, 24, 18, 0.90)';
    ctx.strokeStyle = isExpress ? 'rgba(251, 146, 60, 0.95)' : 'rgba(245, 197, 66, 0.62)';
    ctx.lineWidth = isExpress ? 2.4 : 1.75;
    traceRoundedRect(ctx, 0, 0, 312, 142, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sim.battingKit.primary;
    ctx.fillRect(0, 10, 5, 54);
    ctx.fillStyle = sim.fieldingKit.primary;
    ctx.fillRect(0, 70, 5, 54);

    ctx.fillStyle = isExpress ? '#fb923c' : '#2dd4bf';
    ctx.font = `800 12px ${RENDER_THEME.fontDisplay}`;
    ctx.textAlign = 'left';
    ctx.fillText(
      sim.bowlerCategory === 'Spin' ? 'SPEED GUN & SPIN TELEMETRY' : 'SPEED GUN & SEAM TELEMETRY',
      14,
      18,
    );

    if (sim.lastSpeedKmh !== null) {
      if (isExpress) {
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = isExpress ? '#fed7aa' : '#f5c542';
      ctx.font = `900 22px ${RENDER_THEME.fontDisplay}`;
      ctx.fillText(`${sim.lastSpeedKmh} KM/H`, 14, 43);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#f5c542';
      ctx.font = `900 17px ${RENDER_THEME.fontDisplay}`;
      ctx.fillText(`${bowlCode} • ${sideStr}`, 14, 42);
    }

    ctx.fillStyle = '#7dd3fc';
    ctx.font = `800 12px ${RENDER_THEME.fontBody}`;
    ctx.fillText(
      `${bowlCode} (${sideStr}) • ${sim.strikerHand} (${stanceProf.shortTag})`,
      14,
      62,
    );

    const movStr =
      sim.bowlerCategory === 'Spin' && sim.lastTurnDeg > 0
        ? `TURN ${sim.lastTurnDeg.toFixed(1)}°`
        : sim.lastSeamDeg > 0
          ? `SEAM ${sim.lastSeamDeg.toFixed(1)}°`
          : `WEAR ${sim.pitchTelemetry.pitchWear}%`;
    const bncStr = sim.lastBounceLabel
      ? `BOUNCE ${sim.lastBounceLabel}`
      : pitchProf.shortName;
    ctx.fillStyle = '#fde68a';
    ctx.font = `800 12px ${RENDER_THEME.fontDisplay}`;
    ctx.fillText(`${movStr} • ${bncStr}`, 14, 82);

    if (sim.lastShotName || sim.lastDeliveryName) {
      ctx.fillStyle = '#f1f5f9';
      ctx.font = `700 11.5px ${RENDER_THEME.fontBody}`;
      ctx.fillText(
        `${sim.lastDeliveryName || 'Ready'} • ${sim.lastShotName || ''}`.trim().slice(0, 32),
        14,
        101,
      );
    }
    ctx.fillStyle = '#a7f3d0';
    ctx.font = `800 11px ${RENDER_THEME.fontBody}`;
    ctx.fillText(
      `BAT: ${sim.strikerHand} / NS: ${sim.nonStrikerHand} • ${pitchProf.shortName}`,
      14,
      119,
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 10.5px ${RENDER_THEME.fontBody}`;
    ctx.fillText(
      `WEAR ${sim.pitchTelemetry.pitchWear}%${sim.pitchTelemetry.dewFactor > 25 ? ` • DEW ${sim.pitchTelemetry.dewFactor}%` : ''}`,
      14,
      134,
    );

    // Mini Pitch Bounce + Swing/Spin Turn Diagram
    const mx = 248;
    const my = 28;
    const mw = 52;
    const mh = 80;
    ctx.fillStyle = pitchProf.stripBaseColor || pitchProf.surfaceTint || '#c9b485';
    ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = pitchProf.tintColor || 'rgba(132, 204, 22, 0.08)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mx, my, mw, mh);
    ctx.beginPath();
    ctx.moveTo(mx, my + mh - 10);
    ctx.lineTo(mx + mw, my + mh - 10);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, my, mw, mh);
    ctx.clip();
    sim.pitchBounceHistory.forEach((pt, idx) => {
      const isLatest = idx === sim.pitchBounceHistory.length - 1;
      const px = mx + mw * 0.5 - pt.normY * (mw * 0.36);
      const py = my + 8 + pt.normX * (mh - 16);
      ctx.globalAlpha = isLatest ? 0.96 : 0.42;
      if (isLatest) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx + mw * 0.5, my + 2);
        ctx.quadraticCurveTo(
          mx + mw * 0.5 + pt.swingCurve * 10,
          (my + py) * 0.5,
          px,
          py,
        );
        const postShift = -(pt.spinTurn * 13 + pt.swingCurve * 6);
        ctx.lineTo(px + postShift, my + mh - 2);
        ctx.stroke();
      }
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(px, py, isLatest ? 3.8 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    ctx.restore();
  }

  // Top-Right: Broadcast Camera + Light/Weather Pill
  {
    const camLabel =
      sim.cameraAngle === 'BROADCAST'
        ? 'TV BROADCAST'
        : sim.cameraAngle === 'OVERHEAD'
          ? 'OVERHEAD OVAL'
          : sim.cameraAngle === 'CREASE_CAM'
            ? 'CREASE STUMP'
            : 'COVER SIDE';
    const zoomStr = `${sim.camZoom.toFixed(2)}x${sim.zoomMode === 'AUTO' ? ' AUTO' : ''}`;
    const weatherShort = (WEATHER_PROFILES_2D[sim.weatherCondition] || WEATHER_PROFILES_2D.SUNNY).shortName;
    const camBoxW = 250;

    ctx.save();
    ctx.translate(canvasWidth - 10 - camBoxW * hudScale, 10);
    ctx.scale(hudScale, hudScale);
    ctx.fillStyle = 'rgba(6, 24, 18, 0.88)';
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.6)';
    ctx.lineWidth = 1.6;
    traceRoundedRect(ctx, 0, 0, camBoxW, 54, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 13px ${RENDER_THEME.fontDisplay}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`CAM: ${camLabel} • ${zoomStr}`, camBoxW / 2, 17);

    ctx.fillStyle =
      sim.lightPhase === 'NIGHT'
        ? '#fde047'
        : sim.lightPhase === 'TWILIGHT'
          ? '#fb923c'
          : '#5eead4';
    ctx.font = `800 12px ${RENDER_THEME.fontBody}`;
    ctx.fillText(`${sim.lightPhase} • ${weatherShort}`, camBoxW / 2, 38);
    ctx.restore();
  }

  // Top-Center: Shot Callout & Event Broadcast Banner
  if (sim.bannerTimer > 0 && sim.bannerText) {
    const alpha = Math.min(1, sim.bannerTimer * 2.5);
    const popScale = 0.92 + Math.min(0.08, (1.55 - sim.bannerTimer) * 0.5);
    const fitBanner = Math.min(1, (canvasWidth - 28) / 500);
    const bannerY = canvasWidth < 560 ? 114 : 74;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(canvasWidth / 2, bannerY);
    ctx.scale(popScale * fitBanner, popScale * fitBanner);

    const bg =
      sim.bannerTone === 'gold'
        ? '#d97706'
        : sim.bannerTone === 'emerald'
          ? '#0d9488'
          : sim.bannerTone === 'crimson'
            ? '#be123c'
            : '#0f2922';
    const border =
      sim.bannerTone === 'gold'
        ? '#fef08a'
        : sim.bannerTone === 'crimson'
          ? '#fda4af'
          : '#f5c542';

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    traceRoundedRect(ctx, -245, -28, 490, 56, 13);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 23px ${RENDER_THEME.fontDisplay}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sim.bannerText, 0, 1);
    ctx.restore();
  }

  // Bottom-Left Live 2D Ball Commentary Ticker (Desktop / Wide Viewports)
  if (sim.lastCommentary && canvasWidth >= 660) {
    ctx.save();
    const boxW = Math.min(920, canvasWidth - 225);
    const boxH = 40;
    const bx = 14;
    const by = canvasHeight - boxH - 12;
    ctx.fillStyle = 'rgba(4, 20, 15, 0.90)';
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.55)';
    ctx.lineWidth = 1.5;
    traceRoundedRect(ctx, bx, by, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f5c542';
    ctx.font = `900 11px ${RENDER_THEME.fontDisplay}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', bx + 12, by + boxH / 2);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 13px ${RENDER_THEME.fontBody}`;
    const maxChars = Math.floor((boxW - 72) / 7.2);
    const text =
      sim.lastCommentary.length > maxChars
        ? `${sim.lastCommentary.slice(0, maxChars - 1)}…`
        : sim.lastCommentary;
    ctx.fillText(text, bx + 54, by + boxH / 2);
    ctx.restore();
  }
}
