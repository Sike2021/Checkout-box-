import * as THREE from 'three';
import { Ground } from '../../types';
import { SIKE_SPONSOR_NETWORK } from '../../data';
import { LightPhase, StadiumKitColors } from './broadcastEngine';

export interface VenueTheme3D {
  id: string;
  label: string;
  bowlRadius: number;
  grassTop: string;
  grassBottom: string;
  stripeTint: string;
  mowStyle: 'stripes' | 'rings' | 'checker' | 'diagonal';
  pitchCols: [string, string, string];
  tierA: string;
  tierB: string;
  tierAccent: string;
  wallColor: string;
  ropeColor: string;
  roofStyle: 'cantilever' | 'arch' | 'pavilion' | 'gantry' | 'terrace' | 'heritage' | 'modern';
  skyline: 'floodlights' | 'trees' | 'lake' | 'mosque' | 'city';
  roofColor: string;
  roofTrim: string;
}

export function getVenueTheme3D(ground?: Ground): VenueTheme3D {
  const code = (ground?.code || '').toUpperCase();
  const name = (ground?.name || '').toLowerCase();

  if (code === 'HCG' || name.includes('hose')) {
    return {
      id: 'HCG',
      label: ground?.name || 'Hose Cricket Ground',
      bowlRadius: 56,
      grassTop: '#0f4c28',
      grassBottom: '#1c6d39',
      stripeTint: 'rgba(220, 252, 231, 0.065)',
      mowStyle: 'diagonal',
      pitchCols: ['#977647', '#b89763', '#9a7849'],
      tierA: '#11223a',
      tierB: '#1e2f47',
      tierAccent: '#14b8a6',
      wallColor: '#09111e',
      ropeColor: '#38bdf8',
      roofStyle: 'cantilever',
      skyline: 'floodlights',
      roofColor: '#09111e',
      roofTrim: '#2dd4bf',
    };
  }
  if (code === 'KCG' || name.includes('keenjhur')) {
    return {
      id: 'KCG',
      label: ground?.name || 'Keenjhur Cricket Ground',
      bowlRadius: 62,
      grassTop: '#125128',
      grassBottom: '#21753c',
      stripeTint: 'rgba(236, 253, 245, 0.07)',
      mowStyle: 'stripes',
      pitchCols: ['#937649', '#b89968', '#96794b'],
      tierA: '#132438',
      tierB: '#233b56',
      tierAccent: '#f59e0b',
      wallColor: '#0d2038',
      ropeColor: '#fef9c3',
      roofStyle: 'arch',
      skyline: 'floodlights',
      roofColor: '#0f172a',
      roofTrim: '#fbbf24',
    };
  }
  if (code === 'SG' || name.includes('school')) {
    return {
      id: 'SG',
      label: ground?.name || 'School Ground',
      bowlRadius: 56,
      grassTop: '#195424',
      grassBottom: '#287735',
      stripeTint: 'rgba(254, 243, 199, 0.06)',
      mowStyle: 'rings',
      pitchCols: ['#a18352', '#c3a572', '#9e7f4e'],
      tierA: '#332419',
      tierB: '#523b28',
      tierAccent: '#10b981',
      wallColor: '#0d3b1e',
      ropeColor: '#fef9c3',
      roofStyle: 'pavilion',
      skyline: 'trees',
      roofColor: '#5c1414',
      roofTrim: '#fde68a',
    };
  }
  if (code === 'TG' || name.includes('transformer')) {
    return {
      id: 'TG',
      label: ground?.name || 'Transformer Ground',
      bowlRadius: 63,
      grassTop: '#0d4723',
      grassBottom: '#1a6633',
      stripeTint: 'rgba(187, 247, 208, 0.065)',
      mowStyle: 'checker',
      pitchCols: ['#867346', '#a9935f', '#897548'],
      tierA: '#18181b',
      tierB: '#2e2e36',
      tierAccent: '#ec4899',
      wallColor: '#09090b',
      ropeColor: '#f4f4f5',
      roofStyle: 'gantry',
      skyline: 'city',
      roofColor: '#18181b',
      roofTrim: '#f43f5e',
    };
  }
  if (code === 'LWG' || name.includes('lake')) {
    return {
      id: 'LWG',
      label: ground?.name || 'Lake Way Ground',
      bowlRadius: 60,
      grassTop: '#11552d',
      grassBottom: '#227a41',
      stripeTint: 'rgba(240, 253, 244, 0.065)',
      mowStyle: 'rings',
      pitchCols: ['#9a7c4d', '#bd9f6d', '#9c7d4e'],
      tierA: '#112257',
      tierB: '#1d4ed8',
      tierAccent: '#facc15',
      wallColor: '#0c1638',
      ropeColor: '#ffffff',
      roofStyle: 'modern',
      skyline: 'lake',
      roofColor: '#082f49',
      roofTrim: '#7dd3fc',
    };
  }
  if (code === 'HGG' || name.includes('home gate')) {
    return {
      id: 'HGG',
      label: ground?.name || 'Home Gate Ground',
      bowlRadius: 60,
      grassTop: '#144923',
      grassBottom: '#246b32',
      stripeTint: 'rgba(220, 252, 231, 0.06)',
      mowStyle: 'stripes',
      pitchCols: ['#886c43', '#ad8f61', '#8b6f46'],
      tierA: '#3d1915',
      tierB: '#5c2a22',
      tierAccent: '#fb923c',
      wallColor: '#290f03',
      ropeColor: '#fde68a',
      roofStyle: 'terrace',
      skyline: 'trees',
      roofColor: '#4a1808',
      roofTrim: '#fed7aa',
    };
  }
  if (code === 'MCG' || name.includes('mosque')) {
    return {
      id: 'MCG',
      label: ground?.name || 'Mosque Cricket Ground',
      bowlRadius: 62,
      grassTop: '#164f27',
      grassBottom: '#257037',
      stripeTint: 'rgba(254, 249, 195, 0.06)',
      mowStyle: 'checker',
      pitchCols: ['#987a4b', '#bc9e6c', '#957547'],
      tierA: '#2b1504',
      tierB: '#4f2309',
      tierAccent: '#fbbf24',
      wallColor: '#111827',
      ropeColor: '#fef08a',
      roofStyle: 'heritage',
      skyline: 'mosque',
      roofColor: '#2d1103',
      roofTrim: '#fcd34d',
    };
  }

  const hash = (ground?.name || 'STADIUM')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const styles: VenueTheme3D['roofStyle'][] = ['cantilever', 'arch', 'modern', 'gantry', 'pavilion'];
  const mows: VenueTheme3D['mowStyle'][] = ['stripes', 'rings', 'checker', 'diagonal'];
  const skies: VenueTheme3D['skyline'][] = ['city', 'floodlights', 'lake', 'trees'];
  const tierPairs: Array<[string, string, string]> = [
    ['#111827', '#273549', '#38bdf8'],
    ['#210b21', '#4a1675', '#facc15'],
    ['#043326', '#065f46', '#34d399'],
    ['#280547', '#431569', '#f472b6'],
  ];
  const [tierA, tierB, tierAccent] = tierPairs[hash % tierPairs.length];
  return {
    id: code || 'WL',
    label: ground?.name || 'International Cricket Stadium',
    bowlRadius: 62,
    grassTop: '#114d27',
    grassBottom: '#20723a',
    stripeTint: 'rgba(220, 252, 231, 0.065)',
    mowStyle: mows[hash % mows.length],
    pitchCols: ['#957647', '#ba9b69', '#97794a'],
    tierA,
    tierB,
    tierAccent,
    wallColor: '#090e1a',
    ropeColor: '#faf4c7',
    roofStyle: styles[hash % styles.length],
    skyline: skies[hash % skies.length],
    roofColor: tierA,
    roofTrim: tierAccent,
  };
}

