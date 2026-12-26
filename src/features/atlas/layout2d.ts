import { hashStringToUint32 } from './layout3d';
import type { Entry, Relationship } from './model';

export type GraphLayout2D = '2d' | 'radial';
export type GraphLayoutMode = '3d' | GraphLayout2D;
export type NodePosition2D = { x: number; y: number };

const TAU = Math.PI * 2;
const HASH_SCALE = 0x1_0000_0000;

function stableOrder(entries: readonly Entry[]): Entry[] {
  return [...entries].sort((a, b) =>
    hashStringToUint32(`idea-atlas:layout:${a.id}`) -
    hashStringToUint32(`idea-atlas:layout:${b.id}`),
  );
}

function placeRing(
  entries: readonly Entry[],
  center: NodePosition2D,
  radiusX: number,
  radiusY: number,
  output: Map<string, NodePosition2D>,
  offset = -Math.PI / 2,
): void {
  entries.forEach((entry, index) => {
    const angle = offset + (TAU * index) / Math.max(entries.length, 1);
    output.set(entry.id, {
      x: center.x + Math.cos(angle) * radiusX,
      y: center.y + Math.sin(angle) * radiusY,
    });
  });
}

/** Deterministic 2D positions; radial mode centres the selected entry. */
export function computeGraphLayout2D(
  entries: readonly Entry[],
  relationships: readonly Relationship[],
  selected: string | null,
  layout: GraphLayout2D,
  width = 1000,
  height = 700,
): Map<string, NodePosition2D> {
  const center = { x: width / 2, y: height / 2 };
  const positions = new Map<string, NodePosition2D>();
  if (entries.length === 0) return positions;

  const ids = new Set(entries.map((entry) => entry.id));
  const adjacency = new Map(entries.map((entry) => [entry.id, new Set<string>()]));
  for (const relation of relationships) {
    if (!ids.has(relation.source) || !ids.has(relation.target)) continue;
    adjacency.get(relation.source)?.add(relation.target);
    adjacency.get(relation.target)?.add(relation.source);
  }

  const ordered = stableOrder(entries);
  if (layout === 'radial' && selected && ids.has(selected)) {
    const neighbours = ordered.filter((entry) => entry.id !== selected && adjacency.get(selected)?.has(entry.id));
    const neighbourIds = new Set(neighbours.map((entry) => entry.id));
    const remaining = ordered.filter((entry) => entry.id !== selected && !neighbourIds.has(entry.id));
    positions.set(selected, center);
    const scale = Math.min(width, height);
    placeRing(neighbours, center, scale * 0.235, scale * 0.235, positions);
    placeRing(remaining, center, scale * 0.405, scale * 0.405, positions, -Math.PI / 2 + 0.12);
    return positions;
  }

  for (const entry of ordered) {
    const angleSeed = hashStringToUint32(`idea-atlas:flat-angle:${entry.id}`) / HASH_SCALE;
    const radiusSeed = hashStringToUint32(`idea-atlas:flat-radius:${entry.id}`) / HASH_SCALE;
    const angle = angleSeed * TAU;
    const radius = 0.24 + radiusSeed * 0.16;
    positions.set(entry.id, {
      x: center.x + Math.cos(angle) * width * radius,
      y: center.y + Math.sin(angle) * height * radius,
    });
  }
  return positions;
}
