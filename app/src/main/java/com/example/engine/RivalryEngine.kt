package com.example.engine

import com.example.model.DuelMatchupStats
import com.example.model.FanPollCandidate
import com.example.model.Format
import com.example.model.MatchRecordsBundle
import com.example.model.MatchResult
import com.example.model.NewsArticle
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.RivalryInfo
import com.example.model.Team
import kotlin.math.abs

/**
 * Classic franchise rivalries, key batter-vs-bowler duels, hype commentary,
 * rivalry trolls/news, and fan poll builders.
 * Migrated from utils/career/rivalryEngine.ts.
 */
object RivalryEngine {

    private data class DerbyEntry(val title: String, val tagline: String, val intensity: Int)

    private val DERBY_MAP: Map<String, DerbyEntry> = mapOf(
        pairKey("kings", "sixers") to DerbyEntry("The Royal Showdown", "Heavyweight batters collide in the league's fiercest battle.", 5),
        pairKey("hawks", "eagles") to DerbyEntry("Sky Supremacy Derby", "Relentless pace meets fearless strokeplay.", 5),
        pairKey("stars", "gladiators") to DerbyEntry("Arena Classic", "Two fan-favourite giants chase bragging rights.", 4),
        pairKey("knights", "lions") to DerbyEntry("Crown & Mane Clash", "Tradition, grit, and knockout intensity.", 5),
        pairKey("kings", "lions") to DerbyEntry("Lions vs Kings", "Only one monarch rules the table.", 4),
        pairKey("sixers", "stars") to DerbyEntry("Marquee Night", "Expect fireworks and packed grandstands.", 4),
        pairKey("hawks", "knights") to DerbyEntry("Fortress Duel", "Tactical chess under the floodlights.", 3),
        pairKey("eagles", "gladiators") to DerbyEntry("Colosseum Battle", "High-tempo cricket with zero margin for error.", 4),
        pairKey("kings", "hawks") to DerbyEntry("Pace vs Power", "Raw speed tests elite top-order technique.", 3),
        pairKey("sixers", "lions") to DerbyEntry("Borderland Derby", "Electric crowd atmosphere guaranteed.", 4),
        pairKey("stars", "knights") to DerbyEntry("Spotlight Encounter", "Star power meets disciplined bowling.", 3)
    )

    private fun pairKey(a: String, b: String): String {
        val la = a.lowercase()
        val lb = b.lowercase()
        return if (la <= lb) "${la}__$lb" else "${lb}__$la"
    }

    fun getMatchRivalryInfo(teamAName: String, teamBName: String): RivalryInfo {
        val a = teamAName.lowercase().substringAfterLast(" ").trim()
        val b = teamBName.lowercase().substringAfterLast(" ").trim()
        val entry = DERBY_MAP[pairKey(a, b)]
            ?: DERBY_MAP[pairKey(teamAName.lowercase(), teamBName.lowercase())]
        return if (entry != null) {
            RivalryInfo(true, entry.title, entry.tagline, entry.intensity)
        } else {
            RivalryInfo(false, "League Fixture", "Crucial points on the line.", 2)
        }
    }

    fun getTempoTag(format: Format): String = when (format) {
        Format.T10 -> "60-Ball Blitz"
        Format.T20, Format.WLT20 -> "Powerplay Showdown"
        Format.ODI -> "Middle-Overs Chess"
        Format.SHIELD -> "Session-by-Session Test"
    }

    fun pickKeyDuelPlayers(teamA: Team, teamB: Team): Pair<Player, Player>? {
        val topBatA = teamA.squad.maxByOrNull { it.battingSkill }
        val topBowlB = teamB.squad.filter { it.role != PlayerRole.BATSMAN && it.role != PlayerRole.WICKET_KEEPER }
            .maxByOrNull { it.secondarySkill } ?: teamB.squad.maxByOrNull { it.secondarySkill }
        return if (topBatA != null && topBowlB != null) topBatA to topBowlB else null
    }

