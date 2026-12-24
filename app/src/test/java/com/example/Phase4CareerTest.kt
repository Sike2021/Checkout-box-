package com.example

import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.data.PlayerRegistry
import com.example.model.Format
import com.example.model.Standing
import com.example.model.Team
import com.example.ui.CareerActions
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class Phase4CareerTest {

    private fun sampleSave(): CareerSaveData {
        val players = PlayerRegistry.getAllPlayers().associateBy { it.id }
        val teams = InitialData.TEAMS.map { td ->
            Team(
                id = td.id,
                name = td.name,
                shortName = td.shortCode,
                squad = InitialData.PRE_BUILT_SQUADS[td.id].orEmpty().mapNotNull { players[it] },
                primaryColor = td.primaryColorHex,
                secondaryColor = td.secondaryColorHex,
                kit = td.kit
            )
        }
        return CareerSaveData(
            userTeamId = teams.first().id,
            currentSeason = 1,
            currentFormat = Format.T10,
            teams = teams,
            allPlayers = players.values.toList(),
            currentMatchIndex = mapOf(
                Format.T10.name to 5,
                Format.T20.name to 7,
                Format.ODI.name to 3,
                Format.SHIELD.name to 2
            ),
            standings = mapOf(
                Format.T10.name to teams.map { Standing(it.id, it.name, played = 2, won = 2, points = 4) },
                Format.T20.name to teams.map { Standing(it.id, it.name, played = 3, won = 1, points = 2) },
                Format.ODI.name to teams.map { Standing(it.id, it.name, played = 1, won = 1, points = 2) },
                Format.SHIELD.name to teams.map { Standing(it.id, it.name, played = 1, won = 0, points = 0) }
            )
        )
    }

    @Test
    fun changeFormatAndRestartSingleFormat() {
        val base = sampleSave()
        val switched = CareerActions.changeFormat(base, Format.ODI)
        assertEquals(Format.ODI, switched.currentFormat)

        val resetT10 = CareerActions.restartTournament(switched, Format.T10)
        assertEquals(0, resetT10.currentMatchIndex[Format.T10.name])
        assertEquals(7, resetT10.currentMatchIndex[Format.T20.name])
        assertTrue(resetT10.standings[Format.T10.name].orEmpty().all { it.played == 0 && it.points == 0 })
        assertTrue(resetT10.standings[Format.T20.name].orEmpty().all { it.played == 3 })
    }

    @Test
    fun restartAllResetsEveryCoreFormat() {
        val resetAll = CareerActions.restartTournament(sampleSave(), null)
        listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD).forEach { fmt ->
            assertEquals(0, resetAll.currentMatchIndex[fmt.name])
            assertTrue(resetAll.standings[fmt.name].orEmpty().all { it.played == 0 && it.won == 0 && it.points == 0 })
        }
    }

    @Test
    fun optimizeAllSquadsPopulatesValidXIsAndRoundTripsJson() {
        val optimized = CareerActions.optimizeAllSquads(sampleSave())
        assertEquals(8, optimized.teams.size)
        optimized.teams.forEach { team ->
            listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD).forEach { fmt ->
                val xi = optimized.playingXIs["${team.id}_${fmt.name}"].orEmpty()
                assertEquals("Expected 11 players for ${team.id} $fmt", 11, xi.size)
                assertEquals(xi.size, xi.toSet().size)
            }
        }

        val moshi = Moshi.Builder().addLast(KotlinJsonAdapterFactory()).build()
        val adapter = moshi.adapter(CareerSaveData::class.java)
        val decoded = adapter.fromJson(adapter.toJson(optimized))
        assertEquals(optimized.playingXIs.size, decoded?.playingXIs?.size)
        assertEquals(optimized.currentFormat, decoded?.currentFormat)
    }
}
