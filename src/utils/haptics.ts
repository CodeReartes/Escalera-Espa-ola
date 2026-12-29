import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Triggers crisp native haptics on Capacitor Android/iOS with web Vibration API fallback.
 */
export function triggerHapticPattern(pattern: number | number[] = 18): void {
  if (typeof window === 'undefined') return;

  if (Capacitor.isNativePlatform()) {
    try {
      if (Array.isArray(pattern)) {
        const total = pattern.reduce((acc, n) => acc + (n > 0 ? n : 0), 0);
        if (total >= 140) {
          void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
        } else if (total >= 60) {
          void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
        } else {
          void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
        }
      } else if (pattern >= 35) {
        void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
      } else if (pattern >= 20) {
        void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
      } else {
        void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      }
      return;
    } catch {
      // Fall through to web navigator.vibrate
    }
  }

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignored on unsupported browsers
    }
  }
}
