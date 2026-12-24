package com.example.engine

import com.example.model.Format
import com.example.model.MatchFixture
import com.example.model.MatchResult
import com.example.model.Player
import com.example.model.PlayerRole
import com.example.model.PlayerStats
import com.example.model.SeasonAwardWinner
import com.example.model.Team
import com.example.model.WorldLeagueAwards
import com.example.model.WorldLeagueCity
import com.example.model.WorldLeagueMatch
import com.example.model.WorldLeagueStanding
import com.example.model.WorldLeagueState
import com.example.model.WorldLeagueTeam
import kotlin.random.Random

/**
 * World League T20 global tournament engine:
 * 20 global cities across 4 groups (A-D), serpentine draft of 15 players per team,
 * 40 group matches + 4 Quarter-Finals + 2 Semi-Finals + Grand Final (47 total).
 * Migrated from utils/career/worldLeague.ts.
 */
object WorldLeagueEngine {

    val WORLD_CITIES: List<WorldLeagueCity> = listOf(
        // Group A
        WorldLeagueCity("wl_lon", "London Monarchs", "LON", "England", "A", "#1E3A8A", "#F59E0B", "Lord's"),
        WorldLeagueCity("wl_lah", "Lahore Sultans", "LAH", "Pakistan", "A", "#065F46", "#34D399", "Gaddafi Stadium"),
        WorldLeagueCity("wl_syd", "Sydney Thunderbolts", "SYD", "Australia", "A", "#111827", "#10B981", "SCG"),
        WorldLeagueCity("wl_col", "Colombo Royals", "COL", "Sri Lanka", "A", "#1D4ED8", "#FACC15", "R. Premadasa"),
        WorldLeagueCity("wl_dub", "Dubai Desert Hawks", "DXB", "UAE", "A", "#7C2D12", "#F59E0B", "Dubai Intl"),
        // Group B
        WorldLeagueCity("wl_mum", "Mumbai Mariners", "MUM", "India", "B", "#0284C7", "#FDE047", "Wankhede"),
        WorldLeagueCity("wl_kar", "Karachi Strikers", "KAR", "Pakistan", "B", "#1E40AF", "#EF4444", "National Stadium"),
        WorldLeagueCity("wl_cpt", "Cape Town Titans", "CPT", "South Africa", "B", "#0F766E", "#F8FAFC", "Newlands"),
        WorldLeagueCity("wl_auc", "Auckland Aces", "AUC", "New Zealand", "B", "#111827", "#38BDF8", "Eden Park"),
        WorldLeagueCity("wl_pos", "Port of Spain Giants", "POS", "West Indies", "B", "#7F1D1D", "#FBBF24", "Queen's Park Oval"),
        // Group C
        WorldLeagueCity("wl_mel", "Melbourne Stars XI", "MEL", "Australia", "C", "#166534", "#A3E635", "MCG"),
        WorldLeagueCity("wl_isl", "Islamabad Knights", "ISL", "Pakistan", "C", "#991B1B", "#F97316", "Rawalpindi Stadium"),
        WorldLeagueCity("wl_jhb", "Johannesburg Kings", "JHB", "South Africa", "C", "#CA8A04", "#111827", "Wanderers"),
        WorldLeagueCity("wl_dha", "Dhaka Tigers", "DHA", "Bangladesh", "C", "#047857", "#DC2626", "Sher-e-Bangla"),
        WorldLeagueCity("wl_man", "Manchester Originals", "MAN", "England", "C", "#0F172A", "#E2E8F0", "Old Trafford"),
        // Group D
        WorldLeagueCity("wl_ben", "Bengaluru Blazers", "BLR", "India", "D", "#B91C1C", "#111827", "Chinnaswamy"),
        WorldLeagueCity("wl_pes", "Peshawar Warriors", "PES", "Pakistan", "D", "#D97706", "#000000", "Arbab Niaz"),
        WorldLeagueCity("wl_brg", "Bridgetown Strikers", "BGI", "West Indies", "D", "#4C1D95", "#F472B6", "Kensington Oval"),
        WorldLeagueCity("wl_kab", "Kabul Falcons", "KBL", "Afghanistan", "D", "#1E3A8A", "#DC2626", "Kabul Ground"),
        WorldLeagueCity("wl_tor", "Toronto Wolves", "TOR", "Canada", "D", "#334155", "#38BDF8", "Toronto Arena")
    )

