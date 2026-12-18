// Organisational Structure Chart: the only rules that are specific to this master.
//
// The original formatted paragraphs are kept. The chart gets the company name, one "Director – name"
// line per confirmed director, and the six responsibility lines set out under the people the
// confirmed proposal details give them to. Nothing is assigned by default.
import {DocumentError,MasterMismatch,type DocumentEditor,type MasterTemplate,type Paragraph} from './engine';
import {registeredCompanyName} from './company-fields';
import {proposalStatus,directorList,RESPONSIBILITIES,NOT_APPLICABLE,type Person,type Problem,type Proposal} from './proposal';

const YELLOW='<w:highlight w:val="yellow"/>';
const COMPANY_PLACEHOLDER='(Insert Company Name)';
/** The eleven paragraphs of the approved master, in order. */
export const MASTER_TEXT=['Organisational Structure Chart for (Insert Company Name)','','Director \u2013(Insert Directors name)','Sole Director','Responsibilities ',...RESPONSIBILITIES.map(r=>r.line)];
export const expected={paragraphs:11,highlights:2,tables:0};
/**
 * Largest charts rendered in Microsoft Word on the master's single page (see README): this many
 * lines in total, with names up to this length. Bigger charts are generated in full but flagged.
 */
// Measured in Word: 23 lines fit the single A4 page; 26 run onto a second page.
export const reviewed={lines:23,name:45,companyName:60};
const limits={name:120,role:80};

type Group={person:Person;role:string;oversight:boolean;lines:string[]};
type Chart={directors:Person[];applicant:Person;holder:boolean;own:string[];groups:Group[];unused:string[]};
const text=(v:unknown)=>typeof v==='string'?v.trim():'';

function people(company:Record<string,unknown>):{proposal:Proposal|null;directors:Person[];problems:Problem[];pending:boolean}{
 const {proposal}=proposalStatus(company);
 if(!proposal)return {proposal:null,directors:[],problems:[],pending:true};
 const list=directorList(proposal);
 for(const d of list.directors)if(d.name.length>limits.name)list.problems.push({message:`The name of ${d.name.slice(0,40)}… is longer than ${limits.name} characters.`,fix:`proposal:director:${d.id}:name`});
 return {proposal,directors:list.directors,problems:list.problems,pending:false};
}
/** The director applying for SMF29: chosen by record id, on the director list, and agreeing with Company Details. */
function applicant(company:Record<string,unknown>):{person?:Person;holder?:boolean;problems:Problem[];pending:boolean}{
 const {proposal,directors,pending}=people(company);if(!proposal)return {problems:[],pending};
 const fix='proposal:smf29DirectorId',saved=text(company.smf29Director);
 if(!proposal.smf29DirectorId)return {pending:false,problems:[{message:saved?`Choose which director on the proposal is applying for SMF29. Company Details currently says “${saved}”.`:'Choose which director on the proposal is applying for SMF29.',fix}]};
 const person=directors.find(d=>d.id===proposal.smf29DirectorId);
 if(!person)return {pending:false,problems:[{message:'The director saved as applying for SMF29 is no longer on the director list. Choose the SMF29 director again.',fix}]};
 if(!person.name)return {pending:false,problems:[]};
 if(proposal.smf29Status!=='applicant'&&proposal.smf29Status!=='holder')return {person,pending:false,problems:[{message:`Confirm whether ${person.name} is applying for SMF29 or already holds it.`,fix:'proposal:smf29Status'}]};
 // The Compliance Monitoring Programme uses the Company Details value: the two must name the same person.
 if(saved&&saved!==person.name)return {person,pending:false,problems:[{message:`The SMF29 director does not agree: Company Details says “${saved}”, the proposal details say “${person.name}”. Check the proposal, then save the correct director in the proposal details.`,fix}]};
 return {person,holder:proposal.smf29Status==='holder',pending:false,problems:[]};
}
/** Who holds each of the master's six responsibility lines, as confirmed from the proposal. */
function allocate(company:Record<string,unknown>):{chart?:Chart;problems:Problem[];pending:boolean}{
 const {proposal,directors,problems:listed,pending}=people(company);if(!proposal)return {problems:[],pending};
 const smf=applicant(company);if(listed.length||smf.problems.length||!smf.person||smf.holder===undefined)return {problems:[],pending:true};
 const problems:Problem[]=[],own:string[]=[],unused:string[]=[],groups:Group[]=[];
 const everyone=[...directors.map(person=>({person,role:'Director'})),...proposal.staff.map(person=>({person,role:person.role}))];
 for(const {key,line} of RESPONSIBILITIES){
  const a=proposal.responsibilities[key],fix=`proposal:responsibility:${key}`;
  if(!a?.holder){problems.push({message:`Confirm from the proposal who is responsible for “${line}”.`,fix});continue;}
  if(a.holder===NOT_APPLICABLE){unused.push(line);continue;}
  if(a.holder===smf.person.id){own.push(line);continue;}
  const who=everyone.find(x=>x.person.id===a.holder);
  if(!who){problems.push({message:`The person saved for “${line}” is no longer on the proposal details. Confirm who is responsible for it.`,fix});continue;}
  if(!who.person.name||!who.role){problems.push({message:`Enter the full name and role of the member of staff responsible for “${line}”.`,fix:'proposal:staff'});continue;}
  if(who.person.name.length>limits.name||who.role.length>limits.role){problems.push({message:`The name or role of the person responsible for “${line}” is too long.`,fix:'proposal:staff'});continue;}
  let group=groups.find(g=>g.person.id===who.person.id&&g.oversight===a.oversight);
  if(!group)groups.push(group={person:who.person,role:who.role,oversight:a.oversight,lines:[]});
  group.lines.push(line);
 }
 if(!problems.length&&!own.length)problems.push({message:`No responsibility is allocated to ${smf.person.name}, the SMF29 director. Check the allocation against the proposal.`,fix:'proposal:responsibility:compliance'});
 if(problems.length)return {problems,pending:false};
 // People appear in saved order: directors first, then other named staff.
 groups.sort((a,b)=>everyone.findIndex(x=>x.person.id===a.person.id)-everyone.findIndex(x=>x.person.id===b.person.id)||Number(a.oversight)-Number(b.oversight));
 return {chart:{directors,applicant:smf.person,holder:smf.holder,own,groups,unused},problems:[],pending:false};
}
/** The sentence above each person's lines. An applicant is never described as approved or appointed. */
export function statements(chart:Chart){
 const {applicant:a,holder}=chart;
 return {
  applicant:holder?`${a.name}, the director holding SMF29, is responsible for the following.`:`${a.name}, the director applying for SMF29, will assume the following responsibilities.`,
  group:(g:Group)=>g.oversight
   ?`${g.person.name}, ${g.role}, ${holder?'carries':'will carry'} out the following day to day, with ${a.name} retaining oversight.`
   :`${g.person.name}, ${g.role}, ${holder?'is':'will be'} responsible for the following.`,
 };
}
const summary=(chart:Chart)=>[`${chart.applicant.name}: ${chart.own.join(', ')}`,...chart.groups.map(g=>`${g.person.name} (${g.role}${g.oversight?`, overseen by ${chart.applicant.name}`:''}): ${g.lines.join(', ')}`),...(chart.unused.length?[`Not applicable: ${chart.unused.join(', ')}`]:[])].join('; ');
const lineCount=(chart:Chart)=>2+chart.directors.length+(chart.directors.length===1?1:0)+2+chart.own.length+chart.groups.reduce((n,g)=>n+2+g.lines.length,0);

