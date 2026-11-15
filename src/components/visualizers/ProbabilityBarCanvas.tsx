import { motion } from 'motion/react';
import { useLocale } from '../../context/LocaleContext';
import { formatCallout, type LocaleSchema } from '../../locales/types';
import type { ScaledTokenProb } from '../../lib/decodingMath';

interface ProbabilityBarCanvasProps {
  mode: 'temperature' | 'top-p';
  temperature: number;
  topP: number;
  distribution: ScaledTokenProb[];
  lastSampledToken: string | null;
  isProbeInFlight?: boolean;
  calloutTrigger?: 'slider' | 'probe';
  onSelectToken?: (item: ScaledTokenProb) => void;
}

interface ResolvedSamplingCallout {
  targetToken: string;
  tag: string;
  tagColor: string;
  text: string;
}

function resolveSamplingCallout(
  mode: 'temperature' | 'top-p',
  temperature: number,
  topP: number,
  distribution: ScaledTokenProb[],
  lastSampledToken: string | null,
  isProbeInFlight: boolean,
  calloutTrigger: 'slider' | 'probe',
  nucleusCount: number,
  t: LocaleSchema
): ResolvedSamplingCallout | null {
  if (calloutTrigger === 'probe') {
    if (isProbeInFlight || !lastSampledToken) {
      return null;
    }
    const sampledItem = distribution.find((d) => d.token === lastSampledToken);
    if (sampledItem) {
      const displayProb = mode === 'top-p' ? sampledItem.finalProb : sampledItem.rawProb;
      const vars = {
        token: sampledItem.token,
        pct: (displayProb * 100).toFixed(1),
        T: temperature.toFixed(1),
        p: topP.toFixed(2),
        pPct: Math.round(topP * 100),
        count: nucleusCount,
      };

      if (mode === 'top-p') {
        return {
          targetToken: sampledItem.token,
          tag: formatCallout(t.callouts.topP.probeLanded.tag, vars),
          tagColor: 'bg-[#FFE600]',
          text: formatCallout(t.callouts.topP.probeLanded.text, vars),
        };
      }

      if (sampledItem.category === 'creative') {
        return {
          targetToken: sampledItem.token,
          tag: formatCallout(t.callouts.temperature.probeCreative.tag, vars),
          tagColor: 'bg-[#FFE600]',
          text: formatCallout(t.callouts.temperature.probeCreative.text, vars),
        };
      }

      if (sampledItem.category === 'tail') {
        return {
          targetToken: sampledItem.token,
          tag: formatCallout(t.callouts.temperature.probeTail.tag, vars),
          tagColor: 'bg-[#FF6B6B]',
          text: formatCallout(t.callouts.temperature.probeTail.text, vars),
        };
      }

      return {
        targetToken: sampledItem.token,
        tag: formatCallout(t.callouts.temperature.probeSafe.tag, vars),
        tagColor: 'bg-[#A7F3D0]',
        text: formatCallout(t.callouts.temperature.probeSafe.text, vars),
      };
    }
    return null;
  }

  // Slider state
  const nebulaItem = distribution.find((d) => d.token === 'nebula');
  const nebulaPct = nebulaItem ? (nebulaItem.rawProb * 100).toFixed(1) : '99.0';
  const baseVars = {
    T: temperature.toFixed(1),
    p: topP.toFixed(2),
    pPct: Math.round(topP * 100),
    pct: nebulaPct,
    count: nucleusCount,
  };

  if (mode === 'temperature') {
    if (temperature <= 0.4) {
      return {
        targetToken: 'nebula',
        tag: formatCallout(t.callouts.temperature.frozen.tag, baseVars),
        tagColor: 'bg-[#E0E7FF]',
        text: formatCallout(t.callouts.temperature.frozen.text, baseVars),
      };
    }
    if (temperature < 1.2) {
      return {
        targetToken: 'nebula',
        tag: formatCallout(t.callouts.temperature.balanced.tag, baseVars),
        tagColor: 'bg-[#A7F3D0]',
        text: formatCallout(t.callouts.temperature.balanced.text, baseVars),
      };
    }
    return {
      targetToken: 'leviathan',
      tag: formatCallout(t.callouts.temperature.hot.tag, baseVars),
      tagColor: 'bg-[#FFE600]',
      text: formatCallout(t.callouts.temperature.hot.text, baseVars),
    };
  }

  // Top-P mode
  if (topP > 0.9) {
    return {
      targetToken: 'banana',
      tag: formatCallout(t.callouts.topP.tailExposed.tag, baseVars),
      tagColor: 'bg-[#FF6B6B]',
      text: formatCallout(t.callouts.topP.tailExposed.text, baseVars),
    };
  }
  if (topP < 0.8) {
    return {
      targetToken: 'cathedral',
      tag: formatCallout(t.callouts.topP.tooTight.tag, baseVars),
      tagColor: 'bg-[#E0E7FF]',
      text: formatCallout(t.callouts.topP.tooTight.text, baseVars),
    };
  }
  if (temperature >= 1.3) {
    return {
      targetToken: 'cathedral',
      tag: formatCallout(t.callouts.topP.sweetSpot.tag, baseVars),
      tagColor: 'bg-[#A7F3D0]',
      text: formatCallout(t.callouts.topP.sweetSpot.text, baseVars),
    };
  }
  return {
    targetToken: 'leviathan',
    tag: formatCallout(t.callouts.topP.raiseTemp.tag, baseVars),
    tagColor: 'bg-[#FFE600]',
    text: formatCallout(t.callouts.topP.raiseTemp.text, baseVars),
  };
}

