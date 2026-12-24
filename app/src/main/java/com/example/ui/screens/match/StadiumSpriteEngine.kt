package com.example.ui.screens.match

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.toArgb
import com.example.data.FieldPreset
import com.example.engine.UmpireSignal
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Exact Kotlin port of STADIUM_GEOMETRY and sprite configuration from
 * utils/match/StadiumCanvasRenderer.ts (1376x768 horizontal logical world).
 */
object StadiumGeometry {
    const val WORLD_W = 1376f
    const val WORLD_H = 768f
    const val CENTER_X = 688f
    const val CENTER_Y = 384f
    const val PITCH_LEFT_X = 540f
    const val PITCH_RIGHT_X = 836f
    const val PITCH_TOP_Y = 354f
    const val PITCH_BOTTOM_Y = 414f
    const val LEFT_WICKET_X = 564f
    const val RIGHT_WICKET_X = 812f
    const val BOWLER_MARK_X = 468f
    const val BOWLER_RELEASE_X = 556f
    const val BATTER_CREASE_X = 794f
    const val NON_STRIKER_CREASE_X = 580f
    const val KEEPER_X = 846f
    const val MAIN_UMPIRE_X = 532f
    const val MAIN_UMPIRE_Y = 372f
    const val SQUARE_LEG_UMPIRE_X = 774f
    const val SQUARE_LEG_UMPIRE_Y = 520f
    const val INNER_CIRCLE_RADIUS = 178f
    const val BOUNDARY_RX = 468f
    const val BOUNDARY_RY = 330f

    const val ASSET_CHARACTER_DRAW_SIZE = 104f
    const val ASSET_FIELDER_DRAW_SIZE = 84f
    const val ASSET_UMPIRE_DRAW_SIZE = 90f
    const val ASSET_WICKETS_HEIGHT = 48f
    const val ASSET_WICKETS_ASPECT_RATIO = 0.72f
    const val ASSET_BALL_WIDTH = 11f
    const val TOTAL_FRAMES = 16

    const val UMPIRE_UPRIGHT_IDLE_FRAME = 5
    const val UMPIRE_SIGNAL_PEAK_FRAME = 8
}

data class FieldSpotWorld(
    val x: Float,
    val y: Float,
    val label: String
)

/**
 * Exact port of FIELD_FORMATION_WORLD: 9 outfielders + Wicketkeeper + Bowler = Full 11.
 */
object FieldFormationWorld {
    private const val CX = StadiumGeometry.CENTER_X
    private const val CY = StadiumGeometry.CENTER_Y

    val ATTACKING: List<FieldSpotWorld> = listOf(
        FieldSpotWorld(CX + 195f, CY - 64f, "1st Slip"),
        FieldSpotWorld(CX + 210f, CY - 94f, "2nd Slip"),
        FieldSpotWorld(CX + 150f, CY - 118f, "Gully"),
        FieldSpotWorld(CX + 145f, CY + 88f, "Short Leg"),
        FieldSpotWorld(CX + 38f, CY - 142f, "Cover"),
        FieldSpotWorld(CX + 24f, CY + 140f, "Mid-Wicket"),
        FieldSpotWorld(CX - 148f, CY - 108f, "Mid-Off"),
        FieldSpotWorld(CX - 152f, CY + 106f, "Mid-On"),
        FieldSpotWorld(CX + 245f, CY - 165f, "Third Man")
    )

    val BALANCED: List<FieldSpotWorld> = listOf(
        FieldSpotWorld(CX + 245f, CY - 155f, "Third Man"),
        FieldSpotWorld(CX + 235f, CY + 170f, "Fine Leg"),
        FieldSpotWorld(CX + 45f, CY - 158f, "Point"),
        FieldSpotWorld(CX - 40f, CY - 185f, "Extra Cover"),
        FieldSpotWorld(CX + 25f, CY + 185f, "Square Leg"),
        FieldSpotWorld(CX - 175f, CY - 115f, "Mid-Off"),
        FieldSpotWorld(CX - 175f, CY + 115f, "Mid-On"),
        FieldSpotWorld(CX - 280f, CY - 195f, "Deep Cover"),
        FieldSpotWorld(CX - 275f, CY + 205f, "Deep Mid")
    )

    val BOUNDARY: List<FieldSpotWorld> = listOf(
        FieldSpotWorld(CX + 335f, CY - 195f, "Deep Third"),
        FieldSpotWorld(CX + 335f, CY + 195f, "Deep Fine"),
        FieldSpotWorld(CX + 95f, CY - 275f, "Deep Point"),
        FieldSpotWorld(CX - 55f, CY - 295f, "Deep Cover"),
        FieldSpotWorld(CX + 80f, CY + 275f, "Deep Square"),
        FieldSpotWorld(CX - 70f, CY + 292f, "Deep Mid"),
        FieldSpotWorld(CX - 320f, CY - 210f, "Long-Off"),
        FieldSpotWorld(CX - 320f, CY + 210f, "Long-On"),
        FieldSpotWorld(CX - 150f, CY - 120f, "Ring Mid-Off")
    )

    fun forPreset(preset: FieldPreset): List<FieldSpotWorld> {
        val key = (preset.category + " " + preset.id + " " + preset.name).lowercase()
        return when {
            key.contains("attack") || key.contains("slip") || key.contains("catch") -> ATTACKING
            key.contains("defen") || key.contains("death") || key.contains("bound") -> BOUNDARY
            else -> BALANCED
        }
    }
}

enum class SpritePaletteSource { HOME_TEAL, RIVAL_CRIMSON, NEUTRAL }

data class SpriteActionSpec(
    val sheetKey: String,
    val fps: Float,
    val loop: Boolean = true,
    val fixedFrame: Int? = null,
    val sourcePalette: SpritePaletteSource = SpritePaletteSource.HOME_TEAL
)

