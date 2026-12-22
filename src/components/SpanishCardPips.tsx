import React from 'react';
import { Suit } from '../types';
import {
  SuitIconOros,
  SuitIconCopas,
  SuitIconEspadas,
  SuitIconBastos,
  AsDeOrosMedallion,
  AsDeEspadasLaurel,
  AsDeBastosGiant,
  AsDeCopasGrand,
  CaballoIllustration,
  ReyIllustration,
  Comodin1Illustration,
  Comodin2Illustration,
} from './SpanishCardIcons';

interface CardPipsProps {
  suit: Suit;
  value: number;
  isJoker: boolean;
  jokerIndex?: number;
  size?: string;
}

/**
 * Renders the exact authentic pip layout and figures for all 50 cards
 * based on the traditional Baraja Española reference poster (48 cartas + 2 comodines).
 */
export const SpanishCardFace: React.FC<CardPipsProps> = ({
  suit,
  value,
  isJoker,
  jokerIndex = 1,
}) => {
  // 1. COMODINES (2 distinct authentic Jesters as in the reference poster)
  if (isJoker || suit === 'comodin') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between pointer-events-none p-1 pb-1.5">
        <div className="flex-1 w-full flex items-center justify-center min-h-0">
          {jokerIndex === 2 ? (
            <Comodin2Illustration className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />
          ) : (
            <Comodin1Illustration className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />
          )}
        </div>
        <span className="text-[6.5px] sm:text-[7.5px] font-serif font-black tracking-widest text-purple-950 uppercase">
          COMODÍN
        </span>
      </div>
    );
  }

  // 2. CABALLO (11 in all 4 suits)
  if (value === 11) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between pointer-events-none p-1 pb-1">
        <div className="flex-1 w-full flex items-center justify-center min-h-0">
          <CaballoIllustration suit={suit} className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />
        </div>
        <span className="text-[6.5px] sm:text-[7.5px] font-serif font-black tracking-wider text-[#3d2410] uppercase">
          CABALLO
        </span>
      </div>
    );
  }

  // 3. REY (12 in all 4 suits)
  if (value === 12) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between pointer-events-none p-1 pb-1">
        <div className="flex-1 w-full flex items-center justify-center min-h-0">
          <ReyIllustration suit={suit} className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />
        </div>
        <span className="text-[6.5px] sm:text-[7.5px] font-serif font-black tracking-wider text-[#3d2410] uppercase">
          REY
        </span>
      </div>
    );
  }

  // 4. AS (1 in all 4 suits)
  if (value === 1) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between pointer-events-none p-1 pb-1">
        <div className="flex-1 w-full flex items-center justify-center min-h-0">
          {suit === 'oros' && <AsDeOrosMedallion className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />}
          {suit === 'espadas' && <AsDeEspadasLaurel className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />}
          {suit === 'bastos' && <AsDeBastosGiant className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />}
          {suit === 'copas' && <AsDeCopasGrand className="w-full h-full max-h-[85%] object-contain drop-shadow-sm" />}
        </div>
        <span className="text-[6.5px] sm:text-[7.5px] font-serif font-black tracking-wider text-[#3d2410] uppercase">
          {suit === 'oros' ? 'NAIPE' : suit}
        </span>
      </div>
    );
  }

  // 5. NUMERIC CARDS (2 to 10)
  return (
    <div className="w-full h-full flex flex-col items-center justify-between pointer-events-none px-1.5 py-1 sm:px-2 sm:py-1.5">
      <div className="w-full flex-1 flex items-center justify-center min-h-0">
        {renderPipGrid(suit, value)}
      </div>
      <span className="text-[6px] sm:text-[7px] font-serif font-black text-[#3d2410] uppercase tracking-wider">
        {suit}
      </span>
    </div>
  );
};

/**
 * Pip Grid generator faithfully reproducing the poster arrangement
 */
