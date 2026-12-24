package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.data.FaceCatalog
import com.example.data.PlayerImageStore
import com.example.model.Player
import com.example.model.PlayerFaceAttributes
import com.example.model.TeamKit
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.parseHexColor

/**
 * Renders a player's uploaded Photo Picker image when present, or seamlessly falls back
 * to a rich procedural broadcast cricket portrait driven by PlayerFaceAttributes.
 */
@Composable
fun PlayerAvatar(
    player: Player,
    modifier: Modifier = Modifier,
    size: Dp = 56.dp,
    cornerRadius: Dp = 12.dp,
    kit: TeamKit? = null,
    overrideImageUri: String? = player.imageUri,
    overrideFace: PlayerFaceAttributes? = null,
    borderColor: Color = BroadcastBorderSubtle,
    borderWidth: Dp = 1.dp
) {
    val shape = RoundedCornerShape(cornerRadius)
    var bitmap by remember(overrideImageUri) {
        mutableStateOf<ImageBitmap?>(PlayerImageStore.getCachedBitmap(overrideImageUri))
    }

    LaunchedEffect(overrideImageUri) {
        if (overrideImageUri.isNullOrBlank()) {
            bitmap = null
        } else if (bitmap == null) {
            bitmap = PlayerImageStore.loadBitmap(overrideImageUri)
        }
    }

    Box(
        modifier = modifier
            .size(size)
            .clip(shape)
            .background(Color(0xFF130826))
            .border(borderWidth, borderColor, shape)
    ) {
        val loaded = bitmap
        if (loaded != null) {
            Image(
                bitmap = loaded,
                contentDescription = "${player.name} portrait",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
        } else {
            val attrs = overrideFace ?: player.faceAttributes.takeIf { it.skinToneId != null || it.presetId != null }
                ?: remember(player.id, player.name, player.nationality, player.role) {
                    FaceCatalog.deriveDefaultFaceAttributes(player)
                }
            ProceduralPlayerFaceCanvas(
                attributes = attrs,
                kitPrimary = parseHexColor(kit?.primaryColor ?: "#1E293B"),
                kitSecondary = parseHexColor(kit?.secondaryColor ?: "#F59E0B"),
                modifier = Modifier.fillMaxSize()
            )
        }
    }
}

@Composable
fun ProceduralPlayerFaceCanvas(
    attributes: PlayerFaceAttributes,
    kitPrimary: Color = Color(0xFF1E293B),
    kitSecondary: Color = Color(0xFFF59E0B),
    modifier: Modifier = Modifier
) {
    val skin = remember(attributes.skinToneId, attributes.skinTone) {
        FaceCatalog.resolveSkinTone(attributes)
    }
    val skinBase = parseHexColor(skin.base)
    val skinShadow = parseHexColor(skin.shadow)
    val skinLip = parseHexColor(skin.lip)
    val hairColor = parseHexColor(attributes.hairColor ?: "#151515")
    val eyeColor = parseHexColor(attributes.eyeColor ?: "#2B1A11")

    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val cx = w * 0.5f

        // Broadcast studio vignette background
        drawRect(
            brush = Brush.verticalGradient(
                colors = listOf(Color(0xFF1F103D), Color(0xFF0E0520), kitPrimary.copy(alpha = 0.45f))
            )
        )
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(kitSecondary.copy(alpha = 0.25f), Color.Transparent),
                center = Offset(cx, h * 0.45f),
                radius = w * 0.55f
            ),
            radius = w * 0.55f,
            center = Offset(cx, h * 0.45f)
        )

        // Shoulders / Jersey collar
        val shoulderPath = Path().apply {
            moveTo(w * 0.04f, h * 1.02f)
            quadraticTo(w * 0.14f, h * 0.77f, w * 0.36f, h * 0.74f)
            lineTo(w * 0.64f, h * 0.74f)
            quadraticTo(w * 0.86f, h * 0.77f, w * 0.96f, h * 1.02f)
            close()
        }
        drawPath(shoulderPath, color = kitPrimary)
        // Collar V-trim
        val collarPath = Path().apply {
            moveTo(w * 0.38f, h * 0.74f)
            lineTo(cx, h * 0.89f)
            lineTo(w * 0.62f, h * 0.74f)
        }
        drawPath(collarPath, color = kitSecondary, style = Stroke(width = w * 0.045f, cap = StrokeCap.Round))

        // Neck
        drawRect(
            color = skinShadow,
            topLeft = Offset(cx - w * 0.11f, h * 0.62f),
            size = Size(w * 0.22f, h * 0.16f)
        )
        drawOval(
            color = skinBase,
            topLeft = Offset(cx - w * 0.105f, h * 0.67f),
            size = Size(w * 0.21f, h * 0.12f)
        )

        // Ears
        drawOval(
            color = skinShadow,
            topLeft = Offset(cx - w * 0.27f, h * 0.39f),
            size = Size(w * 0.09f, h * 0.15f)
        )
        drawOval(
            color = skinShadow,
            topLeft = Offset(cx + w * 0.18f, h * 0.39f),
            size = Size(w * 0.09f, h * 0.15f)
        )

        // Long hair behind head
        if (attributes.hairStyle == "long") {
            drawRoundRect(
                color = hairColor,
                topLeft = Offset(cx - w * 0.27f, h * 0.22f),
                size = Size(w * 0.54f, h * 0.48f),
                cornerRadius = CornerRadius(w * 0.22f, w * 0.22f)
            )
        }

        // Head shape with subtle side shading
        drawOval(
            brush = Brush.horizontalGradient(
                colors = listOf(skinShadow, skinBase, skinBase, skinShadow),
                startX = cx - w * 0.23f,
                endX = cx + w * 0.23f
            ),
            topLeft = Offset(cx - w * 0.225f, h * 0.18f),
            size = Size(w * 0.45f, h * 0.51f)
        )

        // Beard styles
        drawBeard(attributes.beardStyle, hairColor, skinShadow, cx, w, h)

        // Eyes & brows
        val eyeY = h * 0.425f
        val eyeOffX = w * 0.092f
        val browRaise = when (attributes.expression) {
            "fierce" -> 0.015f
            "smiling" -> -0.012f
            else -> 0f
        }
        // Eyebrows
        drawLine(
            color = hairColor,
            start = Offset(cx - eyeOffX - w * 0.055f, eyeY - h * (0.06f - browRaise)),
            end = Offset(cx - eyeOffX + w * 0.045f, eyeY - h * (0.055f + browRaise)),
            strokeWidth = w * 0.028f,
            cap = StrokeCap.Round
        )
        drawLine(
            color = hairColor,
            start = Offset(cx + eyeOffX - w * 0.045f, eyeY - h * (0.055f + browRaise)),
            end = Offset(cx + eyeOffX + w * 0.055f, eyeY - h * (0.06f - browRaise)),
            strokeWidth = w * 0.028f,
            cap = StrokeCap.Round
        )

        // Sclera + Iris + Pupil
        listOf(cx - eyeOffX, cx + eyeOffX).forEach { ex ->
            drawOval(
                color = Color(0xFFFDFCFB),
                topLeft = Offset(ex - w * 0.048f, eyeY - h * 0.022f),
                size = Size(w * 0.096f, h * 0.045f)
            )
            drawCircle(color = eyeColor, radius = w * 0.022f, center = Offset(ex, eyeY))
            drawCircle(color = Color(0xFF0A0A0A), radius = w * 0.011f, center = Offset(ex, eyeY))
            drawCircle(color = Color.White, radius = w * 0.005f, center = Offset(ex - w * 0.007f, eyeY - w * 0.007f))
        }

        // Nose
        val nosePath = Path().apply {
            moveTo(cx, h * 0.435f)
            lineTo(cx - w * 0.022f, h * 0.52f)
            quadraticTo(cx, h * 0.54f, cx + w * 0.026f, h * 0.52f)
        }
        drawPath(nosePath, color = skinShadow.copy(alpha = 0.85f), style = Stroke(width = w * 0.018f, cap = StrokeCap.Round))

        // Mouth / Expression
        val mouthY = h * 0.59f
        when (attributes.expression) {
            "smiling" -> {
                val smile = Path().apply {
                    moveTo(cx - w * 0.075f, mouthY - h * 0.008f)
                    quadraticTo(cx, mouthY + h * 0.042f, cx + w * 0.075f, mouthY - h * 0.008f)
                }
                drawPath(smile, color = Color.White, style = Stroke(width = w * 0.026f, cap = StrokeCap.Round))
                drawPath(smile, color = skinLip, style = Stroke(width = w * 0.014f, cap = StrokeCap.Round))
            }
            "fierce" -> {
                drawLine(
                    color = skinLip,
                    start = Offset(cx - w * 0.068f, mouthY + h * 0.006f),
                    end = Offset(cx + w * 0.068f, mouthY - h * 0.004f),
                    strokeWidth = w * 0.022f,
                    cap = StrokeCap.Round
                )
            }
            else -> {
                val neutral = Path().apply {
                    moveTo(cx - w * 0.062f, mouthY)
                    quadraticTo(cx, mouthY + h * 0.016f, cx + w * 0.062f, mouthY)
                }
                drawPath(neutral, color = skinLip, style = Stroke(width = w * 0.022f, cap = StrokeCap.Round))
            }
        }

        // Hair (unless covered by helmet/cap)
        if (attributes.headgear != "helmet" && attributes.headgear != "cap") {
            drawHair(attributes.hairStyle, hairColor, cx, w, h)
        }

        // Headgear
        when (attributes.headgear) {
            "cap" -> {
                drawArc(
                    color = kitPrimary,
                    startAngle = 180f,
                    sweepAngle = 180f,
                    useCenter = true,
                    topLeft = Offset(cx - w * 0.245f, h * 0.14f),
                    size = Size(w * 0.49f, h * 0.34f)
                )
                drawRoundRect(
                    color = kitSecondary,
                    topLeft = Offset(cx - w * 0.24f, h * 0.29f),
                    size = Size(w * 0.48f, h * 0.045f),
                    cornerRadius = CornerRadius(w * 0.02f, w * 0.02f)
                )
                // Peak visor
                drawOval(
                    color = kitPrimary.copy(alpha = 0.92f),
                    topLeft = Offset(cx - w * 0.23f, h * 0.295f),
                    size = Size(w * 0.46f, h * 0.075f)
                )
            }
            "helmet" -> {
                drawArc(
                    color = kitPrimary,
                    startAngle = 165f,
                    sweepAngle = 210f,
                    useCenter = true,
                    topLeft = Offset(cx - w * 0.275f, h * 0.12f),
                    size = Size(w * 0.55f, h * 0.40f)
                )
                // Peak
                drawRoundRect(
                    color = kitSecondary,
                    topLeft = Offset(cx - w * 0.23f, h * 0.31f),
                    size = Size(w * 0.46f, h * 0.042f),
                    cornerRadius = CornerRadius(w * 0.02f, w * 0.02f)
                )
                // Steel grille bars
                val grillColor = Color(0xFFCBD5E1)
                for (i in 0..2) {
                    val gy = h * (0.49f + i * 0.055f)
                    drawLine(
                        color = grillColor,
                        start = Offset(cx - w * 0.24f, gy),
                        end = Offset(cx + w * 0.24f, gy),
                        strokeWidth = w * 0.015f,
                        cap = StrokeCap.Round
                    )
                }
                drawLine(color = grillColor, start = Offset(cx - w * 0.10f, h * 0.45f), end = Offset(cx - w * 0.09f, h * 0.63f), strokeWidth = w * 0.012f)
                drawLine(color = grillColor, start = Offset(cx + w * 0.10f, h * 0.45f), end = Offset(cx + w * 0.09f, h * 0.63f), strokeWidth = w * 0.012f)
            }
            "sunglasses" -> {
                val frame = Color(0xFF0F172A)
                drawRoundRect(
                    color = frame,
                    topLeft = Offset(cx - w * 0.19f, eyeY - h * 0.04f),
                    size = Size(w * 0.165f, h * 0.088f),
                    cornerRadius = CornerRadius(w * 0.03f, w * 0.03f)
                )
                drawRoundRect(
                    color = frame,
                    topLeft = Offset(cx + w * 0.025f, eyeY - h * 0.04f),
                    size = Size(w * 0.165f, h * 0.088f),
                    cornerRadius = CornerRadius(w * 0.03f, w * 0.03f)
                )
                drawLine(color = frame, start = Offset(cx - w * 0.03f, eyeY - h * 0.012f), end = Offset(cx + w * 0.03f, eyeY - h * 0.012f), strokeWidth = w * 0.022f)
                // Lens sheen
                drawLine(color = Color(0x6638BDF8), start = Offset(cx - w * 0.16f, eyeY + h * 0.02f), end = Offset(cx - w * 0.08f, eyeY - h * 0.02f), strokeWidth = w * 0.018f, cap = StrokeCap.Round)
                drawLine(color = Color(0x6638BDF8), start = Offset(cx + w * 0.055f, eyeY + h * 0.02f), end = Offset(cx + w * 0.135f, eyeY - h * 0.02f), strokeWidth = w * 0.018f, cap = StrokeCap.Round)
            }
            "headband" -> {
                drawRoundRect(
                    color = kitSecondary,
                    topLeft = Offset(cx - w * 0.23f, h * 0.265f),
                    size = Size(w * 0.46f, h * 0.055f),
                    cornerRadius = CornerRadius(w * 0.018f, w * 0.018f)
                )
            }
        }
    }
}

