'use strict';
// Reusable master-document generator, exercised through the real dashboard HTTP API with fictional records.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {unzipSync,zipSync,strFromU8,strToU8}=require('fflate');
const {createDashboard}=require('../dist/server.cjs');
const root=path.resolve(__dirname,'..'),masterFile=path.join(root,'master-templates','compliance-monitoring-programme.master.docx');
const TEMPLATE='compliance-monitoring-programme',DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const password='Isolated local test password 2026',origin='http://localhost:3001';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const decode=s=>s.replace(/&(amp|lt|gt|quot|apos);/g,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[e]);
const YELLOW='<w:highlight w:val="yellow"/>';

function inspect(bytes){
 const files=unzipSync(new Uint8Array(bytes)),xml=strFromU8(files['word/document.xml']);
 const text=x=>decode((x.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g)||[]).map(t=>t.replace(/<[^>]+>/g,'')).join(''));
 const paragraphs=(xml.match(/<w:p(?:\s[^>]*)?>.*?<\/w:p>/gs)||[]).map(text);
 const table=xml.slice(xml.lastIndexOf('<w:tbl>'),xml.lastIndexOf('</w:tbl>'));
 const rows=(table.match(/<w:tr[\s>].*?<\/w:tr>/gs)||[]).map(r=>(r.match(/<w:tc>.*?<\/w:tc>/gs)||[]));
 return {files,xml,paragraphs,rows,cells:rows.map(r=>r.map(text)),all:paragraphs.join('\n'),
  skeleton:xml.split(YELLOW).join('').replace(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g,'<w:t/>')};
}

