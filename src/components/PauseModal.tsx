import React from 'react';
import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import { SoundEngine } from '../game/audio/SoundEngine';

interface Props {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onQuitToHq: () => void;
}

export const PauseModal: React.FC<Props> = ({ onResume, onRestart, onOpenSettings, onQuitToHq }) => {
  return (
    <div className="safe-area-pad fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop modal-scroll-y max-h-[94dvh] w-full max-w-sm rounded-2xl p-4 sm:p-6 text-center text-[#1a1109]">
        <h2 className="font-comic text-3xl sm:text-4xl text-[#ff7e1a] comic-stroke">POND PAUSED</h2>
        <p className="mt-1 text-xs font-bold text-[#452710]">Catch your breath, check your breadcrumbs.</p>

        <div className="mt-4 flex flex-col gap-2.5 sm:mt-5 sm:gap-3">
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              onResume();
            }}
            className="ink-btn flex items-center justify-center gap-2 rounded-xl bg-[#22c55e] py-3 font-comic text-xl"
          >
            <Play className="h-5 w-5" /> RESUME FIGHT
          </button>
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              onRestart();
            }}
            className="ink-btn flex items-center justify-center gap-2 rounded-xl bg-[#facc15] py-3 font-comic text-xl"
          >
            <RotateCcw className="h-5 w-5" /> RESTART MISSION
          </button>
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              onOpenSettings();
            }}
            className="ink-btn flex items-center justify-center gap-2 rounded-xl bg-[#38bdf8] py-3 font-comic text-xl"
          >
            <Settings className="h-5 w-5" /> SETTINGS
          </button>
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              onQuitToHq();
            }}
            className="ink-btn flex items-center justify-center gap-2 rounded-xl bg-[#e5e7eb] py-3 font-comic text-xl"
          >
            <Home className="h-5 w-5" /> RETURN TO CABIN
          </button>
        </div>
      </div>
    </div>
  );
};
