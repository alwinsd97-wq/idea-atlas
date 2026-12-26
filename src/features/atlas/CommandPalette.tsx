import { useEffect, useMemo } from 'react';
import {
  BookOpen,
  Compass,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  Layers,
  Network,
  Orbit,
  Plus,
  Radar,
  Settings2,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { findBridgeNodes, findIsolatedEntries } from './discovery';
import type { GraphLayoutMode } from './layout2d';
import { TYPE_COLORS, type AtlasData, type Entry } from './model';

export type AtlasDestination = 'overview' | 'atlas' | 'library' | 'tags';

export type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: AtlasData;
  onSelectEntry: (entryId: string) => void;
  onNewEntry: () => void;
  onNavigate: (destination: AtlasDestination) => void;
  onChangeLayout: (layout: GraphLayoutMode) => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onBranchSelected?: (() => void) | undefined;
  selectedId?: string | null | undefined;
};

/**
 * Listen for Cmd+K / Ctrl+K globally and toggle the command palette.
 * Ignores repeats and extra modifiers (Alt/Shift) so browser shortcuts stay intact.
 */
export function useCommandPaletteShortcut(onToggle: () => void): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.shiftKey) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onToggle();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggle]);
}

function compareEntries(a: Entry, b: Entry): number {
  const titleOrder = a.title.localeCompare(b.title);
  return titleOrder !== 0 ? titleOrder : a.id.localeCompare(b.id);
}

function entryKeywords(entry: Entry, extra: string[] = []): string[] {
  const tagTerms = entry.tags.flatMap((tag) => [tag, `#${tag}`]);
  return [entry.title, entry.type, ...tagTerms, ...extra];
}

function EntryDot({ entry }: { entry: Entry }) {
  return (
    <span
      aria-hidden="true"
      className="h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: TYPE_COLORS[entry.type] }}
    />
  );
}

