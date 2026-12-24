package com.example.ui

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.CareerSaveData
import com.example.data.FieldingPresets
import com.example.data.GameConstants
import com.example.data.InitialData
import com.example.data.KitCatalog
import com.example.data.LoadingManager
import com.example.data.LocalSaveRepository
import com.example.data.PlayerRegistry
import com.example.data.SettingsPreferences
import com.example.data.SettingsState
import com.example.engine.CoreUtils
import com.example.engine.InactivePlayerStatsEngine
import com.example.engine.LineupManager
import com.example.engine.SeasonTransitionEngine
import com.example.engine.SimulationEngine
import com.example.model.AppState
import com.example.model.CareerScreen
import com.example.model.Format
import com.example.model.FormatKitPair
import com.example.model.MatchFixture
import com.example.model.MatchResult
import com.example.model.Player
import com.example.model.Standing
import com.example.model.Team
import com.example.model.WorldLeagueState
import com.example.model.TeamData
import com.example.model.TeamFormatLineups
import com.example.model.TeamKit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

object CareerActions {
    val CORE_FORMATS = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)

    fun isFormatComplete(save: CareerSaveData, format: Format): Boolean {
        val fixtures = save.schedule[format.name].orEmpty()
        if (fixtures.isEmpty()) return false
        val idx = save.currentMatchIndex[format.name] ?: 0
        return idx >= fixtures.size
    }

    fun getActiveTournamentFormat(save: CareerSaveData): Format {
        return CORE_FORMATS.firstOrNull { !isFormatComplete(save, it) } ?: Format.SHIELD
    }

    fun getNextFormatAfter(format: Format): Format? {
        val idx = CORE_FORMATS.indexOf(format)
        return if (idx in 0 until CORE_FORMATS.lastIndex) CORE_FORMATS[idx + 1] else null
    }

    fun isFormatUnlocked(save: CareerSaveData, format: Format): Boolean {
        val activeIdx = CORE_FORMATS.indexOf(getActiveTournamentFormat(save))
        val targetIdx = CORE_FORMATS.indexOf(format)
        return targetIdx in 0..activeIdx
    }

    fun changeFormat(save: CareerSaveData, format: Format): CareerSaveData {
        return save.copy(currentFormat = format)
    }

    fun restartTournament(save: CareerSaveData, targetFormat: Format?): CareerSaveData {
        val formatsToReset = if (targetFormat == null) CORE_FORMATS else listOf(targetFormat)
        val nextMatchIndex = save.currentMatchIndex.toMutableMap()
        val nextStandings = save.standings.toMutableMap()
        val nextResults = save.matchResults.toMutableMap()
        formatsToReset.forEach { fmt ->
            nextMatchIndex[fmt.name] = 0
            nextStandings[fmt.name] = save.teams.map { team ->
                Standing(teamId = team.id, teamName = team.name)
            }
            nextResults[fmt.name] = emptyList()
        }
        return save.copy(
            currentMatchIndex = nextMatchIndex,
            standings = nextStandings,
            matchResults = nextResults
        )
    }

    fun optimizeAllSquads(save: CareerSaveData): CareerSaveData {
        val nextLineups = save.lineups.toMutableMap()
        val nextPlayingXIs = save.playingXIs.toMutableMap()
        save.teams.forEach { team ->
            val teamMap = nextLineups[team.id].orEmpty().toMutableMap()
            CORE_FORMATS.forEach { fmt ->
                val presets = LineupManager.generateFormatPresets(team.squad, fmt)
                teamMap[fmt.name] = presets
                nextPlayingXIs["${team.id}_${fmt.name}"] = presets.lu1
            }
            nextLineups[team.id] = teamMap
        }
        return save.copy(lineups = nextLineups, playingXIs = nextPlayingXIs)
    }
}

data class AppUiState(
    val isLoading: Boolean = true,
    val appState: AppState = AppState.MAIN_MENU,
    val careerScreen: CareerScreen = CareerScreen.DASHBOARD,
    val careerBackStack: List<CareerScreen> = emptyList(),
    val showRoadmap: Boolean = false,
    val selectedPlayerId: String? = null,
    val comparePlayerId: String? = null,
    val selectedTeamId: String? = null,
    val hasSaveData: Boolean = false,
    val isJsonSaveReady: Boolean = false,
    val isDarkTheme: Boolean = true,
    val isFullscreen: Boolean = false,
    val careerSave: CareerSaveData? = null,
    val totalPlayers: Int = 0,
    val totalFieldPresets: Int = FieldingPresets.ALL.size,
    val totalGrounds: Int = InitialData.GROUNDS.size,
    val totalFixtures: Int = 0,
    val activeLiveFixture: MatchFixture? = null,
    val lastMatchResult: MatchResult? = null,
    val pendingMatchDayFixture: MatchFixture? = null,
    val autoSimSummary: List<MatchResult> = emptyList(),
    val preferredTransfersTab: String = "DIRECT_SIGN",
    val directSignTargetPlayerId: String? = null,
    val auctionEntryMode: String? = null, // null = hub, "DIRECT_SIGNING", "RETENTION"
    val feedbackMessage: String? = null
) {
    val selectedTeam: TeamData?
        get() = selectedTeamId?.let { InitialData.getTeamById(it) }

    val selectedPlayer: Player?
        get() = selectedPlayerId?.let { id -> careerSave?.allPlayers?.firstOrNull { it.id == id } }
}

