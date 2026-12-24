package com.example

import com.example.data.CareerSaveData
import com.example.data.FaceCatalog
import com.example.data.InitialData
import com.example.data.KitCatalog
import com.example.data.PlayerRegistry
import com.example.engine.InactivePlayerStatsEngine
import com.example.engine.LineupManager
import com.example.model.Format
import com.example.model.Team
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class Phase3SquadVerificationTest {
    @Test
    fun kitAndFaceCatalogsHaveFullParity() {
        assertEquals(52, KitCatalog.JERSEY_PATTERNS.size)
        assertEquals(12, KitCatalog.JERSEY_BRANDS.size)
        assertEquals(9, KitCatalog.CRICKET_COLOR_PALETTES.size)
        assertEquals(8, FaceCatalog.SKIN_TONES.size)
        assertEquals(8, FaceCatalog.REALISTIC_FACE_PRESETS.size)

        val home = KitCatalog.getTeamFormatKit(null, Format.T20, "homeKit")
        val away = KitCatalog.invertKitForAway(home, null)
        assertTrue(KitCatalog.getColorDistance(home.primaryColor, away.primaryColor) > 50.0)
    }

    @Test
    fun lineupManagerGeneratesValidPresetsAndPersistsViaMoshi() {
        val players = InactivePlayerStatsEngine.populateStatsForInactivePlayers(PlayerRegistry.getAllPlayers())
        val byId = players.associateBy { it.id }
        val teams = InitialData.TEAMS.map { td ->
            Team(
                id = td.id,
                name = td.name,
                shortName = td.shortCode,
                squad = InitialData.PRE_BUILT_SQUADS[td.id].orEmpty().mapNotNull { byId[it] },
                kit = KitCatalog.normalizeToRichKit(td.kit, null)
            )
        }

        val kings = teams.first()
        val presets = LineupManager.generateFormatPresets(kings.squad, Format.T20)
        assertEquals(11, presets.lu1.size)
        assertEquals(11, presets.lu2.size)
        assertEquals(11, presets.lu3.size)
        assertEquals(11, presets.lu1.toSet().size)

        val save = CareerSaveData(
            userTeamId = kings.id,
            teams = teams,
            allPlayers = players,
            lineups = mapOf(kings.id to mapOf(Format.T20.name to presets))
        )

        val moshi = Moshi.Builder().addLast(KotlinJsonAdapterFactory()).build()
        val adapter = moshi.adapter(CareerSaveData::class.java)
        val restored = adapter.fromJson(adapter.toJson(save))
        assertNotNull(restored)
        assertEquals(11, restored!!.lineups[kings.id]?.get(Format.T20.name)?.lu1?.size)
        assertNotNull(restored.teams.first().kit?.patternId)
        assertNotNull(restored.teams.first().kit?.brandId)
    }
}
