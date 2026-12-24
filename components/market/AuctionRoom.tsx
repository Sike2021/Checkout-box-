import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
    AuctionPoolId,
    DirectSigningRolePromise,
    Format,
    FranchiseAiProfile,
    GameData,
    Player,
    Team,
    TeamKit,
} from '../../types';
import { getPlayerMarketPrice, getRoleFullName } from '../../utils';
import {
    playSFX,
    startBidTukTuk,
    setBidTukTukIntensity,
    stopBidTukTuk,
    isBidTukTukEnabled,
    setBidTukTukEnabled,
} from '../../utils/core/coreServices';
import {
    DRAFT_FOREIGN_PLAYERS,
    DRAFT_MIN_SQUAD_SIZE,
    DRAFT_NATIONAL_PLAYERS,
    DRAFT_SQUAD_SIZE,
    MAX_RETAINED_NATIONAL_PLAYERS,
} from '../../data';
import {
    AUCTION_POOLS,
    buildEightAuctionPools,
    buildFranchiseAiProfile,
    buildSeason100ForeignShortlist,
    chunkIntoFive,
    computeMarqueePlayerIds,
    DIRECT_SIGN_MAX_FOREIGN,
    DIRECT_SIGN_MAX_NATIONAL,
    formatPKR,
    FRANCHISE_MAX_EMERGING,
    FRANCHISE_MAX_FOREIGN,
    FRANCHISE_MAX_NATIONAL,
    FRANCHISE_MAX_SQUAD,
    FRANCHISE_MIN_SQUAD,
    FRANCHISE_STARTING_PURSE_CR,
    getAuctionBaseTier,
    getDirectFreeAgentPrice,
    getDynamicPlayerValuation,
    getEffectiveBasePrice,
    MAX_PLAYER_PRICE_CR,
    roundCrores,
    roundToFiveLakhs,
} from '../../utils/market/marketRules';
import { isAssociateNation, isRestrictedNationFromDraft } from '../../utils/market/marketRules';
import { autoAssignTeamCaptainsAndViceCaptains } from '../../utils/career/inactivePlayerStats';
import { applyPromiseEnforcementToTeam, evaluateRetentionWillingness, getHappinessLabel, getPlayerHappiness } from '../../utils/career/careerEngines';
import { getTeamShortCode, getTeamVisuals } from '../../utils/match/matchHelpers';
import { BroadcastBackdrop, BroadcastTeamShield, CountryFlag } from '../match/BroadcastGraphics';
import { JerseySvg } from '../squad/JerseySvg';
import DirectSigningStage, { DirectSigningExtraClauses, DirectSigningLogItem } from './DirectSigningStage';
import { PressConferenceModal } from '../social/PressConferenceModal';
import { generateSikeShareEventPosts } from '../../geminiService';
import { initSikeShareData } from '../../utils/social/socialEngine';
import {
    Gavel,
    Users,
    Globe,
    CheckCircle2,
    AlertCircle,
    ChevronRight,
    FastForward,
    UserCheck,
    X,
    Search,
    SkipForward,
    Shield,
    Mic,
} from 'lucide-react';

interface AuctionRoomProps {
    gameData: GameData;
    setGameData?: React.Dispatch<React.SetStateAction<GameData | null>>;
    showFeedback?: (msg: string, type?: 'success' | 'error') => void;
    onAuctionComplete: (updatedTeams: Team[]) => void;
}

interface AuctionLogEntry {
    id: string;
    poolTitle: string;
    playerName: string;
    nationality: string;
    isForeign: boolean;
    soldToTeamId: string | null;
    soldToTeamName: string;
    price: number;
    status: 'SOLD' | 'UNSOLD';
}

const buildKitForTeam = (team: Team | null, gameData: GameData): TeamKit => {
    const vis = getTeamVisuals(team?.id || team?.name || 'kings', gameData);
    const matchedData = gameData.allTeamsData?.find(t => t.id === team?.id || t.name === team?.name);
    const baseKit = team?.kit || matchedData?.kit;
    if (baseKit) return baseKit;
    return {
        primaryColor: vis.primaryColor,
        secondaryColor: vis.secondaryColor,
        accentColor: '#fbbf24',
        trousersColor: '#0f172a',
        padsColor: '#f8fafc',
        helmetColor: vis.primaryColor,
        capColor: vis.primaryColor,
        pattern: 'stripes',
        brandId: 'sike_sports',
    };
};

