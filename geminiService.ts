import { MatchResult, GameData, Message, Player, Format, SikePost, SikeReply, PressOption, PressPlayerPollOption, PressPlayerPollRecord } from './types';

export type PressConferenceTopic =
    | 'POST_MATCH'
    | 'TROPHY_WIN'
    | 'DIRECT_SIGNING'
    | 'AUCTION_RESULTS'
    | 'GENERAL';

export interface PressConferenceOpening {
    journalistName: string;
    journalistHandle: string;
    journalistOutlet: string;
    question: string;
    options: PressOption[];
    isOnline: boolean;
}

export interface PressConferenceReactionBundle {
    fanImpact: number;
    moraleImpact: number;
    reactions: SikePost[];
    isOnline: boolean;
}

export interface LivePressQuickOption {
    type: 'calm' | 'respectful' | 'aggressive' | 'ignore';
    label: string;
    text: string;
}

export interface LivePressQuestionItem {
    id: string;
    speakerName: string;
    speakerHandle: string;
    speakerOutlet: string;
    speakerRole: 'journalist' | 'fan' | 'rival_fan';
    memoryCallback: string;
    question: string;
    quickOptions: LivePressQuickOption[];
}

export interface LivePressQASession {
    briefingTitle: string;
    questions: LivePressQuestionItem[];
    isOnline: boolean;
}

export interface LivePressEvaluation {
    buzzBoost: number;
    fanImpact: number;
    moraleImpact: number;
    roomReactions: {
        speakerName: string;
        mood: 'impressed' | 'skeptical' | 'heated' | 'excited';
        note: string;
    }[];
    extractedPromises: {
        journalistName: string;
        promiseText: string;
    }[];
    mediaHeadlines: {
        headline: string;
        tone: 'positive' | 'mixed' | 'critical';
    }[];
    rivalStances: {
        teamName: string;
        take: string;
    }[];
    socialReactions: SikePost[];
    isOnline: boolean;
}

export interface PressReleaseDispatchResult {
    dispatchSummary: string;
    desiresSynthesis: string;
    buzzBoost: number;
    fanImpact: number;
    rankedDesires: {
        desire: string;
        demandLevel: 'High' | 'Moderate' | 'Niche';
    }[];
    vocalResponses: {
        personaName: string;
        personaHandle: string;
        category: string;
        sentiment: 'excited' | 'curious' | 'skeptical' | 'demanding';
        wish: string;
        thought: string;
        directAnswer: string;
    }[];
    journalistTakes: {
        journalistName: string;
        outlet: string;
        expectationLogged: string;
        take: string;
    }[];
    mediaHeadlines: {
        headline: string;
        tone: 'positive' | 'mixed' | 'critical';
    }[];
    isOnline: boolean;
}

async function fetchJsonWithTimeout(url: string, body: unknown, timeoutMs = 26000): Promise<any | null> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: controller.signal,
        });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

export const buildPressRecentEvents = (gameData: GameData): string[] => {
    const events: string[] = [];
    const fmt = gameData.currentFormat;
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const results = (gameData.matchResults?.[fmt] || []).slice(-3);
    for (const r of results) {
        events.push(`Match ${r.matchNumber}: ${r.summary} (MOM: ${r.manOfTheMatch?.playerName || 'N/A'})`);
    }
    const standings = gameData.standings?.[fmt] || [];
    const rankIdx = standings.findIndex(s => s.teamId === gameData.userTeamId);
    if (rankIdx >= 0 && standings[rankIdx]) {
        const st = standings[rankIdx];
        events.push(`Table Rank #${rankIdx + 1}: ${st.played}P ${st.won}W ${st.lost}L (${st.points} pts, NRR ${st.netRunRate >= 0 ? '+' : ''}${st.netRunRate.toFixed(2)})`);
    }
    if (userTeam) {
        const stars = [...userTeam.squad]
            .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill))
            .slice(0, 3)
            .map(p => `${p.name} (OVR ${Math.max(p.battingSkill, p.secondarySkill)})`);
        events.push(`${userTeam.name} core: ${stars.join(', ')}; Purse PKR ${userTeam.purse.toFixed(1)} Cr`);
    }
    return events;
};

const getSystemInstruction = (gameData: GameData) => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const currentFormat = gameData.currentFormat;
    const currentSeason = gameData.currentSeason;

    const allInGamePlayers = gameData.allPlayers.slice(0, 120).map(p => {
        const team = gameData.teams.find(t => t.squad.some(sp => sp.id === p.id));
        const currentStats = p.stats[currentFormat] || {
            runs: 0, wickets: 0, average: 0, strikeRate: 0, economy: 0, matches: 0, highestScore: 0, hundreds: 0, fifties: 0, bestBowling: '0/0'
        };
        const injuryInfo = p.injury ? ` [INJURED: ${p.injury.text}]` : '';
        return `- ${p.name} (${p.role}, Team: ${team?.name || 'Pool'}, Bat: ${p.battingSkill}, Bowl: ${p.secondarySkill}, Foreign: ${p.isForeign ? 'Yes' : 'No'})${injuryInfo} | ${currentFormat}: ${currentStats.runs}r (Avg ${(currentStats.average || 0).toFixed(1)}, SR ${(currentStats.strikeRate || 0).toFixed(1)}), ${currentStats.wickets}w (Econ ${(currentStats.economy || 0).toFixed(2)})`;
    }).join('\n');

    const currentStandings = (gameData.standings[currentFormat] || []).map((s, idx) =>
        `#${idx + 1} ${s.teamName} - P:${s.played} W:${s.won} L:${s.lost} Pts:${s.points} NRR:${s.netRunRate >= 0 ? '+' : ''}${s.netRunRate.toFixed(3)}`
    ).join('\n');

    const recentResults = (gameData.matchResults[currentFormat] || []).slice(-5).map(r =>
        `- ${r.matchNumber}: ${r.summary} (MOM: ${r.manOfTheMatch?.playerName || 'N/A'})`
    ).join('\n');

    return `You are "Signify", an expert AI cricket manager assistant for '${userTeam?.name}'.
Refer ONLY to in-game players listed below. Keep answers concise, analytical, and accurate to PKR currency and league rules (18-24 squad size, max 9 foreign in squad, max 4 foreign in Playing XI depending on format).
Season: ${currentSeason} | Format: ${currentFormat}
User Team: ${userTeam?.name} (Purse: PKR ${(userTeam?.purse || 0).toFixed(1)} Cr) | Squad: ${userTeam?.squad.length || 0}/24

Standings (${currentFormat}):
${currentStandings || 'No standings yet.'}

Recent Matches:
${recentResults || 'No matches played yet.'}

Players:
${allInGamePlayers}`;
};

