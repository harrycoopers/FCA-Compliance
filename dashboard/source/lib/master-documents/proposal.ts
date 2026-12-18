// Proposal details: the values staff record and confirm from one company's proposal. They are saved
// inside that company's own record, so they can only ever be read with that company. Nothing here
// guesses: a blank is missing, never zero, and nobody is picked by default.
export const RESPONSIBILITIES=[
 {key:'compliance',line:'FCA Compliance officer'},
 {key:'sales',line:'Sales'},
 {key:'finance',line:'Finance'},
 {key:'customerService',line:'Customer Service'},
 {key:'management',line:'General Management'},
 {key:'mlro',line:'Money Laundering Reporting Officer'},
] as const;
/** Saved as a responsibility holder when staff confirm the line does not apply to this business. */
export const NOT_APPLICABLE='none';
export type Person={id:string;name:string;role:string;experienceYears:string;experienceAreas:string};
export type Allocation={holder:string;oversight:boolean};
export type Proposal={companyId:string;reference:string;confirmed:boolean;stockCount:string;priceMin:string;priceMax:string;directors:Person[];staff:Person[];smf29DirectorId:string;smf29Status:string;responsibilities:Record<string,Allocation>};
export type Problem={message:string;fix:string};

const text=(v:unknown)=>typeof v==='string'?v.trim():'';
const people=(v:unknown):Person[]=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object').map(x=>{const r=x as Record<string,unknown>;return {id:text(r.id),name:text(r.name),role:text(r.role),experienceYears:text(r.experienceYears),experienceAreas:text(r.experienceAreas)};}):[];
/** The proposal details saved with this company, or null when none have been saved. */
export function proposalOf(company:Record<string,unknown>):Proposal|null{
 const raw=company.proposal;if(!raw||typeof raw!=='object')return null;
 const r=raw as Record<string,unknown>,responsibilities:Record<string,Allocation>={};
 if(r.responsibilities&&typeof r.responsibilities==='object')for(const {key} of RESPONSIBILITIES){const a=(r.responsibilities as Record<string,unknown>)[key] as Record<string,unknown>|undefined;if(a&&typeof a==='object')responsibilities[key]={holder:text(a.holder),oversight:a.oversight===true};}
 return {companyId:text(r.companyId),reference:text(r.reference),confirmed:r.confirmed===true,stockCount:text(r.stockCount),priceMin:text(r.priceMin),priceMax:text(r.priceMax),directors:people(r.directors),staff:people(r.staff),smf29DirectorId:text(r.smf29DirectorId),smf29Status:text(r.smf29Status),responsibilities};
}
/** Whether usable, confirmed proposal details exist for exactly this company. */
export function proposalStatus(company:Record<string,unknown>):{proposal:Proposal|null;problems:Problem[]}{
 const proposal=proposalOf(company);
 if(!proposal)return {proposal,problems:[{message:'No proposal details are saved for this company. Add them from the company’s proposal and save.',fix:'proposal:reference'}]};
 if(proposal.companyId!==text(company.id))return {proposal:null,problems:[{message:'The saved proposal details belong to a different company record. Re-enter them from this company’s own proposal and save.',fix:'proposal:reference'}]};
 if(!proposal.confirmed)return {proposal,problems:[{message:'The proposal details have not been confirmed. Check them against the company’s proposal, tick the confirmation and save.',fix:'proposal:confirmed'}]};
 return {proposal,problems:[]};
}
/** Every director on the proposal, in saved order. Each is one person, identified by record id. */
export function directorList(proposal:Proposal|null):{directors:Person[];problems:Problem[]}{
 if(!proposal)return {directors:[],problems:[]};
 const problems:Problem[]=[],seen=new Set<string>();
 if(!proposal.directors.length)problems.push({message:'No directors are saved. Add every director named on the proposal.',fix:'proposal:directors'});
 proposal.directors.forEach((d,i)=>{
  if(!d.id||seen.has(d.id))problems.push({message:`Director ${i+1} is saved twice or has no record id. Remove the duplicate row and save.`,fix:'proposal:directors'});
  seen.add(d.id);
  if(!d.name)problems.push({message:`Enter the full name of director ${i+1}.`,fix:`proposal:director:${d.id}:name`});
 });
 return {directors:proposal.directors,problems};
}
const WHOLE=/^\d{1,9}$/;
/** A confirmed whole number, or null. Blank, ranges, decimals and words are all "not confirmed". */
export const wholeNumber=(v:string)=>WHOLE.test(v)?Number(v):null;
export const pounds=(n:number)=>'£'+n.toLocaleString('en-GB');
/** "12 years’" or "1 year’s": the duration appears once, without repeating the word. */
export const duration=(years:number)=>years===1?'1 year\u2019s':`${years} years\u2019`;
