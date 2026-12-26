import type { AtlasData, Entry, EvidenceReference } from './model';
import { parseData } from './model';

export const SHARE_MAX_URL_LENGTH = 32_000;
export const SHARE_HASH_PREFIX = '#atlas-share=v1.';
const SHARE_NAMESPACE_PREFIX = '#atlas-share=';
const BASE64_URL_PATTERN = /^[A-Za-z0-9\-_]+$/;

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

export function sanitizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }
  return parsed.toString();
}

function encodeUtf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, offset + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64UrlToUtf8(payload: string): string {
  if (!payload || !BASE64_URL_PATTERN.test(payload) || payload.length % 4 === 1) {
    throw new Error('Malformed IdeaAtlas share link payload.');
  }
  const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(paddingLength);

  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error('Malformed IdeaAtlas share link encoding.');
  }

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Share link payload is not valid UTF-8.');
  }
}

export function encodeAtlasShareHash(data: AtlasData): string {
  const validated = parseData(JSON.stringify(data));
  const canonicalJson = JSON.stringify(validated);
  const hash = `${SHARE_HASH_PREFIX}${encodeUtf8ToBase64Url(canonicalJson)}`;
  if (hash.length > SHARE_MAX_URL_LENGTH) {
    throw new Error(
      `This atlas is too large for a share link (${hash.length.toLocaleString('en-US')} characters exceeds the ${SHARE_MAX_URL_LENGTH.toLocaleString('en-US')} character limit). Export an HTML viewer or JSON backup instead.`,
    );
  }
  return hash;
}

export function decodeAtlasShareHash(hash: string): AtlasData | null {
  if (!hash.startsWith(SHARE_NAMESPACE_PREFIX)) {
    return null;
  }
  if (!hash.startsWith(SHARE_HASH_PREFIX)) {
    throw new Error('Unsupported IdeaAtlas share link version.');
  }
  if (hash.length > SHARE_MAX_URL_LENGTH) {
    throw new Error(
      `Share link exceeds the maximum supported length of ${SHARE_MAX_URL_LENGTH.toLocaleString('en-US')} characters.`,
    );
  }
  const payload = hash.slice(SHARE_HASH_PREFIX.length);
  const json = decodeBase64UrlToUtf8(payload);
  try {
    return parseData(json);
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Invalid atlas data.';
    throw new Error(`Invalid or tampered IdeaAtlas share link: ${reason}`);
  }
}

export function buildShareUrl(baseUrl: string, data: AtlasData): string {
  const hashIndex = baseUrl.indexOf('#');
  const cleanBase = hashIndex === -1 ? baseUrl : baseUrl.slice(0, hashIndex);
  const hash = encodeAtlasShareHash(data);
  const url = `${cleanBase}${hash}`;
  if (url.length > SHARE_MAX_URL_LENGTH) {
    throw new Error(
      `The generated share URL is too long (${url.length.toLocaleString('en-US')} characters exceeds the ${SHARE_MAX_URL_LENGTH.toLocaleString('en-US')} character limit). Export an HTML viewer or JSON backup instead.`,
    );
  }
  return url;
}

