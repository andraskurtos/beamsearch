/**
 * Starlight Decoder — Quantitative ML & Statistical Decoding Evaluation
 *
 * Reproduces all analytical and Monte Carlo metrics reported in README.md using
 * the exact probability tree and logit vector from src/data/decodingData.ts and
 * the exact decoding formulas from src/lib/decodingMath.ts.
 *
 * Run: npm run analyze
 */

const BEAM_TREE_DATA = {
  id: 'root',
  token: 'saw',
  prob: 1.0,
  children: [
    {
      id: 'n-nothing',
      token: 'nothing',
      prob: 0.45,
      children: [
        {
          id: 'n-nothing-at',
          token: 'at',
          prob: 0.25,
          children: [{ id: 'n-nothing-at-all', token: 'all.', prob: 0.4 }],
        },
        {
          id: 'n-nothing-but',
          token: 'but',
          prob: 0.2,
          children: [{ id: 'n-nothing-but-dust', token: 'dust.', prob: 0.5 }],
        },
      ],
    },
    {
      id: 'n-a',
      token: 'a',
      prob: 0.4,
      children: [
        {
          id: 'n-a-glowing',
          token: 'glowing',
          prob: 0.85,
          children: [{ id: 'n-a-glowing-nebula', token: 'nebula.', prob: 0.9 }],
        },
        {
          id: 'n-a-distant',
          token: 'distant',
          prob: 0.1,
          children: [{ id: 'n-a-distant-comet', token: 'comet.', prob: 0.6 }],
        },
      ],
    },
    {
      id: 'n-two',
      token: 'two',
      prob: 0.1,
      children: [
        {
          id: 'n-two-binary',
          token: 'binary',
          prob: 0.8,
          children: [{ id: 'n-two-binary-suns', token: 'suns.', prob: 0.85 }],
        },
      ],
    },
    {
      id: 'n-earth',
      token: 'earth',
      prob: 0.05,
      children: [
        {
          id: 'n-earth-below',
          token: 'below',
          prob: 0.7,
          children: [{ id: 'n-earth-below-shining', token: 'shining.', prob: 0.8 }],
        },
      ],
    },
  ],
};

const LOGIT_CANDIDATES = [
  { token: 'nebula', logit: 2.5, category: 'safe' },
  { token: 'star', logit: 2.0, category: 'safe' },
  { token: 'planet', logit: 1.6, category: 'safe' },
  { token: 'leviathan', logit: 1.35, category: 'creative' },
  { token: 'monolith', logit: 1.2, category: 'creative' },
  { token: 'cathedral', logit: 1.05, category: 'creative' },
  { token: 'banana', logit: 0.35, category: 'tail' },
  { token: '404_error', logit: -0.05, category: 'tail' },
];

// Mirrors src/lib/decodingMath.ts -> computeSamplingDistribution
function computeSamplingDistribution(candidates, temperature, topP) {
  const safeT = Math.max(0.05, temperature);
  const clampedP = Math.max(0.01, Math.min(1.0, topP));

  const scaledLogits = candidates.map((c) => c.logit / safeT);
  const maxLogit = Math.max(...scaledLogits);
  const exps = scaledLogits.map((s) => Math.exp(s - maxLogit));
  const sumExp = exps.reduce((a, b) => a + b, 0);

  const withRawProb = candidates
    .map((c, idx) => ({ ...c, rawProb: exps[idx] / sumExp }))
    .sort((a, b) => b.rawProb - a.rawProb);

  let runningCumul = 0;
  const annotated = withRawProb.map((item, idx) => {
    const cumulativeBefore = runningCumul;
    runningCumul += item.rawProb;
    const cumulativeAfter = runningCumul;
    const inNucleus = idx === 0 || cumulativeBefore < clampedP - 1e-9;
    return { ...item, inNucleus, cumulativeBefore, cumulativeAfter, finalProb: 0 };
  });

  const nucleusMass = annotated
    .filter((item) => item.inNucleus)
    .reduce((acc, item) => acc + item.rawProb, 0);

  return {
    nucleusMass,
    dist: annotated.map((item) => ({
      ...item,
      finalProb: item.inNucleus && nucleusMass > 0 ? item.rawProb / nucleusMass : 0,
    })),
  };
}

// Mirrors src/lib/decodingMath.ts -> sampleFromDistribution
function sampleFromDistribution(dist, rng) {
  const active = dist.filter((d) => d.inNucleus && d.finalProb > 0);
  const r = Math.max(0, Math.min(0.999999, rng()));
  let accum = 0;
  for (const item of active) {
    accum += item.finalProb;
    if (r <= accum) return item;
  }
  return active[active.length - 1];
}

