import {
    AiTeamInterestSignal,
    Format,
    FranchiseAiProfile,
    GameData,
    NewsArticle,
    Player,
    PlayerRole,
    PlayerWillingnessStatus,
    PreSeasonWindowPhase,
    Team,
    TransferBattle,
    TransferDealType,
    TransferHistoryRecord,
    TransferMarketState,
    TransferNegotiationEntry,
    TransferNewsBulletin,
    TransferOffer,
    TransferRumour,
} from '../../types';
import { getPlayerBasePrice, getPlayerMarketPrice } from '../../utils';
import { isRestrictedNationFromDraft } from './marketRules';
import {
    buildFranchiseAiProfile,
    buildSeason100ForeignShortlist,
    computePlayerWillingness,
    ensureFranchisePursesAndContracts,
    formatINR,
    FRANCHISE_MAX_EMERGING,
    FRANCHISE_MAX_FOREIGN,
    FRANCHISE_MAX_NATIONAL,
    FRANCHISE_MAX_SQUAD,
    FRANCHISE_MIN_SQUAD,
    getDirectFreeAgentPrice,
    getDynamicPlayerValuation,
    isEligibleShortlistNation,
    roundCrores,
    roundToFiveLakhs,
} from './marketRules';
import { applyPromiseEnforcementToTeam, clampHappiness, getPlayerHappiness } from '../career/careerEngines';

const uid = (prefix: string) =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const nowStamp = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const determineDealType = (
    offeredCount: number,
    requestedCount: number,
    cashFromProposer: number
): TransferDealType => {
    const absCash = Math.abs(cashFromProposer);
    if (offeredCount === 0 && requestedCount === 1) return 'CASH_ONLY';
    if (offeredCount === 1 && requestedCount === 1 && absCash < 0.05) return 'PLAYER_SWAP';
    if (offeredCount === 1 && requestedCount === 1 && absCash >= 0.05) return 'PLAYER_PLUS_CASH';
    if (offeredCount > 1 && requestedCount >= 1 && absCash < 0.05) return 'MULTI_PLAYER_SWAP';
    if (offeredCount >= 1 && requestedCount > 1 && absCash < 0.05) return 'MULTI_PLAYER_SWAP';
    return 'MULTI_PLAYER_PLUS_CASH';
};

export const ensureTransferMarketState = (gameData: GameData): TransferMarketState => {
    const existing = gameData.transferMarket;
    const season = gameData.currentSeason || 1;
    const contractedIds = new Set(gameData.teams.flatMap(t => t.squad.map(p => p.id)));

    if (existing && existing.season === season && existing.seasonForeignShortlistIds?.length === 100) {
        return existing;
    }

    const { shortlist } = buildSeason100ForeignShortlist(gameData.allPlayers, season, new Set());
    const aiProfiles: Record<string, FranchiseAiProfile> = {};
    gameData.teams.forEach(t => {
        aiProfiles[t.id] = buildFranchiseAiProfile(t, gameData.allPlayers, season);
    });

    const contractPrices = { ...(existing?.playerContractPrices || {}) };
    const playerWillingness: Record<string, PlayerWillingnessStatus> = { ...(existing?.playerWillingness || {}) };

    gameData.teams.forEach(team => {
        team.squad.forEach(p => {
            if (!contractPrices[p.id]) {
                contractPrices[p.id] = roundToFiveLakhs(p.contractPrice ?? getPlayerBasePrice(p));
            }
            if (!playerWillingness[p.id]) {
                playerWillingness[p.id] = computePlayerWillingness(p, team, contractPrices[p.id], season);
            }
        });
    });

    gameData.allPlayers.forEach(p => {
        if (!contractedIds.has(p.id) && !playerWillingness[p.id]) {
            playerWillingness[p.id] = 'Open to offers';
        }
    });

    const aiInterestSignals: AiTeamInterestSignal[] = [];
    const rumours: TransferRumour[] = [];

    gameData.teams
        .filter(t => t.id !== gameData.userTeamId)
        .forEach(aiTeam => {
            const prof = aiProfiles[aiTeam.id];
            const candidates = gameData.teams
                .filter(other => other.id !== aiTeam.id)
                .flatMap(other =>
                    other.squad
                        .filter(p => prof.preferredRoles.includes(p.role))
                        .map(p => ({ player: p, owner: other }))
                )
                .sort(
                    (a, b) =>
                        Math.max(b.player.battingSkill, b.player.secondarySkill) -
                        Math.max(a.player.battingSkill, a.player.secondarySkill)
                );

            const pick = candidates[0];
            if (pick) {
                aiInterestSignals.push({
                    id: uid('sig'),
                    teamId: aiTeam.id,
                    teamName: aiTeam.name,
                    targetPlayerId: pick.player.id,
                    ownerTeamId: pick.owner.id,
                    reason: prof.weaknesses[0] || `Scouting ${pick.player.role} depth`,
                    priority: Math.max(pick.player.battingSkill, pick.player.secondarySkill) >= 78 ? 'High' : 'Medium',
                });
                rumours.push({
                    id: uid('rum'),
                    season,
                    headline: `${aiTeam.name} monitoring ${pick.player.name}`,
                    detail: `Front-office scouts report ${aiTeam.name} (${prof.weaknesses[0] || 'squad upgrade'}) are preparing an approach for ${pick.owner.name}'s ${pick.player.name}.`,
                    involvedTeamIds: [aiTeam.id, pick.owner.id],
                    playerId: pick.player.id,
                    credibility: 'Talks Ongoing',
                    timestamp: nowStamp(),
                });
            }
        });

    const isMatchAlreadyStarted =
        Object.values(gameData.matchResults || {}).some(list => (list?.length || 0) > 0);

    return {
        season,
        preSeasonPhase: isMatchAlreadyStarted ? 'LOCKED' : 'PHASE_1_OPEN',
        deadlineSecondsRemaining: 180,
        deadlineRunning: false,
        seasonForeignShortlistIds: shortlist.map(p => p.id),
        interestedPlayerIds: existing?.interestedPlayerIds || [],
        aiProfiles,
        playerWillingness,
        playerContractPrices: contractPrices,
        offers: existing?.season === season ? existing.offers : [],
        transferBattles: existing?.season === season ? existing.transferBattles : [],
        completedTransfers: existing?.season === season ? existing.completedTransfers : [],
        rejectedOffers: existing?.season === season ? existing.rejectedOffers : [],
        transferHistory: existing?.transferHistory || [],
        rumours: rumours.slice(0, 14),
        bulletins: [
            {
                id: uid('bul'),
                season,
                tag: 'BREAKING',
                headline: `Season ${season} Pre-Season Transfer Window Open`,
                detail: `All franchises hold a PKR 200 Cr salary purse framework. 100-player foreign shortlist locked and direct free-agent signings active.`,
                timestamp: nowStamp(),
            },
        ],
        aiInterestSignals,
        firstMatchConfirmedBySeason: existing?.firstMatchConfirmedBySeason || {},
        preSemifinalExchangeDone: existing?.preSemifinalExchangeDone || {},
    };
};

export const getSeasonMatchesPlayedByPlayer = (gameData: GameData, playerId: string): number => {
    return gameData.seasonAppearances?.[playerId] || 0;
};

export const evaluatePlayerWillingnessForTransfer = (
    player: Player,
    willingness: PlayerWillingnessStatus,
    fromTeam: Team,
    toTeam: Team,
    cashOffered: number,
    playerContract: number
): { approved: boolean; reason: string } => {
    if (willingness === 'Unwilling to leave') {
        if (cashOffered >= Math.max(playerContract * 1.9, 14)) {
            return {
                approved: true,
                reason: `${player.name} initially wanted to stay, but the blockbuster financial package convinced him to sign.`,
            };
        }
        return {
            approved: false,
            reason: `${player.name} refused personal terms (${willingness}).`,
        };
    }

    if (willingness === 'Happy at current franchise') {
        const destinationDepth = fromTeam.squad.filter(p => p.role === player.role).length;
        const currentDepth = toTeam.squad.filter(p => p.role === player.role).length;
        if (destinationDepth > currentDepth + 1 && cashOffered < playerContract * 1.25) {
            return {
                approved: false,
                reason: `${player.name} is happy at ${toTeam.name} and declined moving into a crowded role.`,
            };
        }
    }

    if (willingness === 'Wants a better contract') {
        const market = getPlayerMarketPrice(player);
        if (cashOffered > 0 && cashOffered < market * 0.75) {
            return {
                approved: false,
                reason: `${player.name} wants a better contract valuation before agreeing to transfer.`,
            };
        }
    }

    return {
        approved: true,
        reason: `${player.name} (${willingness}) approved the move to ${fromTeam.name}.`,
    };
};

export interface PackageValidationResult {
    ok: boolean;
    error?: string;
}

