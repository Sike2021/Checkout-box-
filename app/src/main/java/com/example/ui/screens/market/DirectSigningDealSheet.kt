package com.example.ui.screens.market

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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.CareerSaveData
import com.example.engine.MarketRules
import com.example.engine.TransferMarketEngine
import com.example.model.DirectSigningRolePromise
import com.example.model.Format
import com.example.model.NewsArticle
import com.example.model.Player
import com.example.model.PreSeasonWindowPhase
import com.example.model.Team
import com.example.model.TransferDealType
import com.example.model.TransferHistoryRecord
import com.example.model.TransferMarketState
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.RolePill
import com.example.ui.components.TagBadge
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.BroadcastSurface
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import java.util.UUID
import kotlin.math.max
import kotlin.math.min
import kotlin.random.Random

private data class CompetingOffer(
    val team: Team,
    val offerCr: Double,
    val role: DirectSigningRolePromise,
    val flexRest: Boolean,
    val reason: String
)

private enum class DirectFilter(val label: String) {
    ALL("All Free Agents"),
    NATIONAL("National"),
    FOREIGN("Overseas"),
    RIVALS("Rival Stars")
}

private fun applyDirectSigningToSave(
    save: CareerSaveData,
    winningTeamId: String,
    player: Player,
    feeCr: Double,
    rolePromise: DirectSigningRolePromise,
    headline: String,
    previousTeamId: String? = null
): CareerSaveData {
    val ensured = TransferMarketEngine.ensureTransferMarketState(save)
    val market = ensured.transferMarket ?: TransferMarketState(season = ensured.currentSeason)
    val updatedPlayer = player.copy(
        teamName = ensured.teams.firstOrNull { it.id == winningTeamId }?.name,
        contractPrice = feeCr,
        marketValue = max(player.marketValue, feeCr)
    )
    val nextTeams = ensured.teams.map { t ->
        when (t.id) {
            winningTeamId -> {
                val nextCaps = t.captains.toMutableMap()
                val nextVcs = t.viceCaptains.toMutableMap()
                if (rolePromise == DirectSigningRolePromise.CAPTAIN) {
                    listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD).forEach { nextCaps[it] = player.id }
                } else if (rolePromise == DirectSigningRolePromise.VICE_CAPTAIN) {
                    listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD).forEach { nextVcs[it] = player.id }
                }
                t.copy(
                    squad = (t.squad.filterNot { it.id == player.id } + updatedPlayer),
                    purse = MarketRules.roundCrores(max(0.0, t.purse - feeCr)),
                    captains = nextCaps,
                    viceCaptains = nextVcs
                )
            }
            previousTeamId -> {
                t.copy(
                    squad = t.squad.filterNot { it.id == player.id },
                    purse = MarketRules.roundCrores(t.purse + feeCr)
                )
            }
            else -> t
        }
    }
    val nextAllPlayers = ensured.allPlayers.map { if (it.id == player.id) updatedPlayer else it }
    val winTeamName = nextTeams.firstOrNull { it.id == winningTeamId }?.name ?: "Franchise"
    val fromTeamName = previousTeamId?.let { id -> ensured.teams.firstOrNull { it.id == id }?.name } ?: "Free Agency"
    val record = TransferHistoryRecord(
        id = "direct_${UUID.randomUUID().toString().take(8)}",
        season = ensured.currentSeason,
        phase = market.preSeasonPhase,
        dealType = if (previousTeamId == null) TransferDealType.FREE_AGENT else TransferDealType.CASH_ONLY,
        fromTeamId = previousTeamId ?: "free_agent",
        fromTeamName = fromTeamName,
        toTeamId = winningTeamId,
        toTeamName = winTeamName,
        movedToToNames = listOf(player.name),
        netCashFromProposer = feeCr,
        headline = headline,
        timestamp = "Direct Deal"
    )
    val newsItem = NewsArticle(
        id = "news_direct_${UUID.randomUUID().toString().take(8)}",
        headline = headline,
        date = "Season ${ensured.currentSeason}",
        excerpt = "$winTeamName completed a direct signing of ${player.name} for ${MarketRules.formatPKR(feeCr)}.",
        content = headline,
        type = "transfer"
    )
    return ensured.copy(
        teams = nextTeams,
        allPlayers = nextAllPlayers,
        news = (listOf(newsItem) + ensured.news).take(120),
        transferMarket = market.copy(
            completedTransfers = (listOf(record) + market.completedTransfers).take(80),
            playerContractPrices = market.playerContractPrices + (player.id to feeCr)
        )
    )
}

