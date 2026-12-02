import React, { useState } from 'react';
import { Crosshair, Move, RotateCw, Shield, Sparkles, Zap } from 'lucide-react';
import { SoundEngine } from '../game/audio/SoundEngine';
import { SaveManager } from '../game/save/SaveManager';

interface Props {
  onComplete: () => void;
}

export const TouchTutorialOverlay: React.FC<Props> = ({ onComplete }) => {
  const save = SaveManager.get();
  const [step, setStep] = useState(0);

  const finish = () => {
    save.settings.tutorialCompleted = true;
    SaveManager.save();
    SoundEngine.playQuack(1.15);
    onComplete();
  };

  const steps = [
    {
      title: '1. RUN, CROUCH & CLIMB',
      icon: Move,
      color: '#ff7e1a',
      body: 'Tap the Left & Right buttons to run across platforms and wooden bridges. Use Up/Down near ladders to climb underground bunkers or crouch!',
    },
    {
      title: '2. JUMP & DOUBLE-JUMP',
      icon: Zap,
      color: '#38bdf8',
      body: 'Tap the Jump Arrow once to leap over water & alligators, and tap it again mid-air for a feather-powered Double Jump!',
    },
    {
      title: '3. SHOOT, STOMP & SWAP GUNS',
      icon: Crosshair,
      color: '#facc15',
      body: 'Hold FIRE to blast enemies and tap the compact top-left Weapon Badge to cycle guns! Hold Jump mid-air to Wing-Glide, press Down mid-air to Ground-Pound, or bounce on enemy heads to Stomp!',
    },
    {
      title: '4. GOLDEN EGGS & BOSS ARENAS',
      icon: Sparkles,
      color: '#22c55e',
      body: 'Shoot explosive red barrels & cracked bunker walls, grab Golden Eggs, hit Checkpoints, and defeat each level Boss at the end of the trail!',
    },
  ];

  const current = steps[step];
  const Icon = current.icon;

  return (
    <div className="safe-area-pad fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-2 sm:p-4">
      <div className="paper-bg ink-box animate-comic-pop modal-scroll-y max-h-[94dvh] w-full max-w-md rounded-2xl p-4 sm:p-5 text-[#1a1109]">
        <div className="flex items-center justify-between border-b-2 border-[#1a1109] pb-2">
          <span className="font-comic text-sm sm:text-base text-[#b45309]">
            TOUCHSCREEN BOOTCAMP ({step + 1}/{steps.length})
          </span>
          <button
            onClick={finish}
            className="ink-btn rounded-lg bg-[#e5e7eb] px-3 py-1 font-comic text-xs text-[#1a1109]"
          >
            SKIP
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <div
            className="ink-box-sm flex h-14 w-14 items-center justify-center rounded-2xl text-[#1a1109]"
            style={{ backgroundColor: current.color }}
          >
            <Icon className="h-7 w-7" />
          </div>
          <h3 className="mt-3 font-comic text-2xl sm:text-3xl leading-none text-[#1a1109]">
            {current.title}
          </h3>
          <p className="mt-2 font-body text-xs sm:text-sm font-semibold text-[#452710]">
            {current.body}
          </p>
        </div>

        {step === 2 && (
          <div className="mt-3 flex justify-center gap-3 text-[11px] font-bold text-[#452710]">
            <span className="inline-flex items-center gap-1 rounded border-2 border-[#1a1109] bg-[#bae6fd] px-2 py-1">
              <Shield className="h-3.5 w-3.5" /> ROLL = Invulnerable
            </span>
            <span className="inline-flex items-center gap-1 rounded border-2 border-[#1a1109] bg-[#fef08a] px-2 py-1">
              <RotateCw className="h-3.5 w-3.5" /> Tap Ammo to Reload
            </span>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            disabled={step === 0}
            onClick={() => {
              SoundEngine.playUiClick();
              setStep((s) => Math.max(0, s - 1));
            }}
            className="ink-btn min-h-[42px] rounded-xl bg-[#e5e7eb] px-4 py-2 font-comic text-sm disabled:opacity-40"
          >
            BACK
          </button>

          {step + 1 < steps.length ? (
            <button
              onClick={() => {
                SoundEngine.playUiClick();
                setStep((s) => s + 1);
              }}
              className="ink-btn min-h-[42px] flex-1 rounded-xl bg-[#ff7e1a] px-5 py-2 font-comic text-lg text-[#1a1109]"
            >
              NEXT TIP
            </button>
          ) : (
            <button
              onClick={finish}
              className="ink-btn min-h-[42px] flex-1 rounded-xl bg-[#22c55e] px-5 py-2 font-comic text-lg text-[#1a1109]"
            >
              LET’S QUACK!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
