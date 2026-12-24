package com.example.ui.screens.squad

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
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.SwapVert
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.engine.LineupManager
import com.example.model.Format
import com.example.model.Player
import com.example.model.TeamFormatLineups
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.RolePill
import com.example.ui.components.SectionHeading
import com.example.ui.components.TagBadge
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun LineupsScreen(
    save: CareerSaveData,
    initialTeamId: String,
    onUpdateLineups: (teamId: String, format: Format, updated: TeamFormatLineups) -> Unit,
    onUpdateCaptain: (teamId: String, format: Format, playerId: String, isVice: Boolean) -> Unit,
    onViewPlayer: (Player) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedTeamId by remember { mutableStateOf(initialTeamId) }
    var selectedFormat by remember { mutableStateOf(Format.T20) }
    var selectedPreset by remember { mutableStateOf("LU1") }
    var swapCandidateId by remember { mutableStateOf<String?>(null) }

    val team = save.teams.firstOrNull { it.id == selectedTeamId } ?: save.teams.firstOrNull()
    val playerMap = remember(save.allPlayers) { save.allPlayers.associateBy { it.id } }
    val squad = remember(team, playerMap) {
        team?.squad?.mapNotNull { playerMap[it.id] ?: it }.orEmpty()
    }
    val presets = remember(save.lineups, team?.id, selectedFormat, squad) {
        if (team != null) LineupManager.getTeamLineupPresets(save, team.id, selectedFormat, squad)
        else TeamFormatLineups()
    }

    fun getPresetIds(key: String): List<String> = when (key) {
        "LU2" -> presets.lu2
        "LU3" -> presets.lu3
        else -> presets.lu1
    }

    fun savePresetIds(key: String, ids: List<String>) {
        if (team == null) return
        val next = when (key) {
            "LU2" -> presets.copy(lu2 = ids, active = key)
            "LU3" -> presets.copy(lu3 = ids, active = key)
            else -> presets.copy(lu1 = ids, active = key)
        }
        onUpdateLineups(team.id, selectedFormat, next)
    }

    val xiIds = getPresetIds(selectedPreset)
    val playingXI = xiIds.mapNotNull { id -> squad.firstOrNull { it.id == id } }
    val bench = squad.filter { p -> xiIds.none { it == p.id } }
    val maxForeign = LineupManager.getMaxForeignPlayersForFormat(selectedFormat)
    val foreignCount = LineupManager.countForeign(playingXI)
    val overLimit = foreignCount > maxForeign
    val captainId = team?.captains?.get(selectedFormat)
    val vcId = team?.viceCaptains?.get(selectedFormat)

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 680.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("lineups_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.lineups_title).uppercase(),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.2.sp,
                        color = Color.White
                    )
                    Text(
                        text = "${team?.name ?: "Team"} · ${selectedFormat.shortLabel} · $selectedPreset",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = BroadcastAmber
                    )
                }
                OutlinedButton(
                    onClick = {
                        if (team != null) {
                            val fresh = LineupManager.generateFormatPresets(squad, selectedFormat)
                            onUpdateLineups(team.id, selectedFormat, fresh.copy(active = selectedPreset))
                            swapCandidateId = null
                        }
                    },
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.dp, BroadcastEmerald.copy(alpha = 0.6f)),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    modifier = Modifier.testTag("lineups_autopick_button")
                ) {
                    Icon(Icons.Filled.Refresh, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("AUTO XI", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BroadcastEmerald)
                }
            }

            Spacer(Modifier.height(6.dp))

            // Team & Format & Preset selectors
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 680.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    save.teams.forEach { t ->
                        FilterChip(
                            selected = t.id == selectedTeamId,
                            onClick = { selectedTeamId = t.id; swapCandidateId = null },
                            label = { Text(t.name, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BroadcastFuchsia,
                                selectedLabelColor = Color.White
                            )
                        )
                    }
                }
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD).forEach { f ->
                        FilterChip(
                            selected = f == selectedFormat,
                            onClick = { selectedFormat = f; swapCandidateId = null },
                            label = { Text(f.shortLabel, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BroadcastAmber,
                                selectedLabelColor = Color.Black
                            )
                        )
                    }
                    listOf("LU1", "LU2", "LU3").forEach { key ->
                        FilterChip(
                            selected = key == selectedPreset,
                            onClick = {
                                selectedPreset = key
                                swapCandidateId = null
                                team?.let { onUpdateLineups(it.id, selectedFormat, presets.copy(active = key)) }
                            },
                            label = { Text(key, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BroadcastEmerald,
                                selectedLabelColor = Color(0xFF052E16)
                            )
                        )
                    }
                }
                // Compliance Banner
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (overLimit) Color(0x33F43F5E) else BroadcastEmerald.copy(alpha = 0.14f))
                        .border(
                            1.dp,
                            if (overLimit) Color(0xFFF43F5E) else BroadcastEmerald.copy(alpha = 0.45f),
                            RoundedCornerShape(8.dp)
                        )
                        .padding(horizontal = 12.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "OVERSEAS: $foreignCount / $maxForeign MAX",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (overLimit) Color(0xFFF43F5E) else BroadcastEmerald
                    )
                    Text(
                        text = if (swapCandidateId != null) "TAP PLAYER TO SWAP" else "TAP ⇄ TO SWAP",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = BroadcastAmber
                    )
                }
            }

            Spacer(Modifier.height(8.dp))

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 680.dp),
                verticalArrangement = Arrangement.spacedBy(7.dp),
                contentPadding = PaddingValues(bottom = 24.dp)
            ) {
                item { SectionHeading("Playing XI (${playingXI.size})", BroadcastEmerald) }

                itemsIndexed(playingXI, key = { _, p -> "xi_${p.id}" }) { idx, p ->
                    val isSwapSelected = swapCandidateId == p.id
                    LineupPlayerRow(
                        orderLabel = "${idx + 1}",
                        player = p,
                        teamKit = team?.kit,
                        isCaptain = p.id == captainId,
                        isViceCaptain = p.id == vcId,
                        isSwapSelected = isSwapSelected,
                        showOrderButtons = true,
                        canMoveUp = idx > 0,
                        canMoveDown = idx < playingXI.lastIndex,
                        onMoveUp = {
                            val list = xiIds.toMutableList()
                            val tmp = list[idx - 1]; list[idx - 1] = list[idx]; list[idx] = tmp
                            savePresetIds(selectedPreset, list)
                        },
                        onMoveDown = {
                            val list = xiIds.toMutableList()
                            val tmp = list[idx + 1]; list[idx + 1] = list[idx]; list[idx] = tmp
                            savePresetIds(selectedPreset, list)
                        },
                        onToggleCaptain = {
                            team?.let { onUpdateCaptain(it.id, selectedFormat, p.id, false) }
                        },
                        onSwapTap = {
                            val cand = swapCandidateId
                            if (cand == null) {
                                swapCandidateId = p.id
                            } else if (cand == p.id) {
                                swapCandidateId = null
                            } else {
                                val next = xiIds.toMutableList()
                                val iA = next.indexOf(p.id)
                                val iB = next.indexOf(cand)
                                if (iA >= 0 && iB >= 0) {
                                    next[iA] = cand; next[iB] = p.id
                                    savePresetIds(selectedPreset, next)
                                } else if (iA >= 0) {
                                    next[iA] = cand
                                    savePresetIds(selectedPreset, next)
                                }
                                swapCandidateId = null
                            }
                        },
                        onProfileTap = { onViewPlayer(p) }
                    )
                }

                item {
                    Spacer(Modifier.height(6.dp))
                    SectionHeading("Bench & Reserves (${bench.size})", BroadcastAmber)
                }

                itemsIndexed(bench, key = { _, p -> "bench_${p.id}" }) { _, p ->
                    val isSwapSelected = swapCandidateId == p.id
                    LineupPlayerRow(
                        orderLabel = "BN",
                        player = p,
                        teamKit = team?.kit,
                        isCaptain = p.id == captainId,
                        isViceCaptain = p.id == vcId,
                        isSwapSelected = isSwapSelected,
                        showOrderButtons = false,
                        canMoveUp = false,
                        canMoveDown = false,
                        onMoveUp = {},
                        onMoveDown = {},
                        onToggleCaptain = {},
                        onSwapTap = {
                            val cand = swapCandidateId
                            if (cand == null) {
                                swapCandidateId = p.id
                            } else if (cand == p.id) {
                                swapCandidateId = null
                            } else {
                                val next = xiIds.toMutableList()
                                val xiIdx = next.indexOf(cand)
                                if (xiIdx >= 0) {
                                    next[xiIdx] = p.id
                                    savePresetIds(selectedPreset, next)
                                }
                                swapCandidateId = null
                            }
                        },
                        onProfileTap = { onViewPlayer(p) }
                    )
                }
            }
        }
    }
}

