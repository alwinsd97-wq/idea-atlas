import type { AtlasData } from './model';
import { getRelationshipType } from './relationship-visuals';

export type AtlasSnapshotDiff = {
  addedEntries: number;
  removedEntries: number;
  modifiedEntries: number;
  addedEdges: number;
  removedEdges: number;
  modifiedEdges: number;
};

function collectEdgeTypes(data: AtlasData): Map<string, string> {
  const edges = new Map<string, string>();
  for (const relationship of data.relationships) {
    if (relationship.source === relationship.target) continue;
    const [source, target] = [relationship.source, relationship.target].sort();
    edges.set(JSON.stringify([source, target]), getRelationshipType(relationship));
  }
  return edges;
}

/** Compare structural and semantic changes; retyped links are not counted as new/deleted. */
export function compareAtlasSnapshots(older: AtlasData, newer: AtlasData): AtlasSnapshotDiff {
  const oldEntries = new Map(older.entries.map((entry) => [entry.id, entry]));
  const newEntries = new Map(newer.entries.map((entry) => [entry.id, entry]));
  const addedEntries = [...newEntries.keys()].filter((id) => !oldEntries.has(id)).length;
  const removedEntries = [...oldEntries.keys()].filter((id) => !newEntries.has(id)).length;
  const modifiedEntries = [...newEntries.keys()].filter((id) =>
    oldEntries.has(id) && JSON.stringify(oldEntries.get(id)) !== JSON.stringify(newEntries.get(id)),
  ).length;

  const oldEdges = collectEdgeTypes(older);
  const newEdges = collectEdgeTypes(newer);
  const sharedEdgeKeys = [...oldEdges.keys()].filter((key) => newEdges.has(key));

  return {
    addedEntries,
    removedEntries,
    modifiedEntries,
    addedEdges: [...newEdges.keys()].filter((key) => !oldEdges.has(key)).length,
    removedEdges: [...oldEdges.keys()].filter((key) => !newEdges.has(key)).length,
    modifiedEdges: sharedEdgeKeys.filter((key) => oldEdges.get(key) !== newEdges.get(key)).length,
  };
}
