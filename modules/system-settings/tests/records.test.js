import { describe, expect, it } from 'vitest';
import { normalise } from '../services/recordsService.js';

describe('normalise', () => {
  it('coerces form values for the table', () => {
    const fields = [
      ['n', 'int'],
      ['b', 'bool'],
      ['t', 'text'],
    ];
    expect(normalise(fields, { n: '-4.9', b: 1 })).toEqual({ n: 0, b: true, t: '' });
    expect(normalise(fields, { n: '12.7', b: 0, t: 'x' })).toEqual({ n: 12, b: false, t: 'x' });
  });
});
