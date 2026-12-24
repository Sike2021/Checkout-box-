package com.example.ui.screens.league

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.FastForward
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.model.Format
import com.example.model.Standing
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.BroadcastTeamShield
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
import java.util.Locale

private val TABLE_FORMATS = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)

@Composable
fun StandingsScreen(
    save: CareerSaveData,
    onChangeFormat: (Format) -> Unit,
    onSimulateNext: () -> Unit,
    onSimulateRoundRobin: () -> Unit,
    onOpenSchedule: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedFormat by remember(save.currentFormat) {
        mutableStateOf(if (save.currentFormat == Format.WLT20) Format.T20 else save.currentFormat)
    }

    val rows = remember(save.standings, selectedFormat) {
        save.standings[selectedFormat.name].orEmpty()
            .sortedWith(compareByDescending<Standing> { it.points }.thenByDescending { it.netRunRate }.thenByDescending { it.won })
    }
    val results = save.matchResults[selectedFormat.name].orEmpty()
    val fixtures = save.schedule[selectedFormat.name].orEmpty()

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .padding(top = 8.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("standings_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = Color.White
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.league_standings_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.sp,
                        color = Color.White
                    )
                    Text(
                        text = "${selectedFormat.displayName} • ${results.size}/${fixtures.size} played",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 11.sp,
                        color = BroadcastEmerald
                    )
                }
                Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(24.dp))
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TABLE_FORMATS.forEach { fmt ->
                    FilterChip(
                        selected = selectedFormat == fmt,
                        onClick = {
                            selectedFormat = fmt
                            onChangeFormat(fmt)
                        },
                        label = { Text(fmt.shortLabel, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastFuchsia.copy(alpha = 0.30f),
                            selectedLabelColor = BroadcastAmber,
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("standings_format_${fmt.name}")
                    )
                }
            }

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 720.dp),
                contentPadding = PaddingValues(top = 8.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onSimulateNext,
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                            modifier = Modifier.weight(1f).testTag("standings_sim_next")
                        ) {
                            Icon(Icons.Filled.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("SIM NEXT", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                        }
                        OutlinedButton(
                            onClick = onSimulateRoundRobin,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.weight(1f).testTag("standings_sim_stage")
                        ) {
                            Icon(Icons.Filled.FastForward, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("SIM STAGE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = BroadcastCyan)
                        }
                    }
                }

                // Points Table Card
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            // Header Row
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(DarkBadgeBg)
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("#", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, modifier = Modifier.width(24.dp))
                                Text("TEAM", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = DarkMuted, modifier = Modifier.weight(1f))
                                Text("P", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                Text("W", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                Text("L", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastRose, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                Text("PTS", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = BroadcastAmber, textAlign = TextAlign.Center, modifier = Modifier.width(34.dp))
                                Text("NRR", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, textAlign = TextAlign.End, modifier = Modifier.width(48.dp))
                            }

                            rows.forEachIndexed { idx, row ->
                                val isQualified = idx < 4
                                val isUser = row.teamId == save.userTeamId
                                val td = InitialData.getTeamById(row.teamId)
                                val bgColor = when {
                                    isUser -> BroadcastFuchsia.copy(alpha = 0.16f)
                                    isQualified -> BroadcastEmerald.copy(alpha = 0.05f)
                                    else -> Color.Transparent
                                }
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(bgColor)
                                        .padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .width(24.dp),
                                        contentAlignment = Alignment.CenterStart
                                    ) {
                                        Text(
                                            text = "${idx + 1}",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 12.sp,
                                            color = if (isQualified) BroadcastEmerald else DarkMuted
                                        )
                                    }
                                    Row(
                                        modifier = Modifier.weight(1f),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        if (td != null) BroadcastTeamShield(td, size = 24.dp)
                                        Text(
                                            text = row.teamName,
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = if (isUser) FontWeight.ExtraBold else FontWeight.Bold,
                                            fontSize = 15.sp,
                                            color = if (isUser) BroadcastAmber else Color.White,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                    Text("${row.played}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = Color.White, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                    Text("${row.won}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastEmerald, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                    Text("${row.lost}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastRose, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                    Text("${row.points}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = BroadcastAmber, textAlign = TextAlign.Center, modifier = Modifier.width(34.dp))
                                    Text(
                                        text = String.format(Locale.US, "%+.2f", row.netRunRate),
                                        fontFamily = JetBrainsMonoFamily,
                                        fontSize = 10.sp,
                                        color = if (row.netRunRate >= 0) BroadcastCyan else BroadcastRose,
                                        textAlign = TextAlign.End,
                                        modifier = Modifier.width(48.dp)
                                    )
                                }
                                if (idx == 3) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(1.5.dp)
                                            .background(BroadcastEmerald.copy(alpha = 0.5f))
                                    )
                                } else if (idx < rows.lastIndex) {
                                    HorizontalDivider(color = BroadcastBorderSubtle)
                                }
                            }
                        }
                    }
                }

                // Legend & Quick Totals
                item {
                    BroadcastGlassCard(cornerRadius = 12.dp) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Box(
                                    modifier = Modifier
                                        .size(10.dp)
                                        .clip(RoundedCornerShape(2.dp))
                                        .background(BroadcastEmerald)
                                )
                                Text("Top 4 qualify for Semi-Finals", fontSize = 11.sp, color = DarkMuted)
                            }
                            OutlinedButton(
                                onClick = onOpenSchedule,
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.testTag("standings_open_schedule")
                            ) {
                                Text("Schedule", fontSize = 11.sp, color = BroadcastCyan)
                            }
                        }
                    }
                }

                if (results.isNotEmpty()) {
                    item {
                        Text(
                            text = "RECENT RESULTS",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 15.sp,
                            letterSpacing = 1.sp,
                            color = BroadcastCyan
                        )
                    }
                    itemsIndexed(results.takeLast(5).reversed()) { _, r ->
                        BroadcastGlassCard(cornerRadius = 10.dp, borderColor = BroadcastBorderSubtle) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(10.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(r.resultText, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                Text(r.summary, fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                            }
                        }
                    }
                }
            }
        }
    }
}