function apply(doc:DocumentEditor,values:Record<string,string>,company:Record<string,unknown>){
 const {chart}=allocate(company);
 // Re-read on the server for every generation; readValues has already reported anything unresolved.
 if(!chart)throw new DocumentError('The directors, SMF29 director or responsibilities for this company are not confirmed.',422);
 const slice=(p:Paragraph)=>doc.xml.slice(p.start,p.end),run=(p:Paragraph)=>slice(p).match(/<w:r[\s>](?:(?!<\/w:r>).)*<w:highlight w:val="yellow"\/>(?:(?!<\/w:r>).)*<\/w:r>/s)?.[0]||'';
 const has=(xml:string,...parts:string[])=>parts.every(x=>xml.includes(x));
 doc.expect('paragraphs',doc.paragraphs.length,expected.paragraphs);
 doc.paragraphs.forEach((p,i)=>doc.expect(`paragraph ${i+1}`,p.text,MASTER_TEXT[i]));
 doc.expect('tables, shapes or pictures',/<w:(?:tbl|drawing|pict|object)[\s>]/.test(doc.xml),false);
 doc.expect('yellow highlights in the master',doc.xml.split(YELLOW).length-1,expected.highlights);
 doc.expect('bookmark',[doc.xml.split('<w:bookmarkStart ').length-1,doc.xml.split('<w:bookmarkEnd ').length-1].join(),'1,1');
 const [title,blank,director,sole,heading,...lines]=doc.paragraphs;
 doc.expect('title (centred, 18 pt bold italic underlined)',slice(title).includes('<w:jc w:val="center"/>')&&has(run(title),'<w:b/>','<w:i/>','<w:u w:val="single"/>','<w:sz w:val="36"/>'),true);
 doc.expect('director name (14 pt bold italic)',has(run(director),'<w:b/>','<w:i/>','<w:sz w:val="28"/>'),true);
 doc.expect('director label (14 pt italic, not bold)',/^<w:p[\s>](?:(?!<w:r[\s>]).)*<w:r[\s>](?:(?!<\/w:r>).)*<w:t xml:space="preserve">Director <\/w:t>/s.test(slice(director))&&!slice(director).slice(0,slice(director).indexOf('Director </w:t>')).includes('<w:b/>'),true);
 doc.expect('“Responsibilities” (18 pt bold italic underlined)',has(slice(heading),'<w:b/>','<w:i/>','<w:u w:val="single"/>','<w:sz w:val="36"/>'),true);

 // Title: the company name replaces the whole placeholder, once.
 let highlights=0;
 doc.expect('company name placeholder',doc.replaceText(title,COMPANY_PLACEHOLDER,values.name),1);highlights+=doc.removeElement(title,YELLOW);

 // "Director –(Insert Directors name)" becomes "Director – Full Name": the opening bracket's plain
 // run becomes the single space after the dash, and the name stays in its own bold italic run.
 const named=(name:string):[string,string][]=>[['(',' '],['Insert Directors name)',name]];
 for(const [token,value] of named(chart.directors[0].name))doc.expect('director line',doc.replaceText(director,token,value),1);
 highlights+=doc.removeElement(director,YELLOW);
 for(const d of chart.directors.slice(1))doc.insertAfter(director,director,named(d.name),[YELLOW]);
 // "Sole Director" is true of exactly one director and is removed otherwise.
 if(chart.directors.length>1)doc.removeParagraph(sole);
 doc.expect('yellow highlights removed',highlights,expected.highlights);

 // Responsibilities: one statement naming the SMF29 director, then that person's original lines.
 const say=statements(chart),body=lines[0];
 doc.insertAfter(heading,body,[[body.text,say.applicant]]);
 lines.forEach((p,i)=>{if(!chart.own.includes(RESPONSIBILITIES[i].line))doc.removeParagraph(p);});
 // Lines confirmed for somebody else go under that person, in the same formatting, after a blank line.
 const last=lines[lines.length-1];
 for(const g of chart.groups){
  doc.insertAfter(last,blank,[]);
  doc.insertAfter(last,body,[[body.text,say.group(g)]]);
  for(const line of g.lines)doc.insertAfter(last,lines[RESPONSIBILITIES.findIndex(r=>r.line===line)],[]);
 }
 if(/w:highlight\s/.test(doc.xml.split(YELLOW).join('')))throw new MasterMismatch('highlighting other than the two yellow fields is present');
}

