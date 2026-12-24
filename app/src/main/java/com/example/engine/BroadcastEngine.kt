package com.example.engine

import com.example.data.CommentaryBank
import com.example.data.CommentaryContext
import com.example.model.Format
import kotlin.math.abs
import kotlin.random.Random

/**
 * Live broadcast commentary formatter, win probability engine, and phase descriptor
 * backed by the ported CommentaryBank.
 */
object BroadcastEngine {

    fun formatTemplate(template: String, ctx: CommentaryContext): String {
        return template
            .replace("{batsman}", ctx.batsman.orEmpty())
            .replace("{bowler}", ctx.bowler.orEmpty())
            .replace("{team}", ctx.team.orEmpty())
            .replace("{runs}", ctx.runs?.toString().orEmpty())
            .replace("{balls}", ctx.balls?.toString().orEmpty())
            .replace("{rate}", ctx.rate.orEmpty())
            .replace("{remainingRuns}", ctx.remainingRuns?.toString().orEmpty())
            .replace("{remainingBalls}", ctx.remainingBalls?.toString().orEmpty())
            .replace("{overNumber}", ctx.overNumber.orEmpty())
            .replace("{dismissalType}", ctx.dismissalType.orEmpty())
            .replace("{fielder}", ctx.fielder.orEmpty())
            .replace("{shotZone}", ctx.shotZone.orEmpty())
            .replace("{winner}", ctx.winner.orEmpty())
            .replace("{loser}", ctx.loser.orEmpty())
            .replace("{decision}", ctx.decision.orEmpty())
            .replace("{battingSkill}", ctx.battingSkill?.toString().orEmpty())
            .replace("{bowlingSkill}", ctx.bowlingSkill?.toString().orEmpty())
            .replace("{battingTeam}", ctx.battingTeam.orEmpty())
            .replace("{bowlingTeam}", ctx.bowlingTeam.orEmpty())
            .replace("{score}", ctx.score?.toString().orEmpty())
            .replace("{wickets}", ctx.wickets?.toString().orEmpty())
            .replace("{target}", ctx.target?.toString().orEmpty())
            .replace("{overs}", ctx.overs.orEmpty())
            .replace("{resultText}", ctx.resultText.orEmpty())
            .replace("{potmName}", ctx.potmName.orEmpty())
    }

    fun tossLine(winner: String, loser: String, decision: String, random: Random = Random.Default): String {
        val tmpl = CommentaryBank.TOSS.random(random)
        return formatTemplate(tmpl, CommentaryContext(winner = winner, loser = loser, decision = decision))
    }

    fun inningsBreakLine(
        battingTeam: String,
        bowlingTeam: String,
        score: Int,
        wickets: Int,
        target: Int,
        totalOvers: Int,
        format: Format,
        random: Random = Random.Default
    ): String {
        val rrr = if (totalOvers > 0) String.format("%.2f", target.toDouble() / totalOvers) else "0.00"
        val par = when (format) {
            Format.T10 -> 108
            Format.T20, Format.WLT20 -> 170
            Format.ODI -> 275
            Format.SHIELD -> 340
        }
        val pool = when {
            score >= par + 18 -> CommentaryBank.MID_HIGH_TARGET
            score <= par - 25 -> CommentaryBank.MID_LOW_TARGET
            else -> CommentaryBank.MID_MODERATE_TARGET
        }
        return formatTemplate(
            pool.random(random),
            CommentaryContext(
                battingTeam = battingTeam,
                bowlingTeam = bowlingTeam,
                score = score,
                wickets = wickets,
                target = target,
                overs = totalOvers.toString(),
                rate = rrr
            )
        )
    }

