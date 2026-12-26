import { describe, expect, it } from 'vitest';
import { demoData, type AtlasData, type Entry } from './model';
import {
  findBridgeNodes,
  findIsolatedEntries,
  findShortestPath,
  formatSuggestionReason,
  suggestConnections,
} from './discovery';

function makeEntry(id: string, title: string, tags: string[] = []): Entry {
  return {
    id,
    title,
    content: '',
    type: 'Idea',
    tags,
    demo: false,
    updated: '2026-12-26T00:00:00.000Z',
    references: [],
  };
}

describe('local graph discovery', () => {
  it('suggests unconnected entries ranked by mutual links and shared tags', () => {
    const data: AtlasData = {
      entries: [
        makeEntry('a', 'Alpha', ['systems', 'design']),
        makeEntry('b', 'Beta', ['systems']),
        makeEntry('c', 'Gamma', ['systems', 'design']),
        makeEntry('d', 'Delta', ['systems']),
        makeEntry('e', 'Epsilon', ['cooking']),
      ],
      relationships: [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c' },
      ],
    };

    const suggestions = suggestConnections(data, 'a');
    expect(suggestions.map((item) => item.entry.id)).toEqual(['c', 'd']);
    expect(suggestions[0]?.sharedTags).toEqual(['design', 'systems']);
    expect(suggestions[0]?.commonNeighbors.map((entry) => entry.id)).toEqual(['b']);
    expect(formatSuggestionReason(suggestions[0]!)).toBe(
      '2 shared tags (#design, #systems) · 1 mutual link',
    );
  });

  it('returns empty suggestions for unknown entries or zero limits', () => {
    const data = demoData();
    expect(suggestConnections(data, 'missing')).toEqual([]);
    expect(suggestConnections(data, '1', 0)).toEqual([]);
  });

  it('identifies the exact bridge node connecting two clusters', () => {
    const data: AtlasData = {
      entries: [
        makeEntry('a', 'A'),
        makeEntry('b', 'B'),
        makeEntry('bridge', 'Bridge'),
        makeEntry('c', 'C'),
        makeEntry('d', 'D'),
      ],
      relationships: [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'bridge' },
        { source: 'bridge', target: 'c' },
        { source: 'c', target: 'd' },
      ],
    };

    const bridges = findBridgeNodes(data, 3);
    expect(bridges[0]).toMatchObject({ entry: { id: 'bridge' }, score: 4, degree: 2, isExact: true });
    expect(bridges.map((item) => item.entry.id)).toEqual(['bridge', 'b', 'c']);
  });

  it('falls back gracefully on large graphs over the exact centrality threshold', () => {
    const entries = Array.from({ length: 405 }, (_, index) => makeEntry(`n-${index}`, `Node ${index}`));
    const relationships = entries.slice(1, 20).map((entry) => ({ source: 'n-0', target: entry.id }));
    const bridges = findBridgeNodes({ entries, relationships }, 3);
    expect(bridges[0]).toMatchObject({ entry: { id: 'n-0' }, degree: 19, isExact: false });
  });

  it('finds isolated entries and ignores dangling or self relationships', () => {
    const data: AtlasData = {
      entries: [makeEntry('a', 'Zebra'), makeEntry('b', 'Anchor'), makeEntry('c', 'Linked')],
      relationships: [
        { source: 'a', target: 'a' },
        { source: 'b', target: 'missing' },
      ],
    };

    expect(findIsolatedEntries(data).map((entry) => entry.title)).toEqual(['Anchor', 'Linked', 'Zebra']);
  });

  it('finds shortest path between entries and returns empty when disconnected', () => {
    const data: AtlasData = {
      entries: [
        makeEntry('1', 'One'),
        makeEntry('2', 'Two'),
        makeEntry('3', 'Three'),
        makeEntry('4', 'Island'),
      ],
      relationships: [
        { source: '1', target: '2' },
        { source: '2', target: '3' },
      ],
    };

    expect(findShortestPath(data, '1', '3').map((entry) => entry.id)).toEqual(['1', '2', '3']);
    expect(findShortestPath(data, '1', '1').map((entry) => entry.id)).toEqual(['1']);
    expect(findShortestPath(data, '1', '4')).toEqual([]);
    expect(findShortestPath(data, '1', 'missing')).toEqual([]);
  });

  it('produces meaningful discovery results on the default demo atlas', () => {
    const data = demoData();
    expect(suggestConnections(data, '1', 3).length).toBeGreaterThan(0);
    expect(findBridgeNodes(data, 3).length).toBe(3);
    expect(findIsolatedEntries(data)).toEqual([]);
    expect(findShortestPath(data, '1', '3').length).toBeGreaterThanOrEqual(2);
  });
});
