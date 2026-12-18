// Shared master-document generator.
//
// Responsibilities (template-independent): read a private master from disk, verify it is the
// expected file, edit a fresh in-memory copy with targeted Word XML changes, validate the result
// against the master and return the bytes. Template-specific rules live in their own module and
// are registered in ./registry.ts. Nothing here ever writes to the master or to disk.
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {DOMParser} from '@xmldom/xmldom';
import {createHash,randomInt} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export class DocumentError extends Error{
 constructor(message:string,public status=400,public missing:Missing[]=[]){super(message);}
}
/** The master on disk is not the document this template's rules were written for. */
export class MasterMismatch extends DocumentError{
 constructor(detail:string){super(`The master document does not match its expected structure (${detail}). No document was produced. The master has not been changed.`,500);}
}

export type Missing={key:string;label:string;message:string;/** Company Details input to open for the fix. */fix:string};
export type TemplateField={
 key:string;
 label:string;
 /** Shown when the saved value is blank. */
 missing:string;
 /** Company Details input that holds this value (defaults to `key`). */
 fix?:string;
 /** Longest accepted value. Defaults to 160 characters. */
 maxLength?:number;
 /**
  * Reads the value from the saved company record. Return `{missing, fix?}` when the value depends
  * on other saved details that are incomplete (for example VAT status), with the message to show.
  * Return `{value, problems}` when a value built from several saved details (for example a list of
  * directors) can be shown while specific parts of it still need completing.
  * Return `{pending:true}` when the value cannot be worked out for a reason another field reports.
  */
 read:(company:Record<string,unknown>)=>unknown;
 /** Optional short explanation shown beside the value on screen only (never written to Word). */
 hint?:(company:Record<string,unknown>)=>string;
};
export type MasterTemplate={
 id:string;
 name:string;
 /** File name inside the private master-templates directory. Never supplied by the browser. */
 file:string;
 /** SHA-256 of the approved master. Generation stops if the file on disk differs. */
 sha256:string;
 fields:TemplateField[];
 /** Elements the template may delete (exact serialised form), e.g. the yellow highlight. */
 removableElements:string[];
 /** Unsanitised download name, without extension. */
 filename:(values:Record<string,string>)=>string;
 /**
  * Applies this template's replacements. Throw MasterMismatch when counts or structure differ.
  * `company` is the saved record, for templates that need structured details (for example one
  * line per director); it is only read after every field has passed `readValues`.
  */
 apply:(doc:DocumentEditor,values:Record<string,string>,company:Record<string,unknown>)=>void;
 /** Optional notes for values that need a manual look in Word, or that disagree with other saved details. */
 review?:(values:Record<string,string>,company:Record<string,unknown>)=>string[];
 /** Optional standing notes shown beside the download. They never go into the Word file. */
 notes?:string[];
};

const decode=(s:string)=>s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,(_,e:string)=>e==='amp'?'&':e==='lt'?'<':e==='gt'?'>':e==='quot'?'"':e==='apos'?"'":String.fromCodePoint(e[1]==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10)));
/** Inserted values are literal text: escape them and never scan them again. */
const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const SEPARATOR='\uFFFC';

type TextNode={tagStart:number;attrs:string;contentStart:number;contentEnd:number;start:number;end:number;text:string};
export type Paragraph={index:number;start:number;end:number;text:string;nodes:TextNode[]};
export type Cell={start:number;end:number;paragraphs:Paragraph[];text:string};
export type Table={start:number;end:number;rows:{start:number;end:number;cells:Cell[]}[]};

function ranges(xml:string,tag:string,from=0,to=xml.length){
 // Matches <w:tag>…</w:tag> and <w:tag/> without confusing <w:p> with <w:pPr> or <w:t> with <w:tbl>.
 const re=new RegExp(`<w:${tag}(?:\\s[^>]*?)?(/)?>`,'g'),close=`</w:${tag}>`,out:{start:number;end:number}[]=[];
 re.lastIndex=from;
 for(let m;(m=re.exec(xml))&&m.index<to;){
  let end=m.index+m[0].length;
  if(!m[1]){
   // Same-named elements can nest (tables in cells): find the matching close tag.
   let depth=1;const inner=new RegExp(`<w:${tag}(?:\\s[^>]*?)?(/)?>|${close}`,'g');inner.lastIndex=end;
   for(let n;depth&&(n=inner.exec(xml));){if(n[0]===close)depth--;else if(!n[1])depth++;end=n.index+n[0].length;}
   if(depth)throw new MasterMismatch(`unclosed <w:${tag}> element`);
  }
  out.push({start:m.index,end});re.lastIndex=end;
 }
 return out;
}

