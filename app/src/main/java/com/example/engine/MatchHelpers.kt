package com.example.engine

import com.example.data.FieldPreset
import com.example.model.Format
import com.example.model.Player
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.random.Random

/**
 * Live match visual & tactical helpers: real 28-shot cricket catalog,
 * umpire signal states, wagon wheel geometry, speed radar, DLS resource engine,
 * Hawkeye DRS ball-tracking projection, and batting/bowling intent enums.
 */
enum class BattingIntent(val label: String, val runMult: Double, val wicketMult: Double, val boundaryBoost: Double) {
    DEFEND("Defend", 0.62, 0.45, -0.05),
    ROTATE("Rotate", 0.96, 0.80, -0.01),
    ATTACK("Attack", 1.24, 1.25, 0.045),
    LOFT("Loft / Slog", 1.52, 1.72, 0.095)
}

enum class BowlingLength(val label: String, val wicketMod: Double, val runMod: Double) {
    YORKER("Yorker", 1.22, 0.78),
    FULL("Full", 1.06, 1.08),
    GOOD("Good", 1.12, 0.92),
    SHORT("Short", 0.98, 1.18)
}

enum class BowlingLine(val label: String, val wicketMod: Double, val runMod: Double) {
    OFF("Outside Off", 1.10, 0.94),
    MIDDLE("Stumps", 1.15, 0.90),
    LEG("Leg Side", 0.88, 1.14)
}

enum class UmpireSignal(val badge: String) {
    IDLE(""),
    OUT("OUT!"),
    FOUR("FOUR"),
    SIX("SIX"),
    WIDE("WIDE"),
    NO_BALL("NO BALL"),
    FREE_HIT("FREE HIT")
}

enum class ShotCategory(val label: String) {
    DEFENSE("DEFENSE"),
    GROUND("GROUND"),
    LOFTED("LOFTED"),
    EDGE("EDGE"),
    EXTRA("EXTRA")
}

data class ShotTemplate(
    val name: String,
    val angleDeg: Float,
    val spreadDeg: Float,
    val zoneLabel: String,
    val category: ShotCategory,
    val lofted: Boolean,
    val spinOnly: Boolean = false,
    val paceOnly: Boolean = false
)

data class WagonWheelShot(
    val angleDeg: Float,
    val distanceNorm: Float, // 0.14..1.02 of boundary radius
    val runs: Int,
    val isWicket: Boolean = false,
    val zoneLabel: String = "Cover",
    val batterName: String = "",
    val shotName: String = "Cover Drive",
    val shotCategory: ShotCategory = ShotCategory.GROUND,
    val isLofted: Boolean = false,
    val batterHand: String = "RHB",
    val isFreeHit: Boolean = false
)

data class DrsReviewData(
    val isActive: Boolean = false,
    val requestedByTeam: String = "",
    val dismissedBatterName: String = "",
    val dismissalType: String = "lbw",
    val pitching: String = "IN-LINE", // IN-LINE, OUTSIDE OFF, OUTSIDE LEG
    val impact: String = "IN-LINE", // IN-LINE, UMPIRE'S CALL, OUTSIDE, EDGE DETECTED, CLEAR GAP
    val wickets: String = "HITTING", // HITTING, UMPIRE'S CALL, MISSING, CAUGHT, NO CONTACT
    val ultraEdgeSpike: Boolean = false,
    val ultraEdgeSamples: List<Float> = emptyList(),
    val originalDecisionOut: Boolean = true,
    val finalDecisionOut: Boolean = true,
    val overturned: Boolean = false,
    val verdictText: String = "",
    val pitchPointX: Float = 0.50f,
    val pitchPointY: Float = 0.58f,
    val stumpOffsetX: Float = 0.0f, // -1..1 relative to stump center
    val impactHeightNorm: Float = 0.54f, // 0 = top of frame (high over bails), 1 = turf
    val bounceNorm: Float = 0.56f, // 0 = bowler release, 1 = stumps (side-on view)
    val ballSpeedKph: Int = 138,
    val lengthLabel: String = "Good",
    val lineLabel: String = "Stumps",
    val shotPlayed: Boolean = true
)