function renderEvidenceItem(reference: EvidenceReference): string {
  const safeType = escapeHtml(reference.type);
  const safeTitle = escapeHtml(reference.title);
  const safeUrl = sanitizeHttpUrl(reference.url);
  const linkMarkup = safeUrl
    ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${safeTitle}</a>`
    : `<span class="evidence-title">${safeTitle}</span>`;
  const noteMarkup = reference.note
    ? `<p class="evidence-note">${escapeHtml(reference.note)}</p>`
    : '';
  return `<li class="evidence-item">
          <div class="evidence-top">
            <span class="evidence-type ${safeType}">${safeType}</span>
            ${linkMarkup}
          </div>
          ${noteMarkup}
        </li>`;
}

function renderEntryCard(
  entry: Entry,
  anchorId: string,
  connected: Array<{ anchorId: string; entry: Entry }>,
): string {
  const typeClass = escapeHtml(entry.type.toLowerCase());
  const safeTitle = escapeHtml(entry.title);
  const safeType = escapeHtml(entry.type);
  const safeUpdated = escapeHtml(entry.updated);
  const demoBadge = entry.demo ? '<span class="demo-badge">DEMO</span>' : '';
  const tagsMarkup =
    entry.tags.length > 0
      ? `<ul class="tags" aria-label="Tags">${entry.tags
          .map((tag) => `<li>#${escapeHtml(tag)}</li>`)
          .join('')}</ul>`
      : '';
  const references = entry.references ?? [];
  const evidenceMarkup =
    references.length > 0
      ? `<section class="card-section" aria-label="Evidence links">
        <h3>Evidence <span>(${references.length})</span></h3>
        <ul class="evidence-list">
          ${references.map(renderEvidenceItem).join('\n          ')}
        </ul>
      </section>`
      : '';
  const connectionsMarkup =
    connected.length > 0
      ? `<section class="card-section" aria-label="Connections">
        <h3>Connections <span>(${connected.length})</span></h3>
        <ul class="connection-list">
          ${connected
            .map(
              (target) =>
                `<li><a href="#${target.anchorId}"><span class="dot ${escapeHtml(target.entry.type.toLowerCase())}" aria-hidden="true"></span>${escapeHtml(target.entry.title)}</a></li>`,
            )
            .join('\n          ')}
        </ul>
      </section>`
      : '';

  return `<article class="entry-card" id="${anchorId}">
      <div class="entry-top">
        <span class="type-badge ${typeClass}"><span class="dot ${typeClass}" aria-hidden="true"></span>${safeType}</span>
        ${demoBadge}
      </div>
      <h2>${safeTitle}</h2>
      <p class="entry-meta">Updated ${safeUpdated}</p>
      <div class="entry-content">${escapeHtml(entry.content)}</div>
      ${tagsMarkup}
      ${evidenceMarkup}
      ${connectionsMarkup}
    </article>`;
}

export function buildStandaloneHtmlViewer(data: AtlasData, title = 'IdeaAtlas Viewer'): string {
  const validated = parseData(JSON.stringify(data));
  const normalizedTitle = title.trim() || 'IdeaAtlas Viewer';
  const safeDocTitle = escapeHtml(normalizedTitle);

  const anchorById = new Map<string, string>();
  const entryById = new Map<string, Entry>();
  validated.entries.forEach((entry, index) => {
    anchorById.set(entry.id, `entry-${index}`);
    entryById.set(entry.id, entry);
  });

  const adjacency = new Map<string, string[]>();
  for (const relation of validated.relationships) {
    const fromList = adjacency.get(relation.source) ?? [];
    fromList.push(relation.target);
    adjacency.set(relation.source, fromList);

    const toList = adjacency.get(relation.target) ?? [];
    toList.push(relation.source);
    adjacency.set(relation.target, toList);
  }

  let ideaCount = 0;
  let discoveryCount = 0;
  let projectCount = 0;
  for (const entry of validated.entries) {
    if (entry.type === 'Idea') ideaCount += 1;
    else if (entry.type === 'Discovery') discoveryCount += 1;
    else if (entry.type === 'Project') projectCount += 1;
  }

  const cardsMarkup =
    validated.entries.length > 0
      ? validated.entries
          .map((entry, index) => {
            const anchorId = `entry-${index}`;
            const neighborIds = adjacency.get(entry.id) ?? [];
            const connected = neighborIds
              .map((neighborId) => {
                const neighbor = entryById.get(neighborId);
                const neighborAnchor = anchorById.get(neighborId);
                if (!neighbor || !neighborAnchor) return null;
                return { anchorId: neighborAnchor, entry: neighbor };
              })
              .filter((item): item is { anchorId: string; entry: Entry } => item !== null);
            return renderEntryCard(entry, anchorId, connected);
          })
          .join('\n    ')
      : '<div class="empty-state"><h2>No entries yet</h2><p>This exported atlas does not contain any entries.</p></div>';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'none'; script-src 'none'; form-action 'none'; base-uri 'none';" />
  <title>${safeDocTitle}</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0f131a;
      --card: #151b24;
      --surface: #1c2430;
      --border: #2a3444;
      --text: #eef3f8;
      --muted: #93a1b5;
      --mint: #76dccc;
      --violet: #a7a0f5;
      --amber: #ebbb7c;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    a { color: var(--mint); text-decoration: none; }
    a:hover { text-decoration: underline; }
    a:focus-visible { outline: 2px solid var(--mint); outline-offset: 2px; border-radius: 3px; }
    .container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 40px 24px 64px;
    }
    header {
      border-bottom: 1px solid var(--border);
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    .eyebrow {
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--mint);
      margin: 0 0 8px;
      font-weight: 600;
    }
    h1 {
      font-size: 30px;
      letter-spacing: -0.02em;
      margin: 0 0 10px;
      line-height: 1.2;
    }
    .summary {
      color: var(--muted);
      margin: 0;
      font-size: 13px;
    }
    .stats {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 16px;
    }
    .stat {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12px;
      color: var(--muted);
    }
    .stat strong { color: var(--text); margin-right: 4px; }
    .entries-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
      gap: 16px;
    }
    .entry-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      scroll-margin-top: 24px;
    }
    .entry-card:target {
      border-color: var(--mint);
      box-shadow: 0 0 0 2px rgba(118, 220, 204, 0.2);
    }
    .entry-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
      background: var(--mint);
    }
    .dot.discovery { background: var(--violet); }
    .dot.project { background: var(--amber); }
    .type-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 600;
      color: var(--mint);
      background: rgba(118, 220, 204, 0.12);
      padding: 3px 8px;
      border-radius: 5px;
    }
    .type-badge.discovery {
      color: var(--violet);
      background: rgba(167, 160, 245, 0.14);
    }
    .type-badge.project {
      color: var(--amber);
      background: rgba(235, 187, 124, 0.14);
    }
    .demo-badge {
      font-size: 10px;
      letter-spacing: 0.08em;
      color: var(--muted);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 2px 6px;
    }
    .entry-card h2 {
      font-size: 18px;
      margin: 0;
      line-height: 1.3;
      letter-spacing: -0.01em;
    }
    .entry-meta {
      margin: 0;
      font-size: 11px;
      color: var(--muted);
    }
    .entry-content {
      margin: 4px 0 0;
      color: #c8d2e0;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      font-size: 13px;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      list-style: none;
      padding: 0;
      margin: 4px 0 0;
    }
    .tags li {
      background: var(--surface);
      color: var(--muted);
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 4px;
    }
    .card-section {
      border-top: 1px solid var(--border);
      padding-top: 12px;
      margin-top: 6px;
    }
    .card-section h3 {
      margin: 0 0 8px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
    }
    .card-section h3 span {
      font-weight: 400;
    }
    .evidence-list,
    .connection-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 8px;
    }
    .evidence-item {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 9px 11px;
    }
    .evidence-top {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 12px;
      overflow-wrap: anywhere;
    }
    .evidence-title {
      color: var(--text);
      font-weight: 600;
    }
    .evidence-type {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 2px 6px;
      border-radius: 4px;
      color: var(--mint);
      background: rgba(118, 220, 204, 0.12);
    }
    .evidence-type.experiment {
      color: var(--violet);
      background: rgba(167, 160, 245, 0.14);
    }
    .evidence-type.counter-argument {
      color: var(--amber);
      background: rgba(235, 187, 124, 0.14);
    }
    .evidence-note {
      margin: 6px 0 0;
      font-size: 12px;
      color: var(--muted);
      overflow-wrap: anywhere;
    }
    .connection-list a {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12px;
      color: var(--text);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 9px;
      overflow-wrap: anywhere;
    }
    .connection-list a:hover {
      border-color: var(--mint);
      text-decoration: none;
    }
    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: 56px 24px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 10px;
      color: var(--muted);
    }
    .empty-state h2 {
      color: var(--text);
      margin: 0 0 8px;
    }
    footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 12px;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    @media print {
      :root { --bg: #fff; --card: #fff; --surface: #f4f6f8; --border: #d0d7de; --text: #111; --muted: #4a5568; }
      .entry-content { color: #222; }
      .entry-card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <p class="eyebrow">IdeaAtlas &middot; Read-only portable snapshot</p>
      <h1>${safeDocTitle}</h1>
      <p class="summary">Self-contained offline viewer. No scripts, trackers, or external resources are loaded.</p>
      <div class="stats" aria-label="Atlas summary">
        <span class="stat"><strong>${validated.entries.length}</strong>entries</span>
        <span class="stat"><strong>${validated.relationships.length}</strong>connections</span>
        <span class="stat"><strong>${ideaCount}</strong>ideas</span>
        <span class="stat"><strong>${discoveryCount}</strong>discoveries</span>
        <span class="stat"><strong>${projectCount}</strong>projects</span>
      </div>
    </header>
    <main class="entries-grid" aria-label="Atlas entries">
    ${cardsMarkup}
    </main>
    <footer>
      <span>Generated by IdeaAtlas</span>
      <span>Read-only local HTML export</span>
    </footer>
  </div>
</body>
</html>
`;
}
