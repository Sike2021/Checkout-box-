import React, { useEffect } from 'react';
import { FastForward, Shield, Sparkles, UserCheck, Flame } from 'lucide-react';
import { Format, Player, PlayerStats, Team } from '../../types';
import { generateSingleFormatInitialStats } from '../../data';
import { BroadcastTeamShield, CountryFlag } from './BroadcastGraphics';
import { getPlayerNationality, getTeamVisuals } from '../../utils/match/matchHelpers';
import { PlayerRoleBadgeInfo } from '../../utils/career/lineupManager';
import { derivePlayerBowlingProfile, deriveBattingHand2D } from '../../utils/match/broadcastEngine';

export type WalkoutCue =
  | {
      id: string;
      kind: 'FIELD_ARRIVAL';
      inningsNumber: 1 | 2;
      fieldingTeam: Team;
      battingTeam: Team;
      target: number | null;
      venueName: string;
      lightPhase: string;
    }
  | {
      id: string;
      kind: 'BATTER_WALKOUT';
      inningsNumber: 1 | 2;
      player: Player;
      team: Team;
      badges: PlayerRoleBadgeInfo;
      battingPosition?: number;
    }
  | {
      id: string;
      kind: 'BOWLER_FIRST_OVER';
      inningsNumber: 1 | 2;
      player: Player;
      team: Team;
      badges: PlayerRoleBadgeInfo;
      overNumber: number;
    };

interface BroadcastWalkoutOverlayProps {
  cue: WalkoutCue;
  format: Format;
  gameData: any;
  onDismiss: () => void;
  onSkipAll?: () => void;
  hasMoreInQueue?: boolean;
}

const RoleBadgesRow: React.FC<{ badges: PlayerRoleBadgeInfo }> = ({ badges }) => (
  <div className="flex items-center gap-1 flex-wrap">
    {badges.isCaptain && (
      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[9px] uppercase tracking-wider">
        C
      </span>
    )}
    {badges.isViceCaptain && (
      <span className="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[9px] uppercase tracking-wider">
        VC
      </span>
    )}
    {badges.isWicketKeeper && (
      <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-black text-[9px] uppercase tracking-wider">
        WK
      </span>
    )}
    {badges.isForeign && (
      <span className="px-1.5 py-0.5 rounded bg-purple-500 text-white font-black text-[9px] uppercase tracking-wider">
        Foreign
      </span>
    )}
    {badges.isNew && (
      <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[9px] uppercase tracking-wider animate-pulse">
        NEW TO XI
      </span>
    )}
  </div>
);

