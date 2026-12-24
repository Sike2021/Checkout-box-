import React from 'react';
import { Format, Player, PlayerRole, Team, Match, PlayerStats, Sponsorship, MatchResult, NewsArticle, GameData, Standing, BowlingSubType } from './types';
import { BRANDS, SPONSOR_THRESHOLDS, generateSingleFormatInitialStats, TV_CHANNELS, TOURNAMENT_LOGOS } from './data';
import { EXPANDED_COMMENTARY_BANK, getRandomExpandedLine, CommentaryContext } from './data/commentaryBank';
import { DarkTriquetraEmblem } from './components/ui/DarkTriquetraLoader';
export { getAutomatedWeakness, initializePlayersWithWeaknesses } from './utils/players/playerRegistry';

export type Category = 'The 6ixty' | 'T20' | 'List A' | 'First Class';

export const getFormatsForCategory = (cat: Category): Format[] => {
    switch(cat) {
        case 'The 6ixty': return [Format.T10];
        case 'T20': return [Format.T20];
        case 'List A': return [Format.ODI];
        case 'First Class': return [Format.SHIELD];
        default: return [Format.T10];
    }
};

export const getCategoryForFormat = (format: Format): Category => {
    switch(format) {
        case Format.T10: return 'The 6ixty';
        case Format.T20: return 'T20';
        case Format.ODI: return 'List A';
        case Format.SHIELD: return 'First Class';
        default: return 'The 6ixty';
    }
};

export const resolveMatch = (match: Match, gameData: GameData, format: Format) => {
    let resolvedMatch = { ...match };
    if (resolvedMatch.group !== 'Round-Robin') {
        const standings = gameData.standings[format] || [];
        const getTeamName = (pos: number) => standings.length >= pos ? standings[pos - 1]?.teamName : `TBD`;
        
        const resolvePlaceholder = (placeholder: string): string => {
            if (!placeholder) return 'TBD';
            if (['1st', '2nd', '3rd', '4th', '5th', '6th'].includes(placeholder)) {
                return getTeamName(parseInt(placeholder[0], 10)) || 'TBD';
            }
            if (placeholder.startsWith('SF') || placeholder.startsWith('Playoff') || placeholder.startsWith('P1') || placeholder.startsWith('P2')) {
                let matchNumStr = placeholder.split(' ')[0];
                if (placeholder.includes('Playoff 1')) matchNumStr = 'Playoff 1';
                else if (placeholder.includes('Playoff 2')) matchNumStr = 'Playoff 2';

                const formatResults = gameData.matchResults[format] || [];
                const matchResult = formatResults.find(r => 
                    String(r.matchNumber) === matchNumStr || 
                    String(r.matchNumber) === matchNumStr.replace('Playoff ', 'P') ||
                    (matchNumStr === 'Playoff 1' && String(r.matchNumber) === 'P1') ||
                    (matchNumStr === 'Playoff 2' && String(r.matchNumber) === 'P2')
                );

                if (placeholder.toLowerCase().includes('winner')) {
                    if (matchResult?.winnerId) {
                        return gameData.teams.find(t => t.id === matchResult.winnerId)?.name || 'TBD';
                    }
                    return `Winner of ${matchNumStr}`;
                }
                if (placeholder.toLowerCase().includes('loser') || placeholder.toLowerCase().includes('looser')) {
                    if (matchResult?.loserId) {
                        return gameData.teams.find(t => t.id === matchResult.loserId)?.name || 'TBD';
                    }
                    return `Loser of ${matchNumStr}`;
                }

                if (matchResult?.winnerId) {
                    return gameData.teams.find(t => t.id === matchResult.winnerId)?.name || 'TBD';
                }
            }
            return placeholder;
        };
        resolvedMatch.teamA = resolvePlaceholder(resolvedMatch.teamA);
        resolvedMatch.teamB = resolvePlaceholder(resolvedMatch.teamB);
    }
    return resolvedMatch;
};

export const PITCH_MODIFIERS = {
  "50m Action Track": { [Format.T10]: { runRate: 4.80, wicketChance: 1.15 }, [Format.T20]: { runRate: 4.20, wicketChance: 1.20 }, [Format.ODI]: { runRate: 2.80, wicketChance: 1.10 }, [Format.SHIELD]: { runRate: 1.2, wicketChance: 0.90 }, [Format.WLT20]: { runRate: 4.30, wicketChance: 1.15 }, paceBonus: 0.05, spinBonus: 0, chasePenalty: 1.0, deterioration: 0.01, unpredictability: 0 },
  "Balanced Sporting Pitch": { [Format.T10]: { runRate: 4.20, wicketChance: 1.20 }, [Format.T20]: { runRate: 3.85, wicketChance: 1.20 }, [Format.ODI]: { runRate: 2.45, wicketChance: 1.15 }, [Format.SHIELD]: { runRate: 1.0, wicketChance: 1.0 }, [Format.WLT20]: { runRate: 3.90, wicketChance: 1.20 }, paceBonus: 0, spinBonus: 0, chasePenalty: 1.0, deterioration: 0.02, unpredictability: 0 },
  "Dusty Spinner’s Haven": { [Format.T10]: { runRate: 3.50, wicketChance: 1.35 }, [Format.T20]: { runRate: 3.10, wicketChance: 1.40 }, [Format.ODI]: { runRate: 2.10, wicketChance: 1.25 }, [Format.SHIELD]: { runRate: 0.9, wicketChance: 1.15 }, [Format.WLT20]: { runRate: 3.15, wicketChance: 1.38 }, paceBonus: -0.05, spinBonus: 0.15, chasePenalty: 0.95, deterioration: 0.1, unpredictability: 0.005 },
  "Green Top": { [Format.T10]: { runRate: 3.80, wicketChance: 1.40 }, [Format.T20]: { runRate: 3.30, wicketChance: 1.45 }, [Format.ODI]: { runRate: 2.20, wicketChance: 1.30 }, [Format.SHIELD]: { runRate: 0.85, wicketChance: 1.2 }, [Format.WLT20]: { runRate: 3.35, wicketChance: 1.42 }, paceBonus: 0.15, spinBonus: -0.05, chasePenalty: 1.0, deterioration: 0.05, unpredictability: 0 },
  "Batting Paradise": { [Format.T10]: { runRate: 5.00, wicketChance: 1.00 }, [Format.T20]: { runRate: 4.40, wicketChance: 1.0 }, [Format.ODI]: { runRate: 2.85, wicketChance: 1.0 }, [Format.SHIELD]: { runRate: 1.2, wicketChance: 0.85 }, [Format.WLT20]: { runRate: 4.50, wicketChance: 1.00 }, paceBonus: 0, spinBonus: 0, chasePenalty: 1.0, deterioration: 0, unpredictability: 0 },
  "Dead Slow Track": { [Format.T10]: { runRate: 3.20, wicketChance: 1.30 }, [Format.T20]: { runRate: 2.75, wicketChance: 1.30 }, [Format.ODI]: { runRate: 2.0, wicketChance: 1.20 }, [Format.SHIELD]: { runRate: 0.8, wicketChance: 1.1 }, [Format.WLT20]: { runRate: 2.80, wicketChance: 1.30 }, paceBonus: -0.05, spinBonus: 0.1, chasePenalty: 1.0, deterioration: 0.05, unpredictability: 0 },
  "Cracked Worn Surface": { [Format.T10]: { runRate: 3.60, wicketChance: 1.35 }, [Format.T20]: { runRate: 3.30, wicketChance: 1.40 }, [Format.ODI]: { runRate: 2.20, wicketChance: 1.30 }, [Format.SHIELD]: { runRate: 0.75, wicketChance: 1.25 }, [Format.WLT20]: { runRate: 3.30, wicketChance: 1.40 }, paceBonus: 0.05, spinBonus: 0.1, chasePenalty: 0.98, deterioration: 0.15, unpredictability: 0.015 },
};

