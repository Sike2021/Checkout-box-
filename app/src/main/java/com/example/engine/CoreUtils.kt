package com.example.engine

import com.example.model.BattingStyle
import com.example.model.Format
import com.example.model.MatchFixture
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.PlayerStats
import com.example.model.Team
import java.util.Calendar
import java.util.Locale
import kotlin.math.abs

data class FormatPitchModifier(val runRate: Double, val wicketChance: Double)

data class PitchModifier(
    val byFormat: Map<Format, FormatPitchModifier>,
    val paceBonus: Double,
    val spinBonus: Double,
    val chasePenalty: Double,
    val deterioration: Double,
    val unpredictability: Double
)

object CoreUtils {
    val PITCH_MODIFIERS: Map<String, PitchModifier> = mapOf(
        "50m Action Track" to PitchModifier(
            mapOf(
                Format.T10 to FormatPitchModifier(4.80, 1.15),
                Format.T20 to FormatPitchModifier(4.20, 1.20),
                Format.ODI to FormatPitchModifier(2.80, 1.10),
                Format.SHIELD to FormatPitchModifier(1.20, 0.90),
                Format.WLT20 to FormatPitchModifier(4.30, 1.15)
            ),
            paceBonus = 0.05, spinBonus = 0.0, chasePenalty = 1.0, deterioration = 0.01, unpredictability = 0.0
        ),
        "Balanced Sporting Pitch" to PitchModifier(
            mapOf(
                Format.T10 to FormatPitchModifier(4.20, 1.20),
                Format.T20 to FormatPitchModifier(3.85, 1.20),
                Format.ODI to FormatPitchModifier(2.45, 1.15),
                Format.SHIELD to FormatPitchModifier(1.00, 1.00),
                Format.WLT20 to FormatPitchModifier(3.90, 1.20)
            ),
            paceBonus = 0.0, spinBonus = 0.0, chasePenalty = 1.0, deterioration = 0.02, unpredictability = 0.0
        ),
        "Dusty Spinner's Haven" to PitchModifier(
            mapOf(
                Format.T10 to FormatPitchModifier(3.50, 1.35),
                Format.T20 to FormatPitchModifier(3.10, 1.40),
                Format.ODI to FormatPitchModifier(2.10, 1.25),
                Format.SHIELD to FormatPitchModifier(0.90, 1.15),
                Format.WLT20 to FormatPitchModifier(3.15, 1.38)
            ),
            paceBonus = -0.05, spinBonus = 0.15, chasePenalty = 0.95, deterioration = 0.10, unpredictability = 0.005
        ),
        "Green Top" to PitchModifier(
            mapOf(
                Format.T10 to FormatPitchModifier(3.80, 1.40),
                Format.T20 to FormatPitchModifier(3.30, 1.45),
                Format.ODI to FormatPitchModifier(2.20, 1.30),
                Format.SHIELD to FormatPitchModifier(0.85, 1.20),
                Format.WLT20 to FormatPitchModifier(3.35, 1.42)
            ),
            paceBonus = 0.15, spinBonus = -0.05, chasePenalty = 1.0, deterioration = 0.05, unpredictability = 0.0
        ),
        "Batting Paradise" to PitchModifier(
            mapOf(
                Format.T10 to FormatPitchModifier(5.00, 1.00),
                Format.T20 to FormatPitchModifier(4.40, 1.00),
                Format.ODI to FormatPitchModifier(2.85, 1.00),
                Format.SHIELD to FormatPitchModifier(1.20, 0.85),
                Format.WLT20 to FormatPitchModifier(4.50, 1.00)
            ),
            paceBonus = 0.0, spinBonus = 0.0, chasePenalty = 1.0, deterioration = 0.0, unpredictability = 0.0
        ),
        "Dead Slow Track" to PitchModifier(
            mapOf(
                Format.T10 to FormatPitchModifier(3.20, 1.30),
                Format.T20 to FormatPitchModifier(2.75, 1.30),
                Format.ODI to FormatPitchModifier(2.00, 1.20),
                Format.SHIELD to FormatPitchModifier(0.80, 1.10),
                Format.WLT20 to FormatPitchModifier(2.80, 1.30)
            ),
            paceBonus = -0.05, spinBonus = 0.10, chasePenalty = 1.0, deterioration = 0.05, unpredictability = 0.0
        ),
        "Cracked Worn Surface" to PitchModifier(
            mapOf(
                Format.T10 to FormatPitchModifier(3.60, 1.35),
                Format.T20 to FormatPitchModifier(3.30, 1.40),
                Format.ODI to FormatPitchModifier(2.20, 1.30),
                Format.SHIELD to FormatPitchModifier(0.75, 1.25),
                Format.WLT20 to FormatPitchModifier(3.30, 1.40)
            ),
            paceBonus = 0.05, spinBonus = 0.10, chasePenalty = 0.98, deterioration = 0.15, unpredictability = 0.015
        )
    )

