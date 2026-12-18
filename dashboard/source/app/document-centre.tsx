'use client';
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {Search,Download,Loader2,Pencil,Check,AlertCircle,Info,Building2,RefreshCw,ArrowRight,X,ChevronDown,ClipboardList,Folder,FolderOpen} from 'lucide-react';
import {type Company} from '../lib/model';

type Missing={key:string;label:string;message:string;fix:string};
type Described={id:string;name:string;notes:string[];fields:{key:string;label:string;value:string;hint?:string}[];missing:Missing[];filename:string;warnings:string[]};
type Category={id:string;title:string;templateIds:string[]};
type Props={companies:Company[];loading:boolean;revision:number;selected:string;onSelect:(id:string)=>void;onEdit:(companyId:string,field?:string)=>void;onOpenCompanies:()=>void};
const DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const fold=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const compact=(s:string)=>fold(s).replace(/\s+/g,'');
async function fail(response:Response,fallback:string):Promise<never>{let detail='';try{detail=((await response.json()) as {error?:string}).error||''}catch{}throw Error(detail||(response.status===401?'Please sign in again, then retry.':fallback));}
function save(blob:Blob,filename:string){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function WordIcon(){return <svg className="word-icon" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false"><path d="M12 3h13l8 8v23a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="#fff" stroke="#c9d8ee" strokeWidth="1.5"/><path d="M25 3v6a2 2 0 0 0 2 2h6" fill="#eef4fd" stroke="#c9d8ee" strokeWidth="1.5" strokeLinejoin="round"/><rect x="3" y="15" width="21" height="17" rx="3" fill="#2563eb"/><path d="M7.6 19.5l2.3 8.2 2.6-8.2h2l2.6 8.2 2.3-8.2" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>}

/**
 * Documents: select a company once, then download any of its personalised Word documents.
 * Readiness and the values shown always come from the saved company record on the server.
 */
export default function DocumentCentre({companies,loading,revision,selected,onSelect,onEdit,onOpenCompanies}:Props){
 const uid=useId(),inputRef=useRef<HTMLInputElement>(null),summaryRef=useRef<HTMLHeadingElement>(null),listRef=useRef<HTMLUListElement>(null);
 const [query,setQuery]=useState(''),[open,setOpen]=useState(false),[active,setActive]=useState(0);
 const [described,setDescribed]=useState<{companyId:string;templates:Described[];categories:Category[]}|null>(null),[loadError,setLoadError]=useState(''),[attempt,setAttempt]=useState(0);
 // Categories are open unless staff have closed them for the company on screen.
 const [collapsed,setCollapsed]=useState<Record<string,boolean>>({});
 const [busy,setBusy]=useState<Record<string,boolean>>({}),[done,setDone]=useState<Record<string,string>>({}),[failed,setFailed]=useState<Record<string,string>>({});
 // The company the screen is showing right now. Late responses for any other company are dropped.
 const current=useRef(selected),downloads=useRef(new Set<AbortController>());
 const available=useMemo(()=>companies.filter(c=>!c.archived).sort((a,b)=>a.name.localeCompare(b.name,'en-GB')||a.id.localeCompare(b.id)),[companies]);
 const duplicates=useMemo(()=>{const seen=new Map<string,number>();for(const c of available)seen.set(fold(c.name),(seen.get(fold(c.name))||0)+1);return seen},[available]);
 const company=available.find(c=>c.id===selected);
 const matches=useMemo(()=>{const q=fold(query),n=compact(query);return q?available.filter(c=>fold(c.name).includes(q)||fold(c.tradingName||'').includes(q)||(!!n&&compact(c.registration||'').includes(n))):available},[available,query]);
 const numberOf=(c:Company)=>(c.registration||'').trim();
 const hint=(c:Company)=>numberOf(c)?'Company no. '+numberOf(c):(duplicates.get(fold(c.name))||0)>1?'No company number saved':'';

 // A selection that no longer exists (deleted or archived elsewhere) is cleared rather than guessed.
 useEffect(()=>{if(selected&&!loading&&!company)onSelect('')},[selected,loading,company]);
 // Company change: clear everything from the previous company at once and cancel its downloads.
 useEffect(()=>{current.current=selected;for(const c of downloads.current)c.abort();downloads.current.clear();setDescribed(null);setLoadError('');setBusy({});setDone({});setFailed({});setCollapsed({})},[selected]);
 // Coming back from Company Details or Proposal details with saved changes reopens the categories.
 useEffect(()=>{setCollapsed({})},[revision]);
 // Load readiness for the selected company, and again whenever saved records change.
 useEffect(()=>{if(!selected)return;const control=new AbortController();setLoadError('');setDone({});setFailed({});(async()=>{try{
  const response=await fetch('/api/documents/master?companyId='+encodeURIComponent(selected),{credentials:'same-origin',cache:'no-store',signal:control.signal});
  if(!response.ok)await fail(response,'Documents could not be loaded. Please retry.');
  const j=await response.json() as {templates:Described[];categories?:Category[]};
  if(!control.signal.aborted&&current.current===selected)setDescribed({companyId:selected,templates:j.templates,categories:j.categories||[]});
 }catch(e){if(!control.signal.aborted&&current.current===selected)setLoadError(e instanceof Error?e.message:'Documents could not be loaded. Please retry.')}})();return()=>control.abort()},[selected,revision,attempt]);
 useEffect(()=>()=>{for(const c of downloads.current)c.abort()},[]);
 useEffect(()=>{setActive(0)},[query]);
 useEffect(()=>{if(open)listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest'})},[active,open]);

 // Opening Company Details or Proposal details reopens the categories, so staff return to the documents.
 function edit(companyId:string,field?:string){setCollapsed({});onEdit(companyId,field)}
 function choose(c:Company){setOpen(false);setQuery('');onSelect(c.id);setTimeout(()=>summaryRef.current?.focus(),0)}
 function change(){onSelect('');setQuery('');setTimeout(()=>{inputRef.current?.focus();setOpen(true)},0)}
 function onKey(e:React.KeyboardEvent<HTMLInputElement>){
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open){setOpen(true);return}if(matches.length)setActive(i=>(i+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length)}
  else if(e.key==='Home'&&open&&matches.length){e.preventDefault();setActive(0)}
  else if(e.key==='End'&&open&&matches.length){e.preventDefault();setActive(matches.length-1)}
  else if(e.key==='Enter'){if(open&&matches[active]){e.preventDefault();choose(matches[active])}}
  else if(e.key==='Escape'){if(open){e.preventDefault();e.stopPropagation();setOpen(false)}else if(query)setQuery('')}
 }
 async function download(t:Described){
  const companyId=selected;if(!companyId||busy[t.id]||t.missing.length)return;
  const control=new AbortController(),timer=setTimeout(()=>control.abort('timeout'),60000);downloads.current.add(control);
  const mine=()=>current.current===companyId&&downloads.current.has(control);
  setBusy(b=>({...b,[t.id]:true}));setDone(d=>{const n={...d};delete n[t.id];return n});setFailed(f=>{const n={...f};delete n[t.id];return n});
  try{
   const response=await fetch('/api/documents/master',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json',Accept:DOCX},body:JSON.stringify({templateId:t.id,companyId}),signal:control.signal});
   if(!response.ok)await fail(response,`The document could not be generated (${response.status}). Please try again.`);
   if(!(response.headers.get('content-type')||'').includes(DOCX))throw Error('The server did not return a Word file. Please sign in again and retry.');
   const blob=await response.blob();if(!blob.size)throw Error('The returned file was empty. Please try again.');
   // Never hand over a file for a company that is no longer the one on screen.
   if(!mine())return;
   const named=/filename\*=UTF-8''([^;]+)/i.exec(response.headers.get('content-disposition')||'');const filename=named?decodeURIComponent(named[1]):t.filename;
   save(blob,filename);setDone(d=>({...d,[t.id]:filename}));
  }catch(e){if(mine()||control.signal.reason==='timeout'&&current.current===companyId)setFailed(f=>({...f,[t.id]:control.signal.reason==='timeout'?'Generating the document timed out. Please try again.':e instanceof Error?e.message:'The document could not be generated. Please try again.'}))}
  finally{clearTimeout(timer);const live=current.current===companyId;downloads.current.delete(control);if(live)setBusy(b=>({...b,[t.id]:false}))}
 }

 // Registered documents, shown before a company is chosen. The server decides which exist.
 const [catalogue,setCatalogue]=useState<{templates:{id:string;name:string}[];categories:Category[]}>({templates:[],categories:[]});
 useEffect(()=>{let live=true;fetch('/api/documents/master',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then((j:any)=>{if(live&&j?.templates)setCatalogue({templates:j.templates,categories:j.categories||[]})}).catch(()=>{});return()=>{live=false}},[]);
 const ready=described&&described.companyId===selected?described.templates:null;
 const listId=uid+'list',option=(i:number)=>uid+'option'+i;
 // Categories come from the server with the documents. A document outside every category is still listed.
 const groups=ready?described!.categories:catalogue.categories;
 const grouped=new Set(groups.flatMap(g=>g.templateIds)),loose=ready?ready.filter(t=>!grouped.has(t.id)):[];
 const card=(t:Described)=>{if(!company)return null;const id=uid+t.id,isReady=!t.missing.length;return <article className="doc-card" key={t.id} aria-labelledby={id+'title'}>
    <header className="doc-card-head"><WordIcon/><div><h4 id={id+'title'}>{t.name}</h4><p>Word document (.docx)</p></div><span id={id+'status'} className={'doc-status '+(isReady?'ready':'needs')}>{isReady?<Check size={13} aria-hidden="true"/>:<AlertCircle size={13} aria-hidden="true"/>}{isReady?'Ready to download':`${t.missing.length} ${t.missing.length===1?'detail':'details'} needed`}</span></header>
    <dl className="doc-fields">{t.fields.map(f=><div key={f.key}><dt>{f.label}</dt><dd className={f.value&&!t.missing.some(m=>m.key===f.key)?'':'missing-value'}>{t.missing.some(m=>m.key===f.key)?(f.value||'Not saved yet'):(f.value||'Not available yet')}{f.hint&&<small>{f.hint}</small>}</dd></div>)}</dl>
    {t.missing.length>0&&<ul className="doc-missing" aria-label={'Details needed for '+t.name}>{t.missing.map((m,i)=>{const proposal=m.fix.startsWith('proposal:');return <li key={i}><AlertCircle size={15} aria-hidden="true"/><span>{m.message}</span><button type="button" className="text-button" aria-label={proposal?`Review ${m.label} in the proposal details`:`Fix ${m.label} in Company Details`} onClick={()=>edit(company.id,m.fix)}>{proposal?'Review proposal details':'Fix in Company Details'} <ArrowRight size={13}/></button></li>})}</ul>}
    {t.notes.map(n=><p className="doc-note" role="note" key={n}><Info size={15} aria-hidden="true"/><span><strong>Review note.</strong> {n}</span></p>)}
    {t.warnings.map(w=><p className="doc-note warn" role="note" key={w}><AlertCircle size={15} aria-hidden="true"/><span>{w}</span></p>)}
    <footer className="doc-card-foot">
     <button type="button" className={'btn primary'+(isReady?'':' blocked')} disabled={!isReady||!!busy[t.id]} aria-describedby={id+'status'} onClick={()=>download(t)}>{busy[t.id]?<Loader2 size={16} className="spin"/>:<Download size={16}/>} {busy[t.id]?'Preparing…':'Download Word document'}</button>
     {isReady&&<small title={t.filename}>{t.filename}</small>}
    </footer>
    <div aria-live="polite">{done[t.id]&&<div className="doc-message"><Check size={15}/><span>Downloaded <strong>{done[t.id]}</strong>. Check your browser’s downloads.</span></div>}</div>
    {failed[t.id]&&<div className="error-banner" role="alert">{failed[t.id]}<button type="button" onClick={()=>download(t)}>Retry</button></div>}
   </article>};
 return <div className="doc-centre">
  <section className="panel doc-select" aria-labelledby={uid+'select'}>
   {!company?<>
    <div className="doc-select-head"><span className="section-icon"><Building2 size={19}/></span><div><h2 id={uid+'select'}>Choose a company</h2><p>Select a company once, then download any of its Word documents, personalised with its saved details.</p></div></div>
    {loading?<div className="doc-inline-loading" role="status"><Loader2 size={16} className="spin"/> Loading your companies…</div>:!available.length?<div className="doc-empty"><p>No companies have been added yet. Add a company and its details first.</p><button type="button" className="btn primary" onClick={onOpenCompanies}>Go to Companies <ArrowRight size={15}/></button></div>:<>
     <label className="doc-combo-label" htmlFor={uid+'input'}>Select Company Name</label>
     <div className={'doc-combo'+(open?' open':'')}>
      <Search size={18} aria-hidden="true"/>
      <input ref={inputRef} id={uid+'input'} type="text" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-activedescendant={open&&matches[active]?option(active):undefined} aria-describedby={uid+'help'} autoComplete="off" spellCheck={false} placeholder="Search by company name or number…" value={query} onChange={e=>{setQuery(e.target.value);setOpen(true)}} onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} onBlur={()=>setOpen(false)} onKeyDown={onKey}/>
      {query?<button type="button" className="icon-button" aria-label="Clear search" onMouseDown={e=>e.preventDefault()} onClick={()=>{setQuery('');inputRef.current?.focus()}}><X size={15}/></button>:<ChevronDown size={16} aria-hidden="true" className={open?'flip':''}/>}
      <ul ref={listRef} id={listId} role="listbox" aria-label="Companies" hidden={!open} onMouseDown={e=>e.preventDefault()}>
       {matches.map((c,i)=><li key={c.id} id={option(i)} role="option" aria-selected={i===active} onMouseEnter={()=>setActive(i)} onClick={()=>choose(c)}><span className="avatar">{c.name.split(' ').slice(0,2).map(x=>x[0]).join('')}</span><span className="doc-option-text"><strong>{c.name}</strong>{hint(c)&&<small>{hint(c)}</small>}</span></li>)}
       {!matches.length&&<li className="doc-no-results" role="presentation">No companies match “{query.trim()}”. Check the spelling or search by company number.</li>}
      </ul>
     </div>
     <p className="doc-help" id={uid+'help'}>{available.length} {available.length===1?'company':'companies'} in your workspace. Use the arrow keys and Enter to choose.</p>
     <span className="sr-only" role="status">{open&&query?`${matches.length} ${matches.length===1?'company matches':'companies match'}`:''}</span>
    </>}
   </>:<div className="doc-selected">
    <span className="avatar">{company.name.split(' ').slice(0,2).map(x=>x[0]).join('')}</span>
    <div className="doc-selected-text"><span className="eyebrow">SELECTED COMPANY</span><h2 id={uid+'select'} ref={summaryRef} tabIndex={-1}>{company.name}</h2><p>{numberOf(company)?<>Company no. <strong>{numberOf(company)}</strong></>:'No company number saved'}</p></div>
    <div className="doc-selected-actions"><button type="button" className="btn" onClick={change}><RefreshCw size={14}/> Change company</button><button type="button" className="btn" onClick={()=>edit(company.id)}><Pencil size={14}/> Edit Company Details</button><button type="button" className="btn" onClick={()=>edit(company.id,'proposal:reference')}><ClipboardList size={14}/> Proposal details</button></div>
   </div>}
  </section>

  {company&&<div className="doc-categories" role="group" aria-label={'Documents for '+company.name}>
   {loadError&&<div className="error-banner" role="alert">{loadError}<button type="button" onClick={()=>setAttempt(attempt+1)}>Retry</button></div>}
   {!loadError&&!groups.length&&!ready&&<div className="doc-card doc-card-loading" role="status"><Loader2 size={18} className="spin"/> Checking saved details…</div>}
   {!loadError&&groups.map(g=>{
    const id=uid+g.id,isOpen=!collapsed[g.id],total=g.templateIds.length;
    const docs=ready?g.templateIds.map(x=>ready.find(t=>t.id===x)).filter((t):t is Described=>!!t):null,count=docs?docs.filter(t=>!t.missing.length).length:0;
    return <section className={'doc-category'+(isOpen?' open':'')} key={g.id} data-category={g.id}>
     <h3 className="doc-category-heading"><button type="button" id={id+'toggle'} className="doc-category-toggle" aria-expanded={isOpen} aria-controls={id+'body'} onClick={()=>setCollapsed(c=>({...c,[g.id]:isOpen}))}>
      <span className="doc-category-icon" aria-hidden="true">{isOpen?<FolderOpen size={22}/>:<Folder size={22}/>}</span>
      <span className="doc-category-text"><span className="doc-category-title">{g.title}</span>
       <span className="doc-category-meta"><span className="doc-category-count">{total} {total===1?'document':'documents'}</span>{docs?<span className={'doc-category-ready'+(count===total?' all':'')}>{count===total&&<Check size={12} aria-hidden="true"/>}{count} of {total} ready to generate</span>:<span className="doc-category-ready checking"><Loader2 size={12} className="spin" aria-hidden="true"/>Checking saved details…</span>}</span></span>
      <span className="doc-category-action" aria-hidden="true">{isOpen?'Hide':'Show'}<ChevronDown size={18} className="doc-category-chevron"/></span>
     </button></h3>
     <div className="doc-category-body" id={id+'body'} role="region" aria-labelledby={id+'toggle'} inert={!isOpen}>
      <div className="doc-category-inner"><div className="doc-cards">{docs?docs.map(card):g.templateIds.map(x=><div className="doc-card doc-card-loading" key={x} role="status"><Loader2 size={18} className="spin"/> Checking saved details…</div>)}</div></div>
     </div>
    </section>})}
   {loose.length>0&&<div className="doc-cards">{loose.map(card)}</div>}
  </div>}
  {!company&&!loading&&available.length>0&&catalogue.categories.map(g=><div className="doc-category doc-category-preview" key={g.id} aria-hidden="true">
   <div className="doc-category-toggle"><span className="doc-category-icon"><Folder size={22}/></span><span className="doc-category-text"><span className="doc-category-title">{g.title}</span><span className="doc-category-meta"><span className="doc-category-count">{g.templateIds.length} {g.templateIds.length===1?'document':'documents'}</span><span className="doc-category-ready checking">Select a company to check its details and download</span></span></span></div>
   <div className="doc-placeholder">{g.templateIds.map(x=>catalogue.templates.find(t=>t.id===x)).filter(Boolean).map(t=><div key={t!.id}><WordIcon/><div><strong>{t!.name}</strong><span>Word document (.docx)</span></div></div>)}</div>
  </div>)}
 </div>;
}
