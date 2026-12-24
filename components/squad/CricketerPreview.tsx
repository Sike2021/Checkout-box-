import React from 'react';
import { TeamKit } from '../../types';
import { getBattingStanceProfile } from '../../utils/match/broadcastEngine';
import { BattingHand2D, BattingStanceId } from '../../utils/match/broadcastEngine';
import { getColorLuminance, getSponsorInkColor, normalizeToRichKit } from '../../utils/players/kitCatalog';

export interface CricketerPreviewProps {
  kit: TeamKit;
  clubCode?: string;
  battingHand?: BattingHand2D;
  battingStance?: BattingStanceId;
  role?: string;
  playerName?: string;
  avatarUrl?: string;
  size?: number;
  compact?: boolean;
  animated?: boolean;
  className?: string;
}

interface StancePoseConfig {
  hipDropY: number;
  torsoLeanDeg: number;
  shoulderOpenScale: number;
  frontFootX: number;
  backFootX: number;
  frontKneeBend: number;
  batPivotX: number;
  batPivotY: number;
  batAngleDeg: number;
  elbowOffsetY: number;
  triggerShiftX: number;
}

function getStancePoseConfig(stance: BattingStanceId): StancePoseConfig {
  switch (stance) {
    case 'Tall Upright':
      return {
        hipDropY: -7,
        torsoLeanDeg: -4,
        shoulderOpenScale: 0.94,
        frontFootX: 112,
        backFootX: 74,
        frontKneeBend: 2,
        batPivotX: 116,
        batPivotY: 96,
        batAngleDeg: -14,
        elbowOffsetY: -6,
        triggerShiftX: 2,
      };
    case 'Deep Crouch':
      return {
        hipDropY: 14,
        torsoLeanDeg: 18,
        shoulderOpenScale: 1.05,
        frontFootX: 118,
        backFootX: 68,
        frontKneeBend: 12,
        batPivotX: 118,
        batPivotY: 116,
        batAngleDeg: 14,
        elbowOffsetY: 8,
        triggerShiftX: 3,
      };
    case 'Open-Chest Power':
      return {
        hipDropY: 3,
        torsoLeanDeg: 4,
        shoulderOpenScale: 1.18,
        frontFootX: 116,
        backFootX: 64,
        frontKneeBend: 6,
        batPivotX: 108,
        batPivotY: 98,
        batAngleDeg: -26,
        elbowOffsetY: -2,
        triggerShiftX: 4,
      };
    case 'High-Backlift Aggressive':
      return {
        hipDropY: 2,
        torsoLeanDeg: 8,
        shoulderOpenScale: 1.04,
        frontFootX: 114,
        backFootX: 70,
        frontKneeBend: 6,
        batPivotX: 104,
        batPivotY: 88,
        batAngleDeg: -52,
        elbowOffsetY: -10,
        triggerShiftX: 5,
      };
    case 'Wide-Base Anchor':
      return {
        hipDropY: 9,
        torsoLeanDeg: 10,
        shoulderOpenScale: 1.08,
        frontFootX: 124,
        backFootX: 60,
        frontKneeBend: 10,
        batPivotX: 114,
        batPivotY: 112,
        batAngleDeg: 8,
        elbowOffsetY: 4,
        triggerShiftX: 1,
      };
    case 'Closed-Off Technical':
      return {
        hipDropY: 2,
        torsoLeanDeg: 12,
        shoulderOpenScale: 0.84,
        frontFootX: 110,
        backFootX: 76,
        frontKneeBend: 5,
        batPivotX: 112,
        batPivotY: 106,
        batAngleDeg: -6,
        elbowOffsetY: 2,
        triggerShiftX: 2,
      };
    case 'Trigger-Step Shuffle':
      return {
        hipDropY: 5,
        torsoLeanDeg: 11,
        shoulderOpenScale: 1.0,
        frontFootX: 120,
        backFootX: 68,
        frontKneeBend: 8,
        batPivotX: 116,
        batPivotY: 102,
        batAngleDeg: -20,
        elbowOffsetY: 0,
        triggerShiftX: 9,
      };
    case 'Unorthodox Front-On':
      return {
        hipDropY: 4,
        torsoLeanDeg: -6,
        shoulderOpenScale: 1.24,
        frontFootX: 118,
        backFootX: 62,
        frontKneeBend: 7,
        batPivotX: 106,
        batPivotY: 94,
        batAngleDeg: -38,
        elbowOffsetY: -6,
        triggerShiftX: 6,
      };
    case 'Classic Orthodox':
    default:
      return {
        hipDropY: 2,
        torsoLeanDeg: 8,
        shoulderOpenScale: 1.0,
        frontFootX: 114,
        backFootX: 72,
        frontKneeBend: 5,
        batPivotX: 114,
        batPivotY: 106,
        batAngleDeg: -10,
        elbowOffsetY: 0,
        triggerShiftX: 3,
      };
  }
}

