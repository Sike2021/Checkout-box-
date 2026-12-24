package com.example.ui.screens.league

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Public
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.TeamOfTheTournament
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun TeamOfTheSeasonView(
    teamOfTournament: TeamOfTheTournament?,
    onSelectPlayerId: (String) -> Unit = {}
) {
    if (teamOfTournament == null || teamOfTournament.players.isEmpty()) {
        BroadcastGlassCard(cornerRadius = 14.dp) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(Icons.Filled.Groups, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(32.dp))
                Text("No Team of the Tournament Selected", color = Color.White, fontWeight = FontWeight.Bold)
                Text("Play matches to automatically generate the official XI (max 4 overseas).", fontSize = 12.sp, color = DarkMuted)
            }
        }
        return
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "TEAM OF THE TOURNAMENT • ${teamOfTournament.format.shortLabel}",
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.ExtraBold,
                fontSize = 18.sp,
                letterSpacing = 0.8.sp,
                color = BroadcastEmerald
            )
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .background(BroadcastCyan.copy(alpha = 0.18f))
                    .padding(horizontal = 8.dp, vertical = 4.dp)
            ) {
                Text(
                    text = "OS ${teamOfTournament.foreignCount}/4",
                    fontFamily = JetBrainsMonoFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 10.sp,
                    color = BroadcastCyan
                )
            }
        }

        teamOfTournament.players.forEachIndexed { idx, p ->
            BroadcastGlassCard(
                cornerRadius = 12.dp,
                borderColor = if (p.isCaptain) BroadcastAmber.copy(alpha = 0.55f) else BroadcastBorderSubtle,
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onSelectPlayerId(p.playerId) }
                    .testTag("tott_slot_${idx + 1}")
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(28.dp)
                            .clip(RoundedCornerShape(7.dp))
                            .background(BroadcastFuchsia.copy(alpha = 0.22f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "${idx + 1}",
                            fontFamily = JetBrainsMonoFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            color = BroadcastAmber
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = p.playerName,
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 16.sp,
                                color = Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (p.isCaptain) {
                                TagBadge("C", BroadcastAmber)
                            }
                            if (p.isWicketKeeper) {
                                TagBadge("WK", BroadcastCyan)
                            }
                            if (p.isForeign) {
                                Icon(Icons.Filled.Public, contentDescription = "Overseas player", tint = BroadcastFuchsia, modifier = Modifier.size(13.dp))
                            }
                        }
                        Text(
                            text = "${p.slotLabel} • ${p.teamName} • ${p.statLine}",
                            fontFamily = JetBrainsMonoFamily,
                            fontSize = 10.sp,
                            color = DarkMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Text(
                        text = "${p.impactScore.toInt()}",
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = BroadcastEmerald
                    )
                }
            }
        }
    }
}

@Composable
private fun TagBadge(text: String, color: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(4.dp))
            .background(color.copy(alpha = 0.22f))
            .padding(horizontal = 5.dp, vertical = 1.dp)
    ) {
        Text(text, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 9.sp, color = color)
    }
}
