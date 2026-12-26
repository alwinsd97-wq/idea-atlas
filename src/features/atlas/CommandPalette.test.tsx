import { fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import CommandPalette, {
  type CommandPaletteProps,
  useCommandPaletteShortcut,
} from './CommandPalette';
import { demoData, type AtlasData, type Entry } from './model';

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

function makeEntry(overrides: Partial<Entry> & Pick<Entry, 'id' | 'title'>): Entry {
  return {
    content: '',
    type: 'Idea',
    tags: [],
    demo: false,
    updated: '2026-12-25T09:00:00.000Z',
    references: [],
    ...overrides,
  };
}

function makePaletteProps(
  overrides: Partial<CommandPaletteProps> = {},
): CommandPaletteProps & {
  onOpenChange: ReturnType<typeof vi.fn>;
  onSelectEntry: ReturnType<typeof vi.fn>;
  onNewEntry: ReturnType<typeof vi.fn>;
  onNavigate: ReturnType<typeof vi.fn>;
  onChangeLayout: ReturnType<typeof vi.fn>;
  onOpenSettings: ReturnType<typeof vi.fn>;
  onOpenHelp: ReturnType<typeof vi.fn>;
} {
  return {
    open: true,
    onOpenChange: vi.fn(),
    data: demoData(),
    onSelectEntry: vi.fn(),
    onNewEntry: vi.fn(),
    onNavigate: vi.fn(),
    onChangeLayout: vi.fn(),
    onOpenSettings: vi.fn(),
    onOpenHelp: vi.fn(),
    ...overrides,
  } as CommandPaletteProps & {
    onOpenChange: ReturnType<typeof vi.fn>;
    onSelectEntry: ReturnType<typeof vi.fn>;
    onNewEntry: ReturnType<typeof vi.fn>;
    onNavigate: ReturnType<typeof vi.fn>;
    onChangeLayout: ReturnType<typeof vi.fn>;
    onOpenSettings: ReturnType<typeof vi.fn>;
    onOpenHelp: ReturnType<typeof vi.fn>;
  };
}

function buildGraphWithOrphans(): AtlasData {
  return {
    entries: [
      makeEntry({ id: 'a', title: 'Alpha hub', type: 'Idea', tags: ['systems'] }),
      makeEntry({ id: 'b', title: 'Beta bridge', type: 'Discovery', tags: ['network'] }),
      makeEntry({ id: 'c', title: 'Gamma node', type: 'Project', tags: ['design'] }),
      makeEntry({ id: 'o1', title: 'Orphan one', type: 'Idea', tags: ['solo'] }),
      makeEntry({ id: 'o2', title: 'Orphan two', type: 'Discovery', tags: ['solo'] }),
      makeEntry({ id: 'o3', title: 'Orphan three', type: 'Project', tags: ['solo'] }),
      makeEntry({ id: 'o4', title: 'Orphan four', type: 'Idea', tags: ['solo'] }),
      makeEntry({ id: 'o5', title: 'Orphan five', type: 'Idea', tags: ['solo'] }),
    ],
    relationships: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
    ],
  };
}

describe('useCommandPaletteShortcut', () => {
  it('calls onToggle and prevents default on Ctrl+K and Cmd+K', () => {
    const onToggle = vi.fn();
    renderHook(() => useCommandPaletteShortcut(onToggle));

    const ctrlEvent = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
    window.dispatchEvent(ctrlEvent);
    expect(ctrlEvent.defaultPrevented).toBe(true);
    expect(onToggle).toHaveBeenCalledTimes(1);

    const metaEvent = new KeyboardEvent('keydown', { key: 'K', metaKey: true, cancelable: true });
    window.dispatchEvent(metaEvent);
    expect(metaEvent.defaultPrevented).toBe(true);
    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('ignores plain k, repeated presses, Alt+K, and Shift+K', () => {
    const onToggle = vi.fn();
    renderHook(() => useCommandPaletteShortcut(onToggle));

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', cancelable: true }));
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, repeat: true, cancelable: true }),
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, altKey: true, cancelable: true }),
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', metaKey: true, shiftKey: true, cancelable: true }),
    );

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('cleans up listener on unmount', () => {
    const onToggle = vi.fn();
    const { unmount } = renderHook(() => useCommandPaletteShortcut(onToggle));
    unmount();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true }));
    expect(onToggle).not.toHaveBeenCalled();
  });
});

