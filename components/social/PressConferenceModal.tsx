import React, { useState, useEffect } from 'react';
import {
    GameData,
    PressBriefingArchiveItem,
    PressMemoryState,
    PressPlayerPollRecord,
    PressPromiseRecord,
    SikePost,
} from '../../types';
import {
    LivePressEvaluation,
    LivePressQASession,
    PressConferenceTopic,
    PressReleaseDispatchResult,
    evaluateLivePressQA,
    publishOfficialPressRelease,
    runAudiencePlayerPoll,
    startLivePressQA,
} from '../../geminiService';
import { buildFanPlayerPollCandidates } from '../../utils/career/rivalryEngine';
import { initSikeShareData, generateTeamHandle, recordFanMemoryEvent } from '../../utils/social/socialEngine';
import { BroadcastTeamShield } from '../match/BroadcastGraphics';
import { playSFX } from '../../utils/core/coreServices';
import {
    AlertCircle,
    BookmarkCheck,
    CheckCircle2,
    Flame,
    Loader2,
    Megaphone,
    MessageSquareQuote,
    Mic,
    Newspaper,
    Radio,
    RefreshCw,
    Send,
    Sparkles,
    Users,
    X,
} from 'lucide-react';

export type PressRoomTabMode = 'LIVE_QA' | 'PRESS_RELEASE';

interface PressConferenceModalProps {
    isOpen: boolean;
    topic: PressConferenceTopic;
    contextSummary: string;
    initialMode?: PressRoomTabMode;
    gameData: GameData;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    onClose: () => void;
    onFeedback?: (msg: string, type?: 'success' | 'error') => void;
}

const TOPIC_TITLES: Record<PressConferenceTopic, string> = {
    POST_MATCH: 'Post-Match Press Room',
    TROPHY_WIN: 'Champions Media Room',
    DIRECT_SIGNING: 'Pre-Auction Signing Presser',
    AUCTION_RESULTS: 'Mega Auction War-Room Presser',
    GENERAL: 'Franchise Press & Crowd Room',
};

const MOOD_STYLES: Record<string, string> = {
    impressed: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    excited: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
    skeptical: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    heated: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
};

const SENTIMENT_STYLES: Record<string, string> = {
    excited: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
    curious: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/30',
    skeptical: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
    demanding: 'text-rose-300 bg-rose-500/15 border-rose-400/30',
};

const DEMAND_BADGE_STYLES: Record<string, string> = {
    High: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    Moderate: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    Niche: 'bg-slate-700/60 text-slate-300 border-slate-500/40',
};

const ensurePressMemory = (prev: GameData): PressMemoryState => {
    if (prev.pressMemory) return prev.pressMemory;
    return {
        currentBuzzPct: Math.min(100, Math.max(20, prev.popularity || 55)),
        askedQuestions: [],
        promises: [],
        expectationNotes: [],
        briefings: [],
    };
};

