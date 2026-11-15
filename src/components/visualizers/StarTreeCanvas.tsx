import { motion } from 'motion/react';
import { useLocale } from '../../context/LocaleContext';
import { formatCallout, type LocaleSchema } from '../../locales/types';
import { BEAM_TREE_DATA, type StarTreeNode } from '../../data/decodingData';
import { evaluateBeamSearch, type EvaluatedBeamPath } from '../../lib/decodingMath';

interface StarTreeCanvasProps {
  mode: 'greedy' | 'beam';
  step: 0 | 1 | 2 | 3;
  beamWidth: number;
}

interface PositionedNode {
  node: StarTreeNode;
  depth: 0 | 1 | 2 | 3;
  x: number;
  y: number;
  parentId?: string;
}

const NODE_COORDS: Record<string, { x: number; y: number; depth: 0 | 1 | 2 | 3 }> = {
  root: { x: 70, y: 215, depth: 0 },
  // Step 1
  'n-nothing': { x: 270, y: 95, depth: 1 },
  'n-a': { x: 270, y: 215, depth: 1 },
  'n-two': { x: 270, y: 315, depth: 1 },
  'n-earth': { x: 270, y: 390, depth: 1 },
  // Step 2
  'n-nothing-at': { x: 520, y: 60, depth: 2 },
  'n-nothing-but': { x: 520, y: 130, depth: 2 },
  'n-a-glowing': { x: 520, y: 195, depth: 2 },
  'n-a-distant': { x: 520, y: 260, depth: 2 },
  'n-two-binary': { x: 520, y: 325, depth: 2 },
  'n-earth-below': { x: 520, y: 390, depth: 2 },
  // Step 3
  'n-nothing-at-all': { x: 775, y: 60, depth: 3 },
  'n-nothing-but-dust': { x: 775, y: 130, depth: 3 },
  'n-a-glowing-nebula': { x: 775, y: 195, depth: 3 },
  'n-a-distant-comet': { x: 775, y: 260, depth: 3 },
  'n-two-binary-suns': { x: 775, y: 325, depth: 3 },
  'n-earth-below-shining': { x: 775, y: 390, depth: 3 },
};

function flattenTree(node: StarTreeNode, parentId?: string): PositionedNode[] {
  const coords = NODE_COORDS[node.id];
  const current: PositionedNode = {
    node,
    depth: coords.depth,
    x: coords.x,
    y: coords.y,
    parentId,
  };
  const children = (node.children ?? []).flatMap((c) => flattenTree(c, node.id));
  return [current, ...children];
}

const ALL_NODES = flattenTree(BEAM_TREE_DATA);

function getNodeState(
  nodeId: string,
  depth: number,
  currentStep: number,
  paths: EvaluatedBeamPath[]
): {
  status: 'unreached' | 'winner' | 'active' | 'pruned';
  cumulativeProb?: number;
} {
  if (depth === 0) return { status: 'winner' };
  if (depth > currentStep) return { status: 'unreached' };

  const matching = paths.filter((p) => p.nodeIds.includes(nodeId));
  if (matching.length === 0) return { status: 'unreached' };

  const winnerMatch = matching.find((p) => p.status === 'winner');
  if (winnerMatch) {
    return { status: 'winner', cumulativeProb: winnerMatch.cumulativeProb };
  }

  const activeMatch = matching.find((p) => p.status === 'active' || p.inTopK);
  if (activeMatch && (currentStep < 3 || depth < 3)) {
    return { status: 'active', cumulativeProb: activeMatch.cumulativeProb };
  }

  const bestMatch = matching[0];
  return { status: 'pruned', cumulativeProb: bestMatch.cumulativeProb };
}

interface ResolvedTreeCallout {
  primaryNodeId: string;
  tailSide: 'left' | 'right';
  tag: string;
  tagColor: string;
  text: string;
  secondaryNodeId?: string;
  secondaryBadge?: string;
  secondaryColor?: string;
}

