// --- broadcastEngineTypes ---
import { Format, Ground, Player } from '../../types';
import { getZoneFromAngle } from './wagonWheelHelper';

export type CameraAngleId = 'BROADCAST' | 'OVERHEAD' | 'CREASE_CAM' | 'COVER_SIDE';

export type BowlingDeliveryId =
  | 'INSWINGER'
  | 'OUTSWINGER'
  | 'SEAM_UP'
  | 'YORKER'
  | 'BOUNCER'
  | 'SLOWER'
  | 'OFF_BREAK'
  | 'LEG_BREAK'
  | 'ARM_BALL';

export type BowlingCategory2D = 'Fast' | 'Fast-Medium' | 'Medium' | 'Spin';
export type BowlingArm2D = 'Right-Arm' | 'Left-Arm';
export type BattingHand2D = 'RHB' | 'LHB';
export type BowlingSide = 'OVER' | 'AROUND';
export type FieldPresetId2D = 'ATTACKING' | 'BALANCED' | 'BOUNDARY';

export type PitchType2D =
  | 'BALANCED_SPORTING'
  | 'ACTION_TRACK_50M'
  | 'GREEN_TOP'
  | 'DUSTY_SPINNER'
  | 'BATTING_PARADISE'
  | 'DEAD_SLOW'
  | 'CRACKED_WORN';

export type WeatherCondition2D =
  | 'SUNNY'
  | 'OVERCAST'
  | 'HUMID'
  | 'DRY'
  | 'LIGHT_DRIZZLE'
  | 'HEAVY_RAIN'
  | 'BAD_LIGHT';

export type MatchTimeOfDay = 'DAY' | 'DAY_NIGHT' | 'NIGHT';
export type LightPhase = 'MORNING' | 'DAY' | 'TWILIGHT' | 'NIGHT';

export type BounceCharacteristic = 'LOW' | 'TRUE' | 'STEEP' | 'SPONGY' | 'VARIABLE' | 'SKIDDY' | 'HIGH';
export type ExtraType = 'NONE' | 'WIDE' | 'NO_BALL' | 'BYE';
export type UmpireSignalType = 'NONE' | 'FOUR' | 'SIX' | 'OUT' | 'WIDE' | 'NO_BALL';
export type DismissalKind2D = 'BOWLED' | 'CAUGHT' | 'LBW' | 'STUMPED' | 'RUN_OUT';

export type BattingStanceId =
  | 'Classic Orthodox'
  | 'Tall Upright'
  | 'Deep Crouch'
  | 'Open-Chest Power'
  | 'High-Backlift Aggressive'
  | 'Wide-Base Anchor'
  | 'Closed-Off Technical'
  | 'Trigger-Step Shuffle'
  | 'Unorthodox Front-On';

export type ShotSwingArcType = 'DRIVE' | 'CUT' | 'PULL' | 'SWEEP' | 'SCOOP' | 'DEFENSE' | 'EDGE';
export type BallShotCategory = 'GROUND' | 'LOFTED' | 'DEFENSE' | 'LEAVE' | 'EXTRA';

export interface BattingStanceProfile {
  id: BattingStanceId;
  shortTag: string;
  postureSummary: string;
  traitBadge: string;
  boundaryMod: number;
  sixMod: number;
  wicketMod: number;
  dotMod: number;
  bouncyBonus: number;
  lowBounceBonus: number;
  seamBonus: number;
  paceBonus: number;
  spinBonus: number;
  preferredShots: string[];
  scaleX: number;
  scaleY: number;
  leanRad: number;
  creaseDx: number;
  triggerStepAmp: number;
  batTapAmp: number;
  swingArcScale: number;
}

export interface BowlingDeliveryDef {
  id: BowlingDeliveryId;
  name: string;
  shortName: string;
  category: 'PACE' | 'SPIN' | 'VARIATION';
  bounceDistFrac: number; // 0 = bowler stumps, 1 = batter stumps
  swingLateral: number; // lateral bend before pitch (+ = towards off side for RHB)
  seamSpinLateral: number; // lateral cut/spin after pitch
  speedFactor: number;
  bounceFactor: number;
  wicketBonus: number;
  boundaryRisk: number;
  lineBias: number; // -1 leg, 0 stumps, +1 off
  description: string;
  // Broadcast trajectory & visual metadata
  pitchTargetRatio?: number;
  arcHeight?: number;
  swingCurve?: number;
  color?: string;
}

export interface PitchTelemetry {
  paceBounce: number; // 0..100
  seamSwing: number; // 0..100
  spinTurn: number; // 0..100
  battingEase: number; // 0..100
  pitchWear: number; // 0..100
  dewFactor: number; // 0..100
  outfieldSpeed: number; // 0.85..1.15
  bounceHeightMult?: number;
  variableLowBounceChance?: number;
}

export interface PitchProfile2D {
  id: PitchType2D;
  label: string;
  shortName: string;
  badgeClass: string;
  paceBias: number;
  seamBias: number;
  spinBias: number;
  battingBias: number;
  deteriorationRate: number;
  surfaceTint: string;
  stripBaseColor?: string;
  tintColor?: string;
  description: string;
}

export interface WeatherProfile2D {
  id: WeatherCondition2D;
  label: string;
  shortName: string;
  swingBoost: number;
  spinPenalty: number;
  dewBoost: number;
  outfieldFactor: number;
  rainOpacity: number;
  skyOverlay?: string;
  delayChancePerOver: number;
}

export interface StadiumKitColors {
  primary: string;
  secondary: string;
  accent: string;
  trousers: string;
  helmet: string;
  pads: string;
  shortCode: string;
  sponsorText?: string;
  clubInitials?: string;
  bannerText?: string;
  bannerBgColor?: string;
  bannerTextColor?: string;
}

export interface BowlerPitchSynergy {
  tag: 'SUITS' | 'RISKY' | 'NEUTRAL';
  label: string;
  score: number;
  reason: string;
}

export interface HandednessMatchup {
  tone: 'batter' | 'bowler' | 'neutral';
  label: string;
  shortLabel: string;
  batterBoost: number;
  wicketBoost: number;
  turnFactor?: number;
}

export interface DlsMatchInfo {
  applied: boolean;
  originalOvers: number;
  revisedOvers: number;
  parScore: number | null;
  interruptionCount: number;
  oversLost: number;
  washedOut: boolean;
}

export interface CanvasBallOutcome {
  runs: number;
  isWicket: boolean;
  extraType: ExtraType;
  extraRuns: number;
  shotName: string;
  shotAngleRad: number;
  shotPower: number; // 0..1
  lofted: boolean;
  bannerText: string;
  bannerTone: 'gold' | 'emerald' | 'crimson' | 'neutral';
  umpireSignal: UmpireSignalType;
  dismissalType?: DismissalKind2D;
  speedKmh: number;
  turnDeg: number;
  seamDeg: number;
  bounceLabel: BounceCharacteristic;
  deliveryId: BowlingDeliveryId;
  deliveryName?: string;
  pitchNote?: string;
  commentary?: string;
  battingHand?: BattingHand2D;
  nonStrikerHand?: BattingHand2D;
  strikerStance?: BattingStanceId;
  bowlingArm?: BowlingArm2D;
  bowlingCategory?: BowlingCategory2D;
  bowlingStyle?: string;
  bowlingSide?: BowlingSide;
  shotType?: BallShotCategory;
  shotSwingArc?: ShotSwingArcType;
  wagonColor?: string;
  groundBounces?: number;
  shotDistanceRatio?: number;
  swingCurve?: number;
  spinTurn?: number;
  bounceNormX?: number;
  bounceNormY?: number;
  bounceHeightMult?: number;
  keptLow?: boolean;
  milestoneReached?: '50' | '100' | null;
}

export interface LiveBallOutcome2D {
  runs: number;
  isWicket: boolean;
  isLegalDelivery: boolean;
  extraType: ExtraType;
  extraRuns: number;
  dismissalType?: DismissalKind2D;
  howOutText: string;
  shotName: string;
  shotType?: BallShotCategory;
  shotSwingArc?: ShotSwingArcType;
  wagonColor?: string;
  groundBounces?: number;
  shotDistanceRatio?: number;
  deliveryId: BowlingDeliveryId;
  deliveryName: string;
  deliverySpeedKmh: number;
  turnDeg: number;
  seamDeg: number;
  swingCurve?: number;
  spinTurn?: number;
  bounceNormX?: number;
  bounceNormY?: number;
  bounceHeightMult?: number;
  keptLow?: boolean;
  bounceLabel: BounceCharacteristic;
  pitchNote: string;
  shotAngleDeg: number;
  shotAngleRad: number;
  shotDistance: number;
  shotZone: string;
  shotPower: number;
  lofted: boolean;
  bannerText: string;
  bannerTone: 'gold' | 'emerald' | 'crimson' | 'neutral';
  eventTag: string;
  umpireSignal: UmpireSignalType;
  commentary: string;
  fielderIndex?: number;
  battingHand?: BattingHand2D;
  strikerStance?: BattingStanceId;
  bowlingArm?: BowlingArm2D;
  bowlingCategory?: BowlingCategory2D;
  bowlingStyle?: string;
  bowlingSide?: BowlingSide;
}

export function mapAppPitchTo2D(pitchStr: string = ''): PitchType2D {
  const s = pitchStr.toLowerCase();
  if (s.includes('50m') || s.includes('action')) return 'ACTION_TRACK_50M';
  if (s.includes('green')) return 'GREEN_TOP';
  if (s.includes('dusty') || s.includes('spin')) return 'DUSTY_SPINNER';
  if (s.includes('paradise') || s.includes('flat') || s.includes('bat')) return 'BATTING_PARADISE';
  if (s.includes('dead') || s.includes('slow')) return 'DEAD_SLOW';
  if (s.includes('crack') || s.includes('worn')) return 'CRACKED_WORN';
  return 'BALANCED_SPORTING';
}

export function mapAppWeatherTo2D(weather?: string): WeatherCondition2D {
  const s = (weather || '').toLowerCase();
  if (s.includes('heavy') || s.includes('rain')) return 'LIGHT_DRIZZLE';
  if (s.includes('overcast') || s.includes('cloud')) return 'OVERCAST';
  if (s.includes('humid') || s.includes('dew')) return 'HUMID';
  if (s.includes('dry')) return 'DRY';
  if (s.includes('light')) return 'BAD_LIGHT';
  return 'SUNNY';
}

export function getShortPlayerName(name: string): string {
  const parts = (name || 'Player').trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || 'Player';
  return `${parts[0][0]}. ${parts.slice(1).join(' ')}`;
}

