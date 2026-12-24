package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.TeamData
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastBg
import com.example.ui.theme.BroadcastBorder
import com.example.ui.theme.BroadcastGlassBottom
import com.example.ui.theme.BroadcastGlassTop
import com.example.ui.theme.BroadcastMidPurple
import com.example.ui.theme.BroadcastRichViolet
import com.example.ui.theme.parseHexColor
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun BroadcastStudioBackdrop(
    modifier: Modifier = Modifier,
    showWatermark: Boolean = true,
    content: @Composable BoxScope.() -> Unit
) {
    val isDark = MaterialTheme.colorScheme.background == BroadcastBg
    Box(
        modifier = modifier
            .fillMaxSize()
            .drawBehind {
                if (isDark) {
                    drawRect(
                        brush = Brush.linearGradient(
                            colors = listOf(
                                Color(0xFF0D051F),
                                Color(0xFF1F0740),
                                Color(0xFF3A0957),
                                Color(0xFF150629)
                            ),
                            start = Offset.Zero,
                            end = Offset(size.width, size.height)
                        )
                    )
                    // Top-right magenta glow
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(Color(0x73A81680), Color.Transparent),
                            center = Offset(size.width * 0.80f, size.height * 0.15f),
                            radius = size.maxDimension * 0.55f
                        ),
                        radius = size.maxDimension * 0.55f,
                        center = Offset(size.width * 0.80f, size.height * 0.15f)
                    )
                    // Bottom-left purple glow
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(Color(0x8C581C87), Color.Transparent),
                            center = Offset(size.width * 0.15f, size.height * 0.85f),
                            radius = size.maxDimension * 0.52f
                        ),
                        radius = size.maxDimension * 0.52f,
                        center = Offset(size.width * 0.15f, size.height * 0.85f)
                    )
                } else {
                    drawRect(
                        brush = Brush.linearGradient(
                            colors = listOf(
                                Color(0xFFE2E8F0),
                                Color(0xFFF8FAFC),
                                Color(0xFFF3E8FF)
                            ),
                            start = Offset.Zero,
                            end = Offset(size.width, size.height)
                        )
                    )
                }

                // Subtle diagonal broadcast sheen stripe
                val sheenPath = Path().apply {
                    moveTo(size.width * 0.52f, 0f)
                    lineTo(size.width * 0.72f, 0f)
                    lineTo(size.width * 0.34f, size.height)
                    lineTo(size.width * 0.14f, size.height)
                    close()
                }
                drawPath(
                    path = sheenPath,
                    color = if (isDark) Color(0x0DFFFFFF) else Color(0x18C026D3)
                )

                if (showWatermark) {
                    val wmColor = if (isDark) Color(0x0DFFFFFF) else Color(0x0D581C87)
                    val r = size.minDimension * 0.30f
                    val center = Offset(size.width * 0.5f, size.height * 0.5f)
                    drawCircle(color = wmColor, radius = r, center = center, style = Stroke(width = 3f))
                    drawCircle(color = wmColor, radius = r * 1.18f, center = center, style = Stroke(width = 1.5f))
                }
            }
    ) {
        content()
    }
}

@Composable
fun BroadcastGlassCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 14.dp,
    borderColor: Color = BroadcastBorder,
    content: @Composable BoxScope.() -> Unit
) {
    val shape = RoundedCornerShape(cornerRadius)
    Box(
        modifier = modifier
            .clip(shape)
            .background(
                Brush.verticalGradient(
                    colors = listOf(BroadcastGlassTop, BroadcastGlassBottom)
                )
            )
            .border(width = 1.dp, color = borderColor, shape = shape),
        content = content
    )
}

