import React, { useState, useEffect } from 'react';
import { AppState, GameData, Team, Format, MatchResult, Standing, Player, Match } from './types';
import { PLAYERS, TEAMS, GROUNDS, PRE_BUILT_SQUADS, INITIAL_SPONSORSHIPS, INITIAL_NEWS } from './data';
import { LoadingSpinner, generateLeagueSchedule } from './utils';
import { populateStatsForInactivePlayers, autoAssignTeamCaptainsAndViceCaptains } from './utils/career/inactivePlayerStats';
import { saveGameLocally, loadGameLocally, hasLocalSave, deleteLocalSave } from './utils/core/coreServices';
import { usePWAInstall } from './hooks/usePWAInstall';
import { OfflineIndicator } from './components/ui/SharedUI';
import { DarkTriquetraLoader } from './components/ui/DarkTriquetraLoader';
import { beginLoading, endLoading } from './utils/core/coreServices';

// Components
import MainMenu from './components/layout/MainMenu';
import TeamSelection from './components/layout/TeamSelection';
import CareerHub from './components/layout/CareerHub';
import AuctionRoom from './components/market/AuctionRoom';
import { FRANCHISE_STARTING_PURSE_CR } from './utils/market/marketRules';
import { ensureTransferMarketState } from './utils/market/transferMarketEngine';
import { backfillRecordsFromGameData } from './utils/career/careerEngines';
import { applyPromiseEnforcementToTeam, DEFAULT_PLAYER_HAPPINESS } from './utils/career/careerEngines';

export const MAX_SQUAD_SIZE = 24;
export const MIN_SQUAD_SIZE = 11;
export const MAX_FOREIGN_PLAYERS = 9;

const GAME_VERSION = "26 Beta";
const GAME_TITLE = "Cricket manager " + GAME_VERSION;

