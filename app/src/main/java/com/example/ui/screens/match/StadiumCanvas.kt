package com.example.ui.screens.match

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.FieldPreset
import com.example.engine.UmpireSignal
import com.example.engine.WagonWheelShot
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastRose
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.JetBrainsMonoFamily
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

enum class StadiumViewMode(val label: String) {
    BROADCAST_2D("TV 2D"),
    OVERHEAD_2D("OVAL 2D"),
    STRIKER_3D("3D")
}

enum class StadiumLightPhase(val label: String) {
    DAY("DAY"),
    TWILIGHT("DUSK"),
    NIGHT("NIGHT")
}

enum class StadiumWeather(val label: String) {
    SUNNY("CLEAR"),
    OVERCAST("CLOUD"),
    RAIN("RAIN")
}

@Composable
fun StadiumCanvas(
    groundName: String,
    activeFieldPreset: FieldPreset,
    wagonShots: List<WagonWheelShot>,
    lastShot: WagonWheelShot?,
    lastShotName: String = "",
    spriteAction: String = "idle",
    umpireSignal: UmpireSignal = UmpireSignal.IDLE,
    isFreeHit: Boolean = false,
    isDlsActive: Boolean = false,
    isHomeBatting: Boolean,
    showWagonWheel: Boolean,
    phaseLabel: String,
    lastSpeedKph: Int,
    lastEventBadge: String,
    viewMode: StadiumViewMode,
    lightPhase: StadiumLightPhase,
    weather: StadiumWeather,
    dewFactorPct: Int,
    pitchWearPct: Int,
    onChangeViewMode: (StadiumViewMode) -> Unit,
    onToggleWagonWheel: () -> Unit,
    onCycleLightPhase: () -> Unit,
    onCycleWeather: () -> Unit,
    modifier: Modifier = Modifier,
    deliveryTrigger: DeliveryTrigger? = null,
    battingKitPrimary: Color = Color(0xFF0D9488),
    battingKitTrousers: Color = Color(0xFF064E3B),
    fieldingKitPrimary: Color = Color(0xFFE11D48),
    fieldingKitTrousers: Color = Color(0xFF1E293B),
    strikerName: String = "STRIKER",
    bowlerName: String = "BOWLER",
    isExpanded: Boolean = false,
    onToggleExpand: (() -> Unit)? = null,
    onShotTimingLocked: ((ShotTimingGrade) -> Unit)? = null
) {
    val context = LocalContext.current
    var loadedSprites by remember { mutableStateOf<LoadedStadiumSprites?>(null) }

    // Decode & pack 16-frame WebP spritesheets off the main thread
    LaunchedEffect(context) {
        loadedSprites = withContext(Dispatchers.Default) {
            LoadedStadiumSprites.load(context)
        }
    }

    val sim = remember { Stadium2DSimState(activeFieldPreset) }
    var frameTick by remember { mutableIntStateOf(0) }

    // Sync field preset changes immediately
    LaunchedEffect(activeFieldPreset) {
        sim.syncFieldPreset(activeFieldPreset)
    }

    // Trigger real 9-phase delivery animation on each new ball
    LaunchedEffect(deliveryTrigger?.nonce) {
        if (deliveryTrigger != null && deliveryTrigger.nonce > 0) {
            sim.triggerDelivery(deliveryTrigger)
        }
    }

    // Smooth 60fps simulation loop
    val isBroadcast = viewMode == StadiumViewMode.BROADCAST_2D
    LaunchedEffect(viewMode) {
        if (viewMode == StadiumViewMode.STRIKER_3D) return@LaunchedEffect
        var lastNanos = 0L
        while (true) {
            withFrameNanos { nanos ->
                val dt = if (lastNanos == 0L) 0.016f else ((nanos - lastNanos) / 1_000_000_000f)
                lastNanos = nanos
                sim.step(dt, viewMode == StadiumViewMode.BROADCAST_2D)
                frameTick++
            }
        }
    }

    val textMeasurer = rememberTextMeasurer()

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0xFF061A14))
            .border(1.dp, Color(0x55F5C542), RoundedCornerShape(14.dp))
    ) {
        if (viewMode == StadiumViewMode.STRIKER_3D) {
            Stadium3DCanvas(
                groundName = groundName,
                activeFieldPreset = activeFieldPreset,
                deliveryTrigger = deliveryTrigger,
                wagonShots = wagonShots,
                lastShot = lastShot,
                lastShotName = lastShotName,
                umpireSignal = umpireSignal,
                isFreeHit = isFreeHit,
                battingKitPrimary = battingKitPrimary,
                battingKitTrousers = battingKitTrousers,
                fieldingKitPrimary = fieldingKitPrimary,
                fieldingKitTrousers = fieldingKitTrousers,
                strikerName = strikerName,
                bowlerName = bowlerName,
                showWagonWheel = showWagonWheel,
                lightPhase = lightPhase,
                weather = weather,
                onShotTimingLocked = onShotTimingLocked,
                modifier = Modifier.fillMaxSize()
            )
        } else {
            Canvas(modifier = Modifier.fillMaxSize()) {
                // Force recomposition on every animation frame
                @Suppress("UNUSED_EXPRESSION")
                frameTick
                drawWebStadiumScene(
                    sim = sim,
                    sprites = loadedSprites,
                    isBroadcast = isBroadcast,
                    lightPhase = lightPhase,
                    weather = weather,
                    activeFieldPreset = activeFieldPreset,
                    wagonShots = wagonShots,
                    showWagonWheel = showWagonWheel,
                    pitchWearPct = pitchWearPct,
                    dewFactorPct = dewFactorPct,
                    battingPrimary = battingKitPrimary,
                    battingTrousers = battingKitTrousers,
                    fieldingPrimary = fieldingKitPrimary,
                    fieldingTrousers = fieldingKitTrousers,
                    lastSpeedKph = lastSpeedKph,
                    lastShotName = lastShotName,
                    isFreeHit = isFreeHit,
                    isDlsActive = isDlsActive,
                    textMeasurer = textMeasurer
                )
            }
        }

        // Top-Left compact view switcher chips (TV 2D / OVAL 2D / 3D)
        Row(
            modifier = Modifier
                .align(Alignment.TopStart)
                .padding(horizontal = 6.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            StadiumViewMode.entries.forEach { mode ->
                val selected = viewMode == mode
                Box(
                    modifier = Modifier
                        .minimumInteractiveComponentSize()
                        .clip(RoundedCornerShape(6.dp))
                        .background(if (selected) Color(0xFF0D9488) else Color(0xB8061812))
                        .border(
                            1.dp,
                            if (selected) Color(0xFFF5C542) else Color(0x44FFFFFF),
                            RoundedCornerShape(6.dp)
                        )
                        .clickable { onChangeViewMode(mode) }
                        .padding(horizontal = 7.dp, vertical = 3.dp)
                        .testTag("stadium_view_${mode.name.lowercase()}"),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = mode.label,
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 8.5.sp,
                        color = if (selected) Color.White else Color(0xFFE2E8F0)
                    )
                }
            }
        }

        // Top-Right Light / Weather / Wagon / Expand controls
        Row(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(horizontal = 6.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            CompactHudPill(
                text = lightPhase.label,
                accent = when (lightPhase) {
                    StadiumLightPhase.NIGHT -> BroadcastAmber
                    StadiumLightPhase.TWILIGHT -> Color(0xFFFB923C)
                    StadiumLightPhase.DAY -> BroadcastCyan
                },
                onClick = onCycleLightPhase,
                tag = "stadium_light_btn"
            )
            CompactHudPill(
                text = weather.label,
                accent = if (weather == StadiumWeather.RAIN) BroadcastCyan else BroadcastEmerald,
                onClick = onCycleWeather,
                tag = "stadium_weather_btn"
            )
            CompactHudPill(
                text = if (showWagonWheel) "WAGON ON" else "WAGON",
                accent = if (showWagonWheel) BroadcastFuchsia else Color(0xFFCBD5E1),
                onClick = onToggleWagonWheel,
                tag = "stadium_wagon_btn"
            )
            if (onToggleExpand != null) {
                CompactHudPill(
                    text = if (isExpanded) "MIN" else "FULL",
                    accent = Color(0xFFF5C542),
                    onClick = onToggleExpand,
                    tag = "stadium_expand_btn"
                )
            }
        }

        // Bottom-Left compact Speed Gun & Phase badge (matches web HUD without covering sprites)
        if (viewMode != StadiumViewMode.STRIKER_3D) {
            Row(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(horizontal = 8.dp, vertical = 6.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(Color(0xD6061812))
                    .border(1.dp, Color(0x66F5C542), RoundedCornerShape(8.dp))
                    .padding(horizontal = 8.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = if (lastSpeedKph > 0) "$lastSpeedKph KPH" else phaseLabel.take(8).uppercase(),
                    fontFamily = JetBrainsMonoFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 10.sp,
                    color = if (lastSpeedKph >= 140) Color(0xFFFB923C) else Color(0xFFF5C542)
                )
                Text(
                    text = "• ${if (lastShotName.isNotBlank()) lastShotName.take(16).uppercase() else activeFieldPreset.name}",
                    fontFamily = JetBrainsMonoFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 9.sp,
                    color = Color(0xFF5EEAD4)
                )
                if (isFreeHit) {
                    Text(
                        text = "FREE HIT",
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 8.5.sp,
                        color = BroadcastAmber
                    )
                }
                if (isDlsActive) {
                    Text(
                        text = "DLS",
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 8.5.sp,
                        color = BroadcastCyan
                    )
                }
            }
        }
    }
}

@Composable
private fun CompactHudPill(
    text: String,
    accent: Color,
    onClick: () -> Unit,
    tag: String
) {
    Box(
        modifier = Modifier
            .minimumInteractiveComponentSize()
            .clip(RoundedCornerShape(6.dp))
            .background(Color(0xC2061812))
            .border(1.dp, accent.copy(alpha = 0.6f), RoundedCornerShape(6.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 6.dp, vertical = 3.dp)
            .testTag(tag),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            fontFamily = JetBrainsMonoFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 8.sp,
            color = accent
        )
    }
}

/**
 * Direct port of drawStadiumScene() from utils/match/StadiumCanvasRenderer.ts.
 */
private fun DrawScope.drawWebStadiumScene(
    sim: Stadium2DSimState,
    sprites: LoadedStadiumSprites?,
    isBroadcast: Boolean,
    lightPhase: StadiumLightPhase,
    weather: StadiumWeather,
    activeFieldPreset: FieldPreset,
    wagonShots: List<WagonWheelShot>,
    showWagonWheel: Boolean,
    pitchWearPct: Int,
    dewFactorPct: Int,
    battingPrimary: Color,
    battingTrousers: Color,
    fieldingPrimary: Color,
    fieldingTrousers: Color,
    lastSpeedKph: Int,
    lastShotName: String,
    isFreeHit: Boolean,
    isDlsActive: Boolean,
    textMeasurer: TextMeasurer
) {
    val w = size.width
    val h = size.height

    // 0. Full-canvas sky/turf atmosphere fill (exact web colors)
    val skyColors = when (lightPhase) {
        StadiumLightPhase.NIGHT -> listOf(Color(0xFF040A14), Color(0xFF071A14))
        StadiumLightPhase.TWILIGHT -> listOf(Color(0xFF431407), Color(0xFF7C2D12), Color(0xFF08241B))
        StadiumLightPhase.DAY -> listOf(Color(0xFF1E3A5F), Color(0xFF0E362A), Color(0xFF061A14))
    }
    drawRect(Brush.verticalGradient(skyColors))

    // Camera fit transform mapping logical 1376x768 world cleanly onto screen
    val baseFit = max(0.24f, min(1.1f, min(w / 1180f, h / 670f)))
    val shakeX = if (sim.shakeTimer > 0f) sin(sim.ambientTime * 68f) * 6f * (sim.shakeTimer / 0.34f) else 0f
    val shakeY = if (sim.shakeTimer > 0f) cos(sim.ambientTime * 74f) * 4f * (sim.shakeTimer / 0.34f) else 0f

    withTransform({
        translate(w / 2f + shakeX, h / 2f + shakeY)
        scale(baseFit, baseFit, Offset.Zero)
        translate(-StadiumGeometry.CENTER_X, -StadiumGeometry.CENTER_Y + 6f)
    }) {
        // 1. Background stadium oval (exact BROADCAST perspective vs OVERHEAD oval_bg)
        if (isBroadcast) {
            drawBroadcastPerspectiveOval(sim, sprites, lightPhase, pitchWearPct, dewFactorPct, battingPrimary, fieldingPrimary)
        } else {
            drawTopDownFieldOval(sim, sprites, activeFieldPreset, pitchWearPct, dewFactorPct, battingPrimary, fieldingPrimary)
        }

        // 2. Wagon wheel historical shot lines
        if (showWagonWheel && wagonShots.isNotEmpty()) {
            val origin = sim.projectPoint(isBroadcast, StadiumGeometry.BATTER_CREASE_X - 4f, StadiumGeometry.CENTER_Y, 0f)
            wagonShots.takeLast(24).forEach { shot ->
                val distR = when {
                    shot.runs == 6 -> 1.08f
                    shot.runs == 4 -> 0.99f
                    else -> 0.64f
                }
                val angRad = shot.angleDeg * (PI.toFloat() / 180f)
                val ex = StadiumGeometry.CENTER_X + cos(angRad) * StadiumGeometry.BOUNDARY_RX * distR
                val ey = StadiumGeometry.CENTER_Y + sin(angRad) * StadiumGeometry.BOUNDARY_RY * distR
                val endP = sim.projectPoint(isBroadcast, ex, ey, 0f)
                val col = when {
                    shot.isWicket -> Color(0x99FB7185)
                    shot.runs == 6 -> Color(0xAAF5C542)
                    shot.runs == 4 -> Color(0x992DD4BF)
                    else -> Color(0x44F8FAFC)
                }
                drawLine(col, Offset(origin.sx, origin.sy), Offset(endP.sx, endP.sy), strokeWidth = if (shot.runs >= 4) 3.2f else 1.8f)
            }
        }

        // 3. Depth-sorted Wickets + All 11 Fielders (9 outfielders + WK + Bowler) + 2 Batters + 2 Umpires
        class RenderActor(val y: Float, val draw: () -> Unit)
        val actors = ArrayList<RenderActor>(18)

        // Left & Right Wickets (original cricket_wickets WebP sprite)
        fun pushWicket(wx: Float, wy: Float, broken: Boolean) {
            val wp = sim.projectPoint(isBroadcast, wx, wy, 0f)
            val wh = StadiumGeometry.ASSET_WICKETS_HEIGHT * 0.92f * wp.scale
            val ww = wh * StadiumGeometry.ASSET_WICKETS_ASPECT_RATIO
            actors.add(RenderActor(wp.sy) {
                val img = sprites?.wickets
                withTransform({
                    if (broken) rotate(16f, Offset(wp.sx, wp.sy))
                }) {
                    if (img != null) {
                        drawImage(
                            image = img,
                            dstOffset = IntOffset((wp.sx - ww / 2f).roundToInt(), (wp.sy - wh + 8f * wp.scale).roundToInt()),
                            dstSize = IntSize(ww.roundToInt().coerceAtLeast(1), wh.roundToInt().coerceAtLeast(1))
                        )
                    } else {
                        drawRect(Color(0xFFF3D9A4), Offset(wp.sx - 7f * wp.scale, wp.sy - 38f * wp.scale), Size(3f * wp.scale, 38f * wp.scale))
                        drawRect(Color(0xFFF3D9A4), Offset(wp.sx - 1.5f * wp.scale, wp.sy - 38f * wp.scale), Size(3f * wp.scale, 38f * wp.scale))
                        drawRect(Color(0xFFF3D9A4), Offset(wp.sx + 4f * wp.scale, wp.sy - 38f * wp.scale), Size(3f * wp.scale, 38f * wp.scale))
                    }
                }
            })
        }
        pushWicket(StadiumGeometry.LEFT_WICKET_X, StadiumGeometry.CENTER_Y + 6f, false)
        pushWicket(StadiumGeometry.RIGHT_WICKET_X, StadiumGeometry.CENTER_Y + 6f, sim.rightWicketBroken)

        // 9 Outfielders
        sim.fielders.forEach { f ->
            val p = sim.projectPoint(isBroadcast, f.x, f.y, 0f)
            val lean = when (f.mode) {
                FielderMode.SLIDE_STOP -> -19f
                FielderMode.CATCH_DIVE -> 21f
                FielderMode.CHASE, FielderMode.BACKUP -> 7f
                else -> 0f
            }
            val scaleY = when (f.mode) {
                FielderMode.SLIDE_STOP -> 0.78f
                FielderMode.CROUCH, FielderMode.WALK_IN -> 0.91f
                else -> 1f
            }
            actors.add(RenderActor(p.sy) {
                drawSlicedCharacterSprite(
                    sprites = sprites,
                    specMap = StadiumSpriteSpecs.FIELDER,
                    anim = f.anim,
                    sx = p.sx,
                    sy = p.sy,
                    baseSize = StadiumGeometry.ASSET_FIELDER_DRAW_SIZE,
                    perspScale = p.scale,
                    facingRight = f.facingRight,
                    ambientTime = sim.ambientTime,
                    breathOffset = f.breathOffset,
                    kitPrimary = fieldingPrimary,
                    kitTrousers = fieldingTrousers,
                    leanDeg = lean,
                    pScaleY = scaleY
                )
            })
        }

        // Wicketkeeper (Fielder #10)
        run {
            val kp = sim.projectPoint(isBroadcast, sim.keeperX, sim.keeperY, 0f)
            actors.add(RenderActor(kp.sy) {
                drawSlicedCharacterSprite(
                    sprites = sprites,
                    specMap = StadiumSpriteSpecs.FIELDER,
                    anim = sim.keeperAnim,
                    sx = kp.sx,
                    sy = kp.sy,
                    baseSize = StadiumGeometry.ASSET_FIELDER_DRAW_SIZE + 8f,
                    perspScale = kp.scale,
                    facingRight = !isBroadcast,
                    ambientTime = sim.ambientTime,
                    breathOffset = 0.4f,
                    kitPrimary = fieldingPrimary,
                    kitTrousers = fieldingTrousers,
                    leanDeg = 5f,
                    pScaleY = 0.88f
                )
            })
        }

        // Bowler (Fielder #11)
        run {
            val bp = sim.projectPoint(isBroadcast, sim.bowlerX, sim.bowlerY, 0f)
            actors.add(RenderActor(bp.sy) {
                drawSlicedCharacterSprite(
                    sprites = sprites,
                    specMap = StadiumSpriteSpecs.BOWLER,
                    anim = sim.bowlerAnim,
                    sx = bp.sx,
                    sy = bp.sy,
                    baseSize = StadiumGeometry.ASSET_CHARACTER_DRAW_SIZE,
                    perspScale = bp.scale,
                    facingRight = sim.bowlerFacingRight,
                    ambientTime = sim.ambientTime,
                    breathOffset = 1.1f,
                    kitPrimary = fieldingPrimary,
                    kitTrousers = fieldingTrousers
                )
            })
        }

        // 2 Umpires (exact upright idle frame 5 -> signal peak frame 8)
        listOf(sim.mainUmpire, sim.squareLegUmpire).forEachIndexed { idx, ump ->
            val up = sim.projectPoint(isBroadcast, ump.x, ump.y, 0f)
            actors.add(RenderActor(up.sy) {
                drawSlicedCharacterSprite(
                    sprites = sprites,
                    specMap = StadiumSpriteSpecs.UMPIRE,
                    anim = ump.anim,
                    sx = up.sx,
                    sy = up.sy,
                    baseSize = StadiumGeometry.ASSET_UMPIRE_DRAW_SIZE,
                    perspScale = up.scale,
                    facingRight = ump.isMain || sim.strikerX >= ump.x,
                    ambientTime = sim.ambientTime,
                    breathOffset = idx * 1.4f,
                    kitPrimary = Color.White,
                    kitTrousers = Color(0xFF0F172A),
                    isNeutral = true
                )
                if (ump.signal != UmpireSignal.IDLE && ump.signalTimer > 0f) {
                    val badgeLabel = when (ump.signal) {
                        UmpireSignal.SIX -> "SIX!"
                        UmpireSignal.FOUR -> "FOUR"
                        UmpireSignal.OUT -> "OUT"
                        UmpireSignal.WIDE -> "WIDE"
                        UmpireSignal.NO_BALL -> "NO BALL"
                        else -> ""
                    }
                    if (badgeLabel.isNotBlank()) {
                        val bg = when (ump.signal) {
                            UmpireSignal.OUT -> Color(0xFFBE123C)
                            UmpireSignal.SIX -> Color(0xFFD97706)
                            UmpireSignal.FOUR -> Color(0xFF0D9488)
                            else -> Color(0xFFEAB308)
                        }
                        val fg = if (ump.signal == UmpireSignal.WIDE || ump.signal == UmpireSignal.NO_BALL) Color(0xFF0F172A) else Color.White
                        val bx = up.sx - 34f
                        val by = up.sy - 96f * up.scale
                        drawRoundRect(bg, Offset(bx, by), Size(68f, 22f), CornerRadius(6f))
                        drawRoundRect(Color.White, Offset(bx, by), Size(68f, 22f), CornerRadius(6f), style = Stroke(1.6f))
                        val measured = textMeasurer.measure(
                            badgeLabel,
                            TextStyle(fontFamily = BarlowCondensedFamily, fontWeight = FontWeight.Black, fontSize = 13.sp, color = fg)
                        )
                        drawText(measured, topLeft = Offset(up.sx - measured.size.width / 2f, by + (22f - measured.size.height) / 2f))
                    }
                }
            })
        }

        // Non-Striker
        run {
            val nsp = sim.projectPoint(isBroadcast, sim.nonStrikerX, sim.nonStrikerY, 0f)
            actors.add(RenderActor(nsp.sy) {
                drawSlicedCharacterSprite(
                    sprites = sprites,
                    specMap = StadiumSpriteSpecs.BATTER,
                    anim = sim.nonStrikerAnim,
                    sx = nsp.sx,
                    sy = nsp.sy,
                    baseSize = StadiumGeometry.ASSET_CHARACTER_DRAW_SIZE * 0.96f,
                    perspScale = nsp.scale,
                    facingRight = true,
                    ambientTime = sim.ambientTime,
                    breathOffset = 2f,
                    kitPrimary = battingPrimary,
                    kitTrousers = battingTrousers
                )
            })
        }

        // Striker + Bat Swing Arc Flash
        run {
            val stp = sim.projectPoint(isBroadcast, sim.strikerX, sim.strikerY, 0f)
            actors.add(RenderActor(stp.sy) {
                drawSlicedCharacterSprite(
                    sprites = sprites,
                    specMap = StadiumSpriteSpecs.BATTER,
                    anim = sim.strikerAnim,
                    sx = stp.sx,
                    sy = stp.sy,
                    baseSize = StadiumGeometry.ASSET_CHARACTER_DRAW_SIZE,
                    perspScale = stp.scale,
                    facingRight = if (sim.strikerRunning) false else true,
                    ambientTime = sim.ambientTime,
                    breathOffset = 0.2f,
                    kitPrimary = battingPrimary,
                    kitTrousers = battingTrousers
                )
                if (sim.strikerSwingArcTimer > 0f) {
                    val alpha = (sim.strikerSwingArcTimer * 4f).coerceIn(0f, 1f)
                    val r = 34f * stp.scale
                    drawArc(
                        color = Color(0xFFFDE047).copy(alpha = alpha),
                        startAngle = -140f,
                        sweepAngle = 115f,
                        useCenter = false,
                        topLeft = Offset(stp.sx - r, stp.sy - 44f * stp.scale - r),
                        size = Size(r * 2f, r * 2f),
                        style = Stroke(width = 4f * stp.scale, cap = StrokeCap.Round)
                    )
                }
            })
        }

        // Draw all depth-sorted actors
        actors.sortBy { it.y }
        actors.forEach { it.draw() }

        // 4. Glowing Ball Trail
        if (sim.ballTrail.size > 1) {
            val out = sim.activeDelivery
            val baseCol = when {
                out?.runs == 6 -> Color(0xFFF5C542)
                out?.runs == 4 -> Color(0xFF2DD4BF)
                out?.isWicket == true -> Color(0xFFF43F5E)
                else -> Color.White
            }
            for (i in 1 until sim.ballTrail.size) {
                val prev = sim.ballTrail[i - 1]
                val curr = sim.ballTrail[i]
                val pp = sim.projectPoint(isBroadcast, prev.x, prev.y, prev.z)
                val pc = sim.projectPoint(isBroadcast, curr.x, curr.y, curr.z)
                drawLine(
                    color = baseCol.copy(alpha = (curr.alpha * 0.85f).coerceIn(0f, 1f)),
                    start = Offset(pp.sx, pp.sy),
                    end = Offset(pc.sx, pc.sy),
                    strokeWidth = max(1.8f, (i.toFloat() / sim.ballTrail.size) * 6f * pc.scale),
                    cap = StrokeCap.Round
                )
            }
        }

        // 5. Active Cricket Ball + Shadow
        if (sim.ballVisible) {
            val shP = sim.projectPoint(isBroadcast, sim.ballX, sim.ballY, 0f)
            val bP = sim.projectPoint(isBroadcast, sim.ballX, sim.ballY, sim.ballZ)
            val r = (StadiumGeometry.ASSET_BALL_WIDTH * 0.55f * (1f + min(0.45f, sim.ballZ / 180f)) * bP.scale).coerceIn(4f, 11f)
            drawOval(
                color = Color(0x55000000),
                topLeft = Offset(shP.sx - r, shP.sy - r * 0.45f),
                size = Size(r * 2f, r * 0.9f)
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0xFFFCA5A5), Color(0xFFDC2626), Color(0xFF7F1D1D)),
                    center = Offset(bP.sx - r * 0.3f, bP.sy - r * 0.3f),
                    radius = r * 1.3f
                ),
                radius = r,
                center = Offset(bP.sx, bP.sy)
            )
            drawArc(
                color = Color.White.copy(alpha = 0.88f),
                startAngle = -35f,
                sweepAngle = 120f,
                useCenter = false,
                topLeft = Offset(bP.sx - r * 0.72f, bP.sy - r * 0.72f),
                size = Size(r * 1.44f, r * 1.44f),
                style = Stroke(1.3f)
            )
        }

        // 6. Particles (turf dust, flying bails, boundary confetti)
        sim.particles.forEach { p ->
            val pp = sim.projectPoint(isBroadcast, p.x, p.y, 0f)
            val sz = p.size * pp.scale
            withTransform({
                rotate(p.rot * 57.3f, Offset(pp.sx, pp.sy))
            }) {
                if (p.isBail) {
                    drawRect(p.color.copy(alpha = p.alpha), Offset(pp.sx - sz / 2f, pp.sy - 2.5f), Size(sz, 5f))
                } else {
                    drawCircle(p.color.copy(alpha = p.alpha), radius = sz, center = Offset(pp.sx, pp.sy))
                }
            }
        }
    }

    // 7. Rain / Lighting screen overlays
    if (lightPhase == StadiumLightPhase.NIGHT) {
        drawRect(Color(0x18001A33))
    } else if (lightPhase == StadiumLightPhase.TWILIGHT) {
        drawRect(Brush.verticalGradient(listOf(Color(0x227C2D12), Color.Transparent)))
    }
    if (weather == StadiumWeather.RAIN) {
        val dropCount = 34
        for (i in 0 until dropCount) {
            val rx = ((i * 89f + sim.ambientTime * 210f) % (w + 60f)) - 30f
            val ry = ((i * 53f + sim.ambientTime * 560f) % (h + 40f)) - 20f
            drawLine(
                color = Color(0x66CBD5E1),
                start = Offset(rx, ry),
                end = Offset(rx - 7f, ry + 18f),
                strokeWidth = 1.4f
            )
        }
    }

    // 8. Center-Top Event Broadcast Banner (FOUR / SIX / WICKET)
    if (sim.bannerTimer > 0f && sim.bannerText.isNotBlank()) {
        val alpha = (sim.bannerTimer * 2.5f).coerceIn(0f, 1f)
        val measured = textMeasurer.measure(
            sim.bannerText,
            TextStyle(
                fontFamily = BarlowCondensedFamily,
                fontWeight = FontWeight.Black,
                fontSize = 15.sp,
                color = Color.White,
                letterSpacing = 0.8.sp
            )
        )
        val bw = measured.size.width + 28f
        val bh = measured.size.height + 10f
        val bx = (w - bw) / 2f
        val by = 38f
        drawRoundRect(sim.bannerColor.copy(alpha = alpha * 0.94f), Offset(bx, by), Size(bw, bh), CornerRadius(10f))
        drawRoundRect(Color(0xFFFDE047).copy(alpha = alpha), Offset(bx, by), Size(bw, bh), CornerRadius(10f), style = Stroke(2f))
        drawText(measured, topLeft = Offset(bx + 14f, by + 5f))
    }
}

