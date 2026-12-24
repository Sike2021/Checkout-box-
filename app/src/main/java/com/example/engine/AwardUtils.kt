package com.example.engine

import com.example.model.Format
import com.example.model.HallOfFameInductee
import com.example.model.Inning
import com.example.model.MatchResult
import com.example.model.Player
import com.example.model.PlayerOfTheMatchInfo
import com.example.model.PlayerRole
import com.example.model.PlayerStats
import com.example.model.SeasonAward
import com.example.model.SeasonAwardWinner
import com.example.model.SeasonHallOfFame
import com.example.model.SkillProgressionReport
import com.example.model.SkillProgressionSummary
import com.example.model.Standing
import com.example.model.Team
import com.example.model.TeamOfTheSeasonPlayer
import com.example.model.TeamOfTheTournament
import kotlin.math.roundToInt

/**
 * Match impact scoring, Player of the Match selection, Season Awards (Orange Cap,
 * Purple Cap, Power Hitter, MVP), Hall of Fame (4 inductees), Team of the Tournament
 * (11 players, max 4 foreign), and Dynamic Skill Progression (top 10 gain / bottom 10 lose).
 * Migrated from utils/career/awardUtils.ts.
 */
object AwardUtils {

    data class PlayerMatchBreakdown(
        val playerId: String,
        val playerName: String,
        val teamId: String,
        val teamName: String,
        var runs: Int = 0,
        var ballsFaced: Int = 0,
        var fours: Int = 0,
        var sixes: Int = 0,
        var wickets: Int = 0,
        var runsConceded: Int = 0,
        var ballsBowled: Int = 0,
        var maidens: Int = 0
    )

    fun calculatePlayerMatchScore(
        runs: Int,
        ballsFaced: Int,
        fours: Int,
        sixes: Int,
        wickets: Int,
        runsConceded: Int,
        ballsBowled: Int,
        maidens: Int,
        format: Format,
        isWinner: Boolean
    ): Double {
        val isHighScoring = format == Format.T10 || format == Format.T20 || format == Format.WLT20
        var score = runs.toDouble()

        // Batting milestones
        score += when {
            runs >= 100 -> 45.0
            runs >= 50 -> 22.0
            runs >= 30 -> 8.0
            else -> 0.0
        }

        // Strike rate bonus / penalty (min 10 balls)
        if (ballsFaced >= 10) {
            val sr = (runs.toDouble() / ballsFaced) * 100.0
            score += when {
                sr >= 200.0 -> 32.0
                sr >= 165.0 -> 20.0
                sr >= 140.0 -> 10.0
                sr < 85.0 -> -6.0
                else -> 0.0
            }
        }

        score += fours * 0.75 + sixes * 1.5

        // Bowling wickets & hauls
        score += wickets * (if (isHighScoring) 32.0 else 28.0)
        score += when {
            wickets >= 5 -> 55.0
            wickets >= 4 -> 38.0
            wickets >= 3 -> 24.0
            wickets >= 2 -> 10.0
            else -> 0.0
        }

        // Economy bonus (min 12 balls)
        if (ballsBowled >= 12) {
            val overs = ballsBowled / 6.0
            val econ = runsConceded / overs
            val parEcon = if (isHighScoring) 8.5 else 6.8
            score += ((parEcon - econ) * 4.5).coerceIn(-12.0, 28.0)
        }

        score += maidens * 6.0

        // All-rounder match bonus
        if (runs >= 25 && wickets >= 2) score += 18.0

        // Winner multiplier
        if (isWinner) score *= 1.18

        return CoreUtils.round2(score.coerceAtLeast(0.0))
    }

