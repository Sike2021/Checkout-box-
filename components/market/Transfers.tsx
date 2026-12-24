import React, { useState, useMemo, useEffect } from 'react';
import {
    CareerScreen,
    GameData,
    Player,
    PreSeasonWindowPhase,
    Team,
    TransferOffer,
} from '../../types';
import { computeMarqueePlayerIds, getAuctionBaseTier, getPlayerBasePrice, getPlayerMarketPrice, getRoleFullName } from '../../utils';
import { playSFX } from '../../utils/core/coreServices';
import { isRestrictedNationFromDraft } from '../../utils/market/marketRules';
import {
    formatINR,
    FRANCHISE_MAX_FOREIGN,
    FRANCHISE_MAX_NATIONAL,
    FRANCHISE_MAX_SQUAD,
    getDirectFreeAgentPrice,
    getDynamicPlayerValuation,
    isEligibleShortlistNation,
    roundToFiveLakhs,
} from '../../utils/market/marketRules';
import {
    acceptOfferByUser,
    completeAllAiSquads,
    determineDealType,
    ensureTransferMarketState,
    rejectOfferByUser,
    releasePlayerFromTeam,
    runAiTransferMarketTick,
    signFreeAgentDirect,
    submitTransferOffer,
} from '../../utils/market/transferMarketEngine';
import { getHappinessLabel, getPlayerHappiness } from '../../utils/career/careerEngines';
import {
    ArrowRightLeft,
    Bookmark,
    CheckCircle2,
    Clock,
    Flame,
    Newspaper,
    Pause,
    Play,
    Search,
    Swords,
    UserMinus,
    UserPlus,
    X,
    XCircle,
    Zap,
} from 'lucide-react';

interface TransfersProps {
    gameData: GameData;
    userTeam: Team | null;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    setScreen?: (screen: CareerScreen) => void;
    showFeedback: (message: string, type?: 'success' | 'error') => void;
    embeddedEndOfSeason?: boolean;
    onCompleteEndOfSeasonWindow?: () => void;
}

type TransferTabKey =
    | 'INTERESTED'
    | 'INCOMING'
    | 'OUTGOING'
    | 'NEGOTIATIONS'
    | 'OTHER_INTEREST'
    | 'COMPLETED'
    | 'REJECTED'
    | 'RUMOURS'
    | 'HISTORY';

const TRANSFER_TABS: { key: TransferTabKey; label: string }[] = [
    { key: 'INTERESTED', label: '1. Interested Players' },
    { key: 'INCOMING', label: '2. Incoming Offers' },
    { key: 'OUTGOING', label: '3. Outgoing Offers' },
    { key: 'NEGOTIATIONS', label: '4. Active Negotiations' },
    { key: 'OTHER_INTEREST', label: "5. Other Teams' Interest" },
    { key: 'COMPLETED', label: '6. Completed Transfers' },
    { key: 'REJECTED', label: '7. Rejected Offers' },
    { key: 'RUMOURS', label: '8. Transfer Rumours' },
    { key: 'HISTORY', label: '9. Transfer History' },
];

