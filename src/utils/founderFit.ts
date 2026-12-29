import type { DivisionId } from '../data/ventures';
import type { FounderDomain, GoalProfile, TeamProfile } from './entitlements';
import {
  buildResearchOpportunityRecords,
  isResearchStale,
  type EvidenceStrength,
  type ResearchOpportunityRecord,
} from './researchLibrary';

export type FounderSkill =
  | 'engineering'
  | 'sales-gtm'
  | 'domain-ops'
  | 'design-product'
  | 'hardware-systems'
  | 'regulatory-policy'
  | 'data-research';

export type CapitalProfile = 'bootstrapped' | 'seed' | 'well-funded';
export type WeeklyHoursProfile = 'part-time' | 'full-time';

export type BusinessTypePref =
  | 'b2b-saas'
  | 'enterprise'
  | 'developer-tools'
  | 'public-sector'
  | 'hardware-deeptech'
  | 'consumer-edu';

export type FounderFitFactorId =
  | 'interests'
  | 'skills'
  | 'resources'
  | 'businessType'
  | 'evidence';

export interface FounderFitWeights {
  interests: number; // 0..5
  skills: number; // 0..5
  resources: number; // 0..5
  businessType: number; // 0..5
  evidence: number; // 0..5
}

export interface FounderFitProfile {
  interests: DivisionId[];
  skills: FounderSkill[];
  resources: {
    teamSize: TeamProfile;
    capital: CapitalProfile;
    weeklyHours: WeeklyHoursProfile;
  };
  businessTypes: BusinessTypePref[];
  weights: FounderFitWeights;
}

export interface FounderFitFactor {
  id: FounderFitFactorId;
  label: string;
  rawScore: number; // 0..100
  priority: number; // 0..5
  normalizedWeight: number; // 0..1
  weightPercent: number; // integer, sums to 100
  weightedContribution: number; // rawScore * normalizedWeight rounded to 1 decimal
  explanation: string;
}

export interface FounderFitMatch {
  record: ResearchOpportunityRecord;
  weightedScore: number; // 0..100 exact rounded sum of weighted factor contributions
  factors: FounderFitFactor[];
  uncertainties: string[];
  requiredSkills: FounderSkill[];
  matchedSkills: FounderSkill[];
  missingSkills: FounderSkill[];
  primaryBusinessType: BusinessTypePref;
  secondaryBusinessType: BusinessTypePref | null;
  thirtyDayPlan: string[];
}

export interface FounderFitEvaluation {
  matches: FounderFitMatch[];
  normalizedWeights: Record<FounderFitFactorId, number>;
  weightPercents: Record<FounderFitFactorId, number>;
  allWeightsZeroFallback: boolean;
  formulaText: string;
}

export const FOUNDER_FIT_PROFILE_KEY = 'meridian_founder_fit_profile_v2';

export const FACTOR_META: ReadonlyArray<{ id: FounderFitFactorId; label: string; hint: string }> = [
  { id: 'interests', label: 'Interests', hint: 'Overlap with your focus industries' },
  { id: 'skills', label: 'Skills', hint: 'Coverage of required build & GTM capabilities' },
  { id: 'resources', label: 'Available resources', hint: 'Team size, capital & weekly hours realism' },
  { id: 'businessType', label: 'Business type', hint: 'Alignment with preferred revenue & buyer model' },
  { id: 'evidence', label: 'Evidence strength', hint: 'Source quality & recency of research review' },
];

export const SKILL_OPTIONS: ReadonlyArray<{ id: FounderSkill; label: string }> = [
  { id: 'engineering', label: 'Software engineering' },
  { id: 'sales-gtm', label: 'B2B sales & GTM' },
  { id: 'domain-ops', label: 'Operations & workflow' },
  { id: 'design-product', label: 'Product & UX design' },
  { id: 'hardware-systems', label: 'Hardware & robotics' },
  { id: 'regulatory-policy', label: 'Compliance & policy' },
  { id: 'data-research', label: 'Data & applied research' },
];