function renderPipGrid(suit: Suit, value: number) {
  const getIcon = (extraClass: string = 'w-3.5 h-3.5 sm:w-4 sm:h-4') => {
    switch (suit) {
      case 'oros':
        return <SuitIconOros className={extraClass} />;
      case 'copas':
        return <SuitIconCopas className={extraClass} />;
      case 'espadas':
        return <SuitIconEspadas className={extraClass} />;
      case 'bastos':
        return <SuitIconBastos className={extraClass} />;
      default:
        return null;
    }
  };

  // Specialized authentic arrangements for ESPADAS and BASTOS
  if (suit === 'espadas' || suit === 'bastos') {
    return renderWeaponsPipGrid(suit, value);
  }

  // OROS & COPAS authentic poster layouts
  switch (value) {
    case 2:
      return (
        <div className="flex flex-col items-center justify-around h-full py-1">
          {getIcon('w-5 h-5 sm:w-5.5 sm:h-5.5')}
          {getIcon('w-5 h-5 sm:w-5.5 sm:h-5.5')}
        </div>
      );
    case 3:
      return (
        <div className="flex flex-col items-center justify-around h-full py-0.5">
          {getIcon('w-4.5 h-4.5 sm:w-5 sm:h-5')}
          {getIcon('w-4.5 h-4.5 sm:w-5 sm:h-5')}
          {getIcon('w-4.5 h-4.5 sm:w-5 sm:h-5')}
        </div>
      );
    case 4:
      return (
        <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-4 sm:gap-y-5 items-center justify-items-center">
          {getIcon('w-4 h-4 sm:w-4.5 sm:h-4.5')}
          {getIcon('w-4 h-4 sm:w-4.5 sm:h-4.5')}
          {getIcon('w-4 h-4 sm:w-4.5 sm:h-4.5')}
          {getIcon('w-4 h-4 sm:w-4.5 sm:h-4.5')}
        </div>
      );
    case 5:
      return (
        <div className="relative w-full max-w-[56px] h-full max-h-[76px] flex items-center justify-center">
          <div className="absolute top-0 left-0">{getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}</div>
          <div className="absolute top-0 right-0">{getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}</div>
          <div className="relative z-10">{getIcon('w-4.5 h-4.5 sm:w-5 sm:h-5')}</div>
          <div className="absolute bottom-0 left-0">{getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}</div>
          <div className="absolute bottom-0 right-0">{getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}</div>
        </div>
      );
    case 6:
      return (
        <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-1.5 sm:gap-y-2 items-center justify-items-center">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>{getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}</div>
          ))}
        </div>
      );
    case 7:
      return (
        <div className="relative w-full max-w-[56px] h-full max-h-[80px] flex flex-col justify-between items-center py-0.5">
          <div className="flex justify-between w-full">
            {getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}
            {getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}
          </div>
          <div className="my-0.5">{getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}</div>
          <div className="flex justify-between w-full">
            {getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}
            {getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}
          </div>
          <div className="flex justify-between w-full">
            {getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}
            {getIcon('w-3.5 h-3.5 sm:w-4 sm:h-4')}
          </div>
        </div>
      );
    case 8:
      return (
        <div className="grid grid-cols-2 gap-x-2.5 sm:gap-x-3.5 gap-y-1 items-center justify-items-center">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>{getIcon('w-3 h-3 sm:w-3.5 sm:h-3.5')}</div>
          ))}
        </div>
      );
    case 9:
      return (
        <div className="relative w-full max-w-[56px] h-full max-h-[82px] flex items-center justify-center">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 w-full items-center justify-items-center">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>{getIcon('w-2.5 h-2.5 sm:w-3 sm:h-3')}</div>
            ))}
          </div>
          <div className="absolute z-10">{getIcon('w-3 h-3 sm:w-3.5 sm:h-3.5')}</div>
        </div>
      );
    case 10:
      return (
        <div className="grid grid-cols-3 gap-x-1 sm:gap-x-1.5 gap-y-0.5 items-center justify-items-center">
          {/* 4 left, 2 center, 4 right */}
          <div className="flex flex-col gap-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={`l-${i}`}>{getIcon('w-2.5 h-2.5 sm:w-3 sm:h-3')}</div>
            ))}
          </div>
          <div className="flex flex-col justify-around h-full py-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={`c-${i}`}>{getIcon('w-2.5 h-2.5 sm:w-3 sm:h-3')}</div>
            ))}
          </div>
          <div className="flex flex-col gap-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={`r-${i}`}>{getIcon('w-2.5 h-2.5 sm:w-3 sm:h-3')}</div>
            ))}
          </div>
        </div>
      );
    default:
      return getIcon();
  }
}

/**
 * Authentic layout for Bastos & Espadas (which feature traditional crossed arrangements on 3, 4, 5, etc.)
 */
