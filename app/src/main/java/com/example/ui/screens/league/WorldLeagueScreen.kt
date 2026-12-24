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
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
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
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.FastForward
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Public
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
import com.example.data.CareerSaveData
import com.example.engine.WorldLeagueEngine
import com.example.model.WorldLeagueState
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastGold
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor
import java.util.Locale

@Composable
fun WorldLeagueScreen(
    save: CareerSaveData,
    onUpdateWorldLeague: (WorldLeagueState, String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val wl = save.worldLeague
    var tab by remember { mutableStateOf("GROUPS") } // GROUPS, FIXTURES, KO, LEADERS, TEAMS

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
                IconButton(onClick = onBack, modifier = Modifier.testTag("world_league_back")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.league_world_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.sp,
                        color = Color.White
                    )
                    Text(
                        text = if (wl == null) "20 Cities • 4 Groups • 47 Matches" else "Stage: ${wl.stage} • ${wl.matches.count { it.isCompleted }}/${wl.matches.size} completed",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 11.sp,
                        color = BroadcastCyan
                    )
                }
                Icon(Icons.Filled.Public, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(26.dp))
            }

            if (wl == null) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .widthIn(max = 640.dp),
                    contentAlignment = Alignment.Center
                ) {
                    BroadcastGlassCard(cornerRadius = 18.dp, borderColor = BroadcastCyan.copy(alpha = 0.5f)) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Icon(Icons.Filled.Public, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(48.dp))
                            Text(
                                text = "GLOBAL 20-CITY DRAFT",
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 26.sp,
                                color = Color.White
                            )
                            Text(
                                text = "Launch the World League T20 featuring 20 global cities across Groups A–D, serpentine 15-player drafts, 40 group fixtures, Quarter-Finals, Semi-Finals, and the Grand Final.",
                                fontSize = 13.sp,
                                color = DarkMuted,
                                textAlign = TextAlign.Center
                            )
                            Button(
                                onClick = {
                                    val fresh = WorldLeagueEngine.initializeWorldLeague(save.currentSeason, save.allPlayers)
                                    onUpdateWorldLeague(fresh, "World League T20 initialized with 20 global teams!")
                                },
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("world_league_init_button")
                            ) {
                                Text("LAUNCH WORLD LEAGUE DRAFT", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
                            }
                        }
                    }
                }
                return@Column
            }

            val playersById = remember(save.allPlayers) { save.allPlayers.associateBy { it.id } }

            // Tab bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                listOf("GROUPS" to "Groups", "FIXTURES" to "Fixtures", "KO" to "Knockouts", "LEADERS" to "Leaders", "TEAMS" to "20 Cities").forEach { (k, label) ->
                    FilterChip(
                        selected = tab == k,
                        onClick = { tab = k },
                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastCyan.copy(alpha = 0.25f),
                            selectedLabelColor = BroadcastCyan,
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("wl_tab_$k")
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
                // Action bar / Champion banner
                item {
                    if (wl.stage == "COMPLETED") {
                        BroadcastGlassCard(cornerRadius = 16.dp, borderColor = BroadcastGold.copy(alpha = 0.65f)) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(Brush.horizontalGradient(listOf(BroadcastAmber.copy(alpha = 0.22f), Color.Transparent)))
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = BroadcastGold, modifier = Modifier.size(28.dp))
                                    Column {
                                        Text("WORLD LEAGUE CHAMPION", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                                        Text(wl.championTeamName ?: "Champion", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, color = Color.White)
                                    }
                                }
                                wl.awards?.let { aw ->
                                    Text("Golden Bat: ${aw.goldenBat?.playerName ?: "-"} (${aw.goldenBat?.valueLabel ?: "-"})", fontSize = 11.sp, color = BroadcastCyan)
                                    Text("Golden Ball: ${aw.goldenBall?.playerName ?: "-"} (${aw.goldenBall?.valueLabel ?: "-"})", fontSize = 11.sp, color = BroadcastEmerald)
                                    Text("MVP: ${aw.mvp?.playerName ?: "-"} (${aw.mvp?.valueLabel ?: "-"})", fontSize = 11.sp, color = BroadcastAmber)
                                }
                                OutlinedButton(
                                    onClick = {
                                        val reset = WorldLeagueEngine.initializeWorldLeague(save.currentSeason, save.allPlayers, wl.userTeamId)
                                        onUpdateWorldLeague(reset, "Started a fresh World League T20 edition!")
                                    },
                                    shape = RoundedCornerShape(10.dp),
                                    modifier = Modifier.testTag("wl_restart_button")
                                ) {
                                    Text("New World League Edition", color = BroadcastCyan, fontSize = 12.sp)
                                }
                            }
                        }
                    } else {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    val nextMatch = wl.matches.firstOrNull { !it.isCompleted && it.teamAId.isNotBlank() && it.teamBId.isNotBlank() } ?: return@Button
                                    val res = WorldLeagueEngine.resolveWorldLeagueMatch(wl, nextMatch.id, save.allPlayers) ?: return@Button
                                    val updated = WorldLeagueEngine.updateWorldLeagueWithResult(wl, nextMatch.id, res, save.allPlayers)
                                    onUpdateWorldLeague(updated, "${nextMatch.matchNumber}: ${res.resultText}")
                                },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                modifier = Modifier.weight(1f).testTag("wl_sim_next_button")
                            ) {
                                Icon(Icons.Filled.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("SIM NEXT", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                            }
                            OutlinedButton(
                                onClick = {
                                    var cur: WorldLeagueState = wl
                                    val targetStage = wl.stage
                                    var count = 0
                                    while (cur.stage == targetStage && count < 45) {
                                        val next = cur.matches.firstOrNull { !it.isCompleted && it.teamAId.isNotBlank() && it.teamBId.isNotBlank() } ?: break
                                        val res = WorldLeagueEngine.resolveWorldLeagueMatch(cur, next.id, save.allPlayers) ?: break
                                        cur = WorldLeagueEngine.updateWorldLeagueWithResult(cur, next.id, res, save.allPlayers)
                                        count++
                                    }
                                    onUpdateWorldLeague(cur, "Simulated $count World League matches (now ${cur.stage})")
                                },
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f).testTag("wl_sim_stage_button")
                            ) {
                                Icon(Icons.Filled.FastForward, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("SIM ${wl.stage}", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = BroadcastCyan)
                            }
                        }
                    }
                }

                when (tab) {
                    "GROUPS" -> {
                        listOf("A", "B", "C", "D").forEach { grp ->
                            item {
                                val rows = wl.standings[grp].orEmpty()
                                BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastBorderSubtle) {
                                    Column(modifier = Modifier.fillMaxWidth()) {
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .background(DarkBadgeBg)
                                                .padding(horizontal = 12.dp, vertical = 8.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text("GROUP $grp", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, color = BroadcastAmber, modifier = Modifier.weight(1f))
                                            Text("P", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                            Text("W", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastEmerald, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                            Text("PTS", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, textAlign = TextAlign.Center, modifier = Modifier.width(30.dp))
                                            Text("NRR", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastCyan, textAlign = TextAlign.End, modifier = Modifier.width(46.dp))
                                        }
                                        rows.forEachIndexed { idx, r ->
                                            val isUser = r.teamId == wl.userTeamId
                                            Row(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .background(if (isUser) BroadcastFuchsia.copy(alpha = 0.16f) else Color.Transparent)
                                                    .padding(horizontal = 12.dp, vertical = 8.dp),
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    text = "${idx + 1}. ${r.teamName}",
                                                    fontSize = 12.sp,
                                                    fontWeight = if (idx < 2 || isUser) FontWeight.Bold else FontWeight.Normal,
                                                    color = if (isUser) BroadcastAmber else if (idx < 2) BroadcastEmerald else Color.White,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    modifier = Modifier.weight(1f)
                                                )
                                                Text("${r.played}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = Color.White, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                                Text("${r.won}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastEmerald, textAlign = TextAlign.Center, modifier = Modifier.width(24.dp))
                                                Text("${r.points}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastAmber, textAlign = TextAlign.Center, modifier = Modifier.width(30.dp))
                                                Text(String.format(Locale.US, "%+.2f", r.netRunRate), fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = if (r.netRunRate >= 0) BroadcastCyan else BroadcastRose, textAlign = TextAlign.End, modifier = Modifier.width(46.dp))
                                            }
                                            if (idx < rows.lastIndex) HorizontalDivider(color = BroadcastBorderSubtle)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    "FIXTURES" -> {
                        val list = wl.matches.filter { it.stage == "GROUP" }
                        items(list, key = { it.id }) { m ->
                            WorldMatchCard(m)
                        }
                    }
                    "KO" -> {
                        val ko = wl.matches.filter { it.stage != "GROUP" }
                        items(ko, key = { it.id }) { m ->
                            WorldMatchCard(m)
                        }
                    }
                    "LEADERS" -> {
                        val topRuns = wl.playerStats.entries.sortedByDescending { it.value.runs }.take(10)
                        val topWkts = wl.playerStats.entries.sortedByDescending { it.value.wickets }.take(10)
                        item { Text("TOP RUN SCORERS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = BroadcastAmber) }
                        items(topRuns, key = { "r_${it.key}" }) { (pid, st) ->
                            BroadcastGlassCard(cornerRadius = 10.dp, borderColor = BroadcastBorderSubtle) {
                                Row(modifier = Modifier.fillMaxWidth().padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text(playersById[pid]?.name ?: pid, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                    Text("${st.runs} runs (${st.sixes}x6)", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastAmber)
                                }
                            }
                        }
                        item { Text("TOP WICKET TAKERS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = BroadcastCyan) }
                        items(topWkts, key = { "w_${it.key}" }) { (pid, st) ->
                            BroadcastGlassCard(cornerRadius = 10.dp, borderColor = BroadcastBorderSubtle) {
                                Row(modifier = Modifier.fillMaxWidth().padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text(playersById[pid]?.name ?: pid, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                    Text("${st.wickets} wkts", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastCyan)
                                }
                            }
                        }
                    }
                    "TEAMS" -> {
                        items(wl.teams, key = { it.id }) { t ->
                            val accent = parseHexColor(t.primaryColorHex, BroadcastCyan)
                            BroadcastGlassCard(
                                cornerRadius = 12.dp,
                                borderColor = if (t.isUserControlled) BroadcastAmber else accent.copy(alpha = 0.45f),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        val next = WorldLeagueEngine.setUserManagedWorldLeagueTeam(wl, t.id)
                                        onUpdateWorldLeague(next, "Now managing ${t.name} in World League T20")
                                    }
                                    .testTag("wl_team_${t.id}")
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Box(
                                        modifier = Modifier.size(36.dp).clip(RoundedCornerShape(8.dp)).background(accent),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(t.shortName, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = Color.White)
                                    }
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(t.name, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 17.sp, color = Color.White)
                                        Text("${t.country} • Group ${t.group} • ${t.groundName} • ${t.playerIds.size} players", fontSize = 10.sp, color = DarkMuted)
                                    }
                                    if (t.isUserControlled) {
                                        Text("YOURS", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, fontWeight = FontWeight.Bold, color = BroadcastAmber)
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

@Composable
private fun WorldMatchCard(m: com.example.model.WorldLeagueMatch) {
    BroadcastGlassCard(
        cornerRadius = 12.dp,
        borderColor = if (m.isCompleted) BroadcastEmerald.copy(alpha = 0.35f) else if (m.stage != "GROUP") BroadcastAmber.copy(alpha = 0.5f) else BroadcastBorderSubtle
    ) {
        Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("${m.matchNumber} • ${if (m.stage == "GROUP") "Group ${m.group}" else m.stage}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = if (m.stage != "GROUP") BroadcastAmber else BroadcastCyan, fontWeight = FontWeight.Bold)
                Text(m.groundName, fontSize = 10.sp, color = DarkMuted)
            }
            Text("${m.teamAName} vs ${m.teamBName}", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 17.sp, color = Color.White)
            if (m.resultSummary != null) {
                Text(m.resultSummary, fontSize = 11.sp, color = BroadcastEmerald, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
