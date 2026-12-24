package com.example.data

import com.example.model.BrandPartner
import com.example.model.Format
import com.example.model.Ground
import com.example.model.MigrationPhaseInfo
import com.example.model.NewsArticle
import com.example.model.SikeNetworkPartner
import com.example.model.Sponsorship
import com.example.model.TeamData
import com.example.model.TeamKit
import com.example.model.TvChannel

object GameConstants {
    const val GAME_VERSION = "26 Beta"
    const val STARTING_PURSE_CR = 200.0
    const val MAX_SQUAD_SIZE = 24
    const val MIN_SQUAD_SIZE = 11
    const val MAX_FOREIGN_PLAYERS = 9
    const val DRAFT_MIN_SQUAD_SIZE = 18
    const val DRAFT_SQUAD_SIZE = 24
    const val DRAFT_FOREIGN_PLAYERS = 9
    const val DRAFT_NATIONAL_PLAYERS = 15
    const val MAX_EMERGING_IN_SQUAD = 3
    const val MAX_EMERGING_IN_XI = 1
    const val EMERGING_BASE_PRICE_CR = 0.1
    const val MAX_TRANSFERS_PER_SEASON = 25
    const val MAX_RETAINED_NATIONAL_PLAYERS = 5
    const val MAX_RETAINED_FOREIGN_PLAYERS = 0
    const val MAX_RETAINED_TOTAL_PLAYERS = 5
}

object InitialData {
    val SIKE_SPONSOR_PARTNERS = listOf(
        SikeNetworkPartner(
            id = "sike-sports-group",
            name = "SIKE SPORTS GROUP",
            role = "Presenting Sponsor",
            parentGroup = "SIKE GROUP",
            shortBanner = "SIKE SPORTS GROUP · WHERE PASSION MEETS PERFORMANCE",
            bgColorHex = "#0F172A",
            textColorHex = "#FBBF24"
        ),
        SikeNetworkPartner(
            id = "signify-study",
            name = "SigNify Study",
            role = "Official Education Partner",
            parentGroup = "SIKE GROUP",
            shortBanner = "SIGNIFY STUDY · OFFICIAL EDUCATION PARTNER",
            bgColorHex = "#083344",
            textColorHex = "#38BDF8"
        ),
        SikeNetworkPartner(
            id = "sikes-gold-trading",
            name = "Sike's Gold Trading",
            role = "Financial Partner",
            parentGroup = "SIKE GROUP",
            shortBanner = "SIKE'S GOLD TRADING · FINANCIAL PARTNER",
            bgColorHex = "#451A03",
            textColorHex = "#FDE047"
        ),
        SikeNetworkPartner(
            id = "sikes-games",
            name = "Sike's Games",
            role = "Gaming Partner",
            parentGroup = "SIKE GROUP",
            shortBanner = "SIKE'S GAMES · GAMING PARTNER",
            bgColorHex = "#3B0764",
            textColorHex = "#E879F9"
        ),
        SikeNetworkPartner(
            id = "sike-teacher",
            name = "Private Tuition Center - Sike Teacher",
            role = "Education Partner",
            parentGroup = "SIKE GROUP",
            shortBanner = "PRIVATE TUITION CENTER · SIKE TEACHER",
            bgColorHex = "#064E3B",
            textColorHex = "#6EE7B7"
        ),
        SikeNetworkPartner(
            id = "sikandar-ali-studios",
            name = "Sikandar Ali Studios",
            role = "Creative Partner",
            parentGroup = "SIKE GROUP",
            shortBanner = "SIKANDAR ALI STUDIOS · CREATIVE PARTNER",
            bgColorHex = "#1E1B4B",
            textColorHex = "#F472B6"
        )
    )

