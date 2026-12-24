package com.example.ui.screens.career

import androidx.activity.compose.BackHandler
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.PersonSearch
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.PersonSearch
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.InitialData
import com.example.data.SettingsState
import com.example.model.CareerScreen
import com.example.model.Format
import com.example.model.Player
import com.example.model.TeamFormatLineups
import com.example.model.TeamKit
import com.example.ui.AppUiState
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.data.CareerSaveData
import com.example.model.MatchFixture
import com.example.model.MatchResult
import com.example.model.Sponsorship
import com.example.model.Team
import com.example.model.WorldLeagueState
import com.example.ui.screens.MigrationHubScreen
import com.example.ui.screens.league.AwardsRecordsScreen
import com.example.ui.screens.league.ScheduleScreen
import com.example.ui.screens.league.SeasonTransitionHubScreen
import com.example.ui.screens.league.StandingsScreen
import com.example.ui.screens.league.StatsScreen
import com.example.ui.screens.league.WorldLeagueScreen
import com.example.ui.screens.market.AuctionRoomScreen
import com.example.ui.screens.market.SponsorRoomScreen
import com.example.ui.screens.market.TransfersScreen
import com.example.model.PressConferenceTopic
import com.example.ui.screens.match.LiveMatchScreen
import com.example.ui.screens.match.MatchDayModal
import com.example.ui.screens.match.MatchResultScreen
import com.example.ui.screens.social.FloatingPressBuddy
import com.example.ui.screens.social.NewsScreen
import com.example.ui.screens.social.PressConferenceModal
import com.example.ui.screens.social.SikeShareScreen
import com.example.ui.screens.squad.ComparisonScreen
import com.example.ui.screens.squad.JerseyEditorScreen
import com.example.ui.screens.squad.LineupsScreen
import com.example.ui.screens.squad.PlayerDatabaseScreen
import com.example.ui.screens.squad.PlayerEditorScreen
import com.example.ui.screens.squad.PlayerProfileScreen
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBg
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.BroadcastSurface
import com.example.ui.theme.DarkMuted

private data class CareerNavItem(
    val screen: CareerScreen,
    val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val testTag: String
)

private val CAREER_NAV_ITEMS = listOf(
    CareerNavItem(CareerScreen.DASHBOARD, R.string.nav_home, Icons.Filled.Home, Icons.Outlined.Home, "nav_home"),
    CareerNavItem(CareerScreen.LINEUPS, R.string.nav_lineups, Icons.Filled.Groups, Icons.Outlined.Groups, "nav_lineups"),
    CareerNavItem(CareerScreen.PLAYER_DATABASE, R.string.nav_database, Icons.Filled.PersonSearch, Icons.Outlined.PersonSearch, "nav_database"),
    CareerNavItem(CareerScreen.EDITOR, R.string.nav_editor, Icons.Filled.Edit, Icons.Outlined.Edit, "nav_editor"),
    CareerNavItem(CareerScreen.SETTINGS, R.string.nav_settings, Icons.Filled.Settings, Icons.Outlined.Settings, "nav_settings")
)