export const COMMENTARY_TEMPLATES = {
    '0': [
        "{bowler} to {batsman}, no run, defended solidly back down the pitch.",
        "{bowler} to {batsman}, no run, pushed straight to {fielder} inside the circle.",
        "{bowler} to {batsman}, beaten! Lovely shape and bounce outside off stump through to the keeper.",
        "{bowler} to {batsman}, leaves it alone comfortably outside off.",
        "{bowler} to {batsman}, solid front-foot defense, respects the testing line.",
        "{bowler} to {batsman}, dot ball, turned to midwicket but straight to {fielder}."
    ],
    '1': [
        "{bowler} to {batsman}, 1 run, pushed into the gap at mid-on for a sharp single.",
        "{bowler} to {batsman}, 1 run, worked away off the pads to square leg.",
        "{bowler} to {batsman}, 1 run, guided down towards third man.",
        "{bowler} to {batsman}, 1 run, tapped softly in front of point and they scramble through.",
        "{bowler} to {batsman}, 1 run, driven down to long-off to rotate the strike."
    ],
    '2': [
        "{bowler} to {batsman}, 2 runs, driven cleanly through the covers, excellent running for a brace.",
        "{bowler} to {batsman}, 2 runs, flicked off the hips past midwicket, they sprint back for two.",
        "{bowler} to {batsman}, 2 runs, punched off the back foot into the deep, comfortable double.",
        "{bowler} to {batsman}, 2 runs, clipped through square leg, good call and commitment."
    ],
    '3': [
        "{bowler} to {batsman}, 3 runs, great placement through extra cover! Superb running between the wickets.",
        "{bowler} to {batsman}, 3 runs, stopped just inside the boundary cushion by {fielder}, three runs saved.",
        "{bowler} to {batsman}, 3 runs, timed sweetly past mid-off, outfield slows it down."
    ],
    '4': [
        "{bowler} to {batsman}, FOUR! Glorious cover drive, races away to the boundary fence!",
        "{bowler} to {batsman}, FOUR! Smashed down the ground with tremendous power!",
        "{bowler} to {batsman}, FOUR! Pulled away behind square, one bounce and over the rope!",
        "{bowler} to {batsman}, FOUR! Thick edge but flies past the slips to third man for four!",
        "{bowler} to {batsman}, FOUR! Beautiful timing, bisects the gap between mid-off and extra cover!"
    ],
    '6': [
        "{bowler} to {batsman}, SIX! Smashed into the stands! What an enormous hit!",
        "{bowler} to {batsman}, SIX! Clean strike over long-on! That is into the second tier!",
        "{bowler} to {batsman}, SIX! Maximum! He picks the length early and deposits it into the crowd!",
        "{bowler} to {batsman}, SIX! Magnificent lofted drive over extra cover, pure elegance!",
        "{bowler} to {batsman}, SIX! Pulled with authority way back over deep midwicket!"
    ],
    'bowled': [
        "🎯 CLEAN BOWLED! {bowler} smashes the stumps with an unplayable delivery! {batsman} completely beaten!",
        "🎯 KNOCKED HIM OVER! Timber! {bowler} finds the gap between bat and pad to send off-stump cartwheeling!",
        "🎯 BOWLED 'EM! Absolute peach from {bowler}! Through the defenses and the bails go flying!"
    ],
    'lbw': [
        "💥 LBW APPEAL & GIVEN! {bowler} traps {batsman} right in front of middle and off! Finger goes straight up!",
        "💥 STRUCK ON THE PADS! Huge appeal from {bowler}, umpire raises the finger! Dead in front, {batsman} has to walk!",
        "💥 PLUMB LBW! Rapid delivery skids through and hits the front pad in line with the stumps! OUT!"
    ],
    'caught_keeper': [
        "🧤 EDGED AND TAKEN! Faint tickle off the outside edge, and {keeper} makes no mistake behind the stumps!",
        "🧤 CAUGHT BEHIND! {bowler} finds the edge with late movement, cleanly pouched by {keeper}!",
        "🧤 NICKED TO THE KEEPER! {batsman} pushes at one outside off and gloves it straight to {keeper}!"
    ],
    'caught': [
        "💥 IN THE AIR AND CAUGHT! {batsman} goes for the big hit but picks out {fielder} in the deep!",
        "💥 CAUGHT! Lofted towards the boundary, well judged and safely held by {fielder}!",
        "💥 OUT! Leading edge balloons up and {fielder} settles underneath to take a comfortable catch!"
    ],
    'stumped': [
        "⚡ STUMPED! {batsman} steps down the track, beaten by the turn, and {keeper} whips the bails off in a flash!",
        "⚡ OUT STUMPED! Dragged his back foot out of the crease, brilliant fast hands by {keeper}!"
    ],
    'run_out': [
        "🏃 RUN OUT! Direct hit by {fielder}! {batsman} was scrambling for the single and is caught short!",
        "🏃 MIX-UP AND RUN OUT! Catastrophe between the batters, and {fielder} breaks the stumps at the striker's end!"
    ],
    'Wd': ["{bowler} slips one down leg side, signaled wide by the umpire.", "{bowler} pitches too wide outside the tramline, wide ball called."],
    'Nb': ["{bowler} oversteps the popping crease! No ball called, free hit coming up!"],
};

export const getCommentary = (
    runs: number, 
    isOut: boolean, 
    batterName: string, 
    bowlerName: string, 
    extraType?: string,
    ctx?: CommentaryContext
): string => {
    const fullCtx: CommentaryContext = {
        batsman: batterName,
        bowler: bowlerName,
        runs: runs,
        fielder: ctx?.fielder || 'the fielder',
        keeper: ctx?.keeper || 'the wicketkeeper',
        shotType: ctx?.shotType || 'shot',
        shotZone: ctx?.shotZone || 'the outfield',
        ...ctx
    };

    const formatLine = (line: string): string => {
        return line
            .replace(/{batsman}/g, fullCtx.batsman || batterName)
            .replace(/{bowler}/g, fullCtx.bowler || bowlerName)
            .replace(/{fielder}/g, fullCtx.fielder || 'the fielder')
            .replace(/{keeper}/g, fullCtx.keeper || 'the wicketkeeper')
            .replace(/{shotType}/g, fullCtx.shotType || 'shot')
            .replace(/{shotZone}/g, fullCtx.shotZone || 'the field')
            .replace(/{team}/g, fullCtx.team || 'the team')
            .replace(/{runs}/g, String(fullCtx.runs ?? runs))
            .replace(/{balls}/g, String(fullCtx.balls ?? 1))
            .replace(/{remaining_runs}/g, String(fullCtx.remaining_runs ?? 0))
            .replace(/{remaining_balls}/g, String(fullCtx.remaining_balls ?? 0))
            .replace(/{rate}/g, String(fullCtx.rate ?? '0.00'));
    };

    if (isOut) {
        const dType = fullCtx.dismissalType || 'caught';
        const specificTemplates = (COMMENTARY_TEMPLATES as any)[dType];
        if (specificTemplates && specificTemplates.length > 0) {
            return formatLine(specificTemplates[Math.floor(Math.random() * specificTemplates.length)]);
        }
        return formatLine(`💥 OUT! {batsman} is dismissed by {bowler}!`);
    }

    if (extraType === 'Wd') return formatLine(COMMENTARY_TEMPLATES['Wd'][Math.floor(Math.random() * COMMENTARY_TEMPLATES['Wd'].length)]);
    if (extraType === 'Nb') return formatLine(COMMENTARY_TEMPLATES['Nb'][Math.floor(Math.random() * COMMENTARY_TEMPLATES['Nb'].length)]);

    // Check for Milestones in context ONLY on the milestone ball
    if (fullCtx.isMilestoneHundred) {
        return getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.milestones.hundred, fullCtx);
    }
    if (fullCtx.isMilestoneFifty) {
        return getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.milestones.fifty, fullCtx);
    }

    // Boundaries MUST ALWAYS get genuine boundary commentary!
    if (runs === 4) {
        if (Math.random() < 0.5) {
            return getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.boundaries.single_four, fullCtx);
        }
        return formatLine(COMMENTARY_TEMPLATES['4'][Math.floor(Math.random() * COMMENTARY_TEMPLATES['4'].length)]);
    } else if (runs === 6) {
        if (Math.random() < 0.5) {
            return getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.boundaries.single_six, fullCtx);
        }
        return formatLine(COMMENTARY_TEMPLATES['6'][Math.floor(Math.random() * COMMENTARY_TEMPLATES['6'].length)]);
    }

    // Match Situations ONLY for non-boundary balls (dots and singles) when chasing in second innings
    if (
        runs < 4 &&
        fullCtx.remaining_runs !== undefined && 
        fullCtx.remaining_balls !== undefined && 
        fullCtx.remaining_balls <= 36 && 
        fullCtx.remaining_balls > 0 &&
        Math.random() < 0.25
    ) {
        const reqRate = Number(((fullCtx.remaining_runs / fullCtx.remaining_balls) * 6).toFixed(2));
        fullCtx.rate = reqRate;
        if (reqRate >= 11 && runs === 0) {
            return getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.match_situation.required_run_rate_high, fullCtx);
        } else if (reqRate <= 5.5) {
            return getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.match_situation.required_run_rate_low, fullCtx);
        } else {
            return getRandomExpandedLine(EXPANDED_COMMENTARY_BANK.match_situation.remaining_target, fullCtx);
        }
    }

    const key = runs > 6 ? '6' : runs.toString() as keyof typeof COMMENTARY_TEMPLATES;
    const templates = COMMENTARY_TEMPLATES[key] || COMMENTARY_TEMPLATES['0'];
    return formatLine(templates[Math.floor(Math.random() * templates.length)]);
};

