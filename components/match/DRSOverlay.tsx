import React, { useState } from 'react';
import { DRSReviewEvent } from '../../types';
import { playSFX } from '../../utils/core/coreServices';

export interface DRSData {
  onFieldCall: 'OUT' | 'NOT_OUT';
  pitching: 'IN_LINE' | 'OUTSIDE_OFF' | 'OUTSIDE_LEG';
  impact: 'IN_LINE' | 'OUTSIDE';
  wickets: 'HITTING' | 'MISSING' | 'UMPIRES_CALL';
  ultraEdgeSpike: boolean;
  verdict: 'OUT' | 'NOT_OUT';
}

export interface DRSOverlayProps {
  drsData?: DRSData;
  event?: DRSReviewEvent | null;
  onClose?: () => void;
}

export function convertDrsEventToDRSData(event: DRSReviewEvent): DRSData {
  const onFieldCall = event.onFieldDecision || 'NOT_OUT';
  const pitching = event.ballTracking?.pitching || 'IN_LINE';
  const impact = event.ballTracking?.impact === 'OUTSIDE_OFF' ? 'OUTSIDE' : (event.ballTracking?.impact as 'IN_LINE' | 'OUTSIDE') || 'IN_LINE';
  const wickets = event.ballTracking?.wickets || (event.finalDecision === 'OVERTURNED' && onFieldCall === 'NOT_OUT' ? 'HITTING' : 'MISSING');
  const ultraEdgeSpike = event.ultraEdge?.hasEdge ?? false;

  let verdict: 'OUT' | 'NOT_OUT' = onFieldCall;
  if (event.finalDecision === 'OVERTURNED') {
    verdict = onFieldCall === 'OUT' ? 'NOT_OUT' : 'OUT';
  } else {
    verdict = onFieldCall;
  }

  return {
    onFieldCall,
    pitching,
    impact,
    wickets,
    ultraEdgeSpike,
    verdict,
  };
}

