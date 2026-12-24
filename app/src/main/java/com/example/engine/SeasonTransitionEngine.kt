package com.example.engine

import com.example.data.CareerSaveData
import com.example.model.EndSeasonPlayerEvaluation
import com.example.model.Format
import com.example.model.NewsArticle
import com.example.model.Player
import com.example.model.SeasonTeamsOfTournament
import com.example.model.SeasonTransitionReport
import com.example.model.SkillProgressionReport
import com.example.model.SkillProgressionSummary
import com.example.model.Standing
import com.example.model.Team
import com.example.model.TeamRetentionReport
import kotlin.random.Random

/**
 * End-of-season squad evaluation, skill progression, aging, emerging boosts,
 * retention cap (max 5 willing nationals; all foreign players released to draft),
 * and full season transition into Season N+1.
 * Migrated from utils/career/seasonTransition.ts.
 */
object SeasonTransitionEngine {

    const val MAX_NATIONAL_RETENTIONS = 5

    fun evaluatePlayerForEndSeason(
        player: Player,
        team: Team,
        season: Int
    ): EndSeasonPlayerEvaluation {
        val eval = CareerEngines.calculatePlayerSeasonEvaluation(player, season, null)
        val tier = when {
            eval.overallScore >= 75 -> "EXCELLENT"
            eval.overallScore >= 52 -> "AVERAGE"
            else -> "POOR"
        }
        val (willing, reason) = CareerEngines.evaluateRetentionWillingness(player, team, eval.overallScore.toDouble())
        return EndSeasonPlayerEvaluation(
            playerId = player.id,
            playerName = player.name,
            teamId = team.id,
            teamName = team.name,
            isForeign = player.isForeign,
            tier = tier,
            seasonScore = eval.overallScore.toDouble(),
            willingToRetain = willing,
            refusalReason = reason
        )
    }

    /**
     * Applies dynamic 10-gain/10-loss skill progression, ages every player by +1,
     * grants emerging players a +1..+5 development boost, refreshes market prices,
     * retains up to 5 willing national players per franchise, and releases all foreign players.
     */
    fun executeEndSeasonSquadEvaluations(
        save: CareerSaveData,
        random: Random = Random.Default
    ): Triple<List<Team>, List<Player>, SeasonTransitionReport> {
        val (progressedPlayers, dynamicSummary) = AwardUtils.calculateDynamicSkillProgression(
            save.currentSeason, save.allPlayers, save.teams
        )
        val emergingReports = mutableListOf<SkillProgressionReport>()

        // Age players +1 and grant emerging players +1..+5 boost
        val agedPlayers = progressedPlayers.map { p ->
            val boost = if (p.isEmerging && p.age <= 24) random.nextInt(1, 6) else 0
            val newBat = (p.battingSkill + boost).coerceAtMost(99)
            val newSec = (p.secondarySkill + boost).coerceAtMost(99)
            if (boost > 0) {
                emergingReports.add(
                    SkillProgressionReport(
                        playerId = p.id,
                        playerName = p.name,
                        teamName = p.teamName.orEmpty(),
                        role = p.role,
                        oldBattingSkill = p.battingSkill,
                        newBattingSkill = newBat,
                        oldSecondarySkill = p.secondarySkill,
                        newSecondarySkill = newSec,
                        batDelta = newBat - p.battingSkill,
                        bowlDelta = newSec - p.secondarySkill,
                        isEmergingBoost = true,
                        reason = "Emerging talent development (+$boost)"
                    )
                )
            }
            p.copy(
                age = p.age + 1,
                battingSkill = newBat,
                secondarySkill = newSec,
                isEmerging = if (p.age + 1 >= 25) false else p.isEmerging,
                benchedMatches = 0,
                injury = null
            )
        }

        // Refresh market/base prices from updated OVR
        val marqueeIds = MarketRules.computeMarqueePlayerIds(agedPlayers)
        val repricedById = agedPlayers.associate { p ->
            val base = MarketRules.getPlayerBasePrice(p, marqueeIds)
            val market = MarketRules.getPlayerMarketPrice(p, marqueeIds)
            p.id to p.copy(basePrice = base, marketValue = market, contractPrice = market)
        }

        val teamReports = mutableListOf<TeamRetentionReport>()
        val nationalDraftPool = mutableListOf<String>()
        val foreignDraftPool = mutableListOf<String>()

        val nextTeams = save.teams.map { team ->
            val syncedSquad = team.squad.mapNotNull { repricedById[it.id] }
            val evals = syncedSquad.map { evaluatePlayerForEndSeason(it, team, save.currentSeason) }
                .associateBy { it.playerId }

            // Retain max 5 willing national players (highest season score + OVR); release ALL foreign players
            val willingNationals = syncedSquad
                .filter { !it.isForeign && (evals[it.id]?.willingToRetain != false) }
                .sortedByDescending { (evals[it.id]?.seasonScore ?: 50.0) + MarketRules.getPlayerOvr(it) * 0.4 }
            val retained = willingNationals.take(MAX_NATIONAL_RETENTIONS)
            val retainedIds = retained.map { it.id }.toSet()

            val releasedNat = syncedSquad.filter { !it.isForeign && it.id !in retainedIds }
            val releasedFor = syncedSquad.filter { it.isForeign }

            releasedNat.forEach { nationalDraftPool.add(it.id) }
            releasedFor.forEach { foreignDraftPool.add(it.id) }

            val retentionCost = retained.sumOf { it.marketValue }
            val purseAfter = MarketRules.roundCrores((MarketRules.FRANCHISE_STARTING_PURSE_CR - retentionCost).coerceAtLeast(25.0))

            teamReports.add(
                TeamRetentionReport(
                    teamId = team.id,
                    teamName = team.name,
                    retainedIds = retained.map { it.id },
                    releasedNationalIds = releasedNat.map { it.id },
                    releasedForeignIds = releasedFor.map { it.id },
                    purseBefore = team.purse,
                    purseAfter = purseAfter
                )
            )

            team.copy(squad = retained, purse = purseAfter)
        }

        // Also include unassigned players in draft pools
        val assignedIds = nextTeams.flatMap { t -> t.squad.map { it.id } }.toSet()
        for (p in repricedById.values) {
            if (p.id in assignedIds) continue
            if (p.isForeign && p.id !in foreignDraftPool) foreignDraftPool.add(p.id)
            else if (!p.isForeign && p.id !in nationalDraftPool) nationalDraftPool.add(p.id)
        }

        val combinedSummary = SkillProgressionSummary(
            season = save.currentSeason,
            gained = dynamicSummary.gained,
            declined = dynamicSummary.declined,
            emergingBoosts = emergingReports
        )

        val report = SeasonTransitionReport(
            completedSeason = save.currentSeason,
            nextSeason = save.currentSeason + 1,
            teamReports = teamReports,
            nationalDraftPoolIds = nationalDraftPool.distinct(),
            foreignDraftPoolIds = foreignDraftPool.distinct(),
            skillSummary = combinedSummary,
            agedPlayersCount = repricedById.size
        )

        return Triple(nextTeams, repricedById.values.toList(), report)
    }

