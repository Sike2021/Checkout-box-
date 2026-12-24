package com.example.engine

import com.example.model.Format
import com.example.model.MatchResult
import com.example.model.Player
import com.example.model.Team

/**
 * Advanced career analytics: captaincy records, player-vs-team summaries, team H2H,
 * best performers against a team, and batter-vs-bowler matchup snapshots.
 * Migrated from utils/career/advancedStatsUtils.ts.
 */
object AdvancedStatsUtils {

    data class CaptaincyRecord(
        val format: Format,
        val matches: Int = 0,
        val wins: Int = 0,
        val losses: Int = 0,
        val draws: Int = 0,
        val winPct: Double = 0.0
    )

    data class PlayerVsTeamSummary(
        val opponentTeamId: String,
        val opponentTeamName: String,
        val matches: Int = 0,
        val runs: Int = 0,
        val balls: Int = 0,
        val dismissals: Int = 0,
        val average: Double = 0.0,
        val strikeRate: Double = 0.0,
        val highestScore: Int = 0,
        val wickets: Int = 0,
        val runsConceded: Int = 0,
        val economy: Double = 0.0
    )

    data class TeamHeadToHeadSummary(
        val teamAId: String,
        val teamBId: String,
        val played: Int = 0,
        val teamAWins: Int = 0,
        val teamBWins: Int = 0,
        val draws: Int = 0,
        val recentResults: List<MatchResult> = emptyList()
    )

    data class PlayerMatchupSummary(
        val batterId: String,
        val bowlerId: String,
        val runs: Int = 0,
        val balls: Int = 0,
        val dismissals: Int = 0,
        val strikeRate: Double = 0.0
    )

    fun getAllEnrichedMatches(
        matchResults: Map<String, List<MatchResult>>,
        matchHistory: List<MatchResult>
    ): List<MatchResult> {
        val seen = mutableSetOf<String>()
        val combined = mutableListOf<MatchResult>()
        val all = matchHistory + matchResults.values.flatten()
        for (m in all) {
            val key = "${m.season}_${m.format.name}_${m.matchNumber}_${m.teamAId}_${m.teamBId}"
            if (seen.add(key)) combined.add(m)
        }
        return combined.sortedByDescending { it.timestampMillis }
    }

