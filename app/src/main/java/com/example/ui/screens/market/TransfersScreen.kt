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
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.engine.MarketRules
import com.example.engine.TransferMarketEngine
import com.example.model.Player
import com.example.model.PreSeasonWindowPhase
import com.example.model.TransferMarketState
import com.example.model.TransferOfferStatus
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
import kotlin.math.max
import kotlin.math.min

private enum class TransferTab(val label: String) {
    DIRECT_SIGN("Direct Sign"),
    SCOUTING("Trade/Swap"),
    INCOMING("Incoming"),
    OUTGOING("Outgoing"),
    COMPLETED("Completed"),
    RUMOURS("Rumours")
}

@Composable
fun TransfersScreen(
    save: CareerSaveData,
    initialTab: String = "DIRECT_SIGN",
    initialDirectSignPlayerId: String? = null,
    onConsumeDirectSignTarget: () -> Unit = {},
    onUpdateMarketSave: (CareerSaveData, String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val ensuredSave = remember(save) { TransferMarketEngine.ensureTransferMarketState(save) }
    val market = ensuredSave.transferMarket ?: TransferMarketState(season = ensuredSave.currentSeason)
    val userTeam = ensuredSave.teams.firstOrNull { it.id == ensuredSave.userTeamId } ?: ensuredSave.teams.first()
    val marqueeIds = remember(ensuredSave.allPlayers) { MarketRules.computeMarqueePlayerIds(ensuredSave.allPlayers) }

    var activeTab by remember(initialTab) {
        mutableStateOf(TransferTab.entries.firstOrNull { it.name == initialTab } ?: TransferTab.DIRECT_SIGN)
    }
    var searchQuery by remember { mutableStateOf("") }
    var showFreeAgentsDialog by remember { mutableStateOf(false) }
    var showReleaseDialog by remember { mutableStateOf(false) }
    var releaseConfirmPlayer by remember { mutableStateOf<Player?>(null) }

    // Pitch Offer Dialog state
    var offerTargetPlayer by remember { mutableStateOf<Player?>(null) }
    var offeredSwapIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var offerCash by remember { mutableDoubleStateOf(2.0) }

    // Deadline countdown timer
    var deadlineSeconds by remember(market.deadlineSecondsRemaining) { mutableIntStateOf(market.deadlineSecondsRemaining) }
    var deadlineRunning by remember(market.deadlineRunning) { mutableStateOf(market.deadlineRunning) }

    LaunchedEffect(deadlineRunning, deadlineSeconds) {
        if (deadlineRunning && deadlineSeconds > 0) {
            delay(1000)
            deadlineSeconds -= 1
        }
    }

    val incomingOffers = remember(market.offers, userTeam.id) {
        market.offers.filter { it.toTeamId == userTeam.id && it.status == TransferOfferStatus.PENDING }
    }
    val outgoingOffers = remember(market.offers, userTeam.id) {
        market.offers.filter { it.fromTeamId == userTeam.id && it.status != TransferOfferStatus.ACCEPTED }
    }
    val rivalPlayers = remember(ensuredSave.teams, userTeam.id, searchQuery) {
        ensuredSave.teams
            .filter { it.id != userTeam.id }
            .flatMap { t -> t.squad.map { p -> p to t } }
            .filter { (p, t) ->
                searchQuery.isBlank() ||
                    p.name.contains(searchQuery, ignoreCase = true) ||
                    p.nationality.contains(searchQuery, ignoreCase = true) ||
                    t.name.contains(searchQuery, ignoreCase = true)
            }
            .sortedByDescending { (p, _) -> MarketRules.getPlayerOvr(p) }
            .take(50)
    }
    val freeAgents = remember(ensuredSave) { TransferMarketEngine.getFreeAgents(ensuredSave) }

    BroadcastStudioBackdrop {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
            Column(modifier = Modifier.fillMaxSize().widthIn(max = 760.dp)) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    IconButton(onClick = onBack, modifier = Modifier.testTag("transfers_back_button")) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.market_transfers_title).uppercase(),
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 22.sp,
                            color = Color.White
                        )
                        Text("${userTeam.name} · ${userTeam.squad.size}/${MarketRules.FRANCHISE_MAX_SQUAD} players", fontSize = 11.sp, color = DarkMuted)
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(MarketRules.formatPKR(userTeam.purse), fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = BroadcastEmerald)
                        Text("${userTeam.squad.count { it.isForeign }}/${MarketRules.FRANCHISE_MAX_FOREIGN} FOR", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastAmber)
                    }
                }

                // Team Purse Strip
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                        .padding(horizontal = 16.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    ensuredSave.teams.forEach { t ->
                        val isUser = t.id == userTeam.id
                        Column(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (isUser) BroadcastAmber.copy(alpha = 0.16f) else DarkBadgeBg)
                                .border(1.dp, if (isUser) BroadcastAmber else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text(t.shortName.ifEmpty { t.name.take(3).uppercase() }, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp, color = if (isUser) BroadcastAmber else Color.White)
                            Text("${t.squad.size}P · ${MarketRules.formatPKR(t.purse)}", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastEmerald)
                        }
                    }
                }

                // 3-Phase Window Bar
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                        .padding(horizontal = 16.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    listOf(
                        PreSeasonWindowPhase.PHASE_1_OPEN to "Phase 1: Open",
                        PreSeasonWindowPhase.PHASE_2_BATTLES to "Phase 2: Battles",
                        PreSeasonWindowPhase.PHASE_3_DEADLINE_DAY to "Deadline Day"
                    ).forEach { (phase, label) ->
                        val active = market.preSeasonPhase == phase
                        Box(
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) BroadcastFuchsia else DarkBadgeBg)
                                .border(1.dp, if (active) BroadcastFuchsia else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                .clickable {
                                    val nextSave = TransferMarketEngine.setWindowPhase(ensuredSave, phase)
                                    onUpdateMarketSave(nextSave, "Window switched to $label")
                                }
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color.White)
                        }
                    }
                    if (market.preSeasonPhase == PreSeasonWindowPhase.PHASE_3_DEADLINE_DAY) {
                        Row(
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(BroadcastRose.copy(alpha = 0.25f))
                                .border(1.dp, BroadcastRose, RoundedCornerShape(8.dp))
                                .clickable { deadlineRunning = !deadlineRunning }
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(Icons.Filled.Timer, contentDescription = "Deadline Timer", tint = BroadcastRose, modifier = Modifier.size(14.dp))
                            Text(
                                text = "%d:%02d".format(deadlineSeconds / 60, deadlineSeconds % 60),
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                color = Color.White
                            )
                        }
                    }
                }

                // Quick Market Action Bar
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    MarketActionChip("Free (${freeAgents.size})", Icons.Filled.PersonAdd, BroadcastEmerald, "transfers_free_agents_button", Modifier.weight(1f)) {
                        showFreeAgentsDialog = true
                    }
                    MarketActionChip("Release", Icons.Filled.DeleteOutline, BroadcastRose, "transfers_release_button", Modifier.weight(1f)) {
                        showReleaseDialog = true
                    }
                    MarketActionChip("Sim Wave", Icons.Filled.AutoAwesome, BroadcastAmber, "transfers_sim_wave_button", Modifier.weight(1f)) {
                        val res = TransferMarketEngine.runAiTransferMarketTick(ensuredSave)
                        onUpdateMarketSave(res.save, res.message)
                    }
                    MarketActionChip("Fill AI", Icons.Filled.Groups, BroadcastCyan, "transfers_fill_ai_button", Modifier.weight(1f)) {
                        val res = TransferMarketEngine.completeAllAiSquads(ensuredSave)
                        onUpdateMarketSave(res.save, res.message)
                    }
                }

                // Tabs
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                        .padding(horizontal = 16.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    TransferTab.entries.forEach { tab ->
                        val countSuffix = when (tab) {
                            TransferTab.INCOMING -> if (incomingOffers.isNotEmpty()) " (${incomingOffers.size})" else ""
                            TransferTab.OUTGOING -> if (outgoingOffers.isNotEmpty()) " (${outgoingOffers.size})" else ""
                            TransferTab.COMPLETED -> if (market.completedTransfers.isNotEmpty()) " (${market.completedTransfers.size})" else ""
                            TransferTab.RUMOURS -> if (market.rumours.isNotEmpty()) " (${market.rumours.size})" else ""
                            else -> ""
                        }
                        val sel = activeTab == tab
                        Box(
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (sel) BroadcastAmber else DarkBadgeBg)
                                .clickable { activeTab = tab }
                                .testTag("transfers_tab_${tab.name.lowercase()}")
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "${tab.label}$countSuffix",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (sel) Color(0xFF0F172A) else Color.White
                            )
                        }
                    }
                }

                // Tab Body
                when (activeTab) {
                    TransferTab.DIRECT_SIGN -> {
                        DirectSigningDealsPanel(
                            save = ensuredSave,
                            initialTargetPlayerId = initialDirectSignPlayerId,
                            onConsumeTarget = onConsumeDirectSignTarget,
                            onUpdateSave = onUpdateMarketSave,
                            modifier = Modifier.weight(1f).fillMaxWidth()
                        )
                    }
                    TransferTab.SCOUTING -> {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            item {
                                OutlinedTextField(
                                    value = searchQuery,
                                    onValueChange = { searchQuery = it },
                                    placeholder = { Text("Search player, team, or nation...", color = DarkMuted) },
                                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = "Search", tint = BroadcastAmber) },
                                    singleLine = true,
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = BroadcastAmber,
                                        unfocusedBorderColor = BroadcastBorderSubtle,
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White
                                    ),
                                    modifier = Modifier.fillMaxWidth().testTag("transfers_search_input")
                                )
                            }
                            items(rivalPlayers, key = { it.first.id }) { (player, team) ->
                                val valCr = MarketRules.getPlayerMarketPrice(player, marqueeIds)
                                BroadcastGlassCard(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable {
                                            offerTargetPlayer = player
                                            offeredSwapIds = emptySet()
                                            offerCash = MarketRules.roundToFiveLakhs(min(userTeam.purse, valCr))
                                        }
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        PlayerAvatar(player = player, size = 44.dp, cornerRadius = 10.dp)
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(player.name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                RolePill(player.role)
                                                Text("${team.name} · ${player.nationality}", fontSize = 10.sp, color = DarkMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            }
                                        }
                                        Column(horizontalAlignment = Alignment.End) {
                                            Text("OVR ${MarketRules.getPlayerOvr(player)}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastAmber)
                                            Text(MarketRules.formatPKR(valCr), fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    TransferTab.INCOMING -> {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (incomingOffers.isEmpty()) {
                                item {
                                    Text("No incoming bids yet. Tap Sim Wave to trigger AI market activity.", color = DarkMuted, fontSize = 13.sp, modifier = Modifier.padding(8.dp))
                                }
                            }
                            items(incomingOffers, key = { it.id }) { offer ->
                                val reqNames = ensuredSave.allPlayers.filter { it.id in offer.requestedPlayerIds }.joinToString(", ") { it.name }
                                BroadcastGlassCard(borderColor = BroadcastAmber.copy(alpha = 0.5f)) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            TagBadge(text = "BID FROM ${offer.fromTeamName.uppercase()}", color = BroadcastAmber)
                                            Text(MarketRules.formatPKR(offer.cashFromProposer), fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = BroadcastEmerald)
                                        }
                                        Text("Target: $reqNames", fontWeight = FontWeight.Bold, color = Color.White, fontSize = 14.sp)
                                        if (offer.note.isNotBlank()) Text(offer.note, fontSize = 11.sp, color = DarkMuted)
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Button(
                                                onClick = {
                                                    val res = TransferMarketEngine.acceptOfferByUser(ensuredSave, offer.id)
                                                    onUpdateMarketSave(res.save, res.message)
                                                },
                                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Icon(Icons.Filled.Check, contentDescription = "Accept", modifier = Modifier.size(16.dp))
                                                Spacer(modifier = Modifier.width(4.dp))
                                                Text("ACCEPT", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold)
                                            }
                                            OutlinedButton(
                                                onClick = {
                                                    val res = TransferMarketEngine.rejectOfferByUser(ensuredSave, offer.id)
                                                    onUpdateMarketSave(res.save, res.message)
                                                },
                                                border = BorderStroke(1.dp, BroadcastRose.copy(alpha = 0.6f)),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Icon(Icons.Filled.Close, contentDescription = "Reject", tint = BroadcastRose, modifier = Modifier.size(16.dp))
                                                Spacer(modifier = Modifier.width(4.dp))
                                                Text("REJECT", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, color = BroadcastRose)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    TransferTab.OUTGOING -> {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (outgoingOffers.isEmpty()) {
                                item { Text("No active outgoing negotiations.", color = DarkMuted, fontSize = 13.sp, modifier = Modifier.padding(8.dp)) }
                            }
                            items(outgoingOffers, key = { it.id }) { offer ->
                                BroadcastGlassCard(borderColor = if (offer.isCounter) BroadcastCyan else BroadcastBorderSubtle) {
                                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("To ${offer.toTeamName}", fontWeight = FontWeight.Bold, color = Color.White, fontSize = 14.sp)
                                            TagBadge(text = offer.status.name, color = if (offer.isCounter) BroadcastCyan else BroadcastAmber)
                                        }
                                        Text("Cash: ${MarketRules.formatPKR(offer.cashFromProposer)}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastEmerald)
                                        if (offer.note.isNotBlank()) Text(offer.note, fontSize = 11.sp, color = DarkMuted)
                                    }
                                }
                            }
                        }
                    }

                    TransferTab.COMPLETED -> {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (market.completedTransfers.isEmpty()) {
                                item { Text("No transfers completed yet.", color = DarkMuted, fontSize = 13.sp, modifier = Modifier.padding(8.dp)) }
                            }
                            items(market.completedTransfers, key = { it.id }) { rec ->
                                BroadcastGlassCard(borderColor = BroadcastEmerald.copy(alpha = 0.45f)) {
                                    Row(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                        Icon(Icons.Filled.SwapHoriz, contentDescription = "Completed Deal", tint = BroadcastEmerald, modifier = Modifier.size(22.dp))
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(rec.headline, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp)
                                            Text("${rec.phase.label} · ${rec.timestamp}", fontSize = 10.sp, color = DarkMuted)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    TransferTab.RUMOURS -> {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (market.bulletins.isNotEmpty()) {
                                item { SectionHeading("Bulletins", BroadcastEmerald) }
                                items(market.bulletins, key = { it.id }) { bul ->
                                    BroadcastGlassCard {
                                        Row(modifier = Modifier.fillMaxWidth().padding(12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                            Icon(Icons.Filled.Newspaper, contentDescription = bul.tag, tint = BroadcastCyan, modifier = Modifier.size(20.dp))
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(bul.headline, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp)
                                                Text(bul.detail, fontSize = 11.sp, color = DarkMuted)
                                            }
                                        }
                                    }
                                }
                            }
                            if (market.rumours.isNotEmpty()) {
                                item { SectionHeading("Paddock Rumours", BroadcastAmber) }
                                items(market.rumours, key = { it.id }) { rum ->
                                    BroadcastGlassCard(borderColor = BroadcastAmber.copy(alpha = 0.35f)) {
                                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                Text(rum.headline, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp, modifier = Modifier.weight(1f))
                                                TagBadge(text = rum.credibility, color = BroadcastAmber)
                                            }
                                            Text(rum.detail, fontSize = 11.sp, color = DarkMuted)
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

    // Free Agents Dialog
    if (showFreeAgentsDialog) {
        AlertDialog(
            onDismissRequest = { showFreeAgentsDialog = false },
            title = { Text("Free Agents (${freeAgents.size})", fontWeight = FontWeight.Bold) },
            text = {
                LazyColumn(modifier = Modifier.fillMaxWidth().heightIn(max = 360.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(freeAgents.take(40), key = { it.id }) { p ->
                        val fee = MarketRules.getDirectFreeAgentPrice(p, marqueeIds)
                        val mkt = MarketRules.getPlayerMarketPrice(p, marqueeIds)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(DarkBadgeBg)
                                .padding(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(p.name, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text("${p.nationality} · OVR ${MarketRules.getPlayerOvr(p)} · Base ${MarketRules.formatPKR(fee)} (mkt ${MarketRules.formatPKR(mkt)})", fontSize = 10.sp, color = DarkMuted)
                            }
                            TextButton(
                                onClick = {
                                    val res = TransferMarketEngine.signFreeAgentDirect(ensuredSave, userTeam.id, p.id)
                                    onUpdateMarketSave(res.save, res.message)
                                    if (res.success) showFreeAgentsDialog = false
                                }
                            ) {
                                Text("SIGN", color = BroadcastEmerald, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showFreeAgentsDialog = false }) { Text("Close") } }
        )
    }

    // Release Player Picker Dialog
    if (showReleaseDialog) {
        AlertDialog(
            onDismissRequest = { showReleaseDialog = false },
            title = { Text("Release Player (50% Refund)", fontWeight = FontWeight.Bold) },
            text = {
                LazyColumn(modifier = Modifier.fillMaxWidth().heightIn(max = 360.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(userTeam.squad, key = { it.id }) { p ->
                        val refund = MarketRules.roundToFiveLakhs(max(p.contractPrice, p.basePrice) * 0.5)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(DarkBadgeBg)
                                .padding(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(p.name, fontWeight = FontWeight.Bold, color = Color.White, fontSize = 13.sp)
                                Text("Refund: ${MarketRules.formatPKR(refund)}", fontSize = 10.sp, color = BroadcastAmber)
                            }
                            TextButton(onClick = {
                                showReleaseDialog = false
                                releaseConfirmPlayer = p
                            }) {
                                Text("RELEASE", color = BroadcastRose, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showReleaseDialog = false }) { Text("Close") } }
        )
    }

    releaseConfirmPlayer?.let { p ->
        val refund = MarketRules.roundToFiveLakhs(max(p.contractPrice, p.basePrice) * 0.5)
        AlertDialog(
            onDismissRequest = { releaseConfirmPlayer = null },
            title = { Text("Release ${p.name}?", fontWeight = FontWeight.Bold) },
            text = { Text("${p.name} will move to free agency and ${MarketRules.formatPKR(refund)} will be refunded to your purse.") },
            confirmButton = {
                TextButton(onClick = {
                    val res = TransferMarketEngine.releasePlayerFromTeam(ensuredSave, userTeam.id, p.id)
                    onUpdateMarketSave(res.save, res.message)
                    releaseConfirmPlayer = null
                }) { Text("CONFIRM", color = BroadcastRose, fontWeight = FontWeight.Bold) }
            },
            dismissButton = { TextButton(onClick = { releaseConfirmPlayer = null }) { Text("Cancel") } }
        )
    }

    // Pitch Offer Modal
    offerTargetPlayer?.let { target ->
        val toTeam = ensuredSave.teams.firstOrNull { t -> t.squad.any { it.id == target.id } }
        if (toTeam != null) {
            val offeredList = userTeam.squad.filter { it.id in offeredSwapIds }
            val validation = TransferMarketEngine.validateTransferPackage(userTeam, toTeam, offeredList, listOf(target), offerCash)
            AlertDialog(
                onDismissRequest = { offerTargetPlayer = null },
                title = { Text("Pitch Offer · ${target.name}", fontWeight = FontWeight.Bold) },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Target Club: ${toTeam.name} · Value ~${MarketRules.formatPKR(MarketRules.getPlayerMarketPrice(target, marqueeIds))}", fontSize = 11.sp, color = DarkMuted)
                        Text("Cash Offered: ${MarketRules.formatPKR(offerCash)}", fontFamily = JetBrainsMonoFamily, fontSize = 12.sp, color = BroadcastEmerald)
                        Slider(
                            value = offerCash.toFloat(),
                            onValueChange = { offerCash = MarketRules.roundToFiveLakhs(it.toDouble()) },
                            valueRange = 0f..min(40.0, max(1.0, userTeam.purse)).toFloat(),
                            colors = SliderDefaults.colors(thumbColor = BroadcastAmber, activeTrackColor = BroadcastAmber)
                        )
                        Text("Swap Players (${offeredSwapIds.size} selected):", fontSize = 11.sp, color = DarkMuted)
                        LazyColumn(modifier = Modifier.fillMaxWidth().heightIn(max = 150.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            items(userTeam.squad.take(24), key = { it.id }) { p ->
                                val picked = p.id in offeredSwapIds
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(if (picked) BroadcastFuchsia.copy(alpha = 0.25f) else DarkBadgeBg)
                                        .clickable { offeredSwapIds = if (picked) offeredSwapIds - p.id else offeredSwapIds + p.id }
                                        .padding(horizontal = 8.dp, vertical = 6.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(p.name, fontSize = 12.sp, color = Color.White)
                                    Text("OVR ${MarketRules.getPlayerOvr(p)}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                                }
                            }
                        }
                        if (!validation.isValid) {
                            Text(validation.errors.first(), fontSize = 11.sp, color = BroadcastRose, fontWeight = FontWeight.Bold)
                        }
                    }
                },
                confirmButton = {
                    TextButton(
                        enabled = validation.isValid,
                        onClick = {
                            val res = TransferMarketEngine.submitTransferOffer(
                                save = ensuredSave,
                                fromTeamId = userTeam.id,
                                toTeamId = toTeam.id,
                                offeredPlayerIds = offeredSwapIds.toList(),
                                requestedPlayerIds = listOf(target.id),
                                cashFromProposer = offerCash
                            )
                            onUpdateMarketSave(res.save, res.message)
                            offerTargetPlayer = null
                        }
                    ) { Text("SUBMIT OFFER", color = if (validation.isValid) BroadcastEmerald else DarkMuted, fontWeight = FontWeight.Bold) }
                },
                dismissButton = { TextButton(onClick = { offerTargetPlayer = null }) { Text("Cancel") } }
            )
        }
    }
}

@Composable
private fun MarketActionChip(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    accent: Color,
    testTag: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Column(
        modifier = modifier
            .minimumInteractiveComponentSize()
            .clip(RoundedCornerShape(10.dp))
            .background(accent.copy(alpha = 0.14f))
            .border(1.dp, accent.copy(alpha = 0.45f), RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .testTag(testTag)
            .padding(vertical = 8.dp, horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        Icon(icon, contentDescription = label, tint = accent, modifier = Modifier.size(16.dp))
        Text(label, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = Color.White, maxLines = 1)
    }
}
