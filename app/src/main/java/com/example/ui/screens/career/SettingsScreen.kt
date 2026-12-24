package com.example.ui.screens.career

import android.speech.tts.TextToSpeech
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.ExitToApp
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.RestartAlt
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material.icons.filled.Storage
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.PressBuddyMotion
import com.example.data.PressBuddyPalette
import com.example.data.PressBuddySize
import com.example.data.PressBuddySkin
import com.example.data.SettingsState
import com.example.model.Format
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.SectionHeading
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.BroadcastRoseSurface
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor
import java.util.Locale

private data class SettingsConfirmState(
    val title: String,
    val message: String,
    val confirmLabel: String,
    val isDanger: Boolean = false,
    val onConfirm: () -> Unit
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    settings: SettingsState,
    isJsonSaveReady: Boolean,
    onUpdateSettings: ((SettingsState) -> SettingsState) -> Unit,
    onRestartTournament: (Format?) -> Unit,
    onSaveLocal: () -> Unit,
    onReloadSave: () -> Unit,
    onExitToMenu: () -> Unit,
    onDeleteAllData: () -> Unit,
    onOpenRoadmap: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val context = LocalContext.current
    val wipeTitle = stringResource(R.string.menu_wipe_dialog_title)
    val wipeBody = stringResource(R.string.menu_wipe_dialog_body)
    val wipeConfirmLabel = stringResource(R.string.menu_confirm_wipe)
    var confirmState by remember { mutableStateOf<SettingsConfirmState?>(null) }
    var ttsReady by remember { mutableStateOf(false) }
    var ttsError by remember { mutableStateOf(false) }
    var ttsEngine by remember { mutableStateOf<TextToSpeech?>(null) }

    DisposableEffect(context) {
        var engine: TextToSpeech? = null
        engine = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                val res = engine?.setLanguage(Locale.ENGLISH)
                val supported = res != TextToSpeech.LANG_MISSING_DATA &&
                    res != TextToSpeech.LANG_NOT_SUPPORTED
                ttsReady = supported
                ttsError = !supported
            } else {
                ttsReady = false
                ttsError = true
            }
        }
        ttsEngine = engine
        onDispose {
            engine?.stop()
            engine?.shutdown()
            ttsEngine = null
        }
    }

    fun speakSample(text: String) {
        val engine = ttsEngine ?: return
        if (!ttsReady) return
        engine.setSpeechRate(settings.ttsRate)
        engine.setPitch(settings.ttsPitch)
        engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "cm26_tts_sample")
    }

    BroadcastStudioBackdrop {
        Box(
            modifier = Modifier.fillMaxSize(),
            contentAlignment = Alignment.TopCenter
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = 680.dp),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Header
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "BROADCAST STUDIO CONFIG",
                            fontFamily = JetBrainsMonoFamily,
                            fontSize = 10.sp,
                            letterSpacing = 1.4.sp,
                            color = BroadcastAmber
                        )
                        Text(
                            text = stringResource(R.string.settings_title).uppercase(),
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 30.sp,
                            color = Color.White
                        )
                    }
                }

                // 1. Appearance Theme
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            SectionHeading(stringResource(R.string.settings_appearance), BroadcastFuchsia)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                ThemeChoiceButton(
                                    label = "LIGHT",
                                    icon = Icons.Filled.LightMode,
                                    selected = !settings.darkThemeEnabled,
                                    onClick = { onUpdateSettings { it.copy(darkThemeEnabled = false) } },
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("settings_theme_light")
                                )
                                ThemeChoiceButton(
                                    label = "DARK",
                                    icon = Icons.Filled.DarkMode,
                                    selected = settings.darkThemeEnabled,
                                    onClick = { onUpdateSettings { it.copy(darkThemeEnabled = true) } },
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("settings_theme_dark")
                                )
                            }
                        }
                    }
                }

                // 2. Match Day Pop-up
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        SettingsSwitchRow(
                            modifier = Modifier
                                .padding(horizontal = 16.dp, vertical = 12.dp)
                                .testTag("settings_match_popup_toggle"),
                            icon = Icons.Filled.NotificationsActive,
                            iconTint = BroadcastAmber,
                            title = stringResource(R.string.settings_match_popup),
                            subtitle = "Show pre-match venue & toss briefing before live fixtures",
                            checked = settings.matchDayPopupEnabled,
                            onCheckedChange = { checked ->
                                onUpdateSettings { it.copy(matchDayPopupEnabled = checked) }
                            }
                        )
                    }
                }

                // 3. Floating Press Companion
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            SettingsSwitchRow(
                                modifier = Modifier.testTag("settings_press_buddy_toggle"),
                                icon = Icons.Filled.SmartToy,
                                iconTint = BroadcastFuchsia,
                                title = stringResource(R.string.settings_press_companion),
                                subtitle = "Quick floating commentator shortcut across screens",
                                checked = settings.pressBuddyEnabled,
                                onCheckedChange = { checked ->
                                    onUpdateSettings { it.copy(pressBuddyEnabled = checked) }
                                }
                            )
                            if (settings.pressBuddyEnabled) {
                                HorizontalDivider(color = BroadcastBorderSubtle)
                                Text(
                                    text = "COMPANION STYLE",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 10.sp,
                                    letterSpacing = 1.sp,
                                    color = DarkMuted
                                )
                                FlowRow(
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    PressBuddySkin.entries.forEach { skin ->
                                        SelectableChip(
                                            label = skin.label,
                                            selected = settings.pressBuddySkin == skin.id,
                                            accent = parseHexColor(settings.pressBuddyAccentHex),
                                            onClick = {
                                                onUpdateSettings { it.copy(pressBuddySkin = skin.id) }
                                            }
                                        )
                                    }
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    OutlinedTextField(
                                        value = settings.pressBuddyCustomInitial,
                                        onValueChange = { v ->
                                            onUpdateSettings {
                                                it.copy(pressBuddyCustomInitial = v.uppercase().take(2))
                                            }
                                        },
                                        label = { Text("Initial", fontSize = 11.sp) },
                                        singleLine = true,
                                        colors = settingsFieldColors(),
                                        modifier = Modifier
                                            .weight(0.38f)
                                            .testTag("settings_buddy_initial_input")
                                    )
                                    OutlinedTextField(
                                        value = settings.pressBuddyCustomName,
                                        onValueChange = { v ->
                                            onUpdateSettings { it.copy(pressBuddyCustomName = v.take(16)) }
                                        },
                                        label = { Text("Custom Name", fontSize = 11.sp) },
                                        singleLine = true,
                                        colors = settingsFieldColors(),
                                        modifier = Modifier
                                            .weight(0.62f)
                                            .testTag("settings_buddy_name_input")
                                    )
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = "COLOR",
                                        fontFamily = JetBrainsMonoFamily,
                                        fontSize = 10.sp,
                                        color = DarkMuted
                                    )
                                    PressBuddyPalette.COLORS.forEach { (hex, label) ->
                                        val selected = settings.pressBuddyAccentHex.equals(hex, ignoreCase = true)
                                        Box(
                                            modifier = Modifier
                                                .minimumInteractiveComponentSize()
                                                .size(30.dp)
                                                .clip(CircleShape)
                                                .background(parseHexColor(hex))
                                                .border(
                                                    width = if (selected) 2.5.dp else 1.dp,
                                                    color = if (selected) Color.White else Color.Transparent,
                                                    shape = CircleShape
                                                )
                                                .clickable {
                                                    onUpdateSettings { it.copy(pressBuddyAccentHex = hex) }
                                                }
                                        )
                                    }
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = "MOTION",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 9.sp,
                                            color = DarkMuted
                                        )
                                        Spacer(modifier = Modifier.height(4.dp))
                                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                            PressBuddyMotion.entries.forEach { m ->
                                                SelectableChip(
                                                    label = m.label,
                                                    selected = settings.pressBuddyMotion == m.id,
                                                    accent = BroadcastFuchsia,
                                                    onClick = {
                                                        onUpdateSettings { it.copy(pressBuddyMotion = m.id) }
                                                    },
                                                    modifier = Modifier.weight(1f)
                                                )
                                            }
                                        }
                                    }
                                    Column(modifier = Modifier.weight(0.75f)) {
                                        Text(
                                            text = "SIZE",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 9.sp,
                                            color = DarkMuted
                                        )
                                        Spacer(modifier = Modifier.height(4.dp))
                                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                            PressBuddySize.entries.forEach { sz ->
                                                SelectableChip(
                                                    label = sz.label,
                                                    selected = settings.pressBuddySize == sz.id,
                                                    accent = BroadcastFuchsia,
                                                    onClick = {
                                                        onUpdateSettings { it.copy(pressBuddySize = sz.id) }
                                                    },
                                                    modifier = Modifier.weight(1f)
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // 4. Audio Effects & Music
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            SectionHeading(stringResource(R.string.settings_audio_section), BroadcastAmber)
                            SettingsSwitchRow(
                                modifier = Modifier.testTag("settings_sfx_toggle"),
                                icon = if (settings.sfxEnabled) Icons.Filled.VolumeUp else Icons.Filled.VolumeOff,
                                iconTint = BroadcastAmber,
                                title = "Sound Effects",
                                subtitle = "Strokes, bowled, catches, 50/100 celebrations",
                                checked = settings.sfxEnabled,
                                onCheckedChange = { v -> onUpdateSettings { it.copy(sfxEnabled = v) } }
                            )
                            HorizontalDivider(color = BroadcastBorderSubtle)
                            SettingsSwitchRow(
                                modifier = Modifier.testTag("settings_music_toggle"),
                                icon = Icons.Filled.MusicNote,
                                iconTint = BroadcastFuchsia,
                                title = "Background Music",
                                subtitle = "Studio bed music across menus and career hub",
                                checked = settings.musicEnabled,
                                onCheckedChange = { v -> onUpdateSettings { it.copy(musicEnabled = v) } }
                            )
                            HorizontalDivider(color = BroadcastBorderSubtle)
                            SettingsSwitchRow(
                                modifier = Modifier.testTag("settings_dark_loading_toggle"),
                                icon = Icons.Filled.AutoAwesome,
                                iconTint = BroadcastRose,
                                title = "Dark Loading Ambient",
                                subtitle = "Ambient pulse during boot and career save loads",
                                checked = settings.darkLoadingAudioEnabled,
                                onCheckedChange = { v ->
                                    onUpdateSettings { it.copy(darkLoadingAudioEnabled = v) }
                                }
                            )
                            HorizontalDivider(color = BroadcastBorderSubtle)
                            SettingsSwitchRow(
                                modifier = Modifier.testTag("settings_bid_tuktuk_toggle"),
                                icon = Icons.Filled.SportsCricket,
                                iconTint = BroadcastAmber,
                                title = "Bid \"Tuk Tuk\" Music",
                                subtitle = "Escalating rhythm in Auction & Direct Signing",
                                checked = settings.bidTukTukEnabled,
                                onCheckedChange = { v ->
                                    onUpdateSettings { it.copy(bidTukTukEnabled = v) }
                                }
                            )
                        }
                    }
                }

                // 5. Offline Device TTS Commentary Reader
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            SettingsSwitchRow(
                                modifier = Modifier.testTag("settings_tts_toggle"),
                                icon = Icons.Filled.Mic,
                                iconTint = BroadcastEmerald,
                                title = stringResource(R.string.settings_tts_section),
                                subtitle = "Live offline Android commentary voice reader",
                                checked = settings.ttsEnabled,
                                onCheckedChange = { v -> onUpdateSettings { it.copy(ttsEnabled = v) } }
                            )
                            if (settings.ttsEnabled) {
                                HorizontalDivider(color = BroadcastBorderSubtle)
                                if (ttsError) {
                                    Text(
                                        text = stringResource(R.string.settings_tts_unavailable),
                                        fontSize = 12.sp,
                                        color = BroadcastAmber
                                    )
                                }
                                Column {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text("Commentary Speed", fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.SemiBold)
                                        Text(
                                            text = "${String.format(Locale.US, "%.1f", settings.ttsRate)}x",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 12.sp,
                                            color = BroadcastEmerald
                                        )
                                    }
                                    Slider(
                                        value = settings.ttsRate,
                                        onValueChange = { r -> onUpdateSettings { it.copy(ttsRate = r) } },
                                        valueRange = 0.7f..2.0f,
                                        colors = SliderDefaults.colors(
                                            thumbColor = BroadcastEmerald,
                                            activeTrackColor = BroadcastEmerald
                                        ),
                                        modifier = Modifier.testTag("settings_tts_rate_slider")
                                    )
                                }
                                Column {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text("Voice Pitch", fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.SemiBold)
                                        Text(
                                            text = String.format(Locale.US, "%.1f", settings.ttsPitch),
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 12.sp,
                                            color = BroadcastEmerald
                                        )
                                    }
                                    Slider(
                                        value = settings.ttsPitch,
                                        onValueChange = { p -> onUpdateSettings { it.copy(ttsPitch = p) } },
                                        valueRange = 0.6f..1.5f,
                                        colors = SliderDefaults.colors(
                                            thumbColor = BroadcastEmerald,
                                            activeTrackColor = BroadcastEmerald
                                        ),
                                        modifier = Modifier.testTag("settings_tts_pitch_slider")
                                    )
                                }
                                OutlinedButton(
                                    onClick = {
                                        speakSample("Smashed over deep midwicket for six! What a massive blow!")
                                    },
                                    enabled = ttsReady,
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, BroadcastEmerald.copy(alpha = 0.55f)),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("settings_tts_test_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.PlayArrow,
                                        contentDescription = stringResource(R.string.settings_tts_test),
                                        tint = if (ttsReady) BroadcastEmerald else DarkMuted
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = stringResource(R.string.settings_tts_test).uppercase(),
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 15.sp,
                                        color = if (ttsReady) BroadcastEmerald else DarkMuted
                                    )
                                }
                            }
                        }
                    }
                }

                // 6. Tournament Restarter
                item {
                    BroadcastGlassCard(cornerRadius = 14.dp) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            SectionHeading(stringResource(R.string.settings_tournament_restarter), BroadcastAmber)
                            Text(
                                text = "Select any format to reset its fixtures and league standings back to Match Day 1 for the current season.",
                                fontSize = 12.sp,
                                color = DarkMuted
                            )
                            val formatButtons = listOf(
                                Format.T10 to "The 6ixty (T10)",
                                Format.T20 to "T20 League",
                                Format.ODI to "One-Day Cup",
                                Format.SHIELD to "FC Shield"
                            )
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                formatButtons.chunked(2).forEach { pair ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        pair.forEach { (fmt, label) ->
                                            OutlinedButton(
                                                onClick = {
                                                    confirmState = SettingsConfirmState(
                                                        title = "Restart $label?",
                                                        message = "This resets all match progress and league standings for $label back to Match Day 1.",
                                                        confirmLabel = "Restart Format",
                                                        onConfirm = { onRestartTournament(fmt) }
                                                    )
                                                },
                                                shape = RoundedCornerShape(10.dp),
                                                border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.45f)),
                                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 12.dp),
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .testTag("settings_restart_${fmt.name.lowercase()}")
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Filled.RestartAlt,
                                                    contentDescription = "Restart $label",
                                                    tint = BroadcastAmber,
                                                    modifier = Modifier.size(16.dp)
                                                )
                                                Spacer(modifier = Modifier.width(4.dp))
                                                Text(
                                                    text = label,
                                                    fontSize = 11.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    color = Color.White,
                                                    maxLines = 1
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                            Button(
                                onClick = {
                                    confirmState = SettingsConfirmState(
                                        title = "Restart ALL Tournaments?",
                                        message = "This resets match progress and standings across T10, T20, ODI, and FC Shield back to Match Day 1.",
                                        confirmLabel = "Restart ALL",
                                        isDanger = true,
                                        onConfirm = { onRestartTournament(null) }
                                    )
                                },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = BroadcastAmber.copy(alpha = 0.2f),
                                    contentColor = BroadcastAmber
                                ),
                                border = BorderStroke(1.dp, BroadcastAmber.copy(alpha = 0.55f)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("settings_restart_all_button")
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.Refresh,
                                    contentDescription = stringResource(R.string.settings_restart_all),
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = stringResource(R.string.settings_restart_all).uppercase(),
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 15.sp,
                                    letterSpacing = 1.sp
                                )
                            }
                        }
                    }
                }

                // 7. Save Controls & Roadmap
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        OutlinedButton(
                            onClick = onSaveLocal,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BroadcastEmerald.copy(alpha = 0.55f)),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("settings_save_local_button")
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Save,
                                contentDescription = stringResource(R.string.settings_save_local),
                                tint = BroadcastEmerald,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = if (isJsonSaveReady) "SAVED · SAVE" else stringResource(R.string.settings_save_local).uppercase(),
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                                color = BroadcastEmerald
                            )
                        }
                        OutlinedButton(
                            onClick = onReloadSave,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BroadcastCyan.copy(alpha = 0.5f)),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("settings_reload_save_button")
                        ) {
                            Icon(
                                imageVector = Icons.Filled.Storage,
                                contentDescription = stringResource(R.string.settings_load_save),
                                tint = BroadcastCyan,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = stringResource(R.string.settings_load_save).uppercase(),
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                                color = BroadcastCyan
                            )
                        }
                    }
                }

                item {
                    OutlinedButton(
                        onClick = onOpenRoadmap,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BroadcastBorderSubtle),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("settings_open_roadmap_button")
                    ) {
                        Text(
                            text = "${stringResource(R.string.dashboard_roadmap_title).uppercase()} · PHASE 4/10",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            letterSpacing = 1.sp,
                            color = Color.White
                        )
                    }
                }

                item {
                    Button(
                        onClick = {
                            confirmState = SettingsConfirmState(
                                title = "Exit to Main Menu?",
                                message = "Your career progress and settings are saved automatically on this device.",
                                confirmLabel = "Exit Menu",
                                onConfirm = onExitToMenu
                            )
                        },
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color.White,
                            contentColor = Color(0xFF0F172A)
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("settings_exit_menu_button")
                    ) {
                        Icon(
                            imageVector = Icons.Filled.ExitToApp,
                            contentDescription = stringResource(R.string.settings_exit_menu),
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = stringResource(R.string.settings_exit_menu).uppercase(),
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 15.sp,
                            letterSpacing = 1.2.sp
                        )
                    }
                }

                // 8. Danger Zone
                item {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = stringResource(R.string.settings_danger_zone).uppercase(),
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 10.sp,
                        letterSpacing = 1.4.sp,
                        color = BroadcastRose,
                        modifier = Modifier.padding(horizontal = 4.dp)
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    OutlinedButton(
                        onClick = {
                            confirmState = SettingsConfirmState(
                                title = wipeTitle,
                                message = wipeBody,
                                confirmLabel = wipeConfirmLabel,
                                isDanger = true,
                                onConfirm = onDeleteAllData
                            )
                        },
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BroadcastRose.copy(alpha = 0.5f)),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = BroadcastRoseSurface,
                            contentColor = BroadcastRose
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("settings_delete_all_button")
                    ) {
                        Icon(
                            imageVector = Icons.Filled.DeleteForever,
                            contentDescription = stringResource(R.string.settings_delete_all),
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = stringResource(R.string.settings_delete_all).uppercase(),
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 15.sp,
                            letterSpacing = 1.2.sp
                        )
                    }
                    Spacer(modifier = Modifier.height(16.dp))
                }
            }
        }
    }

    confirmState?.let { dialog ->
        AlertDialog(
            onDismissRequest = { confirmState = null },
            title = { Text(dialog.title, fontWeight = FontWeight.Bold) },
            text = { Text(dialog.message) },
            confirmButton = {
                TextButton(
                    onClick = {
                        confirmState = null
                        dialog.onConfirm()
                    }
                ) {
                    Text(
                        text = dialog.confirmLabel,
                        color = if (dialog.isDanger) BroadcastRose else BroadcastFuchsia,
                        fontWeight = FontWeight.Bold
                    )
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmState = null }) {
                    Text(stringResource(R.string.menu_cancel))
                }
            }
        )
    }
}

