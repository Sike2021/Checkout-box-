package com.example.data

import com.example.model.Format
import com.example.model.JerseyCollarStyle
import com.example.model.Team
import com.example.model.TeamKit
import java.util.Locale
import kotlin.math.sqrt
import kotlin.random.Random

data class JerseyPatternDef(
    val id: String,
    val name: String,
    val category: String
)

data class JerseyBrandDef(
    val id: String,
    val name: String,
    val shortMark: String,
    val tagline: String
)

data class KitColorPalette(
    val name: String,
    val primary: String,
    val secondary: String,
    val accent: String,
    val pants: String,
    val pads: String,
    val helmet: String,
    val cap: String
)

object KitCatalog {
    val PATTERN_CATEGORIES = listOf("ALL", "Classic", "Stripes", "Chevrons", "Geometric", "Modern")

    val JERSEY_PATTERNS: List<JerseyPatternDef> = listOf(
        JerseyPatternDef("solid_classic", "Solid Classic", "Classic"),
        JerseyPatternDef("pinstripes", "Pinstripes", "Stripes"),
        JerseyPatternDef("broad_vertical", "Broad Vertical Stripes", "Stripes"),
        JerseyPatternDef("horizontal_hoops", "Horizontal Hoops", "Stripes"),
        JerseyPatternDef("diagonal_sash", "Diagonal Sash", "Stripes"),
        JerseyPatternDef("reverse_sash", "Reverse Sash", "Stripes"),
        JerseyPatternDef("twin_sash", "Twin Sash", "Stripes"),
        JerseyPatternDef("bold_chevron", "Bold Chevron", "Chevrons"),
        JerseyPatternDef("double_chevron", "Double Chevron", "Chevrons"),
        JerseyPatternDef("inverted_v", "Inverted V", "Chevrons"),
        JerseyPatternDef("shoulder_yoke", "Shoulder Yoke", "Classic"),
        JerseyPatternDef("raglan_sleeves", "Raglan Sleeves", "Classic"),
        JerseyPatternDef("half_and_half", "Half-and-Half", "Classic"),
        JerseyPatternDef("quartered", "Quartered", "Classic"),
        JerseyPatternDef("diamond_lattice", "Diamond Lattice", "Geometric"),
        JerseyPatternDef("honeycomb_hex", "Honeycomb Hex", "Geometric"),
        JerseyPatternDef("lightning_bolt", "Lightning Bolt", "Modern"),
        JerseyPatternDef("sunburst_rays", "Sunburst Rays", "Modern"),
        JerseyPatternDef("mountain_peaks", "Mountain Peaks", "Geometric"),
        JerseyPatternDef("tidal_waves", "Tidal Waves", "Modern"),
        JerseyPatternDef("cyber_circuit", "Cyber Circuit", "Modern"),
        JerseyPatternDef("vertical_gradient", "Vertical Gradient", "Modern"),
        JerseyPatternDef("hem_gradient", "Hem Gradient", "Modern"),
        JerseyPatternDef("side_panels", "Side Panels", "Classic"),
        JerseyPatternDef("piping_trim", "Piping Trim", "Classic"),
        JerseyPatternDef("royal_band", "Royal Band", "Classic"),
        JerseyPatternDef("crosshatch", "Crosshatch", "Geometric"),
        JerseyPatternDef("tiger_stripes", "Tiger Stripes", "Modern"),
        JerseyPatternDef("winged_shoulders", "Winged Shoulders", "Chevrons"),
        JerseyPatternDef("arrowhead", "Arrowhead", "Chevrons"),
        JerseyPatternDef("starburst_dots", "Starburst Micro-Dots", "Geometric"),
        JerseyPatternDef("mosaic_shards", "Mosaic Shards", "Geometric"),
        JerseyPatternDef("zigzag_pulse", "Zigzag Pulse", "Chevrons"),
        JerseyPatternDef("retro_90s_band", "Retro 90s Collar Band", "Classic"),
        JerseyPatternDef("diagonal_pinstripes", "Diagonal Pinstripes", "Stripes"),
        JerseyPatternDef("tricolor_chest", "Tri-Color Chest", "Stripes"),
        JerseyPatternDef("ribbon_stripe", "Ribbon Stripe", "Stripes"),
        JerseyPatternDef("flame_hem", "Flame Hem", "Modern"),
        JerseyPatternDef("crystal_facets", "Crystal Facets", "Geometric"),
        JerseyPatternDef("shatter_glass", "Shatter Glass", "Geometric"),
        JerseyPatternDef("horizon_lines", "Horizon Lines", "Stripes"),
        JerseyPatternDef("plaid_tartan", "Plaid Tartan", "Geometric"),
        JerseyPatternDef("floodlight_beams", "Floodlight Beams", "Modern"),
        JerseyPatternDef("royal_argyle", "Royal Argyle", "Geometric"),
        JerseyPatternDef("velocity_streaks", "Velocity Streaks", "Modern"),
        JerseyPatternDef("crest_watermark", "Crest Watermark", "Classic"),
        JerseyPatternDef("split_chevron", "Split Chevron", "Chevrons"),
        JerseyPatternDef("gold_crown_trim", "Gold Crown Trim", "Classic"),
        JerseyPatternDef("checkered_flag", "Checkered Flag", "Geometric"),
        JerseyPatternDef("emerald_mesh", "Emerald Mesh", "Modern"),
        JerseyPatternDef("sunset_chevron", "Sunset Split Band", "Stripes"),
        JerseyPatternDef("heritage_hoop", "Heritage Chest Hoop", "Classic")
    )

