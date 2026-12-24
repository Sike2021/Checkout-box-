import { TeamKit, Player, PlayerRole, JerseyPattern } from '../../types';
import { getRealisticFaceForPlayer } from './faceManager';

export const CRICKET_LOGO_PRESETS = [
    { id: 'lion', name: 'Royal Lion', iconName: 'Crown' },
    { id: 'eagle', name: 'Thunder Eagle', iconName: 'Bird' },
    { id: 'crown', name: 'Imperial Crown', iconName: 'Crown' },
    { id: 'star', name: 'Blazing Star', iconName: 'Star' },
    { id: 'flame', name: 'Fire Flame', iconName: 'Flame' },
    { id: 'lightning', name: 'Lightning Bolt', iconName: 'Zap' },
    { id: 'cricket-crest', name: 'Crossed Bats Crest', iconName: 'Shield' },
    { id: 'shield', name: 'Gladiator Shield', iconName: 'Shield' },
    { id: 'dragon', name: 'Dragon Crest', iconName: 'Flame' },
    { id: 'falcon', name: 'Falcon Wings', iconName: 'Feather' }
];

export const CRICKET_COLOR_PALETTES = [
    { name: 'Royal Gold & Midnight', primary: '#f59e0b', secondary: '#0f172a', accent: '#fef08a', pants: '#0f172a', pads: '#f59e0b', helmet: '#f59e0b', cap: '#0f172a' },
    { name: 'Emerald & Star Gold', primary: '#10b981', secondary: '#064e3b', accent: '#facc15', pants: '#064e3b', pads: '#10b981', helmet: '#064e3b', cap: '#064e3b' },
    { name: 'Neon Magenta & Obsidian', primary: '#ec4899', secondary: '#18181b', accent: '#f43f5e', pants: '#18181b', pads: '#ec4899', helmet: '#ec4899', cap: '#18181b' },
    { name: 'Imperial Purple & Gold', primary: '#8b5cf6', secondary: '#3b0764', accent: '#facc15', pants: '#3b0764', pads: '#8b5cf6', helmet: '#3b0764', cap: '#3b0764' },
    { name: 'Royal Blue & Electric Cyan', primary: '#2563eb', secondary: '#0f172a', accent: '#38bdf8', pants: '#0f172a', pads: '#2563eb', helmet: '#2563eb', cap: '#0f172a' },
    { name: 'Crimson Fire & Charcoal', primary: '#f97316', secondary: '#7f1d1d', accent: '#ffffff', pants: '#1c1917', pads: '#f97316', helmet: '#f97316', cap: '#1c1917' },
    { name: 'Sky Blue & Deep Navy', primary: '#0284c7', secondary: '#075985', accent: '#38bdf8', pants: '#075985', pads: '#0284c7', helmet: '#0284c7', cap: '#075985' },
    { name: 'Classic All-White Test Kit', primary: '#f8fafc', secondary: '#cbd5e1', accent: '#0f172a', pants: '#f8fafc', pads: '#f8fafc', helmet: '#0f172a', cap: '#0f172a' },
    { name: 'Retro 90s Desert Sand', primary: '#d97706', secondary: '#78350f', accent: '#fef3c7', pants: '#78350f', pads: '#d97706', helmet: '#78350f', cap: '#78350f' }
];

/**
 * Standard Team Kits for the premier 6 franchises
 */
