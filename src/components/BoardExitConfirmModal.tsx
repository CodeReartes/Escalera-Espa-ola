import React from 'react';

interface BoardExitConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  variant?: 'primary' | 'danger';
  cancelId?: string;
  confirmId?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const BoardExitConfirmModal: React.FC<BoardExitConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel,
  variant = 'primary',
  cancelId,
  confirmId,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b0d0e]/80 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="studio-panel rounded-xl border border-white/[0.08] max-w-sm w-full overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="p-4 space-y-2">
          <h3 className="text-[15px] font-semibold text-[#e8eaed]">{title}</h3>
          <p className="text-[12px] text-[#8d949e] leading-relaxed">{description}</p>
        </div>
        <div className="flex gap-2 px-4 py-3 bg-[#16191c] border-t border-white/[0.06]">
          <button
            id={cancelId}
            type="button"
            onClick={onCancel}
            className="studio-btn-secondary flex-1 py-2 rounded-lg text-[12px] font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            id={confirmId}
            type="button"
            onClick={onConfirm}
            className={
              variant === 'danger'
                ? 'flex-1 py-2 rounded-lg bg-[#9b3434] hover:bg-[#b23c3c] text-white text-[12px] font-semibold cursor-pointer'
                : 'studio-btn-primary flex-1 py-2 rounded-lg text-[12px] font-semibold cursor-pointer'
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