/**
 * Slices a SINGLE frame out of the packed 4x4 spritesheet (128x128 cell) and draws it with
 * ground shadow, team kit ring, breathing, posture lean, and left/right flip.
 */
private fun DrawScope.drawSlicedCharacterSprite(
    sprites: LoadedStadiumSprites?,
    specMap: Map<String, SpriteActionSpec>,
    anim: SpriteAnimState,
    sx: Float,
    sy: Float,
    baseSize: Float,
    perspScale: Float,
    facingRight: Boolean,
    ambientTime: Float,
    breathOffset: Float,
    kitPrimary: Color,
    kitTrousers: Color,
    leanDeg: Float = 0f,
    pScaleY: Float = 1f,
    isNeutral: Boolean = false
) {
    val drawSize = max(20f, baseSize * perspScale)
    val shadowRx = drawSize * 0.22f
    val shadowRy = drawSize * 0.07f

    // Ground contact shadow + subtle team kit ring (NO clutter dots/labels!)
    drawOval(
        color = Color(0x5A000000),
        topLeft = Offset(sx - shadowRx, sy - shadowRy),
        size = Size(shadowRx * 2f, shadowRy * 2f)
    )
    if (!isNeutral) {
        drawOval(
            color = kitPrimary.copy(alpha = 0.5f),
            topLeft = Offset(sx - shadowRx * 1.12f, sy - shadowRy * 1.18f),
            size = Size(shadowRx * 2.24f, shadowRy * 2.36f),
            style = Stroke(width = max(1.4f, 2f * perspScale))
        )
    }

    val spec = specMap[anim.action] ?: specMap.values.first()
    val sheet = sprites?.getRecoloredSheet(spec, kitPrimary, kitTrousers)
    if (sheet == null) {
        drawCircle(kitPrimary, radius = drawSize * 0.2f, center = Offset(sx, sy - drawSize * 0.35f))
        return
    }

    val frame = (spec.fixedFrame ?: anim.frame).coerceIn(0, 15)
    val cellW = sheet.width / 4
    val cellH = sheet.height / 4
    val srcX = (frame % 4) * cellW
    val srcY = (frame / 4) * cellH

    val breath = if (anim.action == "idle" || anim.action == "guard") {
        1f + sin(ambientTime * 2.4f + breathOffset) * 0.015f
    } else 1f
    val flipX = if (facingRight) 1f else -1f

    withTransform({
        translate(sx, sy)
        if (leanDeg != 0f) rotate(leanDeg * flipX, Offset.Zero)
        scale(flipX, breath * pScaleY, Offset.Zero)
    }) {
        drawImage(
            image = sheet,
            srcOffset = IntOffset(srcX, srcY),
            srcSize = IntSize(cellW, cellH),
            dstOffset = IntOffset((-drawSize / 2f).roundToInt(), (-drawSize + 4f * perspScale).roundToInt()),
            dstSize = IntSize(drawSize.roundToInt(), drawSize.roundToInt())
        )
    }
}

