package com.example.engine

import com.example.data.FieldPreset
import com.example.data.FieldingPresets
import com.example.model.BattingPerformance
import com.example.model.BowlingPerformance
import com.example.model.Format
import com.example.model.Inning
import com.example.model.MatchDismissal
import com.example.model.MatchFixture
import com.example.model.MatchResult
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.Team
import kotlin.math.max
import kotlin.random.Random

/**
 * Stateful ball-by-ball Live Match Engine supporting walkout/toss, fielding presets,
 * batting/bowling tactics, bowler rotation, DRS ball-tracking reviews, auto-over,
 * innings break, fast-sim completion, and final MatchResult packaging.
 */
data class LiveCommentaryItem(
    val id: String,
    val overLabel: String,
    val badge: String, // 0, 1, 2, 3, 4, 6, W, WD, NB, INFO, DLS
    val text: String,
    val speedKph: Int = 0,
    val shotName: String = ""
)

data class LiveOverRecord(
    val overNumber: Int,
    val bowlerName: String,
    val runs: Int,
    val wickets: Int,
    val scoreAtEnd: Int,
    val wicketsAtEnd: Int,
    val balls: List<String>
)

data class LiveMatchState(
    val fixture: MatchFixture,
    val format: Format,
    val season: Int,
    val groundName: String,
    val pitchType: String,
    val oversLimit: Int,
    val originalOversLimit: Int = oversLimit,
    val isDlsActive: Boolean = false,
    val rainDelayCount: Int = 0,
    val dlsParScore: Int? = null,
    val dlsNote: String = "",
    val teamA: Team,
    val teamB: Team,
    val xiA: List<Player>,
    val xiB: List<Player>,
    val tossWinnerId: String,
    val tossDecision: String, // BAT or BOWL
    val stage: String = "WALKOUT", // WALKOUT, LIVE, INNINGS_BREAK, COMPLETED
    val inningsNumber: Int = 1,
    val firstInnings: Inning? = null,
    val battingTeamId: String,
    val battingTeamName: String,
    val bowlingTeamId: String,
    val bowlingTeamName: String,
    val battingXI: List<Player>,
    val bowlingXI: List<Player>,
    val battingCards: Map<String, BattingPerformance> = emptyMap(),
    val bowlingCards: Map<String, BowlingPerformance> = emptyMap(),
    val score: Int = 0,
    val wickets: Int = 0,
    val ballsBowled: Int = 0,
    val extras: Int = 0,
    val target: Int? = null,
    val strikerId: String,
    val nonStrikerId: String,
    val nextBatterIdx: Int = 2,
    val bowlerId: String,
    val lastBowlerId: String? = null,
    val oversByBowler: Map<String, Int> = emptyMap(),
    val currentOverRuns: Int = 0,
    val currentOverBalls: Int = 0,
    val currentOverWickets: Int = 0,
    val currentOverBallLabels: List<String> = emptyList(),
    val overHistory: List<LiveOverRecord> = emptyList(),
    val currentPartnershipRuns: Int = 0,
    val currentPartnershipBalls: Int = 0,
    val isExploitingWeakness: Boolean = false,
    val recentBalls: List<String> = emptyList(),
    val fallOfWickets: List<String> = emptyList(),
    val commentary: List<LiveCommentaryItem> = emptyList(),
    val wagonShots: List<WagonWheelShot> = emptyList(),
    val lastShot: WagonWheelShot? = null,
    val lastShotName: String = "",
    val lastShotCategory: ShotCategory = ShotCategory.GROUND,
    val lastEventBadge: String = "",
    val lastSpeedKph: Int = 0,
    val spriteAction: String = "IDLE", // IDLE, RUN, ATTACK, WICKET, FOUR, SIX
    val umpireSignal: UmpireSignal = UmpireSignal.IDLE,
    val isFreeHit: Boolean = false,
    val battingIntent: BattingIntent = BattingIntent.ROTATE,
    val bowlingLength: BowlingLength = BowlingLength.GOOD,
    val bowlingLine: BowlingLine = BowlingLine.OFF,
    val activeFieldPreset: FieldPreset = FieldingPresets.ALL.first(),
    val userDrsRemaining: Int = 2,
    val activeDrs: DrsReviewData? = null,
    val lastWicketPendingReview: Boolean = false,
    val lastAppealNotOut: Boolean = false,
    val lastDismissedBatterId: String? = null,
    val lastDismissalBowlerId: String? = null,
    val lastDismissalType: String = "caught",
    val celebrationText: String? = null,
    val finalizedResult: MatchResult? = null
) {
    val striker: Player? get() = battingXI.firstOrNull { it.id == strikerId }
    val nonStriker: Player? get() = battingXI.firstOrNull { it.id == nonStrikerId }
    val currentBowler: Player? get() = bowlingXI.firstOrNull { it.id == bowlerId }
    val totalBalls: Int get() = oversLimit * 6
    val phaseLabel: String get() = BroadcastEngine.formatMatchPhase(format, ballsBowled, oversLimit)
    val crr: Double get() = if (ballsBowled > 0) CoreUtils.round2(score / (ballsBowled / 6.0)) else 0.0
    val rrr: Double get() {
        val t = target ?: return 0.0
        val left = (totalBalls - ballsBowled).coerceAtLeast(1)
        return CoreUtils.round2(((t - score).coerceAtLeast(0)) / (left / 6.0))
    }
    val winProbBatting: Int get() = BroadcastEngine.calculateWinProbability(inningsNumber, score, wickets, ballsBowled, totalBalls, target)
    val pitchWearPct: Int get() {
        val innProg = if (totalBalls > 0) ballsBowled.toFloat() / totalBalls else 0f
        val base = if (inningsNumber == 2) 48 else 12
        return (base + (innProg * 38f).toInt()).coerceIn(5, 95)
    }
    val dewFactorPct: Int get() = if (inningsNumber == 2) (35 + (ballsBowled * 30 / totalBalls.coerceAtLeast(1))).coerceIn(0, 85) else 10
    val paceBounceRating: Int get() = when {
        pitchType.contains("Green", true) || pitchType.contains("Bouncy", true) -> 84
        pitchType.contains("Dusty", true) || pitchType.contains("Spin", true) -> 42
        else -> 66
    }
    val seamSwingRating: Int get() = when {
        pitchType.contains("Green", true) -> 88
        pitchType.contains("Flat", true) || pitchType.contains("Batting", true) -> 38
        pitchType.contains("Dusty", true) -> 34
        else -> 62
    }
    val spinTurnRating: Int get() = when {
        pitchType.contains("Dusty", true) || pitchType.contains("Spin", true) -> 89
        pitchType.contains("Green", true) -> 35
        else -> (52 + pitchWearPct / 4).coerceIn(30, 92)
    }
    val battingEaseRating: Int get() = when {
        pitchType.contains("Flat", true) || pitchType.contains("Batting", true) -> 88
        pitchType.contains("Green", true) -> 52
        pitchType.contains("Dusty", true) -> 58
        else -> (72 - pitchWearPct / 6).coerceIn(35, 90)
    }
}