export function getFormatShortCode(format: Format | string): 'T10' | 'T20' | 'ODI' | 'FC' {
  const f = String(format);
  if (f.includes('6ixty') || f.includes('T10')) return 'T10';
  if (f.includes('One-Day') || f.includes('ODI') || f.includes('Cup')) return 'ODI';
  if (f.includes('Shield') || f.includes('First-Class')) return 'FC';
  return 'T20';
}

export function derivePlayerBowlingProfile(p: Player | null | undefined): {
  category: BowlingCategory2D;
  arm: BowlingArm2D;
  styleLabel: string;
} {
  if (!p) return { category: 'Fast-Medium', arm: 'Right-Arm', styleLabel: 'Right-Arm Fast-Medium' };
  const arm: BowlingArm2D = p.bowlingHand === 'L' ? 'Left-Arm' : 'Right-Arm';
  const sub = p.bowlingSubType;
  if (sub === 'ls') return { category: 'Spin', arm, styleLabel: arm === 'Left-Arm' ? 'Left-Arm Wrist Spin' : 'Right-Arm Leg-Spin' };
  if (sub === 'os' || sub === 'lals' || sub === 'laos' || sub === 'lac' || p.role === 'SB') {
    return { category: 'Spin', arm, styleLabel: `${arm} Off-Spin` };
  }
  if (sub === 'fb') return { category: 'Fast', arm, styleLabel: `${arm} Fast` };
  if (sub === 'fbs') return { category: 'Fast-Medium', arm, styleLabel: `${arm} Fast-Medium` };
  if (sub === 'mv' || sub === 'm') return { category: 'Medium', arm, styleLabel: `${arm} Medium` };
  if (p.role === 'BL') return { category: 'Fast', arm, styleLabel: `${arm} Fast` };
  return { category: 'Medium', arm, styleLabel: `${arm} Medium` };
}

export function deriveBattingHand2D(p: Player | null | undefined): BattingHand2D {
  return p?.battingHand === 'L' ? 'LHB' : 'RHB';
}

export function derivePlayerStance(p: Player | null | undefined): BattingStanceId {
  if (!p) return 'Classic Orthodox';
  if (p.isPowerHitter) return p.style === 'A' ? 'Open-Chest Power' : 'High-Backlift Aggressive';
  if (p.isFinisher) return 'Unorthodox Front-On';
  if (p.style === 'A') return p.isOpener ? 'Trigger-Step Shuffle' : 'High-Backlift Aggressive';
  if (p.style === 'D') return p.role === 'BL' || p.role === 'SB' ? 'Wide-Base Anchor' : 'Deep Crouch';
  if (p.isOpener) return 'Tall Upright';
  return p.battingSkill >= 76 ? 'Closed-Off Technical' : 'Classic Orthodox';
}

export function extractOutfieldSpeedNum(ground?: Ground): number {
  const sp = ground?.outfieldSpeed;
  if (sp === 'Lightning') return 1.12;
  if (sp === 'Fast') return 1.07;
  if (sp === 'Slow') return 0.9;
  return 1.0;
}

// --- broadcastEngineData ---
export const ALL_BATTING_STANCES: BattingStanceId[] = [
  'Classic Orthodox',
  'Tall Upright',
  'Deep Crouch',
  'Open-Chest Power',
  'High-Backlift Aggressive',
  'Wide-Base Anchor',
  'Closed-Off Technical',
  'Trigger-Step Shuffle',
  'Unorthodox Front-On',
];

export const BATTING_STANCE_PROFILES: Record<BattingStanceId, BattingStanceProfile> = {
  'Classic Orthodox': {
    id: 'Classic Orthodox',
    shortTag: 'Orthodox',
    postureSummary:
      'Balanced upright poise with high front elbow — crisp drives and dependable all-round consistency.',
    traitBadge: 'Balanced Drives',
    boundaryMod: 0.012,
    sixMod: 0.0,
    wicketMod: -0.008,
    dotMod: -0.008,
    bouncyBonus: 0.01,
    lowBounceBonus: 0.01,
    seamBonus: 0.012,
    paceBonus: 0.008,
    spinBonus: 0.008,
    preferredShots: ['Cover Drive', 'Straight Drive', 'On Drive', 'Back-Foot Punch'],
    scaleX: 1.0,
    scaleY: 1.0,
    leanRad: 0.0,
    creaseDx: 0,
    triggerStepAmp: 1.2,
    batTapAmp: 1.2,
    swingArcScale: 1.0,
  },
  'Tall Upright': {
    id: 'Tall Upright',
    shortTag: 'Tall Upright',
    postureSummary:
      'Tall stance with elevated hands — excels on bouncy pace tracks with pulls and crisp straight drives.',
    traitBadge: 'Bouncy Track Ace',
    boundaryMod: 0.014,
    sixMod: 0.02,
    wicketMod: -0.004,
    dotMod: -0.005,
    bouncyBonus: 0.036,
    lowBounceBonus: -0.016,
    seamBonus: 0.005,
    paceBonus: 0.022,
    spinBonus: 0.0,
    preferredShots: ['Pull Shot', 'Hook Shot', 'Straight Drive', 'Back-Foot Punch'],
    scaleX: 0.96,
    scaleY: 1.07,
    leanRad: -0.03,
    creaseDx: 2,
    triggerStepAmp: 0.8,
    batTapAmp: 1.5,
    swingArcScale: 1.08,
  },
  'Deep Crouch': {
    id: 'Deep Crouch',
    shortTag: 'Deep Crouch',
    postureSummary:
      'Low center of gravity and compact guard — thrives against low bounce, cutters, sweeps, and cuts.',
    traitBadge: 'Low-Bounce & Sweep',
    boundaryMod: 0.01,
    sixMod: -0.01,
    wicketMod: -0.009,
    dotMod: -0.012,
    bouncyBonus: -0.014,
    lowBounceBonus: 0.04,
    seamBonus: 0.008,
    paceBonus: 0.0,
    spinBonus: 0.028,
    preferredShots: ['Sweep', 'Paddle Sweep', 'Square Cut', 'Late Cut'],
    scaleX: 1.06,
    scaleY: 0.9,
    leanRad: 0.07,
    creaseDx: 3,
    triggerStepAmp: 1.0,
    batTapAmp: 0.9,
    swingArcScale: 0.96,
  },
  'Open-Chest Power': {
    id: 'Open-Chest Power',
    shortTag: 'Open-Chest',
    postureSummary:
      'Chest opened toward the bowler on a wide power base — unleashes heavy boundary and six-hitting torque.',
    traitBadge: '+Six & Power',
    boundaryMod: 0.032,
    sixMod: 0.065,
    wicketMod: 0.012,
    dotMod: -0.01,
    bouncyBonus: 0.015,
    lowBounceBonus: -0.008,
    seamBonus: -0.012,
    paceBonus: 0.014,
    spinBonus: 0.012,
    preferredShots: ['Cow Corner Slog', 'Long-On Six', 'Pull Shot', 'Helicopter Shot'],
    scaleX: 1.05,
    scaleY: 0.99,
    leanRad: -0.05,
    creaseDx: -2,
    triggerStepAmp: 1.4,
    batTapAmp: 1.8,
    swingArcScale: 1.18,
  },
  'High-Backlift Aggressive': {
    id: 'High-Backlift Aggressive',
    shortTag: 'High-Backlift',
    postureSummary:
      'Elevated bat backlift before release — explosive bat speed powering cover drives and lofted extra-cover hits.',
    traitBadge: 'Explosive Loft',
    boundaryMod: 0.028,
    sixMod: 0.052,
    wicketMod: 0.01,
    dotMod: -0.015,
    bouncyBonus: 0.012,
    lowBounceBonus: -0.01,
    seamBonus: -0.008,
    paceBonus: 0.01,
    spinBonus: 0.018,
    preferredShots: ['Lofted Extra Cover', 'Inside-Out Loft', 'Cover Drive', 'Down-the-Track Six'],
    scaleX: 1.01,
    scaleY: 1.02,
    leanRad: -0.065,
    creaseDx: -1,
    triggerStepAmp: 1.6,
    batTapAmp: 2.3,
    swingArcScale: 1.22,
  },
  'Wide-Base Anchor': {
    id: 'Wide-Base Anchor',
    shortTag: 'Wide Anchor',
    postureSummary:
      'Planted wide stance with a rock-steady head — supreme defense, low wicket risk, and crisp strike rotation.',
    traitBadge: 'Low Risk Anchor',
    boundaryMod: -0.012,
    sixMod: -0.035,
    wicketMod: -0.02,
    dotMod: -0.018,
    bouncyBonus: 0.01,
    lowBounceBonus: 0.015,
    seamBonus: 0.02,
    paceBonus: 0.01,
    spinBonus: 0.014,
    preferredShots: ['Forward Defense', 'On Drive', 'Leg Glance', 'Straight Drive'],
    scaleX: 1.09,
    scaleY: 0.94,
    leanRad: 0.02,
    creaseDx: 2,
    triggerStepAmp: 0.4,
    batTapAmp: 0.6,
    swingArcScale: 0.92,
  },
  'Closed-Off Technical': {
    id: 'Closed-Off Technical',
    shortTag: 'Closed-Off',
    postureSummary:
      'Closed side-on front shoulder — neutralizes late seam and swing while whipping crisp leg-side flicks.',
    traitBadge: 'Anti-Seam & Flicks',
    boundaryMod: 0.008,
    sixMod: -0.012,
    wicketMod: -0.014,
    dotMod: -0.006,
    bouncyBonus: 0.005,
    lowBounceBonus: 0.012,
    seamBonus: 0.036,
    paceBonus: 0.012,
    spinBonus: 0.006,
    preferredShots: ['Flick', 'Leg Glance', 'On Drive', 'Dab to Third Man'],
    scaleX: 0.95,
    scaleY: 1.01,
    leanRad: 0.045,
    creaseDx: 1,
    triggerStepAmp: 0.9,
    batTapAmp: 1.0,
    swingArcScale: 0.98,
  },
  'Trigger-Step Shuffle': {
    id: 'Trigger-Step Shuffle',
    shortTag: 'Trigger-Step',
    postureSummary:
      'Dynamic pre-delivery press across the stumps — nimble against express pace, piercing gaps and ramping scoops.',
    traitBadge: 'Pace & Gap Nimble',
    boundaryMod: 0.018,
    sixMod: 0.022,
    wicketMod: -0.005,
    dotMod: -0.022,
    bouncyBonus: 0.014,
    lowBounceBonus: 0.008,
    seamBonus: 0.014,
    paceBonus: 0.034,
    spinBonus: 0.01,
    preferredShots: ['Scoop / Ramp', 'Upper Cut', 'Flick', 'Square Drive'],
    scaleX: 1.01,
    scaleY: 0.97,
    leanRad: 0.03,
    creaseDx: 0,
    triggerStepAmp: 5.5,
    batTapAmp: 2.0,
    swingArcScale: 1.06,
  },
  'Unorthodox Front-On': {
    id: 'Unorthodox Front-On',
    shortTag: 'Front-On 360',
    postureSummary:
      'Chest-on stance facing the bowler — disrupts bowler lines with inventive square, reverse, and leg-side hitting.',
    traitBadge: '360° Line Disruptor',
    boundaryMod: 0.025,
    sixMod: 0.042,
    wicketMod: 0.006,
    dotMod: -0.024,
    bouncyBonus: 0.008,
    lowBounceBonus: 0.012,
    seamBonus: 0.004,
    paceBonus: 0.016,
    spinBonus: 0.024,
    preferredShots: ['Reverse Sweep', 'Switch Hit', 'Scoop / Ramp', 'Pull Shot', 'Square Cut'],
    scaleX: 1.08,
    scaleY: 0.98,
    leanRad: -0.085,
    creaseDx: -4,
    triggerStepAmp: 3.6,
    batTapAmp: 1.8,
    swingArcScale: 1.14,
  },
};

