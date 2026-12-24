package com.example.ui.screens.league

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.TrendingDown
import androidx.compose.material.icons.automirrored.filled.TrendingUp
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.SkillProgressionReport
import com.example.model.SkillProgressionSummary
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun SkillProgressionView(summary: SkillProgressionSummary?) {
    if (summary == null || (summary.gained.isEmpty() && summary.declined.isEmpty() && summary.emergingBoosts.isEmpty())) {
        BroadcastGlassCard(cornerRadius = 14.dp) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(Icons.AutoMirrored.Filled.TrendingUp, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(32.dp))
                Text("No Progression Report Yet", color = Color.White, fontWeight = FontWeight.Bold)
                Text("Complete a season transition to lock in top-10 risers, bottom-10 fallers & emerging boosts.", fontSize = 12.sp, color = DarkMuted)
            }
        }
        return
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (summary.emergingBoosts.isNotEmpty()) {
            ProgressionSection("EMERGING BREAKOUTS (+1 TO +5)", summary.emergingBoosts.take(10), BroadcastCyan, Icons.Filled.AutoAwesome)
        }
        if (summary.gained.isNotEmpty()) {
            ProgressionSection("TOP RISERS (SEASON ${summary.season})", summary.gained.take(12), BroadcastEmerald, Icons.AutoMirrored.Filled.TrendingUp)
        }
        if (summary.declined.isNotEmpty()) {
            ProgressionSection("FORM DECLINES", summary.declined.take(12), BroadcastRose, Icons.AutoMirrored.Filled.TrendingDown)
        }
    }
}

@Composable
private fun ProgressionSection(
    title: String,
    items: List<SkillProgressionReport>,
    accent: Color,
    icon: androidx.compose.ui.graphics.vector.ImageVector
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(16.dp))
            Text(
                text = title,
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.ExtraBold,
                fontSize = 16.sp,
                letterSpacing = 0.8.sp,
                color = accent
            )
        }
        items.forEach { rep ->
            BroadcastGlassCard(cornerRadius = 10.dp, borderColor = accent.copy(alpha = 0.35f)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = rep.playerName,
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                            color = Color.White
                        )
                        Text(
                            text = "${rep.teamName.ifBlank { "Pool" }} • ${rep.reason}",
                            fontSize = 10.sp,
                            color = DarkMuted
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (rep.batDelta != 0) {
                            DeltaChip("BAT ${rep.oldBattingSkill}→${rep.newBattingSkill}", if (rep.batDelta > 0) BroadcastEmerald else BroadcastRose)
                        }
                        if (rep.bowlDelta != 0) {
                            DeltaChip("BWL ${rep.oldSecondarySkill}→${rep.newSecondarySkill}", if (rep.bowlDelta > 0) BroadcastAmber else BroadcastRose)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DeltaChip(label: String, color: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(6.dp))
            .background(color.copy(alpha = 0.18f))
            .padding(horizontal = 7.dp, vertical = 4.dp)
    ) {
        Text(label, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = color)
    }
}
