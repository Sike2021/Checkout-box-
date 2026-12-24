package com.example.model

/**
 * Social network (SikeShare), Fan Memory, Viral Moments, and Press Room data models.
 * Migrated 1:1 from types.ts and utils/social/socialEngine.ts.
 */

data class SocialMetrics(
    val followers: Int = 0,
    val popularity: Int = 0,
    val reputation: Int = 0,
    val fanHappiness: Int = 0,
    val trendingScore: Int = 0,
    val formRating: Double = 0.0,
    val following: Int = 0,
    val bio: String = "",
    val handle: String = "",
    val isVerified: Boolean = false
)

data class SikePollOption(
    val id: Int,
    val text: String,
    val votes: Int = 0
)

data class SikePoll(
    val id: String,
    val question: String,
    val options: List<SikePollOption> = emptyList(),
    val totalVotes: Int = 0,
    val userVotedOption: Int? = null
)

data class PressOption(
    val type: String, // calm, respectful, aggressive, ignore
    val text: String,
    val label: String,
    val moraleImpact: Int = 0,
    val fanImpact: Int = 0,
    val boardImpact: Int = 0
)

data class PressQuestion(
    val id: String,
    val journalistName: String,
    val journalistHandle: String,
    val journalistOutlet: String,
    val question: String,
    val options: List<PressOption> = emptyList(),
    val answered: Boolean = false,
    val chosenOption: String? = null
)

data class SikeReply(
    val id: String,
    val authorName: String,
    val authorHandle: String,
    val authorRole: String = "fan", // user, fan, rival_fan, meme, journalist, player, team
    val personaTag: String? = null,
    val content: String,
    val timestamp: String = "Just now",
    val likes: Int = 0
)

data class SikePost(
    val id: String,
    val authorName: String,
    val authorHandle: String,
    val authorRole: String = "fan", // news, expert, player, team, journalist, fan, rival_fan, meme
    val personaTag: String? = null,
    val teamTag: String? = null,
    val isVerified: Boolean = false,
    val isPressRelease: Boolean = false,
    val content: String,
    val timestamp: String = "Just now",
    val likes: Int = 0,
    val reposts: Int = 0,
    val replies: Int = 0,
    val userLiked: Boolean = false,
    val userReposted: Boolean = false,
    val hashtags: List<String> = emptyList(),
    val viralBadge: String? = null,
    val poll: SikePoll? = null,
    val pressQuestion: PressQuestion? = null,
    val repliesList: List<SikeReply> = emptyList()
)

data class ViralMoment(
    val id: String,
    val title: String,
    val type: String, // CENTURY, DOUBLE_CENTURY, FIVE_WICKET_HAUL, HAT_TRICK, THRILLER
    val playerId: String,
    val playerName: String,
    val followersChange: Int = 0,
    val matchDescription: String = "",
    val timestamp: String = "Just now"
)

data class FanMemoryEntry(
    val id: String,
    val season: Int,
    val format: Format,
    val teamIds: List<String> = emptyList(),
    val playerIds: List<String> = emptyList(),
    val kind: String, // WIN, LOSS, PRESS, RELEASE, DEPARTURE, PROMISE_BROKEN, SIGNING
    val summary: String,
    val sentiment: String = "neutral", // positive, negative, neutral
    val timestamp: String = ""
)

data class TrendingHashtag(
    val tag: String,
    val postCount: String = "0 posts",
    val category: String = "Trending in Sports"
)

data class SocialHallOfFameStats(
    val totalFollowers: Int = 0,
    val leagueTitles: Int = 0,
    val worldCups: Int = 0,
    val aiReactionsCount: Int = 0,
    val mostTrendingPlayer: String = "Cricket Legend"
)

data class SikeShareState(
    val posts: List<SikePost> = emptyList(),
    val playerSocials: Map<String, SocialMetrics> = emptyMap(),
    val teamSocials: Map<String, SocialMetrics> = emptyMap(),
    val followedHandles: List<String> = emptyList(),
    val trendingHashtags: List<TrendingHashtag> = emptyList(),
    val viralMoments: List<ViralMoment> = emptyList(),
    val fanMemory: List<FanMemoryEntry> = emptyList(),
    val hallOfFameStats: SocialHallOfFameStats = SocialHallOfFameStats()
)