    val BRANDS = listOf(
        BrandPartner("SIKE SPORTS GROUP", "Presenting Sponsor · SIKE GROUP", "#FBBF24"),
        BrandPartner("SigNify Study", "Official Education Partner · SIKE GROUP", "#22D3EE"),
        BrandPartner("Sike's Gold Trading", "Financial Partner · SIKE GROUP", "#FACC15"),
        BrandPartner("Sike's Games", "Gaming Partner · SIKE GROUP", "#E879F9"),
        BrandPartner("Sike Teacher", "Private Tuition Center · Education Partner", "#34D399"),
        BrandPartner("Sikandar Ali Studios", "Creative Partner · SIKE GROUP", "#F472B6"),
        BrandPartner("Sike's", "Apparel & Equipment · SIKE GROUP", "#EAB308"),
        BrandPartner("Signify", "Tech & Telemetry · SIKE GROUP", "#22D3EE"),
        BrandPartner("Malik", "Heritage Cricket Willow", "#DC2626"),
        BrandPartner("G.S", "Match Official Partner", "#22C55E")
    )

    val TV_CHANNELS = listOf(
        TvChannel("tv-prime", "PrimeCast Ultra", "#A855F7", 40, "Premium"),
        TvChannel("tv-roar", "Roar Sports", "#DC2626", 55, "Premium"),
        TvChannel("tv-now", "CricketNow HD", "#3B82F6", 30, "Standard"),
        TvChannel("tv-sig", "Signify TV", "#22D3EE", 50, "Premium")
    )

    val INITIAL_SPONSORSHIPS: Map<Format, Sponsorship> = mapOf(
        Format.T10 to Sponsorship("SIKE SPORTS GROUP", "The 6ixty 26", "#FBBF24", "CricketNow HD"),
        Format.T20 to Sponsorship("SIKE SPORTS GROUP", "Super Smash 26", "#FBBF24", "CricketNow HD"),
        Format.ODI to Sponsorship("SigNify Study", "Pro Cup 26", "#22D3EE", "Signify TV"),
        Format.SHIELD to Sponsorship("Sike's Gold Trading", "Shield 26", "#FACC15", "PrimeCast Ultra"),
        Format.WLT20 to Sponsorship("Sikandar Ali Studios", "World League 26", "#F472B6", "Signify TV")
    )

    val LEAGUE_TEAM_KITS: Map<String, TeamKit> = mapOf(
        "team1" to TeamKit("#F59E0B", "#1E293B", "#FFFFFF", "#1E293B", "#F59E0B", "#F59E0B", "#1E293B", "stripes", "#FFFFFF", "#1E293B"),
        "team2" to TeamKit("#10B981", "#064E3B", "#FACC15", "#064E3B", "#10B981", "#064E3B", "#064E3B", "sash", "#FFFFFF", "#FACC15"),
        "team3" to TeamKit("#EC4899", "#18181B", "#F43F5E", "#18181B", "#EC4899", "#EC4899", "#18181B", "chevrons", "#FFFFFF", "#18181B"),
        "team4" to TeamKit("#8B5CF6", "#4C1D95", "#FACC15", "#4C1D95", "#8B5CF6", "#4C1D95", "#4C1D95", "split", "#FACC15", "#FACC15"),
        "team5" to TeamKit("#2563EB", "#0F172A", "#38BDF8", "#0F172A", "#2563EB", "#2563EB", "#0F172A", "stripes", "#FFFFFF", "#38BDF8"),
        "team6" to TeamKit("#F97316", "#7F1D1D", "#FFFFFF", "#1C1917", "#F97316", "#F97316", "#1C1917", "chevrons", "#FFFFFF", "#7F1D1D"),
        "team7" to TeamKit("#334155", "#0284C7", "#38BDF8", "#0F172A", "#0284C7", "#334155", "#0F172A", "solid", "#FFFFFF", "#38BDF8"),
        "team8" to TeamKit("#D97706", "#991B1B", "#FEF08A", "#451A03", "#D97706", "#991B1B", "#991B1B", "stripes", "#FFFFFF", "#FEF08A")
    )

