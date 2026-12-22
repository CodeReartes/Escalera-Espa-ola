/**
 * AudioManager — zero-dependency offline Web Audio studio engine.
 * Features:
 * - Normalized cardstock/wood acoustic noise buffers for crisp, loud tactile card SFX
 * - Procedural warm salon reverb bus (zero audio file weight)
 * - Phone-speaker presence EQ + mastering compressor + makeup limiter for loud, distortion-free playback
 * - Rich acoustic-modeled instruments (nylon guitar, felt piano, upright bass, bandoneon, bombo/brushes)
 * - Realistic card-game meld, coin-clink, hand-cut, and match victory soundscapes
 */

import { AmbientType } from '../config/AmbientConfig';

const REAL_MUSIC_TRACKS = ['/audio/the-last-deal.mp3', '/audio/the-velvet-table.mp3'];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private currentAmbientType: AmbientType = 'playlist';
  private ambientVolume = 0.7;

  private masterBus: GainNode | null = null;
  private ambientMasterGainNode: GainNode | null = null;
  private sfxMasterGainNode: GainNode | null = null;
  private reverbSendNode: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;

  private bgmAudio: HTMLAudioElement | null = null;
  private bgmSourceNode: MediaElementAudioSourceNode | null = null;
  private bgmGainNode: GainNode | null = null;
  private bgmRoutedToWebAudio = false;
  private bgmActive = false;
  private bgmPlaylistIndex = 0;
  private bgmUnlockBound = false;
  private lifecycleBound = false;
  private isAppInBackground = false;
  private bgmPausedByBackground = false;
  private duckFactor = 1.0;
  private duckTimer: ReturnType<typeof setTimeout> | null = null;

  private activeAmbientNodes: AudioNode[] = [];
  private musicInterval: ReturnType<typeof setInterval> | null = null;
  private ambientTimeouts: ReturnType<typeof setTimeout>[] = [];
  private dealingTimeouts: ReturnType<typeof setTimeout>[] = [];

  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private seamlessPinkAmbientBuffer: AudioBuffer | null = null;
  private brownAmbientBuffer: AudioBuffer | null = null;

  constructor() {
    this.bindAppLifecycle();
  }

  private bindAppLifecycle() {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;

    const onVisibilityChange = () => {
      if (document.hidden) {
        this.handleEnterBackground();
      } else {
        this.handleExitBackground();
      }
    };

    const onPageHide = () => this.handleEnterBackground();
    const onPageShow = () => {
      if (!document.hidden) this.handleExitBackground();
    };
    const onFreeze = () => this.handleEnterBackground();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('freeze', onFreeze);
  }

  private isHidden(): boolean {
    return this.isAppInBackground || (typeof document !== 'undefined' && document.hidden);
  }

  private handleEnterBackground() {
    this.isAppInBackground = true;
    this.clearDealingTimeouts();
    this.clearAmbientTimeouts();
    if (this.duckTimer) {
      clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }

    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmPausedByBackground = true;
      try {
        this.bgmAudio.pause();
      } catch {
        // Ignored
      }
    }
    if (this.bgmGainNode && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.bgmGainNode.gain.cancelScheduledValues(now);
        this.bgmGainNode.gain.setValueAtTime(0, now);
      } catch {
        // Ignored
      }
    }
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private handleExitBackground() {
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!this.isAppInBackground) return;
    this.isAppInBackground = false;

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.musicEnabled || this.ambientVolume <= 0.001) {
      this.bgmPausedByBackground = false;
      return;
    }

    if (this.isRealMusicType(this.currentAmbientType)) {
      this.applyBgmVolume(true);
      if (this.bgmAudio && (this.bgmPausedByBackground || (this.bgmActive && this.bgmAudio.paused))) {
        this.bgmPausedByBackground = false;
        this.bgmAudio.play().catch(() => this.bindBgmUnlock());
      }
    } else {
      this.bgmPausedByBackground = false;
      this.startAmbientMusic();
    }
  }

  private initCtx() {
    if (typeof window === 'undefined' || this.isHidden()) return;
    this.bindAppLifecycle();
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.masterBus) {
      const t = this.ctx.currentTime;

      // 1. Gentle, warm, distortion-free EQ (tames harsh mobile speaker highs)
      const lowShelf = this.ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.setValueAtTime(160, t);
      lowShelf.gain.setValueAtTime(1.0, t);

      const presence = this.ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.setValueAtTime(2400, t);
      presence.Q.setValueAtTime(0.9, t);
      presence.gain.setValueAtTime(-1.2, t);

      const air = this.ctx.createBiquadFilter();
      air.type = 'highshelf';
      air.frequency.setValueAtTime(6200, t);
      air.gain.setValueAtTime(-2.0, t);

      // 2. Smooth transparent glue compressor + generous headroom + clean soft limiter
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, t);
      comp.knee.setValueAtTime(28, t);
      comp.ratio.setValueAtTime(1.8, t);
      comp.attack.setValueAtTime(0.015, t);
      comp.release.setValueAtTime(0.24, t);

      const makeup = this.ctx.createGain();
      makeup.gain.setValueAtTime(0.92, t);

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-3, t);
      limiter.knee.setValueAtTime(12, t);
      limiter.ratio.setValueAtTime(8, t);
      limiter.attack.setValueAtTime(0.004, t);
      limiter.release.setValueAtTime(0.14, t);

      // Master bus entry with safe headroom (never clips)
      const bus = this.ctx.createGain();
      bus.gain.setValueAtTime(0.85, t);

      bus.connect(lowShelf);
      lowShelf.connect(presence);
      presence.connect(air);
      air.connect(comp);
      comp.connect(makeup);
      makeup.connect(limiter);
      limiter.connect(this.ctx.destination);
      this.masterBus = bus;

      // 3. Dedicated SFX bus with warm cardstock presence so card sounds are clearly audible on mobile
      const sfxLowpass = this.ctx.createBiquadFilter();
      sfxLowpass.type = 'lowpass';
      sfxLowpass.frequency.setValueAtTime(4800, t);
      sfxLowpass.Q.setValueAtTime(0.6, t);

      const sfxGain = this.ctx.createGain();
      sfxGain.gain.setValueAtTime(0.95, t);
      sfxGain.connect(sfxLowpass);
      sfxLowpass.connect(bus);
      this.sfxMasterGainNode = sfxGain;

      // 4. Gentle procedural warm room reverb (0 KB assets)
      const reverb = this.ctx.createConvolver();
      reverb.buffer = this.createRoomImpulseResponse(0.5, 3.2);
      const revSend = this.ctx.createGain();
      revSend.gain.setValueAtTime(0.16, t);
      revSend.connect(reverb);
      reverb.connect(bus);
      this.reverbNode = reverb;
      this.reverbSendNode = revSend;
    }
  }

  private createRoomImpulseResponse(seconds: number, decay: number): AudioBuffer {
    const sr = this.ctx!.sampleRate;
    const len = Math.max(1, Math.floor(sr * seconds));
    const buf = this.ctx!.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        // Subtle early reflection tap shape for cozy wood card-room tone
        const early = i < sr * 0.015 ? 0.45 : 1.0;
        data[i] = (Math.random() * 2 - 1) * env * early * 0.65;
      }
    }
    return buf;
  }

  private getSfxDest(): AudioNode {
    return this.sfxMasterGainNode || this.masterBus || this.ctx!.destination;
  }

  private sendToReverb(node: AudioNode, amount = 0.35) {
    if (!this.ctx || !this.reverbSendNode || amount <= 0) return;
    const send = this.ctx.createGain();
    send.gain.setValueAtTime(amount, this.ctx.currentTime);
    node.connect(send);
    send.connect(this.reverbSendNode);
  }

  private jitter(amount = 0.08): number {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    if (!enabled) {
      this.clearDealingTimeouts();
    }
  }

  private clearDealingTimeouts() {
    this.dealingTimeouts.forEach((id) => clearTimeout(id));
    this.dealingTimeouts = [];
  }

  private clearAmbientTimeouts() {
    this.ambientTimeouts.forEach((id) => clearTimeout(id));
    this.ambientTimeouts = [];
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startAmbientMusic();
    } else {
      this.stopAmbientMusic();
    }
  }

  setAmbientType(type: AmbientType) {
    this.currentAmbientType = type;
    if (this.musicEnabled) {
      this.startAmbientMusic();
    }
  }

  private isRealMusicType(type: AmbientType): boolean {
    return type === 'playlist' || type === 'the_last_deal' || type === 'the_velvet_table';
  }

  private getScaledAmbientLevel(vol: number, maxGain: number): number {
    const clamped = Math.max(0, Math.min(1, vol));
    if (clamped <= 0.001) return 0;
    // Perceptual curve so 20% feels genuinely quiet and 100% stays clean
    return Math.pow(clamped, 1.8) * maxGain;
  }

  private getTargetBgmVolume(): number {
    if (!this.musicEnabled) return 0;
    return Math.max(0, Math.min(1, this.getScaledAmbientLevel(this.ambientVolume, 0.65) * this.duckFactor));
  }

  private getTargetAmbientGain(): number {
    if (!this.musicEnabled) return 0.0001;
    return Math.max(0.0001, this.getScaledAmbientLevel(this.ambientVolume, 0.6) * this.duckFactor);
  }

  private ensureBgmGainRouting(audio: HTMLAudioElement) {
    if (this.bgmRoutedToWebAudio || !this.ctx) return;
    try {
      const source = this.ctx.createMediaElementSource(audio);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.getTargetBgmVolume(), this.ctx.currentTime);
      source.connect(gain);
      gain.connect(this.ctx.destination);
      this.bgmSourceNode = source;
      this.bgmGainNode = gain;
      this.bgmRoutedToWebAudio = true;
      // Keep element volume at 1.0 so GainNode is the single reliable volume control
      audio.volume = 1.0;
    } catch {
      // Fallback gracefully to HTMLAudioElement.volume if routing is unavailable
      this.bgmRoutedToWebAudio = false;
    }
  }

  private applyBgmVolume(immediate = false) {
    const target = this.getTargetBgmVolume();
    if (this.bgmGainNode && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmGainNode.gain.cancelScheduledValues(now);
      if (immediate || target <= 0.0005) {
        this.bgmGainNode.gain.setValueAtTime(target, now);
      } else {
        this.bgmGainNode.gain.setTargetAtTime(target, now, 0.025);
      }
    }
    if (this.bgmAudio) {
      this.bgmAudio.muted = !this.musicEnabled || target <= 0.0005;
      if (!this.bgmRoutedToWebAudio) {
        try {
          this.bgmAudio.volume = target;
        } catch {
          // Read-only on some mobile browsers; handled via bgmGainNode once ctx unlocks
        }
      }
    }
  }

  private duckMusic(factor = 0.62, durationMs = 1100) {
    if (!this.bgmActive && !this.ambientMasterGainNode) return;
    this.duckFactor = factor;
    this.applyBgmVolume();
    if (this.ambientMasterGainNode && this.ctx) {
      this.ambientMasterGainNode.gain.setTargetAtTime(
        this.getTargetAmbientGain(),
        this.ctx.currentTime,
        0.05
      );
    }
    if (this.duckTimer) clearTimeout(this.duckTimer);
    this.duckTimer = setTimeout(() => {
      this.duckTimer = null;
      this.duckFactor = 1.0;
      this.applyBgmVolume();
      if (this.ambientMasterGainNode && this.ctx) {
        this.ambientMasterGainNode.gain.setTargetAtTime(
          this.getTargetAmbientGain(),
          this.ctx.currentTime,
          0.22
        );
      }
    }, durationMs);
  }

  private bindBgmUnlock() {
    if (this.bgmUnlockBound || typeof window === 'undefined') return;
    this.bgmUnlockBound = true;
    const unlock = () => {
      this.bgmUnlockBound = false;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      this.initCtx();
      if (this.bgmAudio && this.ctx) {
        this.ensureBgmGainRouting(this.bgmAudio);
      }
      this.applyBgmVolume(true);
      if (this.musicEnabled && this.isRealMusicType(this.currentAmbientType) && this.bgmAudio) {
        if (this.bgmAudio.paused) {
          this.bgmAudio.play().catch(() => undefined);
        }
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private playRealMusicTrack(type: AmbientType) {
    if (typeof window === 'undefined' || this.isHidden()) return;
    if (!this.bgmAudio) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.addEventListener('ended', () => {
        if (!this.musicEnabled || this.isHidden() || !this.isRealMusicType(this.currentAmbientType)) return;
        if (this.currentAmbientType === 'playlist') {
          this.bgmPlaylistIndex = (this.bgmPlaylistIndex + 1) % REAL_MUSIC_TRACKS.length;
          audio.src = REAL_MUSIC_TRACKS[this.bgmPlaylistIndex];
          audio.currentTime = 0;
          this.applyBgmVolume();
          audio.play().catch(() => this.bindBgmUnlock());
        } else {
          audio.currentTime = 0;
          audio.play().catch(() => this.bindBgmUnlock());
        }
      });
      this.bgmAudio = audio;
    }

    const desiredSrc =
      type === 'the_last_deal'
        ? REAL_MUSIC_TRACKS[0]
        : type === 'the_velvet_table'
        ? REAL_MUSIC_TRACKS[1]
        : REAL_MUSIC_TRACKS[this.bgmPlaylistIndex % REAL_MUSIC_TRACKS.length];

    const audio = this.bgmAudio;
    this.initCtx();
    if (this.ctx) {
      this.ensureBgmGainRouting(audio);
    }

    const absoluteDesired = new URL(desiredSrc, window.location.origin).href;
    if (audio.src !== absoluteDesired) {
      audio.src = desiredSrc;
      audio.currentTime = 0;
    }
    audio.loop = type !== 'playlist';
    this.bgmActive = true;
    this.applyBgmVolume(true);
    if (this.ambientVolume <= 0.001) {
      // Keep audio paused/muted if user set volume to 0%
      return;
    }
    audio.play().catch(() => {
      this.bindBgmUnlock();
    });
  }

  private stopRealMusicTrack() {
    this.bgmActive = false;
    if (this.bgmGainNode && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmGainNode.gain.cancelScheduledValues(now);
      this.bgmGainNode.gain.setValueAtTime(0, now);
    }
    if (this.bgmAudio) {
      try {
        this.bgmAudio.muted = true;
        this.bgmAudio.pause();
      } catch {
        // Ignored
      }
    }
  }

  setAmbientVolume(vol: number) {
    this.ambientVolume = Math.max(0, Math.min(1, vol));
    this.initCtx();
    if (this.bgmAudio && this.ctx) {
      this.ensureBgmGainRouting(this.bgmAudio);
    }
    this.applyBgmVolume(true);
    if (this.ambientMasterGainNode && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientMasterGainNode.gain.cancelScheduledValues(now);
      this.ambientMasterGainNode.gain.setTargetAtTime(
        this.getTargetAmbientGain(),
        now,
        0.025
      );
    }
    if (this.musicEnabled && this.isRealMusicType(this.currentAmbientType) && this.bgmAudio) {
      if (this.ambientVolume <= 0.001) {
        this.bgmAudio.muted = true;
      } else if (this.bgmActive && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => this.bindBgmUnlock());
      }
    }
  }

  updateAmbientSettings(enabled: boolean, type?: AmbientType | string, volume?: number) {
    this.musicEnabled = enabled;
    if (type) this.currentAmbientType = type as AmbientType;
    if (typeof volume === 'number') this.ambientVolume = Math.max(0, Math.min(1, volume));
    this.applyBgmVolume();

    if (enabled) {
      this.startAmbientMusic();
    } else {
      this.stopAmbientMusic();
    }
  }

  syncAmbientSettings(enabled: boolean, type?: AmbientType | string, volume?: number) {
    const nextType = (type as AmbientType) || this.currentAmbientType;
    const typeChanged = nextType !== this.currentAmbientType;
    const enabledChanged = enabled !== this.musicEnabled;

    if (typeof volume === 'number') {
      this.setAmbientVolume(volume);
    }
    this.currentAmbientType = nextType;
    this.musicEnabled = enabled;

    const isPlayingAnything = Boolean(
      this.bgmActive || this.musicInterval || this.activeAmbientNodes.length > 0
    );

    if (!enabled) {
      if (enabledChanged || isPlayingAnything) {
        this.stopAmbientMusic();
      }
      return;
    }

    if (enabledChanged || typeChanged || !isPlayingAnything) {
      this.startAmbientMusic();
    }
  }

  vibrate(pattern: number | number[] = 20) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignored
      }
    }
  }

  private getWhiteNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.whiteNoiseBuffer) {
      const length = Math.floor(this.ctx.sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.whiteNoiseBuffer = buffer;
    }
    return this.whiteNoiseBuffer;
  }

  private getPinkNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.pinkNoiseBuffer) {
      const length = Math.floor(this.ctx.sampleRate * 1.2);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      let peak = 0.001;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const val = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        data[i] = val;
        const abs = Math.abs(val);
        if (abs > peak) peak = abs;
      }
      // Normalize softly to 0.72 peak to preserve clean headroom
      const norm = 0.72 / peak;
      for (let i = 0; i < length; i++) {
        data[i] *= norm;
      }
      this.pinkNoiseBuffer = buffer;
    }
    return this.pinkNoiseBuffer;
  }

  /**
   * 4.5s seamless stereo pink noise buffer (crossfaded edges = zero audible loop click)
   */
  private getSeamlessPinkAmbientBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.seamlessPinkAmbientBuffer) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 4.5);
      const fade = Math.floor(sr * 0.35);
      const buf = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const raw = new Float32Array(len + fade);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        let peak = 0.001;
        for (let i = 0; i < raw.length; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.016898;
          const v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
          b6 = w * 0.115926;
          raw[i] = v;
          const a = Math.abs(v);
          if (a > peak) peak = a;
        }
        const norm = 0.65 / peak;
        const data = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          if (i < fade) {
            const p = i / fade;
            const head = Math.sin(p * Math.PI * 0.5);
            const tail = Math.cos(p * Math.PI * 0.5);
            data[i] = (raw[i] * head + raw[len + i] * tail) * norm;
          } else {
            data[i] = raw[i] * norm;
          }
        }
      }
      this.seamlessPinkAmbientBuffer = buf;
    }
    return this.seamlessPinkAmbientBuffer;
  }

  /**
   * 5.0s seamless warm brown noise buffer (soft rain rumble, cozy room tone, wind bed)
   */
  private getBrownAmbientBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.brownAmbientBuffer) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 5.0);
      const fade = Math.floor(sr * 0.4);
      const buf = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const raw = new Float32Array(len + fade);
        let lastOut = 0;
        let peak = 0.001;
        for (let i = 0; i < raw.length; i++) {
          const w = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * w) / 1.02;
          raw[i] = lastOut;
          const a = Math.abs(lastOut);
          if (a > peak) peak = a;
        }
        const norm = 0.68 / peak;
        const data = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          if (i < fade) {
            const p = i / fade;
            const head = Math.sin(p * Math.PI * 0.5);
            const tail = Math.cos(p * Math.PI * 0.5);
            data[i] = (raw[i] * head + raw[len + i] * tail) * norm;
          } else {
            data[i] = raw[i] * norm;
          }
        }
      }
      this.brownAmbientBuffer = buf;
    }
    return this.brownAmbientBuffer;
  }

  private scheduleAmbientLoop(fn: () => number) {
    const step = () => {
      if (!this.musicEnabled || !this.ctx || !this.ambientMasterGainNode) return;
      const nextDelayMs = fn();
      const id = setTimeout(step, Math.max(80, nextDelayMs));
      this.ambientTimeouts.push(id);
      if (this.ambientTimeouts.length > 24) {
        this.ambientTimeouts = this.ambientTimeouts.slice(-12);
      }
    };
    const first = setTimeout(step, 180);
    this.ambientTimeouts.push(first);
  }

  private playNoiseBurst(opts: {
    buffer: AudioBuffer | null;
    startTime: number;
    duration: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd: number;
    q?: number;
    volume: number;
    attack?: number;
    randomOffset?: boolean;
    destination?: AudioNode;
    reverb?: number;
  }) {
    if (!this.ctx || !opts.buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = opts.buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.Q.setValueAtTime(opts.q ?? 1.4, opts.startTime);
    filter.frequency.setValueAtTime(opts.freqStart, opts.startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, opts.freqEnd),
      opts.startTime + opts.duration
    );

    const gain = this.ctx.createGain();
    const atk = opts.attack ?? Math.min(0.005, opts.duration * 0.2);
    gain.gain.setValueAtTime(0.0001, opts.startTime);
    gain.gain.linearRampToValueAtTime(opts.volume, opts.startTime + atk);
    gain.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(opts.destination || this.getSfxDest());
    if (opts.reverb) this.sendToReverb(gain, opts.reverb);

    const maxOffset = Math.max(0, opts.buffer.duration - opts.duration - 0.02);
    const offset = opts.randomOffset && maxOffset > 0 ? Math.random() * maxOffset : 0;

    src.start(opts.startTime, offset, opts.duration + 0.02);
  }

  /**
   * Solid oak/baize card-table body thump.
   */
  private playFeltThump(startTime: number, volume = 0.24, pitchScale = 1) {
    if (!this.ctx) return;

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime,
      duration: 0.058,
      filterType: 'lowpass',
      freqStart: 560 * pitchScale,
      freqEnd: 140 * pitchScale,
      q: 0.85,
      volume: volume * 0.9,
      attack: 0.0025,
      randomOffset: true,
    });

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165 * pitchScale, startTime);
    osc.frequency.exponentialRampToValueAtTime(62 * pitchScale, startTime + 0.048);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume * 0.72, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.058);

    osc.connect(gain);
    gain.connect(this.getSfxDest());
    osc.start(startTime);
    osc.stop(startTime + 0.065);
  }

  /**
   * Subtle resonant cardstock/wood transient so every card move has unmistakable
   * tactile presence on small mobile phone speakers without sounding electronic.
   */
  private playCardBodyPop(
    startTime: number,
    freqStart: number,
    freqEnd: number,
    duration: number,
    volume: number
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.getSfxDest());
    osc.start(startTime);
    osc.stop(startTime + duration + 0.012);
  }

  /**
   * Warm, clearly audible cardstock PICKUP / GRAB sound.
   */
  playCardGrab() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const j = this.jitter(0.08);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.052,
      filterType: 'bandpass',
      freqStart: 1350 * j,
      freqEnd: 2700 * j,
      q: 1.0,
      volume: 0.34,
      attack: 0.004,
      randomOffset: true,
    });
    this.playCardBodyPop(now, 380 * j, 640 * j, 0.036, 0.2);
  }

  /**
   * Realistic card DROP / RELEASE sound onto wooden/baize table.
   */
  playCardDrop(delaySec = 0, volume = 1) {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delaySec;
    const j = this.jitter(0.08);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.048,
      filterType: 'bandpass',
      freqStart: 2400 * j,
      freqEnd: 980 * j,
      q: 1.2,
      volume: 0.28 * volume,
      attack: 0.003,
      randomOffset: true,
    });

    this.playNoiseBurst({
      buffer: this.getWhiteNoiseBuffer(),
      startTime: now + 0.016,
      duration: 0.026,
      filterType: 'bandpass',
      freqStart: 2900 * j,
      freqEnd: 1150 * j,
      q: 1.6,
      volume: 0.22 * volume,
      attack: 0.0015,
      randomOffset: true,
      reverb: 0.16,
    });

    this.playCardBodyPop(now + 0.01, 580 * j, 220 * j, 0.038, 0.22 * volume);
    this.playFeltThump(now + 0.016, 0.28 * volume, j);
  }

  /**
   * Crisp cardstock brush while dragging across slots.
   */
  playCardTick() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const j = this.jitter(0.12);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.026,
      filterType: 'bandpass',
      freqStart: 2600 * j,
      freqEnd: 4200 * j,
      q: 1.8,
      volume: 0.2,
      attack: 0.002,
      randomOffset: true,
    });
    this.playCardBodyPop(now, 880 * j, 480 * j, 0.024, 0.15);
  }

  /**
   * Brisk linen slide across felt baize.
   */
  playCardSlide(delaySec = 0, volume = 0.09) {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delaySec;
    const j = this.jitter(0.1);
    const scale = Math.max(0.5, volume / 0.09);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.075,
      filterType: 'bandpass',
      freqStart: 2600 * j,
      freqEnd: 1020 * j,
      q: 1.5,
      volume: Math.min(0.32, 0.21 * scale),
      attack: 0.006,
      randomOffset: true,
    });

    this.playFeltThump(now + 0.028, Math.min(0.24, 0.14 * scale), j);
  }

  /**
   * Crisp two-packet riffle shuffle sound synchronized with the table shuffle animation.
   */
  playShuffleRiffle() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    this.duckMusic(0.7, 520);
    const base = this.ctx.currentTime;
    for (let i = 0; i < 11; i++) {
      const t = base + i * 0.028 + Math.random() * 0.004;
      this.playNoiseBurst({
        buffer: this.getWhiteNoiseBuffer(),
        startTime: t,
        duration: 0.024,
        filterType: 'bandpass',
        freqStart: 2200 + i * 160,
        freqEnd: 1150,
        q: 1.6,
        volume: 0.22 + i * 0.01,
        attack: 0.0015,
        randomOffset: true,
      });
      this.playCardBodyPop(t, 620 + i * 48, 280 + i * 18, 0.024, 0.15 + i * 0.006);
    }
    this.playCardBodyPop(base + 0.34, 420, 170, 0.048, 0.26);
    this.playFeltThump(base + 0.34, 0.32, 1.0);
  }

  /**
   * Single unmistakable cardstock deal sound for 1-by-1 dealing animation.
   */
  playDealCardTick(index = 0) {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const pitchMod = index % 2 === 0 ? 1.08 : 0.92;
    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.052,
      filterType: 'bandpass',
      freqStart: 2300 * pitchMod,
      freqEnd: 1150 * pitchMod,
      q: 1.15,
      volume: 0.3,
      attack: 0.003,
      randomOffset: true,
    });
    this.playCardBodyPop(now, 610 * pitchMod, 250 * pitchMod, 0.036, 0.24);
    this.playFeltThump(now + 0.018, 0.22, pitchMod);
  }

  /**
   * Crisp flip-and-snap sound when turning the first Pozo card face up.
   */
  playCardFlipToDiscard() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.072,
      filterType: 'bandpass',
      freqStart: 1500,
      freqEnd: 3100,
      q: 1.1,
      volume: 0.34,
      attack: 0.004,
      randomOffset: true,
    });
    this.playCardBodyPop(now, 360, 760, 0.044, 0.22);
    this.playCardBodyPop(now + 0.055, 680, 260, 0.046, 0.28);
    this.playFeltThump(now + 0.055, 0.34, 1.02);
    this.vibrate(14);
  }

  /**
   * Authentic deck riffle shuffle + rhythmic dealing cascade.
   */
  playDealingRound() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    this.playShuffleRiffle();
    this.clearDealingTimeouts();
    const dealTimes = [0.42, 0.56, 0.70, 0.84, 0.98];
    dealTimes.forEach((sec, idx) => {
      const id = setTimeout(() => {
        if (!this.soundEnabled || this.isHidden()) return;
        this.playDealCardTick(idx);
      }, sec * 1000);
      this.dealingTimeouts.push(id);
    });

    this.vibrate([12, 24, 12, 24, 15]);
  }

  /**
   * Realistic metallic gold coins / poker chips clinking onto a wooden table.
   */
  playCoinShower() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const pitches = [2093, 2489, 2793.8, 3136, 3520, 4186];
    const now = this.ctx.currentTime;

    for (let i = 0; i < 14; i++) {
      const t = now + i * 0.052 + Math.random() * 0.02;
      const baseFreq = pitches[Math.floor(Math.random() * pitches.length)];
      this.playSingleCoinClink(t, baseFreq, 0.12 * (0.75 + Math.random() * 0.4));
      if (i % 3 === 0) {
        // Secondary bounce clink
        this.playSingleCoinClink(t + 0.045, baseFreq * 1.06, 0.065);
      }
    }

    this.vibrate([30, 22, 45]);
  }

  private playSingleCoinClink(startTime: number, freq: number, volume: number) {
    if (!this.ctx) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.756, startTime);
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 5.14, startTime);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.35, startTime);
    const g3 = this.ctx.createGain();
    g3.gain.setValueAtTime(0.18, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.28);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    osc3.connect(g3);
    g3.connect(gain);
    gain.connect(this.getSfxDest());
    this.sendToReverb(gain, 0.45);

    osc1.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);
    osc1.stop(startTime + 0.3);
    osc2.stop(startTime + 0.3);
    osc3.stop(startTime + 0.3);
  }

  playShuffle() {
    this.playDealingRound();
  }

  /**
   * Crisp, natural card draw off the top of the deck or discard pile.
   */
  playCardDraw() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const j = this.jitter(0.08);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.068,
      filterType: 'bandpass',
      freqStart: 1500 * j,
      freqEnd: 2950 * j,
      q: 1.05,
      volume: 0.38,
      attack: 0.004,
      randomOffset: true,
    });
    this.playCardBodyPop(now, 420 * j, 820 * j, 0.044, 0.24);
  }

  /**
   * Realistic card discard: brisk flip toss + crisp slap on the discard stack.
   */
  playCardDiscard() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const j = this.jitter(0.08);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.064,
      filterType: 'bandpass',
      freqStart: 2700 * j,
      freqEnd: 1120 * j,
      q: 1.2,
      volume: 0.36,
      attack: 0.004,
      randomOffset: true,
    });

    this.playNoiseBurst({
      buffer: this.getWhiteNoiseBuffer(),
      startTime: now + 0.022,
      duration: 0.032,
      filterType: 'bandpass',
      freqStart: 3100 * j,
      freqEnd: 1280 * j,
      q: 1.4,
      volume: 0.28,
      attack: 0.0015,
      randomOffset: true,
      reverb: 0.16,
    });

    this.playCardBodyPop(now + 0.015, 520 * j, 190 * j, 0.048, 0.28);
    this.playFeltThump(now + 0.022, 0.34, j);
  }

  /**
   * Crisp cardstock/button tap (heard clearly when selecting hand cards).
   */
  playCardClick() {
    if (!this.soundEnabled || this.isHidden()) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const j = this.jitter(0.1);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.032,
      filterType: 'lowpass',
      freqStart: 1950 * j,
      freqEnd: 680 * j,
      q: 0.85,
      volume: 0.26,
      attack: 0.002,
      randomOffset: true,
    });
    this.playCardBodyPop(now, 560 * j, 280 * j, 0.032, 0.22);
  }

  /**
   * Classic mechanical clock tick-tock for the final 10 seconds of a turn.
   * Clean wooden escapement impulse that cuts through clearly without clipping.
   */
  playTimerTick(secondsLeft: number) {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const isEven = secondsLeft % 2 === 0;
    const isUrgent = secondsLeft <= 3;
    const baseFreq = isEven ? (isUrgent ? 1180 : 1020) : (isUrgent ? 960 : 820);
    const vol = isUrgent ? 0.24 : 0.17;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, now + 0.024);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(gain);
    gain.connect(this.getSfxDest());
    osc.start(now);
    osc.stop(now + 0.042);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime: now,
      duration: 0.014,
      filterType: 'bandpass',
      freqStart: isEven ? 2600 : 2100,
      freqEnd: 1200,
      q: 3.2,
      volume: isUrgent ? 0.15 : 0.1,
      attack: 0.001,
      randomOffset: true,
    });

    if (isUrgent) {
      this.vibrate(14);
    }
  }

  /**
   * Soft double-tap alert when the turn countdown reaches zero and auto-action fires.
   */
  playTimerExpired() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [520, 415].forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.getSfxDest());
      osc.start(t);
      osc.stop(t + 0.2);
    });
    this.vibrate([24, 24, 30]);
  }

  /**
   * Realistic meld fan: 4 rapid cardstock slaps + confident warm acoustic guitar chord strum.
   */
  playMeld() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    this.duckMusic(0.65, 950);
    [0, 0.052, 0.106, 0.162].forEach((offset, idx) => {
      this.playCardDrop(offset, idx === 3 ? 0.9 : 0.65 + idx * 0.06);
    });

    const now = this.ctx.currentTime + 0.09;
    // Bright Cmaj9/G acoustic guitar flourish confirming the meld
    [196.0, 293.66, 392.0, 493.88, 659.25].forEach((freq, i) => {
      this.playGuitarPluck(freq, now + i * 0.028, 0.85, 0.18, this.getSfxDest(), true);
    });

    this.vibrate([22, 24, 34]);
  }

  /**
   * Realistic pegging sound: quick slide + solid snap + subtle bright chime confirmation.
   */
  playAddToMeld() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    this.playCardSlide(0, 0.115);
    this.playCardDrop(0.038, 1.05);
    const now = this.ctx.currentTime + 0.055;
    this.playGuitarPluck(523.25, now, 0.45, 0.16, this.getSfxDest(), true);
    this.playGuitarPluck(659.25, now + 0.045, 0.5, 0.15, this.getSfxDest(), true);
    this.vibrate(22);
  }

  /**
   * Solid muted wooden double-knock when a move isn't valid.
   */
  playError() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this.playFeltThump(now, 0.34, 0.94);
    this.playFeltThump(now + 0.095, 0.28, 0.78);
    this.vibrate([35, 30, 35]);
  }

  /**
   * Crisp joyous card-game flourish when completing a play.
   */
  playSparkleCelebration() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Light celebratory guitar arpeggio + sparkle chimes
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, idx) => {
      this.playGuitarPluck(freq, now + idx * 0.048, 0.65, 0.18, this.getSfxDest(), true);
      if (idx >= 2) {
        this.playSingleCoinClink(now + idx * 0.058, freq * 2, 0.055);
      }
    });
    this.vibrate([25, 20, 35]);
  }

  /**
   * Realistic winning-hand celebration: quick card sweep + warm chord strum + gentle coin clinks.
   */
  playRoundComplete() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    this.duckMusic(0.5, 1600);
    const now = this.ctx.currentTime;
    // Fast victorious card fan sweep
    [0, 0.04, 0.08].forEach((off) => this.playCardSlide(off, 0.085));

    // Warm acoustic triumphal progression (G -> Cmaj9)
    [261.63, 329.63, 392.0, 493.88, 523.25].forEach((freq, idx) => {
      this.playWarmKeyNote(freq, now + 0.08 + idx * 0.068, 0.95, 0.22, this.getSfxDest(), true);
    });
    [196.0, 293.66, 392.0, 493.88, 587.33].forEach((freq, idx) => {
      this.playGuitarPluck(freq, now + 0.26 + idx * 0.025, 1.05, 0.17, this.getSfxDest(), true);
    });
    [2093, 2637, 3136].forEach((f, i) => {
      this.playSingleCoinClink(now + 0.34 + i * 0.08, f, 0.06);
    });
  }

  /**
   * Full match victory fanfare: rhythmic chord strums, sparkling coins, and bold final chord.
   */
  playVictory() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    this.duckMusic(0.42, 2600);
    const now = this.ctx.currentTime;
    const steps = [
      { t: 0.0, notes: [196.0, 246.94, 293.66, 392.0], d: 0.34 },
      { t: 0.19, notes: [246.94, 293.66, 392.0, 493.88], d: 0.34 },
      { t: 0.38, notes: [293.66, 392.0, 493.88, 587.33], d: 0.36 },
      { t: 0.58, notes: [196.0, 293.66, 392.0, 493.88, 587.33, 783.99], d: 1.35 },
    ];

    steps.forEach((step, sIdx) => {
      step.notes.forEach((f, i) => {
        const hit = now + step.t + i * 0.018;
        this.playWarmKeyNote(f, hit, step.d, sIdx === 3 ? 0.24 : 0.19, this.getSfxDest(), true);
        if (i < 4) {
          this.playGuitarPluck(f, hit + 0.01, step.d * 0.9, 0.18, this.getSfxDest(), true);
        }
      });
    });

    this.playCoinShower();
    this.vibrate([60, 40, 80, 40, 120]);
  }

  /**
   * Tasteful warm minor descending cadence on match defeat.
   */
  playDefeat() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const melody = [
      { f: 329.63, t: 0.0, d: 0.38 },
      { f: 293.66, t: 0.22, d: 0.38 },
      { f: 261.63, t: 0.44, d: 0.42 },
      { f: 220.0, t: 0.68, d: 0.85 },
    ];

    melody.forEach((note) => {
      this.playWarmKeyNote(note.f, now + note.t, note.d, 0.2, this.getSfxDest(), true);
    });
    this.playFeltThump(now + 0.68, 0.18, 0.78);
  }

  /**
   * Achievement unlocked warm chord.
   */
  playFanfare() {
    if (!this.soundEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    this.duckMusic(0.58, 1300);
    const now = this.ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      this.playWarmKeyNote(freq, now + i * 0.085, 0.72, 0.18, this.getSfxDest(), true);
      this.playSingleCoinClink(now + 0.18 + i * 0.075, freq * 4, 0.045);
    });
    this.vibrate([25, 25, 50]);
  }

  /**
   * Rich felt studio piano / Rhodes note with subtle hammer transient & harmonics.
   */
  private playWarmKeyNote(
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    destination: AudioNode,
    withReverb = true
  ) {
    if (!this.ctx) return;

    const oscFund = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();

    oscFund.type = 'sine';
    oscFund.frequency.setValueAtTime(freq, startTime);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    osc2.detune.setValueAtTime((Math.random() - 0.5) * 5, startTime);
    g2.gain.setValueAtTime(0.32, startTime);

    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, startTime);
    osc3.detune.setValueAtTime((Math.random() - 0.5) * 7, startTime);
    g3.gain.setValueAtTime(0.11, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3600, freq * 5.2), startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(480, freq * 1.9),
      startTime + duration
    );
    filter.Q.setValueAtTime(0.85, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(volume * 0.48, startTime + duration * 0.32);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscFund.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    if (withReverb) this.sendToReverb(gain, 0.28);

    // Subtle felt hammer click
    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime,
      duration: 0.016,
      filterType: 'bandpass',
      freqStart: Math.min(3200, freq * 4),
      freqEnd: 900,
      q: 1.8,
      volume: volume * 0.14,
      attack: 0.002,
      randomOffset: true,
      destination,
    });

    oscFund.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);
    const stopAt = startTime + duration + 0.05;
    oscFund.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  /**
   * Warm acoustic nylon-string guitar pluck with wooden body resonance & pick attack.
   */
  private playGuitarPluck(
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    destination: AudioNode,
    withReverb = true
  ) {
    if (!this.ctx) return;

    const oscBody = this.ctx.createOscillator();
    const oscBright = this.ctx.createOscillator();
    const brightGain = this.ctx.createGain();
    const bodyRes = this.ctx.createBiquadFilter();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscBody.type = 'triangle';
    oscBody.frequency.setValueAtTime(freq, startTime);
    oscBody.detune.setValueAtTime((Math.random() - 0.5) * 4, startTime);

    oscBright.type = 'sawtooth';
    oscBright.frequency.setValueAtTime(freq, startTime);
    brightGain.gain.setValueAtTime(0.28, startTime);
    brightGain.gain.exponentialRampToValueAtTime(0.06, startTime + duration * 0.5);

    bodyRes.type = 'peaking';
    bodyRes.frequency.setValueAtTime(220, startTime);
    bodyRes.Q.setValueAtTime(1.5, startTime);
    bodyRes.gain.setValueAtTime(3.5, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 6.5), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.9), startTime + duration);
    filter.Q.setValueAtTime(1.0, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(volume * 0.36, startTime + duration * 0.28);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscBody.connect(bodyRes);
    oscBright.connect(brightGain);
    brightGain.connect(bodyRes);
    bodyRes.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    if (withReverb) this.sendToReverb(gain, 0.3);

    // Subtle nylon fingernail pluck transient
    this.playNoiseBurst({
      buffer: this.getWhiteNoiseBuffer(),
      startTime,
      duration: 0.014,
      filterType: 'bandpass',
      freqStart: Math.min(4200, freq * 5.5),
      freqEnd: 1600,
      q: 2.2,
      volume: volume * 0.16,
      attack: 0.001,
      randomOffset: true,
      destination,
    });

    oscBody.start(startTime);
    oscBright.start(startTime);
    oscBody.stop(startTime + duration + 0.04);
    oscBright.stop(startTime + duration + 0.04);
  }

  /**
   * Expressive Argentine bandoneon / reed melody voice with gentle vibrato.
   */
  private playBandoneonNote(
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    destination: AudioNode
  ) {
    if (!this.ctx) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const formant = this.ctx.createBiquadFilter();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq, startTime);
    osc2.detune.setValueAtTime(6.5, startTime);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, startTime);
    lfoGain.gain.setValueAtTime(freq * 0.007, startTime);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(Math.min(2000, freq * 2.6), startTime);
    formant.Q.setValueAtTime(1.1, startTime);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.075);
    gain.gain.setValueAtTime(volume * 0.85, startTime + Math.max(0.09, duration * 0.7));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(formant);
    osc2.connect(formant);
    formant.connect(lp);
    lp.connect(gain);
    gain.connect(destination);
    this.sendToReverb(gain, 0.36);

    osc1.start(startTime);
    osc2.start(startTime);
    lfo.start(startTime);
    const stopAt = startTime + duration + 0.06;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
  }

  /**
   * Warm acoustic upright bass pluck with wooden finger attack.
   */
  private playWarmBassNote(freq: number, startTime: number, duration: number, destination: AudioNode) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    g2.gain.setValueAtTime(0.32, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, startTime);
    filter.frequency.exponentialRampToValueAtTime(190, startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.32, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
  }

  /**
   * Authentic brushed snare swish for salon lounge & bossa groove.
   */
  private playBrushWhisper(startTime: number, volume: number, destination: AudioNode) {
    if (!this.ctx) return;
    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime,
      duration: 0.2,
      filterType: 'bandpass',
      freqStart: 3600 + (Math.random() - 0.5) * 500,
      freqEnd: 2600,
      q: 1.0,
      volume,
      attack: 0.025,
      randomOffset: true,
      destination,
      reverb: 0.22,
    });
  }

  /**
   * Crisp wooden bossa cross-stick rim click.
   */
  private playRimClick(startTime: number, volume: number, destination: AudioNode) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, startTime);
    osc.frequency.exponentialRampToValueAtTime(420, startTime + 0.025);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.032);

    osc.connect(gain);
    gain.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + 0.038);

    this.playNoiseBurst({
      buffer: this.getWhiteNoiseBuffer(),
      startTime,
      duration: 0.015,
      filterType: 'bandpass',
      freqStart: 2400,
      freqEnd: 1500,
      q: 3.0,
      volume: volume * 0.45,
      attack: 0.001,
      randomOffset: true,
      destination,
    });
  }

  /**
   * Argentine Bombo Legüero hit (parche deep drum or aro wooden rim).
   */
  private playBomboHit(startTime: number, isRim: boolean, volume: number, destination: AudioNode) {
    if (!this.ctx) return;
    if (isRim) {
      this.playRimClick(startTime, volume * 0.72, destination);
      return;
    }
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, startTime);
    osc.frequency.exponentialRampToValueAtTime(54, startTime + 0.16);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);

    osc.connect(gain);
    gain.connect(destination);
    this.sendToReverb(gain, 0.24);
    osc.start(startTime);
    osc.stop(startTime + 0.26);

    this.playNoiseBurst({
      buffer: this.getPinkNoiseBuffer(),
      startTime,
      duration: 0.06,
      filterType: 'lowpass',
      freqStart: 420,
      freqEnd: 110,
      q: 0.9,
      volume: volume * 0.3,
      attack: 0.003,
      randomOffset: true,
      destination,
    });
  }

  private startAmbientMusic() {
    if (!this.musicEnabled) return;
    const type = this.currentAmbientType;

    if (this.isRealMusicType(type)) {
      this.stopAmbientNodesOnly();
      this.playRealMusicTrack(type);
      return;
    }

    this.initCtx();
    if (!this.ctx) return;

    this.stopAmbientMusic();

    this.ambientMasterGainNode = this.ctx.createGain();
    this.ambientMasterGainNode.gain.setValueAtTime(
      this.getTargetAmbientGain(),
      this.ctx.currentTime
    );
    this.ambientMasterGainNode.connect(this.masterBus || this.ctx.destination);

    if (type === 'tradicional') {
      // Salón de Cartas: rich jazz-bossa lounge (Dm9 -> G13 -> Cmaj9 -> A7b13)
      const progression = [
        { bass: 146.83, chord: [261.63, 329.63, 349.23, 440.0], top: [523.25, 659.25, 587.33] },
        { bass: 196.0, chord: [246.94, 329.63, 440.0, 349.23], top: [493.88, 587.33, 659.25] },
        { bass: 130.81, chord: [246.94, 293.66, 329.63, 392.0], top: [493.88, 659.25, 783.99] },
        { bass: 110.0, chord: [220.0, 277.18, 349.23, 392.0], top: [440.0, 523.25, 554.37] },
      ];

      let barIdx = 0;
      const barMs = 3100;
      const playBar = () => {
        if (!this.musicEnabled || !this.ctx || !this.ambientMasterGainNode) return;
        const bar = progression[barIdx % progression.length];
        const t0 = this.ctx.currentTime + 0.03;
        const dest = this.ambientMasterGainNode;

        this.playWarmBassNote(bar.bass, t0, 1.45, dest);
        this.playWarmBassNote(bar.bass * 1.5, t0 + 1.55, 1.0, dest);
        this.playWarmBassNote(bar.bass, t0 + 2.45, 0.55, dest);

        bar.chord.forEach((freq, i) => {
          this.playWarmKeyNote(freq, t0 + i * 0.032 + Math.random() * 0.012, 2.65, 0.16, dest);
        });

        // Subtle second comp hit for authentic lounge bounce
        bar.chord.slice(0, 3).forEach((freq, i) => {
          this.playWarmKeyNote(freq, t0 + 1.85 + i * 0.02, 1.15, 0.11, dest);
        });

        // Expressive gentle top melody
        const noteA = bar.top[barIdx % bar.top.length];
        const noteB = bar.top[(barIdx + 1) % bar.top.length];
        this.playWarmKeyNote(noteA, t0 + 0.78, 1.15, 0.125, dest);
        this.playWarmKeyNote(noteB, t0 + 2.25, 1.05, 0.11, dest);

        this.playBrushWhisper(t0 + 0.77, 0.09, dest);
        this.playBrushWhisper(t0 + 1.55, 0.055, dest);
        this.playBrushWhisper(t0 + 2.32, 0.085, dest);
        this.playRimClick(t0 + 1.55, 0.065, dest);

        barIdx++;
      };

      playBar();
      this.musicInterval = setInterval(playBar, barMs);
    } else if (type === 'tango_salon') {
      // Milonga Nocturna: classic Am -> Dm -> E7 -> Am with real bandoneón & nylon guitar!
      const progression = [
        { bass: [110.0, 164.81, 130.81], chord: [220.0, 261.63, 329.63], melody: [440.0, 523.25, 493.88, 440.0] },
        { bass: [146.83, 174.61, 220.0], chord: [293.66, 349.23, 440.0], melody: [587.33, 523.25, 440.0, 349.23] },
        { bass: [123.47, 164.81, 196.0], chord: [246.94, 311.13, 392.0], melody: [493.88, 622.25, 587.33, 493.88] },
        { bass: [110.0, 164.81, 110.0], chord: [220.0, 261.63, 329.63], melody: [523.25, 493.88, 440.0, 329.63] },
      ];

      let barIdx = 0;
      const barMs = 2400;
      const playBar = () => {
        if (!this.musicEnabled || !this.ctx || !this.ambientMasterGainNode) return;
        const bar = progression[barIdx % progression.length];
        const t0 = this.ctx.currentTime + 0.03;
        const dest = this.ambientMasterGainNode;

        // Characteristic 3-3-2 milonga bassline
        this.playWarmBassNote(bar.bass[0], t0, 0.85, dest);
        this.playWarmBassNote(bar.bass[1], t0 + 0.9, 0.55, dest);
        this.playWarmBassNote(bar.bass[2], t0 + 1.5, 0.8, dest);

        // Nylon guitar rhythmic rasgueo
        bar.chord.forEach((f, idx) => {
          this.playGuitarPluck(f, t0 + 0.3 + idx * 0.016, 0.55, 0.16, dest);
          this.playGuitarPluck(f, t0 + 1.2 + idx * 0.014, 0.45, 0.14, dest);
          this.playGuitarPluck(f, t0 + 1.95 + idx * 0.015, 0.42, 0.12, dest);
        });

        // Expressive bandoneón melody
        bar.melody.forEach((f, i) => {
          const offset = i * 0.58 + (i % 2 === 1 ? 0.03 : 0);
          this.playBandoneonNote(f, t0 + offset, 0.62, 0.15, dest);
        });

        barIdx++;
      };

      playBar();
      this.musicInterval = setInterval(playBar, barMs);
    } else if (type === 'bossa_club') {
      // Noche de Bossa: Fmaj7 -> G7 -> Em7 -> Am7 with nylon clave, bass & rim click
      const progression = [
        { bass: [87.31, 130.81], chord: [261.63, 329.63, 349.23, 440.0], melody: [523.25, 659.25, 587.33] },
        { bass: [98.0, 146.83], chord: [246.94, 293.66, 349.23, 440.0], melody: [587.33, 523.25, 493.88] },
        { bass: [82.41, 123.47], chord: [246.94, 293.66, 329.63, 392.0], melody: [493.88, 587.33, 523.25] },
        { bass: [110.0, 164.81], chord: [220.0, 261.63, 329.63, 392.0], melody: [440.0, 523.25, 493.88] },
      ];

      let barIdx = 0;
      const barMs = 2800;
      const playBar = () => {
        if (!this.musicEnabled || !this.ctx || !this.ambientMasterGainNode) return;
        const bar = progression[barIdx % progression.length];
        const t0 = this.ctx.currentTime + 0.03;
        const dest = this.ambientMasterGainNode;

        this.playWarmBassNote(bar.bass[0], t0, 0.95, dest);
        this.playWarmBassNote(bar.bass[1], t0 + 1.05, 0.45, dest);
        this.playWarmBassNote(bar.bass[0], t0 + 1.4, 0.9, dest);
        this.playWarmBassNote(bar.bass[1], t0 + 2.45, 0.4, dest);

        [0, 0.7, 1.75].forEach((hit, hIdx) => {
          bar.chord.forEach((f, i) => {
            this.playGuitarPluck(
              f,
              t0 + hit + i * 0.014,
              hIdx === 1 ? 0.55 : 0.85,
              hIdx === 0 ? 0.145 : 0.12,
              dest
            );
          });
        });

        [0.35, 1.4, 2.1].forEach((off, i) => {
          this.playWarmKeyNote(bar.melody[i], t0 + off, 0.95, 0.14, dest);
        });

        [0, 1.05, 1.75].forEach((hit) => this.playRimClick(t0 + hit, 0.11, dest));
        [0.35, 1.05, 1.75, 2.45].forEach((b) => this.playBrushWhisper(t0 + b, 0.075, dest));

        barIdx++;
      };

      playBar();
      this.musicInterval = setInterval(playBar, barMs);
    } else if (type === 'piano_clasico') {
      // Piano del Club: warm 3/4 waltz arpeggios
      const progression = [
        { bass: 130.81, arp: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63], top: 659.25 },
        { bass: 110.0, arp: [220.0, 261.63, 329.63, 440.0, 329.63, 261.63], top: 523.25 },
        { bass: 87.31, arp: [220.0, 261.63, 349.23, 440.0, 349.23, 261.63], top: 587.33 },
        { bass: 98.0, arp: [246.94, 293.66, 392.0, 493.88, 392.0, 293.66], top: 587.33 },
      ];

      let barIdx = 0;
      const barMs = 2700;
      const playBar = () => {
        if (!this.musicEnabled || !this.ctx || !this.ambientMasterGainNode) return;
        const bar = progression[barIdx % progression.length];
        const t0 = this.ctx.currentTime + 0.03;
        const dest = this.ambientMasterGainNode;

        this.playWarmKeyNote(bar.bass, t0, 2.45, 0.22, dest);
        bar.arp.forEach((f, idx) => {
          this.playWarmKeyNote(
            f,
            t0 + idx * 0.44,
            1.15,
            idx === 0 ? 0.16 : 0.135,
            dest
          );
        });
        this.playWarmKeyNote(bar.top, t0 + 0.88, 1.5, 0.165, dest);

        barIdx++;
      };

      playBar();
      this.musicInterval = setInterval(playBar, barMs);
    } else if (type === 'folklore_pena') {
      // Guitarra de Peña: authentic Argentine zamba guitar + Bombo Legüero!
      const progression = [
        { bass: 82.41, strings: [164.81, 196.0, 246.94, 329.63], top: [392.0, 329.63] },
        { bass: 110.0, strings: [164.81, 220.0, 261.63, 329.63], top: [440.0, 392.0] },
        { bass: 146.83, strings: [220.0, 261.63, 293.66, 369.99], top: [440.0, 369.99] },
        { bass: 98.0, strings: [196.0, 246.94, 293.66, 392.0], top: [493.88, 392.0] },
        { bass: 123.47, strings: [185.0, 246.94, 311.13, 392.0], top: [493.88, 440.0] },
        { bass: 82.41, strings: [164.81, 196.0, 246.94, 329.63], top: [329.63, 246.94] },
      ];

      let barIdx = 0;
      const barMs = 3000;
      const playBar = () => {
        if (!this.musicEnabled || !this.ctx || !this.ambientMasterGainNode) return;
        const bar = progression[barIdx % progression.length];
        const t0 = this.ctx.currentTime + 0.03;
        const dest = this.ambientMasterGainNode;

        // 6/8 zamba bombo pattern (aro - parche - parche)
        this.playBomboHit(t0, true, 0.16, dest);
        this.playBomboHit(t0 + 0.98, false, 0.2, dest);
        this.playBomboHit(t0 + 1.5, true, 0.14, dest);
        this.playBomboHit(t0 + 2.48, false, 0.22, dest);

        this.playGuitarPluck(bar.bass, t0, 1.4, 0.22, dest);
        this.playGuitarPluck(bar.bass * 1.5, t0 + 1.5, 1.2, 0.18, dest);

        [0.24, 0.52, 0.92, 1.2, 1.76, 2.08, 2.48].forEach((step, idx) => {
          const note = bar.strings[idx % bar.strings.length];
          this.playGuitarPluck(note, t0 + step, 0.95, 0.165, dest);
        });

        this.playGuitarPluck(bar.top[0], t0 + 0.55, 1.15, 0.17, dest);
        this.playGuitarPluck(bar.top[1], t0 + 2.0, 1.15, 0.155, dest);

        barIdx++;
      };

      playBar();
      this.musicInterval = setInterval(playBar, barMs);
    } else if (type === 'viento') {
      // Viento Pampero: dual organic stereo wind beds with slow breathing gusts
      const brownBuf = this.getBrownAmbientBuffer();
      const pinkBuf = this.getSeamlessPinkAmbientBuffer();
      if (brownBuf && pinkBuf) {
        const dest = this.ambientMasterGainNode;
        const lowNoise = this.ctx.createBufferSource();
        lowNoise.buffer = brownBuf;
        lowNoise.loop = true;
        const lowFilter = this.ctx.createBiquadFilter();
        lowFilter.type = 'lowpass';
        lowFilter.frequency.setValueAtTime(240, this.ctx.currentTime);
        const lowGain = this.ctx.createGain();
        lowGain.gain.setValueAtTime(0.32, this.ctx.currentTime);
        lowNoise.connect(lowFilter);
        lowFilter.connect(lowGain);
        lowGain.connect(dest);
        lowNoise.start();

        const breezeNoise = this.ctx.createBufferSource();
        breezeNoise.buffer = pinkBuf;
        breezeNoise.loop = true;
        const breezeFilter = this.ctx.createBiquadFilter();
        breezeFilter.type = 'bandpass';
        breezeFilter.frequency.setValueAtTime(340, this.ctx.currentTime);
        breezeFilter.Q.setValueAtTime(0.95, this.ctx.currentTime);
        const breezeGain = this.ctx.createGain();
        breezeGain.gain.setValueAtTime(0.11, this.ctx.currentTime);
        breezeNoise.connect(breezeFilter);
        breezeFilter.connect(breezeGain);
        breezeGain.connect(dest);
        breezeNoise.start();

        this.activeAmbientNodes.push(
          lowNoise,
          lowFilter,
          lowGain,
          breezeNoise,
          breezeFilter,
          breezeGain
        );

        this.scheduleAmbientLoop(() => {
          const ctx = this.ctx!;
          const dur = 3.2 + Math.random() * 3.8;
          const gustFreq = 210 + Math.random() * 360;
          const gustVol = 0.06 + Math.random() * 0.12;
          breezeFilter.frequency.setTargetAtTime(gustFreq, ctx.currentTime, dur * 0.45);
          breezeGain.gain.setTargetAtTime(gustVol, ctx.currentTime, dur * 0.5);
          lowFilter.frequency.setTargetAtTime(170 + Math.random() * 140, ctx.currentTime, dur * 0.55);
          return dur * 1000;
        });
      }
    } else if (type === 'cafe') {
      // Café de Bodegón: warm distant room murmur + rare soft ceramic cup clink
      const brownBuf = this.getBrownAmbientBuffer();
      const pinkBuf = this.getSeamlessPinkAmbientBuffer();
      if (brownBuf && pinkBuf) {
        const dest = this.ambientMasterGainNode;
        const roomNoise = this.ctx.createBufferSource();
        roomNoise.buffer = brownBuf;
        roomNoise.loop = true;
        const roomFilter = this.ctx.createBiquadFilter();
        roomFilter.type = 'lowpass';
        roomFilter.frequency.setValueAtTime(320, this.ctx.currentTime);
        const roomGain = this.ctx.createGain();
        roomGain.gain.setValueAtTime(0.28, this.ctx.currentTime);
        roomNoise.connect(roomFilter);
        roomFilter.connect(roomGain);
        roomGain.connect(dest);
        roomNoise.start();

        const murmurNoise = this.ctx.createBufferSource();
        murmurNoise.buffer = pinkBuf;
        murmurNoise.loop = true;
        const murmurFilter = this.ctx.createBiquadFilter();
        murmurFilter.type = 'bandpass';
        murmurFilter.frequency.setValueAtTime(520, this.ctx.currentTime);
        murmurFilter.Q.setValueAtTime(0.75, this.ctx.currentTime);
        const murmurGain = this.ctx.createGain();
        murmurGain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        murmurNoise.connect(murmurFilter);
        murmurFilter.connect(murmurGain);
        murmurGain.connect(dest);
        murmurNoise.start();

        this.activeAmbientNodes.push(
          roomNoise,
          roomFilter,
          roomGain,
          murmurNoise,
          murmurFilter,
          murmurGain
        );

        this.scheduleAmbientLoop(() => {
          const ctx = this.ctx!;
          const now = ctx.currentTime;
          // Gentle ebb & flow of distant conversation murmur
          murmurFilter.frequency.setTargetAtTime(380 + Math.random() * 280, now, 1.4);
          murmurGain.gain.setTargetAtTime(0.035 + Math.random() * 0.055, now, 1.6);

          // Occasional subtle muffled porcelain cup/saucer clink (not a raw sine beep)
          if (Math.random() > 0.58) {
            const base = 1850 + Math.random() * 650;
            [1, 1.62].forEach((mult, idx) => {
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(base * mult, now);
              const vol = idx === 0 ? 0.018 : 0.008;
              g.gain.setValueAtTime(0.0001, now);
              g.gain.linearRampToValueAtTime(vol, now + 0.003);
              g.gain.exponentialRampToValueAtTime(0.0001, now + (idx === 0 ? 0.16 : 0.08));
              osc.connect(g);
              g.connect(dest);
              this.sendToReverb(g, 0.35);
              osc.start(now);
              osc.stop(now + 0.18);
            });
          }
          return 2600 + Math.random() * 3800;
        });
      }
    } else if (type === 'biblioteca') {
      // Biblioteca y Papel: serene warm room silence + rare soft page turn
      const brownBuf = this.getBrownAmbientBuffer();
      if (brownBuf) {
        const dest = this.ambientMasterGainNode;
        const noise = this.ctx.createBufferSource();
        noise.buffer = brownBuf;
        noise.loop = true;

        const lowpass = this.ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(220, this.ctx.currentTime);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.22, this.ctx.currentTime);

        noise.connect(lowpass);
        lowpass.connect(gain);
        gain.connect(dest);
        noise.start();

        this.activeAmbientNodes.push(noise, lowpass, gain);

        this.scheduleAmbientLoop(() => {
          const ctx = this.ctx!;
          this.playNoiseBurst({
            buffer: this.getSeamlessPinkAmbientBuffer(),
            startTime: ctx.currentTime,
            duration: 0.24 + Math.random() * 0.16,
            filterType: 'bandpass',
            freqStart: 1200 + Math.random() * 450,
            freqEnd: 750,
            q: 1.6,
            volume: 0.032,
            attack: 0.055,
            randomOffset: true,
            destination: dest,
            reverb: 0.28,
          });
          return 5500 + Math.random() * 5500;
        });
      }
    } else if (type === 'lluvia') {
      // Lluvia en la Galería: warm stereo rainfall + organic non-robotic water droplets
      const brownBuf = this.getBrownAmbientBuffer();
      const pinkBuf = this.getSeamlessPinkAmbientBuffer();
      if (brownBuf && pinkBuf) {
        const dest = this.ambientMasterGainNode;

        // Warm low rainfall bed (steady soothing roar outside)
        const lowRain = this.ctx.createBufferSource();
        lowRain.buffer = brownBuf;
        lowRain.loop = true;
        const lowFilter = this.ctx.createBiquadFilter();
        lowFilter.type = 'lowpass';
        lowFilter.frequency.setValueAtTime(380, this.ctx.currentTime);
        const lowGain = this.ctx.createGain();
        lowGain.gain.setValueAtTime(0.32, this.ctx.currentTime);
        lowRain.connect(lowFilter);
        lowFilter.connect(lowGain);
        lowGain.connect(dest);
        lowRain.start();

        // Soft gentle rain-on-leaves/gallery hiss
        const softRain = this.ctx.createBufferSource();
        softRain.buffer = pinkBuf;
        softRain.loop = true;
        const softFilter = this.ctx.createBiquadFilter();
        softFilter.type = 'bandpass';
        softFilter.frequency.setValueAtTime(1150, this.ctx.currentTime);
        softFilter.Q.setValueAtTime(0.55, this.ctx.currentTime);
        const softGain = this.ctx.createGain();
        softGain.gain.setValueAtTime(0.14, this.ctx.currentTime);
        softRain.connect(softFilter);
        softFilter.connect(softGain);
        softGain.connect(dest);
        softRain.start();

        this.activeAmbientNodes.push(
          lowRain,
          lowFilter,
          lowGain,
          softRain,
          softFilter,
          softGain
        );

        // Organic randomized raindrops (variable timing, never a metronome)
        this.scheduleAmbientLoop(() => {
          const ctx = this.ctx!;
          const now = ctx.currentTime;
          const drops = Math.random() > 0.65 ? 2 : 1;
          for (let d = 0; d < drops; d++) {
            const offset = d * (0.04 + Math.random() * 0.08);
            this.playNoiseBurst({
              buffer: this.getSeamlessPinkAmbientBuffer(),
              startTime: now + offset,
              duration: 0.032 + Math.random() * 0.035,
              filterType: 'bandpass',
              freqStart: 950 + Math.random() * 1400,
              freqEnd: 520 + Math.random() * 250,
              q: 1.8,
              volume: 0.022 + Math.random() * 0.024,
              attack: 0.004,
              randomOffset: true,
              destination: dest,
              reverb: 0.35,
            });
          }
          // Subtle slow intensity swell
          if (Math.random() > 0.85) {
            softGain.gain.setTargetAtTime(0.1 + Math.random() * 0.09, now, 2.2);
          }
          return 120 + Math.random() * 440;
        });
      }
    }
  }

  private stopAmbientNodesOnly() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.clearAmbientTimeouts();
    this.activeAmbientNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as { stop: () => void }).stop === 'function') {
          (node as { stop: () => void }).stop();
        }
        node.disconnect();
      } catch {
        // Ignored
      }
    });
    this.activeAmbientNodes = [];
    if (this.ambientMasterGainNode) {
      try {
        this.ambientMasterGainNode.disconnect();
      } catch {
        // Ignored
      }
      this.ambientMasterGainNode = null;
    }
  }

  private stopAmbientMusic() {
    this.stopRealMusicTrack();
    this.stopAmbientNodesOnly();
  }
}

export const AudioManager = new SoundEngine();