export const organisationalStructureChart:MasterTemplate={
 id:'organisational-structure-chart',
 name:'Organisational Structure Chart',
 file:'organisational-structure-chart.master.docx',
 sha256:'ad789896b0e52e7f3257b2ebd43add46ca0f9986d685f315f3beb60e0ef836e9',
 fields:[
  registeredCompanyName,
  {key:'proposal',label:'Proposal details',missing:'Add this company’s proposal details and save them.',fix:'proposal:reference',read:c=>{const {proposal,problems}=proposalStatus(c);return problems.length?{problems}:{value:'Confirmed against the proposal'+(proposal?.reference?` (${proposal.reference})`:'')};}},
  {key:'directors',label:'Directors',missing:'Add every director named on the proposal.',fix:'proposal:directors',maxLength:4000,read:c=>{const p=people(c);return p.pending?{pending:true}:p.problems.length?{value:p.directors.map(d=>d.name).filter(Boolean).join('; '),problems:p.problems}:{value:p.directors.map(d=>d.name).join('; ')};},hint:c=>{const n=people(c).directors.length;return n===1?'1 director: “Sole Director” is kept':n>1?`${n} directors: “Sole Director” is removed`:'';}},
  {key:'smf29',label:'SMF29 director',missing:'Choose which director on the proposal is applying for SMF29.',fix:'proposal:smf29DirectorId',maxLength:200,read:c=>{const a=applicant(c);return a.pending?{pending:true}:a.problems.length?{value:a.person?.name||'',problems:a.problems}:a.person?.name?{value:a.person.name}:{pending:true};},hint:c=>{const a=applicant(c);return a.holder===undefined?'':a.holder?'Holds SMF29':'Applying for SMF29';}},
  {key:'responsibilities',label:'Responsibilities',missing:'Confirm from the proposal who holds each responsibility.',fix:'proposal:responsibility:compliance',maxLength:4000,read:c=>{const a=allocate(c);return a.pending?{pending:true}:a.problems.length?{problems:a.problems}:{value:summary(a.chart!)};}},
 ],
 removableElements:[YELLOW],
 filename:v=>`Organisational Structure Chart - ${v.name}`,
 apply,
 review:(v,c)=>{
  const {chart}=allocate(c);if(!chart)return [];
  const names=[...chart.directors,...chart.groups.map(g=>g.person)].map(p=>p.name),same=chart.directors.filter((d,i)=>chart.directors.findIndex(x=>x.name===d.name)!==i).map(d=>d.name);
  return [
   ...(lineCount(chart)>reviewed.lines||names.some(n=>n.length>reviewed.name)||v.name.length>reviewed.companyName?['This chart is longer than the ones checked on a single page. Nothing has been shortened: open the Word file and check the layout before use.']:[]),
   ...(same.length?[`More than one director is named “${same[0]}”. They are listed separately: check the chart reads clearly.`]:[]),
  ];
 },
};
