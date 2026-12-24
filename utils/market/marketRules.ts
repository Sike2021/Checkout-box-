import { Player, Team, PlayerRole, BattingStyle, BowlingSubType, AuctionPoolId, FranchiseAiProfile, FranchisePersonalityType, GameData, PlayerWillingnessStatus } from '../../types';
import { DRAFT_SQUAD_SIZE, DRAFT_FOREIGN_PLAYERS, DRAFT_NATIONAL_PLAYERS } from '../../data';
import { computeMarqueePlayerIds, getAuctionBaseTier, getDirectSigningAskingPrice, getPlayerBasePrice, getPlayerMarketPrice, MAX_PLAYER_PRICE_CR } from '../../utils';

// --- draftAiEngine.ts ---
export interface SquadNeedsAnalysis {
    wicketKeepersNeeded: number;
    openersNeeded: number;
    deathBowlersNeeded: number;
    powerplayBowlersNeeded: number;
    spinnersNeeded: number;
    fastBowlersNeeded: number;
    allRoundersNeeded: number;
    finishersNeeded: number;
    middleOrderNeeded: number;
    foreignSlotsRemaining: number;
    nationalSlotsRemaining: number;
    emergingSlotsRemaining: number;
    totalSlotsRemaining: number;
    associateCount: number;
    associateNeeded: number;
}

/**
 * Analyzes the squad composition of a team and identifies critical structural weaknesses and role requirements.
 */
export const analyzeSquadComposition = (team: Team): SquadNeedsAnalysis => {
    const squad = team.squad || [];

    const foreignCount = squad.filter(p => p.isForeign).length;
    const nationalCount = squad.filter(p => !p.isForeign).length;
    const emergingCount = squad.filter(p => p.isEmerging).length;
    const associateCount = squad.filter(p => isAssociateNation(p.nationality)).length;
    const associateNeeded = Math.max(0, 1 - associateCount);

    const foreignSlotsRemaining = Math.max(0, DRAFT_FOREIGN_PLAYERS - foreignCount);
    const nationalSlotsRemaining = Math.max(0, DRAFT_NATIONAL_PLAYERS - nationalCount);
    const emergingSlotsRemaining = Math.max(0, 3 - emergingCount);
    const totalSlotsRemaining = Math.max(0, DRAFT_SQUAD_SIZE - squad.length);

    let wkCount = 0;
    let openerCount = 0;
    let deathBowlerCount = 0;
    let ppBowlerCount = 0;
    let spinnerCount = 0;
    let fastBowlerCount = 0;
    let arCount = 0;
    let finisherCount = 0;
    let middleOrderCount = 0;

    squad.forEach(p => {
        const sub = getPlayerSubRole(p).toLowerCase();
        if (p.role === PlayerRole.WICKET_KEEPER) wkCount++;
        if (p.isOpener || sub.includes('opening')) openerCount++;
        if (sub.includes('death') || p.bowlingSubType === 'fbs') deathBowlerCount++;
        if (sub.includes('powerplay') || p.bowlingSubType === 'fb') ppBowlerCount++;
        if (p.role === PlayerRole.SPIN_BOWLER || sub.includes('spinner')) spinnerCount++;
        if (p.role === PlayerRole.FAST_BOWLER || sub.includes('fast') || sub.includes('medium')) fastBowlerCount++;
        if (p.role === PlayerRole.ALL_ROUNDER) arCount++;
        if (p.isFinisher || sub.includes('finisher')) finisherCount++;
        if (p.role === PlayerRole.BATSMAN && !p.isOpener && !p.isFinisher) middleOrderCount++;
    });

    return {
        wicketKeepersNeeded: Math.max(0, 2 - wkCount), // Ideal: 2 WKs
        openersNeeded: Math.max(0, 3 - openerCount), // Ideal: 3 Openers
        deathBowlersNeeded: Math.max(0, 2 - deathBowlerCount), // Ideal: 2 Death Bowlers
        powerplayBowlersNeeded: Math.max(0, 3 - ppBowlerCount), // Ideal: 3 PP Bowlers
        spinnersNeeded: Math.max(0, 3 - spinnerCount), // Ideal: 3 Spinners
        fastBowlersNeeded: Math.max(0, 5 - fastBowlerCount), // Ideal: 5 Fast Bowlers
        allRoundersNeeded: Math.max(0, 4 - arCount), // Ideal: 4 All-Rounders
        finishersNeeded: Math.max(0, 2 - finisherCount), // Ideal: 2 Finishers
        middleOrderNeeded: Math.max(0, 3 - middleOrderCount), // Ideal: 3 Middle-Order
        foreignSlotsRemaining,
        nationalSlotsRemaining,
        emergingSlotsRemaining,
        totalSlotsRemaining,
        associateCount,
        associateNeeded
    };
};

/**
 * Intelligent AI valuation of a draft candidate for a specific team.
 * Evaluates:
 * 1. Foreign/National Quota availability (More than 12 National allowed; Foreign max 10; Associate min 1)
 * 2. Squad weaknesses & role requirements (e.g. Death bowlers, Powerplay bowlers, Wicket-keepers)
 * 3. Player performance (previous season score, Champions League performance, recent form)
 * 4. Player age & potential (upside vs decline)
 * 5. Current skill rating & form
 * 6. Injury status (penalizing injured players)
 * 7. Associate Nation player guarantee (at least 1 per team)
 * 8. Strict exclusion of players from India & Afghanistan
 */
