import { useEffect, useRef, useCallback } from "react";
import { useArtStore } from "@/store/useArtStore";
import { drawFractalTree } from "@/generators/fractalTree";
import { drawRecursiveCircles } from "@/generators/recursiveCircles";
import { drawFlowField } from "@/generators/flowField";
import { drawRandomParticles } from "@/generators/randomParticles";
import { colorSchemes, backgroundColors } from "@/utils/colorUtils";
import { AnimationContext, AudioData } from "@/types";

const drawFunctions = {
  fractal: drawFractalTree,
  circles: drawRecursiveCircles,
  flowfield: drawFlowField,
  particles: drawRandomParticles,
};

const staticAudio: AudioData = {
  bass: 0,
  mid: 0,
  treble: 0,
  overall: 0,
  frequencyData: null,
};

export default function ArtCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const sizeRef = useRef<{ width: number; height: number; dpr: number } | null>(null);

  const mode = useArtStore((s) => s.mode);
  const params = useArtStore((s) => s.params);
  const colorSchemeIndex = useArtStore((s) => s.colorSchemeIndex);
  const backgroundColorIndex = useArtStore((s) => s.backgroundColorIndex);
  const animationEnabled = useArtStore((s) => s.animationEnabled);
  const audioData = useArtStore((s) => s.audioData);

  const colors = colorSchemes[colorSchemeIndex].colors;
  const backgroundColor = backgroundColors[backgroundColorIndex];

  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    sizeRef.current = { width, height, dpr };
  }, []);

  const renderStatic = useCallback(() => {
    setupCanvas();
    const canvas = canvasRef.current;
    if (!canvas || !sizeRef.current) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = sizeRef.current;

    const animation: AnimationContext = {
      time: 0,
      deltaTime: 16.67,
      frame: 0,
      audio: animationEnabled ? audioData : staticAudio,
    };

    const drawFn = drawFunctions[mode];
    drawFn({
      ctx,
      width,
      height,
      params,
      colors,
      backgroundColor,
      animation,
    });
  }, [setupCanvas, mode, params, colors, backgroundColor, animationEnabled, audioData]);

  const renderLoop = useCallback((timestamp: number) => {
    if (!startTimeRef.current) {
      startTimeRef.current = timestamp;
      lastFrameRef.current = timestamp;
    }

    const time = timestamp - startTimeRef.current;
    const deltaTime = timestamp - lastFrameRef.current;
    lastFrameRef.current = timestamp;
    frameCountRef.current++;

    const canvas = canvasRef.current;
    if (!canvas || !sizeRef.current) {
      rafRef.current = requestAnimationFrame(renderLoop);
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      rafRef.current = requestAnimationFrame(renderLoop);
      return;
    }

    const { width, height } = sizeRef.current;

    const animation: AnimationContext = {
      time,
      deltaTime,
      frame: frameCountRef.current,
      audio: audioData,
    };

    const drawFn = drawFunctions[mode];
    drawFn({
      ctx,
      width,
      height,
      params,
      colors,
      backgroundColor,
      animation,
    });

    rafRef.current = requestAnimationFrame(renderLoop);
  }, [mode, params, colors, backgroundColor, audioData]);

  useEffect(() => {
    setupCanvas();

    if (animationEnabled) {
      startTimeRef.current = 0;
      lastFrameRef.current = 0;
      frameCountRef.current = 0;
      rafRef.current = requestAnimationFrame(renderLoop);
    } else {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      renderStatic();
    }

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [animationEnabled, renderLoop, renderStatic, setupCanvas]);

  useEffect(() => {
    if (!animationEnabled) {
      renderStatic();
    }
  }, [animationEnabled, renderStatic, mode, params, colors, backgroundColor, colorSchemeIndex, backgroundColorIndex]);

  useEffect(() => {
    const handleResize = () => {
      setupCanvas();
      if (!animationEnabled) {
        renderStatic();
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [animationEnabled, renderStatic, setupCanvas]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
