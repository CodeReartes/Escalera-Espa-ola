import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, QrCode, X } from 'lucide-react';
import QRCode from 'qrcode';
import { getEffectiveBaseUrl } from '../utils/apiConfig';

interface ShareQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl?: string;
}

const DEFAULT_SHARE_URL =
  (import.meta.env.VITE_APP_URL || '').trim() ||
  getEffectiveBaseUrl() ||
  'https://ais-pre-3tsbydm4h6reqydes55wny-201565432681.us-west1.run.app';

export const ShareQRModal: React.FC<ShareQRModalProps> = ({
  isOpen,
  onClose,
  shareUrl = DEFAULT_SHARE_URL,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 640,
      margin: 3,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#111316',
        light: '#f7f3e8',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        throw new Error('clipboard unavailable');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setCopied(false);
      }
      document.body.removeChild(textarea);
    }
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'qr-escalera-real.png';
    link.click();
  };

  return (
    <div
      id="share-qr-modal-backdrop"
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#0b0d0e]/85 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        id="share-qr-modal"
        className="studio-panel relative w-full max-w-[340px] rounded-xl border border-white/[0.09] bg-[#16191c] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden text-[#e8eaed]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.06] bg-[#14171a]">
          <div className="flex items-center gap-2 min-w-0">
            <QrCode className="w-4 h-4 text-[#e7a63e] shrink-0" />
            <h2 className="font-sans text-[14px] font-semibold tracking-tight truncate">
              Compartir por QR
            </h2>
          </div>
          <button
            type="button"
            id="btn-close-share-qr"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-7 h-7 rounded-md flex items-center justify-center text-[#9aa2ac] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col items-center gap-3.5 text-center">
          <div className="w-56 h-56 rounded-xl bg-[#f7f3e8] p-2 border border-[#e7a63e]/40 shadow-lg flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Código QR de Escalera Real"
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <span className="text-[12px] text-[#555]">Generando QR...</span>
            )}
          </div>

          <p className="text-[12px] text-[#a7b0ba] leading-snug">
            Escaneá con la cámara del celular para abrir y probar <span className="text-[#e8eaed] font-semibold">Escalera Real</span> al instante.
          </p>

          <div className="w-full grid grid-cols-2 gap-2">
            <button
              type="button"
              id="btn-copy-share-link"
              onClick={handleCopy}
              className="studio-btn-secondary py-2 px-3 rounded-lg text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#73b89a]" />
                  <span className="text-[#73b89a]">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#9aa2ac]" />
                  <span>Copiar link</span>
                </>
              )}
            </button>

            <button
              type="button"
              id="btn-download-share-qr"
              onClick={handleDownload}
              disabled={!qrDataUrl}
              className="studio-btn-primary py-2 px-3 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
