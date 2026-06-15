import { GeneratorContext } from '@/types';
import { getColorAtRatio, hexToRgba } from '@/utils/colorUtils';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  colorIndex: number;
  life: number;
  maxLife: number;
}

interface ParticleState {
  particles: Particle[];
  lastCount: number;
  lastMaxRadius: number;
  lastSpeed: number;
  lastWidth: number;
  lastHeight: number;
}

let state: ParticleState | null = null;

function initParticles(width: number, height: number, count: number, maxRadius: number, speed: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const sz = 2 + Math.random() * maxRadius;
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed * (0.5 + Math.random() * 0.5),
      vy: Math.sin(angle) * speed * (0.5 + Math.random() * 0.5),
      size: sz,
      baseSize: sz,
      colorIndex: Math.random(),
      life: Math.random() * 100,
      maxLife: 200 + Math.random() * 200,
    });
  }
  return particles;
}

export function drawRandomParticles(context: GeneratorContext) {
  const { ctx, width, height, params, colors, backgroundColor, animation } = context;
  const { time, audio } = animation;

  const particleCount = Math.floor(params.particleCount || 150);
  const maxRadius = params.maxRadius || 30;
  const connectionDistance = params.connectionDistance || 120;
  const baseSpeed = params.speed || 1.5;
  const showConnections = params.showConnections !== undefined ? params.showConnections > 0.5 : true;

  const needsInit =
    !state ||
    state.lastCount !== particleCount ||
    state.lastMaxRadius !== maxRadius ||
    state.lastSpeed !== baseSpeed ||
    state.lastWidth !== width ||
    state.lastHeight !== height;

  if (needsInit) {
    state = {
      particles: initParticles(width, height, particleCount, maxRadius, baseSpeed),
      lastCount: particleCount,
      lastMaxRadius: maxRadius,
      lastSpeed: baseSpeed,
      lastWidth: width,
      lastHeight: height,
    };
  }

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);

  const bassBoost = audio.bass;
  const trebleBoost = audio.treble;
  const overallBoost = audio.overall;

  const speedMultiplier = 1 + overallBoost * 2.5;
  const sizePulse = 1 + bassBoost * 0.8;
  const connectAlphaBoost = 1 + midBoost(audio) * 0.8;

  for (const p of state.particles) {
    p.x += p.vx * speedMultiplier;
    p.y += p.vy * speedMultiplier;
    p.life++;

    const jitter = overallBoost * 1.5;
    p.x += (Math.random() - 0.5) * jitter;
    p.y += (Math.random() - 0.5) * jitter;

    if (p.x < -50) p.x = width + 50;
    if (p.x > width + 50) p.x = -50;
    if (p.y < -50) p.y = height + 50;
    if (p.y > height + 50) p.y = -50;

    const breathe = 1 + Math.sin(time * 0.002 + p.colorIndex * 10) * 0.15;
    p.size = p.baseSize * sizePulse * breathe;
  }

  if (showConnections) {
    for (let i = 0; i < state.particles.length; i++) {
      for (let j = i + 1; j < state.particles.length; j++) {
        const dx = state.particles[i].x - state.particles[j].x;
        const dy = state.particles[i].y - state.particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < connectionDistance) {
          const alpha = (1 - dist / connectionDistance) * 0.15 * connectAlphaBoost;
          const color = getColorAtRatio(colors, (state.particles[i].colorIndex + state.particles[j].colorIndex) / 2);
          ctx.strokeStyle = hexToRgba(color, alpha);
          ctx.lineWidth = 1 + bassBoost * 1.5;
          ctx.beginPath();
          ctx.moveTo(state.particles[i].x, state.particles[i].y);
          ctx.lineTo(state.particles[j].x, state.particles[j].y);
          ctx.stroke();
        }
      }
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    const color = getColorAtRatio(colors, p.colorIndex);

    const glow = 1 + trebleBoost * 1.2;
    const outerRadius = p.size * glow;

    const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, outerRadius);
    gradient.addColorStop(0, hexToRgba(color, 0.8 + trebleBoost * 0.2));
    gradient.addColorStop(0.4, hexToRgba(color, 0.4));
    gradient.addColorStop(1, hexToRgba(color, 0));

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, outerRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hexToRgba(color, 0.9);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

function midBoost(audio: { mid: number }) {
  return audio.mid;
}

export const particleParams = [
  { key: 'particleCount', label: '粒子数量', min: 30, max: 300, step: 10, default: 150 },
  { key: 'maxRadius', label: '最大半径', min: 10, max: 80, step: 2, default: 30 },
  { key: 'connectionDistance', label: '连线距离', min: 50, max: 250, step: 10, default: 120 },
  { key: 'speed', label: '运动速度', min: 0.5, max: 4, step: 0.25, default: 1.5 },
  { key: 'showConnections', label: '显示连线', min: 0, max: 1, step: 1, default: 1 },
];
