
import React, { useState, useEffect } from 'react';
import { GameData, Format, Sponsorship } from '../../types';
import { BRANDS, SPONSOR_THRESHOLDS, TOURNAMENT_LOGOS, INITIAL_SPONSORSHIPS, TV_CHANNELS, SIKE_SPONSOR_NETWORK } from '../../data';
import { Icons } from '../ui/Icons';
import { BroadcastBackdrop } from '../match/BroadcastGraphics';

interface SponsorRoomProps {
    gameData: GameData;
    setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
}

const SponsorRoom: React.FC<SponsorRoomProps> = ({ gameData, setGameData }) => {
    const [selectedFormat, setSelectedFormat] = useState<Format>(gameData.currentFormat);
    const [category, setCategory] = useState<'The 6ixty' | 'T20' | 'List A' | 'First Class'>('The 6ixty');

    const sponsorship = gameData.sponsorships[selectedFormat] || INITIAL_SPONSORSHIPS[selectedFormat];
    const currentThresholds = SPONSOR_THRESHOLDS[selectedFormat];
    const popularity = gameData.popularity || 0;

    const getFormatsForCategory = (cat: 'The 6ixty' | 'T20' | 'List A' | 'First Class') => {
        switch(cat) {
            case 'The 6ixty': return [Format.T10];
            case 'T20': return [Format.T20];
            case 'List A': return [Format.ODI];
            case 'First Class': return [Format.SHIELD];
        }
    };

    useEffect(() => {
        const formats = getFormatsForCategory(category);
        if (!formats.includes(selectedFormat)) {
            setSelectedFormat(formats[0]);
        }
    }, [category]);

    const handleSelectSponsor = (brandName: string, logoColor: string) => {
        const threshold = currentThresholds[brandName as keyof typeof currentThresholds] || 999;
        if (popularity < threshold) return;

        setGameData(prev => {
            if (!prev) return null;
            const newSponsorships = { ...prev.sponsorships };
            newSponsorships[selectedFormat] = {
                ...newSponsorships[selectedFormat],
                sponsorName: brandName,
                logoColor: logoColor
            };
            return { ...prev, sponsorships: newSponsorships };
        });
    };

    const handleSelectTournamentLogo = (svg: string) => {
        setGameData(prev => {
            if (!prev) return null;
            const newSponsorships = { ...prev.sponsorships };
            newSponsorships[selectedFormat] = {
                ...newSponsorships[selectedFormat],
                tournamentLogo: svg
            };
            return { ...prev, sponsorships: newSponsorships };
        });
    };

    const handleSelectTV = (name: string, logo: string) => {
        setGameData(prev => {
            if (!prev) return null;
            const newSponsorships = { ...prev.sponsorships };
            newSponsorships[selectedFormat] = {
                ...newSponsorships[selectedFormat],
                tvChannel: name,
                tvLogo: logo
            };
            return { ...prev, sponsorships: newSponsorships };
        });
    }

    const handleNameChange = (value: string) => {
        setGameData(prev => {
            if (!prev) return null;
            const newSponsorships = { ...prev.sponsorships };
            newSponsorships[selectedFormat] = {
                ...newSponsorships[selectedFormat],
                tournamentName: value
            };
            return { ...prev, sponsorships: newSponsorships };
        });
    }

    return (
        <div className="flex-1 h-full min-h-0 overflow-y-auto bg-slate-50 dark:bg-[#0d051f] flex flex-col">
            {/* Header */}
            <BroadcastBackdrop className="p-4 pb-3 text-white sticky top-0 z-10 shadow-lg border-b border-white/15">
                <div className="flex justify-between items-center mb-3">
                    <div>
                        <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">Commercial &amp; Broadcast Rights</div>
                        <h2 className="font-broadcast text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white">Sponsor Room</h2>
                    </div>
                    <div className="flex flex-col items-end">
                        <span className="text-[10px] uppercase tracking-wider text-purple-200/75">Popularity</span>
                        <div className="font-mono-tab text-xl font-extrabold text-amber-300 flex items-center gap-1 tabular-nums">
                            <span aria-hidden="true">★</span> {popularity}
                        </div>
                    </div>
                </div>

                {/* Category Tabs */}
                <div role="tablist" aria-label="Sponsor Format Category" className="grid grid-cols-4 gap-1 mb-2">
                    {['The 6ixty', 'T20', 'List A', 'First Class'].map((cat) => (
                        <button 
                            type="button"
                            role="tab"
                            aria-selected={category === cat}
                            key={cat} 
                            onClick={() => setCategory(cat as any)} 
                            className={`min-h-[38px] px-2 py-1.5 text-xs font-broadcast font-extrabold uppercase tracking-wider rounded-lg transition-colors whitespace-nowrap cursor-pointer ${category === cat ? 'bg-amber-400 text-slate-950 shadow' : 'bg-black/35 text-purple-100 hover:bg-black/50'}`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* Format Dropdown */}
                <select
                    aria-label="Select Format"
                    value={selectedFormat}
                    onChange={(e) => setSelectedFormat(e.target.value as Format)}
                    className="w-full min-h-[40px] p-2 rounded-lg bg-black/40 border border-white/20 text-sm font-medium text-white focus:outline-none"
                >
                    {getFormatsForCategory(category).map(f => (
                        <option key={f} value={f} className="bg-[#150833] text-white">{f}</option>
                    ))}
                </select>
            </BroadcastBackdrop>

            <div className="p-4 space-y-6">
                {/* SIKE GROUP Presenting Sponsor Banner */}
                <section className="rounded-xl bg-gradient-to-r from-slate-950 via-[#0d2238] to-slate-950 border border-amber-400/50 p-4 text-white shadow-md">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300">
                                {SIKE_SPONSOR_NETWORK.parentGroup} · Presenting Network
                            </div>
                            <h3 className="font-broadcast text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white mt-0.5">
                                {SIKE_SPONSOR_NETWORK.presentingSponsor}
                            </h3>
                            <p className="text-xs text-teal-300 font-semibold">
                                {SIKE_SPONSOR_NETWORK.tagline}
                            </p>
                        </div>
                        <div className="text-left sm:text-right text-[11px] text-slate-200 font-bold">
                            {SIKE_SPONSOR_NETWORK.presentingLine}
                        </div>
                    </div>
                </section>

                {/* Tournament Identity Section */}
                <section>
                    <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 tracking-wider">Tournament Identity</h3>
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
                        
                        {/* Preview */}
                        <div className="mb-6 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900 p-6 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 relative overflow-hidden">
                            {/* TV Logo Watermark */}
                            {sponsorship.tvLogo && (
                                <div className="absolute top-2 right-2 w-8 h-8 opacity-50" dangerouslySetInnerHTML={{__html: sponsorship.tvLogo}}></div>
                            )}
                            
                            <div className={`w-16 h-16 mb-2 ${sponsorship.logoColor || 'text-teal-500'}`} dangerouslySetInnerHTML={{__html: sponsorship.tournamentLogo || TOURNAMENT_LOGOS[0].svg}}></div>
                            <h1 className={`text-xl text-center ${sponsorship.logoColor || 'text-teal-500'} ${sponsorship.sponsorName === "Sike's" ? 'font-extrabold tracking-tight font-display' : sponsorship.sponsorName === "Signify" ? 'font-sans tracking-widest uppercase font-bold' : sponsorship.sponsorName === "Malik" ? 'font-serif italic font-bold' : 'font-mono font-bold'}`}>
                                {sponsorship.sponsorName} <span className="text-slate-800 dark:text-white font-light italic">{sponsorship.tournamentName}</span>
                            </h1>
                        </div>

                        {/* Logo Selector */}
                        <div className="mb-4">
                            <label className="text-xs text-slate-500 font-bold uppercase mb-2 block">Select Trophy Icon</label>
                            <div className="grid grid-cols-5 gap-2">
                                {TOURNAMENT_LOGOS.map((logo) => (
                                    <button 
                                        key={logo.id} 
                                        onClick={() => handleSelectTournamentLogo(logo.svg)}
                                        className={`aspect-square p-2 rounded-lg border-2 transition-all flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 ${sponsorship.tournamentLogo === logo.svg ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/20' : 'border-slate-200 dark:border-slate-700'}`}
                                    >
                                        <div className="w-6 h-6 text-slate-700 dark:text-slate-300" dangerouslySetInnerHTML={{__html: logo.svg}}></div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Name Input */}
                        <div>
                            <label className="text-xs text-slate-500 font-bold uppercase mb-2 block">Tournament Name</label>
                            <input 
                                type="text" 
                                value={sponsorship.tournamentName}
                                onChange={(e) => handleNameChange(e.target.value)}
                                className="w-full p-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-teal-500 transition-colors"
                            />
                        </div>
                    </div>
                </section>

                {/* Broadcast Rights */}
                <section>
                    <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 tracking-wider">Broadcast Rights</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {TV_CHANNELS.map(tv => {
                            const isLocked = popularity < tv.minPopularity;
                            const isSelected = sponsorship.tvChannel === tv.name;
                            
                            return (
                                <button
                                    key={tv.id}
                                    onClick={() => !isLocked && handleSelectTV(tv.name, tv.logo)}
                                    disabled={isLocked}
                                    className={`p-3 rounded-xl border-2 text-left relative overflow-hidden group transition-all ${isSelected ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/10' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'} ${isLocked ? 'opacity-60 cursor-not-allowed' : 'hover:border-teal-300'}`}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <div className={`w-8 h-8 ${tv.color}`} dangerouslySetInnerHTML={{__html: tv.logo}}></div>
                                        <span className={`text-[11px] font-bold uppercase tracking-wider ${isLocked ? 'text-slate-500' : 'text-fuchsia-700 dark:text-amber-300'}`}>
                                            {/* @ts-ignore */}
                                            {tv.tier}
                                        </span>
                                    </div>
                                    <div className="font-bold text-sm text-slate-800 dark:text-white">{tv.name}</div>
                                    {isLocked && <div className="text-[10px] text-red-500 mt-1">Requires {tv.minPopularity} Popularity ★</div>}
                                    {isSelected && <div className="absolute top-2 right-2 text-teal-500"><Icons.Check className="h-5 w-5" /></div>}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Sponsor Deal Section */}
                <section>
                    <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 tracking-wider">Sponsorship Deals</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {BRANDS.map((brand) => {
                            const threshold = currentThresholds[brand.name as keyof typeof currentThresholds] || 999;
                            const isLocked = popularity < threshold;
                            const isSelected = sponsorship.sponsorName === brand.name;

                            return (
                                <div 
                                    key={brand.name} 
                                    className={`relative rounded-xl p-4 border-2 transition-all ${isSelected ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/10' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'} ${isLocked ? 'opacity-70' : ''}`}
                                >
                                    {isLocked && (
                                        <div className="absolute top-2 right-2">
                                            <div className="bg-slate-200 dark:bg-slate-700 rounded-full p-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                        </div>
                                    )}
                                    
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className={`w-10 h-10 ${brand.color}`} dangerouslySetInnerHTML={{__html: brand.logo}}></div>
                                        <div>
                                            <h4 className={`text-lg leading-none ${brand.color} ${brand.style.replace('text-', '')}`}>{brand.name}</h4>
                                            <p className="text-[10px] text-slate-500 mt-1">{(brand as any).role || 'Official Partner'}</p>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center mt-4">
                                        <div className="text-xs font-medium text-slate-500">
                                            Req: <span className={isLocked ? 'text-red-500' : 'text-green-500'}>{threshold} ★</span>
                                        </div>
                                        {isSelected ? (
                                            <span className="text-xs font-bold text-teal-600 bg-teal-100 dark:bg-teal-900/50 px-2 py-1 rounded">ACTIVE</span>
                                        ) : (
                                            <button 
                                                onClick={() => handleSelectSponsor(brand.name, brand.color)}
                                                disabled={isLocked}
                                                className={`text-xs font-bold px-3 py-1 rounded transition-colors ${isLocked ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-slate-200'}`}
                                            >
                                                {isLocked ? 'LOCKED' : 'SIGN DEAL'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default SponsorRoom;
