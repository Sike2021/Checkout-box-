package com.example.data

import com.example.model.Format

data class FielderPosition(
    val id: String,
    val name: String,
    val label: String,
    val x: Float,
    val y: Float,
    val isDeep: Boolean,
    val side: String // "off", "leg", "straight"
)

data class FieldPreset(
    val id: String,
    val name: String,
    val shortLabel: String,
    val category: String,
    val description: String,
    val tag: String,
    val deepCount: Int,
    val ringCount: Int,
    val recommendedBowlerType: String = "all",
    val recommendedLength: String = "good",
    val recommendedLine: String = "middle",
    val fielders: List<FielderPosition>
)

data class MatchFieldRestrictions(
    val isTest: Boolean,
    val isPowerplay: Boolean,
    val isDeath: Boolean,
    val maxDeepFielders: Int,
    val ruleDescription: String,
    val phaseName: String
)

object FieldingPresets {
    val ALL: List<FieldPreset> = listOf(
        FieldPreset(
            id = "test_attacking",
            name = "Test Slips Cordon (Very Attacking)",
            shortLabel = "Test Slips",
            category = "very_attacking",
            description = "Aggressive catching ring with 3 slips, gully, silly point & short leg. Maximum wicket taking pressure.",
            tag = "WICKET TRAP",
            deepCount = 1,
            ringCount = 8,
            recommendedBowlerType = "pace",
            recommendedLength = "good",
            recommendedLine = "off",
            fielders = listOf(
                FielderPosition("slip1", "1st Slip", "1st Slip", 215f, 242f, false, "off"),
                FielderPosition("slip2", "2nd Slip", "2nd Slip", 226f, 246f, false, "off"),
                FielderPosition("slip3", "3rd Slip", "3rd Slip", 238f, 250f, false, "off"),
                FielderPosition("gully", "Gully", "Gully", 245f, 230f, false, "off"),
                FielderPosition("silly_point", "Silly Point", "Silly Point", 216f, 215f, false, "off"),
                FielderPosition("short_leg", "Short Leg", "Short Leg", 184f, 215f, false, "leg"),
                FielderPosition("mid_off", "Mid-Off", "Mid-Off", 235f, 155f, false, "off"),
                FielderPosition("mid_on", "Mid-On", "Mid-On", 165f, 155f, false, "leg"),
                FielderPosition("fine_leg", "Deep Fine Leg", "Deep Fine", 110f, 310f, true, "leg")
            )
        ),
        FieldPreset(
            id = "pp_attacking",
            name = "Powerplay Attacking (Ring of Fire)",
            shortLabel = "PP Attack",
            category = "powerplay_attacking",
            description = "Dense 7-man 30-yard ring cutting off powerplay boundaries & aerial drives with 2 deep catchers.",
            tag = "POWERPLAY",
            deepCount = 2,
            ringCount = 7,
            recommendedBowlerType = "pace",
            recommendedLength = "full",
            recommendedLine = "off",
            fielders = listOf(
                FielderPosition("slip1", "1st Slip", "Slip", 218f, 244f, false, "off"),
                FielderPosition("point", "Backward Point", "Pt", 255f, 215f, false, "off"),
                FielderPosition("cover_point", "Cover-Point", "Cov-Pt", 245f, 185f, false, "off"),
                FielderPosition("extra_cover", "Extra Cover", "Ex Cover", 232f, 160f, false, "off"),
                FielderPosition("mid_off", "Mid-Off", "Mid-Off", 220f, 145f, false, "off"),
                FielderPosition("mid_on", "Mid-On", "Mid-On", 180f, 145f, false, "leg"),
                FielderPosition("mid_wicket", "Short Mid-Wkt", "Mid-Wkt", 155f, 185f, false, "leg"),
                FielderPosition("deep_third_man", "Deep Third Man", "3rd Man", 295f, 295f, true, "off"),
                FielderPosition("deep_fine_leg", "Deep Fine Leg", "Fine Leg", 105f, 295f, true, "leg")
            )
        ),
        FieldPreset(
            id = "pp_defensive",
            name = "Powerplay Defensive (Deep Contain)",
            shortLabel = "PP Defend",
            category = "powerplay_defensive",
            description = "Protects the two major powerplay hitting zones (Deep Midwicket & Deep Cover) to halt early onslaughts.",
            tag = "CONTAINMENT",
            deepCount = 2,
            ringCount = 7,
            recommendedBowlerType = "all",
            recommendedLength = "good",
            recommendedLine = "middle",
            fielders = listOf(
                FielderPosition("deep_cover", "Deep Extra Cover", "Deep Cov", 310f, 120f, true, "off"),
                FielderPosition("deep_mid_wicket", "Deep Mid-Wicket", "Deep MidWkt", 90f, 130f, true, "leg"),
                FielderPosition("point", "Backward Point", "Pt", 255f, 215f, false, "off"),
                FielderPosition("short_cover", "Cover", "Cover", 235f, 175f, false, "off"),
                FielderPosition("mid_off", "Mid-Off", "Mid-Off", 220f, 150f, false, "off"),
                FielderPosition("mid_on", "Mid-On", "Mid-On", 180f, 150f, false, "leg"),
                FielderPosition("square_leg", "Square Leg", "Sq Leg", 145f, 215f, false, "leg"),
                FielderPosition("short_third_man", "Short Third Man", "3rd Man", 245f, 250f, false, "off"),
                FielderPosition("short_fine", "Short Fine Leg", "Fine Leg", 155f, 250f, false, "leg")
            )
        ),
        FieldPreset(
            id = "normal_balanced",
            name = "Standard Balanced (Middle Overs)",
            shortLabel = "Balanced",
            category = "normal",
            description = "Classic 4-deep, 5-ring setup balancing boundary protection with tight single prevention in middle overs.",
            tag = "BALANCED",
            deepCount = 4,
            ringCount = 5,
            recommendedBowlerType = "all",
            recommendedLength = "good",
            recommendedLine = "middle",
            fielders = listOf(
                FielderPosition("deep_cover", "Deep Cover Point", "Deep Cov", 315f, 150f, true, "off"),
                FielderPosition("long_off", "Long-Off", "Long-Off", 260f, 70f, true, "off"),
                FielderPosition("long_on", "Long-On", "Long-On", 140f, 70f, true, "leg"),
                FielderPosition("deep_mid_wicket", "Deep Mid-Wicket", "Deep MidWkt", 80f, 160f, true, "leg"),
                FielderPosition("point", "Backward Point", "Pt", 250f, 215f, false, "off"),
                FielderPosition("cover", "Extra Cover", "Cover", 235f, 175f, false, "off"),
                FielderPosition("mid_wicket", "Short Mid-Wkt", "Mid-Wkt", 160f, 180f, false, "leg"),
                FielderPosition("square_leg", "Square Leg", "Sq Leg", 145f, 220f, false, "leg"),
                FielderPosition("short_third_man", "Short Third Man", "3rd Man", 245f, 250f, false, "off")
            )
        ),
        FieldPreset(
            id = "death_yorker",
            name = "Death Overs (Yorker Defense Wall)",
            shortLabel = "Death Wall",
            category = "defensive",
            description = "Maximum 5 outfield sweepers protecting straight boundaries and cow corner against death slogs & yorker digs.",
            tag = "DEATH OVERS",
            deepCount = 5,
            ringCount = 4,
            recommendedBowlerType = "pace",
            recommendedLength = "yorker",
            recommendedLine = "middle",
            fielders = listOf(
                FielderPosition("deep_point", "Deep Backward Point", "Deep Pt", 330f, 210f, true, "off"),
                FielderPosition("long_off", "Long-Off Straight", "Long-Off", 250f, 65f, true, "off"),
                FielderPosition("long_on", "Long-On Straight", "Long-On", 150f, 65f, true, "leg"),
                FielderPosition("deep_mid_wicket", "Deep Mid-Wicket (Cow Corner)", "Cow Corner", 80f, 150f, true, "leg"),
                FielderPosition("deep_square_leg", "Deep Square Leg", "Deep Sq", 75f, 225f, true, "leg"),
                FielderPosition("cover_ring", "Extra Cover Ring", "Cover", 235f, 175f, false, "off"),
                FielderPosition("short_third_man", "Short Third Man", "3rd Man", 250f, 250f, false, "off"),
                FielderPosition("mid_wicket_ring", "Mid-Wicket Ring", "Mid-Wkt", 160f, 180f, false, "leg"),
                FielderPosition("short_fine", "Short Fine Leg", "Fine Leg", 150f, 250f, false, "leg")
            )
        ),
        FieldPreset(
            id = "offside_trap",
            name = "Off-Side Corridor Trap",
            shortLabel = "Off-Trap",
            category = "offside_trap",
            description = "Heavily stacked off-side field (slips, gully, cover-point, deep cover) punishing 4th stump driving errors.",
            tag = "OUTSIDE OFF",
            deepCount = 3,
            ringCount = 6,
            recommendedBowlerType = "pace",
            recommendedLength = "good",
            recommendedLine = "off",
            fielders = listOf(
                FielderPosition("slip1", "1st Slip", "1st Slip", 218f, 245f, false, "off"),
                FielderPosition("slip2", "2nd Slip", "2nd Slip", 230f, 248f, false, "off"),
                FielderPosition("gully", "Gully", "Gully", 248f, 232f, false, "off"),
                FielderPosition("backward_point", "Backward Point", "Pt", 258f, 205f, false, "off"),
                FielderPosition("cover", "Extra Cover", "Cover", 238f, 165f, false, "off"),
                FielderPosition("deep_cover", "Deep Extra Cover", "Deep Cov", 325f, 135f, true, "off"),
                FielderPosition("deep_third_man", "Deep Third Man", "3rd Man", 295f, 295f, true, "off"),
                FielderPosition("long_off", "Long-Off", "Long-Off", 260f, 70f, true, "off"),
                FielderPosition("mid_on", "Mid-On", "Mid-On", 170f, 155f, false, "leg")
            )
        ),
        FieldPreset(
            id = "legside_trap",
            name = "Bouncer & Bodyline Hook Trap",
            shortLabel = "Bouncer Trap",
            category = "legside_trap",
            description = "Stacked leg side with short leg, leg slip & deep boundary catchers for pull and hook miscues.",
            tag = "SHORT PITCH",
            deepCount = 4,
            ringCount = 5,
            recommendedBowlerType = "pace",
            recommendedLength = "short",
            recommendedLine = "leg",
            fielders = listOf(
                FielderPosition("short_leg", "Forward Short Leg", "Short Leg", 182f, 215f, false, "leg"),
                FielderPosition("leg_slip", "Leg Slip", "Leg Slip", 182f, 245f, false, "leg"),
                FielderPosition("square_leg", "Square Leg Ring", "Sq Leg", 145f, 215f, false, "leg"),
                FielderPosition("mid_wicket", "Short Mid-Wicket", "Mid-Wkt", 160f, 175f, false, "leg"),
                FielderPosition("mid_off", "Mid-Off Ring", "Mid-Off", 230f, 155f, false, "off"),
                FielderPosition("deep_square_leg", "Deep Backward Square Leg", "Deep Sq", 75f, 245f, true, "leg"),
                FielderPosition("deep_fine_leg", "Deep Fine Leg", "Fine Leg", 110f, 310f, true, "leg"),
                FielderPosition("deep_mid_wicket", "Deep Mid-Wicket", "Deep MidWkt", 80f, 155f, true, "leg"),
                FielderPosition("long_on", "Long-On Boundary", "Long-On", 140f, 70f, true, "leg")
            )
        ),
        FieldPreset(
            id = "spin_web",
            name = "Spin Web (Bat-Pad & Catching Circle)",
            shortLabel = "Spin Web",
            category = "spin_web",
            description = "Close-in bat-pad fielders with silly point and slip designed to capture turning edges and bat-pad pops.",
            tag = "SPIN ATTACK",
            deepCount = 3,
            ringCount = 6,
            recommendedBowlerType = "spin",
            recommendedLength = "good",
            recommendedLine = "middle",
            fielders = listOf(
                FielderPosition("slip1", "Slip", "Slip", 218f, 244f, false, "off"),
                FielderPosition("silly_point", "Silly Point", "Silly Pt", 216f, 215f, false, "off"),
                FielderPosition("short_leg", "Bat-Pad Short Leg", "Bat-Pad", 184f, 215f, false, "leg"),
                FielderPosition("cover", "Short Cover", "Cover", 240f, 175f, false, "off"),
                FielderPosition("mid_wicket", "Short Mid-Wicket", "Mid-Wkt", 160f, 175f, false, "leg"),
                FielderPosition("point", "Backward Point", "Pt", 250f, 215f, false, "off"),
                FielderPosition("deep_mid_wicket", "Deep Mid-Wicket", "Deep MidWkt", 80f, 155f, true, "leg"),
                FielderPosition("long_off", "Long-Off", "Long-Off", 260f, 70f, true, "off"),
                FielderPosition("long_on", "Long-On", "Long-On", 140f, 70f, true, "leg")
            )
        ),
        FieldPreset(
            id = "boundary_lockdown",
            name = "Boundary Lockdown (Outer Ring)",
            shortLabel = "Lockdown",
            category = "boundary_lockdown",
            description = "Complete perimeter cordon with 5 deep sweepers stopping all boundary angles against aggressive batters.",
            tag = "OUTFIELD SWEEP",
            deepCount = 5,
            ringCount = 4,
            recommendedBowlerType = "all",
            recommendedLength = "good",
            recommendedLine = "off",
            fielders = listOf(
                FielderPosition("deep_third_man", "Deep Third Man", "3rd Man", 295f, 295f, true, "off"),
                FielderPosition("deep_point", "Deep Point", "Deep Pt", 335f, 200f, true, "off"),
                FielderPosition("deep_cover", "Deep Cover", "Deep Cov", 320f, 130f, true, "off"),
                FielderPosition("long_off", "Long-Off", "Long-Off", 260f, 65f, true, "off"),
                FielderPosition("deep_mid_wicket", "Deep Mid-Wicket", "Deep MidWkt", 80f, 150f, true, "leg"),
                FielderPosition("mid_off_ring", "Mid-Off", "Mid-Off", 225f, 150f, false, "off"),
                FielderPosition("mid_on_ring", "Mid-On", "Mid-On", 175f, 150f, false, "leg"),
                FielderPosition("mid_wicket_ring", "Short Mid-Wkt", "Mid-Wkt", 160f, 185f, false, "leg"),
                FielderPosition("point_ring", "Backward Point", "Pt", 248f, 215f, false, "off")
            )
        ),
        FieldPreset(
            id = "singles_squeeze",
            name = "Singles Squeeze (Pressure Clamp)",
            shortLabel = "Squeeze",
            category = "singles_squeeze",
            description = "Smothering 7-fielder 30-yard ring cutting off every strike rotation and single to build immense dot ball pressure.",
            tag = "DOT PRESSURE",
            deepCount = 2,
            ringCount = 7,
            recommendedBowlerType = "all",
            recommendedLength = "good",
            recommendedLine = "middle",
            fielders = listOf(
                FielderPosition("point", "Backward Point", "Pt", 252f, 215f, false, "off"),
                FielderPosition("cover_point", "Cover Point", "Cov-Pt", 245f, 185f, false, "off"),
                FielderPosition("extra_cover", "Extra Cover", "Ex Cov", 232f, 160f, false, "off"),
                FielderPosition("mid_off", "Mid-Off Tight", "Mid-Off", 218f, 145f, false, "off"),
                FielderPosition("mid_on", "Mid-On Tight", "Mid-On", 182f, 145f, false, "leg"),
                FielderPosition("short_mid_wicket", "Short Mid-Wkt", "Mid-Wkt", 155f, 185f, false, "leg"),
                FielderPosition("square_leg", "Square Leg Ring", "Sq Leg", 145f, 215f, false, "leg"),
                FielderPosition("deep_mid_wicket", "Deep Mid-Wicket", "Deep MidWkt", 80f, 155f, true, "leg"),
                FielderPosition("long_off", "Long-Off", "Long-Off", 260f, 70f, true, "off")
            )
        )
    )

