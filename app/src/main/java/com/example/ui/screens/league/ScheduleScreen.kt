package com.example.ui.screens.league

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.FastForward
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.engine.RivalryEngine
import com.example.model.Format
import com.example.model.MatchFixture
import com.example.model.MatchResult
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

import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.CheckCircle
import com.example.ui.CareerActions

private val LEAGUE_FORMATS = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)

@Composable
fun ScheduleScreen(
    save: CareerSaveData,
    onChangeFormat: (Format) -> Unit,
    onSimulateNext: () -> Unit,
    onSimulateFixture: (MatchFixture) -> Unit,
    onSimulateRoundRobin: () -> Unit,
    onPlayLiveFixture: (MatchFixture) -> Unit,
    onTakeMeToMyMatch: () -> Unit = {},
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedFormat by remember(save.currentFormat) {
        mutableStateOf(if (save.currentFormat == Format.WLT20) Format.T20 else save.currentFormat)
    }
    var filterMode by remember { mutableStateOf("ALL") } // ALL, UPCOMING, RESULTS

    val activeTournamentFmt = CareerActions.getActiveTournamentFormat(save)
    val isActiveTournament = selectedFormat == activeTournamentFmt

    val fixtures = save.schedule[selectedFormat.name].orEmpty()
    val results = save.matchResults[selectedFormat.name].orEmpty()
    val resultsByNumber = remember(results) { results.associateBy { it.matchNumber } }
    val nextIdx = save.currentMatchIndex[selectedFormat.name] ?: 0
    val nextFixture = fixtures.getOrNull(nextIdx)

    val displayedFixtures = remember(fixtures, resultsByNumber, filterMode) {
        when (filterMode) {
            "UPCOMING" -> fixtures.filter { it.matchNumber !in resultsByNumber }
            "RESULTS" -> fixtures.filter { it.matchNumber in resultsByNumber }
            else -> fixtures
        }
    }

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Top bar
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
                    modifier = Modifier.testTag("schedule_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = Color.White
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.league_schedule_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.sp,
                        color = Color.White
                    )
                    Text(
                        text = "Season ${save.currentSeason} • ${results.size}/${fixtures.size} completed",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 11.sp,
                        color = BroadcastAmber
                    )
                }
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .background(BroadcastCyan.copy(alpha = 0.16f))
                        .padding(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = selectedFormat.shortLabel,
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                        color = BroadcastCyan
                    )
                }
            }

            // Format selector row
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                LEAGUE_FORMATS.forEach { fmt ->
                    val active = selectedFormat == fmt
                    val done = CareerActions.isFormatComplete(save, fmt)
                    val unlocked = CareerActions.isFormatUnlocked(save, fmt)
                    val tag = when {
                        done -> "DONE"
                        fmt == activeTournamentFmt -> "ACTIVE"
                        else -> "LOCKED"
                    }
                    FilterChip(
                        selected = active,
                        onClick = {
                            if (unlocked) selectedFormat = fmt
                            onChangeFormat(fmt)
                        },
                        leadingIcon = when {
                            done -> { { Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(14.dp)) } }
                            !unlocked -> { { Icon(Icons.Filled.Lock, contentDescription = null, tint = DarkMuted, modifier = Modifier.size(13.dp)) } }
                            else -> null
                        },
                        label = {
                            Text(
                                text = "${fmt.shortLabel} · $tag",
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp
                            )
                        },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastFuchsia.copy(alpha = 0.30f),
                            selectedLabelColor = BroadcastAmber,
                            containerColor = DarkBadgeBg,
                            labelColor = if (unlocked) Color.White else DarkMuted
                        ),
                        modifier = Modifier.testTag("schedule_format_${fmt.name}")
                    )
                }
            }

            // Filter row
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .padding(vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("ALL" to "All (${fixtures.size})", "UPCOMING" to "Upcoming", "RESULTS" to "Results (${results.size})").forEach { (key, label) ->
                    FilterChip(
                        selected = filterMode == key,
                        onClick = { filterMode = key },
                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.SemiBold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastCyan.copy(alpha = 0.24f),
                            selectedLabelColor = BroadcastCyan,
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("schedule_filter_$key")
                    )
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
                // Hero Sim Control Card
                if (nextFixture != null && nextFixture.teamAId.isNotBlank() && nextFixture.teamBId.isNotBlank()) {
                    item {
                        val rivalry = RivalryEngine.getMatchRivalryInfo(nextFixture.teamA, nextFixture.teamB)
                        BroadcastGlassCard(
                            cornerRadius = 16.dp,
                            borderColor = if (rivalry.isRivalry) BroadcastAmber.copy(alpha = 0.6f) else BroadcastFuchsia.copy(alpha = 0.45f)
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(
                                        Brush.horizontalGradient(
                                            listOf(
                                                BroadcastFuchsia.copy(alpha = 0.14f),
                                                Color.Transparent,
                                                BroadcastAmber.copy(alpha = 0.10f)
                                            )
                                        )
                                    )
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(
                                        imageVector = if (rivalry.isRivalry) Icons.Filled.LocalFireDepartment else Icons.Filled.CalendarMonth,
                                        contentDescription = null,
                                        tint = if (rivalry.isRivalry) BroadcastAmber else BroadcastCyan,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Text(
                                        text = if (rivalry.isRivalry) "NEXT UP • ${rivalry.title.uppercase()}" else "NEXT FIXTURE • MATCH ${nextFixture.matchNumber}",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 10.sp,
                                        letterSpacing = 0.8.sp,
                                        color = if (rivalry.isRivalry) BroadcastAmber else BroadcastCyan
                                    )
                                }
                                Text(
                                    text = "${nextFixture.teamA} vs ${nextFixture.teamB}",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 22.sp,
                                    color = Color.White
                                )
                                Text(
                                    text = "${nextFixture.date} • ${nextFixture.group} • ${rivalry.tagline}",
                                    fontSize = 11.sp,
                                    color = DarkMuted
                                )
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    if (isActiveTournament) {
                                        Button(
                                            onClick = onTakeMeToMyMatch,
                                            shape = RoundedCornerShape(10.dp),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = BroadcastEmerald,
                                                contentColor = Color(0xFF0F172A)
                                            ),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .testTag("schedule_take_me_button")
                                        ) {
                                            Icon(Icons.Filled.FastForward, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.size(6.dp))
                                            Text(
                                                text = "TAKE ME TO MY MATCH (AUTO-SIM AI)",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 15.sp
                                            )
                                        }
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Button(
                                            onClick = { onPlayLiveFixture(nextFixture) },
                                            enabled = isActiveTournament,
                                            shape = RoundedCornerShape(10.dp),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = BroadcastFuchsia,
                                                contentColor = Color.White
                                            ),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("schedule_play_live_button")
                                        ) {
                                            Icon(Icons.Filled.SportsCricket, contentDescription = null, modifier = Modifier.size(15.dp))
                                            Spacer(Modifier.size(4.dp))
                                            Text(
                                                text = "PLAY LIVE",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 13.sp
                                            )
                                        }
                                        Button(
                                            onClick = onSimulateNext,
                                            enabled = isActiveTournament,
                                            shape = RoundedCornerShape(10.dp),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = BroadcastAmber,
                                                contentColor = Color(0xFF0F172A)
                                            ),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("schedule_sim_next_button")
                                        ) {
                                            Icon(Icons.Filled.PlayArrow, contentDescription = null, modifier = Modifier.size(15.dp))
                                            Spacer(Modifier.size(3.dp))
                                            Text(
                                                text = "SIM 1",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 13.sp
                                            )
                                        }
                                        OutlinedButton(
                                            onClick = onSimulateRoundRobin,
                                            enabled = isActiveTournament,
                                            shape = RoundedCornerShape(10.dp),
                                            modifier = Modifier
                                                .weight(1f)
                                                .testTag("schedule_sim_stage_button")
                                        ) {
                                            Icon(Icons.Filled.FastForward, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(14.dp))
                                            Spacer(Modifier.size(3.dp))
                                            Text(
                                                text = "SEASON",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 13.sp,
                                                color = BroadcastCyan
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (displayedFixtures.isEmpty()) {
                    item {
                        BroadcastGlassCard(cornerRadius = 14.dp) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(28.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(Icons.Filled.CalendarMonth, contentDescription = null, tint = DarkMuted, modifier = Modifier.size(34.dp))
                                Text("No matches in this filter", color = Color.White, fontWeight = FontWeight.Bold)
                                Text("Try switching tabs or simulate the next fixture above.", fontSize = 12.sp, color = DarkMuted)
                            }
                        }
                    }
                }

                itemsIndexed(displayedFixtures, key = { idx, f -> "${selectedFormat.name}_${f.matchNumber}_$idx" }) { _, fixture ->
                    val res = resultsByNumber[fixture.matchNumber]
                    val isUserMatch = fixture.teamAId == save.userTeamId || fixture.teamBId == save.userTeamId
                    FixtureCard(
                        fixture = fixture,
                        result = res,
                        isUserMatch = isUserMatch,
                        canSim = isActiveTournament && res == null && fixture.teamAId.isNotBlank() && fixture.teamBId.isNotBlank(),
                        onPlayLiveClick = { onPlayLiveFixture(fixture) },
                        onSimClick = { onSimulateFixture(fixture) }
                    )
                }
            }
        }
    }
}

