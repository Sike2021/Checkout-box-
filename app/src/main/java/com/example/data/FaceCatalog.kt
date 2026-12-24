package com.example.data

import com.example.model.Player
import com.example.model.PlayerFaceAttributes
import com.example.model.PlayerRole
import java.util.Locale
import kotlin.math.abs

data class SkinToneOption(
    val id: String,
    val name: String,
    val base: String,
    val shadow: String,
    val highlight: String,
    val lip: String
)

data class HairColorOption(
    val id: String,
    val name: String,
    val hex: String,
    val highlight: String
)

data class FaceOption(
    val id: String,
    val name: String
)

data class EyeColorOption(
    val id: String,
    val name: String,
    val hex: String
)

data class FacePreset(
    val id: String,
    val name: String,
    val region: String,
    val description: String,
    val attributes: PlayerFaceAttributes
)

object FaceCatalog {
    val SKIN_TONES: List<SkinToneOption> = listOf(
        SkinToneOption("fair", "Fair Light", "#fde5d4", "#eab89d", "#ffffff", "#d98b7d"),
        SkinToneOption("peach", "Rosy Peach", "#f5ccb0", "#d69777", "#fdf0e7", "#c87667"),
        SkinToneOption("olive", "Mediterranean Olive", "#e4b68d", "#bd895a", "#f2d3b5", "#aa6553"),
        SkinToneOption("wheat", "Golden Wheat", "#d7a16e", "#ae7541", "#e8be93", "#9b5b48"),
        SkinToneOption("caramel", "Warm Caramel", "#bf8350", "#965a29", "#d59e6c", "#87493a"),
        SkinToneOption("bronze", "Deep Bronze", "#9c5f32", "#774019", "#b97a4b", "#6d3528"),
        SkinToneOption("cocoa", "Rich Cocoa", "#6e3e20", "#4d260f", "#8a522f", "#4e251b"),
        SkinToneOption("espresso", "Deep Espresso", "#452617", "#2c150c", "#623824", "#331610")
    )

    val HAIR_COLORS: List<HairColorOption> = listOf(
        HairColorOption("black", "Jet Black", "#151515", "#333333"),
        HairColorOption("dark_brown", "Dark Brown", "#2e1c14", "#4a3024"),
        HairColorOption("chestnut", "Chestnut", "#4a2818", "#6e3e26"),
        HairColorOption("brown", "Golden Brown", "#633d25", "#8a5837"),
        HairColorOption("blonde", "Sandy Blonde", "#c5a059", "#e2be79"),
        HairColorOption("silver", "Salt & Pepper", "#4a5568", "#718096")
    )

    val HAIR_STYLES: List<FaceOption> = listOf(
        FaceOption("fade", "Modern Fade"),
        FaceOption("quiff", "Textured Quiff"),
        FaceOption("short", "Athletic Crop"),
        FaceOption("curly", "Curly Taper"),
        FaceOption("buzz", "High Buzz"),
        FaceOption("spiky", "Spiky"),
        FaceOption("long", "Athletic Mane"),
        FaceOption("bald", "Clean Shaved")
    )

    val BEARD_STYLES: List<FaceOption> = listOf(
        FaceOption("none", "Clean Shaven"),
        FaceOption("stubble", "Stubble"),
        FaceOption("goatee", "Goatee"),
        FaceOption("full", "Full Beard"),
        FaceOption("moustache", "Moustache")
    )

    val EYE_COLORS: List<EyeColorOption> = listOf(
        EyeColorOption("dark_brown", "Deep Brown", "#2b1a11"),
        EyeColorOption("brown", "Amber Hazel", "#4a2e1b"),
        EyeColorOption("green", "Emerald Hazel", "#2e4a32"),
        EyeColorOption("blue", "Steel Blue", "#26425a")
    )

    val HEADGEAR_OPTIONS: List<FaceOption> = listOf(
        FaceOption("none", "No Gear"),
        FaceOption("helmet", "Helmet"),
        FaceOption("cap", "Match Cap"),
        FaceOption("sunglasses", "Shades"),
        FaceOption("headband", "Headband")
    )

