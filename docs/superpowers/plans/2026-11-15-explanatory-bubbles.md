# Explanatory Floating Bubbles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add localized Neo-Brutalist floating speech bubbles and secondary comparison mini-badges directly onto the right-hand Star-Tree and Probability-Bar visualizations across Sectors 1–4.

**Architecture:** Extend `LocaleSchema` (`src/locales/types.ts`, `en.ts`, `hu.ts`) with a structured `callouts` dictionary and a pure interpolation helper `formatCallout(template, vars)`. Render positioned HTML speech-bubble overlays (`data-testid="tree-callout-bubble"`) and secondary mini-badges (`data-testid="tree-secondary-badge"`) over the `920×445` SVG in `StarTreeCanvas.tsx`, and render inline top-tailed speech bubbles (`data-testid="sampling-callout-bubble"`) under the active target token row in `ProbabilityBarCanvas.tsx` driven by whether the latest user action was a slider adjustment or a probe landing.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-15-explanatory-bubbles-design.md`

## Global Constraints

- Neo-Brutalist Zine aesthetic: `#FFFDF7` warm paper background, `#FFE600` acid yellow / `#FF6B6B` coral / `#A7F3D0` mint tags, `2.5px–3px solid #000` borders, hard `4px 4px 0px #000` offset shadows.
- Zero hardcoded English or Hungarian copy in components; all callout tags, body strings, and secondary badges live in `src/locales/en.ts` and `src/locales/hu.ts` typed via `src/locales/types.ts`.
- Never obscure sibling nodes being compared in the tree visualization.

## Review Focus

1. **Step 3 right-edge overflow in `StarTreeCanvas`:** At `step === 3`, target nodes sit at `x = 775` (near the right edge of the `920`-wide viewBox); the floating bubble must flip to the left of the node (`data-tail-side="right"`) so it never clips off-screen.
2. **Sector 2 `k = 1` collapse warning:** When `mode === 'beam'`, `beamWidth === 1`, and `step > 0`, the callout must display the `beamK1Warning` message pointing to the active `"nothing"` branch node instead of claiming parallel beams are open.
3. **Probe flight vs. slider priority in Sectors 3 & 4:** Clicking `Fire Sample Probe` must wait until the `450ms` flight lands (`!isProbeInFlight`) before showing the landed-probe bubble on that bar, and moving a `Temperature` or `Top-P` slider afterward must switch the bubble back to the slider threshold explanation.
4. **Placeholder interpolation completeness:** Every `{k}`, `{T}`, `{p}`, `{pPct}`, `{token}`, `{pct}`, and `{count}` placeholder in `en.ts` and `hu.ts` must resolve to formatted values with zero raw `{...}` braces left in the DOM.
5. **Live `EN ↔ HU` locale switching:** Clicking `nav-lang-toggle` while a bubble is open immediately translates the bubble tag, body text, and secondary mini-badge into Hungarian.

---

### Task 1: Callout Locale Schema & Sectors 1–2 Star-Tree Floating Bubbles (`StarTreeCanvas`)

**Files:**
- Modify: `src/locales/types.ts`
- Modify: `src/locales/en.ts`
- Modify: `src/locales/hu.ts`
- Modify: `src/components/visualizers/StarTreeCanvas.tsx`
- Test: `src/components/visualizers/__tests__/StarTreeStages.test.tsx`

**Interfaces:**
- Produces in `src/locales/types.ts`:
  ```ts
  export interface CalloutCopy {
    tag: string;
    text: string;
    secondaryBadge?: string;
  }

  export interface CalloutsLocaleSchema {
    greedy: {
      step0: CalloutCopy;
      step1: CalloutCopy;
      step2: CalloutCopy;
      step3: CalloutCopy;
    };
    beam: {
      step0: CalloutCopy;
      k1Warning: CalloutCopy;
      step1: CalloutCopy;
      step2: CalloutCopy;
      step3: CalloutCopy;
    };
    temperature: {
      probeSafe: CalloutCopy;
      probeCreative: CalloutCopy;
      probeTail: CalloutCopy;
      frozen: CalloutCopy;
      balanced: CalloutCopy;
      hot: CalloutCopy;
    };
    topP: {
      probeLanded: CalloutCopy;
      tailExposed: CalloutCopy;
      sweetSpot: CalloutCopy;
      tooTight: CalloutCopy;
      raiseTemp: CalloutCopy;
    };
  }
  ```
  Added to `LocaleSchema` as `callouts: CalloutsLocaleSchema`.