export async function* streamAssistantResponse(
    prompt: string,
    history: Message[],
    gameData: GameData
): AsyncGenerator<string> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        yield 'Signify is offline right now. Reconnect to query live tactical insights.';
        return;
    }

    try {
        const res = await fetch('/api/gemini/chat-stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt,
                history: history.slice(-10),
                systemInstruction: getSystemInstruction(gameData),
            }),
        });

        if (!res.ok || !res.body) {
            const errJson = await res.json().catch(() => ({}));
            yield errJson.error || 'Could not reach the strategy room right now.';
            return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith('data:')) continue;
                const payload = trimmed.slice(5).trim();
                if (payload === '[DONE]') return;
                try {
                    const obj = JSON.parse(payload);
                    if (obj.delta) yield obj.delta;
                    else if (obj.error) yield `\n${obj.error}`;
                } catch {
                    // ignore partial keepalive
                }
            }
        }
    } catch {
        yield "I'm having trouble connecting to the strategy room. Please check your connection.";
    }
}

async function callGeminiText(prompt: string, systemInstruction?: string, thinkingLevel: 'low' | 'medium' = 'low'): Promise<string | null> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    try {
        const res = await fetch('/api/gemini/text', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, systemInstruction, thinkingLevel }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        return typeof data.text === 'string' && data.text.trim() ? data.text.trim() : null;
    } catch {
        return null;
    }
}

export const generateMatchAnalysis = async (matchResult: MatchResult): Promise<string> => {
    const prompt = `Analyze this cricket match scorecard concisely (2 short paragraphs + key turning point).
Summary: ${matchResult.summary}
Man of Match: ${matchResult.manOfTheMatch?.playerName || 'N/A'} (${matchResult.manOfTheMatch?.summary || ''})`;
    const text = await callGeminiText(prompt);
    return text || `${matchResult.summary}. ${matchResult.manOfTheMatch?.playerName || 'The star performer'} swung the momentum with a decisive performance (${matchResult.manOfTheMatch?.summary || 'match-winning display'}).`;
};

export const generateDetailedMatchSummary = async (matchResult: MatchResult): Promise<string> => {
    const formatInningDetails = (inn?: any, num?: number) => {
        if (!inn) return '';
        const topBatters = [...inn.batting].sort((a: any, b: any) => b.runs - a.runs).slice(0, 3).map((b: any) => `${b.playerName} ${b.runs}(${b.balls})`).join(', ');
        const topBowlers = [...inn.bowling].sort((a: any, b: any) => b.wickets - a.wickets).slice(0, 2).map((b: any) => `${b.playerName} ${b.wickets}/${b.runsConceded}`).join(', ');
        return `Inning ${num} (${inn.teamName}): ${inn.score}/${inn.wickets} (${inn.overs}). Top Batters: ${topBatters}. Top Bowlers: ${topBowlers}.`;
    };

    const prompt = `Write an engaging 120-word sports journalist match report for this game:
Result: ${matchResult.summary}
MOM: ${matchResult.manOfTheMatch?.playerName || 'N/A'} (${matchResult.manOfTheMatch?.summary || ''})
${formatInningDetails(matchResult.firstInning, 1)}
${formatInningDetails(matchResult.secondInning, 2)}`;

    const text = await callGeminiText(prompt);
    return text || `${matchResult.summary}. ${matchResult.manOfTheMatch?.playerName || 'Standout performer'} earned Man of the Match honors (${matchResult.manOfTheMatch?.summary || ''}).`;
};

export const analyzePlayerWithAI = async (player: Player, format: Format, gameData: GameData): Promise<string> => {
    const team = gameData.teams.find(t => t.squad.some(sp => sp.id === player.id));
    const stats = player.stats[format] || { runs: 0, wickets: 0, average: 0, strikeRate: 0, economy: 0, matches: 0, highestScore: 0, hundreds: 0, fifties: 0, bestBowling: '0/0' };
    const prompt = `Provide a concise AI scout analysis for '${player.name}':
- Role: ${player.role}, Style: ${player.style}, Team: ${team?.name || 'Auction Pool'}
- Batting ${player.battingSkill}/99, Bowling ${player.secondarySkill}/99
- ${format}: ${stats.matches}m, ${stats.runs}r (Avg ${(stats.average || 0).toFixed(1)}, SR ${(stats.strikeRate || 0).toFixed(1)}, HS ${stats.highestScore}), ${stats.wickets}w (Econ ${(stats.economy || 0).toFixed(2)}, Best ${stats.bestBowling || 'N/A'})
Give 3 tight bullet points: Strengths, Weaknesses/Risks, and Ideal Match Role.`;

    const text = await callGeminiText(prompt, getSystemInstruction(gameData));
    return text || 'Could not generate online scout report while offline. Standard match statistics remain up to date.';
};

export const comparePlayersWithAI = async (playerA: Player, playerB: Player, format: Format, gameData: GameData): Promise<string> => {
    const statsA = playerA.stats[format] || { runs: 0, wickets: 0, average: 0, strikeRate: 0, economy: 0, matches: 0 };
    const statsB = playerB.stats[format] || { runs: 0, wickets: 0, average: 0, strikeRate: 0, economy: 0, matches: 0 };
    const prompt = `Compare ${playerA.name} vs ${playerB.name} in ${format}:
A: ${playerA.role}, Bat ${playerA.battingSkill}, Bowl ${playerA.secondarySkill}, ${statsA.runs}r (Avg ${(statsA.average || 0).toFixed(1)}), ${statsA.wickets}w (Econ ${(statsA.economy || 0).toFixed(2)}).
B: ${playerB.role}, Bat ${playerB.battingSkill}, Bowl ${playerB.secondarySkill}, ${statsB.runs}r (Avg ${(statsB.average || 0).toFixed(1)}), ${statsB.wickets}w (Econ ${(statsB.economy || 0).toFixed(2)}).
Deliver 3 crisp bullet points and a clear manager pick.`;

    const text = await callGeminiText(prompt, getSystemInstruction(gameData));
    return text || 'Could not generate online comparison while offline.';
};

const normalizeRole = (role: string): SikePost['authorRole'] => {
    const r = String(role || '').toLowerCase();
    if (r === 'rival_fan' || r === 'rival') return 'rival_fan';
    if (r === 'meme') return 'meme';
    if (r === 'journalist') return 'journalist';
    if (r === 'expert') return 'expert';
    if (r === 'news') return 'news';
    if (r === 'team') return 'team';
    if (r === 'player') return 'player';
    return 'fan';
};