export const CAPITAL_OPTIONS: ReadonlyArray<{ id: CapitalProfile; label: string; hint: string }> = [
  { id: 'bootstrapped', label: 'Bootstrapped', hint: 'Low upfront spend (<$50k)' },
  { id: 'seed', label: 'Pre-seed / Seed', hint: '12–18 mo runway' },
  { id: 'well-funded', label: 'Funded / Studio', hint: 'Dedicated R&D budget' },
];

export const HOURS_OPTIONS: ReadonlyArray<{ id: WeeklyHoursProfile; label: string }> = [
  { id: 'part-time', label: 'Part-time (<20 hrs/wk)' },
  { id: 'full-time', label: 'Full-time (40+ hrs/wk)' },
];

export const BUSINESS_TYPE_OPTIONS: ReadonlyArray<{ id: BusinessTypePref; label: string }> = [
  { id: 'b2b-saas', label: 'B2B SaaS / Workflow' },
  { id: 'enterprise', label: 'Enterprise contracts' },
  { id: 'developer-tools', label: 'Developer tools' },
  { id: 'public-sector', label: 'GovTech / Public sector' },
  { id: 'hardware-deeptech', label: 'Hardware & deep tech' },
  { id: 'consumer-edu', label: 'Consumer & education' },
];

export const DEFAULT_FOUNDER_FIT_WEIGHTS: FounderFitWeights = {
  interests: 3,
  skills: 4,
  resources: 3,
  businessType: 3,
  evidence: 2,
};

export const DEFAULT_FOUNDER_FIT_PROFILE: FounderFitProfile = {
  interests: ['ai-infra', 'finance-saas'],
  skills: ['engineering', 'design-product'],
  resources: {
    teamSize: 'small',
    capital: 'seed',
    weeklyHours: 'full-time',
  },
  businessTypes: ['b2b-saas', 'developer-tools'],
  weights: { ...DEFAULT_FOUNDER_FIT_WEIGHTS },
};

const SKILL_LABEL: Record<FounderSkill, string> = SKILL_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  {} as Record<FounderSkill, string>
);

const BUSINESS_TYPE_LABEL: Record<BusinessTypePref, string> = BUSINESS_TYPE_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  {} as Record<BusinessTypePref, string>
);

const INDUSTRY_LABEL: Record<DivisionId, string> = {
  'ai-infra': 'AI & Infrastructure',
  'finance-saas': 'Fintech & SaaS',
  'defense-civic': 'Defense & Civic',
  'space-hardware': 'Space & Hardware',
  'science-bio': 'Science & Bio',
  'consumer-edu': 'Consumer & Education',
};

const ADJACENT_INDUSTRIES: Record<DivisionId, DivisionId[]> = {
  'ai-infra': ['finance-saas', 'science-bio'],
  'finance-saas': ['ai-infra', 'consumer-edu'],
  'defense-civic': ['space-hardware', 'ai-infra'],
  'space-hardware': ['defense-civic', 'science-bio'],
  'science-bio': ['ai-infra', 'space-hardware'],
  'consumer-edu': ['finance-saas', 'ai-infra'],
};

const BASE_EVIDENCE_SCORE: Record<EvidenceStrength, number> = {
  Strong: 90,
  Moderate: 72,
  Emerging: 48,
  Limited: 25,
};

function clampPriority(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(5, Math.round(value)));
}

/**
 * Normalizes factor priorities (0..5) into weights summing to 1.0 and integer percentages summing to 100.
 * If all priorities are 0, falls back cleanly to equal 20% weighting across all 5 factors.
 */