object LiveMatchController {

    private fun bowlerOverCap(format: Format, oversLimit: Int): Int = when (format) {
        Format.SHIELD -> 999
        else -> max(1, (oversLimit / 5.0).toInt().coerceAtLeast(1))
    }

    private fun pickOpeningBowler(bowlingXI: List<Player>): Player {
        return bowlingXI.filter {
            it.role == PlayerRole.FAST_BOWLER || it.role == PlayerRole.SPIN_BOWLER || it.role == PlayerRole.ALL_ROUNDER
        }.maxByOrNull { it.secondarySkill } ?: bowlingXI.first()
    }

    fun startMatch(
        fixture: MatchFixture,
        format: Format,
        season: Int,
        teamA: Team,
        teamB: Team,
        xiA: List<Player>,
        xiB: List<Player>,
        groundName: String,
        pitchType: String,
        random: Random = Random.Default
    ): LiveMatchState {
        val safeA = xiA.ifEmpty { teamA.squad.take(11) }
        val safeB = xiB.ifEmpty { teamB.squad.take(11) }
        val overs = if (format == Format.SHIELD) 50 else format.overs
        val tossWinner = if (random.nextBoolean()) teamA else teamB
        val tossLoser = if (tossWinner.id == teamA.id) teamB else teamA
        val decision = if (random.nextBoolean()) "BAT" else "BOWL"
        val batFirst = if ((tossWinner.id == teamA.id && decision == "BAT") || (tossWinner.id == teamB.id && decision == "BOWL")) teamA else teamB
        val bowlFirst = if (batFirst.id == teamA.id) teamB else teamA
        val batXI = if (batFirst.id == teamA.id) safeA else safeB
        val bowlXI = if (batFirst.id == teamA.id) safeB else safeA

        val opener1 = batXI.first()
        val opener2 = batXI.getOrElse(1) { opener1 }
        val bowler = pickOpeningBowler(bowlXI)
        val preset = MatchHelpers.getRecommendedPreset(format, 0, overs, FieldingPresets.ALL)

        val batCards = batXI.mapIndexed { idx, p ->
            p.id to BattingPerformance(p.id, p.name, battingPosition = idx + 1)
        }.toMap()
        val bowlCards = bowlXI.associate { p ->
            p.id to BowlingPerformance(p.id, p.name)
        }

        val tossMsg = BroadcastEngine.tossLine(tossWinner.name, tossLoser.name, decision.lowercase(), random)

        return LiveMatchState(
            fixture = fixture,
            format = format,
            season = season,
            groundName = groundName,
            pitchType = pitchType,
            oversLimit = overs,
            teamA = teamA,
            teamB = teamB,
            xiA = safeA,
            xiB = safeB,
            tossWinnerId = tossWinner.id,
            tossDecision = decision,
            stage = "WALKOUT",
            inningsNumber = 1,
            battingTeamId = batFirst.id,
            battingTeamName = batFirst.name,
            bowlingTeamId = bowlFirst.id,
            bowlingTeamName = bowlFirst.name,
            battingXI = batXI,
            bowlingXI = bowlXI,
            battingCards = batCards,
            bowlingCards = bowlCards,
            strikerId = opener1.id,
            nonStrikerId = opener2.id,
            nextBatterIdx = if (batXI.size > 2) 2 else batXI.size,
            bowlerId = bowler.id,
            activeFieldPreset = preset,
            commentary = listOf(
                LiveCommentaryItem("toss_0", "0.0", "INFO", tossMsg),
                LiveCommentaryItem("open_0", "0.0", "INFO", "${opener1.name} & ${opener2.name} walk to the crease. ${bowler.name} takes the new ball!")
            )
        )
    }

    fun enterLiveArena(state: LiveMatchState): LiveMatchState = state.copy(stage = "LIVE")

