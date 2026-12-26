import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import AtlasApp from '@/features/atlas/AtlasApp';
import type { GraphLayoutMode } from '@/features/atlas/layout2d';
export const Route=createFileRoute('/atlas')({ssr:false,validateSearch:z.object({q:z.string().optional(),type:z.string().optional(),tag:z.string().optional(),view:z.string().optional(),layout:z.enum(['3d','2d','radial']).optional()}),head:()=>({meta:[{title:'My atlas — IdeaAtlas'},{name:'description',content:'Explore your ideas and their connections in an interactive 3D knowledge atlas.'},{property:'og:title',content:'Explore your IdeaAtlas'},{property:'og:description',content:'An explorable universe of connected ideas.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:Atlas});
function Atlas(){
 const search=Route.useSearch();
 const navigate=Route.useNavigate();
 const onNavigate=(destination:'overview'|'atlas'|'library'|'tags')=>{
  if(destination==='atlas')return;
  void navigate({to:'/',search:destination==='overview'?{}:{view:destination},replace:true});
 };
 const onChangeLayout=(layout:GraphLayoutMode)=>{void navigate({to:'.',search:next=>({...next,layout}),replace:true});};
 return <AtlasApp fullscreen search={search} onSearch={next=>{void navigate({to:'.',search:next,replace:true});}} onNavigate={onNavigate} onChangeLayout={onChangeLayout}/>;
}