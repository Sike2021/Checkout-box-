package com.example.engine

import com.example.model.BattingStyle
import com.example.model.Format
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.PlayerStats
import com.example.model.Team
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object InactivePlayerStatsEngine {
    fun generateSimulated5MatchStats(player: Player, format: Format): PlayerStats {
        val isBatter = player.role == PlayerRole.BATSMAN || player.role == PlayerRole.WICKET_KEEPER
        val isAllRounder = player.role == PlayerRole.ALL_ROUNDER
        val isBowler = player.role == PlayerRole.FAST_BOWLER || player.role == PlayerRole.SPIN_BOWLER

        val batSkill = player.battingSkill.coerceIn(30, 99)
        val bowlSkill = player.secondarySkill.coerceIn(30, 99)
        val batNorm = batSkill / 100.0
        val bowlNorm = bowlSkill / 100.0
        val formNorm = player.form.coerceAtLeast(1) / 100.0
        val matches = 5

        return when (format) {
            Format.T10 -> {
                var innBat = 0; var runs = 0; var hs = 0; var balls = 0; var outs = 0
                var fours = 0; var sixes = 0; var thirties = 0; var fifties = 0
                if (isBatter || isAllRounder) {
                    innBat = if (isBatter) 5 else 4
                    outs = max(1, innBat - if (batNorm > 0.8) 2 else 1)
                    val avgPerInn = 14 + (batNorm * 22) * formNorm
                    runs = (innBat * avgPerInn).roundToInt()
                    val sr = 135 + (batNorm * 45) + if (player.style == BattingStyle.AGGRESSIVE) 15 else if (player.style == BattingStyle.DEFENSIVE) -15 else 0
                    balls = max(runs, ((runs / sr) * 100).roundToInt())
                    hs = min(runs, (runs * 0.42 + 12).roundToInt())
                    fours = max(1, (runs * 0.11).roundToInt())
                    sixes = max(1, (runs * 0.08).roundToInt())
                    thirties = if (runs >= 60) (if (hs >= 50) 1 else min(2, runs / 35)) else 0
                    fifties = if (hs >= 50) 1 else 0
                } else {
                    innBat = 2; outs = 2
                    runs = (8 + batNorm * 12).roundToInt()
                    balls = (runs * 0.85).roundToInt()
                    hs = runs; fours = 1
                }
                var innBowl = 0; var bBowled = 0; var rConc = 0; var wkts = 0; var bbW = 0; var bbR = 0; var threeW = 0
                if (isBowler || isAllRounder) {
                    innBowl = 5
                    bBowled = if (isBowler) 60 else 48
                    val econ = CoreUtils.round2(11.8 - (bowlNorm * 3.5) * formNorm)
                    rConc = ((bBowled / 6.0) * econ).roundToInt()
                    wkts = max(1, ((if (isBowler) 3.5 else 2.5) + (bowlNorm * 4.5) * formNorm).roundToInt())
                    bbW = min(wkts, max(1, (wkts * 0.55).roundToInt()))
                    bbR = max(6, (bbW * econ * 0.85).roundToInt())
                    threeW = if (bbW >= 3) 1 else 0
                }
                buildStats(matches, innBat, innBowl, runs, hs, balls, outs, fours, sixes, thirties, fifties, 0,
                    if (fifties > 0) 19 + floor((100 - batSkill) * 0.12).toInt() else 0, 0,
                    wkts, bBowled, rConc, bbW, bbR, threeW, 0, if (isBatter) 2 else 1,
                    if (runs > 120 || wkts >= 6) 1 else 0)
            }
            Format.T20, Format.WLT20 -> {
                var innBat = 0; var runs = 0; var hs = 0; var balls = 0; var outs = 0
                var fours = 0; var sixes = 0; var thirties = 0; var fifties = 0
                if (isBatter || isAllRounder) {
                    innBat = 5
                    outs = max(1, if (isBatter) 4 else 3)
                    val avgVal = 22 + (batNorm * 30) * formNorm
                    runs = (outs * avgVal).roundToInt()
                    val sr = 125 + (batNorm * 38) + if (player.style == BattingStyle.AGGRESSIVE) 12 else if (player.style == BattingStyle.DEFENSIVE) -12 else 0
                    balls = ((runs / sr) * 100).roundToInt()
                    hs = min(runs, (runs * 0.48 + 18).roundToInt())
                    fours = max(2, (runs * 0.10).roundToInt())
                    sixes = max(1, (runs * 0.05).roundToInt())
                    fifties = if (hs >= 50) (if (runs > 150) 2 else 1) else 0
                    thirties = min(3, runs / 40)
                } else {
                    innBat = 2; outs = 2
                    runs = (12 + batNorm * 18).roundToInt()
                    balls = (runs * 0.9).roundToInt()
                    hs = runs; fours = 1
                }
                var innBowl = 0; var bBowled = 0; var rConc = 0; var wkts = 0; var bbW = 0; var bbR = 0; var threeW = 0
                if (isBowler || isAllRounder) {
                    innBowl = 5
                    bBowled = if (isBowler) 120 else 96
                    val econ = CoreUtils.round2(9.2 - (bowlNorm * 2.6) * formNorm)
                    rConc = ((bBowled / 6.0) * econ).roundToInt()
                    wkts = max(2, ((if (isBowler) 4.5 else 3.0) + (bowlNorm * 5.5) * formNorm).roundToInt())
                    bbW = min(wkts, max(2, (wkts * 0.5).roundToInt()))
                    bbR = max(14, (bbW * econ * 0.9).roundToInt())
                    threeW = if (bbW >= 3) 1 else 0
                }
                buildStats(matches, innBat, innBowl, runs, hs, balls, outs, fours, sixes, thirties, fifties, 0,
                    if (fifties > 0) 26 + floor((100 - batSkill) * 0.15).toInt() else 0, 0,
                    wkts, bBowled, rConc, bbW, bbR, threeW, 0, if (isBatter) 3 else 1,
                    if (runs > 160 || wkts >= 8) 1 else 0)
            }
            Format.ODI -> {
                var innBat = 0; var runs = 0; var hs = 0; var balls = 0; var outs = 0
                var fours = 0; var sixes = 0; var fifties = 0; var hundreds = 0
                if (isBatter || isAllRounder) {
                    innBat = 5; outs = 4
                    val avgVal = 28 + (batNorm * 36) * formNorm
                    runs = (outs * avgVal).roundToInt()
                    val sr = 80 + (batNorm * 25) + if (player.style == BattingStyle.AGGRESSIVE) 8 else if (player.style == BattingStyle.DEFENSIVE) -8 else 0
                    balls = ((runs / sr) * 100).roundToInt()
                    hs = min(runs, (runs * 0.52 + 25).roundToInt())
                    fours = max(3, (runs * 0.09).roundToInt())
                    sixes = max(0, (runs * 0.02).roundToInt())
                    hundreds = if (hs >= 100) 1 else 0
                    fifties = if (hs >= 50) (if (hundreds > 0) (if (runs > 220) 1 else 0) else min(2, runs / 70)) else 0
                } else {
                    innBat = 3; outs = 3
                    runs = (20 + batNorm * 25).roundToInt()
                    balls = (runs * 1.2).roundToInt()
                    hs = min(runs, 18); fours = 2
                }
                var innBowl = 0; var bBowled = 0; var rConc = 0; var wkts = 0; var bbW = 0; var bbR = 0
                if (isBowler || isAllRounder) {
                    innBowl = 5
                    bBowled = if (isBowler) 270 else 210
                    val econ = CoreUtils.round2(5.8 - (bowlNorm * 1.6) * formNorm)
                    rConc = ((bBowled / 6.0) * econ).roundToInt()
                    wkts = max(2, ((if (isBowler) 5.5 else 4.0) + (bowlNorm * 6.5) * formNorm).roundToInt())
                    bbW = min(wkts, max(2, (wkts * 0.45 + 1).roundToInt()))
                    bbR = max(25, (bbW * econ * 1.1).roundToInt())
                }
                buildStats(matches, innBat, innBowl, runs, hs, balls, outs, fours, sixes, 0, fifties, hundreds,
                    if (fifties > 0) 34 + floor((100 - batSkill) * 0.22).toInt() else 0,
                    if (hundreds > 0) 72 + floor((100 - batSkill) * 0.38).toInt() else 0,
                    wkts, bBowled, rConc, bbW, bbR, if (bbW >= 3) 1 else 0, if (bbW >= 5) 1 else 0,
                    if (isBatter) 3 else 1, if (runs > 220 || wkts >= 9) 1 else 0)
            }
            Format.SHIELD -> {
                var innBat = 0; var runs = 0; var hs = 0; var balls = 0; var outs = 0
                var fours = 0; var sixes = 0; var fifties = 0; var hundreds = 0
                if (isBatter || isAllRounder) {
                    innBat = 8; outs = 7
                    val avgVal = 30 + (batNorm * 38) * formNorm
                    runs = (outs * avgVal).roundToInt()
                    val sr = 48 + (batNorm * 18) + if (player.style == BattingStyle.AGGRESSIVE) 6 else if (player.style == BattingStyle.DEFENSIVE) -6 else 0
                    balls = ((runs / sr) * 100).roundToInt()
                    hs = min(runs, (runs * 0.42 + 45).roundToInt())
                    fours = max(10, (runs * 0.11).roundToInt())
                    sixes = max(0, (runs * 0.01).roundToInt())
                    hundreds = max(0, min(2, runs / 180))
                    fifties = min(3, max(1, (runs - hundreds * 100) / 60))
                } else {
                    innBat = 6; outs = 6
                    runs = (40 + batNorm * 45).roundToInt()
                    balls = (runs * 1.8).roundToInt()
                    hs = min(runs, 28); fours = 4
                }
                var innBowl = 0; var bBowled = 0; var rConc = 0; var wkts = 0; var bbW = 0; var bbR = 0
                if (isBowler || isAllRounder) {
                    innBowl = 9
                    bBowled = if (isBowler) 840 else 540
                    val econ = CoreUtils.round2(3.4 - (bowlNorm * 0.8) * formNorm)
                    rConc = ((bBowled / 6.0) * econ).roundToInt()
                    wkts = max(5, ((if (isBowler) 14 else 9) + (bowlNorm * 12) * formNorm).roundToInt())
                    bbW = min(wkts, max(3, (wkts * 0.32 + 2).roundToInt()))
                    bbR = max(40, (bbW * econ * 1.25).roundToInt())
                }
                buildStats(matches, innBat, innBowl, runs, hs, balls, outs, fours, sixes, 0, fifties, hundreds,
                    if (fifties > 0) 58 + floor((100 - batSkill) * 0.35).toInt() else 0,
                    if (hundreds > 0) 125 + floor((100 - batSkill) * 0.5).toInt() else 0,
                    wkts, bBowled, rConc, bbW, bbR, if (bbW >= 3) 1 else 0, if (bbW >= 5) 1 else 0,
                    if (isBatter) 5 else 2, if (runs > 350 || wkts >= 20) 1 else 0)
            }
        }
    }

    private fun buildStats(
        matches: Int, innBat: Int, innBowl: Int, runs: Int, hs: Int, balls: Int, outs: Int,
        fours: Int, sixes: Int, thirties: Int, fifties: Int, hundreds: Int,
        fastestFifty: Int, fastestHundred: Int,
        wkts: Int, bBowled: Int, rConc: Int, bbW: Int, bbR: Int,
        threeW: Int, fiveW: Int, catches: Int, mom: Int
    ): PlayerStats {
        val avg = if (outs > 0) CoreUtils.round2(runs.toDouble() / outs) else runs.toDouble()
        val sr = if (balls > 0) CoreUtils.round2((runs.toDouble() / balls) * 100.0) else 0.0
        val econ = if (bBowled > 0) CoreUtils.round2(rConc.toDouble() / (bBowled / 6.0)) else 0.0
        val bAvg = if (wkts > 0) CoreUtils.round2(rConc.toDouble() / wkts) else 0.0
        return PlayerStats(
            matches = matches,
            inningsBatting = innBat,
            inningsBowling = innBowl,
            runs = runs,
            highestScore = hs,
            average = avg,
            strikeRate = sr,
            ballsFaced = balls,
            dismissals = outs,
            hundreds = hundreds,
            fifties = fifties,
            thirties = thirties,
            fours = fours,
            sixes = sixes,
            fastestFifty = fastestFifty,
            fastestHundred = fastestHundred,
            wickets = wkts,
            economy = econ,
            bestBowling = if (bbW > 0) "$bbW/$bbR" else "-",
            bestBowlingWickets = bbW,
            bestBowlingRuns = bbR,
            bowlingAverage = bAvg,
            ballsBowled = bBowled,
            runsConceded = rConc,
            threeWicketHauls = threeW,
            fiveWicketHauls = fiveW,
            catches = catches,
            runOuts = 0,
            manOfTheMatchAwards = mom
        )
    }

    fun populateStatsForInactivePlayers(players: List<Player>): List<Player> {
        val activeFormats = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)
        return players.map { p ->
            val updated = p.stats.toMutableMap()
            activeFormats.forEach { f ->
                val cur = updated[f]
                if (cur == null || cur.matches == 0) {
                    updated[f] = generateSimulated5MatchStats(p, f)
                }
            }
            p.copy(stats = updated)
        }
    }

    fun autoAssignTeamCaptainsAndViceCaptains(teams: List<Team>): List<Team> {
        val activeFormats = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)
        return teams.map { team ->
            if (team.squad.isEmpty()) return@map team
            val scored = team.squad.map { p ->
                val topSkill = max(p.battingSkill, p.secondarySkill)
                val ageBonus = if (p.age in 24..34) 10 else 5
                val roleBonus = when (p.role) {
                    PlayerRole.ALL_ROUNDER -> 6
                    PlayerRole.BATSMAN -> 4
                    else -> 2
                }
                p to (topSkill * 0.6 + p.form * 0.25 + ageBonus + roleBonus)
            }.sortedByDescending { it.second }

            val captain = scored.first().first
            val viceCaptain = scored.firstOrNull { it.first.id != captain.id }?.first ?: captain
            team.copy(
                captains = activeFormats.associateWith { captain.id },
                viceCaptains = activeFormats.associateWith { viceCaptain.id }
            )
        }
    }
}
