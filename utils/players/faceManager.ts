import { Player, PlayerFaceAttributes, TeamKit, PlayerRole } from '../../types';
import { getTeamKit } from './kitManager';

export interface SkinToneOption {
    id: string;
    name: string;
    base: string;
    shadow: string;
    highlight: string;
    lip: string;
}

export const SKIN_TONES: SkinToneOption[] = [
    { id: 'fair', name: 'Fair Light', base: '#fde5d4', shadow: '#eab89d', highlight: '#ffffff', lip: '#d98b7d' },
    { id: 'peach', name: 'Rosy Peach', base: '#f5ccb0', shadow: '#d69777', highlight: '#fdf0e7', lip: '#c87667' },
    { id: 'olive', name: 'Mediterranean Olive', base: '#e4b68d', shadow: '#bd895a', highlight: '#f2d3b5', lip: '#aa6553' },
    { id: 'wheat', name: 'Golden Wheat', base: '#d7a16e', shadow: '#ae7541', highlight: '#e8be93', lip: '#9b5b48' },
    { id: 'caramel', name: 'Warm Caramel', base: '#bf8350', shadow: '#965a29', highlight: '#d59e6c', lip: '#87493a' },
    { id: 'bronze', name: 'Deep Bronze', base: '#9c5f32', shadow: '#774019', highlight: '#b97a4b', lip: '#6d3528' },
    { id: 'cocoa', name: 'Rich Cocoa', base: '#6e3e20', shadow: '#4d260f', highlight: '#8a522f', lip: '#4e251b' },
    { id: 'espresso', name: 'Deep Espresso', base: '#452617', shadow: '#2c150c', highlight: '#623824', lip: '#331610' }
];

export const HAIR_COLORS = [
    { id: 'black', name: 'Jet Black', hex: '#151515', highlight: '#333333' },
    { id: 'dark_brown', name: 'Dark Brown', hex: '#2e1c14', highlight: '#4a3024' },
    { id: 'chestnut', name: 'Chestnut', hex: '#4a2818', highlight: '#6e3e26' },
    { id: 'brown', name: 'Golden Brown', hex: '#633d25', highlight: '#8a5837' },
    { id: 'blonde', name: 'Sandy Blonde', hex: '#c5a059', highlight: '#e2be79' },
    { id: 'silver', name: 'Salt & Pepper', hex: '#4a5568', highlight: '#718096' }
];

export const HAIR_STYLES = [
    { id: 'fade', name: 'Modern Skin Fade' },
    { id: 'quiff', name: 'Textured Quiff' },
    { id: 'short', name: 'Athletic Crop' },
    { id: 'curly', name: 'Curly Taper' },
    { id: 'buzz', name: 'High & Tight Buzz' },
    { id: 'spiky', name: 'Spiky Texture' },
    { id: 'long', name: 'Athletic Mane' },
    { id: 'bald', name: 'Clean Shaved' }
] as const;

export const BEARD_STYLES = [
    { id: 'none', name: 'Clean Shaven' },
    { id: 'stubble', name: 'Heavy Stubble' },
    { id: 'goatee', name: 'Captain Goatee' },
    { id: 'full', name: 'Full Groomed Beard' },
    { id: 'moustache', name: 'Classic Moustache' }
] as const;

export const EYE_COLORS = [
    { id: 'dark_brown', name: 'Deep Brown', hex: '#2b1a11' },
    { id: 'brown', name: 'Amber Hazel', hex: '#4a2e1b' },
    { id: 'green', name: 'Emerald Hazel', hex: '#2e4a32' },
    { id: 'blue', name: 'Steel Blue', hex: '#26425a' }
];

export const HEADGEAR_OPTIONS = [
    { id: 'none', name: 'No Gear (Hair)' },
    { id: 'helmet', name: 'Batting Helmet' },
    { id: 'cap', name: 'Match Cap' },
    { id: 'sunglasses', name: 'UV Sports Glasses' },
    { id: 'headband', name: 'Sweat Headband' }
] as const;

export interface FacePreset {
    id: string;
    name: string;
    region: string;
    description: string;
    attributes: PlayerFaceAttributes;
}

