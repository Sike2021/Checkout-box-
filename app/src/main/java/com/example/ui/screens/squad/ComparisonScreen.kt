package com.example.ui.screens.squad

import androidx.activity.compose.BackHandler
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
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.model.Format
import com.example.model.Player
import com.example.model.PlayerStats
import com.example.model.Team
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.SectionHeading
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun ComparisonScreen(
    save: CareerSaveData,
    initialPlayerId: String? = null,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var mode by remember { mutableStateOf("pvp") }
    var format by remember { mutableStateOf(Format.T20) }
    val sortedPlayers = remember(save.allPlayers) { save.allPlayers.sortedBy { it.name } }
    val sortedTeams = remember(save.teams) { save.teams.sortedBy { it.name } }

    var slot1Id by remember(initialPlayerId) {
        mutableStateOf(initialPlayerId ?: sortedPlayers.firstOrNull()?.id.orEmpty())
    }
    var slot2Id by remember {
        mutableStateOf(sortedPlayers.getOrNull(1)?.id.orEmpty())
    }

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier.fillMaxWidth().widthIn(max = 680.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("compare_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Text(
                    text = stringResource(R.string.compare_title).uppercase(),
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 24.sp,
                    letterSpacing = 1.2.sp,
                    color = Color.White,
                    modifier = Modifier.weight(1f)
                )
            }

            Spacer(Modifier.height(6.dp))

            // Mode Tabs
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 680.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0x55000000))
                    .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                    .padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                listOf("pvp" to "PLAYER VS PLAYER", "tvt" to "TEAM VS TEAM").forEach { (id, label) ->
                    val active = mode == id
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .minimumInteractiveComponentSize()
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (active) BroadcastFuchsia else Color.Transparent)
                            .clickable {
                                mode = id
                                if (id == "pvp") {
                                    slot1Id = initialPlayerId ?: sortedPlayers.firstOrNull()?.id.orEmpty()
                                    slot2Id = sortedPlayers.getOrNull(1)?.id.orEmpty()
                                } else {
                                    slot1Id = sortedTeams.firstOrNull()?.id.orEmpty()
                                    slot2Id = sortedTeams.getOrNull(1)?.id.orEmpty()
                                }
                            }
                            .padding(vertical = 8.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(label, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = if (active) Color.White else DarkMuted)
                    }
                }
            }

            Spacer(Modifier.height(6.dp))

            Row(
                modifier = Modifier.fillMaxWidth().widthIn(max = 680.dp).horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD).forEach { f ->
                    FilterChip(
                        selected = format == f,
                        onClick = { format = f },
                        label = { Text(f.shortLabel, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastAmber,
                            selectedLabelColor = Color.Black
                        )
                    )
                }
            }

            Spacer(Modifier.height(8.dp))

            LazyColumn(
                modifier = Modifier.fillMaxWidth().weight(1f).widthIn(max = 680.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(bottom = 28.dp)
            ) {
                item {
                    val options = if (mode == "pvp") sortedPlayers.map { it.id to it.name } else sortedTeams.map { it.id to it.name }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        SelectorBox(
                            label = if (mode == "pvp") "Player 1" else "Team 1",
                            selectedId = slot1Id,
                            options = options,
                            onSelect = { slot1Id = it },
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = "VS",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 20.sp,
                            color = BroadcastAmber
                        )
                        SelectorBox(
                            label = if (mode == "pvp") "Player 2" else "Team 2",
                            selectedId = slot2Id,
                            options = options,
                            onSelect = { slot2Id = it },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                if (mode == "pvp") {
                    val p1 = save.allPlayers.firstOrNull { it.id == slot1Id }
                    val p2 = save.allPlayers.firstOrNull { it.id == slot2Id }
                    if (p1 != null && p2 != null) {
                        item { PlayerComparisonCard(p1, p2, format) }
                    }
                } else {
                    val t1 = save.teams.firstOrNull { it.id == slot1Id }
                    val t2 = save.teams.firstOrNull { it.id == slot2Id }
                    if (t1 != null && t2 != null) {
                        item { TeamComparisonCard(t1, t2) }
                    }
                }
            }
        }
    }
}

@Composable
private fun SelectorBox(
    label: String,
    selectedId: String,
    options: List<Pair<String, String>>,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    var expanded by remember { mutableStateOf(false) }
    val selectedName = options.firstOrNull { it.first == selectedId }?.second ?: "Select..."

    Box(modifier = modifier) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .minimumInteractiveComponentSize()
                .clip(RoundedCornerShape(10.dp))
                .background(Color(0x55150833))
                .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                .clickable { expanded = true }
                .padding(horizontal = 12.dp, vertical = 10.dp)
        ) {
            Text(label.uppercase(), fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
            Text(selectedName, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false }
        ) {
            options.take(60).forEach { (id, name) ->
                DropdownMenuItem(
                    text = { Text(name) },
                    onClick = { onSelect(id); expanded = false }
                )
            }
        }
    }
}