    fun computeMatchBreakdowns(innings: List<Inning>, teamAId: String, teamAName: String, teamBId: String, teamBName: String): Map<String, PlayerMatchBreakdown> {
        val map = mutableMapOf<String, PlayerMatchBreakdown>()
        for (inn in innings) {
            val oppId = if (inn.teamId == teamAId) teamBId else teamAId
            val oppName = if (inn.teamId == teamAId) teamBName else teamAName
            for (bp in inn.batting) {
                val entry = map.getOrPut(bp.playerId) {
                    PlayerMatchBreakdown(bp.playerId, bp.playerName, inn.teamId, inn.teamName)
                }
                entry.runs += bp.runs
                entry.ballsFaced += bp.balls
                entry.fours += bp.fours
                entry.sixes += bp.sixes
            }
            // Bowler belongs to the OPPOSING team of inning.teamId
            for (bw in inn.bowling) {
                val entry = map.getOrPut(bw.playerId) {
                    PlayerMatchBreakdown(bw.playerId, bw.playerName, oppId, oppName)
                }
                entry.wickets += bw.wickets
                entry.runsConceded += bw.runsConceded
                entry.ballsBowled += bw.ballsBowled
                entry.maidens += bw.maidens
            }
        }
        return map
    }

    fun getPlayerOfTheMatch(
        innings: List<Inning>,
        format: Format,
        teamAId: String,
        teamAName: String,
        teamBId: String,
        teamBName: String,
        winnerId: String?
    ): Pair<PlayerOfTheMatchInfo?, Map<String, Double>> {
        val breakdowns = computeMatchBreakdowns(innings, teamAId, teamAName, teamBId, teamBName)
        val scores = mutableMapOf<String, Double>()
        var best: PlayerMatchBreakdown? = null
        var bestScore = -1.0

        for ((pid, b) in breakdowns) {
            val isWinner = winnerId != null && b.teamId == winnerId
            val s = calculatePlayerMatchScore(
                b.runs, b.ballsFaced, b.fours, b.sixes,
                b.wickets, b.runsConceded, b.ballsBowled, b.maidens,
                format, isWinner
            )
            scores[pid] = s
            if (s > bestScore) {
                bestScore = s
                best = b
            }
        }

        val motm = best?.let {
            val batPart = if (it.ballsFaced > 0 || it.runs > 0) "${it.runs}(${it.ballsFaced})" else ""
            val bowlPart = if (it.ballsBowled > 0 || it.wickets > 0) "${it.wickets}/${it.runsConceded}" else ""
            val summary = listOf(batPart, bowlPart).filter { s -> s.isNotEmpty() }.joinToString(" & ").ifEmpty { "Impact Performance" }
            PlayerOfTheMatchInfo(
                playerId = it.playerId,
                playerName = it.playerName,
                teamId = it.teamId,
                teamName = it.teamName,
                summary = summary,
                score = bestScore
            )
        }
        return motm to scores
    }

    fun getPlayerSeasonStats(player: Player, format: Format): PlayerStats =
        player.stats[format] ?: PlayerStats()

    private fun buildTeamLookup(teams: List<Team>): Map<String, Team> {
        val map = mutableMapOf<String, Team>()
        for (team in teams) {
            for (p in team.squad) map[p.id] = team
        }
        return map
    }