export const PressConferenceModal: React.FC<PressConferenceModalProps> = ({
    isOpen,
    topic,
    contextSummary,
    initialMode = 'LIVE_QA',
    gameData,
    setGameData,
    onClose,
    onFeedback,
}) => {
    const [activeMode, setActiveMode] = useState<PressRoomTabMode>(initialMode);

    // Mode 2: Live Multi-Question Press Q&A state
    const [qaSession, setQaSession] = useState<LivePressQASession | null>(null);
    const [loadingQA, setLoadingQA] = useState(false);
    const [customFocus, setCustomFocus] = useState('');
    const [answersById, setAnswersById] = useState<Record<string, string>>({});
    const [evaluatingQA, setEvaluatingQA] = useState(false);
    const [qaEvaluation, setQaEvaluation] = useState<LivePressEvaluation | null>(null);

    // Mode 1: Official Press Release & Fan Desires state
    const [announcementDraft, setAnnouncementDraft] = useState('');
    const [fanQuestionDraft, setFanQuestionDraft] = useState(
        'What do you want to see most from our squad in the upcoming games?'
    );
    const [publishingRelease, setPublishingRelease] = useState(false);
    const [releaseResult, setReleaseResult] = useState<PressReleaseDispatchResult | null>(null);

    // Audience Player-Wish Poll state (shown after Q&A answers or Press Release)
    const [pollQuestionInput, setPollQuestionInput] = useState(
        'Which player do you want us to prioritize next match?'
    );
    const [selectedPollPlayerIds, setSelectedPollPlayerIds] = useState<string[]>([]);
    const [runningPoll, setRunningPoll] = useState(false);
    const [activePlayerPoll, setActivePlayerPoll] = useState<PressPlayerPollRecord | null>(null);

    const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
    const pressMemory = gameData.pressMemory;
    const pollCandidatePool = React.useMemo(
        () => buildFanPlayerPollCandidates(gameData, `${topic} ${pollQuestionInput}`),
        [gameData, topic, pollQuestionInput]
    );

    const loadLiveQASession = async (focusText = '') => {
        setLoadingQA(true);
        setQaEvaluation(null);
        setAnswersById({});
        const session = await startLivePressQA(topic, contextSummary, focusText, gameData);
        setQaSession(session);
        const initAnswers: Record<string, string> = {};
        session.questions.forEach(q => {
            initAnswers[q.id] = '';
        });
        setAnswersById(initAnswers);
        setLoadingQA(false);
    };

    useEffect(() => {
        if (!isOpen) return;
        setActiveMode(initialMode);
        setReleaseResult(null);
        setAnnouncementDraft('');
        setCustomFocus('');
        setActivePlayerPoll(null);
        const defaults = buildFanPlayerPollCandidates(gameData, topic).slice(0, 3).map(c => c.playerId);
        setSelectedPollPlayerIds(defaults);
        setPollQuestionInput(
            topic === 'DIRECT_SIGNING' || topic === 'AUCTION_RESULTS'
                ? 'Which star player should we target next?'
                : 'Which player deserves a bigger role in the Playing XI?'
        );
        loadLiveQASession('');
    }, [isOpen, topic, contextSummary, initialMode]);

    const savePollToState = (poll: PressPlayerPollRecord) => {
        const pollPost: SikePost = {
            id: `post-poll-${poll.id}`,
            authorName: `${userTeam?.name || 'Franchise'} Official`,
            authorHandle: generateTeamHandle(userTeam?.name || 'team'),
            authorRole: 'team',
            personaTag: 'FAN PLAYER POLL',
            isVerified: true,
            content: `🗳️ ${poll.pollQuestion}\n\n${poll.interestSummary}`,
            timestamp: 'Just now',
            likes: Math.round(poll.totalVotes * 0.14),
            reposts: Math.round(poll.totalVotes * 0.04),
            replies: 18,
            viralBadge: 'FAN POLL',
            poll: {
                id: poll.id,
                question: poll.pollQuestion,
                totalVotes: poll.totalVotes,
                options: poll.options.map((opt, idx) => ({
                    id: idx,
                    text: `${opt.playerName} (${opt.pct}%)`,
                    votes: opt.votes,
                })),
            },
        };
        setGameData(prev => {
            if (!prev) return null;
            const curMem = ensurePressMemory(prev);
            const currentSike = prev.sikeShareData || initSikeShareData(prev);
            return {
                ...prev,
                pressMemory: {
                    ...curMem,
                    playerPolls: [poll, ...(curMem.playerPolls || [])].slice(0, 20),
                },
                sikeShareData: {
                    ...currentSike,
                    posts: [pollPost, ...currentSike.posts].slice(0, 75),
                },
            };
        });
    };

    const handleRunPlayerPoll = async (customAsk = true, overrideQuestion?: string) => {
        const chosen = pollCandidatePool.filter(c => selectedPollPlayerIds.includes(c.playerId));
        const finalCandidates = chosen.length >= 2 ? chosen.slice(0, 4) : pollCandidatePool.slice(0, 3);
        if (finalCandidates.length < 2) return;
        setRunningPoll(true);
        const poll = await runAudiencePlayerPoll(
            overrideQuestion || pollQuestionInput,
            finalCandidates,
            contextSummary,
            customAsk,
            gameData
        );
        setActivePlayerPoll(poll);
        savePollToState(poll);
        setRunningPoll(false);
        playSFX('success');
        onFeedback?.(`Fan poll closed! ${poll.options[0]?.playerName || 'Top pick'} won with ${poll.options[0]?.pct || 0}%`, 'success');
    };

    const togglePollCandidate = (playerId: string) => {
        setSelectedPollPlayerIds(prev => {
            if (prev.includes(playerId)) return prev.filter(id => id !== playerId);
            if (prev.length >= 4) return [...prev.slice(1), playerId];
            return [...prev, playerId];
        });
    };

    const renderAudiencePlayerPollPanel = () => (
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/60 via-slate-900/90 to-cyan-950/50 border border-emerald-400/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                    <Users size={14} />
                    <span>Audience Player-Wish Poll &amp; Fan Interests</span>
                </div>
                <span className="text-[10px] font-bold text-slate-300">Ask fans who they want (2–4 players)</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
                <input
                    type="text"
                    value={pollQuestionInput}
                    onChange={e => setPollQuestionInput(e.target.value)}
                    placeholder="Ask fans: Which player should we sign or start next?"
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
                <button
                    type="button"
                    disabled={runningPoll}
                    onClick={() => handleRunPlayerPoll(true)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-broadcast text-xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
                >
                    {runningPoll ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
                    <span>{runningPoll ? 'Polling...' : 'Ask Audience'}</span>
                </button>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {pollCandidatePool.slice(0, 12).map(cand => {
                    const selected = selectedPollPlayerIds.includes(cand.playerId);
                    return (
                        <button
                            key={cand.playerId}
                            type="button"
                            onClick={() => togglePollCandidate(cand.playerId)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                selected
                                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                                    : 'bg-black/35 text-slate-200 border-white/15 hover:border-emerald-400/50'
                            }`}
                        >
                            {cand.playerName} <span className="opacity-75">· {cand.tag} ({cand.ovr})</span>
                        </button>
                    );
                })}
            </div>

            {activePlayerPoll && (
                <div className="pt-2 border-t border-white/15 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white">{activePlayerPoll.pollQuestion}</span>
                        <span className="text-[10px] font-mono font-bold text-emerald-300">
                            {activePlayerPoll.totalVotes.toLocaleString()} votes
                        </span>
                    </div>
                    <p className="text-[11px] text-cyan-200 font-medium">{activePlayerPoll.interestSummary}</p>
                    <div className="space-y-2">
                        {activePlayerPoll.options.map((opt, idx) => (
                            <div key={opt.playerId} className="space-y-0.5">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-bold text-white truncate">
                                        {idx === 0 ? '🏆 ' : ''}{opt.playerName}
                                        <span className="text-[10px] font-normal text-slate-300"> · {opt.role}</span>
                                    </span>
                                    <span className="font-mono font-bold text-amber-300 tabular-nums shrink-0">
                                        {opt.pct}% ({opt.votes.toLocaleString()})
                                    </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-black/50 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${
                                            idx === 0 ? 'bg-emerald-400' : 'bg-cyan-400/80'
                                        }`}
                                        style={{ width: `${Math.max(4, opt.pct)}%` }}
                                    />
                                </div>
                                <div className="text-[10px] text-slate-300 flex items-center justify-between gap-2">
                                    <span>{opt.fanReason}</span>
                                    <span className="uppercase font-bold text-amber-300/90 shrink-0">{opt.sentiment}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded-lg bg-emerald-950/50 border border-emerald-400/25 text-emerald-100">
                            <span className="font-bold text-emerald-300 block text-[10px] uppercase">Top Fan Voice</span>
                            {activePlayerPoll.topFanTake}
                        </div>
                        {activePlayerPoll.rivalTrollTake && (
                            <div className="p-2 rounded-lg bg-rose-950/45 border border-rose-400/25 text-rose-100">
                                <span className="font-bold text-rose-300 block text-[10px] uppercase">Rival Fan Troll</span>
                                {activePlayerPoll.rivalTrollTake}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );

    if (!isOpen) return null;

    const handleQuickChipSelect = (qId: string, optionText: string) => {
        playSFX('click');
        setAnswersById(prev => ({
            ...prev,
            [qId]: optionText.replace(/^"|"$/g, ''),
        }));
    };

    const handleSubmitLiveQA = async () => {
        if (!qaSession || evaluatingQA) return;
        playSFX('click');
        setEvaluatingQA(true);

        const qaPairs = qaSession.questions.map(q => ({
            speakerName: q.speakerName,
            speakerOutlet: q.speakerOutlet,
            speakerRole: q.speakerRole,
            question: q.question,
            answer:
                (answersById[q.id] || '').trim() ||
                'No comment — letting our cricket do the talking.',
        }));

        const evaluation = await evaluateLivePressQA(topic, contextSummary, qaPairs, gameData);
        setQaEvaluation(evaluation);

        const headlineText =
            evaluation.mediaHeadlines?.[0]?.headline ||
            `${userTeam?.name || 'Manager'} Completes Season ${gameData.currentSeason} Briefing`;

        const transcriptPost: SikePost = {
            id: `post-presser-qa-${Date.now()}`,
            authorName: `${userTeam?.name || 'Manager'} Official`,
            authorHandle: generateTeamHandle(userTeam?.name || 'manager'),
            authorRole: 'team',
            personaTag: TOPIC_TITLES[topic],
            isVerified: true,
            content: `🎙️ PRESS ROOM DISPATCH (${gameData.currentFormat}):\n${qaPairs
                .slice(0, 2)
                .map((p, idx) => `Q${idx + 1}: "${p.question.slice(0, 85)}${p.question.length > 85 ? '...' : ''}"\nA: "${p.answer.slice(0, 95)}${p.answer.length > 95 ? '...' : ''}"`)
                .join('\n')}`,
            timestamp: 'Just now',
            likes: 1620,
            reposts: 380,
            replies: evaluation.socialReactions.length,
            viralBadge: 'PRESS Q&A',
        };

        setGameData(prev => {
            if (!prev) return null;
            const currentSike = prev.sikeShareData || initSikeShareData(prev);
            const curMem = ensurePressMemory(prev);
            const nextBuzz = Math.min(100, Math.max(5, curMem.currentBuzzPct + evaluation.buzzBoost));
            const nextPop = Math.min(100, Math.max(10, (prev.popularity || 50) + evaluation.fanImpact));

            const newAsked = Array.from(
                new Set([...curMem.askedQuestions, ...qaSession.questions.map(q => q.question)])
            ).slice(-60);

            const newPromises: PressPromiseRecord[] = evaluation.extractedPromises.map((ep, idx) => ({
                id: `prom-${Date.now()}-${idx}`,
                season: prev.currentSeason,
                format: prev.currentFormat,
                topic,
                journalistName: ep.journalistName,
                promiseText: ep.promiseText,
                createdAt: 'Just now',
            }));

            const newArchive: PressBriefingArchiveItem = {
                id: `brief-${Date.now()}`,
                season: prev.currentSeason,
                format: prev.currentFormat,
                mode: 'LIVE_QA',
                topic,
                headline: headlineText,
                summary: qaPairs.map(p => `${p.speakerName}: "${p.answer}"`).join(' | '),
                buzzDelta: evaluation.buzzBoost,
                qaCount: qaPairs.length,
                promisesMade: evaluation.extractedPromises.map(e => e.promiseText),
                timestamp: `Season ${prev.currentSeason}`,
            };

            return {
                ...prev,
                popularity: nextPop,
                pressMemory: {
                    ...curMem,
                    currentBuzzPct: nextBuzz,
                    askedQuestions: newAsked,
                    promises: [...newPromises, ...curMem.promises].slice(0, 20),
                    briefings: [newArchive, ...curMem.briefings].slice(0, 20),
                },
                sikeShareData: {
                    ...currentSike,
                    fanMemory: recordFanMemoryEvent(currentSike.fanMemory, {
                        season: prev.currentSeason,
                        format: prev.currentFormat,
                        teamIds: [prev.userTeamId],
                        kind: 'PRESS',
                        summary: `Presser (${TOPIC_TITLES[topic]}): "${evaluation.roomReactions[0]?.note || qaSession.questions[0]?.question?.slice(0, 70) || 'Manager addressed the press'}"`,
                        sentiment: evaluation.fanImpact > 0 ? 'positive' : evaluation.fanImpact < 0 ? 'negative' : 'neutral',
                    }),
                    posts: [transcriptPost, ...evaluation.socialReactions, ...currentSike.posts].slice(0, 65),
                    hallOfFameStats: {
                        ...(currentSike.hallOfFameStats || {
                            totalFollowers: 0,
                            leagueTitles: prev.awardsHistory?.length || 0,
                            worldCups: 0,
                            aiReactionsCount: 0,
                            mostTrendingPlayer: prev.allPlayers[0]?.name || 'Star',
                        }),
                        aiReactionsCount:
                            (currentSike.hallOfFameStats?.aiReactionsCount || 0) +
                            evaluation.socialReactions.length,
                    },
                },
            };
        });

        playSFX('success');
        setEvaluatingQA(false);
        onFeedback?.(
            `Press conference wrapped! Fan Buzz ${evaluation.buzzBoost >= 0 ? '+' : ''}${evaluation.buzzBoost}%`,
            evaluation.buzzBoost >= 0 ? 'success' : 'error'
        );
        // Automatically launch an Audience Player-Wish Poll right after answers
        handleRunPlayerPoll(
            false,
            topic === 'DIRECT_SIGNING' || topic === 'AUCTION_RESULTS'
                ? 'After the presser, which player should we target next?'
                : 'After hearing the manager, which player do fans want backed most?'
        );
    };

    const handlePublishPressRelease = async () => {
        const cleanAnnouncement = announcementDraft.trim();
        if (!cleanAnnouncement || publishingRelease) return;
        playSFX('click');
        setPublishingRelease(true);

        const result = await publishOfficialPressRelease(
            cleanAnnouncement,
            fanQuestionDraft.trim() || 'What do you want to see next?',
            gameData
        );
        setReleaseResult(result);

        const releasePost: SikePost = {
            id: `post-release-${Date.now()}`,
            authorName: `${userTeam?.name || 'Franchise'} Official`,
            authorHandle: generateTeamHandle(userTeam?.name || 'franchise'),
            authorRole: 'team',
            personaTag: 'Official Club Dispatch',
            isVerified: true,
            isPressRelease: true,
            content: `📣 OFFICIAL PRESS RELEASE:\n${cleanAnnouncement}\n\n❓ Fan Poll Question: "${fanQuestionDraft.trim()}"`,
            timestamp: 'Just now',
            likes: 2150,
            reposts: 540,
            replies: result.vocalResponses.length,
            viralBadge: 'CLUB DISPATCH',
        };

        const generatedPosts: SikePost[] = result.vocalResponses.slice(0, 4).map((v, idx) => ({
            id: `post-crowd-${Date.now()}-${idx}`,
            authorName: v.personaName,
            authorHandle: v.personaHandle,
            authorRole:
                v.category.toLowerCase().includes('rival')
                    ? 'rival_fan'
                    : v.category.toLowerCase().includes('meme')
                    ? 'meme'
                    : 'fan',
            personaTag: v.category,
            isVerified: false,
            content: `${v.directAnswer} (Wish: ${v.wish})`,
            timestamp: 'Just now',
            likes: 430 + idx * 170,
            reposts: 85 + idx * 35,
            replies: 19 + idx * 8,
        }));

        setGameData(prev => {
            if (!prev) return null;
            const currentSike = prev.sikeShareData || initSikeShareData(prev);
            const curMem = ensurePressMemory(prev);
            const nextBuzz = Math.min(100, Math.max(5, curMem.currentBuzzPct + result.buzzBoost));
            const nextPop = Math.min(100, Math.max(10, (prev.popularity || 50) + result.fanImpact));

            const newExpectations = result.journalistTakes.map(j => `${j.journalistName}: ${j.expectationLogged}`);
            const newArchive: PressBriefingArchiveItem = {
                id: `brief-rel-${Date.now()}`,
                season: prev.currentSeason,
                format: prev.currentFormat,
                mode: 'PRESS_RELEASE',
                topic: 'OFFICIAL_DISPATCH',
                headline: result.mediaHeadlines?.[0]?.headline || cleanAnnouncement.slice(0, 75),
                summary: result.desiresSynthesis,
                buzzDelta: result.buzzBoost,
                timestamp: `Season ${prev.currentSeason}`,
            };

            return {
                ...prev,
                popularity: nextPop,
                pressMemory: {
                    ...curMem,
                    currentBuzzPct: nextBuzz,
                    expectationNotes: [...newExpectations, ...curMem.expectationNotes].slice(0, 20),
                    briefings: [newArchive, ...curMem.briefings].slice(0, 20),
                },
                sikeShareData: {
                    ...currentSike,
                    posts: [releasePost, ...generatedPosts, ...currentSike.posts].slice(0, 65),
                },
            };
        });

        playSFX('success');
        setPublishingRelease(false);
        onFeedback?.(
            `Press release published! Crowd Buzz ${result.buzzBoost >= 0 ? '+' : ''}${result.buzzBoost}%`,
            result.buzzBoost >= 0 ? 'success' : 'error'
        );
    };

    const currentBuzz = pressMemory?.currentBuzzPct ?? Math.min(100, Math.max(20, gameData.popularity || 55));

    return (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-fade-in">
            <div className="bg-slate-950 border border-cyan-400/35 rounded-3xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden text-white shadow-2xl">
                {/* Header */}
                <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-cyan-950 via-slate-900 to-slate-950 border-b border-white/15 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <BroadcastTeamShield teamNameOrId={userTeam?.id || 'kings'} gameData={gameData} size="sm" />
                        <div className="min-w-0">
                            <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300 flex items-center gap-1.5 flex-wrap">
                                <Radio size={13} />
                                <span>{gameData.currentFormat} Media Room</span>
                                <span className="text-amber-300 font-mono">· Buzz {currentBuzz}%</span>
                            </div>
                            <h2 className="font-broadcast text-lg sm:text-2xl font-extrabold uppercase tracking-wide truncate">
                                {TOPIC_TITLES[topic]}
                            </h2>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close press room"
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Mode Switcher */}
                <div className="px-4 sm:px-6 py-2.5 bg-slate-900/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                        <button
                            type="button"
                            onClick={() => {
                                playSFX('click');
                                setActiveMode('LIVE_QA');
                            }}
                            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all ${
                                activeMode === 'LIVE_QA'
                                    ? 'bg-cyan-400 text-slate-950 shadow'
                                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                        >
                            <Mic size={14} />
                            <span>Live Press Q&amp;A</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                playSFX('click');
                                setActiveMode('PRESS_RELEASE');
                            }}
                            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all ${
                                activeMode === 'PRESS_RELEASE'
                                    ? 'bg-amber-400 text-slate-950 shadow'
                                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                        >
                            <Megaphone size={14} />
                            <span>Press Release &amp; Crowd</span>
                        </button>
                    </div>
                    {pressMemory && pressMemory.promises.length > 0 && (
                        <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1 shrink-0">
                            <BookmarkCheck size={13} />
                            <span>{pressMemory.promises.length} Promises Tracked</span>
                        </div>
                    )}
                </div>

                {/* Body */}
                <div className="flex-1 min-h-0 android-scroll p-4 sm:p-5 space-y-4">
                    {/* TAB 1: LIVE PRESS Q&A */}
                    {activeMode === 'LIVE_QA' && (
                        <>
                            {/* Focus Topic Strip */}
                            {!qaEvaluation && (
                                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row gap-2">
                                    <input
                                        type="text"
                                        value={customFocus}
                                        onChange={e => setCustomFocus(e.target.value)}
                                        placeholder="Optional angle for journalists (e.g. new opener, bowling rotation, rival challenge)..."
                                        className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                                    />
                                    <button
                                        type="button"
                                        disabled={loadingQA || evaluatingQA}
                                        onClick={() => loadLiveQASession(customFocus.trim())}
                                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                                    >
                                        <RefreshCw size={13} className={loadingQA ? 'animate-spin' : ''} />
                                        <span>New Questions</span>
                                    </button>
                                </div>
                            )}

                            {loadingQA ? (
                                <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-300 text-sm">
                                    <Loader2 size={26} className="animate-spin text-cyan-400" />
                                    <span>Press Corps &amp; Sike Share mics lining up questions...</span>
                                </div>
                            ) : qaEvaluation ? (
                                <div className="space-y-4">
                                    {/* Evaluation Summary Banner */}
                                    <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-emerald-950/40 border border-cyan-400/35 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                                                <CheckCircle2 size={14} />
                                                <span>Press Briefing Published to Sike Share</span>
                                            </div>
                                            <p className="text-xs text-slate-300 mt-1">
                                                {qaEvaluation.isOnline ? 'Live AI Press Desk' : 'Studio Press Desk'} · Career memory &amp; promises updated
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
                                            <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/30">
                                                Buzz {qaEvaluation.buzzBoost >= 0 ? '+' : ''}{qaEvaluation.buzzBoost}%
                                            </span>
                                            <span className="px-2.5 py-1 rounded-lg bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                                                Fans {qaEvaluation.fanImpact >= 0 ? '+' : ''}{qaEvaluation.fanImpact}%
                                            </span>
                                        </div>
                                    </div>

                                    {/* Media Headlines */}
                                    {qaEvaluation.mediaHeadlines.length > 0 && (
                                        <div className="space-y-2">
                                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                                <Newspaper size={14} className="text-cyan-400" />
                                                <span>Tomorrow&apos;s Back-Page Headlines</span>
                                            </div>
                                            <div className="grid grid-cols-1 gap-2">
                                                {qaEvaluation.mediaHeadlines.map((mh, i) => (
                                                    <div
                                                        key={i}
                                                        className="p-2.5 rounded-xl bg-slate-900/90 border border-white/10 flex items-center justify-between gap-2 text-xs"
                                                    >
                                                        <span className="font-bold text-white">{mh.headline}</span>
                                                        <span
                                                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase shrink-0 ${
                                                                mh.tone === 'positive'
                                                                    ? 'bg-emerald-500/20 text-emerald-300'
                                                                    : mh.tone === 'critical'
                                                                    ? 'bg-rose-500/20 text-rose-300'
                                                                    : 'bg-amber-500/20 text-amber-300'
                                                            }`}
                                                        >
                                                            {mh.tone}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Press Bench Room Reactions + Promises Logged */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="space-y-2">
                                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Press Room Reactions
                                            </div>
                                            {qaEvaluation.roomReactions.map((rr, i) => (
                                                <div key={i} className="p-3 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <span className="font-bold text-white">{rr.speakerName}</span>
                                                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${MOOD_STYLES[rr.mood] || MOOD_STYLES.impressed}`}>
                                                            {rr.mood}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-300 leading-snug">{rr.note}</p>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="space-y-2">
                                            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                                                <BookmarkCheck size={13} />
                                                <span>Saved To Career Memory</span>
                                            </div>
                                            {qaEvaluation.extractedPromises.map((ep, i) => (
                                                <div key={i} className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 space-y-1">
                                                    <div className="text-[11px] font-bold text-amber-300">Logged by {ep.journalistName}</div>
                                                    <p className="text-xs text-white leading-snug">"{ep.promiseText}"</p>
                                                </div>
                                            ))}
                                            {qaEvaluation.rivalStances.map((rs, i) => (
                                                <div key={`riv-${i}`} className="p-2.5 rounded-xl bg-rose-950/25 border border-rose-500/25 text-xs">
                                                    <span className="font-bold text-rose-300">{rs.teamName}: </span>
                                                    <span className="text-slate-200">{rs.take}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Crowd Feed Reactions */}
                                    <div className="space-y-2">
                                        <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                                            <Sparkles size={14} />
                                            <span>Sike Share Crowd Reactions</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {qaEvaluation.socialReactions.map(rx => (
                                                <div key={rx.id} className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-1">
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <span className="font-bold text-white truncate">{rx.authorName}</span>
                                                        <span className="text-[10px] font-bold text-cyan-300 shrink-0">{rx.personaTag || rx.authorRole}</span>
                                                    </div>
                                                    <p className="text-xs text-slate-300 leading-snug">{rx.content}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {renderAudiencePlayerPollPanel()}
                                </div>
                            ) : qaSession ? (
                                <div className="space-y-4">
                                    {qaSession.questions.map((q, idx) => (
                                        <div
                                            key={q.id}
                                            className="p-4 rounded-2xl bg-slate-900/75 border border-white/12 space-y-3"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="w-6 h-6 rounded-lg bg-cyan-500/20 border border-cyan-400/35 text-cyan-300 font-black flex items-center justify-center shrink-0">
                                                        Q{idx + 1}
                                                    </span>
                                                    <span className="font-bold text-white truncate">{q.speakerName}</span>
                                                    <span className="text-cyan-300 truncate">· {q.speakerOutlet}</span>
                                                </div>
                                                <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-[10px] font-bold text-amber-300">
                                                    {q.memoryCallback}
                                                </span>
                                            </div>

                                            <p className="text-sm font-medium text-white italic leading-relaxed">
                                                "{q.question}"
                                            </p>

                                            {/* Quick Tone Reply Chips */}
                                            <div className="flex flex-wrap gap-1.5">
                                                {q.quickOptions.map((opt, optIdx) => {
                                                    const cleanOpt = opt.text.replace(/^"|"$/g, '');
                                                    const isSelected = (answersById[q.id] || '').trim() === cleanOpt;
                                                    return (
                                                        <button
                                                            key={optIdx}
                                                            type="button"
                                                            onClick={() => handleQuickChipSelect(q.id, opt.text)}
                                                            className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-all text-left ${
                                                                isSelected
                                                                    ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                                                                    : 'bg-black/40 border-white/15 text-slate-200 hover:border-cyan-400/50'
                                                            }`}
                                                        >
                                                            {opt.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <textarea
                                                rows={2}
                                                value={answersById[q.id] || ''}
                                                onChange={e =>
                                                    setAnswersById(prev => ({
                                                        ...prev,
                                                        [q.id]: e.target.value,
                                                    }))
                                                }
                                                placeholder="Tap a quick stance above or type your direct quote (blank = No comment)..."
                                                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                                            />
                                        </div>
                                    ))}

                                    <button
                                        type="button"
                                        disabled={evaluatingQA}
                                        onClick={handleSubmitLiveQA}
                                        className="w-full min-h-[46px] px-5 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-broadcast font-extrabold uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                                    >
                                        {evaluatingQA ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" />
                                                <span>Evaluating Quotes &amp; Saving Promises...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Send size={15} />
                                                <span>Publish All Answers to Press &amp; Sike Share</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            ) : null}
                        </>
                    )}

                    {/* TAB 2: OFFICIAL PRESS RELEASE & FAN DESIRES BOARD */}
                    {activeMode === 'PRESS_RELEASE' && (
                        <>
                            {!releaseResult ? (
                                <div className="space-y-4">
                                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-100 space-y-1">
                                        <div className="font-extrabold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                                            <Users size={14} />
                                            <span>10,000-Fan Crowd Pulse &amp; Desires Board</span>
                                        </div>
                                        <p className="text-slate-200 leading-relaxed">
                                            Drop an official announcement and ask your fanbase what they want next. Six vocal personas, ranked crowd desires, and journalist expectations respond live.
                                        </p>
                                    </div>

                                    {/* Quick Announcement Starters */}
                                    <div className="flex flex-wrap gap-1.5">
                                        {[
                                            'We are locking an aggressive fearless brand of cricket this season with full backing for our top-order strikers.',
                                            'Our direct signing & auction strategy prioritizes death-bowling pace and local uncapped match-winners.',
                                            'Workload rest and smart squad rotation will keep every marquee star sharp for the knockout finals.',
                                        ].map((preset, i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={() => setAnnouncementDraft(preset)}
                                                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-slate-300 cursor-pointer"
                                            >
                                                Preset #{i + 1}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="space-y-2">
                                        <label htmlFor="pr-announcement" className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                                            Official Franchise Statement
                                        </label>
                                        <textarea
                                            id="pr-announcement"
                                            rows={3}
                                            value={announcementDraft}
                                            onChange={e => setAnnouncementDraft(e.target.value)}
                                            placeholder={`Announce a vision, Playing XI shakeup, signing plan, or message from ${userTeam?.name || 'the dugout'}...`}
                                            className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label htmlFor="pr-fan-question" className="text-xs font-bold uppercase tracking-wider text-cyan-300 block">
                                            Direct Question to the Fanbase
                                        </label>
                                        <input
                                            id="pr-fan-question"
                                            type="text"
                                            value={fanQuestionDraft}
                                            onChange={e => setFanQuestionDraft(e.target.value)}
                                            placeholder="What do you want to see most from our squad next?"
                                            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        disabled={!announcementDraft.trim() || publishingRelease}
                                        onClick={handlePublishPressRelease}
                                        className="w-full min-h-[46px] px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-broadcast font-extrabold uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                                    >
                                        {publishingRelease ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" />
                                                <span>Polling 10,000 Fans &amp; Press Bench...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Megaphone size={15} />
                                                <span>Release Statement &amp; Poll Supporters</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Dispatch Summary */}
                                    <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/50 via-slate-900 to-cyan-950/40 border border-amber-400/35 space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                                                <Flame size={14} />
                                                <span>Crowd Reaction &amp; Desires Synthesis</span>
                                            </span>
                                            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300">
                                                Buzz {releaseResult.buzzBoost >= 0 ? '+' : ''}{releaseResult.buzzBoost}%
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm text-white font-medium">{releaseResult.dispatchSummary}</p>
                                        <p className="text-xs text-cyan-200">{releaseResult.desiresSynthesis}</p>
                                    </div>

                                    {/* Ranked Crowd Desires */}
                                    <div className="space-y-2">
                                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Top Crowd Desires
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {releaseResult.rankedDesires.map((rd, idx) => (
                                                <div key={idx} className="p-2.5 rounded-xl bg-slate-900/90 border border-white/10 flex items-start justify-between gap-2 text-xs">
                                                    <span className="text-slate-100 font-medium">{idx + 1}. {rd.desire}</span>
                                                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${DEMAND_BADGE_STYLES[rd.demandLevel] || DEMAND_BADGE_STYLES.High}`}>
                                                        {rd.demandLevel}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* 6 Vocal Persona Cards */}
                                    <div className="space-y-2">
                                        <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                                            <MessageSquareQuote size={14} />
                                            <span>6 Vocal Fan &amp; Critic Perspectives</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            {releaseResult.vocalResponses.map((v, idx) => (
                                                <div key={idx} className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <div className="min-w-0 truncate">
                                                            <span className="font-bold text-white">{v.personaName}</span>
                                                            <span className="text-slate-400 ml-1 text-[10px]">· {v.category}</span>
                                                        </div>
                                                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase shrink-0 ${SENTIMENT_STYLES[v.sentiment] || SENTIMENT_STYLES.excited}`}>
                                                            {v.sentiment}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-200 leading-snug">{v.directAnswer}</p>
                                                    <div className="text-[11px] text-amber-300/90 font-medium">Wish: {v.wish}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Journalist Expectations */}
                                    {releaseResult.journalistTakes.length > 0 && (
                                        <div className="space-y-2">
                                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Press Expectations Logged
                                            </div>
                                            {releaseResult.journalistTakes.map((jt, idx) => (
                                                <div key={idx} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold text-white">{jt.journalistName} · <span className="text-cyan-300">{jt.outlet}</span></span>
                                                    </div>
                                                    <p className="text-slate-300">{jt.take}</p>
                                                    <div className="text-[11px] text-amber-300 flex items-center gap-1">
                                                        <AlertCircle size={11} />
                                                        <span>Expectation: {jt.expectationLogged}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {renderAudiencePlayerPollPanel()}

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setReleaseResult(null);
                                            setAnnouncementDraft('');
                                        }}
                                        className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                                    >
                                        Draft Another Release
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-white/15 bg-slate-950/95 flex items-center justify-between gap-2 shrink-0">
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                        {qaEvaluation || releaseResult
                            ? 'Statements & promises are saved to Sike Share and career memory.'
                            : 'Switch between Live Q&A and Official Press Release anytime.'}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-broadcast font-extrabold uppercase tracking-wider text-sm cursor-pointer ml-auto"
                    >
                        {qaEvaluation || releaseResult ? 'Finish Briefing' : 'Close'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PressConferenceModal;
