import {describe,it,expect} from 'vitest';
import {validateDraft,DEFAULT_DRAFT,asWorld} from './types';
describe('species creation input validation',()=>{
 it('accepts a valid bounded declarative species',()=>expect(validateDraft({...DEFAULT_DRAFT,name:'Forest wanderer'})).toEqual([]));
 it('rejects empty, script-markup and oversize names',()=>{for(const name of ['', '<script>', 'x'.repeat(41)])expect(validateDraft({...DEFAULT_DRAFT,name}).length).toBeGreaterThan(0)});
 it('rejects unsupported diets, malformed colors and invalid numerical genes',()=>{const draft={...DEFAULT_DRAFT,name:'Forest wanderer',color:'bad',diet:'rocket',genome:{...DEFAULT_DRAFT.genome,speed:Infinity,size:-1}};expect(validateDraft(draft as unknown as typeof DEFAULT_DRAFT)).toHaveLength(4)});
 it('rejects malformed world response safely',()=>expect(asWorld({tick:1,species:[]})).toBeNull());
 it('accepts valid empty world',()=>expect(asWorld({tick:1,species:[],creatures:[],terrain:{width:1,height:1,cells:[]}})?.tick).toBe(1));
});