    fun calculateSeasonAwards(
        season: Int,
        format: Format,
        allPlayers: List<Player>,
        teams: List<Team>,
        standings: List<Standing> = emptyList(),
        finalMatch: MatchResult? = null
    ): SeasonAward {
        val teamOf = buildTeamLookup(teams)
        val active = allPlayers.filter {
            val s = getPlayerSeasonStats(it, format)
            s.matches > 0 || s.runs > 0 || s.wickets > 0
        }.ifEmpty { allPlayers }

        val orangePlayer = active.maxByOrNull { getPlayerSeasonStats(it, format).runs }
        val purplePlayer = active.maxWithOrNull(
            compareBy<Player> { getPlayerSeasonStats(it, format).wickets }
                .thenByDescending { -getPlayerSeasonStats(it, format).economy }
        )
        val powerPlayer = active.maxWithOrNull(
            compareBy<Player> { getPlayerSeasonStats(it, format).sixes }
                .thenBy { getPlayerSeasonStats(it, format).strikeRate }
        )
        fun mvpPoints(p: Player): Double {
            val s = getPlayerSeasonStats(p, format)
            return s.runs + s.wickets * 20.0 + s.sixes * 2.0 + s.catches * 10.0 + s.manOfTheMatchAwards * 50.0
        }
        val mvpPlayer = active.maxByOrNull { mvpPoints(it) }

        val champId = finalMatch?.winnerId ?: standings.firstOrNull()?.teamId
        val champName = finalMatch?.winnerName ?: standings.firstOrNull()?.teamName
        val runnerId = finalMatch?.loserId ?: standings.getOrNull(1)?.teamId
        val runnerName = if (finalMatch != null) {
            if (finalMatch.winnerId == finalMatch.teamAId) finalMatch.teamBName else finalMatch.teamAName
        } else standings.getOrNull(1)?.teamName

        return SeasonAward(
            season = season,
            format = format,
            championTeamId = champId,
            championTeamName = champName,
            runnerUpTeamId = runnerId,
            runnerUpTeamName = runnerName,
            orangeCap = orangePlayer?.let {
                val t = teamOf[it.id]
                val s = getPlayerSeasonStats(it, format)
                SeasonAwardWinner(it.id, it.name, t?.id.orEmpty(), t?.name ?: it.teamName.orEmpty(), "${s.runs} runs", s.runs.toDouble())
            },
            purpleCap = purplePlayer?.let {
                val t = teamOf[it.id]
                val s = getPlayerSeasonStats(it, format)
                SeasonAwardWinner(it.id, it.name, t?.id.orEmpty(), t?.name ?: it.teamName.orEmpty(), "${s.wickets} wkts", s.wickets.toDouble())
            },
            powerHitter = powerPlayer?.let {
                val t = teamOf[it.id]
                val s = getPlayerSeasonStats(it, format)
                SeasonAwardWinner(it.id, it.name, t?.id.orEmpty(), t?.name ?: it.teamName.orEmpty(), "${s.sixes} sixes", s.sixes.toDouble())
            },
            mvp = mvpPlayer?.let {
                val t = teamOf[it.id]
                val pts = mvpPoints(it)
                SeasonAwardWinner(it.id, it.name, t?.id.orEmpty(), t?.name ?: it.teamName.orEmpty(), "${pts.roundToInt()} pts", pts)
            }
        )
    }