    fun deliveryLine(
        batterName: String,
        bowlerName: String,
        runs: Int,
        isWicket: Boolean,
        isWide: Boolean,
        shotZone: String,
        speedKph: Int,
        dismissalText: String,
        random: Random = Random.Default,
        shotName: String = "",
        isNoBall: Boolean = false,
        isFreeHit: Boolean = false
    ): String {
        val shotTag = if (shotName.isNotBlank()) " with a $shotName" else ""
        val fhPrefix = if (isFreeHit) "FREE HIT! " else ""
        return when {
            isNoBall -> "NO BALL! $bowlerName oversteps at $speedKph kph — +1 extra & FREE HIT coming up!"
            isWicket -> listOf(
                "${fhPrefix}WICKET! $bowlerName strikes! $batterName departs — $dismissalText!",
                "${fhPrefix}GOT HIM! Massive roar from the crowd! $batterName walks back ($dismissalText).",
                "${fhPrefix}TIMBER / OUT! $speedKph kph thunderbolt from $bowlerName breaks through! $dismissalText."
            ).random(random)
            isWide -> "WIDE! $bowlerName strays off line at $speedKph kph — extra run awarded."
            runs == 6 -> listOf(
                "${fhPrefix}SIX! $batterName launches $bowlerName$shotTag clean over $shotZone into the stands!",
                "${fhPrefix}MASSIVE $shotName! Flew miles over $shotZone off $bowlerName — MAXIMUM!",
                "${fhPrefix}BOOM! $batterName smokes a $speedKph kph ball$shotTag deep into $shotZone!"
            ).random(random)
            runs == 4 -> listOf(
                "${fhPrefix}FOUR! Crisp $shotName from $batterName piercing $shotZone off $bowlerName!",
                "${fhPrefix}BOUNDARY! $batterName plays a glorious $shotName past $shotZone for four!",
                "${fhPrefix}CLASS! $batterName threads $shotZone$shotTag at $speedKph kph."
            ).random(random)
            runs == 3 -> "${fhPrefix}Three well-run! $batterName plays a $shotName into $shotZone and they hustle back."
            runs == 2 -> "${fhPrefix}Good running — two runs through $shotZone$shotTag as the fielder chases hard."
            runs == 1 -> "${fhPrefix}$batterName works the $speedKph kph delivery$shotTag to $shotZone for a single."
            else -> listOf(
                "${fhPrefix}Dot ball! Tight $speedKph kph line from $bowlerName — $shotName straight to $shotZone.",
                "${fhPrefix}No run — beaten on the outside edge by a sharp $speedKph kph ball from $bowlerName!",
                "${fhPrefix}Solid ${shotName.ifBlank { "defense" }} by $batterName against $bowlerName ($speedKph kph)."
            ).random(random)
        }
    }

    /** Returns batting team win probability from 5..95%. */
    fun calculateWinProbability(
        inningsNumber: Int,
        score: Int,
        wickets: Int,
        ballsBowled: Int,
        totalBalls: Int,
        target: Int?
    ): Int {
        if (inningsNumber == 1 || target == null) {
            val parRate = if (totalBalls <= 60) 1.75 else if (totalBalls <= 120) 1.40 else 0.92
            val expected = (ballsBowled * parRate).coerceAtLeast(1.0)
            val delta = ((score - expected) / expected) * 28.0 - wickets * 4.2
            return (50.0 + delta).toInt().coerceIn(10, 90)
        }
        val runsNeeded = target - score
        val ballsLeft = (totalBalls - ballsBowled).coerceAtLeast(0)
        if (runsNeeded <= 0) return 99
        if (wickets >= 10 || ballsLeft == 0) return 1

        val rrr = runsNeeded / (ballsLeft / 6.0).coerceAtLeast(0.16)
        val parChase = if (totalBalls <= 60) 10.5 else if (totalBalls <= 120) 8.4 else 5.6
        val wicketPenalty = (10 - wickets) * 5.2
        val rateSwing = (parChase - rrr) * 6.5
        val raw = 20.0 + wicketPenalty + rateSwing
        return raw.toInt().coerceIn(5, 95)
    }

    fun formatMatchPhase(format: Format, ballsBowled: Int, totalOvers: Int): String {
        val over = ballsBowled / 6
        if (format == Format.SHIELD) return if (over < 20) "New Ball" else "Session Play"
        val ppEnd = if (format == Format.T10) 3 else (totalOvers * 0.30).toInt().coerceAtLeast(2)
        val doStart = if (format == Format.T10) (totalOvers - 3).coerceAtLeast(ppEnd + 1) else (totalOvers * 0.75).toInt().coerceAtLeast(ppEnd + 1)
        return when {
            over < ppEnd -> "POWERPLAY"
            over >= doStart -> "DEATH OVERS"
            else -> "MIDDLE OVERS"
        }
    }

    fun compactSeed(vararg parts: Any): Int = abs(parts.joinToString("_").hashCode())
}