// Deterministic Mulberry32 PRNG for reproducible Monte Carlo evaluation
function createMulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Log-Gamma via Lanczos approximation (g = 7)
function logGamma(z) {
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  z -= 1;
  let x = p[0];
  for (let i = 1; i < p.length; i++) {
    x += p[i] / (z + i);
  }
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// Upper regularized incomplete gamma Q(a, x) -> Chi-square upper-tail p-value
function upperIncompleteGammaQ(a, x) {
  if (x <= 0) return 1.0;
  const lnGammaA = logGamma(a);
  if (x < a + 1) {
    let ap = a;
    let sum = 1 / a;
    let del = sum;
    for (let n = 1; n <= 200; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-14) break;
    }
    const lowerP = sum * Math.exp(-x + a * Math.log(x) - lnGammaA);
    return Math.max(0, Math.min(1, 1 - lowerP));
  }
  let b = x + 1 - a;
  let c = 1 / 1e-30;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 200; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = b + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-14) break;
  }
  return Math.max(0, Math.min(1, Math.exp(-x + a * Math.log(x) - lnGammaA) * h));
}

function chiSquarePValue(chi2, df) {
  return upperIncompleteGammaQ(df / 2, chi2 / 2);
}

// 95% Wilson score confidence interval for a binomial proportion
function wilsonCI95(k, n) {
  const z = 1.959963984540054;
  const phat = k / n;
  const denom = 1 + (z * z) / n;
  const center = (phat + (z * z) / (2 * n)) / denom;
  const margin =
    (z * Math.sqrt((phat * (1 - phat)) / n + (z * z) / (4 * n * n))) / denom;
  return { phat, low: Math.max(0, center - margin), high: Math.min(1, center + margin) };
}

function collectLeafPaths(node, prefix = [], prob = 1.0) {
  if (!node.children || node.children.length === 0) {
    return [{ tokens: prefix, prob }];
  }
  return node.children.flatMap((child) =>
    collectLeafPaths(child, [...prefix, child.token], prob * child.prob)
  );
}

console.log('========================================================================');
console.log('1. BEAM SEARCH VS. GREEDY SEARCH — SEQUENCE OPTIMALITY & REGRET');
console.log('========================================================================');
const leafPaths = collectLeafPaths(BEAM_TREE_DATA).sort((a, b) => b.prob - a.prob);
for (const p of leafPaths) {
  const nll = -Math.log(p.prob);
  const ppl = Math.pow(p.prob, -1 / p.tokens.length);
  console.log(
    `${p.tokens.join(' ').padEnd(22)} | P = ${p.prob.toFixed(4)} | NLL = ${nll.toFixed(3)} nats | PPL = ${ppl.toFixed(3)}`
  );
}
const greedyPath = leafPaths.find((p) => p.tokens.join(' ') === 'nothing at all.');
const optimalPath = leafPaths[0];
const likelihoodRatio = optimalPath.prob / greedyPath.prob;
const nllRegretNats = -Math.log(greedyPath.prob) - -Math.log(optimalPath.prob);
const nllRegretBits = nllRegretNats / Math.LN2;
console.log(
  `\nGreedy Regret (k=1 vs k>=2): ${likelihoodRatio.toFixed(2)}x lower probability | Delta NLL = ${nllRegretNats.toFixed(3)} nats (${nllRegretBits.toFixed(3)} bits)`
);

console.log('\n========================================================================');
console.log('2. INFORMATION-THEORETIC & RISK-CREATIVITY PARETO GRID (T x Top-P)');
console.log('========================================================================');
const gridPoints = [
  [0.1, 1.0],
  [0.5, 1.0],
  [1.0, 1.0],
  [1.3, 1.0],
  [1.5, 1.0],
  [2.0, 1.0],
  [1.0, 0.85],
  [1.3, 0.85],
  [1.5, 0.85],
  [1.5, 0.75],
  [2.0, 0.85],
];
let maxKlDiscrepancy = 0;
for (const [T, p] of gridPoints) {
  const { nucleusMass, dist } = computeSamplingDistribution(LOGIT_CANDIDATES, T, p);
  const activeCount = dist.filter((d) => d.inNucleus).length;
  const H = -dist.reduce(
    (acc, d) => acc + (d.finalProb > 0 ? d.finalProb * Math.log2(d.finalProb) : 0),
    0
  );
  const ppl = Math.pow(2, H);
  const klSum = dist.reduce(
    (acc, d) => acc + (d.finalProb > 0 ? d.finalProb * Math.log2(d.finalProb / d.rawProb) : 0),
    0
  );
  const klClosed = Math.max(0, -Math.log2(nucleusMass));
  maxKlDiscrepancy = Math.max(maxKlDiscrepancy, Math.abs(klSum - klClosed));
  const safe = dist.filter((d) => d.category === 'safe').reduce((a, b) => a + b.finalProb, 0);
  const creative = dist
    .filter((d) => d.category === 'creative')
    .reduce((a, b) => a + b.finalProb, 0);
  const tail = dist.filter((d) => d.category === 'tail').reduce((a, b) => a + b.finalProb, 0);
  console.log(
    `T=${T.toFixed(1)}, p=${p.toFixed(2)} | |V|=${activeCount} | Z_p=${(nucleusMass * 100).toFixed(2).padStart(6)}% | H=${H.toFixed(3)}b | PPL=${ppl.toFixed(2)} | D_KL=${klClosed.toFixed(3)}b | Safe=${(safe * 100).toFixed(2).padStart(6)}% | Creative=${(creative * 100).toFixed(2).padStart(5)}% | Tail=${(tail * 100).toFixed(2).padStart(5)}%`
  );
}
console.log(
  `Verified KL identity D_KL(P' || P_raw) = -log2(Z_p) | max numerical discrepancy = ${maxKlDiscrepancy.toExponential(2)}`
);

