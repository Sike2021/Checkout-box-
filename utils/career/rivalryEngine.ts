import { Format, GameData, Inning, Match, MatchResult, NewsArticle, Player, SikePost, Team } from '../../types';

export interface RivalryInfo {
    isDerby: boolean;
    derbyTitle: string;
    intensity: 'EXTREME' | 'HIGH' | 'COMPETITIVE';
    situationLabel: string;
    headToHeadWinsA: number;
    headToHeadWinsB: number;
    totalMeetings: number;
}

export interface DuelMatchupStats {
    batterId: string;
    batterName: string;
    batterOvr: number;
    bowlerId: string;
    bowlerName: string;
    bowlerOvr: number;
    isStarShowdown: boolean;
    isDerby: boolean;
    derbyTitle: string;
    h2h: {
        balls: number;
        runs: number;
        dismissals: number;
        strikeRate: number;
        fours: number;
        sixes: number;
        lastDismissalText?: string;
    };
    batterVsTeam: {
        matches: number;
        runs: number;
        outs: number;
        average: number;
        strikeRate: number;
        highestScore: number;
        fifties: number;
    };
    bowlerVsTeam: {
        matches: number;
        wickets: number;
        runsConceded: number;
        ballsBowled: number;
        economy: number;
        bestWickets: number;
        bestRuns: number;
    };
    batterSituational: {
        chasingRuns: number;
        chasingBalls: number;
        chasingOuts: number;
        chasingAvg: number;
        chasingSR: number;
        settingRuns: number;
        settingBalls: number;
        settingOuts: number;
        settingAvg: number;
        settingSR: number;
        activeMode: 'CHASING' | 'SETTING';
        activeSR: number;
        activeAvg: number;
    };
    batterTempoTag: 'BLISTERING SR' | 'HIGH SR' | 'BALANCED' | 'LOW SR ANCHOR';
    duelHeadline: string;
    commentaryLine: string;
}

export interface FanPollCandidate {
    playerId: string;
    playerName: string;
    role: string;
    ovr: number;
    teamName: string;
    tag: 'Squad' | 'Target' | 'Rival Star' | 'Free Agent';
}

const DERBY_MAP: { match: [string, string]; title: string; intensity: 'EXTREME' | 'HIGH' }[] = [
    { match: ['karachi', 'lahore'], title: 'The Great City Derby', intensity: 'EXTREME' },
    { match: ['islamabad', 'peshawar'], title: 'Northern Power Derby', intensity: 'EXTREME' },
    { match: ['multan', 'quetta'], title: 'Desert & Fort Showdown', intensity: 'HIGH' },
    { match: ['lahore', 'islamabad'], title: 'Capital vs Hearts Clash', intensity: 'HIGH' },
    { match: ['karachi', 'quetta'], title: 'Coastal Pride Derby', intensity: 'HIGH' },
    { match: ['karachi', 'islamabad'], title: 'Metropolis Showdown', intensity: 'HIGH' },
    { match: ['lahore', 'peshawar'], title: 'Gaddafi vs Zalmi Classic', intensity: 'HIGH' },
    { match: ['multan', 'lahore'], title: 'Punjab Supremacy Derby', intensity: 'HIGH' },
    { match: ['mumbai', 'chennai'], title: 'El Clasico of Cricket', intensity: 'EXTREME' },
    { match: ['india', 'pakistan'], title: 'Arch-Rival Blockbuster', intensity: 'EXTREME' },
    { match: ['australia', 'england'], title: 'The Ashes Grudge', intensity: 'EXTREME' },
];

const getPlayerOvr = (p: Player | undefined): number => {
    if (!p) return 65;
    if (typeof (p as any).ovr === 'number') return (p as any).ovr;
    const bat = p.battingSkill || 60;
    const bowl = p.secondarySkill || 50;
    return Math.round(Math.max(bat, bowl) * 0.72 + Math.min(bat, bowl) * 0.28);
};

const getAllHistoricalMatches = (gameData?: GameData | null): MatchResult[] => {
    if (!gameData) return [];
    const seen = new Set<string>();
    const combined: MatchResult[] = [];
    const pushUnique = (r: MatchResult) => {
        if (!r) return;
        const key = `${r.season ?? ''}-${r.format ?? ''}-${r.matchNumber}-${r.firstInning?.teamId ?? ''}-${r.secondInning?.teamId ?? ''}-${r.firstInning?.score ?? ''}-${r.secondInning?.score ?? ''}`;
        if (seen.has(key)) return;
        seen.add(key);
        combined.push(r);
    };
    (gameData.matchHistory || []).forEach(pushUnique);
    Object.values(gameData.matchResults || {}).forEach(list => {
        if (Array.isArray(list)) list.forEach(pushUnique);
    });
    return combined;
};

