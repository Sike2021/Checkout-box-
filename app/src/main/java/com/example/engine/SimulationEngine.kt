package com.example.engine

import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.model.BattingPerformance
import com.example.model.BattingStyle
import com.example.model.BowlingPerformance
import com.example.model.Format
import com.example.model.Inning
import com.example.model.MatchDismissal
import com.example.model.MatchFixture
import com.example.model.MatchResult
import com.example.model.PhaseBattingSplit
import com.example.model.PhaseBowlingSplit
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.PlayerStats
import com.example.model.PositionStat
import com.example.model.RainImpact
import com.example.model.Standing
import com.example.model.Team
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.random.Random

/**
 * Full ball-by-ball limited-overs (with rain/DLS & Super Over) and 4-innings
 * First-Class Shield simulation engine + match stat/standings/records updater.
 * Migrated from hooks/useSimulation.ts.
 */
object SimulationEngine {

    fun isKnockoutGroup(group: String): Boolean {
        val g = group.lowercase()
        return g.contains("semi") || g.contains("final") || g.contains("quarter") || g.contains("ko")
    }

    /**
     * T20 has a 35% rain chance and ODI has a 30% rain chance.
     * Knockouts are NEVER abandoned — a reserve day reduces overs instead.
     */
    fun getMatchRainImpact(
        format: Format,
        isKnockout: Boolean,
        random: Random = Random.Default
    ): RainImpact {
        val originalOvers = format.overs
        if (format == Format.SHIELD || format == Format.T10) {
            return RainImpact("none", false, originalOvers, originalOvers)
        }
        val chance = when (format) {
            Format.T20, Format.WLT20 -> 0.35
            Format.ODI -> 0.30
            else -> 0.0
        }
        if (random.nextDouble() >= chance) {
            return RainImpact("none", false, originalOvers, originalOvers)
        }
        if (isKnockout) {
            val reduced = when (format) {
                Format.T20, Format.WLT20 -> listOf(10, 12, 15, 17).random(random)
                Format.ODI -> listOf(25, 30, 35, 40).random(random)
                else -> originalOvers
            }
            return RainImpact(
                status = "reduced",
                isRainAffected = true,
                oversPerInning = reduced,
                originalOvers = originalOvers,
                note = "Reserve Day: Rain reduced match to $reduced overs per side.",
                isReserveDay = true
            )
        }
        // Regular group match: 15% of rain interruptions cause abandonment
        return if (random.nextDouble() < 0.15) {
            RainImpact(
                status = "abandoned",
                isRainAffected = true,
                oversPerInning = 0,
                originalOvers = originalOvers,
                note = "Match abandoned due to persistent rain (No Result)."
            )
        } else {
            val reduced = when (format) {
                Format.T20, Format.WLT20 -> listOf(8, 10, 12, 15, 16, 18).random(random)
                Format.ODI -> listOf(20, 25, 30, 35, 40, 45).random(random)
                else -> originalOvers
            }
            RainImpact(
                status = "reduced",
                isRainAffected = true,
                oversPerInning = reduced,
                originalOvers = originalOvers,
                note = "Rain delay: shortened to $reduced overs a side (DLS in effect)."
            )
        }
    }

    /** Simplified Duckworth-Lewis-Stern resource target calculation. */
    fun calculateDlsTarget(firstInningsScore: Int, firstInningsOvers: Int, secondInningsOvers: Int): Int {
        if (firstInningsOvers <= 0 || secondInningsOvers <= 0) return firstInningsScore + 1
        if (secondInningsOvers >= firstInningsOvers) return firstInningsScore + 1
        val ratio = (secondInningsOvers.toDouble() / firstInningsOvers.toDouble())
        // Slight resource curve favoring batting team at shorter chases
        val resourceFactor = Math.pow(ratio, 0.86)
        return max(1, (firstInningsScore * resourceFactor).roundToInt() + 1)
    }

    private fun resolvePhase(overIndex: Int, totalOvers: Int, format: Format): String {
        if (format == Format.SHIELD) {
            return if (overIndex < 20) "pp" else if (overIndex < 65) "mo" else "do"
        }
        val ppEnd = when (format) {
            Format.T10 -> 3
            Format.T20, Format.WLT20 -> max(2, (totalOvers * 0.30).roundToInt())
            Format.ODI -> max(3, (totalOvers * 0.20).roundToInt())
            Format.SHIELD -> 20
        }
        val doStart = when (format) {
            Format.T10 -> max(ppEnd + 1, totalOvers - 3)
            Format.T20, Format.WLT20 -> max(ppEnd + 1, (totalOvers * 0.75).roundToInt())
            Format.ODI -> max(ppEnd + 1, (totalOvers * 0.80).roundToInt())
            Format.SHIELD -> 65
        }
        return when {
            overIndex < ppEnd -> "pp"
            overIndex >= doStart -> "do"
            else -> "mo"
        }
    }

    private fun maxOversPerBowler(format: Format, totalOvers: Int): Int = when (format) {
        Format.T10 -> max(1, (totalOvers / 5.0).roundToInt())
        Format.T20, Format.WLT20 -> max(1, (totalOvers / 5.0).roundToInt())
        Format.ODI -> max(1, (totalOvers / 5.0).roundToInt())
        Format.SHIELD -> 999
    }