export function getBattingStanceProfile(stance?: BattingStanceId | string): BattingStanceProfile {
  if (typeof stance === 'string' && stance in BATTING_STANCE_PROFILES) {
    return BATTING_STANCE_PROFILES[stance as BattingStanceId];
  }
  return BATTING_STANCE_PROFILES['Classic Orthodox'];
}

export const BOWLING_DELIVERIES: BowlingDeliveryDef[] = [
  {
    id: 'INSWINGER',
    name: 'Inswinger',
    shortName: 'Inswing',
    category: 'PACE',
    bounceDistFrac: 0.72,
    swingLateral: -0.75,
    seamSpinLateral: -0.35,
    speedFactor: 0.98,
    bounceFactor: 0.96,
    wicketBonus: 0.012,
    boundaryRisk: 0.0,
    lineBias: 0.15,
    pitchTargetRatio: 0.76,
    arcHeight: 18,
    swingCurve: 0.85,
    color: '#2dd4bf',
    description: 'Shapes back sharply into the batter onto leg/middle stump.',
  },
  {
    id: 'OUTSWINGER',
    name: 'Outswinger',
    shortName: 'Outswing',
    category: 'PACE',
    bounceDistFrac: 0.7,
    swingLateral: 0.8,
    seamSpinLateral: 0.4,
    speedFactor: 0.99,
    bounceFactor: 0.98,
    wicketBonus: 0.014,
    boundaryRisk: 0.01,
    lineBias: 0.55,
    pitchTargetRatio: 0.74,
    arcHeight: 19,
    swingCurve: -0.88,
    color: '#34d399',
    description: 'Moves away late outside off stump looking for the edge.',
  },
  {
    id: 'SEAM_UP',
    name: 'Seam Up',
    shortName: 'Seam Up',
    category: 'PACE',
    bounceDistFrac: 0.64,
    swingLateral: 0.2,
    seamSpinLateral: 0.55,
    speedFactor: 1.02,
    bounceFactor: 1.04,
    wicketBonus: 0.01,
    boundaryRisk: -0.01,
    lineBias: 0.3,
    pitchTargetRatio: 0.68,
    arcHeight: 20,
    swingCurve: -0.35,
    color: '#a7f3d0',
    description: 'Hits the deck hard on a good length and nips off the seam.',
  },
  {
    id: 'YORKER',
    name: 'Yorker',
    shortName: 'Yorker',
    category: 'PACE',
    bounceDistFrac: 0.94,
    swingLateral: -0.25,
    seamSpinLateral: 0.05,
    speedFactor: 1.04,
    bounceFactor: 0.68,
    wicketBonus: 0.016,
    boundaryRisk: -0.03,
    lineBias: 0.0,
    pitchTargetRatio: 0.93,
    arcHeight: 14,
    swingCurve: 0.15,
    color: '#38bdf8',
    description: 'Fired full right into the blockhole aiming at the base of the stumps.',
  },
  {
    id: 'BOUNCER',
    name: 'Bouncer',
    shortName: 'Bouncer',
    category: 'PACE',
    bounceDistFrac: 0.42,
    swingLateral: 0.05,
    seamSpinLateral: 0.12,
    speedFactor: 1.03,
    bounceFactor: 1.38,
    wicketBonus: 0.01,
    boundaryRisk: 0.03,
    lineBias: -0.1,
    pitchTargetRatio: 0.44,
    arcHeight: 34,
    swingCurve: -0.08,
    color: '#fb7185',
    description: 'Dug in short to test the batter around chest and helmet height.',
  },
  {
    id: 'SLOWER',
    name: 'Slower Ball',
    shortName: 'Slower',
    category: 'VARIATION',
    bounceDistFrac: 0.68,
    swingLateral: 0.12,
    seamSpinLateral: -0.18,
    speedFactor: 0.78,
    bounceFactor: 0.92,
    wicketBonus: 0.013,
    boundaryRisk: -0.015,
    lineBias: 0.2,
    pitchTargetRatio: 0.7,
    arcHeight: 30,
    swingCurve: 0.28,
    color: '#60a5fa',
    description: 'Disguised off-cutter taking pace off to deceive early swings.',
  },
  {
    id: 'OFF_BREAK',
    name: 'Off Break',
    shortName: 'Off Spin',
    category: 'SPIN',
    bounceDistFrac: 0.74,
    swingLateral: 0.25,
    seamSpinLateral: -0.95,
    speedFactor: 0.62,
    bounceFactor: 0.9,
    wicketBonus: 0.011,
    boundaryRisk: 0.005,
    lineBias: 0.35,
    pitchTargetRatio: 0.79,
    arcHeight: 42,
    swingCurve: 0.76,
    color: '#f5c542',
    description: 'Flighted spinner gripping the surface and turning back into RHB.',
  },
  {
    id: 'LEG_BREAK',
    name: 'Leg Break',
    shortName: 'Leg Spin',
    category: 'SPIN',
    bounceDistFrac: 0.73,
    swingLateral: -0.22,
    seamSpinLateral: 0.98,
    speedFactor: 0.6,
    bounceFactor: 0.95,
    wicketBonus: 0.015,
    boundaryRisk: 0.02,
    lineBias: 0.25,
    pitchTargetRatio: 0.77,
    arcHeight: 45,
    swingCurve: -0.82,
    color: '#fbbf24',
    description: 'Ripping leg-break pitching on middle and spinning past outside edge.',
  },
  {
    id: 'ARM_BALL',
    name: 'Arm Ball',
    shortName: 'Arm Ball',
    category: 'SPIN',
    bounceDistFrac: 0.77,
    swingLateral: 0.15,
    seamSpinLateral: 0.18,
    speedFactor: 0.68,
    bounceFactor: 0.82,
    wicketBonus: 0.013,
    boundaryRisk: -0.01,
    lineBias: 0.05,
    pitchTargetRatio: 0.81,
    arcHeight: 38,
    swingCurve: 0.22,
    color: '#c084fc',
    description: 'Slider pushed through quicker with minimal turn, skidding straight on.',
  },
];

export const FIELD_PRESETS_2D: Record<
  FieldPresetId2D,
  { id: FieldPresetId2D; shortName: string; label: string; catchMod: number; runSaveMod: number; boundaryLeakMod: number }
> = {
  ATTACKING: {
    id: 'ATTACKING',
    shortName: 'Attacking',
    label: 'Attacking Ring & Slips',
    catchMod: 0.016,
    runSaveMod: 0.04,
    boundaryLeakMod: 0.03,
  },
  BALANCED: {
    id: 'BALANCED',
    shortName: 'Balanced',
    label: 'Balanced Ring & Cover Sweepers',
    catchMod: 0.005,
    runSaveMod: 0.0,
    boundaryLeakMod: 0.0,
  },
  BOUNDARY: {
    id: 'BOUNDARY',
    shortName: 'Boundary',
    label: 'Deep Boundary Riders',
    catchMod: -0.005,
    runSaveMod: -0.05,
    boundaryLeakMod: -0.04,
  },
};

export const PITCH_PROFILES_2D: Record<PitchType2D, PitchProfile2D> = {
  BALANCED_SPORTING: {
    id: 'BALANCED_SPORTING',
    label: 'Balanced Sporting Pitch',
    shortName: 'Sporting',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    paceBias: 60,
    seamBias: 54,
    spinBias: 52,
    battingBias: 66,
    deteriorationRate: 1.0,
    surfaceTint: '#c8b282',
    stripBaseColor: '#c9b485',
    tintColor: 'rgba(132, 204, 22, 0.07)',
    description: 'Fair contest with true carry early and turn later.',
  },
  ACTION_TRACK_50M: {
    id: 'ACTION_TRACK_50M',
    label: '50m Action Track',
    shortName: 'Action Track',
    badgeClass: 'bg-amber-500/25 text-amber-300 border-amber-400/60',
    paceBias: 72,
    seamBias: 42,
    spinBias: 36,
    battingBias: 84,
    deteriorationRate: 0.75,
    surfaceTint: '#d6be8a',
    stripBaseColor: '#cfb186',
    tintColor: 'rgba(249, 115, 22, 0.10)',
    description: 'Lightning outfield, short square boundaries, high-scoring thrillers.',
  },
  GREEN_TOP: {
    id: 'GREEN_TOP',
    label: 'Green Top',
    shortName: 'Green Top',
    badgeClass: 'bg-teal-500/25 text-teal-300 border-teal-400/60',
    paceBias: 78,
    seamBias: 84,
    spinBias: 28,
    battingBias: 46,
    deteriorationRate: 0.85,
    surfaceTint: '#9fb474',
    stripBaseColor: '#9eb872',
    tintColor: 'rgba(34, 197, 94, 0.16)',
    description: 'Live grass seam movement and lively carry for pace bowlers.',
  },
  DUSTY_SPINNER: {
    id: 'DUSTY_SPINNER',
    label: "Dusty Spinner's Haven",
    shortName: 'Dusty Spin',
    badgeClass: 'bg-purple-500/25 text-purple-300 border-purple-400/60',
    paceBias: 42,
    seamBias: 34,
    spinBias: 86,
    battingBias: 52,
    deteriorationRate: 1.35,
    surfaceTint: '#c9a66b',
    stripBaseColor: '#c7a46a',
    tintColor: 'rgba(180, 96, 48, 0.22)',
    description: 'Dry surface offering sharp grip and vicious turn.',
  },
  BATTING_PARADISE: {
    id: 'BATTING_PARADISE',
    label: 'Batting Paradise',
    shortName: 'Flat Road',
    badgeClass: 'bg-yellow-500/25 text-yellow-200 border-yellow-400/60',
    paceBias: 56,
    seamBias: 28,
    spinBias: 32,
    battingBias: 88,
    deteriorationRate: 0.65,
    surfaceTint: '#dbc596',
    stripBaseColor: '#dec89a',
    tintColor: 'rgba(250, 204, 21, 0.14)',
    description: 'True pace and minimal lateral movement for big totals.',
  },
  DEAD_SLOW: {
    id: 'DEAD_SLOW',
    label: 'Dead Slow Track',
    shortName: 'Slow Track',
    badgeClass: 'bg-slate-600/30 text-slate-200 border-slate-400/50',
    paceBias: 30,
    seamBias: 40,
    spinBias: 64,
    battingBias: 48,
    deteriorationRate: 1.1,
    surfaceTint: '#b39f79',
    stripBaseColor: '#ad9872',
    tintColor: 'rgba(66, 52, 34, 0.18)',
    description: 'Low bounce and sluggish pace; cutters grip well.',
  },
  CRACKED_WORN: {
    id: 'CRACKED_WORN',
    label: 'Cracked Worn Surface',
    shortName: 'Cracked Worn',
    badgeClass: 'bg-orange-500/25 text-orange-300 border-orange-400/60',
    paceBias: 58,
    seamBias: 62,
    spinBias: 78,
    battingBias: 42,
    deteriorationRate: 1.45,
    surfaceTint: '#b89460',
    stripBaseColor: '#ba9662',
    tintColor: 'rgba(146, 64, 14, 0.20)',
    description: 'Variable bounce and sharp turn off rough patches.',
  },
};

