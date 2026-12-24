package com.example.engine

import com.example.model.BatterVsBowlerRecord
import com.example.model.Format
import com.example.model.MatchRecordsBundle
import com.example.model.MatchResult
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.PlayerSeasonEvaluation
import com.example.model.PlayerVsTeamFormatRecord
import com.example.model.PlayerVsTeamRecord
import com.example.model.Team
import com.example.model.TeamVsTeamFormatRecord
import com.example.model.TeamVsTeamRecord
import kotlin.math.roundToInt

/**
 * Records tracking, season player evaluations, and player happiness/retention engine
 * migrated from utils/career/careerEngines.ts.
 */
object CareerEngines {
    const val DEFAULT_PLAYER_HAPPINESS = 75
    const val RETENTION_REFUSAL_THRESHOLD = 42

    // -----------------------------------------------------------------------
    // Bowling figure helpers
    // -----------------------------------------------------------------------

    fun parseBestBowlingFigures(figures: String?): Pair<Int, Int> {
        if (figures.isNullOrBlank() || figures == "-") return 0 to 999
        val parts = figures.split("/")
        if (parts.size != 2) return 0 to 999
        val w = parts[0].trim().toIntOrNull() ?: 0
        val r = parts[1].trim().toIntOrNull() ?: 999
        return w to r
    }

    /** Returns true if candidate is strictly better than existing. */
    fun compareBestBowlingFigures(candidate: String?, existing: String?): Boolean {
        val (cw, cr) = parseBestBowlingFigures(candidate)
        val (ew, er) = parseBestBowlingFigures(existing)
        if (cw <= 0) return false
        if (ew <= 0) return true
        return cw > ew || (cw == ew && cr < er)
    }

    fun canonicalTeamPairKey(idA: String, idB: String): Pair<String, Triple<String, String, Boolean>> {
        return if (idA <= idB) {
            "${idA}__$idB" to Triple(idA, idB, false)
        } else {
            "${idB}__$idA" to Triple(idB, idA, true)
        }
    }

    // -----------------------------------------------------------------------
    // Records Engine
    // -----------------------------------------------------------------------