export const getRoleColor = (role: PlayerRole) => {
  switch (role) {
    case PlayerRole.BATSMAN: return 'text-blue-500 dark:text-blue-400';
    case PlayerRole.WICKET_KEEPER: return 'text-green-600 dark:text-green-400';
    case PlayerRole.ALL_ROUNDER: return 'text-yellow-600 dark:text-yellow-400';
    case PlayerRole.SPIN_BOWLER: return 'text-purple-600 dark:text-purple-400';
    case PlayerRole.FAST_BOWLER: return 'text-red-600 dark:text-red-400';
    default: return 'text-gray-500 dark:text-gray-400';
  }
};

export const getRoleFullName = (role: PlayerRole) => {
    switch (role) {
        case PlayerRole.BATSMAN: return 'Batsman';
        case PlayerRole.WICKET_KEEPER: return 'Wicket-Keeper';
        case PlayerRole.ALL_ROUNDER: return 'All-Rounder';
        case PlayerRole.SPIN_BOWLER: return 'Spin Bowler';
        case PlayerRole.FAST_BOWLER: return 'Bowler';
        default: return 'Player';
    }
};

export const getBattingStyleLabel = (style: string) => {
    switch (style) {
        case 'A': return 'Aggressive';
        case 'D': return 'Defensive';
        case 'N': return 'Balanced';
        case 'NA': return 'N/A';
        default: return style;
    }
};

export const BATTING_STYLE_OPTIONS = ['A', 'D', 'N', 'NA'];

export const formatOvers = (balls: number) => {
    const overs = Math.floor(balls / 6);
    const remainingBalls = balls % 6;
    return `${overs}.${remainingBalls}`;
}

export const getPlayerById = (id: string, allPlayers: Player[]) => {
    const player = allPlayers.find(p => p.id === id);
    if (!player) {
      return { id: 'unknown', name: 'Unknown Player', role: PlayerRole.BATSMAN, battingSkill: 30, secondarySkill: 30, style: 'N' } as any as Player;
    }
    return player;
};

/**
 * Returns the maximum foreign / overseas players allowed in the Playing XI for a format:
 * - The Sixty (T10): 5 foreign players
 * - T20 (T20 League, World League): 4 foreign players
 * - FC (First Class / Shield) and One-Day (ODI / List A): 3 foreign players
 */
export const getMaxForeignPlayersForFormat = (format?: Format | string | null): number => {
    if (!format) return 4;
    const str = String(format);
    if (str === Format.T10 || str.includes('6ixty') || str.includes('Sixty') || str.includes('T10')) {
        return 5;
    }
    if (str === Format.T20 || str === Format.WLT20 || str.includes('T20')) {
        return 4;
    }
    if (str === Format.SHIELD || str === Format.ODI || str.includes('Shield') || str.includes('First-Class') || str.includes('One-Day') || str.includes('ODI') || str.includes('List')) {
        return 3;
    }
    return 4;
};

export const generateAutoXI = (squad: Player[], format: Format) => {
    const activeSquad = squad.filter(p => !p.injury).length >= 11 ? squad.filter(p => !p.injury) : squad;
    const selectedIds = new Set<string>();
    let foreignInXI = 0;
    let emergingInXI = 0;
    const maxForeignAllowed = getMaxForeignPlayersForFormat(format);
    const maxEmergingAllowed = 1;

    const isTestOrOdi = format.includes('First-Class') || format.includes('Shield') || format.includes('One-Day') || format.includes('ODI');

    // Evaluates batter suitability based on format (Test batters with defensive/anchor technique for FC/ODI, aggressive dashers for T20/T10)
    const getFormatBattingValue = (p: Player): number => {
        let val = p.battingSkill;
        if (isTestOrOdi) {
            if (p.style === 'D') val += 18;
            if (p.style === 'N') val += 10;
            if (p.style === 'A') val -= 6;
        } else {
            if (p.style === 'A' || p.style === 'NA') val += 15;
            if (p.isPowerHitter) val += 12;
            if (p.isFinisher) val += 8;
            if (p.style === 'D') val -= 8;
        }
        return val;
    };

    const tryAdd = (p: Player): boolean => {
        if (!p || selectedIds.has(p.id)) return false;
        if (p.isForeign && foreignInXI >= maxForeignAllowed) return false;
        if (p.isEmerging && emergingInXI >= maxEmergingAllowed) return false;
        selectedIds.add(p.id);
        if (p.isForeign) foreignInXI++;
        if (p.isEmerging) emergingInXI++;
        return true;
    };

    // 1. Pick 2 Openers (#1 and #2)
    const openersList = activeSquad
        .filter(p => p.isOpener || p.role === PlayerRole.BATSMAN)
        .sort((a, b) => {
            const scoreA = (a.isOpener ? 20 : 0) + getFormatBattingValue(a);
            const scoreB = (b.isOpener ? 20 : 0) + getFormatBattingValue(b);
            return scoreB - scoreA;
        });

    const pos1 = openersList.find(p => tryAdd(p));
    const pos2 = openersList.find(p => tryAdd(p));

    // 2. Pick 1 Wicketkeeper (WK) guaranteed in XI
    const wkList = activeSquad.filter(p => p.role === PlayerRole.WICKET_KEEPER).sort((a, b) => getFormatBattingValue(b) - getFormatBattingValue(a));
    let selectedWK = wkList.find(p => !selectedIds.has(p.id) && (!p.isForeign || foreignInXI < maxForeignAllowed));
    if (!selectedWK && wkList.length > 0) {
        selectedWK = wkList[0]; // fallback
    }
    if (selectedWK) tryAdd(selectedWK);

    // 3. Top Batters: Fill remaining slots among positions #3, #4, #5
    const topBattersPool = activeSquad
        .filter(p => (p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER) && !selectedIds.has(p.id))
        .sort((a, b) => getFormatBattingValue(b) - getFormatBattingValue(a));

    const topBattersInXI: Player[] = [];
    if (pos1) topBattersInXI.push(pos1);
    if (pos2) topBattersInXI.push(pos2);
    if (selectedWK && !topBattersInXI.includes(selectedWK)) {
        topBattersInXI.push(selectedWK);
    }

    const minTopBatters = isTestOrOdi ? 6 : 5;
    while (topBattersInXI.length < minTopBatters && topBattersPool.length > 0) {
        const nextB = topBattersPool.shift();
        if (nextB && tryAdd(nextB)) {
            topBattersInXI.push(nextB);
        }
    }

    // 4. All-Rounders: 1 to 3 All-rounders (AR)
    const arPool = activeSquad
        .filter(p => p.role === PlayerRole.ALL_ROUNDER && !selectedIds.has(p.id))
        .sort((a, b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill));

    const selectedARs: Player[] = [];
    for (const ar of arPool) {
        if (selectedARs.length >= 2) break;
        if (tryAdd(ar)) {
            selectedARs.push(ar);
        }
    }

    // 5. Bowlers: 3 to 4 Specialist Bowlers (Pace & Spin mix)
    const bowlerPool = activeSquad
        .filter(p => (p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER) && !selectedIds.has(p.id))
        .sort((a, b) => {
            let sA = a.secondarySkill;
            let sB = b.secondarySkill;
            if (!isTestOrOdi && a.isDeathBowler) sA += 8;
            if (!isTestOrOdi && b.isDeathBowler) sB += 8;
            return sB - sA;
        });

    const selectedBowlers: Player[] = [];
    for (const bowl of bowlerPool) {
        if (selectedBowlers.length >= 4) break;
        if (tryAdd(bowl)) {
            selectedBowlers.push(bowl);
        }
    }

    // 6. Fill remaining slots to reach exactly 11 players if needed
    if (selectedIds.size < 11) {
        const fillPool = activeSquad
            .filter(p => !selectedIds.has(p.id))
            .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill));

        for (const p of fillPool) {
            if (selectedIds.size >= 11) break;
            tryAdd(p);
        }
    }

    // Combine all selected players without duplicates
    const allXI = activeSquad.filter(p => selectedIds.has(p.id));

    const selectedOrdered: Player[] = [];
    const addedIds = new Set<string>();

    const addUnique = (p: Player) => {
        if (p && !addedIds.has(p.id)) {
            addedIds.add(p.id);
            selectedOrdered.push(p);
        }
    };

    // 1-2: Openers
    const finalOpeners = allXI.filter(p => p === pos1 || p === pos2 || p.isOpener).slice(0, 2);
    finalOpeners.forEach(addUnique);

    // 3-5: Specialist Batters & WK
    const finalBattersAndWK = allXI
        .filter(p => (p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER) && !addedIds.has(p.id))
        .sort((a, b) => getFormatBattingValue(b) - getFormatBattingValue(a));
    finalBattersAndWK.forEach(addUnique);

    // 6-7: All-Rounders
    const finalARs = allXI
        .filter(p => p.role === PlayerRole.ALL_ROUNDER && !addedIds.has(p.id))
        .sort((a, b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill));
    finalARs.forEach(addUnique);

    // 8-11: Bowlers
    const finalBowlers = allXI
        .filter(p => (p.role === PlayerRole.FAST_BOWLER || p.role === PlayerRole.SPIN_BOWLER) && !addedIds.has(p.id))
        .sort((a, b) => b.secondarySkill - a.secondarySkill);
    finalBowlers.forEach(addUnique);

    // Any remaining selected players in allXI not yet added
    allXI.filter(p => !addedIds.has(p.id)).forEach(addUnique);

    return selectedOrdered.slice(0, 11);
};

