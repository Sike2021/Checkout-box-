
import { Player, PlayerRole, TeamData, Ground, Match, PlayerStats, NewsArticle, Format, Sponsorship } from './types';
import { getAllExtraPlayers, initializePlayersWithWeaknesses } from './utils/players/playerRegistry';
import { LEAGUE_TEAM_KITS } from './utils/players/kitManager';

export const STARTING_PURSE_CR = 200;
export const MAX_SQUAD_SIZE = 24;
export const MIN_SQUAD_SIZE = 11;
export const MAX_FOREIGN_PLAYERS = 9;
export const DRAFT_MIN_SQUAD_SIZE = 18;
export const DRAFT_SQUAD_SIZE = 24;
export const DRAFT_FOREIGN_PLAYERS = 9;
export const DRAFT_NATIONAL_PLAYERS = 15; // Up to 9 foreign and 15 national players (18 min, 24 max)
export const MAX_EMERGING_IN_SQUAD = 3;
export const MAX_EMERGING_IN_XI = 1;
export const EMERGING_BASE_PRICE_CR = 0.1; // 10 Lakh PKR
export const MAX_TRANSFERS_PER_SEASON = 25;

// Pre-Season Retention Constraints
export const MAX_RETAINED_NATIONAL_PLAYERS = 5;
export const MAX_RETAINED_FOREIGN_PLAYERS = 0; // All foreign players go into Auction pools
export const MAX_RETAINED_TOTAL_PLAYERS = 5;

export interface SikeNetworkPartner {
    id: string;
    name: string;
    role: string;
    parentGroup: string;
    shortBanner: string;
    bgColor: string;
    textColor: string;
}

export const SIKE_SPONSOR_NETWORK = {
    parentGroup: 'SIKE GROUP',
    presentingSponsor: 'SIKE SPORTS GROUP',
    tagline: 'Where Passion Meets Performance',
    presentingLine: 'Presented by SigNify | Powered by Sike',
    partners: [
        {
            id: 'sike-sports-group',
            name: 'SIKE SPORTS GROUP',
            role: 'Presenting Sponsor',
            parentGroup: 'SIKE GROUP',
            shortBanner: 'SIKE SPORTS GROUP · WHERE PASSION MEETS PERFORMANCE',
            bgColor: '#0f172a',
            textColor: '#fbbf24',
        },
        {
            id: 'signify-study',
            name: 'SigNify Study',
            role: 'Official Education Partner',
            parentGroup: 'SIKE GROUP',
            shortBanner: 'SIGNIFY STUDY · OFFICIAL EDUCATION PARTNER',
            bgColor: '#083344',
            textColor: '#38bdf8',
        },
        {
            id: 'sikes-gold-trading',
            name: "Sike's Gold Trading",
            role: 'Financial Partner',
            parentGroup: 'SIKE GROUP',
            shortBanner: "SIKE'S GOLD TRADING · FINANCIAL PARTNER",
            bgColor: '#451a03',
            textColor: '#fde047',
        },
        {
            id: 'sikes-games',
            name: "Sike's Games",
            role: 'Gaming Partner',
            parentGroup: 'SIKE GROUP',
            shortBanner: "SIKE'S GAMES · GAMING PARTNER",
            bgColor: '#3b0764',
            textColor: '#e879f9',
        },
        {
            id: 'sike-teacher',
            name: 'Private Tuition Center – Sike Teacher',
            role: 'Education Partner',
            parentGroup: 'SIKE GROUP',
            shortBanner: 'PRIVATE TUITION CENTER · SIKE TEACHER',
            bgColor: '#064e3b',
            textColor: '#6ee7b7',
        },
        {
            id: 'sikandar-ali-studios',
            name: 'Sikandar Ali Studios',
            role: 'Creative Partner',
            parentGroup: 'SIKE GROUP',
            shortBanner: 'SIKANDAR ALI STUDIOS · CREATIVE PARTNER',
            bgColor: '#1e1b4b',
            textColor: '#f472b6',
        },
    ] as SikeNetworkPartner[],
};

