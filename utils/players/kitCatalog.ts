import { Format, FormatKitPair, JerseyCollarStyle, Team, TeamData, TeamKit } from '../../types';

export type JerseyPatternCategory =
  | 'Classic'
  | 'Stripes'
  | 'Chevrons'
  | 'Geometric'
  | 'Modern';

export interface JerseyPatternDef {
  id: string;
  name: string;
  category: JerseyPatternCategory;
}

export interface JerseyBrandDef {
  id: string;
  name: string;
  shortMark: string;
  tagline: string;
}

export const JERSEY_PATTERNS: JerseyPatternDef[] = [
  { id: 'solid_classic', name: 'Solid Classic', category: 'Classic' },
  { id: 'pinstripes', name: 'Pinstripes', category: 'Stripes' },
  { id: 'broad_vertical', name: 'Broad Vertical Stripes', category: 'Stripes' },
  { id: 'horizontal_hoops', name: 'Horizontal Hoops', category: 'Stripes' },
  { id: 'diagonal_sash', name: 'Diagonal Sash', category: 'Stripes' },
  { id: 'reverse_sash', name: 'Reverse Sash', category: 'Stripes' },
  { id: 'twin_sash', name: 'Twin Sash', category: 'Stripes' },
  { id: 'bold_chevron', name: 'Bold Chevron', category: 'Chevrons' },
  { id: 'double_chevron', name: 'Double Chevron', category: 'Chevrons' },
  { id: 'inverted_v', name: 'Inverted V', category: 'Chevrons' },
  { id: 'shoulder_yoke', name: 'Shoulder Yoke', category: 'Classic' },
  { id: 'raglan_sleeves', name: 'Raglan Sleeves', category: 'Classic' },
  { id: 'half_and_half', name: 'Half-and-Half', category: 'Classic' },
  { id: 'quartered', name: 'Quartered', category: 'Classic' },
  { id: 'diamond_lattice', name: 'Diamond Lattice', category: 'Geometric' },
  { id: 'honeycomb_hex', name: 'Honeycomb Hex', category: 'Geometric' },
  { id: 'lightning_bolt', name: 'Lightning Bolt', category: 'Modern' },
  { id: 'sunburst_rays', name: 'Sunburst Rays', category: 'Modern' },
  { id: 'mountain_peaks', name: 'Mountain Peaks', category: 'Geometric' },
  { id: 'tidal_waves', name: 'Tidal Waves', category: 'Modern' },
  { id: 'cyber_circuit', name: 'Cyber Circuit', category: 'Modern' },
  { id: 'vertical_gradient', name: 'Vertical Gradient', category: 'Modern' },
  { id: 'hem_gradient', name: 'Hem Gradient', category: 'Modern' },
  { id: 'side_panels', name: 'Side Panels', category: 'Classic' },
  { id: 'piping_trim', name: 'Piping Trim', category: 'Classic' },
  { id: 'royal_band', name: 'Royal Band', category: 'Classic' },
  { id: 'crosshatch', name: 'Crosshatch', category: 'Geometric' },
  { id: 'tiger_stripes', name: 'Tiger Stripes', category: 'Modern' },
  { id: 'winged_shoulders', name: 'Winged Shoulders', category: 'Chevrons' },
  { id: 'arrowhead', name: 'Arrowhead', category: 'Chevrons' },
  { id: 'starburst_dots', name: 'Starburst Micro-Dots', category: 'Geometric' },
  { id: 'mosaic_shards', name: 'Mosaic Shards', category: 'Geometric' },
  { id: 'zigzag_pulse', name: 'Zigzag Pulse', category: 'Chevrons' },
  { id: 'retro_90s_band', name: 'Retro 90s Collar Band', category: 'Classic' },
  { id: 'diagonal_pinstripes', name: 'Diagonal Pinstripes', category: 'Stripes' },
  { id: 'tricolor_chest', name: 'Tri-Color Chest', category: 'Stripes' },
  { id: 'ribbon_stripe', name: 'Ribbon Stripe', category: 'Stripes' },
  { id: 'flame_hem', name: 'Flame Hem', category: 'Modern' },
  { id: 'crystal_facets', name: 'Crystal Facets', category: 'Geometric' },
  { id: 'shatter_glass', name: 'Shatter Glass', category: 'Geometric' },
  { id: 'horizon_lines', name: 'Horizon Lines', category: 'Stripes' },
  { id: 'plaid_tartan', name: 'Plaid Tartan', category: 'Geometric' },
  { id: 'floodlight_beams', name: 'Floodlight Beams', category: 'Modern' },
  { id: 'royal_argyle', name: 'Royal Argyle', category: 'Geometric' },
  { id: 'velocity_streaks', name: 'Velocity Streaks', category: 'Modern' },
  { id: 'crest_watermark', name: 'Crest Watermark', category: 'Classic' },
  { id: 'split_chevron', name: 'Split Chevron', category: 'Chevrons' },
  { id: 'gold_crown_trim', name: 'Gold Crown Trim', category: 'Classic' },
  { id: 'checkered_flag', name: 'Checkered Flag', category: 'Geometric' },
  { id: 'emerald_mesh', name: 'Emerald Mesh', category: 'Modern' },
  { id: 'sunset_chevron', name: 'Sunset Split Band', category: 'Stripes' },
  { id: 'heritage_hoop', name: 'Heritage Chest Hoop', category: 'Classic' },
];