export const App = () => {
  const [appState, setAppState] = useState<AppState>('MAIN_MENU');
  const [gameData, setGameData] = useState<GameData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [feedbackMessage, setFeedbackMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [hasSaveData, setHasSaveData] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { isInstallable, isInstalled, install: triggerPwaInstall } = usePWAInstall();

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    try {
      const willBeFullscreen = !isFullscreen && !document.fullscreenElement;
      setIsFullscreen(willBeFullscreen);

      if (willBeFullscreen) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else if ((document.documentElement as any).webkitRequestFullscreen) {
          (document.documentElement as any).webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if ((document as any).webkitExitFullscreen) {
          (document as any).webkitExitFullscreen();
        }
      }
    } catch (err) {
      console.warn("Fullscreen toggle error:", err);
      setIsFullscreen(prev => !prev);
    }
  };

  const handleInstallClick = async () => {
    const accepted = await triggerPwaInstall();
    if (accepted) {
      showFeedback("Thank you for installing Cricket Manager 26!");
    }
  };

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('cricketManagerTheme') || 'dark';
      setTheme(savedTheme as 'light' | 'dark');
    } catch {
      // ignore
    }
    beginLoading('boot', 'Loading Franchise Data');
    hasLocalSave().then(hasSave => {
      setHasSaveData(hasSave);
      setIsLoading(false);
      endLoading('boot');
    }).catch(() => {
      setIsLoading(false);
      endLoading('boot');
    });
  }, []);

  useEffect(() => {
    if (theme === 'light') {
        document.documentElement.classList.remove('dark');
    } else {
        document.documentElement.classList.add('dark');
    }
    try {
      localStorage.setItem('cricketManagerTheme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (gameData && !isLoading) {
      saveGameLocally(gameData).then(() => {
        setHasSaveData(true);
      }).catch(err => {
        console.warn("Local storage save error:", err);
      });
    }
  }, [gameData, isLoading]);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMessage({ text, type });
    setTimeout(() => setFeedbackMessage(null), 2500);
  };

  const saveGame = async () => {
    if (!gameData) return;
    try {
      await saveGameLocally(gameData);
      setHasSaveData(true);
      showFeedback("Progress saved locally!");
    } catch (err) {
      console.warn("Local storage save error:", err);
      showFeedback("Failed to save locally.", "error");
    }
  };

  const sanitizeGameData = (data: any): GameData => {
    if (!data) return data;
    const existingPlayerIds = new Set((data.allPlayers || []).map((p: any) => p.id));
    const missingPlayers = PLAYERS.filter(p => !existingPlayerIds.has(p.id));

    const sanitizePlayer = (p: any): Player => {
        const defaultPlayer = PLAYERS.find(pl => pl.id === p.id);
        const stats: any = { ...p.stats };
        Object.values(Format).forEach(fmt => {
            if (!stats[fmt]) {
                stats[fmt] = {
                    matches: 0, inningsBatting: 0, inningsBowling: 0, runs: 0, highestScore: 0, average: 0, strikeRate: 0,
                    ballsFaced: 0, dismissals: 0, hundreds: 0, fifties: 0, thirties: 0, fours: 0, sixes: 0, fastestFifty: 0,
                    fastestHundred: 0, wickets: 0, economy: 0, bestBowling: '-', bestBowlingWickets: 0, bestBowlingRuns: 0,
                    bowlingAverage: 0, ballsBowled: 0, runsConceded: 0, threeWicketHauls: 0, fiveWicketHauls: 0,
                    catches: 0, runOuts: 0, manOfTheMatchAwards: 0,
                    phaseStats: {
                        batting: { pp: { runs: 0, balls: 0, dismissals: 0 }, mo: { runs: 0, balls: 0, dismissals: 0 }, do: { runs: 0, balls: 0, dismissals: 0 } },
                        bowling: { pp: { wickets: 0, runsConceded: 0, ballsBowled: 0 }, mo: { wickets: 0, runsConceded: 0, ballsBowled: 0 }, do: { wickets: 0, runsConceded: 0, ballsBowled: 0 } }
                    },
                    positionStats: {
                        1: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        2: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        3: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        4: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        5: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        6: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        7: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        8: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        9: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        10: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 },
                        11: { innings: 0, runs: 0, balls: 0, dismissals: 0, thirties: 0, fifties: 0, hundreds: 0 }
                    }
                };
            }
        });
        return {
            ...p,
            badges: p.badges || defaultPlayer?.badges || [],
            weaknesses: p.weaknesses || defaultPlayer?.weaknesses || [],
            isFinisher: p.isFinisher ?? defaultPlayer?.isFinisher ?? false,
            isPowerHitter: p.isPowerHitter ?? defaultPlayer?.isPowerHitter ?? false,
            isForeign: p.isForeign ?? defaultPlayer?.isForeign ?? false,
            happiness: typeof p.happiness === 'number' ? p.happiness : DEFAULT_PLAYER_HAPPINESS,
            benchedMatches: typeof p.benchedMatches === 'number' ? p.benchedMatches : 0,
            stats
        };
    };

    const sanitizedAllPlayers = [...(data.allPlayers || []).map(sanitizePlayer), ...missingPlayers];
    const sanitizedTeams = (data.teams || []).map((t: any) => applyPromiseEnforcementToTeam({
        ...t,
        squad: (t.squad || []).map(sanitizePlayer),
        purse: t.purse ?? FRANCHISE_STARTING_PURSE_CR,
        firstAidKits: t.firstAidKits ?? 1
    }));

    // Ensure new franchises (Knights & Lions) exist if loading older saves
    const existingTeamIds = new Set(sanitizedTeams.map((t: any) => t.id));
    TEAMS.forEach(teamData => {
        if (!existingTeamIds.has(teamData.id)) {
            const preBuiltIds = PRE_BUILT_SQUADS[teamData.id] || [];
            const squad = preBuiltIds.map(pid => sanitizedAllPlayers.find(pl => pl.id === pid)).filter(Boolean) as Player[];
            sanitizedTeams.push({
                id: teamData.id,
                name: teamData.name,
                squad,
                captains: {},
                purse: FRANCHISE_STARTING_PURSE_CR,
                firstAidKits: 1
            });
            existingTeamIds.add(teamData.id);
        }
    });

    const assembled: GameData = {
      ...data,
      allPlayers: sanitizedAllPlayers,
      teams: sanitizedTeams,
      grounds: data.grounds || [...GROUNDS],
      allTeamsData: data.allTeamsData || [...TEAMS],
      schedule: {
        [Format.T10]: data.schedule?.[Format.T10] || generateLeagueSchedule(sanitizedTeams, Format.T10, true),
        [Format.T20]: data.schedule?.[Format.T20] || generateLeagueSchedule(sanitizedTeams, Format.T20, true),
        [Format.ODI]: data.schedule?.[Format.ODI] || generateLeagueSchedule(sanitizedTeams, Format.ODI, true),
        [Format.SHIELD]: data.schedule?.[Format.SHIELD] || generateLeagueSchedule(sanitizedTeams, Format.SHIELD, true),
        [Format.WLT20]: data.schedule?.[Format.WLT20] || [],
      },
      currentMatchIndex: {
        [Format.T10]: data.currentMatchIndex?.[Format.T10] ?? 0,
        [Format.T20]: data.currentMatchIndex?.[Format.T20] ?? 0,
        [Format.ODI]: data.currentMatchIndex?.[Format.ODI] ?? 0,
        [Format.SHIELD]: data.currentMatchIndex?.[Format.SHIELD] ?? 0,
        [Format.WLT20]: data.currentMatchIndex?.[Format.WLT20] ?? 0,
      },
      standings: {
        [Format.T10]: data.standings?.[Format.T10] || sanitizedTeams.map(t => ({ teamId: t.id, teamName: t.name, played: 0, won: 0, lost: 0, drawn: 0, points: 0, netRunRate: 0, runsFor: 0, runsAgainst: 0 })),
        [Format.T20]: data.standings?.[Format.T20] || sanitizedTeams.map(t => ({ teamId: t.id, teamName: t.name, played: 0, won: 0, lost: 0, drawn: 0, points: 0, netRunRate: 0, runsFor: 0, runsAgainst: 0 })),
        [Format.ODI]: data.standings?.[Format.ODI] || sanitizedTeams.map(t => ({ teamId: t.id, teamName: t.name, played: 0, won: 0, lost: 0, drawn: 0, points: 0, netRunRate: 0, runsFor: 0, runsAgainst: 0 })),
        [Format.SHIELD]: data.standings?.[Format.SHIELD] || sanitizedTeams.map(t => ({ teamId: t.id, teamName: t.name, played: 0, won: 0, lost: 0, drawn: 0, points: 0, netRunRate: 0, runsFor: 0, runsAgainst: 0 })),
        [Format.WLT20]: data.standings?.[Format.WLT20] || [],
      },
      matchResults: {
        [Format.T10]: data.matchResults?.[Format.T10] || [],
        [Format.T20]: data.matchResults?.[Format.T20] || [],
        [Format.ODI]: data.matchResults?.[Format.ODI] || [],
        [Format.SHIELD]: data.matchResults?.[Format.SHIELD] || [],
        [Format.WLT20]: data.matchResults?.[Format.WLT20] || [],
      },
      playingXIs: data.playingXIs || {},
      currentSeason: data.currentSeason || 1,
      currentFormat: data.currentFormat || Format.T10,
      awardsHistory: data.awardsHistory || [],
      scoreLimits: data.scoreLimits || {},
      records: data.records || {
        batterVsBowler: [],
        teamVsTeam: [],
        playerVsTeam: [],
      },
      promotionHistory: data.promotionHistory || [],
      popularity: data.popularity ?? 50,
      sponsorships: data.sponsorships || INITIAL_SPONSORSHIPS,
      news: data.news || INITIAL_NEWS,
      activeMatch: data.activeMatch || null,
      transferMarket: data.transferMarket,
      seasonAppearances: data.seasonAppearances || {},
      settings: data.settings || { isDoubleRoundRobin: true }
    };

    const hasAnyMatches = Object.values(assembled.matchResults).some(list => (list || []).length > 0);
    const hasRecords = (assembled.records?.teamVsTeam?.length || 0) > 0 || (assembled.records?.playerVsTeam?.length || 0) > 0;
    if (hasAnyMatches && !hasRecords) {
        assembled.records = backfillRecordsFromGameData(assembled);
    }
    return assembled;
  };

  const loadGame = async () => {
    try {
        const savedGame = await loadGameLocally();
        if (savedGame) {
            setGameData(sanitizeGameData(savedGame));
            showFeedback("Game Loaded!", "success");
            setAppState('CAREER_HUB');
        } else {
            showFeedback("No saved game found.", "error");
        }
    } catch (e) {
        console.error("Failed to parse saved game data during load:", e);
        await deleteLocalSave();
        setHasSaveData(false);
        showFeedback("Failed to load saved game. It may be corrupt.", "error");
    }
  };

  const resumeGame = async () => {
    try {
        const savedGame = await loadGameLocally();
        if (savedGame) {
            setGameData(sanitizeGameData(savedGame));
            setAppState('CAREER_HUB');
            showFeedback("Game Resumed!", "success");
        } else {
            setHasSaveData(false);
            showFeedback("No saved game found.", "error");
        }
    } catch(e) {
        console.error("Failed to parse saved game data:", e);
        await deleteLocalSave();
        setHasSaveData(false);
        showFeedback("Failed to load saved game. It may be corrupt.", "error");
    }
  };

  const handleStartNewGame = () => {
    setAppState('TEAM_SELECTION');
  };

  const initializeNewGame = (userTeamId: string) => {
    setIsLoading(true);
    // Clear previous save
    deleteLocalSave().catch(console.error);
    
    const initialTeamsData = [...TEAMS];
    const initialTeams: Team[] = initialTeamsData.map(teamData => ({
        id: teamData.id,
        name: teamData.name,
        squad: [],
        captains: {},
        purse: FRANCHISE_STARTING_PURSE_CR,
        firstAidKits: 1,
    }));

    const initialStandings = (teams: Team[]) => teams.map(team => ({ 
        teamId: team.id, teamName: team.name, played: 0, won: 0, lost: 0, drawn: 0, points: 0, netRunRate: 0, runsFor: 0, runsAgainst: 0 
    }));

    const schedules: Record<Format, Match[]> = {
        [Format.T10]: generateLeagueSchedule(initialTeams, Format.T10, true),
        [Format.T20]: generateLeagueSchedule(initialTeams, Format.T20, true),
        [Format.ODI]: generateLeagueSchedule(initialTeams, Format.ODI, true),
        [Format.SHIELD]: generateLeagueSchedule(initialTeams, Format.SHIELD, true),
        [Format.WLT20]: [],
    };

    const initialPlayersWithStats = populateStatsForInactivePlayers(PLAYERS);

    const newGameData: GameData = {
      userTeamId,
      teams: initialTeams,
      grounds: [...GROUNDS],
      allTeamsData: initialTeamsData,
      allPlayers: initialPlayersWithStats,
      schedule: schedules,
      currentMatchIndex: {
        [Format.T10]: 0,
        [Format.T20]: 0,
        [Format.ODI]: 0,
        [Format.SHIELD]: 0,
        [Format.WLT20]: 0,
      },
      standings: {
        [Format.T10]: initialStandings(initialTeams),
        [Format.T20]: initialStandings(initialTeams),
        [Format.ODI]: initialStandings(initialTeams),
        [Format.SHIELD]: initialStandings(initialTeams),
        [Format.WLT20]: [],
      },
      matchResults: Object.values(Format).reduce((acc, format) => {
        acc[format] = [];
        return acc;
      }, {} as Record<Format, MatchResult[]>),
      playingXIs: {},
      currentSeason: 1,
      currentFormat: Format.T10, 
      awardsHistory: [],
      scoreLimits: {},
      records: {
        batterVsBowler: [],
        teamVsTeam: [],
        playerVsTeam: [],
      },
      promotionHistory: [],
      popularity: 50,
      sponsorships: INITIAL_SPONSORSHIPS,
      news: INITIAL_NEWS,
      activeMatch: null,
      settings: {
          isDoubleRoundRobin: true
      }
    };
    setGameData(newGameData);
    setAppState('AUCTION');
    setIsLoading(false);
  };

  const handleAuctionComplete = (finalTeams: Team[]) => {
      const teamsWithCaptains = autoAssignTeamCaptainsAndViceCaptains(finalTeams);
      setGameData(prev => {
          if (!prev) return null;
          const nextState: GameData = {
              ...prev,
              teams: teamsWithCaptains,
              seasonAppearances: {},
          };
          return {
              ...nextState,
              transferMarket: ensureTransferMarketState(nextState),
          };
      });
      setAppState('CAREER_HUB');
      showFeedback("Auction Complete! Pre-Season Transfer Window & Deadline Day now open.", "success");
  };

  const resetGame = async () => {
      setIsLoading(true);
      
      // Clear All Local and IndexedDB Storage
      await deleteLocalSave();
      try {
        localStorage.clear();
      } catch {
        // ignore
      }
      
      setGameData(null);
      setHasSaveData(false);
      setAppState('MAIN_MENU');
      window.location.reload(); 
  };

  const renderContent = () => {
    if (isLoading) {
        return <DarkTriquetraLoader fullscreen label="Loading Franchise Data" />;
    }
    switch(appState) {
        case 'MAIN_MENU': return (
            <MainMenu
                onStartNewGame={handleStartNewGame}
                onResumeGame={resumeGame}
                onResetGame={resetGame}
                hasSaveData={hasSaveData}
                isFullscreen={isFullscreen}
                onToggleFullscreen={toggleFullscreen}
            />
        );
        case 'TEAM_SELECTION': return <TeamSelection onTeamSelected={initializeNewGame} theme={theme} />;
        case 'AUCTION': return gameData ? <AuctionRoom gameData={gameData} onAuctionComplete={handleAuctionComplete} /> : null;
        case 'CAREER_HUB': return gameData ? <CareerHub gameData={gameData} setGameData={setGameData} onResetGame={resetGame} theme={theme} setTheme={setTheme} saveGame={saveGame} loadGame={loadGame} showFeedback={showFeedback} /> : null;
        default: return <div role="alert" className="p-6 text-center font-broadcast uppercase text-rose-400">Unexpected Application State</div>;
    }
  }

  return (
    <div className={`bg-slate-200 dark:bg-[#070212] h-[100dvh] w-full overflow-hidden flex items-center justify-center ${isFullscreen ? 'p-0' : 'p-0 sm:p-2 md:p-3'}`}>
      {/* Global Persistent Full Screen Button: Works During All The Game */}
      <button
        type="button"
        onClick={toggleFullscreen}
        className="fixed top-2 right-2 sm:top-3 sm:right-3 z-[9999] bg-[#160a33]/90 hover:bg-[#23104f] text-amber-300 border border-white/25 hover:border-amber-300/70 min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3 py-1 rounded-lg shadow-2xl flex items-center gap-1.5 font-broadcast text-xs font-extrabold uppercase tracking-wider backdrop-blur-md transition-all active:scale-95 cursor-pointer"
        title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        aria-pressed={isFullscreen}
      >
        {isFullscreen ? (
          <>
            <svg className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
            </svg>
            <span className="hidden sm:inline text-amber-300">Exit Fullscreen</span>
          </>
        ) : (
          <>
            <svg className="w-3.5 h-3.5 text-fuchsia-300" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
            </svg>
            <span className="hidden sm:inline text-white">Full Screen</span>
          </>
        )}
      </button>

      <div className={`w-full ${isFullscreen ? 'fixed inset-0 z-40 max-w-none w-screen h-[100dvh] max-h-none rounded-none border-none shadow-none' : 'w-full sm:max-w-2xl md:max-w-4xl lg:max-w-5xl h-[100dvh] sm:h-[calc(100dvh-16px)] sm:rounded-2xl sm:border border-slate-300 dark:border-white/15 shadow-2xl shadow-black/70'} bg-slate-50 dark:bg-[#0d051f] overflow-hidden relative text-slate-900 dark:text-slate-100 flex flex-col transition-all duration-200`}>
        {isInstallable && !isInstalled && (
          <div className="bg-gradient-to-r from-fuchsia-700 to-purple-800 text-white px-4 py-2 text-xs flex justify-between items-center relative z-50 border-b border-white/15">
            <span className="font-bold">Play Offline: Install Cricket Manager 26</span>
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[36px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-broadcast text-xs font-extrabold uppercase tracking-wider px-3.5 py-1.5 rounded-md shadow transition-colors cursor-pointer"
            >
              Install App
            </button>
          </div>
        )}
        {renderContent()}
        <OfflineIndicator />
        {feedbackMessage && (
            <div
                role="status"
                aria-live="polite"
                className={`absolute bottom-24 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-lg z-50 shadow-2xl text-white text-xs sm:text-sm font-bold flex items-center gap-2 border backdrop-blur-md max-w-[90%] ${
                    feedbackMessage.type === 'success'
                        ? 'bg-emerald-900/95 border-emerald-400/50 text-emerald-50'
                        : 'bg-rose-900/95 border-rose-400/50 text-rose-50'
                }`}
            >
                <span aria-hidden="true" className="font-black">
                    {feedbackMessage.type === 'success' ? '✓' : '!'}
                </span>
                <span>{feedbackMessage.text}</span>
            </div>
        )}
      </div>
    </div>
  );
};