export const LEAGUE_TEAM_KITS: Record<string, TeamKit> = {
    // 1. Kings - Royal Gold & Midnight Amber
    'team1': {
        primaryColor: '#f59e0b',
        secondaryColor: '#1e293b',
        accentColor: '#ffffff',
        trousersColor: '#1e293b',
        padsColor: '#f59e0b',
        helmetColor: '#f59e0b',
        capColor: '#1e293b',
        pattern: 'stripes',
        jerseyNumberColor: '#ffffff',
        collarColor: '#1e293b'
    },
    // 2. Stars - Emerald Green & Star Gold
    'team2': {
        primaryColor: '#10b981',
        secondaryColor: '#064e3b',
        accentColor: '#facc15',
        trousersColor: '#064e3b',
        padsColor: '#10b981',
        helmetColor: '#064e3b',
        capColor: '#064e3b',
        pattern: 'sash',
        jerseyNumberColor: '#ffffff',
        collarColor: '#facc15'
    },
    // 3. Sixers - Vivid Magenta & Obsidian Charcoal
    'team3': {
        primaryColor: '#ec4899',
        secondaryColor: '#18181b',
        accentColor: '#f43f5e',
        trousersColor: '#18181b',
        padsColor: '#ec4899',
        helmetColor: '#ec4899',
        capColor: '#18181b',
        pattern: 'chevrons',
        jerseyNumberColor: '#ffffff',
        collarColor: '#18181b'
    },
    // 4. Gladiators - Imperial Purple & Roman Gold
    'team4': {
        primaryColor: '#8b5cf6',
        secondaryColor: '#4c1d95',
        accentColor: '#facc15',
        trousersColor: '#4c1d95',
        padsColor: '#8b5cf6',
        helmetColor: '#4c1d95',
        capColor: '#4c1d95',
        pattern: 'split',
        jerseyNumberColor: '#facc15',
        collarColor: '#facc15'
    },
    // 5. Eagles - Royal Blue & Electric Cyan
    'team5': {
        primaryColor: '#2563eb',
        secondaryColor: '#0f172a',
        accentColor: '#38bdf8',
        trousersColor: '#0f172a',
        padsColor: '#2563eb',
        helmetColor: '#2563eb',
        capColor: '#0f172a',
        pattern: 'stripes',
        jerseyNumberColor: '#ffffff',
        collarColor: '#38bdf8'
    },
    // 6. Hawks - Fiery Orange & Deep Crimson
    'team6': {
        primaryColor: '#f97316',
        secondaryColor: '#7f1d1d',
        accentColor: '#ffffff',
        trousersColor: '#1c1917',
        padsColor: '#f97316',
        helmetColor: '#f97316',
        capColor: '#1c1917',
        pattern: 'chevrons',
        jerseyNumberColor: '#ffffff',
        collarColor: '#7f1d1d'
    },
    // 7. Knights - Steel Obsidian & Electric Azure
    'team7': {
        primaryColor: '#334155',
        secondaryColor: '#0284c7',
        accentColor: '#38bdf8',
        trousersColor: '#0f172a',
        padsColor: '#0284c7',
        helmetColor: '#334155',
        capColor: '#0f172a',
        pattern: 'solid',
        jerseyNumberColor: '#ffffff',
        collarColor: '#38bdf8'
    },
    // 8. Lions - Golden Saffron & Royal Burgundy
    'team8': {
        primaryColor: '#d97706',
        secondaryColor: '#991b1b',
        accentColor: '#fef08a',
        trousersColor: '#451a03',
        padsColor: '#d97706',
        helmetColor: '#991b1b',
        capColor: '#991b1b',
        pattern: 'stripes',
        jerseyNumberColor: '#ffffff',
        collarColor: '#fef08a'
    }
};

/**
 * World League 20 Cities Team Kits
 */