export const REALISTIC_FACE_PRESETS: FacePreset[] = [
    {
        id: 'subcontinent_captain',
        name: 'The Subcontinent Maestro',
        region: 'Subcontinent',
        description: 'Iconic trimmed beard, caramel tone, and focused modern quiff.',
        attributes: {
            skinToneId: 'caramel',
            hairStyle: 'quiff',
            hairColor: '#151515',
            beardStyle: 'full',
            eyeColor: '#2b1a11',
            expression: 'focused',
            headgear: 'none'
        }
    },
    {
        id: 'aussie_pacer',
        name: 'The Outback Pacer',
        region: 'Australia',
        description: 'Sun-kissed peach tone, textured athletic crop, and athletic stubble.',
        attributes: {
            skinToneId: 'peach',
            hairStyle: 'fade',
            hairColor: '#4a2818',
            beardStyle: 'stubble',
            eyeColor: '#26425a',
            expression: 'fierce',
            headgear: 'cap'
        }
    },
    {
        id: 'caribbean_power',
        name: 'The Kingston Powerhitter',
        region: 'West Indies',
        description: 'Rich cocoa skin, sharp athletic fade, clean goatee, and sport sunglasses.',
        attributes: {
            skinToneId: 'cocoa',
            hairStyle: 'fade',
            hairColor: '#151515',
            beardStyle: 'goatee',
            eyeColor: '#2b1a11',
            expression: 'smiling',
            headgear: 'sunglasses'
        }
    },
    {
        id: 'yorkshire_swing',
        name: 'The Yorkshire Swingman',
        region: 'England',
        description: 'Fair skin, classic crop, clean shaven, and focused gaze.',
        attributes: {
            skinToneId: 'fair',
            hairStyle: 'short',
            hairColor: '#633d25',
            beardStyle: 'none',
            eyeColor: '#2e4a32',
            expression: 'focused',
            headgear: 'helmet'
        }
    },
    {
        id: 'afghan_spinner',
        name: 'The Afghan Mystery Spinner',
        region: 'Afghanistan',
        description: 'Deep wheat tone, dense groomed beard, and intense stare.',
        attributes: {
            skinToneId: 'wheat',
            hairStyle: 'quiff',
            hairColor: '#151515',
            beardStyle: 'full',
            eyeColor: '#2b1a11',
            expression: 'fierce',
            headgear: 'none'
        }
    },
    {
        id: 'proteas_fire',
        name: 'The Highveld Thunder',
        region: 'South Africa',
        description: 'Olive skin, high buzz cut, rugged stubble, and determined smile.',
        attributes: {
            skinToneId: 'olive',
            hairStyle: 'buzz',
            hairColor: '#2e1c14',
            beardStyle: 'stubble',
            eyeColor: '#4a2e1b',
            expression: 'fierce',
            headgear: 'cap'
        }
    },
    {
        id: 'kiwi_anchor',
        name: 'The Canterbury Anchor',
        region: 'New Zealand',
        description: 'Fair skin, sandy blonde hair, neat goatee, and calm demeanor.',
        attributes: {
            skinToneId: 'fair',
            hairStyle: 'quiff',
            hairColor: '#c5a059',
            beardStyle: 'goatee',
            eyeColor: '#26425a',
            expression: 'calm',
            headgear: 'none'
        }
    },
    {
        id: 'bengal_tiger',
        name: 'The Bengal Finisher',
        region: 'Bangladesh',
        description: 'Bronze tone, textured fade, stylish moustache, and match helmet.',
        attributes: {
            skinToneId: 'bronze',
            hairStyle: 'fade',
            hairColor: '#151515',
            beardStyle: 'moustache',
            eyeColor: '#2b1a11',
            expression: 'focused',
            headgear: 'helmet'
        }
    }
];

/**
 * Deterministically generates face attributes based on player info if not set
 */