class AppViewModel(application: Application) : AndroidViewModel(application) {
    private val prefs = application.getSharedPreferences(SettingsPreferences.PREFS_NAME, Context.MODE_PRIVATE)
    private val settingsPrefs = SettingsPreferences(application)
    private val saveRepository = LocalSaveRepository(application)

    private val _uiState = MutableStateFlow(AppUiState())
    val uiState: StateFlow<AppUiState> = _uiState.asStateFlow()
    val settingsState: StateFlow<SettingsState> = settingsPrefs.state

    init {
        viewModelScope.launch {
            LoadingManager.begin("boot", "Loading Franchise Data")
            val savedDark = settingsPrefs.state.value.darkThemeEnabled
            val savedTeamPref = prefs.getString(KEY_SELECTED_TEAM, null)

            val loadedSave = if (saveRepository.hasSave()) {
                saveRepository.loadCareer()
            } else {
                null
            }

            // If user had a Phase 1 team preference without a JSON save yet, upgrade it silently
            val effectiveSave = if (loadedSave != null) {
                loadedSave
            } else if (savedTeamPref != null && InitialData.getTeamById(savedTeamPref) != null) {
                buildInitialCareerSave(savedTeamPref).also { saveRepository.saveCareer(it) }
            } else {
                null
            }

            val totalPlayers = effectiveSave?.allPlayers?.size
                ?: withContext(Dispatchers.Default) { PlayerRegistry.getAllPlayers().size }
            val totalFixtures = effectiveSave?.schedule?.values?.sumOf { it.size } ?: 0
            val activeTeamId = effectiveSave?.userTeamId ?: savedTeamPref

            // Short boot reveal showcasing the animated Triquetra loader & fog artwork
            delay(900)
            LoadingManager.end("boot")
            _uiState.update {
                it.copy(
                    isLoading = false,
                    selectedTeamId = activeTeamId,
                    hasSaveData = activeTeamId != null && InitialData.getTeamById(activeTeamId) != null,
                    isJsonSaveReady = effectiveSave != null,
                    isDarkTheme = savedDark,
                    careerSave = effectiveSave,
                    totalPlayers = totalPlayers,
                    totalFixtures = totalFixtures
                )
            }
        }
    }

    fun openTeamSelection() {
        _uiState.update { it.copy(appState = AppState.TEAM_SELECTION, careerScreen = CareerScreen.DASHBOARD) }
    }

    fun selectTeam(teamId: String) {
        viewModelScope.launch {
            LoadingManager.begin("save-load", "Creating Career Save")
            val saveData = withContext(Dispatchers.Default) { buildInitialCareerSave(teamId) }
            val persisted = saveRepository.saveCareer(saveData)
            prefs.edit().putString(KEY_SELECTED_TEAM, teamId).apply()
            LoadingManager.end("save-load")

            _uiState.update {
                it.copy(
                    selectedTeamId = teamId,
                    hasSaveData = true,
                    isJsonSaveReady = persisted,
                    careerSave = saveData,
                    totalPlayers = saveData.allPlayers.size,
                    totalFixtures = saveData.schedule.values.sumOf { fixtures -> fixtures.size },
                    appState = AppState.AUCTION,
                    auctionEntryMode = null,
                    careerScreen = CareerScreen.DASHBOARD
                )
            }
        }
    }

    fun openPreCareerDirectSigning() {
        _uiState.update { it.copy(appState = AppState.AUCTION, auctionEntryMode = "DIRECT_SIGNING") }
    }

    fun openPreCareerMegaAuction() {
        _uiState.update { it.copy(appState = AppState.AUCTION, auctionEntryMode = "RETENTION") }
    }

    fun closePreCareerAuctionSubMode() {
        _uiState.update { it.copy(appState = AppState.AUCTION, auctionEntryMode = null) }
    }

    fun skipToCareerHub() {
        _uiState.update {
            it.copy(
                appState = AppState.CAREER_HUB,
                auctionEntryMode = null,
                careerScreen = CareerScreen.DASHBOARD
            )
        }
    }

    fun commitPreCareerAuction(updatedTeams: List<Team>, shortlistIds: List<String>) {
        commitAuctionTeams(updatedTeams, shortlistIds)
        _uiState.update {
            it.copy(
                appState = AppState.CAREER_HUB,
                auctionEntryMode = null,
                careerScreen = CareerScreen.DASHBOARD
            )
        }
    }

