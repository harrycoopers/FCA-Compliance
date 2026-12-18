'use strict';
// Regulatory Business Plan, Financial Crime Procedures, Mitigation Statement and Organisational
// Structure Chart, through the real dashboard HTTP API with fictional records. Expected documents are
// worked out here from the masters, independently of the generator, and compared paragraph by paragraph.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {unzipSync,zipSync,strFromU8,strToU8}=require('fflate');
const {createDashboard}=require('../dist/server.cjs');
const root=path.resolve(__dirname,'..'),masters=path.join(root,'master-templates');
const PLAN='regulatory-business-plan',CRIME='financial-crime-procedures',MITIGATION='mitigation-statement',CHART='organisational-structure-chart',MONITORING='compliance-monitoring-programme',PROCEDURES='compliance-procedures-document';
const ALL=[MONITORING,PROCEDURES,PLAN,CRIME,MITIGATION,CHART];
const HASH={[MONITORING]:'6845a643d0e47695eff5c9845de12bd9277f1ca01f3fd6e52c07e6a0a42cad89',[PROCEDURES]:'116c956cd406af9a79bb7095f6a157d91ac8f8ef18f49b606c9d11efbfdd10e2',[PLAN]:'cefb4c23f3b14fc9af38da6713a4c0ed46cd4647ba0786faffd26ac12199e054',[CRIME]:'499108296de4d7e506cdd21fd33fe85b42cb3fb8b0ab0ca04408a9668e83cf12',[MITIGATION]:'892067468195ad615748c63ceaa8aec05e402d35077f59fc12f50afc70a6cc49',[CHART]:'ad789896b0e52e7f3257b2ebd43add46ca0f9986d685f315f3beb60e0ef836e9'};
const TITLE={[PLAN]:'Regulatory Business Plan',[CRIME]:'Financial Crime Procedures',[MITIGATION]:'Mitigation Statement',[CHART]:'Organisational Structure Chart'};
const DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document',YELLOW='<w:highlight w:val="yellow"/>',BREAK='<w:pageBreakBefore/>';
const password='Isolated local test password 2026',origin='http://localhost:3001';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const decode=s=>s.replace(/&(amp|lt|gt|quot|apos);/g,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[e]);
const xmlText=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const count=(text,part)=>text.split(part).length-1;
const literal=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const PARAGRAPH=/<w:p(?:\s[^>]*)?\/>|<w:p(?:\s[^>]*)?>.*?<\/w:p>/gs;
function inspect(bytes){
 const files=unzipSync(new Uint8Array(bytes)),xml=strFromU8(files['word/document.xml']);
 const blocks=xml.match(PARAGRAPH)||[],paragraphs=blocks.map(x=>decode((x.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g)||[]).map(t=>t.replace(/<[^>]+>/g,'')).join('')));
 return {files,xml,blocks,paragraphs,all:paragraphs.join('\n'),shell:xml.replace(PARAGRAPH,'')};
}
/** A paragraph's formatting and structure with its text blanked and the permitted removals taken out. */
const form=(block,copy=false)=>{let x=block.split(YELLOW).join('').replace(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g,'<w:t/>');if(copy)x=x.replace(/ w14:paraId="[0-9A-F]{8}"/,'').replace(/<w:lastRenderedPageBreak\/>|<w:bookmark(?:Start|End)\s[^>]*\/>/g,'');return x;};
const swap=(text,values)=>text.replace(new RegExp(Object.keys(values).map(literal).join('|'),'g'),m=>values[m]);
const run=(block,text)=>(block.match(/<w:r[\s>](?:(?!<\/w:r>).)*<\/w:r>/gs)||[]).find(r=>r.includes('>'+xmlText(text)+'<'))||'';
function assertOtherPartsUnchanged(doc,master){
 assert.equal(doc.xml.includes('w:highlight'),false,'no highlighting remains');
 assert.deepEqual(Object.keys(doc.files),Object.keys(master.files));
 for(const [file,value] of Object.entries(master.files))if(file!=='word/document.xml')assert.equal(sha(doc.files[file]),sha(value),file);
 assert.equal(doc.shell,master.shell,'everything outside the paragraphs is unchanged');
}

// ---- Regulatory Business Plan: the expected document, derived from the master here ----
const NAME_FIELDS={'(Insert Dealer Name)':27,'(Insert Dealer name)':1,'(Insert Company Name)':3,'(Insert company name)':1};
const PAGE_STARTS=['Customer Journey \u2013 (Insert Dealer Name)','Suitability Policy for (Insert Dealer Name)','Vulnerable Customer Policy \u2013 (Insert Dealer name)','Complaints Policy \u2013 (Insert Dealer Name)','Initial Disclosure Document (Example)','Positioning in the Credit Market and Competitor Comparison'];
const BULLET='\u2022 [Insert Name] \u2013 [Insert number of years] experience in [car sales/finance/customer service/management, depending on background].';
const VAT_FIELD='(Insert vat number, if not vat registered put x\u2019s in the numbers place)';
const pounds=n=>'\u00A3'+Number(n).toLocaleString('en-GB');
function planBusinessPlan(m,v){
 const values={'60+ vehicles':`${v.target}+ vehicles`,'\u00A310,000 - \u00A350,000':`${pounds(v.min)} - ${pounds(v.max)}`,'(insert stock range amounts from proposal)':`${pounds(v.min)} and ${pounds(v.max)}`,
  '(Insert Phone Number)':v.phone,'(Insert contact number)':v.phone,'(Insert Email Address)':v.email,'(Insert email address)':v.email,
  '(Insert Trading Address)':v.trading,'(Insert trading address)':v.trading,'(Insert Company Trading Address)':v.trading,
  '(Insert Company Number)':v.registration,'(Insert company number)':v.registration,'(Insert Registered office address)':v.registered,[VAT_FIELD]:v.vat};
 for(const token of Object.keys(NAME_FIELDS))values[token]=v.name;
 const starts=PAGE_STARTS.map(h=>{const found=m.paragraphs.map((t,i)=>t===h&&m.blocks[i].includes('<w:jc w:val="center"/>')?i:-1).filter(i=>i>=0);assert.equal(found.length,1,h);return found[0];}),dropped=new Set();
 for(const i of starts)for(let k=i-1;m.paragraphs[k]===''&&!/<w:(?:br|pict|drawing|sectPr)[\s>/]/.test(m.blocks[k]);k--)dropped.add(k);
 const bullet=m.paragraphs.indexOf(BULLET),out=[];
 m.paragraphs.forEach((text,src)=>{
  if(dropped.has(src))return;
  if(src===bullet){v.bullets.forEach((line,n)=>out.push({text:line,src,copy:n>0,start:false}));return;}
  out.push({text:swap(text,values),src,copy:false,start:starts.includes(src)});
 });
 return {plan:out,dropped:dropped.size,bullet,starts};
}

