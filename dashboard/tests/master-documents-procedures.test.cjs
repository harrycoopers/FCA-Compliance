'use strict';
// Compliance Procedures Document, and both master documents together, through the real dashboard HTTP API with fictional records.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {unzipSync,zipSync,strFromU8,strToU8}=require('fflate');
const {createDashboard}=require('../dist/server.cjs');
const root=path.resolve(__dirname,'..'),masters=path.join(root,'master-templates');
const PROCEDURES='compliance-procedures-document',MONITORING='compliance-monitoring-programme',DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const password='Isolated local test password 2026',origin='http://localhost:3001';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const decode=s=>s.replace(/&(amp|lt|gt|quot|apos);/g,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[e]);
const YELLOW='<w:highlight w:val="yellow"/>';
const NAME='(Insert Dealer Name)',NUMBER='(Insert Company Number)',ADDRESS='(Insert Registered Office Address)',VAT='(Insert Vat Number \u2013 if not vat registered replace the numbers with x\u2019s)',DIRECTOR='(Directors Name SMF29)';
const count=(text,part)=>text.split(part).length-1;
const literal=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

function inspect(bytes){
 const files=unzipSync(new Uint8Array(bytes)),xml=strFromU8(files['word/document.xml']);
 const text=x=>decode((x.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g)||[]).map(t=>t.replace(/<[^>]+>/g,'')).join(''));
 const blocks=xml.match(/<w:p(?:\s[^>]*)?>.*?<\/w:p>/gs)||[],paragraphs=blocks.map(text);
 return {files,xml,blocks,paragraphs,all:paragraphs.join('\n'),skeleton:xml.split(YELLOW).join('').replace(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g,'<w:t/>')};
}
/** The master's text after one pass of the allowed substitutions and nothing else. */
const planned=(master,values)=>{const keys=Object.keys(values),re=new RegExp(keys.map(literal).join('|'),'g');return master.paragraphs.map(p=>p.replace(re,m=>values[m]));};
function assertSameDocumentExceptText(doc,master){
 assert.equal(doc.xml.includes('w:highlight'),false,'no highlighting remains');
 assert.equal(doc.skeleton,master.skeleton,'formatting and structure are unchanged apart from text and highlights');
 assert.deepEqual(Object.keys(doc.files),Object.keys(master.files));
 for(const [file,value] of Object.entries(master.files))if(file!=='word/document.xml')assert.equal(sha(doc.files[file]),sha(value),file);
}