export const WEATHER_PROFILES_2D: Record<WeatherCondition2D, WeatherProfile2D> = {
  SUNNY: {
    id: 'SUNNY',
    label: 'Clear & Sunny',
    shortName: 'SUNNY',
    swingBoost: 0,
    spinPenalty: 0,
    dewBoost: 0,
    outfieldFactor: 1.04,
    rainOpacity: 0,
    skyOverlay: 'rgba(255, 245, 210, 0.0)',
    delayChancePerOver: 0,
  },
  OVERCAST: {
    id: 'OVERCAST',
    label: 'Overcast Skies',
    shortName: 'OVERCAST',
    swingBoost: 16,
    spinPenalty: 2,
    dewBoost: 4,
    outfieldFactor: 0.96,
    rainOpacity: 0,
    skyOverlay: 'rgba(51, 65, 85, 0.20)',
    delayChancePerOver: 0.04,
  },
  HUMID: {
    id: 'HUMID',
    label: 'Humid & Heavy Air',
    shortName: 'HUMID',
    swingBoost: 12,
    spinPenalty: 10,
    dewBoost: 24,
    outfieldFactor: 0.98,
    rainOpacity: 0,
    skyOverlay: 'rgba(30, 58, 52, 0.14)',
    delayChancePerOver: 0.01,
  },
  DRY: {
    id: 'DRY',
    label: 'Hot & Dry',
    shortName: 'DRY',
    swingBoost: -4,
    spinPenalty: -10,
    dewBoost: -10,
    outfieldFactor: 1.07,
    rainOpacity: 0,
    skyOverlay: 'rgba(251, 191, 36, 0.05)',
    delayChancePerOver: 0,
  },
  LIGHT_DRIZZLE: {
    id: 'LIGHT_DRIZZLE',
    label: 'Light Drizzle',
    shortName: 'DRIZZLE',
    swingBoost: 18,
    spinPenalty: 16,
    dewBoost: 22,
    outfieldFactor: 0.89,
    rainOpacity: 0.45,
    skyOverlay: 'rgba(30, 41, 59, 0.28)',
    delayChancePerOver: 0.07,
  },
  HEAVY_RAIN: {
    id: 'HEAVY_RAIN',
    label: 'Heavy Rain',
    shortName: 'RAIN',
    swingBoost: 20,
    spinPenalty: 22,
    dewBoost: 30,
    outfieldFactor: 0.85,
    rainOpacity: 0.85,
    skyOverlay: 'rgba(15, 23, 42, 0.40)',
    delayChancePerOver: 0.25,
  },
  BAD_LIGHT: {
    id: 'BAD_LIGHT',
    label: 'Fading Bad Light',
    shortName: 'BAD LIGHT',
    swingBoost: 14,
    spinPenalty: 4,
    dewBoost: 10,
    outfieldFactor: 0.94,
    rainOpacity: 0.08,
    skyOverlay: 'rgba(30, 27, 46, 0.36)',
    delayChancePerOver: 0.1,
  },
};

export function getSafePitchProfile(pitch: PitchType2D): PitchProfile2D {
  return PITCH_PROFILES_2D[pitch] || PITCH_PROFILES_2D.BALANCED_SPORTING;
}

export function computeMatchLightPhase(
  startTime: MatchTimeOfDay,
  inningsNumber: 1 | 2,
  ballsBowled: number,
  maxBalls: number,
): LightPhase {
  if (startTime === 'NIGHT') return 'NIGHT';
  if (startTime === 'DAY') {
    return inningsNumber === 1 && ballsBowled < maxBalls * 0.3 ? 'MORNING' : 'DAY';
  }
  if (inningsNumber === 1) {
    return ballsBowled < maxBalls * 0.55 ? 'DAY' : 'TWILIGHT';
  }
  return ballsBowled < maxBalls * 0.25 ? 'TWILIGHT' : 'NIGHT';
}

export function computeLivePitchTelemetry(params: {
  pitch: PitchType2D;
  ground?: Ground;
  weatherCondition: WeatherCondition2D;
  lightPhase: LightPhase;
  startTime: MatchTimeOfDay;
  format: Format | string;
  inningsNumber: 1 | 2;
  ballsBowled: number;
  maxBalls: number;
}): PitchTelemetry {
  const prof = getSafePitchProfile(params.pitch);
  const weatherProf = WEATHER_PROFILES_2D[params.weatherCondition] || WEATHER_PROFILES_2D.SUNNY;
  const matchFrac = Math.min(1, params.ballsBowled / Math.max(1, params.maxBalls));
  const baseWear = params.inningsNumber === 2 ? 32 : 8;
  const pitchWear = Math.round(
    Math.max(4, Math.min(96, baseWear + matchFrac * 44 * prof.deteriorationRate)),
  );

  const dewBase =
    params.lightPhase === 'NIGHT'
      ? 48
      : params.lightPhase === 'TWILIGHT'
        ? 24
        : 6;
  const dewFactor = Math.round(
    Math.max(0, Math.min(95, dewBase + weatherProf.dewBoost + (params.inningsNumber === 2 ? 12 : 0))),
  );

  const paceBounce = Math.round(
    Math.max(15, Math.min(96, prof.paceBias - pitchWear * 0.16 + (params.weatherCondition === 'SUNNY' ? 4 : -2))),
  );
  const seamSwing = Math.round(
    Math.max(
      15,
      Math.min(
        96,
        prof.seamBias + weatherProf.swingBoost + (params.lightPhase === 'TWILIGHT' ? 8 : 0) - pitchWear * 0.14,
      ),
    ),
  );
  const spinTurn = Math.round(
    Math.max(
      14,
      Math.min(
        96,
        prof.spinBias + pitchWear * 0.34 - weatherProf.spinPenalty - (dewFactor > 45 ? 10 : 0),
      ),
    ),
  );
  const battingEase = Math.round(
    Math.max(
      22,
      Math.min(95, prof.battingBias - pitchWear * 0.12 + (dewFactor > 42 ? 8 : 0)),
    ),
  );

  const groundSpeed = extractOutfieldSpeedNum(params.ground);
  const outfieldSpeed = Number((groundSpeed * weatherProf.outfieldFactor).toFixed(2));
  const bounceHeightMult = Number(Math.max(0.55, Math.min(1.42, 0.74 + (paceBounce / 100) * 0.62)).toFixed(2));
  const variableLowBounceChance =
    params.pitch === 'CRACKED_WORN'
      ? Math.min(0.32, 0.12 + pitchWear * 0.0022)
      : params.pitch === 'DEAD_SLOW'
        ? 0.18
        : Math.max(0.02, pitchWear * 0.0012);

  return {
    paceBounce,
    seamSwing,
    spinTurn,
    battingEase,
    pitchWear,
    dewFactor,
    outfieldSpeed,
    bounceHeightMult,
    variableLowBounceChance,
  };
}

export function getBowlingStyleShortCode(bowlerOrStyle: Player | string | null | undefined): string {
  if (typeof bowlerOrStyle === 'string') {
    const low = bowlerOrStyle.toLowerCase();
    if (low.includes('left') && low.includes('wrist')) return 'LAWS';
    if (low.includes('left') && (low.includes('orthodox') || low.includes('spin'))) return 'SLA';
    if (low.includes('leg')) return 'RLS';
    if (low.includes('spin')) return 'ROS';
    if (low.includes('left') && low.includes('fast-medium')) return 'LFM';
    if (low.includes('left') && low.includes('fast')) return 'LAF';
    if (low.includes('left')) return 'LAM';
    if (low.includes('fast-medium') || low.includes('swing')) return 'RFM';
    if (low.includes('medium')) return 'RM';
    return 'RAF';
  }
  const bowler = bowlerOrStyle;
  if (!bowler) return 'RFM';
  const prof = derivePlayerBowlingProfile(bowler);
  const armPrefix = prof.arm === 'Left-Arm' ? 'L' : 'R';
  if (prof.category === 'Fast') return `${armPrefix}AF`;
  if (prof.category === 'Fast-Medium') return `${armPrefix}FM`;
  if (prof.category === 'Medium') return `${armPrefix}M`;
  const sub = bowler.bowlingSubType;
  if (sub === 'ls' || sub === 'lac') return prof.arm === 'Left-Arm' ? 'LWS' : 'RLS';
  return `${armPrefix}OS`;
}