object StadiumSpriteSpecs {
    val BATTER = mapOf(
        "idle" to SpriteActionSpec("batter_home_idle", 8f, false, 0, SpritePaletteSource.HOME_TEAL),
        "guard" to SpriteActionSpec("batter_home_attack", 8f, false, 0, SpritePaletteSource.HOME_TEAL),
        "backlift" to SpriteActionSpec("batter_home_attack", 8f, false, 1, SpritePaletteSource.HOME_TEAL),
        "highBacklift" to SpriteActionSpec("batter_home_attack", 8f, false, 15, SpritePaletteSource.HOME_TEAL),
        "attack" to SpriteActionSpec("batter_home_attack", 28f, false, null, SpritePaletteSource.HOME_TEAL),
        "run" to SpriteActionSpec("batter_home_run", 18f, true, null, SpritePaletteSource.HOME_TEAL)
    )
    val BOWLER = mapOf(
        "idle" to SpriteActionSpec("bowler_home_idle", 8f, false, 0, SpritePaletteSource.HOME_TEAL),
        "bowl" to SpriteActionSpec("bowler_home_idle", 24f, false, null, SpritePaletteSource.HOME_TEAL),
        "run" to SpriteActionSpec("bowler_home_run", 20f, true, null, SpritePaletteSource.HOME_TEAL),
        "jump" to SpriteActionSpec("bowler_home_jump", 34f, false, null, SpritePaletteSource.HOME_TEAL)
    )
    val FIELDER = mapOf(
        "idle" to SpriteActionSpec("fielder_rival_idle", 8f, false, 0, SpritePaletteSource.RIVAL_CRIMSON),
        "run" to SpriteActionSpec("fielder_rival_run", 20f, true, null, SpritePaletteSource.RIVAL_CRIMSON),
        "jump" to SpriteActionSpec("fielder_home_jump", 24f, false, null, SpritePaletteSource.HOME_TEAL)
    )
    val UMPIRE = mapOf(
        "idle" to SpriteActionSpec("umpire_sprite_idle", 8f, false, StadiumGeometry.UMPIRE_UPRIGHT_IDLE_FRAME, SpritePaletteSource.NEUTRAL),
        "attack" to SpriteActionSpec("umpire_sprite_attack", 18f, false, null, SpritePaletteSource.NEUTRAL)
    )

    val ASSET_FILES: Map<String, String> = mapOf(
        "stadium_oval_bg" to "sprites/stadium_oval_bg_b12cb43b.png",
        "cricket_wickets" to "sprites/cricket_wickets_8fa16b34.png",
        "pitch_crest_badge" to "sprites/pitch_crest_badge_03afc452.png",
        "batter_home_idle" to "sprites/batter_home_idle_15f917ac.png",
        "batter_home_attack" to "sprites/batter_home_attack_d4324210.png",
        "batter_home_run" to "sprites/batter_home_run_f8b2e4be.png",
        "bowler_home_idle" to "sprites/bowler_home_idle_0b98b1dc.png",
        "bowler_home_run" to "sprites/bowler_home_run_004ee81c.png",
        "bowler_home_jump" to "sprites/bowler_home_jump_fa5fba9e.png",
        "fielder_rival_idle" to "sprites/fielder_rival_idle_83488f2f.png",
        "fielder_rival_run" to "sprites/fielder_rival_run_e66875bd.png",
        "fielder_home_jump" to "sprites/fielder_home_jump_4c2f1cf1.png",
        "umpire_sprite_idle" to "sprites/umpire_sprite_idle_a72f4d22.png",
        "umpire_sprite_attack" to "sprites/umpire_sprite_attack_fca0d328.png"
    )
}

data class SpriteAnimState(
    var action: String = "idle",
    var frame: Int = 0,
    var timer: Float = 0f
) {
    fun advance(specMap: Map<String, SpriteActionSpec>, dt: Float) {
        val spec = specMap[action] ?: return
        if (spec.fixedFrame != null) {
            frame = spec.fixedFrame.coerceIn(0, StadiumGeometry.TOTAL_FRAMES - 1)
            timer = 0f
            return
        }
        timer += dt
        val frameDur = 1f / max(1f, spec.fps)
        if (timer >= frameDur) {
            val adv = (timer / frameDur).toInt()
            timer %= frameDur
            val raw = frame + adv
            frame = if (!spec.loop && raw >= StadiumGeometry.TOTAL_FRAMES) {
                StadiumGeometry.TOTAL_FRAMES - 1
            } else {
                raw % StadiumGeometry.TOTAL_FRAMES
            }
        }
    }
}

/**
 * Packed 4x4 GPU-safe spritesheets (512x512 = 128x128 per frame for fast Android memory & zero lag)
 * with chroma-key removal and exact per-team kit recoloring ported from StadiumCanvasRenderer.ts.
 */
