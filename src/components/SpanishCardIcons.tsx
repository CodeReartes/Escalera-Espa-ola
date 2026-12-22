import React from 'react';
import { Suit } from '../types';

/**
 * Authentic SVG Illustrations for the 50-Card Spanish Deck (Baraja Española):
 * Matching the traditional 48 cards + 2 Comodines reference poster:
 * - OROS: Crowned Gold Medallion, Radiant Gold Coins with royal busts
 * - BASTOS: Giant Knobby Olive Cudgel with green leaves, crossed cudgels
 * - ESPADAS: Straight Toledo Rapier with Laurel Wreath, crossed blades
 * - COPAS: Grand Enamelled Covered Chalice, Ruby/Gold Goblets
 * - CABALLO (11): Knight on Andalusian steed holding suit item
 * - REY (12): Crowned King in royal mantle holding suit item
 * - COMODINES:
 *     Joker 1: Dancing Blue & Red Jester with bell cap
 *     Joker 2: Standing Green & Red Jester holding golden marotte scepter
 */

// 1. Core Suit Icons
export const SuitIconOros: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <radialGradient id="oros-radial" cx="45%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="40%" stopColor="#f59e0b" />
        <stop offset="85%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#78350f" />
      </radialGradient>
      <linearGradient id="oros-border-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#451a03" />
      </linearGradient>
    </defs>
    {/* Coin Rim with rope/bead border */}
    <circle cx="24" cy="24" r="22" fill="url(#oros-border-grad)" stroke="#78350f" strokeWidth="1.2" />
    <circle cx="24" cy="24" r="19" fill="url(#oros-radial)" stroke="#fef08a" strokeWidth="0.8" />
    {/* Beaded rim dots */}
    <circle cx="24" cy="6" r="1.1" fill="#78350f" />
    <circle cx="24" cy="42" r="1.1" fill="#78350f" />
    <circle cx="6" cy="24" r="1.1" fill="#78350f" />
    <circle cx="42" cy="24" r="1.1" fill="#78350f" />
    <circle cx="11.3" cy="11.3" r="1.1" fill="#78350f" />
    <circle cx="36.7" cy="11.3" r="1.1" fill="#78350f" />
    <circle cx="11.3" cy="36.7" r="1.1" fill="#78350f" />
    <circle cx="36.7" cy="36.7" r="1.1" fill="#78350f" />
    {/* Inner Sunburst Rays */}
    <circle cx="24" cy="24" r="13" fill="#f59e0b" stroke="#92400e" strokeWidth="0.8" />
    <path
      d="M24 12L25.5 18L31 15L28 20.5L34 22L29 25.5L33 29.5L27 30L28 36L24 32L20 36L21 30L15 29.5L19 25.5L14 22L20 20.5L17 15L22.5 18Z"
      fill="#fef08a"
      stroke="#b45309"
      strokeWidth="0.5"
    />
    {/* Royal Sovereign Face Profile */}
    <circle cx="24" cy="24" r="5" fill="#fde047" stroke="#78350f" strokeWidth="0.8" />
    <path d="M22 22.5C22.5 21.5 24 21.5 25.5 22.5" stroke="#78350f" strokeWidth="0.8" strokeLinecap="round" />
    <circle cx="23" cy="23.5" r="0.6" fill="#78350f" />
    <circle cx="25.5" cy="23.5" r="0.6" fill="#78350f" />
    <path d="M23 25.5C23.5 26.5 24.8 26.5 25.5 25.5" stroke="#78350f" strokeWidth="0.8" strokeLinecap="round" />
  </svg>
);

