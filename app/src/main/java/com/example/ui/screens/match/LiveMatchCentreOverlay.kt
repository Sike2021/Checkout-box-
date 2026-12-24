package com.example.ui.screens.match

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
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
import com.example.data.FieldPreset
import com.example.engine.BattingIntent
import com.example.engine.BowlingLength
import com.example.engine.BowlingLine
import com.example.engine.CoreUtils
import com.example.engine.LiveMatchState
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import com.example.engine.MatchHelpers
import com.example.model.Format
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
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

@Composable
fun LiveMatchCentreOverlay(
    state: LiveMatchState,
    initialTab: String = "SCORECARD",
    onSelectFieldPreset: (FieldPreset) -> Unit,
    onSelectBattingIntent: (BattingIntent) -> Unit,
    onSelectBowlingTactics: (BowlingLength, BowlingLine) -> Unit,
    onSelectBowler: (String) -> Unit,
    onToggleExploit: (Boolean) -> Unit,
    onClose: () -> Unit
) {
    BackHandler(onBack = onClose)
    var tab by remember(initialTab) { mutableStateOf(initialTab) }

    Box(modifier = Modifier.fillMaxSize()) {
        BroadcastStudioBackdrop {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 12.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .padding(top = 8.dp, bottom = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    IconButton(onClick = onClose, modifier = Modifier.testTag("match_centre_close")) {
                        Icon(
                            Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = stringResource(R.string.cd_back),
                            tint = Color.White
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "MATCH CENTRE",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 23.sp,
                            color = BroadcastAmber
                        )
                        Text(
                            text = "${state.battingTeamName} ${state.score}/${state.wickets} (${CoreUtils.formatOvers(state.ballsBowled)}/${state.oversLimit})",
                            fontFamily = JetBrainsMonoFamily,
                            fontSize = 11.sp,
                            color = BroadcastCyan
                        )
                    }
                }

                // Tabs
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .horizontalScroll(rememberScrollState())
                        .padding(bottom = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf(
                        "INFO" to "Match Info",
                        "SCORECARD" to "Scorecard",
                        "GRAPHS" to "Graphs",
                        "WAGON" to "Wagon Wheel",
                        "OVERS" to "Overs",
                        "ANALYSIS" to "Analysis",
                        "COMMENTARY" to "Commentary",
                        "TACTICS" to "Tactics"
                    ).forEach { (key, label) ->
                        FilterChip(
                            selected = tab == key,
                            onClick = { tab = key },
                            label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BroadcastFuchsia.copy(alpha = 0.30f),
                                selectedLabelColor = BroadcastAmber,
                                containerColor = DarkBadgeBg,
                                labelColor = DarkMuted
                            ),
                            modifier = Modifier.testTag("centre_tab_$key")
                        )
                    }
                }

                when (tab) {
                    "INFO" -> MatchInfoTab(state, Modifier.weight(1f).widthIn(max = 720.dp))
                    "SCORECARD" -> ScorecardTab(state, Modifier.weight(1f).widthIn(max = 720.dp))
                    "GRAPHS" -> GraphsTab(state, Modifier.weight(1f).widthIn(max = 720.dp))
                    "WAGON" -> WagonWheelAnalyticsTab(state, Modifier.weight(1f).widthIn(max = 720.dp))
                    "OVERS" -> OversHistoryTab(state, Modifier.weight(1f).widthIn(max = 720.dp))
                    "ANALYSIS" -> AnalysisTab(state, Modifier.weight(1f).widthIn(max = 720.dp))
                    "COMMENTARY" -> FullCommentaryTab(state, Modifier.weight(1f).widthIn(max = 720.dp))
                    "TACTICS" -> {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .widthIn(max = 720.dp)
                                .weight(1f),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            FilterChip(
                                selected = state.isExploitingWeakness,
                                onClick = { onToggleExploit(!state.isExploitingWeakness) },
                                label = {
                                    Text(
                                        if (state.isExploitingWeakness) "EXPLOITING WEAKNESS: ON" else "EXPLOIT BATTER WEAKNESS: OFF",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = BroadcastRose.copy(alpha = 0.32f),
                                    selectedLabelColor = BroadcastAmber,
                                    containerColor = DarkBadgeBg,
                                    labelColor = DarkMuted
                                ),
                                modifier = Modifier.testTag("centre_exploit_toggle")
                            )
                            LiveMatchTacticalHub(
                                state = state,
                                initialTab = "FIELD",
                                onSelectFieldPreset = onSelectFieldPreset,
                                onSelectBattingIntent = onSelectBattingIntent,
                                onSelectBowlingTactics = onSelectBowlingTactics,
                                onSelectBowler = onSelectBowler,
                                onDismiss = onClose
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ScorecardTab(state: LiveMatchState, modifier: Modifier = Modifier) {
    val batters = state.battingCards.values.sortedBy { it.battingPosition }
    val bowlers = state.bowlingCards.values.filter { it.ballsBowled > 0 || it.wides > 0 || it.playerId == state.bowlerId }

    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            BroadcastGlassCard(cornerRadius = 12.dp, borderColor = BroadcastEmerald.copy(alpha = 0.45f)) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("CURRENT PARTNERSHIP", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastEmerald)
                        Text(
                            text = "${state.striker?.name ?: "-"} & ${state.nonStriker?.name ?: "-"}",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Text(
                        text = "${state.currentPartnershipRuns} (${state.currentPartnershipBalls}b)",
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 20.sp,
                        color = BroadcastAmber
                    )
                }
            }
        }
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(DarkBadgeBg)
                            .padding(horizontal = 12.dp, vertical = 8.dp)
                    ) {
                        Text("BATTER", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, modifier = Modifier.weight(1f))
                        Text("R", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                        Text("B", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                        Text("4/6", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(38.dp))
                        Text("SR", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, textAlign = TextAlign.End, modifier = Modifier.width(42.dp))
                    }
                    batters.forEachIndexed { idx, bp ->
                        val isStriker = bp.playerId == state.strikerId && !bp.isOut
                        val sr = if (bp.balls > 0) (bp.runs * 100 / bp.balls) else 0
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = bp.playerName + if (isStriker) " *" else "",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (bp.isOut) DarkMuted else Color.White,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(bp.dismissalText, fontSize = 9.sp, color = DarkMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                            Text("${bp.runs}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = if (bp.runs >= 50) BroadcastAmber else Color.White, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                            Text("${bp.balls}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                            Text("${bp.fours}/${bp.sixes}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(38.dp))
                            Text("$sr", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, textAlign = TextAlign.End, modifier = Modifier.width(42.dp))
                        }
                        if (idx < batters.lastIndex) HorizontalDivider(color = BroadcastBorderSubtle)
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(DarkBadgeBg)
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Extras: ${state.extras}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                        Text("TOTAL: ${state.score}/${state.wickets} (${CoreUtils.formatOvers(state.ballsBowled)})", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastAmber)
                    }
                }
            }
        }

        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(DarkBadgeBg)
                            .padding(horizontal = 12.dp, vertical = 8.dp)
                    ) {
                        Text("BOWLER", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, modifier = Modifier.weight(1f))
                        Text("O", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(34.dp))
                        Text("M", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(24.dp))
                        Text("R", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                        Text("W", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald, textAlign = TextAlign.End, modifier = Modifier.width(28.dp))
                        Text("EC", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, textAlign = TextAlign.End, modifier = Modifier.width(38.dp))
                    }
                    bowlers.forEachIndexed { idx, bw ->
                        val econ = if (bw.ballsBowled > 0) String.format("%.1f", bw.runsConceded / (bw.ballsBowled / 6.0)) else "0.0"
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = bw.playerName + if (bw.playerId == state.bowlerId) " •" else "",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (bw.playerId == state.bowlerId) BroadcastCyan else Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                            Text(CoreUtils.formatOvers(bw.ballsBowled), fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(34.dp))
                            Text("${bw.maidens}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = DarkMuted, textAlign = TextAlign.End, modifier = Modifier.width(24.dp))
                            Text("${bw.runsConceded}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = Color.White, textAlign = TextAlign.End, modifier = Modifier.width(30.dp))
                            Text("${bw.wickets}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = if (bw.wickets >= 2) BroadcastEmerald else Color.White, textAlign = TextAlign.End, modifier = Modifier.width(28.dp))
                            Text(econ, fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, textAlign = TextAlign.End, modifier = Modifier.width(38.dp))
                        }
                        if (idx < bowlers.lastIndex) HorizontalDivider(color = BroadcastBorderSubtle)
                    }
                }
            }
        }

        if (state.fallOfWickets.isNotEmpty()) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(DarkBadgeBg)
                        .padding(12.dp)
                ) {
                    Text(
                        text = "FALL OF WICKETS: ${state.fallOfWickets.joinToString("  •  ")}",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = DarkMuted
                    )
                }
            }
        }
    }
}

