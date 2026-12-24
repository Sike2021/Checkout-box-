package com.example.ui.screens.match

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material.icons.filled.FastForward
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.outlined.Stadium
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.engine.RivalryEngine
import com.example.engine.SimulationEngine
import com.example.model.MatchFixture
import com.example.model.MatchResult
import com.example.ui.components.BroadcastTeamShield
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
import com.example.ui.theme.parseHexColor

@Composable
fun MatchDayModal(
    save: CareerSaveData,
    fixture: MatchFixture,
    autoSimResults: List<MatchResult>,
    onPlayLive: () -> Unit,
    onSimMatch: () -> Unit,
    onOpenLineups: () -> Unit,
    onDismiss: () -> Unit
) {
    val teamAData = remember(fixture.teamAId) { InitialData.getTeamById(fixture.teamAId) }
    val teamBData = remember(fixture.teamBId) { InitialData.getTeamById(fixture.teamBId) }
    val teamA = remember(save.teams, fixture.teamAId) { save.teams.firstOrNull { it.id == fixture.teamAId } }
    val teamB = remember(save.teams, fixture.teamBId) { save.teams.firstOrNull { it.id == fixture.teamBId } }
    val ground = remember(teamAData) { InitialData.getGroundByCode(teamAData?.homeGround.orEmpty()) ?: InitialData.GROUNDS.first() }
    val rivalry = remember(fixture.teamA, fixture.teamB) { RivalryEngine.getMatchRivalryInfo(fixture.teamA, fixture.teamB) }
    val tempoTag = remember(save.currentFormat) { RivalryEngine.getTempoTag(save.currentFormat) }
    val standings = remember(save.standings, save.currentFormat) { save.standings[save.currentFormat.name].orEmpty() }
    val posA = standings.indexOfFirst { it.teamId == fixture.teamAId }.let { if (it >= 0) "#${it + 1}" else "-" }
    val posB = standings.indexOfFirst { it.teamId == fixture.teamBId }.let { if (it >= 0) "#${it + 1}" else "-" }
    val ptsA = standings.firstOrNull { it.teamId == fixture.teamAId }?.points ?: 0
    val ptsB = standings.firstOrNull { it.teamId == fixture.teamBId }?.points ?: 0

    val h2hKey = remember(fixture.teamAId, fixture.teamBId) {
        if (fixture.teamAId <= fixture.teamBId) "${fixture.teamAId}__${fixture.teamBId}" else "${fixture.teamBId}__${fixture.teamAId}"
    }
    val h2hFmt = save.records.teamVsTeam[h2hKey]?.formats?.get(save.currentFormat.name)

    val keyDuel = remember(teamA, teamB, save.currentFormat, save.records) {
        if (teamA != null && teamB != null) {
            val pair = RivalryEngine.pickKeyDuelPlayers(teamA, teamB)
            pair?.let { RivalryEngine.computeDuelMatchupStats(it.first, it.second, teamB.id, teamA.id, save.currentFormat, save.records) }
        } else null
    }

    val userTeam = remember(save.teams, save.userTeamId) { save.teams.firstOrNull { it.id == save.userTeamId } }
    val userXI = remember(save, userTeam) {
        if (userTeam != null) SimulationEngine.resolveTeamXI(save, userTeam, save.currentFormat) else emptyList()
    }
    val injuredInXI = remember(userXI) { userXI.filter { it.injury != null } }
    val foreignCount = remember(userXI) { userXI.count { it.isForeign } }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 20.dp)
                .clip(RoundedCornerShape(20.dp))
                .background(BroadcastSurface)
                .border(
                    width = 1.5.dp,
                    color = if (rivalry.isRivalry) BroadcastAmber.copy(alpha = 0.7f) else BroadcastFuchsia.copy(alpha = 0.6f),
                    shape = RoundedCornerShape(20.dp)
                )
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header Gradient Strip
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.horizontalGradient(
                                listOf(
                                    teamAData?.let { parseHexColor(it.primaryColorHex).copy(alpha = 0.75f) } ?: BroadcastFuchsia.copy(alpha = 0.5f),
                                    Color(0xFF0F172A),
                                    teamBData?.let { parseHexColor(it.primaryColorHex).copy(alpha = 0.75f) } ?: BroadcastCyan.copy(alpha = 0.5f)
                                )
                            )
                        )
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            TagBadge(text = "${save.currentFormat.shortLabel} · MATCH ${fixture.matchNumber}", color = BroadcastAmber)
                            TagBadge(text = tempoTag.uppercase(), color = BroadcastCyan)
                        }
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = if (rivalry.isRivalry) rivalry.title.uppercase() else "MATCH DAY PREVIEW",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 22.sp,
                            color = Color.White,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    IconButton(onClick = onDismiss, modifier = Modifier.testTag("matchday_close_button")) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                // Scrollable Body
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 460.dp)
                        .verticalScroll(rememberScrollState())
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Intervening AI auto-sim banner (when reached via Take Me To My Match)
                    if (autoSimResults.isNotEmpty()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(BroadcastEmerald.copy(alpha = 0.14f))
                                .border(1.dp, BroadcastEmerald.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
                                .padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(Icons.Filled.FastForward, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(16.dp))
                                Text(
                                    text = "${autoSimResults.size} EARLIER AI MATCH${if (autoSimResults.size == 1) "" else "ES"} AUTO-SIMULATED",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = BroadcastEmerald
                                )
                            }
                            autoSimResults.take(3).forEach { r ->
                                Text(
                                    text = "• #${r.matchNumber}: ${r.resultText}",
                                    fontSize = 11.sp,
                                    color = Color.White,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            if (autoSimResults.size > 3) {
                                Text(
                                    text = "+${autoSimResults.size - 3} more results recorded in Schedule & Table",
                                    fontSize = 10.sp,
                                    color = DarkMuted
                                )
                            }
                        }
                    }

                    // Head-to-Head Hero
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(DarkBadgeBg)
                            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(14.dp))
                            .padding(vertical = 14.dp, horizontal = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                            if (teamAData != null) BroadcastTeamShield(teamAData, size = 50.dp)
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = fixture.teamA.uppercase(),
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 17.sp,
                                color = Color.White,
                                textAlign = TextAlign.Center,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text("Rank $posA · $ptsA pts", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                        }
                        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(horizontal = 6.dp)) {
                            Text("VS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, color = BroadcastFuchsia)
                            if (h2hFmt != null && h2hFmt.played > 0) {
                                Text(
                                    text = "H2H ${h2hFmt.teamAWins}-${h2hFmt.teamBWins}",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 9.sp,
                                    color = BroadcastCyan
                                )
                            } else {
                                Text(fixture.date, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
                            }
                        }
                        Column(modifier = Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                            if (teamBData != null) BroadcastTeamShield(teamBData, size = 50.dp)
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = fixture.teamB.uppercase(),
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 17.sp,
                                color = Color.White,
                                textAlign = TextAlign.Center,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text("Rank $posB · $ptsB pts", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                        }
                    }

                    // Rivalry Tagline
                    if (rivalry.isRivalry) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(BroadcastAmber.copy(alpha = 0.14f))
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(Icons.Filled.LocalFireDepartment, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(16.dp))
                            Text(rivalry.tagline, fontSize = 11.sp, color = Color.White, modifier = Modifier.weight(1f))
                        }
                    }

                    // Venue, Pitch & Weather Grid
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(DarkBadgeBg)
                            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(12.dp))
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Icon(Icons.Outlined.Stadium, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(16.dp))
                            Text(ground.name, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            ConditionTile("PITCH", ground.pitch, BroadcastAmber, Modifier.weight(1.2f))
                            ConditionTile("WEATHER", ground.weather, BroadcastCyan, Modifier.weight(0.9f))
                            ConditionTile("OUTFIELD", ground.outfieldSpeed, BroadcastEmerald, Modifier.weight(0.9f))
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                            Icon(Icons.Outlined.WbSunny, contentDescription = null, tint = DarkMuted, modifier = Modifier.size(13.dp))
                            Text("Boundary: ${ground.boundarySize} · ${ground.dimensions} · Group: ${fixture.group}", fontSize = 10.sp, color = DarkMuted)
                        }
                    }

                    // Key Duel Matchup
                    keyDuel?.let { duel ->
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(BroadcastFuchsia.copy(alpha = 0.12f))
                                .border(1.dp, BroadcastFuchsia.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text("MARQUEE PLAYER DUEL", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 9.sp, color = BroadcastFuchsia)
                            Text("${duel.batterName} vs ${duel.bowlerName}", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = Color.White)
                            Text(duel.hypeLine, fontSize = 11.sp, color = DarkMuted)
                        }
                    }

                    // Playing XI Snapshot
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(DarkBadgeBg)
                            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(12.dp))
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text("YOUR PLAYING XI (${userXI.size})", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = BroadcastEmerald)
                            Text("$foreignCount Overseas", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan)
                        }
                        if (injuredInXI.isNotEmpty()) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Filled.Warning, contentDescription = null, tint = BroadcastRose, modifier = Modifier.size(14.dp))
                                Text(
                                    text = "Injury alert: ${injuredInXI.joinToString { it.name }}",
                                    fontSize = 11.sp,
                                    color = BroadcastRose,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                        }
                        Text(
                            text = userXI.take(6).joinToString(" • ") { it.name.substringAfterLast(" ") } +
                                if (userXI.size > 6) " + ${userXI.size - 6} more" else "",
                            fontSize = 11.sp,
                            color = DarkMuted,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                HorizontalDivider(color = BroadcastBorderSubtle)

                // Footer Actions
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = onPlayLive,
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                        modifier = Modifier.fillMaxWidth().testTag("matchday_play_live_button")
                    ) {
                        Icon(Icons.Filled.SportsCricket, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("PLAY LIVE BROADCAST", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, letterSpacing = 0.8.sp)
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = onSimMatch,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.7f)),
                            modifier = Modifier.weight(1f).testTag("matchday_sim_button")
                        ) {
                            Icon(Icons.Filled.PlayArrow, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("SIM MATCH", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = BroadcastAmber)
                        }
                        OutlinedButton(
                            onClick = onOpenLineups,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, BroadcastCyan.copy(alpha = 0.6f)),
                            modifier = Modifier.weight(1f).testTag("matchday_lineups_button")
                        ) {
                            Icon(Icons.Filled.Groups, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("SET XI", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = BroadcastCyan)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ConditionTile(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(Color(0x44000000))
            .border(1.dp, color.copy(alpha = 0.35f), RoundedCornerShape(8.dp))
            .padding(horizontal = 8.dp, vertical = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 8.sp, color = DarkMuted)
        Text(
            text = value,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            color = color,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}