export function normalizeWeights(weights: FounderFitWeights): {
  normalized: Record<FounderFitFactorId, number>;
  percents: Record<FounderFitFactorId, number>;
  allZeroFallback: boolean;
} {
  const ids: FounderFitFactorId[] = ['interests', 'skills', 'resources', 'businessType', 'evidence'];
  const clamped = ids.map((id) => ({ id, p: clampPriority(weights[id]) }));
  const total = clamped.reduce((sum, item) => sum + item.p, 0);
  const allZeroFallback = total === 0;
  const effective = allZeroFallback
    ? clamped.map((item) => ({ id: item.id, p: 1 }))
    : clamped;
  const effTotal = effective.reduce((sum, item) => sum + item.p, 0);

  const normalized = {} as Record<FounderFitFactorId, number>;
  const rawPercents = effective.map((item) => {
    const n = item.p / effTotal;
    normalized[item.id] = n;
    const exact = n * 100;
    const floored = Math.floor(exact);
    return { id: item.id, floored, remainder: exact - floored };
  });

  let remainderPoints = 100 - rawPercents.reduce((sum, item) => sum + item.floored, 0);
  const sortedByRem = [...rawPercents].sort((a, b) => b.remainder - a.remainder);
  const percents = {} as Record<FounderFitFactorId, number>;
  for (const item of rawPercents) {
    percents[item.id] = item.floored;
  }
  for (let i = 0; i < sortedByRem.length && remainderPoints > 0; i += 1) {
    percents[sortedByRem[i].id] += 1;
    remainderPoints -= 1;
  }

  return { normalized, percents, allZeroFallback };
}

export function inferRequiredSkills(record: ResearchOpportunityRecord): FounderSkill[] {
  const skills = new Set<FounderSkill>();

  if (record.divisionId === 'space-hardware') {
    skills.add('hardware-systems');
    skills.add('engineering');
  } else if (record.divisionId === 'science-bio') {
    skills.add('data-research');
    skills.add('regulatory-policy');
  } else if (record.divisionId === 'defense-civic') {
    skills.add('regulatory-policy');
    skills.add('sales-gtm');
  } else if (record.divisionId === 'ai-infra') {
    skills.add('engineering');
    skills.add('data-research');
  } else if (record.divisionId === 'finance-saas') {
    skills.add('sales-gtm');
    skills.add('domain-ops');
  } else if (record.divisionId === 'consumer-edu') {
    skills.add('design-product');
    skills.add('engineering');
  }

  if (record.customerType === 'Enterprise' || record.customerType === 'Public sector') {
    skills.add('sales-gtm');
  } else if (record.customerType === 'Developers') {
    skills.add('engineering');
  } else if (record.customerType === 'Consumers') {
    skills.add('design-product');
  }

  if (record.problemCategory === 'Compliance & risk') {
    skills.add('regulatory-policy');
  } else if (record.problemCategory === 'Manual workflows') {
    skills.add('domain-ops');
  } else if (record.problemCategory === 'Data fragmentation') {
    skills.add('engineering');
  }

  return Array.from(skills).slice(0, 3);
}

export function inferBusinessTypes(record: ResearchOpportunityRecord): {
  primary: BusinessTypePref;
  secondary: BusinessTypePref | null;
} {
  if (record.customerType === 'Public sector' || record.divisionId === 'defense-civic') {
    return { primary: 'public-sector', secondary: 'enterprise' };
  }
  if (record.divisionId === 'space-hardware' || record.divisionId === 'science-bio') {
    return { primary: 'hardware-deeptech', secondary: 'enterprise' };
  }
  if (record.customerType === 'Consumers' || record.divisionId === 'consumer-edu') {
    return { primary: 'consumer-edu', secondary: 'b2b-saas' };
  }
  if (record.customerType === 'Developers') {
    return { primary: 'developer-tools', secondary: 'b2b-saas' };
  }
  if (record.customerType === 'Enterprise') {
    return { primary: 'enterprise', secondary: 'b2b-saas' };
  }
  return { primary: 'b2b-saas', secondary: null };
}