private fun DrawScope.drawBroadcastPerspectiveOval(
    sim: Stadium2DSimState,
    sprites: LoadedStadiumSprites?,
    lightPhase: StadiumLightPhase,
    pitchWearPct: Int,
    dewFactorPct: Int,
    battingPrimary: Color,
    fieldingPrimary: Color
) {
    val cx = StadiumGeometry.CENTER_X
    val cy = StadiumGeometry.CENTER_Y

    // Stadium concrete bowl / stand rim
    drawOval(
        color = if (lightPhase == StadiumLightPhase.NIGHT) Color(0xFF1E293B) else Color(0xFF334155),
        topLeft = Offset(cx - 635f, cy - 357f),
        size = Size(1270f, 730f)
    )
    drawOval(
        color = Color(0xFF475569),
        topLeft = Offset(cx - 635f, cy - 357f),
        size = Size(1270f, 730f),
        style = Stroke(10f)
    )
    drawOval(
        color = Color(0x40F5C542),
        topLeft = Offset(cx - 598f, cy - 330f),
        size = Size(1196f, 672f),
        style = Stroke(22f)
    )

    // Sightscreen behind far stumps
    drawRoundRect(Color(0xFFE2E8F0), Offset(cx - 76f, cy - 332f), Size(152f, 26f), CornerRadius(4f))
    drawRoundRect(Color(0xFF0F172A), Offset(cx - 76f, cy - 332f), Size(152f, 26f), CornerRadius(4f), style = Stroke(2f))

    // Turf oval with mowed broadcast stripes
    val turfPath = Path().apply {
        addOval(androidx.compose.ui.geometry.Rect(cx - 560f, cy - 305f, cx + 560f, cy + 305f))
    }
    drawPath(
        path = turfPath,
        brush = Brush.radialGradient(
            colors = listOf(Color(0xFF237B42), Color(0xFF1B6637), Color(0xFF144D29)),
            center = Offset(cx, cy),
            radius = 560f
        )
    )
    clipPath(turfPath) {
        for (i in -8..8) {
            if (i % 2 == 0) continue
            val topX = cx + i * 54f
            val botX = cx + i * 86f
            val stripe = Path().apply {
                moveTo(topX - 24f, cy - 320f)
                lineTo(topX + 24f, cy - 320f)
                lineTo(botX + 38f, cy + 320f)
                lineTo(botX - 38f, cy + 320f)
                close()
            }
            drawPath(stripe, Color(0x1686EFAC))
        }
    }

    // Perimeter LED strips in team colors
    val ledCount = 12
    for (i in 0 until ledCount) {
        val theta = (i.toFloat() / ledCount) * 2f * PI.toFloat()
        if (sin(theta) < -0.92f) continue
        val px = cx + cos(theta) * 586f
        val py = cy + 4f + sin(theta) * 326f
        val ang = atan2(cos(theta) * 326f, -sin(theta) * 586f) * 57.3f
        withTransform({
            translate(px, py)
            rotate(ang, Offset.Zero)
        }) {
            val boardCol = if (i % 2 == 0) battingPrimary else fieldingPrimary
            drawRoundRect(boardCol, Offset(-48f, -7f), Size(96f, 14f), CornerRadius(3f))
            drawRoundRect(Color(0x88FFFFFF), Offset(-48f, -7f), Size(96f, 14f), CornerRadius(3f), style = Stroke(1.2f))
        }
    }

    // Boundary rope + inner 30-yard circle
    drawOval(Color(0xFFF8FAFC), Offset(cx - 535f, cy - 286f), Size(1070f, 572f), style = Stroke(4f))
    drawOval(Color(0xB314B8A6), Offset(cx - 550f, cy - 298f), Size(1100f, 596f), style = Stroke(5f))
    drawOval(
        color = Color(0x77FFFFFF),
        topLeft = Offset(cx - 225f, cy - 140f),
        size = Size(450f, 264f),
        style = Stroke(2.2f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 10f)))
    )

    drawDynamicPitchStrip(sim, isBroadcast = true, pitchWearPct = pitchWearPct, crest = sprites?.crestBadge)

    if (dewFactorPct > 30) {
        drawDewSheen(sim, isBroadcast = true, dewFactorPct = dewFactorPct)
    }
}

