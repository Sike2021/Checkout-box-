package com.example.ui.screens.social

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.SettingsState
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.parseHexColor
import kotlinx.coroutines.delay
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Draggable Floating Press Companion button synced with SettingsPreferences.
 * Migrated from components/social/FloatingPressBuddy.tsx with all Canvas glyph skins,
 * gentle drift/float/still motion modes, and tap-to-open Press Room.
 */
@Composable
fun FloatingPressBuddy(
    settings: SettingsState,
    onOpenPress: () -> Unit,
    modifier: Modifier = Modifier
) {
    if (!settings.pressBuddyEnabled) return

    val accent = parseHexColor(settings.pressBuddyAccentHex)
    val sizeDp = when (settings.pressBuddySize) {
        "sm" -> 48.dp
        "lg" -> 60.dp
        else -> 52.dp
    }
    val density = LocalDensity.current

    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val maxW = with(density) { maxWidth.toPx() }
        val maxH = with(density) { maxHeight.toPx() }
        val widgetPx = with(density) { sizeDp.toPx() }
        val pad = with(density) { 14.dp.toPx() }
        val topSafe = with(density) { 72.dp.toPx() }
        val bottomSafe = with(density) { 96.dp.toPx() }

        var x by remember(maxW) { mutableFloatStateOf((maxW - widgetPx - pad).coerceAtLeast(pad)) }
        var y by remember(maxH) { mutableFloatStateOf((maxH - bottomSafe - widgetPx).coerceAtLeast(topSafe)) }
        var baseY by remember(maxH) { mutableFloatStateOf(y) }
        var vx by remember { mutableFloatStateOf(16f) }
        var vy by remember { mutableFloatStateOf(11f) }
        var isDragging by remember { mutableStateOf(false) }

        LaunchedEffect(settings.pressBuddyMotion, isDragging, maxW, maxH) {
            if (settings.pressBuddyMotion == "still" || isDragging) return@LaunchedEffect
            var t = 0f
            while (true) {
                delay(32L)
                t += 0.032f
                val maxXBound = (maxW - widgetPx - pad).coerceAtLeast(pad)
                val maxYBound = (maxH - bottomSafe - widgetPx).coerceAtLeast(topSafe)
                if (settings.pressBuddyMotion == "drift") {
                    var nx = x + vx * 0.032f
                    var ny = y + vy * 0.032f
                    if (nx <= pad || nx >= maxXBound) {
                        vx = -vx
                        nx = nx.coerceIn(pad, maxXBound)
                    }
                    if (ny <= topSafe || ny >= maxYBound) {
                        vy = -vy
                        ny = ny.coerceIn(topSafe, maxYBound)
                    }
                    x = nx
                    y = ny
                } else {
                    // gentle vertical bob
                    y = (baseY + sin(t * 2.2f) * 8f).coerceIn(topSafe, maxYBound)
                }
            }
        }

        val isNameSkin = settings.pressBuddySkin == "name"
        val cdLabel = "Open Press Room via ${settings.pressBuddyCustomName.ifBlank { "Press" }} companion"

        Box(
            modifier = Modifier
                .offset { IntOffset(x.roundToInt(), y.roundToInt()) }
                .pointerInput(maxW, maxH, widgetPx) {
                    detectDragGestures(
                        onDragStart = { isDragging = true },
                        onDragEnd = {
                            isDragging = false
                            baseY = y
                        },
                        onDragCancel = { isDragging = false },
                        onDrag = { change, dragAmount ->
                            change.consume()
                            val maxXBound = (maxW - widgetPx - pad).coerceAtLeast(pad)
                            val maxYBound = (maxH - bottomSafe - widgetPx).coerceAtLeast(topSafe)
                            x = (x + dragAmount.x).coerceIn(pad, maxXBound)
                            y = (y + dragAmount.y).coerceIn(topSafe, maxYBound)
                            baseY = y
                        }
                    )
                }
                .shadow(10.dp, if (isNameSkin) RoundedCornerShape(99.dp) else CircleShape)
                .clip(if (isNameSkin) RoundedCornerShape(99.dp) else CircleShape)
                .background(if (isNameSkin) accent else Color(0xCC0B1120))
                .border(
                    width = if (isNameSkin) 2.dp else 1.5.dp,
                    color = if (isNameSkin) Color.White.copy(alpha = 0.85f) else accent.copy(alpha = 0.75f),
                    shape = if (isNameSkin) RoundedCornerShape(99.dp) else CircleShape
                )
                .clickable(onClick = onOpenPress)
                .semantics { contentDescription = cdLabel }
                .testTag("floating_press_buddy")
                .then(
                    if (isNameSkin) Modifier.padding(horizontal = 12.dp, vertical = 10.dp)
                    else Modifier.size(sizeDp)
                ),
            contentAlignment = Alignment.Center
        ) {
            PressBuddyGlyph(
                skin = settings.pressBuddySkin,
                accentColor = accent,
                customInitial = settings.pressBuddyCustomInitial,
                customName = settings.pressBuddyCustomName
            )
        }
    }
}

