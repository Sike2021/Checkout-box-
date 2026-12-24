import type { Player, Inning, MatchDelivery, MatchOverSummary } from '../../types';
import { Format } from '../../types';

export type WagonZoneKey = 'third_man' | 'point' | 'cover' | 'mid_off' | 'mid_on' | 'mid_wicket' | 'square_leg' | 'fine_leg';

export interface WagonZoneMetadata {
    id: WagonZoneKey;
    name: string;
    shortName: string;
    angleStart: number;
    angleEnd: number;
    midAngle: number;
    colorCode: string;
    side: 'off' | 'on';
}

export const WAGON_ZONES_CONFIG: Record<WagonZoneKey, WagonZoneMetadata> = {
    'third_man': { id: 'third_man', name: 'Third Man', shortName: '3rd Man', angleStart: 310, angleEnd: 360, midAngle: 335, colorCode: '#f59e0b', side: 'off' },
    'point': { id: 'point', name: 'Point', shortName: 'Point', angleStart: 260, angleEnd: 310, midAngle: 285, colorCode: '#0284c7', side: 'off' },
    'cover': { id: 'cover', name: 'Cover / Extra Cover', shortName: 'Cover', angleStart: 210, angleEnd: 260, midAngle: 235, colorCode: '#0d9488', side: 'off' },
    'mid_off': { id: 'mid_off', name: 'Mid-Off / Long-Off', shortName: 'Mid-Off', angleStart: 180, angleEnd: 210, midAngle: 195, colorCode: '#14b8a6', side: 'off' },
    'mid_on': { id: 'mid_on', name: 'Mid-On / Long-On', shortName: 'Mid-On', angleStart: 140, angleEnd: 180, midAngle: 160, colorCode: '#10b981', side: 'on' },
    'mid_wicket': { id: 'mid_wicket', name: 'Midwicket / Deep Mid', shortName: 'Midwicket', angleStart: 100, angleEnd: 140, midAngle: 120, colorCode: '#f43f5e', side: 'on' },
    'square_leg': { id: 'square_leg', name: 'Square Leg', shortName: 'Sq. Leg', angleStart: 50, angleEnd: 100, midAngle: 75, colorCode: '#8b5cf6', side: 'on' },
    'fine_leg': { id: 'fine_leg', name: 'Fine Leg', shortName: 'Fine Leg', angleStart: 0, angleEnd: 50, midAngle: 25, colorCode: '#ec4899', side: 'on' },
};

/**
 * Finds which zone an angle falls into
 */
export function getZoneFromAngle(angle: number): WagonZoneKey {
    const normalized = ((angle % 360) + 360) % 360;
    for (const [key, zone] of Object.entries(WAGON_ZONES_CONFIG)) {
        if (zone.angleStart <= zone.angleEnd) {
            if (normalized >= zone.angleStart && normalized <= zone.angleEnd) {
                return key as WagonZoneKey;
            }
        } else {
            // Wraparound at 360
            if (normalized >= zone.angleStart || normalized <= zone.angleEnd) {
                return key as WagonZoneKey;
            }
        }
    }
    return 'cover';
}

/**
 * Generate a realistic shot angle and distance for a delivery
 */