    fun resumeCareer() {
        if (_uiState.value.hasSaveData) {
            _uiState.update { it.copy(appState = AppState.CAREER_HUB, careerScreen = CareerScreen.DASHBOARD) }
        }
    }

    fun returnToMainMenu() {
        _uiState.update { it.copy(appState = AppState.MAIN_MENU, careerScreen = CareerScreen.DASHBOARD) }
    }

    fun openCareerScreen(screen: CareerScreen, playerId: String? = null) {
        _uiState.update { state ->
            val nextStack = if (screen == CareerScreen.DASHBOARD) {
                emptyList()
            } else if (state.careerScreen != screen) {
                (state.careerBackStack + state.careerScreen).takeLast(16)
            } else {
                state.careerBackStack
            }
            state.copy(
                careerScreen = screen,
                careerBackStack = nextStack,
                showRoadmap = false,
                selectedPlayerId = playerId ?: if (screen == CareerScreen.EDITOR) null else state.selectedPlayerId
            )
        }
    }

    fun popCareerScreen() {
        _uiState.update { state ->
            if (state.showRoadmap) {
                return@update state.copy(showRoadmap = false)
            }
            val previous = state.careerBackStack.lastOrNull()
            if (previous != null) {
                state.copy(
                    careerScreen = previous,
                    careerBackStack = state.careerBackStack.dropLast(1)
                )
            } else {
                state.copy(careerScreen = CareerScreen.DASHBOARD, careerBackStack = emptyList())
            }
        }
    }

    fun openRoadmap() {
        _uiState.update { it.copy(showRoadmap = true) }
    }

    fun closeRoadmap() {
        _uiState.update { it.copy(showRoadmap = false) }
    }

    fun changeFormat(format: Format) {
        val current = _uiState.value.careerSave ?: return
        val activeFmt = CareerActions.getActiveTournamentFormat(current)
        if (!CareerActions.isFormatUnlocked(current, format)) {
            _uiState.update {
                it.copy(
                    feedbackMessage = "${format.shortLabel} is locked! Finish ${activeFmt.shortLabel} first (order: T10 → T20 → ODI → FC)."
                )
            }
            return
        }
        val next = CareerActions.changeFormat(current, format)
        persistSave(nextSave = next, feedback = "Viewing ${format.displayName}")
    }

    fun advanceToNextFormat() {
        val current = _uiState.value.careerSave ?: return
        val activeFmt = CareerActions.getActiveTournamentFormat(current)
        if (!CareerActions.isFormatComplete(current, activeFmt)) {
            _uiState.update {
                it.copy(feedbackMessage = "Complete all ${activeFmt.shortLabel} fixtures before advancing.")
            }
            return
        }
        val nextFmt = CareerActions.getNextFormatAfter(activeFmt)
        if (nextFmt != null) {
            val next = current.copy(currentFormat = nextFmt)
            persistSave(nextSave = next, feedback = "Tournament unlocked: ${nextFmt.displayName}!")
        } else {
            openCareerScreen(CareerScreen.SEASON_TRANSITION)
        }
    }

    fun openTransfersDirectSign(targetPlayerId: String? = null) {
        _uiState.update { state ->
            val nextStack = if (state.careerScreen != CareerScreen.TRANSFERS) {
                (state.careerBackStack + state.careerScreen).takeLast(16)
            } else {
                state.careerBackStack
            }
            state.copy(
                preferredTransfersTab = "DIRECT_SIGN",
                directSignTargetPlayerId = targetPlayerId,
                careerScreen = CareerScreen.TRANSFERS,
                careerBackStack = nextStack,
                showRoadmap = false
            )
        }
    }

    fun clearDirectSignTarget() {
        _uiState.update { it.copy(directSignTargetPlayerId = null) }
    }

    fun optimizeAllSquads() {
        val current = _uiState.value.careerSave ?: return
        viewModelScope.launch {
            val updated = withContext(Dispatchers.Default) { CareerActions.optimizeAllSquads(current) }
            persistSave(
                nextSave = updated,
                feedback = "Optimized playing XIs for all ${updated.teams.size} squads across 4 formats"
            )
        }
    }

    fun restartTournament(targetFormat: Format?) {
        val current = _uiState.value.careerSave ?: return
        val updated = CareerActions.restartTournament(current, targetFormat)
        val label = targetFormat?.displayName ?: "All tournaments"
        persistSave(nextSave = updated, feedback = "$label restarted to Match Day 1")
    }

    fun saveCareerNow() {
        val current = _uiState.value.careerSave ?: return
        persistSave(nextSave = current, feedback = "Career saved locally on device")
    }

