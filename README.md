# ★ Starlight Decoder — Interactive LLM Decoding Explainer

**Starlight Decoder** is a Distill-style interactive explorable explanation that teaches how Large Language Models (LLMs) turn raw token logits into text through direct manipulation. Designed around a space-navigation metaphor (`"The astronaut looked out the window and saw..."`) in a high-contrast **Neo-Brutalist Zine** visual style, it walks the reader progressively from greedy decoding traps to parallel beam search, temperature-scaled softmax sampling, and top-$p$ (nucleus) truncation.

- **Live Demo (GitHub Pages):** https://andraskurtos.github.io/beamsearch/
- **Course:** BME AI Engineering MSc — _AI in Practice_ (Topic 14: _Interactive Explorable Explanation_)
- **Author:** Andras Kurtos

---

## Table of Contents

1. [What It Teaches & Interactive Walkthrough](#what-it-teaches--interactive-walkthrough)
2. [Local Usage & Commands](#local-usage--commands)
3. [Deploying to GitHub Pages](#deploying-to-github-pages)
4. [Architecture & Project Structure](#architecture--project-structure)
5. [Quantitative ML, Information-Theoretic & Statistical Evaluation](#quantitative-ml-information-theoretic--statistical-evaluation)
6. [AI-Assisted Development: Experiences & Lessons Learned](#ai-assisted-development-experiences--lessons-learned)

---

## What It Teaches & Interactive Walkthrough

Each sector pairs a **40% left-hand narrative & control deck** with a **60% sticky right-hand interactive visualization**, live **EN / HU localization**, **floating comic callout bubbles** anchored to the active node or bar, and an expandable **"Under the Hood" LLM Math Drawer** (which unlocks automatically upon completing a sector's goal or can be toggled manually at any time):

| Sector                  | Decoding Strategy                                | Interactive Mechanics                                                                                                     | Core Concept Made Visible                                                                                                                                                           |
| :---------------------- | :----------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **00 // Briefing**      | Autoregressive Next-Token Prediction             | Full-screen preamble that opens into the split workspace on launch                                                        | LLMs generate text one token at a time by estimating $P(w_t \mid w_{<t})$.                                                                                                          |
| **01 // Greedy Trap**   | Greedy Search ($k = 1$)                          | `Step Autopilot`, `Backstep`, and `Reset` across a 3-step SVG star-tree                                                   | Picking the locally optimal token `"nothing"` ($0.45$) permanently prunes `"a"` ($0.40$) and traps the decoder in `"nothing at all."` ($P = 0.045$).                                |
| **02 // Beam Search**   | Beam Search ($k = 1 \dots 5$)                    | `Beam Width (k)` slider + `Step Autopilot` / `Backstep` with animated beam paths and `k`-window pulse                     | Tracking $k \ge 2$ parallel hypotheses reveals `"a glowing nebula."` ($P = 0.306$, $6.8\times$ more likely) while dynamically pruning weaker branches.                              |
| **03 // Temperature**   | Temperature-Scaled Softmax ($T = 0.1 \dots 2.0$) | `Temperature (T)` slider + flying **`Fire Sample Probe`** projectile (button locks & reloads left-to-right during flight) | Low $T$ sharpens the distribution toward greedy behavior; high $T$ flattens it so creative tokens wake up—alongside unwanted tail noise.                                            |
| **04 // Top-P Nucleus** | Nucleus Sampling ($p = 0.10 \dots 1.00$)         | Joint `Temperature (T)` + `Top-P (p)` sliders + live cumulative threshold shield & re-normalization                       | Truncating outside the smallest prefix whose cumulative mass reaches $p$ zeroes out hallucination tail tokens (`"banana"`, `"404_error"`) while boosting surviving creative tokens. |

---

## Local Usage & Commands

### Prerequisites

- **Node.js** `20+` and **npm**

### Install & Run Locally

```bash
# Install dependencies
npm install

# Start Vite development server (with hot module reload)
npm run dev
```

### Verification, Build & Quantitative Analysis

```bash
# Run unit & integration test suite (Vitest + React Testing Library)
npm test

# Type-check and create production bundle in ./dist
npm run build

# Preview the built production bundle locally
npm run preview

# Reproduce all ML, information-theoretic, and Monte Carlo statistics in Section 5
npm run analyze
```

---

## Deploying to GitHub Pages

This repository is pre-configured for zero-config deployment to GitHub Pages via GitHub Actions:

- [`vite.config.ts`](vite.config.ts) sets `base: './'` so all bundled JS/CSS assets resolve cleanly under `https://andraskurtos.github.io/beamsearch/` (as well as any fork or custom subpath).
- [`index.html`](index.html) includes an inline SVG favicon and metadata to prevent 404 requests on static hosting.
- [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) automatically installs dependencies, runs `npm test` as a CI quality gate, builds `./dist` with `npm run build`, and deploys via `actions/deploy-pages@v4`.

### One-Time GitHub Repository Setup

1. Push your changes to the `main` branch:
   ```bash
   git add .
   git commit -m "chore: configure GitHub Pages deployment and documentation"
   git push origin main
   ```
2. On GitHub, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Wait for the **Deploy Starlight Decoder to GitHub Pages** workflow in the **Actions** tab to finish (or trigger it manually via _Run workflow_). Your live site will appear at:
   **https://andraskurtos.github.io/beamsearch/**

---

## Architecture & Project Structure

```text
├── .github/workflows/deploy.yml        # CI test + build + GitHub Pages deployment
├── scripts/analyze-decoding.mjs        # Reproducible ML & statistical evaluation script
├── docs/superpowers/                   # Design specs and implementation plans
│   ├── specs/                          # Approved visual & behavioral specifications
│   └── plans/                          # Task-by-task TDD implementation plans
├── src/
│   ├── data/decodingData.ts            # Curated 3-step probability tree & 8-token logit vector
│   ├── lib/decodingMath.ts             # Pure deterministic math (Beam Search, Softmax, Top-P, Sampler)
│   ├── context/LocaleContext.tsx       # React context for live EN <-> HU switching
│   ├── locales/{types,en,hu}.ts        # Typed bilingual copy, math explanations & callout bubbles
│   ├── components/
│   │   ├── TopNavBar.tsx               # Non-blocking stage tabs, completion ticks & EN/HU toggle
│   │   ├── StageCard.tsx               # Narrative card, mission goal banner & expandable Math Drawer
│   │   ├── controls/                   # TreeStageControls (S1–S2) & SamplingStageControls (S3–S4)
│   │   └── visualizers/                # StarTreeCanvas (SVG + callouts) & ProbabilityBarCanvas
│   └── App.tsx                         # Dynamic Stage 0 -> split workspace shell & flying probe layer
└── vite.config.ts                      # Vite + Vitest config (base: './', jsdom environment)
```

---

### Experiences & Lessons Learned

### Copilots, Agents & Workflows Used

1. **Initial Topic Ideation (Gemini Chat — `conversations/concept.md`):** Translated BME Topic 14 (_Distill-style interactive explorable explanation_) into the 4-stage progression (`Greedy → Beam Search → Temperature → Top-P`) around the astronaut sentence.
2. **Primary Agentic Coding Environment — Antigravity (Google DeepMind, powered by Gemini):**
   - **Structured Skill Workflows:** Used the **Superpowers** skill suite (`brainstorming`, `writing-plans`, `executing-plans`, `test-driven-development`) to prevent jumping straight into unspec'd code.
   - **Browser Visual Companion:** Served interactive HTML mockups locally during brainstorming to compare visual directions (_Swiss Modernism_ vs. _Neo-Brutalist Zine_ vs. _Retro Futurist_) and floating bubble designs (_Option A Speech Bubble + Mini-Badge_ vs. _Option B Curved SVG Arrows_ vs. _Option C Micro-Bubbles_) before touching React components.
   - **Automated Spec Audit Subagent:** Dispatched an isolated read-only **Research subagent** (`Design Spec Builder Reviewer`) to audit the initial design document (`docs/superpowers/specs/2026-11-12-starlight-decoder-design.md`) for missing edge cases, state isolation bugs, and mathematical ambiguities prior to implementation.

### High-Leverage Prompts That Shaped the Project

- **Establishing Aesthetic & Pedagogical Anti-Goals Early:**
  > _"I am tired of always making these dark mode linux bro UIs, I wanna try something different. Create three mockups: Swiss modernism, brutalist, and retro futurist."_
  > — Explicitly pushing the agent away from default dark-mode Tailwind aesthetics produced a much more memorable, high-contrast visual identity.
- **Decoupling Architecture from Copy:**
  > _"I would like a scaffold first without the exact stories and explanation word salads getting introduced. Keep these texts in separate locales so we can translate and modify easily."_
  > — Forcing typed i18n scaffolding (`en.ts` / `hu.ts`) upfront made adding full Hungarian translations and later explanatory bubbles clean and type-safe.
- **Human-in-the-Loop Cadence:**
  > _"Please stop between tasks and provide a little message on what you've done, to allow me to review, test the site manually, and commit."_
  > — Replacing long autonomous runs with short verify-and-commit checkpoints caught UX issues while changes were still small and reversible.
- **Interactive Polish via Direct Critique:**
  > _"What if the fire sample probe button actually fired the label from its right side and it landed on the one chosen, locking the button down and refilling the yellow bar left-to-right like it's reloading?"_

### What Required Human Oversight & Manual Corrections

Even with TDD (15 passing Vitest tests) and formal specs, **manual browser testing caught subtle visual, spatial, and interaction flaws that automated tests completely missed**:

| Issue Encountered                                      | Why the Agent Missed It                                                                                                                                                                                                | How Human Oversight Resolved It                                                                                                                                                                                                                                           |
| :----------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **1. Unchecked Autonomous Run**                        | During early scaffolding, the agent continued across steps too long without surfacing status.                                                                                                                          | Author interrupted the run and instituted strict per-task pause, manual browser test, and git commit gates.                                                                                                                                                               |
| **2. Misaligned Slider Tick Labels (`0.85` at `50%`)** | Used `flex justify-between` for 3 tick labels (`0.10`, `0.85`, `1.00`), visually centering `0.85` at `50%` instead of `83.33%`; similarly misaligned `k=2, 3, 4`.                                                      | Spotted during manual dragging. On the agent's first fix, it added `▲` pointer triangles that broke the Temperature slider's alignment — caught on a second pass, resulting in clean thumb-compensated CSS offsets (`calc(83.33% - 7.3px)`) with no misleading triangles. |
| **3. Scroll-to-Middle & FLIP Layout Fight**            | `scrollIntoView()` defaulted to center alignment and Framer Motion's `layout` prop fought browser scroll anchoring when clicking `Launch Mission` or `Next Sector`.                                                    | Fixed with `block: 'start'`, `scroll-mt-20`, removing conflicting `layout` props, and triggering scroll inside a post-mount `useEffect` (plus adding a Vitest regression test for scroll target alignment).                                                               |
| **4. Probe Projectile Launch Edge**                    | The flying `🎯 PROBE LANDED` badge initially launched from the left edge of the `Fire Sample Probe` button instead of shooting cleanly across the gap from its right edge.                                             | Visual testing caught the awkward trajectory; adjusted origin to `btnRect.right - 90` and added a bounding-rect coordinate test.                                                                                                                                          |
| **5. Callout Flash & Bar Shift During Probe Flight**   | In Sectors 3 & 4, pressing `Fire Sample Probe` caused the default slider bubble to briefly reappear _during_ the `450ms` flight and disappear again on landing, while inline bubbles shifted the bar stack vertically. | Diagnosed via live interaction; fixed by returning `null` while `isProbeInFlight` is active and rendering bar callouts as `absolute z-20` overlays (`bottom-full` on the bottom two rows so they stay in-frame).                                                          |
| **6. jsdom vs. Motion Library Test Pitfalls**          | Framer Motion `initial={{ opacity: 0 }}` and `AnimatePresence mode="wait"` caused synchronous `toBeVisible()` / unmount assertions to fail in Vitest's `jsdom` environment.                                            | Replaced opacity-0 initial mounts with transform-only spring entrances (`y`, `scale`) and synchronous canvas switches, keeping smooth browser animations while ensuring deterministic CI tests.                                                                           |
| **7. Sandbox & Environment Constraints**               | Terminal sandboxing blocked network calls during `npm install` and kept `.git` read-only; local Node v20 couldn't run a Node 22+ web-guidance CLI.                                                                     | Elevated only the single `npm install` command, kept all test/build commands sandboxed, and performed git commits manually on the host between reviewed milestones.                                                                                                       |

### Key Takeaways

1. **Unit tests verify math, not spatial ergonomics.** Every probability formula passed Vitest on the first try, yet every single post-v1 bug (slider geometry, scroll offset, projectile origin, callout flicker) was discovered by actually clicking and dragging the app in a browser.
2. **Visual mockups before React code save hours of refactoring.** Using the visual companion to pick the Neo-Brutalist Zine style and Option A speech bubbles upfront aligned visual expectations in minutes instead of iterating over complex JSX.
3. **Short human-in-the-loop checkpoints outperform long autonomous runs.** Stopping after each logical task to test locally and commit kept git history clean (`12` atomic commits) and prevented small UX assumptions from compounding.
4. **Separate state & data from presentation early.** Isolating `src/lib/decodingMath.ts` and `src/locales/` from UI components made it effortless to run statistical evaluation scripts, toggle bilingual Hungarian/English copy, and evolve animations without risking math regressions.