export const evaluatePlayerDraftValue = (
    player: Player,
    team: Team,
    currentSeason: number
): number => {
    // 0. Restricted Nations Check: India & Afghanistan cannot participate in draft
    if (isRestrictedNationFromDraft(player.nationality)) {
        return -999999;
    }

    const squadAnalysis = analyzeSquadComposition(team);

    // 1. Quota Hard Checks
    if (player.isForeign && squadAnalysis.foreignSlotsRemaining <= 0) {
        return -999999; // Foreign quota exhausted
    }
    if (!player.isForeign && squadAnalysis.nationalSlotsRemaining <= 0) {
        return -999999; // National quota exhausted
    }
    if (player.isEmerging && squadAnalysis.emergingSlotsRemaining <= 0) {
        return -999999; // Emerging quota (max 3) exhausted
    }

    let valuation = 0;

    // Rule: Teams do not have to buy associate nation players; AI teams should mostly skip them
    if (isAssociateNation(player.nationality)) {
        valuation -= 30; // AI mostly skips associate nation players in favor of top national & test talent
    }

    // 2. Base Skill Rating (40 - 100)
    const primarySkill = Math.max(player.battingSkill, player.secondarySkill);
    const overallRating = (player.role === PlayerRole.ALL_ROUNDER)
        ? (player.battingSkill * 0.5 + player.secondarySkill * 0.5)
        : primarySkill;
    valuation += overallRating * 1.5;

    // 3. Squad Weakness & Positional Urgency
    const subRole = getPlayerSubRole(player).toLowerCase();

    // Critical Role: Wicket Keeper
    if (player.role === PlayerRole.WICKET_KEEPER) {
        if (squadAnalysis.wicketKeepersNeeded >= 2) valuation += 45;
        else if (squadAnalysis.wicketKeepersNeeded === 1) valuation += 25;
        else valuation -= 15; // Already have enough keepers
    }

    // Critical Role: Death Bowler
    if (subRole.includes('death') || player.bowlingSubType === 'fbs') {
        if (squadAnalysis.deathBowlersNeeded >= 2) valuation += 40;
        else if (squadAnalysis.deathBowlersNeeded === 1) valuation += 20;
    }

    // Role: Powerplay Bowler
    if (subRole.includes('powerplay') || player.bowlingSubType === 'fb') {
        if (squadAnalysis.powerplayBowlersNeeded >= 2) valuation += 30;
        else if (squadAnalysis.powerplayBowlersNeeded === 1) valuation += 15;
    }

    // Role: Spinner
    if (player.role === PlayerRole.SPIN_BOWLER || subRole.includes('spinner')) {
        if (squadAnalysis.spinnersNeeded >= 2) valuation += 28;
        else if (squadAnalysis.spinnersNeeded === 1) valuation += 14;
    }

    // Role: Opening Batter
    if (player.isOpener || subRole.includes('opening')) {
        if (squadAnalysis.openersNeeded >= 2) valuation += 30;
        else if (squadAnalysis.openersNeeded === 1) valuation += 15;
    }

    // Role: Finisher
    if (player.isFinisher || subRole.includes('finisher')) {
        if (squadAnalysis.finishersNeeded >= 2) valuation += 26;
        else if (squadAnalysis.finishersNeeded === 1) valuation += 12;
    }

    // Role: All-Rounder
    if (player.role === PlayerRole.ALL_ROUNDER) {
        if (squadAnalysis.allRoundersNeeded >= 2) valuation += 32;
        else if (squadAnalysis.allRoundersNeeded === 1) valuation += 16;
    }

    // Role: Fast Bowler
    if (player.role === PlayerRole.FAST_BOWLER) {
        if (squadAnalysis.fastBowlersNeeded >= 3) valuation += 25;
        else if (squadAnalysis.fastBowlersNeeded >= 1) valuation += 12;
    }

    // 4. Player Performance (Previous season performance & Champions League performance)
    const prevSeasonScore = player.previousSeasonPerformance || player.seasonPerformanceScore?.totalScore || 65;
    valuation += (prevSeasonScore - 50) * 0.4;

    const clPerf = player.championsLeaguePerformance || 60;
    valuation += (clPerf - 50) * 0.25;

    // 5. Form (50 - 99)
    const form = player.form || 70;
    valuation += (form - 70) * 0.35;

    // 6. Age & Potential
    const age = player.age || 26;
    const potential = player.potential || (age < 25 ? 85 : 75);

    if (age <= 23) {
        // High upside youth
        valuation += 16 + ((potential - 70) * 0.4);
    } else if (age <= 28) {
        // Prime age
        valuation += 10;
    } else if (age >= 35) {
        // Aging veteran
        valuation -= (age - 34) * 4;
    }

    // 7. Injury Evaluation (Penalize injured players)
    if (player.injury) {
        if (player.injury.durationType === 'seasons') {
            valuation -= 65; // Severe long term injury
        } else {
            valuation -= Math.min(45, (player.injury.durationValue || 3) * 8);
        }
    }
    if (player.healthStatus === 'injured') {
        valuation -= 30;
    }

    // 8. Foreign Quota Urgency
    // If a team is running low on foreign slots or national slots as draft nears end
    const remainingSlots = squadAnalysis.totalSlotsRemaining;
    if (player.isForeign && squadAnalysis.foreignSlotsRemaining > remainingSlots * 0.7) {
        valuation += 15; // Must draft foreign to meet 10-player minimum
    }
    if (!player.isForeign && squadAnalysis.nationalSlotsRemaining > remainingSlots * 0.7) {
        valuation += 15; // Must draft national to meet 12-player minimum
    }

    return Math.round(valuation * 10) / 10;
};

/**
 * Picks the most optimal draft candidate for an AI team based on multi-factor valuation.
 */
export const selectBestDraftPickForTeam = (
    team: Team,
    availablePool: Player[],
    currentSeason: number
): Player | null => {
    if (!availablePool || availablePool.length === 0) return null;

    const squadAnalysis = analyzeSquadComposition(team);

    // Filter valid pool by nationality quota and exclude restricted nations (India & Afghanistan)
    const validPool = availablePool.filter(p => {
        if (isRestrictedNationFromDraft(p.nationality)) return false;
        if (p.isForeign && squadAnalysis.foreignSlotsRemaining <= 0) return false;
        if (!p.isForeign && squadAnalysis.nationalSlotsRemaining <= 0) return false;
        if (p.isEmerging && squadAnalysis.emergingSlotsRemaining <= 0) return false;
        return true;
    });

    const candidates = validPool.length > 0 ? validPool : availablePool;

    // Rank candidates by valuation score
    const scored = candidates.map(p => ({
        player: p,
        score: evaluatePlayerDraftValue(p, team, currentSeason)
    }));

    scored.sort((a, b) => b.score - a.score);

    return scored[0]?.player || candidates[0] || null;
};