@Composable
private fun PlayerComparisonCard(p1: Player, p2: Player, format: Format) {
    val s1 = p1.stats[format] ?: PlayerStats()
    val s2 = p2.stats[format] ?: PlayerStats()

    BroadcastGlassCard(cornerRadius = 16.dp) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.weight(1f)) {
                    PlayerAvatar(player = p1, size = 64.dp, cornerRadius = 12.dp)
                    Spacer(Modifier.height(4.dp))
                    Text(p1.name, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(p1.nationality, fontSize = 10.sp, color = DarkMuted)
                }
                Text("VS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = BroadcastAmber)
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.weight(1f)) {
                    PlayerAvatar(player = p2, size = 64.dp, cornerRadius = 12.dp)
                    Spacer(Modifier.height(4.dp))
                    Text(p2.name, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(p2.nationality, fontSize = 10.sp, color = DarkMuted)
                }
            }

            SectionHeading("Ratings")
            CompareRow("Batting Skill", p1.battingSkill.toDouble(), p2.battingSkill.toDouble())
            CompareRow("Bowling / WK", p1.secondarySkill.toDouble(), p2.secondarySkill.toDouble())
            CompareRow("Form", p1.form.toDouble(), p2.form.toDouble())
            CompareRow("Potential", p1.potential.toDouble(), p2.potential.toDouble())

            SectionHeading("Batting (${format.shortLabel})", Color(0xFF38BDF8))
            CompareRow("Matches", s1.matches.toDouble(), s2.matches.toDouble())
            CompareRow("Runs", s1.runs.toDouble(), s2.runs.toDouble())
            CompareRow("Average", s1.average, s2.average, decimals = 1)
            CompareRow("Strike Rate", s1.strikeRate, s2.strikeRate, decimals = 1)
            CompareRow("High Score", s1.highestScore.toDouble(), s2.highestScore.toDouble())
            CompareRow("50s / 100s", (s1.fifties + s1.hundreds).toDouble(), (s2.fifties + s2.hundreds).toDouble())

            SectionHeading("Bowling (${format.shortLabel})", BroadcastFuchsia)
            CompareRow("Wickets", s1.wickets.toDouble(), s2.wickets.toDouble())
            CompareRow("Economy", s1.economy, s2.economy, lowerIsBetter = true, decimals = 2)
            CompareRow("Bowl Avg", s1.bowlingAverage, s2.bowlingAverage, lowerIsBetter = true, decimals = 1)
            CompareRow("Catches", s1.catches.toDouble(), s2.catches.toDouble())
        }
    }
}

@Composable
private fun TeamComparisonCard(t1: Team, t2: Team) {
    val bat1 = t1.squad.map { it.battingSkill }.average().takeIf { !it.isNaN() } ?: 0.0
    val bat2 = t2.squad.map { it.battingSkill }.average().takeIf { !it.isNaN() } ?: 0.0
    val bwl1 = t1.squad.map { it.secondarySkill }.average().takeIf { !it.isNaN() } ?: 0.0
    val bwl2 = t2.squad.map { it.secondarySkill }.average().takeIf { !it.isNaN() } ?: 0.0
    val ovs1 = t1.squad.count { it.isForeign }.toDouble()
    val ovs2 = t2.squad.count { it.isForeign }.toDouble()

    BroadcastGlassCard(cornerRadius = 16.dp) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(t1.name.uppercase(), fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = Color.White, modifier = Modifier.weight(1f))
                Text("VS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = BroadcastAmber)
                Text(t2.name.uppercase(), fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = Color.White, textAlign = TextAlign.End, modifier = Modifier.weight(1f))
            }
            SectionHeading("Franchise Strength")
            CompareRow("Squad Size", t1.squad.size.toDouble(), t2.squad.size.toDouble())
            CompareRow("Avg Batting", bat1, bat2, decimals = 1)
            CompareRow("Avg Bowling", bwl1, bwl2, decimals = 1)
            CompareRow("Overseas Players", ovs1, ovs2)
            CompareRow("Purse (Cr)", t1.purse, t2.purse, decimals = 1)
        }
    }
}

@Composable
private fun CompareRow(
    label: String,
    v1: Double,
    v2: Double,
    lowerIsBetter: Boolean = false,
    decimals: Int = 0
) {
    val better1 = if (lowerIsBetter) (v1 > 0 && (v2 == 0.0 || v1 < v2)) else v1 > v2
    val better2 = if (lowerIsBetter) (v2 > 0 && (v1 == 0.0 || v2 < v1)) else v2 > v1
    val fmt = { v: Double -> if (decimals == 0) v.toInt().toString() else "%.${decimals}f".format(v) }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .border(0.5.dp, Color(0x22FFFFFF), RoundedCornerShape(6.dp))
            .padding(horizontal = 10.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = fmt(v1),
            fontFamily = JetBrainsMonoFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 13.sp,
            color = if (better1) BroadcastEmerald else Color.White,
            modifier = Modifier.weight(1f)
        )
        Text(
            text = label.uppercase(),
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            color = DarkMuted,
            textAlign = TextAlign.Center,
            modifier = Modifier.weight(1.4f)
        )
        Text(
            text = fmt(v2),
            fontFamily = JetBrainsMonoFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 13.sp,
            color = if (better2) BroadcastEmerald else Color.White,
            textAlign = TextAlign.End,
            modifier = Modifier.weight(1f)
        )
    }
}
