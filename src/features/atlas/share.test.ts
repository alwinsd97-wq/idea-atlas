import { describe, expect, it } from 'vitest';
import type { AtlasData } from './model';
import { demoData } from './model';
import {
  buildShareUrl,
  buildStandaloneHtmlViewer,
  decodeAtlasShareHash,
  encodeAtlasShareHash,
  escapeHtml,
  sanitizeHttpUrl,
  SHARE_HASH_PREFIX,
  SHARE_MAX_URL_LENGTH,
} from './share';

describe('share utilities', () => {
  it('round-trips AtlasData including UTF-8 and emoji without data loss', () => {
    const sample: AtlasData = {
      entries: [
        {
          id: 'utf8-1',
          title: '日本語 & Café Ideas 🚀',
          content: 'Exploring naïve résumé designs — with ✨ emojis and line\nbreaks.',
          type: 'Idea',
          tags: ['emoji-🌟', 'café'],
          demo: false,
          updated: '2026-12-26T10:00:00.000Z',
          references: [
            {
              id: 'ref-1',
              title: 'Unicode notes — 2026',
              url: 'https://example.com/unicode?q=caf%C3%A9',
              note: 'Tested with 日本語 text.',
              type: 'source',
            },
          ],
        },
        {
          id: 'utf8-2',
          title: 'Connected Discovery',
          content: 'Second node connected to the first.',
          type: 'Discovery',
          tags: ['links'],
          demo: false,
          updated: '2026-12-26T10:05:00.000Z',
          references: [],
        },
      ],
      relationships: [{ source: 'utf8-1', target: 'utf8-2', type: 'related-to' }],
    };

    const hash = encodeAtlasShareHash(sample);
    expect(hash.startsWith(SHARE_HASH_PREFIX)).toBe(true);
    expect(hash.length).toBeLessThanOrEqual(SHARE_MAX_URL_LENGTH);

    const decoded = decodeAtlasShareHash(hash);
    expect(decoded).toEqual(sample);
  });

  it('round-trips the demo atlas and builds a share URL replacing any existing hash', () => {
    const data = demoData();
    const url = buildShareUrl('https://ideaatlas.local/atlas?layout=2d#old-section', data);
    expect(url.startsWith(`https://ideaatlas.local/atlas?layout=2d${SHARE_HASH_PREFIX}`)).toBe(true);
    expect(url).not.toContain('#old-section');

    const parsed = new URL(url);
    expect(decodeAtlasShareHash(parsed.hash)).toEqual(data);
  });

  it('returns null for unrelated or empty hashes', () => {
    expect(decodeAtlasShareHash('')).toBeNull();
    expect(decodeAtlasShareHash('#overview')).toBeNull();
    expect(decodeAtlasShareHash('#atlas')).toBeNull();
  });

  it('throws on unsupported share link versions', () => {
    expect(() => decodeAtlasShareHash('#atlas-share=v2.abc')).toThrow(/version/i);
    expect(() => decodeAtlasShareHash('#atlas-share=legacy')).toThrow(/version/i);
  });

  it('throws on malformed or tampered payloads', () => {
    expect(() => decodeAtlasShareHash(`${SHARE_HASH_PREFIX}`)).toThrow();
    expect(() => decodeAtlasShareHash(`${SHARE_HASH_PREFIX}!!!not-base64!!!`)).toThrow();
    expect(() => decodeAtlasShareHash(`${SHARE_HASH_PREFIX}a`)).toThrow();

    // Valid base64url of invalid JSON
    const badJson = btoa('{not json').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(() => decodeAtlasShareHash(`${SHARE_HASH_PREFIX}${badJson}`)).toThrow();

    // Valid base64url of JSON failing parseData validation (dangling relationship)
    const tampered = btoa(
      JSON.stringify({
        entries: [],
        relationships: [{ source: 'ghost-a', target: 'ghost-b' }],
      }),
    )
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(() => decodeAtlasShareHash(`${SHARE_HASH_PREFIX}${tampered}`)).toThrow(/invalid|tampered/i);
  });

  it('throws when the encoded share hash exceeds SHARE_MAX_URL_LENGTH', () => {
    const oversized: AtlasData = {
      entries: [
        {
          id: 'big-1',
          title: 'Oversized entry',
          content: 'x'.repeat(SHARE_MAX_URL_LENGTH),
          type: 'Project',
          tags: ['large'],
          demo: false,
          updated: '2026-12-26T10:00:00.000Z',
          references: [],
        },
      ],
      relationships: [],
    };

    expect(() => encodeAtlasShareHash(oversized)).toThrow(/character limit/i);
    expect(() => buildShareUrl('https://ideaatlas.local/', oversized)).toThrow(/character limit/i);
  });

  it('escapes HTML special characters and rejects non-HTTP(S) URLs', () => {
    expect(escapeHtml(`<script>alert("x'y") & z</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&#39;y&quot;) &amp; z&lt;/script&gt;',
    );
    expect(sanitizeHttpUrl('https://example.com/path')).toBe('https://example.com/path');
    expect(sanitizeHttpUrl('http://example.com/path')).toBe('http://example.com/path');
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeHttpUrl('ftp://example.com/file')).toBeNull();
    expect(sanitizeHttpUrl('not a url')).toBeNull();
  });

  it('builds a self-contained HTML viewer that escapes XSS payloads and blocks javascript: URLs', () => {
    const xssData: AtlasData = {
      entries: [
        {
          id: 'xss-"><script>alert(1)</script>',
          title: '<script>alert("title")</script>',
          content: '<img src=x onerror="alert(2)"> & \'quotes\'',
          type: 'Idea',
          tags: ['<svg onload=alert(3)>'],
          demo: true,
          updated: '2026-12-26T10:00:00.000Z',
          references: [
            {
              id: 'safe-ref',
              title: 'Safe "quoted" <source>',
              url: 'https://example.com/paper?a=1&b=2',
              note: 'Note with <b>markup</b> & "quotes"',
              type: 'source',
            },
          ],
        },
        {
          id: 'entry-two',
          title: 'Second Entry',
          content: 'Connected node',
          type: 'Project',
          tags: ['safe'],
          demo: false,
          updated: '2026-12-26T10:10:00.000Z',
          references: [],
        },
      ],
      relationships: [{ source: 'xss-"><script>alert(1)</script>', target: 'entry-two' }],
    };

    const html = buildStandaloneHtmlViewer(xssData, 'My <script>Atlas</script>');

    // Complete document with strict CSP and no script tags or external CDNs
    expect(html).toContain('<!doctype html>');
    expect(html).toContain("script-src 'none'");
    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toContain('cdn.');
    expect(html).not.toContain('fonts.googleapis.com');

    // Escaped user content (no raw executable HTML)
    expect(html).not.toContain('<script>alert("title")</script>');
    expect(html).not.toContain('<script>Atlas</script>');
    expect(html).not.toContain('<img src=x onerror=');
    expect(html).not.toContain('<svg onload=alert(3)>');
    expect(html).toContain('&lt;script&gt;alert(&quot;title&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=&quot;alert(2)&quot;&gt;');
    expect(html).toContain('&lt;svg onload=alert(3)&gt;');
    expect(html).toContain('Safe &quot;quoted&quot; &lt;source&gt;');
    expect(html).toContain('https://example.com/paper?a=1&amp;b=2');

    // Safe internal anchor links instead of raw user id
    expect(html).toContain('id="entry-0"');
    expect(html).toContain('href="#entry-1"');
    expect(html).toContain('href="#entry-0"');

    // javascript: evidence URL is rejected at validation time
    const jsUrlData: AtlasData = {
      entries: [
        {
          id: 'bad-url',
          title: 'Bad URL',
          content: 'Has unsafe evidence URL',
          type: 'Idea',
          tags: [],
          demo: false,
          updated: '2026-12-26T10:00:00.000Z',
          references: [
            {
              id: 'r1',
              title: 'Malicious',
              url: 'javascript:alert(1)',
              note: '',
              type: 'source',
            },
          ],
        },
      ],
      relationships: [],
    };
    expect(() => buildStandaloneHtmlViewer(jsUrlData)).toThrow(/HTTP or HTTPS/i);
    expect(() => encodeAtlasShareHash(jsUrlData)).toThrow(/HTTP or HTTPS/i);
  });

  it('renders a clean empty state when the atlas has no entries', () => {
    const html = buildStandaloneHtmlViewer({ entries: [], relationships: [] }, 'Empty Atlas');
    expect(html).toContain('No entries yet');
    expect(html).toContain('<title>Empty Atlas</title>');
  });
});
