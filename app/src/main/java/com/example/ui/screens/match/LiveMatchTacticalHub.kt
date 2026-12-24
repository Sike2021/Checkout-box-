package com.example.ui.screens.match

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.FieldPreset
import com.example.data.FieldingPresets
import com.example.engine.BattingIntent
import com.example.engine.BowlingLength
import com.example.engine.BowlingLine
import com.example.engine.LiveMatchState
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun LiveMatchTacticalHub(
    state: LiveMatchState,
    initialTab: String = "FIELD",
    onSelectFieldPreset: (FieldPreset) -> Unit,
    onSelectBattingIntent: (BattingIntent) -> Unit,
    onSelectBowlingTactics: (BowlingLength, BowlingLine) -> Unit,
    onSelectBowler: (String) -> Unit,
    onDismiss: () -> Unit
) {
    var tab by remember(initialTab) { mutableStateOf(initialTab) } // FIELD, BAT, BOWL

    BroadcastGlassCard(
        cornerRadius = 18.dp,
        borderColor = BroadcastAmber.copy(alpha = 0.55f),
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(max = 380.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "TACTICAL HUB",
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 20.sp,
                    color = BroadcastAmber
                )
                IconButton(onClick = onDismiss, modifier = Modifier.testTag("tactics_close_button")) {
                    Icon(Icons.Filled.Close, contentDescription = "Close tactics", tint = Color.White)
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("FIELD" to "Field (10)", "BAT" to "Batting", "BOWL" to "Bowling").forEach { (k, label) ->
                    FilterChip(
                        selected = tab == k,
                        onClick = { tab = k },
                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastFuchsia.copy(alpha = 0.30f),
                            selectedLabelColor = BroadcastAmber,
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("tactics_tab_$k")
                    )
                }
            }

            when (tab) {
                "FIELD" -> {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(FieldingPresets.ALL, key = { it.id }) { preset ->
                            val selected = state.activeFieldPreset.id == preset.id
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(if (selected) BroadcastAmber.copy(alpha = 0.2f) else DarkBadgeBg)
                                    .clickable {
                                        onSelectFieldPreset(preset)
                                        onDismiss()
                                    }
                                    .padding(10.dp)
                                    .testTag("field_preset_${preset.id}")
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(preset.name, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = if (selected) BroadcastAmber else Color.White)
                                        Text("Deep: ${preset.deepCount} • Ring: ${preset.ringCount} • ${preset.tag}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                    }
                                    if (selected) {
                                        Text("ACTIVE", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, fontWeight = FontWeight.Bold, color = BroadcastEmerald)
                                    }
                                }
                            }
                        }
                    }
                }
                "BAT" -> {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("BATTING AGGRESSION", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            BattingIntent.entries.forEach { intent ->
                                FilterChip(
                                    selected = state.battingIntent == intent,
                                    onClick = { onSelectBattingIntent(intent) },
                                    label = { Text(intent.label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BroadcastEmerald.copy(alpha = 0.26f),
                                        selectedLabelColor = BroadcastEmerald,
                                        containerColor = DarkBadgeBg,
                                        labelColor = DarkMuted
                                    ),
                                    modifier = Modifier.testTag("bat_intent_${intent.name}")
                                )
                            }
                        }
                        Text(
                            text = "Higher aggression lifts boundary chance (+6s/+4s) while increasing wicket risk.",
                            fontSize = 11.sp,
                            color = DarkMuted
                        )
                    }
                }
                "BOWL" -> {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        item {
                            Text("DELIVERY LENGTH", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                BowlingLength.entries.forEach { len ->
                                    FilterChip(
                                        selected = state.bowlingLength == len,
                                        onClick = { onSelectBowlingTactics(len, state.bowlingLine) },
                                        label = { Text(len.label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = BroadcastAmber.copy(alpha = 0.25f),
                                            selectedLabelColor = BroadcastAmber,
                                            containerColor = DarkBadgeBg,
                                            labelColor = DarkMuted
                                        )
                                    )
                                }
                            }
                        }
                        item {
                            Text("DELIVERY LINE", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                BowlingLine.entries.forEach { line ->
                                    FilterChip(
                                        selected = state.bowlingLine == line,
                                        onClick = { onSelectBowlingTactics(state.bowlingLength, line) },
                                        label = { Text(line.label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = BroadcastCyan.copy(alpha = 0.25f),
                                            selectedLabelColor = BroadcastCyan,
                                            containerColor = DarkBadgeBg,
                                            labelColor = DarkMuted
                                        )
                                    )
                                }
                            }
                        }
                        item {
                            Text("SELECT BOWLER", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastFuchsia)
                        }
                        items(state.bowlingXI, key = { it.id }) { bw ->
                            val isActive = state.bowlerId == bw.id
                            val bowled = state.oversByBowler[bw.id] ?: 0
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(if (isActive) BroadcastCyan.copy(alpha = 0.22f) else DarkBadgeBg)
                                    .clickable { onSelectBowler(bw.id) }
                                    .padding(horizontal = 10.dp, vertical = 8.dp)
                            ) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("${bw.name} (${bw.role.code})", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = if (isActive) BroadcastCyan else Color.White)
                                    Text("Skill ${bw.secondarySkill} • $bowled ov", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
