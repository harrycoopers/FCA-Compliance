// Financial Crime Procedures: company name only (title, Introduction, Policy Statement, Certification of Compliance).
// This is a separate master from the Compliance Procedures Document.
import {nameOnlyTemplate} from './name-only';

export const expected={companyNames:4,highlights:4};
export const financialCrimeProcedures=nameOnlyTemplate({
 id:'financial-crime-procedures',
 name:'Financial Crime Procedures',
 file:'financial-crime-procedures.master.docx',
 sha256:'499108296de4d7e506cdd21fd33fe85b42cb3fb8b0ab0ca04408a9668e83cf12',
 title:'Financial Crime Procedures \u2013 (Insert Company Name)',
 bodyHeadings:['Introduction','Policy Statement','Certification of Compliance'],
 reviewedName:100,
 pages:5,
});
