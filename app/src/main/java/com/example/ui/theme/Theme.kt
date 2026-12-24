package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val CricketDarkColorScheme = darkColorScheme(
    primary = BroadcastFuchsia,
    onPrimary = DarkText,
    primaryContainer = BroadcastMidPurple,
    onPrimaryContainer = BroadcastFuchsiaLight,
    secondary = BroadcastAmber,
    onSecondary = DarkIndigoText,
    secondaryContainer = BroadcastSurfaceAlt,
    onSecondaryContainer = BroadcastAmber,
    tertiary = BroadcastEmerald,
    onTertiary = DarkIndigoText,
    background = BroadcastBg,
    onBackground = DarkText,
    surface = BroadcastSurface,
    onSurface = DarkText,
    surfaceVariant = BroadcastSurfaceAlt,
    onSurfaceVariant = DarkMuted,
    outline = BroadcastBorder,
    outlineVariant = BroadcastBorderSubtle,
    error = BroadcastRose,
    onError = DarkText
)

private val CricketLightColorScheme = lightColorScheme(
    primary = BroadcastFuchsiaDark,
    onPrimary = LightSurface,
    primaryContainer = BroadcastFuchsiaLight,
    onPrimaryContainer = DarkIndigoText,
    secondary = LightAccentAlt,
    onSecondary = LightSurface,
    secondaryContainer = LightSurfaceAlt,
    onSecondaryContainer = LightText,
    tertiary = BroadcastEmerald,
    onTertiary = LightText,
    background = LightBg,
    onBackground = LightText,
    surface = LightSurface,
    onSurface = LightText,
    surfaceVariant = LightSurfaceAlt,
    onSurfaceVariant = LightMuted,
    outline = LightBorder,
    outlineVariant = LightBorder,
    error = BroadcastRose,
    onError = LightSurface
)

val CricketShapes = Shapes(
    small = RoundedCornerShape(6.dp),
    medium = RoundedCornerShape(10.dp),
    large = RoundedCornerShape(14.dp),
    extraLarge = RoundedCornerShape(20.dp)
)

@Composable
fun MyApplicationTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) CricketDarkColorScheme else CricketLightColorScheme

    MaterialTheme(
        colorScheme = colorScheme,
        typography = CricketTypography,
        shapes = CricketShapes,
        content = content
    )
}
