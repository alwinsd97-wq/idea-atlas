import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SnapshotControls from './SnapshotControls';
import { demoData } from './model';

beforeEach(() => localStorage.clear());

describe('SnapshotControls', () => {
  it('saves a named snapshot without changing the current atlas', async () => {
    const data = demoData();
    render(<SnapshotControls data={data} onRestore={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Snapshot name'), { target: { value: 'Research baseline' } });
    fireEvent.change(screen.getByLabelText('Note (optional)'), { target: { value: 'Before refactoring' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save current snapshot' }));
    expect(await screen.findByText('Research baseline')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Snapshot saved.');
    expect(JSON.parse(localStorage.getItem('ideaatlas.snapshots.v1') ?? '[]')).toHaveLength(1);
  });

  it('restores a previously saved snapshot through the callback', async () => {
    const data = demoData();
    const onRestore = vi.fn();
    render(<SnapshotControls data={data} onRestore={onRestore} />);
    fireEvent.change(screen.getByLabelText('Snapshot name'), { target: { value: 'Safe point' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save current snapshot' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Restore' }));
    expect(onRestore).toHaveBeenCalledWith(data);
  });

  it('deletes a saved snapshot', async () => {
    const data = demoData();
    render(<SnapshotControls data={data} onRestore={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Snapshot name'), { target: { value: 'Temporary' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save current snapshot' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete snapshot Temporary' }));
    expect(screen.getByText(/No snapshots yet/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('ideaatlas.snapshots.v1') ?? '[]')).toHaveLength(0);
  });
});