- Produces in `src/components/visualizers/StarTreeCanvas.tsx`:
  - Floating bubble element with `data-testid="tree-callout-bubble"`, `data-target-node="<nodeId>"`, and `data-tail-side="left" | "right"`.
  - Secondary comparison badge element (when present for current step) with `data-testid="tree-secondary-badge"` and `data-secondary-node="<nodeId>"`.

- [x] **Step 1: Write the failing tests in `src/components/visualizers/__tests__/StarTreeStages.test.tsx`**

Add assertions to `StarTreeStages.test.tsx` verifying:
```tsx
// In Stage 1 test:
expect(screen.getByTestId('tree-callout-bubble')).toHaveAttribute('data-target-node', 'root');

fireEvent.click(stepBtn); // Step 1 -> points at n-nothing, secondary on n-a
expect(screen.getByTestId('tree-callout-bubble')).toHaveAttribute('data-target-node', 'n-nothing');
expect(screen.getByTestId('tree-callout-bubble')).toHaveTextContent('0.45');
expect(screen.getByTestId('tree-secondary-badge')).toHaveAttribute('data-secondary-node', 'n-a');

fireEvent.click(stepBtn); // Step 2 -> points at n-nothing-at, secondary on n-a-glowing
expect(screen.getByTestId('tree-callout-bubble')).toHaveAttribute('data-target-node', 'n-nothing-at');
expect(screen.getByTestId('tree-secondary-badge')).toHaveAttribute('data-secondary-node', 'n-a-glowing');

fireEvent.click(stepBtn); // Step 3 -> flips tail to right (Review Focus #1), secondary on n-a-glowing-nebula
expect(screen.getByTestId('tree-callout-bubble')).toHaveAttribute('data-target-node', 'n-nothing-at-all');
expect(screen.getByTestId('tree-callout-bubble')).toHaveAttribute('data-tail-side', 'right');
expect(screen.getByTestId('tree-secondary-badge')).toHaveAttribute('data-secondary-node', 'n-a-glowing-nebula');

// In Stage 2 test:
// Review Focus #2: k=1 in Sector 2 shows k=1 Greedy collapse warning
fireEvent.change(kSlider, { target: { value: '1' } });
fireEvent.click(stepBtn); // Step 1 with k=1
expect(screen.getByTestId('tree-callout-bubble')).toHaveTextContent(/Greedy/i);

// Widen k=3 at Step 2 -> points at n-a-glowing, secondary on n-nothing-at, no raw braces (Review Focus #4)
fireEvent.change(kSlider, { target: { value: '3' } });
fireEvent.click(stepBtn); // Step 2
expect(screen.getByTestId('tree-callout-bubble')).toHaveAttribute('data-target-node', 'n-a-glowing');
expect(screen.getByTestId('tree-callout-bubble').textContent).not.toMatch(/\{|\}/);
expect(screen.getByTestId('tree-secondary-badge')).toHaveAttribute('data-secondary-node', 'n-nothing-at');
```

- [x] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL with `Unable to find an element by: [data-testid="tree-callout-bubble"]`

- [x] **Step 3: Add `CalloutsLocaleSchema` to `src/locales/types.ts`, populate `src/locales/en.ts` and `src/locales/hu.ts`, and render the floating bubble + secondary mini-badge in `src/components/visualizers/StarTreeCanvas.tsx`**

Implement the exact node mappings from Spec Section 5:
- Greedy (`mode === 'greedy'`):
  - `step === 0`: primary `root` (`tail: 'left'`), no secondary
  - `step === 1`: primary `n-nothing` (`tail: 'left'`), secondary `n-a`
  - `step === 2`: primary `n-nothing-at` (`tail: 'left'`), secondary `n-a-glowing`
  - `step === 3`: primary `n-nothing-at-all` (`tail: 'right'`), secondary `n-a-glowing-nebula`
- Beam (`mode === 'beam'`):
  - `step === 0`: primary `root` (`tail: 'left'`), interpolates `{k: beamWidth}`
  - `beamWidth === 1 && step > 0`: primary active `"nothing"` node at current depth (`n-nothing`, `n-nothing-at`, or `n-nothing-at-all`, with `tail: step === 3 ? 'right' : 'left'`), copy `t.callouts.beam.k1Warning`
  - `beamWidth >= 2 && step === 1`: primary `n-a` (`tail: 'left'`), secondary `n-nothing`, interpolates `{k: beamWidth}`
  - `beamWidth >= 2 && step === 2`: primary `n-a-glowing` (`tail: 'left'`), secondary `n-nothing-at`
  - `beamWidth >= 2 && step === 3`: primary `n-a-glowing-nebula` (`tail: 'right'`), interpolates `{k: beamWidth}`