    fun formatOvers(balls: Int): String = "${balls / 6}.${balls % 6}"

    fun getRoleFullName(role: PlayerRole): String = role.label

    fun getBattingStyleLabel(style: BattingStyle): String = when (style) {
        BattingStyle.AGGRESSIVE -> "Aggressive"
        BattingStyle.DEFENSIVE -> "Defensive"
        BattingStyle.NORMAL -> "Balanced"
        BattingStyle.NA -> "Dynamic"
    }

    fun getMaxForeignPlayersForFormat(format: Format): Int = when (format) {
        Format.T10 -> 5
        Format.T20, Format.WLT20 -> 4
        Format.ODI, Format.SHIELD -> 3
    }

    fun getPlayerById(id: String, allPlayers: List<Player>): Player? =
        allPlayers.firstOrNull { it.id == id }

    fun resolvePlayerHandedness(
        id: String?,
        name: String?,
        bowlingSubType: String? = null,
        battingHand: String? = null,
        bowlingHand: String? = null
    ): Pair<String, String> {
        var bat = battingHand ?: "R"
        var bowl = bowlingHand ?: "R"

        if (battingHand == null) {
            val lowerName = (name ?: "").lowercase(Locale.ROOT)
            val leftBatters = listOf(
                "warner", "head", "pant", "jadeja", "dhawan", "yuvraj", "shakib", "pooran",
                "de kock", "miller", "conway", "langer", "gilchrist", "gayle", "lara", "stokes",
                "moeen", "curran", "malan", "raina", "kishan", "jaiswal", "khawaja", "carey",
                "stoinis", "fakhar", "imam", "sohaib", "shan"
            )
            if (leftBatters.any { lowerName.contains(it) }) {
                bat = "L"
            } else if (!id.isNullOrEmpty()) {
                var hash = 0
                for (ch in id) hash = (hash * 31 + ch.code)
                if (abs(hash) % 100 < 22) bat = "L"
            }
        }

        if (bowlingHand == null) {
            val lowerName = (name ?: "").lowercase(Locale.ROOT)
            val sub = (bowlingSubType ?: "").lowercase(Locale.ROOT)
            val leftBowlers = listOf(
                "starc", "boult", "shaheen", "amir", "mustafizur", "kuldeep", "jadeja", "axar",
                "santner", "afridi", "wahab", "johnson", "zaheer", "natarajan", "arshdeep",
                "curran", "willey", "mir hamza", "topley", "sipamla"
            )
            if (sub.contains("laos") || sub.contains("lac") || leftBowlers.any { lowerName.contains(it) }) {
                bowl = "L"
            } else if (!id.isNullOrEmpty()) {
                val seed = "${id}_bowl"
                var hash = 0
                for (ch in seed) hash = (hash * 31 + ch.code)
                if (abs(hash) % 100 < 18) bowl = "L"
            }
        }
        return bat to bowl
    }

    fun resolveBowlerStyle(player: Player?, speed: Int? = null, commentary: String? = null): String {
        if (speed != null && speed > 0) {
            if (speed < 112) return "SPIN"
            if (speed >= 125) return "FAST"
        }
        val comm = (commentary ?: "").lowercase(Locale.ROOT)
        if (listOf("spin", "turn", "drift", "flight", "googly", "doosra", "carrom", "offbreak", "legbreak", "loop", "tossed up").any { comm.contains(it) }) {
            return "SPIN"
        }
        if (player?.role == PlayerRole.SPIN_BOWLER) return "SPIN"
        val sub = player?.bowlingSubType?.code.orEmpty()
        if (sub in listOf("ls", "os", "lals", "laos", "lac")) return "SPIN"
        return "FAST"
    }

    fun getFormatDateRange(format: Format, season: Int = 1): Pair<Long, Long> {
        val year = 2025 + season
        fun millis(monthZeroIndexed: Int, day: Int): Long {
            val cal = Calendar.getInstance()
            cal.set(year, monthZeroIndexed, day, 12, 0, 0)
            cal.set(Calendar.MILLISECOND, 0)
            return cal.timeInMillis
        }
        return when (format) {
            Format.T10 -> millis(Calendar.JULY, 1) to millis(Calendar.JULY, 20)
            Format.T20 -> millis(Calendar.AUGUST, 1) to millis(Calendar.SEPTEMBER, 15)
            Format.ODI -> millis(Calendar.OCTOBER, 1) to millis(Calendar.NOVEMBER, 15)
            Format.SHIELD -> millis(Calendar.DECEMBER, 1) to millis(Calendar.JANUARY, 25)
            Format.WLT20 -> millis(Calendar.FEBRUARY, 1) to millis(Calendar.FEBRUARY, 28)
        }
    }