    val EXPRESSIONS: List<FaceOption> = listOf(
        FaceOption("focused", "Focused"),
        FaceOption("fierce", "Fierce"),
        FaceOption("smiling", "Smiling"),
        FaceOption("calm", "Calm")
    )

    val REALISTIC_FACE_PRESETS: List<FacePreset> = listOf(
        FacePreset(
            id = "subcontinent_captain",
            name = "Subcontinent Maestro",
            region = "Subcontinent",
            description = "Trimmed beard, caramel tone, focused modern quiff.",
            attributes = PlayerFaceAttributes(
                skinToneId = "caramel",
                skinTone = "#bf8350",
                hairStyle = "quiff",
                hairColor = "#151515",
                beardStyle = "full",
                eyeColor = "#2b1a11",
                expression = "focused",
                headgear = "none",
                presetId = "subcontinent_captain"
            )
        ),
        FacePreset(
            id = "aussie_pacer",
            name = "Outback Pacer",
            region = "Australia",
            description = "Peach tone, skin fade, athletic stubble.",
            attributes = PlayerFaceAttributes(
                skinToneId = "peach",
                skinTone = "#f5ccb0",
                hairStyle = "fade",
                hairColor = "#4a2818",
                beardStyle = "stubble",
                eyeColor = "#26425a",
                expression = "fierce",
                headgear = "cap",
                presetId = "aussie_pacer"
            )
        ),
        FacePreset(
            id = "caribbean_power",
            name = "Kingston Powerhitter",
            region = "West Indies",
            description = "Rich cocoa skin, sharp fade, goatee, sports shades.",
            attributes = PlayerFaceAttributes(
                skinToneId = "cocoa",
                skinTone = "#6e3e20",
                hairStyle = "fade",
                hairColor = "#151515",
                beardStyle = "goatee",
                eyeColor = "#2b1a11",
                expression = "smiling",
                headgear = "sunglasses",
                presetId = "caribbean_power"
            )
        ),
        FacePreset(
            id = "yorkshire_swing",
            name = "Yorkshire Swingman",
            region = "England",
            description = "Fair skin, classic crop, clean shaven, batting helmet.",
            attributes = PlayerFaceAttributes(
                skinToneId = "fair",
                skinTone = "#fde5d4",
                hairStyle = "short",
                hairColor = "#633d25",
                beardStyle = "none",
                eyeColor = "#2e4a32",
                expression = "focused",
                headgear = "helmet",
                presetId = "yorkshire_swing"
            )
        ),
        FacePreset(
            id = "afghan_spinner",
            name = "Mystery Spinner",
            region = "Afghanistan",
            description = "Golden wheat tone, dense beard, intense stare.",
            attributes = PlayerFaceAttributes(
                skinToneId = "wheat",
                skinTone = "#d7a16e",
                hairStyle = "quiff",
                hairColor = "#151515",
                beardStyle = "full",
                eyeColor = "#2b1a11",
                expression = "fierce",
                headgear = "none",
                presetId = "afghan_spinner"
            )
        ),
        FacePreset(
            id = "proteas_fire",
            name = "Highveld Thunder",
            region = "South Africa",
            description = "Olive skin, high buzz cut, rugged stubble, cap.",
            attributes = PlayerFaceAttributes(
                skinToneId = "olive",
                skinTone = "#e4b68d",
                hairStyle = "buzz",
                hairColor = "#2e1c14",
                beardStyle = "stubble",
                eyeColor = "#4a2e1b",
                expression = "fierce",
                headgear = "cap",
                presetId = "proteas_fire"
            )
        ),
        FacePreset(
            id = "kiwi_anchor",
            name = "Canterbury Anchor",
            region = "New Zealand",
            description = "Fair skin, sandy blonde quiff, neat goatee.",
            attributes = PlayerFaceAttributes(
                skinToneId = "fair",
                skinTone = "#fde5d4",
                hairStyle = "quiff",
                hairColor = "#c5a059",
                beardStyle = "goatee",
                eyeColor = "#26425a",
                expression = "calm",
                headgear = "none",
                presetId = "kiwi_anchor"
            )
        ),
        FacePreset(
            id = "bengal_tiger",
            name = "Bengal Finisher",
            region = "Bangladesh",
            description = "Bronze tone, fade, classic moustache, helmet.",
            attributes = PlayerFaceAttributes(
                skinToneId = "bronze",
                skinTone = "#9c5f32",
                hairStyle = "fade",
                hairColor = "#151515",
                beardStyle = "moustache",
                eyeColor = "#2b1a11",
                expression = "focused",
                headgear = "helmet",
                presetId = "bengal_tiger"
            )
        )
    )

