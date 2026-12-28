import React,{useId,useMemo} from 'react';
import {type Asset,type CityWorld,type Placement,type Plan,type Plot} from './city-model';
type Props={world:CityWorld|null;property:Plot|null;assets:Asset[];preview:Plan|null;selected:string|null;onPlot:(p:Plot)=>void;onPosition:(x:number,z:number)=>void;onPlacement:(p:Placement)=>void};
type P=[number,number,number];
type Project=(x:number,y:number,z:number)=>[number,number];
const tint=(c:string,k:number)=>{if(!/^#[a-f\d]{6}$/i.test(c))return c;const n=parseInt(c.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.min(255,Math.max(0,Math.round(v*k))).toString(16).padStart(2,'0')).join('')};
const rand=(i:number)=>{const n=Math.sin(i*51.23+4.36)*12912.234;return n-Math.floor(n)};
function points(project:Project,ps:P[]){return ps.map(([x,y,z])=>project(x,y,z).join(',')).join(' ')}
function Ground({project,x,z,w,d,y=0,fill,stroke,strokeWidth=1,children}:{project:Project;x:number;z:number;w:number;d:number;y?:number;fill:string;stroke?:string;strokeWidth?:number;children?:React.ReactNode}){return <g><polygon points={points(project,[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]])} fill={fill} stroke={stroke} strokeWidth={strokeWidth}/>{children}</g>}
function Box({project,x,z,w,d,y=0,h,fill,roof,edge='#53625d',opacity=1}:{project:Project;x:number;z:number;w:number;d:number;y?:number;h:number;fill:string;roof?:string;edge?:string;opacity?:number}){
 const a:P=[x,y,z],b:P=[x+w,y,z],c:P=[x+w,y,z+d],e:P=[x,y,z+d],A:P=[x,y+h,z],B:P=[x+w,y+h,z],C:P=[x+w,y+h,z+d],E:P=[x,y+h,z+d];
 return <g opacity={opacity} stroke={edge} strokeWidth=".35" strokeLinejoin="round"><polygon points={points(project,[e,c,C,E])} fill={tint(fill,.76)}/><polygon points={points(project,[b,c,C,B])} fill={tint(fill,.58)}/><polygon points={points(project,[A,B,C,E])} fill={roof||tint(fill,1.1)}/></g>
}
function Front({project,x,z,y,w,h,fill,stroke='#52655f'}:{project:Project;x:number;z:number;y:number;w:number;h:number;fill:string;stroke?:string}){return <polygon points={points(project,[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]])} fill={fill} stroke={stroke} strokeWidth=".5"/>}
function Side({project,x,z,y,d,h,fill,stroke='#53635d'}:{project:Project;x:number;z:number;y:number;d:number;h:number;fill:string;stroke?:string}){return <polygon points={points(project,[[x,y,z],[x,y,z+d],[x,y+h,z+d],[x,y+h,z]])} fill={fill} stroke={stroke} strokeWidth=".5"/>}
function Tree({p,x,z,s=1,seed=1}:{p:Project;x:number;z:number;s?:number;seed?:number}){
 const [gx,gy]=p(x,0,z),[cx,cy]=p(x,2.6*s,z); const c=seed%3===0?'#7d9b65':seed%3===1?'#547d64':'#678c64';
 return <g><ellipse cx={gx+7*s} cy={gy+3*s} rx={17*s} ry={5*s} fill="#365144" opacity=".20"/><path d={`M${gx-1.4*s} ${gy}l${1.2*s} ${-23*s}h${2.8*s}l${.6*s} ${23*s}Z`} fill="#725944"/><ellipse cx={cx} cy={cy+3*s} rx={11*s} ry={14*s} fill={tint(c,.76)}/><ellipse cx={cx-6*s} cy={cy-1*s} rx={8*s} ry={10*s} fill={c}/><ellipse cx={cx+4*s} cy={cy-5*s} rx={9*s} ry={11*s} fill={tint(c,1.19)}/><ellipse cx={cx-2*s} cy={cy-13*s} rx={7*s} ry={7*s} fill={tint(c,1.33)}/><ellipse cx={cx+4*s} cy={cy+8*s} rx={8*s} ry={5*s} fill={tint(c,.9)}/></g>
}
function Villa({p,x,z,seed=0,scale=1,glass}:{p:Project;x:number;z:number;seed?:number;scale?:number;glass:string}){
 const pp:Project=(a,b,c)=>p(x+a*scale,b*scale,z+c*scale);const stone=seed%2===0?'#dbd9c9':'#e7dfd1',roof=seed%3===0?'#c6a67a':'#e3d8c0';const window=glass;
 return <g>
 <Ground project={pp} x={-1.8} z={-1.8} w={13.3} d={12.2} fill="#94ac7b" stroke="#acb98d"/>
 <Ground project={pp} x={-1.5} z={-1.4} w={11.7} d={9.7} fill="#d7d4be" stroke="#a6ad95"/>
 <Ground project={pp} x={-1.1} z={8.3} w={4.3} d={1.7} fill="#b4b7a6"/>
 <Ground project={pp} x={7.3} z={-1.1} w={3.9} d={7.4} fill="#bec7ad"/>
 <Ground project={pp} x={8.2} z={-0.6} w={2.4} d={5.7} fill="#398e9f" stroke="#e3efe2" strokeWidth={2}/>
 <Ground project={pp} x={8.33} z={-.46} w={2.14} d={5.45} fill="#56b5be" stroke="#8ad6d1" strokeWidth={1}/>
 {[0,1,2,3,4].map(i=><Ground key={i} project={pp} x={8.37} z={.2+i} w={1.9} d={.05} fill="#d1f3e2"/>)}
 <Ground project={pp} x={8.0} z={6.8} w={2.5} d={1.9} fill="#9b8971"/>
 <Ground project={pp} x={-1.1} z={-.9} w={8.8} d={8.1} fill="#586e5d" y={.06}/>
 <Box project={pp} x={-.65} z={-.5} w={8.15} d={7.2} h={.15} fill="#d6cdb4"/>
 <Box project={pp} x={0} z={0} w={7.25} d={6.7} h={2.85} fill={stone} roof="#b2b4a7"/>
 <Front project={pp} x={.38} z={6.71} y={.3} w={4.72} h={2.16} fill={window}/>
 <Side project={pp} x={7.26} z={.47} y={.32} d={3.3} h={2.12} fill={window}/>
 <Side project={pp} x={7.27} z={4.2} y={.32} d={1.95} h={2.12} fill="#735d46"/>
 {[1.55,2.72,3.9].map(n=><Front key={n} project={pp} x={n} z={6.72} y={.28} w={.085} h={2.18} fill="#b9c6c0" stroke="#adc5c2"/>)}
 {[1.55,2.68].map(n=><Side key={n} project={pp} x={7.28} z={n} y={.29} d={.08} h={2.17} fill="#afc0ba" stroke="#afc0ba"/>)}
 <Front project={pp} x={5.5} z={6.72} y={.2} w={1.26} h={2.34} fill="#876e51"/>
 {[.3,.6,.9].map(n=><Front key={n} project={pp} x={5.5+n} z={6.73} y={.2} w={.045} h={2.34} fill="#b69b75"/>)}
 <Box project={pp} x={-.38} z={-.4} w={8} d={7.48} y={2.85} h={.27} fill="#787f75" roof={roof}/>
 <Box project={pp} x={.27} z={.43} w={5.95} d={4.45} y={3.12} h={2.38} fill={stone} roof="#d9d2bd"/>
 <Front project={pp} x={.65} z={4.89} y={3.42} w={4.95} h={1.76} fill={window}/>
 {[1.8,3,4.2].map(n=><Front key={n} project={pp} x={n} z={4.9} y={3.4} w={.07} h={1.8} fill="#c1cfca" stroke="#c1cfca"/>)}
 <Side project={pp} x={6.23} z={.9} y={3.46} d={3.45} h={1.6} fill={window}/>
 <Box project={pp} x={-.02} z={.16} w={6.55} d={4.95} y={5.5} h={.24} fill="#606b64" roof="#ddd1b2"/>
 <Ground project={pp} x={.35} z={.55} w={5.82} d={4.24} y={5.76} fill="#d1c8ab" stroke="#989a87"/>
 {seed%3===0?<g><Ground project={pp} x={.65} z={.9} w={2.85} d={2.5} y={5.79} fill="#456974" stroke="#edead9"/>{[1.35,2.05,2.75].map(n=><Ground key={n} project={pp} x={n} z={.9} w={.045} d={2.5} y={5.80} fill="#a9bfc0"/>)}{[1.75,2.55].map(n=><Ground key={n} project={pp} x={.65} z={n} w={2.85} d={.045} y={5.81} fill="#a9bfc0"/>)}</g>:<><Ground project={pp} x={.72} z={.95} w={2.8} d={1.6} y={5.8} fill="#7a9d71"/><Box project={pp} x={4.2} z={.9} w={1.35} d={.9} y={5.76} h={.3} fill="#bcb6a0"/></>}

 <Ground project={pp} x={.65} z={5.35} w={5.55} d={1.23} y={3.15} fill="#a98765"/>
 <Front project={pp} x={.65} z={6.6} y={3.15} w={5.55} h={.65} fill="#9cc4c5" stroke="#e0f0e5"/>
 <Side project={pp} x={6.2} z={5.35} y={3.15} d={1.25} h={.65} fill="#80abb2" stroke="#d1e8df"/>
 <Box project={pp} x={.85} z={5.6} w={1.45} d={.65} y={3.17} h={.34} fill="#bdb6a0"/>
 <Ground project={pp} x={.2} z={7.2} w={2.4} d={.3} fill="#e8e3cf"/>
 <Ground project={pp} x={.25} z={7.52} w={2.4} d={.3} fill="#c5c5b3"/>
 <Tree p={pp} x={-1.02} z={.3} s={.85} seed={seed}/>
 <Tree p={pp} x={10.9} z={-1} s={1} seed={seed+1}/>
 <Tree p={pp} x={10.85} z={8.1} s={.82} seed={seed+3}/>
 <Tree p={pp} x={-1.2} z={8.2} s={.72} seed={seed+2}/>
 </g>
}
function Park({p,x,z,seed}:{p:Project;x:number;z:number;seed:number}){return <g><Ground project={p} x={x} z={z} w={20} d={20} fill="#91a678" stroke="#bac2a4"/>
 <Ground project={p} x={x+1} z={z+1} w={18} d={18} fill="#9caf83" stroke="#8d9f77"/>
 <Ground project={p} x={x+9} z={z+1} w={1.7} d={18} fill="#cfccb5"/>
 <Ground project={p} x={x+1} z={z+9} w={18} d={1.7} fill="#cfccb5"/>
 <Ground project={p} x={x+7.3} z={z+7.3} w={5.4} d={5.4} fill="#d4d2bd" stroke="#b7b9a2"/>
 <Ground project={p} x={x+8.15} z={z+8.15} w={3.7} d={3.7} fill="#69abb2" stroke="#f0e7c8" strokeWidth={1.5}/>
 <Box project={p} x={x+9.65} z={z+9.65} w={.7} d={.7} h={.8} fill="#bbc4b5"/>
 {Array.from({length:11},(_,i)=>{const u=(i%4)*4.5+2.1,v=Math.floor(i/4)*6.4+2.5;return <Tree key={i} p={p} x={x+u} z={z+v} s={.75+rand(seed+i)*.45} seed={seed+i}/>})}</g>}