export function getBowlerPitchSynergy(
  bowler: Player | null | undefined,
  pitch: PitchType2D,
  telemetry?: PitchTelemetry,
): BowlerPitchSynergy {
  const prof = derivePlayerBowlingProfile(bowler);
  const spinScore = telemetry?.spinTurn ?? getSafePitchProfile(pitch).spinBias;
  const seamScore = telemetry?.seamSwing ?? getSafePitchProfile(pitch).seamBias;
  const paceScore = telemetry?.paceBounce ?? getSafePitchProfile(pitch).paceBias;

  if (prof.category === 'Spin') {
    const score = (spinScore - 50) / 50;
    if (spinScore >= 65) return { tag: 'SUITS', label: 'SUITS', score, reason: 'Surface offers strong grip & turn' };
    if (spinScore <= 38 || (telemetry && telemetry.dewFactor > 55)) {
      return { tag: 'RISKY', label: 'RISKY', score, reason: 'Low grip or heavy dew makes spin slippery' };
    }
    return { tag: 'NEUTRAL', label: 'EVEN', score, reason: 'Balanced spin purchase' };
  }

  const paceMix = seamScore * 0.55 + paceScore * 0.45;
  const score = (paceMix - 50) / 50;
  if (paceMix >= 66) return { tag: 'SUITS', label: 'SUITS', score, reason: 'Seam & carry favor pace bowling' };
  if (paceMix <= 42) return { tag: 'RISKY', label: 'RISKY', score, reason: 'Flat/slow track limits pace penetration' };
  return { tag: 'NEUTRAL', label: 'EVEN', score, reason: 'Standard pace conditions' };
}

export function getHandednessMatchup(params: {
  batter: Player | null | undefined;
  bowler: Player | null | undefined;
  pitch: PitchType2D;
  weatherCondition: WeatherCondition2D;
  bowlingSide: BowlingSide;
  pitchTelemetry?: PitchTelemetry;
}): HandednessMatchup {
  const bHand = deriveBattingHand2D(params.batter);
  const prof = derivePlayerBowlingProfile(params.bowler);
  const isSpin = prof.category === 'Spin';
  const sameSideArm =
    (bHand === 'RHB' && prof.arm === 'Right-Arm') ||
    (bHand === 'LHB' && prof.arm === 'Left-Arm');

  let batterBoost = 0;
  let wicketBoost = 0;
  let turnFactor = isSpin ? (prof.arm === 'Left-Arm' ? 0.8 : -0.8) : prof.arm === 'Left-Arm' ? -0.35 : 0.35;
  let shortLabel = `${bHand} vs ${getBowlingStyleShortCode(params.bowler)}`;
  let label = `${bHand} facing ${prof.styleLabel} (${params.bowlingSide})`;
  let tone: HandednessMatchup['tone'] = 'neutral';

  if (isSpin) {
    const turnsAway =
      (bHand === 'RHB' && (params.bowler?.bowlingSubType === 'ls' || params.bowler?.bowlingSubType === 'laos' || params.bowler?.bowlingSubType === 'lals')) ||
      (bHand === 'LHB' && (params.bowler?.bowlingSubType === 'os' || params.bowler?.bowlingSubType === 'lac'));
    turnFactor = turnsAway ? (bHand === 'RHB' ? -0.95 : 0.95) : (bHand === 'RHB' ? 0.85 : -0.85);
    if (turnsAway) {
      wicketBoost += 0.015;
      tone = 'bowler';
      shortLabel = 'SPIN AWAY';
      label = `${bHand}: Ball spins away from outside edge`;
    } else {
      batterBoost += 0.02;
      tone = 'batter';
      shortLabel = 'HITS WITH SPIN';
      label = `${bHand}: Batter comfortably hits with the turn`;
    }
  } else if (prof.arm === 'Left-Arm' && bHand === 'RHB' && params.bowlingSide === 'OVER') {
    wicketBoost += 0.014;
    tone = 'bowler';
    shortLabel = 'LA ANGLE IN';
    label = 'Left-arm over-the-wicket angles dangerously across RHB';
  } else if (!sameSideArm && params.bowlingSide === 'AROUND') {
    batterBoost += 0.015;
    tone = 'batter';
    shortLabel = 'CLEAR ARC';
    label = `${bHand} sees clear swing arc from around the wicket`;
  }

  return { tone, label, shortLabel, batterBoost, wicketBoost, turnFactor };
}

export function getDefaultBowlingSide(
  bowler: Player | null | undefined,
  striker: Player | null | undefined,
): BowlingSide {
  const bHand = deriveBattingHand2D(striker);
  const prof = derivePlayerBowlingProfile(bowler);
  if (prof.arm === 'Right-Arm' && bHand === 'LHB') return 'AROUND';
  if (prof.arm === 'Left-Arm' && bHand === 'RHB' && prof.category === 'Spin') return 'AROUND';
  return 'OVER';
}

export function pickDefaultDeliveryForBowler(bowler?: Player | null): BowlingDeliveryId {
  if (!bowler) return 'SEAM_UP';
  const prof = derivePlayerBowlingProfile(bowler);
  if (prof.category === 'Spin') {
    if (bowler.bowlingSubType === 'ls' || bowler.bowlingSubType === 'lac') return 'LEG_BREAK';
    return 'OFF_BREAK';
  }
  if (prof.category === 'Fast') return 'YORKER';
  if (prof.category === 'Fast-Medium') return 'OUTSWINGER';
  return 'SEAM_UP';
}

export function pickAiDelivery(params: {
  bowler?: Player | null;
  pitch: PitchType2D;
  weatherCondition: WeatherCondition2D;
  ballsBowled: number;
  maxBalls: number;
}): BowlingDeliveryDef {
  const prof = derivePlayerBowlingProfile(params.bowler);
  const frac = params.ballsBowled / Math.max(1, params.maxBalls);
  let poolIds: BowlingDeliveryId[];

  if (prof.category === 'Spin') {
    poolIds =
      params.bowler?.bowlingSubType === 'ls' || params.bowler?.bowlingSubType === 'lac'
        ? ['LEG_BREAK', 'ARM_BALL', 'SLOWER']
        : ['OFF_BREAK', 'ARM_BALL', 'SLOWER'];
  } else if (frac > 0.72) {
    poolIds = ['YORKER', 'SLOWER', 'BOUNCER', 'SEAM_UP'];
  } else if (params.weatherCondition === 'OVERCAST' || params.pitch === 'GREEN_TOP' || frac < 0.25) {
    poolIds = ['OUTSWINGER', 'INSWINGER', 'SEAM_UP', 'BOUNCER'];
  } else {
    poolIds = ['SEAM_UP', 'SLOWER', 'INSWINGER', 'OUTSWINGER', 'YORKER', 'BOUNCER'];
  }

  const pickedId = poolIds[Math.floor(Math.random() * poolIds.length)];
  return BOWLING_DELIVERIES.find((d) => d.id === pickedId) ?? BOWLING_DELIVERIES[2];
}

// ============================================================================
// EXPANDED REAL CRICKET SHOT CATALOG (28 SHOTS)
// Angles relative to world stadium (left=-180/180 is straight, negative=off-side, positive=leg-side)
// ============================================================================
interface ShotTemplate {
  name: string;
  angleDeg: number;
  spreadDeg: number;
  lofted: boolean;
  bounces: number;
  batSwingArc: ShotSwingArcType;
  wagonColor: string;
  spinOnly?: boolean;
  paceOnly?: boolean;
}

const GROUND_DRIVE_SHOTS: ShotTemplate[] = [
  { name: 'Cover Drive', angleDeg: -128, spreadDeg: 14, lofted: false, bounces: 3, batSwingArc: 'DRIVE', wagonColor: '#2dd4bf' },
  { name: 'Straight Drive', angleDeg: -174, spreadDeg: 8, lofted: false, bounces: 3, batSwingArc: 'DRIVE', wagonColor: '#34d399' },
  { name: 'On Drive', angleDeg: 160, spreadDeg: 10, lofted: false, bounces: 3, batSwingArc: 'DRIVE', wagonColor: '#38bdf8' },
  { name: 'Square Drive', angleDeg: -102, spreadDeg: 12, lofted: false, bounces: 2, batSwingArc: 'DRIVE', wagonColor: '#14b8a6' },
  { name: 'Back-Foot Punch', angleDeg: -138, spreadDeg: 14, lofted: false, bounces: 3, batSwingArc: 'DRIVE', wagonColor: '#6ee7b7' },
  { name: 'Flick', angleDeg: 118, spreadDeg: 16, lofted: false, bounces: 3, batSwingArc: 'DRIVE', wagonColor: '#60a5fa' },
  { name: 'Leg Glance', angleDeg: 58, spreadDeg: 14, lofted: false, bounces: 3, batSwingArc: 'DRIVE', wagonColor: '#93c5fd' },
  { name: 'Square Cut', angleDeg: -76, spreadDeg: 14, lofted: false, bounces: 2, batSwingArc: 'CUT', wagonColor: '#5eead4' },
  { name: 'Late Cut', angleDeg: -36, spreadDeg: 12, lofted: false, bounces: 3, batSwingArc: 'CUT', wagonColor: '#99f6e4' },
  { name: 'Dab to Third Man', angleDeg: -24, spreadDeg: 10, lofted: false, bounces: 3, batSwingArc: 'CUT', wagonColor: '#a7f3d0' },
  { name: 'Sweep', angleDeg: 82, spreadDeg: 16, lofted: false, bounces: 2, batSwingArc: 'SWEEP', wagonColor: '#7dd3fc', spinOnly: true },
  { name: 'Paddle Sweep', angleDeg: 44, spreadDeg: 12, lofted: false, bounces: 3, batSwingArc: 'SWEEP', wagonColor: '#bae6fd', spinOnly: true },
  { name: 'Outside Edge', angleDeg: -28, spreadDeg: 10, lofted: false, bounces: 2, batSwingArc: 'EDGE', wagonColor: '#fda4af' },
];