export default function CommandPalette({
  open,
  onOpenChange,
  data,
  onSelectEntry,
  onNewEntry,
  onNavigate,
  onChangeLayout,
  onOpenSettings,
  onOpenHelp,
  onBranchSelected,
  selectedId,
}: CommandPaletteProps) {
  const bridgeNodes = useMemo(() => findBridgeNodes(data, 4), [data]);
  const isolatedEntries = useMemo(() => findIsolatedEntries(data).slice(0, 4), [data]);
  const sortedEntries = useMemo(() => [...data.entries].sort(compareEntries), [data.entries]);
  const selectedEntry = useMemo(
    () => (selectedId ? data.entries.find((entry) => entry.id === selectedId) : undefined),
    [data.entries, selectedId],
  );

  function runAction(action: () => void): void {
    onOpenChange(false);
    action();
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <DialogTitle className="sr-only">Command palette</DialogTitle>
      <DialogDescription className="sr-only">
        Search entries, switch views or graph layouts, and run workspace actions with the keyboard.
      </DialogDescription>
      <CommandInput
        aria-label="Search commands and ideas"
        placeholder="Type a command or search ideas…"
      />
      <CommandList aria-label="Command palette results">
        <CommandEmpty>No matching commands or entries found.</CommandEmpty>

        <CommandGroup heading="Quick actions">
          <CommandItem
            value="action:new-entry New entry"
            keywords={['create', 'add', 'capture', 'thought', 'idea']}
            onSelect={() => runAction(onNewEntry)}
          >
            <Plus aria-hidden="true" />
            <span>New entry</span>
          </CommandItem>

          {selectedEntry && onBranchSelected ? (
            <CommandItem
              value="action:branch-selected Branch selected idea"
              keywords={['branch', 'fork', 'connect', 'child', selectedEntry.title]}
              onSelect={() => runAction(onBranchSelected)}
            >
              <GitBranch aria-hidden="true" />
              <span className="truncate">
                Branch selected idea ({selectedEntry.title})
              </span>
            </CommandItem>
          ) : null}

          <CommandItem
            value="action:open-overview Open Overview"
            keywords={['home', 'dashboard', 'navigate', 'view']}
            onSelect={() => runAction(() => onNavigate('overview'))}
          >
            <LayoutDashboard aria-hidden="true" />
            <span>Open Overview</span>
          </CommandItem>

          <CommandItem
            value="action:open-atlas Open My atlas"
            keywords={['graph', 'universe', 'map', 'explore', 'navigate']}
            onSelect={() => runAction(() => onNavigate('atlas'))}
          >
            <Compass aria-hidden="true" />
            <span>Open My atlas</span>
          </CommandItem>

          <CommandItem
            value="action:open-library Open All entries"
            keywords={['library', 'list', 'collection', 'notes', 'navigate']}
            onSelect={() => runAction(() => onNavigate('library'))}
          >
            <BookOpen aria-hidden="true" />
            <span>Open All entries</span>
          </CommandItem>

          <CommandItem
            value="action:open-tags Open Tags"
            keywords={['labels', 'topics', 'directory', 'navigate']}
            onSelect={() => runAction(() => onNavigate('tags'))}
          >
            <Tag aria-hidden="true" />
            <span>Open Tags</span>
          </CommandItem>

          <CommandItem
            value="action:open-settings Workspace settings"
            keywords={['preferences', 'backup', 'export', 'import', 'data', 'reset']}
            onSelect={() => runAction(onOpenSettings)}
          >
            <Settings2 aria-hidden="true" />
            <span>Workspace settings</span>
          </CommandItem>

          <CommandItem
            value="action:open-help Quick guide"
            keywords={['help', 'shortcuts', 'docs', 'how to']}
            onSelect={() => runAction(onOpenHelp)}
          >
            <HelpCircle aria-hidden="true" />
            <span>Quick guide</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Graph layouts">
          <CommandItem
            value="layout:3d Switch to 3D universe"
            keywords={['layout', '3d', 'sphere', 'orbit', 'universe', 'graph']}
            onSelect={() => runAction(() => onChangeLayout('3d'))}
          >
            <Orbit aria-hidden="true" />
            <span>Switch to 3D universe</span>
          </CommandItem>

          <CommandItem
            value="layout:2d Flat 2D map"
            keywords={['layout', '2d', 'flat', 'svg', 'accessible', 'graph']}
            onSelect={() => runAction(() => onChangeLayout('2d'))}
          >
            <Layers aria-hidden="true" />
            <span>Flat 2D map</span>
          </CommandItem>

          <CommandItem
            value="layout:radial Focus-radial map"
            keywords={['layout', 'radial', 'focus', 'rings', 'graph']}
            onSelect={() => runAction(() => onChangeLayout('radial'))}
          >
            <Radar aria-hidden="true" />
            <span>Focus-radial map</span>
          </CommandItem>
        </CommandGroup>

        {bridgeNodes.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Bridge ideas">
              {bridgeNodes.map((item) => (
                <CommandItem
                  key={`bridge-${item.entry.id}`}
                  value={`bridge:${item.entry.id}:${item.entry.title}`}
                  keywords={entryKeywords(item.entry, ['bridge', 'hub', 'connector'])}
                  onSelect={() => runAction(() => onSelectEntry(item.entry.id))}
                >
                  <Network aria-hidden="true" />
                  <EntryDot entry={item.entry} />
                  <span className="truncate">{item.entry.title}</span>
                  <CommandShortcut className="tracking-normal">
                    {item.degree} {item.degree === 1 ? 'link' : 'links'}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}

        {isolatedEntries.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Unconnected thoughts">
              {isolatedEntries.map((entry) => (
                <CommandItem
                  key={`isolated-${entry.id}`}
                  value={`isolated:${entry.id}:${entry.title}`}
                  keywords={entryKeywords(entry, ['unconnected', 'isolated', 'orphan'])}
                  onSelect={() => runAction(() => onSelectEntry(entry.id))}
                >
                  <Sparkles aria-hidden="true" />
                  <EntryDot entry={entry} />
                  <span className="truncate">{entry.title}</span>
                  <CommandShortcut className="tracking-normal">{entry.type}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}

        {sortedEntries.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="All entries">
              {sortedEntries.map((entry) => (
                <CommandItem
                  key={`entry-${entry.id}`}
                  value={`entry:${entry.id}:${entry.title}`}
                  keywords={entryKeywords(entry)}
                  onSelect={() => runAction(() => onSelectEntry(entry.id))}
                >
                  <EntryDot entry={entry} />
                  <span className="truncate">{entry.title}</span>
                  {entry.tags.length > 0 ? (
                    <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                      {entry.tags.slice(0, 2).map((tag) => `#${tag}`).join(' ')}
                    </span>
                  ) : null}
                  <CommandShortcut className="tracking-normal">{entry.type}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}
      </CommandList>
    </CommandDialog>
  );
}
