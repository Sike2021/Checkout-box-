package com.example.ui.screens.match

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Analytics
import androidx.compose.material.icons.filled.FastForward
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import com.example.data.FieldingPresets
import com.example.data.InitialData
import com.example.engine.BattingIntent
import com.example.engine.BowlingLength
import com.example.engine.CoreUtils
import com.example.engine.LiveCommentaryItem
import com.example.engine.LiveMatchController
import com.example.engine.SimulationEngine
import com.example.model.MatchFixture
import com.example.model.MatchResult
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
import kotlinx.coroutines.delay

@Composable
fun LiveMatchScreen(
    save: CareerSaveData,
    fixture: MatchFixture,
    onMatchCompleted: (MatchResult) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var matchState by remember(fixture.matchNumber, save.currentFormat) {
        val tA = save.teams.firstOrNull { it.id == fixture.teamAId } ?: save.teams.first()
        val tB = save.teams.firstOrNull { it.id == fixture.teamBId } ?: save.teams.getOrElse(1) { tA }
        val xiA = SimulationEngine.resolveTeamXI(save, tA, save.currentFormat)
        val xiB = SimulationEngine.resolveTeamXI(save, tB, save.currentFormat)
        val ground = InitialData.GROUNDS.random()
        mutableStateOf(
            LiveMatchController.startMatch(
                fixture = fixture,
                format = save.currentFormat,
                season = save.currentSeason,
                teamA = tA,
                teamB = tB,
                xiA = xiA,
                xiB = xiB,
                groundName = ground.name,
                pitchType = ground.pitch
            )
        )
    }

    var showMatchCentre by remember { mutableStateOf(false) }
    var centreInitialTab by remember { mutableStateOf("SCORECARD") }
    var showPitchTelemetry by remember { mutableStateOf(false) }
    var showMomModal by remember { mutableStateOf(true) }
    var showDlsDialog by remember { mutableStateOf(false) }
    var stadiumViewMode by remember { mutableStateOf(StadiumViewMode.BROADCAST_2D) }
    var showWagonWheel by remember { mutableStateOf(true) }
    var lightPhase by remember { mutableStateOf(StadiumLightPhase.NIGHT) }
    var weather by remember { mutableStateOf(StadiumWeather.SUNNY) }
    var showArena by remember { mutableStateOf(true) }
    var isStadiumExpanded by remember { mutableStateOf(false) }
    var deliveryNonce by remember { mutableStateOf(0) }
    var lastDeliveryTrigger by remember { mutableStateOf<DeliveryTrigger?>(null) }

    LaunchedEffect(matchState.celebrationText) {
        if (matchState.celebrationText != null) {
            delay(1200)
            matchState = LiveMatchController.dismissCelebration(matchState)
        }
    }

    val finalResult = matchState.finalizedResult
    if (matchState.stage == "COMPLETED" && finalResult != null) {
        if (showMomModal && finalResult.manOfTheMatch != null) {
            MOMCeremonyModal(
                motm = finalResult.manOfTheMatch,
                resultText = finalResult.resultText,
                onContinue = { showMomModal = false }
            )
        } else {
            MatchResultScreen(
                result = finalResult,
                onDone = { onMatchCompleted(finalResult) }
            )
        }
        return
    }

    val isUserBatting = matchState.battingTeamId == save.userTeamId
    val ballsRemaining = (matchState.totalBalls - matchState.ballsBowled).coerceAtLeast(0)
    val runsNeeded = matchState.target?.let { (it - matchState.score).coerceAtLeast(0) } ?: 0
    val projScore = (matchState.score + matchState.crr * (ballsRemaining / 6.0)).toInt()

    val str = matchState.striker
    val nonStr = matchState.nonStriker
    val bwl = matchState.currentBowler
    val strCard = str?.let { matchState.battingCards[it.id] }
    val nonCard = nonStr?.let { matchState.battingCards[it.id] }
    val bwlCard = bwl?.let { matchState.bowlingCards[it.id] }

    Box(modifier = Modifier.fillMaxSize()) {
        BroadcastStudioBackdrop {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 12.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                // 1. LIVE BROADCAST SCOREBUG
                BroadcastGlassCard(
                    cornerRadius = 16.dp,
                    borderColor = BroadcastAmber.copy(alpha = 0.50f),
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .padding(top = 6.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Brush.horizontalGradient(listOf(BroadcastFuchsia.copy(alpha = 0.14f), Color.Transparent)))
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("live_back_button")) {
                                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        text = "${matchState.battingTeamName.uppercase()} ${matchState.score}/${matchState.wickets}",
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 26.sp,
                                        color = BroadcastAmber,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(5.dp))
                                            .background(BroadcastCyan.copy(alpha = 0.2f))
                                            .padding(horizontal = 6.dp, vertical = 2.dp)
                                    ) {
                                        Text(
                                            text = matchState.phaseLabel,
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 8.sp,
                                            color = BroadcastCyan
                                        )
                                    }
                                    if (matchState.isFreeHit) {
                                        Box(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(5.dp))
                                                .background(BroadcastFuchsia)
                                                .padding(horizontal = 5.dp, vertical = 2.dp)
                                        ) {
                                            Text(
                                                text = "FREE HIT",
                                                fontFamily = JetBrainsMonoFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 7.5.sp,
                                                color = Color.White
                                            )
                                        }
                                    }
                                    if (matchState.isDlsActive) {
                                        Box(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(5.dp))
                                                .background(BroadcastCyan)
                                                .padding(horizontal = 5.dp, vertical = 2.dp)
                                        ) {
                                            Text(
                                                text = "DLS",
                                                fontFamily = JetBrainsMonoFamily,
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 7.5.sp,
                                                color = Color(0xFF0F172A)
                                            )
                                        }
                                    }
                                }
                                Text(
                                    text = "${CoreUtils.formatOvers(matchState.ballsBowled)}/${matchState.oversLimit} ov • CRR ${matchState.crr} • P'ship ${matchState.currentPartnershipRuns}(${matchState.currentPartnershipBalls})",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 10.sp,
                                    color = Color.White.copy(alpha = 0.9f),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(DarkBadgeBg)
                                    .border(1.dp, BroadcastEmerald.copy(alpha = 0.45f), RoundedCornerShape(6.dp))
                                    .padding(horizontal = 8.dp, vertical = 4.dp)
                            ) {
                                Text(
                                    text = "DRS ${matchState.userDrsRemaining}",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = BroadcastEmerald
                                )
                            }
                        }

                        // Target / Projected Strip
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(DarkBadgeBg)
                                .padding(horizontal = 10.dp, vertical = 5.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = when {
                                    matchState.target != null && matchState.isDlsActive ->
                                        "DLS TARGET ${matchState.target} • NEED $runsNeeded OFF ${ballsRemaining}B • PAR ${matchState.dlsParScore ?: 0}"
                                    matchState.target != null ->
                                        "TARGET ${matchState.target} • NEED $runsNeeded OFF ${ballsRemaining}B"
                                    matchState.isDlsActive ->
                                        "DLS SHORTENED: ${matchState.oversLimit} OV/SIDE • ${matchState.groundName}"
                                    else -> "${matchState.format.shortLabel} • ${matchState.groundName}"
                                },
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 9.5.sp,
                                color = if (matchState.isDlsActive) BroadcastCyan else if (matchState.target != null) BroadcastAmber else BroadcastCyan,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                            Text(
                                text = matchState.target?.let { "RRR ${matchState.rrr}" } ?: "PROJ $projScore",
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                color = BroadcastEmerald
                            )
                        }

                        // Win Probability Bar
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(horizontal = 2.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text("WIN ${matchState.winProbBatting}%", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastEmerald)
                            LinearProgressIndicator(
                                progress = { matchState.winProbBatting / 100f },
                                color = BroadcastEmerald,
                                trackColor = BroadcastFuchsia.copy(alpha = 0.45f),
                                modifier = Modifier.weight(1f).height(6.dp).clip(RoundedCornerShape(3.dp))
                            )
                            Text("${100 - matchState.winProbBatting}%", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastFuchsia)
                        }

                        // Recent Balls Ticker
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("THIS SPELL:", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
                            matchState.recentBalls.forEach { b ->
                                val col = when (b) {
                                    "W" -> BroadcastRose
                                    "6" -> BroadcastAmber
                                    "4" -> BroadcastCyan
                                    "wd", "nb" -> BroadcastFuchsia
                                    else -> Color(0xFF334155)
                                }
                                Box(
                                    modifier = Modifier
                                        .size(24.dp)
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

                // 1B. INTERACTIVE 3D / 2D LIVE STADIUM ARENA
                if (showArena) {
                    val batTeam = if (matchState.battingTeamId == matchState.teamA.id) matchState.teamA else matchState.teamB
                    val bowlTeam = if (matchState.battingTeamId == matchState.teamA.id) matchState.teamB else matchState.teamA
                    val parseHex: (String, Color) -> Color = { hex, fallback ->
                        runCatching { Color(android.graphics.Color.parseColor(hex)) }.getOrDefault(fallback)
                    }
                    val batPrimary = parseHex(batTeam.primaryColor, Color(0xFF0D9488))
                    val batTrousers = parseHex(batTeam.secondaryColor, Color(0xFF064E3B))
                    val fldPrimary = parseHex(bowlTeam.primaryColor, Color(0xFFE11D48))
                    val fldTrousers = parseHex(bowlTeam.secondaryColor, Color(0xFF1E293B))

                    StadiumCanvas(
                        groundName = matchState.groundName,
                        activeFieldPreset = matchState.activeFieldPreset,
                        wagonShots = matchState.wagonShots,
                        lastShot = matchState.lastShot,
                        lastShotName = matchState.lastShotName,
                        spriteAction = matchState.spriteAction,
                        umpireSignal = matchState.umpireSignal,
                        isFreeHit = matchState.isFreeHit,
                        isDlsActive = matchState.isDlsActive,
                        isHomeBatting = isUserBatting,
                        showWagonWheel = showWagonWheel,
                        phaseLabel = matchState.phaseLabel,
                        lastSpeedKph = matchState.lastSpeedKph,
                        lastEventBadge = matchState.lastEventBadge,
                        viewMode = stadiumViewMode,
                        lightPhase = lightPhase,
                        weather = weather,
                        dewFactorPct = matchState.dewFactorPct,
                        pitchWearPct = matchState.pitchWearPct,
                        onChangeViewMode = { stadiumViewMode = it },
                        onToggleWagonWheel = { showWagonWheel = !showWagonWheel },
                        onCycleLightPhase = {
                            val vals = StadiumLightPhase.entries
                            lightPhase = vals[(lightPhase.ordinal + 1) % vals.size]
                        },
                        onCycleWeather = {
                            val vals = StadiumWeather.entries
                            weather = vals[(weather.ordinal + 1) % vals.size]
                        },
                        deliveryTrigger = lastDeliveryTrigger,
                        battingKitPrimary = batPrimary,
                        battingKitTrousers = batTrousers,
                        fieldingKitPrimary = fldPrimary,
                        fieldingKitTrousers = fldTrousers,
                        strikerName = str?.name ?: "STRIKER",
                        bowlerName = bwl?.name ?: "BOWLER",
                        isExpanded = isStadiumExpanded,
                        onToggleExpand = { isStadiumExpanded = !isStadiumExpanded },
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = 720.dp)
                            .height(if (isStadiumExpanded) 396.dp else 264.dp)
                    )
                }

                // 2. LAST BALL BROADCAST FEEDBACK BANNER
                val latestBall = matchState.commentary.firstOrNull()
                if (latestBall != null) {
                    val eventAccent = when (matchState.lastEventBadge) {
                        "W" -> BroadcastRose
                        "6" -> BroadcastAmber
                        "4" -> BroadcastCyan
                        "WD" -> BroadcastFuchsia
                        else -> BroadcastEmerald
                    }
                    BroadcastGlassCard(
                        cornerRadius = 12.dp,
                        borderColor = eventAccent.copy(alpha = 0.55f),
                        modifier = Modifier.fillMaxWidth().widthIn(max = 720.dp)
                    ) {
                        Box(modifier = Modifier.fillMaxWidth()) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(44.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(eventAccent),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = if (matchState.lastEventBadge.isBlank()) "•" else matchState.lastEventBadge,
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 22.sp,
                                        color = if (eventAccent == BroadcastRose) Color.White else Color(0xFF0F172A)
                                    )
                                }
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Text(
                                            text = "OV ${latestBall.overLabel}",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 10.sp,
                                            color = eventAccent
                                        )
                                        if (matchState.lastSpeedKph > 0) {
                                            Text(
                                                text = "${matchState.lastSpeedKph} KPH",
                                                fontFamily = JetBrainsMonoFamily,
                                                fontSize = 10.sp,
                                                color = BroadcastCyan
                                            )
                                        }
                                        if (matchState.lastShotName.isNotBlank()) {
                                            Text(
                                                text = matchState.lastShotName.uppercase(),
                                                fontFamily = JetBrainsMonoFamily,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 9.sp,
                                                color = BroadcastAmber
                                            )
                                        }
                                        matchState.lastShot?.zoneLabel?.let { zone ->
                                            Text(
                                                text = zone.uppercase(),
                                                fontFamily = JetBrainsMonoFamily,
                                                fontSize = 9.sp,
                                                color = DarkMuted
                                            )
                                        }
                                    }
                                    Text(
                                        text = latestBall.text,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = Color.White,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                            androidx.compose.animation.AnimatedVisibility(
                                visible = matchState.celebrationText != null,
                                enter = fadeIn(),
                                exit = fadeOut(),
                                modifier = Modifier.align(Alignment.TopEnd).padding(6.dp)
                            ) {
                                MatchCelebrationBanner(matchState.celebrationText.orEmpty())
                            }
                        }
                    }
                }

                // 3. LIVE CREASE MATCHUP + EXPANDABLE PITCH TELEMETRY
                BroadcastGlassCard(
                    cornerRadius = 12.dp,
                    borderColor = BroadcastBorderSubtle,
                    modifier = Modifier.fillMaxWidth().widthIn(max = 720.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 9.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                val strSr = if ((strCard?.balls ?: 0) > 0) ((strCard!!.runs * 100) / strCard.balls) else 0
                                val nonSr = if ((nonCard?.balls ?: 0) > 0) ((nonCard!!.runs * 100) / nonCard.balls) else 0
                                Text(
                                    text = "★ ${str?.name ?: "-"}  ${strCard?.runs ?: 0}(${strCard?.balls ?: 0})  SR $strSr",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = BroadcastAmber,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "   ${nonStr?.name ?: "-"}  ${nonCard?.runs ?: 0}(${nonCard?.balls ?: 0})  SR $nonSr",
                                    fontSize = 11.sp,
                                    color = DarkMuted,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                val bwlEcon = if ((bwlCard?.ballsBowled ?: 0) > 0) String.format("%.1f", bwlCard!!.runsConceded / (bwlCard.ballsBowled / 6.0)) else "0.0"
                                Text(
                                    text = "${bwl?.name ?: "-"} (${bwl?.role?.code ?: "BWL"})",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = BroadcastCyan,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "${bwlCard?.wickets ?: 0}/${bwlCard?.runsConceded ?: 0} (${CoreUtils.formatOvers(bwlCard?.ballsBowled ?: 0)}) • EC $bwlEcon",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 10.sp,
                                    color = BroadcastEmerald
                                )
                            }
                        }

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(6.dp))
                                .background(DarkBadgeBg)
                                .clickable { showPitchTelemetry = !showPitchTelemetry }
                                .padding(horizontal = 8.dp, vertical = 5.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "${matchState.pitchType} • Wear ${matchState.pitchWearPct}% • Dew ${matchState.dewFactorPct}%",
                                fontFamily = JetBrainsMonoFamily,
                                fontSize = 9.sp,
                                color = DarkMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                            Icon(
                                imageVector = if (showPitchTelemetry) Icons.Filled.KeyboardArrowUp else Icons.Filled.KeyboardArrowDown,
                                contentDescription = "Toggle pitch telemetry",
                                tint = BroadcastCyan,
                                modifier = Modifier.size(16.dp)
                            )
                        }

                        if (showPitchTelemetry) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                PitchTelemetryMeter("Bounce", matchState.paceBounceRating, BroadcastAmber, Modifier.weight(1f))
                                PitchTelemetryMeter("Seam", matchState.seamSwingRating, BroadcastEmerald, Modifier.weight(1f))
                                PitchTelemetryMeter("Spin", matchState.spinTurnRating, BroadcastFuchsia, Modifier.weight(1f))
                                PitchTelemetryMeter("Bat Ease", matchState.battingEaseRating, BroadcastCyan, Modifier.weight(1f))
                            }
                        }
                    }
                }

                // 4. INLINE TEMPO / FIELD / DELIVERY CONTROLS
                if (matchState.stage != "INNINGS_BREAK") {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = 720.dp)
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (isUserBatting) {
                            Text("TEMPO:", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastAmber)
                            BattingIntent.entries.forEach { intent ->
                                FilterChip(
                                    selected = matchState.battingIntent == intent,
                                    onClick = { matchState = LiveMatchController.setBattingIntent(matchState, intent) },
                                    label = { Text(intent.label, fontSize = 10.sp, fontWeight = FontWeight.Bold) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BroadcastAmber.copy(alpha = 0.25f),
                                        selectedLabelColor = BroadcastAmber,
                                        containerColor = DarkBadgeBg,
                                        labelColor = DarkMuted
                                    ),
                                    modifier = Modifier.testTag("quick_intent_${intent.name}")
                                )
                            }
                        } else {
                            Text("LENGTH:", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastCyan)
                            BowlingLength.entries.forEach { len ->
                                FilterChip(
                                    selected = matchState.bowlingLength == len,
                                    onClick = { matchState = LiveMatchController.setBowlingTactics(matchState, len, matchState.bowlingLine) },
                                    label = { Text(len.label, fontSize = 10.sp, fontWeight = FontWeight.Bold) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BroadcastCyan.copy(alpha = 0.25f),
                                        selectedLabelColor = BroadcastCyan,
                                        containerColor = DarkBadgeBg,
                                        labelColor = DarkMuted
                                    ),
                                    modifier = Modifier.testTag("quick_len_${len.name}")
                                )
                            }
                            FieldingPresets.ALL.take(3).forEach { preset ->
                                FilterChip(
                                    selected = matchState.activeFieldPreset.id == preset.id,
                                    onClick = { matchState = LiveMatchController.setFieldPreset(matchState, preset) },
                                    label = { Text(preset.shortLabel, fontSize = 10.sp, fontWeight = FontWeight.Bold) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = BroadcastEmerald.copy(alpha = 0.25f),
                                        selectedLabelColor = BroadcastEmerald,
                                        containerColor = DarkBadgeBg,
                                        labelColor = DarkMuted
                                    )
                                )
                            }
                        }
                    }
                }

                // 5. ACTION CONTROLS
                if (matchState.stage == "INNINGS_BREAK") {
                    Button(
                        onClick = { matchState = LiveMatchController.startSecondInnings(matchState) },
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                        modifier = Modifier.fillMaxWidth().widthIn(max = 720.dp).testTag("live_start_chase_button")
                    ) {
                        Icon(Icons.Filled.PlayArrow, contentDescription = null)
                        Spacer(Modifier.size(6.dp))
                        Text("START 2ND INNINGS (TARGET ${(matchState.firstInnings?.score ?: 0) + 1})", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                    }
                } else {
                    Column(
                        modifier = Modifier.fillMaxWidth().widthIn(max = 720.dp),
                        verticalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Button(
                                onClick = {
                                    val next = LiveMatchController.bowlNextBall(matchState)
                                    matchState = next
                                    val badge = next.lastEventBadge.uppercase()
                                    val runs = when (badge) {
                                        "6" -> 6
                                        "4" -> 4
                                        "3" -> 3
                                        "2" -> 2
                                        "1" -> 1
                                        else -> 0
                                    }
                                    val isWkt = badge == "W"
                                    val isWd = badge == "WD"
                                    val isNb = badge == "NB"
                                    deliveryNonce++
                                    lastDeliveryTrigger = DeliveryTrigger(
                                        nonce = deliveryNonce,
                                        runs = runs,
                                        isWicket = isWkt,
                                        isWide = isWd,
                                        isNoBall = isNb,
                                        shotAngleRad = next.lastShot?.let { it.angleDeg * (Math.PI.toFloat() / 180f) } ?: (0.4f + (deliveryNonce % 5) * 0.65f),
                                        shotName = next.lastShotName.ifBlank { if (isWkt) "Dismissed" else "Stroke" },
                                        dismissalType = next.commentary.firstOrNull()?.text ?: "",
                                        umpireSignal = next.umpireSignal,
                                        speedKph = next.lastSpeedKph.takeIf { it > 0 } ?: 134
                                    )
                                },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                modifier = Modifier.weight(1.4f).testTag("live_bowl_button")
                            ) {
                                Icon(Icons.Filled.SportsCricket, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("PLAY BALL", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                            }
                            OutlinedButton(
                                onClick = { matchState = LiveMatchController.playOver(matchState) },
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(0.95f).testTag("live_over_button")
                            ) {
                                Text("OVER", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = BroadcastCyan)
                            }
                            OutlinedButton(
                                onClick = { matchState = LiveMatchController.simulateCurrentInnings(matchState) },
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(0.95f).testTag("live_sim_inn_button")
                            ) {
                                Icon(Icons.Filled.FastForward, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(14.dp))
                                Text("INN", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = BroadcastEmerald)
                            }
                            OutlinedButton(
                                onClick = { matchState = LiveMatchController.simulateEntireMatch(matchState) },
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f).testTag("live_sim_match_button")
                            ) {
                                Text("MATCH", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = Color.White)
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            OutlinedButton(
                                onClick = {
                                    centreInitialTab = "TACTICS"
                                    showMatchCentre = true
                                },
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.weight(1f).testTag("live_tactics_button")
                            ) {
                                Icon(Icons.Filled.Tune, contentDescription = null, tint = BroadcastFuchsia, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.size(3.dp))
                                Text("Tactics", fontSize = 11.sp, color = BroadcastFuchsia)
                            }
                            OutlinedButton(
                                onClick = {
                                    centreInitialTab = "SCORECARD"
                                    showMatchCentre = true
                                },
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.weight(1.1f).testTag("live_match_centre_button")
                            ) {
                                Icon(Icons.Filled.Analytics, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.size(3.dp))
                                Text("Centre", fontSize = 11.sp, color = BroadcastCyan)
                            }
                            OutlinedButton(
                                onClick = {
                                    matchState = LiveMatchController.triggerDrsReview(
                                        matchState,
                                        if (matchState.lastWicketPendingReview) matchState.battingTeamName else matchState.bowlingTeamName
                                    )
                                },
                                enabled = matchState.userDrsRemaining > 0,
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.weight(0.85f).testTag("live_drs_button")
                            ) {
                                Icon(Icons.Filled.Replay, contentDescription = null, tint = if (matchState.lastWicketPendingReview || matchState.lastAppealNotOut) BroadcastRose else BroadcastAmber, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.size(2.dp))
                                Text("DRS", fontSize = 10.sp, color = if (matchState.lastWicketPendingReview || matchState.lastAppealNotOut) BroadcastRose else BroadcastAmber)
                            }
                            OutlinedButton(
                                onClick = { showDlsDialog = true },
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.weight(0.85f).testTag("live_dls_button")
                            ) {
                                Text("DLS", fontSize = 10.sp, color = BroadcastCyan)
                            }
                            OutlinedButton(
                                onClick = { showArena = !showArena },
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.weight(0.85f).testTag("live_toggle_arena_button")
                            ) {
                                Text(if (showArena) "Hide" else "3D", fontSize = 10.sp, color = BroadcastEmerald)
                            }
                        }
                    }
                }

                // 6. FULL LIVE COMMENTARY FEED
                LazyColumn(
                    modifier = Modifier.fillMaxWidth().widthIn(max = 720.dp).weight(1f),
                    verticalArrangement = Arrangement.spacedBy(5.dp)
                ) {
                    items(matchState.commentary, key = { it.id }) { item ->
                        CommentaryRowCard(item)
                    }
                }
            }
        }

        if (matchState.stage == "WALKOUT") {
            BroadcastWalkoutOverlay(
                state = matchState,
                onEnterArena = { matchState = LiveMatchController.enterLiveArena(matchState) },
                onFastSimMatch = { matchState = LiveMatchController.simulateEntireMatch(matchState) }
            )
        }

        if (showMatchCentre) {
            LiveMatchCentreOverlay(
                state = matchState,
                initialTab = centreInitialTab,
                onSelectFieldPreset = { matchState = LiveMatchController.setFieldPreset(matchState, it) },
                onSelectBattingIntent = { matchState = LiveMatchController.setBattingIntent(matchState, it) },
                onSelectBowlingTactics = { len, line -> matchState = LiveMatchController.setBowlingTactics(matchState, len, line) },
                onSelectBowler = { matchState = LiveMatchController.selectBowler(matchState, it) },
                onToggleExploit = { matchState = LiveMatchController.toggleExploitWeakness(matchState, it) },
                onClose = { showMatchCentre = false }
            )
        }

        matchState.activeDrs?.let { review ->
            DRSOverlay(
                review = review,
                onContinue = { matchState = LiveMatchController.resolveDrsOverlay(matchState) }
            )
        }

        if (showDlsDialog) {
            RainDlsDialog(
                oversLimit = matchState.oversLimit,
                originalOvers = matchState.originalOversLimit,
                isDlsActive = matchState.isDlsActive,
                dlsParScore = matchState.dlsParScore,
                target = matchState.target,
                inningsNumber = matchState.inningsNumber,
                onReduceOvers = { lost ->
                    matchState = LiveMatchController.triggerRainDelayDls(matchState, lost)
                    weather = StadiumWeather.RAIN
                    showDlsDialog = false
                },
                onCallResultDls = {
                    matchState = LiveMatchController.finalizeDlsNow(matchState)
                    weather = StadiumWeather.RAIN
                    showDlsDialog = false
                },
                onClearRain = {
                    weather = StadiumWeather.SUNNY
                    showDlsDialog = false
                },
                onDismiss = { showDlsDialog = false }
            )
        }
    }
}

