import { useRef, useState } from 'react';
import { Download, FileUp } from 'lucide-react';
import type { AtlasData } from './model';
import { parseData } from './model';

type Props = { data: AtlasData; onImport: (data: AtlasData) => void };

export default function BackupControls({ data, onImport }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function exportBackup() {
    try {
      const payload = {
        format: 'ideaatlas-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `ideaatlas-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMessage('Backup exported. Keep the file somewhere safe.');
    } catch {
      setMessage('The backup could not be exported. Please try again.');
    }
  }

  async function importBackup(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const raw = await file.text();
      let candidate = raw;
      try {
        const wrapper: unknown = JSON.parse(raw);
        if (wrapper && typeof wrapper === 'object' && 'format' in wrapper && wrapper.format === 'ideaatlas-backup' && 'data' in wrapper) {
          candidate = JSON.stringify(wrapper.data);
        }
      } catch {
        // parseData below provides the single validation path and a useful error.
      }
      const restored = parseData(candidate);
      onImport(restored);
      setMessage(`Restored ${restored.entries.length} entries and ${restored.relationships.length} connections.`);
    } catch {
      setMessage('That file is not a valid IdeaAtlas backup. Your current atlas was left unchanged.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return <div className="backup-controls">
    <div className="backup-actions">
      <button type="button" className="secondary-button" onClick={exportBackup}><Download size={16}/>Export backup</button>
      <button type="button" className="secondary-button" disabled={busy} onClick={() => inputRef.current?.click()}><FileUp size={16}/>{busy ? 'Restoring…' : 'Import backup'}</button>
      <input ref={inputRef} type="file" accept="application/json,.json" hidden aria-label="Choose an IdeaAtlas backup file" onChange={event => void importBackup(event.target.files?.[0])}/>
    </div>
    {message && <p className="muted small" role="status">{message}</p>}
  </div>;
}