    fun reloadCareerNow() {
        viewModelScope.launch {
            val loaded = saveRepository.loadCareer()
            if (loaded != null) {
                _uiState.update {
                    it.copy(
                        careerSave = loaded,
                        selectedTeamId = loaded.userTeamId,
                        hasSaveData = true,
                        isJsonSaveReady = true,
                        totalPlayers = loaded.allPlayers.size,
                        totalFixtures = loaded.schedule.values.sumOf { f -> f.size },
                        feedbackMessage = "Local career save reloaded"
                    )
                }
            } else {
                _uiState.update { it.copy(feedbackMessage = "No saved career file found") }
            }
        }
    }

    fun updateSettings(transform: (SettingsState) -> SettingsState) {
        settingsPrefs.update(transform)
        val updated = settingsPrefs.state.value
        _uiState.update { it.copy(isDarkTheme = updated.darkThemeEnabled) }
    }

    fun clearFeedback() {
        _uiState.update { it.copy(feedbackMessage = null) }
    }

    fun viewPlayer(player: Player) {
        _uiState.update { state ->
            val nextStack = if (state.careerScreen != CareerScreen.PLAYER_PROFILE) {
                (state.careerBackStack + state.careerScreen).takeLast(16)
            } else {
                state.careerBackStack
            }
            state.copy(
                selectedPlayerId = player.id,
                careerScreen = CareerScreen.PLAYER_PROFILE,
                careerBackStack = nextStack,
                showRoadmap = false
            )
        }
    }

    fun editPlayer(player: Player) {
        _uiState.update { state ->
            val nextStack = if (state.careerScreen != CareerScreen.EDITOR) {
                (state.careerBackStack + state.careerScreen).takeLast(16)
            } else {
                state.careerBackStack
            }
            state.copy(
                selectedPlayerId = player.id,
                careerScreen = CareerScreen.EDITOR,
                careerBackStack = nextStack,
                showRoadmap = false
            )
        }
    }

    fun comparePlayer(player: Player) {
        _uiState.update { state ->
            val nextStack = if (state.careerScreen != CareerScreen.COMPARISON) {
                (state.careerBackStack + state.careerScreen).takeLast(16)
            } else {
                state.careerBackStack
            }
            state.copy(
                comparePlayerId = player.id,
                careerScreen = CareerScreen.COMPARISON,
                careerBackStack = nextStack,
                showRoadmap = false
            )
        }
    }

    fun savePlayer(updated: Player, isNew: Boolean) {
        val current = _uiState.value.careerSave ?: return
        val nextPlayers = if (isNew || current.allPlayers.none { it.id == updated.id }) {
            current.allPlayers + updated
        } else {
            current.allPlayers.map { if (it.id == updated.id) updated else it }
        }
        val nextTeams = current.teams.map { team ->
            if (team.squad.any { it.id == updated.id }) {
                team.copy(squad = team.squad.map { if (it.id == updated.id) updated else it })
            } else {
                team
            }
        }
        val nextSave = current.copy(allPlayers = nextPlayers, teams = nextTeams)
        persistSave(nextSave, selectedPlayerId = updated.id)
    }

    fun saveKit(teamId: String, format: Format, slot: String, kit: TeamKit, applyAllFormats: Boolean) {
        val current = _uiState.value.careerSave ?: return
        val nextTeams = current.teams.map { team ->
            if (team.id != teamId) return@map team
            val normalized = KitCatalog.normalizeToRichKit(kit, team)
            val map = team.kitsByFormat.toMutableMap()
            val targets = if (applyAllFormats) KitCatalog.STUDIO_FORMAT_SEQUENCE else listOf(format)
            targets.forEach { fmt ->
                val existingPair = map[fmt] ?: FormatKitPair(
                    homeKit = KitCatalog.getTeamFormatKit(team, fmt, "homeKit"),
                    awayKit = KitCatalog.getTeamFormatKit(team, fmt, "awayKit")
                )
                map[fmt] = if (slot == "awayKit") existingPair.copy(awayKit = normalized)
                else existingPair.copy(homeKit = normalized)
            }
            team.copy(
                kit = if (slot == "homeKit") normalized else team.kit,
                primaryColor = if (slot == "homeKit") normalized.primaryColor else team.primaryColor,
                secondaryColor = if (slot == "homeKit") normalized.secondaryColor else team.secondaryColor,
                kitsByFormat = map
            )
        }
        persistSave(current.copy(teams = nextTeams))
    }

    fun updateLineups(teamId: String, format: Format, updated: TeamFormatLineups) {
        val current = _uiState.value.careerSave ?: return
        val teamMap = current.lineups[teamId].orEmpty().toMutableMap()
        teamMap[format.name] = updated
        val allLineups = current.lineups.toMutableMap()
        allLineups[teamId] = teamMap

        val activeXI = when (updated.active) {
            "LU2" -> updated.lu2
            "LU3" -> updated.lu3
            else -> updated.lu1
        }
        val playingXIs = current.playingXIs.toMutableMap()
        playingXIs["${teamId}_${format.name}"] = activeXI

        persistSave(current.copy(lineups = allLineups, playingXIs = playingXIs))
    }

