import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import { useMemo, useRef, useState } from 'react';
import { Vector3, type Group } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { TYPE_COLORS, type Entry, type Relationship } from './model';
import { buildPositionMap3D } from './layout3d';
import { computeGraphLayout2D, type GraphLayoutMode } from './layout2d';
import { getRelationshipLegend, getRelationshipVisualStyle } from './relationship-visuals';

type Props = {
  entries: Entry[];
  relationships: Relationship[];
  selected: string | null;
  onSelect: (id: string) => void;
  paused: boolean;
  reset: number;
  compact?: boolean;
  /** Render on demand when motion is paused in the lightweight hero. */
  demand?: boolean;
  layout: GraphLayoutMode;
};

function positions(entries: Entry[]) {
  return new Map(
    [...buildPositionMap3D(entries)].map(([id, point]) => [
      id,
      new Vector3(point.x, point.y, point.z),
    ] as const),
  );
}

function graphMetrics(entries: Entry[], relationships: Relationship[]) {
  const degree = new Map(entries.map((entry) => [entry.id, 0]));
  const adjacency = new Map(entries.map((entry) => [entry.id, new Set<string>()]));
  for (const relation of relationships) {
    if (!adjacency.has(relation.source) || !adjacency.has(relation.target)) continue;
    adjacency.get(relation.source)?.add(relation.target);
    adjacency.get(relation.target)?.add(relation.source);
    degree.set(relation.source, (degree.get(relation.source) ?? 0) + 1);
    degree.set(relation.target, (degree.get(relation.target) ?? 0) + 1);
  }
  return { degree, adjacency };
}