export const AuctionRoom: React.FC<AuctionRoomProps> = ({ gameData, setGameData, showFeedback, onAuctionComplete }) => {
    // Season 1 New Game has NO Retentions — launches straight into empty 0/18 squad Mega Auction
    const isFreshNewGameSeason = useMemo(() => {
        const totalMatches = Object.values(gameData.matchResults || {}).reduce(
            (sum: number, list) => sum + ((list as any[])?.length || 0),
            0
        );
        return gameData.currentSeason === 1 && totalMatches === 0 && !gameData.seasonTransitionReports?.length;
    }, [gameData]);

    // Season 2+ may already arrive with <= 5 pre-retained players from Season Transition Hub
    const teamsAlreadyRetained = useMemo(() => {
        return !isFreshNewGameSeason && gameData.teams.every(t => (t.squad?.length || 0) <= MAX_RETAINED_NATIONAL_PLAYERS);
    }, [isFreshNewGameSeason, gameData.teams]);

    const [phase, setPhase] = useState<'RETENTION' | 'DIRECT_SIGNING' | 'AUCTION' | 'COMPLETED'>(
        isFreshNewGameSeason || teamsAlreadyRetained ? 'DIRECT_SIGNING' : 'RETENTION'
    );
    const [directSignedCounts, setDirectSignedCounts] = useState<Record<string, { national: number; foreign: number }>>({});
    const [directLogs, setDirectLogs] = useState<DirectSigningLogItem[]>([]);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [pressTopic, setPressTopic] = useState<'DIRECT_SIGNING' | 'AUCTION_RESULTS' | null>(null);
    const auctionSocialPostedRef = useRef(false);

    const userTeamOriginal = useMemo(
        () => gameData.teams.find(t => t.id === gameData.userTeamId) || gameData.teams[0],
        [gameData]
    );

    const [userRetainedIds, setUserRetainedIds] = useState<Set<string>>(() => {
        const nationals = (userTeamOriginal?.squad || [])
            .filter(p => !p.isForeign)
            .sort((a, b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill));
        const set = new Set<string>();
        nationals.slice(0, MAX_RETAINED_NATIONAL_PLAYERS).forEach(p => set.add(p.id));
        return set;
    });

    const [auctionTeams, setAuctionTeams] = useState<Team[]>([]);
    const [aiProfiles, setAiProfiles] = useState<Record<string, FranchiseAiProfile>>({});
    const [foreignShortlist, setForeignShortlist] = useState<Player[]>([]);
    const [associatePlayer, setAssociatePlayer] = useState<Player | null>(null);
    const [pools, setPools] = useState<Record<AuctionPoolId, Player[]>>({
        NAT_BAT: [],
        FOR_BAT: [],
        NAT_WK: [],
        FOR_WK: [],
        NAT_SPIN: [],
        FOR_SPIN: [],
        NAT_PACE: [],
        FOR_PACE: [],
    });

    const [activePoolIndex, setActivePoolIndex] = useState<number>(0);
    const [activeBatchIndex, setActiveBatchIndex] = useState<number>(0);
    const [activeSlotInBatch, setActiveSlotInBatch] = useState<number>(0);
    const [soldOrProcessedIds, setSoldOrProcessedIds] = useState<Set<string>>(new Set());
    const [auctionLog, setAuctionLog] = useState<AuctionLogEntry[]>([]);

    const [currentBid, setCurrentBid] = useState<number>(0);
    const [leadingTeamId, setLeadingTeamId] = useState<string | null>(null);
    const [userPassedLot, setUserPassedLot] = useState<boolean>(false);
    const [lotTimer, setLotTimer] = useState<number>(8);
    const [bidHistory, setBidHistory] = useState<{ teamId: string; teamName: string; amount: number }[]>([]);
    const [aiMaxBidsForLot, setAiMaxBidsForLot] = useState<Record<string, number>>({});
    const [lotBanner, setLotBanner] = useState<string | null>(null);
    const [bidAudioOn, setBidAudioOn] = useState<boolean>(() => isBidTukTukEnabled());

    const [showShortlistModal, setShowShortlistModal] = useState<boolean>(false);
    const [shortlistSearch, setShortlistSearch] = useState<string>('');
    const [inspectTeamId, setInspectTeamId] = useState<string | null>(null);

    const marqueeIds = useMemo(() => computeMarqueePlayerIds(gameData.allPlayers), [gameData.allPlayers]);
    const isResolvingRef = useRef(false);
    const hasAutoInitializedRef = useRef(false);

    const activePoolMeta = AUCTION_POOLS[activePoolIndex] || AUCTION_POOLS[0];

    const batchesForActivePool = useMemo(() => {
        const poolPlayers = pools[activePoolMeta.id] || [];
        return chunkIntoFive(poolPlayers);
    }, [pools, activePoolMeta.id]);

    const currentFiveGroup = useMemo(() => {
        return batchesForActivePool[activeBatchIndex] || [];
    }, [batchesForActivePool, activeBatchIndex]);

    const currentPlayer: Player | null = useMemo(() => {
        return currentFiveGroup[activeSlotInBatch] || null;
    }, [currentFiveGroup, activeSlotInBatch]);

    const userTeam = useMemo(
        () => auctionTeams.find(t => t.id === gameData.userTeamId) || auctionTeams[0] || userTeamOriginal,
        [auctionTeams, gameData.userTeamId, userTeamOriginal]
    );

    const computeTeamSlotReserve = (team: Team): number => {
        const remainingSlotsToMin = Math.max(0, FRANCHISE_MIN_SQUAD - team.squad.length - 1);
        return roundCrores(remainingSlotsToMin * 0.6);
    };

    const canTeamAcquirePlayer = (team: Team, player: Player, price: number): { ok: boolean; reason?: string } => {
        if (team.squad.length >= FRANCHISE_MAX_SQUAD) {
            return { ok: false, reason: `${FRANCHISE_MAX_SQUAD}/${FRANCHISE_MAX_SQUAD} max squad slots filled` };
        }
        const foreignCount = team.squad.filter(p => p.isForeign).length;
        const nationalCount = team.squad.filter(p => !p.isForeign).length;
        const emergingCount = team.squad.filter(p => p.isEmerging).length;
        if (player.isForeign && foreignCount >= FRANCHISE_MAX_FOREIGN) {
            return { ok: false, reason: `${FRANCHISE_MAX_FOREIGN}/${FRANCHISE_MAX_FOREIGN} foreign limit reached` };
        }
        if (!player.isForeign && nationalCount >= FRANCHISE_MAX_NATIONAL) {
            return { ok: false, reason: `${FRANCHISE_MAX_NATIONAL}/${FRANCHISE_MAX_NATIONAL} national limit reached` };
        }
        if (player.isEmerging && emergingCount >= FRANCHISE_MAX_EMERGING) {
            return { ok: false, reason: `${FRANCHISE_MAX_EMERGING}/${FRANCHISE_MAX_EMERGING} Emerging limit reached` };
        }
        if (team.purse < price) {
            return { ok: false, reason: 'Insufficient PKR purse' };
        }
        const reserve = computeTeamSlotReserve(team);
        if (team.id !== gameData.userTeamId && team.purse - price < reserve) {
            return { ok: false, reason: 'Budget reserved to reach 18-player minimum squad' };
        }
        return { ok: true };
    };

    const prepareLotState = useCallback(
        (player: Player | null, teamsState: Team[], profiles: Record<string, FranchiseAiProfile>) => {
            if (!player) return;
            const base = getEffectiveBasePrice(player, marqueeIds);
            setCurrentBid(base);
            setLeadingTeamId(null);
            setUserPassedLot(false);
            setLotTimer(8);
            setBidHistory([]);
            setLotBanner(null);

            const ceilings: Record<string, number> = {};
            teamsState.forEach(t => {
                if (t.id === gameData.userTeamId) return;
                const elig = canTeamAcquirePlayer(t, player, base);
                if (!elig.ok) {
                    ceilings[t.id] = 0;
                    return;
                }
                const prof = profiles[t.id];
                const valuation = getDynamicPlayerValuation(player, prof, t, 1, marqueeIds);
                const warRoll = Math.random();
                const warBoost = warRoll > 0.80 ? 1.24 : warRoll < 0.20 ? 0.78 : 0.94 + Math.random() * 0.20;
                const maxSafeSpend = Math.min(
                    MAX_PLAYER_PRICE_CR,
                    Math.max(0, roundToFiveLakhs(t.purse - computeTeamSlotReserve(t)))
                );
                let targetMax = roundToFiveLakhs(valuation * warBoost);
                if (prof?.preferredRoles.includes(player.role)) targetMax = roundToFiveLakhs(targetMax * 1.1);
                ceilings[t.id] = Math.min(MAX_PLAYER_PRICE_CR, maxSafeSpend, targetMax);
            });
            setAiMaxBidsForLot(ceilings);
            isResolvingRef.current = false;
        },
        [gameData.userTeamId, marqueeIds]
    );

    const startDirectSigningStage = useCallback(
        (noRetentionFresh = false) => {
            setErrorMessage(null);
            const retainedGlobal = new Set<string>();

            const initializedTeams: Team[] = gameData.teams.map(t => {
                let kept: Player[] = [];
                if (!noRetentionFresh) {
                    if (teamsAlreadyRetained) {
                        kept = (t.squad || []).filter(p => !p.isForeign).slice(0, MAX_RETAINED_NATIONAL_PLAYERS);
                    } else if (t.id === gameData.userTeamId) {
                        kept = (t.squad || [])
                            .filter(p => !p.isForeign && userRetainedIds.has(p.id))
                            .slice(0, MAX_RETAINED_NATIONAL_PLAYERS);
                    } else {
                        kept = (t.squad || [])
                            .filter(p => !p.isForeign)
                            .sort((a, b) => (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill))
                            .slice(0, MAX_RETAINED_NATIONAL_PLAYERS);
                    }
                }
                kept.forEach(p => retainedGlobal.add(p.id));
                return {
                    ...t,
                    purse: FRANCHISE_STARTING_PURSE_CR,
                    squad: kept.map(p => ({
                        ...p,
                        teamName: t.name,
                        basePrice: getEffectiveBasePrice(p, marqueeIds),
                        contractPrice: getEffectiveBasePrice(p, marqueeIds),
                        marketValue: getPlayerMarketPrice(p, marqueeIds),
                    })),
                };
            });

            const shortlistResult = buildSeason100ForeignShortlist(
                gameData.allPlayers,
                gameData.currentSeason,
                retainedGlobal
            );

            const profiles: Record<string, FranchiseAiProfile> = {};
            const initialCounts: Record<string, { national: number; foreign: number }> = {};
            initializedTeams.forEach(t => {
                profiles[t.id] = buildFranchiseAiProfile(t, gameData.allPlayers, gameData.currentSeason);
                initialCounts[t.id] = { national: 0, foreign: 0 };
            });

            setAuctionTeams(initializedTeams);
            setAiProfiles(profiles);
            setForeignShortlist(shortlistResult.shortlist);
            setAssociatePlayer(shortlistResult.associatePlayer);
            setDirectSignedCounts(initialCounts);
            setDirectLogs([]);
            setSoldOrProcessedIds(retainedGlobal);
            setPhase('DIRECT_SIGNING');
        },
        [gameData, teamsAlreadyRetained, userRetainedIds]
    );

    const handleCompleteDirectSigning = useCallback(
        (
            player: Player,
            winningTeamId: string,
            priceCr: number,
            rolePromise: DirectSigningRolePromise,
            allowOptionalRest: boolean,
            headline: string,
            extras?: DirectSigningExtraClauses
        ) => {
            const cleanPrice = roundToFiveLakhs(priceCr);
            const allFormats = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];

            setAuctionTeams(prev =>
                prev.map(t => {
                    if (t.id !== winningTeamId) return t;
                    const fmtMap = extras?.formatRolePromises;
                    const acquired: Player = {
                        ...player,
                        teamName: t.name,
                        basePrice: getEffectiveBasePrice(player, marqueeIds),
                        contractPrice: Math.min(MAX_PLAYER_PRICE_CR, cleanPrice),
                        marketValue: getPlayerMarketPrice(player, marqueeIds),
                        contractClauses: {
                            rolePromise,
                            formatRolePromises: fmtMap,
                            promisedTeamId: winningTeamId,
                            allowOptionalRest,
                            guaranteedXI: extras?.guaranteedXI || false,
                            battingSlotGuarantee: extras?.battingSlotGuarantee || 'NONE',
                            performanceBonusCr: extras?.performanceBonusCr || 0,
                            noTradeClause: extras?.noTradeClause || false,
                            brandAmbassador: extras?.brandAmbassador || false,
                            extraClauses: extras?.extraClauses || [],
                            restMatchesRemaining: 0,
                            restReason: null,
                            signedViaDirectPreAuction: true,
                        },
                    };
                    let nextCaptainId = t.captainId || null;
                    let nextVCId = t.viceCaptainId || null;
                    const nextCaptains = { ...(t.captains || {}) };
                    const nextVCs = { ...(t.viceCaptains || {}) };

                    if (fmtMap && Object.keys(fmtMap).length > 0) {
                        allFormats.forEach(f => {
                            const r = fmtMap[f];
                            if (r === 'CAPTAIN') {
                                nextCaptains[f] = player.id;
                                if (!nextCaptainId || f === Format.T20) nextCaptainId = player.id;
                            } else if (r === 'VICE_CAPTAIN') {
                                nextVCs[f] = player.id;
                                if (!nextVCId || f === Format.T20) nextVCId = player.id;
                            }
                        });
                    } else if (rolePromise === 'CAPTAIN') {
                        nextCaptainId = player.id;
                        allFormats.forEach(f => {
                            nextCaptains[f] = player.id;
                        });
                    } else if (rolePromise === 'VICE_CAPTAIN') {
                        nextVCId = player.id;
                        allFormats.forEach(f => {
                            nextVCs[f] = player.id;
                        });
                    }

                    const updatedTeam: Team = {
                        ...t,
                        purse: roundCrores(Math.max(0, t.purse - cleanPrice)),
                        squad: [...t.squad, acquired],
                        captainId: nextCaptainId,
                        viceCaptainId: nextVCId,
                        captains: nextCaptains,
                        viceCaptains: nextVCs,
                    };
                    return applyPromiseEnforcementToTeam(updatedTeam);
                })
            );

            setDirectSignedCounts(prev => {
                const cur = prev[winningTeamId] || { national: 0, foreign: 0 };
                return {
                    ...prev,
                    [winningTeamId]: {
                        national: cur.national + (player.isForeign ? 0 : 1),
                        foreign: cur.foreign + (player.isForeign ? 1 : 0),
                    },
                };
            });

            setSoldOrProcessedIds(prev => {
                const next = new Set(prev);
                next.add(player.id);
                return next;
            });

            const winningTeam = auctionTeams.find(t => t.id === winningTeamId);
            setDirectLogs(prev => [
                {
                    id: `dir-${player.id}-${Date.now()}`,
                    playerName: player.name,
                    nationality: player.nationality,
                    isForeign: player.isForeign,
                    teamId: winningTeamId,
                    teamName: winningTeam?.name || winningTeamId,
                    priceCr: cleanPrice,
                    rolePromise,
                    allowOptionalRest,
                    headline,
                },
                ...prev,
            ]);

            if (setGameData) {
                generateSikeShareEventPosts('DIRECT_SIGNING', headline, gameData).then(posts => {
                    if (posts.length === 0) return;
                    setGameData(prev => {
                        if (!prev) return null;
                        const cur = prev.sikeShareData || initSikeShareData(prev);
                        return {
                            ...prev,
                            sikeShareData: {
                                ...cur,
                                posts: [...posts, ...cur.posts].slice(0, 60),
                            },
                        };
                    });
                });
            }
        },
        [auctionTeams, gameData, setGameData]
    );

    const runAiDirectSigningWave = useCallback(
        (teamsSnapshot?: Team[], countsSnapshot?: Record<string, { national: number; foreign: number }>) => {
            let workingTeams = (teamsSnapshot || auctionTeams).map(t => ({ ...t, squad: [...t.squad] }));
            const workingCounts = { ...(countsSnapshot || directSignedCounts) };
            const taken = new Set(workingTeams.flatMap(t => t.squad.map(p => p.id)));
            const shortlistIds = new Set(foreignShortlist.map(p => p.id));

            const candidates = gameData.allPlayers
                .filter(
                    p =>
                        !taken.has(p.id) &&
                        (!p.isForeign || (shortlistIds.has(p.id) && !isRestrictedNationFromDraft(p.nationality)))
                )
                .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill));

            const generatedLogs: DirectSigningLogItem[] = [];
            const allFormats = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];

            workingTeams.forEach(aiTeam => {
                if (aiTeam.id === gameData.userTeamId) return;
                const counts = workingCounts[aiTeam.id] || { national: 0, foreign: 0 };
                // Each AI club picks up to 1-2 direct targets per wave within 3N / 2F limits
                for (let attempt = 0; attempt < 2; attempt++) {
                    const pick = candidates.find(p => {
                        if (taken.has(p.id)) return false;
                        if (p.isForeign && counts.foreign >= DIRECT_SIGN_MAX_FOREIGN) return false;
                        if (!p.isForeign && counts.national >= DIRECT_SIGN_MAX_NATIONAL) return false;
                        if (p.isEmerging && aiTeam.squad.filter(s => s.isEmerging).length >= FRANCHISE_MAX_EMERGING) return false;
                        const ask = Math.min(
                            MAX_PLAYER_PRICE_CR,
                            roundToFiveLakhs(
                                Math.max(getEffectiveBasePrice(p, marqueeIds), getPlayerMarketPrice(p, marqueeIds) * 1.15)
                            )
                        );
                        const reserve = Math.max(0, FRANCHISE_MIN_SQUAD - aiTeam.squad.length - 1) * 0.6;
                        return aiTeam.purse - ask >= reserve && aiTeam.squad.length < FRANCHISE_MAX_SQUAD;
                    });
                    if (!pick) break;

                    const ovr = Math.max(pick.battingSkill, pick.secondarySkill);
                    const dealPrice = Math.min(
                        MAX_PLAYER_PRICE_CR,
                        roundToFiveLakhs(
                            Math.max(getEffectiveBasePrice(pick, marqueeIds), getPlayerMarketPrice(pick, marqueeIds) * (1.05 + Math.random() * 0.18))
                        )
                    );
                    const hasCap = aiTeam.squad.some(p => p.contractClauses?.rolePromise === 'CAPTAIN');
                    const hasVC = aiTeam.squad.some(p => p.contractClauses?.rolePromise === 'VICE_CAPTAIN');
                    const rolePromise: DirectSigningRolePromise =
                        !hasCap && ovr >= 83 ? 'CAPTAIN' : !hasVC && ovr >= 77 ? 'VICE_CAPTAIN' : 'NONE';
                    const allowOptionalRest = ovr >= 80 || pick.age >= 31;

                    taken.add(pick.id);
                    if (pick.isForeign) counts.foreign += 1;
                    else counts.national += 1;

                    const acquired: Player = {
                        ...pick,
                        teamName: aiTeam.name,
                        basePrice: getEffectiveBasePrice(pick, marqueeIds),
                        contractPrice: dealPrice,
                        marketValue: getPlayerMarketPrice(pick, marqueeIds),
                        contractClauses: {
                            rolePromise,
                            promisedTeamId: aiTeam.id,
                            allowOptionalRest,
                            restMatchesRemaining: 0,
                            restReason: null,
                            signedViaDirectPreAuction: true,
                        },
                    };

                    aiTeam.purse = roundCrores(Math.max(0, aiTeam.purse - dealPrice));
                    aiTeam.squad.push(acquired);

                    if (rolePromise === 'CAPTAIN') {
                        aiTeam.captainId = pick.id;
                        aiTeam.captains = { ...(aiTeam.captains || {}) };
                        allFormats.forEach(f => {
                            aiTeam.captains[f] = pick.id;
                        });
                    } else if (rolePromise === 'VICE_CAPTAIN') {
                        aiTeam.viceCaptainId = pick.id;
                        aiTeam.viceCaptains = { ...(aiTeam.viceCaptains || {}) };
                        allFormats.forEach(f => {
                            if (aiTeam.viceCaptains) aiTeam.viceCaptains[f] = pick.id;
                        });
                    }

                    const perks = [
                        rolePromise === 'CAPTAIN' ? 'Promised C' : rolePromise === 'VICE_CAPTAIN' ? 'Promised VC' : null,
                        allowOptionalRest ? 'Flex-Rest' : null,
                    ]
                        .filter(Boolean)
                        .join(' · ');
                    generatedLogs.push({
                        id: `aidir-${pick.id}-${Date.now()}`,
                        playerName: pick.name,
                        nationality: pick.nationality,
                        isForeign: pick.isForeign,
                        teamId: aiTeam.id,
                        teamName: aiTeam.name,
                        priceCr: dealPrice,
                        rolePromise,
                        allowOptionalRest,
                        headline: `${aiTeam.name} lock in ${pick.name} directly for ${formatPKR(dealPrice)}${perks ? ` (${perks})` : ''}!`,
                    });
                }
                workingCounts[aiTeam.id] = { ...counts };
            });

            if (generatedLogs.length > 0) {
                setAuctionTeams(workingTeams);
                setDirectSignedCounts(workingCounts);
                setDirectLogs(prev => [...generatedLogs, ...prev].slice(0, 60));
                setSoldOrProcessedIds(taken);
            }
            return { workingTeams, taken };
        },
        [auctionTeams, directSignedCounts, foreignShortlist, gameData.allPlayers, gameData.userTeamId]
    );

    const enterMegaAuctionFromDirectSigning = useCallback(() => {
        const { workingTeams, taken } = runAiDirectSigningWave();
        const builtPools = buildEightAuctionPools(
            gameData.allPlayers,
            foreignShortlist.map(p => p.id),
            taken,
            gameData.currentSeason
        );

        const firstNonEmptyIdx = AUCTION_POOLS.findIndex(meta => (builtPools[meta.id] || []).length > 0);
        const startPoolIdx = firstNonEmptyIdx >= 0 ? firstNonEmptyIdx : 0;

        setPools(builtPools);
        setSoldOrProcessedIds(taken);
        setActivePoolIndex(startPoolIdx);
        setActiveBatchIndex(0);
        setActiveSlotInBatch(0);
        setAuctionLog([]);
        setPhase('AUCTION');

        const firstPlayer = builtPools[AUCTION_POOLS[startPoolIdx].id]?.[0] || null;
        prepareLotState(firstPlayer, workingTeams, aiProfiles);
    }, [runAiDirectSigningWave, gameData.allPlayers, gameData.currentSeason, foreignShortlist, aiProfiles, prepareLotState]);

    // Auto-start straight into DIRECT_SIGNING on Season 1 New Game (Zero Retentions) or if Retentions already locked
    useEffect(() => {
        if ((isFreshNewGameSeason || teamsAlreadyRetained) && !hasAutoInitializedRef.current) {
            hasAutoInitializedRef.current = true;
            startDirectSigningStage(isFreshNewGameSeason);
        }
    }, [isFreshNewGameSeason, teamsAlreadyRetained, startDirectSigningStage]);

    const toggleRetention = (player: Player) => {
        setErrorMessage(null);
        if (player.isForeign) {
            setErrorMessage('Foreign players cannot be retained before auction. All foreign stars enter the 100-player shortlist.');
            playSFX('error');
            return;
        }
        const willingness = evaluateRetentionWillingness(player, userTeamOriginal, gameData.currentSeason);
        if (willingness.refuses && !userRetainedIds.has(player.id)) {
            setErrorMessage(`${player.name} ${willingness.reason}`);
            playSFX('error');
            return;
        }
        setUserRetainedIds(prev => {
            const next = new Set(prev);
            if (next.has(player.id)) {
                next.delete(player.id);
            } else {
                if (next.size >= MAX_RETAINED_NATIONAL_PLAYERS) {
                    setErrorMessage(`Maximum ${MAX_RETAINED_NATIONAL_PLAYERS} National players can be retained.`);
                    playSFX('error');
                    return prev;
                }
                next.add(player.id);
            }
            return next;
        });
        playSFX('click');
    };

    const advanceToNextPlayer = useCallback(
        (updatedTeams: Team[]) => {
            const allTeamsFull = updatedTeams.every(t => t.squad.length >= FRANCHISE_MAX_SQUAD);
            if (allTeamsFull) {
                setPhase('COMPLETED');
                return;
            }

            if (activeSlotInBatch + 1 < currentFiveGroup.length) {
                const nextSlot = activeSlotInBatch + 1;
                setActiveSlotInBatch(nextSlot);
                prepareLotState(currentFiveGroup[nextSlot], updatedTeams, aiProfiles);
                return;
            }

            if (activeBatchIndex + 1 < batchesForActivePool.length) {
                const nextBatchIdx = activeBatchIndex + 1;
                setActiveBatchIndex(nextBatchIdx);
                setActiveSlotInBatch(0);
                prepareLotState(batchesForActivePool[nextBatchIdx]?.[0] || null, updatedTeams, aiProfiles);
                return;
            }

            for (let pIdx = activePoolIndex + 1; pIdx < AUCTION_POOLS.length; pIdx++) {
                const poolPlayers = pools[AUCTION_POOLS[pIdx].id] || [];
                if (poolPlayers.length > 0) {
                    setActivePoolIndex(pIdx);
                    setActiveBatchIndex(0);
                    setActiveSlotInBatch(0);
                    prepareLotState(poolPlayers[0], updatedTeams, aiProfiles);
                    return;
                }
            }

            setPhase('COMPLETED');
        },
        [
            activeSlotInBatch,
            currentFiveGroup,
            activeBatchIndex,
            batchesForActivePool,
            activePoolIndex,
            pools,
            aiProfiles,
            prepareLotState,
        ]
    );

    const resolveCurrentLot = useCallback(
        (winnerTeamId: string | null, finalPrice: number) => {
            if (!currentPlayer || isResolvingRef.current) return;
            isResolvingRef.current = true;

            let updatedTeams = auctionTeams;
            let winnerName = 'Unsold';
            const cappedPrice = Math.min(MAX_PLAYER_PRICE_CR, roundToFiveLakhs(finalPrice));

            if (winnerTeamId) {
                const targetTeam = auctionTeams.find(t => t.id === winnerTeamId);
                if (targetTeam && canTeamAcquirePlayer(targetTeam, currentPlayer, cappedPrice).ok) {
                    winnerName = targetTeam.name;
                    const acquired: Player = {
                        ...currentPlayer,
                        teamName: targetTeam.name,
                        basePrice: getEffectiveBasePrice(currentPlayer, marqueeIds),
                        contractPrice: cappedPrice,
                        marketValue: getPlayerMarketPrice(currentPlayer, marqueeIds),
                    };
                    updatedTeams = auctionTeams.map(t =>
                        t.id === winnerTeamId
                            ? {
                                  ...t,
                                  purse: roundCrores(t.purse - cappedPrice),
                                  squad: [...t.squad, acquired],
                              }
                            : t
                    );
                    setAuctionTeams(updatedTeams);
                    stopBidTukTuk();
                    playSFX('gavel');
                    playSFX('success');
                } else {
                    winnerTeamId = null;
                }
            } else {
                stopBidTukTuk();
                playSFX('gavel');
            }

            const nextProcessed = new Set(soldOrProcessedIds);
            nextProcessed.add(currentPlayer.id);
            setSoldOrProcessedIds(nextProcessed);

            setAuctionLog(prev => [
                {
                    id: `lot-${currentPlayer.id}-${Date.now()}`,
                    poolTitle: activePoolMeta.title,
                    playerName: currentPlayer.name,
                    nationality: currentPlayer.nationality,
                    isForeign: currentPlayer.isForeign,
                    soldToTeamId: winnerTeamId,
                    soldToTeamName: winnerName,
                    price: winnerTeamId ? cappedPrice : 0,
                    status: winnerTeamId ? 'SOLD' : 'UNSOLD',
                },
                ...prev,
            ]);

            setLotBanner(
                winnerTeamId
                    ? `SOLD to ${winnerName} for ${formatPKR(cappedPrice)}`
                    : `UNSOLD — ${currentPlayer.name} enters Free Agency`
            );

            setTimeout(() => {
                advanceToNextPlayer(updatedTeams);
            }, 600);
        },
        [currentPlayer, auctionTeams, soldOrProcessedIds, activePoolMeta.title, advanceToNextPlayer]
    );

    useEffect(() => {
        if (phase !== 'AUCTION' || !currentPlayer || isResolvingRef.current) return;

        const interval = setInterval(() => {
            setLotTimer(prev => {
                const nextIncrement = currentBid < 3 ? 0.25 : currentBid < 8 ? 0.5 : 1.0;
                const candidateBid = leadingTeamId
                    ? Math.min(MAX_PLAYER_PRICE_CR, roundToFiveLakhs(currentBid + nextIncrement))
                    : currentBid;

                const eagerAIs = auctionTeams.filter(t => {
                    if (t.id === gameData.userTeamId || t.id === leadingTeamId) return false;
                    if (leadingTeamId && currentBid >= MAX_PLAYER_PRICE_CR) return false;
                    const ceiling = Math.min(MAX_PLAYER_PRICE_CR, aiMaxBidsForLot[t.id] || 0);
                    if (ceiling < candidateBid) return false;
                    return canTeamAcquirePlayer(t, currentPlayer, candidateBid).ok;
                });

                if (eagerAIs.length > 0 && (userPassedLot || Math.random() < 0.78)) {
                    const bidder = eagerAIs[Math.floor(Math.random() * eagerAIs.length)];
                    setCurrentBid(candidateBid);
                    setLeadingTeamId(bidder.id);
                    setBidHistory(hist => [
                        { teamId: bidder.id, teamName: bidder.name, amount: candidateBid },
                        ...hist.slice(0, 7),
                    ]);
                    playSFX('click');
                    return userPassedLot ? 2 : 5;
                }

                if (prev <= 1) {
                    clearInterval(interval);
                    resolveCurrentLot(leadingTeamId, currentBid);
                    return 0;
                }
                return prev - 1;
            });
        }, userPassedLot ? 320 : 850);

        return () => clearInterval(interval);
    }, [
        phase,
        currentPlayer,
        currentBid,
        leadingTeamId,
        auctionTeams,
        aiMaxBidsForLot,
        userPassedLot,
        gameData.userTeamId,
        resolveCurrentLot,
    ]);

    useEffect(() => {
        if (phase === 'AUCTION' && currentPlayer && !isResolvingRef.current && bidAudioOn) {
            const intensity: 1 | 2 | 3 = currentBid >= 10 ? 3 : currentBid >= 5 ? 2 : 1;
            startBidTukTuk(intensity);
            setBidTukTukIntensity(intensity);
        } else {
            stopBidTukTuk();
        }
    }, [phase, currentPlayer, currentBid, bidAudioOn]);

    useEffect(() => {
        return () => {
            stopBidTukTuk();
        };
    }, []);

    const handleUserBid = (incrementCr: number) => {
        if (!currentPlayer || !userTeam || isResolvingRef.current || userPassedLot) return;
        const rawBid =
            leadingTeamId === null && incrementCr === 0
                ? currentBid
                : roundToFiveLakhs(currentBid + incrementCr);
        const bidAmount = Math.min(MAX_PLAYER_PRICE_CR, rawBid);

        if (leadingTeamId && currentBid >= MAX_PLAYER_PRICE_CR) {
            setErrorMessage(`Auction maximum cap reached (${formatPKR(MAX_PLAYER_PRICE_CR)}).`);
            playSFX('error');
            return;
        }
        if (leadingTeamId === userTeam.id) {
            setErrorMessage('You already hold the highest bid for this player.');
            return;
        }

        const check = canTeamAcquirePlayer(userTeam, currentPlayer, bidAmount);
        if (!check.ok) {
            setErrorMessage(check.reason || 'Cannot submit bid.');
            playSFX('error');
            return;
        }

        setErrorMessage(null);
        setCurrentBid(bidAmount);
        setLeadingTeamId(userTeam.id);
        setLotTimer(6);
        setBidHistory(hist => [
            { teamId: userTeam.id, teamName: userTeam.name, amount: bidAmount },
            ...hist.slice(0, 7),
        ]);
        playSFX('click');
    };

    const handleUserPass = () => {
        if (!currentPlayer || isResolvingRef.current) return;
        setUserPassedLot(true);
        setErrorMessage(null);
        playSFX('click');

        const eligibleAIs = auctionTeams.filter(
            t =>
                t.id !== gameData.userTeamId &&
                t.id !== leadingTeamId &&
                (aiMaxBidsForLot[t.id] || 0) >= (leadingTeamId ? currentBid + 0.25 : currentBid) &&
                canTeamAcquirePlayer(t, currentPlayer, leadingTeamId ? currentBid + 0.25 : currentBid).ok
        );
        if (eligibleAIs.length === 0) {
            resolveCurrentLot(leadingTeamId, currentBid);
        }
    };

    /**
     * Pass Entire Pool:
     * User steps out of all remaining lots in the current pool.
     * AI clubs bid competitively among themselves for remaining players, then Auction jumps to next pool.
     */
    const handlePassEntirePool = () => {
        if (phase !== 'AUCTION' || isResolvingRef.current) return;
        isResolvingRef.current = true;
        setErrorMessage(null);

        let workingTeams = auctionTeams.map(t => ({ ...t, squad: [...t.squad] }));
        const takenIds = new Set(workingTeams.flatMap(t => t.squad.map(p => p.id)));
        const nextProcessed = new Set(soldOrProcessedIds);
        const poolList = pools[activePoolMeta.id] || [];
        const newLogs: AuctionLogEntry[] = [];

        let soldCount = 0;
        let unsoldCount = 0;

        for (const p of poolList) {
            if (takenIds.has(p.id) || nextProcessed.has(p.id)) continue;
            nextProcessed.add(p.id);

            const base = getEffectiveBasePrice(p, marqueeIds);
            const isActiveLotWithUserLead =
                currentPlayer?.id === p.id && leadingTeamId === gameData.userTeamId;

            if (isActiveLotWithUserLead) {
                const winnerTeam = workingTeams.find(t => t.id === gameData.userTeamId);
                const cappedBid = Math.min(MAX_PLAYER_PRICE_CR, roundToFiveLakhs(currentBid));
                if (winnerTeam && canTeamAcquirePlayer(winnerTeam, p, cappedBid).ok) {
                    const acquired: Player = {
                        ...p,
                        teamName: winnerTeam.name,
                        basePrice: base,
                        contractPrice: cappedBid,
                        marketValue: getPlayerMarketPrice(p, marqueeIds),
                    };
                    workingTeams = workingTeams.map(t =>
                        t.id === winnerTeam.id
                            ? { ...t, purse: roundCrores(t.purse - cappedBid), squad: [...t.squad, acquired] }
                            : t
                    );
                    takenIds.add(p.id);
                    soldCount++;
                    newLogs.push({
                        id: `passpool-${p.id}-${Date.now()}`,
                        poolTitle: activePoolMeta.title,
                        playerName: p.name,
                        nationality: p.nationality,
                        isForeign: p.isForeign,
                        soldToTeamId: winnerTeam.id,
                        soldToTeamName: winnerTeam.name,
                        price: cappedBid,
                        status: 'SOLD',
                    });
                    continue;
                }
            }

            // AI clubs compete among themselves for this player
            const aiContenders = workingTeams
                .filter(t => t.id !== gameData.userTeamId)
                .map(t => {
                    if (!canTeamAcquirePlayer(t, p, base).ok) return null;
                    const prof = aiProfiles[t.id];
                    const val = getDynamicPlayerValuation(p, prof, t, 1, marqueeIds);
                    const needBonus = prof?.preferredRoles.includes(p.role) ? 1.12 : 1.0;
                    const score = val * needBonus * (0.88 + Math.random() * 0.25);
                    const maxSpend = Math.min(
                        MAX_PLAYER_PRICE_CR,
                        Math.max(
                            base,
                            Math.min(roundToFiveLakhs(t.purse - computeTeamSlotReserve(t)), roundToFiveLakhs(val))
                        )
                    );
                    return { team: t, score, maxSpend };
                })
                .filter(Boolean) as { team: Team; score: number; maxSpend: number }[];

            aiContenders.sort((a, b) => b.score - a.score);

            if (aiContenders.length > 0 && aiContenders[0].maxSpend >= base) {
                const winner = aiContenders[0];
                const runnerMax = aiContenders[1]?.maxSpend ?? base;
                const price = aiContenders.length > 1
                    ? roundToFiveLakhs(Math.min(winner.maxSpend, Math.max(base, runnerMax * 0.9 + 0.5)))
                    : base;
                const finalPrice = Math.min(MAX_PLAYER_PRICE_CR, winner.team.purse, Math.max(base, price));

                const acquired: Player = {
                    ...p,
                    teamName: winner.team.name,
                    basePrice: base,
                    contractPrice: finalPrice,
                    marketValue: getPlayerMarketPrice(p, marqueeIds),
                };
                workingTeams = workingTeams.map(t =>
                    t.id === winner.team.id
                        ? { ...t, purse: roundCrores(t.purse - finalPrice), squad: [...t.squad, acquired] }
                        : t
                );
                takenIds.add(p.id);
                soldCount++;
                newLogs.push({
                    id: `passpool-${p.id}-${Date.now()}`,
                    poolTitle: activePoolMeta.title,
                    playerName: p.name,
                    nationality: p.nationality,
                    isForeign: p.isForeign,
                    soldToTeamId: winner.team.id,
                    soldToTeamName: winner.team.name,
                    price: finalPrice,
                    status: 'SOLD',
                });
            } else {
                unsoldCount++;
                newLogs.push({
                    id: `passpool-${p.id}-${Date.now()}`,
                    poolTitle: activePoolMeta.title,
                    playerName: p.name,
                    nationality: p.nationality,
                    isForeign: p.isForeign,
                    soldToTeamId: null,
                    soldToTeamName: 'Unsold',
                    price: 0,
                    status: 'UNSOLD',
                });
            }
        }

        setAuctionTeams(workingTeams);
        setSoldOrProcessedIds(nextProcessed);
        setAuctionLog(prev => [...newLogs.reverse(), ...prev].slice(0, 70));
        playSFX('success');

        const allFull = workingTeams.every(t => t.squad.length >= FRANCHISE_MAX_SQUAD);
        let nextPoolIdx = -1;
        if (!allFull) {
            for (let idx = activePoolIndex + 1; idx < AUCTION_POOLS.length; idx++) {
                const candidatePlayers = (pools[AUCTION_POOLS[idx].id] || []).filter(
                    p => !takenIds.has(p.id) && !nextProcessed.has(p.id)
                );
                if (candidatePlayers.length > 0) {
                    nextPoolIdx = idx;
                    break;
                }
            }
        }

        if (nextPoolIdx >= 0) {
            setActivePoolIndex(nextPoolIdx);
            setActiveBatchIndex(0);
            setActiveSlotInBatch(0);
            const firstNext = (pools[AUCTION_POOLS[nextPoolIdx].id] || []).find(
                p => !takenIds.has(p.id) && !nextProcessed.has(p.id)
            ) || pools[AUCTION_POOLS[nextPoolIdx].id][0];
            prepareLotState(firstNext || null, workingTeams, aiProfiles);
            setLotBanner(
                `Pool ${activePoolMeta.order} Passed: AI signed ${soldCount} players (${unsoldCount} Free Agents) · Advancing to Pool ${AUCTION_POOLS[nextPoolIdx].order}`
            );
        } else {
            isResolvingRef.current = false;
            setPhase('COMPLETED');
        }
    };

    const handleAutoFinishAuction = () => {
        if (isResolvingRef.current) return;
        isResolvingRef.current = true;
        playSFX('success');

        let workingTeams = auctionTeams.map(t => ({ ...t, squad: [...t.squad] }));
        const takenIds = new Set(workingTeams.flatMap(t => t.squad.map(p => p.id)));
        const newLogs: AuctionLogEntry[] = [];

        for (let pIdx = activePoolIndex; pIdx < AUCTION_POOLS.length; pIdx++) {
            const meta = AUCTION_POOLS[pIdx];
            const list = pools[meta.id] || [];
            for (const p of list) {
                if (takenIds.has(p.id) || soldOrProcessedIds.has(p.id)) continue;

                const base = getEffectiveBasePrice(p, marqueeIds);
                const contenders = workingTeams
                    .map(t => {
                        if (!canTeamAcquirePlayer(t, p, base).ok) return null;
                        const prof = aiProfiles[t.id];
                        const val = getDynamicPlayerValuation(p, prof, t, 1, marqueeIds);
                        const needBonus = prof?.preferredRoles.includes(p.role) ? 1.12 : 1.0;
                        const score = val * needBonus * (0.88 + Math.random() * 0.25);
                        return { team: t, score, maxSpend: Math.min(MAX_PLAYER_PRICE_CR, Math.max(base, Math.min(t.purse - computeTeamSlotReserve(t), roundToFiveLakhs(val)))) };
                    })
                    .filter(Boolean) as { team: Team; score: number; maxSpend: number }[];

                contenders.sort((a, b) => b.score - a.score);
                if (contenders.length > 0) {
                    const winner = contenders[0];
                    const runnerUpMax = contenders[1]?.maxSpend ?? base;
                    const salePrice = contenders.length > 1
                        ? roundToFiveLakhs(Math.min(winner.maxSpend, Math.max(base, runnerUpMax * 0.92 + 0.5)))
                        : base;

                    const finalPrice = Math.min(MAX_PLAYER_PRICE_CR, winner.team.purse, Math.max(base, salePrice));
                    const acquired: Player = {
                        ...p,
                        teamName: winner.team.name,
                        basePrice: base,
                        contractPrice: finalPrice,
                        marketValue: getPlayerMarketPrice(p, marqueeIds),
                    };
                    workingTeams = workingTeams.map(t =>
                        t.id === winner.team.id
                            ? { ...t, purse: roundCrores(t.purse - finalPrice), squad: [...t.squad, acquired] }
                            : t
                    );
                    takenIds.add(p.id);
                    newLogs.push({
                        id: `auto-${p.id}`,
                        poolTitle: meta.title,
                        playerName: p.name,
                        nationality: p.nationality,
                        isForeign: p.isForeign,
                        soldToTeamId: winner.team.id,
                        soldToTeamName: winner.team.name,
                        price: finalPrice,
                        status: 'SOLD',
                    });
                }
            }
        }

        const shortlistSet = new Set(foreignShortlist.map(p => p.id));
        const reservePool = gameData.allPlayers.filter(
            p =>
                !takenIds.has(p.id) &&
                (!p.isForeign || (shortlistSet.has(p.id) && !isRestrictedNationFromDraft(p.nationality)))
        );

        workingTeams = workingTeams.map(team => {
            const updatedSquad = [...team.squad];
            let purse = team.purse;

            const fillToQuota = (isForeign: boolean, maxQuota: number, targetSquadTotal: number) => {
                while (
                    updatedSquad.filter(p => p.isForeign === isForeign).length < maxQuota &&
                    updatedSquad.length < targetSquadTotal
                ) {
                    const candidate = reservePool.find(p => {
                        if (takenIds.has(p.id) || p.isForeign !== isForeign) return false;
                        if (p.isEmerging && updatedSquad.filter(s => s.isEmerging).length >= FRANCHISE_MAX_EMERGING) return false;
                        return true;
                    });
                    if (!candidate) break;
                    const price = Math.min(purse, getDirectFreeAgentPrice(candidate, marqueeIds));
                    takenIds.add(candidate.id);
                    updatedSquad.push({
                        ...candidate,
                        teamName: team.name,
                        basePrice: getEffectiveBasePrice(candidate, marqueeIds),
                        contractPrice: price,
                        marketValue: getPlayerMarketPrice(candidate, marqueeIds),
                    });
                    purse = roundCrores(Math.max(0, purse - price));
                }
            };

            // Guarantee at least 18 players per club (min auction floor), balancing National & Foreign within 15N/9F
            fillToQuota(false, FRANCHISE_MAX_NATIONAL, Math.min(FRANCHISE_MIN_SQUAD, updatedSquad.length + 12));
            fillToQuota(true, FRANCHISE_MAX_FOREIGN, FRANCHISE_MIN_SQUAD);
            fillToQuota(false, FRANCHISE_MAX_NATIONAL, FRANCHISE_MIN_SQUAD);
            return { ...team, squad: updatedSquad, purse };
        });

        setAuctionTeams(workingTeams);
        setAuctionLog(prev => [...newLogs.reverse(), ...prev].slice(0, 60));
        setPhase('COMPLETED');
        isResolvingRef.current = false;
    };

    useEffect(() => {
        if (phase !== 'COMPLETED' || auctionSocialPostedRef.current || !setGameData) return;
        auctionSocialPostedRef.current = true;
        const userFinal = auctionTeams.find(t => t.id === gameData.userTeamId);
        const topBuy = [...(userFinal?.squad || [])].sort((a, b) => (b.contractPrice || 0) - (a.contractPrice || 0))[0];
        const summary = `Season ${gameData.currentSeason} Mega Auction complete! ${userFinal?.name || 'Franchise'} built a ${userFinal?.squad.length || 18}-player squad${topBuy ? ` led by ${topBuy.name} (${formatPKR(topBuy.contractPrice || 0)})` : ''} with ${formatPKR(userFinal?.purse || 0)} left.`;
        generateSikeShareEventPosts('AUCTION', summary, gameData).then(posts => {
            if (posts.length === 0) return;
            setGameData(prev => {
                if (!prev) return null;
                const cur = prev.sikeShareData || initSikeShareData(prev);
                return {
                    ...prev,
                    sikeShareData: {
                        ...cur,
                        posts: [...posts, ...cur.posts].slice(0, 60),
                    },
                };
            });
        });
    }, [phase, auctionTeams, gameData, setGameData]);

    const handleFinalizeAuction = () => {
        const finalized = autoAssignTeamCaptainsAndViceCaptains(auctionTeams);
        playSFX('success');
        onAuctionComplete(finalized);
    };

    const inspectTeam = useMemo(
        () => auctionTeams.find(t => t.id === inspectTeamId) || null,
        [auctionTeams, inspectTeamId]
    );

    const filteredShortlist = useMemo(() => {
        const q = shortlistSearch.trim().toLowerCase();
        return foreignShortlist.filter(
            p =>
                !q ||
                p.name.toLowerCase().includes(q) ||
                p.nationality.toLowerCase().includes(q) ||
                getRoleFullName(p.role).toLowerCase().includes(q)
        );
    }, [foreignShortlist, shortlistSearch]);

    // ---------------------------------------------------------
    // PHASE 1: RETENTION VIEW (Season 2+ only when > 5 kept)
    // ---------------------------------------------------------
    if (phase === 'RETENTION') {
        const nationals = (userTeamOriginal?.squad || []).filter(p => !p.isForeign);
        const foreigns = (userTeamOriginal?.squad || []).filter(p => p.isForeign);

        return (
            <div className="flex-1 min-h-0 h-full android-scroll broadcast-studio-bg text-white p-3 sm:p-5 pb-24">
                <div className="max-w-6xl mx-auto space-y-5">
                    <BroadcastBackdrop className="rounded-2xl border border-white/15 p-4 sm:p-6 shadow-2xl">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="flex items-start gap-3 min-w-0">
                                <BroadcastTeamShield teamNameOrId={userTeamOriginal?.id || 'kings'} gameData={gameData} size="md" />
                                <div className="min-w-0">
                                    <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                                        Season {gameData.currentSeason} · Pre-Auction Franchise Retentions
                                    </div>
                                    <h1 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide mt-0.5 break-words">
                                        {userTeamOriginal?.name} · National Core Lock
                                    </h1>
                                    <p className="text-xs sm:text-sm text-purple-100/80 mt-1 max-w-2xl break-words">
                                        Retain up to {MAX_RETAINED_NATIONAL_PLAYERS} National players. Next, enter the Pre-Auction Direct Signing window, then build 18–24 player squads (max 15 National, 9 Foreign) with a {formatPKR(FRANCHISE_STARTING_PURSE_CR)} purse.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 shrink-0">
                                <div className="broadcast-glass px-3.5 py-2 rounded-xl font-mono tabular-nums">
                                    <div className="text-[11px] text-purple-200/75">Starting Purse</div>
                                    <div className="text-base sm:text-lg font-bold text-amber-300">
                                        {formatPKR(FRANCHISE_STARTING_PURSE_CR)}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => startDirectSigningStage(false)}
                                    className="min-h-[48px] px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-broadcast font-extrabold uppercase tracking-wider rounded-xl text-sm flex items-center gap-2 transition-colors cursor-pointer"
                                >
                                    <span>Enter Pre-Auction Direct Signing</span>
                                    <ChevronRight size={17} />
                                </button>
                            </div>
                        </div>
                    </BroadcastBackdrop>

                    {errorMessage && (
                        <div className="p-3.5 rounded-xl border border-rose-400/50 bg-rose-950/70 text-rose-100 text-xs sm:text-sm flex items-center gap-2">
                            <AlertCircle size={16} className="shrink-0" />
                            <span>{errorMessage}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {[...nationals, ...foreigns].map(p => {
                            const retained = !p.isForeign && userRetainedIds.has(p.id);
                            const baseInfo = getAuctionBaseTier(p, marqueeIds);
                            const happiness = getPlayerHappiness(p);
                            const hLabel = getHappinessLabel(happiness);
                            const willingness = p.isForeign ? { refuses: false, reason: '', happiness } : evaluateRetentionWillingness(p, userTeamOriginal, gameData.currentSeason);
                            const refused = !p.isForeign && willingness.refuses;
                            const promiseStatus = p.contractClauses?.promiseStatus;
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => toggleRetention(p)}
                                    className={`min-h-[82px] text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                                        p.isForeign
                                            ? 'opacity-55 bg-white/5 border-white/10'
                                            : refused
                                            ? 'bg-rose-950/40 border-rose-500/60 opacity-85'
                                            : retained
                                            ? 'bg-emerald-950/55 border-emerald-400 ring-1 ring-emerald-400/60'
                                            : 'bg-white/5 border-white/15 hover:border-amber-300/50'
                                    }`}
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <CountryFlag nationality={p.nationality} size="xs" />
                                            <span className="font-semibold text-sm truncate">{p.name}</span>
                                        </div>
                                        <div className="text-xs text-purple-200/75 mt-1">
                                            {p.isForeign ? p.nationality : p.isEmerging ? 'Emerging' : 'National'} · {getRoleFullName(p.role)}
                                        </div>
                                        <div className="text-xs font-mono tabular-nums mt-1 text-amber-300">
                                            OVR {baseInfo.ovr} · {baseInfo.label} Base {formatPKR(baseInfo.basePriceCr)}
                                        </div>
                                        {!p.isForeign && (
                                            <div className="text-[11px] mt-1 flex flex-wrap items-center gap-x-2">
                                                <span className={happiness < 42 ? 'text-rose-300 font-semibold' : happiness >= 75 ? 'text-emerald-300' : 'text-amber-200'}>
                                                    Morale {happiness}% ({hLabel.label})
                                                </span>
                                                {promiseStatus === 'BROKEN' && <span className="text-rose-300 font-bold">· Broken Promise</span>}
                                                {promiseStatus === 'KEPT' && <span className="text-emerald-300">· Promise Kept</span>}
                                                {promiseStatus === 'AT_RISK' && <span className="text-amber-300">· Promise At Risk</span>}
                                            </div>
                                        )}
                                        {refused && (
                                            <div className="text-[11px] text-rose-300 mt-0.5 leading-snug">
                                                Refuses stay: {willingness.reason}
                                            </div>
                                        )}
                                    </div>
                                    <div className="shrink-0 text-xs font-bold uppercase tracking-wider">
                                        {p.isForeign ? (
                                            <span className="text-purple-300/60">Pool</span>
                                        ) : refused ? (
                                            <span className="text-rose-300">Leaves</span>
                                        ) : retained ? (
                                            <span className="text-emerald-300 flex items-center gap-1">
                                                <UserCheck size={15} /> Kept
                                            </span>
                                        ) : (
                                            <span className="text-purple-200/60">Select</span>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    }

    // ---------------------------------------------------------
    // PHASE 1B: PRE-AUCTION DIRECT SIGNING DRAMA
    // ---------------------------------------------------------
    if (phase === 'DIRECT_SIGNING') {
        const shortlistIdSet = new Set(foreignShortlist.map(p => p.id));
        const directCandidatePool = gameData.allPlayers.filter(
            p => !p.isForeign || (shortlistIdSet.has(p.id) && !isRestrictedNationFromDraft(p.nationality))
        );
        const latestDirectSummary =
            directLogs[0]?.headline ||
            `${auctionTeams.find(t => t.id === gameData.userTeamId)?.name || 'Franchise'} negotiating pre-auction marquee contracts (PKR).`;
        return (
            <>
                <DirectSigningStage
                    gameData={gameData}
                    teams={auctionTeams}
                    allCandidatePlayers={directCandidatePool}
                    aiProfiles={aiProfiles}
                    directSignedCounts={directSignedCounts}
                    directLogs={directLogs}
                    onCompleteDirectSigning={handleCompleteDirectSigning}
                    onRunAiDirectWave={() => runAiDirectSigningWave()}
                    onProceedToMegaAuction={enterMegaAuctionFromDirectSigning}
                    onOpenPressConference={setGameData ? () => setPressTopic('DIRECT_SIGNING') : undefined}
                />
                {setGameData && pressTopic === 'DIRECT_SIGNING' && (
                    <PressConferenceModal
                        isOpen={true}
                        topic="DIRECT_SIGNING"
                        contextSummary={latestDirectSummary}
                        gameData={gameData}
                        setGameData={setGameData}
                        onFeedback={showFeedback}
                        onClose={() => setPressTopic(null)}
                    />
                )}
            </>
        );
    }

    // ---------------------------------------------------------
    // PHASE 3: COMPLETED AUCTION RECAP
    // ---------------------------------------------------------
    if (phase === 'COMPLETED') {
        const userFinal = auctionTeams.find(t => t.id === gameData.userTeamId);
        const auctionSummary = `Season ${gameData.currentSeason} Mega Auction complete: ${userFinal?.name || 'Franchise'} assembled ${userFinal?.squad.length || 18} players with ${formatPKR(userFinal?.purse || 0)} purse left.`;
        return (
            <div className="flex-1 min-h-0 h-full android-scroll broadcast-studio-bg text-white p-3 sm:p-5 pb-24">
                <div className="max-w-6xl mx-auto space-y-5">
                    <BroadcastBackdrop className="rounded-2xl border border-emerald-400/40 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xl">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300">
                                <CheckCircle2 size={15} />
                                <span>Season {gameData.currentSeason} War-Room Auction Completed</span>
                            </div>
                            <h1 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide mt-1">
                                All Franchise Squads &amp; PKR Purses Confirmed
                            </h1>
                            <p className="text-xs sm:text-sm text-purple-100/80 mt-1">
                                100-Player Foreign Shortlist (99 Major + 1 Associate · 0 Restricted) processed. Next: Open the Pre-Season Transfer Centre &amp; Deadline Day before Match 1.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            {setGameData && (
                                <button
                                    type="button"
                                    onClick={() => setPressTopic('AUCTION_RESULTS')}
                                    className="min-h-[48px] px-4 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-bold uppercase tracking-wider rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                    <Mic size={16} />
                                    <span>Hold Post-Auction Press Conference</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={handleFinalizeAuction}
                                className="min-h-[48px] px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-broadcast font-extrabold uppercase tracking-wider rounded-xl text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                            >
                                <span>Enter Pre-Season Transfer Window</span>
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </BroadcastBackdrop>

                    {setGameData && pressTopic === 'AUCTION_RESULTS' && (
                        <PressConferenceModal
                            isOpen={true}
                            topic="AUCTION_RESULTS"
                            contextSummary={auctionSummary}
                            gameData={gameData}
                            setGameData={setGameData}
                            onFeedback={showFeedback}
                            onClose={() => setPressTopic(null)}
                        />
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {auctionTeams.map(team => {
                            const nat = team.squad.filter(p => !p.isForeign).length;
                            const forCount = team.squad.filter(p => p.isForeign).length;
                            const isUser = team.id === gameData.userTeamId;
                            return (
                                <div
                                    key={team.id}
                                    className={`broadcast-glass rounded-2xl p-4 ${
                                        isUser ? 'ring-2 ring-amber-400' : ''
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <BroadcastTeamShield teamNameOrId={team.id} gameData={gameData} size="sm" />
                                            <div className="min-w-0">
                                                <div className="font-broadcast text-lg font-extrabold uppercase tracking-wide truncate">
                                                    {team.name} {isUser ? '(You)' : ''}
                                                </div>
                                                <div className="text-xs text-purple-200/75 font-mono tabular-nums">
                                                    {team.squad.length}/{FRANCHISE_MAX_SQUAD} (Min {FRANCHISE_MIN_SQUAD}) · {nat}N / {forCount}F
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right font-mono tabular-nums shrink-0">
                                            <div className="text-[11px] text-purple-200/70">Purse Left</div>
                                            <div className="text-sm font-bold text-amber-300">
                                                {formatPKR(team.purse)}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-2.5 max-h-52 android-scroll divide-y divide-white/10 text-xs">
                                        {team.squad.map(p => (
                                            <div key={p.id} className="py-1.5 flex items-center justify-between gap-2">
                                                <span className="truncate font-medium flex items-center gap-1.5">
                                                    <CountryFlag nationality={p.nationality} size="xs" />
                                                    <span className="truncate">{p.name}</span>
                                                </span>
                                                <span className="font-mono tabular-nums text-emerald-300 shrink-0">
                                                    {formatPKR(p.contractPrice || getEffectiveBasePrice(p))}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    }

    // ---------------------------------------------------------
    // PHASE 2: BROADCAST TV WAR-ROOM LIVE AUCTION STAGE
    // ---------------------------------------------------------
    const leadingTeam = auctionTeams.find(t => t.id === leadingTeamId) || null;
    const spotlightTeam = leadingTeam || userTeam;
    const spotlightVis = getTeamVisuals(spotlightTeam?.id || spotlightTeam?.name || 'kings', gameData);
    const spotlightKit = buildKitForTeam(spotlightTeam, gameData);
    const userNatCount = userTeam?.squad.filter(p => !p.isForeign).length || 0;
    const userForCount = userTeam?.squad.filter(p => p.isForeign).length || 0;
    const currentPoolRemainingCount = (pools[activePoolMeta.id] || []).filter(
        p => !soldOrProcessedIds.has(p.id)
    ).length;

    return (
        <div className="flex-1 min-h-0 h-full android-scroll broadcast-studio-bg text-white p-2.5 sm:p-4 md:p-5 pb-24">
            <div className="max-w-[1380px] mx-auto space-y-3.5 sm:space-y-4">
                {/* Broadcast Top War-Room Header */}
                <BroadcastBackdrop className="rounded-2xl border border-white/15 p-3.5 sm:p-4 shadow-2xl">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 pr-10 sm:pr-0">
                            <BroadcastTeamShield teamNameOrId={userTeam?.id || 'kings'} gameData={gameData} size="md" />
                            <div className="min-w-0">
                                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                                    Season {gameData.currentSeason} · Broadcast War-Room Auction
                                </div>
                                <h1 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase tracking-wide truncate">
                                    {activePoolMeta.order}. {activePoolMeta.title}
                                </h1>
                                <div className="text-xs text-purple-100/85 mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono tabular-nums">
                                    <span>{userTeam?.name}</span>
                                    <span className="text-amber-300 font-bold">{formatPKR(userTeam?.purse || 0)}</span>
                                    <span>{userTeam?.squad.length || 0}/{FRANCHISE_MAX_SQUAD} (Min {FRANCHISE_MIN_SQUAD} · {userNatCount}N / {userForCount}F)</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setShowShortlistModal(true)}
                                className="min-h-[42px] px-3 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                                <Globe size={14} className="text-amber-300" />
                                <span>100 Foreign ({associatePlayer ? `1 Assoc: ${associatePlayer.nationality}` : 'Shortlist'})</span>
                            </button>
                            <button
                                type="button"
                                onClick={handlePassEntirePool}
                                disabled={currentPoolRemainingCount === 0}
                                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                                <SkipForward size={14} />
                                <span>Pass Pool ({currentPoolRemainingCount})</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleAutoFinishAuction}
                                className="min-h-[42px] px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5 cursor-pointer"
                            >
                                <FastForward size={14} />
                                <span>Finish Auction</span>
                            </button>
                        </div>
                    </div>
                </BroadcastBackdrop>

                {/* 8 Auction Pools Horizontal Swipe Ribbon */}
                <div className="android-scroll-x no-scrollbar flex items-center gap-2 pb-1">
                    {AUCTION_POOLS.map((meta, idx) => {
                        const count = (pools[meta.id] || []).length;
                        const active = idx === activePoolIndex;
                        return (
                            <button
                                key={meta.id}
                                type="button"
                                onClick={() => {
                                    if (isResolvingRef.current || count === 0) return;
                                    setActivePoolIndex(idx);
                                    setActiveBatchIndex(0);
                                    setActiveSlotInBatch(0);
                                    prepareLotState(pools[meta.id][0] || null, auctionTeams, aiProfiles);
                                }}
                                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                                    active
                                        ? 'bg-gradient-to-r from-amber-400 to-fuchsia-500 text-slate-950 border-amber-300 shadow-lg'
                                        : 'bg-white/5 border-white/15 text-purple-100/80 hover:border-white/35'
                                }`}
                            >
                                {meta.order}. {meta.title} ({count})
                            </button>
                        );
                    })}
                </div>

                {/* Current Batch of 5 Stage */}
                <div className="broadcast-glass rounded-2xl p-3 sm:p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-broadcast uppercase tracking-wider text-sm text-amber-300 font-bold">
                            Batch {activeBatchIndex + 1} of {Math.max(1, batchesForActivePool.length)} · Group of 5 Lots
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="text-purple-200/75 font-mono tabular-nums">
                                {activePoolMeta.isForeign ? 'Foreign Shortlist Lot' : 'National Pool Lot'} · {soldOrProcessedIds.size} Settled
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    const next = !bidAudioOn;
                                    setBidAudioOn(next);
                                    setBidTukTukEnabled(next);
                                    if (next) startBidTukTuk(currentBid >= 10 ? 3 : currentBid >= 5 ? 2 : 1);
                                    else stopBidTukTuk();
                                }}
                                aria-pressed={bidAudioOn}
                                title={bidAudioOn ? 'Mute Bid Tuk Tuk music' : 'Play Bid Tuk Tuk music'}
                                className={`min-h-[30px] px-2.5 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition ${
                                    bidAudioOn
                                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                                        : 'border-white/15 bg-black/30 text-purple-200/60'
                                }`}
                            >
                                {bidAudioOn ? 'Bid Beat ON' : 'Bid Beat OFF'}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {currentFiveGroup.map((p, idx) => {
                            const isCurrent = idx === activeSlotInBatch;
                            const log = auctionLog.find(l => l.playerName === p.name);
                            const tierInfo = getAuctionBaseTier(p, marqueeIds);
                            return (
                                <div
                                    key={p.id}
                                    className={`p-2.5 rounded-xl border transition-colors min-w-0 ${
                                        isCurrent
                                            ? 'border-amber-400 bg-amber-400/15 ring-1 ring-amber-400/60'
                                            : log
                                            ? 'border-white/10 bg-black/30 opacity-65'
                                            : 'border-white/15 bg-white/5'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono uppercase">
                                        <span className="text-purple-200/80">Slot {idx + 1}</span>
                                        <span className={isCurrent ? 'text-amber-300 font-bold' : 'text-purple-200/70'}>
                                            {isCurrent ? 'LIVE' : log ? log.status : 'QUEUE'}
                                        </span>
                                    </div>
                                    <div className="font-semibold text-xs sm:text-sm mt-1 truncate">{p.name}</div>
                                    <div className="text-[11px] text-purple-200/75 flex items-center gap-1 mt-0.5 truncate">
                                        <CountryFlag nationality={p.nationality} size="xs" />
                                        <span className="truncate">{p.role} · OVR {tierInfo.ovr}</span>
                                    </div>
                                    <div className="text-[11px] font-mono tabular-nums mt-1 text-emerald-300 font-semibold">
                                        {tierInfo.label} · {formatPKR(tierInfo.basePriceCr)}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Main Broadcast Spotlight & War-Room Ledger Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    {/* Left/Center Spotlight Stage */}
                    <div className="lg:col-span-8 broadcast-glass broadcast-chamfer-br rounded-2xl overflow-hidden border border-white/20">
                        {currentPlayer ? (
                            <div>
                                {/* Team Accent Strip */}
                                <div
                                    className="h-2 w-full"
                                    style={{ background: `linear-gradient(90deg, ${spotlightVis.primaryColor}, #fbbf24, ${spotlightVis.secondaryColor})` }}
                                />
                                <div className="p-4 sm:p-5 space-y-4">
                                    {/* Player + Kit Hero Stage */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/15">
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            {/* Live Team Kit / Player Preview */}
                                            <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl bg-black/40 border border-white/15 flex items-center justify-center shrink-0 relative overflow-hidden p-1">
                                                <JerseySvg
                                                    kit={spotlightKit}
                                                    clubCode={getTeamShortCode(spotlightTeam?.name)}
                                                    playerName={currentPlayer.name}
                                                    playerNumber={currentPlayer.jerseyNumber || Math.max(1, currentPlayer.battingSkill % 99)}
                                                    size={78}
                                                />
                                            </div>
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-bold uppercase tracking-wider">
                                                    <CountryFlag nationality={currentPlayer.nationality} size="sm" />
                                                    <span>{currentPlayer.isForeign ? currentPlayer.nationality : currentPlayer.isEmerging ? 'Emerging · Local' : 'National'}</span>
                                                    <span>·</span>
                                                    <span>{getRoleFullName(currentPlayer.role)}</span>
                                                </div>
                                                <h2 className="font-broadcast text-2xl sm:text-4xl font-extrabold uppercase tracking-wide text-white break-words">
                                                    {currentPlayer.name}
                                                </h2>
                                                <div className="text-xs text-purple-100/80 flex flex-wrap items-center gap-x-3 gap-y-1">
                                                    <span>Age {currentPlayer.age}</span>
                                                    <span>{currentPlayer.battingHand || 'R'}H Bat</span>
                                                    {currentPlayer.isEmerging && <span className="text-lime-300 font-bold">Emerging Player</span>}
                                                    {currentPlayer.bowlingStyleLabel && <span className="text-sky-300">{currentPlayer.bowlingStyleLabel}</span>}
                                                    {currentPlayer.isFinisher && <span className="text-amber-300">Finisher</span>}
                                                    {currentPlayer.isDeathBowler && <span className="text-emerald-300">Death Specialist</span>}
                                                    {currentPlayer.isOpener && <span className="text-cyan-300">Opener</span>}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Hammer Countdown Meter */}
                                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 bg-black/35 px-4 py-2.5 rounded-xl border border-white/15">
                                            <span className="text-[11px] uppercase tracking-wider text-purple-200/75 font-bold">
                                                Gavel Clock
                                            </span>
                                            <span className={`font-mono tabular-nums text-2xl sm:text-3xl font-extrabold ${lotTimer <= 3 ? 'text-rose-400' : 'text-amber-300'}`}>
                                                {lotTimer}s
                                            </span>
                                        </div>
                                    </div>

                                    {/* Rating & Financial Strip: Base Price strictly separated from Current Bid & Market Est */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
                                        <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                                            <div className="text-[11px] font-sans text-purple-200/70">OVR (Bat / Bowl)</div>
                                            <div className="text-base sm:text-lg font-bold mt-0.5">
                                                {Math.max(currentPlayer.battingSkill, currentPlayer.secondarySkill)}{' '}
                                                <span className="text-xs font-normal text-purple-200/75">
                                                    ({currentPlayer.battingSkill}/{currentPlayer.secondarySkill})
                                                </span>
                                            </div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/35">
                                            <div className="text-[11px] font-sans text-emerald-200 flex items-center justify-between gap-1">
                                                <span>Auction Base Price</span>
                                                <span className="text-[10px] font-bold uppercase text-emerald-300">
                                                    {getAuctionBaseTier(currentPlayer, marqueeIds).label}
                                                </span>
                                            </div>
                                            <div className="text-sm sm:text-base font-extrabold text-emerald-300 mt-0.5">
                                                {formatPKR(getEffectiveBasePrice(currentPlayer, marqueeIds))}
                                            </div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                                            <div className="text-[11px] font-sans text-purple-200/70">Market Est. (Max {formatPKR(MAX_PLAYER_PRICE_CR)})</div>
                                            <div className="text-sm sm:text-base font-bold text-cyan-300 mt-0.5">
                                                {formatPKR(getPlayerMarketPrice(currentPlayer, marqueeIds))}
                                            </div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-amber-400/15 border border-amber-400/50">
                                            <div className="text-[11px] font-sans text-amber-200">
                                                {leadingTeam ? 'Current Bid' : 'Opening Bid'}
                                            </div>
                                            <div className="text-base sm:text-lg font-extrabold text-amber-300 mt-0.5">
                                                {formatPKR(currentBid)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Leading Team Broadcast Strip */}
                                    <div className="p-3.5 rounded-xl bg-black/40 border border-white/15 flex flex-wrap items-center justify-between gap-3">
                                        {leadingTeam ? (
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <BroadcastTeamShield teamNameOrId={leadingTeam.id} gameData={gameData} size="sm" />
                                                <div className="min-w-0">
                                                    <div className="text-[11px] uppercase tracking-wider text-purple-200/75">Leading Franchise</div>
                                                    <div className="font-broadcast text-lg font-extrabold uppercase text-emerald-300 truncate">
                                                        {leadingTeam.name} {leadingTeam.id === userTeam?.id ? '(Your Bid)' : ''}
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-xs text-purple-200/80">
                                                <Gavel size={16} className="text-amber-300" />
                                                <span>No franchise has opened the bidding yet.</span>
                                            </div>
                                        )}
                                        <span className="text-xs font-mono tabular-nums text-purple-200/75">
                                            Remaining: {formatPKR(userTeam?.purse || 0)}
                                        </span>
                                    </div>

                                    {lotBanner && (
                                        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-sm font-bold text-emerald-200 text-center">
                                            {lotBanner}
                                        </div>
                                    )}

                                    {errorMessage && (
                                        <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-xs text-rose-200 flex items-center gap-2">
                                            <AlertCircle size={15} className="shrink-0" />
                                            <span>{errorMessage}</span>
                                        </div>
                                    )}

                                    {/* Touch-Friendly Action Controls */}
                                    <div className="flex flex-wrap items-center gap-2">
                                        {leadingTeamId === null && (
                                            <button
                                                type="button"
                                                disabled={userPassedLot || isResolvingRef.current}
                                                onClick={() => handleUserBid(0)}
                                                className="min-h-[46px] px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wide cursor-pointer"
                                            >
                                                Open Bid ({formatPKR(currentBid)})
                                            </button>
                                        )}
                                        {[0.25, 0.5, 1, 2].map(step => (
                                            <button
                                                key={step}
                                                type="button"
                                                disabled={userPassedLot || isResolvingRef.current || leadingTeamId === userTeam?.id}
                                                onClick={() => handleUserBid(step)}
                                                className="min-h-[46px] px-3.5 py-2.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 rounded-xl text-xs sm:text-sm font-bold font-mono cursor-pointer"
                                            >
                                                +{formatPKR(step)}
                                            </button>
                                        ))}
                                        <button
                                            type="button"
                                            disabled={userPassedLot || isResolvingRef.current}
                                            onClick={handleUserPass}
                                            className="min-h-[46px] px-4 py-2.5 border border-white/25 bg-white/10 hover:bg-white/15 disabled:opacity-40 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
                                        >
                                            {userPassedLot ? 'Passed Lot' : 'Pass Lot'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handlePassEntirePool}
                                            className="min-h-[46px] px-4 py-2.5 border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ml-auto"
                                        >
                                            Pass Pool →
                                        </button>
                                    </div>

                                    {bidHistory.length > 0 && (
                                        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-purple-100/80">
                                            <span className="font-semibold text-amber-300">Live Paddle Log:</span>
                                            {bidHistory.slice(0, 4).map((b, i) => (
                                                <span key={`${b.teamId}-${i}`}>
                                                    {b.teamName}{' '}
                                                    <strong className="font-mono tabular-nums text-white">{formatPKR(b.amount)}</strong>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="py-12 px-4 text-center space-y-4">
                                <p className="text-sm text-purple-200/80">No remaining lots in this pool.</p>
                                <button
                                    type="button"
                                    onClick={handlePassEntirePool}
                                    className="min-h-[44px] px-5 py-2.5 bg-amber-400 text-slate-950 rounded-xl font-bold text-sm cursor-pointer"
                                >
                                    Advance to Next Pool
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right Rail: Franchise Purse Table & Hammer Log */}
                    <div className="lg:col-span-4 space-y-4">
                        <div className="broadcast-glass rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-300">
                                <span className="flex items-center gap-1.5"><Shield size={14} /> Franchise War-Room Purses</span>
                                <span className="text-purple-200/70 font-normal">Tap to Inspect</span>
                            </div>
                            <div className="divide-y divide-white/10">
                                {auctionTeams.map(t => {
                                    const nat = t.squad.filter(p => !p.isForeign).length;
                                    const frg = t.squad.filter(p => p.isForeign).length;
                                    const isUser = t.id === userTeam?.id;
                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setInspectTeamId(t.id)}
                                            className="w-full min-h-[48px] py-2.5 px-1.5 flex items-center justify-between gap-2 text-left hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <BroadcastTeamShield teamNameOrId={t.id} gameData={gameData} size="xs" />
                                                <div className="min-w-0">
                                                    <div className={`text-xs font-bold truncate ${isUser ? 'text-emerald-300' : 'text-white'}`}>
                                                        {t.name} {isUser ? '(You)' : ''}
                                                    </div>
                                                    <div className="text-[11px] text-purple-200/70 font-mono tabular-nums">
                                                        {t.squad.length}/{FRANCHISE_MAX_SQUAD} · {nat}N / {frg}F
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="font-mono tabular-nums text-xs font-bold text-amber-300 shrink-0">
                                                {formatPKR(t.purse)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="broadcast-glass rounded-2xl p-4 space-y-2.5">
                            <div className="text-xs font-bold uppercase tracking-wider text-purple-200">
                                Hammer Ledger ({auctionLog.length})
                            </div>
                            {auctionLog.length === 0 ? (
                                <p className="text-xs text-purple-200/60 py-2">Waiting for opening hammer...</p>
                            ) : (
                                <div className="max-h-56 android-scroll divide-y divide-white/10 text-xs">
                                    {auctionLog.slice(0, 18).map(item => (
                                        <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="font-medium truncate">{item.playerName}</div>
                                                <div className="text-[11px] text-purple-200/70 truncate">
                                                    {item.status === 'SOLD' ? `Sold to ${item.soldToTeamName}` : 'Unsold (Free Agency)'}
                                                </div>
                                            </div>
                                            <span className={`font-mono tabular-nums shrink-0 font-bold ${item.status === 'SOLD' ? 'text-emerald-300' : 'text-purple-200/50'}`}>
                                                {item.status === 'SOLD' ? formatPKR(item.price) : '—'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 100 Foreign Shortlist Modal */}
            {showShortlistModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
                    <div className="broadcast-glass border border-white/20 rounded-2xl w-full max-w-4xl max-h-[88dvh] flex flex-col overflow-hidden text-white">
                        <div className="p-4 border-b border-white/15 flex items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <h3 className="font-broadcast text-xl font-extrabold uppercase tracking-wide">
                                    Season {gameData.currentSeason} · 100-Player Foreign Shortlist
                                </h3>
                                <p className="text-xs text-purple-200/75 break-words">
                                    99 players from Australia, England, Sri Lanka, South Africa, West Indies, Bangladesh &amp; Zimbabwe + 1 Associate ({associatePlayer ? `${associatePlayer.name} — ${associatePlayer.nationality}` : 'Assigned'}). 0 Indian/Afghan players.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowShortlistModal(false)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                                aria-label="Close Shortlist"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-3 border-b border-white/15 flex items-center gap-2 shrink-0">
                            <Search size={15} className="text-purple-300" />
                            <input
                                type="text"
                                value={shortlistSearch}
                                onChange={e => setShortlistSearch(e.target.value)}
                                placeholder="Filter 100 shortlisted foreign players by name, country or role..."
                                className="w-full bg-transparent text-sm outline-none text-white placeholder:text-purple-200/50"
                            />
                        </div>
                        <div className="flex-1 min-h-0 android-scroll p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                            {filteredShortlist.map(p => (
                                <div key={p.id} className="p-2.5 rounded-xl bg-black/30 border border-white/10">
                                    <div className="font-semibold flex items-center justify-between gap-1">
                                        <span className="truncate flex items-center gap-1.5">
                                            <CountryFlag nationality={p.nationality} size="xs" />
                                            <span className="truncate">{p.name}</span>
                                        </span>
                                        <span className="font-mono text-amber-300 shrink-0">
                                            OVR {Math.max(p.battingSkill, p.secondarySkill)}
                                        </span>
                                    </div>
                                    <div className="text-purple-200/75 mt-1 flex items-center justify-between">
                                        <span>{p.nationality}{isAssociateNation(p.nationality) ? ' (Assoc.)' : ''}</span>
                                        <span className="font-mono text-emerald-300">Base {formatPKR(getEffectiveBasePrice(p, marqueeIds))}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Inspect Franchise Squad Modal */}
            {inspectTeam && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
                    <div className="broadcast-glass border border-white/20 rounded-2xl w-full max-w-xl max-h-[85dvh] flex flex-col overflow-hidden text-white">
                        <div className="p-4 border-b border-white/15 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <BroadcastTeamShield teamNameOrId={inspectTeam.id} gameData={gameData} size="sm" />
                                <div className="min-w-0">
                                    <h3 className="font-broadcast text-xl font-extrabold uppercase truncate">{inspectTeam.name}</h3>
                                    <p className="text-xs text-purple-200/75 font-mono tabular-nums">
                                        Purse Left: {formatPKR(inspectTeam.purse)} · {inspectTeam.squad.length}/{FRANCHISE_MAX_SQUAD} Players (Min {FRANCHISE_MIN_SQUAD})
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectTeamId(null)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                                aria-label="Close Squad Inspection"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="flex-1 min-h-0 android-scroll p-4 divide-y divide-white/10 text-xs">
                            {inspectTeam.squad.length === 0 ? (
                                <p className="text-purple-200/70 py-6 text-center">No players acquired yet.</p>
                            ) : (
                                inspectTeam.squad.map(p => (
                                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                                        <div className="min-w-0 flex items-center gap-2">
                                            <CountryFlag nationality={p.nationality} size="xs" />
                                            <div className="min-w-0">
                                                <div className="font-semibold truncate">{p.name}</div>
                                                <div className="text-purple-200/70">
                                                    {p.isForeign ? p.nationality : 'National'} · {getRoleFullName(p.role)}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="font-mono tabular-nums text-emerald-300 font-bold shrink-0">
                                            {formatPKR(p.contractPrice || getEffectiveBasePrice(p))}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AuctionRoom;
