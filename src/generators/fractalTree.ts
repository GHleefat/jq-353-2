import { GeneratorContext } from "@/types";
import { getColorAtIndex, hexToRgba } from "@/utils/colorUtils";

interface FractalTreeState {
  lastAngle: number;
  lastDepth: number;
  lastLengthRatio: number;
  lastBranchWidth: number;
  lastBranches: number;
  lastWidth: number;
  lastHeight: number;
  lastSeed: number;
}

let treeState: FractalTreeState | null = null;

export function drawFractalTree(context: GeneratorContext) {
  const { ctx, width, height, params, colors, backgroundColor, animation } =
    context;
  const { time, audio } = animation;

  const baseAngle = (params.angle || 25) * (Math.PI / 180);
  const maxDepth = Math.floor(params.depth || 10);
  const lengthRatio = params.lengthRatio || 0.7;
  const baseBranchWidth = params.branchWidth || 8;
  const branches = Math.floor(params.branches || 2);
  const seed = params.seed || 0;

  const needsReset =
    !treeState ||
    treeState.lastAngle !== baseAngle ||
    treeState.lastDepth !== maxDepth ||
    treeState.lastLengthRatio !== lengthRatio ||
    treeState.lastBranchWidth !== baseBranchWidth ||
    treeState.lastBranches !== branches ||
    treeState.lastWidth !== width ||
    treeState.lastHeight !== height;

  if (needsReset) {
    treeState = {
      lastAngle: baseAngle,
      lastDepth: maxDepth,
      lastLengthRatio: lengthRatio,
      lastBranchWidth: baseBranchWidth,
      lastBranches: branches,
      lastWidth: width,
      lastHeight: height,
      lastSeed: seed,
    };
  }

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);

  const bassBoost = audio.bass;
  const trebleBoost = audio.treble;

  const growthCycle = (time * 0.0002) % 1;
  const growthProgress = Math.pow(growthCycle, 0.6);
  const effectiveMaxDepth = maxDepth * growthProgress;

  const swayOffset = Math.sin(time * 0.0008) * 0.02;
  const pulseWidth = 1 + bassBoost * 1.2;
  const growthLengthBoost = 1 + audio.overall * 0.3;

  const startX = width / 2;
  const startY = height * 0.9;
  const initialLength = height * 0.25 * growthLengthBoost;

  ctx.lineCap = "round";

  drawBranch(
    ctx,
    startX,
    startY,
    initialLength,
    -Math.PI / 2,
    baseAngle,
    maxDepth,
    effectiveMaxDepth,
    0,
    lengthRatio,
    baseBranchWidth * pulseWidth,
    branches,
    colors,
    swayOffset,
    trebleBoost,
    time,
  );
}

function drawBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  angleDelta: number,
  maxDepth: number,
  effectiveMaxDepth: number,
  currentDepth: number,
  lengthRatio: number,
  width: number,
  branches: number,
  colors: string[],
  accumulatedSway: number,
  trebleBoost: number,
  time: number,
) {
  if (currentDepth > effectiveMaxDepth || length < 1) return;

  const depthProgress = effectiveMaxDepth - currentDepth;
  const partialDraw = depthProgress < 1;
  const drawLength = partialDraw ? length * depthProgress : length;

  const sway =
    accumulatedSway +
    Math.sin(time * 0.001 + currentDepth * 0.5) *
      0.015 *
      (currentDepth / maxDepth);

  const endX = x + Math.cos(angle + sway) * drawLength;
  const endY = y + Math.sin(angle + sway) * drawLength;

  const baseColor = getColorAtIndex(colors, currentDepth, 12);
  const brightness = 1 + trebleBoost * 0.5;

  ctx.strokeStyle = baseColor;
  ctx.lineWidth = Math.max(width, 0.5);
  if (trebleBoost > 0.1) {
    ctx.shadowColor = hexToRgba(baseColor, trebleBoost * 0.5);
    ctx.shadowBlur = 8 + trebleBoost * 20;
  } else {
    ctx.shadowBlur = 0;
  }

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.shadowBlur = 0;

  if (partialDraw) return;

  const totalBranches = Math.max(2, branches);
  const spread = angleDelta * (totalBranches - 1);
  const startAngle = angle - spread / 2;

  for (let i = 0; i < totalBranches; i++) {
    const branchAngle = startAngle + (spread * i) / (totalBranches - 1 || 1);
    drawBranch(
      ctx,
      endX,
      endY,
      length * lengthRatio,
      branchAngle,
      angleDelta * 0.9,
      maxDepth,
      effectiveMaxDepth,
      currentDepth + 1,
      lengthRatio,
      width * 0.7,
      branches,
      colors,
      sway,
      trebleBoost,
      time,
    );
  }
}

export const fractalParams = [
  { key: "angle", label: "分支角度", min: 5, max: 60, step: 1, default: 25 },
  { key: "depth", label: "递归深度", min: 3, max: 14, step: 1, default: 10 },
  {
    key: "lengthRatio",
    label: "长度衰减",
    min: 0.5,
    max: 0.9,
    step: 0.01,
    default: 0.7,
  },
  {
    key: "branchWidth",
    label: "初始粗细",
    min: 2,
    max: 20,
    step: 1,
    default: 8,
  },
  { key: "branches", label: "分支数量", min: 2, max: 5, step: 1, default: 2 },
];
