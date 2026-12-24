package com.example.engine

import com.example.data.CareerSaveData
import com.example.model.FranchisePersonalityType
import com.example.model.Player
import com.example.model.PreSeasonWindowPhase
import com.example.model.Team
import com.example.model.TransferDealType
import com.example.model.TransferHistoryRecord
import com.example.model.TransferMarketState
import com.example.model.TransferNewsBulletin
import com.example.model.TransferOffer
import com.example.model.TransferOfferStatus
import com.example.model.TransferRumour
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import kotlin.math.abs
import kotlin.math.max
import kotlin.random.Random

data class TransferValidationResult(
    val isValid: Boolean,
    val errors: List<String> = emptyList()
)

data class TransferMutationResult(
    val success: Boolean,
    val message: String,
    val save: CareerSaveData
)

data class AiEvaluationResult(
    val decision: String, // ACCEPT, COUNTER, REJECT
    val reason: String,
    val counterCash: Double = 0.0
)

/**
 * Full transfer market engine supporting direct free-agent signings, releases with 50% refund
 * safeguard, multi-player swaps & cash offers, AI offer evaluation, AI squad auto-fill, and
 * live market waves with rumours, news bulletins, and incoming bids.
 */
object TransferMarketEngine {

    private fun nowStamp(): String {
        return SimpleDateFormat("HH:mm", Locale.US).format(Date())
    }

    private fun nextId(prefix: String): String {
        return "${prefix}-${UUID.randomUUID().toString().take(8)}"
    }

    fun determineDealType(
        offeredIds: List<String>,
        requestedIds: List<String>,
        cashFromProposer: Double
    ): TransferDealType {
        val totalPlayers = offeredIds.size + requestedIds.size
        val hasCash = abs(cashFromProposer) >= 0.01
        return when {
            offeredIds.isEmpty() && requestedIds.size == 1 && !hasCash -> TransferDealType.FREE_AGENT
            offeredIds.isEmpty() && hasCash -> TransferDealType.CASH_ONLY
            offeredIds.size == 1 && requestedIds.size == 1 && !hasCash -> TransferDealType.PLAYER_SWAP
            offeredIds.size == 1 && requestedIds.size == 1 && hasCash -> TransferDealType.PLAYER_PLUS_CASH
            totalPlayers >= 3 && hasCash -> TransferDealType.MULTI_PLAYER_PLUS_CASH
            else -> TransferDealType.MULTI_PLAYER_SWAP
        }
    }

    fun ensureTransferMarketState(save: CareerSaveData): CareerSaveData {
        val existing = save.transferMarket
        val (syncedTeams, syncedPlayers) = MarketRules.ensureFranchisePursesAndContracts(save.teams, save.allPlayers)

        val assignedIds = syncedTeams.flatMap { t -> t.squad.map { it.id } }.toSet()
        val shortlistIds = existing?.seasonForeignShortlistIds
            ?.takeIf { it.isNotEmpty() }
            ?: MarketRules.buildSeason100ForeignShortlist(
                allPlayers = syncedPlayers,
                excludePlayerIds = emptySet(),
                season = save.currentSeason
            ).map { it.id }

        val profiles = if (existing != null && existing.aiProfiles.size >= syncedTeams.size) {
            existing.aiProfiles
        } else {
            syncedTeams.associate { t -> t.id to MarketRules.buildFranchiseAiProfile(t, save.currentSeason) }
        }

        val userTeam = syncedTeams.firstOrNull { it.id == save.userTeamId }
        val willingness = existing?.playerWillingness?.toMutableMap() ?: mutableMapOf()
        if (userTeam != null && willingness.isEmpty()) {
            syncedPlayers.filter { it.id !in assignedIds }.take(60).forEach { p ->
                willingness[p.id] = MarketRules.computePlayerWillingness(p, userTeam)
            }
        }

        val contractPrices = syncedPlayers.associate { it.id to it.contractPrice }

        val nextMarket = (existing ?: TransferMarketState(season = save.currentSeason)).copy(
            season = save.currentSeason,
            seasonForeignShortlistIds = shortlistIds,
            aiProfiles = profiles,
            playerWillingness = willingness,
            playerContractPrices = contractPrices,
            bulletins = existing?.bulletins?.takeIf { it.isNotEmpty() } ?: listOf(
                TransferNewsBulletin(
                    id = nextId("bul"),
                    season = save.currentSeason,
                    tag = "WINDOW OPEN",
                    headline = "Pre-Season Transfer Market Is Live",
                    detail = "Franchises hold a max squad of 24 (15 National / 9 Foreign / 3 Emerging). Negotiate cash deals, swaps, or snap up unsold free agents.",
                    timestamp = nowStamp()
                )
            )
        )

        return save.copy(
            teams = syncedTeams,
            allPlayers = syncedPlayers,
            transferMarket = nextMarket
        )
    }

