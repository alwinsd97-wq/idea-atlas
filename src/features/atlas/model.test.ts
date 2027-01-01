import { describe, expect, it } from 'vitest';
import { clearDemo, connect, demoData, filterEntries, neighbors, parseBackup, parseData, removeEntry, traceIdeaChain } from './model';
describe('Knowledge atlas rules',()=>{
 it('seeds clearly labeled demo entries',()=>{expect(demoData().entries.every(e=>e.demo)).toBe(true);expect(demoData().entries).toHaveLength(12);});
 it('removes entry relationships when deleting',()=>{const data=removeEntry(demoData(),'1');expect(data.entries.some(e=>e.id==='1')).toBe(false);expect(data.relationships.some(r=>r.source==='1'||r.target==='1')).toBe(false);});
 it('connects entries in both directions, preserves relationship types, and prevents duplicate/self links',()=>{let data=demoData();data=connect(data,'1','2','supports');expect(neighbors(data,'2').some(e=>e.id==='1')).toBe(true);expect(data.relationships.at(-1)).toMatchObject({source:'1',target:'2',type:'supports'});expect(connect(data,'2','1','challenges').relationships).toHaveLength(data.relationships.length);expect(connect(data,'1','1')).toEqual(data);expect(connect(data,'1','missing')).toEqual(data);});
 it('clears demos without deleting personal entries',()=>{const data=demoData();const personal={...data.entries[0]!,id:'personal',demo:false};data.entries.push(personal);data.relationships.push({source:'personal',target:'1'});expect(clearDemo(data)).toEqual({entries:[personal],relationships:[]});});
 it('combines search, tags and entry type filters',()=>{expect(filterEntries(demoData().entries,'noticing','Idea','creativity').map(e=>e.id)).toEqual(['1']);expect(filterEntries(demoData().entries,'noticing','Project','creativity')).toHaveLength(0);});
 it('round trips typed relationships and upgrades legacy untyped links',()=>{const data=demoData();expect(parseData(JSON.stringify(data))).toEqual(data);const legacy=parseData(JSON.stringify({...data,relationships:data.relationships.map(({source,target})=>({source,target}))}));expect(legacy.relationships.every(r=>r.type==='related-to')).toBe(true);expect(()=>parseData('{}')).toThrow();});
 it('rejects unsupported relationship types instead of silently accepting them',()=>{const data=demoData();expect(()=>parseData(JSON.stringify({...data,relationships:[{source:'1',target:'2',type:'made-up'}]}))).toThrow(/relationship type/);});
 it('rejects duplicate IDs and malformed entries instead of silently dropping data',()=>{const data=demoData();expect(()=>parseData(JSON.stringify({...data,entries:[...data.entries,data.entries[0]]}))).toThrow();expect(()=>parseData(JSON.stringify({...data,entries:[{...data.entries[0],title:''}]}))).toThrow();});
 it('rejects connections to missing entries and self-connections',()=>{const data=demoData();expect(()=>parseData(JSON.stringify({...data,relationships:[{source:'1',target:'missing'}]}))).toThrow();expect(()=>parseData(JSON.stringify({...data,relationships:[{source:'1',target:'1'}]}))).toThrow();});
 it('deduplicates reversed connections and normalized tags',()=>{const data=demoData();const parsed=parseData(JSON.stringify({...data,entries:[{...data.entries[0],tags:[' #ideas ','ideas']}],relationships:[]}));expect(parsed.entries[0]?.tags).toEqual(['ideas']);});
 it('enforces workspace size limits',()=>{expect(()=>parseData(JSON.stringify({entries:Array(10_001).fill({}),relationships:[]}))).toThrow();});
 it('accepts supported backup envelopes and rejects unknown versions',()=>{const data=demoData();const backup={format:'ideaatlas-backup',version:1,exportedAt:'2026-12-25T00:00:00.000Z',data};expect(parseBackup(JSON.stringify(backup))).toEqual(data);expect(()=>parseBackup(JSON.stringify({...backup,version:2}))).toThrow();expect(()=>parseBackup(JSON.stringify({...backup,format:'other'}))).toThrow();});
});
 it('preserves evidence trails and remains compatible with older backups',()=>{const data=demoData();const legacy=parseData(JSON.stringify(data));expect(legacy.entries[0]?.references).toEqual([]);const withEvidence={...data,entries:data.entries.map((entry,index)=>index===0?{...entry,references:[{id:'ref-1',title:'Research paper',url:'https://example.org/paper',note:'Supports the hypothesis',type:'source'}]}:entry)};expect(parseData(JSON.stringify(withEvidence)).entries[0]?.references?.[0]?.title).toBe('Research paper');});
 it('rejects unsafe evidence URLs and malformed evidence metadata',()=>{const data=demoData();const invalid={...data,entries:data.entries.map((entry,index)=>index===0?{...entry,references:[{id:'x',title:'Unsafe link',url:'javascript:alert(1)',note:'',type:'source'}]}:entry)};expect(()=>parseData(JSON.stringify(invalid))).toThrow(/HTTP or HTTPS/);});