export const SuitIconCopas: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="copas-cup-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="35%" stopColor="#f59e0b" />
        <stop offset="75%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#78350f" />
      </linearGradient>
      <linearGradient id="copas-ruby-glow" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ef4444" />
        <stop offset="50%" stopColor="#dc2626" />
        <stop offset="100%" stopColor="#7f1d1d" />
      </linearGradient>
    </defs>
    {/* Ornate Lid */}
    <ellipse cx="24" cy="11" rx="14" ry="4" fill="url(#copas-cup-gold)" stroke="#78350f" strokeWidth="1" />
    <ellipse cx="24" cy="10" rx="12" ry="2.5" fill="#fef08a" opacity="0.8" />
    {/* Cup Bowl */}
    <path
      d="M10 11.5C10 22.5 15.5 27.5 21.5 29V36H16.5C14.5 36 13.5 37 13.5 39V42H34.5V39C34.5 37 33.5 36 31.5 36H26.5V29C32.5 27.5 38 22.5 38 11.5"
      fill="url(#copas-cup-gold)"
      stroke="#78350f"
      strokeWidth="1.2"
    />
    {/* Ruby Oval Emblem */}
    <ellipse cx="24" cy="19.5" rx="5" ry="6" fill="url(#copas-ruby-glow)" stroke="#fef08a" strokeWidth="1" />
    <ellipse cx="23" cy="18" rx="2" ry="2.5" fill="#fca5a5" opacity="0.7" />
    {/* Pedestal Base */}
    <path d="M14 41C14 40 18 39 24 39C30 39 34 40 34 41L35 43H13L14 41Z" fill="#d97706" stroke="#78350f" strokeWidth="1" />
    <ellipse cx="24" cy="43" rx="11" ry="2" fill="url(#copas-cup-gold)" stroke="#78350f" strokeWidth="0.8" />
  </svg>
);

export const SuitIconEspadas: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="blade-steel" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#94a3b8" />
        <stop offset="45%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>
      <linearGradient id="guard-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#78350f" />
      </linearGradient>
    </defs>
    {/* Toledo Blade */}
    <path d="M24 3L26.5 28H21.5L24 3Z" fill="url(#blade-steel)" stroke="#334155" strokeWidth="0.8" />
    <line x1="24" y1="5" x2="24" y2="27" stroke="#475569" strokeWidth="0.8" />
    {/* Swept Crossguard (Gavilanes) */}
    <path
      d="M10 27C14 26 18 27.5 24 28C30 27.5 34 26 38 27C39 27.5 39 29.5 37 30C32 31 28 29.5 24 29.5C20 29.5 16 31 11 30C9 29.5 9 27.5 10 27Z"
      fill="url(#guard-gold)"
      stroke="#78350f"
      strokeWidth="1"
    />
    <ellipse cx="24" cy="28.5" rx="5" ry="2.5" fill="#fef08a" stroke="#92400e" strokeWidth="0.8" />
    {/* Grip */}
    <rect x="22.5" y="29.5" width="3" height="9" rx="0.5" fill="#78350f" stroke="#451a03" strokeWidth="0.6" />
    <line x1="22.5" y1="31.5" x2="25.5" y2="31.5" stroke="#fde047" strokeWidth="0.6" />
    <line x1="22.5" y1="34" x2="25.5" y2="34" stroke="#fde047" strokeWidth="0.6" />
    <line x1="22.5" y1="36.5" x2="25.5" y2="36.5" stroke="#fde047" strokeWidth="0.6" />
    {/* Pommel */}
    <circle cx="24" cy="40.5" r="2.5" fill="url(#guard-gold)" stroke="#78350f" strokeWidth="0.8" />
  </svg>
);

export const SuitIconBastos: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="basto-wood" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#a16207" />
        <stop offset="35%" stopColor="#ca8a04" />
        <stop offset="70%" stopColor="#854d0e" />
        <stop offset="100%" stopColor="#543106" />
      </linearGradient>
    </defs>
    {/* Knotted Cudgel */}
    <path
      d="M21 4C18 7 17 11 18.5 15C16.5 17 17.5 20 19 23C18 25 18.5 28 20 30L21 42C21 43.5 23 44.5 24 44.5C25 44.5 27 43.5 27 42L28 30C29.5 28 30 25 29 23C30.5 20 31.5 17 29.5 15C31 11 30 7 27 4C25 3 23 3 21 4Z"
      fill="url(#basto-wood)"
      stroke="#451a03"
      strokeWidth="1.2"
    />
    {/* Knots */}
    <ellipse cx="23" cy="12" rx="2" ry="1.2" fill="#451a03" opacity="0.6" />
    <ellipse cx="26" cy="18" rx="2" ry="1.2" fill="#451a03" opacity="0.6" />
    <ellipse cx="23.5" cy="26" rx="1.8" ry="1" fill="#451a03" opacity="0.6" />
    {/* Green Sprouting Leaves */}
    <path d="M17 14C12 13 11 9 11 9C11 9 15 9.5 17.5 12" fill="#22c55e" stroke="#14532d" strokeWidth="0.8" />
    <path d="M31 19C36 18 37 14 37 14C37 14 33 14.5 30.5 17" fill="#22c55e" stroke="#14532d" strokeWidth="0.8" />
    <path d="M18 28C14 28 13 25 13 25C13 25 16 25 18.5 27" fill="#16a34a" stroke="#14532d" strokeWidth="0.7" />
  </svg>
);

