import { useEffect, useRef } from 'react';

interface SnowfallCanvasProps {
  enabled: boolean;
}

interface SnowflakeParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  opacity: number;
  layer: 0 | 1 | 2;
}

function createParticles(width: number, height: number): SnowflakeParticle[] {
  const particles: SnowflakeParticle[] = [];
  const scale = Math.min(1.25, Math.max(0.65, width / 1440));
  const counts: [number, number, number] = [
    Math.round(48 * scale),
    Math.round(28 * scale),
    Math.round(10 * scale),
  ];

  counts.forEach((count, layerIndex) => {
    const layer = layerIndex as 0 | 1 | 2;
    for (let i = 0; i < count; i++) {
      const radius =
        layer === 0
          ? 0.9 + Math.random() * 0.9
          : layer === 1
            ? 1.8 + Math.random() * 1.4
            : 3.4 + Math.random() * 2.2;
      const speedY =
        layer === 0
          ? 14 + Math.random() * 12
          : layer === 1
            ? 24 + Math.random() * 18
            : 36 + Math.random() * 20;
      const opacity =
        layer === 0
          ? 0.18 + Math.random() * 0.22
          : layer === 1
            ? 0.34 + Math.random() * 0.28
            : 0.16 + Math.random() * 0.16;

      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius,
        speedY,
        swayAmp: layer === 0 ? 8 + Math.random() * 8 : layer === 1 ? 16 + Math.random() * 14 : 24 + Math.random() * 16,
        swaySpeed: 0.35 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        opacity,
        layer,
      });
    }
  });

  return particles;
}

export function SnowfallCanvas({ enabled }: SnowfallCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles: SnowflakeParticle[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    };

    const drawStaticOrClear = () => {
      ctx.clearRect(0, 0, width, height);
    };

    resize();

    if (!enabled) {
      drawStaticOrClear();
      return;
    }

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const flake = particles[i];
        flake.y += flake.speedY * dt;
        const driftX = Math.sin(elapsed * flake.swaySpeed + flake.phase) * flake.swayAmp;
        const drawX = ((flake.x + driftX) % (width + 40) + (width + 40)) % (width + 40) - 20;

        if (flake.y - flake.radius > height) {
          flake.y = -flake.radius - Math.random() * 12;
          flake.x = Math.random() * width;
        }

        if (flake.layer === 2) {
          const gradient = ctx.createRadialGradient(
            drawX,
            flake.y,
            0,
            drawX,
            flake.y,
            flake.radius,
          );
          gradient.addColorStop(0, `rgba(244, 248, 250, ${flake.opacity})`);
          gradient.addColorStop(1, 'rgba(220, 235, 242, 0)');
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(242, 247, 250, ${flake.opacity})`;
          ctx.beginPath();
          ctx.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