export const generateSikeShareEventPosts = async (
    eventType: 'MATCH' | 'DIRECT_SIGNING' | 'AUCTION' | 'TROPHY',
    summary: string,
    gameData: GameData
): Promise<SikePost[]> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);

    if (typeof navigator !== 'undefined' && navigator.onLine !== false) {
        try {
            const res = await fetch('/api/gemini/sike-share', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventType,
                    summary,
                    userTeamName: userTeam?.name || 'Franchise',
                    rivalTeamNames: rivals.slice(0, 6),
                    format: gameData.currentFormat,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data.posts) && data.posts.length > 0) {
                    return data.posts.map((item: any, idx: number) => ({
                        id: `post-ai-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
                        authorName: item.authorName || 'Cricket Pulse',
                        authorHandle: item.authorHandle || `@cricketpulse_${idx}`,
                        authorRole: normalizeRole(item.authorRole),
                        personaTag: item.personaTag || undefined,
                        teamTag: item.teamTag || undefined,
                        isVerified: Boolean(item.isVerified),
                        content: item.content || summary,
                        timestamp: 'Just now',
                        likes: Number(item.likes) || 420 + idx * 180,
                        reposts: Number(item.reposts) || 75 + idx * 35,
                        replies: Number(item.replies) || 18 + idx * 9,
                    }));
                }
            }
        } catch {
            // Fall through to structured offline personas
        }
    }

    // Offline / fallback distinct multi-persona posts
    const uName = userTeam?.name || 'Kings';
    const rivalName = rivals[Math.floor(Math.random() * Math.max(1, rivals.length))] || 'Lahore Lions';
    const tagHandle = rivalName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
    const ts = Date.now();
    return [
        {
            id: `post-off-j-${ts}`,
            authorName: 'Sajid Mahmood · CricDesk',
            authorHandle: '@sajid_cricdesk',
            authorRole: 'journalist',
            personaTag: 'Senior Correspondent',
            isVerified: true,
            content: `📰 ${eventType === 'DIRECT_SIGNING' ? 'DIRECT SIGNING BUZZ' : eventType === 'AUCTION' ? 'AUCTION VERDICT' : eventType === 'TROPHY' ? 'CHAMPIONS DESK' : 'MATCH REPORT'}: ${summary}`,
            timestamp: 'Just now',
            likes: 1120,
            reposts: 265,
            replies: 64,
        },
        {
            id: `post-off-f-${ts}`,
            authorName: `${uName} Ultras`,
            authorHandle: `@${uName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 9)}_ultras`,
            authorRole: 'fan',
            personaTag: `${uName} Diehard`,
            isVerified: false,
            content: `Pure scenes right now!! ${summary} Backing ${uName} all the way this season! 🔥🏏`,
            timestamp: 'Just now',
            likes: 890,
            reposts: 190,
            replies: 41,
        },
        {
            id: `post-off-r-${ts}`,
            authorName: `${rivalName} Faithful`,
            authorHandle: `@${tagHandle}_army`,
            authorRole: 'rival_fan',
            personaTag: `${rivalName} Fan`,
            teamTag: rivalName,
            isVerified: false,
            content: `Let them celebrate early — wait until they walk out against ${rivalName} under floodlights 👀🍿`,
            timestamp: 'Just now',
            likes: 540,
            reposts: 88,
            replies: 72,
        },
        {
            id: `post-off-m-${ts}`,
            authorName: 'Pavilion Meme XI',
            authorHandle: '@pavilionmemes',
            authorRole: 'meme',
            personaTag: 'Meme Account',
            isVerified: false,
            content: `Accountants and rival scouts looking at the screens after "${summary.slice(0, 85)}..." 😭📉🏏`,
            timestamp: 'Just now',
            likes: 2340,
            reposts: 610,
            replies: 115,
        },
    ];
};

export const generateSikeShareGeminiPosts = async (matchResult: MatchResult, gameData: GameData): Promise<SikePost[]> => {
    const winner = gameData.teams.find(t => t.id === matchResult.winnerId)?.name || 'Winner';
    const motm = matchResult.manOfTheMatch?.playerName || 'Star Performer';
    return generateSikeShareEventPosts(
        'MATCH',
        `${matchResult.matchNumber}: ${matchResult.summary}. ${winner} celebrate; MOM: ${motm} (${matchResult.manOfTheMatch?.summary || ''}).`,
        gameData
    );
};

export const generateReplyChainToPost = async (
    targetPost: SikePost,
    userReplyText: string,
    gameData: GameData
): Promise<SikeReply[]> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);

    if (typeof navigator !== 'undefined' && navigator.onLine !== false) {
        try {
            const res = await fetch('/api/gemini/sike-share', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventType: 'POST_REPLY',
                    userTeamName: userTeam?.name || 'Franchise',
                    rivalTeamNames: rivals.slice(0, 5),
                    targetPost: {
                        authorName: targetPost.authorName,
                        authorRole: targetPost.authorRole,
                        content: targetPost.content,
                    },
                    userReplyText,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data.replies) && data.replies.length > 0) {
                    return data.replies.map((r: any, idx: number) => ({
                        id: `rep-ai-${Date.now()}-${idx}`,
                        authorName: r.authorName || 'Cricket Supporter',
                        authorHandle: r.authorHandle || '@cric_voice',
                        authorRole: normalizeRole(r.authorRole),
                        personaTag: r.personaTag || undefined,
                        content: r.content || 'Huge statement from the boss!',
                        timestamp: 'Just now',
                        likes: 18 + idx * 11,
                    }));
                }
            }
        } catch {
            // fallback below
        }
    }

    const rival = rivals[Math.floor(Math.random() * Math.max(1, rivals.length))] || 'Rivals';
    return [
        {
            id: `rep-off-1-${Date.now()}`,
            authorName: targetPost.authorRole === 'rival_fan' ? `${rival} Banter` : `${userTeam?.name || 'Team'} Supporter`,
            authorHandle: targetPost.authorRole === 'rival_fan' ? '@rival_banter' : '@home_end',
            authorRole: targetPost.authorRole === 'rival_fan' ? 'rival_fan' : 'fan',
            personaTag: targetPost.authorRole === 'rival_fan' ? `${rival} Fan` : 'Supporter',
            content:
                targetPost.authorRole === 'rival_fan'
                    ? `Talk is cheap gaffer — let the scoreboard do the talking next game against ${rival}! 👀`
                    : `Love seeing the boss directly in the replies! Backing you 100% 🙌🔥`,
            timestamp: 'Just now',
            likes: 34,
        },
        {
            id: `rep-off-2-${Date.now()}`,
            authorName: 'Pavilion Meme XI',
            authorHandle: '@pavilionmemes',
            authorRole: 'meme',
            personaTag: 'Meme Page',
            content: `Gaffer really hopped on Sike Share personally to clap back 😭🍿 Screenshot saved!`,
            timestamp: 'Just now',
            likes: 92,
        },
    ];
};

export const generateInteractivePressConferenceOpening = async (
    topic: PressConferenceTopic,
    contextSummary: string,
    gameData: GameData
): Promise<PressConferenceOpening> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);

    if (typeof navigator !== 'undefined' && navigator.onLine !== false) {
        try {
            const res = await fetch('/api/gemini/press-conference', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'OPENING',
                    topic,
                    teamName: userTeam?.name || 'Franchise',
                    rivalNames: rivals.slice(0, 6),
                    format: gameData.currentFormat,
                    season: gameData.currentSeason,
                    contextSummary,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data.question && Array.isArray(data.options) && data.options.length > 0) {
                    return {
                        journalistName: data.journalistName || 'Zainab Abbas',
                        journalistHandle: data.journalistHandle || '@broadcast_press',
                        journalistOutlet: data.journalistOutlet || 'Broadcast Cricket',
                        question: data.question,
                        options: data.options.slice(0, 4).map((o: any) => ({
                            type: (['calm', 'respectful', 'aggressive', 'ignore'].includes(o.type) ? o.type : 'calm') as PressOption['type'],
                            label: o.label || 'Official Line',
                            text: o.text || '"We are focused on execution."',
                            moraleImpact: Number(o.moraleImpact) || 2,
                            fanImpact: Number(o.fanImpact) || 2,
                            boardImpact: Number(o.boardImpact) || 2,
                        })),
                        isOnline: true,
                    };
                }
            }
        } catch {
            // offline fallback below
        }
    }

    const questionByTopic: Record<PressConferenceTopic, { name: string; outlet: string; q: string }> = {
        DIRECT_SIGNING: {
            name: 'Sana Mir Desk',
            outlet: 'Cricket Central',
            q: `Bold PKR contracts and leadership clauses handed out before the auction! Did ${userTeam?.name} pay over the odds, or was locking these stars essential?`,
        },
        AUCTION_RESULTS: {
            name: 'Fawad Hussain',
            outlet: 'Pitch & Purse TV',
            q: `The gavel has fallen on the Season ${gameData.currentSeason} Mega Auction! Rival scouts question your balance — are you confident this 18–24 squad wins the title?`,
        },
        TROPHY_WIN: {
            name: 'Zainab Broadcast',
            outlet: 'World Cricket Live',
            q: `Champions!! Lifting the ${gameData.currentFormat} trophy under the lights — what defined this unforgettable championship run for ${userTeam?.name}?`,
        },
        POST_MATCH: {
            name: 'Alex Vance',
            outlet: 'Broadcast Cricket',
            q: `Fresh from the middle: ${contextSummary}. What was the decisive tactical call from the dugout today?`,
        },
        GENERAL: {
            name: 'Mazher Desk',
            outlet: 'Cricket Pulse',
            q: `Mid-campaign check-in with ${userTeam?.name}: how is the dressing room handling selection pressure and workload rotation?`,
        },
    };

    const pick = questionByTopic[topic] || questionByTopic.POST_MATCH;
    return {
        journalistName: pick.name,
        journalistHandle: `@${pick.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}`,
        journalistOutlet: pick.outlet,
        question: pick.q,
        options: [
            {
                type: 'calm',
                label: 'Measured & Tactical',
                text: '"We trusted our data, kept dressing room calm, and executed every plan cleanly."',
                moraleImpact: 4,
                fanImpact: 3,
                boardImpact: 4,
            },
            {
                type: 'respectful',
                label: 'Back Squad & Fans',
                text: '"Full credit to the players and our supporters — they carried the belief from ball one."',
                moraleImpact: 5,
                fanImpact: 6,
                boardImpact: 3,
            },
            {
                type: 'aggressive',
                label: 'Bold Statement',
                text: '"Let rival fans talk all they want — we built a fearless unit to dominate under pressure."',
                moraleImpact: 2,
                fanImpact: 8,
                boardImpact: -2,
            },
            {
                type: 'ignore',
                label: 'Short & Guarded',
                text: '"We prefer doing our talking out on the grass rather than in press headlines."',
                moraleImpact: -1,
                fanImpact: -2,
                boardImpact: 1,
            },
        ],
        isOnline: false,
    };
};

export const generatePressConferenceReactions = async (
    topic: PressConferenceTopic,
    contextSummary: string,
    questionPrompt: string,
    userReply: string,
    userTone: string,
    gameData: GameData
): Promise<PressConferenceReactionBundle> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);

    if (typeof navigator !== 'undefined' && navigator.onLine !== false) {
        try {
            const res = await fetch('/api/gemini/press-conference', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'REACT',
                    topic,
                    teamName: userTeam?.name || 'Franchise',
                    rivalNames: rivals.slice(0, 6),
                    format: gameData.currentFormat,
                    season: gameData.currentSeason,
                    contextSummary,
                    questionPrompt,
                    userReply,
                    userTone,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data.reactions) && data.reactions.length > 0) {
                    const posts: SikePost[] = data.reactions.map((r: any, idx: number) => ({
                        id: `post-press-rx-${Date.now()}-${idx}`,
                        authorName: r.authorName || 'Supporter',
                        authorHandle: r.authorHandle || `@pulse_${idx}`,
                        authorRole: normalizeRole(r.authorRole),
                        personaTag: r.personaTag || undefined,
                        teamTag: r.teamTag || undefined,
                        isVerified: normalizeRole(r.authorRole) === 'journalist',
                        content: r.content || userReply,
                        timestamp: 'Just now',
                        likes: Number(r.likes) || 400 + idx * 210,
                        reposts: Number(r.reposts) || 90 + idx * 45,
                        replies: 24 + idx * 12,
                    }));
                    return {
                        fanImpact: Number(data.fanImpact) || 4,
                        moraleImpact: Number(data.moraleImpact) || 3,
                        reactions: posts,
                        isOnline: true,
                    };
                }
            }
        } catch {
            // offline fallback below
        }
    }

    const uName = userTeam?.name || 'Team';
    const rivalName = rivals[Math.floor(Math.random() * Math.max(1, rivals.length))] || 'Rivals';
    const snippet = userReply.length > 75 ? `${userReply.slice(0, 75)}...` : userReply;
    const ts = Date.now();
    return {
        fanImpact: userTone === 'aggressive' ? 7 : userTone === 'ignore' ? -2 : 4,
        moraleImpact: userTone === 'ignore' ? -1 : 4,
        isOnline: false,
        reactions: [
            {
                id: `post-rx-fan-${ts}`,
                authorName: `${uName} Fan Club`,
                authorHandle: `@${uName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 9)}_fans`,
                authorRole: 'fan',
                personaTag: `${uName} Fan`,
                isVerified: false,
                content: `That presser quote "${snippet}" just fired up the whole fanbase! Behind the gaffer every step! 🔥🏏`,
                timestamp: 'Just now',
                likes: 940,
                reposts: 215,
                replies: 48,
            },
            {
                id: `post-rx-rival-${ts}`,
                authorName: `${rivalName} Corner`,
                authorHandle: `@${rivalName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 9)}_corner`,
                authorRole: 'rival_fan',
                personaTag: `${rivalName} Fan`,
                teamTag: rivalName,
                isVerified: false,
                content: `Funny hearing "${snippet}" from ${uName} — save that energy for when you face ${rivalName}'s pace attack! 😤`,
                timestamp: 'Just now',
                likes: 510,
                reposts: 112,
                replies: 84,
            },
            {
                id: `post-rx-meme-${ts}`,
                authorName: 'Boundary Rope Memes',
                authorHandle: '@boundarymemes',
                authorRole: 'meme',
                personaTag: 'Meme Page',
                isVerified: false,
                content: `Media room mics caught "${snippet}" and Twitter/Sike Share exploded in 12 seconds 💀📺`,
                timestamp: 'Just now',
                likes: 1840,
                reposts: 495,
                replies: 109,
            },
        ],
    };
};