const findTeamByNameOrId = (gameData: GameData | undefined | null, nameOrId?: string): Team | undefined => {
    if (!gameData || !nameOrId) return undefined;
    const low = nameOrId.trim().toLowerCase();
    return gameData.teams.find(t => t.id === nameOrId || t.name.trim().toLowerCase() === low);
};

export const getMatchRivalryInfo = (
    teamAName: string,
    teamBName: string,
    gameData?: GameData | null,
    matchGroup?: string
): RivalryInfo => {
    const a = (teamAName || '').toLowerCase();
    const b = (teamBName || '').toLowerCase();

    let derbyTitle = '';
    let isDerby = false;
    let intensity: 'EXTREME' | 'HIGH' | 'COMPETITIVE' = 'COMPETITIVE';

    for (const entry of DERBY_MAP) {
        const [k1, k2] = entry.match;
        if ((a.includes(k1) && b.includes(k2)) || (a.includes(k2) && b.includes(k1))) {
            isDerby = true;
            derbyTitle = entry.title;
            intensity = entry.intensity;
            break;
        }
    }

    const teamA = findTeamByNameOrId(gameData, teamAName);
    const teamB = findTeamByNameOrId(gameData, teamBName);
    let winsA = 0;
    let winsB = 0;
    let lastWinnerName = '';

    if (gameData && teamA && teamB) {
        const allResults = getAllHistoricalMatches(gameData);
        for (const r of allResults) {
            const t1 = r.firstInning?.teamId;
            const t2 = r.secondInning?.teamId;
            const involvesBoth = (t1 === teamA.id && t2 === teamB.id) || (t1 === teamB.id && t2 === teamA.id);
            if (!involvesBoth) continue;
            if (r.winnerId === teamA.id) {
                winsA++;
                lastWinnerName = teamA.name;
            } else if (r.winnerId === teamB.id) {
                winsB++;
                lastWinnerName = teamB.name;
            }
        }
    }

    const totalMeetings = winsA + winsB;
    let situationLabel = 'League Fixture · Crucial 2 Points';

    if (matchGroup === 'Final') {
        situationLabel = 'Title Decider · Winner Takes All';
        intensity = 'EXTREME';
        if (!derbyTitle) derbyTitle = 'Grand Final Showdown';
    } else if (matchGroup === 'Semi-Finals') {
        situationLabel = 'Knockout Tension · Final Spot on the Line';
        intensity = 'EXTREME';
        if (!derbyTitle) derbyTitle = 'Knockout Clash';
    } else if (gameData) {
        const standings = gameData.standings?.[gameData.currentFormat] || [];
        const posA = teamA ? standings.findIndex(s => s.teamId === teamA.id) + 1 : 0;
        const posB = teamB ? standings.findIndex(s => s.teamId === teamB.id) + 1 : 0;
        if (posA > 0 && posB > 0 && posA <= 2 && posB <= 2) {
            situationLabel = 'Table-Toppers Clash · Race for #1';
            if (intensity === 'COMPETITIVE') intensity = 'HIGH';
        } else if (posA >= 3 && posA <= 6 && posB >= 3 && posB <= 6) {
            situationLabel = 'Playoff Race Six-Pointer';
            if (intensity === 'COMPETITIVE') intensity = 'HIGH';
        } else if (lastWinnerName) {
            situationLabel = `Revenge Night · ${lastWinnerName} won last meeting`;
        }
    }

    if (!isDerby && totalMeetings >= 2 && Math.abs(winsA - winsB) <= 1) {
        isDerby = true;
        derbyTitle = derbyTitle || 'Arch-Rival Clash';
        if (intensity === 'COMPETITIVE') intensity = 'HIGH';
    }

    if (!derbyTitle) {
        derbyTitle = isDerby ? 'Arch-Rival Showdown' : 'Key Matchup';
    }

    return {
        isDerby,
        derbyTitle,
        intensity,
        situationLabel,
        headToHeadWinsA: winsA,
        headToHeadWinsB: winsB,
        totalMeetings,
    };
};

