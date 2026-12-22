import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'row' | 'button' | 'link';
  className?: string;
}

export function PWAInstallButton({
  variant = 'button',
  className = '',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      {variant === 'row' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-low transition-colors ${className}`}
        >
          <div className="flex items-center gap-3.5">
            <Smartphone className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-sm font-semibold text-on-surface">
              Install App on Mobile
            </span>
          </div>
          <Download className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
        </button>
      )}

      {variant === 'button' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low font-label text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${className}`}
        >
          <Download className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>Install App</span>
        </button>
      )}

      {variant === 'link' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`hover:text-on-surface transition-colors whitespace-nowrap ${className}`}
        >
          Install App
        </button>
      )}

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-surface border border-outline-variant rounded-t-3xl sm:rounded-3xl p-6 flex flex-col gap-4 shadow-[var(--shadow-card-hover)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="install-guide-title"
                className="font-title text-lg font-semibold text-on-surface"
              >
                Install CampusStay
              </h2>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close install guide"
                className="w-8 h-8 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="flex flex-col gap-3 text-sm text-on-surface-variant leading-relaxed">
                <li>
                  1. Open this site in <strong className="text-on-surface">Safari</strong> on your iPhone or iPad.
                </li>
                <li className="flex items-start gap-2">
                  <span>
                    2. Tap the <strong className="text-on-surface">Share</strong> icon{' '}
                    <Share className="inline w-4 h-4 text-primary align-text-bottom" aria-hidden="true" />{' '}
                    in the bottom bar.
                  </span>
                </li>
                <li>
                  3. Scroll down and tap <strong className="text-on-surface">Add to Home Screen</strong>, then <strong className="text-on-surface">Add</strong>.
                </li>
              </ol>
            ) : (
              <ol className="flex flex-col gap-3 text-sm text-on-surface-variant leading-relaxed">
                <li>
                  1. Open this site in <strong className="text-on-surface">Chrome</strong> on your phone.
                </li>
                <li>
                  2. Tap the <strong className="text-on-surface">menu (⋮)</strong> button in the top-right corner.
                </li>
                <li>
                  3. Tap <strong className="text-on-surface">Install app</strong> or <strong className="text-on-surface">Add to Home screen</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="btn-primary-elevated w-full min-h-[44px] rounded-xl bg-primary text-on-primary font-label text-sm font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