export const JERSEY_BRANDS: JerseyBrandDef[] = [
  { id: 'sike_sports', name: 'SIKE SPORTS GROUP', shortMark: 'SSG', tagline: 'Presenting Sponsor · SIKE GROUP' },
  { id: 'signify_study', name: 'SigNify Study', shortMark: 'SGS', tagline: 'Official Education Partner' },
  { id: 'sike_gold', name: "Sike's Gold Trading", shortMark: 'SGT', tagline: 'Financial Partner' },
  { id: 'sike_games', name: "Sike's Games", shortMark: 'SKG', tagline: 'Gaming Partner' },
  { id: 'sike_teacher', name: 'Sike Teacher', shortMark: 'PTC', tagline: 'Private Tuition Center' },
  { id: 'sikandar_studios', name: 'Sikandar Ali Studios', shortMark: 'SAS', tagline: 'Creative Partner' },
  { id: 'signify_ai', name: 'SigNify AI', shortMark: 'SIG', tagline: 'Neural Sports Tech' },
  { id: 'sike', name: 'Sike', shortMark: 'SKE', tagline: 'Pro Cricket Gear' },
  { id: 'malik', name: 'Malik', shortMark: 'MLK', tagline: 'Heritage Willow' },
  { id: 'flower', name: 'Flower', shortMark: 'FLW', tagline: 'Botanical Athletics' },
  { id: 'kestrel', name: 'Kestrel', shortMark: 'KST', tagline: 'Aero Performance' },
  { id: 'vortex', name: 'Vortex', shortMark: 'VTX', tagline: 'Spin & Velocity' },
];

export const JERSEY_COLLAR_STYLES: Array<{ id: JerseyCollarStyle; label: string }> = [
  { id: 'vneck', label: 'V-Neck' },
  { id: 'polo', label: 'Polo Collar' },
  { id: 'crew', label: 'Crew Neck' },
  { id: 'mandarin', label: 'Mandarin' },
];

export const JERSEY_COLOR_SWATCHES: string[] = [
  '#0d9488',
  '#f59e0b',
  '#dc2626',
  '#f8fafc',
  '#15803d',
  '#a3e635',
  '#d97706',
  '#1e293b',
  '#2563eb',
  '#38bdf8',
  '#7c3aed',
  '#fbbf24',
  '#ea580c',
  '#18181b',
  '#334155',
  '#06b6d4',
  '#0f172a',
  '#ec4899',
  '#10b981',
  '#eab308',
];

export const STUDIO_FORMAT_SEQUENCE: Format[] = [
  Format.T20,
  Format.T10,
  Format.ODI,
  Format.SHIELD,
  Format.WLT20,
];

