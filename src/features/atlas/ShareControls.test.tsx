import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoData } from './model';
import { encodeAtlasShareHash, SHARE_MAX_URL_LENGTH } from './share';
import ShareControls from './ShareControls';

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('ShareControls', () => {
  it('copies a read-only share link to the clipboard', async () => {
    const data = demoData();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<ShareControls data={data} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy share link' }));

    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const copiedUrl = writeText.mock.calls[0]?.[0] as string;
    expect(copiedUrl).toContain(encodeAtlasShareHash(data));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Read-only share link copied to clipboard.',
    );
  });

  it('shows a graceful fallback message when clipboard access is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });

    render(<ShareControls data={demoData()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy share link' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Clipboard access is unavailable in this browser. Export an HTML viewer instead.',
    );
  });

  it('shows a clear message when the atlas exceeds the share URL size limit', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const oversized = {
      entries: [
        {
          id: 'huge',
          title: 'Too large',
          content: 'a'.repeat(SHARE_MAX_URL_LENGTH),
          type: 'Idea' as const,
          tags: [],
          demo: false,
          updated: '2026-12-26T10:00:00.000Z',
          references: [],
        },
      ],
      relationships: [],
    };

    render(<ShareControls data={oversized} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy share link' }));

    expect(await screen.findByRole('status')).toHaveTextContent(/character limit/i);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('exports a standalone HTML viewer file and schedules URL revocation', async () => {
    vi.useFakeTimers();
    try {
      const createObjectURL = vi.fn(() => 'blob:idea-atlas-viewer');
      const revokeObjectURL = vi.fn();
      let downloadedFilename = '';
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        downloadedFilename = this.download;
      });
      Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
      Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

      render(<ShareControls data={demoData()} />);
      fireEvent.click(screen.getByRole('button', { name: 'Export HTML viewer' }));

      expect(createObjectURL).toHaveBeenCalledOnce();
      expect(click).toHaveBeenCalledOnce();
      expect(downloadedFilename).toMatch(/^ideaatlas-viewer-\d{4}-\d{2}-\d{2}\.html$/);
      expect(screen.getByRole('status')).toHaveTextContent(
        'Portable HTML viewer exported. Open the file in any browser offline.',
      );

      expect(revokeObjectURL).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1000);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:idea-atlas-viewer');
    } finally {
      vi.useRealTimers();
    }
  });

  it('imports a valid shared atlas from the URL hash when onImportShared is provided', async () => {
    const shared = demoData();
    const onImportShared = vi.fn();
    window.history.replaceState(null, '', `/${encodeAtlasShareHash(shared)}`);

    render(<ShareControls data={{ entries: [], relationships: [] }} onImportShared={onImportShared} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Import shared atlas' }));

    expect(onImportShared).toHaveBeenCalledWith(shared);
    expect(screen.getByRole('status')).toHaveTextContent(
      `Loaded ${shared.entries.length} entries and ${shared.relationships.length} connections from share link.`,
    );
  });

  it('hides the import button when onImportShared is explicitly undefined', () => {
    const shared = demoData();
    window.history.replaceState(null, '', `/${encodeAtlasShareHash(shared)}`);

    render(<ShareControls data={{ entries: [], relationships: [] }} onImportShared={undefined} />);
    expect(screen.queryByRole('button', { name: 'Import shared atlas' })).not.toBeInTheDocument();
  });

  it('shows the import button when a shared hash is added via hashchange', async () => {
    const shared = demoData();
    render(<ShareControls data={{ entries: [], relationships: [] }} onImportShared={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Import shared atlas' })).not.toBeInTheDocument();

    window.history.replaceState(null, '', `/${encodeAtlasShareHash(shared)}`);
    fireEvent(window, new HashChangeEvent('hashchange'));

    expect(await screen.findByRole('button', { name: 'Import shared atlas' })).toBeInTheDocument();
  });
});
