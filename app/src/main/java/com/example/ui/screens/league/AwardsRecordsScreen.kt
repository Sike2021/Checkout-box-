package com.example.ui.screens.league

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.MilitaryTech
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.engine.AwardUtils
import com.example.model.Format
import com.example.model.Player
import com.example.model.SeasonAwardWinner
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

private val AWARD_FORMATS = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)

@Composable
fun AwardsRecordsScreen(
    save: CareerSaveData,
    onViewPlayer: (Player) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var tab by remember { mutableStateOf("AWARDS") } // AWARDS, HOF, TOTT, RECORDS, PROG
    var selectedFormat by remember(save.currentFormat) {
        mutableStateOf(if (save.currentFormat == Format.WLT20) Format.T20 else save.currentFormat)
    }

    val liveAward = remember(save.allPlayers, save.teams, save.standings, selectedFormat) {
        AwardUtils.calculateSeasonAwards(
            save.currentSeason,
            selectedFormat,
            save.allPlayers,
            save.teams,
            save.standings[selectedFormat.name].orEmpty()
        )
    }
    val liveHof = remember(save.allPlayers, save.teams, selectedFormat) {
        AwardUtils.generateSeasonHallOfFame(save.currentSeason, selectedFormat, save.allPlayers, save.teams)
    }
    val liveTott = remember(save.allPlayers, save.teams, selectedFormat) {
        AwardUtils.generateAutoTeamOfTheTournament(save.currentSeason, selectedFormat, save.allPlayers, save.teams)
    }
    val liveProgression = remember(save.skillProgressionHistory, save.allPlayers, save.teams, save.currentSeason) {
        save.skillProgressionHistory[save.currentSeason.toString()]
            ?: save.skillProgressionHistory.values.lastOrNull()
            ?: AwardUtils.calculateDynamicSkillProgression(save.currentSeason, save.allPlayers, save.teams).second
    }

    val openPlayerById: (String) -> Unit = { id ->
        save.allPlayers.firstOrNull { it.id == id }?.let(onViewPlayer)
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
                IconButton(onClick = onBack, modifier = Modifier.testTag("awards_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.cd_back), tint = Color.White)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.league_awards_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.sp,
                        color = Color.White
                    )
                    Text(
                        text = "Season ${save.currentSeason} • Live Projections & Career Archive",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 11.sp,
                        color = BroadcastAmber
                    )
                }
                Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = BroadcastGold, modifier = Modifier.size(26.dp))
            }

            // Tab row
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                listOf(
                    "AWARDS" to "Awards",
                    "ACHIEVEMENTS" to "Player Records",
                    "HOF" to "Hall of Fame",
                    "TOTT" to "Team XI",
                    "RECORDS" to "H2H Records",
                    "PROG" to "Progression"
                ).forEach { (k, label) ->
                    FilterChip(
                        selected = tab == k,
                        onClick = { tab = k },
                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastAmber.copy(alpha = 0.28f),
                            selectedLabelColor = BroadcastAmber,
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("awards_tab_$k")
                    )
                }
            }

            if (tab != "RECORDS" && tab != "PROG") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    AWARD_FORMATS.forEach { fmt ->
                        FilterChip(
                            selected = selectedFormat == fmt,
                            onClick = { selectedFormat = fmt },
                            label = { Text(fmt.shortLabel, fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BroadcastFuchsia.copy(alpha = 0.30f),
                                selectedLabelColor = BroadcastCyan,
                                containerColor = DarkBadgeBg,
                                labelColor = DarkMuted
                            )
                        )
                    }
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
                when (tab) {
                    "AWARDS" -> {
                        item { AwardWinnerCard("ORANGE CAP • MOST RUNS", liveAward.orangeCap, BroadcastAmber, Icons.Filled.SportsCricket) }
                        item { AwardWinnerCard("PURPLE CAP • MOST WICKETS", liveAward.purpleCap, BroadcastFuchsia, Icons.Filled.MilitaryTech) }
                        item { AwardWinnerCard("POWER HITTER • MOST SIXES", liveAward.powerHitter, BroadcastCyan, Icons.Filled.Bolt) }
                        item { AwardWinnerCard("SEASON MVP", liveAward.mvp, BroadcastEmerald, Icons.Filled.Star) }

                        if (save.awardsHistory.isNotEmpty()) {
                            item {
                                Text(
                                    text = "ARCHIVED SEASONS (${save.awardsHistory.size})",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 16.sp,
                                    color = BroadcastCyan,
                                    modifier = Modifier.padding(top = 6.dp)
                                )
                            }
                            save.awardsHistory.reversed().forEach { h ->
                                item {
                                    BroadcastGlassCard(cornerRadius = 12.dp, borderColor = BroadcastBorderSubtle) {
                                        Column(
                                            modifier = Modifier.fillMaxWidth().padding(12.dp),
                                            verticalArrangement = Arrangement.spacedBy(3.dp)
                                        ) {
                                            Text("Season ${h.season} • ${h.format.displayName}", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = BroadcastAmber)
                                            Text("Champion: ${h.championTeamName ?: "TBD"}", fontSize = 11.sp, color = BroadcastEmerald)
                                            Text("Orange: ${h.orangeCap?.playerName ?: "-"} • Purple: ${h.purpleCap?.playerName ?: "-"}", fontSize = 10.sp, color = DarkMuted)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    "ACHIEVEMENTS" -> {
                        val fmts = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)
                        val playerAgg = save.allPlayers.map { p ->
                            p to com.example.engine.CoreUtils.aggregateStats(p, fmts)
                        }
                        val recordEntries = listOf(
                            Triple("HIGHEST INDIVIDUAL SCORE", playerAgg.maxByOrNull { it.second.highestScore }, { s: com.example.model.PlayerStats -> "${s.highestScore} runs" }),
                            Triple("MOST CAREER RUNS", playerAgg.maxByOrNull { it.second.runs }, { s: com.example.model.PlayerStats -> "${s.runs} runs" }),
                            Triple("MOST CENTURIES (100s)", playerAgg.maxByOrNull { it.second.hundreds }, { s: com.example.model.PlayerStats -> "${s.hundreds} × 100" }),
                            Triple("MOST FIFTIES (50s)", playerAgg.maxByOrNull { it.second.fifties }, { s: com.example.model.PlayerStats -> "${s.fifties} × 50" }),
                            Triple("MOST SIXES", playerAgg.maxByOrNull { it.second.sixes }, { s: com.example.model.PlayerStats -> "${s.sixes} × 6" }),
                            Triple("MOST CAREER WICKETS", playerAgg.maxByOrNull { it.second.wickets }, { s: com.example.model.PlayerStats -> "${s.wickets} wkts" }),
                            Triple("MOST 5-WICKET HAULS", playerAgg.maxByOrNull { it.second.fiveWicketHauls }, { s: com.example.model.PlayerStats -> "${s.fiveWicketHauls} × 5W" }),
                            Triple("MOST PLAYER OF THE MATCH", playerAgg.maxByOrNull { it.second.manOfTheMatchAwards }, { s: com.example.model.PlayerStats -> "${s.manOfTheMatchAwards} POTM" }),
                            Triple("MOST CATCHES & RUN OUTS", playerAgg.maxByOrNull { it.second.catches + it.second.runOuts }, { s: com.example.model.PlayerStats -> "${s.catches + s.runOuts} dis" })
                        )
                        recordEntries.forEach { (title, pair, formatter) ->
                            val winnerPlayer = pair?.first
                            val winnerVal = pair?.second?.let(formatter) ?: "-"
                            item {
                                AwardWinnerCard(
                                    label = title,
                                    winner = winnerPlayer?.let {
                                        SeasonAwardWinner(
                                            playerId = it.id,
                                            playerName = it.name,
                                            teamId = save.teams.find { t -> t.squad.any { p -> p.id == it.id } || (it.teamName != null && t.name == it.teamName) }?.id ?: "",
                                            teamName = it.teamName ?: "Free Agent",
                                            valueLabel = winnerVal
                                        )
                                    },
                                    accent = BroadcastGold,
                                    icon = Icons.Filled.EmojiEvents
                                )
                            }
                        }
                    }
                    "HOF" -> item { HallOfFameView(liveHof, onSelectPlayerId = openPlayerById) }
                    "TOTT" -> item { TeamOfTheSeasonView(liveTott, onSelectPlayerId = openPlayerById) }
                    "PROG" -> item { SkillProgressionView(liveProgression) }
                    "RECORDS" -> {
                        val tvt = save.records.teamVsTeam.values.toList()
                        if (tvt.isEmpty()) {
                            item {
                                BroadcastGlassCard(cornerRadius = 14.dp) {
                                    Column(
                                        modifier = Modifier.fillMaxWidth().padding(24.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Text("No Head-to-Head Records Yet", color = Color.White, fontWeight = FontWeight.Bold)
                                        Text("Simulate matches from Schedule or Standings to populate rivalry records.", fontSize = 12.sp, color = DarkMuted)
                                    }
                                }
                            }
                        } else {
                            tvt.forEach { rec ->
                                item {
                                    BroadcastGlassCard(cornerRadius = 12.dp, borderColor = BroadcastBorderSubtle) {
                                        Column(
                                            modifier = Modifier.fillMaxWidth().padding(12.dp),
                                            verticalArrangement = Arrangement.spacedBy(4.dp)
                                        ) {
                                            Text(
                                                text = "${rec.teamAName} vs ${rec.teamBName}",
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 17.sp,
                                                color = Color.White
                                            )
                                            rec.formats.forEach { (fmt, fRec) ->
                                                Text(
                                                    text = "$fmt: ${fRec.played} played • ${rec.teamAName} ${fRec.teamAWins}–${fRec.teamBWins} ${rec.teamBName} • High ${fRec.highestScoreA}/${fRec.highestScoreB}",
                                                    fontFamily = JetBrainsMonoFamily,
                                                    fontSize = 10.sp,
                                                    color = BroadcastCyan
                                                )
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
    }
}

@Composable
private fun AwardWinnerCard(
    label: String,
    winner: SeasonAwardWinner?,
    accent: Color,
    icon: ImageVector
) {
    BroadcastGlassCard(cornerRadius = 14.dp, borderColor = accent.copy(alpha = 0.55f)) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Brush.horizontalGradient(listOf(accent.copy(alpha = 0.16f), Color.Transparent)))
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(accent.copy(alpha = 0.22f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = label, tint = accent, modifier = Modifier.size(24.dp))
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(label, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = accent)
                Text(
                    text = winner?.playerName ?: "TBD",
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 21.sp,
                    color = Color.White
                )
                Text(winner?.teamName.orEmpty().ifBlank { "Season Contender" }, fontSize = 11.sp, color = DarkMuted)
            }
            Text(
                text = winner?.valueLabel ?: "-",
                fontFamily = JetBrainsMonoFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
                color = accent
            )
        }
    }
}
