import { describe, expect, it } from "vitest";
import {
  getObservatoryStats,
  getReviewSuggestion,
  mapObservatoryEntries,
  pickObservatoryEntries,
  PREVIEW_LIMIT,
} from "./observatory";
import { demoData, type AtlasData } from "./model";

describe("Observatory", () => {
  it("counts local relationship degrees, references and unique tags without treating evidence as verified", () => {
    const data = demoData();
    const entry = data.entries[0]!;
    entry.references = [
      {
        id: "ref",
        title: "Example evidence",
        url: "https://example.com",
        note: "",
        type: "source",
      },
    ];
    entry.tags.push(entry.tags[0]!);
    const report = getObservatoryStats(data);
    expect(report.evidence.map((item) => item.id)).toEqual([entry.id]);
    expect(report.attached).toBe(1);
    expect(report.degree.get(entry.id)).toBe(
      data.relationships.filter((link) => link.source === entry.id || link.target === entry.id)
        .length,
    );
    expect(report.sortedTags.find(([tag]) => tag === entry.tags[0])?.[1]).toBe(
      data.entries.filter((item) => item.tags.includes(entry.tags[0]!)).length,
    );
  });
  it("applies evidence and unconnected lenses to the already filtered list", () => {
    const data = demoData();
    const isolated = {
      ...data.entries[0]!,
      id: "isolated",
      title: "Unknown field",
      demo: false,
      references: [
        {
          id: "ref",
          title: "Evidence",
          type: "experiment" as const,
          url: "https://example.com",
          note: "",
        },
      ],
    };
    data.entries.push(isolated);
    const stats = getObservatoryStats(data);
    expect(pickObservatoryEntries(data.entries, "unlinked", stats.degree).entries).toEqual([
      isolated,
    ]);
    expect(pickObservatoryEntries(data.entries, "evidence", stats.degree).entries).toEqual([
      isolated,
    ]);
    expect(
      pickObservatoryEntries(
        data.entries.filter((e) => e.id !== "isolated"),
        "evidence",
        stats.degree,
      ).total,
    ).toBe(0);
  });
  it("bounds large maps, chooses stable degree-ranked entries and puts each map point in the field", () => {
    const seed = demoData().entries[0]!;
    const data: AtlasData = {
      entries: Array.from({ length: 80 }, (_, i) => ({
        ...seed,
        id: String(i),
        title: `Entry ${String(i).padStart(2, "0")}`,
      })),
      relationships: [
        { source: "79", target: "78" },
        { source: "79", target: "77" },
      ],
    };
    const stats = getObservatoryStats(data);
    const selected = pickObservatoryEntries(data.entries, "all", stats.degree);
    expect(selected.total).toBe(80);
    expect(selected.entries).toHaveLength(PREVIEW_LIMIT);
    expect(selected.entries[0]?.id).toBe("79");
    const points = mapObservatoryEntries(selected.entries);
    expect(points.size).toBe(PREVIEW_LIMIT);
    expect(
      [...points.values()].every(
        (point) => point.x >= 0 && point.x <= 640 && point.y >= 0 && point.y <= 390,
      ),
    ).toBe(true);
    expect(mapObservatoryEntries(selected.entries)).toEqual(points);
    expect(pickObservatoryEntries([...data.entries].reverse(), "all", stats.degree)).toEqual(
      selected,
    );
  });
  it("handles an empty workspace", () => {
    const data = { entries: [], relationships: [] };
    const stats = getObservatoryStats(data);
    expect(stats.attached).toBe(0);
    expect(pickObservatoryEntries(data.entries, "all", stats.degree)).toEqual({
      entries: [],
      total: 0,
    });
    expect(mapObservatoryEntries([]).size).toBe(0);
  });
  it("never mistakes sample data for a personal review task", () => {
    const data = demoData();
    expect(getReviewSuggestion(data.entries, getObservatoryStats(data).degree)).toBeNull();
    const personal: AtlasData["entries"][number] = {
      ...data.entries[0]!,
      id: "personal",
      demo: false,
      references: [],
    };
    data.entries.push(personal);
    expect(getReviewSuggestion(data.entries, getObservatoryStats(data).degree)).toEqual({
      entry: personal,
      reason: "unlinked",
    });
    data.relationships.push({ source: "personal", target: data.entries[0]!.id });
    expect(getReviewSuggestion(data.entries, getObservatoryStats(data).degree)).toEqual({
      entry: personal,
      reason: "unreferenced",
    });
    personal.references = [
      {
        id: "ref",
        title: "Reference",
        url: "https://example.com",
        note: "",
        type: "source" as const,
      },
    ];
    expect(getReviewSuggestion(data.entries, getObservatoryStats(data).degree)).toBeNull();
  });
});