    private fun buildBowlerPool(xi: List<Player>): List<Player> {
        val specialists = xi.filter {
            it.role == PlayerRole.FAST_BOWLER || it.role == PlayerRole.SPIN_BOWLER || it.role == PlayerRole.ALL_ROUNDER
        }.sortedByDescending { it.secondarySkill }
        return if (specialists.size >= 5) specialists else (specialists + xi.filter { it !in specialists }.sortedByDescending { it.secondarySkill }).take(6)
    }

    fun simulateInning(
        battingTeamId: String,
        battingTeamName: String,
        battingXI: List<Player>,
        bowlingXI: List<Player>,
        format: Format,
        oversLimit: Int,
        pitchType: String,
        target: Int? = null,
        dlsAdjusted: Boolean = false,
        inningsNumber: Int = 1,
        random: Random = Random.Default
    ): Inning {
        val safeBatXI = battingXI.ifEmpty { return Inning(battingTeamId, battingTeamName) }
        val safeBowlXI = bowlingXI.ifEmpty { safeBatXI }
        val pitchMod = CoreUtils.PITCH_MODIFIERS[pitchType] ?: CoreUtils.PITCH_MODIFIERS["Balanced Sporting Pitch"]!!
        val fmtMod = pitchMod.byFormat[format] ?: pitchMod.byFormat[Format.T20]!!
        val deteriorationFactor = 1.0 + pitchMod.deterioration * (inningsNumber - 1)

        val batStats = safeBatXI.mapIndexed { idx, p ->
            BattingPerformance(playerId = p.id, playerName = p.name, battingPosition = idx + 1)
        }.toMutableList()

        val bowlerPool = buildBowlerPool(safeBowlXI)
        val bowlMap = bowlerPool.associate { it.id to BowlingPerformance(playerId = it.id, playerName = it.name) }.toMutableMap()
        val oversBowledById = bowlerPool.associate { it.id to 0 }.toMutableMap()
        val bowlerCap = maxOversPerBowler(format, oversLimit)

        var strikerIdx = 0
        var nonStrikerIdx = if (safeBatXI.size > 1) 1 else 0
        var nextBatterIdx = 2
        var score = 0
        var wickets = 0
        var legalBalls = 0
        var extras = 0
        val recentBalls = mutableListOf<String>()
        val fow = mutableListOf<String>()
        var lastBowlerId: String? = null

        val maxBalls = oversLimit * 6

        for (over in 0 until oversLimit) {
            if (wickets >= 10 || wickets >= safeBatXI.size - 1) break
            if (target != null && score >= target) break

            val phase = resolvePhase(over, oversLimit, format)
            val eligibleBowlers = bowlerPool.filter {
                it.id != lastBowlerId && (oversBowledById[it.id] ?: 0) < bowlerCap
            }.ifEmpty {
                bowlerPool.filter { (oversBowledById[it.id] ?: 0) < bowlerCap }
            }.ifEmpty { bowlerPool }

            val bowler = eligibleBowlers.maxByOrNull { bw ->
                val phaseBonus = when (phase) {
                    "pp" -> if (bw.isPowerplayBowler) 8 else 0
                    "do" -> if (bw.isDeathBowler) 10 else 0
                    else -> if (MarketRules.isSpinBowler(bw)) 6 else 0
                }
                bw.secondarySkill + phaseBonus + random.nextInt(-8, 12)
            } ?: eligibleBowlers.first()

            lastBowlerId = bowler.id
            oversBowledById[bowler.id] = (oversBowledById[bowler.id] ?: 0) + 1
            val isSpin = MarketRules.isSpinBowler(bowler)
            val pitchBowlBonus = if (isSpin) pitchMod.spinBonus else pitchMod.paceBonus

            var overRunsConceded = 0
            var ballsThisOver = 0

            while (ballsThisOver < 6) {
                if (wickets >= 10 || wickets >= safeBatXI.size - 1) break
                if (target != null && score >= target) break

                val strikerPlayer = safeBatXI[strikerIdx]
                val bp = batStats[strikerIdx]
                val bw = bowlMap[bowler.id]!!

                // Occasional wide/no-ball extra
                if (random.nextDouble() < 0.032) {
                    score += 1
                    extras += 1
                    overRunsConceded += 1
                    bowlMap[bowler.id] = bw.copy(
                        runsConceded = bw.runsConceded + 1,
                        wides = bw.wides + 1,
                        ppRuns = bw.ppRuns + if (phase == "pp") 1 else 0,
                        moRuns = bw.moRuns + if (phase == "mo") 1 else 0,
                        doRuns = bw.doRuns + if (phase == "do") 1 else 0
                    )
                    recentBalls.add("wd")
                    if (recentBalls.size > 18) recentBalls.removeAt(0)
                    continue
                }

                ballsThisOver++
                legalBalls++

                val styleBoost = when (strikerPlayer.style) {
                    BattingStyle.AGGRESSIVE -> 1.12
                    BattingStyle.DEFENSIVE -> 0.88
                    else -> 1.0
                }
                val phaseAggression = when (phase) {
                    "pp" -> if (format == Format.SHIELD) 0.90 else 1.15
                    "do" -> if (format == Format.SHIELD) 0.95 else 1.32
                    else -> 0.98
                }
                val skillDiff = (strikerPlayer.battingSkill - bowler.secondarySkill) / 100.0
                val fatigue = if (legalBalls > maxBalls * 0.8) 0.04 else 0.0
                val chaseMod = if (target != null) pitchMod.chasePenalty else 1.0

                val wicketProb = (
                    (when (format) {
                        Format.T10 -> 0.056
                        Format.T20, Format.WLT20 -> 0.046
                        Format.ODI -> 0.028
                        Format.SHIELD -> 0.020
                    }) * fmtMod.wicketChance * deteriorationFactor * (1.0 - skillDiff * 0.55 + pitchBowlBonus + fatigue)
                    ).coerceIn(0.012, 0.14)

                val roll = random.nextDouble()
                if (roll < wicketProb) {
                    wickets++
                    val fielder = safeBowlXI.random(random)
                    val dismissType = when (random.nextInt(100)) {
                        in 0..48 -> "caught"
                        in 49..72 -> "bowled"
                        in 73..86 -> "lbw"
                        in 87..94 -> "run out"
                        else -> "stumped"
                    }
                    val dismissText = when (dismissType) {
                        "caught" -> "c ${fielder.name} b ${bowler.name}"
                        "bowled" -> "b ${bowler.name}"
                        "lbw" -> "lbw b ${bowler.name}"
                        "stumped" -> "st ${fielder.name} b ${bowler.name}"
                        else -> "run out (${fielder.name})"
                    }
                    val creditBowler = dismissType != "run out"
                    val dismissal = MatchDismissal(
                        type = dismissType,
                        bowlerId = if (creditBowler) bowler.id else null,
                        bowlerName = if (creditBowler) bowler.name else null,
                        fielderId = fielder.id,
                        fielderName = fielder.name,
                        text = dismissText
                    )
                    batStats[strikerIdx] = bp.copy(
                        balls = bp.balls + 1,
                        isOut = true,
                        dismissalText = dismissText,
                        dismissal = dismissal,
                        ppBalls = bp.ppBalls + if (phase == "pp") 1 else 0,
                        ppOuts = bp.ppOuts + if (phase == "pp") 1 else 0,
                        moBalls = bp.moBalls + if (phase == "mo") 1 else 0,
                        moOuts = bp.moOuts + if (phase == "mo") 1 else 0,
                        doBalls = bp.doBalls + if (phase == "do") 1 else 0,
                        doOuts = bp.doOuts + if (phase == "do") 1 else 0
                    )
                    bowlMap[bowler.id] = bw.copy(
                        ballsBowled = bw.ballsBowled + 1,
                        wickets = bw.wickets + if (creditBowler) 1 else 0,
                        ppBalls = bw.ppBalls + if (phase == "pp") 1 else 0,
                        ppWickets = bw.ppWickets + if (phase == "pp" && creditBowler) 1 else 0,
                        moBalls = bw.moBalls + if (phase == "mo") 1 else 0,
                        moWickets = bw.moWickets + if (phase == "mo" && creditBowler) 1 else 0,
                        doBalls = bw.doBalls + if (phase == "do") 1 else 0,
                        doWickets = bw.doWickets + if (phase == "do" && creditBowler) 1 else 0
                    )
                    fow.add("$score-$wickets (${strikerPlayer.name}, ${CoreUtils.formatOvers(legalBalls)})")
                    recentBalls.add("W")
                    if (recentBalls.size > 18) recentBalls.removeAt(0)

                    if (nextBatterIdx < safeBatXI.size) {
                        strikerIdx = nextBatterIdx++
                    } else {
                        break
                    }
                } else {
                    val baseRpo = fmtMod.runRate * phaseAggression * styleBoost * chaseMod * (1.0 + skillDiff * 0.45)
                    val baseExpRuns = (baseRpo / 3.0).coerceIn(0.35, 2.2)
                    val powerBonus = if (strikerPlayer.isPowerHitter || strikerPlayer.isFinisher) 0.04 else 0.0
                    val sixProb = (if (format == Format.SHIELD) 0.008 else 0.038 * baseExpRuns + powerBonus).coerceIn(0.003, 0.20)
                    val fourProb = (if (format == Format.SHIELD) 0.065 else 0.115 * baseExpRuns).coerceIn(0.03, 0.28)
                    val twoProb = (0.09 * baseExpRuns).coerceIn(0.04, 0.18)
                    val oneProb = (0.34 + (if (format == Format.SHIELD) -0.10 else 0.05)).coerceIn(0.18, 0.46)

                    val rRoll = random.nextDouble()
                    val runs = when {
                        rRoll < sixProb -> 6
                        rRoll < sixProb + fourProb -> 4
                        rRoll < sixProb + fourProb + twoProb -> 2
                        rRoll < sixProb + fourProb + twoProb + oneProb -> 1
                        else -> 0
                    }

                    score += runs
                    overRunsConceded += runs
                    batStats[strikerIdx] = bp.copy(
                        runs = bp.runs + runs,
                        balls = bp.balls + 1,
                        fours = bp.fours + if (runs == 4) 1 else 0,
                        sixes = bp.sixes + if (runs == 6) 1 else 0,
                        ppRuns = bp.ppRuns + if (phase == "pp") runs else 0,
                        ppBalls = bp.ppBalls + if (phase == "pp") 1 else 0,
                        moRuns = bp.moRuns + if (phase == "mo") runs else 0,
                        moBalls = bp.moBalls + if (phase == "mo") 1 else 0,
                        doRuns = bp.doRuns + if (phase == "do") runs else 0,
                        doBalls = bp.doBalls + if (phase == "do") 1 else 0
                    )
                    bowlMap[bowler.id] = bw.copy(
                        ballsBowled = bw.ballsBowled + 1,
                        runsConceded = bw.runsConceded + runs,
                        ppBalls = bw.ppBalls + if (phase == "pp") 1 else 0,
                        ppRuns = bw.ppRuns + if (phase == "pp") runs else 0,
                        moBalls = bw.moBalls + if (phase == "mo") 1 else 0,
                        moRuns = bw.moRuns + if (phase == "mo") runs else 0,
                        doBalls = bw.doBalls + if (phase == "do") 1 else 0,
                        doRuns = bw.doRuns + if (phase == "do") runs else 0
                    )
                    recentBalls.add(if (runs == 0) "•" else runs.toString())
                    if (recentBalls.size > 18) recentBalls.removeAt(0)

                    if (runs % 2 == 1) {
                        val tmp = strikerIdx
                        strikerIdx = nonStrikerIdx
                        nonStrikerIdx = tmp
                    }
                }
            }

            if (ballsThisOver == 6 && overRunsConceded == 0) {
                val bw = bowlMap[bowler.id]!!
                bowlMap[bowler.id] = bw.copy(maidens = bw.maidens + 1)
            }

            // Rotate strike at end of over
            val tmp = strikerIdx
            strikerIdx = nonStrikerIdx
            nonStrikerIdx = tmp
        }

        val usedBatters = batStats.filter { it.balls > 0 || it.isOut || it.battingPosition <= 2 }
        val usedBowlers = bowlMap.values.filter { it.ballsBowled > 0 || it.wides > 0 }

        return Inning(
            teamId = battingTeamId,
            teamName = battingTeamName,
            score = score,
            wickets = min(10, wickets),
            balls = legalBalls,
            extras = extras,
            batting = usedBatters,
            bowling = usedBowlers,
            recentBalls = recentBalls,
            fallOfWickets = fow,
            target = target,
            dlsAdjusted = dlsAdjusted,
            scheduledOvers = oversLimit
        )
    }

