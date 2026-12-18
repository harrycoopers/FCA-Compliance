// Masters that need nothing but the saved company name. One rule set, configured per master.
import {MasterMismatch,type DocumentEditor,type MasterTemplate,type Paragraph} from './engine';
import {registeredCompanyName} from './company-fields';

const PLACEHOLDER='(Insert Company Name)';
const YELLOW='<w:highlight w:val="yellow"/>';
/** The formatting run that holds a highlighted placeholder. */
const highlightedRun=(doc:DocumentEditor,p:Paragraph)=>doc.xml.slice(p.start,p.end).match(/<w:r[\s>](?:(?!<\/w:r>).)*<w:highlight w:val="yellow"\/>(?:(?!<\/w:r>).)*<\/w:r>/s)?.[0]||'';
const has=(xml:string,...parts:string[])=>parts.every(x=>xml.includes(x));

export type NameOnly={
 id:string;name:string;file:string;sha256:string;
 /** Exact text of the title paragraph in the master, placeholder included. */
 title:string;
 /** The heading directly above each body paragraph that names the company, in document order. */
 bodyHeadings:string[];
 /** Longest company name rendered in Microsoft Word with the page count unchanged (see README). */
 reviewedName:number;
 /** Page count of the master in Microsoft Word, for the review note. */
 pages:number;
};

export function nameOnlyTemplate(o:NameOnly):MasterTemplate{
 const expected=1+o.bodyHeadings.length;
 function apply(doc:DocumentEditor,values:Record<string,string>){
  const named=doc.paragraphs.filter(p=>p.text.includes(PLACEHOLDER));
  doc.expect('company name placeholders',named.length,expected);
  doc.expect('tables',doc.xml.split('<w:tbl>').length-1,0);
  // Title: centred, bold, italic, underlined, 14 pt. The name takes exactly that run's formatting.
  doc.expect('title',named[0]===doc.paragraphs[0]&&named[0].text,o.title);
  doc.expect('title alignment (centred)',doc.xml.slice(named[0].start,named[0].end).includes('<w:jc w:val="center"/>'),true);
  doc.expect('title name formatting (bold, italic, underlined, 14 pt)',has(highlightedRun(doc,named[0]),'<w:b/>','<w:i/>','<w:u w:val="single"/>','<w:sz w:val="28"/>'),true);
  // Body: 14 pt italic, without the title's bold or underline.
  o.bodyHeadings.forEach((heading,i)=>{
   const p=named[i+1],run=highlightedRun(doc,p);
   doc.expect('heading above a company name',doc.paragraphs[p.index-1]?.text,heading);
   doc.expect(`“${heading}” name formatting (italic, 14 pt, not bold or underlined)`,has(run,'<w:i/>','<w:sz w:val="28"/>')&&!run.includes('<w:b/>')&&!run.includes('<w:u '),true);
  });
  let highlights=0;
  for(const p of named){doc.expect('company name occurrences in one paragraph',doc.replaceText(p,PLACEHOLDER,values.name),1);highlights+=doc.removeElement(p,YELLOW);}
  // Nothing else may be highlighted or look like an instruction to fill in.
  doc.expect('yellow highlights removed',highlights,expected);
  doc.expect('yellow highlights in the master',doc.xml.split(YELLOW).length-1,expected);
  doc.expect('“(Insert …)” instructions',doc.paragraphs.reduce((n,p)=>n+(p.text.match(/\(insert\b/gi)||[]).length,0),expected);
  if(/w:highlight\s/.test(doc.xml.split(YELLOW).join('')))throw new MasterMismatch('highlighting other than the yellow company name fields is present');
 }
 return {
  id:o.id,name:o.name,file:o.file,sha256:o.sha256,
  fields:[registeredCompanyName],
  removableElements:[YELLOW],
  filename:v=>`${o.name} - ${v.name}`,
  apply,
  review:v=>v.name.length>o.reviewedName?[`The company name is longer than ${o.reviewedName} characters. Open the Word file and check it still runs to ${o.pages} pages before use.`]:[],
 };
}