@Composable
private fun OversHistoryTab(state: LiveMatchState, modifier: Modifier = Modifier) {
    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        if (state.currentOverBallLabels.isNotEmpty()) {
            item {
                OverRecordCard(
                    title = "Over ${(state.ballsBowled / 6) + 1} (Live)",
                    bowlerName = state.currentBowler?.name ?: "Bowler",
                    runs = state.currentOverRuns,
                    wickets = state.currentOverWickets,
                    scoreSummary = "${state.score}/${state.wickets}",
                    balls = state.currentOverBallLabels
                )
            }
        }
        items(state.overHistory.reversed(), key = { it.overNumber }) { rec ->
            OverRecordCard(
                title = "Over ${rec.overNumber}",
                bowlerName = rec.bowlerName,
                runs = rec.runs,
                wickets = rec.wickets,
                scoreSummary = "${rec.scoreAtEnd}/${rec.wicketsAtEnd}",
                balls = rec.balls
            )
        }
        if (state.overHistory.isEmpty() && state.currentOverBallLabels.isEmpty()) {
            item {
                Text("No overs bowled yet. Play a ball to begin.", fontSize = 12.sp, color = DarkMuted, modifier = Modifier.padding(16.dp))
            }
        }
    }
}

@Composable
private fun OverRecordCard(
    title: String,
    bowlerName: String,
    runs: Int,
    wickets: Int,
    scoreSummary: String,
    balls: List<String>
) {
    BroadcastGlassCard(cornerRadius = 12.dp, borderColor = BroadcastBorderSubtle) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("$title • $bowlerName", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = Color.White)
                Text("$runs runs${if (wickets > 0) " • ${wickets}W" else ""} ($scoreSummary)", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = if (wickets > 0) BroadcastRose else BroadcastAmber)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                balls.forEach { b ->
                    val col = when (b) {
                        "W" -> BroadcastRose
                        "6" -> BroadcastAmber
                        "4" -> BroadcastCyan
                        "wd" -> BroadcastFuchsia
                        else -> Color(0xFF334155)
                    }
                    Box(
                        modifier = Modifier
                            .size(26.dp)
                            .clip(CircleShape)
                            .background(col),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = b,
                            fontFamily = JetBrainsMonoFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp,
                            color = if (b == "6" || b == "4") Color(0xFF0F172A) else Color.White
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AnalysisTab(state: LiveMatchState, modifier: Modifier = Modifier) {
    val ballsLeft = (state.totalBalls - state.ballsBowled).coerceAtLeast(0)
    val oversLeft = ballsLeft / 6.0
    val projCurrent = (state.score + state.crr * oversLeft).toInt()
    val proj8 = (state.score + 8.0 * oversLeft).toInt()
    val proj10 = (state.score + 10.0 * oversLeft).toInt()
    val safeScore = when (state.format) {
        Format.T10 -> 125
        Format.T20, Format.WLT20 -> 175
        Format.ODI -> 285
        Format.SHIELD -> 340
    }
    val strikerCard = state.striker?.let { state.battingCards[it.id] }
    val strikerSr = if ((strikerCard?.balls ?: 0) > 0) (strikerCard!!.runs.toDouble() / strikerCard.balls) else 1.25
    val strikerProj = ((strikerCard?.runs ?: 0) + (oversLeft * 2.5 * strikerSr)).toInt()

    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastEmerald.copy(alpha = 0.45f)) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("WIN PROBABILITY", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                    LinearProgressIndicator(
                        progress = { state.winProbBatting / 100f },
                        color = BroadcastEmerald,
                        trackColor = BroadcastFuchsia.copy(alpha = 0.5f),
                        modifier = Modifier.fillMaxWidth().height(10.dp).clip(RoundedCornerShape(5.dp))
                    )
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${state.battingTeamName} ${state.winProbBatting}%", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = BroadcastEmerald)
                        Text("${state.bowlingTeamName} ${100 - state.winProbBatting}%", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = BroadcastFuchsia)
                    }
                }
            }
        }

        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("PROJECTED TOTALS", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatMiniBox("At CRR (${state.crr})", "$projCurrent", BroadcastCyan, Modifier.weight(1f))
                        StatMiniBox("At 8.0 RPO", "$proj8", Color.White, Modifier.weight(1f))
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatMiniBox("At 10.0 RPO", "$proj10", Color.White, Modifier.weight(1f))
                        StatMiniBox("Par / Safe Score", "$safeScore", BroadcastAmber, Modifier.weight(1f))
                    }
                }
            }
        }

        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("BATTER PROJECTION", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                        Text(state.striker?.name ?: "-", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                    }
                    Text("$strikerProj runs", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, color = BroadcastEmerald)
                }
            }
        }
    }
}

