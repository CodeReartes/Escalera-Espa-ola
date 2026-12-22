import { useEffect, useState } from 'react';

const COMPACT_LANDSCAPE_QUERY = '(orientation: landscape) and (max-height: 540px)';

/**
 * Returns true when the device is a phone rotated sideways (landscape with compact height).
 * Automatically updates whenever the user rotates between portrait and landscape.
 */
export function useIsCompactLandscape(): boolean {
  const [isCompactLandscape, setIsCompactLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(COMPACT_LANDSCAPE_QUERY).matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(COMPACT_LANDSCAPE_QUERY);
    const handleChange = (e: MediaQueryListEvent) => setIsCompactLandscape(e.matches);
    setIsCompactLandscape(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isCompactLandscape;
}