    val JERSEY_BRANDS: List<JerseyBrandDef> = listOf(
        JerseyBrandDef("sike_sports", "SIKE SPORTS GROUP", "SSG", "Presenting Sponsor · SIKE GROUP"),
        JerseyBrandDef("signify_study", "SigNify Study", "SGS", "Official Education Partner"),
        JerseyBrandDef("sike_gold", "Sike's Gold Trading", "SGT", "Financial Partner"),
        JerseyBrandDef("sike_games", "Sike's Games", "SKG", "Gaming Partner"),
        JerseyBrandDef("sike_teacher", "Sike Teacher", "PTC", "Private Tuition Center"),
        JerseyBrandDef("sikandar_studios", "Sikandar Ali Studios", "SAS", "Creative Partner"),
        JerseyBrandDef("signify_ai", "SigNify AI", "SIG", "Neural Sports Tech"),
        JerseyBrandDef("sike", "Sike", "SKE", "Pro Cricket Gear"),
        JerseyBrandDef("malik", "Malik", "MLK", "Heritage Willow"),
        JerseyBrandDef("flower", "Flower", "FLW", "Botanical Athletics"),
        JerseyBrandDef("kestrel", "Kestrel", "KST", "Aero Performance"),
        JerseyBrandDef("vortex", "Vortex", "VTX", "Spin & Velocity")
    )

    val CRICKET_COLOR_PALETTES: List<KitColorPalette> = listOf(
        KitColorPalette("Royal Gold & Midnight", "#f59e0b", "#0f172a", "#fef08a", "#0f172a", "#f59e0b", "#f59e0b", "#0f172a"),
        KitColorPalette("Emerald & Star Gold", "#10b981", "#064e3b", "#facc15", "#064e3b", "#10b981", "#064e3b", "#064e3b"),
        KitColorPalette("Neon Magenta & Obsidian", "#ec4899", "#18181b", "#f43f5e", "#18181b", "#ec4899", "#ec4899", "#18181b"),
        KitColorPalette("Imperial Purple & Gold", "#8b5cf6", "#3b0764", "#facc15", "#3b0764", "#8b5cf6", "#3b0764", "#3b0764"),
        KitColorPalette("Royal Blue & Electric Cyan", "#2563eb", "#0f172a", "#38bdf8", "#0f172a", "#2563eb", "#2563eb", "#0f172a"),
        KitColorPalette("Crimson Fire & Charcoal", "#f97316", "#7f1d1d", "#ffffff", "#1c1917", "#f97316", "#f97316", "#1c1917"),
        KitColorPalette("Sky Blue & Deep Navy", "#0284c7", "#075985", "#38bdf8", "#075985", "#0284c7", "#0284c7", "#075985"),
        KitColorPalette("Classic All-White Test", "#f8fafc", "#cbd5e1", "#0f172a", "#f8fafc", "#f8fafc", "#0f172a", "#0f172a"),
        KitColorPalette("Retro 90s Desert Sand", "#d97706", "#78350f", "#fef3c7", "#78350f", "#d97706", "#78350f", "#78350f")
    )