export const CricketerPreview: React.FC<CricketerPreviewProps> = ({
  kit,
  clubCode = 'XI',
  battingHand = 'RHB',
  battingStance = 'Classic Orthodox',
  role = 'BT',
  playerName,
  avatarUrl,
  size = 180,
  compact = false,
  animated = true,
  className = '',
}) => {
  const richKit = normalizeToRichKit(kit, { shortName: clubCode });
  const pose = getStancePoseConfig(battingStance);
  const stanceProf = getBattingStanceProfile(battingStance);
  const isLhb = battingHand === 'LHB';
  const ink = getSponsorInkColor(richKit);
  const accent = richKit.accentColor || '#f59e0b';
  const initials = (richKit.clubInitials || clubCode || 'XI').toUpperCase().slice(0, 4);
  const isLightPrimary = getColorLuminance(richKit.primaryColor) > 0.58;
  const outline = isLightPrimary
    ? 'rgba(15, 23, 42, 0.55)'
    : 'rgba(255, 255, 255, 0.25)';

  const hasPhoto = Boolean(avatarUrl && avatarUrl.trim().length > 0);
  const hipY = 114 + pose.hipDropY;
  const shoulderY = 66 + pose.hipDropY * 0.9;
  const headY = 42 + pose.hipDropY * 0.85;

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center select-none ${className}`}
      style={{ width: size, height: compact ? size : Math.round(size * 1.12) }}
    >
      {animated && (
        <style>{`
          @keyframes scmBatTap {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(${pose.triggerShiftX > 5 ? 3 : 2}px) rotate(${isLhb ? -2 : 2}deg); }
          }
        `}</style>
      )}

      <svg
        viewBox="0 0 180 202"
        width="100%"
        height="100%"
        aria-label={`${playerName ?? initials} ${battingHand} ${battingStance} preview`}
      >
        <defs>
          <radialGradient id="pitchStageGlow" cx="50%" cy="86%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
            <stop offset="70%" stopColor={richKit.primaryColor} stopOpacity="0.12" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="90" cy="184" rx="70" ry="12" fill="url(#pitchStageGlow)" />
        <line x1="24" y1="184" x2="156" y2="184" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="4 3" />

        <g opacity="0.55" transform={`translate(${isLhb ? 132 : 42}, 116)`}>
          <rect x="0" y="0" width="2.6" height="66" rx="1" fill="#f3d9a4" />
          <rect x="5" y="0" width="2.6" height="66" rx="1" fill="#f3d9a4" />
          <rect x="10" y="0" width="2.6" height="66" rx="1" fill="#f3d9a4" />
          <rect x="-1" y="-2" width="14.5" height="2.4" rx="1" fill="#f5c542" />
        </g>

        <g transform={isLhb ? 'translate(180, 0) scale(-1, 1)' : undefined}>
          <ellipse cx="93" cy="184" rx="34" ry="5.5" fill="rgba(0,0,0,0.45)" />

          {/* Back Leg */}
          <g>
            <path
              d={`M ${84} ${hipY} L ${pose.backFootX + 3} 146 L ${pose.backFootX} 178`}
              stroke={richKit.trousersColor}
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <line x1="78" y1={hipY + 2} x2={pose.backFootX - 4} y2="146" stroke={accent} strokeWidth="2.4" />
            <path
              d={`M ${pose.backFootX - 7} 138 Q ${pose.backFootX + 2} 135 ${pose.backFootX + 9} 138 L ${pose.backFootX + 8} 177 L ${pose.backFootX - 7} 177 Z`}
              fill={richKit.padsColor || '#f1f5f9'}
              stroke="#94a3b8"
              strokeWidth="1.2"
            />
            <line x1={pose.backFootX - 6} y1="150" x2={pose.backFootX + 7} y2="150" stroke={richKit.primaryColor} strokeWidth="2.2" />
            <ellipse cx={pose.backFootX + 3} cy="181" rx="10" ry="4.5" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
          </g>

          {/* Front Leg */}
          <g>
            <path
              d={`M ${96} ${hipY} L ${pose.frontFootX + pose.frontKneeBend * 0.4} 145 L ${pose.frontFootX} 178`}
              stroke={richKit.trousersColor}
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <line x1="103" y1={hipY + 2} x2={pose.frontFootX + 6} y2="146" stroke={accent} strokeWidth="2.4" />
            <path
              d={`M ${pose.frontFootX - 8} 135 Q ${pose.frontFootX + 2} 132 ${pose.frontFootX + 9} 135 L ${pose.frontFootX + 8} 177 L ${pose.frontFootX - 7} 177 Z`}
              fill={richKit.padsColor || '#ffffff'}
              stroke="#94a3b8"
              strokeWidth="1.3"
            />
            <line x1={pose.frontFootX - 7} y1="149" x2={pose.frontFootX + 7} y2="149" stroke={richKit.primaryColor} strokeWidth="2.4" />
            <line x1={pose.frontFootX - 6} y1="163" x2={pose.frontFootX + 7} y2="163" stroke={accent} strokeWidth="1.8" />
            <ellipse cx={pose.frontFootX + 4} cy="181" rx="11" ry="4.6" fill="#ffffff" stroke="#334155" strokeWidth="1.2" />
          </g>

          {/* Torso & Helmet */}
          <g transform={`rotate(${pose.torsoLeanDeg}, 90, ${hipY})`}>
            <g transform={`translate(90, 0) scale(${pose.shoulderOpenScale}, 1) translate(-90, 0)`}>
              <path
                d={`M 71 ${shoulderY} Q 90 ${shoulderY - 6} 109 ${shoulderY} L 106 ${hipY + 4} L 74 ${hipY + 4} Z`}
                fill={richKit.primaryColor}
                stroke={outline}
                strokeWidth="1.5"
              />
              <polygon
                points={`74,${shoulderY + 10} 107,${shoulderY + 22} 106,${shoulderY + 32} 73,${shoulderY + 18}`}
                fill={richKit.secondaryColor}
                opacity="0.88"
              />
              <line x1="74" y1={shoulderY + 10} x2="107" y2={shoulderY + 22} stroke={accent} strokeWidth="2.2" />
              <path
                d={`M 82 ${shoulderY - 2} L 90 ${shoulderY + 7} L 98 ${shoulderY - 2}`}
                fill="none"
                stroke={accent}
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <text
                x="97"
                y={shoulderY + 14}
                textAnchor="middle"
                fill={ink}
                fontSize="5.5"
                fontWeight="900"
                fontFamily="'Chakra Petch', sans-serif"
              >
                {initials}
              </text>
            </g>

            {/* Helmet */}
            <g transform={`translate(92, ${headY})`}>
              <rect x="-5" y="11" width="10" height="8" rx="3" fill="#eab38f" />
              <circle cx="1" cy="4" r="11" fill="#f0c09e" />
              <path
                d="M -12 3 C -13 -11 13 -12 13 2 L 16 4 L 8 4 L -6 4 Z"
                fill={richKit.helmetColor || richKit.primaryColor}
                stroke={outline}
                strokeWidth="1.2"
              />
              <path d="M 8 2 L 19 4 L 18 6 L 7 4 Z" fill={accent} />
              <path d="M -7 -5 Q 2 -11 10 -3" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M 3 5 L 14 6 L 12 13 L 3 13" fill="none" stroke="#cbd5e1" strokeWidth="1.6" strokeLinejoin="round" />
              <line x1="5" y1="9.5" x2="13.5" y2="9.5" stroke="#94a3b8" strokeWidth="1.2" />
            </g>

            {/* Arms & Bat */}
            <g
              style={
                animated
                  ? {
                      transformOrigin: `${pose.batPivotX}px ${pose.batPivotY}px`,
                      animation: 'scmBatTap 1.45s ease-in-out infinite',
                    }
                  : undefined
              }
            >
              <path
                d={`M 78 ${shoulderY + 4} Q ${pose.batPivotX - 16} ${shoulderY + 26 + pose.elbowOffsetY} ${pose.batPivotX - 3} ${pose.batPivotY - 2}`}
                fill="none"
                stroke="#eab38f"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <path
                d={`M 74 ${shoulderY + 2} L 83 ${shoulderY + 14} L 72 ${shoulderY + 17} L 68 ${shoulderY + 6} Z`}
                fill={richKit.primaryColor}
                stroke={accent}
                strokeWidth="1.2"
              />
              <g transform={`translate(${pose.batPivotX}, ${pose.batPivotY}) rotate(${pose.batAngleDeg})`}>
                <rect x="-2.5" y="-16" width="5" height="20" rx="2" fill={accent} stroke="#1e293b" strokeWidth="1" />
                <path d="M -5.5 4 L 5.5 4 L 6.5 64 Q 0 69 -6.5 64 Z" fill="#e7c68f" stroke="#926b36" strokeWidth="1.3" />
                <line x1="0" y1="6" x2="0" y2="62" stroke="#c89e5d" strokeWidth="1.5" />
                <rect x="-4" y="24" width="8" height="12" rx="1" fill={richKit.primaryColor} opacity="0.9" />
              </g>
              <path
                d={`M 102 ${shoulderY + 4} Q ${pose.batPivotX + 10} ${shoulderY + 22 + pose.elbowOffsetY} ${pose.batPivotX + 2} ${pose.batPivotY - 6}`}
                fill="none"
                stroke="#f0c09e"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <path
                d={`M 98 ${shoulderY + 2} L 109 ${shoulderY + 6} L 107 ${shoulderY + 18} L 96 ${shoulderY + 14} Z`}
                fill={richKit.primaryColor}
                stroke={accent}
                strokeWidth="1.2"
              />
              <circle cx={pose.batPivotX - 1} cy={pose.batPivotY - 7} r="5.2" fill="#ffffff" stroke={richKit.primaryColor} strokeWidth="1.5" />
              <circle cx={pose.batPivotX + 1} cy={pose.batPivotY - 1} r="5.2" fill="#ffffff" stroke={accent} strokeWidth="1.5" />
            </g>
          </g>
        </g>

        {!compact && (
          <g transform="translate(90, 195)">
            <rect x="-44" y="-9" width="88" height="15" rx="7.5" fill="rgba(2, 6, 23, 0.8)" stroke={accent} strokeWidth="1" />
            <text
              x="0"
              y="1"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="7.4"
              fontWeight="900"
              fontFamily="'Chakra Petch', sans-serif"
            >
              {battingHand} • {stanceProf.shortTag.toUpperCase()}
            </text>
          </g>
        )}
      </svg>

      {hasPhoto && (
        <img
          src={avatarUrl}
          alt={playerName ?? 'Player portrait'}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          className="absolute top-1.5 right-1.5 w-10 h-10 rounded-full object-cover border-2 border-amber-400 shadow-lg bg-[#061a14]"
        />
      )}

      {!compact && (
        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 border border-emerald-500/40 text-[9px] font-black text-amber-300">
          {role}
        </span>
      )}
    </div>
  );
};
