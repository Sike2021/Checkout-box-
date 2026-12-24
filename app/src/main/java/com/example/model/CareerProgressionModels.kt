package com.example.model

/**
 * Domain models for Phase 6: Simulation, Career Records, Season Evaluations,
 * Awards, Hall of Fame, Team of the Tournament, Skill Progression, Rivalries,
 * Season Transitions, and World League T20.
 */

// ---------------------------------------------------------------------------
// Match Simulation Models
// ---------------------------------------------------------------------------

data class MatchDismissal(
    val type: String = "not out", // bowled, caught, lbw, run out, stumped, hit wicket, not out
    val bowlerId: String? = null,
    val bowlerName: String? = null,
    val fielderId: String? = null,
    val fielderName: String? = null,
    val text: String = "not out"
)

data class BattingPerformance(
    val playerId: String,
    val playerName: String,
    val runs: Int = 0,
    val balls: Int = 0,
    val fours: Int = 0,
    val sixes: Int = 0,
    val isOut: Boolean = false,
    val dismissalText: String = "not out",
    val dismissal: MatchDismissal? = null,
    val battingPosition: Int = 1,
    val ppRuns: Int = 0,
    val ppBalls: Int = 0,
    val ppOuts: Int = 0,
    val moRuns: Int = 0,
    val moBalls: Int = 0,
    val moOuts: Int = 0,
    val doRuns: Int = 0,
    val doBalls: Int = 0,
    val doOuts: Int = 0
)

data class BowlingPerformance(
    val playerId: String,
    val playerName: String,
    val ballsBowled: Int = 0,
    val maidens: Int = 0,
    val runsConceded: Int = 0,
    val wickets: Int = 0,
    val wides: Int = 0,
    val noBalls: Int = 0,
    val ppBalls: Int = 0,
    val ppRuns: Int = 0,
    val ppWickets: Int = 0,
    val moBalls: Int = 0,
    val moRuns: Int = 0,
    val moWickets: Int = 0,
    val doBalls: Int = 0,
    val doRuns: Int = 0,
    val doWickets: Int = 0
)

data class Inning(
    val teamId: String,
    val teamName: String,
    val score: Int = 0,
    val wickets: Int = 0,
    val balls: Int = 0,
    val extras: Int = 0,
    val batting: List<BattingPerformance> = emptyList(),
    val bowling: List<BowlingPerformance> = emptyList(),
    val recentBalls: List<String> = emptyList(),
    val fallOfWickets: List<String> = emptyList(),
    val target: Int? = null,
    val dlsAdjusted: Boolean = false,
    val scheduledOvers: Int? = null
)

data class PlayerOfTheMatchInfo(
    val playerId: String,
    val playerName: String,
    val teamId: String,
    val teamName: String,
    val summary: String,
    val score: Double = 0.0
)

data class RainImpact(
    val status: String = "none", // none, reduced, abandoned
    val isRainAffected: Boolean = false,
    val oversPerInning: Int = 20,
    val originalOvers: Int = 20,
    val note: String? = null,
    val isReserveDay: Boolean = false
)

data class MatchResult(
    val matchNumber: String,
    val format: Format,
    val season: Int = 1,
    val teamAId: String,
    val teamAName: String,
    val teamBId: String,
    val teamBName: String,
    val innings: List<Inning> = emptyList(),
    val winnerId: String? = null,
    val winnerName: String? = null,
    val loserId: String? = null,
    val resultText: String = "",
    val summary: String = "",
    val groundName: String = "",
    val pitchType: String = "Balanced Sporting Pitch",
    val tossWinnerId: String? = null,
    val tossDecision: String? = null,
    val date: String = "",
    val group: String = "Round-Robin",
    val manOfTheMatch: PlayerOfTheMatchInfo? = null,
    val isSuperOver: Boolean = false,
    val superOverSummary: String? = null,
    val isAbandoned: Boolean = false,
    val rainAffected: Boolean = false,
    val rainNote: String? = null,
    val isWorldLeague: Boolean = false,
    val playerMatchScores: Map<String, Double> = emptyMap(),
    val timestampMillis: Long = System.currentTimeMillis()
)

// ---------------------------------------------------------------------------
// Records & Career History Models
// ---------------------------------------------------------------------------

data class TeamVsTeamFormatRecord(
    val played: Int = 0,
    val teamAWins: Int = 0,
    val teamBWins: Int = 0,
    val draws: Int = 0,
    val noResults: Int = 0,
    val highestScoreA: Int = 0,
    val highestScoreB: Int = 0,
    val lowestScoreA: Int = 9999,
    val lowestScoreB: Int = 9999
)