export const STUDIO_FORMAT_LABELS: Record<Format, string> = {
  [Format.T10]: 'The 6ixty (T10)',
  [Format.T20]: 'Premier T20',
  [Format.ODI]: 'One-Day Cup',
  [Format.SHIELD]: 'First-Class Shield',
  [Format.WLT20]: 'World League T20',
};

export function legacyPatternToPatternId(legacy?: string): string {
  switch ((legacy || '').toLowerCase()) {
    case 'stripes':
      return 'broad_vertical';
    case 'sash':
      return 'diagonal_sash';
    case 'split':
      return 'half_and_half';
    case 'chevrons':
      return 'bold_chevron';
    case 'solid':
      return 'solid_classic';
    case 'hoops':
      return 'horizontal_hoops';
    case 'gradient':
      return 'vertical_gradient';
    case 'camo':
      return 'honeycomb_hex';
    case 'panels':
      return 'side_panels';
    default:
      if (JERSEY_PATTERNS.some((p) => p.id === legacy)) return legacy as string;
      return 'broad_vertical';
  }
}

export function deriveClubInitials(name?: string, shortName?: string): string {
  if (shortName && shortName.trim().length > 0) {
    return shortName.trim().toUpperCase().slice(0, 4);
  }
  const clean = (name || 'XI').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 3) return (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
  if (words.length === 2) return (words[0][0] + words[1].slice(0, 2)).toUpperCase();
  return clean.slice(0, 3).toUpperCase();
}

export function getBrandById(brandId?: string): JerseyBrandDef {
  return JERSEY_BRANDS.find((b) => b.id === brandId) ?? JERSEY_BRANDS[0];
}

export function getPatternById(patternId?: string): JerseyPatternDef {
  return (
    JERSEY_PATTERNS.find((p) => p.id === patternId) ??
    JERSEY_PATTERNS.find((p) => p.id === legacyPatternToPatternId(patternId)) ??
    JERSEY_PATTERNS[0]
  );
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#0d9488').replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) || 0,
      g: parseInt(clean[1] + clean[1], 16) || 0,
      b: parseInt(clean[2] + clean[2], 16) || 0,
    };
  }
  if (clean.length !== 6) return { r: 13, g: 148, b: 136 };
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

export function getColorLuminance(hex: string): number {
  const { r, g, b } = parseHexRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function getColorDistance(hexA: string, hexB: string): number {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db,
  );
}

export function getSponsorInkColor(kit: TeamKit): string {
  if (kit.sponsorColor === 'light') return '#ffffff';
  if (kit.sponsorColor === 'dark') return '#0f172a';
  if (kit.sponsorColor === 'gold') return '#fde047';
  if (kit.sponsorColor && kit.sponsorColor.startsWith('#')) {
    return kit.sponsorColor;
  }
  return getColorLuminance(kit.primaryColor) > 0.56 ? '#0f172a' : '#ffffff';
}

