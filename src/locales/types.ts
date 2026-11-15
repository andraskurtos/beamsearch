export type StageId = 0 | 1 | 2 | 3 | 4;
export type Language = 'en' | 'hu';

export interface StageLocaleEntry {
  badge: string;
  title: string;
  metaphorScaffold: string;
  metaphorDetail: string;
  goalText: string;
  mathTitle: string;
  mathFormula: string;
  mathScaffold: string;
  mathTakeaways: string[];
}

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

export function formatCallout(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : ''
  );
}

export interface LocaleSchema {
  appTitle: string;
  appSubtitle: string;
  promptPrefix: string;
  promptStage3Prefix: string;
  nav: {
    stages: Record<StageId, string>;
    langToggle: string;
  };
  ui: {
    launchMission: string;
    missionGoal: string;
    missionComplete: string;
    showMath: string;
    hideMath: string;
    nextStage: string;
    prevStage: string;
    stepAutopilot: string;
    backstep: string;
    reset: string;
    beamWidthLabel: string;
    stepLabel: string;
    temperatureLabel: string;
    topPLabel: string;
    fireProbe: string;
    sampledHistory: string;
    noSamplesYet: string;
    prunedStamp: string;
    cutOffStamp: string;
    nucleusZone: string;
    liveTransmission: string;
    sequenceProbability: string;
    clickBarHint: string;
    bestRoute: string;
    activeBeam: string;
    rootLabel: string;
    promptBadge: string;
    safeCategory: string;
    creativeCategory: string;
    tailCategory: string;
    probeLandedBadge: string;
    activePoolLabel: string;
    tokensUnit: string;
    cumulativeThresholdLabel: string;
    tempFrozenHint: string;
    tempStandardHint: string;
    tempChaoticHint: string;
    topPStrictHint: string;
    topPSweetSpotHint: string;
    topPNoFilterHint: string;
    beamGreedyHint: string;
    beamWideHint: string;
    summaryTitle: string;
    summaryItems: {
      greedy: string;
      beam: string;
      temp: string;
      topP: string;
    };
  };
  stages: Record<StageId, StageLocaleEntry>;
  callouts: CalloutsLocaleSchema;
}