@Composable
fun BroadcastTeamShield(
    team: TeamData,
    size: Dp = 56.dp,
    modifier: Modifier = Modifier
) {
    val primary = parseHexColor(team.primaryColorHex)
    val secondary = parseHexColor(team.secondaryColorHex)
    val accent = parseHexColor(team.accentColorHex)
    val textMeasurer = rememberTextMeasurer()

    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val s = this.size.minDimension / 100f
            when (team.id) {
                "team1" -> {
                    // Kings hex shield + crown triangle
                    val shield = Path().apply {
                        moveTo(50f * s, 5f * s)
                        lineTo(94f * s, 25f * s)
                        lineTo(94f * s, 75f * s)
                        lineTo(50f * s, 95f * s)
                        lineTo(6f * s, 75f * s)
                        lineTo(6f * s, 25f * s)
                        close()
                    }
                    drawPath(shield, color = primary)
                    drawPath(shield, color = secondary, style = Stroke(width = 4f * s))
                    val crown = Path().apply {
                        moveTo(50f * s, 28f * s)
                        lineTo(32f * s, 68f * s)
                        lineTo(68f * s, 68f * s)
                        close()
                    }
                    drawPath(crown, color = Color.White)
                    drawCircle(color = Color.White, radius = 6.5f * s, center = Offset(50f * s, 21f * s))
                }
                "team2" -> {
                    // Stars circle + 5-point star
                    drawCircle(color = primary, radius = 45f * s, center = Offset(50f * s, 50f * s))
                    drawCircle(color = secondary, radius = 45f * s, center = Offset(50f * s, 50f * s), style = Stroke(width = 4.5f * s))
                    val star = Path()
                    val cx = 50f * s
                    val cy = 50f * s
                    for (i in 0 until 10) {
                        val r = if (i % 2 == 0) 30f * s else 13f * s
                        val angle = (-90.0 + i * 36.0) * (PI / 180.0)
                        val px = cx + (cos(angle) * r).toFloat()
                        val py = cy + (sin(angle) * r).toFloat()
                        if (i == 0) star.moveTo(px, py) else star.lineTo(px, py)
                    }
                    star.close()
                    drawPath(star, color = Color.White)
                }
                "team3" -> {
                    // Sixers rounded square + bold "6"
                    drawRoundRect(
                        color = primary,
                        topLeft = Offset(10f * s, 10f * s),
                        size = Size(80f * s, 80f * s),
                        cornerRadius = CornerRadius(20f * s, 20f * s)
                    )
                    drawRoundRect(
                        color = secondary,
                        topLeft = Offset(10f * s, 10f * s),
                        size = Size(80f * s, 80f * s),
                        cornerRadius = CornerRadius(20f * s, 20f * s),
                        style = Stroke(width = 4.5f * s)
                    )
                    val measured = textMeasurer.measure(
                        text = "6",
                        style = TextStyle(
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = (46f * (size.value / 56f)).sp,
                            color = Color.White
                        )
                    )
                    drawText(
                        measured,
                        topLeft = Offset(
                            (this.size.width - measured.size.width) / 2f,
                            (this.size.height - measured.size.height) / 2f
                        )
                    )
                }
                "team4" -> {
                    // Gladiators roman shield + diagonal slash
                    val shield = Path().apply {
                        moveTo(20f * s, 16f * s)
                        lineTo(80f * s, 16f * s)
                        lineTo(80f * s, 58f * s)
                        quadraticTo(50f * s, 96f * s, 20f * s, 58f * s)
                        close()
                    }
                    drawPath(shield, color = primary)
                    drawPath(shield, color = secondary, style = Stroke(width = 4.5f * s))
                    drawLine(
                        color = accent,
                        start = Offset(30f * s, 72f * s),
                        end = Offset(70f * s, 28f * s),
                        strokeWidth = 6f * s
                    )
                }
                "team5" -> {
                    // Eagles circle + stylized wings
                    drawCircle(color = primary, radius = 45f * s, center = Offset(50f * s, 50f * s))
                    drawCircle(color = secondary, radius = 45f * s, center = Offset(50f * s, 50f * s), style = Stroke(width = 4.5f * s))
                    val wings = Path().apply {
                        moveTo(50f * s, 68f * s)
                        lineTo(18f * s, 38f * s)
                        lineTo(38f * s, 44f * s)
                        lineTo(50f * s, 26f * s)
                        lineTo(62f * s, 44f * s)
                        lineTo(82f * s, 38f * s)
                        close()
                    }
                    drawPath(wings, color = accent)
                }
                "team6" -> {
                    // Hawks hex + flame chevron
                    val shield = Path().apply {
                        moveTo(50f * s, 5f * s)
                        lineTo(94f * s, 25f * s)
                        lineTo(94f * s, 75f * s)
                        lineTo(50f * s, 95f * s)
                        lineTo(6f * s, 75f * s)
                        lineTo(6f * s, 25f * s)
                        close()
                    }
                    drawPath(shield, color = primary)
                    drawPath(shield, color = secondary, style = Stroke(width = 4.5f * s))
                    val chevron = Path().apply {
                        moveTo(26f * s, 42f * s)
                        lineTo(50f * s, 64f * s)
                        lineTo(74f * s, 42f * s)
                    }
                    drawPath(chevron, color = Color.White, style = Stroke(width = 8f * s))
                }
                "team7" -> {
                    // Knights shield + visor bar
                    val shield = Path().apply {
                        moveTo(50f * s, 8f * s)
                        lineTo(85f * s, 24f * s)
                        lineTo(85f * s, 58f * s)
                        quadraticTo(85f * s, 78f * s, 50f * s, 94f * s)
                        quadraticTo(15f * s, 78f * s, 15f * s, 58f * s)
                        lineTo(15f * s, 24f * s)
                        close()
                    }
                    drawPath(shield, color = primary)
                    drawPath(shield, color = accent, style = Stroke(width = 4f * s))
                    drawRect(color = accent, topLeft = Offset(34f * s, 32f * s), size = Size(32f * s, 8f * s))
                    drawRect(color = accent, topLeft = Offset(46f * s, 44f * s), size = Size(8f * s, 30f * s))
                }
                else -> {
                    // Lions circle + stylized mane badge
                    drawCircle(color = primary, radius = 45f * s, center = Offset(50f * s, 50f * s))
                    drawCircle(color = secondary, radius = 45f * s, center = Offset(50f * s, 50f * s), style = Stroke(width = 4.5f * s))
                    val face = Path().apply {
                        moveTo(50f * s, 22f * s)
                        lineTo(72f * s, 42f * s)
                        lineTo(50f * s, 78f * s)
                        lineTo(28f * s, 42f * s)
                        close()
                    }
                    drawPath(face, color = accent)
                    drawCircle(color = secondary, radius = 4f * s, center = Offset(42f * s, 44f * s))
                    drawCircle(color = secondary, radius = 4f * s, center = Offset(58f * s, 44f * s))
                }
            }
        }
    }
}

