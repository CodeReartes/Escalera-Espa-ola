import React from 'react';
import { Card, Suit, CardBackSkin } from '../types';
import { getCardAssetId, getCardImageUrl, CardAssetId } from '../assets/cardAssets';
import {
  SuitIconOros,
  SuitIconCopas,
  SuitIconEspadas,
  SuitIconBastos,
} from './SpanishCardIcons';
import { SpanishCardFace } from './SpanishCardPips';

interface SpanishCardProps {
  card?: Card | null;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  size?: 'tiny' | 'mini' | 'sm' | 'md' | 'lg' | 'hand' | 'custom';
  showBack?: boolean;
  faceDown?: boolean;
  deckCount?: number;
  badge?: string;
  isHighlighted?: boolean;
  comboHint?: 'game' | 'sequence' | null;
  representedValue?: string;
  style?: React.CSSProperties;
  cardBackSkin?: CardBackSkin;
  disableLift?: boolean;
}

/**
 * Spanish Card Component
 * Strictly separates:
 * 1. GAME LOGIC (suit, value, comodín)
 * 2. ASSETS: 50 independent image assets (oros_1..12, bastos_1..12, espadas_1..12, copas_1..12, comodin_1..2, card_back)
 * 3. INTERFACE: Shows the exact image asset corresponding to the card ID.
 */
