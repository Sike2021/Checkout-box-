import React, { useState, useMemo } from 'react';
import { 
    GameData, SikePost, SikeReply, SikeShareState, SocialMetrics, PressQuestion, 
    PressOption, Player, Team, ViralMoment 
} from '../../types';
import { 
    formatFollowerCount, initSikeShareData, generatePlayerHandle, generateTeamHandle, generateCommunityPulsePosts, recordFanMemoryEvent 
} from '../../utils/social/socialEngine';
import { generateReplyChainToPost } from '../../geminiService';
import { PressConferenceModal, PressRoomTabMode } from './PressConferenceModal';
import { 
    MessageSquare, Heart, Repeat, Share2, CheckCircle2, TrendingUp, 
    Award, Flame, Trophy, Search, UserPlus, UserCheck, BarChart2, 
    Send, Sparkles, AlertCircle, HelpCircle, Radio, Users, Shield, 
    RadioTower, ArrowLeft, Eye, Mic, Loader2, Megaphone, BookmarkCheck, Newspaper
} from 'lucide-react';
import { playSFX } from '../../utils/core/coreServices';

interface SikeShareProps {
    gameData: GameData;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    showFeedback: (message: string, type?: 'success' | 'error') => void;
    onViewPlayerProfile?: (player: Player) => void;
}