    fun updateCaptain(teamId: String, format: Format, playerId: String, isVice: Boolean) {
        val current = _uiState.value.careerSave ?: return
        val nextTeams = current.teams.map { team ->
            if (team.id != teamId) return@map team
            if (isVice) {
                team.copy(viceCaptains = team.viceCaptains + (format to playerId))
            } else {
                team.copy(captains = team.captains + (format to playerId))
            }
        }
        persistSave(current.copy(teams = nextTeams))
    }

    fun updateSponsorship(format: Format, sponsorship: com.example.model.Sponsorship) {
        val current = _uiState.value.careerSave ?: return
        val nextSponsors = current.sponsorships + (format.name to sponsorship)
        persistSave(
            nextSave = current.copy(sponsorships = nextSponsors),
            feedback = "Saved ${sponsorship.sponsorName} deal for ${format.shortLabel}"
        )
    }

    fun commitAuctionTeams(updatedTeams: List<Team>, shortlistIds: List<String>) {
        val current = _uiState.value.careerSave ?: return
        val updatedById = mutableMapOf<String, Player>()
        updatedTeams.forEach { team ->
            team.squad.forEach { p ->
                updatedById[p.id] = p.copy(teamName = team.name)
            }
        }
        val nextAllPlayers = current.allPlayers.map { p ->
            updatedById[p.id] ?: p.copy(teamName = null)
        }
        val existingMarket = current.transferMarket ?: com.example.model.TransferMarketState(season = current.currentSeason)
        val nextMarket = existingMarket.copy(
            seasonForeignShortlistIds = shortlistIds,
            playerContractPrices = nextAllPlayers.associate { it.id to it.contractPrice }
        )
        persistSave(
            nextSave = current.copy(
                teams = updatedTeams,
                allPlayers = nextAllPlayers,
                transferMarket = nextMarket
            ),
            feedback = "Auction squads & purses committed to career save!"
        )
    }

    fun updateTransferMarketSave(updatedSave: CareerSaveData, feedback: String) {
        persistSave(nextSave = updatedSave, feedback = feedback)
    }

    fun simulateNextMatch() {
        val current = _uiState.value.careerSave ?: return
        val activeFmt = CareerActions.getActiveTournamentFormat(current)
        val working = if (current.currentFormat != activeFmt) current.copy(currentFormat = activeFmt) else current
        viewModelScope.launch {
            val (nextSave, result) = withContext(Dispatchers.Default) {
                SimulationEngine.simulateNextMatch(working)
            }
            val msg = result?.let { "${it.matchNumber}: ${it.resultText}" }
                ?: "No remaining scheduled matches in ${activeFmt.shortLabel}"
            persistSave(nextSave = nextSave, feedback = msg)
        }
    }

    fun simulateFixture(fixture: MatchFixture) {
        val current = _uiState.value.careerSave ?: return
        val activeFmt = CareerActions.getActiveTournamentFormat(current)
        if (current.currentFormat != activeFmt) {
            _uiState.update {
                it.copy(feedbackMessage = "Only ${activeFmt.shortLabel} is active! Finish it before playing ${current.currentFormat.shortLabel}.")
            }
            return
        }
        viewModelScope.launch {
            val outcome = withContext(Dispatchers.Default) {
                var cur = current
                val fmtKey = activeFmt.name
                val targetIdx = cur.schedule[fmtKey].orEmpty().indexOfFirst { it.matchNumber == fixture.matchNumber }
                if (targetIdx < 0) return@withContext null
                val simmedBefore = mutableListOf<MatchResult>()
                // Enforce strict order: auto-sim all earlier unplayed AI fixtures first
                while ((cur.currentMatchIndex[fmtKey] ?: 0) < targetIdx) {
                    val idx = cur.currentMatchIndex[fmtKey] ?: 0
                    val earlier = cur.schedule[fmtKey]?.getOrNull(idx) ?: break
                    if (earlier.teamAId.isBlank() || earlier.teamBId.isBlank()) break
                    val earlierRes = SimulationEngine.runSimulationForCurrentFormat(cur, earlier) ?: break
                    cur = SimulationEngine.updateStatsFromMatch(cur, earlierRes)
                    simmedBefore.add(earlierRes)
                }
                val liveFixture = cur.schedule[fmtKey]?.getOrNull(targetIdx) ?: fixture
                if (liveFixture.teamAId.isBlank() || liveFixture.teamBId.isBlank()) return@withContext null
                val res = SimulationEngine.runSimulationForCurrentFormat(cur, liveFixture) ?: return@withContext null
                Triple(SimulationEngine.updateStatsFromMatch(cur, res), res, simmedBefore.size)
            }
            if (outcome != null) {
                val extra = if (outcome.third > 0) " (+${outcome.third} earlier auto-simmed)" else ""
                persistSave(
                    nextSave = outcome.first,
                    feedback = "${fixture.matchNumber}: ${outcome.second.resultText}$extra"
                )
            }
        }
    }