@Composable
private fun PressBuddyGlyph(
    skin: String,
    accentColor: Color,
    customInitial: String,
    customName: String
) {
    when (skin) {
        "name" -> {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Mic, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                Spacer(Modifier.size(4.dp))
                Text(
                    text = customName.ifBlank { "Press" }.uppercase(),
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 13.sp,
                    letterSpacing = 0.8.sp,
                    color = Color.White
                )
            }
        }
        "initial", "mono" -> {
            Text(
                text = customInitial.ifBlank { "P" }.uppercase().take(2),
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.Black,
                fontSize = 18.sp,
                color = Color.White
            )
        }
        "mic" -> {
            Icon(Icons.Filled.Mic, contentDescription = null, tint = accentColor, modifier = Modifier.size(26.dp))
        }
        "bat" -> {
            Canvas(modifier = Modifier.size(32.dp)) {
                rotate(-36f) {
                    drawRoundRect(
                        color = Color(0xFF1E293B),
                        topLeft = Offset(size.width * 0.43f, size.height * 0.08f),
                        size = Size(size.width * 0.14f, size.height * 0.28f),
                        cornerRadius = CornerRadius(4f, 4f)
                    )
                    drawRoundRect(
                        color = Color(0xFFF5DEB3),
                        topLeft = Offset(size.width * 0.34f, size.height * 0.33f),
                        size = Size(size.width * 0.32f, size.height * 0.56f),
                        cornerRadius = CornerRadius(6f, 6f)
                    )
                    drawRect(
                        color = accentColor,
                        topLeft = Offset(size.width * 0.36f, size.height * 0.46f),
                        size = Size(size.width * 0.28f, size.height * 0.12f)
                    )
                }
            }
        }
        "robo" -> {
            Canvas(modifier = Modifier.size(32.dp)) {
                drawLine(Color.LightGray, Offset(size.width * 0.5f, 2f), Offset(size.width * 0.5f, size.height * 0.24f), 2.5f)
                drawCircle(Color(0xFFFBBF24), radius = 3.5f, center = Offset(size.width * 0.5f, 4f))
                drawRoundRect(
                    color = Color.White,
                    topLeft = Offset(size.width * 0.18f, size.height * 0.24f),
                    size = Size(size.width * 0.64f, size.height * 0.56f),
                    cornerRadius = CornerRadius(10f, 10f)
                )
                drawRoundRect(
                    color = Color(0xFF0F172A),
                    topLeft = Offset(size.width * 0.28f, size.height * 0.36f),
                    size = Size(size.width * 0.44f, size.height * 0.24f),
                    cornerRadius = CornerRadius(5f, 5f)
                )
                drawCircle(Color(0xFF38BDF8), radius = 3.5f, center = Offset(size.width * 0.40f, size.height * 0.48f))
                drawCircle(Color(0xFF38BDF8), radius = 3.5f, center = Offset(size.width * 0.60f, size.height * 0.48f))
                drawRoundRect(
                    color = accentColor,
                    topLeft = Offset(size.width * 0.32f, size.height * 0.82f),
                    size = Size(size.width * 0.36f, size.height * 0.12f),
                    cornerRadius = CornerRadius(4f, 4f)
                )
            }
        }
        else -> {
            // Default cricket ball / orb skin with stitched seam
            Canvas(modifier = Modifier.size(34.dp)) {
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(Color(0xFFFF8A9B), accentColor, Color(0xFF3B0764)),
                        center = Offset(size.width * 0.34f, size.height * 0.28f),
                        radius = size.width * 0.72f
                    )
                )
                val seam = Path().apply {
                    moveTo(size.width * 0.2f, size.height * 0.28f)
                    quadraticTo(size.width * 0.5f, size.height * 0.52f, size.width * 0.8f, size.height * 0.72f)
                }
                drawPath(
                    path = seam,
                    color = Color(0xFFFFF7ED),
                    style = Stroke(
                        width = 2.6f,
                        cap = StrokeCap.Round,
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(5f, 4f))
                    )
                )
            }
        }
    }
}