    fun startSecondInnings(state: LiveMatchState): LiveMatchState {
        val inn1 = state.firstInnings ?: buildCurrentInning(state)
        val nextBatTeam = if (state.battingTeamId == state.teamA.id) state.teamB else state.teamA
        val nextBowlTeam = if (nextBatTeam.id == state.teamA.id) state.teamB else state.teamA
        val nextBatXI = if (nextBatTeam.id == state.teamA.id) state.xiA else state.xiB
        val nextBowlXI = if (nextBatTeam.id == state.teamA.id) state.xiB else state.xiA
        val opener1 = nextBatXI.first()
        val opener2 = nextBatXI.getOrElse(1) { opener1 }
        val bowler = pickOpeningBowler(nextBowlXI)
        val inn1Overs = inn1.scheduledOvers ?: state.originalOversLimit
        val target = if (state.isDlsActive && inn1Overs > state.oversLimit) {
            DlsEngine.revisedTarget(inn1.score, inn1Overs, state.oversLimit, state.format)
        } else {
            inn1.score + 1
        }
        val initialPar = if (state.isDlsActive) {
            DlsEngine.parScore(target, 0, 0, state.oversLimit, state.originalOversLimit)
        } else null

        return state.copy(
            stage = "LIVE",
            inningsNumber = 2,
            firstInnings = inn1,
            battingTeamId = nextBatTeam.id,
            battingTeamName = nextBatTeam.name,
            bowlingTeamId = nextBowlTeam.id,
            bowlingTeamName = nextBowlTeam.name,
            battingXI = nextBatXI,
            bowlingXI = nextBowlXI,
            battingCards = nextBatXI.mapIndexed { idx, p -> p.id to BattingPerformance(p.id, p.name, battingPosition = idx + 1) }.toMap(),
            bowlingCards = nextBowlXI.associate { p -> p.id to BowlingPerformance(p.id, p.name) },
            score = 0,
            wickets = 0,
            ballsBowled = 0,
            extras = 0,
            target = target,
            dlsParScore = initialPar,
            strikerId = opener1.id,
            nonStrikerId = opener2.id,
            nextBatterIdx = if (nextBatXI.size > 2) 2 else nextBatXI.size,
            bowlerId = bowler.id,
            lastBowlerId = null,
            oversByBowler = emptyMap(),
            currentOverRuns = 0,
            currentOverBalls = 0,
            currentOverWickets = 0,
            currentOverBallLabels = emptyList(),
            overHistory = emptyList(),
            currentPartnershipRuns = 0,
            currentPartnershipBalls = 0,
            isExploitingWeakness = false,
            recentBalls = emptyList(),
            fallOfWickets = emptyList(),
            wagonShots = emptyList(),
            lastShot = null,
            lastShotName = "",
            lastEventBadge = "CHASE",
            spriteAction = "IDLE",
            umpireSignal = UmpireSignal.IDLE,
            isFreeHit = false,
            userDrsRemaining = 2,
            lastWicketPendingReview = false,
            lastAppealNotOut = false,
            celebrationText = if (state.isDlsActive) "DLS TARGET: $target" else "TARGET: $target",
            commentary = listOf(
                LiveCommentaryItem(
                    "inn2_start",
                    "0.0",
                    if (state.isDlsActive) "DLS" else "INFO",
                    "${nextBatTeam.name} need $target runs in ${state.oversLimit} overs to win${if (state.isDlsActive) " (DLS adjusted)" else ""}!"
                )
            ) + state.commentary.take(40)
        )
    }

    fun selectBowler(state: LiveMatchState, bowlerId: String): LiveMatchState {
        if (state.bowlingXI.none { it.id == bowlerId }) return state
        return state.copy(bowlerId = bowlerId)
    }

    fun setBattingIntent(state: LiveMatchState, intent: BattingIntent): LiveMatchState =
        state.copy(battingIntent = intent)

    fun setBowlingTactics(state: LiveMatchState, length: BowlingLength, line: BowlingLine): LiveMatchState =
        state.copy(bowlingLength = length, bowlingLine = line)

    fun setFieldPreset(state: LiveMatchState, preset: FieldPreset): LiveMatchState =
        state.copy(activeFieldPreset = preset)

    fun toggleExploitWeakness(state: LiveMatchState, enabled: Boolean): LiveMatchState =
        state.copy(isExploitingWeakness = enabled)

    fun triggerDrsReview(state: LiveMatchState, requestingTeam: String, random: Random = Random.Default): LiveMatchState {
        if (state.userDrsRemaining <= 0) return state
        val dismissedId = if (state.lastWicketPendingReview) state.lastDismissedBatterId else state.strikerId
        val batterName = dismissedId?.let { state.battingCards[it]?.playerName } ?: state.striker?.name ?: "Batter"
        val reviewType = if (state.lastWicketPendingReview) state.lastDismissalType else if (state.lastAppealNotOut) state.lastDismissalType else "lbw"
        val drs = MatchHelpers.generateDrsReview(
            requestingTeam = requestingTeam,
            batterName = batterName,
            dismissalType = reviewType,
            originalOut = state.lastWicketPendingReview,
            length = state.bowlingLength,
            line = state.bowlingLine,
            speedKph = state.lastSpeedKph.takeIf { it > 0 } ?: 138,
            random = random
        )
        return state.copy(
            userDrsRemaining = (state.userDrsRemaining - 1).coerceAtLeast(0),
            activeDrs = drs
        )
    }