    fun simulateRemainingRoundRobin() {
        val current = _uiState.value.careerSave ?: return
        val activeFmt = CareerActions.getActiveTournamentFormat(current)
        val working = if (current.currentFormat != activeFmt) current.copy(currentFormat = activeFmt) else current
        viewModelScope.launch {
            val (updated, count) = withContext(Dispatchers.Default) {
                var cur = working
                val fmtKey = activeFmt.name
                val fixtures = cur.schedule[fmtKey].orEmpty()
                var simCount = 0
                while (simCount < fixtures.size) {
                    val idx = cur.currentMatchIndex[fmtKey] ?: 0
                    val fx = cur.schedule[fmtKey]?.getOrNull(idx) ?: break
                    if (fx.teamAId.isBlank() || fx.teamBId.isBlank()) break
                    val res = SimulationEngine.runSimulationForCurrentFormat(cur, fx) ?: break
                    cur = SimulationEngine.updateStatsFromMatch(cur, res)
                    simCount++
                    if (SimulationEngine.isKnockoutGroup(fx.group) && fx.matchNumber.equals("Final", ignoreCase = true)) break
                }
                cur to simCount
            }
            val nextFmt = CareerActions.getNextFormatAfter(activeFmt)
            val tail = if (CareerActions.isFormatComplete(updated, activeFmt)) {
                if (nextFmt != null) " • ${nextFmt.shortLabel} ready!" else " • Season ready for transition!"
            } else ""
            persistSave(
                nextSave = updated,
                feedback = if (count > 0) "Simulated $count ${activeFmt.shortLabel} matches$tail" else "Format schedule complete$tail"
            )
        }
    }

    fun completeSeasonTransition() {
        val current = _uiState.value.careerSave ?: return
        viewModelScope.launch {
            LoadingManager.begin("save-load", "Rolling Over to Season ${current.currentSeason + 1}")
            val next = withContext(Dispatchers.Default) {
                SeasonTransitionEngine.completeSeasonTransition(current)
            }
            LoadingManager.end("save-load")
            persistSave(
                nextSave = next,
                feedback = "Welcome to Season ${next.currentSeason}! Awards archived & draft pools ready."
            )
        }
    }

    fun updateWorldLeague(nextWl: WorldLeagueState, feedback: String) {
        val current = _uiState.value.careerSave ?: return
        persistSave(nextSave = current.copy(worldLeague = nextWl), feedback = feedback)
    }

    /**
     * "Take Me To My Match": automatically simulates ALL intervening AI matches in strict
     * schedule order up to the user's next unplayed fixture (or specified fixture), then
     * opens the MatchDay pre-match popup.
     */
    fun takeMeToMyMatch(requestedFixture: MatchFixture? = null) {
        val current = _uiState.value.careerSave ?: return
        val activeFmt = CareerActions.getActiveTournamentFormat(current)
        if (current.currentFormat != activeFmt) {
            _uiState.update {
                it.copy(feedbackMessage = "Only ${activeFmt.shortLabel} is active right now! Finish it to unlock ${current.currentFormat.shortLabel}.")
            }
            return
        }
        val fmtKey = activeFmt.name
        val fixtures = current.schedule[fmtKey].orEmpty()
        val startIdx = current.currentMatchIndex[fmtKey] ?: 0
        if (startIdx >= fixtures.size) {
            val nextFmt = CareerActions.getNextFormatAfter(activeFmt)
            _uiState.update {
                it.copy(
                    feedbackMessage = if (nextFmt != null) "${activeFmt.shortLabel} complete! Advance to ${nextFmt.shortLabel}." else "Season complete! Proceed to End of Season."
                )
            }
            return
        }

        viewModelScope.launch {
            val outcome = withContext(Dispatchers.Default) {
                var cur = current
                val simmed = mutableListOf<MatchResult>()
                val targetIndex = if (requestedFixture != null) {
                    cur.schedule[fmtKey].orEmpty().indexOfFirst { it.matchNumber == requestedFixture.matchNumber }
                } else {
                    val userTeamId = cur.userTeamId
                    val found = cur.schedule[fmtKey].orEmpty().drop(startIdx).indexOfFirst {
                        it.teamAId == userTeamId || it.teamBId == userTeamId
                    }
                    if (found >= 0) startIdx + found else startIdx
                }

                if (targetIndex < 0) return@withContext null

                // Auto-simulate all earlier matches before targetIndex strictly in order
                while ((cur.currentMatchIndex[fmtKey] ?: 0) < targetIndex) {
                    val idx = cur.currentMatchIndex[fmtKey] ?: 0
                    val earlier = cur.schedule[fmtKey]?.getOrNull(idx) ?: break
                    if (earlier.teamAId.isBlank() || earlier.teamBId.isBlank()) break
                    val res = SimulationEngine.runSimulationForCurrentFormat(cur, earlier) ?: break
                    cur = SimulationEngine.updateStatsFromMatch(cur, res)
                    simmed.add(res)
                }

                val readyFixture = cur.schedule[fmtKey]?.getOrNull(targetIndex)
                Triple(cur, readyFixture, simmed)
            }

            if (outcome == null || outcome.second == null) {
                _uiState.update { it.copy(feedbackMessage = "No upcoming playable fixture found in ${activeFmt.shortLabel}.") }
                return@launch
            }

            val updatedSave = outcome.first
            val readyFixture = outcome.second!!
            val simmedList = outcome.third
            val ok = saveRepository.saveCareer(updatedSave)
            _uiState.update { state ->
                state.copy(
                    careerSave = updatedSave,
                    isJsonSaveReady = ok,
                    totalPlayers = updatedSave.allPlayers.size,
                    totalFixtures = updatedSave.schedule.values.sumOf { it.size },
                    pendingMatchDayFixture = readyFixture,
                    autoSimSummary = simmedList,
                    feedbackMessage = if (simmedList.isNotEmpty()) {
                        "Auto-simulated ${simmedList.size} earlier match${if (simmedList.size == 1) "" else "es"} • Match ${readyFixture.matchNumber} ready!"
                    } else null
                )
            }
        }
    }