    fun runLimitedOversMatchSimulation(
        fixture: MatchFixture,
        teamA: Team,
        teamB: Team,
        xiA: List<Player>,
        xiB: List<Player>,
        format: Format,
        season: Int,
        groundName: String = "National Stadium",
        pitchType: String = "Balanced Sporting Pitch",
        isWorldLeague: Boolean = false,
        random: Random = Random.Default
    ): MatchResult {
        val isKo = isKnockoutGroup(fixture.group)
        val rain = getMatchRainImpact(format, isKo, random)

        if (rain.status == "abandoned") {
            return MatchResult(
                matchNumber = fixture.matchNumber,
                format = format,
                season = season,
                teamAId = teamA.id,
                teamAName = teamA.name,
                teamBId = teamB.id,
                teamBName = teamB.name,
                resultText = "Match Abandoned (Rain - No Result)",
                summary = rain.note ?: "No Result",
                groundName = groundName,
                pitchType = pitchType,
                date = fixture.date,
                group = fixture.group,
                isAbandoned = true,
                rainAffected = true,
                rainNote = rain.note,
                isWorldLeague = isWorldLeague
            )
        }

        val overs = rain.oversPerInning
        val tossWinner = if (random.nextBoolean()) teamA else teamB
        val tossDecision = if (random.nextBoolean()) "BAT" else "BOWL"
        val firstTeam = if ((tossWinner.id == teamA.id && tossDecision == "BAT") || (tossWinner.id == teamB.id && tossDecision == "BOWL")) teamA else teamB
        val secondTeam = if (firstTeam.id == teamA.id) teamB else teamA
        val firstXI = if (firstTeam.id == teamA.id) xiA else xiB
        val secondXI = if (secondTeam.id == teamA.id) xiA else xiB

        val inn1 = simulateInning(firstTeam.id, firstTeam.name, firstXI, secondXI, format, overs, pitchType, inningsNumber = 1, random = random)
        val target = if (rain.isRainAffected) {
            calculateDlsTarget(inn1.score, rain.originalOvers.coerceAtLeast(overs), overs)
        } else {
            inn1.score + 1
        }
        val inn2 = simulateInning(secondTeam.id, secondTeam.name, secondXI, firstXI, format, overs, pitchType, target = target, dlsAdjusted = rain.isRainAffected, inningsNumber = 2, random = random)

        var winnerId: String? = null
        var winnerName: String? = null
        var loserId: String? = null
        var resultText: String
        var isSuperOver = false
        var superOverSummary: String? = null

        when {
            inn2.score >= target -> {
                winnerId = secondTeam.id
                winnerName = secondTeam.name
                loserId = firstTeam.id
                val wktsLeft = (10 - inn2.wickets).coerceAtLeast(1)
                resultText = "${secondTeam.name} won by $wktsLeft wicket${if (wktsLeft == 1) "" else "s"}" +
                    if (rain.isRainAffected) " (DLS)" else ""
            }
            inn2.score < target - 1 -> {
                winnerId = firstTeam.id
                winnerName = firstTeam.name
                loserId = secondTeam.id
                val margin = (target - 1) - inn2.score
                resultText = "${firstTeam.name} won by $margin run${if (margin == 1) "" else "s"}" +
                    if (rain.isRainAffected) " (DLS)" else ""
            }
            else -> {
                // Tie -> Super Over shootout
                isSuperOver = true
                val so1 = simulateInning(secondTeam.id, secondTeam.name, secondXI.take(3), firstXI.take(2), Format.T10, 1, pitchType, random = random)
                val so2 = simulateInning(firstTeam.id, firstTeam.name, firstXI.take(3), secondXI.take(2), Format.T10, 1, pitchType, target = so1.score + 1, random = random)
                if (so2.score >= so1.score + 1) {
                    winnerId = firstTeam.id
                    winnerName = firstTeam.name
                    loserId = secondTeam.id
                } else {
                    winnerId = secondTeam.id
                    winnerName = secondTeam.name
                    loserId = firstTeam.id
                }
                superOverSummary = "SO: ${secondTeam.name} ${so1.score}/${so1.wickets} vs ${firstTeam.name} ${so2.score}/${so2.wickets}"
                resultText = "$winnerName won via Super Over ($superOverSummary)"
            }
        }

        val innings = listOf(inn1, inn2)
        val (motm, scores) = AwardUtils.getPlayerOfTheMatch(innings, format, teamA.id, teamA.name, teamB.id, teamB.name, winnerId)
        val summary = "${inn1.teamName} ${inn1.score}/${inn1.wickets} (${CoreUtils.formatOvers(inn1.balls)}) | ${inn2.teamName} ${inn2.score}/${inn2.wickets} (${CoreUtils.formatOvers(inn2.balls)})"

        return MatchResult(
            matchNumber = fixture.matchNumber,
            format = format,
            season = season,
            teamAId = teamA.id,
            teamAName = teamA.name,
            teamBId = teamB.id,
            teamBName = teamB.name,
            innings = innings,
            winnerId = winnerId,
            winnerName = winnerName,
            loserId = loserId,
            resultText = resultText,
            summary = summary,
            groundName = groundName,
            pitchType = pitchType,
            tossWinnerId = tossWinner.id,
            tossDecision = tossDecision,
            date = fixture.date,
            group = fixture.group,
            manOfTheMatch = motm,
            isSuperOver = isSuperOver,
            superOverSummary = superOverSummary,
            rainAffected = rain.isRainAffected,
            rainNote = rain.note,
            isWorldLeague = isWorldLeague,
            playerMatchScores = scores
        )
    }