export const SuitIconComodin: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="joker-purple-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="50%" stopColor="#9333ea" />
        <stop offset="100%" stopColor="#581c87" />
      </linearGradient>
    </defs>
    {/* Left & Right horns of Jester Cap */}
    <path d="M14 24C10 14 6 12 5 13C6 19 12 23 15 25Z" fill="url(#joker-purple-grad)" stroke="#581c87" strokeWidth="0.8" />
    <circle cx="5" cy="13" r="2" fill="#facc15" stroke="#854d0e" strokeWidth="0.8" />
    <path d="M34 24C38 14 42 12 43 13C42 19 36 23 33 25Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
    <circle cx="43" cy="13" r="2" fill="#facc15" stroke="#854d0e" strokeWidth="0.8" />
    {/* Center horn */}
    <path d="M20 23C22 10 24 7 24 7C24 7 26 10 28 23Z" fill="url(#joker-purple-grad)" stroke="#581c87" strokeWidth="0.8" />
    <circle cx="24" cy="7" r="2.5" fill="#facc15" stroke="#854d0e" strokeWidth="0.8" />
    {/* Face */}
    <circle cx="24" cy="28" r="8" fill="#fef3c7" stroke="#854d0e" strokeWidth="1" />
    {/* Eye Mask */}
    <path d="M18 26C19 25 21 25 23 27C25 25 27 25 30 26C29 28 27 28 24 28C21 28 19 28 18 26Z" fill="#3b82f6" />
    <circle cx="20.5" cy="26.5" r="0.8" fill="#1e1b4b" />
    <circle cx="27.5" cy="26.5" r="0.8" fill="#1e1b4b" />
    <path d="M21 31C22.5 33 25.5 33 27 31" stroke="#991b1b" strokeWidth="1" strokeLinecap="round" />
    {/* Collar Ruff */}
    <path d="M16 36L19 33L22 36L24 33L26 36L29 33L32 36L24 41L16 36Z" fill="#facc15" stroke="#854d0e" strokeWidth="0.8" />
  </svg>
);

// 2. THE 1 OF OROS: Grand Medallion with Crown and Portrait ("NAIPE")
export const AsDeOrosMedallion: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Royal Crown on Top of Medallion */}
    <path
      d="M22 17L24 10L28.5 13.5L32 7L35.5 13.5L40 10L42 17H22Z"
      fill="url(#crown-gold)"
      stroke="#78350f"
      strokeWidth="1.2"
    />
    <circle cx="32" cy="7" r="1.5" fill="#ef4444" />
    <circle cx="24" cy="10" r="1.2" fill="#3b82f6" />
    <circle cx="40" cy="10" r="1.2" fill="#3b82f6" />
    <rect x="23" y="15" width="18" height="2" fill="#dc2626" />
    
    {/* Outer Medallion Border with Pearls */}
    <circle cx="32" cy="35" r="22" fill="#f59e0b" stroke="#78350f" strokeWidth="1.5" />
    <circle cx="32" cy="35" r="20" fill="#fef08a" stroke="#b45309" strokeWidth="1" strokeDasharray="3 2" />
    <circle cx="32" cy="35" r="17" fill="#b91c1c" stroke="#78350f" strokeWidth="1" />
    <circle cx="32" cy="35" r="14" fill="#fde047" stroke="#92400e" strokeWidth="1" />

    {/* Monarch Bust Profile Facing Left */}
    <path
      d="M26 38C26 34 28 31 32 31C35 31 37 33 37 36L38 41C35 43 29 43 26 41V38Z"
      fill="#dc2626"
      stroke="#78350f"
      strokeWidth="0.8"
    />
    <circle cx="32" cy="27" r="4.5" fill="#fed7aa" stroke="#9a3412" strokeWidth="0.8" />
    {/* Crown on head */}
    <path d="M28 25L30 22L32 24L34 22L36 25H28Z" fill="#f59e0b" stroke="#78350f" strokeWidth="0.6" />
    {/* Profile nose & eye */}
    <circle cx="30.5" cy="26.5" r="0.6" fill="#451a03" />
    <path d="M28 27.5C28.8 28 29.5 28 30 27.5" stroke="#78350f" strokeWidth="0.6" />
    {/* Royal Collar */}
    <path d="M29 32C31 34 33 34 35 32" stroke="#fef08a" strokeWidth="1" fill="none" />

    {/* Bottom Ribbon "NAIPE" */}
    <path d="M20 54H44L41 59H23L20 54Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
    <text x="32" y="58" textAnchor="middle" fontSize="5.5" fontWeight="900" fontFamily="serif" fill="#fef08a" letterSpacing="0.8">
      NAIPE
    </text>

    <defs>
      <linearGradient id="crown-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#92400e" />
      </linearGradient>
    </defs>
  </svg>
);

