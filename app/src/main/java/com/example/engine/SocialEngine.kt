package com.example.engine

import com.example.data.CareerSaveData
import com.example.model.FanMemoryEntry
import com.example.model.FanPollCandidate
import com.example.model.Format
import com.example.model.LivePressEvaluation
import com.example.model.LivePressHeadline
import com.example.model.LivePressPromise
import com.example.model.LivePressQASession
import com.example.model.LivePressQItem
import com.example.model.LivePressQuickOption
import com.example.model.LivePressRivalStance
import com.example.model.LivePressRoomReaction
import com.example.model.MatchResult
import com.example.model.PressConferenceTopic
import com.example.model.PressMemoryState
import com.example.model.PressOption
import com.example.model.PressPlayerPollOption
import com.example.model.PressPlayerPollRecord
import com.example.model.PressQuestion
import com.example.model.PressReleaseDispatchResult
import com.example.model.PressReleaseJournalistTake
import com.example.model.PressReleaseVocalResponse
import com.example.model.SikePoll
import com.example.model.SikePollOption
import com.example.model.SikePost
import com.example.model.SikeReply
import com.example.model.SikeShareState
import com.example.model.SocialHallOfFameStats
import com.example.model.SocialMetrics
import com.example.model.Team
import com.example.model.TrendingHashtag
import com.example.model.ViralMoment
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.random.Random

/**
 * Full offline Social & Press Engine migrated from utils/social/socialEngine.ts
 * with deterministic multi-persona reactions, fan memory tracking, viral moments,
 * press conference Q&A sessions, press releases, and audience player-wish polls.
 */
object SocialEngine {

    const val MAX_FAN_MEMORY = 60

    private val FAN_PERSONA_PREFIXES = listOf(
        "Ultras", "DieHard", "Tactics", "CricFan", "Stand", "Barmy", "ChaiAndCricket", "StatsDesk"
    )

    fun formatFollowerCount(num: Int): String = when {
        num >= 1_000_000 -> String.format("%.1fM", num / 1_000_000.0)
        num >= 1_000 -> String.format("%.1fK", num / 1_000.0)
        else -> num.toString()
    }

    fun generatePlayerHandle(playerName: String): String {
        val clean = playerName.lowercase().replace(Regex("[^a-z0-9]"), "")
        return "@$clean"
    }

    fun generateTeamHandle(teamName: String): String {
        val clean = teamName.lowercase().replace(Regex("[^a-z0-9]"), "")
        return "@${clean}_fc"
    }

    fun calculateSocialEngagement(
        followers: Int,
        multiplier: Double = 1.0,
        random: Random = Random.Default
    ): Triple<Int, Int, Int> {
        val base = max(50, followers)
        val engagementRate = 0.04 + random.nextDouble() * 0.06
        val likes = max(15, (base * engagementRate * multiplier).toInt())
        val reposts = max(3, (likes * (0.15 + random.nextDouble() * 0.1)).toInt())
        val replies = max(2, (likes * (0.04 + random.nextDouble() * 0.04)).toInt())
        return Triple(likes, reposts, replies)
    }

    fun recordFanMemoryEvent(
        existing: List<FanMemoryEntry>?,
        season: Int,
        format: Format,
        teamIds: List<String>,
        kind: String,
        summary: String,
        sentiment: String = "neutral",
        playerIds: List<String> = emptyList(),
        timestamp: String = "Just now"
    ): List<FanMemoryEntry> {
        val entry = FanMemoryEntry(
            id = "mem-${System.currentTimeMillis()}-${Random.nextInt(1000, 9999)}",
            season = season,
            format = format,
            teamIds = teamIds,
            playerIds = playerIds,
            kind = kind,
            summary = summary,
            sentiment = sentiment,
            timestamp = timestamp
        )
        return (listOf(entry) + existing.orEmpty()).take(MAX_FAN_MEMORY)
    }

    data class FanPersona(val name: String, val handle: String, val tag: String)

    fun buildTeamFanPersona(team: Team, idx: Int): FanPersona {
        val shortTag = team.name.replace(Regex("\\s+"), "")
        val prefix = FAN_PERSONA_PREFIXES[idx % FAN_PERSONA_PREFIXES.size]
        return FanPersona(
            name = "${team.name} $prefix",
            handle = "@${shortTag.lowercase()}_${prefix.lowercase()}",
            tag = "#$shortTag"
        )
    }

    fun ensurePressMemory(save: CareerSaveData): PressMemoryState {
        return save.pressMemory ?: PressMemoryState(
            currentBuzzPct = save.popularity.coerceIn(20, 100)
        )
    }