describe('CommandPalette', () => {
  it('renders nothing when closed', () => {
    render(<CommandPalette {...makePaletteProps({ open: false })} />);
    expect(screen.queryByLabelText('Search commands and ideas')).not.toBeInTheDocument();
  });

  it('triggers quick actions and closes the palette', () => {
    const props = makePaletteProps();
    render(<CommandPalette {...props} />);

    fireEvent.click(screen.getByRole('option', { name: 'New entry' }));
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
    expect(props.onNewEntry).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('option', { name: 'Open Overview' }));
    expect(props.onNavigate).toHaveBeenCalledWith('overview');

    fireEvent.click(screen.getByRole('option', { name: 'Open My atlas' }));
    expect(props.onNavigate).toHaveBeenCalledWith('atlas');

    fireEvent.click(screen.getByRole('option', { name: 'Open All entries' }));
    expect(props.onNavigate).toHaveBeenCalledWith('library');

    fireEvent.click(screen.getByRole('option', { name: 'Open Tags' }));
    expect(props.onNavigate).toHaveBeenCalledWith('tags');

    fireEvent.click(screen.getByRole('option', { name: 'Workspace settings' }));
    expect(props.onOpenSettings).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('option', { name: 'Quick guide' }));
    expect(props.onOpenHelp).toHaveBeenCalledTimes(1);
  });

  it('shows Branch selected idea only when selectedId exists in data and onBranchSelected is provided', () => {
    const onBranchSelected = vi.fn();
    const { rerender } = render(<CommandPalette {...makePaletteProps({ onBranchSelected })} />);
    expect(screen.queryByRole('option', { name: /Branch selected idea/i })).not.toBeInTheDocument();

    rerender(
      <CommandPalette {...makePaletteProps({ selectedId: 'missing-id', onBranchSelected })} />,
    );
    expect(screen.queryByRole('option', { name: /Branch selected idea/i })).not.toBeInTheDocument();

    rerender(<CommandPalette {...makePaletteProps({ selectedId: '1', onBranchSelected })} />);
    fireEvent.click(
      screen.getByRole('option', { name: /Branch selected idea \(The art of noticing\)/i }),
    );
    expect(onBranchSelected).toHaveBeenCalledTimes(1);
  });

  it('switches graph layouts', () => {
    const props = makePaletteProps();
    render(<CommandPalette {...props} />);

    fireEvent.click(screen.getByRole('option', { name: 'Switch to 3D universe' }));
    expect(props.onChangeLayout).toHaveBeenCalledWith('3d');

    fireEvent.click(screen.getByRole('option', { name: 'Flat 2D map' }));
    expect(props.onChangeLayout).toHaveBeenCalledWith('2d');

    fireEvent.click(screen.getByRole('option', { name: 'Focus-radial map' }));
    expect(props.onChangeLayout).toHaveBeenCalledWith('radial');
  });

  it('surfaces bridge ideas and caps unconnected thoughts at 4', () => {
    const props = makePaletteProps({ data: buildGraphWithOrphans() });
    render(<CommandPalette {...props} />);

    const bridgeGroup = screen.getByRole('group', { name: 'Bridge ideas' });
    expect(within(bridgeGroup).getByText('Beta bridge')).toBeInTheDocument();
    expect(within(bridgeGroup).getByText('2 links')).toBeInTheDocument();

    const isolatedGroup = screen.getByRole('group', { name: 'Unconnected thoughts' });
    expect(within(isolatedGroup).getAllByRole('option')).toHaveLength(4);
    expect(within(isolatedGroup).getByText('Orphan four')).toBeInTheDocument();
    expect(within(isolatedGroup).queryByText('Orphan two')).not.toBeInTheDocument();

    fireEvent.click(within(bridgeGroup).getByRole('option', { name: /Beta bridge/i }));
    expect(props.onSelectEntry).toHaveBeenCalledWith('b');
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it('filters entries by title, tag, and type and selects the matching entry', () => {
    const props = makePaletteProps({ data: buildGraphWithOrphans() });
    render(<CommandPalette {...props} />);

    const input = screen.getByLabelText('Search commands and ideas');

    fireEvent.change(input, { target: { value: 'network' } });
    const allEntriesByTag = screen.getByRole('group', { name: 'All entries' });
    expect(within(allEntriesByTag).getAllByRole('option')).toHaveLength(1);
    expect(within(allEntriesByTag).getByText('Beta bridge')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'Project' } });
    const allEntriesByType = screen.getByRole('group', { name: 'All entries' });
    expect(within(allEntriesByType).getByText('Gamma node')).toBeInTheDocument();
    expect(within(allEntriesByType).getByText('Orphan three')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'Gamma' } });
    fireEvent.click(
      within(screen.getByRole('group', { name: 'All entries' })).getByRole('option', {
        name: /Gamma node/i,
      }),
    );
    expect(props.onSelectEntry).toHaveBeenCalledWith('c');
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows empty state when no command or entry matches', () => {
    render(<CommandPalette {...makePaletteProps()} />);

    fireEvent.change(screen.getByLabelText('Search commands and ideas'), {
      target: { value: 'zzzz-no-such-item-9999' },
    });

    expect(screen.getByText('No matching commands or entries found.')).toBeInTheDocument();
  });

  it('supports keyboard Enter selection on the highlighted command', () => {
    const props = makePaletteProps();
    render(<CommandPalette {...props} />);

    const input = screen.getByLabelText('Search commands and ideas');
    fireEvent.change(input, { target: { value: 'Flat 2D map' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(props.onChangeLayout).toHaveBeenCalledWith('2d');
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });
});
