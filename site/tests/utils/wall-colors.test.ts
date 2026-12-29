import { describe, expect, it } from 'vitest';

import { getWallColors } from '@/utils/wall-colors';

describe('getWallColors', () => {
  it('should use three different colors and then repeat them', () => {
    const colors = [0, 1, 2].map(getWallColors);

    expect(new Set(colors).size).toBe(3);
    expect([3, 4, 5].map(getWallColors)).toEqual(colors);
  });
});
