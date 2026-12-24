
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Trophy, Calendar, BarChart3, Settings as SettingsIcon, Newspaper, Users, Database, LayoutGrid, ArrowRightLeft, Scale, Wallet, Gavel, RadioTower, Award, ArrowLeft } from 'lucide-react';
import { playSFX } from '../../utils/core/coreServices';
import { GameData, CareerScreen, MatchResult, Player, Format, PromotionRecord, Team, LiveMatchState, NewsArticle, PlayerRole, Match } from '../../types';
import { TEAMS, INITIAL_SPONSORSHIPS, INITIAL_NEWS } from '../../data';
import { Icons } from '../ui/Icons';
import { getPlayerById, generateLeagueSchedule, negotiateSponsorships, generateMatchNews, generatePreMatchNews, getPlayerBasePrice, getPlayerMarketPrice, resolveMatch, generateAutoXI } from '../../utils';
import { calculateSeasonAwards } from '../../utils/career/awardUtils';
import { evaluateAllPlayersForSeason } from '../../utils/career/careerEngines';
import { populateStatsForInactivePlayers, autoAssignTeamCaptainsAndViceCaptains } from '../../utils/career/inactivePlayerStats';
import { useSimulation } from '../../hooks/useSimulation';
import { processMatchSikeShareUpdate, initSikeShareData } from '../../utils/social/socialEngine';
import { generateRivalryNewsAndTrolls, generateRivalrySikePosts } from '../../utils/career/rivalryEngine';

// Components
import Dashboard from './Dashboard';
import Schedule from '../league/Schedule';
import News from '../social/News';
import Lineups from '../squad/Lineups';
import Editor from '../squad/Editor';
import Standings from '../league/Standings';
import Stats from '../league/Stats';
import Settings from './Settings';
import PlayerProfile from '../squad/PlayerProfile';
import MatchResultScreen from '../match/MatchResultScreen';
import ForwardResultsScreen from '../match/ForwardResultsScreen';
import AwardsAndRecordsScreen from '../league/AwardsRecordsScreen';
import EndOfFormatScreen from '../match/EndOfFormatScreen';
import Transfers from '../market/Transfers';
import ComparisonScreen from '../squad/ComparisonScreen';
import LiveMatchScreen from '../match/LiveMatchScreen';
import SponsorRoom from '../market/SponsorRoom';
import AuctionRoom from '../market/AuctionRoom';
import PlayerDatabase from '../squad/PlayerDatabase';
import SikeShare from '../social/SikeShare';
import { WorldLeagueScreen } from '../league/WorldLeagueScreen';
import SeasonTransitionHub from '../league/SeasonTransitionHub';
import { PWAInstallPrompt } from '../ui/SharedUI';
import SimProgressModal, { SimMode } from '../match/SimProgressModal';
import { MatchDayModal } from '../match/MatchDayModal';
import { FirstMatchDeadlineModal } from '../market/FirstMatchDeadlineModal';
import { PreSemifinalExchangeModal } from '../market/PreSemifinalExchangeModal';
import { FloatingPressBuddy } from '../social/FloatingPressBuddy';
import { PressConferenceModal } from '../social/PressConferenceModal';
import { isMatchDayPopupEnabled } from '../../utils/match/matchHelpers';
import { ensureTransferMarketState, runAiTransferMarketTick } from '../../utils/market/transferMarketEngine';


interface CareerHubProps {
    gameData: GameData;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    onResetGame: () => void;
    theme: 'light' | 'dark';
    setTheme: (theme: 'light' | 'dark') => void;
    saveGame: () => void;
    loadGame: () => void;
    showFeedback: (message: string, type?: 'success' | 'error') => void;
}

const BottomNavBar = ({ 
    activeScreen, 
    setScreen
}: { 
    activeScreen: CareerScreen; 
    setScreen: (screen: CareerScreen) => void;
}) => {
    const navItems = [
        { name: 'HOME', screen: 'DASHBOARD' as CareerScreen, icon: Home },
        { name: 'STANDINGS', screen: 'LEAGUES' as CareerScreen, icon: Trophy },
        { name: 'FIXTURES', screen: 'SCHEDULE' as CareerScreen, icon: Calendar },
        { name: 'STATS', screen: 'STATS' as CareerScreen, icon: LayoutGrid },
        { name: 'SETTINGS', screen: 'SETTINGS' as CareerScreen, icon: SettingsIcon },
    ];
    return (
        <nav aria-label="Primary Navigation" className="bg-white/95 dark:bg-[#100728]/95 border-t border-slate-200 dark:border-white/15 flex items-center justify-around h-[64px] pb-1 backdrop-blur-xl sticky bottom-0 z-50 px-2 shadow-2xl">
            {navItems.map(item => {
                const isActive = activeScreen === item.screen;
                return (
                    <button
                        type="button"
                        key={item.name}
                        onClick={() => setScreen(item.screen)}
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={item.name}
                        className={`relative flex flex-col items-center justify-center gap-0.5 flex-1 min-h-[44px] py-1.5 transition-all duration-150 cursor-pointer active:scale-95 ${
                            isActive 
                                ? 'text-fuchsia-700 dark:text-amber-300 font-black' 
                                : 'text-slate-600 dark:text-purple-200/75 hover:text-slate-900 dark:hover:text-white font-bold'
                        }`}
                    >
                        {isActive && (
                            <motion.div 
                                layoutId="nav-active"
                                className="absolute -top-0.5 w-10 h-1 bg-gradient-to-r from-fuchsia-500 to-amber-400 rounded-full"
                                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            />
                        )}
                        <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                        <span className="font-broadcast text-[11px] font-extrabold tracking-wider uppercase truncate px-0.5 whitespace-nowrap">
                            {item.name}
                        </span>
                    </button>
                );
            })}
        </nav>
    );
};

const SCREEN_LABELS: Partial<Record<CareerScreen, string>> = {
    LEAGUES: 'Standings',
    SCHEDULE: 'Schedule & Fixtures',
    LINEUPS: 'Lineups & Squad',
    EDITOR: 'Editor Studio',
    PLAYER_DATABASE: 'Player Database',
    NEWS: 'Newsroom',
    STATS: 'Stats & Leaders',
    SETTINGS: 'Settings',
    AWARDS_RECORDS: 'Awards & Records',
    END_OF_FORMAT: 'Format Summary',
    CHAMPIONS_LEAGUE: 'Champions League',
    WORLD_LEAGUE: 'World League',
    SEASON_TRANSITION: 'Season Hub',
    TRANSFERS: 'Transfer Market',
    COMPARISON: 'Player Comparison',
    SPONSOR_ROOM: 'Sponsor Room',
    SIKE_SHARE: 'Sike Share',
    SIGNIFY_AI: 'Home',
};

const HIDE_TOP_BACK_BAR = new Set<CareerScreen>([
    'DASHBOARD',
    'LIVE_MATCH',
    'AUCTION_ROOM',
    'PLAYER_PROFILE',
    'MATCH_RESULT',
    'FORWARD_RESULTS',
    'SHOT_SELECTION',
]);