export function normalizeToRichKit(
  rawKit?: Partial<TeamKit> | null,
  team?: { id?: string; name?: string; shortName?: string; primaryColor?: string; secondaryColor?: string } | null,
): TeamKit {
  const prim = rawKit?.primaryColor || team?.primaryColor || '#0d9488';
  const sec = rawKit?.secondaryColor || team?.secondaryColor || '#064e3b';
  const acc = rawKit?.accentColor || '#f59e0b';
  const initials =
    rawKit?.clubInitials ||
    deriveClubInitials(team?.name, team?.shortName);
  const patternId = rawKit?.patternId
    ? getPatternById(rawKit.patternId).id
    : legacyPatternToPatternId(rawKit?.pattern);
  const collarStyle: JerseyCollarStyle =
    rawKit?.collarStyle === 'vneck' ||
    rawKit?.collarStyle === 'polo' ||
    rawKit?.collarStyle === 'crew' ||
    rawKit?.collarStyle === 'mandarin'
      ? rawKit.collarStyle
      : rawKit?.neckType === 'collar'
        ? 'polo'
        : rawKit?.neckType === 'crew'
          ? 'crew'
          : 'vneck';
  const defaultBanner = `${(team?.name || initials).toUpperCase()} · PRO CRICKET`;

  return {
    primaryColor: prim,
    secondaryColor: sec,
    accentColor: acc,
    trousersColor: rawKit?.trousersColor || sec,
    padsColor: rawKit?.padsColor || prim,
    helmetColor: rawKit?.helmetColor || prim,
    capColor: rawKit?.capColor || sec,
    pattern: rawKit?.pattern || 'stripes',
    patternId,
    brandId: rawKit?.brandId || 'sike',
    collarStyle,
    sponsorColor: rawKit?.sponsorColor || 'auto',
    jerseyNumberColor: rawKit?.jerseyNumberColor || acc,
    collarColor: rawKit?.collarColor || sec,
    sleeveColor: rawKit?.sleeveColor || sec,
    patternColor: rawKit?.patternColor || sec,
    logoStyle: rawKit?.logoStyle || 'lion',
    logoUrl: rawKit?.logoUrl,
    logoColor: rawKit?.logoColor,
    sponsorText: rawKit?.sponsorText || '',
    sponsorLogoUrl: rawKit?.sponsorLogoUrl,
    neckType: rawKit?.neckType || (collarStyle === 'polo' ? 'collar' : collarStyle === 'crew' ? 'crew' : 'v-neck'),
    clubInitials: initials,
    bannerText: rawKit?.bannerText || defaultBanner,
    bannerBgColor: rawKit?.bannerBgColor || sec,
    bannerTextColor: rawKit?.bannerTextColor || acc,
  };
}

export function invertKitForAway(homeKit: TeamKit): TeamKit {
  const isLightHome = getColorLuminance(homeKit.primaryColor) > 0.55;
  const nextPrim = isLightHome ? '#0f172a' : '#f8fafc';
  const nextSec = homeKit.primaryColor;
  return {
    ...homeKit,
    primaryColor: nextPrim,
    secondaryColor: nextSec,
    accentColor: homeKit.accentColor || '#f59e0b',
    trousersColor: isLightHome ? '#0f172a' : nextSec,
    helmetColor: nextPrim,
    capColor: nextPrim,
    padsColor: nextSec,
    collarColor: nextSec,
    sleeveColor: nextSec,
    patternColor: nextSec,
    sponsorColor: isLightHome ? 'light' : 'dark',
    bannerBgColor: nextPrim,
    bannerTextColor: homeKit.accentColor || (isLightHome ? '#f8fafc' : '#0f172a'),
  };
}

export function randomizeRichKit(base?: TeamKit, teamName?: string): TeamKit {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const primary = pick(JERSEY_COLOR_SWATCHES);
  const secondaryCandidates = JERSEY_COLOR_SWATCHES.filter(
    (c) => getColorDistance(c, primary) > 130,
  );
  const secondary = pick(
    secondaryCandidates.length > 0 ? secondaryCandidates : JERSEY_COLOR_SWATCHES,
  );
  const accentCandidates = JERSEY_COLOR_SWATCHES.filter(
    (c) =>
      getColorDistance(c, primary) > 140 &&
      getColorDistance(c, secondary) > 100,
  );
  const accent = pick(
    accentCandidates.length > 0 ? accentCandidates : ['#f59e0b', '#f8fafc'],
  );
  const pat = pick(JERSEY_PATTERNS);
  const brand = pick(JERSEY_BRANDS);
  const collar = pick(JERSEY_COLLAR_STYLES).id;

  return normalizeToRichKit(
    {
      ...base,
      primaryColor: primary,
      secondaryColor: secondary,
      accentColor: accent,
      trousersColor: secondary,
      padsColor: primary,
      helmetColor: primary,
      capColor: secondary,
      collarColor: secondary,
      sleeveColor: secondary,
      patternColor: secondary,
      jerseyNumberColor: accent,
      patternId: pat.id,
      brandId: brand.id,
      collarStyle: collar,
      sponsorColor: 'auto',
      bannerBgColor: secondary,
      bannerTextColor: accent,
    },
    { name: teamName },
  );
}