    fun getFreeAgents(save: CareerSaveData): List<Player> {
        val signedIds = save.teams.flatMap { t -> t.squad.map { it.id } }.toSet()
        return save.allPlayers
            .filter { it.id !in signedIds && !MarketRules.isRestrictedNationFromDraft(it.nationality) }
            .sortedByDescending { MarketRules.getPlayerOvr(it) }
    }

    fun validateTransferPackage(
        fromTeam: Team,
        toTeam: Team,
        offeredPlayers: List<Player>,
        requestedPlayers: List<Player>,
        cashFromProposer: Double
    ): TransferValidationResult {
        val errors = mutableListOf<String>()

        if (fromTeam.id == toTeam.id) errors.add("Cannot trade with your own franchise.")
        if (offeredPlayers.isEmpty() && requestedPlayers.isEmpty()) {
            errors.add("Select at least one player to trade or sign.")
        }
        if (cashFromProposer > fromTeam.purse + 0.001) {
            errors.add("${fromTeam.name} lacks funds (${MarketRules.formatPKR(fromTeam.purse)} available).")
        }
        if (cashFromProposer < -0.001 && abs(cashFromProposer) > toTeam.purse + 0.001) {
            errors.add("${toTeam.name} lacks funds for requested cash.")
        }

        val offeredIds = offeredPlayers.map { it.id }.toSet()
        val requestedIds = requestedPlayers.map { it.id }.toSet()

        val nextFromSquad = fromTeam.squad.filter { it.id !in offeredIds } + requestedPlayers
        val nextToSquad = toTeam.squad.filter { it.id !in requestedIds } + offeredPlayers

        if (nextFromSquad.size > MarketRules.FRANCHISE_MAX_SQUAD) {
            errors.add("${fromTeam.name} would exceed ${MarketRules.FRANCHISE_MAX_SQUAD} players.")
        }
        if (nextToSquad.size > MarketRules.FRANCHISE_MAX_SQUAD) {
            errors.add("${toTeam.name} would exceed ${MarketRules.FRANCHISE_MAX_SQUAD} players.")
        }
        if (nextFromSquad.size < MarketRules.MIN_RETAINABLE_RELEASE_SQUAD) {
            errors.add("${fromTeam.name} must retain at least ${MarketRules.MIN_RETAINABLE_RELEASE_SQUAD} players.")
        }
        if (nextToSquad.size < MarketRules.MIN_RETAINABLE_RELEASE_SQUAD) {
            errors.add("${toTeam.name} must retain at least ${MarketRules.MIN_RETAINABLE_RELEASE_SQUAD} players.")
        }

        val fromForeign = nextFromSquad.count { it.isForeign }
        val toForeign = nextToSquad.count { it.isForeign }
        if (fromForeign > MarketRules.FRANCHISE_MAX_FOREIGN) {
            errors.add("${fromTeam.name} exceeds ${MarketRules.FRANCHISE_MAX_FOREIGN} foreign limit ($fromForeign).")
        }
        if (toForeign > MarketRules.FRANCHISE_MAX_FOREIGN) {
            errors.add("${toTeam.name} exceeds ${MarketRules.FRANCHISE_MAX_FOREIGN} foreign limit ($toForeign).")
        }

        val fromNational = nextFromSquad.count { !it.isForeign }
        val toNational = nextToSquad.count { !it.isForeign }
        if (fromNational > MarketRules.FRANCHISE_MAX_NATIONAL) {
            errors.add("${fromTeam.name} exceeds ${MarketRules.FRANCHISE_MAX_NATIONAL} national limit ($fromNational).")
        }
        if (toNational > MarketRules.FRANCHISE_MAX_NATIONAL) {
            errors.add("${toTeam.name} exceeds ${MarketRules.FRANCHISE_MAX_NATIONAL} national limit ($toNational).")
        }

        val fromEmerging = nextFromSquad.count { it.isEmerging }
        val toEmerging = nextToSquad.count { it.isEmerging }
        if (fromEmerging > MarketRules.FRANCHISE_MAX_EMERGING) {
            errors.add("${fromTeam.name} exceeds ${MarketRules.FRANCHISE_MAX_EMERGING} emerging limit ($fromEmerging).")
        }
        if (toEmerging > MarketRules.FRANCHISE_MAX_EMERGING) {
            errors.add("${toTeam.name} exceeds ${MarketRules.FRANCHISE_MAX_EMERGING} emerging limit ($toEmerging).")
        }

        return TransferValidationResult(errors.isEmpty(), errors)
    }

