import { useRef, useState } from 'react';
import { useArtStore } from '@/store/useArtStore';
import { useAudioAnalyzer } from '@/hooks/useAudioAnalyzer';
import {
  Play,
  Pause,
  Square,
  Upload,
  Sparkles,
  Volume2,
  Music,
  X,
  Activity,
} from 'lucide-react';

export default function AnimationControls() {
  const animationEnabled = useArtStore((s) => s.animationEnabled);
  const setAnimationEnabled = useArtStore((s) => s.setAnimationEnabled);
  const audioFileName = useArtStore((s) => s.audioFileName);
  const isAudioPlaying = useArtStore((s) => s.isAudioPlaying);
  const audioData = useArtStore((s) => s.audioData);

  const { loadAudioFile, play, pause, stop, clearAudio } = useAudioAnalyzer();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    const success = await loadAudioFile(file);
    setIsLoading(false);

    if (!success) {
      setError('无法解析该音频文件，请尝试其他格式');
    } else {
      setAnimationEnabled(true);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleToggleAnimation = () => {
    if (!animationEnabled && isAudioPlaying) {
      play();
    }
    setAnimationEnabled(!animationEnabled);
  };

  const handlePlayPause = () => {
    if (!animationEnabled) {
      setAnimationEnabled(true);
    }
    if (isAudioPlaying) {
      pause();
    } else {
      play();
    }
  };

  const levelBars = [
    { key: 'bass', value: audioData.bass, label: '低', color: 'from-rose-500 to-rose-400' },
    { key: 'mid', value: audioData.mid, label: '中', color: 'from-amber-500 to-amber-400' },
    { key: 'treble', value: audioData.treble, label: '高', color: 'from-cyan-500 to-cyan-400' },
  ];

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-20 mt-16">
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-2 p-2 rounded-full bg-white/5 backdrop-blur-md border border-white/10">
          <button
            onClick={handleToggleAnimation}
            className={`
              flex items-center gap-2 px-5 py-2.5 rounded-full
              transition-all duration-300
              ${animationEnabled
                ? 'bg-gradient-to-r from-fuchsia-500 to-purple-500 text-white shadow-lg shadow-purple-500/30 animate-pulse'
                : 'text-stone-300 hover:text-white hover:bg-white/10'
              }
            `}
            title={animationEnabled ? '关闭动画' : '开启动画'}
          >
            <Sparkles size={18} className={animationEnabled ? 'animate-spin' : ''} style={{ animationDuration: '3s' }} />
            <span className="text-sm font-medium">{animationEnabled ? '动画中' : '动画'}</span>
          </button>

          <div className="w-px h-6 bg-white/10" />

          <div className="relative">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className={`
                flex items-center gap-2 px-5 py-2.5 rounded-full
                text-stone-300 hover:text-white hover:bg-white/10
                transition-all duration-200
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
              title="导入音乐"
            >
              <Upload size={18} className={isLoading ? 'animate-bounce' : ''} />
              <span className="text-sm font-medium hidden sm:inline">
                {isLoading ? '加载中…' : '导入音乐'}
              </span>
            </button>
          </div>

          {audioFileName && (
            <>
              <div className="w-px h-6 bg-white/10" />

              <button
                onClick={handlePlayPause}
                disabled={!audioFileName}
                className={`
                  flex items-center gap-2 px-4 py-2.5 rounded-full
                  transition-all duration-200
                  ${isAudioPlaying
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30'
                    : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }
                  disabled:opacity-30 disabled:cursor-not-allowed
                `}
                title={isAudioPlaying ? '暂停' : '播放'}
              >
                {isAudioPlaying ? <Pause size={18} /> : <Play size={18} />}
              </button>

              <button
                onClick={stop}
                disabled={!audioFileName}
                className="
                  flex items-center justify-center p-2.5 rounded-full
                  text-stone-300 hover:text-white hover:bg-white/10
                  transition-all duration-200
                  disabled:opacity-30 disabled:cursor-not-allowed
                "
                title="停止"
              >
                <Square size={16} />
              </button>
            </>
          )}
        </div>

        {(audioFileName || animationEnabled) && (
          <div className="flex items-center gap-4 px-4 py-2 rounded-xl bg-white/5 backdrop-blur-md border border-white/10">
            {audioFileName ? (
              <div className="flex items-center gap-2">
                <Music size={14} className="text-amber-400" />
                <span className="text-xs text-stone-300 max-w-[160px] truncate font-mono">
                  {audioFileName}
                </span>
                <button
                  onClick={clearAudio}
                  className="ml-1 p-1 rounded-full text-stone-500 hover:text-stone-200 hover:bg-white/10 transition-colors"
                  title="移除音乐"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Activity size={14} className="text-purple-400" />
                <span className="text-xs text-stone-300 font-mono">时间驱动动画</span>
              </div>
            )}

            {audioFileName && (
              <>
                <div className="w-px h-4 bg-white/10" />
                <div className="flex items-end gap-1.5">
                  {levelBars.map((bar) => (
                    <div key={bar.key} className="flex flex-col items-center gap-1">
                      <div className="w-6 h-10 rounded-sm bg-white/5 overflow-hidden flex items-end border border-white/5">
                        <div
                          className={`w-full bg-gradient-to-t ${bar.color} transition-all duration-75 rounded-sm`}
                          style={{ height: `${Math.max(2, bar.value * 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-stone-500 font-mono">{bar.label}</span>
                    </div>
                  ))}
                  <div className="flex flex-col items-center gap-1 ml-1">
                    <div className="w-6 h-10 rounded-sm bg-white/5 overflow-hidden flex items-end border border-white/5">
                      <div
                        className="w-full bg-gradient-to-t from-white/60 to-white/30 transition-all duration-75 rounded-sm"
                        style={{ height: `${Math.max(2, audioData.overall * 100)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-stone-500 font-mono">总</span>
                  </div>
                </div>
                <div className="w-px h-4 bg-white/10" />
                <Volume2 size={14} className={`${isAudioPlaying ? 'text-emerald-400 animate-pulse' : 'text-stone-500'}`} />
              </>
            )}
          </div>
        )}

        {error && (
          <div className="px-4 py-2 rounded-xl bg-rose-500/10 backdrop-blur-md border border-rose-500/30">
            <span className="text-xs text-rose-300">{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
