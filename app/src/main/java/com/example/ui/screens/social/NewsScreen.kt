package com.example.ui.screens.social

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.engine.RivalryEngine
import com.example.model.NewsArticle
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

private val NEWS_FILTERS = listOf(
    "ALL" to "All Wire",
    "RIVALRY" to "Derbies & Rivalries",
    "TROLL" to "Team Trolls",
    "CHALLENGE" to "Challenges",
    "MATCH" to "Match & League"
)

private val HTML_TAG_REGEX = Regex("<[^>]+>")
private val WHITESPACE_REGEX = Regex("\\s+")

private fun stripHtml(raw: String): String =
    raw.replace(HTML_TAG_REGEX, " ").replace(WHITESPACE_REGEX, " ").trim()

@Composable
fun NewsScreen(
    save: CareerSaveData,
    onOpenPress: () -> Unit,
    onOpenSikeShare: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    var activeFilter by remember { mutableStateOf("ALL") }

    val nextFixture = remember(save.schedule, save.currentMatchIndex, save.currentFormat) {
        val fmtKey = save.currentFormat.name
        val fixtures = save.schedule[fmtKey].orEmpty()
        val idx = save.currentMatchIndex[fmtKey] ?: 0
        fixtures.getOrNull(idx)
    }

    val spotlight = remember(nextFixture, save.teams) {
        nextFixture?.takeIf { it.teamAId.isNotBlank() && it.teamBId.isNotBlank() }?.let { fx ->
            val info = RivalryEngine.getMatchRivalryInfo(fx.teamA, fx.teamB)
            val tA = save.teams.firstOrNull { it.id == fx.teamAId }
            val tB = save.teams.firstOrNull { it.id == fx.teamBId }
            val duel = if (tA != null && tB != null) RivalryEngine.pickKeyDuelPlayers(tA, tB) else null
            Triple(fx, info, duel)
        }
    }

    val countByType = remember(save.news) {
        mapOf(
            "RIVALRY" to save.news.count { it.type in setOf("derby", "rivalry", "h2h") },
            "TROLL" to save.news.count { it.type == "troll" },
            "CHALLENGE" to save.news.count { it.type == "challenge" }
        )
    }

    val filteredNews = remember(save.news, activeFilter) {
        when (activeFilter) {
            "RIVALRY" -> save.news.filter { it.type in setOf("derby", "rivalry", "h2h") }
            "TROLL" -> save.news.filter { it.type == "troll" }
            "CHALLENGE" -> save.news.filter { it.type == "challenge" }
            "MATCH" -> save.news.filter { it.type !in setOf("derby", "rivalry", "h2h", "troll", "challenge") }
            else -> save.news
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
                    modifier = Modifier.testTag("news_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = Color.White
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.social_news_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.sp,
                        color = Color.White
                    )
                    Text(
                        text = "Press Desk • Derbies, Banter & Wire",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = BroadcastAmber
                    )
                }
                Button(
                    onClick = onOpenPress,
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = BroadcastAmber,
                        contentColor = Color(0xFF0F172A)
                    ),
                    modifier = Modifier.testTag("news_open_press_button")
                ) {
                    Icon(Icons.Filled.Mic, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(4.dp))
                    Text(
                        text = "PRESS",
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 14.sp
                    )
                }
            }

            // Filter Chips
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                NEWS_FILTERS.forEach { (key, label) ->
                    val count = countByType[key]
                    val chipText = if (count != null && count > 0) "$label ($count)" else label
                    FilterChip(
                        selected = activeFilter == key,
                        onClick = { activeFilter = key },
                        label = {
                            Text(
                                text = chipText,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                        },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastAmber,
                            selectedLabelColor = Color(0xFF0F172A),
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("news_filter_$key")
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
                // Upcoming Derby Spotlight
                if (spotlight != null) {
                    val (fx, info, duel) = spotlight
                    item {
                        BroadcastGlassCard(
                            cornerRadius = 16.dp,
                            borderColor = if (info.isRivalry) BroadcastRose.copy(alpha = 0.6f) else BroadcastCyan.copy(alpha = 0.45f)
                        ) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(
                                        Brush.horizontalGradient(
                                            listOf(
                                                BroadcastRose.copy(alpha = 0.16f),
                                                Color.Transparent,
                                                BroadcastAmber.copy(alpha = 0.12f)
                                            )
                                        )
                                    )
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = BroadcastRose, modifier = Modifier.size(15.dp))
                                    Text(
                                        text = "${info.title.uppercase()} • INTENSITY ${info.intensity}/5",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 10.sp,
                                        color = BroadcastRose
                                    )
                                }
                                Text(
                                    text = "${fx.teamA} vs ${fx.teamB}",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 22.sp,
                                    color = Color.White
                                )
                                Text(
                                    text = "${fx.date} • ${info.tagline}",
                                    fontSize = 11.sp,
                                    color = DarkMuted
                                )
                                if (duel != null) {
                                    HorizontalDivider(color = BroadcastBorderSubtle)
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "MARQUEE DUEL",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = BroadcastAmber
                                        )
                                        Text(
                                            text = "${duel.first.name} vs ${duel.second.name}",
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 15.sp,
                                            color = Color.White,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                // Quick banner to open SikeShare social feed
                item {
                    BroadcastGlassCard(
                        cornerRadius = 12.dp,
                        borderColor = BroadcastCyan.copy(alpha = 0.4f)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 14.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "LIVE FAN PULSE ON SIKE SHARE",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 15.sp,
                                    color = BroadcastCyan
                                )
                                Text(
                                    text = "Read fan banter, vote in polls, and reply to rival clubs.",
                                    fontSize = 11.sp,
                                    color = DarkMuted
                                )
                            }
                            Button(
                                onClick = onOpenSikeShare,
                                shape = RoundedCornerShape(8.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = BroadcastCyan,
                                    contentColor = Color(0xFF0F172A)
                                ),
                                modifier = Modifier.testTag("news_open_sikeshare_button")
                            ) {
                                Text(
                                    text = "OPEN",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 13.sp
                                )
                            }
                        }
                    }
                }

                if (filteredNews.isEmpty()) {
                    item {
                        BroadcastGlassCard(cornerRadius = 14.dp) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(28.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(Icons.Filled.Newspaper, contentDescription = null, tint = DarkMuted, modifier = Modifier.size(34.dp))
                                Text("No headlines in this feed yet", color = Color.White, fontWeight = FontWeight.Bold)
                                Text(
                                    text = "Play matches or simulate fixtures to spark derbies, player challenges, and banter.",
                                    fontSize = 12.sp,
                                    color = DarkMuted
                                )
                            }
                        }
                    }
                } else {
                    items(filteredNews, key = { it.id }) { article ->
                        NewsArticleCard(article)
                    }
                }
            }
        }
    }
}

