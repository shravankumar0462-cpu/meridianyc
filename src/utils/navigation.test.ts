import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCOVER_SUB_TABS,
  PRIMARY_NAV_ITEMS,
  isPrimaryNavId,
  mapPrimaryToGuideView,
  resolveRoute,
} from './navigation';

test('PRIMARY_NAV_ITEMS matches exact 8 Meridian navigation destinations in order', () => {
  assert.deepEqual(
    PRIMARY_NAV_ITEMS.map((item) => item.label),
    [
      'Overview',
      'Discover opportunities',
      'Founder fit',
      'Validate an idea',
      'Experiments',
      'Decision journal',
      'Reports',
      'Settings and billing',
    ]
  );
  assert.equal(new Set(PRIMARY_NAV_ITEMS.map((item) => item.id)).size, 8);
});

test('resolveRoute maps primary and legacy URL views cleanly', () => {
  assert.deepEqual(resolveRoute('overview'), { primary: 'overview' });
  assert.deepEqual(resolveRoute('ventures'), { primary: 'discover', discoverTab: 'library' });
  assert.deepEqual(resolveRoute('pulse'), { primary: 'discover', discoverTab: 'pulse' });
  assert.deepEqual(resolveRoute('arena'), { primary: 'discover', discoverTab: 'arena' });
  assert.deepEqual(resolveRoute('orbital'), { primary: 'discover', discoverTab: 'orbital' });
  assert.deepEqual(resolveRoute('ai'), { primary: 'discover', discoverTab: 'advisor' });
  assert.deepEqual(resolveRoute('workspace'), { primary: 'validate', workspaceTab: 'forms' });
  assert.deepEqual(resolveRoute('founder-fit'), { primary: 'founder-fit' });
  assert.deepEqual(resolveRoute('experiments'), { primary: 'experiments' });
  assert.deepEqual(resolveRoute('decisions'), { primary: 'decisions', workspaceTab: 'decisions' });
  assert.deepEqual(resolveRoute('reports'), { primary: 'reports' });
  assert.deepEqual(resolveRoute('billing'), { primary: 'settings', workspaceTab: 'billing' });
  assert.deepEqual(resolveRoute('unknown-value'), { primary: 'overview' });
  assert.deepEqual(resolveRoute(null), { primary: 'overview' });
});

test('mapPrimaryToGuideView maps Meridian sections back to valid guide view IDs', () => {
  assert.equal(mapPrimaryToGuideView('overview', 'library'), 'overview');
  assert.equal(mapPrimaryToGuideView('discover', 'pulse'), 'pulse');
  assert.equal(mapPrimaryToGuideView('discover', 'arena'), 'arena');
  assert.equal(mapPrimaryToGuideView('discover', 'library'), 'ventures');
  assert.equal(mapPrimaryToGuideView('discover', 'orbital'), 'orbital');
  assert.equal(mapPrimaryToGuideView('discover', 'advisor'), 'ai');
  assert.equal(mapPrimaryToGuideView('reports', 'library'), 'workspace');
});

test('isPrimaryNavId and DISCOVER_SUB_TABS remain valid', () => {
  assert.equal(isPrimaryNavId('founder-fit'), true);
  assert.equal(isPrimaryNavId('decisions'), true);
  assert.equal(isPrimaryNavId('ventures'), false);
  assert.equal(DISCOVER_SUB_TABS.length, 5);
});
