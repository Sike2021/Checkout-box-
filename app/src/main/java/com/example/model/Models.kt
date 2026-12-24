package com.example.model

enum class Format(val displayName: String, val shortLabel: String, val overs: Int) {
    T10("The 6ixty", "T10", 10),
    T20("Premier T20 League", "T20", 20),
    ODI("Premier One-Day Cup", "ODI", 50),
    SHIELD("Premier First-Class Shield", "FC", 90),
    WLT20("World League T20", "WLT20", 20)
}

enum class PlayerRole(val code: String, val label: String) {
    BATSMAN("BT", "Batsman"),
    WICKET_KEEPER("WK", "Wicket-Keeper"),
    ALL_ROUNDER("AR", "All-Rounder"),
    SPIN_BOWLER("SB", "Spin Bowler"),
    FAST_BOWLER("BL", "Fast Bowler")
}

enum class BattingStyle(val code: String) {
    AGGRESSIVE("A"),
    DEFENSIVE("D"),
    NORMAL("N"),
    NA("NA")
}

enum class Strategy {
    DEFENSIVE,
    BALANCED,
    ATTACKING
}

enum class AppState {
    MAIN_MENU,
    TEAM_SELECTION,
    AUCTION,
    CAREER_HUB
}

enum class CareerScreen {
    DASHBOARD,
    LEAGUES,
    LINEUPS,
    EDITOR,
    NEWS,
    STATS,
    SETTINGS,
    PLAYER_PROFILE,
    MATCH_RESULT,
    FORWARD_RESULTS,
    AWARDS_RECORDS,
    TRANSFERS,
    END_OF_FORMAT,
    COMPARISON,
    SCHEDULE,
    LIVE_MATCH,
    SPONSOR_ROOM,
    CUSTOMIZATION,
    SELECT_PLAYER_FOR_COMPARISON_SLOT_1,
    SELECT_PLAYER_FOR_COMPARISON_SLOT_2,
    AUCTION_ROOM,
    RETENTION,
    PLAYER_DATABASE,
    SIGNIFY_AI,
    SIKE_SHARE,
    CHAMPIONS_LEAGUE,
    WORLD_LEAGUE,
    SEASON_TRANSITION,
    SHOT_SELECTION
}

enum class BowlingSubType(val code: String) {
    LS("ls"),
    OS("os"),
    LALS("lals"),
    LAOS("laos"),
    LAC("lac"),
    MV("mv"),
    FB("fb"),
    FBS("fbs"),
    M("m"),
    NONE("none")
}

enum class JerseyCollarStyle {
    VNECK,
    POLO,
    CREW,
    MANDARIN
}

data class PhaseBattingSplit(
    val runs: Int = 0,
    val balls: Int = 0,
    val dismissals: Int = 0
)

data class PhaseBowlingSplit(
    val wickets: Int = 0,
    val runsConceded: Int = 0,
    val ballsBowled: Int = 0
)

data class PhaseBattingStats(
    val pp: PhaseBattingSplit = PhaseBattingSplit(),
    val mo: PhaseBattingSplit = PhaseBattingSplit(),
    val doOver: PhaseBattingSplit = PhaseBattingSplit()
)

data class PhaseBowlingStats(
    val pp: PhaseBowlingSplit = PhaseBowlingSplit(),
    val mo: PhaseBowlingSplit = PhaseBowlingSplit(),
    val doOver: PhaseBowlingSplit = PhaseBowlingSplit()
)

data class PhaseStats(
    val batting: PhaseBattingStats = PhaseBattingStats(),
    val bowling: PhaseBowlingStats = PhaseBowlingStats()
)

data class PositionStat(
    val innings: Int = 0,
    val runs: Int = 0,
    val balls: Int = 0,
    val dismissals: Int = 0,
    val thirties: Int = 0,
    val fifties: Int = 0,
    val hundreds: Int = 0
)

data class PlayerStats(
    val matches: Int = 0,
    val inningsBatting: Int = 0,
    val inningsBowling: Int = 0,
    val runs: Int = 0,
    val highestScore: Int = 0,
    val average: Double = 0.0,
    val strikeRate: Double = 0.0,
    val ballsFaced: Int = 0,
    val dismissals: Int = 0,
    val hundreds: Int = 0,
    val fifties: Int = 0,
    val thirties: Int = 0,
    val fours: Int = 0,
    val sixes: Int = 0,
    val fastestFifty: Int = 0,
    val fastestHundred: Int = 0,
    val wickets: Int = 0,
    val economy: Double = 0.0,
    val bestBowling: String = "-",
    val bestBowlingWickets: Int = 0,
    val bestBowlingRuns: Int = 0,
    val bowlingAverage: Double = 0.0,
    val ballsBowled: Int = 0,
    val runsConceded: Int = 0,
    val threeWicketHauls: Int = 0,
    val fiveWicketHauls: Int = 0,
    val catches: Int = 0,
    val runOuts: Int = 0,
    val manOfTheMatchAwards: Int = 0,
    val phaseStats: PhaseStats = PhaseStats(),
    val positionStats: Map<Int, PositionStat> = (1..11).associateWith { PositionStat() }
)

data class PlayerInjury(
    val durationType: String,
    val durationValue: Int,
    val text: String
)