@Composable
private fun RainDlsDialog(
    oversLimit: Int,
    originalOvers: Int,
    isDlsActive: Boolean,
    dlsParScore: Int?,
    target: Int?,
    inningsNumber: Int,
    onReduceOvers: (Int) -> Unit,
    onCallResultDls: () -> Unit,
    onClearRain: () -> Unit,
    onDismiss: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xD9050814))
            .clickable(onClick = onDismiss)
            .padding(20.dp),
        contentAlignment = Alignment.Center
    ) {
        BroadcastGlassCard(
            cornerRadius = 18.dp,
            borderColor = BroadcastCyan.copy(alpha = 0.7f),
            modifier = Modifier
                .fillMaxWidth()
                .widthIn(max = 420.dp)
                .clickable(enabled = false, onClick = {})
        ) {
            Column(
                modifier = Modifier.fillMaxWidth().padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    "RAIN DELAY & DLS METHOD",
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 22.sp,
                    color = BroadcastCyan
                )
                Text(
                    text = if (isDlsActive && inningsNumber == 2) {
                        "Overs: $oversLimit/$originalOvers • Revised Target: ${target ?: "-"} • Live Par: ${dlsParScore ?: 0}"
                    } else {
                        "Current match length: $oversLimit overs/side (original $originalOvers)"
                    },
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 10.sp,
                    color = BroadcastAmber
                )
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(2, 4, 6).forEach { lost ->
                        Button(
                            onClick = { onReduceOvers(lost) },
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastCyan, contentColor = Color(0xFF0F172A)),
                            modifier = Modifier.weight(1f).testTag("dls_reduce_$lost")
                        ) {
                            Text("-$lost OV", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                        }
                    }
                }
                OutlinedButton(
                    onClick = onCallResultDls,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().testTag("dls_call_result")
                ) {
                    Text(
                        if (inningsNumber == 2) "CALL RAIN RESULT (DLS PAR)" else "ABANDON (NO RESULT)",
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                        color = BroadcastRose
                    )
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = onClearRain,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("CLEAR RAIN", fontSize = 11.sp, color = BroadcastEmerald)
                    }
                    OutlinedButton(
                        onClick = onDismiss,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("CLOSE", fontSize = 11.sp, color = Color.White)
                    }
                }
            }
        }
    }
}

