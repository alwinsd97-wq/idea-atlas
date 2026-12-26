import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import AtlasApp from '@/features/atlas/AtlasApp';
import type { GraphLayoutMode } from '@/features/atlas/layout2d';
export const Route=createFileRoute('/')({ssr:false,validateSearch:z.object({q:z.string().optional(),type:z.string().optional(),tag:z.string().optional(),view:z.string().optional(),layout:z.enum(['3d','2d','radial']).optional()}),head:()=>({meta:[{title:'IdeaAtlas — A universe of your own making'},{name:'description',content:'Capture your ideas, connect your thinking, and explore your personal knowledge universe.'},{property:'og:title',content:'IdeaAtlas — Your knowledge, connected'},{property:'og:description',content:'A personal space for ideas, discoveries, and unexpected connections.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:Home});
function Home(){
 const search=Route.useSearch();
 const navigate=Route.useNavigate();
 const onNavigate=(destination:'overview'|'atlas'|'library'|'tags')=>{
  if(destination==='atlas'){void navigate({to:'/atlas'});return;}
  void navigate({to:'/',search:destination==='overview'?{}:{view:destination},replace:true});
 };
 const onChangeLayout=(layout:GraphLayoutMode)=>{void navigate({to:'/atlas',search:{layout}});};
 return <AtlasApp search={search} onSearch={next=>{void navigate({to:'.',search:next,replace:true});}} onNavigate={onNavigate} onChangeLayout={onChangeLayout}/>;
}