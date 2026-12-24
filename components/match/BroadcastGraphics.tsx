import React, { useState } from 'react';
import { GameData, Inning, MatchResult, BattingPerformance, BowlingPerformance, Format } from '../../types';
import { INITIAL_SPONSORSHIPS, TOURNAMENT_LOGOS } from '../../data';
import {
    getTeamVisuals,
    formatBroadcastPlayerName,
    getPlayerNationality,
    getTopBatters,
    getTopBowlers,
    formatMatchHeading,
    getCurrentOverBoxes,
} from '../../utils/match/matchHelpers';

/**
 * Crisp inline SVG rectangular country flag for cricket nations
 */
export const CountryFlag: React.FC<{ nationality?: string; className?: string; size?: 'xs' | 'sm' | 'md' }> = ({
    nationality = 'Pakistan',
    className,
    size = 'xs',
}) => {
    const sizeClass = className || (size === 'md' ? 'w-7 h-[18px]' : size === 'sm' ? 'w-5 h-3.5' : 'w-[18px] h-[12px]');
    const nat = (nationality || 'Pakistan').trim().toLowerCase();

    const renderPakistanFlag = () => (
        <>
            <rect width="6" height="16" x="0" y="0" fill="#FFFFFF" />
            <rect width="18" height="16" x="6" y="0" fill="#01411C" />
            <circle cx="15" cy="8" r="3.4" fill="#FFFFFF" />
            <circle cx="16.1" cy="7.5" r="2.8" fill="#01411C" />
            <polygon points="17.2,6.2 17.7,7.6 19,7.6 18,8.4 18.4,9.8 17.2,8.9 16,9.8 16.4,8.4 15.4,7.6 16.7,7.6" fill="#FFFFFF" />
        </>
    );

    const renderFlagContent = () => {
        switch (nat) {
            case 'india':
                return (
                    <>
                        <rect width="24" height="5.33" y="0" fill="#FF9933" />
                        <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
                        <rect width="24" height="5.33" y="10.67" fill="#138808" />
                        <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.7" />
                        <circle cx="12" cy="8" r="0.6" fill="#000080" />
                    </>
                );
            case 'pakistan':
            case 'pak':
            case 'local':
            case 'national':
            case 'domestic':
            case '':
                return renderPakistanFlag();
            case 'sri lanka':
                return (
                    <>
                        <rect width="24" height="16" fill="#FFB703" />
                        <rect width="4" height="12" x="2" y="2" fill="#00534E" />
                        <rect width="4" height="12" x="6" y="2" fill="#EB7400" />
                        <rect width="11" height="12" x="11" y="2" fill="#8D153A" />
                        <circle cx="16.5" cy="8" r="2.4" fill="#FFB703" />
                    </>
                );
            case 'uae':
                return (
                    <>
                        <rect width="18" height="5.33" x="6" y="0" fill="#00732F" />
                        <rect width="18" height="5.34" x="6" y="5.33" fill="#FFFFFF" />
                        <rect width="18" height="5.33" x="6" y="10.67" fill="#000000" />
                        <rect width="6" height="16" x="0" y="0" fill="#FF0000" />
                    </>
                );
            case 'west indies':
                return (
                    <>
                        <rect width="24" height="16" fill="#7B0D2E" />
                        <rect width="24" height="2.2" y="13.8" fill="#F4C430" />
                        <ellipse cx="12" cy="8" rx="4.5" ry="3.2" fill="#17A2B8" opacity="0.9" />
                        <rect x="11.2" y="3.8" width="1.6" height="6" fill="#F4C430" />
                        <circle cx="12" cy="3.6" r="1.4" fill="#0E9F6E" />
                    </>
                );
            case 'afghanistan':
                return (
                    <>
                        <rect width="8" height="16" x="0" y="0" fill="#000000" />
                        <rect width="8" height="16" x="8" y="0" fill="#D32011" />
                        <rect width="8" height="16" x="16" y="0" fill="#007A36" />
                        <circle cx="12" cy="8" r="2.1" fill="none" stroke="#FACC15" strokeWidth="0.9" />
                    </>
                );
            case 'england':
                return (
                    <>
                        <rect width="24" height="16" fill="#FFFFFF" />
                        <rect width="24" height="3.2" y="6.4" fill="#CE1124" />
                        <rect width="3.4" height="16" x="10.3" fill="#CE1124" />
                    </>
                );
            case 'scotland':
                return (
                    <>
                        <rect width="24" height="16" fill="#005EB8" />
                        <line x1="0" y1="0" x2="24" y2="16" stroke="#FFFFFF" strokeWidth="2.8" />
                        <line x1="24" y1="0" x2="0" y2="16" stroke="#FFFFFF" strokeWidth="2.8" />
                    </>
                );
            case 'australia':
                return (
                    <>
                        <rect width="24" height="16" fill="#012169" />
                        <rect width="10.5" height="8" fill="#012169" />
                        <line x1="0" y1="0" x2="10.5" y2="8" stroke="#FFFFFF" strokeWidth="1.4" />
                        <line x1="10.5" y1="0" x2="0" y2="8" stroke="#FFFFFF" strokeWidth="1.4" />
                        <rect width="10.5" height="2" y="3" fill="#E4002B" />
                        <rect width="2" height="8" x="4.25" fill="#E4002B" />
                        <circle cx="17.5" cy="4.2" r="1" fill="#FFFFFF" />
                        <circle cx="19.5" cy="8" r="0.9" fill="#FFFFFF" />
                        <circle cx="17.2" cy="11.8" r="1" fill="#FFFFFF" />
                        <circle cx="5.2" cy="12" r="1.4" fill="#FFFFFF" />
                    </>
                );
            case 'new zealand':
                return (
                    <>
                        <rect width="24" height="16" fill="#00247D" />
                        <line x1="0" y1="0" x2="10.5" y2="8" stroke="#FFFFFF" strokeWidth="1.3" />
                        <line x1="10.5" y1="0" x2="0" y2="8" stroke="#FFFFFF" strokeWidth="1.3" />
                        <rect width="10.5" height="2" y="3" fill="#CC142B" />
                        <rect width="2" height="8" x="4.25" fill="#CC142B" />
                        <circle cx="17.5" cy="4" r="1.1" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.5" />
                        <circle cx="20" cy="7.5" r="1" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.5" />
                        <circle cx="17.5" cy="12" r="1.1" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.5" />
                    </>
                );
            case 'south africa':
                return (
                    <>
                        <rect width="24" height="8" y="0" fill="#DE3831" />
                        <rect width="24" height="8" y="8" fill="#002395" />
                        <polygon points="0,0 11,8 0,16" fill="#000000" />
                        <polyline points="0,0 11,8 24,8" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
                        <polyline points="0,16 11,8 24,8" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
                        <polyline points="0,0 11,8 24,8" fill="none" stroke="#007A4D" strokeWidth="1.8" />
                        <polyline points="0,16 11,8 24,8" fill="none" stroke="#007A4D" strokeWidth="1.8" />
                    </>
                );
            case 'bangladesh':
                return (
                    <>
                        <rect width="24" height="16" fill="#006A4E" />
                        <circle cx="10.5" cy="8" r="4.4" fill="#F42A41" />
                    </>
                );
            case 'netherlands':
                return (
                    <>
                        <rect width="24" height="5.33" y="0" fill="#AE1C28" />
                        <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
                        <rect width="24" height="5.33" y="10.67" fill="#21468B" />
                    </>
                );
            case 'ireland':
                return (
                    <>
                        <rect width="8" height="16" x="0" y="0" fill="#169B62" />
                        <rect width="8" height="16" x="8" y="0" fill="#FFFFFF" />
                        <rect width="8" height="16" x="16" y="0" fill="#FF883E" />
                    </>
                );
            case 'usa':
                return (
                    <>
                        <rect width="24" height="16" fill="#B22234" />
                        <rect width="24" height="2.2" y="2.3" fill="#FFFFFF" />
                        <rect width="24" height="2.2" y="6.9" fill="#FFFFFF" />
                        <rect width="24" height="2.2" y="11.5" fill="#FFFFFF" />
                        <rect width="10.5" height="9" fill="#3C3B6E" />
                        <circle cx="3" cy="2.5" r="0.7" fill="#FFFFFF" />
                        <circle cx="7" cy="2.5" r="0.7" fill="#FFFFFF" />
                        <circle cx="5" cy="4.5" r="0.7" fill="#FFFFFF" />
                        <circle cx="3" cy="6.5" r="0.7" fill="#FFFFFF" />
                        <circle cx="7" cy="6.5" r="0.7" fill="#FFFFFF" />
                    </>
                );
            case 'canada':
                return (
                    <>
                        <rect width="6" height="16" x="0" fill="#FF0000" />
                        <rect width="12" height="16" x="6" fill="#FFFFFF" />
                        <rect width="6" height="16" x="18" fill="#FF0000" />
                        <polygon points="12,3.5 13.5,6.8 15.8,6.3 14.5,9 15.6,10.2 12.6,10.2 12.6,12.5 11.4,12.5 11.4,10.2 8.4,10.2 9.5,9 8.2,6.3 10.5,6.8" fill="#FF0000" />
                    </>
                );
            case 'zimbabwe':
                return (
                    <>
                        <rect width="24" height="2.3" y="0" fill="#319208" />
                        <rect width="24" height="2.3" y="2.3" fill="#FFD200" />
                        <rect width="24" height="2.3" y="4.6" fill="#DE2010" />
                        <rect width="24" height="2.2" y="6.9" fill="#000000" />
                        <rect width="24" height="2.3" y="9.1" fill="#DE2010" />
                        <rect width="24" height="2.3" y="11.4" fill="#FFD200" />
                        <rect width="24" height="2.3" y="13.7" fill="#319208" />
                        <polygon points="0,0 9.5,8 0,16" fill="#FFFFFF" />
                        <polygon points="3.6,5.5 4.4,7.4 6.4,7.4 4.8,8.5 5.4,10.4 3.6,9.2 1.8,10.4 2.4,8.5 0.8,7.4 2.8,7.4" fill="#DE2010" />
                    </>
                );
            case 'nepal':
                return (
                    <>
                        <rect width="24" height="16" fill="#1E293B" />
                        <polygon points="3,1 16,7.5 7,7.5 17,15 3,15" fill="#DC143C" stroke="#003893" strokeWidth="1.2" />
                        <circle cx="7.5" cy="11.5" r="1.4" fill="#FFFFFF" />
                    </>
                );
            case 'namibia':
                return (
                    <>
                        <rect width="24" height="16" fill="#003580" />
                        <polygon points="0,16 24,0 24,16" fill="#009543" />
                        <line x1="0" y1="16" x2="24" y2="0" stroke="#FFFFFF" strokeWidth="4" />
                        <line x1="0" y1="16" x2="24" y2="0" stroke="#D21034" strokeWidth="2.4" />
                        <circle cx="5" cy="4.2" r="2" fill="#FFCE00" />
                    </>
                );
            case 'oman':
                return (
                    <>
                        <rect width="18" height="5.33" x="6" y="0" fill="#FFFFFF" />
                        <rect width="18" height="5.34" x="6" y="5.33" fill="#DB161B" />
                        <rect width="18" height="5.33" x="6" y="10.67" fill="#008000" />
                        <rect width="7" height="16" x="0" fill="#DB161B" />
                    </>
                );
            default:
                // Default local crest -> Pakistan flag
                return renderPakistanFlag();
        }
    };

    const resolvedLabel = ['local', 'national', 'domestic', ''].includes(nat) ? 'Pakistan' : nationality;

    return (
        <svg
            viewBox="0 0 24 16"
            className={`${sizeClass} shrink-0 rounded-[2px] border border-white/25 shadow-sm overflow-hidden`}
            aria-label={resolvedLabel}
        >
            {renderFlagContent()}
        </svg>
    );
};