    fun runFirstClassMatchSimulation(
        fixture: MatchFixture,
        teamA: Team,
        teamB: Team,
        xiA: List<Player>,
        xiB: List<Player>,
        season: Int,
        standings: List<Standing> = emptyList(),
        groundName: String = "Lord's Heritage Ground",
        pitchType: String = "Cracked Worn Surface",
        random: Random = Random.Default
    ): MatchResult {
        val oversPerInn = 90
        val inn1 = simulateInning(teamA.id, teamA.name, xiA, xiB, Format.SHIELD, oversPerInn, pitchType, inningsNumber = 1, random = random)
        val inn2 = simulateInning(teamB.id, teamB.name, xiB, xiA, Format.SHIELD, oversPerInn, pitchType, inningsNumber = 2, random = random)
        val inn3 = simulateInning(teamA.id, teamA.name, xiA, xiB, Format.SHIELD, oversPerInn, pitchType, inningsNumber = 3, random = random)
        val totalA = inn1.score + inn3.score
        val targetB = (totalA - inn2.score) + 1
        val inn4 = if (targetB > 0) {
            simulateInning(teamB.id, teamB.name, xiB, xiA, Format.SHIELD, 75, pitchType, target = targetB, inningsNumber = 4, random = random)
        } else {
            Inning(teamB.id, teamB.name, score = 0, wickets = 0, balls = 0)
        }
        val totalB = inn2.score + inn4.score
        val isKo = isKnockoutGroup(fixture.group)

        var winnerId: String? = null
        var winnerName: String? = null
        var loserId: String? = null
        val resultText: String

        when {
            targetB <= 0 -> {
                winnerId = teamB.id; winnerName = teamB.name; loserId = teamA.id
                resultText = "${teamB.name} won by an innings and ${inn2.score - totalA} runs"
            }
            totalB >= totalA + 1 -> {
                winnerId = teamB.id; winnerName = teamB.name; loserId = teamA.id
                resultText = "${teamB.name} won by ${(10 - inn4.wickets).coerceAtLeast(1)} wickets"
            }
            inn4.wickets >= 10 && totalA > totalB -> {
                winnerId = teamA.id; winnerName = teamA.name; loserId = teamB.id
                resultText = "${teamA.name} won by ${totalA - totalB} runs"
            }
            isKo -> {
                // Knockout draw tiebreak: higher standings seed advances
                val rankA = standings.indexOfFirst { it.teamId == teamA.id }.let { if (it == -1) 99 else it }
                val rankB = standings.indexOfFirst { it.teamId == teamB.id }.let { if (it == -1) 99 else it }
                val winner = if (rankA <= rankB) teamA else teamB
                val loser = if (winner.id == teamA.id) teamB else teamA
                winnerId = winner.id; winnerName = winner.name; loserId = loser.id
                resultText = "Match Drawn — ${winner.name} advance (higher standings seed)"
            }
            else -> {
                resultText = "Match Drawn (${teamA.name} $totalA vs ${teamB.name} $totalB)"
            }
        }

        val innings = listOf(inn1, inn2, inn3, inn4)
        val (motm, scores) = AwardUtils.getPlayerOfTheMatch(innings, Format.SHIELD, teamA.id, teamA.name, teamB.id, teamB.name, winnerId)
        val summary = "${teamA.name} ${inn1.score} & ${inn3.score} | ${teamB.name} ${inn2.score} & ${inn4.score}"

        return MatchResult(
            matchNumber = fixture.matchNumber,
            format = Format.SHIELD,
            season = season,
            teamAId = teamA.id,
            teamAName = teamA.name,
            teamBId = teamB.id,
            teamBName = teamB.name,
            innings = innings,
            winnerId = winnerId,
            winnerName = winnerName,
            loserId = loserId,
            resultText = resultText,
            summary = summary,
            groundName = groundName,
            pitchType = pitchType,
            date = fixture.date,
            group = fixture.group,
            manOfTheMatch = motm,
            playerMatchScores = scores
        )
    }