export const pickKeyDuelPlayers = (
    teamA: Team | undefined,
    teamB: Team | undefined
): {
    batterA?: Player;
    bowlerB?: Player;
    batterB?: Player;
    bowlerA?: Player;
} => {
    const pickTopBatter = (t?: Team) => {
        if (!t?.squad?.length) return undefined;
        return [...t.squad].sort((a, b) => (b.battingSkill || 0) - (a.battingSkill || 0))[0];
    };
    const pickTopBowler = (t?: Team) => {
        if (!t?.squad?.length) return undefined;
        return [...t.squad].sort((a, b) => (b.secondarySkill || 0) - (a.secondarySkill || 0))[0];
    };
    return {
        batterA: pickTopBatter(teamA),
        bowlerB: pickTopBowler(teamB),
        batterB: pickTopBatter(teamB),
        bowlerA: pickTopBowler(teamA),
    };
};

const getTempoTag = (
    sr: number,
    format: Format
): 'BLISTERING SR' | 'HIGH SR' | 'BALANCED' | 'LOW SR ANCHOR' => {
    if (format === Format.T10) {
        if (sr >= 195) return 'BLISTERING SR';
        if (sr >= 160) return 'HIGH SR';
        if (sr < 125) return 'LOW SR ANCHOR';
        return 'BALANCED';
    }
    if (format === Format.ODI) {
        if (sr >= 115) return 'BLISTERING SR';
        if (sr >= 95) return 'HIGH SR';
        if (sr < 72) return 'LOW SR ANCHOR';
        return 'BALANCED';
    }
    if (format === Format.SHIELD) {
        if (sr >= 75) return 'BLISTERING SR';
        if (sr >= 58) return 'HIGH SR';
        if (sr < 42) return 'LOW SR ANCHOR';
        return 'BALANCED';
    }
    // T20 default
    if (sr >= 165) return 'BLISTERING SR';
    if (sr >= 140) return 'HIGH SR';
    if (sr < 115) return 'LOW SR ANCHOR';
    return 'BALANCED';
};