    fun signFreeAgentDirect(
        save: CareerSaveData,
        teamId: String,
        playerId: String,
        customFee: Double? = null
    ): TransferMutationResult {
        val ensured = ensureTransferMarketState(save)
        val team = ensured.teams.firstOrNull { it.id == teamId }
            ?: return TransferMutationResult(false, "Team not found.", ensured)
        val player = ensured.allPlayers.firstOrNull { it.id == playerId }
            ?: return TransferMutationResult(false, "Player not found.", ensured)

        if (ensured.teams.any { t -> t.squad.any { it.id == playerId } }) {
            return TransferMutationResult(false, "${player.name} is already signed to a franchise.", ensured)
        }
        if (team.squad.size >= MarketRules.FRANCHISE_MAX_SQUAD) {
            return TransferMutationResult(false, "Squad is full (max ${MarketRules.FRANCHISE_MAX_SQUAD} players).", ensured)
        }
        if (player.isForeign && team.squad.count { it.isForeign } >= MarketRules.FRANCHISE_MAX_FOREIGN) {
            return TransferMutationResult(false, "Foreign slot cap reached (${MarketRules.FRANCHISE_MAX_FOREIGN}).", ensured)
        }
        if (!player.isForeign && team.squad.count { !it.isForeign } >= MarketRules.FRANCHISE_MAX_NATIONAL) {
            return TransferMutationResult(false, "National slot cap reached (${MarketRules.FRANCHISE_MAX_NATIONAL}).", ensured)
        }
        if (player.isEmerging && team.squad.count { it.isEmerging } >= MarketRules.FRANCHISE_MAX_EMERGING) {
            return TransferMutationResult(false, "Emerging slot cap reached (${MarketRules.FRANCHISE_MAX_EMERGING}).", ensured)
        }

        val marqueeIds = MarketRules.computeMarqueePlayerIds(ensured.allPlayers)
        val fee = MarketRules.roundToFiveLakhs(customFee ?: MarketRules.getDirectFreeAgentPrice(player, marqueeIds))
        if (fee > team.purse + 0.001) {
            return TransferMutationResult(
                false,
                "Insufficient purse. Need ${MarketRules.formatPKR(fee)}, have ${MarketRules.formatPKR(team.purse)}.",
                ensured
            )
        }

        val signedPlayer = player.copy(teamName = team.name, contractPrice = fee)
        val nextTeams = ensured.teams.map { t ->
            if (t.id == team.id) {
                t.copy(
                    squad = t.squad + signedPlayer,
                    purse = MarketRules.roundCrores(max(0.0, t.purse - fee))
                )
            } else t
        }
        val nextAllPlayers = ensured.allPlayers.map { if (it.id == signedPlayer.id) signedPlayer else it }

        val market = ensured.transferMarket ?: TransferMarketState(season = ensured.currentSeason)
        val record = TransferHistoryRecord(
            id = nextId("tr"),
            season = ensured.currentSeason,
            phase = market.preSeasonPhase,
            dealType = TransferDealType.FREE_AGENT,
            fromTeamId = "FREE_AGENT",
            fromTeamName = "Free Agency",
            toTeamId = team.id,
            toTeamName = team.name,
            movedToToNames = listOf(signedPlayer.name),
            netCashFromProposer = fee,
            headline = "${team.name} signed ${signedPlayer.name} for ${MarketRules.formatPKR(fee)}",
            timestamp = nowStamp()
        )
        val bulletin = TransferNewsBulletin(
            id = nextId("bul"),
            season = ensured.currentSeason,
            tag = "FREE AGENT",
            headline = "${team.name} Land ${signedPlayer.name}",
            detail = "Direct free-agent signing completed at ${MarketRules.formatPKR(fee)}.",
            timestamp = nowStamp()
        )

        val nextMarket = market.copy(
            completedTransfers = listOf(record) + market.completedTransfers,
            bulletins = listOf(bulletin) + market.bulletins.take(29),
            playerContractPrices = market.playerContractPrices + (signedPlayer.id to fee)
        )
        return TransferMutationResult(
            success = true,
            message = "Signed ${signedPlayer.name} for ${MarketRules.formatPKR(fee)}.",
            save = ensured.copy(teams = nextTeams, allPlayers = nextAllPlayers, transferMarket = nextMarket)
        )
    }