test('Compliance Procedures Document and the Monitoring Programme are generated independently from saved details',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'009-procedures-test-'));
 const env={NODE_ENV:'development',PORTAL_ORIGIN:origin,DASHBOARD_DATA_DIR:dir,DASHBOARD_SCHEDULER_ENABLED:'false'};
 const file={[PROCEDURES]:path.join(masters,PROCEDURES+'.master.docx'),[MONITORING]:path.join(masters,MONITORING+'.master.docx')};
 const bytes={[PROCEDURES]:await fs.readFile(file[PROCEDURES]),[MONITORING]:await fs.readFile(file[MONITORING])};
 const master={[PROCEDURES]:inspect(bytes[PROCEDURES]),[MONITORING]:inspect(bytes[MONITORING])};
 const dash=await createDashboard({root,website:{locals:{}},env});let server,base;const sessions={};
 const req=(url,method='GET',body,cookie=sessions.owner,from=origin)=>fetch(base+url,{method,headers:{cookie:cookie||'',origin:from,...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});
 const company=(id,extra)=>({id,name:'Example Motor Group Ltd',contact:'',email:'',phone:'',registration:'01234567',fca:'',notes:'',archived:false,addressLine1:'Unit 4, Riverside Trade Park',addressLine2:'Canal Road',city:'Leeds',postcode:'LS12 2AB',vatRegistered:'yes',vat:'GB 123 4567 89',smf29Director:'Alex Taylor',...extra});
 const EXAMPLE={name:'Example Motor Group Ltd',registration:'01234567',address:'Unit 4, Riverside Trade Park, Canal Road, Leeds, LS12 2AB',vat:'GB 123 4567 89',director:'Alex Taylor'};
 async function saveCompanies(who,change){const state=await(await req('/api/data','GET',undefined,sessions[who])).json();change(state.data.companies);const r=await req('/api/data','POST',{data:state.data,revision:state.revision},sessions[who]);assert.equal(r.status,200,await r.clone().text());}
 const update=(id,values)=>saveCompanies('owner',c=>Object.assign(c.find(x=>x.id===id),values));
 const generate=(templateId,companyId,cookie=sessions.owner)=>req('/api/documents/master','POST',{templateId,companyId},cookie);
 async function download(templateId,companyId,cookie){const r=await generate(templateId,companyId,cookie);assert.equal(r.status,200,r.status===200?'':templateId+' '+companyId+' '+await r.clone().text());assert.equal(r.headers.get('content-type'),DOCX);return {response:r,bytes:Buffer.from(await r.arrayBuffer())};}
 const preview=async(companyId,cookie=sessions.owner)=>{const r=await req('/api/documents/master?companyId='+encodeURIComponent(companyId),'GET',undefined,cookie);const body=await r.json();return {status:r.status,body,of:id=>body.templates.find(x=>x.id===id)};};
 function assertProcedures(docx,v){
  const doc=inspect(docx),m=master[PROCEDURES];
  assert.deepEqual(doc.paragraphs,planned(m,{[NAME]:v.name,[NUMBER]:v.registration,[ADDRESS]:v.address,[VAT]:v.vat}));
  assert.equal(doc.paragraphs.filter((p,i)=>p!==m.paragraphs[i]).length,7,'seven paragraphs carry the nine replacements');
  assertSameDocumentExceptText(doc,m);
  // Title area: the name sits beneath the title in its own 14 pt bold italic paragraph.
  assert.equal(doc.paragraphs[0],'Compliance Procedures Document');assert.equal(doc.paragraphs[1],v.name);
  assert.equal(count(doc.blocks[1],'<w:b/><w:bCs/><w:i/><w:iCs/><w:sz w:val="28"/><w:szCs w:val="28"/>'),3);
  // Registration lines: labels once each, both explicit line breaks kept, original trailing spaces kept.
  const registration=doc.blocks.find(b=>b.includes('Registered in England and Wales:'));
  assert.equal(count(registration,'<w:br/>'),2);assert.equal(count(registration,'<w:proofErr '),2);
  assert.match(registration,/Registered in England and Wales:<\/w:t>.*<w:br\/><w:t xml:space="preserve">Registered Office: <\/w:t>.*<w:t xml:space="preserve"> {60}<\/w:t>.*<w:br\/><w:t xml:space="preserve">VAT No: <\/w:t>/s);
  for(const label of ['Registered in England and Wales:','Registered Office: ','VAT No: '])assert.equal(count(doc.all,label),1,label);
  // The sample footer's FCA number is not a field.
  assert.equal(count(doc.all,'Financial Conduct Authority (FCA No. XXXXX).'),1);
  return doc;
 }
 function assertMonitoring(docx,name,director){
  const doc=inspect(docx),m=master[MONITORING];
  assert.deepEqual(doc.paragraphs,planned(m,{[NAME]:name,[DIRECTOR]:director}));
  assert.equal(doc.paragraphs.filter((p,i)=>p!==m.paragraphs[i]).length,17);assertSameDocumentExceptText(doc,m);
  const table=doc.xml.slice(doc.xml.lastIndexOf('<w:tbl>'),doc.xml.lastIndexOf('</w:tbl>')),rows=table.match(/<w:tr[\s>].*?<\/w:tr>/gs);
  assert.equal(rows.length,14);for(const row of rows)assert.equal(count(row,'<w:tc>'),4);
  assert.equal(count(table,'>Director \u2013 '+decodeForXml(director)+'<')+count(table,'<w:t>Director</w:t>'),13);
  assert.equal(count(table,'<w:sz w:val="18"/>'),count(m.xml.slice(m.xml.lastIndexOf('<w:tbl>')),'<w:sz w:val="18"/>'));
  return doc;
 }
 const decodeForXml=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 try{
  const {hashPassword}=await import('../source/lib/password.mjs'),hash=await hashPassword(password);
  for(const [id,role] of [['owner','owner'],['other','staff']])await dash.db.prepare('INSERT INTO portal_accounts(id,email,name,password_hash,role,created) VALUES(?,?,?,?,?,?)').bind(id,id+'@example.invalid',id,hash,role,Date.now()).run();
  server=dash.app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
  for(const id of ['owner','other']){const r=await req('/api/auth/login','POST',{email:id+'@example.invalid',password,remember:true},'');assert.equal(r.status,200);sessions[id]=r.headers.get('set-cookie').split(';')[0];}
  await saveCompanies('owner',c=>c.push(
   company('example'),
   company('twin-a',{name:'Twin Motors Ltd',registration:'00012345',smf29Director:'Priya Shah'}),
   company('twin-b',{name:'Twin Motors Ltd',registration:'SC045678',addressLine1:'9 Harbour Street',addressLine2:'',city:'Leith',postcode:'EH6 6AA',vatRegistered:'no',vat:'GB 999 9999 73',smf29Director:'Callum Reid'}),
   company('unset',{name:'Unset VAT Cars Ltd',vatRegistered:undefined,vat:''}),
   company('legacy',{name:'Legacy Record Ltd',vatRegistered:undefined,vat:'GB 555 5555 55',smf29Director:undefined}),
   company('nodirector',{name:'No Director Yet Ltd',smf29Director:''})));
  await saveCompanies('other',c=>c.push(company('theirs',{name:'Other Workspace Cars Ltd',registration:'09999999',smf29Director:'Sam Other'})));

  await t.test('each document reports its own readiness; neither blocks the other',async()=>{
   // Before a company is chosen the server lists the registered documents only, with no company data.
   const catalogue=await(await req('/api/documents/master')).json();assert.deepEqual(catalogue,{templates:[{id:MONITORING,name:'Compliance Monitoring Programme'},{id:PROCEDURES,name:'Compliance Procedures Document'},{id:'regulatory-business-plan',name:'Regulatory Business Plan'},{id:'financial-crime-procedures',name:'Financial Crime Procedures'},{id:'mitigation-statement',name:'Mitigation Statement'},{id:'organisational-structure-chart',name:'Organisational Structure Chart'}],categories:[{id:'fca-application-documents',title:'FCA Application Documents',templateIds:[MONITORING,PROCEDURES,'regulatory-business-plan','financial-crime-procedures','mitigation-statement','organisational-structure-chart']}]});
   assert.equal((await req('/api/documents/master','GET',undefined,'')).status,401);
   let p=await preview('example');assert.equal(p.body.templates.length,6);
   assert.deepEqual(p.of(PROCEDURES).fields.map(f=>[f.key,f.value]),[['name',EXAMPLE.name],['registration',EXAMPLE.registration],['registeredAddress',EXAMPLE.address],['vat',EXAMPLE.vat]]);
   assert.deepEqual(p.of(PROCEDURES).missing,[]);assert.deepEqual(p.of(MONITORING).missing,[]);
   assert.equal(p.of(PROCEDURES).filename,'Compliance Procedures Document - Example Motor Group Ltd.docx');assert.equal(p.of(MONITORING).filename,'Compliance Monitoring Programme - Example Motor Group Ltd.docx');
   // The footer review note belongs to the Procedures card only, and never blocks it.
   assert.equal(p.of(PROCEDURES).notes.length,1);assert.match(p.of(PROCEDURES).notes[0],/Website footer/);assert.deepEqual(p.of(MONITORING).notes,[]);
   // Unknown VAT status asks for completion; it is never read as "No", even when a number or a blank is stored.
   for(const id of ['unset','legacy']){p=await preview(id);assert.deepEqual(p.of(PROCEDURES).missing.map(m=>[m.key,m.fix]),[['vat','vatRegistered']],id);assert.match(p.of(PROCEDURES).missing[0].message,/Yes or No/);assert.equal((await generate(PROCEDURES,id)).status,422);}
   // …and does not block the Monitoring Programme.
   assert.deepEqual((await preview('unset')).of(MONITORING).missing,[]);assertMonitoring((await download(MONITORING,'unset')).bytes,'Unset VAT Cars Ltd','Alex Taylor');
   // A missing SMF29 applicant blocks the Monitoring Programme only.
   p=await preview('nodirector');assert.deepEqual(p.of(MONITORING).missing.map(m=>[m.key,m.fix]),[['smf29Director','smf29Director']]);assert.deepEqual(p.of(PROCEDURES).missing,[]);
   p=await preview('legacy');assert.deepEqual(p.of(MONITORING).missing.map(m=>m.key),['smf29Director']);
   let r=await generate(MONITORING,'nodirector');assert.equal(r.status,422);assert.match(r.headers.get('content-type'),/json/);
   assertProcedures((await download(PROCEDURES,'nodirector')).bytes,{...EXAMPLE,name:'No Director Yet Ltd'});
   // Registered for VAT without a number: Procedures only, pointing at the number.
   await update('unset',{vatRegistered:'yes',vat:'  '});p=await preview('unset');assert.deepEqual(p.of(PROCEDURES).missing.map(m=>[m.key,m.fix]),[['vat','vat']]);assert.match(p.of(PROCEDURES).missing[0].message,/VAT number/);
   r=await generate(PROCEDURES,'unset');assert.equal(r.status,422);assert.deepEqual((await r.json()).missing.map(m=>m.key),['vat']);assert.deepEqual((await preview('unset')).of(MONITORING).missing,[]);
   // Every missing detail is listed with the Company Details field that fixes it.
   await update('unset',{registration:' ',addressLine1:'',addressLine2:'',city:'',postcode:'',vatRegistered:''});
   p=await preview('unset');assert.deepEqual(p.of(PROCEDURES).missing.map(m=>[m.key,m.fix]),[['registration','registration'],['registeredAddress','addressLine1'],['vat','vatRegistered']]);
   r=await generate(PROCEDURES,'unset');assert.equal(r.status,422);
   // The VAT status only accepts Yes, No or unset.
   const state=await(await req('/api/data')).json();state.data.companies.find(c=>c.id==='unset').vatRegistered='maybe';assert.equal((await req('/api/data','POST',{data:state.data,revision:state.revision})).status,400);
  });

  await t.test('nine replacements, no highlighting, no instructions or stray brackets, formatting intact',async()=>{
   const {response,bytes:docx}=await download(PROCEDURES,'example'),doc=assertProcedures(docx,EXAMPLE),m=master[PROCEDURES];
   assert.equal(count(m.all,NAME),6);assert.equal(count(m.all,NUMBER),1);assert.equal(count(m.all,ADDRESS),1);assert.equal(count(m.all,VAT),1);assert.equal(count(m.xml,YELLOW),13);
   assert.equal(count(doc.all,EXAMPLE.name),6);assert.equal(count(doc.all,EXAMPLE.registration),1);assert.equal(count(doc.all,EXAMPLE.address),1);assert.equal(count(doc.all,EXAMPLE.vat),1);
   assert.equal(/insert/i.test(doc.all),/insert/i.test(m.all.split(NAME).join('').split(NUMBER).join('').split(ADDRESS).join('').split(VAT).join('')));assert.equal(doc.all.includes('(Insert'),false);assert.equal(doc.all.includes('vat registered'),false);
   assert.equal(count(doc.all,'('),count(m.all,'(')-9);assert.equal(count(doc.all,')'),count(m.all,')')-9);
   assert.equal(doc.paragraphs.at(-3),'Registered in England and Wales: 01234567Registered Office: Unit 4, Riverside Trade Park, Canal Road, Leeds, LS12 2AB'+' '.repeat(63)+'VAT No: GB 123 4567 89');
   // No director details in this document, and the six name locations are the expected ones.
   assert.equal(doc.all.includes('Alex Taylor'),false);
   for(const sentence of ['Example Motor Group Ltd is committed to maintaining full compliance','Example Motor Group Ltd is committed to achieving good outcomes','values on which Example Motor Group Ltd is built.','Example Motor Group Ltd is committed to fostering a diverse and inclusive','Example Motor Group Ltd is a credit broker, not a lender. We are authorised and regulated by the Financial Conduct Authority (FCA No. XXXXX).'])assert.equal(count(doc.all,sentence),1,sentence);
   assert.match(response.headers.get('cache-control'),/private/);assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(response.headers.get('x-content-type-options'),'nosniff');
   assert.equal(response.headers.get('content-disposition'),"attachment; filename=\"Compliance Procedures Document - Example Motor Group Ltd.docx\"; filename*=UTF-8''Compliance%20Procedures%20Document%20-%20Example%20Motor%20Group%20Ltd.docx");
   // The Monitoring Programme for the same company keeps its own rules and none of these.
   const monitoring=assertMonitoring((await download(MONITORING,'example')).bytes,EXAMPLE.name,EXAMPLE.director);
   assert.equal(count(monitoring.all,EXAMPLE.name),4);assert.equal(count(monitoring.all,'Director \u2013 Alex Taylor'),13);
   for(const absent of [EXAMPLE.registration,EXAMPLE.vat,'Riverside Trade Park','XXXXXXXXX'])assert.equal(monitoring.all.includes(absent),false,absent);
  });

  await t.test('VAT: the saved number when registered, the nine-X mask when explicitly not registered',async()=>{
   // twin-b is explicitly unregistered and still has a stale number stored.
   let doc=assertProcedures((await download(PROCEDURES,'twin-b')).bytes,{name:'Twin Motors Ltd',registration:'SC045678',address:'9 Harbour Street, Leith, EH6 6AA',vat:'XXXXXXXXX'});
   assert.equal(doc.all.includes('999'),false);assert.equal(count(doc.all,'VAT No: XXXXXXXXX'),1);assert.equal(count(doc.all,'XXXXX'),2,'the mask, and the untouched FCA No. XXXXX');
   assert.equal((await preview('twin-b')).of(PROCEDURES).fields.find(f=>f.key==='vat').value,'XXXXXXXXX');
   await update('twin-b',{vatRegistered:'yes'});doc=assertProcedures((await download(PROCEDURES,'twin-b')).bytes,{name:'Twin Motors Ltd',registration:'SC045678',address:'9 Harbour Street, Leith, EH6 6AA',vat:'GB 999 9999 73'});
   await update('twin-b',{vatRegistered:''});assert.equal((await generate(PROCEDURES,'twin-b')).status,422);
   await update('twin-b',{vatRegistered:'no'});
  });

  await t.test('values are literal text: leading zeros, letters, ampersands, apostrophes, accents and long addresses',async()=>{
   const long='Suite 12, The Old Wool Exchange Building, Northern Counties Business & Enterprise Park, Great Horton Road West';
   const cases=[
    [{name:'A & B Motors Ltd',registration:'00012345',addressLine1:' 1 High St ',addressLine2:'',city:'York',postcode:' YO1 1AA '},{address:'1 High St, York, YO1 1AA'}],
    [{name:'O\u2019Neill\'s Soci\u00E9t\u00E9 M\u00FCller & S\u00F8n Autohaus Ltd',registration:'NI612345',addressLine1:'12 D\u00FAn Laoghaire Quay',addressLine2:'',city:'',postcode:''},{address:'12 D\u00FAn Laoghaire Quay'}],
    [{name:'Example Motor Group Ltd',registration:'OC301234',addressLine1:long,addressLine2:long,city:'Bradford, West Yorkshire',postcode:'BD7 1AA'},{address:`${long}, ${long}, Bradford, West Yorkshire, BD7 1AA`}],
    [{name:'<Cars> & "Vans" </w:t> &amp; Ltd',registration:'<0>&1',addressLine1:'5 <b>Lane</b> & Co',addressLine2:'',city:'',postcode:''},{address:'5 <b>Lane</b> & Co'}],
    // Values that look like other placeholders stay exactly as saved.
    [{name:NUMBER+' Motors',registration:NAME,addressLine1:'A '+VAT+' B',addressLine2:ADDRESS,city:'',postcode:'',vat:'$& '+NUMBER},{address:'A '+VAT+' B, '+ADDRESS}],
   ];
   for(const [values,want] of cases){
    await update('example',{vat:EXAMPLE.vat,...values});
    const {response,bytes:docx}=await download(PROCEDURES,'example');
    const doc=assertProcedures(docx,{name:values.name,registration:values.registration,address:want.address,vat:values.vat||EXAMPLE.vat});
    assert.equal(doc.paragraphs.find(p=>p.startsWith('Registered in England and Wales: ')).startsWith('Registered in England and Wales: '+values.registration+'Registered Office: '+want.address+'   '),true);
    assert.doesNotMatch(response.headers.get('content-disposition').match(/filename="([^"]*)"/)[1],/[<>:"/\\|?*\u0080-\uFFFF]/);
   }
   // A line break inside a saved value is refused rather than written into the paragraph.
   await update('example',{addressLine1:'1 High St\nYork'});assert.equal((await generate(PROCEDURES,'example')).status,422);
   await update('example',company('example'));
  });

  await t.test('duplicate names, rapid switching, concurrent and repeated requests stay with the selected company',async()=>{
   const twinA={name:'Twin Motors Ltd',registration:'00012345',address:EXAMPLE.address,vat:EXAMPLE.vat},twinB={name:'Twin Motors Ltd',registration:'SC045678',address:'9 Harbour Street, Leith, EH6 6AA',vat:'XXXXXXXXX'};
   // Same name, different IDs: each gets its own number, address and VAT line, back to back.
   const [a,b,a2]=await Promise.all([download(PROCEDURES,'twin-a'),download(PROCEDURES,'twin-b'),download(PROCEDURES,'twin-a')]);
   assertProcedures(a.bytes,twinA);assertProcedures(b.bytes,twinB);assert.equal(inspect(a.bytes).xml,inspect(a2.bytes).xml);
   assert.equal(inspect(a.bytes).all.includes('SC045678'),false);assert.equal(inspect(b.bytes).all.includes('00012345'),false);
   const jobs=Array.from({length:30},(_,i)=>[[PROCEDURES,'example','owner',EXAMPLE],[MONITORING,'example','owner',EXAMPLE],[PROCEDURES,'twin-a','owner',twinA],[PROCEDURES,'twin-b','owner',twinB],[MONITORING,'twin-b','owner',{name:'Twin Motors Ltd',director:'Callum Reid'}],[PROCEDURES,'theirs','other',{...EXAMPLE,name:'Other Workspace Cars Ltd',registration:'09999999'}]][i%6]);
   const results=await Promise.all(jobs.map(([template,id,who])=>download(template,id,sessions[who])));
   results.forEach(({response,bytes:docx},i)=>{const [template,,,v]=jobs[i];if(template===PROCEDURES)assertProcedures(docx,v);else assertMonitoring(docx,v.name,v.director);assert.match(response.headers.get('content-disposition'),template===PROCEDURES?/^attachment; filename="Compliance Procedures Document - /:/^attachment; filename="Compliance Monitoring Programme - /);});
   // Denied access: another account's company cannot be previewed or generated, for either document.
   for(const template of [PROCEDURES,MONITORING]){assert.equal((await generate(template,'theirs')).status,404);assert.equal((await generate(template,'example',sessions.other)).status,404);assert.equal((await generate(template,'example','')).status,401);}
   assert.equal((await preview('example',sessions.other)).status,404);
   for(const extra of [{vat:'GB1'},{registration:'1'},{values:{}},{file:'x.docx'}])assert.equal((await req('/api/documents/master','POST',{templateId:PROCEDURES,companyId:'example',...extra})).status,400);
   for(const url of ['/master-templates/compliance-procedures-document.master.docx','/assets/compliance-procedures-document.master.docx'])assert.equal((await req(url)).status,404,url);
   // Edited details change the next download only; the earlier file and other companies stay as they were.
   const before=sha(a.bytes);await update('twin-a',{registration:'00054321',postcode:'LS1 4DY'});
   assertProcedures((await download(PROCEDURES,'twin-a')).bytes,{...twinA,registration:'00054321',address:'Unit 4, Riverside Trade Park, Canal Road, Leeds, LS1 4DY'});
   assert.equal(sha(a.bytes),before);assertProcedures(a.bytes,twinA);assertProcedures((await download(PROCEDURES,'twin-b')).bytes,twinB);
   // Both masters are untouched and nothing was stored.
   assert.equal(sha(await fs.readFile(file[PROCEDURES])),'116c956cd406af9a79bb7095f6a157d91ac8f8ef18f49b606c9d11efbfdd10e2');assert.equal(sha(await fs.readFile(file[MONITORING])),'6845a643d0e47695eff5c9845de12bd9277f1ca01f3fd6e52c07e6a0a42cad89');
   assert.deepEqual((await fs.readdir(dir)).filter(f=>!/^staff\.sqlite|^\.gitignore$/.test(f)),[]);assert.equal((await dash.db.prepare('SELECT COUNT(*) AS n FROM generated_documents').first()).n,0);
  });
 }finally{if(server)await new Promise(r=>server.close(r));await dash.close();await fs.rm(dir,{recursive:true,force:true});}
});

