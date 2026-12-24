import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FastForward, Pause, Play, RotateCcw, Target } from 'lucide-react';
import { Ground } from '../../types';
import { SIKE_SPONSOR_NETWORK } from '../../data';
import { CricketPlayerRig } from '../../models/CricketPlayerRig';
import { CricketUmpireRig } from '../../models/CricketUmpireRig';
import { JerseyTheme, UMPIRE_PRESETS } from '../../textures/cricketAssetTextures';
import { buildStadium3DEnvironment, getVenueTheme3D, Stadium3DBundle } from '../../utils/match/stadium3DEnvironment';
import {
  BattingHand2D,
  BattingStanceId,
  BowlingArm2D,
  BowlingCategory2D,
  CanvasBallOutcome,
  LightPhase,
  StadiumKitColors,
  WeatherCondition2D,
} from '../../utils/match/broadcastEngine';

export type ShotTimingGrade = 'EARLY' | 'GOOD' | 'PERFECT' | 'LATE' | 'AUTO';

export interface Striker3DTrigger {
  nonce: number;
  outcome: CanvasBallOutcome;
}

export interface LiveMatch3DStrikerProps {
  battingTeamName: string;
  bowlingTeamName: string;
  battingKit: StadiumKitColors;
  fieldingKit: StadiumKitColors;
  strikerName: string;
  strikerNumber?: string | number;
  nonStrikerName: string;
  nonStrikerNumber?: string | number;
  bowlerName: string;
  bowlerNumber?: string | number;
  battingHand: BattingHand2D;
  strikerStance?: BattingStanceId;
  bowlerArm: BowlingArm2D;
  bowlerCategory?: BowlingCategory2D;
  lightPhase: LightPhase;
  weatherCondition: WeatherCondition2D;
  ground?: Ground;
  tournamentSponsor?: string;
  tournamentName?: string;
  matchStatusText?: string;
  outcomeTrigger: Striker3DTrigger | null;
  onShotTimingLocked?: (grade: ShotTimingGrade) => CanvasBallOutcome | void;
  onAnimationComplete: () => void;
}

type StrikerCamMode =
  | 'STRIKER'
  | 'BATTER_HELMET'
  | 'BOWLER_RUN'
  | 'KEEPER'
  | 'NON_STRIKER'
  | 'SLIP_CORDON'
  | 'BROADCAST_END'
  | 'SIDE_SQUARE'
  | 'STUMP_CAM'
  | 'SPIDERCAM'
  | 'DEEP_BOUNDARY'
  | 'FULL_STADIUM';

type CamCategory = 'ALL' | 'PLAYING' | 'BROADCAST';

interface CamPresetMeta {
  id: StrikerCamMode;
  label: string;
  badge: string;
  category: 'PLAYING' | 'BROADCAST';
  fov: number;
  tracksBall?: boolean;
}

const CAMERA_PRESETS_3D: ReadonlyArray<CamPresetMeta> = [
  // Playing Perspectives
  { id: 'STRIKER', label: 'Striker', badge: 'STRIKER CAM', category: 'PLAYING', fov: 48 },
  { id: 'BATTER_HELMET', label: 'Helmet', badge: 'HELMET POV', category: 'PLAYING', fov: 58 },
  { id: 'BOWLER_RUN', label: 'Bowler Run', badge: 'BOWLER RUN-UP', category: 'PLAYING', fov: 46 },
  { id: 'KEEPER', label: 'Keeper', badge: 'KEEPER VIEW', category: 'PLAYING', fov: 50 },
  { id: 'NON_STRIKER', label: 'Non-Striker', badge: 'NON-STRIKER', category: 'PLAYING', fov: 46 },
  { id: 'SLIP_CORDON', label: 'Slip', badge: 'SLIP CORDON', category: 'PLAYING', fov: 44 },
  // Broadcasting Director Angles
  { id: 'BROADCAST_END', label: 'TV End-On', badge: 'BROADCAST TV', category: 'BROADCAST', fov: 38 },
  { id: 'SIDE_SQUARE', label: 'Side-On TV', badge: 'SQUARE LEG TV', category: 'BROADCAST', fov: 42 },
  { id: 'STUMP_CAM', label: 'Stump Cam', badge: 'STUMP CAM', category: 'BROADCAST', fov: 62 },
  { id: 'SPIDERCAM', label: 'Spidercam', badge: 'SPIDERCAM', category: 'BROADCAST', fov: 46, tracksBall: true },
  { id: 'DEEP_BOUNDARY', label: 'Boundary', badge: 'BOUNDARY PAN', category: 'BROADCAST', fov: 36, tracksBall: true },
  { id: 'FULL_STADIUM', label: 'Aerial', badge: 'AERIAL STADIUM', category: 'BROADCAST', fov: 48 },
];

const CAMERA_BY_ID = new Map<StrikerCamMode, CamPresetMeta>(
  CAMERA_PRESETS_3D.map((p) => [p.id, p])
);

// Pre-allocated scratch vectors for zero-GC camera choreography inside animation loop
const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();
const _trackCam = new THREE.Vector3();
const _trackLook = new THREE.Vector3();

const FIELD_COORDS_3D: ReadonlyArray<[number, number]> = [
  [-11, -21], // 0: Fine Leg
  [18, -14],  // 1: Slip / Third Man
  [-24, 2],   // 2: Square Leg
  [24, 4],    // 3: Point / Cover
  [-41, -26], // 4: Deep Fine Leg
  [44, -22],  // 5: Deep Third Man
  [-34, 34],  // 6: Long-On
  [36, 32],   // 7: Long-Off
  [-5, 48],   // 8: Straight Boundary
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeSmooth = (v: number) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};

function toJerseyTheme(kit: StadiumKitColors, teamName: string): JerseyTheme {
  return {
    primaryColor: kit.primary || '#0c2340',
    secondaryColor: kit.secondary || '#f59e0b',
    accentColor: kit.accent || kit.primary || '#1d4ed8',
    collarColor: kit.secondary || '#ffffff',
    stripeColor: kit.accent || '#ffffff',
    teamCode: (kit.clubInitials || kit.shortCode || 'XI').toUpperCase().slice(0, 4),
    teamName: teamName || kit.shortCode || 'Team',
    sponsorText: kit.sponsorText || SIKE_SPONSOR_NETWORK.presentingSponsor,
    clubInitials: kit.clubInitials || kit.shortCode,
    trouserColor: kit.trousers || kit.primary,
    helmetColor: kit.helmet || kit.primary,
    padColor: kit.pads || '#f8fafc',
  };
}

function getLastWord(name: string, fallback: string): string {
  const parts = (name || fallback).trim().split(/\s+/).filter(Boolean);
  return (parts[parts.length - 1] || fallback).toUpperCase().slice(0, 12);
}

function getSkyAtmosphere(lightPhase: LightPhase, weather: WeatherCondition2D) {
  // Rich broadcast calibration with zero milky foreground haze
  let bgHex = '#1d68b5';
  let fogNear = 155;
  let fogFar = 310;
  let hemiSky = '#93c5fd';
  let hemiGround = '#0a361a';
  let hemiInt = 0.52;
  let sunColor = '#fff9eb';
  let sunInt = 1.95;
  let fillColor = '#dbeafe';
  let fillInt = 0.25;
  let sunPos: [number, number, number] = [24, 42, 18];
  let exposure = 0.96;

  if (lightPhase === 'MORNING') {
    bgHex = '#2c7ec9';
    hemiSky = '#bae6fd';
    hemiGround = '#0d3f20';
    hemiInt = 0.56;
    sunColor = '#fef3c7';
    sunInt = 1.85;
    sunPos = [32, 30, 22];
    exposure = 0.97;
  } else if (lightPhase === 'TWILIGHT') {
    bgHex = '#231542';
    fogNear = 140;
    fogFar = 280;
    hemiSky = '#a855f7';
    hemiGround = '#082616';
    hemiInt = 0.44;
    sunColor = '#fb923c';
    sunInt = 1.25;
    fillColor = '#e0f2fe';
    fillInt = 0.85; // Floodlights kicking on under golden/indigo dusk
    sunPos = [-32, 22, 18];
    exposure = 0.94;
  } else if (lightPhase === 'NIGHT') {
    bgHex = '#040b1a';
    fogNear = 135;
    fogFar = 270;
    hemiSky = '#1e3a8a';
    hemiGround = '#062113';
    hemiInt = 0.4;
    sunColor = '#f1f5f9';
    sunInt = 1.55;
    fillColor = '#e0f2fe';
    fillInt = 1.05; // Stadium LED towers illuminating outfield symmetrically
    sunPos = [22, 44, -22];
    exposure = 1.02;
  }

  if (weather === 'OVERCAST' || weather === 'LIGHT_DRIZZLE' || weather === 'HEAVY_RAIN') {
    bgHex = lightPhase === 'NIGHT' ? '#071122' : '#334155';
    fogNear = 110;
    fogFar = 240;
    sunInt *= 0.68;
    hemiInt += 0.1;
  }

  return { bgHex, fogNear, fogFar, hemiSky, hemiGround, hemiInt, sunColor, sunInt, fillColor, fillInt, sunPos, exposure };
}