    fun releasePlayerFromTeam(
        save: CareerSaveData,
        teamId: String,
        playerId: String
    ): TransferMutationResult {
        val ensured = ensureTransferMarketState(save)
        val team = ensured.teams.firstOrNull { it.id == teamId }
            ?: return TransferMutationResult(false, "Team not found.", ensured)
        val player = team.squad.firstOrNull { it.id == playerId }
            ?: return TransferMutationResult(false, "Player not in squad.", ensured)

        if (team.squad.size <= MarketRules.MIN_RETAINABLE_RELEASE_SQUAD) {
            return TransferMutationResult(
                false,
                "Cannot release below ${MarketRules.MIN_RETAINABLE_RELEASE_SQUAD} players.",
                ensured
            )
        }

        val market = ensured.transferMarket ?: TransferMarketState(season = ensured.currentSeason)
        val refund = if (market.preSeasonPhase == PreSeasonWindowPhase.LOCKED) {
            0.0
        } else {
            val baseVal = max(player.contractPrice, player.basePrice)
            MarketRules.roundToFiveLakhs(baseVal * 0.5)
        }

        val released = player.copy(teamName = null)
        val nextTeams = ensured.teams.map { t ->
            if (t.id == team.id) {
                t.copy(
                    squad = t.squad.filterNot { it.id == playerId },
                    purse = MarketRules.roundCrores(t.purse + refund),
                    captains = t.captains.filterValues { it != playerId },
                    viceCaptains = t.viceCaptains.filterValues { it != playerId }
                )
            } else t
        }
        val nextAllPlayers = ensured.allPlayers.map { if (it.id == playerId) released else it }

        val bulletin = TransferNewsBulletin(
            id = nextId("bul"),
            season = ensured.currentSeason,
            tag = "RELEASED",
            headline = "${team.name} Released ${player.name}",
            detail = if (refund > 0.0) {
                "50% purse refund credited: ${MarketRules.formatPKR(refund)}."
            } else {
                "Window locked — released to free agency without refund."
            },
            timestamp = nowStamp()
        )
        val nextMarket = market.copy(bulletins = listOf(bulletin) + market.bulletins.take(29))

        return TransferMutationResult(
            success = true,
            message = "Released ${player.name} (${MarketRules.formatPKR(refund)} refunded).",
            save = ensured.copy(teams = nextTeams, allPlayers = nextAllPlayers, transferMarket = nextMarket)
        )
    }

    fun completeAllAiSquads(save: CareerSaveData): TransferMutationResult {
        var current = ensureTransferMarketState(save)
        val marqueeIds = MarketRules.computeMarqueePlayerIds(current.allPlayers)
        var signedTotal = 0

        for (team in current.teams) {
            if (team.id == current.userTeamId) continue
            var mutableTeam = current.teams.first { it.id == team.id }
            var safety = 0
            while (mutableTeam.squad.size < MarketRules.FRANCHISE_MIN_SQUAD && safety < 20) {
                safety++
                val freePool = getFreeAgents(current)
                val needsNat = mutableTeam.squad.count { !it.isForeign } < MarketRules.FRANCHISE_MAX_NATIONAL
                val foreignCount = mutableTeam.squad.count { it.isForeign }
                val emergingCount = mutableTeam.squad.count { it.isEmerging }

                val candidate = freePool.firstOrNull { p ->
                    val okNat = if (p.isForeign) foreignCount < MarketRules.FRANCHISE_MAX_FOREIGN else needsNat
                    val okEm = !p.isEmerging || emergingCount < MarketRules.FRANCHISE_MAX_EMERGING
                    val price = MarketRules.getDirectFreeAgentPrice(p, marqueeIds)
                    okNat && okEm && price <= mutableTeam.purse
                } ?: break

                val res = signFreeAgentDirect(current, mutableTeam.id, candidate.id)
                if (!res.success) break
                current = res.save
                mutableTeam = current.teams.first { it.id == team.id }
                signedTotal++
            }
        }

        return TransferMutationResult(
            success = true,
            message = if (signedTotal > 0) "AI franchises completed $signedTotal free-agent signings." else "All AI squads already meet the 18-player minimum.",
            save = current
        )
    }

