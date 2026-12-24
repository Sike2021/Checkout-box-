package com.example

import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.data.PlayerRegistry
import com.example.engine.CoreUtils
import com.example.engine.RivalryEngine
import com.example.engine.SimulationEngine
import com.example.engine.SocialEngine
import com.example.model.Format
import com.example.model.PressConferenceTopic
import com.example.model.Standing
import com.example.model.Team
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class Phase9SocialTest {

    private fun buildSampleSave(): CareerSaveData {
        val allPlayers = PlayerRegistry.getAllPlayers()
        val byId = allPlayers.associateBy { it.id }
        val teams = InitialData.TEAMS.map { td ->
            Team(
                id = td.id,
                name = td.name,
                shortName = td.shortCode,
                squad = InitialData.PRE_BUILT_SQUADS[td.id].orEmpty().mapNotNull { byId[it] },
                purse = 200.0,
                primaryColor = td.primaryColorHex,
                secondaryColor = td.secondaryColorHex,
                kit = td.kit
            )
        }
        val schedule = mapOf(
            Format.T10.name to CoreUtils.generateLeagueSchedule(teams, Format.T10, doubleRoundRobin = false, season = 1)
        )
        val standings = mapOf(Format.T10.name to teams.map { Standing(it.id, it.name) })
        return CareerSaveData(
            userTeamId = teams.first().id,
            currentSeason = 1,
            currentFormat = Format.T10,
            popularity = 55,
            teams = teams,
            allPlayers = allPlayers,
            schedule = schedule,
            currentMatchIndex = mapOf(Format.T10.name to 0),
            standings = standings,
            news = InitialData.INITIAL_NEWS
        )
    }

    @Test
    fun initSikeShareStartsAtZeroFollowersAndSeedsAllClubs() {
        val save = buildSampleSave()
        val state = SocialEngine.initSikeShareData(save)
        assertTrue("Initial posts must include announcements plus 8 club pulse posts", state.posts.size >= save.teams.size + 2)
        assertTrue("All players start at 0 followers", state.playerSocials.values.all { it.followers == 0 })
        assertTrue("All teams start at 0 followers", state.teamSocials.values.all { it.followers == 0 })
        assertNotNull("Opening poll must exist", state.posts.firstOrNull { it.poll != null })
    }

    @Test
    fun matchSimulationAutomaticallyPopulatesSikeShareAndFanMemory() {
        val save = buildSampleSave()
        val (after, result) = SimulationEngine.simulateNextMatch(save, Random(42))
        assertNotNull("Match result should exist", result)
        val sike = after.sikeShareData
        assertNotNull("SikeShare must be updated automatically", sike)
        assertTrue("New posts must be created after match", sike!!.posts.size > save.teams.size + 2)
        assertTrue("Fan memory must record match outcome", sike.fanMemory.isNotEmpty())
        assertTrue("Total followers must grow after match", sike.hallOfFameStats.totalFollowers > 0)
    }

    @Test
    fun pressConferenceQaAndReleaseEvaluateCleanly() {
        val save = buildSampleSave()
        val session = SocialEngine.startLivePressQA(PressConferenceTopic.GENERAL, "opening pace", save)
        assertEquals(3, session.questions.size)

        val pairs = session.questions.map { it to "We stay disciplined and dominate every phase!" }
        val eval = SocialEngine.evaluateLivePressQA(PressConferenceTopic.GENERAL, pairs, save)
        assertTrue("Bold answers should boost buzz", eval.buzzBoost > 0)
        assertTrue("Headlines should be produced", eval.mediaHeadlines.isNotEmpty())
        assertTrue("Crowd reactions should be generated", eval.socialReactions.isNotEmpty())

        val rel = SocialEngine.publishOfficialPressRelease("Big squad update ahead of derby night!", "Who should open?", save)
        assertTrue(rel.vocalResponses.isNotEmpty())
        assertTrue(rel.buzzBoost > 0)
    }

    @Test
    fun audiencePlayerPollAndReplyChainWork() {
        val save = buildSampleSave()
        val candidates = RivalryEngine.buildFanPlayerPollCandidates(save.allPlayers, save.teams, Format.T10)
        assertTrue(candidates.size >= 2)
        val poll = SocialEngine.runAudiencePlayerPoll("Who should start?", candidates.take(3), save, Random(9))
        assertTrue(poll.totalVotes > 0)
        assertEquals(3, poll.options.size)

        val state = SocialEngine.initSikeShareData(save)
        val replies = SocialEngine.generateReplyChainToPost(state.posts.first(), "We will win this trophy!", save, Random(3))
        assertEquals(2, replies.size)
    }

    @Test
    fun followerFormattingMatchesSpec() {
        assertEquals("0", SocialEngine.formatFollowerCount(0))
        assertEquals("1.5K", SocialEngine.formatFollowerCount(1500))
        assertEquals("2.3M", SocialEngine.formatFollowerCount(2_300_000))
    }
}