export const BroadcastWalkoutOverlay: React.FC<BroadcastWalkoutOverlayProps> = ({
  cue,
  format,
  gameData,
  onDismiss,
  onSkipAll,
  hasMoreInQueue = false,
}) => {
  useEffect(() => {
    const durationMs = cue.kind === 'FIELD_ARRIVAL' ? 3200 : 3400;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [cue.id, cue.kind, onDismiss]);

  if (cue.kind === 'FIELD_ARRIVAL') {
    const fieldVis = getTeamVisuals(cue.fieldingTeam.id || cue.fieldingTeam.name, gameData);
    const batVis = getTeamVisuals(cue.battingTeam.id || cue.battingTeam.name, gameData);

    return (
      <div className="absolute inset-x-2 bottom-2 sm:inset-x-4 sm:bottom-3 z-30 pointer-events-auto animate-fade-in">
        <div
          className="rounded-2xl border border-white/25 shadow-2xl overflow-hidden bg-[#061522]/95 backdrop-blur-md"
          style={{
            boxShadow: `0 18px 40px rgba(0,0,0,0.65), 0 0 0 1px ${fieldVis.primaryColor}66`,
          }}
        >
          <div
            className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-white/15"
            style={{
              background: `linear-gradient(90deg, ${fieldVis.primaryColor}e6 0%, #091d2e 55%, ${batVis.primaryColor}d9 100%)`,
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />
              <span className="font-broadcast text-xs sm:text-sm font-black uppercase tracking-widest text-white truncate">
                {cue.inningsNumber === 1 ? 'Players Taking the Field' : '2nd Innings Walk-Out'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onDismiss}
                className="min-h-[28px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer"
              >
                <FastForward className="w-3 h-3" />
                <span>Skip</span>
              </button>
              {hasMoreInQueue && onSkipAll && (
                <button
                  type="button"
                  onClick={onSkipAll}
                  className="min-h-[28px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-bold text-[10px] uppercase cursor-pointer"
                >
                  Skip All
                </button>
              )}
            </div>
          </div>

          <div className="p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BroadcastTeamShield teamNameOrId={cue.fieldingTeam.id} gameData={gameData} size="sm" />
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-teal-300">
                  Fielding XI Arriving
                </p>
                <p className="text-sm sm:text-base font-black text-white truncate">
                  {cue.fieldingTeam.name}
                </p>
              </div>
            </div>

            <div className="text-center px-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 block">
                {cue.venueName} · {cue.lightPhase}
              </span>
              <span className="text-xs font-bold text-slate-200">
                {cue.inningsNumber === 2 && cue.target !== null
                  ? `${cue.battingTeam.name} need ${cue.target + 1} to win`
                  : `${cue.battingTeam.name} Openers Walking Out`}
              </span>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="text-right min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Batting Pair
                </p>
                <p className="text-sm sm:text-base font-black text-white truncate">
                  {cue.battingTeam.name}
                </p>
              </div>
              <BroadcastTeamShield teamNameOrId={cue.battingTeam.id} gameData={gameData} size="sm" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const teamVis = getTeamVisuals(cue.team.id || cue.team.name, gameData);
  const nat = getPlayerNationality(cue.player.id, gameData);
  const stats: PlayerStats = cue.player.stats?.[format] || generateSingleFormatInitialStats();

  if (cue.kind === 'BATTER_WALKOUT') {
    const batHand = deriveBattingHand2D(cue.player);
    const styleLabel =
      cue.player.style === 'A'
        ? 'Aggressive'
        : cue.player.style === 'D'
          ? 'Anchor'
          : cue.player.style === 'NA'
            ? 'Counter-Attack'
            : 'Balanced';

    return (
      <div className="absolute inset-x-2 bottom-2 sm:inset-x-4 sm:bottom-3 z-30 pointer-events-auto animate-fade-in">
        <div className="rounded-2xl border border-amber-400/45 shadow-2xl overflow-hidden bg-[#061420]/96 backdrop-blur-md">
          <div
            className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-white/15"
            style={{
              background: `linear-gradient(90deg, ${teamVis.primaryColor}eb 0%, ${teamVis.secondaryColor}cc 65%, #071422 100%)`,
            }}
          >
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <BroadcastTeamShield teamNameOrId={cue.team.id} gameData={gameData} size="xs" />
              <span className="px-1.5 py-0.5 rounded bg-black/45 text-amber-300 font-black text-[9px] uppercase tracking-widest">
                {cue.battingPosition ? `Bat #${cue.battingPosition}` : 'New Batter'} · Walking to Pitch
              </span>
              <RoleBadgesRow badges={cue.badges} />
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[28px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
            >
              <FastForward className="w-3 h-3" />
              <span>Skip</span>
            </button>
          </div>

          <div className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <CountryFlag nationality={nat} className="w-6 h-4 shrink-0" />
              <div className="min-w-0">
                <h4 className="font-broadcast text-lg sm:text-xl font-black uppercase text-white truncate leading-tight">
                  {cue.player.name}
                </h4>
                <p className="text-[11px] font-bold text-teal-300">
                  {cue.team.name} · {batHand} · {styleLabel} ({format})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1.5 sm:gap-2 tabular-nums">
              {[
                { label: 'M', val: stats.matches },
                { label: 'RUNS', val: stats.runs },
                { label: 'AVG', val: stats.average ? stats.average.toFixed(1) : '0.0' },
                { label: 'SR', val: stats.strikeRate ? stats.strikeRate.toFixed(1) : '0.0' },
                { label: 'HS', val: stats.highestScore },
                { label: '50/100', val: `${stats.fifties}/${stats.hundreds}` },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="bg-slate-900/90 border border-white/10 rounded-lg px-2 py-1.5 text-center"
                >
                  <div className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">
                    {cell.label}
                  </div>
                  <div className="text-xs sm:text-sm font-black text-white">{cell.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // BOWLER_FIRST_OVER
  const bowlProf = derivePlayerBowlingProfile(cue.player);
  const careerEcon = stats.ballsBowled > 0 ? ((stats.runsConceded / stats.ballsBowled) * 6).toFixed(2) : '0.00';
  const careerAvg = stats.wickets > 0 ? (stats.runsConceded / stats.wickets).toFixed(1) : '-';

  return (
    <div className="absolute inset-x-2 bottom-2 sm:inset-x-4 sm:bottom-3 z-30 pointer-events-auto animate-fade-in">
      <div className="rounded-2xl border border-cyan-400/45 shadow-2xl overflow-hidden bg-[#061420]/96 backdrop-blur-md">
        <div
          className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-white/15"
          style={{
            background: `linear-gradient(90deg, ${teamVis.primaryColor}eb 0%, #0f172a 75%)`,
          }}
        >
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <BroadcastTeamShield teamNameOrId={cue.team.id} gameData={gameData} size="xs" />
            <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-black text-[9px] uppercase tracking-widest flex items-center gap-1">
              <Flame className="w-3 h-3" />
              Bowler 1st Over · Over {cue.overNumber}
            </span>
            <RoleBadgesRow badges={cue.badges} />
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[28px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
          >
            <FastForward className="w-3 h-3" />
            <span>Skip</span>
          </button>
        </div>

        <div className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CountryFlag nationality={nat} className="w-6 h-4 shrink-0" />
            <div className="min-w-0">
              <h4 className="font-broadcast text-lg sm:text-xl font-black uppercase text-white truncate leading-tight">
                {cue.player.name}
              </h4>
              <p className="text-[11px] font-bold text-cyan-300">
                {cue.team.name} · {bowlProf.arm} {bowlProf.styleLabel} ({format})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1.5 sm:gap-2 tabular-nums">
            {[
              { label: 'M', val: stats.matches },
              { label: 'WKTS', val: stats.wickets },
              { label: 'ECON', val: careerEcon },
              { label: 'AVG', val: careerAvg },
              { label: 'BEST', val: stats.bestBowling || '0/0' },
              { label: '3W/5W', val: `${stats.threeWicketHauls}/${stats.fiveWicketHauls}` },
            ].map((cell) => (
              <div
                key={cell.label}
                className="bg-slate-900/90 border border-white/10 rounded-lg px-2 py-1.5 text-center"
              >
                <div className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">
                  {cell.label}
                </div>
                <div className="text-xs sm:text-sm font-black text-white">{cell.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BroadcastWalkoutOverlay;