    fun evaluateOfferByAiTeam(
        save: CareerSaveData,
        fromTeam: Team,
        toTeam: Team,
        offeredPlayers: List<Player>,
        requestedPlayers: List<Player>,
        cashFromProposer: Double
    ): AiEvaluationResult {
        val marqueeIds = MarketRules.computeMarqueePlayerIds(save.allPlayers)
        val contracts = save.transferMarket?.playerContractPrices.orEmpty()
        val profile = save.transferMarket?.aiProfiles?.get(toTeam.id)
            ?: MarketRules.buildFranchiseAiProfile(toTeam, save.currentSeason)

        val offeredValue = offeredPlayers.sumOf { p ->
            val roleBoost = if (p.role in profile.preferredRoles) 1.08 else 1.0
            MarketRules.getDynamicPlayerValuation(p, marqueeIds, contracts, roleBoost)
        }
        val requestedValue = requestedPlayers.sumOf { p ->
            val untouchableBoost = if (p.id in profile.untouchableIds) 1.28 else 1.0
            MarketRules.getDynamicPlayerValuation(p, marqueeIds, contracts, untouchableBoost)
        }

        val netOffered = offeredValue + cashFromProposer
        val threshold = when (profile.personality) {
            FranchisePersonalityType.AGGRESSIVE_BUYER -> 0.96
            FranchisePersonalityType.VALUE_HUNTER -> 1.12
            FranchisePersonalityType.TITLE_CONTENDER -> 1.06
            FranchisePersonalityType.YOUTH_ARCHITECT -> 1.02
            FranchisePersonalityType.BALANCED_STRATEGIST -> 1.00
        }

        val requiredValue = max(0.2, requestedValue * threshold)
        val ratio = netOffered / requiredValue

        return when {
            ratio >= 1.0 -> AiEvaluationResult(
                decision = "ACCEPT",
                reason = "${toTeam.name} accepted your valuation package (${MarketRules.formatPKR(netOffered)})."
            )
            ratio >= 0.80 -> {
                val gap = MarketRules.roundToFiveLakhs(requiredValue - netOffered)
                val counter = MarketRules.roundToFiveLakhs(cashFromProposer + gap)
                AiEvaluationResult(
                    decision = "COUNTER",
                    reason = "${toTeam.name} countered requesting ${MarketRules.formatPKR(counter)} cash.",
                    counterCash = counter
                )
            }
            else -> AiEvaluationResult(
                decision = "REJECT",
                reason = "${toTeam.name} rejected — offered package falls short of ${MarketRules.formatPKR(requiredValue)}."
            )
        }
    }