    /**
     * Trigger a live Rain Delay & Duckworth-Lewis-Stern (DLS) overs reduction.
     */
    fun triggerRainDelayDls(state: LiveMatchState, oversLost: Int): LiveMatchState {
        if (state.stage == "COMPLETED" || oversLost <= 0) return state
        val minOvers = if (state.format == Format.T10) 4 else 5
        val currentOverDone = (state.ballsBowled + 5) / 6
        val minAllowed = max(minOvers, currentOverDone + 1)
        val newOvers = (state.oversLimit - oversLost).coerceAtLeast(minAllowed)
        if (newOvers >= state.oversLimit) return state

        val newDelayCount = state.rainDelayCount + 1
        val overLabel = CoreUtils.formatOvers(state.ballsBowled)

        if (state.inningsNumber == 2) {
            val inn1 = state.firstInnings
            val firstScore = inn1?.score ?: ((state.target ?: 1) - 1)
            val firstOvers = inn1?.scheduledOvers ?: state.originalOversLimit
            val revisedTarget = DlsEngine.revisedTarget(firstScore, firstOvers, newOvers, state.format)
            val par = DlsEngine.parScore(revisedTarget, state.ballsBowled, state.wickets, newOvers, state.originalOversLimit)
            val note = "DLS ACTIVE: $newOvers ov/side • Revised Target $revisedTarget (Par $par)"
            val updated = state.copy(
                oversLimit = newOvers,
                isDlsActive = true,
                rainDelayCount = newDelayCount,
                target = revisedTarget,
                dlsParScore = par,
                dlsNote = note,
                celebrationText = "DLS TARGET: $revisedTarget",
                commentary = listOf(
                    LiveCommentaryItem(
                        "dls_${newDelayCount}_${state.ballsBowled}",
                        overLabel,
                        "DLS",
                        "RAIN DELAY! $oversLost overs lost. Match reduced to $newOvers overs — ${state.battingTeamName} revised DLS target is $revisedTarget (Par score: $par)."
                    )
                ) + state.commentary.take(40)
            )
            return if (updated.score >= revisedTarget) finalizeMatch(updated) else updated
        } else {
            val note = "RAIN DELAY: Reduced to $newOvers ov/side (DLS applies in chase)"
            return state.copy(
                oversLimit = newOvers,
                isDlsActive = true,
                rainDelayCount = newDelayCount,
                dlsNote = note,
                celebrationText = "RAIN: $newOvers OVERS",
                commentary = listOf(
                    LiveCommentaryItem(
                        "dls_${newDelayCount}_${state.ballsBowled}",
                        overLabel,
                        "DLS",
                        "RAIN INTERRUPTION! Match shortened from ${state.oversLimit} to $newOvers overs a side. DLS will set the chase target."
                    )
                ) + state.commentary.take(40)
            )
        }
    }

    /** Immediately abandon/settle the match using the live DLS par score. */
    fun finalizeDlsNow(state: LiveMatchState): LiveMatchState {
        if (state.stage == "COMPLETED") return state
        val inn1 = state.firstInnings
        if (state.inningsNumber == 1 || inn1 == null) {
            // No result if rained out before chase begins
            val currentInn = buildCurrentInning(state)
            val result = MatchResult(
                matchNumber = state.fixture.matchNumber,
                format = state.format,
                season = state.season,
                teamAId = state.teamA.id,
                teamAName = state.teamA.name,
                teamBId = state.teamB.id,
                teamBName = state.teamB.name,
                innings = listOf(currentInn),
                winnerId = null,
                winnerName = "No Result",
                loserId = null,
                resultText = "Match Abandoned due to Rain (No Result — DLS)",
                summary = "${currentInn.teamName} ${currentInn.score}/${currentInn.wickets} (${CoreUtils.formatOvers(currentInn.balls)}) • Abandoned (Rain)",
                groundName = state.groundName,
                pitchType = state.pitchType,
                tossWinnerId = state.tossWinnerId,
                tossDecision = state.tossDecision,
                date = state.fixture.date,
                group = state.fixture.group,
                manOfTheMatch = null
            )
            return state.copy(stage = "COMPLETED", isDlsActive = true, finalizedResult = result, celebrationText = "RAIN — NO RESULT")
        }
        val target = state.target ?: (inn1.score + 1)
        val par = DlsEngine.parScore(target, state.ballsBowled, state.wickets, state.oversLimit, state.originalOversLimit)
        return finalizeMatch(state.copy(isDlsActive = true, dlsParScore = par), forcedDlsResult = true)
    }

    fun resolveDrsOverlay(state: LiveMatchState): LiveMatchState {
        val drs = state.activeDrs ?: return state
        val nextCommentary = listOf(
            LiveCommentaryItem(
                "drs_${state.ballsBowled}_${System.currentTimeMillis()}",
                CoreUtils.formatOvers(state.ballsBowled),
                if (drs.overturned) "INFO" else if (drs.finalDecisionOut) "W" else "0",
                "DRS: ${drs.verdictText} (${drs.pitching} / ${drs.impact} / ${drs.wickets})"
            )
        ) + state.commentary.take(40)

        // If a wicket was overturned -> restore dismissed batter to crease!
        if (drs.overturned && drs.originalDecisionOut && !drs.finalDecisionOut && state.lastDismissedBatterId != null) {
            val restoredId = state.lastDismissedBatterId
            val nextBatCards = state.battingCards.toMutableMap()
            nextBatCards[restoredId]?.let { bp ->
                nextBatCards[restoredId] = bp.copy(isOut = false, dismissalText = "not out", dismissal = null)
            }
            val nextBowlCards = state.bowlingCards.toMutableMap()
            state.lastDismissalBowlerId?.let { bid ->
                nextBowlCards[bid]?.let { bw ->
                    nextBowlCards[bid] = bw.copy(wickets = (bw.wickets - 1).coerceAtLeast(0))
                }
            }
            return state.copy(
                activeDrs = null,
                wickets = (state.wickets - 1).coerceAtLeast(0),
                strikerId = restoredId,
                nextBatterIdx = (state.nextBatterIdx - 1).coerceAtLeast(2),
                battingCards = nextBatCards,
                bowlingCards = nextBowlCards,
                fallOfWickets = if (state.fallOfWickets.isNotEmpty()) state.fallOfWickets.dropLast(1) else emptyList(),
                lastWicketPendingReview = false,
                celebrationText = "NOT OUT! OVERTURNED",
                spriteAction = "IDLE",
                commentary = nextCommentary
            )
        }

        return state.copy(
            activeDrs = null,
            lastWicketPendingReview = false,
            commentary = nextCommentary
        )
    }

    fun dismissCelebration(state: LiveMatchState): LiveMatchState = state.copy(celebrationText = null)

