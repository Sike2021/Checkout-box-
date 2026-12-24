package com.example.engine

import com.example.model.AuctionBaseTierId
import com.example.model.AuctionBaseTierInfo
import com.example.model.AuctionPoolId
import com.example.model.BowlingSubType
import com.example.model.FranchiseAiProfile
import com.example.model.FranchisePersonalityType
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.Team
import java.util.Locale
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Core economy, valuation, shortlist, 8-pool auction order, and AI personality rules
 * migrated from utils/market/marketRules.ts and utils.ts.
 */
object MarketRules {
    const val MAX_PLAYER_PRICE_CR = 40.0
    const val MARQUEE_MAX_PLAYERS = 4
    const val FRANCHISE_STARTING_PURSE_CR = 200.0
    const val FRANCHISE_MIN_SQUAD = 18
    const val FRANCHISE_MAX_SQUAD = 24
    const val FRANCHISE_MAX_NATIONAL = 15
    const val FRANCHISE_MAX_FOREIGN = 9
    const val FRANCHISE_MAX_EMERGING = 3
    const val DIRECT_SIGN_MAX_NATIONAL = 3
    const val DIRECT_SIGN_MAX_FOREIGN = 2
    const val FOREIGN_SHORTLIST_TOTAL = 100
    const val MIN_RETAINABLE_RELEASE_SQUAD = 11

    val RESTRICTED_NATIONS = setOf("india", "afghanistan")

    val ELIGIBLE_MAJOR_FOREIGN_NATIONS = listOf(
        "Australia",
        "England",
        "New Zealand",
        "Sri Lanka",
        "South Africa",
        "West Indies",
        "Bangladesh",
        "Ireland",
        "Zimbabwe"
    )

    val ASSOCIATE_NATIONS = setOf(
        "netherlands",
        "scotland",
        "usa",
        "nepal",
        "namibia",
        "oman",
        "canada",
        "uae",
        "uganda",
        "papua new guinea",
        "hong kong",
        "italy",
        "jersey",
        "kuwait"
    )

    private val SPIN_SUB_TYPES = setOf(
        BowlingSubType.LS,
        BowlingSubType.OS,
        BowlingSubType.LALS,
        BowlingSubType.LAOS,
        BowlingSubType.LAC,
        BowlingSubType.MV
    )

    fun roundCrores(value: Double): Double {
        if (!value.isFinite()) return 0.0
        return (value * 100.0).roundToInt() / 100.0
    }

    fun roundToFiveLakhs(value: Double): Double {
        if (!value.isFinite()) return 0.0
        val clamped = max(0.0, value)
        return ((clamped * 20.0).roundToInt() / 20.0).let { roundCrores(it) }
    }

    fun formatPKR(crores: Double): String {
        val safe = if (crores.isFinite()) crores else 0.0
        if (abs(safe) < 0.005) return "PKR 0"
        val sign = if (safe < 0) "-" else ""
        val absVal = abs(safe)
        return if (absVal < 1.0) {
            val lakhs = (absVal * 100.0).roundToInt()
            "${sign}PKR $lakhs L"
        } else {
            val formatted = String.format(Locale.US, "%.2f", absVal)
                .trimEnd('0')
                .trimEnd('.')
            "${sign}PKR $formatted Cr"
        }
    }

    fun getPlayerOvr(player: Player): Int {
        return max(player.battingSkill, player.secondarySkill).coerceIn(1, 99)
    }

    fun isSpinBowler(player: Player): Boolean {
        return player.role == PlayerRole.SPIN_BOWLER || player.bowlingSubType in SPIN_SUB_TYPES
    }

    fun isRestrictedNationFromDraft(nationality: String?): Boolean {
        val norm = nationality?.trim()?.lowercase(Locale.US).orEmpty()
        return norm in RESTRICTED_NATIONS
    }

    fun isAssociateNation(nationality: String?): Boolean {
        val norm = nationality?.trim()?.lowercase(Locale.US).orEmpty()
        return norm in ASSOCIATE_NATIONS
    }

    fun isEligibleShortlistNation(nationality: String?): Boolean {
        val raw = nationality?.trim().orEmpty()
        if (raw.isEmpty() || isRestrictedNationFromDraft(raw)) return false
        val isMajor = ELIGIBLE_MAJOR_FOREIGN_NATIONS.any { it.equals(raw, ignoreCase = true) }
        return isMajor || isAssociateNation(raw)
    }