- [x] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all suites green)

---

### Task 2: Sectors 3 & 4 Probability Bar Floating Speech Bubbles (`ProbabilityBarCanvas` & `App`)

**Files:**
- Modify: `src/components/visualizers/ProbabilityBarCanvas.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/visualizers/__tests__/SamplingStages.test.tsx`

**Interfaces:**
- Consumes: `t.callouts.temperature` and `t.callouts.topP` from `LocaleSchema`.
- Modifies `ProbabilityBarCanvasProps` in `src/components/visualizers/ProbabilityBarCanvas.tsx`:
  ```ts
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
  ```
- Produces in `src/components/visualizers/ProbabilityBarCanvas.tsx`:
  - Floating speech bubble `data-testid="sampling-callout-bubble"` with `data-target-token="<token>"` rendered directly inside the active target token row (`[data-testid="token-bar-<token>"]`).

- [x] **Step 1: Write the failing tests in `src/components/visualizers/__tests__/SamplingStages.test.tsx`**

Add assertions to `SamplingStages.test.tsx` verifying:
```tsx
// In Stage 3 test:
// Slider move to 1.5 shows Hot slider callout on "leviathan"
expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute('data-target-token', 'leviathan');

// While probe is in flight (before 450ms), callout does not yet switch to landed probe
fireEvent.click(fireBtn);
expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute('data-target-token', 'leviathan');

// After 450ms flight completes, callout anchors to the landed token bar (Review Focus #3)
act(() => {
  vi.advanceTimersByTime(460);
});
const landedCallout = screen.getByTestId('sampling-callout-bubble');
expect(landedCallout.textContent).not.toMatch(/\{|\}/);

// Moving temperature slider to 0.2 switches callout back to Frozen on "nebula"
fireEvent.change(tempSlider, { target: { value: '0.2' } });
expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute('data-target-token', 'nebula');

// In Stage 4 test:
// At T=1.5, Top-P=0.85 (Sweet Spot), callout anchors to "cathedral"
expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute('data-target-token', 'cathedral');

// Switching language to HU translates the callout text (Review Focus #5)
fireEvent.click(screen.getByTestId('nav-lang-toggle'));
expect(screen.getByTestId('sampling-callout-bubble')).toHaveTextContent(/85%|cathedral/i);
```

- [x] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL with `Unable to find an element by: [data-testid="sampling-callout-bubble"]`

- [x] **Step 3: Track `stage3CalloutTrigger` / `stage4CalloutTrigger` (`'slider' | 'probe'`) in `src/App.tsx` and render the anchored speech bubble in `src/components/visualizers/ProbabilityBarCanvas.tsx`**

Implement the exact target token and copy rules from Spec Section 5:
- When `calloutTrigger === 'probe' && !isProbeInFlight && lastSampledToken`:
  - Anchors to `lastSampledToken` row (`data-target-token={lastSampledToken}`).
  - In `mode === 'temperature'`, picks `probeSafe`, `probeCreative`, or `probeTail` based on the token's `category`.
  - In `mode === 'top-p'`, picks `t.callouts.topP.probeLanded` with `{ token, pct, count: nucleusCount }`.
- Otherwise (slider state or while probe is still in the air):
  - In `mode === 'temperature'`:
    - `temperature <= 0.4`: target `"nebula"`, copy `t.callouts.temperature.frozen`
    - `temperature < 1.2`: target `"nebula"`, copy `t.callouts.temperature.balanced`
    - `temperature >= 1.2`: target `"leviathan"`, copy `t.callouts.temperature.hot`
  - In `mode === 'top-p'`:
    - `topP > 0.90`: target `"banana"`, copy `t.callouts.topP.tailExposed`
    - `topP < 0.80`: target `"cathedral"`, copy `t.callouts.topP.tooTight`
    - `0.80 <= topP <= 0.90 && temperature >= 1.3`: target `"cathedral"`, copy `t.callouts.topP.sweetSpot`
    - `0.80 <= topP <= 0.90 && temperature < 1.3`: target `"leviathan"`, copy `t.callouts.topP.raiseTemp`

- [x] **Step 4: Run full test suite and production build**

Run: `npm test && npm run build`
Expected: PASS (all tests pass, zero TypeScript or Vite build errors)

