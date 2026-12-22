import React, { useState } from 'react';
import { X, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { SpanishCard } from './SpanishCard';
import { Card } from '../types';
import { AudioManager } from '../utils/AudioManager';
import { useIsCompactLandscape } from '../hooks/useIsCompactLandscape';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TutorialStep {
  title: string;
  subtitle: string;
  description: string;
  cardsExample?: Card[];
  notes?: string;
}

const DEFAULT_OVERVIEW_CARDS: Card[] = [
  { id: 't_o1', suit: 'oros', value: 1, isJoker: false },
  { id: 't_o2', suit: 'copas', value: 12, isJoker: false },
  { id: 't_o3', suit: 'espadas', value: 7, isJoker: false },
  { id: 't_o4', suit: 'bastos', value: 10, isJoker: false },
  { id: 't_o5', suit: 'copas', value: 10, isJoker: false },
];

const SAMPLE_HAND_CARDS: Card[] = [
  { id: 't_h1', suit: 'oros', value: 3, isJoker: false },
  { id: 't_h2', suit: 'copas', value: 7, isJoker: false },
  { id: 't_h3', suit: 'espadas', value: 11, isJoker: false },
  { id: 't_h4', suit: 'bastos', value: 1, isJoker: false },
  { id: 't_h5', suit: 'comodin', value: 0, isJoker: true },
];

const SAMPLE_JUEGO_CARDS: Card[] = [
  { id: 't_j1', suit: 'oros', value: 12, isJoker: false },
  { id: 't_j2', suit: 'copas', value: 12, isJoker: false },
  { id: 't_j3', suit: 'espadas', value: 12, isJoker: false },
  { id: 't_j4', suit: 'comodin', value: 0, isJoker: true },
];

const SAMPLE_ESCALERA_CARDS: Card[] = [
  { id: 't_e1', suit: 'oros', value: 1, isJoker: false },
  { id: 't_e2', suit: 'oros', value: 2, isJoker: false },
  { id: 't_e3', suit: 'oros', value: 3, isJoker: false },
  { id: 't_e4', suit: 'oros', value: 4, isJoker: false },
];

const SAMPLE_COMBINE_CARDS: Card[] = [
  { id: 't_c1', suit: 'copas', value: 4, isJoker: false },
  { id: 't_c2', suit: 'copas', value: 5, isJoker: false },
  { id: 't_c3', suit: 'copas', value: 6, isJoker: false },
  { id: 't_c4', suit: 'copas', value: 7, isJoker: false },
];

const SAMPLE_POINTS_CARDS: Card[] = [
  { id: 't_p1', suit: 'bastos', value: 1, isJoker: false },
  { id: 't_p2', suit: 'copas', value: 2, isJoker: false },
  { id: 't_p3', suit: 'espadas', value: 3, isJoker: false },
  { id: 't_p4', suit: 'oros', value: 4, isJoker: false },
];

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    subtitle: 'Componentes',
    title: 'Mazo de 50 cartas españolas',
    description:
      'Se juega con 4 palos tradicionales (Oros, Copas, Espadas y Bastos) del 1 al 12 más 2 comodines.',
    cardsExample: DEFAULT_OVERVIEW_CARDS,
    notes: '48 naipes de palo + 2 comodines.',
  },
  {
    subtitle: 'Inicio de ronda',
    title: 'Reparto y mano inicial',
    description:
      'Al comenzar cada una de las 9 rondas, cada jugador recibe 12 cartas. Las del rival quedan ocultas.',
    cardsExample: SAMPLE_HAND_CARDS,
    notes: 'La primera carta del resto abre el pozo de descarte.',
  },
  {
    subtitle: 'Fase 1',
    title: 'Robar carta',
    description:
      'En cada turno debés robar 1 carta: del mazo (boca abajo) o la última descubierta del descarte si te sirve.',
    cardsExample: DEFAULT_OVERVIEW_CARDS.slice(0, 3),
    notes: 'Si el mazo llega a 0 cartas, la ronda termina.',
  },
  {
    subtitle: 'Combinación',
    title: 'Juego (J)',
    description:
      'Cartas del mismo número y distintos palos. Mínimo 3 y máximo 5 cartas. El comodín reemplaza cualquier palo.',
    cardsExample: SAMPLE_JUEGO_CARDS,
    notes: 'Podés reemplazar el comodín por la carta natural.',
  },
  {
    subtitle: 'Combinación',
    title: 'Escalera (E)',
    description:
      'Al menos 4 cartas consecutivas del mismo palo (por ejemplo: 1, 2, 3 y 4 de Oros). El comodín sustituye faltantes.',
    cardsExample: SAMPLE_ESCALERA_CARDS,
    notes: 'En rondas múltiples (EE, EEE) se permite repetir palo.',
  },
  {
    subtitle: 'Fase 2',
    title: 'Agregar a la mesa',
    description:
      'Una vez que bajaste tu objetivo, podés sumar cartas compatibles a los juegos o escaleras ya expuestos.',
    cardsExample: SAMPLE_COMBINE_CARDS,
    notes: 'Juegos hasta 5 cartas; escaleras en sus extremos.',
  },
  {
    subtitle: 'Progresión',
    title: 'Las 9 rondas',
    description:
      'El orden es: 1: J → 2: E → 3: JJ → 4: EE → 5: JE → 6: JJE → 7: EEJ → 8: JJJ → 9: EEE.',
    cardsExample: SAMPLE_ESCALERA_CARDS,
    notes: 'Tu progreso se guarda automáticamente en cada ronda.',
  },
  {
    subtitle: 'Puntuación',
    title: 'Menos puntos es mejor',
    description:
      'Al cerrar se suman las cartas que quedan en mano: 1 al 9 nominal, figuras (10–12) 10 pts y comodín 20 pts. Gana el menor total.',
    cardsExample: SAMPLE_POINTS_CARDS,
    notes: 'Ejemplo: 1 + 2 + 3 + 4 = 10 puntos.',
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const isCompactLandscape = useIsCompactLandscape();

  if (!isOpen) return null;

  const step = TUTORIAL_STEPS[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === TUTORIAL_STEPS.length - 1;

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const handleNext = () => {
    AudioManager.playCardClick();
    if (!isLast) {
      setCurrentStep((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (isFirst) return;
    AudioManager.playCardClick();
    setCurrentStep((prev) => prev - 1);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none animate-fadeIn ${
        isCompactLandscape ? 'p-2' : 'sm:p-4'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col bg-[#141719] text-[#e8eaed] overflow-hidden ${
          isCompactLandscape
            ? 'max-w-[780px] h-auto max-h-[94dvh] rounded-[10px] border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)]'
            : 'sm:max-w-[440px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] sm:rounded-[10px] sm:border sm:border-white/[0.09] sm:shadow-[0_24px_60px_rgba(0,0,0,0.75)]'
        }`}
      >
        {/* Top studio bar */}
        <header
          className={`shrink-0 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c] ${
            isCompactLandscape ? 'h-10' : 'h-12'
          }`}
        >
          <div className="flex items-baseline gap-2">
            <h1
              id="tutorial-modal-title"
              className={`font-sans font-semibold tracking-[0.01em] text-[#e8eaed] ${
                isCompactLandscape ? 'text-[14px]' : 'text-[15px]'
              }`}
            >
              Tutorial
            </h1>
            <span className="text-[12px] text-[#8d949e] tabular-nums">
              {currentStep + 1} / {TUTORIAL_STEPS.length}
            </span>
          </div>

          <button
            id="btn-close-tutorial"
            type="button"
            onClick={handleClose}
            aria-label="Cerrar tutorial"
            title="Cerrar"
            className={`-mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer ${
              isCompactLandscape ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Step progress bar */}
        <div
          className={`shrink-0 flex items-center gap-1.5 ${
            isCompactLandscape ? 'px-3.5 pt-2.5 pb-1' : 'px-4 pt-3.5 pb-1'
          }`}
        >
          {TUTORIAL_STEPS.map((s, i) => (
            <button
              key={i}
              id={`btn-tut-step-${i}`}
              type="button"
              aria-label={`Paso ${i + 1}: ${s.title}`}
              onClick={() => {
                AudioManager.playCardClick();
                setCurrentStep(i);
              }}
              className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
                i === currentStep
                  ? 'bg-[#e7a63e]'
                  : i < currentStep
                  ? 'bg-[#7cb2c8]/70'
                  : 'bg-[#2a2e34] hover:bg-[#3a4048]'
              }`}
            />
          ))}
        </div>

        {/* Main step content */}
        <div
          className={`flex-1 min-h-0 flex flex-col justify-center ${
            isCompactLandscape ? 'overflow-hidden px-3.5 py-2.5' : 'overflow-y-auto px-4 py-4'
          }`}
        >
          <div
            className={`studio-panel rounded-[10px] ${
              isCompactLandscape
                ? 'px-5 py-4 flex flex-row items-center justify-between gap-6 text-left'
                : 'px-5 py-6 flex flex-col items-center text-center gap-4'
            }`}
          >
            <div className={isCompactLandscape ? 'flex-1 min-w-0 space-y-2' : 'contents'}>
              <div className={isCompactLandscape ? 'space-y-0.5' : 'space-y-1.5'}>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#e7a63e]">
                  {step.subtitle}
                </span>
                <h2
                  className={`font-sans font-semibold leading-tight text-[#f0f2f5] ${
                    isCompactLandscape ? 'text-[18px]' : 'text-[20px] sm:text-[22px]'
                  }`}
                >
                  {step.title}
                </h2>
              </div>

              <p
                className={`leading-relaxed text-[#cfd4da] ${
                  isCompactLandscape ? 'text-[12.5px] max-w-[360px]' : 'text-[13.5px] max-w-[340px]'
                }`}
              >
                {step.description}
              </p>

              {isCompactLandscape && step.notes && (
                <p className="text-[11.5px] text-[#8d949e] pt-1.5 border-t border-white/[0.06] w-full">
                  {step.notes}
                </p>
              )}
            </div>

            {/* Real fanned Spanish cards */}
            <div
              className={`flex items-center justify-center shrink-0 ${
                isCompactLandscape ? '-space-x-5 py-2 pr-2' : '-space-x-4 sm:-space-x-5 py-3'
              }`}
            >
              {(step.cardsExample || DEFAULT_OVERVIEW_CARDS).map((c, idx, arr) => {
                const mid = (arr.length - 1) / 2;
                const offset = idx - mid;
                const rot = offset * 5.5;
                const transY = Math.abs(offset) * 3;

                return (
                  <div
                    key={c.id}
                    className="transition-transform duration-200 hover:-translate-y-1.5"
                    style={{
                      zIndex: idx + 1,
                      transform: `rotate(${rot}deg) translateY(${transY}px)`,
                    }}
                  >
                    <SpanishCard
                      card={c}
                      size={isCompactLandscape ? 'sm' : 'md'}
                      className="shadow-[0_10px_20px_rgba(0,0,0,0.65)] pointer-events-none"
                    />
                  </div>
                );
              })}
            </div>

            {!isCompactLandscape && step.notes && (
              <p className="text-[12px] text-[#8d949e] pt-1 border-t border-white/[0.06] w-full">
                {step.notes}
              </p>
            )}
          </div>
        </div>

        {/* Minimal studio footer */}
        <footer
          className={`shrink-0 border-t border-white/[0.06] bg-[#16191c] flex items-center justify-between gap-2.5 ${
            isCompactLandscape ? 'px-3.5 py-2' : 'px-4 py-3'
          }`}
        >
          <button
            id="btn-prev-tutorial"
            type="button"
            onClick={handlePrev}
            disabled={isFirst}
            className={`studio-btn-secondary px-3.5 rounded-[8px] flex items-center gap-1 text-[13px] font-medium disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${
              isCompactLandscape ? 'min-h-[34px]' : 'min-h-[40px]'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Anterior</span>
          </button>

          <button
            id="btn-skip-tutorial"
            type="button"
            onClick={handleClose}
            className={`px-2 text-[12.5px] font-medium text-[#8d949e] hover:text-[#e8eaed] transition-colors cursor-pointer ${
              isCompactLandscape ? 'min-h-[32px]' : 'min-h-[36px]'
            }`}
          >
            Omitir
          </button>

          <button
            id="btn-next-tutorial"
            type="button"
            onClick={handleNext}
            className={`studio-btn-primary px-4 rounded-[8px] flex items-center gap-1 text-[13px] font-semibold cursor-pointer ${
              isCompactLandscape ? 'min-h-[34px]' : 'min-h-[40px]'
            }`}
          >
            <span>{isLast ? 'Jugar' : 'Siguiente'}</span>
            {isLast ? (
              <Check className="w-4 h-4 stroke-[2.5]" />
            ) : (
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
            )}
          </button>
        </footer>
      </div>
    </div>
  );
};