function Node({
  entry,
  position,
  selected,
  focused,
  connected,
  degree,
  onSelect,
}: {
  entry: Entry;
  position: Vector3;
  selected: boolean;
  focused: boolean;
  connected: boolean;
  degree: number;
  onSelect: () => void;
}) {
  const [hover, setHover] = useState(false);
  const color = TYPE_COLORS[entry.type];
  const radius = 0.105 + Math.min(degree, 6) * 0.012;
  const dimmed = focused && !selected && !connected;
  return (
    <group position={position}>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => {
          setHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[selected ? radius * 1.45 : hover ? radius * 1.2 : radius, 20, 20]} />
        <meshBasicMaterial color={color} transparent opacity={dimmed ? 0.2 : 1} />
      </mesh>
      <mesh>
        <sphereGeometry args={[selected ? radius * 3.1 : radius * 2.35, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={dimmed ? 0.015 : selected ? 0.2 : hover ? 0.12 : 0.045}
          depthWrite={false}
        />
      </mesh>
      {(selected || hover) && (
        <Html center position={[0, radius * 3.2, 0]} distanceFactor={13} zIndexRange={[10, 0]}>
          <button
            className={`node-label ${selected ? 'selected' : ''}`}
            onClick={onSelect}
            aria-label={`Open ${entry.title}`}
          >
            {entry.title}
          </button>
        </Html>
      )}
    </group>
  );
}

function Graph2D({ entries, relationships, selected, onSelect, layout }: Props) {
  const points = useMemo(
    () => computeGraphLayout2D(entries, relationships, selected, layout === 'radial' ? 'radial' : '2d'),
    [entries, relationships, selected, layout],
  );
  const { degree, adjacency } = useMemo(
    () => graphMetrics(entries, relationships),
    [entries, relationships],
  );
  const neighbours = selected ? adjacency.get(selected) : undefined;
  const showLabels = entries.length <= 20;

  return (
    <svg
      className="graph-2d-svg"
      viewBox="0 0 1000 700"
      role="group"
      aria-label={layout === 'radial' ? 'Radial knowledge graph' : 'Two-dimensional knowledge graph'}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <pattern id="atlas-grid" width="34" height="34" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#8ca3ad" opacity=".12" />
        </pattern>
      </defs>
      <rect width="1000" height="700" fill="url(#atlas-grid)" />
      {relationships.map((relation, index) => {
        const start = points.get(relation.source);
        const end = points.get(relation.target);
        if (!start || !end) return null;
        const connected = selected && (relation.source === selected || relation.target === selected);
        const visual = getRelationshipVisualStyle(relation);
        return (
          <line
            key={`${relation.source}-${relation.target}-${index}`}
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            stroke={visual.color}
            strokeDasharray={visual.svgDasharray}
            strokeWidth={connected ? 2.2 : visual.width2D}
            opacity={selected ? (connected ? 0.94 : 0.09) : 0.72}
          />
        );
      })}
      {entries.map((entry) => {
        const point = points.get(entry.id);
        if (!point) return null;
        const isSelected = selected === entry.id;
        const connected = Boolean(selected && neighbours?.has(entry.id));
        const dimmed = Boolean(selected && !isSelected && !connected);
        const radius = 8 + Math.min(degree.get(entry.id) ?? 0, 8) * 1.2;
        const label = entry.title.length > 26 ? `${entry.title.slice(0, 24)}…` : entry.title;
        return (
          <g
            key={entry.id}
            className={`graph-2d-node ${isSelected ? 'selected' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={`Open ${entry.title}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(entry.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(entry.id);
              }
            }}
          >
            <circle
              cx={point.x}
              cy={point.y}
              r={radius + (isSelected ? 9 : 5)}
              fill={TYPE_COLORS[entry.type]}
              opacity={dimmed ? 0.035 : isSelected ? 0.22 : 0.08}
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={radius + (isSelected ? 2 : 0)}
              fill={TYPE_COLORS[entry.type]}
              stroke={isSelected ? '#f0fff9' : '#14231f'}
              strokeWidth={isSelected ? 2.5 : 1.5}
              opacity={dimmed ? 0.25 : 1}
            />
            {(showLabels || isSelected || connected) && (
              <text
                x={point.x}
                y={point.y + radius + 19}
                textAnchor="middle"
                className="graph-2d-label"
                opacity={dimmed ? 0.28 : 0.95}
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
      {entries.length === 0 && (
        <text x="500" y="350" textAnchor="middle" className="graph-2d-empty">
          Add an idea to begin exploring your universe.
        </text>
      )}
    </svg>
  );
}

function Scene({
  entries,
  relationships,
  selected,
  onSelect,
  paused,
  reset,
  compact,
}: Props) {
  const group = useRef<Group>(null);
  const controls = useRef<OrbitControlsImpl>(null);
  const lastReset = useRef(reset);
  const points = useMemo(() => positions(entries), [entries]);
  const { degree, adjacency } = useMemo(
    () => graphMetrics(entries, relationships),
    [entries, relationships],
  );
  const lastSelected = useRef<string | null>(null);
  const destination = useRef<Vector3 | null>(null);

  useFrame(({ camera, gl, invalidate }, delta) => {
    gl.domElement.parentElement?.setAttribute('data-scene-ready', 'true');
    if (group.current && !paused && !selected) {
      group.current.rotation.y += Math.min(delta, 0.05) * 0.025;
    }
    if (reset !== lastReset.current) {
      lastReset.current = reset;
      destination.current = new Vector3(0, 0, compact ? 14 : 16);
      lastSelected.current = null;
      controls.current?.target.set(0, 0, 0);
      if (group.current) group.current.rotation.set(0, 0, 0);
    }
    if (selected !== lastSelected.current) {
      lastSelected.current = selected;
      const point = selected ? points.get(selected) : null;
      if (point && group.current) {
        const world = group.current.localToWorld(point.clone());
        controls.current?.target.copy(world);
        destination.current = world.clone().add(new Vector3(0, 0, 8));
      }
    }
    if (destination.current) {
      camera.position.lerp(destination.current, 1 - Math.exp(-delta * 4));
      if (camera.position.distanceTo(destination.current) < 0.02) destination.current = null;
      controls.current?.update();
      if (destination.current) invalidate();
    }
  });

  const neighbours = selected ? adjacency.get(selected) : undefined;
  return (
    <>
      <Stars radius={45} depth={25} count={compact ? 500 : 1000} factor={1.4} saturation={0} fade speed={paused ? 0 : 0.1} />
      <group ref={group}>
        {relationships.map((relation, index) => {
          const start = points.get(relation.source);
          const end = points.get(relation.target);
          if (!start || !end) return null;
          const connected = selected && (relation.source === selected || relation.target === selected);
          const visual = getRelationshipVisualStyle(relation);
          return (
            <Line
              key={`${relation.source}-${relation.target}-${index}`}
              points={[start, end]}
              color={visual.color}
              transparent
              opacity={selected ? (connected ? 0.92 : 0.045) : 0.58}
              lineWidth={connected ? 1.5 : visual.width3D}
              dashed={visual.dashed}
              dashSize={visual.dashSize}
              gapSize={visual.gapSize}
            />
          );
        })}
        {entries.map((entry) => (
          <Node
            key={entry.id}
            entry={entry}
            position={points.get(entry.id)!}
            selected={selected === entry.id}
            focused={Boolean(selected)}
            connected={Boolean(selected && neighbours?.has(entry.id))}
            degree={degree.get(entry.id) ?? 0}
            onSelect={() => onSelect(entry.id)}
          />
        ))}
      </group>
      <OrbitControls
        ref={controls}
        enableDamping
        dampingFactor={0.07}
        minDistance={3}
        maxDistance={32}
        zoomSpeed={0.45}
        rotateSpeed={0.5}
        enablePan
        zoomToCursor
        makeDefault
      />
    </>
  );
}


function RelationshipLegend({ entries, relationships }: Pick<Props, 'entries' | 'relationships'>) {
  const visibleIds = new Set(entries.map((entry) => entry.id));
  const visibleRelationships = relationships.filter(
    (relationship) => visibleIds.has(relationship.source) && visibleIds.has(relationship.target),
  );
  const styles = getRelationshipLegend(visibleRelationships);
  if (styles.length === 0) return null;

  return (
    <div className="relationship-legend" role="group" aria-label="Relationship type legend">
      <span className="relationship-legend-title">LINK TYPES</span>
      {styles.map((style) => (
        <span className="relationship-legend-item" key={style.type} style={{ color: style.color }}>
          <span className={`relationship-legend-swatch pattern-${style.pattern}`} aria-hidden="true" />
          <span>{style.label}</span>
        </span>
      ))}
    </div>
  );
}

export default function Graph(props: Props) {
  if (props.layout !== '3d') {
    return (
      <div className="graph-canvas graph-canvas-2d" data-testid="knowledge-graph">
        <Graph2D {...props} />
        <RelationshipLegend entries={props.entries} relationships={props.relationships} />
      </div>
    );
  }

  return (
    <div className="graph-canvas" data-testid="knowledge-graph">
      <Canvas
        frameloop={props.demand && props.paused ? 'demand' : 'always'}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, props.compact ? 14 : 16], fov: 43, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true }}
        fallback={<div className="graph-fallback">3D is not supported here. Explore all connections in the entry list.</div>}
      >
        <Scene {...props} />
      </Canvas>
      <RelationshipLegend entries={props.entries} relationships={props.relationships} />
    </div>
  );
}
