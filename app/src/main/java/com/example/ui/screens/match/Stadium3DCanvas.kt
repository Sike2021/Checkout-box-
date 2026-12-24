package com.example.ui.screens.match

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.FieldPreset
import com.example.engine.UmpireSignal
import com.example.engine.WagonWheelShot
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.JetBrainsMonoFamily
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.tan

/**
 * Exact port of ShotTimingGrade from components/match/LiveMatch3DStriker.tsx
 */
enum class ShotTimingGrade(val label: String, val color: Color) {
    PERFECT("PERFECT TIMING!", Color(0xFF34D399)),
    GOOD("GOOD TIMING", Color(0xFF2DD4BF)),
    EARLY("EARLY SWING", Color(0xFFFBBF24)),
    LATE("LATE ON SHOT", Color(0xFFFB7185)),
    AUTO("AUTO TIMING", Color(0xFF94A3B8))
}

/**
 * Exact 12 camera presets from components/match/LiveMatch3DStriker.tsx
 */
enum class StrikerCamMode(val label: String, val fovDeg: Float) {
    STRIKER("Striker", 48f),
    BATTER_HELMET("Helmet", 58f),
    BOWLER_RUN("Bowler", 46f),
    KEEPER("Keeper", 50f),
    NON_STRIKER("Non-Str", 46f),
    SLIP_CORDON("Slip", 44f),
    BROADCAST_END("TV End", 38f),
    SIDE_SQUARE("Side TV", 42f),
    STUMP_CAM("Stump", 62f),
    SPIDERCAM("Spider", 46f),
    DEEP_BOUNDARY("Boundary", 36f),
    FULL_STADIUM("Aerial", 48f)
}

/**
 * Exact 9 outfielder world coordinates (meters) from LiveMatch3DStriker.tsx
 */
private val FIELD_COORDS_3D = listOf(
    -11f to -21f, // Fine Leg
    18f to -14f,  // Slip / Third Man
    -24f to 2f,   // Square Leg
    24f to 4f,    // Point / Cover
    -41f to -26f, // Deep Fine Leg
    44f to -22f,  // Deep Third Man
    -34f to 34f,  // Long-On
    36f to 32f,   // Long-Off
    -5f to 48f    // Straight Boundary
)

private data class Vec3(val x: Float, val y: Float, val z: Float) {
    operator fun minus(o: Vec3) = Vec3(x - o.x, y - o.y, z - o.z)
    fun dot(o: Vec3) = x * o.x + y * o.y + z * o.z
    fun cross(o: Vec3) = Vec3(
        y * o.z - z * o.y,
        z * o.x - x * o.z,
        x * o.y - y * o.x
    )
    fun norm(): Vec3 {
        val len = kotlin.math.sqrt(x * x + y * y + z * z).coerceAtLeast(1e-5f)
        return Vec3(x / len, y / len, z / len)
    }
}

private data class Proj3D(val sx: Float, val sy: Float, val scale: Float, val depth: Float)

private class Cam3D(
    val pos: Vec3,
    lookAt: Vec3,
    val fovDeg: Float,
    val viewW: Float,
    val viewH: Float
) {
    private val forward = (lookAt - pos).norm()
    private val right = forward.cross(Vec3(0f, 1f, 0f)).norm()
    private val up = right.cross(forward).norm()
    private val focal = (viewH * 0.5f) / tan((fovDeg * 0.5f) * (PI.toFloat() / 180f))

    fun project(world: Vec3): Proj3D? {
        val rel = world - pos
        val cz = rel.dot(forward)
        if (cz <= 0.35f) return null
        val cx = rel.dot(right)
        val cy = rel.dot(up)
        val sc = focal / cz
        return Proj3D(viewW * 0.5f + cx * sc, viewH * 0.5f - cy * sc, sc, cz)
    }
}

private fun lerpF(a: Float, b: Float, t: Float): Float = a + (b - a) * t.coerceIn(0f, 1f)
private fun easeSmooth(t: Float): Float {
    val c = t.coerceIn(0f, 1f)
    return c * c * (3f - 2f * c)
}

