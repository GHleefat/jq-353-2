import { useRef, useCallback, useEffect } from 'react';
import { useArtStore } from '@/store/useArtStore';
import { AudioData } from '@/types';

const FFT_SIZE = 512;
const SMOOTHING = 0.82;

export function useAudioAnalyzer() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);

  const setAudioData = useArtStore((s) => s.setAudioData);
  const setAudioFileName = useArtStore((s) => s.setAudioFileName);
  const setIsAudioPlaying = useArtStore((s) => s.setIsAudioPlaying);

  const ensureContext = useCallback(() => {
    if (!audioContextRef.current) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new Ctx();
    }
    if (!analyserRef.current) {
      analyserRef.current = audioContextRef.current!.createAnalyser();
      analyserRef.current.fftSize = FFT_SIZE;
      analyserRef.current.smoothingTimeConstant = SMOOTHING;
    }
    if (!gainRef.current) {
      gainRef.current = audioContextRef.current!.createGain();
      gainRef.current.gain.value = 0.9;
      analyserRef.current!.connect(gainRef.current);
      gainRef.current!.connect(audioContextRef.current!.destination);
    }
    return {
      ctx: audioContextRef.current!,
      analyser: analyserRef.current!,
      gain: gainRef.current!,
    };
  }, []);

  const startAnalysisLoop = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const analyze = () => {
      analyser.getByteFrequencyData(dataArray);

      const bassEnd = Math.floor(bufferLength * 0.1);
      const midEnd = Math.floor(bufferLength * 0.5);

      let bassSum = 0;
      let midSum = 0;
      let trebleSum = 0;
      let totalSum = 0;

      for (let i = 0; i < bufferLength; i++) {
        const val = dataArray[i];
        totalSum += val;
        if (i < bassEnd) bassSum += val;
        else if (i < midEnd) midSum += val;
        else trebleSum += val;
      }

      const audioData: AudioData = {
        bass: Math.min(1, bassSum / (bassEnd * 255)),
        mid: Math.min(1, midSum / ((midEnd - bassEnd) * 255)),
        treble: Math.min(1, trebleSum / ((bufferLength - midEnd) * 255)),
        overall: Math.min(1, totalSum / (bufferLength * 255)),
        frequencyData: dataArray,
      };

      setAudioData(audioData);
      animationFrameRef.current = requestAnimationFrame(analyze);
    };

    analyze();
  }, [setAudioData]);

  const stopAnalysisLoop = useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setAudioData({
      bass: 0,
      mid: 0,
      treble: 0,
      overall: 0,
      frequencyData: null,
    });
  }, [setAudioData]);

  const loadAudioFile = useCallback(async (file: File) => {
    try {
      const { ctx } = ensureContext();
      if (sourceRef.current) {
        try { sourceRef.current.stop(); } catch {}
        sourceRef.current.disconnect();
        sourceRef.current = null;
      }
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
      bufferRef.current = null;
      pauseTimeRef.current = 0;

      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
      bufferRef.current = audioBuffer;

      setAudioFileName(file.name);
      setIsAudioPlaying(false);

      return true;
    } catch (e) {
      console.error('Audio load error:', e);
      return false;
    }
  }, [ensureContext, setAudioFileName, setIsAudioPlaying]);

  const play = useCallback(async () => {
    if (!bufferRef.current) return;
    const { ctx, analyser } = ensureContext();
    if (ctx.state === 'suspended') await ctx.resume();

    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch {}
      sourceRef.current.disconnect();
    }

    const source = ctx.createBufferSource();
    source.buffer = bufferRef.current;
    source.connect(analyser);
    sourceRef.current = source;

    source.onended = () => {
      stopAnalysisLoop();
      setIsAudioPlaying(false);
      pauseTimeRef.current = 0;
    };

    startAnalysisLoop();
    source.start(0, pauseTimeRef.current);
    startTimeRef.current = ctx.currentTime - pauseTimeRef.current;
    setIsAudioPlaying(true);
  }, [ensureContext, startAnalysisLoop, stopAnalysisLoop, setIsAudioPlaying]);

  const pause = useCallback(() => {
    const { ctx } = ensureContext();
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch {}
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    pauseTimeRef.current = Math.max(0, ctx.currentTime - startTimeRef.current);
    stopAnalysisLoop();
    setIsAudioPlaying(false);
  }, [ensureContext, stopAnalysisLoop, setIsAudioPlaying]);

  const stop = useCallback(() => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch {}
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    pauseTimeRef.current = 0;
    stopAnalysisLoop();
    setIsAudioPlaying(false);
  }, [stopAnalysisLoop, setIsAudioPlaying]);

  const clearAudio = useCallback(() => {
    stop();
    bufferRef.current = null;
    setAudioFileName(null);
  }, [stop, setAudioFileName]);

  useEffect(() => {
    return () => {
      stopAnalysisLoop();
      if (sourceRef.current) {
        try { sourceRef.current.stop(); } catch {}
        sourceRef.current.disconnect();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [stopAnalysisLoop]);

  return {
    loadAudioFile,
    play,
    pause,
    stop,
    clearAudio,
  };
}
