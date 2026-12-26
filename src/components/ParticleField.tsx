import React, { useEffect, useRef } from 'react';
import type { Timeline } from '../types/game';

interface ParticleFieldProps {
  mode: 'INTRO' | Timeline | 'BOSS';
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: 'cyan' | 'violet';
}

export const ParticleField: React.FC<ParticleFieldProps> = ({ mode, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let width = canvas.clientWidth;
    let height = canvas.clientHeight;

    const resize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = mode === 'INTRO' ? 54 : 38;
    const particles: Particle[] = Array.from({ length: count }, (_, idx) => {
      const hue: 'cyan' | 'violet' =
        mode === 'PAST'
          ? 'cyan'
          : mode === 'FUTURE'
            ? 'violet'
            : idx % 2 === 0
              ? 'cyan'
              : 'violet';
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: mode === 'PAST' ? 0.3 + Math.random() * 0.55 : -(0.22 + Math.random() * 0.5),
        radius: 1 + Math.random() * 1.9,
        alpha: 0.2 + Math.random() * 0.5,
        hue,
      };
    });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle =
          p.hue === 'cyan'
            ? `rgba(34, 211, 238, ${p.alpha})`
            : `rgba(167, 139, 250, ${p.alpha})`;
        ctx.fill();
      }

      animationId = window.requestAnimationFrame(render);
    };

    animationId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
