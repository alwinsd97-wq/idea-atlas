import { useEffect, useState } from 'react';
import { Clock3, RotateCcw, Save, Trash2 } from 'lucide-react';
import type { AtlasData } from './model';
import { parseData } from './model';

const STORAGE_KEY = 'ideaatlas.snapshots.v1';
type Snapshot = { id: string; name: string; createdAt: string; note: string; data: AtlasData };

function readSnapshots(): Snapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Snapshot => {
      if (!item || typeof item !== 'object') return false;
      const value = item as Record<string, unknown>;
      if (typeof value.id !== 'string' || typeof value.name !== 'string' ||
          typeof value.createdAt !== 'string' || typeof value.note !== 'string' || !('data' in value)) return false;
      try { parseData(JSON.stringify(value.data)); return true; } catch { return false; }
    }).slice(0, 20);
  } catch {
    return [];
  }
}

export default function SnapshotControls({ data, onRestore }: { data: AtlasData; onRestore: (data: AtlasData) => void }) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => { setSnapshots(readSnapshots()); }, []);

  function persist(next: Snapshot[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSnapshots(next);
      setMessage('');
      return true;
    } catch {
      setMessage('Snapshots could not be saved. Check available browser storage.');
      return false;
    }
  }

  function saveSnapshot() {
    const cleanName = name.trim();
    if (!cleanName) { setMessage('Give this snapshot a name first.'); return; }
    const snapshot: Snapshot = {
      id: globalThis.crypto?.randomUUID?.() ?? `snapshot-${Date.now()}`,
      name: cleanName.slice(0, 60),
      createdAt: new Date().toISOString(),
      note: note.trim().slice(0, 240),
      data: JSON.parse(JSON.stringify(data)) as AtlasData,
    };
    if (persist([snapshot, ...snapshots].slice(0, 20))) {
      setName('');
      setNote('');
      setMessage('Snapshot saved. Your current atlas has not changed.');
    }
  }

  function restore(snapshot: Snapshot) {
    try {
      onRestore(parseData(JSON.stringify(snapshot.data)));
      setMessage(`Restored “${snapshot.name}”.`);
    } catch {
      setMessage('This snapshot is invalid and was not restored.');
    }
  }

  return (
    <section className="snapshot-controls" aria-label="Atlas snapshots">
      <div className="snapshot-heading">
        <div><h3 className="settings-subheading">Atlas snapshots</h3><p className="muted small">Save named checkpoints before major changes. Up to 20 are kept in this browser.</p></div>
        <span className="snapshot-count">{snapshots.length}/20</span>
      </div>
      <label className="snapshot-field">Snapshot name<input value={name} maxLength={60} placeholder="e.g. Research map — December" onChange={(event) => setName(event.target.value)} /></label>
      <label className="snapshot-field">Note (optional)<input value={note} maxLength={240} placeholder="What changed or why this matters" onChange={(event) => setNote(event.target.value)} /></label>
      <button type="button" className="secondary-button" onClick={saveSnapshot}><Save size={15}/>Save current snapshot</button>
      {message && <p className="muted small" role="status">{message}</p>}
      {snapshots.length > 0 ? <div className="snapshot-list">{snapshots.map((snapshot) => (
        <article className="snapshot-item" key={snapshot.id}>
          <div className="snapshot-meta"><Clock3 size={13}/><time dateTime={snapshot.createdAt}>{new Date(snapshot.createdAt).toLocaleString()}</time></div>
          <b>{snapshot.name}</b>
          {snapshot.note && <p>{snapshot.note}</p>}
          <small>{snapshot.data.entries.length} entries · {snapshot.data.relationships.length} connections</small>
          <div className="snapshot-actions">
            <button type="button" className="secondary-button" onClick={() => restore(snapshot)}><RotateCcw size={13}/>Restore</button>
            <button type="button" className="icon-button" aria-label={`Delete snapshot ${snapshot.name}`} onClick={() => persist(snapshots.filter((item) => item.id !== snapshot.id))}><Trash2 size={14}/></button>
          </div>
        </article>
      ))}</div> : <p className="muted small">No snapshots yet. Save one to create your first checkpoint.</p>}
    </section>
  );
}
