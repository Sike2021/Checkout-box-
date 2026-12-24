import React, { useState, useMemo } from 'react';
import { GameData, Player } from '../../types';
import { formatINR, roundToFiveLakhs } from '../../utils/market/marketRules';
import {
    determineDealType,
    getPreSemifinalZeroMatchPlayers,
    submitTransferOffer,
} from '../../utils/market/transferMarketEngine';
import { getRoleFullName } from '../../utils';
import { ArrowRightLeft, CheckCircle2, ShieldAlert, X } from 'lucide-react';

interface PreSemifinalExchangeModalProps {
    gameData: GameData;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
    onCompleteAndContinue: () => void;
    showFeedback: (msg: string, type?: 'success' | 'error') => void;
}

export const PreSemifinalExchangeModal: React.FC<PreSemifinalExchangeModalProps> = ({
    gameData,
    setGameData,
    onCompleteAndContinue,
    showFeedback,
}) => {
    const userTeam = useMemo(
        () => gameData.teams.find(t => t.id === gameData.userTeamId) || gameData.teams[0],
        [gameData]
    );
    const rivalTeams = useMemo(
        () => gameData.teams.filter(t => t.id !== userTeam.id),
        [gameData.teams, userTeam.id]
    );

    const [partnerTeamId, setPartnerTeamId] = useState<string>(rivalTeams[0]?.id || '');
    const [selectedOfferedIds, setSelectedOfferedIds] = useState<string[]>([]);
    const [selectedRequestedIds, setSelectedRequestedIds] = useState<string[]>([]);
    const [cashFromUser, setCashFromUser] = useState<number>(0);
    const [statusNote, setStatusNote] = useState<string | null>(null);

    const partnerTeam = useMemo(
        () => gameData.teams.find(t => t.id === partnerTeamId) || rivalTeams[0],
        [gameData.teams, partnerTeamId, rivalTeams]
    );

    const userEligiblePlayers = useMemo(
        () => getPreSemifinalZeroMatchPlayers(gameData, userTeam.id),
        [gameData, userTeam.id]
    );
    const partnerEligiblePlayers = useMemo(
        () => (partnerTeam ? getPreSemifinalZeroMatchPlayers(gameData, partnerTeam.id) : []),
        [gameData, partnerTeam]
    );

    const toggleId = (list: string[], setList: (next: string[]) => void, id: string) => {
        setList(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
    };

    const handleSubmitExchange = () => {
        if (!partnerTeam) return;
        const result = submitTransferOffer(gameData, {
            fromTeamId: userTeam.id,
            toTeamId: partnerTeam.id,
            offeredPlayerIds: selectedOfferedIds,
            requestedPlayerIds: selectedRequestedIds,
            cashFromProposer: roundToFiveLakhs(cashFromUser),
            isPreSemifinal: true,
        });

        setGameData(result.updated);
        setStatusNote(result.feedback);
        if (result.accepted) {
            showFeedback(result.feedback, 'success');
            setSelectedOfferedIds([]);
            setSelectedRequestedIds([]);
            setCashFromUser(0);
        } else {
            showFeedback(result.feedback, 'error');
        }
    };

    return (
        <div className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6">
            <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-5xl max-h-[92dvh] flex flex-col text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                        <div className="text-xs font-medium text-amber-600 dark:text-amber-400">
                            {gameData.currentFormat} · Pre-Semifinal Special Player Exchange Window
                        </div>
                        <h2 className="font-display text-xl sm:text-2xl font-bold mt-0.5 break-words">
                            Bench-Only Semifinal Exchange (0 Season Matches Played)
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 break-words">
                            Strict Rule: Only players who have played 0 matches during Season {gameData.currentSeason} are eligible before Semi-Final squad lock.
                        </p>
                    </div>
                    <div className="sm:text-right font-mono tabular-nums text-xs shrink-0">
                        <div className="text-slate-500">Your Purse</div>
                        <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">{formatINR(userTeam.purse)}</div>
                    </div>
                </div>

                <div className="flex-1 min-h-0 android-scroll p-4 sm:p-5 space-y-4">
                    {statusNote && (
                        <div className="p-3 rounded-xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 text-xs font-medium text-amber-800 dark:text-amber-200">
                            {statusNote}
                        </div>
                    )}

                    {/* Partner Franchise Selector */}
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-slate-500 mr-1">Trade Partner:</span>
                        {rivalTeams.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                    setPartnerTeamId(t.id);
                                    setSelectedRequestedIds([]);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                                    partnerTeam?.id === t.id
                                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                {t.name} ({getPreSemifinalZeroMatchPlayers(gameData, t.id).length} Eligible)
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Your Eligible Players */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
                            <div className="text-xs font-semibold">
                                Your 0-Match Eligible Players ({userEligiblePlayers.length})
                            </div>
                            {userEligiblePlayers.length === 0 ? (
                                <p className="text-xs text-slate-500 py-4">All squad players have appeared this season.</p>
                            ) : (
                                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                    {userEligiblePlayers.map(p => {
                                        const picked = selectedOfferedIds.includes(p.id);
                                        return (
                                            <button
                                                key={p.id}
                                                type="button"
                                                onClick={() => toggleId(selectedOfferedIds, setSelectedOfferedIds, p.id)}
                                                className={`w-full py-2 px-2 flex items-center justify-between text-left rounded cursor-pointer ${
                                                    picked ? 'bg-amber-50 dark:bg-amber-950/30 font-semibold' : ''
                                                }`}
                                            >
                                                <span>
                                                    {p.name} · <span className="text-slate-500">{p.isForeign ? p.nationality : 'Local'} · {getRoleFullName(p.role)}</span>
                                                </span>
                                                <span className="font-mono">{picked ? 'Selected' : `OVR ${Math.max(p.battingSkill, p.secondarySkill)}`}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Partner Eligible Players */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
                            <div className="text-xs font-semibold">
                                {partnerTeam?.name} 0-Match Eligible Players ({partnerEligiblePlayers.length})
                            </div>
                            {partnerEligiblePlayers.length === 0 ? (
                                <p className="text-xs text-slate-500 py-4">No 0-match players available on this franchise.</p>
                            ) : (
                                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                    {partnerEligiblePlayers.map(p => {
                                        const picked = selectedRequestedIds.includes(p.id);
                                        return (
                                            <button
                                                key={p.id}
                                                type="button"
                                                onClick={() => toggleId(selectedRequestedIds, setSelectedRequestedIds, p.id)}
                                                className={`w-full py-2 px-2 flex items-center justify-between text-left rounded cursor-pointer ${
                                                    picked ? 'bg-emerald-50 dark:bg-emerald-950/30 font-semibold' : ''
                                                }`}
                                            >
                                                <span>
                                                    {p.name} · <span className="text-slate-500">{p.isForeign ? p.nationality : 'Local'} · {getRoleFullName(p.role)}</span>
                                                </span>
                                                <span className="font-mono">{picked ? 'Selected' : `OVR ${Math.max(p.battingSkill, p.secondarySkill)}`}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Cash Balancing & Submit */}
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3 text-xs">
                            <label htmlFor="semi-cash" className="font-medium">
                                Cash Adjustment (+ You Pay / - You Receive):
                            </label>
                            <input
                                id="semi-cash"
                                type="number"
                                step={0.5}
                                value={cashFromUser}
                                onChange={e => setCashFromUser(parseFloat(e.target.value) || 0)}
                                className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                            />
                            <span className="font-mono text-slate-500">{formatINR(cashFromUser)}</span>
                        </div>
                        <button
                            type="button"
                            disabled={selectedRequestedIds.length === 0 || selectedOfferedIds.length === 0}
                            onClick={handleSubmitExchange}
                            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                            <ArrowRightLeft size={14} />
                            <span>Propose Semifinal Exchange ({determineDealType(selectedOfferedIds.length, selectedRequestedIds.length, cashFromUser).replace(/_/g, ' ')})</span>
                        </button>
                    </div>
                </div>

                <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
                    <span className="text-xs text-slate-500">All players who already played this season are automatically blocked.</span>
                    <button
                        type="button"
                        onClick={onCompleteAndContinue}
                        className="min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                        <CheckCircle2 size={15} />
                        <span>Lock Squads &amp; Proceed to Semifinals</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PreSemifinalExchangeModal;
