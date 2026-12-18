'use client';
import {useState} from 'react';
import {Plus,Trash2,Check,Loader2,ShieldCheck} from 'lucide-react';
import {type Company,type ProposalDetails,type ProposalPerson} from '../lib/model';
import {RESPONSIBILITIES,NOT_APPLICABLE} from '../lib/master-documents/proposal';

type Props={company:Company;saving:boolean;error:string;focus:string;onCancel:()=>void;onSave:(proposal:ProposalDetails)=>void};
const newId=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now().toString(36);
const blank=(companyId:string):ProposalDetails=>({companyId,reference:'',confirmed:false,stockCount:'',priceMin:'',priceMax:'',directors:[],staff:[],smf29DirectorId:'',smf29Status:'applicant',responsibilities:{}});
/** "£7,500" and "7 500" are the same whole number of pounds; anything else is kept for the server to query. */
const money=(v:string)=>{const digits=v.replace(/[£,\s]/g,'');return /^\d+$/.test(digits)?String(Number(digits)):v.trim()};

/**
 * Proposal details for one company: the values staff read from that company's proposal and confirm.
 * Nothing is pre-selected. The confirmation is asked for again every time the details are saved.
 */
export default function ProposalForm({company,saving,error,focus,onCancel,onSave}:Props){
 const [form,setForm]=useState<ProposalDetails>(()=>({...blank(company.id),...structuredClone(company.proposal||{}),companyId:company.id,confirmed:false}));
 const set=(patch:Partial<ProposalDetails>)=>setForm(f=>({...f,...patch}));
 const person=(list:'directors'|'staff',id:string,patch:Partial<ProposalPerson>)=>set({[list]:form[list].map(p=>p.id===id?{...p,...patch}:p)} as Partial<ProposalDetails>);
 const add=(list:'directors'|'staff')=>set({[list]:[...form[list],{id:newId(),name:'',role:'',experienceYears:'',experienceAreas:''}]} as Partial<ProposalDetails>);
 // Removing a person clears anything that pointed at them. Nobody else is substituted.
 function remove(list:'directors'|'staff',id:string){
  const responsibilities=Object.fromEntries(Object.entries(form.responsibilities).map(([k,a])=>[k,a&&a.holder===id?{holder:'',oversight:false}:a])) as ProposalDetails['responsibilities'];
  set({[list]:form[list].filter(p=>p.id!==id),responsibilities,smf29DirectorId:form.smf29DirectorId===id?'':form.smf29DirectorId} as Partial<ProposalDetails>);
 }
 const smf=form.directors.find(d=>d.id===form.smf29DirectorId),saved=(company.smf29Director||'').trim();
 const label=(p:ProposalPerson,fallback:string)=>p.name.trim()||fallback;
 function submit(e:React.FormEvent){
  e.preventDefault();
  const tidy=(p:ProposalPerson):ProposalPerson=>({id:p.id,name:p.name.trim(),role:(p.role||'').trim(),experienceYears:(p.experienceYears||'').trim(),experienceAreas:(p.experienceAreas||'').trim()});
  onSave({...form,reference:form.reference.trim(),stockCount:form.stockCount.trim(),priceMin:money(form.priceMin),priceMax:money(form.priceMax),directors:form.directors.map(tidy),staff:form.staff.map(tidy)});
 }
 return <form className="drawer-form proposal-form" onSubmit={submit}><div className="form-body">
  {error&&<div className="error-banner" role="alert">{error}</div>}
  <p className="proposal-intro">Record these details from <strong>{company.name}</strong>’s proposal. The documents use only what is saved here: a blank is never treated as zero and nobody is chosen for you.</p>
  <label>Proposal reference <span className="optional">optional</span><input data-field="reference" autoFocus={!focus} maxLength={200} value={form.reference} onChange={e=>set({reference:e.target.value})} placeholder="e.g. Proposal dated 3 November 2026"/></label>

  <h3 className="proposal-heading">Vehicle stock</h3>
  <label>Current vehicle stock count<input data-field="stockCount" inputMode="numeric" maxLength={40} value={form.stockCount} onChange={e=>set({stockCount:e.target.value})} placeholder="e.g. 37" aria-describedby="proposal-stock-help"/></label>
  <p className="help-text" id="proposal-stock-help">One exact number of vehicles, not a range. The business plan’s target is this count plus 10.</p>
  <div className="form-grid"><label>Lowest vehicle selling price (£)<input data-field="priceMin" inputMode="numeric" maxLength={40} value={form.priceMin} onChange={e=>set({priceMin:e.target.value})} placeholder="e.g. 7500"/></label><label>Highest vehicle selling price (£)<input data-field="priceMax" inputMode="numeric" maxLength={40} value={form.priceMax} onChange={e=>set({priceMax:e.target.value})} placeholder="e.g. 24995"/></label></div>

  <h3 className="proposal-heading" data-field="directors" tabIndex={-1}>Directors</h3>
  <p className="help-text">Add every director named on the proposal, in the order they should appear.</p>
  {form.directors.map((d,i)=><fieldset className="proposal-person" key={d.id}><legend>Director {i+1}</legend>
   <button type="button" className="icon-button danger-text" aria-label={`Remove director ${i+1}${d.name?', '+d.name:''}`} onClick={()=>remove('directors',d.id)}><Trash2 size={15}/></button>
   <label>Full name<input data-field={`director:${d.id}:name`} maxLength={120} value={d.name} onChange={e=>person('directors',d.id,{name:e.target.value})}/></label>
   <div className="form-grid"><label>Years of relevant experience<input data-field={`director:${d.id}:years`} inputMode="numeric" maxLength={3} value={d.experienceYears||''} onChange={e=>person('directors',d.id,{experienceYears:e.target.value})} placeholder="e.g. 12"/></label><label>Areas of experience<input data-field={`director:${d.id}:areas`} maxLength={200} value={d.experienceAreas||''} onChange={e=>person('directors',d.id,{experienceAreas:e.target.value})} placeholder="e.g. car sales and management"/></label></div>
  </fieldset>)}
  <button type="button" className="text-button inline-add" onClick={()=>add('directors')}><Plus size={14}/>Add a director</button>
  <div className="form-grid"><label>Director for SMF29<select data-field="smf29DirectorId" value={form.smf29DirectorId} onChange={e=>set({smf29DirectorId:e.target.value})}><option value="">Choose a director</option>{form.directors.map((d,i)=><option key={d.id} value={d.id}>{label(d,`Director ${i+1}`)}</option>)}</select></label><label>SMF29 status<select data-field="smf29Status" value={form.smf29Status} onChange={e=>set({smf29Status:e.target.value as ProposalDetails['smf29Status']})}><option value="applicant">Applying for SMF29</option><option value="holder">Already approved for SMF29</option></select></label></div>
  {smf&&smf.name.trim()&&saved!==smf.name.trim()&&<p className="help-text proposal-sync" role="note">{saved?<>Company Details currently names “{saved}” as the director applying for SMF29. </>:null}Saving will set that Company Details field to “{smf.name.trim()}”, so every document names the same person.</p>}

  <h3 className="proposal-heading" data-field="staff" tabIndex={-1}>Other named staff</h3>
  <p className="help-text">Only people the proposal gives a responsibility to, who are not directors.</p>
  {form.staff.map((p,i)=><fieldset className="proposal-person" key={p.id}><legend>Member of staff {i+1}</legend>
   <button type="button" className="icon-button danger-text" aria-label={`Remove member of staff ${i+1}${p.name?', '+p.name:''}`} onClick={()=>remove('staff',p.id)}><Trash2 size={15}/></button>
   <div className="form-grid"><label>Full name<input maxLength={120} value={p.name} onChange={e=>person('staff',p.id,{name:e.target.value})}/></label><label>Role<input maxLength={80} value={p.role||''} onChange={e=>person('staff',p.id,{role:e.target.value})} placeholder="e.g. Sales Manager"/></label></div>
  </fieldset>)}
  <button type="button" className="text-button inline-add" onClick={()=>add('staff')}><Plus size={14}/>Add a member of staff</button>

  <h3 className="proposal-heading">Responsibilities</h3>
  <p className="help-text">For each line of the Organisational Structure Chart, choose who the proposal gives it to.</p>
  {RESPONSIBILITIES.map(({key,line})=>{const a=form.responsibilities[key]||{holder:'',oversight:false},other=!!a.holder&&a.holder!==NOT_APPLICABLE&&a.holder!==form.smf29DirectorId;
   const change=(patch:{holder?:string;oversight?:boolean})=>set({responsibilities:{...form.responsibilities,[key]:{...a,...patch}}});
   return <div className="proposal-responsibility" key={key}><label>{line}<select data-field={`responsibility:${key}`} value={a.holder} onChange={e=>change({holder:e.target.value,oversight:false})}><option value="">Not confirmed</option>{form.directors.map((d,i)=><option key={d.id} value={d.id}>{label(d,`Director ${i+1}`)}{d.id===form.smf29DirectorId?' (SMF29)':''}</option>)}{form.staff.map((p,i)=><option key={p.id} value={p.id}>{label(p,`Member of staff ${i+1}`)}{p.role?.trim()?`, ${p.role.trim()}`:''}</option>)}<option value={NOT_APPLICABLE}>Does not apply to this business</option></select></label>
    {other&&<label className="proposal-check"><input type="checkbox" checked={!!a.oversight} disabled={!smf} onChange={e=>change({oversight:e.target.checked})}/><span>{smf?.name.trim()||'The SMF29 director'} keeps oversight of this</span></label>}
   </div>})}

  <hr/>
  <label className="proposal-check proposal-confirm"><input data-field="confirmed" type="checkbox" checked={form.confirmed} onChange={e=>set({confirmed:e.target.checked})}/><span>I have checked these details against this company’s proposal.</span></label>
  <p className="help-text">Tick this each time you save. The Regulatory Business Plan and Organisational Structure Chart stay paused until the details are confirmed.</p>
  <div className="info-box"><ShieldCheck size={17}/> Proposal details are saved with this company only and stay private to your signed-in workspace.</div>
 </div><footer className="drawer-footer"><button className="btn" type="button" onClick={onCancel} disabled={saving}>Cancel</button><button className="btn primary" type="submit" disabled={saving}>{saving?<Loader2 className="spin" size={16}/>:<Check size={16}/>}Save proposal details</button></footer></form>;
}