export const validateTransferPackage = (
    gameData: GameData,
    fromTeamId: string,
    toTeamId: string,
    offeredPlayerIds: string[],
    requestedPlayerIds: string[],
    cashFromProposer: number,
    options: { isPreSemifinal?: boolean } = {}
): PackageValidationResult => {
    if (fromTeamId === toTeamId) return { ok: false, error: 'Cannot transfer players with the same franchise.' };
    if (offeredPlayerIds.length === 0 && requestedPlayerIds.length === 0) {
        return { ok: false, error: 'Select at least one player to transfer.' };
    }
    if (requestedPlayerIds.length === 0 && (offeredPlayerIds.length === 0 || cashFromProposer >= 0)) {
        return { ok: false, error: 'Select a target player from the partner franchise (or ask for cash in return).' };
    }

    const fromTeam = gameData.teams.find(t => t.id === fromTeamId);
    const toTeam = gameData.teams.find(t => t.id === toTeamId);
    if (!fromTeam || !toTeam) return { ok: false, error: 'Invalid franchise selection.' };

    const offeredSet = new Set(offeredPlayerIds);
    const requestedSet = new Set(requestedPlayerIds);
    if (offeredSet.size !== offeredPlayerIds.length || requestedSet.size !== requestedPlayerIds.length) {
        return { ok: false, error: 'Duplicate player detected in transfer package.' };
    }

    const offeredPlayers: Player[] = [];
    for (const id of offeredPlayerIds) {
        const p = fromTeam.squad.find(s => s.id === id);
        if (!p) return { ok: false, error: 'One of the offered players is no longer contracted to the offering franchise.' };
        if (options.isPreSemifinal && getSeasonMatchesPlayedByPlayer(gameData, id) > 0) {
            return { ok: false, error: `${p.name} has already played this season and is ineligible for the Pre-Semifinal Exchange.` };
        }
        offeredPlayers.push(p);
    }

    const requestedPlayers: Player[] = [];
    for (const id of requestedPlayerIds) {
        const p = toTeam.squad.find(s => s.id === id);
        if (!p) return { ok: false, error: 'Target player is no longer contracted to the selling franchise.' };
        if (options.isPreSemifinal && getSeasonMatchesPlayedByPlayer(gameData, id) > 0) {
            return { ok: false, error: `${p.name} has already played this season and is ineligible for the Pre-Semifinal Exchange.` };
        }
        requestedPlayers.push(p);
    }

    const fromNewPurse = roundCrores((fromTeam.purse ?? 0) - cashFromProposer);
    const toNewPurse = roundCrores((toTeam.purse ?? 0) + cashFromProposer);
    if (fromNewPurse < 0) {
        return { ok: false, error: `${fromTeam.name} lacks the PKR balance (${formatINR(fromTeam.purse)} available).` };
    }
    if (toNewPurse < 0) {
        return { ok: false, error: `${toTeam.name} lacks the PKR balance (${formatINR(toTeam.purse)} available).` };
    }

    const fromPostSquad = [
        ...fromTeam.squad.filter(p => !offeredSet.has(p.id)),
        ...requestedPlayers,
    ];
    const toPostSquad = [
        ...toTeam.squad.filter(p => !requestedSet.has(p.id)),
        ...offeredPlayers,
    ];

    const checkBounds = (teamName: string, squad: Player[]): string | null => {
        if (squad.length > FRANCHISE_MAX_SQUAD) {
            return `${teamName} would exceed maximum ${FRANCHISE_MAX_SQUAD} players (${squad.length}).`;
        }
        if (squad.length < 11) {
            return `${teamName} cannot drop below 11 contracted players (${squad.length}).`;
        }
        const foreign = squad.filter(p => p.isForeign).length;
        const national = squad.filter(p => !p.isForeign).length;
        const emerging = squad.filter(p => p.isEmerging).length;
        if (foreign > FRANCHISE_MAX_FOREIGN) {
            return `${teamName} would exceed ${FRANCHISE_MAX_FOREIGN} foreign player slots.`;
        }
        if (national > FRANCHISE_MAX_NATIONAL) {
            return `${teamName} would exceed ${FRANCHISE_MAX_NATIONAL} national player slots.`;
        }
        if (emerging > FRANCHISE_MAX_EMERGING) {
            return `${teamName} would exceed ${FRANCHISE_MAX_EMERGING} Emerging player slots.`;
        }
        return null;
    };

    const err1 = checkBounds(fromTeam.name, fromPostSquad);
    if (err1) return { ok: false, error: err1 };
    const err2 = checkBounds(toTeam.name, toPostSquad);
    if (err2) return { ok: false, error: err2 };

    // Global duplicate safety check across all teams
    const remainingOtherTeamIds = new Set(
        gameData.teams
            .filter(t => t.id !== fromTeamId && t.id !== toTeamId)
            .flatMap(t => t.squad.map(p => p.id))
    );
    for (const p of [...fromPostSquad, ...toPostSquad]) {
        if (remainingOtherTeamIds.has(p.id)) {
            return { ok: false, error: `Consistency check blocked duplicate registration of ${p.name}.` };
        }
    }

    return { ok: true };
};

export const signFreeAgentDirect = (
    gameData: GameData,
    teamId: string,
    playerId: string
): { updated: GameData; error?: string; price?: number } => {
    const market = ensureTransferMarketState(gameData);
    if (market.preSeasonPhase === 'LOCKED') {
        return { updated: gameData, error: 'Transfer window is currently locked.' };
    }

    const team = gameData.teams.find(t => t.id === teamId);
    const player = gameData.allPlayers.find(p => p.id === playerId);
    if (!team || !player) return { updated: gameData, error: 'Player or franchise not found.' };

    const contractedOwner = gameData.teams.find(t => t.squad.some(s => s.id === playerId));
    if (contractedOwner) {
        return {
            updated: gameData,
            error: `${player.name} is contracted to ${contractedOwner.name}. Direct free-agent discount pricing applies only to uncontracted free agents.`,
        };
    }

    if (player.isForeign && (isRestrictedNationFromDraft(player.nationality) || !isEligibleShortlistNation(player.nationality))) {
        return {
            updated: gameData,
            error: `${player.name} (${player.nationality}) is ineligible under league foreign player regulations.`,
        };
    }

    if (team.squad.length >= FRANCHISE_MAX_SQUAD) {
        return { updated: gameData, error: `${team.name} squad is already full (${team.squad.length}/${FRANCHISE_MAX_SQUAD}).` };
    }

    const foreignCount = team.squad.filter(p => p.isForeign).length;
    const nationalCount = team.squad.filter(p => !p.isForeign).length;
    const emergingCount = team.squad.filter(p => p.isEmerging).length;
    if (player.isForeign && foreignCount >= FRANCHISE_MAX_FOREIGN) {
        return { updated: gameData, error: `${team.name} has filled all ${FRANCHISE_MAX_FOREIGN} foreign slots.` };
    }
    if (!player.isForeign && nationalCount >= FRANCHISE_MAX_NATIONAL) {
        return { updated: gameData, error: `${team.name} has filled all ${FRANCHISE_MAX_NATIONAL} national slots.` };
    }
    if (player.isEmerging && emergingCount >= FRANCHISE_MAX_EMERGING) {
        return { updated: gameData, error: `${team.name} has already signed the maximum ${FRANCHISE_MAX_EMERGING} Emerging players.` };
    }

    const price = getDirectFreeAgentPrice(player);
    if ((team.purse ?? 0) < price) {
        return {
            updated: gameData,
            error: `Insufficient purse! ${player.name} costs ${formatINR(price)} while ${team.name} has ${formatINR(team.purse)}.`,
        };
    }

    const signedPlayer: Player = {
        ...player,
        teamName: team.name,
        contractPrice: price,
        marketValue: getPlayerMarketPrice(player),
    };

    const updatedTeams = gameData.teams.map(t =>
        t.id === team.id
            ? {
                  ...t,
                  purse: roundCrores((t.purse ?? 0) - price),
                  squad: [...t.squad, signedPlayer],
              }
            : t
    );

    const record: TransferHistoryRecord = {
        id: uid('tr'),
        season: gameData.currentSeason,
        phase: market.preSeasonPhase,
        dealType: 'FREE_AGENT',
        fromTeamId: team.id,
        fromTeamName: team.name,
        toTeamId: 'FREE_AGENCY',
        toTeamName: 'Free Agency',
        movedToFromTeamIds: [player.id],
        movedToFromTeamNames: [player.name],
        movedToToTeamIds: [],
        movedToToTeamNames: [],
        netCashFromProposer: price,
        headline: `${team.name} signed free agent ${player.name} for ${formatINR(price)}`,
        timestamp: nowStamp(),
    };

    const bulletin: TransferNewsBulletin = {
        id: uid('bul'),
        season: gameData.currentSeason,
        tag: market.preSeasonPhase === 'PHASE_3_DEADLINE_DAY' ? 'DEADLINE DRAMA' : 'OFFICIAL',
        headline: `OFFICIAL: ${team.name} snap up free agent ${player.name} (${formatINR(price)})`,
        detail: `${player.isForeign ? 'Foreign 8x discount' : 'National 20x discount'} signing completed directly without auction.`,
        timestamp: nowStamp(),
    };

    const newsItem: NewsArticle = {
        id: uid('news'),
        headline: bulletin.headline,
        date: new Date().toLocaleDateString(),
        excerpt: bulletin.detail,
        content: `${team.name} executed a direct free-agent signing for ${player.name} at ${formatINR(price)}, strengthening their ${player.role} unit while preserving ${formatINR(roundCrores(team.purse - price))} in their purse.`,
        type: 'transfer',
    };

    const updatedMarket: TransferMarketState = {
        ...market,
        playerContractPrices: { ...market.playerContractPrices, [player.id]: price },
        playerWillingness: { ...market.playerWillingness, [player.id]: 'Happy at current franchise' },
        completedTransfers: [record, ...market.completedTransfers],
        transferHistory: [record, ...market.transferHistory].slice(0, 150),
        bulletins: [bulletin, ...market.bulletins].slice(0, 60),
    };

    return {
        price,
        updated: {
            ...gameData,
            teams: updatedTeams,
            allPlayers: gameData.allPlayers.map(p => (p.id === player.id ? signedPlayer : p)),
            news: [newsItem, ...(gameData.news || [])].slice(0, 60),
            transferMarket: updatedMarket,
        },
    };
};