function resolveTreeCallout(
  mode: 'greedy' | 'beam',
  step: 0 | 1 | 2 | 3,
  effectiveK: number,
  t: LocaleSchema
): ResolvedTreeCallout {
  if (mode === 'greedy') {
    if (step === 0) {
      return {
        primaryNodeId: 'root',
        tailSide: 'left',
        tag: t.callouts.greedy.step0.tag,
        tagColor: 'bg-[#FFE600]',
        text: t.callouts.greedy.step0.text,
      };
    }
    if (step === 1) {
      return {
        primaryNodeId: 'n-nothing',
        tailSide: 'left',
        tag: t.callouts.greedy.step1.tag,
        tagColor: 'bg-[#FF6B6B]',
        text: t.callouts.greedy.step1.text,
        secondaryNodeId: 'n-a',
        secondaryBadge: t.callouts.greedy.step1.secondaryBadge,
        secondaryColor: 'bg-[#E5E7EB]',
      };
    }
    if (step === 2) {
      return {
        primaryNodeId: 'n-nothing-at',
        tailSide: 'left',
        tag: t.callouts.greedy.step2.tag,
        tagColor: 'bg-[#FF6B6B]',
        text: t.callouts.greedy.step2.text,
        secondaryNodeId: 'n-a-glowing',
        secondaryBadge: t.callouts.greedy.step2.secondaryBadge,
        secondaryColor: 'bg-[#FFE600]',
      };
    }
    return {
      primaryNodeId: 'n-nothing-at-all',
      tailSide: 'right',
      tag: t.callouts.greedy.step3.tag,
      tagColor: 'bg-[#FF6B6B]',
      text: t.callouts.greedy.step3.text,
      secondaryNodeId: 'n-a-glowing-nebula',
      secondaryBadge: t.callouts.greedy.step3.secondaryBadge,
      secondaryColor: 'bg-[#A7F3D0]',
    };
  }

  // Beam mode
  if (step === 0) {
    return {
      primaryNodeId: 'root',
      tailSide: 'left',
      tag: formatCallout(t.callouts.beam.step0.tag, { k: effectiveK }),
      tagColor: 'bg-[#FFE600]',
      text: formatCallout(t.callouts.beam.step0.text, { k: effectiveK }),
    };
  }

  if (effectiveK === 1) {
    const k1NodeMap: Record<1 | 2 | 3, string> = {
      1: 'n-nothing',
      2: 'n-nothing-at',
      3: 'n-nothing-at-all',
    };
    return {
      primaryNodeId: k1NodeMap[step],
      tailSide: step === 3 ? 'right' : 'left',
      tag: t.callouts.beam.k1Warning.tag,
      tagColor: 'bg-[#FF6B6B]',
      text: t.callouts.beam.k1Warning.text,
    };
  }

  if (step === 1) {
    return {
      primaryNodeId: 'n-a',
      tailSide: 'left',
      tag: formatCallout(t.callouts.beam.step1.tag, { k: effectiveK }),
      tagColor: 'bg-[#A7F3D0]',
      text: formatCallout(t.callouts.beam.step1.text, { k: effectiveK }),
      secondaryNodeId: 'n-nothing',
      secondaryBadge: t.callouts.beam.step1.secondaryBadge,
      secondaryColor: 'bg-[#FF6B6B]',
    };
  }

  if (step === 2) {
    return {
      primaryNodeId: 'n-a-glowing',
      tailSide: 'left',
      tag: t.callouts.beam.step2.tag,
      tagColor: 'bg-[#FFE600]',
      text: t.callouts.beam.step2.text,
      secondaryNodeId: 'n-nothing-at',
      secondaryBadge: t.callouts.beam.step2.secondaryBadge,
      secondaryColor: 'bg-[#A7F3D0]',
    };
  }

  return {
    primaryNodeId: 'n-a-glowing-nebula',
    tailSide: 'right',
    tag: t.callouts.beam.step3.tag,
    tagColor: 'bg-[#A7F3D0]',
    text: formatCallout(t.callouts.beam.step3.text, { k: effectiveK }),
  };
}