    fun calculatePlayerCaptaincyRecords(
        playerId: String,
        teams: List<Team>,
        matches: List<MatchResult>
    ): List<CaptaincyRecord> {
        val result = mutableListOf<CaptaincyRecord>()
        for (format in listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)) {
            val captainedTeamIds = teams
                .filter { it.captains[format] == playerId }
                .map { it.id }
                .toSet()
            if (captainedTeamIds.isEmpty()) continue
            var played = 0
            var wins = 0
            var losses = 0
            var draws = 0
            for (m in matches) {
                if (m.format != format || m.isAbandoned) continue
                val tId = when {
                    m.teamAId in captainedTeamIds -> m.teamAId
                    m.teamBId in captainedTeamIds -> m.teamBId
                    else -> continue
                }
                played++
                when (m.winnerId) {
                    tId -> wins++
                    null -> draws++
                    else -> losses++
                }
            }
            val winPct = if (played > 0) CoreUtils.round2((wins.toDouble() / played) * 100.0) else 0.0
            result.add(CaptaincyRecord(format, played, wins, losses, draws, winPct))
        }
        return result
    }

    fun calculatePlayerVsTeamRecords(
        playerId: String,
        matches: List<MatchResult>,
        formatFilter: Format? = null
    ): List<PlayerVsTeamSummary> {
        data class Acc(
            var name: String,
            var matches: Int = 0,
            var runs: Int = 0,
            var balls: Int = 0,
            var outs: Int = 0,
            var hs: Int = 0,
            var wickets: Int = 0,
            var runsConceded: Int = 0,
            var ballsBowled: Int = 0
        )
        val map = mutableMapOf<String, Acc>()
        for (m in matches) {
            if (m.isAbandoned || (formatFilter != null && m.format != formatFilter)) continue
            val seenOpp = mutableSetOf<String>()
            for (inn in m.innings) {
                val oppId = if (inn.teamId == m.teamAId) m.teamBId else m.teamAId
                val oppName = if (inn.teamId == m.teamAId) m.teamBName else m.teamAName
                val bp = inn.batting.firstOrNull { it.playerId == playerId }
                if (bp != null) {
                    val acc = map.getOrPut(oppId) { Acc(oppName) }
                    if (seenOpp.add(oppId)) acc.matches++
                    acc.runs += bp.runs
                    acc.balls += bp.balls
                    if (bp.isOut) acc.outs++
                    if (bp.runs > acc.hs) acc.hs = bp.runs
                }
                val bw = inn.bowling.firstOrNull { it.playerId == playerId }
                if (bw != null) {
                    val batTeamId = inn.teamId
                    val batTeamName = inn.teamName
                    val acc = map.getOrPut(batTeamId) { Acc(batTeamName) }
                    if (seenOpp.add(batTeamId)) acc.matches++
                    acc.wickets += bw.wickets
                    acc.runsConceded += bw.runsConceded
                    acc.ballsBowled += bw.ballsBowled
                }
            }
        }
        return map.map { (oppId, a) ->
            val avg = if (a.outs > 0) CoreUtils.round2(a.runs.toDouble() / a.outs) else a.runs.toDouble()
            val sr = if (a.balls > 0) CoreUtils.round2((a.runs.toDouble() / a.balls) * 100.0) else 0.0
            val econ = if (a.ballsBowled > 0) CoreUtils.round2(a.runsConceded / (a.ballsBowled / 6.0)) else 0.0
            PlayerVsTeamSummary(oppId, a.name, a.matches, a.runs, a.balls, a.outs, avg, sr, a.hs, a.wickets, a.runsConceded, econ)
        }.sortedByDescending { it.runs + it.wickets * 20 }
    }

    fun calculateTeamHeadToHead(
        teamAId: String,
        teamBId: String,
        matches: List<MatchResult>,
        formatFilter: Format? = null
    ): TeamHeadToHeadSummary {
        val relevant = matches.filter {
            !it.isAbandoned &&
                (formatFilter == null || it.format == formatFilter) &&
                ((it.teamAId == teamAId && it.teamBId == teamBId) || (it.teamAId == teamBId && it.teamBId == teamAId))
        }
        val aWins = relevant.count { it.winnerId == teamAId }
        val bWins = relevant.count { it.winnerId == teamBId }
        val draws = relevant.count { it.winnerId == null }
        return TeamHeadToHeadSummary(teamAId, teamBId, relevant.size, aWins, bWins, draws, relevant.take(5))
    }

    fun calculateBestPlayersAgainstTeam(
        opponentTeamId: String,
        allPlayers: List<Player>,
        matches: List<MatchResult>,
        limit: Int = 5
    ): Pair<List<Pair<Player, Int>>, List<Pair<Player, Int>>> {
        val runsMap = mutableMapOf<String, Int>()
        val wktsMap = mutableMapOf<String, Int>()
        for (m in matches) {
            if (m.isAbandoned) continue
            for (inn in m.innings) {
                val isOppBowling = inn.teamId != opponentTeamId && (m.teamAId == opponentTeamId || m.teamBId == opponentTeamId)
                val isOppBatting = inn.teamId == opponentTeamId
                if (isOppBowling) {
                    for (bp in inn.batting) runsMap[bp.playerId] = (runsMap[bp.playerId] ?: 0) + bp.runs
                }
                if (isOppBatting) {
                    for (bw in inn.bowling) wktsMap[bw.playerId] = (wktsMap[bw.playerId] ?: 0) + bw.wickets
                }
            }
        }
        val byId = allPlayers.associateBy { it.id }
        val topBats = runsMap.entries.sortedByDescending { it.value }.mapNotNull { e -> byId[e.key]?.let { it to e.value } }.take(limit)
        val topBowls = wktsMap.entries.sortedByDescending { it.value }.mapNotNull { e -> byId[e.key]?.let { it to e.value } }.take(limit)
        return topBats to topBowls
    }

    fun calculatePlayerTeamHistory(playerId: String, teams: List<Team>): List<Team> =
        teams.filter { t -> t.squad.any { it.id == playerId } }

    fun calculatePlayerVsPlayerMatchup(
        batterId: String,
        bowlerId: String,
        records: com.example.model.MatchRecordsBundle
    ): PlayerMatchupSummary {
        val bvb = records.batterVsBowler["${batterId}__$bowlerId"]
        val runs = bvb?.runs ?: 0
        val balls = bvb?.balls ?: 0
        val outs = bvb?.dismissals ?: 0
        val sr = if (balls > 0) CoreUtils.round2((runs.toDouble() / balls) * 100.0) else 0.0
        return PlayerMatchupSummary(batterId, bowlerId, runs, balls, outs, sr)
    }
}