    fun updateRecordsWithMatchResult(
        bundle: MatchRecordsBundle,
        match: MatchResult
    ): MatchRecordsBundle {
        val fmtKey = match.format.name
        val tvt = bundle.teamVsTeam.toMutableMap()
        val pvt = bundle.playerVsTeam.toMutableMap()
        val bvb = bundle.batterVsBowler.toMutableMap()

        // 1. Team vs Team record
        val (pairKey, pairInfo) = canonicalTeamPairKey(match.teamAId, match.teamBId)
        val (canonA, canonB, swapped) = pairInfo
        val canonAName = if (swapped) match.teamBName else match.teamAName
        val canonBName = if (swapped) match.teamAName else match.teamBName
        val existingTvt = tvt[pairKey] ?: TeamVsTeamRecord(canonA, canonB, canonAName, canonBName)
        val prevFmt = existingTvt.formats[fmtKey] ?: TeamVsTeamFormatRecord()

        val teamAScore = match.innings.filter { it.teamId == canonA }.maxOfOrNull { it.score }
        val teamBScore = match.innings.filter { it.teamId == canonB }.maxOfOrNull { it.score }
        val wonA = match.winnerId == canonA
        val wonB = match.winnerId == canonB
        val isDraw = !match.isAbandoned && match.winnerId == null

        val nextTvtFmt = prevFmt.copy(
            played = prevFmt.played + 1,
            teamAWins = prevFmt.teamAWins + if (wonA) 1 else 0,
            teamBWins = prevFmt.teamBWins + if (wonB) 1 else 0,
            draws = prevFmt.draws + if (isDraw) 1 else 0,
            noResults = prevFmt.noResults + if (match.isAbandoned) 1 else 0,
            highestScoreA = if (teamAScore != null) maxOf(prevFmt.highestScoreA, teamAScore) else prevFmt.highestScoreA,
            highestScoreB = if (teamBScore != null) maxOf(prevFmt.highestScoreB, teamBScore) else prevFmt.highestScoreB,
            lowestScoreA = if (teamAScore != null && teamAScore > 0) minOf(prevFmt.lowestScoreA, teamAScore) else prevFmt.lowestScoreA,
            lowestScoreB = if (teamBScore != null && teamBScore > 0) minOf(prevFmt.lowestScoreB, teamBScore) else prevFmt.lowestScoreB
        )
        tvt[pairKey] = existingTvt.copy(
            teamAName = canonAName.ifBlank { existingTvt.teamAName },
            teamBName = canonBName.ifBlank { existingTvt.teamBName },
            formats = existingTvt.formats + (fmtKey to nextTvtFmt)
        )

        if (!match.isAbandoned) {
            val matchSeenPvt = mutableSetOf<String>()

            for (inning in match.innings) {
                val oppId = if (inning.teamId == match.teamAId) match.teamBId else match.teamAId
                val oppName = if (inning.teamId == match.teamAId) match.teamBName else match.teamAName
                val batTeamId = inning.teamId
                val batTeamName = inning.teamName

                // Batting records vs opponent
                for (bp in inning.batting) {
                    val key = "${bp.playerId}__$oppId"
                    val rec = pvt[key] ?: PlayerVsTeamRecord(bp.playerId, oppId, oppName)
                    val pf = rec.formats[fmtKey] ?: PlayerVsTeamFormatRecord()
                    val firstSighting = matchSeenPvt.add(key)
                    val nextPf = pf.copy(
                        matches = pf.matches + if (firstSighting) 1 else 0,
                        inningsBat = pf.inningsBat + if (bp.balls > 0 || bp.isOut) 1 else 0,
                        runs = pf.runs + bp.runs,
                        ballsFaced = pf.ballsFaced + bp.balls,
                        dismissals = pf.dismissals + if (bp.isOut) 1 else 0,
                        highestScore = maxOf(pf.highestScore, bp.runs),
                        hundreds = pf.hundreds + if (bp.runs >= 100) 1 else 0,
                        fifties = pf.fifties + if (bp.runs in 50..99) 1 else 0,
                        fours = pf.fours + bp.fours,
                        sixes = pf.sixes + bp.sixes
                    )
                    pvt[key] = rec.copy(
                        opponentTeamName = oppName.ifBlank { rec.opponentTeamName },
                        formats = rec.formats + (fmtKey to nextPf)
                    )

                    // Batter vs Bowler dismissal credit
                    val bowlerId = bp.dismissal?.bowlerId
                    if (!bowlerId.isNullOrBlank() && bp.isOut) {
                        val bvbKey = "${bp.playerId}__$bowlerId"
                        val prevBvb = bvb[bvbKey] ?: BatterVsBowlerRecord(bp.playerId, bowlerId)
                        bvb[bvbKey] = prevBvb.copy(
                            dismissals = prevBvb.dismissals + 1,
                            balls = prevBvb.balls + maxOf(1, bp.balls / 3)
                        )
                    }
                }

                // Bowling records vs batting team
                for (bw in inning.bowling) {
                    val key = "${bw.playerId}__$batTeamId"
                    val rec = pvt[key] ?: PlayerVsTeamRecord(bw.playerId, batTeamId, batTeamName)
                    val pf = rec.formats[fmtKey] ?: PlayerVsTeamFormatRecord()
                    val firstSighting = matchSeenPvt.add(key)
                    val fig = if (bw.wickets > 0) "${bw.wickets}/${bw.runsConceded}" else "-"
                    val best = if (compareBestBowlingFigures(fig, pf.bestBowling)) fig else pf.bestBowling
                    val nextPf = pf.copy(
                        matches = pf.matches + if (firstSighting) 1 else 0,
                        wickets = pf.wickets + bw.wickets,
                        runsConceded = pf.runsConceded + bw.runsConceded,
                        ballsBowled = pf.ballsBowled + bw.ballsBowled,
                        bestBowling = best
                    )
                    pvt[key] = rec.copy(
                        opponentTeamName = batTeamName.ifBlank { rec.opponentTeamName },
                        formats = rec.formats + (fmtKey to nextPf)
                    )
                }
            }
        }

        return MatchRecordsBundle(
            teamVsTeam = tvt,
            playerVsTeam = pvt,
            batterVsBowler = bvb
        )
    }