@Composable
fun DirectSigningDealsPanel(
    save: CareerSaveData,
    initialTargetPlayerId: String? = null,
    onConsumeTarget: () -> Unit = {},
    onUpdateSave: (CareerSaveData, String) -> Unit,
    modifier: Modifier = Modifier
) {
    val userTeam = remember(save.teams, save.userTeamId) {
        save.teams.firstOrNull { it.id == save.userTeamId } ?: save.teams.first()
    }
    val marqueeIds = remember(save.allPlayers) { MarketRules.computeMarqueePlayerIds(save.allPlayers) }
    val freeAgents = remember(save) { TransferMarketEngine.getFreeAgents(save) }
    val rivalPool = remember(save.teams, userTeam.id) {
        save.teams
            .filter { it.id != userTeam.id }
            .flatMap { t -> t.squad.map { p -> p to t } }
            .sortedByDescending { (p, _) -> MarketRules.getPlayerOvr(p) }
    }

    var filter by remember { mutableStateOf(DirectFilter.ALL) }
    var search by remember { mutableStateOf("") }
    var negotiatingPlayer by remember { mutableStateOf<Player?>(null) }
    var negotiatingPrevTeamId by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(initialTargetPlayerId) {
        if (!initialTargetPlayerId.isNullOrBlank()) {
            val found = save.allPlayers.firstOrNull { it.id == initialTargetPlayerId }
            if (found != null) {
                val ownerTeam = save.teams.firstOrNull { t -> t.squad.any { it.id == found.id } }
                if (ownerTeam?.id != userTeam.id) {
                    negotiatingPlayer = found
                    negotiatingPrevTeamId = ownerTeam?.id
                }
            }
            onConsumeTarget()
        }
    }

    val displayed = remember(filter, search, freeAgents, rivalPool) {
        val q = search.trim()
        val raw: List<Pair<Player, Team?>> = when (filter) {
            DirectFilter.ALL -> freeAgents.map { it to null }
            DirectFilter.NATIONAL -> freeAgents.filter { !it.isForeign }.map { it to null }
            DirectFilter.FOREIGN -> freeAgents.filter { it.isForeign }.map { it to null }
            DirectFilter.RIVALS -> rivalPool
        }
        raw.filter { (p, t) ->
            q.isBlank() ||
                p.name.contains(q, ignoreCase = true) ||
                p.nationality.contains(q, ignoreCase = true) ||
                p.role.label.contains(q, ignoreCase = true) ||
                (t?.name?.contains(q, ignoreCase = true) == true)
        }.sortedByDescending { (p, _) -> MarketRules.getPlayerOvr(p) }.take(70)
    }

    val natCount = userTeam.squad.count { !it.isForeign }
    val forCount = userTeam.squad.count { it.isForeign }
    val slotsToMin = max(0, MarketRules.FRANCHISE_MIN_SQUAD - userTeam.squad.size - 1)
    val safeBudget = min(MarketRules.MAX_PLAYER_PRICE_CR, max(0.0, MarketRules.roundToFiveLakhs(userTeam.purse - slotsToMin * 0.6)))

    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        // War-Room Summary Strip
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastAmber.copy(alpha = 0.55f)) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Icon(Icons.Filled.Handshake, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(18.dp))
                        Text(
                            text = "DIRECT SIGNING WAR ROOM",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 18.sp,
                            color = BroadcastAmber
                        )
                    }
                    Text(
                        text = "Negotiate multi-round direct contracts with custom PKR fees, Captain/VC promises, Guaranteed XI & Flex-Rest clauses — watch out for competing AI bids!",
                        fontSize = 11.sp,
                        color = DarkMuted
                    )
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        QuotaMiniPill("BUDGET CAP", MarketRules.formatPKR(safeBudget), BroadcastEmerald, Modifier.weight(1.2f))
                        QuotaMiniPill("SQUAD", "${userTeam.squad.size}/24", Color.White, Modifier.weight(0.8f))
                        QuotaMiniPill("NAT / FOR", "${natCount}N/${forCount}F", BroadcastCyan, Modifier.weight(1f))
                    }
                }
            }
        }

        // Filter Chips + Search
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    DirectFilter.entries.forEach { f ->
                        val sel = filter == f
                        Box(
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (sel) BroadcastAmber else DarkBadgeBg)
                                .border(1.dp, if (sel) BroadcastAmber else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                .clickable { filter = f }
                                .testTag("direct_filter_${f.name.lowercase()}")
                                .padding(horizontal = 12.dp, vertical = 7.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(f.label, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = if (sel) Color(0xFF0F172A) else Color.White)
                        }
                    }
                }
                OutlinedTextField(
                    value = search,
                    onValueChange = { search = it },
                    placeholder = { Text("Search star, role, country or club...", fontSize = 12.sp, color = DarkMuted) },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = BroadcastAmber) },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = BroadcastAmber,
                        unfocusedBorderColor = BroadcastBorderSubtle,
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White
                    ),
                    modifier = Modifier.fillMaxWidth().testTag("direct_search_input")
                )
            }
        }

        if (displayed.isEmpty()) {
            item {
                Text("No players match your filter.", fontSize = 12.sp, color = DarkMuted, modifier = Modifier.padding(12.dp))
            }
        }

        items(displayed, key = { "${it.first.id}_${it.second?.id ?: "fa"}" }) { (p, owner) ->
            val ovr = MarketRules.getPlayerOvr(p)
            val ask = MarketRules.getDirectSigningAskingPrice(p, marqueeIds)
            val wantsCap = ovr >= 85
            val wantsVc = !wantsCap && ovr >= 78
            BroadcastGlassCard(
                cornerRadius = 12.dp,
                borderColor = if (ovr >= 84) BroadcastAmber.copy(alpha = 0.5f) else BroadcastBorderSubtle
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    PlayerAvatar(player = p, size = 46.dp, cornerRadius = 10.dp)
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(p.name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                            RolePill(p.role)
                            Text(
                                text = "${if (owner != null) owner.shortName.ifBlank { owner.name } else "Free Agent"} · ${p.nationality}",
                                fontSize = 10.sp,
                                color = DarkMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Text(
                            text = "OVR $ovr · Ask ${MarketRules.formatPKR(ask)} · ${if (wantsCap) "Eyes C" else if (wantsVc) "Eyes VC" else "Squad Role"}",
                            fontFamily = JetBrainsMonoFamily,
                            fontSize = 10.sp,
                            color = BroadcastEmerald
                        )
                    }
                    Button(
                        onClick = {
                            negotiatingPlayer = p
                            negotiatingPrevTeamId = owner?.id
                        },
                        shape = RoundedCornerShape(8.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        modifier = Modifier.testTag("direct_pitch_${p.id}")
                    ) {
                        Text("PITCH DEAL", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
                    }
                }
            }
        }
    }

    negotiatingPlayer?.let { target ->
        DirectSigningNegotiationDialog(
            save = save,
            userTeam = userTeam,
            player = target,
            previousTeamId = negotiatingPrevTeamId,
            marqueeIds = marqueeIds,
            safeMaxBudget = safeBudget,
            onComplete = { nextSave, msg ->
                onUpdateSave(nextSave, msg)
                negotiatingPlayer = null
                negotiatingPrevTeamId = null
            },
            onDismiss = {
                negotiatingPlayer = null
                negotiatingPrevTeamId = null
            }
        )
    }
}

