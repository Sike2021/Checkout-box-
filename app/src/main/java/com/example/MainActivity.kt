package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.model.AppState
import com.example.ui.AppViewModel
import com.example.ui.components.DarkTriquetraLoader
import com.example.data.InitialData
import com.example.ui.screens.MainMenuScreen
import com.example.ui.screens.TeamSelectionScreen
import com.example.ui.screens.career.CareerHubScreen
import com.example.ui.screens.market.AuctionRoomScreen
import com.example.ui.screens.market.PreCareerAuctionHubScreen
import com.example.ui.theme.MyApplicationTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val viewModel: AppViewModel = viewModel()
            val state by viewModel.uiState.collectAsStateWithLifecycle()
            val settings by viewModel.settingsState.collectAsStateWithLifecycle()

            LaunchedEffect(state.isFullscreen) {
                val controller = WindowCompat.getInsetsController(window, window.decorView)
                controller.systemBarsBehavior =
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                if (state.isFullscreen) {
                    controller.hide(WindowInsetsCompat.Type.systemBars())
                } else {
                    controller.show(WindowInsetsCompat.Type.systemBars())
                }
            }

            MyApplicationTheme(darkTheme = state.isDarkTheme) {
                val topRoute = if (state.isLoading) "LOADING" else state.appState.name
                Crossfade(
                    targetState = topRoute,
                    animationSpec = tween(durationMillis = 220),
                    label = "app_state_transition"
                ) { route ->
                    when (route) {
                        "LOADING" -> DarkTriquetraLoader()
                        AppState.TEAM_SELECTION.name -> TeamSelectionScreen(
                            onTeamSelected = viewModel::selectTeam,
                            onBack = viewModel::returnToMainMenu
                        )
                        AppState.AUCTION.name -> {
                            val save = state.careerSave
                            val teamData = state.selectedTeam ?: InitialData.TEAMS.first()
                            if (save != null) {
                                when (state.auctionEntryMode) {
                                    "DIRECT_SIGNING", "RETENTION" -> AuctionRoomScreen(
                                        save = save,
                                        initialStage = state.auctionEntryMode!!,
                                        onCommitAuction = viewModel::commitPreCareerAuction,
                                        onBack = viewModel::closePreCareerAuctionSubMode
                                    )
                                    else -> PreCareerAuctionHubScreen(
                                        save = save,
                                        teamData = teamData,
                                        onStartDirectSigning = viewModel::openPreCareerDirectSigning,
                                        onStartMegaAuction = viewModel::openPreCareerMegaAuction,
                                        onContinueToCareerHub = viewModel::skipToCareerHub,
                                        onBack = viewModel::openTeamSelection
                                    )
                                }
                            } else {
                                TeamSelectionScreen(
                                    onTeamSelected = viewModel::selectTeam,
                                    onBack = viewModel::returnToMainMenu
                                )
                            }
                        }
                        AppState.CAREER_HUB.name -> CareerHubScreen(
                            state = state,
                            settings = settings,
                            showRoadmap = state.showRoadmap,
                            onOpenScreen = { target -> viewModel.openCareerScreen(target) },
                            onNavigateBack = viewModel::popCareerScreen,
                            onOpenRoadmap = viewModel::openRoadmap,
                            onCloseRoadmap = viewModel::closeRoadmap,
                            onChangeFormat = viewModel::changeFormat,
                            onAdvanceToNextFormat = viewModel::advanceToNextFormat,
                            onOptimizeAllSquads = viewModel::optimizeAllSquads,
                            onRestartTournament = viewModel::restartTournament,
                            onUpdateSettings = viewModel::updateSettings,
                            onSaveLocal = viewModel::saveCareerNow,
                            onReloadSave = viewModel::reloadCareerNow,
                            onSavePlayer = viewModel::savePlayer,
                            onSaveKit = viewModel::saveKit,
                            onUpdateLineups = viewModel::updateLineups,
                            onUpdateCaptain = viewModel::updateCaptain,
                            onSaveSponsorship = viewModel::updateSponsorship,
                            onCommitAuction = viewModel::commitAuctionTeams,
                            onUpdateMarketSave = viewModel::updateTransferMarketSave,
                            onSimulateNextMatch = viewModel::simulateNextMatch,
                            onSimulateFixture = viewModel::simulateFixture,
                            onSimulateRoundRobin = viewModel::simulateRemainingRoundRobin,
                            onCompleteSeasonTransition = viewModel::completeSeasonTransition,
                            onUpdateWorldLeague = viewModel::updateWorldLeague,
                            onStartLiveMatch = viewModel::openMatchDayPopup,
                            onStartNextLiveMatch = viewModel::startNextLiveMatch,
                            onTakeMeToMyMatch = { viewModel.takeMeToMyMatch(null) },
                            onConfirmMatchDayPlayLive = viewModel::confirmMatchDayPlayLive,
                            onConfirmMatchDaySim = viewModel::confirmMatchDaySim,
                            onDismissMatchDayPopup = viewModel::dismissMatchDayPopup,
                            onOpenDirectSign = viewModel::openTransfersDirectSign,
                            onClearDirectSignTarget = viewModel::clearDirectSignTarget,
                            onCompleteLiveMatch = viewModel::completeLiveMatch,
                            onViewPlayer = viewModel::viewPlayer,
                            onEditPlayer = viewModel::editPlayer,
                            onComparePlayer = viewModel::comparePlayer,
                            onChangeTeam = viewModel::openTeamSelection,
                            onReturnToMenu = viewModel::returnToMainMenu,
                            onDeleteAllData = viewModel::resetAllData,
                            onClearFeedback = viewModel::clearFeedback
                        )
                        else -> MainMenuScreen(
                            hasSaveData = state.hasSaveData,
                            isFullscreen = state.isFullscreen,
                            isDarkTheme = state.isDarkTheme,
                            onStartNewGame = viewModel::openTeamSelection,
                            onResumeGame = viewModel::resumeCareer,
                            onResetGame = viewModel::resetAllData,
                            onToggleFullscreen = viewModel::toggleFullscreen,
                            onToggleTheme = viewModel::toggleTheme
                        )
                    }
                }
            }
        }
    }
}
