import React, { useState } from 'react';
import { StorySceneDef } from '../game/types';
import { CartoonPortrait } from './CartoonPortraits';
import { SoundEngine } from '../game/audio/SoundEngine';

interface Props {
  scene: StorySceneDef;
  onComplete: () => void;
}

export const StoryCutsceneModal: React.FC<Props> = ({ scene, onComplete }) => {
  const [panelIdx, setPanelIdx] = useState(0);
  const panel = scene.panels[panelIdx];

  const handleNext = () => {
    SoundEngine.playUiClick();
    if (panelIdx + 1 < scene.panels.length) {
      setPanelIdx(panelIdx + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="safe-area-pad fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop modal-scroll-y max-h-[94dvh] w-full max-w-2xl rounded-2xl p-3.5 sm:p-5 text-[#1a1109]">
        <div className="flex items-center justify-between gap-2 border-b-3 border-[#1a1109] pb-2 sm:pb-3">
          <h2 className="font-comic text-xl sm:text-3xl text-[#dc2626] leading-tight">{scene.title}</h2>
          <button
            onClick={() => {
              SoundEngine.playUiClick();
              onComplete();
            }}
            className="ink-btn shrink-0 rounded-lg bg-[#e5e7eb] px-3 py-1 font-comic text-xs sm:text-sm text-[#1a1109]"
          >
            SKIP
          </button>
        </div>

        <div
          className="ink-box-sm relative my-3 sm:my-4 flex flex-col items-center gap-3 sm:gap-4 rounded-xl p-3.5 sm:p-6 sm:flex-row"
          style={{ backgroundColor: panel.bgTheme }}
        >
          <div className="shrink-0">
            <CartoonPortrait kind={panel.portrait} size={92} />
          </div>
          <div className="paper-bg ink-box-sm flex-1 rounded-xl p-3 sm:p-4 text-left">
            <div className="font-comic text-lg sm:text-xl text-[#b45309]">{panel.speaker}</div>
            <p className="mt-1 font-body text-xs sm:text-base font-bold text-[#1a1109]">{panel.text}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="font-num text-xs font-bold text-[#452710]">
            PANEL {panelIdx + 1} / {scene.panels.length}
          </span>
          <button
            onClick={handleNext}
            className="ink-btn rounded-xl bg-[#facc15] px-5 py-2 sm:px-6 sm:py-2.5 font-comic text-lg sm:text-xl text-[#1a1109]"
          >
            {panelIdx + 1 < scene.panels.length ? 'NEXT PANEL' : 'LET’S QUACK!'}
          </button>
        </div>
      </div>
    </div>
  );
};