    fun generateCommunityPulsePosts(
        save: CareerSaveData,
        state: SikeShareState,
        random: Random = Random.Default
    ): List<SikePost> {
        val memory = state.fanMemory
        val teams = save.teams
        val nowTag = "Just now"
        val stamp = System.currentTimeMillis()

        return teams.mapIndexed { idx, team ->
            val persona = buildTeamFanPersona(team, idx)
            val recentForTeam = memory.firstOrNull { team.id in it.teamIds }
            val rival = if (teams.size > 1) {
                teams[(idx + 1 + (save.currentSeason % (teams.size - 1))) % teams.size]
            } else null
            val star = team.squad.maxByOrNull { maxOf(it.battingSkill, it.secondarySkill) }

            var badge: String? = null
            val content = if (recentForTeam != null) {
                when (recentForTeam.kind) {
                    "PROMISE_BROKEN" -> {
                        badge = "FAN MEMORY"
                        "Fans haven't forgotten! ${recentForTeam.summary} Management needs to restore trust in the dressing room. ${persona.tag} #FanMemory"
                    }
                    "RELEASE", "DEPARTURE" -> {
                        badge = "FAN MEMORY"
                        "Still buzzing over the latest squad shake-up: ${recentForTeam.summary} Big shoes to fill this season. ${persona.tag} #TransferWatch"
                    }
                    "WIN" -> "Still riding the high from that result — ${recentForTeam.summary} ${if (rival != null) "Watch out ${rival.name}, we're coming!" else ""} ${persona.tag}"
                    "LOSS" -> "Tough memory after recent action: ${recentForTeam.summary} Time to back ${star?.name ?: "the boys"} and bounce back next game! ${persona.tag}"
                    "PRESS" -> {
                        badge = "PRESS REACTION"
                        "Remember the gaffer's presser: ${recentForTeam.summary} Words matter — let's back it up on the pitch! ${persona.tag} #PressRoom"
                    }
                    else -> "${recentForTeam.summary} The ${team.name} fanbase is wide awake all season! ${persona.tag} #CricketManager26"
                }
            } else if (star != null) {
                val captainId = team.captains[save.currentFormat]
                val leader = captainId?.let { cid -> team.squad.firstOrNull { it.id == cid } }
                val leadLine = if (leader != null) "${leader.name} leading the ${save.currentFormat.shortLabel} charge" else "All eyes on ${star.name}"
                val rivalLine = if (rival != null) "can't wait to knock over ${rival.name}" else "ready for the title push"
                "${team.name} fans checking in! $leadLine — $rivalLine! ${persona.tag} #SikeShare"
            } else {
                "${team.name} supporters ready for a huge ${save.currentFormat.shortLabel} campaign! ${persona.tag} #SikeShare"
            }

            val teamFollowers = state.teamSocials[team.id]?.followers ?: 1500
            val (likes, reposts, replies) = calculateSocialEngagement(teamFollowers, 0.45, random)

            SikePost(
                id = "post-comm-$stamp-${team.id}-$idx",
                authorName = persona.name,
                authorHandle = persona.handle,
                authorRole = "fan",
                personaTag = "${team.name} Fan",
                teamTag = team.name,
                isVerified = false,
                content = content,
                timestamp = nowTag,
                likes = likes,
                reposts = reposts,
                replies = replies,
                hashtags = listOf(persona.tag, "#SikeShare", "#${save.currentFormat.shortLabel}"),
                viralBadge = badge
            )
        }
    }

    fun initSikeShareData(save: CareerSaveData): SikeShareState {
        val playerSocials = save.allPlayers.associate { p ->
            p.id to SocialMetrics(
                followers = 0,
                bio = "${p.role.label} | ${p.nationality} Cricket International | Official Sike Share Profile",
                handle = generatePlayerHandle(p.name),
                isVerified = false
            )
        }

        val teamSocials = save.teams.associate { t ->
            t.id to SocialMetrics(
                followers = 0,
                bio = "Official Sike Share page of ${t.name}. Multi-format champions. #BleedColor",
                handle = generateTeamHandle(t.name),
                isVerified = false
            )
        }

        val trendingHashtags = listOf(
            TrendingHashtag("#CricketManager26", "0 posts", "Trending in Sports"),
            TrendingHashtag("#SikeShare", "0 posts", "Official Game Feed"),
            TrendingHashtag("#SuperOver", "0 posts", "Match Thrillers"),
            TrendingHashtag("#TransferRumours", "0 posts", "League News"),
            TrendingHashtag("#CenturyKing", "0 posts", "Performances"),
            TrendingHashtag("#WorldLeagueT20", "0 posts", "International")
        )

        val initialPosts = listOf(
            SikePost(
                id = "post-init-1",
                authorName = "CricNet Official",
                authorHandle = "@cricnet_official",
                authorRole = "news",
                isVerified = true,
                content = "WELCOME TO SIKE SHARE! The living social network of Cricket Manager 26. Every player starts from 0 followers — watch them build their empire through performances, viral moments, and press reactions! #SikeShare #CricketManager26",
                timestamp = "Just now",
                hashtags = listOf("#SikeShare", "#CricketManager26"),
                viralBadge = "OFFICIAL ANNOUNCEMENT"
            ),
            SikePost(
                id = "post-init-2",
                authorName = "Cricket Insider",
                authorHandle = "@cricketinsider_vip",
                authorRole = "expert",
                isVerified = true,
                content = "The new season is underway! All players start at 0 followers. Who will dominate Sike Share trends first this tournament? Vote below!",
                timestamp = "10m ago",
                poll = SikePoll(
                    id = "poll-init-1",
                    question = "Who will dominate Sike Share trends this season?",
                    options = listOf(
                        SikePollOption(0, "Top Order Batter", 0),
                        SikePollOption(1, "Fast Bowling Ace", 0),
                        SikePollOption(2, "All-Rounder Specialist", 0)
                    ),
                    totalVotes = 0
                )
            )
        )

        val baseState = SikeShareState(
            posts = initialPosts,
            playerSocials = playerSocials,
            teamSocials = teamSocials,
            followedHandles = listOf("@cricnet_official", "@cricketinsider_vip"),
            trendingHashtags = trendingHashtags,
            viralMoments = emptyList(),
            fanMemory = emptyList(),
            hallOfFameStats = SocialHallOfFameStats(
                totalFollowers = 0,
                leagueTitles = save.awardsHistory.size,
                worldCups = 0,
                aiReactionsCount = 0,
                mostTrendingPlayer = save.allPlayers.firstOrNull()?.name ?: "Cricket Legend"
            )
        )
        val clubSeedPosts = generateCommunityPulsePosts(save, baseState)
        return baseState.copy(posts = initialPosts + clubSeedPosts)
    }

