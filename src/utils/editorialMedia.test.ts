import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EDITORIAL_MEDIA,
  getDivisionHeroImage,
  getOpportunityImage,
} from './editorialMedia';
import type { DivisionId } from '../data/ventures';

const ALL_DIVISIONS: DivisionId[] = [
  'space-hardware',
  'defense-civic',
  'ai-infra',
  'finance-saas',
  'science-bio',
  'consumer-edu',
];

test('every editorial media entry references a bundled local image path and non-empty alt text', () => {
  const entries = Object.entries(EDITORIAL_MEDIA);
  assert.ok(entries.length >= 16);
  for (const [key, asset] of entries) {
    assert.ok(
      asset.src.startsWith('/src/assets/images/') && asset.src.endsWith('.jpg'),
      `expected local jpg asset for ${key}, got ${asset.src}`
    );
    assert.ok(asset.alt.trim().length > 10, `expected descriptive alt text for ${key}`);
  }
});

test('getOpportunityImage returns varied domain imagery across consecutive venture numbers', () => {
  for (const div of ALL_DIVISIONS) {
    const first = getOpportunityImage(div, 1);
    const second = getOpportunityImage(div, 2);
    assert.ok(first.src.startsWith('/src/assets/images/'));
    assert.ok(second.src.startsWith('/src/assets/images/'));
    assert.notEqual(first.src, second.src, `expected varied imagery in ${div}`);
  }
});

test('getDivisionHeroImage returns a valid local image for every division', () => {
  for (const div of ALL_DIVISIONS) {
    const hero = getDivisionHeroImage(div);
    assert.ok(hero.src.startsWith('/src/assets/images/'));
    assert.ok(hero.alt.trim().length > 0);
  }
});