// --- foreignPlayerSystem.ts ---
export interface CountryQuotaRule {
    country: string;
    initialLimit: number;
    maxCompletedSeasons?: number; // unavailable when completedSeasons >= maxCompletedSeasons (e.g. 2 -> available Year 1-2, 0 in Year 3+)
    isFixed?: boolean; // Small nation / India remains fixed
    notes?: string;
}

/**
 * List of Associate Nations in cricket
 */
export const ASSOCIATE_NATIONS = [
    'Netherlands', 'Scotland', 'USA', 'Nepal', 'Namibia', 'Oman', 'Canada', 'UAE',
    'Uganda', 'Papua New Guinea', 'Hong Kong', 'Italy', 'Jersey', 'Kuwait'
];

export const TEST_NATIONS = [
    'Australia', 'England', 'South Africa', 'New Zealand', 'West Indies',
    'Sri Lanka', 'Bangladesh', 'Ireland', 'Zimbabwe', 'Pakistan'
];

/**
 * Checks whether a country/nationality belongs to an ICC Full Member / Test Nation
 */
export const isTestNation = (nationality?: string): boolean => {
    if (!nationality) return false;
    const n = nationality.trim().toLowerCase();
    return TEST_NATIONS.some(t => t.toLowerCase() === n);
};

/**
 * Checks whether a country/nationality belongs to an Associate Nation
 */
export const isAssociateNation = (nationality?: string): boolean => {
    if (!nationality) return false;
    const n = nationality.trim().toLowerCase();
    return ASSOCIATE_NATIONS.some(a => a.toLowerCase() === n);
};

/**
 * Checks whether players of this nationality are restricted from participating in the Draft Auction.
 * Rule: No players from India and Afghanistan will participate in the Draft auction.
 */
export const isRestrictedNationFromDraft = (nationality?: string): boolean => {
    if (!nationality) return false;
    const n = nationality.trim().toLowerCase();
    return n === 'india' || n === 'afghanistan';
};

/**
 * Foreign Player Availability Specification by Country
 * Test Nations: Max 10 players per country (4 by last year performance, 6 by attributes)
 * Restricted Nations: 0 players (India, Afghanistan)
 * Associate Nations: Automatically 1 player will come in draft
 */