export const commitApprovedOffer = (
    gameData: GameData,
    offer: TransferOffer
): { updated: GameData; completed: boolean; message: string } => {
    const market = ensureTransferMarketState(gameData);
    const validation = validateTransferPackage(
        gameData,
        offer.fromTeamId,
        offer.toTeamId,
        offer.offeredPlayerIds,
        offer.requestedPlayerIds,
        offer.cashFromProposer,
        { isPreSemifinal: offer.isPreSemifinal }
    );

    if (!validation.ok) {
        const failedOffer: TransferOffer = {
            ...offer,
            status: 'REJECTED',
            rejectionReason: validation.error,
            updatedAt: nowStamp(),
            history: [
                ...offer.history,
                {
                    id: uid('neg'),
                    actorTeamId: offer.toTeamId,
                    actorTeamName: offer.toTeamName,
                    action: 'REJECT',
                    offeredPlayerIds: offer.offeredPlayerIds,
                    requestedPlayerIds: offer.requestedPlayerIds,
                    cashFromProposer: offer.cashFromProposer,
                    note: validation.error || 'Deal validation failed.',
                    timestamp: nowStamp(),
                },
            ],
        };
        return {
            completed: false,
            message: validation.error || 'Validation blocked deal.',
            updated: {
                ...gameData,
                transferMarket: {
                    ...market,
                    offers: market.offers.map(o => (o.id === offer.id ? failedOffer : o)),
                    rejectedOffers: [failedOffer, ...market.rejectedOffers],
                },
            },
        };
    }

    const fromTeam = gameData.teams.find(t => t.id === offer.fromTeamId)!;
    const toTeam = gameData.teams.find(t => t.id === offer.toTeamId)!;
    const offeredPlayers = offer.offeredPlayerIds.map(id => fromTeam.squad.find(p => p.id === id)!);
    const requestedPlayers = offer.requestedPlayerIds.map(id => toTeam.squad.find(p => p.id === id)!);

    // Check Player Interest & Willingness on primary moving players
    for (const rp of requestedPlayers) {
        const w = market.playerWillingness[rp.id] || 'Open to offers';
        const contract = market.playerContractPrices[rp.id] ?? getPlayerBasePrice(rp);
        const res = evaluatePlayerWillingnessForTransfer(rp, w, fromTeam, toTeam, offer.cashFromProposer, contract);
        if (!res.approved) {
            const blockedOffer: TransferOffer = {
                ...offer,
                status: 'PLAYER_BLOCKED',
                willingnessStatus: w,
                willingnessApproved: false,
                willingnessReason: res.reason,
                rejectionReason: res.reason,
                updatedAt: nowStamp(),
                history: [
                    ...offer.history,
                    {
                        id: uid('neg'),
                        actorTeamId: offer.toTeamId,
                        actorTeamName: rp.name,
                        action: 'PLAYER_DECISION',
                        offeredPlayerIds: offer.offeredPlayerIds,
                        requestedPlayerIds: offer.requestedPlayerIds,
                        cashFromProposer: offer.cashFromProposer,
                        note: res.reason,
                        timestamp: nowStamp(),
                    },
                ],
            };
            const bul: TransferNewsBulletin = {
                id: uid('bul'),
                season: gameData.currentSeason,
                tag: 'REJECTED',
                headline: `COLLAPSED: ${rp.name} blocks move from ${toTeam.name} to ${fromTeam.name}`,
                detail: res.reason,
                timestamp: nowStamp(),
                relatedOfferId: offer.id,
            };
            return {
                completed: false,
                message: res.reason,
                updated: {
                    ...gameData,
                    transferMarket: {
                        ...market,
                        offers: market.offers.map(o => (o.id === offer.id ? blockedOffer : o)),
                        rejectedOffers: [blockedOffer, ...market.rejectedOffers],
                        bulletins: [bul, ...market.bulletins].slice(0, 60),
                    },
                },
            };
        }
    }

    const offeredSet = new Set(offer.offeredPlayerIds);
    const requestedSet = new Set(offer.requestedPlayerIds);

    const movedToFrom = requestedPlayers.map(p => ({ ...p, teamName: fromTeam.name }));
    const movedToTo = offeredPlayers.map(p => ({ ...p, teamName: toTeam.name }));

    const nextContractPrices = { ...market.playerContractPrices };
    const nextWillingness = { ...market.playerWillingness };
    movedToFrom.forEach(p => {
        if (offer.cashFromProposer > 0 && movedToFrom.length === 1) {
            nextContractPrices[p.id] = Math.max(nextContractPrices[p.id] || getPlayerBasePrice(p), roundToFiveLakhs(offer.cashFromProposer));
        }
        nextWillingness[p.id] = 'Happy at current franchise';
    });
    movedToTo.forEach(p => {
        nextWillingness[p.id] = 'Open to offers';
    });

    const updatedTeams = gameData.teams.map(t => {
        if (t.id === fromTeam.id) {
            return {
                ...t,
                purse: roundCrores((t.purse ?? 0) - offer.cashFromProposer),
                squad: [...t.squad.filter(p => !offeredSet.has(p.id)), ...movedToFrom],
            };
        }
        if (t.id === toTeam.id) {
            return {
                ...t,
                purse: roundCrores((t.purse ?? 0) + offer.cashFromProposer),
                squad: [...t.squad.filter(p => !requestedSet.has(p.id)), ...movedToTo],
            };
        }
        return t;
    });

    // Ensure playingXIs stay valid after players leave
    const updatedPlayingXIs = { ...gameData.playingXIs };
    if (updatedPlayingXIs[fromTeam.id]) {
        const cleaned: typeof updatedPlayingXIs[string] = {};
        (Object.keys(updatedPlayingXIs[fromTeam.id]) as Format[]).forEach(fmt => {
            cleaned[fmt] = (updatedPlayingXIs[fromTeam.id][fmt] || []).filter(id => !offeredSet.has(id));
        });
        updatedPlayingXIs[fromTeam.id] = cleaned;
    }
    if (updatedPlayingXIs[toTeam.id]) {
        const cleaned: typeof updatedPlayingXIs[string] = {};
        (Object.keys(updatedPlayingXIs[toTeam.id]) as Format[]).forEach(fmt => {
            cleaned[fmt] = (updatedPlayingXIs[toTeam.id][fmt] || []).filter(id => !requestedSet.has(id));
        });
        updatedPlayingXIs[toTeam.id] = cleaned;
    }

    const dealSummaryParts: string[] = [];
    if (movedToFrom.length > 0) dealSummaryParts.push(`${fromTeam.name} acquire ${movedToFrom.map(p => p.name).join(', ')}`);
    if (movedToTo.length > 0) dealSummaryParts.push(`${toTeam.name} receive ${movedToTo.map(p => p.name).join(', ')}`);
    if (offer.cashFromProposer > 0) dealSummaryParts.push(`${formatINR(offer.cashFromProposer)} paid to ${toTeam.name}`);
    if (offer.cashFromProposer < 0) dealSummaryParts.push(`${formatINR(Math.abs(offer.cashFromProposer))} paid to ${fromTeam.name}`);
    const headline = `${fromTeam.name} & ${toTeam.name} complete ${offer.dealType.replace(/_/g, ' ').toLowerCase()}`;
    const detail = dealSummaryParts.join(' · ');

    const finalizedOffer: TransferOffer = {
        ...offer,
        status: 'ACCEPTED',
        willingnessApproved: true,
        updatedAt: nowStamp(),
        history: [
            ...offer.history,
            {
                id: uid('neg'),
                actorTeamId: toTeam.id,
                actorTeamName: toTeam.name,
                action: 'ACCEPT',
                offeredPlayerIds: offer.offeredPlayerIds,
                requestedPlayerIds: offer.requestedPlayerIds,
                cashFromProposer: offer.cashFromProposer,
                note: `Approved by both franchises. ${detail}`,
                timestamp: nowStamp(),
            },
        ],
    };

    // Resolve any active Transfer Battle involving the requested players, and mark competing offers rejected
    const competingRejected: TransferOffer[] = [];
    const nextOffers = market.offers.map(o => {
        if (o.id === offer.id) return finalizedOffer;
        const overlapsTarget =
            o.status === 'PENDING' || o.status === 'COUNTERED'
                ? o.requestedPlayerIds.some(id => requestedSet.has(id) || offeredSet.has(id)) ||
                  o.offeredPlayerIds.some(id => offeredSet.has(id) || requestedSet.has(id))
                : false;
        if (overlapsTarget) {
            const rej: TransferOffer = {
                ...o,
                status: 'REJECTED',
                rejectionReason: `Player finalized another transfer (${detail}).`,
                updatedAt: nowStamp(),
            };
            competingRejected.push(rej);
            return rej;
        }
        return o;
    });

    const nextBattles: TransferBattle[] = market.transferBattles.map(b => {
        if (b.status === 'ACTIVE' && (requestedSet.has(b.targetPlayerId) || b.competingOfferIds.includes(offer.id))) {
            return {
                ...b,
                status: 'RESOLVED',
                winnerOfferId: offer.id,
                winningSummary: `${fromTeam.name} won the race: ${detail}`,
            };
        }
        return b;
    });

    const historyRec: TransferHistoryRecord = {
        id: uid('th'),
        season: gameData.currentSeason,
        phase: offer.isPreSemifinal ? 'PRE_SEMIFINAL' : market.preSeasonPhase,
        dealType: offer.dealType,
        fromTeamId: fromTeam.id,
        fromTeamName: fromTeam.name,
        toTeamId: toTeam.id,
        toTeamName: toTeam.name,
        movedToFromTeamIds: movedToFrom.map(p => p.id),
        movedToFromTeamNames: movedToFrom.map(p => p.name),
        movedToToTeamIds: movedToTo.map(p => p.id),
        movedToToTeamNames: movedToTo.map(p => p.name),
        netCashFromProposer: offer.cashFromProposer,
        headline,
        timestamp: nowStamp(),
        isPreSemifinal: offer.isPreSemifinal,
    };

    const bulTag: TransferNewsBulletin['tag'] =
        offer.isPreSemifinal || market.preSeasonPhase === 'PHASE_3_DEADLINE_DAY' ? 'DEADLINE DRAMA' : 'OFFICIAL';

    const bulletin: TransferNewsBulletin = {
        id: uid('bul'),
        season: gameData.currentSeason,
        tag: bulTag,
        headline: `${bulTag}: ${fromTeam.name} & ${toTeam.name} seal deal for ${movedToFrom.map(p => p.name).join(', ')}`,
        detail,
        timestamp: nowStamp(),
        relatedOfferId: offer.id,
    };

    const newsItem: NewsArticle = {
        id: uid('news'),
        headline: bulletin.headline,
        date: new Date().toLocaleDateString(),
        excerpt: detail,
        content: `${fromTeam.name} and ${toTeam.name} officially registered their agreement with the League Transfer Registry. ${detail}. Updated purses: ${fromTeam.name} ${formatINR(fromTeam.purse - offer.cashFromProposer)} | ${toTeam.name} ${formatINR(toTeam.purse + offer.cashFromProposer)}.`,
        type: 'transfer',
    };

    const movedPlayerMap = new Map([...movedToFrom, ...movedToTo].map(p => [p.id, p]));
    const updatedAllPlayers = gameData.allPlayers.map(p => movedPlayerMap.get(p.id) || p);

    const updatedMarket: TransferMarketState = {
        ...market,
        playerContractPrices: nextContractPrices,
        playerWillingness: nextWillingness,
        offers: nextOffers,
        transferBattles: nextBattles,
        completedTransfers: [historyRec, ...market.completedTransfers],
        rejectedOffers: [...competingRejected, ...market.rejectedOffers],
        transferHistory: [historyRec, ...market.transferHistory].slice(0, 150),
        bulletins: [bulletin, ...market.bulletins].slice(0, 60),
    };

    return {
        completed: true,
        message: detail,
        updated: {
            ...gameData,
            teams: updatedTeams,
            allPlayers: updatedAllPlayers,
            playingXIs: updatedPlayingXIs,
            news: [newsItem, ...(gameData.news || [])].slice(0, 60),
            transferMarket: updatedMarket,
        },
    };
};