data class TeamVsTeamRecord(
    val teamAId: String,
    val teamBId: String,
    val teamAName: String = "",
    val teamBName: String = "",
    val formats: Map<String, TeamVsTeamFormatRecord> = emptyMap()
)

data class PlayerVsTeamFormatRecord(
    val matches: Int = 0,
    val inningsBat: Int = 0,
    val runs: Int = 0,
    val ballsFaced: Int = 0,
    val dismissals: Int = 0,
    val highestScore: Int = 0,
    val hundreds: Int = 0,
    val fifties: Int = 0,
    val fours: Int = 0,
    val sixes: Int = 0,
    val wickets: Int = 0,
    val runsConceded: Int = 0,
    val ballsBowled: Int = 0,
    val bestBowling: String = "-"
)

data class PlayerVsTeamRecord(
    val playerId: String,
    val opponentTeamId: String,
    val opponentTeamName: String = "",
    val formats: Map<String, PlayerVsTeamFormatRecord> = emptyMap()
)

data class BatterVsBowlerRecord(
    val batterId: String,
    val bowlerId: String,
    val runs: Int = 0,
    val balls: Int = 0,
    val dismissals: Int = 0,
    val fours: Int = 0,
    val sixes: Int = 0
)

data class MatchRecordsBundle(
    val teamVsTeam: Map<String, TeamVsTeamRecord> = emptyMap(),
    val playerVsTeam: Map<String, PlayerVsTeamRecord> = emptyMap(),
    val batterVsBowler: Map<String, BatterVsBowlerRecord> = emptyMap()
)

// ---------------------------------------------------------------------------
// Evaluations, Awards, Hall of Fame & Team of the Tournament
// ---------------------------------------------------------------------------

data class PlayerSeasonEvaluation(
    val playerId: String,
    val playerName: String,
    val role: PlayerRole,
    val overallScore: Int = 50,
    val battingScore: Int = 50,
    val bowlingScore: Int = 50,
    val fieldingScore: Int = 50,
    val grade: String = "B",
    val summary: String = "",
    val season: Int = 1,
    val format: String = "ALL"
)

data class SeasonAwardWinner(
    val playerId: String,
    val playerName: String,
    val teamId: String,
    val teamName: String,
    val valueLabel: String,
    val numericValue: Double = 0.0
)

data class SeasonAward(
    val season: Int,
    val format: Format,
    val championTeamId: String? = null,
    val championTeamName: String? = null,
    val runnerUpTeamId: String? = null,
    val runnerUpTeamName: String? = null,
    val orangeCap: SeasonAwardWinner? = null,
    val purpleCap: SeasonAwardWinner? = null,
    val powerHitter: SeasonAwardWinner? = null,
    val mvp: SeasonAwardWinner? = null
)

data class HallOfFameInductee(
    val category: String, // Best Batter, Best Bowler, Best All-Rounder, Best Foreign
    val playerId: String,
    val playerName: String,
    val teamId: String,
    val teamName: String,
    val nationality: String,
    val isForeign: Boolean,
    val role: PlayerRole,
    val statSummary: String,
    val impactScore: Double
)

data class SeasonHallOfFame(
    val season: Int,
    val format: Format,
    val inductees: List<HallOfFameInductee> = emptyList()
)

data class TeamOfTheSeasonPlayer(
    val playerId: String,
    val playerName: String,
    val teamId: String,
    val teamName: String,
    val role: PlayerRole,
    val slotLabel: String,
    val isForeign: Boolean,
    val isCaptain: Boolean = false,
    val isWicketKeeper: Boolean = false,
    val statLine: String = "",
    val impactScore: Double = 0.0
)

data class TeamOfTheTournament(
    val season: Int,
    val format: Format,
    val players: List<TeamOfTheSeasonPlayer> = emptyList(),
    val foreignCount: Int = 0
)

data class SeasonTeamsOfTournament(
    val season: Int,
    val byFormat: Map<String, TeamOfTheTournament> = emptyMap()
)

// ---------------------------------------------------------------------------
// Skill Progression & Season Transition Models
// ---------------------------------------------------------------------------

data class SkillProgressionReport(
    val playerId: String,
    val playerName: String,
    val teamName: String,
    val role: PlayerRole,
    val oldBattingSkill: Int,
    val newBattingSkill: Int,
    val oldSecondarySkill: Int,
    val newSecondarySkill: Int,
    val batDelta: Int,
    val bowlDelta: Int,
    val isEmergingBoost: Boolean = false,
    val reason: String
)

data class SkillProgressionSummary(
    val season: Int,
    val gained: List<SkillProgressionReport> = emptyList(),
    val declined: List<SkillProgressionReport> = emptyList(),
    val emergingBoosts: List<SkillProgressionReport> = emptyList()
)

