import type { AtlasData, Entry } from "./model";

export type ObservatoryLens = "all" | "evidence" | "unlinked";
export const PREVIEW_LIMIT = 36;

/** Summarise what is actually recorded. References do not imply that a claim is verified. */
export function getObservatoryStats(data: AtlasData) {
  const degree = new Map(data.entries.map((entry) => [entry.id, 0]));
  for (const link of data.relationships) {
    if (!degree.has(link.source) || !degree.has(link.target)) continue;
    degree.set(link.source, (degree.get(link.source) ?? 0) + 1);
    degree.set(link.target, (degree.get(link.target) ?? 0) + 1);
  }
  const tags = new Map<string, number>();
  for (const entry of data.entries) {
    for (const tag of new Set(entry.tags)) tags.set(tag, (tags.get(tag) ?? 0) + 1);
  }
  const evidence = data.entries.filter((entry) => (entry.references?.length ?? 0) > 0);
  const unlinked = data.entries.filter((entry) => degree.get(entry.id) === 0);
  const attached = data.entries.reduce(
    (total, entry) => total + (entry.references?.length ?? 0),
    0,
  );
  const sortedTags = [...tags].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  return { degree, evidence, unlinked, attached, sortedTags };
}

/** Route filters are applied before the local lens; preserve stable order and cap DOM nodes. */
export function pickObservatoryEntries(
  entries: readonly Entry[],
  lens: ObservatoryLens,
  degree: ReadonlyMap<string, number>,
) {
  const candidates = entries.filter(
    (entry) =>
      lens === "all" ||
      (lens === "evidence" ? (entry.references?.length ?? 0) > 0 : degree.get(entry.id) === 0),
  );
  const ordered = [...candidates].sort(
    (a, b) =>
      (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  );
  return { entries: ordered.slice(0, PREVIEW_LIMIT), total: candidates.length };
}

/** Deliberately schematic, not a statistical projection. Degree influences centrality. */
export function mapObservatoryEntries(entries: readonly Entry[]) {
  const result = new Map<string, { x: number; y: number }>();
  if (entries.length === 0) return result;
  result.set(entries[0]!.id, { x: 320, y: 195 });
  let index = 1;
  const rings = [6, 12, 17];
  const radii = [116, 196, 274];
  for (let ring = 0; ring < rings.length && index < entries.length; ring++) {
    const count = Math.min(rings[ring]!, entries.length - index);
    for (let slot = 0; slot < count; slot++) {
      const angle = -Math.PI / 2 + (slot / count) * Math.PI * 2 + ring * 0.24;
      const radius = radii[ring]!;
      result.set(entries[index++]!.id, {
        x: 320 + Math.cos(angle) * radius,
        y: 195 + Math.sin(angle) * radius * 0.61,
      });
    }
  }
  return result;
}

/** Suggest a concrete gap in personal work; demo entries are never presented as tasks. */
export function getReviewSuggestion(
  entries: readonly Entry[],
  degree: ReadonlyMap<string, number>,
) {
  const personal = entries.filter((entry) => !entry.demo);
  const unlinked = personal.find((entry) => (degree.get(entry.id) ?? 0) === 0);
  if (unlinked) return { entry: unlinked, reason: "unlinked" as const };
  const unreferenced = personal.find((entry) => !entry.references?.length);
  return unreferenced ? { entry: unreferenced, reason: "unreferenced" as const } : null;
}
