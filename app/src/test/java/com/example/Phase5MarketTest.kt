package com.example

import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.data.PlayerRegistry
import com.example.engine.MarketRules
import com.example.engine.TransferMarketEngine
import com.example.model.AuctionPoolId
import com.example.model.PlayerRole
import com.example.model.Team
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class Phase5MarketTest {

    private fun buildSampleSave(): CareerSaveData {
        val players = PlayerRegistry.getAllPlayers()
        val byId = players.associateBy { it.id }
        val teams = InitialData.TEAMS.map { td ->
            val squad = InitialData.PRE_BUILT_SQUADS[td.id].orEmpty().mapNotNull { pid ->
                byId[pid]?.copy(teamName = td.name)
            }
            Team(
                id = td.id,
                name = td.name,
                shortName = td.shortCode,
                squad = squad,
                purse = 200.0,
                primaryColor = td.primaryColorHex,
                secondaryColor = td.secondaryColorHex,
                kit = td.kit
            )
        }
        return CareerSaveData(
            userTeamId = teams.first().id,
            currentSeason = 1,
            teams = teams,
            allPlayers = players
        )
    }

    @Test
    fun formatPkrFormatsCroresAndLakhs() {
        assertEquals("PKR 0", MarketRules.formatPKR(0.0))
        assertEquals("PKR 50 L", MarketRules.formatPKR(0.5))
        assertEquals("PKR 10 L", MarketRules.formatPKR(0.1))
        assertEquals("PKR 12 Cr", MarketRules.formatPKR(12.0))
        assertEquals("PKR 14.25 Cr", MarketRules.formatPKR(14.25))
    }

    @Test
    fun marqueeCapAndRestrictedNationsEnforced() {
        val players = PlayerRegistry.getAllPlayers()
        val marquee = MarketRules.computeMarqueePlayerIds(players)
        assertTrue("Marquee pool must be capped at 4", marquee.size <= MarketRules.MARQUEE_MAX_PLAYERS)
        assertTrue(MarketRules.isRestrictedNationFromDraft("India"))
        assertTrue(MarketRules.isRestrictedNationFromDraft("Afghanistan"))
        assertFalse(MarketRules.isRestrictedNationFromDraft("Australia"))
        assertTrue(MarketRules.isAssociateNation("Netherlands"))
    }

    @Test
    fun foreignShortlistExcludesRestrictedAndRespectsLimit() {
        val players = PlayerRegistry.getAllPlayers()
        val shortlist = MarketRules.buildSeason100ForeignShortlist(players, season = 1)
        assertTrue("Shortlist should not be empty", shortlist.isNotEmpty())
        assertTrue("Shortlist capped at 100", shortlist.size <= MarketRules.FOREIGN_SHORTLIST_TOTAL)
        assertTrue(
            "No India or Afghanistan players allowed",
            shortlist.none { MarketRules.isRestrictedNationFromDraft(it.nationality) }
        )
    }

    @Test
    fun eightAuctionPoolsBuiltInOrder() {
        val players = PlayerRegistry.getAllPlayers()
        val pools = MarketRules.buildEightAuctionPools(players, season = 1)
        assertEquals(8, pools.size)
        assertEquals(AuctionPoolId.entries.toList(), pools.keys.toList())
        assertTrue("All pools should contain players or be valid buckets", pools.values.sumOf { it.size } > 100)
    }

    @Test
    fun freeAgentSignAndReleaseRefundMath() {
        val save = TransferMarketEngine.ensureTransferMarketState(buildSampleSave())
        val freeAgents = TransferMarketEngine.getFreeAgents(save)
        assertTrue("Expected free agents available", freeAgents.isNotEmpty())
        val target = freeAgents.first()
        val userTeamBefore = save.teams.first { it.id == save.userTeamId }
        val marqueeIds = MarketRules.computeMarqueePlayerIds(save.allPlayers)
        val expectedFee = MarketRules.getDirectFreeAgentPrice(target, marqueeIds)

        val signRes = TransferMarketEngine.signFreeAgentDirect(save, userTeamBefore.id, target.id)
        assertTrue(signRes.message, signRes.success)
        val userTeamAfterSign = signRes.save.teams.first { it.id == save.userTeamId }
        assertEquals(userTeamBefore.squad.size + 1, userTeamAfterSign.squad.size)
        assertEquals(MarketRules.roundCrores(userTeamBefore.purse - expectedFee), userTeamAfterSign.purse, 0.01)

        val releaseRes = TransferMarketEngine.releasePlayerFromTeam(signRes.save, userTeamBefore.id, target.id)
        assertTrue(releaseRes.message, releaseRes.success)
        val userTeamAfterRelease = releaseRes.save.teams.first { it.id == save.userTeamId }
        assertEquals(userTeamBefore.squad.size, userTeamAfterRelease.squad.size)
        val expectedRefund = MarketRules.roundToFiveLakhs(expectedFee * 0.5)
        assertEquals(
            MarketRules.roundCrores(userTeamAfterSign.purse + expectedRefund),
            userTeamAfterRelease.purse,
            0.05
        )
    }

    @Test
    fun validateTransferPackageRejectsSelfTradeAndOverCap() {
        val save = TransferMarketEngine.ensureTransferMarketState(buildSampleSave())
        val t1 = save.teams[0]
        val t2 = save.teams[1]
        val selfTrade = TransferMarketEngine.validateTransferPackage(t1, t1, emptyList(), listOf(t1.squad.first()), 1.0)
        assertFalse(selfTrade.isValid)

        val badCash = TransferMarketEngine.validateTransferPackage(t1, t2, emptyList(), listOf(t2.squad.first()), 999.0)
        assertFalse(badCash.isValid)
    }

    @Test
    fun completeAllAiSquadsKeepsMinimumRoster() {
        val save = TransferMarketEngine.ensureTransferMarketState(buildSampleSave())
        val res = TransferMarketEngine.completeAllAiSquads(save)
        assertTrue(res.success)
        val aiTeams = res.save.teams.filter { it.id != res.save.userTeamId }
        assertTrue(aiTeams.all { it.squad.size >= MarketRules.FRANCHISE_MIN_SQUAD })
    }

    @Test
    fun moshiRoundTripsTransferMarketState() {
        val save = TransferMarketEngine.ensureTransferMarketState(buildSampleSave())
        val ticked = TransferMarketEngine.runAiTransferMarketTick(save).save
        val moshi = Moshi.Builder().addLast(KotlinJsonAdapterFactory()).build()
        val adapter = moshi.adapter(CareerSaveData::class.java)
        val json = adapter.toJson(ticked)
        val restored = adapter.fromJson(json)
        assertNotNull(restored)
        assertNotNull(restored?.transferMarket)
        assertEquals(ticked.transferMarket?.preSeasonPhase, restored?.transferMarket?.preSeasonPhase)
        assertEquals(ticked.transferMarket?.rumours?.size, restored?.transferMarket?.rumours?.size)
        assertTrue(ticked.allPlayers.any { it.role == PlayerRole.ALL_ROUNDER })
    }
}
