package com.example.ui.screens.squad

import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Shuffle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.FaceCatalog
import com.example.data.PlayerImageStore
import com.example.model.BattingStyle
import com.example.model.Format
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.PlayerStats
import com.example.model.TeamKit
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.PlayerAvatar
import com.example.ui.components.RolePill
import com.example.ui.components.SectionHeading
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor
import kotlinx.coroutines.launch

@Composable
fun PlayerEditorScreen(
    allPlayers: List<Player>,
    initialPlayer: Player?,
    userTeamKit: TeamKit?,
    onSavePlayer: (Player, Boolean) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var draft by remember(initialPlayer?.id) { mutableStateOf(initialPlayer) }
    var isCreating by remember { mutableStateOf(false) }
    var pickerQuery by remember { mutableStateOf("") }
    var subTab by remember { mutableStateOf("profile") }
    var statsFormat by remember { mutableStateOf(Format.T20) }
    var faceOpen by remember { mutableStateOf(false) }
    var statusMessage by remember { mutableStateOf<String?>(null) }

    BackHandler {
        if (draft != null && initialPlayer == null) {
            draft = null
            isCreating = false
        } else {
            onBack()
        }
    }

    // Zero-permission Android Photo Picker for changing/uploading player images
    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        val current = draft ?: return@rememberLauncherForActivityResult
        if (uri != null) {
            scope.launch {
                val savedPath = PlayerImageStore.savePlayerImage(context, current.id, uri)
                if (savedPath != null) {
                    draft = current.copy(imageUri = savedPath)
                    statusMessage = "Photo updated — tap Save to keep"
                } else {
                    statusMessage = "Could not read selected image"
                }
            }
        }
    }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = BroadcastEmerald,
        unfocusedBorderColor = BroadcastBorderSubtle,
        focusedTextColor = Color.White,
        unfocusedTextColor = Color.White,
        focusedLabelColor = BroadcastEmerald,
        unfocusedLabelColor = DarkMuted,
        cursorColor = BroadcastEmerald
    )

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Top bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 680.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(
                    onClick = {
                        if (draft != null && initialPlayer == null) {
                            draft = null
                            isCreating = false
                        } else {
                            onBack()
                        }
                    },
                    modifier = Modifier.testTag("editor_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = Color.White
                    )
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.editor_title).uppercase(),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                        letterSpacing = 1.2.sp,
                        color = Color.White
                    )
                    Text(
                        text = if (isCreating) "NEW PLAYER" else (draft?.name?.ifBlank { "SELECT PLAYER" } ?: "SELECT PLAYER"),
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        color = BroadcastAmber
                    )
                }
                if (draft != null) {
                    Button(
                        onClick = {
                            val current = draft ?: return@Button
                            val cleaned = current.copy(name = current.name.ifBlank { "New Player" })
                            onSavePlayer(cleaned, isCreating)
                            statusMessage = "Saved to career file"
                            isCreating = false
                        },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald),
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                        modifier = Modifier.testTag("editor_save_button")
                    ) {
                        Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp), tint = Color(0xFF052E16))
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = stringResource(R.string.action_save).uppercase(),
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 15.sp,
                            color = Color(0xFF052E16)
                        )
                    }
                } else {
                    IconButton(
                        onClick = {
                            isCreating = true
                            draft = Player(
                                id = "new-player-${System.currentTimeMillis()}",
                                name = "",
                                age = 22,
                                nationality = "Pakistan",
                                role = PlayerRole.BATSMAN,
                                battingSkill = 60,
                                secondarySkill = 20,
                                style = BattingStyle.NORMAL,
                                jerseyNumber = 18
                            )
                        },
                        modifier = Modifier.testTag("editor_add_player_button")
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = stringResource(R.string.action_add_player), tint = BroadcastEmerald)
                    }
                }
            }

            if (statusMessage != null) {
                Spacer(Modifier.height(6.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 680.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(BroadcastEmerald.copy(alpha = 0.2f))
                        .border(1.dp, BroadcastEmerald.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                        .padding(horizontal = 12.dp, vertical = 7.dp)
                ) {
                    Text(
                        text = statusMessage.orEmpty(),
                        color = BroadcastEmerald,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }

            Spacer(Modifier.height(8.dp))

            val current = draft
            if (current == null) {
                // Player Picker List
                OutlinedTextField(
                    value = pickerQuery,
                    onValueChange = { pickerQuery = it },
                    placeholder = { Text("Search ${allPlayers.size} players to edit...", color = DarkMuted) },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = DarkMuted) },
                    singleLine = true,
                    colors = fieldColors,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 680.dp)
                        .testTag("editor_search_input")
                )
                Spacer(Modifier.height(10.dp))
                val filtered = remember(allPlayers, pickerQuery) {
                    val q = pickerQuery.trim().lowercase()
                    allPlayers.filter {
                        q.isEmpty() || it.name.lowercase().contains(q) || it.nationality.lowercase().contains(q)
                    }.sortedByDescending { it.battingSkill + it.secondarySkill }
                }
                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                        .widthIn(max = 680.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    contentPadding = PaddingValues(bottom = 24.dp)
                ) {
                    items(filtered, key = { it.id }) { p ->
                        BroadcastGlassCard(cornerRadius = 12.dp) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        isCreating = false
                                        statusMessage = null
                                        draft = p
                                    }
                                    .padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                PlayerAvatar(player = p, size = 48.dp, kit = userTeamKit)
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = p.name,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 15.sp,
                                        color = Color.White
                                    )
                                    Text(
                                        text = "${p.nationality} · ${p.teamName ?: "Free Agent"}",
                                        fontSize = 11.sp,
                                        color = DarkMuted
                                    )
                                }
                                RolePill(p.role)
                                Column(horizontalAlignment = Alignment.End) {
                                    Text(
                                        text = "${p.battingSkill}/${p.secondarySkill}",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp,
                                        color = BroadcastAmber
                                    )
                                    Text(
                                        text = if (!p.imageUri.isNullOrBlank()) "PHOTO" else "FACE",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontSize = 9.sp,
                                        color = if (!p.imageUri.isNullOrBlank()) BroadcastEmerald else DarkMuted
                                    )
                                }
                            }
                        }
                    }
                }
            } else {
                // Sub-tab switcher
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 680.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(Color(0x55000000))
                        .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(10.dp))
                        .padding(4.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf("profile" to "PROFILE & IMAGE", "stats" to "CAREER STATS").forEach { (id, label) ->
                        val active = subTab == id
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) BroadcastFuchsia else Color.Transparent)
                                .clickable { subTab = id }
                                .padding(vertical = 10.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = label,
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                letterSpacing = 0.8.sp,
                                color = if (active) Color.White else DarkMuted
                            )
                        }
                    }
                }

                Spacer(Modifier.height(10.dp))

                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                        .widthIn(max = 680.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    contentPadding = PaddingValues(bottom = 28.dp)
                ) {
                    if (subTab == "profile") {
                        // Prominent Player Image Card (Photo Picker + Reset + Randomize Face)
                        item {
                            BroadcastGlassCard(cornerRadius = 16.dp, borderColor = BroadcastEmerald.copy(alpha = 0.45f)) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .clickable {
                                                photoPickerLauncher.launch(
                                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                                )
                                            }
                                            .testTag("editor_player_image_box")
                                    ) {
                                        PlayerAvatar(
                                            player = current,
                                            size = 96.dp,
                                            cornerRadius = 16.dp,
                                            kit = userTeamKit,
                                            overrideImageUri = current.imageUri,
                                            overrideFace = current.faceAttributes,
                                            borderColor = BroadcastEmerald,
                                            borderWidth = 2.dp
                                        )
                                        Box(
                                            modifier = Modifier
                                                .align(Alignment.BottomEnd)
                                                .padding(4.dp)
                                                .size(28.dp)
                                                .clip(CircleShape)
                                                .background(BroadcastEmerald),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(
                                                imageVector = Icons.Filled.CameraAlt,
                                                contentDescription = stringResource(R.string.cd_change_player_photo),
                                                tint = Color(0xFF052E16),
                                                modifier = Modifier.size(16.dp)
                                            )
                                        }
                                    }

                                    Column(
                                        modifier = Modifier.weight(1f),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Text(
                                            text = "PLAYER PHOTO",
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 18.sp,
                                            color = Color.White
                                        )
                                        Text(
                                            text = if (!current.imageUri.isNullOrBlank())
                                                "Custom photo active. Tap to replace."
                                            else
                                                "Using procedural portrait. Upload a real photo from your device.",
                                            fontSize = 11.sp,
                                            color = DarkMuted,
                                            lineHeight = 15.sp
                                        )
                                        Button(
                                            onClick = {
                                                photoPickerLauncher.launch(
                                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                                )
                                            },
                                            shape = RoundedCornerShape(10.dp),
                                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastEmerald),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .testTag("editor_change_photo_button")
                                        ) {
                                            Icon(Icons.Filled.CameraAlt, contentDescription = null, tint = Color(0xFF052E16), modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(6.dp))
                                            Text(
                                                text = stringResource(R.string.editor_change_photo).uppercase(),
                                                fontFamily = BarlowCondensedFamily,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 14.sp,
                                                color = Color(0xFF052E16)
                                            )
                                        }
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            if (!current.imageUri.isNullOrBlank()) {
                                                OutlinedButton(
                                                    onClick = {
                                                        val oldPath = current.imageUri
                                                        draft = current.copy(imageUri = null)
                                                        scope.launch { PlayerImageStore.deleteImage(oldPath) }
                                                        statusMessage = "Reverted to procedural portrait"
                                                    },
                                                    shape = RoundedCornerShape(8.dp),
                                                    border = BorderStroke(1.dp, Color(0xFFF43F5E).copy(alpha = 0.6f)),
                                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                                                    modifier = Modifier.testTag("editor_remove_photo_button")
                                                ) {
                                                    Icon(Icons.Filled.Delete, contentDescription = null, tint = Color(0xFFF43F5E), modifier = Modifier.size(14.dp))
                                                    Spacer(Modifier.width(4.dp))
                                                    Text("REMOVE", fontSize = 11.sp, color = Color(0xFFF43F5E), fontWeight = FontWeight.Bold)
                                                }
                                            }
                                            OutlinedButton(
                                                onClick = {
                                                    draft = current.copy(
                                                        imageUri = null,
                                                        faceAttributes = FaceCatalog.randomizeAttributes()
                                                    )
                                                    statusMessage = "Generated new procedural face"
                                                },
                                                shape = RoundedCornerShape(8.dp),
                                                border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.55f)),
                                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                                                modifier = Modifier.testTag("editor_randomize_face_button")
                                            ) {
                                                Icon(Icons.Filled.Shuffle, contentDescription = null, tint = BroadcastAmber, modifier = Modifier.size(14.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text("RANDOM FACE", fontSize = 11.sp, color = BroadcastAmber, fontWeight = FontWeight.Bold)
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        // Expandable Procedural Face Customizer
                        item {
                            BroadcastGlassCard(cornerRadius = 14.dp) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .minimumInteractiveComponentSize()
                                            .clickable { faceOpen = !faceOpen },
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        SectionHeading("Face Studio Customizer", BroadcastFuchsia, Modifier.weight(1f))
                                        Icon(
                                            imageVector = if (faceOpen) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore,
                                            contentDescription = "Toggle face studio",
                                            tint = Color.White
                                        )
                                    }
                                    if (faceOpen) {
                                        Spacer(Modifier.height(10.dp))
                                        Text("PRESETS", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                        Spacer(Modifier.height(6.dp))
                                        Row(
                                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                                        ) {
                                            FaceCatalog.REALISTIC_FACE_PRESETS.forEach { preset ->
                                                FilterChip(
                                                    selected = current.faceAttributes.presetId == preset.id,
                                                    onClick = {
                                                        draft = current.copy(imageUri = null, faceAttributes = preset.attributes)
                                                    },
                                                    label = { Text(preset.name, fontSize = 11.sp) },
                                                    colors = FilterChipDefaults.filterChipColors(
                                                        selectedContainerColor = BroadcastFuchsia,
                                                        selectedLabelColor = Color.White
                                                    )
                                                )
                                            }
                                        }

                                        Spacer(Modifier.height(10.dp))
                                        Text("SKIN TONE", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                        Spacer(Modifier.height(6.dp))
                                        Row(
                                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            FaceCatalog.SKIN_TONES.forEach { tone ->
                                                val selected = current.faceAttributes.skinToneId == tone.id
                                                Box(
                                                    modifier = Modifier
                                                        .minimumInteractiveComponentSize()
                                                        .size(34.dp)
                                                        .clip(CircleShape)
                                                        .background(parseHexColor(tone.base))
                                                        .border(
                                                            width = if (selected) 3.dp else 1.dp,
                                                            color = if (selected) BroadcastEmerald else Color.White.copy(alpha = 0.35f),
                                                            shape = CircleShape
                                                        )
                                                        .clickable {
                                                            draft = current.copy(
                                                                faceAttributes = current.faceAttributes.copy(
                                                                    skinToneId = tone.id,
                                                                    skinTone = tone.base
                                                                )
                                                            )
                                                        }
                                                )
                                            }
                                        }

                                        Spacer(Modifier.height(10.dp))
                                        FaceOptionRow("HAIR STYLE", FaceCatalog.HAIR_STYLES.map { it.id to it.name }, current.faceAttributes.hairStyle) { id ->
                                            draft = current.copy(faceAttributes = current.faceAttributes.copy(hairStyle = id))
                                        }
                                        Spacer(Modifier.height(8.dp))
                                        FaceOptionRow("BEARD", FaceCatalog.BEARD_STYLES.map { it.id to it.name }, current.faceAttributes.beardStyle) { id ->
                                            draft = current.copy(faceAttributes = current.faceAttributes.copy(beardStyle = id))
                                        }
                                        Spacer(Modifier.height(8.dp))
                                        FaceOptionRow("HEADGEAR", FaceCatalog.HEADGEAR_OPTIONS.map { it.id to it.name }, current.faceAttributes.headgear) { id ->
                                            draft = current.copy(faceAttributes = current.faceAttributes.copy(headgear = id))
                                        }
                                        Spacer(Modifier.height(8.dp))
                                        FaceOptionRow("EXPRESSION", FaceCatalog.EXPRESSIONS.map { it.id to it.name }, current.faceAttributes.expression) { id ->
                                            draft = current.copy(faceAttributes = current.faceAttributes.copy(expression = id))
                                        }
                                    }
                                }
                            }
                        }

                        // Basic Identity & Ratings
                        item {
                            BroadcastGlassCard(cornerRadius = 14.dp) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    SectionHeading("Identity & Skills")
                                    OutlinedTextField(
                                        value = current.name,
                                        onValueChange = { draft = current.copy(name = it) },
                                        label = { Text("Player Name") },
                                        singleLine = true,
                                        colors = fieldColors,
                                        modifier = Modifier.fillMaxWidth().testTag("editor_name_input")
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedTextField(
                                            value = current.nationality,
                                            onValueChange = { draft = current.copy(nationality = it) },
                                            label = { Text("Nationality") },
                                            singleLine = true,
                                            colors = fieldColors,
                                            modifier = Modifier.weight(1f)
                                        )
                                        OutlinedTextField(
                                            value = current.age.toString(),
                                            onValueChange = { txt ->
                                                draft = current.copy(age = txt.filter(Char::isDigit).toIntOrNull() ?: current.age)
                                            },
                                            label = { Text("Age") },
                                            singleLine = true,
                                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                            colors = fieldColors,
                                            modifier = Modifier.width(80.dp)
                                        )
                                        OutlinedTextField(
                                            value = (current.jerseyNumber ?: 0).toString(),
                                            onValueChange = { txt ->
                                                draft = current.copy(jerseyNumber = txt.filter(Char::isDigit).toIntOrNull())
                                            },
                                            label = { Text("#No") },
                                            singleLine = true,
                                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                            colors = fieldColors,
                                            modifier = Modifier.width(80.dp)
                                        )
                                    }

                                    Text("ROLE", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                    Row(
                                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        PlayerRole.entries.forEach { role ->
                                            FilterChip(
                                                selected = current.role == role,
                                                onClick = { draft = current.copy(role = role) },
                                                label = { Text(role.label, fontSize = 11.sp) },
                                                colors = FilterChipDefaults.filterChipColors(
                                                    selectedContainerColor = BroadcastAmber,
                                                    selectedLabelColor = Color.Black
                                                )
                                            )
                                        }
                                    }

                                    Text("BATTING STYLE", fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        BattingStyle.entries.forEach { st ->
                                            FilterChip(
                                                selected = current.style == st,
                                                onClick = { draft = current.copy(style = st) },
                                                label = { Text(st.name.lowercase().replaceFirstChar { it.uppercase() }, fontSize = 11.sp) },
                                                colors = FilterChipDefaults.filterChipColors(
                                                    selectedContainerColor = BroadcastEmerald,
                                                    selectedLabelColor = Color(0xFF052E16)
                                                )
                                            )
                                        }
                                    }

                                    SkillSlider("Batting Skill", current.battingSkill, Color(0xFF38BDF8)) {
                                        draft = current.copy(battingSkill = it)
                                    }
                                    SkillSlider("Bowling / Keeping Skill", current.secondarySkill, BroadcastFuchsia) {
                                        draft = current.copy(secondarySkill = it)
                                    }
                                    SkillSlider("Form", current.form, BroadcastEmerald) {
                                        draft = current.copy(form = it)
                                    }
                                    SkillSlider("Potential", current.potential, BroadcastAmber) {
                                        draft = current.copy(potential = it)
                                    }
                                }
                            }
                        }

                        // Traits Toggles
                        item {
                            BroadcastGlassCard(cornerRadius = 14.dp) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    SectionHeading("Tactical Traits")
                                    TraitToggle("Overseas / Foreign Player", current.isForeign) { draft = current.copy(isForeign = it) }
                                    TraitToggle("Opening Batter", current.isOpener) { draft = current.copy(isOpener = it) }
                                    TraitToggle("Finisher", current.isFinisher) { draft = current.copy(isFinisher = it) }
                                    TraitToggle("Power Hitter", current.isPowerHitter) { draft = current.copy(isPowerHitter = it) }
                                    TraitToggle("Powerplay Bowler", current.isPowerplayBowler) { draft = current.copy(isPowerplayBowler = it) }
                                    TraitToggle("Death Bowler", current.isDeathBowler) { draft = current.copy(isDeathBowler = it) }
                                }
                            }
                        }
                    } else {
                        // Career Stats Editor
                        item {
                            BroadcastGlassCard(cornerRadius = 14.dp) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    SectionHeading("Edit Career Stats by Format")
                                    Row(
                                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD).forEach { f ->
                                            FilterChip(
                                                selected = statsFormat == f,
                                                onClick = { statsFormat = f },
                                                label = { Text(f.shortLabel, fontSize = 12.sp, fontWeight = FontWeight.Bold) },
                                                colors = FilterChipDefaults.filterChipColors(
                                                    selectedContainerColor = BroadcastAmber,
                                                    selectedLabelColor = Color.Black
                                                )
                                            )
                                        }
                                    }

                                    val st = current.stats[statsFormat] ?: PlayerStats()
                                    fun updateStats(block: (PlayerStats) -> PlayerStats) {
                                        val nextMap = current.stats.toMutableMap()
                                        nextMap[statsFormat] = block(st)
                                        draft = current.copy(stats = nextMap)
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        NumStatField("Matches", st.matches, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(matches = v) } }
                                        NumStatField("Runs", st.runs, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(runs = v) } }
                                        NumStatField("High Score", st.highestScore, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(highestScore = v) } }
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        NumStatField("100s", st.hundreds, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(hundreds = v) } }
                                        NumStatField("50s", st.fifties, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(fifties = v) } }
                                        NumStatField("Sixes", st.sixes, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(sixes = v) } }
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        NumStatField("Wickets", st.wickets, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(wickets = v) } }
                                        NumStatField("Catches", st.catches, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(catches = v) } }
                                        NumStatField("MoM", st.manOfTheMatchAwards, fieldColors, Modifier.weight(1f)) { v -> updateStats { it.copy(manOfTheMatchAwards = v) } }
                                    }
                                    OutlinedTextField(
                                        value = st.bestBowling,
                                        onValueChange = { txt -> updateStats { it.copy(bestBowling = txt) } },
                                        label = { Text("Best Bowling (e.g. 4/22)") },
                                        singleLine = true,
                                        colors = fieldColors,
                                        modifier = Modifier.fillMaxWidth()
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

@Composable
private fun FaceOptionRow(
    title: String,
    options: List<Pair<String, String>>,
    selectedId: String,
    onSelect: (String) -> Unit
) {
    Column {
        Text(title, fontFamily = JetBrainsMonoFamily, fontSize = 10.sp, color = DarkMuted)
        Spacer(Modifier.height(4.dp))
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            options.forEach { (id, label) ->
                FilterChip(
                    selected = selectedId == id,
                    onClick = { onSelect(id) },
                    label = { Text(label, fontSize = 11.sp) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = BroadcastEmerald,
                        selectedLabelColor = Color(0xFF052E16)
                    )
                )
            }
        }
    }
}