function readParagraphs(xml:string):Paragraph[]{
 return ranges(xml,'p').map(({start,end},index)=>{
  const nodes:TextNode[]=[];let text='';
  const re=/<w:t(\s[^>]*)?>([^<]*)<\/w:t>|<w:(?:br|tab|cr|noBreakHyphen|sym|drawing|pict)(?:\s[^>]*)?\/?>/g;re.lastIndex=start;
  for(let m;(m=re.exec(xml))&&m.index<end;){
   if(m[2]===undefined){text+=SEPARATOR;continue;}
   const value=decode(m[2]),contentStart=m.index+m[0].length-'</w:t>'.length-m[2].length;
   nodes.push({tagStart:m.index,attrs:m[1]||'',contentStart,contentEnd:contentStart+m[2].length,start:text.length,end:text.length+value.length,text:value});
   text+=value;
  }
  return {index,start,end,text,nodes};
 });
}

/** Collects targeted edits against the original document XML and applies them in one pass. */
type Match={start:number;end:number;value:string};
type Edit={start:number;end:number;text:string};
type Planned={text:string;skeleton:string};
const PAGE_BREAK='<w:pageBreakBefore/>';
const PARA_ID=/ w14:paraId="[0-9A-Fa-f]{8}"/;
/** Cached layout hints and bookmark anchors belong to the original paragraph, never to a copy of it. */
const NOT_COPIED=/<w:lastRenderedPageBreak\/>|<w:bookmark(?:Start|End)\s[^>]*\/>/g;
const BOOKMARKS=/<w:bookmark(?:Start|End)\s[^>]*\/>/g;
function applyEdits(xml:string,edits:Edit[],offset=0){
 let limit=Infinity;
 for(const e of [...edits].sort((a,b)=>b.start-a.start||b.end-a.end)){if(e.end>limit)throw new MasterMismatch('conflicting edits');xml=xml.slice(0,e.start-offset)+e.text+xml.slice(e.end-offset);limit=e.start;}
 return xml;
}
/** Text-node edits for one paragraph: only the matched characters change. */
function nodeEdits(p:Paragraph,found:Match[]){
 const edits:Edit[]=[];
 for(const node of p.nodes){
  const touching=found.filter(m=>m.start<node.end&&m.end>node.start);if(!touching.length)continue;
  let out='',pos=node.start;
  for(const m of touching){
   if(m.start>pos)out+=node.text.slice(pos-node.start,m.start-node.start);
   if(m.start>=node.start)out+=m.value;
   pos=Math.min(node.end,Math.max(pos,m.end));
  }
  out+=node.text.slice(pos-node.start);
  const keepSpaces=out!==out.trim()&&!/\sxml:space=/.test(node.attrs);
  edits.push({start:node.tagStart,end:node.contentEnd,text:`<w:t${node.attrs}${keepSpaces?' xml:space="preserve"':''}>${escape(out)}`});
 }
 return edits;
}
const textAfter=(p:Paragraph,found:Match[])=>{let out='',pos=0;for(const m of found){out+=p.text.slice(pos,m.start)+m.value;pos=m.end;}return out+p.text.slice(pos);};
function findAll(p:Paragraph,search:string,value:string,found:Match[]){
 let count=0;
 for(let at=p.text.indexOf(search);at>=0;at=p.text.indexOf(search,at+search.length)){
  if(found.some(m=>m.start<at+search.length&&m.end>at))throw new MasterMismatch('overlapping replacements');
  found.push({start:at,end:at+search.length,value});count++;
 }
 found.sort((a,b)=>a.start-b.start);
 return count;
}
/** Where `<w:pageBreakBefore/>` belongs in a paragraph: inside w:pPr, after pStyle, keepNext and keepLines. */
function pageBreakPosition(xml:string,p:Paragraph){
 const slice=xml.slice(p.start,p.end),open=/^<w:p(?:\s[^>]*)?><w:pPr>/.exec(slice);
 if(!open)throw new MasterMismatch('a page-start heading has no paragraph properties');
 if(slice.includes(PAGE_BREAK))throw new MasterMismatch('a page-start heading already has a page break');
 let at=open[0].length;
 for(let m;(m=/^<w:(?:pStyle|keepNext|keepLines)(?:\s[^>]*)?\/>/.exec(slice.slice(at)));)at+=m[0].length;
 return p.start+at;
}

