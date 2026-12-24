package com.example.ui.screens.match

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.InitialData
import com.example.engine.DrsReviewData
import com.example.engine.LiveMatchState
import com.example.engine.RivalryEngine
import com.example.model.PlayerOfTheMatchInfo
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastTeamShield
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastGold
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun BroadcastWalkoutOverlay(
    state: LiveMatchState,
    onEnterArena: () -> Unit,
    onFastSimMatch: () -> Unit
) {
    val rivalry = RivalryEngine.getMatchRivalryInfo(state.teamA.name, state.teamB.name)
    val tdA = InitialData.getTeamById(state.teamA.id)
    val tdB = InitialData.getTeamById(state.teamB.id)
    val tossWinnerName = if (state.tossWinnerId == state.teamA.id) state.teamA.name else state.teamB.name

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xD9070212))
            .padding(18.dp),
        contentAlignment = Alignment.Center
    ) {
        BroadcastGlassCard(
            cornerRadius = 20.dp,
            borderColor = if (rivalry.isRivalry) BroadcastAmber.copy(alpha = 0.7f) else BroadcastFuchsia.copy(alpha = 0.6f)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Brush.verticalGradient(listOf(BroadcastFuchsia.copy(alpha = 0.16f), Color.Transparent)))
                    .padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(
                        imageVector = if (rivalry.isRivalry) Icons.Filled.LocalFireDepartment else Icons.Filled.Videocam,
                        contentDescription = null,
                        tint = BroadcastAmber,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = if (rivalry.isRivalry) rivalry.title.uppercase() else "LIVE BROADCAST WALKOUT",
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                        letterSpacing = 1.sp,
                        color = BroadcastAmber
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceEvenly
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (tdA != null) BroadcastTeamShield(tdA, size = 56.dp)
                        Text(state.teamA.name, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = Color.White)
                    }
                    Text("VS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 28.sp, color = BroadcastFuchsia)
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (tdB != null) BroadcastTeamShield(tdB, size = 56.dp)
                        Text(state.teamB.name, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = Color.White)
                    }
                }

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(DarkBadgeBg)
                        .padding(12.dp)
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.fillMaxWidth()) {
                        Text("${state.groundName} • ${state.format.shortLabel} (${state.oversLimit} ov)", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastCyan)
                        Text("Pitch: ${state.pitchType}", fontSize = 12.sp, color = DarkMuted)
                        Text(
                            text = "TOSS: $tossWinnerName won & chose to ${state.tossDecision}",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = BroadcastEmerald,
                            textAlign = TextAlign.Center
                        )
                    }
                }

                Button(
                    onClick = onEnterArena,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                    modifier = Modifier.fillMaxWidth().testTag("walkout_enter_arena")
                ) {
                    Icon(Icons.Filled.PlayArrow, contentDescription = null)
                    Spacer(Modifier.size(6.dp))
                    Text("ENTER LIVE ARENA", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                }
                OutlinedButton(
                    onClick = onFastSimMatch,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().testTag("walkout_fast_sim")
                ) {
                    Text("SIMULATE FULL MATCH", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = BroadcastCyan)
                }
            }
        }
    }
}

