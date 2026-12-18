// Regulatory Business Plan: the only rules that are specific to this master.
//
// A controlled merge: saved company details and confirmed proposal details go into the highlighted
// fields, one bullet is written per director, and six headings start new pages. Section 1 and every
// unhighlighted example are left exactly as supplied for manual completion in Word.
import {DocumentError,MasterMismatch,type DocumentEditor,type MasterTemplate,type Paragraph} from './engine';
import {registeredCompanyName,registrationNumber,registeredAddress,vatNumber,tradingAddress,phoneNumber,emailAddress} from './company-fields';
import {proposalStatus,directorList,wholeNumber,pounds,duration,type Problem} from './proposal';

const YELLOW='<w:highlight w:val="yellow"/>';
const BREAK='\uFFFC';
/** Highlighted company-name fields in the approved master, by exact wording. */
export const NAME_FIELDS:[token:string,count:number][]=[['(Insert Dealer Name)',27],['(Insert Dealer name)',1],['(Insert Company Name)',3],['(Insert company name)',1]];
const TITLE='Regulatory Business Plan \u2013 (Insert company name)';
const STOCK_SENTENCE='Increase vehicle stock levels to 60+ vehicles within the next 12-18 months.';
const PRICE_SENTENCE='Currently I offer a selection of cars ranging from \u00A310,000 - \u00A350,000';
const PRICE_SAMPLE='\u00A310,000 - \u00A350,000';
const PRICE_FIELD='(insert stock range amounts from proposal)';
const BULLET='\u2022 [Insert Name] \u2013 [Insert number of years] experience in [car sales/finance/customer service/management, depending on background].';
const BULLET_NAME='[Insert Name]',BULLET_YEARS='[Insert number of years]',BULLET_AREAS='[car sales/finance/customer service/management, depending on background]';
const VAT_FIELD='(Insert vat number, if not vat registered put x\u2019s in the numbers place)';
/** The six headings that must each be the first content on a new page, as worded in the master. */
export const PAGE_STARTS:[heading:string,spacers:number][]=[
 ['Customer Journey \u2013 (Insert Dealer Name)',8],
 ['Suitability Policy for (Insert Dealer Name)',14],
 ['Vulnerable Customer Policy \u2013 (Insert Dealer name)',1],
 ['Complaints Policy \u2013 (Insert Dealer Name)',6],
 ['Initial Disclosure Document (Example)',15],
 ['Positioning in the Credit Market and Competitor Comparison',6],
];
/** Counts in the approved master. Any difference stops generation. */
export const expected={companyNames:32,highlights:74,highlightedParagraphs:42,tables:5,instructions:45,pageStarts:6,spacersRemoved:50};
/** Added to the proposal's current stock count for the Section 4 target. Never a percentage. */
export const stockIncrease=10;
const limits={directorName:120,experienceAreas:200,years:80};

type Details={target:number;min:number;max:number;bullets:{name:string;years:string;areas:string}[]};
const count=(text:string,part:string)=>text.split(part).length-1;
const areasOf=(v:string)=>v.replace(/[.\s]+$/,'');