// 3. THE 1 OF ESPADAS: Toledo Rapier with Laurel Wreath
export const AsDeEspadasLaurel: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Left Laurel Branch */}
    <path
      d="M19 46C15 37 15 23 23 15C21 19 21 27 25 33"
      stroke="#15803d"
      strokeWidth="1.5"
      fill="none"
      strokeLinecap="round"
    />
    <ellipse cx="17" cy="38" rx="2.5" ry="4" transform="rotate(-30 17 38)" fill="#22c55e" stroke="#14532d" strokeWidth="0.6" />
    <ellipse cx="16" cy="29" rx="2.5" ry="4" transform="rotate(-15 16 29)" fill="#22c55e" stroke="#14532d" strokeWidth="0.6" />
    <ellipse cx="18" cy="20" rx="2.5" ry="4" transform="rotate(10 18 20)" fill="#22c55e" stroke="#14532d" strokeWidth="0.6" />
    <ellipse cx="23" cy="14" rx="2.5" ry="3.5" transform="rotate(35 23 14)" fill="#16a34a" stroke="#14532d" strokeWidth="0.6" />

    {/* Right Laurel Branch */}
    <path
      d="M45 46C49 37 49 23 41 15C43 19 43 27 39 33"
      stroke="#15803d"
      strokeWidth="1.5"
      fill="none"
      strokeLinecap="round"
    />
    <ellipse cx="47" cy="38" rx="2.5" ry="4" transform="rotate(30 47 38)" fill="#22c55e" stroke="#14532d" strokeWidth="0.6" />
    <ellipse cx="48" cy="29" rx="2.5" ry="4" transform="rotate(15 48 29)" fill="#22c55e" stroke="#14532d" strokeWidth="0.6" />
    <ellipse cx="46" cy="20" rx="2.5" ry="4" transform="rotate(-10 46 20)" fill="#22c55e" stroke="#14532d" strokeWidth="0.6" />
    <ellipse cx="41" cy="14" rx="2.5" ry="3.5" transform="rotate(-35 41 14)" fill="#16a34a" stroke="#14532d" strokeWidth="0.6" />

    {/* Ribbon Knot at Bottom */}
    <path d="M27 48C30 50 34 50 37 48L39 55L32 52L25 55L27 48Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
    <circle cx="32" cy="49" r="2" fill="#facc15" stroke="#78350f" strokeWidth="0.6" />

    {/* Toledo Blade */}
    <path d="M32 6L35 40H29L32 6Z" fill="#f8fafc" stroke="#334155" strokeWidth="1" />
    <line x1="32" y1="9" x2="32" y2="39" stroke="#475569" strokeWidth="1" />
    {/* Crossguard */}
    <path d="M19 40C24 38 28 40 32 40.5C36 40 40 38 45 40L44 43C39 42 36 42 32 42.5C28 42 25 42 20 43L19 40Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
    {/* Grip & Pommel */}
    <rect x="30.5" y="42.5" width="3" height="10" rx="0.5" fill="#78350f" stroke="#451a03" strokeWidth="0.6" />
    <circle cx="32" cy="54" r="2.8" fill="#f59e0b" stroke="#78350f" strokeWidth="0.8" />
  </svg>
);

