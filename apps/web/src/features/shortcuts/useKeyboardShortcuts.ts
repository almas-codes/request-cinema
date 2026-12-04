import type { ManualClock } from '@request-cinema/cinema-engine';
import { useEffect } from 'react';

export interface KeyboardShortcutHandlers {
  clock: ManualClock;
  onStepNext: () => void;
  onStepPrev: () => void;
  onToggleView: () => void;
  onToggleColorBlind: () => void;
  onToggleHelp: () => void;
  onEscape: () => void;
}

/** Global player shortcuts: Space, arrows, T, C, ?, Escape. Ignored while typing in inputs. */
export function useKeyboardShortcuts({
  clock,
  onStepNext,
  onStepPrev,
  onToggleView,
  onToggleColorBlind,
  onToggleHelp,
  onEscape,
}: KeyboardShortcutHandlers): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (clock.isPlaying()) clock.pause();
        else clock.play();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onStepNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onStepPrev();
      } else if (e.key === 't' || e.key === 'T') {
        onToggleView();
      } else if (e.key === 'c' || e.key === 'C') {
        onToggleColorBlind();
      } else if (e.key === '?') {
        onToggleHelp();
      } else if (e.key === 'Escape') {
        onEscape();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clock, onStepNext, onStepPrev, onToggleView, onToggleColorBlind, onToggleHelp, onEscape]);
}