/**
 * Standard simplified Duckworth-Lewis-Stern (DLS) resource calculator used by the live match
 * engine whenever rain reduces overs during either innings.
 */
object DlsEngine {
    // Classic 10-wicket resource curve fractions at wickets lost = 0..10
    private val WICKET_DECAY = doubleArrayOf(
        1.000, 0.962, 0.905, 0.828, 0.728, 0.608, 0.478, 0.342, 0.215, 0.105, 0.000
    )

    /** Percentage of scoring resources remaining (0.0 .. 100.0). */
    fun resourceRemainingPct(oversRemaining: Double, wicketsLost: Int, maxOvers: Int): Double {
        if (maxOvers <= 0 || oversRemaining <= 0.0 || wicketsLost >= 10) return 0.0
        val wIdx = wicketsLost.coerceIn(0, 10)
        val overFrac = (oversRemaining / maxOvers.toDouble()).coerceIn(0.0, 1.0)
        // Non-linear DLS curve: later overs carry proportionally higher value
        val b = if (maxOvers <= 20) 0.78 else 0.68
        val overFactor = overFrac.pow(b)
        val wFactor = WICKET_DECAY[wIdx]
        // At few overs left, wickets matter slightly less
        val blend = 0.35 + 0.65 * overFrac
        val adjustedW = 1.0 - (1.0 - wFactor) * blend
        return (overFactor * adjustedW * 100.0).coerceIn(0.0, 100.0)
    }

    /** Compute revised 2nd-innings DLS target after rain reduces available overs. */
    fun revisedTarget(
        firstInningsScore: Int,
        firstInningsOvers: Int,
        secondInningsOvers: Int,
        format: Format
    ): Int {
        if (firstInningsOvers <= 0 || secondInningsOvers <= 0) return firstInningsScore + 1
        if (secondInningsOvers >= firstInningsOvers) return firstInningsScore + 1
        val r1 = resourceRemainingPct(firstInningsOvers.toDouble(), 0, firstInningsOvers)
        val r2 = resourceRemainingPct(secondInningsOvers.toDouble(), 0, firstInningsOvers)
        val ratio = if (r1 > 0.0) r2 / r1 else 1.0
        // Slight format adjustment matching SimulationEngine.calculateDlsTarget
        val basePar = when (format) {
            Format.T10 -> 105.0
            Format.T20, Format.WLT20 -> 168.0
            Format.ODI -> 270.0
            Format.SHIELD -> 320.0
        }
        val target = if (r2 <= r1) {
            firstInningsScore * ratio
        } else {
            firstInningsScore + (basePar * (r2 - r1) / 100.0)
        }
        return max(1, target.roundToInt() + 1)
    }

    /** Live DLS par score at the current point in the 2nd innings (score needed to tie). */
    fun parScore(
        target: Int,
        ballsBowled: Int,
        wicketsLost: Int,
        oversLimit: Int,
        originalOversLimit: Int
    ): Int {
        if (target <= 1 || oversLimit <= 0) return 0
        val team1Score = target - 1
        val oversLeft = ((oversLimit * 6 - ballsBowled).coerceAtLeast(0)) / 6.0
        val rTotal = resourceRemainingPct(oversLimit.toDouble(), 0, originalOversLimit.coerceAtLeast(oversLimit))
        val rRem = resourceRemainingPct(oversLeft, wicketsLost, originalOversLimit.coerceAtLeast(oversLimit))
        val usedFrac = if (rTotal > 0.0) ((rTotal - rRem) / rTotal).coerceIn(0.0, 1.0) else 1.0
        return (team1Score * usedFrac).roundToInt()
    }
}

object MatchHelpers {

    val SHOT_ZONES = listOf(
        0f to "Long-On",
        35f to "Mid-Wicket",
        75f to "Square Leg",
        118f to "Fine Leg",
        180f to "Third Man",
        225f to "Point",
        270f to "Cover",
        315f to "Extra Cover",
        345f to "Long-Off"
    )