@Composable
private fun StatMiniBox(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(DarkBadgeBg)
            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
            .padding(10.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
        Text(value, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = color)
    }
}

@Composable
private fun FullCommentaryTab(state: LiveMatchState, modifier: Modifier = Modifier) {
    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        items(state.commentary, key = { it.id }) { item ->
            CommentaryRowCard(item)
        }
    }
}

private data class WagonZoneSummary(
    val name: String,
    val runs: Int,
    val shots: Int,
    val fours: Int,
    val sixes: Int,
    val color: Color
)

/**
 * Port of utils/match/wagonWheelHelper.ts 8-sector Wagon Wheel breakdown & radial visual.
 */
@Composable
private fun WagonWheelAnalyticsTab(state: LiveMatchState, modifier: Modifier = Modifier) {
    val shots = state.wagonShots
    val totalRuns = shots.sumOf { it.runs }
    val boundaryRuns = shots.filter { it.runs == 4 || it.runs == 6 }.sumOf { it.runs }
    val boundaryPct = if (totalRuns > 0) (boundaryRuns * 100 / totalRuns) else 0

    val zones = listOf(
        "Third Man" to Color(0xFFF59E0B),
        "Point" to Color(0xFF0284C7),
        "Cover" to Color(0xFF0D9488),
        "Extra Cover" to Color(0xFF14B8A6),
        "Long-Off" to Color(0xFF2DD4BF),
        "Long-On" to Color(0xFF10B981),
        "Mid-Wicket" to Color(0xFFF43F5E),
        "Square Leg" to Color(0xFF8B5CF6),
        "Fine Leg" to Color(0xFFEC4899)
    ).map { (label, col) ->
        val zs = shots.filter { it.zoneLabel.equals(label, ignoreCase = true) }
        WagonZoneSummary(
            name = label,
            runs = zs.sumOf { it.runs },
            shots = zs.size,
            fours = zs.count { it.runs == 4 },
            sixes = zs.count { it.runs == 6 },
            color = col
        )
    }.sortedByDescending { it.runs }

    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastCyan.copy(alpha = 0.45f)) {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text("WAGON WHEEL MAP (${shots.size} SHOTS)", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                    Canvas(modifier = Modifier.size(210.dp)) {
                        val cx = size.width / 2f
                        val cy = size.height / 2f
                        val r = minOf(size.width, size.height) * 0.46f
                        drawCircle(Color(0xFF0B3B20), radius = r, center = Offset(cx, cy))
                        drawCircle(Color.White.copy(alpha = 0.72f), radius = r, center = Offset(cx, cy), style = Stroke(2.5f))
                        drawCircle(Color.White.copy(alpha = 0.35f), radius = r * 0.54f, center = Offset(cx, cy), style = Stroke(1.5f))
                        drawRect(Color(0xFFD6B98C), Offset(cx - 5f, cy - 16f), Size(10f, 32f))
                        shots.forEach { s ->
                            val (ex, ey) = MatchHelpers.shotEndOffset(cx, cy, r, s)
                            val col = when {
                                s.isWicket -> BroadcastRose
                                s.runs == 6 -> BroadcastAmber
                                s.runs == 4 -> BroadcastCyan
                                s.runs >= 1 -> BroadcastEmerald
                                else -> Color.White.copy(alpha = 0.3f)
                            }
                            drawLine(col, Offset(cx, cy), Offset(ex, ey), strokeWidth = if (s.runs >= 4) 3.5f else 1.8f, cap = StrokeCap.Round)
                        }
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatMiniBox("TOTAL RUNS", "$totalRuns", BroadcastAmber, Modifier.weight(1f))
                        StatMiniBox("BOUNDARY %", "$boundaryPct%", BroadcastCyan, Modifier.weight(1f))
                        StatMiniBox("4s / 6s", "${shots.count { it.runs == 4 }}/${shots.count { it.runs == 6 }}", BroadcastEmerald, Modifier.weight(1f))
                    }
                    val topShots = shots
                        .filter { it.shotName.isNotBlank() }
                        .groupingBy { it.shotName }
                        .eachCount()
                        .entries
                        .sortedByDescending { it.value }
                        .take(5)
                    if (topShots.isNotEmpty()) {
                        Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("TOP SHOT TYPES", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastAmber)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                topShots.forEach { (name, count) ->
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(6.dp))
                                            .background(DarkBadgeBg)
                                            .border(1.dp, BroadcastAmber.copy(alpha = 0.45f), RoundedCornerShape(6.dp))
                                            .padding(horizontal = 8.dp, vertical = 4.dp)
                                    ) {
                                        Text(
                                            text = "$name ×$count",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 9.sp,
                                            color = Color.White
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        items(zones, key = { it.name }) { z ->
            val share = if (totalRuns > 0) (z.runs.toFloat() / totalRuns) else 0f
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(DarkBadgeBg)
                    .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                    .padding(horizontal = 12.dp, vertical = 9.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Box(modifier = Modifier.size(10.dp).clip(CircleShape).background(z.color))
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text("${z.name} (${z.shots} shots · ${z.fours}×4 · ${z.sixes}×6)", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    LinearProgressIndicator(
                        progress = { share.coerceIn(0f, 1f) },
                        color = z.color,
                        trackColor = Color(0xFF1E293B),
                        modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(3.dp))
                    )
                }
                Text("${z.runs}R", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = z.color)
            }
        }
    }
}

@Composable
private fun MatchInfoTab(state: LiveMatchState, modifier: Modifier = Modifier) {
    val tossWinner = if (state.tossWinnerId == state.teamA.id) state.teamA.name else state.teamB.name
    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastAmber.copy(alpha = 0.45f)) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("MATCH DETAILS", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                    InfoPairRow("Fixture", "${state.teamA.name} vs ${state.teamB.name} (#${state.fixture.matchNumber})")
                    InfoPairRow("Format", "${state.format.displayName} (${state.oversLimit} Overs)")
                    InfoPairRow("Venue", state.groundName)
                    InfoPairRow("Surface", state.pitchType)
                    InfoPairRow("Toss", "$tossWinner won toss & elected to ${state.tossDecision}")
                    InfoPairRow("Phase", state.phaseLabel)
                    if (state.target != null) {
                        InfoPairRow("Target", "${state.target} runs • RRR ${state.rrr}")
                    }
                    if (state.isDlsActive) {
                        Text(
                            text = "DLS ACTIVE: ${state.dlsNote.ifBlank { "Overs revised to ${state.oversLimit}" }} (Par ${state.dlsParScore ?: "-"})",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = BroadcastCyan
                        )
                    }
                }
            }
        }
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastCyan.copy(alpha = 0.45f)) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("LIVE PITCH TELEMETRY", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                    TelemetryMeter("Pace & Bounce", state.paceBounceRating, BroadcastAmber)
                    TelemetryMeter("Seam & Swing", state.seamSwingRating, BroadcastCyan)
                    TelemetryMeter("Spin & Turn", state.spinTurnRating, BroadcastFuchsia)
                    TelemetryMeter("Batting Ease", state.battingEaseRating, BroadcastEmerald)
                    TelemetryMeter("Pitch Wear", state.pitchWearPct, BroadcastRose)
                    TelemetryMeter("Dew Factor", state.dewFactorPct, Color(0xFF38BDF8))
                }
            }
        }
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("TACTICAL SNAPSHOT", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                    InfoPairRow("Field Setting", "${state.activeFieldPreset.name} (${state.activeFieldPreset.category})")
                    InfoPairRow("Batting Intent", state.battingIntent.name)
                    InfoPairRow("Bowling Plan", "${state.bowlingLength.name} / ${state.bowlingLine.name}")
                    InfoPairRow("DRS Reviews Left", "${state.userDrsRemaining}")
                }
            }
        }
    }
}