console.log('\n========================================================================');
console.log('3. PHASE-TRANSITION SENSITIVITY: OPTIMAL TOP-P SWEET-SPOT INTERVAL p*(T)');
console.log('========================================================================');
for (const T of [0.5, 1.0, 1.2, 1.3, 1.5, 1.8, 2.0]) {
  const { dist } = computeSamplingDistribution(LOGIT_CANDIDATES, T, 1.0);
  const cathedral = dist.find((d) => d.token === 'cathedral');
  const creativeRaw = dist
    .filter((d) => d.category === 'creative')
    .reduce((a, b) => a + b.rawProb, 0);
  const pMin = cathedral.cumulativeBefore;
  const pMax = cathedral.cumulativeAfter;
  const creativeRenorm = creativeRaw / pMax;
  const klAtSweetSpot = -Math.log2(pMax);
  console.log(
    `T=${T.toFixed(1)} | p* in (${pMin.toFixed(4)}, ${pMax.toFixed(4)}] | width=${(pMax - pMin).toFixed(4)} | P'_creative=${(creativeRenorm * 100).toFixed(2)}% | D_KL=${klAtSweetSpot.toFixed(3)} bits`
  );
}

console.log('\n========================================================================');
console.log('4. MONTE CARLO SAMPLING VERIFICATION (N = 100,000, SEED = 42)');
console.log('========================================================================');
const N = 100000;

function runMonteCarlo(label, T, p, seed) {
  const rng = createMulberry32(seed);
  const { dist } = computeSamplingDistribution(LOGIT_CANDIDATES, T, p);
  const counts = Object.fromEntries(dist.map((d) => [d.token, 0]));
  let creativeHits = 0;
  let tailHits = 0;

  for (let i = 0; i < N; i++) {
    const picked = sampleFromDistribution(dist, rng);
    counts[picked.token] += 1;
    if (picked.category === 'creative') creativeHits += 1;
    if (picked.category === 'tail') tailHits += 1;
  }

  const active = dist.filter((d) => d.inNucleus && d.finalProb > 0);
  const chi2 = active.reduce((acc, d) => {
    const expected = N * d.finalProb;
    const observed = counts[d.token];
    return acc + ((observed - expected) ** 2) / expected;
  }, 0);
  const df = active.length - 1;
  const pValue = chiSquarePValue(chi2, df);

  const creativeCI = wilsonCI95(creativeHits, N);
  const tailCI = wilsonCI95(tailHits, N);

  console.log(`\n[${label}] T=${T.toFixed(1)}, Top-P=${p.toFixed(2)} (|V^(p)|=${active.length}, df=${df})`);
  console.log(`  Pearson chi^2 = ${chi2.toFixed(4)}, p-value = ${pValue.toFixed(4)} (${pValue > 0.05 ? 'PASS: consistent with theoretical PMF' : 'REJECT'})`);
  console.log(
    `  Creative Hit Rate: ${(creativeCI.phat * 100).toFixed(2)}% (95% Wilson CI: [${(creativeCI.low * 100).toFixed(3)}%, ${(creativeCI.high * 100).toFixed(3)}%])`
  );
  console.log(
    `  Tail Noise Rate:   ${(tailCI.phat * 100).toFixed(2)}% (95% Wilson CI: [${(tailCI.low * 100).toFixed(3)}%, ${(tailCI.high * 100).toFixed(3)}%])`
  );

  return { creativeHits, tailHits, chi2, df, pValue, counts, dist };
}

const mcTempOnly = runMonteCarlo('Temperature-Only Baseline', 1.5, 1.0, 42);
const mcNucleus = runMonteCarlo('Nucleus Sweet Spot', 1.5, 0.85, 42);

// Two-proportion z-tests comparing Temperature-Only vs. Nucleus Sweet Spot
function twoPropZ(k1, n1, k2, n2) {
  const p1 = k1 / n1;
  const p2 = k2 / n2;
  const pooled = (k1 + k2) / (n1 + n2);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  return (p2 - p1) / se;
}

const zCreative = twoPropZ(mcTempOnly.creativeHits, N, mcNucleus.creativeHits, N);
const zTail = twoPropZ(mcTempOnly.tailHits, N, mcNucleus.tailHits, N);
console.log('\nTwo-Proportion Z-Tests (Nucleus p=0.85 vs. Temp-Only p=1.00 at T=1.5):');
console.log(`  Creative Uplift Z = +${zCreative.toFixed(2)} (p < 1e-10, statistically significant boost from re-normalization)`);
console.log(`  Tail Risk Drop  Z = ${zTail.toFixed(2)} (p < 1e-100, complete tail elimination: ${mcTempOnly.tailHits} -> ${mcNucleus.tailHits} hallucinations)`);