    // Real cricket shot catalog ported from utils/match/broadcastEngine.ts
    // Angles: 0 = straight down (toward bowler/long-on-off area in compass screen coords)
    // Screen compass for ShotEndOffset: angleDeg - 90 => 0=Up(Long-On/Off), 90=Right(Leg for RHB), 270=Left(Off for RHB)
    val DEFENSE_SHOTS = listOf(
        ShotTemplate("Forward Defense", 340f, 16f, "Cover", ShotCategory.DEFENSE, false),
        ShotTemplate("Back-Foot Block", 15f, 16f, "Mid-Wicket", ShotCategory.DEFENSE, false),
        ShotTemplate("Solid Leave", 295f, 12f, "Point", ShotCategory.DEFENSE, false),
        ShotTemplate("Dead Bat Push", 355f, 14f, "Long-Off", ShotCategory.DEFENSE, false)
    )

    val GROUND_SHOTS = listOf(
        ShotTemplate("Cover Drive", 282f, 12f, "Cover", ShotCategory.GROUND, false),
        ShotTemplate("Straight Drive", 356f, 8f, "Long-Off", ShotCategory.GROUND, false),
        ShotTemplate("On Drive", 14f, 10f, "Long-On", ShotCategory.GROUND, false),
        ShotTemplate("Square Drive", 262f, 12f, "Point", ShotCategory.GROUND, false),
        ShotTemplate("Back-Foot Punch", 308f, 14f, "Extra Cover", ShotCategory.GROUND, false),
        ShotTemplate("Flick", 46f, 14f, "Mid-Wicket", ShotCategory.GROUND, false),
        ShotTemplate("Leg Glance", 104f, 14f, "Fine Leg", ShotCategory.GROUND, false),
        ShotTemplate("Square Cut", 232f, 12f, "Point", ShotCategory.GROUND, false),
        ShotTemplate("Late Cut", 196f, 10f, "Third Man", ShotCategory.GROUND, false),
        ShotTemplate("Dab to Third Man", 184f, 10f, "Third Man", ShotCategory.GROUND, false),
        ShotTemplate("Sweep", 82f, 14f, "Square Leg", ShotCategory.GROUND, false, spinOnly = true),
        ShotTemplate("Paddle Sweep", 118f, 12f, "Fine Leg", ShotCategory.GROUND, false, spinOnly = true),
        ShotTemplate("Outside Edge", 186f, 10f, "Third Man", ShotCategory.EDGE, false)
    )

    val LOFTED_SHOTS = listOf(
        ShotTemplate("Lofted Extra Cover", 316f, 12f, "Extra Cover", ShotCategory.LOFTED, true),
        ShotTemplate("Inside-Out Loft", 296f, 14f, "Cover", ShotCategory.LOFTED, true),
        ShotTemplate("Pull Shot", 68f, 14f, "Square Leg", ShotCategory.LOFTED, true),
        ShotTemplate("Hook Shot", 98f, 14f, "Fine Leg", ShotCategory.LOFTED, true, paceOnly = true),
        ShotTemplate("Upper Cut", 206f, 12f, "Third Man", ShotCategory.LOFTED, true, paceOnly = true),
        ShotTemplate("Cow Corner Slog", 38f, 14f, "Mid-Wicket", ShotCategory.LOFTED, true),
        ShotTemplate("Long-On Six", 12f, 10f, "Long-On", ShotCategory.LOFTED, true),
        ShotTemplate("Down-the-Track Six", 348f, 10f, "Long-Off", ShotCategory.LOFTED, true),
        ShotTemplate("Helicopter Shot", 26f, 12f, "Mid-Wicket", ShotCategory.LOFTED, true, paceOnly = true),
        ShotTemplate("Slog Sweep", 56f, 14f, "Mid-Wicket", ShotCategory.LOFTED, true, spinOnly = true),
        ShotTemplate("Reverse Sweep", 248f, 14f, "Point", ShotCategory.LOFTED, true, spinOnly = true),
        ShotTemplate("Switch Hit", 274f, 12f, "Cover", ShotCategory.LOFTED, true, spinOnly = true),
        ShotTemplate("Scoop / Ramp", 142f, 12f, "Fine Leg", ShotCategory.LOFTED, true)
    )