    fun getMatchFieldRestrictions(format: Format, ballsBowled: Int = 0): MatchFieldRestrictions {
        return when (format) {
            Format.SHIELD -> MatchFieldRestrictions(
                isTest = true,
                isPowerplay = false,
                isDeath = false,
                maxDeepFielders = 9,
                ruleDescription = "Unrestricted field (Test Match - No fielding restrictions lock)",
                phaseName = "TEST MATCH - UNRESTRICTED"
            )
            Format.T10 -> {
                val isPP = ballsBowled < 12
                val isDeath = ballsBowled >= 48
                MatchFieldRestrictions(
                    isTest = false,
                    isPowerplay = isPP,
                    isDeath = isDeath,
                    maxDeepFielders = if (isPP) 2 else 5,
                    ruleDescription = if (isPP) "Mandatory Powerplay (Overs 1-2): Max 2 fielders outside 30-yd ring" else "Non-Powerplay: Max 5 fielders outside ring",
                    phaseName = if (isPP) "MANDATORY POWERPLAY (MAX 2 OUTSIDE)" else if (isDeath) "DEATH OVERS (MAX 5 OUTSIDE)" else "MIDDLE OVERS (MAX 5 OUTSIDE)"
                )
            }
            Format.T20, Format.WLT20 -> {
                val isPP = ballsBowled < 36
                val isDeath = ballsBowled >= 96
                MatchFieldRestrictions(
                    isTest = false,
                    isPowerplay = isPP,
                    isDeath = isDeath,
                    maxDeepFielders = if (isPP) 2 else 5,
                    ruleDescription = if (isPP) "Mandatory Powerplay (Overs 1-6): Max 2 fielders outside 30-yd ring" else "Non-Powerplay: Max 5 fielders outside ring",
                    phaseName = if (isPP) "MANDATORY POWERPLAY (MAX 2 OUTSIDE)" else if (isDeath) "DEATH OVERS (MAX 5 OUTSIDE)" else "MIDDLE OVERS (MAX 5 OUTSIDE)"
                )
            }
            Format.ODI -> {
                val isPP = ballsBowled < 60
                val isDeath = ballsBowled >= 240
                MatchFieldRestrictions(
                    isTest = false,
                    isPowerplay = isPP,
                    isDeath = isDeath,
                    maxDeepFielders = if (isPP) 2 else if (isDeath) 5 else 4,
                    ruleDescription = when {
                        isPP -> "Mandatory Powerplay 1 (Overs 1-10): Max 2 fielders outside ring"
                        isDeath -> "Powerplay 3 (Overs 41-50): Max 5 fielders outside ring"
                        else -> "Powerplay 2 (Overs 11-40): Max 4 fielders outside ring"
                    },
                    phaseName = when {
                        isPP -> "POWERPLAY 1 (MAX 2 OUTSIDE)"
                        isDeath -> "POWERPLAY 3 / DEATH (MAX 5 OUTSIDE)"
                        else -> "POWERPLAY 2 (MAX 4 OUTSIDE)"
                    }
                )
            }
        }
    }

    fun isPresetValidForSituation(preset: FieldPreset, restrictions: MatchFieldRestrictions): Boolean =
        restrictions.isTest || preset.deepCount <= restrictions.maxDeepFielders

    fun getSmartFieldPreset(
        length: String,
        line: String,
        isSpinBowler: Boolean,
        format: Format,
        ballsBowled: Int
    ): FieldPreset {
        val restrictions = getMatchFieldRestrictions(format, ballsBowled)
        val find = { id: String -> ALL.firstOrNull { it.id == id } ?: ALL.first() }
        if (restrictions.isTest) {
            return when {
                isSpinBowler -> find("spin_web")
                length == "short" || line == "leg" -> find("legside_trap")
                line == "off" -> find("offside_trap")
                else -> find("test_attacking")
            }
        }
        if (restrictions.isPowerplay) {
            return if (line == "off" || length == "full") find("pp_attacking") else find("pp_defensive")
        }
        if (restrictions.isDeath || length == "yorker") return find("death_yorker")
        if (isSpinBowler) return find("spin_web")
        if (length == "short" || line == "leg") return find("legside_trap")
        if (line == "off") return find("offside_trap")
        return find("normal_balanced")
    }
}