export const startLivePressQA = async (
    topic: PressConferenceTopic,
    contextSummary: string,
    customFocus: string,
    gameData: GameData
): Promise<LivePressQASession> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);
    const recentEvents = buildPressRecentEvents(gameData);
    const memory = gameData.pressMemory;
    const bannedQuestions = memory?.askedQuestions || [];
    const rememberedPromises = (memory?.promises || []).map(p => `S${p.season} (${p.journalistName}): ${p.promiseText}`);

    const data = await fetchJsonWithTimeout('/api/gemini/press-conference', {
        mode: 'START_QA',
        topic,
        teamName: userTeam?.name || 'Franchise',
        rivalNames: rivals.slice(0, 6),
        format: gameData.currentFormat,
        season: gameData.currentSeason,
        contextSummary,
        customFocus,
        recentEvents,
        rememberedPromises,
        bannedQuestions,
    });

    if (data && Array.isArray(data.questions) && data.questions.length > 0) {
        return {
            briefingTitle: data.briefingTitle || `${userTeam?.name || 'Franchise'} Media Room`,
            questions: data.questions.slice(0, 4).map((q: any, idx: number) => ({
                id: String(q.id || `qa-${Date.now()}-${idx}`),
                speakerName: q.speakerName || 'Zainab Abbas',
                speakerHandle: q.speakerHandle || `@press_desk_${idx + 1}`,
                speakerOutlet: q.speakerOutlet || 'Broadcast Cricket',
                speakerRole: q.speakerRole === 'fan' || q.speakerRole === 'rival_fan' ? q.speakerRole : 'journalist',
                memoryCallback: q.memoryCallback || 'Tracking Season Form',
                question: q.question || contextSummary,
                quickOptions: Array.isArray(q.quickOptions) && q.quickOptions.length > 0
                    ? q.quickOptions.slice(0, 3).map((o: any) => ({
                          type: (['calm', 'respectful', 'aggressive', 'ignore'].includes(o.type) ? o.type : 'calm') as LivePressQuickOption['type'],
                          label: o.label || 'Statement',
                          text: o.text || 'We back our dressing room execution.',
                      }))
                    : [
                          { type: 'calm', label: 'Measured', text: 'We trust our squad balance and stay disciplined match by match.' },
                          { type: 'respectful', label: 'Back Squad', text: 'Full credit to our dressing room and fans sticking with us.' },
                          { type: 'aggressive', label: 'Bold Call', text: 'We are built to dominate pressure — watch how we answer on the pitch.' },
                      ],
            })),
            isOnline: true,
        };
    }

    // Memory-aware deterministic offline pool (rotates away from bannedQuestions)
    const teamName = userTeam?.name || 'Franchise';
    const rivalName = rivals[Math.floor(Math.random() * Math.max(1, rivals.length))] || 'Lahore Lions';
    const lastPromise = memory?.promises?.[memory.promises.length - 1]?.promiseText;
    const starPlayer = [...(userTeam?.squad || [])].sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill))[0]?.name || 'your marquee star';

    const candidateQuestions: LivePressQuestionItem[] = [
        {
            id: `off-q1-${Date.now()}`,
            speakerName: 'Zainab Abbas',
            speakerHandle: '@zainab_cricedge',
            speakerOutlet: 'CricEdge Live',
            speakerRole: 'journalist',
            memoryCallback: lastPromise ? `Callback: "${lastPromise.slice(0, 38)}"` : `${gameData.currentFormat} Form & Selection`,
            question: lastPromise
                ? `Gaffer, you previously pledged "${lastPromise}". After recent developments (${contextSummary.slice(0, 90)}), are ${teamName} truly on schedule to deliver that?`
                : `Looking at ${teamName}'s current ${gameData.currentFormat} setup around ${starPlayer}, how are you balancing tactical risks with consistency?`,
            quickOptions: [
                { type: 'calm', label: 'Data & Balance', text: 'Every selection call follows matchups and workload data — zero panic in our camp.' },
                { type: 'respectful', label: 'Accountable', text: 'I stand by what I promised our supporters; we are tuning details every single session.' },
                { type: 'aggressive', label: 'Stand Firm', text: 'Doubt us at your own risk — this XI peaks when silverware is on the line.' },
            ],
        },
        {
            id: `off-q2-${Date.now()}`,
            speakerName: 'Tariq Al-Mansoor',
            speakerHandle: '@tariq_wire',
            speakerOutlet: 'Gulf Cricket Wire',
            speakerRole: 'journalist',
            memoryCallback: customFocus ? `Focus: ${customFocus.slice(0, 34)}` : `Purse & Dressing Room`,
            question: customFocus
                ? `On "${customFocus}" — rival scouts say opposing bowlers already have a blueprint against ${starPlayer}. What tactical counter are you bringing next match?`
                : `With PKR ${(userTeam?.purse || 0).toFixed(1)} Cr left and intense pressure from ${rivalName}, will fans see bold Playing XI tweaks soon?`,
            quickOptions: [
                { type: 'calm', label: 'Tactical Counter', text: 'We already hold three lineup plans in reserve depending on pitch pace and dew.' },
                { type: 'respectful', label: 'Back Players', text: `${starPlayer} and our core know how to adapt — we never throw players under the bus.` },
                { type: 'aggressive', label: 'Challenge Rivals', text: `Let ${rivalName} stick to stale blueprints; we are bringing aggressive cricket from ball one.` },
            ],
        },
        {
            id: `off-q3-${Date.now()}`,
            speakerName: `${rivalName} Banter Desk`,
            speakerHandle: `@${rivalName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 9)}_ultras`,
            speakerOutlet: 'Sike Share Crowd Mic',
            speakerRole: 'rival_fan',
            memoryCallback: `Rivalry Heat vs ${rivalName}`,
            question: `Half of Sike Share says ${teamName} hype fades when ${rivalName}'s pace unit steams in under lights. Give the home stands one honest guarantee tonight!`,
            quickOptions: [
                { type: 'respectful', label: 'Promise Fight', text: 'Our supporters deserve fearless intent — we will leave everything out on the turf.' },
                { type: 'aggressive', label: 'Silence Critics', text: 'Bookmark this clip — next time we meet under floodlights, only one dugout will be smiling.' },
                { type: 'calm', label: 'Stay Focused', text: 'Noise outside does not win overs; discipline in powerplay and death does.' },
            ],
        },
    ];

    const filtered = candidateQuestions.filter(q => !bannedQuestions.includes(q.question));
    return {
        briefingTitle: `${teamName} Live Press Room`,
        questions: filtered.length > 0 ? filtered : candidateQuestions,
        isOnline: false,
    };
};

