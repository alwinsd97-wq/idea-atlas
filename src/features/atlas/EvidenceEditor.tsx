import { Plus, Trash2 } from 'lucide-react';
import type { EvidenceReference, EvidenceType } from './model';

const TYPES: EvidenceType[] = ['source', 'experiment', 'counter-argument'];

export default function EvidenceEditor({ value, onChange }: {
  value: EvidenceReference[];
  onChange: (next: EvidenceReference[]) => void;
}) {
  function patch(id: string, changes: Partial<EvidenceReference>) {
    onChange(value.map((item) => item.id === id ? { ...item, ...changes } : item));
  }
  function add() {
    if (value.length >= 50) return;
    onChange([...value, {
      id: globalThis.crypto?.randomUUID?.() ?? `evidence-${Date.now()}`,
      title: '', url: '', note: '', type: 'source',
    }]);
  }
  return (
    <section className="evidence-editor" aria-label="Evidence trails">
      <div className="evidence-heading">
        <div><b>Evidence trails</b><p className="muted small">Attach sources, experiments, or counter-arguments. Up to 50 per idea.</p></div>
        <button type="button" className="secondary-button" onClick={add} disabled={value.length >= 50}><Plus size={14}/>Add reference</button>
      </div>
      {value.map((item, index) => (
        <article className="evidence-edit-item" key={item.id}>
          <div className="evidence-edit-top"><b>Reference {index + 1}</b><button type="button" className="icon-button" aria-label={`Remove reference ${index + 1}`} onClick={() => onChange(value.filter((ref) => ref.id !== item.id))}><Trash2 size={14}/></button></div>
          <label className="field">Reference title<input required maxLength={160} value={item.title} onChange={(event) => patch(item.id, { title: event.target.value })} placeholder="Paper, article, experiment…"/></label>
          <label className="field">URL<input required type="url" maxLength={2048} value={item.url} onChange={(event) => patch(item.id, { url: event.target.value })} placeholder="https://example.com/reference"/></label>
          <label className="field">Reference type<select value={item.type} onChange={(event) => patch(item.id, { type: event.target.value as EvidenceType })}>{TYPES.map((type) => <option key={type} value={type}>{type === 'counter-argument' ? 'Counter-argument' : type[0]!.toUpperCase() + type.slice(1)}</option>)}</select></label>
          <label className="field">Why it matters<input maxLength={500} value={item.note} onChange={(event) => patch(item.id, { note: event.target.value })} placeholder="A short note about this evidence"/></label>
        </article>
      ))}
      {!value.length && <p className="muted small">No references yet. Add evidence when you want to support or challenge an idea.</p>}
    </section>
  );
}