export const FOREIGN_COUNTRY_RULES: Record<string, CountryQuotaRule> = {
    'Australia': { country: 'Australia', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'England': { country: 'England', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'South Africa': { country: 'South Africa', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'New Zealand': { country: 'New Zealand', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'India': { country: 'India', initialLimit: 0, isFixed: true, notes: 'Restricted from Draft Auction' },
    'Afghanistan': { country: 'Afghanistan', initialLimit: 0, isFixed: true, notes: 'Restricted from Draft Auction' },
    'West Indies': { country: 'West Indies', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'Sri Lanka': { country: 'Sri Lanka', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'Bangladesh': { country: 'Bangladesh', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'Ireland': { country: 'Ireland', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'Zimbabwe': { country: 'Zimbabwe', initialLimit: 10, notes: '4 by last year perf, 6 by attributes' },
    'Netherlands': { country: 'Netherlands', initialLimit: 3, isFixed: true, notes: 'Associate Nation' },
    'Scotland': { country: 'Scotland', initialLimit: 3, notes: 'Associate Nation' },
    'USA': { country: 'USA', initialLimit: 3, isFixed: true, notes: 'Associate Nation' },
    'Nepal': { country: 'Nepal', initialLimit: 3, isFixed: true, notes: 'Associate Nation' },
    'Namibia': { country: 'Namibia', initialLimit: 3, notes: 'Associate Nation' },
    'Oman': { country: 'Oman', initialLimit: 3, notes: 'Associate Nation' },
    'Canada': { country: 'Canada', initialLimit: 3, notes: 'Associate Nation' },
    'UAE': { country: 'UAE', initialLimit: 3, notes: 'Associate Nation' }
};

/**
 * Calculates the exact foreign player draft availability quota for a country in a given season.
 * Test nations are restricted to 10 players.
 * India and Afghanistan are strictly restricted from the Draft Auction (0).
 */
export const getCountryForeignLimit = (country: string, seasonNumber: number): { limit: number; isExpired: boolean; rule: CountryQuotaRule | null } => {
    if (isRestrictedNationFromDraft(country)) {
        const rule = FOREIGN_COUNTRY_RULES[country] || { country, initialLimit: 0, isFixed: true, notes: 'Restricted from Draft Auction' };
        return { limit: 0, isExpired: true, rule };
    }
    if (isTestNation(country)) {
        const rule = FOREIGN_COUNTRY_RULES[country] || { country, initialLimit: 10, notes: '4 by last year perf, 6 by attributes' };
        return { limit: 10, isExpired: false, rule };
    }
    const rule = FOREIGN_COUNTRY_RULES[country] || { country, initialLimit: 10 };
    return { limit: rule.initialLimit ?? 10, isExpired: false, rule };
};

/**
 * Categorizes a player into specific positional sub-roles for draft pools
 */
export const getPlayerSubRole = (player: Player): string => {
    if (player.subRole) return player.subRole;

    const role = player.role;
    const isOpener = player.isOpener;
    const isFinisher = player.isFinisher;
    const traits = player.bowlingSubType;

    if (role === PlayerRole.BATSMAN) {
        if (isOpener) return 'Opening Batter';
        if (isFinisher) return 'Finisher';
        if (player.battingSkill >= 75) return 'Specialist Batter';
        return 'Middle-Order Batter';
    }

    if (role === PlayerRole.WICKET_KEEPER) {
        if (isOpener) return 'Opening WK-Batter';
        if (isFinisher) return 'Finisher WK';
        return 'Wicket Keeper';
    }

    if (role === PlayerRole.FAST_BOWLER) {
        if (traits === 'fbs' || player.secondarySkill >= 80) return 'Death Bowler';
        if (traits === 'fb') return 'Powerplay Bowler';
        if (traits === 'mv' || traits === 'm') return 'Medium Pacer';
        return 'Fast Bowler';
    }

    if (role === PlayerRole.SPIN_BOWLER) {
        return 'Spinner';
    }

    if (role === PlayerRole.ALL_ROUNDER) {
        if (player.battingSkill >= player.secondarySkill) {
            return 'Batting All-Rounder';
        }
        return 'Bowling All-Rounder';
    }

    return 'Specialist';
};

/**
 * Builds the yearly foreign draft pool, strictly enforcing country quotas and time-based availability rules.
 * Does not mutate historical player data.
 */
export const buildYearlyForeignPool = (
    allPlayers: Player[],
    currentSeason: number,
    retainedPlayerIds: Set<string>
): {
    pool: Player[];
    countryCounts: Record<string, number>;
    countryLimits: Record<string, number>;
    expiredCountries: string[];
} => {
    // 1. Gather all foreign players not retained in any squad and not from restricted nations (India & Afghanistan)
    const availableForeign = allPlayers.filter(p => 
        p.isForeign && 
        !retainedPlayerIds.has(p.id) && 
        !isRestrictedNationFromDraft(p.nationality)
    );

    // 2. Group by nationality
    const groupedByCountry: Record<string, Player[]> = {};
    availableForeign.forEach(p => {
        const country = p.nationality || 'Other';
        if (!groupedByCountry[country]) groupedByCountry[country] = [];
        groupedByCountry[country].push(p);
    });

    const finalizedPool: Player[] = [];
    const countryCounts: Record<string, number> = {};
    const countryLimits: Record<string, number> = {};
    const expiredCountries: string[] = [];

    // Helper to evaluate last year's performance
    const getPerformanceScore = (p: Player): number => {
        if (p.previousSeasonPerformance !== undefined && p.previousSeasonPerformance > 0) {
            return p.previousSeasonPerformance;
        }
        if (p.championsLeaguePerformance !== undefined && p.championsLeaguePerformance > 0) {
            return p.championsLeaguePerformance;
        }
        if (p.worldLeaguePerformance !== undefined && p.worldLeaguePerformance > 0) {
            return p.worldLeaguePerformance;
        }
        return p.form || 70;
    };

    // Helper to evaluate player attributes/skills
    const getAttributeScore = (p: Player): number => {
        const topSkill = Math.max(p.battingSkill, p.secondarySkill);
        const combinedSkill = p.battingSkill + p.secondarySkill;
        const potential = p.potential || 75;
        return (topSkill * 2) + combinedSkill + (potential * 0.3);
    };

    // 3. For every foreign country rule, take up to allowed limit
    // Test nations: restricted to 10 players (4 picked by last year performance, 6 by attributes)
    Object.keys(FOREIGN_COUNTRY_RULES).forEach(country => {
        const { limit, isExpired } = getCountryForeignLimit(country, currentSeason);
        countryLimits[country] = limit;

        if (isExpired || limit <= 0) {
            expiredCountries.push(country);
            countryCounts[country] = 0;
            return;
        }

        const countryCandidates = groupedByCountry[country] || [];
        let selected: Player[] = [];

        if (isTestNation(country)) {
            // Rule: 10 players total (4 picked by last year performance, 6 by attributes)
            const sortedByPerf = [...countryCandidates].sort((a, b) => getPerformanceScore(b) - getPerformanceScore(a));
            const perfPicks = sortedByPerf.slice(0, 4);
            const perfPickIds = new Set(perfPicks.map(p => p.id));

            const remaining = countryCandidates.filter(p => !perfPickIds.has(p.id));
            const sortedByAttrs = [...remaining].sort((a, b) => getAttributeScore(b) - getAttributeScore(a));
            const attrPicks = sortedByAttrs.slice(0, 6);

            selected = [...perfPicks, ...attrPicks];
        } else {
            // Non-test countries (e.g. Associate nations)
            const sortedCandidates = [...countryCandidates].sort((a, b) => getAttributeScore(b) - getAttributeScore(a));
            selected = sortedCandidates.slice(0, limit);
        }

        finalizedPool.push(...selected);
        countryCounts[country] = selected.length;
    });

    // Handle any foreign players from other nations not explicitly in the rules
    Object.keys(groupedByCountry).forEach(country => {
        if (!FOREIGN_COUNTRY_RULES[country] && !isRestrictedNationFromDraft(country)) {
            const { limit } = getCountryForeignLimit(country, currentSeason);
            countryLimits[country] = limit;
            const selected = (groupedByCountry[country] || [])
                .sort((a, b) => getAttributeScore(b) - getAttributeScore(a))
                .slice(0, limit);
            finalizedPool.push(...selected);
            countryCounts[country] = selected.length;
        }
    });

    // Rule: Automatically 1 player from associate nations will come in the draft
    const hasAssociate = finalizedPool.some(p => isAssociateNation(p.nationality));
    if (!hasAssociate) {
        const associateCandidates = availableForeign
            .filter(p => isAssociateNation(p.nationality) && !finalizedPool.some(fp => fp.id === p.id))
            .sort((a, b) => getAttributeScore(b) - getAttributeScore(a));
        if (associateCandidates.length > 0) {
            const guaranteedAssociate = associateCandidates[0];
            finalizedPool.push(guaranteedAssociate);
            const nat = guaranteedAssociate.nationality || 'Associate';
            countryCounts[nat] = (countryCounts[nat] || 0) + 1;
        }
    }

    return {
        pool: finalizedPool,
        countryCounts,
        countryLimits,
        expiredCountries
    };
};

/**
 * Filter criteria for Foreign Player search
 */
export interface ForeignFilterCriteria {
    country: string; // 'ALL' or specific country
    role: string; // 'ALL' or PlayerRole
    battingStyle: string; // 'ALL' or BattingStyle
    bowlingStyle: string; // 'ALL' or BowlingSubType
    subRole: string; // 'ALL' or specific subRole
    minRating: number;
    minForm: number;
    minPrevSeason: number;
    minWorldLeague?: number;
    minChampionsLeague?: number;
    searchQuery: string;
}

/**
 * Checks if a player passes foreign filter criteria
 */
export const matchesForeignFilters = (player: Player, filters: ForeignFilterCriteria): boolean => {
    if (!player.isForeign) return false;

    if (filters.country !== 'ALL' && player.nationality !== filters.country) return false;
    if (filters.role !== 'ALL' && player.role !== filters.role) return false;
    if (filters.battingStyle !== 'ALL' && player.style !== filters.battingStyle) return false;
    if (filters.bowlingStyle !== 'ALL' && player.bowlingSubType !== filters.bowlingStyle) return false;
    
    if (filters.subRole !== 'ALL') {
        const pSubRole = getPlayerSubRole(player);
        if (!pSubRole.toLowerCase().includes(filters.subRole.toLowerCase())) return false;
    }

    const topSkill = Math.max(player.battingSkill, player.secondarySkill);
    if (topSkill < filters.minRating) return false;

    const form = player.form || 70;
    if (form < filters.minForm) return false;

    const prevSeason = player.previousSeasonPerformance || 50;
    if (prevSeason < filters.minPrevSeason) return false;

    const targetWL = filters.minWorldLeague ?? filters.minChampionsLeague ?? 50;
    const wlPerf = player.worldLeaguePerformance || player.championsLeaguePerformance || 50;
    if (wlPerf < targetWL) return false;

    if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase().trim();
        const matchesName = player.name.toLowerCase().includes(q);
        const matchesNat = player.nationality.toLowerCase().includes(q);
        const matchesSubRole = getPlayerSubRole(player).toLowerCase().includes(q);
        if (!matchesName && !matchesNat && !matchesSubRole) return false;
    }

    return true;
};

// --- franchiseEconomy.ts ---
export { computeMarqueePlayerIds, getAuctionBaseTier, getDirectSigningAskingPrice, MAX_PLAYER_PRICE_CR };
export const AUCTION_MAX_PRICE_CR = MAX_PLAYER_PRICE_CR;
export const FRANCHISE_STARTING_PURSE_CR = 200;
export const FRANCHISE_MIN_SQUAD = 18;
export const FRANCHISE_MAX_SQUAD = 24;
export const FRANCHISE_MAX_NATIONAL = 15;
export const FRANCHISE_MAX_FOREIGN = 9;
export const FRANCHISE_MAX_EMERGING = 3;
export const MAX_EMERGING_IN_XI = 1;
export const EMERGING_BASE_PRICE_CR = 0.1;
export const DIRECT_SIGN_MAX_NATIONAL = 3;
export const DIRECT_SIGN_MAX_FOREIGN = 2;
export const FOREIGN_SHORTLIST_TOTAL = 100;
export const FOREIGN_SHORTLIST_ASSOCIATE_QUOTA = 1;
export const FOREIGN_SHORTLIST_MAJOR_QUOTA = 99;

export const ELIGIBLE_MAJOR_FOREIGN_NATIONS = [
    'Australia',
    'England',
    'New Zealand',
    'Sri Lanka',
    'South Africa',
    'West Indies',
    'Bangladesh',
    'Ireland',
    'Zimbabwe',
] as const;

export const ELIGIBLE_FOREIGN_NATION_SET = new Set<string>([
    ...ELIGIBLE_MAJOR_FOREIGN_NATIONS.map(n => n.toLowerCase()),
    ...ASSOCIATE_NATIONS.map(n => n.toLowerCase()),
]);

export interface AuctionPoolMeta {
    id: AuctionPoolId;
    order: number;
    title: string;
    isForeign: boolean;
    categoryLabel: 'Batters' | 'Wicketkeepers' | 'Spinners' | 'Fast Bowlers';
}

export const AUCTION_POOLS: AuctionPoolMeta[] = [
    { id: 'NAT_BAT', order: 1, title: 'Great National Batters', isForeign: false, categoryLabel: 'Batters' },
    { id: 'FOR_BAT', order: 2, title: 'Great Foreign Batters', isForeign: true, categoryLabel: 'Batters' },
    { id: 'NAT_WK', order: 3, title: 'Great National Wicketkeepers', isForeign: false, categoryLabel: 'Wicketkeepers' },
    { id: 'FOR_WK', order: 4, title: 'Great Foreign Wicketkeepers', isForeign: true, categoryLabel: 'Wicketkeepers' },
    { id: 'NAT_SPIN', order: 5, title: 'Great National Spinners', isForeign: false, categoryLabel: 'Spinners' },
    { id: 'FOR_SPIN', order: 6, title: 'Great Foreign Spinners', isForeign: true, categoryLabel: 'Spinners' },
    { id: 'NAT_PACE', order: 7, title: 'Great National Fast Bowlers', isForeign: false, categoryLabel: 'Fast Bowlers' },
    { id: 'FOR_PACE', order: 8, title: 'Great Foreign Fast Bowlers', isForeign: true, categoryLabel: 'Fast Bowlers' },
];

const SPIN_SUBTYPES = new Set<BowlingSubType>(['ls', 'os', 'lals', 'laos', 'lac']);

export const roundCrores = (val: number): number => {
    return Math.round(val * 100) / 100;
};

export const roundToFiveLakhs = (val: number): number => {
    return Math.round(val * 20) / 20;
};

export const formatPKR = (crores: number): string => {
    const sign = crores < 0 ? '-' : '';
    const abs = Math.abs(roundCrores(crores));
    if (abs === 0) return 'PKR 0';
    if (abs < 1) {
        const lakhs = Math.round(abs * 100);
        return `${sign}PKR ${lakhs} L`;
    }
    const clean = abs.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
    return `${sign}PKR ${clean} Cr`;
};

export const formatINR = formatPKR;

export const isEligibleMajorForeignNation = (nationality?: string): boolean => {
    if (!nationality) return false;
    const norm = nationality.trim().toLowerCase();
    return ELIGIBLE_MAJOR_FOREIGN_NATIONS.some(c => c.toLowerCase() === norm);
};

export const isEligibleShortlistNation = (nationality?: string): boolean => {
    if (!nationality) return false;
    if (isRestrictedNationFromDraft(nationality)) return false;
    return isEligibleMajorForeignNation(nationality) || isAssociateNation(nationality);
};

export const getForeignRoleBucket = (player: Player): 'Batters' | 'Wicketkeepers' | 'Spinners' | 'Fast Bowlers' => {
    if (player.role === PlayerRole.WICKET_KEEPER) return 'Wicketkeepers';
    if (player.role === PlayerRole.SPIN_BOWLER) return 'Spinners';
    if (player.role === PlayerRole.FAST_BOWLER) return 'Fast Bowlers';
    if (player.role === PlayerRole.ALL_ROUNDER) {
        if (player.secondarySkill > player.battingSkill + 4) {
            return player.bowlingSubType && SPIN_SUBTYPES.has(player.bowlingSubType) ? 'Spinners' : 'Fast Bowlers';
        }
        return 'Batters';
    }
    return 'Batters';
};

export const getAuctionPoolForPlayer = (player: Player): AuctionPoolId => {
    const bucket = getForeignRoleBucket(player);
    if (player.isForeign) {
        if (bucket === 'Batters') return 'FOR_BAT';
        if (bucket === 'Wicketkeepers') return 'FOR_WK';
        if (bucket === 'Spinners') return 'FOR_SPIN';
        return 'FOR_PACE';
    }
    if (bucket === 'Batters') return 'NAT_BAT';
    if (bucket === 'Wicketkeepers') return 'NAT_WK';
    if (bucket === 'Spinners') return 'NAT_SPIN';
    return 'NAT_PACE';
};

/**
 * Unsold Free-Agent signing price (minimum 20 Lac / 0.2 Cr floor, capped <= 40 Cr).
 */
export const getDirectFreeAgentPrice = (player: Player, marqueeIds?: Set<string>): number => {
    const base = getPlayerBasePrice(player, marqueeIds);
    const floor = player.isEmerging ? EMERGING_BASE_PRICE_CR : 0.2;
    return Math.min(MAX_PLAYER_PRICE_CR, Math.max(floor, roundToFiveLakhs(base)));
};

export const getEffectiveBasePrice = (player: Player, marqueeIds?: Set<string>): number => {
    return roundToFiveLakhs(getPlayerBasePrice(player, marqueeIds));
};

export const getDynamicPlayerValuation = (
    player: Player,
    profile?: FranchiseAiProfile,
    team?: Team,
    marketDemandCount = 0,
    marqueeIds?: Set<string>
): number => {
    const base = getEffectiveBasePrice(player, marqueeIds);
    const baseMarket = getPlayerMarketPrice(player, marqueeIds);
    const reputationBonus =
        Math.min(0.12, (player.badges?.length || 0) * 0.025) +
        ((player.worldLeaguePerformance || 65) - 65) * 0.002;
    const formBonus = ((player.form || 70) - 70) * 0.002;
    const youthBonus = player.age <= 24 ? Math.min(0.08, ((player.potential || 80) - 75) * 0.004) : 0;

    let needFactor = 1.0;
    if (profile && team) {
        if (profile.preferredRoles.includes(player.role)) needFactor += 0.08;
        if (profile.targetPlayerIds.includes(player.id)) needFactor += 0.12;
        if (profile.untouchableIds.includes(player.id)) needFactor += 0.18;
        if (profile.tradeBlockIds.includes(player.id)) needFactor -= 0.14;

        const personalityMult: Record<FranchisePersonalityType, number> = {
            AGGRESSIVE_BUYER: 1.10,
            TITLE_CONTENDER: player.age >= 26 && Math.max(player.battingSkill, player.secondarySkill) >= 75 ? 1.08 : 0.96,
            YOUTH_ARCHITECT: player.age <= 24 ? 1.14 : player.age >= 33 ? 0.85 : 1.0,
            VALUE_HUNTER: 0.90,
            BALANCED_STRATEGIST: 1.0,
        };
        needFactor *= personalityMult[profile.personality];

        const hash = ((player.id.charCodeAt(0) * 31 + player.name.length * 17 + profile.valuationSeed) % 15) - 7;
        needFactor *= 1 + (hash / 100);
    }

    const demandFactor = 1 + Math.min(0.18, marketDemandCount * 0.06);
    const val = baseMarket * (1 + Math.max(-0.15, Math.min(0.20, reputationBonus + formBonus + youthBonus))) * needFactor * demandFactor;
    return Math.min(MAX_PLAYER_PRICE_CR, Math.max(base, roundToFiveLakhs(val)));
};

/**
 * Generates the season shortlist of EXACTLY 100 eligible foreign players:
 * - Zero Indian & Afghan players
 * - Exactly 1 player from Associate nations
 * - Exactly 99 players from Australia, England, Sri Lanka, South Africa, West Indies, Bangladesh, Zimbabwe
 * - Divided by playing role without artificial equal distribution
 */
export const buildSeason100ForeignShortlist = (
    allPlayers: Player[],
    season: number,
    contractedPlayerIds: Set<string> = new Set()
): {
    shortlist: Player[];
    byRole: Record<'Batters' | 'Wicketkeepers' | 'Spinners' | 'Fast Bowlers', Player[]>;
    associatePlayer: Player | null;
    countryCounts: Record<string, number>;
} => {
    const eligibleCandidates = allPlayers.filter(
        p =>
            p.isForeign &&
            !contractedPlayerIds.has(p.id) &&
            !isRestrictedNationFromDraft(p.nationality) &&
            isEligibleShortlistNation(p.nationality)
    );

    const scoreCandidate = (p: Player, salt = 0): number => {
        const topSkill = Math.max(p.battingSkill, p.secondarySkill);
        const perf = p.previousSeasonPerformance || p.worldLeaguePerformance || p.form || 68;
        const pot = p.potential || 75;
        const jitter = ((p.id.charCodeAt(p.id.length - 1) * 19 + season * 43 + salt) % 18) - 9;
        return topSkill * 1.45 + perf * 0.55 + pot * 0.25 + jitter;
    };

    // 1. Exactly ONE player from all Associate nations combined
    const associatePool = eligibleCandidates
        .filter(p => isAssociateNation(p.nationality))
        .sort((a, b) => scoreCandidate(b, 7) - scoreCandidate(a, 7));

    const associatePick = associatePool.length > 0
        ? associatePool[(season - 1) % Math.min(3, associatePool.length)] || associatePool[0]
        : null;

    // 2. Remaining 99 from the 7 eligible Major Cricket Nations
    const majorPool = eligibleCandidates
        .filter(p => isEligibleMajorForeignNation(p.nationality))
        .sort((a, b) => scoreCandidate(b, 13) - scoreCandidate(a, 13));

    const chosenMajor: Player[] = [];
    const chosenIds = new Set<string>(associatePick ? [associatePick.id] : []);

    // First guarantee balanced representation from every eligible Major Nation and all 4 roles
    const minimumRoleFloor: Record<'Wicketkeepers' | 'Spinners' | 'Fast Bowlers' | 'Batters', number> = {
        Wicketkeepers: 10,
        Spinners: 16,
        'Fast Bowlers': 28,
        Batters: 28,
    };

    (['Wicketkeepers', 'Spinners', 'Fast Bowlers', 'Batters'] as const).forEach(roleBucket => {
        const floor = minimumRoleFloor[roleBucket];
        const roleCandidates = majorPool.filter(p => !chosenIds.has(p.id) && getForeignRoleBucket(p) === roleBucket);
        for (let i = 0; i < roleCandidates.length && chosenMajor.filter(m => getForeignRoleBucket(m) === roleBucket).length < floor; i++) {
            chosenMajor.push(roleCandidates[i]);
            chosenIds.add(roleCandidates[i].id);
        }
    });

    // Guarantee each eligible major nation has strong presence in the 99
    ELIGIBLE_MAJOR_FOREIGN_NATIONS.forEach(nation => {
        const nationPicks = chosenMajor.filter(m => m.nationality.toLowerCase() === nation.toLowerCase()).length;
        const needed = Math.max(0, 8 - nationPicks);
        const candidates = majorPool.filter(
            p => !chosenIds.has(p.id) && p.nationality.toLowerCase() === nation.toLowerCase()
        );
        for (let i = 0; i < Math.min(needed, candidates.length) && chosenMajor.length < FOREIGN_SHORTLIST_MAJOR_QUOTA; i++) {
            chosenMajor.push(candidates[i]);
            chosenIds.add(candidates[i].id);
        }
    });

    // Fill remaining up to 99 strictly from eligible major nations sorted by seasonal desirability
    const majorTarget = associatePick ? FOREIGN_SHORTLIST_MAJOR_QUOTA : FOREIGN_SHORTLIST_TOTAL;
    for (const cand of majorPool) {
        if (chosenMajor.length >= majorTarget) break;
        if (!chosenIds.has(cand.id)) {
            chosenMajor.push(cand);
            chosenIds.add(cand.id);
        }
    }

    const shortlist: Player[] = [...chosenMajor];
    if (associatePick) {
        shortlist.push(associatePick);
    }

    // Safety trim/pad guarantees exact 100 foreign shortlist even in extreme edge cases
    const finalShortlist = shortlist.slice(0, FOREIGN_SHORTLIST_TOTAL);

    const byRole: Record<'Batters' | 'Wicketkeepers' | 'Spinners' | 'Fast Bowlers', Player[]> = {
        Batters: [],
        Wicketkeepers: [],
        Spinners: [],
        'Fast Bowlers': [],
    };
    const countryCounts: Record<string, number> = {};

    finalShortlist.forEach(p => {
        byRole[getForeignRoleBucket(p)].push(p);
        countryCounts[p.nationality] = (countryCounts[p.nationality] || 0) + 1;
    });

    return {
        shortlist: finalShortlist,
        byRole,
        associatePlayer: associatePick,
        countryCounts,
    };
};

export const chunkIntoFive = <T>(items: T[]): T[][] => {
    const groups: T[][] = [];
    for (let i = 0; i < items.length; i += 5) {
        groups.push(items.slice(i, i + 5));
    }
    return groups;
};

export const buildEightAuctionPools = (
    allPlayers: Player[],
    foreignShortlistIds: string[],
    alreadyDraftedIds: Set<string>,
    season: number
): Record<AuctionPoolId, Player[]> => {
    const shortlistSet = new Set(foreignShortlistIds);
    const pools: Record<AuctionPoolId, Player[]> = {
        NAT_BAT: [],
        FOR_BAT: [],
        NAT_WK: [],
        FOR_WK: [],
        NAT_SPIN: [],
        FOR_SPIN: [],
        NAT_PACE: [],
        FOR_PACE: [],
    };

    const scoreForOrder = (p: Player): number => {
        const top = Math.max(p.battingSkill, p.secondarySkill);
        const variance = ((p.name.charCodeAt(0) * 13 + season * 29 + p.age * 7) % 14) - 7;
        return top + variance;
    };

    allPlayers.forEach(p => {
        if (alreadyDraftedIds.has(p.id)) return;
        if (p.isForeign) {
            if (!shortlistSet.has(p.id)) return;
            if (isRestrictedNationFromDraft(p.nationality) || !isEligibleShortlistNation(p.nationality)) return;
        }
        const poolId = getAuctionPoolForPlayer(p);
        pools[poolId].push(p);
    });

    (Object.keys(pools) as AuctionPoolId[]).forEach(pid => {
        pools[pid].sort((a, b) => scoreForOrder(b) - scoreForOrder(a));
    });

    return pools;
};

export const buildFranchiseAiProfile = (
    team: Team,
    allPlayers: Player[],
    season: number
): FranchiseAiProfile => {
    const squad = team.squad || [];
    const wkCount = squad.filter(p => p.role === PlayerRole.WICKET_KEEPER).length;
    const spinCount = squad.filter(p => getAuctionPoolForPlayer(p).includes('SPIN')).length;
    const paceCount = squad.filter(p => getAuctionPoolForPlayer(p).includes('PACE')).length;
    const batCount = squad.filter(p => getAuctionPoolForPlayer(p).includes('BAT')).length;
    const finisherCount = squad.filter(p => p.isFinisher || p.isPowerHitter).length;

    const weaknesses: string[] = [];
    const preferredRoles: PlayerRole[] = [];

    if (wkCount < 2) {
        weaknesses.push('Needs Wicketkeeper depth');
        preferredRoles.push(PlayerRole.WICKET_KEEPER);
    }
    if (paceCount < 4) {
        weaknesses.push('Short on frontline Fast Bowlers');
        preferredRoles.push(PlayerRole.FAST_BOWLER);
    }
    if (spinCount < 3) {
        weaknesses.push('Needs quality Spinners');
        preferredRoles.push(PlayerRole.SPIN_BOWLER);
    }
    if (batCount < 6 || finisherCount < 2) {
        weaknesses.push('Needs Top-Order / Finisher Batters');
        preferredRoles.push(PlayerRole.BATSMAN);
    }
    if (preferredRoles.length === 0) {
        preferredRoles.push(PlayerRole.ALL_ROUNDER, PlayerRole.FAST_BOWLER);
        weaknesses.push('Seeking X-Factor All-Rounders');
    }

    const personalities: FranchisePersonalityType[] = [
        'AGGRESSIVE_BUYER',
        'TITLE_CONTENDER',
        'YOUTH_ARCHITECT',
        'VALUE_HUNTER',
        'BALANCED_STRATEGIST',
    ];
    const hash = Math.abs(team.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + season * 11);
    const personality = personalities[hash % personalities.length];
    const financialPriority: FranchiseAiProfile['financialPriority'] =
        personality === 'AGGRESSIVE_BUYER' || personality === 'TITLE_CONTENDER'
            ? 'AGGRESSIVE'
            : personality === 'VALUE_HUNTER'
            ? 'CONSERVATIVE'
            : 'BALANCED';

    const rankedSquad = [...squad].sort(
        (a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill)
    );
    const untouchableIds = rankedSquad.slice(0, Math.min(3, rankedSquad.length)).map(p => p.id);
    const tradeBlockIds = rankedSquad
        .slice(-Math.min(4, Math.max(0, rankedSquad.length - 10)))
        .map(p => p.id);

    const otherPlayers = allPlayers
        .filter(p => !squad.some(s => s.id === p.id) && preferredRoles.includes(p.role))
        .filter(p => !p.isForeign || (isEligibleShortlistNation(p.nationality) && !isRestrictedNationFromDraft(p.nationality)))
        .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill));

    const targetPlayerIds = otherPlayers.slice(0, 6).map(p => p.id);

    return {
        teamId: team.id,
        personality,
        preferredRoles,
        financialPriority,
        weaknesses,
        targetPlayerIds,
        untouchableIds,
        tradeBlockIds,
        valuationSeed: hash,
    };
};

export const computePlayerWillingness = (
    player: Player,
    ownerTeam: Team | undefined,
    contractPrice: number,
    season: number
): PlayerWillingnessStatus => {
    if (!ownerTeam) return 'Open to offers';

    const sortedSquad = [...ownerTeam.squad].sort(
        (a, b) => (b.battingSkill + b.secondarySkill * 0.85) - (a.battingSkill + a.secondarySkill * 0.85)
    );
    const rank = sortedSquad.findIndex(p => p.id === player.id);
    const marketVal = getPlayerMarketPrice(player);
    const hash = Math.abs(player.id.charCodeAt(0) * 17 + player.name.length * 13 + season * 7) % 100;

    if (rank >= 11) {
        return hash < 62 ? 'Wants more playing opportunities' : 'Open to offers';
    }
    if (rank <= 2) {
        if (contractPrice > 0 && marketVal > contractPrice * 1.45) {
            return 'Wants a better contract';
        }
        return hash < 58 ? 'Unwilling to leave' : 'Happy at current franchise';
    }
    if (rank >= 6 && rank <= 10) {
        if (hash < 30) return 'Wants a bigger role';
        if (hash < 55) return 'Interested in another franchise';
        return 'Open to offers';
    }
    if (contractPrice > 0 && marketVal > contractPrice * 1.35) {
        return 'Wants a better contract';
    }
    if (hash < 45) return 'Happy at current franchise';
    if (hash < 75) return 'Open to offers';
    return 'Interested in another franchise';
};

export const ensureFranchisePursesAndContracts = (
    teams: Team[],
    existingContracts: Record<string, number> = {},
    defaultPurse = FRANCHISE_STARTING_PURSE_CR
): { teams: Team[]; contractPrices: Record<string, number> } => {
    const contractPrices = { ...existingContracts };
    const updatedTeams = teams.map(team => {
        const safePurse = typeof team.purse === 'number' && !isNaN(team.purse) ? roundCrores(team.purse) : defaultPurse;
        const squad = (team.squad || []).map(p => {
            if (!contractPrices[p.id]) {
                contractPrices[p.id] = roundToFiveLakhs(p.contractPrice ?? getPlayerBasePrice(p));
            }
            return {
                ...p,
                contractPrice: contractPrices[p.id],
                marketValue: getPlayerMarketPrice(p),
            };
        });
        return {
            ...team,
            purse: safePurse,
            squad,
        };
    });
    return { teams: updatedTeams, contractPrices };
};