    fun resolveTeamXI(save: CareerSaveData, team: Team, format: Format): List<Player> {
        val byId = save.allPlayers.associateBy { it.id }
        val savedIds = save.playingXIs[team.id].orEmpty()
        val fromSaved = savedIds.mapNotNull { byId[it] }
        if (fromSaved.size >= 11) return fromSaved.take(11)
        val presetIds = LineupManager.generateFormatPresets(team.squad, format).lu1
        val fromPreset = presetIds.mapNotNull { byId[it] }
        return if (fromPreset.size >= 11) fromPreset.take(11) else team.squad.take(11)
    }

    fun runSimulationForCurrentFormat(
        save: CareerSaveData,
        fixture: MatchFixture,
        random: Random = Random.Default
    ): MatchResult? {
        val format = save.currentFormat
        val teamA = save.teams.firstOrNull { it.id == fixture.teamAId } ?: return null
        val teamB = save.teams.firstOrNull { it.id == fixture.teamBId } ?: return null
        val xiA = resolveTeamXI(save, teamA, format)
        val xiB = resolveTeamXI(save, teamB, format)
        val ground = InitialData.GROUNDS.random(random)
        return if (format == Format.SHIELD) {
            runFirstClassMatchSimulation(fixture, teamA, teamB, xiA, xiB, save.currentSeason, save.standings[format.name].orEmpty(), ground.name, ground.pitch, random)
        } else {
            runLimitedOversMatchSimulation(fixture, teamA, teamB, xiA, xiB, format, save.currentSeason, ground.name, ground.pitch, random = random)
        }
    }

