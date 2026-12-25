import { useEffect, useState } from 'react';
import { demoData, parseData, STORAGE_KEY, type AtlasData } from './model';
export function useAtlas(){
 const [data,setData]=useState<AtlasData>({entries:[],relationships:[]});
 const [ready,setReady]=useState(false); const [error,setError]=useState('');
 useEffect(()=>{try {const raw=localStorage.getItem(STORAGE_KEY);setData(raw?parseData(raw):demoData());}catch{setError('Your saved atlas could not be read. Demo content is shown; reset it to start fresh.');setData(demoData());}setReady(true);},[]);
 function update(next:AtlasData){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));setData(next);setError('');}catch{setError('Your browser could not save this change. Free up storage or allow local storage and try again.');}}
 useEffect(()=>{if(ready&&!error&&localStorage.getItem(STORAGE_KEY)===null){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}catch{setError('Local storage is unavailable. Changes cannot be saved in this browser.');}}},[ready,data,error]);
 return {data,update,ready,error};
}