    fun processMatchSikeShareUpdate(
        matchResult: MatchResult,
        save: CareerSaveData,
        random: Random = Random.Default
    ): SikeShareState {
        val existing = save.sikeShareData?.takeIf { it.posts.isNotEmpty() } ?: initSikeShareData(save)
        val updatedPlayerSocials = existing.playerSocials.toMutableMap()
        val updatedTeamSocials = existing.teamSocials.toMutableMap()
        val newPosts = mutableListOf<SikePost>()
        val newViralMoments = mutableListOf<ViralMoment>()
        val stamp = System.currentTimeMillis()

        val motm = matchResult.manOfTheMatch
        val motmPlayer = motm?.let { m -> save.allPlayers.firstOrNull { it.id == m.playerId } }
        val winnerTeam = save.teams.firstOrNull { it.id == matchResult.winnerId }
        val loserId = if (matchResult.winnerId == matchResult.teamAId) matchResult.teamBId else matchResult.teamAId
        val loserTeam = if (matchResult.winnerId != null) save.teams.firstOrNull { it.id == loserId } else null
        val matchSummary = matchResult.summary.ifBlank { matchResult.resultText }

        // 1. Update Team Followers & Fan Happiness
        if (winnerTeam != null) {
            val cur = updatedTeamSocials[winnerTeam.id] ?: SocialMetrics(handle = generateTeamHandle(winnerTeam.name))
            val gain = random.nextInt(5000, 20000)
            updatedTeamSocials[winnerTeam.id] = cur.copy(
                followers = cur.followers + gain,
                fanHappiness = (cur.fanHappiness + 4).coerceAtMost(100)
            )
        }
        if (loserTeam != null) {
            val cur = updatedTeamSocials[loserTeam.id] ?: SocialMetrics(handle = generateTeamHandle(loserTeam.name))
            val loss = random.nextInt(1000, 5000)
            updatedTeamSocials[loserTeam.id] = cur.copy(
                followers = (cur.followers - loss).coerceAtLeast(0),
                fanHappiness = (cur.fanHappiness - 3).coerceAtLeast(0)
            )
        }

        // 2. Player of the Match boost & post
        if (motmPlayer != null && motm != null) {
            val cur = updatedPlayerSocials[motmPlayer.id] ?: SocialMetrics(handle = generatePlayerHandle(motmPlayer.name))
            val gain = random.nextInt(12000, 37000)
            val next = cur.copy(
                followers = cur.followers + gain,
                trendingScore = (cur.trendingScore + 25).coerceAtMost(100),
                formRating = (cur.formRating + 0.5).coerceAtMost(10.0),
                isVerified = cur.isVerified || (cur.followers + gain) >= 25000
            )
            updatedPlayerSocials[motmPlayer.id] = next
            val (likes, reposts, replies) = calculateSocialEngagement(next.followers, 1.5, random)
            val playerTag = "#${motmPlayer.name.replace(Regex("\\s+"), "")}"
            newPosts.add(
                SikePost(
                    id = "post-motm-$stamp-${motmPlayer.id}",
                    authorName = motmPlayer.name,
                    authorHandle = generatePlayerHandle(motmPlayer.name),
                    authorRole = "player",
                    isVerified = true,
                    content = "Honored to be named Player of the Match in Match ${matchResult.matchNumber}! ${motm.summary.ifBlank { "Huge team win!" }} Thank you to all the fans on Sike Share! $playerTag #${matchResult.format.shortLabel}",
                    timestamp = "Just now",
                    likes = likes,
                    reposts = reposts,
                    replies = replies,
                    hashtags = listOf(playerTag, "#PlayerOfTheMatch", "#Winner"),
                    viralBadge = "PLAYER OF THE MATCH"
                )
            )
        }

        // 3. Standout Batting & Bowling Posts
        matchResult.innings.forEach { inning ->
            val isWinningInning = inning.teamId == matchResult.winnerId
            inning.batting.forEach { b ->
                val p = save.allPlayers.firstOrNull { it.id == b.playerId } ?: return@forEach
                val cur = updatedPlayerSocials[p.id] ?: SocialMetrics(
                    handle = generatePlayerHandle(p.name),
                    fanHappiness = 50
                )
                val pTag = "#${p.name.replace(Regex("\\s+"), "")}"
                if (b.runs >= 100) {
                    val gain = 50000
                    val next = cur.copy(
                        followers = cur.followers + gain,
                        trendingScore = (cur.trendingScore + 30).coerceAtMost(100),
                        isVerified = true
                    )
                    updatedPlayerSocials[p.id] = next
                    val (likes, reposts, replies) = calculateSocialEngagement(next.followers, 1.8, random)
                    newViralMoments.add(
                        ViralMoment(
                            id = "vm-$stamp-${p.id}",
                            title = "MAGNIFICENT CENTURY!",
                            type = if (b.runs >= 200) "DOUBLE_CENTURY" else "CENTURY",
                            playerId = p.id,
                            playerName = p.name,
                            followersChange = gain,
                            matchDescription = "${p.name} smashed ${b.runs} off ${b.balls} balls!"
                        )
                    )
                    newPosts.add(
                        SikePost(
                            id = "post-100-$stamp-${p.id}",
                            authorName = p.name,
                            authorHandle = generatePlayerHandle(p.name),
                            authorRole = "player",
                            isVerified = true,
                            content = "Special day in the middle! ${b.runs} runs (${b.balls}b, ${b.fours}x4, ${b.sixes}x6). Huge thanks to the team and everyone cheering on Sike Share! $pTag #Ton",
                            likes = likes,
                            reposts = reposts,
                            replies = replies,
                            hashtags = listOf("#CenturyMasterclass", pTag),
                            viralBadge = "CENTURY KING"
                        )
                    )
                } else if (b.runs >= 30) {
                    val gain = random.nextInt(3000, 11000)
                    val next = cur.copy(followers = cur.followers + gain)
                    updatedPlayerSocials[p.id] = next
                    val (likes, reposts, replies) = calculateSocialEngagement(next.followers, 1.0, random)
                    val tone = if (isWinningInning) {
                        "Pleased with ${b.runs} off ${b.balls} balls today! Great team display to seal the win. On to the next!"
                    } else {
                        "Contributed ${b.runs} (${b.balls}b) today. Tough result, we learn and bounce back stronger!"
                    }
                    newPosts.add(
                        SikePost(
                            id = "post-bat-$stamp-${p.id}",
                            authorName = p.name,
                            authorHandle = generatePlayerHandle(p.name),
                            authorRole = "player",
                            content = tone,
                            likes = likes,
                            reposts = reposts,
                            replies = replies,
                            hashtags = listOf(pTag, "#CricketManager26")
                        )
                    )
                }
            }

            inning.bowling.forEach { bw ->
                val p = save.allPlayers.firstOrNull { it.id == bw.playerId } ?: return@forEach
                val cur = updatedPlayerSocials[p.id] ?: SocialMetrics(
                    handle = generatePlayerHandle(p.name),
                    fanHappiness = 50
                )
                val pTag = "#${p.name.replace(Regex("\\s+"), "")}"
                if (bw.wickets >= 5) {
                    val gain = 45000
                    val next = cur.copy(
                        followers = cur.followers + gain,
                        trendingScore = (cur.trendingScore + 30).coerceAtMost(100),
                        isVerified = true
                    )
                    updatedPlayerSocials[p.id] = next
                    val (likes, reposts, replies) = calculateSocialEngagement(next.followers, 1.6, random)
                    newViralMoments.add(
                        ViralMoment(
                            id = "vm-5w-$stamp-${p.id}",
                            title = "5-WICKET HAUL CLINIC!",
                            type = "FIVE_WICKET_HAUL",
                            playerId = p.id,
                            playerName = p.name,
                            followersChange = gain,
                            matchDescription = "${p.name} bagged ${bw.wickets} wickets for ${bw.runsConceded} runs!"
                        )
                    )
                    newPosts.add(
                        SikePost(
                            id = "post-5w-$stamp-${p.id}",
                            authorName = p.name,
                            authorHandle = generatePlayerHandle(p.name),
                            authorRole = "player",
                            isVerified = true,
                            content = "Everything clicked today — ${bw.wickets}/${bw.runsConceded}! Loved the rhythm out there. Grateful for the support! $pTag #5Wickets",
                            likes = likes,
                            reposts = reposts,
                            replies = replies,
                            hashtags = listOf("#5Wickets", pTag),
                            viralBadge = "FIVE-WICKET HAUL"
                        )
                    )
                } else if (bw.wickets >= 2) {
                    val gain = random.nextInt(2500, 9500)
                    val next = cur.copy(followers = cur.followers + gain)
                    updatedPlayerSocials[p.id] = next
                    val (likes, reposts, replies) = calculateSocialEngagement(next.followers, 1.0, random)
                    newPosts.add(
                        SikePost(
                            id = "post-bowl-$stamp-${p.id}",
                            authorName = p.name,
                            authorHandle = generatePlayerHandle(p.name),
                            authorRole = "player",
                            content = "Stuck to my lines and picked up ${bw.wickets}/${bw.runsConceded} today. Always glad to chip in with the ball!",
                            likes = likes,
                            reposts = reposts,
                            replies = replies,
                            hashtags = listOf(pTag)
                        )
                    )
                }
            }
        }

        // 4. Interactive Press Question if User Team played
        val isUserMatch = winnerTeam?.id == save.userTeamId || loserTeam?.id == save.userTeamId
        if (isUserMatch) {
            val isUserWinner = winnerTeam?.id == save.userTeamId
            val journalistName = if (isUserWinner) "Alex Vance (Sky Cricket)" else "Ravi Sharma (Cricket Today)"
            val journalistHandle = if (isUserWinner) "@alexvance_sky" else "@ravisharma_cricket"
            val userTeamName = save.teams.firstOrNull { it.id == save.userTeamId }?.name ?: "your team"
            val questionText = if (isUserWinner) {
                "Fantastic victory today! How do you rate your squad's tactical execution and morale after this result?"
            } else {
                "Disappointing defeat today. Critics are questioning your team selection and middle-order strategy. What went wrong?"
            }
            val pressQ = PressQuestion(
                id = "press-$stamp",
                journalistName = journalistName,
                journalistHandle = journalistHandle,
                journalistOutlet = if (isUserWinner) "Sky Cricket" else "Cricket Today",
                question = questionText,
                options = listOf(
                    PressOption(
                        type = "calm",
                        text = if (isUserWinner) "\"We stayed disciplined and followed our game plan precisely.\"" else "\"It is part of the sport. We will analyze mistakes and come back stronger.\"",
                        label = "Calm & Analytical",
                        moraleImpact = 3,
                        fanImpact = 2,
                        boardImpact = 4
                    ),
                    PressOption(
                        type = "respectful",
                        text = if (isUserWinner) "\"Full credit to the entire squad and backroom staff for their hard work.\"" else "\"The opposition played better cricket today. Hats off to them.\"",
                        label = "Respectful & Humble",
                        moraleImpact = 5,
                        fanImpact = 5,
                        boardImpact = 3
                    ),
                    PressOption(
                        type = "aggressive",
                        text = if (isUserWinner) "\"We dominated every phase! Nobody in this league can touch us when we play like this.\"" else "\"Fine margins cost us. We will respond loudly in the return fixture.\"",
                        label = "Aggressive & Fiery",
                        moraleImpact = -2,
                        fanImpact = 8,
                        boardImpact = -5
                    ),
                    PressOption(
                        type = "ignore",
                        text = "\"No comment on today's tactics. Next question please.\"",
                        label = "No Comment",
                        moraleImpact = -4,
                        fanImpact = -5,
                        boardImpact = -2
                    )
                )
            )
            newPosts.add(
                0,
                SikePost(
                    id = "post-press-$stamp",
                    authorName = journalistName,
                    authorHandle = journalistHandle,
                    authorRole = "journalist",
                    isVerified = true,
                    content = "POST-MATCH PRESS CONFERENCE for Manager of $userTeamName:\n\n\"$questionText\"",
                    timestamp = "LIVE NOW",
                    likes = 1200,
                    reposts = 350,
                    replies = 88,
                    pressQuestion = pressQ,
                    viralBadge = "PRESS CONFERENCE"
                )
            )
        }

        // 5. Record Fan Memory entries
        var updatedFanMemory = existing.fanMemory
        if (winnerTeam != null) {
            updatedFanMemory = recordFanMemoryEvent(
                existing = updatedFanMemory,
                season = save.currentSeason,
                format = matchResult.format,
                teamIds = listOf(winnerTeam.id),
                playerIds = listOfNotNull(motmPlayer?.id),
                kind = "WIN",
                summary = "${winnerTeam.name} defeated ${loserTeam?.name ?: "rivals"} ($matchSummary)",
                sentiment = "positive"
            )
        }
        if (loserTeam != null) {
            updatedFanMemory = recordFanMemoryEvent(
                existing = updatedFanMemory,
                season = save.currentSeason,
                format = matchResult.format,
                teamIds = listOf(loserTeam.id),
                kind = "LOSS",
                summary = "${loserTeam.name} fell to ${winnerTeam?.name ?: "rivals"} ($matchSummary)",
                sentiment = "negative"
            )
        }

        // 6. Add Rival & Meme Banter + Memory-Aware Club Pulse
        if (winnerTeam != null && loserTeam != null) {
            newPosts.add(
                SikePost(
                    id = "post-meme-$stamp",
                    authorName = "Cricket Memes Central",
                    authorHandle = "@cricmemes_26",
                    authorRole = "meme",
                    personaTag = "Meme Page",
                    content = "${loserTeam.name} fans checking the points table after facing ${winnerTeam.name} today. ${motmPlayer?.let { "${it.name} woke up and chose chaos!" } ?: "Pure cinema!"} #${winnerTeam.name.replace(" ", "")} #SikeShare",
                    likes = random.nextInt(900, 4200),
                    reposts = random.nextInt(250, 1200),
                    replies = random.nextInt(60, 320),
                    hashtags = listOf("#SikeShare", "#${winnerTeam.name.replace(" ", "")}")
                )
            )
        }

        val snapshot = existing.copy(teamSocials = updatedTeamSocials, fanMemory = updatedFanMemory)
        val allClubPulse = generateCommunityPulsePosts(save, snapshot, random)
        val involved = setOfNotNull(winnerTeam?.id, loserTeam?.id)
        val prioritized = allClubPulse.filterIndexed { i, _ -> save.teams.getOrNull(i)?.id in involved } +
            allClubPulse.filterIndexed { i, _ -> save.teams.getOrNull(i)?.id !in involved }.take(2)
        newPosts.addAll(prioritized)

        val totalFollowers = updatedPlayerSocials.values.sumOf { it.followers } +
            updatedTeamSocials.values.sumOf { it.followers }
        val topPlayerId = updatedPlayerSocials.maxByOrNull { it.value.followers }?.key
        val topPlayerName = save.allPlayers.firstOrNull { it.id == topPlayerId }?.name
            ?: existing.hallOfFameStats.mostTrendingPlayer

        val updatedPosts = (newPosts + existing.posts).take(80)
        val updatedTrends = updateTrendingCounts(existing.trendingHashtags, updatedPosts)

        return existing.copy(
            posts = updatedPosts,
            playerSocials = updatedPlayerSocials,
            teamSocials = updatedTeamSocials,
            trendingHashtags = updatedTrends,
            viralMoments = (newViralMoments + existing.viralMoments).take(20),
            fanMemory = updatedFanMemory,
            hallOfFameStats = existing.hallOfFameStats.copy(
                totalFollowers = totalFollowers,
                leagueTitles = save.awardsHistory.size,
                aiReactionsCount = existing.hallOfFameStats.aiReactionsCount + newPosts.size,
                mostTrendingPlayer = topPlayerName
            )
        )
    }