export class DocumentEditor{
 readonly paragraphs:Paragraph[];
 private matches=new Map<number,Match[]>();
 private removals:{start:number;end:number}[]=[];
 private removed=new Set<number>();
 private breaks=new Set<number>();
 private inserts=new Map<number,{xml:string;planned:Planned}[]>();
 private ids=new Set<string>();
 constructor(readonly xml:string){
  if(/<w:txbxContent[\s>]|<w:(?:ins|del|moveFrom|moveTo)\s/.test(xml))throw new MasterMismatch('text boxes or tracked changes are present');
  this.paragraphs=readParagraphs(xml);
 }
 expect(what:string,actual:unknown,expected:unknown){if(actual!==expected)throw new MasterMismatch(`${what}: expected ${JSON.stringify(expected)}, found ${JSON.stringify(actual)}`);}
 paragraphsIn(start:number,end:number){return this.paragraphs.filter(p=>p.start>=start&&p.end<=end);}
 /** Every table in document order (nested tables included), with rows, cells and cell paragraphs. */
 tables():Table[]{
  return ranges(this.xml,'tbl').map(t=>({...t,rows:ranges(this.xml,'tr',t.start,t.end).map(r=>({...r,cells:ranges(this.xml,'tc',r.start,r.end).map(c=>{const paragraphs=this.paragraphsIn(c.start,c.end);return {...c,paragraphs,text:paragraphs.map(p=>p.text).join('\n')};})}))}));
 }
 /**
  * Replaces every literal occurrence of `search` in one paragraph, matching across formatting runs.
  * Only the matched characters change: the first text node touched receives the value, the others
  * lose their matched characters, and all run properties and surrounding text stay as they are.
  */
 replaceText(p:Paragraph,search:string,value:string){
  const found=this.matches.get(p.index)||[],count=findAll(p,search,value,found);
  if(count)this.matches.set(p.index,found);
  return count;
 }
 /**
  * Deletes one whole paragraph (for example a line that does not apply, or an empty spacer).
  * Bookmark anchors inside it stay in the document at the same position.
  */
 removeParagraph(p:Paragraph){
  if(this.matches.has(p.index)||this.breaks.has(p.index))throw new MasterMismatch('a removed paragraph also has other edits');
  this.removed.add(p.index);
 }
 /** Makes a paragraph the first content on a new page with Word's own paragraph property. */
 pageBreakBefore(p:Paragraph){
  if(this.removed.has(p.index))throw new MasterMismatch('a removed paragraph also has other edits');
  pageBreakPosition(this.xml,p);this.breaks.add(p.index);
 }
 /**
  * Adds a copy of the original paragraph `source` straight after `anchor` (after earlier copies
  * added there). The copy keeps the source's paragraph and run formatting; `replacements` are
  * applied to its text exactly like replaceText (each must be found), every `remove` element is
  * stripped, and it gets its own paragraph id. Returns the copy's text.
  */
 insertAfter(anchor:Paragraph,source:Paragraph,replacements:[search:string,value:string][],remove:string[]=[]){
  const found:Match[]=[];
  for(const [search,value] of replacements)if(!findAll(source,search,value,found))throw new MasterMismatch(`“${search}” is not in the paragraph being copied`);
  const edits:Edit[]=nodeEdits(source,found);
  for(const element of remove)for(let at=this.xml.indexOf(element,source.start);at>=0&&at<source.end;at=this.xml.indexOf(element,at+element.length))edits.push({start:at,end:at+element.length,text:''});
  let xml=applyEdits(this.xml.slice(source.start,source.end),edits,source.start).replace(NOT_COPIED,'');
  if(PARA_ID.test(xml)){
   let id='';do{id=randomInt(1,0x7FFFFFFF).toString(16).toUpperCase().padStart(8,'0');}while(this.ids.has(id)||this.xml.includes(`"${id}"`));
   this.ids.add(id);xml=xml.replace(PARA_ID,` w14:paraId="${id}"`);
  }
  const text=textAfter(source,found),list=this.inserts.get(anchor.index)||[];
  list.push({xml,planned:{text,skeleton:this.skeleton(this.xml.slice(source.start,source.end).replace(NOT_COPIED,''),remove,true)}});
  this.inserts.set(anchor.index,list);
  return text;
 }
 /** Removes exact elements (for example a yellow highlight) from one paragraph. Returns the count. */
 removeElement(p:Paragraph,element:string){
  let count=0;
  for(let at=this.xml.indexOf(element,p.start);at>=0&&at<p.end;at=this.xml.indexOf(element,at+element.length)){
   if(!this.removals.some(r=>r.start===at)){this.removals.push({start:at,end:at+element.length});count++;}
  }
  return count;
 }
 /** Paragraph XML with text and the permitted removals blanked; copies also ignore their new id. */
 skeleton(xml:string,removable:string[],copy=false){
  for(const element of removable)xml=xml.split(element).join('');
  xml=xml.replace(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g,'<w:t/>');
  return copy?xml.replace(PARA_ID,' w14:paraId=""'):xml;
 }
 /**
  * What the finished document must contain, derived from the original and the recorded edits:
  * every paragraph in order (text and formatting skeleton) and everything between paragraphs.
  */
 plan(removable:string[]){
  const paragraphs:(Planned&{copy:boolean})[]=[];let between='',pos=0;
  for(const p of this.paragraphs){
   const slice=this.xml.slice(p.start,p.end);between+=this.xml.slice(pos,p.start);pos=p.end;
   if(this.removed.has(p.index))between+=(slice.match(BOOKMARKS)||[]).join('');
   else{
    let skeleton=this.skeleton(slice,removable);
    if(this.breaks.has(p.index)){const at=this.skeleton(this.xml.slice(p.start,pageBreakPosition(this.xml,p)),removable).length;skeleton=skeleton.slice(0,at)+PAGE_BREAK+skeleton.slice(at);}
    paragraphs.push({text:textAfter(p,this.matches.get(p.index)||[]),skeleton,copy:false});between+='\u0000';
   }
   for(const copy of this.inserts.get(p.index)||[]){paragraphs.push({...copy.planned,copy:true});between+='\u0000';}
  }
  return {paragraphs,between:between+this.xml.slice(pos)};
 }
 build(){
  // Paragraphs never nest, so each one is rebuilt on its own, last to first.
  let xml=this.xml;
  for(const p of [...this.paragraphs].reverse()){
   const found=this.matches.get(p.index),removals=this.removals.filter(r=>r.start>=p.start&&r.end<=p.end),copies=this.inserts.get(p.index)||[];
   if(!found&&!removals.length&&!copies.length&&!this.removed.has(p.index)&&!this.breaks.has(p.index))continue;
   const slice=this.xml.slice(p.start,p.end);let out:string;
   if(this.removed.has(p.index))out=(slice.match(BOOKMARKS)||[]).join('');
   else{
    const edits:Edit[]=[...removals.map(r=>({...r,text:''})),...nodeEdits(p,found||[])];
    if(this.breaks.has(p.index)){const at=pageBreakPosition(this.xml,p);edits.push({start:at,end:at,text:PAGE_BREAK});}
    out=applyEdits(slice,edits,p.start);
   }
   xml=xml.slice(0,p.start)+out+copies.map(c=>c.xml).join('')+xml.slice(p.end);
  }
  if(this.removals.some(r=>!this.paragraphs.some(p=>r.start>=p.start&&r.end<=p.end)))throw new MasterMismatch('an edit falls outside every paragraph');
  return xml;
 }
}

