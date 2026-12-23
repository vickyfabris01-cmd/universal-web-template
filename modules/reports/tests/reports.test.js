import { describe, expect, it } from 'vitest';
import { money } from '../pages/ReportsPage.jsx';

describe('money', () => {
  it('shows cents as a decimal amount', () => {
    expect(money(12345)).toMatch(/123[.,]45/);
    expect(money(undefined)).toMatch(/0[.,]00/);
  });
});