function gradeFromCursor(cursor01: number): ShotTimingGrade {
  const dist = Math.abs(cursor01 - 0.5);
  if (dist <= 0.11) return 'PERFECT';
  if (dist <= 0.25) return 'GOOD';
  return cursor01 < 0.5 ? 'EARLY' : 'LATE';
}

const TIMING_BADGE: Record<ShotTimingGrade, { label: string; cls: string }> = {
  PERFECT: { label: 'PERFECT TIMING!', cls: 'bg-emerald-400 text-slate-950 border-emerald-200' },
  GOOD: { label: 'GOOD TIMING', cls: 'bg-teal-400 text-slate-950 border-teal-200' },
  EARLY: { label: 'EARLY SWING', cls: 'bg-amber-400 text-slate-950 border-amber-200' },
  LATE: { label: 'LATE ON SHOT', cls: 'bg-rose-400 text-slate-950 border-rose-200' },
  AUTO: { label: 'AUTO TIMING', cls: 'bg-slate-700 text-slate-100 border-slate-500' },
};

export const LiveMatch3DStriker: React.FC<LiveMatch3DStrikerProps> = (props) => {
  const {
    battingTeamName,
    bowlingTeamName,
    battingKit,
    fieldingKit,
    strikerName,
    strikerNumber = 7,
    nonStrikerName,
    nonStrikerNumber = 24,
    bowlerName,
    bowlerNumber = 18,
    battingHand,
    strikerStance = 'Classic Orthodox',
    bowlerArm,
    bowlerCategory = 'Fast',
    lightPhase,
    weatherCondition,
    ground,
    tournamentSponsor,
    tournamentName,
    matchStatusText,
    outcomeTrigger,
    onShotTimingLocked,
    onAnimationComplete,
  } = props;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const venueTheme = useMemo(() => getVenueTheme3D(ground), [ground]);

  const [camMode, setCamMode] = useState<StrikerCamMode>('STRIKER');
  const [camCategory, setCamCategory] = useState<CamCategory>('ALL');
  const [autoFollowBall, setAutoFollowBall] = useState(false);
  const [lightOverride, setLightOverride] = useState<'AUTO' | 'DAY' | 'TWILIGHT' | 'NIGHT'>('AUTO');
  const effectiveLightPhase: LightPhase = lightOverride === 'AUTO' ? lightPhase : lightOverride;
  const effectiveLightPhaseRef = useRef<LightPhase>(effectiveLightPhase);
  effectiveLightPhaseRef.current = effectiveLightPhase;
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [seekTime, setSeekTime] = useState(0);
  const [isBallActive, setIsBallActive] = useState(false);
  const [badgeLabel, setBadgeLabel] = useState('STRIKER CAM');
  const [statusLabel, setStatusLabel] = useState('READY TO BOWL');
  const [webglError, setWebglError] = useState<string | null>(null);

  // Interactive Shot Timing Bar state
  const [timingOpen, setTimingOpen] = useState(false);
  const [timingCursor, setTimingCursor] = useState(0.5);
  const [lockedTiming, setLockedTiming] = useState<ShotTimingGrade | null>(null);

  const simRef = useRef({
    active: false,
    frozen: false,
    replayMode: false,
    t: 0,
    clock: 0,
    paused: false,
    speed: 1 as 0.5 | 1,
    mode: 'STRIKER' as StrikerCamMode,
    autoFollow: false,
    completedFired: false,
    cheerTimer: 0,
    // Delivery outcome telemetry
    outcome: null as CanvasBallOutcome | null,
    isSix: false,
    isFour: false,
    isWicket: false,
    isCaught: false,
    isBowled: false,
    isExtra: false,
    runs: 0,
    shotType: 'DRIVE' as 'SIX' | 'DRIVE' | 'PULL' | 'DEFENCE' | 'BOWLED' | 'CAUGHT',
    shotDirX: 0.4,
    shotDirZ: 0.9,
    targetX: 0,
    targetZ: 28,
    maxHeight: 0,
    chaserIdx: 6,
    needThrowToKeeper: false,
    bannerText: 'READY TO BOWL',
    swingCurve: 0,
    spinTurn: 0,
    bounceZ: -4.2,
    bounceMult: 1,
    timingLocked: null as ShotTimingGrade | null,
    timingCursor: 0.5,
  });

  // References to persistent 3D entities for prop synchronization without tearing down WebGL
  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    stadium: Stadium3DBundle | null;
    strikerRig: CricketPlayerRig | null;
    nonStrikerRig: CricketPlayerRig | null;
    bowlerRig: CricketPlayerRig | null;
    keeperRig: CricketPlayerRig | null;
    fielderRigs: CricketPlayerRig[];
    umpireMain: CricketUmpireRig | null;
    umpireSquare: CricketUmpireRig | null;
    ballMesh: THREE.Mesh;
    ballShadowMesh: THREE.Mesh;
    rainPoints: THREE.Points | null;
    hemiLight: THREE.HemisphereLight;
    sunLight: THREE.DirectionalLight;
    floodFillLight: THREE.DirectionalLight;
    camPos: THREE.Vector3;
    camLook: THREE.Vector3;
    rebuildStadium: () => void;
    rebuildParticipants: () => void;
  } | null>(null);

  const computeSimGeometry = useCallback((outcome: CanvasBallOutcome) => {
    const sim = simRef.current;
    const theme = getVenueTheme3D(propsRef.current.ground);
    const R = theme.bowlRadius;

    sim.outcome = outcome;
    sim.isSix = outcome.runs === 6;
    sim.isFour = outcome.runs === 4;
    sim.isWicket = outcome.isWicket;
    sim.isCaught = outcome.isWicket && outcome.dismissalType === 'CAUGHT';
    sim.isBowled = outcome.isWicket && (outcome.dismissalType === 'BOWLED' || outcome.dismissalType === 'STUMPED');
    sim.isExtra = outcome.extraType === 'WIDE' || outcome.extraType === 'NO_BALL';
    sim.runs = outcome.runs || 0;

    if (sim.isSix) sim.shotType = 'SIX';
    else if (sim.isCaught) sim.shotType = 'CAUGHT';
    else if (sim.isBowled) sim.shotType = 'BOWLED';
    else if (outcome.shotSwingArc === 'PULL' || outcome.shotSwingArc === 'SWEEP') sim.shotType = 'PULL';
    else if (outcome.shotSwingArc === 'DEFENSE' || (outcome.runs === 0 && !outcome.isWicket)) sim.shotType = 'DEFENCE';
    else sim.shotType = 'DRIVE';

    // Convert 2D broadcast shotAngleRad (0 = down the ground toward bowler, +PI/2 = off/leg) to 3D XZ
    const ang = outcome.shotAngleRad ?? 0.35;
    sim.shotDirX = Math.sin(ang);
    sim.shotDirZ = Math.cos(ang);

    const distRatio = outcome.shotDistanceRatio ?? (sim.isSix ? 1.24 : sim.isFour ? 1.03 : sim.runs > 0 ? 0.56 : 0.28);
    const clampedDist = sim.isSix ? R + 16 : sim.isFour ? R + 1.5 : Math.min(R - 3, Math.max(8, R * distRatio));

    sim.targetX = sim.shotDirX * clampedDist;
    sim.targetZ = -9.1 + sim.shotDirZ * clampedDist;
    sim.maxHeight = sim.isSix
      ? 14.5
      : sim.isCaught
        ? 10.2
        : outcome.lofted
          ? 5.2
          : sim.isFour
            ? 1.15
            : 0.55;

    // Pick closest outfielder to intercept the hit
    let bestIdx = 6;
    let bestDist = Infinity;
    FIELD_COORDS_3D.forEach(([fx, fz], i) => {
      const d = Math.hypot(fx - sim.targetX, fz - sim.targetZ);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    sim.chaserIdx = bestIdx;
    sim.needThrowToKeeper = !sim.isSix && !sim.isFour && !sim.isWicket && sim.runs > 0;
    sim.bannerText = outcome.bannerText || 'DELIVERY COMPLETE';
    sim.swingCurve = (outcome.swingCurve ?? 0) * 1.4;
    sim.spinTurn = (outcome.spinTurn ?? 0) * 1.6;
    sim.bounceZ = -9.1 + 20.12 * (1 - (outcome.bounceNormY ?? 0.34));
    sim.bounceMult = outcome.bounceHeightMult ?? 1.0;

    if (sim.isSix || sim.isFour || sim.isWicket) {
      sim.cheerTimer = 3.2;
    }
  }, []);

  const handleLockShotTiming = useCallback(() => {
    const sim = simRef.current;
    if (!sim.active || sim.timingLocked || sim.t >= 0.94 || sim.replayMode) return;
    const grade = gradeFromCursor(sim.timingCursor);
    sim.timingLocked = grade;
    setLockedTiming(grade);
    setTimingOpen(false);

    const updated = propsRef.current.onShotTimingLocked?.(grade);
    if (updated) {
      computeSimGeometry(updated);
    }
  }, [computeSimGeometry]);

  // Trigger delivery animation when outcomeTrigger updates
  useEffect(() => {
    if (!outcomeTrigger) return;
    const sim = simRef.current;
    computeSimGeometry(outcomeTrigger.outcome);
    if (!sceneRefs.current) {
      // Fail-safe: never stall Play Ball if WebGL failed to initialize
      sim.active = false;
      sim.completedFired = true;
      setIsBallActive(false);
      setTimingOpen(false);
      const tId = window.setTimeout(() => propsRef.current.onAnimationComplete(), 120);
      return () => window.clearTimeout(tId);
    }
    sim.active = true;
    sim.frozen = false;
    sim.replayMode = false;
    sim.completedFired = false;
    sim.t = 0;
    sim.paused = false;
    sim.timingLocked = null;
    sim.timingCursor = 0.5;
    sceneRefs.current?.stadium?.strikerStumps.reset();
    sceneRefs.current?.umpireMain?.applyIdleStance('bowler_end');
    setPaused(false);
    setSeekTime(0);
    setIsBallActive(true);
    setLockedTiming(null);
    setTimingOpen(true);
  }, [outcomeTrigger, computeSimGeometry]);

  // Sync control states into ref
  useEffect(() => {
    simRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    simRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    simRef.current.mode = camMode;
  }, [camMode]);

  useEffect(() => {
    simRef.current.autoFollow = autoFollowBall;
  }, [autoFollowBall]);

  // Keyboard Space (Shot Timing) and V (Cycle 3D Playing & Broadcast Cameras)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' && simRef.current.active && !simRef.current.timingLocked && simRef.current.t < 0.94) {
        e.preventDefault();
        e.stopPropagation();
        handleLockShotTiming();
      } else if (e.key === 'v' || e.key === 'V') {
        setCamMode((cur) => {
          const idx = CAMERA_PRESETS_3D.findIndex((c) => c.id === cur);
          return CAMERA_PRESETS_3D[(idx + 1) % CAMERA_PRESETS_3D.length].id;
        });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [handleLockShotTiming]);

  // Main Three.js WebGL Setup & Lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement('canvas');
      const testGl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      let isSoftwareGl = false;
      if (testGl) {
        const dbg = testGl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const renStr = String(testGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          isSoftwareGl = /SwiftShader|llvmpipe|Software|ANGLE \(Google, Vulkan/i.test(renStr);
        }
      }

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    } catch {
      setWebglError('3D WebGL context unavailable on this device. Switch to 2D Broadcast in header.');
      return;
    }

    const domEl = renderer.domElement;
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    domEl.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(domEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics paused after background switch. Tap Retry or toggle 2D Broadcast.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const atm0 = getSkyAtmosphere(effectiveLightPhase, propsRef.current.weatherCondition);
    scene.background = new THREE.Color(atm0.bgHex);
    scene.fog = new THREE.Fog(atm0.bgHex, atm0.fogNear, atm0.fogFar);
    renderer.toneMappingExposure = atm0.exposure;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.22;
    roomEnv.dispose();
    pmrem.dispose();

    const initW = Math.max(280, container.clientWidth || 640);
    const initH = Math.max(220, container.clientHeight || 360);
    renderer.setSize(initW, initH, false);

    const camera = new THREE.PerspectiveCamera(46, initW / initH, 0.25, 420);
    camera.position.set(0.7, 2.25, -14.2);

    // Three-point outdoor cricket lighting + floodlight counter-fill
    const hemiLight = new THREE.HemisphereLight(atm0.hemiSky, atm0.hemiGround, atm0.hemiInt);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(atm0.sunColor, atm0.sunInt);
    sunLight.position.set(...atm0.sunPos);
    sunLight.castShadow = renderer.shadowMap.enabled;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 28;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const floodFillLight = new THREE.DirectionalLight(atm0.fillColor, atm0.fillInt);
    floodFillLight.position.set(-24, 34, -24);
    scene.add(floodFillLight);

    // Live 3D Cricket Ball + Ground Shadow Disc
    const ballGeo = new THREE.SphereGeometry(0.11, 16, 16);
    const ballMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.28,
      metalness: 0.12,
    });
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.castShadow = true;
    ballMesh.visible = false;
    scene.add(ballMesh);

    const seamMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.012, 6, 18),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.6 })
    );
    ballMesh.add(seamMesh);

    const ballShadowMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 16),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.42, depthWrite: false })
    );
    ballShadowMesh.rotation.x = -Math.PI / 2;
    ballShadowMesh.position.y = 0.022;
    ballShadowMesh.visible = false;
    scene.add(ballShadowMesh);

    // Rain Particle System
    const rainCount = 420;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 85;
      rainPositions[i * 3 + 1] = Math.random() * 26;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 85;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({ color: '#cbd5e1', size: 0.18, transparent: true, opacity: 0.55 });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    const camPos = new THREE.Vector3(0.7, 2.25, -14.2);
    const camLook = new THREE.Vector3(0, 1.25, 10);

    const currentRefs = {
      scene,
      camera,
      renderer,
      stadium: null as Stadium3DBundle | null,
      strikerRig: null as CricketPlayerRig | null,
      nonStrikerRig: null as CricketPlayerRig | null,
      bowlerRig: null as CricketPlayerRig | null,
      keeperRig: null as CricketPlayerRig | null,
      fielderRigs: [] as CricketPlayerRig[],
      umpireMain: null as CricketUmpireRig | null,
      umpireSquare: null as CricketUmpireRig | null,
      ballMesh,
      ballShadowMesh,
      rainPoints,
      hemiLight,
      sunLight,
      floodFillLight,
      camPos,
      camLook,
      rebuildStadium: () => {},
      rebuildParticipants: () => {},
    };
    sceneRefs.current = currentRefs;

    currentRefs.rebuildStadium = () => {
      if (currentRefs.stadium) {
        scene.remove(currentRefs.stadium.group);
        currentRefs.stadium.dispose();
        currentRefs.stadium = null;
      }
      const p = propsRef.current;
      const bundle = buildStadium3DEnvironment({
        ground: p.ground,
        battingKit: p.battingKit,
        fieldingKit: p.fieldingKit,
        lightPhase: effectiveLightPhaseRef.current,
        tournamentSponsor: p.tournamentSponsor,
        tournamentName: p.tournamentName,
      });
      scene.add(bundle.group);
      currentRefs.stadium = bundle;
    };

    currentRefs.rebuildParticipants = () => {
      const p = propsRef.current;
      const batTheme = toJerseyTheme(p.battingKit, p.battingTeamName);
      const bowlTheme = toJerseyTheme(p.fieldingKit, p.bowlingTeamName);
      const isLHB = p.battingHand === 'LHB';

      // Clear old rigs safely
      [currentRefs.strikerRig, currentRefs.nonStrikerRig, currentRefs.bowlerRig, currentRefs.keeperRig, ...currentRefs.fielderRigs].forEach(
        (r) => {
          if (r) {
            scene.remove(r.root);
            r.dispose();
          }
        }
      );
      [currentRefs.umpireMain, currentRefs.umpireSquare].forEach((u) => {
        if (u) {
          scene.remove(u.root);
          u.dispose();
        }
      });

      const striker = new CricketPlayerRig(batTheme, getLastWord(p.strikerName, 'STRIKER'), p.strikerNumber ?? 7, 'BATSMAN', isLHB, 'MRF');
      striker.root.scale.setScalar(1.08);
      striker.root.position.set(isLHB ? -0.62 : 0.62, 0, -9.1);
      scene.add(striker.root);
      currentRefs.strikerRig = striker;

      const nonStriker = new CricketPlayerRig(batTheme, getLastWord(p.nonStrikerName, 'PARTNER'), p.nonStrikerNumber ?? 24, 'BATSMAN', false, 'KOOKABURRA');
      nonStriker.root.scale.setScalar(1.06);
      nonStriker.root.position.set(-1.65, 0, 9.0);
      nonStriker.root.rotation.y = Math.PI;
      scene.add(nonStriker.root);
      currentRefs.nonStrikerRig = nonStriker;

      const bowler = new CricketPlayerRig(bowlTheme, getLastWord(p.bowlerName, 'BOWLER'), p.bowlerNumber ?? 18, 'BOWLER', false, 'SG');
      bowler.root.scale.setScalar(1.08);
      bowler.root.position.set(0.85, 0, 17.5);
      bowler.root.rotation.y = Math.PI;
      scene.add(bowler.root);
      currentRefs.bowlerRig = bowler;

      const keeper = new CricketPlayerRig(bowlTheme, 'KEEPER', 1, 'WICKETKEEPER', false, 'SG');
      keeper.root.scale.setScalar(1.06);
      keeper.root.position.set(isLHB ? 0.35 : -0.35, 0, -13.4);
      scene.add(keeper.root);
      currentRefs.keeperRig = keeper;

      currentRefs.fielderRigs = FIELD_COORDS_3D.map(([fx, fz], idx) => {
        const f = new CricketPlayerRig(bowlTheme, `FLD${idx + 1}`, idx + 2, 'FIELDER', false, 'SG');
        f.root.scale.setScalar(1.05);
        f.root.position.set(fx, 0, fz);
        f.root.rotation.y = Math.atan2(-fx, -9.1 - fz);
        scene.add(f.root);
        return f;
      });

      const ump1 = new CricketUmpireRig(UMPIRE_PRESETS.ICC_NEON, 'BOWLER_END', 'HAT');
      ump1.root.scale.setScalar(1.06);
      ump1.root.position.set(0, 0, 12.2);
      ump1.root.rotation.y = Math.PI;
      scene.add(ump1.root);
      currentRefs.umpireMain = ump1;

      const ump2 = new CricketUmpireRig(UMPIRE_PRESETS.ICC_NEON, 'SQUARE_LEG', 'CAP');
      ump2.root.scale.setScalar(1.05);
      ump2.root.position.set(isLHB ? -15.5 : 15.5, 0, -9.1);
      ump2.root.rotation.y = isLHB ? Math.PI / 2 : -Math.PI / 2;
      scene.add(ump2.root);
      currentRefs.umpireSquare = ump2;
    };

    currentRefs.rebuildStadium();
    currentRefs.rebuildParticipants();

    const resize = () => {
      const w = Math.max(240, container.clientWidth || 640);
      const h = Math.max(180, container.clientHeight || 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastNow = performance.now();
    const dummyObj = new THREE.Object3D();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const sim = simRef.current;
      const p = propsRef.current;
      sim.clock += dt;

      // Advance active delivery timeline
      if (sim.active && !sim.paused && !sim.frozen) {
        sim.t += dt * sim.speed;

        // Oscillate Shot Timing Bar cursor smoothly during run-up
        if (sim.t < 0.94 && !sim.timingLocked) {
          const cursor = 0.5 + 0.46 * Math.sin(sim.t * 7.2);
          sim.timingCursor = cursor;
          setTimingCursor(cursor);
        } else if (sim.t >= 0.94 && !sim.timingLocked && !sim.replayMode) {
          // Auto Play Ball lock when user watches without tapping HIT
          sim.timingLocked = 'AUTO';
          setLockedTiming('AUTO');
          setTimingOpen(false);
        }

        if (sim.t >= 4.75) {
          sim.t = 4.75;
          if (!sim.replayMode && !sim.completedFired) {
            sim.completedFired = true;
            sim.active = false;
            setIsBallActive(false);
            setTimingOpen(false);
            p.onAnimationComplete();
          } else if (sim.replayMode) {
            sim.paused = true;
            setPaused(true);
          }
        }
      }

      if (sim.active) {
        const rounded = Number(sim.t.toFixed(2));
        setSeekTime((prev) => (Math.abs(prev - rounded) > 0.02 ? rounded : prev));
      }

      const t = sim.active ? sim.t : 0;
      const R = currentRefs.stadium?.boundaryRadius ?? 60;
      const isLHB = p.battingHand === 'LHB';
      const isSpin = p.bowlerCategory === 'Spin';
      const isLeftBowl = p.bowlerArm === 'Left-Arm';
      const bowlReleaseX = isLeftBowl ? -0.78 : 0.78;
      const bowlReleaseZ = 9.35;

      // Scroll LED perimeter boards gently
      if (currentRefs.stadium) {
        currentRefs.stadium.ledTexture.offset.x = (sim.clock * 0.045) % 1;
      }

      // Rain animation if wet weather
      if (currentRefs.rainPoints && currentRefs.rainPoints.visible) {
        const posAttr = currentRefs.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          let ry = posAttr.getY(i) - dt * 28;
          if (ry < 0) ry = 26;
          posAttr.setY(i, ry);
        }
        posAttr.needsUpdate = true;
      }

      // Crowd cheer bounce animation
      if (currentRefs.stadium) {
        if (sim.cheerTimer > 0) sim.cheerTimer = Math.max(0, sim.cheerTimer - dt);
        const cheerAmp = sim.cheerTimer > 0 ? 0.34 : 0.04;
        const cheerFreq = sim.cheerTimer > 0 ? 9.5 : 1.8;
        const { crowdMesh, crowdBaseTransforms } = currentRefs.stadium;
        for (let i = 0; i < crowdBaseTransforms.length; i += 2) {
          const base = crowdBaseTransforms[i];
          const hop = Math.abs(Math.sin(sim.clock * cheerFreq + base.phase)) * cheerAmp;
          dummyObj.position.set(base.x, base.y + hop, base.z);
          dummyObj.rotation.set(0, base.rotY, 0);
          dummyObj.scale.setScalar(1);
          dummyObj.updateMatrix();
          crowdMesh.setMatrixAt(i, dummyObj.matrix);
        }
        crowdMesh.instanceMatrix.needsUpdate = true;
      }

      // Update Striker
      const striker = currentRefs.strikerRig;
      if (striker) {
        const homeX = isLHB ? -0.62 : 0.62;
        if (!sim.active || t < 1.32) {
          striker.root.position.set(homeX, 0, -9.1);
          striker.root.rotation.y = 0;
          striker.applyStanceVariant(p.strikerStance || 'Classic Orthodox', sim.clock);
        } else if (t < 2.05) {
          const swingP = clamp01((t - 1.32) / 0.72);
          striker.root.position.set(homeX, 0, -9.1);
          striker.root.rotation.y = 0;
          striker.animateBattingShot(sim.shotType, swingP, isLHB);
        } else if (sim.runs >= 1 && sim.runs <= 3 && !sim.isWicket && t < 3.85) {
          // Sprint across the pitch!
          const runP = clamp01((t - 2.05) / 1.55);
          const legs = sim.runs === 2 ? Math.sin(runP * Math.PI) : sim.runs === 3 ? Math.abs(Math.sin(runP * Math.PI * 1.5)) : runP;
          striker.root.position.set(homeX, 0, THREE.MathUtils.lerp(-9.1, 8.8, legs));
          striker.root.rotation.y = sim.runs === 2 && runP > 0.5 ? Math.PI : 0;
          striker.animateBatterSprint(sim.clock);
        } else {
          striker.root.rotation.y = 0;
          striker.applyStanceVariant(p.strikerStance || 'Classic Orthodox', sim.clock);
        }
      }

      // Update Non-Striker
      const nonStriker = currentRefs.nonStrikerRig;
      if (nonStriker) {
        if (sim.active && sim.runs >= 1 && sim.runs <= 3 && !sim.isWicket && t >= 2.05 && t < 3.85) {
          const runP = clamp01((t - 2.05) / 1.55);
          const legs = sim.runs === 2 ? Math.sin(runP * Math.PI) : runP;
          nonStriker.root.position.set(-1.65, 0, THREE.MathUtils.lerp(9.0, -8.8, legs));
          nonStriker.root.rotation.y = sim.runs === 2 && runP > 0.5 ? 0 : Math.PI;
          nonStriker.animateBatterSprint(sim.clock + 1.1);
        } else if (sim.active && t >= 1.1 && t < 2.05) {
          // Backing up out of crease
          nonStriker.root.position.set(-1.65, 0, 9.0 - Math.min(1.6, (t - 1.1) * 1.8));
          nonStriker.root.rotation.y = Math.PI;
          nonStriker.applyStanceVariant('Wide-Base Anchor', sim.clock);
        } else {
          nonStriker.root.position.set(-1.65, 0, 9.0);
          nonStriker.root.rotation.y = Math.PI;
          nonStriker.applyStanceVariant('Wide-Base Anchor', sim.clock);
        }
      }

      // Update Bowler
      const bowler = currentRefs.bowlerRig;
      if (bowler) {
        const startZ = isSpin ? 14.2 : 18.6;
        bowler.root.rotation.y = Math.PI;
        if (!sim.active) {
          bowler.root.position.set(bowlReleaseX, 0, startZ);
          bowler.applyBowlerReadyStance();
          bowler.updateAnimation(dt, sim.clock);
        } else if (t < 0.88) {
          const rp = clamp01(t / 0.88);
          bowler.root.position.set(bowlReleaseX, 0, THREE.MathUtils.lerp(startZ, bowlReleaseZ + 0.8, rp));
          bowler.animateBowlerRunup(rp, isSpin ? 'SPIN' : 'FAST', isLeftBowl, dt);
        } else if (t < 1.12) {
          const dp = clamp01((t - 0.88) / 0.24);
          bowler.root.position.set(bowlReleaseX, 0, THREE.MathUtils.lerp(bowlReleaseZ + 0.8, bowlReleaseZ - 0.3, dp));
          bowler.animateBowlerDelivery(dp, isSpin ? 'SPIN' : 'FAST', isLeftBowl);
        } else if (t < 1.85) {
          const fp = clamp01((t - 1.12) / 0.73);
          bowler.root.position.set(bowlReleaseX + (isLeftBowl ? -0.35 : 0.35) * fp, 0, bowlReleaseZ - 0.3 - fp * 2.6);
          bowler.animateBowlerFollowThrough(fp, isSpin ? 'SPIN' : 'FAST', isLeftBowl);
        } else {
          bowler.root.position.set(bowlReleaseX, 0, bowlReleaseZ - 2.9);
          bowler.applyBowlerReadyStance();
        }
      }

      // Update Wicketkeeper
      const keeper = currentRefs.keeperRig;
      if (keeper) {
        const kX = isLHB ? 0.35 : -0.35;
        keeper.root.position.set(kX, 0, -13.4);
        keeper.root.rotation.y = 0;
        if (sim.active && sim.isWicket && sim.isCaught && sim.shotDirZ < -0.2 && t > 1.45) {
          keeper.animateKeeperCatch(clamp01((t - 1.45) / 0.5), kX < 0);
        } else if (sim.active && t > 3.1 && sim.needThrowToKeeper) {
          keeper.animateKeeperCatch(clamp01((t - 3.1) / 0.8), false);
        } else {
          keeper.applyKeeperCrouch();
          keeper.updateAnimation(dt, sim.clock);
        }
      }

      // Update Umpires
      if (currentRefs.umpireMain) {
        const um = currentRefs.umpireMain;
        if (sim.active && t > 1.75) {
          if (sim.isWicket && um.activeSignal !== 'OUT') um.signalOut();
          else if (sim.isSix && um.activeSignal !== 'SIX') um.signalSix();
          else if (sim.isFour && um.activeSignal !== 'FOUR') um.signalFour();
          else if (sim.isExtra && um.activeSignal !== 'WIDE') um.signalWide();
        }
        um.updateAnimation(dt, sim.clock, sim.active && t < 1.6);
      }
      currentRefs.umpireSquare?.updateAnimation(dt, sim.clock, sim.active && t < 1.6);

      // Compute 3D Ball Trajectory + Fielder Chase + Throw to Keeper
      let ballX = bowlReleaseX;
      let ballY = 2.05;
      let ballZ = bowlReleaseZ;
      let showBall = false;
      let isThrowBack = false;
      const keeperPos = { x: isLHB ? 0.35 : -0.35, y: 1.05, z: -13.1 };

      if (sim.active && t >= 0.94) {
        showBall = true;
        if (t < 1.48) {
          // Delivery from Bowler Release (+9.35) to Striker Crease (-9.1)
          const dp = clamp01((t - 0.94) / 0.54);
          const bounceFrac = clamp01((bowlReleaseZ - sim.bounceZ) / (bowlReleaseZ - -9.1));
          const preBounce = dp <= bounceFrac;
          const lateralSwing = Math.sin(dp * Math.PI) * sim.swingCurve * 0.45;
          const postBounceSpin = !preBounce ? ((dp - bounceFrac) / Math.max(0.1, 1 - bounceFrac)) * sim.spinTurn * 0.55 : 0;

          ballX = THREE.MathUtils.lerp(bowlReleaseX, 0, dp) + lateralSwing + postBounceSpin;
          ballZ = THREE.MathUtils.lerp(bowlReleaseZ, -9.1, dp);

          if (preBounce) {
            const p1 = dp / Math.max(0.05, bounceFrac);
            ballY = 2.15 * (1 - p1 * p1);
          } else {
            const p2 = (dp - bounceFrac) / Math.max(0.05, 1 - bounceFrac);
            ballY = Math.sin(p2 * Math.PI * 0.52) * 0.92 * sim.bounceMult;
          }
          ballY = Math.max(0.11, ballY);
        } else if (sim.isBowled) {
          // Shatter 3D stumps + bails!
          const bp = clamp01((t - 1.48) / 0.55);
          currentRefs.stadium?.strikerStumps.setBroken(bp);
          ballX = bp * 0.35;
          ballZ = -10.06 - bp * 2.2;
          ballY = 0.65 * (1 - bp * 0.85);
        } else if (sim.isCaught) {
          const chaserHome = FIELD_COORDS_3D[sim.chaserIdx];
          const airP = clamp01((t - 1.48) / 1.55);
          ballX = THREE.MathUtils.lerp(0, chaserHome[0], airP);
          ballZ = THREE.MathUtils.lerp(-9.1, chaserHome[1], airP);
          ballY = 0.95 * (1 - airP) + 1.8 * airP + Math.sin(airP * Math.PI) * sim.maxHeight;
        } else if (t < 3.15) {
          // Ball racing across outfield or sailing for a SIX
          const hp = clamp01((t - 1.48) / 1.67);
          const distP = sim.isSix ? hp : easeSmooth(hp);
          ballX = THREE.MathUtils.lerp(0, sim.targetX, distP);
          ballZ = THREE.MathUtils.lerp(-9.1, sim.targetZ, distP);
          if (sim.isSix || sim.maxHeight > 3.5) {
            ballY = 0.95 * (1 - hp) + Math.sin(hp * Math.PI) * sim.maxHeight;
          } else {
            const bounces = Math.max(0, Math.sin(hp * Math.PI * 3.5) * (1 - hp) * sim.maxHeight);
            ballY = Math.max(0.11, bounces);
          }
        } else if (sim.needThrowToKeeper && t < 4.45) {
          // Fielder fires throw back to Wicketkeeper!
          isThrowBack = true;
          const tp = clamp01((t - 3.35) / 0.95);
          ballX = THREE.MathUtils.lerp(sim.targetX, keeperPos.x, tp);
          ballZ = THREE.MathUtils.lerp(sim.targetZ, keeperPos.z, tp);
          ballY = 1.4 * (1 - tp) + keeperPos.y * tp + Math.sin(tp * Math.PI) * 2.1;
        } else {
          ballX = sim.needThrowToKeeper ? keeperPos.x : sim.targetX;
          ballZ = sim.needThrowToKeeper ? keeperPos.z : sim.targetZ;
          ballY = sim.needThrowToKeeper ? keeperPos.y : 0.11;
        }
      }

      ballMesh.visible = showBall;
      ballShadowMesh.visible = showBall;
      if (showBall) {
        ballMesh.position.set(ballX, Math.max(0.11, ballY), ballZ);
        ballMesh.rotation.x += dt * 18;
        ballMesh.rotation.z += dt * 12;
        ballShadowMesh.position.set(ballX, 0.024, ballZ);
        const shadowScale = Math.max(0.45, 1 - ballY * 0.05);
        ballShadowMesh.scale.setScalar(shadowScale);
      }

      // Update 9 Outfielders (Chaser sprints to intercept & throw to keeper)
      currentRefs.fielderRigs.forEach((f, idx) => {
        const [bx0, bz0] = FIELD_COORDS_3D[idx];
        if (sim.active && idx === sim.chaserIdx && t > 1.5 && !sim.isSix && !sim.isBowled) {
          const clampTX = Math.max(-(R - 2), Math.min(R - 2, sim.targetX));
          const clampTZ = Math.max(-(R - 2), Math.min(R - 2, sim.targetZ));
          if (sim.isCaught) {
            f.root.position.set(bx0, 0, bz0);
            f.root.rotation.y = Math.atan2(-bx0, -9.1 - bz0);
            f.animateFielderCatch(clamp01((t - 1.5) / 1.8));
          } else if (t < 3.05) {
            const cp = easeSmooth((t - 1.5) / 1.55);
            const px = THREE.MathUtils.lerp(bx0, clampTX, cp);
            const pz = THREE.MathUtils.lerp(bz0, clampTZ, cp);
            f.root.position.set(px, 0, pz);
            f.root.rotation.y = Math.atan2(clampTX - bx0, clampTZ - bz0);
            f.animateFielderSprintAndThrow('CHASE', cp, sim.clock);
          } else if (sim.needThrowToKeeper && t < 3.35) {
            f.root.position.set(clampTX, 0, clampTZ);
            f.root.rotation.y = Math.atan2(keeperPos.x - clampTX, keeperPos.z - clampTZ);
            f.animateFielderSprintAndThrow('PICKUP', (t - 3.05) / 0.3, sim.clock);
          } else if (sim.needThrowToKeeper && t < 3.85) {
            f.root.position.set(clampTX, 0, clampTZ);
            f.root.rotation.y = Math.atan2(keeperPos.x - clampTX, keeperPos.z - clampTZ);
            f.animateFielderSprintAndThrow('THROW', (t - 3.35) / 0.45, sim.clock);
          } else {
            f.root.position.set(clampTX, 0, clampTZ);
            f.root.rotation.y = Math.atan2(-clampTX, -9.1 - clampTZ);
            f.applyFielderStance();
          }
        } else {
          f.root.position.set(bx0, 0, bz0);
          f.root.rotation.y = Math.atan2(-bx0, -9.1 - bz0);
          f.applyFielderStance();
          f.updateAnimation(dt, sim.clock + idx * 0.4);
        }
      });

      // Smooth 12-Camera Playing & Broadcast Choreography (zero per-frame allocations)
      const camMeta = CAMERA_BY_ID.get(sim.mode) || CAMERA_PRESETS_3D[0];
      const shouldFollowBall =
        sim.active && showBall && t > 1.52 && !sim.isBowled && (sim.autoFollow || Boolean(camMeta.tracksBall));
      const follow = shouldFollowBall ? easeSmooth((t - 1.52) / 0.42) : 0;
      const runT = sim.active ? clamp01(t / 0.94) : 0;
      const sideSign = isLHB ? -1 : 1;

      switch (sim.mode) {
        case 'STRIKER': {
          // Behind striker shoulder looking straight down pitch
          _desiredPos.set(sideSign * 1.15, 2.35, -14.8);
          _desiredLook.set(0, 1.35, 10.0);
          break;
        }
        case 'BATTER_HELMET': {
          // First-person batter helmet visor POV
          _desiredPos.set(sideSign * 0.42, 1.66, -10.35);
          if (sim.active && showBall && t >= 0.9) {
            _desiredLook.set(ballX * 0.85, Math.max(0.7, ballY * 0.85), Math.max(-2, ballZ));
          } else {
            _desiredLook.set(bowlReleaseX * 0.4, 1.35, 9.5);
          }
          break;
        }
        case 'BOWLER_RUN': {
          // Dynamic chase right behind bowler's shoulder during run-up and release
          const runZ = THREE.MathUtils.lerp(18.5, 10.8, runT);
          _desiredPos.set(bowlReleaseX * 1.45, THREE.MathUtils.lerp(2.7, 2.35, runT), runZ + 3.8);
          _desiredLook.set(ballX * 0.45, Math.max(0.7, ballY * 0.55), -10.2);
          break;
        }
        case 'KEEPER': {
          // Low wicketkeeper crouch looking through the stumps down the deck
          _desiredPos.set(sideSign * -0.55, 1.32, -13.2);
          _desiredLook.set(0, 1.15, 8.8);
          break;
        }
        case 'NON_STRIKER': {
          // Non-striker's crease angle peeking past umpire toward striker
          _desiredPos.set(sideSign * -2.35, 1.78, 8.6);
          _desiredLook.set(0, 1.12, -9.8);
          break;
        }
        case 'SLIP_CORDON': {
          // Tense sharp angle over first slip watching the outside edge & bat swing
          _desiredPos.set(sideSign * 4.4, 1.95, -13.6);
          _desiredLook.set(sideSign * -0.3, 1.1, -4.5);
          break;
        }
        case 'BROADCAST_END': {
          // Classic elevated telephoto broadcast behind bowler's end
          _desiredPos.set(0.35, 6.4, 24.5);
          _desiredLook.set(0, 1.1, -8.5);
          break;
        }
        case 'SIDE_SQUARE': {
          // Square-leg side-on broadcast seeing full pitch length & bounce arc
          _desiredPos.set(sideSign * 22.5, 4.6, -1.2);
          _desiredLook.set(0, 1.05, -2.5);
          break;
        }
        case 'STUMP_CAM': {
          // Dramatic ultra-low lens nestled inside the base of the striker's stumps
          _desiredPos.set(0, 0.42, -10.32);
          _desiredLook.set(showBall ? ballX * 0.45 : 0, showBall ? Math.max(0.95, ballY * 0.65) : 1.35, 9.5);
          break;
        }
        case 'SPIDERCAM': {
          // Sweeping overhead aerial cable rig tracking play smoothly
          if (sim.active && showBall) {
            const topHeight = Math.max(19, 21 + ballY * 0.85 + (sim.isSix ? 7 : 0));
            _desiredPos.set(
              THREE.MathUtils.clamp(ballX * 0.88, -R * 0.88, R * 0.88),
              topHeight,
              THREE.MathUtils.clamp(ballZ * 0.88 - 8.2, -R * 0.92, R * 0.92)
            );
            _desiredLook.set(ballX * 0.92, Math.max(0.4, ballY * 0.5), ballZ * 0.92);
          } else {
            _desiredPos.set(Math.sin(sim.clock * 0.25) * 9, 25, THREE.MathUtils.lerp(13.0, 2.0, runT));
            _desiredLook.set(0, 0.7, -1.8);
          }
          break;
        }
        case 'DEEP_BOUNDARY': {
          // Telephoto roving camera from deep mid-wicket / long-on tracking ball flight
          const anchorX = sideSign * -30;
          const anchorZ = 24;
          _desiredPos.set(anchorX, 5.8, anchorZ);
          if (sim.active && showBall && t > 1.35) {
            _desiredLook.set(ballX * 0.95, Math.max(1.0, ballY * 0.82), ballZ * 0.95);
          } else {
            _desiredLook.set(0, 1.2, -7.5);
          }
          break;
        }
        case 'FULL_STADIUM':
        default: {
          // Sweeping panoramic drone overlooking the entire stadium oval
          const angle = 0.62 + Math.sin(sim.clock * 0.14) * 0.18;
          _desiredPos.set(Math.sin(angle) * 44, 24.5, Math.cos(angle) * 40);
          _desiredLook.set(0, 1.4, 0);
          break;
        }
      }

      // Optional Follow-Ball override (only when user toggled Follow ON on a non-tracking camera)
      if (!camMeta.tracksBall && follow > 0.05 && showBall) {
        _trackCam.set(
          THREE.MathUtils.clamp(ballX * 0.74 + (sim.mode === 'FULL_STADIUM' ? 16 : 4.2), -R * 0.86, R * 0.86),
          Math.max(9.5, ballY * 0.7 + 10.2),
          THREE.MathUtils.clamp(ballZ * 0.74 - 10.5, -R * 0.92, R * 0.92)
        );
        _trackLook.set(ballX, Math.max(0.6, ballY * 0.75), ballZ);
        _desiredPos.lerp(_trackCam, follow * 0.9);
        _desiredLook.lerp(_trackLook, follow * 0.95);
      }

      const dampFactor = camMeta.tracksBall ? 7.6 : sim.mode === 'BOWLER_RUN' || sim.mode === 'BATTER_HELMET' ? 8.8 : 6.4;
      camPos.x = THREE.MathUtils.damp(camPos.x, _desiredPos.x, dampFactor, dt);
      camPos.y = THREE.MathUtils.damp(camPos.y, _desiredPos.y, dampFactor, dt);
      camPos.z = THREE.MathUtils.damp(camPos.z, _desiredPos.z, dampFactor, dt);
      camLook.x = THREE.MathUtils.damp(camLook.x, _desiredLook.x, dampFactor, dt);
      camLook.y = THREE.MathUtils.damp(camLook.y, _desiredLook.y, dampFactor, dt);
      camLook.z = THREE.MathUtils.damp(camLook.z, _desiredLook.z, dampFactor, dt);

      const nextFov = THREE.MathUtils.damp(camera.fov, camMeta.fov, 6.2, dt);
      if (Math.abs(nextFov - camera.fov) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);

      renderer.render(scene, camera);

      const nextBadge =
        follow > 0.15 && !camMeta.tracksBall
          ? isThrowBack
            ? `${camMeta.badge} · THROW`
            : `${camMeta.badge} · FOLLOW`
          : isThrowBack && camMeta.tracksBall
            ? `${camMeta.badge} · THROW`
            : camMeta.badge;
      setBadgeLabel((prev) => (prev === nextBadge ? prev : nextBadge));

      const nextStatus = !sim.active
        ? sim.bannerText
        : isThrowBack
          ? 'FIELDER THROWS TO KEEPER'
          : t >= 4.2
            ? sim.bannerText
            : t >= 1.55
              ? sim.isWicket
                ? sim.isCaught
                  ? 'OUT! FIELDER CATCH'
                  : 'TIMBER! WICKETS'
                : sim.isSix
                  ? 'MAXIMUM SIX!'
                  : sim.isFour
                    ? 'FOUR • RACING TO ROPE'
                    : 'CHASING BALL'
              : t < 0.92
                ? 'BOWLER RUN-UP'
                : 'DELIVERY';
      setStatusLabel((prev) => (prev === nextStatus ? prev : nextStatus));

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);

      currentRefs.stadium?.dispose();
      [currentRefs.strikerRig, currentRefs.nonStrikerRig, currentRefs.bowlerRig, currentRefs.keeperRig, ...currentRefs.fielderRigs].forEach((r) =>
        r?.dispose()
      );
      [currentRefs.umpireMain, currentRefs.umpireSquare].forEach((u) => u?.dispose());
      ballGeo.dispose();
      ballMat.dispose();
      ballShadowMesh.geometry.dispose();
      (ballShadowMesh.material as THREE.Material).dispose();
      rainGeo.dispose();
      rainMat.dispose();
      envRT.dispose();
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, []);

  // Reactive sync when Venue, Kits, Weather, Lighting, or Active Players change
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const atm = getSkyAtmosphere(effectiveLightPhase, weatherCondition);
    refs.scene.background = new THREE.Color(atm.bgHex);
    refs.scene.fog = new THREE.Fog(atm.bgHex, atm.fogNear, atm.fogFar);
    refs.renderer.toneMappingExposure = atm.exposure;
    refs.hemiLight.color.set(atm.hemiSky);
    refs.hemiLight.groundColor.set(atm.hemiGround);
    refs.hemiLight.intensity = atm.hemiInt;
    refs.sunLight.color.set(atm.sunColor);
    refs.sunLight.intensity = atm.sunInt;
    refs.sunLight.position.set(...atm.sunPos);
    refs.floodFillLight.color.set(atm.fillColor);
    refs.floodFillLight.intensity = atm.fillInt;
    if (refs.rainPoints) {
      refs.rainPoints.visible = weatherCondition === 'LIGHT_DRIZZLE' || weatherCondition === 'HEAVY_RAIN';
    }
    refs.rebuildStadium();
  }, [ground?.code, ground?.name, effectiveLightPhase, weatherCondition, battingKit, fieldingKit, tournamentSponsor, tournamentName]);

  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.rebuildParticipants();
  }, [
    battingTeamName,
    bowlingTeamName,
    battingKit,
    fieldingKit,
    strikerName,
    strikerNumber,
    nonStrikerName,
    nonStrikerNumber,
    bowlerName,
    bowlerNumber,
    battingHand,
  ]);

  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs?.stadium) return;
    refs.stadium.updateScoreboard({
      battingTeam: battingTeamName,
      bowlingTeam: bowlingTeamName,
      status: matchStatusText || 'LIVE 3D STRIKER',
      venue: venueTheme.label,
      sponsor: tournamentSponsor || SIKE_SPONSOR_NETWORK.presentingSponsor,
    });
  }, [battingTeamName, bowlingTeamName, matchStatusText, venueTheme.label, tournamentSponsor]);

  const handleReplayLast = () => {
    if (!outcomeTrigger) return;
    const sim = simRef.current;
    computeSimGeometry(outcomeTrigger.outcome);
    sim.active = true;
    sim.frozen = false;
    sim.replayMode = true;
    sim.completedFired = true;
    sim.t = 0;
    sim.paused = false;
    sceneRefs.current?.stadium?.strikerStumps.reset();
    sceneRefs.current?.umpireMain?.applyIdleStance('bowler_end');
    setPaused(false);
    setSeekTime(0);
    setTimingOpen(false);
  };

  const handleFinishNow = () => {
    const sim = simRef.current;
    sim.active = false;
    sim.frozen = false;
    sim.t = 0;
    setPaused(false);
    setSeekTime(0);
    setIsBallActive(false);
    setTimingOpen(false);
    if (!sim.completedFired) {
      sim.completedFired = true;
      onAnimationComplete();
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#08131d] text-[#eff8fa] relative overflow-hidden">
      {/* Main Three.js WebGL Stage */}
      <div className="relative flex-1 min-h-[200px]">
        <div ref={mountRef} className="w-full h-full" />

        {webglError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#071824] p-4 text-center">
            <p className="text-xs sm:text-sm font-bold text-amber-300">{webglError}</p>
            <button
              type="button"
              onClick={() => setWebglError(null)}
              className="px-3 py-1.5 rounded-lg bg-teal-500 text-slate-950 font-black text-xs cursor-pointer"
            >
              Retry 3D Stage
            </button>
          </div>
        )}

        {/* Top-Left Camera + Venue + Stance Label (no backdrop-blur over WebGL) */}
        <div className="absolute top-2 left-2 px-2.5 py-1 rounded-md bg-[#041520]/90 border border-teal-400/40 text-[10px] sm:text-[11px] font-black tracking-wider text-[#67fbd1] pointer-events-none">
          {badgeLabel} · {venueTheme.label.toUpperCase()} · {strikerStance.toUpperCase()}
        </div>

        {/* Top-Right Status & Timing Result Badge */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5 pointer-events-none">
          {lockedTiming && (
            <span className={`px-2 py-1 rounded-md border text-[10px] font-black uppercase ${TIMING_BADGE[lockedTiming].cls}`}>
              {TIMING_BADGE[lockedTiming].label}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-md bg-[#041520]/90 border border-emerald-800/70 text-[10px] font-black text-amber-300 uppercase">
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Interactive Shot Timing Bar (Active during bowler run-up before ball release) */}
      {timingOpen && !lockedTiming && (
        <div className="bg-[#061824] border-t border-teal-500/40 px-3 py-2 flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <Target className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] font-black uppercase tracking-wider text-teal-200">
              Shot Timing
            </span>
          </div>

          <div className="relative flex-1 h-5 rounded-full overflow-hidden border border-slate-700 bg-slate-900">
            {/* Timing Zones: Early / Good / Sweet Spot / Good / Late */}
            <div className="absolute inset-0 flex">
              <div className="w-[24%] bg-amber-600/50" />
              <div className="w-[15%] bg-teal-500/55" />
              <div className="w-[22%] bg-emerald-400/85 border-x border-white/60" />
              <div className="w-[15%] bg-teal-500/55" />
              <div className="w-[24%] bg-rose-600/50" />
            </div>
            {/* Moving Timing Cursor */}
            <div
              className="absolute top-0 bottom-0 w-1.5 -ml-0.5 bg-white shadow-[0_0_8px_#fff]"
              style={{ left: `${timingCursor * 100}%` }}
            />
          </div>

          <button
            type="button"
            onClick={handleLockShotTiming}
            className="min-h-[32px] px-3.5 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 font-black text-[11px] uppercase tracking-wider shadow cursor-pointer shrink-0"
          >
            Tap Hit
          </button>
        </div>
      )}

      {/* Interactive 3D Playing & Broadcast Camera Director Bar */}
      <div className="bg-[#0b1f2c] border-t border-[#244457] px-2.5 py-1.5 flex flex-col gap-1.5 shrink-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            <div className="flex items-center bg-[#122634] rounded-lg border border-[#2c4a5c] p-0.5 gap-0.5 mr-1">
              {(['ALL', 'PLAYING', 'BROADCAST'] as CamCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCamCategory(cat)}
                  className={`min-h-[26px] px-2 rounded text-[9.5px] font-black uppercase cursor-pointer transition ${
                    camCategory === cat
                      ? 'bg-[#67fbd1] text-[#051c21]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cat === 'ALL' ? 'All 12' : cat === 'PLAYING' ? 'Playing (6)' : 'Broadcast (6)'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setCamMode((cur) => {
                  const idx = CAMERA_PRESETS_3D.findIndex((c) => c.id === cur);
                  return CAMERA_PRESETS_3D[(idx + 1) % CAMERA_PRESETS_3D.length].id;
                })
              }
              className="min-h-[28px] px-2 rounded-lg text-[10px] font-black border bg-[#183242] text-amber-300 border-amber-400/50 hover:border-amber-300 cursor-pointer whitespace-nowrap"
              title="Cycle next camera angle (Shortcut: V)"
            >
              Next (V)
            </button>
            <button
              type="button"
              onClick={() => setAutoFollowBall((v) => !v)}
              className={`min-h-[28px] px-2 rounded-lg text-[10px] font-black border cursor-pointer whitespace-nowrap transition ${
                autoFollowBall || CAMERA_BY_ID.get(camMode)?.tracksBall
                  ? 'bg-amber-400/20 text-amber-300 border-amber-400/60'
                  : 'bg-[#183242] text-slate-300 border-[#345162]'
              }`}
              title="Auto-follow ball after contact (OFF keeps fixed Playing & Broadcast angles locked)"
            >
              Follow: {autoFollowBall || CAMERA_BY_ID.get(camMode)?.tracksBall ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            {CAMERA_PRESETS_3D.filter((cam) => camCategory === 'ALL' || cam.category === camCategory).map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => setCamMode(cam.id)}
                className={`min-h-[28px] px-2.5 rounded-lg text-[10px] font-black border cursor-pointer whitespace-nowrap transition ${
                  camMode === cam.id
                    ? cam.category === 'PLAYING'
                      ? 'bg-[#67fbd1] text-[#051c21] border-[#67fbd1]'
                      : 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-[#183242] text-white border-[#345162] hover:border-[#67fbd1]/60'
                }`}
                title={`${cam.category} camera: ${cam.badge}`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center bg-[#122634] rounded-lg border border-[#2c4a5c] p-0.5 gap-0.5">
            {(
              [
                { id: 'AUTO', label: 'Auto' },
                { id: 'DAY', label: 'Day' },
                { id: 'TWILIGHT', label: 'D/N' },
                { id: 'NIGHT', label: 'Night' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLightOverride(opt.id)}
                className={`min-h-[26px] px-1.5 rounded text-[9.5px] font-black uppercase cursor-pointer transition ${
                  lightOverride === opt.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title={`Switch lighting to ${opt.label}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

        <div className="flex items-center gap-1.5 flex-1 min-w-[180px] max-w-md">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="min-h-[30px] px-2 rounded-lg bg-[#183242] border border-[#345162] text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>

          <input
            aria-label="Replay timeline"
            type="range"
            min={0}
            max={4.75}
            step={0.02}
            value={seekTime}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              simRef.current.t = v;
              simRef.current.active = true;
              simRef.current.frozen = true;
              simRef.current.replayMode = true;
              setPaused(true);
              setSeekTime(v);
            }}
            className="flex-1 accent-[#67fbd1] min-w-[70px] cursor-pointer"
          />

          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
            className={`min-h-[30px] px-2 rounded-lg text-[10.5px] font-black border cursor-pointer ${
              speed === 0.5
                ? 'bg-[#67fbd1] text-[#051c21] border-[#67fbd1]'
                : 'bg-[#183242] text-white border-[#345162]'
            }`}
          >
            ½x
          </button>

          {outcomeTrigger && !isBallActive && (
            <button
              type="button"
              onClick={handleReplayLast}
              className="min-h-[30px] px-2 rounded-lg bg-[#183242] hover:bg-[#234559] border border-[#345162] text-[#67fbd1] text-[10.5px] font-black flex items-center gap-1 cursor-pointer"
              title="Replay last delivery in 3D Striker"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Replay</span>
            </button>
          )}

          {isBallActive && (
            <button
              type="button"
              onClick={handleFinishNow}
              className="min-h-[30px] px-2 rounded-lg bg-amber-400 text-slate-950 text-[10.5px] font-black flex items-center gap-1 cursor-pointer"
              title="Complete delivery immediately"
            >
              <FastForward className="w-3 h-3" />
              <span>Skip</span>
            </button>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMatch3DStriker;