export function getTeamFormatKit(
  team: (Partial<Team> & Partial<TeamData>) | undefined | null,
  format: Format,
  slot: 'homeKit' | 'awayKit',
): TeamKit {
  if (!team) return normalizeToRichKit(null, null);

  const fmtPair = team.kitsByFormat?.[format];
  if (fmtPair?.[slot]) {
    return normalizeToRichKit(fmtPair[slot], team);
  }

  const baseHome = normalizeToRichKit(team.homeKit || team.kit, team);
  if (slot === 'homeKit') {
    if (format === Format.SHIELD) {
      return normalizeToRichKit(
        {
          ...baseHome,
          primaryColor: '#f8fafc',
          secondaryColor: baseHome.primaryColor,
          accentColor: baseHome.accentColor || '#0f172a',
          trousersColor: '#f8fafc',
          padsColor: '#f8fafc',
          helmetColor: baseHome.primaryColor,
          capColor: baseHome.primaryColor,
          patternId: 'piping_trim',
          collarStyle: 'polo',
          sponsorColor: 'dark',
        },
        team,
      );
    }
    if (format === Format.T10 && !team.kitsByFormat?.[Format.T10]) {
      return normalizeToRichKit(
        {
          ...baseHome,
          patternId: baseHome.patternId === 'solid_classic' ? 'velocity_streaks' : baseHome.patternId,
        },
        team,
      );
    }
    return baseHome;
  }

  // Away slot
  if (team.awayKit) {
    return normalizeToRichKit(team.awayKit, team);
  }
  const inverted = invertKitForAway(baseHome);
  if (format === Format.SHIELD) {
    return normalizeToRichKit(
      {
        ...inverted,
        primaryColor: '#fefce8',
        trousersColor: '#fefce8',
        padsColor: '#f8fafc',
        patternId: 'retro_90s_band',
        collarStyle: 'polo',
        sponsorColor: 'dark',
      },
      team,
    );
  }
  return normalizeToRichKit(inverted, team);
}

export interface ResolvedTeamMatchKits {
  homeKit: TeamKit;
  awayKit: TeamKit;
  homeLabel: 'HOME';
  awayLabel: 'AWAY' | 'HOME (ALT)' | 'CLASH ALT';
  clashDetected: boolean;
}

export function resolveMatchKitsForTeams(
  homeTeam: (Partial<Team> & Partial<TeamData>) | undefined | null,
  awayTeam: (Partial<Team> & Partial<TeamData>) | undefined | null,
  format: Format,
): ResolvedTeamMatchKits {
  const homeKit = getTeamFormatKit(homeTeam, format, 'homeKit');
  const awayDefault = getTeamFormatKit(awayTeam, format, 'awayKit');
  const awayHome = getTeamFormatKit(awayTeam, format, 'homeKit');

  if (format === Format.SHIELD) {
    return {
      homeKit,
      awayKit: awayDefault,
      homeLabel: 'HOME',
      awayLabel: 'AWAY',
      clashDetected: false,
    };
  }

  if (getColorDistance(homeKit.primaryColor, awayDefault.primaryColor) >= 120) {
    return {
      homeKit,
      awayKit: awayDefault,
      homeLabel: 'HOME',
      awayLabel: 'AWAY',
      clashDetected: false,
    };
  }

  if (getColorDistance(homeKit.primaryColor, awayHome.primaryColor) >= 130) {
    return {
      homeKit,
      awayKit: awayHome,
      homeLabel: 'HOME',
      awayLabel: 'HOME (ALT)',
      clashDetected: true,
    };
  }

  const homeLight = getColorLuminance(homeKit.primaryColor) > 0.52;
  return {
    homeKit,
    awayKit: normalizeToRichKit(
      {
        ...awayDefault,
        primaryColor: homeLight ? '#0f172a' : '#f8fafc',
        secondaryColor: awayHome.primaryColor,
        accentColor: awayHome.accentColor,
        trousersColor: homeLight ? '#0f172a' : awayHome.primaryColor,
        sponsorColor: homeLight ? 'light' : 'dark',
      },
      awayTeam,
    ),
    homeLabel: 'HOME',
    awayLabel: 'CLASH ALT',
    clashDetected: true,
  };
}
