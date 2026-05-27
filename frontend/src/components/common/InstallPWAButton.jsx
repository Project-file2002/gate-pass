import { useState } from 'react';
import clsx from 'clsx';
import { usePWAInstall } from '../../hooks/usePWAInstall';

const DISMISS_KEY = 'gp_pwa_dismissed';

/**
 * Renders an install button. Two variants:
 *   variant="card"  → big call-to-action used on the portal-select screen
 *   variant="nav"   → small icon-only button for the top navbar
 *
 * If the browser doesn't support `beforeinstallprompt` (Safari iOS), we show
 * an inline hint telling the user to use Share → Add to Home Screen.
 */
function InstallPWAButton({ variant = 'card', className }) {
  const { canInstall, installed, isIOSDevice, promptInstall } = usePWAInstall();
  const [showIOSHint, setShowIOSHint] = useState(false);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === '1'
  );

  if (installed) return null;

  // Nothing to show on desktop browsers that haven't fired the event yet (or refused)
  const shouldShow = canInstall || isIOSDevice;
  if (!shouldShow) return null;
  if (dismissed && variant === 'card') return null;

  async function handleClick() {
    if (canInstall) {
      const result = await promptInstall();
      if (result.outcome === 'dismissed') {
        localStorage.setItem(DISMISS_KEY, '1');
        setDismissed(true);
      }
      return;
    }
    if (isIOSDevice) {
      setShowIOSHint((v) => !v);
    }
  }

  if (variant === 'nav') {
    return (
      <button
        type="button"
        onClick={handleClick}
        title="Install GatePass app"
        aria-label="Install GatePass"
        className={clsx(
          'rounded-md border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-medium hover:bg-white/20 transition flex items-center gap-1',
          className
        )}
      >
        <span aria-hidden>⬇</span>
        <span className="hidden sm:inline">Install</span>
      </button>
    );
  }

  return (
    <div className={clsx('w-full', className)}>
      <button
        type="button"
        onClick={handleClick}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand/15 bg-brand/5 px-4 py-3 text-sm font-semibold text-brand hover:bg-brand/10 transition"
      >
        <span aria-hidden>📱</span>
        {canInstall ? 'Install GatePass app' : 'Add GatePass to Home Screen'}
      </button>

      {showIOSHint && (
        <div className="mt-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5 text-left text-xs text-slate-600 leading-relaxed">
          On iPhone / iPad: tap the <strong>Share</strong> icon{' '}
          <span aria-hidden>⬆</span> and choose <strong>Add to Home Screen</strong>.
        </div>
      )}

      {canInstall && (
        <button
          type="button"
          onClick={() => {
            localStorage.setItem(DISMISS_KEY, '1');
            setDismissed(true);
          }}
          className="mt-1.5 w-full text-[11px] text-slate-400 hover:text-slate-600"
        >
          Not now
        </button>
      )}
    </div>
  );
}

export default InstallPWAButton;