function scoreResourceDemand(record: ResearchOpportunityRecord): {
  teamLevel: 1 | 2 | 3; // 1 = solo ok, 2 = small, 3 = scaled
  capitalLevel: 1 | 2 | 3; // 1 = bootstrapped ok, 2 = seed, 3 = well-funded
  needsFullTime: boolean;
  label: string;
} {
  const heavyCategory =
    record.divisionId === 'space-hardware' ||
    record.divisionId === 'science-bio' ||
    record.divisionId === 'defense-civic' ||
    record.venture.allocatedMillions >= 120;

  if (heavyCategory) {
    return {
      teamLevel: 3,
      capitalLevel: 3,
      needsFullTime: true,
      label: 'capital-intensive / long procurement or R&D cycle',
    };
  }

  if (record.customerType === 'Enterprise' || record.customerType === 'Public sector') {
    return {
      teamLevel: 2,
      capitalLevel: 2,
      needsFullTime: true,
      label: 'enterprise sales, security & onboarding overhead',
    };
  }

  return {
    teamLevel: 1,
    capitalLevel: 1,
    needsFullTime: false,
    label: 'lean software or workflow validation scope',
  };
}

function buildThirtyDayPlan(
  record: ResearchOpportunityRecord,
  profile: FounderFitProfile,
  missingSkills: FounderSkill[]
): string[] {
  const interviews =
    profile.resources.teamSize === 'solo'
      ? 8
      : profile.resources.teamSize === 'small'
        ? 12
        : 18;
  const primaryUnknown = record.unknowns.replace(/\.$/, '');
  const skillNote =
    missingSkills.length > 0
      ? ` Pair with an advisor or test partner covering ${SKILL_LABEL[missingSkills[0]].toLowerCase()}.`
      : '';

  return [
    `Days 1–10: Run ${interviews} discovery calls with ${record.customer.replace(/\.$/, '')} focused specifically on testing: ${primaryUnknown}.`,
    `Days 11–20: Compare live workflow friction against existing alternatives (${record.existingSolutions.replace(/\.$/, '')}) using a lightweight manual concierge or intake form.${skillNote}`,
    `Days 21–30: Record primary evidence, counter-evidence, and a go / pivot / drop entry inside Decision Journal before expanding build scope.`,
  ];
}

