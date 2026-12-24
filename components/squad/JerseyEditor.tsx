import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Flag,
  Layers,
  Link as LinkIcon,
  Palette,
  RotateCw,
  Shield,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  Format,
  FormatKitPair,
  GameData,
  JerseySponsorTone,
  Team,
  TeamData,
  TeamKit,
} from '../../types';
import {
  CRICKET_COLOR_PALETTES,
  CRICKET_LOGO_PRESETS,
  LEAGUE_TEAM_KITS,
  getTeamKit as getLegacyDefaultKit,
} from '../../utils/players/kitManager';
import {
  JERSEY_BRANDS,
  JERSEY_COLLAR_STYLES,
  JERSEY_COLOR_SWATCHES,
  JERSEY_PATTERNS,
  JerseyPatternCategory,
  STUDIO_FORMAT_LABELS,
  STUDIO_FORMAT_SEQUENCE,
  deriveClubInitials,
  getBrandById,
  getPatternById,
  getTeamFormatKit,
  invertKitForAway,
  normalizeToRichKit,
  randomizeRichKit,
  resolveMatchKitsForTeams,
} from '../../utils/players/kitCatalog';
import { BattingHand2D, BattingStanceId } from '../../utils/match/broadcastEngine';
import { JerseySvg } from './JerseySvg';
import { CricketerPreview } from './CricketerPreview';

interface JerseyEditorProps {
  gameData: GameData;
  setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
  onBack?: () => void;
}

const PATTERN_CATEGORIES: Array<'ALL' | JerseyPatternCategory> = [
  'ALL',
  'Classic',
  'Stripes',
  'Chevrons',
  'Geometric',
  'Modern',
];

const ALL_STANCES: BattingStanceId[] = [
  'Classic Orthodox',
  'Tall Upright',
  'Deep Crouch',
  'Open-Chest Power',
  'High-Backlift Aggressive',
  'Wide-Base Anchor',
  'Closed-Off Technical',
  'Trigger-Step Shuffle',
  'Unorthodox Front-On',
];

type StudioTab = 'colors' | 'patterns' | 'logos' | 'banners';