/** The confirmed proposal values this plan needs, or exactly what is still missing. */
function stock(company:Record<string,unknown>){
 const {proposal}=proposalStatus(company);if(!proposal)return {pending:true};
 if(!proposal.stockCount)return {missing:'Add the current vehicle stock count from the proposal.',fix:'proposal:stockCount'};
 const n=wholeNumber(proposal.stockCount);
 if(n===null||n>999999)return {missing:`The current vehicle stock count “${proposal.stockCount}” is not one exact whole number. Enter the exact number of vehicles on the proposal (for example 37). If the proposal gives a range, confirm the exact count.`,fix:'proposal:stockCount'};
 return {value:`${n+stockIncrease}+`,count:n};
}
function prices(company:Record<string,unknown>){
 const {proposal}=proposalStatus(company);if(!proposal)return {pending:true};
 const found:Problem[]=[],read=(raw:string,which:string,fix:string)=>{
  if(!raw){found.push({message:`Add the ${which} vehicle selling price from the proposal.`,fix});return null;}
  const n=wholeNumber(raw);
  if(n===null||n<1){found.push({message:`The ${which} vehicle selling price “${raw}” is not a whole number of pounds. Enter it as digits only (for example 7500).`,fix});return null;}
  return n;
 };
 const min=read(proposal.priceMin,'lowest','proposal:priceMin'),max=read(proposal.priceMax,'highest','proposal:priceMax');
 if(min!==null&&max!==null&&min>max)found.push({message:`The lowest vehicle selling price (${pounds(min)}) is higher than the highest (${pounds(max)}). Check both against the proposal.`,fix:'proposal:priceMin'});
 if(found.length||min===null||max===null)return {problems:found};
 return {value:`${pounds(min)} - ${pounds(max)}`,min,max};
}
function experience(company:Record<string,unknown>){
 const {proposal}=proposalStatus(company);if(!proposal)return {pending:true};
 const {directors,problems:found}=directorList(proposal),bullets:Details['bullets']=[];
 directors.forEach((d,i)=>{
  const who=d.name||`director ${i+1}`,years=wholeNumber(d.experienceYears),areas=areasOf(d.experienceAreas);
  if(d.name.length>limits.directorName)found.push({message:`The name of ${who} is longer than ${limits.directorName} characters.`,fix:`proposal:director:${d.id}:name`});
  if(!d.experienceYears)found.push({message:`Add the number of years of relevant experience for ${who}.`,fix:`proposal:director:${d.id}:years`});
  else if(years===null||years<1||years>limits.years)found.push({message:`The years of relevant experience for ${who} (“${d.experienceYears}”) must be a whole number from 1 to ${limits.years}.`,fix:`proposal:director:${d.id}:years`});
  if(!areas)found.push({message:`Add the areas of experience for ${who} (for example “car sales and management”).`,fix:`proposal:director:${d.id}:areas`});
  else if(areas.length>limits.experienceAreas)found.push({message:`The areas of experience for ${who} are longer than ${limits.experienceAreas} characters.`,fix:`proposal:director:${d.id}:areas`});
  if(d.name&&years!==null&&years>=1&&areas)bullets.push({name:d.name,years:duration(years),areas});
 });
 const value=directors.map((d,i)=>bullets.find(b=>b.name===d.name)?`${d.name} \u2013 ${duration(wholeNumber(d.experienceYears)||0)} experience in ${areasOf(d.experienceAreas)}`:d.name||`Director ${i+1}`).join('; ');
 return found.length?{value,problems:found}:{value,bullets};
}
function details(company:Record<string,unknown>):Details{
 const s=stock(company) as {count?:number},p=prices(company) as {min?:number;max?:number},e=experience(company) as {bullets?:Details['bullets']};
 // Re-read on the server for every generation; readValues has already reported anything missing.
 if(s.count===undefined||p.min===undefined||p.max===undefined||!e.bullets?.length)throw new DocumentError('The proposal details for this company are incomplete.',422);
 return {target:s.count+stockIncrease,min:p.min,max:p.max,bullets:e.bullets};
}