function ActualAsset({p,asset,obj,plot,selected,ghost,onSelect,glass}:{p:Project;asset:Asset;obj:Placement|Plan;plot:Plot;selected:boolean;ghost?:boolean;onSelect?:()=>void;glass:string}){
 const sx=asset.size.x*obj.scale.x,sz=asset.size.z*obj.scale.z,sy=asset.size.y*obj.scale.y;const swapped=obj.rotation.y%180!==0;const w=swapped?sz:sx,d=swapped?sx:sz;const x=plot.x+obj.position.x-w/2,z=plot.z+obj.position.z-d/2,y=obj.position.y;
 const col=asset.color,fill=ghost?'#e9cb86':col;const pp:Project=(a,b,c)=>p(x+a,y+b,z+c);
 let shape:React.ReactNode;
 switch(asset.id){
 case 'tree':shape=<Tree p={pp} x={w/2} z={d/2} s={Math.max(.5,sy/2.6)} seed={1}/>;break;
 case 'pool':shape=<><Box project={pp} x={0} z={0} w={w} d={d} h={.12} fill="#dedbc4"/><Ground project={pp} x={w*.08} z={d*.08} w={w*.84} d={d*.84} y={.14} fill="#429eae" stroke="#8ed8d1"/><Ground project={pp} x={w*.18} z={d*.20} w={w*.55} d={.05} y={.15} fill="#a2e5dc"/></>;break;
 case 'window':shape=<><Box project={pp} x={0} z={0} w={w} d={d} h={sy} fill="#7f9796"/>{w>=d?<><Front project={pp} x={w*.09} z={d+.01} y={sy*.10} w={w*.82} h={sy*.80} fill={glass}/><Front project={pp} x={w*.48} z={d+.02} y={sy*.10} w={w*.04} h={sy*.80} fill="#d4e2db"/></>:<Side project={pp} x={w+.01} z={d*.09} y={sy*.10} d={d*.82} h={sy*.80} fill={glass}/>}</>;break;
 case 'door':shape=<><Box project={pp} x={0} z={0} w={w} d={d} h={sy} fill="#91704f"/>{w>=d?<Front project={pp} x={w*.14} z={d+.01} y={sy*.08} w={w*.72} h={sy*.86} fill="#71543b"/>:<Side project={pp} x={w+.01} z={d*.14} y={sy*.08} d={d*.72} h={sy*.86} fill="#71543b"/>}</>;break;
 case 'bed':case 'sofa':shape=<><Box project={pp} x={0} z={0} w={w} d={d} h={sy*.35} fill="#b5a388"/><Box project={pp} x={0} z={0} w={w} d={d*.22} y={sy*.35} h={sy*.65} fill={fill}/><Box project={pp} x={w*.12} z={d*.24} w={w*.76} d={d*.66} y={sy*.35} h={sy*.12} fill="#e1d7bd"/>{asset.id==='bed'&&<Box project={pp} x={w*.16} z={d*.26} w={w*.65} d={d*.19} y={sy*.48} h={sy*.07} fill="#eee8d8"/>}</>;break;
 case 'table':case 'chair':shape=<>{[.13,.87].flatMap(a=>[.13,.87].map(b=><Box key={a+'-'+b} project={pp} x={w*a-.04} z={d*b-.04} w={.08} d={.08} h={sy*.68} fill="#735f46"/>))}<Box project={pp} x={0} z={0} w={w} d={d} y={sy*.68} h={sy*.12} fill={fill}/>{asset.id==='chair'&&<Box project={pp} x={0} z={0} w={w} d={d*.12} y={sy*.8} h={sy*.2} fill={fill}/>}</>;break;
 case 'stairs':shape=<>{Array.from({length:5},(_,i)=><Box key={i} project={pp} x={0} z={i*d/5} w={w} d={d/5} h={sy*(i+1)/5} fill={fill}/>)}</>;break;
 case 'lamp':shape=<><Box project={pp} x={w*.1} z={d*.1} w={w*.8} d={d*.8} h={.1} fill="#555e55"/><Box project={pp} x={w*.45} z={d*.45} w={Math.max(.04,w*.1)} d={Math.max(.04,d*.1)} h={sy*.74} fill="#58665d"/><Box project={pp} x={w*.15} z={d*.15} w={w*.7} d={d*.7} y={sy*.74} h={sy*.26} fill="#e4c77a"/></>;break;
 default:shape=<Box project={pp} x={0} z={0} w={w} d={d} h={sy} fill={fill}/>;
 }
 return <g role={onSelect?'button':undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?'Inspect '+asset.name:undefined} onClick={onSelect} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect?.()}}} className={onSelect?'iso-click':''} opacity={ghost?.72:1}>{(ghost||selected)&&<Ground project={pp} x={-.22} z={-.22} w={w+.44} d={d+.44} fill={ghost?'#dfbf77':'#a8ca92'} stroke="#f8e0a0" strokeWidth={2}/>} {shape}</g>
}
export default function IsometricCity(p:Props){
 const id=useId().replace(/:/g,'');const glass='url(#'+id+'glass)';const base={x:p.property?.x??0,z:p.property?.z??0};const center={x:base.x+10,z:base.z+10};
 const k=9.4,l=4.8,h=16;const project:Project=(x,y,z)=>[460+(x-center.x-z+center.z)*k,342+(x-center.x+z-center.z)*l-y*h];
 const registered=p.world?.plots??[];const plots=p.property&&!registered.some(q=>q.id===p.property!.id)?[...registered,p.property]:registered;
 const nearPlots=plots.filter(q=>Math.abs(q.x-center.x)<70&&Math.abs(q.z-center.z)<70);
 const concept=useMemo(()=>Array.from({length:25},(_,i)=>({x:base.x+(i%5-2)*24,z:base.z+(Math.floor(i/5)-2)*24,seed:i,park:i!==12&&(i%6===0||i===7||i===17)})),[base.x,base.z]);
 const land=concept.filter(q=>!nearPlots.some(r=>q.x<r.x+r.width&&q.x+20>r.x&&q.z<r.z+r.depth&&q.z+20>r.z));
 const buildings: {key:string;depth:number;node:React.ReactNode}[]=[];
 for(const q of land){buildings.push({key:'concept'+q.seed,depth:q.x+q.z+8,node:q.park?<Park p={project} x={q.x} z={q.z} seed={q.seed}/>:<Villa p={project} x={q.x+4} z={q.z+3} seed={q.seed} scale={q.seed===12?1.42:1.26} glass={glass}/>})}
 for(const obj of p.world?.assets??[]){const asset=p.assets.find(a=>a.id===obj.assetId),plot=nearPlots.find(q=>q.id===obj.propertyId);if(asset&&plot)buildings.push({key:obj.id,depth:plot.x+plot.z+obj.position.x+obj.position.z,node:<ActualAsset p={project} asset={asset} obj={obj} plot={plot} selected={obj.id===p.selected} onSelect={()=>p.onPlacement(obj)} glass={glass}/>})}
 if(p.preview&&p.property){const asset=p.assets.find(a=>a.id===p.preview!.assetId);if(asset)buildings.push({key:'preview',depth:p.property.x+p.property.z+p.preview.position.x+p.preview.position.z+.01,node:<ActualAsset p={project} asset={asset} obj={p.preview} plot={p.property} selected={false} ghost glass={glass}/>})}
 const plotClick=(q:Plot,e?:React.MouseEvent<SVGGElement>)=>{p.onPlot(q);if(e&&q.id===p.property?.id){const svg=e.currentTarget.ownerSVGElement,ctm=svg?.getScreenCTM();if(svg&&ctm){const pos=svg.createSVGPoint();pos.x=e.clientX;pos.y=e.clientY;const point=pos.matrixTransform(ctm.inverse());const dx=(point.x-460)/k,dz=(point.y-342)/l;const x=(dx+dz)/2+center.x-q.x,z=(dz-dx)/2+center.z-q.z;p.onPosition(Math.max(0,Math.min(q.width,Math.round(x*2)/2)),Math.max(0,Math.min(q.depth,Math.round(z*2)/2)))}}};
 return <svg className="city-iso city-iso-rich" viewBox="0 0 920 680" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Interactive architectural isometric city. Surroundings are illustrative; selectable registered parcels and their construction are live server data.">
 <defs><linearGradient id={id+'sky'} x1="0" y1="0" x2=".6" y2="1"><stop stopColor="#c3d5d0"/><stop offset=".48" stopColor="#b8cab6"/><stop offset="1" stopColor="#809d83"/></linearGradient><linearGradient id={id+'base'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a6b89a"/><stop offset=".62" stopColor="#889f82"/><stop offset="1" stopColor="#647e6e"/></linearGradient><linearGradient id={id+'glass'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b9e3dd"/><stop offset=".28" stopColor="#8fbac0"/><stop offset=".52" stopColor="#487d8b"/><stop offset="1" stopColor="#325b65"/></linearGradient><linearGradient id={id+'road'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#65716d"/><stop offset="1" stopColor="#4e615d"/></linearGradient><linearGradient id={id+'fade'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d6e7df" stopOpacity=".32"/><stop offset=".3" stopColor="#d1e2d7" stopOpacity=".03"/><stop offset="1" stopColor="#183c30" stopOpacity=".06"/></linearGradient><pattern id={id+'ground'} width="16" height="13" patternUnits="userSpaceOnUse"><path d="M1 4h1M9 8h1M14 2h1" stroke="#e0e7c5" strokeOpacity=".22" strokeWidth=".85"/></pattern></defs>
 <rect width="920" height="680" fill={'url(#'+id+'sky)'}/><Ground project={project} x={base.x-75} z={base.z-75} w={170} d={170} fill={'url(#'+id+'base)'}/>
 <Ground project={project} x={base.x-75} z={base.z-75} w={170} d={170} fill={'url(#'+id+'ground)'}/>
 {Array.from({length:7},(_,i)=>{const v=(i-3)*24;const x=base.x+v-4,z=base.z+v-4;return <g key={i}><Ground project={project} x={x-.9} z={base.z-75} w={5.8} d={170} fill="#d3d6bd"/><Ground project={project} x={x} z={base.z-75} w={4} d={170} fill={'url(#'+id+'road)'}/><Ground project={project} x={base.x-75} z={z-.9} w={170} d={5.8} fill="#d3d6bd"/><Ground project={project} x={base.x-75} z={z} w={170} d={4} fill={'url(#'+id+'road)'}/>{Array.from({length:40},(_,j)=>{const s=-72+j*4;return <g key={j}><Ground project={project} x={x+1.96} z={base.z+s} w={.08} d={1.7} fill="#c8c7ab"/><Ground project={project} x={base.x+s} z={z+1.96} w={1.7} d={.08} fill="#c8c7ab"/></g>})}</g>})}
 {concept.map(q=><Ground key={q.seed} project={project} x={q.x} z={q.z} w={20} d={20} fill="#a6b28b" stroke="#d6d9be" strokeWidth={.8}/>)}
 {nearPlots.map(q=>{const own=q.id===p.property?.id;return <g key={q.id} role="button" tabIndex={0} aria-label={own?'Select your registered plot':'Inspect registered plot '+q.id} className="iso-click city-plot" onClick={e=>plotClick(q,e)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();plotClick(q)}}}><Ground project={project} x={q.x} z={q.z} w={q.width} d={q.depth} fill={own?'#b5c28d':'#9dad83'} stroke={own?'#fff0bb':'#e3e9d0'} strokeWidth={2.3}/>{Array.from({length:Math.floor(q.width/2)-1},(_,i)=><Ground key={'x'+i} project={project} x={q.x+(i+1)*2} z={q.z} w={.025} d={q.depth} fill="#d4deb5"/>)}{Array.from({length:Math.floor(q.depth/2)-1},(_,i)=><Ground key={'z'+i} project={project} x={q.x} z={q.z+(i+1)*2} w={q.width} d={.025} fill="#d4deb5"/>)}{(()=>{const [x,y]=project(q.x+q.width/2,.08,q.z+q.depth/2);return <g pointerEvents="none"><rect x={x-51} y={y-11} width="102" height="21" rx="5" fill="#344f43" opacity=".88"/><text x={x} y={y+3} fill="#eaf1d8" textAnchor="middle" fontSize="9.1" letterSpacing=".7">{own?'YOUR PARCEL':'REGISTERED PLOT'}</text></g>})()}</g>})}
 {buildings.sort((a,b)=>a.depth-b.depth).map(b=><g key={b.key}>{b.node}</g>)}
 <rect width="920" height="680" fill={'url(#'+id+'fade)'} pointerEvents="none"/>
 </svg>
}