test('a Procedures master that differs from the approved structure is rejected with a clear error',async t=>{
 const out=require('esbuild').buildSync({stdin:{contents:"export * from './engine';export * from './compliance-procedures-document';export * from './registry';",resolveDir:path.join(root,'source/lib/master-documents'),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'});
 const loaded={exports:{}};new Function('module','exports','require',out.outputFiles[0].text)(loaded,loaded.exports,require);
 const {generate,complianceProceduresDocument:template,MasterMismatch,vatMask,masterTemplates}=loaded.exports;
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'009-procedures-mismatch-')),target=path.join(dir,template.file),original=await fs.readFile(path.join(masters,template.file));
 const company={name:'Example Motor Group Ltd',registration:'01234567',addressLine1:'1 High St',city:'York',postcode:'YO1 1AA',vatRegistered:'no',vat:'GB1'};
 const altered=async(change,same=false)=>{const files=unzipSync(new Uint8Array(original)),before=strFromU8(files['word/document.xml']),after=change(before);assert.equal(after===before,same,'test alteration applied');files['word/document.xml']=strToU8(after);const bytes=Buffer.from(zipSync(files));await fs.writeFile(target,bytes);return {...template,sha256:sha(bytes)};};
 try{
  assert.equal(vatMask,'XXXXXXXXX');assert.deepEqual(masterTemplates.map(x=>x.id),['compliance-monitoring-programme','compliance-procedures-document','regulatory-business-plan','financial-crime-procedures','mitigation-statement','organisational-structure-chart']);
  await assert.rejects(generate(template,company,dir),/not installed/);
  await altered(x=>x,true);await assert.rejects(generate(template,company,dir),e=>e instanceof MasterMismatch&&/not the approved master/.test(e.message));
  const cases=[
   ['company name placeholders',x=>x.replace('<w:t>(Insert Dealer Name)</w:t>','<w:t>The firm</w:t>')],
   ['name beneath the title',x=>x.replace('<w:t>(Insert Dealer Name</w:t>','<w:t>Prepared for (Insert Dealer Name</w:t>')],
   ['registration paragraph wording',x=>x.replace('<w:t xml:space="preserve">VAT No: </w:t>','<w:t xml:space="preserve">VAT Number: </w:t>')],
   ['registration paragraph wording',x=>x.replace('<w:t>(Insert Company Number)</w:t>','<w:t>(Insert Company No)</w:t>')],
   ['FCA No. XXXXX',x=>x.replace('(FCA No. XXXXX).','(FCA No. 123456).')],
   ['“(Insert …)” instructions',x=>x.replace('All finance applications are subject to status','(Insert Terms) All finance applications are subject to status')],
   ['yellow highlights',x=>x.replace('<w:t>Website footer</w:t>','<w:rPr><w:highlight w:val="yellow"/></w:rPr><w:t>Website footer</w:t>')],
   ['tables',x=>x.replace('<w:sectPr ','<w:tbl><w:tr><w:tc><w:p/></w:tc></w:tr></w:tbl><w:sectPr ')],
  ];
  for(const [label,change] of cases){const changed=await altered(change);await assert.rejects(generate(changed,company,dir),e=>e instanceof MasterMismatch&&e.message.includes(label)&&/No document was produced/.test(e.message)&&e.status===500,label);}
  const ok=await generate(await altered(x=>x,true),company,dir),xml=strFromU8(unzipSync(ok.bytes)['word/document.xml']);
  assert.equal(ok.filename,'Compliance Procedures Document - Example Motor Group Ltd.docx');assert.equal(xml.includes('w:highlight'),false);assert.match(xml,/<w:t xml:space="preserve">VAT No: <\/w:t><\/w:r><w:r[^>]*><w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr><w:t xml:space="preserve">XXXXXXXXX<\/w:t>/);assert.equal(xml.includes('GB1'),false);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