    fun bowlNextBall(state: LiveMatchState, random: Random = Random.Default): LiveMatchState {
        if (state.stage != "LIVE") return state

        val striker = state.striker ?: state.battingXI.first()
        val bowler = state.currentBowler ?: pickOpeningBowler(state.bowlingXI)
        val pitchMod = CoreUtils.PITCH_MODIFIERS[state.pitchType] ?: CoreUtils.PITCH_MODIFIERS["Balanced Sporting Pitch"]!!
        val fmtMod = pitchMod.byFormat[state.format] ?: pitchMod.byFormat[Format.T20]!!
        val speedKph = MatchHelpers.estimateBallSpeedKph(bowler, state.bowlingLength, random)
        val phase = state.phaseLabel

        val batCards = state.battingCards.toMutableMap()
        val bowlCards = state.bowlingCards.toMutableMap()
        val bp = batCards[striker.id] ?: BattingPerformance(striker.id, striker.name)
        val bw = bowlCards[bowler.id] ?: BowlingPerformance(bowler.id, bowler.name)

        val isSpin = MarketRules.isSpinBowler(bowler)
        val batterHand = if (striker.id.hashCode() % 4 == 0) "LHB" else "RHB"
        val wasFreeHit = state.isFreeHit

        // Wide extra (3% chance)
        if (random.nextDouble() < 0.03) {
            bowlCards[bowler.id] = bw.copy(runsConceded = bw.runsConceded + 1, wides = bw.wides + 1)
            val comm = BroadcastEngine.deliveryLine(striker.name, bowler.name, 1, false, true, "wide", speedKph, "", random, isFreeHit = wasFreeHit)
            return state.copy(
                score = state.score + 1,
                extras = state.extras + 1,
                currentOverRuns = state.currentOverRuns + 1,
                currentOverBallLabels = state.currentOverBallLabels + "wd",
                currentPartnershipRuns = state.currentPartnershipRuns + 1,
                bowlingCards = bowlCards,
                recentBalls = (state.recentBalls + "wd").takeLast(12),
                lastEventBadge = "WD",
                lastSpeedKph = speedKph,
                lastShotName = "Leave (Wide)",
                lastShotCategory = ShotCategory.EXTRA,
                spriteAction = "IDLE",
                umpireSignal = UmpireSignal.WIDE,
                isFreeHit = wasFreeHit, // Free Hit stays alive on wide!
                commentary = listOf(LiveCommentaryItem("wd_${state.ballsBowled}_${state.extras}", CoreUtils.formatOvers(state.ballsBowled), "WD", comm, speedKph, "Wide")) + state.commentary.take(40)
            )
        }

        // No Ball extra (2% chance — grants FREE HIT on next delivery!)
        if (random.nextDouble() < 0.02) {
            bowlCards[bowler.id] = bw.copy(runsConceded = bw.runsConceded + 1)
            val comm = BroadcastEngine.deliveryLine(striker.name, bowler.name, 1, false, false, "straight", speedKph, "", random, isNoBall = true)
            return state.copy(
                score = state.score + 1,
                extras = state.extras + 1,
                currentOverRuns = state.currentOverRuns + 1,
                currentOverBallLabels = state.currentOverBallLabels + "nb",
                currentPartnershipRuns = state.currentPartnershipRuns + 1,
                bowlingCards = bowlCards,
                recentBalls = (state.recentBalls + "nb").takeLast(12),
                lastEventBadge = "NB",
                lastSpeedKph = speedKph,
                lastShotName = "No Ball • Free Hit",
                lastShotCategory = ShotCategory.EXTRA,
                spriteAction = "IDLE",
                umpireSignal = UmpireSignal.NO_BALL,
                isFreeHit = true,
                celebrationText = "NO BALL! FREE HIT",
                commentary = listOf(LiveCommentaryItem("nb_${state.ballsBowled}_${state.extras}", CoreUtils.formatOvers(state.ballsBowled), "NB", comm, speedKph, "No Ball")) + state.commentary.take(40)
            )
        }

        val nextBalls = state.ballsBowled + 1
        val nextOverBalls = state.currentOverBalls + 1
        val overLabel = CoreUtils.formatOvers(nextBalls)
        val skillDiff = (striker.battingSkill - bowler.secondarySkill) / 100.0
        val fieldWicketBonus = if (state.activeFieldPreset.deepCount <= 2) 1.08 else 0.96
        val fieldRunMod = if (state.activeFieldPreset.deepCount >= 4) 0.91 else 1.04
        val exploitWktBonus = if (state.isExploitingWeakness) 1.12 else 1.0
        val exploitRunMod = if (state.isExploitingWeakness) 1.04 else 1.0

        val baseWkt = when (state.format) {
            Format.T10 -> 0.056
            Format.T20, Format.WLT20 -> 0.045
            Format.ODI -> 0.028
            Format.SHIELD -> 0.020
        }
        val wicketProb = (baseWkt * fmtMod.wicketChance * state.battingIntent.wicketMult *
            state.bowlingLength.wicketMod * state.bowlingLine.wicketMod * fieldWicketBonus *
            exploitWktBonus * (1.0 - skillDiff * 0.55)).coerceIn(0.012, 0.22)

        var nextScore = state.score
        var nextWickets = state.wickets
        var nextStrikerId = state.strikerId
        var nextNonStrikerId = state.nonStrikerId
        var nextBatterIdx = state.nextBatterIdx
        var nextOverRuns = state.currentOverRuns
        var nextOverWickets = state.currentOverWickets
        var nextOverLabels = state.currentOverBallLabels
        var nextPartnershipRuns = state.currentPartnershipRuns
        var nextPartnershipBalls = state.currentPartnershipBalls + 1
        var nextRecent = state.recentBalls
        var nextFow = state.fallOfWickets
        var badge: String
        var sprite: String
        var umpSignal: UmpireSignal
        var celebration: String? = null
        var dismissedId: String? = null
        var dismissType = "caught"
        var pendingReview = false
        var appealNotOut = false
        val shot: WagonWheelShot
        val commText: String

        val wicketHit = random.nextDouble() < wicketProb
        if (wicketHit && !wasFreeHit) {
            nextWickets++
            nextOverWickets++
            nextOverLabels = nextOverLabels + "W"
            nextPartnershipRuns = 0
            nextPartnershipBalls = 0
            val fielder = state.bowlingXI.random(random)
            dismissType = when (random.nextInt(100)) {
                in 0..48 -> "caught"
                in 49..72 -> "bowled"
                in 73..88 -> "lbw"
                else -> "run out"
            }
            val dismissText = when (dismissType) {
                "caught" -> "c ${fielder.name} b ${bowler.name}"
                "bowled" -> "b ${bowler.name}"
                "lbw" -> "lbw b ${bowler.name}"
                else -> "run out (${fielder.name})"
            }
            val creditBowler = dismissType != "run out"
            batCards[striker.id] = bp.copy(
                balls = bp.balls + 1,
                isOut = true,
                dismissalText = dismissText,
                dismissal = MatchDismissal(dismissType, if (creditBowler) bowler.id else null, if (creditBowler) bowler.name else null, fielder.id, fielder.name, dismissText)
            )
            bowlCards[bowler.id] = bw.copy(
                ballsBowled = bw.ballsBowled + 1,
                wickets = bw.wickets + if (creditBowler) 1 else 0
            )
            nextFow = nextFow + "$nextScore-$nextWickets (${striker.name}, $overLabel)"
            nextRecent = (nextRecent + "W").takeLast(12)
            shot = MatchHelpers.pickShotForRuns(
                runs = 0,
                isWicket = true,
                random = random,
                length = state.bowlingLength,
                isSpin = isSpin,
                batterHand = batterHand,
                isFreeHit = false,
                dismissalType = dismissType
            ).copy(batterName = striker.name)
            commText = BroadcastEngine.deliveryLine(striker.name, bowler.name, 0, true, false, shot.zoneLabel, speedKph, dismissText, random, shotName = shot.shotName)
            badge = "W"
            sprite = "WICKET"
            umpSignal = UmpireSignal.OUT
            celebration = "WICKET! ${striker.name.uppercase()}"
            dismissedId = striker.id
            pendingReview = dismissType == "lbw" || dismissType == "caught"
            if (nextBatterIdx < state.battingXI.size && nextWickets < 10) {
                nextStrikerId = state.battingXI[nextBatterIdx++].id
            }
        } else {
            val baseExp = ((fmtMod.runRate * state.battingIntent.runMult * state.bowlingLength.runMod *
                state.bowlingLine.runMod * fieldRunMod * exploitRunMod * (1.0 + skillDiff * 0.45)) / 3.0).coerceIn(0.35, 2.5)
            val freeHitBoost = if (wasFreeHit) 0.08 else 0.0
            val sixProb = (0.042 * baseExp + state.battingIntent.boundaryBoost * 0.6 + freeHitBoost).coerceIn(0.005, 0.30)
            val fourProb = (0.115 * baseExp + state.battingIntent.boundaryBoost + freeHitBoost).coerceIn(0.03, 0.34)
            val twoProb = (0.095 * baseExp).coerceIn(0.04, 0.18)
            val oneProb = 0.34
            val roll = random.nextDouble()
            val runs = when {
                roll < sixProb -> 6
                roll < sixProb + fourProb -> 4
                roll < sixProb + fourProb + twoProb -> 2
                roll < sixProb + fourProb + twoProb + oneProb -> 1
                else -> 0
            }

            nextScore += runs
            nextOverRuns += runs
            nextPartnershipRuns += runs
            nextOverLabels = nextOverLabels + if (runs == 0) "•" else runs.toString()
            batCards[striker.id] = bp.copy(
                runs = bp.runs + runs,
                balls = bp.balls + 1,
                fours = bp.fours + if (runs == 4) 1 else 0,
                sixes = bp.sixes + if (runs == 6) 1 else 0
            )
            bowlCards[bowler.id] = bw.copy(
                ballsBowled = bw.ballsBowled + 1,
                runsConceded = bw.runsConceded + runs
            )
            nextRecent = (nextRecent + if (runs == 0) "•" else runs.toString()).takeLast(12)
            shot = MatchHelpers.pickShotForRuns(
                runs = runs,
                isWicket = false,
                random = random,
                length = state.bowlingLength,
                isSpin = isSpin,
                batterHand = batterHand,
                isFreeHit = wasFreeHit
            ).copy(batterName = striker.name)
            commText = BroadcastEngine.deliveryLine(striker.name, bowler.name, runs, false, false, shot.zoneLabel, speedKph, "", random, shotName = shot.shotName, isFreeHit = wasFreeHit)
            badge = if (runs == 0) "•" else runs.toString()
            sprite = when (runs) {
                6 -> "SIX"
                4 -> "FOUR"
                1, 2, 3 -> "RUN"
                else -> "ATTACK"
            }
            umpSignal = when (runs) {
                6 -> UmpireSignal.SIX
                4 -> UmpireSignal.FOUR
                else -> UmpireSignal.IDLE
            }
            if (runs == 0 && random.nextDouble() < 0.25) {
                appealNotOut = true
                dismissType = if (random.nextBoolean()) "lbw" else "caught"
            }
            if (runs == 6) celebration = "SIX! ${shot.shotName.uppercase()}"
            else if (runs == 4) celebration = "FOUR! ${shot.shotName.uppercase()}"

            if (runs % 2 == 1) {
                val tmp = nextStrikerId; nextStrikerId = nextNonStrikerId; nextNonStrikerId = tmp
            }
        }

        // End of over check
        var nextBowlerId = state.bowlerId
        var nextLastBowlerId = state.lastBowlerId
        val oversMap = state.oversByBowler.toMutableMap()
        var resetOverBalls = nextOverBalls
        var resetOverRuns = nextOverRuns
        var resetOverWickets = nextOverWickets
        var resetOverLabels = nextOverLabels
        var nextOverHistory = state.overHistory
        if (nextOverBalls >= 6) {
            nextOverHistory = nextOverHistory + LiveOverRecord(
                overNumber = nextBalls / 6,
                bowlerName = bowler.name,
                runs = nextOverRuns,
                wickets = nextOverWickets,
                scoreAtEnd = nextScore,
                wicketsAtEnd = nextWickets,
                balls = nextOverLabels
            )
            if (nextOverRuns == 0) {
                val curBw = bowlCards[bowler.id]!!
                bowlCards[bowler.id] = curBw.copy(maidens = curBw.maidens + 1)
            }
            oversMap[bowler.id] = (oversMap[bowler.id] ?: 0) + 1
            nextLastBowlerId = bowler.id
            resetOverBalls = 0
            resetOverRuns = 0
            resetOverWickets = 0
            resetOverLabels = emptyList()
            val tmp = nextStrikerId; nextStrikerId = nextNonStrikerId; nextNonStrikerId = tmp

            val cap = bowlerOverCap(state.format, state.oversLimit)
            val eligible = state.bowlingXI.filter {
                it.id != nextLastBowlerId && (oversMap[it.id] ?: 0) < cap &&
                    (it.role == PlayerRole.FAST_BOWLER || it.role == PlayerRole.SPIN_BOWLER || it.role == PlayerRole.ALL_ROUNDER)
            }.ifEmpty {
                state.bowlingXI.filter { it.id != nextLastBowlerId && (oversMap[it.id] ?: 0) < cap }
            }.ifEmpty { state.bowlingXI }
            nextBowlerId = eligible.maxByOrNull { it.secondarySkill + random.nextInt(-8, 12) }?.id ?: bowler.id
        }

        val liveDlsPar = if (state.inningsNumber == 2 && state.isDlsActive && state.target != null) {
            DlsEngine.parScore(state.target, nextBalls, nextWickets, state.oversLimit, state.originalOversLimit)
        } else {
            state.dlsParScore
        }

        val updated = state.copy(
            battingCards = batCards,
            bowlingCards = bowlCards,
            score = nextScore,
            wickets = nextWickets,
            ballsBowled = nextBalls,
            dlsParScore = liveDlsPar,
            strikerId = nextStrikerId,
            nonStrikerId = nextNonStrikerId,
            nextBatterIdx = nextBatterIdx,
            bowlerId = nextBowlerId,
            lastBowlerId = nextLastBowlerId,
            oversByBowler = oversMap,
            currentOverBalls = resetOverBalls,
            currentOverRuns = resetOverRuns,
            currentOverWickets = resetOverWickets,
            currentOverBallLabels = resetOverLabels,
            overHistory = nextOverHistory,
            currentPartnershipRuns = nextPartnershipRuns,
            currentPartnershipBalls = nextPartnershipBalls,
            recentBalls = nextRecent,
            fallOfWickets = nextFow,
            wagonShots = (state.wagonShots + shot).takeLast(36),
            lastShot = shot,
            lastShotName = shot.shotName,
            lastShotCategory = shot.shotCategory,
            lastEventBadge = badge,
            lastSpeedKph = speedKph,
            spriteAction = sprite,
            umpireSignal = umpSignal,
            isFreeHit = false,
            lastDismissedBatterId = dismissedId ?: state.lastDismissedBatterId,
            lastDismissalBowlerId = if (dismissedId != null) bowler.id else state.lastDismissalBowlerId,
            lastDismissalType = dismissType,
            lastWicketPendingReview = pendingReview,
            lastAppealNotOut = appealNotOut,
            celebrationText = celebration,
            commentary = listOf(LiveCommentaryItem("b_${nextBalls}_${System.currentTimeMillis()}", overLabel, badge, commText, speedKph, shot.shotName)) + state.commentary.take(40)
        )

        // Check innings / match completion
        val inningsEnded = nextWickets >= 10 || nextWickets >= state.battingXI.size - 1 ||
            nextBalls >= state.totalBalls || (state.target != null && nextScore >= state.target)

        return if (inningsEnded) {
            if (state.inningsNumber == 1) {
                val inn1 = buildCurrentInning(updated)
                val inn1Overs = inn1.scheduledOvers ?: updated.originalOversLimit
                val targetPreview = if (updated.isDlsActive && inn1Overs > updated.oversLimit) {
                    DlsEngine.revisedTarget(inn1.score, inn1Overs, updated.oversLimit, updated.format)
                } else {
                    inn1.score + 1
                }
                val breakLine = BroadcastEngine.inningsBreakLine(
                    inn1.teamName, updated.bowlingTeamName, inn1.score, inn1.wickets, targetPreview, updated.oversLimit, updated.format, random
                )
                updated.copy(
                    stage = "INNINGS_BREAK",
                    firstInnings = inn1,
                    celebrationText = "INNINGS BREAK: ${inn1.score}/${inn1.wickets}",
                    commentary = listOf(LiveCommentaryItem("break_1", overLabel, "INFO", breakLine)) + updated.commentary.take(40)
                )
            } else {
                finalizeMatch(updated)
            }
        } else {
            updated
        }
    }