/**
 * Evaluates a proposal from the perspective of an AI receiving club:
 * returns ACCEPT, REJECT, or COUNTER (requesting specific player, multiple players, more cash, or player+cash).
 */
export const evaluateOfferByAiTeam = (
    gameData: GameData,
    offer: TransferOffer
): {
    decision: 'ACCEPT' | 'REJECT' | 'COUNTER';
    reason: string;
    counterSpec?: {
        offeredPlayerIds: string[]; // from proposer
        requestedPlayerIds: string[]; // from AI
        cashFromProposer: number;
    };
} => {
    const market = ensureTransferMarketState(gameData);
    const proposer = gameData.teams.find(t => t.id === offer.fromTeamId)!;
    const receiverAi = gameData.teams.find(t => t.id === offer.toTeamId)!;
    const profile = market.aiProfiles[receiverAi.id] || buildFranchiseAiProfile(receiverAi, gameData.allPlayers, gameData.currentSeason);

    const requestedPlayers = offer.requestedPlayerIds
        .map(id => receiverAi.squad.find(p => p.id === id))
        .filter(Boolean) as Player[];
    const offeredPlayers = offer.offeredPlayerIds
        .map(id => proposer.squad.find(p => p.id === id))
        .filter(Boolean) as Player[];

    const touchesUntouchable = requestedPlayers.some(p => profile.untouchableIds.includes(p.id));
    const outgoingValue = requestedPlayers.reduce(
        (sum, p) => sum + getDynamicPlayerValuation(p, profile, receiverAi),
        0
    );
    const incomingPlayersValue = offeredPlayers.reduce((sum, p) => {
        let base = getDynamicPlayerValuation(p, profile, receiverAi);
        if (profile.preferredRoles.includes(p.role)) base *= 1.16;
        return sum + base;
    }, 0);

    const totalIncomingValue = incomingPlayersValue + offer.cashFromProposer;
    const requiredThreshold = touchesUntouchable ? outgoingValue * 1.42 : outgoingValue * 1.08;

    // Immediate strong acceptance if deal exceeds AI's threshold & squad balance holds
    if (totalIncomingValue >= requiredThreshold * 1.05 && (!touchesUntouchable || totalIncomingValue >= outgoingValue * 1.48)) {
        return {
            decision: 'ACCEPT',
            reason: `${receiverAi.name} board approved the valuation (${formatINR(totalIncomingValue)} package for ${requestedPlayers.map(p => p.name).join(', ')}).`,
        };
    }

    // Outright rejection if untouchable without massive offer or drastically below value
    if (touchesUntouchable && totalIncomingValue < outgoingValue * 1.15) {
        return {
            decision: 'REJECT',
            reason: `${receiverAi.name} refused to part with franchise cornerstone ${requestedPlayers.map(p => p.name).join(', ')} at this valuation.`,
        };
    }

    if (totalIncomingValue < outgoingValue * 0.65) {
        return {
            decision: 'REJECT',
            reason: `${receiverAi.name} rejected the bid as significantly below their ${formatINR(outgoingValue)} internal valuation.`,
        };
    }

    // Construct intelligent Counteroffer: player, multi-player, additional cash, or player+cash
    const gap = Math.max(1.5, roundToFiveLakhs(requiredThreshold - totalIncomingValue));
    const availableSwapCandidates = proposer.squad
        .filter(p => !offer.offeredPlayerIds.includes(p.id))
        .filter(p => !offer.isPreSemifinal || getSeasonMatchesPlayedByPlayer(gameData, p.id) === 0)
        .filter(p => profile.preferredRoles.includes(p.role) || Math.max(p.battingSkill, p.secondarySkill) >= 70)
        .sort(
            (a, b) =>
                getDynamicPlayerValuation(b, profile, receiverAi) -
                getDynamicPlayerValuation(a, profile, receiverAi)
        );

    const preferredExtra = availableSwapCandidates.find(p => {
        const sim = validateTransferPackage(
            gameData,
            proposer.id,
            receiverAi.id,
            [...offer.offeredPlayerIds, p.id],
            offer.requestedPlayerIds,
            offer.cashFromProposer,
            { isPreSemifinal: offer.isPreSemifinal }
        );
        return sim.ok;
    });

    const singleUpgrade = offeredPlayers.length <= 1 ? availableSwapCandidates.find(p => {
        const sim = validateTransferPackage(
            gameData,
            proposer.id,
            receiverAi.id,
            [p.id],
            offer.requestedPlayerIds,
            offer.cashFromProposer,
            { isPreSemifinal: offer.isPreSemifinal }
        );
        return sim.ok && getDynamicPlayerValuation(p, profile, receiverAi) > incomingPlayersValue;
    }) : undefined;

    if (preferredExtra && (offer.offeredPlayerIds.length === 0 || Math.random() < 0.45)) {
        const extraCash = offer.cashFromProposer > 0 ? roundToFiveLakhs(offer.cashFromProposer * 0.7) : 0;
        const sim = validateTransferPackage(
            gameData,
            proposer.id,
            receiverAi.id,
            [...offer.offeredPlayerIds, preferredExtra.id],
            offer.requestedPlayerIds,
            extraCash,
            { isPreSemifinal: offer.isPreSemifinal }
        );
        if (sim.ok) {
            return {
                decision: 'COUNTER',
                reason: `${receiverAi.name} countered: include ${preferredExtra.name}${extraCash > 0 ? ` plus ${formatINR(extraCash)}` : ''} in the package.`,
                counterSpec: {
                    offeredPlayerIds: [...offer.offeredPlayerIds, preferredExtra.id],
                    requestedPlayerIds: offer.requestedPlayerIds,
                    cashFromProposer: extraCash,
                },
            };
        }
    }

    if (singleUpgrade && Math.random() < 0.5) {
        const addCash = roundToFiveLakhs(Math.max(0, requiredThreshold - getDynamicPlayerValuation(singleUpgrade, profile, receiverAi)));
        const cappedCash = Math.min(addCash, Math.max(0, proposer.purse - 1));
        const sim = validateTransferPackage(
            gameData,
            proposer.id,
            receiverAi.id,
            [singleUpgrade.id],
            offer.requestedPlayerIds,
            cappedCash,
            { isPreSemifinal: offer.isPreSemifinal }
        );
        if (sim.ok) {
            return {
                decision: 'COUNTER',
                reason: `${receiverAi.name} countered: send ${singleUpgrade.name}${cappedCash > 0 ? ` + ${formatINR(cappedCash)}` : ''} instead.`,
                counterSpec: {
                    offeredPlayerIds: [singleUpgrade.id],
                    requestedPlayerIds: offer.requestedPlayerIds,
                    cashFromProposer: cappedCash,
                },
            };
        }
    }

    // Request additional money top-up
    const demandedCash = roundToFiveLakhs(offer.cashFromProposer + gap);
    const cashSim = validateTransferPackage(
        gameData,
        proposer.id,
        receiverAi.id,
        offer.offeredPlayerIds,
        offer.requestedPlayerIds,
        demandedCash,
        { isPreSemifinal: offer.isPreSemifinal }
    );
    if (cashSim.ok) {
        return {
            decision: 'COUNTER',
            reason: `${receiverAi.name} countered: increase cash payment to ${formatINR(demandedCash)}.`,
            counterSpec: {
                offeredPlayerIds: offer.offeredPlayerIds,
                requestedPlayerIds: offer.requestedPlayerIds,
                cashFromProposer: demandedCash,
            },
        };
    }

    return {
        decision: 'REJECT',
        reason: `${receiverAi.name} could not find a compliant squad/purse structure matching their valuation.`,
    };
};

