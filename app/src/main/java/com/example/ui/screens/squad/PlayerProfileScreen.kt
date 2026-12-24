package com.example.ui.screens.squad

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.Edit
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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.engine.CoreUtils
import com.example.model.Format
import com.example.model.Player
import com.example.model.PlayerStats
import com.example.model.TeamKit
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.RolePill
import com.example.ui.components.SectionHeading
import com.example.ui.components.SkillMeterBar
import com.example.ui.components.TagBadge
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import kotlin.math.abs

import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.LinearProgressIndicator
import com.example.data.CareerSaveData
import com.example.engine.MarketRules
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastGold
import com.example.ui.theme.BroadcastRose

@Composable
fun PlayerProfileScreen(
    player: Player,
    teamKit: TeamKit?,
    save: CareerSaveData? = null,
    onEditPlayer: (Player) -> Unit,
    onComparePlayer: (Player) -> Unit,
    onDirectSignPlayer: (Player) -> Unit = {},
    onOpenAwardsRecords: () -> Unit = {},
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val userTeam = remember(save?.teams, save?.userTeamId) {
        save?.teams?.firstOrNull { it.id == save.userTeamId }
    }
    val isOnUserTeam = remember(userTeam, player.id) {
        userTeam?.squad?.any { it.id == player.id } == true
    }
    val ovr = remember(player) { MarketRules.getPlayerOvr(player) }

    var selectedTab by remember { mutableStateOf("SUMMARY") }
    val stats: PlayerStats = remember(player, selectedTab) {
        if (selectedTab == "SUMMARY") {
            CoreUtils.aggregateStats(player, listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD))
        } else {
            val fmt = Format.entries.firstOrNull { it.name == selectedTab } ?: Format.T20
            player.stats[fmt] ?: PlayerStats()
        }
    }
    val careerTotals = remember(player) {
        CoreUtils.aggregateStats(player, listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD))
    }
    val unlockedAchievements = remember(player, careerTotals, ovr) {
        buildList {
            if (ovr >= 85) add("Marquee Superstar" to BroadcastGold)
            if (careerTotals.hundreds > 0) add("${careerTotals.hundreds}× Centurion" to BroadcastAmber)
            if (careerTotals.fifties >= 3) add("${careerTotals.fifties}× Fifty Maker" to BroadcastCyan)
            if (careerTotals.sixes >= 20) add("Power Hitter (${careerTotals.sixes}×6)" to BroadcastFuchsia)
            if (careerTotals.runs >= 1000) add("1000+ Run Club" to BroadcastEmerald)
            if (careerTotals.wickets >= 25) add("Strike Bowler (${careerTotals.wickets}W)" to BroadcastFuchsia)
            if (careerTotals.fiveWicketHauls > 0) add("${careerTotals.fiveWicketHauls}× Five-For Ace" to BroadcastRose)
            if (careerTotals.manOfTheMatchAwards > 0) add("${careerTotals.manOfTheMatchAwards}× POTM Winner" to BroadcastGold)
            if (careerTotals.catches + careerTotals.runOuts >= 10) add("Safe Hands (${careerTotals.catches + careerTotals.runOuts} dis)" to BroadcastCyan)
            if (careerTotals.matches >= 25) add("Ironman (${careerTotals.matches} M)" to BroadcastEmerald)
            if (isEmpty()) add("Rising Prospect" to BroadcastCyan)
        }
    }

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier.fillMaxWidth().widthIn(max = 680.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("profile_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Text(
                    text = stringResource(R.string.profile_title).uppercase(),
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 24.sp,
                    letterSpacing = 1.2.sp,
                    color = Color.White
                )
                IconButton(onClick = { onEditPlayer(player) }, modifier = Modifier.testTag("profile_edit_icon_button")) {
                    Icon(Icons.Filled.Edit, contentDescription = "Edit player", tint = BroadcastEmerald)
                }
            }

            Spacer(Modifier.height(6.dp))

            LazyColumn(
                modifier = Modifier.fillMaxWidth().weight(1f).widthIn(max = 680.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(bottom = 28.dp)
            ) {
                // Hero Card
                item {
                    BroadcastGlassCard(cornerRadius = 18.dp, borderColor = BroadcastFuchsia.copy(alpha = 0.5f)) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(14.dp)
                            ) {
                                PlayerAvatar(
                                    player = player,
                                    size = 90.dp,
                                    cornerRadius = 16.dp,
                                    kit = teamKit,
                                    borderColor = BroadcastAmber,
                                    borderWidth = 2.dp
                                )
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text(
                                        text = player.name.uppercase(),
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 28.sp,
                                        color = Color.White
                                    )
                                    Text(
                                        text = "${player.nationality} · Age ${player.age} · ${player.teamName ?: "Free Agent"}",
                                        fontSize = 12.sp,
                                        color = DarkMuted
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        RolePill(player.role)
                                        TagBadge(CoreUtils.getBattingStyleLabel(player.style).uppercase(), BroadcastEmerald)
                                        if (player.isForeign) TagBadge("OVERSEAS", Color(0xFFF43F5E))
                                    }
                                    if (player.jerseyNumber != null) {
                                        Text(
                                            text = "JERSEY #${player.jerseyNumber} · ${player.battingHand}HB / ${player.bowlingHand}HB",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 10.sp,
                                            color = BroadcastAmber
                                        )
                                    }
                                }
                            }

                            Spacer(Modifier.height(14.dp))

                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { onEditPlayer(player) },
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald),
                                    modifier = Modifier.weight(1f).testTag("profile_edit_button")
                                ) {
                                    Icon(Icons.Filled.Edit, contentDescription = null, tint = Color(0xFF052E16), modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("EDIT & PHOTO", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, color = Color(0xFF052E16))
                                }
                                OutlinedButton(
                                    onClick = { onComparePlayer(player) },
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.6f)),
                                    modifier = Modifier.weight(1f).testTag("profile_compare_button")
                                ) {
                                    Icon(Icons.Filled.CompareArrows, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("COMPARE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, color = BroadcastAmber)
                                }
                            }
                            if (save != null && !isOnUserTeam) {
                                Spacer(Modifier.height(8.dp))
                                Button(
                                    onClick = { onDirectSignPlayer(player) },
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                    modifier = Modifier.fillMaxWidth().testTag("profile_direct_sign_button")
                                ) {
                                    Icon(Icons.Filled.Handshake, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text(
                                        text = if (player.teamName.isNullOrBlank()) "DIRECT SIGN FREE AGENT" else "PITCH DIRECT OFFER",
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 15.sp
                                    )
                                }
                            }
                        }
                    }
                }

                // Skill Ratings
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            SectionHeading("Attributes & Condition")
                            SkillMeterBar("Batting Skill", player.battingSkill, Color(0xFF38BDF8))
                            SkillMeterBar("Bowling / Keeping", player.secondarySkill, BroadcastFuchsia)
                            SkillMeterBar("Current Form", player.form, BroadcastEmerald)
                            SkillMeterBar("Potential", player.potential, BroadcastAmber)
                            SkillMeterBar("Fitness", player.fitness, Color(0xFF22C55E))
                        }
                    }
                }

                // Format Tabs
                item {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        listOf("SUMMARY" to "All Formats", "T10" to "T10", "T20" to "T20", "ODI" to "ODI", "SHIELD" to "FC").forEach { (id, label) ->
                            FilterChip(
                                selected = selectedTab == id,
                                onClick = { selectedTab = id },
                                label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = BroadcastAmber,
                                    selectedLabelColor = Color.Black
                                )
                            )
                        }
                    }
                }

                // Career Stats Grid
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            SectionHeading("Batting Career ($selectedTab)", Color(0xFF38BDF8))
                            StatGridRow("MATCHES", "${stats.matches}", "RUNS", "${stats.runs}", "HS", "${stats.highestScore}")
                            StatGridRow("AVG", "%.1f".format(stats.average), "SR", "%.1f".format(stats.strikeRate), "100 / 50", "${stats.hundreds}/${stats.fifties}")
                            StatGridRow("FOURS", "${stats.fours}", "SIXES", "${stats.sixes}", "MOM", "${stats.manOfTheMatchAwards}")

                            Spacer(Modifier.height(6.dp))
                            SectionHeading("Bowling & Fielding", BroadcastFuchsia)
                            StatGridRow("WICKETS", "${stats.wickets}", "AVG", "%.1f".format(stats.bowlingAverage), "ECON", "%.2f".format(stats.economy))
                            StatGridRow("BEST", stats.bestBowling, "3W / 5W", "${stats.threeWicketHauls}/${stats.fiveWicketHauls}", "CATCHES", "${stats.catches}")
                        }
                    }
                }

                // Contract, Value & Traits Card
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastCyan.copy(alpha = 0.45f)) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            SectionHeading("Contract & Market Profile", BroadcastCyan)
                            StatGridRow(
                                "OVR", "$ovr",
                                "VALUE", MarketRules.formatPKR(maxOf(player.marketValue, MarketRules.getPlayerMarketPrice(player))),
                                "CONTRACT", if (player.contractPrice > 0) MarketRules.formatPKR(player.contractPrice) else "Open"
                            )
                            StatGridRow(
                                "MORALE", "${player.happiness}%",
                                "BENCHED", "${player.benchedMatches}",
                                "STATUS", if (player.injury != null) "INJURED" else if (isOnUserTeam) "YOUR XI" else "AVAILABLE"
                            )
                            val traits = buildList {
                                if (player.isOpener) add("Opener")
                                if (player.isFinisher) add("Finisher")
                                if (player.isPowerHitter) add("Power Hitter")
                                if (player.isPowerplayBowler) add("PP Bowler")
                                if (player.isDeathBowler) add("Death Specialist")
                                if (player.isEmerging) add("Emerging")
                                addAll(player.badges.take(4))
                            }
                            if (traits.isNotEmpty()) {
                                Row(
                                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    traits.forEach { TagBadge(it.uppercase(), BroadcastAmber) }
                                }
                            }
                        }
                    }
                }

                // Records & Achievements Card
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastGold.copy(alpha = 0.5f)) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                SectionHeading("Records & Achievements", BroadcastGold)
                                if (save != null) {
                                    OutlinedButton(
                                        onClick = onOpenAwardsRecords,
                                        shape = RoundedCornerShape(8.dp),
                                        border = BorderStroke(1.dp, BroadcastGold.copy(alpha = 0.55f)),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                    ) {
                                        Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = BroadcastGold, modifier = Modifier.size(14.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("ALL RECORDS", fontSize = 10.sp, color = BroadcastGold, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                            StatGridRow(
                                "CAREER R", "${careerTotals.runs}",
                                "CAREER W", "${careerTotals.wickets}",
                                "POTM", "${careerTotals.manOfTheMatchAwards}"
                            )
                            StatGridRow(
                                "FAST 50", if (careerTotals.fastestFifty > 0) "${careerTotals.fastestFifty}b" else "-",
                                "FAST 100", if (careerTotals.fastestHundred > 0) "${careerTotals.fastestHundred}b" else "-",
                                "RUN OUTS", "${careerTotals.runOuts}"
                            )
                            Row(
                                modifier = Modifier.horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                unlockedAchievements.forEach { (label, col) ->
                                    Row(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(col.copy(alpha = 0.16f))
                                            .border(1.dp, col.copy(alpha = 0.55f), RoundedCornerShape(8.dp))
                                            .padding(horizontal = 9.dp, vertical = 5.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(Icons.Filled.MilitaryTech, contentDescription = null, tint = col, modifier = Modifier.size(13.dp))
                                        Text(label, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                    }
                                }
                            }
                        }
                    }
                }

                // Phase Splits Card
                item {
                    val ps = stats.phaseStats
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            SectionHeading("Phase Splits ($selectedTab)", BroadcastFuchsia)
                            val ppSr = if (ps.batting.pp.balls > 0) ps.batting.pp.runs * 100 / ps.batting.pp.balls else 0
                            val moSr = if (ps.batting.mo.balls > 0) ps.batting.mo.runs * 100 / ps.batting.mo.balls else 0
                            val doSr = if (ps.batting.doOver.balls > 0) ps.batting.doOver.runs * 100 / ps.batting.doOver.balls else 0
                            StatGridRow(
                                "PP BAT", "${ps.batting.pp.runs} (SR $ppSr)",
                                "MID BAT", "${ps.batting.mo.runs} (SR $moSr)",
                                "DEATH BAT", "${ps.batting.doOver.runs} (SR $doSr)"
                            )
                            val ppEc = if (ps.bowling.pp.ballsBowled > 0) "%.1f".format(ps.bowling.pp.runsConceded / (ps.bowling.pp.ballsBowled / 6.0)) else "-"
                            val moEc = if (ps.bowling.mo.ballsBowled > 0) "%.1f".format(ps.bowling.mo.runsConceded / (ps.bowling.mo.ballsBowled / 6.0)) else "-"
                            val doEc = if (ps.bowling.doOver.ballsBowled > 0) "%.1f".format(ps.bowling.doOver.runsConceded / (ps.bowling.doOver.ballsBowled / 6.0)) else "-"
                            StatGridRow(
                                "PP BOWL", "${ps.bowling.pp.wickets}W ($ppEc)",
                                "MID BOWL", "${ps.bowling.mo.wickets}W ($moEc)",
                                "DEATH BOWL", "${ps.bowling.doOver.wickets}W ($doEc)"
                            )
                        }
                    }
                }

                // Scoring Zones Wagon Wheel
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            SectionHeading("Scoring Zones Profile", BroadcastEmerald)
                            WagonWheelZonesChart(player = player)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatGridRow(
    l1: String, v1: String,
    l2: String, v2: String,
    l3: String, v3: String
) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf(l1 to v1, l2 to v2, l3 to v3).forEach { (label, value) ->
            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(8.dp))
                    .background(Color(0x44000000))
                    .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                    .padding(vertical = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
                Text(value, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = Color.White)
            }
        }
    }
}

