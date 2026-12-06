import { useEffect, useState, type ReactNode } from 'react';

const INTRO_SEEN_KEY = 'billbuddy_intro_seen';

export function hasSeenIntro(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

interface ClipPathRevealProps {
  enabled: boolean;
  onComplete?: () => void;
  children: ReactNode;
}

export function ClipPathReveal({
  enabled,
  onComplete,
  children,
}: ClipPathRevealProps) {
  const [revealed, setRevealed] = useState<boolean>(() => {
    if (!enabled) return true;
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!enabled) {
      setRevealed(true);
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      markIntroSeen();
      setRevealed(true);
      onComplete?.();
      return;
    }

    // Mark seen so subsequent visits or reloads do not replay the reveal
    markIntroSeen();
    setRevealed(false);

    const timer = window.setTimeout(() => {
      setRevealed(true);
      onComplete?.();
    }, 5200);

    return () => window.clearTimeout(timer);
  }, [enabled, onComplete]);

  const handleComplete = () => {
    markIntroSeen();
    setRevealed(true);
    onComplete?.();
  };

  if (!enabled || revealed) {
    return <div className="relative z-20 min-h-screen w-full">{children}</div>;
  }

  return (
    <>
      <div
        aria-hidden="false"
        className="fixed inset-0 z-10 flex flex-col items-center justify-between overflow-hidden px-6 py-10"
        style={{
          background:
            'linear-gradient(180deg, #FBF9F6 0%, #F2EFEA 50%, #F7F5F0 100%)',
        }}
      >
        {/* Subtle frosted white glass reflection on the landing veil */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(70% 50% at 50% 50%, rgba(107, 91, 123, 0.07) 0%, rgba(255, 255, 255, 0) 70%)',
          }}
        />

        {/* Top editorial veil mark */}
        <div className="relative z-10 flex flex-col items-center gap-2 pt-2 text-center">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rotate-45 bg-[#F2C14E]"
            />
            <span className="font-display text-lg font-semibold tracking-tight text-[#2B2B2E]">
              BillBuddy
            </span>
          </div>
          <p className="text-xs font-medium tracking-[0.2em] text-[#6B5B7B] opacity-80">
            SHARED EXPENSE LEDGER
          </p>
        </div>

        {/* Bottom footer with subtle Skip affordance */}
        <div className="relative z-10 flex w-full max-w-5xl items-center justify-between text-xs text-[#6B5B7B]">
          <span>Indian Rupee group splits</span>
          <button
            type="button"
            onClick={handleComplete}
            className="rounded-md px-3 py-1.5 font-medium text-[#2B2B2E] transition-colors hover:bg-[#2B2B2E]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B5B7B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skip reveal
          </button>
        </div>
      </div>

      {/* Expanding Charcoal + Dusty Purple + Gold app viewport */}
      <div
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            handleComplete();
          }
        }}
        className="reveal-aperture-active fixed inset-0 z-20 min-h-screen w-full overflow-hidden"
      >
        {children}
      </div>

      {/* Twin Gold aperture hairlines tracking the opening edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden"
      >
        <div className="reveal-edge-top absolute h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#F2C14E] to-transparent" />
        <div className="reveal-edge-bottom absolute h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#F2C14E] to-transparent" />
      </div>
    </>
  );
}