export const BRANDS = [
    { name: "SIKE SPORTS GROUP", color: "text-amber-400", style: "font-extrabold tracking-tight font-display", role: "Presenting Sponsor · SIKE GROUP", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z" /></svg>' },
    { name: "SigNify Study", color: "text-cyan-400", style: "font-sans tracking-wider font-bold", role: "Official Education Partner · SIKE GROUP", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>' },
    { name: "Sike's Gold Trading", color: "text-yellow-400", style: "font-extrabold tracking-tight", role: "Financial Partner · SIKE GROUP", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 7v10l8 5 8-5V7l-8-5zm0 4l5 3v6l-5 3-5-3V9l5-3z" /></svg>' },
    { name: "Sike's Games", color: "text-fuchsia-400", style: "font-bold tracking-wide", role: "Gaming Partner · SIKE GROUP", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M6 7h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5 2l-2-2H9l-2 2a3 3 0 0 1-5-2v-3a4 4 0 0 1 4-4zm2 3v3m-1.5-1.5h3M16 10.5h.01M18 12.5h.01" /></svg>' },
    { name: "Sike Teacher", color: "text-emerald-400", style: "font-bold tracking-normal", role: "Private Tuition Center · Education Partner", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zm-7 9.18V16l7 3.82L19 16v-3.82l-7 3.82-7-3.82z" /></svg>' },
    { name: "Sikandar Ali Studios", color: "text-pink-400", style: "font-serif italic font-bold", role: "Creative Partner · SIKE GROUP", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 2 2 0 0 0 2-2v-.5a1.5 1.5 0 0 1 1.5-1.5H17a5 5 0 0 0 5-5 9.99 9.99 0 0 0-10-10z" /></svg>' },
    { name: "Sike's", color: "text-yellow-500", style: "font-extrabold tracking-tight font-display", role: "Apparel & Equipment · SIKE GROUP", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z" /></svg>' },
    { name: "Signify", color: "text-cyan-400", style: "font-sans tracking-widest uppercase", role: "Tech & Telemetry · SIKE GROUP", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>' },
    { name: "Malik", color: "text-red-600", style: "font-serif italic font-bold", role: "Heritage Cricket Willow", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M14.06 9.02l.92.92L3.92 21h16.16V23H3a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h1V9.02zM12 3a2 2 0 0 1 2 2v4h-4V5a2 2 0 0 1 2-2z"/></svg>' },
    { name: "G.S", color: "text-green-500", style: "font-mono font-bold", role: "Match Official Partner", logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>' }
];

export const TV_CHANNELS = [
    { id: 'tv-prime', name: 'PrimeCast Ultra', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="4" width="20" height="16" rx="2" /><circle cx="12" cy="12" r="4" fill="white" fill-opacity="0.3"/><path d="M10 9l5 3-5 3V9z" fill="white"/></svg>', color: 'text-purple-500', minPopularity: 40, tier: 'Premium' },
    { id: 'tv-roar', name: 'Roar Sports', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6h6l-5 4 2 6-6-4-6 4 2-6-5-4h6z"/></svg>', color: 'text-red-600', minPopularity: 55, tier: 'Premium' },
    { id: 'tv-now', name: 'CricketNow HD', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 6h16v12H4z"/><path d="M8 10h8v4H8z" fill="white"/></svg>', color: 'text-blue-500', minPopularity: 30, tier: 'Standard' },
    { id: 'tv-sig', name: 'Signify TV', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M2 12h20M2 12l10-9 10 9M2 12l10 9 10-9" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>', color: 'text-cyan-400', minPopularity: 50, tier: 'Premium' },
];

export const TOURNAMENT_LOGOS = [
    { id: 'cup-1', name: 'Classic Cup', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M5 2h14a1 1 0 0 1 1 1v4a3 3 0 0 1-3 3h-1v2h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-3v3h2a1 1 0 0 1 1 1v1H6v-1a1 1 0 0 1 1-1h2v-3H6a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h2v-2H7a3 3 0 0 1-3-3V3a1 1 0 0 1 1-1z"/></svg>' },
    { id: 'shield-1', name: 'Grand Shield', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>' },
];

export const SPONSOR_THRESHOLDS = {
    [Format.T10]: { "SIKE SPORTS GROUP": 20, "SigNify Study": 22, "Sike's Gold Trading": 28, "Sike's Games": 24, "Sike Teacher": 20, "Sikandar Ali Studios": 26, "Sike's": 35, "Signify": 30, "Malik": 25, "G.S": 20 },
    [Format.T20]: { "SIKE SPORTS GROUP": 25, "SigNify Study": 25, "Sike's Gold Trading": 32, "Sike's Games": 28, "Sike Teacher": 22, "Sikandar Ali Studios": 30, "Sike's": 40, "Signify": 35, "Malik": 30, "G.S": 25 },
    [Format.ODI]: { "SIKE SPORTS GROUP": 30, "SigNify Study": 30, "Sike's Gold Trading": 36, "Sike's Games": 32, "Sike Teacher": 26, "Sikandar Ali Studios": 34, "Sike's": 45, "Signify": 40, "Malik": 30, "G.S": 25 },
    [Format.SHIELD]: { "SIKE SPORTS GROUP": 25, "SigNify Study": 26, "Sike's Gold Trading": 32, "Sike's Games": 28, "Sike Teacher": 24, "Sikandar Ali Studios": 30, "Sike's": 40, "Signify": 35, "Malik": 30, "G.S": 25 },
    [Format.WLT20]: { "SIKE SPORTS GROUP": 35, "SigNify Study": 35, "Sike's Gold Trading": 42, "Sike's Games": 38, "Sike Teacher": 32, "Sikandar Ali Studios": 40, "Sike's": 50, "Signify": 45, "Malik": 40, "G.S": 35 },
};

export const INITIAL_SPONSORSHIPS: Record<Format, Sponsorship> = {
    [Format.T10]: { sponsorName: "SIKE SPORTS GROUP", tournamentName: "The 6ixty 26", logoColor: "text-amber-400", tournamentLogo: TOURNAMENT_LOGOS[0].svg, tvChannel: "CricketNow HD", tvLogo: "" },
    [Format.T20]: { sponsorName: "SIKE SPORTS GROUP", tournamentName: "Super Smash 26", logoColor: "text-amber-400", tournamentLogo: TOURNAMENT_LOGOS[0].svg, tvChannel: "CricketNow HD", tvLogo: "" },
    [Format.ODI]: { sponsorName: "SigNify Study", tournamentName: "Pro Cup 26", logoColor: "text-cyan-400", tournamentLogo: TOURNAMENT_LOGOS[0].svg, tvChannel: "Signify TV", tvLogo: "" },
    [Format.SHIELD]: { sponsorName: "Sike's Gold Trading", tournamentName: "Shield 26", logoColor: "text-yellow-400", tournamentLogo: TOURNAMENT_LOGOS[1].svg, tvChannel: "PrimeCast Ultra", tvLogo: "" },
    [Format.WLT20]: { sponsorName: "Sikandar Ali Studios", tournamentName: "World League 26", logoColor: "text-pink-400", tournamentLogo: TOURNAMENT_LOGOS[0].svg, tvChannel: "Signify TV", tvLogo: "" },
};

export const TEAMS: TeamData[] = [
  { id: 'team1', name: 'Kings', homeGround: 'KCG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 5 L95 25 L95 75 L50 95 L5 75 L5 25 Z" fill="#FBBF24" stroke="#B45309" stroke-width="4"/><path d="M50 30 l-15 40 l30 0 l-15 -40" fill="#FFFFFF"/><circle cx="50" cy="22" r="6" fill="#FFFFFF"/></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team1'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team1'].secondaryColor, kit: LEAGUE_TEAM_KITS['team1'] },
  { id: 'team2', name: 'Stars', homeGround: 'SG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#10B981" stroke="#065F46" stroke-width="4"/><path d="M50 20 L58 40 L80 40 L62 55 L68 75 L50 62 L32 75 L38 55 L20 40 L42 40 Z" fill="#FFFFFF"/></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team2'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team2'].secondaryColor, kit: LEAGUE_TEAM_KITS['team2'] },
  { id: 'team3', name: 'Sixers', homeGround: 'TG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" rx="20" fill="#EC4899" stroke="#831843" stroke-width="4"/><text x="50" y="65" font-family="Arial" font-size="50" font-weight="bold" fill="#FFFFFF" text-anchor="middle">6</text></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team3'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team3'].secondaryColor, kit: LEAGUE_TEAM_KITS['team3'] },
  { id: 'team4', name: 'Gladiators', homeGround: 'LWG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M20 20 H80 L80 60 Q50 95 20 60 Z" fill="#8B5CF6" stroke="#4C1D95" stroke-width="4"/></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team4'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team4'].secondaryColor, kit: LEAGUE_TEAM_KITS['team4'] },
  { id: 'team5', name: 'Eagles', homeGround: 'MCG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#3B82F6" stroke="#1E3A8A" stroke-width="4"/></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team5'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team5'].secondaryColor, kit: LEAGUE_TEAM_KITS['team5'] },
  { id: 'team6', name: 'Hawks', homeGround: 'HGG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 5 L95 25 L95 75 L50 95 L5 75 L5 25 Z" fill="#F97316" stroke="#7C2D12" stroke-width="4"/></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team6'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team6'].secondaryColor, kit: LEAGUE_TEAM_KITS['team6'] },
  { id: 'team7', name: 'Knights', homeGround: 'HCG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 8 L85 24 V58 C85 78 50 94 50 94 C50 94 15 78 15 58 V24 Z" fill="#334155" stroke="#38BDF8" stroke-width="4"/><path d="M50 22 C42 22 36 28 36 36 V48 H64 V36 C64 28 58 22 50 22 Z" fill="#94A3B8"/><rect x="42" y="32" width="16" height="4" fill="#0284C7"/><path d="M46 54 H54 V74 H46 Z" fill="#38BDF8"/></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team7'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team7'].secondaryColor, kit: LEAGUE_TEAM_KITS['team7'] },
  { id: 'team8', name: 'Lions', homeGround: 'MCG', logo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#D97706" stroke="#991B1B" stroke-width="4"/><path d="M50 22 C38 22 28 32 28 46 C28 62 38 72 50 78 C62 78 72 62 72 46 C72 32 62 22 50 22 Z" fill="#FBBF24"/><circle cx="42" cy="42" r="4" fill="#991B1B"/><circle cx="58" cy="42" r="4" fill="#991B1B"/><polygon points="50,52 45,60 55,60" fill="#991B1B"/><path d="M50 60 L50 67" stroke="#991B1B" stroke-width="3"/></svg>', isYouthTeam: false, primaryColor: LEAGUE_TEAM_KITS['team8'].primaryColor, secondaryColor: LEAGUE_TEAM_KITS['team8'].secondaryColor, kit: LEAGUE_TEAM_KITS['team8'] },
];

export const GROUNDS: Ground[] = [
  { name: "Hose Cricket Ground", code: "HCG", pitch: "50m Action Track", dimensions: "50m / 50m", weather: "Sunny", boundarySize: "Small", outfieldSpeed: "Lightning", capacity: 20000 },
  { name: "Keenjhur Cricket Ground", code: "KCG", pitch: "Balanced Sporting Pitch", dimensions: "70m / 68m", weather: "Sunny", boundarySize: "Medium", outfieldSpeed: "Fast", capacity: 25000 },
  { name: "School Ground", code: "SG", pitch: "Dusty Spinner’s Haven", dimensions: "62m / 60m", weather: "Dry", boundarySize: "Small", outfieldSpeed: "Slow", capacity: 5000 },
  { name: "Transformer Ground", code: "TG", pitch: "Green Top", dimensions: "75m / 72m", weather: "Overcast", boundarySize: "Large", outfieldSpeed: "Medium", capacity: 12000 },
  { name: "Lake Way Ground", code: "LWG", pitch: "Batting Paradise", dimensions: "65m / 65m", weather: "Sunny", boundarySize: "Small", outfieldSpeed: "Lightning", capacity: 18000 },
  { name: "Home Gate Ground", code: "HGG", pitch: "Dead Slow Track", dimensions: "68m / 68m", weather: "Humid", boundarySize: "Medium", outfieldSpeed: "Slow", capacity: 8000 },
  { name: "Mosque Cricket Ground", code: "MCG", pitch: "Cracked Worn Surface", dimensions: "72m / 70m", weather: "Dry", boundarySize: "Large", outfieldSpeed: "Medium", capacity: 15000 },
];

export const PITCH_TYPES = [ "50m Action Track", "Balanced Sporting Pitch", "Dusty Spinner’s Haven", "Green Top", "Batting Paradise", "Dead Slow Track", "Cracked Worn Surface" ];

export const generateSingleFormatInitialStats = (): PlayerStats => {
    const phaseStats = {
        batting: {
            pp: { runs: 0, balls: 0, dismissals: 0 },
            mo: { runs: 0, balls: 0, dismissals: 0 },
            do: { runs: 0, balls: 0, dismissals: 0 }
        },
        bowling: {
            pp: { wickets: 0, runsConceded: 0, ballsBowled: 0 },
            mo: { wickets: 0, runsConceded: 0, ballsBowled: 0 },
            do: { wickets: 0, runsConceded: 0, ballsBowled: 0 }
        }
    };

    const positionStats: Record<number, { innings: number; runs: number; balls: number; dismissals: number; thirties: number; fifties: number; hundreds: number }> = {};
    for (let pos = 1; pos <= 11; pos++) {
        positionStats[pos] = { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 };
    }

    return {
        matches: 0, 
        inningsBatting: 0,
        inningsBowling: 0,
        runs: 0, highestScore: 0, average: 0, strikeRate: 0, ballsFaced: 0, dismissals: 0,
        hundreds: 0, fifties: 0, thirties: 0, fours: 0, sixes: 0, fastestFifty: 0, fastestHundred: 0,
        wickets: 0, economy: 0, bestBowling: '-', bestBowlingWickets: 0, bestBowlingRuns: 0,
        bowlingAverage: 0, ballsBowled: 0, runsConceded: 0, threeWicketHauls: 0, fiveWicketHauls: 0,
        catches: 0, runOuts: 0, manOfTheMatchAwards: 0,
        phaseStats,
        positionStats
    };
};

export const generateInitialStats = (): { [key in Format]: PlayerStats } => {
    const stats: any = {};
    Object.values(Format).forEach(f => stats[f] = generateSingleFormatInitialStats());
    return stats;
};

// --- RAW PLAYER DATA HAS BEEN MOVED TO utils/playerRegistry.ts ---

export const PLAYERS: Player[] = initializePlayersWithWeaknesses([
    ...getAllExtraPlayers()
]);

export const PRE_BUILT_SQUADS: Record<string, string[]> = {
  // Kings: 8 foreign + 10 national = 18 players
  'team1': [
    'int-au-1', 'int-au-2', 'int-au-3', 'int-au-7', 'int-au-4', 'int-au-5', 'int-nz-1', 'int-nz-2',
    'sb-1', 'sb-2', 'ar-12', 'ar-11', 'ar-1', 'wk-1', 'wk-2', 'bl-1', 'bl-2', 'bt-1'
  ],
  // Stars: 8 foreign + 10 national = 18 players
  'team2': [
    'int-nz-3', 'int-nz-4', 'int-nz-5', 'int-au-6', 'int-au-8', 'int-au-9', 'int-au-10', 'int-wi-1',
    'sb-3', 'sb-4', 'ar-7', 'ar-9', 'ar-2', 'wk-3', 'wk-9', 'bl-3', 'bl-4', 'bt-2'
  ],
  // Sixers: 8 foreign + 10 national = 18 players
  'team3': [
    'int-wi-2', 'int-wi-3', 'int-sl-1', 'int-sl-2', 'int-wi-4', 'int-wi-5', 'int-wi-6', 'int-wi-7',
    'sb-5', 'sb-6', 'ar-3', 'ar-13', 'wk-4', 'wk-6', 'bl-5', 'bl-6', 'bt-3', 'bt-8'
  ],
  // Gladiators: 8 foreign + 10 national = 18 players
  'team4': [
    'int-sa-1', 'int-sa-2', 'int-en-1', 'int-en-2', 'int-sa-3', 'int-sa-4', 'int-sa-5', 'int-sa-6',
    'sb-7', 'sb-8', 'ar-4', 'ar-14', 'wk-5', 'wk-10', 'bl-7', 'bl-8', 'bt-4', 'bt-9'
  ],
  // Eagles: 8 foreign + 10 national = 18 players
  'team5': [
    'int-sl-3', 'int-sl-4', 'int-sl-5', 'int-sl-6', 'int-sl-7', 'int-sl-8', 'int-sl-9', 'int-sl-10',
    'sb-9', 'sb-10', 'ar-5', 'ar-15', 'wk-7', 'wk-12', 'bl-9', 'bl-10', 'bt-5', 'bt-6'
  ],
  // Hawks: 8 foreign + 10 national = 18 players
  'team6': [
    'int-sa-7', 'int-sa-8', 'int-sa-9', 'int-sa-10', 'int-sa-11', 'int-sa-12', 'int-sa-13', 'int-sa-14',
    'sb-11', 'sb-12', 'ar-6', 'ar-8', 'wk-8', 'wk-11', 'bl-11', 'bl-12', 'bt-7', 'bt-10'
  ],
  // Knights: 8 foreign + 10 national = 18 players
  'team7': [
    'int-wi-8', 'int-wi-9', 'int-wi-10', 'int-wi-11', 'int-wi-12', 'int-wi-13', 'int-wi-14', 'int-wi-15',
    'sb-13', 'ar-10', 'wk-13', 'wk-14', 'bl-13', 'bl-14', 'bl-15', 'bl-16', 'bt-11', 'bt-12'
  ],
  // Lions: 8 foreign + 10 national = 18 players
  'team8': [
    'int-sl-11', 'int-sl-12', 'int-sl-13', 'int-sl-14', 'int-sl-15', 'int-sl-16', 'int-sl-17', 'int-en-3',
    'bt-16', 'bt-17', 'wk-15', 'bl-17', 'bl-18', 'bl-19', 'bl-20', 'bt-13', 'bt-14', 'bt-15'
  ],
};


export const INITIAL_NEWS: NewsArticle[] = [
    { id: 'n1', headline: "Season Draft Concluded!", date: "28 Jun 2026", excerpt: "All 6 franchises complete their 22-player rosters.", content: "Teams drafted a balanced squad of 22 players with exactly 10 international stars and 12 domestic talents. Pre-season transfer window is now open for up to 3 additional signings.", type: 'league' },
    { id: 'n2', headline: "Pre-Season Transfer Window Open", date: "29 Jun 2026", excerpt: "Teams may sign up to 3 players before the season opener.", content: "Franchises can expand their rosters up to the 25-player maximum (max 3 transfers per season). The transfer and trade window locks as soon as Match 1 gets underway.", type: 'transfer' },
    { id: 'n3', headline: "Global Stars Touch Down", date: "30 Jun 2026", excerpt: "International talent ready for The 6ixty opener.", content: "With 10 international players in every roster, the competition across all 4 formats will be fiercer than ever.", type: 'league' },
];

export const NEWS_ARTICLES = INITIAL_NEWS;