    fun playOver(state: LiveMatchState, random: Random = Random.Default): LiveMatchState {
        var cur = state
        val startOver = cur.ballsBowled / 6
        var guard = 0
        while (cur.stage == "LIVE" && (cur.ballsBowled / 6) == startOver && guard < 12) {
            cur = bowlNextBall(cur, random).copy(celebrationText = null)
            guard++
        }
        return cur
    }

    fun simulateCurrentInnings(state: LiveMatchState, random: Random = Random.Default): LiveMatchState {
        var cur = state
        var guard = 0
        while (cur.stage == "LIVE" && guard < 600) {
            cur = bowlNextBall(cur, random).copy(celebrationText = null)
            guard++
        }
        return cur
    }

    fun simulateEntireMatch(state: LiveMatchState, random: Random = Random.Default): LiveMatchState {
        var cur = if (state.stage == "WALKOUT") enterLiveArena(state) else state
        if (cur.inningsNumber == 1 && cur.stage == "LIVE") cur = simulateCurrentInnings(cur, random)
        if (cur.stage == "INNINGS_BREAK") cur = startSecondInnings(cur)
        if (cur.inningsNumber == 2 && cur.stage == "LIVE") cur = simulateCurrentInnings(cur, random)
        return cur
    }

    private fun buildCurrentInning(state: LiveMatchState): Inning {
        val usedBat = state.battingCards.values.filter { it.balls > 0 || it.isOut || it.battingPosition <= 2 }.sortedBy { it.battingPosition }
        val usedBowl = state.bowlingCards.values.filter { it.ballsBowled > 0 || it.wides > 0 }
        return Inning(
            teamId = state.battingTeamId,
            teamName = state.battingTeamName,
            score = state.score,
            wickets = state.wickets,
            balls = state.ballsBowled,
            extras = state.extras,
            batting = usedBat,
            bowling = usedBowl,
            recentBalls = state.recentBalls,
            fallOfWickets = state.fallOfWickets,
            target = state.target,
            dlsAdjusted = state.isDlsActive,
            scheduledOvers = state.oversLimit
        )
    }