function renderWeaponsPipGrid(suit: 'espadas' | 'bastos', value: number) {
  const isEspada = suit === 'espadas';

  if (value === 2) {
    return (
      <div className="flex justify-center gap-3 sm:gap-4 h-full items-center">
        <div className="h-full flex items-center justify-center">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="h-full flex items-center justify-center">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={true} />}
        </div>
      </div>
    );
  }

  if (value === 3) {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Crossed pair forming X */}
        <div className="absolute inset-0 flex items-center justify-center rotate-45 scale-90">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="absolute inset-0 flex items-center justify-center -rotate-45 scale-90">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={true} />}
        </div>
        {/* Center vertical */}
        <div className="relative z-10 scale-95">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
      </div>
    );
  }

  if (value === 4) {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Interlaced X swords/bastos matching poster */}
        <div className="absolute inset-0 flex items-center justify-center rotate-[35deg] scale-95">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="absolute inset-0 flex items-center justify-center -rotate-[35deg] scale-95">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={true} />}
        </div>
        <div className="absolute inset-0 flex items-center justify-center rotate-[145deg] scale-95">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="absolute inset-0 flex items-center justify-center -rotate-[145deg] scale-95">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={true} />}
        </div>
      </div>
    );
  }

  if (value === 5) {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        {/* 4 crossed + 1 horizontal in center */}
        <div className="absolute inset-0 flex items-center justify-center rotate-40 scale-85">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="absolute inset-0 flex items-center justify-center -rotate-40 scale-85">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={true} />}
        </div>
        <div className="absolute inset-0 flex items-center justify-center rotate-[140deg] scale-85">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="absolute inset-0 flex items-center justify-center -rotate-[140deg] scale-85">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={true} />}
        </div>
        {/* Center horizontal item */}
        <div className="relative z-10 rotate-90 scale-80">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
      </div>
    );
  }

  if (value === 6) {
    return (
      <div className="flex flex-col justify-between h-full w-full py-0.5">
        <div className="flex justify-center gap-2 sm:gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={`t-${i}`} className="scale-75 sm:scale-85">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 1} />}
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-2 sm:gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={`b-${i}`} className="scale-75 sm:scale-85">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 0} />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (value === 7) {
    return (
      <div className="flex flex-col justify-between h-full w-full py-0.5 items-center">
        <div className="flex justify-center gap-2 sm:gap-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={`t-${i}`} className="scale-70 sm:scale-75">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 1} />}
            </div>
          ))}
        </div>
        <div className="rotate-90 scale-65 -my-1.5">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="flex justify-center gap-2 sm:gap-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={`b-${i}`} className="scale-70 sm:scale-75">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 0} />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (value === 8) {
    return (
      <div className="flex flex-col justify-between h-full w-full py-0.5">
        <div className="flex justify-center gap-1.5 sm:gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`t-${i}`} className="scale-65 sm:scale-70">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 1} />}
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-1.5 sm:gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`b-${i}`} className="scale-65 sm:scale-70">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 0} />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (value === 9) {
    return (
      <div className="flex flex-col justify-between h-full w-full py-0.5 items-center">
        <div className="flex justify-center gap-1.5 sm:gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`t-${i}`} className="scale-60 sm:scale-65">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 1} />}
            </div>
          ))}
        </div>
        <div className="rotate-90 scale-55 -my-2">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="flex justify-center gap-1.5 sm:gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`b-${i}`} className="scale-60 sm:scale-65">
              {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 0} />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 10 (4 top vertical, 2 middle horizontal, 4 bottom vertical matching poster)
  return (
    <div className="flex flex-col justify-between h-full w-full py-0.5 items-center">
      <div className="flex justify-center gap-1 sm:gap-1.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={`t-${i}`} className="scale-[0.55] sm:scale-60">
            {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 1} />}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-0.5 -my-2">
        <div className="rotate-90 scale-[0.48]">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={false} />}
        </div>
        <div className="rotate-90 scale-[0.48]">
          {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={true} />}
        </div>
      </div>
      <div className="flex justify-center gap-1 sm:gap-1.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={`b-${i}`} className="scale-[0.55] sm:scale-60">
            {isEspada ? <VerticalSword /> : <VerticalBasto isGreen={i % 2 === 0} />}
          </div>
        ))}
      </div>
    </div>
  );
}

// Mini SVG components for swords and bastos in pip grids
const VerticalSword = () => (
  <svg viewBox="0 0 16 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-11 sm:w-4 sm:h-12">
    <path d="M8 2L9.5 32H6.5L8 2Z" fill="#e2e8f0" stroke="#334155" strokeWidth="0.8" />
    <path d="M2 32C4 31 6 32 8 32.5C10 32 12 31 14 32V34C11 33.5 9 34 8 34.5C7 34 5 33.5 2 34V32Z" fill="#f59e0b" stroke="#78350f" strokeWidth="0.6" />
    <rect x="7" y="34.5" width="2" height="7" fill="#78350f" />
    <circle cx="8" cy="43.5" r="2" fill="#f59e0b" stroke="#78350f" strokeWidth="0.6" />
  </svg>
);

const VerticalBasto: React.FC<{ isGreen?: boolean }> = ({ isGreen = false }) => (
  <svg viewBox="0 0 16 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-11 sm:w-4 sm:h-12">
    <path
      d="M7 3C5 5 5 9 6 13C4.5 15 5 18 6.5 21C5.5 24 6 27 7 30L7.5 44C7.5 45.5 8.5 46 8.5 46C8.5 46 9.5 45.5 9.5 44L10 30C11 27 11.5 24 10.5 21C12 18 12.5 15 11 13C12 9 12 5 10 3C9 2 8 2 7 3Z"
      fill={isGreen ? '#15803d' : '#ca8a04'}
      stroke={isGreen ? '#14532d' : '#451a03'}
      strokeWidth="0.8"
    />
    <circle cx="5" cy="12" r="1.5" fill={isGreen ? '#ca8a04' : '#22c55e'} stroke="#14532d" strokeWidth="0.5" />
    <circle cx="11.5" cy="20" r="1.5" fill={isGreen ? '#ca8a04' : '#22c55e'} stroke="#14532d" strokeWidth="0.5" />
    <circle cx="5" cy="28" r="1.2" fill={isGreen ? '#854d0e' : '#16a34a'} stroke="#14532d" strokeWidth="0.5" />
  </svg>
);