    val JERSEY_COLOR_SWATCHES: List<String> = listOf(
        "#0d9488", "#f59e0b", "#dc2626", "#f8fafc", "#15803d",
        "#a3e635", "#d97706", "#1e293b", "#2563eb", "#38bdf8",
        "#7c3aed", "#fbbf24", "#ea580c", "#18181b", "#334155",
        "#06b6d4", "#0f172a", "#ec4899", "#10b981", "#eab308"
    )

    val STUDIO_FORMAT_SEQUENCE: List<Format> = listOf(
        Format.T20, Format.T10, Format.ODI, Format.SHIELD, Format.WLT20
    )

    fun legacyPatternToPatternId(legacy: String?): String {
        return when ((legacy ?: "").lowercase(Locale.ROOT)) {
            "stripes" -> "broad_vertical"
            "sash" -> "diagonal_sash"
            "split" -> "half_and_half"
            "chevrons" -> "bold_chevron"
            "solid" -> "solid_classic"
            "hoops" -> "horizontal_hoops"
            "gradient" -> "vertical_gradient"
            "camo" -> "honeycomb_hex"
            "panels" -> "side_panels"
            else -> JERSEY_PATTERNS.firstOrNull { it.id == legacy }?.id ?: "broad_vertical"
        }
    }

    fun deriveClubInitials(name: String?, shortName: String?): String {
        if (!shortName.isNullOrBlank()) return shortName.trim().uppercase(Locale.ROOT).take(4)
        val clean = (name ?: "XI").trim()
        val words = clean.split(Regex("\\s+")).filter { it.isNotEmpty() }
        return when {
            words.size >= 3 -> "${words[0][0]}${words[1][0]}${words[2][0]}".uppercase(Locale.ROOT)
            words.size == 2 -> "${words[0][0]}${words[1].take(2)}".uppercase(Locale.ROOT)
            else -> clean.take(3).uppercase(Locale.ROOT)
        }
    }

    fun getBrandById(brandId: String?): JerseyBrandDef =
        JERSEY_BRANDS.firstOrNull { it.id == brandId } ?: JERSEY_BRANDS.first()

    fun getPatternById(patternId: String?): JerseyPatternDef =
        JERSEY_PATTERNS.firstOrNull { it.id == patternId }
            ?: JERSEY_PATTERNS.firstOrNull { it.id == legacyPatternToPatternId(patternId) }
            ?: JERSEY_PATTERNS.first()

    private fun parseHexRgb(hex: String): Triple<Int, Int, Int> {
        val clean = hex.removePrefix("#").trim()
        return when (clean.length) {
            3 -> Triple(
                "${clean[0]}${clean[0]}".toIntOrNull(16) ?: 13,
                "${clean[1]}${clean[1]}".toIntOrNull(16) ?: 148,
                "${clean[2]}${clean[2]}".toIntOrNull(16) ?: 136
            )
            6 -> Triple(
                clean.substring(0, 2).toIntOrNull(16) ?: 13,
                clean.substring(2, 4).toIntOrNull(16) ?: 148,
                clean.substring(4, 6).toIntOrNull(16) ?: 136
            )
            else -> Triple(13, 148, 136)
        }
    }

    fun getColorLuminance(hex: String): Double {
        val (r, g, b) = parseHexRgb(hex)
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
    }