export const computeDuelMatchupStats = (
    batter: Player,
    bowler: Player,
    bowlingTeamId: string | undefined,
    bowlingTeamName: string | undefined,
    battingTeamName: string | undefined,
    isChasing: boolean,
    format: Format,
    gameData?: GameData | null,
    liveBatterRuns?: number,
    liveBatterBalls?: number
): DuelMatchupStats => {
    const batterOvr = getPlayerOvr(batter);
    const bowlerOvr = getPlayerOvr(bowler);
    const rivalry = getMatchRivalryInfo(battingTeamName || '', bowlingTeamName || '', gameData);

    let h2hBalls = 0;
    let h2hRuns = 0;
    let h2hDismissals = 0;
    let h2hFours = 0;
    let h2hSixes = 0;
    let lastDismissalText: string | undefined;

    let batVsTeamMatches = 0;
    let batVsTeamRuns = 0;
    let batVsTeamBalls = 0;
    let batVsTeamOuts = 0;
    let batVsTeamHS = 0;
    let batVsTeam50s = 0;

    let bowlVsTeamMatches = 0;
    let bowlVsTeamWkts = 0;
    let bowlVsTeamRuns = 0;
    let bowlVsTeamBalls = 0;
    let bowlBestW = -1;
    let bowlBestR = 999;

    let chasingRuns = 0;
    let chasingBalls = 0;
    let chasingOuts = 0;
    let settingRuns = 0;
    let settingBalls = 0;
    let settingOuts = 0;

    // Include stored records as baseline if present
    const storedH2H = gameData?.records?.batterVsBowler?.find(
        r => r.batterId === batter.id && r.bowlerId === bowler.id
    );
    if (storedH2H) {
        h2hBalls += storedH2H.balls || 0;
        h2hRuns += storedH2H.runs || 0;
        h2hDismissals += storedH2H.dismissals || 0;
    }

    const allMatches = getAllHistoricalMatches(gameData);
    const processInning = (inn: Inning | undefined, oppTeamId: string | undefined, isChaseInn: boolean) => {
        if (!inn) return;

        // H2H deliveries scan (only if storedH2H didn't already cover them or to enrich boundaries)
        if (Array.isArray(inn.deliveries) && inn.deliveries.length > 0 && !storedH2H) {
            for (const d of inn.deliveries) {
                if (d.strikerId === batter.id && d.bowlerId === bowler.id) {
                    h2hBalls++;
                    h2hRuns += d.runs || 0;
                    if (d.runs === 4) h2hFours++;
                    if (d.isSix || d.runs === 6) h2hSixes++;
                    if (d.isWicket) {
                        h2hDismissals++;
                        if (d.dismissalText) lastDismissalText = d.dismissalText;
                    }
                }
            }
        }

        // Batting stats: chasing vs setting + vs Team
        const batPerf = inn.batting?.find(b => b.playerId === batter.id);
        if (batPerf && (batPerf.balls > 0 || batPerf.runs > 0 || batPerf.isOut)) {
            if (isChaseInn) {
                chasingRuns += batPerf.runs;
                chasingBalls += batPerf.balls;
                if (batPerf.isOut) chasingOuts++;
            } else {
                settingRuns += batPerf.runs;
                settingBalls += batPerf.balls;
                if (batPerf.isOut) settingOuts++;
            }
            if (bowlingTeamId && oppTeamId === bowlingTeamId) {
                batVsTeamMatches++;
                batVsTeamRuns += batPerf.runs;
                batVsTeamBalls += batPerf.balls;
                if (batPerf.isOut) batVsTeamOuts++;
                if (batPerf.runs > batVsTeamHS) batVsTeamHS = batPerf.runs;
                if (batPerf.runs >= 50) batVsTeam50s++;
            }
        }

        // Bowling stats vs opponent batting team
        const bowlPerf = inn.bowling?.find(b => b.playerId === bowler.id);
        if (bowlPerf && bowlPerf.ballsBowled > 0 && bowlingTeamId && inn.teamId !== bowlingTeamId) {
            // Check only matches where bowler's team played batter's current team
            if (inn.teamId === oppTeamId) {
                bowlVsTeamMatches++;
                bowlVsTeamWkts += bowlPerf.wickets;
                bowlVsTeamRuns += bowlPerf.runsConceded;
                bowlVsTeamBalls += bowlPerf.ballsBowled;
                if (
                    bowlPerf.wickets > bowlBestW ||
                    (bowlPerf.wickets === bowlBestW && bowlPerf.runsConceded < bowlBestR)
                ) {
                    bowlBestW = bowlPerf.wickets;
                    bowlBestR = bowlPerf.runsConceded;
                }
            }
        }
    };

    const battingTeam = findTeamByNameOrId(gameData, battingTeamName);
    for (const m of allMatches) {
        const firstId = m.firstInning?.teamId;
        const secondId = m.secondInning?.teamId;
        processInning(m.firstInning, secondId, false);
        processInning(m.secondInning, firstId, true);
        if (m.thirdInning) processInning(m.thirdInning, secondId, false);
        if (m.fourthInning) processInning(m.fourthInning, firstId, true);
        // Fallback bowler vs batting team when bowling against batter's franchise
        if (battingTeam && secondId === battingTeam.id) {
            // already handled above via oppTeamId
        }
    }

    // Also include career stats as gentle baseline if no match history yet so cards never feel blank
    const careerFormatStats = batter.stats?.[format];
    if (chasingBalls === 0 && settingBalls === 0 && careerFormatStats && careerFormatStats.ballsFaced > 0) {
        const baseSR = (careerFormatStats.runs / careerFormatStats.ballsFaced) * 100;
        const halfRuns = Math.round(careerFormatStats.runs * 0.5);
        const halfBalls = Math.round(careerFormatStats.ballsFaced * 0.5);
        const halfOuts = Math.max(0, Math.round(careerFormatStats.matches * 0.35));
        settingRuns = halfRuns;
        settingBalls = halfBalls;
        settingOuts = halfOuts;
        // Slight realistic chasing variance based on composure/temperament
        const chaseFactor = (batter.battingSkill || 70) >= 80 ? 1.06 : 0.94;
        chasingRuns = Math.round(halfRuns * chaseFactor);
        chasingBalls = Math.max(1, halfBalls);
        chasingOuts = Math.max(0, halfOuts);
        if (baseSR > 0 && batVsTeamMatches === 0 && careerFormatStats.runs > 0) {
            // Keep vs-team as honest 0 if never met in history
        }
    }

    const h2hSR = h2hBalls > 0 ? Math.round((h2hRuns / h2hBalls) * 100) : 0;
    const batVsTeamAvg = batVsTeamOuts > 0 ? Number((batVsTeamRuns / batVsTeamOuts).toFixed(1)) : batVsTeamRuns;
    const batVsTeamSR = batVsTeamBalls > 0 ? Math.round((batVsTeamRuns / batVsTeamBalls) * 100) : 0;
    const bowlVsTeamEcon = bowlVsTeamBalls > 0 ? Number(((bowlVsTeamRuns / bowlVsTeamBalls) * 6).toFixed(2)) : 0;

    const chasingAvg = chasingOuts > 0 ? Number((chasingRuns / chasingOuts).toFixed(1)) : chasingRuns;
    const chasingSR = chasingBalls > 0 ? Math.round((chasingRuns / chasingBalls) * 100) : 0;
    const settingAvg = settingOuts > 0 ? Number((settingRuns / settingOuts).toFixed(1)) : settingRuns;
    const settingSR = settingBalls > 0 ? Math.round((settingRuns / settingBalls) * 100) : 0;

    const activeMode: 'CHASING' | 'SETTING' = isChasing ? 'CHASING' : 'SETTING';
    const liveSR =
        liveBatterBalls && liveBatterBalls >= 6 && typeof liveBatterRuns === 'number'
            ? Math.round((liveBatterRuns / liveBatterBalls) * 100)
            : 0;
    const activeSR = liveSR > 0 ? liveSR : activeMode === 'CHASING' ? chasingSR : settingSR;
    const activeAvg = activeMode === 'CHASING' ? chasingAvg : settingAvg;

    const tempoSR = activeSR > 0 ? activeSR : Math.round((batter.battingSkill || 70) * 1.65);
    const batterTempoTag = getTempoTag(tempoSR, format);

    const isStarShowdown =
        (batterOvr >= 74 && bowlerOvr >= 72) ||
        (rivalry.isDerby && batterOvr >= 68 && bowlerOvr >= 68);

    const shortBat = batter.name.split(' ').slice(-1)[0];
    const shortBowl = bowler.name.split(' ').slice(-1)[0];
    const duelHeadline = rivalry.isDerby
        ? `${shortBowl} vs ${shortBat} · ${rivalry.derbyTitle}`
        : `${shortBowl} vs ${shortBat} · Star Showdown`;

    const h2hPart =
        h2hBalls > 0
            ? `H2H: ${h2hRuns}(${h2hBalls}) SR ${h2hSR}, ${h2hDismissals}w`
            : `Fresh H2H duel`;
    const teamPart =
        batVsTeamMatches > 0
            ? `vs ${bowlingTeamName || 'opp'}: ${batVsTeamRuns}r @ ${batVsTeamAvg}`
            : `vs ${bowlingTeamName || 'opp'}: first meeting`;
    const sitPart =
        activeMode === 'CHASING'
            ? chasingBalls > 0
                ? `Chasing SR ${chasingSR} (${batterTempoTag})`
                : `Chasing mode (${batterTempoTag})`
            : settingBalls > 0
                ? `Setting SR ${settingSR} (${batterTempoTag})`
                : `Setting mode (${batterTempoTag})`;

    const commentaryLine = `🔥 ${rivalry.isDerby ? 'DERBY DUEL' : 'KEY CLASH'}: ${bowler.name} faces ${batter.name} — ${h2hPart} · ${teamPart} · ${sitPart}.`;

    return {
        batterId: batter.id,
        batterName: batter.name,
        batterOvr,
        bowlerId: bowler.id,
        bowlerName: bowler.name,
        bowlerOvr,
        isStarShowdown,
        isDerby: rivalry.isDerby,
        derbyTitle: rivalry.derbyTitle,
        h2h: {
            balls: h2hBalls,
            runs: h2hRuns,
            dismissals: h2hDismissals,
            strikeRate: h2hSR,
            fours: h2hFours,
            sixes: h2hSixes,
            lastDismissalText,
        },
        batterVsTeam: {
            matches: batVsTeamMatches,
            runs: batVsTeamRuns,
            outs: batVsTeamOuts,
            average: batVsTeamAvg,
            strikeRate: batVsTeamSR,
            highestScore: batVsTeamHS,
            fifties: batVsTeam50s,
        },
        bowlerVsTeam: {
            matches: bowlVsTeamMatches,
            wickets: bowlVsTeamWkts,
            runsConceded: bowlVsTeamRuns,
            ballsBowled: bowlVsTeamBalls,
            economy: bowlVsTeamEcon,
            bestWickets: bowlBestW >= 0 ? bowlBestW : 0,
            bestRuns: bowlBestR < 999 ? bowlBestR : 0,
        },
        batterSituational: {
            chasingRuns,
            chasingBalls,
            chasingOuts,
            chasingAvg,
            chasingSR,
            settingRuns,
            settingBalls,
            settingOuts,
            settingAvg,
            settingSR,
            activeMode,
            activeSR,
            activeAvg,
        },
        batterTempoTag,
        duelHeadline,
        commentaryLine,
    };
};