    fun optimizeWorldLeaguePlayingXI(
        playerIds: List<String>,
        allPlayersById: Map<String, Player>
    ): Triple<List<String>, String?, String?> {
        val squad = playerIds.mapNotNull { allPlayersById[it] }
        if (squad.isEmpty()) return Triple(emptyList(), null, null)

        val picked = linkedSetOf<Player>()
        fun addMatching(limit: Int, pred: (Player) -> Boolean) {
            squad.filter { it !in picked && pred(it) }
                .sortedByDescending { MarketRules.getPlayerOvr(it) }
                .take(limit)
                .forEach { picked.add(it) }
        }
        addMatching(1) { it.role == PlayerRole.WICKET_KEEPER }
        addMatching(4) { it.role == PlayerRole.BATSMAN }
        addMatching(2) { it.role == PlayerRole.ALL_ROUNDER }
        addMatching(2) { it.role == PlayerRole.FAST_BOWLER }
        addMatching(2) { MarketRules.isSpinBowler(it) }
        if (picked.size < 11) {
            squad.filter { it !in picked }
                .sortedByDescending { MarketRules.getPlayerOvr(it) }
                .take(11 - picked.size)
                .forEach { picked.add(it) }
        }
        val xi = picked.toList().take(11)
        val captainId = xi.maxByOrNull { MarketRules.getPlayerOvr(it) }?.id
        val wkId = xi.firstOrNull { it.role == PlayerRole.WICKET_KEEPER }?.id ?: xi.firstOrNull()?.id
        return Triple(xi.map { it.id }, captainId, wkId)
    }

    /** Serpentine draft of up to 15 players per city across all 20 World League teams. */
    fun initializeWorldLeagueTeams(
        allPlayers: List<Player>,
        userTeamId: String? = null
    ): List<WorldLeagueTeam> {
        val rankedPool = allPlayers.sortedByDescending {
            it.battingSkill + it.secondarySkill + MarketRules.getPlayerOvr(it)
        }
        val byId = allPlayers.associateBy { it.id }
        val teamPicks = WORLD_CITIES.associate { it.id to mutableListOf<String>() }
        val totalRounds = 15
        var poolIdx = 0

        for (round in 0 until totalRounds) {
            val order = if (round % 2 == 0) WORLD_CITIES else WORLD_CITIES.reversed()
            for (city in order) {
                if (poolIdx >= rankedPool.size) break
                teamPicks[city.id]?.add(rankedPool[poolIdx++].id)
            }
        }

        val effectiveUserCity = userTeamId?.takeIf { id -> WORLD_CITIES.any { it.id == id } } ?: WORLD_CITIES.first().id

        return WORLD_CITIES.map { city ->
            val pIds = teamPicks[city.id].orEmpty()
            val (xi, capId, wkId) = optimizeWorldLeaguePlayingXI(pIds, byId)
            WorldLeagueTeam(
                id = city.id,
                cityId = city.id,
                name = city.name,
                shortName = city.shortName,
                country = city.country,
                group = city.group,
                primaryColorHex = city.primaryColorHex,
                secondaryColorHex = city.secondaryColorHex,
                groundName = city.groundName,
                playerIds = pIds,
                playingXIIds = xi,
                captainId = capId,
                wicketKeeperId = wkId,
                isUserControlled = city.id == effectiveUserCity
            )
        }
    }