    /**
     * Generates exactly 4 Hall of Fame inductees:
     * 1 Best Batter/WK, 1 Best Bowler (Fast/Spin), 1 Best All-Rounder, 1 Best Foreign player.
     */
    fun generateSeasonHallOfFame(
        season: Int,
        format: Format,
        allPlayers: List<Player>,
        teams: List<Team>
    ): SeasonHallOfFame {
        val teamOf = buildTeamLookup(teams)
        val pool = allPlayers.filter {
            val s = getPlayerSeasonStats(it, format)
            s.matches > 0 || s.runs > 0 || s.wickets > 0
        }.ifEmpty { allPlayers }

        fun batImpact(p: Player): Double {
            val s = getPlayerSeasonStats(p, format)
            return s.runs + s.hundreds * 40.0 + s.fifties * 18.0 + s.strikeRate * 0.25 + s.manOfTheMatchAwards * 30.0
        }
        fun bowlImpact(p: Player): Double {
            val s = getPlayerSeasonStats(p, format)
            val econBonus = if (s.economy > 0) (10.0 - s.economy) * 6.0 else 0.0
            return s.wickets * 24.0 + s.fiveWicketHauls * 35.0 + s.threeWicketHauls * 15.0 + econBonus + s.manOfTheMatchAwards * 25.0
        }
        fun arImpact(p: Player): Double = batImpact(p) * 0.55 + bowlImpact(p) * 0.65
        fun overallImpact(p: Player): Double = batImpact(p) * 0.6 + bowlImpact(p) * 0.6

        val pickedIds = mutableSetOf<String>()
        val inductees = mutableListOf<HallOfFameInductee>()

        fun addCategory(category: String, candidates: List<Player>, scorer: (Player) -> Double, statBuilder: (PlayerStats) -> String) {
            val chosen = candidates.filter { it.id !in pickedIds }.maxByOrNull(scorer) ?: candidates.maxByOrNull(scorer) ?: return
            pickedIds.add(chosen.id)
            val t = teamOf[chosen.id]
            val s = getPlayerSeasonStats(chosen, format)
            inductees.add(
                HallOfFameInductee(
                    category = category,
                    playerId = chosen.id,
                    playerName = chosen.name,
                    teamId = t?.id.orEmpty(),
                    teamName = t?.name ?: chosen.teamName.orEmpty(),
                    nationality = chosen.nationality,
                    isForeign = chosen.isForeign,
                    role = chosen.role,
                    statSummary = statBuilder(s),
                    impactScore = CoreUtils.round2(scorer(chosen))
                )
            )
        }

        val batters = pool.filter { it.role == PlayerRole.BATSMAN || it.role == PlayerRole.WICKET_KEEPER }.ifEmpty { pool }
        val bowlers = pool.filter { it.role == PlayerRole.FAST_BOWLER || it.role == PlayerRole.SPIN_BOWLER }.ifEmpty { pool }
        val allRounders = pool.filter { it.role == PlayerRole.ALL_ROUNDER }.ifEmpty { pool }
        val foreigners = pool.filter { it.isForeign }.ifEmpty { pool }

        addCategory("Best Batter", batters, ::batImpact) { "${it.runs} runs (SR ${it.strikeRate})" }
        addCategory("Best Bowler", bowlers, ::bowlImpact) { "${it.wickets} wkts (Econ ${it.economy})" }
        addCategory("Best All-Rounder", allRounders, ::arImpact) { "${it.runs} runs & ${it.wickets} wkts" }
        addCategory("Best Foreign", foreigners, ::overallImpact) { "${it.runs}r / ${it.wickets}w (${it.manOfTheMatchAwards} POTM)" }

        return SeasonHallOfFame(season = season, format = format, inductees = inductees)
    }

