import React, { useState, useEffect } from 'react';
import { X, Check, Cloud, Lock, Maximize2, Minimize2 } from 'lucide-react';
import { GameSettings, GameStats, AIDifficulty } from '../types';
import { AudioManager } from '../utils/AudioManager';
import { SaveManager } from '../utils/SaveManager';
import { PLAYER_AVATARS } from '../config/AvatarsConfig';
import { AMBIENT_SOUNDSCAPES } from '../config/AmbientConfig';
import { CARD_BACK_SKINS, TABLE_FELT_THEMES, isSkinUnlocked } from '../config/SkinsConfig';
import { SpanishCard } from './SpanishCard';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onSettingsChange: (settings: GameSettings) => void;
  onOpenCloudSync?: () => void;
  currentStats?: GameStats;
}

interface StudioToggleProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onToggle: () => void;
}

const StudioToggle: React.FC<StudioToggleProps> = ({
  id,
  label,
  description,
  checked,
  onToggle,
}) => (
  <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
    <div className="min-w-0">
      <div className="text-[13px] font-medium text-[#e8eaed] leading-snug">{label}</div>
      {description && (
        <div className="text-[11px] text-[#8d949e] leading-snug mt-0.5">{description}</div>
      )}
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative w-10 h-6 rounded-full shrink-0 border transition-colors cursor-pointer ${
        checked
          ? 'bg-[#e7a63e] border-[#c28320]'
          : 'bg-[#101214] border-white/[0.12]'
      }`}
    >
      <span
        className={`block w-4 h-4 rounded-full transition-transform duration-150 ${
          checked
            ? 'translate-x-[19px] bg-[#16120b]'
            : 'translate-x-[3px] bg-[#8d949e]'
        }`}
      />
    </button>
  </div>
);

const DIFFICULTIES: { id: AIDifficulty; label: string }[] = [
  { id: 'easy', label: 'Fácil' },
  { id: 'normal', label: 'Normal' },
  { id: 'hard', label: 'Difícil' },
];

const DRAW_LAYOUTS: {
  id: 'bottom' | 'sides' | 'hidden';
  domId: string;
  label: string;
  hint: string;
}[] = [
  { id: 'bottom', domId: 'btn-layout-bottom', label: 'Abajo', hint: 'Barra inferior' },
  { id: 'sides', domId: 'btn-layout-sides', label: 'Costados', hint: 'Junto al mazo' },
  { id: 'hidden', domId: 'btn-layout-hidden', label: 'Solo táctil', hint: 'Tocar cartas' },
];

const ORIENTATION_OPTIONS: {
  id: 'auto' | 'portrait' | 'landscape';
  label: string;
}[] = [
  { id: 'auto', label: 'Automática' },
  { id: 'portrait', label: 'Vertical' },
  { id: 'landscape', label: 'Horizontal' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
  onOpenCloudSync,
  currentStats: currentStatsProp,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!isOpen) return null;

  const currentStats = currentStatsProp ?? SaveManager.loadStats();

  const toggleFullscreen = async () => {
    AudioManager.playCardClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Unsupported in this webview/iframe
    }
  };

  const handleClose = () => {
    AudioManager.playCardClick();
    onClose();
  };

  const updateSetting = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    if (key !== 'ambientVolume') {
      AudioManager.playCardClick();
    }
    const updated = { ...settings, [key]: value };

    if (key === 'ambientSoundType' && !updated.musicEnabled) {
      updated.musicEnabled = true;
    }

    onSettingsChange(updated);
    SaveManager.saveSettings(updated);

    if (key === 'soundEnabled') {
      AudioManager.setSoundEnabled(value as boolean);
    }
    if (key === 'musicEnabled') {
      AudioManager.updateAmbientSettings(
        updated.musicEnabled,
        updated.ambientSoundType,
        updated.ambientVolume
      );
    }
    if (key === 'ambientSoundType') {
      AudioManager.updateAmbientSettings(
        updated.musicEnabled,
        value as GameSettings['ambientSoundType'],
        updated.ambientVolume
      );
    }
    if (key === 'ambientVolume') {
      AudioManager.setAmbientVolume(value as number);
    }
  };

  const volumePct = Math.round((settings.ambientVolume ?? 0.7) * 100);
  const songTracks = AMBIENT_SOUNDSCAPES.filter((a) => a.category === 'song');
  const ambientTracks = AMBIENT_SOUNDSCAPES.filter((a) => a.category === 'ambient');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none sm:p-4 animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[460px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] flex flex-col bg-[#141719] text-[#e8eaed] sm:rounded-[10px] sm:border sm:border-white/[0.09] sm:shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        {/* Top studio bar */}
        <header className="shrink-0 h-12 px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#16191c]">
          <h1
            id="settings-modal-title"
            className="font-sans font-semibold text-[15px] tracking-[0.01em] text-[#e8eaed]"
          >
            Ajustes
          </h1>

          <button
            id="btn-close-settings"
            type="button"
            onClick={handleClose}
            aria-label="Cerrar ajustes"
            title="Cerrar"
            className="w-9 h-9 -mr-1.5 rounded-[6px] flex items-center justify-center text-[#9aa1aa] hover:text-white hover:bg-white/[0.06] active:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </header>

        {/* Scrollable settings workspace */}
        <div
          className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#3a3f46 transparent' }}
        >
          {/* 1. Profile & Avatar */}
          <section className="studio-panel rounded-[8px] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
                Perfil y avatar
              </h2>
              <input
                type="text"
                aria-label="Nombre del jugador"
                value={settings.playerName || 'Jugador'}
                onChange={(e) => updateSetting('playerName', e.target.value.slice(0, 15))}
                placeholder="Tu nombre"
                maxLength={15}
                className="w-32 h-8 px-2.5 rounded-[6px] bg-[#0f1113] border border-white/[0.09] text-[12.5px] font-medium text-[#e8eaed] text-right placeholder-[#68707a] focus:outline-none focus:border-[#e7a63e]/70"
              />
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {PLAYER_AVATARS.map((avatar) => {
                const isSelected = (settings.playerAvatar || 'gaucho') === avatar.id;
                return (
                  <button
                    key={avatar.id}
                    id={`btn-avatar-${avatar.id}`}
                    type="button"
                    aria-pressed={isSelected}
                    title={`${avatar.name}: ${avatar.description}`}
                    onClick={() => updateSetting('playerAvatar', avatar.id)}
                    className={`relative flex flex-col items-center gap-1 py-2 px-1 rounded-[7px] border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#282c32] border-[#e7a63e]/65'
                        : 'bg-[#171a1e] border-white/[0.04] hover:bg-[#202429]'
                    }`}
                  >
                    <span className="text-[20px] leading-none" aria-hidden="true">
                      {avatar.emoji}
                    </span>
                    <span
                      className={`text-[10px] leading-none truncate max-w-full ${
                        isSelected ? 'text-[#e7a63e] font-medium' : 'text-[#9aa1aa]'
                      }`}
                    >
                      {avatar.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. AI Difficulty */}
          <section className="studio-panel rounded-[8px] p-3 space-y-2">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Dificultad de la IA
            </h2>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-[7px] bg-[#0f1113] border border-white/[0.06]">
              {DIFFICULTIES.map((level) => {
                const isActive = settings.aiDifficulty === level.id;
                return (
                  <button
                    key={level.id}
                    id={`btn-diff-${level.id}`}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => updateSetting('aiDifficulty', level.id)}
                    className={`min-h-[34px] rounded-[5px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'text-[#9aa1aa] hover:text-[#e8eaed]'
                    }`}
                  >
                    {level.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Audio & Ambient */}
          <section className="studio-panel rounded-[8px] p-3 space-y-2.5">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Audio
            </h2>

            <div className="divide-y divide-white/[0.06]">
              <StudioToggle
                id="btn-toggle-sound"
                label="Efectos de sonido"
                description="Cartas, botones y avisos de turno."
                checked={settings.soundEnabled}
                onToggle={() => updateSetting('soundEnabled', !settings.soundEnabled)}
              />
              <StudioToggle
                id="btn-toggle-music"
                label="Música de fondo"
                description="Canciones fijas del juego o ambiente a elección."
                checked={settings.musicEnabled}
                onToggle={() => updateSetting('musicEnabled', !settings.musicEnabled)}
              />
            </div>

            <div className="pt-2.5 border-t border-white/[0.06] space-y-3">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="text-[#9aa1aa]">Volumen música</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    aria-label="Volumen de la música y ambiente"
                    min="0"
                    max="1.0"
                    step="0.05"
                    value={settings.ambientVolume ?? 0.7}
                    onInput={(e) =>
                      updateSetting(
                        'ambientVolume',
                        parseFloat((e.target as HTMLInputElement).value)
                      )
                    }
                    onChange={(e) => updateSetting('ambientVolume', parseFloat(e.target.value))}
                    className="w-24 sm:w-28 accent-[#e7a63e] cursor-pointer touch-pan-x"
                  />
                  <span className="w-9 text-right text-[#cfd4da] tabular-nums">
                    {volumePct}%
                  </span>
                  <button
                    id="btn-volume-max"
                    type="button"
                    onClick={() => updateSetting('ambientVolume', 1.0)}
                    className={`px-2 py-0.5 rounded-[5px] border text-[10.5px] font-medium transition-colors cursor-pointer ${
                      volumePct >= 100
                        ? 'bg-[#e7a63e]/20 border-[#e7a63e]/60 text-[#e7a63e]'
                        : 'bg-[#171a1e] border-white/[0.08] text-[#9aa1aa] hover:text-white'
                    }`}
                  >
                    Máx
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#9aa1aa]">Canciones</div>
                <div className="grid grid-cols-2 gap-2">
                  {songTracks.map((ambient) => {
                    const isSelected = (settings.ambientSoundType || 'playlist') === ambient.id;
                    return (
                      <button
                        key={ambient.id}
                        id={`btn-ambient-${ambient.id}`}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => updateSetting('ambientSoundType', ambient.id)}
                        className={`p-2.5 rounded-[7px] border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#282c32] border-[#e7a63e]/55'
                            : 'bg-[#171a1e] border-white/[0.04] hover:bg-[#202429]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12px] font-medium text-[#e8eaed] truncate">
                            {ambient.title}
                          </span>
                          {isSelected ? (
                            <Check className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />
                          ) : (
                            <span className="text-[10px] text-[#7a828c] shrink-0">{ambient.tag}</span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-[#8d949e] mt-0.5 line-clamp-2 leading-snug">
                          {ambient.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-medium text-[#9aa1aa]">Sonidos ambiente</div>
                <div className="grid grid-cols-2 gap-2">
                  {ambientTracks.map((ambient) => {
                    const isSelected = (settings.ambientSoundType || 'playlist') === ambient.id;
                    return (
                      <button
                        key={ambient.id}
                        id={`btn-ambient-${ambient.id}`}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => updateSetting('ambientSoundType', ambient.id)}
                        className={`p-2.5 rounded-[7px] border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#282c32] border-[#e7a63e]/55'
                            : 'bg-[#171a1e] border-white/[0.04] hover:bg-[#202429]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12px] font-medium text-[#e8eaed] truncate">
                            {ambient.title}
                          </span>
                          {isSelected ? (
                            <Check className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />
                          ) : (
                            <span className="text-[10px] text-[#7a828c] shrink-0">{ambient.tag}</span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-[#8d949e] mt-0.5 line-clamp-2 leading-snug">
                          {ambient.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 4. Gameplay options */}
          <section className="studio-panel rounded-[8px] p-3 space-y-2">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Juego
            </h2>

            <div className="divide-y divide-white/[0.06]">
              <StudioToggle
                id="btn-toggle-vibration"
                label="Vibración táctil"
                checked={settings.vibrationEnabled}
                onToggle={() => updateSetting('vibrationEnabled', !settings.vibrationEnabled)}
              />
              <StudioToggle
                id="btn-toggle-opponent-add"
                label="Agregar a juegos del rival"
                description="Desactivado en las reglas clásicas."
                checked={settings.allowAddToOpponent}
                onToggle={() => updateSetting('allowAddToOpponent', !settings.allowAddToOpponent)}
              />
              <StudioToggle
                id="btn-toggle-fast-anim"
                label="Animaciones rápidas"
                checked={settings.fastAnimations}
                onToggle={() => updateSetting('fastAnimations', !settings.fastAnimations)}
              />
              <StudioToggle
                id="btn-toggle-ai-comments"
                label="Comentarios de la IA"
                checked={settings.aiCommentsEnabled ?? true}
                onToggle={() =>
                  updateSetting('aiCommentsEnabled', !(settings.aiCommentsEnabled ?? true))
                }
              />
              <StudioToggle
                id="btn-toggle-action-buttons"
                label="Mostrar botones de acción"
                description="Activado muestra también Robar mazo y Robar pozo en vertical. Desactivado (táctil) robas tocando la mesa y deja solo Bajar y Descartar abajo."
                checked={settings.showActionButtons ?? false}
                onToggle={() =>
                  updateSetting('showActionButtons', !(settings.showActionButtons ?? false))
                }
              />
            </div>

            {/* Draw buttons position */}
            {(settings.showActionButtons ?? false) && (
              <div className="pt-2.5 border-t border-white/[0.06] space-y-2">
                <div className="text-[12px] font-medium text-[#b8bec6]">
                  Botones de robo (mazo y pozo)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {DRAW_LAYOUTS.map((opt) => {
                    const isActive = (settings.drawButtonsLayout || 'bottom') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        id={opt.domId}
                        aria-pressed={isActive}
                        onClick={() => updateSetting('drawButtonsLayout', opt.id)}
                        className={`py-2 px-1.5 rounded-[7px] border text-center transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#282c32] border-[#e7a63e]/55 text-[#e8eaed]'
                            : 'bg-[#171a1e] border-white/[0.04] text-[#9aa1aa] hover:bg-[#202429]'
                        }`}
                      >
                        <div
                          className={`text-[12px] font-medium ${
                            isActive ? 'text-[#e7a63e]' : 'text-[#cfd4da]'
                          }`}
                        >
                          {opt.label}
                        </div>
                        <div className="text-[10px] text-[#8d949e] mt-0.5">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Screen orientation & fullscreen (useful for mobile PWA / APK) */}
            <div className="pt-2.5 border-t border-white/[0.06] space-y-2.5">
              <div className="space-y-2">
                <div className="text-[12px] font-medium text-[#b8bec6]">
                  Orientación de pantalla
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-[7px] bg-[#0f1113] border border-white/[0.06]">
                  {ORIENTATION_OPTIONS.map((opt) => {
                    const isActive = (settings.screenOrientation || 'auto') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        id={`btn-orientation-${opt.id}`}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => updateSetting('screenOrientation', opt.id)}
                        className={`min-h-[34px] rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#2a2e34] text-[#e7a63e] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                            : 'text-[#9aa1aa] hover:text-[#e8eaed]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                id="btn-settings-fullscreen"
                type="button"
                onClick={() => void toggleFullscreen()}
                className="studio-btn-secondary w-full min-h-[38px] px-3 rounded-[7px] flex items-center justify-between text-[12.5px] font-medium cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4 text-[#e7a63e]" />
                  ) : (
                    <Maximize2 className="w-4 h-4 text-[#cfd4da]" />
                  )}
                  <span>{isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}</span>
                </span>
                <span className="text-[11px] text-[#8d949e]">
                  {isFullscreen ? 'Activa' : 'Abrir'}
                </span>
              </button>
            </div>
          </section>

          {/* 5. Appearance (Card backs & felt) */}
          <section className="studio-panel rounded-[8px] p-3 space-y-2.5">
            <h2 className="font-sans text-[12px] font-semibold text-[#b8bec6] tracking-[0.02em]">
              Apariencia
            </h2>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-[11.5px]">
                <span className="text-[#9aa1aa]">Reverso de cartas</span>
                <span className="text-[#7a828c] tabular-nums">
                  {currentStats.wins} victorias
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CARD_BACK_SKINS.map((skin) => {
                  const unlocked = isSkinUnlocked(skin.id, currentStats);
                  const isSelected = (settings.cardBackSkin || 'sol_de_mayo') === skin.id;

                  return (
                    <button
                      key={skin.id}
                      id={`btn-skin-${skin.id}`}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (unlocked) updateSetting('cardBackSkin', skin.id);
                      }}
                      className={`flex items-center gap-2 p-2 rounded-[7px] border text-left transition-colors ${
                        isSelected
                          ? 'bg-[#282c32] border-[#e7a63e]/55'
                          : unlocked
                          ? 'bg-[#171a1e] border-white/[0.04] hover:bg-[#202429] cursor-pointer'
                          : 'bg-[#141719] border-white/[0.03] opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div
                        className="w-7 h-10 rounded-[3px] shrink-0 overflow-hidden border border-white/15 bg-[#1e0a04]"
                        aria-hidden="true"
                      >
                        <SpanishCard
                          faceDown
                          disableLift
                          disabled
                          size="custom"
                          cardBackSkin={skin.id}
                          className="!w-full !h-full !rounded-[2px] !border-0 !shadow-none !opacity-100 pointer-events-none"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11.5px] font-medium text-[#e8eaed] truncate">
                            {skin.name}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />}
                          {!unlocked && <Lock className="w-3 h-3 text-[#68707a] shrink-0" />}
                        </div>
                        <div className="text-[10px] text-[#8d949e] truncate">
                          {unlocked ? skin.tag : skin.unlockRequirementText}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/[0.06] space-y-2">
              <div className="text-[11.5px] text-[#9aa1aa]">Tapete de mesa</div>
              <div className="grid grid-cols-2 gap-1.5">
                {TABLE_FELT_THEMES.map((theme) => {
                  const isSelected = (settings.tableFeltTheme || 'verde_esmeralda') === theme.id;

                  return (
                    <button
                      key={theme.id}
                      id={`btn-felt-${theme.id}`}
                      type="button"
                      onClick={() => updateSetting('tableFeltTheme', theme.id)}
                      className={`flex items-center gap-2 p-2 rounded-[7px] border text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#282c32] border-[#e7a63e]/55'
                          : 'bg-[#171a1e] border-white/[0.04] hover:bg-[#202429]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: theme.feltColor }}
                        aria-hidden="true"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11.5px] font-medium text-[#e8eaed] truncate">
                            {theme.name}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#e7a63e] shrink-0" />}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {onOpenCloudSync && (
              <div className="pt-2.5 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={onOpenCloudSync}
                  className="studio-btn-secondary w-full min-h-[40px] px-3 rounded-[7px] flex items-center justify-between text-[12.5px] font-medium cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-[#7cb2c8]" />
                    <span>Sincronización en la nube</span>
                  </span>
                  <span className="text-[11.5px] text-[#8d949e]">Abrir</span>
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Pinned footer */}
        <footer className="shrink-0 px-4 py-3 border-t border-white/[0.06] bg-[#16191c]">
          <button
            id="btn-save-settings"
            type="button"
            onClick={handleClose}
            className="studio-btn-primary w-full min-h-[44px] rounded-[8px] font-sans font-semibold text-[14px] cursor-pointer"
          >
            Guardar y cerrar
          </button>
        </footer>
      </div>
    </div>
  );
};