    val TEAMS: List<TeamData> = listOf(
        TeamData("team1", "Kings", "KNG", "KCG", false, "#F59E0B", "#1E293B", "#FEF08A", LEAGUE_TEAM_KITS.getValue("team1")),
        TeamData("team2", "Stars", "STR", "SG", false, "#10B981", "#064E3B", "#FACC15", LEAGUE_TEAM_KITS.getValue("team2")),
        TeamData("team3", "Sixers", "SIX", "TG", false, "#EC4899", "#18181B", "#F43F5E", LEAGUE_TEAM_KITS.getValue("team3")),
        TeamData("team4", "Gladiators", "GLD", "LWG", false, "#8B5CF6", "#4C1D95", "#FACC15", LEAGUE_TEAM_KITS.getValue("team4")),
        TeamData("team5", "Eagles", "EAG", "MCG", false, "#2563EB", "#0F172A", "#38BDF8", LEAGUE_TEAM_KITS.getValue("team5")),
        TeamData("team6", "Hawks", "HWK", "HGG", false, "#F97316", "#7F1D1D", "#FFFFFF", LEAGUE_TEAM_KITS.getValue("team6")),
        TeamData("team7", "Knights", "KNT", "HCG", false, "#334155", "#0284C7", "#38BDF8", LEAGUE_TEAM_KITS.getValue("team7")),
        TeamData("team8", "Lions", "LIO", "MCG", false, "#D97706", "#991B1B", "#FEF08A", LEAGUE_TEAM_KITS.getValue("team8"))
    )

    val GROUNDS: List<Ground> = listOf(
        Ground("Hose Cricket Ground", "HCG", "50m Action Track", "50m / 50m", "Sunny", "Small", "Lightning", 20000),
        Ground("Keenjhur Cricket Ground", "KCG", "Balanced Sporting Pitch", "70m / 68m", "Sunny", "Medium", "Fast", 25000),
        Ground("School Ground", "SG", "Dusty Spinner's Haven", "62m / 60m", "Dry", "Small", "Slow", 5000),
        Ground("Transformer Ground", "TG", "Green Top", "75m / 72m", "Overcast", "Large", "Medium", 12000),
        Ground("Lake Way Ground", "LWG", "Batting Paradise", "65m / 65m", "Sunny", "Small", "Lightning", 18000),
        Ground("Home Gate Ground", "HGG", "Dead Slow Track", "68m / 68m", "Humid", "Medium", "Slow", 8000),
        Ground("Mosque Cricket Ground", "MCG", "Cracked Worn Surface", "72m / 70m", "Dry", "Large", "Medium", 15000)
    )

    val PITCH_TYPES: List<String> = GROUNDS.map { it.pitch }

    val PRE_BUILT_SQUADS: Map<String, List<String>> = mapOf(
        "team1" to listOf("int-au-1", "int-au-2", "int-au-3", "int-au-7", "int-au-4", "int-au-5", "int-nz-1", "int-nz-2", "sb-1", "sb-2", "ar-12", "ar-11", "ar-1", "wk-1", "wk-2", "bl-1", "bl-2", "bt-1"),
        "team2" to listOf("int-nz-3", "int-nz-4", "int-nz-5", "int-au-6", "int-au-8", "int-au-9", "int-au-10", "int-wi-1", "sb-3", "sb-4", "ar-7", "ar-9", "ar-2", "wk-3", "wk-9", "bl-3", "bl-4", "bt-2"),
        "team3" to listOf("int-wi-2", "int-wi-3", "int-sl-1", "int-sl-2", "int-wi-4", "int-wi-5", "int-wi-6", "int-wi-7", "sb-5", "sb-6", "ar-3", "ar-13", "wk-4", "wk-6", "bl-5", "bl-6", "bt-3", "bt-8"),
        "team4" to listOf("int-sa-1", "int-sa-2", "int-en-1", "int-en-2", "int-sa-3", "int-sa-4", "int-sa-5", "int-sa-6", "sb-7", "sb-8", "ar-4", "ar-14", "wk-5", "wk-10", "bl-7", "bl-8", "bt-4", "bt-9"),
        "team5" to listOf("int-sl-3", "int-sl-4", "int-sl-5", "int-sl-6", "int-sl-7", "int-sl-8", "int-sl-9", "int-sl-10", "sb-9", "sb-10", "ar-5", "ar-15", "wk-7", "wk-12", "bl-9", "bl-10", "bt-5", "bt-6"),
        "team6" to listOf("int-sa-7", "int-sa-8", "int-sa-9", "int-sa-10", "int-sa-11", "int-sa-12", "int-sa-13", "int-sa-14", "sb-11", "sb-12", "ar-6", "ar-8", "wk-8", "wk-11", "bl-11", "bl-12", "bt-7", "bt-10"),
        "team7" to listOf("int-wi-8", "int-wi-9", "int-wi-10", "int-wi-11", "int-wi-12", "int-wi-13", "int-wi-14", "int-wi-15", "sb-13", "ar-10", "wk-13", "wk-14", "bl-13", "bl-14", "bl-15", "bl-16", "bt-11", "bt-12"),
        "team8" to listOf("int-sl-11", "int-sl-12", "int-sl-13", "int-sl-14", "int-sl-15", "int-sl-16", "int-sl-17", "int-en-3", "bt-16", "bt-17", "wk-15", "bl-17", "bl-18", "bl-19", "bl-20", "bt-13", "bt-14", "bt-15")
    )

