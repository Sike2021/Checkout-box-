package com.example

import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.data.PlayerRegistry
import com.example.engine.AdvancedStatsUtils
import com.example.engine.AwardUtils
import com.example.engine.CareerEngines
import com.example.engine.CoreUtils
import com.example.engine.RivalryEngine
import com.example.engine.SeasonTransitionEngine
import com.example.engine.SimulationEngine
import com.example.engine.WorldLeagueEngine
import com.example.model.Format
import com.example.model.MatchFixture
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.Standing
import com.example.model.Team
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class Phase6SimulationTest {

    private fun buildFixtureSave(): CareerSaveData {
        val allPlayers = PlayerRegistry.getAllPlayers()
        val byId = allPlayers.associateBy { it.id }
        val teams = InitialData.TEAMS.map { td ->
            val sq = InitialData.PRE_BUILT_SQUADS[td.id].orEmpty().mapNotNull { byId[it] }
            Team(td.id, td.name, td.shortCode, sq, purse = 200.0)
        }
        val schedules = Format.entries.filter { it != Format.WLT20 }.associate { fmt ->
            fmt.name to CoreUtils.generateLeagueSchedule(teams, fmt, true, 1)
        }
        val standings = Format.entries.filter { it != Format.WLT20 }.associate { fmt ->
            fmt.name to teams.map { Standing(it.id, it.name) }
        }
        return CareerSaveData(
            userTeamId = teams.first().id,
            currentSeason = 1,
            currentFormat = Format.T20,
            teams = teams,
            allPlayers = allPlayers,
            schedule = schedules,
            currentMatchIndex = schedules.keys.associateWith { 0 },
            standings = standings
        )
    }

    @Test
    fun rainImpactNeverAbandonsKnockouts() {
        val rng = Random(42)
        repeat(200) {
            val impactT20 = SimulationEngine.getMatchRainImpact(Format.T20, isKnockout = true, random = rng)
            assertNotEquals("abandoned", impactT20.status)
            assertTrue(impactT20.oversPerInning > 0)

            val impactOdi = SimulationEngine.getMatchRainImpact(Format.ODI, isKnockout = true, random = rng)
            assertNotEquals("abandoned", impactOdi.status)
            assertTrue(impactOdi.oversPerInning > 0)
        }
    }

    @Test
    fun limitedOversAndFirstClassSimProduceValidResults() {
        val save = buildFixtureSave()
        val tA = save.teams[0]
        val tB = save.teams[1]
        val xiA = tA.squad.take(11)
        val xiB = tB.squad.take(11)
        val fixture = MatchFixture("1", tA.name, tA.id, tB.name, tB.id, "1 Aug", "Round-Robin")

        val lo = SimulationEngine.runLimitedOversMatchSimulation(
            fixture, tA, tB, xiA, xiB, Format.T20, 1, "National Stadium", "Balanced Sporting Pitch", random = Random(7)
        )
        if (!lo.isAbandoned) {
            assertEquals(2, lo.innings.size)
            assertTrue(lo.innings.all { it.wickets in 0..10 })
            assertNotNull(lo.manOfTheMatch)
            assertNotNull(lo.winnerId)
        }

        val fc = SimulationEngine.runFirstClassMatchSimulation(
            fixture, tA, tB, xiA, xiB, 1, save.standings[Format.SHIELD.name].orEmpty(), random = Random(13)
        )
        assertEquals(4, fc.innings.size)
        assertTrue(fc.innings.all { it.wickets in 0..10 })
        assertNotNull(fc.manOfTheMatch)
    }

    @Test
    fun updateStatsFromMatchUpdatesStandingsRecordsAndStats() {
        var save = buildFixtureSave()
        val fixture = save.schedule[Format.T20.name]!!.first { it.teamAId.isNotBlank() && it.teamBId.isNotBlank() }
        val tA = save.teams.first { it.id == fixture.teamAId }
        val tB = save.teams.first { it.id == fixture.teamBId }

        var match = SimulationEngine.runLimitedOversMatchSimulation(
            fixture, tA, tB, tA.squad.take(11), tB.squad.take(11), Format.T20, 1, random = Random(99)
        )
        if (match.isAbandoned) {
            match = SimulationEngine.runLimitedOversMatchSimulation(
                fixture, tA, tB, tA.squad.take(11), tB.squad.take(11), Format.T20, 1, random = Random(1)
            )
        }
        save = SimulationEngine.updateStatsFromMatch(save, match)

        val stA = save.standings[Format.T20.name]!!.first { it.teamId == tA.id }
        val stB = save.standings[Format.T20.name]!!.first { it.teamId == tB.id }
        assertEquals(1, stA.played)
        assertEquals(1, stB.played)
        assertTrue(save.records.teamVsTeam.isNotEmpty())
        assertTrue(save.matchHistory.size == 1)
        assertTrue(save.seasonAppearances.isNotEmpty())

        val h2h = AdvancedStatsUtils.calculateTeamHeadToHead(tA.id, tB.id, save.matchHistory)
        if (!match.isAbandoned) assertEquals(1, h2h.played)
    }

    @Test
    fun awardsHofAndTeamOfTournamentConstraintsHold() {
        var save = buildFixtureSave()
        repeat(6) {
            val (next, _) = SimulationEngine.simulateNextMatch(save, Random(100 + it))
            save = next
        }

        val award = AwardUtils.calculateSeasonAwards(1, Format.T20, save.allPlayers, save.teams, save.standings[Format.T20.name].orEmpty())
        assertNotNull(award.orangeCap)
        assertNotNull(award.purpleCap)
        assertNotNull(award.powerHitter)
        assertNotNull(award.mvp)

        val hof = AwardUtils.generateSeasonHallOfFame(1, Format.T20, save.allPlayers, save.teams)
        assertEquals(4, hof.inductees.size)
        assertEquals(4, hof.inductees.map { it.category }.distinct().size)

        val tott = AwardUtils.generateAutoTeamOfTheTournament(1, Format.T20, save.allPlayers, save.teams)
        assertEquals(11, tott.players.size)
        assertTrue("Expected <=4 foreign players, got ${tott.foreignCount}", tott.foreignCount <= 4)
        assertEquals(1, tott.players.count { it.isCaptain })
    }

    @Test
    fun dynamicSkillProgressionRespectsBoundsAndRoleDeltas() {
        val save = buildFixtureSave()
        val byId = save.allPlayers.associateBy { it.id }
        val (updated, summary) = AwardUtils.calculateDynamicSkillProgression(1, save.allPlayers, save.teams)
        assertTrue(summary.gained.isNotEmpty())
        assertTrue(summary.declined.isNotEmpty())
        for (report in summary.gained + summary.declined) {
            val floor = if (byId[report.playerId]?.isEmerging == true) 40 else 30
            if (report.batDelta != 0) assertTrue("Bat out of bounds: ${report.newBattingSkill}", report.newBattingSkill in floor..99)
            if (report.bowlDelta != 0) assertTrue("Bowl out of bounds: ${report.newSecondarySkill}", report.newSecondarySkill in floor..99)
        }
        assertEquals(save.allPlayers.size, updated.size)
        val arGain = summary.gained.firstOrNull { it.role == PlayerRole.ALL_ROUNDER }
        if (arGain != null) {
            assertEquals(arGain.batDelta, arGain.bowlDelta)
        }
    }

    @Test
    fun worldLeagueInitializes20Teams47MatchesAndAdvancesStages() {
        val allPlayers = PlayerRegistry.getAllPlayers()
        var wl = WorldLeagueEngine.initializeWorldLeague(1, allPlayers)
        assertEquals(20, wl.teams.size)
        assertEquals(4, wl.standings.size)
        assertEquals(40, wl.matches.count { it.stage == "GROUP" })
        assertEquals(4, wl.matches.count { it.stage == "QF" })
        assertEquals(2, wl.matches.count { it.stage == "SF" })
        assertEquals(1, wl.matches.count { it.stage == "FINAL" })
        assertEquals(47, wl.matches.size)

        val firstGroupMatch = wl.matches.first { it.stage == "GROUP" }
        val res = WorldLeagueEngine.resolveWorldLeagueMatch(wl, firstGroupMatch.id, allPlayers, Random(55))
        assertNotNull(res)
        wl = WorldLeagueEngine.updateWorldLeagueWithResult(wl, firstGroupMatch.id, res!!, allPlayers)
        assertTrue(wl.matches.first { it.id == firstGroupMatch.id }.isCompleted)
    }

    @Test
    fun seasonTransitionAgesPlayersReleasesForeignAndSerializesViaMoshi() {
        var save = buildFixtureSave()
        val initialAgeMap = save.allPlayers.associate { it.id to it.age }
        val (s1, _) = SimulationEngine.simulateNextMatch(save, Random(21))
        save = s1.copy(worldLeague = WorldLeagueEngine.initializeWorldLeague(1, s1.allPlayers))

        val transitioned = SeasonTransitionEngine.completeSeasonTransition(save, Random(33))
        assertEquals(2, transitioned.currentSeason)
        assertEquals(4, transitioned.awardsHistory.size)
        assertEquals(4, transitioned.hallOfFameHistory.size)
        assertTrue(transitioned.teamOfTheSeasonHistory.containsKey("1"))
        assertTrue(transitioned.teams.all { t -> t.squad.none { it.isForeign } })
        assertTrue(transitioned.teams.all { t -> t.squad.size <= SeasonTransitionEngine.MAX_NATIONAL_RETENTIONS })
        for (p in transitioned.allPlayers) {
            val prev = initialAgeMap[p.id] ?: continue
            assertEquals(prev + 1, p.age)
        }

        // Verify Moshi round-trip on full Phase 6 CareerSaveData
        val moshi = Moshi.Builder().addLast(KotlinJsonAdapterFactory()).build()
        val adapter = moshi.adapter(CareerSaveData::class.java)
        val json = adapter.toJson(transitioned)
        val restored = adapter.fromJson(json)
        assertNotNull(restored)
        assertEquals(2, restored!!.currentSeason)
        assertEquals(4, restored.awardsHistory.size)
        assertEquals(4, restored.hallOfFameHistory.size)
    }

    @Test
    fun rivalryAndBowlingComparisonUtilitiesWork() {
        val rivalry = RivalryEngine.getMatchRivalryInfo("Kings", "Sixers")
        assertTrue(rivalry.isRivalry)
        assertTrue(rivalry.intensity >= 4)
        assertTrue(CareerEngines.compareBestBowlingFigures("4/20", "3/10"))
        assertTrue(CareerEngines.compareBestBowlingFigures("3/10", "3/25"))
        assertTrue(!CareerEngines.compareBestBowlingFigures("2/30", "3/15"))
    }
}
