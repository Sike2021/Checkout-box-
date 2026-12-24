import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-4-hydrogen';
const FAST_MODEL = 'gemini-3.5-flash-lite';

function getAiClient(): GoogleGenAI | null {
    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey || !apiKey.trim()) return null;
    return new GoogleGenAI({
        apiKey: apiKey.trim(),
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
}

async function createFastJsonInteraction<T>(
    ai: GoogleGenAI,
    input: string,
    schema: Record<string, unknown>,
    timeoutMs = 24000
): Promise<T> {
    const callPromise = ai.interactions.create({
        model: FAST_MODEL,
        input,
        store: false,
        response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
        },
    });
    const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini fast press timeout')), timeoutMs)
    );
    const interaction = await Promise.race([callPromise, timeoutPromise]);
    const cleaned = (interaction.output_text || '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
    return JSON.parse(cleaned || '{}') as T;
}

function sendGeminiError(res: express.Response, err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gemini request failed';
    const status =
        msg.includes('403') || msg.includes('PERMISSION_DENIED')
            ? 403
            : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : msg.includes('400') || msg.includes('INVALID_ARGUMENT')
            ? 400
            : msg.includes('timeout')
            ? 504
            : 500;
    res.status(status).json({ error: msg });
}

async function startServer() {
    const app = express();
    app.use(express.json({ limit: '2mb' }));

    app.get('/api/health', (_req, res) => {
        res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY) });
    });

    // Generic single-turn text generation (player scout reports, match summaries, comparisons)
    app.post('/api/gemini/text', async (req, res) => {
        const ai = getAiClient();
        if (!ai) {
            res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
            return;
        }
        const { prompt, systemInstruction, thinkingLevel } = req.body || {};
        if (!prompt || typeof prompt !== 'string') {
            res.status(400).json({ error: 'Missing prompt string.' });
            return;
        }
        try {
            const interaction = await ai.interactions.create({
                model: MODEL,
                input: prompt,
                ...(systemInstruction ? { system_instruction: String(systemInstruction) } : {}),
                ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {}),
                store: false,
            });
            res.json({ text: interaction.output_text || '' });
        } catch (err) {
            sendGeminiError(res, err);
        }
    });

    // Streaming chat for Signify AI via SSE
    app.post('/api/gemini/chat-stream', async (req, res) => {
        const ai = getAiClient();
        if (!ai) {
            res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
            return;
        }
        const { prompt, history, systemInstruction } = req.body || {};
        if (!prompt || typeof prompt !== 'string') {
            res.status(400).json({ error: 'Missing prompt string.' });
            return;
        }

        const formattedHistory = Array.isArray(history)
            ? history
                  .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
                  .slice(-10)
                  .map((m: any) => `${m.sender === 'user' ? 'Manager' : 'Signify'}: ${m.text}`)
                  .join('\n')
            : '';

        const inputText = formattedHistory
            ? `Recent Conversation:\n${formattedHistory}\n\nManager: ${prompt}`
            : prompt;

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        try {
            const stream = await ai.interactions.create({
                model: MODEL,
                input: inputText,
                ...(systemInstruction ? { system_instruction: String(systemInstruction) } : {}),
                stream: true,
                store: false,
            });

            for await (const event of stream as any) {
                if (event?.event_type === 'step.delta' && event?.delta?.type === 'text' && event.delta.text) {
                    res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
                }
            }
            res.write('data: [DONE]\n\n');
            res.end();
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Streaming failed';
            res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
            res.end();
        }
    });

    // Interactive Press Conference (StoryCrowd Mode 2: Multi-Question Memory-Aware Q&A + Legacy OPENING/REACT)
    app.post('/api/gemini/press-conference', async (req, res) => {
        const ai = getAiClient();
        if (!ai) {
            res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
            return;
        }

        const {
            mode = 'OPENING',
            topic = 'POST_MATCH',
            teamName = 'Franchise',
            rivalNames = [],
            format = 'T20',
            season = 1,
            contextSummary = '',
            customFocus = '',
            recentEvents = [],
            rememberedPromises = [],
            bannedQuestions = [],
            questionPrompt = '',
            userReply = '',
            userTone = 'calm',
            qaPairs = [],
            managerQuestion = '',
            candidates = [],
        } = req.body || {};

        try {
            if (mode === 'START_QA') {
                const qaSchema = {
                    type: 'object',
                    properties: {
                        briefingTitle: { type: 'string' },
                        questions: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    id: { type: 'string' },
                                    speakerName: { type: 'string' },
                                    speakerHandle: { type: 'string' },
                                    speakerOutlet: { type: 'string' },
                                    speakerRole: { type: 'string' },
                                    memoryCallback: { type: 'string' },
                                    question: { type: 'string' },
                                    quickOptions: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                type: { type: 'string' },
                                                label: { type: 'string' },
                                                text: { type: 'string' },
                                            },
                                            required: ['type', 'label', 'text'],
                                        },
                                    },
                                },
                                required: ['id', 'speakerName', 'speakerHandle', 'speakerOutlet', 'speakerRole', 'memoryCallback', 'question', 'quickOptions'],
                            },
                        },
                    },
                    required: ['briefingTitle', 'questions'],
                };

                const bannedList = Array.isArray(bannedQuestions) ? bannedQuestions.slice(-18).join('\n- ') : '';
                const promisesList = Array.isArray(rememberedPromises) ? rememberedPromises.slice(-8).join('\n- ') : '';
                const eventsList = Array.isArray(recentEvents) ? recentEvents.slice(-6).join('\n- ') : '';

                const input = `You run a fast-paced broadcast cricket Press Room for ${teamName} (Season ${season}, ${format}).
Topic: ${topic}
Primary Context: ${contextSummary}
${customFocus ? `Manager Highlight Focus: ${customFocus}` : ''}
Rival Teams: ${Array.isArray(rivalNames) ? rivalNames.slice(0, 6).join(', ') : 'League Rivals'}
Recent Career Events:
${eventsList ? `- ${eventsList}` : '- Mid-campaign activity'}

Remembered Manager Promises (hold them accountable if relevant):
${promisesList ? `- ${promisesList}` : '- None logged yet'}

BANNED QUESTIONS (NEVER repeat or paraphrase any of these):
${bannedList ? `- ${bannedList}` : '- None yet'}

Generate exactly 3 distinct, punchy live questions:
- Q1 & Q2 from named Press Corps journalists (pick varied names from: Zainab Abbas / CricEdge Live, Tariq Al-Mansoor / Gulf Cricket Wire, Julian Mercer / The Daily Over, Priya Nair / Analytics Desk, Fawad Hussain / Pitch & Purse TV, Nadia Lindqvist / Global Sixes). Set "speakerRole": "journalist".
- Q3 from either a vocal home fan ("speakerRole": "fan") OR cheeky rival fan ("speakerRole": "rival_fan").
For EACH question include:
- "memoryCallback": short 4-9 word tag linking to recent stats, signings, or past promises (e.g. "Recalling 18 Cr direct signing" or "Follow-up on title vow")
- "quickOptions": 3 crisp tone options ("type" from "calm", "respectful", "aggressive") so the user can tap OR type custom.`;

                const parsed = await createFastJsonInteraction(ai, input, qaSchema);
                res.json(parsed);
                return;
            }

            if (mode === 'EVALUATE_QA') {
                const evalSchema = {
                    type: 'object',
                    properties: {
                        buzzBoost: { type: 'integer' },
                        fanImpact: { type: 'integer' },
                        moraleImpact: { type: 'integer' },
                        roomReactions: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    speakerName: { type: 'string' },
                                    mood: { type: 'string' },
                                    note: { type: 'string' },
                                },
                                required: ['speakerName', 'mood', 'note'],
                            },
                        },
                        extractedPromises: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    journalistName: { type: 'string' },
                                    promiseText: { type: 'string' },
                                },
                                required: ['journalistName', 'promiseText'],
                            },
                        },
                        mediaHeadlines: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    headline: { type: 'string' },
                                    tone: { type: 'string' },
                                },
                                required: ['headline', 'tone'],
                            },
                        },
                        rivalStances: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    teamName: { type: 'string' },
                                    take: { type: 'string' },
                                },
                                required: ['teamName', 'take'],
                            },
                        },
                        socialReactions: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    authorName: { type: 'string' },
                                    authorHandle: { type: 'string' },
                                    authorRole: { type: 'string' },
                                    personaTag: { type: 'string' },
                                    teamTag: { type: 'string' },
                                    content: { type: 'string' },
                                    likes: { type: 'integer' },
                                    reposts: { type: 'integer' },
                                },
                                required: ['authorName', 'authorHandle', 'authorRole', 'personaTag', 'content', 'likes', 'reposts'],
                            },
                        },
                    },
                    required: ['buzzBoost', 'fanImpact', 'moraleImpact', 'roomReactions', 'extractedPromises', 'mediaHeadlines', 'rivalStances', 'socialReactions'],
                };

                const formattedPairs = Array.isArray(qaPairs)
                    ? qaPairs
                          .map(
                              (p: any, idx: number) =>
                                  `Q${idx + 1} (${p.speakerName || 'Press'}): "${p.question}"\nManager Answer: "${p.answer}"`
                          )
                          .join('\n\n')
                    : '';

                const evalInput = `Evaluate this complete ${teamName} Press Conference (${format}, Season ${season}, topic: ${topic}).
Context: ${contextSummary}
Rival Teams: ${Array.isArray(rivalNames) ? rivalNames.slice(0, 6).join(', ') : 'Rivals'}

Transcript:
${formattedPairs}

Return:
1. "roomReactions": 1 reaction per question with "mood" strictly one of "impressed" | "skeptical" | "heated" | "excited" and concise reporter note (< 120 chars).
2. "extractedPromises": 1 to 3 short commitments/claims to remember in career memory.
3. "mediaHeadlines": 3 punchy broadcast headlines with "tone" strictly one of "positive" | "mixed" | "critical".
4. "rivalStances": 2 short dugout reactions from named rival franchises.
5. "buzzBoost": integer -8..25, "fanImpact": integer -8..15, "moraleImpact": integer -6..10.
6. "socialReactions": 4 Sike Share social posts ("fan", "rival_fan", "meme", "journalist") under 220 chars reacting to these quotes.`;

                const parsedEval = await createFastJsonInteraction(ai, evalInput, evalSchema);
                res.json(parsedEval);
                return;
            }

            if (mode === 'PLAYER_POLL') {
                const candidateList = Array.isArray(candidates) ? candidates.slice(0, 4) : [];
                if (candidateList.length < 2) {
                    res.status(400).json({ error: 'At least 2 candidate players are required.' });
                    return;
                }
                const pollSchema = {
                    type: 'object',
                    properties: {
                        pollQuestion: { type: 'string' },
                        totalVotes: { type: 'integer' },
                        interestSummary: { type: 'string' },
                        topFanTake: { type: 'string' },
                        rivalTrollTake: { type: 'string' },
                        options: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    playerId: { type: 'string' },
                                    playerName: { type: 'string' },
                                    pct: { type: 'integer' },
                                    fanReason: { type: 'string' },
                                    sentiment: { type: 'string' },
                                },
                                required: ['playerId', 'playerName', 'pct', 'fanReason', 'sentiment'],
                            },
                        },
                    },
                    required: ['pollQuestion', 'totalVotes', 'interestSummary', 'topFanTake', 'rivalTrollTake', 'options'],
                };

                const pollInput = `Simulate a live cricket fanbase poll (10k+ crowd energy) after a ${format} press conference for ${teamName} (Season ${season}).
Rivals: ${(rivalNames || []).slice(0, 4).join(', ') || 'league rivals'}.
Context: ${contextSummary}
Manager asked audience: "${managerQuestion || 'Which player do you want us to back or target next?'}"
Candidates:
${candidateList.map((c: any) => `- id:${c.playerId} | ${c.playerName} | ${c.role || 'Player'} | OVR ${c.ovr || 72} | ${c.tag || 'Player'} (${c.teamName || ''})`).join('\n')}

Return JSON where:
1. "options" includes EVERY candidate using exact playerId & playerName; "pct" integers sum strictly to 100.
2. "fanReason": punchy 1-line reason explaining fan interest for that player.
3. "sentiment": strictly one of "hype" | "tactical" | "nostalgia" | "risky".
4. "interestSummary": 1-2 sentences summarizing what fans actually want and why.
5. "topFanTake": 1 enthusiastic supporter comment.
6. "rivalTrollTake": 1 cheeky trolling comment from a rival fan.
7. "totalVotes": realistic integer between 8500 and 38000.`;

                const parsedPoll = await createFastJsonInteraction(ai, pollInput, pollSchema);
                res.json(parsedPoll);
                return;
            }

            if (mode === 'OPENING') {
                const schema = {
                    type: 'object',
                    properties: {
                        journalistName: { type: 'string' },
                        journalistHandle: { type: 'string' },
                        journalistOutlet: { type: 'string' },
                        question: { type: 'string' },
                        options: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    type: { type: 'string' },
                                    label: { type: 'string' },
                                    text: { type: 'string' },
                                    moraleImpact: { type: 'integer' },
                                    fanImpact: { type: 'integer' },
                                    boardImpact: { type: 'integer' },
                                },
                                required: ['type', 'label', 'text', 'moraleImpact', 'fanImpact', 'boardImpact'],
                            },
                        },
                    },
                    required: ['journalistName', 'journalistHandle', 'journalistOutlet', 'question', 'options'],
                };

                const input = `You are generating a sharp, realistic live cricket broadcast press conference for ${teamName} in Season ${season} (${format}).
Topic: ${topic}
Event Context: ${contextSummary}
Competing Rival Teams: ${Array.isArray(rivalNames) ? rivalNames.join(', ') : 'League Rivals'}

Generate 1 vivid press conference question from a named cricket journalist and 4 distinct manager reply options whose "type" MUST be one of: "calm", "respectful", "aggressive", "ignore". Keep quotes authentic to Pakistan/global franchise cricket drama.`;

                const parsed = await createFastJsonInteraction(ai, input, schema);
                res.json(parsed);
                return;
            }

            // mode === 'REACT': Manager gave an answer (button or typed), generate multi-persona Sike Share fan/rival/meme/journalist reactions!
            const reactionSchema = {
                type: 'object',
                properties: {
                    fanImpact: { type: 'integer' },
                    moraleImpact: { type: 'integer' },
                    reactions: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                authorName: { type: 'string' },
                                authorHandle: { type: 'string' },
                                authorRole: { type: 'string' },
                                personaTag: { type: 'string' },
                                teamTag: { type: 'string' },
                                content: { type: 'string' },
                                likes: { type: 'integer' },
                                reposts: { type: 'integer' },
                            },
                            required: ['authorName', 'authorHandle', 'authorRole', 'personaTag', 'content', 'likes', 'reposts'],
                        },
                    },
                },
                required: ['fanImpact', 'moraleImpact', 'reactions'],
            };

            const reactInput = `Live Cricket Press Conference Reaction Engine for ${teamName} (${format}, Season ${season}).
Topic: ${topic}
Event Context: ${contextSummary}
Journalist Question: "${questionPrompt}"
Manager's Answer (${userTone}): "${userReply}"
Rival Franchises: ${Array.isArray(rivalNames) ? rivalNames.join(', ') : 'Rivals'}

Generate 4 vivid Sike Share social media reactions directly responding to the manager's quote, using distinct personas:
1) Home supporter ("authorRole": "fan")
2) Rival franchise supporter throwing banter or salt ("authorRole": "rival_fan", set "teamTag" to a rival franchise name)
3) Cricket meme / troll account ("authorRole": "meme")
4) Beat journalist ("authorRole": "journalist")
Also compute integer "fanImpact" (-8 to +12) and "moraleImpact" (-6 to +8). Keep each post under 240 chars, witty, authentic, and cricket-specific.`;

            const parsedReact = await createFastJsonInteraction(ai, reactInput, reactionSchema);
            res.json(parsedReact);
        } catch (err) {
            sendGeminiError(res, err);
        }
    });

    // StoryCrowd Mode 1: Official Press Release & Fan Desires Board
    app.post('/api/gemini/press-release', async (req, res) => {
        const ai = getAiClient();
        if (!ai) {
            res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
            return;
        }

        const {
            teamName = 'Franchise',
            rivalNames = [],
            format = 'T20',
            season = 1,
            announcement = '',
            fanQuestion = '',
            recentEvents = [],
            rememberedPromises = [],
        } = req.body || {};

        if (!announcement || typeof announcement !== 'string' || !announcement.trim()) {
            res.status(400).json({ error: 'Missing press release announcement.' });
            return;
        }

        const releaseSchema = {
            type: 'object',
            properties: {
                dispatchSummary: { type: 'string' },
                desiresSynthesis: { type: 'string' },
                buzzBoost: { type: 'integer' },
                fanImpact: { type: 'integer' },
                rankedDesires: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            desire: { type: 'string' },
                            demandLevel: { type: 'string' },
                        },
                        required: ['desire', 'demandLevel'],
                    },
                },
                vocalResponses: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            personaName: { type: 'string' },
                            personaHandle: { type: 'string' },
                            category: { type: 'string' },
                            sentiment: { type: 'string' },
                            wish: { type: 'string' },
                            directAnswer: { type: 'string' },
                        },
                        required: ['personaName', 'personaHandle', 'category', 'sentiment', 'wish', 'directAnswer'],
                    },
                },
                journalistTakes: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            journalistName: { type: 'string' },
                            outlet: { type: 'string' },
                            expectationLogged: { type: 'string' },
                            take: { type: 'string' },
                        },
                        required: ['journalistName', 'outlet', 'expectationLogged', 'take'],
                    },
                },
                mediaHeadlines: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            headline: { type: 'string' },
                            tone: { type: 'string' },
                        },
                        required: ['headline', 'tone'],
                    },
                },
            },
            required: ['dispatchSummary', 'desiresSynthesis', 'buzzBoost', 'fanImpact', 'rankedDesires', 'vocalResponses', 'journalistTakes', 'mediaHeadlines'],
        };

        try {
            const eventsText = Array.isArray(recentEvents) ? recentEvents.slice(-3).join(' | ') : '';
            const promiseText = Array.isArray(rememberedPromises) ? rememberedPromises.slice(-3).join(' | ') : '';

            const prompt = `Simulate a 10,000-fan StoryCrowd reaction to a Press Release from ${teamName} (S${season}, ${format}).
Announcement: "${announcement.trim()}"
Question to Fans: "${(fanQuestion || 'What do you want next?').trim()}"
Rivals: ${Array.isArray(rivalNames) ? rivalNames.slice(0, 4).join(', ') : 'Rivals'}
Context: ${eventsText || 'Active season'}
Past Promises: ${promiseText || 'None'}

Keep every string concise (< 120 chars):
- "dispatchSummary": 1 short sentence reaction overview.
- "desiresSynthesis": 1 short sentence of what fans crave most.
- "rankedDesires": 4 items ("demandLevel": "High"|"Moderate"|"Niche").
- "vocalResponses": 5 personas (Home Ultras, Rival Fan, Tactical Critic, Meme Page, Youth Watch) with "sentiment" ("excited"|"curious"|"skeptical"|"demanding"), short "wish", and punchy "directAnswer".
- "journalistTakes": 2 press dispatches with "expectationLogged" & "take".
- "mediaHeadlines": 2 headlines with "tone" ("positive"|"mixed"|"critical").
- "buzzBoost": -5..25, "fanImpact": -6..15.`;

            const parsed = await createFastJsonInteraction(ai, prompt, releaseSchema);
            res.json(parsed);
        } catch (err) {
            sendGeminiError(res, err);
        }
    });

    // Living Sike Share multi-persona feed & reply generator (fast model)
    app.post('/api/gemini/sike-share', async (req, res) => {
        const ai = getAiClient();
        if (!ai) {
            res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
            return;
        }

        const {
            eventType = 'MATCH',
            summary = '',
            userTeamName = 'Your Franchise',
            rivalTeamNames = [],
            format = 'T20',
            targetPost = null,
            userReplyText = '',
        } = req.body || {};

        try {
            if (eventType === 'POST_REPLY' && targetPost) {
                const replySchema = {
                    type: 'object',
                    properties: {
                        replies: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    authorName: { type: 'string' },
                                    authorHandle: { type: 'string' },
                                    authorRole: { type: 'string' },
                                    personaTag: { type: 'string' },
                                    content: { type: 'string' },
                                },
                                required: ['authorName', 'authorHandle', 'authorRole', 'personaTag', 'content'],
                            },
                        },
                    },
                    required: ['replies'],
                };

                const input = `On Sike Share (cricket social media), a manager of ${userTeamName} just replied to a post:
Original Post by ${targetPost.authorName} (${targetPost.authorRole}): "${targetPost.content}"
Manager Reply: "${userReplyText}"
Rival teams in league: ${Array.isArray(rivalTeamNames) ? rivalTeamNames.join(', ') : 'Rivals'}

Generate 2 punchy follow-up replies from distinct cricket voices ("journalist", "fan", "rival_fan", or "meme"). Stay under 190 chars each.`;

                const data = await createFastJsonInteraction(ai, input, replySchema);
                res.json(data);
                return;
            }

            const postsSchema = {
                type: 'object',
                properties: {
                    posts: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                authorName: { type: 'string' },
                                authorHandle: { type: 'string' },
                                authorRole: { type: 'string' },
                                personaTag: { type: 'string' },
                                teamTag: { type: 'string' },
                                isVerified: { type: 'boolean' },
                                content: { type: 'string' },
                                likes: { type: 'integer' },
                                reposts: { type: 'integer' },
                                replies: { type: 'integer' },
                            },
                            required: ['authorName', 'authorHandle', 'authorRole', 'personaTag', 'isVerified', 'content', 'likes', 'reposts', 'replies'],
                        },
                    },
                },
                required: ['posts'],
            };

            const input = `Generate 4 distinct Sike Share cricket social media posts reacting to this ${eventType} event in ${format} for ${userTeamName}:
Event Details: ${summary}
Rival Teams: ${Array.isArray(rivalTeamNames) ? rivalTeamNames.join(', ') : 'League Rivals'}

Use ALL 4 distinct authorRole personas:
1) "journalist" (insider scoop / tactical breakdown)
2) "fan" (passionate supporter of ${userTeamName})
3) "rival_fan" (fan of a rival franchise reacting with envy, banter, or spicy takes — set teamTag to that rival)
4) "meme" (viral cricket meme page joke / banter)
Keep every post punchy (< 250 chars) with realistic cricket tone and hashtags.`;

            const data = await createFastJsonInteraction(ai, input, postsSchema);
            res.json(data);
        } catch (err) {
            sendGeminiError(res, err);
        }
    });

    if (process.env.NODE_ENV !== 'production') {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom',
        });
        app.use(vite.middlewares);

        const fs = await import('fs/promises');
        app.use(async (req, res, next) => {
            if (req.originalUrl.startsWith('/api') || req.method !== 'GET') {
                next();
                return;
            }
            try {
                const rawHtml = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf-8');
                const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
                res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
            } catch (err) {
                vite.ssrFixStacktrace(err as Error);
                next(err);
            }
        });
    } else {
        const distDir = path.resolve(__dirname, 'dist');
        app.use(express.static(distDir));
        app.use((_req, res) => {
            res.sendFile(path.join(distDir, 'index.html'));
        });
    }

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server listening on http://localhost:${PORT}`);
    });
}

startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
