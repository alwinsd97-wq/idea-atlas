import { describe, expect, it } from 'vitest';
import { demoData } from './model';
import { computeGraphLayout2D } from './layout2d';

describe('2D graph layouts', () => {
  it('keeps flat positions stable when entries are filtered or reordered', () => {
    const entries = demoData().entries;
    const before = computeGraphLayout2D(entries, [], null, '2d');
    const after = computeGraphLayout2D([entries[7]!, entries[1]!, entries[4]!], [], null, '2d');
    expect(after.get(entries[1]!.id)).toEqual(before.get(entries[1]!.id));
    expect(after.get(entries[4]!.id)).toEqual(before.get(entries[4]!.id));
    expect(after.get(entries[7]!.id)).toEqual(before.get(entries[7]!.id));
  });

  it('centres the selected entry and places direct neighbours on the inner ring', () => {
    const data = demoData();
    const positions = computeGraphLayout2D(data.entries, data.relationships, '1', 'radial');
    expect(positions.get('1')).toEqual({ x: 500, y: 350 });
    const neighbour = positions.get('4')!;
    expect(Math.hypot(neighbour.x - 500, neighbour.y - 350)).toBeCloseTo(700 * 0.235);
    const unrelated = positions.get('2')!;
    expect(Math.hypot(unrelated.x - 500, unrelated.y - 350)).toBeCloseTo(700 * 0.405);
  });

  it('returns finite coordinates for every visible entry', () => {
    const data = demoData();
    const positions = computeGraphLayout2D(data.entries, data.relationships, null, '2d');
    expect(positions.size).toBe(data.entries.length);
    for (const point of positions.values()) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
    }
  });

  it('falls back to the flat layout when the selected entry is not visible', () => {
    const entries = demoData().entries;
    expect(computeGraphLayout2D(entries, [], 'missing', 'radial')).toEqual(
      computeGraphLayout2D(entries, [], null, '2d'),
    );
  });
});