    /**
     * Generates the 11-player Team of the Tournament with a strict max of 4 foreign players:
     * 2 Openers, 2 Top Order, 1 Middle Order, 1 WK, 2 AR, 1 Pace, 1 Spin, 1 Any Bowler.
     */
    fun generateAutoTeamOfTheTournament(
        season: Int,
        format: Format,
        allPlayers: List<Player>,
        teams: List<Team>
    ): TeamOfTheTournament {
        val teamOf = buildTeamLookup(teams)
        val pool = allPlayers.sortedByDescending { p ->
            val s = getPlayerSeasonStats(p, format)
            s.runs + s.wickets * 22.0 + s.sixes * 2.0 + s.catches * 8.0 + s.manOfTheMatchAwards * 40.0 + MarketRules.getPlayerOvr(p) * 0.5
        }

        val selected = mutableListOf<Pair<String, Player>>()
        val pickedIds = mutableSetOf<String>()
        var foreignCount = 0

        fun pick(slot: String, predicate: (Player) -> Boolean) {
            val chosen = pool.firstOrNull { p ->
                p.id !in pickedIds && (!p.isForeign || foreignCount < 4) && predicate(p)
            } ?: pool.firstOrNull { p ->
                p.id !in pickedIds && (!p.isForeign || foreignCount < 4)
            } ?: return
            pickedIds.add(chosen.id)
            if (chosen.isForeign) foreignCount++
            selected.add(slot to chosen)
        }

        pick("Opener 1") { it.isOpener && (it.role == PlayerRole.BATSMAN || it.role == PlayerRole.WICKET_KEEPER || it.role == PlayerRole.ALL_ROUNDER) }
        pick("Opener 2") { it.isOpener && (it.role == PlayerRole.BATSMAN || it.role == PlayerRole.WICKET_KEEPER || it.role == PlayerRole.ALL_ROUNDER) }
        pick("Top Order") { it.role == PlayerRole.BATSMAN || it.role == PlayerRole.WICKET_KEEPER }
        pick("Top Order") { it.role == PlayerRole.BATSMAN }
        pick("Middle Order") { it.role == PlayerRole.BATSMAN || it.isMiddleOrder || it.isFinisher }
        pick("Wicket-Keeper") { it.role == PlayerRole.WICKET_KEEPER }
        pick("All-Rounder") { it.role == PlayerRole.ALL_ROUNDER }
        pick("All-Rounder") { it.role == PlayerRole.ALL_ROUNDER }
        pick("Pace Bowler") { it.role == PlayerRole.FAST_BOWLER }
        pick("Spin Bowler") { MarketRules.isSpinBowler(it) }
        pick("Strike Bowler") { it.role == PlayerRole.FAST_BOWLER || MarketRules.isSpinBowler(it) }

        val captainId = selected.maxByOrNull { (_, p) ->
            val s = getPlayerSeasonStats(p, format)
            s.runs + s.wickets * 20.0 + MarketRules.getPlayerOvr(p)
        }?.second?.id
        val wkId = selected.firstOrNull { (slot, p) -> slot == "Wicket-Keeper" || p.role == PlayerRole.WICKET_KEEPER }?.second?.id

        val entries = selected.map { (slot, p) ->
            val t = teamOf[p.id]
            val s = getPlayerSeasonStats(p, format)
            val impact = CoreUtils.round2(s.runs + s.wickets * 22.0 + s.sixes * 2.0 + s.manOfTheMatchAwards * 40.0)
            val statLine = if (p.role == PlayerRole.FAST_BOWLER || p.role == PlayerRole.SPIN_BOWLER) {
                "${s.wickets} wkts | Econ ${s.economy}"
            } else if (p.role == PlayerRole.ALL_ROUNDER) {
                "${s.runs}r & ${s.wickets}w"
            } else {
                "${s.runs} runs | SR ${s.strikeRate}"
            }
            TeamOfTheSeasonPlayer(
                playerId = p.id,
                playerName = p.name,
                teamId = t?.id.orEmpty(),
                teamName = t?.name ?: p.teamName.orEmpty(),
                role = p.role,
                slotLabel = slot,
                isForeign = p.isForeign,
                isCaptain = p.id == captainId,
                isWicketKeeper = p.id == wkId,
                statLine = statLine,
                impactScore = impact
            )
        }

        return TeamOfTheTournament(season = season, format = format, players = entries, foreignCount = foreignCount)
    }

    /**
     * Dynamic skill progression:
     * - Top 10 gain / bottom 10 lose for Batters/WK (+2/+1, -2/-1)
     * - Top 10 gain / bottom 10 lose for Bowlers (+2/+1, -2/-1)
     * - Top 10 gain / bottom 10 lose for All-Rounders (+3/+2/+1, -3/-2/-1 in BOTH skills)
     * - Skill floor 30 (40 for emerging), ceiling 99.
     */
    fun calculateDynamicSkillProgression(
        season: Int,
        allPlayers: List<Player>,
        teams: List<Team>
    ): Pair<List<Player>, SkillProgressionSummary> {
        val teamOf = buildTeamLookup(teams)
        val deltaMap = mutableMapOf<String, Pair<Int, Int>>() // playerId -> (batDelta, bowlDelta)
        val reasonMap = mutableMapOf<String, String>()

        fun seasonComposite(p: Player): Double {
            val s = CoreUtils.aggregateStats(p, listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD))
            return when (p.role) {
                PlayerRole.BATSMAN, PlayerRole.WICKET_KEEPER -> s.runs + s.fifties * 15.0 + s.hundreds * 35.0
                PlayerRole.FAST_BOWLER, PlayerRole.SPIN_BOWLER -> s.wickets * 25.0 + s.threeWicketHauls * 12.0 + s.fiveWicketHauls * 30.0
                PlayerRole.ALL_ROUNDER -> s.runs + s.wickets * 22.0 + s.manOfTheMatchAwards * 35.0
            }
        }