    fun estimateBallSpeedKph(bowler: Player?, length: BowlingLength, random: Random = Random.Default): Int {
        val isSpin = MarketRules.isSpinBowler(bowler ?: return 136)
        return if (isSpin) {
            82 + random.nextInt(0, 15)
        } else {
            val base = 132 + ((bowler.secondarySkill - 60) / 5).coerceIn(0, 8)
            val lenAdj = when (length) {
                BowlingLength.SHORT -> 4
                BowlingLength.YORKER -> 2
                else -> 0
            }
            (base + lenAdj + random.nextInt(-4, 6)).coerceIn(118, 156)
        }
    }

    fun pickShotForRuns(
        runs: Int,
        isWicket: Boolean,
        random: Random = Random.Default,
        length: BowlingLength = BowlingLength.GOOD,
        isSpin: Boolean = false,
        batterHand: String = "RHB",
        isFreeHit: Boolean = false,
        dismissalType: String = ""
    ): WagonWheelShot {
        val tpl: ShotTemplate = when {
            isWicket && dismissalType.contains("caught", true) -> {
                if (random.nextBoolean()) {
                    GROUND_SHOTS.first { it.name == "Outside Edge" }
                } else {
                    LOFTED_SHOTS.filter { !(it.spinOnly && !isSpin) && !(it.paceOnly && isSpin) }.random(random)
                }
            }
            isWicket -> DEFENSE_SHOTS.first()
            runs == 0 -> DEFENSE_SHOTS.random(random)
            runs >= 6 -> {
                val pool = LOFTED_SHOTS.filter { !(it.spinOnly && !isSpin) && !(it.paceOnly && isSpin) }
                    .let { base ->
                        when (length) {
                            BowlingLength.SHORT -> base.filter { it.name in setOf("Pull Shot", "Hook Shot", "Upper Cut", "Cow Corner Slog") }
                            BowlingLength.YORKER -> base.filter { it.name in setOf("Helicopter Shot", "Scoop / Ramp", "Long-On Six") }
                            else -> base
                        }.ifEmpty { base }
                    }
                pool.random(random)
            }
            runs == 4 -> {
                val useLoft = random.nextDouble() < 0.28
                val rawPool = if (useLoft) LOFTED_SHOTS else GROUND_SHOTS.filter { it.name != "Outside Edge" }
                val pool = rawPool.filter { !(it.spinOnly && !isSpin) && !(it.paceOnly && isSpin) }
                    .let { base ->
                        when (length) {
                            BowlingLength.SHORT -> base.filter { it.name in setOf("Pull Shot", "Square Cut", "Late Cut", "Upper Cut", "Hook Shot") }
                            BowlingLength.FULL, BowlingLength.YORKER -> base.filter { it.name in setOf("Cover Drive", "Straight Drive", "On Drive", "Flick", "Scoop / Ramp", "Helicopter Shot") }
                            else -> base
                        }.ifEmpty { base }
                    }
                pool.random(random)
            }
            else -> {
                val pool = GROUND_SHOTS.filter { it.name != "Outside Edge" && !(it.spinOnly && !isSpin) && !(it.paceOnly && isSpin) }
                pool.ifEmpty { GROUND_SHOTS }.random(random)
            }
        }

        val jitter = random.nextFloat() * tpl.spreadDeg * 2f - tpl.spreadDeg
        val rawAngle = (tpl.angleDeg + jitter + 360f) % 360f
        // Mirror angle horizontally for left-handed batters
        val finalAngle = if (batterHand.equals("LHB", ignoreCase = true)) {
            (360f - rawAngle) % 360f
        } else {
            rawAngle
        }

        val dist = when {
            isWicket -> if (tpl.lofted) 0.42f + random.nextFloat() * 0.22f else 0.14f + random.nextFloat() * 0.16f
            runs >= 6 -> 0.96f + random.nextFloat() * 0.06f
            runs == 4 -> 0.90f + random.nextFloat() * 0.04f
            runs == 3 -> 0.72f + random.nextFloat() * 0.10f
            runs == 2 -> 0.56f + random.nextFloat() * 0.14f
            runs == 1 -> 0.34f + random.nextFloat() * 0.18f
            else -> 0.16f + random.nextFloat() * 0.12f
        }

        return WagonWheelShot(
            angleDeg = finalAngle,
            distanceNorm = dist,
            runs = runs,
            isWicket = isWicket,
            zoneLabel = tpl.zoneLabel,
            shotName = tpl.name,
            shotCategory = tpl.category,
            isLofted = tpl.lofted || runs >= 6,
            batterHand = batterHand,
            isFreeHit = isFreeHit
        )
    }

