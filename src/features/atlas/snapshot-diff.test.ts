import { describe, expect, it } from 'vitest';
import type { AtlasData, Entry } from './model';
import { compareAtlasSnapshots } from './snapshot-diff';

function entry(id: string): Entry {
  return { id, title: id.toUpperCase(), content: '', type: 'Idea', tags: [], demo: false, updated: '2026-12-26T00:00:00.000Z', references: [] };
}

function relationship(source: string, target: string, type?: string): AtlasData['relationships'][number] {
  return { source, target, ...(type ? { type } : {}) } as AtlasData['relationships'][number];
}

function atlas(relationships: AtlasData['relationships']): AtlasData {
  return { entries: [entry('a'), entry('b'), entry('c')], relationships };
}

describe('snapshot relationship comparison', () => {
  it('counts a semantic reclassification separately from added and removed links', () => {
    expect(compareAtlasSnapshots(atlas([relationship('a', 'b')]), atlas([relationship('b', 'a', 'supports')]))).toMatchObject({ addedEdges: 0, removedEdges: 0, modifiedEdges: 1 });
  });

  it('treats reversed endpoints and legacy untyped links as the same neutral relationship', () => {
    expect(compareAtlasSnapshots(atlas([relationship('a', 'b')]), atlas([relationship('b', 'a', 'related-to')])).modifiedEdges).toBe(0);
  });

  it('counts genuinely added and removed connections', () => {
    const diff = compareAtlasSnapshots(
      atlas([relationship('a', 'b'), relationship('b', 'c')]),
      atlas([relationship('a', 'b', 'supports'), relationship('a', 'c', 'cites')]),
    );
    expect(diff).toMatchObject({ addedEdges: 1, removedEdges: 1, modifiedEdges: 1 });
  });

  it('handles entry changes independently of relationship reclassification', () => {
    const oldAtlas = atlas([relationship('a', 'b', 'supports')]);
    const newer = { ...atlas([relationship('a', 'b', 'challenges')]), entries: [entry('a'), { ...entry('b'), title: 'Beta' }, entry('c'), entry('d')] };
    expect(compareAtlasSnapshots(oldAtlas, newer)).toMatchObject({ addedEntries: 1, removedEntries: 0, modifiedEntries: 1, modifiedEdges: 1 });
  });
});