    fun openMatchDayPopup(fixture: MatchFixture) {
        takeMeToMyMatch(requestedFixture = fixture)
    }

    fun dismissMatchDayPopup() {
        _uiState.update { it.copy(pendingMatchDayFixture = null, autoSimSummary = emptyList()) }
    }

    fun confirmMatchDayPlayLive() {
        val fx = _uiState.value.pendingMatchDayFixture ?: return
        _uiState.update { it.copy(pendingMatchDayFixture = null, autoSimSummary = emptyList()) }
        startLiveMatch(fx)
    }

    fun confirmMatchDaySim() {
        val fx = _uiState.value.pendingMatchDayFixture ?: return
        _uiState.update { it.copy(pendingMatchDayFixture = null, autoSimSummary = emptyList()) }
        simulateFixture(fx)
    }

    fun updateSaveFromMatchDay(updatedSave: CareerSaveData, feedback: String? = null) {
        persistSave(nextSave = updatedSave, feedback = feedback)
    }

    fun startLiveMatch(fixture: MatchFixture) {
        _uiState.update { state ->
            val nextStack = if (state.careerScreen != CareerScreen.LIVE_MATCH) {
                (state.careerBackStack + state.careerScreen).takeLast(16)
            } else {
                state.careerBackStack
            }
            state.copy(
                activeLiveFixture = fixture,
                pendingMatchDayFixture = null,
                autoSimSummary = emptyList(),
                careerScreen = CareerScreen.LIVE_MATCH,
                careerBackStack = nextStack,
                showRoadmap = false
            )
        }
    }

    fun startNextLiveMatch() {
        val current = _uiState.value.careerSave ?: return
        val activeFmt = CareerActions.getActiveTournamentFormat(current)
        if (current.currentFormat != activeFmt) {
            _uiState.update {
                it.copy(feedbackMessage = "Only ${activeFmt.shortLabel} is active! Complete it before playing ${current.currentFormat.shortLabel}.")
            }
            return
        }
        val fmtKey = activeFmt.name
        val fixtures = current.schedule[fmtKey].orEmpty()
        val idx = current.currentMatchIndex[fmtKey] ?: 0
        val nextFixture = fixtures.drop(idx).firstOrNull {
            it.teamAId.isNotBlank() && it.teamBId.isNotBlank()
        }
        if (nextFixture != null) {
            takeMeToMyMatch(requestedFixture = nextFixture)
        } else {
            _uiState.update {
                it.copy(feedbackMessage = "No remaining scheduled matches in ${activeFmt.shortLabel}")
            }
        }
    }

    fun completeLiveMatch(result: MatchResult) {
        val current = _uiState.value.careerSave ?: return
        viewModelScope.launch {
            val nextSave = withContext(Dispatchers.Default) {
                SimulationEngine.updateStatsFromMatch(current, result)
            }
            _uiState.update { state ->
                val prev = state.careerBackStack.lastOrNull() ?: CareerScreen.DASHBOARD
                state.copy(
                    careerSave = nextSave,
                    totalPlayers = nextSave.allPlayers.size,
                    totalFixtures = nextSave.schedule.values.sumOf { f -> f.size },
                    activeLiveFixture = null,
                    lastMatchResult = result,
                    careerScreen = prev,
                    careerBackStack = if (state.careerBackStack.isNotEmpty()) state.careerBackStack.dropLast(1) else emptyList(),
                    feedbackMessage = "${result.matchNumber}: ${result.resultText}"
                )
            }
            val ok = saveRepository.saveCareer(nextSave)
            _uiState.update { it.copy(isJsonSaveReady = ok) }
        }
    }