@Composable
fun TrophyEmblem(
    size: Dp = 36.dp,
    tint: Color = Color(0xFFFCD34D),
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier.size(size)) {
        val s = this.size.minDimension / 24f
        val cup = Path().apply {
            moveTo(6f * s, 3f * s)
            lineTo(18f * s, 3f * s)
            lineTo(17f * s, 10f * s)
            quadraticTo(17f * s, 14f * s, 12f * s, 14f * s)
            quadraticTo(7f * s, 14f * s, 7f * s, 10f * s)
            close()
        }
        drawPath(cup, color = tint)
        drawRect(color = tint, topLeft = Offset(10.5f * s, 14f * s), size = Size(3f * s, 4f * s))
        drawRoundRect(
            color = tint,
            topLeft = Offset(7f * s, 18f * s),
            size = Size(10f * s, 2.8f * s),
            cornerRadius = CornerRadius(1.2f * s, 1.2f * s)
        )
        // Left & right handles
        drawArc(
            color = tint,
            startAngle = 90f,
            sweepAngle = 180f,
            useCenter = false,
            topLeft = Offset(3f * s, 4.5f * s),
            size = Size(5f * s, 6f * s),
            style = Stroke(width = 1.6f * s)
        )
        drawArc(
            color = tint,
            startAngle = -90f,
            sweepAngle = 180f,
            useCenter = false,
            topLeft = Offset(16f * s, 4.5f * s),
            size = Size(5f * s, 6f * s),
            style = Stroke(width = 1.6f * s)
        )
    }
}