export const submitTransferOffer = (
    gameData: GameData,
    input: {
        fromTeamId: string;
        toTeamId: string;
        offeredPlayerIds: string[];
        requestedPlayerIds: string[];
        cashFromProposer: number;
        isPreSemifinal?: boolean;
        existingOfferId?: string;
    }
): { updated: GameData; offer?: TransferOffer; feedback: string; accepted?: boolean } => {
    const market = ensureTransferMarketState(gameData);
    const validation = validateTransferPackage(
        gameData,
        input.fromTeamId,
        input.toTeamId,
        input.offeredPlayerIds,
        input.requestedPlayerIds,
        input.cashFromProposer,
        { isPreSemifinal: input.isPreSemifinal }
    );

    if (!validation.ok) {
        return { updated: gameData, feedback: validation.error || 'Offer violates transfer rules.' };
    }

    const fromTeam = gameData.teams.find(t => t.id === input.fromTeamId)!;
    const toTeam = gameData.teams.find(t => t.id === input.toTeamId)!;
    const dealType = determineDealType(
        input.offeredPlayerIds.length,
        input.requestedPlayerIds.length,
        input.cashFromProposer
    );
    const reqNames = input.requestedPlayerIds
        .map(id => toTeam.squad.find(p => p.id === id)?.name || 'Player')
        .join(', ');
    const offNames = input.offeredPlayerIds
        .map(id => fromTeam.squad.find(p => p.id === id)?.name || 'Player')
        .join(', ');

    const offerId = input.existingOfferId || uid('off');
    const priorOffer = input.existingOfferId ? market.offers.find(o => o.id === input.existingOfferId) : undefined;

    const note = `${fromTeam.name} proposed ${offNames ? `${offNames}` : 'cash'}${
        input.cashFromProposer > 0 ? ` + ${formatINR(input.cashFromProposer)}` : ''
    } for ${reqNames}.`;

    let offer: TransferOffer = {
        id: offerId,
        season: gameData.currentSeason,
        phase: market.preSeasonPhase,
        dealType,
        fromTeamId: fromTeam.id,
        fromTeamName: fromTeam.name,
        toTeamId: toTeam.id,
        toTeamName: toTeam.name,
        offeredPlayerIds: input.offeredPlayerIds,
        requestedPlayerIds: input.requestedPlayerIds,
        cashFromProposer: roundToFiveLakhs(input.cashFromProposer),
        status: 'PENDING',
        isPreSemifinal: input.isPreSemifinal,
        history: [
            ...(priorOffer?.history || []),
            {
                id: uid('neg'),
                actorTeamId: fromTeam.id,
                actorTeamName: fromTeam.name,
                action: priorOffer ? 'COUNTER' : 'OFFER',
                offeredPlayerIds: input.offeredPlayerIds,
                requestedPlayerIds: input.requestedPlayerIds,
                cashFromProposer: roundToFiveLakhs(input.cashFromProposer),
                note,
                timestamp: nowStamp(),
            },
        ],
        createdAt: priorOffer?.createdAt || nowStamp(),
        updatedAt: nowStamp(),
    };

    let nextMarket = { ...market };

    // Detect/register Transfer Battle if multiple teams target the same player
    const primaryTargetId = input.requestedPlayerIds[0];
    const competing = nextMarket.offers.filter(
        o =>
            o.id !== offer.id &&
            (o.status === 'PENDING' || o.status === 'COUNTERED') &&
            o.requestedPlayerIds.includes(primaryTargetId) &&
            o.fromTeamId !== fromTeam.id
    );

    let nextBattles: TransferBattle[] = [...nextMarket.transferBattles];
    let nextBulletins: TransferNewsBulletin[] = [...nextMarket.bulletins];
    const targetPlayerObj = toTeam.squad.find(p => p.id === primaryTargetId);

    if (competing.length > 0 && targetPlayerObj) {
        const existingBattle = nextBattles.find(
            b => b.status === 'ACTIVE' && b.targetPlayerId === primaryTargetId
        );
        if (existingBattle) {
            const ids = Array.from(new Set([...existingBattle.competingOfferIds, offer.id]));
            offer.battleId = existingBattle.id;
            nextBattles = nextBattles.map(b =>
                b.id === existingBattle.id ? { ...b, competingOfferIds: ids } : b
            );
        } else {
            const battleId = uid('bat');
            offer.battleId = battleId;
            const newBattle: TransferBattle = {
                id: battleId,
                season: gameData.currentSeason,
                targetPlayerId: primaryTargetId,
                targetPlayerName: targetPlayerObj.name,
                ownerTeamId: toTeam.id,
                ownerTeamName: toTeam.name,
                competingOfferIds: [...competing.map(c => c.id), offer.id],
                status: 'ACTIVE',
            };
            nextBattles = [newBattle, ...nextBattles];
            nextBulletins = [
                {
                    id: uid('bul'),
                    season: gameData.currentSeason,
                    tag: 'TRANSFER BATTLE' as const,
                    headline: `TRANSFER BATTLE: ${competing.length + 1} franchises competing for ${targetPlayerObj.name}`,
                    detail: `${fromTeam.name} joined rivals chasing ${toTeam.name}'s ${targetPlayerObj.name}.`,
                    timestamp: nowStamp(),
                    relatedOfferId: offer.id,
                },
                ...nextBulletins,
            ].slice(0, 60);
        }
    } else if (!priorOffer && targetPlayerObj) {
        nextBulletins = [
            {
                id: uid('bul'),
                season: gameData.currentSeason,
                tag: 'BREAKING' as const,
                headline: `BREAKING: ${fromTeam.name} approach ${toTeam.name} for ${targetPlayerObj.name}`,
                detail: note,
                timestamp: nowStamp(),
                relatedOfferId: offer.id,
            },
            ...nextBulletins,
        ].slice(0, 60);
    }

    const baseOffers = priorOffer
        ? nextMarket.offers.map(o => (o.id === offer.id ? offer : o))
        : [offer, ...nextMarket.offers];

    let workingData: GameData = {
        ...gameData,
        transferMarket: {
            ...nextMarket,
            offers: baseOffers,
            transferBattles: nextBattles,
            bulletins: nextBulletins,
        },
    };

    // If receiving club is AI-controlled, evaluate immediately!
    if (toTeam.id !== gameData.userTeamId) {
        const evalRes = evaluateOfferByAiTeam(workingData, offer);
        if (evalRes.decision === 'ACCEPT') {
            const committed = commitApprovedOffer(workingData, offer);
            return {
                updated: committed.updated,
                offer,
                accepted: committed.completed,
                feedback: committed.message,
            };
        }

        if (evalRes.decision === 'COUNTER' && evalRes.counterSpec) {
            const counteredOffer: TransferOffer = {
                ...offer,
                status: 'COUNTERED',
                isCounter: true,
                counterByTeamId: toTeam.id,
                offeredPlayerIds: evalRes.counterSpec.offeredPlayerIds,
                requestedPlayerIds: evalRes.counterSpec.requestedPlayerIds,
                cashFromProposer: evalRes.counterSpec.cashFromProposer,
                dealType: determineDealType(
                    evalRes.counterSpec.offeredPlayerIds.length,
                    evalRes.counterSpec.requestedPlayerIds.length,
                    evalRes.counterSpec.cashFromProposer
                ),
                updatedAt: nowStamp(),
                history: [
                    ...offer.history,
                    {
                        id: uid('neg'),
                        actorTeamId: toTeam.id,
                        actorTeamName: toTeam.name,
                        action: 'COUNTER',
                        offeredPlayerIds: evalRes.counterSpec.offeredPlayerIds,
                        requestedPlayerIds: evalRes.counterSpec.requestedPlayerIds,
                        cashFromProposer: evalRes.counterSpec.cashFromProposer,
                        note: evalRes.reason,
                        timestamp: nowStamp(),
                    },
                ],
            };
            const curM = ensureTransferMarketState(workingData);
            return {
                updated: {
                    ...workingData,
                    transferMarket: {
                        ...curM,
                        offers: curM.offers.map(o => (o.id === offer.id ? counteredOffer : o)),
                    },
                },
                offer: counteredOffer,
                accepted: false,
                feedback: evalRes.reason,
            };
        }

        const rejectedOffer: TransferOffer = {
            ...offer,
            status: 'REJECTED',
            rejectionReason: evalRes.reason,
            updatedAt: nowStamp(),
            history: [
                ...offer.history,
                {
                    id: uid('neg'),
                    actorTeamId: toTeam.id,
                    actorTeamName: toTeam.name,
                    action: 'REJECT',
                    offeredPlayerIds: offer.offeredPlayerIds,
                    requestedPlayerIds: offer.requestedPlayerIds,
                    cashFromProposer: offer.cashFromProposer,
                    note: evalRes.reason,
                    timestamp: nowStamp(),
                },
            ],
        };
        const curM = ensureTransferMarketState(workingData);
        const rejBul: TransferNewsBulletin = {
            id: uid('bul'),
            season: gameData.currentSeason,
            tag: 'REJECTED',
            headline: `REJECTED: ${toTeam.name} turn down ${fromTeam.name}'s offer for ${reqNames}`,
            detail: evalRes.reason,
            timestamp: nowStamp(),
            relatedOfferId: offer.id,
        };
        return {
            updated: {
                ...workingData,
                transferMarket: {
                    ...curM,
                    offers: curM.offers.map(o => (o.id === offer.id ? rejectedOffer : o)),
                    rejectedOffers: [rejectedOffer, ...curM.rejectedOffers],
                    bulletins: [rejBul, ...curM.bulletins].slice(0, 60),
                },
            },
            offer: rejectedOffer,
            accepted: false,
            feedback: evalRes.reason,
        };
    }

    return {
        updated: workingData,
        offer,
        feedback: `Offer sent to ${toTeam.name}.`,
    };
};

export const acceptOfferByUser = (
    gameData: GameData,
    offerId: string
): { updated: GameData; completed: boolean; message: string } => {
    const market = ensureTransferMarketState(gameData);
    const offer = market.offers.find(o => o.id === offerId);
    if (!offer) return { updated: gameData, completed: false, message: 'Offer not found.' };
    return commitApprovedOffer(gameData, offer);
};

export const rejectOfferByUser = (gameData: GameData, offerId: string, reason = 'Declined by franchise management.'): GameData => {
    const market = ensureTransferMarketState(gameData);
    const offer = market.offers.find(o => o.id === offerId);
    if (!offer) return gameData;

    const rejected: TransferOffer = {
        ...offer,
        status: 'REJECTED',
        rejectionReason: reason,
        updatedAt: nowStamp(),
        history: [
            ...offer.history,
            {
                id: uid('neg'),
                actorTeamId: gameData.userTeamId,
                actorTeamName: gameData.teams.find(t => t.id === gameData.userTeamId)?.name || 'User Franchise',
                action: 'REJECT',
                offeredPlayerIds: offer.offeredPlayerIds,
                requestedPlayerIds: offer.requestedPlayerIds,
                cashFromProposer: offer.cashFromProposer,
                note: reason,
                timestamp: nowStamp(),
            },
        ],
    };

    const bul: TransferNewsBulletin = {
        id: uid('bul'),
        season: gameData.currentSeason,
        tag: 'REJECTED',
        headline: `REJECTED: ${rejected.toTeamName} declined ${rejected.fromTeamName}'s offer`,
        detail: reason,
        timestamp: nowStamp(),
        relatedOfferId: rejected.id,
    };

    return {
        ...gameData,
        transferMarket: {
            ...market,
            offers: market.offers.map(o => (o.id === offerId ? rejected : o)),
            rejectedOffers: [rejected, ...market.rejectedOffers],
            bulletins: [bul, ...market.bulletins].slice(0, 60),
        },
    };
};

/**
 * Simulates dynamic AI market activity:
 * - AI-to-User offers (cash, swap, player+cash, multi-player)
 * - Multi-team Transfer Battles competing for stars
 * - AI-to-AI completed deals & surprise Deadline Day coups
 * - Free-agent discount acquisitions
 * - Live rumours & factual news bulletins
 */