export function evaluateFounderFit(
  profile: FounderFitProfile,
  records: readonly ResearchOpportunityRecord[] = buildResearchOpportunityRecords(),
  nowIso: string = new Date().toISOString()
): FounderFitEvaluation {
  const { normalized, percents, allZeroFallback } = normalizeWeights(profile.weights);

  const teamLevelMap: Record<TeamProfile, 1 | 2 | 3> = { solo: 1, small: 2, scaled: 3 };
  const capitalLevelMap: Record<CapitalProfile, 1 | 2 | 3> = {
    bootstrapped: 1,
    seed: 2,
    'well-funded': 3,
  };

  const userTeam = teamLevelMap[profile.resources.teamSize];
  const userCapital = capitalLevelMap[profile.resources.capital];
  const userFullTime = profile.resources.weeklyHours === 'full-time';

  const matches: FounderFitMatch[] = records.map((record) => {
    const uncertainties: string[] = [];

    // 1. Interests factor (0..100)
    let interestsRaw = 50;
    let interestsExplanation = '';
    if (profile.interests.length === 0) {
      interestsRaw = 50;
      interestsExplanation = 'No industries selected — neutral 50/100 score used until you pick interests.';
      uncertainties.push('No industry interests selected yet; Interests score defaults to neutral 50.');
    } else if (profile.interests.includes(record.divisionId)) {
      interestsRaw = 100;
      interestsExplanation = `Direct match with your selected interest in ${INDUSTRY_LABEL[record.divisionId]}.`;
    } else {
      const adjacentHit = profile.interests.find((d) =>
        ADJACENT_INDUSTRIES[record.divisionId].includes(d)
      );
      if (adjacentHit) {
        interestsRaw = 55;
        interestsExplanation = `${INDUSTRY_LABEL[record.divisionId]} is adjacent to your interest in ${INDUSTRY_LABEL[adjacentHit]} (partial overlap).`;
      } else {
        interestsRaw = 20;
        interestsExplanation = `${INDUSTRY_LABEL[record.divisionId]} is outside your selected interests (${profile.interests.map((d) => INDUSTRY_LABEL[d]).join(', ')}).`;
      }
    }

    // 2. Skills factor (0..100)
    const requiredSkills = inferRequiredSkills(record);
    const matchedSkills = requiredSkills.filter((s) => profile.skills.includes(s));
    const missingSkills = requiredSkills.filter((s) => !profile.skills.includes(s));
    let skillsRaw = 50;
    let skillsExplanation = '';
    if (profile.skills.length === 0) {
      skillsRaw = 50;
      skillsExplanation = `No skills selected — neutral 50/100 score used. Key skills for this track: ${requiredSkills.map((s) => SKILL_LABEL[s]).join(', ')}.`;
      uncertainties.push('No founder skills selected yet; capability match could not be verified.');
    } else {
      skillsRaw = Math.max(15, Math.round((matchedSkills.length / requiredSkills.length) * 100));
      if (missingSkills.length === 0) {
        skillsExplanation = `Covers all ${requiredSkills.length} key skills: ${matchedSkills.map((s) => SKILL_LABEL[s]).join(', ')}.`;
      } else if (matchedSkills.length === 0) {
        skillsExplanation = `Matches 0 of ${requiredSkills.length} key skills. Gaps: ${missingSkills.map((s) => SKILL_LABEL[s]).join(', ')}.`;
      } else {
        skillsExplanation = `Matches ${matchedSkills.length} of ${requiredSkills.length} key skills (${matchedSkills.map((s) => SKILL_LABEL[s]).join(', ')}). Gap: ${missingSkills.map((s) => SKILL_LABEL[s]).join(', ')}.`;
      }
      if (skillsRaw < 60) {
        uncertainties.push(
          `Skill gap in ${missingSkills.map((s) => SKILL_LABEL[s].toLowerCase()).join(' & ')} — may slow validation without a partner or advisor.`
        );
      }
    }

    // 3. Available resources factor (0..100: team 40 + capital 35 + hours 25)
    const demand = scoreResourceDemand(record);
    const teamDiff = demand.teamLevel - userTeam;
    const teamPts = teamDiff <= 0 ? 40 : teamDiff === 1 ? 26 : 12;

    const capDiff = demand.capitalLevel - userCapital;
    const capPts = capDiff <= 0 ? 35 : capDiff === 1 ? 20 : 8;

    const hoursPts = !demand.needsFullTime || userFullTime ? 25 : 10;
    const resourcesRaw = teamPts + capPts + hoursPts;
    const resourceNotes: string[] = [];
    if (teamPts < 40) resourceNotes.push('team size is leaner than typical scope');
    if (capPts < 35) resourceNotes.push('capital profile is tighter than typical R&D/sales cycle');
    if (hoursPts < 25) resourceNotes.push('part-time pace may stall discovery');
    const resourcesExplanation =
      resourceNotes.length === 0
        ? `Team (${teamPts}/40), capital (${capPts}/35), and time (${hoursPts}/25) comfortably match ${demand.label}.`
        : `Team (${teamPts}/40), capital (${capPts}/35), time (${hoursPts}/25) — ${resourceNotes.join('; ')}.`;

    if (resourcesRaw < 55) {
      uncertainties.push(
        `Resource mismatch risk: this track assumes ${demand.label}, which may stretch your current team, capital, or hours.`
      );
    }

    // 4. Preferred business type factor (0..100)
    const { primary, secondary } = inferBusinessTypes(record);
    let businessRaw = 50;
    let businessExplanation = '';
    if (profile.businessTypes.length === 0) {
      businessRaw = 50;
      businessExplanation = `No business types selected — neutral 50/100 used. This opportunity is primarily ${BUSINESS_TYPE_LABEL[primary]}.`;
      uncertainties.push('No preferred business type selected; buyer-model alignment is neutral.');
    } else if (profile.businessTypes.includes(primary)) {
      businessRaw = 100;
      businessExplanation = `Primary model (${BUSINESS_TYPE_LABEL[primary]}) matches your preference.`;
    } else if (secondary && profile.businessTypes.includes(secondary)) {
      businessRaw = 72;
      businessExplanation = `Secondary model (${BUSINESS_TYPE_LABEL[secondary]}) overlaps with your preference; primary is ${BUSINESS_TYPE_LABEL[primary]}.`;
    } else {
      businessRaw = 20;
      businessExplanation = `Primary model (${BUSINESS_TYPE_LABEL[primary]}) differs from your selected preferences.`;
    }

    // 5. Evidence strength & review recency factor (0..100)
    const stale = isResearchStale(record.lastReviewed, nowIso);
    const stalePenalty = stale ? (record.evidenceStrength === 'Strong' || record.evidenceStrength === 'Moderate' ? 12 : 10) : 0;
    const evidenceRaw = Math.max(10, BASE_EVIDENCE_SCORE[record.evidenceStrength] - stalePenalty);
    const evidenceExplanation = stale
      ? `${record.evidenceStrength} evidence (${BASE_EVIDENCE_SCORE[record.evidenceStrength]}) minus ${stalePenalty} because last review (${record.lastReviewed}) is >60 days old.`
      : `${record.evidenceStrength} evidence strength, reviewed ${record.lastReviewed} (within 60 days).`;

    // Core opportunity unknowns & evidence caveats
    uncertainties.push(`Open unknown: ${record.unknowns}`);
    if (record.evidenceStrength === 'Limited') {
      uncertainties.push('Evidence strength is Limited — thesis notes still lack verified primary sources.');
    } else if (record.evidenceStrength === 'Emerging') {
      uncertainties.push('Evidence strength is Emerging — early signals exist, but willingness to pay is unconfirmed.');
    }
    if (stale) {
      uncertainties.push(`Research was last reviewed on ${record.lastReviewed} (>60 days ago) — re-check competitors and assumptions.`);
    }
    if (allZeroFallback) {
      uncertainties.push('All priority sliders were set to 0 — equal 20% weighting is applied as a fallback.');
    }

    const factorDefs: Array<{
      id: FounderFitFactorId;
      label: string;
      rawScore: number;
      explanation: string;
    }> = [
      { id: 'interests', label: 'Interests', rawScore: interestsRaw, explanation: interestsExplanation },
      { id: 'skills', label: 'Skills', rawScore: skillsRaw, explanation: skillsExplanation },
      { id: 'resources', label: 'Available resources', rawScore: resourcesRaw, explanation: resourcesExplanation },
      { id: 'businessType', label: 'Business type', rawScore: businessRaw, explanation: businessExplanation },
      { id: 'evidence', label: 'Evidence strength', rawScore: evidenceRaw, explanation: evidenceExplanation },
    ];

    const factors: FounderFitFactor[] = factorDefs.map((def) => {
      const pct = percents[def.id];
      const w = pct / 100;
      return {
        id: def.id,
        label: def.label,
        rawScore: def.rawScore,
        priority: clampPriority(profile.weights[def.id]),
        normalizedWeight: w,
        weightPercent: pct,
        weightedContribution: Number((def.rawScore * w).toFixed(1)),
        explanation: def.explanation,
      };
    });

    const weightedScore = Math.round(
      factors.reduce((sum, f) => sum + f.rawScore * (f.weightPercent / 100), 0)
    );

    return {
      record,
      weightedScore,
      factors,
      uncertainties: Array.from(new Set(uncertainties)),
      requiredSkills,
      matchedSkills,
      missingSkills,
      primaryBusinessType: primary,
      secondaryBusinessType: secondary,
      thirtyDayPlan: buildThirtyDayPlan(record, profile, missingSkills),
    };
  });

  matches.sort(
    (a, b) =>
      b.weightedScore - a.weightedScore ||
      a.record.id - b.record.id
  );

  const formulaText =
    `Alignment = round(Interests × ${percents.interests}% + Skills × ${percents.skills}% + Resources × ${percents.resources}% + Business type × ${percents.businessType}% + Evidence × ${percents.evidence}%)`;

  return {
    matches,
    normalizedWeights: normalized,
    weightPercents: percents,
    allWeightsZeroFallback: allZeroFallback,
    formulaText,
  };
}