    private fun finalizeMatch(state: LiveMatchState, forcedDlsResult: Boolean = false): LiveMatchState {
        val inn1 = state.firstInnings ?: Inning(state.teamA.id, state.teamA.name)
        val inn2 = buildCurrentInning(state)
        val target = state.target ?: (inn1.score + 1)
        val dlsSuffix = if (state.isDlsActive || forcedDlsResult) " (DLS method)" else ""

        val winnerId: String?
        val winnerName: String?
        val loserId: String?
        val resultText: String

        if (forcedDlsResult) {
            val par = state.dlsParScore ?: DlsEngine.parScore(target, inn2.balls, inn2.wickets, state.oversLimit, state.originalOversLimit)
            when {
                inn2.score > par -> {
                    winnerId = inn2.teamId; winnerName = inn2.teamName; loserId = inn1.teamId
                    val margin = inn2.score - par
                    resultText = "${inn2.teamName} won by $margin run${if (margin == 1) "" else "s"} (DLS method)"
                }
                inn2.score < par -> {
                    winnerId = inn1.teamId; winnerName = inn1.teamName; loserId = inn2.teamId
                    val margin = par - inn2.score
                    resultText = "${inn1.teamName} won by $margin run${if (margin == 1) "" else "s"} (DLS method)"
                }
                else -> {
                    winnerId = inn1.teamId; winnerName = inn1.teamName; loserId = inn2.teamId
                    resultText = "Match Tied on DLS par — ${inn1.teamName} advance!"
                }
            }
        } else {
            when {
                inn2.score >= target -> {
                    winnerId = inn2.teamId; winnerName = inn2.teamName; loserId = inn1.teamId
                    val wLeft = (10 - inn2.wickets).coerceAtLeast(1)
                    resultText = "${inn2.teamName} won by $wLeft wicket${if (wLeft == 1) "" else "s"}$dlsSuffix"
                }
                inn2.score < target - 1 -> {
                    winnerId = inn1.teamId; winnerName = inn1.teamName; loserId = inn2.teamId
                    val margin = (target - 1) - inn2.score
                    resultText = "${inn1.teamName} won by $margin run${if (margin == 1) "" else "s"}$dlsSuffix"
                }
                else -> {
                    winnerId = inn1.teamId; winnerName = inn1.teamName; loserId = inn2.teamId
                    resultText = "Match Tied — ${inn1.teamName} take boundary count!$dlsSuffix"
                }
            }
        }

        val innings = listOf(inn1, inn2)
        val (motm, scores) = AwardUtils.getPlayerOfTheMatch(innings, state.format, state.teamA.id, state.teamA.name, state.teamB.id, state.teamB.name, winnerId)
        val summary = "${inn1.teamName} ${inn1.score}/${inn1.wickets} (${CoreUtils.formatOvers(inn1.balls)}) | ${inn2.teamName} ${inn2.score}/${inn2.wickets} (${CoreUtils.formatOvers(inn2.balls)})"

        val result = MatchResult(
            matchNumber = state.fixture.matchNumber,
            format = state.format,
            season = state.season,
            teamAId = state.teamA.id,
            teamAName = state.teamA.name,
            teamBId = state.teamB.id,
            teamBName = state.teamB.name,
            innings = innings,
            winnerId = winnerId,
            winnerName = winnerName,
            loserId = loserId,
            resultText = resultText,
            summary = summary,
            groundName = state.groundName,
            pitchType = state.pitchType,
            tossWinnerId = state.tossWinnerId,
            tossDecision = state.tossDecision,
            date = state.fixture.date,
            group = state.fixture.group,
            manOfTheMatch = motm,
            playerMatchScores = scores
        )

        return state.copy(
            stage = "COMPLETED",
            finalizedResult = result,
            celebrationText = "${winnerName.uppercase()} WIN!",
            commentary = listOf(LiveCommentaryItem("match_end", CoreUtils.formatOvers(state.ballsBowled), "INFO", "FULL TIME! $resultText")) + state.commentary.take(40)
        )
    }
}
