import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AudioManager } from '../utils/AudioManager';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    AudioManager.playCardClick();
    if (isInstallable) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        id="btn-install-pwa"
        type="button"
        onClick={handleClick}
        className="studio-btn-secondary flex items-center justify-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-[6px] text-[#cfd4da] text-[12px] font-sans font-medium cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#d49635] shrink-0" />
        <span>Instalar app</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="relative w-full max-w-xs rounded-2xl border-2 border-amber-400/80 bg-[#042411] p-4 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-stone-900/80 border border-amber-400/50 flex items-center justify-center text-amber-200 cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-serif font-black text-amber-200 text-sm uppercase tracking-wider mb-2">
              Instalar en iPhone / iPad
            </h3>
            <p className="text-xs text-stone-200 leading-relaxed font-sans">
              Tocá el botón <strong className="text-amber-300">Compartir</strong> en Safari y luego elegí{' '}
              <strong className="text-amber-300">“Agregar a pantalla de inicio”</strong> para jugar sin conexión y ahorrar datos.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
