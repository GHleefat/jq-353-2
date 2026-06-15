export type ArtMode = 'fractal' | 'circles' | 'flowfield' | 'particles';

export interface ParamConfig {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

export interface ColorScheme {
  name: string;
  colors: string[];
}

export interface AudioData {
  bass: number;
  mid: number;
  treble: number;
  overall: number;
  frequencyData: Uint8Array | null;
}

export interface AnimationContext {
  time: number;
  deltaTime: number;
  frame: number;
  audio: AudioData;
}

export interface GeneratorContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  params: Record<string, number>;
  colors: string[];
  backgroundColor: string;
  animation: AnimationContext;
}

export interface ModeConfig {
  id: ArtMode;
  name: string;
  params: ParamConfig[];
}