    fun initializeWorldLeague(
        season: Int,
        allPlayers: List<Player>,
        userTeamId: String? = null
    ): WorldLeagueState {
        val teams = initializeWorldLeagueTeams(allPlayers, userTeamId)
        val matches = mutableListOf<WorldLeagueMatch>()
        val standings = mutableMapOf<String, List<WorldLeagueStanding>>()
        var counter = 1

        // 4 groups x 5 teams -> 10 matches per group = 40 group matches
        for (grp in listOf("A", "B", "C", "D")) {
            val gTeams = teams.filter { it.group == grp }
            standings[grp] = gTeams.map { WorldLeagueStanding(it.id, it.name, grp) }
            for (i in gTeams.indices) {
                for (j in i + 1 until gTeams.size) {
                    val a = gTeams[i]
                    val b = gTeams[j]
                    matches.add(
                        WorldLeagueMatch(
                            id = "wl_g_${counter}",
                            matchNumber = "WL-${counter++}",
                            stage = "GROUP",
                            group = grp,
                            teamAId = a.id,
                            teamAName = a.name,
                            teamBId = b.id,
                            teamBName = b.name,
                            groundName = a.groundName
                        )
                    )
                }
            }
        }

        // 4 Quarter-Finals, 2 Semi-Finals, 1 Grand Final (47 total matches)
        listOf(
            "QF1" to ("A1" to "B2"),
            "QF2" to ("B1" to "A2"),
            "QF3" to ("C1" to "D2"),
            "QF4" to ("D1" to "C2")
        ).forEach { (code, pair) ->
            matches.add(WorldLeagueMatch("wl_$code", code, "QF", "KO", "", pair.first, "", pair.second, "Lord's"))
        }
        listOf("SF1" to ("QF1 W" to "QF3 W"), "SF2" to ("QF2 W" to "QF4 W")).forEach { (code, pair) ->
            matches.add(WorldLeagueMatch("wl_$code", code, "SF", "KO", "", pair.first, "", pair.second, "MCG"))
        }
        matches.add(WorldLeagueMatch("wl_FINAL", "FINAL", "FINAL", "KO", "", "SF1 W", "", "SF2 W", "Wankhede"))

        val effectiveUser = teams.firstOrNull { it.isUserControlled }?.id
        return WorldLeagueState(
            season = season,
            stage = "GROUP",
            userTeamId = effectiveUser,
            teams = teams,
            matches = matches,
            standings = standings
        )
    }

    fun setUserManagedWorldLeagueTeam(state: WorldLeagueState, cityId: String): WorldLeagueState =
        state.copy(
            userTeamId = cityId,
            teams = state.teams.map { it.copy(isUserControlled = it.id == cityId) }
        )

    fun resolveWorldLeagueMatch(
        state: WorldLeagueState,
        matchId: String,
        allPlayers: List<Player>,
        random: Random = Random.Default
    ): MatchResult? {
        val m = state.matches.firstOrNull { it.id == matchId } ?: return null
        val tA = state.teams.firstOrNull { it.id == m.teamAId } ?: return null
        val tB = state.teams.firstOrNull { it.id == m.teamBId } ?: return null
        val byId = allPlayers.associateBy { it.id }
        val xiA = tA.playingXIIds.mapNotNull { byId[it] }.ifEmpty { tA.playerIds.mapNotNull { byId[it] }.take(11) }
        val xiB = tB.playingXIIds.mapNotNull { byId[it] }.ifEmpty { tB.playerIds.mapNotNull { byId[it] }.take(11) }
        val teamAObj = Team(tA.id, tA.name, tA.shortName, xiA)
        val teamBObj = Team(tB.id, tB.name, tB.shortName, xiB)
        val fixture = MatchFixture(m.matchNumber, tA.name, tA.id, tB.name, tB.id, "World League", if (m.stage == "GROUP") "Group ${m.group}" else m.stage)
        return SimulationEngine.runLimitedOversMatchSimulation(
            fixture, teamAObj, teamBObj, xiA, xiB, Format.WLT20, state.season, m.groundName, "Balanced Sporting Pitch", isWorldLeague = true, random = random
        )
    }