export const JerseyEditor: React.FC<JerseyEditorProps> = ({
  gameData,
  setGameData,
  onBack,
}) => {
  const initialTeamId = gameData.userTeamId || gameData.teams[0]?.id || 'team1';
  const [selectedTeamId, setSelectedTeamId] = useState<string>(initialTeamId);
  const [selectedFormat, setSelectedFormat] = useState<Format>(
    gameData.currentFormat || Format.T20,
  );
  const [slot, setSlot] = useState<'homeKit' | 'awayKit'>('homeKit');
  const [activeTab, setActiveTab] = useState<StudioTab>('colors');

  const [viewSide, setViewSide] = useState<'front' | 'back' | 'player'>('front');
  const [showTrousers, setShowTrousers] = useState<boolean>(true);
  const [previewHand, setPreviewHand] = useState<BattingHand2D>('RHB');
  const [previewStance, setPreviewStance] =
    useState<BattingStanceId>('Classic Orthodox');
  const [previewName, setPreviewName] = useState<string>('CAPTAIN');
  const [previewNum, setPreviewNum] = useState<string>('07');

  const [patternCat, setPatternCat] = useState<'ALL' | JerseyPatternCategory>('ALL');
  const [patternSearch, setPatternSearch] = useState<string>('');
  const [showLogoUrlInput, setShowLogoUrlInput] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allTeamsList = useMemo(() => {
    return gameData.teams?.length ? gameData.teams : [];
  }, [gameData.teams]);

  const currentTeam = useMemo(() => {
    return allTeamsList.find((t) => t.id === selectedTeamId) || allTeamsList[0];
  }, [allTeamsList, selectedTeamId]);

  const currentTeamData = useMemo(() => {
    return gameData.allTeamsData?.find(
      (td) => td.id === selectedTeamId || td.name === currentTeam?.name,
    );
  }, [gameData.allTeamsData, selectedTeamId, currentTeam?.name]);

  const mergedTeamForLookup = useMemo(() => {
    return {
      ...currentTeamData,
      ...currentTeam,
    };
  }, [currentTeam, currentTeamData]);

  const rivalTeam = useMemo(() => {
    return allTeamsList.find((t) => t.id !== selectedTeamId) || allTeamsList[0];
  }, [allTeamsList, selectedTeamId]);

  const homeKit = useMemo(
    () => getTeamFormatKit(mergedTeamForLookup, selectedFormat, 'homeKit'),
    [mergedTeamForLookup, selectedFormat],
  );
  const awayKit = useMemo(
    () => getTeamFormatKit(mergedTeamForLookup, selectedFormat, 'awayKit'),
    [mergedTeamForLookup, selectedFormat],
  );

  // Live working draft synced directly to gameData when modified or saved cleanly
  const activeKit = slot === 'homeKit' ? homeKit : awayKit;
  const activeBrand = getBrandById(activeKit.brandId);
  const activePattern = getPatternById(activeKit.patternId);
  const clubInitials =
    activeKit.clubInitials ||
    deriveClubInitials(currentTeam?.name, currentTeam?.shortName);

  const clashPreview = useMemo(() => {
    const rivalMerged = rivalTeam
      ? {
          ...gameData.allTeamsData?.find((td) => td.id === rivalTeam.id),
          ...rivalTeam,
        }
      : null;
    return resolveMatchKitsForTeams(mergedTeamForLookup, rivalMerged, selectedFormat);
  }, [mergedTeamForLookup, rivalTeam, gameData.allTeamsData, selectedFormat]);

  const filteredPatterns = useMemo(() => {
    const q = patternSearch.trim().toLowerCase();
    return JERSEY_PATTERNS.filter((p) => {
      if (patternCat !== 'ALL' && p.category !== patternCat) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [patternCat, patternSearch]);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  // Persist a kit change for team/format/slot cleanly into gameData
  const commitKitUpdate = (
    nextKitRaw: TeamKit,
    targetSlot: 'homeKit' | 'awayKit' = slot,
    applyAllFormats = false,
  ) => {
    const cleanNextKit = normalizeToRichKit(nextKitRaw, currentTeam);

    setGameData((prev) => {
      if (!prev) return null;

      const patchTeamObj = <T extends Partial<Team> & Partial<TeamData>>(item: T): T => {
        if (item.id !== selectedTeamId && item.name !== currentTeam?.name) {
          return item;
        }

        const existingMap: Partial<Record<Format, FormatKitPair>> = {
          ...(item.kitsByFormat || {}),
        };

        const formatsToUpdate = applyAllFormats
          ? STUDIO_FORMAT_SEQUENCE
          : [selectedFormat];

        formatsToUpdate.forEach((fmt) => {
          const prevPair: FormatKitPair = {
            homeKit: getTeamFormatKit(item, fmt, 'homeKit'),
            awayKit: getTeamFormatKit(item, fmt, 'awayKit'),
            ...(existingMap[fmt] || {}),
          };
          existingMap[fmt] = {
            ...prevPair,
            [targetSlot]: { ...cleanNextKit },
          };
        });

        const nextHome =
          targetSlot === 'homeKit' &&
          (applyAllFormats || selectedFormat === prev.currentFormat)
            ? { ...cleanNextKit }
            : item.homeKit || getTeamFormatKit(item, prev.currentFormat, 'homeKit');

        const nextAway =
          targetSlot === 'awayKit' &&
          (applyAllFormats || selectedFormat === prev.currentFormat)
            ? { ...cleanNextKit }
            : item.awayKit || getTeamFormatKit(item, prev.currentFormat, 'awayKit');

        const syncedPrimaryKit =
          targetSlot === 'homeKit' &&
          (applyAllFormats || selectedFormat === prev.currentFormat)
            ? { ...cleanNextKit }
            : item.kit
              ? {
                  ...item.kit,
                  clubInitials: cleanNextKit.clubInitials || item.kit.clubInitials,
                  bannerText: cleanNextKit.bannerText || item.kit.bannerText,
                  bannerBgColor: cleanNextKit.bannerBgColor || item.kit.bannerBgColor,
                  bannerTextColor:
                    cleanNextKit.bannerTextColor || item.kit.bannerTextColor,
                }
              : { ...nextHome };

        const nextShort =
          cleanNextKit.clubInitials?.trim().toUpperCase().slice(0, 4) ||
          (item as Team).shortName;

        return {
          ...item,
          shortName: nextShort,
          primaryColor: nextHome.primaryColor,
          secondaryColor: nextHome.secondaryColor,
          kit: syncedPrimaryKit,
          homeKit: nextHome,
          awayKit: nextAway,
          kitsByFormat: existingMap,
        };
      };

      return {
        ...prev,
        teams: prev.teams.map((t) => patchTeamObj(t)),
        allTeamsData: prev.allTeamsData
          ? prev.allTeamsData.map((td) => patchTeamObj(td))
          : prev.allTeamsData,
      };
    });
  };

  const patchKit = (patch: Partial<TeamKit>) => {
    commitKitUpdate({ ...activeKit, ...patch }, slot, false);
  };

  const applyPalette = (palette: (typeof CRICKET_COLOR_PALETTES)[number]) => {
    patchKit({
      primaryColor: palette.primary,
      secondaryColor: palette.secondary,
      accentColor: palette.accent,
      collarColor: palette.secondary,
      sleeveColor: palette.secondary,
      patternColor: palette.secondary,
      trousersColor: palette.pants,
      padsColor: palette.pads,
      helmetColor: palette.helmet,
      capColor: palette.cap,
      jerseyNumberColor: palette.accent,
      bannerBgColor: palette.secondary,
      bannerTextColor: palette.accent,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      if (base64) {
        patchKit({ logoUrl: base64, logoStyle: 'custom' });
        flashNotice('Custom team crest uploaded!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetSlot = () => {
    const baseDefault =
      LEAGUE_TEAM_KITS[selectedTeamId] || getLegacyDefaultKit(currentTeam?.name);
    const richDefault = normalizeToRichKit(baseDefault, currentTeam);
    const target = slot === 'awayKit' ? invertKitForAway(richDefault) : richDefault;
    commitKitUpdate(target, slot, false);
    flashNotice(
      `Reset ${currentTeam?.name || 'Team'} ${STUDIO_FORMAT_LABELS[selectedFormat]} ${slot === 'homeKit' ? 'Home' : 'Away'} kit.`,
    );
  };

  const handleRandomize = () => {
    const next = randomizeRichKit(activeKit, currentTeam?.name);
    commitKitUpdate(next, slot, false);
    flashNotice(
      `Randomized ${currentTeam?.name || 'Team'} ${slot === 'homeKit' ? 'Home' : 'Away'} kit!`,
    );
  };

  const handleHomeToAway = () => {
    const inverted = invertKitForAway(homeKit);
    commitKitUpdate(inverted, 'awayKit', false);
    setSlot('awayKit');
    flashNotice(`Generated high-contrast Away kit from ${currentTeam?.name || 'Team'} Home kit!`);
  };

  const handleApplyToAllFormats = () => {
    commitKitUpdate(activeKit, slot, true);
    flashNotice(
      `Applied ${currentTeam?.name || 'Team'} ${slot === 'homeKit' ? 'Home' : 'Away'} kit across all 5 formats!`,
    );
  };

  const effectiveBannerText = (
    activeKit.bannerText || `${currentTeam?.name || clubInitials} · PRO CRICKET`
  ).toUpperCase();
  const effectiveBannerBg = activeKit.bannerBgColor || activeKit.secondaryColor;
  const effectiveBannerFg = activeKit.bannerTextColor || activeKit.accentColor || '#ffffff';
  const effectiveSponsor = (activeKit.sponsorText || activeBrand.name).toUpperCase();

  return (
    <div className="p-2.5 sm:p-4 max-w-6xl w-full mx-auto flex-1 h-full min-h-0 flex flex-col overflow-y-auto gap-3">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-900/60">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[38px] px-3 rounded-xl bg-[#0d2d24] hover:bg-[#144235] border border-emerald-700/60 text-teal-300 text-xs font-black cursor-pointer"
            >
              &larr; Back
            </button>
          )}
          <div>
            <h2 className="text-lg sm:text-xl font-black flex items-center gap-2 text-white">
              <Shield className="w-5 h-5 text-amber-400" />
              <span>Pro Home &amp; Away Jersey Studio</span>
            </h2>
            <p className="text-[11px] text-emerald-200/70">
              52 SVG patterns · Home &amp; Away kits · 10 Brands &amp; Custom Crests · Initials &amp; Stadium Banners
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleApplyToAllFormats}
            className="min-h-[38px] px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black flex items-center gap-1.5 shadow cursor-pointer"
            title="Apply this Home/Away design to T10, T20, ODI, Shield, and World League"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply All Formats</span>
          </button>
          <button
            type="button"
            onClick={() => {
              commitKitUpdate(activeKit, slot, false);
              flashNotice('Kit saved! Changes appear live in 2D Broadcast & 3D Striker matches.');
            }}
            className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Save Kit</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/60 px-3 py-2 text-xs font-bold text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Format + Home/Away + Franchise Selector Strip */}
      <div className="rounded-2xl border border-emerald-800/70 bg-[#071f18] p-3 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-teal-400 mr-1">
              Format:
            </span>
            {STUDIO_FORMAT_SEQUENCE.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFormat(f)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-black border transition cursor-pointer ${
                  selectedFormat === f
                    ? 'bg-teal-500 text-slate-950 border-teal-300 shadow'
                    : 'bg-[#0c2d23] border-emerald-800/70 text-emerald-100 hover:border-teal-500/60'
                }`}
              >
                {STUDIO_FORMAT_LABELS[f]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(['homeKit', 'awayKit'] as const).map((kSlot) => (
              <button
                key={kSlot}
                type="button"
                onClick={() => setSlot(kSlot)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                  slot === kSlot
                    ? 'bg-amber-400 text-slate-950 border-amber-200 shadow'
                    : 'bg-[#0c2d23] border-emerald-800/70 text-emerald-100 hover:border-amber-400/60'
                }`}
              >
                {kSlot === 'homeKit' ? 'Home Jersey' : 'Away Jersey'}
              </button>
            ))}
          </div>
        </div>

        {/* All Franchises Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
          {allTeamsList.map((t) => {
            const isSel = t.id === selectedTeamId;
            const isUser = t.id === gameData.userTeamId;
            const tdMatch = gameData.allTeamsData?.find((x) => x.id === t.id);
            const tKit = getTeamFormatKit({ ...tdMatch, ...t }, selectedFormat, slot);
            const tCode = tKit.clubInitials || deriveClubInitials(t.name, t.shortName);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTeamId(t.id)}
                className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 transition cursor-pointer ${
                  isSel
                    ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400'
                    : 'border-emerald-800/60 bg-[#0c2d23] hover:border-teal-400/70'
                }`}
              >
                <JerseySvg kit={tKit} clubCode={tCode} size={40} minimal />
                <div className="flex items-center gap-1 max-w-full">
                  <span className="text-[10px] font-black truncate text-white">
                    {t.name}
                  </span>
                  {isUser && (
                    <span className="text-[8px] font-black px-1 rounded bg-teal-500 text-slate-950 shrink-0">
                      YOU
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* LEFT: Live Preview Stage */}
        <div className="lg:col-span-5 rounded-2xl border-2 border-amber-400/60 bg-[#071f18] p-3.5 flex flex-col items-center gap-3">
          <div className="w-full flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-400 truncate">
                {currentTeam?.name || 'Team'} ({clubInitials}) · {slot === 'homeKit' ? 'HOME' : 'AWAY'}
              </div>
              <div className="text-xs font-bold text-emerald-100/80 truncate">
                {activePattern.name} · {activeBrand.name}
              </div>
            </div>

            <div className="flex gap-1 shrink-0">
              {(
                [
                  { id: 'front', label: 'Front' },
                  { id: 'back', label: 'Back' },
                  { id: 'player', label: 'Player' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewSide(v.id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${
                    viewSide === v.id
                      ? 'bg-teal-500 text-slate-950 border-teal-300'
                      : 'bg-[#0c2d23] border-emerald-800/70 text-emerald-100'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG Stage */}
          <div className="w-full rounded-2xl bg-gradient-to-b from-emerald-950/70 via-slate-900/70 to-black/50 border border-emerald-800/50 p-3 flex flex-col items-center justify-center gap-2 relative">
            {viewSide === 'player' ? (
              <>
                <CricketerPreview
                  kit={activeKit}
                  clubCode={clubInitials}
                  battingHand={previewHand}
                  battingStance={previewStance}
                  playerName={previewName}
                  size={208}
                  animated
                />
                <div className="w-full grid grid-cols-3 gap-1.5 pt-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewHand((h) => (h === 'RHB' ? 'LHB' : 'RHB'))
                    }
                    className="min-h-[36px] px-2 rounded-lg border border-emerald-700/60 bg-[#0c2d23] text-amber-300 font-black cursor-pointer"
                  >
                    {previewHand}
                  </button>
                  <select
                    value={previewStance}
                    onChange={(e) =>
                      setPreviewStance(e.target.value as BattingStanceId)
                    }
                    aria-label="Preview Batting Stance"
                    className="col-span-2 min-h-[36px] px-2 rounded-lg border border-emerald-700/60 bg-[#04140f] text-white font-bold text-xs"
                  >
                    {ALL_STANCES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <JerseySvg
                  kit={activeKit}
                  clubCode={clubInitials}
                  clubName={currentTeam?.name}
                  view={viewSide}
                  playerName={previewName}
                  playerNumber={previewNum}
                  size={164}
                  showTrousers={showTrousers}
                />
                <button
                  type="button"
                  onClick={() => setShowTrousers((s) => !s)}
                  className="absolute right-2.5 bottom-2.5 px-2 py-1 rounded-md bg-black/50 border border-emerald-700/50 text-[10px] font-bold text-emerald-200 cursor-pointer"
                >
                  {showTrousers ? 'Hide Pants' : 'Show Pants'}
                </button>
              </>
            )}
          </div>

          {/* Back Name & Squad Number Controls */}
          {viewSide === 'back' && (
            <div className="w-full grid grid-cols-3 gap-2 text-xs">
              <label className="col-span-2 flex flex-col gap-1 font-bold">
                <span className="text-[10px] text-emerald-200/70 uppercase">
                  Back Print Name
                </span>
                <input
                  type="text"
                  maxLength={12}
                  value={previewName}
                  onChange={(e) => setPreviewName(e.target.value)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-emerald-700/60 bg-[#04140f] text-white text-xs font-black uppercase"
                />
              </label>
              <label className="flex flex-col gap-1 font-bold">
                <span className="text-[10px] text-emerald-200/70 uppercase">
                  Squad #
                </span>
                <input
                  type="text"
                  maxLength={3}
                  value={previewNum}
                  onChange={(e) => setPreviewNum(e.target.value)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-emerald-700/60 bg-[#04140f] text-white text-xs font-black text-center"
                />
              </label>
            </div>
          )}

          {/* Home vs Away Pair Switcher */}
          <div className="w-full rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-2 flex items-center justify-around gap-2">
            <button
              type="button"
              onClick={() => setSlot('homeKit')}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                slot === 'homeKit'
                  ? 'border-amber-400 bg-amber-500/15'
                  : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              <JerseySvg kit={homeKit} clubCode={clubInitials} size={44} />
              <div className="text-left">
                <div className="text-[10px] font-black text-amber-400">HOME</div>
                <div className="text-[9px] text-emerald-200/70 truncate max-w-[90px]">
                  {getPatternById(homeKit.patternId).name}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSlot('awayKit')}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                slot === 'awayKit'
                  ? 'border-amber-400 bg-amber-500/15'
                  : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              <JerseySvg kit={awayKit} clubCode={clubInitials} size={44} />
              <div className="text-left">
                <div className="text-[10px] font-black text-teal-400">AWAY</div>
                <div className="text-[9px] text-emerald-200/70 truncate max-w-[90px]">
                  {getPatternById(awayKit.patternId).name}
                </div>
              </div>
            </button>
          </div>

          {/* 4-Piece Match Gear Coordination */}
          <div className="w-full grid grid-cols-4 gap-1.5 text-center">
            <div className="bg-[#0c2d23] p-2 rounded-xl border border-emerald-800/60 flex flex-col items-center">
              <div
                className="w-7 h-9 rounded-b-md flex relative overflow-hidden border border-white/15"
                style={{ backgroundColor: activeKit.trousersColor }}
              >
                <div
                  className="w-1 h-full absolute left-1"
                  style={{ backgroundColor: activeKit.secondaryColor }}
                />
                <div
                  className="w-1 h-full absolute right-1"
                  style={{ backgroundColor: activeKit.secondaryColor }}
                />
              </div>
              <span className="text-[9px] font-bold mt-1 text-emerald-100/80">
                Pants
              </span>
            </div>

            <div className="bg-[#0c2d23] p-2 rounded-xl border border-emerald-800/60 flex flex-col items-center">
              <div
                className="w-7 h-9 rounded-xl flex flex-col justify-around py-1 px-1 border border-white/15"
                style={{ backgroundColor: activeKit.padsColor }}
              >
                <div className="w-full h-0.5 bg-black/30 rounded" />
                <div className="w-full h-0.5 bg-black/30 rounded" />
                <div className="w-full h-0.5 bg-black/30 rounded" />
              </div>
              <span className="text-[9px] font-bold mt-1 text-emerald-100/80">
                Pads
              </span>
            </div>

            <div className="bg-[#0c2d23] p-2 rounded-xl border border-emerald-800/60 flex flex-col items-center">
              <div
                className="w-8 h-7 rounded-t-full relative border border-white/15 flex items-end justify-center"
                style={{ backgroundColor: activeKit.helmetColor }}
              >
                <div className="w-6 h-2.5 bg-slate-300/85 rounded-b border-t border-black/40 flex items-center justify-around px-0.5">
                  <div className="w-0.5 h-full bg-slate-700" />
                  <div className="w-0.5 h-full bg-slate-700" />
                </div>
              </div>
              <span className="text-[9px] font-bold mt-1 text-emerald-100/80">
                Helmet
              </span>
            </div>

            <div className="bg-[#0c2d23] p-2 rounded-xl border border-emerald-800/60 flex flex-col items-center">
              <div
                className="w-7 h-6 rounded-t-full relative border border-white/15 flex items-end"
                style={{ backgroundColor: activeKit.capColor }}
              >
                <div
                  className="w-8 h-1.5 -ml-0.5 rounded-r-md"
                  style={{ backgroundColor: activeKit.primaryColor }}
                />
              </div>
              <span className="text-[9px] font-bold mt-1 text-emerald-100/80">
                Cap
              </span>
            </div>
          </div>

          {/* Live Stadium LED Perimeter Banner Preview */}
          <div className="w-full flex flex-col gap-1">
            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-200/70">
              Live Stadium Boundary Banner Preview
            </span>
            <div
              className="w-full rounded-lg border border-white/20 px-3 py-1.5 flex items-center justify-between gap-2 shadow-inner"
              style={{
                backgroundColor: effectiveBannerBg,
                color: effectiveBannerFg,
              }}
            >
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-black/25">
                {clubInitials}
              </span>
              <span className="text-[11px] font-black tracking-wider truncate">
                {effectiveBannerText}
              </span>
              <span className="text-[9px] font-extrabold opacity-85 shrink-0">
                {effectiveSponsor}
              </span>
            </div>
          </div>

          {/* Quick Utility Buttons */}
          <div className="w-full grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleRandomize}
              className="min-h-[38px] px-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Randomize
            </button>
            <button
              type="button"
              onClick={handleHomeToAway}
              className="min-h-[38px] px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" /> Home → Away
            </button>
            <button
              type="button"
              onClick={handleResetSlot}
              className="min-h-[38px] px-2 rounded-xl border border-emerald-800/70 bg-[#0c2d23] hover:bg-[#144235] text-emerald-100 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="w-full text-[10px] text-center text-emerald-200/75">
            Auto Clash Check vs {rivalTeam?.name || 'Rival'}:{' '}
            <strong
              className={
                clashPreview.clashDetected ? 'text-amber-400' : 'text-emerald-400'
              }
            >
              {clashPreview.clashDetected
                ? `Clash Protected (${clashPreview.awayLabel})`
                : 'Clear Contrast'}
            </strong>
          </div>
        </div>

        {/* RIGHT: 4-Tab Customizer */}
        <div className="lg:col-span-7 rounded-2xl border border-emerald-800/70 bg-[#071f18] p-3.5 flex flex-col gap-3">
          {/* Control Tabs */}
          <div className="flex flex-wrap gap-1 border-b border-emerald-900/70 pb-2">
            {(
              [
                { id: 'colors', label: 'Colors & Gear', icon: Palette },
                { id: 'patterns', label: '52 Patterns', icon: Layers },
                { id: 'logos', label: 'Logos & Sponsors', icon: Shield },
                { id: 'banners', label: 'Initials & Banners', icon: Flag },
              ] as const
            ).map((tab) => {
              const IconComp = tab.icon;
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-black flex items-center gap-1.5 border transition cursor-pointer ${
                    isAct
                      ? 'bg-teal-500 text-slate-950 border-teal-300'
                      : 'bg-[#0c2d23] border-emerald-800/70 text-emerald-100 hover:border-teal-500/60'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: COLORS & GEAR */}
          {activeTab === 'colors' && (
            <div className="flex flex-col gap-3.5">
              {/* Primary / Secondary / Accent with 20 Curated Swatches */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {(
                  [
                    { key: 'primaryColor', label: 'Primary Color' },
                    { key: 'secondaryColor', label: 'Secondary Color' },
                    { key: 'accentColor', label: 'Accent & Numbers' },
                  ] as const
                ).map((field) => (
                  <div
                    key={field.key}
                    className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-2.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-white">
                        {field.label}
                      </span>
                      <input
                        type="color"
                        aria-label={field.label}
                        value={activeKit[field.key] || '#ffffff'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (field.key === 'accentColor') {
                            patchKit({ accentColor: val, jerseyNumberColor: val });
                          } else {
                            patchKit({ [field.key]: val });
                          }
                        }}
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {JERSEY_COLOR_SWATCHES.slice(0, 12).map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            if (field.key === 'accentColor') {
                              patchKit({ accentColor: hex, jerseyNumberColor: hex });
                            } else {
                              patchKit({ [field.key]: hex });
                            }
                          }}
                          aria-label={`${field.label} ${hex}`}
                          className={`w-5 h-5 rounded-full border-2 transition cursor-pointer ${
                            (activeKit[field.key] || '').toLowerCase() ===
                            hex.toLowerCase()
                              ? 'border-white scale-110 shadow'
                              : 'border-black/40 opacity-85 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Collar Style & Sponsor Ink Tone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-2.5 flex flex-col gap-1.5">
                  <span className="text-[10px] font-black uppercase text-emerald-200/70">
                    Collar Cut
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {JERSEY_COLLAR_STYLES.map((cs) => (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => patchKit({ collarStyle: cs.id })}
                        className={`min-h-[34px] px-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                          activeKit.collarStyle === cs.id
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-[#04140f] border-emerald-800/70 text-emerald-100'
                        }`}
                      >
                        {cs.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-2.5 flex flex-col gap-1.5">
                  <span className="text-[10px] font-black uppercase text-emerald-200/70">
                    Sponsor Ink Contrast
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'light', label: 'White' },
                        { id: 'dark', label: 'Dark' },
                        { id: 'gold', label: 'Gold' },
                      ] as Array<{ id: JerseySponsorTone; label: string }>
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => patchKit({ sponsorColor: st.id })}
                        className={`min-h-[34px] px-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                          activeKit.sponsorColor === st.id
                            ? 'bg-teal-500 text-slate-950 border-teal-300'
                            : 'bg-[#04140f] border-emerald-800/70 text-emerald-100'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Iconic One-Click Palettes */}
              <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-2.5 flex flex-col gap-2">
                <span className="text-[10px] font-black uppercase text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Iconic Cricket Color Palettes
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {CRICKET_COLOR_PALETTES.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => applyPalette(p)}
                      className="p-2 rounded-xl border border-emerald-800/70 bg-[#04140f] hover:border-teal-400/70 text-left flex items-center gap-2 cursor-pointer"
                    >
                      <div className="flex -space-x-1 shrink-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/60"
                          style={{ backgroundColor: p.primary }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/60"
                          style={{ backgroundColor: p.secondary }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/60"
                          style={{ backgroundColor: p.accent }}
                        />
                      </div>
                      <span className="text-[10.5px] font-bold text-white truncate">
                        {p.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Trousers, Pads, Helmet, Cap, Collar Custom Pickers */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    { key: 'collarColor', label: 'Collar' },
                    { key: 'trousersColor', label: 'Trousers' },
                    { key: 'padsColor', label: 'Pads' },
                    { key: 'helmetColor', label: 'Helmet' },
                    { key: 'capColor', label: 'Cap' },
                  ] as const
                ).map((gear) => (
                  <label
                    key={gear.key}
                    className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-2 flex items-center justify-between gap-1 cursor-pointer"
                  >
                    <span className="text-[10.5px] font-bold text-emerald-100">
                      {gear.label}
                    </span>
                    <input
                      type="color"
                      value={
                        (activeKit[gear.key] as string) ||
                        activeKit.secondaryColor
                      }
                      onChange={(e) => patchKit({ [gear.key]: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: 52 PATTERNS */}
          {activeTab === 'patterns' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                  Jersey Patterns ({filteredPatterns.length} / {JERSEY_PATTERNS.length})
                </span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0c2d23] border border-emerald-800/70 text-[10px] font-bold text-emerald-100">
                    <span>Pattern Color</span>
                    <input
                      type="color"
                      value={activeKit.patternColor || activeKit.secondaryColor}
                      onChange={(e) => patchKit({ patternColor: e.target.value })}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                  <input
                    type="text"
                    value={patternSearch}
                    onChange={(e) => setPatternSearch(e.target.value)}
                    placeholder="Search 52 patterns..."
                    className="min-h-[34px] px-2.5 rounded-lg border border-emerald-700/60 bg-[#04140f] text-white text-xs font-bold w-40"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {PATTERN_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPatternCat(cat)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                      patternCat === cat
                        ? 'bg-teal-500 text-slate-950 border-teal-300'
                        : 'bg-[#0c2d23] border-emerald-800/70 text-emerald-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-[390px] overflow-y-auto pr-1">
                {filteredPatterns.map((pat) => {
                  const selected = activeKit.patternId === pat.id;
                  const thumbKit: TeamKit = { ...activeKit, patternId: pat.id };
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => patchKit({ patternId: pat.id })}
                      className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 text-center transition cursor-pointer ${
                        selected
                          ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400'
                          : 'border-emerald-800/70 bg-[#0c2d23] hover:border-teal-400/70'
                      }`}
                    >
                      <JerseySvg
                        kit={thumbKit}
                        clubCode={clubInitials}
                        size={48}
                        minimal
                      />
                      <span className="text-[9.5px] font-bold leading-tight text-white line-clamp-2">
                        {pat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: LOGOS & SPONSORS */}
          {activeTab === 'logos' && (
            <div className="flex flex-col gap-3.5">
              {/* 10 Official Brands */}
              <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-teal-400">
                    Official Kit Manufacturer &amp; Sponsor Brands
                  </span>
                  <span className="text-[11px] font-black text-amber-400">
                    {activeBrand.name}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {JERSEY_BRANDS.map((b) => {
                    const active = activeKit.brandId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => patchKit({ brandId: b.id })}
                        className={`min-h-[46px] px-2 py-1.5 rounded-xl border text-left transition flex flex-col justify-center cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400'
                            : 'border-emerald-800/70 bg-[#04140f] hover:border-teal-400/60'
                        }`}
                      >
                        <div className="text-xs font-black text-white truncate">
                          {b.name}
                        </div>
                        <div className="text-[9px] text-emerald-200/70 truncate">
                          {b.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Front Midriff Sponsor Text */}
              <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-3 flex flex-col gap-1.5">
                <label className="text-xs font-black text-amber-400 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" />
                  <span>Custom Front Sponsor Text (Overrides Brand Wordmark)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={activeKit.sponsorText || ''}
                    placeholder={`Default: ${activeBrand.name.toUpperCase()}`}
                    maxLength={18}
                    onChange={(e) => patchKit({ sponsorText: e.target.value })}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#04140f] border border-emerald-700/60 text-white text-xs font-black uppercase tracking-wider"
                  />
                  {activeKit.sponsorText && (
                    <button
                      type="button"
                      onClick={() => patchKit({ sponsorText: '' })}
                      className="px-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <span className="text-[10px] text-emerald-200/70">
                  Displayed across the jersey chest and live during matches.
                </span>
              </div>

              {/* Chest Crest Presets & Custom Upload */}
              <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-3 flex flex-col gap-2.5">
                <span className="text-xs font-black text-white">
                  Chest Team Crest Emblem &amp; Custom Logo Upload
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {CRICKET_LOGO_PRESETS.map((logo) => {
                    const isSel =
                      !activeKit.logoUrl && (activeKit.logoStyle || 'lion') === logo.id;
                    return (
                      <button
                        key={logo.id}
                        type="button"
                        onClick={() =>
                          patchKit({ logoStyle: logo.id, logoUrl: undefined })
                        }
                        className={`p-2 rounded-xl border flex flex-col items-center justify-center text-center cursor-pointer ${
                          isSel
                            ? 'border-amber-400 bg-amber-500/20 text-amber-300 font-black'
                            : 'border-emerald-800/70 bg-[#04140f] text-emerald-100 hover:border-teal-400/60'
                        }`}
                      >
                        <Shield className="w-4 h-4 mb-1" />
                        <span className="text-[10px] font-bold">{logo.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[36px] px-3 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-teal-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Logo (PNG/SVG/JPG)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLogoUrlInput((v) => !v)}
                    className="min-h-[36px] px-3 rounded-xl bg-[#04140f] border border-emerald-700/60 text-emerald-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span>Logo URL</span>
                  </button>
                  {activeKit.logoUrl && (
                    <button
                      type="button"
                      onClick={() => patchKit({ logoUrl: undefined })}
                      className="min-h-[36px] px-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Custom</span>
                    </button>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>

                {showLogoUrlInput && (
                  <input
                    type="text"
                    placeholder="Paste logo image link (https://...)"
                    value={activeKit.logoUrl || ''}
                    onChange={(e) => patchKit({ logoUrl: e.target.value })}
                    className="w-full min-h-[36px] px-3 rounded-xl bg-[#04140f] border border-emerald-700/60 text-white text-xs font-mono"
                  />
                )}
              </div>
            </div>
          )}

          {/* TAB 4: INITIALS & STADIUM BANNERS */}
          {activeTab === 'banners' && (
            <div className="flex flex-col gap-3.5">
              {/* Team Initials */}
              <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                    Team Initials Badge (2–4 Letters)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-black/40 border border-emerald-700/60 text-xs font-black text-white">
                    {clubInitials}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={4}
                  value={activeKit.clubInitials || clubInitials}
                  onChange={(e) =>
                    patchKit({
                      clubInitials: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                    })
                  }
                  placeholder="e.g. KNG, SXR, LIO"
                  className="min-h-[40px] px-3 rounded-xl bg-[#04140f] border border-emerald-700/60 text-white text-sm font-black uppercase tracking-widest"
                />
                <p className="text-[10.5px] text-emerald-200/70">
                  Shown on your chest crest shield, live broadcast scorebug, and 2D/3D stadium player markers.
                </p>
              </div>

              {/* Stadium Perimeter Ad Banner */}
              <div className="rounded-xl border border-emerald-800/70 bg-[#0c2d23] p-3 flex flex-col gap-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-teal-400">
                  Stadium Perimeter Boundary Banner
                </span>
                <input
                  type="text"
                  maxLength={36}
                  value={activeKit.bannerText || ''}
                  onChange={(e) => patchKit({ bannerText: e.target.value.toUpperCase() })}
                  placeholder={`${(currentTeam?.name || clubInitials).toUpperCase()} · PRO CRICKET`}
                  className="min-h-[40px] px-3 rounded-xl bg-[#04140f] border border-emerald-700/60 text-white text-xs font-black uppercase tracking-wider"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="rounded-xl border border-emerald-800/70 bg-[#04140f] p-2.5 flex items-center justify-between cursor-pointer">
                    <div>
                      <div className="text-xs font-bold text-white">Banner Background</div>
                      <div className="text-[10px] text-emerald-200/60 font-mono">
                        {effectiveBannerBg}
                      </div>
                    </div>
                    <input
                      type="color"
                      value={effectiveBannerBg}
                      onChange={(e) => patchKit({ bannerBgColor: e.target.value })}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>

                  <label className="rounded-xl border border-emerald-800/70 bg-[#04140f] p-2.5 flex items-center justify-between cursor-pointer">
                    <div>
                      <div className="text-xs font-bold text-white">Banner Text Color</div>
                      <div className="text-[10px] text-emerald-200/60 font-mono">
                        {effectiveBannerFg}
                      </div>
                    </div>
                    <input
                      type="color"
                      value={effectiveBannerFg}
                      onChange={(e) => patchKit({ bannerTextColor: e.target.value })}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                </div>

                {/* Quick Banner Templates */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'SIKE SPORTS GROUP · WHERE PASSION MEETS PERFORMANCE',
                    'PRESENTED BY SIGNIFY · POWERED BY SIKE',
                    'SIGNIFY STUDY · OFFICIAL EDUCATION PARTNER',
                    "SIKE'S GOLD TRADING · FINANCIAL PARTNER",
                    "SIKE'S GAMES · GAMING PARTNER",
                    'PRIVATE TUITION CENTER · SIKE TEACHER',
                    'SIKANDAR ALI STUDIOS · CREATIVE PARTNER',
                    `${(currentTeam?.name || 'TEAM').toUpperCase()} · ${clubInitials}`,
                  ].map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => patchKit({ bannerText: tpl.slice(0, 48) })}
                      className="px-2.5 py-1.5 rounded-lg bg-[#04140f] hover:border-amber-400/70 border border-emerald-800/70 text-[10px] font-bold text-emerald-100 cursor-pointer"
                    >
                      {tpl}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      patchKit({
                        bannerBgColor: activeKit.secondaryColor,
                        bannerTextColor: activeKit.accentColor || '#ffffff',
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400/15 border border-amber-400/50 text-[10px] font-black text-amber-300 cursor-pointer"
                  >
                    Sync Banner to Kit Colors
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JerseyEditor;
