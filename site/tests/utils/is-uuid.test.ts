import { describe, expect, it } from 'vitest';

import { isUuid } from '@/utils/is-uuid';

const ID = '9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f';

describe('isUuid', () => {
  it.each([ID, ID.toUpperCase()])('should accept %s', (value) => {
    expect(isUuid(value)).toBe(true);
  });

  it.each([
    { value: '' },
    { value: 'abc' },
    { value: ID.slice(1) },
    { value: `${ID}0` },
    { value: ` ${ID}` },
    { value: `${ID}\n` },
    { value: `${ID}/images` },
    { value: ID.replaceAll('-', '') },
    { value: ID.replace('9', 'g') },
    { value: 123 },
    { value: null },
    { value: undefined },
    { value: [ID] },
  ])('should reject $value', ({ value }) => {
    expect(isUuid(value)).toBe(false);
  });
});