    fun completeSeasonTransition(
        save: CareerSaveData,
        random: Random = Random.Default
    ): CareerSaveData {
        val completedSeason = save.currentSeason
        val nextSeason = completedSeason + 1
        val coreFormats = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)

        // 1. Archive awards, Hall of Fame, and Team of the Tournament per format
        val newAwards = coreFormats.map { fmt ->
            val fmtMatches = save.matchResults[fmt.name].orEmpty()
            val finalMatch = fmtMatches.firstOrNull { it.matchNumber.equals("Final", ignoreCase = true) }
            AwardUtils.calculateSeasonAwards(completedSeason, fmt, save.allPlayers, save.teams, save.standings[fmt.name].orEmpty(), finalMatch)
        }
        val newHof = coreFormats.map { fmt ->
            AwardUtils.generateSeasonHallOfFame(completedSeason, fmt, save.allPlayers, save.teams)
        }
        val tottByFmt = coreFormats.associate { fmt ->
            fmt.name to AwardUtils.generateAutoTeamOfTheTournament(completedSeason, fmt, save.allPlayers, save.teams)
        }
        val evals = CareerEngines.evaluateAllPlayersForSeason(save.allPlayers, completedSeason, null)

        // 2. Evaluate squads, progress skills, age +1, retain <=5 nationals, release foreign players
        val (nextTeams, nextPlayers, transitionReport) = executeEndSeasonSquadEvaluations(save, random)

        // 3. Build fresh schedules, match indices, and standings for Season N+1
        val freshSchedules = coreFormats.associate { fmt ->
            fmt.name to CoreUtils.generateLeagueSchedule(nextTeams, fmt, save.isDoubleRoundRobin, nextSeason)
        }
        val freshIndices = coreFormats.associate { it.name to 0 }
        val freshStandings = coreFormats.associate { fmt ->
            fmt.name to nextTeams.map { Standing(it.id, it.name) }
        }

        val transitionNews = NewsArticle(
            id = "season_transition_$nextSeason",
            headline = "Season $nextSeason Ready: Draft Pools & Retentions Confirmed!",
            date = "Pre-Season",
            excerpt = "Season $completedSeason awards archived. ${transitionReport.agedPlayersCount} players progressed and aged.",
            content = "Franchises have locked up to $MAX_NATIONAL_RETENTIONS willing national retentions ahead of the Season $nextSeason Mega Auction. All overseas stars have entered the global draft pool.",
            type = "season"
        )

        val nextSkillHistory = transitionReport.skillSummary?.let {
            save.skillProgressionHistory + (completedSeason.toString() to it)
        } ?: save.skillProgressionHistory

        return save.copy(
            currentSeason = nextSeason,
            currentFormat = Format.T10,
            teams = nextTeams,
            allPlayers = nextPlayers,
            schedule = freshSchedules,
            currentMatchIndex = freshIndices,
            standings = freshStandings,
            matchResults = emptyMap(),
            seasonAppearances = emptyMap(),
            awardsHistory = save.awardsHistory + newAwards,
            hallOfFameHistory = save.hallOfFameHistory + newHof,
            teamOfTheSeasonHistory = save.teamOfTheSeasonHistory + (completedSeason.toString() to SeasonTeamsOfTournament(completedSeason, tottByFmt)),
            skillProgressionHistory = nextSkillHistory,
            seasonTransitionReports = save.seasonTransitionReports + transitionReport,
            playerEvaluations = evals,
            transferMarket = null,
            worldLeague = null,
            news = listOf(transitionNews) + save.news.take(99)
        )
    }
}