export const getBatterTier = (battingSkill: number) => {
    if (battingSkill >= 80) return 'tier1';
    if (battingSkill >= 65) return 'tier2';
    if (battingSkill >= 50) return 'tier3';
    if (battingSkill >= 30) return 'tier4';
    return 'tier5';
};

const T20_PROFILES = {
    tier1: { NA: { avg: 40, sr: 135 }, N: { avg: 40, sr: 125 }, D: { avg: 30, sr: 110 }, A: { avg: 25, sr: 155 } },
    tier2: { NA: { avg: 32, sr: 125 }, N: { avg: 32, sr: 115 }, D: { avg: 25, sr: 100 }, A: { avg: 22, sr: 140 } },
    tier3: { NA: { avg: 25, sr: 115 }, N: { avg: 25, sr: 105 }, D: { avg: 20, sr: 95 }, A: { avg: 18, sr: 125 } },
    tier4: { NA: { avg: 18, sr: 100 }, N: { avg: 18, sr: 90 }, D: { avg: 15, sr: 85 }, A: { avg: 15, sr: 110 } },
    tier5: { NA: { avg: 12, sr: 85 }, N: { avg: 12, sr: 80 }, D: { avg: 10, sr: 70 }, A: { avg: 10, sr: 95 } },
};
const ODI_PROFILES = {
    tier1: { NA: { avg: 45, sr: 95 }, N: { avg: 45, sr: 90 }, D: { avg: 40, sr: 80 }, A: { avg: 35, sr: 105 } },
    tier2: { NA: { avg: 38, sr: 90 }, N: { avg: 38, sr: 85 }, D: { avg: 32, sr: 75 }, A: { avg: 28, sr: 100 } },
    tier3: { NA: { avg: 30, sr: 85 }, N: { avg: 30, sr: 80 }, D: { avg: 25, sr: 70 }, A: { avg: 22, sr: 90 } },
    tier4: { NA: { avg: 22, sr: 75 }, N: { avg: 22, sr: 70 }, D: { avg: 18, sr: 65 }, A: { avg: 16, sr: 85 } },
    tier5: { NA: { avg: 15, sr: 70 }, N: { avg: 15, sr: 65 }, D: { avg: 12, sr: 60 }, A: { avg: 12, sr: 75 } },
};
const FC_PROFILES = {
    tier1: { NA: { avg: 45, sr: 55 }, N: { avg: 45, sr: 50 }, D: { avg: 48, sr: 45 }, A: { avg: 40, sr: 65 } },
    tier2: { NA: { avg: 38, sr: 50 }, N: { avg: 38, sr: 45 }, D: { avg: 40, sr: 40 }, A: { avg: 32, sr: 60 } },
    tier3: { NA: { avg: 30, sr: 45 }, N: { avg: 30, sr: 40 }, D: { avg: 32, sr: 38 }, A: { avg: 25, sr: 55 } },
    tier4: { NA: { avg: 22, sr: 40 }, N: { avg: 22, sr: 38 }, D: { avg: 25, sr: 35 }, A: { avg: 18, sr: 48 } },
    tier5: { NA: { avg: 15, sr: 35 }, N: { avg: 15, sr: 32 }, D: { avg: 18, sr: 30 }, A: { avg: 12, sr: 40 } },
};

export const getBattingProfilesForFormat = (format?: string | Format) => {
    if (!format) return T20_PROFILES;
    const fStr = String(format).toLowerCase();
    if (format === Format.ODI || fStr.includes('odi') || fStr.includes('one-day') || fStr.includes('cup') || fStr.includes('50')) {
        return ODI_PROFILES;
    }
    if (format === Format.SHIELD || fStr.includes('shield') || fStr.includes('first-class') || fStr.includes('fc') || fStr.includes('test')) {
        return FC_PROFILES;
    }
    return T20_PROFILES;
};

const rawBattingProfiles: Record<string, typeof T20_PROFILES> = {
  [Format.T10]: T20_PROFILES,
  [Format.T20]: T20_PROFILES,
  [Format.ODI]: ODI_PROFILES,
  [Format.SHIELD]: FC_PROFILES,
  [Format.WLT20]: T20_PROFILES,
  'T10': T20_PROFILES,
  'T20': T20_PROFILES,
  'ODI': ODI_PROFILES,
  'SHIELD': FC_PROFILES,
  'World League': T20_PROFILES,
  'Champions League': T20_PROFILES,
};

export const BATTING_PROFILES = new Proxy(rawBattingProfiles, {
    get(target, prop: string) {
        if (prop in target) {
            return target[prop];
        }
        return getBattingProfilesForFormat(prop);
    }
});

export const getBatterProfile = (format: string | Format | undefined, tier: string = 'tier3', style: string = 'N') => {
    const formatProfiles = getBattingProfilesForFormat(format);
    const tierProfile = (formatProfiles as any)[tier] || (formatProfiles as any)['tier3'] || T20_PROFILES.tier3;
    return tierProfile[style] || tierProfile['N'] || tierProfile['NA'] || tierProfile['D'] || tierProfile['A'] || { avg: 30, sr: 120 };
};

export const LoadingSpinner = ({ compact = false, label }: { compact?: boolean; label?: string } = {}) =>
    React.createElement(
        "div",
        {
            className: "flex flex-col justify-center items-center gap-2.5 h-full w-full",
            role: "status",
            "aria-label": label || "Loading",
        },
        React.createElement(DarkTriquetraEmblem, { size: compact ? 74 : 124 }),
        label
            ? React.createElement(
                  "span",
                  { className: "font-broadcast text-xs uppercase tracking-[0.22em] text-red-100/85" },
                  label
              )
            : null,
        React.createElement("span", { className: "sr-only" }, label || "Loading...")
    );