    fun computeDuelMatchupStats(
        batter: Player,
        bowler: Player,
        teamBId: String,
        teamAId: String,
        format: Format,
        records: MatchRecordsBundle
    ): DuelMatchupStats {
        val bvb = records.batterVsBowler["${batter.id}__${bowler.id}"]
        val batVsTeam = records.playerVsTeam["${batter.id}__$teamBId"]?.formats?.get(format.name)
        val bowlVsTeam = records.playerVsTeam["${bowler.id}__$teamAId"]?.formats?.get(format.name)
        val runs = bvb?.runs ?: 0
        val balls = bvb?.balls ?: 0
        val outs = bvb?.dismissals ?: 0
        val sr = if (balls > 0) CoreUtils.round2((runs.toDouble() / balls) * 100.0) else 0.0
        val hypeLine = when {
            outs >= 2 -> "${bowler.name} holds the edge with $outs dismissals over ${batter.name}."
            runs >= 35 -> "${batter.name} loves this matchup — $runs runs at SR $sr."
            else -> "Fresh marquee battle between ${batter.name} and ${bowler.name}!"
        }
        return DuelMatchupStats(
            batterId = batter.id,
            batterName = batter.name,
            bowlerId = bowler.id,
            bowlerName = bowler.name,
            h2hRuns = runs,
            h2hBalls = balls,
            h2hDismissals = outs,
            h2hStrikeRate = sr,
            batterVsTeamRuns = batVsTeam?.runs ?: 0,
            bowlerVsTeamWickets = bowlVsTeam?.wickets ?: 0,
            tempoTag = getTempoTag(format),
            hypeLine = hypeLine
        )
    }

    fun generateRivalryNewsAndTrolls(match: MatchResult): List<NewsArticle> {
        val rivalry = getMatchRivalryInfo(match.teamAName, match.teamBName)
        if (!rivalry.isRivalry || match.isAbandoned || match.winnerName == null) return emptyList()
        val loserName = if (match.winnerId == match.teamAId) match.teamBName else match.teamAName
        return listOf(
            NewsArticle(
                id = "rivalry_${match.season}_${match.format.name}_${match.matchNumber}",
                headline = "${rivalry.title}: ${match.winnerName} sink $loserName!",
                date = match.date.ifBlank { "Match Day" },
                excerpt = match.resultText,
                content = "Social media erupted after ${match.winnerName} prevailed in ${rivalry.title}. Fans of $loserName are already circling the return fixture.",
                type = "rivalry"
            )
        )
    }

    fun buildFanPlayerPollCandidates(
        allPlayers: List<Player>,
        teams: List<Team>,
        format: Format
    ): List<FanPollCandidate> {
        val teamById = teams.flatMap { t -> t.squad.map { it.id to t.name } }.toMap()
        val candidates = allPlayers.sortedByDescending { p ->
            val s = p.stats[format]
            (s?.runs ?: 0) + (s?.wickets ?: 0) * 22 + MarketRules.getPlayerOvr(p)
        }.take(4)
        return candidates.mapIndexed { idx, p ->
            val s = p.stats[format]
            val statTag = when (p.role) {
                PlayerRole.FAST_BOWLER, PlayerRole.SPIN_BOWLER -> "${s?.wickets ?: 0} wkts"
                PlayerRole.ALL_ROUNDER -> "${s?.runs ?: 0}r / ${s?.wickets ?: 0}w"
                else -> "${s?.runs ?: 0} runs"
            }
            val seed = abs((p.id + format.name).hashCode()) % 1800
            FanPollCandidate(
                playerId = p.id,
                playerName = p.name,
                teamName = teamById[p.id] ?: p.teamName.orEmpty(),
                roleLabel = p.role.label,
                statTag = statTag,
                votes = 2400 + seed + (4 - idx) * 650
            )
        }
    }
}