export function deriveDefaultFaceAttributes(player: Player): PlayerFaceAttributes {
    const name = player.name || 'Player';
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash << 5) - hash + name.charCodeAt(i);
        hash |= 0;
    }
    const absHash = Math.abs(hash);

    // Determine default skin tone based on nationality or hash
    let skinId = 'caramel';
    const nat = (player.nationality || '').toLowerCase();
    if (nat.includes('eng') || nat.includes('aus') || nat.includes('nz') || nat.includes('scot') || nat.includes('ire') || nat.includes('neth')) {
        skinId = absHash % 2 === 0 ? 'fair' : 'peach';
    } else if (nat.includes('wi') || nat.includes('jam') || nat.includes('barb') || nat.includes('trin')) {
        skinId = absHash % 2 === 0 ? 'cocoa' : 'espresso';
    } else if (nat.includes('sa') || nat.includes('saf')) {
        skinId = ['peach', 'olive', 'cocoa', 'fair'][absHash % 4];
    } else {
        skinId = ['wheat', 'caramel', 'bronze', 'olive'][absHash % 4];
    }

    const hairStyles = ['fade', 'quiff', 'short', 'buzz', 'spiky', 'curly'];
    const hairStyle = hairStyles[absHash % hairStyles.length] as any;
    const beardStyles = ['stubble', 'full', 'none', 'goatee', 'stubble'];
    const beardStyle = beardStyles[(absHash >> 2) % beardStyles.length] as any;

    const hairColor = skinId === 'fair' && (absHash % 3 === 0) ? '#c5a059' : (absHash % 4 === 0 ? '#4a2818' : '#151515');
    
    // Bowlers often wear caps, batters helmets
    let headgear: 'none' | 'helmet' | 'cap' | 'sunglasses' | 'headband' = 'none';
    if (player.role === PlayerRole.FAST_BOWLER || player.role === PlayerRole.SPIN_BOWLER) {
        headgear = (absHash % 3 === 0) ? 'cap' : ((absHash % 4 === 0) ? 'sunglasses' : 'none');
    } else if (player.role === PlayerRole.WICKET_KEEPER || player.role === PlayerRole.BATSMAN) {
        headgear = (absHash % 2 === 0) ? 'helmet' : 'none';
    }

    const matchedTone = SKIN_TONES.find(t => t.id === skinId) || SKIN_TONES.find(t => t.id === 'caramel')!;
    return {
        skinToneId: skinId,
        skinTone: matchedTone.base,
        hairStyle,
        hairColor,
        beardStyle,
        eyeColor: '#2b1a11',
        expression: 'focused',
        headgear
    };
}

/**
 * Generates an ultra-detailed, high-craft realistic SVG portrait
 */
