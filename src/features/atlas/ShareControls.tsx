import { useEffect, useState } from 'react';
import { FileCode2, Link2, Upload } from 'lucide-react';
import type { AtlasData } from './model';
import {
  buildShareUrl,
  buildStandaloneHtmlViewer,
  decodeAtlasShareHash,
  SHARE_HASH_PREFIX,
} from './share';

type Props = {
  data: AtlasData;
  onImportShared?: ((data: AtlasData) => void) | undefined;
};

export default function ShareControls({ data, onImportShared }: Props) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasSharedHash, setHasSharedHash] = useState(false);

  useEffect(() => {
    const syncSharedHash = () => {
      setHasSharedHash(window.location.hash.startsWith(SHARE_HASH_PREFIX));
    };
    syncSharedHash();
    window.addEventListener('hashchange', syncSharedHash);
    return () => window.removeEventListener('hashchange', syncSharedHash);
  }, []);

  async function copyShareLink() {
    setBusy(true);
    setMessage('');
    try {
      const shareUrl = buildShareUrl(window.location.href, data);
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== 'function'
      ) {
        setMessage(
          'Clipboard access is unavailable in this browser. Export an HTML viewer instead.',
        );
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setMessage('Read-only share link copied to clipboard.');
    } catch (error) {
      if (error instanceof Error && error.message.includes('character limit')) {
        setMessage(error.message);
      } else {
        setMessage(
          'Could not copy the share link. Export an HTML viewer or JSON backup instead.',
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function exportHtmlViewer() {
    try {
      const html = buildStandaloneHtmlViewer(data);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `ideaatlas-viewer-${new Date().toISOString().slice(0, 10)}.html`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Portable HTML viewer exported. Open the file in any browser offline.');
    } catch {
      setMessage('The HTML viewer could not be exported. Please try again.');
    }
  }

  function importFromHash() {
    if (!onImportShared) return;
    setMessage('');
    try {
      const decoded = decodeAtlasShareHash(window.location.hash);
      if (!decoded) {
        setMessage('No IdeaAtlas share link was found in the current URL.');
        return;
      }
      onImportShared(decoded);
      setMessage(
        `Loaded ${decoded.entries.length} entries and ${decoded.relationships.length} connections from share link.`,
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'The share link is invalid.';
      setMessage(`${reason} Your current atlas was left unchanged.`);
    }
  }

  return (
    <div className="backup-controls share-controls">
      <div className="backup-actions share-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={busy}
          onClick={() => void copyShareLink()}
        >
          <Link2 size={16} aria-hidden="true" />
          {busy ? 'Copying…' : 'Copy share link'}
        </button>
        <button type="button" className="secondary-button" onClick={exportHtmlViewer}>
          <FileCode2 size={16} aria-hidden="true" />
          Export HTML viewer
        </button>
        {onImportShared && hasSharedHash && (
          <button type="button" className="secondary-button" onClick={importFromHash}>
            <Upload size={16} aria-hidden="true" />
            Import shared atlas
          </button>
        )}
      </div>
      {message && (
        <p className="muted small" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
