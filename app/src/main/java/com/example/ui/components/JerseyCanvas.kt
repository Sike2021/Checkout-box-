package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.KitCatalog
import com.example.model.JerseyCollarStyle
import com.example.model.TeamKit
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.parseHexColor

@Composable
fun JerseyCanvas(
    kit: TeamKit,
    modifier: Modifier = Modifier,
    size: Dp = 200.dp,
    clubCode: String = "CM",
    view: String = "front",
    playerName: String = "CAPTAIN",
    playerNumber: String = "07",
    showTrousers: Boolean = true
) {
    val textMeasurer = rememberTextMeasurer()
    val primary = parseHexColor(kit.primaryColor)
    val secondary = parseHexColor(kit.patternColor ?: kit.secondaryColor)
    val accent = parseHexColor(kit.accentColor)
    val collarColor = parseHexColor(kit.collarColor ?: kit.secondaryColor)
    val sleeveColor = parseHexColor(kit.sleeveColor ?: kit.primaryColor)
    val trouserColor = parseHexColor(kit.trousersColor)
    val numColor = parseHexColor(kit.jerseyNumberColor)
    val sponsorInk = parseHexColor(KitCatalog.getSponsorInkColor(kit))
    val patternId = KitCatalog.getPatternById(kit.patternId ?: kit.pattern).id
    val brand = KitCatalog.getBrandById(kit.brandId)
    val sponsorText = (kit.sponsorText ?: brand.name).uppercase().take(16)
    val initials = (kit.clubInitials ?: clubCode).uppercase().take(4)

    Canvas(modifier = modifier.size(size)) {
        val sx = this.size.width / 150f
        val sy = if (showTrousers) this.size.height / 215f else this.size.height / 150f
        fun p(x: Float, y: Float) = Offset(x * sx, y * sy)

        // Optional trousers
        if (showTrousers) {
            val leftLeg = Path().apply {
                moveTo(43f * sx, 142f * sy)
                lineTo(74f * sx, 142f * sy)
                lineTo(71f * sx, 206f * sy)
                lineTo(44f * sx, 206f * sy)
                close()
            }
            val rightLeg = Path().apply {
                moveTo(76f * sx, 142f * sy)
                lineTo(107f * sx, 142f * sy)
                lineTo(106f * sx, 206f * sy)
                lineTo(79f * sx, 206f * sy)
                close()
            }
            drawPath(leftLeg, trouserColor)
            drawPath(rightLeg, trouserColor)
            // Side stripes on trousers
            drawLine(accent, p(46f, 144f), p(47f, 205f), strokeWidth = 2.6f * sx)
            drawLine(accent, p(104f, 144f), p(103f, 205f), strokeWidth = 2.6f * sx)
            drawRect(secondary, p(43f, 140f), Size(64f * sx, 6f * sy))
        }

        // Jersey body silhouette
        val bodyPath = Path().apply {
            moveTo(42f * sx, 18f * sy)
            lineTo(62f * sx, 12f * sy)
            cubicTo(69f * sx, 20f * sy, 81f * sx, 20f * sy, 88f * sx, 12f * sy)
            lineTo(108f * sx, 18f * sy)
            lineTo(138f * sx, 40f * sy)
            lineTo(126f * sx, 68f * sy)
            lineTo(108f * sx, 58f * sy)
            lineTo(108f * sx, 134f * sy)
            cubicTo(108f * sx, 138f * sy, 104f * sx, 140f * sy, 99f * sx, 140f * sy)
            lineTo(51f * sx, 140f * sy)
            cubicTo(46f * sx, 140f * sy, 42f * sx, 138f * sy, 42f * sx, 134f * sy)
            lineTo(42f * sx, 58f * sy)
            lineTo(24f * sx, 68f * sy)
            lineTo(12f * sx, 40f * sy)
            close()
        }

        // Subtle drop glow under jersey
        drawOval(
            color = Color(0x44000000),
            topLeft = p(36f, if (showTrousers) 202f else 136f),
            size = Size(78f * sx, 10f * sy)
        )

        clipPath(bodyPath) {
            // Base fill
            drawRect(primary, Offset.Zero, Size(this.size.width, 145f * sy))

            // Sleeve tint if raglan or customized
            if (patternId == "raglan_sleeves" || sleeveColor != primary) {
                drawRect(if (patternId == "raglan_sleeves") secondary else sleeveColor, p(0f, 10f), Size(42f * sx, 65f * sy))
                drawRect(if (patternId == "raglan_sleeves") secondary else sleeveColor, p(108f, 10f), Size(42f * sx, 65f * sy))
            }

            drawJerseyPattern(patternId, primary, secondary, accent, sx, sy)

            // Subtle vertical fabric sheen
            drawRect(
                brush = Brush.horizontalGradient(
                    colors = listOf(Color(0x28000000), Color(0x16FFFFFF), Color.Transparent, Color(0x28000000)),
                    startX = 36f * sx,
                    endX = 114f * sx
                ),
                topLeft = p(36f, 10f),
                size = Size(78f * sx, 135f * sy)
            )
            // Sleeve cuff trims
            drawLine(accent, p(12f, 40f), p(24f, 68f), strokeWidth = 4.2f * sx)
            drawLine(accent, p(138f, 40f), p(126f, 68f), strokeWidth = 4.2f * sx)
        }

        // Body outline
        drawPath(bodyPath, Color(0x44FFFFFF), style = Stroke(width = 1.4f * sx))

        // Collar style
        drawCollar(kit.collarStyle, collarColor, accent, sx, sy)

        if (view == "front") {
            // Chest Brand Badge (top right chest)
            val brandTag = textMeasurer.measure(
                text = brand.shortMark,
                style = TextStyle(
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = (9f * sx).coerceAtLeast(6f).sp,
                    color = accent
                )
            )
            drawText(brandTag, topLeft = Offset(53f * sx - brandTag.size.width / 2f, 42f * sy))

            // Club Crest Shield (top left chest)
            val shieldPath = Path().apply {
                moveTo(91f * sx, 38f * sy)
                lineTo(103f * sx, 38f * sy)
                lineTo(103f * sx, 48f * sy)
                lineTo(97f * sx, 54f * sy)
                lineTo(91f * sx, 48f * sy)
                close()
            }
            drawPath(shieldPath, secondary)
            drawPath(shieldPath, accent, style = Stroke(width = 1.3f * sx))
            val crestTxt = textMeasurer.measure(
                text = initials.take(3),
                style = TextStyle(
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = (6.8f * sx).coerceAtLeast(5f).sp,
                    color = Color.White
                )
            )
            drawText(crestTxt, topLeft = Offset(97f * sx - crestTxt.size.width / 2f, 41f * sy))

            // Center Sponsor Strip
            drawRoundRect(
                color = Color(0x2E000000),
                topLeft = p(47f, 67f),
                size = Size(56f * sx, 19f * sy),
                cornerRadius = CornerRadius(3f * sx, 3f * sy)
            )
            val spTxt = textMeasurer.measure(
                text = sponsorText,
                style = TextStyle(
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = (8.5f * sx).coerceAtLeast(6f).sp,
                    color = sponsorInk,
                    letterSpacing = 0.6.sp
                )
            )
            drawText(
                spTxt,
                topLeft = Offset(75f * sx - spTxt.size.width / 2f, 76.5f * sy - spTxt.size.height / 2f)
            )

            // Front mini club number
            val frontNum = textMeasurer.measure(
                text = playerNumber.take(2),
                style = TextStyle(
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = (15f * sx).coerceAtLeast(9f).sp,
                    color = numColor.copy(alpha = 0.9f)
                )
            )
            drawText(frontNum, topLeft = Offset(75f * sx - frontNum.size.width / 2f, 94f * sy))
        } else {
            // Back view: player name + large number
            val nameTxt = textMeasurer.measure(
                text = playerName.uppercase().take(12),
                style = TextStyle(
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = (10.5f * sx).coerceAtLeast(6.5f).sp,
                    color = numColor,
                    letterSpacing = 1.sp
                )
            )
            drawText(nameTxt, topLeft = Offset(75f * sx - nameTxt.size.width / 2f, 36f * sy))

            val numTxt = textMeasurer.measure(
                text = playerNumber.ifBlank { "07" }.take(2),
                style = TextStyle(
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.Black,
                    fontSize = (42f * sx).coerceAtLeast(18f).sp,
                    color = numColor
                )
            )
            drawText(numTxt, topLeft = Offset(75f * sx - numTxt.size.width / 2f, 54f * sy))
        }
    }
}