export const WORLD_CITY_KITS: Record<string, TeamKit> = {
    'London': { primaryColor: '#0284c7', secondaryColor: '#0f172a', accentColor: '#38bdf8', trousersColor: '#0f172a', padsColor: '#0284c7', helmetColor: '#0284c7', capColor: '#0f172a', pattern: 'stripes' },
    'Sydney': { primaryColor: '#0f766e', secondaryColor: '#134e4a', accentColor: '#facc15', trousersColor: '#134e4a', padsColor: '#0f766e', helmetColor: '#134e4a', capColor: '#134e4a', pattern: 'sash' },
    'Melbourne': { primaryColor: '#4338ca', secondaryColor: '#1e1b4b', accentColor: '#818cf8', trousersColor: '#1e1b4b', padsColor: '#4338ca', helmetColor: '#4338ca', capColor: '#1e1b4b', pattern: 'chevrons' },
    'Cape Town': { primaryColor: '#047857', secondaryColor: '#064e3b', accentColor: '#fbbf24', trousersColor: '#064e3b', padsColor: '#047857', helmetColor: '#047857', capColor: '#064e3b', pattern: 'split' },
    'Johannesburg': { primaryColor: '#eab308', secondaryColor: '#451a03', accentColor: '#fef08a', trousersColor: '#451a03', padsColor: '#eab308', helmetColor: '#451a03', capColor: '#451a03', pattern: 'stripes' },
    'Auckland': { primaryColor: '#0284c7', secondaryColor: '#075985', accentColor: '#ffffff', trousersColor: '#075985', padsColor: '#0284c7', helmetColor: '#075985', capColor: '#075985', pattern: 'sash' },
    'Bridgetown': { primaryColor: '#be123c', secondaryColor: '#4c0519', accentColor: '#facc15', trousersColor: '#4c0519', padsColor: '#be123c', helmetColor: '#be123c', capColor: '#4c0519', pattern: 'solid' },
    'Kingston': { primaryColor: '#15803d', secondaryColor: '#14532d', accentColor: '#facc15', trousersColor: '#14532d', padsColor: '#15803d', helmetColor: '#14532d', capColor: '#14532d', pattern: 'sash' },
    'Dubai': { primaryColor: '#d97706', secondaryColor: '#78350f', accentColor: '#fef3c7', trousersColor: '#78350f', padsColor: '#d97706', helmetColor: '#78350f', capColor: '#78350f', pattern: 'stripes' },
    'Toronto': { primaryColor: '#dc2626', secondaryColor: '#7f1d1d', accentColor: '#ffffff', trousersColor: '#7f1d1d', padsColor: '#dc2626', helmetColor: '#dc2626', capColor: '#7f1d1d', pattern: 'chevrons' },
    'Karachi': { primaryColor: '#1d4ed8', secondaryColor: '#1e3a8a', accentColor: '#60a5fa', trousersColor: '#1e3a8a', padsColor: '#1d4ed8', helmetColor: '#1e3a8a', capColor: '#1e3a8a', pattern: 'stripes' },
    'Lahore': { primaryColor: '#16a34a', secondaryColor: '#14532d', accentColor: '#86efac', trousersColor: '#14532d', padsColor: '#16a34a', helmetColor: '#14532d', capColor: '#14532d', pattern: 'sash' },
    'Mumbai': { primaryColor: '#2563eb', secondaryColor: '#1e3a8a', accentColor: '#fbbf24', trousersColor: '#1e3a8a', padsColor: '#2563eb', helmetColor: '#2563eb', capColor: '#1e3a8a', pattern: 'chevrons' },
    'Delhi': { primaryColor: '#b91c1c', secondaryColor: '#1e293b', accentColor: '#f87171', trousersColor: '#1e293b', padsColor: '#b91c1c', helmetColor: '#b91c1c', capColor: '#1e293b', pattern: 'split' },
    'Colombo': { primaryColor: '#1e3a8a', secondaryColor: '#172554', accentColor: '#fbbf24', trousersColor: '#172554', padsColor: '#1e3a8a', helmetColor: '#172554', capColor: '#172554', pattern: 'sash' },
    'Dhaka': { primaryColor: '#065f46', secondaryColor: '#022c22', accentColor: '#ef4444', trousersColor: '#022c22', padsColor: '#065f46', helmetColor: '#065f46', capColor: '#022c22', pattern: 'stripes' },
    'Edinburgh': { primaryColor: '#3730a3', secondaryColor: '#1e1b4b', accentColor: '#ffffff', trousersColor: '#1e1b4b', padsColor: '#3730a3', helmetColor: '#3730a3', capColor: '#1e1b4b', pattern: 'sash' },
    'Amsterdam': { primaryColor: '#ea580c', secondaryColor: '#1e293b', accentColor: '#ffffff', trousersColor: '#1e293b', padsColor: '#ea580c', helmetColor: '#ea580c', capColor: '#1e293b', pattern: 'stripes' },
    'Kathmandu': { primaryColor: '#991b1b', secondaryColor: '#701a75', accentColor: '#ffffff', trousersColor: '#701a75', padsColor: '#991b1b', helmetColor: '#991b1b', capColor: '#701a75', pattern: 'chevrons' },
    'Dallas': { primaryColor: '#1e293b', secondaryColor: '#0f172a', accentColor: '#ef4444', trousersColor: '#0f172a', padsColor: '#1e293b', helmetColor: '#1e293b', capColor: '#0f172a', pattern: 'split' }
};

/**
 * Resolves or generates a complete TeamKit for any team
 */