    fun computeMarqueePlayerIds(players: List<Player>): Set<String> {
        return players
            .asSequence()
            .filter { !it.isEmerging && !isRestrictedNationFromDraft(it.nationality) }
            .filter { getPlayerOvr(it) >= 90 }
            .sortedWith(
                compareByDescending<Player> { getPlayerOvr(it) }
                    .thenByDescending { it.battingSkill + it.secondarySkill }
                    .thenBy { it.name }
            )
            .take(MARQUEE_MAX_PLAYERS)
            .map { it.id }
            .toSet()
    }

    fun getAuctionBaseTier(player: Player, marqueeIds: Set<String> = emptySet()): AuctionBaseTierInfo {
        val ovr = getPlayerOvr(player)
        return when {
            player.isEmerging -> AuctionBaseTierInfo(AuctionBaseTierId.EMERGING, "Emerging", 0.1, ovr)
            player.id in marqueeIds -> AuctionBaseTierInfo(AuctionBaseTierId.MARQUEE, "Marquee", 5.0, ovr)
            ovr >= 82 -> AuctionBaseTierInfo(AuctionBaseTierId.PLATINUM, "Platinum", 2.0, ovr)
            ovr >= 75 -> AuctionBaseTierInfo(AuctionBaseTierId.GOLD, "Gold", 1.0, ovr)
            ovr >= 68 -> AuctionBaseTierInfo(AuctionBaseTierId.SILVER, "Silver", 0.5, ovr)
            else -> AuctionBaseTierInfo(AuctionBaseTierId.BRONZE, "Bronze", 0.2, ovr)
        }
    }

    fun getPlayerBasePrice(player: Player, marqueeIds: Set<String> = emptySet()): Double {
        return getAuctionBaseTier(player, marqueeIds).basePriceCr
    }

    fun getPlayerMarketPrice(player: Player, marqueeIds: Set<String> = emptySet()): Double {
        val tierInfo = getAuctionBaseTier(player, marqueeIds)
        val ovr = tierInfo.ovr
        val base = tierInfo.basePriceCr

        var anchor = when (tierInfo.tier) {
            AuctionBaseTierId.EMERGING -> 0.10 + ((ovr - 50).coerceIn(0, 35) / 35.0) * 0.35
            AuctionBaseTierId.MARQUEE -> 26.0 + ((ovr - 90).coerceIn(0, 9) / 9.0) * 7.0
            AuctionBaseTierId.PLATINUM -> 16.0 + ((ovr - 82).coerceIn(0, 12) / 12.0) * 13.0
            AuctionBaseTierId.GOLD -> 4.5 + ((ovr - 75).coerceIn(0, 7) / 7.0) * 6.5
            AuctionBaseTierId.SILVER -> 1.1 + ((ovr - 68).coerceIn(0, 7) / 7.0) * 2.2
            AuctionBaseTierId.BRONZE -> 0.25 + ((ovr - 50).coerceIn(0, 18) / 18.0) * 0.65
        }

        // Role & trait premiums
        if (!player.isEmerging) {
            if (player.role == PlayerRole.ALL_ROUNDER) anchor += 1.6
            if (player.role == PlayerRole.WICKET_KEEPER && ovr >= 78) anchor += 0.9
            if (player.isPowerHitter) anchor += 2.0
            if (player.isFinisher) anchor += 1.5
            if (player.isDeathBowler) anchor += 1.0
        }

        // Age adjustment: peak bonus / steep veteran curve from age 32+
        if (player.age >= 32) {
            val yearsOver = player.age - 31
            val penaltyFactor = max(0.52, 1.0 - yearsOver * 0.08)
            anchor *= penaltyFactor
        } else if (player.age in 21..25 && !player.isEmerging && ovr >= 75) {
            anchor *= 1.06
        }

        // Subtle deterministic variance per player id so identical OVRs feel distinct
        val hashMod = (abs(player.id.hashCode()) % 11) - 5 // -5..+5
        anchor *= (1.0 + hashMod * 0.012)

        return roundToFiveLakhs(anchor.coerceIn(base, MAX_PLAYER_PRICE_CR))
    }