export const evaluateLivePressQA = async (
    topic: PressConferenceTopic,
    contextSummary: string,
    qaPairs: { speakerName: string; speakerOutlet: string; speakerRole: string; question: string; answer: string }[],
    gameData: GameData
): Promise<LivePressEvaluation> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);

    const data = await fetchJsonWithTimeout('/api/gemini/press-conference', {
        mode: 'EVALUATE_QA',
        topic,
        teamName: userTeam?.name || 'Franchise',
        rivalNames: rivals.slice(0, 6),
        format: gameData.currentFormat,
        season: gameData.currentSeason,
        contextSummary,
        qaPairs,
    });

    if (data && Array.isArray(data.roomReactions) && Array.isArray(data.socialReactions)) {
        const posts: SikePost[] = data.socialReactions.map((r: any, idx: number) => ({
            id: `post-qa-rx-${Date.now()}-${idx}`,
            authorName: r.authorName || 'Cricket Supporter',
            authorHandle: r.authorHandle || `@pulse_${idx}`,
            authorRole: normalizeRole(r.authorRole),
            personaTag: r.personaTag || undefined,
            teamTag: r.teamTag || undefined,
            isVerified: normalizeRole(r.authorRole) === 'journalist',
            content: r.content || qaPairs[0]?.answer || contextSummary,
            timestamp: 'Just now',
            likes: Number(r.likes) || 520 + idx * 180,
            reposts: Number(r.reposts) || 110 + idx * 40,
            replies: 22 + idx * 9,
        }));
        return {
            buzzBoost: Number(data.buzzBoost) || 10,
            fanImpact: Number(data.fanImpact) || 5,
            moraleImpact: Number(data.moraleImpact) || 4,
            roomReactions: data.roomReactions.map((rr: any) => ({
                speakerName: rr.speakerName || 'Press Corps',
                mood: (['impressed', 'skeptical', 'heated', 'excited'].includes(rr.mood) ? rr.mood : 'impressed') as LivePressEvaluation['roomReactions'][number]['mood'],
                note: rr.note || 'Noted in the broadcast rundown.',
            })),
            extractedPromises: Array.isArray(data.extractedPromises)
                ? data.extractedPromises.map((ep: any) => ({
                      journalistName: ep.journalistName || 'Press Corps',
                      promiseText: ep.promiseText || 'Deliver disciplined cricket next fixture',
                  }))
                : [],
            mediaHeadlines: Array.isArray(data.mediaHeadlines)
                ? data.mediaHeadlines.map((mh: any) => ({
                      headline: mh.headline || `${userTeam?.name || 'Manager'} Faces Broadcast Media`,
                      tone: (['positive', 'mixed', 'critical'].includes(mh.tone) ? mh.tone : 'positive') as 'positive' | 'mixed' | 'critical',
                  }))
                : [],
            rivalStances: Array.isArray(data.rivalStances)
                ? data.rivalStances.map((rs: any) => ({
                      teamName: rs.teamName || rivals[0] || 'Rivals',
                      take: rs.take || 'We are watching closely.',
                  }))
                : [],
            socialReactions: posts,
            isOnline: true,
        };
    }

    const uName = userTeam?.name || 'Franchise';
    const rivalName = rivals[0] || 'Rivals';
    const leadQuote = qaPairs[0]?.answer || 'Focused on execution.';
    const ts = Date.now();
    return {
        buzzBoost: 9,
        fanImpact: 5,
        moraleImpact: 4,
        roomReactions: qaPairs.map((q, idx) => ({
            speakerName: q.speakerName,
            mood: idx === 0 ? 'impressed' : q.speakerRole === 'rival_fan' ? 'heated' : 'excited',
            note:
                q.answer.length > 15
                    ? `Quoted directly: "${q.answer.slice(0, 62)}${q.answer.length > 62 ? '...' : ''}"`
                    : 'Short soundbite logged by the press bench.',
        })),
        extractedPromises: [
            {
                journalistName: qaPairs[0]?.speakerName || 'Zainab Abbas',
                promiseText: leadQuote.length > 72 ? `${leadQuote.slice(0, 72)}...` : leadQuote,
            },
        ],
        mediaHeadlines: [
            { headline: `${uName} Boss Sets Tone Ahead of Crucial ${gameData.currentFormat} Stretch`, tone: 'positive' },
            { headline: `Press Room Sparring: Rival Fans Demand Proof Under Lights`, tone: 'mixed' },
            { headline: `Tactical Stakes Rise as ${uName} Lock In Core Plan`, tone: 'positive' },
        ],
        rivalStances: [
            { teamName: rivalName, take: `"Big words from ${uName}'s presser — our new-ball attack will test them."` },
            { teamName: rivals[1] || 'Challengers', take: `"Confident tone, let's see if their Playing XI holds steady next game."` },
        ],
        socialReactions: [
            {
                id: `post-qa-off-fan-${ts}`,
                authorName: `${uName} Ultras`,
                authorHandle: `@${uName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 9)}_ultras`,
                authorRole: 'fan',
                personaTag: 'Home Supporters',
                isVerified: false,
                content: `Every word in today's presser hit the mark! "${leadQuote.slice(0, 90)}" — stadium is behind you gaffer! 🔥🏏`,
                timestamp: 'Just now',
                likes: 1180,
                reposts: 265,
                replies: 54,
            },
            {
                id: `post-qa-off-rival-${ts}`,
                authorName: `${rivalName} Faithful`,
                authorHandle: `@${rivalName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 9)}_faithful`,
                authorRole: 'rival_fan',
                personaTag: `${rivalName} Fan`,
                teamTag: rivalName,
                isVerified: false,
                content: `Bookmarking that ${uName} press clip right now 👀 Let's revisit this after overs 1–6 against ${rivalName}!`,
                timestamp: 'Just now',
                likes: 615,
                reposts: 140,
                replies: 78,
            },
            {
                id: `post-qa-off-meme-${ts}`,
                authorName: 'Pavilion Meme XI',
                authorHandle: '@pavilionmemes',
                authorRole: 'meme',
                personaTag: 'Meme Page',
                isVerified: false,
                content: `Journalists taking notes on promises while ${uName} fans already printing the trophy shirts 😭🏆`,
                timestamp: 'Just now',
                likes: 2140,
                reposts: 530,
                replies: 112,
            },
        ],
        isOnline: false,
    };
};