private fun DrawScope.drawHair(style: String, hairColor: Color, cx: Float, w: Float, h: Float) {
    when (style) {
        "bald" -> Unit
        "buzz" -> {
            drawArc(
                color = hairColor.copy(alpha = 0.52f),
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(cx - w * 0.225f, h * 0.175f),
                size = Size(w * 0.45f, h * 0.24f)
            )
        }
        "quiff" -> {
            val path = Path().apply {
                moveTo(cx - w * 0.23f, h * 0.31f)
                quadraticTo(cx - w * 0.25f, h * 0.11f, cx - w * 0.02f, h * 0.10f)
                quadraticTo(cx + w * 0.24f, h * 0.10f, cx + w * 0.235f, h * 0.31f)
                quadraticTo(cx + w * 0.12f, h * 0.24f, cx, h * 0.255f)
                quadraticTo(cx - w * 0.12f, h * 0.24f, cx - w * 0.23f, h * 0.31f)
                close()
            }
            drawPath(path, color = hairColor)
        }
        "spiky" -> {
            val path = Path().apply {
                moveTo(cx - w * 0.23f, h * 0.31f)
                lineTo(cx - w * 0.18f, h * 0.14f)
                lineTo(cx - w * 0.09f, h * 0.20f)
                lineTo(cx, h * 0.10f)
                lineTo(cx + w * 0.09f, h * 0.20f)
                lineTo(cx + w * 0.18f, h * 0.13f)
                lineTo(cx + w * 0.23f, h * 0.31f)
                quadraticTo(cx, h * 0.23f, cx - w * 0.23f, h * 0.31f)
                close()
            }
            drawPath(path, color = hairColor)
        }
        "curly" -> {
            listOf(-0.16f, -0.09f, 0f, 0.09f, 0.16f).forEachIndexed { idx, dx ->
                val dy = if (idx == 2) 0.17f else if (idx == 1 || idx == 3) 0.19f else 0.23f
                drawCircle(hairColor, radius = w * 0.082f, center = Offset(cx + w * dx, h * dy))
            }
        }
        "fade" -> {
            drawArc(
                color = hairColor,
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(cx - w * 0.215f, h * 0.155f),
                size = Size(w * 0.43f, h * 0.24f)
            )
            // Side fade taper
            drawRect(hairColor.copy(alpha = 0.25f), Offset(cx - w * 0.222f, h * 0.28f), Size(w * 0.03f, h * 0.13f))
            drawRect(hairColor.copy(alpha = 0.25f), Offset(cx + w * 0.192f, h * 0.28f), Size(w * 0.03f, h * 0.13f))
        }
        else -> {
            drawArc(
                color = hairColor,
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(cx - w * 0.235f, h * 0.15f),
                size = Size(w * 0.47f, h * 0.26f)
            )
        }
    }
}