@Composable
fun Stadium3DCanvas(
    groundName: String,
    activeFieldPreset: FieldPreset,
    deliveryTrigger: DeliveryTrigger?,
    wagonShots: List<WagonWheelShot>,
    lastShot: WagonWheelShot?,
    lastShotName: String,
    umpireSignal: UmpireSignal,
    isFreeHit: Boolean,
    battingKitPrimary: Color,
    battingKitTrousers: Color,
    fieldingKitPrimary: Color,
    fieldingKitTrousers: Color,
    strikerName: String,
    bowlerName: String,
    showWagonWheel: Boolean,
    lightPhase: StadiumLightPhase,
    weather: StadiumWeather,
    onShotTimingLocked: ((ShotTimingGrade) -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    var camMode by remember { mutableStateOf(StrikerCamMode.STRIKER) }
    var simClock by remember { mutableFloatStateOf(0f) }
    var ballTime by remember { mutableFloatStateOf(0f) }
    var ballActive by remember { mutableStateOf(false) }
    var timingCursor by remember { mutableFloatStateOf(0.5f) }
    var lockedTiming by remember { mutableStateOf<ShotTimingGrade?>(null) }

    LaunchedEffect(deliveryTrigger?.nonce) {
        if (deliveryTrigger != null && deliveryTrigger.nonce > 0) {
            ballTime = 0f
            ballActive = true
            lockedTiming = null
        }
    }

    LaunchedEffect(Unit) {
        var lastNanos = 0L
        while (true) {
            withFrameNanos { nanos ->
                val dt = if (lastNanos == 0L) 0.016f else ((nanos - lastNanos) / 1_000_000_000f).coerceIn(0.001f, 0.05f)
                lastNanos = nanos
                simClock += dt
                if (ballActive) {
                    ballTime += dt
                    if (ballTime < 0.94f && lockedTiming == null) {
                        timingCursor = 0.5f + 0.46f * sin(ballTime * 7.2f)
                    } else if (ballTime >= 0.94f && lockedTiming == null) {
                        lockedTiming = ShotTimingGrade.AUTO
                    }
                    if (ballTime >= 4.4f) {
                        ballActive = false
                    }
                }
            }
        }
    }

    Box(modifier = modifier) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            drawExact3DStadium(
                camMode = camMode,
                clock = simClock,
                t = if (ballActive) ballTime else 0f,
                ballActive = ballActive,
                trigger = deliveryTrigger,
                umpireSignal = umpireSignal,
                battingPrimary = battingKitPrimary,
                battingTrousers = battingKitTrousers,
                fieldingPrimary = fieldingKitPrimary,
                fieldingTrousers = fieldingKitTrousers,
                lightPhase = lightPhase,
                weather = weather,
                wagonShots = wagonShots,
                showWagonWheel = showWagonWheel
            )
        }

        // Interactive Shot Timing Meter (from LiveMatch3DStriker.tsx)
        if (ballActive && ballTime < 1.15f) {
            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 36.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0xD9061812))
                    .border(1.dp, Color(0x88F5C542), RoundedCornerShape(10.dp))
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .width(150.dp)
                            .height(10.dp)
                            .clip(RoundedCornerShape(5.dp))
                            .background(Color(0xFF1E293B))
                    ) {
                        // GOOD zone
                        Box(
                            modifier = Modifier
                                .align(Alignment.Center)
                                .width(75.dp)
                                .height(10.dp)
                                .background(Color(0xFF0D9488).copy(alpha = 0.65f))
                        )
                        // PERFECT zone
                        Box(
                            modifier = Modifier
                                .align(Alignment.Center)
                                .width(32.dp)
                                .height(10.dp)
                                .background(Color(0xFF34D399))
                        )
                        // Moving needle
                        val needleFrac = timingCursor.coerceIn(0f, 1f)
                        Box(
                            modifier = Modifier
                                .align(Alignment.CenterStart)
                                .padding(start = (needleFrac * 144f).dp)
                                .width(6.dp)
                                .height(10.dp)
                                .clip(RoundedCornerShape(3.dp))
                                .background(Color.White)
                        )
                    }
                    Box(
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .clip(RoundedCornerShape(6.dp))
                            .background(if (lockedTiming == null) BroadcastAmber else lockedTiming!!.color)
                            .clickable(enabled = lockedTiming == null) {
                                val dist = abs(timingCursor - 0.5f)
                                val grade = when {
                                    dist <= 0.11f -> ShotTimingGrade.PERFECT
                                    dist <= 0.25f -> ShotTimingGrade.GOOD
                                    timingCursor < 0.5f -> ShotTimingGrade.EARLY
                                    else -> ShotTimingGrade.LATE
                                }
                                lockedTiming = grade
                                onShotTimingLocked?.invoke(grade)
                            }
                            .padding(horizontal = 10.dp, vertical = 4.dp)
                            .testTag("timing_hit_button"),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = if (lockedTiming == null) "HIT!" else lockedTiming!!.name,
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.Black,
                            fontSize = 11.sp,
                            color = Color(0xFF0F172A)
                        )
                    }
                }
            }
        }

        // Scrollable 12 Camera Preset Selector Bar (bottom of 3D view)
        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(Color(0xB804100C))
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 6.dp, vertical = 3.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            StrikerCamMode.entries.forEach { preset ->
                val selected = camMode == preset
                Box(
                    modifier = Modifier
                        .minimumInteractiveComponentSize()
                        .clip(RoundedCornerShape(5.dp))
                        .background(if (selected) BroadcastCyan else Color(0x661E293B))
                        .clickable { camMode = preset }
                        .padding(horizontal = 7.dp, vertical = 3.dp)
                        .testTag("cam3d_${preset.name.lowercase()}"),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = preset.label,
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 8.sp,
                        color = if (selected) Color(0xFF0F172A) else Color(0xFFE2E8F0)
                    )
                }
            }
        }
    }
}

