import { GeneratorContext } from '@/types';
import { getColorAtRatio, hexToRgba } from '@/utils/colorUtils';

class PerlinNoise {
  private permutation: number[];

  constructor(seed: number = Math.random() * 10000) {
    this.permutation = this.generatePermutation(seed);
  }

  private generatePermutation(seed: number): number[] {
    const p: number[] = [];
    for (let i = 0; i < 256; i++) p[i] = i;

    let n: number;
    let q: number;
    for (let i = 255; i > 0; i--) {
      seed = (seed * 16807) % 2147483647;
      n = seed % (i + 1);
      q = p[i];
      p[i] = p[n];
      p[n] = q;
    }

    return [...p, ...p];
  }

  private fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  private lerp(a: number, b: number, t: number): number {
    return a + t * (b - a);
  }

  private grad(hash: number, x: number, y: number, z: number = 0): number {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  noise3D(x: number, y: number, z: number): number {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;

    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);

    const u = this.fade(x);
    const v = this.fade(y);
    const w = this.fade(z);

    const p = this.permutation;
    const A = p[X] + Y;
    const AA = p[A] + Z;
    const AB = p[A + 1] + Z;
    const B = p[X + 1] + Y;
    const BA = p[B] + Z;
    const BB = p[B + 1] + Z;

    return this.lerp(
      this.lerp(
        this.lerp(this.grad(p[AA], x, y, z), this.grad(p[BA], x - 1, y, z), u),
        this.lerp(this.grad(p[AB], x, y - 1, z), this.grad(p[BB], x - 1, y - 1, z), u),
        v
      ),
      this.lerp(
        this.lerp(this.grad(p[AA + 1], x, y, z - 1), this.grad(p[BA + 1], x - 1, y, z - 1), u),
        this.lerp(this.grad(p[AB + 1], x, y - 1, z - 1), this.grad(p[BB + 1], x - 1, y - 1, z - 1), u),
        v
      ),
      w
    );
  }

  noise(x: number, y: number): number {
    return this.noise3D(x, y, 0);
  }
}

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  life: number;
  maxLife: number;
  speed: number;
}

interface FlowFieldState {
  particles: Particle[];
  noise: PerlinNoise;
  lastSeed: number;
  lastWidth: number;
  lastHeight: number;
  lastCount: number;
  lastLife: number;
}

let state: FlowFieldState | null = null;

function initParticles(width: number, height: number, count: number, life: number, seed: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    particles.push({
      x,
      y,
      prevX: x,
      prevY: y,
      life: Math.random() * life,
      maxLife: life,
      speed: 1.5 + Math.random() * 2,
    });
  }
  return particles;
}

export function drawFlowField(context: GeneratorContext) {
  const { ctx, width, height, params, colors, backgroundColor, animation } = context;
  const { time, frame, audio } = animation;

  const noiseScale = params.noiseScale || 0.003;
  const particleCount = Math.floor(params.particleCount || 800);
  const particleLife = Math.floor(params.particleLife || 150);
  const lineWidth = params.lineWidth || 1.5;
  const noiseSpeed = params.noiseSpeed || 1;
  const seed = params.seed || 42;

  const needsInit =
    !state ||
    state.lastSeed !== seed ||
    state.lastWidth !== width ||
    state.lastHeight !== height ||
    state.lastCount !== particleCount ||
    state.lastLife !== particleLife;

  if (needsInit) {
    state = {
      particles: initParticles(width, height, particleCount, particleLife, seed),
      noise: new PerlinNoise(seed),
      lastSeed: seed,
      lastWidth: width,
      lastHeight: height,
      lastCount: particleCount,
      lastLife: particleLife,
    };
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  const bassBoost = audio.bass;
  const trebleBoost = audio.treble;

  const dynamicLineWidth = lineWidth * (1 + bassBoost * 2.5);
  const dynamicAlpha = 0.4 + trebleBoost * 0.4;
  const zTime = time * 0.0001 * noiseSpeed;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = hexToRgba(backgroundColor, animation.frame === 0 || needsInit ? 1 : 0.06);
  ctx.fillRect(0, 0, width, height);

  for (let iter = 0; iter < 2; iter++) {
    for (const p of state.particles) {
      if (p.life <= 0) continue;

      const angle = state.noise.noise3D(p.x * noiseScale, p.y * noiseScale, zTime) * Math.PI * 2 * noiseSpeed;

      p.prevX = p.x;
      p.prevY = p.y;
      const speedMultiplier = 1 + audio.overall * 1.5;
      p.x += Math.cos(angle) * p.speed * speedMultiplier;
      p.y += Math.sin(angle) * p.speed * speedMultiplier;

      const lifeRatio = 1 - p.life / p.maxLife;
      const alpha = (Math.sin(lifeRatio * Math.PI) * dynamicAlpha) * (0.5 + lifeRatio * 0.5);
      const color = getColorAtRatio(colors, (frame * 0.5 + p.life) % 100 / 100);

      const brightnessBoost = 1 + trebleBoost * 0.6;

      ctx.strokeStyle = hexToRgba(color, alpha * Math.min(1, brightnessBoost));
      ctx.lineWidth = dynamicLineWidth * (0.5 + lifeRatio * 0.5);
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      p.life--;

      if (p.x < -20 || p.x > width + 20 || p.y < -20 || p.y > height + 20 || p.life <= 0) {
        p.x = Math.random() * width;
        p.y = Math.random() * height;
        p.prevX = p.x;
        p.prevY = p.y;
        p.life = p.maxLife;
      }
    }
  }
}

export const flowFieldParams = [
  { key: 'noiseScale', label: '噪声尺度', min: 0.001, max: 0.01, step: 0.0005, default: 0.003 },
  { key: 'particleCount', label: '粒子数量', min: 200, max: 2000, step: 50, default: 800 },
  { key: 'particleLife', label: '粒子寿命', min: 50, max: 300, step: 10, default: 150 },
  { key: 'lineWidth', label: '线条粗细', min: 0.5, max: 4, step: 0.25, default: 1.5 },
  { key: 'noiseSpeed', label: '流动速度', min: 0.5, max: 3, step: 0.1, default: 1 },
  { key: 'seed', label: '随机种子', min: 1, max: 1000, step: 1, default: 42 },
];
