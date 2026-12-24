import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let capturedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let capturedInstalled = false;
let capturedOfflineReady = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function markOfflineReady() {
  if (!capturedOfflineReady) {
    capturedOfflineReady = true;
    notifyListeners();
  }
}

if (typeof window !== 'undefined') {
  const checkStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  capturedInstalled = checkStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    capturedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    capturedInstalled = true;
    capturedDeferredPrompt = null;
    notifyListeners();
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    capturedDeferredPrompt,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(capturedInstalled);
  const [isOfflineReady, setIsOfflineReady] = useState<boolean>(capturedOfflineReady);
  const [isIOS, setIsIOS] = useState<boolean>(false);

  useEffect(() => {
    const sync = () => {
      setDeferredPrompt(capturedDeferredPrompt);
      setIsInstalled(
        capturedInstalled ||
          window.matchMedia('(display-mode: standalone)').matches ||
          (window.navigator as unknown as { standalone?: boolean }).standalone === true,
      );
      setIsOfflineReady(capturedOfflineReady);
    };

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    listeners.add(sync);
    sync();

    const mq = window.matchMedia('(display-mode: standalone)');
    const onMqChange = () => sync();
    mq.addEventListener?.('change', onMqChange);

    return () => {
      listeners.delete(sync);
      mq.removeEventListener?.('change', onMqChange);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    if (!capturedDeferredPrompt) return false;
    await capturedDeferredPrompt.prompt();
    const { outcome } = await capturedDeferredPrompt.userChoice;
    if (outcome === 'accepted') {
      capturedInstalled = true;
      capturedDeferredPrompt = null;
      notifyListeners();
      return true;
    }
    capturedDeferredPrompt = null;
    notifyListeners();
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isOfflineReady,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
