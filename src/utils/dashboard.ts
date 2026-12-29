import type { StoredDeal, StoredDecision } from '../lib/firebase';
import { STARTUP_PLAYBOOK_STAGES } from './playbook';
import type { PrimaryNavId } from './navigation';
import type { ResearchOpportunityRecord } from './researchLibrary';

export interface ActiveProjectRow {
  id: string;
  title: string;
  source: 'crm' | 'saved' | 'match';
  statusLabel: string;
  nextAction: string;
  targetNav: PrimaryNavId;
  ventureNumber?: number;
}

export interface DueExperimentItem {
  id: string;
  stageTitle: string;
  timeframe: string;
  label: string;
  actionTarget: PrimaryNavId;
}

function mapStageToAction(
  stage: StoredDeal['stage'],
  hasForms: boolean
): { statusLabel: string; nextAction: string; targetNav: PrimaryNavId } {
  switch (stage) {
    case 'prospect':
      return {
        statusLabel: 'Prospect',
        nextAction: hasForms
          ? 'Send buyer intake form and schedule 5 discovery calls'
          : 'Create a buyer intake form to test the core assumption',
        targetNav: 'validate',
      };
    case 'diligence':
      return {
        statusLabel: 'Diligence',
        nextAction: 'Log interview evidence and check known unknowns',
        targetNav: 'decisions',
      };
    case 'negotiation':
      return {
        statusLabel: 'Negotiation',
        nextAction: 'Document pilot success criteria and next review gate',
        targetNav: 'decisions',
      };
    case 'closed':
      return {
        statusLabel: 'Closed',
        nextAction: 'Generate progress summary report to archive lessons',
        targetNav: 'reports',
      };
  }
}

export function buildActiveProjects(input: {
  deals: readonly StoredDeal[];
  formsCount: number;
  savedOpportunities: readonly ResearchOpportunityRecord[];
  matchedVenture?: { number: number; title: string } | null;
}): ActiveProjectRow[] {
  const rows: ActiveProjectRow[] = [];

  for (const deal of input.deals.slice(0, 5)) {
    const mapped = mapStageToAction(deal.stage, input.formsCount > 0);
    rows.push({
      id: `deal-${deal.id}`,
      title: deal.company,
      source: 'crm',
      statusLabel: mapped.statusLabel,
      nextAction: mapped.nextAction,
      targetNav: mapped.targetNav,
      ventureNumber: deal.ventureNumber,
    });
  }

  // Include shortlisted opportunities not already represented in CRM deals
  const coveredVentures = new Set(rows.map((r) => r.ventureNumber).filter(Boolean));
  for (const opp of input.savedOpportunities) {
    if (rows.length >= 6) break;
    if (coveredVentures.has(opp.id)) continue;
    rows.push({
      id: `saved-${opp.id}`,
      title: opp.title,
      source: 'saved',
      statusLabel: 'Saved · Discovery',
      nextAction: `Verify primary unknown: ${opp.unknowns.split('.')[0]}`,
      targetNav: 'validate',
      ventureNumber: opp.id,
    });
    coveredVentures.add(opp.id);
  }

  if (
    rows.length === 0 &&
    input.matchedVenture &&
    !coveredVentures.has(input.matchedVenture.number)
  ) {
    rows.push({
      id: `match-${input.matchedVenture.number}`,
      title: input.matchedVenture.title,
      source: 'match',
      statusLabel: 'Matched · Not started',
      nextAction: 'Review the 30-day plan and start Phase 01 discovery milestones',
      targetNav: 'experiments',
      ventureNumber: input.matchedVenture.number,
    });
  }

  return rows;
}

export function getUpcomingExperiments(
  completedTaskIds: readonly string[],
  limit = 3
): DueExperimentItem[] {
  const doneSet = new Set(completedTaskIds);
  const items: DueExperimentItem[] = [];

  for (const stage of STARTUP_PLAYBOOK_STAGES) {
    const targetNav: PrimaryNavId =
      stage.actionTarget === 'matchmaker'
        ? 'founder-fit'
        : stage.actionTarget === 'workspace'
          ? 'validate'
          : stage.actionTarget === 'readiness'
            ? 'reports'
            : 'discover';

    for (const task of stage.tasks) {
      if (doneSet.has(task.id)) continue;
      items.push({
        id: task.id,
        stageTitle: stage.title,
        timeframe: stage.timeframe,
        label: task.label,
        actionTarget: targetNav,
      });
      if (items.length >= limit) return items;
    }
  }
  return items;
}

export function getPendingDecisions(
  decisions: readonly StoredDecision[],
  limit = 4
): StoredDecision[] {
  return decisions.filter((d) => d.status === 'open').slice(0, limit);
}