private fun DrawScope.drawExact3DStadium(
    camMode: StrikerCamMode,
    clock: Float,
    t: Float,
    ballActive: Boolean,
    trigger: DeliveryTrigger?,
    umpireSignal: UmpireSignal,
    battingPrimary: Color,
    battingTrousers: Color,
    fieldingPrimary: Color,
    fieldingTrousers: Color,
    lightPhase: StadiumLightPhase,
    weather: StadiumWeather,
    wagonShots: List<WagonWheelShot>,
    showWagonWheel: Boolean
) {
    val w = size.width
    val h = size.height

    // 1. Sky backdrop (exact getSkyAtmosphere colors from LiveMatch3DStriker.tsx)
    val skyColors = when {
        weather == StadiumWeather.RAIN || weather == StadiumWeather.OVERCAST -> {
            if (lightPhase == StadiumLightPhase.NIGHT) listOf(Color(0xFF071122), Color(0xFF0C2340))
            else listOf(Color(0xFF334155), Color(0xFF475569))
        }
        lightPhase == StadiumLightPhase.NIGHT -> listOf(Color(0xFF040B1A), Color(0xFF0C1C3A))
        lightPhase == StadiumLightPhase.TWILIGHT -> listOf(Color(0xFF231542), Color(0xFF7C2D12), Color(0xFF1E3A5F))
        else -> listOf(Color(0xFF1D68B5), Color(0xFF3B82F6), Color(0xFF93C5FD))
    }
    drawRect(Brush.verticalGradient(skyColors))

    // 2. Compute 3D ball position (exact coordinates from LiveMatch3DStriker.tsx)
    val bowlReleaseX = 0.78f
    val bowlReleaseZ = 9.35f
    val isSix = trigger?.runs == 6
    val isFour = trigger?.runs == 4
    val isWicket = trigger?.isWicket == true
    val isBowled = isWicket && (trigger?.dismissalType?.contains("b ", true) == true || trigger?.dismissalType?.contains("Bowled", true) == true)
    val angle = trigger?.shotAngleRad ?: 0.5f
    val targetDist = when {
        isSix -> 68f
        isFour -> 59f
        trigger != null && trigger.runs >= 1 -> 30f + trigger.runs * 7f
        else -> 18f
    }
    val targetX = sin(angle) * targetDist
    val targetZ = -9.1f + cos(angle) * targetDist

    val showBall = ballActive && t >= 0.94f
    var ballPos = Vec3(bowlReleaseX, 2.05f, bowlReleaseZ)
    if (showBall) {
        ballPos = when {
            t < 1.48f -> {
                val dp = ((t - 0.94f) / 0.54f).coerceIn(0f, 1f)
                val bounceFrac = 0.68f
                val bx = lerpF(bowlReleaseX, 0f, dp)
                val bz = lerpF(bowlReleaseZ, -9.1f, dp)
                val by = if (dp <= bounceFrac) {
                    val p1 = dp / bounceFrac
                    max(0.11f, 2.15f * (1f - p1 * p1))
                } else {
                    val p2 = (dp - bounceFrac) / (1f - bounceFrac)
                    max(0.11f, sin(p2 * PI.toFloat() * 0.52f) * 0.92f)
                }
                Vec3(bx, by, bz)
            }
            isBowled -> {
                val bp = ((t - 1.48f) / 0.55f).coerceIn(0f, 1f)
                Vec3(bp * 0.4f, 0.65f * (1f - bp * 0.85f), -10.06f - bp * 2.2f)
            }
            t < 3.15f -> {
                val hp = ((t - 1.48f) / 1.67f).coerceIn(0f, 1f)
                val distP = if (isSix) hp else easeSmooth(hp)
                val by = if (isSix) 0.95f * (1f - hp) + sin(hp * PI.toFloat()) * 16f
                else max(0.11f, abs(sin(hp * PI.toFloat() * 3.5f)) * (1f - hp) * 1.4f)
                Vec3(lerpF(0f, targetX, distP), by, lerpF(-9.1f, targetZ, distP))
            }
            else -> Vec3(targetX, 0.14f, targetZ)
        }
    }

    // 3. Exact 12 Camera Preset Positions & LookAt targets
    val runT = if (ballActive) (t / 0.94f).coerceIn(0f, 1f) else 0f
    val (camPos, camLook) = when (camMode) {
        StrikerCamMode.STRIKER -> Vec3(1.15f, 2.35f, -14.8f) to Vec3(0f, 1.35f, 10f)
        StrikerCamMode.BATTER_HELMET -> Vec3(0.42f, 1.66f, -10.35f) to (if (showBall) Vec3(ballPos.x * 0.85f, max(0.7f, ballPos.y * 0.85f), max(-2f, ballPos.z)) else Vec3(0.3f, 1.35f, 9.5f))
        StrikerCamMode.BOWLER_RUN -> Vec3(bowlReleaseX * 1.45f, lerpF(2.7f, 2.35f, runT), lerpF(18.5f, 10.8f, runT) + 3.8f) to Vec3(ballPos.x * 0.45f, max(0.7f, ballPos.y * 0.55f), -10.2f)
        StrikerCamMode.KEEPER -> Vec3(-0.55f, 1.32f, -13.2f) to Vec3(0f, 1.15f, 8.8f)
        StrikerCamMode.NON_STRIKER -> Vec3(-2.35f, 1.78f, 8.6f) to Vec3(0f, 1.12f, -9.8f)
        StrikerCamMode.SLIP_CORDON -> Vec3(4.4f, 1.95f, -13.6f) to Vec3(-0.3f, 1.1f, -4.5f)
        StrikerCamMode.BROADCAST_END -> Vec3(0.35f, 6.4f, 24.5f) to Vec3(0f, 1.1f, -8.5f)
        StrikerCamMode.SIDE_SQUARE -> Vec3(22.5f, 4.6f, -1.2f) to Vec3(0f, 1.05f, -2.5f)
        StrikerCamMode.STUMP_CAM -> Vec3(0f, 0.42f, -10.32f) to (if (showBall) Vec3(ballPos.x * 0.45f, max(0.95f, ballPos.y * 0.65f), 9.5f) else Vec3(0f, 1.35f, 9.5f))
        StrikerCamMode.SPIDERCAM -> if (showBall) Vec3((ballPos.x * 0.85f).coerceIn(-45f, 45f), 20f + ballPos.y * 0.6f, (ballPos.z * 0.85f - 8.2f).coerceIn(-45f, 45f)) to Vec3(ballPos.x * 0.9f, max(0.4f, ballPos.y * 0.5f), ballPos.z * 0.9f) else Vec3(sin(clock * 0.25f) * 9f, 25f, 9f) to Vec3(0f, 0.7f, -1.8f)
        StrikerCamMode.DEEP_BOUNDARY -> Vec3(-30f, 5.8f, 24f) to (if (showBall && t > 1.35f) Vec3(ballPos.x * 0.9f, max(1f, ballPos.y * 0.8f), ballPos.z * 0.9f) else Vec3(0f, 1.2f, -7.5f))
        StrikerCamMode.FULL_STADIUM -> {
            val a = 0.62f + sin(clock * 0.14f) * 0.18f
            Vec3(sin(a) * 44f, 24.5f, cos(a) * 40f) to Vec3(0f, 1.4f, 0f)
        }
    }
    val cam = Cam3D(camPos, camLook, camMode.fovDeg, w, h)

    // 4. Outfield grass oval & stadium stand bowl
    fun drawGroundPoly(radius: Float, color: Color, segments: Int = 40, yLevel: Float = 0f) {
        val path = Path()
        var started = false
        for (i in 0..segments) {
            val a = (i.toFloat() / segments) * 2f * PI.toFloat()
            val p = cam.project(Vec3(cos(a) * radius, yLevel, sin(a) * radius)) ?: continue
            if (!started) {
                path.moveTo(p.sx, p.sy)
                started = true
            } else {
                path.lineTo(p.sx, p.sy)
            }
        }
        if (started) {
            path.close()
            drawPath(path, color)
        }
    }

    drawGroundPoly(72f, Color(0xFF144D29), 40, -0.02f)
    drawGroundPoly(60f, Color(0xFF1B6637), 40, 0f)
    drawGroundPoly(28f, Color(0xFF237B42), 32, 0.01f)

    // Stadium stand perimeter wall + LED ring + Floodlight towers
    val wallSegs = 36
    for (i in 0 until wallSegs) {
        val a0 = (i.toFloat() / wallSegs) * 2f * PI.toFloat()
        val a1 = ((i + 1).toFloat() / wallSegs) * 2f * PI.toFloat()
        val p0 = cam.project(Vec3(cos(a0) * 63f, 0f, sin(a0) * 63f))
        val p1 = cam.project(Vec3(cos(a1) * 63f, 0f, sin(a1) * 63f))
        val t0 = cam.project(Vec3(cos(a0) * 68f, 11f, sin(a0) * 68f))
        val t1 = cam.project(Vec3(cos(a1) * 68f, 11f, sin(a1) * 68f))
        if (p0 != null && p1 != null && t0 != null && t1 != null) {
            val tier = Path().apply {
                moveTo(p0.sx, p0.sy); lineTo(p1.sx, p1.sy); lineTo(t1.sx, t1.sy); lineTo(t0.sx, t0.sy); close()
            }
            drawPath(tier, if (i % 2 == 0) Color(0xFF1E293B) else Color(0xFF283548))
            // Team color LED board at bottom rim
            drawLine(if (i % 2 == 0) battingPrimary else fieldingPrimary, Offset(p0.sx, p0.sy), Offset(p1.sx, p1.sy), strokeWidth = 3f)
        }
    }

    // 4 Floodlight towers
    listOf(Vec3(-48f, 0f, 48f), Vec3(48f, 0f, 48f), Vec3(-48f, 0f, -48f), Vec3(48f, 0f, -48f)).forEach { base ->
        val bp = cam.project(base)
        val tp = cam.project(Vec3(base.x, 34f, base.z))
        if (bp != null && tp != null) {
            drawLine(Color(0xFF94A3B8), Offset(bp.sx, bp.sy), Offset(tp.sx, tp.sy), strokeWidth = 2.4f)
            val glow = if (lightPhase != StadiumLightPhase.DAY) Color(0xFFFEF08A) else Color(0xFFE2E8F0)
            drawCircle(glow.copy(alpha = if (lightPhase == StadiumLightPhase.NIGHT) 0.35f else 0.15f), radius = 16f, center = Offset(tp.sx, tp.sy))
            drawRect(glow, Offset(tp.sx - 6f, tp.sy - 3f), Size(12f, 6f))
        }
    }

    // Boundary rope & 30-yard circle
    for (i in 0 until 40) {
        val a0 = (i.toFloat() / 40) * 2f * PI.toFloat()
        val a1 = ((i + 1).toFloat() / 40) * 2f * PI.toFloat()
        val b0 = cam.project(Vec3(cos(a0) * 59.5f, 0.04f, sin(a0) * 59.5f))
        val b1 = cam.project(Vec3(cos(a1) * 59.5f, 0.04f, sin(a1) * 59.5f))
        if (b0 != null && b1 != null) drawLine(Color.White, Offset(b0.sx, b0.sy), Offset(b1.sx, b1.sy), strokeWidth = 2.2f)
        if (i % 2 == 0) {
            val c0 = cam.project(Vec3(cos(a0) * 27f, 0.04f, sin(a0) * 27f))
            val c1 = cam.project(Vec3(cos(a1) * 27f, 0.04f, sin(a1) * 27f))
            if (c0 != null && c1 != null) drawLine(Color(0x99FFFFFF), Offset(c0.sx, c0.sy), Offset(c1.sx, c1.sy), strokeWidth = 1.4f)
        }
    }

    // 5. Central 22-yard cricket pitch strip
    val pc1 = cam.project(Vec3(-1.55f, 0.02f, -11.2f))
    val pc2 = cam.project(Vec3(1.55f, 0.02f, -11.2f))
    val pc3 = cam.project(Vec3(1.55f, 0.02f, 11.2f))
    val pc4 = cam.project(Vec3(-1.55f, 0.02f, 11.2f))
    if (pc1 != null && pc2 != null && pc3 != null && pc4 != null) {
        val pitchPath = Path().apply {
            moveTo(pc1.sx, pc1.sy); lineTo(pc2.sx, pc2.sy); lineTo(pc3.sx, pc3.sy); lineTo(pc4.sx, pc4.sy); close()
        }
        drawPath(pitchPath, Color(0xFFCBB587))
        // Popping creases
        listOf(-8.9f, 8.9f, -10.06f, 10.06f).forEach { cz ->
            val l = cam.project(Vec3(-1.55f, 0.03f, cz))
            val r = cam.project(Vec3(1.55f, 0.03f, cz))
            if (l != null && r != null) drawLine(Color.White, Offset(l.sx, l.sy), Offset(r.sx, r.sy), strokeWidth = 2f)
        }
    }

    // 6. Wagon wheel rays in 3D space
    if (showWagonWheel) {
        val org = cam.project(Vec3(0f, 0.06f, -9.1f))
        if (org != null) {
            wagonShots.takeLast(18).forEach { s ->
                val d = if (s.runs == 6) 62f else if (s.runs == 4) 58f else 36f
                val angRad = s.angleDeg * (PI.toFloat() / 180f)
                val endP = cam.project(Vec3(sin(angRad) * d, if (s.runs == 6) 6f else 0.08f, -9.1f + cos(angRad) * d))
                if (endP != null) {
                    val col = when {
                        s.isWicket -> Color(0xAAFB7185)
                        s.runs == 6 -> Color(0xCCF5C542)
                        s.runs == 4 -> Color(0xAA2DD4BF)
                        else -> Color(0x44FFFFFF)
                    }
                    drawLine(col, Offset(org.sx, org.sy), Offset(endP.sx, endP.sy), strokeWidth = if (s.runs >= 4) 2.5f else 1.3f)
                }
            }
        }
    }

    // 7. Depth-sorted Stumps + All 11 Fielders + 2 Batters + 2 Umpires (articulated 3D rigs!)
    class Actor3D(val depth: Float, val draw: () -> Unit)
    val actors = ArrayList<Actor3D>(18)

    fun pushStumps(zPos: Float, broken: Boolean) {
        val base = cam.project(Vec3(0f, 0f, zPos)) ?: return
        actors.add(Actor3D(base.depth) {
            listOf(-0.14f, 0f, 0.14f).forEachIndexed { idx, xOff ->
                val b = cam.project(Vec3(xOff, 0f, zPos))
                val tilt = if (broken && idx == 1) 0.25f else 0f
                val top = cam.project(Vec3(xOff + tilt, if (broken && idx == 1) 0.58f else 0.72f, zPos - if (broken) 0.18f else 0f))
                if (b != null && top != null) {
                    drawLine(Color(0xFFF3D9A4), Offset(b.sx, b.sy), Offset(top.sx, top.sy), strokeWidth = max(2f, 0.045f * b.scale), cap = StrokeCap.Round)
                }
            }
            if (!broken) {
                val bl = cam.project(Vec3(-0.14f, 0.73f, zPos))
                val br = cam.project(Vec3(0.14f, 0.73f, zPos))
                if (bl != null && br != null) drawLine(Color(0xFFF59E0B), Offset(bl.sx, bl.sy), Offset(br.sx, br.sy), strokeWidth = max(2f, 0.03f * bl.scale))
            }
        })
    }
    pushStumps(-10.06f, isBowled && t > 1.48f)
    pushStumps(10.06f, false)

    // Articulated 3D Humanoid Rig (ported from CricketPlayerRig.ts & CricketUmpireRig.ts)
    fun pushRig(
        pos: Vec3,
        jersey: Color,
        trousers: Color,
        hasBat: Boolean = false,
        batSwing: Float = 0f,
        isCrouched: Boolean = false,
        isUmpire: Boolean = false,
        signal: UmpireSignal = UmpireSignal.IDLE,
        stridePhase: Float = 0f
    ) {
        val base = cam.project(pos) ?: return
        actors.add(Actor3D(base.depth) {
            val hMul = if (isCrouched) 0.78f else 1f
            val hipY = 0.92f * hMul
            val shY = 1.48f * hMul
            val headY = 1.72f * hMul
            val legSwing = sin(stridePhase) * 0.25f

            val lFoot = cam.project(Vec3(pos.x - 0.16f, 0f, pos.z + legSwing))
            val rFoot = cam.project(Vec3(pos.x + 0.16f, 0f, pos.z - legSwing))
            val hip = cam.project(Vec3(pos.x, hipY, pos.z))
            val shL = cam.project(Vec3(pos.x - 0.24f, shY, pos.z))
            val shR = cam.project(Vec3(pos.x + 0.24f, shY, pos.z))
            val head = cam.project(Vec3(pos.x, headY, pos.z))

            if (hip == null || shL == null || shR == null || head == null) return@Actor3D
            val sw = max(2f, 0.12f * base.scale)

            // Contact shadow
            drawOval(
                color = Color(0x55000000),
                topLeft = Offset(base.sx - 0.4f * base.scale, base.sy - 0.12f * base.scale),
                size = Size(0.8f * base.scale, 0.24f * base.scale)
            )

            // Legs
            if (lFoot != null) drawLine(trousers, Offset(lFoot.sx, lFoot.sy), Offset(hip.sx - 0.08f * base.scale, hip.sy), strokeWidth = sw, cap = StrokeCap.Round)
            if (rFoot != null) drawLine(trousers, Offset(rFoot.sx, rFoot.sy), Offset(hip.sx + 0.08f * base.scale, hip.sy), strokeWidth = sw, cap = StrokeCap.Round)

            // Torso
            val torsoPath = Path().apply {
                moveTo(shL.sx, shL.sy); lineTo(shR.sx, shR.sy)
                lineTo(hip.sx + 0.14f * base.scale, hip.sy); lineTo(hip.sx - 0.14f * base.scale, hip.sy); close()
            }
            drawPath(torsoPath, jersey)

            // Arms & Exact CricketUmpireRig Signals!
            val armW = max(1.8f, 0.09f * base.scale)
            if (isUmpire) {
                val rArmEnd = when (signal) {
                    UmpireSignal.OUT -> Vec3(pos.x + 0.28f, headY + 0.55f, pos.z) // Raised right index finger!
                    UmpireSignal.SIX -> Vec3(pos.x + 0.30f, headY + 0.58f, pos.z) // Both arms straight overhead!
                    UmpireSignal.WIDE -> Vec3(pos.x + 0.72f, shY, pos.z) // Horizontal T-pose!
                    UmpireSignal.NO_BALL -> Vec3(pos.x + 0.74f, shY, pos.z) // Right arm horizontal!
                    UmpireSignal.FOUR -> Vec3(pos.x + 0.45f * sin(clock * 9f), shY - 0.08f, pos.z + 0.18f) // Sweeping arm!
                    else -> Vec3(pos.x + 0.30f, hipY + 0.05f, pos.z)
                }
                val lArmEnd = when (signal) {
                    UmpireSignal.SIX -> Vec3(pos.x - 0.30f, headY + 0.58f, pos.z)
                    UmpireSignal.WIDE -> Vec3(pos.x - 0.72f, shY, pos.z)
                    else -> Vec3(pos.x - 0.30f, hipY + 0.05f, pos.z)
                }
                cam.project(rArmEnd)?.let { drawLine(jersey, Offset(shR.sx, shR.sy), Offset(it.sx, it.sy), strokeWidth = armW, cap = StrokeCap.Round) }
                cam.project(lArmEnd)?.let { drawLine(jersey, Offset(shL.sx, shL.sy), Offset(it.sx, it.sy), strokeWidth = armW, cap = StrokeCap.Round) }
            } else {
                val lHand = cam.project(Vec3(pos.x - 0.34f, hipY + 0.18f, pos.z + if (hasBat) 0.25f else 0f))
                val rHand = cam.project(Vec3(pos.x + 0.32f, hipY + 0.18f - batSwing * 0.25f, pos.z + if (hasBat) 0.25f + batSwing * 0.55f else 0f))
                if (lHand != null) drawLine(jersey, Offset(shL.sx, shL.sy), Offset(lHand.sx, lHand.sy), strokeWidth = armW, cap = StrokeCap.Round)
                if (rHand != null) drawLine(jersey, Offset(shR.sx, shR.sy), Offset(rHand.sx, rHand.sy), strokeWidth = armW, cap = StrokeCap.Round)

                if (hasBat && rHand != null) {
                    val tip = cam.project(Vec3(pos.x + 0.35f + batSwing * 0.4f, if (batSwing > 0.2f) 0.55f else 0.18f, pos.z + 0.3f + batSwing * 0.7f))
                    if (tip != null) drawLine(Color(0xFFE9C46A), Offset(rHand.sx, rHand.sy), Offset(tip.sx, tip.sy), strokeWidth = max(2.2f, 0.085f * base.scale), cap = StrokeCap.Round)
                }
            }

            // Head + Helmet / Umpire Wide-Brim Sun Hat
            val headR = max(2.5f, 0.145f * base.scale)
            drawCircle(Color(0xFFD99B6C), radius = headR, center = Offset(head.sx, head.sy))
            if (isUmpire) {
                // Classic white wide-brim umpire sun hat
                drawOval(Color.White, Offset(head.sx - headR * 1.65f, head.sy - headR * 0.85f), Size(headR * 3.3f, headR * 0.7f))
                drawCircle(Color.White, radius = headR * 0.9f, center = Offset(head.sx, head.sy - headR * 0.55f))
            } else {
                drawArc(
                    color = if (hasBat) battingPrimary else fieldingPrimary,
                    startAngle = 180f, sweepAngle = 180f, useCenter = true,
                    topLeft = Offset(head.sx - headR * 1.05f, head.sy - headR * 1.1f),
                    size = Size(headR * 2.1f, headR * 1.8f)
                )
            }
        })
    }

    // Striker + Non-Striker
    val swingP = if (ballActive && t in 1.32f..2.05f) sin(((t - 1.32f) / 0.73f) * PI.toFloat()) else 0f
    pushRig(Vec3(0.62f, 0f, -9.1f), battingPrimary, battingTrousers, hasBat = true, batSwing = swingP)
    pushRig(Vec3(-1.65f, 0f, 9.0f), battingPrimary, battingTrousers, hasBat = true, stridePhase = if (ballActive && t > 2f) clock * 11f else 0f)

    // Bowler (sprinting from 18.6 -> 9.35)
    val bowlerZ = if (ballActive && t < 1.12f) lerpF(18.6f, 9.0f, (t / 1.12f).coerceIn(0f, 1f)) else 17.5f
    pushRig(Vec3(bowlReleaseX, 0f, bowlerZ), fieldingPrimary, fieldingTrousers, stridePhase = if (ballActive && t < 1.3f) clock * 14f else 0f)

    // Wicketkeeper (crouched behind stumps)
    pushRig(Vec3(-0.35f, 0f, -13.4f), fieldingPrimary, fieldingTrousers, isCrouched = true)

    // 9 Outfielders (exact FIELD_COORDS_3D)
    FIELD_COORDS_3D.forEachIndexed { idx, (fx, fz) ->
        pushRig(Vec3(fx, 0f, fz), fieldingPrimary, fieldingTrousers, stridePhase = if (ballActive && t > 1.6f && idx == 0) clock * 12f else 0f)
    }

    // 2 Umpires (exact CricketUmpireRig positions & signals!)
    val showSig = if (ballActive && t > 1.75f) umpireSignal else UmpireSignal.IDLE
    pushRig(Vec3(0f, 0f, 12.2f), Color(0xFF84CC16), Color(0xFF0F172A), isUmpire = true, signal = showSig)
    pushRig(Vec3(15.5f, 0f, -9.1f), Color(0xFF84CC16), Color(0xFF0F172A), isUmpire = true, signal = if (showSig == UmpireSignal.SIX || showSig == UmpireSignal.FOUR) showSig else UmpireSignal.IDLE)

    actors.sortByDescending { it.depth }
    actors.forEach { it.draw() }

    // 8. Live 3D Cricket Ball + Shadow
    if (showBall) {
        val sh = cam.project(Vec3(ballPos.x, 0.03f, ballPos.z))
        val bp = cam.project(ballPos)
        if (sh != null) {
            val sr = max(2.5f, 0.17f * sh.scale)
            drawOval(Color(0x66000000), Offset(sh.sx - sr, sh.sy - sr * 0.45f), Size(sr * 2f, sr * 0.9f))
        }
        if (bp != null) {
            val br = (0.14f * bp.scale).coerceIn(4f, 13f)
            drawCircle(Color.White, radius = br, center = Offset(bp.sx, bp.sy))
            drawCircle(Color(0xFFDC2626), radius = br * 0.92f, center = Offset(bp.sx, bp.sy), style = Stroke(max(1.2f, br * 0.25f)))
        }
    }

    // 9. Rain particles
    if (weather == StadiumWeather.RAIN) {
        for (i in 0 until 36) {
            val rx = ((i * 73f + clock * 180f) % (w + 40f)) - 20f
            val ry = ((i * 47f + clock * 520f) % (h + 40f)) - 20f
            drawLine(Color(0x66CBD5E1), Offset(rx, ry), Offset(rx - 5f, ry + 16f), strokeWidth = 1.3f)
        }
    }
}
