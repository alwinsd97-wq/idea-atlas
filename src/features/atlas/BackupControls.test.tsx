import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BackupControls from './BackupControls';
import { demoData } from './model';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('BackupControls', () => {
  it('imports a valid backup and reports the restored workspace', async () => {
    const restored = demoData();
    const onImport = vi.fn();
    render(<BackupControls data={demoData()} onImport={onImport} />);

    const file = new File(['ignored by the test'], 'atlas-backup.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', {
      value: async () => JSON.stringify({
        format: 'ideaatlas-backup',
        version: 1,
        exportedAt: '2026-12-25T00:00:00.000Z',
        data: restored,
      }),
    });

    fireEvent.change(screen.getByLabelText('Choose an IdeaAtlas backup file'), {
      target: { files: [file] },
    });

    await waitFor(() => expect(onImport).toHaveBeenCalledWith(restored));
    expect(await screen.findByRole('status')).toHaveTextContent(
      `Restored ${restored.entries.length} entries and ${restored.relationships.length} connections.`,
    );
  });

  it('rejects an invalid backup without changing the current workspace', async () => {
    const onImport = vi.fn();
    render(<BackupControls data={demoData()} onImport={onImport} />);

    const file = new File(['not a backup'], 'broken.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => 'not valid JSON' });

    fireEvent.change(screen.getByLabelText('Choose an IdeaAtlas backup file'), {
      target: { files: [file] },
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'That file is not a valid IdeaAtlas backup. Your current atlas was left unchanged.',
    );
    expect(onImport).not.toHaveBeenCalled();
  });

  it('exports a JSON backup file', async () => {
    const createObjectURL = vi.fn(() => 'blob:idea-atlas-test');
    const revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });

    render(<BackupControls data={demoData()} onImport={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export backup' }));

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Backup exported. Keep the file somewhere safe.',
    );
  });
});