@Composable
private fun SkillSlider(label: String, value: Int, color: Color, onChange: (Int) -> Unit) {
    Column {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.Medium)
            Text(
                text = "$value",
                fontFamily = JetBrainsMonoFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp,
                color = color
            )
        }
        Slider(
            value = value.toFloat(),
            onValueChange = { onChange(it.toInt().coerceIn(0, 99)) },
            valueRange = 0f..99f,
            colors = SliderDefaults.colors(
                thumbColor = color,
                activeTrackColor = color,
                inactiveTrackColor = Color(0x33FFFFFF)
            )
        )
    }
}

@Composable
private fun TraitToggle(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .minimumInteractiveComponentSize()
            .clickable { onCheckedChange(!checked) }
            .padding(vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, fontSize = 13.sp, color = Color.White)
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = BroadcastEmerald
            )
        )
    }
}

@Composable
private fun NumStatField(
    label: String,
    value: Int,
    colors: androidx.compose.material3.TextFieldColors,
    modifier: Modifier = Modifier,
    onChange: (Int) -> Unit
) {
    OutlinedTextField(
        value = value.toString(),
        onValueChange = { onChange(it.filter(Char::isDigit).toIntOrNull() ?: 0) },
        label = { Text(label, fontSize = 11.sp) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        colors = colors,
        modifier = modifier
    )
}
