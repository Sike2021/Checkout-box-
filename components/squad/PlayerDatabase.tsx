
import React, { useState, useMemo } from 'react';
import { GameData, Player, PlayerRole } from '../../types';
import { getRoleColor, getRoleFullName } from '../../utils';
import { isAssociateNation } from '../../utils/market/marketRules';
import { generateProceduralAvatar } from '../../utils/players/kitManager';
import { Icons } from '../ui/Icons';
import { BroadcastBackdrop, CountryFlag } from '../match/BroadcastGraphics';

interface PlayerDatabaseProps {
    gameData: GameData;
    onAddPlayer: () => void;
    onViewPlayer: (player: Player) => void;
    onEditPlayer?: (player: Player) => void;
}

const PlayerDatabase: React.FC<PlayerDatabaseProps> = ({ gameData, onAddPlayer, onViewPlayer, onEditPlayer }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState<PlayerRole | 'ALL'>('ALL');
    const [sortBy, setSortBy] = useState<'skill' | 'name'>('skill');
    const [showOnlyForeign, setShowOnlyForeign] = useState(false);
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'SOLD' | 'UNSOLD'>('ALL');
    const [teamFilter, setTeamFilter] = useState<string>('ALL');

    // Map each player to the team that picked them
    const playerTeamMap = useMemo(() => {
        const map = new Map<string, { teamId: string; teamName: string; primaryColor?: string }>();
        (gameData.teams || []).forEach(team => {
            (team.squad || []).forEach(p => {
                map.set(p.id, { teamId: team.id, teamName: team.name, primaryColor: team.primaryColor });
            });
        });
        return map;
    }, [gameData.teams]);

    // Map captain, vice captain, and roles across teams
    const playerRoleDesignations = useMemo(() => {
        const map = new Map<string, { isCaptain?: boolean; isVC?: boolean; teamName?: string }>();
        (gameData.teams || []).forEach(t => {
            if (t.captainId) map.set(t.captainId, { ...map.get(t.captainId), isCaptain: true, teamName: t.name });
            if (t.viceCaptainId) map.set(t.viceCaptainId, { ...map.get(t.viceCaptainId), isVC: true, teamName: t.name });
            if (t.captains) {
                Object.values(t.captains).forEach(cid => {
                    if (cid) map.set(cid, { ...map.get(cid), isCaptain: true, teamName: t.name });
                });
            }
            if (t.viceCaptains) {
                Object.values(t.viceCaptains).forEach(vcid => {
                    if (vcid) map.set(vcid, { ...map.get(vcid), isVC: true, teamName: t.name });
                });
            }
        });
        return map;
    }, [gameData.teams]);

    // Counts for stats
    const { soldCount, unsoldCount } = useMemo(() => {
        let sold = 0;
        let unsold = 0;
        gameData.allPlayers.forEach(p => {
            if (playerTeamMap.has(p.id) || p.teamName) {
                sold++;
            } else {
                unsold++;
            }
        });
        return { soldCount: sold, unsoldCount: unsold };
    }, [gameData.allPlayers, playerTeamMap]);

    const filteredPlayers = useMemo(() => {
        return gameData.allPlayers.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                 (p.nationality && p.nationality.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesRole = roleFilter === 'ALL' || p.role === roleFilter;
            const matchesForeign = !showOnlyForeign || p.isForeign;
            
            const isSold = playerTeamMap.has(p.id) || !!p.teamName;
            const matchesStatus = statusFilter === 'ALL' 
                ? true 
                : statusFilter === 'SOLD' 
                    ? isSold 
                    : !isSold;

            const playerTeam = playerTeamMap.get(p.id);
            const matchesTeam = teamFilter === 'ALL'
                ? true
                : (playerTeam?.teamId === teamFilter || playerTeam?.teamName === teamFilter || p.teamName === teamFilter);

            return matchesSearch && matchesRole && matchesForeign && matchesStatus && matchesTeam;
        }).sort((a, b) => {
            if (sortBy === 'skill') {
                return (b.battingSkill + b.secondarySkill) - (a.battingSkill + a.secondarySkill);
            }
            return a.name.localeCompare(b.name);
        });
    }, [gameData.allPlayers, searchTerm, roleFilter, sortBy, showOnlyForeign, statusFilter, teamFilter, playerTeamMap]);

    const groupedPlayers = useMemo(() => {
        // Group by nationality
        const groups: Record<string, Player[]> = {};
        filteredPlayers.forEach(p => {
            const rawNat = (p.nationality || '').trim();
            const nat = !p.isForeign && (!rawNat || ['local', 'national', 'domestic'].includes(rawNat.toLowerCase()))
                ? 'Pakistan'
                : (rawNat || 'Pakistan');
            if (!groups[nat]) groups[nat] = [];
            groups[nat].push(p);
        });

        return groups;
    }, [filteredPlayers]);

    const nationalities = useMemo(() => 
        Object.keys(groupedPlayers).sort((a, b) => a.localeCompare(b))
    , [groupedPlayers]);

    return (
        <div className="h-full flex flex-col bg-[#0d051f] text-white">
            <header className="broadcast-studio-bg p-4 border-b border-white/15">
                <div className="flex justify-between items-center mb-3">
                    <div>
                        <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">Global Scouting Registry</div>
                        <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white">Player Database</h2>
                        <p className="text-[10px] text-purple-200/75 font-bold uppercase tracking-widest mt-0.5 tabular-nums">
                            Total: {gameData.allPlayers.length} • Sold: {soldCount} • Unsold: {unsoldCount}
                        </p>
                    </div>
                    <button 
                        onClick={onAddPlayer}
                        className="bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white p-2 rounded-lg shadow-lg transition-all active:scale-95"
                        title="Add New Player"
                    >
                        <Icons.PlusCircle />
                    </button>
                </div>

                <div className="space-y-3">
                    {/* Search Bar */}
                    <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                             <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                             </svg>
                        </span>
                        <input 
                            type="text" 
                            placeholder="Search world talent by name or country..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all text-white placeholder-slate-500"
                        />
                    </div>

                    {/* Sold / Unsold / All Status Tabs */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => { setStatusFilter('ALL'); setTeamFilter('ALL'); }}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-black uppercase transition-all border ${
                                statusFilter === 'ALL'
                                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-sm'
                                    : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200'
                            }`}
                        >
                            All ({gameData.allPlayers.length})
                        </button>
                        <button
                            onClick={() => setStatusFilter('SOLD')}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-black uppercase transition-all border ${
                                statusFilter === 'SOLD'
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                                    : 'bg-slate-800/80 text-emerald-400/80 border-slate-700 hover:text-emerald-300'
                            }`}
                        >
                            Picked / Sold ({soldCount})
                        </button>
                        <button
                            onClick={() => { setStatusFilter('UNSOLD'); setTeamFilter('ALL'); }}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-black uppercase transition-all border ${
                                statusFilter === 'UNSOLD'
                                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                                    : 'bg-slate-800/80 text-amber-400/80 border-slate-700 hover:text-amber-300'
                            }`}
                        >
                            Unsold ({unsoldCount})
                        </button>
                    </div>

                    {/* Team Filter Pills (when status is SOLD or ALL) */}
                    {(statusFilter === 'SOLD' || statusFilter === 'ALL') && gameData.teams && gameData.teams.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide text-xs">
                            <span className="text-slate-500 text-[10px] font-black uppercase shrink-0">Team:</span>
                            <button
                                onClick={() => setTeamFilter('ALL')}
                                className={`px-2.5 py-1 rounded-md text-[10px] font-bold shrink-0 transition-all border ${
                                    teamFilter === 'ALL'
                                        ? 'bg-teal-400 text-slate-950 border-teal-300 font-black'
                                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                                }`}
                            >
                                All Teams
                            </button>
                            {gameData.teams.map(team => (
                                <button
                                    key={team.id}
                                    onClick={() => setTeamFilter(team.id)}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold shrink-0 transition-all border ${
                                        teamFilter === team.id
                                            ? 'bg-teal-400 text-slate-950 border-teal-300 font-black'
                                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                                    }`}
                                >
                                    {team.name} ({team.squad?.length || 0})
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Role Filter & Foreign Toggle */}
                    <div className="flex gap-2 items-center">
                        <div className="flex-1 flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
                            {(['ALL', ...Object.values(PlayerRole)] as const).map(role => (
                                <button
                                    key={role}
                                    onClick={() => setRoleFilter(role)}
                                    className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase whitespace-nowrap border transition-all ${
                                        roleFilter === role 
                                        ? 'bg-teal-500 border-teal-400 text-slate-950' 
                                        : 'bg-slate-800 border-slate-700 text-slate-400'
                                    }`}
                                >
                                    {role === 'ALL' ? 'All Roles' : getRoleFullName(role as PlayerRole)}
                                </button>
                            ))}
                        </div>
                        <button 
                            onClick={() => setShowOnlyForeign(!showOnlyForeign)}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase whitespace-nowrap border transition-all shrink-0 ${
                                showOnlyForeign 
                                ? 'bg-pink-600 border-pink-500 text-white' 
                                : 'bg-slate-800 border-slate-700 text-slate-400'
                            }`}
                        >
                            Foreign ✈️
                        </button>
                    </div>

                    {/* Sort Selector */}
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-500 pt-0.5">
                        <span>Showing {filteredPlayers.length} Players</span>
                        <div className="flex items-center gap-3">
                            <span className="text-slate-600">Sort:</span>
                            <button 
                                onClick={() => setSortBy('skill')}
                                className={sortBy === 'skill' ? 'text-teal-400 font-black' : 'hover:text-slate-300'}
                            >
                                Skill
                            </button>
                            <button 
                                onClick={() => setSortBy('name')}
                                className={sortBy === 'name' ? 'text-teal-400 font-black' : 'hover:text-slate-300'}
                            >
                                Name
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {nationalities.length > 0 ? nationalities.map(nat => (
                    <div key={nat} className="space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="h-px bg-white/15 flex-1"></div>
                            <h3 className="font-broadcast text-sm font-extrabold uppercase tracking-wider text-purple-100 flex items-center gap-2">
                                <CountryFlag nationality={nat} size="xs" />
                                <span>{nat}</span>
                                <span className="text-[11px] font-mono-tab text-amber-400">({groupedPlayers[nat].length})</span>
                            </h3>
                            <div className="h-px bg-white/15 flex-1"></div>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                            {groupedPlayers[nat].map(player => {
                                const teamAssignment = playerTeamMap.get(player.id) || (player.teamName ? { teamName: player.teamName, teamId: '' } : null);
                                const isSold = !!teamAssignment;
                                const roleInfo = playerRoleDesignations.get(player.id);

                                return (
                                    <div 
                                        key={player.id}
                                        onClick={() => onViewPlayer(player)}
                                        className="group bg-slate-900 border border-slate-800 p-3 rounded-2xl flex items-center justify-between hover:border-teal-500/50 hover:bg-slate-900/80 transition-all cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            {/* Player Image / Procedural Avatar */}
                                            <div className="w-11 h-11 rounded-2xl overflow-hidden bg-slate-800 flex items-center justify-center text-lg shadow-md shrink-0 border border-slate-700/80">
                                                <img 
                                                    src={player.image || generateProceduralAvatar(player)} 
                                                    alt={player.name} 
                                                    className="w-full h-full object-cover" 
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                {/* Player Name at top with small font & prominent badges */}
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <CountryFlag nationality={!player.isForeign && (!player.nationality || ['local', 'national', 'domestic'].includes(player.nationality.trim().toLowerCase())) ? 'Pakistan' : (player.nationality || 'Pakistan')} size="xs" />
                                                    <span className="font-broadcast text-base text-white group-hover:text-amber-300 transition-colors truncate tracking-wide uppercase">
                                                        {player.name}
                                                    </span>

                                                    {/* Captain / VC / WK / Opener Badges right top */}
                                                    {roleInfo?.isCaptain && (
                                                        <span className="bg-yellow-500 text-[8px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                            <span>⭐ Captain</span>
                                                        </span>
                                                    )}
                                                    {roleInfo?.isVC && (
                                                        <span className="bg-amber-600 text-[8px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                            <span>🎖️ VC</span>
                                                        </span>
                                                    )}
                                                    {player.role === PlayerRole.WICKET_KEEPER && (
                                                        <span className="bg-purple-600 text-[8px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                            <span>🧤 WK</span>
                                                        </span>
                                                    )}
                                                    {player.isOpener && (
                                                        <span className="bg-teal-600 text-[8px] font-black px-1.5 py-0.5 rounded text-white flex items-center gap-0.5 shadow-sm shrink-0">
                                                            <span>🏏 Opener</span>
                                                        </span>
                                                    )}
                                                </div>
                                                
                                                {/* Details & Status Badges */}
                                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${getRoleColor(player.role)}`}>
                                                        {getRoleFullName(player.role)}
                                                    </span>
                                                    
                                                    {/* Sold vs Unsold Status Badge */}
                                                    {isSold ? (
                                                        <span className="text-[8px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-black uppercase">
                                                            ✓ Sold: {teamAssignment.teamName}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[8px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded font-black uppercase">
                                                            ○ Unsold / Available
                                                        </span>
                                                    )}

                                                    {/* Nationality Type */}
                                                    {player.isForeign ? (
                                                        isAssociateNation(player.nationality) ? (
                                                            <span className="text-[8px] bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded font-black">🌐 Assoc</span>
                                                        ) : (
                                                            <span className="text-[8px] bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded font-black">✈️ Foreign</span>
                                                        )
                                                    ) : (
                                                        <span className="text-[8px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded font-black">🏠 National</span>
                                                    )}

                                                    <span className="text-[9px] text-slate-500 font-bold uppercase">
                                                        {player.style === 'A' ? 'Aggressive' : player.style === 'D' ? 'Defensive' : 'Balanced'}
                                                    </span>
                                                    <span className="text-[9px] text-slate-400 font-bold">
                                                        Age {player.age} • Bat {player.battingSkill} • Bowl {player.secondarySkill}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0 ml-2">
                                            <div className="text-right">
                                                <p className="text-xs font-black text-teal-400">{Math.max(player.battingSkill, player.secondarySkill)}</p>
                                                <p className="text-[8px] text-slate-500 uppercase font-black">Rating</p>
                                            </div>
                                            {onEditPlayer && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onEditPlayer(player);
                                                    }}
                                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-teal-500 hover:text-slate-950 text-slate-400 transition-all cursor-pointer"
                                                    title="Edit Player & Stats"
                                                >
                                                    ✏️
                                                </button>
                                            )}
                                            <div className="text-slate-700 group-hover:text-teal-500 transition-colors">
                                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-4 pt-20">
                        <Icons.Database className="h-12 w-12 opacity-20" />
                        <p className="text-sm font-bold uppercase tracking-widest">No players found</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PlayerDatabase;
