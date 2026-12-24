package com.example.ui.screens.match

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.engine.CoreUtils
import com.example.model.MatchResult
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastGold
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun MatchResultScreen(
    result: MatchResult,
    onDone: () -> Unit
) {
    BackHandler(onBack = onDone)
    var innIdx by remember { mutableStateOf(0) }
    val activeInning = result.innings.getOrNull(innIdx)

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
                IconButton(onClick = onDone, modifier = Modifier.testTag("result_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text("MATCH SCORECARD", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, color = Color.White)
                    Text("${result.format.shortLabel} • ${result.groundName}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastCyan)
                }
            }

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 720.dp),
                contentPadding = PaddingValues(top = 6.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                // Result Summary Banner
                item {
                    BroadcastGlassCard(cornerRadius = 16.dp, borderColor = BroadcastEmerald.copy(alpha = 0.6f)) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Brush.horizontalGradient(listOf(BroadcastEmerald.copy(alpha = 0.16f), Color.Transparent)))
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(result.resultText, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = BroadcastEmerald)
                            Text(result.summary, fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = Color.White)
                            result.manOfTheMatch?.let { m ->
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = BroadcastGold, modifier = Modifier.size(16.dp))
                                    Text("POTM: ${m.playerName} (${m.summary})", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = BroadcastAmber)
                                }
                            }
                        }
                    }
                }

                // Innings tabs
                if (result.innings.isNotEmpty()) {
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            result.innings.forEachIndexed { idx, inn ->
                                FilterChip(
                                    selected = innIdx == idx,
                                    onClick = { innIdx = idx },
                                    label = { Text("${inn.teamName} ${inn.score}/${inn.wickets}", fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BroadcastFuchsia.copy(alpha = 0.30f),
                                        selectedLabelColor = BroadcastAmber,
                                        containerColor = DarkBadgeBg,
                                        labelColor = DarkMuted
                                    ),
                                    modifier = Modifier.testTag("result_inn_$idx")
                                )
                            }
                        }
                    }
                }

                activeInning?.let { inn ->
                    // Batting table
                    item {
                        BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().background(DarkBadgeBg).padding(horizontal = 12.dp, vertical = 8.dp)
                                ) {
                                    Text("BATTER", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, modifier = Modifier.weight(1f))
                                    Text("R", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                    Text("B", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                    Text("4/6", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(38.dp))
                                    Text("SR", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, textAlign = TextAlign.End, modifier = Modifier.width(42.dp))
                                }
                                inn.batting.forEachIndexed { i, bp ->
                                    val sr = if (bp.balls > 0) (bp.runs * 100 / bp.balls) else 0
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(bp.playerName, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            Text(bp.dismissalText, fontSize = 9.sp, color = DarkMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        }
                                        Text("${bp.runs}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = if (bp.runs >= 50) BroadcastAmber else Color.White, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                        Text("${bp.balls}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                        Text("${bp.fours}/${bp.sixes}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(38.dp))
                                        Text("$sr", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, textAlign = TextAlign.End, modifier = Modifier.width(42.dp))
                                    }
                                    if (i < inn.batting.lastIndex) HorizontalDivider(color = BroadcastBorderSubtle)
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth().background(DarkBadgeBg).padding(horizontal = 12.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Extras: ${inn.extras}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                    Text("TOTAL: ${inn.score}/${inn.wickets} (${CoreUtils.formatOvers(inn.balls)})", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastAmber)
                                }
                            }
                        }
                    }

                    // Bowling table
                    item {
                        BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().background(DarkBadgeBg).padding(horizontal = 12.dp, vertical = 8.dp)
                                ) {
                                    Text("BOWLER", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, modifier = Modifier.weight(1f))
                                    Text("O", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(34.dp))
                                    Text("R", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                    Text("W", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                    Text("EC", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, textAlign = TextAlign.End, modifier = Modifier.width(42.dp))
                                }
                                inn.bowling.forEachIndexed { i, bw ->
                                    val ec = if (bw.ballsBowled > 0) String.format("%.1f", bw.runsConceded / (bw.ballsBowled / 6.0)) else "0.0"
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(bw.playerName, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                                        Text(CoreUtils.formatOvers(bw.ballsBowled), fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(34.dp))
                                        Text("${bw.runsConceded}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = Color.White, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                        Text("${bw.wickets}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = if (bw.wickets >= 3) BroadcastEmerald else Color.White, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                                        Text(ec, fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, textAlign = TextAlign.End, modifier = Modifier.width(42.dp))
                                    }
                                    if (i < inn.bowling.lastIndex) HorizontalDivider(color = BroadcastBorderSubtle)
                                }
                            }
                        }
                    }

                    if (inn.fallOfWickets.isNotEmpty()) {
                        item {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(DarkBadgeBg)
                                    .padding(10.dp)
                            ) {
                                Text(
                                    text = "FOW: ${inn.fallOfWickets.joinToString("  •  ")}",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 10.sp,
                                    color = DarkMuted
                                )
                            }
                        }
                    }
                }

                item {
                    Button(
                        onClick = onDone,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                        modifier = Modifier.fillMaxWidth().testTag("result_done_button")
                    ) {
                        Text("RETURN TO CAREER HUB", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
                    }
                }
            }
        }
    }
}