@Composable
private fun WagonWheelZonesChart(player: Player) {
    val seedBase = remember(player.id) { abs(player.id.hashCode()) }
    val zoneColors = listOf(
        Color(0xFF0D9488), Color(0xFF0284C7), Color(0xFFF59E0B), Color(0xFFEC4899),
        Color(0xFF8B5CF6), Color(0xFFF43F5E), Color(0xFF10B981), Color(0xFF14B8A6)
    )
    Canvas(modifier = Modifier.size(180.dp)) {
        val diameter = size.minDimension
        val topLeft = Offset((size.width - diameter) / 2f, (size.height - diameter) / 2f)
        val arcSize = Size(diameter, diameter)

        zoneColors.forEachIndexed { idx, col ->
            val weight = 0.45f + ((seedBase + idx * 37) % 100) / 180f
            val scaledDiameter = diameter * weight.coerceIn(0.45f, 0.96f)
            val offset = Offset((size.width - scaledDiameter) / 2f, (size.height - scaledDiameter) / 2f)
            drawArc(
                color = col.copy(alpha = 0.52f),
                startAngle = idx * 45f - 90f,
                sweepAngle = 43f,
                useCenter = true,
                topLeft = offset,
                size = Size(scaledDiameter, scaledDiameter)
            )
        }
        drawOval(Color(0x55FFFFFF), topLeft = topLeft, size = arcSize, style = Stroke(2f))
        drawCircle(Color(0x33FFFFFF), radius = diameter * 0.28f, style = Stroke(1.5f))
        // Pitch strip in center
        drawRect(
            Color(0xFFD6B588),
            topLeft = Offset(size.width / 2f - 4f, size.height / 2f - 14f),
            size = Size(8f, 28f)
        )
    }
}
