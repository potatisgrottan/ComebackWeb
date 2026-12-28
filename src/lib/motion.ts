import { useEffect, useState } from 'react';

export function prefersReducedMotion(inAppReduceMotion: boolean): boolean {
  if (inAppReduceMotion) return true;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function hapticTick(pattern: number | number[] = 16): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // vibration may be blocked by browser policy
    }
  }
}

/** Smoothly counts up numeric KPIs when values change, respecting reduced motion. */
export function useCountUp(target: number, reduceMotion: boolean, duration = 420): number {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (prefersReducedMotion(reduceMotion) || !Number.isFinite(target)) {
      setValue(target);
      return;
    }

    const startValue = value;
    const diff = target - startValue;
    if (diff === 0) return;

    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(startValue + diff * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reduceMotion, duration]);

  return value;
}

/**
 * Triggers a flying XP dot toward a target selector (used heavily in Stage 4).
 * Always non-blocking (`pointer-events: none`) and respects reduced motion.
 */
export function spawnFlyParticle(
  fromEl: HTMLElement | null,
  toSelector: string,
  text: string,
  reduceMotion: boolean,
): void {
  if (!fromEl || prefersReducedMotion(reduceMotion)) return;
  const targetEl = document.querySelector(toSelector);
  if (!targetEl) return;

  const from = fromEl.getBoundingClientRect();
  const to = targetEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'xp-fly-particle';
  el.textContent = text;
  el.style.left = `${from.left + from.width / 2}px`;
  el.style.top = `${from.top + from.height / 2}px`;
  el.style.setProperty('--dx', `${to.left + to.width / 2 - (from.left + from.width / 2)}px`);
  el.style.setProperty('--dy', `${to.top + to.height / 2 - (from.top + from.height / 2)}px`);
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), 680);
}
