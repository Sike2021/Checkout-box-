package com.example.engine

import com.example.model.Format
import com.example.model.MatchResult
import com.example.model.NewsArticle
import com.example.model.Player

/**
 * Deduplicated dynamic news generator tracking match centuries, 5-fors, win streaks,
 * career milestones, and season leaders.
 * Migrated from utils/career/dynamicNewsEngine.ts.
 */
object DynamicNewsEngine {

    fun evaluateDynamicNews(
        match: MatchResult,
        allPlayers: List<Player>,
        recentMatches: List<MatchResult>,
        existingMilestones: List<String>
    ): Pair<List<NewsArticle>, List<String>> {
        val seen = existingMilestones.toMutableSet()
        val generated = mutableListOf<NewsArticle>()
        val dateStr = match.date.ifBlank { "Match Day" }

        fun addNews(key: String, headline: String, excerpt: String, content: String, type: String) {
            if (!seen.add(key)) return
            generated.add(
                NewsArticle(
                    id = "news_${key}_${match.timestampMillis}",
                    headline = headline,
                    date = dateStr,
                    excerpt = excerpt,
                    content = content,
                    type = type
                )
            )
        }

        // 1. Match centuries & 5-wicket hauls
        for (inn in match.innings) {
            for (bp in inn.batting) {
                if (bp.runs >= 100) {
                    addNews(
                        "century_${match.season}_${match.format.name}_${match.matchNumber}_${bp.playerId}",
                        "CENTURY! ${bp.playerName} lights up ${match.groundName.ifBlank { "the stadium" }}",
                        "${bp.playerName} smashed ${bp.runs} off ${bp.balls} balls for ${inn.teamName}.",
                        "${bp.playerName} produced a breathtaking knock of ${bp.runs} (${bp.balls}b, ${bp.fours}x4, ${bp.sixes}x6) in ${match.format.shortLabel} action against ${if (inn.teamId == match.teamAId) match.teamBName else match.teamAName}.",
                        "milestone"
                    )
                } else if (bp.runs >= 75) {
                    addNews(
                        "big_fifty_${match.season}_${match.format.name}_${match.matchNumber}_${bp.playerId}",
                        "Commanding ${bp.runs} from ${bp.playerName}!",
                        "${bp.playerName} took charge with ${bp.runs}(${bp.balls}) for ${inn.teamName}.",
                        "An authoritative innings from ${bp.playerName} swung momentum toward ${inn.teamName} in the ${match.format.displayName}.",
                        "match"
                    )
                }
            }
            val bowlTeam = if (inn.teamId == match.teamAId) match.teamBName else match.teamAName
            for (bw in inn.bowling) {
                if (bw.wickets >= 5) {
                    addNews(
                        "five_for_${match.season}_${match.format.name}_${match.matchNumber}_${bw.playerId}",
                        "FIVE-FOR! ${bw.playerName} dismantles ${inn.teamName}",
                        "Sensational spell of ${bw.wickets}/${bw.runsConceded} powers $bowlTeam.",
                        "${bw.playerName} ripped through the batting order, finishing with extraordinary figures of ${bw.wickets}/${bw.runsConceded} in ${CoreUtils.formatOvers(bw.ballsBowled)} overs.",
                        "milestone"
                    )
                }
            }
        }

        // 2. H2H win streak (>= 3 consecutive wins)
        if (!match.isAbandoned && match.winnerId != null) {
            val h2h = (listOf(match) + recentMatches).filter {
                !it.isAbandoned &&
                    ((it.teamAId == match.teamAId && it.teamBId == match.teamBId) ||
                        (it.teamAId == match.teamBId && it.teamBId == match.teamAId))
            }.take(5)
            val streak = h2h.takeWhile { it.winnerId == match.winnerId }.size
            if (streak >= 3) {
                val loserName = if (match.winnerId == match.teamAId) match.teamBName else match.teamAName
                addNews(
                    "h2h_streak_${match.winnerId}_${match.loserId}_$streak",
                    "${match.winnerName} dominate rivalry: $streak in a row vs $loserName!",
                    "Unstoppable head-to-head run continues in ${match.format.shortLabel}.",
                    "${match.winnerName} have now claimed $streak straight victories over $loserName, establishing firm psychological dominance.",
                    "rivalry"
                )
            }

            // 3. Form run (4+ wins in last 5)
            val winnerLast5 = (listOf(match) + recentMatches)
                .filter { !it.isAbandoned && (it.teamAId == match.winnerId || it.teamBId == match.winnerId) }
                .take(5)
            val winsIn5 = winnerLast5.count { it.winnerId == match.winnerId }
            if (winnerLast5.size == 5 && winsIn5 >= 4) {
                addNews(
                    "form_run_${match.season}_${match.format.name}_${match.winnerId}_${winnerLast5.first().matchNumber}",
                    "${match.winnerName} surging: $winsIn5 wins from last 5!",
                    "Championship contenders hit peak rhythm in ${match.format.displayName}.",
                    "With $winsIn5 victories across their past 5 fixtures, ${match.winnerName} look like the team to beat heading toward the knockouts.",
                    "form"
                )
            }
        }

        // 4. Career milestones (runs, wickets, matches)
        val runThresholds = listOf(5000, 2000, 1000, 500)
        val wktThresholds = listOf(200, 100, 50, 25)
        val matchThresholds = listOf(100, 50, 25)
        for (p in allPlayers) {
            val agg = CoreUtils.aggregateStats(p, Format.entries)
            runThresholds.firstOrNull { agg.runs >= it }?.let { th ->
                addNews(
                    "career_runs_${p.id}_$th",
                    "MILESTONE: ${p.name} crosses $th career runs!",
                    "Historic batting landmark reached in professional competition.",
                    "${p.name} has officially passed $th career runs across formats, cementing their legacy as a premier match-winner.",
                    "milestone"
                )
            }
            wktThresholds.firstOrNull { agg.wickets >= it }?.let { th ->
                addNews(
                    "career_wkts_${p.id}_$th",
                    "MILESTONE: ${p.name} joins the $th-wicket club!",
                    "Bowling brilliance rewarded with a landmark career haul.",
                    "${p.name} has surpassed $th career wickets, proving decisive across conditions.",
                    "milestone"
                )
            }
            matchThresholds.firstOrNull { agg.matches >= it }?.let { th ->
                addNews(
                    "career_matches_${p.id}_$th",
                    "${p.name} marks $th career appearances!",
                    "Veteran endurance celebrated across the league.",
                    "A remarkable milestone as ${p.name} takes the field for appearance #$th in career cricket.",
                    "milestone"
                )
            }
        }

        return generated to seen.toList()
    }
}
