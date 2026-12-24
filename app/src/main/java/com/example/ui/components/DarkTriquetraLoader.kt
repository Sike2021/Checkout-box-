package com.example.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.TriquetraCrimson
import com.example.ui.theme.TriquetraCrimsonBright
import com.example.ui.theme.TriquetraCrimsonDeep
import com.example.ui.theme.TriquetraEmberCore
import com.example.ui.theme.TriquetraGoldTip
import com.example.ui.theme.TriquetraVoid
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun DarkTriquetraEmblem(
    size: Dp = 128.dp,
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "triquetra")
    val travel by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2100, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "ring_travel"
    )
    val orbitAngle by transition.animateFloat(
        initialValue = 360f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 18000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "orbit"
    )
    val auraPulse by transition.animateFloat(
        initialValue = 0.88f,
        targetValue = 1.12f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2800, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "aura"
    )

    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val scale = this.size.minDimension / 120f
            val center = Offset(this.size.width / 2f, this.size.height / 2f)

            // Outer glowing crimson aura
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        TriquetraCrimson.copy(alpha = 0.34f),
                        TriquetraCrimsonDeep.copy(alpha = 0.14f),
                        Color.Transparent
                    ),
                    center = center,
                    radius = 58f * scale * auraPulse
                ),
                radius = 58f * scale * auraPulse,
                center = center
            )

            // Dotted outer orbital ring
            rotate(degrees = orbitAngle, pivot = center) {
                val orbitRadius = 53f * scale
                val dots = 24
                for (i in 0 until dots) {
                    val angle = (i * (360f / dots)) * (PI / 180.0)
                    val dx = center.x + (cos(angle) * orbitRadius).toFloat()
                    val dy = center.y + (sin(angle) * orbitRadius).toFloat()
                    drawCircle(
                        color = TriquetraCrimson.copy(alpha = 0.32f),
                        radius = 1.2f * scale,
                        center = Offset(dx, dy)
                    )
                }
            }

            // Three interlocking Triquetra rings
            val ringRadius = 24f * scale
            val ringCenters = listOf(
                Offset(center.x, center.y - 20f * scale),
                Offset(center.x - 17.5f * scale, center.y + 10f * scale),
                Offset(center.x + 17.5f * scale, center.y + 10f * scale)
            )
            val strokeWidth = 3.2f * scale
            val trackWidth = 2.6f * scale

            ringCenters.forEachIndexed { idx, rc ->
                val phaseOffset = idx * 120f
                drawCircle(
                    color = TriquetraCrimsonBright.copy(alpha = 0.22f),
                    radius = ringRadius,
                    center = rc,
                    style = Stroke(width = trackWidth)
                )
                val arcBrush = if (idx == 1) {
                    Brush.sweepGradient(
                        colors = listOf(TriquetraGoldTip, TriquetraCrimson, TriquetraCrimsonDeep, TriquetraGoldTip),
                        center = rc
                    )
                } else {
                    Brush.sweepGradient(
                        colors = listOf(TriquetraCrimsonBright, TriquetraCrimson, TriquetraGoldTip, TriquetraCrimsonBright),
                        center = rc
                    )
                }
                drawArc(
                    brush = arcBrush,
                    startAngle = travel + phaseOffset,
                    sweepAngle = 104f,
                    useCenter = false,
                    topLeft = Offset(rc.x - ringRadius, rc.y - ringRadius),
                    size = Size(ringRadius * 2f, ringRadius * 2f),
                    style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
                )
            }

            // Central unifying inner ring & pinpoint ember
            drawCircle(
                color = TriquetraEmberCore.copy(alpha = 0.42f * auraPulse),
                radius = 10f * scale * (0.94f + (auraPulse - 0.88f) * 0.4f),
                center = center,
                style = Stroke(width = 1.2f * scale)
            )
            drawCircle(
                color = TriquetraEmberCore,
                radius = 2.4f * scale,
                center = center
            )
        }
    }
}

@Composable
fun DarkTriquetraLoader(
    label: String = stringResource(R.string.loading_franchise_data),
    modifier: Modifier = Modifier
) {
    val driftTransition = rememberInfiniteTransition(label = "fog_drift")
    val driftScale by driftTransition.animateFloat(
        initialValue = 1.18f,
        targetValue = 1.28f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 12000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "fog_scale"
    )
    val barProgress by driftTransition.animateFloat(
        initialValue = -0.35f,
        targetValue = 1.1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1650, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "blood_bar"
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(TriquetraVoid),
        contentAlignment = Alignment.Center
    ) {
        // Original dark_blood_fog.jpg artwork uploaded with the web project
        Image(
            painter = painterResource(R.drawable.dark_blood_fog),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                    scaleX = driftScale
                    scaleY = driftScale
                    alpha = 0.78f
                }
        )

        // Crimson vignette overlay
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.radialGradient(
                        colors = listOf(
                            Color(0x3DB91C1C),
                            Color(0x9E0A0205),
                            Color(0xF0050103)
                        )
                    )
                )
        )

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier.padding(24.dp)
        ) {
            DarkTriquetraEmblem(size = 132.dp)
            Spacer(modifier = Modifier.height(22.dp))
            Text(
                text = label.uppercase(),
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp,
                letterSpacing = 4.sp,
                color = TriquetraEmberCore.copy(alpha = 0.92f)
            )
            Spacer(modifier = Modifier.height(14.dp))
            // Animated crimson sweep progress track
            Canvas(
                modifier = Modifier
                    .width(180.dp)
                    .height(3.dp)
                    .clip(RoundedCornerShape(2.dp))
                    .background(TriquetraCrimson.copy(alpha = 0.22f))
            ) {
                val barW = size.width * 0.36f
                val startX = size.width * barProgress
                drawRoundRect(
                    brush = Brush.horizontalGradient(
                        colors = listOf(
                            Color.Transparent,
                            TriquetraCrimsonBright,
                            TriquetraGoldTip,
                            Color.Transparent
                        ),
                        startX = startX,
                        endX = startX + barW
                    ),
                    topLeft = Offset(startX, 0f),
                    size = Size(barW, size.height),
                    cornerRadius = CornerRadius(2f, 2f)
                )
            }
        }
    }
}
