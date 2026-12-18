// Mitigation Statement: company name only, once, in the first heading. The body is never touched.
import {nameOnlyTemplate} from './name-only';

export const expected={companyNames:1,highlights:1};
export const mitigationStatement=nameOnlyTemplate({
 id:'mitigation-statement',
 name:'Mitigation Statement',
 file:'mitigation-statement.master.docx',
 sha256:'892067468195ad615748c63ceaa8aec05e402d35077f59fc12f50afc70a6cc49',
 title:'Mitigation Statement \u2013 (Insert Company Name)',
 bodyHeadings:[],
 reviewedName:100,
 pages:3,
});