const LOFTED_SIX_SHOTS: ShotTemplate[] = [
  { name: 'Lofted Extra Cover', angleDeg: -136, spreadDeg: 14, lofted: true, bounces: 0, batSwingArc: 'DRIVE', wagonColor: '#f5c542' },
  { name: 'Inside-Out Loft', angleDeg: -124, spreadDeg: 14, lofted: true, bounces: 0, batSwingArc: 'DRIVE', wagonColor: '#fbbf24' },
  { name: 'Pull Shot', angleDeg: 98, spreadDeg: 16, lofted: true, bounces: 0, batSwingArc: 'PULL', wagonColor: '#fb923c' },
  { name: 'Hook Shot', angleDeg: 64, spreadDeg: 16, lofted: true, bounces: 0, batSwingArc: 'PULL', wagonColor: '#f97316', paceOnly: true },
  { name: 'Upper Cut', angleDeg: -38, spreadDeg: 14, lofted: true, bounces: 0, batSwingArc: 'CUT', wagonColor: '#fde047', paceOnly: true },
  { name: 'Cow Corner Slog', angleDeg: 124, spreadDeg: 15, lofted: true, bounces: 0, batSwingArc: 'PULL', wagonColor: '#f59e0b' },
  { name: 'Long-On Six', angleDeg: 154, spreadDeg: 12, lofted: true, bounces: 0, batSwingArc: 'DRIVE', wagonColor: '#facc15' },
  { name: 'Down-the-Track Six', angleDeg: -166, spreadDeg: 12, lofted: true, bounces: 0, batSwingArc: 'DRIVE', wagonColor: '#eab308' },
  { name: 'Helicopter Shot', angleDeg: 138, spreadDeg: 14, lofted: true, bounces: 0, batSwingArc: 'PULL', wagonColor: '#fb7185', paceOnly: true },
  { name: 'Slog Sweep', angleDeg: 112, spreadDeg: 14, lofted: true, bounces: 0, batSwingArc: 'SWEEP', wagonColor: '#fde68a', spinOnly: true },
  { name: 'Reverse Sweep', angleDeg: -68, spreadDeg: 16, lofted: true, bounces: 0, batSwingArc: 'SWEEP', wagonColor: '#c084fc', spinOnly: true },
  { name: 'Switch Hit', angleDeg: -108, spreadDeg: 14, lofted: true, bounces: 0, batSwingArc: 'SWEEP', wagonColor: '#e879f9', spinOnly: true },
  { name: 'Scoop / Ramp', angleDeg: 24, spreadDeg: 14, lofted: true, bounces: 0, batSwingArc: 'SCOOP', wagonColor: '#f472b6' },
];

function pickShotTemplate(
  pool: ShotTemplate[],
  isSpin: boolean,
  battingHand: BattingHand2D,
  isShortPitch: boolean,
  isFullYorker: boolean,
  isEdge: boolean,
  pitch: PitchType2D,
  preferredShots: string[],
): {
  shotName: string;
  shotAngleRad: number;
  lofted: boolean;
  bounces: number;
  batSwingArc: ShotSwingArcType;
  wagonColor: string;
} {
  const handSign = battingHand === 'LHB' ? -1 : 1;

  if (isEdge) {
    const edgeTpl = GROUND_DRIVE_SHOTS.find((s) => s.name === 'Outside Edge') ?? pool[0];
    const deg = (edgeTpl.angleDeg + (Math.random() * 2 - 1) * edgeTpl.spreadDeg) * handSign;
    return {
      shotName: edgeTpl.name,
      shotAngleRad: (deg * Math.PI) / 180,
      lofted: false,
      bounces: 1,
      batSwingArc: 'EDGE',
      wagonColor: edgeTpl.wagonColor,
    };
  }

  let filtered = pool.filter((s) => {
    if (s.name === 'Outside Edge') return false;
    if (s.spinOnly && !isSpin) return false;
    if (s.paceOnly && isSpin) return false;
    return true;
  });

  if (isShortPitch || (pitch === 'ACTION_TRACK_50M' && !isSpin && Math.random() < 0.45)) {
    const shortPool = filtered.filter((s) =>
      ['Pull Shot', 'Hook Shot', 'Upper Cut', 'Square Cut', 'Late Cut', 'Back-Foot Punch'].includes(s.name),
    );
    if (shortPool.length > 0) filtered = shortPool;
  } else if (pitch === 'DUSTY_SPINNER' && isSpin && Math.random() < 0.56) {
    const sweepPool = filtered.filter((s) =>
      ['Sweep', 'Paddle Sweep', 'Slog Sweep', 'Reverse Sweep', 'Switch Hit'].includes(s.name),
    );
    if (sweepPool.length > 0) filtered = sweepPool;
  } else if (pitch === 'BATTING_PARADISE' && Math.random() < 0.45) {
    const drivePool = filtered.filter((s) =>
      ['Cover Drive', 'Straight Drive', 'On Drive', 'Square Drive', 'Lofted Extra Cover', 'Inside-Out Loft', 'Long-On Six'].includes(s.name),
    );
    if (drivePool.length > 0) filtered = drivePool;
  } else if (isFullYorker) {
    const fullPool = filtered.filter((s) =>
      ['Helicopter Shot', 'Scoop / Ramp', 'Straight Drive', 'On Drive', 'Flick', 'Cover Drive', 'Long-On Six'].includes(s.name),
    );
    if (fullPool.length > 0) filtered = fullPool;
  }

  let usePool = filtered.length > 0 ? filtered : pool;
  if (preferredShots.length > 0 && Math.random() < 0.42) {
    const stancePool = usePool.filter((s) => preferredShots.includes(s.name));
    if (stancePool.length > 0) usePool = stancePool;
  }

  const tpl = usePool[Math.floor(Math.random() * usePool.length)];
  const deg = (tpl.angleDeg + (Math.random() * 2 - 1) * tpl.spreadDeg) * handSign;
  return {
    shotName: tpl.name,
    shotAngleRad: (deg * Math.PI) / 180,
    lofted: tpl.lofted,
    bounces: tpl.bounces,
    batSwingArc: tpl.batSwingArc,
    wagonColor: tpl.wagonColor,
  };
}