    private fun executeAcceptedOffer(save: CareerSaveData, offer: TransferOffer): CareerSaveData {
        val fromTeam = save.teams.firstOrNull { it.id == offer.fromTeamId } ?: return save
        val toTeam = save.teams.firstOrNull { it.id == offer.toTeamId } ?: return save

        val offered = fromTeam.squad.filter { it.id in offer.offeredPlayerIds }
        val requested = toTeam.squad.filter { it.id in offer.requestedPlayerIds }

        val nextFromSquad = fromTeam.squad.filterNot { it.id in offer.offeredPlayerIds } +
            requested.map { it.copy(teamName = fromTeam.name) }
        val nextToSquad = toTeam.squad.filterNot { it.id in offer.requestedPlayerIds } +
            offered.map { it.copy(teamName = toTeam.name) }

        val nextTeams = save.teams.map { t ->
            when (t.id) {
                fromTeam.id -> t.copy(
                    squad = nextFromSquad,
                    purse = MarketRules.roundCrores(max(0.0, t.purse - offer.cashFromProposer))
                )
                toTeam.id -> t.copy(
                    squad = nextToSquad,
                    purse = MarketRules.roundCrores(max(0.0, t.purse + offer.cashFromProposer))
                )
                else -> t
            }
        }

        val movedMap = mutableMapOf<String, Player>()
        offered.forEach { movedMap[it.id] = it.copy(teamName = toTeam.name) }
        requested.forEach { movedMap[it.id] = it.copy(teamName = fromTeam.name) }
        val nextAllPlayers = save.allPlayers.map { movedMap[it.id] ?: it }

        val market = save.transferMarket ?: TransferMarketState(season = save.currentSeason)
        val record = TransferHistoryRecord(
            id = nextId("tr"),
            season = save.currentSeason,
            phase = offer.phase,
            dealType = offer.dealType,
            fromTeamId = fromTeam.id,
            fromTeamName = fromTeam.name,
            toTeamId = toTeam.id,
            toTeamName = toTeam.name,
            movedToFromNames = requested.map { it.name },
            movedToToNames = offered.map { it.name },
            netCashFromProposer = offer.cashFromProposer,
            headline = buildTradeHeadline(fromTeam.name, toTeam.name, offered, requested, offer.cashFromProposer),
            timestamp = nowStamp()
        )
        val bulletin = TransferNewsBulletin(
            id = nextId("bul"),
            season = save.currentSeason,
            tag = "DEAL DONE",
            headline = record.headline,
            detail = "Official transfer completed during ${offer.phase.label}.",
            timestamp = nowStamp()
        )

        val nextOffers = market.offers.map {
            if (it.id == offer.id) it.copy(status = TransferOfferStatus.ACCEPTED, updatedAt = nowStamp()) else it
        }
        val nextMarket = market.copy(
            offers = nextOffers,
            completedTransfers = listOf(record) + market.completedTransfers,
            bulletins = listOf(bulletin) + market.bulletins.take(29)
        )
        return save.copy(teams = nextTeams, allPlayers = nextAllPlayers, transferMarket = nextMarket)
    }

    private fun buildTradeHeadline(
        fromName: String,
        toName: String,
        offered: List<Player>,
        requested: List<Player>,
        cash: Double
    ): String {
        val reqLabel = requested.joinToString(", ") { it.name }.ifEmpty { "Cash" }
        val offLabel = offered.joinToString(", ") { it.name }
        val cashLabel = if (abs(cash) >= 0.01) MarketRules.formatPKR(abs(cash)) else ""
        return when {
            offered.isNotEmpty() && requested.isNotEmpty() -> "$fromName & $toName swap $offLabel for $reqLabel"
            requested.isNotEmpty() -> "$fromName sign $reqLabel from $toName${if (cashLabel.isNotEmpty()) " ($cashLabel)" else ""}"
            else -> "$fromName send $offLabel to $toName"
        }
    }

    fun submitTransferOffer(
        save: CareerSaveData,
        fromTeamId: String,
        toTeamId: String,
        offeredPlayerIds: List<String>,
        requestedPlayerIds: List<String>,
        cashFromProposer: Double,
        note: String = ""
    ): TransferMutationResult {
        val ensured = ensureTransferMarketState(save)
        val fromTeam = ensured.teams.firstOrNull { it.id == fromTeamId }
            ?: return TransferMutationResult(false, "Proposing team missing.", ensured)
        val toTeam = ensured.teams.firstOrNull { it.id == toTeamId }
            ?: return TransferMutationResult(false, "Target team missing.", ensured)

        val offered = fromTeam.squad.filter { it.id in offeredPlayerIds }
        val requested = toTeam.squad.filter { it.id in requestedPlayerIds }

        val validation = validateTransferPackage(fromTeam, toTeam, offered, requested, cashFromProposer)
        if (!validation.isValid) {
            return TransferMutationResult(false, validation.errors.first(), ensured)
        }

        val market = ensured.transferMarket ?: TransferMarketState(season = ensured.currentSeason)
        val dealType = determineDealType(offeredPlayerIds, requestedPlayerIds, cashFromProposer)
        val offer = TransferOffer(
            id = nextId("off"),
            season = ensured.currentSeason,
            phase = market.preSeasonPhase,
            dealType = dealType,
            fromTeamId = fromTeam.id,
            fromTeamName = fromTeam.name,
            toTeamId = toTeam.id,
            toTeamName = toTeam.name,
            offeredPlayerIds = offeredPlayerIds,
            requestedPlayerIds = requestedPlayerIds,
            cashFromProposer = MarketRules.roundToFiveLakhs(cashFromProposer),
            status = TransferOfferStatus.PENDING,
            note = note,
            updatedAt = nowStamp()
        )

        // If target is AI, evaluate right away
        if (toTeam.id != ensured.userTeamId) {
            val eval = evaluateOfferByAiTeam(ensured, fromTeam, toTeam, offered, requested, offer.cashFromProposer)
            return when (eval.decision) {
                "ACCEPT" -> {
                    val withOffer = ensured.copy(transferMarket = market.copy(offers = listOf(offer) + market.offers))
                    val done = executeAcceptedOffer(withOffer, offer)
                    TransferMutationResult(true, eval.reason, done)
                }
                "COUNTER" -> {
                    val countered = offer.copy(
                        status = TransferOfferStatus.COUNTERED,
                        cashFromProposer = eval.counterCash,
                        isCounter = true,
                        note = eval.reason
                    )
                    val nextMarket = market.copy(offers = listOf(countered) + market.offers)
                    TransferMutationResult(true, eval.reason, ensured.copy(transferMarket = nextMarket))
                }
                else -> {
                    val rejected = offer.copy(
                        status = TransferOfferStatus.REJECTED,
                        rejectionReason = eval.reason
                    )
                    val nextMarket = market.copy(rejectedOffers = listOf(rejected) + market.rejectedOffers)
                    TransferMutationResult(false, eval.reason, ensured.copy(transferMarket = nextMarket))
                }
            }
        }

        val nextMarket = market.copy(offers = listOf(offer) + market.offers)
        return TransferMutationResult(true, "Offer sent to ${toTeam.name}.", ensured.copy(transferMarket = nextMarket))
    }