/**
 * Angled Frosted Glass Team Crest Housing (matches both broadcast screenshots)
 */
export const BroadcastTeamShield: React.FC<{
    teamNameOrId?: string | null;
    gameData?: GameData | null;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    className?: string;
}> = ({ teamNameOrId, gameData, size = 'md', className = '' }) => {
    const team = getTeamVisuals(teamNameOrId, gameData);
    const sizeClasses = {
        xs: 'w-7 h-8 p-1',
        sm: 'w-9 h-10 p-1.5',
        md: 'w-11 h-12 p-1.5',
        lg: 'w-14 h-16 p-2',
    }[size];

    return (
        <div
            className={`relative shrink-0 flex items-center justify-center rounded-md border border-white/35 shadow-xl overflow-hidden ${sizeClasses} ${className}`}
            style={{
                background: `linear-gradient(155deg, rgba(255,255,255,0.22) 0%, ${team.primaryColor}45 55%, rgba(10,6,24,0.88) 100%)`,
                transform: 'skewX(-6deg)',
                backdropFilter: 'blur(8px)',
            }}
        >
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/40 pointer-events-none" />
            <div
                className="w-full h-full flex items-center justify-center relative z-10"
                style={{ transform: 'skewX(6deg)' }}
                dangerouslySetInnerHTML={{ __html: team.logoSvg }}
            />
        </div>
    );
};