test('Compliance Monitoring Programme is generated from saved company details only',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'009-master-doc-test-'));
 const env={NODE_ENV:'development',PORTAL_ORIGIN:origin,DASHBOARD_DATA_DIR:dir,DASHBOARD_SCHEDULER_ENABLED:'false'};
 const masterBytes=await fs.readFile(masterFile),masterHash=sha(masterBytes),master=inspect(masterBytes);
 const dash=await createDashboard({root,website:{locals:{}},env});let server,base;
 const sessions={};
 const req=(url,method='GET',body,cookie=sessions.owner,from=origin)=>fetch(base+url,{method,headers:{cookie:cookie||'',origin:from,...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});
 const company=(id,name,smf29Director)=>({id,name,smf29Director,contact:'',email:'',phone:'',registration:'',fca:'',notes:'',archived:false});
 async function saveCompanies(who,change){const state=await(await req('/api/data','GET',undefined,sessions[who])).json();change(state.data.companies);const r=await req('/api/data','POST',{data:state.data,revision:state.revision},sessions[who]);assert.equal(r.status,200,await r.clone().text());}
 const generate=(companyId,cookie=sessions.owner,templateId=TEMPLATE)=>req('/api/documents/master','POST',{templateId,companyId},cookie);
 async function download(companyId,cookie){const r=await generate(companyId,cookie);assert.equal(r.status,200,r.status===200?'':await r.clone().text());assert.equal(r.headers.get('content-type'),DOCX);return {response:r,bytes:Buffer.from(await r.arrayBuffer())};}
 const preview=async(companyId,cookie=sessions.owner)=>{const r=await req('/api/documents/master?companyId='+encodeURIComponent(companyId),'GET',undefined,cookie);return {status:r.status,body:await r.json()};};
 function assertCompleted(bytes,name,director){
  const doc=inspect(bytes);
  // Exactly the planned text: every paragraph equals the master's with the two placeholders replaced.
  const planned=master.paragraphs.map(p=>p.replace(/\(Insert Dealer Name\)|\(Directors Name SMF29\)/g,m=>m==='(Insert Dealer Name)'?name:director));
  assert.deepEqual(doc.paragraphs,planned);
  assert.equal(doc.paragraphs.filter((p,i)=>p!==master.paragraphs[i]).length,17,'seventeen completed fields');
  assert.equal(doc.paragraphs[1],name,'cover name');
  assert.equal(master.paragraphs.filter(p=>p.includes('(Insert Dealer Name)')).length,4);
  // Thirteen director cells; header and the first three columns untouched.
  assert.equal(doc.rows.length,14);assert(doc.rows.every(r=>r.length===4));
  assert.deepEqual(doc.cells[0],master.cells[0]);
  for(let i=1;i<14;i++){assert.equal(doc.cells[i][3],'Director \u2013 '+director);assert.deepEqual(doc.cells[i].slice(0,3),master.cells[i].slice(0,3));}
  // Highlighting removed from the copy only; all other formatting, structure and package parts identical.
  assert.equal(doc.xml.includes('w:highlight'),false);assert.equal(master.xml.split(YELLOW).length-1,47);
  assert.equal(doc.skeleton,master.skeleton,'formatting and structure are unchanged apart from text and highlights');
  assert.deepEqual(Object.keys(doc.files),Object.keys(master.files));
  for(const [file,value] of Object.entries(master.files))if(file!=='word/document.xml')assert.equal(sha(doc.files[file]),sha(value),file);
  return doc;
 }
 try{
  const {hashPassword}=await import('../source/lib/password.mjs'),hash=await hashPassword(password);
  for(const [id,role] of [['owner','owner'],['other','staff']])await dash.db.prepare('INSERT INTO portal_accounts(id,email,name,password_hash,role,created) VALUES(?,?,?,?,?,?)').bind(id,id+'@example.invalid',id,hash,role,Date.now()).run();
  server=dash.app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
  for(const id of ['owner','other']){const r=await req('/api/auth/login','POST',{email:id+'@example.invalid',password,remember:true},'');assert.equal(r.status,200);sessions[id]=r.headers.get('set-cookie').split(';')[0];}
  await saveCompanies('owner',c=>c.push(company('example','Example Motor Group Ltd','Alex Taylor'),company('ab','A & B Motors Ltd','Anne-Marie O\u2019Neill'),company('blank','Blank Details Ltd','')));
  await saveCompanies('other',c=>c.push(company('theirs','Other Workspace Cars Ltd','Sam Other')));

  await t.test('requests need a signed-in account, the dashboard origin and a company in that account',async()=>{
   assert.equal((await generate('example','')).status,401);assert.equal((await preview('example','')).status,401);
   assert.equal((await req('/api/documents/master','POST',{templateId:TEMPLATE,companyId:'example'},sessions.owner,'https://evil.invalid')).status,403);
   // Another account's company is invisible, in both directions.
   assert.equal((await generate('theirs')).status,404);assert.equal((await preview('theirs')).status,404);
   assert.equal((await generate('example',sessions.other)).status,404);assert.equal((await generate('missing')).status,404);
   assert.equal((await generate('example',sessions.owner,'another-template')).status,404);
   assert.equal((await generate('example',sessions.owner,'../../.env')).status,404);
   // Names, paths and files from the browser are refused outright rather than ignored.
   for(const extra of [{name:'Injected Ltd'},{smf29Director:'Injected Person'},{file:'../../.env'},{values:{name:'x'}}])assert.equal((await req('/api/documents/master','POST',{templateId:TEMPLATE,companyId:'example',...extra})).status,400);
   // The master is never served.
   for(const url of ['/master-templates/compliance-monitoring-programme.master.docx','/assets/compliance-monitoring-programme.master.docx','/api/documents/download?id=compliance-monitoring-programme&kind=template'])assert.equal((await req(url)).status,404,url);
  });

  await t.test('the saved values are shown exactly and missing details are explained, on the server too',async()=>{
   let p=await preview('example');assert.equal(p.status,200);assert.equal(p.body.templates.length,6);
   assert.deepEqual(p.body.templates[0].fields.map(f=>[f.key,f.value]),[['name','Example Motor Group Ltd'],['smf29Director','Alex Taylor']]);
   assert.deepEqual(p.body.templates[0].missing,[]);assert.equal(p.body.templates[0].filename,'Compliance Monitoring Programme - Example Motor Group Ltd.docx');
   p=await preview('blank');assert.deepEqual(p.body.templates[0].missing.map(m=>m.key),['smf29Director']);assert.match(p.body.templates[0].missing[0].message,/Company Details and save/);
   let r=await generate('blank');assert.equal(r.status,422);assert.match(r.headers.get('content-type'),/json/);assert.match((await r.json()).error,/director applying for SMF29/i);
   // Whitespace is still blank; the field stays optional for saving a company.
   await saveCompanies('owner',c=>{c.find(x=>x.id==='blank').smf29Director='   ';});assert.equal((await generate('blank')).status,422);
   await saveCompanies('owner',c=>{c.find(x=>x.id==='blank').smf29Director='Line\nBreak';});r=await generate('blank');assert.equal(r.status,422);assert.match((await r.json()).error,/line break/);
   await saveCompanies('owner',c=>{c.find(x=>x.id==='blank').smf29Director='N'.repeat(161);});assert.equal((await generate('blank')).status,422);
   // Long but valid names are generated and flagged for a manual layout check, never shrunk or truncated.
   await saveCompanies('owner',c=>{c.find(x=>x.id==='blank').smf29Director='N'.repeat(100);});
   p=await preview('blank');assert.equal(p.body.templates[0].warnings.length,1);assert.match(p.body.templates[0].warnings[0],/schedule table/);
   assertCompleted((await download('blank')).bytes,'Blank Details Ltd','N'.repeat(100));
  });

  await t.test('four company names, thirteen director cells, no placeholders or highlighting, formatting intact',async()=>{
   const {response,bytes}=await download('example');
   const doc=assertCompleted(bytes,'Example Motor Group Ltd','Alex Taylor');
   assert.equal(doc.all.includes('Insert Dealer Name'),false);assert.equal(doc.all.includes('Directors Name'),false);
   assert.equal(doc.all.split('Example Motor Group Ltd').length-1,4);assert.equal(doc.all.split('Director \u2013 Alex Taylor').length-1,13);
   // Other Director / SMF29 wording is untouched.
   assert.equal(doc.all.split('Director').length,master.all.split('Director').length-13);assert.equal(doc.all.split('SMF29').length,master.all.split('SMF29').length-13);
   // The cover run keeps its centred, italic, underlined, 24 pt Times New Roman formatting; table text stays 9 pt.
   const cover=doc.xml.match(/<w:p(?:\s[^>]*)?>(?:(?!<\/w:p>).)*Example Motor Group Ltd.*?<\/w:p>/s)[0];
   for(const x of ['<w:jc w:val="center"/>','<w:i/>','<w:u w:val="single"/>','<w:sz w:val="48"/>','w:ascii="Times New Roman"'])assert(cover.includes(x),x);
   assert.match(doc.rows[1][3],/<w:sz w:val="18"\/><\/w:rPr><w:t>Director<\/w:t>/);assert.match(doc.rows[2][3],/<w:sz w:val="18"\/><\/w:rPr><w:t>Director \u2013 Alex Taylor<\/w:t>/);
   // Private, uncached, correctly named download.
   assert.match(response.headers.get('cache-control'),/private/);assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(response.headers.get('x-content-type-options'),'nosniff');
   assert.equal(response.headers.get('content-disposition'),"attachment; filename=\"Compliance Monitoring Programme - Example Motor Group Ltd.docx\"; filename*=UTF-8''Compliance%20Monitoring%20Programme%20-%20Example%20Motor%20Group%20Ltd.docx");
   assert.equal(bytes.subarray(0,2).toString(),'PK');
  });

  await t.test('names are literal, XML-safe text and are never substituted again',async()=>{
   let doc=assertCompleted((await download('ab')).bytes,'A & B Motors Ltd','Anne-Marie O\u2019Neill');
   assert(doc.xml.includes('A &amp; B Motors Ltd'));assert(doc.xml.includes('Anne-Marie O\u2019Neill'));
   const cases=[['Soci\u00E9t\u00E9 M\u00FCller & S\u00F8n Autohaus Ltd','Zo\u00EB Bront\u00EB-\u00C5ngstr\u00F6m'],['<Cars> & "Vans" \'R\' Us </w:t> &amp; Ltd','D\u2019Arcy <b>O\'Brien</b> &lt;'],['(Directors Name SMF29) Motors','(Insert Dealer Name)'],['$& $1 $` Motors Ltd','$& $\' \\1']];
   for(const [name,director] of cases){
    await saveCompanies('owner',c=>Object.assign(c.find(x=>x.id==='ab'),{name,smf29Director:director}));
    const {response,bytes}=await download('ab');doc=assertCompleted(bytes,name,director);assert.equal(doc.paragraphs[1],name);
    assert.doesNotMatch(response.headers.get('content-disposition').match(/filename="([^"]*)"/)[1],/[<>:"/\\|?*\u0080-\uFFFF]/);
   }
   const r=await generate('ab');assert.match(decodeURIComponent(r.headers.get('content-disposition').split("UTF-8''")[1]),/^Compliance Monitoring Programme - \$& \$1 \$` Motors Ltd\.docx$/);
   await saveCompanies('owner',c=>Object.assign(c.find(x=>x.id==='ab'),{name:'A & B Motors Ltd',smf29Director:'Anne-Marie O\u2019Neill'}));
  });

  await t.test('each download uses the latest saved details; other companies and earlier downloads are unaffected',async()=>{
   const first=(await download('example')).bytes,firstHash=sha(first),otherBefore=inspect((await download('ab')).bytes).xml;
   await saveCompanies('owner',c=>{c.find(x=>x.id==='example').smf29Director='Jordan Patel';});
   assert.equal((await preview('example')).body.templates[0].fields[1].value,'Jordan Patel');
   let doc=assertCompleted((await download('example')).bytes,'Example Motor Group Ltd','Jordan Patel');assert.equal(doc.all.includes('Alex Taylor'),false);
   await saveCompanies('owner',c=>{c.find(x=>x.id==='example').name='Example Motor Group (Leeds) Ltd';});
   doc=assertCompleted((await download('example')).bytes,'Example Motor Group (Leeds) Ltd','Jordan Patel');
   assert.equal(inspect((await download('ab')).bytes).xml,otherBefore);
   assert.equal(sha(first),firstHash);assertCompleted(first,'Example Motor Group Ltd','Alex Taylor');
   // The other account generates only from its own record.
   assertCompleted((await download('theirs',sessions.other)).bytes,'Other Workspace Cars Ltd','Sam Other');
  });

  await t.test('repeated and simultaneous requests are isolated and leave the master untouched',async()=>{
   const again=await Promise.all([download('example'),download('example')]);assert.equal(inspect(again[0].bytes).xml,inspect(again[1].bytes).xml);
   const jobs=Array.from({length:24},(_,i)=>i%3===0?['example',sessions.owner,'Example Motor Group (Leeds) Ltd','Jordan Patel']:i%3===1?['ab',sessions.owner,'A & B Motors Ltd','Anne-Marie O\u2019Neill']:['theirs',sessions.other,'Other Workspace Cars Ltd','Sam Other']);
   const results=await Promise.all(jobs.map(([id,cookie])=>download(id,cookie)));
   results.forEach(({bytes},i)=>{const doc=assertCompleted(bytes,jobs[i][2],jobs[i][3]);for(const job of jobs)if(job[2]!==jobs[i][2]){assert.equal(doc.all.includes(job[2]),false);assert.equal(doc.all.includes(job[3]),false);}});
   assert.equal(sha(await fs.readFile(masterFile)),masterHash);assert.equal(masterHash,'6845a643d0e47695eff5c9845de12bd9277f1ca01f3fd6e52c07e6a0a42cad89');
   // Nothing is written to private storage: no generated copies, history or temporary files.
   assert.deepEqual((await fs.readdir(dir)).filter(f=>!/^staff\.sqlite|^\.gitignore$/.test(f)),[]);
   assert.equal((await dash.db.prepare('SELECT COUNT(*) AS n FROM generated_documents').first()).n,0);
  });
 }finally{if(server)await new Promise(r=>server.close(r));await dash.close();await fs.rm(dir,{recursive:true,force:true});}
});

test('a master that differs from the approved structure stops generation with no partial download',async t=>{
 const out=require('esbuild').buildSync({stdin:{contents:"export * from './engine';export * from './compliance-monitoring-programme';",resolveDir:path.join(root,'source/lib/master-documents'),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'});
 const loaded={exports:{}};new Function('module','exports','require',out.outputFiles[0].text)(loaded,loaded.exports,require);const engine=loaded.exports;
 const {generate,complianceMonitoringProgramme:template,MasterMismatch,downloadName}=engine;
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'009-master-mismatch-')),target=path.join(dir,template.file),original=await fs.readFile(masterFile);
 const company={name:'Example Motor Group Ltd',smf29Director:'Alex Taylor'};
 const altered=async(change,same=false)=>{const files=unzipSync(new Uint8Array(original)),before=strFromU8(files['word/document.xml']),after=change(before);assert.equal(after===before,same,'test alteration applied');files['word/document.xml']=strToU8(after);const bytes=Buffer.from(zipSync(files));await fs.writeFile(target,bytes);return {...template,sha256:sha(bytes)};};
 try{
  await t.test('missing or replaced master file',async()=>{
   await assert.rejects(generate(template,company,dir),/not installed/);
   await altered(x=>x,true);await assert.rejects(generate(template,company,dir),e=>e instanceof MasterMismatch&&/not the approved master/.test(e.message)&&e.status===500);
  });
  await t.test('unexpected counts or structure',async()=>{
   const cases=[['company name placeholders',x=>x.replace('<w:t>(Insert Dealer Name)</w:t>','<w:t>The firm</w:t>')],['person responsible cell',x=>x.replace('<w:t xml:space="preserve"> SMF29</w:t>','<w:t xml:space="preserve"> SMF16</w:t>')],['schedule rows',x=>x.replace(/<w:tr [^>]*>(?:(?!<\/w:tr>).)*CMP review.*?<\/w:tr>/s,'')],['schedule heading',x=>x.replace('Checks, Frequency and Responsible Person','Checks and Owners')],['yellow highlights',x=>x.replace('<w:t>All activities are evidenced','<w:rPr><w:highlight w:val="yellow"/></w:rPr><w:t>All activities are evidenced')]];
   for(const [label,change] of cases){const changed=await altered(change);assert.notEqual(changed.sha256,template.sha256);await assert.rejects(generate(changed,company,dir),e=>e instanceof MasterMismatch&&e.message.includes(label)&&/No document was produced/.test(e.message),label);}
   // The same route with an unaltered copy succeeds, so the failures above are the checks themselves.
   const ok=await generate(await altered(x=>x,true),company,dir);assert.equal(ok.filename,'Compliance Monitoring Programme - Example Motor Group Ltd.docx');assert.equal(strFromU8(unzipSync(ok.bytes)['word/document.xml']).includes('w:highlight'),false);
  });
  await t.test('only the filename is sanitised',()=>{
   assert.equal(downloadName('Compliance Monitoring Programme - A & B Motors Ltd'),'Compliance Monitoring Programme - A & B Motors Ltd.docx');
   assert.equal(downloadName('Compliance Monitoring Programme - A/B: "Cars" <Ltd>?*|\\ ...'),'Compliance Monitoring Programme - A B Cars Ltd.docx');
   assert.equal(downloadName('Compliance Monitoring Programme - Soci\u00E9t\u00E9 M\u00FCller Ltd.'),'Compliance Monitoring Programme - Soci\u00E9t\u00E9 M\u00FCller Ltd.docx');
  });
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