    fun getDirectSigningAskingPrice(player: Player, marqueeIds: Set<String> = emptySet()): Double {
        val ovr = getPlayerOvr(player)
        val floor = when {
            player.isEmerging -> 0.1
            ovr >= 82 -> 8.0
            ovr >= 75 -> 3.0
            ovr >= 68 -> 1.0
            else -> 0.2
        }
        val market = getPlayerMarketPrice(player, marqueeIds)
        val demandMultiplier = when (player.role) {
            PlayerRole.ALL_ROUNDER -> 1.18
            PlayerRole.FAST_BOWLER -> if (player.isDeathBowler) 1.14 else 1.08
            PlayerRole.WICKET_KEEPER -> 1.10
            PlayerRole.SPIN_BOWLER -> 1.07
            PlayerRole.BATSMAN -> 1.05
        }
        val asking = max(floor, market * demandMultiplier)
        return roundToFiveLakhs(min(MAX_PLAYER_PRICE_CR, asking))
    }

    fun getDirectFreeAgentPrice(player: Player, marqueeIds: Set<String> = emptySet()): Double {
        val floor = if (player.isEmerging) 0.1 else 0.2
        val base = getPlayerBasePrice(player, marqueeIds)
        return roundToFiveLakhs(max(floor, base))
    }

    fun getDynamicPlayerValuation(
        player: Player,
        marqueeIds: Set<String> = emptySet(),
        contractPrices: Map<String, Double> = emptyMap(),
        scarcityBonus: Double = 1.0
    ): Double {
        val market = getPlayerMarketPrice(player, marqueeIds)
        val contract = contractPrices[player.id] ?: player.contractPrice
        val formMultiplier = 0.90 + (player.form.coerceIn(40, 100) - 40) / 300.0
        val blended = if (contract > 0.0) {
            market * 0.72 + contract * 0.28
        } else {
            market
        }
        val floor = getPlayerBasePrice(player, marqueeIds)
        return roundToFiveLakhs((blended * formMultiplier * scarcityBonus).coerceIn(floor, MAX_PLAYER_PRICE_CR))
    }

    fun getForeignRoleBucket(player: Player): String {
        return when {
            player.role == PlayerRole.WICKET_KEEPER -> "WK"
            isSpinBowler(player) -> "SPIN"
            player.role == PlayerRole.FAST_BOWLER -> "PACE"
            else -> "BAT"
        }
    }

    fun getAuctionPoolForPlayer(player: Player): AuctionPoolId {
        val foreign = player.isForeign
        return when {
            player.role == PlayerRole.WICKET_KEEPER -> if (foreign) AuctionPoolId.FOR_WK else AuctionPoolId.NAT_WK
            isSpinBowler(player) -> if (foreign) AuctionPoolId.FOR_SPIN else AuctionPoolId.NAT_SPIN
            player.role == PlayerRole.FAST_BOWLER -> if (foreign) AuctionPoolId.FOR_PACE else AuctionPoolId.NAT_PACE
            else -> if (foreign) AuctionPoolId.FOR_BAT else AuctionPoolId.NAT_BAT
        }
    }

