# Starlight Decoder — Explanatory Floating Bubbles Design Spec

- **Date:** 2026-11-15
- **Status:** Draft — Awaiting User Approval
- **Size:** Small change (extends `StarTreeCanvas`, `ProbabilityBarCanvas`, and `en.ts` / `hu.ts` locales)

---

## 1. Intent & Why
Students stepping through Greedy Search, Beam Search, Temperature, and Top-$p$ Nucleus Sampling need to see *why* a node or probability bar was picked, pruned, or sliced off at the exact moment they click or drag a slider—without having to look back and forth between the left-hand narrative column and the right-hand visualization.

---

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Display a floating Neo-Brutalist speech bubble with a directional triangle tail anchored directly to the relevant node (`StarTreeCanvas`) or probability bar (`ProbabilityBarCanvas`) as the user interacts with each exercise.
  - Support a compact **Secondary Mini-Badge** (`⚡ Mini-Pill`) on a second node when a step compares two branches (e.g., Greedy Step 2 comparing chosen `"at"` against unreachable `"glowing"`).
  - Localize all bubble tags, body text, and secondary badges in both English (`src/locales/en.ts`) and Hungarian (`src/locales/hu.ts`).
- **Non-Goals:**
  - Altering the underlying tree probabilities, logit values, or stage completion criteria.
- **Anti-Goals:**
  - Covering up the sibling node that the explanation tells the student to compare against.
  - Rendering multiple competing paragraph bubbles at the same time.

---

## 3. Constraints
- **Visual Style:** Neo-Brutalist Zine (`#FFFDF7` warm paper card, `#FFE600` acid-yellow / `#FF6B6B` coral / `#A7F3D0` mint header tags, `2.5px–3px solid #000` borders, hard `4px 4px 0px #000` offset shadow).
- **Localization:** Zero hardcoded English/Hungarian copy in components; all strings typed in `src/locales/types.ts` and defined in `src/locales/en.ts` and `src/locales/hu.ts`.

---