    fun backfillRecordsFromGameData(matches: List<MatchResult>): MatchRecordsBundle {
        var bundle = MatchRecordsBundle()
        for (match in matches) {
            bundle = updateRecordsWithMatchResult(bundle, match)
        }
        return bundle
    }

    // -----------------------------------------------------------------------
    // Season Player Evaluation
    // -----------------------------------------------------------------------

    fun calculatePlayerSeasonEvaluation(
        player: Player,
        season: Int = 1,
        format: Format? = null
    ): PlayerSeasonEvaluation {
        val stats = if (format != null) {
            player.stats[format] ?: return defaultEval(player, season, format.name)
        } else {
            CoreUtils.aggregateStats(player, listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD))
        }

        val batScore = run {
            if (stats.inningsBatting == 0 && stats.runs == 0) {
                (player.battingSkill * 0.72).roundToInt()
            } else {
                val avgFactor = (stats.average / 45.0).coerceIn(0.0, 1.35) * 40.0
                val srBase = when (format) {
                    Format.T10 -> 150.0
                    Format.T20, Format.WLT20 -> 132.0
                    Format.ODI -> 88.0
                    Format.SHIELD -> 52.0
                    null -> 115.0
                }
                val srFactor = (stats.strikeRate / srBase).coerceIn(0.4, 1.35) * 28.0
                val volumeFactor = (stats.runs / 350.0).coerceIn(0.0, 1.2) * 22.0
                val milestoneFactor = (stats.hundreds * 8 + stats.fifties * 4 + stats.manOfTheMatchAwards * 5).coerceAtMost(18)
                (avgFactor + srFactor + volumeFactor + milestoneFactor).roundToInt()
            }
        }.coerceIn(25, 99)

        val bowlScore = run {
            if (stats.ballsBowled == 0 && stats.wickets == 0) {
                (player.secondarySkill * 0.65).roundToInt()
            } else {
                val wktFactor = (stats.wickets / 18.0).coerceIn(0.0, 1.35) * 42.0
                val parEcon = when (format) {
                    Format.T10 -> 9.2
                    Format.T20, Format.WLT20 -> 7.8
                    Format.ODI -> 5.4
                    Format.SHIELD -> 3.2
                    null -> 6.8
                }
                val econFactor = if (stats.economy > 0) ((parEcon / stats.economy).coerceIn(0.45, 1.4) * 32.0) else 16.0
                val haulFactor = (stats.fiveWicketHauls * 10 + stats.threeWicketHauls * 4 + stats.manOfTheMatchAwards * 3).coerceAtMost(20)
                val baseSkillBlend = player.secondarySkill * 0.12
                (wktFactor + econFactor + haulFactor + baseSkillBlend).roundToInt()
            }
        }.coerceIn(25, 99)

        val fieldScore = (52 + stats.catches * 4 + stats.runOuts * 5).coerceIn(40, 99)

        val composite = when (player.role) {
            PlayerRole.BATSMAN, PlayerRole.WICKET_KEEPER ->
                (batScore * 0.72 + fieldScore * 0.18 + bowlScore * 0.10)
            PlayerRole.FAST_BOWLER, PlayerRole.SPIN_BOWLER ->
                (bowlScore * 0.72 + fieldScore * 0.18 + batScore * 0.10)
            PlayerRole.ALL_ROUNDER ->
                (batScore * 0.44 + bowlScore * 0.44 + fieldScore * 0.12)
        }.roundToInt().coerceIn(35, 99)