    private fun updateTrendingCounts(
        existing: List<TrendingHashtag>,
        posts: List<SikePost>
    ): List<TrendingHashtag> = existing.map { th ->
        val count = posts.count { p ->
            p.content.contains(th.tag, ignoreCase = true) || p.hashtags.any { it.equals(th.tag, ignoreCase = true) }
        }
        th.copy(postCount = "$count post${if (count == 1) "" else "s"}")
    }

    fun generateReplyChainToPost(
        targetPost: SikePost,
        managerReply: String,
        save: CareerSaveData,
        random: Random = Random.Default
    ): List<SikeReply> {
        val team = save.teams.firstOrNull { it.id == save.userTeamId }
        val teamName = team?.name ?: "the club"
        val lower = managerReply.lowercase()
        val aggressive = lower.contains("win") || lower.contains("dominate") || lower.contains("beat") || lower.contains("fire")
        val calm = lower.contains("plan") || lower.contains("work") || lower.contains("focus") || lower.contains("back")
        val stamp = System.currentTimeMillis()
        val fanReply = when {
            aggressive -> "LOVE the ambition from $teamName! Back it up on match day!"
            calm -> "Calm heads win trophies. Full support for the boss and ${teamName}!"
            else -> "Good to see the manager engaging with the ${targetPost.authorName} thread!"
        }
        val rival = save.teams.firstOrNull { it.id != save.userTeamId }
        return listOf(
            SikeReply(
                id = "rep-fan-$stamp",
                authorName = "$teamName Ultras",
                authorHandle = "@${teamName.lowercase().replace(" ", "")}_ultras",
                authorRole = "fan",
                personaTag = "Loyal Fan",
                content = fanReply,
                likes = random.nextInt(30, 260)
            ),
            SikeReply(
                id = "rep-rival-$stamp",
                authorName = "${rival?.name ?: "League"} Banter Desk",
                authorHandle = "@${(rival?.name ?: "league").lowercase().replace(" ", "")}_banter",
                authorRole = "rival_fan",
                personaTag = "Rival Fan",
                content = "Big talk on Sike Share — let's see if it holds up when you meet ${rival?.name ?: "us"} under the lights!",
                likes = random.nextInt(15, 140)
            )
        )
    }

