import { describe, expect, it } from 'vitest';
import {
  AUTO_REFUND_THRESHOLD_INR,
  getReturnWindowDays,
  isWithinReturnWindow,
} from '../src/services/policyRules';
import { searchReturnPolicy } from '../src/services/policyRag.service';

describe('Policy Rules & Local RAG Retrieval', () => {
  it('enforces ₹5,000 auto-refund threshold', () => {
    expect(AUTO_REFUND_THRESHOLD_INR).toBe(5000);
  });

  it('returns category-specific return windows', () => {
    expect(getReturnWindowDays('electronics')).toBe(7);
    expect(getReturnWindowDays('apparel')).toBe(14);
    expect(getReturnWindowDays('home_kitchen')).toBe(14);
    expect(getReturnWindowDays('unknown_category')).toBe(7);
  });

  it('validates return window eligibility accurately', () => {
    const now = new Date('2026-11-27T00:00:00Z');
    const threeDaysAgo = new Date('2026-11-24T00:00:00Z');
    const twentyDaysAgo = new Date('2026-11-07T00:00:00Z');

    expect(isWithinReturnWindow(threeDaysAgo, 'electronics', now).eligible).toBe(true);
    expect(isWithinReturnWindow(twentyDaysAgo, 'electronics', now).eligible).toBe(false);
    expect(isWithinReturnWindow(twentyDaysAgo, 'apparel', now).eligible).toBe(false);
  });

  it('retrieves relevant sections from local return_policy.md', () => {
    const res = searchReturnPolicy('electronics');
    expect(res.source).toBe('policies/return_policy.md');
    expect(res.matches.length).toBeGreaterThan(0);
    expect(res.matches[0].heading.toLowerCase()).toContain('electronics');
  });
});
