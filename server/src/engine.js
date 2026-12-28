/** GENESIS: bounded, deterministic artificial-life simulation.
 * All random decisions consume state.rng. No wall clock or external inputs enter a tick.
 */
export const LIMITS = Object.freeze({width:48,height:24,creatures:1200,species:64,history:180,events:80,initial:18});
export const GENOME = Object.freeze({speed:[.5,3],size:[.5,3],metabolism:[.5,2],fertility:[.1,2],resilience:[.5,2]});
const DIETS = new Set(['herbivore','carnivore','omnivore']);
const BIOMES = ['ocean','forest','grassland','desert','mountain','tundra'];
const CAP = {ocean:0,forest:100,grassland:85,desert:25,mountain:38,tundra:44};
const REGEN = {ocean:0,forest:4.5,grassland:3.7,desert:.8,mountain:1.5,tundra:1.6};
const SEASONS = ['Spring','Summer','Autumn','Winter'];
export const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
export const round = x=> Math.round(x*1000)/1000 || 0;
const wrap = (x,w) => ((x%w)+w)%w;
const isObject = x => x!==null && typeof x==='object' && !Array.isArray(x);
const own = (x,key) => Object.prototype.hasOwnProperty.call(x,key);
export class ValidationError extends Error {
  constructor(message){super(message);this.name='ValidationError';}
}
export function random(state){
  state.rng=(state.rng+0x6D2B79F5)>>>0;
  let t=state.rng;
  t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
}
const randint=(s,n)=>Math.floor(random(s)*n);
const average=(a)=>a.length?a.reduce((sum,x)=>sum+x,0)/a.length:0;
function addEvent(s,type,message){
  s.events.unshift({id:'event-'+s.nextEvent++,tick:s.tick,type,message});
  if(s.events.length>LIMITS.events)s.events.length=LIMITS.events;
}
export function validateSpecies(payload){
  if(!isObject(payload))throw new ValidationError('Species must be a JSON object.');
  const permitted=new Set(['name','color','diet','genome','description']);
  if(Object.keys(payload).some(k=>!permitted.has(k)))throw new ValidationError('Unknown species field.');
  const {name,color,diet,genome,description=''}=payload;
  if(typeof name!=='string'||name.trim().length<2||name.trim().length>36||!/^\p{L}[\p{L}\p{N} ._’'-]*$/u.test(name.trim()))throw new ValidationError('Name must be 2–36 characters (letters, digits, spaces, ._’ -).');
  if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))throw new ValidationError('Use a six-digit hex color.');
  if(!DIETS.has(diet))throw new ValidationError('Diet must be herbivore, carnivore, or omnivore.');
  if(typeof description!=='string'||description.length>280||/[\u0000-\u001f\u007f]/.test(description))throw new ValidationError('Description must be plain text, no more than 280 characters.');
  if(!isObject(genome)||Object.keys(genome).length!==Object.keys(GENOME).length)throw new ValidationError('Genome must contain exactly the five declared traits.');
  const validated={};
  for(const [key,[min,max]] of Object.entries(GENOME)){
    const v=genome[key];
    if(!own(genome,key)||typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new ValidationError(key+' must be a number between '+min+' and '+max+'.');
    validated[key]=round(v);
  }
  // A simple energy-budget check makes extreme trait combinations costly, not forbidden.
  return {name:name.trim(),color:color.toLowerCase(),diet,genome:validated,description:description.trim()};
}
function generateTerrain(s,width,height){
  const cells=[];
  // Several low-frequency waves plus bounded noise produce continental/coastal shapes.
  const phases=Array.from({length:6},()=>random(s)*2*Math.PI);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=x/width*Math.PI*2,b=y/height*Math.PI*2;
    const elevation=(Math.sin(a*2+phases[0])*0.32+Math.cos(b*2+phases[1])*.27+Math.sin(a*3+b+phases[2])*.2+Math.cos(a-b*2+phases[3])*.12+(random(s)-.5)*.19);
    const lat=Math.abs((2*y/(height-1))-1);
    const moisture=Math.sin(a+b*2+phases[4])*.45+Math.cos(a*2-b+phases[5])*.35+(random(s)-.5)*.25;
    let biome='grassland';
    if(elevation<-.18)biome='ocean';
    else if(lat>.82)biome='tundra';
    else if(elevation>.48)biome='mountain';
    else if(moisture<-.3&&lat<.64)biome='desert';
    else if(moisture>.12)biome='forest';
    const resource=round(CAP[biome]*(.55+random(s)*.4));
    cells.push({x,y,biome,resource,elevation:round(elevation),moisture:round(moisture)});
  }
  return {width,height,cells};
}
function addCreature(s,species,cell,genome=species.genome,generation=0,energy=70,parentId=null){
  if(s.creatures.length>=LIMITS.creatures)return null;
  const c={id:'organism-'+s.nextCreature++,speciesId:species.id,x:cell.x,y:cell.y,energy:round(energy),generation,genome:{...genome},age:0,parentId};
  s.creatures.push(c);
  return c;
}
function spawn(s,species,n){
  const land=s.terrain.cells.filter(c=>c.biome!=='ocean');
  for(let i=0;i<n&&s.creatures.length<LIMITS.creatures;i++)addCreature(s,species,land[randint(s,land.length)]);
}
function builtIn(s,spec){
  const z={...validateSpecies(spec),id:'species-'+s.nextSpecies++,creator:'Genesis Founders',createdTick:s.tick,peakPopulation:0,everBorn:0,extinctTick:null,population:0,generation:0};
  s.species.push(z);spawn(s,z,LIMITS.initial);z.population=LIMITS.initial;z.peakPopulation=LIMITS.initial;z.everBorn=LIMITS.initial;return z;
}
export function createWorld(seed=101042){
  if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw new ValidationError('Seed must be an unsigned 32-bit integer.');
  const s={version:1,worldId:'genesis-prime',seed,rng:seed>>>0,tick:0,season:'Spring',weather:'Clear',dayPhase:0,terrain:null,species:[],creatures:[],history:[],events:[],nextCreature:1,nextSpecies:1,nextEvent:1,climateShock:0};
  s.terrain=generateTerrain(s,LIMITS.width,LIMITS.height);
  builtIn(s,{name:'Verdant Strider',color:'#8ad971',diet:'herbivore',genome:{speed:1.2,size:1,metabolism:.8,fertility:1.2,resilience:1},description:'Efficient grazer of the ancient temperate plains.'});
  builtIn(s,{name:'Amber Prowler',color:'#f3a053',diet:'carnivore',genome:{speed:1.8,size:1.5,metabolism:1.2,fertility:.7,resilience:1.1},description:'Pursues smaller animals across forest and grassland.'});
  builtIn(s,{name:'Azure Nomad',color:'#5cbbdf',diet:'omnivore',genome:{speed:1.5,size:1,metabolism:.85,fertility:1,resilience:1.3},description:'A versatile traveler adapted to changing terrain.'});
  builtIn(s,{name:'Mossback',color:'#c6c96a',diet:'herbivore',genome:{speed:.8,size:2,metabolism:.65,fertility:1.4,resilience:1.5},description:'Slow, durable grazer that can withstand cold seasons.'});
  addEvent(s,'origin','Genesis Prime begins with four founder lineages.');
  updateMetrics(s);
  return s;
}
export function publishSpecies(s,payload,creator='Guest'){
  const spec=validateSpecies(payload);
  if(s.species.length>=LIMITS.species)throw new ValidationError('The world has reached its species limit.');
  if(s.creatures.length>LIMITS.creatures-LIMITS.initial)throw new ValidationError('The world is at creature capacity. Try again later.');
  if(s.species.some(z=>z.name.toLowerCase()===spec.name.toLowerCase()))throw new ValidationError('Choose a unique species name.');
  const z={...spec,id:'species-'+s.nextSpecies++,creator,createdTick:s.tick,peakPopulation:LIMITS.initial,everBorn:LIMITS.initial,extinctTick:null,population:LIMITS.initial,generation:0};
  s.species.push(z);spawn(s,z,LIMITS.initial);
  addEvent(s,'discovery',z.name+' has entered Genesis Prime.');
  updateMetrics(s);
  return z;
}
function tile(s,x,y){
  const {width,height,cells}=s.terrain;
  return cells[clamp(y,0,height-1)*width+wrap(x,width)];
}
function neighbors(s,c){
  const near=[tile(s,c.x,c.y),tile(s,c.x+1,c.y),tile(s,c.x-1,c.y),tile(s,c.x,c.y+1),tile(s,c.x,c.y-1),tile(s,c.x+1,c.y+1),tile(s,c.x-1,c.y-1)];
  return near.filter(c=>c.biome!=='ocean');
}
function climate(s){
  const prior=s.season;
  s.season=SEASONS[Math.floor(s.tick/60)%4];
  s.dayPhase=round((s.tick%24)/24);
  if(prior!==s.season)addEvent(s,'season',s.season+' has reached Genesis Prime.');
  if(s.tick%12===0){
    const r=random(s);
    s.weather=r<.14?'Storm':r<.33?'Rain':r<.43?'Drought':r<.55&&s.season==='Winter'?'Snow':'Clear';
  }
  if(s.tick%72===0 && random(s)<.55){
    s.climateShock=8;const epicenter=randint(s,s.terrain.cells.length),origin=s.terrain.cells[epicenter];
    for(const c of s.terrain.cells){
      const dx=Math.min(Math.abs(c.x-origin.x),s.terrain.width-Math.abs(c.x-origin.x));
      if(dx+Math.abs(c.y-origin.y)<6)c.resource=round(c.resource*.25);
    }
    addEvent(s,'disaster','A climatic shock depleted resources near '+origin.x+', '+origin.y+'.');
  }else if(s.climateShock>0)s.climateShock--;
  const seasonFactor={Spring:1.4,Summer:1.05,Autumn:.95,Winter:.55}[s.season];
  const weatherFactor={Clear:1,Rain:1.3,Storm:.75,Drought:.35,Snow:.5}[s.weather];
  for(const c of s.terrain.cells)c.resource=round(Math.min(CAP[c.biome],c.resource+REGEN[c.biome]*seasonFactor*weatherFactor));
}
function mutate(s,g){
  const child={};
  for(const [key,[min,max]] of Object.entries(GENOME)){
    const drift=random(s)<.22?(random(s)-.5)*.34:0;
    child[key]=round(clamp(g[key]+drift,min,max));
  }
  return child;
}
function updateMetrics(s){
  const counters=new Map(s.species.map(z=>[z.id,{count:0,maxgen:z.generation??0}]));
  for(const c of s.creatures){const z=counters.get(c.speciesId);if(z){z.count++;z.maxgen=Math.max(z.maxgen,c.generation);}}
  for(const z of s.species){
    const prior=z.population??0,c=counters.get(z.id);
    z.population=c.count;z.generation=c.maxgen;z.peakPopulation=Math.max(z.peakPopulation,z.population);
    if(prior>0&&z.population===0&&z.extinctTick===null){z.extinctTick=s.tick;addEvent(s,'extinction',z.name+' has gone extinct.');}
  }
  const biodiversity=s.species.filter(z=>z.population>0).length;
  const h={tick:s.tick,population:s.creatures.length,biodiversity};
  if(s.history.at(-1)?.tick===s.tick)s.history[s.history.length-1]=h; else s.history.push(h);
  if(s.history.length>LIMITS.history)s.history.splice(0,s.history.length-LIMITS.history);
}
export function tickWorld(s,steps=1){
  if(!Number.isInteger(steps)||steps<1||steps>1000)throw new ValidationError('Invalid step count.');
  for(let step=0;step<steps;step++){
    s.tick++;
    climate(s);
    const species=new Map(s.species.map(z=>[z.id,z]));
    const occupancy=new Map();
    const cellKey=c=>c.y*s.terrain.width+c.x;
    const living=s.creatures.slice();
    for(const c of living){const key=cellKey(c);if(!occupancy.has(key))occupancy.set(key,[]);occupancy.get(key).push(c);}
    // Bounded spatial index: interactions search at most a handful of adjacent terrain cells.
    for(const c of living){
      if(c.energy<=0)continue;
      const z=species.get(c.speciesId),g=c.genome;
      const climateCost=(s.season==='Winter'?.9:0)+(s.weather==='Drought'?.7:0)+(s.climateShock>0?.4:0);
      c.energy-=1.5*g.metabolism+.55*g.size+.25*g.speed+climateCost/g.resilience;
      c.age++;
      const options=neighbors(s,c);
      let target=tile(s,c.x,c.y),score=-Infinity;
      for(const p of options){
        const occupants=occupancy.get(cellKey(p))??[];
        const prey=occupants.filter(o=>o.speciesId!==c.speciesId&&o.energy>0&&o.genome.size<=g.size*1.5).length;
        const predators=occupants.filter(o=>o.speciesId!==c.speciesId&&o.energy>0&&species.get(o.speciesId)?.diet==='carnivore').length;
        const food=z.diet==='carnivore'?prey*12:(p.resource*.13+(z.diet==='omnivore'?prey*6:0));
        const value=food-predators*(z.diet==='herbivore'?6:1)-occupants.length*.65+(random(s)-.5)*5;
        if(value>score){target=p;score=value;}
      }
      // Speed affects migration likelihood, but speed and large body size require energy.
      if(random(s)<Math.min(.95,.4+g.speed*.22)&&cellKey(target)!==cellKey(c)){
        const old=occupancy.get(cellKey(c));const index=old?.indexOf(c)??-1;if(index>=0)old.splice(index,1);
        c.x=target.x;c.y=target.y;const k=cellKey(c);if(!occupancy.has(k))occupancy.set(k,[]);occupancy.get(k).push(c);
      }
      const cell=tile(s,c.x,c.y);
      if(z.diet!=='herbivore'){
        const prey=(occupancy.get(cellKey(c))??[]).find(p=>p!==c&&p.energy>0&&p.speciesId!==c.speciesId&&p.genome.size<=g.size*1.4);
        if(prey && random(s)<clamp(.32+(g.speed-prey.genome.speed)*.12+(g.size-prey.genome.size)*.09,.1,.8)){
          const damage=12+5*g.size;prey.energy=round(prey.energy-damage);
          c.energy+=Math.max(0,Math.min(damage*.75,16));
        }
      }
      if(z.diet!=='carnivore'){
        const food=Math.min(cell.resource,4.5+1.8*g.size);
        cell.resource=round(Math.max(0,cell.resource-food));c.energy+=food*(z.diet==='omnivore'?.72:.93);
      }
      c.energy=round(Math.min(120,c.energy));
      const ageLimit=160+g.resilience*75;
      if(c.age>ageLimit)c.energy-=4;
      if(c.age>=8&&c.energy>82&&s.creatures.length<LIMITS.creatures&&random(s)<.019*g.fertility){
        const child=addCreature(s,z,cell,mutate(s,g),c.generation+1,38,c.id);
        if(child){c.energy=round(c.energy-33);z.everBorn++;}
      }
    }
    s.creatures=s.creatures.filter(c=>c.energy>0&&c.age<400);
    updateMetrics(s);
    if(s.tick%24===0)addEvent(s,'milestone',s.creatures.length+' living organisms across '+s.history.at(-1).biodiversity+' species.');
  }
  return s;
}
export function snapshot(s){
  const h=s.history.at(-1);
  return {worldId:s.worldId,seed:s.seed,tick:s.tick,season:s.season,weather:s.weather,dayPhase:s.dayPhase,population:h.population,biodiversity:h.biodiversity,
    species:s.species.map(z=>({...z,genome:{...z.genome}})),
    creatures:s.creatures.map(({id,speciesId,x,y,energy,generation,parentId})=>({id,speciesId,x,y,energy,generation,parentId})),
    history:s.history.map(x=>({...x})),events:s.events.map(x=>({...x})),terrain:s.terrain,limits:LIMITS};
}
export function leaderboard(s){
  return s.species.map(z=>({id:z.id,name:z.name,color:z.color,creator:z.creator,diet:z.diet,population:z.population,peakPopulation:z.peakPopulation,generation:z.generation,everBorn:z.everBorn,score:z.population*10+z.generation*7+z.peakPopulation,extinct:z.extinctTick!==null})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}
export function previewSpecies(payload,seed=101042){
  const preview=createWorld(seed),species=publishSpecies(preview,payload,'Local preview');
  tickWorld(preview,36);
  return {species:preview.species.find(z=>z.id===species.id),tick:preview.tick,population:preview.creatures.length,events:preview.events.slice(0,5),note:'Deterministic private sandbox; not a forecast or global publication.'};
}
// Validate persistent snapshots before restoring. Corruption fails closed rather than silently restarting.
export function assertWorld(s){
  if(!isObject(s)||s.version!==1||s.worldId!=='genesis-prime'||!Number.isSafeInteger(s.tick)||s.tick<0||!Number.isSafeInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isSafeInteger(s.rng)||s.rng<0||s.rng>4294967295)throw new Error('Invalid persisted world metadata.');
  if(!Array.isArray(s.species)||s.species.length>LIMITS.species||!Array.isArray(s.creatures)||s.creatures.length>LIMITS.creatures||!Array.isArray(s.history)||s.history.length<1||s.history.length>LIMITS.history||!Array.isArray(s.events)||s.events.length>LIMITS.events)throw new Error('Invalid persisted world collections.');
  if(!isObject(s.terrain)||s.terrain.width!==LIMITS.width||s.terrain.height!==LIMITS.height||s.terrain.cells?.length!==LIMITS.width*LIMITS.height)throw new Error('Invalid persisted terrain.');
  const idSet=new Set();
  for(const z of s.species){
    validateSpecies({name:z.name,diet:z.diet,color:z.color,genome:z.genome,description:z.description});
    if(typeof z.id!=='string'||idSet.has(z.id)||!Number.isInteger(z.population)||z.population<0||!Number.isInteger(z.everBorn)||!Number.isInteger(z.peakPopulation)||!Number.isInteger(z.generation))throw new Error('Invalid persisted species.');
    idSet.add(z.id);
  }
  for(let i=0;i<s.terrain.cells.length;i++){
    const c=s.terrain.cells[i];
    if(c.x!==i%LIMITS.width||c.y!==Math.floor(i/LIMITS.width)||!BIOMES.includes(c.biome)||!Number.isFinite(c.resource)||c.resource<0||c.resource>CAP[c.biome])throw new Error('Invalid terrain cell.');
  }
  const creatureIds=new Set();
  for(const c of s.creatures){
    if(typeof c.id!=='string'||creatureIds.has(c.id)||!idSet.has(c.speciesId)||!Number.isInteger(c.x)||!Number.isInteger(c.y)||c.x<0||c.x>=LIMITS.width||c.y<0||c.y>=LIMITS.height||!Number.isFinite(c.energy)||c.energy<=0||c.energy>120||!Number.isInteger(c.generation)||c.generation<0||!Number.isInteger(c.age)||c.age<0)throw new Error('Invalid persisted creature.');
    creatureIds.add(c.id);
    for(const [k,[min,max]] of Object.entries(GENOME))if(typeof c.genome?.[k]!=='number'||!Number.isFinite(c.genome[k])||c.genome[k]<min||c.genome[k]>max)throw new Error('Invalid mutated genome.');
  }
  for(const k of ['nextSpecies','nextCreature','nextEvent'])if(!Number.isSafeInteger(s[k])||s[k]<1)throw new Error('Invalid identifiers.');
  if(!SEASONS.includes(s.season)||!Number.isFinite(s.dayPhase)||!Number.isFinite(s.climateShock)||s.history.at(-1).tick!==s.tick||s.history.at(-1).population!==s.creatures.length)throw new Error('Invalid persisted metrics.');
  return s;
}