    // --- Press Conference Room & Audience Poll (Deterministic Studio Desk; Phase 10 adds live AI upgrade) ---

    fun startLivePressQA(
        topic: PressConferenceTopic,
        customFocus: String,
        save: CareerSaveData
    ): LivePressQASession {
        val team = save.teams.firstOrNull { it.id == save.userTeamId }
        val teamName = team?.name ?: "Franchise"
        val star = team?.squad?.maxByOrNull { maxOf(it.battingSkill, it.secondarySkill) }?.name ?: "your star player"
        val recentWin = save.sikeShareData?.fanMemory?.firstOrNull { save.userTeamId in it.teamIds }
        val focusNote = customFocus.trim().takeIf { it.isNotBlank() }

        val q1Text = if (focusNote != null) {
            "Fans are buzzing about '$focusNote' ahead of the next ${save.currentFormat.shortLabel} clash. What is your message to the dressing room?"
        } else {
            when (topic) {
                PressConferenceTopic.TROPHY_WIN -> "Congratulations on lifting the trophy! How do you keep this hunger alive heading into next season?"
                PressConferenceTopic.DIRECT_SIGNING -> "With recruitment heating up, what kind of match-winner is $teamName targeting first?"
                PressConferenceTopic.AUCTION_RESULTS -> "How satisfied are you with the squad balance and purse left after the Mega Auction?"
                else -> "How do you assess $teamName's rhythm in ${save.currentFormat.shortLabel} right now and where can you improve fastest?"
            }
        }

        val questions = listOf(
            LivePressQItem(
                id = "q1",
                speakerName = "Alex Vance",
                speakerOutlet = "Sky Cricket",
                speakerRole = "Lead Correspondent",
                memoryCallback = recentWin?.kind ?: "SEASON ${save.currentSeason}",
                question = q1Text,
                quickOptions = listOf(
                    LivePressQuickOption("Calm & Focused", "\"We stay disciplined, execute our plans, and trust the squad.\""),
                    LivePressQuickOption("Bold Promise", "\"Expect fearless cricket — we are here to dominate this campaign.\""),
                    LivePressQuickOption("Back Players", "\"Every player in our XI has my full backing to play their natural game.\"")
                )
            ),
            LivePressQItem(
                id = "q2",
                speakerName = "Sana Tariq",
                speakerOutlet = "Signify Sports Desk",
                speakerRole = "Tactical Analyst",
                memoryCallback = "$teamName SQUAD",
                question = "All eyes are on $star right now. Will you build your tactics around them or rotate duties across the XI?",
                quickOptions = listOf(
                    LivePressQuickOption("Team First", "\"$star is huge for us, but trophies are won by all eleven players.\""),
                    LivePressQuickOption("Star Spotlight", "\"$star is our game-changer and will have full license to attack.\""),
                    LivePressQuickOption("Tactical Flexibility", "\"We will adapt matchups to pitch conditions and opposition strengths.\"")
                )
            ),
            LivePressQItem(
                id = "q3",
                speakerName = "Vikram Mehra",
                speakerOutlet = "CricNet Live",
                speakerRole = "Fan Pulse Host",
                memoryCallback = "CROWD VOICE",
                question = "Supporters on Sike Share are asking for bolder selections next match. Will you give emerging talent a real shot?",
                quickOptions = listOf(
                    LivePressQuickOption("Youth Promise", "\"If young players impress in the nets, they will get their chance.\""),
                    LivePressQuickOption("Experience First", "\"Knockout intensity demands composure, so selection stays strictly on merit.\""),
                    LivePressQuickOption("Keep It Open", "\"Every spot is up for grabs — we reward form and commitment.\"")
                )
            )
        )
        return LivePressQASession(topic = topic, questions = questions)
    }

