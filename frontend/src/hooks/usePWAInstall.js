import { useCallback, useEffect, useState } from 'react';

const STANDALONE_MEDIA = '(display-mode: standalone)';

function isStandalone() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.(STANDALONE_MEDIA).matches) return true;
  // iOS Safari
  if (window.navigator.standalone === true) return true;
  return false;
}

function isIOS() {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

/**
 * Hook for the PWA "Add to Home Screen" experience.
 *
 * Returns:
 *  - canInstall:  true when the browser fired `beforeinstallprompt`
 *  - installed:   true once the app is running standalone (PWA mode)
 *  - isIOSDevice: true on iPhone/iPad (manual install instructions needed)
 *  - promptInstall(): triggers the native install dialog (resolves to outcome)
 */
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => isStandalone());

  useEffect(() => {
    function onBeforeInstallPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }
    function onAppInstalled() {
      setDeferredPrompt(null);
      setInstalled(true);
    }
    function onDisplayChange() {
      setInstalled(isStandalone());
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    const mq = window.matchMedia?.(STANDALONE_MEDIA);
    mq?.addEventListener?.('change', onDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      mq?.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return { outcome: 'unavailable' };
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === 'accepted') {
      setInstalled(true);
    }
    return choice;
  }, [deferredPrompt]);

  return {
    canInstall: Boolean(deferredPrompt),
    installed,
    isIOSDevice: isIOS(),
    promptInstall,
  };
}