private fun DrawScope.drawCollar(
    style: JerseyCollarStyle,
    collarColor: Color,
    accent: Color,
    sx: Float,
    sy: Float
) {
    when (style) {
        JerseyCollarStyle.VNECK -> {
            val vPath = Path().apply {
                moveTo(60f * sx, 12f * sy)
                lineTo(75f * sx, 31f * sy)
                lineTo(90f * sx, 12f * sy)
                lineTo(84f * sx, 12f * sy)
                lineTo(75f * sx, 24f * sy)
                lineTo(66f * sx, 12f * sy)
                close()
            }
            drawPath(vPath, collarColor)
            drawPath(vPath, accent, style = Stroke(width = 1.2f * sx))
        }
        JerseyCollarStyle.POLO -> {
            val leftLeaf = Path().apply {
                moveTo(57f * sx, 12f * sy)
                lineTo(75f * sx, 22f * sy)
                lineTo(69f * sx, 30f * sy)
                lineTo(54f * sx, 19f * sy)
                close()
            }
            val rightLeaf = Path().apply {
                moveTo(93f * sx, 12f * sy)
                lineTo(75f * sx, 22f * sy)
                lineTo(81f * sx, 30f * sy)
                lineTo(96f * sx, 19f * sy)
                close()
            }
            drawPath(leftLeaf, collarColor)
            drawPath(rightLeaf, collarColor)
            drawRect(accent, Offset(73f * sx, 22f * sy), Size(4f * sx, 14f * sy))
        }
        JerseyCollarStyle.MANDARIN -> {
            drawRoundRect(
                color = collarColor,
                topLeft = Offset(59f * sx, 10f * sy),
                size = Size(32f * sx, 12f * sy),
                cornerRadius = CornerRadius(4f * sx, 4f * sy)
            )
            drawLine(accent, Offset(75f * sx, 22f * sy), Offset(75f * sx, 32f * sy), strokeWidth = 2.4f * sx, cap = StrokeCap.Round)
        }
        JerseyCollarStyle.CREW -> {
            drawArc(
                color = collarColor,
                startAngle = 0f,
                sweepAngle = 180f,
                useCenter = false,
                topLeft = Offset(60f * sx, 6f * sy),
                size = Size(30f * sx, 18f * sy),
                style = Stroke(width = 4.6f * sx)
            )
        }
    }
}

