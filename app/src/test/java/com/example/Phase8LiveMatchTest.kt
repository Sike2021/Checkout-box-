package com.example

import com.example.data.InitialData
import com.example.data.PlayerRegistry
import com.example.engine.BroadcastEngine
import com.example.engine.LineupManager
import com.example.engine.LiveMatchController
import com.example.model.Format
import com.example.model.MatchFixture
import com.example.model.Team
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class Phase8LiveMatchTest {

    private fun buildTeamsAndFixture(): Triple<Team, Team, MatchFixture> {
        val players = PlayerRegistry.getAllPlayers().associateBy { it.id }
        val tdA = InitialData.TEAMS[0]
        val tdB = InitialData.TEAMS[1]
        val tA = Team(
            id = tdA.id,
            name = tdA.name,
            shortName = tdA.shortCode,
            squad = InitialData.PRE_BUILT_SQUADS[tdA.id].orEmpty().mapNotNull { players[it] },
            purse = 200.0,
            primaryColor = tdA.primaryColorHex,
            secondaryColor = tdA.secondaryColorHex,
            kit = tdA.kit
        )
        val tB = Team(
            id = tdB.id,
            name = tdB.name,
            shortName = tdB.shortCode,
            squad = InitialData.PRE_BUILT_SQUADS[tdB.id].orEmpty().mapNotNull { players[it] },
            purse = 200.0,
            primaryColor = tdB.primaryColorHex,
            secondaryColor = tdB.secondaryColorHex,
            kit = tdB.kit
        )
        val fixture = MatchFixture(
            matchNumber = "1",
            teamA = tA.name,
            teamAId = tA.id,
            teamB = tB.name,
            teamBId = tB.id,
            date = "1 Apr",
            group = "League"
        )
        return Triple(tA, tB, fixture)
    }

    private fun createStartState(seed: Int = 42) = buildTeamsAndFixture().let { (tA, tB, fx) ->
        val xiA = LineupManager.generateFormatPresets(tA.squad, Format.T10).lu1.mapNotNull { id -> tA.squad.firstOrNull { it.id == id } }
        val xiB = LineupManager.generateFormatPresets(tB.squad, Format.T10).lu1.mapNotNull { id -> tB.squad.firstOrNull { it.id == id } }
        LiveMatchController.startMatch(
            fixture = fx,
            format = Format.T10,
            season = 1,
            teamA = tA,
            teamB = tB,
            xiA = xiA,
            xiB = xiB,
            groundName = InitialData.GROUNDS.first().name,
            pitchType = InitialData.GROUNDS.first().pitch,
            random = Random(seed)
        )
    }

    @Test
    fun startAndBowlNextBallAdvancesStateAndCommentary() {
        var state = createStartState(7)
        assertEquals("WALKOUT", state.stage)
        state = LiveMatchController.enterLiveArena(state)
        assertEquals("LIVE", state.stage)

        val beforeCommentary = state.commentary.size
        state = LiveMatchController.bowlNextBall(state, Random(11))
        assertTrue("Commentary should grow after bowling a ball", state.commentary.size > beforeCommentary)
        assertTrue("Score cannot be negative", state.score >= 0)
        assertTrue("Wickets within 0..10", state.wickets in 0..10)
    }

    @Test
    fun playOverAdvancesSixLegalBallsOrCompletesInnings() {
        var state = LiveMatchController.enterLiveArena(createStartState(15))
        state = LiveMatchController.playOver(state, Random(22))
        assertTrue("Expected 6 legal balls or innings break", state.ballsBowled == 6 || state.stage != "LIVE")
    }

    @Test
    fun drsReviewResolvesCleanlyAndOverturnRestoresWicket() {
        var state = LiveMatchController.enterLiveArena(createStartState(99))
        // Force a pending wicket scenario to test DRS overturn path deterministically
        val dismissedId = state.strikerId
        val nextBatterId = state.battingXI[2].id
        val wicketState = state.copy(
            wickets = 1,
            strikerId = nextBatterId,
            nextBatterIdx = 3,
            lastWicketPendingReview = true,
            lastDismissedBatterId = dismissedId,
            lastDismissalBowlerId = state.bowlerId,
            lastDismissalType = "lbw",
            fallOfWickets = listOf("10/1")
        )
        val reviewed = LiveMatchController.triggerDrsReview(wicketState, wicketState.battingTeamName, Random(1))
        assertNotNull(reviewed.activeDrs)
        val resolved = LiveMatchController.resolveDrsOverlay(reviewed)
        assertNull(resolved.activeDrs)
        assertTrue("DRS remaining should decrement on upheld or stay valid", resolved.userDrsRemaining in 0..2)
        if (reviewed.activeDrs?.overturned == true) {
            assertEquals("Overturn should restore wicket count", 0, resolved.wickets)
            assertEquals("Overturn should restore striker", dismissedId, resolved.strikerId)
        }
    }

    @Test
    fun simulateEntireMatchProducesCompleteResultAndPotm() {
        val state = createStartState(123)
        val done = LiveMatchController.simulateEntireMatch(state, Random(456))
        assertEquals("COMPLETED", done.stage)
        val result = done.finalizedResult
        assertNotNull("Finalized match result must exist", result)
        assertEquals("Both innings should be captured", 2, result!!.innings.size)
        assertTrue("Result text should be populated", result.resultText.isNotBlank())
        assertNotNull("POTM should be awarded", result.manOfTheMatch)
    }

    @Test
    fun winProbabilityAlwaysBounded() {
        val p1 = BroadcastEngine.calculateWinProbability(1, 0, 0, 0, 60, null)
        val p2 = BroadcastEngine.calculateWinProbability(2, 150, 0, 30, 60, 100)
        val p3 = BroadcastEngine.calculateWinProbability(2, 10, 9, 58, 60, 200)
        assertTrue(p1 in 1..99)
        assertTrue(p2 in 1..99)
        assertTrue(p3 in 1..99)
        assertTrue("Easy chase should heavily favor batting team", p2 > p3)
    }
}
