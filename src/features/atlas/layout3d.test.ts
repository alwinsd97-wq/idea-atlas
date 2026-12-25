import { describe, expect, it } from 'vitest';
import { buildPositionMap3D, computeEntryPosition3D, hashStringToUint32 } from './layout3d';

describe('stable 3D layout', () => {
  it('returns the same position for an ID across calls', () => {
    expect(computeEntryPosition3D('idea-1')).toEqual(computeEntryPosition3D('idea-1'));
  });

  it('keeps positions unchanged when entries are filtered or reordered', () => {
    const all = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const before = buildPositionMap3D(all);
    const after = buildPositionMap3D([all[2]!, all[0]!]);
    expect(after.get('a')).toEqual(before.get('a'));
    expect(after.get('c')).toEqual(before.get('c'));
  });

  it('produces different deterministic seeds for different IDs', () => {
    expect(hashStringToUint32('a')).not.toBe(hashStringToUint32('b'));
    expect(computeEntryPosition3D('a')).not.toEqual(computeEntryPosition3D('b'));
  });
});