private fun DrawScope.drawTopDownFieldOval(
    sim: Stadium2DSimState,
    sprites: LoadedStadiumSprites?,
    preset: FieldPreset,
    pitchWearPct: Int,
    dewFactorPct: Int,
    battingPrimary: Color,
    fieldingPrimary: Color
) {
    val cx = StadiumGeometry.CENTER_X
    val cy = StadiumGeometry.CENTER_Y

    // Original stadium_oval_bg WebP backdrop!
    sprites?.ovalBg?.let { bg ->
        val ovalClip = Path().apply {
            addOval(androidx.compose.ui.geometry.Rect(cx - 620f, cy - 415f, cx + 620f, cy + 415f))
        }
        clipPath(ovalClip) {
            drawImage(
                image = bg,
                dstOffset = IntOffset((cx - 640f).roundToInt(), (cy - 425f).roundToInt()),
                dstSize = IntSize(1280, 850)
            )
        }
    }

    val turfPath = Path().apply {
        addOval(
            androidx.compose.ui.geometry.Rect(
                cx - StadiumGeometry.BOUNDARY_RX - 24f,
                cy - StadiumGeometry.BOUNDARY_RY - 22f,
                cx + StadiumGeometry.BOUNDARY_RX + 24f,
                cy + StadiumGeometry.BOUNDARY_RY + 22f
            )
        )
    }
    clipPath(turfPath) {
        drawRect(
            brush = Brush.radialGradient(
                colors = listOf(Color(0xFF237B42), Color(0xFF1B6637), Color(0xFF144D29)),
                center = Offset(cx, cy),
                radius = 510f
            ),
            topLeft = Offset(cx - 560f, cy - 400f),
            size = Size(1120f, 800f)
        )
        var gx = cx - 540f
        while (gx <= cx + 540f) {
            val isLight = abs((gx / 46f).roundToInt()) % 2 == 0
            drawRect(
                color = if (isLight) Color(0x1686EFAC) else Color(0x20064E3B),
                topLeft = Offset(gx, cy - 400f),
                size = Size(23f, 800f)
            )
            gx += 46f
        }
    }

    // Crisp boundary rope & 30-yard dashed circle
    drawOval(
        color = Color(0xFFF8FAFC),
        topLeft = Offset(cx - StadiumGeometry.BOUNDARY_RX, cy - StadiumGeometry.BOUNDARY_RY),
        size = Size(StadiumGeometry.BOUNDARY_RX * 2f, StadiumGeometry.BOUNDARY_RY * 2f),
        style = Stroke(3.6f)
    )
    drawOval(
        color = Color(0x7AFFFFFF),
        topLeft = Offset(cx - StadiumGeometry.INNER_CIRCLE_RADIUS, cy - StadiumGeometry.INNER_CIRCLE_RADIUS * 0.78f),
        size = Size(StadiumGeometry.INNER_CIRCLE_RADIUS * 2f, StadiumGeometry.INNER_CIRCLE_RADIUS * 1.56f),
        style = Stroke(2f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(9f, 9f)))
    )

    // Subtle field preset indicator tint
    val pKey = (preset.category + " " + preset.id + " " + preset.name).lowercase()
    val tint = when {
        pKey.contains("attack") || pKey.contains("slip") -> Color(0x18F43F5E)
        pKey.contains("defen") || pKey.contains("death") || pKey.contains("bound") -> Color(0x1838BDF8)
        else -> Color(0x12F5C542)
    }
    drawOval(
        color = tint,
        topLeft = Offset(cx - StadiumGeometry.INNER_CIRCLE_RADIUS, cy - StadiumGeometry.INNER_CIRCLE_RADIUS * 0.78f),
        size = Size(StadiumGeometry.INNER_CIRCLE_RADIUS * 2f, StadiumGeometry.INNER_CIRCLE_RADIUS * 1.56f)
    )

    drawDynamicPitchStrip(sim, isBroadcast = false, pitchWearPct = pitchWearPct, crest = sprites?.crestBadge)
    if (dewFactorPct > 30) drawDewSheen(sim, isBroadcast = false, dewFactorPct = dewFactorPct)
}