// 4. THE 1 OF BASTOS: Giant Knobby Cudgel with Sprouting Leaves
export const AsDeBastosGiant: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Giant Diagonal Cudgel */}
    <path
      d="M20 10C24 6 30 7 34 11C38 15 37 20 35 25C33 29 35 34 38 38L47 50C48.5 52 47.5 55 45 57C42.5 59 39.5 58 38 55L29 44C25 41 20 43 16 41C11 39 10 33 14 29C17 25 16 19 14 15C13 13 16 11 20 10Z"
      fill="#a16207"
      stroke="#451a03"
      strokeWidth="1.5"
    />
    {/* Wooden Bark Grain & Knots */}
    <ellipse cx="25" cy="17" rx="3.5" ry="2" transform="rotate(-30 25 17)" fill="#451a03" opacity="0.6" />
    <ellipse cx="30" cy="27" rx="3" ry="1.8" transform="rotate(20 30 27)" fill="#451a03" opacity="0.6" />
    <ellipse cx="23" cy="35" rx="3" ry="1.8" transform="rotate(-15 23 35)" fill="#451a03" opacity="0.6" />
    <ellipse cx="37" cy="46" rx="2.5" ry="1.5" transform="rotate(45 37 46)" fill="#451a03" opacity="0.6" />

    {/* Sprouting Green Leaves */}
    <path d="M14 15C8 14 7 9 7 9C7 9 12 10 14 13" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
    <path d="M35 12C41 10 43 6 43 6C43 6 39 8 36 10" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
    <path d="M37 26C43 25 46 20 46 20C46 20 41 21 38 24" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
    <path d="M13 36C8 38 6 43 6 43C6 43 10 41 13 38" fill="#16a34a" stroke="#14532d" strokeWidth="1" />
    <path d="M29 45C26 51 22 54 22 54C22 54 26 49 28 44" fill="#16a34a" stroke="#14532d" strokeWidth="1" />

    {/* Red/Green Ornamental Ribbons / Ties */}
    <path d="M31 38C34 40 37 43 38 45" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M28 35C31 37 34 40 35 42" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// 5. THE 1 OF COPAS: Grand Enamelled Covered Chalice
export const AsDeCopasGrand: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Chalice Finial / Top Knob */}
    <circle cx="32" cy="7" r="2.5" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
    <ellipse cx="32" cy="11" rx="6" ry="2" fill="#d97706" stroke="#78350f" strokeWidth="0.8" />

    {/* High Domed Lid with Gadrooning */}
    <path d="M16 19C16 13 22 11 32 11C42 11 48 13 48 19H16Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
    <ellipse cx="32" cy="19" rx="16" ry="3.5" fill="#fef08a" stroke="#78350f" strokeWidth="1" />

    {/* Main Chalice Body */}
    <path
      d="M16 19C16 33 22 38 29 40V48H22C20 48 19 49 19 51V55H45V51C45 49 44 48 42 48H35V40C42 38 48 33 48 19"
      fill="#f59e0b"
      stroke="#78350f"
      strokeWidth="1.5"
    />
    {/* Enamelled Central Mosaic Pattern */}
    <path d="M20 23H44L40 34H24L20 23Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
    {/* Turquoise & Emerald Diamonds */}
    <polygon points="32,24 35,28 32,32 29,28" fill="#38bdf8" stroke="#0369a1" strokeWidth="0.8" />
    <polygon points="25,25 27,28 25,31 23,28" fill="#22c55e" stroke="#15803d" strokeWidth="0.6" />
    <polygon points="39,25 41,28 39,31 37,28" fill="#22c55e" stroke="#15803d" strokeWidth="0.6" />

    {/* Sculpted Stem & Base */}
    <circle cx="32" cy="44" r="3.5" fill="#fef08a" stroke="#78350f" strokeWidth="0.8" />
    <path d="M20 54C20 52 25 51 32 51C39 51 44 52 44 54L45 57H19L20 54Z" fill="#d97706" stroke="#78350f" strokeWidth="1.2" />
    <ellipse cx="32" cy="57" rx="14" ry="2.5" fill="#fef08a" stroke="#78350f" strokeWidth="1" />
  </svg>
);