    fun shotEndOffset(centerX: Float, centerY: Float, radius: Float, shot: WagonWheelShot): Pair<Float, Float> {
        val rad = (shot.angleDeg - 90f) * (PI / 180.0)
        val x = centerX + (cos(rad) * radius * shot.distanceNorm).toFloat()
        val y = centerY + (sin(rad) * radius * shot.distanceNorm).toFloat()
        return x to y
    }

    fun getRecommendedPreset(format: Format, oversBowled: Int, totalOvers: Int, allPresets: List<FieldPreset>): FieldPreset {
        val pct = if (totalOvers > 0) oversBowled.toFloat() / totalOvers else 0f
        val targetId = when {
            format == Format.SHIELD -> "test_attacking"
            pct < 0.28f -> "pp_attacking"
            pct > 0.76f -> "death_containment"
            else -> "middle_balanced"
        }
        return allPresets.firstOrNull { it.id == targetId } ?: allPresets.first()
    }

    fun generateDrsReview(
        requestingTeam: String,
        batterName: String,
        dismissalType: String,
        originalOut: Boolean,
        length: BowlingLength = BowlingLength.GOOD,
        line: BowlingLine = BowlingLine.MIDDLE,
        speedKph: Int = 138,
        random: Random = Random.Default
    ): DrsReviewData {
        val isEdgeType = dismissalType.contains("caught", true)
        val spike = if (isEdgeType) {
            if (originalOut) random.nextDouble() < 0.72 else random.nextDouble() < 0.36
        } else {
            // Small chance of inside edge saving an LBW!
            random.nextDouble() < 0.14
        }

        val samples = List(36) { idx ->
            val noise = 0.05f + random.nextFloat() * 0.08f
            if (spike && idx in 16..20) {
                when (idx) {
                    18 -> 0.96f
                    17, 19 -> 0.64f
                    else -> 0.36f
                }
            } else {
                noise
            }
        }

        val pitching: String
        val impact: String
        val wickets: String
        val finalOut: Boolean
        val stumpOffset: Float
        val impactHeight: Float

        val bounceNorm = when (length) {
            BowlingLength.YORKER -> 0.84f
            BowlingLength.FULL -> 0.69f
            BowlingLength.GOOD -> 0.54f
            BowlingLength.SHORT -> 0.36f
        }

        if (isEdgeType) {
            pitching = when (line) {
                BowlingLine.OFF -> "OUTSIDE OFF"
                BowlingLine.LEG -> "OUTSIDE LEG"
                BowlingLine.MIDDLE -> "IN-LINE"
            }
            impact = if (spike) "EDGE DETECTED" else "CLEAR GAP"
            wickets = if (spike) "CAUGHT" else "NO CONTACT"
            finalOut = spike
            stumpOffset = if (spike) 0.12f else 0.72f
            impactHeight = 0.42f + random.nextFloat() * 0.16f
        } else if (spike) {
            pitching = "IN-LINE"
            impact = "BAT FIRST (EDGE)"
            wickets = "NOT OUT"
            finalOut = false
            stumpOffset = 0.10f
            impactHeight = 0.55f
        } else {
            pitching = when (line) {
                BowlingLine.LEG -> if (random.nextInt(100) < 42) "OUTSIDE LEG" else "IN-LINE"
                BowlingLine.OFF -> if (random.nextInt(100) < 28) "OUTSIDE OFF" else "IN-LINE"
                BowlingLine.MIDDLE -> when (random.nextInt(100)) {
                    in 0..76 -> "IN-LINE"
                    in 77..90 -> "OUTSIDE OFF"
                    else -> "OUTSIDE LEG"
                }
            }
            impact = if (pitching == "OUTSIDE LEG") {
                "OUTSIDE"
            } else {
                when (random.nextInt(100)) {
                    in 0..62 -> "IN-LINE"
                    in 63..84 -> "UMPIRE'S CALL"
                    else -> "OUTSIDE"
                }
            }
            val heightRoll = when (length) {
                BowlingLength.SHORT -> random.nextInt(100)
                BowlingLength.YORKER -> 88
                else -> random.nextInt(100)
            }
            val tooHigh = length == BowlingLength.SHORT && heightRoll < 55
            wickets = when {
                tooHigh -> "MISSING"
                random.nextInt(100) < 55 -> "HITTING"
                random.nextInt(100) < 62 -> "UMPIRE'S CALL"
                else -> "MISSING"
            }
            finalOut = when {
                pitching == "OUTSIDE LEG" -> false
                impact == "OUTSIDE" -> false
                wickets == "MISSING" -> false
                impact == "IN-LINE" && wickets == "HITTING" -> true
                else -> originalOut // Umpire's call sticks!
            }
            stumpOffset = when (wickets) {
                "HITTING" -> (random.nextFloat() * 0.44f) - 0.22f
                "UMPIRE'S CALL" -> if (random.nextBoolean()) 0.48f else -0.48f
                else -> if (random.nextBoolean()) 0.86f else -0.86f
            }
            impactHeight = when {
                tooHigh -> 0.16f + random.nextFloat() * 0.10f // over bails
                wickets == "UMPIRE'S CALL" -> 0.28f + random.nextFloat() * 0.08f // clipping top of bails
                else -> 0.48f + random.nextFloat() * 0.24f // squarely hitting stumps
            }
        }

        val overturned = finalOut != originalOut
        val verdict = when {
            overturned && finalOut -> "DECISION OVERTURNED — OUT!"
            overturned && !finalOut -> "DECISION OVERTURNED — NOT OUT!"
            impact == "UMPIRE'S CALL" || wickets == "UMPIRE'S CALL" -> "UMPIRE'S CALL — ${if (finalOut) "OUT" else "NOT OUT"}"
            finalOut -> "ORIGINAL DECISION STANDS — OUT"
            else -> "ORIGINAL DECISION STANDS — NOT OUT"
        }

        val pitchX = when (pitching) {
            "OUTSIDE OFF" -> 0.68f + random.nextFloat() * 0.08f
            "OUTSIDE LEG" -> 0.24f + random.nextFloat() * 0.06f
            else -> 0.44f + random.nextFloat() * 0.12f
        }

        return DrsReviewData(
            isActive = true,
            requestedByTeam = requestingTeam,
            dismissedBatterName = batterName,
            dismissalType = dismissalType,
            pitching = pitching,
            impact = impact,
            wickets = wickets,
            ultraEdgeSpike = spike,
            ultraEdgeSamples = samples,
            originalDecisionOut = originalOut,
            finalDecisionOut = finalOut,
            overturned = overturned,
            verdictText = verdict,
            pitchPointX = pitchX,
            pitchPointY = (1f - bounceNorm).coerceIn(0.22f, 0.80f),
            stumpOffsetX = stumpOffset,
            impactHeightNorm = impactHeight,
            bounceNorm = bounceNorm,
            ballSpeedKph = speedKph,
            lengthLabel = length.label,
            lineLabel = line.label
        )
    }
}
