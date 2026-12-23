import { describe, expect, it } from 'vitest';
import { cell, toCsv } from '../lib/csv.js';

describe('csv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(cell('a,b')).toBe('"a,b"');
    expect(cell('say "hi"')).toBe('"say ""hi"""');
    expect(cell('x\ny')).toBe('"x\ny"');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(cell('=1+1')).toBe("'=1+1");
    expect(cell('@cmd')).toBe("'@cmd");
  });
  it('writes a header and rows, even when keys differ', () => {
    expect(toCsv([{ a: 1 }, { a: 2, b: null }])).toBe('a,b\r\n1,\r\n2,\r\n');
    expect(toCsv([])).toBe('');
  });
});