export function getTeamKit(teamOrNameOrId?: any): TeamKit {
    if (!teamOrNameOrId) {
        return LEAGUE_TEAM_KITS['team1'];
    }

    // Direct kit property
    if (typeof teamOrNameOrId === 'object' && teamOrNameOrId.kit && teamOrNameOrId.kit.primaryColor) {
        return {
            accentColor: '#ffffff',
            trousersColor: teamOrNameOrId.kit.secondaryColor || '#1e293b',
            padsColor: teamOrNameOrId.kit.primaryColor,
            helmetColor: teamOrNameOrId.kit.primaryColor,
            capColor: teamOrNameOrId.kit.secondaryColor || '#1e293b',
            pattern: 'stripes',
            jerseyNumberColor: '#ffffff',
            collarColor: teamOrNameOrId.kit.secondaryColor || '#1e293b',
            ...teamOrNameOrId.kit
        };
    }

    // Extract ID and Name
    const id = typeof teamOrNameOrId === 'string' ? teamOrNameOrId : (teamOrNameOrId.id || '');
    const name = typeof teamOrNameOrId === 'string' ? teamOrNameOrId : (teamOrNameOrId.name || '');

    // Check League Kits by ID
    if (LEAGUE_TEAM_KITS[id]) {
        return LEAGUE_TEAM_KITS[id];
    }

    // Check League Kits by Name match
    const lowerName = name.toLowerCase();
    if (lowerName.includes('king')) return LEAGUE_TEAM_KITS['team1'];
    if (lowerName.includes('star')) return LEAGUE_TEAM_KITS['team2'];
    if (lowerName.includes('sixer')) return LEAGUE_TEAM_KITS['team3'];
    if (lowerName.includes('gladiator')) return LEAGUE_TEAM_KITS['team4'];
    if (lowerName.includes('eagle')) return LEAGUE_TEAM_KITS['team5'];
    if (lowerName.includes('hawk')) return LEAGUE_TEAM_KITS['team6'];

    // Check World City Kits
    for (const [cityName, kit] of Object.entries(WORLD_CITY_KITS)) {
        if (id.toLowerCase().includes(cityName.toLowerCase()) || lowerName.includes(cityName.toLowerCase())) {
            return kit;
        }
    }

    // Team has primaryColor and secondaryColor defined directly
    if (typeof teamOrNameOrId === 'object' && teamOrNameOrId.primaryColor) {
        const prim = teamOrNameOrId.primaryColor;
        const sec = teamOrNameOrId.secondaryColor || '#1e293b';
        return {
            primaryColor: prim,
            secondaryColor: sec,
            accentColor: '#ffffff',
            trousersColor: sec,
            padsColor: prim,
            helmetColor: prim,
            capColor: sec,
            pattern: 'stripes',
            jerseyNumberColor: '#ffffff',
            collarColor: sec
        };
    }

    // Fallback deterministic kit based on name string hash
    const str = id || name || 'cricket-team';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
    }
    const colorPalette = [
        { prim: '#f59e0b', sec: '#1e293b', name: 'Gold/Navy' },
        { prim: '#10b981', sec: '#064e3b', name: 'Emerald/Pine' },
        { prim: '#ec4899', sec: '#18181b', name: 'Magenta/Black' },
        { prim: '#8b5cf6', sec: '#4c1d95', name: 'Purple/Indigo' },
        { prim: '#2563eb', sec: '#0f172a', name: 'Royal Blue/Navy' },
        { prim: '#f97316', sec: '#7f1d1d', name: 'Flame/Maroon' },
        { prim: '#06b6d4', sec: '#164e63', name: 'Cyan/Deep Teal' },
        { prim: '#ef4444', sec: '#1e293b', name: 'Crimson/Charcoal' }
    ];
    const picked = colorPalette[Math.abs(hash) % colorPalette.length];

    return {
        primaryColor: picked.prim,
        secondaryColor: picked.sec,
        accentColor: '#ffffff',
        trousersColor: picked.sec,
        padsColor: picked.prim,
        helmetColor: picked.prim,
        capColor: picked.sec,
        pattern: 'stripes',
        jerseyNumberColor: '#ffffff',
        collarColor: picked.sec
    };
}

/**
 * Built-in high-quality SVG cricket player portrait avatars
 */
