package com.example

import com.example.data.CareerSaveData
import com.example.data.FieldingPresets
import com.example.data.InitialData
import com.example.data.PlayerRegistry
import com.example.engine.CoreUtils
import com.example.engine.InactivePlayerStatsEngine
import com.example.model.Format
import com.example.model.Standing
import com.example.model.Team
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class Phase2DataVerificationTest {
    @Test
    fun playerRosterAndPresetsMatchExpectedCounts() {
        val players = PlayerRegistry.getAllPlayers()
        assertEquals(354, players.size)
        assertEquals(players.size, players.map { it.id }.toSet().size)
        assertEquals(10, FieldingPresets.ALL.size)
        assertEquals(7, InitialData.GROUNDS.size)
        assertEquals(8, InitialData.TEAMS.size)
    }

    @Test
    fun moshiRoundTripsFullCareerSaveData() {
        val players = InactivePlayerStatsEngine.populateStatsForInactivePlayers(
            PlayerRegistry.getAllPlayers()
        )
        val byId = players.associateBy { it.id }
        val teams = InactivePlayerStatsEngine.autoAssignTeamCaptainsAndViceCaptains(
            InitialData.TEAMS.map { td ->
                Team(
                    id = td.id,
                    name = td.name,
                    shortName = td.shortCode,
                    squad = InitialData.PRE_BUILT_SQUADS[td.id].orEmpty().mapNotNull { byId[it] },
                    primaryColor = td.primaryColorHex,
                    secondaryColor = td.secondaryColorHex,
                    kit = td.kit
                )
            }
        )
        val formats = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)
        val schedule = formats.associate { f ->
            f.name to CoreUtils.generateLeagueSchedule(teams, f, doubleRoundRobin = f != Format.T10, season = 1)
        }
        val standings = formats.associate { f ->
            f.name to teams.map { Standing(teamId = it.id, teamName = it.name) }
        }
        val save = CareerSaveData(
            userTeamId = "team1",
            teams = teams,
            allPlayers = players,
            schedule = schedule,
            standings = standings,
            sponsorships = InitialData.INITIAL_SPONSORSHIPS.mapKeys { it.key.name },
            news = InitialData.INITIAL_NEWS
        )

        val moshi = Moshi.Builder().addLast(KotlinJsonAdapterFactory()).build()
        val adapter = moshi.adapter(CareerSaveData::class.java)
        val json = adapter.toJson(save)
        assertTrue(json.isNotEmpty())

        val restored = adapter.fromJson(json)
        assertNotNull(restored)
        assertEquals(354, restored!!.allPlayers.size)
        assertEquals(8, restored.teams.size)
        assertTrue(restored.schedule.getValue(Format.T10.name).isNotEmpty())
        assertTrue(restored.teams.first().captains.isNotEmpty())
        assertTrue(restored.allPlayers.first().stats.containsKey(Format.T10))
    }
}