export function readValues(template:MasterTemplate,company:Record<string,unknown>){
 const values:Record<string,string>={},missing:Missing[]=[];
 for(const field of template.fields){
  const raw=field.read(company),result=raw&&typeof raw==='object'?raw as {value?:unknown;missing?:unknown;fix?:string;problems?:{message:string;fix?:string}[]}:null;
  const text=result?result.value:raw,value=typeof text==='string'?text.trim():'',fix=field.fix||field.key,limit=field.maxLength||160;
  const need=(message:string,at=fix)=>missing.push({key:field.key,label:field.label,message,fix:at});
  values[field.key]=value;
  if(result&&typeof result.missing==='string')need(result.missing,result.fix||fix);
  else if(result?.problems?.length)for(const problem of result.problems)need(problem.message,problem.fix||result.fix||fix);
  // Another field already reports why this value cannot be worked out yet.
  else if(result&&(result as {pending?:boolean}).pending){}
  else if(!value)need(field.missing);
  else if(value.length>limit)need(`${field.label} is longer than ${limit} characters. Shorten it in Company Details and save.`);
  // Control characters, line breaks and characters XML cannot carry are never written into Word.
  else if(/[\u0000-\u001F\u007F-\u009F\u2028\u2029\uFFFC-\uFFFF]/.test(value)||!value.isWellFormed())need(`${field.label} contains a line break or an unsupported character. Re-enter it in Company Details and save.`);
 }
 return {values,missing};
}