@Composable
fun CareerHubScreen(
    state: AppUiState,
    settings: SettingsState,
    showRoadmap: Boolean,
    onOpenScreen: (CareerScreen) -> Unit,
    onNavigateBack: () -> Unit,
    onOpenRoadmap: () -> Unit,
    onCloseRoadmap: () -> Unit,
    onChangeFormat: (Format) -> Unit,
    onAdvanceToNextFormat: () -> Unit = {},
    onOptimizeAllSquads: () -> Unit,
    onRestartTournament: (Format?) -> Unit,
    onUpdateSettings: ((SettingsState) -> SettingsState) -> Unit,
    onSaveLocal: () -> Unit,
    onReloadSave: () -> Unit,
    onSavePlayer: (Player, Boolean) -> Unit,
    onSaveKit: (String, Format, String, TeamKit, Boolean) -> Unit,
    onUpdateLineups: (String, Format, TeamFormatLineups) -> Unit,
    onUpdateCaptain: (String, Format, String, Boolean) -> Unit,
    onSaveSponsorship: (Format, Sponsorship) -> Unit,
    onCommitAuction: (List<Team>, List<String>) -> Unit,
    onUpdateMarketSave: (CareerSaveData, String) -> Unit,
    onSimulateNextMatch: () -> Unit,
    onSimulateFixture: (MatchFixture) -> Unit,
    onSimulateRoundRobin: () -> Unit,
    onCompleteSeasonTransition: () -> Unit,
    onUpdateWorldLeague: (WorldLeagueState, String) -> Unit,
    onStartLiveMatch: (MatchFixture) -> Unit,
    onStartNextLiveMatch: () -> Unit,
    onTakeMeToMyMatch: () -> Unit = onStartNextLiveMatch,
    onConfirmMatchDayPlayLive: () -> Unit = {},
    onConfirmMatchDaySim: () -> Unit = {},
    onDismissMatchDayPopup: () -> Unit = {},
    onOpenDirectSign: (String?) -> Unit = { onOpenScreen(CareerScreen.TRANSFERS) },
    onClearDirectSignTarget: () -> Unit = {},
    onCompleteLiveMatch: (MatchResult) -> Unit,
    onViewPlayer: (Player) -> Unit,
    onEditPlayer: (Player) -> Unit,
    onComparePlayer: (Player) -> Unit,
    onChangeTeam: () -> Unit,
    onReturnToMenu: () -> Unit,
    onDeleteAllData: () -> Unit,
    onClearFeedback: () -> Unit
) {
    val snackbarHostState = remember { SnackbarHostState() }
    var activePressTopic by remember { mutableStateOf<PressConferenceTopic?>(null) }
    val feedback = state.feedbackMessage
    LaunchedEffect(feedback) {
        if (feedback != null) {
            snackbarHostState.showSnackbar(feedback)
            onClearFeedback()
        }
    }

    val save = state.careerSave
    val selectedTeam = state.selectedTeam ?: InitialData.TEAMS.first()
    val userTeamKit = save?.teams?.firstOrNull { it.id == selectedTeam.id }?.kit ?: selectedTeam.kit

    BackHandler(enabled = activePressTopic != null || showRoadmap || state.careerScreen != CareerScreen.DASHBOARD) {
        if (activePressTopic != null) {
            activePressTopic = null
        } else if (showRoadmap) {
            onCloseRoadmap()
        } else {
            onNavigateBack()
        }
    }

    // ErrorBoundary-style recovery state if career data failed to load
    if (save == null) {
        BroadcastStudioBackdrop {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .windowInsetsPadding(WindowInsets.safeDrawing)
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                BroadcastGlassCard(cornerRadius = 16.dp) {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            text = "CAREER SAVE UNAVAILABLE",
                            fontFamily = BarlowCondensedFamily,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 24.sp,
                            color = BroadcastAmber,
                            textAlign = TextAlign.Center
                        )
                        Text(
                            text = "We couldn't find an active career save. Return to the main menu or select a franchise to start fresh.",
                            fontSize = 13.sp,
                            color = DarkMuted,
                            textAlign = TextAlign.Center
                        )
                        Button(
                            onClick = onChangeTeam,
                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastFuchsia)
                        ) {
                            Text("SELECT FRANCHISE")
                        }
                        Button(
                            onClick = onReturnToMenu,
                            colors = ButtonDefaults.buttonColors(containerColor = BroadcastSurface)
                        ) {
                            Text("MAIN MENU")
                        }
                    }
                }
            }
        }
        return
    }

    if (showRoadmap) {
        MigrationHubScreen(
            team = selectedTeam,
            totalPlayers = state.totalPlayers,
            totalFieldPresets = state.totalFieldPresets,
            totalFixtures = state.totalFixtures,
            isJsonSaveReady = state.isJsonSaveReady,
            onOpenScreen = { target ->
                onCloseRoadmap()
                onOpenScreen(target)
            },
            onChangeTeam = {
                onCloseRoadmap()
                onChangeTeam()
            },
            onReturnToMenu = onCloseRoadmap
        )
        return
    }

    val activeTab = when (state.careerScreen) {
        CareerScreen.DASHBOARD -> CareerScreen.DASHBOARD
        CareerScreen.LINEUPS -> CareerScreen.LINEUPS
        CareerScreen.PLAYER_DATABASE, CareerScreen.PLAYER_PROFILE -> CareerScreen.PLAYER_DATABASE
        CareerScreen.EDITOR -> CareerScreen.EDITOR
        CareerScreen.SETTINGS -> CareerScreen.SETTINGS
        else -> CareerScreen.DASHBOARD
    }

    val showChrome = state.careerScreen == CareerScreen.DASHBOARD ||
        state.careerScreen == CareerScreen.SETTINGS

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(BroadcastBg)
    ) {
        val useRail = maxWidth >= 600.dp

        val screenContent: @Composable (Modifier) -> Unit = { contentModifier ->
            Box(modifier = contentModifier) {
                Crossfade(
                    targetState = state.careerScreen,
                    animationSpec = tween(durationMillis = 180),
                    label = "career_hub_screen"
                ) { currentScreen ->
                    when (currentScreen) {
                        CareerScreen.DASHBOARD -> DashboardScreen(
                            save = save,
                            userTeamData = selectedTeam,
                            isJsonSaveReady = state.isJsonSaveReady,
                            onChangeFormat = onChangeFormat,
                            onAdvanceToNextFormat = onAdvanceToNextFormat,
                            onOptimizeAllSquads = onOptimizeAllSquads,
                            onRestartTournament = { fmt -> onRestartTournament(fmt) },
                            onOpenScreen = onOpenScreen,
                            onOpenDirectSign = { onOpenDirectSign(null) },
                            onPlayLiveMatch = onStartNextLiveMatch,
                            onTakeMeToMyMatch = onTakeMeToMyMatch,
                            onSimulateOneMatch = onSimulateNextMatch,
                            onSimulateSeason = onSimulateRoundRobin,
                            onOpenRoadmap = onOpenRoadmap,
                            onChangeTeam = onChangeTeam
                        )
                        CareerScreen.SETTINGS -> SettingsScreen(
                            settings = settings,
                            isJsonSaveReady = state.isJsonSaveReady,
                            onUpdateSettings = onUpdateSettings,
                            onRestartTournament = onRestartTournament,
                            onSaveLocal = onSaveLocal,
                            onReloadSave = onReloadSave,
                            onExitToMenu = onReturnToMenu,
                            onDeleteAllData = onDeleteAllData,
                            onOpenRoadmap = onOpenRoadmap,
                            onBack = onNavigateBack
                        )
                        CareerScreen.EDITOR -> PlayerEditorScreen(
                            allPlayers = save.allPlayers,
                            initialPlayer = state.selectedPlayer,
                            userTeamKit = userTeamKit,
                            onSavePlayer = onSavePlayer,
                            onBack = onNavigateBack
                        )
                        CareerScreen.CUSTOMIZATION -> JerseyEditorScreen(
                            teams = save.teams,
                            initialTeamId = selectedTeam.id,
                            onSaveKit = onSaveKit,
                            onBack = onNavigateBack
                        )
                        CareerScreen.LINEUPS -> LineupsScreen(
                            save = save,
                            initialTeamId = selectedTeam.id,
                            onUpdateLineups = onUpdateLineups,
                            onUpdateCaptain = onUpdateCaptain,
                            onViewPlayer = onViewPlayer,
                            onBack = onNavigateBack
                        )
                        CareerScreen.PLAYER_DATABASE -> PlayerDatabaseScreen(
                            save = save,
                            onViewPlayer = onViewPlayer,
                            onEditPlayer = onEditPlayer,
                            onBack = onNavigateBack
                        )
                        CareerScreen.PLAYER_PROFILE -> {
                            val player = state.selectedPlayer ?: save.allPlayers.firstOrNull()
                            if (player != null) {
                                val pKit = save.teams.firstOrNull { t ->
                                    t.squad.any { it.id == player.id }
                                }?.kit ?: userTeamKit
                                PlayerProfileScreen(
                                    player = player,
                                    teamKit = pKit,
                                    save = save,
                                    onEditPlayer = onEditPlayer,
                                    onComparePlayer = onComparePlayer,
                                    onDirectSignPlayer = { target -> onOpenDirectSign(target.id) },
                                    onOpenAwardsRecords = { onOpenScreen(CareerScreen.AWARDS_RECORDS) },
                                    onBack = onNavigateBack
                                )
                            } else {
                                DashboardScreen(
                                    save = save,
                                    userTeamData = selectedTeam,
                                    isJsonSaveReady = state.isJsonSaveReady,
                                    onChangeFormat = onChangeFormat,
                                    onOptimizeAllSquads = onOptimizeAllSquads,
                                    onRestartTournament = { fmt -> onRestartTournament(fmt) },
                                    onOpenScreen = onOpenScreen,
                                    onPlayLiveMatch = onStartNextLiveMatch,
                                    onOpenRoadmap = onOpenRoadmap,
                                    onChangeTeam = onChangeTeam
                                )
                            }
                        }
                        CareerScreen.COMPARISON -> ComparisonScreen(
                            save = save,
                            initialPlayerId = state.comparePlayerId,
                            onBack = onNavigateBack
                        )
                        CareerScreen.AUCTION_ROOM -> AuctionRoomScreen(
                            save = save,
                            onCommitAuction = { teams, shortlist ->
                                onCommitAuction(teams, shortlist)
                                onNavigateBack()
                            },
                            onBack = onNavigateBack
                        )
                        CareerScreen.TRANSFERS -> TransfersScreen(
                            save = save,
                            initialTab = state.preferredTransfersTab,
                            initialDirectSignPlayerId = state.directSignTargetPlayerId,
                            onConsumeDirectSignTarget = onClearDirectSignTarget,
                            onUpdateMarketSave = onUpdateMarketSave,
                            onBack = onNavigateBack
                        )
                        CareerScreen.SPONSOR_ROOM -> SponsorRoomScreen(
                            save = save,
                            onSaveSponsorship = onSaveSponsorship,
                            onBack = onNavigateBack
                        )
                        CareerScreen.SCHEDULE -> ScheduleScreen(
                            save = save,
                            onChangeFormat = onChangeFormat,
                            onSimulateNext = onSimulateNextMatch,
                            onSimulateFixture = onSimulateFixture,
                            onSimulateRoundRobin = onSimulateRoundRobin,
                            onPlayLiveFixture = onStartLiveMatch,
                            onTakeMeToMyMatch = onTakeMeToMyMatch,
                            onBack = onNavigateBack
                        )
                        CareerScreen.LEAGUES -> StandingsScreen(
                            save = save,
                            onChangeFormat = onChangeFormat,
                            onSimulateNext = onSimulateNextMatch,
                            onSimulateRoundRobin = onSimulateRoundRobin,
                            onOpenSchedule = { onOpenScreen(CareerScreen.SCHEDULE) },
                            onBack = onNavigateBack
                        )
                        CareerScreen.STATS -> StatsScreen(
                            save = save,
                            onViewPlayer = onViewPlayer,
                            onBack = onNavigateBack
                        )
                        CareerScreen.AWARDS_RECORDS -> AwardsRecordsScreen(
                            save = save,
                            onViewPlayer = onViewPlayer,
                            onBack = onNavigateBack
                        )
                        CareerScreen.SEASON_TRANSITION -> SeasonTransitionHubScreen(
                            save = save,
                            onCompleteTransition = onCompleteSeasonTransition,
                            onBack = onNavigateBack
                        )
                        CareerScreen.WORLD_LEAGUE -> WorldLeagueScreen(
                            save = save,
                            onUpdateWorldLeague = onUpdateWorldLeague,
                            onBack = onNavigateBack
                        )
                        CareerScreen.NEWS -> NewsScreen(
                            save = save,
                            onOpenPress = { activePressTopic = PressConferenceTopic.GENERAL },
                            onOpenSikeShare = { onOpenScreen(CareerScreen.SIKE_SHARE) },
                            onBack = onNavigateBack
                        )
                        CareerScreen.SIKE_SHARE -> SikeShareScreen(
                            save = save,
                            onUpdateSave = onUpdateMarketSave,
                            onViewPlayer = onViewPlayer,
                            onOpenPressRoom = { topic -> activePressTopic = topic },
                            onBack = onNavigateBack
                        )
                        CareerScreen.LIVE_MATCH -> {
                            val fmtKey = save.currentFormat.name
                            val nextIdx = save.currentMatchIndex[fmtKey] ?: 0
                            val fixture = state.activeLiveFixture
                                ?: save.schedule[fmtKey].orEmpty().drop(nextIdx).firstOrNull {
                                    it.teamAId.isNotBlank() && it.teamBId.isNotBlank()
                                }
                            if (fixture != null) {
                                LiveMatchScreen(
                                    save = save,
                                    fixture = fixture,
                                    onMatchCompleted = onCompleteLiveMatch,
                                    onBack = onNavigateBack
                                )
                            } else {
                                DashboardScreen(
                                    save = save,
                                    userTeamData = selectedTeam,
                                    isJsonSaveReady = state.isJsonSaveReady,
                                    onChangeFormat = onChangeFormat,
                                    onOptimizeAllSquads = onOptimizeAllSquads,
                                    onRestartTournament = { fmt -> onRestartTournament(fmt) },
                                    onOpenScreen = onOpenScreen,
                                    onPlayLiveMatch = onStartNextLiveMatch,
                                    onOpenRoadmap = onOpenRoadmap,
                                    onChangeTeam = onChangeTeam
                                )
                            }
                        }
                        CareerScreen.MATCH_RESULT -> {
                            val lastResult = state.lastMatchResult
                            if (lastResult != null) {
                                MatchResultScreen(
                                    result = lastResult,
                                    onDone = onNavigateBack
                                )
                            } else {
                                DashboardScreen(
                                    save = save,
                                    userTeamData = selectedTeam,
                                    isJsonSaveReady = state.isJsonSaveReady,
                                    onChangeFormat = onChangeFormat,
                                    onOptimizeAllSquads = onOptimizeAllSquads,
                                    onRestartTournament = { fmt -> onRestartTournament(fmt) },
                                    onOpenScreen = onOpenScreen,
                                    onPlayLiveMatch = onStartNextLiveMatch,
                                    onOpenRoadmap = onOpenRoadmap,
                                    onChangeTeam = onChangeTeam
                                )
                            }
                        }
                        else -> DashboardScreen(
                            save = save,
                            userTeamData = selectedTeam,
                            isJsonSaveReady = state.isJsonSaveReady,
                            onChangeFormat = onChangeFormat,
                            onOptimizeAllSquads = onOptimizeAllSquads,
                            onRestartTournament = { fmt -> onRestartTournament(fmt) },
                            onOpenScreen = onOpenScreen,
                            onPlayLiveMatch = onStartNextLiveMatch,
                            onOpenRoadmap = onOpenRoadmap,
                            onChangeTeam = onChangeTeam
                        )
                    }
                }
            }
        }

        Scaffold(
            containerColor = BroadcastBg,
            contentWindowInsets = WindowInsets.safeDrawing,
            snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
            bottomBar = {
                if (showChrome && !useRail) {
                    NavigationBar(
                        containerColor = BroadcastSurface.copy(alpha = 0.96f),
                        contentColor = Color.White,
                        tonalElevation = 4.dp
                    ) {
                        CAREER_NAV_ITEMS.forEach { item ->
                            val selected = activeTab == item.screen
                            val label = stringResource(item.labelRes)
                            NavigationBarItem(
                                selected = selected,
                                onClick = { onOpenScreen(item.screen) },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) item.selectedIcon else item.unselectedIcon,
                                        contentDescription = label,
                                        modifier = Modifier.size(22.dp)
                                    )
                                },
                                label = {
                                    Text(
                                        text = label,
                                        fontSize = 10.sp,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                        maxLines = 1
                                    )
                                },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = BroadcastAmber,
                                    selectedTextColor = BroadcastAmber,
                                    indicatorColor = BroadcastFuchsia.copy(alpha = 0.28f),
                                    unselectedIconColor = DarkMuted,
                                    unselectedTextColor = DarkMuted
                                ),
                                modifier = Modifier.testTag(item.testTag)
                            )
                        }
                    }
                }
            }
        ) { innerPadding ->
            if (showChrome && useRail) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    NavigationRail(
                        containerColor = BroadcastSurface.copy(alpha = 0.96f),
                        contentColor = Color.White,
                        modifier = Modifier.fillMaxHeight()
                    ) {
                        CAREER_NAV_ITEMS.forEach { item ->
                            val selected = activeTab == item.screen
                            val label = stringResource(item.labelRes)
                            NavigationRailItem(
                                selected = selected,
                                onClick = { onOpenScreen(item.screen) },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) item.selectedIcon else item.unselectedIcon,
                                        contentDescription = label,
                                        modifier = Modifier.size(22.dp)
                                    )
                                },
                                label = {
                                    Text(
                                        text = label,
                                        fontSize = 10.sp,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
                                    )
                                },
                                colors = NavigationRailItemDefaults.colors(
                                    selectedIconColor = BroadcastAmber,
                                    selectedTextColor = BroadcastAmber,
                                    indicatorColor = BroadcastFuchsia.copy(alpha = 0.28f),
                                    unselectedIconColor = DarkMuted,
                                    unselectedTextColor = DarkMuted
                                ),
                                modifier = Modifier.testTag(item.testTag)
                            )
                        }
                    }
                    screenContent(Modifier.weight(1f).fillMaxHeight())
                }
            } else {
                screenContent(
                    Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                )
            }
        }

        // Draggable Floating Press Companion visible across Dashboard & Settings
        if (showChrome) {
            FloatingPressBuddy(
                settings = settings,
                onOpenPress = { activePressTopic = PressConferenceTopic.GENERAL }
            )
        }

        activePressTopic?.let { topic ->
            PressConferenceModal(
                save = save,
                topic = topic,
                onUpdateSave = onUpdateMarketSave,
                onDismiss = { activePressTopic = null }
            )
        }

        // Pre-match Broadcast MatchDay Popup (triggered by Play Live or Take Me To My Match)
        state.pendingMatchDayFixture?.let { pendingFx ->
            MatchDayModal(
                save = save,
                fixture = pendingFx,
                autoSimResults = state.autoSimSummary,
                onPlayLive = onConfirmMatchDayPlayLive,
                onSimMatch = onConfirmMatchDaySim,
                onOpenLineups = {
                    onDismissMatchDayPopup()
                    onOpenScreen(CareerScreen.LINEUPS)
                },
                onDismiss = onDismissMatchDayPopup
            )
        }
    }
}