    fun getColorDistance(hexA: String, hexB: String): Double {
        val (r1, g1, b1) = parseHexRgb(hexA)
        val (r2, g2, b2) = parseHexRgb(hexB)
        val rMean = (r1 + r2) / 2.0
        val dr = (r1 - r2).toDouble()
        val dg = (g1 - g2).toDouble()
        val db = (b1 - b2).toDouble()
        return sqrt((2 + rMean / 256.0) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256.0) * db * db)
    }

    fun getSponsorInkColor(kit: TeamKit): String = when (kit.sponsorColor) {
        "light" -> "#FFFFFF"
        "dark" -> "#0F172A"
        "gold" -> "#FDE047"
        else -> if (kit.sponsorColor?.startsWith("#") == true) {
            kit.sponsorColor
        } else if (getColorLuminance(kit.primaryColor) > 0.56) "#0F172A" else "#FFFFFF"
    }

    fun normalizeToRichKit(kit: TeamKit?, team: Team?): TeamKit {
        val prim = kit?.primaryColor ?: team?.primaryColor ?: "#0d9488"
        val sec = kit?.secondaryColor ?: team?.secondaryColor ?: "#064e3b"
        val acc = kit?.accentColor ?: "#f59e0b"
        val patternId = if (!kit?.patternId.isNullOrBlank()) {
            getPatternById(kit?.patternId).id
        } else {
            legacyPatternToPatternId(kit?.pattern)
        }
        return (kit ?: TeamKit(
            primaryColor = prim,
            secondaryColor = sec,
            accentColor = acc,
            trousersColor = sec,
            padsColor = prim,
            helmetColor = sec,
            capColor = sec
        )).copy(
            patternId = patternId,
            brandId = kit?.brandId ?: JERSEY_BRANDS.first().id,
            clubInitials = kit?.clubInitials ?: deriveClubInitials(team?.name, team?.shortName),
            sponsorText = kit?.sponsorText ?: "SIKE SPORTS GROUP",
            collarColor = kit?.collarColor ?: sec,
            sleeveColor = kit?.sleeveColor ?: prim,
            patternColor = kit?.patternColor ?: sec
        )
    }

    fun invertKitForAway(home: TeamKit, team: Team?): TeamKit {
        val isDarkHome = getColorLuminance(home.primaryColor) < 0.5
        val awayPrimary = if (isDarkHome) "#F8FAFC" else "#0F172A"
        val awaySecondary = home.primaryColor
        val awayInk = if (isDarkHome) "dark" else "light"
        return normalizeToRichKit(
            home.copy(
                primaryColor = awayPrimary,
                secondaryColor = awaySecondary,
                patternColor = awaySecondary,
                trousersColor = if (isDarkHome) "#E2E8F0" else "#0F172A",
                padsColor = awayPrimary,
                helmetColor = awaySecondary,
                capColor = awaySecondary,
                collarColor = awaySecondary,
                sleeveColor = awayPrimary,
                jerseyNumberColor = if (isDarkHome) "#0F172A" else "#FFFFFF",
                sponsorColor = awayInk
            ),
            team
        )
    }

    fun randomizeRichKit(team: Team?, seed: Long = System.nanoTime()): TeamKit {
        val rng = Random(seed)
        val palette = CRICKET_COLOR_PALETTES.random(rng)
        val pattern = JERSEY_PATTERNS.random(rng)
        val brand = JERSEY_BRANDS.random(rng)
        val collar = JerseyCollarStyle.entries.random(rng)
        val numberColor = if (getColorLuminance(palette.primary) > 0.58) "#0F172A" else "#FFFFFF"
        return TeamKit(
            primaryColor = palette.primary,
            secondaryColor = palette.secondary,
            accentColor = palette.accent,
            trousersColor = palette.pants,
            padsColor = palette.pads,
            helmetColor = palette.helmet,
            capColor = palette.cap,
            pattern = pattern.id,
            patternId = pattern.id,
            patternColor = palette.secondary,
            collarColor = palette.accent,
            sleeveColor = palette.primary,
            jerseyNumberColor = numberColor,
            brandId = brand.id,
            sponsorText = brand.name,
            sponsorColor = if (getColorLuminance(palette.primary) > 0.58) "dark" else "light",
            collarStyle = collar,
            clubInitials = deriveClubInitials(team?.name, team?.shortName)
        )
    }

    fun getTeamFormatKit(team: Team?, format: Format, slot: String = "homeKit"): TeamKit {
        val pair = team?.kitsByFormat?.get(format)
        if (pair != null) {
            return normalizeToRichKit(if (slot == "awayKit") pair.awayKit else pair.homeKit, team)
        }
        val base = normalizeToRichKit(team?.kit ?: InitialData.LEAGUE_TEAM_KITS[team?.id], team)
        return if (slot == "awayKit") invertKitForAway(base, team) else base
    }
}