export const runAiTransferMarketTick = (
    gameData: GameData,
    intensity: 'OPENING' | 'BATTLES' | 'DEADLINE_SURGE' = 'BATTLES'
): GameData => {
    const ensured = ensureFranchisePursesAndContracts(gameData.teams);
    let working: GameData = {
        ...gameData,
        teams: ensured.teams,
    };
    let market = ensureTransferMarketState(working);
    if (market.preSeasonPhase === 'LOCKED') return working;

    const aiTeams = working.teams.filter(t => t.id !== working.userTeamId);
    const contractedSet = new Set(working.teams.flatMap(t => t.squad.map(p => p.id)));

    // 1. Fill incomplete AI squads reliably (teams below FRANCHISE_MIN_SQUAD always sign; others opportunistically)
    const freeAgents = working.allPlayers
        .filter(
            p =>
                !contractedSet.has(p.id) &&
                (!p.isForeign || (isEligibleShortlistNation(p.nationality) && !isRestrictedNationFromDraft(p.nationality)))
        )
        .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill));

    aiTeams.forEach(ai => {
        let curTeam = working.teams.find(t => t.id === ai.id)!;
        const mustFill = curTeam.squad.length < FRANCHISE_MIN_SQUAD;
        const targetCap = mustFill ? Math.min(FRANCHISE_MAX_SQUAD, FRANCHISE_MIN_SQUAD) : (Math.random() < 0.65 ? curTeam.squad.length + 1 : curTeam.squad.length);
        let safety = 0;

        while (curTeam.squad.length < targetCap && curTeam.squad.length < FRANCHISE_MAX_SQUAD && safety < 12) {
            safety++;
            const fCount = curTeam.squad.filter(s => s.isForeign).length;
            const nCount = curTeam.squad.filter(s => !s.isForeign).length;
            const eCount = curTeam.squad.filter(s => s.isEmerging).length;

            // Pick best fitting free agent; drop skill floor when squad is short-handed
            const fit = freeAgents.find(fa => {
                if (contractedSet.has(fa.id)) return false;
                if (fa.isForeign && fCount >= FRANCHISE_MAX_FOREIGN) return false;
                if (!fa.isForeign && nCount >= FRANCHISE_MAX_NATIONAL) return false;
                if (fa.isEmerging && eCount >= FRANCHISE_MAX_EMERGING) return false;
                const price = getDirectFreeAgentPrice(fa);
                if (curTeam.purse < price) return false;
                return mustFill ? true : Math.max(fa.battingSkill, fa.secondarySkill) >= 56;
            }) || (mustFill ? freeAgents.find(fa => {
                if (contractedSet.has(fa.id)) return false;
                if (fa.isForeign && fCount >= FRANCHISE_MAX_FOREIGN) return false;
                if (!fa.isForeign && nCount >= FRANCHISE_MAX_NATIONAL) return false;
                if (fa.isEmerging && eCount >= FRANCHISE_MAX_EMERGING) return false;
                return true;
            }) : undefined);

            if (!fit) break;
            const signed = signFreeAgentDirect(working, curTeam.id, fit.id);
            if (!signed.error) {
                working = signed.updated;
                contractedSet.add(fit.id);
            } else if (mustFill) {
                // Emergency low-purse fill so AI never enters a season short-handed
                const fallbackPrice = Math.min(curTeam.purse, getDirectFreeAgentPrice(fit));
                const acquired: Player = { ...fit, teamName: curTeam.name, contractPrice: roundToFiveLakhs(Math.max(0.1, fallbackPrice)) };
                working = {
                    ...working,
                    teams: working.teams.map(t =>
                        t.id === curTeam.id
                            ? {
                                  ...t,
                                  purse: roundCrores(Math.max(0, t.purse - fallbackPrice)),
                                  squad: [...t.squad, acquired],
                              }
                            : t
                    ),
                };
                contractedSet.add(fit.id);
            } else {
                break;
            }
            curTeam = working.teams.find(t => t.id === ai.id)!;
        }
    });

    market = ensureTransferMarketState(working);

    // 2. Spawn a live Multi-Team Transfer Battle on a standout player if few active battles exist
    const activeBattles = market.transferBattles.filter(b => b.status === 'ACTIVE');
    if (activeBattles.length < 2 && aiTeams.length >= 3) {
        const starPool = working.teams
            .flatMap(owner =>
                owner.squad
                    .filter(p => Math.max(p.battingSkill, p.secondarySkill) >= 77)
                    .map(p => ({ player: p, owner }))
            )
            .sort(() => Math.random() - 0.5);

        const targetEntry = starPool[0];
        if (targetEntry) {
            const bidders = aiTeams
                .filter(t => t.id !== targetEntry.owner.id && t.id !== working.userTeamId)
                .sort(() => Math.random() - 0.5)
                .slice(0, 3);

            if (bidders.length >= 2) {
                const createdOfferIds: string[] = [];
                const battleId = uid('bat');

                bidders.forEach((bidder, idx) => {
                    const freshBidder = working.teams.find(t => t.id === bidder.id)!;
                    const freshOwner = working.teams.find(t => t.id === targetEntry.owner.id)!;
                    const tradeCandidates = freshBidder.squad
                        .filter(p => p.isForeign === targetEntry.player.isForeign || freshOwner.squad.length < FRANCHISE_MAX_SQUAD)
                        .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill));

                    let offeredIds: string[] = [];
                    let cash = 0;

                    if (idx === 0 && tradeCandidates[0]) {
                        offeredIds = [tradeCandidates[0].id];
                        cash = Math.min(roundToFiveLakhs(4), Math.max(0, freshBidder.purse - 2));
                    } else if (idx === 1 && tradeCandidates.length >= 2 && tradeCandidates[0].isForeign === targetEntry.player.isForeign && tradeCandidates[1].isForeign === false && freshOwner.squad.length + 1 <= FRANCHISE_MAX_SQUAD) {
                        offeredIds = [tradeCandidates[0].id, tradeCandidates[1].id];
                        cash = 0;
                    } else {
                        cash = Math.min(roundToFiveLakhs(14 + Math.random() * 6), Math.max(0, freshBidder.purse - 2));
                        if (freshOwner.squad.length >= FRANCHISE_MAX_SQUAD && tradeCandidates[0]) {
                            offeredIds = [tradeCandidates[0].id];
                            cash = Math.min(roundToFiveLakhs(5), Math.max(0, freshBidder.purse - 2));
                        }
                    }

                    const check = validateTransferPackage(
                        working,
                        freshBidder.id,
                        freshOwner.id,
                        offeredIds,
                        [targetEntry.player.id],
                        cash
                    );
                    if (check.ok) {
                        const off: TransferOffer = {
                            id: uid('off'),
                            season: working.currentSeason,
                            phase: market.preSeasonPhase,
                            dealType: determineDealType(offeredIds.length, 1, cash),
                            fromTeamId: freshBidder.id,
                            fromTeamName: freshBidder.name,
                            toTeamId: freshOwner.id,
                            toTeamName: freshOwner.name,
                            offeredPlayerIds: offeredIds,
                            requestedPlayerIds: [targetEntry.player.id],
                            cashFromProposer: cash,
                            status: 'PENDING',
                            battleId,
                            history: [
                                {
                                    id: uid('neg'),
                                    actorTeamId: freshBidder.id,
                                    actorTeamName: freshBidder.name,
                                    action: 'OFFER',
                                    offeredPlayerIds: offeredIds,
                                    requestedPlayerIds: [targetEntry.player.id],
                                    cashFromProposer: cash,
                                    note: `Competing bid submitted in multi-team battle for ${targetEntry.player.name}.`,
                                    timestamp: nowStamp(),
                                },
                            ],
                            createdAt: nowStamp(),
                            updatedAt: nowStamp(),
                        };
                        createdOfferIds.push(off.id);
                        market = {
                            ...market,
                            offers: [off, ...market.offers],
                        };
                    }
                });

                if (createdOfferIds.length >= 2) {
                    const battle: TransferBattle = {
                        id: battleId,
                        season: working.currentSeason,
                        targetPlayerId: targetEntry.player.id,
                        targetPlayerName: targetEntry.player.name,
                        ownerTeamId: targetEntry.owner.id,
                        ownerTeamName: targetEntry.owner.name,
                        competingOfferIds: createdOfferIds,
                        status: 'ACTIVE',
                    };
                    const bul: TransferNewsBulletin = {
                        id: uid('bul'),
                        season: working.currentSeason,
                        tag: 'TRANSFER BATTLE',
                        headline: `TRANSFER BATTLE: ${createdOfferIds.length} franchises chasing ${targetEntry.player.name}`,
                        detail: `${targetEntry.owner.name} reviewing competing swap & cash bids from rival clubs.`,
                        timestamp: nowStamp(),
                    };
                    market = {
                        ...market,
                        transferBattles: [battle, ...market.transferBattles],
                        bulletins: [bul, ...market.bulletins].slice(0, 60),
                    };
                    working = { ...working, transferMarket: market };
                }
            }
        }
    }

    // 3. Resolve an AI-owned Transfer Battle holistically (not blindly highest cash!)
    const aiOwnedBattle = market.transferBattles.find(
        b => b.status === 'ACTIVE' && b.ownerTeamId !== working.userTeamId
    );
    if (aiOwnedBattle && Math.random() < (intensity === 'DEADLINE_SURGE' ? 0.85 : 0.55)) {
        const ownerTeam = working.teams.find(t => t.id === aiOwnedBattle.ownerTeamId);
        const ownerProfile = ownerTeam ? market.aiProfiles[ownerTeam.id] : undefined;
        const candidateOffers = market.offers.filter(
            o => aiOwnedBattle.competingOfferIds.includes(o.id) && (o.status === 'PENDING' || o.status === 'COUNTERED')
        );

        if (ownerTeam && ownerProfile && candidateOffers.length > 0) {
            const scored = candidateOffers
                .map(off => {
                    const proposer = working.teams.find(t => t.id === off.fromTeamId);
                    const playerScore = off.offeredPlayerIds.reduce((s, pid) => {
                        const pl = proposer?.squad.find(x => x.id === pid);
                        if (!pl) return s;
                        let val = getDynamicPlayerValuation(pl, ownerProfile, ownerTeam);
                        if (ownerProfile.preferredRoles.includes(pl.role)) val *= 1.25;
                        return s + val;
                    }, 0);
                    const cashWeight = ownerProfile.financialPriority === 'CONSERVATIVE' ? 1.15 : 0.92;
                    return { off, totalScore: playerScore + off.cashFromProposer * cashWeight };
                })
                .sort((a, b) => b.totalScore - a.totalScore);

            const best = scored[0];
            if (best && Math.random() < 0.72) {
                const res = commitApprovedOffer(working, best.off);
                working = res.updated;
                market = ensureTransferMarketState(working);
            }
        }
    }

    // 4. Generate 1 AI-to-User Incoming Offer if user has fewer than 3 pending incoming offers
    const userTeam = working.teams.find(t => t.id === working.userTeamId);
    const pendingUserIncoming = market.offers.filter(
        o => o.toTeamId === working.userTeamId && (o.status === 'PENDING' || o.status === 'COUNTERED')
    );

    if (userTeam && pendingUserIncoming.length < 3 && aiTeams.length > 0) {
        const buyer = aiTeams[Math.floor(Math.random() * aiTeams.length)];
        const buyerProfile = market.aiProfiles[buyer.id];
        const target = [...userTeam.squad]
            .filter(p => buyerProfile?.preferredRoles.includes(p.role) || Math.max(p.battingSkill, p.secondarySkill) >= 72)
            .sort(() => Math.random() - 0.5)[0] || userTeam.squad[0];

        if (target) {
            const swapOut = [...buyer.squad]
                .filter(p => p.isForeign === target.isForeign)
                .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill))[0];

            const useCashOnly = !swapOut || (userTeam.squad.length < FRANCHISE_MAX_SQUAD && Math.random() < 0.35);
            const offeredIds = useCashOnly ? [] : [swapOut.id];
            const targetVal = getDynamicPlayerValuation(target, buyerProfile, buyer);
            const swapVal = swapOut ? getDynamicPlayerValuation(swapOut, buyerProfile, buyer) : 0;
            const cash = useCashOnly
                ? Math.min(roundToFiveLakhs(targetVal * 1.1), Math.max(1, buyer.purse - 2))
                : Math.min(roundToFiveLakhs(Math.max(0.5, targetVal - swapVal + 2.5)), Math.max(0, buyer.purse - 2));

            const check = validateTransferPackage(
                working,
                buyer.id,
                userTeam.id,
                offeredIds,
                [target.id],
                cash
            );

            if (check.ok) {
                const inc: TransferOffer = {
                    id: uid('off'),
                    season: working.currentSeason,
                    phase: market.preSeasonPhase,
                    dealType: determineDealType(offeredIds.length, 1, cash),
                    fromTeamId: buyer.id,
                    fromTeamName: buyer.name,
                    toTeamId: userTeam.id,
                    toTeamName: userTeam.name,
                    offeredPlayerIds: offeredIds,
                    requestedPlayerIds: [target.id],
                    cashFromProposer: cash,
                    status: 'PENDING',
                    history: [
                        {
                            id: uid('neg'),
                            actorTeamId: buyer.id,
                            actorTeamName: buyer.name,
                            action: 'OFFER',
                            offeredPlayerIds: offeredIds,
                            requestedPlayerIds: [target.id],
                            cashFromProposer: cash,
                            note: `${buyer.name} submitted an official transfer bid for ${target.name}.`,
                            timestamp: nowStamp(),
                        },
                    ],
                    createdAt: nowStamp(),
                    updatedAt: nowStamp(),
                };
                const bul: TransferNewsBulletin = {
                    id: uid('bul'),
                    season: working.currentSeason,
                    tag: intensity === 'DEADLINE_SURGE' ? 'DEADLINE DRAMA' : 'BREAKING',
                    headline: `${intensity === 'DEADLINE_SURGE' ? 'DEADLINE DRAMA' : 'BREAKING'}: ${buyer.name} bid for ${userTeam.name}'s ${target.name}`,
                    detail: `${offeredIds.length > 0 ? `${swapOut?.name} + ` : ''}${formatINR(cash)} offered.`,
                    timestamp: nowStamp(),
                    relatedOfferId: inc.id,
                };
                market = {
                    ...market,
                    offers: [inc, ...market.offers],
                    bulletins: [bul, ...market.bulletins].slice(0, 60),
                };
                working = { ...working, transferMarket: market };
            }
        }
    }

    // 5. Execute 1–2 genuine AI-to-AI trades during market ticks / deadline surges
    const aiDealsToAttempt = intensity === 'DEADLINE_SURGE' ? 2 : 1;
    for (let d = 0; d < aiDealsToAttempt; d++) {
        if (aiTeams.length < 2) break;
        const shuffled = [...aiTeams].sort(() => Math.random() - 0.5);
        const t1 = working.teams.find(t => t.id === shuffled[0].id)!;
        const t2 = working.teams.find(t => t.id === shuffled[1].id)!;
        const p1Profile = market.aiProfiles[t1.id];
        const p2Profile = market.aiProfiles[t2.id];

        const wantedFrom2 = t2.squad
            .filter(p => !p2Profile?.untouchableIds.includes(p.id))
            .find(p => p1Profile?.preferredRoles.includes(p.role)) || t2.squad[t2.squad.length - 1];
        if (!wantedFrom2) continue;

        const offeredFrom1 = t1.squad
            .filter(p => !p1Profile?.untouchableIds.includes(p.id) && p.isForeign === wantedFrom2.isForeign)
            .find(Boolean);
        if (!offeredFrom1) continue;

        const v1 = getDynamicPlayerValuation(offeredFrom1, p2Profile, t2);
        const v2 = getDynamicPlayerValuation(wantedFrom2, p1Profile, t1);
        let cash = roundToFiveLakhs(v2 - v1);
        if (cash > t1.purse - 1) cash = Math.max(0, roundToFiveLakhs(t1.purse - 1));
        if (cash < -(t2.purse - 1)) cash = -Math.max(0, roundToFiveLakhs(t2.purse - 1));

        const check = validateTransferPackage(working, t1.id, t2.id, [offeredFrom1.id], [wantedFrom2.id], cash);
        if (check.ok) {
            const aiOffer: TransferOffer = {
                id: uid('off'),
                season: working.currentSeason,
                phase: market.preSeasonPhase,
                dealType: determineDealType(1, 1, cash),
                fromTeamId: t1.id,
                fromTeamName: t1.name,
                toTeamId: t2.id,
                toTeamName: t2.name,
                offeredPlayerIds: [offeredFrom1.id],
                requestedPlayerIds: [wantedFrom2.id],
                cashFromProposer: cash,
                status: 'PENDING',
                history: [],
                createdAt: nowStamp(),
                updatedAt: nowStamp(),
            };
            const evalRes = evaluateOfferByAiTeam(working, aiOffer);
            if (evalRes.decision === 'ACCEPT' || (intensity === 'DEADLINE_SURGE' && Math.random() < 0.6)) {
                const res = commitApprovedOffer(working, aiOffer);
                working = res.updated;
                market = ensureTransferMarketState(working);
            } else if (evalRes.decision === 'REJECT') {
                const rej: TransferOffer = {
                    ...aiOffer,
                    status: 'REJECTED',
                    rejectionReason: evalRes.reason,
                };
                const bul: TransferNewsBulletin = {
                    id: uid('bul'),
                    season: working.currentSeason,
                    tag: 'REJECTED',
                    headline: `REJECTED: ${t2.name} turn down ${t1.name} approach for ${wantedFrom2.name}`,
                    detail: evalRes.reason,
                    timestamp: nowStamp(),
                };
                market = {
                    ...market,
                    rejectedOffers: [rej, ...market.rejectedOffers],
                    bulletins: [bul, ...market.bulletins].slice(0, 60),
                };
                working = { ...working, transferMarket: market };
            }
        }
    }

    return working;
};

