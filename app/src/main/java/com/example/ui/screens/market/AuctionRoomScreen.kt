package com.example.ui.screens.market

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.FastForward
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.data.GameConstants
import com.example.engine.MarketRules
import com.example.model.AuctionBaseTierId
import com.example.model.AuctionLogEntry
import com.example.model.AuctionPoolId
import com.example.model.DirectSigningLogItem
import com.example.model.DirectSigningRolePromise
import com.example.model.Player
import com.example.model.Team
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.RolePill
import com.example.ui.components.SectionHeading
import com.example.ui.components.TagBadge
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import kotlinx.coroutines.delay
import java.util.UUID
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.random.Random

private enum class AuctionStage(val label: String) {
    RETENTION("RETENTION"),
    DIRECT_SIGNING("DIRECT SIGNING"),
    MEGA_AUCTION("MEGA AUCTION"),
    COMPLETED("COMPLETE")
}

private enum class AuctionSubView(val label: String) {
    FLOOR("Auction Floor"),
    LOG("Sold Log"),
    SHORTLIST("100 Foreign")
}

@Composable
fun AuctionRoomScreen(
    save: CareerSaveData,
    initialStage: String = "RETENTION",
    onCommitAuction: (List<Team>, List<String>) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val userTeamId = save.userTeamId
    val marqueeIds = remember(save.allPlayers) { MarketRules.computeMarqueePlayerIds(save.allPlayers) }
    val foreignShortlist = remember(save.allPlayers, save.currentSeason) {
        MarketRules.buildSeason100ForeignShortlist(save.allPlayers, emptySet(), save.currentSeason)
    }

    var stage by remember(initialStage) {
        mutableStateOf(
            when (initialStage.uppercase()) {
                "DIRECT_SIGNING" -> AuctionStage.DIRECT_SIGNING
                "MEGA_AUCTION" -> AuctionStage.MEGA_AUCTION
                else -> AuctionStage.RETENTION
            }
        )
    }
    var retainedIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var workingTeams by remember { mutableStateOf(save.teams) }

    // Direct Signing state
    var directFilterForeign by remember { mutableStateOf(false) }
    var selectedDirectPlayer by remember { mutableStateOf<Player?>(null) }
    var directFee by remember { mutableDoubleStateOf(2.0) }
    var directPromise by remember { mutableStateOf(DirectSigningRolePromise.NONE) }
    var directFlexRest by remember { mutableStateOf(false) }
    var directLog by remember { mutableStateOf<List<DirectSigningLogItem>>(emptyList()) }
    var directFeedback by remember { mutableStateOf<String?>(null) }
    var userNatDirectCount by remember { mutableIntStateOf(0) }
    var userForDirectCount by remember { mutableIntStateOf(0) }
    var rivalWaveDone by remember { mutableStateOf(false) }

    // Live 8-Pool Mega Auction state
    var poolsMap by remember { mutableStateOf<Map<AuctionPoolId, List<Player>>>(emptyMap()) }
    var poolOrderIndex by remember { mutableIntStateOf(0) }
    var lotIndexInPool by remember { mutableIntStateOf(0) }
    var currentBid by remember { mutableDoubleStateOf(0.0) }
    var currentLeaderTeamId by remember { mutableStateOf<String?>(null) }
    var timerSeconds by remember { mutableIntStateOf(12) }
    var auctionLog by remember { mutableStateOf<List<AuctionLogEntry>>(emptyList()) }
    var auctionBanner by remember { mutableStateOf<String?>(null) }
    var subView by remember { mutableStateOf(AuctionSubView.FLOOR) }

    val userTeam = workingTeams.firstOrNull { it.id == userTeamId } ?: save.teams.first()
    val originalUserSquad = save.teams.firstOrNull { it.id == userTeamId }?.squad.orEmpty()
    val signedIds = remember(workingTeams) { workingTeams.flatMap { t -> t.squad.map { it.id } }.toSet() }

    val activePoolId = AuctionPoolId.entries.getOrNull(poolOrderIndex)
    val activePoolPlayers = activePoolId?.let { poolsMap[it].orEmpty() }.orEmpty()
    val activeLot = activePoolPlayers.getOrNull(lotIndexInPool)

    fun startAuctionFromTeams(teamsToStart: List<Team>) {
        val taken = teamsToStart.flatMap { t -> t.squad.map { it.id } }.toSet()
        val built = MarketRules.buildEightAuctionPools(
            allPlayers = save.allPlayers,
            excludePlayerIds = taken,
            foreignShortlistIds = foreignShortlist.map { it.id },
            season = save.currentSeason
        )
        poolsMap = built
        poolOrderIndex = AuctionPoolId.entries.indexOfFirst { built[it].orEmpty().isNotEmpty() }.coerceAtLeast(0)
        lotIndexInPool = 0
        val firstLot = AuctionPoolId.entries.getOrNull(poolOrderIndex)?.let { built[it]?.firstOrNull() }
        if (firstLot != null) {
            currentBid = MarketRules.getPlayerBasePrice(firstLot, marqueeIds)
            currentLeaderTeamId = null
            timerSeconds = 12
            stage = AuctionStage.MEGA_AUCTION
            auctionBanner = "Pool 1 live: ${firstLot.name} on the block!"
        } else {
            stage = AuctionStage.COMPLETED
        }
    }

    fun assignPlayerToTeam(teams: List<Team>, teamId: String, player: Player, price: Double): List<Team> {
        return teams.map { t ->
            if (t.id == teamId) {
                t.copy(
                    squad = t.squad + player.copy(teamName = t.name, contractPrice = price),
                    purse = MarketRules.roundCrores(max(0.0, t.purse - price))
                )
            } else t
        }
    }

    fun canTeamBuy(team: Team, player: Player, price: Double): Boolean {
        if (team.squad.size >= MarketRules.FRANCHISE_MAX_SQUAD) return false
        if (player.isForeign && team.squad.count { it.isForeign } >= MarketRules.FRANCHISE_MAX_FOREIGN) return false
        if (!player.isForeign && team.squad.count { !it.isForeign } >= MarketRules.FRANCHISE_MAX_NATIONAL) return false
        if (player.isEmerging && team.squad.count { it.isEmerging } >= MarketRules.FRANCHISE_MAX_EMERGING) return false
        return team.purse >= price - 0.001
    }

    fun advanceToNextLot(updatedTeams: List<Team>, logEntry: AuctionLogEntry?) {
        workingTeams = updatedTeams
        if (logEntry != null) {
            auctionLog = listOf(logEntry) + auctionLog
            auctionBanner = if (logEntry.soldToTeamId != null) {
                "SOLD! ${logEntry.playerName} → ${logEntry.soldToTeamName} (${MarketRules.formatPKR(logEntry.price)})"
            } else {
                "UNSOLD: ${logEntry.playerName}"
            }
        }

        var nextPoolIdx = poolOrderIndex
        var nextLotIdx = lotIndexInPool + 1
        while (nextPoolIdx < AuctionPoolId.entries.size) {
            val poolPlayers = poolsMap[AuctionPoolId.entries[nextPoolIdx]].orEmpty()
            if (nextLotIdx < poolPlayers.size) {
                poolOrderIndex = nextPoolIdx
                lotIndexInPool = nextLotIdx
                val nextP = poolPlayers[nextLotIdx]
                currentBid = MarketRules.getPlayerBasePrice(nextP, marqueeIds)
                currentLeaderTeamId = null
                timerSeconds = 12
                return
            }
            nextPoolIdx++
            nextLotIdx = 0
        }
        stage = AuctionStage.COMPLETED
    }

    fun resolveAiBiddingForLot(player: Player, poolTitle: String, baseTeams: List<Team>, startBid: Double, startLeader: String?): Pair<List<Team>, AuctionLogEntry> {
        val valuation = MarketRules.getPlayerMarketPrice(player, marqueeIds)
        var bestBid = startBid
        var bestTeamId = startLeader
        val aiCandidates = baseTeams.filter { it.id != userTeamId && canTeamBuy(it, player, startBid) }
        val rng = Random(abs(player.id.hashCode() + baseTeams.sumOf { it.squad.size }))

        if (aiCandidates.isNotEmpty()) {
            // Pick highest-willingness AI franchise respecting purse and valuation cap
            val ranked = aiCandidates.mapNotNull { t ->
                val needBonus = if (t.squad.size < MarketRules.FRANCHISE_MIN_SQUAD) 1.18 else 0.96
                val cap = MarketRules.roundToFiveLakhs(min(t.purse, valuation * needBonus * (0.85 + rng.nextDouble() * 0.35)))
                if (cap >= startBid) t to cap else null
            }.sortedByDescending { it.second }

            val winner = ranked.firstOrNull()
            if (winner != null) {
                val runnerUpCap = ranked.getOrNull(1)?.second ?: startBid
                val finalPrice = if (startLeader != null && winner.second > startBid) {
                    MarketRules.roundToFiveLakhs(min(winner.second, max(startBid + 0.25, runnerUpCap)))
                } else {
                    MarketRules.roundToFiveLakhs(min(winner.second, max(startBid, runnerUpCap * 0.95)))
                }
                if (canTeamBuy(winner.first, player, finalPrice)) {
                    bestBid = finalPrice
                    bestTeamId = winner.first.id
                }
            }
        }

        return if (bestTeamId != null) {
            val winnerTeam = baseTeams.first { it.id == bestTeamId }
            val nextTeams = assignPlayerToTeam(baseTeams, bestTeamId, player, bestBid)
            nextTeams to AuctionLogEntry(
                id = UUID.randomUUID().toString(),
                poolTitle = poolTitle,
                playerName = player.name,
                nationality = player.nationality,
                isForeign = player.isForeign,
                soldToTeamId = winnerTeam.id,
                soldToTeamName = winnerTeam.name,
                price = bestBid,
                status = "SOLD"
            )
        } else {
            baseTeams to AuctionLogEntry(
                id = UUID.randomUUID().toString(),
                poolTitle = poolTitle,
                playerName = player.name,
                nationality = player.nationality,
                isForeign = player.isForeign,
                soldToTeamId = null,
                soldToTeamName = "Unsold",
                price = 0.0,
                status = "UNSOLD"
            )
        }
    }

    fun placeUserBid(increment: Double) {
        val lot = activeLot ?: return
        val pool = activePoolId ?: return
        val nextBid = MarketRules.roundToFiveLakhs(if (currentLeaderTeamId == null) currentBid else currentBid + increment)
        if (!canTeamBuy(userTeam, lot, nextBid)) {
            auctionBanner = "Cannot bid: check squad cap or purse (${MarketRules.formatPKR(userTeam.purse)})."
            return
        }
        currentBid = nextBid
        currentLeaderTeamId = userTeamId
        timerSeconds = 10

        // Competitive AI counter-bid check
        val valuation = MarketRules.getPlayerMarketPrice(lot, marqueeIds)
        val counterAi = workingTeams.firstOrNull { t ->
            t.id != userTeamId &&
                canTeamBuy(t, lot, nextBid + 0.25) &&
                (nextBid + 0.25) <= valuation * (if (t.squad.size < MarketRules.FRANCHISE_MIN_SQUAD) 1.08 else 0.92) &&
                Random.nextFloat() < 0.42f
        }
        if (counterAi != null) {
            val aiBid = MarketRules.roundToFiveLakhs(nextBid + if (nextBid >= 5.0) 0.5 else 0.25)
            currentBid = aiBid
            currentLeaderTeamId = counterAi.id
            auctionBanner = "${counterAi.name} raised to ${MarketRules.formatPKR(aiBid)}!"
        } else {
            auctionBanner = "You lead at ${MarketRules.formatPKR(nextBid)} for ${lot.name}!"
        }
    }

    fun passCurrentPool() {
        val poolId = activePoolId ?: return
        val poolPlayers = poolsMap[poolId].orEmpty()
        var teams = workingTeams
        val newLogs = mutableListOf<AuctionLogEntry>()
        for (idx in lotIndexInPool until poolPlayers.size) {
            val p = poolPlayers[idx]
            val (nextT, entry) = resolveAiBiddingForLot(p, poolId.title, teams, MarketRules.getPlayerBasePrice(p, marqueeIds), null)
            teams = nextT
            newLogs.add(entry)
        }
        workingTeams = teams
        auctionLog = newLogs.reversed() + auctionLog
        val nextPool = poolOrderIndex + 1
        if (nextPool < AuctionPoolId.entries.size) {
            poolOrderIndex = nextPool
            lotIndexInPool = 0
            val firstNext = poolsMap[AuctionPoolId.entries[nextPool]]?.firstOrNull()
            if (firstNext != null) {
                currentBid = MarketRules.getPlayerBasePrice(firstNext, marqueeIds)
                currentLeaderTeamId = null
                timerSeconds = 12
                auctionBanner = "Skipped pool. Now live: ${AuctionPoolId.entries[nextPool].title}"
            } else {
                stage = AuctionStage.COMPLETED
            }
        } else {
            stage = AuctionStage.COMPLETED
        }
    }

    fun autoCompleteAllPools() {
        var teams = workingTeams
        val newLogs = mutableListOf<AuctionLogEntry>()
        for (pIdx in poolOrderIndex until AuctionPoolId.entries.size) {
            val poolId = AuctionPoolId.entries[pIdx]
            val poolPlayers = poolsMap[poolId].orEmpty()
            val start = if (pIdx == poolOrderIndex) lotIndexInPool else 0
            for (idx in start until poolPlayers.size) {
                val p = poolPlayers[idx]
                val (nextT, entry) = resolveAiBiddingForLot(p, poolId.title, teams, MarketRules.getPlayerBasePrice(p, marqueeIds), null)
                teams = nextT
                newLogs.add(entry)
            }
        }
        workingTeams = teams
        auctionLog = newLogs.reversed() + auctionLog
        auctionBanner = "All remaining pools resolved!"
        stage = AuctionStage.COMPLETED
    }

    // Auction countdown timer
    LaunchedEffect(stage, poolOrderIndex, lotIndexInPool, currentLeaderTeamId, timerSeconds) {
        if (stage != AuctionStage.MEGA_AUCTION || activeLot == null || activePoolId == null) return@LaunchedEffect
        if (timerSeconds > 0) {
            delay(1000)
            timerSeconds -= 1
        } else {
            if (currentLeaderTeamId == userTeamId) {
                val nextTeams = assignPlayerToTeam(workingTeams, userTeamId, activeLot, currentBid)
                val logEntry = AuctionLogEntry(
                    id = UUID.randomUUID().toString(),
                    poolTitle = activePoolId.title,
                    playerName = activeLot.name,
                    nationality = activeLot.nationality,
                    isForeign = activeLot.isForeign,
                    soldToTeamId = userTeam.id,
                    soldToTeamName = userTeam.name,
                    price = currentBid,
                    status = "SOLD"
                )
                advanceToNextLot(nextTeams, logEntry)
            } else {
                val (nextTeams, entry) = resolveAiBiddingForLot(
                    activeLot,
                    activePoolId.title,
                    workingTeams,
                    currentBid,
                    currentLeaderTeamId
                )
                advanceToNextLot(nextTeams, entry)
            }
        }
    }

    fun applyRetentionAndProceed(freshMegaAuction: Boolean) {
        val nextTeams = save.teams.map { t ->
            if (freshMegaAuction) {
                t.copy(squad = emptyList(), purse = MarketRules.FRANCHISE_STARTING_PURSE_CR)
            } else {
                val kept = if (t.id == userTeamId) {
                    t.squad.filter { it.id in retainedIds }
                } else {
                    t.squad.filter { !it.isForeign }
                        .sortedByDescending { MarketRules.getPlayerOvr(it) }
                        .take(3)
                }
                val retentionCost = kept.sumOf {
                    MarketRules.roundToFiveLakhs(max(MarketRules.getPlayerBasePrice(it, marqueeIds), MarketRules.getPlayerMarketPrice(it, marqueeIds) * 0.72))
                }
                t.copy(
                    squad = kept.map { p -> p.copy(contractPrice = MarketRules.getPlayerMarketPrice(p, marqueeIds)) },
                    purse = MarketRules.roundCrores(max(40.0, MarketRules.FRANCHISE_STARTING_PURSE_CR - retentionCost))
                )
            }
        }
        workingTeams = nextTeams
        stage = AuctionStage.DIRECT_SIGNING
    }

    BroadcastStudioBackdrop {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = 760.dp)
            ) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    IconButton(
                        onClick = onBack,
                        modifier = Modifier.testTag("auction_back_button")
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = stringResource(R.string.cd_back),
                            tint = Color.White
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.market_auction_title).uppercase(),
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 22.sp,
                            color = Color.White
                        )
                        Text(
                            text = "${userTeam.name} · ${userTeam.squad.size}/${MarketRules.FRANCHISE_MAX_SQUAD} players",
                            fontSize = 11.sp,
                            color = DarkMuted
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        TagBadge(text = stage.label, color = BroadcastAmber)
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = MarketRules.formatPKR(userTeam.purse),
                            fontFamily = JetBrainsMonoFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            color = BroadcastEmerald
                        )
                    }
                }

                // Stage Pills
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                        .padding(horizontal = 16.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    AuctionStage.entries.forEach { st ->
                        val active = st == stage
                        val done = st.ordinal < stage.ordinal
                        TagBadge(
                            text = "${st.ordinal + 1}. ${st.label}",
                            color = when {
                                active -> BroadcastAmber
                                done -> BroadcastEmerald
                                else -> DarkMuted
                            }
                        )
                    }
                }

                when (stage) {
                    AuctionStage.RETENTION -> {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            item {
                                BroadcastGlassCard(borderColor = BroadcastAmber.copy(alpha = 0.45f)) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Text(
                                            text = "PRE-AUCTION RETENTION",
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 20.sp,
                                            color = BroadcastAmber
                                        )
                                        Text(
                                            text = "Retain up to ${GameConstants.MAX_RETAINED_NATIONAL_PLAYERS} national players (${retainedIds.size}/${GameConstants.MAX_RETAINED_NATIONAL_PLAYERS} selected) or reset all 8 franchises to 0/18 for a Fresh Mega Auction.",
                                            fontSize = 12.sp,
                                            color = DarkMuted
                                        )
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Button(
                                                onClick = { applyRetentionAndProceed(false) },
                                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                                                modifier = Modifier.weight(1f).testTag("auction_confirm_retention_button")
                                            ) {
                                                Text("KEEP & DIRECT SIGN", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                            }
                                            OutlinedButton(
                                                onClick = { applyRetentionAndProceed(true) },
                                                border = BorderStroke(1.dp, BroadcastFuchsia.copy(alpha = 0.6f)),
                                                modifier = Modifier.weight(1f).testTag("auction_fresh_mega_button")
                                            ) {
                                                Text("FRESH MEGA", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = Color.White)
                                            }
                                        }
                                    }
                                }
                            }

                            item { SectionHeading("Retainable National Players", BroadcastCyan) }

                            val nationals = originalUserSquad.filter { !it.isForeign }
                                .sortedByDescending { MarketRules.getPlayerOvr(it) }
                            items(nationals, key = { it.id }) { player ->
                                val kept = player.id in retainedIds
                                val cost = MarketRules.roundToFiveLakhs(max(MarketRules.getPlayerBasePrice(player, marqueeIds), MarketRules.getPlayerMarketPrice(player, marqueeIds) * 0.72))
                                BroadcastGlassCard(
                                    borderColor = if (kept) BroadcastEmerald else BroadcastBorderSubtle,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable {
                                            retainedIds = when {
                                                kept -> retainedIds - player.id
                                                retainedIds.size < GameConstants.MAX_RETAINED_NATIONAL_PLAYERS -> retainedIds + player.id
                                                else -> retainedIds
                                            }
                                        }
                                        .testTag("retention_player_${player.id}")
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        PlayerAvatar(player = player, size = 44.dp, cornerRadius = 10.dp)
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(player.name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                RolePill(player.role)
                                                Text("OVR ${MarketRules.getPlayerOvr(player)}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                                                Text(MarketRules.formatPKR(cost), fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                                            }
                                        }
                                        Icon(
                                            imageVector = if (kept) Icons.Filled.CheckCircle else Icons.Filled.Star,
                                            contentDescription = if (kept) "Retained" else "Tap to retain",
                                            tint = if (kept) BroadcastEmerald else DarkMuted,
                                            modifier = Modifier.size(22.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    AuctionStage.DIRECT_SIGNING -> {
                        val candidates = remember(signedIds, directFilterForeign) {
                            save.allPlayers.filter {
                                it.id !in signedIds &&
                                    !MarketRules.isRestrictedNationFromDraft(it.nationality) &&
                                    it.isForeign == directFilterForeign &&
                                    (!directFilterForeign || MarketRules.isEligibleShortlistNation(it.nationality))
                            }.sortedByDescending { MarketRules.getPlayerOvr(it) }.take(40)
                        }

                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            item {
                                BroadcastGlassCard(borderColor = BroadcastCyan.copy(alpha = 0.45f)) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                            Text("DIRECT SIGNING STAGE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = BroadcastCyan)
                                            Text("NAT $userNatDirectCount/${MarketRules.DIRECT_SIGN_MAX_NATIONAL} · FOR $userForDirectCount/${MarketRules.DIRECT_SIGN_MAX_FOREIGN}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                                        }
                                        Text("Pitch custom fees, leadership promises, and rest flexibility before the 8-pool Mega Auction opens.", fontSize = 12.sp, color = DarkMuted)
                                        if (directFeedback != null) {
                                            Text(directFeedback.orEmpty(), fontSize = 12.sp, fontWeight = FontWeight.Bold, color = BroadcastEmerald)
                                        }
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            OutlinedButton(
                                                onClick = {
                                                    if (!rivalWaveDone) {
                                                        var nextT = workingTeams
                                                        val addedLogs = mutableListOf<DirectSigningLogItem>()
                                                        nextT.filter { it.id != userTeamId }.take(4).forEach { ai ->
                                                            val takenNow = nextT.flatMap { t -> t.squad.map { it.id } }.toSet()
                                                            val star = save.allPlayers.firstOrNull {
                                                                it.id !in takenNow && !MarketRules.isRestrictedNationFromDraft(it.nationality) && MarketRules.getPlayerOvr(it) >= 78
                                                            } ?: return@forEach
                                                            val fee = MarketRules.getDirectSigningAskingPrice(star, marqueeIds)
                                                            if (canTeamBuy(ai, star, fee)) {
                                                                nextT = assignPlayerToTeam(nextT, ai.id, star, fee)
                                                                addedLogs.add(
                                                                    DirectSigningLogItem(
                                                                        UUID.randomUUID().toString(), star.name, star.nationality, star.isForeign,
                                                                        ai.id, ai.name, fee, DirectSigningRolePromise.NONE, false,
                                                                        "${ai.name} signed ${star.name} (${MarketRules.formatPKR(fee)})"
                                                                    )
                                                                )
                                                            }
                                                        }
                                                        workingTeams = nextT
                                                        directLog = addedLogs + directLog
                                                        rivalWaveDone = true
                                                        directFeedback = "Rival AI franchises completed ${addedLogs.size} direct signings!"
                                                    }
                                                },
                                                enabled = !rivalWaveDone,
                                                modifier = Modifier.weight(1f).testTag("direct_rival_wave_button")
                                            ) {
                                                Text(if (rivalWaveDone) "RIVALS DONE" else "RIVAL AI WAVE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp, color = Color.White)
                                            }
                                            Button(
                                                onClick = { startAuctionFromTeams(workingTeams) },
                                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                                modifier = Modifier.weight(1f).testTag("enter_mega_auction_button")
                                            ) {
                                                Text("MEGA AUCTION", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                            }
                                        }
                                        Button(
                                            onClick = {
                                                onCommitAuction(workingTeams, foreignShortlist.map { it.id })
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                                            modifier = Modifier.fillMaxWidth().testTag("direct_save_continue_button")
                                        ) {
                                            Text("SAVE SQUAD & ENTER CAREER", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                        }
                                    }
                                }
                            }

                            // Selected Pitch Offer Panel
                            val target = selectedDirectPlayer
                            if (target != null) {
                                val asking = MarketRules.getDirectSigningAskingPrice(target, marqueeIds)
                                item {
                                    BroadcastGlassCard(borderColor = BroadcastAmber) {
                                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                                PlayerAvatar(player = target, size = 48.dp, cornerRadius = 10.dp)
                                                Column(modifier = Modifier.weight(1f)) {
                                                    Text("PITCH OFFER · ${target.name}", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = Color.White)
                                                    Text("Asking: ${MarketRules.formatPKR(asking)} · ${target.nationality}", fontSize = 11.sp, color = BroadcastAmber)
                                                }
                                            }
                                            Text("Your Fee: ${MarketRules.formatPKR(directFee)}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = BroadcastEmerald)
                                            Slider(
                                                value = directFee.toFloat(),
                                                onValueChange = { directFee = MarketRules.roundToFiveLakhs(it.toDouble()) },
                                                valueRange = 0.1f..min(40.0, max(1.0, userTeam.purse)).toFloat(),
                                                colors = SliderDefaults.colors(thumbColor = BroadcastAmber, activeTrackColor = BroadcastAmber)
                                            )
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                DirectSigningRolePromise.entries.forEach { promise ->
                                                    val sel = directPromise == promise
                                                    Box(
                                                        modifier = Modifier
                                                            .minimumInteractiveComponentSize()
                                                            .clip(RoundedCornerShape(8.dp))
                                                            .background(if (sel) BroadcastFuchsia else DarkBadgeBg)
                                                            .border(1.dp, if (sel) BroadcastFuchsia else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                                            .clickable { directPromise = promise }
                                                            .padding(horizontal = 10.dp, vertical = 6.dp)
                                                    ) {
                                                        Text(promise.label, fontSize = 11.sp, color = Color.White, fontWeight = FontWeight.Bold)
                                                    }
                                                }
                                            }
                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                                Text("Flex-Rest Clause (+willingness)", fontSize = 12.sp, color = DarkMuted)
                                                Switch(
                                                    checked = directFlexRest,
                                                    onCheckedChange = { directFlexRest = it },
                                                    colors = SwitchDefaults.colors(checkedThumbColor = BroadcastEmerald, checkedTrackColor = BroadcastEmerald.copy(alpha = 0.35f))
                                                )
                                            }
                                            Button(
                                                onClick = {
                                                    val capOk = if (target.isForeign) userForDirectCount < MarketRules.DIRECT_SIGN_MAX_FOREIGN else userNatDirectCount < MarketRules.DIRECT_SIGN_MAX_NATIONAL
                                                    if (!capOk) {
                                                        directFeedback = "Direct signing quota reached for this category."
                                                    } else if (!canTeamBuy(userTeam, target, directFee)) {
                                                        directFeedback = "Purse or squad cap blocks this signing."
                                                    } else {
                                                        val boost = (if (directPromise == DirectSigningRolePromise.CAPTAIN) 1.12 else if (directPromise == DirectSigningRolePromise.VICE_CAPTAIN) 1.07 else 1.0) *
                                                            (if (directFlexRest) 1.06 else 1.0)
                                                        if (directFee * boost >= asking * 0.92) {
                                                            workingTeams = assignPlayerToTeam(workingTeams, userTeamId, target, directFee)
                                                            if (target.isForeign) userForDirectCount++ else userNatDirectCount++
                                                            directLog = listOf(
                                                                DirectSigningLogItem(
                                                                    UUID.randomUUID().toString(), target.name, target.nationality, target.isForeign,
                                                                    userTeam.id, userTeam.name, directFee, directPromise, directFlexRest,
                                                                    "${userTeam.name} signed ${target.name} (${MarketRules.formatPKR(directFee)})"
                                                                )
                                                            ) + directLog
                                                            directFeedback = "ACCEPTED! ${target.name} joined ${userTeam.name} for ${MarketRules.formatPKR(directFee)}."
                                                            selectedDirectPlayer = null
                                                        } else {
                                                            directFeedback = "${target.name} rejected ${MarketRules.formatPKR(directFee)} — offer closer to ${MarketRules.formatPKR(asking * 0.92)} or promise leadership."
                                                        }
                                                    }
                                                },
                                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                                                modifier = Modifier.fillMaxWidth().testTag("direct_submit_offer_button")
                                            ) {
                                                Text("SUBMIT DIRECT OFFER", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                                            }
                                        }
                                    }
                                }
                            }

                            // Filter pills
                            item {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    listOf(false to "National Stars", true to "Foreign Stars").forEach { (isFor, label) ->
                                        val sel = directFilterForeign == isFor
                                        Box(
                                            modifier = Modifier
                                                .minimumInteractiveComponentSize()
                                                .clip(RoundedCornerShape(8.dp))
                                                .background(if (sel) BroadcastFuchsia else DarkBadgeBg)
                                                .clickable { directFilterForeign = isFor }
                                                .padding(horizontal = 14.dp, vertical = 8.dp)
                                        ) {
                                            Text(label, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = Color.White)
                                        }
                                    }
                                }
                            }

                            items(candidates, key = { it.id }) { player ->
                                val asking = MarketRules.getDirectSigningAskingPrice(player, marqueeIds)
                                BroadcastGlassCard(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable {
                                            selectedDirectPlayer = player
                                            directFee = asking
                                            directPromise = DirectSigningRolePromise.NONE
                                            directFlexRest = false
                                        }
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        PlayerAvatar(player = player, size = 42.dp, cornerRadius = 10.dp)
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(player.name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                                            Text("${player.nationality} · ${player.role.label}", fontSize = 11.sp, color = DarkMuted)
                                        }
                                        Column(horizontalAlignment = Alignment.End) {
                                            Text("OVR ${MarketRules.getPlayerOvr(player)}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastAmber)
                                            Text(MarketRules.formatPKR(asking), fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    AuctionStage.MEGA_AUCTION -> {
                        Column(modifier = Modifier.weight(1f).fillMaxWidth()) {
                            // 8-Pool Progress Strip
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .horizontalScroll(rememberScrollState())
                                    .padding(horizontal = 16.dp, vertical = 6.dp),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                AuctionPoolId.entries.forEachIndexed { idx, pid ->
                                    val count = poolsMap[pid].orEmpty().size
                                    val active = idx == poolOrderIndex
                                    val done = idx < poolOrderIndex
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(if (active) BroadcastAmber.copy(alpha = 0.22f) else DarkBadgeBg)
                                            .border(1.dp, if (active) BroadcastAmber else if (done) BroadcastEmerald.copy(alpha = 0.5f) else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                            .padding(horizontal = 8.dp, vertical = 5.dp)
                                    ) {
                                        Text(
                                            text = "${pid.order}. ${if (pid.isForeign) "FOR" else "NAT"} ${pid.categoryLabel.take(4).uppercase()} ($count)",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (active) BroadcastAmber else if (done) BroadcastEmerald else DarkMuted
                                        )
                                    }
                                }
                            }

                            // SubView tabs
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                AuctionSubView.entries.forEach { sv ->
                                    val sel = subView == sv
                                    Box(
                                        modifier = Modifier
                                            .minimumInteractiveComponentSize()
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(if (sel) BroadcastFuchsia else DarkBadgeBg)
                                            .clickable { subView = sv }
                                            .padding(horizontal = 12.dp, vertical = 6.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(sv.label, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                    }
                                }
                            }

                            when (subView) {
                                AuctionSubView.FLOOR -> {
                                    LazyColumn(
                                        modifier = Modifier.weight(1f).fillMaxWidth(),
                                        contentPadding = PaddingValues(16.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        if (auctionBanner != null) {
                                            item {
                                                Box(
                                                    modifier = Modifier
                                                        .fillMaxWidth()
                                                        .clip(RoundedCornerShape(10.dp))
                                                        .background(BroadcastFuchsia.copy(alpha = 0.22f))
                                                        .border(1.dp, BroadcastFuchsia.copy(alpha = 0.5f), RoundedCornerShape(10.dp))
                                                        .padding(horizontal = 12.dp, vertical = 8.dp)
                                                ) {
                                                    Text(auctionBanner.orEmpty(), fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                                }
                                            }
                                        }

                                        val lot = activeLot
                                        val pool = activePoolId
                                        if (lot != null && pool != null) {
                                            val tierInfo = MarketRules.getAuctionBaseTier(lot, marqueeIds)
                                            val tierColor = when (tierInfo.tier) {
                                                AuctionBaseTierId.MARQUEE -> BroadcastAmber
                                                AuctionBaseTierId.PLATINUM -> BroadcastCyan
                                                AuctionBaseTierId.GOLD -> Color(0xFFFACC15)
                                                AuctionBaseTierId.SILVER -> Color(0xFFCBD5E1)
                                                AuctionBaseTierId.EMERGING -> BroadcastEmerald
                                                AuctionBaseTierId.BRONZE -> Color(0xFFF97316)
                                            }
                                            val leaderName = currentLeaderTeamId?.let { id -> workingTeams.firstOrNull { it.id == id }?.name } ?: "Opening Bid"

                                            item {
                                                BroadcastGlassCard(cornerRadius = 16.dp, borderColor = tierColor.copy(alpha = 0.65f)) {
                                                    Column(modifier = Modifier.fillMaxWidth()) {
                                                        Box(
                                                            modifier = Modifier
                                                                .fillMaxWidth()
                                                                .height(5.dp)
                                                                .background(Brush.horizontalGradient(listOf(tierColor, BroadcastFuchsia, BroadcastAmber)))
                                                        )
                                                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                                                TagBadge(text = "${pool.title.uppercase()} · LOT ${lotIndexInPool + 1}/${activePoolPlayers.size}", color = BroadcastCyan)
                                                                TagBadge(text = "${timerSeconds}s", color = if (timerSeconds <= 4) BroadcastRose else BroadcastAmber)
                                                            }
                                                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                                                                PlayerAvatar(player = lot, size = 76.dp, cornerRadius = 14.dp, borderColor = tierColor, borderWidth = 2.dp)
                                                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                                    TagBadge(text = "${tierInfo.label.uppercase()} TIER", color = tierColor)
                                                                    Text(lot.name.uppercase(), fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 26.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                                        RolePill(lot.role)
                                                                        Text("${lot.nationality} · Age ${lot.age}", fontSize = 11.sp, color = DarkMuted)
                                                                    }
                                                                    Text("BAT ${lot.battingSkill} · SEC ${lot.secondarySkill} · OVR ${tierInfo.ovr}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                                                                }
                                                            }
                                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                                LotStatBox("BASE PRICE", MarketRules.formatPKR(tierInfo.basePriceCr), BroadcastCyan, Modifier.weight(1f))
                                                                LotStatBox("CURRENT BID", MarketRules.formatPKR(currentBid), BroadcastAmber, Modifier.weight(1f))
                                                                LotStatBox("LEADER", leaderName, if (currentLeaderTeamId == userTeamId) BroadcastEmerald else Color.White, Modifier.weight(1f))
                                                            }

                                                            // Bid Buttons
                                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                                listOf(0.25 to "+25L", 0.50 to "+50L", 1.0 to "+1 Cr", 2.0 to "+2 Cr").forEach { (inc, label) ->
                                                                    Button(
                                                                        onClick = { placeUserBid(inc) },
                                                                        shape = RoundedCornerShape(10.dp),
                                                                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                                                        contentPadding = PaddingValues(horizontal = 6.dp, vertical = 8.dp),
                                                                        modifier = Modifier.weight(1f).testTag("auction_bid_${label.replace("+", "").replace(" ", "").lowercase()}")
                                                                    ) {
                                                                        Text(label, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                                                    }
                                                                }
                                                            }

                                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                                OutlinedButton(
                                                                    onClick = {
                                                                        val (nextT, entry) = resolveAiBiddingForLot(lot, pool.title, workingTeams, currentBid, currentLeaderTeamId)
                                                                        advanceToNextLot(nextT, entry)
                                                                    },
                                                                    modifier = Modifier.weight(1f).testTag("auction_pass_lot_button")
                                                                ) {
                                                                    Icon(Icons.Filled.SkipNext, contentDescription = "Pass Lot", modifier = Modifier.size(16.dp), tint = Color.White)
                                                                    Spacer(modifier = Modifier.width(4.dp))
                                                                    Text("PASS LOT", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp, color = Color.White)
                                                                }
                                                                OutlinedButton(
                                                                    onClick = { passCurrentPool() },
                                                                    modifier = Modifier.weight(1f).testTag("auction_pass_pool_button")
                                                                ) {
                                                                    Icon(Icons.Filled.FastForward, contentDescription = "Pass Pool", modifier = Modifier.size(16.dp), tint = BroadcastCyan)
                                                                    Spacer(modifier = Modifier.width(4.dp))
                                                                    Text("PASS POOL", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp, color = BroadcastCyan)
                                                                }
                                                            }
                                                            Button(
                                                                onClick = { autoCompleteAllPools() },
                                                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastFuchsia, contentColor = Color.White),
                                                                modifier = Modifier.fillMaxWidth().testTag("auction_auto_complete_button")
                                                            ) {
                                                                Icon(Icons.Filled.PlayArrow, contentDescription = "Auto Complete", modifier = Modifier.size(18.dp))
                                                                Spacer(modifier = Modifier.width(6.dp))
                                                                Text("AUTO-COMPLETE ALL REMAINING POOLS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                AuctionSubView.LOG -> {
                                    LazyColumn(
                                        modifier = Modifier.weight(1f).fillMaxWidth(),
                                        contentPadding = PaddingValues(16.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        if (auctionLog.isEmpty()) {
                                            item {
                                                Text("No lots closed yet.", color = DarkMuted, fontSize = 13.sp, modifier = Modifier.padding(12.dp))
                                            }
                                        }
                                        items(auctionLog, key = { it.id }) { entry ->
                                            BroadcastGlassCard {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(entry.playerName, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp)
                                                        Text("${entry.poolTitle} · ${entry.nationality}", fontSize = 10.sp, color = DarkMuted)
                                                    }
                                                    TagBadge(
                                                        text = if (entry.soldToTeamId != null) "${entry.soldToTeamName} · ${MarketRules.formatPKR(entry.price)}" else "UNSOLD",
                                                        color = if (entry.soldToTeamId != null) BroadcastEmerald else BroadcastRose
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }

                                AuctionSubView.SHORTLIST -> {
                                    LazyColumn(
                                        modifier = Modifier.weight(1f).fillMaxWidth(),
                                        contentPadding = PaddingValues(16.dp),
                                        verticalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        item { SectionHeading("Season 100 Foreign Shortlist (${foreignShortlist.size})", BroadcastCyan) }
                                        items(foreignShortlist, key = { it.id }) { p ->
                                            BroadcastGlassCard {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth().padding(10.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                                ) {
                                                    RolePill(p.role)
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(p.name, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp)
                                                        Text(p.nationality, fontSize = 10.sp, color = DarkMuted)
                                                    }
                                                    Text("OVR ${MarketRules.getPlayerOvr(p)}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastAmber)
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    AuctionStage.COMPLETED -> {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            item {
                                BroadcastGlassCard(borderColor = BroadcastEmerald.copy(alpha = 0.6f)) {
                                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                        Text("MEGA AUCTION COMPLETE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, color = BroadcastEmerald)
                                        Text("All 8 franchises have completed bidding. Commit these updated squads and remaining purses into your local career save.", fontSize = 12.sp, color = DarkMuted)
                                        Button(
                                            onClick = { onCommitAuction(workingTeams, foreignShortlist.map { it.id }) },
                                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                                            modifier = Modifier.fillMaxWidth().testTag("auction_commit_squads_button")
                                        ) {
                                            Icon(Icons.Filled.Gavel, contentDescription = "Commit Squads", modifier = Modifier.size(18.dp))
                                            Spacer(modifier = Modifier.width(6.dp))
                                            Text("COMMIT SQUADS TO CAREER", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                                        }
                                    }
                                }
                            }
                            items(workingTeams, key = { it.id }) { team ->
                                val natCount = team.squad.count { !it.isForeign }
                                val forCount = team.squad.count { it.isForeign }
                                val emCount = team.squad.count { it.isEmerging }
                                BroadcastGlassCard(borderColor = if (team.id == userTeamId) BroadcastAmber.copy(alpha = 0.65f) else BroadcastBorderSubtle) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Icon(Icons.Filled.Groups, contentDescription = team.name, tint = BroadcastAmber, modifier = Modifier.size(24.dp))
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(team.name.uppercase(), fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = Color.White)
                                            Text("${team.squad.size} Players · $natCount NAT / $forCount FOR / $emCount EM", fontSize = 11.sp, color = DarkMuted)
                                        }
                                        Text(MarketRules.formatPKR(team.purse), fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastEmerald)
                                    }
                                }
                            }
                            if (auctionLog.isNotEmpty()) {
                                item { SectionHeading("Recent Hammer Calls", BroadcastCyan) }
                                items(auctionLog.take(12), key = { it.id }) { log ->
                                    Row(modifier = Modifier.fillMaxWidth().padding(horizontal = 4.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text(log.playerName, fontSize = 12.sp, color = Color.White)
                                        Text(
                                            if (log.soldToTeamId != null) "${log.soldToTeamName} · ${MarketRules.formatPKR(log.price)}" else "UNSOLD",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 11.sp,
                                            color = if (log.soldToTeamId != null) BroadcastEmerald else DarkMuted
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun LotStatBox(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(Color(0x55000000))
            .border(1.dp, color.copy(alpha = 0.35f), RoundedCornerShape(10.dp))
            .padding(vertical = 8.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
        Text(value, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = color, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}
