package com.example.engine

import com.example.data.CareerSaveData
import com.example.model.BattingStyle
import com.example.model.Format
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.TeamFormatLineups

object LineupManager {
    fun isLongFormat(format: Format): Boolean = format == Format.SHIELD || format == Format.ODI

    fun getMaxOversForFormat(format: Format): Int = when (format) {
        Format.T10 -> 10
        Format.T20, Format.WLT20 -> 20
        Format.ODI -> 50
        Format.SHIELD -> 90
    }

    fun getOverLimitForFormat(format: Format): Int = when (format) {
        Format.T10 -> 2
        Format.T20, Format.WLT20 -> 4
        Format.ODI -> 10
        Format.SHIELD -> 25
    }

    fun getMaxForeignPlayersForFormat(format: Format): Int = CoreUtils.getMaxForeignPlayersForFormat(format)

    fun getTestBatterScore(p: Player): Double {
        var score = p.battingSkill * 1.5
        if (p.style == BattingStyle.DEFENSIVE) score += 20
        if (p.style == BattingStyle.NORMAL) score += 12
        if (p.style == BattingStyle.AGGRESSIVE) score -= 8
        if (p.isOpener) score += 10
        score += (p.form - 70) * 0.2
        return score
    }

    fun getLimitedOversBatterScore(p: Player): Double {
        var score = p.battingSkill * 1.2
        if (p.style == BattingStyle.AGGRESSIVE || p.style == BattingStyle.NA) score += 20
        if (p.isPowerHitter) score += 15
        if (p.isFinisher) score += 12
        if (p.style == BattingStyle.DEFENSIVE) score -= 10
        score += (p.form - 70) * 0.2
        return score
    }

    fun generateFormatPresets(squad: List<Player>, format: Format): TeamFormatLineups {
        if (squad.isEmpty()) return TeamFormatLineups()
        val maxForeign = getMaxForeignPlayersForFormat(format)
        val longFmt = isLongFormat(format)
        val healthy = squad.filter { it.injury == null }
        val pool = if (healthy.size >= 11) healthy else squad

        fun pickXI(
            minBatters: Int,
            minAR: Int,
            minBowlers: Int,
            forced: List<Player> = emptyList(),
            extraSort: Comparator<Player>
        ): List<String> {
            val selectedIds = LinkedHashSet<String>()
            var foreignCount = 0
            var emergingCount = 0

            fun tryAdd(p: Player): Boolean {
                if (p.id in selectedIds) return false
                if (p.isForeign && foreignCount >= maxForeign) return false
                if (p.isEmerging && emergingCount >= 1) return false
                selectedIds.add(p.id)
                if (p.isForeign) foreignCount++
                if (p.isEmerging) emergingCount++
                return true
            }

            forced.forEach { tryAdd(it) }

            // 1 WK
            pool.filter { it.role == PlayerRole.WICKET_KEEPER }
                .sortedByDescending { it.battingSkill }
                .firstOrNull { tryAdd(it) }

            // 2 Openers
            var opAdded = 0
            pool.filter { it.isOpener || it.role == PlayerRole.BATSMAN }
                .sortedByDescending {
                    (if (it.isOpener) 25.0 else 0.0) +
                        if (longFmt) getTestBatterScore(it) else getLimitedOversBatterScore(it)
                }
                .forEach { if (opAdded < 2 && tryAdd(it)) opAdded++ }

            // Specialist Batters
            var batAdded = 0
            pool.filter { it.role == PlayerRole.BATSMAN }
                .sortedByDescending { if (longFmt) getTestBatterScore(it) else getLimitedOversBatterScore(it) }
                .forEach { if (batAdded < minBatters && tryAdd(it)) batAdded++ }

            // All-Rounders
            var arAdded = 0
            pool.filter { it.role == PlayerRole.ALL_ROUNDER }
                .sortedByDescending { it.battingSkill + it.secondarySkill }
                .forEach { if (arAdded < minAR && tryAdd(it)) arAdded++ }

            // Specialist Bowlers
            var bowlAdded = 0
            pool.filter { it.role == PlayerRole.FAST_BOWLER || it.role == PlayerRole.SPIN_BOWLER }
                .sortedByDescending { it.secondarySkill + if (!longFmt && it.isDeathBowler) 10 else 0 }
                .forEach { if (bowlAdded < minBowlers && tryAdd(it)) bowlAdded++ }

            // Fill remaining to 11
            pool.sortedWith(extraSort).forEach {
                if (selectedIds.size < 11) tryAdd(it)
            }
            if (selectedIds.size < 11) {
                pool.forEach { if (selectedIds.size < 11) selectedIds.add(it.id) }
            }

            // Logical batting order: Openers -> Bat/WK -> AR -> Bowlers
            val pickedPlayers = selectedIds.mapNotNull { id -> pool.firstOrNull { it.id == id } }
            val ordered = mutableListOf<Player>()
            fun push(p: Player) { if (ordered.none { it.id == p.id }) ordered.add(p) }
            pickedPlayers.filter { it.isOpener }.take(2).forEach(::push)
            pickedPlayers.filter { it.role == PlayerRole.BATSMAN || it.role == PlayerRole.WICKET_KEEPER }
                .sortedByDescending { it.battingSkill }.forEach(::push)
            pickedPlayers.filter { it.role == PlayerRole.ALL_ROUNDER }
                .sortedByDescending { it.battingSkill }.forEach(::push)
            pickedPlayers.filter { it.role == PlayerRole.FAST_BOWLER || it.role == PlayerRole.SPIN_BOWLER }
                .sortedByDescending { it.battingSkill }.forEach(::push)
            pickedPlayers.forEach(::push)
            return ordered.take(11).map { it.id }
        }

        val lu1 = pickXI(
            minBatters = 3,
            minAR = 2,
            minBowlers = 3,
            extraSort = compareByDescending {
                if (longFmt) getTestBatterScore(it) + it.secondarySkill * 0.6
                else getLimitedOversBatterScore(it) + it.secondarySkill * 0.6
            }
        )

        val benchCandidates = pool.filter { it.id !in lu1 }.sortedByDescending { it.form }.take(4)
        val lu2 = pickXI(
            minBatters = 2,
            minAR = 2,
            minBowlers = 3,
            forced = benchCandidates,
            extraSort = compareByDescending { it.form + it.potential * 0.3 }
        )

        val lu3 = pickXI(
            minBatters = 2,
            minAR = 2,
            minBowlers = 4,
            extraSort = compareByDescending { it.secondarySkill * 1.4 + it.battingSkill * 0.4 }
        )

        return TeamFormatLineups(lu1 = lu1, lu2 = lu2, lu3 = lu3, active = "LU1")
    }

    fun getTeamLineupPresets(
        save: CareerSaveData,
        teamId: String,
        format: Format,
        squad: List<Player>
    ): TeamFormatLineups {
        val stored = save.lineups[teamId]?.get(format.name)
        val validIds = squad.map { it.id }.toSet()
        if (stored != null && stored.lu1.size == 11 && stored.lu1.all { it in validIds }) {
            return stored
        }
        return generateFormatPresets(squad, format)
    }

    fun countForeign(players: List<Player>): Int = players.count { it.isForeign }
    fun countEmerging(players: List<Player>): Int = players.count { it.isEmerging }
}