export const getPreSemifinalZeroMatchPlayers = (gameData: GameData, teamId: string): Player[] => {
    const team = gameData.teams.find(t => t.id === teamId);
    if (!team) return [];
    return team.squad.filter(p => getSeasonMatchesPlayedByPlayer(gameData, p.id) === 0);
};

export const openEndOfSeasonTransferWindow = (gameData: GameData): GameData => {
    const ensured = ensureFranchisePursesAndContracts(gameData.teams);
    const withPurses: GameData = { ...gameData, teams: ensured.teams };
    const market = ensureTransferMarketState(withPurses);
    const bul: TransferNewsBulletin = {
        id: uid('bul'),
        season: withPurses.currentSeason,
        tag: 'BREAKING',
        headline: `Season ${withPurses.currentSeason} End-of-Season Transfer Window Open`,
        detail: `All franchises can trade players, execute swaps, or sign discounted free agents before locking Retentions.`,
        timestamp: nowStamp(),
    };
    const activated: GameData = {
        ...withPurses,
        transferMarket: {
            ...market,
            preSeasonPhase: 'END_OF_SEASON',
            deadlineRunning: false,
            bulletins: [bul, ...market.bulletins].slice(0, 60),
        },
    };
    return runAiTransferMarketTick(activated, 'BATTLES');
};

/**
 * Releases a contracted player from a team back into the free-agent pool.
 * Enforces minimum 11 players safeguard, clears stale leadership/promises,
 * refunds 50% of remaining contract value up to purse room (in pre-season/end-of-season),
 * updates player happiness, and records news + transfer bulletin.
 */