export function generateRealisticShotData(
    runs: number,
    isWicket: boolean,
    isLeftHanded: boolean,
    tacticalInput?: { shotAngle?: number; shotZone?: string; shotType?: string; isLofted?: boolean }
): { angle: number; distance: number; zone: WagonZoneKey; isSix: boolean; isBoundary: boolean } {
    const isSix = runs === 6;
    const isBoundary = runs === 4 || runs === 6;

    if (tacticalInput?.shotAngle !== undefined) {
        const rawAngle = tacticalInput.shotAngle;
        const angle = isLeftHanded ? ((180 - rawAngle + 360) % 360) : rawAngle;
        const zone = getZoneFromAngle(angle);
        const distance = isSix 
            ? (90 + Math.floor(Math.random() * 20))
            : runs === 4 
                ? (70 + Math.floor(Math.random() * 8))
                : runs >= 2 
                    ? (45 + Math.floor(Math.random() * 20))
                    : runs === 1 
                        ? (30 + Math.floor(Math.random() * 15))
                        : (12 + Math.floor(Math.random() * 15));
        return { angle, distance, zone, isSix, isBoundary };
    }

    // Probability distribution of cricket shots based on runs
    let baseZone: WagonZoneKey;
    if (isSix) {
        const sixZones: WagonZoneKey[] = ['mid_wicket', 'mid_on', 'mid_off', 'square_leg', 'cover'];
        baseZone = sixZones[Math.floor(Math.random() * sixZones.length)];
    } else if (runs === 4) {
        const fourZones: WagonZoneKey[] = ['cover', 'point', 'mid_wicket', 'square_leg', 'third_man', 'fine_leg', 'mid_off'];
        baseZone = fourZones[Math.floor(Math.random() * fourZones.length)];
    } else if (runs >= 2) {
        const gapZones: WagonZoneKey[] = ['cover', 'mid_wicket', 'point', 'square_leg', 'third_man', 'fine_leg'];
        baseZone = gapZones[Math.floor(Math.random() * gapZones.length)];
    } else if (runs === 1) {
        const singleZones: WagonZoneKey[] = ['mid_on', 'mid_off', 'cover', 'point', 'square_leg', 'third_man', 'fine_leg', 'mid_wicket'];
        baseZone = singleZones[Math.floor(Math.random() * singleZones.length)];
    } else if (isWicket) {
        const wicketZones: WagonZoneKey[] = ['cover', 'point', 'mid_off', 'mid_on', 'mid_wicket', 'third_man'];
        baseZone = wicketZones[Math.floor(Math.random() * wicketZones.length)];
    } else {
        // Dot ball
        const dotZones: WagonZoneKey[] = ['cover', 'point', 'mid_off', 'mid_on', 'square_leg'];
        baseZone = dotZones[Math.floor(Math.random() * dotZones.length)];
    }

    const zoneCfg = WAGON_ZONES_CONFIG[baseZone];
    const span = Math.abs(zoneCfg.angleEnd - zoneCfg.angleStart);
    const offset = (Math.random() - 0.5) * (span * 0.8);
    let rawAngle = zoneCfg.midAngle + offset;
    rawAngle = ((rawAngle % 360) + 360) % 360;

    // Flip for left-hander if appropriate
    const angle = isLeftHanded ? ((180 - rawAngle + 360) % 360) : rawAngle;
    const finalZone = getZoneFromAngle(angle);

    let distance = 20;
    if (isSix) {
        distance = 85 + Math.floor(Math.random() * 25); // 85-110m (clears rope)
    } else if (runs === 4) {
        distance = 70 + Math.floor(Math.random() * 8); // 70-78m (boundary rope)
    } else if (runs >= 2) {
        distance = 45 + Math.floor(Math.random() * 20); // 45-65m (deep outfield)
    } else if (runs === 1) {
        distance = 28 + Math.floor(Math.random() * 22); // 28-50m (infield ring / gaps)
    } else if (isWicket) {
        distance = 22 + Math.floor(Math.random() * 50); // Slip cordon to deep boundary
    } else {
        distance = 8 + Math.floor(Math.random() * 20); // 8-28m (infield circle / pitch)
    }

    return {
        angle: Math.round(angle),
        distance: Math.round(distance),
        zone: finalZone,
        isSix,
        isBoundary
    };
}

/**
 * Calculates sector statistics and aggregates from a list of deliveries
 */
export function calculateWagonWheelAnalytics(deliveries: MatchDelivery[]) {
    const totalDeliveries = deliveries.length;
    const scoringDeliveries = deliveries.filter(d => d.runs > 0);
    const totalRuns = deliveries.reduce((acc, d) => acc + d.runs, 0);
    const foursCount = deliveries.filter(d => d.runs === 4).length;
    const sixesCount = deliveries.filter(d => d.runs === 6).length;
    const boundariesRuns = (foursCount * 4) + (sixesCount * 6);
    const boundaryPercentage = totalRuns > 0 ? Math.round((boundariesRuns / totalRuns) * 100) : 0;

    // Sector groupings
    const sectorStats: Record<WagonZoneKey, {
        zone: WagonZoneMetadata;
        runs: number;
        shotsCount: number;
        fours: number;
        sixes: number;
        percentage: number;
    }> = {} as any;

    (Object.keys(WAGON_ZONES_CONFIG) as WagonZoneKey[]).forEach(k => {
        sectorStats[k] = {
            zone: WAGON_ZONES_CONFIG[k],
            runs: 0,
            shotsCount: 0,
            fours: 0,
            sixes: 0,
            percentage: 0
        };
    });

    deliveries.forEach(d => {
        const z = (d.shotZone in sectorStats) ? (d.shotZone as WagonZoneKey) : getZoneFromAngle(d.shotAngle);
        if (sectorStats[z]) {
            sectorStats[z].runs += d.runs;
            sectorStats[z].shotsCount += 1;
            if (d.runs === 4) sectorStats[z].fours += 1;
            if (d.runs === 6) sectorStats[z].sixes += 1;
        }
    });

    // Compute percentages
    (Object.keys(sectorStats) as WagonZoneKey[]).forEach(k => {
        sectorStats[k].percentage = totalRuns > 0 ? Math.round((sectorStats[k].runs / totalRuns) * 100) : 0;
    });

    // Off-side vs Leg-side
    let offSideRuns = 0;
    let onSideRuns = 0;
    (Object.keys(sectorStats) as WagonZoneKey[]).forEach(k => {
        if (WAGON_ZONES_CONFIG[k].side === 'off') {
            offSideRuns += sectorStats[k].runs;
        } else {
            onSideRuns += sectorStats[k].runs;
        }
    });

    const offSidePct = totalRuns > 0 ? Math.round((offSideRuns / totalRuns) * 100) : 50;
    const onSidePct = totalRuns > 0 ? 100 - offSidePct : 50;

    // Top scoring zone
    let topZoneKey: WagonZoneKey = 'cover';
    let maxZoneRuns = -1;
    (Object.keys(sectorStats) as WagonZoneKey[]).forEach(k => {
        if (sectorStats[k].runs > maxZoneRuns) {
            maxZoneRuns = sectorStats[k].runs;
            topZoneKey = k;
        }
    });

    return {
        totalDeliveries,
        scoringDeliveries: scoringDeliveries.length,
        totalRuns,
        foursCount,
        sixesCount,
        boundariesRuns,
        boundaryPercentage,
        offSideRuns,
        onSideRuns,
        offSidePct,
        onSidePct,
        topZone: sectorStats[topZoneKey],
        sectorStats: Object.values(sectorStats)
    };
}

