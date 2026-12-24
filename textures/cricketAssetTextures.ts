// textures/cricketAssetTextures.ts
import * as THREE from 'three';

export interface JerseyTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  collarColor: string;
  stripeColor: string;
  teamCode: string;
  teamName: string;
  sponsorText?: string;
  clubInitials?: string;
  trouserColor?: string;
  helmetColor?: string;
  padColor?: string;
  pattern?: string;
}

export interface UmpireTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  collarColor: string;
  trouserColor: string;
  hatColor: string;
  themeName: string;
}

export const UMPIRE_PRESETS: Record<string, UmpireTheme> = {
  ICC_NEON: {
    primaryColor: '#eab308', // High-visibility Optic Yellow
    secondaryColor: '#090d16', // Deep Jet Black
    accentColor: '#38bdf8',
    collarColor: '#090d16',
    trouserColor: '#0f172a',
    hatColor: '#ffffff',
    themeName: 'ICC Elite (Fluorescent)',
  },
  ICC_CYAN: {
    primaryColor: '#0284c7', // Sky Cyan Blue
    secondaryColor: '#090d16',
    accentColor: '#ffffff',
    collarColor: '#090d16',
    trouserColor: '#0f172a',
    hatColor: '#ffffff',
    themeName: 'ICC World Cup (Cyan)',
  },
  CLASSIC_WHITE: {
    primaryColor: '#f8fafc', // Pristine Test White
    secondaryColor: '#1e293b',
    accentColor: '#0f172a',
    collarColor: '#1e293b',
    trouserColor: '#0f172a',
    hatColor: '#ffffff',
    themeName: 'Traditional Test (White)',
  },
  ICC_BURGUNDY: {
    primaryColor: '#881337', // Crimson Burgundy
    secondaryColor: '#0f172a',
    accentColor: '#f59e0b',
    collarColor: '#0f172a',
    trouserColor: '#0f172a',
    hatColor: '#ffffff',
    themeName: 'ICC Official (Burgundy)',
  },
};

export const TEAM_PRESETS: Record<string, JerseyTheme> = {
  IND: {
    primaryColor: '#0c2340', // Deep Royal Blue
    secondaryColor: '#ff9933', // Saffron accent
    accentColor: '#1d70b8',
    collarColor: '#ff9933',
    stripeColor: '#ffffff',
    teamCode: 'IND',
    teamName: 'India',
  },
  AUS: {
    primaryColor: '#ffcd00', // Canary Gold
    secondaryColor: '#00573d', // Aussie Green
    accentColor: '#003820',
    collarColor: '#00573d',
    stripeColor: '#00573d',
    teamCode: 'AUS',
    teamName: 'Australia',
  },
  ENG: {
    primaryColor: '#14203b', // Navy Blue
    secondaryColor: '#cc143b', // Crimson Red
    accentColor: '#ffffff',
    collarColor: '#cc143b',
    stripeColor: '#cc143b',
    teamCode: 'ENG',
    teamName: 'England',
  },
  PAK: {
    primaryColor: '#01411c', // Star Green
    secondaryColor: '#b89d42', // Gold
    accentColor: '#ffffff',
    collarColor: '#ffffff',
    stripeColor: '#ffffff',
    teamCode: 'PAK',
    teamName: 'Pakistan',
  },
  SIXERS: {
    primaryColor: '#df007a', // Magenta / Pink
    secondaryColor: '#121212',
    accentColor: '#00f0ff',
    collarColor: '#121212',
    stripeColor: '#ffffff',
    teamCode: 'SIX',
    teamName: 'Sixers',
  },
};

/**
 * Creates dynamic jersey torso texture with sponsor, chest badge, back name & squad number
 */
