import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Achievement } from '../config/AchievementsConfig';
import { AudioManager } from '../utils/AudioManager';

interface AchievementNotificationProps {
  achievement: Achievement | null;
  onDismiss: () => void;
}

export const AchievementNotification: React.FC<AchievementNotificationProps> = ({
  achievement,
  onDismiss,
}) => {
  useEffect(() => {
    if (achievement) {
      AudioManager.playFanfare();
      const timer = setTimeout(() => {
        onDismiss();
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [achievement, onDismiss]);

  if (!achievement) return null;

  return (
    <div
      id="achievement-toast"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] max-w-sm w-[92vw] sm:w-[340px] animate-fadeIn pointer-events-auto"
    >
      <div className="relative rounded-lg bg-[#16191c]/95 backdrop-blur-md border border-white/[0.12] shadow-[0_18px_42px_rgba(0,0,0,0.75)] flex items-center gap-3 px-3.5 py-2.5 text-[#e8eaed] overflow-hidden">
        {/* Crisp left accent bar */}
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#e7a63e]"
        />

        {/* Matte icon slot */}
        <div className="w-10 h-10 rounded-md bg-[#101215] border border-white/[0.08] shrink-0 flex items-center justify-center">
          <span className="text-xl leading-none" aria-hidden="true">
            {achievement.badgeIcon}
          </span>
        </div>

        {/* Text content (clean typography, no sparkle icon) */}
        <div className="flex-1 min-w-0 leading-tight">
          <span className="block text-[10px] font-sans font-semibold text-[#e7a63e] tracking-[0.06em] uppercase">
            Logro desbloqueado
          </span>
          <h4 className="text-[13.5px] font-sans font-semibold text-[#e8eaed] truncate mt-0.5">
            {achievement.title}
          </h4>
          <p className="text-[11px] font-sans text-[#9aa2ac] leading-snug mt-0.5 line-clamp-2">
            {achievement.description}
          </p>
        </div>

        {/* Close button */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso"
          className="w-7 h-7 rounded-md text-[#8d949e] hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
