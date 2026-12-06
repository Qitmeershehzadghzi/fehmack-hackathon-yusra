import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

const installedKey = 'sahulat_pwa_installed';

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function wasInstalled() {
  try {
    return localStorage.getItem(installedKey) === 'true';
  } catch {
    return false;
  }
}

export default function InstallAppBanner() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [installed, setInstalled] = useState(wasInstalled);
  const [dismissed, setDismissed] = useState(false);
  const [standalone, setStandalone] = useState(isStandalone);
  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const iosSafari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);

  useEffect(() => {
    const mode = window.matchMedia('(display-mode: standalone)');
    const syncMode = () => setStandalone(isStandalone());
    syncMode();

    const onPrompt = (event) => {
      if (!android) return;
      event.preventDefault();
      // A fresh browser prompt means installation is available again.
      setInstalled(false);
      setPromptEvent(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      try {
        localStorage.setItem(installedKey, 'true');
      } catch {
        // The banner still hides for this page when storage is unavailable.
      }
    };
    mode.addEventListener('change', syncMode);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      mode.removeEventListener('change', syncMode);
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [android]);

  async function install() {
    const event = promptEvent;
    setPromptEvent(null);
    try {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === 'accepted') setInstalled(true);
    } catch {
      // The browser can withdraw a deferred install prompt.
    }
  }

  if (standalone || installed || dismissed || (!iosSafari && !promptEvent)) return null;

  return (
    <section
      aria-labelledby="install-sahulat-title"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-teal-300/40 bg-slate-950 p-4 text-white shadow-2xl"
    >
      <img src="/icons/sahulat-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h2 id="install-sahulat-title" className="font-bold">Install Sahulat App</h2>
        {iosSafari ? (
          <ol className="mt-1 space-y-1 text-sm text-slate-200">
            <li className="flex items-center gap-1.5">1. Tap <Share aria-hidden="true" className="h-4 w-4" /> <strong>Share</strong></li>
            <li>2. Tap <strong>Add to Home Screen</strong></li>
          </ol>
        ) : (
          <button type="button" onClick={install} className="mt-2 inline-flex min-h-9 items-center gap-2 rounded-lg bg-teal-300 px-3 text-sm font-bold text-slate-950">
            <Download aria-hidden="true" className="h-4 w-4" /> Install
          </button>
        )}
      </div>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss install banner" className="rounded-lg p-2 text-slate-200 hover:bg-white/10">
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
    </section>
  );
}
