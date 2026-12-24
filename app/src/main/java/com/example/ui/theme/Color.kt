package com.example.ui.theme

import androidx.compose.ui.graphics.Color

// Dark Broadcast Studio palette matching index.css
val BroadcastDeepBg = Color(0xFF070212)
val BroadcastBg = Color(0xFF0D051F)
val BroadcastMidPurple = Color(0xFF1F0740)
val BroadcastRichViolet = Color(0xFF3A0957)
val BroadcastSurface = Color(0xFF150930)
val BroadcastSurfaceAlt = Color(0xFF1D0C42)
val BroadcastGlassTop = Color(0xD616102E)
val BroadcastGlassBottom = Color(0xEB0C091C)
val BroadcastBorder = Color(0x3DFFFFFF)
val BroadcastBorderSubtle = Color(0x28FFFFFF)

// Accent tokens
val BroadcastFuchsia = Color(0xFFD946EF)
val BroadcastFuchsiaDark = Color(0xFFC026D3)
val BroadcastFuchsiaLight = Color(0xFFF0ABFC)
val BroadcastAmber = Color(0xFFFBBF24)
val BroadcastGold = Color(0xFFF59E0B)
val BroadcastFocusYellow = Color(0xFFFDE047)
val BroadcastEmerald = Color(0xFF34D399)
val BroadcastRose = Color(0xFFF43F5E)
val BroadcastRoseSurface = Color(0x33E11D48)
val BroadcastCyan = Color(0xFF22D3EE)

// Crimson Triquetra Loader tokens
val TriquetraVoid = Color(0xFF070204)
val TriquetraCrimson = Color(0xFFDC2626)
val TriquetraCrimsonBright = Color(0xFFFF4D4D)
val TriquetraCrimsonDeep = Color(0xFF7F1D1D)
val TriquetraEmberCore = Color(0xFFFEE2E2)
val TriquetraGoldTip = Color(0xFFFDE68A)

// Light mode tokens matching index.css :root
val LightBg = Color(0xFFF1F5F9)
val LightSurface = Color(0xFFFFFFFF)
val LightSurfaceAlt = Color(0xFFF8FAFC)
val LightBorder = Color(0x1F0F172A)
val LightText = Color(0xFF0F172A)
val LightMuted = Color(0xFF475569)
val LightAccentAlt = Color(0xFFD97706)

// Dark text tokens
val DarkText = Color(0xFFF8FAFC)
val DarkMuted = Color(0xFFCBD5E1)
val DarkIndigoText = Color(0xFF1A0836)
val DarkBadgeBg = Color(0x73000000)

fun parseHexColor(hex: String, fallback: Color = BroadcastSurface): Color {
    val clean = hex.trim().removePrefix("#")
    return try {
        when (clean.length) {
            6 -> Color(android.graphics.Color.parseColor("#$clean"))
            8 -> Color(android.graphics.Color.parseColor("#$clean"))
            else -> fallback
        }
    } catch (_: IllegalArgumentException) {
        fallback
    }
}