@Composable
private fun SettingsSwitchRow(
    icon: ImageVector,
    iconTint: Color,
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Box(
            modifier = Modifier
                .size(36.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(iconTint.copy(alpha = 0.16f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = title,
                tint = iconTint,
                modifier = Modifier.size(20.dp)
            )
        }
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White
            )
            Text(
                text = subtitle,
                fontSize = 11.sp,
                color = DarkMuted
            )
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = BroadcastFuchsia
            )
        )
    }
}

@Composable
private fun ThemeChoiceButton(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val bg = if (selected) BroadcastFuchsia else Color(0x28FFFFFF)
    val border = if (selected) BroadcastFuchsia else BroadcastBorderSubtle
    Box(
        modifier = modifier
            .minimumInteractiveComponentSize()
            .clip(RoundedCornerShape(10.dp))
            .background(bg)
            .border(1.dp, border, RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 12.dp),
        contentAlignment = Alignment.Center
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = Color.White,
                modifier = Modifier.size(18.dp)
            )
            Text(
                text = label,
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.ExtraBold,
                fontSize = 15.sp,
                letterSpacing = 1.sp,
                color = Color.White
            )
        }
    }
}

@Composable
private fun SelectableChip(
    label: String,
    selected: Boolean,
    accent: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .minimumInteractiveComponentSize()
            .clip(RoundedCornerShape(8.dp))
            .background(if (selected) accent.copy(alpha = 0.25f) else Color(0x1FFFFFFF))
            .border(
                width = 1.dp,
                color = if (selected) accent else BroadcastBorderSubtle,
                shape = RoundedCornerShape(8.dp)
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = label.uppercase(),
            fontFamily = JetBrainsMonoFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 10.sp,
            color = if (selected) Color.White else DarkMuted,
            maxLines = 1
        )
    }
}

@Composable
private fun settingsFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedTextColor = Color.White,
    unfocusedTextColor = Color.White,
    focusedBorderColor = BroadcastFuchsia,
    unfocusedBorderColor = BroadcastBorderSubtle,
    focusedLabelColor = BroadcastFuchsia,
    unfocusedLabelColor = DarkMuted,
    cursorColor = BroadcastAmber
)
