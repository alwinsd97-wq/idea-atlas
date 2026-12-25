import { describe, expect, it } from 'vitest';
import { clearDemo, connect, demoData, filterEntries, neighbors, parseData, removeEntry } from './model';
describe('Knowledge atlas rules',()=>{
 it('seeds clearly labeled demo entries',()=>{expect(demoData().entries.every(e=>e.demo)).toBe(true);expect(demoData().entries).toHaveLength(12);});
 it('removes entry relationships when deleting',()=>{const data=removeEntry(demoData(),'1');expect(data.entries.some(e=>e.id==='1')).toBe(false);expect(data.relationships.some(r=>r.source==='1'||r.target==='1')).toBe(false);});
 it('connects entries in both directions and prevents duplicate/self links',()=>{let data=demoData();data=connect(data,'1','2');expect(neighbors(data,'2').some(e=>e.id==='1')).toBe(true);expect(connect(data,'2','1').relationships).toHaveLength(data.relationships.length);expect(connect(data,'1','1')).toEqual(data);expect(connect(data,'1','missing')).toEqual(data);});
 it('clears demos without deleting personal entries',()=>{const data=demoData();const personal={...data.entries[0]!,id:'personal',demo:false};data.entries.push(personal);data.relationships.push({source:'personal',target:'1'});expect(clearDemo(data)).toEqual({entries:[personal],relationships:[]});});
 it('combines search, tags and entry type filters',()=>{expect(filterEntries(demoData().entries,'noticing','Idea','creativity').map(e=>e.id)).toEqual(['1']);expect(filterEntries(demoData().entries,'noticing','Project','creativity')).toHaveLength(0);});
 it('round trips saved knowledge and rejects invalid saved data',()=>{const data=demoData();expect(parseData(JSON.stringify(data))).toEqual(data);expect(()=>parseData('{}')).toThrow();});
});