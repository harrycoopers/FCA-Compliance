// Compliance Procedures Document: the only rules that are specific to this master.
import {MasterMismatch,type DocumentEditor,type MasterTemplate} from './engine';
import {registeredCompanyName,registrationNumber,registeredAddress,vatNumber,vatMask} from './company-fields';
export {vatMask};

const COMPANY_PLACEHOLDER='(Insert Dealer Name)';
const NUMBER_PLACEHOLDER='(Insert Company Number)';
const ADDRESS_PLACEHOLDER='(Insert Registered Office Address)';
const VAT_PLACEHOLDER='(Insert Vat Number \u2013 if not vat registered replace the numbers with x\u2019s)';
const YELLOW='<w:highlight w:val="yellow"/>';
const BREAK='\uFFFC';
const literal=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/** Registration details: three labelled lines in one paragraph, separated by explicit line breaks. */
const REGISTRATION=new RegExp(`^Registered in England and Wales: ${literal(NUMBER_PLACEHOLDER)}${BREAK}Registered Office: ${literal(ADDRESS_PLACEHOLDER)} +${BREAK}VAT No: ${literal(VAT_PLACEHOLDER)}$`);
/** Counts in the approved master. Any difference stops generation. */
export const expected={companyNames:6,companyNumbers:1,registeredAddresses:1,vatNumbers:1,replacements:9,paragraphs:7,highlights:13,tables:0};
/**
 * Longest company name rendered in Microsoft Word with every heading still on its original page
 * (see master-templates/README.md). Longer names are generated but flagged. Addresses were rendered
 * up to the 400-character limit with the document still 11 pages and the final page unchanged.
 */
export const reviewedLengths={name:100};

function apply(doc:DocumentEditor,values:Record<string,string>){
 let highlights=0;const completed=new Set<number>();
 const replace=(what:string,p:(typeof doc.paragraphs)[number],placeholder:string,value:string)=>{doc.expect(`${what} in one paragraph`,doc.replaceText(p,placeholder,value),1);if(!completed.has(p.index)){completed.add(p.index);highlights+=doc.removeElement(p,YELLOW);}};
 doc.expect('tables',doc.tables().length,expected.tables);

 // Company name: beneath the title, opening paragraph, Consumer Duty, Statement, Diversity and Inclusion, Website footer.
 const named=doc.paragraphs.filter(p=>p.text.includes(COMPANY_PLACEHOLDER));
 doc.expect('company name placeholders',named.length,expected.companyNames);
 doc.expect('title',doc.paragraphs[named[0].index-1]?.text,'Compliance Procedures Document');
 doc.expect('name beneath the title',named[0].text,COMPANY_PLACEHOLDER);
 const heading=doc.xml.slice(named[0].start,named[0].end);
 doc.expect('name beneath the title formatting (14 pt bold italic)',(heading.match(/<w:b\/><w:bCs\/><w:i\/><w:iCs\/><w:sz w:val="28"\/><w:szCs w:val="28"\/>/g)||[]).length,3);
 for(const [i,start] of ['is committed to maintaining full compliance','is committed to achieving','is built.','is committed to fostering a diverse and inclusive','is a credit broker, not a lender.'].entries())doc.expect('company name sentence',named[i+1].text.includes(`${COMPANY_PLACEHOLDER} ${start}`),true);
 // The sample footer's FCA number is not a placeholder: it must exist, unhighlighted, and is never edited.
 const footer=named[5],fca=doc.xml.slice(footer.start,footer.end).match(/<w:r[\s>](?:(?!<\/w:r>).)*\(FCA No\. XXXXX\)\.<\/w:t><\/w:r>/s);
 doc.expect('website footer heading',doc.paragraphs[footer.index-1]?.text,'Website footer');
 doc.expect('unhighlighted “FCA No. XXXXX” in the website footer',!!fca&&!fca[0].includes('w:highlight'),true);
 for(const p of named)replace('company name',p,COMPANY_PLACEHOLDER,values.name);

 // Registration details: one paragraph. Labels, line breaks and spacing stay exactly as they are.
 const registration=doc.paragraphs.filter(p=>p.text.includes('(Insert Company Number)')||p.text.includes('(Insert Registered Office Address)')||p.text.includes('(Insert Vat Number'));
 doc.expect('registration paragraphs',registration.length,1);
 doc.expect('registration paragraph wording',REGISTRATION.test(registration[0].text),true);
 replace('company number',registration[0],NUMBER_PLACEHOLDER,values.registration);
 replace('registered office address',registration[0],ADDRESS_PLACEHOLDER,values.registeredAddress);
 replace('VAT number',registration[0],VAT_PLACEHOLDER,values.vat);

 // Nothing else may look like an instruction to fill in, and every highlight must be accounted for.
 doc.expect('“(Insert …)” instructions',doc.paragraphs.reduce((n,p)=>n+(p.text.match(/\(Insert\b/g)||[]).length,0),expected.replacements);
 doc.expect('completed paragraphs',completed.size,expected.paragraphs);
 doc.expect('yellow highlights removed',highlights,expected.highlights);
 doc.expect('yellow highlights in the master',doc.xml.split(YELLOW).length-1,expected.highlights);
 if(/w:highlight\s/.test(doc.xml.split(YELLOW).join('')))throw new MasterMismatch('highlighting other than the thirteen yellow fields is present');
}

export const complianceProceduresDocument:MasterTemplate={
 id:'compliance-procedures-document',
 name:'Compliance Procedures Document',
 file:'compliance-procedures-document.master.docx',
 sha256:'116c956cd406af9a79bb7095f6a157d91ac8f8ef18f49b606c9d11efbfdd10e2',
 fields:[
  registeredCompanyName,
  registrationNumber,
  registeredAddress,
  vatNumber,
 ],
 removableElements:[YELLOW],
 filename:v=>`Compliance Procedures Document - ${v.name}`,
 apply,
 notes:['Before use, check the “Website footer” section. It says the firm is authorised and regulated by the FCA (FCA No. XXXXX) and registered in England and Wales, while the opening describes a firm seeking authorisation. That wording and the FCA number are left exactly as in the master.'],
 review:v=>[
  ...(v.name.length>reviewedLengths.name?[`The company name is longer than ${reviewedLengths.name} characters. Open the Word file and check the page breaks before use.`]:[]),
 ],
};