private fun DrawScope.drawDynamicPitchStrip(
    sim: Stadium2DSimState,
    isBroadcast: Boolean,
    pitchWearPct: Int,
    crest: ImageBitmap?
) {
    val cy = StadiumGeometry.CENTER_Y
    val p1 = sim.projectPoint(isBroadcast, StadiumGeometry.PITCH_RIGHT_X, StadiumGeometry.PITCH_TOP_Y)
    val p2 = sim.projectPoint(isBroadcast, StadiumGeometry.PITCH_RIGHT_X, StadiumGeometry.PITCH_BOTTOM_Y)
    val p3 = sim.projectPoint(isBroadcast, StadiumGeometry.PITCH_LEFT_X, StadiumGeometry.PITCH_BOTTOM_Y)
    val p4 = sim.projectPoint(isBroadcast, StadiumGeometry.PITCH_LEFT_X, StadiumGeometry.PITCH_TOP_Y)

    val stripPath = Path().apply {
        moveTo(p1.sx, p1.sy)
        lineTo(p2.sx, p2.sy)
        lineTo(p3.sx, p3.sy)
        lineTo(p4.sx, p4.sy)
        close()
    }
    drawPath(stripPath, Color(0xFFC9B485))
    drawPath(stripPath, Color(0x1A84CC16))
    if (pitchWearPct > 30) {
        drawPath(stripPath, Color(0x285A4322))
    }

    // Center crest badge subtly on outfield near pitch
    if (!isBroadcast && crest != null) {
        drawImage(
            image = crest,
            dstOffset = IntOffset((StadiumGeometry.CENTER_X - 24f).roundToInt(), (cy + 58f).roundToInt()),
            dstSize = IntSize(48, 48),
            alpha = 0.72f
        )
    }

    // Projected crease lines
    fun line(x1: Float, y1: Float, x2: Float, y2: Float) {
        val a = sim.projectPoint(isBroadcast, x1, y1)
        val b = sim.projectPoint(isBroadcast, x2, y2)
        drawLine(Color(0xE6FFFFFF), Offset(a.sx, a.sy), Offset(b.sx, b.sy), strokeWidth = 2.4f)
    }
    line(StadiumGeometry.RIGHT_WICKET_X, cy - 28f, StadiumGeometry.RIGHT_WICKET_X, cy + 28f)
    line(StadiumGeometry.BATTER_CREASE_X, cy - 30f, StadiumGeometry.BATTER_CREASE_X, cy + 30f)
    line(StadiumGeometry.LEFT_WICKET_X, cy - 28f, StadiumGeometry.LEFT_WICKET_X, cy + 28f)
    line(StadiumGeometry.NON_STRIKER_CREASE_X, cy - 30f, StadiumGeometry.NON_STRIKER_CREASE_X, cy + 30f)
}

private fun DrawScope.drawDewSheen(
    sim: Stadium2DSimState,
    isBroadcast: Boolean,
    dewFactorPct: Int
) {
    val intensity = ((dewFactorPct - 30) / 60f).coerceIn(0f, 1f)
    for (i in 0 until 24) {
        val ang = (i * 1.71f) % (2f * PI.toFloat())
        val rad = 0.34f + ((i * 23) % 58) / 100f
        val pt = sim.projectPoint(
            isBroadcast,
            StadiumGeometry.CENTER_X + cos(ang) * 430f * rad,
            StadiumGeometry.CENTER_Y + sin(ang) * 280f * rad
        )
        val twinkle = 0.35f + 0.65f * abs(sin(sim.ambientTime * 2.2f + i * 0.9f))
        drawCircle(Color(0xFFBAE6FD).copy(alpha = intensity * 0.34f * twinkle), radius = 2.2f * pt.scale, center = Offset(pt.sx, pt.sy))
    }
}
