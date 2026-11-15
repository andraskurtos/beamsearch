import { useLocale } from '../../context/LocaleContext';

interface TreeStageControlsProps {
  mode: 'greedy' | 'beam';
  step: 0 | 1 | 2 | 3;
  beamWidth: number;
  onStepChange: (s: 0 | 1 | 2 | 3) => void;
  onBeamWidthChange: (k: number) => void;
}

export function TreeStageControls({
  mode,
  step,
  beamWidth,
  onStepChange,
  onBeamWidthChange,
}: TreeStageControlsProps) {
  const { t } = useLocale();
  const prevStep = Math.max(0, step - 1) as 0 | 1 | 2 | 3;
  const nextStep = Math.min(3, step + 1) as 0 | 1 | 2 | 3;
  const prefix = mode === 'greedy' ? 'greedy' : 'beam';

  return (
    <div className="brutal-border-sm bg-white p-3.5 flex flex-col gap-3.5">
      {/* Beam Width Slider (Sector 2 only) */}
      {mode === 'beam' ? (
        <div className="pb-3 border-b border-black/15">
          <div className="flex items-center justify-between font-mono text-xs font-bold mb-1.5">
            <label htmlFor="beam-width-slider">{t.ui.beamWidthLabel}</label>
            <span className="bg-[#FF6B6B] brutal-border-sm px-2 py-0.5 text-black">
              k = {beamWidth}
            </span>
          </div>
          <input
            id="beam-width-slider"
            data-testid="beam-width-slider"
            type="range"
            min={1}
            max={5}
            step={1}
            value={beamWidth}
            onChange={(e) => onBeamWidthChange(Number(e.target.value))}
            className="brutal-slider"
          />
          {/* Thumb-aligned tick labels for k = 1..5 */}
          <div className="relative h-5 font-mono text-[10px] text-black/75 mt-1 select-none">
            <span className="absolute left-0 top-0 text-left">
              {t.ui.beamGreedyHint}
            </span>
            <span
              data-testid="beam-tick-2"
              style={{ left: 'calc(25% + 5.5px)' }}
              className="absolute top-0 -translate-x-1/2"
            >
              k=2
            </span>
            <span
              data-testid="beam-tick-3"
              style={{ left: '50%' }}
              className="absolute top-0 -translate-x-1/2"
            >
              k=3
            </span>
            <span
              data-testid="beam-tick-4"
              style={{ left: 'calc(75% - 5.5px)' }}
              className="absolute top-0 -translate-x-1/2"
            >
              k=4
            </span>
            <span className="absolute right-0 top-0 text-right">
              {t.ui.beamWideHint}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between font-mono text-xs font-bold">
          <span>
            {t.ui.stepLabel}: {step} / 3
          </span>
          <span className="bg-black text-[#FFE600] px-2 py-0.5">
            {t.ui.beamGreedyHint}
          </span>
        </div>
      )}

      {/* Step Indicator Dots for Sector 2 */}
      {mode === 'beam' && (
        <div className="flex items-center justify-between font-mono text-xs font-bold">
          <span>
            {t.ui.stepLabel}: {step} / 3
          </span>
          <div className="flex items-center gap-1">
            {([1, 2, 3] as const).map((s) => (
              <span
                key={s}
                className={`inline-block w-5 h-2 brutal-border-sm transition-colors ${
                  step >= s ? 'bg-[#FF6B6B]' : 'bg-[#E5E7EB]'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Unified Step Autopilot / Backstep / Reset Row */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid={`${prefix}-back-btn`}
          disabled={step <= 0}
          onClick={() => onStepChange(prevStep)}
          className="brutal-btn bg-[#FFFDF7] text-black px-3 py-2 text-xs font-mono uppercase"
        >
          ◀ {t.ui.backstep}
        </button>

        <button
          type="button"
          data-testid={`${prefix}-step-btn`}
          disabled={step >= 3}
          onClick={() => onStepChange(nextStep)}
          className="brutal-btn bg-[#FFE600] text-black px-4 py-2 text-xs font-mono uppercase flex-1"
        >
          ▶ {t.ui.stepAutopilot} ({step}/3)
        </button>

        <button
          type="button"
          data-testid={`${prefix}-reset-btn`}
          onClick={() => onStepChange(0)}
          className="brutal-btn bg-[#FFFDF7] text-black px-3 py-2 text-xs font-mono uppercase"
        >
          ↺ {t.ui.reset}
        </button>
      </div>
    </div>
  );
}
