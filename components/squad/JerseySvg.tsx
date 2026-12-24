import React, { useId } from 'react';
import { TeamKit } from '../../types';
import {
  getBrandById,
  getColorLuminance,
  getPatternById,
  getSponsorInkColor,
  normalizeToRichKit,
} from '../../utils/players/kitCatalog';

export interface JerseySvgProps {
  kit: TeamKit;
  clubCode?: string;
  clubName?: string;
  view?: 'front' | 'back';
  playerName?: string;
  playerNumber?: string | number;
  size?: number;
  showTrousers?: boolean;
  className?: string;
  minimal?: boolean;
}

const JERSEY_BODY_PATH =
  'M 42 18 L 62 12 C 69 20 81 20 88 12 L 108 18 L 138 40 L 126 68 L 108 58 L 108 134 C 108 138 104 140 99 140 L 51 140 C 46 140 42 138 42 134 L 42 58 L 24 68 L 12 40 Z';

const TORSO_ONLY_PATH = 'M 42 18 L 108 18 L 108 140 L 42 140 Z';

function renderBrandEmblem(
  brandId: string,
  ink: string,
  accent: string,
  cx: number,
  cy: number,
  scale = 1,
) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {brandId === 'sike_sports' && (
        <>
          <polygon
            points="-13,-7 0,-11 13,-7 10,5 0,10 -10,5"
            fill="none"
            stroke={accent}
            strokeWidth="2.1"
          />
          <path d="M -6 -2 L 4 -2 L -3 4 L 6 4" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {brandId === 'signify_study' && (
        <>
          <path d="M -12 -5 Q -6 -8 0 -4 Q 6 -8 12 -5 L 12 6 Q 6 3 0 6 Q -6 3 -12 6 Z" fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <line x1="0" y1="-4" x2="0" y2="6" stroke={ink} strokeWidth="1.6" />
          <circle cx="0" cy="-9" r="1.8" fill={ink} />
        </>
      )}
      {brandId === 'sike_gold' && (
        <>
          <polygon points="0,-10 11,0 0,10 -11,0" fill="none" stroke={accent} strokeWidth="2.2" />
          <polygon points="0,-5 5,0 0,5 -5,0" fill={ink} />
        </>
      )}
      {brandId === 'sike_games' && (
        <>
          <rect x="-12" y="-6" width="24" height="12" rx="5" fill="none" stroke={accent} strokeWidth="2" />
          <line x1="-6" y1="-3" x2="-6" y2="3" stroke={ink} strokeWidth="2" />
          <line x1="-9" y1="0" x2="-3" y2="0" stroke={ink} strokeWidth="2" />
          <circle cx="5" cy="-1.5" r="1.5" fill={accent} />
          <circle cx="8" cy="1.5" r="1.5" fill={ink} />
        </>
      )}
      {brandId === 'sike_teacher' && (
        <>
          <polygon points="0,-9 13,-3 0,3 -13,-3" fill={accent} />
          <path d="M -7 1 L -7 7 Q 0 10 7 7 L 7 1" fill="none" stroke={ink} strokeWidth="2" />
          <line x1="11" y1="-2" x2="11" y2="6" stroke={ink} strokeWidth="1.6" />
        </>
      )}
      {brandId === 'sikandar_studios' && (
        <>
          <rect x="-11" y="-7" width="22" height="14" rx="2.5" fill="none" stroke={accent} strokeWidth="2" />
          <polygon points="-3,-4 5,0 -3,4" fill={ink} />
        </>
      )}
      {brandId === 'signify_ai' && (
        <>
          <polygon
            points="-12,-5 -4,-10 4,-5 4,5 -4,10 -12,5"
            fill="none"
            stroke={accent}
            strokeWidth="2"
          />
          <circle cx="-4" cy="0" r="2.6" fill={ink} />
          <line x1="-1" y1="0" x2="10" y2="0" stroke={ink} strokeWidth="2" />
          <circle cx="11" cy="0" r="2" fill={accent} />
        </>
      )}
      {brandId === 'sike' && (
        <>
          <path d="M -13 5 Q -2 -9 14 -6 Q 0 1 -6 8 Z" fill={accent} />
          <path
            d="M -11 2 L 10 -4"
            stroke={ink}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
      {brandId === 'malik' && (
        <>
          <path
            d="M -12 6 L -12 -6 L -4 2 L 4 -6 L 12 6"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <line x1="-12" y1="9" x2="12" y2="9" stroke={ink} strokeWidth="1.5" />
        </>
      )}
      {brandId === 'flower' && (
        <>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-5.5"
              rx="2.6"
              ry="4.2"
              fill={accent}
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="2.6" fill={ink} />
        </>
      )}
      {brandId === 'kestrel' && (
        <>
          <path
            d="M -14 3 Q -4 -10 14 -5 Q 3 -1 8 6 Q -3 1 -14 3 Z"
            fill={accent}
          />
          <circle cx="5" cy="-3" r="1.4" fill={ink} />
        </>
      )}
      {brandId === 'vortex' && (
        <>
          <circle
            cx="0"
            cy="0"
            r="8.5"
            fill="none"
            stroke={accent}
            strokeWidth="2"
            strokeDasharray="10 4"
          />
          <circle cx="0" cy="0" r="4" fill="none" stroke={ink} strokeWidth="1.8" />
          <circle cx="0" cy="0" r="1.6" fill={accent} />
        </>
      )}
      {brandId === 'crestline' && (
        <>
          <path
            d="M -9 -8 L 9 -8 L 9 1 C 9 6 0 10 0 10 C 0 10 -9 6 -9 1 Z"
            fill="none"
            stroke={accent}
            strokeWidth="2"
          />
          <path d="M -5 -2 L 0 4 L 5 -2" fill="none" stroke={ink} strokeWidth="2" />
        </>
      )}
      {brandId === 'solara' && (
        <>
          <circle cx="0" cy="0" r="4.8" fill={accent} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-7"
              x2="0"
              y2="-10.5"
              stroke={ink}
              strokeWidth="1.7"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </>
      )}
      {brandId === 'zestbyte' && (
        <>
          <path
            d="M -9 -7 L 9 -7 L -7 7 L 9 7"
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="-12" y="-9" width="3" height="3" fill={ink} />
          <rect x="9" y="6" width="3" height="3" fill={ink} />
        </>
      )}
      {brandId === 'aeropulse' && (
        <>
          <path
            d="M -14 2 L -6 2 L -2 -7 L 3 7 L 7 -2 L 14 -2"
            fill="none"
            stroke={accent}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="-2" r="2" fill={ink} />
        </>
      )}
    </g>
  );
}

function renderPatternLayer(kit: TeamKit, uid: string): React.ReactNode {
  const sec = kit.patternColor || kit.secondaryColor;
  const acc = kit.accentColor || '#f59e0b';
  const resolvedId = getPatternById(kit.patternId || kit.pattern).id;

  switch (resolvedId) {
    case 'solid_classic':
      return (
        <g opacity="0.24">
          <rect x="42" y="132" width="66" height="8" fill={sec} />
        </g>
      );
    case 'pinstripes':
      return (
        <g opacity="0.72">
          {Array.from({ length: 13 }, (_, i) => (
            <rect key={i} x={22 + i * 9} y="10" width="2" height="135" fill={acc} />
          ))}
        </g>
      );
    case 'broad_vertical':
      return (
        <g opacity="0.88">
          <rect x="44" y="10" width="14" height="135" fill={sec} />
          <rect x="68" y="10" width="14" height="135" fill={sec} />
          <rect x="92" y="10" width="14" height="135" fill={sec} />
        </g>
      );
    case 'horizontal_hoops':
      return (
        <g opacity="0.85">
          {[32, 56, 80, 104, 128].map((y) => (
            <rect key={y} x="8" y={y} width="134" height="11" fill={sec} />
          ))}
        </g>
      );
    case 'diagonal_sash':
      return (
        <g>
          <polygon points="30,140 94,10 118,10 54,140" fill={sec} opacity="0.92" />
          <polygon points="26,140 90,10 95,10 31,140" fill={acc} />
          <polygon points="53,140 117,10 121,10 57,140" fill={acc} />
        </g>
      );
    case 'reverse_sash':
      return (
        <g>
          <polygon points="32,10 56,10 120,140 96,140" fill={sec} opacity="0.92" />
          <polygon points="28,10 33,10 97,140 92,140" fill={acc} />
          <polygon points="55,10 60,10 124,140 119,140" fill={acc} />
        </g>
      );
    case 'twin_sash':
      return (
        <g>
          <polygon points="24,140 84,10 98,10 38,140" fill={sec} />
          <polygon points="46,140 106,10 120,10 60,140" fill={acc} opacity="0.9" />
        </g>
      );
    case 'bold_chevron':
      return (
        <g>
          <polygon points="10,42 75,86 140,42 140,62 75,106 10,62" fill={sec} />
          <polygon points="10,62 75,106 140,62 140,68 75,112 10,68" fill={acc} />
        </g>
      );
    case 'double_chevron':
      return (
        <g>
          <polygon points="10,36 75,74 140,36 140,48 75,86 10,48" fill={sec} />
          <polygon points="10,56 75,94 140,56 140,67 75,105 10,67" fill={acc} />
        </g>
      );
    case 'inverted_v':
      return (
        <g>
          <polygon points="10,110 75,58 140,110 140,90 75,38 10,90" fill={sec} />
          <polygon points="10,92 75,40 140,92 140,86 75,34 10,86" fill={acc} />
        </g>
      );
    case 'shoulder_yoke':
      return (
        <g>
          <rect x="8" y="8" width="134" height="38" fill={sec} />
          <rect x="8" y="45" width="134" height="4" fill={acc} />
        </g>
      );
    case 'raglan_sleeves':
      return (
        <g>
          <polygon points="8,10 56,10 42,74 8,74" fill={sec} />
          <polygon points="142,10 94,10 108,74 142,74" fill={sec} />
          <line x1="56" y1="10" x2="42" y2="62" stroke={acc} strokeWidth="2.5" />
          <line x1="94" y1="10" x2="108" y2="62" stroke={acc} strokeWidth="2.5" />
        </g>
      );
    case 'half_and_half':
      return (
        <g>
          <rect x="75" y="8" width="70" height="136" fill={sec} />
          <rect x="73.5" y="8" width="3" height="136" fill={acc} />
        </g>
      );
    case 'quartered':
      return (
        <g>
          <rect x="75" y="8" width="70" height="68" fill={sec} />
          <rect x="8" y="76" width="67" height="68" fill={sec} />
          <rect x="74" y="8" width="2" height="136" fill={acc} opacity="0.8" />
          <rect x="8" y="75" width="134" height="2" fill={acc} opacity="0.8" />
        </g>
      );
    case 'diamond_lattice':
      return (
        <g stroke={acc} strokeWidth="1.6" fill="none" opacity="0.58">
          {[-40, -16, 8, 32, 56, 80, 104, 128].map((x) => (
            <React.Fragment key={x}>
              <line x1={x} y1="10" x2={x + 95} y2="144" />
              <line x1={x + 95} y1="10" x2={x} y2="144" />
            </React.Fragment>
          ))}
        </g>
      );
    case 'honeycomb_hex':
      return (
        <g stroke={acc} strokeWidth="1.4" fill="none" opacity="0.5">
          {[24, 48, 72, 96, 120].map((y, row) =>
            [26, 52, 78, 104, 130].map((x) => {
              const ox = row % 2 === 0 ? x : x - 13;
              return (
                <polygon
                  key={`${row}-${x}`}
                  points={`${ox},${y - 9} ${ox + 8},${y - 4.5} ${ox + 8},${y + 4.5} ${ox},${y + 9} ${ox - 8},${y + 4.5} ${ox - 8},${y - 4.5}`}
                />
              );
            }),
          )}
        </g>
      );
    case 'lightning_bolt':
      return (
        <g>
          <polygon
            points="84,12 52,72 74,72 56,140 102,62 78,62 104,12"
            fill={acc}
            opacity="0.88"
          />
          <polygon
            points="88,12 62,68 78,68 62,140 96,66 80,66"
            fill={sec}
            opacity="0.6"
          />
        </g>
      );
    case 'sunburst_rays':
      return (
        <g opacity="0.65">
          {Array.from({ length: 12 }, (_, i) => {
            const a1 = (i * 30 * Math.PI) / 180;
            const a2 = ((i * 30 + 13) * Math.PI) / 180;
            return (
              <polygon
                key={i}
                points={`75,66 ${75 + Math.cos(a1) * 105},${66 + Math.sin(a1) * 105} ${75 + Math.cos(a2) * 105},${66 + Math.sin(a2) * 105}`}
                fill={i % 2 === 0 ? sec : acc}
                opacity={i % 2 === 0 ? 0.55 : 0.35}
              />
            );
          })}
        </g>
      );
    case 'mountain_peaks':
      return (
        <g>
          <polygon points="10,142 46,84 74,116 104,74 142,142" fill={sec} />
          <polyline
            points="10,136 46,78 74,110 104,68 142,136"
            fill="none"
            stroke={acc}
            strokeWidth="3"
          />
        </g>
      );
    case 'tidal_waves':
      return (
        <g fill="none" strokeLinecap="round">
          {[82, 98, 114, 130].map((y, idx) => (
            <path
              key={y}
              d={`M 10 ${y} Q 40 ${y - 12} 75 ${y} T 140 ${y}`}
              stroke={idx % 2 === 0 ? acc : sec}
              strokeWidth={idx % 2 === 0 ? 4 : 7}
              opacity="0.82"
            />
          ))}
        </g>
      );
    case 'cyber_circuit':
      return (
        <g stroke={acc} strokeWidth="1.8" fill="none" opacity="0.7">
          <path d="M 46 28 L 46 56 L 62 72 L 62 118" />
          <path d="M 104 28 L 104 62 L 88 78 L 88 126" />
          <path d="M 75 140 L 75 94 L 94 75" />
          <circle cx="46" cy="56" r="2.6" fill={acc} />
          <circle cx="62" cy="118" r="2.6" fill={acc} />
          <circle cx="104" cy="62" r="2.6" fill={acc} />
          <circle cx="88" cy="126" r="2.6" fill={acc} />
          <circle cx="94" cy="75" r="2.6" fill={acc} />
        </g>
      );
    case 'vertical_gradient':
      return <rect x="8" y="8" width="134" height="136" fill={`url(#${uid}_vgrad)`} />;
    case 'hem_gradient':
      return <rect x="8" y="68" width="134" height="76" fill={`url(#${uid}_hgrad)`} />;
    case 'side_panels':
      return (
        <g>
          <path d="M 42 54 Q 56 96 42 140 L 34 140 L 34 54 Z" fill={sec} />
          <path d="M 108 54 Q 94 96 108 140 L 116 140 L 116 54 Z" fill={sec} />
          <path d="M 42 54 Q 56 96 42 140" fill="none" stroke={acc} strokeWidth="2.4" />
          <path d="M 108 54 Q 94 96 108 140" fill="none" stroke={acc} strokeWidth="2.4" />
        </g>
      );
    case 'piping_trim':
      return (
        <g fill="none" stroke={acc} strokeWidth="2.5">
          <path d="M 46 22 Q 52 80 46 138" />
          <path d="M 104 22 Q 98 80 104 138" />
          <path d="M 24 44 L 44 56" />
          <path d="M 126 44 L 106 56" />
        </g>
      );
    case 'royal_band':
      return (
        <g>
          <rect x="10" y="54" width="130" height="28" fill={sec} />
          <rect x="10" y="51" width="130" height="3.5" fill={acc} />
          <rect x="10" y="82" width="130" height="3.5" fill={acc} />
        </g>
      );
    case 'crosshatch':
      return (
        <g stroke={sec} strokeWidth="1.5" opacity="0.55">
          {Array.from({ length: 12 }, (_, i) => (
            <React.Fragment key={i}>
              <line x1={12 + i * 12} y1="10" x2={12 + i * 12} y2="142" />
              <line x1="10" y1={14 + i * 12} x2="142" y2={14 + i * 12} />
            </React.Fragment>
          ))}
        </g>
      );
    case 'tiger_stripes':
      return (
        <g fill={sec} opacity="0.82">
          <polygon points="36,34 68,42 38,52" />
          <polygon points="114,44 80,54 112,62" />
          <polygon points="36,74 72,82 38,94" />
          <polygon points="114,88 76,98 112,108" />
          <polygon points="38,116 74,124 40,136" />
        </g>
      );
    case 'winged_shoulders':
      return (
        <g>
          <polygon points="10,24 58,42 48,54 10,44" fill={sec} />
          <polygon points="140,24 92,42 102,54 140,44" fill={sec} />
          <polygon points="10,44 52,55 46,62 10,53" fill={acc} />
          <polygon points="140,44 98,55 104,62 140,53" fill={acc} />
        </g>
      );
    case 'arrowhead':
      return (
        <g>
          <polygon points="75,38 112,78 96,78 75,56 54,78 38,78" fill={acc} />
          <polygon points="75,64 112,104 96,104 75,82 54,104 38,104" fill={sec} />
          <polygon points="75,90 112,130 96,130 75,108 54,130 38,130" fill={acc} opacity="0.65" />
        </g>
      );
    case 'starburst_dots':
      return (
        <g fill={acc} opacity="0.65">
          {[28, 46, 64, 82, 100, 118, 134].map((y, r) =>
            [36, 52, 68, 84, 100, 116].map((x, c) => (
              <circle key={`${r}-${c}`} cx={x + (r % 2) * 6} cy={y} r={r > 3 ? 2.4 : 1.5} />
            )),
          )}
        </g>
      );
    case 'mosaic_shards':
      return (
        <g opacity="0.72">
          <polygon points="36,16 75,44 42,68" fill={sec} />
          <polygon points="114,22 75,44 108,76" fill={sec} opacity="0.75" />
          <polygon points="42,68 75,44 82,94 40,108" fill={acc} opacity="0.35" />
          <polygon points="108,76 82,94 110,136" fill={sec} />
          <polygon points="40,108 82,94 64,140" fill={acc} opacity="0.55" />
        </g>
      );
    case 'zigzag_pulse':
      return (
        <g fill="none" strokeLinejoin="miter">
          <polyline points="10,72 30,52 50,72 70,52 90,72 110,52 130,72 145,57" stroke={sec} strokeWidth="10" />
          <polyline points="10,82 30,62 50,82 70,62 90,82 110,62 130,82 145,67" stroke={acc} strokeWidth="3.5" />
        </g>
      );
    case 'retro_90s_band':
      return (
        <g>
          <rect x="10" y="28" width="130" height="16" fill={sec} />
          <polygon points="42,44 58,58 75,44 92,58 108,44" fill={acc} />
          <rect x="10" y="122" width="130" height="8" fill={acc} />
        </g>
      );
    case 'diagonal_pinstripes':
      return (
        <g stroke={acc} strokeWidth="1.8" opacity="0.6">
          {Array.from({ length: 14 }, (_, i) => (
            <line key={i} x1={-20 + i * 14} y1="145" x2={55 + i * 14} y2="5" />
          ))}
        </g>
      );
    case 'tricolor_chest':
      return (
        <g>
          <rect x="10" y="42" width="130" height="10" fill={sec} />
          <rect x="10" y="52" width="130" height="8" fill={acc} />
          <rect x="10" y="60" width="130" height="6" fill="#ffffff" opacity="0.7" />
        </g>
      );
    case 'ribbon_stripe':
      return (
        <g>
          <rect x="64" y="10" width="22" height="134" fill={sec} />
          <rect x="61" y="10" width="3" height="134" fill={acc} />
          <rect x="86" y="10" width="3" height="134" fill={acc} />
        </g>
      );
    case 'flame_hem':
      return (
        <g>
          <path
            d="M 10 142 L 10 108 Q 24 88 38 112 Q 52 76 66 108 Q 76 68 88 106 Q 104 78 118 112 Q 130 92 142 110 L 142 142 Z"
            fill={sec}
          />
          <path
            d="M 10 142 L 10 120 Q 28 104 42 124 Q 58 94 75 122 Q 94 96 110 124 Q 128 108 142 122 L 142 142 Z"
            fill={acc}
            opacity="0.82"
          />
        </g>
      );
    case 'crystal_facets':
      return (
        <g opacity="0.62">
          <polygon points="75,18 42,60 75,78" fill={sec} />
          <polygon points="75,18 108,60 75,78" fill={acc} opacity="0.55" />
          <polygon points="42,60 75,78 42,136" fill={acc} opacity="0.35" />
          <polygon points="108,60 75,78 108,136" fill={sec} />
          <polygon points="75,78 42,136 108,136" fill={sec} opacity="0.5" />
        </g>
      );
    case 'shatter_glass':
      return (
        <g stroke={acc} strokeWidth="1.2" opacity="0.72">
          <polygon points="40,22 72,48 44,72" fill={sec} />
          <polygon points="72,48 110,30 96,76" fill={acc} opacity="0.35" />
          <polygon points="44,72 96,76 68,114" fill={sec} opacity="0.7" />
          <polygon points="96,76 112,126 68,114" fill={sec} />
          <polygon points="44,72 68,114 40,138" fill={acc} opacity="0.4" />
        </g>
      );
    case 'horizon_lines':
      return (
        <g>
          {[88, 97, 106, 115, 124, 133].map((y, idx) => (
            <rect
              key={y}
              x="10"
              y={y}
              width="130"
              height={1.6 + idx * 0.85}
              fill={idx % 2 === 0 ? acc : sec}
              opacity="0.85"
            />
          ))}
        </g>
      );
    case 'plaid_tartan':
      return (
        <g opacity="0.55">
          {[32, 62, 92, 122].map((x) => (
            <rect key={`v-${x}`} x={x} y="10" width="12" height="134" fill={sec} />
          ))}
          {[34, 66, 98, 130].map((y) => (
            <rect key={`h-${y}`} x="10" y={y} width="130" height="10" fill={sec} />
          ))}
          {[37, 67, 97].map((x) => (
            <rect key={`av-${x}`} x={x} y="10" width="2" height="134" fill={acc} />
          ))}
          {[38, 70, 102].map((y) => (
            <rect key={`ah-${y}`} x="10" y={y} width="130" height="2" fill={acc} />
          ))}
        </g>
      );
    case 'floodlight_beams':
      return (
        <g opacity="0.52">
          <polygon points="22,12 46,12 96,142 66,142" fill={acc} />
          <polygon points="104,12 128,12 84,142 54,142" fill={sec} />
        </g>
      );
    case 'royal_argyle':
      return (
        <g opacity="0.72">
          {[42, 74, 106].map((y) =>
            [49, 75, 101].map((x) => (
              <polygon
                key={`${x}-${y}`}
                points={`${x},${y - 14} ${x + 12},${y} ${x},${y + 14} ${x - 12},${y}`}
                fill={sec}
                stroke={acc}
                strokeWidth="1.2"
              />
            )),
          )}
        </g>
      );
    case 'velocity_streaks':
      return (
        <g>
          <polygon points="18,124 122,40 132,46 28,130" fill={sec} />
          <polygon points="26,134 128,54 134,58 32,138" fill={acc} />
          <polygon points="16,108 106,34 112,38 22,112" fill={acc} opacity="0.7" />
        </g>
      );
    case 'crest_watermark':
      return (
        <g opacity="0.28" fill="none" stroke={acc} strokeWidth="3">
          <path d="M 52 50 L 98 50 L 98 84 C 98 104 75 118 75 118 C 75 118 52 104 52 84 Z" />
          <path d="M 60 62 L 90 62 L 90 82 C 90 95 75 106 75 106 C 75 106 60 95 60 82 Z" fill={sec} stroke="none" />
        </g>
      );
    case 'split_chevron':
      return (
        <g>
          <polygon points="10,50 72,88 72,106 10,68" fill={sec} />
          <polygon points="140,50 78,88 78,106 140,68" fill={acc} />
        </g>
      );
    case 'gold_crown_trim':
      return (
        <g>
          <rect x="42" y="18" width="66" height="10" fill={sec} />
          <polygon points="44,132 52,118 62,128 75,112 88,128 98,118 106,132 106,140 44,140" fill={acc} opacity="0.88" />
          <rect x="42" y="135" width="66" height="5" fill={sec} />
        </g>
      );
    case 'checkered_flag':
      return (
        <g opacity="0.65">
          {[0, 1, 2, 3, 4, 5, 6].map((r) =>
            [0, 1, 2, 3, 4, 5, 6].map((c) =>
              (r + c) % 2 === 0 ? (
                <rect key={`${r}-${c}`} x={26 + c * 14} y={20 + r * 17} width="14" height="17" fill={sec} />
              ) : null,
            ),
          )}
        </g>
      );
    case 'emerald_mesh':
      return (
        <g>
          <rect x="8" y="8" width="134" height="136" fill={`url(#${uid}_vgrad)`} opacity="0.55" />
          <g stroke={acc} strokeWidth="1" opacity="0.45">
            {Array.from({ length: 9 }, (_, i) => (
              <React.Fragment key={i}>
                <line x1={20 + i * 14} y1="20" x2={20 + i * 14} y2="138" strokeDasharray="3 4" />
                <line x1="20" y1={24 + i * 14} x2="132" y2={24 + i * 14} strokeDasharray="3 4" />
              </React.Fragment>
            ))}
          </g>
        </g>
      );
    case 'sunset_chevron':
      return (
        <g>
          <rect x="8" y="8" width="134" height="136" fill={`url(#${uid}_vgrad)`} opacity="0.45" />
          <polygon points="10,56 75,92 140,56 140,74 75,110 10,74" fill={acc} opacity="0.88" />
        </g>
      );
    case 'heritage_hoop':
      return (
        <g>
          <rect x="10" y="62" width="130" height="30" fill={sec} />
          <rect x="10" y="59" width="130" height="3" fill={acc} />
          <rect x="10" y="92" width="130" height="3" fill={acc} />
        </g>
      );
    default:
      return null;
  }
}

export const JerseySvg: React.FC<JerseySvgProps> = ({
  kit,
  clubCode = 'XI',
  view = 'front',
  playerName = 'CAPTAIN',
  playerNumber = 7,
  size = 120,
  showTrousers = false,
  className = '',
  minimal = false,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const richKit = normalizeToRichKit(kit, { shortName: clubCode });
  const brand = getBrandById(richKit.brandId);
  const ink = getSponsorInkColor(richKit);
  const accent = richKit.accentColor || '#f59e0b';
  const collarFill = richKit.collarColor || richKit.secondaryColor;
  const sleeveCuff = richKit.sleeveColor || accent;
  const numInk = richKit.jerseyNumberColor || ink;
  const initials = (richKit.clubInitials || clubCode || 'XI').toUpperCase().slice(0, 4);
  const chestSponsorLabel = (richKit.sponsorText && richKit.sponsorText.trim().length > 0
    ? richKit.sponsorText.trim()
    : brand.name
  ).toUpperCase();
  const isLight = getColorLuminance(richKit.primaryColor) > 0.56;
  const outlineStroke = isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.28)';
  const viewH = showTrousers ? 236 : 150;
  const aspectH = Math.round((size * viewH) / 150);

  return (
    <svg
      width={size}
      height={aspectH}
      viewBox={`0 0 150 ${viewH}`}
      className={`shrink-0 select-none ${className}`}
      aria-label={`${initials} cricket jersey (${view})`}
    >
      <defs>
        <clipPath id={`${uid}_clip`}>
          <path d={JERSEY_BODY_PATH} />
        </clipPath>
        <clipPath id={`${uid}_torso`}>
          <path d={TORSO_ONLY_PATH} />
        </clipPath>
        <clipPath id={`${uid}_crest`}>
          <circle cx="0" cy="0" r="9" />
        </clipPath>
        <linearGradient id={`${uid}_vgrad`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={richKit.primaryColor} />
          <stop offset="100%" stopColor={richKit.secondaryColor} />
        </linearGradient>
        <linearGradient id={`${uid}_hgrad`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={richKit.secondaryColor} stopOpacity="0" />
          <stop offset="100%" stopColor={richKit.secondaryColor} stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id={`${uid}_shade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="22%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="78%" stopColor="#000000" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
        </linearGradient>
      </defs>

      {/* Base Jersey Silhouette */}
      <path d={JERSEY_BODY_PATH} fill={richKit.primaryColor} />

      {/* 52-Pattern Clipped Layer */}
      <g clipPath={`url(#${uid}_clip)`}>
        {renderPatternLayer(richKit, uid)}

        {/* Sleeve Cuffs */}
        <polygon points="10,38 26,69 31,66 15,35" fill={sleeveCuff} />
        <polygon points="140,38 124,69 119,66 135,35" fill={sleeveCuff} />

        {/* Subtle Fabric Shading */}
        <rect x="8" y="8" width="134" height="136" fill={`url(#${uid}_shade)`} />
      </g>

      {/* Jersey Outline */}
      <path
        d={JERSEY_BODY_PATH}
        fill="none"
        stroke={outlineStroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Collar Styles */}
      {richKit.collarStyle === 'vneck' && (
        <g>
          <path d="M 60 13 L 75 30 L 90 13" fill="none" stroke={accent} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 62 12 L 75 26 L 88 12 Z" fill={collarFill} />
        </g>
      )}
      {richKit.collarStyle === 'polo' && (
        <g>
          <polygon points="58,12 75,26 64,28 54,18" fill={accent} stroke={outlineStroke} strokeWidth="0.8" />
          <polygon points="92,12 75,26 86,28 96,18" fill={accent} stroke={outlineStroke} strokeWidth="0.8" />
          <rect x="73" y="23" width="4" height="15" rx="1.5" fill={collarFill} />
          <circle cx="75" cy="28" r="1.2" fill={accent} />
          <circle cx="75" cy="34" r="1.2" fill={accent} />
        </g>
      )}
      {richKit.collarStyle === 'crew' && (
        <path d="M 60 13 C 66 25 84 25 90 13" fill={collarFill} stroke={accent} strokeWidth="3.8" />
      )}
      {richKit.collarStyle === 'mandarin' && (
        <g>
          <path
            d="M 59 14 L 59 22 C 68 27 82 27 91 22 L 91 14 C 82 18 68 18 59 14 Z"
            fill={collarFill}
            stroke={accent}
            strokeWidth="2"
          />
          <line x1="75" y1="22" x2="75" y2="33" stroke={accent} strokeWidth="2.2" />
        </g>
      )}

      {/* Front View: Club Crest / Custom Logo + Chest Sponsor + Initials */}
      {!minimal && view === 'front' && (
        <g>
          <g transform="translate(92, 46)">
            <path
              d="M -9 -9 L 9 -9 L 9 1 C 9 7 0 11 0 11 C 0 11 -9 7 -9 1 Z"
              fill={richKit.secondaryColor}
              stroke={accent}
              strokeWidth="1.6"
            />
            {richKit.logoUrl ? (
              <image
                href={richKit.logoUrl}
                x="-7"
                y="-7"
                width="14"
                height="14"
                clipPath={`url(#${uid}_crest)`}
                preserveAspectRatio="xMidYMid slice"
              />
            ) : (
              <text
                x="0"
                y="2.5"
                textAnchor="middle"
                fill="#ffffff"
                fontSize={initials.length > 3 ? '4.5' : '5.4'}
                fontWeight="900"
                fontFamily="'Chakra Petch', sans-serif"
              >
                {initials}
              </text>
            )}
          </g>

          {/* Right Chest Mini Brand Mark */}
          {renderBrandEmblem(brand.id, ink, accent, 56, 46, 0.45)}

          {/* Main Chest Sponsor Lockup */}
          <g transform="translate(75, 78)">
            <rect
              x="-30"
              y="-15"
              width="60"
              height="30"
              rx="5"
              fill={isLight ? 'rgba(255,255,255,0.52)' : 'rgba(2,6,23,0.48)'}
            />
            {renderBrandEmblem(brand.id, ink, accent, 0, -5, 0.68)}
            <text
              x="0"
              y="10.5"
              textAnchor="middle"
              fill={ink}
              fontSize={chestSponsorLabel.length > 10 ? '6.4' : chestSponsorLabel.length > 7 ? '7.6' : '8.8'}
              fontWeight="900"
              letterSpacing="0.4"
              fontFamily="'Chakra Petch', sans-serif"
            >
              {chestSponsorLabel.slice(0, 14)}
            </text>
          </g>

          {/* Subtle Club Initials Hem Stamp */}
          <text
            x="75"
            y="126"
            textAnchor="middle"
            fill={ink}
            opacity="0.76"
            fontSize="6.5"
            fontWeight="800"
            letterSpacing="1.6"
            fontFamily="'Chakra Petch', sans-serif"
          >
            {initials} • 26
          </text>
        </g>
      )}

      {/* Back View: Player Name + Squad Number + Brand Footer */}
      {!minimal && view === 'back' && (
        <g>
          <text
            x="75"
            y="54"
            textAnchor="middle"
            fill={numInk}
            fontSize="10.5"
            fontWeight="900"
            letterSpacing="1.2"
            fontFamily="'Chakra Petch', sans-serif"
          >
            {(playerName || 'PLAYER').toUpperCase().slice(0, 12)}
          </text>
          <text
            x="75"
            y="102"
            textAnchor="middle"
            fill={numInk}
            stroke={accent}
            strokeWidth="1.2"
            fontSize="42"
            fontWeight="900"
            fontFamily="'Chakra Petch', sans-serif"
          >
            {String(playerNumber)}
          </text>
          <text
            x="75"
            y="128"
            textAnchor="middle"
            fill={ink}
            opacity="0.82"
            fontSize="7"
            fontWeight="800"
            fontFamily="'Chakra Petch', sans-serif"
          >
            {chestSponsorLabel.slice(0, 14)}
          </text>
        </g>
      )}

      {/* Tailored Matching Cricket Trousers Preview */}
      {showTrousers && (
        <g transform="translate(0, 144)">
          <path
            d="M 46 3 L 104 3 L 111 84 L 82 84 L 75 26 L 68 84 L 39 84 Z"
            fill={richKit.trousersColor}
            stroke={outlineStroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect
            x="46"
            y="2"
            width="58"
            height="7"
            rx="1.5"
            fill={richKit.primaryColor}
            stroke={outlineStroke}
            strokeWidth="1"
          />
          <rect x="72" y="4" width="6" height="3" rx="1" fill={accent} />
          <line x1="46" y1="9" x2="40" y2="82" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="104" y1="9" x2="110" y2="82" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="75" y1="26" x2="75" y2="14" stroke="rgba(0,0,0,0.28)" strokeWidth="1.2" />
          <line x1="48" y1="46" x2="64" y2="46" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <line x1="86" y1="46" x2="102" y2="46" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
};