export const SpanishCard: React.FC<SpanishCardProps> = ({
  card,
  selected = false,
  onClick,
  disabled = false,
  className = '',
  size = 'md',
  showBack = false,
  faceDown = false,
  deckCount,
  badge,
  isHighlighted = false,
  comboHint,
  representedValue,
  style = {},
  cardBackSkin = 'sol_de_mayo',
  disableLift = false,
}) => {
  // Size dimensions for different game views (2:3 standard card aspect ratio)
  const getSizeClasses = () => {
    switch (size) {
      case 'tiny':
        return 'w-6 sm:w-7 aspect-[2/3] text-[7px] shrink-0';
      case 'mini':
        return 'w-9 sm:w-11 aspect-[2/3] text-[8px]';
      case 'sm':
        return 'w-13 sm:w-15 aspect-[2/3] text-[9px]';
      case 'hand':
        return 'w-15 sm:w-18 aspect-[2/3] text-xs';
      case 'lg':
        return 'w-20 sm:w-24 aspect-[2/3] text-sm';
      case 'custom':
        return '';
      case 'md':
      default:
        return 'w-14 sm:w-16 aspect-[2/3] text-xs';
    }
  };

  const sizeClasses = getSizeClasses();
  const isBack = showBack || faceDown || !card;

  // 1. REVERSO DE CARTA (Luxury engraved Sol de Mayo artwork + subtle finishes for alternate skins)
  if (isBack) {
    const cardId = card?.id || 'deck';
    const cardBackUrl = getCardImageUrl('card_back');

    const getSkinFinish = () => {
      switch (cardBackSkin) {
        case 'madera_noble':
          return {
            border: 'border-[#c89652]/70',
            overlay: 'bg-[#4a2b12]/35 mix-blend-color',
            imgFilter: 'brightness-[0.94] contrast-[1.06] sepia-[0.18]',
          };
        case 'tapete_azul':
          return {
            border: 'border-[#7cb2c8]/75',
            overlay: 'bg-[#0e3f75]/60 mix-blend-color',
            imgFilter: 'brightness-[0.95] contrast-[1.08]',
          };
        case 'rubi_real':
          return {
            border: 'border-[#d67a8a]/75',
            overlay: 'bg-[#8f142c]/45 mix-blend-color',
            imgFilter: 'brightness-[0.97] contrast-[1.06]',
          };
        case 'sol_de_mayo':
        default:
          return {
            border: 'border-[#e7c57a]/75',
            overlay: '',
            imgFilter: '',
          };
      }
    };

    const skinFinish = getSkinFinish();

    return (
      <div
        id={`card-back-${cardId}`}
        onClick={!disabled ? onClick : undefined}
        className={`relative ${sizeClasses} rounded-[7px] border ${skinFinish.border} select-none overflow-hidden transition-transform duration-150 bg-[#1e0a04] ${
          disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:brightness-105'
        } ${className}`}
        style={{
          boxShadow: '0 6px 14px rgba(0,0,0,0.55)',
          ...style,
        }}
      >
        {cardBackUrl && (
          <img
            src={cardBackUrl}
            alt="Dorso de carta"
            decoding="async"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${skinFinish.imgFilter}`}
          />
        )}

        {skinFinish.overlay && (
          <div className={`absolute inset-[5%] rounded-[4px] pointer-events-none ${skinFinish.overlay}`} />
        )}

        {/* Subtle recessed count badge positioned below the center medallion so the sun emblem stays unobstructed */}
        {typeof deckCount === 'number' && (
          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 z-10 px-1.5 py-[1.5px] rounded-[4px] bg-[#14110f]/90 border border-[#d8b062]/55 text-[#f4dfaa] text-[9px] leading-none font-semibold tabular-nums shadow-md pointer-events-none">
            {deckCount}
          </span>
        )}
      </div>
    );
  }

  // 2. Resolve Unique Asset ID for this exact card (e.g. "oros_8", "espadas_1", "comodin_1")
  const assetId: CardAssetId = getCardAssetId(card);
  const cardImageUrl = getCardImageUrl(assetId);

  // High-contrast suit colors & styling matching authentic Spanish cards
  const getSuitColors = (suit: Suit) => {
    switch (suit) {
      case 'oros':
        return {
          text: 'text-[#92400e]',
          bgBar: 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600',
          borderAccent: 'border-amber-500',
        };
      case 'copas':
        return {
          text: 'text-[#991b1b]',
          bgBar: 'bg-gradient-to-r from-red-500 via-rose-600 to-red-700',
          borderAccent: 'border-red-500',
        };
      case 'espadas':
        return {
          text: 'text-[#1e3a8a]',
          bgBar: 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-800',
          borderAccent: 'border-blue-500',
        };
      case 'bastos':
        return {
          text: 'text-[#14532d]',
          bgBar: 'bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-800',
          borderAccent: 'border-emerald-500',
        };
      case 'comodin':
        return {
          text: 'text-[#581c87]',
          bgBar: 'bg-gradient-to-r from-purple-500 via-fuchsia-500 to-purple-700',
          borderAccent: 'border-purple-500',
        };
      default:
        return {
          text: 'text-stone-900',
          bgBar: 'bg-stone-400',
          borderAccent: 'border-stone-400',
        };
    }
  };

  const suitColors = getSuitColors(card.suit);
  const displayVal = card.isJoker ? '★' : `${card.value}`;

  // Mini suit icon for top-left index corner
  const renderCornerSuitIcon = () => {
    const iconClass = size === 'tiny' ? 'w-2 h-2' : 'w-2.5 h-2.5';
    switch (card.suit) {
      case 'oros':
        return <SuitIconOros className={iconClass} />;
      case 'copas':
        return <SuitIconCopas className={iconClass} />;
      case 'espadas':
        return <SuitIconEspadas className={iconClass} />;
      case 'bastos':
        return <SuitIconBastos className={iconClass} />;
      case 'comodin':
        return <span className={size === 'tiny' ? 'text-[7px] leading-none' : 'text-[9px] leading-none'}>🎭</span>;
      default:
        return null;
    }
  };

  // Traditional Spanish "Pintas" (Border interruptions: 0 Oros, 1 Copas, 2 Espadas, 3 Bastos)
  const renderPintaFrame = () => {
    if (card.isJoker) {
      return (
        <div className="absolute inset-1 rounded border border-purple-300/40 pointer-events-none" />
      );
    }

    return (
      <div className="absolute inset-1 rounded pointer-events-none">
        {/* Top border line with authentic pintas */}
        {card.suit === 'oros' && (
          <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-[#3a2212]/40" />
        )}
        {card.suit === 'copas' && (
          <div className="absolute top-0 left-0 right-0 flex justify-between">
            <span className="w-[44%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[44%] h-[1.5px] bg-[#3a2212]/40" />
          </div>
        )}
        {card.suit === 'espadas' && (
          <div className="absolute top-0 left-0 right-0 flex justify-between">
            <span className="w-[28%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[28%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[28%] h-[1.5px] bg-[#3a2212]/40" />
          </div>
        )}
        {card.suit === 'bastos' && (
          <div className="absolute top-0 left-0 right-0 flex justify-between">
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
          </div>
        )}

        {/* Side borders */}
        <div className="absolute top-0 bottom-0 left-0 w-[1.5px] bg-[#3a2212]/30" />
        <div className="absolute top-0 bottom-0 right-0 w-[1.5px] bg-[#3a2212]/30" />

        {/* Bottom border mirror */}
        {card.suit === 'oros' && (
          <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#3a2212]/40" />
        )}
        {card.suit === 'copas' && (
          <div className="absolute bottom-0 left-0 right-0 flex justify-between">
            <span className="w-[44%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[44%] h-[1.5px] bg-[#3a2212]/40" />
          </div>
        )}
        {card.suit === 'espadas' && (
          <div className="absolute bottom-0 left-0 right-0 flex justify-between">
            <span className="w-[28%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[28%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[28%] h-[1.5px] bg-[#3a2212]/40" />
          </div>
        )}
        {card.suit === 'bastos' && (
          <div className="absolute bottom-0 left-0 right-0 flex justify-between">
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
            <span className="w-[20%] h-[1.5px] bg-[#3a2212]/40" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      id={`card-${card.id}`}
      data-asset-id={assetId}
      onClick={!disabled ? onClick : undefined}
      className={`relative ${sizeClasses} rounded-lg select-none transition-[transform,box-shadow,opacity] duration-150 flex flex-col justify-between overflow-hidden ${
        selected
          ? disableLift
            ? 'ring-[2.5px] sm:ring-[3px] ring-[#f5b041] shadow-[0_0_20px_rgba(245,176,65,0.85)] z-50'
            : 'ring-3 sm:ring-4 ring-[#f5b041] shadow-[0_0_24px_rgba(245,176,65,0.85)] -translate-y-3 scale-[1.04] z-50'
          : isHighlighted
          ? 'ring-2 ring-emerald-400 shadow-lg'
          : disableLift
          ? 'shadow-md'
          : 'shadow-md hover:-translate-y-1'
      } ${
        !cardImageUrl
          ? selected
            ? 'border-2 border-amber-300 bg-amber-50'
            : isHighlighted
            ? 'border-2 border-emerald-400'
            : 'border border-[#52351b]/80 hover:border-amber-400/90'
          : 'border border-amber-900/30'
      } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
      style={{
        backgroundColor: '#fbf7ee',
        backgroundImage: 'radial-gradient(ellipse at 50% 45%, #ffffff 0%, #fef9e8 60%, #f7edd4 100%)',
        boxShadow: selected
          ? '0 14px 26px -4px rgba(245, 176, 65, 0.55), 0 10px 18px -2px rgba(0, 0, 0, 0.68)'
          : '0 3px 8px rgba(0,0,0,0.32)',
        ...style,
      }}
    >
      {/* 1. NATIVE SPANISH CARD RENDER: Rendered as native fallback when no custom image asset exists */}
      {!cardImageUrl && (
        <>
          {/* TOP SUIT ACCENT BAR */}
          <div className={`h-[3.5px] w-full shrink-0 ${suitColors.bgBar}`} />

          {/* TRADITIONAL INNER PINTA FRAME */}
          {renderPintaFrame()}

          {/* TOP-LEFT INDEX (Crisp bold number + Mini Suit Icon on parchment medallion) */}
          <div
            className={`absolute ${
              size === 'tiny' ? 'top-0.5 left-0.5 p-0.5 rounded-[3px]' : 'top-1 left-1 px-0.5 py-0.5 rounded'
            } flex flex-col items-center leading-none z-10 pointer-events-none bg-[#fffbeb]/90 backdrop-blur-xs border border-amber-900/20 shadow-xs`}
          >
            <span
              className={`font-serif font-black ${suitColors.text} ${
                size === 'tiny' ? 'text-[8px] sm:text-[9px]' : 'text-[11px] sm:text-[13px]'
              } tracking-tight drop-shadow-[0_0.5px_0_rgba(255,255,255,0.8)]`}
            >
              {displayVal}
            </span>
            <div className={`mt-0.5 flex items-center justify-center ${size === 'tiny' ? 'scale-90' : ''}`}>
              {renderCornerSuitIcon()}
            </div>
          </div>

          {/* CENTER GRAPHICS: Authentic 50-Card Baraja Española Layout */}
          <div className="absolute inset-0 pt-1 pb-0 flex items-center justify-center pointer-events-none z-10">
            <SpanishCardFace
              suit={card.suit}
              value={card.value}
              isJoker={card.isJoker}
              jokerIndex={card.jokerIndex}
            />
          </div>
        </>
      )}

      {/* 2. HIGH-RES CUSTOM IMAGE OVERLAY: Clean full-bleed artwork without artificial corner tags */}
      {cardImageUrl && (
        <>
          <img
            src={cardImageUrl}
            alt={assetId}
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-20"
          />
          {!card.isJoker &&
            ((card.suit === 'oros' && card.value >= 7 && card.value <= 12) ||
              card.suit === 'copas' ||
              card.suit === 'espadas' ||
              card.suit === 'bastos') && (() => {
              const labelText =
                card.suit === 'oros'
                  ? 'OROS'
                  : card.suit === 'copas'
                  ? 'COPAS'
                  : card.suit === 'espadas'
                  ? 'ESPADAS'
                  : 'BASTOS';
              const isOros = card.suit === 'oros';
              const inkColor = isOros ? '#3b200d' : '#15223b';
              const positionClass = isOros
                ? card.value === 8
                  ? 'bottom-[10.8%] w-[36%]'
                  : 'bottom-[12.2%] w-[44%]'
                : card.suit === 'espadas'
                ? 'bottom-[7.5%] w-[54%]'
                : 'bottom-[7.6%] w-[48%]';
              const viewWidth = card.suit === 'espadas' ? 168 : 148;
              const centerX = viewWidth / 2;
              const leafRightTranslate = `translate(${viewWidth},0) scale(-1,1)`;

              return (
                <div
                  aria-hidden="true"
                  className={`absolute left-1/2 -translate-x-1/2 z-[25] pointer-events-none flex items-center justify-center ${positionClass}`}
                >
                  <svg
                    viewBox={`0 0 ${viewWidth} 26`}
                    className="w-full h-auto block drop-shadow-[0_0.5px_0_rgba(255,250,235,0.9)]"
                  >
                    {/* Left golden laurel sprig */}
                    <g fill="#d5a442" stroke="#6c4514" strokeWidth="0.9" strokeLinejoin="round">
                      <path d="M21 13 C15 11, 10 9, 3 13 C10 17, 15 15, 21 13 Z" />
                      <path d="M18 12.5 C14 8, 10 6, 7 7.5 C9.5 10.5, 13.5 12, 18 12.5 Z" />
                      <path d="M18 13.5 C14 18, 10 20, 7 18.5 C9.5 15.5, 13.5 14, 18 13.5 Z" />
                      <line x1="4" y1="13" x2="20" y2="13" stroke="#7c5219" strokeWidth="0.9" />
                    </g>
                    {/* Engraved serif suit title matching traditional Baraja Española */}
                    <text
                      x={centerX}
                      y="18.2"
                      textAnchor="middle"
                      fill={inkColor}
                      stroke={isOros ? 'none' : '#faf3e0'}
                      strokeWidth={isOros ? 0 : 3.2}
                      strokeLinejoin="round"
                      style={isOros ? undefined : { paintOrder: 'stroke fill' }}
                      fontFamily="Georgia, 'Times New Roman', serif"
                      fontWeight="800"
                      fontSize={card.suit === 'espadas' ? '15.2' : '16'}
                      letterSpacing={card.suit === 'espadas' ? '1.6' : '2'}
                    >
                      {labelText}
                    </text>
                    {/* Right golden laurel sprig (mirrored) */}
                    <g
                      fill="#d5a442"
                      stroke="#6c4514"
                      strokeWidth="0.9"
                      strokeLinejoin="round"
                      transform={leafRightTranslate}
                    >
                      <path d="M21 13 C15 11, 10 9, 3 13 C10 17, 15 15, 21 13 Z" />
                      <path d="M18 12.5 C14 8, 10 6, 7 7.5 C9.5 10.5, 13.5 12, 18 12.5 Z" />
                      <path d="M18 13.5 C14 18, 10 20, 7 18.5 C9.5 15.5, 13.5 14, 18 13.5 Z" />
                      <line x1="4" y1="13" x2="20" y2="13" stroke="#7c5219" strokeWidth="0.9" />
                    </g>
                  </svg>
                </div>
              );
            })()}
        </>
      )}

      {/* 5. OVERLAY BADGE (e.g. "MESA") centered at bottom so it never overlaps top-right checkmark or index */}
      {badge && (
        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-emerald-700 to-teal-800 text-amber-100 text-[6.5px] sm:text-[7.5px] font-black px-1.5 py-[1px] rounded-full shadow-md border border-amber-300/90 z-30 leading-none whitespace-nowrap tracking-tight">
          {badge}
        </span>
      )}

      {/* 6. COMBINATION ASSISTANT HINT BADGE */}
      {comboHint && !selected && (
        <span
          className={`absolute top-1 right-1 w-2.5 h-2.5 rounded-full ring-1 ring-white z-30 shadow-md ${
            comboHint === 'game' ? 'bg-amber-400' : 'bg-teal-400'
          }`}
          title={comboHint === 'game' ? 'Posible Trío / Juego' : 'Posible Escalera'}
        />
      )}

      {/* 7. JOKER SUBSTITUTION TAG */}
      {representedValue && (
        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-950 to-indigo-950 text-amber-200 text-[7px] sm:text-[8px] font-black px-1.5 py-[1px] rounded shadow-md whitespace-nowrap z-30 border border-amber-400 leading-none">
          ={representedValue}
        </span>
      )}

      {/* 8. SELECTION GOLDEN ROYAL SEAL CHECKMARK */}
      {selected && (
        <div className="absolute top-0.5 right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 text-stone-950 flex items-center justify-center text-[8px] sm:text-[9px] font-black shadow-lg z-40 border border-white">
          ✓
        </div>
      )}
    </div>
  );
};