@Composable
private fun InfoPairRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, fontSize = 11.sp, color = DarkMuted)
        Text(
            text = value,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White,
            textAlign = TextAlign.End,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(start = 12.dp)
        )
    }
}

@Composable
private fun TelemetryMeter(label: String, pct: Int, color: Color) {
    Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, fontSize = 11.sp, color = Color.White, fontWeight = FontWeight.SemiBold)
            Text("$pct%", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = color, fontWeight = FontWeight.Bold)
        }
        LinearProgressIndicator(
            progress = { (pct / 100f).coerceIn(0f, 1f) },
            color = color,
            trackColor = Color(0xFF1E293B),
            modifier = Modifier.fillMaxWidth().height(7.dp).clip(RoundedCornerShape(4.dp))
        )
    }
}

@Composable
private fun GraphsTab(state: LiveMatchState, modifier: Modifier = Modifier) {
    val allOvers = remember(state.overHistory, state.currentOverRuns, state.currentOverWickets, state.ballsBowled) {
        val list = state.overHistory.map { Triple(it.overNumber, it.runs, it.wickets) }.toMutableList()
        if (state.currentOverBallLabels.isNotEmpty()) {
            list.add(Triple((state.ballsBowled / 6) + 1, state.currentOverRuns, state.currentOverWickets))
        }
        list
    }
    val maxRuns = remember(allOvers) { (allOvers.maxOfOrNull { it.second } ?: 12).coerceAtLeast(10) }

    LazyColumn(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastAmber.copy(alpha = 0.45f)) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("MANHATTAN (RUNS PER OVER)", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                    if (allOvers.isEmpty()) {
                        Text("Play a ball to populate the Manhattan chart.", fontSize = 12.sp, color = DarkMuted)
                    } else {
                        Canvas(modifier = Modifier.fillMaxWidth().height(160.dp)) {
                            val padB = 18f
                            val plotH = size.height - padB
                            val slotW = size.width / allOvers.size.coerceAtLeast(1)
                            val barW = (slotW * 0.68f).coerceAtLeast(6f)
                            allOvers.forEachIndexed { i, (_, runs, wkts) ->
                                val bh = (runs.toFloat() / maxRuns) * (plotH - 12f)
                                val x = i * slotW + (slotW - barW) / 2f
                                val col = if (wkts > 0) BroadcastRose else if (runs >= 12) BroadcastAmber else BroadcastCyan
                                drawRect(
                                    color = col,
                                    topLeft = Offset(x, plotH - bh),
                                    size = Size(barW, bh.coerceAtLeast(2f))
                                )
                                if (wkts > 0) {
                                    drawCircle(Color.White, radius = 4.5f, center = Offset(x + barW / 2f, (plotH - bh - 7f).coerceAtLeast(5f)))
                                }
                            }
                            drawLine(Color(0x55FFFFFF), Offset(0f, plotH), Offset(size.width, plotH), strokeWidth = 1.5f)
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Over 1", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
                            Text("Max: $maxRuns R • White dot = Wicket", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastAmber)
                            Text("Over ${allOvers.last().first}", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
                        }
                    }
                }
            }
        }
        item {
            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastEmerald.copy(alpha = 0.45f)) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("WORM (CUMULATIVE PROGRESSION)", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                    if (allOvers.isEmpty()) {
                        Text("Play a ball to populate the Worm chart.", fontSize = 12.sp, color = DarkMuted)
                    } else {
                        val cumPoints = remember(allOvers) {
                            var total = 0
                            listOf(0 to 0) + allOvers.map { (ov, r, _) -> total += r; ov to total }
                        }
                        val firstInnScore = state.firstInnings?.score ?: 0
                        val yMax = maxOf(cumPoints.maxOfOrNull { it.second } ?: 20, firstInnScore, 30)
                        Canvas(modifier = Modifier.fillMaxWidth().height(160.dp)) {
                            val padB = 12f
                            val plotH = size.height - padB
                            val xStep = size.width / (cumPoints.size - 1).coerceAtLeast(1)
                            if (firstInnScore > 0) {
                                val targetY = plotH - (firstInnScore.toFloat() / yMax) * (plotH - 12f)
                                drawLine(BroadcastAmber.copy(alpha = 0.55f), Offset(0f, targetY), Offset(size.width, targetY), strokeWidth = 2f)
                            }
                            for (i in 0 until cumPoints.lastIndex) {
                                val x1 = i * xStep
                                val y1 = plotH - (cumPoints[i].second.toFloat() / yMax) * (plotH - 12f)
                                val x2 = (i + 1) * xStep
                                val y2 = plotH - (cumPoints[i + 1].second.toFloat() / yMax) * (plotH - 12f)
                                drawLine(BroadcastEmerald, Offset(x1, y1), Offset(x2, y2), strokeWidth = 4f, cap = StrokeCap.Round)
                            }
                            drawLine(Color(0x55FFFFFF), Offset(0f, plotH), Offset(size.width, plotH), strokeWidth = 1.5f)
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Current: ${state.score}/${state.wickets}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald)
                            if (state.target != null) {
                                Text("Target: ${state.target}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                            } else {
                                Text("CRR: ${state.crr}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                            }
                        }
                    }
                }
            }
        }
    }
}