export function ProbabilityBarCanvas({
  mode,
  temperature,
  topP,
  distribution,
  lastSampledToken,
  isProbeInFlight = false,
  calloutTrigger = 'slider',
  onSelectToken,
}: ProbabilityBarCanvasProps) {
  const { t } = useLocale();
  const nucleusCount = distribution.filter((d) => d.inNucleus).length;
  const callout = resolveSamplingCallout(
    mode,
    temperature,
    topP,
    distribution,
    lastSampledToken,
    isProbeInFlight,
    calloutTrigger,
    nucleusCount,
    t
  );

  return (
    <div className="flex flex-col h-full justify-between gap-4">
      {/* Live Transmission Banner */}
      <div
        data-testid="live-transmission-banner"
        className="brutal-border-sm brutal-shadow-sm bg-[#FFFDF7] p-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <span className="font-mono text-[10px] uppercase text-black/60 block">
            {t.ui.liveTransmission}
          </span>
          <div className="font-mono text-xs md:text-sm font-bold flex flex-wrap items-center gap-1.5 mt-0.5">
            <span>"{t.promptStage3Prefix}</span>
            <span className="inline-flex items-center gap-1 bg-[#FFE600] brutal-border-sm px-2 py-0.5">
              {lastSampledToken ? `${lastSampledToken}.` : '[ ??? ]'}
            </span>
            <span>"</span>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs font-bold">
          <span className="bg-[#FF6B6B] text-black px-2.5 py-1 brutal-border-sm">
            T = {temperature.toFixed(1)}
          </span>
          {mode === 'top-p' && (
            <span className="bg-[#FFE600] text-black px-2.5 py-1 brutal-border-sm">
              Top-P = {topP.toFixed(2)} ({nucleusCount}/8)
            </span>
          )}
        </div>
      </div>

      {/* Token Probability Radar & Horizontal/Vertical Bars */}
      <div className="brutal-border-sm bg-[#FFFDF7]/95 p-4 flex-1 flex flex-col justify-between gap-2.5">
        {mode === 'top-p' && (
          <div className="flex items-center justify-between bg-[#FFE600] brutal-border-sm px-3 py-1.5 font-mono text-xs font-bold">
            <span>
              🛡️ {t.ui.nucleusZone}: {t.ui.cumulativeThresholdLabel} {(topP * 100).toFixed(0)}%
            </span>
            <span>
              {t.ui.activePoolLabel} {nucleusCount} {t.ui.tokensUnit}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {distribution.map((item) => {
            const isSampled = lastSampledToken === item.token;
            const showLanded = isSampled && !isProbeInFlight;
            const displayProb = mode === 'top-p' ? item.finalProb : item.rawProb;
            const widthPct = Math.max(displayProb * 100, item.inNucleus ? 3 : 0);

            let categoryBadge = t.ui.safeCategory;
            let categoryColor = 'bg-[#E0E7FF] text-black';
            let barFill = 'bg-[#A7F3D0]';

            if (item.category === 'creative') {
              categoryBadge = t.ui.creativeCategory;
              categoryColor = 'bg-[#FFE600] text-black';
              barFill = 'bg-[#FFE600]';
            } else if (item.category === 'tail') {
              categoryBadge = t.ui.tailCategory;
              categoryColor = 'bg-[#FF6B6B] text-black';
              barFill = 'bg-[#FF6B6B]';
            }

            if (!item.inNucleus) {
              barFill = 'bg-[#E5E7EB]';
            }

            const isBottomRow = item.token === 'banana' || item.token === '404_error';

            return (
              <div
                key={item.token}
                data-testid={`token-bar-${item.token}`}
                data-in-nucleus={String(item.inNucleus)}
                onClick={() => {
                  if (item.inNucleus && onSelectToken) {
                    onSelectToken(item);
                  }
                }}
                className={`relative brutal-border-sm p-2 transition-all ${
                  !item.inNucleus
                    ? 'bg-[#E5E7EB] opacity-65 cursor-not-allowed'
                    : showLanded
                    ? 'bg-[#FFFDF7] ring-2 ring-black brutal-shadow-sm cursor-pointer'
                    : 'bg-white hover:bg-[#FFFDF7] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-bold text-sm ${
                        !item.inNucleus ? 'line-through text-black/50' : 'text-black'
                      }`}
                    >
                      "{item.token}"
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 brutal-border-sm ${categoryColor}`}>
                      {categoryBadge}
                    </span>
                    <span className="text-[10px] text-black/60">
                      z={item.logit.toFixed(2)}
                    </span>
                    <span
                      data-probe-target={item.token}
                      className="inline-flex items-center min-h-[18px]"
                    >
                      {showLanded && (
                        <motion.span
                          key={`landed-${item.token}`}
                          data-testid="landed-probe-badge"
                          initial={{ scale: 1.28 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                          className="bg-black text-[#FFE600] px-1.5 py-0.2 text-[10px] font-bold brutal-border-sm"
                        >
                          {t.ui.probeLandedBadge}
                        </motion.span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 font-bold">
                    {!item.inNucleus ? (
                      <span className="bg-black text-white px-1.5 py-0.2 text-[10px]">
                        {t.ui.cutOffStamp}
                      </span>
                    ) : (
                      <>
                        {mode === 'top-p' && (
                          <span className="text-[10px] text-black/55 font-normal">
                            raw {(item.rawProb * 100).toFixed(1)}% →
                          </span>
                        )}
                        <span className="text-xs">
                          {(displayProb * 100).toFixed(1)}%
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Probability Bar Track */}
                <div className="w-full h-4 bg-[#F3F4F6] brutal-border-sm overflow-hidden relative">
                  <motion.div
                    initial={false}
                    animate={{ width: `${widthPct}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    className={`h-full ${barFill} border-r-2 border-black`}
                  />
                </div>

                {/* Option A Floating Speech Bubble Anchored to Target Token Row */}
                {callout && callout.targetToken === item.token && (
                  <motion.div
                    key={`sampling-callout-${mode}-${callout.targetToken}-${callout.tag}`}
                    data-testid="sampling-callout-bubble"
                    data-target-token={item.token}
                    initial={{ scale: 0.92, y: isBottomRow ? 4 : -4 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className={`absolute left-3 right-3 z-20 bg-[#FFFDF7] brutal-border brutal-shadow p-2.5 text-black pointer-events-none ${
                      isBottomRow ? 'bottom-full mb-2' : 'top-full mt-2'
                    }`}
                  >
                    {isBottomRow ? (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-2.5 left-6 w-0 h-0 border-x-[8px] border-x-transparent border-t-[10px] border-t-black"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="absolute -top-2.5 left-6 w-0 h-0 border-x-[8px] border-x-transparent border-b-[10px] border-b-black"
                      />
                    )}
                    <span
                      className={`inline-block font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 brutal-border-sm mb-1 ${callout.tagColor}`}
                    >
                      {callout.tag}
                    </span>
                    <p className="text-[11px] leading-snug font-medium text-black">
                      {callout.text}
                    </p>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-[11px] font-mono text-black/70 pt-1 flex items-center justify-between">
          <span>{t.ui.clickBarHint}</span>
          <span>∑ P = 100.0%</span>
        </div>
      </div>
    </div>
  );
}