    /**
     * Applies a completed MatchResult to CareerSaveData: player stats (with phase/position splits),
     * standings, records, happiness, appearances, dynamic news, rivalry news, and knockout resolution.
     */
    fun updateStatsFromMatch(save: CareerSaveData, match: MatchResult): CareerSaveData {
        val fmtKey = match.format.name
        val playersById = save.allPlayers.associateBy { it.id }.toMutableMap()
        val playedIds = mutableSetOf<String>()
        val appearances = save.seasonAppearances.toMutableMap()

        if (!match.isAbandoned) {
            for (inn in match.innings) {
                for (bp in inn.batting) {
                    val p = playersById[bp.playerId] ?: continue
                    playedIds.add(p.id)
                    val cur = p.stats[match.format] ?: PlayerStats()
                    val posMap = cur.positionStats.toMutableMap()
                    val pos = bp.battingPosition.coerceIn(1, 11)
                    val curPos = posMap[pos] ?: PositionStat()
                    posMap[pos] = curPos.copy(
                        innings = curPos.innings + 1,
                        runs = curPos.runs + bp.runs,
                        balls = curPos.balls + bp.balls,
                        dismissals = curPos.dismissals + if (bp.isOut) 1 else 0,
                        thirties = curPos.thirties + if (bp.runs in 30..49) 1 else 0,
                        fifties = curPos.fifties + if (bp.runs in 50..99) 1 else 0,
                        hundreds = curPos.hundreds + if (bp.runs >= 100) 1 else 0
                    )
                    val totalRuns = cur.runs + bp.runs
                    val totalBalls = cur.ballsFaced + bp.balls
                    val totalOuts = cur.dismissals + if (bp.isOut) 1 else 0
                    val phaseBat = cur.phaseStats.batting
                    val nextPhase = cur.phaseStats.copy(
                        batting = phaseBat.copy(
                            pp = PhaseBattingSplit(phaseBat.pp.runs + bp.ppRuns, phaseBat.pp.balls + bp.ppBalls, phaseBat.pp.dismissals + bp.ppOuts),
                            mo = PhaseBattingSplit(phaseBat.mo.runs + bp.moRuns, phaseBat.mo.balls + bp.moBalls, phaseBat.mo.dismissals + bp.moOuts),
                            doOver = PhaseBattingSplit(phaseBat.doOver.runs + bp.doRuns, phaseBat.doOver.balls + bp.doBalls, phaseBat.doOver.dismissals + bp.doOuts)
                        )
                    )
                    val nextStat = cur.copy(
                        inningsBatting = cur.inningsBatting + 1,
                        runs = totalRuns,
                        highestScore = max(cur.highestScore, bp.runs),
                        ballsFaced = totalBalls,
                        dismissals = totalOuts,
                        average = if (totalOuts > 0) CoreUtils.round2(totalRuns.toDouble() / totalOuts) else totalRuns.toDouble(),
                        strikeRate = if (totalBalls > 0) CoreUtils.round2((totalRuns.toDouble() / totalBalls) * 100.0) else 0.0,
                        thirties = cur.thirties + if (bp.runs in 30..49) 1 else 0,
                        fifties = cur.fifties + if (bp.runs in 50..99) 1 else 0,
                        hundreds = cur.hundreds + if (bp.runs >= 100) 1 else 0,
                        fours = cur.fours + bp.fours,
                        sixes = cur.sixes + bp.sixes,
                        phaseStats = nextPhase,
                        positionStats = posMap
                    )
                    playersById[p.id] = p.copy(stats = p.stats + (match.format to nextStat))

                    // Credit fielder catch / run out
                    val fId = bp.dismissal?.fielderId
                    if (bp.isOut && !fId.isNullOrBlank()) {
                        playersById[fId]?.let { fielder ->
                            val fs = fielder.stats[match.format] ?: PlayerStats()
                            val updatedFs = if (bp.dismissal.type == "run out") fs.copy(runOuts = fs.runOuts + 1) else fs.copy(catches = fs.catches + 1)
                            playersById[fId] = fielder.copy(stats = fielder.stats + (match.format to updatedFs))
                        }
                    }
                }

                for (bw in inn.bowling) {
                    val p = playersById[bw.playerId] ?: continue
                    playedIds.add(p.id)
                    val cur = p.stats[match.format] ?: PlayerStats()
                    val totalWkts = cur.wickets + bw.wickets
                    val totalRunsConc = cur.runsConceded + bw.runsConceded
                    val totalBallsBowl = cur.ballsBowled + bw.ballsBowled
                    val fig = if (bw.wickets > 0) "${bw.wickets}/${bw.runsConceded}" else "-"
                    val isBetterBest = CareerEngines.compareBestBowlingFigures(fig, cur.bestBowling)
                    val phaseBowl = cur.phaseStats.bowling
                    val nextPhase = cur.phaseStats.copy(
                        bowling = phaseBowl.copy(
                            pp = PhaseBowlingSplit(phaseBowl.pp.wickets + bw.ppWickets, phaseBowl.pp.runsConceded + bw.ppRuns, phaseBowl.pp.ballsBowled + bw.ppBalls),
                            mo = PhaseBowlingSplit(phaseBowl.mo.wickets + bw.moWickets, phaseBowl.mo.runsConceded + bw.moRuns, phaseBowl.mo.ballsBowled + bw.moBalls),
                            doOver = PhaseBowlingSplit(phaseBowl.doOver.wickets + bw.doWickets, phaseBowl.doOver.runsConceded + bw.doRuns, phaseBowl.doOver.ballsBowled + bw.doBalls)
                        )
                    )
                    val nextStat = cur.copy(
                        inningsBowling = cur.inningsBowling + 1,
                        wickets = totalWkts,
                        runsConceded = totalRunsConc,
                        ballsBowled = totalBallsBowl,
                        economy = if (totalBallsBowl > 0) CoreUtils.round2(totalRunsConc / (totalBallsBowl / 6.0)) else 0.0,
                        bowlingAverage = if (totalWkts > 0) CoreUtils.round2(totalRunsConc.toDouble() / totalWkts) else 0.0,
                        bestBowling = if (isBetterBest) fig else cur.bestBowling,
                        bestBowlingWickets = if (isBetterBest) bw.wickets else cur.bestBowlingWickets,
                        bestBowlingRuns = if (isBetterBest) bw.runsConceded else cur.bestBowlingRuns,
                        threeWicketHauls = cur.threeWicketHauls + if (bw.wickets in 3..4) 1 else 0,
                        fiveWicketHauls = cur.fiveWicketHauls + if (bw.wickets >= 5) 1 else 0,
                        phaseStats = nextPhase
                    )
                    playersById[p.id] = p.copy(stats = p.stats + (match.format to nextStat))
                }
            }

            // Increment matches & POTM & appearances
            for (pid in playedIds) {
                val p = playersById[pid] ?: continue
                val cur = p.stats[match.format] ?: PlayerStats()
                val isMotm = match.manOfTheMatch?.playerId == pid
                playersById[pid] = p.copy(
                    stats = p.stats + (match.format to cur.copy(
                        matches = cur.matches + 1,
                        manOfTheMatchAwards = cur.manOfTheMatchAwards + if (isMotm) 1 else 0
                    ))
                )
                appearances[pid] = (appearances[pid] ?: 0) + 1
            }

            // Update happiness for participating teams
            val activeTeams = save.teams.filter { it.id == match.teamAId || it.id == match.teamBId }
            for (team in activeTeams) {
                val won = match.winnerId == team.id
                val teamAvgOvr = if (team.squad.isEmpty()) 72.0 else team.squad.map { MarketRules.getPlayerOvr(it) }.average()
                for (sq in team.squad) {
                    val p = playersById[sq.id] ?: continue
                    val played = sq.id in playedIds
                    val perf = match.playerMatchScores[sq.id] ?: 0.0
                    val starter = MarketRules.getPlayerOvr(p) >= teamAvgOvr - 2
                    playersById[sq.id] = CareerEngines.updateHappinessAfterMatch(p, played, won, perf, starter)
                }
            }
        }

        // Update Standings (only for Round-Robin group stage)
        val curStandings = save.standings[fmtKey]?.toMutableList()
            ?: save.teams.map { Standing(it.id, it.name) }.toMutableList()

        if (!isKnockoutGroup(match.group)) {
            val scoreA = match.innings.filter { it.teamId == match.teamAId }.sumOf { it.score }
            val scoreB = match.innings.filter { it.teamId == match.teamBId }.sumOf { it.score }
            fun updateRow(teamId: String, teamName: String, rf: Int, ra: Int) {
                val idx = curStandings.indexOfFirst { it.teamId == teamId }
                val row = if (idx >= 0) curStandings[idx] else Standing(teamId, teamName)
                val won = match.winnerId == teamId
                val drawn = match.winnerId == null
                val lost = !drawn && !won
                val ptsAdd = when {
                    match.isAbandoned -> 1
                    won -> if (match.format == Format.SHIELD) 6 else 2
                    drawn -> if (match.format == Format.SHIELD) 2 else 1
                    else -> 0
                }
                val newRf = row.runsFor + rf
                val newRa = row.runsAgainst + ra
                val newPlayed = row.played + 1
                val approxNrr = if (newPlayed > 0 && match.format.overs > 0) {
                    CoreUtils.round2((newRf - newRa).toDouble() / (newPlayed * match.format.overs))
                } else 0.0
                val updated = row.copy(
                    played = newPlayed,
                    won = row.won + if (won) 1 else 0,
                    lost = row.lost + if (lost) 1 else 0,
                    drawn = row.drawn + if (drawn) 1 else 0,
                    points = row.points + ptsAdd,
                    runsFor = newRf,
                    runsAgainst = newRa,
                    netRunRate = approxNrr
                )
                if (idx >= 0) curStandings[idx] = updated else curStandings.add(updated)
            }
            updateRow(match.teamAId, match.teamAName, scoreA, scoreB)
            updateRow(match.teamBId, match.teamBName, scoreB, scoreA)
            curStandings.sortWith(compareByDescending<Standing> { it.points }.thenByDescending { it.netRunRate }.thenByDescending { it.won })
        }

        // Sync team squads with updated players
        val updatedPlayers = save.allPlayers.map { playersById[it.id] ?: it }
        val updatedTeams = save.teams.map { t -> t.copy(squad = t.squad.map { playersById[it.id] ?: it }) }

        // Resolve knockout fixtures automatically when round-robin finishes
        val nextScheduleList = save.schedule[fmtKey]?.toMutableList() ?: mutableListOf()
        val prevIdx = save.currentMatchIndex[fmtKey] ?: 0
        val matchedFixtureIdx = nextScheduleList.indexOfFirst { it.matchNumber == match.matchNumber }
        val nextIdx = if (matchedFixtureIdx >= 0) {
            maxOf(prevIdx, matchedFixtureIdx + 1).coerceAtMost(nextScheduleList.size)
        } else {
            (prevIdx + 1).coerceAtMost(nextScheduleList.size)
        }
        if (nextScheduleList.isNotEmpty() && curStandings.size >= 4) {
            val sf1Idx = nextScheduleList.indexOfFirst { it.matchNumber == "SF1" }
            val sf2Idx = nextScheduleList.indexOfFirst { it.matchNumber == "SF2" }
            val finalIdx = nextScheduleList.indexOfFirst { it.matchNumber == "Final" }
            if (sf1Idx >= 0 && nextScheduleList[sf1Idx].teamAId.isBlank() && nextIdx >= sf1Idx) {
                nextScheduleList[sf1Idx] = nextScheduleList[sf1Idx].copy(
                    teamA = curStandings[0].teamName, teamAId = curStandings[0].teamId,
                    teamB = curStandings[3].teamName, teamBId = curStandings[3].teamId
                )
            }
            if (sf2Idx >= 0 && nextScheduleList[sf2Idx].teamAId.isBlank() && nextIdx >= sf2Idx) {
                nextScheduleList[sf2Idx] = nextScheduleList[sf2Idx].copy(
                    teamA = curStandings[1].teamName, teamAId = curStandings[1].teamId,
                    teamB = curStandings[2].teamName, teamBId = curStandings[2].teamId
                )
            }
            if (finalIdx >= 0 && match.matchNumber in listOf("SF1", "SF2") && match.winnerId != null) {
                val f = nextScheduleList[finalIdx]
                nextScheduleList[finalIdx] = if (match.matchNumber == "SF1") {
                    f.copy(teamA = match.winnerName.orEmpty(), teamAId = match.winnerId)
                } else {
                    f.copy(teamB = match.winnerName.orEmpty(), teamBId = match.winnerId)
                }
            }
        }

        // Records, dynamic news, rivalry news
        val nextRecords = CareerEngines.updateRecordsWithMatchResult(save.records, match)
        val (dynNews, nextMilestones) = DynamicNewsEngine.evaluateDynamicNews(
            match, updatedPlayers, save.matchHistory, save.registeredMilestones
        )
        val rivalryNews = RivalryEngine.generateRivalryNewsAndTrolls(match)
        val updatedNews = (rivalryNews + dynNews + save.news).take(120)

        val fmtResults = (save.matchResults[fmtKey].orEmpty() + match)
        val nextHistory = (listOf(match) + save.matchHistory).take(250)

        val partialSave = save.copy(
            teams = updatedTeams,
            allPlayers = updatedPlayers,
            schedule = save.schedule + (fmtKey to nextScheduleList),
            currentMatchIndex = save.currentMatchIndex + (fmtKey to nextIdx),
            standings = save.standings + (fmtKey to curStandings),
            matchResults = save.matchResults + (fmtKey to fmtResults),
            matchHistory = nextHistory,
            records = nextRecords,
            news = updatedNews,
            registeredMilestones = nextMilestones,
            seasonAppearances = appearances
        )
        val nextSike = SocialEngine.processMatchSikeShareUpdate(match, partialSave)
        return partialSave.copy(sikeShareData = nextSike)
    }

    /** Convenience helper: simulate the next scheduled fixture for the active format. */
    fun simulateNextMatch(save: CareerSaveData, random: Random = Random.Default): Pair<CareerSaveData, MatchResult?> {
        val fmtKey = save.currentFormat.name
        val fixtures = save.schedule[fmtKey].orEmpty()
        val idx = save.currentMatchIndex[fmtKey] ?: 0
        val fixture = fixtures.getOrNull(idx) ?: return save to null
        val result = runSimulationForCurrentFormat(save, fixture, random) ?: return save to null
        return updateStatsFromMatch(save, result) to result
    }
}