    /**
     * Builds the season's 100-player foreign shortlist:
     * - Strictly excludes India and Afghanistan
     * - Guarantees at least 1 Associate nation player when available
     * - Targets role floors: WK 10, SPIN 16, PACE 28, BAT 28
     * - Targets up to 8 players per eligible major foreign nation
     */
    fun buildSeason100ForeignShortlist(
        allPlayers: List<Player>,
        excludePlayerIds: Set<String> = emptySet(),
        season: Int = 1
    ): List<Player> {
        val eligiblePool = allPlayers
            .asSequence()
            .filter { it.isForeign && it.id !in excludePlayerIds && isEligibleShortlistNation(it.nationality) }
            .sortedWith(
                compareByDescending<Player> { getPlayerOvr(it) }
                    .thenBy { abs((it.id + season).hashCode()) % 97 }
            )
            .toList()

        if (eligiblePool.isEmpty()) return emptyList()

        val selected = LinkedHashMap<String, Player>()
        fun addIfRoom(player: Player): Boolean {
            if (selected.size >= FOREIGN_SHORTLIST_TOTAL || player.id in selected) return false
            selected[player.id] = player
            return true
        }

        // 1. Guarantee at least 1 Associate nation player if available
        val associates = eligiblePool.filter { isAssociateNation(it.nationality) }
        associates.firstOrNull()?.let { addIfRoom(it) }

        val majors = eligiblePool.filter { !isAssociateNation(it.nationality) }

        // 2. Nation floor: up to 8 per major eligible nation
        for (nation in ELIGIBLE_MAJOR_FOREIGN_NATIONS) {
            val fromNation = majors.filter { it.nationality.equals(nation, ignoreCase = true) }
            var added = 0
            for (p in fromNation) {
                if (added >= 8 || selected.size >= FOREIGN_SHORTLIST_TOTAL) break
                if (addIfRoom(p)) added++
            }
        }

        // 3. Role floors: WK 10, SPIN 16, PACE 28, BAT 28
        val roleFloors = listOf(
            "WK" to 10,
            "SPIN" to 16,
            "PACE" to 28,
            "BAT" to 28
        )
        for ((bucket, floor) in roleFloors) {
            var count = selected.values.count { getForeignRoleBucket(it) == bucket }
            if (count >= floor) continue
            for (p in majors) {
                if (count >= floor || selected.size >= FOREIGN_SHORTLIST_TOTAL) break
                if (getForeignRoleBucket(p) == bucket && addIfRoom(p)) {
                    count++
                }
            }
        }

        // 4. Fill remaining slots by highest OVR from eligible major pool, then associates
        for (p in majors) {
            if (selected.size >= FOREIGN_SHORTLIST_TOTAL) break
            addIfRoom(p)
        }
        for (p in associates) {
            if (selected.size >= FOREIGN_SHORTLIST_TOTAL) break
            addIfRoom(p)
        }

        return selected.values.toList()
    }

    /**
     * Organizes eligible national players and the 100-player foreign shortlist into
     * the exact 8 ordered mega-auction pools.
     */
    fun buildEightAuctionPools(
        allPlayers: List<Player>,
        excludePlayerIds: Set<String> = emptySet(),
        foreignShortlistIds: List<String> = emptyList(),
        season: Int = 1
    ): Map<AuctionPoolId, List<Player>> {
        val playerById = allPlayers.associateBy { it.id }
        val foreignPlayers = if (foreignShortlistIds.isNotEmpty()) {
            foreignShortlistIds.mapNotNull { playerById[it] }
                .filter { it.isForeign && it.id !in excludePlayerIds && isEligibleShortlistNation(it.nationality) }
        } else {
            buildSeason100ForeignShortlist(allPlayers, excludePlayerIds, season)
        }

        val nationalPlayers = allPlayers.filter {
            !it.isForeign &&
                it.id !in excludePlayerIds &&
                !isRestrictedNationFromDraft(it.nationality)
        }

        val marqueeIds = computeMarqueePlayerIds(nationalPlayers + foreignPlayers)
        val grouped = AuctionPoolId.entries.associateWith { mutableListOf<Player>() }

        for (p in nationalPlayers + foreignPlayers) {
            val poolId = getAuctionPoolForPlayer(p)
            grouped[poolId]?.add(p)
        }

        return grouped.mapValues { (_, list) ->
            list.sortedWith(
                compareByDescending<Player> { it.id in marqueeIds }
                    .thenByDescending { getPlayerBasePrice(it, marqueeIds) }
                    .thenByDescending { getPlayerOvr(it) }
                    .thenBy { it.name }
            )
        }
    }