export function createJerseyTexture(
  theme: JerseyTheme,
  playerName: string,
  playerNumber: string | number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // 1. Base Jersey Gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, theme.primaryColor);
  grad.addColorStop(1, theme.accentColor || theme.primaryColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle diagonal athletic pattern
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let i = -2; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 180, 0);
    ctx.lineTo(i * 180 + 70, 0);
    ctx.lineTo(i * 180 - 90, 520);
    ctx.lineTo(i * 180 - 160, 520);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Athletic Side Rib Panels & Stripe Accents
  ctx.fillStyle = theme.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(150, 0);
  ctx.lineTo(75, 1024);
  ctx.lineTo(0, 1024);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(1024, 0);
  ctx.lineTo(874, 0);
  ctx.lineTo(949, 1024);
  ctx.lineTo(1024, 1024);
  ctx.fill();

  ctx.fillStyle = theme.stripeColor || '#ffffff';
  ctx.fillRect(150, 0, 12, 1024);
  ctx.fillRect(862, 0, 12, 1024);

  // 3. Collar trim
  ctx.fillStyle = theme.collarColor;
  ctx.fillRect(360, 0, 304, 82);

  // 4. Club Initials Shield Badge (upper chest)
  const crestCode = (theme.clubInitials || theme.teamCode || 'XI').toUpperCase().slice(0, 4);
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(330, 185, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = theme.secondaryColor;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(crestCode, 330, 195);

  // Chest Team Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(theme.teamName.toUpperCase().slice(0, 14), 512, 278);

  // Sponsor Banner Box
  const sponsorLabel = (theme.sponsorText || 'SIKE GROUP').toUpperCase().slice(0, 18);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  if (typeof (ctx as any).roundRect === 'function') {
    (ctx as any).roundRect(272, 336, 480, 96, 18);
    ctx.fill();
  } else {
    ctx.fillRect(272, 336, 480, 96);
  }
  ctx.strokeStyle = theme.secondaryColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(274, 338, 476, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.fillText(sponsorLabel, 512, 398);

  // 5. Back Name & Squad Number (Back Half: Y = 560 to 980)
  ctx.fillStyle = theme.secondaryColor;
  ctx.font = '900 58px system-ui, Arial, sans-serif';
  ctx.fillText(playerName.toUpperCase().slice(0, 14), 512, 650);

  // Giant Squad Number with Stroke Outline
  ctx.font = '900 236px Impact, system-ui, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(String(playerNumber), 512, 880);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(playerNumber), 512, 880);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural English Willow Cricket Bat Grain Texture with Brand Selection
 */
export function createBatWillowTexture(brand: 'KOOKABURRA' | 'MRF' | 'GRAY_NICOLLS' | 'SG' = 'KOOKABURRA'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Wood base tone (aged English Willow with subtle amber grade)
  const woodGrad = ctx.createLinearGradient(0, 0, 512, 0);
  woodGrad.addColorStop(0, '#e5c494');
  woodGrad.addColorStop(0.3, '#f2d6ad');
  woodGrad.addColorStop(0.7, '#ebd0a2');
  woodGrad.addColorStop(1, '#dbb57d');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, 512, 1024);

  // Natural wood straight grains
  ctx.strokeStyle = 'rgba(168, 124, 72, 0.45)';
  ctx.lineWidth = 2.5;
  for (let x = 20; x < 512; x += 32) {
    ctx.beginPath();
    const drift = Math.sin(x * 0.05) * 8;
    ctx.moveTo(x + drift, 0);
    ctx.bezierCurveTo(x + drift + 6, 350, x + drift - 6, 700, x + drift, 1024);
    ctx.stroke();
  }

  // Red ball impact cherry mark at the sweet spot
  const cherryGrad = ctx.createRadialGradient(256, 680, 5, 256, 680, 50);
  cherryGrad.addColorStop(0, 'rgba(185, 28, 28, 0.45)');
  cherryGrad.addColorStop(0.6, 'rgba(153, 27, 27, 0.2)');
  cherryGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
  ctx.fillStyle = cherryGrad;
  ctx.beginPath();
  ctx.arc(256, 680, 50, 0, Math.PI * 2);
  ctx.fill();

  // Spine Brand Sticker
  if (brand === 'MRF') {
    ctx.fillStyle = '#dc2626'; // MRF Red
    ctx.fillRect(136, 120, 240, 520);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px "Impact", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MRF', 256, 320);
    ctx.font = '700 28px sans-serif';
    ctx.fillText('GENIUS', 256, 380);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 20px sans-serif';
    ctx.fillText('GRAND EDITION', 256, 420);
  } else if (brand === 'GRAY_NICOLLS') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(136, 120, 240, 520);
    // Red & white center chevron
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(256, 140);
    ctx.lineTo(350, 240);
    ctx.lineTo(310, 240);
    ctx.lineTo(256, 190);
    ctx.lineTo(202, 240);
    ctx.lineTo(162, 240);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAY-NICOLLS', 256, 360);
    ctx.font = '700 22px sans-serif';
    ctx.fillText('OBLIVION', 256, 410);
  } else if (brand === 'SG') {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(136, 120, 240, 520);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 80px "Impact", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SG', 256, 330);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 24px sans-serif';
    ctx.fillText('SUNNY TONNY', 256, 390);
  } else {
    // Kookaburra
    ctx.fillStyle = '#059669';
    ctx.fillRect(136, 120, 240, 520);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px "Segoe UI Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KOOKABURRA', 256, 320);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 28px sans-serif';
    ctx.fillText('KAHUNA', 256, 375);
    // Feather icon
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 230, 30, 0, Math.PI);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates Official Cricket Umpire Shirt Texture
 * Features: High-visibility contrast chest panels, official ICC Match Official shield badge,
 * front zipper/button placket, pen pocket, and contrast athletic side flanks.
 */
export function createUmpireShirtTexture(theme: UmpireTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // 1. Base Shirt Tone
  ctx.fillStyle = theme.primaryColor;
  ctx.fillRect(0, 0, 1024, 1024);

  // 2. High-Contrast Shoulder Yoke & Side Flanks (Deep Jet Black)
  ctx.fillStyle = theme.secondaryColor;
  // Left shoulder / flank
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(240, 0);
  ctx.lineTo(140, 500);
  ctx.lineTo(80, 1024);
  ctx.lineTo(0, 1024);
  ctx.fill();

  // Right shoulder / flank
  ctx.beginPath();
  ctx.moveTo(1024, 0);
  ctx.lineTo(784, 0);
  ctx.lineTo(884, 500);
  ctx.lineTo(944, 1024);
  ctx.lineTo(1024, 1024);
  ctx.fill();

  // 3. Central Placket & Collar Trim
  ctx.fillStyle = theme.collarColor;
  ctx.fillRect(480, 0, 64, 460); // Front button placket
  // Buttons
  ctx.fillStyle = '#f8fafc';
  for (let y = 100; y <= 420; y += 90) {
    ctx.beginPath();
    ctx.arc(512, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 4. Official ICC Match Official Left-Chest Shield Badge (X: 300 to 420, Y: 220 to 360)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(330, 220);
  ctx.lineTo(430, 220);
  ctx.lineTo(430, 310);
  ctx.lineTo(380, 355);
  ctx.lineTo(330, 310);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = theme.accentColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  // ICC Badge Text & Globe Graphic
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ICC', 380, 260);
  ctx.font = '700 13px sans-serif';
  ctx.fillText('MATCH', 380, 285);
  ctx.fillText('OFFICIAL', 380, 305);
  ctx.fillStyle = theme.accentColor;
  ctx.beginPath();
  ctx.arc(380, 330, 8, 0, Math.PI * 2);
  ctx.fill();

  // 5. Right-Chest Pocket & Pen Slot (X: 600 to 710, Y: 230 to 350)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 4;
  ctx.strokeRect(610, 230, 95, 110);
  // Pocket Flap
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.fillRect(610, 230, 95, 25);
  // Clip of Umpire Pen
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(680, 215, 8, 40);

  // 6. Back Text: "ICC MATCH OFFICIAL"
  ctx.fillStyle = theme.secondaryColor;
  ctx.font = '900 48px "Segoe UI", Montserrat, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ICC', 512, 680);
  ctx.font = '800 36px "Segoe UI", sans-serif';
  ctx.fillText('MATCH OFFICIAL', 512, 740);

  // High-visibility reflector bar on back
  ctx.fillStyle = theme.accentColor;
  ctx.fillRect(200, 780, 624, 20);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