class LoadedStadiumSprites(
    val ovalBg: ImageBitmap?,
    val wickets: ImageBitmap?,
    val crestBadge: ImageBitmap?,
    private val packedSheets: Map<String, Bitmap>,
    private val recolorCache: MutableMap<String, ImageBitmap> = mutableMapOf(),
    private val baseImageCache: MutableMap<String, ImageBitmap> = mutableMapOf()
) {
    fun getBaseSheet(key: String): ImageBitmap? {
        baseImageCache[key]?.let { return it }
        val bmp = packedSheets[key] ?: return null
        val img = bmp.asImageBitmap()
        baseImageCache[key] = img
        return img
    }

    fun getRecoloredSheet(
        spec: SpriteActionSpec,
        primary: Color,
        trousers: Color
    ): ImageBitmap? {
        if (spec.sourcePalette == SpritePaletteSource.NEUTRAL) {
            return getBaseSheet(spec.sheetKey)
        }
        val pArgb = primary.toArgb()
        val tArgb = trousers.toArgb()
        val cacheKey = "${spec.sheetKey}::${spec.sourcePalette}::$pArgb::$tArgb"
        recolorCache[cacheKey]?.let { return it }

        val baseBmp = packedSheets[spec.sheetKey] ?: return null
        val recolored = recolorPacked4x4(baseBmp, spec.sourcePalette, pArgb, tArgb)
        val img = recolored.asImageBitmap()
        if (recolorCache.size > 24) {
            recolorCache.clear()
        }
        recolorCache[cacheKey] = img
        return img
    }

    companion object {
        private const val GRID_SIZE = 512 // 4x4 grid, 128x128 crisp per frame
        private const val CELL = 128

        fun load(context: Context): LoadedStadiumSprites {
            val oval = decodeAsset(context, StadiumSpriteSpecs.ASSET_FILES.getValue("stadium_oval_bg"))?.asImageBitmap()
            val wicketsRaw = decodeAsset(context, StadiumSpriteSpecs.ASSET_FILES.getValue("cricket_wickets"))
            val wickets = wicketsRaw?.let { removeMagentaChromaKey(it).asImageBitmap() }
            val crest = decodeAsset(context, StadiumSpriteSpecs.ASSET_FILES.getValue("pitch_crest_badge"))?.asImageBitmap()

            val sheetKeys = listOf(
                "batter_home_idle", "batter_home_attack", "batter_home_run",
                "bowler_home_idle", "bowler_home_run", "bowler_home_jump",
                "fielder_rival_idle", "fielder_rival_run", "fielder_home_jump",
                "umpire_sprite_idle", "umpire_sprite_attack"
            )
            val packed = mutableMapOf<String, Bitmap>()
            for (k in sheetKeys) {
                val path = StadiumSpriteSpecs.ASSET_FILES[k] ?: continue
                val raw = decodeAsset(context, path) ?: continue
                packed[k] = packTo4x4Grid(raw)
                if (raw != packed[k]) raw.recycle()
            }
            return LoadedStadiumSprites(oval, wickets, crest, packed)
        }

        private fun decodeAsset(context: Context, assetPath: String): Bitmap? {
            return runCatching {
                context.assets.open(assetPath).use { stream ->
                    BitmapFactory.decodeStream(stream, null, BitmapFactory.Options().apply {
                        inPreferredConfig = Bitmap.Config.ARGB_8888
                    })
                }
            }.getOrNull()
        }

        private fun packTo4x4Grid(src: Bitmap): Bitmap {
            val w = src.width
            val h = src.height
            val out = Bitmap.createBitmap(GRID_SIZE, GRID_SIZE, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(out)
            val isInput4x4 = abs(w - h) < w * 0.25f
            val srcRect = Rect()
            val dstRect = Rect()
            for (idx in 0 until 16) {
                val sx = if (isInput4x4) ((idx % 4) * (w / 4f)).roundToInt() else (idx * (w / 16f)).roundToInt()
                val sy = if (isInput4x4) ((idx / 4) * (h / 4f)).roundToInt() else 0
                val sw = if (isInput4x4) (w / 4f).roundToInt() else (w / 16f).roundToInt()
                val sh = if (isInput4x4) (h / 4f).roundToInt() else h
                srcRect.set(sx, sy, (sx + sw).coerceAtMost(w), (sy + sh).coerceAtMost(h))
                val dx = (idx % 4) * CELL
                val dy = (idx / 4) * CELL
                dstRect.set(dx, dy, dx + CELL, dy + CELL)
                canvas.drawBitmap(src, srcRect, dstRect, null)
            }
            // Strip any magenta chroma key baked into WebP sprites
            stripMagentaInPlace(out)
            return out
        }

        private fun removeMagentaChromaKey(src: Bitmap): Bitmap {
            val mutable = if (src.isMutable) src else src.copy(Bitmap.Config.ARGB_8888, true)
            stripMagentaInPlace(mutable)
            return mutable
        }

        private fun stripMagentaInPlace(bmp: Bitmap) {
            val w = bmp.width
            val h = bmp.height
            val px = IntArray(w * h)
            bmp.getPixels(px, 0, w, 0, 0, w, h)
            var changed = false
            for (i in px.indices) {
                val c = px[i]
                val a = (c ushr 24) and 0xFF
                if (a < 16) continue
                val r = (c ushr 16) and 0xFF
                val g = (c ushr 8) and 0xFF
                val b = c and 0xFF
                val mag = r + b - 2 * g
                if (r > 165 && b > 165 && g < 120 && mag > 150) {
                    px[i] = 0
                    changed = true
                } else if (r > 125 && b > 125 && g < min(r, b) - 25 && mag > 80) {
                    val na = (a * 0.35f).toInt()
                    px[i] = (na shl 24) or (r shl 16) or (g shl 8) or b
                    changed = true
                }
            }
            if (changed) bmp.setPixels(px, 0, w, 0, 0, w, h)
        }

        private fun recolorPacked4x4(
            src: Bitmap,
            palette: SpritePaletteSource,
            primaryArgb: Int,
            trousersArgb: Int
        ): Bitmap {
            val w = src.width
            val h = src.height
            val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val px = IntArray(w * h)
            src.getPixels(px, 0, w, 0, 0, w, h)

            val pr = (primaryArgb ushr 16) and 0xFF
            val pg = (primaryArgb ushr 8) and 0xFF
            val pb = primaryArgb and 0xFF
            val tr = (trousersArgb ushr 16) and 0xFF
            val tg = (trousersArgb ushr 8) and 0xFF
            val tb = trousersArgb and 0xFF
            val legThreshold = (CELL * 0.56f).toInt()

            for (y in 0 until h) {
                val isLower = (y % CELL) >= legThreshold
                val rowOff = y * w
                for (x in 0 until w) {
                    val i = rowOff + x
                    val c = px[i]
                    val a = (c ushr 24) and 0xFF
                    if (a < 24) continue
                    val r = (c ushr 16) and 0xFF
                    val g = (c ushr 8) and 0xFF
                    val b = c and 0xFF

                    if (palette == SpritePaletteSource.HOME_TEAL) {
                        if (g >= r + 10 && b >= r + 8) {
                            val rn = r / 255f
                            val gn = g / 255f
                            val bn = b / 255f
                            val mx = max(rn, max(gn, bn))
                            val mn = min(rn, min(gn, bn))
                            val l = (mx + mn) * 0.5f
                            val d = mx - mn
                            if (d > 0.01f) {
                                val s = if (l > 0.5f) d / (2f - mx - mn) else d / (mx + mn)
                                var hue = when (mx) {
                                    rn -> (gn - bn) / d + if (gn < bn) 6f else 0f
                                    gn -> (bn - rn) / d + 2f
                                    else -> (rn - gn) / d + 4f
                                } * 60f
                                if (hue in 138f..218f && s >= 0.12f) {
                                    val baseR = if (isLower) tr else pr
                                    val baseG = if (isLower) tg else pg
                                    val baseB = if (isLower) tb else pb
                                    px[i] = shadeRgb(a, baseR, baseG, baseB, l)
                                }
                            }
                        }
                    } else if (palette == SpritePaletteSource.RIVAL_CRIMSON) {
                        val isCrimson = r > g + 26 && r > b + 24 && r > 80
                        val isDarkTrousers = isLower && r < 85 && g < 88 && b < 98 &&
                            abs(r - g) < 20 && abs(g - b) < 20 && r > 18
                        if (isCrimson) {
                            val l = (max(r, max(g, b)) + min(r, min(g, b))) / 510f
                            val baseR = if (isLower) tr else pr
                            val baseG = if (isLower) tg else pg
                            val baseB = if (isLower) tb else pb
                            px[i] = shadeRgb(a, baseR, baseG, baseB, l)
                        } else if (isDarkTrousers) {
                            val lum = r / 68f
                            val nr = (tr * lum * 0.85f).roundToInt().coerceIn(0, 255)
                            val ng = (tg * lum * 0.85f).roundToInt().coerceIn(0, 255)
                            val nb = (tb * lum * 0.85f).roundToInt().coerceIn(0, 255)
                            px[i] = (a shl 24) or (nr shl 16) or (ng shl 8) or nb
                        }
                    }
                }
            }
            out.setPixels(px, 0, w, 0, 0, w, h)
            return out
        }

        private fun shadeRgb(a: Int, tr: Int, tg: Int, tb: Int, srcLum: Float): Int {
            val mult = (0.52f + (srcLum / 0.48f) * 0.65f).coerceIn(0.5f, 1.32f)
            val lift = max(0f, srcLum - 0.36f) * 44f
            val nr = (tr * mult + lift).roundToInt().coerceIn(0, 255)
            val ng = (tg * mult + lift).roundToInt().coerceIn(0, 255)
            val nb = (tb * mult + lift).roundToInt().coerceIn(0, 255)
            return (a shl 24) or (nr shl 16) or (ng shl 8) or nb
        }
    }
}

/**
 * Exact 9-phase delivery state machine ported from utils/match/StadiumCanvasRenderer.ts.
 */
enum class DeliveryPhase {
    READY, RUNUP, RELEASE, BALL_FLIGHT, SHOT_IMPACT, FIELDING_AND_RUNNING, RETURN_THROW, SIGNAL_AND_CELEBRATE
}

enum class FielderMode {
    READY, WALK_IN, CROUCH, CHASE, SLIDE_STOP, GATHER, THROW, CATCH_DIVE, CELEBRATE, BACKUP
}

class FielderActor(
    var x: Float,
    var y: Float,
    var homeX: Float,
    var homeY: Float,
    var walkInX: Float,
    var walkInY: Float,
    var targetX: Float,
    var targetY: Float,
    var mode: FielderMode = FielderMode.READY,
    var anim: SpriteAnimState = SpriteAnimState("idle", 0, 0f),
    var facingRight: Boolean = false,
    var poseProgress: Float = 0f,
    var breathOffset: Float = 0f
)

class UmpireActor(
    var x: Float,
    var y: Float,
    val isMain: Boolean,
    var signal: UmpireSignal = UmpireSignal.IDLE,
    var signalTimer: Float = 0f,
    var anim: SpriteAnimState = SpriteAnimState("idle", StadiumGeometry.UMPIRE_UPRIGHT_IDLE_FRAME, 0f)
)

data class BallTrailPt(val x: Float, val y: Float, val z: Float, var alpha: Float)

class SimParticle(
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    var size: Float,
    val color: Color,
    var alpha: Float = 1f,
    var life: Float = 0f,
    val maxLife: Float = 0.6f,
    val gravity: Float = 120f,
    var rot: Float = 0f,
    val vRot: Float = 0f,
    val isBail: Boolean = false
)

data class ProjectedPt(val sx: Float, val sy: Float, val scale: Float)

data class DeliveryTrigger(
    val nonce: Int,
    val runs: Int,
    val isWicket: Boolean,
    val isWide: Boolean,
    val isNoBall: Boolean,
    val shotAngleRad: Float,
    val shotName: String,
    val dismissalType: String,
    val umpireSignal: UmpireSignal,
    val speedKph: Int
)

/**
 * Stateful 2D Stadium Simulation Engine mirroring StadiumSimState & updateStadiumSim.
 */
class Stadium2DSimState(preset: FieldPreset) {
    var ambientTime = 0f
    var phase = DeliveryPhase.READY
    var phaseTimer = 0f
    var phaseDuration = 0.6f
    var activeDelivery: DeliveryTrigger? = null

    var strikerX = StadiumGeometry.BATTER_CREASE_X
    var strikerY = StadiumGeometry.CENTER_Y
    var strikerAnim = SpriteAnimState("guard", 0, 0f)
    var strikerFacingRight = true
    var strikerSwingArcTimer = 0f
    var strikerRunning = false
    var strikerWalkOff = false

    var nonStrikerX = StadiumGeometry.NON_STRIKER_CREASE_X
    var nonStrikerY = StadiumGeometry.CENTER_Y + 22f
    var nonStrikerAnim = SpriteAnimState("idle", 0, 0f)
    var nonStrikerFacingRight = true

    var bowlerX = StadiumGeometry.BOWLER_MARK_X
    var bowlerY = StadiumGeometry.CENTER_Y + 14f
    var bowlerAnim = SpriteAnimState("idle", 0, 0f)
    var bowlerFacingRight = true
    var bowlerFollowThrough = false

    var keeperX = StadiumGeometry.KEEPER_X
    var keeperY = StadiumGeometry.CENTER_Y
    var keeperAnim = SpriteAnimState("idle", 0, 0f)

    val mainUmpire = UmpireActor(StadiumGeometry.MAIN_UMPIRE_X, StadiumGeometry.MAIN_UMPIRE_Y, true)
    val squareLegUmpire = UmpireActor(StadiumGeometry.SQUARE_LEG_UMPIRE_X, StadiumGeometry.SQUARE_LEG_UMPIRE_Y, false)

    val fielders: MutableList<FielderActor> = FieldFormationWorld.forPreset(preset).mapIndexed { idx, spot ->
        val wx = spot.x + (StadiumGeometry.CENTER_X - spot.x) * 0.08f
        val wy = spot.y + (StadiumGeometry.CENTER_Y - spot.y) * 0.08f
        FielderActor(
            x = spot.x, y = spot.y,
            homeX = spot.x, homeY = spot.y,
            walkInX = wx, walkInY = wy,
            targetX = spot.x, targetY = spot.y,
            breathOffset = idx * 0.65f
        )
    }.toMutableList()

    var chaserIndex = -1
    var ballVisible = false
    var ballX = StadiumGeometry.BOWLER_RELEASE_X
    var ballY = StadiumGeometry.CENTER_Y
    var ballZ = 34f
    var ballStartX = StadiumGeometry.BOWLER_RELEASE_X
    var ballStartY = StadiumGeometry.CENTER_Y
    var ballBounceX = StadiumGeometry.CENTER_X + 70f
    var ballBounceY = StadiumGeometry.CENTER_Y
    var ballEndX = StadiumGeometry.BATTER_CREASE_X
    var ballEndY = StadiumGeometry.CENTER_Y
    var ballPeakZ = 32f
    var bouncedTriggered = false
    var rightWicketBroken = false
    var ballTrail = mutableListOf<BallTrailPt>()
    var particles = mutableListOf<SimParticle>()
    var shakeTimer = 0f
    var bannerText = ""
    var bannerTimer = 0f
    var bannerColor = Color(0xFF0D9488)

    fun syncFieldPreset(preset: FieldPreset) {
        val spots = FieldFormationWorld.forPreset(preset)
        fielders.forEachIndexed { idx, f ->
            val sp = spots.getOrNull(idx) ?: return@forEachIndexed
            f.homeX = sp.x
            f.homeY = sp.y
            f.walkInX = sp.x + (StadiumGeometry.CENTER_X - sp.x) * 0.08f
            f.walkInY = sp.y + (StadiumGeometry.CENTER_Y - sp.y) * 0.08f
            if (phase == DeliveryPhase.READY) {
                f.x = sp.x
                f.y = sp.y
                f.targetX = sp.x
                f.targetY = sp.y
            }
        }
    }

    fun triggerDelivery(d: DeliveryTrigger) {
        activeDelivery = d
        phase = DeliveryPhase.RUNUP
        phaseTimer = 0f
        phaseDuration = 0.56f
        rightWicketBroken = false
        bouncedTriggered = false
        ballVisible = false
        ballTrail.clear()
        chaserIndex = -1
        strikerRunning = false
        strikerWalkOff = false
        strikerX = StadiumGeometry.BATTER_CREASE_X
        strikerY = StadiumGeometry.CENTER_Y
        strikerAnim = SpriteAnimState("backlift", 1, 0f)
        nonStrikerX = StadiumGeometry.NON_STRIKER_CREASE_X
        nonStrikerY = StadiumGeometry.CENTER_Y + 22f
        nonStrikerAnim = SpriteAnimState("idle", 0, 0f)
        bowlerX = StadiumGeometry.BOWLER_MARK_X
        bowlerY = StadiumGeometry.CENTER_Y + 14f
        bowlerAnim = SpriteAnimState("run", 0, 0f)
        bowlerFollowThrough = false
        keeperX = StadiumGeometry.KEEPER_X
        keeperY = StadiumGeometry.CENTER_Y
        mainUmpire.signal = UmpireSignal.IDLE
        mainUmpire.signalTimer = 0f
        mainUmpire.anim = SpriteAnimState("idle", StadiumGeometry.UMPIRE_UPRIGHT_IDLE_FRAME, 0f)
        squareLegUmpire.signal = UmpireSignal.IDLE
        squareLegUmpire.signalTimer = 0f
        squareLegUmpire.anim = SpriteAnimState("idle", StadiumGeometry.UMPIRE_UPRIGHT_IDLE_FRAME, 0f)
        fielders.forEach {
            it.x = it.homeX
            it.y = it.homeY
            it.mode = FielderMode.WALK_IN
            it.anim = SpriteAnimState("run", 0, 0f)
        }
    }

    fun projectPoint(isBroadcast: Boolean, wx: Float, wy: Float, wz: Float = 0f): ProjectedPt {
        if (!isBroadcast) return ProjectedPt(wx, wy - wz, 1f)
        val dx = wx - StadiumGeometry.CENTER_X
        val dy = wy - StadiumGeometry.CENTER_Y
        val u = -dy
        val v = -dx
        val vNorm = (v / 360f).coerceIn(-1f, 1f)
        val perspScale = 1f + vNorm * 0.25f
        val sx = StadiumGeometry.CENTER_X + u * 1.15f * perspScale
        val sy = StadiumGeometry.CENTER_Y + v * 0.72f * (1f + vNorm * 0.14f) - wz * perspScale
        return ProjectedPt(sx, sy, perspScale)
    }

    fun step(dtRaw: Float, isBroadcast: Boolean) {
        val dt = dtRaw.coerceIn(0.001f, 0.05f)
        ambientTime += dt
        if (shakeTimer > 0f) shakeTimer = max(0f, shakeTimer - dt)
        if (bannerTimer > 0f) bannerTimer = max(0f, bannerTimer - dt)
        if (strikerSwingArcTimer > 0f) strikerSwingArcTimer = max(0f, strikerSwingArcTimer - dt)

        // Update particles
        var pi = particles.size - 1
        while (pi >= 0) {
            val p = particles[pi]
            p.life += dt
            if (p.life >= p.maxLife) {
                particles.removeAt(pi)
            } else {
                p.vy += p.gravity * dt
                p.x += p.vx * dt
                p.y += p.vy * dt
                p.rot += p.vRot * dt
                p.alpha = (1f - p.life / p.maxLife).coerceIn(0f, 1f)
            }
            pi--
        }

        // Fade ball trail
        var ti = ballTrail.size - 1
        while (ti >= 0) {
            val pt = ballTrail[ti]
            pt.alpha -= dt * 2.1f
            if (pt.alpha <= 0f) ballTrail.removeAt(ti)
            ti--
        }

        // Umpire signal frames (exact 5 -> 8 progression from StadiumCanvasRenderer.ts)
        listOf(mainUmpire, squareLegUmpire).forEach { ump ->
            if (ump.signalTimer > 0f && ump.signal != UmpireSignal.IDLE) {
                ump.signalTimer = max(0f, ump.signalTimer - dt)
                if (ump.anim.action != "attack") {
                    ump.anim = SpriteAnimState("attack", 0, 0f)
                } else if (ump.anim.frame < StadiumGeometry.UMPIRE_SIGNAL_PEAK_FRAME) {
                    ump.anim.advance(StadiumSpriteSpecs.UMPIRE, dt)
                    if (ump.anim.frame > StadiumGeometry.UMPIRE_SIGNAL_PEAK_FRAME) {
                        ump.anim.frame = StadiumGeometry.UMPIRE_SIGNAL_PEAK_FRAME
                    }
                }
                if (ump.signalTimer <= 0f) {
                    ump.signal = UmpireSignal.IDLE
                    ump.anim = SpriteAnimState("idle", StadiumGeometry.UMPIRE_UPRIGHT_IDLE_FRAME, 0f)
                }
            } else {
                ump.anim = SpriteAnimState("idle", StadiumGeometry.UMPIRE_UPRIGHT_IDLE_FRAME, 0f)
            }
        }

        // Advance active sprite animations
        if (strikerAnim.action == "attack") {
            strikerAnim.advance(StadiumSpriteSpecs.BATTER, dt)
            if (strikerAnim.frame >= 15) strikerAnim = SpriteAnimState("guard", 0, 0f)
        } else if (strikerAnim.action == "run") {
            strikerAnim.advance(StadiumSpriteSpecs.BATTER, dt * if (strikerWalkOff) 0.5f else 1.0f)
        }
        if (nonStrikerAnim.action == "run") {
            nonStrikerAnim.advance(StadiumSpriteSpecs.BATTER, dt)
        }
        if (bowlerAnim.action == "run" || bowlerAnim.action == "bowl" || bowlerAnim.action == "jump") {
            bowlerAnim.advance(StadiumSpriteSpecs.BOWLER, dt)
        }

        // Advance fielders
        fielders.forEach { f ->
            when (f.mode) {
                FielderMode.CHASE, FielderMode.BACKUP -> {
                    val spd = if (f.mode == FielderMode.CHASE) 310f else 230f
                    val dx = f.targetX - f.x
                    val dy = f.targetY - f.y
                    val dist = hypot(dx, dy)
                    if (dist > 3.5f) {
                        val move = min(dist, spd * dt)
                        f.x += (dx / dist) * move
                        f.y += (dy / dist) * move
                        if (f.anim.action != "run") f.anim = SpriteAnimState("run", 0, 0f)
                        f.anim.advance(StadiumSpriteSpecs.FIELDER, dt * 1.15f)
                    } else {
                        f.anim = SpriteAnimState("idle", 0, 0f)
                    }
                }
                FielderMode.SLIDE_STOP -> {
                    f.poseProgress = min(1f, f.poseProgress + dt * 3f)
                    f.anim = SpriteAnimState("idle", 0, 0f)
                }
                FielderMode.CATCH_DIVE, FielderMode.CELEBRATE -> {
                    if (f.anim.action != "jump") f.anim = SpriteAnimState("jump", 0, 0f)
                    f.anim.advance(StadiumSpriteSpecs.FIELDER, dt)
                }
                FielderMode.WALK_IN -> {
                    if (f.anim.action != "run") f.anim = SpriteAnimState("run", 0, 0f)
                    f.anim.advance(StadiumSpriteSpecs.FIELDER, dt * 0.85f)
                }
                else -> {
                    f.anim = SpriteAnimState("idle", 0, 0f)
                }
            }
            val lookX = if (phase == DeliveryPhase.BALL_FLIGHT || phase == DeliveryPhase.FIELDING_AND_RUNNING || phase == DeliveryPhase.RETURN_THROW) ballX else strikerX
            val lookY = if (phase == DeliveryPhase.BALL_FLIGHT || phase == DeliveryPhase.FIELDING_AND_RUNNING || phase == DeliveryPhase.RETURN_THROW) ballY else strikerY
            val p1 = projectPoint(isBroadcast, f.x, f.y)
            val p2 = projectPoint(isBroadcast, lookX, lookY)
            if (abs(p2.sx - p1.sx) > 5f) f.facingRight = p2.sx >= p1.sx
        }

        val d = activeDelivery ?: return
        if (phase == DeliveryPhase.READY) return

        phaseTimer += dt
        val t = (phaseTimer / max(0.04f, phaseDuration)).coerceIn(0f, 1f)

        when (phase) {
            DeliveryPhase.RUNUP -> {
                val ease = t * t * (2.6f - 1.6f * t)
                bowlerX = StadiumGeometry.BOWLER_MARK_X + (StadiumGeometry.BOWLER_RELEASE_X - 16f - StadiumGeometry.BOWLER_MARK_X) * ease
                nonStrikerX = StadiumGeometry.NON_STRIKER_CREASE_X + t * 18f
                fielders.forEach { f ->
                    val wt = (t * 1.4f).coerceIn(0f, 1f)
                    f.x = f.homeX + (f.walkInX - f.homeX) * wt
                    f.y = f.homeY + (f.walkInY - f.homeY) * wt
                    if (wt >= 1f) f.mode = FielderMode.CROUCH
                }
                if (t >= 1f) {
                    phase = DeliveryPhase.RELEASE
                    phaseTimer = 0f
                    phaseDuration = 0.28f
                    bowlerAnim = SpriteAnimState("bowl", 2, 0f)
                }
            }

            DeliveryPhase.RELEASE -> {
                bowlerX = StadiumGeometry.BOWLER_RELEASE_X - 16f + t * 18f
                if (t >= 1f) {
                    phase = DeliveryPhase.BALL_FLIGHT
                    phaseTimer = 0f
                    phaseDuration = if (d.speedKph < 110) 0.56f else 0.44f
                    bowlerAnim = SpriteAnimState("run", 0, 0f)
                    bowlerFollowThrough = true
                    ballVisible = true
                    ballStartX = bowlerX + 10f
                    ballStartY = bowlerY + 5f
                    ballBounceX = StadiumGeometry.LEFT_WICKET_X + (StadiumGeometry.BATTER_CREASE_X - StadiumGeometry.LEFT_WICKET_X) * 0.72f
                    ballBounceY = StadiumGeometry.CENTER_Y + if (d.isWide) 18f else 0f
                    ballEndX = StadiumGeometry.BATTER_CREASE_X - 6f
                    ballEndY = StadiumGeometry.CENTER_Y + if (d.isWide) 24f else 0f
                    ballPeakZ = if (d.speedKph < 110) 42f else 22f
                    ballX = ballStartX
                    ballY = ballStartY
                    ballZ = 40f
                }
            }

            DeliveryPhase.BALL_FLIGHT -> {
                bowlerX = StadiumGeometry.BOWLER_RELEASE_X + 2f + (1f - (1f - t).pow(2f)) * 28f
                val bounceT = 0.64f
                if (t <= bounceT) {
                    val s = t / bounceT
                    ballX = ballStartX + (ballBounceX - ballStartX) * s
                    ballY = ballStartY + (ballBounceY - ballStartY) * s
                    ballZ = max(2f, (1f - s) * 34f + sin(s * PI.toFloat()) * ballPeakZ)
                } else {
                    if (!bouncedTriggered) {
                        bouncedTriggered = true
                        spawnDust(ballBounceX, ballBounceY, 6)
                    }
                    val s = (t - bounceT) / (1f - bounceT)
                    ballX = ballBounceX + (ballEndX - ballBounceX) * s
                    ballY = ballBounceY + (ballEndY - ballBounceY) * s
                    ballZ = sin(s * PI.toFloat() * 0.85f) * 20f + 5f
                }
                ballTrail.add(BallTrailPt(ballX, ballY, ballZ, 0.72f))
                keeperY += (ballEndY.coerceIn(StadiumGeometry.CENTER_Y - 24f, StadiumGeometry.CENTER_Y + 24f) - keeperY) * min(1f, dt * 8f)

                if (t >= 0.72f && !d.isWide && strikerAnim.action != "attack") {
                    strikerAnim = SpriteAnimState("attack", 0, 0f)
                }
                if (t >= 1f) {
                    phase = DeliveryPhase.SHOT_IMPACT
                    phaseTimer = 0f
                    phaseDuration = 0.14f
                    if (!d.isWide) strikerSwingArcTimer = 0.25f
                    if (d.isWicket && (d.dismissalType.contains("b ", true) || d.dismissalType.contains("Bowled", true) || d.dismissalType.contains("Stump", true))) {
                        rightWicketBroken = true
                        shakeTimer = 0.34f
                        spawnBails(StadiumGeometry.RIGHT_WICKET_X, StadiumGeometry.CENTER_Y + 6f)
                    }
                }
            }

            DeliveryPhase.SHOT_IMPACT -> {
                if (t >= 1f) {
                    beginFieldingPhase(d)
                }
            }

            DeliveryPhase.FIELDING_AND_RUNNING -> {
                val isLofted = d.runs == 6 || (d.isWicket && d.dismissalType.contains("c ", true))
                val ease = if (isLofted) t else 1f - (1f - t).pow(1.9f)
                ballX = ballStartX + (ballEndX - ballStartX) * ease
                ballY = ballStartY + (ballEndY - ballStartY) * ease
                ballZ = if (isLofted) {
                    max(4f, sin(t * PI.toFloat()) * ballPeakZ + 6f)
                } else {
                    max(2f, abs(sin(t * PI.toFloat() * 3f)) * (1f - t) * 18f + 2f)
                }
                ballTrail.add(BallTrailPt(ballX, ballY, ballZ, if (d.runs >= 4) 0.92f else 0.6f))

                if (chaserIndex >= 0) {
                    val ch = fielders[chaserIndex]
                    if (d.isWicket && d.dismissalType.contains("c ", true) && t > 0.68f) {
                        ch.mode = FielderMode.CATCH_DIVE
                    } else if (d.runs == 4 && t > 0.68f) {
                        ch.mode = FielderMode.SLIDE_STOP
                    }
                }

                if (!d.isWicket && d.runs in 1..3 && !d.isWide) {
                    val legs = when (d.runs) {
                        2 -> sin(t * PI.toFloat())
                        3 -> abs(sin(t * PI.toFloat() * 1.5f))
                        else -> t
                    }
                    strikerX = StadiumGeometry.BATTER_CREASE_X + (StadiumGeometry.NON_STRIKER_CREASE_X - StadiumGeometry.BATTER_CREASE_X) * legs
                    nonStrikerX = StadiumGeometry.NON_STRIKER_CREASE_X + (StadiumGeometry.BATTER_CREASE_X - StadiumGeometry.NON_STRIKER_CREASE_X) * legs
                }

                if (t >= 1f) {
                    if (!d.isWicket && d.runs >= 4) {
                        beginSignalPhase(d)
                    } else if (d.isWicket && !d.dismissalType.contains("Run Out", true)) {
                        beginSignalPhase(d)
                    } else {
                        beginReturnThrow(d)
                    }
                }
            }

            DeliveryPhase.RETURN_THROW -> {
                ballX = ballStartX + (ballEndX - ballStartX) * t
                ballY = ballStartY + (ballEndY - ballStartY) * t
                ballZ = sin(t * PI.toFloat()) * 34f + 8f
                ballTrail.add(BallTrailPt(ballX, ballY, ballZ, 0.55f))
                if (t >= 1f) beginSignalPhase(d)
            }

            DeliveryPhase.SIGNAL_AND_CELEBRATE -> {
                if (t >= 1f) {
                    phase = DeliveryPhase.READY
                    phaseTimer = 0f
                    ballVisible = false
                    bowlerX = StadiumGeometry.BOWLER_MARK_X
                    bowlerY = StadiumGeometry.CENTER_Y + 14f
                    bowlerAnim = SpriteAnimState("idle", 0, 0f)
                    strikerX = StadiumGeometry.BATTER_CREASE_X
                    strikerY = StadiumGeometry.CENTER_Y
                    strikerAnim = SpriteAnimState("guard", 0, 0f)
                    nonStrikerX = StadiumGeometry.NON_STRIKER_CREASE_X
                    nonStrikerY = StadiumGeometry.CENTER_Y + 22f
                    nonStrikerAnim = SpriteAnimState("idle", 0, 0f)
                    fielders.forEach {
                        it.x = it.homeX
                        it.y = it.homeY
                        it.mode = FielderMode.READY
                        it.anim = SpriteAnimState("idle", 0, 0f)
                    }
                }
            }

            DeliveryPhase.READY -> Unit
        }
    }

    private fun beginFieldingPhase(d: DeliveryTrigger) {
        phase = DeliveryPhase.FIELDING_AND_RUNNING
        phaseTimer = 0f
        ballStartX = StadiumGeometry.BATTER_CREASE_X - 6f
        ballStartY = StadiumGeometry.CENTER_Y
        ballTrail.clear()

        if (d.isWide || (d.runs == 0 && !d.isWicket && !d.isNoBall)) {
            phaseDuration = 0.48f
            ballEndX = if (d.isWide) keeperX - 4f else StadiumGeometry.BATTER_CREASE_X - 72f
            ballEndY = StadiumGeometry.CENTER_Y + if (d.isWide) 18f else -22f
            ballPeakZ = 12f
            return
        }

        val distRatio = when {
            d.runs == 6 -> 1.12f
            d.runs == 4 -> 1.0f
            d.runs == 3 -> 0.80f
            d.runs == 2 -> 0.68f
            d.runs == 1 -> 0.54f
            d.isWicket && d.dismissalType.contains("c ", true) -> 0.72f
            else -> 0.25f
        }
        val endX = StadiumGeometry.CENTER_X + cos(d.shotAngleRad) * StadiumGeometry.BOUNDARY_RX * distRatio
        val endY = StadiumGeometry.CENTER_Y + sin(d.shotAngleRad) * StadiumGeometry.BOUNDARY_RY * distRatio
        ballEndX = endX
        ballEndY = endY
        ballPeakZ = when {
            d.runs == 6 -> 132f
            d.runs == 4 -> 22f
            d.isWicket && d.dismissalType.contains("c ", true) -> 92f
            else -> 16f
        }
        phaseDuration = when {
            d.runs == 6 -> 0.94f
            d.runs == 4 -> 0.84f
            d.runs in 2..3 -> 0.88f
            d.isWicket -> 0.74f
            else -> 0.66f
        }

        // Assign nearest chaser & backup fielder
        var bestIdx = 0
        var bestDist = Float.MAX_VALUE
        fielders.forEachIndexed { idx, f ->
            val dd = hypot(endX - f.x, endY - f.y)
            if (dd < bestDist) {
                bestDist = dd
                bestIdx = idx
            }
        }
        chaserIndex = bestIdx
        val chaser = fielders.getOrNull(bestIdx)
        if (chaser != null) {
            chaser.targetX = endX.coerceIn(StadiumGeometry.CENTER_X - StadiumGeometry.BOUNDARY_RX + 20f, StadiumGeometry.CENTER_X + StadiumGeometry.BOUNDARY_RX - 20f)
            chaser.targetY = endY.coerceIn(StadiumGeometry.CENTER_Y - StadiumGeometry.BOUNDARY_RY + 20f, StadiumGeometry.CENTER_Y + StadiumGeometry.BOUNDARY_RY - 20f)
            chaser.mode = FielderMode.CHASE
            chaser.anim = SpriteAnimState("run", 0, 0f)
        }
        // Backup fielder
        val backupIdx = (bestIdx + 1) % fielders.size
        fielders.getOrNull(backupIdx)?.let { bk ->
            bk.targetX = (endX * 0.7f + StadiumGeometry.CENTER_X * 0.3f)
            bk.targetY = (endY * 0.7f + StadiumGeometry.CENTER_Y * 0.3f)
            bk.mode = FielderMode.BACKUP
            bk.anim = SpriteAnimState("run", 0, 0f)
        }

        if (!d.isWicket && d.runs in 1..3 && !d.isWide) {
            strikerRunning = true
            strikerAnim = SpriteAnimState("run", 0, 0f)
            nonStrikerAnim = SpriteAnimState("run", 0, 0f)
        }
        if (d.runs == 6) {
            shakeTimer = 0.34f
            spawnConfetti(endX, endY, listOf(Color(0xFFF5C542), Color(0xFF14B8A6), Color(0xFFFDE68A), Color.White), 28)
            bannerText = "SIX! ${d.shotName.uppercase()}"
            bannerColor = Color(0xFFD97706)
            bannerTimer = 1.6f
        } else if (d.runs == 4) {
            shakeTimer = 0.22f
            spawnConfetti(endX, endY, listOf(Color(0xFF14B8A6), Color(0xFFF5C542), Color(0xFF6EE7B7)), 20)
            bannerText = "FOUR! ${d.shotName.uppercase()}"
            bannerColor = Color(0xFF0D9488)
            bannerTimer = 1.5f
        } else if (d.isWicket) {
            bannerText = "WICKET! ${d.dismissalType.uppercase()}"
            bannerColor = Color(0xFFBE123C)
            bannerTimer = 1.7f
        }
    }

    private fun beginReturnThrow(d: DeliveryTrigger) {
        phase = DeliveryPhase.RETURN_THROW
        phaseTimer = 0f
        phaseDuration = 0.42f
        val ch = fielders.getOrNull(chaserIndex)
        ballStartX = ch?.x ?: keeperX
        ballStartY = ch?.y ?: keeperY
        ballEndX = if (d.runs % 2 == 1) keeperX - 6f else bowlerX
        ballEndY = if (d.runs % 2 == 1) keeperY else bowlerY
        ballVisible = true
        ballTrail.clear()
        fielders.forEach {
            it.mode = FielderMode.READY
            it.anim = SpriteAnimState("idle", 0, 0f)
        }
    }

    private fun beginSignalPhase(d: DeliveryTrigger) {
        phase = DeliveryPhase.SIGNAL_AND_CELEBRATE
        phaseTimer = 0f
        phaseDuration = if (d.isWicket) 0.9f else if (d.umpireSignal != UmpireSignal.IDLE) 0.72f else 0.24f
        ballVisible = false
        if (d.umpireSignal != UmpireSignal.IDLE) {
            mainUmpire.signal = d.umpireSignal
            mainUmpire.signalTimer = 1.5f
            mainUmpire.anim = SpriteAnimState("attack", 0, 0f)
            if (d.umpireSignal == UmpireSignal.SIX || d.umpireSignal == UmpireSignal.FOUR) {
                squareLegUmpire.signal = d.umpireSignal
                squareLegUmpire.signalTimer = 1.4f
                squareLegUmpire.anim = SpriteAnimState("attack", 0, 0f)
            }
        }
        if (d.isWicket) {
            strikerWalkOff = true
            strikerAnim = SpriteAnimState("run", 0, 0f)
            bowlerAnim = SpriteAnimState("jump", 0, 0f)
            fielders.getOrNull(chaserIndex)?.let {
                it.mode = FielderMode.CELEBRATE
                it.anim = SpriteAnimState("jump", 0, 0f)
            }
        }
    }

    private fun spawnDust(x: Float, y: Float, count: Int) {
        repeat(count) { i ->
            val ang = (i * 2.1f) % (2f * PI.toFloat())
            val spd = 25f + (i % 4) * 14f
            particles.add(
                SimParticle(
                    x = x, y = y,
                    vx = cos(ang) * spd, vy = sin(ang) * spd * 0.6f - 18f,
                    size = 3.5f + (i % 3) * 1.5f,
                    color = Color(0xFFD6C7A3),
                    maxLife = 0.55f, gravity = 90f
                )
            )
        }
    }

    private fun spawnBails(x: Float, y: Float) {
        listOf(-1f, 1f).forEach { dir ->
            particles.add(
                SimParticle(
                    x = x + dir * 4f, y = y - 28f,
                    vx = dir * 95f + 25f, vy = -155f,
                    size = 13f, color = Color(0xFFF3D9A4),
                    maxLife = 0.85f, gravity = 320f,
                    vRot = dir * 14f, isBail = true
                )
            )
        }
    }

    private fun spawnConfetti(x: Float, y: Float, colors: List<Color>, count: Int) {
        repeat(count) { i ->
            val ang = (i.toFloat() / count) * 2f * PI.toFloat()
            val spd = 60f + (i % 5) * 24f
            particles.add(
                SimParticle(
                    x = x, y = y,
                    vx = cos(ang) * spd, vy = sin(ang) * spd - 65f,
                    size = 5.5f + (i % 3) * 1.5f,
                    color = colors[i % colors.size],
                    maxLife = 1.05f, gravity = 160f,
                    vRot = 8f * if (i % 2 == 0) 1f else -1f
                )
            )
        }
    }
}