    fun acceptOfferByUser(save: CareerSaveData, offerId: String): TransferMutationResult {
        val ensured = ensureTransferMarketState(save)
        val market = ensured.transferMarket ?: return TransferMutationResult(false, "Market missing.", ensured)
        val offer = market.offers.firstOrNull { it.id == offerId }
            ?: return TransferMutationResult(false, "Offer not found.", ensured)

        val fromTeam = ensured.teams.firstOrNull { it.id == offer.fromTeamId }
            ?: return TransferMutationResult(false, "Team missing.", ensured)
        val toTeam = ensured.teams.firstOrNull { it.id == offer.toTeamId }
            ?: return TransferMutationResult(false, "Team missing.", ensured)
        val offered = fromTeam.squad.filter { it.id in offer.offeredPlayerIds }
        val requested = toTeam.squad.filter { it.id in offer.requestedPlayerIds }

        val check = validateTransferPackage(fromTeam, toTeam, offered, requested, offer.cashFromProposer)
        if (!check.isValid) {
            return TransferMutationResult(false, check.errors.first(), ensured)
        }
        val executed = executeAcceptedOffer(ensured, offer)
        return TransferMutationResult(true, "Transfer accepted and completed!", executed)
    }

    fun rejectOfferByUser(save: CareerSaveData, offerId: String): TransferMutationResult {
        val ensured = ensureTransferMarketState(save)
        val market = ensured.transferMarket ?: return TransferMutationResult(false, "Market missing.", ensured)
        val offer = market.offers.firstOrNull { it.id == offerId }
            ?: return TransferMutationResult(false, "Offer not found.", ensured)
        val rejected = offer.copy(
            status = TransferOfferStatus.REJECTED,
            rejectionReason = "Declined by manager",
            updatedAt = nowStamp()
        )
        val nextMarket = market.copy(
            offers = market.offers.filterNot { it.id == offerId },
            rejectedOffers = listOf(rejected) + market.rejectedOffers
        )
        return TransferMutationResult(true, "Offer declined.", ensured.copy(transferMarket = nextMarket))
    }

