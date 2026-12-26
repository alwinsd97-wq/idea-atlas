import { describe, expect, it } from 'vitest';
import { demoData } from './model';
import { discoverConnections } from './discovery';

describe('local connection discovery', () => {
  it('suggests only unconnected pairs with a shared tag or common neighbour', () => {
    const data = demoData();
    const suggestions = discoverConnections(data);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.every((item) =>
      !data.relationships.some((relation) =>
        (relation.source === item.source.id && relation.target === item.target.id) ||
        (relation.source === item.target.id && relation.target === item.source.id),
      ),
    )).toBe(true);
    expect(suggestions.every((item) => item.sharedTags.length > 0 || item.commonNeighbours.length > 0)).toBe(true);
  });

  it('explains the signals and ranks stronger overlaps first', () => {
    const data = demoData();
    const suggestions = discoverConnections(data);
    expect(suggestions[0]?.reason).toContain('These entries');
    expect(suggestions.every((item, index) => index === 0 || suggestions[index - 1]!.score >= item.score)).toBe(true);
  });

  it('does not suggest a pair twice and respects the requested result limit', () => {
    const suggestions = discoverConnections(demoData(), 2);
    expect(suggestions).toHaveLength(2);
    expect(new Set(suggestions.map((item) => item.id)).size).toBe(2);
  });

  it('returns no suggestions for an empty or fully connected graph', () => {
    const data = demoData();
    expect(discoverConnections({ entries: [], relationships: [] })).toEqual([]);
    const fullyConnected = {
      ...data,
      relationships: data.entries.flatMap((entry, index) =>
        data.entries.slice(index + 1).map((other) => ({ source: entry.id, target: other.id })),
      ),
    };
    expect(discoverConnections(fullyConnected)).toEqual([]);
  });

  it('handles invalid limits without throwing', () => {
    expect(discoverConnections(demoData(), 0)).toEqual([]);
    expect(discoverConnections(demoData(), -1)).toEqual([]);
    expect(discoverConnections(demoData(), 1.5)).toEqual([]);
  });
});