// --- Press Conference Room & Audience Poll ---

enum class PressConferenceTopic(val title: String) {
    POST_MATCH("Post-Match Press Room"),
    TROPHY_WIN("Champions Media Room"),
    DIRECT_SIGNING("Pre-Auction Signing Presser"),
    AUCTION_RESULTS("Mega Auction War-Room Presser"),
    GENERAL("Franchise Press & Crowd Room")
}

enum class PressRoomTabMode {
    LIVE_QA,
    PRESS_RELEASE
}

data class PressPromiseRecord(
    val id: String,
    val season: Int,
    val format: Format,
    val topic: String,
    val journalistName: String,
    val promiseText: String,
    val createdAt: String = "Just now"
)

data class PressBriefingArchiveItem(
    val id: String,
    val season: Int,
    val format: Format,
    val mode: String, // LIVE_QA, PRESS_RELEASE
    val topic: String,
    val headline: String,
    val summary: String,
    val buzzDelta: Int = 0,
    val qaCount: Int = 0,
    val promisesMade: List<String> = emptyList(),
    val timestamp: String = ""
)

data class PressPlayerPollOption(
    val playerId: String,
    val playerName: String,
    val role: String,
    val votes: Int,
    val pct: Int,
    val fanReason: String,
    val sentiment: String = "High"
)

data class PressPlayerPollRecord(
    val id: String,
    val pollQuestion: String,
    val totalVotes: Int,
    val interestSummary: String,
    val options: List<PressPlayerPollOption> = emptyList(),
    val topFanTake: String = "",
    val rivalTrollTake: String = ""
)

data class PressMemoryState(
    val currentBuzzPct: Int = 55,
    val askedQuestions: List<String> = emptyList(),
    val promises: List<PressPromiseRecord> = emptyList(),
    val expectationNotes: List<String> = emptyList(),
    val briefings: List<PressBriefingArchiveItem> = emptyList(),
    val playerPolls: List<PressPlayerPollRecord> = emptyList()
)

data class LivePressQuickOption(
    val label: String,
    val text: String
)

data class LivePressQItem(
    val id: String,
    val speakerName: String,
    val speakerOutlet: String,
    val speakerRole: String,
    val memoryCallback: String,
    val question: String,
    val quickOptions: List<LivePressQuickOption> = emptyList()
)

data class LivePressQASession(
    val topic: PressConferenceTopic,
    val questions: List<LivePressQItem> = emptyList()
)

data class LivePressRoomReaction(
    val speakerName: String,
    val mood: String, // impressed, excited, skeptical, heated
    val note: String
)

data class LivePressHeadline(
    val headline: String,
    val tone: String // positive, neutral, critical
)

data class LivePressPromise(
    val journalistName: String,
    val promiseText: String
)

data class LivePressRivalStance(
    val teamName: String,
    val take: String
)

data class LivePressEvaluation(
    val isOnline: Boolean = false,
    val buzzBoost: Int = 0,
    val fanImpact: Int = 0,
    val mediaHeadlines: List<LivePressHeadline> = emptyList(),
    val roomReactions: List<LivePressRoomReaction> = emptyList(),
    val extractedPromises: List<LivePressPromise> = emptyList(),
    val rivalStances: List<LivePressRivalStance> = emptyList(),
    val socialReactions: List<SikePost> = emptyList()
)

data class PressReleaseVocalResponse(
    val personaName: String,
    val personaHandle: String,
    val category: String, // Loyal Fan, Rival Fan, Meme Page, Tactical Analyst
    val directAnswer: String,
    val wish: String
)

data class PressReleaseJournalistTake(
    val journalistName: String,
    val expectationLogged: String
)

data class PressReleaseDispatchResult(
    val buzzBoost: Int,
    val fanImpact: Int,
    val desiresSynthesis: String,
    val mediaHeadlines: List<LivePressHeadline> = emptyList(),
    val vocalResponses: List<PressReleaseVocalResponse> = emptyList(),
    val journalistTakes: List<PressReleaseJournalistTake> = emptyList()
)