export interface StumpRig3D {
  group: THREE.Group;
  stumps: THREE.Mesh[];
  bails: THREE.Mesh[];
  reset: () => void;
  setBroken: (progress: number) => void;
}

export interface Stadium3DBundle {
  group: THREE.Group;
  theme: VenueTheme3D;
  boundaryRadius: number;
  strikerStumps: StumpRig3D;
  bowlerStumps: StumpRig3D;
  crowdMesh: THREE.InstancedMesh;
  crowdBaseTransforms: Array<{ x: number; y: number; z: number; rotY: number; phase: number }>;
  ledTexture: THREE.CanvasTexture;
  scoreboardTexture: THREE.CanvasTexture;
  updateScoreboard: (info: {
    battingTeam: string;
    bowlingTeam: string;
    status: string;
    venue: string;
    sponsor: string;
  }) => void;
  dispose: () => void;
}

function createTurfTexture(theme: VenueTheme3D): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size * 0.52);
  grad.addColorStop(0, theme.grassBottom);
  grad.addColorStop(1, theme.grassTop);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = theme.stripeTint;
  if (theme.mowStyle === 'stripes') {
    for (let x = 0; x < size; x += 64) {
      ctx.fillRect(x, 0, 32, size);
    }
  } else if (theme.mowStyle === 'rings') {
    ctx.strokeStyle = theme.stripeTint;
    ctx.lineWidth = 22;
    for (let r = 64; r < size * 0.5; r += 56) {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (theme.mowStyle === 'checker') {
    for (let x = 0; x < size; x += 64) {
      for (let y = 0; y < size; y += 64) {
        if (((x / 64) + (y / 64)) % 2 === 0) {
          ctx.fillRect(x, y, 64, 64);
        }
      }
    }
  } else {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(Math.PI / 5);
    for (let x = -size; x < size; x += 64) {
      ctx.fillRect(x, -size, 32, size * 2);
    }
    ctx.restore();
  }

  // Subtle turf grain noise
  ctx.fillStyle = 'rgba(0, 0, 0, 0.04)';
  for (let i = 0; i < 1600; i++) {
    const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const ry = (Math.sin(i * 78.233) * 43758.5453) % 1;
    ctx.fillRect(Math.abs(rx) * size, Math.abs(ry) * size, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createPitchTexture(theme: VenueTheme3D): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, theme.pitchCols[0]);
  grad.addColorStop(0.5, theme.pitchCols[1]);
  grad.addColorStop(1, theme.pitchCols[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Wear & rough patches near good length and footmarks
  ctx.fillStyle = 'rgba(92, 68, 36, 0.16)';
  for (let i = 0; i < 18; i++) {
    const y = 140 + ((i * 53) % 740);
    const x = 150 + ((i * 71) % 210);
    ctx.beginPath();
    ctx.ellipse(x, y, 22 + (i % 4) * 8, 12 + (i % 3) * 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp regulation white crease lines
  ctx.fillStyle = '#f8fafc';
  const strikerZ = 82; // Popping crease offset (8.84m / 10.06m mapped)
  // Striker end (top = -Z)
  ctx.fillRect(0, 54, 512, 6); // Bowling crease
  ctx.fillRect(0, 54 + strikerZ, 512, 8); // Popping crease
  ctx.fillRect(92, 12, 6, 130); // Return crease L
  ctx.fillRect(414, 12, 6, 130); // Return crease R

  // Bowler end (bottom = +Z)
  ctx.fillRect(0, 964, 512, 6);
  ctx.fillRect(0, 964 - strikerZ, 512, 8);
  ctx.fillRect(92, 882, 6, 130);
  ctx.fillRect(414, 882, 6, 130);

  // Subtle center pitch crest
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(theme.id, 256, 516);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createLedRibbonTexture(
  theme: VenueTheme3D,
  battingKit: StadiumKitColors,
  fieldingKit: StadiumKitColors,
  tournamentSponsor?: string,
  tournamentName?: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 2048, 128);

  const signifyPartner = SIKE_SPONSOR_NETWORK.partners[1];
  const goldPartner = SIKE_SPONSOR_NETWORK.partners[2];
  const gamesPartner = SIKE_SPONSOR_NETWORK.partners[3];
  const studiosPartner = SIKE_SPONSOR_NETWORK.partners[5];
  const items = [
    { text: `${SIKE_SPONSOR_NETWORK.presentingSponsor} · ${SIKE_SPONSOR_NETWORK.tagline}`, bg: '#0f172a', fg: '#fbbf24' },
    { text: `${signifyPartner.name} · ${signifyPartner.role}`, bg: signifyPartner.bgColor, fg: signifyPartner.textColor },
    { text: `${battingKit.bannerText || battingKit.shortCode} · ${battingKit.sponsorText || SIKE_SPONSOR_NETWORK.parentGroup}`, bg: battingKit.bannerBgColor || battingKit.primary, fg: battingKit.bannerTextColor || '#ffffff' },
    { text: `${goldPartner.name} · ${gamesPartner.name}`, bg: '#18181b', fg: '#34d399' },
    { text: `${tournamentSponsor || SIKE_SPONSOR_NETWORK.parentGroup} ${tournamentName || 'T20 CUP'}`, bg: '#064e3b', fg: '#fde047' },
    { text: `${fieldingKit.bannerText || fieldingKit.shortCode} · ${studiosPartner.name}`, bg: fieldingKit.bannerBgColor || fieldingKit.primary, fg: fieldingKit.bannerTextColor || '#ffffff' },
  ];

  const segW = 2048 / items.length;
  items.forEach((item, idx) => {
    const x = idx * segW;
    ctx.fillStyle = item.bg;
    ctx.fillRect(x + 4, 8, segW - 8, 112);
    ctx.strokeStyle = theme.tierAccent;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 4, 8, segW - 8, 112);
    ctx.fillStyle = item.fg;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.text.toUpperCase().slice(0, 26), x + segW / 2, 64);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  return tex;
}

function createStumpRig(zPos: number): StumpRig3D {
  const group = new THREE.Group();
  group.position.set(0, 0, zPos);

  const stumpMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.45 });
  const bailMat = new THREE.MeshStandardMaterial({
    color: '#fb923c',
    emissive: '#ea580c',
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  const stumpGeo = new THREE.CylinderGeometry(0.028, 0.03, 0.74, 12);
  const stumps: THREE.Mesh[] = [];
  [-0.115, 0, 0.115].forEach((x) => {
    const m = new THREE.Mesh(stumpGeo, stumpMat);
    m.position.set(x, 0.37, 0);
    m.castShadow = true;
    stumps.push(m);
    group.add(m);
  });

  const bailGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.105, 8);
  const bails: THREE.Mesh[] = [];
  [-0.057, 0.057].forEach((x) => {
    const b = new THREE.Mesh(bailGeo, bailMat);
    b.rotation.z = Math.PI / 2;
    b.position.set(x, 0.755, 0);
    bails.push(b);
    group.add(b);
  });

  return {
    group,
    stumps,
    bails,
    reset: () => {
      const xs = [-0.115, 0, 0.115];
      stumps.forEach((s, i) => {
        s.position.set(xs[i], 0.37, 0);
        s.rotation.set(0, 0, 0);
      });
      bails[0].position.set(-0.057, 0.755, 0);
      bails[0].rotation.set(0, 0, Math.PI / 2);
      bails[1].position.set(0.057, 0.755, 0);
      bails[1].rotation.set(0, 0, Math.PI / 2);
      bailMat.emissiveIntensity = 0.25;
    },
    setBroken: (progress: number) => {
      const p = Math.min(1, Math.max(0, progress));
      // Off & middle stumps tumble backwards cleanly
      stumps[0].position.set(-0.115 - p * 0.18, 0.37 - p * 0.12, -p * 0.55);
      stumps[0].rotation.set(-p * 0.95, 0, p * 0.45);
      stumps[1].position.set(p * 0.06, 0.37 - p * 0.22, -p * 1.15);
      stumps[1].rotation.set(-p * 1.45, p * 0.4, -p * 0.3);
      stumps[2].rotation.set(-p * 0.25, 0, -p * 0.18);

      bails[0].position.set(-0.12 - p * 0.45, 0.76 + Math.sin(p * Math.PI) * 0.75 - p * 0.65, -p * 0.9);
      bails[0].rotation.set(p * 4.5, p * 3.1, Math.PI / 2 + p * 2.4);
      bails[1].position.set(0.12 + p * 0.38, 0.76 + Math.sin(p * Math.PI) * 0.62 - p * 0.64, -p * 0.75);
      bails[1].rotation.set(-p * 3.8, -p * 2.2, Math.PI / 2 - p * 2.9);
      bailMat.emissiveIntensity = 1.6;
    },
  };
}

function createSkyDomeTexture(lightPhase: LightPhase): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);

  if (lightPhase === 'NIGHT') {
    grad.addColorStop(0.0, '#020617');
    grad.addColorStop(0.38, '#08142c');
    grad.addColorStop(0.55, '#0f2347');
    grad.addColorStop(1.0, '#020617');
  } else if (lightPhase === 'TWILIGHT') {
    grad.addColorStop(0.0, '#130c33');
    grad.addColorStop(0.28, '#2b1b54');
    grad.addColorStop(0.45, '#7c2d61');
    grad.addColorStop(0.55, '#d97706');
    grad.addColorStop(1.0, '#0b1628');
  } else if (lightPhase === 'MORNING') {
    grad.addColorStop(0.0, '#1e5ba8');
    grad.addColorStop(0.36, '#3b82c4');
    grad.addColorStop(0.52, '#bae6fd');
    grad.addColorStop(1.0, '#1e3a5f');
  } else {
    // Crisp sunlit broadcast sky
    grad.addColorStop(0.0, '#0b4182');
    grad.addColorStop(0.36, '#1d68b5');
    grad.addColorStop(0.53, '#6fb5eb');
    grad.addColorStop(1.0, '#0c2747');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  if (lightPhase === 'NIGHT' || lightPhase === 'TWILIGHT') {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 42; i++) {
      const x = (i * 19) % 62;
      const y = (i * 31) % 190;
      ctx.fillRect(x, y, i % 3 === 0 ? 2 : 1, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildStadium3DEnvironment(params: {
  ground?: Ground;
  battingKit: StadiumKitColors;
  fieldingKit: StadiumKitColors;
  lightPhase: LightPhase;
  tournamentSponsor?: string;
  tournamentName?: string;
}): Stadium3DBundle {
  const { ground, battingKit, fieldingKit, lightPhase, tournamentSponsor, tournamentName } = params;
  const theme = getVenueTheme3D(ground);
  const boundaryRadius = theme.bowlRadius;
  const group = new THREE.Group();

  // 0. Broadcast Sky Dome (Crisp gradient per time of day, zero horizon muddiness)
  const skyTex = createSkyDomeTexture(lightPhase);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(210, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  group.add(skyDome);

  // 1. Outfield Turf (low envMapIntensity eliminates whitish RoomEnvironment glare on matte grass)
  const turfTex = createTurfTexture(theme);
  const turfGeo = new THREE.CircleGeometry(boundaryRadius + 6, 72);
  const turfMat = new THREE.MeshStandardMaterial({
    map: turfTex,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
  const turfMesh = new THREE.Mesh(turfGeo, turfMat);
  turfMesh.rotation.x = -Math.PI / 2;
  turfMesh.receiveShadow = true;
  group.add(turfMesh);

  // 30-yard Inner Circle Line
  const circleGeo = new THREE.RingGeometry(24.8, 25.1, 64);
  const circleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const innerCircle = new THREE.Mesh(circleGeo, circleMat);
  innerCircle.rotation.x = -Math.PI / 2;
  innerCircle.position.y = 0.015;
  group.add(innerCircle);

  // Boundary Rope
  const ropeGeo = new THREE.TorusGeometry(boundaryRadius, 0.22, 10, 84);
  const ropeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme.ropeColor),
    roughness: 0.4,
    metalness: 0.1,
  });
  const ropeMesh = new THREE.Mesh(ropeGeo, ropeMat);
  ropeMesh.rotation.x = Math.PI / 2;
  ropeMesh.position.y = 0.16;
  group.add(ropeMesh);

  // 2. 22-Yard Pitch Strip
  const pitchTex = createPitchTexture(theme);
  const pitchGeo = new THREE.PlaneGeometry(3.2, 22.4);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.012;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // Stumps
  const strikerStumps = createStumpRig(-10.06);
  const bowlerStumps = createStumpRig(10.06);
  group.add(strikerStumps.group);
  group.add(bowlerStumps.group);

  // 3. LED Perimeter Boards (Sike Sports Group Network)
  const ledTex = createLedRibbonTexture(theme, battingKit, fieldingKit, tournamentSponsor, tournamentName);
  const ledRadius = boundaryRadius + 3.2;
  const ledGeo = new THREE.CylinderGeometry(ledRadius, ledRadius, 1.35, 64, 1, true);
  const ledMat = new THREE.MeshStandardMaterial({
    map: ledTex,
    side: THREE.BackSide,
    emissive: '#ffffff',
    emissiveMap: ledTex,
    emissiveIntensity: lightPhase === 'NIGHT' ? 1.05 : lightPhase === 'TWILIGHT' ? 0.72 : 0.25,
    roughness: 0.4,
    envMapIntensity: 0.15,
  });
  const ledRing = new THREE.Mesh(ledGeo, ledMat);
  ledRing.position.y = 0.7;
  group.add(ledRing);

  // 4. Tiered Stadium Bowl
  const tierMatA = new THREE.MeshStandardMaterial({ color: theme.tierA, roughness: 0.9, envMapIntensity: 0.12, side: THREE.DoubleSide });
  const tierMatB = new THREE.MeshStandardMaterial({ color: theme.tierB, roughness: 0.88, envMapIntensity: 0.12, side: THREE.DoubleSide });
  const lowerBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(boundaryRadius + 15, boundaryRadius + 4, 8, 56, 1, true),
    tierMatA
  );
  lowerBowl.position.y = 4;
  group.add(lowerBowl);

  const upperBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(boundaryRadius + 25, boundaryRadius + 15, 9, 56, 1, true),
    tierMatB
  );
  upperBowl.position.y = 12.2;
  group.add(upperBowl);

  // 5. Roof Architecture (Unique per ground!)
  const roofMat = new THREE.MeshStandardMaterial({
    color: theme.roofColor,
    roughness: 0.45,
    metalness: 0.4,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: theme.roofTrim,
    emissive: theme.roofTrim,
    emissiveIntensity: lightPhase === 'NIGHT' ? 0.55 : 0.15,
    roughness: 0.35,
  });

  if (theme.roofStyle === 'arch') {
    const archGeo = new THREE.TorusGeometry(boundaryRadius + 18, 0.75, 10, 48, Math.PI);
    const arch1 = new THREE.Mesh(archGeo, trimMat);
    arch1.position.set(0, 14, -12);
    group.add(arch1);
    const arch2 = new THREE.Mesh(archGeo, trimMat);
    arch2.position.set(0, 14, 12);
    group.add(arch2);
  } else if (theme.roofStyle === 'pavilion' || theme.roofStyle === 'heritage') {
    const pav = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 12), roofMat);
    pav.position.set(0, 16, boundaryRadius + 18);
    group.add(pav);
    const gable = new THREE.Mesh(new THREE.ConeGeometry(18, 6, 4), trimMat);
    gable.rotation.y = Math.PI / 4;
    gable.position.set(0, 23, boundaryRadius + 18);
    group.add(gable);
  } else if (theme.roofStyle === 'gantry') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const gantry = new THREE.Mesh(new THREE.BoxGeometry(18, 1.4, 5), roofMat);
      gantry.position.set(Math.cos(a) * (boundaryRadius + 18), 18.5, Math.sin(a) * (boundaryRadius + 18));
      gantry.rotation.y = -a + Math.PI / 2;
      group.add(gantry);
    }
  } else {
    // Cantilever / Modern / Terrace segmented ring roof
    const ringRoof = new THREE.Mesh(
      new THREE.RingGeometry(boundaryRadius + 11, boundaryRadius + 27, 48),
      roofMat
    );
    ringRoof.rotation.x = Math.PI / 2 + 0.08;
    ringRoof.position.y = 18.5;
    group.add(ringRoof);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(boundaryRadius + 11.2, 0.38, 8, 64), trimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 18.4;
    group.add(rim);
  }

  // 6. Sightscreen at Bowler's End (+Z)
  const sightScreen = new THREE.Mesh(
    new THREE.BoxGeometry(14, 5.2, 0.6),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 })
  );
  sightScreen.position.set(0, 2.8, boundaryRadius + 4.5);
  group.add(sightScreen);

  // 7. Giant Stadium Scoreboard Screen
  const scoreCanvas = document.createElement('canvas');
  scoreCanvas.width = 512;
  scoreCanvas.height = 256;
  const scoreboardTexture = new THREE.CanvasTexture(scoreCanvas);
  scoreboardTexture.colorSpace = THREE.SRGBColorSpace;

  const updateScoreboard = (info: {
    battingTeam: string;
    bowlingTeam: string;
    status: string;
    venue: string;
    sponsor: string;
  }) => {
    const sCtx = scoreCanvas.getContext('2d');
    if (!sCtx) return;
    sCtx.fillStyle = '#04121c';
    sCtx.fillRect(0, 0, 512, 256);
    sCtx.strokeStyle = theme.tierAccent;
    sCtx.lineWidth = 8;
    sCtx.strokeRect(6, 6, 500, 244);

    sCtx.fillStyle = '#38bdf8';
    sCtx.font = 'bold 20px system-ui, sans-serif';
    sCtx.textAlign = 'center';
    sCtx.fillText(info.venue.toUpperCase().slice(0, 32), 256, 38);

    sCtx.fillStyle = '#ffffff';
    sCtx.font = '900 36px system-ui, sans-serif';
    sCtx.fillText(`${info.battingTeam.toUpperCase().slice(0, 12)}  VS  ${info.bowlingTeam.toUpperCase().slice(0, 12)}`, 256, 102);

    sCtx.fillStyle = '#fbbf24';
    sCtx.font = '900 34px system-ui, sans-serif';
    sCtx.fillText(info.status.toUpperCase().slice(0, 24), 256, 165);

    sCtx.fillStyle = '#a7f3d0';
    sCtx.font = 'bold 20px system-ui, sans-serif';
    sCtx.fillText(info.sponsor.toUpperCase().slice(0, 30), 256, 222);

    scoreboardTexture.needsUpdate = true;
  };

  updateScoreboard({
    battingTeam: battingKit.shortCode,
    bowlingTeam: fieldingKit.shortCode,
    status: 'LIVE 3D STRIKER',
    venue: theme.label,
    sponsor: tournamentSponsor || SIKE_SPONSOR_NETWORK.presentingSponsor,
  });

  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 21.5, boundaryRadius + 16);
  boardGroup.rotation.y = Math.PI;
  const boardHousing = new THREE.Mesh(
    new THREE.BoxGeometry(22, 10.5, 1.2),
    new THREE.MeshStandardMaterial({ color: '#090d16', metalness: 0.7, roughness: 0.25 })
  );
  boardGroup.add(boardHousing);
  const boardScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(20.6, 9.2),
    new THREE.MeshBasicMaterial({ map: scoreboardTexture })
  );
  boardScreen.position.z = 0.65;
  boardGroup.add(boardScreen);
  group.add(boardGroup);

  // 8. Skyline Features (Floodlight Towers / Trees / Lake / Mosque / City)
  const towerMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.35 });
  const lampOn = lightPhase === 'TWILIGHT' || lightPhase === 'NIGHT';
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: lightPhase === 'NIGHT' ? '#fffbeb' : '#fef3c7',
    emissiveIntensity: lightPhase === 'NIGHT' ? 3.2 : lampOn ? 2.1 : 0.08,
  });
  const beamMat = lampOn
    ? new THREE.MeshBasicMaterial({
        color: lightPhase === 'NIGHT' ? '#e0f2fe' : '#fef3c7',
        transparent: true,
        opacity: lightPhase === 'NIGHT' ? 0.085 : 0.05,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    : null;

  // Always include 4 stadium floodlight towers; cast visible atmospheric light cones under Twilight & Night
  [0.7, 2.44, 3.84, 5.58].forEach((ang) => {
    const r = boundaryRadius + 24;
    const pylon = new THREE.Group();
    pylon.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    pylon.lookAt(0, 0, 0);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, 38, 8), towerMat);
    pole.position.y = 19;
    pylon.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 0.9), lampMat);
    head.position.set(0, 38.5, 0.5);
    head.rotation.x = 0.35;
    pylon.add(head);

    if (beamMat) {
      const coneLen = 74;
      const beam = new THREE.Mesh(new THREE.ConeGeometry(22, coneLen, 16, 1, true), beamMat);
      // Orient cone apex from tower head toward center pitch
      beam.position.set(0, 38.5 - coneLen * 0.28, 0.5 + coneLen * 0.42);
      beam.rotation.x = -Math.PI / 2 - 0.54;
      pylon.add(beam);
    }

    group.add(pylon);
  });

  if (theme.skyline === 'trees') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.85 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const tr = boundaryRadius + 30;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 6, 7), trunkMat);
      trunk.position.set(Math.cos(a) * tr, 3, Math.sin(a) * tr);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), leafMat);
      canopy.position.set(Math.cos(a) * tr, 8, Math.sin(a) * tr);
      group.add(trunk, canopy);
    }
  } else if (theme.skyline === 'lake') {
    const lakeMesh = new THREE.Mesh(
      new THREE.RingGeometry(boundaryRadius + 25, boundaryRadius + 95, 64),
      new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.12, metalness: 0.45 })
    );
    lakeMesh.rotation.x = -Math.PI / 2;
    lakeMesh.position.y = -0.3;
    group.add(lakeMesh);
  } else if (theme.skyline === 'mosque') {
    const domeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    dome.position.set(-22, 18, -(boundaryRadius + 34));
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 32, 12), domeMat);
    minaret.position.set(-10, 16, -(boundaryRadius + 34));
    group.add(dome, minaret);
  } else if (theme.skyline === 'city') {
    const cityMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: '#38bdf8',
      emissiveIntensity: lampOn ? 0.25 : 0.03,
      roughness: 0.5,
    });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const h = 18 + ((i * 17) % 24);
      const cr = boundaryRadius + 34;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(7, h, 7), cityMat);
      bldg.position.set(Math.cos(a) * cr, h / 2, Math.sin(a) * cr);
      group.add(bldg);
    }
  }

  // 9. Instanced Crowd Spectators across Lower & Upper Bowls
  const crowdCount = 720;
  const fanGeo = new THREE.BoxGeometry(0.65, 1.1, 0.45);
  const fanMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.02, envMapIntensity: 0.1 });
  const crowdMesh = new THREE.InstancedMesh(fanGeo, fanMat, crowdCount);
  const crowdPalette = [
    new THREE.Color(battingKit.primary),
    new THREE.Color(fieldingKit.primary),
    new THREE.Color('#fbbf24'),
    new THREE.Color('#38bdf8'),
    new THREE.Color('#f43f5e'),
    new THREE.Color('#e2e8f0'),
  ];
  const crowdBaseTransforms: Array<{ x: number; y: number; z: number; rotY: number; phase: number }> = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < crowdCount; i++) {
    const upper = i >= 380;
    const angle = (i * 2.39996) % (Math.PI * 2);
    const tierOffset = (i % 5) * 1.9;
    const radius = (upper ? boundaryRadius + 15.5 : boundaryRadius + 5.2) + tierOffset;
    const y = (upper ? 8.6 : 1.4) + tierOffset * 0.72;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const rotY = Math.atan2(-x, -z);
    const phase = (i * 0.37) % (Math.PI * 2);
    crowdBaseTransforms.push({ x, y, z, rotY, phase });

    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.setScalar(0.9 + ((i % 3) * 0.08));
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(i, dummy.matrix);
    crowdMesh.setColorAt(i, crowdPalette[i % crowdPalette.length]);
  }
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  group.add(crowdMesh);

  const dispose = () => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const texs = new Set<THREE.Texture>([skyTex, turfTex, pitchTex, ledTex, scoreboardTexture]);
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !geos.has(mesh.geometry)) {
        geos.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      const mList = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      mList.forEach((m) => {
        if (!mats.has(m)) {
          mats.add(m);
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) texs.add(std.map);
          if (std.emissiveMap) texs.add(std.emissiveMap);
          m.dispose();
        }
      });
    });
    texs.forEach((t) => t.dispose());
  };

  return {
    group,
    theme,
    boundaryRadius,
    strikerStumps,
    bowlerStumps,
    crowdMesh,
    crowdBaseTransforms,
    ledTexture: ledTex,
    scoreboardTexture,
    updateScoreboard,
    dispose,
  };
}
