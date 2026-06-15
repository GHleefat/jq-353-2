import { GeneratorContext } from '@/types';
import { getColorAtIndex, hexToRgba } from '@/utils/colorUtils';

export function drawRecursiveCircles(context: GeneratorContext) {
  const { ctx, width, height, params, colors, backgroundColor, animation } = context;
  const { time, audio } = animation;

  const maxDepth = Math.floor(params.depth || 5);
  const radiusRatio = params.radiusRatio || 0.5;
  const circleCount = Math.floor(params.circleCount || 6);
  const baseRotation = (params.rotation || 0) * (Math.PI / 180);
  const strokeWidth = params.strokeWidth || 2;

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);

  const bassBoost = audio.bass;
  const trebleBoost = audio.treble;
  const overallBoost = audio.overall;

  const heartbeatPhase = time * 0.0025;
  const heartbeatWave =
    Math.sin(heartbeatPhase) * Math.exp(-Math.pow(Math.sin(heartbeatPhase * 0.5), 2) * 3);
  const heartbeatScale = 1 + heartbeatWave * 0.12;
  const bassScale = 1 + bassBoost * 0.35;
  const totalScale = heartbeatScale * bassScale;

  const dynamicRotation = baseRotation + time * 0.00015;
  const dynamicStroke = strokeWidth * (1 + bassBoost * 1.5);

  const centerX = width / 2;
  const centerY = height / 2;
  const initialRadius = Math.min(width, height) * 0.35 * totalScale;

  drawCircle(
    ctx,
    centerX,
    centerY,
    initialRadius,
    maxDepth,
    maxDepth,
    radiusRatio,
    circleCount,
    dynamicRotation,
    dynamicStroke,
    colors,
    0,
    trebleBoost,
    overallBoost,
    time
  );
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  maxDepth: number,
  effectiveMaxDepth: number,
  radiusRatio: number,
  count: number,
  rotation: number,
  strokeWidth: number,
  colors: string[],
  currentDepth: number,
  trebleBoost: number,
  overallBoost: number,
  time: number
) {
  if (currentDepth > effectiveMaxDepth || radius < 2) return;

  const color = getColorAtIndex(colors, currentDepth, 8);

  if (trebleBoost > 0.1) {
    ctx.shadowColor = hexToRgba(color, 0.4 + trebleBoost * 0.5);
    ctx.shadowBlur = 4 + trebleBoost * 25;
  }

  const fillAlpha = 0.08 + overallBoost * 0.15;
  const lineW = Math.max(strokeWidth * (1 - currentDepth * 0.08), 0.5);

  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = hexToRgba(color, fillAlpha);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;

  const innerRadius = radius * radiusRatio;
  const angleStep = (Math.PI * 2) / count;
  const orbitPhase = time * 0.0006 + currentDepth * 0.7;
  const orbitWobble = Math.sin(orbitPhase) * 0.08;

  for (let i = 0; i < count; i++) {
    const angle = rotation + angleStep * i + currentDepth * 0.3 + orbitWobble;
    const newX = x + Math.cos(angle) * (radius - innerRadius);
    const newY = y + Math.sin(angle) * (radius - innerRadius);

    drawCircle(
      ctx,
      newX,
      newY,
      innerRadius,
      maxDepth,
      effectiveMaxDepth,
      radiusRatio,
      count,
      rotation,
      strokeWidth,
      colors,
      currentDepth + 1,
      trebleBoost,
      overallBoost,
      time
    );
  }
}

export const circleParams = [
  { key: 'depth', label: '递归深度', min: 2, max: 8, step: 1, default: 5 },
  { key: 'radiusRatio', label: '半径衰减', min: 0.3, max: 0.75, step: 0.01, default: 0.5 },
  { key: 'circleCount', label: '每层数量', min: 3, max: 12, step: 1, default: 6 },
  { key: 'rotation', label: '旋转角度', min: 0, max: 90, step: 1, default: 0 },
  { key: 'strokeWidth', label: '线条粗细', min: 1, max: 8, step: 0.5, default: 2 },
];