export const publishOfficialPressRelease = async (
    announcement: string,
    fanQuestion: string,
    gameData: GameData
): Promise<PressReleaseDispatchResult> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);
    const recentEvents = buildPressRecentEvents(gameData);
    const rememberedPromises = (gameData.pressMemory?.promises || []).map(p => p.promiseText);

    const data = await fetchJsonWithTimeout('/api/gemini/press-release', {
        teamName: userTeam?.name || 'Franchise',
        rivalNames: rivals.slice(0, 6),
        format: gameData.currentFormat,
        season: gameData.currentSeason,
        announcement,
        fanQuestion,
        recentEvents,
        rememberedPromises,
    });

    if (data && data.dispatchSummary && Array.isArray(data.rankedDesires) && Array.isArray(data.vocalResponses)) {
        return {
            dispatchSummary: data.dispatchSummary,
            desiresSynthesis: data.desiresSynthesis || 'Fans want fearless cricket and clear role backing.',
            buzzBoost: Number(data.buzzBoost) || 12,
            fanImpact: Number(data.fanImpact) || 6,
            rankedDesires: data.rankedDesires.slice(0, 5).map((d: any) => ({
                desire: d.desire || 'Stronger middle-overs intent',
                demandLevel: (['High', 'Moderate', 'Niche'].includes(d.demandLevel) ? d.demandLevel : 'High') as 'High' | 'Moderate' | 'Niche',
            })),
            vocalResponses: data.vocalResponses.slice(0, 6).map((v: any, idx: number) => ({
                personaName: v.personaName || `Fan Voice ${idx + 1}`,
                personaHandle: v.personaHandle || `@crowd_${idx + 1}`,
                category: v.category || 'Supporter',
                sentiment: (['excited', 'curious', 'skeptical', 'demanding'].includes(v.sentiment) ? v.sentiment : 'excited') as PressReleaseDispatchResult['vocalResponses'][number]['sentiment'],
                wish: v.wish || 'Win the key crunch overs',
                thought: v.thought || announcement,
                directAnswer: v.directAnswer || 'Back aggressive intent early!',
            })),
            journalistTakes: Array.isArray(data.journalistTakes)
                ? data.journalistTakes.map((j: any) => ({
                      journalistName: j.journalistName || 'Zainab Abbas',
                      outlet: j.outlet || 'CricEdge Live',
                      expectationLogged: j.expectationLogged || 'Deliver on press release vision',
                      take: j.take || 'A bold signal to the dressing room and rivals.',
                  }))
                : [],
            mediaHeadlines: Array.isArray(data.mediaHeadlines)
                ? data.mediaHeadlines.map((m: any) => ({
                      headline: m.headline || `${userTeam?.name} Drops Official Dispatch`,
                      tone: (['positive', 'mixed', 'critical'].includes(m.tone) ? m.tone : 'positive') as 'positive' | 'mixed' | 'critical',
                  }))
                : [],
            isOnline: true,
        };
    }

    const uName = userTeam?.name || 'Franchise';
    const rivalName = rivals[0] || 'Rivals';
    const cleanQ = fanQuestion.trim() || 'What do you want to see most next?';
    return {
        dispatchSummary: `${uName}'s official statement sparked massive chatter across 10,000+ supporters and rival camp feeds.`,
        desiresSynthesis: `Supporters are rallying behind bold selection clarity and asking for fearless powerplay execution in ${gameData.currentFormat}.`,
        buzzBoost: 11,
        fanImpact: 6,
        rankedDesires: [
            { desire: `Consistent powerplay acceleration without early collapses`, demandLevel: 'High' },
            { desire: `Clear backing of key local youngsters alongside foreign stars`, demandLevel: 'High' },
            { desire: `Clinical death-over bowling plans vs ${rivalName}`, demandLevel: 'Moderate' },
            { desire: `Transparent workload rest before knockouts`, demandLevel: 'Niche' },
        ],
        vocalResponses: [
            {
                personaName: `${uName} North Stand`,
                personaHandle: `@northstand_${uName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 7)}`,
                category: 'Home Ultras',
                sentiment: 'excited',
                wish: 'Back our aggressive openers all season',
                thought: `"${announcement.slice(0, 70)}" gives real clarity ahead of next match!`,
                directAnswer: `To "${cleanQ.slice(0, 48)}": play fearless cricket from ball one!`,
            },
            {
                personaName: `${rivalName} Scout`,
                personaHandle: '@rival_scoutdesk',
                category: 'Rival Fan',
                sentiment: 'skeptical',
                wish: 'See pressure tested under lights',
                thought: `Nice PR statement, now let's see how the middle order handles tight spin.`,
                directAnswer: `Show it on the scorecard against ${rivalName}, not in headlines.`,
            },
            {
                personaName: 'Priya Analytics',
                personaHandle: '@priya_cricstats',
                category: 'Tactical Critic',
                sentiment: 'curious',
                wish: 'Stronger overs 7–15 boundary rate',
                thought: 'Matches the auction structure well if match-ups stay disciplined.',
                directAnswer: 'Keep the left-right batting split intact through the middle overs.',
            },
            {
                personaName: 'Pavilion Meme XI',
                personaHandle: '@pavilionmemes',
                category: 'Meme Page',
                sentiment: 'excited',
                wish: 'More spicy derby fireworks',
                thought: 'Press release admin woke up choosing maximum drama today 💀🍿',
                directAnswer: 'Just drop a classic thriller and keep Sike Share fed!',
            },
            {
                personaName: 'Emerging XI Watch',
                personaHandle: '@emerging_cricket',
                category: 'Youth Watch',
                sentiment: 'demanding',
                wish: 'Give uncapped local pace/spin real overs',
                thought: 'Squad depth only matters if bench talent gets trust before playoffs.',
                directAnswer: 'Guarantee young locals get meaningful roles this week.',
            },
            {
                personaName: 'Karachi Tea Stall',
                personaHandle: '@chaicricket',
                category: 'Street Fan',
                sentiment: 'excited',
                wish: 'Lift the trophy in front of packed stands',
                thought: `Every fan in town is buzzing over ${uName}'s update right now!`,
                directAnswer: 'Play with heart and bring the silverware home!',
            },
        ],
        journalistTakes: [
            {
                journalistName: 'Zainab Abbas',
                outlet: 'CricEdge Live',
                expectationLogged: `Hold ${uName} to "${announcement.slice(0, 55)}"`,
                take: `${uName} raised the bar publicly today — next two fixtures will measure the dressing room's resolve.`,
            },
            {
                journalistName: 'Julian Mercer',
                outlet: 'The Daily Over',
                expectationLogged: 'Monitor Playing XI continuity and role clarity',
                take: 'Supporters loved the direct fan question; tactically, execution in crunch overs remains key.',
            },
        ],
        mediaHeadlines: [
            { headline: `${uName} Drops Official Dispatch & Polls Fanbase Directly`, tone: 'positive' },
            { headline: `Supporters Demand Fearless Powerplay Intent After Club Statement`, tone: 'mixed' },
            { headline: `Rival Dugouts Brush Off ${uName} Statement Ahead of Next Clash`, tone: 'critical' },
        ],
        isOnline: false,
    };
};