    fun updateWorldLeagueWithResult(
        state: WorldLeagueState,
        matchId: String,
        result: MatchResult,
        allPlayers: List<Player>
    ): WorldLeagueState {
        val matches = state.matches.toMutableList()
        val idx = matches.indexOfFirst { it.id == matchId }
        if (idx < 0) return state
        val m = matches[idx]
        matches[idx] = m.copy(
            winnerId = result.winnerId,
            resultSummary = result.resultText,
            isCompleted = true,
            result = result
        )

        // Update player tournament stats
        val pStats = state.playerStats.toMutableMap()
        if (!result.isAbandoned) {
            for (inn in result.innings) {
                for (bp in inn.batting) {
                    val cur = pStats[bp.playerId] ?: PlayerStats()
                    pStats[bp.playerId] = cur.copy(
                        inningsBatting = cur.inningsBatting + 1,
                        runs = cur.runs + bp.runs,
                        ballsFaced = cur.ballsFaced + bp.balls,
                        sixes = cur.sixes + bp.sixes,
                        fours = cur.fours + bp.fours,
                        highestScore = maxOf(cur.highestScore, bp.runs)
                    )
                }
                for (bw in inn.bowling) {
                    val cur = pStats[bw.playerId] ?: PlayerStats()
                    pStats[bw.playerId] = cur.copy(
                        inningsBowling = cur.inningsBowling + 1,
                        wickets = cur.wickets + bw.wickets,
                        runsConceded = cur.runsConceded + bw.runsConceded,
                        ballsBowled = cur.ballsBowled + bw.ballsBowled
                    )
                }
            }
        }

        // Update group standings
        val standings = state.standings.toMutableMap()
        if (m.stage == "GROUP") {
            val grpRows = standings[m.group].orEmpty().toMutableList()
            val innA = result.innings.firstOrNull { it.teamId == m.teamAId }
            val innB = result.innings.firstOrNull { it.teamId == m.teamBId }
            fun updateStanding(tId: String, rf: Int, bf: Int, ra: Int, ba: Int) {
                val rIdx = grpRows.indexOfFirst { it.teamId == tId }
                if (rIdx < 0) return
                val row = grpRows[rIdx]
                val won = result.winnerId == tId
                val tied = result.winnerId == null
                val lost = !tied && !won
                val nRf = row.runsFor + rf
                val nBf = row.oversForBalls + bf
                val nRa = row.runsAgainst + ra
                val nBa = row.oversAgainstBalls + ba
                val nrr = if (nBf > 0 && nBa > 0) {
                    CoreUtils.round2((nRf / (nBf / 6.0)) - (nRa / (nBa / 6.0)))
                } else 0.0
                grpRows[rIdx] = row.copy(
                    played = row.played + 1,
                    won = row.won + if (won) 1 else 0,
                    lost = row.lost + if (lost) 1 else 0,
                    tied = row.tied + if (tied) 1 else 0,
                    points = row.points + if (won) 2 else if (tied) 1 else 0,
                    runsFor = nRf,
                    oversForBalls = nBf,
                    runsAgainst = nRa,
                    oversAgainstBalls = nBa,
                    netRunRate = nrr
                )
            }
            updateStanding(m.teamAId, innA?.score ?: 0, innA?.balls ?: 0, innB?.score ?: 0, innB?.balls ?: 0)
            updateStanding(m.teamBId, innB?.score ?: 0, innB?.balls ?: 0, innA?.score ?: 0, innA?.balls ?: 0)
            grpRows.sortWith(compareByDescending<WorldLeagueStanding> { it.points }.thenByDescending { it.netRunRate }.thenByDescending { it.won })
            standings[m.group] = grpRows
        }

        // Advance tournament stage & seed knockouts
        var nextStage = state.stage
        var champId = state.championTeamId
        var champName = state.championTeamName
        var awards = state.awards

        val allGroupDone = matches.filter { it.stage == "GROUP" }.all { it.isCompleted }
        if (allGroupDone && nextStage == "GROUP") {
            nextStage = "QF"
            fun seed(grp: String, pos: Int): Pair<String, String> {
                val s = standings[grp]?.getOrNull(pos)
                return (s?.teamId.orEmpty()) to (s?.teamName.orEmpty())
            }
            val pairings = mapOf(
                "wl_QF1" to (seed("A", 0) to seed("B", 1)),
                "wl_QF2" to (seed("B", 0) to seed("A", 1)),
                "wl_QF3" to (seed("C", 0) to seed("D", 1)),
                "wl_QF4" to (seed("D", 0) to seed("C", 1))
            )
            for (i in matches.indices) {
                pairings[matches[i].id]?.let { (p1, p2) ->
                    matches[i] = matches[i].copy(teamAId = p1.first, teamAName = p1.second, teamBId = p2.first, teamBName = p2.second)
                }
            }
        }

        val allQfDone = matches.filter { it.stage == "QF" }.all { it.isCompleted }
        if (allQfDone && nextStage == "QF") {
            nextStage = "SF"
            fun qfWinner(id: String): Pair<String, String> {
                val q = matches.firstOrNull { it.id == id }
                val wid = q?.winnerId.orEmpty()
                val wname = state.teams.firstOrNull { it.id == wid }?.name.orEmpty()
                return wid to wname
            }
            val sf1 = qfWinner("wl_QF1") to qfWinner("wl_QF3")
            val sf2 = qfWinner("wl_QF2") to qfWinner("wl_QF4")
            for (i in matches.indices) {
                if (matches[i].id == "wl_SF1") matches[i] = matches[i].copy(teamAId = sf1.first.first, teamAName = sf1.first.second, teamBId = sf1.second.first, teamBName = sf1.second.second)
                if (matches[i].id == "wl_SF2") matches[i] = matches[i].copy(teamAId = sf2.first.first, teamAName = sf2.first.second, teamBId = sf2.second.first, teamBName = sf2.second.second)
            }
        }

        val allSfDone = matches.filter { it.stage == "SF" }.all { it.isCompleted }
        if (allSfDone && nextStage == "SF") {
            nextStage = "FINAL"
            fun sfWinner(id: String): Pair<String, String> {
                val s = matches.firstOrNull { it.id == id }
                val wid = s?.winnerId.orEmpty()
                val wname = state.teams.firstOrNull { it.id == wid }?.name.orEmpty()
                return wid to wname
            }
            val f1 = sfWinner("wl_SF1")
            val f2 = sfWinner("wl_SF2")
            for (i in matches.indices) {
                if (matches[i].id == "wl_FINAL") matches[i] = matches[i].copy(teamAId = f1.first, teamAName = f1.second, teamBId = f2.first, teamBName = f2.second)
            }
        }

        val finalMatch = matches.firstOrNull { it.id == "wl_FINAL" }
        if (finalMatch?.isCompleted == true) {
            nextStage = "COMPLETED"
            champId = finalMatch.winnerId
            champName = state.teams.firstOrNull { it.id == champId }?.name
            val byId = allPlayers.associateBy { it.id }
            val batLeader = pStats.entries.maxByOrNull { it.value.runs }
            val bowlLeader = pStats.entries.maxByOrNull { it.value.wickets }
            val mvpLeader = pStats.entries.maxByOrNull { it.value.runs + it.value.wickets * 22 }
            awards = WorldLeagueAwards(
                goldenBat = batLeader?.let { SeasonAwardWinner(it.key, byId[it.key]?.name ?: it.key, "", "", "${it.value.runs} runs", it.value.runs.toDouble()) },
                goldenBall = bowlLeader?.let { SeasonAwardWinner(it.key, byId[it.key]?.name ?: it.key, "", "", "${it.value.wickets} wkts", it.value.wickets.toDouble()) },
                mvp = mvpLeader?.let {
                    val pts = it.value.runs + it.value.wickets * 22.0
                    SeasonAwardWinner(it.key, byId[it.key]?.name ?: it.key, "", "", "${pts.toInt()} pts", pts)
                }
            )
        }

        return state.copy(
            stage = nextStage,
            matches = matches,
            standings = standings,
            championTeamId = champId,
            championTeamName = champName,
            awards = awards,
            playerStats = pStats
        )
    }
}