const CareerHub: React.FC<CareerHubProps> = ({ gameData, setGameData, onResetGame, theme, setTheme, saveGame, loadGame, showFeedback }) => {
    const [screen, setScreenState] = useState<CareerScreen>('DASHBOARD');
    const [screenHistory, setScreenHistory] = useState<CareerScreen[]>([]);

    const setScreen = useCallback((next: CareerScreen) => {
        setScreenState(prev => {
            if (prev === next) return prev;
            if (next === 'DASHBOARD') {
                setScreenHistory([]);
            } else {
                setScreenHistory(hist => {
                    const last = hist[hist.length - 1];
                    if (last === prev) return hist;
                    return [...hist.slice(-14), prev];
                });
            }
            return next;
        });
    }, []);

    const handleGoBack = useCallback(() => {
        playSFX('click');
        setScreenHistory(hist => {
            if (hist.length === 0) {
                setScreenState('DASHBOARD');
                return [];
            }
            const target = hist[hist.length - 1];
            setScreenState(target);
            return hist.slice(0, -1);
        });
    }, []);
    const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
    const [playerProfileFormat, setPlayerProfileFormat] = useState<Format>(gameData.currentFormat);
    const [selectedMatchResult, setSelectedMatchResult] = useState<MatchResult | null>(null);
    const [forwardSimResults, setForwardSimResults] = useState<MatchResult[]>([]);
    const [profileOrigin, setProfileOrigin] = useState<CareerScreen>('STATS');
    const [matchResultOrigin, setMatchResultOrigin] = useState<CareerScreen>('DASHBOARD');
    const [editingPlayerForEditor, setEditingPlayerForEditor] = useState<Player | null>(null);
    const [showModeSelector, setShowModeSelector] = useState(false);
    const [awardsInitialTab, setAwardsInitialTab] = useState<'AWARDS' | 'RECORDS' | 'HALL_OF_FAME'>('HALL_OF_FAME');
    const [simModalOpen, setSimModalOpen] = useState(false);
    const [showQuickPressModal, setShowQuickPressModal] = useState(false);
    const [simModalMode, setSimModalMode] = useState<SimMode | null>(null);
    const [matchDayModalMatch, setMatchDayModalMatch] = useState<Match | null>(null);
    const [showFirstMatchGate, setShowFirstMatchGate] = useState<boolean>(false);
    const [pendingFirstMatchAction, setPendingFirstMatchAction] = useState<(() => void) | null>(null);
    const [showPreSemifinalGate, setShowPreSemifinalGate] = useState<boolean>(false);
    const [pendingPreSemifinalAction, setPendingPreSemifinalAction] = useState<(() => void) | null>(null);

    const isFirstMatchGateRequired = useCallback((data: GameData): boolean => {
        const totalMatchesPlayed = Object.values(data.matchResults || {}).reduce(
            (sum: number, arr) => sum + ((arr as MatchResult[] | undefined)?.length || 0),
            0
        );
        if (totalMatchesPlayed > 0) return false;
        return !data.transferMarket?.firstMatchConfirmedBySeason?.[data.currentSeason];
    }, []);

    const isPreSemifinalGateRequired = useCallback((data: GameData, targetFormat: Format): boolean => {
        const schedule = data.schedule[targetFormat] || [];
        const idx = data.currentMatchIndex[targetFormat] || 0;
        const nextMatch = schedule[idx];
        if (!nextMatch) return false;
        const isSemi =
            nextMatch.group === 'Semi-Finals' ||
            String(nextMatch.matchNumber).toUpperCase().startsWith('SF');
        if (!isSemi) return false;
        const key = `S${data.currentSeason}-${targetFormat}`;
        return !data.transferMarket?.preSemifinalExchangeDone?.[key];
    }, []);

    const runWithSeasonGates = useCallback(
        (targetFormat: Format, action: () => void) => {
            if (isFirstMatchGateRequired(gameData)) {
                setPendingFirstMatchAction(() => action);
                setShowFirstMatchGate(true);
                return;
            }
            if (isPreSemifinalGateRequired(gameData, targetFormat)) {
                setPendingPreSemifinalAction(() => action);
                setShowPreSemifinalGate(true);
                return;
            }
            action();
        },
        [gameData, isFirstMatchGateRequired, isPreSemifinalGateRequired]
    );

    const handleOpenSimModal = useCallback((mode?: SimMode | null) => {
        runWithSeasonGates(gameData.currentFormat, () => {
            setSimModalMode(mode ?? null);
            setSimModalOpen(true);
        });
    }, [gameData.currentFormat, runWithSeasonGates]);

    const { runSimulationForCurrentFormat, updateStatsFromMatch } = useSimulation(gameData, setGameData);

    const optimizeAllSquads = () => {
        if (!gameData) return;
        setGameData(prev => {
            if (!prev) return null;
            const format = prev.currentFormat;
            const finalPlayingXIs = { ...prev.playingXIs };
            
            const updatedTeams = prev.teams.map(t => {
                const autoXI = generateAutoXI(t.squad, format);
                const newXIIds = autoXI.map(p => p.id);
                finalPlayingXIs[t.id] = { ...finalPlayingXIs[t.id], [format]: newXIIds };

                let cid = t.captainId;
                if (!cid || !newXIIds.includes(cid)) {
                    cid = [...autoXI].sort((a,b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill))[0]?.id || null;
                }

                return { ...t, captainId: cid };
            });

            return { ...prev, teams: updatedTeams, playingXIs: finalPlayingXIs };
        });
        showFeedback("Squads Optimized: Balanced Playing XI enforced.", "success");
    };

    useEffect(() => {
        if (gameData && (!gameData.sponsorships || !gameData.popularity || !gameData.news)) {
             setGameData(prev => {
                 if (!prev) return null;
                 return {
                     ...prev,
                     popularity: prev.popularity ?? 50,
                     sponsorships: prev.sponsorships ?? INITIAL_SPONSORSHIPS,
                     news: prev.news ?? INITIAL_NEWS
                 };
             });
        }
    }, [gameData, setGameData]);

    const userTeam = useMemo(() => {
        return gameData.teams.find(t => t.id === gameData.userTeamId) || gameData.teams[0];
    }, [gameData]);

    useEffect(() => {
        const schedule = gameData.schedule[gameData.currentFormat];
        const currentMatchIndex = gameData.currentMatchIndex[gameData.currentFormat];

        if (currentMatchIndex >= schedule.length) {
            const awardExists = gameData.awardsHistory.some(a => a.season === gameData.currentSeason && a.format === gameData.currentFormat);
            
            if (!awardExists) {
                const newAward = calculateSeasonAwards(gameData, gameData.currentFormat);
                setGameData(prev => prev ? { ...prev, awardsHistory: [...prev.awardsHistory, newAward] } : null);
                setScreen('END_OF_FORMAT');
            }
        }
    }, [gameData.currentMatchIndex, gameData.currentFormat, gameData.currentSeason, gameData.awardsHistory, gameData.teams, gameData.allPlayers, gameData.matchResults, gameData.schedule, setGameData]);

    const handleUpdatePlayer = (updatedPlayer: Player) => {
        setGameData(prevData => {
            if (!prevData) return null;
            const newAllPlayers = prevData.allPlayers.map(p => p.id === updatedPlayer.id ? updatedPlayer : p);
            const newTeams = prevData.teams.map(team => ({
                ...team,
                squad: team.squad.map(squadPlayer => newAllPlayers.find(p => p.id === squadPlayer.id) || squadPlayer)
            }));
            return { ...prevData, allPlayers: newAllPlayers, teams: newTeams };
        });
    };

    const handleCreatePlayer = (newPlayer: Player) => {
        setGameData(prevData => {
            if (!prevData) return null;
            return { ...prevData, allPlayers: [...prevData.allPlayers, newPlayer] };
        });
    };

    const handleUpdateGround = (code: string, newPitch: string) => setGameData(prev => prev ? { ...prev, grounds: prev.grounds.map(g => g.code === code ? { ...g, pitch: newPitch } : g) } : null);
    
    const handleUpdateScoreLimits = (groundCode: string, format: Format, field: any, value: any, inning: number) => {
        setGameData(prev => {
            if (!prev) return null;
            const numValue = parseInt(value, 10);
            const newLimits: any = JSON.parse(JSON.stringify(prev.scoreLimits || {}));
            if (!newLimits[groundCode]) newLimits[groundCode] = {};
            if (!newLimits[groundCode][format]) newLimits[groundCode][format] = {};
            if (!newLimits[groundCode][format][inning]) newLimits[groundCode][format][inning] = {};
            
            if (value === '' || isNaN(numValue) || numValue <= 0) {
                delete newLimits[groundCode][format][inning][field];
            } else {
                newLimits[groundCode][format][inning][field] = numValue;
            }
            
            return { ...prev, scoreLimits: newLimits };
        });
    };

    const handleUpdateCaptain = useCallback((teamId: string, format: Format, playerId: string) => {
        setGameData(prevData => {
            if (!prevData) return null;
            const targetTeam = prevData.teams.find(t => t.id === teamId);
            if (targetTeam && targetTeam.captains[format] === playerId) {
                return prevData;
            }
            return {
                ...prevData,
                teams: prevData.teams.map(t => {
                    if (t.id === teamId) {
                        return { ...t, captains: { ...t.captains, [format]: playerId } };
                    }
                    return t;
                })
            };
        });
        showFeedback("Captain updated!");
    }, [showFeedback, setGameData]);

    const handleUpdatePlayingXI = useCallback((teamId: string, format: Format, newXI: string[]) => {
        setGameData(prevData => {
            if (!prevData) return null;
            const teamXIs = prevData.playingXIs[teamId] || {};
            const currentXI = teamXIs[format] || [];
            
            // Check if the squads are identical in length and content
            if (currentXI.length === newXI.length && currentXI.every((val, i) => val === newXI[i])) {
                return prevData;
            }
            
            return {
                ...prevData,
                playingXIs: {
                    ...prevData.playingXIs,
                    [teamId]: {
                        ...teamXIs,
                        [format]: newXI
                    }
                }
            };
        });
    }, [setGameData]);

    const simulateBackgroundMatches = (currentData: GameData): GameData => {
        let updatedData = JSON.parse(JSON.stringify(currentData)) as GameData;
        Object.values(Format).forEach(f => {
            if (f === updatedData.currentFormat) return; 

            const schedule = updatedData.schedule[f];
            let mIdx = updatedData.currentMatchIndex[f];
            
            for (let i = 0; i < 8; i++) {
                if (mIdx < schedule.length) {
                    let match = JSON.parse(JSON.stringify(schedule[mIdx]));
                    
                    if (match.group !== 'Round-Robin') {
                        const standings = updatedData.standings[f];
                        const getTeamName = (pos: number) => standings[pos - 1]?.teamName;
                        const resolvePlaceholder = (placeholder: string) => {
                            if (['1st', '2nd', '3rd', '4th'].includes(placeholder)) return getTeamName(parseInt(placeholder[0]));
                            if (placeholder.startsWith('SF')) {
                                const sfRes = updatedData.matchResults[f].find(r => r.matchNumber === placeholder.split(' ')[0]);
                                return updatedData.teams.find(t => t.id === sfRes?.winnerId)?.name || 'TBD';
                            }
                            return placeholder;
                        };
                        match.teamA = resolvePlaceholder(match.teamA) || 'TBD';
                        match.teamB = resolvePlaceholder(match.teamB) || 'TBD';
                        if (match.teamA === 'TBD' || match.teamB === 'TBD') break;
                    }

                    const result = runSimulationForCurrentFormat(match, updatedData);
                    updatedData = updateStatsFromMatch(result, f, updatedData);
                    updatedData.currentMatchIndex[f]++;
                    mIdx++;
                }
            }
        });
        return updatedData;
    };

    const executeForwardDay = () => {
        if (!userTeam) return;
        let currentData = { ...gameData };
        let matchIndex = currentData.currentMatchIndex[currentData.currentFormat];
        let schedule = currentData.schedule[currentData.currentFormat];
        const results: MatchResult[] = [];
        const newNewsItems: NewsArticle[] = [];

        currentData = simulateBackgroundMatches(currentData);

        for(let i=0; i<5; i++) {
            if (matchIndex + i < schedule.length) {
                const m = schedule[matchIndex+i];
                if (m.teamA === userTeam.name || m.teamB === userTeam.name) {
                    const preNews = generatePreMatchNews(m, currentData);
                    newNewsItems.push(preNews);
                    const rivalryNews = generateRivalryNewsAndTrolls(m, currentData);
                    newNewsItems.push(...rivalryNews);
                    const rivalrySike = generateRivalrySikePosts(m, currentData);
                    if (rivalrySike.length > 0) {
                        const currSike = currentData.sikeShareData || initSikeShareData(currentData);
                        currentData = {
                            ...currentData,
                            sikeShareData: {
                                ...currSike,
                                posts: [...rivalrySike, ...currSike.posts].slice(0, 80)
                            }
                        };
                    }
                    break;
                }
            }
        }

        let simulatedCount = 0;
        const maxSimulations = 8;

        while (matchIndex < schedule.length && simulatedCount < maxSimulations) {
            let matchToSim = JSON.parse(JSON.stringify(schedule[matchIndex]));
            
            if (matchToSim.group !== 'Round-Robin') {
                const standings = currentData.standings[currentData.currentFormat];
                const getTeamName = (pos: number) => standings[pos - 1]?.teamName;
                const resolvePlaceholder = (placeholder: string) => {
                    if (['1st', '2nd', '3rd', '4th'].includes(placeholder)) {
                        const pos = parseInt(placeholder[0]);
                        return getTeamName(pos);
                    }
                    if (placeholder.startsWith('SF')) {
                        const sfMatchNumber = placeholder.split(' ')[0];
                        const sfResult = currentData.matchResults[currentData.currentFormat].find(r => r.matchNumber === sfMatchNumber);
                        const winner = currentData.teams.find(t => t.id === sfResult?.winnerId);
                        return winner?.name || null;
                    }
                    return placeholder;
                };
                matchToSim.teamA = resolvePlaceholder(matchToSim.teamA) || 'TBD';
                matchToSim.teamB = resolvePlaceholder(matchToSim.teamB) || 'TBD';
                
                if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') break; 
            }

            const isUserTeamMatch = matchToSim.teamA === userTeam.name || matchToSim.teamB === userTeam.name;
            if (isUserTeamMatch) break;

            const result = runSimulationForCurrentFormat(matchToSim, currentData);
            currentData = updateStatsFromMatch(result, currentData.currentFormat, currentData);
            currentData.currentMatchIndex[currentData.currentFormat]++; 
            results.push(result);
            simulatedCount++;
            
            if (matchToSim.group !== 'Round-Robin' || Math.random() < 0.3) {
                const sponsorship = currentData.sponsorships?.[currentData.currentFormat] || INITIAL_SPONSORSHIPS[currentData.currentFormat];
                newNewsItems.push(generateMatchNews(result, currentData.currentFormat, sponsorship));
                newNewsItems.push(...generateRivalryNewsAndTrolls(matchToSim, currentData, result));
            }
            
            matchIndex++;
        }

        if (newNewsItems.length > 0) currentData.news = [...newNewsItems, ...currentData.news].slice(0, 50);

        if (results.length > 0) {
            setForwardSimResults(results);
            setGameData(currentData); 
            setScreen('FORWARD_RESULTS');
        } else {
             if (matchIndex < schedule.length) {
                 if (newNewsItems.length > 0) {
                     setGameData(prev => prev ? { ...prev, news: [...newNewsItems, ...prev.news] } : null);
                 }
                 showFeedback("Match 1 or upcoming user match is next.", "success");
             } else {
                 showFeedback("Tournament matches completed.", "success");
             }
        }
    };

    const handleForwardDay = () => {
        runWithSeasonGates(gameData.currentFormat, executeForwardDay);
    };

    const executePlayMatch = () => {
        if (!userTeam) return;
        
        const schedule = gameData.schedule[gameData.currentFormat];
        const currentMatchIndex = gameData.currentMatchIndex[gameData.currentFormat];
        if (currentMatchIndex >= schedule.length) return;

        let matchToSim = JSON.parse(JSON.stringify(schedule[currentMatchIndex]));

        if (matchToSim.group !== 'Round-Robin') {
             const standings = gameData.standings[gameData.currentFormat];
             const getTeamName = (pos: number) => standings[pos - 1]?.teamName;
             const resolvePlaceholder = (placeholder: string) => {
                if (['1st', '2nd', '3rd', '4th'].includes(placeholder)) return getTeamName(parseInt(placeholder[0]));
                if (placeholder.startsWith('SF')) {
                    const sfMatchNumber = placeholder.split(' ')[0];
                    const sfResult = gameData.matchResults[gameData.currentFormat].find(r => r.matchNumber === sfMatchNumber);
                    return gameData.teams.find(t => t.id === sfResult?.winnerId)?.name || null;
                }
                return placeholder;
            };
            matchToSim.teamA = resolvePlaceholder(matchToSim.teamA) || 'TBD';
            matchToSim.teamB = resolvePlaceholder(matchToSim.teamB) || 'TBD';
        }

        if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') {
            showFeedback("Waiting for league stage to conclude.", "error");
            return;
        }

        // First-Class matches are not playable ball-by-ball; generate tournament results directly
        if (gameData.currentFormat === Format.SHIELD) {
            handleSimulateMatch();
            return;
        }

        const isUserTeamMatch = matchToSim.teamA === userTeam.name || matchToSim.teamB === userTeam.name;
        
        if (isUserTeamMatch) {
            if (!gameData.activeMatch && isMatchDayPopupEnabled()) {
                setMatchDayModalMatch(matchToSim);
                return;
            }

            // Validate lineup for injuries or optional workload rest breaks
            const playingXIIds = gameData.playingXIs[userTeam.id]?.[gameData.currentFormat] || [];
            const unavailablePlayers = playingXIIds
                .map(id => userTeam.squad.find(p => p.id === id))
                .filter(p => p && (p.injury || (p.contractClauses?.restMatchesRemaining || 0) > 0));

            if (unavailablePlayers.length > 0) {
                const firstOut = unavailablePlayers[0]!;
                const reasonText = firstOut.injury
                    ? `${firstOut.name} is injured.`
                    : `${firstOut.name} invoked an optional workload rest (${firstOut.contractClauses?.restMatchesRemaining} match${(firstOut.contractClauses?.restMatchesRemaining || 1) > 1 ? 'es' : ''}).`;
                showFeedback(`Cannot start match! ${reasonText} Replace them in Lineups.`, "error");
                setScreen('LINEUPS');
                return;
            }

            setScreen('LIVE_MATCH');
        } else {
             const result = runSimulationForCurrentFormat(matchToSim, gameData);
             const updatedData = updateStatsFromMatch(result, gameData.currentFormat, gameData);
             updatedData.currentMatchIndex[gameData.currentFormat]++;
             const sponsorship = updatedData.sponsorships?.[updatedData.currentFormat] || INITIAL_SPONSORSHIPS[updatedData.currentFormat];
             const newsItem = generateMatchNews(result, updatedData.currentFormat, sponsorship);
             updatedData.news = [newsItem, ...updatedData.news].slice(0, 50);

             processMatchSikeShareUpdate(result, updatedData).then(sikeDiff => {
                 setGameData(prev => {
                     if (!prev) return null;
                     const currSike = prev.sikeShareData || initSikeShareData(prev);
                     return {
                         ...prev,
                         sikeShareData: {
                             ...currSike,
                             ...sikeDiff,
                             posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                         }
                     };
                 });
             });

             setGameData(updatedData);
             setSelectedMatchResult(result);
             setMatchResultOrigin('DASHBOARD');
             setScreen('MATCH_RESULT');
        }
    };

    const handlePlayMatch = () => {
        runWithSeasonGates(gameData.currentFormat, executePlayMatch);
    };

    const executeSimulateMatch = () => {
        const schedule = gameData.schedule[gameData.currentFormat];
        const currentMatchIndex = gameData.currentMatchIndex[gameData.currentFormat];
        if (!schedule || currentMatchIndex >= schedule.length) return;

        let matchToSim = JSON.parse(JSON.stringify(schedule[currentMatchIndex]));
        matchToSim = resolveMatch(matchToSim, gameData, gameData.currentFormat);

        if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') {
            showFeedback("Waiting for league stage or preceding knockout to conclude.", "error");
            return;
        }

        const result = runSimulationForCurrentFormat(matchToSim, gameData);
        const updatedData = updateStatsFromMatch(result, gameData.currentFormat, gameData);
        updatedData.currentMatchIndex[gameData.currentFormat]++;
        const sponsorship = updatedData.sponsorships?.[updatedData.currentFormat] || INITIAL_SPONSORSHIPS[updatedData.currentFormat];
        const newsItem = generateMatchNews(result, updatedData.currentFormat, sponsorship);
        updatedData.news = [newsItem, ...updatedData.news].slice(0, 50);

        processMatchSikeShareUpdate(result, updatedData).then(sikeDiff => {
            setGameData(prev => {
                if (!prev) return null;
                const currSike = prev.sikeShareData || initSikeShareData(prev);
                return {
                    ...prev,
                    sikeShareData: {
                        ...currSike,
                        ...sikeDiff,
                        posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                    }
                };
            });
        });

        setGameData(updatedData);
        setSelectedMatchResult(result);
        setMatchResultOrigin('DASHBOARD');
        setScreen('MATCH_RESULT');
        showFeedback(`Match ${result.matchNumber} simulated!`, "success");
    };

    const handleSimulateMatch = () => {
        runWithSeasonGates(gameData.currentFormat, executeSimulateMatch);
    };

    const executeSimulateFormat = (targetFormat?: Format) => {
        const formatToSim = targetFormat || gameData.currentFormat;
        let workingData = JSON.parse(JSON.stringify(gameData)) as GameData;
        const schedule = workingData.schedule[formatToSim] || [];
        let currentIndex = workingData.currentMatchIndex[formatToSim] || 0;

        const resultsAdded: MatchResult[] = [];

        while (currentIndex < schedule.length) {
            let matchToSim = JSON.parse(JSON.stringify(schedule[currentIndex]));
            matchToSim = resolveMatch(matchToSim, workingData, formatToSim);

            if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') break;

            const result = runSimulationForCurrentFormat(matchToSim, workingData);
            workingData = updateStatsFromMatch(result, formatToSim, workingData);
            workingData.currentMatchIndex[formatToSim]++;
            currentIndex++;
            resultsAdded.push(result);
        }

        if (resultsAdded.length > 0) {
            const lastResult = resultsAdded[resultsAdded.length - 1];
            processMatchSikeShareUpdate(lastResult, workingData).then(sikeDiff => {
                setGameData(prev => {
                    if (!prev) return null;
                    const currSike = prev.sikeShareData || initSikeShareData(prev);
                    return {
                        ...prev,
                        sikeShareData: {
                            ...currSike,
                            ...sikeDiff,
                            posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                        }
                    };
                });
            });

            setGameData(workingData);
            setSelectedMatchResult(lastResult);
            setMatchResultOrigin('DASHBOARD');
            setScreen('MATCH_RESULT');
            showFeedback(`Simulated all remaining matches in ${formatToSim}! 🏆`, 'success');
        } else {
            showFeedback(`No playable matches left in ${formatToSim}.`, 'error');
        }
    };

    const handleSimulateFormat = (targetFormat?: Format) => {
        runWithSeasonGates(targetFormat || gameData.currentFormat, () => executeSimulateFormat(targetFormat));
    };

    const executeSimulateSeason = () => {
        const formats: Format[] = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];
        let workingData = JSON.parse(JSON.stringify(gameData)) as GameData;
        let totalSimulated = 0;
        let lastResult: MatchResult | null = null;

        formats.forEach(f => {
            const schedule = workingData.schedule[f] || [];
            let currentIndex = workingData.currentMatchIndex[f] || 0;

            while (currentIndex < schedule.length) {
                let matchToSim = JSON.parse(JSON.stringify(schedule[currentIndex]));
                matchToSim = resolveMatch(matchToSim, workingData, f);

                if (matchToSim.teamA === 'TBD' || matchToSim.teamB === 'TBD') break;

                const result = runSimulationForCurrentFormat(matchToSim, workingData);
                workingData = updateStatsFromMatch(result, f, workingData);
                workingData.currentMatchIndex[f]++;
                currentIndex++;
                totalSimulated++;
                lastResult = result;
            }
        });

        if (totalSimulated > 0 && lastResult) {
            processMatchSikeShareUpdate(lastResult, workingData).then(sikeDiff => {
                setGameData(prev => {
                    if (!prev) return null;
                    const currSike = prev.sikeShareData || initSikeShareData(prev);
                    return {
                        ...prev,
                        sikeShareData: {
                            ...currSike,
                            ...sikeDiff,
                            posts: sikeDiff.posts ? [...sikeDiff.posts] : currSike.posts
                        }
                    };
                });
            });

            setGameData(workingData);
            setSelectedMatchResult(lastResult);
            setMatchResultOrigin('DASHBOARD');
            setScreen('MATCH_RESULT');
            showFeedback(`Simulated entire Season ${gameData.currentSeason}! All formats completed! 🏆`, 'success');
        } else {
            showFeedback('Season is already complete or no matches left to simulate.', 'error');
        }
    };

    const handleSimulateSeason = () => {
        runWithSeasonGates(gameData.currentFormat, executeSimulateSeason);
    };

    const handleLiveMatchComplete = (result: MatchResult) => {
        const updatedData = updateStatsFromMatch(result, gameData.currentFormat, gameData);
        updatedData.currentMatchIndex[gameData.currentFormat]++;
        updatedData.activeMatch = null; 
        const sponsorship = updatedData.sponsorships?.[updatedData.currentFormat] || INITIAL_SPONSORSHIPS[updatedData.currentFormat];
        const newsItem = generateMatchNews(result, updatedData.currentFormat, sponsorship);
        const matchObj: Match = {
            matchNumber: result.matchNumber,
            teamA: result.firstInning.teamName,
            teamAId: result.firstInning.teamId,
            vs: 'vs',
            teamB: result.secondInning.teamName,
            teamBId: result.secondInning.teamId,
            date: `S${updatedData.currentSeason}`,
            group: 'Round-Robin',
        };
        const rivalryArticles = generateRivalryNewsAndTrolls(matchObj, updatedData, result);
        const rivalrySikePosts = generateRivalrySikePosts(matchObj, updatedData, result);
        updatedData.news = [...rivalryArticles, newsItem, ...updatedData.news].slice(0, 60);
        if (rivalrySikePosts.length > 0) {
            const currSike = updatedData.sikeShareData || initSikeShareData(updatedData);
            updatedData.sikeShareData = {
                ...currSike,
                posts: [...rivalrySikePosts, ...currSike.posts].slice(0, 80)
            };
        }

        processMatchSikeShareUpdate(result, updatedData).then(sikeDiff => {
            setGameData(prev => {
                if (!prev) return null;
                const currSike = prev.sikeShareData || initSikeShareData(prev);
                const mergedPosts = sikeDiff.posts ? [...rivalrySikePosts, ...sikeDiff.posts.filter(p => !rivalrySikePosts.some(rp => rp.id === p.id))] : currSike.posts;
                return {
                    ...prev,
                    sikeShareData: {
                        ...currSike,
                        ...sikeDiff,
                        posts: mergedPosts.slice(0, 80)
                    }
                };
            });
        });

        setGameData(updatedData);
        setSelectedMatchResult(result);
        setScreen('MATCH_RESULT');
    };

    const handleLiveMatchExit = (stateToSave?: LiveMatchState) => {
        if (stateToSave) {
            setGameData(prev => prev ? { ...prev, activeMatch: stateToSave } : null);
            showFeedback("Match progress saved.", "success");
        } else setGameData(prev => prev ? { ...prev, activeMatch: null } : null);
        setScreen('DASHBOARD');
    }

    const handleFormatChange = useCallback((newFormat: Format) => {
        setGameData(prev => prev ? ({ ...prev, currentFormat: newFormat }) : null);
        setScreen('DASHBOARD');
    }, [setGameData]);

    const handleEndOfSeason = useCallback((retainedPlayers: Player[]) => {
        setGameData((prevData: GameData | null) => {
            if (!prevData) return null;

            const isStruggling = (p: Player) => {
                const stats = p.stats[Format.T20];
                if (!stats || stats.matches < 3) return false;
                if (p.role === PlayerRole.BATSMAN || p.role === PlayerRole.WICKET_KEEPER) {
                    return stats.average < 18;
                }
                return stats.economy > 10.5;
            };

            const leagueBatters = [...prevData.allPlayers].sort((a,b) => (b.stats[Format.T20]?.runs || 0) - (a.stats[Format.T20]?.runs || 0));
            const top50Batters = new Set(leagueBatters.slice(0, 50).map(p => p.id));
            const leagueBowlers = [...prevData.allPlayers].sort((a,b) => (b.stats[Format.T20]?.wickets || 0) - (a.stats[Format.T20]?.wickets || 0));
            const top50Bowlers = new Set(leagueBowlers.slice(0, 50).map(p => p.id));

            const newTeams = prevData.teams.map(t => {
                let currentSquad: Player[] = [];
                
                if (t.id === prevData.userTeamId) {
                    currentSquad = retainedPlayers.filter(p => !p.isForeign).slice(0, 5);
                } else {
                    // AI Retains up to 5 National players only (0 foreign)
                    const nationalCandidates = t.squad.filter(p => !p.isForeign && !isStruggling(p));
                    const nationalPerformers = nationalCandidates.filter(p => top50Batters.has(p.id) || top50Bowlers.has(p.id));
                    
                    let aiRetained = [...nationalPerformers];
                    if (aiRetained.length < 5) {
                        const others = nationalCandidates.filter(p => !nationalPerformers.includes(p)).sort((a,b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill));
                        aiRetained = [...aiRetained, ...others.slice(0, 5 - aiRetained.length)];
                    }
                    currentSquad = aiRetained.slice(0, 5);
                }

                const updatedSquad = currentSquad.map(p => {
                    if (p.injury && p.injury.durationType === 'seasons') {
                        const nextDuration = p.injury.durationValue - 1;
                        if (nextDuration <= 0) {
                            return { ...p, injury: null };
                        } else {
                            return { ...p, injury: { ...p.injury, durationValue: nextDuration } };
                        }
                    }
                    return p;
                });

                return {
                    ...t,
                    squad: updatedSquad,
                    firstAidKits: (t.firstAidKits || 0) + 1
                };
            });

            // Perform comprehensive Season Performance Evaluation across all formats
            const evaluatedAllPlayers = evaluateAllPlayersForSeason(prevData.allPlayers, prevData.currentSeason);
            const evaluatedMap = new Map(evaluatedAllPlayers.map(p => [p.id, p]));

            // Update all players with evaluation and injury countdown
            const updatedAllPlayers = evaluatedAllPlayers.map(p => {
                let pUpdated = { ...p };
                if (p.injury && p.injury.durationType === 'seasons') {
                    const nextDuration = p.injury.durationValue - 1;
                    if (nextDuration <= 0) {
                        pUpdated.injury = null;
                    } else {
                        pUpdated.injury = { ...p.injury, durationValue: nextDuration };
                    }
                }
                return pUpdated;
            });

            // Populate baseline stats for inactive players so all players have visible form/stats for the draft
            const allPlayersWithStats = populateStatsForInactivePlayers(updatedAllPlayers);

            // Map squads with evaluated players and assign captains/vice-captains
            const newTeamsEvaluated = autoAssignTeamCaptainsAndViceCaptains(newTeams.map(t => ({
                ...t,
                squad: t.squad.map(p => evaluatedMap.get(p.id) || p)
            })));

            const initialStandings = (teams: Team[]) => teams.map(team => ({ teamId: team.id, teamName: team.name, played: 0, won: 0, lost: 0, drawn: 0, points: 0, netRunRate: 0, runsFor: 0, runsAgainst: 0 }));

            const seasonNews: NewsArticle = { 
                id: `s${prevData.currentSeason}-end`, 
                headline: `Season ${prevData.currentSeason+1} Draft Room Open!`, 
                date: new Date().toLocaleDateString(), 
                excerpt: "Teams reveal retained core & prepare for the 22-player draft.", 
                content: "Pre-season draft room is now open with 22 players to draft (10 foreign, 12 national). Every team has been supplied 1 emergency First Aid kit for the upcoming campaign.", 
                type: 'league' as const
            };

            return {
                ...prevData,
                currentSeason: prevData.currentSeason + 1,
                currentFormat: Format.T10,
                transfersMadeThisSeason: 0,
                currentMatchIndex: { 
                    [Format.T10]: 0, 
                    [Format.T20]: 0, 
                    [Format.ODI]: 0, 
                    [Format.SHIELD]: 0,
                    [Format.WLT20]: 0
                } as Record<Format, number>,
                matchResults: { 
                    [Format.T10]: [], 
                    [Format.T20]: [], 
                    [Format.ODI]: [], 
                    [Format.SHIELD]: [],
                    [Format.WLT20]: []
                } as Record<Format, MatchResult[]>,
                standings: { 
                    [Format.T10]: initialStandings(newTeamsEvaluated),
                    [Format.T20]: initialStandings(newTeamsEvaluated), 
                    [Format.ODI]: initialStandings(newTeamsEvaluated), 
                    [Format.SHIELD]: initialStandings(newTeamsEvaluated),
                    [Format.WLT20]: []
                },
                schedule: { 
                    [Format.T10]: generateLeagueSchedule(newTeamsEvaluated, Format.T10, true),
                    [Format.T20]: generateLeagueSchedule(newTeamsEvaluated, Format.T20, true), 
                    [Format.ODI]: generateLeagueSchedule(newTeamsEvaluated, Format.ODI, true), 
                    [Format.SHIELD]: generateLeagueSchedule(newTeamsEvaluated, Format.SHIELD, true),
                    [Format.WLT20]: []
                },
                seasonAppearances: {},
                transferMarket: prevData.transferMarket
                    ? {
                          ...prevData.transferMarket,
                          season: prevData.currentSeason + 1,
                          preSeasonPhase: 'PHASE_1_OPEN',
                          deadlineSecondsRemaining: 180,
                          deadlineRunning: false,
                          seasonForeignShortlistIds: [],
                          offers: [],
                          transferBattles: [],
                          completedTransfers: [],
                          rejectedOffers: [],
                          transferHistory: prevData.transferMarket.transferHistory || [],
                      }
                    : undefined,
                worldLeague: undefined,
                championsLeague: undefined,
                teams: newTeamsEvaluated,
                allPlayers: allPlayersWithStats,
                news: [seasonNews, ...prevData.news].slice(0, 50)
            };
        });
        setScreen('AUCTION_ROOM');
    }, [setGameData]);


    const renderScreen = () => {
        const commonProps = { gameData, userTeam, setGameData, setScreen, showFeedback, optimizeAllSquads };
        switch(screen) {
            case 'DASHBOARD':
            case 'SIGNIFY_AI': 
                return <Dashboard {...commonProps} handlePlayMatch={handlePlayMatch} handleForwardDay={handleForwardDay} handleSimulateMatch={handleSimulateMatch} handleSimulateFormat={handleSimulateFormat} handleSimulateSeason={handleSimulateSeason} handleFormatChange={handleFormatChange} handleOpenSimModal={handleOpenSimModal} />;
            case 'LEAGUES': return <Standings gameData={gameData} setGameData={setGameData} showFeedback={showFeedback} onViewResult={result => { setMatchResultOrigin('LEAGUES'); setSelectedMatchResult(result); setScreen('MATCH_RESULT'); }} />; 
            case 'SCHEDULE': return <Schedule gameData={gameData} setGameData={setGameData} showFeedback={showFeedback} userTeam={userTeam} viewMatchResult={result => { setMatchResultOrigin('SCHEDULE'); setSelectedMatchResult(result); setScreen('MATCH_RESULT'); }} handleSimulateMatch={handleSimulateMatch} handleSimulateFormat={handleSimulateFormat} handleSimulateSeason={handleSimulateSeason} handlePlayMatch={handlePlayMatch} handleForwardDay={handleForwardDay} handleOpenSimModal={handleOpenSimModal} />;
            case 'LINEUPS': return <Lineups {...commonProps} handleUpdatePlayingXI={handleUpdatePlayingXI} handleUpdateCaptain={handleUpdateCaptain} setSelectedPlayer={(p) => { setSelectedPlayer(p); setPlayerProfileFormat(gameData.currentFormat); }} setScreen={(scr) => { setProfileOrigin('LINEUPS'); setScreen(scr); }} />;
            case 'EDITOR': return <Editor {...commonProps} handleUpdatePlayer={handleUpdatePlayer} handleCreatePlayer={handleCreatePlayer} handleUpdateGround={handleUpdateGround} handleUpdateScoreLimits={handleUpdateScoreLimits} initialPlayer={editingPlayerForEditor} />;
            case 'PLAYER_DATABASE': return <PlayerDatabase gameData={gameData} onAddPlayer={() => { setEditingPlayerForEditor(null); setScreen('EDITOR'); }} onViewPlayer={(p) => { setSelectedPlayer(p); setPlayerProfileFormat(gameData.currentFormat); setProfileOrigin('PLAYER_DATABASE'); setScreen('PLAYER_PROFILE'); }} onEditPlayer={(p) => { setEditingPlayerForEditor(p); setScreen('EDITOR'); }} />;
            case 'NEWS': return <News news={gameData.news} gameData={gameData} onOpenPress={() => setScreen('SIKE_SHARE')} />;
            case 'STATS': return <Stats gameData={gameData} viewPlayerProfile={(p, f) => { setSelectedPlayer(p); setPlayerProfileFormat(f); setProfileOrigin('STATS'); setScreen('PLAYER_PROFILE'); }} />;
            case 'SETTINGS': return <Settings gameData={gameData} setGameData={setGameData} setScreen={setScreen} showFeedback={showFeedback} onResetGame={onResetGame} theme={theme} setTheme={setTheme} saveGame={saveGame} loadGame={loadGame} />;
            case 'PLAYER_PROFILE': return <PlayerProfile player={selectedPlayer} gameData={gameData} onBack={() => setScreen(profileOrigin)} initialFormat={playerProfileFormat} onEditPlayer={(p) => { setEditingPlayerForEditor(p); setScreen('EDITOR'); }} />;
            case 'MATCH_RESULT': return <MatchResultScreen result={selectedMatchResult} onBack={() => setScreen(matchResultOrigin)} userTeamId={gameData.userTeamId} gameData={gameData} setGameData={setGameData} showFeedback={showFeedback} />;
            case 'FORWARD_RESULTS': return <ForwardResultsScreen results={forwardSimResults} onBack={() => setScreen('DASHBOARD')} userTeamId={gameData.userTeamId} gameData={gameData} />;
            case 'AWARDS_RECORDS': return <AwardsAndRecordsScreen gameData={gameData} setGameData={setGameData} initialTab={awardsInitialTab as any} />;
            case 'END_OF_FORMAT': return <EndOfFormatScreen gameData={gameData} setGameData={setGameData} showFeedback={showFeedback} handleFormatChange={handleFormatChange} handleEndSeason={handleEndOfSeason} onNavigateToScreen={setScreen} />;
            case 'CHAMPIONS_LEAGUE': case 'SEASON_TRANSITION': return <SeasonTransitionHub gameData={gameData} setGameData={setGameData} setScreen={setScreen} showFeedback={showFeedback} />;
            case 'TRANSFERS': return <Transfers {...commonProps} />;
            case 'COMPARISON': return <ComparisonScreen gameData={gameData} />;
            case 'SPONSOR_ROOM': return <SponsorRoom gameData={gameData} setGameData={setGameData} />;
            case 'SIKE_SHARE': return <SikeShare gameData={gameData} setGameData={setGameData} showFeedback={showFeedback} onViewPlayerProfile={(p) => { setSelectedPlayer(p); setPlayerProfileFormat(gameData.currentFormat); setProfileOrigin('SIKE_SHARE'); setScreen('PLAYER_PROFILE'); }} />;
            case 'AUCTION_ROOM': return <AuctionRoom gameData={gameData} setGameData={setGameData} showFeedback={showFeedback} onAuctionComplete={(teams) => { 
                const teamsWithCaptains = autoAssignTeamCaptainsAndViceCaptains(teams);
                const contractedById = new Map<string, Player>();
                teamsWithCaptains.forEach(t => t.squad.forEach(p => contractedById.set(p.id, p)));
                setGameData(prev => {
                    if (!prev) return null;
                    const syncedAllPlayers = prev.allPlayers.map(p => {
                        const signed = contractedById.get(p.id);
                        return signed
                            ? {
                                  ...p,
                                  teamName: signed.teamName,
                                  contractPrice: signed.contractPrice,
                                  marketValue: signed.marketValue,
                                  contractClauses: signed.contractClauses,
                              }
                            : {
                                  ...p,
                                  teamName: undefined,
                                  contractClauses: undefined,
                              };
                    });
                    const base: GameData = {
                        ...prev,
                        teams: teamsWithCaptains,
                        allPlayers: syncedAllPlayers,
                        transfersMadeThisSeason: 0,
                        seasonAppearances: {},
                    };
                    return {
                        ...base,
                        transferMarket: ensureTransferMarketState(base),
                    };
                });
                setScreen('TRANSFERS');
            }} />;
            case 'SHOT_SELECTION': return <Dashboard {...commonProps} handlePlayMatch={handlePlayMatch} handleForwardDay={handleForwardDay} handleSimulateMatch={handleSimulateMatch} handleSimulateFormat={handleSimulateFormat} handleSimulateSeason={handleSimulateSeason} handleFormatChange={handleFormatChange} handleOpenSimModal={handleOpenSimModal} />;
            case 'LIVE_MATCH': {
                const schedule = gameData.schedule[gameData.currentFormat];
                const currentMatchIndex = gameData.currentMatchIndex[gameData.currentFormat];
                const match = schedule[currentMatchIndex];
                let resolvedMatch = match ? JSON.parse(JSON.stringify(match)) : null;
                if (resolvedMatch) {
                    const resolvePlaceholder = (placeholder: string) => {
                        if (['1st', '2nd', '3rd', '4th'].includes(placeholder)) {
                            const pos = parseInt(placeholder[0]);
                            return gameData.standings[gameData.currentFormat][pos-1]?.teamName || 'TBD';
                        }
                        if (placeholder.startsWith('SF')) {
                            const sfResult = gameData.matchResults[gameData.currentFormat].find(r => r.matchNumber === placeholder.split(' ')[0]);
                            return gameData.teams.find(t => t.id === sfResult?.winnerId)?.name || 'TBD';
                        }
                        return placeholder;
                    };
                    resolvedMatch.teamA = resolvePlaceholder(resolvedMatch.teamA);
                    resolvedMatch.teamB = resolvePlaceholder(resolvedMatch.teamB);
                }
                return resolvedMatch ? (
                    <LiveMatchScreen match={resolvedMatch} gameData={gameData} onMatchComplete={handleLiveMatchComplete} onExit={handleLiveMatchExit} savedState={gameData.activeMatch} /> 
                ) : <div className="p-4 text-center"><p>Tournament finished.</p><button onClick={() => setScreen('DASHBOARD')} className="mt-4 bg-teal-500 text-white px-4 py-2 rounded">Back</button></div>;
            }
            default: return <div>Coming Soon</div>
        }
    }

    const showTopBackBar = !HIDE_TOP_BACK_BAR.has(screen);
    const lockInnerOverflow = ['LIVE_MATCH', 'STATS', 'EDITOR', 'LEAGUES', 'LINEUPS'].includes(screen);

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d051f] text-slate-900 dark:text-slate-100 overflow-hidden">
            <PWAInstallPrompt />
            <main className="flex-grow relative min-h-0 flex flex-col overflow-hidden">
                {showTopBackBar && (
                    <div className="shrink-0 z-30 flex items-center justify-between px-2.5 sm:px-4 py-1.5 bg-white/95 dark:bg-[#12072b]/95 border-b border-slate-200 dark:border-white/10 backdrop-blur-md">
                        <button
                            type="button"
                            onClick={handleGoBack}
                            aria-label="Go back to previous tab"
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-800 dark:text-white font-broadcast text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Back</span>
                        </button>
                        <span className="font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-600 dark:text-amber-300 truncate px-2">
                            {SCREEN_LABELS[screen] || screen}
                        </span>
                    </div>
                )}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={screen}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className={`flex-1 min-h-0 flex flex-col ${lockInnerOverflow ? 'overflow-hidden' : 'android-scroll'}`}
                    >
                         {renderScreen()}
                    </motion.div>
                </AnimatePresence>
            </main>
            {screen !== 'LIVE_MATCH' && (
                <BottomNavBar 
                    activeScreen={screen} 
                    setScreen={setScreen} 
                />
            )}

            {simModalOpen && (
                <SimProgressModal
                    isOpen={simModalOpen}
                    onClose={() => setSimModalOpen(false)}
                    gameData={gameData}
                    setGameData={setGameData}
                    userTeam={userTeam}
                    initialMode={simModalMode}
                    onViewResult={(result) => {
                        setSelectedMatchResult(result);
                        setMatchResultOrigin(screen);
                        setScreen('MATCH_RESULT');
                    }}
                    onPlayMatch={() => {
                        setSimModalOpen(false);
                        handlePlayMatch();
                    }}
                    onNavigateToScreen={(scr) => {
                        setSimModalOpen(false);
                        setScreen(scr);
                    }}
                    showFeedback={showFeedback}
                />
            )}

            {matchDayModalMatch && userTeam && (
                <MatchDayModal
                    match={matchDayModalMatch}
                    gameData={gameData}
                    userTeam={userTeam}
                    setGameData={setGameData}
                    showFeedback={showFeedback}
                    onClose={() => setMatchDayModalMatch(null)}
                    onOpenLineups={() => {
                        setMatchDayModalMatch(null);
                        setScreen('LINEUPS');
                    }}
                    onStartMatch={() => {
                        const playingXIIds = gameData.playingXIs[userTeam.id]?.[gameData.currentFormat] || [];
                        const unavailablePlayers = playingXIIds
                            .map(id => userTeam.squad.find(p => p.id === id))
                            .filter(p => p && (p.injury || (p.contractClauses?.restMatchesRemaining || 0) > 0));

                        if (unavailablePlayers.length > 0) {
                            const firstOut = unavailablePlayers[0]!;
                            const msg = firstOut.injury
                                ? `${firstOut.name} is injured.`
                                : `${firstOut.name} is on an optional workload rest (${firstOut.contractClauses?.restMatchesRemaining}m).`;
                            showFeedback(`Cannot start match! ${msg} Use Condition Playing XI to replace them.`, "error");
                            return;
                        }

                        setMatchDayModalMatch(null);
                        setScreen('LIVE_MATCH');
                    }}
                />
            )}

            {showFirstMatchGate && (
                <FirstMatchDeadlineModal
                    gameData={gameData}
                    onOpenTransferCentre={() => {
                        setShowFirstMatchGate(false);
                        setPendingFirstMatchAction(null);
                        setScreen('TRANSFERS');
                    }}
                    onConfirmFirstMatch={() => {
                        setGameData(prev => {
                            if (!prev) return null;
                            const surged = runAiTransferMarketTick(prev, 'DEADLINE_SURGE');
                            const market = ensureTransferMarketState(surged);
                            return {
                                ...surged,
                                transferMarket: {
                                    ...market,
                                    preSeasonPhase: 'LOCKED',
                                    deadlineRunning: false,
                                    firstMatchConfirmedBySeason: {
                                        ...market.firstMatchConfirmedBySeason,
                                        [surged.currentSeason]: true,
                                    },
                                },
                            };
                        });
                        setShowFirstMatchGate(false);
                        const actionToRun = pendingFirstMatchAction;
                        setPendingFirstMatchAction(null);
                        if (actionToRun) {
                            setTimeout(() => actionToRun(), 30);
                        }
                    }}
                />
            )}

            {showPreSemifinalGate && (
                <PreSemifinalExchangeModal
                    gameData={gameData}
                    setGameData={setGameData}
                    showFeedback={showFeedback}
                    onCompleteAndContinue={() => {
                        const key = `S${gameData.currentSeason}-${gameData.currentFormat}`;
                        setGameData(prev => {
                            if (!prev) return null;
                            const market = ensureTransferMarketState(prev);
                            return {
                                ...prev,
                                transferMarket: {
                                    ...market,
                                    preSemifinalExchangeDone: {
                                        ...market.preSemifinalExchangeDone,
                                        [key]: true,
                                    },
                                },
                            };
                        });
                        setShowPreSemifinalGate(false);
                        const actionToRun = pendingPreSemifinalAction;
                        setPendingPreSemifinalAction(null);
                        if (actionToRun) {
                            setTimeout(() => actionToRun(), 30);
                        }
                    }}
                />
            )}

            {/* Floating Moving Press Companion (customizable / toggleable in Settings) */}
            <FloatingPressBuddy
                onOpenPress={() => {
                    playSFX('click');
                    setShowQuickPressModal(true);
                }}
            />

            {showQuickPressModal && (
                <PressConferenceModal
                    isOpen={showQuickPressModal}
                    topic="GENERAL"
                    contextSummary={`${userTeam?.name || 'Franchise'} Season ${gameData.currentSeason} ${gameData.currentFormat} quick Press Room check-in.`}
                    gameData={gameData}
                    setGameData={setGameData}
                    onClose={() => setShowQuickPressModal(false)}
                    onFeedback={showFeedback}
                />
            )}
        </div>
    );
};

export default CareerHub;
