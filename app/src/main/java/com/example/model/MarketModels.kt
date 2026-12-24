package com.example.model

enum class AuctionPoolId(val order: Int, val title: String, val isForeign: Boolean, val categoryLabel: String) {
    NAT_BAT(1, "Great National Batters", false, "Batters"),
    FOR_BAT(2, "Great Foreign Batters", true, "Batters"),
    NAT_WK(3, "Great National Wicketkeepers", false, "Wicketkeepers"),
    FOR_WK(4, "Great Foreign Wicketkeepers", true, "Wicketkeepers"),
    NAT_SPIN(5, "Great National Spinners", false, "Spinners"),
    FOR_SPIN(6, "Great Foreign Spinners", true, "Spinners"),
    NAT_PACE(7, "Great National Fast Bowlers", false, "Fast Bowlers"),
    FOR_PACE(8, "Great Foreign Fast Bowlers", true, "Fast Bowlers")
}

enum class AuctionBaseTierId(val label: String) {
    MARQUEE("Marquee"),
    PLATINUM("Platinum"),
    GOLD("Gold"),
    SILVER("Silver"),
    BRONZE("Bronze"),
    EMERGING("Emerging")
}

data class AuctionBaseTierInfo(
    val tier: AuctionBaseTierId,
    val label: String,
    val basePriceCr: Double,
    val ovr: Int
)

enum class FranchisePersonalityType {
    AGGRESSIVE_BUYER,
    TITLE_CONTENDER,
    YOUTH_ARCHITECT,
    VALUE_HUNTER,
    BALANCED_STRATEGIST
}

data class FranchiseAiProfile(
    val teamId: String,
    val personality: FranchisePersonalityType,
    val preferredRoles: List<PlayerRole>,
    val financialPriority: String,
    val weaknesses: List<String>,
    val targetPlayerIds: List<String>,
    val untouchableIds: List<String>,
    val tradeBlockIds: List<String>,
    val valuationSeed: Int
)

enum class PreSeasonWindowPhase(val label: String) {
    PHASE_1_OPEN("Phase 1: Market Open"),
    PHASE_2_BATTLES("Phase 2: Transfer Battles"),
    PHASE_3_DEADLINE_DAY("Phase 3: Deadline Day"),
    END_OF_SEASON("End-of-Season Window"),
    LOCKED("Window Locked")
}

enum class TransferDealType {
    CASH_ONLY,
    PLAYER_SWAP,
    PLAYER_PLUS_CASH,
    MULTI_PLAYER_SWAP,
    MULTI_PLAYER_PLUS_CASH,
    FREE_AGENT
}

enum class TransferOfferStatus {
    PENDING,
    COUNTERED,
    ACCEPTED,
    REJECTED,
    PLAYER_BLOCKED
}

enum class DirectSigningRolePromise(val label: String) {
    NONE("Squad Role"),
    VICE_CAPTAIN("Vice-Captain"),
    CAPTAIN("Captain")
}

data class DirectSigningLogItem(
    val id: String,
    val playerName: String,
    val nationality: String,
    val isForeign: Boolean,
    val teamId: String,
    val teamName: String,
    val priceCr: Double,
    val rolePromise: DirectSigningRolePromise,
    val allowOptionalRest: Boolean,
    val headline: String
)

data class AuctionLogEntry(
    val id: String,
    val poolTitle: String,
    val playerName: String,
    val nationality: String,
    val isForeign: Boolean,
    val soldToTeamId: String?,
    val soldToTeamName: String,
    val price: Double,
    val status: String
)

data class TransferOffer(
    val id: String,
    val season: Int,
    val phase: PreSeasonWindowPhase,
    val dealType: TransferDealType,
    val fromTeamId: String,
    val fromTeamName: String,
    val toTeamId: String,
    val toTeamName: String,
    val offeredPlayerIds: List<String> = emptyList(),
    val requestedPlayerIds: List<String> = emptyList(),
    val cashFromProposer: Double = 0.0,
    val status: TransferOfferStatus = TransferOfferStatus.PENDING,
    val note: String = "",
    val rejectionReason: String? = null,
    val isCounter: Boolean = false,
    val updatedAt: String = ""
)

data class TransferHistoryRecord(
    val id: String,
    val season: Int,
    val phase: PreSeasonWindowPhase,
    val dealType: TransferDealType,
    val fromTeamId: String,
    val fromTeamName: String,
    val toTeamId: String,
    val toTeamName: String,
    val movedToFromNames: List<String> = emptyList(),
    val movedToToNames: List<String> = emptyList(),
    val netCashFromProposer: Double = 0.0,
    val headline: String,
    val timestamp: String
)

data class TransferNewsBulletin(
    val id: String,
    val season: Int,
    val tag: String,
    val headline: String,
    val detail: String,
    val timestamp: String
)

data class TransferRumour(
    val id: String,
    val season: Int,
    val headline: String,
    val detail: String,
    val playerId: String,
    val credibility: String,
    val timestamp: String
)

data class TransferMarketState(
    val season: Int = 1,
    val preSeasonPhase: PreSeasonWindowPhase = PreSeasonWindowPhase.PHASE_1_OPEN,
    val deadlineSecondsRemaining: Int = 180,
    val deadlineRunning: Boolean = false,
    val seasonForeignShortlistIds: List<String> = emptyList(),
    val interestedPlayerIds: List<String> = emptyList(),
    val aiProfiles: Map<String, FranchiseAiProfile> = emptyMap(),
    val playerWillingness: Map<String, String> = emptyMap(),
    val playerContractPrices: Map<String, Double> = emptyMap(),
    val offers: List<TransferOffer> = emptyList(),
    val completedTransfers: List<TransferHistoryRecord> = emptyList(),
    val rejectedOffers: List<TransferOffer> = emptyList(),
    val rumours: List<TransferRumour> = emptyList(),
    val bulletins: List<TransferNewsBulletin> = emptyList()
)
