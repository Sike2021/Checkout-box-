package com.example.data

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class PressBuddySkin(val id: String, val label: String) {
    ORB("orb", "Pulse Orb"),
    MIC("mic", "Studio Mic"),
    CRICKET("cricket", "Cricket Ball"),
    MONO("mono", "Initial Badge")
}

enum class PressBuddyMotion(val id: String, val label: String) {
    DRIFT("drift", "Drift"),
    FLOAT("float", "Float"),
    STILL("still", "Fixed")
}

enum class PressBuddySize(val id: String, val label: String) {
    SM("sm", "SM"),
    MD("md", "MD"),
    LG("lg", "LG")
}

data class SettingsState(
    val darkThemeEnabled: Boolean = true,
    val matchDayPopupEnabled: Boolean = true,
    val sfxEnabled: Boolean = true,
    val musicEnabled: Boolean = true,
    val darkLoadingAudioEnabled: Boolean = true,
    val bidTukTukEnabled: Boolean = true,
    val ttsEnabled: Boolean = false,
    val ttsRate: Float = 1.0f,
    val ttsPitch: Float = 1.0f,
    val pressBuddyEnabled: Boolean = true,
    val pressBuddySkin: String = PressBuddySkin.ORB.id,
    val pressBuddyAccentHex: String = "#D946EF",
    val pressBuddyCustomInitial: String = "SK",
    val pressBuddyCustomName: String = "Press Buddy",
    val pressBuddyMotion: String = PressBuddyMotion.DRIFT.id,
    val pressBuddySize: String = PressBuddySize.MD.id
)

object PressBuddyPalette {
    val COLORS: List<Pair<String, String>> = listOf(
        "#D946EF" to "Fuchsia",
        "#FBBF24" to "Amber",
        "#34D399" to "Emerald",
        "#38BDF8" to "Cyan",
        "#F43F5E" to "Rose",
        "#A855F7" to "Violet"
    )
}

class SettingsPreferences(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val _state = MutableStateFlow(load())
    val state: StateFlow<SettingsState> = _state.asStateFlow()

    fun load(): SettingsState = SettingsState(
        darkThemeEnabled = prefs.getBoolean(KEY_DARK_THEME, true),
        matchDayPopupEnabled = prefs.getBoolean(KEY_MATCH_DAY_POPUP, true),
        sfxEnabled = prefs.getBoolean(KEY_SFX, true),
        musicEnabled = prefs.getBoolean(KEY_MUSIC, true),
        darkLoadingAudioEnabled = prefs.getBoolean(KEY_DARK_LOADING_AUDIO, true),
        bidTukTukEnabled = prefs.getBoolean(KEY_BID_TUKTUK, true),
        ttsEnabled = prefs.getBoolean(KEY_TTS_ENABLED, false),
        ttsRate = prefs.getFloat(KEY_TTS_RATE, 1.0f).coerceIn(0.7f, 2.0f),
        ttsPitch = prefs.getFloat(KEY_TTS_PITCH, 1.0f).coerceIn(0.6f, 1.5f),
        pressBuddyEnabled = prefs.getBoolean(KEY_PRESS_BUDDY_ENABLED, true),
        pressBuddySkin = prefs.getString(KEY_PRESS_BUDDY_SKIN, PressBuddySkin.ORB.id)
            ?: PressBuddySkin.ORB.id,
        pressBuddyAccentHex = prefs.getString(KEY_PRESS_BUDDY_ACCENT, "#D946EF") ?: "#D946EF",
        pressBuddyCustomInitial = prefs.getString(KEY_PRESS_BUDDY_INITIAL, "SK") ?: "SK",
        pressBuddyCustomName = prefs.getString(KEY_PRESS_BUDDY_NAME, "Press Buddy") ?: "Press Buddy",
        pressBuddyMotion = prefs.getString(KEY_PRESS_BUDDY_MOTION, PressBuddyMotion.DRIFT.id)
            ?: PressBuddyMotion.DRIFT.id,
        pressBuddySize = prefs.getString(KEY_PRESS_BUDDY_SIZE, PressBuddySize.MD.id)
            ?: PressBuddySize.MD.id
    )

    fun update(transform: (SettingsState) -> SettingsState) {
        val next = transform(_state.value).let {
            it.copy(
                ttsRate = it.ttsRate.coerceIn(0.7f, 2.0f),
                ttsPitch = it.ttsPitch.coerceIn(0.6f, 1.5f),
                pressBuddyCustomInitial = it.pressBuddyCustomInitial.uppercase().take(2),
                pressBuddyCustomName = it.pressBuddyCustomName.take(16)
            )
        }
        prefs.edit()
            .putBoolean(KEY_DARK_THEME, next.darkThemeEnabled)
            .putBoolean(KEY_MATCH_DAY_POPUP, next.matchDayPopupEnabled)
            .putBoolean(KEY_SFX, next.sfxEnabled)
            .putBoolean(KEY_MUSIC, next.musicEnabled)
            .putBoolean(KEY_DARK_LOADING_AUDIO, next.darkLoadingAudioEnabled)
            .putBoolean(KEY_BID_TUKTUK, next.bidTukTukEnabled)
            .putBoolean(KEY_TTS_ENABLED, next.ttsEnabled)
            .putFloat(KEY_TTS_RATE, next.ttsRate)
            .putFloat(KEY_TTS_PITCH, next.ttsPitch)
            .putBoolean(KEY_PRESS_BUDDY_ENABLED, next.pressBuddyEnabled)
            .putString(KEY_PRESS_BUDDY_SKIN, next.pressBuddySkin)
            .putString(KEY_PRESS_BUDDY_ACCENT, next.pressBuddyAccentHex)
            .putString(KEY_PRESS_BUDDY_INITIAL, next.pressBuddyCustomInitial)
            .putString(KEY_PRESS_BUDDY_NAME, next.pressBuddyCustomName)
            .putString(KEY_PRESS_BUDDY_MOTION, next.pressBuddyMotion)
            .putString(KEY_PRESS_BUDDY_SIZE, next.pressBuddySize)
            .apply()
        _state.value = next
    }

    companion object {
        const val PREFS_NAME = "cricket_manager_26_prefs"
        private const val KEY_DARK_THEME = "dark_theme_enabled"
        private const val KEY_MATCH_DAY_POPUP = "match_day_popup_enabled"
        private const val KEY_SFX = "sfx_enabled"
        private const val KEY_MUSIC = "music_enabled"
        private const val KEY_DARK_LOADING_AUDIO = "dark_loading_audio_enabled"
        private const val KEY_BID_TUKTUK = "bid_tuktuk_enabled"
        private const val KEY_TTS_ENABLED = "tts_enabled"
        private const val KEY_TTS_RATE = "tts_rate"
        private const val KEY_TTS_PITCH = "tts_pitch"
        private const val KEY_PRESS_BUDDY_ENABLED = "press_buddy_enabled"
        private const val KEY_PRESS_BUDDY_SKIN = "press_buddy_skin"
        private const val KEY_PRESS_BUDDY_ACCENT = "press_buddy_accent"
        private const val KEY_PRESS_BUDDY_INITIAL = "press_buddy_initial"
        private const val KEY_PRESS_BUDDY_NAME = "press_buddy_name"
        private const val KEY_PRESS_BUDDY_MOTION = "press_buddy_motion"
        private const val KEY_PRESS_BUDDY_SIZE = "press_buddy_size"
    }
}
