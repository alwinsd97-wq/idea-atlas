import type { AtlasData, Entry } from './model';

export type DiscoverySuggestion = {
  id: string;
  source: Entry;
  target: Entry;
  sharedTags: string[];
  commonNeighbours: string[];
  score: number;
  reason: string;
};

/**
 * Finds unconnected entry pairs with overlapping context.
 * This is deterministic, local-only graph analysis—not an AI claim or prediction.
 */
export function discoverConnections(data: AtlasData, limit = 24): DiscoverySuggestion[] {
  if (!Number.isInteger(limit) || limit <= 0) return [];

  const entries = [...data.entries].sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const adjacency = new Map(entries.map((entry) => [entry.id, new Set<string>()]));

  for (const relation of data.relationships) {
    if (!byId.has(relation.source) || !byId.has(relation.target)) continue;
    adjacency.get(relation.source)?.add(relation.target);
    adjacency.get(relation.target)?.add(relation.source);
  }

  const suggestions: DiscoverySuggestion[] = [];
  for (let leftIndex = 0; leftIndex < entries.length; leftIndex += 1) {
    const source = entries[leftIndex]!;
    const sourceNeighbours = adjacency.get(source.id)!;
    const sourceTags = new Set(source.tags.map((tag) => tag.toLocaleLowerCase()));

    for (let rightIndex = leftIndex + 1; rightIndex < entries.length; rightIndex += 1) {
      const target = entries[rightIndex]!;
      if (sourceNeighbours.has(target.id)) continue;

      const sharedTags = target.tags
        .filter((tag) => sourceTags.has(tag.toLocaleLowerCase()))
        .filter((tag, index, all) => all.findIndex((candidate) => candidate.toLocaleLowerCase() === tag.toLocaleLowerCase()) === index)
        .sort((a, b) => a.localeCompare(b));
      const targetNeighbours = adjacency.get(target.id)!;
      const commonNeighbours = [...sourceNeighbours]
        .filter((id) => targetNeighbours.has(id) && byId.has(id))
        .sort();

      if (sharedTags.length === 0 && commonNeighbours.length === 0) continue;

      const score = sharedTags.length * 3 + commonNeighbours.length * 2;
      const signals = [
        sharedTags.length ? `share ${sharedTags.length} tag${sharedTags.length === 1 ? '' : 's'}` : '',
        commonNeighbours.length ? `share ${commonNeighbours.length} connected neighbour${commonNeighbours.length === 1 ? '' : 's'}` : '',
      ].filter(Boolean);
      suggestions.push({
        id: [source.id, target.id].join('::'),
        source,
        target,
        sharedTags,
        commonNeighbours,
        score,
        reason: `These entries ${signals.join(' and ')}. Review the context before connecting them.`,
      });
    }
  }

  return suggestions
    .sort((a, b) => b.score - a.score || a.source.title.localeCompare(b.source.title) || a.target.title.localeCompare(b.target.title))
    .slice(0, limit);
}