/**
 * Generates synthetic career wagon wheel vectors for a player based on their career stats, style, and skills
 */
export function getCareerWagonWheelDeliveries(player: Player, format: Format = Format.T20): MatchDelivery[] {
    const stats = player.stats?.[format] || player.stats?.[Format.T20] || {
        runs: 450, fours: 38, sixes: 12, strikeRate: 135, ballsFaced: 330
    };

    const isLeftHanded = player.battingHand === 'L';
    const isAttacker = player.style === 'A';
    const isDefensive = player.style === 'D';

    // Weights for 8 zones
    const zoneWeights: Record<WagonZoneKey, number> = {
        'cover': isAttacker ? 24 : 18,
        'point': 14,
        'mid_wicket': isAttacker ? 22 : 14,
        'square_leg': 12,
        'mid_off': 10,
        'mid_on': 10,
        'fine_leg': 5,
        'third_man': 7
    };

    // Synthesize 40 representative shots
    const deliveries: MatchDelivery[] = [];
    const totalShots = 42;
    const sixesToGenerate = Math.min(8, Math.max(2, Math.round(totalShots * (isAttacker ? 0.16 : 0.08))));
    const foursToGenerate = Math.min(14, Math.max(6, Math.round(totalShots * 0.28)));
    const singlesToGenerate = totalShots - sixesToGenerate - foursToGenerate;

    let shotIdx = 0;

    // Sixes
    for (let i = 0; i < sixesToGenerate; i++) {
        shotIdx++;
        const shot = generateRealisticShotData(6, false, isLeftHanded);
        deliveries.push({
            ballNumber: (shotIdx % 6) + 1,
            overNumber: Math.floor(shotIdx / 6),
            overFormatted: `${Math.floor(shotIdx / 6)}.${(shotIdx % 6) + 1}`,
            runs: 6,
            isWicket: false,
            strikerId: player.id,
            strikerName: player.name,
            bowlerId: 'opp_bowler',
            bowlerName: 'Bowler',
            label: '6',
            shotAngle: shot.angle,
            shotDistance: shot.distance,
            shotZone: shot.zone,
            isBoundary: true,
            isSix: true
        });
    }

    // Fours
    for (let i = 0; i < foursToGenerate; i++) {
        shotIdx++;
        const shot = generateRealisticShotData(4, false, isLeftHanded);
        deliveries.push({
            ballNumber: (shotIdx % 6) + 1,
            overNumber: Math.floor(shotIdx / 6),
            overFormatted: `${Math.floor(shotIdx / 6)}.${(shotIdx % 6) + 1}`,
            runs: 4,
            isWicket: false,
            strikerId: player.id,
            strikerName: player.name,
            bowlerId: 'opp_bowler',
            bowlerName: 'Bowler',
            label: '4',
            shotAngle: shot.angle,
            shotDistance: shot.distance,
            shotZone: shot.zone,
            isBoundary: true,
            isSix: false
        });
    }

    // Singles & Doubles
    for (let i = 0; i < singlesToGenerate; i++) {
        shotIdx++;
        const runs = Math.random() > 0.75 ? 2 : 1;
        const shot = generateRealisticShotData(runs, false, isLeftHanded);
        deliveries.push({
            ballNumber: (shotIdx % 6) + 1,
            overNumber: Math.floor(shotIdx / 6),
            overFormatted: `${Math.floor(shotIdx / 6)}.${(shotIdx % 6) + 1}`,
            runs,
            isWicket: false,
            strikerId: player.id,
            strikerName: player.name,
            bowlerId: 'opp_bowler',
            bowlerName: 'Bowler',
            label: runs.toString(),
            shotAngle: shot.angle,
            shotDistance: shot.distance,
            shotZone: shot.zone,
            isBoundary: false,
            isSix: false
        });
    }

    return deliveries;
}