export const generateRivalryNewsAndTrolls = (
    match: Match,
    gameData: GameData,
    result?: MatchResult
): NewsArticle[] => {
    const articles: NewsArticle[] = [];
    const rivalry = getMatchRivalryInfo(match.teamA, match.teamB, gameData, match.group);
    const teamA = findTeamByNameOrId(gameData, match.teamA);
    const teamB = findTeamByNameOrId(gameData, match.teamB);
    const { batterA, bowlerB, batterB, bowlerA } = pickKeyDuelPlayers(teamA, teamB);
    const date = match.date || `S${gameData.currentSeason}`;
    const stamp = Date.now();

    // 1. Pre-match Derby / Situation + Star Duel Preview
    if (!result && (rivalry.isDerby || rivalry.intensity !== 'COMPETITIVE' || (batterA && bowlerB))) {
        const duelText =
            batterA && bowlerB
                ? `${batterA.name} vs ${bowlerB.name}`
                : `${match.teamA} vs ${match.teamB}`;
        articles.push({
            id: `derby-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
            headline: rivalry.isDerby
                ? `${rivalry.derbyTitle.toUpperCase()}: ${match.teamA} vs ${match.teamB}`
                : `${rivalry.situationLabel}: ${match.teamA} vs ${match.teamB}`,
            date,
            excerpt: `${rivalry.situationLabel} · Key clash: ${duelText}.`,
            content: `${match.teamA} and ${match.teamB} collide in a high-voltage ${gameData.currentFormat} showdown. ${rivalry.totalMeetings > 0 ? `All-time head-to-head stands at ${match.teamA} ${rivalry.headToHeadWinsA}–${rivalry.headToHeadWinsB} ${match.teamB}.` : 'Both rivals eye bragging rights in their latest chapter.'} All eyes lock onto ${duelText}${batterB && bowlerA ? ` and ${batterB.name} taking on ${bowlerA.name}` : ''}.`,
            type: rivalry.isDerby ? 'derby' : 'rivalry',
            priority: rivalry.intensity === 'EXTREME' ? 'major' : 'important',
            category: 'Derby & Rivalry',
            involvedTeams: [match.teamA, match.teamB],
            involvedPlayers: [
                ...(batterA ? [{ playerId: batterA.id, playerName: batterA.name, roleLabel: `${match.teamA} Star Bat` }] : []),
                ...(bowlerB ? [{ playerId: bowlerB.id, playerName: bowlerB.name, roleLabel: `${match.teamB} Strike Bowler` }] : []),
            ],
            situationLabel: rivalry.situationLabel,
            duelHeadline: duelText,
        });
    }

    // 2. Player Challenge quote (pre-match)
    if (!result && batterA && bowlerB) {
        const challengerIsBowler = Math.random() > 0.5;
        const challenger = challengerIsBowler ? bowlerB : batterA;
        const target = challengerIsBowler ? batterA : bowlerB;
        const chTeam = challengerIsBowler ? match.teamB : match.teamA;
        const quote = challengerIsBowler
            ? `People talk about ${target.name}'s reputation, but under lights with the new ball nobody plays late swing comfortably. Let's see how he handles the first spell.`
            : `${target.name} bowls quick, sure — but if he misses his length by a foot on this deck, it's going into the stands. ${chTeam} came to make a statement.`;
        articles.push({
            id: `challenge-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
            headline: `FIREWORKS: ${challenger.name} Calls Out ${target.name} Ahead of Clash`,
            date,
            excerpt: `${challenger.name} lays down the gauntlet before ${match.teamA} vs ${match.teamB}.`,
            content: `Tensions boiled over ahead of the fixture after ${challenger.name} openly challenged rival spearhead ${target.name} in front of reporters.`,
            type: 'challenge',
            priority: 'important',
            category: 'Player Challenge',
            relatedPlayerId: challenger.id,
            relatedPlayerName: challenger.name,
            relatedTeamName: chTeam,
            involvedTeams: [match.teamA, match.teamB],
            involvedPlayers: [
                { playerId: challenger.id, playerName: challenger.name, roleLabel: 'Challenger' },
                { playerId: target.id, playerName: target.name, roleLabel: 'Target' },
            ],
            quoteText: quote,
            quoteAuthor: `${challenger.name} (${chTeam})`,
            situationLabel: rivalry.situationLabel,
        });
    }

    // 3. Team Trolling / Banter article (pre-match or post-match)
    if (result) {
        const winner = gameData.teams.find(t => t.id === result.winnerId);
        const loser = gameData.teams.find(t => t.id === result.loserId);
        if (winner && loser) {
            const trollQuotes = [
                `Admin check: has anyone seen ${loser.name}'s middle order? Still missing since the powerplay.`,
                `Thanks for the easy 2 points, ${loser.name}. We'll send the replay link whenever you're ready.`,
                `All that pre-match noise from ${loser.name}... and they folded faster than a deckchair.`,
            ];
            articles.push({
                id: `troll-post-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
                headline: `SAVAGE: ${winner.name} Trolls ${loser.name} Online After Victory`,
                date,
                excerpt: `${winner.name} admin sparks viral meltdown after beating ${loser.name}.`,
                content: `Within minutes of sealing victory (${result.summary}), ${winner.name}'s official desk fired off a cheeky post mocking ${loser.name}'s pre-match bravado. Rival fans flooded the comments demanding a rematch.`,
                type: 'troll',
                priority: 'major',
                category: 'Team Banter & Trolls',
                relatedTeamId: winner.id,
                relatedTeamName: winner.name,
                trollTargetTeam: loser.name,
                involvedTeams: [winner.name, loser.name],
                quoteText: trollQuotes[Math.floor(Math.random() * trollQuotes.length)],
                quoteAuthor: `@${winner.name.replace(/\s+/g, '')}Official`,
                situationLabel: `${gameData.currentFormat} Banter War`,
            });
        }
    } else if (Math.random() < 0.85 || rivalry.isDerby) {
        const trollingTeam = Math.random() > 0.5 ? match.teamA : match.teamB;
        const targetTeam = trollingTeam === match.teamA ? match.teamB : match.teamA;
        const preTrolls = [
            `Good morning to everyone except ${targetTeam}, who are still figuring out who opens tomorrow.`,
            `Booked the victory bus early. ${targetTeam}'s bowlers looked tired just watching our net session.`,
            `Reminder: form speaks louder than throwback clips, ${targetTeam}. See you under the lights.`,
        ];
        articles.push({
            id: `troll-pre-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
            headline: `ADMIN WARS: ${trollingTeam} Roasts ${targetTeam} Before ${rivalry.isDerby ? rivalry.derbyTitle : 'Showdown'}`,
            date,
            excerpt: `Cheeky pre-match banter heats up social timelines ahead of kickoff.`,
            content: `Social media exploded after ${trollingTeam}'s official handle aimed a pointed jab at arch-rivals ${targetTeam} ahead of their ${gameData.currentFormat} meeting.`,
            type: 'troll',
            priority: 'normal',
            category: 'Team Banter & Trolls',
            relatedTeamName: trollingTeam,
            trollTargetTeam: targetTeam,
            involvedTeams: [trollingTeam, targetTeam],
            quoteText: preTrolls[Math.floor(Math.random() * preTrolls.length)],
            quoteAuthor: `@${trollingTeam.replace(/\s+/g, '')}Official`,
            situationLabel: rivalry.derbyTitle,
        });
    }

    return articles;
};

export const generateRivalrySikePosts = (
    match: Match,
    gameData: GameData,
    result?: MatchResult
): SikePost[] => {
    const now = 'Just now';
    const stamp = Date.now();
    const rivalry = getMatchRivalryInfo(match.teamA, match.teamB, gameData, match.group);
    const teamA = findTeamByNameOrId(gameData, match.teamA);
    const teamB = findTeamByNameOrId(gameData, match.teamB);
    const { batterA, bowlerB } = pickKeyDuelPlayers(teamA, teamB);
    const posts: SikePost[] = [];

    if (result) {
        const winner = gameData.teams.find(t => t.id === result.winnerId);
        const loser = gameData.teams.find(t => t.id === result.loserId);
        if (winner && loser) {
            posts.push({
                id: `sike-troll-${stamp}`,
                authorName: `${winner.name} Official`,
                authorHandle: `@${winner.name.replace(/\s+/g, '').toLowerCase()}`,
                authorRole: 'team',
                personaTag: 'BANTER ADMIN',
                teamTag: winner.name,
                isVerified: true,
                content: `Dear ${loser.name}, keep the receipt — that ${gameData.currentFormat} lesson was free of charge. 😂🔥 ${result.summary}`,
                timestamp: now,
                likes: Math.floor(8200 + Math.random() * 14000),
                reposts: Math.floor(2100 + Math.random() * 5200),
                replies: 3,
                hashtags: [`#${winner.name.replace(/\s+/g, '')}`, `#${loser.name.replace(/\s+/g, '')}`, '#BanterWar'],
                viralBadge: 'SAVAGE TROLL',
                repliesList: [
                    {
                        id: `rep-${stamp}-1`,
                        authorName: `${loser.name} Diehard`,
                        authorHandle: `@${loser.name.replace(/\s+/g, '').toLowerCase()}fan`,
                        authorRole: 'rival_fan',
                        personaTag: 'RIVAL FAN',
                        content: `Enjoy it while it lasts. Next derby we're coming back with receipts!`,
                        timestamp: now,
                        likes: Math.floor(400 + Math.random() * 900),
                    },
                    {
                        id: `rep-${stamp}-2`,
                        authorName: 'CricketMemeFactory',
                        authorHandle: '@cmf_daily',
                        authorRole: 'meme',
                        personaTag: 'MEME PAGE',
                        content: `Admin chose violence before the trophy even cooled down 💀`,
                        timestamp: now,
                        likes: Math.floor(1200 + Math.random() * 2400),
                    },
                ],
            });
        }
    } else if (batterA && bowlerB) {
        posts.push({
            id: `sike-challenge-${stamp}`,
            authorName: bowlerB.name,
            authorHandle: `@${bowlerB.name.replace(/\s+/g, '').toLowerCase()}`,
            authorRole: 'player',
            personaTag: 'DIRECT CHALLENGE',
            teamTag: match.teamB,
            isVerified: true,
            content: `${rivalry.isDerby ? `${rivalry.derbyTitle} hits different.` : 'Big night ahead.'} Hey @${batterA.name.replace(/\s+/g, '').toLowerCase()} — see you in the powerplay. One good ball is all it takes. 🎯🔥`,
            timestamp: now,
            likes: Math.floor(11000 + Math.random() * 19000),
            reposts: Math.floor(3400 + Math.random() * 6800),
            replies: 2,
            hashtags: ['#PlayerChallenge', `#${rivalry.isDerby ? 'DerbyDay' : 'Showdown'}`],
            viralBadge: rivalry.isDerby ? 'DERBY HEAT' : 'CHALLENGE',
            repliesList: [
                {
                    id: `rep-${stamp}-c1`,
                    authorName: batterA.name,
                    authorHandle: `@${batterA.name.replace(/\s+/g, '').toLowerCase()}`,
                    authorRole: 'player',
                    personaTag: 'STAR BATTER',
                    content: `Pitch it up then. Fans deserve fireworks under the lights! 💥`,
                    timestamp: now,
                    likes: Math.floor(5500 + Math.random() * 9500),
                },
            ],
        });
    }

    return posts;
};

export const buildFanPlayerPollCandidates = (
    gameData: GameData,
    topicHint = ''
): FanPollCandidate[] => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const out: FanPollCandidate[] = [];
    const seen = new Set<string>();
    const lowerHint = topicHint.toLowerCase();
    const wantsSignings =
        lowerHint.includes('sign') ||
        lowerHint.includes('buy') ||
        lowerHint.includes('trade') ||
        lowerHint.includes('auction') ||
        lowerHint.includes('target') ||
        lowerHint.includes('transfer');

    const push = (p: Player, teamName: string, tag: FanPollCandidate['tag']) => {
        if (!p || seen.has(p.id)) return;
        seen.add(p.id);
        out.push({
            playerId: p.id,
            playerName: p.name,
            role: p.role,
            ovr: getPlayerOvr(p),
            teamName,
            tag,
        });
    };

    const userSquadSorted = [...(userTeam?.squad || [])].sort((a, b) => getPlayerOvr(b) - getPlayerOvr(a));
    const rivalPlayers: { player: Player; teamName: string }[] = [];
    const contractedIds = new Set<string>();
    gameData.teams.forEach(t => {
        t.squad.forEach(p => {
            contractedIds.add(p.id);
            if (t.id !== gameData.userTeamId) {
                rivalPlayers.push({ player: p, teamName: t.name });
            }
        });
    });
    rivalPlayers.sort((a, b) => getPlayerOvr(b.player) - getPlayerOvr(a.player));
    const freeAgents = (gameData.allPlayers || [])
        .filter(p => !contractedIds.has(p.id))
        .sort((a, b) => getPlayerOvr(b) - getPlayerOvr(a));

    if (wantsSignings) {
        freeAgents.slice(0, 6).forEach(p => push(p, 'Free Agent', 'Free Agent'));
        rivalPlayers.slice(0, 6).forEach(r => push(r.player, r.teamName, 'Rival Star'));
        userSquadSorted.slice(0, 4).forEach(p => push(p, userTeam?.name || 'Squad', 'Squad'));
    } else {
        userSquadSorted.slice(0, 8).forEach(p => push(p, userTeam?.name || 'Squad', 'Squad'));
        freeAgents.slice(0, 4).forEach(p => push(p, 'Free Agent', 'Free Agent'));
        rivalPlayers.slice(0, 6).forEach(r => push(r.player, r.teamName, 'Rival Star'));
    }

    return out;
};