    private fun persistSave(
        nextSave: CareerSaveData,
        selectedPlayerId: String? = null,
        feedback: String? = null
    ) {
        _uiState.update {
            it.copy(
                careerSave = nextSave,
                totalPlayers = nextSave.allPlayers.size,
                totalFixtures = nextSave.schedule.values.sumOf { f -> f.size },
                selectedPlayerId = selectedPlayerId ?: it.selectedPlayerId,
                feedbackMessage = feedback ?: it.feedbackMessage
            )
        }
        viewModelScope.launch {
            val ok = saveRepository.saveCareer(nextSave)
            _uiState.update { it.copy(isJsonSaveReady = ok) }
        }
    }

    fun resetAllData() {
        viewModelScope.launch {
            saveRepository.deleteSave()
            prefs.edit().remove(KEY_SELECTED_TEAM).apply()
            val playerCount = withContext(Dispatchers.Default) { PlayerRegistry.getAllPlayers().size }
            _uiState.update {
                it.copy(
                    selectedTeamId = null,
                    selectedPlayerId = null,
                    comparePlayerId = null,
                    hasSaveData = false,
                    isJsonSaveReady = false,
                    careerSave = null,
                    totalPlayers = playerCount,
                    totalFixtures = 0,
                    activeLiveFixture = null,
                    lastMatchResult = null,
                    appState = AppState.MAIN_MENU,
                    careerScreen = CareerScreen.DASHBOARD,
                    careerBackStack = emptyList(),
                    showRoadmap = false,
                    feedbackMessage = null
                )
            }
        }
    }

    fun toggleTheme() {
        val next = !_uiState.value.isDarkTheme
        settingsPrefs.update { it.copy(darkThemeEnabled = next) }
        _uiState.update { it.copy(isDarkTheme = next) }
    }

    fun toggleFullscreen() {
        _uiState.update { it.copy(isFullscreen = !it.isFullscreen) }
    }

    private fun buildInitialCareerSave(userTeamId: String): CareerSaveData {
        val rawPlayers = PlayerRegistry.getAllPlayers()
        val squadAssignments = mutableMapOf<String, String>()
        InitialData.PRE_BUILT_SQUADS.forEach { (teamId, playerIds) ->
            val teamName = InitialData.getTeamById(teamId)?.name
            if (teamName != null) {
                playerIds.forEach { pid -> squadAssignments[pid] = teamName }
            }
        }

        val playersWithTeams = rawPlayers.map { player ->
            val assignedTeam = squadAssignments[player.id]
            if (assignedTeam != null) player.copy(teamName = assignedTeam) else player
        }
        val seededPlayers = InactivePlayerStatsEngine.populateStatsForInactivePlayers(playersWithTeams)
        val playerById = seededPlayers.associateBy { it.id }

        val rawTeams = InitialData.TEAMS.map { td ->
            val squad = InitialData.PRE_BUILT_SQUADS[td.id]
                .orEmpty()
                .mapNotNull { pid -> playerById[pid] }
            Team(
                id = td.id,
                name = td.name,
                shortName = td.shortCode,
                squad = squad,
                purse = GameConstants.STARTING_PURSE_CR,
                primaryColor = td.primaryColorHex,
                secondaryColor = td.secondaryColorHex,
                kit = td.kit
            )
        }
        val teams = InactivePlayerStatsEngine.autoAssignTeamCaptainsAndViceCaptains(rawTeams)

        val coreFormats = listOf(Format.T10, Format.T20, Format.ODI, Format.SHIELD)
        val schedule = coreFormats.associate { format ->
            format.name to CoreUtils.generateLeagueSchedule(
                teams = teams,
                format = format,
                doubleRoundRobin = format != Format.T10,
                season = 1
            )
        }
        val standings = coreFormats.associate { format ->
            format.name to teams.map { team ->
                Standing(teamId = team.id, teamName = team.name)
            }
        }
        val currentMatchIndex = coreFormats.associate { it.name to 0 }
        val sponsorships = InitialData.INITIAL_SPONSORSHIPS.mapKeys { it.key.name }

        return CareerSaveData(
            userTeamId = userTeamId,
            currentSeason = 1,
            currentFormat = Format.T10,
            popularity = 50,
            isDoubleRoundRobin = true,
            teams = teams,
            allPlayers = seededPlayers,
            schedule = schedule,
            currentMatchIndex = currentMatchIndex,
            standings = standings,
            playingXIs = emptyMap(),
            sponsorships = sponsorships,
            news = InitialData.INITIAL_NEWS
        )
    }

    companion object {
        private const val KEY_SELECTED_TEAM = "selected_team_id"
    }
}
