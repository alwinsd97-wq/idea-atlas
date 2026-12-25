import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import { useMemo, useRef, useState } from 'react';
import { Vector3, type Group } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { TYPE_COLORS, type Entry, type Relationship } from './model';
import { buildPositionMap3D } from './layout3d';

type Props = {
  entries: Entry[];
  relationships: Relationship[];
  selected: string | null;
  onSelect: (id: string) => void;
  paused: boolean;
  reset: number;
  compact?: boolean;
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

  useFrame(({ camera, gl }, delta) => {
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
          return (
            <Line
              key={`${relation.source}-${relation.target}-${index}`}
              points={[start, end]}
              color={connected ? '#76dccc' : '#536477'}
              transparent
              opacity={selected ? (connected ? 0.82 : 0.045) : 0.22}
              lineWidth={connected ? 1.25 : 0.65}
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

export default function Graph(props: Props) {
  return (
    <div className="graph-canvas" data-testid="knowledge-graph">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, props.compact ? 14 : 16], fov: 43, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true }}
        fallback={<div className="graph-fallback">3D is not supported here. Explore all connections in the entry list.</div>}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
