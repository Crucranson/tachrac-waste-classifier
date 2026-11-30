import { describe, it, expect } from 'vitest';
import { resolveWasteGuide } from './wasteGuides';

describe('resolveWasteGuide', () => {
  it('matches English and Vietnamese labels case-insensitively and without diacritics', () => {
    expect(resolveWasteGuide('PLASTIC_BOTTLE').categoryId).toBe('plastic');
    expect(resolveWasteGuide('Chai nhựa').categoryId).toBe('plastic');
    expect(resolveWasteGuide('giay carton').categoryId).toBe('paper');
    expect(resolveWasteGuide('Rác hữu cơ').categoryId).toBe('organic');
    expect(resolveWasteGuide('Pin cũ / Nguy hại').categoryId).toBe('hazardous');
    expect(resolveWasteGuide('Lon kim loại').categoryId).toBe('metal');
    expect(resolveWasteGuide('Thủy tinh').categoryId).toBe('glass');
  });

  it('returns safe fallback guide for unknown or generic labels', () => {
    const guide = resolveWasteGuide('Class 1');
    expect(guide.categoryId).toBe('other');
    expect(guide.instructions.length).toBeGreaterThan(0);
  });
});