private data class NewsAccent(
    val border: Color,
    val badgeBg: Color,
    val badgeFg: Color,
    val headline: Color,
    val label: String,
    val icon: ImageVector
)

@Composable
private fun NewsArticleCard(article: NewsArticle) {
    val accent = remember(article.type) {
        when (article.type) {
            "derby", "rivalry" -> NewsAccent(
                border = BroadcastRose.copy(alpha = 0.55f),
                badgeBg = BroadcastRose.copy(alpha = 0.18f),
                badgeFg = BroadcastRose,
                headline = BroadcastAmber,
                label = if (article.type == "derby") "DERBY SPECIAL" else "ARCH-RIVALS",
                icon = Icons.Filled.LocalFireDepartment
            )
            "troll" -> NewsAccent(
                border = BroadcastCyan.copy(alpha = 0.55f),
                badgeBg = BroadcastCyan.copy(alpha = 0.18f),
                badgeFg = BroadcastCyan,
                headline = BroadcastCyan,
                label = "BANTER & TROLL",
                icon = Icons.Filled.Shield
            )
            "challenge" -> NewsAccent(
                border = BroadcastAmber.copy(alpha = 0.55f),
                badgeBg = BroadcastAmber.copy(alpha = 0.18f),
                badgeFg = BroadcastAmber,
                headline = BroadcastAmber,
                label = "PLAYER CHALLENGE",
                icon = Icons.Filled.SportsCricket
            )
            else -> NewsAccent(
                border = BroadcastBorderSubtle,
                badgeBg = BroadcastFuchsia.copy(alpha = 0.18f),
                badgeFg = BroadcastFuchsia,
                headline = Color.White,
                label = article.type.ifBlank { "LEAGUE" }.uppercase(),
                icon = Icons.Filled.Newspaper
            )
        }
    }

    BroadcastGlassCard(cornerRadius = 14.dp, borderColor = accent.border) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(accent.badgeBg)
                        .border(1.dp, accent.badgeFg.copy(alpha = 0.35f), RoundedCornerShape(6.dp))
                        .padding(horizontal = 8.dp, vertical = 3.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Icon(accent.icon, contentDescription = null, tint = accent.badgeFg, modifier = Modifier.size(12.dp))
                    Text(
                        text = accent.label,
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 9.sp,
                        color = accent.badgeFg
                    )
                }
                Text(
                    text = article.date,
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 10.sp,
                    color = DarkMuted
                )
            }
            Text(
                text = article.headline,
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.ExtraBold,
                fontSize = 20.sp,
                lineHeight = 23.sp,
                color = accent.headline
            )
            if (article.excerpt.isNotBlank() && article.excerpt != article.content) {
                Text(
                    text = stripHtml(article.excerpt),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = Color.White.copy(alpha = 0.9f)
                )
            }
            Text(
                text = stripHtml(article.content),
                fontSize = 12.sp,
                lineHeight = 17.sp,
                color = DarkMuted
            )
        }
    }
}