const formatCountdown = (sec: number) => {
    const clamped = Math.max(0, sec);
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const Transfers: React.FC<TransfersProps> = ({
    gameData,
    userTeam,
    setGameData,
    showFeedback,
    embeddedEndOfSeason = false,
    onCompleteEndOfSeasonWindow,
}) => {
    const activeUserTeam = useMemo(
        () => userTeam || gameData.teams.find(t => t.id === gameData.userTeamId) || gameData.teams[0],
        [gameData.teams, gameData.userTeamId, userTeam]
    );

    const market = useMemo(() => ensureTransferMarketState(gameData), [gameData]);
    const marqueeIds = useMemo(() => computeMarqueePlayerIds(gameData.allPlayers), [gameData.allPlayers]);

    // Initialize transferMarket on GameData if missing/outdated
    useEffect(() => {
        if (!gameData.transferMarket || gameData.transferMarket.season !== gameData.currentSeason) {
            setGameData(prev => (prev ? { ...prev, transferMarket: ensureTransferMarketState(prev) } : null));
        }
    }, [gameData.transferMarket, gameData.currentSeason, setGameData]);

    const [activeTab, setActiveTab] = useState<TransferTabKey>('INTERESTED');
    const [showFreeAgentsDrawer, setShowFreeAgentsDrawer] = useState<boolean>(false);
    const [showReleaseDrawer, setShowReleaseDrawer] = useState<boolean>(false);
    const [confirmReleasePlayer, setConfirmReleasePlayer] = useState<Player | null>(null);
    const [playerSearch, setPlayerSearch] = useState<string>('');
    const [teamFilterId, setTeamFilterId] = useState<string>('ALL');
    const [onlyShortlisted, setOnlyShortlisted] = useState<boolean>(false);
    const [freeAgentSearch, setFreeAgentSearch] = useState<string>('');
    const [freeAgentOriginFilter, setFreeAgentOriginFilter] = useState<'ALL' | 'NATIONAL' | 'FOREIGN'>('ALL');

    // Offer / Counteroffer Modal state
    const [offerModalState, setOfferModalState] = useState<{
        targetTeamId: string;
        targetPlayerIds: string[];
        offeredPlayerIds: string[];
        cashFromUser: number;
        existingOfferId?: string;
    } | null>(null);

    const playerById = useMemo(() => {
        const map = new Map<string, Player>();
        gameData.allPlayers.forEach(p => map.set(p.id, p));
        gameData.teams.forEach(t => t.squad.forEach(p => map.set(p.id, p)));
        return map;
    }, [gameData.allPlayers, gameData.teams]);

    // Interactive Deadline Day Live Countdown Timer
    useEffect(() => {
        if (market.preSeasonPhase !== 'PHASE_3_DEADLINE_DAY' || !market.deadlineRunning) return;

        const timer = setInterval(() => {
            setGameData(prev => {
                if (!prev) return null;
                const m = ensureTransferMarketState(prev);
                if (m.preSeasonPhase !== 'PHASE_3_DEADLINE_DAY' || !m.deadlineRunning) return prev;
                const nextSec = Math.max(0, m.deadlineSecondsRemaining - 1);
                let nextData: GameData = {
                    ...prev,
                    transferMarket: {
                        ...m,
                        deadlineSecondsRemaining: nextSec,
                        deadlineRunning: nextSec > 0,
                    },
                };
                // Trigger dramatic AI activity every 15 seconds until deadline hits 00:00
                if (nextSec > 0 && nextSec % 15 === 0) {
                    nextData = runAiTransferMarketTick(nextData, 'DEADLINE_SURGE');
                }
                return nextData;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [market.preSeasonPhase, market.deadlineRunning, setGameData]);

    const handleAdvancePhase = (nextPhase: PreSeasonWindowPhase) => {
        setGameData(prev => {
            if (!prev) return null;
            let updated: GameData = {
                ...prev,
                transferMarket: {
                    ...ensureTransferMarketState(prev),
                    preSeasonPhase: nextPhase,
                    deadlineRunning: nextPhase === 'PHASE_3_DEADLINE_DAY',
                    deadlineSecondsRemaining: nextPhase === 'PHASE_3_DEADLINE_DAY' ? 180 : ensureTransferMarketState(prev).deadlineSecondsRemaining,
                },
            };
            if (nextPhase === 'PHASE_2_BATTLES') {
                updated = runAiTransferMarketTick(updated, 'BATTLES');
            } else if (nextPhase === 'PHASE_3_DEADLINE_DAY') {
                updated = runAiTransferMarketTick(updated, 'DEADLINE_SURGE');
            }
            return updated;
        });
        playSFX('success');
        showFeedback(
            nextPhase === 'PHASE_2_BATTLES'
                ? 'Phase 2 Active: Multi-Team Transfer Battles & AI Bidding Escalated.'
                : nextPhase === 'PHASE_3_DEADLINE_DAY'
                ? 'Phase 3 Active: Transfer Deadline Day Countdown Live!'
                : 'Transfer Window updated.',
            'success'
        );
    };

    const handleToggleDeadlineTimer = () => {
        setGameData(prev => {
            if (!prev) return null;
            const m = ensureTransferMarketState(prev);
            return {
                ...prev,
                transferMarket: {
                    ...m,
                    deadlineRunning: !m.deadlineRunning,
                },
            };
        });
    };

    const handleSimulateMarketWave = () => {
        let aiFilled = 0;
        setGameData(prev => {
            if (!prev) return null;
            const m = ensureTransferMarketState(prev);
            const intensity = m.preSeasonPhase === 'PHASE_3_DEADLINE_DAY' ? 'DEADLINE_SURGE' : 'BATTLES';
            const afterTick = runAiTransferMarketTick(prev, intensity);
            const completed = completeAllAiSquads(afterTick);
            aiFilled = completed.signingsCount;
            return completed.updated;
        });
        playSFX('click');
        showFeedback(
            aiFilled > 0
                ? `AI market updated & completed ${aiFilled} free-agent squad filling signing${aiFilled === 1 ? '' : 's'}.`
                : 'AI franchises updated offers, rumours & transfer battles.',
            'success'
        );
    };

    const handleCompleteAiSquadsNow = () => {
        const res = completeAllAiSquads(gameData);
        setGameData(res.updated);
        playSFX(res.signingsCount > 0 ? 'success' : 'click');
        showFeedback(
            res.signingsCount > 0
                ? `Completed AI squads with ${res.signingsCount} free-agent signing${res.signingsCount === 1 ? '' : 's'}.`
                : 'All AI squads already meet the minimum 18-player requirement.',
            'success'
        );
    };

    const handleConfirmRelease = () => {
        if (!confirmReleasePlayer) return;
        const res = releasePlayerFromTeam(gameData, activeUserTeam.id, confirmReleasePlayer.id);
        if (res.error) {
            playSFX('error');
            showFeedback(res.error, 'error');
            setConfirmReleasePlayer(null);
            return;
        }
        setGameData(res.updated);
        playSFX('success');
        showFeedback(
            `Released ${confirmReleasePlayer.name} to the free-agent pool${res.refundCr && res.refundCr > 0 ? ` (+${formatINR(res.refundCr)} purse recovered)` : ''}.`,
            'success'
        );
        setConfirmReleasePlayer(null);
    };

    const toggleInterestedTarget = (playerId: string) => {
        setGameData(prev => {
            if (!prev) return null;
            const m = ensureTransferMarketState(prev);
            const exists = m.interestedPlayerIds.includes(playerId);
            const nextIds = exists
                ? m.interestedPlayerIds.filter(id => id !== playerId)
                : [...m.interestedPlayerIds, playerId];
            return {
                ...prev,
                transferMarket: { ...m, interestedPlayerIds: nextIds },
            };
        });
        playSFX('click');
    };

    const handleDirectSignFreeAgent = (player: Player) => {
        const res = signFreeAgentDirect(gameData, activeUserTeam.id, player.id);
        if (res.error) {
            showFeedback(res.error, 'error');
            playSFX('error');
            return;
        }
        setGameData(res.updated);
        playSFX('success');
        showFeedback(
            `Signed Free Agent ${player.name} for ${formatINR(res.price || 0)} (${player.isForeign ? '8x' : '20x'} off base)!`,
            'success'
        );
    };

    const handleSubmitOfferModal = () => {
        if (!offerModalState) return;
        const result = submitTransferOffer(gameData, {
            fromTeamId: activeUserTeam.id,
            toTeamId: offerModalState.targetTeamId,
            offeredPlayerIds: offerModalState.offeredPlayerIds,
            requestedPlayerIds: offerModalState.targetPlayerIds,
            cashFromProposer: roundToFiveLakhs(offerModalState.cashFromUser),
            existingOfferId: offerModalState.existingOfferId,
        });
        setGameData(result.updated);
        if (result.accepted) {
            playSFX('success');
            showFeedback(result.feedback, 'success');
            setOfferModalState(null);
        } else {
            playSFX(result.offer?.status === 'REJECTED' ? 'error' : 'click');
            showFeedback(result.feedback, result.offer?.status === 'REJECTED' ? 'error' : 'success');
            setOfferModalState(null);
        }
    };

    const handleAcceptOffer = (offerId: string) => {
        const res = acceptOfferByUser(gameData, offerId);
        setGameData(res.updated);
        playSFX(res.completed ? 'success' : 'error');
        showFeedback(res.message, res.completed ? 'success' : 'error');
    };

    const handleRejectOffer = (offerId: string) => {
        setGameData(prev => (prev ? rejectOfferByUser(prev, offerId) : null));
        playSFX('click');
        showFeedback('Offer rejected and logged.', 'success');
    };

    const openCounterForIncoming = (offer: TransferOffer) => {
        setOfferModalState({
            targetTeamId: offer.fromTeamId,
            targetPlayerIds: offer.offeredPlayerIds,
            offeredPlayerIds: offer.requestedPlayerIds,
            cashFromUser: -Math.max(0.5, offer.cashFromProposer + 2),
            existingOfferId: offer.id,
        });
    };

    const openReplyCounterForAiCounter = (offer: TransferOffer) => {
        setOfferModalState({
            targetTeamId: offer.toTeamId,
            targetPlayerIds: offer.requestedPlayerIds,
            offeredPlayerIds: offer.offeredPlayerIds,
            cashFromUser: offer.cashFromProposer,
            existingOfferId: offer.id,
        });
    };

    // Contracted rival players for Tab 1 (Interested Players)
    const contractedRivalPlayers = useMemo(() => {
        const q = playerSearch.trim().toLowerCase();
        return gameData.teams
            .filter(t => t.id !== activeUserTeam.id && (teamFilterId === 'ALL' || t.id === teamFilterId))
            .flatMap(team => team.squad.map(player => ({ player, team })))
            .filter(({ player, team }) => {
                if (onlyShortlisted && !market.interestedPlayerIds.includes(player.id)) return false;
                if (!q) return true;
                return (
                    player.name.toLowerCase().includes(q) ||
                    player.nationality.toLowerCase().includes(q) ||
                    team.name.toLowerCase().includes(q) ||
                    getRoleFullName(player.role).toLowerCase().includes(q)
                );
            })
            .sort(
                (a, b) =>
                    Number(market.interestedPlayerIds.includes(b.player.id)) -
                        Number(market.interestedPlayerIds.includes(a.player.id)) ||
                    Math.max(b.player.battingSkill, b.player.secondarySkill) -
                        Math.max(a.player.battingSkill, a.player.secondarySkill)
            );
    }, [gameData.teams, activeUserTeam.id, teamFilterId, onlyShortlisted, playerSearch, market.interestedPlayerIds]);

    // Uncontracted eligible Free Agents (never includes players already on a franchise)
    const freeAgents = useMemo(() => {
        const contracted = new Set(gameData.teams.flatMap(t => t.squad.map(p => p.id)));
        const q = freeAgentSearch.trim().toLowerCase();
        return gameData.allPlayers
            .filter(p => {
                if (contracted.has(p.id)) return false;
                if (p.isForeign && (isRestrictedNationFromDraft(p.nationality) || !isEligibleShortlistNation(p.nationality))) {
                    return false;
                }
                if (freeAgentOriginFilter === 'NATIONAL' && p.isForeign) return false;
                if (freeAgentOriginFilter === 'FOREIGN' && !p.isForeign) return false;
                if (!q) return true;
                return (
                    p.name.toLowerCase().includes(q) ||
                    p.nationality.toLowerCase().includes(q) ||
                    getRoleFullName(p.role).toLowerCase().includes(q)
                );
            })
            .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill));
    }, [gameData.teams, gameData.allPlayers, freeAgentSearch, freeAgentOriginFilter]);

    const incomingOffers = useMemo(
        () =>
            market.offers.filter(
                o => o.toTeamId === activeUserTeam.id && (o.status === 'PENDING' || o.status === 'COUNTERED')
            ),
        [market.offers, activeUserTeam.id]
    );

    const outgoingOffers = useMemo(
        () => market.offers.filter(o => o.fromTeamId === activeUserTeam.id),
        [market.offers, activeUserTeam.id]
    );

    const activeNegotiations = useMemo(
        () =>
            market.offers.filter(
                o => o.status === 'PENDING' || o.status === 'COUNTERED'
            ),
        [market.offers]
    );

    const activeBattles = useMemo(
        () => market.transferBattles.filter(b => b.status === 'ACTIVE'),
        [market.transferBattles]
    );

    const userNat = activeUserTeam.squad.filter(p => !p.isForeign).length;
    const userFor = activeUserTeam.squad.filter(p => p.isForeign).length;
    const isWindowLocked = market.preSeasonPhase === 'LOCKED';

    const isEndOfSeason = market.preSeasonPhase === 'END_OF_SEASON' || embeddedEndOfSeason;

    return (
        <div
            className={
                embeddedEndOfSeason
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'flex-1 min-h-0 h-full android-scroll bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 p-2.5 sm:p-4 md:p-5 pb-24'
            }
        >
            <div className="max-w-[1400px] mx-auto space-y-4">
                {/* Top Header & 3-Phase Interactive Window Bar */}
                <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 md:p-5 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="min-w-0 pr-8 sm:pr-0">
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                Season {gameData.currentSeason} · {isEndOfSeason ? 'End-of-Season Transfer Window (Pre-Retention)' : 'Franchise Transfer Centre'}
                            </div>
                            <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-bold mt-0.5 break-words">
                                {activeUserTeam.name} Front Office &amp; Transfer Hub
                            </h1>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums">
                                Purse: <strong className="text-emerald-600 dark:text-emerald-400">{formatINR(activeUserTeam.purse)}</strong> · {activeUserTeam.squad.length}/{FRANCHISE_MAX_SQUAD} ({userNat}N / {userFor}F)
                            </div>

                            <button
                                type="button"
                                disabled={isWindowLocked}
                                onClick={() => {
                                    setShowFreeAgentsDrawer(v => !v);
                                    setShowReleaseDrawer(false);
                                }}
                                className="min-h-[42px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                                <UserPlus size={14} />
                                <span>Direct Free Agents (20x / 8x)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowReleaseDrawer(v => !v);
                                    setShowFreeAgentsDrawer(false);
                                }}
                                className="min-h-[42px] px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                                <UserMinus size={14} />
                                <span>Release Players</span>
                            </button>

                            <button
                                type="button"
                                disabled={isWindowLocked}
                                onClick={handleSimulateMarketWave}
                                className="min-h-[42px] px-3.5 py-2 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                                <Zap size={14} className="text-amber-500" />
                                <span>Simulate Market Wave</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleCompleteAiSquadsNow}
                                className="min-h-[42px] px-3.5 py-2 border border-amber-400/60 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 rounded-xl text-xs font-semibold cursor-pointer"
                            >
                                Fill AI Squads
                            </button>

                            {onCompleteEndOfSeasonWindow && (
                                <button
                                    type="button"
                                    onClick={onCompleteEndOfSeasonWindow}
                                    className="min-h-[42px] px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                >
                                    <span>Proceed to Retentions →</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Interactive Window Control Strip */}
                    {isEndOfSeason ? (
                        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                                End-of-Season Window Open: Complete swaps, cash transfers &amp; free-agent deals before locking National Retentions.
                            </span>
                        </div>
                    ) : (
                        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                {[
                                    { id: 'PHASE_1_OPEN' as PreSeasonWindowPhase, label: 'Phase 1: Market Open' },
                                    { id: 'PHASE_2_BATTLES' as PreSeasonWindowPhase, label: 'Phase 2: Transfer Battles' },
                                    { id: 'PHASE_3_DEADLINE_DAY' as PreSeasonWindowPhase, label: 'Phase 3: Deadline Day' },
                                ].map(step => {
                                    const current = market.preSeasonPhase === step.id;
                                    return (
                                        <button
                                            key={step.id}
                                            type="button"
                                            disabled={isWindowLocked}
                                            onClick={() => handleAdvancePhase(step.id)}
                                            className={`min-h-[38px] px-3 py-1.5 rounded-lg font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                                current
                                                    ? 'bg-amber-500 text-slate-950 border-amber-500 font-semibold'
                                                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                                            }`}
                                        >
                                            {step.label}
                                        </button>
                                    );
                                })}
                                {isWindowLocked && (
                                    <span className="text-xs font-semibold text-red-600 dark:text-red-400 ml-1">
                                        Window Locked (Season In Progress)
                                    </span>
                                )}
                            </div>

                            {market.preSeasonPhase === 'PHASE_3_DEADLINE_DAY' && (
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2 font-mono tabular-nums text-sm font-bold text-red-600 dark:text-red-400">
                                        <Clock size={15} />
                                        <span>DEADLINE {formatCountdown(market.deadlineSecondsRemaining)}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleToggleDeadlineTimer}
                                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
                                    >
                                        {market.deadlineRunning ? <Pause size={13} /> : <Play size={13} />}
                                        <span>{market.deadlineRunning ? 'Pause' : 'Resume'}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* All Teams Purse Strip */}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-4 android-scroll-x no-scrollbar text-xs font-mono tabular-nums">
                        {gameData.teams.map(t => (
                            <div key={t.id} className="whitespace-nowrap shrink-0">
                                <span className={`font-sans font-medium ${t.id === activeUserTeam.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                    {t.name}:{' '}
                                </span>
                                <span className="font-semibold">{formatINR(t.purse)}</span>{' '}
                                <span className="text-slate-400">({t.squad.length}/{FRANCHISE_MAX_SQUAD})</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Direct Free-Agent Signing Panel */}
                {showFreeAgentsDrawer && (
                    <div className="bg-white dark:bg-[#131C31] border border-emerald-500/50 rounded-2xl p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-bold">Direct Free-Agent Signings (No Auction Needed)</h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                                    National free agents cost 20x less than base price (e.g., PKR 10 Cr → PKR 50 L). Foreign free agents cost 8x less (e.g., PKR 16 Cr → PKR 2 Cr).
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {(['ALL', 'NATIONAL', 'FOREIGN'] as const).map(f => (
                                    <button
                                        key={f}
                                        type="button"
                                        onClick={() => setFreeAgentOriginFilter(f)}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                                            freeAgentOriginFilter === f
                                                ? 'bg-emerald-600 text-white border-emerald-600'
                                                : 'border-slate-300 dark:border-slate-700'
                                        }`}
                                    >
                                        {f}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => setShowFreeAgentsDrawer(false)}
                                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={freeAgentSearch}
                                onChange={e => setFreeAgentSearch(e.target.value)}
                                placeholder="Search eligible uncontracted free agents..."
                                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto">
                            {freeAgents.slice(0, 45).map(fa => {
                                const base = getPlayerBasePrice(fa, marqueeIds);
                                const tier = getAuctionBaseTier(fa, marqueeIds);
                                const directPrice = getDirectFreeAgentPrice(fa, marqueeIds);
                                return (
                                    <div
                                        key={fa.id}
                                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                                    >
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold truncate">{fa.name}</div>
                                            <div className="text-[11px] text-slate-500 truncate">
                                                {fa.isForeign ? fa.nationality : 'National'} · {getRoleFullName(fa.role)} · OVR {tier.ovr} · {tier.label}
                                            </div>
                                            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                                                Base {formatINR(base)} → <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{formatINR(directPrice)}</span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={isWindowLocked}
                                            onClick={() => handleDirectSignFreeAgent(fa)}
                                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                        >
                                            Sign
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Release Players from My Squad Panel */}
                {showReleaseDrawer && (
                    <div className="bg-white dark:bg-[#131C31] border border-rose-500/50 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-bold">Release Players from {activeUserTeam.name}</h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Squad minimum is 11 players. Released players return to the Free-Agent Pool{isWindowLocked ? ' (no purse refund during active season).' : ' and refund 50% contract value.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowReleaseDrawer(false)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto">
                            {activeUserTeam.squad.map(p => {
                                const happy = getPlayerHappiness(p);
                                const hLabel = getHappinessLabel(happy);
                                const hasPromise =
                                    (p.contractClauses?.rolePromise && p.contractClauses.rolePromise !== 'NONE') ||
                                    Boolean(
                                        p.contractClauses?.formatRolePromises &&
                                            Object.values(p.contractClauses.formatRolePromises).some(v => v && v !== 'NONE')
                                    );
                                const contract = roundToFiveLakhs(p.contractPrice ?? getPlayerBasePrice(p, marqueeIds));
                                const refund = isWindowLocked ? 0 : roundToFiveLakhs(contract * 0.5);
                                const cantRelease = activeUserTeam.squad.length <= 11;
                                return (
                                    <div
                                        key={p.id}
                                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                                    >
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold truncate">{p.name}</div>
                                            <div className="text-[11px] text-slate-500 truncate">
                                                {p.isForeign ? p.nationality : p.isEmerging ? 'Emerging' : 'National'} · {getRoleFullName(p.role)} · OVR {Math.max(p.battingSkill, p.secondarySkill)}
                                            </div>
                                            <div className="text-[11px] mt-0.5 flex flex-wrap items-center gap-x-2">
                                                <span className={happy < 45 ? 'text-rose-500 font-semibold' : happy >= 75 ? 'text-emerald-500' : 'text-amber-500'}>
                                                    Morale {happy}% ({hLabel.label})
                                                </span>
                                                {hasPromise && <span className="text-amber-500 font-semibold">· Promised Role</span>}
                                            </div>
                                            <div className="text-[11px] font-mono tabular-nums text-slate-400">
                                                Contract {formatINR(contract)}{refund > 0 ? ` · Refund ${formatINR(refund)}` : ''}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={cantRelease}
                                            onClick={() => setConfirmReleasePlayer(p)}
                                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                        >
                                            Release
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* 9 Transfer Centre Navigation Tabs */}
                <div className="flex items-center gap-1.5 android-scroll-x no-scrollbar pb-1">
                    {TRANSFER_TABS.map(tab => {
                        const isActive = activeTab === tab.key;
                        let badgeCount = 0;
                        if (tab.key === 'INCOMING') badgeCount = incomingOffers.length;
                        if (tab.key === 'OUTGOING') badgeCount = outgoingOffers.length;
                        if (tab.key === 'NEGOTIATIONS') badgeCount = activeNegotiations.length + activeBattles.length;
                        if (tab.key === 'COMPLETED') badgeCount = market.completedTransfers.length;
                        if (tab.key === 'REJECTED') badgeCount = market.rejectedOffers.length;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    isActive
                                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500 font-semibold'
                                        : 'bg-white dark:bg-[#131C31] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                                {badgeCount > 0 ? ` (${badgeCount})` : ''}
                            </button>
                        );
                    })}
                </div>

                {/* Main Split: Active Tab Viewport + Live Transfer News Feed */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-8 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5 space-y-4">
                        {/* TAB 1: INTERESTED PLAYERS */}
                        {activeTab === 'INTERESTED' && (
                            <div className="space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div>
                                        <h2 className="text-base font-bold">Interested Players &amp; Scouting Search</h2>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Search any contracted player, bookmark targets, inspect player willingness, and submit multi-player or cash proposals.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setOnlyShortlisted(v => !v)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
                                            onlyShortlisted
                                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                                : 'border-slate-300 dark:border-slate-700'
                                        }`}
                                    >
                                        Targets Only ({market.interestedPlayerIds.length})
                                    </button>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-2">
                                    <div className="relative flex-1">
                                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            value={playerSearch}
                                            onChange={e => setPlayerSearch(e.target.value)}
                                            placeholder="Search contracted player, nationality, role, or team..."
                                            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] outline-none"
                                        />
                                    </div>
                                    <select
                                        value={teamFilterId}
                                        onChange={e => setTeamFilterId(e.target.value)}
                                        className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
                                    >
                                        <option value="ALL">All Rival Franchises</option>
                                        {gameData.teams
                                            .filter(t => t.id !== activeUserTeam.id)
                                            .map(t => (
                                                <option key={t.id} value={t.id}>
                                                    {t.name}
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
                                    {contractedRivalPlayers.slice(0, 60).map(({ player, team }) => {
                                        const isStarred = market.interestedPlayerIds.includes(player.id);
                                        const willingness = market.playerWillingness[player.id] || 'Open to offers';
                                        const teamProf = market.aiProfiles[team.id];
                                        const tier = getAuctionBaseTier(player, marqueeIds);
                                        const val = getDynamicPlayerValuation(player, teamProf, team, 0, marqueeIds);
                                        return (
                                            <div key={player.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-semibold truncate">{player.name}</span>
                                                        <span className="text-xs text-slate-500 font-mono">
                                                            OVR {tier.ovr} · {tier.label}
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {team.name} · {player.isForeign ? player.nationality : 'National'} · {getRoleFullName(player.role)} · Willingness: <span className="font-medium text-slate-700 dark:text-slate-200">{willingness}</span>
                                                    </div>
                                                    <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                                                        Valuation: {formatINR(val)} · Auction Base: {formatINR(tier.basePriceCr)}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleInterestedTarget(player.id)}
                                                        className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                                                            isStarred
                                                                ? 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/30'
                                                                : 'border-slate-200 dark:border-slate-700 text-slate-500'
                                                        }`}
                                                    >
                                                        <Bookmark size={13} />
                                                        <span>{isStarred ? 'Tracked' : 'Track'}</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isWindowLocked}
                                                        onClick={() =>
                                                            setOfferModalState({
                                                                targetTeamId: team.id,
                                                                targetPlayerIds: [player.id],
                                                                offeredPlayerIds: [],
                                                                cashFromUser: val,
                                                            })
                                                        }
                                                        className="px-3 py-1.5 bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 disabled:opacity-40 text-white dark:text-slate-950 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                                    >
                                                        Approach Franchise
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* TAB 2: INCOMING OFFERS */}
                        {activeTab === 'INCOMING' && (
                            <div className="space-y-3">
                                <h2 className="text-base font-bold">Incoming Offers for Your Players</h2>
                                {incomingOffers.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-6">
                                        No pending incoming offers right now. Advance transfer phases or click Simulate Market Wave to trigger rival bids.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {incomingOffers.map(off => {
                                            const reqNames = off.requestedPlayerIds.map(id => playerById.get(id)?.name || id).join(', ');
                                            const offNames = off.offeredPlayerIds.map(id => playerById.get(id)?.name || id).join(', ');
                                            return (
                                                <div key={off.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                        <div>
                                                            <div className="text-sm font-semibold">
                                                                {off.fromTeamName} wants {reqNames}
                                                            </div>
                                                            <div className="text-xs text-slate-500 mt-0.5">
                                                                Package Offered: {offNames || 'Cash-Only'}
                                                                {off.cashFromProposer !== 0 ? ` · Cash: ${formatINR(off.cashFromProposer)}` : ''}
                                                                {' · '}Status: {off.status}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <button
                                                                type="button"
                                                                disabled={isWindowLocked}
                                                                onClick={() => handleAcceptOffer(off.id)}
                                                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                                                            >
                                                                Accept
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={isWindowLocked}
                                                                onClick={() => openCounterForIncoming(off)}
                                                                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-semibold cursor-pointer"
                                                            >
                                                                Counteroffer
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={isWindowLocked}
                                                                onClick={() => handleRejectOffer(off.id)}
                                                                className="px-3 py-1.5 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 rounded-lg text-xs font-semibold cursor-pointer"
                                                            >
                                                                Reject
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 3: OUTGOING OFFERS */}
                        {activeTab === 'OUTGOING' && (
                            <div className="space-y-3">
                                <h2 className="text-base font-bold">Outgoing Offers Submitted</h2>
                                {outgoingOffers.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-6">
                                        You have not submitted outgoing transfer offers yet. Open Tab 1 (Interested Players) to approach any franchise.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {outgoingOffers.map(off => {
                                            const reqNames = off.requestedPlayerIds.map(id => playerById.get(id)?.name || id).join(', ');
                                            const offNames = off.offeredPlayerIds.map(id => playerById.get(id)?.name || id).join(', ');
                                            return (
                                                <div key={off.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                        <div>
                                                            <div className="text-sm font-semibold">
                                                                Target: {reqNames} ({off.toTeamName})
                                                            </div>
                                                            <div className="text-xs text-slate-500">
                                                                Terms: {offNames || 'Cash-Only'}
                                                                {off.cashFromProposer !== 0 ? ` + ${formatINR(off.cashFromProposer)}` : ''}
                                                                {' · '}Status: <strong>{off.status}</strong>
                                                            </div>
                                                        </div>
                                                        {off.status === 'COUNTERED' && !isWindowLocked && (
                                                            <div className="flex items-center gap-2 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleAcceptOffer(off.id)}
                                                                    className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                                                                >
                                                                    Accept Counter
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openReplyCounterForAiCounter(off)}
                                                                    className="px-3 py-1.5 bg-amber-500 text-slate-950 rounded-lg text-xs font-semibold cursor-pointer"
                                                                >
                                                                    Revise Offer
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRejectOffer(off.id)}
                                                                    className="px-3 py-1.5 border border-red-300 dark:border-red-800 text-red-500 rounded-lg text-xs font-semibold cursor-pointer"
                                                                >
                                                                    Walk Away
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                    {off.history.length > 0 && (
                                                        <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                                                            Latest: {off.history[off.history.length - 1].note}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 4: ACTIVE NEGOTIATIONS & MULTI-TEAM TRANSFER BATTLES */}
                        {activeTab === 'NEGOTIATIONS' && (
                            <div className="space-y-5">
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <Swords size={16} className="text-amber-500" />
                                        <h2 className="text-base font-bold">Live Multi-Team Transfer Battles</h2>
                                    </div>
                                    {activeBattles.length === 0 ? (
                                        <p className="text-xs text-slate-500">No multi-club bidding wars currently active. Advance phases or trigger market waves to spark rival battles.</p>
                                    ) : (
                                        <div className="space-y-3">
                                            {activeBattles.map(battle => {
                                                const competing = market.offers.filter(o => battle.competingOfferIds.includes(o.id));
                                                return (
                                                    <div key={battle.id} className="p-4 rounded-xl border border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/15 space-y-2.5">
                                                        <div className="flex items-center justify-between">
                                                            <div className="text-sm font-bold">
                                                                Battle for {battle.targetPlayerName} ({battle.ownerTeamName})
                                                            </div>
                                                            <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
                                                                {competing.length} Competing Clubs
                                                            </span>
                                                        </div>
                                                        <div className="divide-y divide-amber-200/40 dark:divide-slate-800 text-xs">
                                                            {competing.map(c => {
                                                                const offered = c.offeredPlayerIds.map(id => playerById.get(id)?.name || id).join(', ');
                                                                return (
                                                                    <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                                                                        <span>
                                                                            <strong>{c.fromTeamName}</strong> offers {offered ? `${offered}` : 'Cash'}
                                                                            {c.cashFromProposer > 0 ? ` + ${formatINR(c.cashFromProposer)}` : ''}
                                                                        </span>
                                                                        <span className="font-mono text-slate-500">{c.status}</span>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                                    <h3 className="text-sm font-bold">All Ongoing Club Negotiations ({activeNegotiations.length})</h3>
                                    {activeNegotiations.map(neg => (
                                        <div key={neg.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                                            <div className="font-semibold flex items-center justify-between">
                                                <span>
                                                    {neg.fromTeamName} ⇄ {neg.toTeamName} · Target: {neg.requestedPlayerIds.map(id => playerById.get(id)?.name || id).join(', ')}
                                                </span>
                                                <span className="text-amber-600 dark:text-amber-400">{neg.status}</span>
                                            </div>
                                            <div className="space-y-1 text-slate-500 dark:text-slate-400">
                                                {neg.history.map(h => (
                                                    <div key={h.id}>
                                                        [{h.timestamp}] {h.actorTeamName}: {h.note}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* TAB 5: OTHER TEAMS' INTEREST */}
                        {activeTab === 'OTHER_INTEREST' && (
                            <div className="space-y-4">
                                <h2 className="text-base font-bold">Rival Franchise Strategies &amp; Transfer Targets</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {gameData.teams
                                        .filter(t => t.id !== activeUserTeam.id)
                                        .map(team => {
                                            const prof = market.aiProfiles[team.id];
                                            const untouchNames = (prof?.untouchableIds || [])
                                                .map(id => playerById.get(id)?.name)
                                                .filter(Boolean)
                                                .join(', ');
                                            const blockNames = (prof?.tradeBlockIds || [])
                                                .map(id => playerById.get(id)?.name)
                                                .filter(Boolean)
                                                .join(', ');
                                            const targets = (prof?.targetPlayerIds || [])
                                                .slice(0, 3)
                                                .map(id => playerById.get(id)?.name)
                                                .filter(Boolean)
                                                .join(', ');
                                            return (
                                                <div key={team.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-semibold">{team.name}</span>
                                                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                                                            {formatINR(team.purse)}
                                                        </span>
                                                    </div>
                                                    <div className="text-slate-500">
                                                        Strategy: {prof?.personality.replace(/_/g, ' ')} · Priority: {prof?.financialPriority}
                                                    </div>
                                                    <div>Needs: {prof?.weaknesses.join(', ') || 'Balanced'}</div>
                                                    <div className="text-slate-500">Untouchables: {untouchNames || 'None'}</div>
                                                    <div className="text-slate-500">Trade Block: {blockNames || 'None'}</div>
                                                    <div className="text-amber-600 dark:text-amber-400">Scouting: {targets || 'Active Market'}</div>
                                                </div>
                                            );
                                        })}
                                </div>
                            </div>
                        )}

                        {/* TAB 6: COMPLETED TRANSFERS */}
                        {activeTab === 'COMPLETED' && (
                            <div className="space-y-3">
                                <h2 className="text-base font-bold">Season {gameData.currentSeason} Completed Transfers</h2>
                                {market.completedTransfers.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-6">No transfers finalized yet this season.</p>
                                ) : (
                                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                        {market.completedTransfers.map(tr => (
                                            <div key={tr.id} className="py-3 space-y-1">
                                                <div className="font-semibold text-emerald-600 dark:text-emerald-400">{tr.headline}</div>
                                                <div className="text-slate-500 dark:text-slate-400">
                                                    {tr.fromTeamName} acquired {tr.movedToFromTeamNames.join(', ') || '—'} ·{' '}
                                                    {tr.toTeamName} received {tr.movedToToTeamNames.join(', ') || 'Cash'} ·{' '}
                                                    Net Cash: {formatINR(tr.netCashFromProposer)} · {tr.timestamp}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 7: REJECTED OFFERS */}
                        {activeTab === 'REJECTED' && (
                            <div className="space-y-3">
                                <h2 className="text-base font-bold">Rejected Offers &amp; Player-Blocked Collapses</h2>
                                {market.rejectedOffers.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-6">No rejected deals recorded this window.</p>
                                ) : (
                                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                        {market.rejectedOffers.map(rej => (
                                            <div key={rej.id} className="py-3 space-y-1">
                                                <div className="font-semibold text-red-600 dark:text-red-400">
                                                    {rej.fromTeamName} → {rej.toTeamName} ({rej.status})
                                                </div>
                                                <div className="text-slate-500 dark:text-slate-400">
                                                    {rej.rejectionReason || 'Offer rejected during negotiations.'}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 8: TRANSFER RUMOURS */}
                        {activeTab === 'RUMOURS' && (
                            <div className="space-y-3">
                                <h2 className="text-base font-bold">Transfer Rumours &amp; Insider Buzz</h2>
                                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                    {market.rumours.map(r => (
                                        <div key={r.id} className="py-3 space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="font-semibold">{r.headline}</span>
                                                <span className="text-amber-600 dark:text-amber-400 font-medium">{r.credibility}</span>
                                            </div>
                                            <p className="text-slate-500 dark:text-slate-400">{r.detail}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* TAB 9: PERMANENT TRANSFER HISTORY */}
                        {activeTab === 'HISTORY' && (
                            <div className="space-y-3">
                                <h2 className="text-base font-bold">Permanent All-Season Transfer Ledger</h2>
                                {market.transferHistory.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-6">No historical transfers completed yet.</p>
                                ) : (
                                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                        {market.transferHistory.map(h => (
                                            <div key={h.id} className="py-2.5 flex items-center justify-between gap-2">
                                                <div>
                                                    <div className="font-semibold">
                                                        S{h.season} · {h.headline}
                                                    </div>
                                                    <div className="text-slate-500">
                                                        {h.movedToFromTeamNames.join(', ')} → {h.fromTeamName}
                                                        {h.movedToToTeamNames.length > 0 ? ` | ${h.movedToToTeamNames.join(', ')} → ${h.toTeamName}` : ''}
                                                    </div>
                                                </div>
                                                <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                                                    {formatINR(h.netCashFromProposer)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Right Rail: Live Event-Grounded Transfer News Feed */}
                    <div className="lg:col-span-4 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-sm font-bold">
                                <Newspaper size={16} className="text-amber-500" />
                                <span>Transfer News &amp; Media Feed</span>
                            </div>
                            <span className="text-[11px] text-slate-500">Live Events</span>
                        </div>
                        <div className="max-h-[600px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                            {market.bulletins.map(b => (
                                <div key={b.id} className="py-3 space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span
                                            className={`font-semibold ${
                                                b.tag === 'OFFICIAL'
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : b.tag === 'REJECTED'
                                                    ? 'text-red-600 dark:text-red-400'
                                                    : 'text-amber-600 dark:text-amber-400'
                                            }`}
                                        >
                                            {b.tag}
                                        </span>
                                        <span className="text-[11px] font-mono text-slate-400">{b.timestamp}</span>
                                    </div>
                                    <div className="font-semibold">{b.headline}</div>
                                    <div className="text-slate-500 dark:text-slate-400">{b.detail}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Offer & Counteroffer Modal Supporting All 5 Deal Types */}
            {offerModalState && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                    {(() => {
                        const partner = gameData.teams.find(t => t.id === offerModalState.targetTeamId);
                        if (!partner) return null;
                        const dealType = determineDealType(
                            offerModalState.offeredPlayerIds.length,
                            offerModalState.targetPlayerIds.length,
                            offerModalState.cashFromUser
                        );
                        return (
                            <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden">
                                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
                                    <div className="min-w-0">
                                        <h3 className="text-base font-bold break-words">Negotiate Deal with {partner.name}</h3>
                                        <p className="text-xs text-slate-500 break-words">
                                            Structure: {dealType.replace(/_/g, ' ')} · Your Purse: {formatINR(activeUserTeam.purse)} · Partner Purse: {formatINR(partner.purse)}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setOfferModalState(null)}
                                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>

                                <div className="flex-1 min-h-0 p-4 android-scroll grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                    <div>
                                        <div className="font-semibold mb-2">
                                            Players You Request from {partner.name} ({offerModalState.targetPlayerIds.length})
                                        </div>
                                        <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                                            {partner.squad.map(p => {
                                                const picked = offerModalState.targetPlayerIds.includes(p.id);
                                                return (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() =>
                                                            setOfferModalState(prev =>
                                                                prev
                                                                    ? {
                                                                          ...prev,
                                                                          targetPlayerIds: picked
                                                                              ? prev.targetPlayerIds.filter(id => id !== p.id)
                                                                              : [...prev.targetPlayerIds, p.id],
                                                                      }
                                                                    : null
                                                            )
                                                        }
                                                        className={`w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer ${
                                                            picked ? 'bg-emerald-50 dark:bg-emerald-950/35 font-semibold' : ''
                                                        }`}
                                                    >
                                                        <span>
                                                            {p.name} ({p.isForeign ? p.nationality : 'National'} · {p.role})
                                                        </span>
                                                        <span className="font-mono">OVR {Math.max(p.battingSkill, p.secondarySkill)}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="font-semibold mb-2">
                                            Players You Offer from {activeUserTeam.name} ({offerModalState.offeredPlayerIds.length} · optional)
                                        </div>
                                        <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                                            {activeUserTeam.squad.map(p => {
                                                const picked = offerModalState.offeredPlayerIds.includes(p.id);
                                                return (
                                                    <button
                                                        key={p.id}
                                                        type="button"
                                                        onClick={() =>
                                                            setOfferModalState(prev =>
                                                                prev
                                                                    ? {
                                                                          ...prev,
                                                                          offeredPlayerIds: picked
                                                                              ? prev.offeredPlayerIds.filter(id => id !== p.id)
                                                                              : [...prev.offeredPlayerIds, p.id],
                                                                      }
                                                                    : null
                                                            )
                                                        }
                                                        className={`w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer ${
                                                            picked ? 'bg-amber-50 dark:bg-amber-950/35 font-semibold' : ''
                                                        }`}
                                                    >
                                                        <span>
                                                            {p.name} ({p.isForeign ? p.nationality : 'National'} · {p.role})
                                                        </span>
                                                        <span className="font-mono">OVR {Math.max(p.battingSkill, p.secondarySkill)}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 text-xs">
                                        <label htmlFor="cash-offer-input" className="font-medium">
                                            Cash (+ Cr you pay / - Cr you ask):
                                        </label>
                                        <input
                                            id="cash-offer-input"
                                            type="number"
                                            step={0.5}
                                            value={offerModalState.cashFromUser}
                                            onChange={e =>
                                                setOfferModalState(prev =>
                                                    prev ? { ...prev, cashFromUser: parseFloat(e.target.value) || 0 } : null
                                                )
                                            }
                                            className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                                        />
                                        <span className="font-mono text-emerald-600 dark:text-emerald-400">
                                            {formatINR(offerModalState.cashFromUser)}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={offerModalState.targetPlayerIds.length === 0 && offerModalState.offeredPlayerIds.length === 0}
                                        onClick={handleSubmitOfferModal}
                                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <ArrowRightLeft size={14} />
                                        <span>Submit Proposal</span>
                                    </button>
                                </div>
                            </div>
                        );
                    })()}
                </div>
            )}
            {/* Release Confirmation Modal */}
            {confirmReleasePlayer && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-[#131C31] border border-rose-500/40 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <h3 className="text-base font-bold text-rose-600 dark:text-rose-400">
                                    Confirm Player Release
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    Release <strong>{confirmReleasePlayer.name}</strong> from {activeUserTeam.name} back into the Free-Agent Pool?
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setConfirmReleasePlayer(null)}
                                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        {((confirmReleasePlayer.contractClauses?.rolePromise && confirmReleasePlayer.contractClauses.rolePromise !== 'NONE') ||
                            (confirmReleasePlayer.contractClauses?.formatRolePromises &&
                                Object.values(confirmReleasePlayer.contractClauses.formatRolePromises).some(v => v && v !== 'NONE'))) && (
                            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-400/40 text-xs text-amber-800 dark:text-amber-200">
                                Warning: Releasing a player with a leadership promise will break their contract promise, drop morale, and spark fan backlash.
                            </div>
                        )}
                        <div className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                            Purse recovery:{' '}
                            <strong>
                                {isWindowLocked
                                    ? 'PKR 0 (window locked)'
                                    : formatINR(
                                          roundToFiveLakhs(
                                              (confirmReleasePlayer.contractPrice ?? getPlayerBasePrice(confirmReleasePlayer, marqueeIds)) * 0.5
                                          )
                                      )}
                            </strong>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setConfirmReleasePlayer(null)}
                                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmRelease}
                                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                            >
                                Release Player
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Transfers;
