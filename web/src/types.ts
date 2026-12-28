export type Diet='herbivore'|'carnivore'|'omnivore';
export type Genome={speed:number;size:number;metabolism:number;fertility:number;resilience:number};
export type Draft={name:string;color:string;diet:Diet;genome:Genome;description:string};
export type Species=Draft & {id:string;population:number;creator?:string;generation?:number};
export type Creature={id:string;speciesId:string;x:number;y:number;energy:number;generation:number};
export type Cell={x:number;y:number;biome:string;resource:number};
export type WorldEvent={id:string;tick:number;type:string;message:string};
export type World={tick:number;seed:number;season:string;weather:string;dayPhase:number;population:number;biodiversity:number;species:Species[];creatures:Creature[];history:{tick:number;population:number;biodiversity:number}[];events:WorldEvent[];terrain:{width:number;height:number;cells:Cell[]}};
export const GENES: (keyof Genome)[]=['speed','size','metabolism','fertility','resilience'];
export const DEFAULT_DRAFT:Draft={name:'',color:'#69e7b8',diet:'herbivore',genome:{speed:1.3,size:1.15,metabolism:1.0,fertility:.9,resilience:1.2},description:''};
export const GENE_RANGES:Record<keyof Genome,{min:number;max:number}>={speed:{min:.5,max:3},size:{min:.5,max:3},metabolism:{min:.5,max:2},fertility:{min:.1,max:2},resilience:{min:.5,max:2}};
export const geneInfo:Record<keyof Genome,{label:string;hint:string}>={
speed:{label:'Locomotion',hint:'How quickly an organism can move.'},
size:{label:'Body mass',hint:'Size changes energy demand and interactions.'},
metabolism:{label:'Metabolism',hint:'Energy consumed by life processes.'},
fertility:{label:'Fertility',hint:'Potential for reproduction.'},
resilience:{label:'Resilience',hint:'Tolerance of changing conditions.'}
};
export function validateDraft(draft:Draft):string[]{
 const errs:string[]=[];
 if(draft.name.trim().length<2||draft.name.trim().length>36)errs.push('Species name must contain 2–36 characters.');
 if(!/^\p{L}[\p{L}\p{N} ._’'-]*$/u.test(draft.name.trim()))errs.push('Start with a letter; use letters, digits, spaces, dots, underscores, apostrophes or hyphens.');
 if(!/^#[0-9a-f]{6}$/i.test(draft.color))errs.push('Choose a valid hex color.');
 if(!['herbivore','carnivore','omnivore'].includes(draft.diet))errs.push('Choose a valid diet.');
 for(const g of GENES)if(!Number.isFinite(draft.genome[g])||draft.genome[g]<GENE_RANGES[g].min||draft.genome[g]>GENE_RANGES[g].max)errs.push(geneInfo[g].label+' must be between '+GENE_RANGES[g].min+' and '+GENE_RANGES[g].max+'.');
 if(draft.description.length>280||/[\u0000-\u001f\u007f]/.test(draft.description))errs.push('Description must be plain text, at most 280 characters.');
 return errs;
}
export function asWorld(data:unknown):World|null {
 if(!data||typeof data!=='object')return null;
 const d=data as Record<string,unknown>;
 if(typeof d.tick!=='number'||!Array.isArray(d.species)||!Array.isArray(d.creatures)||!d.terrain||typeof d.terrain!=='object')return null;
 const t=d.terrain as Record<string,unknown>;
 if(!Array.isArray(t.cells)||typeof t.width!=='number'||typeof t.height!=='number'||t.width<=0||t.height<=0)return null;
 return {...d,events:Array.isArray(d.events)?d.events:[],history:Array.isArray(d.history)?d.history:[]} as unknown as World;
}
