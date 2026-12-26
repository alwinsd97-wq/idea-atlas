import { describe, expect, it } from 'vitest';
import { RELATIONSHIP_TYPES } from './model';
import {
  getRelationshipLegend,
  getRelationshipType,
  getRelationshipVisualStyle,
} from './relationship-visuals';

describe('typed relationship visual language', () => {
  it('defines a unique visual treatment for every supported relationship kind', () => {
    const styles = RELATIONSHIP_TYPES.map((type) => getRelationshipVisualStyle({ type }));
    expect(styles.map((style) => style.type)).toEqual(RELATIONSHIP_TYPES);
    expect(new Set(styles.map((style) => style.color)).size).toBe(RELATIONSHIP_TYPES.length);
    expect(styles.find((style) => style.type === 'challenges')?.pattern).toBe('dashed');
    expect(styles.find((style) => style.type === 'extends')?.pattern).toBe('long-dash');
    expect(styles.find((style) => style.type === 'cites')?.pattern).toBe('dotted');
  });

  it('maps legacy, missing, and unsupported values to the neutral related-to style', () => {
    expect(getRelationshipType({})).toBe('related-to');
    expect(getRelationshipType({ type: undefined })).toBe('related-to');
    expect(getRelationshipType({ type: 'unknown-kind' })).toBe('related-to');
    expect(getRelationshipVisualStyle({}).color).toBe(getRelationshipVisualStyle({ type: 'related-to' }).color);
  });

  it('lists only present relationship kinds in a stable order without duplicates', () => {
    const legend = getRelationshipLegend([
      { type: 'cites' },
      { type: 'supports' },
      { type: 'cites' },
      {},
      { type: 'unknown-kind' },
    ]);
    expect(legend.map((style) => style.type)).toEqual(['related-to', 'supports', 'cites']);
  });
});
