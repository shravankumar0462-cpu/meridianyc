import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActiveProjects,
  getPendingDecisions,
  getUpcomingExperiments,
} from './dashboard';
import { buildResearchOpportunityRecords } from './researchLibrary';
import type { StoredDeal, StoredDecision } from '../lib/firebase';

test('buildActiveProjects maps real CRM deals to honest statuses and next actions', () => {
  const deals: StoredDeal[] = [
    {
      id: 'd1',
      company: 'Acme Permit Audit',
      contactName: 'Sam',
      ventureNumber: 8,
      stage: 'prospect',
      valueMillions: 1,
      notes: '',
    },
    {
      id: 'd2',
      company: 'Civic Forms Pilot',
      contactName: 'Dana',
      ventureNumber: 5,
      stage: 'diligence',
      valueMillions: 2,
      notes: '',
    },
  ];
  const rows = buildActiveProjects({
    deals,
    formsCount: 0,
    savedOpportunities: buildResearchOpportunityRecords().slice(0, 1),
  });
  assert.equal(rows[0].statusLabel, 'Prospect');
  assert.match(rows[0].nextAction, /intake form/i);
  assert.equal(rows[1].statusLabel, 'Diligence');
  assert.match(rows[1].nextAction, /evidence/i);
});

test('getUpcomingExperiments returns next incomplete validation milestones in order', () => {
  const first = getUpcomingExperiments([], 2);
  assert.equal(first.length, 2);
  const afterOne = getUpcomingExperiments([first[0].id], 2);
  assert.notEqual(afterOne[0].id, first[0].id);
});

test('getPendingDecisions keeps only open decisions awaiting evidence', () => {
  const sample: StoredDecision[] = [
    {
      id: '1',
      title: 'Narrow to residential solar',
      summary: 'Wait for 5 pilot interviews',
      category: 'strategy',
      status: 'open',
    },
    {
      id: '2',
      title: 'Pause commercial auto-filing',
      summary: 'Disproven by discovery',
      category: 'strategy',
      status: 'approved',
    },
  ];
  const pending = getPendingDecisions(sample);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, '1');
});