data class PlayerFaceAttributes(
    val skinTone: String? = null,
    val skinToneId: String? = null,
    val hairStyle: String = "short",
    val hairColor: String? = null,
    val beardStyle: String = "none",
    val eyeColor: String? = null,
    val expression: String = "focused",
    val headgear: String = "none",
    val presetId: String? = null
)

data class TeamKit(
    val primaryColor: String,
    val secondaryColor: String,
    val accentColor: String = "#FFFFFF",
    val trousersColor: String,
    val padsColor: String,
    val helmetColor: String,
    val capColor: String,
    val pattern: String = "solid",
    val jerseyNumberColor: String = "#FFFFFF",
    val collarColor: String? = null,
    val sleeveColor: String? = null,
    val patternColor: String? = null,
    val logoStyle: String? = null,
    val logoUrl: String? = null,
    val logoColor: String? = null,
    val sponsorText: String? = null,
    val sponsorLogoUrl: String? = null,
    val sponsorColor: String? = null,
    val collarStyle: JerseyCollarStyle = JerseyCollarStyle.VNECK,
    val clubInitials: String? = null,
    val patternId: String? = null,
    val brandId: String? = null
)

data class TeamFormatLineups(
    val lu1: List<String> = emptyList(),
    val lu2: List<String> = emptyList(),
    val lu3: List<String> = emptyList(),
    val active: String = "LU1"
)

data class FormatKitPair(
    val homeKit: TeamKit,
    val awayKit: TeamKit
)

data class Player(
    val id: String,
    val name: String,
    val age: Int,
    val nationality: String,
    val role: PlayerRole,
    val battingSkill: Int,
    val secondarySkill: Int,
    val style: BattingStyle = BattingStyle.NORMAL,
    val isOpener: Boolean = false,
    val isForeign: Boolean = false,
    val teamName: String? = null,
    val battingHand: String = "R",
    val bowlingHand: String = "R",
    val imageUri: String? = null,
    val faceAttributes: PlayerFaceAttributes = PlayerFaceAttributes(),
    val jerseyNumber: Int? = null,
    val stats: Map<Format, PlayerStats> = Format.entries.associateWith { PlayerStats() },
    val injury: PlayerInjury? = null,
    val badges: List<String> = emptyList(),
    val weaknesses: List<BowlingSubType> = emptyList(),
    val bowlingSubType: BowlingSubType = BowlingSubType.NONE,
    val isFinisher: Boolean = false,
    val isPowerHitter: Boolean = false,
    val isMiddleOrder: Boolean = false,
    val isPowerplayBowler: Boolean = false,
    val isDeathBowler: Boolean = false,
    val isEmerging: Boolean = false,
    val fitness: Int = 100,
    val basePrice: Double = 0.0,
    val contractPrice: Double = 0.0,
    val marketValue: Double = 0.0,
    val potential: Int = 75,
    val form: Int = 75,
    val happiness: Int = 75,
    val benchedMatches: Int = 0
)

data class Team(
    val id: String,
    val name: String,
    val shortName: String = "",
    val squad: List<Player> = emptyList(),
    val captains: Map<Format, String> = emptyMap(),
    val viceCaptains: Map<Format, String> = emptyMap(),
    val purse: Double = 200.0,
    val firstAidKits: Int = 1,
    val primaryColor: String = "#1E1B4B",
    val secondaryColor: String = "#BE185D",
    val kit: TeamKit? = null,
    val kitsByFormat: Map<Format, FormatKitPair> = emptyMap()
)

data class TeamData(
    val id: String,
    val name: String,
    val shortCode: String,
    val homeGround: String,
    val isYouthTeam: Boolean = false,
    val primaryColorHex: String,
    val secondaryColorHex: String,
    val accentColorHex: String,
    val kit: TeamKit
)

data class Ground(
    val name: String,
    val code: String,
    val pitch: String,
    val dimensions: String,
    val weather: String,
    val boundarySize: String,
    val outfieldSpeed: String,
    val capacity: Int
)

data class MatchFixture(
    val matchNumber: String,
    val teamA: String,
    val teamAId: String,
    val teamB: String,
    val teamBId: String,
    val date: String,
    val group: String
)

data class Standing(
    val teamId: String,
    val teamName: String,
    val played: Int = 0,
    val won: Int = 0,
    val lost: Int = 0,
    val drawn: Int = 0,
    val points: Int = 0,
    val netRunRate: Double = 0.0,
    val runsFor: Int = 0,
    val runsAgainst: Int = 0
)

data class SikeNetworkPartner(
    val id: String,
    val name: String,
    val role: String,
    val parentGroup: String,
    val shortBanner: String,
    val bgColorHex: String,
    val textColorHex: String
)

data class Sponsorship(
    val sponsorName: String,
    val tournamentName: String,
    val logoColorHex: String,
    val tvChannel: String
)

data class BrandPartner(
    val name: String,
    val role: String,
    val colorHex: String
)

data class TvChannel(
    val id: String,
    val name: String,
    val colorHex: String,
    val minPopularity: Int,
    val tier: String
)

data class NewsArticle(
    val id: String,
    val headline: String,
    val date: String,
    val excerpt: String,
    val content: String,
    val type: String
)

data class MigrationPhaseInfo(
    val phaseNumber: Int,
    val title: String,
    val summary: String,
    val fileCount: Int,
    val isComplete: Boolean
)