/**
 * Reconstructs or synthesizes complete over-by-over deliveries and over summaries if an inning
 * was simulated or loaded without full deliveries populated.
 */
export function ensureInningDeliveriesAndOvers(inning: Inning, allPlayers: Player[]): {
    deliveries: MatchDelivery[];
    oversHistory: MatchOverSummary[];
} {
    if (inning.deliveries && inning.deliveries.length > 0 && inning.oversHistory && inning.oversHistory.length > 0) {
        return {
            deliveries: inning.deliveries,
            oversHistory: inning.oversHistory
        };
    }

    // If empty or incomplete, synthesize realistic ball-by-ball based on scorecards
    const [oversInt, ballsInt] = (inning.overs || '0.0').split('.').map(Number);
    const totalBalls = (oversInt * 6) + (ballsInt || 0);

    if (totalBalls <= 0) {
        return { deliveries: [], oversHistory: [] };
    }

    const synthesizedDeliveries: MatchDelivery[] = [];
    const synthesizedOvers: MatchOverSummary[] = [];

    // Distribute runs & wickets across overs
    const batters = inning.batting.filter(b => b.balls > 0 || b.runs > 0);
    const activeBowlers = inning.bowling.filter(b => b.ballsBowled > 0);

    let cumulativeRuns = 0;
    let cumulativeWickets = 0;
    let ballCounter = 0;

    const totalOversCount = Math.ceil(totalBalls / 6);

    for (let overIdx = 1; overIdx <= totalOversCount; overIdx++) {
        const ballsInThisOver = (overIdx === totalOversCount && (ballsInt || 0) > 0) ? ballsInt : 6;
        const bowlerForOver = activeBowlers[(overIdx - 1) % Math.max(1, activeBowlers.length)] || {
            playerId: 'b1',
            playerName: 'Bowler'
        };

        const overBalls: MatchDelivery[] = [];
        let overRuns = 0;
        let overWickets = 0;

        for (let b = 1; b <= ballsInThisOver; b++) {
            ballCounter++;
            const activeBatter = batters[ballCounter % Math.max(1, batters.length)] || {
                playerId: 'bat1',
                playerName: 'Batter'
            };
            const pObj = allPlayers.find(p => p.id === activeBatter.playerId);
            const isLeftHanded = pObj?.battingHand === 'L';

            // Generate ball outcome
            const rand = Math.random();
            let runs = 0;
            let isWicket = false;

            // Approximate realistic over flow
            if (rand < 0.45) {
                runs = 0;
            } else if (rand < 0.72) {
                runs = 1;
            } else if (rand < 0.84) {
                runs = 2;
            } else if (rand < 0.94) {
                runs = 4;
            } else if (rand < 0.98) {
                runs = 6;
            } else {
                if (cumulativeWickets < inning.wickets) {
                    isWicket = true;
                    runs = 0;
                } else {
                    runs = 1;
                }
            }

            if (isWicket) {
                cumulativeWickets++;
                overWickets++;
            }
            overRuns += runs;
            cumulativeRuns += runs;

            const shot = generateRealisticShotData(runs, isWicket, isLeftHanded);

            const delivery: MatchDelivery = {
                ballNumber: b,
                overNumber: overIdx,
                overFormatted: `${overIdx - 1}.${b}`,
                runs,
                isWicket,
                dismissalText: isWicket ? 'caught' : undefined,
                strikerId: activeBatter.playerId,
                strikerName: activeBatter.playerName,
                bowlerId: bowlerForOver.playerId,
                bowlerName: bowlerForOver.playerName,
                label: isWicket ? 'W' : runs.toString(),
                shotAngle: shot.angle,
                shotDistance: shot.distance,
                shotZone: shot.zone,
                isBoundary: shot.isBoundary,
                isSix: shot.isSix,
                speed: 130 + Math.floor(Math.random() * 15)
            };

            overBalls.push(delivery);
            synthesizedDeliveries.push(delivery);
        }

        const runRateSoFar = (cumulativeRuns / (ballCounter / 6));

        synthesizedOvers.push({
            overNumber: overIdx,
            bowlerId: bowlerForOver.playerId,
            bowlerName: bowlerForOver.playerName,
            balls: overBalls,
            runs: overRuns,
            wickets: overWickets,
            scoreAtEnd: cumulativeRuns,
            wicketsAtEnd: cumulativeWickets,
            runRateSoFar: Number(runRateSoFar.toFixed(2))
        });
    }

    return {
        deliveries: synthesizedDeliveries,
        oversHistory: synthesizedOvers
    };
}