private fun DrawScope.drawBeard(style: String, hairColor: Color, skinShadow: Color, cx: Float, w: Float, h: Float) {
    when (style) {
        "none" -> Unit
        "stubble" -> {
            drawArc(
                color = hairColor.copy(alpha = 0.28f),
                startAngle = 0f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(cx - w * 0.205f, h * 0.46f),
                size = Size(w * 0.41f, h * 0.225f)
            )
        }
        "moustache" -> {
            val stache = Path().apply {
                moveTo(cx - w * 0.088f, h * 0.562f)
                quadraticTo(cx, h * 0.525f, cx + w * 0.088f, h * 0.562f)
                quadraticTo(cx, h * 0.555f, cx - w * 0.088f, h * 0.562f)
                close()
            }
            drawPath(stache, color = hairColor)
        }
        "goatee" -> {
            drawOval(
                color = hairColor.copy(alpha = 0.92f),
                topLeft = Offset(cx - w * 0.085f, h * 0.585f),
                size = Size(w * 0.17f, h * 0.105f)
            )
            drawRect(
                color = hairColor,
                topLeft = Offset(cx - w * 0.075f, h * 0.545f),
                size = Size(w * 0.15f, h * 0.025f)
            )
        }
        "full" -> {
            val beard = Path().apply {
                moveTo(cx - w * 0.205f, h * 0.49f)
                quadraticTo(cx - w * 0.21f, h * 0.69f, cx, h * 0.705f)
                quadraticTo(cx + w * 0.21f, h * 0.69f, cx + w * 0.205f, h * 0.49f)
                lineTo(cx + w * 0.16f, h * 0.52f)
                quadraticTo(cx + w * 0.14f, h * 0.60f, cx + w * 0.06f, h * 0.56f)
                lineTo(cx - w * 0.06f, h * 0.56f)
                quadraticTo(cx - w * 0.14f, h * 0.60f, cx - w * 0.16f, h * 0.52f)
                close()
            }
            drawPath(beard, color = hairColor.copy(alpha = 0.92f))
            // Soft jawline highlight shadow
            drawOval(skinShadow.copy(alpha = 0.12f), Offset(cx - w * 0.12f, h * 0.60f), Size(w * 0.24f, h * 0.06f))
        }
    }
}
