package com.example.ui.screens.league

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Autorenew
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.engine.AwardUtils
import com.example.engine.SeasonTransitionEngine
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun SeasonTransitionHubScreen(
    save: CareerSaveData,
    onCompleteTransition: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var showConfirmDialog by remember { mutableStateOf(false) }

    val userTeam = save.teams.firstOrNull { it.id == save.userTeamId }
    val evals = remember(userTeam, save.currentSeason) {
        userTeam?.squad?.map { SeasonTransitionEngine.evaluatePlayerForEndSeason(it, userTeam, save.currentSeason) }
            ?.sortedByDescending { it.seasonScore }
            .orEmpty()
    }
    val foreignCount = userTeam?.squad?.count { it.isForeign } ?: 0
    val willingNatCount = evals.count { !it.isForeign && it.willingToRetain }
    val refusalCount = evals.count { !it.willingToRetain }
    val projectedRetained = minOf(SeasonTransitionEngine.MAX_NATIONAL_RETENTIONS, willingNatCount)
    val previewSummary = remember(save.allPlayers, save.teams, save.currentSeason) {
        AwardUtils.calculateDynamicSkillProgression(save.currentSeason, save.allPlayers, save.teams).second
    }

    if (showConfirmDialog) {
        AlertDialog(
            onDismissRequest = { showConfirmDialog = false },
            title = { Text("Advance to Season ${save.currentSeason + 1}?", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold) },
            text = {
                Text(
                    "This archives Season ${save.currentSeason} awards & Hall of Fame, applies skill progression & +1 aging to all ${save.allPlayers.size} players, retains up to ${SeasonTransitionEngine.MAX_NATIONAL_RETENTIONS} willing national players per franchise, and releases all overseas stars to the draft pool.",
                    fontSize = 13.sp
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showConfirmDialog = false
                        onCompleteTransition()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A)),
                    modifier = Modifier.testTag("season_transition_confirm_button")
                ) {
                    Text("START SEASON ${save.currentSeason + 1}", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showConfirmDialog = false }) { Text("Cancel") }
            }
        )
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
                IconButton(onClick = onBack, modifier = Modifier.testTag("season_transition_back")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.league_transition_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.sp,
                        color = Color.White
                    )
                    Text(
                        text = "Season ${save.currentSeason} → Season ${save.currentSeason + 1} Rollover",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 11.sp,
                        color = BroadcastAmber
                    )
                }
                Icon(Icons.Filled.Autorenew, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(24.dp))
            }

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 720.dp),
                contentPadding = PaddingValues(top = 6.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                // Hero summary card
                item {
                    BroadcastGlassCard(cornerRadius = 16.dp, borderColor = BroadcastAmber.copy(alpha = 0.55f)) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Brush.horizontalGradient(listOf(BroadcastFuchsia.copy(alpha = 0.16f), Color.Transparent)))
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                text = "END-OF-SEASON RETENTION SUMMARY",
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                color = BroadcastAmber
                            )
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                TransitionStat("RETAINED", "$projectedRetained/5", BroadcastEmerald, Modifier.weight(1f))
                                TransitionStat("OS RELEASE", "$foreignCount", BroadcastCyan, Modifier.weight(1f))
                                TransitionStat("UNHAPPY", "$refusalCount", BroadcastRose, Modifier.weight(1f))
                            }
                            Button(
                                onClick = { showConfirmDialog = true },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("season_transition_start_button")
                            ) {
                                Icon(Icons.Filled.Autorenew, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.size(6.dp))
                                Text(
                                    text = "COMPLETE TRANSITION TO SEASON ${save.currentSeason + 1}",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 16.sp
                                )
                            }
                        }
                    }
                }

                // Latest transition archive if any
                save.seasonTransitionReports.lastOrNull()?.let { prev ->
                    item {
                        BroadcastGlassCard(cornerRadius = 12.dp, borderColor = BroadcastEmerald.copy(alpha = 0.4f)) {
                            Column(
                                modifier = Modifier.fillMaxWidth().padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Text("LAST COMPLETED ROLLOVER: S${prev.completedSeason} → S${prev.nextSeason}", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = BroadcastEmerald)
                                Text("${prev.agedPlayersCount} players aged • ${prev.nationalDraftPoolIds.size} national & ${prev.foreignDraftPoolIds.size} overseas players entered draft.", fontSize = 11.sp, color = DarkMuted)
                            }
                        }
                    }
                }

                item {
                    Text(
                        text = "${userTeam?.name?.uppercase() ?: "SQUAD"} EVALUATIONS",
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 17.sp,
                        color = BroadcastCyan
                    )
                }

                items(evals, key = { it.playerId }) { ev ->
                    val tierColor = when (ev.tier) {
                        "EXCELLENT" -> BroadcastEmerald
                        "AVERAGE" -> BroadcastAmber
                        else -> BroadcastRose
                    }
                    BroadcastGlassCard(cornerRadius = 10.dp, borderColor = BroadcastBorderSubtle) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 9.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(ev.playerName, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Color.White)
                                    if (ev.isForeign) {
                                        Text("OS → DRAFT", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastCyan)
                                    }
                                    if (!ev.willingToRetain) {
                                        Icon(Icons.Filled.Warning, contentDescription = "Refuses retention", tint = BroadcastRose, modifier = Modifier.size(14.dp))
                                    }
                                }
                                Text(
                                    text = ev.refusalReason ?: "Score ${ev.seasonScore.toInt()} • ${if (ev.isForeign) "Releases to overseas pool" else "Eligible for retention"}",
                                    fontSize = 10.sp,
                                    color = if (!ev.willingToRetain) BroadcastRose else DarkMuted
                                )
                            }
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(tierColor.copy(alpha = 0.2f))
                                    .padding(horizontal = 8.dp, vertical = 4.dp)
                            ) {
                                Text(ev.tier, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = tierColor)
                            }
                        }
                    }
                }

                item {
                    SkillProgressionView(previewSummary)
                }
            }
        }
    }
}

@Composable
private fun TransitionStat(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(color.copy(alpha = 0.14f))
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(value, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = color)
        Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
    }
}