@Composable
private fun DirectSigningNegotiationDialog(
    save: CareerSaveData,
    userTeam: Team,
    player: Player,
    previousTeamId: String?,
    marqueeIds: Set<String>,
    safeMaxBudget: Double,
    onComplete: (CareerSaveData, String) -> Unit,
    onDismiss: () -> Unit
) {
    val ovr = remember(player) { MarketRules.getPlayerOvr(player) }
    val basePrice = remember(player, marqueeIds) { MarketRules.getPlayerBasePrice(player, marqueeIds) }
    val initialAsk = remember(player, marqueeIds, previousTeamId) {
        val raw = MarketRules.getDirectSigningAskingPrice(player, marqueeIds)
        MarketRules.roundToFiveLakhs(min(MarketRules.MAX_PLAYER_PRICE_CR, if (previousTeamId != null) raw * 1.18 else raw))
    }
    val preferredRole = remember(ovr) {
        if (ovr >= 85) DirectSigningRolePromise.CAPTAIN else if (ovr >= 78) DirectSigningRolePromise.VICE_CAPTAIN else DirectSigningRolePromise.NONE
    }
    val insistsFlexRest = remember(ovr, player.age) { ovr >= 80 || player.age >= 31 }

    var round by remember { mutableIntStateOf(1) }
    var askingCr by remember { mutableDoubleStateOf(initialAsk) }
    var offerCr by remember { mutableDoubleStateOf(min(max(basePrice, safeMaxBudget), initialAsk)) }
    var rolePromise by remember { mutableStateOf(DirectSigningRolePromise.NONE) }
    var flexRest by remember { mutableStateOf(insistsFlexRest) }
    var guaranteedXI by remember { mutableStateOf(ovr >= 76) }
    var noTradeClause by remember { mutableStateOf(false) }
    var brandAmbassador by remember { mutableStateOf(false) }
    var perfBonusCr by remember { mutableDoubleStateOf(0.0) }
    var status by remember { mutableStateOf("OPEN") } // OPEN, SIGNED, WALKED_AWAY

    var competingOffers by remember {
        mutableStateOf(
            save.teams
                .filter { it.id != userTeam.id && it.id != previousTeamId && it.squad.size < MarketRules.FRANCHISE_MAX_SQUAD && it.purse >= initialAsk * 0.85 }
                .take(3)
                .map { t ->
                    val rBid = MarketRules.roundToFiveLakhs(min(t.purse * 0.35, initialAsk * (0.88 + Random.nextDouble() * 0.16)))
                    val rRole = if (ovr >= 84 && Random.nextFloat() < 0.4f) DirectSigningRolePromise.CAPTAIN else if (ovr >= 78 && Random.nextFloat() < 0.5f) DirectSigningRolePromise.VICE_CAPTAIN else DirectSigningRolePromise.NONE
                    CompetingOffer(t, max(basePrice, rBid), rRole, insistsFlexRest && Random.nextFloat() < 0.65f, if (t.purse > initialAsk * 1.8) "Big purse push" else "Role target")
                }
                .sortedByDescending { it.offerCr }
        )
    }

    var dialogue by remember {
        mutableStateOf(
            if (competingOffers.isNotEmpty()) {
                "${player.name} camp: \"${competingOffers.size} rival franchise${if (competingOffers.size == 1) "" else "s"} made approaches (led by ${competingOffers.first().team.name} at ${MarketRules.formatPKR(competingOffers.first().offerCr)}). Put your strongest offer on the table.\""
            } else {
                "${player.name} camp: \"We are ready to sign directly around ${MarketRules.formatPKR(initialAsk)}${if (preferredRole != DirectSigningRolePromise.NONE) " with ${preferredRole.label}" else ""}.\""
            }
        )
    }

    fun packageScore(fee: Double, role: DirectSigningRolePromise, flex: Boolean, gXI: Boolean, noTrade: Boolean, brand: Boolean, bonus: Double): Double {
        var score = fee
        score += when (role) {
            DirectSigningRolePromise.CAPTAIN -> if (preferredRole == DirectSigningRolePromise.CAPTAIN) 4.0 else 2.2
            DirectSigningRolePromise.VICE_CAPTAIN -> if (preferredRole == DirectSigningRolePromise.VICE_CAPTAIN) 2.6 else 1.4
            DirectSigningRolePromise.NONE -> 0.0
        }
        score += if (flex) (if (insistsFlexRest) 2.2 else 0.8) else (if (insistsFlexRest) -2.4 else 0.0)
        if (gXI) score += 2.0
        if (noTrade) score += 1.5
        if (brand) score += 1.8
        score += bonus * 0.45
        return score
    }

    val squadFull = userTeam.squad.size >= MarketRules.FRANCHISE_MAX_SQUAD
    val quotaBlock = (player.isForeign && userTeam.squad.count { it.isForeign } >= MarketRules.FRANCHISE_MAX_FOREIGN) ||
        (!player.isForeign && userTeam.squad.count { !it.isForeign } >= MarketRules.FRANCHISE_MAX_NATIONAL)

    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 18.dp)
                .clip(RoundedCornerShape(18.dp))
                .background(BroadcastSurface)
                .border(1.5.dp, BroadcastAmber.copy(alpha = 0.65f), RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth().background(Color(0x66000000)).padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    PlayerAvatar(player = player, size = 44.dp, cornerRadius = 10.dp)
                    Column(modifier = Modifier.weight(1f)) {
                        Text(player.name.uppercase(), fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("Round $round/3 · OVR $ovr · Ask ${MarketRules.formatPKR(askingCr)}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                Column(
                    modifier = Modifier.fillMaxWidth().heightIn(max = 440.dp).verticalScroll(rememberScrollState()).padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    // Agent Dialogue Box
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (status == "SIGNED") BroadcastEmerald.copy(alpha = 0.16f) else if (status == "WALKED_AWAY") BroadcastRose.copy(alpha = 0.16f) else DarkBadgeBg)
                            .border(1.dp, if (status == "SIGNED") BroadcastEmerald else if (status == "WALKED_AWAY") BroadcastRose else BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                            .padding(10.dp)
                    ) {
                        Text(dialogue, fontSize = 12.sp, color = Color.White)
                    }

                    // Competing Offers
                    if (competingOffers.isNotEmpty() && status == "OPEN") {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                Icon(Icons.Filled.LocalFireDepartment, contentDescription = null, tint = BroadcastRose, modifier = Modifier.size(14.dp))
                                Text("COMPETING FRANCHISE OFFERS", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastRose, fontWeight = FontWeight.Bold)
                            }
                            competingOffers.forEach { co ->
                                Row(
                                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).background(Color(0x44000000)).padding(horizontal = 10.dp, vertical = 6.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("${co.team.name}${if (co.role != DirectSigningRolePromise.NONE) " (${co.role.label})" else ""}", fontSize = 11.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                                    Text(MarketRules.formatPKR(co.offerCr), fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BroadcastAmber)
                                }
                            }
                        }
                    }

                    if (status == "OPEN") {
                        if (squadFull || quotaBlock) {
                            Text(
                                text = if (squadFull) "Squad full (24/24). Release a player first." else "National/Overseas squad quota full for this category.",
                                fontSize = 11.sp,
                                color = BroadcastRose,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        // Fee Slider
                        Column {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Direct Signing Fee", fontSize = 12.sp, color = DarkMuted)
                                Text(MarketRules.formatPKR(offerCr), fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = BroadcastEmerald)
                            }
                            val sliderMax = max(basePrice + 1.0, min(MarketRules.MAX_PLAYER_PRICE_CR, safeMaxBudget)).toFloat()
                            Slider(
                                value = offerCr.toFloat().coerceIn(basePrice.toFloat(), sliderMax),
                                onValueChange = { offerCr = MarketRules.roundToFiveLakhs(it.toDouble()) },
                                valueRange = basePrice.toFloat()..sliderMax,
                                colors = SliderDefaults.colors(thumbColor = BroadcastAmber, activeTrackColor = BroadcastAmber)
                            )
                        }

                        // Role Promise
                        Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Text("Leadership Role Promise", fontSize = 11.sp, color = DarkMuted)
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                DirectSigningRolePromise.entries.forEach { rp ->
                                    val sel = rolePromise == rp
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .minimumInteractiveComponentSize()
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(if (sel) BroadcastFuchsia else DarkBadgeBg)
                                            .border(1.dp, if (sel) BroadcastFuchsia else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                            .clickable { rolePromise = rp }
                                            .padding(vertical = 7.dp, horizontal = 4.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(rp.label, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1)
                                    }
                                }
                            }
                        }

                        // Contract Clauses
                        ClauseSwitchRow("Guaranteed Playing XI", guaranteedXI) { guaranteedXI = it }
                        ClauseSwitchRow("Flex-Rest Clause", flexRest) { flexRest = it }
                        ClauseSwitchRow("No-Trade Clause", noTradeClause) { noTradeClause = it }
                        ClauseSwitchRow("Brand Ambassador Deal", brandAmbassador) { brandAmbassador = it }

                        Column {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Title Performance Bonus", fontSize = 11.sp, color = DarkMuted)
                                Text("+${MarketRules.formatPKR(perfBonusCr)}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastCyan)
                            }
                            Slider(
                                value = perfBonusCr.toFloat(),
                                onValueChange = { perfBonusCr = MarketRules.roundToFiveLakhs(it.toDouble()) },
                                valueRange = 0f..5f,
                                colors = SliderDefaults.colors(thumbColor = BroadcastCyan, activeTrackColor = BroadcastCyan)
                            )
                        }
                    }
                }

                HorizontalDivider(color = BroadcastBorderSubtle)

                Row(modifier = Modifier.fillMaxWidth().padding(12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onDismiss, modifier = Modifier.weight(1f)) {
                        Text(if (status == "OPEN") "CANCEL" else "CLOSE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, color = Color.White)
                    }
                    if (status == "OPEN") {
                        Button(
                            enabled = !squadFull && !quotaBlock && offerCr <= safeMaxBudget + 0.01,
                            onClick = {
                                val userScore = packageScore(offerCr, rolePromise, flexRest, guaranteedXI, noTradeClause, brandAmbassador, perfBonusCr)
                                val targetThreshold = packageScore(askingCr, preferredRole, insistsFlexRest, false, false, false, 0.0)
                                val topRival = competingOffers.maxByOrNull { packageScore(it.offerCr, it.role, it.flexRest, ovr >= 76, false, false, 0.0) }
                                val rivalScore = topRival?.let { packageScore(it.offerCr, it.role, it.flexRest, ovr >= 76, false, false, 0.0) } ?: 0.0
                                val required = max(targetThreshold * 0.94, rivalScore + 0.5)

                                if (userScore >= required + 0.3 || (round == 3 && userScore >= required - 0.5)) {
                                    val perkList = listOfNotNull(
                                        if (rolePromise != DirectSigningRolePromise.NONE) rolePromise.label else null,
                                        if (guaranteedXI) "Guaranteed XI" else null,
                                        if (flexRest) "Flex-Rest" else null,
                                        if (noTradeClause) "No-Trade" else null,
                                        if (brandAmbassador) "Brand Deal" else null
                                    ).joinToString(" · ")
                                    val headline = "${userTeam.name} complete Direct Signing of ${player.name} for ${MarketRules.formatPKR(offerCr)}${if (perkList.isNotBlank()) " ($perkList)" else ""}!"
                                    val updated = applyDirectSigningToSave(save, userTeam.id, player, offerCr, rolePromise, headline, previousTeamId)
                                    onComplete(updated, headline)
                                } else if (round >= 3) {
                                    if (topRival != null && rivalScore >= targetThreshold * 0.85) {
                                        val headline = "HIJACKED: ${topRival.team.name} sign ${player.name} for ${MarketRules.formatPKR(topRival.offerCr)} after talks stall!"
                                        val updated = applyDirectSigningToSave(save, topRival.team.id, player, topRival.offerCr, topRival.role, headline, previousTeamId)
                                        onComplete(updated, headline)
                                    } else {
                                        status = "WALKED_AWAY"
                                        dialogue = "${player.name} declined the final direct offer and remains on the market."
                                    }
                                } else {
                                    round += 1
                                    val nextOffers = competingOffers.map { co ->
                                        val bump = MarketRules.roundToFiveLakhs(0.5 + Random.nextDouble() * 1.4)
                                        co.copy(offerCr = min(MarketRules.MAX_PLAYER_PRICE_CR, min(co.team.purse * 0.45, co.offerCr + bump)))
                                    }.sortedByDescending { it.offerCr }
                                    competingOffers = nextOffers
                                    val nextTop = nextOffers.firstOrNull()
                                    val hike = MarketRules.roundToFiveLakhs(0.6 + Random.nextDouble() * 1.2)
                                    askingCr = min(MarketRules.MAX_PLAYER_PRICE_CR, max(askingCr + hike, nextTop?.offerCr ?: askingCr))
                                    offerCr = min(safeMaxBudget, askingCr)
                                    dialogue = "Round $round Counter: ${nextTop?.team?.name ?: "Agent"} pushed bidding to ${MarketRules.formatPKR(askingCr)}. Sweeten your fee or add leadership / clauses!"
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                            modifier = Modifier.weight(1.4f).testTag("direct_dialog_submit_button")
                        ) {
                            Text(if (round == 3) "FINAL OFFER" else "SUBMIT PITCH", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun QuotaMiniPill(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(Color(0x44000000))
            .border(1.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(8.dp))
            .padding(vertical = 6.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 8.sp, color = DarkMuted)
        Text(value, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = accent, maxLines = 1)
    }
}

@Composable
private fun ClauseSwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        Text(label, fontSize = 12.sp, color = Color.White)
        Switch(
            checked = checked,
            onCheckedChange = onChange,
            colors = SwitchDefaults.colors(checkedThumbColor = BroadcastEmerald, checkedTrackColor = BroadcastEmerald.copy(alpha = 0.35f))
        )
    }
}