export const aggregateStats = (player: Player, formats: Format[]): PlayerStats => {
    const total = generateSingleFormatInitialStats();
    formats.forEach(f => {
        const s = player.stats[f];
        if (s) {
            total.matches += s.matches;
            total.runs += s.runs;
            total.ballsFaced += s.ballsFaced;
            total.dismissals += s.dismissals;
            if (s.highestScore > total.highestScore) total.highestScore = s.highestScore;
            total.hundreds += s.hundreds;
            total.fifties += s.fifties;
            total.thirties += s.thirties;
            total.fours += s.fours;
            total.sixes += s.sixes;
            if (s.fastestFifty > 0 && (total.fastestFifty === 0 || s.fastestFifty < total.fastestFifty)) total.fastestFifty = s.fastestFifty;
            if (s.fastestHundred > 0 && (total.fastestHundred === 0 || s.fastestHundred < total.fastestHundred)) total.fastestHundred = s.fastestHundred;
            total.wickets += s.wickets;
            total.ballsBowled += s.ballsBowled;
            total.runsConceded += s.runsConceded;
            total.threeWicketHauls += s.threeWicketHauls;
            total.fiveWicketHauls += s.fiveWicketHauls;
            total.catches += s.catches;
            total.runOuts += s.runOuts;
            total.manOfTheMatchAwards += s.manOfTheMatchAwards;
            if (s.bestBowlingWickets > total.bestBowlingWickets || (s.bestBowlingWickets === total.bestBowlingWickets && s.bestBowlingRuns < total.bestBowlingRuns)) {
                total.bestBowlingWickets = s.bestBowlingWickets;
                total.bestBowlingRuns = s.bestBowlingRuns;
                total.bestBowling = s.bestBowling;
            }

            // Aggregate phase-wise stats safely
            if (s.phaseStats && total.phaseStats) {
                const tpb = total.phaseStats.batting;
                const spb = s.phaseStats.batting;
                tpb.pp.runs += spb.pp?.runs || 0;
                tpb.pp.balls += spb.pp?.balls || 0;
                tpb.pp.dismissals += spb.pp?.dismissals || 0;
                tpb.mo.runs += spb.mo?.runs || 0;
                tpb.mo.balls += spb.mo?.balls || 0;
                tpb.mo.dismissals += spb.mo?.dismissals || 0;
                tpb.do.runs += spb.do?.runs || 0;
                tpb.do.balls += spb.do?.balls || 0;
                tpb.do.dismissals += spb.do?.dismissals || 0;

                const tpw = total.phaseStats.bowling;
                const spw = s.phaseStats.bowling;
                tpw.pp.wickets += spw.pp?.wickets || 0;
                tpw.pp.runsConceded += spw.pp?.runsConceded || 0;
                tpw.pp.ballsBowled += spw.pp?.ballsBowled || 0;
                tpw.mo.wickets += spw.mo?.wickets || 0;
                tpw.mo.runsConceded += spw.mo?.runsConceded || 0;
                tpw.mo.ballsBowled += spw.mo?.ballsBowled || 0;
                tpw.do.wickets += spw.do?.wickets || 0;
                tpw.do.runsConceded += spw.do?.runsConceded || 0;
                tpw.do.ballsBowled += spw.do?.ballsBowled || 0;
            }

            // Aggregate batting position-wise stats safely
            if (s.positionStats && total.positionStats) {
                for (let pos = 1; pos <= 11; pos++) {
                    const tpos = total.positionStats[pos];
                    const spos = s.positionStats[pos];
                    if (spos && tpos) {
                        tpos.innings += spos.innings || 0;
                        tpos.runs += spos.runs || 0;
                        tpos.balls += spos.balls || 0;
                        tpos.dismissals += spos.dismissals || 0;
                        tpos.thirties += spos.thirties || 0;
                        tpos.fifties += spos.fifties || 0;
                        tpos.hundreds += spos.hundreds || 0;
                    }
                }
            }
        }
    });
    total.average = total.dismissals > 0 ? total.runs / total.dismissals : total.runs;
    total.strikeRate = total.ballsFaced > 0 ? (total.runs / total.ballsFaced) * 100 : 0;
    total.bowlingAverage = total.wickets > 0 ? total.runsConceded / total.wickets : 0; 
    total.economy = total.ballsBowled > 0 ? (total.runsConceded / total.ballsBowled) * 6 : 0;
    return total;
};

export const calculatePopularityPoints = (result: MatchResult, format: Format, userTeamId: string): number => {
    let points = 0;
    const userInnings = [result.firstInning, result.secondInning, result.thirdInning, result.fourthInning].filter(i => i?.teamId === userTeamId);
    userInnings.forEach(ing => { if (ing && ing.score >= 200) points += 1; });
    if (result.winnerId === userTeamId) points += 2;
    return points;
};

export const getFormatDateRange = (format: Format, season: number = 1) => {
    const isOdd = season % 2 !== 0;
    const year = 2026 + (season - 1);

    if (isOdd) {
        switch (format) {
            case Format.T10: return { start: new Date(year, 3, 1), end: new Date(year, 3, 20) }; // 1 April - 20 April
            case Format.T20: return { start: new Date(year, 4, 8), end: new Date(year, 5, 15) }; // 8 May - 15 June
            case Format.ODI: return { start: new Date(year, 5, 25), end: new Date(year, 6, 30) }; // 25 June - 30 July
            case Format.SHIELD: return { start: new Date(year, 7, 3), end: new Date(year, 8, 30) }; // 3 August - 30 September
            case Format.WLT20: return { start: new Date(year, 9, 1), end: new Date(year, 9, 25) }; // 1 October - 25 October
            default: return { start: new Date(year, 3, 1), end: new Date(year, 3, 20) };
        }
    } else {
        switch (format) {
            case Format.T10: return { start: new Date(year, 9, 10), end: new Date(year, 9, 30) }; // 10 October - 30 October
            case Format.T20: return { start: new Date(year, 10, 6), end: new Date(year, 11, 15) }; // 6 November - 15 December
            case Format.ODI: return { start: new Date(year, 11, 25), end: new Date(year + 1, 1, 1) }; // 25 December - 1 February
            case Format.SHIELD: return { start: new Date(year + 1, 1, 5), end: new Date(year + 1, 2, 30) }; // 5 February - 30 March
            case Format.WLT20: return { start: new Date(year + 1, 3, 1), end: new Date(year + 1, 3, 25) }; // 1 April - 25 April
            default: return { start: new Date(year, 9, 10), end: new Date(year, 9, 30) };
        }
    }
};

export const generateLeagueSchedule = (teams: Team[], format: Format, doubleRoundRobin: boolean = true, season: number = 1): Match[] => {
    const matches: Match[] = [];
    if (teams.length < 2) return [];

    let matchCounter = 1;

    if (format === Format.T10) {
        // Specific fixture order for The 6ixty
        const findTeam = (name: string) => teams.find(t => t.name.toLowerCase() === name.toLowerCase());
        const kings = findTeam('Kings');
        const sixers = findTeam('Sixers');
        const hawks = findTeam('Hawks');
        const eagles = findTeam('Eagles');
        const stars = findTeam('Stars');
        const gladiators = findTeam('Gladiators');
        const knights = findTeam('Knights');
        const lions = findTeam('Lions');

        const scheduledPairs = new Set<string>();
        const addPair = (tA?: Team, tB?: Team) => {
            if (!tA || !tB) return;
            const key1 = `${tA.id}-${tB.id}`;
            const key2 = `${tB.id}-${tA.id}`;
            if (scheduledPairs.has(key1) || scheduledPairs.has(key2)) return;
            scheduledPairs.add(key1);
            matches.push({ matchNumber: matchCounter++, teamA: tA.name, teamAId: tA.id, vs: 'vs', teamB: tB.name, teamBId: tB.id, date: `Match Day ${matches.length + 1}`, group: 'Round-Robin' });
        };

        // Priority requested fixtures
        addPair(kings, sixers);
        addPair(hawks, eagles);
        addPair(stars, gladiators);
        addPair(knights, lions);

        // Add remaining pairs for all teams so each team plays each other
        for (let i = 0; i < teams.length; i++) {
            for (let j = i + 1; j < teams.length; j++) {
                addPair(teams[i], teams[j]);
            }
        }

        // Knockouts for The 6ixty with 8 teams
        if (teams.length >= 4) {
            matches.push({ matchNumber: 'SF1', teamA: '1st', vs: 'vs', teamB: '4th', date: 'Semi-Final Day', group: 'Semi-Finals' });
            matches.push({ matchNumber: 'SF2', teamA: '2nd', vs: 'vs', teamB: '3rd', date: 'Semi-Final Day', group: 'Semi-Finals' });
            matches.push({ matchNumber: 'Final', teamA: 'SF1 Winner', vs: 'vs', teamB: 'SF2 Winner', date: 'Finals Day', group: 'Final' });
        } else {
            matches.push({ matchNumber: 'Final', teamA: '1st', vs: 'vs', teamB: '2nd', date: 'Finals Day', group: 'Final' });
        }
    } else {
        // Basic round-robin pairs for other formats
        const pairs: [Team, Team][] = [];
        for(let i=0; i<teams.length; i++) {
            for(let j=i+1; j<teams.length; j++) {
                pairs.push([teams[i], teams[j]]);
            }
        }

        pairs.forEach(([tA, tB]) => {
            matches.push({ matchNumber: matchCounter++, teamA: tA.name, teamAId: tA.id, vs: 'vs', teamB: tB.name, teamBId: tB.id, date: `Match Day ${matchCounter}`, group: 'Round-Robin' });
        });

        if (doubleRoundRobin) {
            pairs.forEach(([tA, tB]) => {
                matches.push({ matchNumber: matchCounter++, teamA: tB.name, teamAId: tB.id, vs: 'vs', teamB: tA.name, teamBId: tA.id, date: `Match Day ${matchCounter}`, group: 'Round-Robin' });
            });
        }

        // Add knockouts
        if (teams.length >= 4) {
            matches.push({ matchNumber: 'SF1', teamA: '1st', vs: 'vs', teamB: '4th', date: 'Semi-Final Day', group: 'Semi-Finals' });
            matches.push({ matchNumber: 'SF2', teamA: '2nd', vs: 'vs', teamB: '3rd', date: 'Semi-Final Day', group: 'Semi-Finals' });
            matches.push({ matchNumber: 'Final', teamA: 'SF1 Winner', vs: 'vs', teamB: 'SF2 Winner', date: 'Finals Day', group: 'Final' });
        } else if (teams.length >= 2) {
            matches.push({ matchNumber: 'Final', teamA: '1st', vs: 'vs', teamB: '2nd', date: 'Finals Day', group: 'Final' });
        }
    }

    // Interpolate calendar dates based on season schedule specification
    const { start, end } = getFormatDateRange(format, season);
    const totalMatches = matches.length;
    matches.forEach((m, idx) => {
        const fraction = totalMatches > 1 ? idx / (totalMatches - 1) : 0;
        const matchTime = start.getTime() + fraction * (end.getTime() - start.getTime());
        const matchDate = new Date(matchTime);
        m.date = matchDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    });

    return matches;
};