export interface PlayerPollCandidateInput {
    playerId: string;
    playerName: string;
    role: string;
    ovr: number;
    teamName: string;
    tag: string;
}

export const runAudiencePlayerPoll = async (
    managerQuestion: string,
    candidates: PlayerPollCandidateInput[],
    contextSummary: string,
    askedByManager: boolean,
    gameData: GameData
): Promise<PressPlayerPollRecord> => {
    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const rivals = gameData.teams.filter(t => t.id !== gameData.userTeamId).map(t => t.name);
    const trimmedCandidates = candidates.slice(0, 4);
    const cleanQ = managerQuestion.trim() || `Which player should ${userTeam?.name || 'we'} prioritize next?`;

    const data = await fetchJsonWithTimeout('/api/gemini/press-conference', {
        mode: 'PLAYER_POLL',
        teamName: userTeam?.name || 'Franchise',
        rivalNames: rivals.slice(0, 5),
        format: gameData.currentFormat,
        season: gameData.currentSeason,
        contextSummary,
        managerQuestion: cleanQ,
        candidates: trimmedCandidates,
    });

    if (data && Array.isArray(data.options) && data.options.length >= 2) {
        const totalVotes = Math.max(5000, Number(data.totalVotes) || 14800);
        let pctSum = 0;
        const normalized: PressPlayerPollOption[] = trimmedCandidates.map((cand, idx) => {
            const match = data.options.find((o: any) => o.playerId === cand.playerId) || data.options[idx];
            const rawPct = Math.max(5, Math.min(80, Math.round(Number(match?.pct) || 100 / trimmedCandidates.length)));
            pctSum += rawPct;
            const sent = ['hype', 'tactical', 'nostalgia', 'risky'].includes(match?.sentiment)
                ? match.sentiment
                : 'hype';
            return {
                playerId: cand.playerId,
                playerName: cand.playerName,
                role: cand.role,
                ovr: cand.ovr,
                pct: rawPct,
                votes: 0,
                fanReason: String(match?.fanReason || `Fans love ${cand.playerName}'s match-winning upside.`),
                sentiment: sent as PressPlayerPollOption['sentiment'],
            };
        });
        // Normalize percentages strictly to 100
        let remaining = 100;
        normalized.forEach((opt, idx) => {
            if (idx === normalized.length - 1) {
                opt.pct = Math.max(1, remaining);
            } else {
                opt.pct = Math.max(1, Math.round((opt.pct / pctSum) * 100));
                remaining -= opt.pct;
            }
            opt.votes = Math.round((opt.pct / 100) * totalVotes);
        });
        normalized.sort((a, b) => b.pct - a.pct);

        return {
            id: `poll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            season: gameData.currentSeason,
            format: gameData.currentFormat,
            pollQuestion: String(data.pollQuestion || cleanQ),
            askedByManager,
            totalVotes,
            interestSummary: String(data.interestSummary || `${normalized[0].playerName} leads fan voting with strong tactical and star appeal.`),
            topFanTake: String(data.topFanTake || `Give us ${normalized[0].playerName} right now — stadium will erupt!`),
            rivalTrollTake: data.rivalTrollTake ? String(data.rivalTrollTake) : undefined,
            options: normalized,
            timestamp: `Season ${gameData.currentSeason}`,
        };
    }

    // Deterministic offline fallback weighted by player OVR + tag appeal
    const totalVotes = Math.round(11500 + Math.random() * 11000);
    const weights = trimmedCandidates.map(c => Math.max(10, Math.pow(Math.max(60, c.ovr) - 50, 1.35) + (c.tag === 'Free Agent' ? 8 : 4)));
    const wSum = weights.reduce((a, b) => a + b, 0) || 1;
    let rem = 100;
    const options: PressPlayerPollOption[] = trimmedCandidates.map((c, idx) => {
        const pct = idx === trimmedCandidates.length - 1 ? Math.max(1, rem) : Math.max(5, Math.round((weights[idx] / wSum) * 100));
        rem -= pct;
        const sentiment: PressPlayerPollOption['sentiment'] =
            c.ovr >= 82 ? 'hype' : c.tag === 'Squad' ? 'tactical' : c.tag === 'Rival Star' ? 'risky' : 'nostalgia';
        const reason =
            c.ovr >= 82
                ? `Headline match-winner (OVR ${c.ovr}) who lifts ticket sales & powerplay aura.`
                : c.tag === 'Free Agent'
                    ? `Smart market grab — adds ${c.role.toLowerCase()} depth without disrupting balance.`
                    : `Proven ${c.role.toLowerCase()} option fans trust in high-pressure derbies.`;
        return {
            playerId: c.playerId,
            playerName: c.playerName,
            role: c.role,
            ovr: c.ovr,
            pct,
            votes: Math.round((pct / 100) * totalVotes),
            fanReason: reason,
            sentiment,
        };
    });
    options.sort((a, b) => b.pct - a.pct);
    const rivalName = rivals[0] || 'Rivals';

    return {
        id: `poll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        season: gameData.currentSeason,
        format: gameData.currentFormat,
        pollQuestion: cleanQ,
        askedByManager,
        totalVotes,
        interestSummary: `${options[0].playerName} (${options[0].pct}%) tops supporter interest for ${gameData.currentFormat} — fans crave decisive impact over safe choices.`,
        topFanTake: `"${options[0].playerName} is the clear people's pick. Make it happen before the next derby!"`,
        rivalTrollTake: `"Funny how ${userTeam?.name || 'they'} need fan polls just to pick a lineup 😂" — @${rivalName.replace(/\s+/g, '')}Fan`,
        options,
        timestamp: `Season ${gameData.currentSeason}`,
    };
};

