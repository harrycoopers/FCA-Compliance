// Compliance Monitoring Programme: the only rules that are specific to this master.
import {MasterMismatch,type DocumentEditor,type MasterTemplate} from './engine';
import {registeredCompanyName} from './company-fields';
import {proposalOf} from './proposal';

const COMPANY_PLACEHOLDER='(Insert Dealer Name)';
const DIRECTOR_PLACEHOLDER='(Directors Name SMF29)';
const DIRECTOR_PREFIX='Director \u2013 ';
const SCHEDULE_HEADING='Compliance Monitoring Schedule \u2013 Checks, Frequency and Responsible Person';
const YELLOW='<w:highlight w:val="yellow"/>';
/** Counts in the approved master. Any difference stops generation. */
export const expected={companyNames:4,scheduleRows:14,scheduleColumns:4,directorCells:13,completedFields:17,highlights:47};
/**
 * Longest values rendered in Microsoft Word with the schedule still on one page and the document
 * still 16 pages (see master-templates/README.md). Longer values are generated but flagged.
 */
export const reviewedLengths={name:80,smf29Director:60};

function apply(doc:DocumentEditor,values:Record<string,string>){
 let highlights=0,fields=0;
 const complete=(p:(typeof doc.paragraphs)[number])=>{highlights+=doc.removeElement(p,YELLOW);fields++;};

 // Company name: cover plus three body paragraphs. Formatting stays with each original run.
 const named=doc.paragraphs.filter(p=>p.text.includes(COMPANY_PLACEHOLDER));
 doc.expect('company name placeholders',named.length,expected.companyNames);
 const cover=doc.xml.slice(named[0].start,named[0].end);
 doc.expect('cover name text',named[0].text.replace(/\uFFFC/g,''),COMPANY_PLACEHOLDER);
 doc.expect('cover name formatting (centred, italic, underlined, 24 pt Times New Roman)',['<w:jc w:val="center"/>','<w:i/>','<w:u w:val="single"/>','<w:sz w:val="48"/>','w:ascii="Times New Roman"'].every(x=>cover.includes(x)),true);
 for(const p of named){doc.expect('company name occurrences in one paragraph',doc.replaceText(p,COMPANY_PLACEHOLDER,values.name),1);complete(p);}

 // SMF29 director: fourth column of the final schedule table, thirteen data rows.
 const tables=doc.tables(),schedule=tables[tables.length-1];
 if(!schedule)throw new MasterMismatch('the schedule table is missing');
 const before=doc.paragraphs.filter(p=>p.end<=schedule.start&&p.text.trim()).pop();
 doc.expect('schedule heading',before?.text,SCHEDULE_HEADING);
 doc.expect('schedule rows',schedule.rows.length,expected.scheduleRows);
 for(const row of schedule.rows)doc.expect('schedule columns',row.cells.length,expected.scheduleColumns);
 doc.expect('schedule fourth column header',schedule.rows[0].cells[3].text.trim(),'Person Responsible');
 for(const row of schedule.rows.slice(1)){
  const cell=row.cells[3];
  doc.expect('person responsible cell',cell.text,DIRECTOR_PREFIX+DIRECTOR_PLACEHOLDER);
  doc.expect('person responsible paragraphs',cell.paragraphs.length,1);
  doc.expect('person responsible size (9 pt)',(doc.xml.slice(cell.start,cell.end).match(/<w:sz w:val="18"\/>/g)||[]).length,(doc.xml.slice(cell.start,cell.end).match(/<w:r[\s>]/g)||[]).length);
  doc.expect('director placeholders in one cell',doc.replaceText(cell.paragraphs[0],DIRECTOR_PLACEHOLDER,values.smf29Director),1);
  complete(cell.paragraphs[0]);
 }
 // Nothing else in the document may carry either placeholder.
 doc.expect('director placeholders',doc.paragraphs.filter(p=>p.text.includes(DIRECTOR_PLACEHOLDER)).length,expected.directorCells);
 doc.expect('completed fields',fields,expected.completedFields);
 doc.expect('yellow highlights removed',highlights,expected.highlights);
 doc.expect('yellow highlights in the master',doc.xml.split(YELLOW).length-1,expected.highlights);
}

export const complianceMonitoringProgramme:MasterTemplate={
 id:'compliance-monitoring-programme',
 name:'Compliance Monitoring Programme',
 file:'compliance-monitoring-programme.master.docx',
 sha256:'6845a643d0e47695eff5c9845de12bd9277f1ca01f3fd6e52c07e6a0a42cad89',
 fields:[
  registeredCompanyName,
  {key:'smf29Director',label:'Director applying for SMF29',missing:'Add the director applying for SMF29 in Company Details and save it.',read:c=>c.smf29Director},
 ],
 removableElements:[YELLOW],
 filename:v=>`Compliance Monitoring Programme - ${v.name}`,
 apply,
 review:(v,c)=>[
  // The Organisational Structure Chart takes its SMF29 director from the proposal details: flag a disagreement here too.
  ...((()=>{const p=proposalOf(c),d=p?.directors.find(x=>x.id===p.smf29DirectorId);return d?.name&&d.name!==v.smf29Director?[`The proposal details name “${d.name}” as the SMF29 director, but this document uses “${v.smf29Director}” from Company Details. Check which is correct.`]:[];})()),
  ...(v.name.length>reviewedLengths.name?[`The company name is longer than ${reviewedLengths.name} characters. Open the Word file and check the cover and page breaks before use.`]:[]),
  ...(v.smf29Director.length>reviewedLengths.smf29Director?[`The director’s name is longer than ${reviewedLengths.smf29Director} characters. Open the Word file and check the schedule table still fits on its final page before use.`]:[]),
 ],
};