    fun evaluateLivePressQA(
        topic: PressConferenceTopic,
        qaPairs: List<Pair<LivePressQItem, String>>,
        save: CareerSaveData
    ): LivePressEvaluation {
        val team = save.teams.firstOrNull { it.id == save.userTeamId }
        val teamName = team?.name ?: "Franchise"
        val rival = save.teams.firstOrNull { it.id != save.userTeamId }
        val joined = qaPairs.joinToString(" ") { it.second }.lowercase()
        val isNoComment = joined.contains("no comment")
        val isBold = joined.contains("dominate") || joined.contains("fearless") || joined.contains("chance")
        val isHumble = joined.contains("team") || joined.contains("disciplined") || joined.contains("backing")

        val buzzBoost = when {
            isNoComment -> -3
            isBold -> 8
            isHumble -> 5
            else -> 4
        }
        val fanImpact = when {
            isNoComment -> -4
            isBold -> 6
            isHumble -> 5
            else -> 3
        }

        val headlines = listOf(
            LivePressHeadline(
                headline = when {
                    isNoComment -> "$teamName Boss Keeps Cards Close in Tense Briefing"
                    isBold -> "$teamName Promises Fearless ${save.currentFormat.shortLabel} Push!"
                    else -> "$teamName Strikes Balanced, Disciplined Tone Ahead of Next Clash"
                },
                tone = if (isNoComment) "critical" else "positive"
            ),
            LivePressHeadline(
                headline = "Sike Share Reacts as ${topic.title} Sparks Title Talk",
                tone = "neutral"
            )
        )

        val reactions = qaPairs.mapIndexed { idx, (q, ans) ->
            val mood = when {
                ans.lowercase().contains("no comment") -> "skeptical"
                ans.lowercase().contains("dominate") || ans.lowercase().contains("fearless") -> "excited"
                idx == 1 -> "impressed"
                else -> "impressed"
            }
            LivePressRoomReaction(
                speakerName = q.speakerName,
                mood = mood,
                note = "Noted: \"${ans.take(72)}${if (ans.length > 72) "..." else ""}\""
            )
        }

        val promises = qaPairs
            .filter { it.second.isNotBlank() && !it.second.lowercase().contains("no comment") }
            .take(2)
            .map { (q, ans) ->
                LivePressPromise(
                    journalistName = q.speakerName,
                    promiseText = ans.take(90)
                )
            }

        val rivalStances = listOfNotNull(
            rival?.let {
                LivePressRivalStance(
                    teamName = it.name,
                    take = if (isBold) "We love the confidence — see you on the pitch!" else "Steady presser from $teamName, but points matter most."
                )
            }
        )

        val stamp = System.currentTimeMillis()
        val socialReactions = listOf(
            SikePost(
                id = "post-qa-fan-$stamp",
                authorName = "$teamName Ultras",
                authorHandle = "@${teamName.lowercase().replace(" ", "")}_ultras",
                authorRole = "fan",
                personaTag = "Fan Pulse",
                content = if (isNoComment) "Wish the gaffer gave us a bit more detail today, still backing the squad!" else "Great words in the press room! Time to turn talk into wins! #${teamName.replace(" ", "")}",
                likes = 420,
                reposts = 95,
                replies = 24
            ),
            SikePost(
                id = "post-qa-journ-$stamp",
                authorName = "Sky Cricket Desk",
                authorHandle = "@skycricket_desk",
                authorRole = "journalist",
                isVerified = true,
                personaTag = "Media Take",
                content = headlines.first().headline,
                likes = 890,
                reposts = 210,
                replies = 47
            )
        )

        return LivePressEvaluation(
            isOnline = false,
            buzzBoost = buzzBoost,
            fanImpact = fanImpact,
            mediaHeadlines = headlines,
            roomReactions = reactions,
            extractedPromises = promises,
            rivalStances = rivalStances,
            socialReactions = socialReactions
        )
    }