## 4. Approaches Considered
1. **Option A — Comic Speech Bubble + Secondary Mini-Badge (Selected by User):**
   - A floating Neo-Brutalist speech bubble with a triangle tail anchored right next to the active node or bar. When comparing two nodes (like Greedy Step 2's `"at"` vs. `"glowing"`), the second node gets a compact `◀ ⚡ 0.85 (P=0.340) UNREACHABLE!` mini-badge so neither node is obscured.
2. **Option B — Pinned Margin Card + Curved SVG Leader Arrows (`╭──▶`):**
   - Parks the explanation in an empty margin and draws long dashed SVG arrows across the tree. Avoids overlap, but forces the eye to trace long lines across the canvas.
3. **Option C — Twin Micro-Bubbles on Every Target:**
   - Places 1-line tags on multiple nodes/bars at once. Keeps bubbles tiny, but too cramped to clearly explain *why* one sequence overtook another.

---

## 5. Popup Schedule & Copy Map

### Sector 1: Greedy Search (`k = 1`)
| Trigger State | Primary Bubble Anchor | Tag & Copy (EN) | Secondary Mini-Badge |
| :--- | :--- | :--- | :--- |
| **`step === 0`** | Root `"saw"` (`x=70, y=215`) | **`READY • k = 1`** — *"With `k = 1`, the scanner can only keep the single highest-probability word at the next hop."* | None |
| **`step === 1`** | `"nothing"` (`x=270, y=95`) | **`STEP 1 • GREEDY PICK`** — *"Since `'nothing'` has the highest probability (`0.45` vs. `'a'` at `0.40`), Greedy locks onto it and permanently prunes `'a'`, `'two'`, and `'earth'`."* | On `"a"`: `✕ Pruned (0.40)` |
| **`step === 2`** | `"at"` (`x=520, y=60`) | **`STEP 2 • LOCAL TRAP`** — *"`'at'` (`0.25`) is the highest option on this branch (`P = 0.113`). Notice `'glowing'` below has a huge `0.85` probability (`P = 0.340`)—but we can't reach it because we pruned `'a'`!"* | On `"glowing"`: `◀ ⚡ 0.85 (P=0.340) Unreachable!` |
| **`step === 3`** | `"all."` (`x=775, y=60`) | **`STEP 3 • DEAD END`** — *"Trapped in `'nothing at all.'` (`P = 0.045`). Being too greedy at Step 1 cost us `'a glowing nebula.'` (`P = 0.306`—nearly 7× more likely overall!)."* | On `"nebula."`: `◀ ★ P=0.306 Missed!` |

### Sector 2: Beam Search (`k = 1..5`)
| Trigger State | Primary Bubble Anchor | Tag & Copy (EN) | Secondary Mini-Badge |
| :--- | :--- | :--- | :--- |
| **`step === 0`** | Root `"saw"` (`x=70, y=215`) | **`BEAM WINDOW • k = {k}`** — *"Beam width is `k = {k}`. The scanner will keep the top `{k}` candidate routes alive in parallel at every step."* | None |
| **`k === 1` and `step > 0`** | Active `"nothing"` branch node | **`WARNING • k = 1 IS GREEDY`** — *"With `k = 1`, Beam Search collapses back into Greedy Search and falls into the `'nothing at all.'` trap (`P = 0.045`). Widen `k` to `≥ 2`!"* | None |
| **`step === 1` (`k ≥ 2`)** | `"a"` (`x=270, y=215`) | **`STEP 1 • PARALLEL BEAMS`** — *"Because `k = {k}`, we keep `'nothing'` (`0.45`) AND `'a'` (`0.40`) alive in parallel instead of pruning `'a'` too early!"* | On `"nothing"`: `★ #1 for now (0.45)` |
| **`step === 2` (`k ≥ 2`)** | `"glowing"` (`x=520, y=195`) | **`STEP 2 • PLOT TWIST!`** — *"`'a' → 'glowing'` jumps to `0.40 × 0.85 = 0.340`, overtaking `'nothing' → 'at'` (`0.113`) as the #1 route!"* | On `"at"`: `● #2 Beam (P=0.113)` |
| **`step === 3` (`k ≥ 2`)** | `"nebula."` (`x=775, y=195`) | **`STEP 3 • GLOBAL WINNER`** — *"`'a glowing nebula.'` wins with `P = 0.306`! Keeping `{k}` beams open let a slightly weaker first word lead to a 7× stronger full sentence."* | None |

### Sector 3: Temperature (`T = 0.1..2.0`)
| Trigger State | Primary Bubble Anchor | Tag & Copy (EN) |
| :--- | :--- | :--- |
| **After Probe Lands (Safe token)** | Landed Safe bar | **`🎯 PROBE LANDED • SAFE`** — *"Picked `'${token}'` (`{pct}%`). High probability makes safe words reliable, though predictable."* |
| **After Probe Lands (Creative token)** | Landed Creative bar | **`🎯 PROBE LANDED • CREATIVE!`** — *"Bullseye! At `T = {T}`, the flattened curve gave `'${token}'` enough probability (`{pct}%`) for the random probe to catch it."* |
| **After Probe Lands (Tail token)** | Landed Tail bar | **`⚠️ PROBE LANDED • TAIL NOISE`** — *"Uh oh—landed on `'${token}'` (`{pct}%`). High temperature flattens the curve so much that nonsense tokens can slip in!"* |
| **Slider Changed: `T ≤ 0.4`** | `"nebula"` bar | **`FROZEN • T = {T}`** — *"Dividing logits by a tiny temperature exaggerates the leader—`'nebula'` swallows `{pct}%` of the probability mass."* |
| **Slider Changed: `0.5 ≤ T < 1.2`** | `"nebula"` bar | **`BALANCED • T = {T}`** — *"Safe words (`'nebula'`, `'star'`, `'planet'`) still dominate, while creative words below have only a small slice."* |
| **Slider Changed: `T ≥ 1.2`** | `"leviathan"` bar | **`HOT • T = {T}`** — *"The curve flattens out! Creative words (`'leviathan'`, `'monolith'`, `'cathedral'`) wake up—but tail noise (`'banana'`, `'404_error'`) is also rising."* |

### Sector 4: Top-$p$ Nucleus Sampling (`p = 0.10..1.00`)
| Trigger State | Primary Bubble Anchor | Tag & Copy (EN) |
| :--- | :--- | :--- |
| **After Probe Lands** | Landed bar | **`🎯 NUCLEUS SAMPLE`** — *"Sampled `'${token}'` (`{pct}%` re-normalized) strictly from the `{count}` tokens inside the active Top-P shield."* |
| **Slider Changed: `p > 0.90`** | `"banana"` bar | **`TAIL EXPOSED • Top-P = {p}`** — *"The cumulative threshold (`{pPct}%`) is too wide—nonsense tail tokens (`'banana'`, `'404_error'`) are still inside the active Nucleus!"* |
| **Slider Changed: `0.80 ≤ p ≤ 0.90` & `T ≥ 1.3`** | `"cathedral"` bar | **`✨ SWEET SPOT • Top-P = {p}`** — *"Top tokens reach `{pPct}%` right after `'cathedral'`. `'banana'` and `'404_error'` are sliced off (`0%`), and the remaining 6 words re-normalize to 100%!"* |
| **Slider Changed: `p < 0.80`** | `"cathedral"` bar | **`SHIELD TOO TIGHT • Top-P = {p}`** — *"At `{pPct}%`, the cutoff slices off creative words like `'cathedral'` too, restricting the model back to safe words."* |
| **Slider Changed: `0.80 ≤ p ≤ 0.90` & `T < 1.3`** | `"leviathan"` bar | **`RAISE TEMPERATURE • T = {T}`** — *"Your Top-P shield (`{pPct}%`) is set well, but `T = {T}` is still cool—raise `Temperature ≥ 1.3` so creative tokens get more weight!"* |

---

## 6. Builder Calls (Technical Implementation)
- **Tree Positioning (`StarTreeCanvas.tsx`):** Wrap the SVG container in `relative` and render the floating speech bubble (`data-testid="tree-callout-bubble"`) and optional secondary mini-badge (`data-testid="tree-secondary-badge"`) as positioned HTML overlays anchored to the target node's percentage coordinates (`x / 920 * 100%`, `y / 445 * 100%`), flipping the bubble to the left of Step 3 nodes (`x = 775`) so it stays inside the card bounds.
- **Bar Positioning (`ProbabilityBarCanvas.tsx`):** Render the floating speech bubble (`data-testid="sampling-callout-bubble"`) with a top pointer tail directly inside/underneath the active target token row (`data-testid="token-bar-<token>"`), tracking whether the user's most recent action in that stage was a **slider change** or a **probe landing** (after the `450ms` probe flight completes).