    fun resolveSkinTone(attrs: PlayerFaceAttributes): SkinToneOption {
        return SKIN_TONES.firstOrNull { it.id == attrs.skinToneId }
            ?: SKIN_TONES.firstOrNull { it.base.equals(attrs.skinTone, ignoreCase = true) }
            ?: SKIN_TONES[4]
    }

    fun deriveDefaultFaceAttributes(player: Player): PlayerFaceAttributes {
        val name = player.name.ifBlank { "Player" }
        var hash = 0
        for (ch in name) {
            hash = (hash shl 5) - hash + ch.code
        }
        val absHash = abs(hash)
        val nat = player.nationality.lowercase(Locale.ROOT)
        val skinId = when {
            listOf("eng", "aus", "nz", "scot", "ire", "neth").any { nat.contains(it) } ->
                if (absHash % 2 == 0) "fair" else "peach"
            listOf("wi", "west ind", "jam", "barb", "trin").any { nat.contains(it) } ->
                if (absHash % 2 == 0) "cocoa" else "espresso"
            nat.contains("south africa") || nat.contains("saf") || nat == "sa" ->
                listOf("peach", "olive", "cocoa", "fair")[absHash % 4]
            else -> listOf("wheat", "caramel", "bronze", "olive")[absHash % 4]
        }

        val hairStyles = listOf("fade", "quiff", "short", "buzz", "spiky", "curly")
        val beardStyles = listOf("stubble", "full", "none", "goatee", "stubble")
        val hairColor = when {
            skinId == "fair" && absHash % 3 == 0 -> "#c5a059"
            absHash % 4 == 0 -> "#4a2818"
            else -> "#151515"
        }
        val headgear = when (player.role) {
            PlayerRole.FAST_BOWLER, PlayerRole.SPIN_BOWLER ->
                if (absHash % 3 == 0) "cap" else if (absHash % 4 == 0) "sunglasses" else "none"
            PlayerRole.BATSMAN, PlayerRole.WICKET_KEEPER ->
                if (absHash % 2 == 0) "helmet" else "none"
            PlayerRole.ALL_ROUNDER -> "none"
        }
        val tone = SKIN_TONES.firstOrNull { it.id == skinId } ?: SKIN_TONES[4]
        return PlayerFaceAttributes(
            skinToneId = skinId,
            skinTone = tone.base,
            hairStyle = hairStyles[absHash % hairStyles.size],
            hairColor = hairColor,
            beardStyle = beardStyles[(absHash shr 2) % beardStyles.size],
            eyeColor = "#2b1a11",
            expression = "focused",
            headgear = headgear
        )
    }

    fun randomizeAttributes(seed: Long = System.nanoTime()): PlayerFaceAttributes {
        val rng = kotlin.random.Random(seed)
        val tone = SKIN_TONES.random(rng)
        val hair = HAIR_STYLES.random(rng)
        val hairColor = HAIR_COLORS.random(rng)
        val beard = BEARD_STYLES.random(rng)
        val eye = EYE_COLORS.random(rng)
        val gear = HEADGEAR_OPTIONS.random(rng)
        val expr = EXPRESSIONS.random(rng)
        return PlayerFaceAttributes(
            skinToneId = tone.id,
            skinTone = tone.base,
            hairStyle = hair.id,
            hairColor = hairColor.hex,
            beardStyle = beard.id,
            eyeColor = eye.hex,
            expression = expr.id,
            headgear = gear.id
        )
    }
}