    fun publishOfficialPressRelease(
        announcement: String,
        fanQuestion: String,
        save: CareerSaveData
    ): PressReleaseDispatchResult {
        val team = save.teams.firstOrNull { it.id == save.userTeamId }
        val teamName = team?.name ?: "Franchise"
        val rival = save.teams.firstOrNull { it.id != save.userTeamId }?.name ?: "Rivals"
        val excited = announcement.length > 40
        return PressReleaseDispatchResult(
            buzzBoost = if (excited) 7 else 4,
            fanImpact = if (excited) 5 else 3,
            desiresSynthesis = "Supporters welcomed the official $teamName update and strongly rallied behind answering \"$fanQuestion\" through bold on-field intent.",
            mediaHeadlines = listOf(
                LivePressHeadline("$teamName Drops Official Club Statement on Sike Share", "positive"),
                LivePressHeadline("Crowd Buzz Rises Ahead of Next ${save.currentFormat.shortLabel} Fixture", "neutral")
            ),
            vocalResponses = listOf(
                PressReleaseVocalResponse(
                    personaName = "$teamName DieHard",
                    personaHandle = "@${teamName.lowercase().replace(" ", "")}_diehard",
                    category = "Loyal Fan",
                    directAnswer = "Finally clear communication from the club! Love seeing the roadmap.",
                    wish = "Give our in-form batters maximum powerplay freedom."
                ),
                PressReleaseVocalResponse(
                    personaName = "$rival Watch",
                    personaHandle = "@${rival.lowercase().replace(" ", "")}_watch",
                    category = "Rival Fan",
                    directAnswer = "Nice PR statement, now let's see it happen under lights!",
                    wish = "No excuses when the derby rolls around."
                ),
                PressReleaseVocalResponse(
                    personaName = "Cricket Memes 26",
                    personaHandle = "@cricmemes_26",
                    category = "Meme Page",
                    directAnswer = "Admin really pressed 'Send to All' and broke the timeline!",
                    wish = "More dramatic press releases all season please."
                )
            ),
            journalistTakes = listOf(
                PressReleaseJournalistTake(
                    journalistName = "Alex Vance",
                    expectationLogged = "Club promised transparent selection and high-tempo ${save.currentFormat.shortLabel} cricket."
                )
            )
        )
    }

