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
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.SeasonHallOfFame
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastGold
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun HallOfFameView(
    hallOfFame: SeasonHallOfFame?,
    titleOverride: String? = null,
    onSelectPlayerId: (String) -> Unit = {}
) {
    if (hallOfFame == null || hallOfFame.inductees.isEmpty()) {
        BroadcastGlassCard(cornerRadius = 14.dp) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(Icons.Filled.Star, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(32.dp))
                Text("No Hall of Fame Inductees Yet", color = Color.White, fontWeight = FontWeight.Bold)
                Text("Simulate matches to crown Best Batter, Bowler, All-Rounder & Foreign star.", fontSize = 12.sp, color = DarkMuted)
            }
        }
        return
    }

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(
            text = titleOverride ?: "SEASON ${hallOfFame.season} HALL OF FAME • ${hallOfFame.format.shortLabel}",
            fontFamily = BarlowCondensedFamily,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 18.sp,
            letterSpacing = 1.sp,
            color = BroadcastAmber
        )

        hallOfFame.inductees.forEach { inductee ->
            val accent = when (inductee.category) {
                "Best Batter" -> BroadcastAmber
                "Best Bowler" -> BroadcastCyan
                "Best All-Rounder" -> BroadcastEmerald
                else -> BroadcastFuchsia
            }
            BroadcastGlassCard(
                cornerRadius = 14.dp,
                borderColor = accent.copy(alpha = 0.55f),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onSelectPlayerId(inductee.playerId) }
                    .testTag("hof_card_${inductee.category.lowercase().replace(" ", "_")}")
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.horizontalGradient(listOf(accent.copy(alpha = 0.16f), Color.Transparent))
                        )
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
                        Icon(
                            imageVector = if (inductee.category == "Best Foreign") Icons.Filled.Public else Icons.Filled.EmojiEvents,
                            contentDescription = inductee.category,
                            tint = BroadcastGold,
                            modifier = Modifier.size(24.dp)
                        )
                    }
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = inductee.category.uppercase(),
                            fontFamily = JetBrainsMonoFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp,
                            letterSpacing = 0.8.sp,
                            color = accent
                        )
                        Text(
                            text = inductee.playerName,
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 20.sp,
                            color = Color.White
                        )
                        Text(
                            text = "${inductee.teamName.ifBlank { inductee.nationality }} • ${inductee.statSummary}",
                            fontSize = 11.sp,
                            color = DarkMuted
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("IMPACT", fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
                        Text(
                            text = "${inductee.impactScore.toInt()}",
                            fontFamily = JetBrainsMonoFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 18.sp,
                            color = accent
                        )
                    }
                }
            }
        }
    }
}
