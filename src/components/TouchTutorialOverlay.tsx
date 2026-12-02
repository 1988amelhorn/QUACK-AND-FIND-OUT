import React, { useState } from 'react';
import { Crosshair, Move, RotateCw, Shield, Sparkles, Zap } from 'lucide-react';
import { SoundEngine } from '../game/audio/SoundEngine';
import { SaveManager } from '../game/save/SaveManager';
import { ControlMode } from '../game/types';

interface Props {
  onComplete: () => void;
}

export const TouchTutorialOverlay: React.FC<Props> = ({ onComplete }) => {
  const save = SaveManager.get();
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<ControlMode>(save.settings.controlMode);

  const finish = () => {
    save.settings.tutorialCompleted = true;
    save.settings.controlMode = mode;
    SaveManager.save();
    SoundEngine.playQuack(1.15);
    onComplete();
  };

  const steps = [
    {
      title: '1. MOVE PETE ANYWHERE',
      icon: Move,
      color: '#ff7e1a',
      body: 'Use your Left Thumb anywhere on the lower-left zone to steer Pete 360 degrees. In Floating mode, the stick spawns right where your thumb lands!',
    },
    {
      title: '2. CHOOSE YOUR AIM STYLE',
      icon: Crosshair,
      color: '#38bdf8',
      body: 'Pick how you want to shoot. You can change this anytime in Settings:',
      showModePicker: true,
    },
    {
      title: '3. DODGE, ABILITIES & SWITCH',
      icon: Zap,
      color: '#facc15',
      body: 'Tap ROLL to dash cleanly through enemy bullets, tap the Lightning button for your Special Ability, and tap Weapon Switch to cycle your arsenal.',
    },
    {
      title: '4. RESCUE & FIND SECRETS',
      icon: Sparkles,
      color: '#22c55e',
      body: 'Shoot glowing cracked walls to uncover hidden rooms, free caged ducklings when prompted, and grab bread & coins to upgrade at Duck HQ!',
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

        {current.showModePicker && (
          <div className="mt-3 grid grid-cols-1 gap-2">
            {(
              [
                {
                  id: 'casual',
                  name: 'CASUAL (Default)',
                  desc: 'Auto-aim & auto-fire nearest enemies. Just move & dodge!',
                },
                {
                  id: 'hybrid',
                  name: 'HYBRID',
                  desc: 'Auto-aims targets, tap FIRE or drag stick to override.',
                },
                {
                  id: 'advanced',
                  name: 'ADVANCED TWIN-STICK',
                  desc: 'Full manual 360° aiming & firing with your right thumb.',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  SoundEngine.playUiClick();
                  setMode(opt.id);
                  save.settings.controlMode = opt.id;
                  SaveManager.save();
                }}
                className={`ink-btn rounded-xl p-2.5 text-left ${
                  mode === opt.id ? 'bg-[#facc15] text-[#1a1109]' : 'bg-[#fff7ed] text-[#452710]'
                }`}
              >
                <div className="font-comic text-sm">{opt.name}</div>
                <div className="text-[11px] font-semibold">{opt.desc}</div>
              </button>
            ))}
          </div>
        )}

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