export const restartTournament = (gameData: GameData, formatToRestart: Format | 'ALL'): GameData => {
    const isDoubleRoundRobin = gameData.settings?.isDoubleRoundRobin ?? true;
    
    const initialStandings = (teams: Team[]) => teams.map(team => ({ 
        teamId: team.id, 
        teamName: team.name, 
        played: 0, 
        won: 0, 
        lost: 0, 
        drawn: 0, 
        points: 0, 
        netRunRate: 0, 
        runsFor: 0, 
        runsAgainst: 0 
    }));

    const formatsToReset: Format[] = formatToRestart === 'ALL' 
        ? [Format.T10, Format.T20, Format.ODI, Format.SHIELD, Format.WLT20] 
        : [formatToRestart];

    const updatedSchedule = { ...gameData.schedule };
    const updatedMatchIndex = { ...gameData.currentMatchIndex };
    const updatedStandings = { ...gameData.standings };
    const updatedMatchResults = { ...gameData.matchResults };

    formatsToReset.forEach(f => {
        updatedSchedule[f] = generateLeagueSchedule(gameData.teams, f, isDoubleRoundRobin, gameData.currentSeason);
        updatedMatchIndex[f] = 0;
        updatedStandings[f] = initialStandings(gameData.teams);
        updatedMatchResults[f] = [];
    });

    let newActiveMatch = gameData.activeMatch;
    if (newActiveMatch) {
        newActiveMatch = null;
    }

    // Filter out awards history for reset formats in the current season so end of season can trigger again
    const updatedAwards = (gameData.awardsHistory || []).filter(a => {
        if (a.season === gameData.currentSeason) {
            if (formatToRestart === 'ALL' || a.format === formatToRestart) {
                return false;
            }
        }
        return true;
    });

    const targetFormat = formatToRestart === 'ALL' ? gameData.currentFormat : formatToRestart;

    return {
        ...gameData,
        currentFormat: targetFormat,
        schedule: updatedSchedule,
        currentMatchIndex: updatedMatchIndex,
        standings: updatedStandings,
        matchResults: updatedMatchResults,
        activeMatch: newActiveMatch,
        awardsHistory: updatedAwards,
    };
};

export const negotiateSponsorships = (popularity: number): Record<Format, Sponsorship> => {
    const newSponsorships: any = {};
    Object.values(Format).forEach(f => {
        newSponsorships[f] = { sponsorName: BRANDS[0].name, tournamentName: "Cup", logoColor: "text-teal-500", tournamentLogo: TOURNAMENT_LOGOS[0].svg, tvChannel: TV_CHANNELS[0].name, tvLogo: TV_CHANNELS[0].logo };
    });
    return newSponsorships;
};

export const generateMatchNews = (result: MatchResult, format: string, sponsorship: Sponsorship): NewsArticle => ({
    id: `news-${(Date.now())}`, headline: `Match Result: ${result.summary}`, date: new Date().toLocaleDateString(), excerpt: result.summary, content: result.summary, type: 'match'
});

export const generatePreMatchNews = (match: Match, gameData: GameData): NewsArticle => ({
    id: `news-pre-${(Date.now())}`, headline: `Upcoming: ${match.teamA} vs ${match.teamB}`, date: new Date().toLocaleDateString(), excerpt: "Pre-match preview.", content: "Full preview content.", type: 'match'
});

export interface PlayerRanking {
    player: Player;
    points: number;
    teamName: string;
}

export const calculatePlayerRankings = (players: Player[], format: Format, teams: Team[]) => {
    const scoredPlayers = players.map(p => ({ player: p, points: p.stats[format]?.runs || 0, teamName: "Team" }));
    return { batters: scoredPlayers, bowlers: scoredPlayers, allRounders: scoredPlayers };
};

export const MAX_PLAYER_PRICE_CR = 40;
export const MARQUEE_MAX_PLAYERS = 4;

export type AuctionBaseTierId = 'MARQUEE' | 'PLATINUM' | 'GOLD' | 'SILVER' | 'BRONZE' | 'EMERGING';

export interface AuctionBaseTierInfo {
    tier: AuctionBaseTierId;
    label: string;
    basePriceCr: number;
    ovr: number;
}

const getPlayerOvr = (player: Player): number =>
    Math.max(player.battingSkill || 0, player.secondarySkill || 0);

/**
 * Strictly caps Marquee 5 Cr status to only the top 3-4 players (max 4) with OVR >= 90.
 * All remaining players >= 90 OVR fall into Platinum (2 Cr).
 */
export const computeMarqueePlayerIds = (
    allPlayers: Player[],
    maxCount = MARQUEE_MAX_PLAYERS
): Set<string> => {
    const candidates = (allPlayers || [])
        .filter(p => getPlayerOvr(p) >= 90)
        .sort((a, b) => {
            const ovrDiff = getPlayerOvr(b) - getPlayerOvr(a);
            if (ovrDiff !== 0) return ovrDiff;
            const totalDiff = (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill);
            if (totalDiff !== 0) return totalDiff;
            const perfDiff = (b.previousSeasonPerformance || 0) - (a.previousSeasonPerformance || 0);
            if (perfDiff !== 0) return perfDiff;
            return a.id.localeCompare(b.id);
        });
    return new Set(candidates.slice(0, maxCount).map(p => p.id));
};

/**
 * Fixed OVR-based Mega Auction Base Price Tiers.
 * NEVER reads last season's contractPrice or prior auction price so basePrice resets cleanly every season.
 */
export const getAuctionBaseTier = (
    player: Player,
    marqueeIds?: Set<string>
): AuctionBaseTierInfo => {
    const ovr = getPlayerOvr(player);
    if (player.isEmerging) {
        return { tier: 'EMERGING', label: 'Emerging', basePriceCr: 0.1, ovr };
    }
    if (ovr >= 90) {
        const isMarquee = marqueeIds ? marqueeIds.has(player.id) : ovr >= 92;
        if (isMarquee) {
            return { tier: 'MARQUEE', label: 'Marquee', basePriceCr: 5.0, ovr };
        }
        return { tier: 'PLATINUM', label: 'Platinum', basePriceCr: 2.0, ovr };
    }
    if (ovr >= 82) return { tier: 'PLATINUM', label: 'Platinum', basePriceCr: 2.0, ovr };
    if (ovr >= 75) return { tier: 'GOLD', label: 'Gold', basePriceCr: 1.0, ovr };
    if (ovr >= 68) return { tier: 'SILVER', label: 'Silver', basePriceCr: 0.5, ovr };
    return { tier: 'BRONZE', label: 'Bronze', basePriceCr: 0.2, ovr };
};