export const SikeShare: React.FC<SikeShareProps> = ({
    gameData,
    setGameData,
    showFeedback,
    onViewPlayerProfile
}) => {
    const [activeTab, setActiveTab] = useState<'FEED' | 'TRENDING' | 'LEADERBOARD' | 'PRESS' | 'HALL_OF_FAME'>('FEED');
    const [selectedHashtagFilter, setSelectedHashtagFilter] = useState<string | null>(null);
    const [selectedTeamFilter, setSelectedTeamFilter] = useState<string>('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSocialProfile, setSelectedSocialProfile] = useState<{
        type: 'player' | 'team';
        id: string;
        name: string;
        handle: string;
        metrics: SocialMetrics;
        bio?: string;
        avatarColor?: string;
        playerObj?: Player;
        teamObj?: Team;
    } | null>(null);

    const [newPostContent, setNewPostContent] = useState('');
    const [showComposeModal, setShowComposeModal] = useState(false);
    const [showPressConferenceModal, setShowPressConferenceModal] = useState(false);
    const [pressInitialMode, setPressInitialMode] = useState<PressRoomTabMode>('LIVE_QA');
    const [replyingToPostId, setReplyingToPostId] = useState<string | null>(null);
    const [replyDraft, setReplyDraft] = useState('');
    const [sendingReplyForId, setSendingReplyForId] = useState<string | null>(null);

    // Initialize or retrieve state
    const sikeState: SikeShareState = useMemo(() => {
        if (gameData.sikeShareData && gameData.sikeShareData.posts && gameData.sikeShareData.posts.length > 0) {
            return gameData.sikeShareData;
        }
        return initSikeShareData(gameData);
    }, [gameData.sikeShareData, gameData]);

    // Handle like toggle
    const handleLike = (postId: string) => {
        playSFX('click');
        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            const updatedPosts = current.posts.map(p => {
                if (p.id === postId) {
                    const liked = !p.userLiked;
                    return {
                        ...p,
                        userLiked: liked,
                        likes: liked ? p.likes + 1 : p.likes - 1
                    };
                }
                return p;
            });
            return {
                ...prev,
                sikeShareData: { ...current, posts: updatedPosts }
            };
        });
    };

    // Handle repost toggle
    const handleRepost = (postId: string) => {
        playSFX('click');
        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            const updatedPosts = current.posts.map(p => {
                if (p.id === postId) {
                    const reposted = !p.userReposted;
                    return {
                        ...p,
                        userReposted: reposted,
                        reposts: reposted ? p.reposts + 1 : p.reposts - 1
                    };
                }
                return p;
            });
            return {
                ...prev,
                sikeShareData: { ...current, posts: updatedPosts }
            };
        });
        showFeedback('Reposted to your Sike Share profile!', 'success');
    };

    // Handle Poll Voting
    const handleVotePoll = (postId: string, optionId: number) => {
        playSFX('click');
        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            const updatedPosts = current.posts.map(p => {
                if (p.id === postId && p.poll && p.poll.userVotedOption === undefined) {
                    const newOptions = p.poll.options.map(opt => {
                        if (opt.id === optionId) {
                            return { ...opt, votes: opt.votes + 1 };
                        }
                        return opt;
                    });
                    return {
                        ...p,
                        poll: {
                            ...p.poll,
                            options: newOptions,
                            totalVotes: p.poll.totalVotes + 1,
                            userVotedOption: optionId
                        }
                    };
                }
                return p;
            });
            return {
                ...prev,
                sikeShareData: { ...current, posts: updatedPosts }
            };
        });
        showFeedback('Vote recorded on Sike Share Poll!', 'success');
    };

    // Handle Press Conference Response
    const handleAnswerPressQuestion = (postId: string, option: PressOption) => {
        playSFX('success');
        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            
            // Adjust manager popularity
            const updatedPopularity = Math.min(100, Math.max(10, (prev.popularity || 50) + option.fanImpact));

            // Generate reaction post from fans based on answer type
            let fanReplyContent = '';
            if (option.type === 'respectful' || option.type === 'calm') {
                fanReplyContent = `👏 Classy response from the manager! That level of focus is exactly what we need for the next fixture. #ManagerClass #SikeShare`;
            } else if (option.type === 'aggressive') {
                fanReplyContent = `🔥 BOOM! Love the manager's fiery attitude in the press conference today! No holding back! #FieryManager`;
            } else {
                fanReplyContent = `🤔 Hmm, the manager gave nothing away in today's presser. Fans want answers! #CricketDebate`;
            }

            const newReactionPost: SikePost = {
                id: `post-reply-${Date.now()}`,
                authorName: 'Sike Share Fan Pulse',
                authorHandle: '@fanpulse_live',
                authorRole: 'fan',
                isVerified: false,
                content: fanReplyContent,
                timestamp: 'Just now',
                likes: Math.floor(Math.random() * 3000) + 500,
                reposts: Math.floor(Math.random() * 800) + 100,
                replies: Math.floor(Math.random() * 200) + 30
            };

            const updatedPosts = current.posts.map(p => {
                if (p.id === postId && p.pressQuestion) {
                    return {
                        ...p,
                        pressQuestion: {
                            ...p.pressQuestion,
                            answered: true,
                            chosenOption: option.type
                        }
                    };
                }
                return p;
            });

            const updatedMemory = recordFanMemoryEvent(current.fanMemory, {
                season: prev.currentSeason,
                format: prev.currentFormat,
                teamIds: [prev.userTeamId],
                kind: 'PRESS',
                summary: `Manager gave a ${option.label.toLowerCase()} response (${option.text.slice(0, 60)})`,
                sentiment: option.fanImpact > 0 ? 'positive' : option.fanImpact < 0 ? 'negative' : 'neutral',
            });

            return {
                ...prev,
                popularity: updatedPopularity,
                sikeShareData: {
                    ...current,
                    fanMemory: updatedMemory,
                    posts: [newReactionPost, ...updatedPosts]
                }
            };
        });

        showFeedback(`Press statement issued! Fan Support ${option.fanImpact >= 0 ? '+' : ''}${option.fanImpact}%`, option.fanImpact >= 0 ? 'success' : 'error');
    };

    // Follow/Unfollow handler
    const handleToggleFollow = (handle: string) => {
        playSFX('click');
        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            const isFollowing = current.followedHandles?.includes(handle);
            const newFollowed = isFollowing
                ? current.followedHandles.filter(h => h !== handle)
                : [...(current.followedHandles || []), handle];

            return {
                ...prev,
                sikeShareData: {
                    ...current,
                    followedHandles: newFollowed
                }
            };
        });
    };

    // Compose custom manager post
    const handlePostStatement = () => {
        if (!newPostContent.trim()) return;
        playSFX('success');
        
        const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
        const managerPost: SikePost = {
            id: `post-manager-${Date.now()}`,
            authorName: `${userTeam?.name || 'Manager'} Official`,
            authorHandle: generateTeamHandle(userTeam?.name || 'manager'),
            authorRole: 'team',
            isVerified: true,
            content: newPostContent.trim(),
            timestamp: 'Just now',
            likes: Math.floor(Math.random() * 5000) + 1200,
            reposts: Math.floor(Math.random() * 1200) + 300,
            replies: Math.floor(Math.random() * 400) + 80,
            viralBadge: 'OFFICIAL STATEMENT'
        };

        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            return {
                ...prev,
                sikeShareData: {
                    ...current,
                    posts: [managerPost, ...current.posts]
                }
            };
        });

        setNewPostContent('');
        setShowComposeModal(false);
        showFeedback('Official Statement posted on Sike Share!', 'success');
    };

    const handleSendPostReply = async (targetPost: SikePost) => {
        const cleanReply = replyDraft.trim();
        if (!cleanReply || sendingReplyForId) return;
        playSFX('click');
        setSendingReplyForId(targetPost.id);

        const userTeam = gameData.teams.find(t => t.id === gameData.userTeamId);
        const managerReply: SikeReply = {
            id: `rep-mgr-${Date.now()}`,
            authorName: `${userTeam?.name || 'Manager'} (You)`,
            authorHandle: generateTeamHandle(userTeam?.name || 'manager'),
            authorRole: 'user',
            personaTag: 'Official Manager',
            content: cleanReply,
            timestamp: 'Just now',
            likes: 12,
        };

        // Append manager reply immediately for crisp UX
        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            return {
                ...prev,
                sikeShareData: {
                    ...current,
                    posts: current.posts.map(p =>
                        p.id === targetPost.id
                            ? {
                                  ...p,
                                  replies: (p.replies || 0) + 1,
                                  repliesList: [...(p.repliesList || []), managerReply],
                              }
                            : p
                    ),
                },
            };
        });

        setReplyDraft('');
        const aiReplies = await generateReplyChainToPost(targetPost, cleanReply, gameData);
        if (aiReplies.length > 0) {
            setGameData(prev => {
                if (!prev) return null;
                const current = prev.sikeShareData || sikeState;
                return {
                    ...prev,
                    sikeShareData: {
                        ...current,
                        posts: current.posts.map(p =>
                            p.id === targetPost.id
                                ? {
                                      ...p,
                                      replies: (p.replies || 0) + aiReplies.length,
                                      repliesList: [...(p.repliesList || []), ...aiReplies],
                                  }
                                : p
                        ),
                    },
                };
            });
        }
        playSFX('success');
        setSendingReplyForId(null);
        setReplyingToPostId(null);
    };

    const handleRefreshCommunityPulse = () => {
        playSFX('click');
        setGameData(prev => {
            if (!prev) return null;
            const current = prev.sikeShareData || sikeState;
            const pulsePosts = generateCommunityPulsePosts(prev, current);
            return {
                ...prev,
                sikeShareData: {
                    ...current,
                    posts: [...pulsePosts, ...(current.posts || [])].slice(0, 80),
                },
            };
        });
        showFeedback('All 8 fanbases reacted to the latest league events!', 'success');
    };

    // Filtered posts logic
    const filteredPosts = useMemo(() => {
        let list = sikeState.posts || [];
        if (selectedHashtagFilter) {
            list = list.filter(p => p.content.includes(selectedHashtagFilter) || p.hashtags?.includes(selectedHashtagFilter));
        }
        if (selectedTeamFilter !== 'ALL') {
            const team = gameData.teams.find(t => t.id === selectedTeamFilter);
            if (team) {
                const needle = team.name.toLowerCase();
                const tag = `#${team.name.replace(/\s+/g, '').toLowerCase()}`;
                list = list.filter(p =>
                    p.authorName.toLowerCase().includes(needle) ||
                    p.content.toLowerCase().includes(needle) ||
                    p.hashtags?.some(h => h.toLowerCase() === tag)
                );
            }
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(p => p.authorName.toLowerCase().includes(q) || p.authorHandle.toLowerCase().includes(q) || p.content.toLowerCase().includes(q));
        }
        return list;
    }, [sikeState.posts, selectedHashtagFilter, selectedTeamFilter, searchQuery, gameData.teams]);

    // Top Followed Players List
    const topFollowedPlayers = useMemo(() => {
        let list = [...gameData.allPlayers]
            .map(p => {
                const soc = sikeState.playerSocials[p.id] || {
                    followers: 0,
                    popularity: 0,
                    reputation: 0,
                    fanHappiness: 0,
                    trendingScore: 0,
                    formRating: 0,
                    handle: generatePlayerHandle(p.name),
                    isVerified: false
                };
                return { player: p, metrics: soc };
            })
            .sort((a, b) => b.metrics.followers - a.metrics.followers);

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(({ player: p, metrics: m }) =>
                p.name.toLowerCase().includes(q) ||
                p.id.toLowerCase().includes(q) ||
                m.handle.toLowerCase().includes(q) ||
                p.role.toLowerCase().includes(q) ||
                p.nationality.toLowerCase().includes(q)
            );
        }

        return list;
    }, [gameData.allPlayers, sikeState.playerSocials, searchQuery]);

    const openPlayerSocial = (player: Player) => {
        const soc = sikeState.playerSocials[player.id] || {
            followers: 0,
            popularity: 0,
            reputation: 0,
            fanHappiness: 0,
            trendingScore: 0,
            formRating: 0,
            handle: generatePlayerHandle(player.name),
            isVerified: false,
            bio: `${player.role} | Cricket International`
        };

        setSelectedSocialProfile({
            type: 'player',
            id: player.id,
            name: player.name,
            handle: soc.handle || generatePlayerHandle(player.name),
            metrics: soc,
            bio: soc.bio || `${player.role} | International Star | Cricket Manager 26`,
            avatarColor: 'bg-gradient-to-tr from-cyan-500 to-blue-600',
            playerObj: player
        });
    };

    const openTeamSocial = (team: Team) => {
        const soc = sikeState.teamSocials[team.id] || {
            followers: 0,
            popularity: 0,
            reputation: 0,
            fanHappiness: 0,
            trendingScore: 0,
            formRating: 0,
            handle: generateTeamHandle(team.name),
            isVerified: false,
            bio: `Official Sike Share account of ${team.name}.`
        };

        setSelectedSocialProfile({
            type: 'team',
            id: team.id,
            name: team.name,
            handle: soc.handle || generateTeamHandle(team.name),
            metrics: soc,
            bio: soc.bio || `Official Club Page | ${team.name}`,
            avatarColor: 'bg-gradient-to-tr from-amber-500 to-orange-600',
            teamObj: team
        });
    };

    return (
        <div className="max-w-3xl mx-auto px-2.5 sm:px-4 pt-2.5 pb-20 space-y-3 animate-fade-in">
            {/* Header Banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-950 via-slate-900 to-blue-950 border border-cyan-500/20 p-3 sm:p-4 shadow-lg">
                <div className="flex items-center justify-between gap-2 relative z-10">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-400 to-blue-500 flex items-center justify-center text-slate-950 font-black shadow-md shrink-0">
                            <RadioTower className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                                <h1 className="text-base sm:text-xl font-black text-white tracking-wide truncate">SIKE SHARE</h1>
                                <CheckCircle2 size={14} className="text-cyan-400 fill-cyan-400/20 shrink-0" />
                            </div>
                            <p className="text-[11px] text-slate-300/80 truncate">
                                Cricket Fan Pulse &amp; Reactions
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                setPressInitialMode('LIVE_QA');
                                setShowPressConferenceModal(true);
                            }}
                            className="min-h-[38px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl shadow transition-all active:scale-95 text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
                        >
                            <Mic size={13} />
                            <span>Press</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowComposeModal(true)}
                            className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black rounded-xl shadow transition-all active:scale-95 text-[11px] uppercase tracking-wider cursor-pointer shrink-0 whitespace-nowrap"
                        >
                            <Send size={13} />
                            <span>Post</span>
                        </button>
                    </div>
                </div>

                {/* All 8 Clubs Fan Filter & Memory Pulse */}
                <div className="flex items-center gap-1.5 overflow-x-auto pt-2 mt-2 border-t border-slate-800/70 no-scrollbar">
                    <button
                        type="button"
                        onClick={() => setSelectedTeamFilter('ALL')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                            selectedTeamFilter === 'ALL'
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                        }`}
                    >
                        All {gameData.teams.length} Clubs
                    </button>
                    {gameData.teams.map(t => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedTeamFilter(t.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                                selectedTeamFilter === t.id
                                    ? 'bg-emerald-400 text-slate-950'
                                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                            }`}
                        >
                            {t.name}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={handleRefreshCommunityPulse}
                        className="ml-auto px-2.5 py-1 rounded-lg text-[10px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 hover:bg-cyan-500/30 whitespace-nowrap cursor-pointer"
                    >
                        Refresh Pulse
                    </button>
                </div>

                {sikeState.fanMemory && sikeState.fanMemory.length > 0 && (
                    <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[10px] text-slate-300 truncate">
                        <span className="font-bold text-amber-300 uppercase mr-1.5">Fan Memory:</span>
                        {sikeState.fanMemory[0].summary}
                    </div>
                )}

                {/* Sub-navigation tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 mt-2.5 border-t border-slate-800/80 no-scrollbar">
                    <button
                        type="button"
                        onClick={() => { setActiveTab('FEED'); setSelectedHashtagFilter(null); }}
                        className={`min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                            activeTab === 'FEED' && !selectedHashtagFilter
                                ? 'bg-cyan-500 text-slate-950 shadow-sm font-black'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                        }`}
                    >
                        <MessageSquare size={12} />
                        <span>Feed</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('TRENDING'); }}
                        className={`min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                            activeTab === 'TRENDING'
                                ? 'bg-cyan-500 text-slate-950 shadow-sm font-black'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                        }`}
                    >
                        <Flame size={12} />
                        <span>Trending</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('LEADERBOARD')}
                        className={`min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                            activeTab === 'LEADERBOARD'
                                ? 'bg-cyan-500 text-slate-950 shadow-sm font-black'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                        }`}
                    >
                        <Users size={12} />
                        <span>Rankings</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('PRESS')}
                        className={`min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                            activeTab === 'PRESS'
                                ? 'bg-cyan-500 text-slate-950 shadow-sm font-black'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                        }`}
                    >
                        <Radio size={12} />
                        <span>Press</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('HALL_OF_FAME')}
                        className={`min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                            activeTab === 'HALL_OF_FAME'
                                ? 'bg-cyan-500 text-slate-950 shadow-sm font-black'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                        }`}
                    >
                        <Trophy size={12} />
                        <span>Hall of Fame</span>
                    </button>
                </div>
            </div>

            {/* Active Hashtag Filter Banner */}
            {selectedHashtagFilter && (
                <div className="flex items-center justify-between px-3 py-2 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-xs font-bold text-cyan-700 dark:text-cyan-300">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                        <Flame size={14} className="text-cyan-500 shrink-0" />
                        <span className="truncate">Topic: <strong className="text-slate-900 dark:text-white">{selectedHashtagFilter}</strong></span>
                    </div>
                    <button 
                        type="button"
                        onClick={() => setSelectedHashtagFilter(null)}
                        className="px-2 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 rounded-lg text-[11px] shrink-0 cursor-pointer"
                    >
                        Clear
                    </button>
                </div>
            )}

            {/* Search Bar */}
            <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search players, teams or #hashtags..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                />
            </div>

            {/* TAB CONTENT: HOME FEED */}
            {activeTab === 'FEED' && (
                <div className="space-y-2.5">
                    {filteredPosts.length === 0 ? (
                        <div className="text-center py-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No posts found</h3>
                            <p className="text-xs text-slate-500 mt-1">Play matches or post an official statement to start the buzz!</p>
                        </div>
                    ) : (
                        filteredPosts.map(post => {
                            const isFollowingAuthor = sikeState.followedHandles?.includes(post.authorHandle);
                            return (
                                <div 
                                    key={post.id}
                                    className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800/80 rounded-xl p-3 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-2"
                                >
                                    {/* Author Info */}
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div 
                                                onClick={() => {
                                                    const pl = gameData.allPlayers.find(p => generatePlayerHandle(p.name) === post.authorHandle);
                                                    if (pl) openPlayerSocial(pl);
                                                }}
                                                className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-black text-slate-950 text-xs cursor-pointer shadow-sm shrink-0"
                                            >
                                                {post.authorName.charAt(0)}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1 flex-wrap">
                                                    <span 
                                                        onClick={() => {
                                                            const pl = gameData.allPlayers.find(p => generatePlayerHandle(p.name) === post.authorHandle);
                                                            if (pl) openPlayerSocial(pl);
                                                        }}
                                                        className="font-bold text-xs text-slate-900 dark:text-white hover:underline cursor-pointer truncate max-w-[140px] sm:max-w-none"
                                                    >
                                                        {post.authorName}
                                                    </span>
                                                    {post.isVerified && (
                                                        <CheckCircle2 size={12} className="text-cyan-400 fill-cyan-400/20 shrink-0" />
                                                    )}
                                                    <span className="text-[10px] text-slate-400 truncate max-w-[95px] sm:max-w-none">{post.authorHandle}</span>
                                                    <span className="text-[10px] text-slate-500 shrink-0">• {post.timestamp}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                                                    <span className={`font-bold uppercase ${
                                                        post.authorRole === 'rival_fan'
                                                            ? 'text-rose-400'
                                                            : post.authorRole === 'meme'
                                                            ? 'text-amber-400'
                                                            : post.authorRole === 'journalist'
                                                            ? 'text-cyan-400'
                                                            : 'text-slate-500 dark:text-slate-400'
                                                    }`}>
                                                        {post.personaTag || (post.authorRole === 'rival_fan' ? `Rival Fan${post.teamTag ? ` · ${post.teamTag}` : ''}` : post.authorRole === 'meme' ? 'Meme Page' : post.authorRole)}
                                                    </span>
                                                    {post.viralBadge && (
                                                        <>
                                                            <span aria-hidden="true" className="text-slate-500">·</span>
                                                            <span className="font-black uppercase text-amber-500 flex items-center gap-1">
                                                                <Flame size={10} />
                                                                {post.viralBadge}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleToggleFollow(post.authorHandle)}
                                            className={`p-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                                                isFollowingAuthor
                                                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                                    : 'bg-cyan-500/10 text-cyan-500 hover:bg-cyan-500/20'
                                            }`}
                                            title={isFollowingAuthor ? 'Following' : 'Follow'}
                                        >
                                            {isFollowingAuthor ? <UserCheck size={14} /> : <UserPlus size={14} />}
                                        </button>
                                    </div>

                                    {/* Content */}
                                    <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                                        {post.content}
                                    </p>

                                    {/* Interactive Poll Component */}
                                    {post.poll && (
                                        <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2 mt-2">
                                            <div className="flex items-center gap-2">
                                                <BarChart2 size={14} className="text-cyan-400" />
                                                <span className="text-xs font-bold text-slate-900 dark:text-white">{post.poll.question}</span>
                                            </div>

                                            <div className="space-y-1.5 pt-1">
                                                {post.poll.options.map(opt => {
                                                    const pct = post.poll!.totalVotes > 0 
                                                        ? Math.round((opt.votes / post.poll!.totalVotes) * 100) 
                                                        : 0;
                                                    const isUserChoice = post.poll!.userVotedOption === opt.id;
                                                    return (
                                                        <button
                                                            key={opt.id}
                                                            disabled={post.poll!.userVotedOption !== undefined}
                                                            onClick={() => handleVotePoll(post.id, opt.id)}
                                                            className={`w-full text-left relative overflow-hidden p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                                                                isUserChoice 
                                                                    ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300' 
                                                                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200'
                                                            }`}
                                                        >
                                                            {/* Percentage Bar background */}
                                                            {post.poll!.userVotedOption !== undefined && (
                                                                <div 
                                                                    className="absolute left-0 top-0 bottom-0 bg-cyan-500/15 transition-all duration-500"
                                                                    style={{ width: `${pct}%` }}
                                                                />
                                                            )}
                                                            <div className="relative z-10 flex items-center justify-between">
                                                                <span>{opt.text}</span>
                                                                {post.poll!.userVotedOption !== undefined && (
                                                                    <span className="font-bold">{pct}%</span>
                                                                )}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <p className="text-[10px] text-slate-400 pt-1">{post.poll.totalVotes.toLocaleString()} votes</p>
                                        </div>
                                    )}

                                    {/* Interactive Press Conference Question */}
                                    {post.pressQuestion && !post.pressQuestion.answered && (
                                        <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-2xl p-4 space-y-3 mt-2">
                                            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-black text-xs uppercase tracking-wider">
                                                <Radio size={14} aria-hidden="true" />
                                                <span>Manager Press Response Required</span>
                                            </div>

                                            <div className="space-y-2">
                                                <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                                                    Choose your official response to journalist {post.pressQuestion.journalistName}:
                                                </p>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                                    {post.pressQuestion.options.map((opt, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => handleAnswerPressQuestion(post.id, opt)}
                                                            className="p-3 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-amber-500 rounded-xl text-left transition-all active:scale-95 space-y-1 group"
                                                        >
                                                            <div className="flex items-center justify-between text-[10px] font-black uppercase text-amber-500">
                                                                <span>{opt.label}</span>
                                                                <span>Morale {opt.moraleImpact >= 0 ? '+' : ''}{opt.moraleImpact}</span>
                                                            </div>
                                                            <p className="text-xs text-slate-700 dark:text-slate-300 italic font-medium leading-snug">
                                                                {opt.text}
                                                            </p>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Footer Action Buttons */}
                                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60 text-slate-400 text-xs font-semibold">
                                        <button 
                                            onClick={() => handleLike(post.id)}
                                            className={`flex items-center gap-1.5 hover:text-rose-500 transition-all ${
                                                post.userLiked ? 'text-rose-500 font-black' : ''
                                            }`}
                                        >
                                            <Heart size={14} className={post.userLiked ? 'fill-rose-500' : ''} />
                                            <span>{post.likes}</span>
                                        </button>

                                        <button 
                                            onClick={() => handleRepost(post.id)}
                                            className={`flex items-center gap-1.5 hover:text-teal-400 transition-all ${
                                                post.userReposted ? 'text-teal-400 font-black' : ''
                                            }`}
                                        >
                                            <Repeat size={14} />
                                            <span>{post.reposts}</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setReplyingToPostId(prev => (prev === post.id ? null : post.id));
                                                setReplyDraft('');
                                            }}
                                            className={`flex items-center gap-1.5 hover:text-cyan-400 transition-all cursor-pointer ${
                                                replyingToPostId === post.id ? 'text-cyan-400 font-black' : ''
                                            }`}
                                        >
                                            <MessageSquare size={14} />
                                            <span>{post.replies} · Reply</span>
                                        </button>

                                        <button 
                                            onClick={() => {
                                                navigator.clipboard?.writeText?.(post.content);
                                                showFeedback('Copied post link to clipboard!', 'success');
                                            }}
                                            className="hover:text-cyan-400 transition-all"
                                        >
                                            <Share2 size={14} />
                                        </button>
                                    </div>

                                    {/* Inline Replies Thread & Manager Reply Input */}
                                    {((post.repliesList && post.repliesList.length > 0) || replyingToPostId === post.id) && (
                                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 space-y-2">
                                            {post.repliesList?.map(rep => (
                                                <div key={rep.id} className="pl-3 ml-1 border-l border-slate-200 dark:border-slate-700 space-y-0.5 text-[11px]">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="font-bold text-slate-900 dark:text-white">{rep.authorName}</span>
                                                        <span className="text-slate-400">{rep.authorHandle}</span>
                                                        {rep.personaTag && (
                                                            <span className={`font-semibold ${
                                                                rep.authorRole === 'rival_fan'
                                                                    ? 'text-rose-400'
                                                                    : rep.authorRole === 'meme'
                                                                    ? 'text-amber-400'
                                                                    : 'text-cyan-400'
                                                            }`}>
                                                                · {rep.personaTag}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-slate-700 dark:text-slate-300 leading-snug">{rep.content}</p>
                                                </div>
                                            ))}

                                            {replyingToPostId === post.id && (
                                                <div className="flex items-center gap-2 pt-1">
                                                    <input
                                                        type="text"
                                                        value={replyDraft}
                                                        onChange={e => setReplyDraft(e.target.value)}
                                                        onKeyDown={e => {
                                                            if (e.key === 'Enter' && replyDraft.trim()) {
                                                                handleSendPostReply(post);
                                                            }
                                                        }}
                                                        placeholder="Reply as Manager — fans & rivals will respond..."
                                                        className="flex-1 min-h-[38px] bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                    <button
                                                        type="button"
                                                        disabled={!replyDraft.trim() || sendingReplyForId === post.id}
                                                        onClick={() => handleSendPostReply(post)}
                                                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                                                    >
                                                        {sendingReplyForId === post.id ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                                                        <span>Send</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            )}

            {/* TAB CONTENT: TRENDING & VIRAL */}
            {activeTab === 'TRENDING' && (
                <div className="space-y-3">
                    {/* Trending Hashtags Grid */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 space-y-2.5">
                        <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-black text-xs uppercase tracking-wider">
                            <Flame size={14} />
                            <span>Trending Cricket Topics</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {sikeState.trendingHashtags.map((item, idx) => (
                                <div
                                    key={idx}
                                    onClick={() => {
                                        setSelectedHashtagFilter(item.tag);
                                        setActiveTab('FEED');
                                    }}
                                    className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 hover:border-cyan-500 rounded-xl cursor-pointer transition-all flex items-center justify-between group"
                                >
                                    <div className="min-w-0">
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold">{item.category}</p>
                                        <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-cyan-500 transition-colors truncate">{item.tag}</h4>
                                        <p className="text-[10px] text-slate-500">{item.postCount}</p>
                                    </div>
                                    <TrendingUp size={16} className="text-cyan-500 opacity-60 group-hover:opacity-100 shrink-0" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Viral Moments Feed */}
                    <div className="space-y-2">
                        <h3 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">Recent Viral Moments</h3>
                        {sikeState.viralMoments.length === 0 ? (
                            <div className="text-center py-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500">
                                No viral moments yet this season. Play matches to ignite trends!
                            </div>
                        ) : (
                            sikeState.viralMoments.map(vm => (
                                <div 
                                    key={vm.id}
                                    className="bg-gradient-to-r from-amber-500/10 via-white dark:via-slate-900 to-orange-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between gap-2.5"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="p-2 rounded-lg bg-amber-500/20 text-amber-500 font-black shrink-0">
                                            <Flame size={16} />
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">{vm.title}</h4>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{vm.matchDescription}</p>
                                            <p className="text-[10px] text-slate-400 mt-0.5">{vm.timestamp}</p>
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <span className="text-[11px] font-black text-amber-600 dark:text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-1 rounded-lg inline-block whitespace-nowrap tabular-nums">
                                            +{formatFollowerCount(vm.followersChange)}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* TAB CONTENT: POPULARITY RANKINGS */}
            {activeTab === 'LEADERBOARD' && (
                <div className="space-y-3">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-black text-xs uppercase tracking-wider">
                                <Users size={14} />
                                <span>Most Followed Players</span>
                            </div>
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Live</span>
                        </div>

                        <div className="space-y-1.5">
                            {topFollowedPlayers.slice(0, 50).map((item, idx) => {
                                const p = item.player;
                                const m = item.metrics;
                                return (
                                    <div
                                        key={p.id}
                                        onClick={() => openPlayerSocial(p)}
                                        className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 hover:border-cyan-500 rounded-xl flex items-center justify-between gap-2 cursor-pointer transition-all group"
                                    >
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <span className="text-[11px] font-black text-slate-400 w-6 shrink-0 tabular-nums">#{idx + 1}</span>
                                            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-black text-slate-950 text-xs shrink-0">
                                                {p.name.charAt(0)}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1">
                                                    <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-cyan-500 transition-colors truncate">
                                                        {p.name}
                                                    </h4>
                                                    {m.isVerified && <CheckCircle2 size={11} className="text-cyan-400 shrink-0" />}
                                                </div>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{m.handle} • {p.role} • {p.nationality}</p>
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0 tabular-nums">
                                            <p className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
                                                {formatFollowerCount(m.followers)}
                                            </p>
                                            <p className="text-[10px] text-cyan-600 dark:text-cyan-400 font-semibold whitespace-nowrap">
                                                {m.popularity}% Pop
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB CONTENT: PRESS ROOM & CROWD MEMORY HUB */}
            {activeTab === 'PRESS' && (() => {
                const pressMemory = gameData.pressMemory;
                const buzzPct = pressMemory?.currentBuzzPct ?? Math.min(100, Math.max(20, gameData.popularity || 55));
                const promises = pressMemory?.promises || [];
                const briefings = pressMemory?.briefings || [];
                const playerPolls = pressMemory?.playerPolls || [];

                return (
                    <div className="space-y-3">
                        {/* Press Hub Hero + Fan Buzz Meter */}
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-1.5 text-amber-500 font-black text-xs uppercase tracking-wider">
                                        <Radio size={14} />
                                        <span>StoryCrowd Press &amp; Crowd Room</span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Hold live memory-aware Press Q&amp;As or issue an official Press Release to poll 10,000+ supporters &amp; rival fans.
                                    </p>
                                </div>
                                <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-right shrink-0">
                                    <div className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-300">Fan Buzz</div>
                                    <div className="text-base font-black text-amber-500 tabular-nums">{buzzPct}%</div>
                                </div>
                            </div>

                            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-amber-400 to-emerald-400 transition-all duration-500"
                                    style={{ width: `${Math.min(100, Math.max(5, buzzPct))}%` }}
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPressInitialMode('LIVE_QA');
                                        setShowPressConferenceModal(true);
                                    }}
                                    className="min-h-[42px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Mic size={14} />
                                    <span>Hold Live Press Q&amp;A</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPressInitialMode('PRESS_RELEASE');
                                        setShowPressConferenceModal(true);
                                    }}
                                    className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Megaphone size={14} />
                                    <span>Issue Press Release</span>
                                </button>
                            </div>
                        </div>

                        {/* Remembered Promises Accountability Board */}
                        {promises.length > 0 && (
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                                <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-500">
                                    <BookmarkCheck size={14} />
                                    <span>Tracked Manager Promises ({promises.length})</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {promises.slice(0, 6).map(pr => (
                                        <div key={pr.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                                <span>S{pr.season} · {pr.format}</span>
                                                <span className="text-cyan-500">{pr.journalistName}</span>
                                            </div>
                                            <p className="text-slate-800 dark:text-slate-200 font-medium">"{pr.promiseText}"</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Fan Player-Wish Poll Results & Interests */}
                        {playerPolls.length > 0 && (
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-500">
                                        <Users size={14} />
                                        <span>Fan Player-Wish Poll Results ({playerPolls.length})</span>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400">Latest Crowd Interests</span>
                                </div>
                                <div className="space-y-3">
                                    {playerPolls.slice(0, 4).map(poll => (
                                        <div key={poll.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-bold text-slate-900 dark:text-white">{poll.pollQuestion}</span>
                                                <span className="text-[10px] font-mono font-bold text-emerald-500 shrink-0">
                                                    {poll.totalVotes.toLocaleString()} votes · {poll.askedByManager ? 'Manager Asked' : 'Post-Presser'}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-cyan-600 dark:text-cyan-300 font-medium">{poll.interestSummary}</p>
                                            <div className="space-y-1.5">
                                                {poll.options.map((opt, idx) => (
                                                    <div key={opt.playerId} className="space-y-0.5">
                                                        <div className="flex items-center justify-between gap-2 text-[11px]">
                                                            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                                                {idx === 0 ? '★ ' : ''}{opt.playerName}
                                                                {opt.role && <span className="text-slate-400 font-normal"> · {opt.role}</span>}
                                                            </span>
                                                            <span className="font-mono font-bold text-amber-500 shrink-0 tabular-nums">
                                                                {opt.pct}% ({opt.votes.toLocaleString()})
                                                            </span>
                                                        </div>
                                                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full ${idx === 0 ? 'bg-emerald-400' : 'bg-cyan-500/80'}`}
                                                                style={{ width: `${Math.max(3, opt.pct)}%` }}
                                                            />
                                                        </div>
                                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{opt.fanReason}</p>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="pt-1 border-t border-slate-200 dark:border-slate-800 text-[10px] space-y-0.5">
                                                <p className="text-emerald-600 dark:text-emerald-300"><strong>Top Fan:</strong> {poll.topFanTake}</p>
                                                {poll.rivalTrollTake && (
                                                    <p className="text-rose-500 dark:text-rose-300"><strong>Rival Troll:</strong> {poll.rivalTrollTake}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Briefings Archive */}
                        {briefings.length > 0 && (
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                                <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-cyan-500">
                                    <Newspaper size={14} />
                                    <span>Press Archive ({briefings.length})</span>
                                </div>
                                <div className="space-y-2">
                                    {briefings.slice(0, 6).map(br => (
                                        <div key={br.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-slate-900 dark:text-white truncate">{br.headline}</span>
                                                <span className="text-[10px] font-mono font-bold text-amber-500 shrink-0">
                                                    Buzz {br.buzzDelta >= 0 ? '+' : ''}{br.buzzDelta}%
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{br.summary}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Feed Post Press Questions */}
                        {filteredPosts.filter(p => p.pressQuestion).length === 0 && briefings.length === 0 ? (
                            <div className="text-center py-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                                <Radio className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Press bench is ready</h3>
                                <p className="text-xs text-slate-500 mt-1">Click Hold Live Press Q&amp;A or Issue Press Release above anytime!</p>
                            </div>
                        ) : (
                            filteredPosts.filter(p => p.pressQuestion).map(p => (
                                <div key={p.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                                    <div className="flex items-center gap-1.5 mb-1.5">
                                        <span className="font-bold text-xs text-slate-900 dark:text-white">{p.pressQuestion?.journalistName}</span>
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">({p.pressQuestion?.journalistOutlet})</span>
                                    </div>
                                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium italic">"{p.pressQuestion?.question}"</p>
                                    {p.pressQuestion?.answered && (
                                        <div className="mt-2 p-2 bg-cyan-500/10 border border-cyan-500/20 rounded-lg text-xs text-cyan-600 dark:text-cyan-300">
                                            ✓ Answered with <strong>{p.pressQuestion.chosenOption?.toUpperCase()}</strong> response.
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                );
            })()}

            {/* TAB CONTENT: HALL OF FAME */}
            {activeTab === 'HALL_OF_FAME' && (
                <div className="space-y-3">
                    <div className="bg-gradient-to-r from-amber-500/20 via-slate-900 to-yellow-500/20 border border-amber-500/40 rounded-2xl p-4 space-y-3 text-center">
                        <Trophy size={28} className="text-amber-400 mx-auto" />
                        <h2 className="text-base sm:text-lg font-black text-white">SIKE SHARE HALL OF FAME</h2>
                        <p className="text-xs text-slate-300 max-w-md mx-auto">
                            Long-term social impact, viral moments, and fan engagement across your career.
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                            <div className="p-2.5 bg-slate-950/80 rounded-xl border border-amber-500/20">
                                <p className="text-[10px] text-slate-400 uppercase font-black">Squad Followers</p>
                                <p className="text-sm sm:text-base font-black text-amber-400 mt-0.5 tabular-nums">
                                    {formatFollowerCount(topFollowedPlayers.reduce((acc, curr) => acc + curr.metrics.followers, 0))}
                                </p>
                            </div>

                            <div className="p-2.5 bg-slate-950/80 rounded-xl border border-amber-500/20">
                                <p className="text-[10px] text-slate-400 uppercase font-black">League Titles</p>
                                <p className="text-sm sm:text-base font-black text-amber-400 mt-0.5 tabular-nums">
                                    🏆 {gameData.awardsHistory?.length || 0}
                                </p>
                            </div>

                            <div className="p-2.5 bg-slate-950/80 rounded-xl border border-amber-500/20">
                                <p className="text-[10px] text-slate-400 uppercase font-black">Fan Reactions</p>
                                <p className="text-sm sm:text-base font-black text-amber-400 mt-0.5 tabular-nums">
                                    {(sikeState.hallOfFameStats?.aiReactionsCount || 280000).toLocaleString()}
                                </p>
                            </div>

                            <div className="p-2.5 bg-slate-950/80 rounded-xl border border-amber-500/20">
                                <p className="text-[10px] text-slate-400 uppercase font-black">Most Trending</p>
                                <p className="text-xs font-black text-amber-400 mt-1 truncate">
                                    🔥 {topFollowedPlayers[0]?.player.name || 'Legend'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* PLAYER / TEAM SOCIAL PROFILE MODAL */}
            {selectedSocialProfile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl space-y-3 animate-scale-up max-h-[88vh] overflow-y-auto">
                        <div className="relative h-20 bg-gradient-to-r from-cyan-900 to-blue-950 border-b border-slate-800 p-3">
                            <button
                                type="button"
                                onClick={() => setSelectedSocialProfile(null)}
                                className="absolute top-2.5 right-2.5 p-1.5 bg-black/40 hover:bg-black/60 text-white rounded-full transition-all cursor-pointer"
                            >
                                ✕
                            </button>
                            <div className="absolute -bottom-5 left-4 w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-400 to-blue-600 border-2 border-slate-900 flex items-center justify-center font-black text-slate-950 text-lg shadow-xl">
                                {selectedSocialProfile.name.charAt(0)}
                            </div>
                        </div>

                        <div className="p-4 pt-3 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <h3 className="text-base font-black text-white truncate">{selectedSocialProfile.name}</h3>
                                        <CheckCircle2 size={14} className="text-cyan-400 shrink-0" />
                                    </div>
                                    <p className="text-[11px] text-slate-400 truncate">{selectedSocialProfile.handle}</p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleToggleFollow(selectedSocialProfile.handle)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all shrink-0 cursor-pointer ${
                                        sikeState.followedHandles?.includes(selectedSocialProfile.handle)
                                            ? 'bg-slate-800 text-slate-300'
                                            : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow'
                                    }`}
                                >
                                    {sikeState.followedHandles?.includes(selectedSocialProfile.handle) ? 'Following' : 'Follow'}
                                </button>
                            </div>

                            <p className="text-xs text-slate-300 leading-relaxed">{selectedSocialProfile.bio}</p>

                            <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-800 text-center tabular-nums">
                                <div>
                                    <p className="text-[10px] text-slate-400 uppercase font-black">Followers</p>
                                    <p className="text-xs font-black text-white">{formatFollowerCount(selectedSocialProfile.metrics.followers)}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-400 uppercase font-black">Popularity</p>
                                    <p className="text-xs font-black text-cyan-400">{selectedSocialProfile.metrics.popularity}%</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-400 uppercase font-black">Form</p>
                                    <p className="text-xs font-black text-amber-400">⭐ {selectedSocialProfile.metrics.formRating}</p>
                                </div>
                            </div>

                            {/* Player Posts Feed Section */}
                            <div className="space-y-2 pt-1">
                                <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-wider flex items-center justify-between">
                                    <span>Posts &amp; Statements</span>
                                    <span className="text-[10px] text-cyan-400">
                                        {sikeState.posts.filter(p => p.authorHandle === selectedSocialProfile.handle || p.content.toLowerCase().includes(selectedSocialProfile.name.toLowerCase())).length} posts
                                    </span>
                                </h4>

                                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                    {sikeState.posts.filter(p => p.authorHandle === selectedSocialProfile.handle || p.content.toLowerCase().includes(selectedSocialProfile.name.toLowerCase())).length === 0 ? (
                                        <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center text-xs text-slate-500">
                                            No Sike Share posts recorded yet for {selectedSocialProfile.name}.
                                        </div>
                                    ) : (
                                        sikeState.posts
                                            .filter(p => p.authorHandle === selectedSocialProfile.handle || p.content.toLowerCase().includes(selectedSocialProfile.name.toLowerCase()))
                                            .map(post => (
                                                <div key={post.id} className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1.5">
                                                    <div className="flex items-center justify-between text-[11px]">
                                                        <div className="flex items-center gap-1 font-bold text-white min-w-0">
                                                            <span className="truncate">{post.authorName}</span>
                                                            {post.isVerified && <CheckCircle2 size={11} className="text-cyan-400 shrink-0" />}
                                                        </div>
                                                        <span className="text-[10px] text-slate-500 shrink-0">{post.timestamp}</span>
                                                    </div>
                                                    <p className="text-xs text-slate-200 leading-relaxed">{post.content}</p>
                                                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 font-semibold border-t border-slate-900">
                                                        <button type="button" onClick={() => handleLike(post.id)} className={`flex items-center gap-1 hover:text-rose-400 ${post.userLiked ? 'text-rose-500 font-black' : ''}`}>
                                                            <Heart size={11} className={post.userLiked ? 'fill-rose-500' : ''} />
                                                            <span>{post.likes}</span>
                                                        </button>
                                                        <button type="button" onClick={() => handleRepost(post.id)} className={`flex items-center gap-1 hover:text-teal-400 ${post.userReposted ? 'text-teal-400 font-black' : ''}`}>
                                                            <Repeat size={11} />
                                                            <span>{post.reposts}</span>
                                                        </button>
                                                        <div className="flex items-center gap-1">
                                                            <MessageSquare size={11} />
                                                            <span>{post.replies}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                    )}
                                </div>
                            </div>

                            {selectedSocialProfile.playerObj && onViewPlayerProfile && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const p = selectedSocialProfile.playerObj!;
                                        setSelectedSocialProfile(null);
                                        onViewPlayerProfile(p);
                                    }}
                                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-cyan-300 rounded-xl transition-all cursor-pointer"
                                >
                                    View Full Career Scouting Profile
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* COMPOSE STATEMENT MODAL */}
            {showComposeModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-4 space-y-3 animate-scale-up">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <h3 className="text-sm font-black text-white">Post Official Statement</h3>
                            <button type="button" onClick={() => setShowComposeModal(false)} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
                        </div>

                        <textarea
                            value={newPostContent}
                            onChange={(e) => setNewPostContent(e.target.value)}
                            placeholder="Share an official team update, trophy dedication, or fan message..."
                            rows={4}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowComposeModal(false)}
                                className="px-3.5 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handlePostStatement}
                                className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-xs font-black shadow cursor-pointer"
                            >
                                Publish
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <PressConferenceModal
                isOpen={showPressConferenceModal}
                topic="GENERAL"
                initialMode={pressInitialMode}
                contextSummary={`Season ${gameData.currentSeason} ${gameData.currentFormat} campaign media briefing for ${gameData.teams.find(t => t.id === gameData.userTeamId)?.name || 'Franchise'}.`}
                gameData={gameData}
                setGameData={setGameData}
                onFeedback={showFeedback}
                onClose={() => setShowPressConferenceModal(false)}
            />
        </div>
    );
};

export default SikeShare;