export const PRESET_PLAYER_AVATARS = [
    {
        id: 'avatar-batter-helmet',
        title: 'Elite Batter (Helmet)',
        category: 'Batsman',
        svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="56" fill="#1e293b" stroke="#06b6d4" stroke-width="3"/>
            <!-- Torso / Jersey -->
            <path d="M25 110 L95 110 L85 75 L35 75 Z" fill="#0284c7"/>
            <path d="M48 75 L60 90 L72 75 Z" fill="#0369a1"/>
            <path d="M50 82 L60 93 L70 82" stroke="#ffffff" stroke-width="2" fill="none"/>
            <!-- Neck & Face -->
            <rect x="52" y="60" width="16" height="18" fill="#d97706" rx="4"/>
            <ellipse cx="60" cy="52" rx="20" ry="24" fill="#f59e0b"/>
            <!-- Helmet -->
            <path d="M38 50 C38 28 82 28 82 50 C82 58 78 62 60 62 C42 62 38 58 38 50 Z" fill="#0369a1"/>
            <path d="M36 48 L84 48 L80 43 L40 43 Z" fill="#0284c7"/>
            <!-- Helmet peak visor -->
            <path d="M36 48 C36 48 60 52 84 48" stroke="#0f172a" stroke-width="4" fill="none" stroke-linecap="round"/>
            <!-- Steel Grille -->
            <line x1="44" y1="54" x2="76" y2="54" stroke="#cbd5e1" stroke-width="2.5"/>
            <line x1="46" y1="59" x2="74" y2="59" stroke="#cbd5e1" stroke-width="2.5"/>
            <line x1="50" y1="64" x2="70" y2="64" stroke="#cbd5e1" stroke-width="2"/>
            <line x1="52" y1="52" x2="52" y2="64" stroke="#cbd5e1" stroke-width="1.8"/>
            <line x1="68" y1="52" x2="68" y2="64" stroke="#cbd5e1" stroke-width="1.8"/>
            <!-- Eyes through grille -->
            <ellipse cx="50" cy="46" rx="2.5" ry="1.8" fill="#0f172a"/>
            <ellipse cx="70" cy="46" rx="2.5" ry="1.8" fill="#0f172a"/>
        </svg>`
    },
    {
        id: 'avatar-pacer-sweatband',
        title: 'Express Pacer',
        category: 'Bowler',
        svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="56" fill="#18181b" stroke="#ef4444" stroke-width="3"/>
            <!-- Jersey -->
            <path d="M24 110 L96 110 L84 74 L36 74 Z" fill="#dc2626"/>
            <path d="M46 74 L60 88 L74 74 Z" fill="#991b1b"/>
            <!-- Neck -->
            <rect x="52" y="60" width="16" height="18" fill="#c2410c" rx="4"/>
            <!-- Face -->
            <ellipse cx="60" cy="50" rx="19" ry="23" fill="#ea580c"/>
            <!-- Hair -->
            <path d="M40 45 C38 24 82 24 80 45 C75 28 45 28 40 45 Z" fill="#1c1917"/>
            <!-- Red Sweatband -->
            <path d="M39 40 C46 36 74 36 81 40" stroke="#ef4444" stroke-width="6" stroke-linecap="round" fill="none"/>
            <path d="M39 40 C46 36 74 36 81 40" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" fill="none"/>
            <!-- Eyes & Brows -->
            <line x1="46" y1="44" x2="54" y2="47" stroke="#1c1917" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="74" y1="44" x2="66" y2="47" stroke="#1c1917" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="50" cy="50" r="2.2" fill="#1c1917"/>
            <circle cx="70" cy="50" r="2.2" fill="#1c1917"/>
            <!-- Stubble Beard -->
            <path d="M46 60 C52 68 68 68 74 60" stroke="#78350f" stroke-width="3" stroke-dasharray="2,2" fill="none"/>
        </svg>`
    },
    {
        id: 'avatar-spin-master',
        title: 'Spin Wizard (Cap)',
        category: 'Bowler',
        svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="56" fill="#064e3b" stroke="#10b981" stroke-width="3"/>
            <!-- Jersey -->
            <path d="M26 110 L94 110 L84 75 L36 75 Z" fill="#059669"/>
            <path d="M46 75 L60 88 L74 75 Z" fill="#047857"/>
            <!-- Neck & Face -->
            <rect x="52" y="60" width="16" height="16" fill="#d97706" rx="4"/>
            <ellipse cx="60" cy="52" rx="19" ry="22" fill="#f59e0b"/>
            <!-- Cap -->
            <path d="M41 44 C41 28 79 28 79 44 Z" fill="#065f46"/>
            <!-- Cap visor -->
            <path d="M37 44 C48 40 72 40 85 45 C75 49 45 49 37 44 Z" fill="#047857"/>
            <!-- Gold star on cap -->
            <circle cx="60" cy="36" r="3.5" fill="#facc15"/>
            <!-- Eyes -->
            <circle cx="51" cy="49" r="2.2" fill="#1f2937"/>
            <circle cx="69" cy="49" r="2.2" fill="#1f2937"/>
            <line x1="47" y1="46" x2="55" y2="45" stroke="#1f2937" stroke-width="2" stroke-linecap="round"/>
            <line x1="65" y1="45" x2="73" y2="46" stroke="#1f2937" stroke-width="2" stroke-linecap="round"/>
            <!-- Smile -->
            <path d="M53 62 C57 66 63 66 67 62" stroke="#78350f" stroke-width="2" stroke-linecap="round" fill="none"/>
        </svg>`
    },
    {
        id: 'avatar-power-hitter',
        title: 'Modern Powerhitter',
        category: 'Batsman',
        svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="56" fill="#1e1b4b" stroke="#8b5cf6" stroke-width="3"/>
            <!-- Jersey -->
            <path d="M25 110 L95 110 L84 74 L36 74 Z" fill="#7c3aed"/>
            <path d="M36 74 L48 110" stroke="#facc15" stroke-width="3"/>
            <path d="M84 74 L72 110" stroke="#facc15" stroke-width="3"/>
            <!-- Neck & Face -->
            <rect x="52" y="60" width="16" height="17" fill="#b45309" rx="4"/>
            <ellipse cx="60" cy="51" rx="20" ry="23" fill="#d97706"/>
            <!-- Modern fade haircut -->
            <path d="M40 40 C40 22 80 22 80 40 C75 32 45 32 40 40 Z" fill="#09090b"/>
            <!-- Futuristic sports shades -->
            <path d="M42 45 L78 45 L74 53 L46 53 Z" fill="#18181b" stroke="#facc15" stroke-width="1.8"/>
            <path d="M44 47 L76 47" stroke="#38bdf8" stroke-width="1.5"/>
            <!-- Beard -->
            <path d="M45 56 C45 68 75 68 75 56 C75 72 45 72 45 56 Z" fill="#09090b"/>
        </svg>`
    },
    {
        id: 'avatar-keeper-legend',
        title: 'Wicketkeeper Specialist',
        category: 'Wicket Keeper',
        svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="56" fill="#312e81" stroke="#f59e0b" stroke-width="3"/>
            <!-- Jersey -->
            <path d="M26 110 L94 110 L85 75 L35 75 Z" fill="#eab308"/>
            <path d="M48 75 L60 92 L72 75 Z" fill="#ca8a04"/>
            <!-- Neck & Face -->
            <rect x="52" y="60" width="16" height="17" fill="#b45309" rx="4"/>
            <ellipse cx="60" cy="51" rx="19" ry="22" fill="#d97706"/>
            <!-- Wicketkeeper cap -->
            <path d="M40 44 C40 26 80 26 80 44 Z" fill="#1e3a8a"/>
            <path d="M37 44 C45 38 75 38 85 44 C76 48 44 48 37 44 Z" fill="#1e40af"/>
            <!-- Eyes & Focus -->
            <circle cx="51" cy="48" r="2.2" fill="#0f172a"/>
            <circle cx="69" cy="48" r="2.2" fill="#0f172a"/>
            <!-- Smile & Chin -->
            <path d="M53 60 C57 63 63 63 67 60" stroke="#78350f" stroke-width="2" stroke-linecap="round" fill="none"/>
        </svg>`
    },
    {
        id: 'avatar-allrounder-captain',
        title: 'Franchise Captain',
        category: 'All-Rounder',
        svg: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="56" fill="#0f172a" stroke="#facc15" stroke-width="3"/>
            <!-- Jersey -->
            <path d="M25 110 L95 110 L84 74 L36 74 Z" fill="#0f766e"/>
            <!-- Captain C Armband -->
            <rect x="25" y="86" width="10" height="7" rx="2" fill="#facc15"/>
            <text x="30" y="92" font-family="sans-serif" font-size="6" font-weight="bold" fill="#0f172a" text-anchor="middle">C</text>
            <!-- Neck & Face -->
            <rect x="52" y="60" width="16" height="17" fill="#a16207" rx="4"/>
            <ellipse cx="60" cy="51" rx="20" ry="23" fill="#ca8a04"/>
            <!-- Hair & Trim -->
            <path d="M39 42 C39 24 81 24 81 42 C75 30 45 30 39 42 Z" fill="#1c1917"/>
            <circle cx="51" cy="48" r="2.2" fill="#18181b"/>
            <circle cx="69" cy="48" r="2.2" fill="#18181b"/>
            <!-- Well-groomed Beard -->
            <path d="M44 52 C44 70 76 70 76 52 C76 68 44 68 44 52 Z" fill="#1c1917"/>
            <path d="M53 58 C57 61 63 61 67 58" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" fill="none"/>
        </svg>`
    }
];