export const DRSOverlay: React.FC<DRSOverlayProps> = ({
  drsData: propDrsData,
  event,
  onClose,
}) => {
  const drsData: DRSData = propDrsData || (event ? convertDrsEventToDRSData(event) : {
    onFieldCall: 'NOT_OUT',
    pitching: 'IN_LINE',
    impact: 'IN_LINE',
    wickets: 'MISSING',
    ultraEdgeSpike: false,
    verdict: 'NOT_OUT',
  });

  const [tab, setTab] = useState<'ultraedge' | 'tracking' | 'verdict'>('ultraedge');
  const [isMinimized, setIsMinimized] = useState(false);
  const [dockSide, setDockSide] = useState<'left' | 'right'>('left');
  const [userInteracted, setUserInteracted] = useState(false);

  // Broadcast TV step progression
  React.useEffect(() => {
    if (userInteracted) return;

    // 1. UltraEdge for 2.2s -> 2. Ball Tracking for 2.8s -> 3. Final Verdict for 3.5s -> Auto close
    const timer1 = setTimeout(() => {
      setTab('tracking');
    }, 2200);

    const timer2 = setTimeout(() => {
      setTab('verdict');
    }, 5000);

    const timer3 = setTimeout(() => {
      if (onClose) onClose();
    }, 8500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [userInteracted, onClose]);

  React.useEffect(() => {
    if (tab === 'verdict') {
      playSFX(drsData.verdict === 'OUT' ? 'umpire_out' : 'umpire_not_out');
    }
  }, [tab, drsData.verdict]);

  // Helper badge color picker
  const getBadgeStyle = (status: string) => {
    if (status === 'IN_LINE' || status === 'HITTING' || status === 'OUT') {
      return 'border-emerald-500/50 bg-emerald-950/80 text-emerald-400';
    }
    if (status === 'UMPIRES_CALL') {
      return 'border-amber-500/50 bg-amber-950/80 text-amber-400';
    }
    return 'border-rose-500/50 bg-rose-950/80 text-rose-400';
  };

  return (
    <div
      className={`absolute top-12 z-40 transition-all duration-300 ease-in-out ${
        dockSide === 'left' ? 'left-2' : 'right-2'
      } ${isMinimized ? 'w-48' : 'w-72 sm:w-80'}`}
    >
      {/* GLASS CONTAINER */}
      <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900/80 p-3 shadow-2xl backdrop-blur-md text-xs text-slate-100">
        
        {/* HEADER BAR */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-700/50">
          <div className="flex items-center gap-1.5 font-bold tracking-wider text-cyan-400 uppercase text-[11px]">
            <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
            Hawk-Eye™ DRS
          </div>

          {/* DOCK & MINIMIZE CONTROLS */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setDockSide(prev => (prev === 'left' ? 'right' : 'left'))}
              title="Switch Side"
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
            >
              {dockSide === 'left' ? 'Dock Right ➔' : '⬅ Dock Left'}
            </button>

            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
            >
              {isMinimized ? 'Expand 👁' : 'Minimize 🙈'}
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="px-1.5 py-0.5 rounded bg-rose-900/60 text-rose-300 hover:bg-rose-800 border border-rose-700/50 font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* MINIMIZED SUMMARY BADGE */}
        {isMinimized ? (
          <div className="mt-2 flex items-center justify-between bg-slate-950/60 p-2 rounded-lg border border-slate-800">
            <span className="text-slate-400 font-medium">Verdict:</span>
            <span
              className={`font-black tracking-wider px-2 py-0.5 rounded text-[11px] ${
                drsData.verdict === 'OUT' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {drsData.verdict}
            </span>
          </div>
        ) : (
          /* EXPANDED TAB CONTENT */
          <div className="mt-2.5 space-y-2.5">
            
            {/* DRS TAB BUTTONS */}
            <div className="grid grid-cols-3 gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
              {(['ultraedge', 'tracking', 'verdict'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setUserInteracted(true);
                    setTab(t);
                  }}
                  className={`py-1 rounded text-[10px] font-bold uppercase transition-all cursor-pointer ${
                    tab === t
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* ON-FIELD CALL STATUS */}
            <div className="flex items-center justify-between px-2 py-1.5 bg-slate-950/50 rounded-md border border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">On-Field Call</span>
              <span className="font-bold text-slate-200">{drsData.onFieldCall.replace('_', ' ')}</span>
            </div>

            {/* TAB 1: ULTRAEDGE WAVEFORM SUMMARY */}
            {tab === 'ultraedge' && (
              <div className="p-2 bg-slate-950/60 rounded-lg border border-slate-800 text-center space-y-1">
                <div className="text-[10px] text-slate-400">Snickometer Spike Analysis</div>
                <div
                  className={`font-bold py-1 px-2 rounded text-[11px] ${
                    drsData.ultraEdgeSpike
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {drsData.ultraEdgeSpike ? '⚡ Spike Detected (Bat Edge)' : 'Flatline (No Bat Edge)'}
                </div>
              </div>
            )}

            {/* TAB 2: HAWK-EYE 3D TRAJECTORY METRICS */}
            {tab === 'tracking' && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  3D Ball Tracking
                </div>
                <div className="grid grid-cols-3 gap-1">
                  
                  {/* Pitching */}
                  <div className={`p-1.5 rounded text-center border ${getBadgeStyle(drsData.pitching)}`}>
                    <div className="text-[8px] uppercase tracking-tight opacity-75">Pitching</div>
                    <div className="font-bold text-[10px] mt-0.5">{drsData.pitching.replace('_', ' ')}</div>
                  </div>

                  {/* Impact */}
                  <div className={`p-1.5 rounded text-center border ${getBadgeStyle(drsData.impact)}`}>
                    <div className="text-[8px] uppercase tracking-tight opacity-75">Impact</div>
                    <div className="font-bold text-[10px] mt-0.5">{drsData.impact.replace('_', ' ')}</div>
                  </div>

                  {/* Wickets */}
                  <div className={`p-1.5 rounded text-center border ${getBadgeStyle(drsData.wickets)}`}>
                    <div className="text-[8px] uppercase tracking-tight opacity-75">Wickets</div>
                    <div className="font-bold text-[10px] mt-0.5">{drsData.wickets.replace('_', ' ')}</div>
                  </div>

                </div>
              </div>
            )}

            {/* TAB 3: FINAL VERDICT */}
            {tab === 'verdict' && (
              <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 text-center space-y-2">
                <div className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
                  Third Umpire Decision
                </div>
                <div
                  className={`text-xl font-black py-1.5 rounded-md tracking-widest uppercase shadow-lg ${
                    drsData.verdict === 'OUT'
                      ? 'bg-rose-600 text-white shadow-rose-900/50'
                      : 'bg-emerald-600 text-white shadow-emerald-900/50'
                  }`}
                >
                  {drsData.verdict}
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
};

export default DRSOverlay;