    fun buildFranchiseAiProfile(team: Team, season: Int = 1): FranchiseAiProfile {
        val personalities = FranchisePersonalityType.entries
        val personality = personalities[abs(team.id.hashCode() + season) % personalities.size]
        val squad = team.squad

        val wkCount = squad.count { it.role == PlayerRole.WICKET_KEEPER }
        val spinCount = squad.count { isSpinBowler(it) }
        val paceCount = squad.count { it.role == PlayerRole.FAST_BOWLER }
        val arCount = squad.count { it.role == PlayerRole.ALL_ROUNDER }
        val batCount = squad.count { it.role == PlayerRole.BATSMAN }

        val weaknesses = mutableListOf<String>()
        val preferredRoles = mutableListOf<PlayerRole>()
        if (wkCount < 2) {
            weaknesses.add("Wicketkeeper Depth")
            preferredRoles.add(PlayerRole.WICKET_KEEPER)
        }
        if (paceCount < 4) {
            weaknesses.add("Pace Attack")
            preferredRoles.add(PlayerRole.FAST_BOWLER)
        }
        if (spinCount < 3) {
            weaknesses.add("Spin Options")
            preferredRoles.add(PlayerRole.SPIN_BOWLER)
        }
        if (arCount < 2) {
            weaknesses.add("All-Round Balance")
            preferredRoles.add(PlayerRole.ALL_ROUNDER)
        }
        if (batCount < 5) {
            weaknesses.add("Batting Core")
            preferredRoles.add(PlayerRole.BATSMAN)
        }
        if (preferredRoles.isEmpty()) {
            preferredRoles.add(PlayerRole.ALL_ROUNDER)
        }

        val sortedByOvr = squad.sortedByDescending { getPlayerOvr(it) }
        val untouchables = sortedByOvr.take(4).map { it.id }
        val tradeBlock = sortedByOvr.takeLast((squad.size / 5).coerceAtLeast(1))
            .filter { it.id !in untouchables }
            .map { it.id }

        val financialPriority = when (personality) {
            FranchisePersonalityType.AGGRESSIVE_BUYER -> "High-Value Marquee Bidding"
            FranchisePersonalityType.TITLE_CONTENDER -> "Win-Now Proven Stars"
            FranchisePersonalityType.YOUTH_ARCHITECT -> "Emerging & High-Potential Core"
            FranchisePersonalityType.VALUE_HUNTER -> "Undervalued Bargain Hunting"
            FranchisePersonalityType.BALANCED_STRATEGIST -> "Balanced Squad Depth"
        }

        return FranchiseAiProfile(
            teamId = team.id,
            personality = personality,
            preferredRoles = preferredRoles,
            financialPriority = financialPriority,
            weaknesses = if (weaknesses.isEmpty()) listOf("Well-Balanced") else weaknesses,
            targetPlayerIds = emptyList(),
            untouchableIds = untouchables,
            tradeBlockIds = tradeBlock,
            valuationSeed = abs((team.id + season).hashCode())
        )
    }

    fun computePlayerWillingness(
        player: Player,
        toTeam: Team,
        fromTeam: Team? = null,
        rolePromise: Boolean = false
    ): String {
        val ovr = getPlayerOvr(player)
        val happiness = player.happiness
        val teamAvg = if (toTeam.squad.isEmpty()) 72 else toTeam.squad.map { getPlayerOvr(it) }.average().roundToInt()

        var score = 60
        if (happiness < 55) score += 20
        if (happiness > 85 && fromTeam != null) score -= 18
        if (teamAvg >= 76) score += 12
        if (rolePromise) score += 15
        if (toTeam.squad.size <= 16) score += 8
        if (ovr >= 88 && toTeam.squad.size > 21) score -= 10

        return when {
            score >= 82 -> "Eager"
            score >= 62 -> "Open"
            score >= 44 -> "Hesitant"
            else -> "Reluctant"
        }
    }

    fun ensureFranchisePursesAndContracts(teams: List<Team>, allPlayers: List<Player>): Pair<List<Team>, List<Player>> {
        val marqueeIds = computeMarqueePlayerIds(allPlayers)
        val playerById = allPlayers.associateBy { it.id }.toMutableMap()

        val updatedPlayers = allPlayers.map { p ->
            val base = if (p.basePrice > 0.0) p.basePrice else getPlayerBasePrice(p, marqueeIds)
            val market = if (p.marketValue > 0.0) p.marketValue else getPlayerMarketPrice(p, marqueeIds)
            val contract = if (p.contractPrice > 0.0) p.contractPrice else market
            val updated = p.copy(basePrice = base, marketValue = market, contractPrice = contract)
            playerById[p.id] = updated
            updated
        }

        val updatedTeams = teams.map { team ->
            val syncedSquad = team.squad.map { sq -> playerById[sq.id] ?: sq }
            val nextPurse = if (team.purse <= 0.0) {
                val spent = syncedSquad.sumOf { it.contractPrice }
                roundCrores(max(12.0, FRANCHISE_STARTING_PURSE_CR - spent))
            } else {
                roundCrores(team.purse)
            }
            team.copy(squad = syncedSquad, purse = nextPurse)
        }

        return updatedTeams to updatedPlayers
    }
}
