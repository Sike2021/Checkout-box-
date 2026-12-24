import React, { useMemo, useState } from 'react';
import { Flame, MessageSquareQuote, Newspaper, ShieldAlert, Swords, Trophy } from 'lucide-react';
import { GameData, NewsArticle } from '../../types';
import { BroadcastBackdrop } from '../match/BroadcastGraphics';
import { getMatchRivalryInfo, pickKeyDuelPlayers } from '../../utils/career/rivalryEngine';

interface NewsProps {
    news: NewsArticle[];
    gameData?: GameData;
    onOpenPress?: () => void;
}

type NewsFilter = 'ALL' | 'RIVALRY' | 'TROLL' | 'CHALLENGE' | 'MATCH';

const FILTER_TABS: { key: NewsFilter; label: string }[] = [
    { key: 'ALL', label: 'All Wire' },
    { key: 'RIVALRY', label: 'Derbies & Rivalries' },
    { key: 'TROLL', label: 'Team Trolls' },
    { key: 'CHALLENGE', label: 'Player Challenges' },
    { key: 'MATCH', label: 'Match & League' },
];

const stripHtml = (raw: string): string =>
    (raw || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const News: React.FC<NewsProps> = ({ news, gameData, onOpenPress }) => {
    const [activeFilter, setActiveFilter] = useState<NewsFilter>('ALL');

    const upcomingDerbySpotlight = useMemo(() => {
        if (!gameData) return null;
        const schedule = gameData.schedule?.[gameData.currentFormat] || [];
        const idx = gameData.currentMatchIndex?.[gameData.currentFormat] || 0;
        const nextMatch = schedule[idx];
        if (!nextMatch) return null;
        const info = getMatchRivalryInfo(nextMatch.teamA, nextMatch.teamB, gameData, nextMatch.group);
        const teamA = gameData.teams.find(t => t.name === nextMatch.teamA);
        const teamB = gameData.teams.find(t => t.name === nextMatch.teamB);
        const duels = pickKeyDuelPlayers(teamA, teamB);
        return { nextMatch, info, duels };
    }, [gameData]);

    const filteredNews = useMemo(() => {
        if (activeFilter === 'ALL') return news;
        if (activeFilter === 'RIVALRY') {
            return news.filter(a => a.type === 'derby' || a.type === 'rivalry' || a.type === 'h2h' || a.category === 'Derby & Rivalry');
        }
        if (activeFilter === 'TROLL') {
            return news.filter(a => a.type === 'troll' || a.category === 'Team Banter & Trolls');
        }
        if (activeFilter === 'CHALLENGE') {
            return news.filter(a => a.type === 'challenge' || a.category === 'Player Challenge');
        }
        return news.filter(a => !['derby', 'rivalry', 'troll', 'challenge'].includes(a.type || ''));
    }, [news, activeFilter]);

    const countByType = useMemo(() => ({
        RIVALRY: news.filter(a => a.type === 'derby' || a.type === 'rivalry' || a.type === 'h2h').length,
        TROLL: news.filter(a => a.type === 'troll').length,
        CHALLENGE: news.filter(a => a.type === 'challenge').length,
    }), [news]);

    const renderTypeAccent = (article: NewsArticle) => {
        if (article.type === 'derby' || article.type === 'rivalry') {
            return {
                card: 'border-rose-500/45 bg-gradient-to-br from-[#230a20]/95 via-[#180929]/95 to-[#120726]/95',
                label: article.type === 'derby' ? 'DERBY SPECIAL' : 'ARCH-RIVALS',
                labelClass: 'text-rose-300',
                headlineClass: 'text-amber-300',
                Icon: Flame,
            };
        }
        if (article.type === 'troll') {
            return {
                card: 'border-cyan-400/45 bg-gradient-to-br from-[#071f2e]/95 via-[#111033]/95 to-[#16082e]/95',
                label: 'BANTER & TROLL',
                labelClass: 'text-cyan-300',
                headlineClass: 'text-cyan-200',
                Icon: ShieldAlert,
            };
        }
        if (article.type === 'challenge') {
            return {
                card: 'border-amber-400/45 bg-gradient-to-br from-[#261807]/95 via-[#1a0b2c]/95 to-[#130724]/95',
                label: 'PLAYER CHALLENGE',
                labelClass: 'text-amber-300',
                headlineClass: 'text-amber-200',
                Icon: Swords,
            };
        }
        return {
            card: 'bg-white dark:bg-[#150833]/90 border-slate-200 dark:border-white/15',
            label: (article.type || 'League').toUpperCase(),
            labelClass: 'text-fuchsia-600 dark:text-purple-200/80',
            headlineClass: 'text-fuchsia-700 dark:text-amber-300',
            Icon: Newspaper,
        };
    };

    return (
        <div className="p-3 sm:p-5 space-y-4">
            <BroadcastBackdrop className="rounded-2xl border border-white/15 p-4 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">
                            Press Desk · Derbies, Banter &amp; Wire
                        </div>
                        <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white mt-0.5">
                            League News &amp; Rivalry Hub
                        </h2>
                    </div>
                    {onOpenPress && (
                        <button
                            onClick={onOpenPress}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-broadcast text-xs font-extrabold uppercase tracking-wider cursor-pointer active:scale-95 transition"
                        >
                            Open Press Room
                        </button>
                    )}
                </div>

                {upcomingDerbySpotlight && (
                    <div className="mt-3 pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-rose-300">
                                <Trophy size={12} />
                                <span>{upcomingDerbySpotlight.info.derbyTitle}</span>
                                <span className="text-white/40">·</span>
                                <span className="text-amber-300">{upcomingDerbySpotlight.info.intensity}</span>
                            </div>
                            <p className="font-broadcast text-base sm:text-lg font-extrabold uppercase tracking-wide text-white truncate">
                                {upcomingDerbySpotlight.nextMatch.teamA} vs {upcomingDerbySpotlight.nextMatch.teamB}
                            </p>
                            <p className="text-[11px] text-purple-100/80">
                                {upcomingDerbySpotlight.info.situationLabel}
                                {upcomingDerbySpotlight.info.totalMeetings > 0 && (
                                    <> · H2H {upcomingDerbySpotlight.info.headToHeadWinsA}–{upcomingDerbySpotlight.info.headToHeadWinsB}</>
                                )}
                            </p>
                        </div>
                        {upcomingDerbySpotlight.duels.batterA && upcomingDerbySpotlight.duels.bowlerB && (
                            <div className="bg-black/40 border border-amber-400/30 rounded-xl px-3 py-2 text-right shrink-0">
                                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-300 block">
                                    Marquee Duel
                                </span>
                                <span className="font-broadcast text-sm font-extrabold text-white">
                                    {upcomingDerbySpotlight.duels.batterA.name} vs {upcomingDerbySpotlight.duels.bowlerB.name}
                                </span>
                            </div>
                        )}
                    </div>
                )}
            </BroadcastBackdrop>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {FILTER_TABS.map(tab => {
                    const active = activeFilter === tab.key;
                    const count =
                        tab.key === 'RIVALRY' ? countByType.RIVALRY :
                        tab.key === 'TROLL' ? countByType.TROLL :
                        tab.key === 'CHALLENGE' ? countByType.CHALLENGE :
                        null;
                    return (
                        <button
                            key={tab.key}
                            onClick={() => setActiveFilter(tab.key)}
                            className={`shrink-0 min-h-[36px] px-3 py-1.5 rounded-lg font-broadcast text-xs font-extrabold uppercase tracking-wider border transition cursor-pointer ${
                                active
                                    ? 'bg-amber-400 border-amber-300 text-slate-950 shadow'
                                    : 'bg-slate-900/70 border-white/15 text-slate-200 hover:bg-slate-800'
                            }`}
                        >
                            {tab.label}
                            {count !== null && count > 0 && (
                                <span className={`ml-1.5 font-mono-tab ${active ? 'text-slate-900' : 'text-amber-300'}`}>
                                    {count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {filteredNews.length === 0 ? (
                <div className="bg-white dark:bg-[#150833] border border-slate-200 dark:border-white/15 rounded-2xl p-8 text-center space-y-2 shadow-sm">
                    <Newspaper size={32} className="mx-auto text-slate-400 dark:text-purple-300/60" aria-hidden="true" />
                    <p className="font-broadcast text-lg uppercase tracking-wide text-slate-700 dark:text-white">No Headlines In This Feed Yet</p>
                    <p className="text-xs text-slate-500 dark:text-purple-200/70">Advance days or play matches to spark derbies, player challenges, and franchise banter wars.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredNews.map(article => {
                        const style = renderTypeAccent(article);
                        const Icon = style.Icon;
                        const isSpecial = ['derby', 'rivalry', 'troll', 'challenge'].includes(article.type || '');
                        return (
                            <article key={article.id} className={`border p-4 rounded-xl shadow-sm space-y-2 ${style.card}`}>
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1.5">
                                    <div className="space-y-0.5 min-w-0">
                                        <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] ${style.labelClass}`}>
                                            <Icon size={12} />
                                            <span>{style.label}</span>
                                            {article.situationLabel && (
                                                <>
                                                    <span className="text-white/30">·</span>
                                                    <span className="text-white/75 truncate">{article.situationLabel}</span>
                                                </>
                                            )}
                                        </div>
                                        <h3 className={`font-broadcast text-lg sm:text-xl font-extrabold uppercase tracking-wide leading-tight ${style.headlineClass}`}>
                                            {article.headline}
                                        </h3>
                                    </div>
                                    <time className="text-[11px] font-mono-tab text-slate-500 dark:text-purple-200/70 shrink-0">
                                        {article.date}
                                    </time>
                                </div>

                                <p className={`text-xs sm:text-sm leading-relaxed ${isSpecial ? 'text-slate-100' : 'text-slate-700 dark:text-slate-200'}`}>
                                    {stripHtml(article.content)}
                                </p>

                                {article.quoteText && (
                                    <div className="rounded-lg bg-black/45 border-l-2 border-amber-400 px-3 py-2 flex items-start gap-2">
                                        <MessageSquareQuote size={15} className="text-amber-300 shrink-0 mt-0.5" />
                                        <div className="min-w-0">
                                            <p className="text-xs italic text-white leading-snug">
                                                &ldquo;{article.quoteText}&rdquo;
                                            </p>
                                            {article.quoteAuthor && (
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90 mt-1">
                                                    — {article.quoteAuthor}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {(article.duelHeadline || (article.involvedPlayers && article.involvedPlayers.length > 0)) && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-[11px]">
                                        {article.duelHeadline && (
                                            <span className="font-broadcast font-bold uppercase tracking-wider text-rose-200">
                                                Key Clash: {article.duelHeadline}
                                            </span>
                                        )}
                                        {article.involvedPlayers && article.involvedPlayers.length > 0 && (
                                            <span className="text-slate-300 font-medium">
                                                {article.involvedPlayers.map(p => `${p.playerName} (${p.roleLabel})`).join(' · ')}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default News;