// 6. CABALLO (11): Knight on Rearing Andalusian Steed Holding Suit Item
export const CaballoIllustration: React.FC<{ suit: Suit; className?: string }> = ({ suit, className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Rearing Steed (Caballo Andaluz) */}
    <path
      d="M18 56C18 46 21 40 25 36C22 30 20 22 25 15C27 12 31 10 36 9C39 9 43 11 45 15C47 18 47 22 43 26C48 30 50 38 50 56H18Z"
      fill="#f8fafc"
      stroke="#475569"
      strokeWidth="1.4"
    />
    {/* Steed Head & Mane */}
    <path d="M31 10C31 7 35 6 38 7C42 8 49 12 50 16C51 20 48 22 45 22C41 22 39 19 35 19L31 10Z" fill="#f1f5f9" stroke="#334155" strokeWidth="1.2" />
    <path d="M29 9C27 14 25 20 26 28" stroke="#ca8a04" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="44" cy="15" r="1.3" fill="#0f172a" />
    {/* Bridle & Reins */}
    <line x1="45" cy1="21" x2="38" cy2="15" stroke="#f59e0b" strokeWidth="1.2" />
    <line x1="38" cy1="15" x2="32" y2="26" stroke="#f59e0b" strokeWidth="1.2" />

    {/* Saddle Cloth (Gualdrapa) */}
    <path d="M26 39C28 35 41 35 43 39L45 50C39 52 30 52 24 50L26 39Z" fill="#15803d" stroke="#14532d" strokeWidth="1.2" />
    <circle cx="34" cy="44" r="2.2" fill="#facc15" stroke="#a16207" strokeWidth="0.8" />

    {/* Knight (Jinete Español) */}
    {/* Body & Cape */}
    <path d="M30 33C30 25 35 22 40 25C44 28 42 33 42 35L30 35V33Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" />
    {/* Red Cape */}
    <path d="M26 30C23 35 22 42 24 47C26 43 27 36 28 32L26 30Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
    {/* Head & Hat */}
    <ellipse cx="37" cy="22" rx="4" ry="4.5" fill="#fed7aa" stroke="#9a3412" strokeWidth="0.8" />
    {/* Feathered Hat */}
    <path d="M32 19C33 16 37 14 42 16C44 17 45 19 44 21C42 22 36 22 32 21Z" fill="#f59e0b" stroke="#78350f" strokeWidth="0.8" />
    <path d="M42 16C45 12 49 11 51 10C51 14 48 16 45 18" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />

    {/* Knight Hand holding the specific Suit Item */}
    {suit === 'oros' && (
      <g transform="translate(42, 23)">
        <circle cx="6" cy="6" r="6" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
        <circle cx="6" cy="6" r="4" fill="#fef08a" stroke="#b45309" strokeWidth="0.6" />
      </g>
    )}
    {suit === 'bastos' && (
      <g transform="translate(39, 10)">
        <line x1="2" y1="2" x2="10" y2="24" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
        <circle cx="3" cy="4" r="1.5" fill="#22c55e" />
        <circle cx="8" cy="18" r="1.5" fill="#22c55e" />
      </g>
    )}
    {suit === 'espadas' && (
      <g transform="translate(42, 6)">
        <line x1="2" y1="2" x2="4" y2="26" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
        <line x1="0" y1="22" x2="8" y2="22" stroke="#f59e0b" strokeWidth="1.5" />
      </g>
    )}
    {suit === 'copas' && (
      <g transform="translate(44, 21)">
        <path d="M1 2C1 7 4 9 7 9V14H4V16H10V14H7V9C10 9 13 7 13 2H1Z" fill="#f59e0b" stroke="#78350f" strokeWidth="0.8" />
      </g>
    )}
  </svg>
);

