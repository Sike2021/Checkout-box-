import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import { App } from './App.tsx';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { markOfflineReady } from './hooks/usePWAInstall';
import { beginLoading, endLoading } from './utils/core/coreServices';
import { GlobalDarkLoadingOverlay } from './components/ui/DarkTriquetraLoader';

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | Iterable<number | DOMPointInit>
  ) {
    const first = Array.isArray(radii)
      ? radii[0]
      : typeof radii === 'number'
      ? radii
      : 0;
    const r = Math.min(Number(first) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.beginPath();
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    try {
      if (sessionStorage.getItem('cm26_sw_reloaded') === '1') return;
      sessionStorage.setItem('cm26_sw_reloaded', '1');
    } catch {}
    refreshing = true;
    window.location.reload();
  });

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      beginLoading('cache-download', 'Updating Offline Cache');
      updateSW(true);
    },
    onOfflineReady() {
      endLoading('cache-download');
      markOfflineReady();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      if (registration.installing) {
        beginLoading('cache-download', 'Downloading Offline Cache');
        const worker = registration.installing;
        const onState = () => {
          if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
            endLoading('cache-download');
            worker.removeEventListener('statechange', onState);
          }
        };
        worker.addEventListener('statechange', onState);
      }
      registration.addEventListener('updatefound', () => {
        const nextWorker = registration.installing;
        if (!nextWorker) return;
        beginLoading('cache-download', 'Downloading Offline Cache');
        const onState = () => {
          if (nextWorker.state === 'installed' || nextWorker.state === 'activated' || nextWorker.state === 'redundant') {
            endLoading('cache-download');
            nextWorker.removeEventListener('statechange', onState);
          }
        };
        nextWorker.addEventListener('statechange', onState);
      });
      window.addEventListener('online', () => {
        registration.update().catch(() => {});
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          registration.update().catch(() => {});
        }
      });
    },
    onRegisterError(err) {
      endLoading('cache-download');
      console.warn('Service worker registration error:', err);
    },
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
      <GlobalDarkLoadingOverlay />
    </ErrorBoundary>
  </React.StrictMode>,
);