    fun generateLeagueSchedule(
        teams: List<Team>,
        format: Format,
        doubleRoundRobin: Boolean = true,
        season: Int = 1
    ): List<MatchFixture> {
        if (teams.size < 2) return emptyList()
        val matches = mutableListOf<MatchFixture>()
        var counter = 1

        if (format == Format.T10) {
            val byName = { n: String -> teams.firstOrNull { it.name.equals(n, ignoreCase = true) } }
            val seen = mutableSetOf<String>()
            fun addPair(a: Team?, b: Team?) {
                if (a == null || b == null) return
                val k1 = "${a.id}-${b.id}"
                val k2 = "${b.id}-${a.id}"
                if (k1 in seen || k2 in seen) return
                seen.add(k1)
                matches.add(MatchFixture((counter++).toString(), a.name, a.id, b.name, b.id, "Match Day ${matches.size + 1}", "Round-Robin"))
            }
            addPair(byName("Kings"), byName("Sixers"))
            addPair(byName("Hawks"), byName("Eagles"))
            addPair(byName("Stars"), byName("Gladiators"))
            addPair(byName("Knights"), byName("Lions"))
            for (i in teams.indices) {
                for (j in i + 1 until teams.size) addPair(teams[i], teams[j])
            }
        } else {
            val pairs = buildList {
                for (i in teams.indices) {
                    for (j in i + 1 until teams.size) add(teams[i] to teams[j])
                }
            }
            pairs.forEach { (a, b) ->
                matches.add(MatchFixture((counter++).toString(), a.name, a.id, b.name, b.id, "Match Day $counter", "Round-Robin"))
            }
            if (doubleRoundRobin) {
                pairs.forEach { (a, b) ->
                    matches.add(MatchFixture((counter++).toString(), b.name, b.id, a.name, a.id, "Match Day $counter", "Round-Robin"))
                }
            }
        }

        if (teams.size >= 4) {
            matches.add(MatchFixture("SF1", "1st", "", "4th", "", "Semi-Final Day", "Semi-Finals"))
            matches.add(MatchFixture("SF2", "2nd", "", "3rd", "", "Semi-Final Day", "Semi-Finals"))
            matches.add(MatchFixture("Final", "SF1 Winner", "", "SF2 Winner", "", "Finals Day", "Final"))
        } else {
            matches.add(MatchFixture("Final", "1st", "", "2nd", "", "Finals Day", "Final"))
        }

        val (start, end) = getFormatDateRange(format, season)
        val total = matches.size
        val sdf = java.text.SimpleDateFormat("d MMM", Locale.US)
        return matches.mapIndexed { idx, m ->
            val fraction = if (total > 1) idx.toDouble() / (total - 1) else 0.0
            val dt = start + (fraction * (end - start)).toLong()
            m.copy(date = sdf.format(java.util.Date(dt)))
        }
    }

    fun getPlayerBadges(player: Player): List<String> {
        val badges = linkedSetOf<String>()
        if (player.isFinisher) badges.add("Finisher")
        if (player.isPowerHitter) badges.add("Power Hitter")

        val t20 = player.stats[Format.T20]
        val odi = player.stats[Format.ODI]
        t20?.phaseStats?.batting?.let { p ->
            if (p.pp.runs > 30 && (p.pp.runs.toDouble() / p.pp.balls.coerceAtLeast(1)) * 100 > 130) {
                badges.add("Powerplay Batter")
            }
            if (p.mo.runs > 50 && p.mo.balls > 30 && (p.mo.runs.toDouble() / p.mo.dismissals.coerceAtLeast(1)) > 30) {
                badges.add("Middle Overs Anchor")
            }
            if (p.doOver.runs > 30 && (p.doOver.runs.toDouble() / p.doOver.balls.coerceAtLeast(1)) * 100 > 145) {
                badges.add("Death Overs Finisher")
            }
        }
        t20?.phaseStats?.bowling?.let { b ->
            if (b.pp.ballsBowled > 18 && (b.pp.runsConceded.toDouble() / (b.pp.ballsBowled / 6.0)) < 7.5) {
                badges.add("PP Swing Specialist")
            }
            if (b.mo.wickets > 3 && (b.mo.runsConceded.toDouble() / (b.mo.ballsBowled / 6.0).coerceAtLeast(0.1)) < 7.8) {
                badges.add("MO Spin Wizard")
            }
            if (b.doOver.wickets > 3 && (b.doOver.runsConceded.toDouble() / (b.doOver.ballsBowled / 6.0).coerceAtLeast(0.1)) < 9.8) {
                badges.add("Death Specialist")
            }
        }

        val bat = player.battingSkill
        val bowl = player.secondarySkill
        when {
            player.role == PlayerRole.BATSMAN && bat >= 73 -> badges.add("King")
            player.role == PlayerRole.BATSMAN && player.style == BattingStyle.DEFENSIVE && bat >= 65 -> badges.add("The Wall")
            player.role == PlayerRole.BATSMAN && bat in 68..72 -> badges.add("Prince")
        }
        if ((t20?.runs ?: 0) > 150 || (odi?.runs ?: 0) > 200) badges.add("Run Machine")
        if (player.role == PlayerRole.BATSMAN && player.style == BattingStyle.AGGRESSIVE && bat >= 65) badges.add("Boom Boom")
        if (player.role == PlayerRole.BATSMAN && bat >= 71) badges.add("Chase Master")

        val firstName = player.name.substringBefore(" ")
        when {
            bat >= 70 -> badges.add("Super $firstName")
            bowl >= 70 -> badges.add("$firstName Express")
            bat >= 60 || bowl >= 60 -> badges.add("$firstName Warrior")
        }

        if (badges.isEmpty()) {
            badges.add(
                when (player.role) {
                    PlayerRole.BATSMAN -> "Classic Legend"
                    PlayerRole.FAST_BOWLER -> "Pace Warrior"
                    PlayerRole.SPIN_BOWLER -> "Spin Doctor"
                    else -> "Team Champion"
                }
            )
        }
        return badges.toList()
    }