        fun applyGroup(group: List<Player>, gainDeltas: List<Int>, lossDeltas: List<Int>, isBat: Boolean, isBowl: Boolean, label: String) {
            if (group.size < 4) return
            val ranked = group.sortedByDescending { seasonComposite(it) }
            val topCount = minOf(10, ranked.size / 2)
            val botCount = minOf(10, ranked.size - topCount)

            for (i in 0 until topCount) {
                val p = ranked[i]
                val d = gainDeltas.getOrElse(i) { gainDeltas.last() }
                deltaMap[p.id] = (if (isBat) d else 0) to (if (isBowl) d else 0)
                reasonMap[p.id] = "Top #${i + 1} $label performer"
            }
            for (i in 0 until botCount) {
                val p = ranked[ranked.lastIndex - i]
                val d = lossDeltas.getOrElse(i) { lossDeltas.last() }
                deltaMap[p.id] = (if (isBat) d else 0) to (if (isBowl) d else 0)
                reasonMap[p.id] = "Bottom #${i + 1} $label form drop"
            }
        }

        val batters = allPlayers.filter { it.role == PlayerRole.BATSMAN || it.role == PlayerRole.WICKET_KEEPER }
        val bowlers = allPlayers.filter { it.role == PlayerRole.FAST_BOWLER || it.role == PlayerRole.SPIN_BOWLER }
        val allRounders = allPlayers.filter { it.role == PlayerRole.ALL_ROUNDER }

        applyGroup(
            batters,
            gainDeltas = listOf(2, 2, 2, 1, 1, 1, 1, 1, 1, 1),
            lossDeltas = listOf(-2, -2, -2, -1, -1, -1, -1, -1, -1, -1),
            isBat = true, isBowl = false, label = "Batting"
        )
        applyGroup(
            bowlers,
            gainDeltas = listOf(2, 2, 2, 1, 1, 1, 1, 1, 1, 1),
            lossDeltas = listOf(-2, -2, -2, -1, -1, -1, -1, -1, -1, -1),
            isBat = false, isBowl = true, label = "Bowling"
        )
        applyGroup(
            allRounders,
            gainDeltas = listOf(3, 3, 2, 2, 2, 1, 1, 1, 1, 1),
            lossDeltas = listOf(-3, -3, -2, -2, -2, -1, -1, -1, -1, -1),
            isBat = true, isBowl = true, label = "All-Round"
        )

        val gained = mutableListOf<SkillProgressionReport>()
        val declined = mutableListOf<SkillProgressionReport>()
        val updated = allPlayers.map { p ->
            val (bd, bld) = deltaMap[p.id] ?: return@map p
            if (bd == 0 && bld == 0) return@map p
            val floor = if (p.isEmerging) 40 else 30
            val newBat = if (bd != 0) (p.battingSkill + bd).coerceIn(floor, 99) else p.battingSkill
            val newSec = if (bld != 0) (p.secondarySkill + bld).coerceIn(floor, 99) else p.secondarySkill
            val realBd = newBat - p.battingSkill
            val realBld = newSec - p.secondarySkill
            if (realBd != 0 || realBld != 0) {
                val report = SkillProgressionReport(
                    playerId = p.id,
                    playerName = p.name,
                    teamName = teamOf[p.id]?.name ?: p.teamName.orEmpty(),
                    role = p.role,
                    oldBattingSkill = p.battingSkill,
                    newBattingSkill = newBat,
                    oldSecondarySkill = p.secondarySkill,
                    newSecondarySkill = newSec,
                    batDelta = realBd,
                    bowlDelta = realBld,
                    isEmergingBoost = false,
                    reason = reasonMap[p.id] ?: "Season progression"
                )
                if (realBd + realBld > 0) gained.add(report) else declined.add(report)
            }
            p.copy(battingSkill = newBat, secondarySkill = newSec)
        }

        return updated to SkillProgressionSummary(
            season = season,
            gained = gained.sortedByDescending { it.batDelta + it.bowlDelta },
            declined = declined.sortedBy { it.batDelta + it.bowlDelta }
        )
    }
}
