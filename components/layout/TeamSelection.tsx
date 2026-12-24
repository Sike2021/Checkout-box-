
import React from 'react';
import { TEAMS } from '../../data';
import { BroadcastBackdrop, BroadcastTeamShield } from '../match/BroadcastGraphics';
import { getTeamShortCode } from '../../utils/match/matchHelpers';

interface TeamSelectionProps {
    onTeamSelected: (teamId: string) => void;
    theme: 'light' | 'dark';
}

const TeamSelection: React.FC<TeamSelectionProps> = ({ onTeamSelected }) => {
    const mainTeams = TEAMS.filter(t => !t.isYouthTeam);
    const devTeams = TEAMS.filter(t => t.isYouthTeam);

    const renderTeamGrid = (teams: typeof TEAMS, label: string, accent: string) => (
        <div className="mb-6">
            <div className="flex items-center gap-2 mb-3 px-1">
                <div className={`w-1.5 h-5 rounded-sm ${accent}`} />
                <h3 className="font-broadcast text-base font-extrabold uppercase tracking-wider text-white">{label}</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
                {teams.map(team => (
                    <button
                        type="button"
                        key={team.id}
                        onClick={() => onTeamSelected(team.id)}
                        className="broadcast-glass broadcast-chamfer-br border border-white/15 hover:border-amber-400/60 overflow-hidden text-left transition-all duration-200 active:scale-[0.98] group shadow-lg"
                    >
                        <div
                            className="h-2 w-full"
                            style={{ background: `linear-gradient(90deg, ${team.primaryColor || '#1e1b4b'}, ${team.secondaryColor || '#be185d'})` }}
                        />
                        <div className="p-3.5 flex flex-col items-center text-center gap-2.5">
                            <BroadcastTeamShield teamNameOrId={team.id} size="md" />
                            <div>
                                <h4 className="font-broadcast text-base font-extrabold uppercase tracking-wide text-white group-hover:text-amber-300 transition-colors leading-tight">
                                    {team.name}
                                </h4>
                                <div className="text-[10px] font-mono-tab font-bold uppercase tracking-widest text-purple-200/70 mt-0.5">
                                    {getTeamShortCode(team.name)}
                                </div>
                            </div>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );

    return (
        <BroadcastBackdrop className="h-full overflow-y-auto p-5 text-white">
            <div className="max-w-xl mx-auto">
                <div className="text-center mb-6 pt-2">
                    <div className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-400 mb-1">
                        Career Franchise Selection
                    </div>
                    <h2 className="font-broadcast text-4xl font-extrabold uppercase tracking-wide text-white drop-shadow">
                        Select Your Franchise
                    </h2>
                </div>

                {renderTeamGrid(mainTeams, 'Main League Franchises', 'bg-fuchsia-500')}
                {devTeams.length > 0 && renderTeamGrid(devTeams, 'Development Teams', 'bg-amber-400')}
            </div>
        </BroadcastBackdrop>
    );
};

export default TeamSelection;