export function resolveLiveBall2D(params: {
  batter: Player;
  bowler: Player;
  format: Format | string;
  pitch: PitchType2D;
  ground?: Ground;
  fieldPreset: FieldPresetId2D;
  battingAggression: number; // 1..100
  bowlingIntensity: number; // 1..100
  pitchWear: number; // 0..1
  wicketsLost: number;
  ballsBowled: number;
  maxBalls: number;
  inningsNumber: 1 | 2;
  lightPhase: LightPhase;
  startTime: MatchTimeOfDay;
  pitchTelemetry: PitchTelemetry;
  deliveryDef?: BowlingDeliveryDef;
  weatherCondition: WeatherCondition2D;
  bowlingSide: BowlingSide;
  strikerStance?: BattingStanceId;
}): LiveBallOutcome2D {
  const {
    batter,
    bowler,
    format,
    pitch,
    ground,
    fieldPreset,
    battingAggression,
    bowlingIntensity,
    wicketsLost,
    pitchTelemetry,
    weatherCondition,
    bowlingSide,
  } = params;

  const del =
    params.deliveryDef ??
    pickAiDelivery({
      bowler,
      pitch,
      weatherCondition,
      ballsBowled: params.ballsBowled,
      maxBalls: params.maxBalls,
    });

  const bowlProf = derivePlayerBowlingProfile(bowler);
  const batHand = deriveBattingHand2D(batter);
  const strikerStance = params.strikerStance ?? derivePlayerStance(batter);
  const stanceProf = getBattingStanceProfile(strikerStance);
  const fieldCfg = FIELD_PRESETS_2D[fieldPreset] || FIELD_PRESETS_2D.BALANCED;
  const fmtCode = getFormatShortCode(format);

  // Speed gun calculation
  const baseSpeed =
    bowlProf.category === 'Fast'
      ? 143
      : bowlProf.category === 'Fast-Medium'
        ? 133
        : bowlProf.category === 'Medium'
          ? 121
          : 87;
  const speedNoise = (Math.random() - 0.5) * 7;
  const intensityShift = ((bowlingIntensity - 55) / 45) * (bowlProf.category === 'Spin' ? 4 : 6);
  const deliverySpeedKmh = Math.round(
    Math.max(70, Math.min(156, baseSpeed * del.speedFactor + intensityShift + speedNoise)),
  );

  // Turn & Seam metrics
  const isSpin = bowlProf.category === 'Spin' || del.category === 'SPIN';
  const turnDeg = isSpin
    ? Number((Math.abs(del.seamSpinLateral) * (1.8 + (pitchTelemetry.spinTurn / 100) * 3.8) + Math.random() * 1.1).toFixed(1))
    : 0;
  const seamDeg = !isSpin
    ? Number((Math.abs(del.swingLateral * 0.5 + del.seamSpinLateral * 0.5) * (1.2 + (pitchTelemetry.seamSwing / 100) * 2.6) + Math.random() * 0.8).toFixed(1))
    : 0;

  const isShortPitch = del.id === 'BOUNCER';
  const isFullYorker = del.id === 'YORKER';
  const keptLow = !isShortPitch && Math.random() < (pitchTelemetry.variableLowBounceChance ?? 0.04);
  const bounceHeightMult = keptLow
    ? Number(Math.max(0.45, (pitchTelemetry.bounceHeightMult ?? 1.0) * 0.58).toFixed(2))
    : pitchTelemetry.bounceHeightMult ?? 1.0;

  let bounceLabel: BounceCharacteristic = 'TRUE';
  if (keptLow || del.id === 'YORKER' || pitchTelemetry.paceBounce <= 38) bounceLabel = 'LOW';
  else if (pitchTelemetry.dewFactor >= 52) bounceLabel = 'SKIDDY';
  else if (del.id === 'BOUNCER' || pitchTelemetry.paceBounce >= 74) bounceLabel = 'STEEP';
  else if (pitch === 'CRACKED_WORN' && Math.random() < 0.35) bounceLabel = 'VARIABLE';
  else if (pitch === 'DEAD_SLOW') bounceLabel = 'SPONGY';

  const armSign = bowlProf.arm === 'Left-Arm' ? -1 : 1;
  const seamMult = 0.65 + (pitchTelemetry.seamSwing / 100) * 1.1;
  const swingCurve = Number(
    ((del.swingCurve ?? del.swingLateral) * armSign * seamMult * (isSpin ? 0.35 : 1)).toFixed(2),
  );
  const spinTurn = Number(
    (isSpin
      ? (del.seamSpinLateral * (0.65 + (pitchTelemetry.spinTurn / 100) * 0.9))
      : (del.seamSpinLateral * 0.45 * seamMult)
    ).toFixed(2),
  );
  const bounceNormX = Math.max(
    0.25,
    Math.min(0.96, (del.pitchTargetRatio ?? del.bounceDistFrac) + (Math.random() * 0.12 - 0.06)),
  );
  const bounceNormY = Math.max(
    -0.88,
    Math.min(0.88, (batHand === 'LHB' ? 0.16 : -0.16) - swingCurve * 0.22 + (Math.random() * 0.5 - 0.25)),
  );

  // Extras (Wides / No-Balls)
  const aggControl = (bowlingIntensity - 60) / 100;
  const wideChance = Math.max(0.012, 0.025 + aggControl * 0.018 + (del.id === 'BOUNCER' || del.id === 'OUTSWINGER' ? 0.01 : 0));
  const noBallChance = Math.max(0.005, 0.009 + Math.max(0, aggControl) * 0.012);

  const sharedMeta = {
    battingHand: batHand,
    strikerStance,
    bowlingArm: bowlProf.arm,
    bowlingCategory: bowlProf.category,
    bowlingStyle: bowlProf.styleLabel,
    bowlingSide,
    swingCurve,
    spinTurn,
    bounceNormX,
    bounceNormY,
    bounceHeightMult,
    keptLow,
  };

  const rollExtra = Math.random();
  if (rollExtra < wideChance) {
    const byeExtra = Math.random() < 0.08 ? 2 : 1;
    const deg = batHand === 'LHB' ? -168 : 168;
    const angleRad = (deg * Math.PI) / 180;
    const shotAngleDeg = ((deg % 360) + 360) % 360;
    return {
      runs: 0,
      isWicket: false,
      isLegalDelivery: false,
      extraType: 'WIDE',
      extraRuns: byeExtra,
      howOutText: '',
      shotName: 'Leave',
      shotType: 'EXTRA',
      shotSwingArc: 'DEFENSE',
      wagonColor: '#94a3b8',
      groundBounces: 1,
      shotDistanceRatio: 0.08,
      deliveryId: del.id,
      deliveryName: del.name,
      deliverySpeedKmh,
      turnDeg,
      seamDeg,
      bounceLabel,
      pitchNote: del.lineBias > 0.3 ? 'Drifted outside off tramline' : 'Strayed down leg',
      shotAngleDeg,
      shotAngleRad: angleRad,
      shotDistance: 12,
      shotZone: getZoneFromAngle(shotAngleDeg),
      shotPower: 0.2,
      lofted: false,
      bannerText: byeExtra > 1 ? `WIDE +${byeExtra - 1}` : 'WIDE',
      bannerTone: 'neutral',
      eventTag: byeExtra > 1 ? `Wd+${byeExtra - 1}` : 'Wd',
      umpireSignal: 'WIDE',
      commentary: `Wide signalled! ${bowler.name} strays off target at ${deliverySpeedKmh} km/h — ${byeExtra} extra${byeExtra > 1 ? 's' : ''}.`,
      ...sharedMeta,
      bounceNormY: batHand === 'LHB' ? -0.92 : 0.92,
    };
  }

  if (rollExtra < wideChance + noBallChance) {
    const nbExtra = Math.random() < 0.18 ? 2 : 1;
    const deg = 180;
    const angleRad = Math.PI;
    return {
      runs: 0,
      isWicket: false,
      isLegalDelivery: false,
      extraType: 'NO_BALL',
      extraRuns: nbExtra,
      howOutText: '',
      shotName: 'Forward Defense',
      shotType: 'EXTRA',
      shotSwingArc: 'DEFENSE',
      wagonColor: '#f5c542',
      groundBounces: 1,
      shotDistanceRatio: 0.12,
      deliveryId: del.id,
      deliveryName: del.name,
      deliverySpeedKmh,
      turnDeg,
      seamDeg,
      bounceLabel,
      pitchNote: 'Overstepped front crease',
      shotAngleDeg: deg,
      shotAngleRad: angleRad,
      shotDistance: 18,
      shotZone: getZoneFromAngle(deg),
      shotPower: 0.3,
      lofted: false,
      bannerText: 'NO BALL!',
      bannerTone: 'crimson',
      eventTag: 'NB',
      umpireSignal: 'NO_BALL',
      commentary: `NO BALL! ${bowler.name} oversteps the popping crease (${deliverySpeedKmh} km/h). Extra run added.`,
      ...sharedMeta,
    };
  }

  // Compute Core Outcome Probabilities (with Stance + Pitch + Handedness)
  const matchup = getHandednessMatchup({
    batter,
    bowler,
    pitch,
    weatherCondition,
    bowlingSide,
    pitchTelemetry,
  });

  const batSkill = (batter.battingSkill || 60) + (batter.isPowerHitter ? 4 : 0) + (batter.style === 'A' ? 2 : 0);
  const bowlSkill = (bowler.secondarySkill || 60) + (bowler.isDeathBowler && params.ballsBowled / Math.max(1, params.maxBalls) > 0.7 ? 5 : 0);
  const skillEdge = (batSkill - bowlSkill) / 100;

  const aggNorm = battingAggression / 100;
  const intNorm = bowlingIntensity / 100;
  const formatPaceFactor = fmtCode === 'T10' ? 1.24 : fmtCode === 'T20' ? 1.0 : fmtCode === 'ODI' ? 0.85 : 0.72;
  const easeMod = (pitchTelemetry.battingEase - 55) / 150;

  const stancePitchEdge =
    (pitchTelemetry.paceBounce >= 74 ? stanceProf.bouncyBonus : 0) +
    (pitch === 'DEAD_SLOW' || keptLow ? stanceProf.lowBounceBonus : 0) +
    (pitch === 'GREEN_TOP' || pitchTelemetry.seamSwing >= 70 ? stanceProf.seamBonus : 0) +
    (isSpin ? stanceProf.spinBonus : stanceProf.paceBonus);

  const wicketTailMod = wicketsLost >= 7 ? 0.022 : wicketsLost >= 5 ? 0.01 : 0;
  let wicketProb =
    0.042 +
    (aggNorm - 0.5) * 0.055 +
    (intNorm - 0.5) * 0.018 +
    del.wicketBonus +
    fieldCfg.catchMod +
    matchup.wicketBoost +
    stanceProf.wicketMod * 0.4 -
    stancePitchEdge * 0.14 +
    wicketTailMod -
    skillEdge * 0.045 -
    easeMod * 0.035;
  if (bowler.bowlingSubType && batter.weaknesses?.includes(bowler.bowlingSubType)) {
    wicketProb += 0.022;
  }
  wicketProb = Math.max(0.015, Math.min(0.24, wicketProb * (fmtCode === 'FC' ? 0.88 : 1.0)));

  let sixProb =
    (0.045 +
      Math.max(0, aggNorm - 0.35) * 0.14 +
      skillEdge * 0.05 +
      del.boundaryRisk +
      stanceProf.sixMod * 0.35 +
      (pitch === 'ACTION_TRACK_50M' ? 0.025 : 0) -
      fieldCfg.boundaryLeakMod * -0.5) *
    formatPaceFactor;
  if (batter.isPowerHitter) sixProb += 0.02;
  sixProb = Math.max(0.01, Math.min(0.26, sixProb));

  let fourProb =
    (0.11 +
      aggNorm * 0.11 +
      skillEdge * 0.06 +
      easeMod * 0.05 +
      stanceProf.boundaryMod * 0.4 +
      stancePitchEdge * 0.18 +
      (pitchTelemetry.outfieldSpeed - 1) * 0.22 -
      fieldCfg.boundaryLeakMod) *
    (fmtCode === 'FC' ? 0.9 : 1.0);
  fourProb = Math.max(0.04, Math.min(0.32, fourProb));

  const doubleProb = Math.max(0.05, 0.095 + easeMod * 0.03 - aggNorm * 0.02);
  const tripleProb = Math.random() < 0.4 && ground?.boundarySize === 'Large' ? 0.015 : 0.008;
  const singleProb = Math.max(0.18, 0.32 + fieldCfg.runSaveMod * -0.5 + (1 - aggNorm) * 0.06 - stanceProf.dotMod * 0.3);

  const roll = Math.random();
  let runs = 0;
  let isWicket = false;
  let dismissalType: DismissalKind2D | undefined;
  let howOutText = '';
  let shotName = 'Forward Defense';
  let lofted = false;
  let shotPower = 0.25;
  let angleRad = Math.PI;
  let extraType: ExtraType = 'NONE';
  let extraRuns = 0;
  let shotType: BallShotCategory = 'DEFENSE';
  let shotSwingArc: ShotSwingArcType = 'DEFENSE';
  let wagonColor = '#94a3b8';
  let groundBounces = 1;
  let shotDistanceRatio = 0.24;

  if (roll < wicketProb) {
    isWicket = true;
    runs = 0;
    const dRoll = Math.random();
    if (del.id === 'YORKER' && dRoll < 0.55) dismissalType = 'BOWLED';
    else if (isSpin && dRoll < 0.22) dismissalType = 'STUMPED';
    else if (dRoll < 0.28) dismissalType = 'BOWLED';
    else if (dRoll < 0.44) dismissalType = 'LBW';
    else if (dRoll < 0.95) dismissalType = 'CAUGHT';
    else dismissalType = 'RUN_OUT';

    if (dismissalType === 'BOWLED') {
      shotName = 'Cleaned Up!';
      shotType = 'DEFENSE';
      shotSwingArc = 'DEFENSE';
      angleRad = Math.PI;
      shotDistanceRatio = 0.06;
      howOutText = `b ${bowler.name}`;
    } else if (dismissalType === 'LBW') {
      shotName = 'Trapped in Front';
      shotType = 'DEFENSE';
      shotSwingArc = 'DEFENSE';
      angleRad = Math.PI * 0.92;
      shotDistanceRatio = 0.08;
      howOutText = `lbw b ${bowler.name}`;
    } else if (dismissalType === 'STUMPED') {
      shotName = 'Beaten in Flight';
      shotType = 'DEFENSE';
      shotSwingArc = 'DRIVE';
      angleRad = Math.PI * 0.85;
      shotDistanceRatio = 0.06;
      howOutText = `st †Keeper b ${bowler.name}`;
    } else if (dismissalType === 'RUN_OUT') {
      const tpl = pickShotTemplate(
        GROUND_DRIVE_SHOTS,
        isSpin,
        batHand,
        isShortPitch,
        isFullYorker,
        false,
        pitch,
        stanceProf.preferredShots,
      );
      shotName = tpl.shotName;
      shotType = 'GROUND';
      shotSwingArc = tpl.batSwingArc;
      wagonColor = '#fb7185';
      angleRad = tpl.shotAngleRad;
      shotPower = 0.48;
      shotDistanceRatio = 0.44;
      howOutText = 'run out';
    } else {
      const isSlipEdge = !isSpin && (del.id === 'OUTSWINGER' || del.id === 'SEAM_UP') && Math.random() < 0.4;
      const tpl = pickShotTemplate(
        aggNorm > 0.6 ? LOFTED_SIX_SHOTS : GROUND_DRIVE_SHOTS,
        isSpin,
        batHand,
        isShortPitch,
        isFullYorker,
        isSlipEdge,
        pitch,
        stanceProf.preferredShots,
      );
      lofted = !isSlipEdge;
      shotPower = isSlipEdge ? 0.42 : 0.68;
      shotName = tpl.shotName;
      shotType = isSlipEdge ? 'GROUND' : 'LOFTED';
      shotSwingArc = tpl.batSwingArc;
      wagonColor = '#fb7185';
      angleRad = tpl.shotAngleRad;
      shotDistanceRatio = isSlipEdge ? 0.32 : 0.62 + Math.random() * 0.24;
      howOutText = isSlipEdge ? `c wk/slip b ${bowler.name}` : `c Fielder b ${bowler.name}`;
    }
  } else if (roll < wicketProb + sixProb) {
    runs = 6;
    const tpl = pickShotTemplate(
      LOFTED_SIX_SHOTS,
      isSpin,
      batHand,
      isShortPitch,
      isFullYorker,
      false,
      pitch,
      stanceProf.preferredShots,
    );
    lofted = true;
    shotPower = 0.96;
    shotName = tpl.shotName;
    angleRad = tpl.shotAngleRad;
    shotType = 'LOFTED';
    shotSwingArc = tpl.batSwingArc;
    wagonColor = tpl.wagonColor;
    groundBounces = 0;
    shotDistanceRatio = 1.07 + Math.random() * 0.14;
  } else if (roll < wicketProb + sixProb + fourProb) {
    runs = 4;
    const isLoftedFour = Math.random() < 0.26;
    const tpl = pickShotTemplate(
      isLoftedFour ? LOFTED_SIX_SHOTS : GROUND_DRIVE_SHOTS,
      isSpin,
      batHand,
      isShortPitch,
      isFullYorker,
      false,
      pitch,
      stanceProf.preferredShots,
    );
    lofted = isLoftedFour;
    shotPower = 0.84;
    shotName = tpl.shotName;
    angleRad = tpl.shotAngleRad;
    shotType = isLoftedFour ? 'LOFTED' : 'GROUND';
    shotSwingArc = tpl.batSwingArc;
    wagonColor = tpl.wagonColor;
    groundBounces = isLoftedFour ? 1 : tpl.bounces;
    shotDistanceRatio = 1.0;
  } else if (roll < wicketProb + sixProb + fourProb + tripleProb) {
    runs = 3;
    const tpl = pickShotTemplate(
      GROUND_DRIVE_SHOTS,
      isSpin,
      batHand,
      isShortPitch,
      isFullYorker,
      false,
      pitch,
      stanceProf.preferredShots,
    );
    shotPower = 0.72;
    shotName = tpl.shotName;
    angleRad = tpl.shotAngleRad;
    shotType = 'GROUND';
    shotSwingArc = tpl.batSwingArc;
    wagonColor = tpl.wagonColor;
    groundBounces = tpl.bounces;
    shotDistanceRatio = 0.84;
  } else if (roll < wicketProb + sixProb + fourProb + tripleProb + doubleProb) {
    runs = 2;
    const tpl = pickShotTemplate(
      GROUND_DRIVE_SHOTS,
      isSpin,
      batHand,
      isShortPitch,
      isFullYorker,
      false,
      pitch,
      stanceProf.preferredShots,
    );
    shotPower = 0.58;
    shotName = tpl.shotName;
    angleRad = tpl.shotAngleRad;
    shotType = 'GROUND';
    shotSwingArc = tpl.batSwingArc;
    wagonColor = tpl.wagonColor;
    groundBounces = tpl.bounces;
    shotDistanceRatio = 0.66;
  } else if (roll < wicketProb + sixProb + fourProb + tripleProb + doubleProb + singleProb) {
    runs = 1;
    const tpl = pickShotTemplate(
      GROUND_DRIVE_SHOTS,
      isSpin,
      batHand,
      isShortPitch,
      isFullYorker,
      false,
      pitch,
      stanceProf.preferredShots,
    );
    shotPower = 0.44;
    shotName = tpl.shotName;
    angleRad = tpl.shotAngleRad;
    shotType = 'GROUND';
    shotSwingArc = tpl.batSwingArc;
    wagonColor = tpl.wagonColor;
    groundBounces = tpl.bounces;
    shotDistanceRatio = 0.46;
  } else {
    runs = 0;
    if (del.id === 'BOUNCER' && Math.random() < 0.04) {
      extraType = 'BYE';
      extraRuns = 1;
      shotName = 'Leave';
      shotType = 'LEAVE';
      shotSwingArc = 'DEFENSE';
      wagonColor = '#cbd5e1';
      angleRad = 0.12;
      shotPower = 0.25;
      shotDistanceRatio = 0.28;
    } else if (Math.random() < (del.id === 'OUTSWINGER' || del.id === 'BOUNCER' ? 0.34 : 0.16)) {
      shotName = 'Leave';
      shotType = 'LEAVE';
      shotSwingArc = 'DEFENSE';
      wagonColor = '#94a3b8';
      angleRad = 0.08 * (batHand === 'LHB' ? -1 : 1);
      shotPower = 0.12;
      shotDistanceRatio = 0.22;
    } else {
      const defShot = battingAggression < 35 || Math.random() < 0.65;
      if (defShot) {
        shotName = 'Forward Defense';
        shotType = 'DEFENSE';
        shotSwingArc = 'DEFENSE';
        wagonColor = '#94a3b8';
        angleRad = (batHand === 'LHB' ? 158 : -158) * (Math.PI / 180);
        shotPower = 0.18;
        shotDistanceRatio = 0.22;
      } else {
        const tpl = pickShotTemplate(
          GROUND_DRIVE_SHOTS,
          isSpin,
          batHand,
          isShortPitch,
          isFullYorker,
          false,
          pitch,
          stanceProf.preferredShots,
        );
        shotName = tpl.shotName;
        shotType = 'GROUND';
        shotSwingArc = tpl.batSwingArc;
        wagonColor = '#94a3b8';
        angleRad = tpl.shotAngleRad;
        shotPower = 0.24;
        shotDistanceRatio = 0.3;
      }
    }
  }

  const shotAngleDeg = Math.round((((angleRad * 180) / Math.PI) % 360 + 360) % 360);
  const shotZone = getZoneFromAngle(shotAngleDeg);
  const shotDistance =
    runs === 6
      ? 86 + Math.floor(Math.random() * 24)
      : runs === 4
        ? 70 + Math.floor(Math.random() * 8)
        : runs >= 2
          ? 44 + Math.floor(Math.random() * 18)
          : runs === 1
            ? 28 + Math.floor(Math.random() * 18)
            : 12 + Math.floor(Math.random() * 14);

  let bannerText = 'DOT BALL';
  let bannerTone: LiveBallOutcome2D['bannerTone'] = 'neutral';
  let umpireSignal: UmpireSignalType = 'NONE';
  let eventTag = '0';

  if (isWicket) {
    bannerText = 'WICKET!';
    bannerTone = 'crimson';
    umpireSignal = 'OUT';
    eventTag = 'W';
  } else if (extraType === 'BYE') {
    bannerText = 'BYE +1';
    bannerTone = 'neutral';
    eventTag = '1b';
  } else if (runs === 6) {
    bannerText = 'SIX!';
    bannerTone = 'gold';
    umpireSignal = 'SIX';
    eventTag = '6';
  } else if (runs === 4) {
    bannerText = 'FOUR!';
    bannerTone = 'emerald';
    umpireSignal = 'FOUR';
    eventTag = '4';
  } else if (runs > 0) {
    bannerText = runs === 1 ? '1 RUN' : `${runs} RUNS`;
    bannerTone = 'neutral';
    eventTag = String(runs);
  }

  const pitchNote = keptLow
    ? 'Kept low off surface'
    : isSpin
      ? `${turnDeg.toFixed(1)}° turn (${bounceLabel.toLowerCase()} bounce)`
      : `${seamDeg.toFixed(1)}° seam/swing (${bounceLabel.toLowerCase()} carry)`;

  const commentary = isWicket
    ? `OUT! ${bowler.name} (${del.name}, ${deliverySpeedKmh} km/h) removes ${batter.name} — ${howOutText}!`
    : extraType === 'BYE'
      ? `Short from ${bowler.name}, sneaks past the keeper — 1 bye taken.`
      : runs === 6
        ? `MAXIMUM! ${batter.name} launches ${shotName} into the stands off ${bowler.name} (${deliverySpeedKmh} km/h)!`
        : runs === 4
          ? `FOUR! Crisp ${shotName} by ${batter.name} beats the infield cleanly!`
          : runs > 0
            ? `${batter.name} plays ${shotName} off ${bowler.name} for ${runs} run${runs > 1 ? 's' : ''}.`
            : `${bowler.name} (${del.name}, ${deliverySpeedKmh} km/h) bowls tight — ${shotName}.`;

  return {
    runs,
    isWicket,
    isLegalDelivery: true,
    extraType,
    extraRuns,
    dismissalType,
    howOutText,
    shotName,
    shotType,
    shotSwingArc,
    wagonColor,
    groundBounces,
    shotDistanceRatio,
    deliveryId: del.id,
    deliveryName: del.name,
    deliverySpeedKmh,
    turnDeg,
    seamDeg,
    bounceLabel,
    pitchNote,
    shotAngleDeg,
    shotAngleRad: angleRad,
    shotDistance,
    shotZone,
    shotPower,
    lofted,
    bannerText,
    bannerTone,
    eventTag,
    umpireSignal,
    commentary,
    ...sharedMeta,
  };
}