/**
 * Generate a dynamic realistic SVG avatar for any player that matches their team colors
 */
export function generateProceduralAvatar(player: Player, kit?: TeamKit): string {
    const teamKit = kit || getTeamKit(player.teamName);
    return getRealisticFaceForPlayer(player, teamKit);
}

/**
 * Returns SVG markup for team crest emblems
 */
export function renderCrestEmblemSVG(logoStyle: string = 'lion', color: string = '#facc15', size: number = 18): string {
    const half = size / 2;
    switch (logoStyle) {
        case 'lion':
            return `<g fill="${color}">
                <path d="M${half - 5} ${half - 6} Q${half} ${half - 8} ${half + 5} ${half - 6} Q${half + 7} ${half - 2} ${half + 5} ${half + 4} Q${half} ${half + 7} ${half - 5} ${half + 4} Z"/>
                <polygon points="${half - 5},${half - 4} ${half - 7},${half - 8} ${half - 3},${half - 6}"/>
                <polygon points="${half + 5},${half - 4} ${half + 7},${half - 8} ${half + 3},${half - 6}"/>
                <circle cx="${half}" cy="${half}" r="1.5" fill="#000000" opacity="0.6"/>
            </g>`;
        case 'eagle':
        case 'falcon':
            return `<g fill="${color}">
                <path d="M${half} ${half - 7} L${half + 7} ${half - 2} L${half + 4} ${half + 6} L${half} ${half + 3} L${half - 4} ${half + 6} L${half - 7} ${half - 2} Z"/>
                <polygon points="${half - 1},${half - 1} ${half + 1},${half - 1} ${half},${half + 3}" fill="#ffffff"/>
            </g>`;
        case 'crown':
            return `<g fill="${color}">
                <polygon points="${half - 7},${half + 4} ${half + 7},${half + 4} ${half + 6},${half - 4} ${half + 2},${half} ${half},${half - 7} ${half - 2},${half} ${half - 6},${half - 4}"/>
                <circle cx="${half}" cy="${half - 7}" r="1" fill="#ffffff"/>
                <circle cx="${half - 6}" cy="${half - 4}" r="0.8" fill="#ffffff"/>
                <circle cx="${half + 6}" cy="${half - 4}" r="0.8" fill="#ffffff"/>
            </g>`;
        case 'star':
            return `<polygon points="${half},${half - 7} ${half + 2},${half - 2} ${half + 7},${half - 2} ${half + 3},${half + 1} ${half + 5},${half + 6} ${half},${half + 3} ${half - 5},${half + 6} ${half - 3},${half + 1} ${half - 7},${half - 2} ${half - 2},${half - 2}" fill="${color}"/>`;
        case 'flame':
        case 'dragon':
            return `<path d="M${half} ${half - 8} Q${half + 6} ${half - 2} ${half + 5} ${half + 4} Q${half + 4} ${half + 7} ${half} ${half + 7} Q${half - 4} ${half + 7} ${half - 5} ${half + 4} Q${half - 6} ${half - 2} ${half} ${half - 8} Z" fill="${color}"/>`;
        case 'lightning':
            return `<polygon points="${half + 1},${half - 8} ${half - 4},${half} ${half - 1},${half} ${half - 2},${half + 8} ${half + 4},${half - 1} ${half + 1},${half - 1}" fill="${color}"/>`;
        case 'shield':
        case 'cricket-crest':
        default:
            return `<g fill="${color}">
                <path d="M${half - 6} ${half - 6} L${half + 6} ${half - 6} L${half + 6} ${half + 1} Q${half} ${half + 7} ${half - 6} ${half + 1} Z"/>
                <line x1="${half - 3}" y1="${half - 3}" x2="${half + 3}" y2="${half + 3}" stroke="#ffffff" stroke-width="1.2"/>
                <line x1="${half + 3}" y1="${half - 3}" x2="${half - 3}" y2="${half + 3}" stroke="#ffffff" stroke-width="1.2"/>
                <circle cx="${half}" cy="${half}" r="1.5" fill="#ffffff"/>
            </g>`;
    }
}