export const releasePlayerFromTeam = (
    gameData: GameData,
    teamId: string,
    playerId: string,
    reason = 'Released by franchise management.'
): { updated: GameData; error?: string; releasedPlayer?: Player; refundCr?: number } => {
    const team = gameData.teams.find(t => t.id === teamId);
    if (!team) return { updated: gameData, error: 'Team not found.' };

    const player = team.squad.find(p => p.id === playerId);
    if (!player) return { updated: gameData, error: 'Player is not in this squad.' };

    if (team.squad.length <= 11) {
        return { updated: gameData, error: 'Cannot release player: squad must keep at least 11 players to field a Playing XI.' };
    }

    const market = ensureTransferMarketState(gameData);
    const hadNoTrade = Boolean(player.contractClauses?.noTradeClause);
    const hadPromise = Boolean(
        player.contractClauses?.rolePromise && player.contractClauses.rolePromise !== 'NONE'
    ) || Boolean(
        player.contractClauses?.formatRolePromises &&
        Object.values(player.contractClauses.formatRolePromises).some(v => v && v !== 'NONE')
    );

    const contractPrice = roundToFiveLakhs(player.contractPrice ?? getPlayerBasePrice(player));
    const refundCr = market.preSeasonPhase === 'LOCKED' ? 0 : roundToFiveLakhs(contractPrice * 0.5);

    const nextSquad = team.squad.filter(p => p.id !== playerId);
    const formats = [Format.T10, Format.T20, Format.ODI, Format.SHIELD];
    const cleanedCaptains = { ...(team.captains || {}) };
    const cleanedVCs = { ...(team.viceCaptains || {}) };
    formats.forEach(f => {
        if (cleanedCaptains[f] === playerId) delete cleanedCaptains[f];
        if (cleanedVCs[f] === playerId) delete cleanedVCs[f];
    });

    const cleanedTeamBase: Team = {
        ...team,
        squad: nextSquad,
        purse: roundCrores(team.purse + refundCr),
        captainId: team.captainId === playerId ? (nextSquad[0]?.id || null) : team.captainId,
        viceCaptainId: team.viceCaptainId === playerId ? (nextSquad.find(p => p.id !== team.captainId)?.id || null) : team.viceCaptainId,
        captains: cleanedCaptains,
        viceCaptains: cleanedVCs,
    };

    const nextPlayingXIs = gameData.playingXIs
        ? {
              ...gameData.playingXIs,
              ...(gameData.playingXIs[team.id]
                  ? {
                        [team.id]: Object.fromEntries(
                            Object.entries(gameData.playingXIs[team.id]).map(([fmt, ids]) => [
                                fmt,
                                Array.isArray(ids) ? ids.filter(id => id !== playerId) : ids,
                            ])
                        ),
                    }
                  : {}),
          }
        : gameData.playingXIs;

    const enforcedTeam = applyPromiseEnforcementToTeam(cleanedTeamBase);
    const happinessHit = hadPromise || hadNoTrade ? 22 : 12;
    const releasedPlayer: Player = {
        ...player,
        teamName: undefined,
        contractPrice: undefined,
        happiness: clampHappiness(getPlayerHappiness(player) - happinessHit),
        happinessReason: `Released by ${team.name}${hadPromise ? ' despite contract promise' : ''}.`,
        contractClauses: player.contractClauses
            ? {
                  ...player.contractClauses,
                  rolePromise: 'NONE',
                  formatRolePromises: {},
                  promisedTeamId: undefined,
                  promiseStatus: hadPromise ? 'BROKEN' : 'NONE',
                  promiseNotes: hadPromise ? `Released by ${team.name} while holding leadership promise.` : undefined,
                  brokenPromiseCount: (player.contractClauses.brokenPromiseCount || 0) + (hadPromise ? 1 : 0),
              }
            : undefined,
    };

    const bul: TransferNewsBulletin = {
        id: uid('bul'),
        season: gameData.currentSeason,
        tag: 'OFFICIAL',
        headline: `RELEASED: ${team.name} waive ${player.name}`,
        detail: `${reason}${refundCr > 0 ? ` Purse recovered: ${formatINR(refundCr)}.` : ''}${hadPromise ? ' Former leadership promise broken.' : ''}`,
        timestamp: nowStamp(),
    };

    const newsItem: NewsArticle = {
        id: uid('news'),
        headline: `${team.name} Release ${player.name} Into Free-Agent Pool`,
        excerpt: `${team.name} have released ${player.name}${refundCr > 0 ? ` and recovered ${formatINR(refundCr)}` : ''}.`,
        content: `${team.name} have parted ways with ${player.name}. ${reason}${refundCr > 0 ? ` The franchise frees up ${formatINR(refundCr)} in purse space.` : ''}`,
        type: 'transfer',
        date: new Date().toISOString().split('T')[0],
        relatedTeamId: team.id,
        relatedPlayerId: player.id,
    };

    const nextContractPrices = { ...market.playerContractPrices };
    delete nextContractPrices[playerId];

    const updatedMemory = [
        {
            id: uid('mem'),
            season: gameData.currentSeason,
            format: Format.T20,
            teamIds: [team.id],
            playerIds: [player.id],
            kind: 'RELEASE' as const,
            summary: `${team.name} released ${player.name}${hadPromise ? ' despite a leadership promise' : ''}.`,
            sentiment: hadPromise ? ('heated' as const) : ('negative' as const),
            timestamp: nowStamp(),
        },
        ...(gameData.sikeShareData?.fanMemory || []),
    ].slice(0, 60);

    const updated: GameData = {
        ...gameData,
        playingXIs: nextPlayingXIs,
        teams: gameData.teams.map(t => (t.id === team.id ? enforcedTeam : t)),
        allPlayers: gameData.allPlayers.map(p => (p.id === player.id ? releasedPlayer : p)),
        news: [newsItem, ...(gameData.news || [])].slice(0, 120),
        sikeShareData: gameData.sikeShareData
            ? { ...gameData.sikeShareData, fanMemory: updatedMemory }
            : gameData.sikeShareData,
        transferMarket: {
            ...market,
            playerContractPrices: nextContractPrices,
            bulletins: [bul, ...market.bulletins].slice(0, 60),
        },
    };

    return { updated, releasedPlayer, refundCr };
};

/**
 * Deterministically completes all AI franchise squads up to at least targetSize
 * (default FRANCHISE_MIN_SQUAD = 18) while respecting foreign/national/emerging limits.
 * Guarantees no AI team is stuck short-handed due to skill thresholds or low purse.
 */
export const completeAllAiSquads = (
    gameData: GameData,
    targetSize: number = FRANCHISE_MIN_SQUAD
): { updated: GameData; signingsCount: number; signedDetails: string[] } => {
    const ensured = ensureFranchisePursesAndContracts(gameData.teams);
    let working: GameData = { ...gameData, teams: ensured.teams };
    const contractedSet = new Set(working.teams.flatMap(t => t.squad.map(p => p.id)));
    const freeAgents = working.allPlayers
        .filter(
            p =>
                !contractedSet.has(p.id) &&
                (!p.isForeign || (isEligibleShortlistNation(p.nationality) && !isRestrictedNationFromDraft(p.nationality)))
        )
        .sort((a, b) => Math.max(b.battingSkill, b.secondarySkill) - Math.max(a.battingSkill, a.secondarySkill));

    const effectiveTarget = Math.min(FRANCHISE_MAX_SQUAD, Math.max(11, targetSize));
    const signedDetails: string[] = [];
    let signingsCount = 0;

    // Pass 1: bring all AI teams up to effectiveTarget round-robin so distribution stays fair
    let progress = true;
    while (progress) {
        progress = false;
        const aiTeams = working.teams
            .filter(t => t.id !== working.userTeamId && t.squad.length < effectiveTarget)
            .sort((a, b) => a.squad.length - b.squad.length);

        for (const ai of aiTeams) {
            const curTeam = working.teams.find(t => t.id === ai.id)!;
            if (curTeam.squad.length >= effectiveTarget || curTeam.squad.length >= FRANCHISE_MAX_SQUAD) continue;

            const fCount = curTeam.squad.filter(s => s.isForeign).length;
            const nCount = curTeam.squad.filter(s => !s.isForeign).length;
            const eCount = curTeam.squad.filter(s => s.isEmerging).length;

            // Role-aware preference: make sure squad has a wicket-keeper & enough bowlers
            const hasWk = curTeam.squad.some(s => s.role === PlayerRole.WICKET_KEEPER);
            const bowlersCount = curTeam.squad.filter(
                s => s.role === PlayerRole.FAST_BOWLER || s.role === PlayerRole.SPIN_BOWLER || s.role === PlayerRole.ALL_ROUNDER
            ).length;

            const eligible = freeAgents.filter(fa => {
                if (contractedSet.has(fa.id)) return false;
                if (fa.isForeign && fCount >= FRANCHISE_MAX_FOREIGN) return false;
                if (!fa.isForeign && nCount >= FRANCHISE_MAX_NATIONAL) return false;
                if (fa.isEmerging && eCount >= FRANCHISE_MAX_EMERGING) return false;
                return true;
            });
            if (eligible.length === 0) continue;

            let pick = eligible.find(fa => {
                const price = getDirectFreeAgentPrice(fa);
                if (curTeam.purse < price) return false;
                if (!hasWk && fa.role === PlayerRole.WICKET_KEEPER) return true;
                if (
                    bowlersCount < 6 &&
                    (fa.role === PlayerRole.FAST_BOWLER || fa.role === PlayerRole.SPIN_BOWLER || fa.role === PlayerRole.ALL_ROUNDER)
                ) {
                    return true;
                }
                return false;
            });
            if (!pick) {
                pick = eligible.find(fa => curTeam.purse >= getDirectFreeAgentPrice(fa)) || eligible[eligible.length - 1];
            }

            const paidPrice = roundToFiveLakhs(Math.min(curTeam.purse, Math.max(0.1, getDirectFreeAgentPrice(pick))));
            const acquired: Player = {
                ...pick,
                teamName: curTeam.name,
                contractPrice: paidPrice,
                happiness: getPlayerHappiness(pick),
            };

            const nextTeam = applyPromiseEnforcementToTeam({
                ...curTeam,
                purse: roundCrores(Math.max(0, curTeam.purse - paidPrice)),
                squad: [...curTeam.squad, acquired],
            });

            working = {
                ...working,
                teams: working.teams.map(t => (t.id === curTeam.id ? nextTeam : t)),
            };
            contractedSet.add(pick.id);
            signingsCount++;
            signedDetails.push(`${curTeam.name} signed ${pick.name} (${formatINR(paidPrice)})`);
            progress = true;
        }
    }

    if (signingsCount > 0) {
        const market = ensureTransferMarketState(working);
        const bul: TransferNewsBulletin = {
            id: uid('bul'),
            season: working.currentSeason,
            tag: 'OFFICIAL',
            headline: `AI SQUADS COMPLETED: ${signingsCount} free-agent signing${signingsCount === 1 ? '' : 's'} finalized`,
            detail: signedDetails.slice(0, 4).join(' · ') + (signedDetails.length > 4 ? ` (+${signedDetails.length - 4} more)` : ''),
            timestamp: nowStamp(),
        };
        working = {
            ...working,
            transferMarket: {
                ...market,
                bulletins: [bul, ...market.bulletins].slice(0, 60),
            },
        };
    }

    return { updated: working, signingsCount, signedDetails };
};

