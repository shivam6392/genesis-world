import {useCallback,useEffect,useRef,useState} from 'react';
import {asWorld,type World,type Draft} from './types';
const BASE=(import.meta.env.VITE_API_URL||'').replace(/\/$/,'');
export const apiEndpoint=(path:string)=>BASE+path;
export async function getJson<T>(path:string, init?:RequestInit):Promise<T> {
 const response=await fetch(apiEndpoint(path),{cache:'no-store',...init});
 if(!response.ok){let message='Request failed ('+response.status+')';try{const body=await response.json();message=body.error||body.message||message}catch{/* ignore response body */} throw new Error(String(message))}
 return response.json() as Promise<T>;
}
export function useWorld(){
 const [health,setHealth]=useState<{guestPublish?:boolean;persistence?:string;status?:string;mode?:string}|null>(null);
 const [world,setWorld]=useState<World|null>(null),[status,setStatus]=useState<'connecting'|'live'|'offline'>('connecting'),[error,setError]=useState('');
 const alive=useRef(true);
 const refresh=useCallback(async()=>{
   try {void getJson<{guestPublish?:boolean;persistence?:string;status?:string;mode?:string}>('/api/health').then(h=>{if(alive.current)setHealth(h)}).catch(()=>{});const data=asWorld(await getJson<unknown>('/api/world'));if(!data)throw new Error('The server sent an invalid world snapshot.');if(alive.current){setWorld(data);setStatus('live');setError('')}}
   catch(e){if(alive.current){setStatus('offline');setError(e instanceof Error?e.message:'Could not connect to the simulation.')}}
 },[]);
 useEffect(()=>{alive.current=true;void refresh();let stream:EventSource|undefined;let timer:number|undefined;let lastStream=0;let lastFallback=Date.now();
   const fallback=()=>{const now=Date.now();if(now-lastFallback>15000){lastFallback=now;void refresh()}};
   try{stream=new EventSource(apiEndpoint('/api/events'));const receive=(event:MessageEvent)=>{try{const raw=JSON.parse(event.data);const data=asWorld(raw.world??raw.snapshot??raw);if(data&&alive.current){lastStream=Date.now();setWorld(data);setStatus('live');setError('')}}catch{/* unrelated events */}};
      stream.onmessage=receive;stream.addEventListener('snapshot',receive);stream.addEventListener('world',receive);stream.onerror=fallback;
   }catch{/* polling remains active */}
   timer=window.setInterval(()=>{if(Date.now()-lastStream>45000)fallback()},30000);
   return()=>{alive.current=false;stream?.close();if(timer)window.clearInterval(timer)};
 },[refresh]);
 return {world,status,error,refresh,health};
}
export async function publishSpecies(draft:Draft){return getJson('/api/species',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...draft,name:draft.name.trim(),description:draft.description.trim()})})}