/** Windows- and header-safe download name. Only the filename is sanitised, never the document text. */
export function downloadName(base:string){
 const clean=base.normalize('NFC').replace(/[\u0000-\u001F\u007F-\u009F<>:"/\\|?*]/g,' ').replace(/\s+/g,' ').trim().slice(0,180).replace(/[. ]+$/,'');
 return (clean||'Document')+'.docx';
}
export function contentDisposition(filename:string){
 const ascii=filename.normalize('NFKD').replace(/[^\x20-\x7E]/g,'').replace(/["\\]/g,'').replace(/\s+/g,' ').trim()||'Document.docx';
 return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())}`;
}

/** What the dashboard shows before generating: the exact saved values and anything still missing. */
export function describe(template:MasterTemplate,company:Record<string,unknown>){
 const {values,missing}=readValues(template,company);
 return {id:template.id,name:template.name,notes:template.notes||[],fields:template.fields.map(f=>({key:f.key,label:f.label,value:values[f.key],hint:f.hint?.(company)||''})),missing,filename:missing.length?'':downloadName(template.filename(values)),warnings:missing.length?[]:template.review?.(values,company)||[]};
}

export async function generate(template:MasterTemplate,company:Record<string,unknown>,templatesDir:string){
 const {values,missing}=readValues(template,company);
 if(missing.length)throw new DocumentError(missing.map(m=>m.message).join(' '),422,missing);
 // A fresh private copy for every request. The master is opened read-only and never written.
 let master:Buffer;
 try{master=await fs.readFile(path.join(templatesDir,path.basename(template.file)));}
 catch{throw new DocumentError(`The ${template.name} master document is not installed on the server.`,500);}
 if(createHash('sha256').update(master).digest('hex')!==template.sha256)throw new MasterMismatch('the stored file is not the approved master');
 const files=unzipSync(new Uint8Array(master)),part='word/document.xml';
 if(!files[part])throw new MasterMismatch('word/document.xml is missing');
 const original=strFromU8(files[part]),editor=new DocumentEditor(original);
 template.apply(editor,values,company);
 const xml=editor.build(),expected=editor.plan(template.removableElements);
 const output=zipSync({...files,[part]:strToU8(xml)},{level:6});

 // Validate the finished bytes, not the intermediate state.
 const check=unzipSync(output),names=Object.keys(files);
 if(Object.keys(check).join('\n')!==names.join('\n'))throw new MasterMismatch('package contents changed');
 for(const name of names)if(name!==part&&Buffer.compare(Buffer.from(check[name]),Buffer.from(files[name]))!==0)throw new MasterMismatch(`${name} changed`);
 const produced=strFromU8(check[part]);
 let malformed=false;new DOMParser({onError:()=>{malformed=true;}}).parseFromString(produced,'application/xml');
 if(malformed)throw new MasterMismatch('the generated XML is not well formed');
 for(const element of template.removableElements)if(produced.includes(element))throw new MasterMismatch(`${element} remains in the finished copy`);
 // Every paragraph, and everything between paragraphs, must be exactly what the recorded edits allow.
 const finished=readParagraphs(produced);let between='',pos=0;
 for(const p of finished){between+=produced.slice(pos,p.start)+'\u0000';pos=p.end;}
 if(between+produced.slice(pos)!==expected.between||finished.length!==expected.paragraphs.length)throw new MasterMismatch('formatting or structure outside the replaced text changed');
 finished.forEach((p,i)=>{
  const want=expected.paragraphs[i];
  if(editor.skeleton(produced.slice(p.start,p.end),template.removableElements,want.copy)!==want.skeleton)throw new MasterMismatch('formatting or structure outside the replaced text changed');
  if(p.text!==want.text)throw new MasterMismatch('the finished text differs from the planned replacements');
 });
 return {bytes:output,filename:downloadName(template.filename(values)),values,warnings:template.review?.(values,company)||[]};
}