/**
 * Deep Purple-Magenta Broadcast Studio Backdrop with subtle light beams
 */
export const BroadcastBackdrop: React.FC<{
    children: React.ReactNode;
    className?: string;
    watermarkSvg?: string;
}> = ({ children, className = '', watermarkSvg }) => (
    <div className={`relative overflow-hidden broadcast-studio-bg text-white ${className}`}>
        {/* Diagonal Studio Light Streaks */}
        <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
                backgroundImage:
                    'repeating-linear-gradient(122deg, rgba(217,70,239,0.16) 0px, rgba(217,70,239,0.16) 16px, transparent 16px, transparent 58px)',
            }}
        />
        <div
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, #ec4899 0%, transparent 70%)' }}
        />
        <div
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)' }}
        />
        {watermarkSvg && (
            <div
                className="pointer-events-none absolute -left-8 bottom-4 w-56 h-56 opacity-[0.06] text-white"
                dangerouslySetInnerHTML={{ __html: watermarkSvg }}
            />
        )}
        <div className="relative z-10 h-full">{children}</div>
    </div>
);

/**
 * Top-Left Tournament Bug + Top-Right Broadcaster Bug
 */
export const BroadcastCornerBugs: React.FC<{
    gameData?: GameData | null;
    format?: Format;
    isLive?: boolean;
    compact?: boolean;
}> = ({ gameData, format, isLive = true, compact = false }) => {
    const activeFormat = format || gameData?.currentFormat || Format.T20;
    const sponsorship = gameData?.sponsorships?.[activeFormat] || INITIAL_SPONSORSHIPS[activeFormat];

    return (
        <div className="pointer-events-none flex items-start justify-between w-full gap-2">
            {/* Top-Left Tournament Crest */}
            <div className="flex items-center gap-2 bg-slate-950/65 backdrop-blur-md border border-white/20 px-2.5 py-1 rounded-sm shadow-lg">
                <div
                    className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} text-white shrink-0`}
                    dangerouslySetInnerHTML={{ __html: sponsorship?.tournamentLogo || TOURNAMENT_LOGOS[0].svg }}
                />
                <div className="leading-none">
                    <div className="text-[9px] font-bold uppercase tracking-widest text-fuchsia-300">
                        {sponsorship?.sponsorName || 'PREMIER'}
                    </div>
                    <div className="font-broadcast text-xs sm:text-sm font-extrabold uppercase text-white tracking-wider">
                        {sponsorship?.tournamentName || activeFormat}
                    </div>
                </div>
            </div>

            {/* Top-Right Broadcaster Bug */}
            <div className="flex items-center gap-1.5 bg-slate-950/65 backdrop-blur-md border border-white/20 px-2.5 py-1 rounded-sm shadow-lg">
                {sponsorship?.tvLogo && (
                    <div
                        className={`w-5 h-5 shrink-0 ${sponsorship?.logoColor || 'text-emerald-400'}`}
                        dangerouslySetInnerHTML={{ __html: sponsorship.tvLogo }}
                    />
                )}
                <span className="font-broadcast text-xs sm:text-sm font-extrabold italic tracking-wider text-emerald-400">
                    {sponsorship?.tvChannel || 'PRIME SPORTS'}
                </span>
                {isLive && (
                    <span className="bg-rose-600 text-white font-broadcast text-[10px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded-[2px]">
                        LIVE
                    </span>
                )}
            </div>
        </div>
    );
};

/**
 * Broadcast Match Summary Card — Styled directly after the Match Summary TV Graphic
 */
export const BroadcastMatchSummaryBoard: React.FC<{
    result: MatchResult;
    gameData?: GameData | null;
    userTeamId?: string;
}> = ({ result, gameData, userTeamId }) => {
    const hasExtraInnings = Boolean(result.thirdInning || result.fourthInning);
    const [inningPair, setInningPair] = useState<'1-2' | '3-4'>('1-2');

    const inningsToShow: Inning[] =
        inningPair === '3-4' && hasExtraInnings
            ? ([result.thirdInning, result.fourthInning].filter(Boolean) as Inning[])
            : ([result.firstInning, result.secondInning].filter(Boolean) as Inning[]);

    const heading = formatMatchHeading(result.matchNumber);
    const activeFormat = result.format || gameData?.currentFormat || Format.T20;
    const sponsorship = gameData?.sponsorships?.[activeFormat] || INITIAL_SPONSORSHIPS[activeFormat];

    const renderInningSection = (inning: Inning, idx: number) => {
        const teamVis = getTeamVisuals(inning.teamId || inning.teamName, gameData);
        const topBatters = getTopBatters(inning, 4);
        const topBowlers = getTopBowlers(inning, 4);
        const isTossWinner = Boolean(result.tossWinnerId && result.tossWinnerId === inning.teamId);
        const isUserTeam = Boolean(userTeamId && inning.teamId === userTeamId);
        const rowCount = Math.max(topBatters.length, topBowlers.length, 1);

        return (
            <div key={`${inning.teamId}-${idx}`} className="w-full">
                {/* Team Gradient Header Strip */}
                <div
                    className="flex items-center justify-between px-3 sm:px-4 py-1.5 border-y border-white/25 relative overflow-hidden"
                    style={{
                        background: `linear-gradient(90deg, ${teamVis.primaryColor}e6 0%, ${teamVis.secondaryColor}d9 68%, rgba(16, 14, 42, 0.92) 100%)`,
                    }}
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div
                            className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-sm bg-black/25 border border-white/30 p-0.5 flex items-center justify-center"
                            dangerouslySetInnerHTML={{ __html: teamVis.logoSvg }}
                        />
                        <div className="flex items-baseline gap-2 min-w-0">
                            <h3 className="font-broadcast text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-white truncate drop-shadow">
                                {inning.teamName}
                            </h3>
                            {isTossWinner && (
                                <span className="font-broadcast text-[11px] sm:text-xs font-bold uppercase tracking-widest text-white/80">
                                    TOSS
                                </span>
                            )}
                            {isUserTeam && (
                                <span className="font-broadcast text-[10px] font-bold uppercase tracking-widest text-amber-300">
                                    • YOU
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                        <span className="font-broadcast text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow">
                            {inning.score}{inning.wickets < 10 ? `-${inning.wickets}` : ''}
                        </span>
                        <span className="font-broadcast text-base sm:text-lg font-bold text-white/90">
                            {inning.overs}
                        </span>
                    </div>
                </div>

                {/* Two-Column Top Performers Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/15 bg-black/20">
                    {/* Left: Top 4 Batters */}
                    <div className="divide-y divide-white/10">
                        {Array.from({ length: rowCount }).map((_, rIdx) => {
                            const bat: BattingPerformance | undefined = topBatters[rIdx];
                            if (!bat) {
                                return (
                                    <div key={`empty-bat-${rIdx}`} className="h-[34px] px-3 hidden sm:flex items-center" />
                                );
                            }
                            const nat = getPlayerNationality(bat.playerId, gameData);
                            return (
                                <div key={bat.playerId} className="h-[34px] px-3 flex items-center justify-between gap-2 text-white">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <CountryFlag nationality={nat} />
                                        <span className="font-broadcast text-sm sm:text-base font-bold uppercase tracking-wide truncate">
                                            {formatBroadcastPlayerName(bat.playerName, 'full')}
                                        </span>
                                        {!bat.isOut && (
                                            <span className="text-[11px] font-black text-emerald-400 shrink-0" title="Not Out">
                                                *
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
                                        <span className="font-broadcast text-base sm:text-lg font-extrabold text-white">
                                            {bat.runs}
                                        </span>
                                        <span className="font-broadcast text-xs sm:text-sm font-semibold text-white/75 w-5 text-right">
                                            {bat.balls}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Right: Top 4 Bowlers */}
                    <div className="divide-y divide-white/10">
                        {Array.from({ length: rowCount }).map((_, rIdx) => {
                            const bowl: BowlingPerformance | undefined = topBowlers[rIdx];
                            if (!bowl) {
                                return (
                                    <div key={`empty-bowl-${rIdx}`} className="h-[34px] px-3 hidden sm:flex items-center" />
                                );
                            }
                            const nat = getPlayerNationality(bowl.playerId, gameData);
                            return (
                                <div key={bowl.playerId} className="h-[34px] px-3 flex items-center justify-between gap-2 text-white">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <CountryFlag nationality={nat} />
                                        <span className="font-broadcast text-sm sm:text-base font-bold uppercase tracking-wide truncate">
                                            {formatBroadcastPlayerName(bowl.playerName, 'full')}
                                        </span>
                                        {bowl.wickets >= 3 && (
                                            <span className="text-[10px] font-black text-emerald-400 shrink-0">▲</span>
                                        )}
                                    </div>
                                    <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
                                        <span className="font-broadcast text-base sm:text-lg font-extrabold text-white">
                                            {bowl.wickets}-{bowl.runsConceded}
                                        </span>
                                        <span className="font-broadcast text-xs sm:text-sm font-semibold text-white/75 w-7 text-right">
                                            {bowl.overs}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <BroadcastBackdrop
            className="rounded-xl border border-white/20 shadow-2xl p-3 sm:p-5"
            watermarkSvg={sponsorship?.tournamentLogo || TOURNAMENT_LOGOS[0].svg}
        >
            {/* Top Corner Broadcast Bugs */}
            <div className="mb-3 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-[11px] font-broadcast uppercase tracking-widest text-fuchsia-200/90">
                    <span>{sponsorship?.sponsorName || 'PREMIER'} {sponsorship?.tournamentName || activeFormat}</span>
                    {hasExtraInnings && (
                        <div className="flex items-center bg-black/35 border border-white/25 rounded-sm overflow-hidden ml-2">
                            <button
                                onClick={() => setInningPair('1-2')}
                                className={`px-2 py-0.5 text-[11px] font-bold uppercase cursor-pointer transition-colors ${inningPair === '1-2' ? 'bg-white text-slate-950' : 'text-white/75 hover:text-white'}`}
                            >
                                1st & 2nd Inn
                            </button>
                            <button
                                onClick={() => setInningPair('3-4')}
                                className={`px-2 py-0.5 text-[11px] font-bold uppercase cursor-pointer transition-colors ${inningPair === '3-4' ? 'bg-white text-slate-950' : 'text-white/75 hover:text-white'}`}
                            >
                                3rd & 4th Inn
                            </button>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1.5 text-emerald-400 font-broadcast text-sm font-extrabold italic tracking-wider">
                    <span>{sponsorship?.tvChannel || 'PRIME SPORTS'}</span>
                </div>
            </div>

            {/* Split Slanted Glass Wing + Main Match Summary Board */}
            <div className="flex flex-col md:flex-row items-stretch gap-3">
                {/* Left Vertical Slanted Glass Title Wing */}
                <div
                    className="md:w-48 lg:w-56 shrink-0 broadcast-glass broadcast-sheen md:broadcast-slanted-wing p-4 sm:p-5 flex md:flex-col items-center md:items-start justify-between relative"
                >
                    <div className="leading-[0.9] text-left">
                        <div className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase text-white tracking-wider">
                            {heading.top}
                        </div>
                        <div className="font-broadcast text-4xl sm:text-5xl font-extrabold uppercase text-white tracking-tight mt-0.5">
                            {heading.bottom}
                        </div>
                    </div>

                    <div className="flex items-center gap-2 md:mt-8">
                        <div
                            className="w-10 h-10 sm:w-12 sm:h-12 text-white drop-shadow"
                            dangerouslySetInnerHTML={{ __html: sponsorship?.tournamentLogo || TOURNAMENT_LOGOS[0].svg }}
                        />
                        <div className="hidden sm:block leading-tight">
                            <div className="font-broadcast text-[11px] uppercase tracking-widest text-fuchsia-200">
                                {sponsorship?.sponsorName}
                            </div>
                            <div className="font-broadcast text-sm font-extrabold uppercase text-white">
                                {sponsorship?.tournamentName || activeFormat}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Main Translucent Broadcast Card */}
                <div className="flex-1 min-w-0 broadcast-glass broadcast-chamfer-br overflow-hidden flex flex-col justify-between">
                    <div>
                        {inningsToShow.map((inn, i) => renderInningSection(inn, i))}
                    </div>

                    {/* Bold Result Footer */}
                    <div className="px-3 sm:px-4 py-2.5 bg-black/35 border-t border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <p className="font-broadcast text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-white leading-tight">
                            {result.summary}
                        </p>
                        {result.manOfTheMatch && (
                            <p className="font-broadcast text-xs sm:text-sm font-bold uppercase tracking-wider text-amber-300 shrink-0">
                                POTM · {result.manOfTheMatch.playerName} ({result.manOfTheMatch.summary})
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </BroadcastBackdrop>
    );
};

export interface BroadcastScorebugProps {
    battingTeamName: string;
    battingTeamId?: string;
    bowlingTeamName: string;
    bowlingTeamId?: string;
    score: number;
    wickets: number;
    overs: string;
    target?: number | null;
    crr: string;
    rrr?: string;
    striker?: BattingPerformance | null;
    nonStriker?: BattingPerformance | null;
    bowler?: BowlingPerformance | null;
    currentInning?: Inning | null;
    recentBalls?: string[];
    isPowerplay?: boolean;
    gameData?: GameData | null;
    compact?: boolean;
}

/**
 * Signature Horizontal Live Broadcast Scorebug Bar (matches Screenshot 2)
 */
export const BroadcastScorebug: React.FC<BroadcastScorebugProps> = ({
    battingTeamName,
    battingTeamId,
    bowlingTeamName,
    bowlingTeamId,
    score,
    wickets,
    overs,
    target,
    crr,
    rrr,
    striker,
    nonStriker,
    bowler,
    currentInning,
    recentBalls = [],
    isPowerplay = false,
    gameData,
    compact = false,
}) => {
    const batVis = getTeamVisuals(battingTeamId || battingTeamName, gameData);
    const bowlVis = getTeamVisuals(bowlingTeamId || bowlingTeamName, gameData);
    const strikerNat = striker ? getPlayerNationality(striker.playerId, gameData) : 'Local';
    const nonStrikerNat = nonStriker ? getPlayerNationality(nonStriker.playerId, gameData) : 'Local';
    const bowlerNat = bowler ? getPlayerNationality(bowler.playerId, gameData) : 'Local';

    const thisOverDeliveries = getCurrentOverBoxes(currentInning, recentBalls);
    const boxSlots = Array.from({ length: 6 }, (_, i) => thisOverDeliveries[i] ?? '');

    const getBallBoxStyle = (label: string) => {
        if (!label) return 'bg-black/25 border-white/20 text-transparent';
        if (label === 'W') return 'bg-rose-600 border-rose-300 text-white font-black';
        if (label === '6') return 'bg-fuchsia-600 border-fuchsia-300 text-white font-black';
        if (label === '4') return 'bg-emerald-600 border-emerald-300 text-white font-black';
        return 'bg-white/15 border-white/35 text-white font-bold';
    };

    const runsNeeded = target ? Math.max(0, target - score) : null;

    return (
        <div className="w-full select-none">
            <div
                className="relative flex flex-wrap lg:flex-nowrap items-stretch border-y border-white/25 shadow-2xl overflow-hidden"
                style={{
                    background: `linear-gradient(90deg, ${batVis.primaryColor}e0 0%, ${batVis.secondaryColor}e6 26%, rgba(16,18,40,0.96) 46%, rgba(16,18,40,0.96) 54%, ${bowlVis.secondaryColor}e6 74%, ${bowlVis.primaryColor}e0 100%)`,
                }}
            >
                {/* Gloss overlay */}
                <div className="pointer-events-none absolute inset-0 broadcast-sheen opacity-60" />

                {/* 1. LEFT: BATTING TEAM SHIELD + CODE + SCORE + OVERS + SMALL RATE */}
                <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 shrink-0">
                    <BroadcastTeamShield
                        teamNameOrId={battingTeamId || battingTeamName}
                        gameData={gameData}
                        size={compact ? 'xs' : 'sm'}
                    />
                    <span className="font-broadcast text-base sm:text-xl font-extrabold uppercase tracking-wider text-white shrink-0">
                        {batVis.shortCode}
                    </span>

                    <div
                        className="px-2 sm:px-3 py-0.5 rounded-[2px] border border-white/25 shadow-inner shrink-0 tabular-nums"
                        style={{
                            background: `linear-gradient(180deg, ${batVis.primaryColor} 0%, ${batVis.secondaryColor} 100%)`,
                        }}
                    >
                        <span className="font-broadcast text-lg sm:text-2xl font-extrabold text-white leading-none">
                            {score}-{wickets}
                        </span>
                    </div>

                    <div className="flex flex-col items-start justify-center leading-none tabular-nums shrink-0 pl-0.5">
                        <div className="flex items-center gap-1">
                            <span className="font-broadcast text-xs sm:text-base font-bold text-white">
                                {overs}
                            </span>
                            {isPowerplay && (
                                <span className="font-broadcast text-[10px] font-extrabold text-amber-300 uppercase">
                                    P
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                            <span className="font-broadcast text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white/85 whitespace-nowrap">
                                {target && rrr && rrr !== 'N/A' ? `RRR ${rrr}` : `CRR ${crr}`}
                            </span>
                            {runsNeeded !== null && (
                                <span className="font-broadcast text-[9px] font-extrabold uppercase text-amber-300 whitespace-nowrap">
                                    · N{runsNeeded}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* 2. CENTER-LEFT: ACTIVE BATTERS (CLEAR & LEGIBLE STRIKER & NON-STRIKER) */}
                <div className="relative z-10 flex flex-col justify-center px-2 sm:px-3 py-1 border-l border-white/20 bg-slate-950/65 flex-1 min-w-0 overflow-hidden">
                    {/* Striker */}
                    <div className="flex items-center justify-between gap-1.5 text-white leading-tight bg-white/10 px-1.5 py-0.5 rounded-sm border-l-2 border-amber-400 min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                            <span className="text-[10px] text-amber-300 shrink-0 font-black" title="On Strike">
                                ▸
                            </span>
                            <CountryFlag nationality={strikerNat} className="w-[14px] h-[9px]" />
                            <span className="font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-wide truncate text-white">
                                {striker ? formatBroadcastPlayerName(striker.playerName, 'initial') : 'BATTER 1'}
                            </span>
                        </div>
                        <div className="flex items-baseline gap-0.5 shrink-0 tabular-nums">
                            <span className="font-broadcast text-xs sm:text-base font-extrabold text-amber-300">
                                {striker?.runs ?? 0}
                            </span>
                            <span className="font-broadcast text-[10px] font-semibold text-white/80">
                                ({striker?.balls ?? 0})
                            </span>
                        </div>
                    </div>

                    {/* Non-Striker */}
                    <div className="flex items-center justify-between gap-1.5 text-white/95 leading-tight px-1.5 py-0.5 mt-0.5 min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                            <span className="text-[10px] opacity-0 shrink-0">▸</span>
                            <CountryFlag nationality={nonStrikerNat} className="w-[14px] h-[9px]" />
                            <span className="font-broadcast text-xs sm:text-sm font-bold uppercase tracking-wide truncate text-slate-200">
                                {nonStriker ? formatBroadcastPlayerName(nonStriker.playerName, 'initial') : 'BATTER 2'}
                            </span>
                        </div>
                        <div className="flex items-baseline gap-0.5 shrink-0 tabular-nums">
                            <span className="font-broadcast text-xs sm:text-sm font-extrabold text-white">
                                {nonStriker?.runs ?? 0}
                            </span>
                            <span className="font-broadcast text-[10px] font-semibold text-slate-300">
                                ({nonStriker?.balls ?? 0})
                            </span>
                        </div>
                    </div>
                </div>

                {/* 3. RIGHT / ROW 2 ON MOBILE: BOWLING TEAM + SHIELD + BOWLER + THIS OVER */}
                <div className="relative z-10 flex items-center justify-between gap-2 px-2 sm:px-3 py-1 basis-full lg:basis-auto lg:min-w-[270px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/15 bg-black/20 lg:bg-transparent overflow-hidden">
                    <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-broadcast text-base sm:text-xl font-extrabold uppercase tracking-wider text-white">
                            {bowlVis.shortCode}
                        </span>
                        <BroadcastTeamShield
                            teamNameOrId={bowlingTeamId || bowlingTeamName}
                            gameData={gameData}
                            size={compact ? 'xs' : 'sm'}
                        />
                    </div>

                    <div className="flex flex-col justify-center flex-1 min-w-0">
                        {/* Bowler Row */}
                        <div className="flex items-center justify-between gap-2 leading-tight">
                            <div className="flex items-center gap-1.5 min-w-0">
                                <CountryFlag nationality={bowlerNat} className="w-[14px] h-[9px]" />
                                <span className="font-broadcast text-xs sm:text-sm font-extrabold uppercase tracking-wide text-white truncate">
                                    {bowler ? formatBroadcastPlayerName(bowler.playerName, 'initial') : 'BOWLER'}
                                </span>
                            </div>
                            <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
                                <span className="font-broadcast text-sm sm:text-base font-extrabold text-white">
                                    {bowler ? `${bowler.wickets}-${bowler.runsConceded}` : '0-0'}
                                </span>
                                <span className="font-broadcast text-[11px] font-semibold text-white/80">
                                    {bowler?.overs ?? '0.0'}
                                </span>
                            </div>
                        </div>

                        {/* THIS OVER 6-Box Delivery Strip */}
                        <div className="flex items-center gap-1.5 mt-1">
                            <span className="font-broadcast text-[10px] font-bold uppercase tracking-wider text-white/80 shrink-0">
                                THIS OVER
                            </span>
                            <div className="grid grid-cols-6 gap-1 flex-1 max-w-[156px]">
                                {boxSlots.map((lbl, idx) => (
                                    <div
                                        key={idx}
                                        className={`h-4 rounded-[2px] border flex items-center justify-center font-broadcast text-[10px] leading-none tabular-nums ${getBallBoxStyle(lbl)}`}
                                    >
                                        {lbl || '·'}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