    fun runAudiencePlayerPoll(
        question: String,
        candidates: List<FanPollCandidate>,
        save: CareerSaveData,
        random: Random = Random.Default
    ): PressPlayerPollRecord {
        val rawWeights = candidates.mapIndexed { idx, c ->
            max(100, c.votes + random.nextInt(200, 900) + (candidates.size - idx) * 200)
        }
        val total = rawWeights.sum().coerceAtLeast(1)
        val options = candidates.mapIndexed { idx, c ->
            val pct = ((rawWeights[idx].toDouble() / total) * 100.0).roundToInt()
            PressPlayerPollOption(
                playerId = c.playerId,
                playerName = c.playerName,
                role = c.roleLabel,
                votes = rawWeights[idx],
                pct = pct,
                fanReason = "Backed for ${c.statTag} in ${save.currentFormat.shortLabel}",
                sentiment = if (idx == 0) "High" else if (idx == 1) "Moderate" else "Niche"
            )
        }.sortedByDescending { it.votes }

        val winner = options.firstOrNull()
        val rival = save.teams.firstOrNull { it.id != save.userTeamId }?.name ?: "Rivals"
        return PressPlayerPollRecord(
            id = "poll-${System.currentTimeMillis()}",
            pollQuestion = question,
            totalVotes = total,
            interestSummary = winner?.let {
                "Crowd landslide: ${it.playerName} leads with ${it.pct}% of fan votes!"
            } ?: "Close race among supporters.",
            options = options,
            topFanTake = winner?.let { "Every fan thread is shouting for ${it.playerName} to headline next match!" } ?: "Fans want a bold XI.",
            rivalTrollTake = "$rival fans joke you should bench ${winner?.playerName ?: "your top star"} against them."
        )
    }
}
