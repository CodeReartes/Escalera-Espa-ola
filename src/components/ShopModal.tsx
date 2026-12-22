import React, { useState } from 'react';
import {
  X,
  ShoppingBag,
  Coins,
  Check,
  Lock,
  Layers,
  Palette,
  User,
  Smile,
} from 'lucide-react';
import {
  CardBackSkin,
  GameSettings,
  GameStats,
  TableFeltTheme,
} from '../types';
import {
  SHOP_ITEMS,
  ShopCategory,
  ShopItem,
  isShopItemOwned,
} from '../config/ShopConfig';
import {
  FREE_STICKERS,
  GameSticker,
  SHOP_STICKERS,
  getStickerShopItemId,
  isStickerUnlocked,
} from '../config/StickersConfig';
import { SaveManager } from '../utils/SaveManager';
import { AudioManager } from '../utils/AudioManager';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: GameStats;
  settings: GameSettings;
  onStatsUpdated: (nextStats: GameStats) => void;
  onSettingsUpdated: (nextSettings: GameSettings) => void;
}

const CATEGORIES: { id: ShopCategory; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'skins', label: 'Dorsos', Icon: Layers },
  { id: 'felts', label: 'Tapetes', Icon: Palette },
  { id: 'avatars', label: 'Avatares', Icon: User },
  { id: 'stickers', label: 'Stickers', Icon: Smile },
];

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  onClose,
  stats,
  settings,
  onStatsUpdated,
  onSettingsUpdated,
}) => {
  const isCompactLandscape = useIsCompactLandscape();
  const [category, setCategory] = useState<ShopCategory>('skins');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const balance = stats.coins ?? 0;

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const isEquipped = (item: ShopItem): boolean => {
    if (item.category === 'skins') {
      return (settings.cardBackSkin || 'sol_de_mayo') === item.refId;
    }
    if (item.category === 'felts') {
      return (settings.tableFeltTheme || 'verde_esmeralda') === item.refId;
    }
    return (settings.playerAvatar || 'gaucho') === item.refId;
  };

  const equipItem = (item: ShopItem) => {
    AudioManager.playCardClick();
    const updated: GameSettings = { ...settings };
    if (item.category === 'skins') {
      updated.cardBackSkin = item.refId as CardBackSkin;
    } else if (item.category === 'felts') {
      updated.tableFeltTheme = item.refId as TableFeltTheme;
    } else {
      updated.playerAvatar = item.refId;
    }
    SaveManager.saveSettings(updated);
    onSettingsUpdated(updated);
    setFeedback(`${item.name} equipado`);
    setTimeout(() => setFeedback(null), 2000);
  };

  const handleBuy = (item: ShopItem) => {
    const res = SaveManager.purchaseShopItem(item.id, item.price);
    if (!res.ok) {
      AudioManager.playError();
      setFeedback(
        res.reason === 'insufficient'
          ? `Te faltan ${item.price - balance} pts`
          : 'Ya tienes este artículo'
      );
      setTimeout(() => setFeedback(null), 2200);
      return;
    }

    AudioManager.playAddToMeld();
    onStatsUpdated(res.stats);
    equipItem(item);
    setFeedback(`¡Compraste ${item.name}!`);
    setTimeout(() => setFeedback(null), 2400);
  };

  const handleBuySticker = (sticker: GameSticker) => {
    const price = sticker.price ?? 0;
    if (price <= 0) return;
    const itemId = getStickerShopItemId(sticker.id);
    const res = SaveManager.purchaseShopItem(itemId, price);
    if (!res.ok) {
      AudioManager.playError();
      setFeedback(
        res.reason === 'insufficient'
          ? `Te faltan ${price - balance} pts`
          : 'Ya tienes este sticker'
      );
      setTimeout(() => setFeedback(null), 2200);
      return;
    }

    AudioManager.playAddToMeld();
    onStatsUpdated(res.stats);
    setFeedback(`¡Desbloqueaste "${sticker.label}"!`);
    setTimeout(() => setFeedback(null), 2400);
  };

  const filteredItems =
    category === 'stickers'
      ? []
      : SHOP_ITEMS.filter((item) => item.category === category);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none animate-fadeIn ${
        isCompactLandscape ? 'p-2' : 'p-4'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col bg-[#141719] text-[#e8eaed] rounded-[10px] border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden ${
          isCompactLandscape ? 'max-w-[700px] max-h-[92dvh]' : 'max-w-[440px] max-h-[88dvh]'
        }`}
      >
        {/* Top studio bar */}
        <header
          className={`shrink-0 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c] ${
            isCompactLandscape ? 'h-10' : 'h-12'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShoppingBag className="w-4 h-4 text-[#e7a63e] shrink-0" />
            <h1
              id="shop-modal-title"
              className="font-sans font-semibold text-[15px] tracking-[0.01em] text-[#e8eaed] truncate"
            >
              Tienda
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1 rounded-md bg-[#232018] border border-[#e7a63e]/35 flex items-center gap-1.5 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />
              <span className="text-[12.5px] font-bold text-[#e7a63e]">{balance}</span>
              <span className="text-[10px] text-[#cfd4da]">pts</span>
            </div>

            <button
              id="btn-close-shop"
              type="button"
              onClick={handleClose}
              aria-label="Cerrar tienda"
              title="Cerrar"
              className="w-8 h-8 -mr-1 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Category segmented bar */}
        <div className="shrink-0 px-4 pt-3 pb-2 bg-[#141719]">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-[8px] bg-[#0f1113] border border-white/[0.06]">
            {CATEGORIES.map(({ id, label, Icon }) => {
              const active = category === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    AudioManager.playCardClick();
                    setCategory(id);
                  }}
                  className={`py-1.5 px-1 rounded-[6px] text-[11.5px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-[#8d949e] hover:text-[#e8eaed]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline feedback */}
        {feedback && (
          <div className="shrink-0 mx-4 mb-2 px-3 py-1.5 rounded-[6px] bg-[#1e2226] border border-[#e7a63e]/40 text-[12px] font-medium text-[#e7a63e] text-center">
            {feedback}
          </div>
        )}

        {/* Items Body */}
        <div
          className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 space-y-2"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {category === 'stickers' ? (
            <div className="space-y-4">
              {/* 21 Redeemable Shop Stickers */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#cfd4da]">
                    Canjeables en Tienda ({SHOP_STICKERS.length})
                  </span>
                  <span className="text-[10.5px] text-[#8d949e] tabular-nums">
                    {SHOP_STICKERS.filter((s) => isStickerUnlocked(stats, s)).length}/
                    {SHOP_STICKERS.length} obtenidos
                  </span>
                </div>
                <div
                  className={`grid gap-2 ${
                    isCompactLandscape ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'
                  }`}
                >
                  {SHOP_STICKERS.map((sticker) => {
                    const owned = isStickerUnlocked(stats, sticker);
                    const price = sticker.price ?? 0;
                    const canAfford = balance >= price;

                    return (
                      <div
                        key={sticker.id}
                        className={`rounded-[8px] border p-2.5 flex flex-col items-center text-center gap-1.5 transition-colors ${
                          owned
                            ? 'bg-[#1a221d] border-[#73b89a]/35'
                            : 'bg-[#1a1e22] border-white/[0.07]'
                        }`}
                      >
                        <div className="w-16 h-16 flex items-center justify-center">
                          <img
                            src={sticker.imageUrl}
                            alt={sticker.label}
                            className={`w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] ${
                              owned ? '' : 'opacity-95'
                            }`}
                            draggable={false}
                          />
                        </div>
                        <div className="w-full min-w-0">
                          <div className="text-[11.5px] font-semibold text-[#e8eaed] leading-tight truncate">
                            {sticker.label}
                          </div>
                          <div className="text-[9.5px] text-[#8d949e] leading-snug line-clamp-1 mt-0.5">
                            {sticker.description}
                          </div>
                        </div>

                        {owned ? (
                          <span className="mt-0.5 px-2 py-1 rounded-md bg-[#16241d] border border-[#73b89a]/35 text-[#73b89a] text-[10.5px] font-semibold flex items-center gap-1">
                            <Check className="w-3 h-3 shrink-0" />
                            <span>Obtenido</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBuySticker(sticker)}
                            disabled={!canAfford}
                            className={`mt-0.5 w-full justify-center px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 tabular-nums transition-colors ${
                              canAfford
                                ? 'studio-btn-primary cursor-pointer'
                                : 'bg-[#16191c] border border-white/[0.07] text-[#68707a] cursor-not-allowed'
                            }`}
                          >
                            {canAfford ? (
                              <Coins className="w-3 h-3 shrink-0" />
                            ) : (
                              <Lock className="w-3 h-3 shrink-0" />
                            )}
                            <span>{price}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 10 Free Starter Stickers */}
              <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9aa1aa]">
                  Incluidos gratis ({FREE_STICKERS.length})
                </div>
                <div
                  className={`grid gap-2 ${
                    isCompactLandscape ? 'grid-cols-5' : 'grid-cols-2 sm:grid-cols-3'
                  }`}
                >
                  {FREE_STICKERS.map((sticker) => (
                    <div
                      key={sticker.id}
                      className="rounded-[8px] bg-[#1a1e22] border border-white/[0.07] p-2 flex flex-col items-center text-center gap-1"
                    >
                      <div className="w-14 h-14 flex items-center justify-center">
                        <img
                          src={sticker.imageUrl}
                          alt={sticker.label}
                          className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
                          draggable={false}
                        />
                      </div>
                      <div className="text-[11px] font-semibold text-[#e8eaed] leading-tight truncate w-full">
                        {sticker.label}
                      </div>
                      <div className="text-[9.5px] text-[#73b89a] font-medium">Gratis</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-2 ${
                isCompactLandscape ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {filteredItems.map((item) => {
                const owned = isShopItemOwned(stats, item.id);
                const equipped = owned && isEquipped(item);
                const canAfford = balance >= item.price;

                return (
                  <div
                    key={item.id}
                    className={`rounded-[8px] border p-3 flex items-center gap-3 transition-colors ${
                      equipped
                        ? 'bg-[#211d15] border-[#e7a63e]/45'
                        : 'bg-[#1a1e22] border-white/[0.07]'
                    }`}
                  >
                    <div
                      className="w-11 h-11 rounded-lg border border-white/[0.1] flex items-center justify-center text-[22px] shrink-0"
                      style={{
                        backgroundColor: item.previewColor || '#111417',
                      }}
                    >
                      {item.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold text-[#e8eaed] truncate">
                        {item.name}
                      </div>
                      <p className="text-[11px] text-[#8d949e] leading-snug line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {equipped ? (
                        <span className="px-2.5 py-1.5 rounded-md bg-[#1a241f] border border-[#73b89a]/35 text-[#73b89a] text-[11px] font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>En uso</span>
                        </span>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={() => equipItem(item)}
                          className="studio-btn-secondary px-3 py-1.5 rounded-md text-[11.5px] font-medium cursor-pointer"
                        >
                          Equipar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuy(item)}
                          disabled={!canAfford}
                          className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-semibold flex items-center gap-1 tabular-nums transition-colors ${
                            canAfford
                              ? 'studio-btn-primary cursor-pointer'
                              : 'bg-[#16191c] border border-white/[0.07] text-[#68707a] cursor-not-allowed'
                          }`}
                        >
                          {canAfford ? (
                            <Coins className="w-3 h-3 shrink-0" />
                          ) : (
                            <Lock className="w-3 h-3 shrink-0" />
                          )}
                          <span>{item.price}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer reward hint */}
        <footer className="shrink-0 px-4 py-2 border-t border-white/[0.06] bg-[#16191c] text-center text-[10.5px] text-[#8d949e] tabular-nums">
          Gana partidas completas: +150 Clásico · +200 Con tiempo · +120 Muerte súbita · +30 por
          jugar
        </footer>
      </div>
    </div>
  );
};