        val grade = when {
            composite >= 92 -> "S+"
            composite >= 85 -> "S"
            composite >= 78 -> "A+"
            composite >= 70 -> "A"
            composite >= 62 -> "B+"
            composite >= 52 -> "B"
            composite >= 42 -> "C"
            else -> "D"
        }

        val summary = when {
            grade.startsWith("S") -> "Match-winning superstar campaign across all pressure situations."
            grade.startsWith("A") -> "Consistent high-impact performer anchoring the side."
            grade.startsWith("B") -> "Solid contributor with dependable spells and starts."
            grade == "C" -> "Mixed returns; flashes of form but lacked consistency."
            else -> "Below-par season; place in the squad is under review."
        }

        return PlayerSeasonEvaluation(
            playerId = player.id,
            playerName = player.name,
            role = player.role,
            overallScore = composite,
            battingScore = batScore,
            bowlingScore = bowlScore,
            fieldingScore = fieldScore,
            grade = grade,
            summary = summary,
            season = season,
            format = format?.name ?: "ALL"
        )
    }

    private fun defaultEval(player: Player, season: Int, formatName: String): PlayerSeasonEvaluation {
        val ovr = MarketRules.getPlayerOvr(player).coerceIn(35, 95)
        val grade = if (ovr >= 82) "A" else if (ovr >= 70) "B" else "C"
        return PlayerSeasonEvaluation(
            playerId = player.id,
            playerName = player.name,
            role = player.role,
            overallScore = ovr,
            battingScore = player.battingSkill,
            bowlingScore = player.secondarySkill,
            fieldingScore = 58,
            grade = grade,
            summary = "Awaiting match appearances.",
            season = season,
            format = formatName
        )
    }

    fun evaluateAllPlayersForSeason(
        players: List<Player>,
        season: Int,
        format: Format? = null
    ): Map<String, PlayerSeasonEvaluation> =
        players.associate { it.id to calculatePlayerSeasonEvaluation(it, season, format) }

    // -----------------------------------------------------------------------
    // Happiness & Retention Willingness Engine
    // -----------------------------------------------------------------------

    fun clampHappiness(value: Int): Int = value.coerceIn(10, 100)

    fun getHappinessLabel(value: Int): String = when {
        value >= 85 -> "Delighted"
        value >= 70 -> "Happy"
        value >= 55 -> "Content"
        value >= 42 -> "Unsettled"
        else -> "Unhappy"
    }

    fun updateHappinessAfterMatch(
        player: Player,
        played: Boolean,
        won: Boolean,
        matchScore: Double,
        isStarterCaliber: Boolean
    ): Player {
        var delta = 0
        var nextBenched = player.benchedMatches
        if (played) {
            nextBenched = 0
            delta += if (won) 3 else -1
            if (matchScore >= 65.0) delta += 3
            else if (matchScore <= 8.0) delta -= 1
        } else {
            nextBenched += 1
            if (isStarterCaliber && nextBenched >= 3) delta -= 5
            else if (nextBenched >= 5) delta -= 3
        }
        return player.copy(
            happiness = clampHappiness(player.happiness + delta),
            benchedMatches = nextBenched
        )
    }

    fun evaluateRetentionWillingness(
        player: Player,
        team: Team,
        seasonScore: Double
    ): Pair<Boolean, String?> {
        if (player.happiness < RETENTION_REFUSAL_THRESHOLD) {
            return false to "Unhappy with squad role and management (${player.happiness}/100)"
        }
        val ovr = MarketRules.getPlayerOvr(player)
        if (player.benchedMatches >= 6 && ovr >= 78 && seasonScore < 35.0) {
            return false to "Frustrated after extended benching (${player.benchedMatches} matches)"
        }
        if (team.squad.size >= 22 && player.happiness < 52) {
            return false to "Wants guaranteed game time elsewhere"
        }
        return true to null
    }
}