@Composable
fun DRSOverlay(
    review: DrsReviewData,
    onContinue: () -> Unit
) {
    var activeTab by remember(review) { mutableIntStateOf(0) } // 0 = ULTRAEDGE, 1 = TRACKING, 2 = VERDICT
    var isMinimized by remember(review) { androidx.compose.runtime.mutableStateOf(false) }
    var dockRight by remember(review) { androidx.compose.runtime.mutableStateOf(false) }
    var userInteracted by remember(review) { androidx.compose.runtime.mutableStateOf(false) }
    var replayKey by remember(review) { mutableIntStateOf(0) }
    val animProgress = remember { Animatable(0f) }

    // Exact broadcast TV auto-progression from DRSOverlay.tsx (2.2s -> 2.8s -> 3.5s)
    LaunchedEffect(review, userInteracted, replayKey) {
        animProgress.snapTo(0f)
        animProgress.animateTo(
            targetValue = 1f,
            animationSpec = tween(durationMillis = 1900, easing = FastOutSlowInEasing)
        )
    }
    LaunchedEffect(review, userInteracted) {
        if (userInteracted) return@LaunchedEffect
        kotlinx.coroutines.delay(2200)
        activeTab = 1
        kotlinx.coroutines.delay(2800)
        activeTab = 2
    }

    val p = animProgress.value
    val verdictColor = if (review.finalDecisionOut) BroadcastRose else BroadcastEmerald
    val badgeColor: (String) -> Color = { status ->
        when {
            status.contains("UMPIRE", ignoreCase = true) -> BroadcastAmber
            status.contains("IN LINE", ignoreCase = true) || status.contains("HITTING", ignoreCase = true) || status == "OUT" -> BroadcastEmerald
            else -> BroadcastRose
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 10.dp, vertical = 56.dp),
        contentAlignment = if (dockRight) Alignment.TopEnd else Alignment.TopStart
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth(if (isMinimized) 0.54f else 0.94f)
                .clip(RoundedCornerShape(14.dp))
                .background(Color(0xEB0F172A))
                .border(1.2.dp, Color(0x9938BDF8), RoundedCornerShape(14.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            // HEADER BAR (Exact DRSOverlay.tsx controls: Dock Left/Right, Min/Expand, Close)
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Box(modifier = Modifier.size(8.dp).clip(RoundedCornerShape(4.dp)).background(BroadcastCyan))
                    Text(
                        text = "HAWK-EYE DRS",
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.Black,
                        fontSize = 15.sp,
                        letterSpacing = 0.8.sp,
                        color = BroadcastCyan
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    DrsHeaderChip(if (dockRight) "⬅ L" else "R ➔", "drs_dock_btn") { dockRight = !dockRight }
                    DrsHeaderChip(if (isMinimized) "OPEN" else "MIN", "drs_min_btn") { isMinimized = !isMinimized }
                    DrsHeaderChip("✕", "drs_continue_button", isDanger = true, onClick = onContinue)
                }
            }

            if (isMinimized) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xFF020617))
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("VERDICT", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                    Text(
                        text = if (review.finalDecisionOut) "OUT" else "NOT OUT",
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.Black,
                        fontSize = 14.sp,
                        color = verdictColor
                    )
                }
            } else {
                // 3-Tab Switcher (ULTRAEDGE / TRACKING / VERDICT)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xFF020617))
                        .padding(3.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    listOf("ULTRAEDGE", "TRACKING", "VERDICT").forEachIndexed { idx, label ->
                        val selected = activeTab == idx
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(6.dp))
                                .background(if (selected) Color(0xFF0891B2) else Color.Transparent)
                                .clickable {
                                    userInteracted = true
                                    activeTab = idx
                                }
                                .padding(vertical = 6.dp)
                                .testTag("drs_tab_${label.lowercase()}"),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = label,
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 9.5.sp,
                                color = if (selected) Color.White else DarkMuted
                            )
                        }
                    }
                }

                // On-Field Call Strip
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(7.dp))
                        .background(Color(0xFF071122))
                        .padding(horizontal = 10.dp, vertical = 5.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("ON-FIELD: ${if (review.originalDecisionOut) "OUT" else "NOT OUT"}", fontFamily = JetBrainsMonoFamily, fontSize = 9.5.sp, color = Color(0xFFCBD5E1))
                    Text("${review.ballSpeedKph} KPH • ${review.lengthLabel}", fontFamily = JetBrainsMonoFamily, fontSize = 9.5.sp, color = BroadcastAmber)
                }

                when (activeTab) {
                    0 -> {
                        // TAB 1: ULTRAEDGE SPIKE WAVEFORM
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color(0xFF050B14))
                                .border(1.dp, Color(0x3338BDF8), RoundedCornerShape(10.dp))
                                .padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text("SNICKOMETER SPIKE ANALYSIS", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
                            Canvas(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(54.dp)
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(Color(0xFF020617))
                            ) {
                                val midY = size.height / 2f
                                val samples = if (review.ultraEdgeSamples.isNotEmpty()) review.ultraEdgeSamples else List(36) { i ->
                                    if (review.ultraEdgeSpike && i in 16..20) if (i == 18) 0.96f else 0.58f else 0.08f
                                }
                                val waveColor = if (review.ultraEdgeSpike) BroadcastAmber else BroadcastCyan
                                val visible = (samples.size * p).toInt().coerceAtLeast(2)
                                for (i in 0 until visible) {
                                    val x = (i / (samples.size - 1f)) * size.width
                                    val amp = (samples[i] * size.height * 0.45f).coerceAtLeast(1.8f)
                                    drawLine(waveColor, Offset(x, midY - amp), Offset(x, midY + amp), 2.4f, StrokeCap.Round)
                                }
                            }
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(7.dp))
                                    .background(if (review.ultraEdgeSpike) BroadcastAmber.copy(alpha = 0.2f) else BroadcastEmerald.copy(alpha = 0.2f))
                                    .border(1.dp, if (review.ultraEdgeSpike) BroadcastAmber else BroadcastEmerald, RoundedCornerShape(7.dp))
                                    .padding(vertical = 6.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = if (review.ultraEdgeSpike) "SPIKE DETECTED (BAT EDGE)" else "FLATLINE (NO BAT EDGE)",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = if (review.ultraEdgeSpike) BroadcastAmber else BroadcastEmerald
                                )
                            }
                        }
                    }

                    1 -> {
                        // TAB 2: 3D HAWK-EYE BALL TRACKING (Pitch Map + Front Stumps + Side Elevation)
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Canvas(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(104.dp)
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(Color(0xFF071A14))
                            ) {
                                val w = size.width
                                val h = size.height
                                val pitchW = w * 0.54f
                                val pitchLeft = 10f
                                val pitchTop = 8f
                                val pitchH = h - 16f
                                drawRect(Color(0xFFB89763).copy(alpha = 0.34f), Offset(pitchLeft, pitchTop), androidx.compose.ui.geometry.Size(pitchW, pitchH))
                                val corrL = pitchLeft + pitchW * 0.28f
                                val corrR = pitchLeft + pitchW * 0.72f
                                drawLine(BroadcastCyan.copy(alpha = 0.5f), Offset(corrL, pitchTop), Offset(corrL, pitchTop + pitchH), 1.4f)
                                drawLine(BroadcastCyan.copy(alpha = 0.5f), Offset(corrR, pitchTop), Offset(corrR, pitchTop + pitchH), 1.4f)
                                val startPt = Offset(pitchLeft + pitchW * 0.46f, pitchTop + pitchH)
                                val bouncePt = Offset(pitchLeft + pitchW * review.pitchPointX.coerceIn(0.18f, 0.82f), pitchTop + pitchH * review.pitchPointY.coerceIn(0.24f, 0.84f))
                                val endPt = Offset(pitchLeft + pitchW * (0.5f + review.stumpOffsetX * 0.30f).coerceIn(0.12f, 0.88f), pitchTop + 8f)
                                val l1 = (p / 0.45f).coerceIn(0f, 1f)
                                drawLine(BroadcastCyan, startPt, Offset(startPt.x + (bouncePt.x - startPt.x) * l1, startPt.y + (bouncePt.y - startPt.y) * l1), 3f, StrokeCap.Round)
                                if (p > 0.45f) {
                                    val l2 = ((p - 0.45f) / 0.45f).coerceIn(0f, 1f)
                                    val c2 = Offset(bouncePt.x + (endPt.x - bouncePt.x) * l2, bouncePt.y + (endPt.y - bouncePt.y) * l2)
                                    drawLine(verdictColor, bouncePt, c2, 3.6f, StrokeCap.Round)
                                    drawCircle(BroadcastAmber, radius = 4.5f, center = bouncePt)
                                    drawCircle(Color.White, radius = 4f, center = c2)
                                }
                                // Front-on 3 stumps
                                val boxX = w * 0.62f
                                val boxW = w * 0.34f
                                val midX = boxX + boxW / 2f
                                val sp = boxW * 0.22f
                                val stTop = pitchTop + 18f
                                val stBot = pitchTop + pitchH - 6f
                                listOf(-sp, 0f, sp).forEach { dx ->
                                    drawLine(Color(0xFFFEF3C7), Offset(midX + dx, stTop), Offset(midX + dx, stBot), 4f, StrokeCap.Round)
                                }
                                drawLine(Color(0xFFFB923C), Offset(midX - sp, stTop), Offset(midX + sp, stTop), 3f, StrokeCap.Round)
                                if (p > 0.72f) {
                                    val bx = midX + review.stumpOffsetX * sp * 1.4f
                                    val by = pitchTop + pitchH * review.impactHeightNorm.coerceIn(0.14f, 0.86f)
                                    drawCircle(verdictColor.copy(alpha = 0.35f), radius = 14f, center = Offset(bx, by))
                                    drawCircle(verdictColor, radius = 8f, center = Offset(bx, by))
                                }
                            }
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                DrsPill("PITCHING", review.pitching, badgeColor(review.pitching), Modifier.weight(1f))
                                DrsPill("IMPACT", review.impact, badgeColor(review.impact), Modifier.weight(1f))
                                DrsPill("WICKETS", review.wickets, badgeColor(review.wickets), Modifier.weight(1f))
                            }
                        }
                    }

                    else -> {
                        // TAB 3: THIRD UMPIRE FINAL VERDICT
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color(0xFF020617))
                                .border(1.dp, verdictColor.copy(alpha = 0.6f), RoundedCornerShape(10.dp))
                                .padding(14.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text("THIRD UMPIRE DECISION", fontFamily = JetBrainsMonoFamily, fontSize = 9.5.sp, color = DarkMuted)
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(verdictColor)
                                    .padding(vertical = 10.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = review.verdictText,
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.Black,
                                    fontSize = 20.sp,
                                    color = if (review.finalDecisionOut) Color.White else Color(0xFF0F172A)
                                )
                            }
                            Text(
                                text = "${review.dismissedBatterName} • ${review.pitching} / ${review.impact} / ${review.wickets}",
                                fontFamily = JetBrainsMonoFamily,
                                fontSize = 9.sp,
                                color = Color(0xFFCBD5E1),
                                textAlign = TextAlign.Center
                            )
                        }
                    }
                }

                // Bottom Action Bar
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = { userInteracted = true; activeTab = 1; replayKey++ },
                        shape = RoundedCornerShape(9.dp),
                        modifier = Modifier.weight(0.9f).testTag("drs_replay_button")
                    ) {
                        Icon(Icons.Filled.Replay, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("REPLAY", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = BroadcastAmber)
                    }
                    Button(
                        onClick = onContinue,
                        shape = RoundedCornerShape(9.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastCyan, contentColor = Color(0xFF0F172A)),
                        modifier = Modifier.weight(1.3f).testTag("drs_resume_button")
                    ) {
                        Text("RESUME MATCH", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun DrsHeaderChip(label: String, tag: String, isDanger: Boolean = false, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(5.dp))
            .background(if (isDanger) Color(0x99881337) else Color(0xFF1E293B))
            .border(1.dp, if (isDanger) Color(0xFFFB7185) else Color(0xFF475569), RoundedCornerShape(5.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 7.dp, vertical = 3.dp)
            .testTag(tag),
        contentAlignment = Alignment.Center
    ) {
        Text(label, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 9.sp, color = if (isDanger) Color(0xFFFDA4AF) else Color(0xFFE2E8F0))
    }
}

@Composable
private fun DrsPill(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(accent.copy(alpha = 0.16f))
            .padding(vertical = 8.dp, horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
        Text(value, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = accent, textAlign = TextAlign.Center)
    }
}

@Composable
fun MOMCeremonyModal(
    motm: PlayerOfTheMatchInfo,
    resultText: String,
    onContinue: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xD9070212))
            .padding(18.dp),
        contentAlignment = Alignment.Center
    ) {
        BroadcastGlassCard(cornerRadius = 20.dp, borderColor = BroadcastGold.copy(alpha = 0.75f)) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Brush.verticalGradient(listOf(BroadcastAmber.copy(alpha = 0.22f), Color.Transparent)))
                    .padding(22.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(Icons.Filled.EmojiEvents, contentDescription = "Player of the Match Trophy", tint = BroadcastGold, modifier = Modifier.size(54.dp))
                Text("PLAYER OF THE MATCH", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastAmber, letterSpacing = 1.sp)
                Text(motm.playerName, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 28.sp, color = Color.White, textAlign = TextAlign.Center)
                Text("${motm.teamName} • ${motm.summary}", fontFamily = JetBrainsMonoFamily, fontSize = 12.sp, color = BroadcastCyan)
                Text("Impact Score: ${motm.score.toInt()}", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = BroadcastEmerald)
                Text(resultText, fontSize = 12.sp, color = DarkMuted, textAlign = TextAlign.Center)
                Button(
                    onClick = onContinue,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                    modifier = Modifier.fillMaxWidth().testTag("mom_continue_button")
                ) {
                    Text("VIEW FULL SCORECARD", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
                }
            }
        }
    }
}

@Composable
fun MatchCelebrationBanner(
    text: String,
    modifier: Modifier = Modifier
) {
    val bg = when {
        text.contains("WICKET", true) -> BroadcastRose
        text.contains("SIX", true) -> BroadcastAmber
        text.contains("FOUR", true) -> BroadcastCyan
        else -> BroadcastEmerald
    }
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(bg)
            .padding(horizontal = 20.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            fontFamily = BarlowCondensedFamily,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 22.sp,
            letterSpacing = 1.sp,
            color = if (bg == BroadcastRose) Color.White else Color(0xFF0F172A)
        )
    }
}