/** Maps the richer Founder Fit profile to the legacy 3-field report/dashboard shape cleanly. */
export function toLegacyMatchInput(profile: FounderFitProfile): {
  domain: FounderDomain;
  team: TeamProfile;
  goal: GoalProfile;
} {
  const domain: FounderDomain = profile.interests[0] ?? 'ai-infra';
  const team: TeamProfile = profile.resources.teamSize;
  const goal: GoalProfile = profile.businessTypes.includes('enterprise') || profile.businessTypes.includes('public-sector')
    ? 'enterprise'
    : profile.businessTypes.includes('hardware-deeptech')
      ? 'deep-moat'
      : 'fast-revenue';
  return { domain, team, goal };
}

export function loadFounderFitProfile(): FounderFitProfile {
  try {
    if (typeof window === 'undefined') return cloneDefaultProfile();
    const raw = window.localStorage.getItem(FOUNDER_FIT_PROFILE_KEY);
    if (!raw) return cloneDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<FounderFitProfile>;
    return {
      interests: Array.isArray(parsed.interests) ? parsed.interests : [...DEFAULT_FOUNDER_FIT_PROFILE.interests],
      skills: Array.isArray(parsed.skills) ? parsed.skills : [...DEFAULT_FOUNDER_FIT_PROFILE.skills],
      resources: {
        teamSize: parsed.resources?.teamSize ?? DEFAULT_FOUNDER_FIT_PROFILE.resources.teamSize,
        capital: parsed.resources?.capital ?? DEFAULT_FOUNDER_FIT_PROFILE.resources.capital,
        weeklyHours: parsed.resources?.weeklyHours ?? DEFAULT_FOUNDER_FIT_PROFILE.resources.weeklyHours,
      },
      businessTypes: Array.isArray(parsed.businessTypes)
        ? parsed.businessTypes
        : [...DEFAULT_FOUNDER_FIT_PROFILE.businessTypes],
      weights: {
        interests: clampPriority(parsed.weights?.interests ?? DEFAULT_FOUNDER_FIT_WEIGHTS.interests),
        skills: clampPriority(parsed.weights?.skills ?? DEFAULT_FOUNDER_FIT_WEIGHTS.skills),
        resources: clampPriority(parsed.weights?.resources ?? DEFAULT_FOUNDER_FIT_WEIGHTS.resources),
        businessType: clampPriority(parsed.weights?.businessType ?? DEFAULT_FOUNDER_FIT_WEIGHTS.businessType),
        evidence: clampPriority(parsed.weights?.evidence ?? DEFAULT_FOUNDER_FIT_WEIGHTS.evidence),
      },
    };
  } catch {
    return cloneDefaultProfile();
  }
}

export function saveFounderFitProfile(profile: FounderFitProfile): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(FOUNDER_FIT_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function cloneDefaultProfile(): FounderFitProfile {
  return {
    interests: [...DEFAULT_FOUNDER_FIT_PROFILE.interests],
    skills: [...DEFAULT_FOUNDER_FIT_PROFILE.skills],
    resources: { ...DEFAULT_FOUNDER_FIT_PROFILE.resources },
    businessTypes: [...DEFAULT_FOUNDER_FIT_PROFILE.businessTypes],
    weights: { ...DEFAULT_FOUNDER_FIT_WEIGHTS },
  };
}