test('four new master documents are generated from saved company and proposal details only',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'009-pack-test-'));
 const env={NODE_ENV:'development',PORTAL_ORIGIN:origin,DASHBOARD_DATA_DIR:dir,DASHBOARD_SCHEDULER_ENABLED:'false'};
 const file=Object.fromEntries(ALL.map(id=>[id,path.join(masters,id+'.master.docx')])),master={};
 for(const id of ALL)master[id]=inspect(await fs.readFile(file[id]));
 const dash=await createDashboard({root,website:{locals:{}},env});let server,base;const sessions={};
 const req=(url,method='GET',body,cookie=sessions.owner,from=origin)=>fetch(base+url,{method,headers:{cookie:cookie||'',origin:from,...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});
 const company=(id,extra)=>({id,name:'Example Motors Ltd',contact:'',email:'sales@examplemotors.example',phone:'0113 496 0123',registration:'01234567',fca:'',notes:'',archived:false,addressLine1:'Unit 4, Riverside Trade Park',addressLine2:'Canal Road',city:'Leeds',postcode:'LS12 2AB',tradingAddressSame:'yes',vatRegistered:'yes',vat:'GB 123 4567 89',smf29Director:'Alex Taylor',...extra});
 const ALEX={id:'d1',name:'Alex Taylor',experienceYears:'12',experienceAreas:'car sales and management'},SAM={id:'d2',name:'Sam Morgan',experienceYears:'6',experienceAreas:'finance and customer service'};
 const everything=id=>Object.fromEntries(['compliance','sales','finance','customerService','management','mlro'].map(k=>[k,{holder:id}]));
 const proposal=(companyId,extra)=>({companyId,reference:'',confirmed:true,stockCount:'37',priceMin:'7500',priceMax:'24995',directors:[ALEX],staff:[],smf29DirectorId:'d1',smf29Status:'applicant',responsibilities:everything('d1'),...extra});
 async function save(who,change,expect=200){const state=await(await req('/api/data','GET',undefined,sessions[who])).json();change(state.data.companies);const r=await req('/api/data','POST',{data:state.data,revision:state.revision},sessions[who]);assert.equal(r.status,expect,await r.clone().text());return r;}
 const update=(id,values,expect)=>save('owner',c=>Object.assign(c.find(x=>x.id===id),values),expect);
 const propose=(id,values,expect)=>save('owner',c=>{const x=c.find(y=>y.id===id);x.proposal={...x.proposal,...values};},expect);
 const generate=(templateId,companyId,cookie=sessions.owner)=>req('/api/documents/master','POST',{templateId,companyId},cookie);
 async function download(templateId,companyId,cookie){const r=await generate(templateId,companyId,cookie);assert.equal(r.status,200,r.status===200?'':templateId+' '+companyId+' '+await r.clone().text());assert.equal(r.headers.get('content-type'),DOCX);return {response:r,bytes:Buffer.from(await r.arrayBuffer())};}
 const preview=async(companyId,cookie=sessions.owner)=>{const r=await req('/api/documents/master?companyId='+encodeURIComponent(companyId),'GET',undefined,cookie);const body=await r.json();return {status:r.status,body,of:id=>body.templates.find(x=>x.id===id)};};
 /** 422 with the reasons; never a document. */
 async function refused(templateId,companyId,...patterns){const r=await generate(templateId,companyId);assert.equal(r.status,422,templateId+' '+companyId);assert.match(r.headers.get('content-type'),/json/);const body=await r.json();for(const p of patterns)assert.match(body.error,p);const shown=(await preview(companyId)).of(templateId);assert.deepEqual(shown.missing.map(m=>m.message),body.missing.map(m=>m.message));assert.equal(shown.filename,'');return body.missing;}

 function assertNameOnly(templateId,docx,name){
  const doc=inspect(docx),m=master[templateId],fields=templateId===CRIME?4:1;
  assert.equal(count(m.all,'(Insert Company Name)'),fields);assert.equal(count(m.xml,YELLOW),fields);
  assert.deepEqual(doc.paragraphs,m.paragraphs.map(p=>swap(p,{'(Insert Company Name)':name})));
  assert.equal(doc.paragraphs.filter((p,i)=>p!==m.paragraphs[i]).length,fields);
  assert.equal(doc.blocks.length,m.blocks.length);doc.blocks.forEach((b,i)=>assert.equal(form(b),form(m.blocks[i]),'paragraph '+i));
  // Only the placeholder paragraphs differ at all, and only by their text and highlight.
  doc.blocks.forEach((b,i)=>{if(doc.paragraphs[i]===m.paragraphs[i])assert.equal(b,m.blocks[i]);});
  assertOtherPartsUnchanged(doc,m);
  assert.equal(/\(insert/i.test(doc.all.split(name).join('')),false);
  // Title: en dash and spacing kept, centred, bold italic underlined 14 pt.
  assert.equal(doc.paragraphs[0],`${TITLE[templateId]} \u2013 ${name}`);
  const title=run(doc.blocks[0],name);for(const part of ['<w:b/>','<w:i/>','<w:u w:val="single"/>','<w:sz w:val="28"/>'])assert(title.includes(part),part);assert(doc.blocks[0].includes('<w:jc w:val="center"/>'));
  if(templateId===CRIME){
   const named=doc.paragraphs.map((p,i)=>p.includes(name)?i:-1).filter(i=>i>=0);
   assert.deepEqual(named.map(i=>doc.paragraphs[i-1]||'(title)'),['(title)','Introduction','Policy Statement','Certification of Compliance']);
   for(const i of named.slice(1)){const body=run(doc.blocks[i],name);assert(body.includes('<w:i/>')&&body.includes('<w:sz w:val="28"/>'));assert.equal(body.includes('<w:b/>')||body.includes('<w:u '),false);}
   assert.equal(count(doc.all,`The Director certifies that ${name} has the necessary financial crime prevention procedures in place`),1);
  }
  return doc;
 }
 function assertBusinessPlan(docx,v){
  const doc=inspect(docx),m=master[PLAN],{plan,dropped,bullet,starts}=planBusinessPlan(m,v);
  // The master is the approved one: 32 name fields, 74 highlights in 42 paragraphs, 5 tables.
  for(const [token,n] of Object.entries(NAME_FIELDS))assert.equal(count(m.all,token),n,token);
  assert.equal(count(m.xml,YELLOW),74);assert.equal(m.blocks.filter(b=>b.includes(YELLOW)).length,42);assert.equal((m.xml.match(/<w:tbl[\s>]/g)||[]).length,5);
  for(const once of ['60+ vehicles','\u00A310,000 - \u00A350,000','(insert stock range amounts from proposal)','Key personnel include:'])assert.equal(count(m.all,once),1,once);
  assert.equal(dropped,50);
  // Text: exactly the planned document, paragraph for paragraph.
  assert.deepEqual(doc.paragraphs,plan.map(p=>p.text));
  // Formatting and structure: each paragraph is its master paragraph, plus the page-start property on six headings.
  doc.blocks.forEach((b,i)=>{const p=plan[i];assert.equal(count(b,BREAK),p.start?1:0,p.text.slice(0,40));assert.equal(form(b.replace(BREAK,''),p.copy),form(m.blocks[p.src],p.copy),'paragraph '+i+' '+p.text.slice(0,40));});
  // Untouched paragraphs are byte-identical to the master.
  doc.blocks.forEach((b,i)=>{const p=plan[i];if(!p.copy&&!p.start&&p.text===m.paragraphs[p.src]&&!m.blocks[p.src].includes(YELLOW))assert.equal(b,m.blocks[p.src]);});
  assertOtherPartsUnchanged(doc,m);assert.equal((doc.xml.match(/<w:tbl[\s>]/g)||[]).length,5);
  // Six page starts: a real page-break-before in the paragraph properties, nothing empty above, no hard breaks added.
  const pageStarts=doc.blocks.map((b,i)=>b.includes(BREAK)?i:-1).filter(i=>i>=0);
  assert.deepEqual(pageStarts.map(i=>doc.paragraphs[i]),PAGE_STARTS.map(h=>swap(h,{'(Insert Dealer Name)':v.name,'(Insert Dealer name)':v.name})));
  for(const i of pageStarts){assert.match(doc.blocks[i],/^<w:p(?:\s[^>]*)?><w:pPr><w:pageBreakBefore\/>/);assert.notEqual(doc.paragraphs[i-1],'');assert(doc.blocks[i].includes('<w:jc w:val="center"/>'));}
  assert.equal(count(doc.xml,'<w:br w:type="page"/>'),count(m.xml,'<w:br w:type="page"/>'));assert.equal(count(m.xml,BREAK),0);
  // Section 1 is untouched from its heading to the supporting-document list, bracketed prompts included.
  const closing=m.paragraphs.findIndex(p=>p.startsWith('These documents set out'));assert.equal(m.paragraphs[1],'1.Background of the Business');
  assert.deepEqual(doc.blocks.slice(1,closing),m.blocks.slice(1,closing));
  for(const prompt of ['[Director Name]','[Company Name]','[VAT Number]','[Incorporation Date]','[new site: forecourt/showroom/office]'])assert.equal(count(doc.paragraphs.slice(1,closing).join('\n'),prompt),count(m.paragraphs.slice(1,closing).join('\n'),prompt),prompt);
  assert.equal(doc.paragraphs[closing],m.paragraphs[closing].replace('(Insert Company Name)',v.name));
  // Names: 32, each in the formatting of the place it lands (underlined in headings, plain in body text).
  assert.equal(doc.paragraphs[0],`Regulatory Business Plan \u2013 ${v.name}`);
  for(const i of [0,...pageStarts.slice(0,4)]){const r=run(doc.blocks[i],v.name)||doc.blocks[i];assert(r.includes('<w:u w:val="single"/>'),doc.paragraphs[i]);assert(doc.blocks[i].includes('<w:jc w:val="center"/>'));}
  assert.equal(run(doc.blocks[closing],v.name).includes('<w:u '),false);
  // Section 4, Section 7 and the closing market section.
  assert.equal(count(doc.all,`Increase vehicle stock levels to ${v.target}+ vehicles within the next 12-18 months.`),1);
  assert.equal(count(doc.all,`Currently I offer a selection of cars ranging from ${pounds(v.min)} - ${pounds(v.max)}`),1);
  assert.equal(count(doc.all,`typically priced between ${pounds(v.min)} and ${pounds(v.max)}. This market segment`),1);
  // Section 8: the heading line once, then one bullet per director in the master bullet's formatting.
  const at=doc.paragraphs.findIndex(p=>p.trim()==='Key personnel include:');assert.equal(count(doc.all,'Key personnel include:'),1);
  assert.deepEqual(doc.paragraphs.slice(at+1,at+1+v.bullets.length),v.bullets);assert.equal(doc.paragraphs[at+1+v.bullets.length].startsWith('To ensure regulatory compliance'),true);
  assert.equal(doc.paragraphs.filter(p=>p.startsWith('\u2022 ')&&p.includes('experience in')).length,v.bullets.length);
  for(let i=1;i<=v.bullets.length;i++){assert(doc.blocks[at+i].includes('<w:i/>')&&doc.blocks[at+i].includes('<w:sz w:val="28"/>'));assert.equal(doc.blocks[at+i].includes('<w:b/>'),false);}
  assert.equal(new Set(doc.blocks.map(b=>/w14:paraId="([0-9A-F]{8})"/.exec(b)?.[1]).filter(Boolean)).size,doc.blocks.filter(b=>b.includes('w14:paraId=')).length,'paragraph ids are unique');
  // Contact and registration lines keep their labels and both line breaks.
  const registration=doc.blocks.find(b=>b.includes('Registered in England and Wales:'));assert.equal(count(registration,'<w:br/>'),2);
  assert.equal(count(doc.all,`Registered in England and Wales: ${v.registration}Registered Office: ${v.registered}VAT No: ${v.vat}`),1);
  assert.equal(count(doc.all,`${v.name} is a Limited company registered in England and Wales,  Business address of ${v.trading}`),1);
  assert.equal(count(doc.all,`By Phone: Call our customer service team on ${v.phone}`),1);assert.equal(count(doc.all,`By phone: ${v.phone}`),1);
  assert.equal(count(doc.all,`By Email: Send an email to ${v.email}`),1);assert.equal(count(doc.all,`Or Email: ${v.email}`),1);
  assert.equal(count(doc.all,`By Post: Mail complaints to ${v.trading}`),1);assert.equal(count(doc.all,`In writing: ${v.trading}`),1);
  // Manual and example text is still there, word for word; no automatic field is left unresolved.
  for(const kept of ['Firm Reference Number xxxxxx.','(FCA No. XXXXX).','(insert link to privacy policy)','Date/Time: 28/05/2025 13:06'])assert.equal(count(doc.all,kept),count(m.all,kept),kept);
  const fixed=doc.all.split(v.name).join('').split(v.trading).join('').split(v.registered).join('');
  assert.deepEqual(fixed.match(/\(insert[^)]*\)/gi),['(insert link to privacy policy)']);assert.equal(fixed.includes('[Insert'),false);
  return doc;
 }
 function assertChart(docx,v){
  const doc=inspect(docx),m=master[CHART],M=m.paragraphs;
  assert.deepEqual(M,['Organisational Structure Chart for (Insert Company Name)','','Director \u2013(Insert Directors name)','Sole Director','Responsibilities ','FCA Compliance officer','Sales','Finance','Customer Service','General Management','Money Laundering Reporting Officer']);
  assert.equal(count(m.xml,YELLOW),2);
  const lines=[`Organisational Structure Chart for ${v.name}`,'',...v.directors.map(d=>`Director \u2013 ${d}`),...(v.directors.length===1?['Sole Director']:[]),'Responsibilities ',...v.body];
  assert.deepEqual(doc.paragraphs,lines);
  assert.equal(count(doc.all,v.name),1);assert.equal(doc.paragraphs.filter(p=>p.startsWith('Director \u2013 ')).length,v.directors.length);assert.equal(count(doc.all,'Sole'),v.directors.length===1?1:0);
  assert.equal(/insert|[()[\]]/i.test(doc.all.split(v.name).join('')),false,'no placeholders or brackets remain');
  // Every paragraph is one of the master's own paragraphs, formatting intact.
  const source=text=>M.indexOf(text)>=0?M.indexOf(text):text.startsWith('Director \u2013 ')?2:text===lines[0]?0:5;
  let directorLines=0;
  doc.blocks.forEach((b,i)=>{const src=source(doc.paragraphs[i]),original=i===0||(src===2&&directorLines++===0)||(src>=3&&M[src]===doc.paragraphs[i]&&!v.moved.includes(doc.paragraphs[i])&&doc.paragraphs[i]!=='');
   if(doc.paragraphs[i]!=='')assert.equal(form(b,true),form(m.blocks[src],true),doc.paragraphs[i]);
   else assert.equal(form(b,true),form(m.blocks[1],true));
   if(original&&src>=3)assert.equal(b,m.blocks[src],'kept line is byte-identical: '+doc.paragraphs[i]);});
  // Title: centred 18 pt bold italic underlined. Director line: 14 pt italic label, bold italic name, one space each side of the dash.
  const title=run(doc.blocks[0],v.name);for(const part of ['<w:b/>','<w:i/>','<w:u w:val="single"/>','<w:sz w:val="36"/>'])assert(title.includes(part),part);assert(doc.blocks[0].includes('<w:jc w:val="center"/>'));
  v.directors.forEach((d,i)=>{const b=doc.blocks[2+i],name=run(b,d),label=run(b,'Director ');assert(name.includes('<w:b/>')&&name.includes('<w:i/>')&&name.includes('<w:sz w:val="28"/>'),d);assert(label.includes('<w:i/>')&&label.includes('<w:sz w:val="28"/>')&&!label.includes('<w:b/>'));assert.match(b,/<w:t xml:space="preserve">Director <\/w:t>.*<w:t>\u2013<\/w:t>.*<w:t xml:space="preserve"> <\/w:t>/s);});
  const statement=doc.blocks[lines.indexOf('Responsibilities ')+1];assert(statement.includes('<w:i/>')&&statement.includes('<w:sz w:val="28"/>'));assert.equal(statement.includes('<w:b/>')||statement.includes('<w:u '),false);
  const heading=doc.blocks[lines.indexOf('Responsibilities ')];assert.equal(heading,m.blocks[4]);
  // One bookmark, still opened in the title and closed once; section and page settings untouched.
  assert.equal(count(doc.xml,'<w:bookmarkStart '),1);assert.equal(count(doc.xml,'<w:bookmarkEnd '),1);assert(doc.blocks[0].includes('<w:bookmarkStart '));
  assert.equal(doc.xml.includes('w:highlight'),false);assert.equal(doc.xml.slice(doc.xml.indexOf('<w:sectPr')),m.xml.slice(m.xml.indexOf('<w:sectPr')));
  assert.equal(new Set(doc.blocks.map(b=>/w14:paraId="([0-9A-F]{8})"/.exec(b)?.[1]).filter(Boolean)).size,doc.blocks.filter(b=>b.includes('w14:paraId=')).length);
  for(const [name,value] of Object.entries(m.files))if(name!=='word/document.xml')assert.equal(sha(doc.files[name]),sha(value),name);
  return doc;
 }
 const expected={
  example:{name:'Example Motors Ltd',target:47,min:7500,max:24995,phone:'0113 496 0123',email:'sales@examplemotors.example',trading:'Unit 4, Riverside Trade Park, Canal Road, Leeds, LS12 2AB',registered:'Unit 4, Riverside Trade Park, Canal Road, Leeds, LS12 2AB',registration:'01234567',vat:'GB 123 4567 89',bullets:['\u2022 Alex Taylor \u2013 12 years\u2019 experience in car sales and management.']},
  pair:{name:'A & B Motors Ltd',target:60,min:3995,max:18500,phone:'0131 496 0456',email:'hello@abmotors.example',trading:'Forecourt 2, Seafield Road, Edinburgh, EH6 7LD',registered:'9 Harbour Street, Leith, EH6 6AA',registration:'SC045678',vat:'XXXXXXXXX',bullets:['\u2022 Alex Taylor \u2013 12 years\u2019 experience in car sales and management.','\u2022 Sam Morgan \u2013 6 years\u2019 experience in finance and customer service.']},
 };
 const LONG='Soci\u00E9t\u00E9 M\u00FCller & S\u00F8n O\u2019Neill Performance and Prestige Vehicle Sales (Yorkshire) Ltd';
 const BOARD=[{id:'d1',name:'Anne-Marie O\u2019Neill',experienceYears:'1',experienceAreas:'customer service'},{id:'d2',name:'J\u00FCrgen M\u00FCller',experienceYears:'25',experienceAreas:'prestige car sales, vehicle sourcing and dealership management.'},{id:'d3',name:'Zo\u00EB Bront\u00EB-\u00C5ngstr\u00F6m',experienceYears:'9',experienceAreas:'motor finance'},{id:'d4',name:'S\u00F8ren M\u00FCller',experienceYears:'3',experienceAreas:'aftersales'}];
 expected.board={name:LONG,target:70,min:10000,max:149995,phone:'01274 496 0789',email:'office@mullerson.example',trading:'Unit 4, Riverside Trade Park, Canal Road, Leeds, LS12 2AB',registered:'Unit 4, Riverside Trade Park, Canal Road, Leeds, LS12 2AB',registration:'00012345',vat:'GB 246 8101 21',
  bullets:['\u2022 Anne-Marie O\u2019Neill \u2013 1 year\u2019s experience in customer service.','\u2022 J\u00FCrgen M\u00FCller \u2013 25 years\u2019 experience in prestige car sales, vehicle sourcing and dealership management.','\u2022 Zo\u00EB Bront\u00EB-\u00C5ngstr\u00F6m \u2013 9 years\u2019 experience in motor finance.','\u2022 S\u00F8ren M\u00FCller \u2013 3 years\u2019 experience in aftersales.']};
 const SIX=['FCA Compliance officer','Sales','Finance','Customer Service','General Management','Money Laundering Reporting Officer'];
 const chart={
  example:{name:'Example Motors Ltd',directors:['Alex Taylor'],moved:[],body:['Alex Taylor, the director applying for SMF29, will assume the following responsibilities.',...SIX]},
  pair:{name:'A & B Motors Ltd',directors:['Alex Taylor','Sam Morgan'],moved:['Sales','General Management'],body:['Sam Morgan, the director applying for SMF29, will assume the following responsibilities.','FCA Compliance officer','Finance','Customer Service','Money Laundering Reporting Officer','','Alex Taylor, Director, will be responsible for the following.','Sales','','Alex Taylor, Director, will carry out the following day to day, with Sam Morgan retaining oversight.','General Management']},
  board:{name:LONG,directors:BOARD.map(d=>d.name),moved:['Sales','Customer Service','General Management','Money Laundering Reporting Officer'],body:['Zo\u00EB Bront\u00EB-\u00C5ngstr\u00F6m, the director applying for SMF29, will assume the following responsibilities.','FCA Compliance officer','Finance','','Anne-Marie O\u2019Neill, Director, will carry out the following day to day, with Zo\u00EB Bront\u00EB-\u00C5ngstr\u00F6m retaining oversight.','Customer Service','','J\u00FCrgen M\u00FCller, Director, will be responsible for the following.','Sales','General Management','','Priya Shah, Compliance Manager, will be responsible for the following.','Money Laundering Reporting Officer']},
 };
 try{
  const {hashPassword}=await import('../source/lib/password.mjs'),hash=await hashPassword(password);
  for(const [id,role] of [['owner','owner'],['other','staff']])await dash.db.prepare('INSERT INTO portal_accounts(id,email,name,password_hash,role,created) VALUES(?,?,?,?,?,?)').bind(id,id+'@example.invalid',id,hash,role,Date.now()).run();
  server=dash.app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
  for(const id of ['owner','other']){const r=await req('/api/auth/login','POST',{email:id+'@example.invalid',password,remember:true},'');assert.equal(r.status,200);sessions[id]=r.headers.get('set-cookie').split(';')[0];}
  await save('owner',c=>c.push(
   {...company('example'),proposal:proposal('example',{reference:'Proposal dated 3 November 2026'})},
   {...company('pair',{name:'A & B Motors Ltd',phone:'0131 496 0456',email:'hello@abmotors.example',registration:'SC045678',addressLine1:'9 Harbour Street',addressLine2:'',city:'Leith',postcode:'EH6 6AA',tradingAddressSame:'no',tradingAddressLine1:'Forecourt 2, Seafield Road',tradingCity:'Edinburgh',tradingPostcode:'EH6 7LD',vatRegistered:'no',vat:'GB 999 9999 73',smf29Director:'Sam Morgan'}),
    proposal:proposal('pair',{stockCount:'50',priceMin:'3995',priceMax:'18500',directors:[ALEX,SAM],smf29DirectorId:'d2',responsibilities:{compliance:{holder:'d2'},sales:{holder:'d1'},finance:{holder:'d2'},customerService:{holder:'d2'},management:{holder:'d1',oversight:true},mlro:{holder:'d2'}}})},
   {...company('board',{name:LONG,phone:'01274 496 0789',email:'office@mullerson.example',registration:'00012345',vat:'GB 246 8101 21',smf29Director:'Zo\u00EB Bront\u00EB-\u00C5ngstr\u00F6m'}),
    proposal:proposal('board',{stockCount:'60',priceMin:'10000',priceMax:'149995',directors:BOARD,staff:[{id:'s1',name:'Priya Shah',role:'Compliance Manager'}],smf29DirectorId:'d3',responsibilities:{compliance:{holder:'d3'},sales:{holder:'d2'},finance:{holder:'d3'},customerService:{holder:'d1',oversight:true},management:{holder:'d2'},mlro:{holder:'s1'}}})},
   {id:'nameonly',name:'Harbour Lane Vehicles Ltd',contact:'',email:'',phone:'',registration:'',fca:'',notes:'',archived:false},
   {...company('scratch',{name:'Scratch Cars Ltd'}),proposal:proposal('scratch')}));
  await save('other',c=>c.push({...company('theirs',{name:'Other Workspace Cars Ltd',smf29Director:'Sam Other'}),proposal:proposal('theirs',{directors:[{...ALEX,name:'Sam Other'}]})}));

  await t.test('all six documents are offered once each; the two name-only documents need nothing but the name',async()=>{
   let p=await preview('nameonly');assert.deepEqual(p.body.templates.map(x=>x.id),ALL);
   // One category, sent with the catalogue and with every company's readiness; the count of ready documents is real.
   const category=[{id:'fca-application-documents',title:'FCA Application Documents',templateIds:ALL}];
   assert.deepEqual(p.body.categories,category);assert.deepEqual((await(await req('/api/documents/master')).json()).categories,category);
   assert.deepEqual(p.body.templates.filter(x=>!x.missing.length).map(x=>x.id),[CRIME,MITIGATION]);
   assert.equal((await preview('example')).body.templates.filter(x=>!x.missing.length).length,6);assert.deepEqual((await preview('example')).body.categories,category);assert.equal(new Set(p.body.templates.map(x=>x.name)).size,6);
   for(const id of [CRIME,MITIGATION]){
    assert.deepEqual(p.of(id).fields.map(f=>[f.key,f.value]),[['name','Harbour Lane Vehicles Ltd']]);assert.deepEqual(p.of(id).missing,[]);
    const {response,bytes}=await download(id,'nameonly');assertNameOnly(id,bytes,'Harbour Lane Vehicles Ltd');
    assert.equal(response.headers.get('content-disposition'),`attachment; filename="${TITLE[id]} - Harbour Lane Vehicles Ltd.docx"; filename*=UTF-8''${encodeURIComponent(TITLE[id]+' - Harbour Lane Vehicles Ltd.docx')}`);
    assert.match(response.headers.get('cache-control'),/private/);assert.match(response.headers.get('cache-control'),/no-store/);
   }
   // Everything else for this company is paused for its own reasons, without affecting these two.
   for(const id of [MONITORING,PROCEDURES,PLAN,CHART])assert.equal((await generate(id,'nameonly')).status,422,id);
   assert.deepEqual(p.of(CHART).missing.map(m=>[m.key,m.fix]),[['proposal','proposal:reference']]);
   assert.deepEqual(p.of(PLAN).missing.map(m=>m.fix),['proposal:reference','phone','email','tradingAddressSame','registration','addressLine1','vatRegistered']);
   assert.deepEqual(p.of(PLAN).notes.slice(0,1),['Section 1 is left for manual completion in Word.']);for(const id of [CRIME,MITIGATION,CHART])assert.equal(p.of(id).notes.some(n=>/Section 1/.test(n)),false);
   // Names are literal text.
   for(const name of ['A & B Motors Ltd','O\u2019Neill\'s Soci\u00E9t\u00E9 M\u00FCller & S\u00F8n Autohaus Ltd','<Cars> & "Vans" </w:t> &amp; Ltd','(Insert Company Name) $& Motors',LONG]){
    await update('nameonly',{name});for(const id of [CRIME,MITIGATION]){const {response,bytes}=await download(id,'nameonly');assertNameOnly(id,bytes,name);assert.doesNotMatch(response.headers.get('content-disposition').match(/filename="([^"]*)"/)[1],/[<>:"/\\|?*\u0080-\uFFFF]/);}
   }
   // A name too long for a document heading is refused with the reason, never shortened silently.
   await update('nameonly',{name:LONG+' trading as '+LONG});for(const id of [CRIME,MITIGATION])await refused(id,'nameonly',/longer than 160 characters/);
   // A blank name asks for Company Details; nothing is generated.
   await update('nameonly',{name:'   '});for(const id of [CRIME,MITIGATION]){const missing=await refused(id,'nameonly',/company legal name/);assert.deepEqual(missing.map(m=>[m.key,m.fix]),[['name','name']]);}
   await update('nameonly',{name:'Harbour Lane Vehicles Ltd'});
  });

  await t.test('Regulatory Business Plan: fields, stock target, prices, one bullet per director and six page starts',async()=>{
   for(const id of ['example','pair','board']){const {response,bytes}=await download(PLAN,id);assertBusinessPlan(bytes,expected[id]);assert.match(response.headers.get('content-disposition'),/^attachment; filename="Regulatory Business Plan - /);}
   const p=await preview('example');
   assert.deepEqual(p.of(PLAN).fields.map(f=>[f.key,f.value]),[['name','Example Motors Ltd'],['proposal','Confirmed against the proposal (Proposal dated 3 November 2026)'],['stockTarget','47+'],['priceRange','\u00A37,500 - \u00A324,995'],['directors','Alex Taylor \u2013 12 years\u2019 experience in car sales and management'],['phone','0113 496 0123'],['email','sales@examplemotors.example'],['tradingAddress',expected.example.trading],['registration','01234567'],['registeredAddress',expected.example.registered],['vat','GB 123 4567 89']]);
   assert.equal(p.of(PLAN).fields.find(f=>f.key==='stockTarget').hint,'Current stock on the proposal: 37, plus 10');assert.equal(p.of(PLAN).filename,'Regulatory Business Plan - Example Motors Ltd.docx');
   // Target = the proposal's stock count + 10, never a percentage and never rounded.
   for(const [stock,target] of [['37',47],['50',60],['60',70],['0',10],['7',17],['199',209]]){await propose('scratch',{stockCount:stock});assertBusinessPlan((await download(PLAN,'scratch')).bytes,{...expected.example,name:'Scratch Cars Ltd',target});}
   // A missing, ranged or inexact count is never treated as a number.
   for(const bad of ['','30-40','about 40','37.5','-3','40+','thirty']){await propose('scratch',{stockCount:bad});const missing=await refused(PLAN,'scratch',bad?/not one exact whole number/:/Add the current vehicle stock count/);assert.deepEqual(missing.map(m=>[m.key,m.fix]),[['stockTarget','proposal:stockCount']]);}
   await propose('scratch',{stockCount:'37'});
   // Prices: both needed, whole pounds, lowest not above highest; the two places always agree.
   for(const [min,max,pattern] of [['','24995',/Add the lowest vehicle selling price/],['7500','',/Add the highest vehicle selling price/],['24995','7500',/lowest vehicle selling price \(\u00A324,995\) is higher than the highest \(\u00A37,500\)/],['7,500','24995',/not a whole number of pounds/],['0','24995',/not a whole number of pounds/]]){await propose('scratch',{priceMin:min,priceMax:max});assert.deepEqual((await refused(PLAN,'scratch',pattern)).map(m=>m.key),['priceRange']);}
   await propose('scratch',{priceMin:'995',priceMax:'995'});assertBusinessPlan((await download(PLAN,'scratch')).bytes,{...expected.example,name:'Scratch Cars Ltd',min:995,max:995});
   await propose('scratch',{priceMin:'1250000',priceMax:'2000000'});assert.equal(count(inspect((await download(PLAN,'scratch')).bytes).all,'ranging from \u00A31,250,000 - \u00A32,000,000'),1);
   await propose('scratch',{priceMin:'7500',priceMax:'24995'});
   // Directors: everyone needs a name, whole years and areas; the message says whose detail is missing.
   await propose('scratch',{directors:[ALEX,{...SAM,experienceYears:''},{id:'d3',name:'Jo Reed',experienceYears:'two',experienceAreas:''}]});
   let missing=await refused(PLAN,'scratch',/years of relevant experience for Sam Morgan/,/for Jo Reed \(\u201Ctwo\u201D\) must be a whole number/,/areas of experience for Jo Reed/);
   assert.deepEqual(missing.map(m=>m.fix),['proposal:director:d2:years','proposal:director:d3:years','proposal:director:d3:areas']);
   await propose('scratch',{directors:[],smf29DirectorId:''});assert.deepEqual((await refused(PLAN,'scratch',/No directors are saved/)).map(m=>m.fix),['proposal:directors']);
   await propose('scratch',{directors:[ALEX,{...SAM,name:''}],smf29DirectorId:'d1'});await refused(PLAN,'scratch',/full name of director 2/);
   await propose('scratch',{directors:[ALEX,{...ALEX}]},400);
   await propose('scratch',{directors:[ALEX]});
   // VAT, trading address and contact details follow the same saved Company Details as the other documents.
   await update('scratch',{vatRegistered:''});assert.deepEqual((await refused(PLAN,'scratch',/VAT registered to Yes or No/)).map(m=>m.fix),['vatRegistered']);
   await update('scratch',{vatRegistered:'no'});assert.equal(count(inspect((await download(PLAN,'scratch')).bytes).all,'VAT No: XXXXXXXXX'),1);
   await update('scratch',{vatRegistered:'yes',vat:' '});await refused(PLAN,'scratch',/add its VAT number/);await update('scratch',{vat:'GB 123 4567 89'});
   await update('scratch',{tradingAddressSame:''});assert.deepEqual((await refused(PLAN,'scratch',/trading address is the same as the registered office/)).map(m=>m.fix),['tradingAddressSame']);
   await update('scratch',{tradingAddressSame:'no'});assert.deepEqual((await refused(PLAN,'scratch',/Add the trading address/)).map(m=>m.fix),['tradingAddressLine1']);
   await update('scratch',{tradingAddressSame:'yes',phone:'',email:''});assert.deepEqual((await refused(PLAN,'scratch')).map(m=>m.fix),['phone','email']);
   // None of that stops the documents that do not use those details.
   for(const id of [CRIME,MITIGATION,CHART,MONITORING,PROCEDURES])assert.equal((await generate(id,'scratch')).status,200,id);
   await update('scratch',company('scratch',{name:'Scratch Cars Ltd'}));
   // Unconfirmed, missing or foreign proposal details pause the plan and the chart only.
   await propose('scratch',{confirmed:false});for(const id of [PLAN,CHART])assert.deepEqual((await refused(id,'scratch',/have not been confirmed/)).map(m=>m.fix),['proposal:confirmed']);
   await save('owner',c=>{delete c.find(x=>x.id==='scratch').proposal;});for(const id of [PLAN,CHART])await refused(id,'scratch',/No proposal details are saved/);
   await save('owner',c=>{c.find(x=>x.id==='scratch').proposal=proposal('example');},400);
   const row=await dash.db.prepare('SELECT value FROM records WHERE owner=?').bind('owner').first(),stored=JSON.parse(row.value);stored.companies.find(x=>x.id==='scratch').proposal=proposal('example');
   await dash.db.prepare('UPDATE records SET value=? WHERE owner=?').bind(JSON.stringify(stored),'owner').run();
   for(const id of [PLAN,CHART])await refused(id,'scratch',/belong to a different company record/);
   for(const id of [CRIME,MITIGATION,MONITORING,PROCEDURES])assert.equal((await generate(id,'scratch')).status,200,id);
   await save('owner',c=>{c.find(x=>x.id==='scratch').proposal=proposal('scratch');});
   // Unknown keys and oversized proposal values are refused when saving.
   await propose('scratch',{inventedField:'x'},400);await propose('scratch',{smf29Status:'approved'},400);await propose('scratch',{smf29DirectorId:'nobody'},400);
  });

  await t.test('Organisational Structure Chart: directors, Sole Director, SMF29 director and responsibilities come from the proposal details',async()=>{
   for(const id of ['example','pair','board']){const {response,bytes}=await download(CHART,id);assertChart(bytes,chart[id]);assert.match(response.headers.get('content-disposition'),/^attachment; filename="Organisational Structure Chart - /);}
   let p=await preview('pair');
   assert.deepEqual(p.of(CHART).fields.map(f=>[f.key,f.value,f.hint]),[['name','A & B Motors Ltd',''],['proposal','Confirmed against the proposal',''],['directors','Alex Taylor; Sam Morgan','2 directors: \u201CSole Director\u201D is removed'],['smf29','Sam Morgan','Applying for SMF29'],['responsibilities','Sam Morgan: FCA Compliance officer, Finance, Customer Service, Money Laundering Reporting Officer; Alex Taylor (Director): Sales; Alex Taylor (Director, overseen by Sam Morgan): General Management','']]);
   assert.equal((await preview('example')).of(CHART).fields.find(f=>f.key==='directors').hint,'1 director: \u201CSole Director\u201D is kept');
   // The chart needs no VAT, stock, prices, contact details or experience.
   await update('scratch',{vatRegistered:'',vat:'',phone:'',email:'',registration:'',tradingAddressSame:''});await propose('scratch',{stockCount:'',priceMin:'',priceMax:'',directors:[{id:'d1',name:'Alex Taylor'}]});
   assertChart((await download(CHART,'scratch')).bytes,{...chart.example,name:'Scratch Cars Ltd'});assert.equal((await generate(PLAN,'scratch')).status,422);
   // Nobody is chosen by default, even a sole director.
   await propose('scratch',{smf29DirectorId:''});let missing=await refused(CHART,'scratch',/Choose which director on the proposal is applying for SMF29\. Company Details currently says \u201CAlex Taylor\u201D/);assert.deepEqual(missing.map(m=>[m.key,m.fix]),[['smf29','proposal:smf29DirectorId']]);
   // Change of applicant: Company Details and the proposal details must name the same person.
   await propose('scratch',{directors:[ALEX,SAM],smf29DirectorId:'d2',responsibilities:everything('d2')});
   missing=await refused(CHART,'scratch',/Company Details says \u201CAlex Taylor\u201D, the proposal details say \u201CSam Morgan\u201D/);assert.deepEqual(missing.map(m=>m.fix),['proposal:smf29DirectorId']);
   assert.match((await preview('scratch')).of(MONITORING).warnings.join(' '),/proposal details name \u201CSam Morgan\u201D as the SMF29 director, but this document uses \u201CAlex Taylor\u201D/);
   await update('scratch',{smf29Director:'Sam Morgan'});
   assertChart((await download(CHART,'scratch')).bytes,{name:'Scratch Cars Ltd',directors:['Alex Taylor','Sam Morgan'],moved:[],body:['Sam Morgan, the director applying for SMF29, will assume the following responsibilities.',...SIX]});
   assert.deepEqual((await preview('scratch')).of(MONITORING).warnings,[]);
   // A near-match is not accepted silently.
   await update('scratch',{smf29Director:'sam morgan'});await refused(CHART,'scratch',/does not agree/);await update('scratch',{smf29Director:'Sam Morgan'});
   // Responsibilities: unsettled lines are asked for by name; nothing is dropped, invented or moved silently.
   await propose('scratch',{responsibilities:{compliance:{holder:'d2'},sales:{holder:''},finance:{holder:'d2'},mlro:{holder:'gone'}}});
   missing=await refused(CHART,'scratch',/who is responsible for \u201CSales\u201D/,/\u201CCustomer Service\u201D/,/\u201CGeneral Management\u201D/,/saved for \u201CMoney Laundering Reporting Officer\u201D is no longer on the proposal details/);
   assert.deepEqual(missing.map(m=>m.fix),['proposal:responsibility:sales','proposal:responsibility:customerService','proposal:responsibility:management','proposal:responsibility:mlro']);
   // An explicitly different MLRO, separate operational roles, a line that does not apply, and a member of staff.
   await propose('scratch',{staff:[{id:'s1',name:'Morgan Ellis',role:'Sales Manager'}],responsibilities:{compliance:{holder:'d2'},sales:{holder:'s1',oversight:true},finance:{holder:'none'},customerService:{holder:'s1'},management:{holder:'d2'},mlro:{holder:'d1'}}});
   let doc=assertChart((await download(CHART,'scratch')).bytes,{name:'Scratch Cars Ltd',directors:['Alex Taylor','Sam Morgan'],moved:['Sales','Customer Service','Money Laundering Reporting Officer'],body:['Sam Morgan, the director applying for SMF29, will assume the following responsibilities.','FCA Compliance officer','General Management','','Alex Taylor, Director, will be responsible for the following.','Money Laundering Reporting Officer','','Morgan Ellis, Sales Manager, will be responsible for the following.','Customer Service','','Morgan Ellis, Sales Manager, will carry out the following day to day, with Sam Morgan retaining oversight.','Sales']});
   assert.equal(doc.all.includes('Finance'),false);assert.match((await preview('scratch')).of(CHART).fields.find(f=>f.key==='responsibilities').value,/Not applicable: Finance$/);
   await propose('scratch',{staff:[{id:'s1',name:'Morgan Ellis',role:''}]});await refused(CHART,'scratch',/full name and role of the member of staff responsible for \u201CSales\u201D/);
   await propose('scratch',{staff:[],responsibilities:{...everything('d1'),finance:{holder:'none'}}});await refused(CHART,'scratch',/No responsibility is allocated to Sam Morgan, the SMF29 director/);
   // An existing holder is described in the present tense; an applicant is never described as approved.
   await propose('scratch',{smf29Status:'holder',responsibilities:{...everything('d2'),sales:{holder:'d1'}}});
   assertChart((await download(CHART,'scratch')).bytes,{name:'Scratch Cars Ltd',directors:['Alex Taylor','Sam Morgan'],moved:['Sales'],body:['Sam Morgan, the director holding SMF29, is responsible for the following.','FCA Compliance officer','Finance','Customer Service','General Management','Money Laundering Reporting Officer','','Alex Taylor, Director, is responsible for the following.','Sales']});
   for(const id of ['example','pair','board'])assert.equal(/approved|appointed|holding/i.test(inspect((await download(CHART,id)).bytes).all),false);
   // Directors who share a name stay two people, each listed once; long names are never shortened.
   const longName='Alexandria Catherine Montgomery-Fitzwilliam-Cavendish of Northallerton';
   await update('scratch',{smf29Director:longName});await propose('scratch',{smf29Status:'applicant',directors:[{id:'d1',name:'Alex Taylor'},{id:'d2',name:longName},{id:'d3',name:'Alex Taylor'}],responsibilities:{...everything('d2'),sales:{holder:'d3'}}});
   assertChart((await download(CHART,'scratch')).bytes,{name:'Scratch Cars Ltd',directors:['Alex Taylor',longName,'Alex Taylor'],moved:['Sales'],body:[`${longName}, the director applying for SMF29, will assume the following responsibilities.`,'FCA Compliance officer','Finance','Customer Service','General Management','Money Laundering Reporting Officer','','Alex Taylor, Director, will be responsible for the following.','Sales']});
   assert.match((await preview('scratch')).of(CHART).warnings.join(' '),/More than one director is named \u201CAlex Taylor\u201D/);assert.match((await preview('scratch')).of(CHART).warnings.join(' '),/check the layout/);
   // The applicant must be on the director list.
   await propose('scratch',{directors:[{id:'d1',name:'Alex Taylor'}]},400);
   await update('scratch',company('scratch',{name:'Scratch Cars Ltd'}));await save('owner',c=>{c.find(x=>x.id==='scratch').proposal=proposal('scratch');});
  });

  await t.test('the same saved details appear consistently across every document for a company',async()=>{
   for(const id of ['example','pair','board']){
    const docs=Object.fromEntries(await Promise.all(ALL.map(async template=>[template,inspect((await download(template,id)).bytes)]))),v=expected[id],c=chart[id];
    for(const template of ALL){assert(docs[template].all.includes(v.name),template);assert.equal(docs[template].xml.includes('w:highlight'),false,template);}
    const applicant=/^(.*), the director applying for SMF29/.exec(c.body[0])[1];
    // SMF29 director: Monitoring Programme and chart. Directors: business plan Section 8 and chart.
    assert.equal(count(docs[MONITORING].all,`Director \u2013 ${applicant}`),13);assert(docs[CHART].all.includes(`${applicant}, the director applying for SMF29`));
    assert.deepEqual(v.bullets.map(b=>/^\u2022 (.*?) \u2013 /.exec(b)[1]),c.directors);
    // Number, registered office and VAT: Procedures Document and business plan.
    for(const template of [PROCEDURES,PLAN])for(const value of [v.registration,v.registered,'VAT No: '+v.vat])assert.equal(count(docs[template].all,value)>=1,true,template+' '+value);
    // The name-only documents carry nothing but the name.
    for(const template of [CRIME,MITIGATION])for(const value of [v.registration,v.phone,applicant])assert.equal(docs[template].all.includes(value),false,template+' '+value);
   }
  });

  await t.test('rapid switching, concurrent requests, edits and denied access across all six documents',async()=>{
   const jobs=Array.from({length:36},(_,i)=>[ALL[i%6],['example','pair','board'][Math.floor(i/6)%3]]);
   const results=await Promise.all(jobs.map(([template,id])=>download(template,id)));
   results.forEach(({bytes},i)=>{const [template,id]=jobs[i],doc=inspect(bytes),others=['Example Motors Ltd','A & B Motors Ltd',LONG].filter(n=>n!==expected[id].name);
    assert(doc.all.includes(expected[id].name),template+' '+id);for(const other of others)assert.equal(doc.all.includes(other),false,template+' '+id+' has '+other);
    if(template===PLAN)assertBusinessPlan(bytes,expected[id]);else if(template===CHART)assertChart(bytes,chart[id]);else if(template===CRIME||template===MITIGATION)assertNameOnly(template,bytes,expected[id].name);});
   // Repeat downloads are fresh copies with the same content.
   const [a,b]=await Promise.all([download(PLAN,'pair'),download(PLAN,'pair')]);assert.deepEqual(inspect(a.bytes).paragraphs,inspect(b.bytes).paragraphs);
   // A changed name reaches every document from the next download; earlier files are not altered.
   const before=sha(a.bytes);await update('pair',{name:'A & B Motors (Leith) Ltd'});
   for(const template of [CRIME,MITIGATION])assertNameOnly(template,(await download(template,'pair')).bytes,'A & B Motors (Leith) Ltd');
   assertBusinessPlan((await download(PLAN,'pair')).bytes,{...expected.pair,name:'A & B Motors (Leith) Ltd'});assertChart((await download(CHART,'pair')).bytes,{...chart.pair,name:'A & B Motors (Leith) Ltd'});
   assert.equal(sha(a.bytes),before);await update('pair',{name:'A & B Motors Ltd'});
   // Another account's company, an unknown id, a signed-out request and extra fields are all refused.
   for(const template of [PLAN,CRIME,MITIGATION,CHART]){
    assert.equal((await generate(template,'theirs')).status,404);assert.equal((await generate(template,'example',sessions.other)).status,404);assert.equal((await generate(template,'no-such-company')).status,404);assert.equal((await generate(template,'example','')).status,401);
    assert.equal((await req('/api/documents/master','POST',{templateId:template,companyId:'example'},sessions.owner,'https://evil.example')).status,403);
    for(const extra of [{name:'Other Ltd'},{proposal:{stockCount:'999'}},{directors:[]},{file:'x.docx'}])assert.equal((await req('/api/documents/master','POST',{templateId:template,companyId:'example',...extra})).status,400);
    assert.equal((await req(`/master-templates/${template}.master.docx`)).status,404);
   }
   assertNameOnly(CRIME,(await download(CRIME,'theirs',sessions.other)).bytes,'Other Workspace Cars Ltd');
   // Every master is byte-for-byte unchanged and still read-only content; nothing generated was stored.
   for(const id of ALL)assert.equal(sha(await fs.readFile(file[id])),HASH[id],id);
   assert.deepEqual((await fs.readdir(dir)).filter(f=>!/^staff\.sqlite|^\.gitignore$/.test(f)),[]);assert.equal((await dash.db.prepare('SELECT COUNT(*) AS n FROM generated_documents').first()).n,0);
  });
 }finally{if(server)await new Promise(r=>server.close(r));await dash.close();await fs.rm(dir,{recursive:true,force:true});}
});

test('the six documents sit once each, in order, in the single FCA Application Documents category',async()=>{
 const out=require('esbuild').buildSync({stdin:{contents:"export * from './categories';export * from './registry';",resolveDir:path.join(root,'source/lib/master-documents'),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'});
 const loaded={exports:{}};new Function('module','exports','require',out.outputFiles[0].text)(loaded,loaded.exports,require);
 const {documentCategories,categoryProblems,categoryList,masterTemplates}=loaded.exports;
 assert.deepEqual(categoryList(),[{id:'fca-application-documents',title:'FCA Application Documents',templateIds:ALL}]);
 assert.deepEqual(masterTemplates.map(t=>t.id),ALL);assert.equal(new Set(ALL).size,6);assert.deepEqual(categoryProblems(),[]);
 // The definition is reusable: a further category is one more entry, and mistakes are named.
 const extra={id:'ongoing-compliance',title:'Ongoing Compliance',templateIds:[]};
 assert.deepEqual(categoryProblems([...documentCategories,extra]),[]);
 assert.match(categoryProblems([...documentCategories,{...extra,templateIds:[CRIME]}]).join(' '),/is in both “FCA Application Documents” and “Ongoing Compliance”/);
 assert.match(categoryProblems([...documentCategories,{...extra,templateIds:['unknown-document']}]).join(' '),/not a registered document/);
 assert.match(categoryProblems([...documentCategories,{...extra,id:'fca-application-documents'}]).join(' '),/used twice/);
 // The source of the Documents page names no document or category itself: both come from the server.
 const page=await fs.readFile(path.join(root,'source/app/document-centre.tsx'),'utf8');
 for(const fixed of ['FCA Application Documents','fca-application-documents','Regulatory Business Plan','Mitigation Statement',...ALL])assert.equal(page.includes(fixed),false,fixed);
 // Companies carries no generation or download control for these documents.
 const dashboard=await fs.readFile(path.join(root,'source/app/dashboard.tsx'),'utf8');assert.equal(/api\/documents\/master/.test(dashboard),false);
});

test('a new master that differs from the approved structure stops only that document, with the reason',async()=>{
 const out=require('esbuild').buildSync({stdin:{contents:"export * from './engine';export * from './registry';",resolveDir:path.join(root,'source/lib/master-documents'),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'});
 const loaded={exports:{}};new Function('module','exports','require',out.outputFiles[0].text)(loaded,loaded.exports,require);
 const {generate,masterTemplate,MasterMismatch}=loaded.exports;
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'009-pack-mismatch-'));
 const person={id:'d1',name:'Alex Taylor',experienceYears:'12',experienceAreas:'car sales'};
 const company={id:'c',name:'Example Motors Ltd',phone:'0113 496 0123',email:'a@b.example',registration:'01234567',addressLine1:'1 High St',city:'York',postcode:'YO1 1AA',tradingAddressSame:'yes',vatRegistered:'no',smf29Director:'Alex Taylor',
  proposal:{companyId:'c',reference:'',confirmed:true,stockCount:'37',priceMin:'7500',priceMax:'24995',directors:[person],staff:[],smf29DirectorId:'d1',smf29Status:'applicant',responsibilities:Object.fromEntries(['compliance','sales','finance','customerService','management','mlro'].map(k=>[k,{holder:'d1'}]))}};
 const original={};for(const id of [PLAN,CRIME,MITIGATION,CHART])original[id]=await fs.readFile(path.join(masters,id+'.master.docx'));
 async function altered(id,change,same=false,label=''){const files=unzipSync(new Uint8Array(original[id])),before=strFromU8(files['word/document.xml']),after=change(before);assert.equal(after===before,same,'test alteration applied: '+id+' '+label);files['word/document.xml']=strToU8(after);const bytes=Buffer.from(zipSync(files));await fs.writeFile(path.join(dir,id+'.master.docx'),bytes);return {...masterTemplate(id),sha256:sha(bytes)};}
 const highlight='<w:rPr><w:highlight w:val="yellow"/></w:rPr>';
 const cases={
  [CRIME]:[['company name placeholders',x=>x.replace('<w:t>(Insert Company Name)</w:t>','<w:t>The firm</w:t>')],['title',x=>x.replace('<w:t>Financial Crime Procedures \u2013</w:t>','<w:t>Financial Crime Policy \u2013</w:t>')],['heading above a company name',x=>x.replace('<w:t>Policy Statement</w:t>','<w:t>Our Policy</w:t>')],['yellow highlights in the master',x=>x.replace('<w:t>Introduction</w:t>',highlight+'<w:t>Introduction</w:t>')],['“(Insert …)” instructions',x=>x.replace('<w:t>Bribery Act 2010</w:t>','<w:t>Bribery Act 2010 (Insert Date)</w:t>')]],
  [MITIGATION]:[['company name placeholders',x=>x.replace('<w:t>(Insert Company Name)</w:t>','<w:t>(Insert Name)</w:t>')],['title',x=>x.replace('<w:t>Mitigation Statement</w:t>','<w:t>Risk Statement</w:t>')],['yellow highlights in the master',x=>x.replace('<w:t>Financial Solvency</w:t>',highlight+'<w:t>Financial Solvency</w:t>')]],
  [PLAN]:[['“(Insert Dealer Name)” fields',x=>x.replace('<w:t>(Insert Dealer Name)</w:t>','<w:t>The firm</w:t>')],['Section 4 stock sentence wording',x=>x.replace('levels to 60+ vehicles','levels to 65+ vehicles')],['Section 7 price sentence wording',x=>x.replace('\u00A310,000 - \u00A350,000','\u00A310,000 to \u00A350,000')],['Section 8 sample bullet wording',x=>x.replace('[Insert number of years]','[Insert years]')],
   ['highlighted fields inside Section 1',x=>x.replace(/(<w:t[^>]*>1\.Background of the Busines<)/,highlight+'$1')],['Section 1 prompt [VAT Number]',x=>x.replace('[VAT Number]','GB 000 0000 00')],['page-start heading “Initial Disclosure Document (Example)”',x=>x.replace('<w:t>Initial Disclosure Document (Example)</w:t>','<w:t>Initial Disclosure Document</w:t>')],
   ['an unexpected highlighted passage',x=>x.replace(/(<w:t[^>]*>Reason for Applying for FCA Authorisation<)/,highlight+'$1')],['tables',x=>x.replace('<w:sectPr ','<w:tbl><w:tr><w:tc><w:p/></w:tc></w:tr></w:tbl><w:sectPr ')],['“(Insert Phone Number)”',x=>x.replace('(Insert Phone Number)','(Insert Telephone)')]],
  [CHART]:[['paragraph 4',x=>x.replace('<w:t>Sole Director</w:t>','<w:t>Managing Director</w:t>')],['paragraph 7',x=>x.replace('<w:t>Sales</w:t>','<w:t>Sales and Marketing</w:t>')],['paragraphs',x=>x.replace('<w:sectPr ','<w:p><w:r><w:t>Notes</w:t></w:r></w:p><w:sectPr ')],['yellow highlights in the master',x=>x.replace('<w:t>Sole Director</w:t>',highlight+'<w:t>Sole Director</w:t>')],['tables, shapes or pictures',x=>x.replace('<w:sectPr ','<w:tbl><w:tr><w:tc/></w:tr></w:tbl><w:sectPr ')]],
 };
 try{
  for(const [id,list] of Object.entries(cases)){
   await assert.rejects(generate(masterTemplate(id),company,dir),/not installed/,id);
   await altered(id,x=>x,true);await assert.rejects(generate(masterTemplate(id),company,dir),e=>e instanceof MasterMismatch&&/not the approved master/.test(e.message),id);
   for(const [label,change] of list){const changed=await altered(id,change,false,label);await assert.rejects(generate(changed,company,dir),e=>e instanceof MasterMismatch&&e.message.includes(label)&&/No document was produced/.test(e.message)&&e.status===500,id+': '+label);}
   // The untouched masters next to it keep working.
   const ok=await generate(await altered(id,x=>x,true),company,dir);assert.equal(strFromU8(unzipSync(ok.bytes)['word/document.xml']).includes('w:highlight'),false);
  }
  for(const id of [PLAN,CRIME,MITIGATION,CHART])assert.equal(sha(await fs.readFile(path.join(masters,id+'.master.docx'))),HASH[id]);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