// 7. REY (12): Standing Crowned Monarch with Royal Robe Holding Suit Item
export const ReyIllustration: React.FC<{ suit: Suit; className?: string }> = ({ suit, className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Royal Cloak */}
    <path d="M14 60C14 36 20 25 32 25C44 25 50 36 50 60Z" fill="#b91c1c" stroke="#450a0a" strokeWidth="1.4" />
    {/* White Ermine Collar with Black Tuft Dots */}
    <path d="M22 28C26 33 32 34 36 33C40 32 44 28 44 28L47 42C41 45 32 45 25 43L22 28Z" fill="#f8fafc" stroke="#334155" strokeWidth="1" />
    <circle cx="28" cy="37" r="0.9" fill="#0f172a" />
    <circle cx="34" cy="38" r="0.9" fill="#0f172a" />
    <circle cx="40" cy="36" r="0.9" fill="#0f172a" />

    {/* Blue Inner Tunic */}
    <path d="M27 43C30 52 32 58 32 60C32 58 34 52 37 43Z" fill="#2563eb" />
    <line x1="32" y1="43" x2="32" y2="60" stroke="#facc15" strokeWidth="1" />

    {/* King Head & Royal Crown */}
    <ellipse cx="32" cy="20" rx="6.5" ry="7" fill="#fed7aa" stroke="#9a3412" strokeWidth="0.9" />
    {/* Full Crown */}
    <path
      d="M23 15L25 7L29 11L32 5L35 11L39 7L41 15H23Z"
      fill="#f59e0b"
      stroke="#78350f"
      strokeWidth="1.2"
    />
    <circle cx="32" cy="5" r="1.5" fill="#ef4444" />
    <circle cx="25" cy="7" r="1.2" fill="#3b82f6" />
    <circle cx="39" cy="7" r="1.2" fill="#3b82f6" />

    {/* Gray/White Royal Beard & Mustache */}
    <path d="M26 22C28 26 36 26 38 22C38 27 36 31 32 31C28 31 26 27 26 22Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.8" />
    <circle cx="29.5" cy="19.5" r="0.8" fill="#0f172a" />
    <circle cx="34.5" cy="19.5" r="0.8" fill="#0f172a" />

    {/* King Hand Raised Holding the specific Suit Item */}
    {suit === 'oros' && (
      <g transform="translate(43, 23)">
        <circle cx="7" cy="7" r="7" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
        <circle cx="7" cy="7" r="4.5" fill="#fef08a" stroke="#b45309" strokeWidth="0.6" />
      </g>
    )}
    {suit === 'bastos' && (
      <g transform="translate(42, 14)">
        <line x1="4" y1="4" x2="8" y2="44" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="3" cy="10" r="1.8" fill="#22c55e" />
        <circle cx="7" cy="24" r="1.8" fill="#22c55e" />
      </g>
    )}
    {suit === 'espadas' && (
      <g transform="translate(44, 8)">
        <line x1="3" y1="2" x2="4" y2="38" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="0" y1="34" x2="8" y2="34" stroke="#f59e0b" strokeWidth="2" />
        <circle cx="4" cy="39" r="2" fill="#f59e0b" stroke="#78350f" strokeWidth="0.8" />
      </g>
    )}
    {suit === 'copas' && (
      <g transform="translate(43, 22)">
        <path d="M1 2C1 8 4 10 7 10V15H4V18H11V15H8V10C11 10 14 8 14 2H1Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
        <ellipse cx="7.5" cy="2" rx="6.5" ry="1.8" fill="#fef08a" stroke="#78350f" strokeWidth="0.8" />
      </g>
    )}
  </svg>
);

