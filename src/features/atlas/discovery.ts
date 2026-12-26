import type { AtlasData, Entry } from './model';

export type ConnectionSuggestion = {
  entry: Entry;
  score: number;
  sharedTags: string[];
  commonNeighbors: Entry[];
};

export type BridgeInsight = {
  entry: Entry;
  score: number;
  degree: number;
  isExact: boolean;
};

const MAX_EXACT_BETWEENNESS_NODES = 400;

function buildGraph(data: AtlasData): {
  entriesById: Map<string, Entry>;
  adjacency: Map<string, Set<string>>;
} {
  const entriesById = new Map(data.entries.map((entry) => [entry.id, entry]));
  const adjacency = new Map(data.entries.map((entry) => [entry.id, new Set<string>()]));
  for (const relation of data.relationships) {
    if (relation.source === relation.target) continue;
    if (!entriesById.has(relation.source) || !entriesById.has(relation.target)) continue;
    adjacency.get(relation.source)!.add(relation.target);
    adjacency.get(relation.target)!.add(relation.source);
  }
  return { entriesById, adjacency };
}

function compareByTitleThenId(a: Entry, b: Entry): number {
  const titleOrder = a.title.localeCompare(b.title);
  return titleOrder !== 0 ? titleOrder : a.id.localeCompare(b.id);
}

/**
 * Rank unconnected entries that share tags or mutual neighbours with `entryId`.
 * Pure, deterministic, and local-only (no external APIs or embeddings).
 */
export function suggestConnections(
  data: AtlasData,
  entryId: string,
  limit = 5,
): ConnectionSuggestion[] {
  if (limit <= 0) return [];
  const { entriesById, adjacency } = buildGraph(data);
  const origin = entriesById.get(entryId);
  if (!origin) return [];

  const directNeighbors = adjacency.get(entryId) ?? new Set<string>();
  const originTags = new Set(origin.tags.map((tag) => tag.toLowerCase()));
  const suggestions: ConnectionSuggestion[] = [];

  for (const candidate of data.entries) {
    if (candidate.id === entryId || directNeighbors.has(candidate.id)) continue;

    const sharedTags = candidate.tags
      .filter((tag) => originTags.has(tag.toLowerCase()))
      .map((tag) => tag.toLowerCase());
    const uniqueSharedTags = [...new Set(sharedTags)].sort();

    const candidateNeighbors = adjacency.get(candidate.id) ?? new Set<string>();
    const commonNeighbors: Entry[] = [];
    for (const neighborId of directNeighbors) {
      if (candidateNeighbors.has(neighborId)) {
        const neighbor = entriesById.get(neighborId);
        if (neighbor) commonNeighbors.push(neighbor);
      }
    }
    commonNeighbors.sort(compareByTitleThenId);

    const score = uniqueSharedTags.length * 2 + commonNeighbors.length * 3;
    if (score > 0) {
      suggestions.push({ entry: candidate, score, sharedTags: uniqueSharedTags, commonNeighbors });
    }
  }

  return suggestions
    .sort((a, b) => b.score - a.score || compareByTitleThenId(a.entry, b.entry))
    .slice(0, limit);
}

/**
 * Find entries that sit on the most shortest paths between other ideas (bridge nodes).
 * Uses exact Brandes betweenness centrality up to 400 nodes, with a degree fallback above that.
 */