private fun DrawScope.drawJerseyPattern(
    patternId: String,
    primary: Color,
    secondary: Color,
    accent: Color,
    sx: Float,
    sy: Float
) {
    when (patternId) {
        "solid_classic" -> {
            drawRect(secondary.copy(alpha = 0.25f), Offset(42f * sx, 130f * sy), Size(66f * sx, 10f * sy))
        }
        "pinstripes", "diagonal_pinstripes" -> {
            for (i in 0..12) {
                val x = (24f + i * 8.5f) * sx
                if (patternId == "diagonal_pinstripes") {
                    drawLine(accent.copy(alpha = 0.65f), Offset(x - 16f * sx, 10f * sy), Offset(x + 22f * sx, 145f * sy), strokeWidth = 1.6f * sx)
                } else {
                    drawRect(accent.copy(alpha = 0.7f), Offset(x, 10f * sy), Size(1.8f * sx, 135f * sy))
                }
            }
        }
        "broad_vertical", "tricolor_chest" -> {
            drawRect(secondary.copy(alpha = 0.85f), Offset(44f * sx, 10f * sy), Size(14f * sx, 135f * sy))
            drawRect(secondary.copy(alpha = 0.85f), Offset(68f * sx, 10f * sy), Size(14f * sx, 135f * sy))
            drawRect(secondary.copy(alpha = 0.85f), Offset(92f * sx, 10f * sy), Size(14f * sx, 135f * sy))
            if (patternId == "tricolor_chest") {
                drawRect(accent, Offset(42f * sx, 60f * sy), Size(66f * sx, 10f * sy))
            }
        }
        "horizontal_hoops", "heritage_hoop", "horizon_lines" -> {
            val count = if (patternId == "heritage_hoop") 1 else 5
            for (i in 0 until count) {
                val y = if (patternId == "heritage_hoop") 62f else 28f + i * 22f
                drawRect(
                    color = if (i % 2 == 0) secondary.copy(alpha = 0.85f) else accent.copy(alpha = 0.65f),
                    topLeft = Offset(10f * sx, y * sy),
                    size = Size(130f * sx, (if (patternId == "horizon_lines") 4f else 11f) * sy)
                )
            }
        }
        "diagonal_sash", "reverse_sash", "twin_sash" -> {
            val sash = Path().apply {
                if (patternId == "reverse_sash") {
                    moveTo(96f * sx, 10f * sy); lineTo(122f * sx, 10f * sy)
                    lineTo(54f * sx, 145f * sy); lineTo(28f * sx, 145f * sy)
                } else {
                    moveTo(28f * sx, 10f * sy); lineTo(54f * sx, 10f * sy)
                    lineTo(122f * sx, 145f * sy); lineTo(96f * sx, 145f * sy)
                }
                close()
            }
            drawPath(sash, secondary.copy(alpha = 0.9f))
            if (patternId == "twin_sash") {
                drawLine(accent, Offset(38f * sx, 10f * sy), Offset(106f * sx, 145f * sy), strokeWidth = 4f * sx)
            }
        }
        "bold_chevron", "double_chevron", "inverted_v", "split_chevron", "sunset_chevron" -> {
            val chev = Path().apply {
                moveTo(10f * sx, 54f * sy)
                lineTo(75f * sx, 98f * sy)
                lineTo(140f * sx, 54f * sy)
                lineTo(140f * sx, 76f * sy)
                lineTo(75f * sx, 120f * sy)
                lineTo(10f * sx, 76f * sy)
                close()
            }
            drawPath(chev, secondary.copy(alpha = 0.92f))
            if (patternId == "double_chevron" || patternId == "split_chevron") {
                drawLine(accent, Offset(10f * sx, 46f * sy), Offset(75f * sx, 90f * sy), strokeWidth = 4f * sx)
                drawLine(accent, Offset(75f * sx, 90f * sy), Offset(140f * sx, 46f * sy), strokeWidth = 4f * sx)
            }
        }
        "half_and_half" -> {
            drawRect(secondary, Offset(75f * sx, 10f * sy), Size(75f * sx, 135f * sy))
        }
        "quartered" -> {
            drawRect(secondary, Offset(0f, 10f * sy), Size(75f * sx, 68f * sy))
            drawRect(secondary, Offset(75f * sx, 78f * sy), Size(75f * sx, 68f * sy))
        }
        "shoulder_yoke", "winged_shoulders", "retro_90s_band", "gold_crown_trim" -> {
            drawRect(secondary, Offset(0f, 10f * sy), Size(150f * sx, 36f * sy))
            drawRect(accent, Offset(0f, 44f * sy), Size(150f * sx, 4f * sy))
        }
        "side_panels", "piping_trim", "royal_band" -> {
            drawRect(secondary, Offset(42f * sx, 50f * sy), Size(9f * sx, 92f * sy))
            drawRect(secondary, Offset(99f * sx, 50f * sy), Size(9f * sx, 92f * sy))
            drawLine(accent, Offset(51f * sx, 50f * sy), Offset(51f * sx, 140f * sy), strokeWidth = 1.6f * sx)
            drawLine(accent, Offset(99f * sx, 50f * sy), Offset(99f * sx, 140f * sy), strokeWidth = 1.6f * sx)
        }
        "vertical_gradient", "hem_gradient", "flame_hem" -> {
            drawRect(
                brush = Brush.verticalGradient(
                    colors = if (patternId == "flame_hem") listOf(primary, primary, accent, secondary)
                    else listOf(primary, secondary)
                ),
                topLeft = Offset(0f, 10f * sy),
                size = Size(150f * sx, 135f * sy)
            )
        }
        "lightning_bolt", "velocity_streaks", "floodlight_beams" -> {
            val bolt = Path().apply {
                moveTo(86f * sx, 14f * sy)
                lineTo(60f * sx, 74f * sy)
                lineTo(78f * sx, 74f * sy)
                lineTo(58f * sx, 138f * sy)
                lineTo(96f * sx, 64f * sy)
                lineTo(76f * sx, 64f * sy)
                close()
            }
            drawPath(bolt, accent.copy(alpha = 0.72f))
        }
        "diamond_lattice", "honeycomb_hex", "crosshatch", "royal_argyle", "checkered_flag", "crystal_facets", "shatter_glass", "mosaic_shards" -> {
            for (r in 0..5) {
                for (c in 0..5) {
                    if ((r + c) % 2 == 0) {
                        val dx = (38f + c * 15f) * sx
                        val dy = (20f + r * 20f) * sy
                        val diamond = Path().apply {
                            moveTo(dx, dy - 8f * sy)
                            lineTo(dx + 8f * sx, dy)
                            lineTo(dx, dy + 8f * sy)
                            lineTo(dx - 8f * sx, dy)
                            close()
                        }
                        drawPath(diamond, secondary.copy(alpha = 0.38f))
                    }
                }
            }
        }
        "tidal_waves", "mountain_peaks", "zigzag_pulse" -> {
            val peak = Path().apply {
                moveTo(20f * sx, 140f * sy)
                lineTo(48f * sx, 90f * sy)
                lineTo(75f * sx, 118f * sy)
                lineTo(102f * sx, 85f * sy)
                lineTo(132f * sx, 140f * sy)
                close()
            }
            drawPath(peak, secondary.copy(alpha = 0.75f))
            drawPath(peak, accent.copy(alpha = 0.55f), style = Stroke(width = 2.5f * sx))
        }
        else -> {
            // Sunburst, tiger stripes, emerald mesh, cyber circuit, dots, crest watermark
            for (i in 0..6) {
                val x = (28f + i * 16f) * sx
                drawLine(secondary.copy(alpha = 0.45f), Offset(75f * sx, 138f * sy), Offset(x, 12f * sy), strokeWidth = 4.5f * sx)
            }
        }
    }
}