@Composable
internal fun CommentaryRowCard(item: LiveCommentaryItem) {
    val badgeCol = when (item.badge) {
        "W" -> BroadcastRose
        "6" -> BroadcastAmber
        "4" -> BroadcastCyan
        "WD", "NB" -> BroadcastFuchsia
        "DLS" -> BroadcastCyan
        "INFO" -> BroadcastEmerald
        else -> Color(0xFF334155)
    }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(8.dp))
            .background(DarkBadgeBg)
            .padding(horizontal = 10.dp, vertical = 7.dp),
        verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(item.overLabel, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(4.dp))
                    .background(badgeCol)
                    .padding(horizontal = 6.dp, vertical = 1.dp)
            ) {
                Text(
                    text = item.badge,
                    fontFamily = JetBrainsMonoFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 9.sp,
                    color = if (item.badge == "6" || item.badge == "4" || item.badge == "INFO" || item.badge == "DLS") Color(0xFF0F172A) else Color.White
                )
            }
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            if (item.shotName.isNotBlank()) {
                Text(
                    text = "${item.shotName.uppercase()}${if (item.speedKph > 0) " • ${item.speedKph} KPH" else ""}",
                    fontFamily = JetBrainsMonoFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 8.5.sp,
                    color = BroadcastAmber
                )
            }
            Text(
                text = item.text,
                fontSize = 11.sp,
                color = Color.White,
                lineHeight = 15.sp
            )
        }
    }
}

@Composable
private fun PitchTelemetryMeter(
    label: String,
    value: Int,
    color: Color,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 8.sp, color = DarkMuted)
            Text("$value", fontFamily = JetBrainsMonoFamily, fontSize = 8.sp, fontWeight = FontWeight.Bold, color = color)
        }
        LinearProgressIndicator(
            progress = { (value / 100f).coerceIn(0f, 1f) },
            color = color,
            trackColor = Color(0xFF1E293B),
            modifier = Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(2.dp))
        )
    }
}