@Composable
private fun FixtureCard(
    fixture: MatchFixture,
    result: MatchResult?,
    isUserMatch: Boolean,
    canSim: Boolean,
    onPlayLiveClick: () -> Unit,
    onSimClick: () -> Unit
) {
    val teamAData = InitialData.getTeamById(fixture.teamAId)
    val teamBData = InitialData.getTeamById(fixture.teamBId)
    val isKo = fixture.group.contains("Semi", true) || fixture.group.contains("Final", true)
    val borderColor = when {
        result != null -> BroadcastEmerald.copy(alpha = 0.35f)
        isKo -> BroadcastAmber.copy(alpha = 0.55f)
        isUserMatch -> BroadcastFuchsia.copy(alpha = 0.55f)
        else -> BroadcastBorderSubtle
    }

    BroadcastGlassCard(cornerRadius = 12.dp, borderColor = borderColor) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = "#${fixture.matchNumber} • ${fixture.group.uppercase()}",
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp,
                        color = if (isKo) BroadcastAmber else DarkMuted
                    )
                    if (result?.rainAffected == true) {
                        Icon(Icons.Filled.WaterDrop, contentDescription = "Rain affected", tint = BroadcastCyan, modifier = Modifier.size(13.dp))
                    }
                    if (result?.isSuperOver == true) {
                        Icon(Icons.Filled.Bolt, contentDescription = "Super Over", tint = BroadcastAmber, modifier = Modifier.size(13.dp))
                    }
                }
                Text(
                    text = fixture.date,
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 10.sp,
                    color = BroadcastCyan
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    if (teamAData != null) BroadcastTeamShield(teamAData, size = 30.dp)
                    Text(
                        text = fixture.teamA,
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = if (result?.winnerId == fixture.teamAId) BroadcastEmerald else Color.White,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Text(
                    text = "VS",
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    color = BroadcastFuchsia,
                    modifier = Modifier.padding(horizontal = 6.dp)
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = fixture.teamB,
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = if (result?.winnerId == fixture.teamBId) BroadcastEmerald else Color.White,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (teamBData != null) BroadcastTeamShield(teamBData, size = 30.dp)
                }
            }

            if (result != null) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(DarkBadgeBg)
                        .padding(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = result.resultText,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (result.isAbandoned) BroadcastRose else BroadcastEmerald
                        )
                        if (result.summary.isNotBlank()) {
                            Text(
                                text = result.summary,
                                fontFamily = JetBrainsMonoFamily,
                                fontSize = 10.sp,
                                color = DarkMuted,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        result.manOfTheMatch?.let { motm ->
                            Text(
                                text = "POTM: ${motm.playerName} (${motm.summary})",
                                fontSize = 10.sp,
                                color = BroadcastAmber
                            )
                        }
                    }
                }
            } else if (canSim) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End)
                ) {
                    OutlinedButton(
                        onClick = onPlayLiveClick,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.testTag("schedule_live_${fixture.matchNumber}")
                    ) {
                        Icon(Icons.Filled.SportsCricket, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Play Live", fontSize = 11.sp, color = BroadcastEmerald, fontWeight = FontWeight.Bold)
                    }
                    OutlinedButton(
                        onClick = onSimClick,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.testTag("schedule_sim_${fixture.matchNumber}")
                    ) {
                        Icon(Icons.Filled.PlayArrow, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Sim Match", fontSize = 11.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
