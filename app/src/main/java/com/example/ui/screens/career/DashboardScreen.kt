package com.example.ui.screens.career

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Autorenew
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Checkroom
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.Leaderboard
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.PersonSearch
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Podcasts
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.RestartAlt
import androidx.compose.material.icons.filled.Route
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material.icons.outlined.Stadium
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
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
import androidx.compose.ui.graphics.vector.ImageVector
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
import com.example.model.CareerScreen
import com.example.model.Format
import com.example.model.TeamData
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.BroadcastTeamShield
import com.example.ui.components.SectionHeading
import com.example.ui.components.TrophyEmblem
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor

import androidx.compose.material.icons.filled.FastForward
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.PersonAdd
import com.example.ui.CareerActions

@Composable
fun DashboardScreen(
    save: CareerSaveData,
    userTeamData: TeamData,
    isJsonSaveReady: Boolean,
    onChangeFormat: (Format) -> Unit,
    onAdvanceToNextFormat: () -> Unit = {},
    onOptimizeAllSquads: () -> Unit,
    onRestartTournament: (Format) -> Unit,
    onOpenScreen: (CareerScreen) -> Unit,
    onOpenDirectSign: () -> Unit = { onOpenScreen(CareerScreen.TRANSFERS) },
    onPlayLiveMatch: () -> Unit,
    onTakeMeToMyMatch: () -> Unit = onPlayLiveMatch,
    onSimulateOneMatch: () -> Unit = {},
    onSimulateSeason: () -> Unit = {},
    onOpenRoadmap: () -> Unit,
    onChangeTeam: () -> Unit
) {
    var showRestartDialog by remember { mutableStateOf(false) }

    val activeFormat = save.currentFormat
    val tournamentFormat = CareerActions.getActiveTournamentFormat(save)
    val isViewingActiveTournament = activeFormat == tournamentFormat
    val nextFormatInOrder = CareerActions.getNextFormatAfter(tournamentFormat)
    val schedule = save.schedule[activeFormat.name].orEmpty()
    val matchIndex = save.currentMatchIndex[activeFormat.name] ?: 0
    val sponsorship = save.sponsorships[activeFormat.name]
    val userTeam = save.teams.firstOrNull { it.id == userTeamData.id }
    val coreFormats = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)

    val squadAvg = remember(userTeam) {
        val squad = userTeam?.squad.orEmpty()
        if (squad.isEmpty()) 0 else squad.map { maxOf(it.battingSkill, it.secondarySkill) }.average().toInt()
    }

    val dateWindow = remember(save.currentSeason, activeFormat) {
        if (save.currentSeason % 2 != 0) {
            when (activeFormat) {
                Format.T10 -> "1–20 Apr"
                Format.T20, Format.WLT20 -> "8 May–15 Jun"
                Format.ODI -> "25 Jun–30 Jul"
                Format.SHIELD -> "3 Aug–30 Sep"
            }
        } else {
            when (activeFormat) {
                Format.T10 -> "10–30 Oct"
                Format.T20, Format.WLT20 -> "6 Nov–15 Dec"
                Format.ODI -> "25 Dec–1 Feb"
                Format.SHIELD -> "5 Feb–30 Mar"
            }
        }
    }

    BroadcastStudioBackdrop {
        Box(
            modifier = Modifier.fillMaxSize(),
            contentAlignment = Alignment.TopCenter
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = 720.dp),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // 1. Broadcast Tournament Studio Header
                item {
                    BroadcastGlassCard(
                        cornerRadius = 16.dp,
                        borderColor = BroadcastFuchsia.copy(alpha = 0.4f)
                    ) {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(5.dp)
                                    .background(
                                        Brush.horizontalGradient(
                                            listOf(
                                                parseHexColor(userTeamData.primaryColorHex),
                                                BroadcastFuchsia,
                                                BroadcastAmber
                                            )
                                        )
                                    )
                            )
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                TrophyEmblem(size = 38.dp, tint = BroadcastAmber)
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Text(
                                            text = "S${save.currentSeason} · ${activeFormat.shortLabel}",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 10.sp,
                                            color = BroadcastFuchsia
                                        )
                                        Text("·", color = DarkMuted, fontSize = 10.sp)
                                        Text(
                                            text = dateWindow,
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 10.sp,
                                            color = BroadcastEmerald
                                        )
                                    }
                                    Text(
                                        text = if (sponsorship != null) {
                                            "${sponsorship.sponsorName} ${sponsorship.tournamentName}".uppercase()
                                        } else {
                                            activeFormat.displayName.uppercase()
                                        },
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 22.sp,
                                        color = Color.White,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "Manager: ${userTeamData.name} · ${if (isJsonSaveReady) stringResource(R.string.save_status_json) else stringResource(R.string.save_status_pending)}",
                                        fontSize = 11.sp,
                                        color = DarkMuted,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                IconButton(
                                    onClick = onOptimizeAllSquads,
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(DarkBadgeBg)
                                        .border(1.dp, BroadcastAmber.copy(alpha = 0.45f), RoundedCornerShape(10.dp))
                                        .testTag("dashboard_optimize_all_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.AutoAwesome,
                                        contentDescription = stringResource(R.string.dashboard_optimize_all),
                                        tint = BroadcastAmber,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                        }
                    }
                }

                // 2. Sequential Format Order Chips (T10 -> T20 -> ODI -> FC)
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "TOURNAMENT ORDER · ACTIVE: ${tournamentFormat.shortLabel} (${CareerActions.CORE_FORMATS.indexOf(tournamentFormat) + 1}/4)",
                            fontFamily = JetBrainsMonoFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 9.sp,
                            letterSpacing = 0.8.sp,
                            color = BroadcastCyan
                        )
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            coreFormats.forEach { fmt ->
                                val selected = fmt == activeFormat
                                val done = CareerActions.isFormatComplete(save, fmt)
                                val unlocked = CareerActions.isFormatUnlocked(save, fmt)
                                val statusTag = when {
                                    done -> "DONE"
                                    fmt == tournamentFormat -> "ACTIVE"
                                    else -> "LOCKED"
                                }
                                val borderColor = when {
                                    selected -> BroadcastFuchsia
                                    done -> BroadcastEmerald.copy(alpha = 0.55f)
                                    fmt == tournamentFormat -> BroadcastAmber.copy(alpha = 0.55f)
                                    else -> BroadcastBorderSubtle
                                }
                                Row(
                                    modifier = Modifier
                                        .minimumInteractiveComponentSize()
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(
                                            when {
                                                selected -> BroadcastFuchsia
                                                done -> BroadcastEmerald.copy(alpha = 0.16f)
                                                unlocked -> Color(0x28FFFFFF)
                                                else -> Color(0x16FFFFFF)
                                            }
                                        )
                                        .border(1.dp, borderColor, RoundedCornerShape(10.dp))
                                        .clickable { onChangeFormat(fmt) }
                                        .testTag("dashboard_format_${fmt.name.lowercase()}")
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                                ) {
                                    if (done) {
                                        Icon(Icons.Filled.CheckCircle, contentDescription = "Done", tint = if (selected) Color.White else BroadcastEmerald, modifier = Modifier.size(14.dp))
                                    } else if (!unlocked) {
                                        Icon(Icons.Filled.Lock, contentDescription = "Locked", tint = DarkMuted, modifier = Modifier.size(13.dp))
                                    }
                                    Text(
                                        text = "${fmt.shortLabel} · $statusTag",
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 13.sp,
                                        letterSpacing = 0.6.sp,
                                        color = if (selected) Color.White else if (unlocked) Color.White.copy(alpha = 0.88f) else DarkMuted
                                    )
                                }
                            }
                        }
                    }
                }

                // 3. Next Match Broadcast Card OR Season Concluded Card
                item {
                    if (schedule.isNotEmpty() && matchIndex >= schedule.size) {
                        BroadcastGlassCard(
                            cornerRadius = 16.dp,
                            borderColor = BroadcastAmber.copy(alpha = 0.55f)
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(20.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                TrophyEmblem(size = 52.dp, tint = BroadcastAmber)
                                Text(
                                    text = "${activeFormat.displayName.uppercase()} CONCLUDED",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 24.sp,
                                    color = Color.White,
                                    textAlign = TextAlign.Center
                                )
                                Text(
                                    text = if (nextFormatInOrder != null && activeFormat == tournamentFormat) {
                                        "All fixtures in ${activeFormat.shortLabel} are complete. Advance to ${nextFormatInOrder.displayName} or replay this format."
                                    } else {
                                        "All fixtures in this format are complete. Proceed to End of Season or restart back to Match Day 1."
                                    },
                                    fontSize = 12.sp,
                                    color = DarkMuted,
                                    textAlign = TextAlign.Center
                                )
                                Button(
                                    onClick = onAdvanceToNextFormat,
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = BroadcastEmerald,
                                        contentColor = Color(0xFF0F172A)
                                    ),
                                    modifier = Modifier.fillMaxWidth().testTag("dashboard_next_format_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.FastForward,
                                        contentDescription = null,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = if (nextFormatInOrder != null) "START ${nextFormatInOrder.shortLabel} TOURNAMENT" else "END SEASON & RETENTION",
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 15.sp
                                    )
                                }
                                OutlinedButton(
                                    onClick = { showRestartDialog = true },
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.6f)),
                                    modifier = Modifier.testTag("dashboard_restart_format_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.RestartAlt,
                                        contentDescription = stringResource(R.string.dashboard_restart_tournament),
                                        tint = BroadcastAmber,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = stringResource(R.string.dashboard_restart_tournament).uppercase(),
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 14.sp,
                                        color = BroadcastAmber
                                    )
                                }
                            }
                        }
                    } else {
                        val nextMatch = schedule.getOrNull(matchIndex)
                        val homeData = nextMatch?.let { m -> InitialData.getTeamById(m.teamAId) } ?: userTeamData
                        val awayData = nextMatch?.let { m -> InitialData.getTeamById(m.teamBId) }
                            ?: InitialData.TEAMS.firstOrNull { it.id != homeData.id } ?: userTeamData
                        val homeGround = InitialData.getGroundByCode(homeData.homeGround)
                        val isUserMatch = nextMatch != null &&
                            (nextMatch.teamAId == userTeamData.id || nextMatch.teamBId == userTeamData.id)

                        BroadcastGlassCard(
                            cornerRadius = 16.dp,
                            borderColor = if (isUserMatch) BroadcastAmber.copy(alpha = 0.55f) else BroadcastBorderSubtle
                        ) {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(Color(0x66000000))
                                        .padding(horizontal = 14.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "MATCH ${matchIndex + 1} / ${schedule.size.coerceAtLeast(1)}",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 10.sp,
                                        color = BroadcastAmber
                                    )
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Outlined.Stadium,
                                            contentDescription = stringResource(R.string.cd_home_ground),
                                            tint = BroadcastFuchsia,
                                            modifier = Modifier.size(13.dp)
                                        )
                                        Text(
                                            text = "${homeGround?.name ?: "Neutral Venue"} · ${nextMatch?.date ?: "Day 1"}",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            color = DarkMuted,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }

                                // Split Team Strips
                                Row(modifier = Modifier.fillMaxWidth()) {
                                    Row(
                                        modifier = Modifier
                                            .weight(1f)
                                            .background(
                                                Brush.horizontalGradient(
                                                    listOf(
                                                        parseHexColor(homeData.primaryColorHex).copy(alpha = 0.72f),
                                                        Color.Transparent
                                                    )
                                                )
                                            )
                                            .padding(horizontal = 12.dp, vertical = 14.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        BroadcastTeamShield(team = homeData, size = 40.dp)
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = "HOME",
                                                fontFamily = JetBrainsMonoFamily,
                                                fontSize = 9.sp,
                                                color = Color.White.copy(alpha = 0.72f)
                                            )
                                            Text(
                                                text = homeData.name.uppercase(),
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 16.sp,
                                                color = Color.White,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }
                                    Box(
                                        modifier = Modifier
                                            .width(1.dp)
                                            .height(68.dp)
                                            .background(BroadcastBorderSubtle)
                                    )
                                    Row(
                                        modifier = Modifier
                                            .weight(1f)
                                            .background(
                                                Brush.horizontalGradient(
                                                    listOf(
                                                        Color.Transparent,
                                                        parseHexColor(awayData.primaryColorHex).copy(alpha = 0.72f)
                                                    )
                                                )
                                            )
                                            .padding(horizontal = 12.dp, vertical = 14.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End)
                                    ) {
                                        Column(
                                            modifier = Modifier.weight(1f),
                                            horizontalAlignment = Alignment.End
                                        ) {
                                            Text(
                                                text = "AWAY",
                                                fontFamily = JetBrainsMonoFamily,
                                                fontSize = 9.sp,
                                                color = Color.White.copy(alpha = 0.72f)
                                            )
                                            Text(
                                                text = awayData.name.uppercase(),
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 16.sp,
                                                color = Color.White,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                        BroadcastTeamShield(team = awayData, size = 40.dp)
                                    }
                                }

                                // Matchday & Simulation Action Console
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(Color(0x55000000))
                                        .padding(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = if (!isViewingActiveTournament) {
                                            "Viewing archived ${activeFormat.shortLabel} results. Switch to ${tournamentFormat.shortLabel} to continue the season."
                                        } else if (isUserMatch) {
                                            "Your fixture is up next! Open Match Day preview to inspect pitch, rivalry & XI."
                                        } else {
                                            "Earlier AI match scheduled. Tap Take Me To My Match to auto-sim AI games in order first."
                                        },
                                        fontSize = 11.sp,
                                        color = DarkMuted
                                    )
                                    Button(
                                        onClick = if (isUserMatch) onPlayLiveMatch else onTakeMeToMyMatch,
                                        enabled = isViewingActiveTournament,
                                        shape = RoundedCornerShape(10.dp),
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = BroadcastEmerald,
                                            contentColor = Color(0xFF0F172A)
                                        ),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .testTag("dashboard_play_live_button")
                                    ) {
                                        Icon(
                                            imageVector = if (isUserMatch) Icons.Filled.PlayArrow else Icons.Filled.FastForward,
                                            contentDescription = null,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(
                                            text = if (isUserMatch) "MATCH DAY · PLAY LIVE" else "TAKE ME TO MY MATCH",
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 16.sp,
                                            letterSpacing = 1.sp
                                        )
                                    }
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Button(
                                            onClick = onSimulateOneMatch,
                                            enabled = isViewingActiveTournament,
                                            shape = RoundedCornerShape(10.dp),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = BroadcastAmber,
                                                contentColor = Color(0xFF0F172A)
                                            ),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("dashboard_sim_one_button")
                                        ) {
                                            Text(
                                                text = "SIM 1 MATCH",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 13.sp,
                                                letterSpacing = 0.6.sp
                                            )
                                        }
                                        Button(
                                            onClick = onSimulateSeason,
                                            enabled = isViewingActiveTournament,
                                            shape = RoundedCornerShape(10.dp),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = BroadcastCyan,
                                                contentColor = Color(0xFF0F172A)
                                            ),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("dashboard_sim_season_button")
                                        ) {
                                            Text(
                                                text = "SIM SEASON",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 13.sp,
                                                letterSpacing = 0.6.sp
                                            )
                                        }
                                    }
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        OutlinedButton(
                                            onClick = { onOpenScreen(CareerScreen.LINEUPS) },
                                            shape = RoundedCornerShape(10.dp),
                                            border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.55f)),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("dashboard_prepare_xi_button")
                                        ) {
                                            Text(
                                                text = "SET PLAYING XI",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 13.sp,
                                                letterSpacing = 0.6.sp,
                                                color = BroadcastAmber
                                            )
                                        }
                                        OutlinedButton(
                                            onClick = onOpenDirectSign,
                                            shape = RoundedCornerShape(10.dp),
                                            border = BorderStroke(1.dp, BroadcastFuchsia.copy(alpha = 0.6f)),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("dashboard_direct_sign_button")
                                        ) {
                                            Icon(Icons.Filled.PersonAdd, contentDescription = null, tint = BroadcastFuchsia, modifier = Modifier.size(15.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text(
                                                text = "DIRECT SIGN",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 13.sp,
                                                letterSpacing = 0.6.sp,
                                                color = Color.White
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // 4. Franchise Snapshot Strip
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        DashboardMetricPill("SQUAD", "${userTeam?.squad?.size ?: 0}", BroadcastEmerald, Modifier.weight(1f))
                        DashboardMetricPill("AVG OVR", "$squadAvg", BroadcastFuchsia, Modifier.weight(1f))
                        DashboardMetricPill("PURSE", "${userTeam?.purse?.toInt() ?: 0} CR", BroadcastAmber, Modifier.weight(1f))
                        DashboardMetricPill("POOL", "${save.allPlayers.size}", BroadcastCyan, Modifier.weight(1f))
                    }
                }

                // 5. Quick Launch Studio Grid
                item {
                    Spacer(modifier = Modifier.height(2.dp))
                    SectionHeading(stringResource(R.string.dashboard_quick_actions), BroadcastAmber)
                }

                item {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            QuickActionTile(
                                label = "Lineups",
                                icon = Icons.Filled.Groups,
                                accent = BroadcastAmber,
                                testTag = "dashboard_quick_lineups",
                                onClick = { onOpenScreen(CareerScreen.LINEUPS) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Database",
                                icon = Icons.Filled.PersonSearch,
                                accent = BroadcastCyan,
                                testTag = "dashboard_quick_database",
                                onClick = { onOpenScreen(CareerScreen.PLAYER_DATABASE) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Editor",
                                icon = Icons.Filled.Edit,
                                accent = BroadcastEmerald,
                                testTag = "dashboard_quick_editor",
                                onClick = { onOpenScreen(CareerScreen.EDITOR) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Jerseys",
                                icon = Icons.Filled.Checkroom,
                                accent = BroadcastFuchsia,
                                testTag = "dashboard_quick_jerseys",
                                onClick = { onOpenScreen(CareerScreen.CUSTOMIZATION) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            QuickActionTile(
                                label = "Compare",
                                icon = Icons.Filled.CompareArrows,
                                accent = BroadcastAmber,
                                testTag = "dashboard_quick_compare",
                                onClick = { onOpenScreen(CareerScreen.COMPARISON) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Settings",
                                icon = Icons.Filled.Settings,
                                accent = BroadcastCyan,
                                testTag = "dashboard_quick_settings",
                                onClick = { onOpenScreen(CareerScreen.SETTINGS) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Switch",
                                icon = Icons.Filled.SwapHoriz,
                                accent = BroadcastFuchsia,
                                testTag = "dashboard_quick_switch_team",
                                onClick = onChangeTeam,
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Roadmap",
                                icon = Icons.Filled.Route,
                                accent = BroadcastEmerald,
                                testTag = "dashboard_quick_roadmap",
                                onClick = onOpenRoadmap,
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            QuickActionTile(
                                label = "Auction",
                                icon = Icons.Filled.Gavel,
                                accent = BroadcastAmber,
                                testTag = "dashboard_quick_auction",
                                onClick = { onOpenScreen(CareerScreen.AUCTION_ROOM) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Transfers",
                                icon = Icons.Filled.Storefront,
                                accent = BroadcastCyan,
                                testTag = "dashboard_quick_transfers",
                                onClick = { onOpenScreen(CareerScreen.TRANSFERS) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Sponsors",
                                icon = Icons.Filled.Handshake,
                                accent = BroadcastFuchsia,
                                testTag = "dashboard_quick_sponsors",
                                onClick = { onOpenScreen(CareerScreen.SPONSOR_ROOM) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Schedule",
                                icon = Icons.Filled.CalendarMonth,
                                accent = BroadcastEmerald,
                                testTag = "dashboard_quick_schedule",
                                onClick = { onOpenScreen(CareerScreen.SCHEDULE) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            QuickActionTile(
                                label = "Table",
                                icon = Icons.Filled.Leaderboard,
                                accent = BroadcastEmerald,
                                testTag = "dashboard_quick_standings",
                                onClick = { onOpenScreen(CareerScreen.LEAGUES) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Stats",
                                icon = Icons.Filled.BarChart,
                                accent = BroadcastCyan,
                                testTag = "dashboard_quick_stats",
                                onClick = { onOpenScreen(CareerScreen.STATS) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Awards",
                                icon = Icons.Filled.EmojiEvents,
                                accent = BroadcastAmber,
                                testTag = "dashboard_quick_awards",
                                onClick = { onOpenScreen(CareerScreen.AWARDS_RECORDS) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "World Lg",
                                icon = Icons.Filled.Public,
                                accent = BroadcastFuchsia,
                                testTag = "dashboard_quick_world_league",
                                onClick = { onOpenScreen(CareerScreen.WORLD_LEAGUE) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            QuickActionTile(
                                label = "Live Match",
                                icon = Icons.Filled.SportsCricket,
                                accent = BroadcastEmerald,
                                testTag = "dashboard_quick_live_match",
                                onClick = onPlayLiveMatch,
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "News",
                                icon = Icons.Filled.Newspaper,
                                accent = BroadcastCyan,
                                testTag = "dashboard_quick_news",
                                onClick = { onOpenScreen(CareerScreen.NEWS) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "SikeShare",
                                icon = Icons.Filled.Podcasts,
                                accent = BroadcastFuchsia,
                                testTag = "dashboard_quick_sikeshare",
                                onClick = { onOpenScreen(CareerScreen.SIKE_SHARE) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionTile(
                                label = "Next Szn",
                                icon = Icons.Filled.Autorenew,
                                accent = BroadcastAmber,
                                testTag = "dashboard_quick_season_transition",
                                onClick = { onOpenScreen(CareerScreen.SEASON_TRANSITION) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }

                // 6. News Digest Preview
                if (save.news.isNotEmpty()) {
                    item {
                        Spacer(modifier = Modifier.height(2.dp))
                        SectionHeading(stringResource(R.string.dashboard_news_heading), BroadcastCyan)
                    }
                    item {
                        BroadcastGlassCard(cornerRadius = 14.dp) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                save.news.take(3).forEach { article ->
                                    Row(
                                        verticalAlignment = Alignment.Top,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(30.dp)
                                                .clip(RoundedCornerShape(8.dp))
                                                .background(BroadcastCyan.copy(alpha = 0.16f)),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(
                                                imageVector = Icons.Filled.Newspaper,
                                                contentDescription = article.headline,
                                                tint = BroadcastCyan,
                                                modifier = Modifier.size(16.dp)
                                            )
                                        }
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = article.headline,
                                                fontSize = 13.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = Color.White,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = article.excerpt,
                                                fontSize = 11.sp,
                                                color = DarkMuted,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                        Text(
                                            text = article.date,
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 9.sp,
                                            color = BroadcastAmber
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                // 7. Roadmap Progress Banner
                item {
                    BroadcastGlassCard(
                        cornerRadius = 14.dp,
                        borderColor = BroadcastEmerald.copy(alpha = 0.45f),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable(onClick = onOpenRoadmap)
                            .testTag("dashboard_roadmap_banner")
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(BroadcastEmerald.copy(alpha = 0.16f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.Route,
                                    contentDescription = stringResource(R.string.dashboard_roadmap_title),
                                    tint = BroadcastEmerald,
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = stringResource(R.string.dashboard_roadmap_title).uppercase(),
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 17.sp,
                                    letterSpacing = 0.8.sp,
                                    color = BroadcastEmerald
                                )
                                Text(
                                    text = stringResource(R.string.dashboard_roadmap_subtitle),
                                    fontSize = 11.sp,
                                    color = DarkMuted
                                )
                            }
                            Text(
                                text = "9/10",
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                                color = BroadcastAmber
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                }
            }
        }
    }

    if (showRestartDialog) {
        AlertDialog(
            onDismissRequest = { showRestartDialog = false },
            title = { Text("Restart ${activeFormat.displayName}?", fontWeight = FontWeight.Bold) },
            text = { Text("All match progress and standings for ${activeFormat.shortLabel} will reset back to Match Day 1.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        showRestartDialog = false
                        onRestartTournament(activeFormat)
                    }
                ) {
                    Text(
                        text = stringResource(R.string.dashboard_restart_tournament),
                        color = BroadcastAmber,
                        fontWeight = FontWeight.Bold
                    )
                }
            },
            dismissButton = {
                TextButton(onClick = { showRestartDialog = false }) {
                    Text(stringResource(R.string.menu_cancel))
                }
            }
        )
    }
}

@Composable
private fun DashboardMetricPill(
    label: String,
    value: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(Color(0x55000000))
            .border(1.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(10.dp))
            .padding(vertical = 8.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = label,
            fontFamily = JetBrainsMonoFamily,
            fontSize = 9.sp,
            letterSpacing = 0.8.sp,
            color = DarkMuted
        )
        Text(
            text = value,
            fontFamily = BarlowCondensedFamily,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 18.sp,
            color = accent
        )
    }
}

@Composable
private fun QuickActionTile(
    label: String,
    icon: ImageVector,
    accent: Color,
    testTag: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    BroadcastGlassCard(
        cornerRadius = 12.dp,
        borderColor = accent.copy(alpha = 0.38f),
        modifier = modifier
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .minimumInteractiveComponentSize()
                .clickable(onClick = onClick)
                .testTag(testTag)
                .padding(vertical = 12.dp, horizontal = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(5.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = accent,
                modifier = Modifier.size(22.dp)
            )
            Text(
                text = label.uppercase(),
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
                letterSpacing = 0.5.sp,
                color = Color.White,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}
