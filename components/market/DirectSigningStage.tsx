import React, { useMemo, useState } from 'react';
import {
    DirectSigningRolePromise,
    Format,
    FranchiseAiProfile,
    GameData,
    Player,
    Team,
} from '../../types';
import {
    computeMarqueePlayerIds,
    DIRECT_SIGN_MAX_FOREIGN,
    DIRECT_SIGN_MAX_NATIONAL,
    formatPKR,
    FRANCHISE_MAX_EMERGING,
    FRANCHISE_MAX_FOREIGN,
    FRANCHISE_MAX_NATIONAL,
    FRANCHISE_MAX_SQUAD,
    FRANCHISE_MIN_SQUAD,
    getAuctionBaseTier,
    getDirectSigningAskingPrice,
    getDynamicPlayerValuation,
    getEffectiveBasePrice,
    MAX_PLAYER_PRICE_CR,
    roundCrores,
    roundToFiveLakhs,
} from '../../utils/market/marketRules';
import { getRoleFullName } from '../../utils';
import { BroadcastBackdrop, BroadcastTeamShield, CountryFlag } from '../match/BroadcastGraphics';
import { playSFX, startBidTukTuk, setBidTukTukIntensity, stopBidTukTuk } from '../../utils/core/coreServices';
import {
    AlertCircle,
    Award,
    CheckCircle2,
    ChevronRight,
    Coffee,
    Crown,
    Flame,
    Globe,
    Handshake,
    Mic,
    Search,
    Shield,
    Sparkles,
    Users,
    X,
} from 'lucide-react';

export interface DirectSigningExtraClauses {
    formatRolePromises: Partial<Record<Format, DirectSigningRolePromise>>;
    guaranteedXI: boolean;
    battingSlotGuarantee: 'NONE' | 'TOP_ORDER' | 'MIDDLE_ORDER';
    performanceBonusCr: number;
    noTradeClause: boolean;
    brandAmbassador: boolean;
    extraClauses: string[];
}

export interface DirectSigningLogItem {
    id: string;
    playerName: string;
    nationality: string;
    isForeign: boolean;
    teamId: string;
    teamName: string;
    priceCr: number;
    rolePromise: DirectSigningRolePromise;
    allowOptionalRest: boolean;
    headline: string;
}

interface DirectSigningStageProps {
    gameData: GameData;
    teams: Team[];
    allCandidatePlayers: Player[];
    aiProfiles: Record<string, FranchiseAiProfile>;
    directSignedCounts: Record<string, { national: number; foreign: number }>;
    directLogs: DirectSigningLogItem[];
    onCompleteDirectSigning: (
        player: Player,
        winningTeamId: string,
        priceCr: number,
        rolePromise: DirectSigningRolePromise,
        allowOptionalRest: boolean,
        headline: string,
        extras?: DirectSigningExtraClauses
    ) => void;
    onRunAiDirectWave: () => void;
    onProceedToMegaAuction: () => void;
    onOpenPressConference?: () => void;
}

interface CompetingDirectOffer {
    team: Team;
    offerCr: number;
    role: DirectSigningRolePromise;
    flexRest: boolean;
    guaranteedXI: boolean;
    reason: string;
}

interface ActiveNegotiation {
    player: Player;
    round: 1 | 2 | 3;
    askingPriceCr: number;
    preferredRole: DirectSigningRolePromise;
    insistsFlexRest: boolean;
    rivalTeam: Team | null;
    rivalOfferCr: number;
    rivalRole: DirectSigningRolePromise;
    rivalFlexRest: boolean;
    competingOffers: CompetingDirectOffer[];
    dialogue: string;
    status: 'OPEN' | 'SIGNED' | 'WALKED_AWAY';
    // User current pitch values
    offerAmountCr: number;
    offerRole: DirectSigningRolePromise;
    offerFormatRoles: Partial<Record<Format, DirectSigningRolePromise>>;
    offerFlexRest: boolean;
    offerGuaranteedXI: boolean;
    offerBattingSlot: 'NONE' | 'TOP_ORDER' | 'MIDDLE_ORDER';
    offerPerfBonusCr: number;
    offerNoTrade: boolean;
    offerBrandAmb: boolean;
}

const ALL_FORMATS_META: { format: Format; short: string; label: string }[] = [
    { format: Format.T20, short: 'T20', label: 'Premier T20' },
    { format: Format.ODI, short: 'ODI', label: 'One-Day Cup' },
    { format: Format.T10, short: 'T10', label: 'The 6ixty' },
    { format: Format.SHIELD, short: 'FC', label: 'First-Class Shield' },
];

