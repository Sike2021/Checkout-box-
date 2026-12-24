package com.example.ui.screens.league

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.engine.CoreUtils
import com.example.model.Format
import com.example.model.Player
import com.example.model.PlayerStats
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

private data class StatRow(val player: Player, val stats: PlayerStats, val teamName: String)

@Composable
fun StatsScreen(
    save: CareerSaveData,
    onViewPlayer: (Player) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var formatKey by remember { mutableStateOf("ALL") } // ALL or Format.name
    var category by remember { mutableStateOf("BATTING") } // BATTING, BOWLING, MVP, FIELDING
    var query by remember { mutableStateOf("") }

    val teamByPlayerId = remember(save.teams) {
        save.teams.flatMap { t -> t.squad.map { it.id to t.name } }.toMap()
    }

    val rows = remember(save.allPlayers, formatKey, category, query, teamByPlayerId) {
        val formats = if (formatKey == "ALL") {
            listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)
        } else {
            listOf(Format.valueOf(formatKey))
        }
        val mapped = save.allPlayers.map { p ->
            val st = if (formats.size == 1) p.stats[formats.first()] ?: PlayerStats()
            else CoreUtils.aggregateStats(p, formats)
            StatRow(p, st, teamByPlayerId[p.id] ?: p.teamName ?: "Free Agent")
        }.filter { row ->
            query.isBlank() || row.player.name.contains(query, ignoreCase = true) ||
                row.teamName.contains(query, ignoreCase = true)
        }
        when (category) {
            "BOWLING" -> mapped.sortedWith(compareByDescending<StatRow> { it.stats.wickets }.thenBy { if (it.stats.economy > 0) it.stats.economy else 99.0 })
            "FIELDING" -> mapped.sortedByDescending { it.stats.catches + it.stats.runOuts }
            "ALL_ROUND" -> mapped.sortedByDescending { it.stats.runs + it.stats.wickets * 25 }
            "BOUNDARIES" -> mapped.sortedByDescending { it.stats.sixes * 2 + it.stats.fours }
            "MVP" -> mapped.sortedByDescending { it.stats.runs + it.stats.wickets * 20 + it.stats.sixes * 2 + it.stats.catches * 10 + it.stats.manOfTheMatchAwards * 50 }
            else -> mapped.sortedWith(compareByDescending<StatRow> { it.stats.runs }.thenByDescending { it.stats.strikeRate })
        }.take(50)
    }

    val totals = remember(save.allPlayers, formatKey) {
        val formats = if (formatKey == "ALL") listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD) else listOf(Format.valueOf(formatKey))
        var r = 0; var w = 0; var s4 = 0; var s6 = 0; var c100 = 0
        save.allPlayers.forEach { p ->
            val st = if (formats.size == 1) p.stats[formats.first()] ?: PlayerStats() else CoreUtils.aggregateStats(p, formats)
            r += st.runs; w += st.wickets; s4 += st.fours; s6 += st.sixes; c100 += st.hundreds
        }
        listOf("RUNS" to "$r", "WKTS" to "$w", "4s" to "$s4", "6s" to "$s6", "100s" to "$c100")
    }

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
                IconButton(onClick = onBack, modifier = Modifier.testTag("stats_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.league_stats_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.sp,
                        color = Color.White
                    )
                    Text(
                        text = "Top 50 Leaders • Tap any player for full profile",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 11.sp,
                        color = BroadcastCyan
                    )
                }
                Icon(Icons.Filled.BarChart, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(24.dp))
            }

            // Format chips
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                listOf("ALL" to "ALL", "T10" to "T10", "T20" to "T20", "ODI" to "ODI", "SHIELD" to "FC").forEach { (k, label) ->
                    FilterChip(
                        selected = formatKey == k,
                        onClick = { formatKey = k },
                        label = { Text(label, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastFuchsia.copy(alpha = 0.30f),
                            selectedLabelColor = BroadcastAmber,
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("stats_format_$k")
                    )
                }
            }

            // Category tabs
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                listOf(
                    "BATTING" to "Batting",
                    "BOWLING" to "Bowling",
                    "ALL_ROUND" to "All-Round",
                    "BOUNDARIES" to "4s & 6s",
                    "MVP" to "MVP",
                    "FIELDING" to "Fielding"
                ).forEach { (k, label) ->
                    FilterChip(
                        selected = category == k,
                        onClick = { category = k },
                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastCyan.copy(alpha = 0.25f),
                            selectedLabelColor = BroadcastCyan,
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("stats_cat_$k")
                    )
                }
            }

            // Aggregate Summary Strip
            Row(
                modifier = Modifier.fillMaxWidth().widthIn(max = 720.dp).padding(vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                totals.forEach { (lbl, v) ->
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(8.dp))
                            .background(DarkBadgeBg)
                            .padding(vertical = 6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(lbl, fontFamily = JetBrainsMonoFamily, fontSize = 8.sp, color = DarkMuted)
                        Text(v, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, color = BroadcastAmber)
                    }
                }
            }

            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search player or franchise...", fontSize = 12.sp, color = DarkMuted) },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = BroadcastCyan) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = BroadcastCyan,
                    unfocusedBorderColor = BroadcastBorderSubtle,
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .padding(vertical = 6.dp)
                    .testTag("stats_search_input")
            )

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 720.dp),
                contentPadding = PaddingValues(top = 4.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                itemsIndexed(rows, key = { _, r -> r.player.id }) { idx, row ->
                    val s = row.stats
                    val primaryVal = when (category) {
                        "BOWLING" -> "${s.wickets} W"
                        "FIELDING" -> "${s.catches + s.runOuts} DIS"
                        "ALL_ROUND" -> "${s.runs}R/${s.wickets}W"
                        "BOUNDARIES" -> "${s.sixes}×6 / ${s.fours}×4"
                        "MVP" -> "${s.runs + s.wickets * 20 + s.sixes * 2 + s.catches * 10 + s.manOfTheMatchAwards * 50} PTS"
                        else -> "${s.runs} R"
                    }
                    val subMetrics = when (category) {
                        "BOWLING" -> "Econ ${s.economy} • Avg ${s.bowlingAverage} • Best ${s.bestBowling} • ${s.fiveWicketHauls}x5W"
                        "FIELDING" -> "${s.catches} catches • ${s.runOuts} run outs • ${s.matches} matches"
                        "ALL_ROUND" -> "SR ${s.strikeRate} • Econ ${s.economy} • ${s.manOfTheMatchAwards} POTM"
                        "BOUNDARIES" -> "Total ${s.sixes * 6 + s.fours * 4} boundary runs • SR ${s.strikeRate}"
                        "MVP" -> "${s.runs}r • ${s.wickets}w • ${s.sixes}x6 • ${s.manOfTheMatchAwards} POTM"
                        else -> "Avg ${s.average} • SR ${s.strikeRate} • HS ${s.highestScore} • ${s.fifties}/${s.hundreds} • ${s.sixes}x6"
                    }
                    val rankColor = when (idx) {
                        0 -> BroadcastAmber
                        1 -> BroadcastCyan
                        2 -> BroadcastEmerald
                        else -> DarkMuted
                    }

                    BroadcastGlassCard(
                        cornerRadius = 12.dp,
                        borderColor = if (idx == 0) BroadcastAmber.copy(alpha = 0.55f) else BroadcastBorderSubtle,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onViewPlayer(row.player) }
                            .testTag("stats_row_${row.player.id}")
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(30.dp)
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(rankColor.copy(alpha = 0.18f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "${idx + 1}",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    color = rankColor
                                )
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = row.player.name,
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 16.sp,
                                    color = Color.White,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "${row.teamName} • ${row.player.role.code}",
                                    fontSize = 10.sp,
                                    color = BroadcastFuchsia
                                )
                                Text(
                                    text = subMetrics,
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 10.sp,
                                    color = DarkMuted,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Text(
                                text = primaryVal,
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                                color = if (idx == 0) BroadcastAmber else BroadcastEmerald
                            )
                        }
                    }
                }
            }
        }
    }
}
