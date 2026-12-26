export const RELATIONSHIP_KINDS = [
  'related-to',
  'supports',
  'challenges',
  'extends',
  'cites',
] as const;

export type RelationshipKind = typeof RELATIONSHIP_KINDS[number];
export type RelationshipLike = { type?: unknown };
export type RelationshipPattern = 'solid' | 'dashed' | 'long-dash' | 'dotted';

export type RelationshipVisual = {
  type: RelationshipKind;
  label: string;
  color: string;
  pattern: RelationshipPattern;
  svgDasharray?: string;
  dashed: boolean;
  dashSize: number;
  gapSize: number;
  width2D: number;
  width3D: number;
};

const VISUALS: Record<RelationshipKind, RelationshipVisual> = {
  'related-to': { type: 'related-to', label: 'Related to', color: '#8295a8', pattern: 'solid', dashed: false, dashSize: 0.2, gapSize: 0.12, width2D: 1.15, width3D: 0.65 },
  supports: { type: 'supports', label: 'Supports', color: '#69d6b5', pattern: 'solid', dashed: false, dashSize: 0.2, gapSize: 0.12, width2D: 1.35, width3D: 0.8 },
  challenges: { type: 'challenges', label: 'Challenges', color: '#f08b83', pattern: 'dashed', svgDasharray: '5 4', dashed: true, dashSize: 0.2, gapSize: 0.13, width2D: 1.35, width3D: 0.8 },
  extends: { type: 'extends', label: 'Extends', color: '#b39cff', pattern: 'long-dash', svgDasharray: '9 4', dashed: true, dashSize: 0.38, gapSize: 0.16, width2D: 1.4, width3D: 0.82 },
  cites: { type: 'cites', label: 'Cites', color: '#e4b76a', pattern: 'dotted', svgDasharray: '1.5 4', dashed: true, dashSize: 0.055, gapSize: 0.14, width2D: 1.45, width3D: 0.82 },
};

const supportedKinds = new Set<string>(RELATIONSHIP_KINDS);

/** Unknown and legacy untyped links intentionally use the neutral related-to style. */
export function getRelationshipType(relationship: RelationshipLike): RelationshipKind {
  const candidate = relationship.type;
  return typeof candidate === 'string' && supportedKinds.has(candidate)
    ? candidate as RelationshipKind
    : 'related-to';
}

export function getRelationshipVisualStyle(relationship: RelationshipLike): RelationshipVisual {
  return VISUALS[getRelationshipType(relationship)];
}

/** Return only relationship kinds present in a graph, in a stable order. */
export function getRelationshipLegend(relationships: readonly RelationshipLike[]): RelationshipVisual[] {
  const present = new Set(relationships.map(getRelationshipType));
  return RELATIONSHIP_KINDS.filter((type) => present.has(type)).map((type) => VISUALS[type]);
}
