import React, { useEffect, useRef, useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { AudioManager } from '../utils/AudioManager';
import { Crown } from 'lucide-react';

export type CelebrationType = 'combination' | 'round_win' | 'peg_card' | 'cut_victory' | 'game_win';

export interface SparkleCelebrationEvent {
  type: CelebrationType;
  title?: string;
  subtitle?: string;
  originX?: number; // 0 to 1 across viewport
  originY?: number; // 0 to 1 across viewport
}

// Global dispatcher so any component or action can trigger the celebration effortlessly
export const triggerSparkles = (event: SparkleCelebrationEvent) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('app:sparkle-celebration', { detail: event }));
  }
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  vRot: number;
  shape: 'star' | 'diamond' | 'orb' | 'spark' | 'coin' | 'ribbon';
  points: number;
  gravity: number;
  spinAngle?: number;
  spinSpeed?: number;
  wobble?: number;
  wobbleSpeed?: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const GOLD_PALETTE = [
  '#fef08a', // light golden yellow
  '#fde047', // bright yellow
  '#f59e0b', // amber gold
  '#d97706', // deep gold
  '#fbbf24', // warm gold
  '#ffffff', // bright diamond white
  '#10b981', // emerald green accent
  '#34d399', // bright mint/emerald
];

export const SparkleCelebration: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const animFrameIdRef = useRef<number | null>(null);

  const [activeBanner, setActiveBanner] = useState<{
    type: CelebrationType;
    title: string;
    subtitle: string;
  } | null>(null);

  const bannerTimeoutRef = useRef<any>(null);
  const effectTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Draw 4-point or 8-point sparkling star on canvas
  const drawStar = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerRadius: number,
    innerRadius: number,
    color: string,
    alpha: number,
    rotation: number
  ) => {
    let rot = (Math.PI / 2) * 3 + rotation;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Draw diamond sparkle
  const drawDiamond = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number,
    rotation: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.moveTo(0, -size * 1.3);
    ctx.lineTo(size * 0.6, 0);
    ctx.lineTo(0, size * 1.3);
    ctx.lineTo(-size * 0.6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Draw glowing orb
  const drawOrb = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    color: string,
    alpha: number
  ) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.4, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Draw 3D Tumbling Spanish Gold Coin
  const drawCoin = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    alpha: number,
    spinAngle: number,
    tiltAngle: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tiltAngle);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    // 3D perspective squish: horizontal width scales with cos(spinAngle)
    const xRatio = Math.cos(spinAngle);
    const width = Math.max(2, Math.abs(xRatio) * radius);
    const height = radius;

    // 1. Coin thickness / rim (visible when tilted)
    if (Math.abs(xRatio) < 0.88) {
      const thickness = Math.max(2, 4 * (1 - Math.abs(xRatio)));
      const edgeOffset = xRatio >= 0 ? thickness : -thickness;
      ctx.beginPath();
      ctx.ellipse(edgeOffset, 0, width, height, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#92400e'; // deep bronze/warm gold edge
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 2. Face of the coin
    ctx.beginPath();
    ctx.ellipse(0, 0, width, height, 0, 0, Math.PI * 2);

    // Radial/Linear metallic reflection gradient
    const grad = ctx.createLinearGradient(-width, -height, width, height);
    grad.addColorStop(0, '#fffbeb'); // brilliant gleam
    grad.addColorStop(0.22, '#fde047'); // yellow gold
    grad.addColorStop(0.55, '#f59e0b'); // amber gold
    grad.addColorStop(0.85, '#d97706'); // warm deep gold
    grad.addColorStop(1, '#92400e'); // bronze shadow
    ctx.fillStyle = grad;
    ctx.fill();

    // Golden outer edge rim
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = Math.max(1, radius * 0.1);
    ctx.stroke();

    // 3. Embossed inner ring & Spanish royal coin motif
    if (Math.abs(xRatio) > 0.35) {
      ctx.beginPath();
      ctx.ellipse(0, 0, width * 0.72, height * 0.72, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Center royal insignia
      ctx.save();
      ctx.scale(Math.abs(xRatio), 1);
      ctx.fillStyle = '#78350f';
      ctx.font = `bold ${Math.round(radius * 0.7)}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('☼', 0, 1);
      ctx.restore();
    }

    ctx.restore();
  };

  // Draw Fluttering Golden Ribbon / Streamer
  const drawRibbon = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number,
    rotation: number,
    wobble: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    const w = size * 0.45;
    const h = size * 1.4 * Math.sin(wobble);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  };

  // Animation loop
  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update and draw shockwaves
    const remainingWaves: Shockwave[] = [];
    for (const wave of shockwavesRef.current) {
      wave.radius += 4;
      wave.alpha -= 0.025;
      if (wave.alpha > 0 && wave.radius < wave.maxRadius) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, wave.alpha);
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        remainingWaves.push(wave);
      }
    }
    shockwavesRef.current = remainingWaves;

    // Update and draw particles
    const remainingParticles: Particle[] = [];
    for (const p of particlesRef.current) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.vRot;
      if (p.spinAngle !== undefined && p.spinSpeed !== undefined) {
        p.spinAngle += p.spinSpeed;
      }
      if (p.wobble !== undefined && p.wobbleSpeed !== undefined) {
        p.wobble += p.wobbleSpeed;
      }
      p.alpha -= p.decay;

      if (p.alpha > 0) {
        if (p.shape === 'coin') {
          drawCoin(
            ctx,
            p.x,
            p.y,
            p.size,
            p.alpha,
            p.spinAngle || 0,
            p.rotation
          );
        } else if (p.shape === 'ribbon') {
          drawRibbon(
            ctx,
            p.x,
            p.y,
            p.size,
            p.color,
            p.alpha,
            p.rotation,
            p.wobble || 0
          );
        } else if (p.shape === 'star') {
          drawStar(
            ctx,
            p.x,
            p.y,
            p.points,
            p.size,
            p.size * 0.28,
            p.color,
            p.alpha,
            p.rotation
          );
        } else if (p.shape === 'diamond') {
          drawDiamond(ctx, p.x, p.y, p.size, p.color, p.alpha, p.rotation);
        } else {
          drawOrb(ctx, p.x, p.y, p.size, p.color, p.alpha);
        }
        remainingParticles.push(p);
      }
    }
    particlesRef.current = remainingParticles;

    if (particlesRef.current.length > 0 || shockwavesRef.current.length > 0) {
      animFrameIdRef.current = requestAnimationFrame(animate);
    } else {
      animFrameIdRef.current = null;
    }
  }, []);

  const spawnParticles = useCallback(
    (event: SparkleCelebrationEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;

      const originX = event.originX !== undefined ? event.originX * width : width / 2;
      const originY = event.originY !== undefined ? event.originY * height : height * 0.42;

      const isVictory = event.type === 'game_win';

      // Add Expanding Golden Shockwave
      shockwavesRef.current.push({
        x: originX,
        y: originY,
        radius: 12,
        maxRadius: isVictory ? 260 : 160,
        alpha: 0.85,
        color: '#fbbf24',
      });

      if (isVictory) {
        // Second ripple shockwave with delay
        effectTimeoutsRef.current.push(
          setTimeout(() => {
            shockwavesRef.current.push({
              x: originX,
              y: originY,
              radius: 8,
              maxRadius: 300,
              alpha: 0.75,
              color: '#10b981',
            });
          }, 180)
        );

        // Spawn shower of 3D gold coins raining from top of screen!
        const spawnCoinsWave = (count: number) => {
          for (let i = 0; i < count; i++) {
            const coinX = Math.random() * width;
            const coinY = -20 - Math.random() * 80;
            const coinSize = 13 + Math.random() * 11;
            particlesRef.current.push({
              x: coinX,
              y: coinY,
              vx: (Math.random() - 0.5) * 2.5,
              vy: 2.8 + Math.random() * 4.2,
              size: coinSize,
              color: '#f59e0b',
              alpha: 1.0,
              decay: 0.003 + Math.random() * 0.003, // long lifespan to fall through view
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 0.08,
              spinAngle: Math.random() * Math.PI * 2,
              spinSpeed: 0.05 + Math.random() * 0.12,
              shape: 'coin',
              points: 0,
              gravity: 0.14 + Math.random() * 0.06,
            });
          }

          // Golden ribbons / streamers fluttering down
          for (let i = 0; i < Math.floor(count * 0.6); i++) {
            const ribbonX = Math.random() * width;
            const ribbonY = -20 - Math.random() * 60;
            const color = GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)];
            particlesRef.current.push({
              x: ribbonX,
              y: ribbonY,
              vx: (Math.random() - 0.5) * 2.0,
              vy: 2.0 + Math.random() * 3.0,
              size: 10 + Math.random() * 7,
              color,
              alpha: 0.95,
              decay: 0.004 + Math.random() * 0.003,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 0.12,
              wobble: Math.random() * Math.PI * 2,
              wobbleSpeed: 0.08 + Math.random() * 0.08,
              shape: 'ribbon',
              points: 0,
              gravity: 0.07,
            });
          }
        };

        // First wave of coins
        spawnCoinsWave(28);
        // Second wave 260ms later for continuous cascade
        effectTimeoutsRef.current.push(
          setTimeout(() => {
            spawnCoinsWave(18);
          }, 260)
        );
      }

      const particleCount = isVictory ? 95 : event.type === 'combination' ? 55 : 32;
      const shapes: ('star' | 'diamond' | 'orb')[] = ['star', 'diamond', 'orb'];

      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = isVictory
          ? 3 + Math.random() * 9
          : 2 + Math.random() * 6.5;
        const color = GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)];
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        const isBigStar = Math.random() > 0.65;

        particlesRef.current.push({
          x: originX + (Math.random() - 0.5) * 20,
          y: originY + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (isVictory ? 2.5 : 1.2),
          size: isBigStar ? 8 + Math.random() * 7 : 4 + Math.random() * 5,
          color,
          alpha: 1.0,
          decay: 0.012 + Math.random() * 0.018,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.15,
          shape,
          points: Math.random() > 0.4 ? 4 : 8,
          gravity: 0.09 + Math.random() * 0.08,
        });
      }

      // Fire canvas-confetti bursts
      if (isVictory) {
        confetti({
          particleCount: 90,
          spread: 85,
          origin: { x: 0.22, y: 0.55 },
          colors: ['#fbbf24', '#f59e0b', '#ffd700', '#ffffff', '#10b981'],
          shapes: ['star', 'circle'],
          scalar: 1.25,
        });
        effectTimeoutsRef.current.push(
          setTimeout(() => {
            confetti({
              particleCount: 70,
              spread: 85,
              origin: { x: 0.78, y: 0.55 },
              colors: ['#ffd700', '#fde047', '#34d399', '#fef08a', '#d97706'],
              shapes: ['star', 'circle'],
              scalar: 1.2,
            });
          }, 220)
        );
      } else if (event.type === 'combination') {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { x: originX / width, y: originY / height },
          colors: ['#fbbf24', '#fde047', '#10b981', '#ffffff', '#f59e0b'],
          shapes: ['star', 'circle'],
          scalar: 1.1,
        });
      } else {
        // Peg card (+1) subtle star burst
        confetti({
          particleCount: 25,
          spread: 45,
          origin: { x: originX / width, y: originY / height },
          colors: ['#fbbf24', '#fde047', '#34d399'],
          shapes: ['star'],
          scalar: 1.0,
        });
      }

      // Play audio effect: trigger coins shower & victory chime
      if (isVictory) {
        AudioManager.playCoinShower();
        AudioManager.playRoundComplete();
      } else {
        AudioManager.playSparkleCelebration();
      }

      // Start animation loop if not running
      if (!animFrameIdRef.current) {
        animFrameIdRef.current = requestAnimationFrame(animate);
      }

      // Set natural Argentine Spanish Banner Toast
      let defaultTitle = '¡Bajaste a la mesa!';
      let defaultSubtitle = 'Combinación válida';

      if (event.type === 'cut_victory') {
        defaultTitle = '¡Cortaste la mano!';
        defaultSubtitle = 'Cerraste la ronda sin cartas';
      } else if (event.type === 'game_win') {
        defaultTitle = '¡Campeón de la mesa!';
        defaultSubtitle = 'Ganaste el torneo completo';
      } else if (event.type === 'round_win') {
        defaultTitle = 'Ganaste la ronda';
        defaultSubtitle = 'Menor puntaje en esta mano';
      } else if (event.type === 'peg_card') {
        defaultTitle = '¡A la mesa!';
        defaultSubtitle = 'Sumaste 1 carta';
      }

      setActiveBanner({
        type: event.type,
        title: event.title || defaultTitle,
        subtitle: event.subtitle || defaultSubtitle,
      });

      if (bannerTimeoutRef.current) {
        clearTimeout(bannerTimeoutRef.current);
      }
      bannerTimeoutRef.current = setTimeout(() => {
        setActiveBanner(null);
      }, 2600);
    },
    [animate]
  );

  // Listen for celebration events
  useEffect(() => {
    const handleEvent = (e: CustomEvent<SparkleCelebrationEvent>) => {
      if (e.detail) {
        spawnParticles(e.detail);
      }
    };

    window.addEventListener('app:sparkle-celebration' as any, handleEvent);

    return () => {
      window.removeEventListener('app:sparkle-celebration' as any, handleEvent);
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      if (bannerTimeoutRef.current) {
        clearTimeout(bannerTimeoutRef.current);
      }
      effectTimeoutsRef.current.forEach((id) => clearTimeout(id));
      effectTimeoutsRef.current = [];
    };
  }, [spawnParticles]);

  // Adjust canvas size on window resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      {/* High performance hardware-accelerated canvas for 60fps golden sparkle particles */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-[80] w-full h-full"
      />

      {/* Enlarged Blender Dark-Graphite Studio Toast (no AI sparkle icon) */}
      {activeBanner && (() => {
        const isVictoryBanner =
          activeBanner.type === 'cut_victory' ||
          activeBanner.type === 'game_win' ||
          activeBanner.type === 'round_win';
        return (
          <div className="fixed top-3 sm:top-4 inset-x-0 flex justify-center pointer-events-none z-[85] px-4 animate-fadeIn">
            <div
              className={`relative flex items-center gap-3 px-5 py-2.5 sm:px-6 sm:py-3 rounded-[10px] border bg-[#191d21]/92 backdrop-blur-md shadow-[0_14px_36px_rgba(0,0,0,0.6)] overflow-hidden max-w-[92vw] ${
                isVictoryBanner ? 'border-[#e7a63e]/50' : 'border-[#73b89a]/40'
              }`}
            >
              <span
                className={`absolute left-0 top-0 bottom-0 w-[3.5px] ${
                  isVictoryBanner ? 'bg-[#e7a63e]' : 'bg-[#73b89a]'
                }`}
              />

              {isVictoryBanner && (
                <div className="w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 border bg-[#e7a63e]/18 border-[#e7a63e]/40 text-[#e7a63e]">
                  <Crown className="w-4.5 h-4.5" />
                </div>
              )}

              <div className={`leading-tight min-w-0 ${isVictoryBanner ? 'text-left' : 'text-center'}`}>
                <div className="font-sans font-bold text-[16px] sm:text-[18px] text-[#f0f2f5] tracking-tight truncate">
                  {activeBanner.title}
                </div>
                <div className="font-sans text-[12.5px] sm:text-[13.5px] text-[#b4bcc5] font-medium truncate mt-0.5">
                  {activeBanner.subtitle}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};