/**
 * Renders an authentic cricket jersey SVG in vector format with team kit specifications
 */
export function renderJerseySVG(
    kit: TeamKit, 
    options: { number?: number | string; size?: number; name?: string; isBack?: boolean } = {}
): string {
    const prim = kit.primaryColor;
    const sec = kit.secondaryColor;
    const accent = kit.accentColor || kit.jerseyNumberColor || '#ffffff';
    const collar = kit.collarColor || sec;
    const sleeve = kit.sleeveColor || sec;
    const pattern = kit.pattern || 'stripes';
    const patternColor = kit.patternColor || sec;
    const numberStr = options.number !== undefined ? String(options.number) : '07';
    const nameStr = options.name ? options.name.toUpperCase() : 'CAPTAIN';
    const isBack = options.isBack || false;
    const sponsor = kit.sponsorText || 'SIKE CRICKET';
    const logoStyle = kit.logoStyle || 'lion';
    const logoColor = kit.logoColor || accent;

    let patternMarkup = '';
    if (pattern === 'stripes') {
        patternMarkup = `
            <line x1="33" y1="20" x2="33" y2="90" stroke="${patternColor}" stroke-width="3.5"/>
            <line x1="42" y1="20" x2="42" y2="90" stroke="${patternColor}" stroke-width="3.5"/>
            <line x1="50" y1="20" x2="50" y2="90" stroke="${patternColor}" stroke-width="3.5"/>
            <line x1="58" y1="20" x2="58" y2="90" stroke="${patternColor}" stroke-width="3.5"/>
            <line x1="67" y1="20" x2="67" y2="90" stroke="${patternColor}" stroke-width="3.5"/>
        `;
    } else if (pattern === 'sash') {
        patternMarkup = `
            <polygon points="25,20 38,20 75,85 75,90 62,90 25,32" fill="${patternColor}"/>
        `;
    } else if (pattern === 'chevrons') {
        patternMarkup = `
            <path d="M25 40 L50 54 L75 40 L75 48 L50 62 L25 48 Z" fill="${patternColor}"/>
            <path d="M25 28 L50 42 L75 28 L75 35 L50 49 L25 35 Z" fill="${patternColor}"/>
            <path d="M25 52 L50 66 L75 52 L75 60 L50 74 L25 60 Z" fill="${patternColor}"/>
        `;
    } else if (pattern === 'split') {
        patternMarkup = `
            <rect x="50" y="20" width="25" height="70" fill="${patternColor}"/>
        `;
    } else if (pattern === 'hoops') {
        patternMarkup = `
            <rect x="25" y="32" width="50" height="7" fill="${patternColor}"/>
            <rect x="25" y="47" width="50" height="7" fill="${patternColor}"/>
            <rect x="25" y="62" width="50" height="7" fill="${patternColor}"/>
            <rect x="25" y="77" width="50" height="7" fill="${patternColor}"/>
        `;
    } else if (pattern === 'gradient') {
        patternMarkup = `
            <rect x="25" y="20" width="50" height="70" fill="url(#jerseyGradVertical)" opacity="0.85"/>
        `;
    } else if (pattern === 'camo') {
        patternMarkup = `
            <polygon points="28,24 38,24 45,34 35,42" fill="${patternColor}" opacity="0.5"/>
            <polygon points="55,25 68,28 62,40 50,35" fill="${patternColor}" opacity="0.6"/>
            <polygon points="32,50 48,46 45,62 30,58" fill="${patternColor}" opacity="0.5"/>
            <polygon points="55,50 70,54 65,70 52,65" fill="${patternColor}" opacity="0.6"/>
            <polygon points="35,72 52,70 48,86 32,84" fill="${patternColor}" opacity="0.55"/>
        `;
    } else if (pattern === 'panels') {
        patternMarkup = `
            <polygon points="25,20 32,20 28,90 25,90" fill="${patternColor}"/>
            <polygon points="75,20 68,20 72,90 75,90" fill="${patternColor}"/>
            <line x1="33" y1="20" x2="29" y2="90" stroke="${accent}" stroke-width="1"/>
            <line x1="67" y1="20" x2="71" y2="90" stroke="${accent}" stroke-width="1"/>
        `;
    }

    const crestMarkup = kit.logoUrl ? `
        <image href="${kit.logoUrl}" x="30" y="27" width="14" height="14" preserveAspectRatio="xMidYMid meet"/>
    ` : `
        <g transform="translate(30, 27)">
            ${renderCrestEmblemSVG(logoStyle, logoColor, 14)}
        </g>
    `;

    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <filter id="jerseyShadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.35"/>
            </filter>
            <linearGradient id="jerseyGradVertical" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="${sec}" stop-opacity="0"/>
                <stop offset="50%" stop-color="${patternColor}" stop-opacity="0.6"/>
                <stop offset="100%" stop-color="${patternColor}" stop-opacity="0.95"/>
            </linearGradient>
            <linearGradient id="fabricSheen" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.08"/>
                <stop offset="50%" stop-color="#ffffff" stop-opacity="0"/>
                <stop offset="100%" stop-color="#000000" stop-opacity="0.12"/>
            </linearGradient>
        </defs>

        <g filter="url(#jerseyShadow)">
            <!-- Left Sleeve -->
            <polygon points="25,24 5,42 14,50 30,36" fill="${sleeve}"/>
            <polygon points="5,42 14,50 16,48 7,40" fill="${accent}"/>

            <!-- Right Sleeve -->
            <polygon points="75,24 95,42 86,50 70,36" fill="${sleeve}"/>
            <polygon points="95,42 86,50 84,48 93,40" fill="${accent}"/>

            <!-- Main Torso Body -->
            <polygon points="25,20 75,20 75,90 25,90" fill="${prim}"/>
            <!-- Pattern Overlay -->
            ${patternMarkup}
            <!-- 3D Fabric Sheen -->
            <polygon points="25,20 75,20 75,90 25,90" fill="url(#fabricSheen)"/>

            ${!isBack ? `
                <!-- FRONT VIEW -->
                <!-- Chest Team Crest / Logo -->
                ${crestMarkup}

                <!-- Manufacturer Logo on Right Chest -->
                <path d="M63 32 L67 36 L65 37 L61 33 Z" fill="${accent}" opacity="0.8"/>

                <!-- Front Midriff Sponsor Panel -->
                <rect x="29" y="52" width="42" height="15" rx="3" fill="#000000" fill-opacity="0.45"/>
                <text x="50" y="62" font-family="'Arial Black', Impact, sans-serif" font-size="6.8" font-weight="900" fill="${accent}" text-anchor="middle" letter-spacing="0.5">${sponsor}</text>
                <line x1="33" y1="65" x2="67" y2="65" stroke="${accent}" stroke-width="0.8" opacity="0.6"/>

                <!-- V-Collar Front -->
                <polygon points="40,20 50,34 60,20" fill="${collar}"/>
                <polygon points="43,20 50,30 57,20" fill="#ffffff" fill-opacity="0.25"/>
            ` : `
                <!-- BACK VIEW -->
                <!-- Back Collar Arc -->
                <path d="M38 20 Q50 25 62 20 Z" fill="${collar}"/>
                <!-- Player Name on Back -->
                <text x="50" y="38" font-family="'Arial', sans-serif" font-size="7" font-weight="900" fill="${accent}" text-anchor="middle" letter-spacing="1">${nameStr}</text>
                <!-- Large Squad Number -->
                <text x="50" y="66" font-family="'Impact', 'Arial Black', sans-serif" font-size="28" font-weight="900" fill="${accent}" text-anchor="middle">${numberStr}</text>
                <!-- Lower Back Sponsor Tag -->
                <text x="50" y="82" font-family="'Arial', sans-serif" font-size="4.5" font-weight="bold" fill="${accent}" text-anchor="middle" opacity="0.75">${sponsor}</text>
            `}

            <!-- Bottom Hem Trim -->
            <rect x="25" y="88" width="50" height="2.5" fill="${sec}"/>
        </g>
    </svg>`;
}
