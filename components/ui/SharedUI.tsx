import React, { useEffect, useState } from 'react';
import { AlertTriangle, RotateCcw, Check, WifiOff, Download, Wifi, CheckCircle2, X, Smartphone } from 'lucide-react';
import { Category, getFormatsForCategory } from '../../utils';
import { Format } from '../../types';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';


// --- SharedUI.tsx ---
interface CategoryTabsProps {
    category: Category;
    setCategory: (cat: Category) => void;
    className?: string;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({ category, setCategory, className = "" }) => {
    const categories: Category[] = ['The 6ixty', 'T20', 'List A', 'First Class'];
    
    return (
        <div className={`flex justify-center border-b border-gray-300 dark:border-gray-700 mb-4 ${className}`}>
            {categories.map((cat) => (
                <button 
                    key={cat} 
                    onClick={() => setCategory(cat)} 
                    className={`px-4 py-2 text-sm font-semibold transition-all ${category === cat ? 'border-b-2 border-teal-500 text-teal-500' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                    {cat}
                </button>
            ))}
        </div>
    );
};

interface FormatDropdownProps {
    category: Category;
    selectedFormat: Format;
    setSelectedFormat: (f: Format) => void;
    className?: string;
}

export const FormatDropdown: React.FC<FormatDropdownProps> = ({ category, selectedFormat, setSelectedFormat, className = "" }) => {
    const formats = getFormatsForCategory(category);
    
    return (
        <div className={`mb-4 ${className}`}>
            <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value as Format)}
                className="w-full p-2 rounded-md bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-sm font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none"
            >
                {formats.map(f => (
                    <option key={f} value={f}>{f}</option>
                ))}
            </select>
        </div>
    );
};

// --- ConfirmModal.tsx ---
interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
    icon?: 'warning' | 'restart' | 'danger';
    onConfirm: () => void;
    onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    isDanger = false,
    icon = 'warning',
    onConfirm,
    onCancel
}) => {
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCancel();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onCancel]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={onCancel}
        >
            <div 
                className="bg-white dark:bg-[#150833] border border-slate-200 dark:border-white/20 rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4 animate-scale-up"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl shrink-0 ${
                        isDanger 
                            ? 'bg-rose-500/15 text-rose-500 dark:text-rose-400 border border-rose-500/30' 
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                    }`} aria-hidden="true">
                        {icon === 'restart' ? (
                            <RotateCcw size={22} />
                        ) : (
                            <AlertTriangle size={22} />
                        )}
                    </div>
                    <div>
                        <h3 id="confirm-modal-title" className="font-broadcast text-lg font-extrabold uppercase tracking-wide text-slate-900 dark:text-white leading-snug">{title}</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{message}</p>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/10">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-all active:scale-95 cursor-pointer"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold text-white shadow-lg transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
                            isDanger 
                                ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500' 
                                : 'bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500'
                        }`}
                    >
                        <Check size={14} aria-hidden="true" />
                        <span>{confirmText}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- OfflineIndicator.tsx ---
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-lg border border-amber-300 pointer-events-none"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Cached data is being used.</span>
    </div>
  );
};

// --- PWAInstallPrompt.tsx ---
export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'min-h-[36px] flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 px-3 py-1.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer whitespace-nowrap'
            : 'min-h-[40px] flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 px-4 py-2 text-sm font-extrabold text-slate-950 shadow-lg transition-all cursor-pointer whitespace-nowrap'
        }
        title={isInstallable ? 'Install Chrome App for Offline Play' : 'How to Install Offline Chrome App'}
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-[#150930] border border-fuchsia-500/40 p-5 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-amber-300" aria-hidden="true" />
                <h3 className="font-broadcast text-xl font-extrabold uppercase tracking-wide text-white">
                  {isIOS ? 'Install on iPhone / iPad' : 'Install Chrome App'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs text-slate-200 leading-relaxed list-decimal pl-4">
                <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Launch Cricket Manager 26 directly from your home screen offline.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs text-slate-200 leading-relaxed list-decimal pl-4">
                <li>Make sure you are viewing the app directly in a Chrome tab (outside preview frames).</li>
                <li>Tap Chrome&apos;s <strong>Install icon</strong> in the address bar or open <strong>Chrome Menu (⋮) → Cast, save, and share → Install page as app / Add to Home screen</strong>.</li>
                <li>Once installed, open the standalone app anytime—even with zero internet connection.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 w-full min-h-[40px] rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 py-2 text-xs font-bold uppercase tracking-wider text-white cursor-pointer transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const PWAInstallPrompt: React.FC = () => {
  const { isInstalled, isOfflineReady } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || isInstalled) return null;

  return (
    <div className="w-full bg-[#150833]/95 border-b border-fuchsia-500/30 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs font-medium backdrop-blur-md">
      <div className="flex items-center gap-2" role="status">
        {isOnline ? (
          <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
            <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Online</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-amber-300 font-bold">
            <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Offline Play Mode</span>
          </span>
        )}
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="text-slate-200 hidden sm:inline">
          {isOfflineReady
            ? 'Core match engine cached for offline play'
            : 'Install Chrome App for standalone offline play'}
        </span>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {isOfflineReady && (
          <span className="hidden md:flex items-center gap-1 text-emerald-300 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Offline Ready</span>
          </span>
        )}

        <PWAInstallButton compact />

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-300 hover:text-white transition-colors rounded-lg hover:bg-white/10 cursor-pointer"
          aria-label="Close install banner"
          title="Close banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default ConfirmModal;
