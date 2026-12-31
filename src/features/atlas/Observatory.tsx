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
  ArrowRight,
  BookOpen,
  Compass,
  Crosshair,
  FileText,
  GitBranch,
  Plus,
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
  getReviewSuggestion,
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
  { id: "all", name: "All entries" },
  { id: "evidence", name: "With references" },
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
  const personalCount = data.entries.length - demoCount;
  const suggestion = getReviewSuggestion(data.entries, stats.degree);
  return (
    <section className="observatory" aria-label="Knowledge map and workspace summary">
      <div className="observatory-map">
        <div className="obs-map-header">
          <span>
            <Compass size={18} /> Knowledge map
          </span>
          <span className="map-count">
            {shown.entries.length} of {shown.total} entries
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
          <div className="obs-render-modes" role="group" aria-label="Graph view">
            <button
              type="button"
              aria-pressed={renderMode === "map"}
              onClick={() => setRenderMode("map")}
            >
              <Map size={14} /> 2D map
            </button>
            <button
              type="button"
              aria-pressed={renderMode === "live"}
              onClick={() => setRenderMode("live")}
            >
              <Orbit size={14} /> 3D view
            </button>
          </div>
        </div>
        {renderMode === "live" ? (
          <div
            className="obs-live-viewport"
            ref={heroRef}
            aria-label="Interactive 3D knowledge graph preview"
          >
            <HeroGraphBoundary
              fallback={
                <div className="obs-live-error" role="status">
                  3D rendering is unavailable on this device.{" "}
                  <button type="button" onClick={() => setRenderMode("map")}>
                    Return to 2D map
                  </button>
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="graph-loading" role="status">
                    Loading 3D graph…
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
              <span>Drag to rotate · Scroll to zoom</span>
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
            viewBox={shown.entries.length > 19 ? "-12 -8 664 416" : "50 30 540 340"}
            role="group"
            aria-label="Interactive knowledge map preview"
          >
            <defs>
              <pattern id="obs-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r=".8" fill="currentColor" opacity=".12" />
              </pattern>
            </defs>
            <rect width="640" height="390" fill="url(#obs-grid)" />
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
                    strokeOpacity={activeNode ? 0.8 : 0.15}
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={radius}
                    fill={color}
                    stroke="#1b211e"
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
                {filtered.length === 0 || lens === "all"
                  ? "No matching entries."
                  : lens === "evidence"
                    ? "No matching entries have references."
                    : "All matching entries have at least one link."}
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
              Has references
            </span>
          </div>
          <Link to="/atlas" className="obs-enter-map">
            <Compass size={16} /> Open full map <ArrowRight size={15} />
          </Link>
        </div>
        {focus && (
          <div className="obs-focus" aria-live="polite">
            <Crosshair size={15} />
            <span>
              {active ? "Entry: " : "Most linked: "}
              {focus.title}
            </span>
            <small>
              {stats.degree.get(focus.id) ?? 0} links · {focus.references?.length ?? 0} references
            </small>
          </div>
        )}
        {renderMode === "map" && visibleRelationships.length > 0 && (
          <div className="obs-link-types" aria-label="Map relationship types">
            <span>Relationships</span>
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
            Open an entry on the map
            <select
              value=""
              aria-label="Open an entry on the map"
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
            <span className="bridge-heading">Entries that connect ideas</span>
            {bridges.map((item) => (
              <button
                key={item.entry.id}
                title={
                  item.isExact
                    ? "Often lies on shortest paths between entries"
                    : "Approximate ranking by link count"
                }
                onClick={() => onSelect(item.entry.id)}
              >
                <span className={`dot ${item.entry.type.toLowerCase()}`} />
                <span>{item.entry.title}</span>
                <small>
                  {item.degree} links{item.entry.demo ? " · Sample" : ""}
                </small>
              </button>
            ))}
          </div>
        )}
      </div>
      <aside className="obs-brief" aria-label="Workspace summary">
        <h2>Workspace summary</h2>
        <p className="obs-summary-note">Based on entries and links stored in this workspace.</p>
        <div className="obs-measure">
          <span>
            <GitBranch size={16} /> Relationships
          </span>
          <strong>{data.relationships.length}</strong>
          <small>
            {data.entries.length} total entries · {stats.unlinked.length} without links
          </small>
        </div>
        <div className="obs-measure">
          <span>
            <FileText size={16} /> Entries with references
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
          <small>{stats.attached} references attached; their accuracy is not verified</small>
        </div>
        <div className="obs-next">
          <span className="obs-next-heading">Suggested next step</span>
          {suggestion ? (
            <button type="button" onClick={() => onSelect(suggestion.entry.id)}>
              <BookOpen size={18} />
              <span>
                {suggestion.entry.title}
                <small>
                  {suggestion.reason === "unlinked" ? "Add a relationship" : "Attach a reference"}
                </small>
              </span>
              <ArrowRight size={15} />
            </button>
          ) : personalCount === 0 ? (
            <button type="button" onClick={onNew}>
              <Plus size={18} />
              <span>
                Add your first entry
                <small>
                  {demoCount
                    ? "The current map contains sample data."
                    : "Start with a note, idea or project."}
                </small>
              </span>
              <ArrowRight size={15} />
            </button>
          ) : (
            <p className="obs-next-empty">
              All your own entries have a link and a reference. Review any entry to keep it up to
              date.
            </p>
          )}
        </div>
        <div className="obs-privacy">
          <span className="online-dot" /> Stored in this browser
          {demoCount > 0 && (
            <span>
              · {demoCount} sample {demoCount === 1 ? "entry" : "entries"}
            </span>
          )}
        </div>
      </aside>
    </section>
  );
}
