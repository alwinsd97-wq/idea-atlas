export interface NodePosition3D { x: number; y: number; z: number }

/** Fast FNV-1a hash used to seed a stable position from an entry ID. */
export function hashStringToUint32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Small deterministic PRNG; returns values in [0, 1). */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entry coordinates depend only on its ID, never on visible-list order. */
export function computeEntryPosition3D(id: string, radius = 5): NodePosition3D {
  const random = createSeededRng(hashStringToUint32(`idea-atlas:node:${id}`));
  const theta = random() * Math.PI * 2;
  const yDirection = random() * 2 - 1;
  const radial = radius * (0.72 + random() * 0.48);
  const horizontal = Math.sqrt(1 - yDirection * yDirection);
  const jitter = 0.18;
  return {
    x: radial * horizontal * Math.cos(theta) + (random() - 0.5) * jitter,
    y: radial * yDirection + (random() - 0.5) * jitter,
    z: radial * horizontal * Math.sin(theta) + (random() - 0.5) * jitter,
  };
}

/** Builds an ID-keyed lookup map for graph rendering. */
export function buildPositionMap3D(entries: readonly { id: string }[]): Map<string, NodePosition3D> {
  return new Map(entries.map(entry => [entry.id, computeEntryPosition3D(entry.id)]));
}
