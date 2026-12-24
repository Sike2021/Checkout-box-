package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.model.TeamKit
import com.example.ui.theme.parseHexColor

@Composable
fun CricketerPreview(
    kit: TeamKit,
    modifier: Modifier = Modifier,
    size: Dp = 200.dp,
    isLeftHanded: Boolean = false
) {
    val primary = parseHexColor(kit.primaryColor)
    val secondary = parseHexColor(kit.secondaryColor)
    val accent = parseHexColor(kit.accentColor)
    val trousers = parseHexColor(kit.trousersColor)
    val pads = parseHexColor(kit.padsColor)
    val helmet = parseHexColor(kit.helmetColor)
    val skin = Color(0xFFCC9160)
    val willow = Color(0xFFE7C996)

    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val cx = w * 0.5f

        // Pitch crease shadow
        drawOval(
            color = Color(0x66000000),
            topLeft = Offset(w * 0.2f, h * 0.88f),
            size = Size(w * 0.6f, h * 0.08f)
        )
        // Turf glow
        drawOval(
            color = Color(0x3310B981),
            topLeft = Offset(w * 0.14f, h * 0.86f),
            size = Size(w * 0.72f, h * 0.10f)
        )

        scale(scaleX = if (isLeftHanded) -1f else 1f, scaleY = 1f, pivot = Offset(cx, h * 0.5f)) {
            // Back & Front Legs (trousers)
            drawRoundRect(trousers, Offset(cx - w * 0.16f, h * 0.56f), Size(w * 0.14f, h * 0.31f), CornerRadius(w * 0.04f))
            drawRoundRect(trousers, Offset(cx + w * 0.02f, h * 0.56f), Size(w * 0.14f, h * 0.31f), CornerRadius(w * 0.04f))

            // Batting Pads
            drawRoundRect(pads, Offset(cx - w * 0.17f, h * 0.62f), Size(w * 0.15f, h * 0.24f), CornerRadius(w * 0.04f))
            drawRoundRect(pads, Offset(cx + w * 0.02f, h * 0.62f), Size(w * 0.15f, h * 0.24f), CornerRadius(w * 0.04f))
            drawLine(accent, Offset(cx - w * 0.10f, h * 0.64f), Offset(cx - w * 0.10f, h * 0.84f), strokeWidth = w * 0.012f)
            drawLine(accent, Offset(cx + w * 0.09f, h * 0.64f), Offset(cx + w * 0.09f, h * 0.84f), strokeWidth = w * 0.012f)

            // Boots
            drawRoundRect(Color.White, Offset(cx - w * 0.18f, h * 0.86f), Size(w * 0.16f, h * 0.055f), CornerRadius(w * 0.02f))
            drawRoundRect(Color.White, Offset(cx + w * 0.02f, h * 0.86f), Size(w * 0.18f, h * 0.055f), CornerRadius(w * 0.02f))

            // Torso Jersey
            val torso = Path().apply {
                moveTo(cx - w * 0.18f, h * 0.30f)
                lineTo(cx + w * 0.18f, h * 0.30f)
                lineTo(cx + w * 0.15f, h * 0.58f)
                lineTo(cx - w * 0.15f, h * 0.58f)
                close()
            }
            drawPath(torso, primary)
            // Jersey accent stripe
            drawRect(secondary, Offset(cx - w * 0.05f, h * 0.30f), Size(w * 0.10f, h * 0.28f))
            drawRect(accent, Offset(cx - w * 0.15f, h * 0.44f), Size(w * 0.30f, h * 0.025f))

            // Cricket Bat (angled ready stance)
            val batPath = Path().apply {
                moveTo(cx + w * 0.20f, h * 0.48f)
                lineTo(cx + w * 0.27f, h * 0.46f)
                lineTo(cx + w * 0.34f, h * 0.85f)
                lineTo(cx + w * 0.22f, h * 0.86f)
                close()
            }
            drawPath(batPath, willow)
            drawPath(batPath, Color(0xFF92400E), style = Stroke(width = w * 0.008f))
            // Bat handle
            drawLine(secondary, Offset(cx + w * 0.21f, h * 0.40f), Offset(cx + w * 0.235f, h * 0.48f), strokeWidth = w * 0.032f, cap = StrokeCap.Round)

            // Arms & Gloves
            drawLine(primary, Offset(cx - w * 0.18f, h * 0.33f), Offset(cx + w * 0.14f, h * 0.43f), strokeWidth = w * 0.075f, cap = StrokeCap.Round)
            drawLine(skin, Offset(cx + w * 0.08f, h * 0.41f), Offset(cx + w * 0.20f, h * 0.42f), strokeWidth = w * 0.055f, cap = StrokeCap.Round)
            drawCircle(accent, radius = w * 0.042f, center = Offset(cx + w * 0.21f, h * 0.42f))
            drawCircle(Color.White, radius = w * 0.040f, center = Offset(cx + w * 0.23f, h * 0.45f))

            // Head & Helmet
            drawCircle(skin, radius = w * 0.095f, center = Offset(cx, h * 0.225f))
            drawArc(
                color = helmet,
                startAngle = 165f,
                sweepAngle = 215f,
                useCenter = true,
                topLeft = Offset(cx - w * 0.115f, h * 0.12f),
                size = Size(w * 0.23f, h * 0.17f)
            )
            drawRoundRect(accent, Offset(cx - w * 0.04f, h * 0.20f), Size(w * 0.17f, h * 0.018f), CornerRadius(w * 0.01f))
            // Visor grille
            drawLine(Color(0xFFCBD5E1), Offset(cx + w * 0.01f, h * 0.235f), Offset(cx + w * 0.12f, h * 0.235f), strokeWidth = w * 0.009f)
            drawLine(Color(0xFFCBD5E1), Offset(cx + w * 0.01f, h * 0.26f), Offset(cx + w * 0.11f, h * 0.26f), strokeWidth = w * 0.009f)
        }
    }
}
