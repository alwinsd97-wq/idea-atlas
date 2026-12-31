import {
  Component,
  lazy,
  Suspense,
  useMemo,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Compass,
  Crosshair,
  FileText,
  GitBranch,
  Plus,
  Radar,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Map,
} from "lucide-react";
import { TYPE_COLORS, type AtlasData, type Entry } from "./model";
import { findBridgeNodes } from "./discovery";
import { getRelationshipLegend, getRelationshipVisualStyle } from "./relationship-visuals";
import {
  getObservatoryStats,
  mapObservatoryEntries,
  pickObservatoryEntries,
  type ObservatoryLens,
} from "./observatory";

const LiveGraph = lazy(() => import("./Graph"));

class HeroGraphBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const lenses = [
  { id: "all", name: "All signals" },
  { id: "evidence", name: "With evidence" },
  { id: "unlinked", name: "Unconnected" },
] as const;
const shortTitle = (title: string) => (title.length > 24 ? title.slice(0, 22) + "…" : title);

export default function Observatory({
  data,
  filtered,
  selected,
  onSelect,
  onNew,
}: {
  data: AtlasData;
  filtered: Entry[];
  selected: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const [lens, setLens] = useState<ObservatoryLens>("all");
  const [hovered, setHovered] = useState<string | null>(null);
  const [renderMode, setRenderMode] = useState<"map" | "live">("map");
  const [orbitMotion, setOrbitMotion] = useState(false);
  const [cameraReset, setCameraReset] = useState(0);
  const [liveVisible, setLiveVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!heroRef.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setLiveVisible(entry?.isIntersecting ?? false),
      { threshold: 0.02 },
    );
    observer.observe(heroRef.current);
    return () => observer.disconnect();
  }, [renderMode]);
  const stats = useMemo(() => getObservatoryStats(data), [data]);
  const shown = useMemo(
    () => pickObservatoryEntries(filtered, lens, stats.degree),
    [filtered, lens, stats],
  );
  const points = useMemo(() => mapObservatoryEntries(shown.entries), [shown.entries]);
  const visibleRelationships = useMemo(
    () => data.relationships.filter((link) => points.has(link.source) && points.has(link.target)),
    [data.relationships, points],
  );
  const active =
    shown.entries.find((e) => e.id === hovered) ?? shown.entries.find((e) => e.id === selected);
  const focus = active ?? shown.entries[0];
  const bridges = useMemo(() => findBridgeNodes(data, 3), [data]);
  const demoCount = data.entries.filter((e) => e.demo).length;
  const next =
    stats.unlinked[0] ?? data.entries.find((e) => !e.references?.length) ?? data.entries[0];
  const nextIsUnlinked = Boolean(next && stats.degree.get(next.id) === 0);
  return (
    <section className="observatory" aria-label="Atlas observatory">
      <div className="observatory-map">
        <div className="obs-map-header">
          <span>
            <Radar size={17} /> CONSTELLATION FIELD
          </span>
          <span className="mono">
            {shown.entries.length} / {shown.total} visible
          </span>
        </div>
        <div className="obs-toolbar">
          <div className="obs-lenses" role="group" aria-label="Map lens">
            {lenses.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={lens === item.id}
                onClick={() => {
                  setLens(item.id);
                  setHovered(null);
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
          <div className="obs-render-modes" role="group" aria-label="Hero rendering mode">
            <button
              type="button"
              aria-pressed={renderMode === "map"}
              onClick={() => setRenderMode("map")}
            >
              <Map size={14} /> Chart
            </button>
            <button
              type="button"
              aria-pressed={renderMode === "live"}
              onClick={() => setRenderMode("live")}
            >
              <Orbit size={14} /> Live 3D
            </button>
          </div>
        </div>
        {renderMode === "live" ? (
          <div className="obs-live-viewport" ref={heroRef} aria-label="Live WebGL constellation">
            <HeroGraphBoundary
              fallback={
                <div className="obs-live-error" role="status">
                  WebGL could not start on this device.{" "}
                  <button type="button" onClick={() => setRenderMode("map")}>
                    Return to chart
                  </button>
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="graph-loading" role="status">
                    Loading live constellation…
                  </div>
                }
              >
                <LiveGraph
                  entries={shown.entries}
                  relationships={visibleRelationships}
                  selected={selected}
                  onSelect={onSelect}
                  paused={reducedMotion || !liveVisible || !orbitMotion}
                  reset={cameraReset}
                  compact
                  layout="3d"
                  demand
                />
              </Suspense>
            </HeroGraphBoundary>
            <div className="obs-live-controls">
              <span>
                <span className="online-dot" /> WEBGL / 3D
              </span>
              <button
                type="button"
                disabled={reducedMotion}
                aria-label={orbitMotion ? "Pause hero orbit" : "Play hero orbit"}
                onClick={() => setOrbitMotion(!orbitMotion)}
              >
                {orbitMotion ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <button
                type="button"
                aria-label="Reset hero camera"
                onClick={() => setCameraReset(cameraReset + 1)}
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
        ) : (
          <svg
            className="obs-chart"
            viewBox="0 0 640 390"
            role="group"
            aria-label="Interactive constellation preview"
          >
            <defs>
              <pattern id="obs-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  stroke="#9eafc7"
                  strokeOpacity=".09"
                  fill="none"
                  strokeWidth=".8"
                />
              </pattern>
              <radialGradient id="obs-halo">
                <stop stopColor="#6b8be3" stopOpacity=".21" />
                <stop offset="1" stopColor="#6b8be3" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="640" height="390" fill="url(#obs-grid)" />
            <ellipse cx="320" cy="195" rx="310" ry="195" fill="url(#obs-halo)" />
            {[116, 196, 274].map((r) => (
              <ellipse key={r} cx="320" cy="195" rx={r} ry={r * 0.61} className="obs-orbit" />
            ))}
            <path d="M 320 16 V 375 M 28 195 H 612" className="obs-axis" />
            <g className="obs-coordinate">
              <text x="24" y="25">
                N / 00
              </text>
              <text x="616" y="369" textAnchor="end">
                LOCAL MAP / 01
              </text>
            </g>
            {visibleRelationships.map((link, i) => {
              const a = points.get(link.source),
                b = points.get(link.target);
              if (!a || !b) return null;
              const visual = getRelationshipVisualStyle(link);
              const emphasized = active && (active.id === link.source || active.id === link.target);
              return (
                <line
                  key={`${link.source}:${link.target}:${i}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={visual.color}
                  strokeDasharray={visual.svgDasharray}
                  strokeOpacity={active ? (emphasized ? 0.95 : 0.15) : 0.48}
                  strokeWidth={emphasized ? 2.2 : 1.1}
                />
              );
            })}
            {shown.entries.map((entry, index) => {
              const point = points.get(entry.id)!;
              const color = TYPE_COLORS[entry.type];
              const activeNode = active?.id === entry.id;
              const isSelected = selected === entry.id;
              const radius =
                index === 0 ? 10 : 5.8 + Math.min(stats.degree.get(entry.id) ?? 0, 5) * 0.7;
              return (
                <g
                  key={entry.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${entry.title}`}
                  aria-pressed={isSelected}
                  className="obs-node"
                  onClick={() => onSelect(entry.id)}
                  onMouseEnter={() => setHovered(entry.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(entry.id)}
                  onBlur={() => setHovered(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(entry.id);
                    }
                  }}
                >
                  <title>
                    {entry.title} · {entry.type}
                  </title>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={Math.max(17, radius + 7)}
                    fill="transparent"
                    className="obs-hit"
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={radius + 6}
                    fill="none"
                    stroke={color}
                    strokeOpacity={activeNode || index === 0 ? 0.8 : 0.26}
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={radius}
                    fill={color}
                    stroke="#0b1020"
                    strokeWidth="2"
                  />
                  {(activeNode || index === 0 || shown.entries.length <= 12) && (
                    <text
                      x={point.x}
                      y={point.y + radius + 19}
                      textAnchor="middle"
                      className="obs-node-label"
                    >
                      {shortTitle(entry.title)}
                    </text>
                  )}
                  {(entry.references?.length ?? 0) > 0 && (
                    <circle cx={point.x + radius} cy={point.y - radius} r="3" fill="#e8efff" />
                  )}
                </g>
              );
            })}
            {!shown.entries.length && (
              <text x="320" y="202" textAnchor="middle" className="obs-empty">
                {lens === "all"
                  ? "No matching entries in this field."
                  : lens === "evidence"
                    ? "No visible entries have references yet."
                    : "All visible entries have at least one link."}
              </text>
            )}
          </svg>
        )}
        <div className="obs-map-footer">
          <div className="obs-legend">
            <span>
              <i style={{ background: TYPE_COLORS.Idea }} />
              Idea
            </span>
            <span>
              <i style={{ background: TYPE_COLORS.Discovery }} />
              Discovery
            </span>
            <span>
              <i style={{ background: TYPE_COLORS.Project }} />
              Project
            </span>
            <span>
              <i className="reference-marker" />
              Reference
            </span>
          </div>
          <Link to="/atlas" className="obs-enter-map">
            <Compass size={16} /> Enter full atlas <ArrowRight size={15} />
          </Link>
        </div>
        {focus && (
          <div className="obs-focus" aria-live="polite">
            <Crosshair size={15} />
            <span>{focus.title}</span>
            <small>
              {stats.degree.get(focus.id) ?? 0} links · {focus.references?.length ?? 0} refs
            </small>
          </div>
        )}
        {visibleRelationships.length > 0 && (
          <div className="obs-link-types" aria-label="Map relationship types">
            <span>LINK TYPES</span>
            {getRelationshipLegend(visibleRelationships).map((style) => (
              <span key={style.type} style={{ color: style.color }}>
                <i className={`relationship-legend-swatch pattern-${style.pattern}`} />
                {style.label}
              </span>
            ))}
          </div>
        )}
        {shown.entries.length > 0 && (
          <label className={`obs-picker ${renderMode === "live" ? "obs-picker-live" : ""}`}>
            Inspect a plotted entry
            <select
              value=""
              aria-label="Inspect a plotted entry"
              onChange={(e) => {
                if (e.target.value) onSelect(e.target.value);
              }}
            >
              <option value="">Choose an entry</option>
              {shown.entries.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {bridges.length > 0 && (
          <div className="obs-bridges" aria-label="Bridge ideas">
            <span className="eyebrow mono">BRIDGE IDEAS</span>
            {bridges.map((item) => (
              <button key={item.entry.id} onClick={() => onSelect(item.entry.id)}>
                <span className={`dot ${item.entry.type.toLowerCase()}`} />
                <span>{item.entry.title}</span>
                <small>{item.degree} links</small>
              </button>
            ))}
          </div>
        )}
      </div>
      <aside className="obs-brief" aria-label="Field report">
        <div className="obs-report-title">
          <span className="eyebrow mono">FIELD REPORT / 01</span>
          <ArrowDownRight size={19} />
        </div>
        <h2>
          What your atlas
          <br />
          reveals.
        </h2>
        <div className="obs-measure">
          <span>
            <GitBranch size={16} /> Connected thinking
          </span>
          <strong>{data.relationships.length.toString().padStart(2, "0")}</strong>
          <small>
            {data.entries.length} recorded entries · {stats.unlinked.length} unconnected
          </small>
        </div>
        <div className="obs-measure">
          <span>
            <FileText size={16} /> Evidence coverage
          </span>
          <strong>
            {stats.evidence.length}
            <em> / {data.entries.length}</em>
          </strong>
          <div
            className="obs-bar"
            role="meter"
            aria-label="Entries with references"
            aria-valuemin={0}
            aria-valuemax={Math.max(1, data.entries.length)}
            aria-valuenow={stats.evidence.length}
          >
            <i
              style={{
                width: `${data.entries.length ? (stats.evidence.length / data.entries.length) * 100 : 0}%`,
              }}
            />
          </div>
          <small>{stats.attached} attached references · not verified claims</small>
        </div>
        <div className="obs-next">
          <span className="eyebrow mono">NEXT EXPLORATION</span>
          {next ? (
            <>
              <button type="button" onClick={() => onSelect(next.id)}>
                <BookOpen size={18} />
                <span>
                  {next.title}
                  <small>
                    {nextIsUnlinked
                      ? "No connections yet"
                      : !next.references?.length
                        ? "Add a source or counter-argument"
                        : "Revisit this entry"}
                  </small>
                </span>
                <ArrowRight size={15} />
              </button>
            </>
          ) : (
            <button onClick={onNew}>
              <Plus size={18} />
              <span>Capture your first entry</span>
              <ArrowRight size={15} />
            </button>
          )}
        </div>
        <div className="obs-privacy">
          <span className="online-dot" /> LOCAL DATA{" "}
          {demoCount > 0 && <span>· {demoCount} demo entries</span>}
        </div>
      </aside>
    </section>
  );
}