function apply(doc:DocumentEditor,values:Record<string,string>,company:Record<string,unknown>){
 const d=details(company),touched=new Set<number>();
 const slice=(p:Paragraph)=>doc.xml.slice(p.start,p.end);
 const replace=(what:string,p:Paragraph,token:string,value:string,times=1)=>{doc.expect(what,doc.replaceText(p,token,value),times);touched.add(p.index);};
 const only=(what:string,token:string)=>{const found=doc.paragraphs.filter(p=>p.text.includes(token));doc.expect(what,found.length,1);return found[0];};
 doc.expect('tables',(doc.xml.match(/<w:tbl[\s>]/g)||[]).length,expected.tables);
 doc.expect('title',doc.paragraphs[0].text,TITLE);

 // Section 1 is Jon's: no field inside it, its bracketed prompts present, and never edited here.
 const closing=only('Section 1 closing sentence','These documents set out'),sectionOne=doc.paragraphs.slice(1,closing.index);
 doc.expect('Section 1 heading',sectionOne[0]?.text,'1.Background of the Business');
 doc.expect('Section 2 heading',doc.paragraphs.slice(closing.index+1).find(p=>p.text)?.text,'2. Reason for Applying for FCA Authorisation');
 doc.expect('highlighted fields inside Section 1',sectionOne.filter(p=>slice(p).includes(YELLOW)).length,0);
 for(const prompt of ['[Director Name]','[Company Name]','[VAT Number]','[Incorporation Date]'])doc.expect(`Section 1 prompt ${prompt}`,sectionOne.some(p=>p.text.includes(prompt)),true);
 doc.expect('Section 1 closing sentence field',count(closing.text,'(Insert Company Name)'),1);

 // Company name: 32 highlighted fields. Each takes the formatting of the run it replaces.
 let names=0;
 for(const [token,times] of NAME_FIELDS){
  let found=0;
  for(const p of doc.paragraphs){const n=count(p.text,token);if(n){replace(`“${token}” in one paragraph`,p,token,values.name,n);found+=n;}}
  doc.expect(`“${token}” fields`,found,times);names+=found;
 }
 doc.expect('company name fields',names,expected.companyNames);
 // The title and the four policy or journey headings carry centred, underlined names.
 for(const heading of [TITLE,...PAGE_STARTS.slice(0,4).map(([h])=>h)]){
  const p=only(`heading “${heading}”`,heading),runs=slice(p).match(/<w:r[\s>](?:(?!<\/w:r>).)*<w:highlight w:val="yellow"\/>(?:(?!<\/w:r>).)*<\/w:r>/gs)||[];
  doc.expect(`“${heading}” (centred, underlined name)`,p.text===heading&&slice(p).includes('<w:jc w:val="center"/>')&&runs.length>0&&runs.every(r=>r.includes('<w:u w:val="single"/>')),true);
 }

 // Section 4: only the number changes. Target = the proposal's current stock count + 10.
 const stockSentence=only('Section 4 stock sentence','Increase vehicle stock levels to');
 doc.expect('Section 4 stock sentence wording',stockSentence.text,STOCK_SENTENCE);
 replace('Section 4 stock figure',stockSentence,'60+',`${d.target}+`);

 // Section 7 and the closing market section use the same two saved prices.
 const priceSentence=only('Section 7 price sentence','Currently I offer a selection of cars ranging from');
 doc.expect('Section 7 price sentence wording',priceSentence.text,PRICE_SENTENCE);
 replace('Section 7 price range',priceSentence,PRICE_SAMPLE,`${pounds(d.min)} - ${pounds(d.max)}`);
 const priceField=only('market positioning price field',PRICE_FIELD);
 doc.expect('market positioning price sentence',priceField.text.includes(`typically priced between ${PRICE_FIELD}. `),true);
 replace('market positioning price range',priceField,PRICE_FIELD,`${pounds(d.min)} and ${pounds(d.max)}`);

 // Section 8: one bullet per director, copied from the master's own bullet paragraph.
 const bullet=only('Section 8 sample bullet',BULLET_NAME);
 doc.expect('Section 8 sample bullet wording',bullet.text,BULLET);
 doc.expect('Section 8 “Key personnel include:”',doc.paragraphs[bullet.index-1]?.text.trim(),'Key personnel include:');
 doc.expect('“Key personnel include:” lines',doc.paragraphs.filter(p=>p.text.includes('Key personnel include:')).length,1);
 const person=(b:Details['bullets'][number]):[string,string][]=>[[BULLET_NAME,b.name],[BULLET_YEARS,b.years],[BULLET_AREAS,b.areas]];
 for(const [token,value] of person(d.bullets[0]))replace('Section 8 bullet field',bullet,token,value);
 for(const b of d.bullets.slice(1))doc.insertAfter(bullet,bullet,person(b),[YELLOW]);

 // Contact and registration fields. Labels, line breaks and fixed wording around them stay.
 const fields:[string,string,string][]=[
  ['telephone number','(Insert Phone Number)',values.phone],['telephone number','(Insert contact number)',values.phone],
  ['email address','(Insert Email Address)',values.email],['email address','(Insert email address)',values.email],
  ['trading address','(Insert Trading Address)',values.tradingAddress],['trading address','(Insert trading address)',values.tradingAddress],['trading address','(Insert Company Trading Address)',values.tradingAddress],
  ['company number','(Insert Company Number)',values.registration],['company number','(Insert company number)',values.registration],
  ['registered office address','(Insert Registered office address)',values.registeredAddress],
  ['VAT number',VAT_FIELD,values.vat],
 ];
 for(const [what,token,value] of fields)replace(what,only(`“${token}”`,token),token,value);
 doc.expect('registration lines',only('registration lines','Registered in England and Wales:').text,`Registered in England and Wales: (Insert company number)${BREAK}Registered Office: (Insert Registered office address)${BREAK}VAT No: ${VAT_FIELD}`);
 doc.expect('disclosure wording',only('disclosure paragraph','is a Limited company registered in England and Wales').text.replace(/\u00A0/g,' '),'(Insert Company Name) is a Limited company registered in England and Wales,  Business address of (Insert trading address)  Company number (Insert Company Number)');

 // Unhighlighted examples are not fields: they must be present, unhighlighted and untouched.
 for(const example of ['Firm Reference Number xxxxxx','(FCA No. XXXXX)','(insert link to privacy policy)']){
  const p=only(`example “${example}”`,example),runs=slice(p).match(/<w:r[\s>](?:(?!<\/w:r>).)*<\/w:r>/gs)||[];
  doc.expect(`unhighlighted example “${example}”`,runs.filter(r=>r.includes(YELLOW)).every(r=>!/x{5,}|privacy/i.test(r.replace(/<[^>]+>/g,''))),true);
 }
 doc.expect('“(Insert …)” instructions',doc.paragraphs.reduce((n,p)=>n+(p.text.match(/\(insert\b/gi)||[]).length,0),expected.instructions);

 // Every highlight belongs to a paragraph completed above, and all of them go.
 let highlights=0,highlighted=0;
 for(const p of doc.paragraphs){
  if(!slice(p).includes(YELLOW))continue;
  if(!touched.has(p.index))throw new MasterMismatch(`an unexpected highlighted passage is present (“${p.text.slice(0,60)}”)`);
  highlights+=doc.removeElement(p,YELLOW);highlighted++;
 }
 doc.expect('yellow highlights removed',highlights,expected.highlights);
 doc.expect('highlighted paragraphs',highlighted,expected.highlightedParagraphs);
 if(/w:highlight\s/.test(doc.xml.split(YELLOW).join('')))throw new MasterMismatch('highlighting other than the yellow fields is present');

 // Six headings each start a new page with Word's own page-break-before property. The master's
 // empty spacer lines directly above them are redundant once the break is real, and would
 // otherwise spill onto a blank page whenever the preceding page is nearly full.
 const tables=doc.tables();let spacers=0;
 for(const [heading,above] of PAGE_STARTS){
  const found=doc.paragraphs.filter(p=>p.text===heading&&slice(p).includes('<w:jc w:val="center"/>'));
  doc.expect(`page-start heading “${heading}”`,found.length,1);
  let removed=0;
  for(let i=found[0].index-1;i>0;i--){
   const p=doc.paragraphs[i];
   if(p.text!==''||/<w:(?:sectPr|drawing|pict|object|br)[\s>/]/.test(slice(p))||tables.some(t=>p.start>=t.start&&p.end<=t.end))break;
   doc.removeParagraph(p);removed++;
  }
  doc.expect(`empty spacer lines above “${heading}”`,removed,above);
  doc.pageBreakBefore(found[0]);spacers+=removed;
 }
 doc.expect('spacer lines removed',spacers,expected.spacersRemoved);
}

export const regulatoryBusinessPlan:MasterTemplate={
 id:'regulatory-business-plan',
 name:'Regulatory Business Plan',
 file:'regulatory-business-plan.master.docx',
 sha256:'cefb4c23f3b14fc9af38da6713a4c0ed46cd4647ba0786faffd26ac12199e054',
 fields:[
  registeredCompanyName,
  {key:'proposal',label:'Proposal details',missing:'Add this company’s proposal details and save them.',fix:'proposal:reference',read:c=>{const {proposal,problems}=proposalStatus(c);return problems.length?{problems}:{value:'Confirmed against the proposal'+(proposal?.reference?` (${proposal.reference})`:'')};}},
  {key:'stockTarget',label:'Vehicle stock target (Section 4)',missing:'Add the current vehicle stock count from the proposal.',fix:'proposal:stockCount',maxLength:20,read:stock,hint:c=>{const s=stock(c) as {count?:number};return s.count===undefined?'':`Current stock on the proposal: ${s.count}, plus ${stockIncrease}`;}},
  {key:'priceRange',label:'Vehicle selling prices',missing:'Add the lowest and highest vehicle selling prices from the proposal.',fix:'proposal:priceMin',maxLength:40,read:prices},
  {key:'directors',label:'Directors’ experience (Section 8)',missing:'Add every director from the proposal with their experience.',fix:'proposal:directors',maxLength:6000,read:experience},
  phoneNumber,
  emailAddress,
  tradingAddress,
  registrationNumber,
  registeredAddress,
  vatNumber,
 ],
 removableElements:[YELLOW],
 filename:v=>`Regulatory Business Plan - ${v.name}`,
 apply,
 notes:[
  'Section 1 is left for manual completion in Word.',
  'Also left exactly as in the master for manual review: “Firm Reference Number xxxxxx”, “FCA No. XXXXX”, the privacy policy link prompt, and the example names, dates and commission figures.',
  'In the Complaints Policy the master has no space in “please contact(Insert Dealer Name)”, so the company name follows “contact” directly. Add the space in Word.',
 ],
};