export function toCanvasBallOutcome(out: LiveBallOutcome2D): CanvasBallOutcome {
  return {
    runs: out.runs,
    isWicket: out.isWicket,
    extraType: out.extraType,
    extraRuns: out.extraRuns,
    shotName: out.shotName,
    shotAngleRad: out.shotAngleRad,
    shotPower: out.shotPower,
    lofted: out.lofted,
    bannerText: out.bannerText,
    bannerTone: out.bannerTone,
    umpireSignal: out.umpireSignal,
    dismissalType: out.dismissalType,
    speedKmh: out.deliverySpeedKmh,
    turnDeg: out.turnDeg,
    seamDeg: out.seamDeg,
    bounceLabel: out.bounceLabel,
    deliveryId: out.deliveryId,
    deliveryName: out.deliveryName,
    pitchNote: out.pitchNote,
    commentary: out.commentary,
    battingHand: out.battingHand,
    strikerStance: out.strikerStance,
    bowlingArm: out.bowlingArm,
    bowlingCategory: out.bowlingCategory,
    bowlingStyle: out.bowlingStyle,
    bowlingSide: out.bowlingSide,
    shotType: out.shotType,
    shotSwingArc: out.shotSwingArc,
    wagonColor: out.wagonColor,
    groundBounces: out.groundBounces,
    shotDistanceRatio: out.shotDistanceRatio,
    swingCurve: out.swingCurve,
    spinTurn: out.spinTurn,
    bounceNormX: out.bounceNormX,
    bounceNormY: out.bounceNormY,
    bounceHeightMult: out.bounceHeightMult,
    keptLow: out.keptLow,
  };
}