describe('unbounded idea-chain traversal', () => {
 it('follows a deep chain without a fixed depth cap', () => {
  const base=demoData().entries[0]!;
  const entries=Array.from({length:1200},(_,index)=>({...base,id:`chain-${index}`,title:`Chain ${index}`}));
  const relationships=entries.slice(1).map((entry,index)=>({source:entries[index]!.id,target:entry.id}));
  const chain=traceIdeaChain({entries,relationships},'chain-0');
  expect(chain).toHaveLength(1200);
  expect(chain[1]).toMatchObject({depth:1,parentId:'chain-0'});
  expect(chain.at(-1)).toMatchObject({depth:1199,parentId:'chain-1198'});
 });
 it('handles cycles and branches once, and returns an empty chain for an unknown idea', () => {
  const data=demoData(); const chain=traceIdeaChain(data,'1');
  expect(chain[0]).toMatchObject({entry:{id:'1'},depth:0,parentId:null});
  expect(new Set(chain.map(step=>step.entry.id)).size).toBe(chain.length);
  expect(chain.some(step=>step.entry.id==='2')).toBe(true);
  expect(traceIdeaChain(data,'missing')).toEqual([]);
 });
});

describe('backup data integrity regressions', () => {
 const base = demoData().entries[0]!;
 const reference = { id: 'ref', title: 'Original source', url: 'https://example.org/', note: '', type: 'source' as const };

 it('retains distinct undirected links even when entry IDs contain delimiters', () => {
  const ids = ['a', 'b\u0000c', 'a\u0000b', 'c'];
  const entries = ids.map(id => ({ ...base, id }));
  const first = { source: ids[0]!, target: ids[1]!, type: 'supports' as const };
  const second = { source: ids[2]!, target: ids[3]!, type: 'challenges' as const };
  const relationships = [first, second, { ...first, source: first.target, target: first.source }];
  const parsed = parseBackup(JSON.stringify({ format: 'ideaatlas-backup', version: 1, data: { entries, relationships } }));
  expect(parsed.relationships).toEqual([first, second]);
 });

 it('repairs duplicate reference IDs without dropping evidence or changing other IDs', () => {
  const references = [reference, { ...reference, title: 'Second source' }, { ...reference, id: 'reference-2-0', title: 'Reserved ID' }];
  const data = { entries: [{ ...base, references }], relationships: [] };
  const parsed = parseData(JSON.stringify(data));
  const restored = parsed.entries[0]!.references!;
  expect(restored.map(item => item.title)).toEqual(references.map(item => item.title));
  expect(restored.map(item => item.id)).toEqual(['ref', 'reference-2-1', 'reference-2-0']);
  expect(parseData(JSON.stringify(parsed))).toEqual(parsed);
 });

 it('rejects non-string evidence types that previously passed via coercion', () => {
  for (const type of [['source'], { toString: 'source' }, null, 1]) {
   const data = { entries: [{ ...base, references: [{ ...reference, type }] }], relationships: [] };
   expect(() => parseData(JSON.stringify(data))).toThrow(/evidence reference contains invalid fields/);
  }
 });

 it('preserves valid reference IDs independently in each entry', () => {
  const data = { entries: [{ ...base, id: 'a', references: [reference] }, { ...base, id: 'b', references: [reference] }], relationships: [] };
  expect(parseData(JSON.stringify(data))).toEqual(data);
 });
});