export const getPlayerBasePrice = (player: Player, marqueeIds?: Set<string>): number => {
    return getAuctionBaseTier(player, marqueeIds).basePriceCr;
};

/**
 * Realistic seasonal market adjustment:
 * - Performance delta: +5% to +10% if excellent (score >= 75), 0% if average (50..74), -5% if poor (< 50).
 * - Age penalty: Age 28-31 = 0%, Age 32+ = -8% per season over 31.
 * - Zero blanket year-over-year inflation for everyone.
 */
export const computeRealisticGrowthMultiplier = (player: Player): number => {
    const perf = player.previousSeasonPerformance ?? player.seasonPerformanceScore?.totalScore;
    let perfDelta = 0;
    if (typeof perf === 'number' && perf > 0) {
        if (perf >= 75) {
            const ratio = Math.min(1, (perf - 75) / 22);
            perfDelta = 0.05 + ratio * 0.05; // +5% to +10%
        } else if (perf < 50) {
            perfDelta = -0.05; // -5%
        }
    }

    const age = player.age || 26;
    const agePenalty = age >= 32 ? Math.min(0.40, (age - 31) * 0.08) : 0; // -8% per season at 32+

    return Math.max(0.55, Math.min(1.10, 1 + perfDelta - agePenalty));
};

const roundHalfLakh = (val: number): number => Math.round(val * 20) / 20;

export const getPlayerMarketPrice = (player: Player, marqueeIds?: Set<string>): number => {
    const { tier, basePriceCr, ovr } = getAuctionBaseTier(player, marqueeIds);

    // Anchor purely from current OVR tier & cricket profile (never previous season price)
    let anchor = basePriceCr;
    if (tier === 'MARQUEE') {
        anchor = 26.0 + Math.min(1, Math.max(0, (ovr - 90) / 9)) * 7.0; // 26 - 33 Cr
    } else if (tier === 'PLATINUM') {
        anchor = 16.0 + Math.min(1, Math.max(0, (ovr - 82) / 7)) * 13.0; // 16 - 29 Cr
    } else if (tier === 'GOLD') {
        anchor = 4.5 + Math.min(1, Math.max(0, (ovr - 75) / 6)) * 6.5; // 4.5 - 11 Cr
    } else if (tier === 'SILVER') {
        anchor = 1.1 + Math.min(1, Math.max(0, (ovr - 68) / 6)) * 2.2; // 1.1 - 3.3 Cr
    } else if (tier === 'EMERGING') {
        anchor = 0.1 + Math.min(1, Math.max(0, (ovr - 40) / 25)) * 0.35; // 10L - 45L
    } else {
        anchor = 0.25 + Math.min(1, Math.max(0, (ovr - 45) / 22)) * 0.65; // 0.25 - 0.90 Cr
    }

    const allRoundBonus =
        player.role === PlayerRole.ALL_ROUNDER && Math.min(player.battingSkill, player.secondarySkill) >= 58
            ? Math.min(3.5, (Math.min(player.battingSkill, player.secondarySkill) - 55) * 0.25)
            : 0;
    const impactTraitBonus =
        (player.isPowerHitter ? 2.0 : 0) +
        (player.isFinisher ? 1.5 : 0) +
        (player.isDeathBowler ? 1.0 : 0);

    const growthMult = computeRealisticGrowthMultiplier(player);
    const rawValue = (anchor + allRoundBonus + impactTraitBonus) * growthMult;
    const capped = Math.min(MAX_PLAYER_PRICE_CR, Math.max(basePriceCr, rawValue));
    return parseFloat(roundHalfLakh(capped).toFixed(2));
};

/**
 * Direct Signing Asking Price (separate from Auction basePrice):
 * - Top performers can command a premium above market value
 * - Minimum askingPrice = 8 Cr for top players (OVR >= 82), down to 20 Lac (0.2 Cr) for low OVR
 * - Hard capped at 40 Cr (askingPrice = Math.min(askingPrice, 40))
 */
export const getDirectSigningAskingPrice = (player: Player, marqueeIds?: Set<string>): number => {
    const ovr = getPlayerOvr(player);
    const market = getPlayerMarketPrice(player, marqueeIds);
    const perf = player.previousSeasonPerformance ?? player.seasonPerformanceScore?.totalScore ?? 0;

    const perfPremium = perf >= 82 ? 1.12 : perf >= 72 ? 1.05 : 1.0;
    const roleDemand = ovr >= 90 ? 1.18 : ovr >= 82 ? 1.14 : ovr >= 75 ? 1.10 : 1.05;
    const floorCr = player.isEmerging ? 0.1 : ovr >= 82 ? 8.0 : ovr >= 75 ? 3.0 : ovr >= 68 ? 1.0 : 0.2;

    const rawAsk = Math.max(floorCr, market * roleDemand * perfPremium);
    return parseFloat(Math.min(MAX_PLAYER_PRICE_CR, roundHalfLakh(rawAsk)).toFixed(2));
};

export const getPlayerBadges = (player: Player): string[] => {
    const badges: string[] = [];
    if (player.isFinisher) badges.push("Finisher");
    if (player.isPowerHitter) badges.push("Power Hitter");

    // Phase Badges (Powerplay, Middle Overs, Finisher/Death Overs)
    // We check T20 stats or ODI stats for phase performance!
    const t20Stats = player.stats[Format.T20];
    const odiStats = player.stats[Format.T20] || player.stats[Format.ODI];

    // Check Batting Phase Badges
    if (t20Stats?.phaseStats?.batting) {
        const p = t20Stats.phaseStats.batting;
        // PP Batter: High SR or runs inside PP
        if (p.pp.runs > 30 && (p.pp.runs / (p.pp.balls || 1)) * 100 > 130) {
            badges.push("Powerplay Batter");
        }
        // MO Batter: High runs inside MO and low rate of dismissals (anchor)
        if (p.mo.runs > 50 && p.mo.balls > 30 && (p.mo.runs / (p.mo.dismissals || 1)) > 30) {
            badges.push("Middle Overs Anchor");
        }
        // Finisher: High Death Overs strike rate and runs
        if (p.do.runs > 30 && (p.do.runs / (p.do.balls || 1)) * 100 > 145) {
            badges.push("Death Overs Finisher");
        }
    }

    // Check Bowling Phase Badges
    if (t20Stats?.phaseStats?.bowling) {
        const b = t20Stats.phaseStats.bowling;
        if (b.pp.ballsBowled > 18 && (b.pp.runsConceded / (b.pp.ballsBowled / 6)) < 7.5) {
            badges.push("PP Swing Specialist");
        }
        if (b.mo.wickets > 3 && (b.mo.runsConceded / (b.mo.ballsBowled / 6)) < 7.8) {
            badges.push("MO Spin Wizard");
        }
        if (b.do.wickets > 3 && (b.do.runsConceded / (b.do.ballsBowled / 6)) < 9.8) {
            badges.push("Death Specialist");
        }
    }

    const batRating = player.battingSkill;
    const bowlRating = player.secondarySkill;

    // Define star badges: King, Prince, Run Machine, Boom Boom, Chase Master, The Wall
    if (player.role === PlayerRole.BATSMAN && batRating >= 73) {
        badges.push("King");
    } else if (player.role === PlayerRole.BATSMAN && player.style === 'D' && batRating >= 65) {
        badges.push("The Wall");
    } else if (player.role === PlayerRole.BATSMAN && batRating >= 68 && batRating < 73) {
        badges.push("Prince");
    }

    if ((t20Stats?.runs || 0) > 150 || ((odiStats?.runs || 0) > 200)) {
        badges.push("Run Machine");
    }

    if (player.role === PlayerRole.BATSMAN && player.style === 'A' && batRating >= 65) {
        badges.push("Boom Boom");
    }

    if (player.role === PlayerRole.BATSMAN && batRating >= 71) {
        badges.push("Chase Master");
    }

    // Custom named badge
    const firstName = player.name.split(' ')[0];
    if (batRating >= 70) {
        badges.push(`Super ${firstName}`);
    } else if (bowlRating >= 70) {
        badges.push(`${firstName} Express`);
    } else if (batRating >= 60 || bowlRating >= 60) {
        badges.push(`${firstName} Warrior`);
    }

    // Default badges if none
    if (badges.length === 0) {
        if (player.role === PlayerRole.BATSMAN) badges.push("Classic Legend");
        else if (player.role === PlayerRole.FAST_BOWLER) badges.push("Pace Warrior");
        else if (player.role === PlayerRole.SPIN_BOWLER) badges.push("Spin Doctor");
        else badges.push("Team Champion");
    }

    return Array.from(new Set(badges));
};