// 8. COMODÍN 1: Dancing Red & Blue Jester / Arlequín
export const Comodin1Illustration: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Three-pointed Jester Bell Cap */}
    <path d="M22 21C16 12 9 11 8 13C8 18 15 21 21 24Z" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1" />
    <circle cx="8" cy="13" r="2.2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
    
    <path d="M42 21C48 12 55 11 56 13C56 18 49 21 43 24Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
    <circle cx="56" cy="13" r="2.2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />

    <path d="M27 20C30 9 32 6 32 6C32 6 34 9 37 20Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
    <circle cx="32" cy="6" r="2.5" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />

    {/* Jester Face */}
    <circle cx="32" cy="24" r="7.5" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
    {/* Blue Domino Mask */}
    <path d="M26 22C27 21 29 21 31 23C33 21 35 21 38 22C37 24 35 24 32 24C29 24 27 24 26 22Z" fill="#2563eb" />
    <circle cx="28.5" cy="22.5" r="0.9" fill="#ffffff" />
    <circle cx="35.5" cy="22.5" r="0.9" fill="#ffffff" />
    <path d="M29 27C30.5 29 33.5 29 35 27" stroke="#991b1b" strokeWidth="1.2" strokeLinecap="round" />

    {/* Collar Ruff */}
    <path d="M22 31L26 28L30 31L32 28L34 31L38 28L42 31L32 35L22 31Z" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />

    {/* Dancing Torso & Limbs */}
    {/* Left Arm Raised */}
    <path d="M24 33C18 27 15 24 13 25C11 26 13 30 19 36L24 33Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="0.8" />
    {/* Right Arm Outstretched with String/Scepter */}
    <path d="M40 33C46 27 50 25 52 27C53 29 50 32 44 37L40 33Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />

    {/* Tunic Split in Half: Blue on Left, Red on Right */}
    <path d="M24 34H32V44L24 43V34Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="0.8" />
    <path d="M32 34H40V43L32 44V34Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />

    {/* Dancing Legs: One Bent, One Kicking */}
    {/* Left Leg Supporting */}
    <path d="M26 43L24 53L28 55L29 44L26 43Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
    {/* Pointed Left Shoe */}
    <path d="M24 53C20 54 18 56 16 57C17 58 22 57 28 55" fill="#2563eb" stroke="#1e3a8a" strokeWidth="0.8" />

    {/* Right Leg Kicking in Mid-air */}
    <path d="M36 43L44 48L47 45L39 42L36 43Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="0.8" />
    {/* Pointed Right Shoe with Bell */}
    <path d="M44 48C48 51 51 53 53 53C53 52 49 48 47 45" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
    <circle cx="53" cy="53" r="1.5" fill="#facc15" />
  </svg>
);

// 9. COMODÍN 2: Standing Green & Red Jester with Golden Marotte Scepter
export const Comodin2Illustration: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Three-pointed Jester Bell Cap: Green and Red */}
    <path d="M22 21C16 12 9 11 8 13C8 18 15 21 21 24Z" fill="#15803d" stroke="#14532d" strokeWidth="1" />
    <circle cx="8" cy="13" r="2.2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
    
    <path d="M42 21C48 12 55 11 56 13C56 18 49 21 43 24Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
    <circle cx="56" cy="13" r="2.2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />

    <path d="M27 20C30 9 32 6 32 6C32 6 34 9 37 20Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
    <circle cx="32" cy="6" r="2.5" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />

    {/* Jester Face */}
    <circle cx="32" cy="24" r="7.5" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
    {/* Green Domino Mask */}
    <path d="M26 22C27 21 29 21 31 23C33 21 35 21 38 22C37 24 35 24 32 24C29 24 27 24 26 22Z" fill="#15803d" />
    <circle cx="28.5" cy="22.5" r="0.9" fill="#ffffff" />
    <circle cx="35.5" cy="22.5" r="0.9" fill="#ffffff" />
    <path d="M29 27C30.5 29 33.5 29 35 27" stroke="#991b1b" strokeWidth="1.2" strokeLinecap="round" />

    {/* Golden Collar Ruff */}
    <path d="M22 31L26 28L30 31L32 28L34 31L38 28L42 31L32 35L22 31Z" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />

    {/* Golden Marotte Scepter in Left Hand */}
    <g transform="translate(13, 17)">
      <line x1="8" y1="8" x2="12" y2="28" stroke="#ca8a04" strokeWidth="2" strokeLinecap="round" />
      <circle cx="7" cy="7" r="4.5" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
      <path d="M4 6L5 3L7 5L9 3L10 6H4Z" fill="#dc2626" />
    </g>

    {/* Standing Green and Red Quartered Tunic */}
    <path d="M24 34H32V45L24 44V34Z" fill="#15803d" stroke="#14532d" strokeWidth="0.8" />
    <path d="M32 34H40V44L32 45V34Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />

    {/* Standing Legs with Pointed Shoes */}
    <path d="M26 44L24 55L29 55L31 45L26 44Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
    <path d="M24 55C19 56 17 58 15 58C16 59 22 58 29 55" fill="#15803d" stroke="#14532d" strokeWidth="0.8" />

    <path d="M33 45L35 55L40 55L38 44L33 45Z" fill="#15803d" stroke="#14532d" strokeWidth="0.8" />
    <path d="M40 55C45 56 47 58 49 58C48 59 42 58 35 55" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
  </svg>
);
