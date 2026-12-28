import {handlePlanetKey, type ViewControls} from './planetKeys';
import {useEffect,useId,useRef,useState} from 'react';
import * as THREE from 'three';
import type {World} from './types';
import {Minus,Plus,RotateCcw} from 'lucide-react';

const colors:Record<string,[number,number,number]>={ocean:[14,53,87],water:[14,53,87],river:[27,99,116],forest:[27,103,70],jungle:[20,101,62],grassland:[94,133,78],plains:[104,139,83],desert:[172,137,89],mountain:[103,112,114],tundra:[140,163,162],ice:[175,205,207],wetland:[43,102,91],snow:[190,213,211]};
function colorFor(b:string){const key=b.toLowerCase();return colors[key]??[68,111,89]}
function hash(v:number){const x=Math.sin(v*12.9898+7.124)*43758.5453;return x-Math.floor(x)}
function makeTexture(world:World|null){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d')!;
 const im=ctx.createImageData(c.width,c.height);const terrain=world?.terrain;
 const grid=new Map(terrain?.cells.map(x=>[x.x+','+x.y,x]));
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
   const u=x/c.width,v=y/c.height;
   const w=terrain?.width??48,h=terrain?.height??24;
   const tx=Math.min(w-1,Math.floor(u*w)),ty=Math.min(h-1,Math.floor(v*h));
   let biome:string;
   if(terrain){biome=grid.get(tx+','+ty)?.biome??'ocean'}else{
     const land=Math.sin(u*7.7*Math.PI)+.65*Math.cos(v*9*Math.PI+u*13)+.55*Math.sin(u*21+v*18);biome=land>.45?(v<.13||v>.86?'tundra':land>1.5?'mountain':v>.42&&v<.56?'desert':'forest'):'ocean';
   }
   const neighbor=(ax:number,ay:number)=>colorFor(grid.get(((ax+w)%w)+','+Math.min(h-1,Math.max(0,ay)))?.biome??biome);
   const gx=u*w-.5+Math.sin(x*.027+y*.015)*.35, gy=v*h-.5+Math.sin(x*.014-y*.024)*.35, ix=Math.floor(gx),iy=Math.floor(gy);
   const smooth=(a:number)=>a*a*(3-2*a), fx=smooth(gx-ix),fy=smooth(gy-iy);
   const a=neighbor(ix,iy),b=neighbor(ix+1,iy),d=neighbor(ix,iy+1),e=neighbor(ix+1,iy+1);
   const base=a.map((val,j)=>(val*(1-fx)+b[j]*fx)*(1-fy)+(d[j]*(1-fx)+e[j]*fx)*fy);
   const micro=hash(x+y*1024+(world?.seed??171))*.24-.12;
   const ridge=.16*Math.sin(x*.019+y*.045)+.10*Math.sin(x*.041-y*.029)+.045*Math.sin(x*.27-y*.19);
   const lat=Math.pow(Math.abs(v-.5)*2,5);
   const rsrc=grid.get(tx+','+ty)?.resource;
   const rich=typeof rsrc==='number'?Math.min(.25,Math.max(0,rsrc)*.002):.02;
   const m=1+micro+ridge+rich;
   const i=(x+y*c.width)*4;
   for(let j=0;j<3;j++)im.data[i+j]=Math.min(255,base[j]*m+lat*(j===0?42:56));
   im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);
 if(world&&terrain){for(const cr of world.creatures.slice(0,900)){const species=world.species.find(x=>x.id===cr.speciesId);if(!species)continue;ctx.fillStyle=species.color;ctx.globalAlpha=.88;ctx.beginPath();ctx.arc((cr.x+.5)/terrain.width*c.width,(cr.y+.5)/terrain.height*c.height,1.65,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}
 return c;
}
type Controls=ViewControls & {texture:(world:World|null)=>void};
export default function Planet({world}:{world:World|null}){
 const box=useRef<HTMLDivElement>(null),fallback=useRef<HTMLCanvasElement>(null),control=useRef<Controls|null>(null);
 const hintId=useId();
 const [webgl,setWebgl]=useState(true);
 const [motion,setMotion]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const activeMotion=useRef(motion);
 useEffect(()=>{
   const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
   const sync=()=>setMotion(!preference.matches);
   preference.addEventListener('change',sync);
   return ()=>preference.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{activeMotion.current=motion},[motion]);
 useEffect(()=>{
   if(!box.current)return;
   const element=box.current;
   let renderer:THREE.WebGLRenderer;
   try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch{setWebgl(false);return}
   const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,120);
   camera.position.set(0,.12,5.3);renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x06110f,0);
   element.appendChild(renderer.domElement); renderer.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none;cursor:grab;';
   const sphere=new THREE.SphereGeometry(1.48,64,48),texture=new THREE.CanvasTexture(makeTexture(null));texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   const material=new THREE.MeshStandardMaterial({map:texture,roughness:.82,metalness:.02,emissive:new THREE.Color('#0e3828'),emissiveIntensity:.12});
   const planet=new THREE.Mesh(sphere,material);planet.rotation.z=-.16;planet.rotation.y=-.55;scene.add(planet);
   const sun=new THREE.DirectionalLight(0xcffff1,3.3);sun.position.set(-4,3.5,4.5);scene.add(sun);scene.add(new THREE.AmbientLight(0x729cc4,.35));
   const blue=new THREE.DirectionalLight(0x6be5c5,.48);blue.position.set(3,-2,-3);scene.add(blue);
   const atmoGeo=new THREE.SphereGeometry(1.505,64,48);
   const atmoMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,
     uniforms:{glow:{value:new THREE.Color('#78c5ff')}},
     vertexShader:'varying vec3 vN; varying vec3 vP; void main(){vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.0);vP=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
     fragmentShader:'uniform vec3 glow; varying vec3 vN; varying vec3 vP; void main(){float a=pow(1.0-abs(dot(normalize(vN),normalize(vP))),3.2);gl_FragColor=vec4(glow,a*.88);}'});
   const atmosphere=new THREE.Mesh(atmoGeo,atmoMat);scene.add(atmosphere);
   const starPos=new Float32Array(650*3);
   for(let i=0;i<650;i++){const theta=hash(i*3+132)*2*Math.PI,phi=Math.acos(2*hash(i*3+28)-1),r=12+hash(i+4)*30;starPos[i*3]=r*Math.sin(phi)*Math.cos(theta);starPos[i*3+1]=r*Math.cos(phi);starPos[i*3+2]=r*Math.sin(phi)*Math.sin(theta)}
   const starsGeo=new THREE.BufferGeometry();starsGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));const starsMat=new THREE.PointsMaterial({color:0x7bb5a7,size:.09,transparent:true,opacity:.68});scene.add(new THREE.Points(starsGeo,starsMat));
   let frames=0,drag=false,px=0,py=0,dirty=true,visibility=true,prev=0;
   const resize=()=>{const w=element.clientWidth,h=element.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);dirty=true};
   const ro=new ResizeObserver(resize);ro.observe(element);resize();
   const io=new IntersectionObserver(xs=>{visibility=xs[0]?.isIntersecting??true});io.observe(element);
   const down=(e:PointerEvent)=>{drag=true;px=e.clientX;py=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);renderer.domElement.style.cursor='grabbing'};
   const rotate=(horizontal:number,vertical:number)=>{
     planet.rotation.y+=horizontal;
     planet.rotation.x=Math.max(-1.25,Math.min(1.25,planet.rotation.x+vertical));
     dirty=true;
   };
   const move=(e:PointerEvent)=>{if(drag){rotate((e.clientX-px)*.007,(e.clientY-py)*.005);px=e.clientX;py=e.clientY}};
   const up=()=>{drag=false;renderer.domElement.style.cursor='grab'};
   const lose=(event:Event)=>{event.preventDefault();setWebgl(false)};
   renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);renderer.domElement.addEventListener('webglcontextlost',lose);
   control.current={rotate,zoom:(by)=>{camera.position.z=Math.max(4.05,Math.min(7.5,camera.position.z+by));dirty=true},reset:()=>{planet.rotation.set(0,-.55,-.16);camera.position.z=5.3;dirty=true},texture:(newWorld)=>{texture.image=makeTexture(newWorld);texture.needsUpdate=true;dirty=true}};

   const step=(t:number)=>{frames=requestAnimationFrame(step);if(!visibility||document.hidden||t-prev<30)return;prev=t;if(!drag&&activeMotion.current){planet.rotation.y+=.0018;dirty=true}if(dirty){renderer.render(scene,camera);dirty=false}};
   frames=requestAnimationFrame(step);
   return()=>{cancelAnimationFrame(frames);ro.disconnect();io.disconnect();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerup',up);renderer.domElement.removeEventListener('pointercancel',up);renderer.domElement.removeEventListener('webglcontextlost',lose);renderer.domElement.remove();sphere.dispose();material.dispose();texture.dispose();atmoGeo.dispose();atmoMat.dispose();starsGeo.dispose();starsMat.dispose();renderer.dispose();control.current=null;};
 },[]);
 useEffect(()=>{control.current?.texture(world);if(fallback.current){const c=fallback.current,ctx=c.getContext('2d');if(ctx){
  const t=makeTexture(world),data=t.getContext('2d')!.getImageData(0,0,t.width,t.height).data;
  const W=c.width,H=c.height,R=H*.445,im=ctx.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const nx=(x-W*.52)/R,ny=(H*.48-y)/R,q=nx*nx+ny*ny,i=(x+y*W)*4;
   if(q>1.09)continue;
   if(q>1){const a=Math.exp(-(Math.sqrt(q)-1)*80);im.data[i]=88;im.data[i+1]=192;im.data[i+2]=255;im.data[i+3]=a*170;continue}
   const nz=Math.sqrt(1-q),u=(Math.atan2(nx,nz)/(2*Math.PI)+.61)%1,v=.5-Math.asin(ny)/Math.PI;
   const tx=Math.floor(u*t.width),ty=Math.min(t.height-1,Math.floor(v*t.height)),k=(tx+ty*t.width)*4;
   const light=Math.max(0,-nx*.65+ny*.37+nz*.66),diffuse=.07+.95*Math.pow(light,.68);
   const p=tx*.032+Math.sin(ty*.032)*3, r=ty*.034+Math.sin(tx*.019)*2;
   const noise=Math.sin(p)*.44+Math.sin(r)*.34+Math.sin(p*2.17+r*1.38)*.15+Math.sin(p*4.17-r*3.4)*.07;
   const cloud=Math.max(0,(noise-.36)*.95)*(.65+.35*Math.sin(v*Math.PI));
   const rim=Math.pow(1-nz,4)*(.22+.7*light);
   const shine=data[k+2]>data[k+1]?Math.pow(Math.max(0,-nx*.36+ny*.22+nz*.91),34)*light*30:0;
   for(let j=0;j<3;j++)im.data[i+j]=Math.min(255,(data[k+j]*(1-cloud)+[219,234,242][j]*cloud)*diffuse+rim*[45,145,238][j]+shine);
   im.data[i+3]=255;
  }
  ctx.clearRect(0,0,W,H);ctx.putImageData(im,0,0);
 } }},[world,webgl]);
 return <div className="planet-stage" role="group" aria-label={world?'Interactive visual representation of world terrain':'Illustrative planet preview. No live simulation data.'}>
 <div className="planet-orbit orbit-one"/><div className="planet-orbit orbit-two"/><div className="planet-orbit orbit-three"/>
 <div ref={box} className={'planet-render '+(!webgl?'hidden':'')}
   role="group" aria-label="Planet explorer" tabIndex={webgl?0:undefined}
   aria-describedby={webgl?hintId:undefined}
   onKeyDown={event=>{
     if(control.current && handlePlanetKey(event,control.current)) event.preventDefault();
   }}/>
 {webgl&&<span className="planet-hint" id={hintId}>Arrow keys rotate · + / − zoom · Home resets</span>}
 {!webgl&&<canvas className="planet-fallback" ref={fallback} width={920} height={660} aria-label="Shaded planetary terrain (2D fallback)"/>}
 <div className="planet-crosshair">✦</div>
 <div className="planet-tag"><span/> {world?'SYNCHRONIZED TERRAIN':'PLANET CONCEPT'}</div>
 <div className="planet-controls" role="group" aria-label="Planet controls">{webgl&&<><button aria-label="Zoom in" onClick={()=>control.current?.zoom(-.3)}><Plus size={16}/></button><button aria-label="Zoom out" onClick={()=>control.current?.zoom(.3)}><Minus size={16}/></button><button aria-label="Reset planet view" onClick={()=>control.current?.reset()}><RotateCcw size={15}/></button><button className="text-control" aria-label={motion?'Pause rotation':'Start rotation'} onClick={()=>setMotion(x=>!x)}>{motion?'Pause':'Start'}</button></>}{!webgl&&<span>PLANET RENDER</span>}</div>
 </div>
}
