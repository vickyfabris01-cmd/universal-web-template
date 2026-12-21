import { describe, expect, it } from 'vitest';
import { slugify } from '../services/pagesService.js';

describe('slugify', () => {
  it('makes database-safe slugs', () => {
    expect(slugify('  About Us & Co. ')).toBe('about-us-co');
  });
});
