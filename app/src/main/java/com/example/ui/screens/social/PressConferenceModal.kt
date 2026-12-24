package com.example.ui.screens.social

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material.icons.filled.Refresh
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
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.CareerSaveData
import com.example.engine.RivalryEngine
import com.example.engine.SocialEngine
import com.example.model.LivePressEvaluation
import com.example.model.PressBriefingArchiveItem
import com.example.model.PressConferenceTopic
import com.example.model.PressPlayerPollRecord
import com.example.model.PressPromiseRecord
import com.example.model.PressReleaseDispatchResult
import com.example.model.PressRoomTabMode
import com.example.model.SikePoll
import com.example.model.SikePollOption
import com.example.model.SikePost
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBg
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun PressConferenceModal(
    save: CareerSaveData,
    topic: PressConferenceTopic,
    initialMode: PressRoomTabMode = PressRoomTabMode.LIVE_QA,
    onUpdateSave: (CareerSaveData, String) -> Unit,
    onDismiss: () -> Unit
) {
    var activeMode by remember { mutableStateOf(initialMode) }
    var customFocus by remember { mutableStateOf("") }
    var qaSession by remember(topic) { mutableStateOf(SocialEngine.startLivePressQA(topic, "", save)) }
    val answersById = remember(qaSession) { mutableStateMapOf<String, String>() }
    var qaEval by remember { mutableStateOf<LivePressEvaluation?>(null) }

    var announcementDraft by remember { mutableStateOf("") }
    var fanQuestionDraft by remember { mutableStateOf("What do you want to see most from our squad in upcoming games?") }
    var releaseResult by remember { mutableStateOf<PressReleaseDispatchResult?>(null) }

    val candidatePool = remember(save.allPlayers, save.teams, save.currentFormat) {
        RivalryEngine.buildFanPlayerPollCandidates(save.allPlayers, save.teams, save.currentFormat)
    }
    var selectedPollIds by remember(candidatePool) { mutableStateOf(candidatePool.take(3).map { it.playerId }) }
    var pollQuestionInput by remember { mutableStateOf("Which player deserves a bigger role next match?") }
    var activePoll by remember { mutableStateOf<PressPlayerPollRecord?>(null) }

    val userTeam = save.teams.firstOrNull { it.id == save.userTeamId }
    val pressMem = remember(save.pressMemory, save.popularity) { SocialEngine.ensurePressMemory(save) }

    fun publishPoll(poll: PressPlayerPollRecord, baseSave: CareerSaveData): CareerSaveData {
        val curMem = SocialEngine.ensurePressMemory(baseSave)
        val curSike = baseSave.sikeShareData?.takeIf { it.posts.isNotEmpty() } ?: SocialEngine.initSikeShareData(baseSave)
        val pollPost = SikePost(
            id = "post-poll-${poll.id}",
            authorName = "${userTeam?.name ?: "Franchise"} Official",
            authorHandle = SocialEngine.generateTeamHandle(userTeam?.name ?: "team"),
            authorRole = "team",
            personaTag = "FAN PLAYER POLL",
            isVerified = true,
            content = "${poll.pollQuestion}\n\n${poll.interestSummary}",
            likes = (poll.totalVotes * 0.14).toInt(),
            reposts = (poll.totalVotes * 0.04).toInt(),
            replies = 18,
            viralBadge = "FAN POLL",
            poll = SikePoll(
                id = poll.id,
                question = poll.pollQuestion,
                totalVotes = poll.totalVotes,
                options = poll.options.mapIndexed { idx, opt ->
                    SikePollOption(idx, "${opt.playerName} (${opt.pct}%)", opt.votes)
                }
            )
        )
        return baseSave.copy(
            pressMemory = curMem.copy(playerPolls = (listOf(poll) + curMem.playerPolls).take(20)),
            sikeShareData = curSike.copy(posts = (listOf(pollPost) + curSike.posts).take(80))
        )
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.82f))
                .padding(12.dp),
            contentAlignment = Alignment.Center
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 680.dp)
                    .fillMaxHeight(0.92f)
                    .clip(RoundedCornerShape(20.dp))
                    .background(BroadcastBg)
                    .border(1.dp, BroadcastCyan.copy(alpha = 0.45f), RoundedCornerShape(20.dp))
            ) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Brush.horizontalGradient(listOf(Color(0xFF083344), Color(0xFF0F172A))))
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.weight(1f)) {
                        Icon(Icons.Filled.Radio, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(22.dp))
                        Column {
                            Text(
                                text = "${save.currentFormat.shortLabel} MEDIA ROOM • BUZZ ${pressMem.currentBuzzPct}%",
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                color = BroadcastAmber
                            )
                            Text(
                                text = topic.title.uppercase(),
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 20.sp,
                                color = Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                    IconButton(onClick = onDismiss, modifier = Modifier.testTag("press_close_button")) {
                        Icon(Icons.Filled.Close, contentDescription = "Close press room", tint = Color.White)
                    }
                }

                // Mode Switcher
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(DarkBadgeBg)
                        .padding(horizontal = 14.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    FilterChip(
                        selected = activeMode == PressRoomTabMode.LIVE_QA,
                        onClick = { activeMode = PressRoomTabMode.LIVE_QA },
                        leadingIcon = { Icon(Icons.Filled.Mic, contentDescription = null, modifier = Modifier.size(15.dp)) },
                        label = { Text("Live Q&A", fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastCyan,
                            selectedLabelColor = Color(0xFF0F172A),
                            selectedLeadingIconColor = Color(0xFF0F172A),
                            containerColor = Color.Black.copy(alpha = 0.3f),
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("press_mode_qa")
                    )
                    FilterChip(
                        selected = activeMode == PressRoomTabMode.PRESS_RELEASE,
                        onClick = { activeMode = PressRoomTabMode.PRESS_RELEASE },
                        leadingIcon = { Icon(Icons.Filled.Campaign, contentDescription = null, modifier = Modifier.size(15.dp)) },
                        label = { Text("Press Release", fontSize = 11.sp, fontWeight = FontWeight.Bold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BroadcastAmber,
                            selectedLabelColor = Color(0xFF0F172A),
                            selectedLeadingIconColor = Color(0xFF0F172A),
                            containerColor = Color.Black.copy(alpha = 0.3f),
                            labelColor = DarkMuted
                        ),
                        modifier = Modifier.testTag("press_mode_release")
                    )
                    if (pressMem.promises.isNotEmpty()) {
                        Spacer(Modifier.weight(1f))
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                            Icon(Icons.Filled.Bookmark, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(13.dp))
                            Text("${pressMem.promises.size}", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastAmber)
                        }
                    }
                }

                // Body
                LazyColumn(
                    modifier = Modifier.weight(1f).padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    if (activeMode == PressRoomTabMode.LIVE_QA) {
                        if (qaEval == null) {
                            item {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                    OutlinedTextField(
                                        value = customFocus,
                                        onValueChange = { customFocus = it },
                                        placeholder = { Text("Optional journalist angle...", fontSize = 11.sp) },
                                        singleLine = true,
                                        modifier = Modifier.weight(1f)
                                    )
                                    OutlinedButton(onClick = {
                                        qaSession = SocialEngine.startLivePressQA(topic, customFocus, save)
                                        answersById.clear()
                                    }) {
                                        Icon(Icons.Filled.Refresh, contentDescription = "New questions", tint = BroadcastCyan, modifier = Modifier.size(16.dp))
                                    }
                                }
                            }
                            qaSession.questions.forEachIndexed { idx, q ->
                                item(key = q.id) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(14.dp))
                                            .background(DarkBadgeBg)
                                            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(14.dp))
                                            .padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                            Text("Q${idx + 1} • ${q.speakerName} (${q.speakerOutlet})", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = BroadcastCyan)
                                            Text(q.memoryCallback, fontFamily = JetBrainsMonoFamily, fontSize = 9.sp, color = BroadcastAmber)
                                        }
                                        Text("\"${q.question}\"", fontSize = 13.sp, color = Color.White, fontWeight = FontWeight.Medium)
                                        Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                            q.quickOptions.forEach { opt ->
                                                val clean = opt.text.trim('"')
                                                val selected = answersById[q.id] == clean
                                                Text(
                                                    text = opt.label,
                                                    fontSize = 10.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    color = if (selected) Color(0xFF0F172A) else Color.White,
                                                    modifier = Modifier
                                                        .minimumInteractiveComponentSize()
                                                        .clip(RoundedCornerShape(8.dp))
                                                        .background(if (selected) BroadcastCyan else Color.Black.copy(alpha = 0.4f))
                                                        .border(1.dp, if (selected) BroadcastCyan else BroadcastBorderSubtle, RoundedCornerShape(8.dp))
                                                        .clickable { answersById[q.id] = clean }
                                                        .padding(horizontal = 10.dp, vertical = 6.dp)
                                                )
                                            }
                                        }
                                        OutlinedTextField(
                                            value = answersById[q.id].orEmpty(),
                                            onValueChange = { answersById[q.id] = it },
                                            placeholder = { Text("Tap a stance above or type your quote...", fontSize = 11.sp) },
                                            minLines = 2,
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                    }
                                }
                            }
                            item {
                                Button(
                                    onClick = {
                                        val pairs = qaSession.questions.map { q ->
                                            q to answersById[q.id].orEmpty().trim().ifBlank { "No comment — letting our cricket do the talking." }
                                        }
                                        val evaluation = SocialEngine.evaluateLivePressQA(topic, pairs, save)
                                        qaEval = evaluation

                                        val curMem = SocialEngine.ensurePressMemory(save)
                                        val curSike = save.sikeShareData?.takeIf { it.posts.isNotEmpty() } ?: SocialEngine.initSikeShareData(save)
                                        val transcriptPost = SikePost(
                                            id = "post-qa-${System.currentTimeMillis()}",
                                            authorName = "${userTeam?.name ?: "Manager"} Official",
                                            authorHandle = SocialEngine.generateTeamHandle(userTeam?.name ?: "manager"),
                                            authorRole = "team",
                                            personaTag = topic.title,
                                            isVerified = true,
                                            content = "PRESS ROOM DISPATCH (${save.currentFormat.shortLabel}):\n" +
                                                pairs.take(2).mapIndexed { i, (q, a) -> "Q${i + 1}: ${q.question.take(70)}...\nA: \"$a\"" }.joinToString("\n"),
                                            likes = 1520,
                                            reposts = 340,
                                            replies = evaluation.socialReactions.size,
                                            viralBadge = "PRESS Q&A"
                                        )
                                        val newPromises = evaluation.extractedPromises.mapIndexed { i, ep ->
                                            PressPromiseRecord("prom-${System.currentTimeMillis()}-$i", save.currentSeason, save.currentFormat, topic.name, ep.journalistName, ep.promiseText)
                                        }
                                        val archive = PressBriefingArchiveItem(
                                            id = "brief-${System.currentTimeMillis()}",
                                            season = save.currentSeason,
                                            format = save.currentFormat,
                                            mode = "LIVE_QA",
                                            topic = topic.name,
                                            headline = evaluation.mediaHeadlines.firstOrNull()?.headline ?: "Press Briefing",
                                            summary = pairs.joinToString(" | ") { "${it.first.speakerName}: ${it.second}" },
                                            buzzDelta = evaluation.buzzBoost,
                                            qaCount = pairs.size,
                                            promisesMade = newPromises.map { it.promiseText },
                                            timestamp = "Season ${save.currentSeason}"
                                        )
                                        var nextSave = save.copy(
                                            popularity = (save.popularity + evaluation.fanImpact).coerceIn(10, 100),
                                            pressMemory = curMem.copy(
                                                currentBuzzPct = (curMem.currentBuzzPct + evaluation.buzzBoost).coerceIn(5, 100),
                                                askedQuestions = (curMem.askedQuestions + qaSession.questions.map { it.question }).distinct().takeLast(60),
                                                promises = (newPromises + curMem.promises).take(20),
                                                briefings = (listOf(archive) + curMem.briefings).take(20)
                                            ),
                                            sikeShareData = curSike.copy(
                                                fanMemory = SocialEngine.recordFanMemoryEvent(
                                                    curSike.fanMemory,
                                                    save.currentSeason,
                                                    save.currentFormat,
                                                    listOf(save.userTeamId),
                                                    "PRESS",
                                                    "Presser (${topic.title}): ${evaluation.mediaHeadlines.firstOrNull()?.headline.orEmpty()}",
                                                    if (evaluation.fanImpact >= 0) "positive" else "negative"
                                                ),
                                                posts = (listOf(transcriptPost) + evaluation.socialReactions + curSike.posts).take(80)
                                            )
                                        )
                                        // Automatically launch audience poll
                                        val chosen = candidatePool.filter { it.playerId in selectedPollIds }.ifEmpty { candidatePool.take(3) }
                                        if (chosen.size >= 2) {
                                            val poll = SocialEngine.runAudiencePlayerPoll(pollQuestionInput, chosen, nextSave)
                                            activePoll = poll
                                            nextSave = publishPoll(poll, nextSave)
                                        }
                                        onUpdateSave(
                                            nextSave,
                                            "Press conference wrapped! Buzz ${if (evaluation.buzzBoost >= 0) "+" else ""}${evaluation.buzzBoost}%"
                                        )
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastCyan, contentColor = Color(0xFF0F172A)),
                                    modifier = Modifier.fillMaxWidth().testTag("press_submit_qa_button")
                                ) {
                                    Icon(Icons.AutoMirrored.Filled.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.size(6.dp))
                                    Text("PUBLISH ANSWERS TO PRESS", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                                }
                            }
                        } else {
                            val ev = qaEval!!
                            item {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(BroadcastEmerald.copy(alpha = 0.14f))
                                        .border(1.dp, BroadcastEmerald.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                                        .padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(18.dp))
                                        Text("PUBLISHED TO SIKE SHARE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 17.sp, color = BroadcastEmerald)
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Text("Buzz ${if (ev.buzzBoost >= 0) "+" else ""}${ev.buzzBoost}%", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                                        Text("Fans ${if (ev.fanImpact >= 0) "+" else ""}${ev.fanImpact}%", fontFamily = JetBrainsMonoFamily, fontSize = 11.sp, color = BroadcastEmerald, fontWeight = FontWeight.Bold)
                                    }
                                    ev.mediaHeadlines.forEach { mh ->
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                            Icon(Icons.Filled.Newspaper, contentDescription = null, tint = BroadcastCyan, modifier = Modifier.size(14.dp))
                                            Text(mh.headline, fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                    HorizontalDivider(color = BroadcastBorderSubtle)
                                    ev.roomReactions.forEach { rr ->
                                        Text("${rr.speakerName} (${rr.mood.uppercase()}): ${rr.note}", fontSize = 11.sp, color = DarkMuted)
                                    }
                                    ev.rivalStances.forEach { rs ->
                                        Text("${rs.teamName}: \"${rs.take}\"", fontSize = 11.sp, color = BroadcastRose)
                                    }
                                }
                            }
                        }
                    } else {
                        // Press Release Mode
                        item {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                OutlinedTextField(
                                    value = announcementDraft,
                                    onValueChange = { announcementDraft = it },
                                    label = { Text("Official Club Statement") },
                                    placeholder = { Text("Announce lineup vision, signing intent, or derby message...") },
                                    minLines = 3,
                                    modifier = Modifier.fillMaxWidth().testTag("press_release_input")
                                )
                                OutlinedTextField(
                                    value = fanQuestionDraft,
                                    onValueChange = { fanQuestionDraft = it },
                                    label = { Text("Question for Supporters") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Button(
                                    onClick = {
                                        val txt = announcementDraft.trim()
                                        if (txt.isBlank()) return@Button
                                        val res = SocialEngine.publishOfficialPressRelease(txt, fanQuestionDraft, save)
                                        releaseResult = res
                                        val curMem = SocialEngine.ensurePressMemory(save)
                                        val curSike = save.sikeShareData?.takeIf { it.posts.isNotEmpty() } ?: SocialEngine.initSikeShareData(save)
                                        val relPost = SikePost(
                                            id = "post-rel-${System.currentTimeMillis()}",
                                            authorName = "${userTeam?.name ?: "Franchise"} Official",
                                            authorHandle = SocialEngine.generateTeamHandle(userTeam?.name ?: "team"),
                                            authorRole = "team",
                                            isVerified = true,
                                            isPressRelease = true,
                                            content = "OFFICIAL PRESS RELEASE:\n$txt\n\nFan Question: \"${fanQuestionDraft.trim()}\"",
                                            likes = 2150,
                                            reposts = 540,
                                            replies = res.vocalResponses.size,
                                            viralBadge = "CLUB DISPATCH"
                                        )
                                        val crowdPosts = res.vocalResponses.mapIndexed { i, v ->
                                            SikePost(
                                                id = "post-crowd-${System.currentTimeMillis()}-$i",
                                                authorName = v.personaName,
                                                authorHandle = v.personaHandle,
                                                authorRole = if (v.category.contains("Rival", true)) "rival_fan" else if (v.category.contains("Meme", true)) "meme" else "fan",
                                                personaTag = v.category,
                                                content = "${v.directAnswer} (Wish: ${v.wish})",
                                                likes = 420 + i * 160,
                                                reposts = 90 + i * 35,
                                                replies = 20 + i * 8
                                            )
                                        }
                                        val archive = PressBriefingArchiveItem(
                                            id = "brief-rel-${System.currentTimeMillis()}",
                                            season = save.currentSeason,
                                            format = save.currentFormat,
                                            mode = "PRESS_RELEASE",
                                            topic = "OFFICIAL_DISPATCH",
                                            headline = res.mediaHeadlines.firstOrNull()?.headline ?: txt.take(64),
                                            summary = res.desiresSynthesis,
                                            buzzDelta = res.buzzBoost,
                                            timestamp = "Season ${save.currentSeason}"
                                        )
                                        onUpdateSave(
                                            save.copy(
                                                popularity = (save.popularity + res.fanImpact).coerceIn(10, 100),
                                                pressMemory = curMem.copy(
                                                    currentBuzzPct = (curMem.currentBuzzPct + res.buzzBoost).coerceIn(5, 100),
                                                    expectationNotes = (res.journalistTakes.map { "${it.journalistName}: ${it.expectationLogged}" } + curMem.expectationNotes).take(20),
                                                    briefings = (listOf(archive) + curMem.briefings).take(20)
                                                ),
                                                sikeShareData = curSike.copy(posts = (listOf(relPost) + crowdPosts + curSike.posts).take(80))
                                            ),
                                            "Press release published! Crowd Buzz +${res.buzzBoost}%"
                                        )
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastAmber, contentColor = Color(0xFF0F172A)),
                                    modifier = Modifier.fillMaxWidth().testTag("press_publish_release_button")
                                ) {
                                    Text("DISPATCH PRESS RELEASE", fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                                }
                            }
                        }
                        releaseResult?.let { res ->
                            item {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(DarkBadgeBg)
                                        .border(1.dp, BroadcastAmber.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                                        .padding(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text("CROWD SYNTHESIS", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                                    Text(res.desiresSynthesis, fontSize = 12.sp, color = Color.White)
                                    res.vocalResponses.forEach { vr ->
                                        Text("${vr.personaName} (${vr.category}): ${vr.directAnswer}", fontSize = 11.sp, color = DarkMuted)
                                    }
                                }
                            }
                        }
                    }

                    // Audience Player-Wish Poll Panel (available in both modes)
                    item {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(BroadcastEmerald.copy(alpha = 0.08f))
                                .border(1.dp, BroadcastEmerald.copy(alpha = 0.35f), RoundedCornerShape(14.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Filled.Groups, contentDescription = null, tint = BroadcastEmerald, modifier = Modifier.size(16.dp))
                                Text("AUDIENCE PLAYER-WISH POLL", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = BroadcastEmerald)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                OutlinedTextField(
                                    value = pollQuestionInput,
                                    onValueChange = { pollQuestionInput = it },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                                Button(
                                    onClick = {
                                        val chosen = candidatePool.filter { it.playerId in selectedPollIds }.ifEmpty { candidatePool.take(3) }
                                        if (chosen.size >= 2) {
                                            val poll = SocialEngine.runAudiencePlayerPoll(pollQuestionInput, chosen, save)
                                            activePoll = poll
                                            val updated = publishPoll(poll, save)
                                            onUpdateSave(updated, "Fan poll closed! ${poll.options.firstOrNull()?.playerName ?: "Top pick"} leads!")
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald, contentColor = Color(0xFF0F172A))
                                ) {
                                    Text("Poll", fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                }
                            }
                            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                candidatePool.forEach { cand ->
                                    val sel = cand.playerId in selectedPollIds
                                    FilterChip(
                                        selected = sel,
                                        onClick = {
                                            selectedPollIds = if (sel) selectedPollIds - cand.playerId
                                            else (selectedPollIds + cand.playerId).takeLast(4)
                                        },
                                        label = { Text(cand.playerName, fontSize = 10.sp) }
                                    )
                                }
                            }
                            activePoll?.let { poll ->
                                HorizontalDivider(color = BroadcastBorderSubtle)
                                Text(poll.interestSummary, fontSize = 11.sp, color = BroadcastCyan, fontWeight = FontWeight.Bold)
                                poll.options.forEachIndexed { idx, opt ->
                                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("${if (idx == 0) "#1 " else ""}${opt.playerName} • ${opt.role}", fontSize = 11.sp, color = Color.White, fontWeight = FontWeight.SemiBold)
                                            Text("${opt.pct}% (${opt.votes})", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = BroadcastAmber)
                                        }
                                        LinearProgressIndicator(
                                            progress = { (opt.pct / 100f).coerceIn(0.04f, 1f) },
                                            modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(3.dp)),
                                            color = if (idx == 0) BroadcastEmerald else BroadcastCyan,
                                            trackColor = Color.White.copy(alpha = 0.1f)
                                        )
                                    }
                                }
                                Text("Top Fan: ${poll.topFanTake}", fontSize = 10.sp, color = BroadcastEmerald)
                                Text("Rival Troll: ${poll.rivalTrollTake}", fontSize = 10.sp, color = BroadcastRose)
                            }
                        }
                    }
                    item { Spacer(Modifier.height(6.dp)) }
                }
            }
        }
    }
}
