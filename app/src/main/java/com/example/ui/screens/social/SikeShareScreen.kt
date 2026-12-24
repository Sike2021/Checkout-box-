package com.example.ui.screens.social

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.activity.compose.BackHandler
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.PersonRemove
import androidx.compose.material.icons.filled.Podcasts
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Repeat
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.engine.SocialEngine
import com.example.model.Player
import com.example.model.PressConferenceTopic
import com.example.model.PressOption
import com.example.model.SikePost
import com.example.model.SikeReply
import com.example.model.SikeShareState
import com.example.model.SocialMetrics
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastGold
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

private val SIKE_TABS = listOf(
    "FEED" to "Feed",
    "TRENDING" to "Trending",
    "RANKINGS" to "Rankings",
    "PRESS" to "Press",
    "HOF" to "Hall of Fame"
)

@Composable
fun SikeShareScreen(
    save: CareerSaveData,
    onUpdateSave: (CareerSaveData, String) -> Unit,
    onViewPlayer: (Player) -> Unit,
    onOpenPressRoom: (PressConferenceTopic) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    val context = LocalContext.current

    var activeTab by remember { mutableStateOf("FEED") }
    var selectedTeamFilter by remember { mutableStateOf("ALL") }
    var selectedHashtag by remember { mutableStateOf<String?>(null) }
    var searchQuery by remember { mutableStateOf("") }
    var showComposeDialog by remember { mutableStateOf(false) }
    var composeDraft by remember { mutableStateOf("") }
    var replyingToPostId by remember { mutableStateOf<String?>(null) }
    var replyDraft by remember { mutableStateOf("") }

    val sikeState = remember(save.sikeShareData, save.teams.size, save.allPlayers.size) {
        save.sikeShareData?.takeIf { it.posts.isNotEmpty() } ?: SocialEngine.initSikeShareData(save)
    }

    val filteredPosts = remember(sikeState.posts, selectedTeamFilter, selectedHashtag, searchQuery, save.teams) {
        var list = sikeState.posts
        if (!selectedHashtag.isNullOrBlank()) {
            val tag = selectedHashtag!!
            list = list.filter { p -> p.content.contains(tag, true) || p.hashtags.any { it.equals(tag, true) } }
        }
        if (selectedTeamFilter != "ALL") {
            val team = save.teams.firstOrNull { it.id == selectedTeamFilter }
            if (team != null) {
                val needle = team.name.lowercase()
                val tag = "#${team.name.replace(" ", "").lowercase()}"
                list = list.filter { p ->
                    p.authorName.lowercase().contains(needle) ||
                        p.content.lowercase().contains(needle) ||
                        p.hashtags.any { it.lowercase() == tag }
                }
            }
        }
        if (searchQuery.isNotBlank()) {
            val q = searchQuery.trim().lowercase()
            list = list.filter {
                it.authorName.lowercase().contains(q) ||
                    it.authorHandle.lowercase().contains(q) ||
                    it.content.lowercase().contains(q)
            }
        }
        list
    }

    val topPlayers = remember(save.allPlayers, sikeState.playerSocials, searchQuery) {
        save.allPlayers.map { p ->
            val soc = sikeState.playerSocials[p.id] ?: SocialMetrics(handle = SocialEngine.generatePlayerHandle(p.name))
            p to soc
        }.filter { (p, soc) ->
            if (searchQuery.isBlank()) true
            else {
                val q = searchQuery.trim().lowercase()
                p.name.lowercase().contains(q) || soc.handle.lowercase().contains(q) || p.role.label.lowercase().contains(q)
            }
        }.sortedByDescending { it.second.followers }
    }

    val pressPosts = remember(sikeState.posts) {
        sikeState.posts.filter { it.authorRole == "journalist" || it.pressQuestion != null || it.isPressRelease }
    }

    fun mutateSike(feedback: String = "", transform: (SikeShareState) -> SikeShareState) {
        val nextSike = transform(sikeState)
        onUpdateSave(save.copy(sikeShareData = nextSike), feedback)
    }

    fun handleLike(postId: String) {
        mutateSike("") { cur ->
            cur.copy(
                posts = cur.posts.map { p ->
                    if (p.id == postId) {
                        val liked = !p.userLiked
                        p.copy(userLiked = liked, likes = (p.likes + if (liked) 1 else -1).coerceAtLeast(0))
                    } else p
                }
            )
        }
    }

    fun handleRepost(postId: String) {
        mutateSike("Reposted to your Sike Share profile!") { cur ->
            cur.copy(
                posts = cur.posts.map { p ->
                    if (p.id == postId) {
                        val rep = !p.userReposted
                        p.copy(userReposted = rep, reposts = (p.reposts + if (rep) 1 else -1).coerceAtLeast(0))
                    } else p
                }
            )
        }
    }

    fun handleToggleFollow(handle: String) {
        mutateSike("") { cur ->
            val next = if (handle in cur.followedHandles) cur.followedHandles - handle else cur.followedHandles + handle
            cur.copy(followedHandles = next)
        }
    }

    fun handleVotePoll(postId: String, optionId: Int) {
        mutateSike("Vote recorded on Sike Share Poll!") { cur ->
            cur.copy(
                posts = cur.posts.map { p ->
                    val poll = p.poll
                    if (p.id == postId && poll != null && poll.userVotedOption == null) {
                        p.copy(
                            poll = poll.copy(
                                options = poll.options.map { opt ->
                                    if (opt.id == optionId) opt.copy(votes = opt.votes + 1) else opt
                                },
                                totalVotes = poll.totalVotes + 1,
                                userVotedOption = optionId
                            )
                        )
                    } else p
                }
            )
        }
    }

    fun handleAnswerPress(postId: String, option: PressOption) {
        val nextPop = (save.popularity + option.fanImpact).coerceIn(10, 100)
        val fanReplyText = when (option.type) {
            "respectful", "calm" -> "Classy response from the manager! Exactly the focus we need heading into the next clash. #ManagerClass #SikeShare"
            "aggressive" -> "BOOM! Love the fiery attitude in the press room today! #FieryManager"
            else -> "Hmm, the boss gave nothing away in today's presser. Fans want answers! #CricketDebate"
        }
        val reaction = SikePost(
            id = "post-reply-${System.currentTimeMillis()}",
            authorName = "Sike Share Fan Pulse",
            authorHandle = "@fanpulse_live",
            authorRole = "fan",
            content = fanReplyText,
            likes = 1200,
            reposts = 280,
            replies = 64
        )
        val nextMem = SocialEngine.recordFanMemoryEvent(
            existing = sikeState.fanMemory,
            season = save.currentSeason,
            format = save.currentFormat,
            teamIds = listOf(save.userTeamId),
            kind = "PRESS",
            summary = "Manager gave a ${option.label.lowercase()} response (${option.text.take(60)})",
            sentiment = if (option.fanImpact > 0) "positive" else if (option.fanImpact < 0) "negative" else "neutral"
        )
        val nextPosts = listOf(reaction) + sikeState.posts.map { p ->
            if (p.id == postId && p.pressQuestion != null) {
                p.copy(pressQuestion = p.pressQuestion.copy(answered = true, chosenOption = option.type))
            } else p
        }
        onUpdateSave(
            save.copy(
                popularity = nextPop,
                sikeShareData = sikeState.copy(posts = nextPosts.take(80), fanMemory = nextMem)
            ),
            "Press statement issued! Fan Support ${if (option.fanImpact >= 0) "+" else ""}${option.fanImpact}%"
        )
    }

    fun handleSendReply(target: SikePost) {
        val text = replyDraft.trim()
        if (text.isBlank()) return
        val userTeam = save.teams.firstOrNull { it.id == save.userTeamId }
        val mgrReply = SikeReply(
            id = "rep-mgr-${System.currentTimeMillis()}",
            authorName = "${userTeam?.name ?: "Manager"} (You)",
            authorHandle = SocialEngine.generateTeamHandle(userTeam?.name ?: "manager"),
            authorRole = "user",
            personaTag = "Official Manager",
            content = text,
            likes = 12
        )
        val communityReplies = SocialEngine.generateReplyChainToPost(target, text, save)
        val added = listOf(mgrReply) + communityReplies
        mutateSike("Reply thread updated!") { cur ->
            cur.copy(
                posts = cur.posts.map { p ->
                    if (p.id == target.id) {
                        p.copy(
                            replies = p.replies + added.size,
                            repliesList = p.repliesList + added
                        )
                    } else p
                }
            )
        }
        replyDraft = ""
        replyingToPostId = null
    }

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Top Broadcast Header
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
                    modifier = Modifier.testTag("sikeshare_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = Color.White
                    )
                }
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(Brush.linearGradient(listOf(BroadcastCyan, Color(0xFF2563EB)))),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Filled.Podcasts, contentDescription = null, tint = Color(0xFF0F172A), modifier = Modifier.size(19.dp))
                }
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "SIKE SHARE",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 22.sp,
                            color = Color.White
                        )
                        Icon(Icons.Filled.CheckCircle, contentDescription = "Verified", tint = BroadcastCyan, modifier = Modifier.size(14.dp))
                    }
                    Text(
                        text = "Fan Pulse • Popularity ${save.popularity}%",
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = BroadcastCyan
                    )
                }
                OutlinedButton(
                    onClick = { onOpenPressRoom(PressConferenceTopic.GENERAL) },
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.testTag("sikeshare_press_button")
                ) {
                    Icon(Icons.Filled.Mic, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.size(3.dp))
                    Text("Press", fontSize = 11.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                }
                Button(
                    onClick = { showComposeDialog = true },
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = BroadcastCyan,
                        contentColor = Color(0xFF0F172A)
                    ),
                    modifier = Modifier.testTag("sikeshare_compose_button")
                ) {
                    Icon(Icons.AutoMirrored.Filled.Send, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.size(3.dp))
                    Text("Post", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold)
                }
            }

            // Tab Strip
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 720.dp)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                SIKE_TABS.forEach { (key, label) ->
                    FilterChip(
                        selected = activeTab == key,
                        onClick = {
                            activeTab = key
                            if (key == "FEED") selectedHashtag = null
                        },
                        label = { Text(label, fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastCyan,
                            selectedLabelColor = Color(0xFF0F172A),
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("sikeshare_tab_$key")
                    )
                }
            }

            // Club filter row + Refresh Pulse
            if (activeTab == "FEED") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .horizontalScroll(rememberScrollState())
                        .padding(vertical = 2.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    FilterChip(
                        selected = selectedTeamFilter == "ALL",
                        onClick = { selectedTeamFilter = "ALL" },
                        label = { Text("All ${save.teams.size}", fontSize = 10.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastEmerald,
                            selectedLabelColor = Color(0xFF0F172A),
                            containerColor = DarkBadgeBg,
                            labelColor = DarkMuted
                        )
                    )
                    save.teams.forEach { t ->
                        FilterChip(
                            selected = selectedTeamFilter == t.id,
                            onClick = { selectedTeamFilter = t.id },
                            label = { Text(t.name, fontSize = 10.sp) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BroadcastEmerald,
                                selectedLabelColor = Color(0xFF0F172A),
                                containerColor = DarkBadgeBg,
                                labelColor = DarkMuted
                            )
                        )
                    }
                    OutlinedButton(
                        onClick = {
                            val pulse = SocialEngine.generateCommunityPulsePosts(save, sikeState)
                            mutateSike("All ${save.teams.size} fanbases reacted!") { cur ->
                                cur.copy(posts = (pulse + cur.posts).take(80))
                            }
                        },
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.testTag("sikeshare_refresh_pulse_button")
                    ) {
                        Icon(Icons.Filled.Refresh, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(14.dp))
                        Spacer(Modifier.size(3.dp))
                        Text("Pulse", fontSize = 10.sp, color = BroadcastCyan)
                    }
                }
            }

            // Fan Memory Ribbon
            if (sikeState.fanMemory.isNotEmpty() && activeTab == "FEED") {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .padding(vertical = 3.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(DarkBadgeBg)
                        .border(1.dp, BroadcastAmber.copy(alpha = 0.35f), RoundedCornerShape(8.dp))
                        .padding(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = "FAN MEMORY: ${sikeState.fanMemory.first().summary}",
                        fontSize = 10.sp,
                        color = BroadcastAmber,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            // Active Hashtag banner
            if (!selectedHashtag.isNullOrBlank()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .padding(vertical = 3.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(BroadcastCyan.copy(alpha = 0.14f))
                        .padding(horizontal = 10.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("Topic: $selectedHashtag", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BroadcastCyan)
                    TextButton(onClick = { selectedHashtag = null }) {
                        Text("Clear", fontSize = 11.sp, color = Color.White)
                    }
                }
            }

            // Search bar (for Feed & Rankings)
            if (activeTab == "FEED" || activeTab == "RANKINGS") {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search players, clubs or #hashtags...", fontSize = 12.sp) },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
                    singleLine = true,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 720.dp)
                        .padding(vertical = 4.dp)
                        .testTag("sikeshare_search_input")
                )
            }

            // Body Content
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 720.dp),
                contentPadding = PaddingValues(top = 6.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                when (activeTab) {
                    "FEED" -> {
                        if (filteredPosts.isEmpty()) {
                            item {
                                BroadcastGlassCard(cornerRadius = 14.dp) {
                                    Column(
                                        modifier = Modifier.fillMaxWidth().padding(28.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(Icons.Filled.ChatBubbleOutline, contentDescription = null, tint = DarkMuted, modifier = Modifier.size(32.dp))
                                        Text("No posts match your filter", color = Color.White, fontWeight = FontWeight.Bold)
                                        Text("Play a match or post a statement to spark buzz.", fontSize = 12.sp, color = DarkMuted)
                                    }
                                }
                            }
                        } else {
                            items(filteredPosts, key = { it.id }) { post ->
                                val isFollowing = post.authorHandle in sikeState.followedHandles
                                SikePostCard(
                                    post = post,
                                    isFollowing = isFollowing,
                                    isReplying = replyingToPostId == post.id,
                                    replyDraft = replyDraft,
                                    onReplyDraftChange = { replyDraft = it },
                                    onToggleFollow = { handleToggleFollow(post.authorHandle) },
                                    onLike = { handleLike(post.id) },
                                    onRepost = { handleRepost(post.id) },
                                    onToggleReply = {
                                        replyingToPostId = if (replyingToPostId == post.id) null else post.id
                                        replyDraft = ""
                                    },
                                    onSendReply = { handleSendReply(post) },
                                    onVotePoll = { optId -> handleVotePoll(post.id, optId) },
                                    onAnswerPress = { opt -> handleAnswerPress(post.id, opt) },
                                    onShare = {
                                        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                        cm.setPrimaryClip(ClipData.newPlainText("SikeShare Post", post.content))
                                        onUpdateSave(save, "Post copied to clipboard!")
                                    },
                                    onTapHashtag = { tag ->
                                        selectedHashtag = tag
                                        activeTab = "FEED"
                                    },
                                    onTapAuthor = {
                                        save.allPlayers.firstOrNull { SocialEngine.generatePlayerHandle(it.name) == post.authorHandle }?.let(onViewPlayer)
                                    }
                                )
                            }
                        }
                    }

                    "TRENDING" -> {
                        item {
                            Text(
                                text = "TRENDING TOPICS",
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 17.sp,
                                color = BroadcastAmber
                            )
                        }
                        items(sikeState.trendingHashtags, key = { it.tag }) { th ->
                            BroadcastGlassCard(
                                cornerRadius = 12.dp,
                                borderColor = BroadcastBorderSubtle,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        selectedHashtag = th.tag
                                        activeTab = "FEED"
                                    }
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column {
                                        Text(th.category, fontSize = 10.sp, color = DarkMuted)
                                        Text(th.tag, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 19.sp, color = BroadcastCyan)
                                    }
                                    Text(th.postCount, fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastAmber)
                                }
                            }
                        }
                        if (sikeState.viralMoments.isNotEmpty()) {
                            item {
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = "VIRAL MOMENTS",
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 17.sp,
                                    color = BroadcastRose
                                )
                            }
                            items(sikeState.viralMoments, key = { it.id }) { vm ->
                                BroadcastGlassCard(cornerRadius = 12.dp, borderColor = BroadcastRose.copy(alpha = 0.45f)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Icon(Icons.Filled.LocalFireDepartment, contentDescription = null, tint = BroadcastRose, modifier = Modifier.size(22.dp))
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(vm.title, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = BroadcastAmber)
                                            Text(vm.matchDescription, fontSize = 11.sp, color = Color.White)
                                        }
                                        Text("+${SocialEngine.formatFollowerCount(vm.followersChange)}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp, color = BroadcastEmerald)
                                    }
                                }
                            }
                        }
                    }

                    "RANKINGS" -> {
                        itemsIndexed(topPlayers.take(50), key = { _, pair -> pair.first.id }) { idx, (player, metrics) ->
                            BroadcastGlassCard(
                                cornerRadius = 12.dp,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onViewPlayer(player) }
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Text(
                                        text = "#${idx + 1}",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp,
                                        color = if (idx < 3) BroadcastAmber else DarkMuted
                                    )
                                    Column(modifier = Modifier.weight(1f)) {
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Text(player.name, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            if (metrics.isVerified) Icon(Icons.Filled.CheckCircle, contentDescription = "Verified", tint = BroadcastCyan, modifier = Modifier.size(12.dp))
                                        }
                                        Text("${metrics.handle} • ${player.role.label}", fontSize = 10.sp, color = DarkMuted)
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text(
                                            text = SocialEngine.formatFollowerCount(metrics.followers),
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp,
                                            color = BroadcastCyan
                                        )
                                        Text("followers", fontSize = 9.sp, color = DarkMuted)
                                    }
                                }
                            }
                        }
                    }

                    "PRESS" -> {
                        item {
                            BroadcastGlassCard(cornerRadius = 14.dp, borderColor = BroadcastAmber.copy(alpha = 0.55f)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("INTERACTIVE PRESS ROOM", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = BroadcastAmber)
                                        Text("Host live Q&As, issue club dispatches, and poll fans on players.", fontSize = 11.sp, color = DarkMuted)
                                    }
                                    Button(
                                        onClick = { onOpenPressRoom(PressConferenceTopic.GENERAL) },
                                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                        modifier = Modifier.testTag("sikeshare_launch_press_room")
                                    ) {
                                        Text("ENTER", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold)
                                    }
                                }
                            }
                        }
                        if (pressPosts.isEmpty()) {
                            item {
                                Text("No press dispatches yet — play a match or enter the Press Room above.", fontSize = 12.sp, color = DarkMuted, modifier = Modifier.padding(16.dp))
                            }
                        } else {
                            items(pressPosts, key = { it.id }) { post ->
                                SikePostCard(
                                    post = post,
                                    isFollowing = post.authorHandle in sikeState.followedHandles,
                                    isReplying = false,
                                    replyDraft = "",
                                    onReplyDraftChange = {},
                                    onToggleFollow = { handleToggleFollow(post.authorHandle) },
                                    onLike = { handleLike(post.id) },
                                    onRepost = { handleRepost(post.id) },
                                    onToggleReply = {},
                                    onSendReply = {},
                                    onVotePoll = { optId -> handleVotePoll(post.id, optId) },
                                    onAnswerPress = { opt -> handleAnswerPress(post.id, opt) },
                                    onShare = {},
                                    onTapHashtag = { selectedHashtag = it; activeTab = "FEED" },
                                    onTapAuthor = {}
                                )
                            }
                        }
                    }

                    "HOF" -> {
                        val hof = sikeState.hallOfFameStats
                        item {
                            BroadcastGlassCard(cornerRadius = 16.dp, borderColor = BroadcastGold.copy(alpha = 0.55f)) {
                                Column(
                                    modifier = Modifier.fillMaxWidth().padding(18.dp),
                                    verticalArrangement = Arrangement.spacedBy(12.dp)
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = BroadcastGold, modifier = Modifier.size(24.dp))
                                        Text("SOCIAL HALL OF FAME", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = BroadcastGold)
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        HofStat("TOTAL REACH", SocialEngine.formatFollowerCount(hof.totalFollowers), BroadcastCyan, Modifier.weight(1f))
                                        HofStat("REACTIONS", "${hof.aiReactionsCount}", BroadcastAmber, Modifier.weight(1f))
                                        HofStat("TITLES", "${hof.leagueTitles}", BroadcastEmerald, Modifier.weight(1f))
                                    }
                                    HorizontalDivider(color = BroadcastBorderSubtle)
                                    Text("MOST TRENDING STAR", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                    Text(hof.mostTrendingPlayer, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = Color.White)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showComposeDialog) {
        AlertDialog(
            onDismissRequest = { showComposeDialog = false },
            title = { Text("Post Official Statement", fontWeight = FontWeight.Bold) },
            text = {
                OutlinedTextField(
                    value = composeDraft,
                    onValueChange = { composeDraft = it },
                    placeholder = { Text("Share squad news, a message to fans, or derby hype...") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth().testTag("sikeshare_compose_input")
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        val txt = composeDraft.trim()
                        if (txt.isNotEmpty()) {
                            val userTeam = save.teams.firstOrNull { it.id == save.userTeamId }
                            val post = SikePost(
                                id = "post-manager-${System.currentTimeMillis()}",
                                authorName = "${userTeam?.name ?: "Manager"} Official",
                                authorHandle = SocialEngine.generateTeamHandle(userTeam?.name ?: "manager"),
                                authorRole = "team",
                                isVerified = true,
                                content = txt,
                                likes = 1850,
                                reposts = 420,
                                replies = 95,
                                viralBadge = "OFFICIAL STATEMENT"
                            )
                            mutateSike("Official Statement posted on Sike Share!") { cur ->
                                cur.copy(posts = (listOf(post) + cur.posts).take(80))
                            }
                            composeDraft = ""
                            showComposeDialog = false
                        }
                    },
                    modifier = Modifier.testTag("sikeshare_publish_post_button")
                ) {
                    Text("Publish")
                }
            },
            dismissButton = {
                TextButton(onClick = { showComposeDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun HofStat(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(DarkBadgeBg)
            .padding(vertical = 10.dp, horizontal = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(value, fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = color)
        Text(label, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = DarkMuted)
    }
}

@Composable
private fun SikePostCard(
    post: SikePost,
    isFollowing: Boolean,
    isReplying: Boolean,
    replyDraft: String,
    onReplyDraftChange: (String) -> Unit,
    onToggleFollow: () -> Unit,
    onLike: () -> Unit,
    onRepost: () -> Unit,
    onToggleReply: () -> Unit,
    onSendReply: () -> Unit,
    onVotePoll: (Int) -> Unit,
    onAnswerPress: (PressOption) -> Unit,
    onShare: () -> Unit,
    onTapHashtag: (String) -> Unit,
    onTapAuthor: () -> Unit
) {
    val roleColor = when (post.authorRole) {
        "rival_fan" -> BroadcastRose
        "meme" -> BroadcastAmber
        "journalist" -> BroadcastCyan
        "player" -> BroadcastEmerald
        "team" -> BroadcastFuchsia
        else -> DarkMuted
    }

    BroadcastGlassCard(cornerRadius = 14.dp) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            // Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    modifier = Modifier
                        .weight(1f)
                        .clickable(onClick = onTapAuthor),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(34.dp)
                            .clip(CircleShape)
                            .background(Brush.linearGradient(listOf(roleColor, BroadcastFuchsia))),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = post.authorName.take(1).uppercase(),
                            fontWeight = FontWeight.Black,
                            fontSize = 14.sp,
                            color = Color.White
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(post.authorName, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            if (post.isVerified) {
                                Icon(Icons.Filled.CheckCircle, contentDescription = "Verified", tint = BroadcastCyan, modifier = Modifier.size(12.dp))
                            }
                        }
                        Text(
                            text = "${post.authorHandle} • ${post.timestamp}",
                            fontSize = 10.sp,
                            color = DarkMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(
                                text = (post.personaTag ?: post.authorRole).uppercase(),
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 9.sp,
                                color = roleColor
                            )
                            post.viralBadge?.let { badge ->
                                Text("• $badge", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 9.sp, color = BroadcastAmber)
                            }
                        }
                    }
                }
                IconButton(onClick = onToggleFollow) {
                    Icon(
                        imageVector = if (isFollowing) Icons.Filled.PersonRemove else Icons.Filled.PersonAdd,
                        contentDescription = if (isFollowing) "Unfollow" else "Follow",
                        tint = if (isFollowing) DarkMuted else BroadcastCyan,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            // Content
            Text(post.content, fontSize = 12.sp, lineHeight = 17.sp, color = Color.White)

            // Hashtag Chips
            if (post.hashtags.isNotEmpty()) {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    post.hashtags.forEach { tag ->
                        Text(
                            text = tag,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = BroadcastCyan,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(6.dp))
                                .background(BroadcastCyan.copy(alpha = 0.12f))
                                .clickable { onTapHashtag(tag) }
                                .padding(horizontal = 8.dp, vertical = 4.dp)
                        )
                    }
                }
            }

            // Poll
            post.poll?.let { poll ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(DarkBadgeBg)
                        .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Icon(Icons.Filled.BarChart, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(15.dp))
                        Text(poll.question, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    }
                    poll.options.forEach { opt ->
                        val pct = if (poll.totalVotes > 0) (opt.votes * 100) / poll.totalVotes else 0
                        val voted = poll.userVotedOption != null
                        val isChoice = poll.userVotedOption == opt.id
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (isChoice) BroadcastCyan.copy(alpha = 0.18f) else Color.Black.copy(alpha = 0.35f))
                                .border(1.dp, if (isChoice) BroadcastCyan else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                .clickable(enabled = !voted) { onVotePoll(opt.id) }
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(opt.text, fontSize = 11.sp, color = Color.White, fontWeight = FontWeight.SemiBold)
                                if (voted) Text("$pct%", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastCyan, fontWeight = FontWeight.Bold)
                            }
                            if (voted) {
                                LinearProgressIndicator(
                                    progress = { pct / 100f },
                                    modifier = Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(2.dp)),
                                    color = if (isChoice) BroadcastCyan else BroadcastAmber,
                                    trackColor = Color.White.copy(alpha = 0.1f)
                                )
                            }
                        }
                    }
                    Text("${poll.totalVotes} votes", fontSize = 10.sp, color = DarkMuted)
                }
            }

            // Interactive Post-Match Press Question
            post.pressQuestion?.takeIf { !it.answered }?.let { pq ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(BroadcastAmber.copy(alpha = 0.12f))
                        .border(1.dp, BroadcastAmber.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = "PRESS RESPONSE REQUIRED",
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp,
                        color = BroadcastAmber
                    )
                    pq.options.forEach { opt ->
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(DarkBadgeBg)
                                .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                .clickable { onAnswerPress(opt) }
                                .padding(10.dp)
                        ) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(opt.label, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = BroadcastAmber)
                                Text("Fans ${if (opt.fanImpact >= 0) "+" else ""}${opt.fanImpact}%", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = if (opt.fanImpact >= 0) BroadcastEmerald else BroadcastRose)
                            }
                            Text(opt.text, fontSize = 11.sp, color = Color.White)
                        }
                    }
                }
            }

            // Footer Actions
            HorizontalDivider(color = BroadcastBorderSubtle)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                ActionCountButton(
                    icon = if (post.userLiked) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder,
                    count = post.likes,
                    tint = if (post.userLiked) BroadcastRose else DarkMuted,
                    contentDesc = "Like post",
                    onClick = onLike
                )
                ActionCountButton(
                    icon = Icons.Filled.Repeat,
                    count = post.reposts,
                    tint = if (post.userReposted) BroadcastEmerald else DarkMuted,
                    contentDesc = "Repost",
                    onClick = onRepost
                )
                ActionCountButton(
                    icon = Icons.Filled.ChatBubbleOutline,
                    count = post.replies,
                    tint = if (isReplying) BroadcastCyan else DarkMuted,
                    contentDesc = "Reply",
                    onClick = onToggleReply
                )
                IconButton(onClick = onShare) {
                    Icon(Icons.Filled.Share, contentDescription = "Copy post", tint = DarkMuted, modifier = Modifier.size(17.dp))
                }
            }

            // Reply thread
            if (post.repliesList.isNotEmpty()) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color.Black.copy(alpha = 0.25f))
                        .padding(8.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    post.repliesList.forEach { rep ->
                        Column {
                            Text(
                                text = "${rep.authorName} • ${rep.personaTag ?: rep.authorRole}",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (rep.authorRole == "rival_fan") BroadcastRose else BroadcastCyan
                            )
                            Text(rep.content, fontSize = 11.sp, color = Color.White.copy(alpha = 0.9f))
                        }
                    }
                }
            }

            if (isReplying) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    OutlinedTextField(
                        value = replyDraft,
                        onValueChange = onReplyDraftChange,
                        placeholder = { Text("Write official reply...", fontSize = 11.sp) },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    Button(
                        onClick = onSendReply,
                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastCyan, contentColor = Color(0xFF0F172A))
                    ) {
                        Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send reply", modifier = Modifier.size(16.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun ActionCountButton(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    count: Int,
    tint: Color,
    contentDesc: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .minimumInteractiveComponentSize()
            .clip(RoundedCornerShape(8.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 6.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Icon(icon, contentDescription = contentDesc, tint = tint, modifier = Modifier.size(17.dp))
        Text(SocialEngine.formatFollowerCount(count), fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = tint)
    }
}