export const generateScoutReport = (player: Player, format: Format): string => {
    const stats = player.stats[format];
    if (!stats || stats.matches === 0) return `${player.name} is a developing talent. Early data suggests a ${player.style} approach with core potential in ${player.role === PlayerRole.BATSMAN ? 'top-order stability' : player.role === PlayerRole.FAST_BOWLER ? 'raw pace execution' : 'tactical discipline'}.`;

    const reports: string[] = [];
    
    // Strengths
    if (player.battingSkill > 75) reports.push(`CORE STRENGTH: An elite ${player.style === 'A' ? 'aggressive' : 'technical'} run-machine. Capable of dictating terms on any surface.`);
    else if (player.battingSkill > 60) reports.push(`CORE STRENGTH: Reliable middle-order presence with solid boundary-hitting capability.`);
    
    if (player.secondarySkill > 75) reports.push(`BOWLING THREAT: A frontline weapon. Exhibits ${player.role === PlayerRole.FAST_BOWLER ? 'terrifying pace' : 'deceptive flight and turn'} that frequently induces errors.`);
    
    // Position/Role Fit
    if (player.isOpener) reports.push(`TACTICAL FIT: Optimized for the new ball. Prefers pace on the bat and excels in the Powerplay.`);
    if (player.isFinisher) reports.push(`TACTICAL FIT: Pure finisher. Maintains exceptional composure in high-pressure death-overs situations.`);
    if (player.isPowerHitter) reports.push(`POWER RATING: Exceptional raw power. Can clear any boundary when the sweet-spot is found.`);

    // Weaknesses
    if (player.weaknesses && player.weaknesses.length > 0) {
        const wLabels = player.weaknesses.map(w => w === 'fb' ? 'Extra Pace' : w === 'ls' ? 'Leg Spin' : w === 'lac' ? 'Chinaman' : w);
        reports.push(`VULNERABILITY: Struggles heavily against ${wLabels.join(' and ')}. Tactical opposition will exploit this entry logic.`);
    }

    // Recent Form (Heuristic)
    if (stats.runs > 200 && stats.average > 40) reports.push(`FORM: Currently in a golden patch. Confidence is sky-high.`);
    else if (stats.wickets > 10 && stats.economy < 7.5) reports.push(`FORM: Bowling rhythm is perfect. Consistently hitting the right channels.`);

    return reports.join(' ');
};

export const getMatchRainImpact = (matchNumber: number | string, format: Format, season: number = 1) => {
    const num = typeof matchNumber === 'number' ? matchNumber : parseInt(matchNumber as string, 10) || 1;
    const seed = (num * 17 + season * 31) % 100;
    const isAffected = (format === Format.T10 || format === Format.T20) ? (seed < 25) : (seed < 20);
    
    const maxOvers = format === Format.T10 ? 10 : (format === Format.T20 ? 20 : 50);
    const minOvers = (format === Format.T10 || format === Format.T20) ? 5 : 23;

    return {
        willRain: isAffected,
        rainProb: isAffected ? 60 + (seed % 35) : Math.max(0, seed % 20),
        reducedOversA: isAffected ? Math.max(minOvers, maxOvers - (seed % (maxOvers / 2))) : maxOvers,
        reducedOversB: isAffected ? Math.max(minOvers, maxOvers - (seed % (maxOvers / 2 + 2))) : maxOvers
    };
};

export const getUnsoldPlayerTransferPrice = (player: Player): number => {
    const attr = Math.max(player.battingSkill, player.secondarySkill);
    if (attr >= 85) {
        const p = 1.70 + ((attr - 85) / 15) * 0.25;
        return Number(Math.min(1.95, p).toFixed(2));
    }
    if (attr >= 75) {
        const p = 1.20 + ((attr - 75) / 10) * 0.45;
        return Number(Math.min(1.65, p).toFixed(2));
    }
    if (attr >= 65) {
        const p = 0.70 + ((attr - 65) / 10) * 0.45;
        return Number(Math.min(1.15, p).toFixed(2));
    }
    const p = 0.20 + (Math.max(0, attr - 40) / 25) * 0.45;
    return Number(Math.min(0.65, p).toFixed(2));
};

export const resolvePlayerHandedness = (player?: { id?: string; name?: string; bowlingSubType?: string; battingHand?: 'R' | 'L'; bowlingHand?: 'R' | 'L' } | null): { battingHand: 'R' | 'L'; bowlingHand: 'R' | 'L' } => {
    if (!player) return { battingHand: 'R', bowlingHand: 'R' };
    let batHand: 'R' | 'L' = player.battingHand || 'R';
    let bowlHand: 'R' | 'L' = player.bowlingHand || 'R';

    if (!player.battingHand) {
        const name = (player.name || '').toLowerCase();
        const leftBatters = ['warner', 'head', 'pant', 'jadeja', 'dhawan', 'yuvraj', 'shakib', 'pooran', 'de kock', 'miller', 'conway', 'langer', 'gilchrist', 'gayle', 'lara', 'stokes', 'moeen', 'curran', 'malan', 'raina', 'kishan', 'jaiswal', 'khawaja', 'carey', 'stoinis', 'fakhar', 'imam', 'sohaib', 'shan'];
        if (leftBatters.some(lb => name.includes(lb))) {
            batHand = 'L';
        } else if (player.id) {
            let hash = 0;
            for (let i = 0; i < player.id.length; i++) hash = (hash * 31 + player.id.charCodeAt(i)) & 0xffffffff;
            if (Math.abs(hash) % 100 < 22) batHand = 'L';
        }
    }

    if (!player.bowlingHand) {
        const name = (player.name || '').toLowerCase();
        const sub = (player.bowlingSubType || '').toLowerCase();
        const leftBowlers = ['starc', 'boult', 'shaheen', 'amir', 'mustafizur', 'kuldeep', 'jadeja', 'axar', 'santner', 'afridi', 'wahab', 'johnson', 'zaheer', 'natarajan', 'arshdeep', 'curran', 'willey', 'mir hamza', 'topley', 'sipamla'];
        if (sub.includes('laos') || sub.includes('lac') || leftBowlers.some(lb => name.includes(lb))) {
            bowlHand = 'L';
        } else if (player.id) {
            let hash = 0;
            const seed = player.id + '_bowl';
            for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) & 0xffffffff;
            if (Math.abs(hash) % 100 < 18) bowlHand = 'L';
        }
    }

    return { battingHand: batHand, bowlingHand: bowlHand };
};

export type BowlerStyle = 'FAST' | 'SPIN';

export const resolveBowlerStyle = (
    bowler?: { playerId?: string; playerName?: string; name?: string; bowlingSubType?: string; [key: string]: any } | null,
    speed?: number,
    commentary?: string
): BowlerStyle => {
    if (speed && speed > 0) {
        if (speed < 112) return 'SPIN';
        if (speed >= 125) return 'FAST';
    }
    const comm = (commentary || '').toLowerCase();
    if (comm.includes('spin') || comm.includes('turn') || comm.includes('drift') || comm.includes('flight') ||
        comm.includes('googly') || comm.includes('doosra') || comm.includes('carrom') || comm.includes('offbreak') ||
        comm.includes('legbreak') || comm.includes('loop') || comm.includes('tossed up')) {
        return 'SPIN';
    }
    const name = (bowler?.playerName || bowler?.name || '').toLowerCase();
    const sub = (bowler?.bowlingSubType || '').toLowerCase();
    if (sub.includes('spin') || sub.includes('orthodox') || sub.includes('legbreak') || sub.includes('offbreak') || sub.includes('chinaman')) {
        return 'SPIN';
    }
    const knownSpinners = [
        'ashwin', 'rashid', 'lyon', 'jadeja', 'zampa', 'kuldeep', 'narine', 'chahal', 'santner', 'axar',
        'theekshana', 'hasaranga', 'shakib', 'moeen', 'maharaj', 'shamsi', 'kumble', 'warne', 'murali',
        'varun', 'bishnoi', 'sundar', 'markande', 'gopal', 'mishra', 'badree', 'tahir', 'ajmal', 'saqlain',
        'qadir', 'panesar', 'swann', 'vettori', 'herath', 'ajaz', 'ali', 'agar'
    ];
    if (knownSpinners.some(s => name.includes(s))) {
        return 'SPIN';
    }
    return 'FAST';
};