export function StarTreeCanvas({ mode, step, beamWidth }: StarTreeCanvasProps) {
  const { t } = useLocale();
  const effectiveK = mode === 'greedy' ? 1 : beamWidth;
  const paths = evaluateBeamSearch(BEAM_TREE_DATA, effectiveK, step);
  const winningPath = paths.find((p) => p.status === 'winner');
  const callout = resolveTreeCallout(mode, step, effectiveK, t);
  const primaryCoords = NODE_COORDS[callout.primaryNodeId];
  const primaryBoxHalfW = primaryCoords.depth === 0 ? 52.5 : 68;
  const secondaryCoords = callout.secondaryNodeId
    ? NODE_COORDS[callout.secondaryNodeId]
    : undefined;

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
            <span>"{t.promptPrefix}</span>
            {winningPath && winningPath.tokens.length > 0 ? (
              <span className="inline-flex flex-wrap items-center gap-1">
                {winningPath.tokens.map((token, idx) => (
                  <motion.span
                    key={`${idx}-${token}`}
                    initial={{ scale: 0.75, y: 6 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className="inline-block bg-[#FFE600] brutal-border-sm px-2 py-0.5"
                  >
                    {idx > 0 ? ` ${token}` : token}
                  </motion.span>
                ))}
              </span>
            ) : (
              <span className="text-black/40">[ ... ]</span>
            )}
            <span>"</span>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs font-bold">
          {/* Animated Beam Window Badge */}
          <motion.span
            key={`k-badge-${effectiveK}`}
            initial={{ scale: 1.25, backgroundColor: '#FF6B6B' }}
            animate={{ scale: 1, backgroundColor: '#000000' }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            data-testid="active-k-readout"
            className="bg-black text-[#FFE600] px-2.5 py-1 brutal-border-sm inline-flex items-center gap-1.5"
          >
            <span>k = {effectiveK}</span>
            <span className="inline-flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-3 border border-black ${
                    i < effectiveK ? 'bg-[#FFE600]' : 'bg-white/25'
                  }`}
                />
              ))}
            </span>
          </motion.span>

          {winningPath && (
            <motion.span
              key={`prob-${winningPath.cumulativeProb}`}
              initial={{ scale: 1.18 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 350, damping: 22 }}
              className={`px-2.5 py-1 brutal-border-sm ${
                winningPath.cumulativeProb >= 0.2
                  ? 'bg-[#A7F3D0] text-black'
                  : 'bg-[#FF6B6B] text-black'
              }`}
            >
              P = {winningPath.cumulativeProb.toFixed(3)}
            </motion.span>
          )}
        </div>
      </div>

      {/* SVG Star-Token Tree + Floating Explanatory Bubbles */}
      <div className="brutal-border-sm bg-[#FFFDF7]/95 p-2 overflow-x-auto">
        <div className="relative min-w-[680px]">
          <svg
            viewBox="0 0 920 445"
            className="w-full h-auto select-none block"
            role="img"
            aria-label="Star-Token Beam Search Tree"
          >
          {/* Step Column Headers & Active Step Highlight Column */}
          {[
            { label: t.ui.rootLabel, x: 70 },
            { label: `${t.ui.stepLabel} 1`, x: 270 },
            { label: `${t.ui.stepLabel} 2`, x: 520 },
            { label: `${t.ui.stepLabel} 3`, x: 775 },
          ].map((col, idx) => {
            const isCurrentStep = idx === step && step > 0;
            return (
              <g key={col.label}>
                {isCurrentStep && (
                  <motion.rect
                    layoutId="active-step-column-highlight"
                    x={col.x - 74}
                    y={32}
                    width={148}
                    height={395}
                    fill="#FFE600"
                    fillOpacity={0.18}
                    stroke="#000000"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                  />
                )}
                <line
                  x1={col.x}
                  y1={28}
                  x2={col.x}
                  y2={425}
                  stroke="#000000"
                  strokeOpacity={0.12}
                  strokeDasharray="4 4"
                />
                <rect
                  x={col.x - 58}
                  y={6}
                  width={116}
                  height={22}
                  fill={idx <= step ? '#FFE600' : '#E5E7EB'}
                  stroke="#000000"
                  strokeWidth={2}
                />
                <text
                  x={col.x}
                  y={21}
                  textAnchor="middle"
                  className="font-mono text-[10px] font-bold fill-black"
                >
                  {col.label}
                </text>
              </g>
            );
          })}

          {/* Animated Connector Beams */}
          {ALL_NODES.filter((n) => n.parentId).map((item) => {
            const parent = NODE_COORDS[item.parentId!];
            const state = getNodeState(item.node.id, item.depth, step, paths);
            const isReached = state.status !== 'unreached';

            let stroke = '#9CA3AF';
            let strokeWidth = 2;
            let dashArray = '5 5';

            if (state.status === 'winner') {
              stroke = '#FF6B6B';
              strokeWidth = 5;
              dashArray = 'none';
            } else if (state.status === 'active') {
              stroke = '#000000';
              strokeWidth = 3.5;
              dashArray = 'none';
            } else if (state.status === 'pruned') {
              stroke = '#6B7280';
              strokeWidth = 2;
              dashArray = '4 4';
            }

            const dPath = `M ${parent.x + 56} ${parent.y} C ${(parent.x + item.x) / 2} ${parent.y}, ${(parent.x + item.x) / 2} ${item.y}, ${item.x - 68} ${item.y}`;

            return (
              <g key={`edge-group-${item.node.id}`}>
                {/* Background faint guide track */}
                <path
                  d={dPath}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
                {/* Animated active/pruned beam */}
                <motion.path
                  d={dPath}
                  fill="none"
                  initial={false}
                  animate={{
                    pathLength: isReached ? 1 : 0,
                    opacity: isReached ? 1 : 0,
                    stroke,
                    strokeWidth,
                  }}
                  transition={{
                    pathLength: { type: 'spring', stiffness: 220, damping: 26 },
                    opacity: { duration: 0.15 },
                    strokeWidth: { type: 'spring', stiffness: 300, damping: 20 },
                  }}
                  strokeDasharray={dashArray}
                />
              </g>
            );
          })}

          {/* Animated Star-Token Nodes */}
          {ALL_NODES.map((item) => {
            const state = getNodeState(item.node.id, item.depth, step, paths);
            const isRoot = item.depth === 0;
            const isReached = state.status !== 'unreached';

            let bg = '#FFFFFF';
            let textColor = '#000000';
            let badgeText = `p=${item.node.prob.toFixed(2)}`;

            if (isRoot) {
              bg = '#FFE600';
              badgeText = t.ui.promptBadge;
            } else if (state.status === 'winner') {
              bg = '#FF6B6B';
            } else if (state.status === 'active') {
              bg = '#A7F3D0';
            } else if (state.status === 'pruned') {
              bg = '#E5E7EB';
              textColor = '#6B7280';
            } else {
              bg = '#F3F4F6';
              textColor = '#9CA3AF';
            }

            const boxW = isRoot ? 105 : 136;
            const boxH = 46;
            const targetScale = isRoot
              ? 1
              : state.status === 'winner'
              ? 1.05
              : state.status === 'active'
              ? 1.01
              : state.status === 'pruned'
              ? 0.94
              : 0.88;

            return (
              <g
                key={item.node.id}
                transform={`translate(${item.x}, ${item.y})`}
              >
                <motion.g
                  initial={false}
                  animate={{
                    scale: targetScale,
                    opacity: isReached ? 1 : 0.45,
                  }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                >
                  <g transform={`translate(${-boxW / 2}, ${-boxH / 2})`}>
                    {/* Hard Offset Shadow */}
                    <rect
                      x={3}
                      y={3}
                      width={boxW}
                      height={boxH}
                      fill="#000000"
                      opacity={isReached ? 1 : 0.2}
                    />
                    {/* Node Box */}
                    <rect
                      x={0}
                      y={0}
                      width={boxW}
                      height={boxH}
                      fill={bg}
                      stroke="#000000"
                      strokeWidth={state.status === 'winner' ? 3 : 2.5}
                    />
                    {/* Token Label */}
                    <text
                      x={boxW / 2}
                      y={19}
                      textAnchor="middle"
                      fill={textColor}
                      style={{
                        textDecoration: state.status === 'pruned' ? 'line-through' : 'none',
                      }}
                      className="font-mono text-[13px] font-bold"
                    >
                      {state.status === 'winner'
                        ? '★ '
                        : state.status === 'pruned'
                        ? '✕ '
                        : '● '}
                      "{item.node.token}"
                    </text>
                    {/* Probability / Pruned Sub-Label */}
                    <text
                      x={boxW / 2}
                      y={36}
                      textAnchor="middle"
                      fill={textColor}
                      className="font-mono text-[10px] font-bold"
                    >
                      {badgeText}
                      {item.depth === 3 && state.cumulativeProb !== undefined
                        ? ` | Σ=${state.cumulativeProb.toFixed(3)}`
                        : ''}
                    </text>
                  </g>
                </motion.g>
              </g>
            );
          })}
          </svg>

          {/* Primary Floating Comic Speech Bubble (Option A) */}
          <motion.div
            key={`callout-${mode}-${step}-${effectiveK}-${callout.primaryNodeId}`}
            data-testid="tree-callout-bubble"
            data-target-node={callout.primaryNodeId}
            data-tail-side={callout.tailSide}
            initial={{ scale: 0.88, y: 6 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            style={
              callout.tailSide === 'left'
                ? {
                    left: `${((primaryCoords.x + primaryBoxHalfW + 14) / 920) * 100}%`,
                    top: `${Math.min(Math.max((primaryCoords.y / 445) * 100, 16), 82)}%`,
                  }
                : {
                    right: `${((920 - (primaryCoords.x - primaryBoxHalfW - 14)) / 920) * 100}%`,
                    top: `${Math.min(Math.max((primaryCoords.y / 445) * 100, 16), 82)}%`,
                  }
            }
            className="absolute -translate-y-1/2 z-20 w-[235px] md:w-[265px] bg-[#FFFDF7] brutal-border brutal-shadow p-2.5 pointer-events-none"
          >
            {/* Comic Triangle Pointer Tail */}
            {callout.tailSide === 'left' ? (
              <span
                aria-hidden="true"
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[8px] border-y-transparent border-r-[10px] border-r-black"
              />
            ) : (
              <span
                aria-hidden="true"
                className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[8px] border-y-transparent border-l-[10px] border-l-black"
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

          {/* Secondary Comparison Mini-Badge (Option A) */}
          {callout.secondaryNodeId && callout.secondaryBadge && secondaryCoords && (
            <motion.div
              key={`sec-${mode}-${step}-${callout.secondaryNodeId}`}
              data-testid="tree-secondary-badge"
              data-secondary-node={callout.secondaryNodeId}
              initial={{ scale: 0.8, x: 6 }}
              animate={{ scale: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 22 }}
              style={
                secondaryCoords.depth === 3
                  ? {
                      right: `${((920 - (secondaryCoords.x - 68 - 10)) / 920) * 100}%`,
                      top: `${(secondaryCoords.y / 445) * 100}%`,
                    }
                  : {
                      left: `${((secondaryCoords.x + 68 + 10) / 920) * 100}%`,
                      top: `${(secondaryCoords.y / 445) * 100}%`,
                    }
              }
              className={`absolute -translate-y-1/2 z-10 px-2 py-0.5 font-mono text-[10px] font-bold brutal-border-sm brutal-shadow-sm whitespace-nowrap pointer-events-none ${
                callout.secondaryColor ?? 'bg-[#FFE600]'
              }`}
            >
              {callout.secondaryBadge}
            </motion.div>
          )}
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono bg-[#FFFDF7] brutal-border-sm px-3 py-2">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 bg-[#FF6B6B] brutal-border-sm inline-block" /> {t.ui.bestRoute}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 bg-[#A7F3D0] brutal-border-sm inline-block" /> {t.ui.activeBeam}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 bg-[#E5E7EB] brutal-border-sm inline-block" /> {t.ui.prunedStamp}
          </span>
        </div>
        {winningPath && (
          <span>
            {t.ui.sequenceProbability}{' '}
            <strong>{(winningPath.cumulativeProb * 100).toFixed(1)}%</strong>
          </span>
        )}
      </div>
    </div>
  );
}