export function generateRealisticFaceSVG(
    faceAttrs?: PlayerFaceAttributes, 
    kit?: TeamKit, 
    options: { size?: number; playerName?: string; role?: string } = {}
): string {
    const teamKit = kit || {
        primaryColor: '#0f766e',
        secondaryColor: '#134e4a',
        accentColor: '#facc15',
        trousersColor: '#134e4a',
        padsColor: '#0f766e',
        helmetColor: '#0f766e',
        capColor: '#134e4a'
    };

    const attrs = faceAttrs || {};
    const tone =
        SKIN_TONES.find(t => attrs.skinToneId && t.id === attrs.skinToneId) ||
        SKIN_TONES.find(t => attrs.skinTone && t.base.toLowerCase() === attrs.skinTone.toLowerCase()) ||
        SKIN_TONES.find(t => t.id === 'caramel')!;
    const hairColorObj = HAIR_COLORS.find(h => h.hex === attrs.hairColor) || HAIR_COLORS[0];
    const hairColor = attrs.hairColor || hairColorObj.hex;
    const hairHighlight = hairColorObj.highlight;
    const hairStyle = attrs.hairStyle || 'quiff';
    const beardStyle = attrs.beardStyle || 'stubble';
    const eyeColor = attrs.eyeColor || '#2b1a11';
    const headgear = attrs.headgear || 'none';
    const safeName = (options.playerName || '').trim();
    const initial = safeName.length > 0 ? safeName[0].toUpperCase() : 'C';

    const pColor = teamKit.primaryColor;
    const sColor = teamKit.secondaryColor;
    const aColor = teamKit.accentColor || '#facc15';
    const hColor = teamKit.helmetColor || pColor;
    const cColor = teamKit.capColor || sColor;

    // Build Hair Path depending on style
    let hairSVG = '';
    if (hairStyle === 'quiff') {
        hairSVG = `
            <!-- Quiff / Textured Volume -->
            <path d="M42 38 C38 20 48 10 60 9 C74 8 82 18 80 38 C75 22 62 16 42 38 Z" fill="${hairColor}"/>
            <path d="M50 18 C56 12 68 12 73 20" stroke="${hairHighlight}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
            <path d="M45 26 C52 18 64 19 68 25" stroke="${hairHighlight}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
            <!-- Sideburns -->
            <path d="M38 42 L42 42 L42 55 L38 52 Z" fill="${hairColor}"/>
            <path d="M82 42 L78 42 L78 55 L82 52 Z" fill="${hairColor}"/>
        `;
    } else if (hairStyle === 'fade') {
        hairSVG = `
            <!-- Modern Skin Fade -->
            <path d="M40 38 C40 19 80 19 80 38 C74 24 46 24 40 38 Z" fill="${hairColor}"/>
            <path d="M46 24 C55 19 66 19 74 24" stroke="${hairHighlight}" stroke-width="2" stroke-linecap="round" fill="none"/>
            <!-- Faded sides gradient overlay -->
            <rect x="37" y="38" width="5" height="15" fill="${hairColor}" opacity="0.45"/>
            <rect x="78" y="38" width="5" height="15" fill="${hairColor}" opacity="0.45"/>
        `;
    } else if (hairStyle === 'curly') {
        hairSVG = `
            <!-- Textured Curly / Afro Volume -->
            <path d="M36 40 C34 22 42 12 60 11 C78 10 86 22 84 40 Z" fill="${hairColor}"/>
            <circle cx="48" cy="20" r="5" fill="${hairHighlight}" opacity="0.7"/>
            <circle cx="60" cy="17" r="6" fill="${hairHighlight}" opacity="0.8"/>
            <circle cx="72" cy="21" r="5" fill="${hairHighlight}" opacity="0.7"/>
            <circle cx="42" cy="28" r="4" fill="${hairColor}"/>
            <circle cx="78" cy="28" r="4" fill="${hairColor}"/>
        `;
    } else if (hairStyle === 'buzz') {
        hairSVG = `
            <!-- High & Tight Buzz Cut -->
            <path d="M40 38 C40 22 80 22 80 38 Z" fill="${hairColor}" opacity="0.85"/>
            <path d="M42 34 C44 26 76 26 78 34" stroke="${hairHighlight}" stroke-width="1.2" stroke-dasharray="2 3" fill="none"/>
        `;
    } else if (hairStyle === 'spiky') {
        hairSVG = `
            <!-- Spiky Modern Athletic Cut -->
            <path d="M42 38 L44 18 L50 25 L55 14 L62 25 L68 15 L72 26 L78 18 L80 38 Z" fill="${hairColor}"/>
            <path d="M52 23 L55 16 L58 23" stroke="${hairHighlight}" stroke-width="1.8" fill="none"/>
        `;
    } else if (hairStyle === 'long') {
        hairSVG = `
            <!-- Athletic Flowing Mane -->
            <path d="M38 38 C34 18 86 18 82 38 C88 56 86 72 82 78 L78 72 C80 56 76 40 76 38 C70 24 50 24 44 38 C44 40 40 56 42 72 L38 78 C34 72 32 56 38 38 Z" fill="${hairColor}"/>
            <path d="M48 24 C58 18 64 18 72 24" stroke="${hairHighlight}" stroke-width="2" stroke-linecap="round" fill="none"/>
        `;
    } else if (hairStyle === 'short') {
        hairSVG = `
            <!-- Clean Athletic Crop -->
            <path d="M41 37 C41 20 79 20 79 37 C72 25 48 25 41 37 Z" fill="${hairColor}"/>
            <path d="M46 25 C54 20 66 20 74 25" stroke="${hairHighlight}" stroke-width="2" stroke-linecap="round" fill="none"/>
        `;
    }

    // Build Beard SVG
    let beardSVG = '';
    if (beardStyle === 'stubble') {
        beardSVG = `
            <!-- Heavy Athletic Stubble -->
            <path d="M45 62 C45 78 75 78 75 62 C73 74 47 74 45 62 Z" fill="${hairColor}" opacity="0.4"/>
            <path d="M52 64 C56 63 64 63 68 64" stroke="${hairColor}" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
        `;
    } else if (beardStyle === 'full') {
        beardSVG = `
            <!-- Full Groomed Cricket Beard -->
            <path d="M41 52 C41 77 48 83 60 83 C72 83 79 77 79 52 C78 68 72 78 60 78 C48 78 42 68 41 52 Z" fill="${hairColor}"/>
            <path d="M48 64 C53 62 67 62 72 64 C70 68 64 69 60 69 C56 69 50 68 48 64 Z" fill="${hairColor}"/>
            <!-- Moustache highlight line -->
            <path d="M52 63 C56 61 64 61 68 63" stroke="${hairHighlight}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.6"/>
        `;
    } else if (beardStyle === 'goatee') {
        beardSVG = `
            <!-- Trimmed Captain Goatee -->
            <path d="M51 64 C55 62 65 62 69 64 C68 68 66 70 60 70 C54 70 52 68 51 64 Z" fill="${hairColor}"/>
            <path d="M53 71 C53 79 67 79 67 71 C65 77 55 77 53 71 Z" fill="${hairColor}"/>
        `;
    } else if (beardStyle === 'moustache') {
        beardSVG = `
            <!-- Classic Athletic Moustache -->
            <path d="M49 63 C54 61 66 61 71 63 C69 67 65 67 60 66 C55 67 51 67 49 63 Z" fill="${hairColor}"/>
            <path d="M52 63 C56 62 64 62 68 63" stroke="${hairHighlight}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.6"/>
        `;
    }

    // Build Headgear SVG
    let headgearSVG = '';
    if (headgear === 'helmet') {
        headgearSVG = `
            <!-- Modern Cricket Batting Helmet -->
            <path d="M37 42 C37 18 83 18 83 42 C83 52 80 57 76 59 C74 53 74 46 74 42 C74 24 46 24 46 42 C46 46 46 53 44 59 C40 57 37 52 37 42 Z" fill="${hColor}"/>
            <!-- Peak Visor -->
            <path d="M36 39 C46 34 74 34 84 39 L82 43 C74 38 46 38 38 43 Z" fill="${sColor}"/>
            <!-- Team Crest on Front Shell -->
            <circle cx="60" cy="27" r="4.5" fill="${aColor}" stroke="#ffffff" stroke-width="0.8"/>
            <!-- Steel Safety Grille -->
            <line x1="42" y1="47" x2="78" y2="47" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="44" y1="54" x2="76" y2="54" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
            <line x1="47" y1="62" x2="73" y2="62" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
            <!-- Vertical Grille Bars -->
            <line x1="52" y1="47" x2="52" y2="62" stroke="#cbd5e1" stroke-width="1.8"/>
            <line x1="60" y1="47" x2="60" y2="63" stroke="#cbd5e1" stroke-width="2"/>
            <line x1="68" y1="47" x2="68" y2="62" stroke="#cbd5e1" stroke-width="1.8"/>
            <!-- Chin Guard Pad -->
            <rect x="54" y="65" width="12" height="5" rx="2.5" fill="#334155"/>
        `;
    } else if (headgear === 'cap') {
        headgearSVG = `
            <!-- Match Fielding Cap -->
            <path d="M39 37 C39 20 81 20 81 37 Z" fill="${cColor}"/>
            <path d="M35 37 C46 32 74 32 85 37 L82 41 C73 36 47 36 38 41 Z" fill="${pColor}"/>
            <!-- Cap Badge / Star -->
            <circle cx="60" cy="29" r="3.5" fill="${aColor}"/>
            <polygon points="60,26 61.2,28.5 63.8,28.5 61.8,30 62.5,32.5 60,31 57.5,32.5 58.2,30 56.2,28.5 58.8,28.5" fill="#ffffff" transform="scale(0.8) translate(15, 6)"/>
        `;
    } else if (headgear === 'sunglasses') {
        headgearSVG = `
            <!-- Polarized Wrap-around UV Sports Glasses -->
            <path d="M43 47 C43 44 48 43 54 44 C56 46 56 49 54 51 C48 52 43 51 43 47 Z" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
            <path d="M66 44 C72 43 77 44 77 47 C77 51 72 52 66 51 C64 49 64 46 66 44 Z" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
            <line x1="54" y1="45" x2="66" y2="45" stroke="#38bdf8" stroke-width="1.5"/>
            <!-- Mirror Reflection Highlights -->
            <line x1="46" y1="46" x2="52" y2="49" stroke="#38bdf8" stroke-width="1.5" opacity="0.85"/>
            <line x1="68" y1="46" x2="74" y2="49" stroke="#38bdf8" stroke-width="1.5" opacity="0.85"/>
        `;
    } else if (headgear === 'headband') {
        headgearSVG = `
            <!-- Athletic Sweat Headband -->
            <path d="M38 35 C48 30 72 30 82 35 L81 40 C72 35 48 35 39 40 Z" fill="${sColor}" stroke="${aColor}" stroke-width="1"/>
            <line x1="56" y1="36" x2="64" y2="36" stroke="#ffffff" stroke-width="2"/>
        `;
    }

    const svgString = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <radialGradient id="bgGlow" cx="50%" cy="40%" r="65%">
                <stop offset="0%" stop-color="#1e293b"/>
                <stop offset="100%" stop-color="#090d16"/>
            </radialGradient>
            <linearGradient id="skinGrad" x1="30%" y1="10%" x2="70%" y2="100%">
                <stop offset="0%" stop-color="${tone.highlight}" stop-opacity="0.3"/>
                <stop offset="25%" stop-color="${tone.base}"/>
                <stop offset="85%" stop-color="${tone.shadow}"/>
            </linearGradient>
            <linearGradient id="neckGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="${tone.shadow}"/>
                <stop offset="50%" stop-color="${tone.base}"/>
                <stop offset="100%" stop-color="${tone.shadow}"/>
            </linearGradient>
            <linearGradient id="jerseyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="${sColor}"/>
                <stop offset="35%" stop-color="${pColor}"/>
                <stop offset="65%" stop-color="${pColor}"/>
                <stop offset="100%" stop-color="${sColor}"/>
            </linearGradient>
            <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.45"/>
            </filter>
        </defs>

        <!-- Dynamic Stadium Ring Backdrop -->
        <circle cx="60" cy="60" r="57" fill="url(#bgGlow)" stroke="${pColor}" stroke-width="2.5"/>
        <circle cx="60" cy="60" r="55" fill="none" stroke="${aColor}" stroke-width="0.75" stroke-dasharray="3 4" opacity="0.4"/>

        <!-- Jersey Shoulders & Torso -->
        <g filter="url(#softShadow)">
            <path d="M22 112 C24 95 38 82 50 82 L70 82 C82 82 96 95 98 112 Z" fill="url(#jerseyGrad)"/>
            <!-- Jersey Seam / Piping -->
            <path d="M38 82 L32 112" stroke="${sColor}" stroke-width="2.5"/>
            <path d="M82 82 L88 112" stroke="${sColor}" stroke-width="2.5"/>
            <!-- Athletic Collar -->
            <polygon points="50,82 60,95 70,82" fill="${sColor}"/>
            <polygon points="53,82 60,91 67,82" fill="#ffffff" fill-opacity="0.25"/>
            <line x1="50" y1="82" x2="60" y2="95" stroke="${aColor}" stroke-width="1.2"/>
            <line x1="70" y1="82" x2="60" y2="95" stroke="${aColor}" stroke-width="1.2"/>
            <!-- Team Badge / Initial on Chest -->
            <circle cx="40" cy="98" r="5.5" fill="${sColor}" stroke="${aColor}" stroke-width="1"/>
            <text x="40" y="100.5" font-family="'Arial Black', sans-serif" font-size="6.5" font-weight="900" fill="#ffffff" text-anchor="middle">${initial}</text>
        </g>

        <!-- Muscular Trapezoid Athletic Neck -->
        <path d="M50 66 L50 84 C56 86 64 86 70 84 L70 66 Z" fill="url(#neckGrad)"/>
        <!-- Sternocleidomastoid shadow contours -->
        <line x1="54" y1="68" x2="57" y2="82" stroke="${tone.shadow}" stroke-width="1.5" opacity="0.5" stroke-linecap="round"/>
        <line x1="66" y1="68" x2="63" y2="82" stroke="${tone.shadow}" stroke-width="1.5" opacity="0.5" stroke-linecap="round"/>

        <!-- Ears -->
        <ellipse cx="40" cy="51" rx="4" ry="7" fill="${tone.shadow}"/>
        <ellipse cx="40" cy="51" rx="2.5" ry="4.5" fill="${tone.base}"/>
        <ellipse cx="80" cy="51" rx="4" ry="7" fill="${tone.shadow}"/>
        <ellipse cx="80" cy="51" rx="2.5" ry="4.5" fill="${tone.base}"/>

        <!-- Main Head & Jaw Anatomy -->
        <path d="M41 44 C41 26 79 26 79 44 C79 62 72 74 60 74 C48 74 41 62 41 44 Z" fill="url(#skinGrad)"/>

        <!-- Cheekbone & Temple Highlights -->
        <ellipse cx="47" cy="48" rx="4" ry="2" fill="${tone.highlight}" opacity="0.25"/>
        <ellipse cx="73" cy="48" rx="4" ry="2" fill="${tone.highlight}" opacity="0.25"/>

        <!-- Chin Highlight -->
        <ellipse cx="60" cy="70" rx="3.5" ry="1.5" fill="${tone.highlight}" opacity="0.3"/>

        <!-- Realistic Almond Eyes -->
        <!-- Left Eye -->
        <path d="M47 48 C50 45 54 45 56 48 C54 50 50 50 47 48 Z" fill="#f8fafc"/>
        <circle cx="51.5" cy="48" r="2.4" fill="${eyeColor}"/>
        <circle cx="51.5" cy="48" r="1.2" fill="#090d16"/>
        <circle cx="52.2" cy="47.3" r="0.6" fill="#ffffff"/>
        <!-- Left Eyelid crease -->
        <path d="M47 46.5 C50 44.5 54 44.5 56 46.5" stroke="${tone.shadow}" stroke-width="0.8" fill="none"/>

        <!-- Right Eye -->
        <path d="M64 48 C66 45 70 45 73 48 C70 50 66 50 64 48 Z" fill="#f8fafc"/>
        <circle cx="68.5" cy="48" r="2.4" fill="${eyeColor}"/>
        <circle cx="68.5" cy="48" r="1.2" fill="#090d16"/>
        <circle cx="69.2" cy="47.3" r="0.6" fill="#ffffff"/>
        <!-- Right Eyelid crease -->
        <path d="M64 46.5 C66 44.5 70 44.5 73 46.5" stroke="${tone.shadow}" stroke-width="0.8" fill="none"/>

        <!-- Realistic Feathered Eyebrows -->
        <path d="M45 44 C49 41 54 41 57 43.5" stroke="${hairColor}" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <path d="M63 43.5 C66 41 71 41 75 44" stroke="${hairColor}" stroke-width="2.4" stroke-linecap="round" fill="none"/>

        <!-- Sculpted Nose Bridge & Nostrils -->
        <path d="M60 44 L59 55 L57 58 L63 58 L61 55" stroke="${tone.shadow}" stroke-width="1.2" fill="none" stroke-linejoin="round"/>
        <ellipse cx="58" cy="58.2" rx="1.2" ry="0.8" fill="${tone.shadow}"/>
        <ellipse cx="62" cy="58.2" rx="1.2" ry="0.8" fill="${tone.shadow}"/>
        <!-- Nose Bridge light catch -->
        <line x1="60" y1="46" x2="60" y2="55" stroke="${tone.highlight}" stroke-width="0.8" opacity="0.45"/>

        <!-- Realistic Lips -->
        <!-- Upper Lip -->
        <path d="M54 64 C57 62.5 60 63.5 60 63.5 C60 63.5 63 62.5 66 64 C64 65 60 65.5 54 64 Z" fill="${tone.lip}"/>
        <!-- Lower Lip with volume highlight -->
        <path d="M55 64.5 C58 67 62 67 65 64.5 C62 66.8 58 66.8 55 64.5 Z" fill="${tone.lip}"/>
        <line x1="57" y1="65.5" x2="63" y2="65.5" stroke="${tone.highlight}" stroke-width="0.8" opacity="0.35" stroke-linecap="round"/>

        <!-- Beard & Facial Hair -->
        ${beardSVG}

        <!-- Hairstyle / Hair Volume -->
        ${headgear === 'none' ? hairSVG : ''}

        <!-- Headgear overlay (Helmet, Cap, Sunglasses, Headband) -->
        ${headgearSVG}
    </svg>`;

    return `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;
}

/**
 * Returns the realistic photo or avatar for any player
 */
export function getRealisticFaceForPlayer(player: Player, kit?: TeamKit): string {
    if (player.image && player.image.trim() !== '') {
        return player.image;
    }
    const faceAttrs = player.faceAttributes || deriveDefaultFaceAttributes(player);
    return generateRealisticFaceSVG(faceAttrs, kit, { playerName: player.name, role: player.role });
}