export function findBridgeNodes(data: AtlasData, limit = 5): BridgeInsight[] {
  if (limit <= 0 || data.entries.length === 0) return [];
  const { entriesById, adjacency } = buildGraph(data);
  const ids = data.entries.map((entry) => entry.id);

  if (ids.length > MAX_EXACT_BETWEENNESS_NODES) {
    return data.entries
      .map((entry) => {
        const degree = adjacency.get(entry.id)?.size ?? 0;
        return { entry, score: degree, degree, isExact: false };
      })
      .filter((item) => item.degree > 0)
      .sort((a, b) => b.score - a.score || compareByTitleThenId(a.entry, b.entry))
      .slice(0, limit);
  }

  const centrality = new Map(ids.map((id) => [id, 0]));

  for (const source of ids) {
    const stack: string[] = [];
    const predecessors = new Map<string, string[]>(ids.map((id) => [id, []]));
    const sigma = new Map<string, number>(ids.map((id) => [id, 0]));
    const distance = new Map<string, number>(ids.map((id) => [id, -1]));

    sigma.set(source, 1);
    distance.set(source, 0);
    const queue: string[] = [source];

    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const current = queue[cursor]!;
      stack.push(current);
      const currentDistance = distance.get(current)!;
      const currentSigma = sigma.get(current)!;

      for (const next of adjacency.get(current) ?? []) {
        if (distance.get(next)! < 0) {
          queue.push(next);
          distance.set(next, currentDistance + 1);
        }
        if (distance.get(next) === currentDistance + 1) {
          sigma.set(next, sigma.get(next)! + currentSigma);
          predecessors.get(next)!.push(current);
        }
      }
    }

    const delta = new Map<string, number>(ids.map((id) => [id, 0]));
    while (stack.length > 0) {
      const target = stack.pop()!;
      const targetSigma = sigma.get(target)!;
      if (targetSigma === 0) continue;
      for (const pred of predecessors.get(target)!) {
        const contribution = (sigma.get(pred)! / targetSigma) * (1 + delta.get(target)!);
        delta.set(pred, delta.get(pred)! + contribution);
      }
      if (target !== source) {
        centrality.set(target, centrality.get(target)! + delta.get(target)!);
      }
    }
  }

  return ids
    .map((id) => {
      const entry = entriesById.get(id)!;
      // Divide by 2 for undirected graphs so each pair is counted once.
      const rawScore = (centrality.get(id) ?? 0) / 2;
      const score = Math.round(rawScore * 10) / 10;
      return { entry, score, degree: adjacency.get(id)?.size ?? 0, isExact: true };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.degree - a.degree || compareByTitleThenId(a.entry, b.entry))
    .slice(0, limit);
}

/** Return entries with no valid connections so users can link orphan thoughts. */
export function findIsolatedEntries(data: AtlasData): Entry[] {
  const { adjacency } = buildGraph(data);
  return data.entries
    .filter((entry) => (adjacency.get(entry.id)?.size ?? 0) === 0)
    .sort(compareByTitleThenId);
}

/** Return the shortest undirected path of entries between `startId` and `targetId`. */
export function findShortestPath(data: AtlasData, startId: string, targetId: string): Entry[] {
  const { entriesById, adjacency } = buildGraph(data);
  const start = entriesById.get(startId);
  const target = entriesById.get(targetId);
  if (!start || !target) return [];
  if (startId === targetId) return [start];

  const visited = new Set<string>([startId]);
  const parent = new Map<string, string>();
  const queue: string[] = [startId];

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor]!;
    for (const next of adjacency.get(current) ?? []) {
      if (visited.has(next)) continue;
      visited.add(next);
      parent.set(next, current);
      if (next === targetId) {
        const path: Entry[] = [target];
        let step: string | undefined = current;
        while (step) {
          path.push(entriesById.get(step)!);
          step = parent.get(step);
        }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return [];
}

/** Build a short human-readable explanation for a suggested connection. */
export function formatSuggestionReason(suggestion: ConnectionSuggestion): string {
  const parts: string[] = [];
  if (suggestion.sharedTags.length > 0) {
    const preview = suggestion.sharedTags
      .slice(0, 2)
      .map((tag) => `#${tag}`)
      .join(', ');
    const noun = suggestion.sharedTags.length === 1 ? 'shared tag' : 'shared tags';
    parts.push(`${suggestion.sharedTags.length} ${noun} (${preview})`);
  }
  if (suggestion.commonNeighbors.length > 0) {
    const noun = suggestion.commonNeighbors.length === 1 ? 'mutual link' : 'mutual links';
    parts.push(`${suggestion.commonNeighbors.length} ${noun}`);
  }
  return parts.join(' · ');
}
