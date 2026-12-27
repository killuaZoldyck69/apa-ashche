import {
  MATCH_SETTING_BOUNDS,
  type MatchPresetId,
} from '@apa-ashche/shared';
import { SlidersHorizontal, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

const PRESET_CARDS: Array<{
  id: MatchPresetId;
  label: string;
  subtitle: string;
  activeClass: string;
}> = [
  {
    id: 'standard',
    label: 'STANDARD',
    subtitle: 'Balanced 6–8 min',
    activeClass: 'bg-civic text-outline',
  },
  {
    id: 'turbo',
    label: 'TURBO',
    subtitle: 'Fast 3–5 min',
    activeClass: 'bg-sky-400 text-outline',
  },
  {
    id: 'chaos',
    label: 'CHAOS',
    subtitle: 'Early patrol & heat',
    activeClass: 'bg-panic text-white',
  },
];

export function MatchSettingsModal() {
  const phase = useGameStore((s) => s.phase);
  const isHost = useGameStore((s) => s.isHost);
  const matchSettings = useGameStore((s) => s.matchSettings);
  const updateMatchSettings = useGameStore((s) => s.updateMatchSettings);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  if (phase !== 'lobby') {
    return null;
  }

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Match Rules"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl border-[4px] border-outline bg-amber-50 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-700 text-white shadow-[0_3px_0_0_#090d16]">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold leading-none sm:text-2xl">
                  MATCH RULES
                </h2>
                <span
                  className={`rounded-lg border-2 border-outline px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                    isHost
                      ? 'bg-civic text-outline'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {isHost ? 'Host Editable' : 'View Only'}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-bold text-slate-600">
                Tune round speed, cooldowns, and street chaos before starting.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close match rules"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* One-Click Presets */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          {PRESET_CARDS.map((card) => {
            const active = matchSettings.preset === card.id;
            return (
              <button
                key={card.id}
                type="button"
                disabled={!isHost}
                onClick={() => updateMatchSettings({ preset: card.id })}
                className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border-[3px] border-outline px-2 py-1.5 text-center shadow-[0_3px_0_0_#090d16] transition-transform ${
                  active
                    ? card.activeClass
                    : 'bg-white text-outline hover:bg-amber-100'
                } ${
                  isHost
                    ? 'cursor-pointer active:translate-y-[2px]'
                    : 'cursor-not-allowed opacity-85'
                }`}
              >
                <span className="font-display text-xs font-bold tracking-wide sm:text-sm">
                  {card.label}
                </span>
                <span className="text-[10px] font-bold opacity-85">
                  {card.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sliders */}
        <div className="space-y-3 rounded-2xl border-[3px] border-outline bg-white p-3.5 sm:p-4">
          <SettingSlider
            label="Discussion Time"
            value={matchSettings.discussionSec}
            unit="s"
            min={MATCH_SETTING_BOUNDS.discussionSec.min}
            max={MATCH_SETTING_BOUNDS.discussionSec.max}
            step={1}
            disabled={!isHost}
            onChange={(discussionSec) => updateMatchSettings({ discussionSec })}
          />
          <SettingSlider
            label="Voting Time"
            value={matchSettings.votingSec}
            unit="s"
            min={MATCH_SETTING_BOUNDS.votingSec.min}
            max={MATCH_SETTING_BOUNDS.votingSec.max}
            step={5}
            disabled={!isHost}
            onChange={(votingSec) => updateMatchSettings({ votingSec })}
          />
          <SettingSlider
            label="Sabotage Cooldown"
            value={matchSettings.sabotageCooldownSec}
            unit="s"
            min={MATCH_SETTING_BOUNDS.sabotageCooldownSec.min}
            max={MATCH_SETTING_BOUNDS.sabotageCooldownSec.max}
            step={2}
            disabled={!isHost}
            onChange={(sabotageCooldownSec) =>
              updateMatchSettings({ sabotageCooldownSec })
            }
          />
          <SettingSlider
            label="Patrol Panic Threshold"
            value={matchSettings.patrolDeployPanic}
            unit="%"
            min={MATCH_SETTING_BOUNDS.patrolDeployPanic.min}
            max={MATCH_SETTING_BOUNDS.patrolDeployPanic.max}
            step={5}
            disabled={!isHost}
            onChange={(patrolDeployPanic) =>
              updateMatchSettings({ patrolDeployPanic })
            }
          />
          <SettingSlider
            label="Muscle Taka Target"
            prefix="৳"
            value={matchSettings.muscleWinTargetTk}
            min={MATCH_SETTING_BOUNDS.muscleWinTargetTk.min}
            max={MATCH_SETTING_BOUNDS.muscleWinTargetTk.max}
            step={250}
            disabled={!isHost}
            onChange={(muscleWinTargetTk) =>
              updateMatchSettings({ muscleWinTargetTk })
            }
          />

          <div className="flex items-center justify-between border-t-2 border-outline/15 pt-3">
            <div>
              <div className="font-display text-sm font-bold text-outline">
                Bazaar Inflation Events
              </div>
              <div className="text-[11px] font-bold text-slate-600">
                LPG shortage, fuel hike &amp; TCB subsidy drops
              </div>
            </div>
            <button
              type="button"
              disabled={!isHost}
              onClick={() =>
                updateMatchSettings({
                  bazaarEventsEnabled: !matchSettings.bazaarEventsEnabled,
                })
              }
              className={`min-h-[44px] min-w-[78px] rounded-2xl border-[3px] border-outline px-3 font-mono text-xs font-extrabold uppercase shadow-[0_3px_0_0_#090d16] ${
                matchSettings.bazaarEventsEnabled
                  ? 'bg-civic text-outline'
                  : 'bg-slate-300 text-slate-700'
              } ${
                isHost
                  ? 'cursor-pointer active:translate-y-[2px]'
                  : 'cursor-not-allowed opacity-85'
              }`}
            >
              {matchSettings.bazaarEventsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

interface SettingSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  prefix?: string;
  disabled: boolean;
  onChange: (value: number) => void;
}

function SettingSlider({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  prefix = '',
  disabled,
  onChange,
}: SettingSliderProps) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between text-xs font-bold">
        <span className="font-display text-sm text-outline">{label}</span>
        <span className="rounded-lg border-2 border-outline bg-amber-100 px-2 py-0.5 font-mono text-xs font-bold text-outline">
          {prefix}
          {value.toLocaleString()}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`h-3 w-full appearance-none rounded-lg border-2 border-outline bg-slate-200 accent-slate-800 ${
          disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
        }`}
      />
      <div className="mt-0.5 flex justify-between font-mono text-[10px] font-bold text-slate-500">
        <span>
          {prefix}
          {min.toLocaleString()}
          {unit}
        </span>
        <span>
          {prefix}
          {max.toLocaleString()}
          {unit}
        </span>
      </div>
    </label>
  );
}