data class EndSeasonPlayerEvaluation(
    val playerId: String,
    val playerName: String,
    val teamId: String,
    val teamName: String,
    val isForeign: Boolean,
    val tier: String, // EXCELLENT, AVERAGE, POOR
    val seasonScore: Double,
    val willingToRetain: Boolean,
    val refusalReason: String? = null
)

data class TeamRetentionReport(
    val teamId: String,
    val teamName: String,
    val retainedIds: List<String> = emptyList(),
    val releasedNationalIds: List<String> = emptyList(),
    val releasedForeignIds: List<String> = emptyList(),
    val purseBefore: Double = 0.0,
    val purseAfter: Double = 0.0
)

data class SeasonTransitionReport(
    val completedSeason: Int,
    val nextSeason: Int,
    val teamReports: List<TeamRetentionReport> = emptyList(),
    val nationalDraftPoolIds: List<String> = emptyList(),
    val foreignDraftPoolIds: List<String> = emptyList(),
    val skillSummary: SkillProgressionSummary? = null,
    val agedPlayersCount: Int = 0
)

// ---------------------------------------------------------------------------
// Rivalry & Fan Poll Models
// ---------------------------------------------------------------------------

data class RivalryInfo(
    val isRivalry: Boolean,
    val title: String,
    val tagline: String,
    val intensity: Int = 1 // 1..5
)

data class DuelMatchupStats(
    val batterId: String,
    val batterName: String,
    val bowlerId: String,
    val bowlerName: String,
    val h2hRuns: Int = 0,
    val h2hBalls: Int = 0,
    val h2hDismissals: Int = 0,
    val h2hStrikeRate: Double = 0.0,
    val batterVsTeamRuns: Int = 0,
    val bowlerVsTeamWickets: Int = 0,
    val tempoTag: String = "Powerplay Showdown",
    val hypeLine: String = ""
)

data class FanPollCandidate(
    val playerId: String,
    val playerName: String,
    val teamName: String,
    val roleLabel: String,
    val statTag: String,
    val votes: Int
)

// ---------------------------------------------------------------------------
// World League T20 Models
// ---------------------------------------------------------------------------

data class WorldLeagueCity(
    val id: String,
    val name: String,
    val shortName: String,
    val country: String,
    val group: String, // A, B, C, D
    val primaryColorHex: String,
    val secondaryColorHex: String,
    val groundName: String
)

data class WorldLeagueTeam(
    val id: String,
    val cityId: String,
    val name: String,
    val shortName: String,
    val country: String,
    val group: String,
    val primaryColorHex: String,
    val secondaryColorHex: String,
    val groundName: String,
    val playerIds: List<String> = emptyList(),
    val playingXIIds: List<String> = emptyList(),
    val captainId: String? = null,
    val wicketKeeperId: String? = null,
    val isUserControlled: Boolean = false
)

data class WorldLeagueMatch(
    val id: String,
    val matchNumber: String,
    val stage: String, // GROUP, QF, SF, FINAL
    val group: String, // A..D or KO
    val teamAId: String,
    val teamAName: String,
    val teamBId: String,
    val teamBName: String,
    val groundName: String,
    val winnerId: String? = null,
    val resultSummary: String? = null,
    val isCompleted: Boolean = false,
    val result: MatchResult? = null
)

data class WorldLeagueStanding(
    val teamId: String,
    val teamName: String,
    val group: String,
    val played: Int = 0,
    val won: Int = 0,
    val lost: Int = 0,
    val tied: Int = 0,
    val points: Int = 0,
    val runsFor: Int = 0,
    val oversForBalls: Int = 0,
    val runsAgainst: Int = 0,
    val oversAgainstBalls: Int = 0,
    val netRunRate: Double = 0.0
)

data class WorldLeagueAwards(
    val goldenBat: SeasonAwardWinner? = null,
    val goldenBall: SeasonAwardWinner? = null,
    val mvp: SeasonAwardWinner? = null
)

data class WorldLeagueState(
    val season: Int,
    val stage: String = "GROUP", // GROUP, QF, SF, FINAL, COMPLETED
    val userTeamId: String? = null,
    val teams: List<WorldLeagueTeam> = emptyList(),
    val matches: List<WorldLeagueMatch> = emptyList(),
    val standings: Map<String, List<WorldLeagueStanding>> = emptyMap(),
    val championTeamId: String? = null,
    val championTeamName: String? = null,
    val awards: WorldLeagueAwards? = null,
    val playerStats: Map<String, PlayerStats> = emptyMap(),
    val createdAtMillis: Long = System.currentTimeMillis()
)
