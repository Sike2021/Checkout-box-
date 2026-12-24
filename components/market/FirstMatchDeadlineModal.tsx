import React, { useState } from 'react';
import { GameData } from '../../types';
import { formatINR } from '../../utils/market/marketRules';
import { ensureTransferMarketState } from '../../utils/market/transferMarketEngine';
import { getRoleFullName } from '../../utils';
import { CheckCircle2, XCircle, ArrowRightLeft, Newspaper, ChevronDown, ChevronUp, Users } from 'lucide-react';

interface FirstMatchDeadlineModalProps {
    gameData: GameData;
    onConfirmFirstMatch: () => void;
    onOpenTransferCentre?: () => void;
}

export const FirstMatchDeadlineModal: React.FC<FirstMatchDeadlineModalProps> = ({
    gameData,
    onConfirmFirstMatch,
    onOpenTransferCentre,
}) => {
    const market = ensureTransferMarketState(gameData);
    const [expandedTeamId, setExpandedTeamId] = useState<string | null>(gameData.userTeamId);

    const completed = market.completedTransfers.filter(t => t.season === gameData.currentSeason);
    const rejected = market.rejectedOffers.filter(o => o.season === gameData.currentSeason);
    const bulletins = market.bulletins.filter(b => b.season === gameData.currentSeason);

    return (
        <div className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6">
            <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-5xl max-h-[92dvh] flex flex-col text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="p-4 sm:p-5 md:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                        <div className="text-xs font-medium text-amber-600 dark:text-amber-400">
                            Season {gameData.currentSeason} · Transfer Deadline Day Presentation &amp; Final Lock
                        </div>
                        <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold mt-1 break-words">
                            Pre-Match 1 Transfer Window Wrap &amp; Squad Confirmation
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 break-words">
                            Review all completed deals, collapsed negotiations, updated franchise purses, and final 18-man squads before Match 1 begins.
                        </p>
                    </div>
                    {onOpenTransferCentre && (
                        <button
                            type="button"
                            onClick={onOpenTransferCentre}
                            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
                        >
                            Return to Transfer Centre
                        </button>
                    )}
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 min-h-0 android-scroll p-4 sm:p-5 md:p-6 space-y-5">
                    {/* Summary KPI Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                            <div className="text-xs font-sans text-slate-500">Completed Transfers</div>
                            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{completed.length}</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                            <div className="text-xs font-sans text-slate-500">Rejected / Failed Deals</div>
                            <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-0.5">{rejected.length}</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                            <div className="text-xs font-sans text-slate-500">Deadline Bulletins</div>
                            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">{bulletins.length}</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                            <div className="text-xs font-sans text-slate-500">League Franchises</div>
                            <div className="text-2xl font-bold mt-0.5">{gameData.teams.length}</div>
                        </div>
                    </div>

                    {/* Completed Transfers & Rejected Negotiations */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                            <div className="flex items-center gap-2 text-sm font-semibold">
                                <CheckCircle2 size={16} className="text-emerald-500" />
                                <span>Important Completed Transfers</span>
                            </div>
                            {completed.length === 0 ? (
                                <p className="text-xs text-slate-500">No inter-team or free-agent transfers completed prior to Match 1.</p>
                            ) : (
                                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                    {completed.map(tr => (
                                        <div key={tr.id} className="py-2.5 space-y-1">
                                            <div className="font-semibold">{tr.headline}</div>
                                            <div className="text-slate-500 dark:text-slate-400">
                                                {tr.fromTeamName} ⇄ {tr.toTeamName}
                                                {tr.movedToFromTeamNames.length > 0 ? ` · Acquired: ${tr.movedToFromTeamNames.join(', ')}` : ''}
                                                {tr.movedToToTeamNames.length > 0 ? ` · Sent: ${tr.movedToToTeamNames.join(', ')}` : ''}
                                                {tr.netCashFromProposer !== 0 ? ` · Cash: ${formatINR(Math.abs(tr.netCashFromProposer))}` : ''}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                            <div className="flex items-center gap-2 text-sm font-semibold">
                                <XCircle size={16} className="text-red-500" />
                                <span>Rejected Offers &amp; Failed Negotiations</span>
                            </div>
                            {rejected.length === 0 ? (
                                <p className="text-xs text-slate-500">No rejected or collapsed deals recorded this window.</p>
                            ) : (
                                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                    {rejected.slice(0, 12).map(off => (
                                        <div key={off.id} className="py-2.5 space-y-1">
                                            <div className="font-semibold">
                                                {off.fromTeamName} → {off.toTeamName} ({off.status === 'PLAYER_BLOCKED' ? 'Player Blocked' : 'Rejected'})
                                            </div>
                                            <div className="text-slate-500 dark:text-slate-400">
                                                {off.rejectionReason || 'Clubs failed to agree terms before deadline.'}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Final Transfer Announcements */}
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                            <Newspaper size={16} className="text-amber-500" />
                            <span>Final Deadline Day Press Announcements</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                            {bulletins.slice(0, 6).map(b => (
                                <div key={b.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                                    <div className="font-semibold text-amber-600 dark:text-amber-400">{b.tag} · {b.timestamp}</div>
                                    <div className="font-medium mt-0.5">{b.headline}</div>
                                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">{b.detail}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* All Franchises Final Updated Squads & Remaining Purses */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                            <Users size={16} className="text-emerald-500" />
                            <span>Franchise Updated Squads &amp; Remaining Purses</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {gameData.teams.map(team => {
                                const nat = team.squad.filter(p => !p.isForeign).length;
                                const frg = team.squad.filter(p => p.isForeign).length;
                                const expanded = expandedTeamId === team.id;
                                return (
                                    <div key={team.id} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                                        <button
                                            type="button"
                                            onClick={() => setExpandedTeamId(expanded ? null : team.id)}
                                            className="w-full p-3.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                                        >
                                            <div>
                                                <div className="text-sm font-semibold">
                                                    {team.name} {team.id === gameData.userTeamId ? '(Your Franchise)' : ''}
                                                </div>
                                                <div className="text-xs text-slate-500 font-mono tabular-nums">
                                                    {team.squad.length}/24 Players · {nat}N / {frg}F
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                <span className="font-mono tabular-nums text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                                    {formatINR(team.purse)}
                                                </span>
                                                {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                            </div>
                                        </button>
                                        {expanded && (
                                            <div className="border-t border-slate-200 dark:border-slate-800 p-3 max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                                                {team.squad.map(p => (
                                                    <div key={p.id} className="py-1.5 flex items-center justify-between">
                                                        <span>
                                                            <strong className="font-medium">{p.name}</strong>{' '}
                                                            <span className="text-slate-500">({p.isForeign ? p.nationality : 'National'} · {getRoleFullName(p.role)})</span>
                                                        </span>
                                                        <span className="font-mono tabular-nums text-slate-500">
                                                            OVR {Math.max(p.battingSkill, p.secondarySkill)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Mandatory Confirmation Footer */}
                <div className="p-3.5 sm:p-4 md:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                        Confirming locks Pre-Season Window for Season {gameData.currentSeason} and begins Match 1.
                    </div>
                    <button
                        type="button"
                        onClick={onConfirmFirstMatch}
                        className="min-h-[48px] px-5 sm:px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs sm:text-sm tracking-wide transition-colors text-center shrink-0 cursor-pointer"
                    >
                        OK – CONTINUE TO FIRST MATCH
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FirstMatchDeadlineModal;