    val INITIAL_NEWS: List<NewsArticle> = listOf(
        NewsArticle(
            id = "n1",
            headline = "Season Draft Concluded!",
            date = "28 Jun 2026",
            excerpt = "All 8 franchises complete their championship rosters.",
            content = "Teams drafted balanced squads combining international stars and domestic talents. The pre-season transfer window is now open.",
            type = "league"
        ),
        NewsArticle(
            id = "n2",
            headline = "Pre-Season Transfer Window Open",
            date = "29 Jun 2026",
            excerpt = "Teams may strengthen their rosters before the season opener.",
            content = "Franchises can expand their rosters up to the 24-player maximum before Match 1 gets underway.",
            type = "transfer"
        ),
        NewsArticle(
            id = "n3",
            headline = "Global Stars Touch Down",
            date = "30 Jun 2026",
            excerpt = "International talent ready for The 6ixty opener.",
            content = "With international stars across every roster, the competition across all formats will be fiercer than ever.",
            type = "league"
        )
    )

    val MIGRATION_PHASES: List<MigrationPhaseInfo> = listOf(
        MigrationPhaseInfo(1, "Foundation & Menus", "Theme, fonts, assets, icon, Main Menu, Team Selection", 8, true),
        MigrationPhaseInfo(2, "Full Data & Saves", "354 players, commentary, 10 field presets, schedules, JSON saves", 8, true),
        MigrationPhaseInfo(3, "Player Editor & Squad", "Photo picker, Face Studio, Jersey Editor, Lineups, Database, Profile, Compare", 11, true),
        MigrationPhaseInfo(4, "Career Hub & Settings", "CareerHub navigation, Dashboard, Settings", 4, true),
        MigrationPhaseInfo(5, "Auction & Market", "Auction Room, Retention, Direct Signing, Transfers, Sponsors", 8, true),
        MigrationPhaseInfo(6, "Simulation Engines", "Fast sim, career engines, stats, awards, rivalries, World League", 8, true),
        MigrationPhaseInfo(7, "League & Records UI", "Schedule, Standings, Stats, Awards, HoF, Season Transition", 9, true),
        MigrationPhaseInfo(8, "Live Match Engine", "Ball-by-ball engine, stadium canvas with sprites, DRS, overlays", 18, true),
        MigrationPhaseInfo(9, "Social & Press", "News, SikeShare, Press Conference, Floating Press Buddy", 5, true),
        MigrationPhaseInfo(10, "Final Polish (Offline)", "3D & 2D stadium views, Hawkeye DRS, Wagon Wheel, post-pick Direct Signing & Auction", 6, true)
    )

    fun getGroundByCode(code: String): Ground? = GROUNDS.firstOrNull { it.code.equals(code, ignoreCase = true) }
    fun getTeamById(id: String): TeamData? = TEAMS.firstOrNull { it.id == id }
}
