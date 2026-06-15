import { useState, useRef, useEffect } from "react";
import { Download, Shuffle, Image } from "lucide-react";
import { useArtStore } from "@/store/useArtStore";
import { exportImage, exportResolutions } from "@/utils/exportUtils";
import { colorSchemes, backgroundColors } from "@/utils/colorUtils";

export default function Toolbar() {
  const mode = useArtStore((s) => s.mode);
  const params = useArtStore((s) => s.params);
  const colorSchemeIndex = useArtStore((s) => s.colorSchemeIndex);
  const backgroundColorIndex = useArtStore((s) => s.backgroundColorIndex);
  const randomize = useArtStore((s) => s.randomize);
  const colors = colorSchemes[colorSchemeIndex].colors;
  const backgroundColor = backgroundColors[backgroundColorIndex];
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateSize = () => {
      const canvas = document.querySelector("canvas");
      if (canvas) {
        setCanvasSize({
          width: canvas.width / (window.devicePixelRatio || 1),
          height: canvas.height / (window.devicePixelRatio || 1),
        });
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleExport = (resolutionIndex: number) => {
    exportImage(
      mode,
      params,
      colors,
      backgroundColor,
      canvasSize.width,
      canvasSize.height,
      resolutionIndex,
    );
    setShowExportMenu(false);
  };

  const handleShuffle = () => {
    randomize();
  };

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20">
      <div className="flex items-center gap-2 p-2 rounded-full bg-white/5 backdrop-blur-md border border-white/10">
        <button
          onClick={handleShuffle}
          className="
            flex items-center gap-2 px-5 py-2.5 rounded-full
            text-stone-300 hover:text-white hover:bg-white/10
            transition-all duration-200
          "
          title="随机化"
        >
          <Shuffle size={18} />
          <span className="text-sm font-medium hidden sm:inline">随机</span>
        </button>

        <div className="w-px h-6 bg-white/10" />

        <div ref={menuRef} className="relative">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="
              flex items-center gap-2 px-5 py-2.5 rounded-full
              bg-gradient-to-r from-amber-400 to-amber-500
              text-stone-900 font-medium
              hover:from-amber-300 hover:to-amber-400
              transition-all duration-200
              shadow-lg shadow-amber-500/25
            "
          >
            <Download size={18} />
            <span className="text-sm hidden sm:inline">导出</span>
          </button>

          {showExportMenu && (
            <div
              className="
              absolute bottom-full left-1/2 -translate-x-1/2 mb-2
              w-56 py-2 rounded-xl
              bg-stone-900/95 backdrop-blur-xl
              border border-white/10
              shadow-2xl
              overflow-hidden
            "
            >
              {exportResolutions.map((res, index) => (
                <button
                  key={res.name}
                  onClick={() => handleExport(index)}
                  className="
                    w-full flex items-center gap-3 px-4 py-2.5
                    text-left text-sm text-stone-300
                    hover:bg-white/10 hover:text-white
                    transition-colors
                  "
                >
                  <Image size={16} className="text-amber-400" />
                  {res.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