@Composable
private fun LineupPlayerRow(
    orderLabel: String,
    player: Player,
    teamKit: com.example.model.TeamKit?,
    isCaptain: Boolean,
    isViceCaptain: Boolean,
    isSwapSelected: Boolean,
    showOrderButtons: Boolean,
    canMoveUp: Boolean,
    canMoveDown: Boolean,
    onMoveUp: () -> Unit,
    onMoveDown: () -> Unit,
    onToggleCaptain: () -> Unit,
    onSwapTap: () -> Unit,
    onProfileTap: () -> Unit
) {
    BroadcastGlassCard(
        cornerRadius = 11.dp,
        borderColor = if (isSwapSelected) BroadcastAmber else BroadcastBorderSubtle
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onProfileTap)
                .padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = orderLabel,
                fontFamily = JetBrainsMonoFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 11.sp,
                color = if (showOrderButtons) BroadcastEmerald else DarkMuted,
                modifier = Modifier.width(22.dp)
            )
            PlayerAvatar(player = player, size = 38.dp, cornerRadius = 8.dp, kit = teamKit)
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = player.name,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                        maxLines = 1
                    )
                    if (isCaptain) TagBadge("C", BroadcastAmber)
                    else if (isViceCaptain) TagBadge("VC", Color(0xFF38BDF8))
                    if (player.isForeign) TagBadge("OVS", Color(0xFFF43F5E))
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    RolePill(player.role)
                    Text(
                        text = "BAT ${player.battingSkill} · BWL ${player.secondarySkill}",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = DarkMuted
                    )
                }
            }
            if (showOrderButtons) {
                IconButton(onClick = onMoveUp, enabled = canMoveUp) {
                    Icon(
                        Icons.Filled.ArrowUpward,
                        contentDescription = "Move up",
                        tint = if (canMoveUp) Color.White else Color(0x33FFFFFF),
                        modifier = Modifier.size(16.dp)
                    )
                }
                IconButton(onClick = onMoveDown, enabled = canMoveDown) {
                    Icon(
                        Icons.Filled.ArrowDownward,
                        contentDescription = "Move down",
                        tint = if (canMoveDown) Color.White else Color(0x33FFFFFF),
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
            IconButton(
                onClick = onSwapTap,
                modifier = Modifier.testTag("swap_${player.id}")
            ) {
                Icon(
                    Icons.Filled.SwapVert,
                    contentDescription = "Swap player",
                    tint = if (isSwapSelected) BroadcastAmber else BroadcastEmerald,
                    modifier = Modifier.size(20.dp)
                )
            }
        }
    }
}