export const DirectSigningStage: React.FC<DirectSigningStageProps> = ({
    gameData,
    teams,
    allCandidatePlayers,
    aiProfiles,
    directSignedCounts,
    directLogs,
    onCompleteDirectSigning,
    onRunAiDirectWave,
    onProceedToMegaAuction,
    onOpenPressConference,
}) => {
    const [tab, setTab] = useState<'ALL' | 'NATIONAL' | 'FOREIGN'>('ALL');
    const [search, setSearch] = useState('');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [negotiation, setNegotiation] = useState<ActiveNegotiation | null>(null);

    React.useEffect(() => {
        if (!negotiation || negotiation.status !== 'OPEN') {
            stopBidTukTuk();
        }
        return () => {
            stopBidTukTuk();
        };
    }, [negotiation?.status, Boolean(negotiation)]);

    const userTeam = useMemo(
        () => teams.find(t => t.id === gameData.userTeamId) || teams[0],
        [teams, gameData.userTeamId]
    );

    const marqueeIds = useMemo(() => computeMarqueePlayerIds(gameData.allPlayers), [gameData.allPlayers]);
    const userDirectCounts = directSignedCounts[userTeam?.id || ''] || { national: 0, foreign: 0 };

    const safeMaxPurseForUser = useMemo(() => {
        if (!userTeam) return 0;
        const slotsNeededToMin = Math.max(0, FRANCHISE_MIN_SQUAD - userTeam.squad.length - 1);
        const reserve = roundCrores(slotsNeededToMin * 0.6);
        return Math.min(MAX_PLAYER_PRICE_CR, Math.max(0, roundToFiveLakhs(userTeam.purse - reserve)));
    }, [userTeam]);

    // Track which player already holds a promised Captain / Vice-Captain per format
    const promisedByFormat = useMemo(() => {
        const result: Record<Format, { captainName?: string; vcName?: string }> = {
            [Format.T20]: {},
            [Format.ODI]: {},
            [Format.T10]: {},
            [Format.SHIELD]: {},
            [Format.WLT20]: {},
        };
        if (!userTeam) return result;
        userTeam.squad.forEach(p => {
            const fmtMap = p.contractClauses?.formatRolePromises;
            if (fmtMap) {
                ALL_FORMATS_META.forEach(({ format }) => {
                    if (fmtMap[format] === 'CAPTAIN') result[format].captainName = p.name;
                    if (fmtMap[format] === 'VICE_CAPTAIN') result[format].vcName = p.name;
                });
            } else if (p.contractClauses?.rolePromise === 'CAPTAIN') {
                ALL_FORMATS_META.forEach(({ format }) => {
                    result[format].captainName = p.name;
                });
            } else if (p.contractClauses?.rolePromise === 'VICE_CAPTAIN') {
                ALL_FORMATS_META.forEach(({ format }) => {
                    result[format].vcName = p.name;
                });
            }
        });
        return result;
    }, [userTeam]);

    const takenPlayerIds = useMemo(
        () => new Set(teams.flatMap(t => t.squad.map(p => p.id))),
        [teams]
    );

    const availableTargets = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allCandidatePlayers
            .filter(p => !takenPlayerIds.has(p.id))
            .filter(p => {
                if (tab === 'NATIONAL' && p.isForeign) return false;
                if (tab === 'FOREIGN' && !p.isForeign) return false;
                if (!q) return true;
                return (
                    p.name.toLowerCase().includes(q) ||
                    p.nationality.toLowerCase().includes(q) ||
                    getRoleFullName(p.role).toLowerCase().includes(q)
                );
            })
            .sort((a, b) => {
                const ovrA = Math.max(a.battingSkill, a.secondarySkill);
                const ovrB = Math.max(b.battingSkill, b.secondarySkill);
                return ovrB - ovrA;
            });
    }, [allCandidatePlayers, takenPlayerIds, tab, search]);

    const getInitialDemandProfile = (player: Player) => {
        const ovr = Math.max(player.battingSkill, player.secondarySkill);
        const askingPriceCr = Math.min(
            MAX_PLAYER_PRICE_CR,
            roundToFiveLakhs(getDirectSigningAskingPrice(player, marqueeIds))
        );

        const preferredRole: DirectSigningRolePromise =
            ovr >= 85 ? 'CAPTAIN' : ovr >= 78 ? 'VICE_CAPTAIN' : 'NONE';
        const insistsFlexRest = ovr >= 80 || player.age >= 31;

        // Rank eligible AI franchises using live purses, quotas, role needs & valuations
        const aiRivals = teams
            .filter(t => t.id !== userTeam?.id)
            .filter(t => {
                const counts = directSignedCounts[t.id] || { national: 0, foreign: 0 };
                if (player.isForeign && counts.foreign >= DIRECT_SIGN_MAX_FOREIGN) return false;
                if (!player.isForeign && counts.national >= DIRECT_SIGN_MAX_NATIONAL) return false;
                if (player.isEmerging && t.squad.filter(s => s.isEmerging).length >= FRANCHISE_MAX_EMERGING) return false;
                if (t.squad.length >= FRANCHISE_MAX_SQUAD) return false;
                const reserve = Math.max(0, FRANCHISE_MIN_SQUAD - t.squad.length - 1) * 0.6;
                return t.purse - askingPriceCr * 0.8 >= reserve;
            });

        const competingOffers: CompetingDirectOffer[] = aiRivals
            .map(t => {
                const prof = aiProfiles[t.id];
                const score = getDynamicPlayerValuation(player, prof, t, 2, marqueeIds);
                const roleNeedBonus = prof?.preferredRoles.includes(player.role) ? 1.12 : 1;
                const reserve = Math.max(0, FRANCHISE_MIN_SQUAD - t.squad.length - 1) * 0.6;
                const safeCap = Math.max(getEffectiveBasePrice(player, marqueeIds), roundToFiveLakhs(t.purse - reserve));
                const rawBid = Math.min(safeCap, MAX_PLAYER_PRICE_CR, roundToFiveLakhs(Math.min(t.purse * 0.36, askingPriceCr * (0.86 + Math.random() * 0.2) * roleNeedBonus)));
                const roleOffer: DirectSigningRolePromise =
                    ovr >= 83 && !t.captainId
                        ? 'CAPTAIN'
                        : ovr >= 78 && !t.viceCaptainId
                        ? 'VICE_CAPTAIN'
                        : ovr >= 82 && Math.random() < 0.45
                        ? 'CAPTAIN'
                        : 'NONE';
                const reason = prof?.preferredRoles.includes(player.role)
                    ? `Needs ${getRoleFullName(player.role)}`
                    : t.purse >= askingPriceCr * 1.8
                    ? 'Strong purse leverage'
                    : 'Marquee target bid';
                return {
                    score: score * roleNeedBonus,
                    offer: {
                        team: t,
                        offerCr: Math.max(getEffectiveBasePrice(player, marqueeIds), rawBid),
                        role: roleOffer,
                        flexRest: Boolean(insistsFlexRest && Math.random() < 0.72),
                        guaranteedXI: ovr >= 76 && Math.random() < 0.65,
                        reason,
                    },
                };
            })
            .filter(entry => entry.score >= askingPriceCr * 0.72 || ovr >= 72)
            .sort((a, b) => b.offer.offerCr - a.offer.offerCr)
            .slice(0, 3)
            .map(entry => entry.offer);

        const topOffer = competingOffers[0] || null;

        return {
            askingPriceCr,
            preferredRole,
            insistsFlexRest,
            rivalTeam: topOffer?.team || null,
            rivalOfferCr: topOffer?.offerCr || 0,
            rivalRole: (topOffer?.role || 'NONE') as DirectSigningRolePromise,
            rivalFlexRest: Boolean(topOffer?.flexRest),
            competingOffers,
        };
    };

    const openNegotiation = (player: Player) => {
        setErrorMsg(null);
        if (!userTeam) return;

        if (player.isForeign && userDirectCounts.foreign >= DIRECT_SIGN_MAX_FOREIGN) {
            setErrorMsg(`Direct International limit reached (${DIRECT_SIGN_MAX_FOREIGN}/${DIRECT_SIGN_MAX_FOREIGN}). Wait for the Mega Auction or target National stars.`);
            playSFX('error');
            return;
        }
        if (!player.isForeign && userDirectCounts.national >= DIRECT_SIGN_MAX_NATIONAL) {
            setErrorMsg(`Direct National limit reached (${DIRECT_SIGN_MAX_NATIONAL}/${DIRECT_SIGN_MAX_NATIONAL}). Wait for the Mega Auction or target International stars.`);
            playSFX('error');
            return;
        }

        const curNat = userTeam.squad.filter(p => !p.isForeign).length;
        const curFor = userTeam.squad.filter(p => p.isForeign).length;
        const curEm = userTeam.squad.filter(p => p.isEmerging).length;
        if (player.isForeign && curFor >= FRANCHISE_MAX_FOREIGN) {
            setErrorMsg(`Foreign quota full (${FRANCHISE_MAX_FOREIGN}/${FRANCHISE_MAX_FOREIGN}).`);
            return;
        }
        if (!player.isForeign && curNat >= FRANCHISE_MAX_NATIONAL) {
            setErrorMsg(`National quota full (${FRANCHISE_MAX_NATIONAL}/${FRANCHISE_MAX_NATIONAL}).`);
            return;
        }
        if (player.isEmerging && curEm >= FRANCHISE_MAX_EMERGING) {
            setErrorMsg(`Emerging Player quota full (${FRANCHISE_MAX_EMERGING}/${FRANCHISE_MAX_EMERGING}).`);
            playSFX('error');
            return;
        }

        const demand = getInitialDemandProfile(player);
        const startOffer = Math.min(safeMaxPurseForUser, demand.askingPriceCr);
        const openingDialogue = demand.competingOffers.length > 0
            ? `${player.name} camp: "${demand.competingOffers.length} competing franchise${demand.competingOffers.length === 1 ? '' : 's'} submitted approaches (led by ${demand.competingOffers[0].team.name} at ${formatPKR(demand.competingOffers[0].offerCr)}). Put your strongest PKR fee, leadership role, and contract clauses on the table."`
            : `${player.name} camp: "We are open to bypassing the auction for around ${formatPKR(demand.askingPriceCr)}${demand.preferredRole !== 'NONE' ? ` with ${demand.preferredRole === 'CAPTAIN' ? 'Captaincy' : 'Vice-Captaincy'}` : ''}${demand.insistsFlexRest ? ' and flexible mid-season rest breaks' : ''}."`;

        playSFX('click');
        startBidTukTuk(1);
        setNegotiation({
            player,
            round: 1,
            askingPriceCr: demand.askingPriceCr,
            preferredRole: demand.preferredRole,
            insistsFlexRest: demand.insistsFlexRest,
            rivalTeam: demand.rivalTeam,
            rivalOfferCr: demand.rivalOfferCr,
            rivalRole: demand.rivalRole,
            rivalFlexRest: demand.rivalFlexRest,
            competingOffers: demand.competingOffers,
            dialogue: openingDialogue,
            status: 'OPEN',
            offerAmountCr: Math.min(MAX_PLAYER_PRICE_CR, Math.max(getEffectiveBasePrice(player, marqueeIds), startOffer)),
            offerRole: 'NONE',
            offerFormatRoles: {},
            offerFlexRest: demand.insistsFlexRest,
            offerGuaranteedXI: false,
            offerBattingSlot: 'NONE',
            offerPerfBonusCr: 0,
            offerNoTrade: false,
            offerBrandAmb: false,
        });
    };

    const deriveOverallRole = (fmtRoles: Partial<Record<Format, DirectSigningRolePromise>>): DirectSigningRolePromise => {
        const vals = Object.values(fmtRoles);
        if (vals.includes('CAPTAIN')) return 'CAPTAIN';
        if (vals.includes('VICE_CAPTAIN')) return 'VICE_CAPTAIN';
        return 'NONE';
    };

    const summarizeFormatRoles = (fmtRoles: Partial<Record<Format, DirectSigningRolePromise>>): string => {
        const caps = ALL_FORMATS_META.filter(m => fmtRoles[m.format] === 'CAPTAIN').map(m => m.short);
        const vcs = ALL_FORMATS_META.filter(m => fmtRoles[m.format] === 'VICE_CAPTAIN').map(m => m.short);
        const parts: string[] = [];
        if (caps.length === 4) parts.push('All-Format Captain');
        else if (caps.length > 0) parts.push(`${caps.join('/')} C`);
        if (vcs.length === 4) parts.push('All-Format VC');
        else if (vcs.length > 0) parts.push(`${vcs.join('/')} VC`);
        return parts.join(' · ');
    };

    const computePackageScore = (
        amountCr: number,
        role: DirectSigningRolePromise,
        flexRest: boolean,
        preferredRole: DirectSigningRolePromise,
        insistsFlexRest: boolean,
        extras?: {
            formatRoles?: Partial<Record<Format, DirectSigningRolePromise>>;
            guaranteedXI?: boolean;
            battingSlot?: 'NONE' | 'TOP_ORDER' | 'MIDDLE_ORDER';
            perfBonusCr?: number;
            noTrade?: boolean;
            brandAmb?: boolean;
        }
    ) => {
        let bonus = 0;
        if (extras?.formatRoles) {
            const capCount = Object.values(extras.formatRoles).filter(v => v === 'CAPTAIN').length;
            const vcCount = Object.values(extras.formatRoles).filter(v => v === 'VICE_CAPTAIN').length;
            if (capCount > 0) {
                bonus += (preferredRole === 'CAPTAIN' ? 3.2 : 1.8) + Math.min(3, capCount - 1) * 0.9;
            }
            if (vcCount > 0) {
                bonus += (preferredRole === 'VICE_CAPTAIN' ? 2.0 : 1.0) + Math.min(3, vcCount - 1) * 0.5;
            }
        } else {
            if (role === 'CAPTAIN') bonus += preferredRole === 'CAPTAIN' ? 4.5 : 2.5;
            else if (role === 'VICE_CAPTAIN') bonus += preferredRole === 'VICE_CAPTAIN' ? 2.8 : 1.5;
        }

        if (flexRest) bonus += insistsFlexRest ? 2.2 : 0.8;
        else if (insistsFlexRest) bonus -= 2.5;

        if (extras?.guaranteedXI) bonus += 2.0;
        if (extras?.battingSlot && extras.battingSlot !== 'NONE') bonus += 1.4;
        if (extras?.perfBonusCr) bonus += extras.perfBonusCr * 0.45;
        if (extras?.noTrade) bonus += 1.6;
        if (extras?.brandAmb) bonus += 1.8;

        return amountCr + bonus;
    };

    const submitUserPitch = () => {
        if (!negotiation || !userTeam || negotiation.status !== 'OPEN') return;
        setErrorMsg(null);

        const offer = Math.min(MAX_PLAYER_PRICE_CR, roundToFiveLakhs(negotiation.offerAmountCr));
        const baseFloor = getEffectiveBasePrice(negotiation.player, marqueeIds);
        if (offer < baseFloor) {
            setErrorMsg(`Minimum offer cannot be below Auction base price (${formatPKR(baseFloor)}).`);
            playSFX('error');
            return;
        }
        if (offer > safeMaxPurseForUser) {
            setErrorMsg(`Cannot offer more than ${formatPKR(safeMaxPurseForUser)} (capped at ${formatPKR(MAX_PLAYER_PRICE_CR)} and reserves 18-player minimum squad budget).`);
            playSFX('error');
            return;
        }
        // Validate per-format leadership conflicts
        for (const { format, short } of ALL_FORMATS_META) {
            const desired = negotiation.offerFormatRoles[format];
            if (desired === 'CAPTAIN' && promisedByFormat[format].captainName) {
                setErrorMsg(`${short} Captaincy is already promised to ${promisedByFormat[format].captainName}.`);
                playSFX('error');
                return;
            }
            if (desired === 'VICE_CAPTAIN' && promisedByFormat[format].vcName) {
                setErrorMsg(`${short} Vice-Captaincy is already promised to ${promisedByFormat[format].vcName}.`);
                playSFX('error');
                return;
            }
        }

        const overallRole = deriveOverallRole(negotiation.offerFormatRoles);
        const userScore = computePackageScore(
            offer,
            overallRole,
            negotiation.offerFlexRest,
            negotiation.preferredRole,
            negotiation.insistsFlexRest,
            {
                formatRoles: negotiation.offerFormatRoles,
                guaranteedXI: negotiation.offerGuaranteedXI,
                battingSlot: negotiation.offerBattingSlot,
                perfBonusCr: negotiation.offerPerfBonusCr,
                noTrade: negotiation.offerNoTrade,
                brandAmb: negotiation.offerBrandAmb,
            }
        );

        const targetThreshold = computePackageScore(
            negotiation.askingPriceCr,
            negotiation.preferredRole,
            negotiation.insistsFlexRest,
            negotiation.preferredRole,
            negotiation.insistsFlexRest
        );

        const scoredCompeting = negotiation.competingOffers.map(co => ({
            ...co,
            score: computePackageScore(
                co.offerCr,
                co.role,
                co.flexRest,
                negotiation.preferredRole,
                negotiation.insistsFlexRest,
                { guaranteedXI: co.guaranteedXI }
            ),
        })).sort((a, b) => b.score - a.score);

        const leadingRival = scoredCompeting[0] || null;
        const rivalScore = leadingRival ? leadingRival.score : 0;

        const requiredScore = Math.max(targetThreshold * 0.94, rivalScore + 0.65);

        // Instant agreement if package clearly beats threshold & all competing offers
        if (userScore >= requiredScore + 0.4 || (negotiation.round === 3 && userScore >= requiredScore - 0.5)) {
            playSFX('success');
            const roleSummary = summarizeFormatRoles(negotiation.offerFormatRoles);
            const extraTags = [
                negotiation.offerFlexRest ? 'Flex-Rest' : null,
                negotiation.offerGuaranteedXI ? 'Guaranteed XI' : null,
                negotiation.offerBattingSlot === 'TOP_ORDER'
                    ? 'Top-Order Slot'
                    : negotiation.offerBattingSlot === 'MIDDLE_ORDER'
                        ? 'Middle/Finisher Slot'
                        : null,
                negotiation.offerPerfBonusCr > 0 ? `+${negotiation.offerPerfBonusCr}Cr Title Bonus` : null,
                negotiation.offerNoTrade ? 'No-Trade Clause' : null,
                negotiation.offerBrandAmb ? 'Brand Ambassador' : null,
            ].filter(Boolean) as string[];

            const perks = [roleSummary || null, ...extraTags].filter(Boolean).join(' · ');
            const headline = `${userTeam.name} win Pre-Auction Direct Signing race for ${negotiation.player.name} (${formatPKR(offer)}${perks ? ` · ${perks}` : ''})!`;

            onCompleteDirectSigning(
                negotiation.player,
                userTeam.id,
                offer,
                overallRole,
                negotiation.offerFlexRest,
                headline,
                {
                    formatRolePromises: negotiation.offerFormatRoles,
                    guaranteedXI: negotiation.offerGuaranteedXI,
                    battingSlotGuarantee: negotiation.offerBattingSlot,
                    performanceBonusCr: negotiation.offerPerfBonusCr,
                    noTradeClause: negotiation.offerNoTrade,
                    brandAmbassador: negotiation.offerBrandAmb,
                    extraClauses: extraTags,
                }
            );
            stopBidTukTuk();
            playSFX('gavel');
            setNegotiation({
                ...negotiation,
                status: 'SIGNED',
                dialogue: `Deal Signed! ${negotiation.player.name} accepted ${formatPKR(offer)}${perks ? ` with ${perks}` : ''} and skips the Mega Auction!`,
            });
            return;
        }

        // Round 3 final rejection -> highest genuine competing AI offer may hijack
        if (negotiation.round >= 3) {
            stopBidTukTuk();
            playSFX('gavel');
            playSFX('error');
            if (leadingRival && leadingRival.score >= targetThreshold * 0.85) {
                const headline = `DRAMA: ${leadingRival.team.name} hijack ${negotiation.player.name} for ${formatPKR(leadingRival.offerCr)} after talks with ${userTeam.name} stall!`;
                onCompleteDirectSigning(
                    negotiation.player,
                    leadingRival.team.id,
                    leadingRival.offerCr,
                    leadingRival.role,
                    leadingRival.flexRest,
                    headline
                );
                setNegotiation({
                    ...negotiation,
                    status: 'WALKED_AWAY',
                    dialogue: `Talks collapsed! ${leadingRival.team.name} outbid the field at ${formatPKR(leadingRival.offerCr)}${leadingRival.role !== 'NONE' ? ` + ${leadingRival.role === 'CAPTAIN' ? 'Captaincy' : 'VC'}` : ''} and signed ${negotiation.player.name} directly.`,
                });
            } else {
                setNegotiation({
                    ...negotiation,
                    status: 'WALKED_AWAY',
                    dialogue: `${negotiation.player.name} declined the final offer and decided to test open bidding in the Mega Auction.`,
                });
            }
            return;
        }

        // Round 1 -> 2 or Round 2 -> 3: Multi-round hike across genuine competing offers
        const nextRound = (negotiation.round + 1) as 2 | 3;
        const hikeStep = roundToFiveLakhs(0.75 + Math.random() * 1.5);
        const nextCompetingOffers: CompetingDirectOffer[] = negotiation.competingOffers
            .map(co => {
                const willRaise = Math.random() < 0.65;
                if (!willRaise) return co;
                const reserve = Math.max(0, FRANCHISE_MIN_SQUAD - co.team.squad.length - 1) * 0.6;
                const maxAffordable = Math.min(MAX_PLAYER_PRICE_CR, roundToFiveLakhs(Math.max(co.offerCr, Math.min(co.team.purse * 0.42, co.team.purse - reserve))));
                const bumped = Math.min(maxAffordable, roundToFiveLakhs(co.offerCr + 0.5 + Math.random() * 1.5));
                return { ...co, offerCr: bumped };
            })
            .sort((a, b) => b.offerCr - a.offerCr);

        const nextTop = nextCompetingOffers[0] || null;
        const nextAsk = Math.min(
            MAX_PLAYER_PRICE_CR,
            roundToFiveLakhs(Math.max(offer + 0.5, negotiation.askingPriceCr + hikeStep, nextTop ? nextTop.offerCr : 0))
        );

        let demandNote = `Round ${nextRound} Update: `;
        if (nextTop) {
            demandNote += `${nextTop.team.name} leads competing bids at ${formatPKR(nextTop.offerCr)}${nextTop.role !== 'NONE' ? ` + ${nextTop.role === 'CAPTAIN' ? 'Captaincy' : 'VC'}` : ''}! `;
        }
        demandNote += `${negotiation.player.name} is now asking ${formatPKR(nextAsk)}`;
        if (negotiation.preferredRole !== 'NONE' && negotiation.offerRole !== negotiation.preferredRole) {
            demandNote += `, plus wants ${negotiation.preferredRole === 'CAPTAIN' ? 'Captaincy' : 'Vice-Captaincy'}`;
        }
        if (negotiation.insistsFlexRest && !negotiation.offerFlexRest) {
            demandNote += `, and insists on the Optional Rest Clause`;
        }
        demandNote += '.';

        playSFX('click');
        setBidTukTukIntensity(nextRound === 3 ? 3 : 2);
        setNegotiation({
            ...negotiation,
            round: nextRound,
            askingPriceCr: nextAsk,
            rivalTeam: nextTop?.team || null,
            rivalOfferCr: nextTop?.offerCr || 0,
            rivalRole: (nextTop?.role || 'NONE') as DirectSigningRolePromise,
            rivalFlexRest: Boolean(nextTop?.flexRest),
            competingOffers: nextCompetingOffers,
            offerAmountCr: Math.min(safeMaxPurseForUser, nextAsk),
            dialogue: demandNote,
        });
    };

    const userNatCount = userTeam?.squad.filter(p => !p.isForeign).length || 0;
    const userForCount = userTeam?.squad.filter(p => p.isForeign).length || 0;

    return (
        <div className="flex-1 min-h-0 h-full android-scroll broadcast-studio-bg text-white p-2.5 sm:p-4 md:p-5 pb-24">
            <div className="max-w-[1380px] mx-auto space-y-4">
                {/* Pre-Auction Direct Signing War-Room Header */}
                <BroadcastBackdrop className="rounded-2xl border border-amber-400/35 p-4 sm:p-5 shadow-2xl">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 pr-8 sm:pr-0">
                            <BroadcastTeamShield teamNameOrId={userTeam?.id || 'kings'} gameData={gameData} size="md" />
                            <div className="min-w-0">
                                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                                    Season {gameData.currentSeason} · Pre-Auction Direct Signing Window
                                </div>
                                <h1 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide mt-0.5 break-words">
                                    Marquee Direct Signing Drama
                                </h1>
                                <p className="text-xs sm:text-sm text-purple-100/80 mt-1 max-w-2xl break-words">
                                    Approach targets before the auction with custom PKR fees, Captain/VC promises, and optional mid-season rest clauses. User cap: <strong className="text-amber-300">{DIRECT_SIGN_MAX_NATIONAL} National</strong> &amp; <strong className="text-cyan-300">{DIRECT_SIGN_MAX_FOREIGN} International</strong> directly. Squad target: 18–24 players (max 15N / 9F).
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {onOpenPressConference && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        playSFX('click');
                                        onOpenPressConference();
                                    }}
                                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-cyan-400/50 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Mic size={15} />
                                    <span>Hold Press Conference</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    playSFX('click');
                                    onRunAiDirectWave();
                                }}
                                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                                <Flame size={15} />
                                <span>Trigger Rival AI Deals</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    playSFX('success');
                                    onProceedToMegaAuction();
                                }}
                                className="min-h-[46px] px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-broadcast font-extrabold uppercase tracking-wider rounded-xl text-sm flex items-center gap-1.5 cursor-pointer shadow-lg"
                            >
                                <span>Enter 8-Pool Mega Auction</span>
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </div>

                    {/* Live Quota Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-3.5 border-t border-white/15 font-mono tabular-nums text-xs">
                        <div className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                            <div className="font-sans text-[11px] text-purple-200/75">National Direct</div>
                            <div className="text-base font-extrabold text-emerald-300 mt-0.5">
                                {userDirectCounts.national} / {DIRECT_SIGN_MAX_NATIONAL}
                            </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                            <div className="font-sans text-[11px] text-purple-200/75">International Direct</div>
                            <div className="text-base font-extrabold text-cyan-300 mt-0.5">
                                {userDirectCounts.foreign} / {DIRECT_SIGN_MAX_FOREIGN}
                            </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                            <div className="font-sans text-[11px] text-purple-200/75">Purse Remaining</div>
                            <div className="text-base font-extrabold text-amber-300 mt-0.5">
                                {formatPKR(userTeam?.purse || 0)}
                            </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                            <div className="font-sans text-[11px] text-purple-200/75">Squad Size (18–24)</div>
                            <div className="text-base font-extrabold text-white mt-0.5">
                                {userTeam?.squad.length || 0}/24 · {userNatCount}N/{userForCount}F
                            </div>
                        </div>
                    </div>
                </BroadcastBackdrop>

                {errorMsg && (
                    <div className="p-3 rounded-xl bg-rose-950/75 border border-rose-400/50 text-rose-100 text-xs sm:text-sm flex items-center gap-2">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    {/* Left: Available Superstars Board */}
                    <div className="lg:col-span-8 broadcast-glass rounded-2xl p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-1.5 android-scroll-x no-scrollbar">
                                {[
                                    { id: 'ALL', label: 'All Targets' },
                                    { id: 'NATIONAL', label: `National (${DIRECT_SIGN_MAX_NATIONAL - userDirectCounts.national} left)` },
                                    { id: 'FOREIGN', label: `International (${DIRECT_SIGN_MAX_FOREIGN - userDirectCounts.foreign} left)` },
                                ].map(item => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setTab(item.id as any)}
                                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                                            tab === item.id
                                                ? 'bg-amber-400 text-slate-950'
                                                : 'bg-white/5 text-purple-100/80 border border-white/10 hover:border-white/30'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 bg-black/35 border border-white/15 rounded-xl px-3 min-h-[40px] sm:w-64">
                                <Search size={14} className="text-purple-300 shrink-0" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    placeholder="Search star, role or country..."
                                    className="w-full bg-transparent text-xs outline-none text-white placeholder:text-purple-200/50"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[540px] android-scroll pr-0.5">
                            {availableTargets.slice(0, 80).map(p => {
                                const tierInfo = getAuctionBaseTier(p, marqueeIds);
                                const ovr = tierInfo.ovr;
                                const estAsk = getDirectSigningAskingPrice(p, marqueeIds);
                                const wantsCap = ovr >= 85;
                                const wantsVC = !wantsCap && ovr >= 78;
                                const wantsRest = ovr >= 80 || p.age >= 31;
                                const isCapReached = p.isForeign
                                    ? userDirectCounts.foreign >= DIRECT_SIGN_MAX_FOREIGN
                                    : userDirectCounts.national >= DIRECT_SIGN_MAX_NATIONAL;

                                return (
                                    <div
                                        key={p.id}
                                        className="p-3 rounded-xl bg-black/35 border border-white/12 hover:border-amber-400/50 transition-colors flex flex-col justify-between gap-2.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <CountryFlag nationality={p.nationality} size="xs" />
                                                    <span className="font-semibold text-sm truncate">{p.name}</span>
                                                </div>
                                                <div className="text-[11px] text-purple-200/75 mt-0.5">
                                                    {p.isForeign ? p.nationality : p.isEmerging ? 'Emerging' : 'National'} · {getRoleFullName(p.role)} · Age {p.age}
                                                </div>
                                            </div>
                                            <div className="text-right font-mono tabular-nums shrink-0">
                                                <div className="text-xs font-bold text-amber-300">OVR {ovr} · {tierInfo.label}</div>
                                                <div className="text-[11px] text-emerald-300">Ask {formatPKR(estAsk)}</div>
                                                <div className="text-[10px] text-purple-200/70">Auction Base {formatPKR(tierInfo.basePriceCr)}</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                                            <div className="text-[11px] text-purple-200/80 truncate">
                                                {[
                                                    wantsCap ? 'Eyes Captaincy' : wantsVC ? 'Eyes VC' : 'Squad Role',
                                                    wantsRest ? 'May demand Flex-Rest' : 'Full Schedule',
                                                ].join(' · ')}
                                            </div>
                                            <button
                                                type="button"
                                                disabled={isCapReached}
                                                onClick={() => openNegotiation(p)}
                                                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                                            >
                                                <Handshake size={13} />
                                                <span>Pitch Deal</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: Breaking Direct Signing Drama & Franchise Quotas */}
                    <div className="lg:col-span-4 space-y-4">
                        <div className="broadcast-glass rounded-2xl p-4 space-y-2.5">
                            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-300">
                                <span className="flex items-center gap-1.5"><Sparkles size={14} /> Pre-Auction Drama Feed</span>
                                <span className="text-purple-200/70 font-normal">{directLogs.length} Deals</span>
                            </div>
                            {directLogs.length === 0 ? (
                                <p className="text-xs text-purple-200/70 py-2">
                                    No direct pre-auction deals completed yet. Pitch an offer or trigger rival AI deals.
                                </p>
                            ) : (
                                <div className="max-h-60 android-scroll divide-y divide-white/10 text-xs">
                                    {directLogs.map(log => (
                                        <div key={log.id} className="py-2.5 space-y-1">
                                            <div className="font-semibold text-white break-words">{log.headline}</div>
                                            <div className="text-[11px] text-purple-200/75 flex flex-wrap gap-x-2">
                                                <span>{log.teamName}</span>
                                                <span>·</span>
                                                <span className="text-emerald-300 font-mono">{formatPKR(log.priceCr)}</span>
                                                {log.rolePromise !== 'NONE' && (
                                                    <>
                                                        <span>·</span>
                                                        <span className="text-amber-300">{log.rolePromise === 'CAPTAIN' ? 'C' : 'VC'} Promised</span>
                                                    </>
                                                )}
                                                {log.allowOptionalRest && (
                                                    <>
                                                        <span>·</span>
                                                        <span className="text-cyan-300">Flex-Rest</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="broadcast-glass rounded-2xl p-4 space-y-2.5">
                            <div className="text-xs font-bold uppercase tracking-wider text-purple-200 flex items-center gap-1.5">
                                <Shield size={14} className="text-amber-300" />
                                <span>Franchise Direct Signing Status</span>
                            </div>
                            <div className="divide-y divide-white/10 text-xs">
                                {teams.map(t => {
                                    const c = directSignedCounts[t.id] || { national: 0, foreign: 0 };
                                    const isUser = t.id === userTeam?.id;
                                    return (
                                        <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <BroadcastTeamShield teamNameOrId={t.id} gameData={gameData} size="xs" />
                                                <div className="min-w-0">
                                                    <div className={`font-semibold truncate ${isUser ? 'text-emerald-300' : 'text-white'}`}>
                                                        {t.name} {isUser ? '(You)' : ''}
                                                    </div>
                                                    <div className="text-[11px] text-purple-200/70 font-mono tabular-nums">
                                                        Direct: {c.national}/{DIRECT_SIGN_MAX_NATIONAL}N · {c.foreign}/{DIRECT_SIGN_MAX_FOREIGN}F
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="font-mono tabular-nums text-amber-300 font-bold shrink-0">
                                                {formatPKR(t.purse)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Multi-Round Direct Negotiation Sheet / Modal */}
            {negotiation && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
                    <div className="broadcast-glass border border-amber-400/40 rounded-2xl w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden text-white shadow-2xl">
                        <div className="p-4 border-b border-white/15 flex items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                                    Direct Contract Table · Round {negotiation.round} of 3
                                </div>
                                <h3 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase truncate flex items-center gap-2">
                                    <CountryFlag nationality={negotiation.player.nationality} size="sm" />
                                    <span className="truncate">{negotiation.player.name}</span>
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setNegotiation(null)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                                aria-label="Close Negotiation"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 min-h-0 android-scroll p-4 space-y-4 text-xs sm:text-sm">
                            {/* Player Dialogue & Rival Status */}
                            <div className="p-3.5 rounded-xl bg-black/40 border border-white/15 space-y-2">
                                <div className="text-amber-200 font-medium leading-relaxed break-words">
                                    {negotiation.dialogue}
                                </div>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-purple-200/80 pt-1 border-t border-white/10">
                                    <span>Auction Base: <strong className="text-cyan-300">{formatPKR(getEffectiveBasePrice(negotiation.player, marqueeIds))}</strong></span>
                                    <span>Direct Ask (Max 40 Cr): <strong className="text-emerald-300">{formatPKR(negotiation.askingPriceCr)}</strong></span>
                                </div>
                                {negotiation.competingOffers.length > 0 && (
                                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                                        <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                                            Genuine Competing Offers ({negotiation.competingOffers.length})
                                        </div>
                                        <div className="space-y-1">
                                            {negotiation.competingOffers.map(co => (
                                                <div key={co.team.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white/5 border border-rose-400/25 rounded-lg px-2.5 py-1.5">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <BroadcastTeamShield teamNameOrId={co.team.id} gameData={gameData} size="xs" />
                                                        <span className="font-semibold text-white truncate">{co.team.name}</span>
                                                        <span className="text-purple-200/70">· {co.reason}</span>
                                                    </div>
                                                    <div className="font-mono text-rose-200 shrink-0">
                                                        <strong>{formatPKR(co.offerCr)}</strong>
                                                        {co.role !== 'NONE' && ` · ${co.role === 'CAPTAIN' ? 'C' : 'VC'}`}
                                                        {co.guaranteedXI && ' · XI'}
                                                        {co.flexRest && ' · Flex-Rest'}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {negotiation.status === 'OPEN' && (
                                <>
                                    {/* Custom PKR Offer */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-purple-100">Your PKR Offer</span>
                                            <span className="font-mono font-extrabold text-amber-300 text-base">
                                                {formatPKR(negotiation.offerAmountCr)}
                                            </span>
                                        </div>
                                        <input
                                            type="range"
                                            min={getEffectiveBasePrice(negotiation.player, marqueeIds)}
                                            max={Math.max(getEffectiveBasePrice(negotiation.player, marqueeIds), safeMaxPurseForUser)}
                                            step={0.25}
                                            value={negotiation.offerAmountCr}
                                            onChange={e =>
                                                setNegotiation(prev =>
                                                    prev ? { ...prev, offerAmountCr: roundToFiveLakhs(Number(e.target.value)) } : null
                                                )
                                            }
                                            className="w-full accent-amber-400 cursor-pointer"
                                        />
                                        <div className="flex flex-wrap items-center gap-2">
                                            {[0.5, 1, 2, 5].map(inc => (
                                                <button
                                                    key={inc}
                                                    type="button"
                                                    onClick={() =>
                                                        setNegotiation(prev =>
                                                            prev
                                                                ? {
                                                                      ...prev,
                                                                      offerAmountCr: Math.min(
                                                                          safeMaxPurseForUser,
                                                                          roundToFiveLakhs(prev.offerAmountCr + inc)
                                                                      ),
                                                                  }
                                                                : null
                                                        )
                                                    }
                                                    className="min-h-[38px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono font-bold cursor-pointer"
                                                >
                                                    +{formatPKR(inc)}
                                                </button>
                                            ))}
                                            <span className="text-[11px] text-purple-200/70 ml-auto font-mono">
                                                Safe Max: {formatPKR(safeMaxPurseForUser)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Per-Format Captaincy & Vice-Captaincy Matrix */}
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="font-bold text-purple-100">
                                                Format-Wise Captaincy &amp; VC Offer
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setNegotiation(prev => {
                                                            if (!prev) return null;
                                                            const next: Partial<Record<Format, DirectSigningRolePromise>> = {};
                                                            ALL_FORMATS_META.forEach(({ format }) => {
                                                                if (!promisedByFormat[format].captainName) next[format] = 'CAPTAIN';
                                                            });
                                                            return { ...prev, offerFormatRoles: next, offerRole: deriveOverallRole(next) };
                                                        })
                                                    }
                                                    className="px-2 py-1 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-bold text-amber-200 cursor-pointer hover:bg-amber-500/30"
                                                >
                                                    All Free C
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setNegotiation(prev => {
                                                            if (!prev) return null;
                                                            const next: Partial<Record<Format, DirectSigningRolePromise>> = {};
                                                            ALL_FORMATS_META.forEach(({ format }) => {
                                                                if (!promisedByFormat[format].vcName) next[format] = 'VICE_CAPTAIN';
                                                            });
                                                            return { ...prev, offerFormatRoles: next, offerRole: deriveOverallRole(next) };
                                                        })
                                                    }
                                                    className="px-2 py-1 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-bold text-cyan-200 cursor-pointer hover:bg-cyan-500/30"
                                                >
                                                    All Free VC
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setNegotiation(prev => (prev ? { ...prev, offerFormatRoles: {}, offerRole: 'NONE' } : null))
                                                    }
                                                    className="px-2 py-1 rounded bg-white/10 border border-white/15 text-[10px] font-bold text-slate-200 cursor-pointer hover:bg-white/20"
                                                >
                                                    Clear
                                                </button>
                                            </div>
                                        </div>
                                        <p className="text-[11px] text-purple-200/75">
                                            Assign different formats to different players (e.g. T20 C here, ODI C to another star) or stack all formats on one player.
                                        </p>
                                        <div className="space-y-1.5">
                                            {ALL_FORMATS_META.map(({ format, short, label }) => {
                                                const cur = negotiation.offerFormatRoles[format] || 'NONE';
                                                const capTaken = promisedByFormat[format].captainName;
                                                const vcTaken = promisedByFormat[format].vcName;
                                                return (
                                                    <div
                                                        key={format}
                                                        className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-black/30 border border-white/10"
                                                    >
                                                        <div className="min-w-[100px]">
                                                            <div className="text-xs font-extrabold text-white">
                                                                {short} <span className="text-purple-200/60 font-normal">· {label}</span>
                                                            </div>
                                                            {(capTaken || vcTaken) && (
                                                                <div className="text-[10px] text-amber-300/80">
                                                                    {capTaken ? `C: ${capTaken}` : ''}
                                                                    {capTaken && vcTaken ? ' · ' : ''}
                                                                    {vcTaken ? `VC: ${vcTaken}` : ''}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            {[
                                                                { id: 'NONE' as DirectSigningRolePromise, text: 'None', disabled: false },
                                                                { id: 'VICE_CAPTAIN' as DirectSigningRolePromise, text: 'VC', disabled: Boolean(vcTaken) },
                                                                { id: 'CAPTAIN' as DirectSigningRolePromise, text: 'Captain', disabled: Boolean(capTaken) },
                                                            ].map(btn => (
                                                                <button
                                                                    key={btn.id}
                                                                    type="button"
                                                                    disabled={btn.disabled}
                                                                    onClick={() =>
                                                                        setNegotiation(prev => {
                                                                            if (!prev) return null;
                                                                            const next = { ...prev.offerFormatRoles, [format]: btn.id };
                                                                            if (btn.id === 'NONE') delete next[format];
                                                                            return {
                                                                                ...prev,
                                                                                offerFormatRoles: next,
                                                                                offerRole: deriveOverallRole(next),
                                                                            };
                                                                        })
                                                                    }
                                                                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold border transition cursor-pointer disabled:opacity-35 ${
                                                                        cur === btn.id
                                                                            ? btn.id === 'CAPTAIN'
                                                                                ? 'bg-amber-400 text-slate-950 border-amber-300'
                                                                                : btn.id === 'VICE_CAPTAIN'
                                                                                    ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                                                                                    : 'bg-white/20 text-white border-white/30'
                                                                            : 'bg-white/5 text-purple-100 border-white/15 hover:bg-white/10'
                                                                    }`}
                                                                >
                                                                    {btn.text}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Playing Autonomy & Extra Contract Clause Options */}
                                    <div className="space-y-2">
                                        <div className="font-bold text-purple-100">Extra Contract Options &amp; Clauses</div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setNegotiation(prev =>
                                                        prev ? { ...prev, offerFlexRest: !prev.offerFlexRest } : null
                                                    )
                                                }
                                                className={`min-h-[46px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                                                    negotiation.offerFlexRest
                                                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                                                        : 'bg-white/5 border-white/15 text-purple-200/80'
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs flex items-center gap-1">
                                                        <Coffee size={13} />
                                                        <span>Optional Rest Clause</span>
                                                    </div>
                                                    <div className="text-[10px] opacity-80">1–2 match workload breaks</div>
                                                </div>
                                                <span className="text-[10px] font-black">{negotiation.offerFlexRest ? 'ON' : 'OFF'}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setNegotiation(prev =>
                                                        prev ? { ...prev, offerGuaranteedXI: !prev.offerGuaranteedXI } : null
                                                    )
                                                }
                                                className={`min-h-[46px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                                                    negotiation.offerGuaranteedXI
                                                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                                        : 'bg-white/5 border-white/15 text-purple-200/80'
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs">Guaranteed Playing XI</div>
                                                    <div className="text-[10px] opacity-80">First-choice starter promise (+2 Cr value)</div>
                                                </div>
                                                <span className="text-[10px] font-black">{negotiation.offerGuaranteedXI ? 'ON' : 'OFF'}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setNegotiation(prev =>
                                                        prev ? { ...prev, offerNoTrade: !prev.offerNoTrade } : null
                                                    )
                                                }
                                                className={`min-h-[46px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                                                    negotiation.offerNoTrade
                                                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                                        : 'bg-white/5 border-white/15 text-purple-200/80'
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs">No-Trade Protection</div>
                                                    <div className="text-[10px] opacity-80">Locked to franchise (+1.6 Cr value)</div>
                                                </div>
                                                <span className="text-[10px] font-black">{negotiation.offerNoTrade ? 'ON' : 'OFF'}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setNegotiation(prev =>
                                                        prev ? { ...prev, offerBrandAmb: !prev.offerBrandAmb } : null
                                                    )
                                                }
                                                className={`min-h-[46px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                                                    negotiation.offerBrandAmb
                                                        ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-100'
                                                        : 'bg-white/5 border-white/15 text-purple-200/80'
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs">Brand Ambassador</div>
                                                    <div className="text-[10px] opacity-80">Sponsor face perk (+1.8 Cr value)</div>
                                                </div>
                                                <span className="text-[10px] font-black">{negotiation.offerBrandAmb ? 'ON' : 'OFF'}</span>
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                            <div className="p-2 rounded-xl bg-black/30 border border-white/10 space-y-1">
                                                <div className="text-[10px] font-bold uppercase text-purple-200/80">Role Slot Guarantee</div>
                                                <div className="grid grid-cols-3 gap-1">
                                                    {([
                                                        { id: 'NONE', label: 'Flexible' },
                                                        { id: 'TOP_ORDER', label: 'Top Order' },
                                                        { id: 'MIDDLE_ORDER', label: 'Finisher' },
                                                    ] as const).map(slot => (
                                                        <button
                                                            key={slot.id}
                                                            type="button"
                                                            onClick={() =>
                                                                setNegotiation(prev => (prev ? { ...prev, offerBattingSlot: slot.id } : null))
                                                            }
                                                            className={`min-h-[32px] px-2 rounded text-[10px] font-bold border cursor-pointer ${
                                                                negotiation.offerBattingSlot === slot.id
                                                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                                                    : 'bg-white/5 text-purple-100 border-white/15'
                                                            }`}
                                                        >
                                                            {slot.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="p-2 rounded-xl bg-black/30 border border-white/10 space-y-1">
                                                <div className="text-[10px] font-bold uppercase text-purple-200/80">Title &amp; Award Bonus</div>
                                                <div className="grid grid-cols-3 gap-1">
                                                    {[0, 2, 5].map(bonusCr => (
                                                        <button
                                                            key={bonusCr}
                                                            type="button"
                                                            onClick={() =>
                                                                setNegotiation(prev => (prev ? { ...prev, offerPerfBonusCr: bonusCr } : null))
                                                            }
                                                            className={`min-h-[32px] px-2 rounded text-[10px] font-bold border cursor-pointer ${
                                                                negotiation.offerPerfBonusCr === bonusCr
                                                                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                                                                    : 'bg-white/5 text-purple-100 border-white/15'
                                                            }`}
                                                        >
                                                            {bonusCr === 0 ? 'None' : `+${bonusCr} Cr`}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}

                            {errorMsg && (
                                <div className="p-2.5 rounded-lg bg-rose-500/20 border border-rose-400/50 text-rose-100 text-xs">
                                    {errorMsg}
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t border-white/15 flex flex-wrap items-center justify-end gap-2 shrink-0 bg-black/30">
                            {negotiation.status === 'OPEN' ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setNegotiation(null)}
                                        className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                                    >
                                        Walk Away
                                    </button>
                                    <button
                                        type="button"
                                        onClick={submitUserPitch}
                                        className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider cursor-pointer"
                                    >
                                        {negotiation.round === 1 ? 'Submit Pitch' : `Counter Round ${negotiation.round}`}
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setNegotiation(null)}
                                    className="min-h-[44px] px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs uppercase tracking-wider cursor-pointer"
                                >
                                    Back to War Room
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DirectSigningStage;