    fun runAiTransferMarketTick(save: CareerSaveData): TransferMutationResult {
        var current = ensureTransferMarketState(save)
        val market = current.transferMarket ?: return TransferMutationResult(false, "Market missing.", current)
        val userTeam = current.teams.firstOrNull { it.id == current.userTeamId } ?: return TransferMutationResult(false, "User team missing.", current)
        val aiTeams = current.teams.filter { it.id != userTeam.id && it.squad.isNotEmpty() }
        if (aiTeams.isEmpty()) return TransferMutationResult(false, "No AI teams available.", current)

        val marqueeIds = MarketRules.computeMarqueePlayerIds(current.allPlayers)
        val rng = Random(System.currentTimeMillis())
        val newsNotes = mutableListOf<String>()
        var nextMarket = market

        // 1. Generate a live incoming offer for a user player if user has room to trade
        if (userTeam.squad.size > MarketRules.MIN_RETAINABLE_RELEASE_SQUAD) {
            val buyer = aiTeams.maxByOrNull { it.purse } ?: aiTeams.random(rng)
            val target = userTeam.squad.sortedByDescending { MarketRules.getPlayerOvr(it) }.take(10).random(rng)
            val valCr = MarketRules.getPlayerMarketPrice(target, marqueeIds)
            val bidCr = MarketRules.roundToFiveLakhs((valCr * (0.95 + rng.nextDouble() * 0.25)).coerceAtMost(buyer.purse))
            if (bidCr >= 0.5 && buyer.squad.size < MarketRules.FRANCHISE_MAX_SQUAD) {
                val incoming = TransferOffer(
                    id = nextId("in"),
                    season = current.currentSeason,
                    phase = nextMarket.preSeasonPhase,
                    dealType = TransferDealType.CASH_ONLY,
                    fromTeamId = buyer.id,
                    fromTeamName = buyer.name,
                    toTeamId = userTeam.id,
                    toTeamName = userTeam.name,
                    offeredPlayerIds = emptyList(),
                    requestedPlayerIds = listOf(target.id),
                    cashFromProposer = bidCr,
                    status = TransferOfferStatus.PENDING,
                    note = "${buyer.name} want ${target.name} in a cash move.",
                    updatedAt = nowStamp()
                )
                nextMarket = nextMarket.copy(offers = listOf(incoming) + nextMarket.offers.take(29))
                newsNotes.add("${buyer.name} bid ${MarketRules.formatPKR(bidCr)} for ${target.name}")
            }
        }

        // 2. Generate a transfer rumour
        val rumouredTeam = aiTeams.random(rng)
        val rumouredPlayer = current.allPlayers.filter { it.teamName != null && it.teamName != rumouredTeam.name }
            .sortedByDescending { MarketRules.getPlayerOvr(it) }
            .take(40)
            .randomOrNull(rng)
        if (rumouredPlayer != null) {
            val cred = listOf("Tier 1 Reliable", "Paddock Insider", "Speculative").random(rng)
            val rumour = TransferRumour(
                id = nextId("rum"),
                season = current.currentSeason,
                headline = "${rumouredTeam.name} Eyeing ${rumouredPlayer.name}",
                detail = "Sources report ${rumouredTeam.name} are weighing up a move for ${rumouredPlayer.name} (${rumouredPlayer.nationality}) before Deadline Day.",
                playerId = rumouredPlayer.id,
                credibility = cred,
                timestamp = nowStamp()
            )
            nextMarket = nextMarket.copy(rumours = listOf(rumour) + nextMarket.rumours.take(19))
            newsNotes.add("Rumour: ${rumour.headline}")
        }

        // 3. Complete one AI-to-AI swap or free-agent signing for market realism
        val freePool = getFreeAgents(current)
        val needyAi = aiTeams.firstOrNull { it.squad.size < MarketRules.FRANCHISE_MAX_SQUAD && it.purse >= 1.5 }
        current = current.copy(transferMarket = nextMarket)
        if (needyAi != null && freePool.isNotEmpty() && rng.nextFloat() < 0.7f) {
            val pick = freePool.take(18).random(rng)
            val signRes = signFreeAgentDirect(current, needyAi.id, pick.id)
            if (signRes.success) {
                current = signRes.save
                newsNotes.add("${needyAi.name} snapped up free agent ${pick.name}")
            }
        }

        val summary = if (newsNotes.isEmpty()) "Market wave completed — no major shifts." else newsNotes.joinToString(" · ")
        return TransferMutationResult(true, summary, current)
    }

    fun setWindowPhase(save: CareerSaveData, phase: PreSeasonWindowPhase): CareerSaveData {
        val ensured = ensureTransferMarketState(save)
        val market = ensured.transferMarket ?: TransferMarketState(season = ensured.currentSeason)
        val seconds = if (phase == PreSeasonWindowPhase.PHASE_3_DEADLINE_DAY) 180 else market.deadlineSecondsRemaining
        val nextMarket = market.copy(
            preSeasonPhase = phase,
            deadlineSecondsRemaining = seconds,
            deadlineRunning = phase == PreSeasonWindowPhase.PHASE_3_DEADLINE_DAY
        )
        return ensured.copy(transferMarket = nextMarket)
    }
}
