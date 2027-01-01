export type EntryType = 'Idea' | 'Discovery' | 'Project';
export type EvidenceType = 'source' | 'experiment' | 'counter-argument';
export type EvidenceReference = { id: string; title: string; url: string; note: string; type: EvidenceType };
export type Entry = { id: string; title: string; content: string; type: EntryType; tags: string[]; demo: boolean; updated: string; references?: EvidenceReference[] };
export const RELATIONSHIP_TYPES = ['related-to', 'supports', 'challenges', 'extends', 'cites'] as const;
export type RelationshipType = typeof RELATIONSHIP_TYPES[number];
/** Optional at the raw boundary for v1 compatibility; parseData normalizes legacy links. */
export type Relationship = { source: string; target: string; type?: RelationshipType | undefined };
export type AtlasData = { entries: Entry[]; relationships: Relationship[] };
export const STORAGE_KEY = 'ideaatlas.v1';
export const TYPES: EntryType[] = ['Idea', 'Discovery', 'Project'];
export const TYPE_COLORS = { Idea: '#76dccc', Discovery: '#a7a0f5', Project: '#ebbb7c' };
const samples: [string, string, EntryType, string[], string][] = [
 ['1', 'The art of noticing', 'Idea', ['creativity', 'mindfulness'], 'Great ideas rarely arrive fully formed. They begin with a small observation — something unexpected in the familiar.\n\nBuild a daily practice of collecting these moments. Pay attention to what makes you pause, what feels out of place, and what sparks a question. Noticing is a creative skill we can cultivate.'],
 ['2', 'A second brain', 'Project', ['knowledge', 'systems'], 'A personal knowledge system that makes ideas easier to find, develop, and connect. Capture first, organize lightly, and let connections reveal the bigger picture.'],
 ['3', 'Everything is connected', 'Discovery', ['systems', 'creativity'], 'Ideas become more valuable when they meet other ideas. A network of small observations can reveal patterns that are invisible in isolation.'],
 ['4', 'Designing for curiosity', 'Idea', ['design', 'creativity'], 'What if an interface invited exploration instead of demanding completion? Design with a little room for surprise, serendipity, and playful discovery.'],
 ['5', 'Slow productivity', 'Discovery', ['mindfulness', 'work'], 'Do fewer things, work at a natural pace, and obsess over quality. Sustainable creative work comes from attention, not constant acceleration.'],
 ['6', 'Creative rituals', 'Project', ['creativity', 'work'], 'Create a small repeatable ritual for beginning creative work. An open notebook, a quiet space, and twenty minutes of uninterrupted attention.'],
 ['7', 'Patterns in nature', 'Discovery', ['systems', 'nature'], 'Branching trees, river deltas, and neural networks share a visual language. Look at natural systems for inspiration in organizing complex information.'],
 ['8', 'Digital gardens', 'Idea', ['knowledge', 'design'], 'A collection of evolving notes rather than finished articles. Tend to ideas over time, add new connections, and let unfinished thinking remain visible.'],
 ['9', 'Learning in public', 'Project', ['knowledge', 'work'], 'Share the process, not just the outcome. Document discoveries, ask better questions, and turn feedback into the next iteration.'],
 ['10', 'The adjacent possible', 'Discovery', ['creativity', 'systems'], 'New possibilities emerge at the edges of what already exists. Innovation is often a new combination of familiar ingredients.'],
 ['11', 'Spaces for deep work', 'Idea', ['design', 'mindfulness'], 'Make environments that protect attention. Reduce competing signals and create a clear invitation to focus.'],
 ['12', 'Field notes', 'Project', ['nature', 'knowledge'], 'Collect observations from the world outside the screen. Sketch, describe, and revisit them to uncover unexpected connections.'],
];
export function demoData(): AtlasData {
 return { entries: samples.map(([id,title,type,tags,content]) => ({ id,title,type,tags,content,demo:true,updated:'2026-12-25T09:00:00.000Z',references:[] })), relationships: [['1','4'],['1','6'],['1','5'],['2','3'],['2','8'],['2','9'],['3','7'],['3','10'],['4','8'],['4','11'],['5','11'],['6','9'],['7','12'],['8','10'],['9','12'],['10','1'],['12','1'],['7','2']].map(([source,target])=>({source:source!,target:target!,type:'related-to' as const})) };
}
export function removeEntry(data: AtlasData,id:string): AtlasData { return {entries:data.entries.filter(e=>e.id!==id),relationships:data.relationships.filter(r=>r.source!==id&&r.target!==id)}; }
export function connect(data: AtlasData, source:string,target:string,type:RelationshipType='related-to'): AtlasData {
 if(source===target||!data.entries.some(e=>e.id===source)||!data.entries.some(e=>e.id===target)||!RELATIONSHIP_TYPES.includes(type)||data.relationships.some(r=>(r.source===source&&r.target===target)||(r.source===target&&r.target===source))) return data;
 return {...data,relationships:[...data.relationships,{source,target,type}]};
}
export function clearDemo(data:AtlasData):AtlasData { const keep = new Set(data.entries.filter(e=>!e.demo).map(e=>e.id)); return {entries:data.entries.filter(e=>keep.has(e.id)),relationships:data.relationships.filter(r=>keep.has(r.source)&&keep.has(r.target))}; }
export function filterEntries(entries:Entry[],q='',type='',tag=''):Entry[] { return entries.filter(e=>(!type||e.type===type)&&(!tag||e.tags.includes(tag))&&`${e.title} ${e.content} ${e.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase())); }
export function neighbors(data:AtlasData,id:string):Entry[] { const ids=new Set(data.relationships.flatMap(r=>r.source===id?[r.target]:r.target===id?[r.source]:[]));return data.entries.filter(e=>ids.has(e.id)); }
export type ChainStep = { entry: Entry; depth: number; parentId: string | null };
/** Walk every reachable connection without imposing a chain-depth limit. */
export function traceIdeaChain(data: AtlasData, startId: string): ChainStep[] {
  const entries = new Map(data.entries.map((entry) => [entry.id, entry]));
  const start = entries.get(startId);
  if (!start) return [];
  const adjacency = new Map<string, Set<string>>();
  for (const relation of data.relationships) {
    if (!entries.has(relation.source) || !entries.has(relation.target)) continue;
    if (!adjacency.has(relation.source)) adjacency.set(relation.source, new Set());
    if (!adjacency.has(relation.target)) adjacency.set(relation.target, new Set());
    adjacency.get(relation.source)!.add(relation.target);
    adjacency.get(relation.target)!.add(relation.source);
  }
  const visited = new Set([startId]);
  const queue: ChainStep[] = [{ entry: start, depth: 0, parentId: null }];
  const result: ChainStep[] = [];
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor]!;
    result.push(current);
    for (const nextId of adjacency.get(current.entry.id) ?? []) {
      if (visited.has(nextId)) continue;
      const next = entries.get(nextId);
      if (!next) continue;
      visited.add(nextId);
      queue.push({ entry: next, depth: current.depth + 1, parentId: current.entry.id });
    }
  }
  return result;
}

export function parseData(raw: string): AtlasData {
 const parsed: unknown = JSON.parse(raw);
 if (!parsed || typeof parsed !== 'object' || !('entries' in parsed) || !('relationships' in parsed) ||
     !Array.isArray(parsed.entries) || !Array.isArray(parsed.relationships)) {
   throw new Error('Invalid IdeaAtlas data: expected entries and relationships arrays.');
 }
 if (parsed.entries.length > 10_000 || parsed.relationships.length > 50_000) {
   throw new Error('This backup is larger than the supported workspace limit.');
 }
 const ids = new Set<string>();
 const entries: Entry[] = [];
 for (const value of parsed.entries) {
   if (!value || typeof value !== 'object') throw new Error('Invalid entry in backup.');
   const e = value as Record<string, unknown>;
   if (typeof e['id'] !== 'string' || !e['id'].trim() || e['id'].length > 128 || ids.has(e['id']) ||
       typeof e['title'] !== 'string' || !e['title'].trim() || e['title'].length > 120 ||
       typeof e['content'] !== 'string' || e['content'].length > 200_000 ||
       typeof e['type'] !== 'string' || !TYPES.includes(e['type'] as EntryType) ||
       !Array.isArray(e['tags']) || e['tags'].length > 50 ||
       !e['tags'].every((tag: unknown) => typeof tag === 'string' && tag.trim().length > 0 && tag.length <= 40) ||
       typeof e['demo'] !== 'boolean' || typeof e['updated'] !== 'string' || e['updated'].length > 64) {
     throw new Error('An entry contains invalid or unsupported fields.');
   }
   const rawReferences = e['references'] === undefined ? [] : e['references'];
   if (!Array.isArray(rawReferences) || rawReferences.length > 50) {
     throw new Error('An entry has too many evidence references or an invalid references field.');
   }
   // Reserve existing IDs before repairing duplicates so later valid references keep their IDs.
   const reservedReferenceIds = new Set<string>();
   for (const reference of rawReferences as unknown[]) {
     if (reference && typeof reference === 'object' && 'id' in reference && typeof reference.id === 'string') {
       reservedReferenceIds.add(reference.id);
     }
   }
   const usedReferenceIds = new Set<string>();
   const references: EvidenceReference[] = rawReferences.map((reference: unknown, index: number) => {
     if (!reference || typeof reference !== 'object') throw new Error('An evidence reference is invalid.');
     const item = reference as Record<string, unknown>;
     if (typeof item['id'] !== 'string' || !item['id'].trim() || item['id'].length > 128 ||
         typeof item['title'] !== 'string' || !item['title'].trim() || item['title'].length > 160 ||
         typeof item['url'] !== 'string' || item['url'].length > 2048 ||
         typeof item['note'] !== 'string' || item['note'].length > 500 ||
         typeof item['type'] !== 'string' || !['source', 'experiment', 'counter-argument'].includes(item['type'])) {
       throw new Error('An evidence reference contains invalid fields.');
     }
     let parsedUrl: URL;
     try { parsedUrl = new URL(item['url']); } catch { throw new Error('Evidence URLs must be valid HTTP or HTTPS links.'); }
     if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
       throw new Error('Evidence URLs must use HTTP or HTTPS.');
     }
     let id = item['id'];
     if (usedReferenceIds.has(id)) {
       // Preserve both records (rather than dropping one or rejecting an old workspace).
       let suffix = 0;
       do {
         id = `reference-${index + 1}-${suffix++}`;
       } while (reservedReferenceIds.has(id) || usedReferenceIds.has(id));
     }
     usedReferenceIds.add(id);
     return { id, title: item['title'].trim(), url: parsedUrl.toString(), note: item['note'].trim(), type: item['type'] as EvidenceType };
   });
   ids.add(e['id']);
   entries.push({
     id: e['id'], title: e['title'].trim(), content: e['content'], type: e['type'] as EntryType,
     tags: [...new Set((e['tags'] as string[]).map(tag => tag.trim().replace(/^#/, '')).filter(Boolean))],
     demo: e['demo'], updated: e['updated'], references,
   });
 }
 const seen = new Set<string>();
 const relationships: Relationship[] = [];
 for (const value of parsed.relationships) {
   if (!value || typeof value !== 'object') throw new Error('Invalid connection in backup.');
   const r = value as Record<string, unknown>;
   if (typeof r['source'] !== 'string' || typeof r['target'] !== 'string' ||
       !ids.has(r['source']) || !ids.has(r['target']) || r['source'] === r['target']) {
     throw new Error('A connection points to a missing or identical entry.');
   }
   const relationshipType = r['type'] === undefined ? 'related-to' : r['type'];
   if (typeof relationshipType !== 'string' || !RELATIONSHIP_TYPES.includes(relationshipType as RelationshipType)) {
     throw new Error('A connection has an unsupported relationship type.');
   }
   const key = JSON.stringify([r['source'], r['target']].sort());
   if (!seen.has(key)) {
     seen.add(key);
     relationships.push({ source: r['source'], target: r['target'], type: relationshipType as RelationshipType });
   }
 }
 return { entries, relationships };
}

export function parseBackup(raw: string): AtlasData {
 const parsed: unknown = JSON.parse(raw);
 if (parsed && typeof parsed === 'object' &&
     ('format' in parsed || 'version' in parsed || 'data' in parsed)) {
   const backup = parsed as Record<string, unknown>;
   if (backup['format'] !== 'ideaatlas-backup' || backup['version'] !== 1 || !('data' in backup)) {
     throw new Error('Unsupported or invalid IdeaAtlas backup format.');
   }
   return parseData(JSON.stringify(backup['data']));
 }
 return parseData(raw);
}