    fun aggregateStats(player: Player, formats: List<Format>): PlayerStats {
        var matches = 0
        var innBat = 0
        var innBowl = 0
        var runs = 0
        var highest = 0
        var ballsFaced = 0
        var dismissals = 0
        var hundreds = 0
        var fifties = 0
        var thirties = 0
        var fours = 0
        var sixes = 0
        var wickets = 0
        var ballsBowled = 0
        var runsConceded = 0
        var bestW = 0
        var bestR = 999
        var threeW = 0
        var fiveW = 0
        var catches = 0
        var runOuts = 0
        var mom = 0

        formats.forEach { f ->
            val s = player.stats[f] ?: return@forEach
            matches += s.matches
            innBat += s.inningsBatting
            innBowl += s.inningsBowling
            runs += s.runs
            if (s.highestScore > highest) highest = s.highestScore
            ballsFaced += s.ballsFaced
            dismissals += s.dismissals
            hundreds += s.hundreds
            fifties += s.fifties
            thirties += s.thirties
            fours += s.fours
            sixes += s.sixes
            wickets += s.wickets
            ballsBowled += s.ballsBowled
            runsConceded += s.runsConceded
            if (s.bestBowlingWickets > bestW || (s.bestBowlingWickets == bestW && s.bestBowlingRuns < bestR)) {
                bestW = s.bestBowlingWickets
                bestR = s.bestBowlingRuns
            }
            threeW += s.threeWicketHauls
            fiveW += s.fiveWicketHauls
            catches += s.catches
            runOuts += s.runOuts
            mom += s.manOfTheMatchAwards
        }

        val avg = if (dismissals > 0) round2(runs.toDouble() / dismissals) else runs.toDouble()
        val sr = if (ballsFaced > 0) round2((runs.toDouble() / ballsFaced) * 100.0) else 0.0
        val econ = if (ballsBowled > 0) round2(runsConceded.toDouble() / (ballsBowled / 6.0)) else 0.0
        val bowlAvg = if (wickets > 0) round2(runsConceded.toDouble() / wickets) else 0.0

        return PlayerStats(
            matches = matches,
            inningsBatting = innBat,
            inningsBowling = innBowl,
            runs = runs,
            highestScore = highest,
            average = avg,
            strikeRate = sr,
            ballsFaced = ballsFaced,
            dismissals = dismissals,
            hundreds = hundreds,
            fifties = fifties,
            thirties = thirties,
            fours = fours,
            sixes = sixes,
            wickets = wickets,
            economy = econ,
            bestBowling = if (bestW > 0) "$bestW/$bestR" else "-",
            bestBowlingWickets = bestW,
            bestBowlingRuns = if (bestR == 999) 0 else bestR,
            bowlingAverage = bowlAvg,
            ballsBowled = ballsBowled,
            runsConceded = runsConceded,
            threeWicketHauls = threeW,
            fiveWicketHauls = fiveW,
            catches = catches,
            runOuts = runOuts,
            manOfTheMatchAwards = mom
        )
    }

    fun round2(value: Double): Double = kotlin.math.round(value * 100.0) / 100.0
}
