'use strict';
// Batch A (guide audit 21 November 2026): applies the approved content changes to the guide,
// page and contextual-link registries and writes content-evidence.json - exact before/after values
// plus the primary sources checked, each with the quoted passage relied on.
// Run once from the repository root: node docs/guide-batch-a-2026-11/apply-content.cjs
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const file = name => path.join(root, name);
const read = name => JSON.parse(fs.readFileSync(file(name), 'utf8'));
const write = (name, value) => fs.writeFileSync(file(name), JSON.stringify(value, null, 2) + '\n');
const before = read('docs/guide-batch-a-2026-11/content-before.json');
const guides = JSON.parse(JSON.stringify(before));
const pages = read('docs/guide-batch-a-2026-11/registry-before.json');
const links = read('docs/guide-batch-a-2026-11/links-before.json');
const docs = read('config/fca-application-documents.json');
const CHECKED = '2026-11-21';
const PREVIOUS_RELEASE = '2026-11-21'; // deployed 21 November 2026: frozen so the next RELEASE_DATE moves only Batch A pages
const changes = [];

// Primary sources, each with the passage relied on (fetched 21 November 2026).
const S = {
  motor: ['https://www.fca.org.uk/firms/authorisation/consumer-credit-brokers/motor-dealers', 'FCA: permissions and applications for motor dealers'],
  supporting: ['https://www.fca.org.uk/firms/authorisation/supporting-material-credit-mortgage-consumer-finance', 'FCA: supporting material for credit and consumer finance applications'],
  sampleRbp: ['https://www.fca.org.uk/firms/authorisation/sample-business-plan', 'FCA: sample business plan'],
  finInfo: ['https://www.fca.org.uk/firms/authorisation/apply/preparing-financial-information', 'FCA: preparing your firm’s financial information'],
  apply: ['https://www.fca.org.uk/firms/authorisation/apply', 'FCA: how to apply for authorisation'],
  s39: ['https://www.legislation.gov.uk/ukpga/2000/8/section/39', 'legislation.gov.uk: FSMA 2000 s.39 — exemption of appointed representatives'],
  s19: ['https://www.legislation.gov.uk/ukpga/2000/8/section/19', 'legislation.gov.uk: FSMA 2000 s.19 — the general prohibition'],
  s23: ['https://www.legislation.gov.uk/ukpga/2000/8/section/23', 'legislation.gov.uk: FSMA 2000 s.23 — contravention of the general prohibition'],
  s55V: ['https://www.legislation.gov.uk/ukpga/2000/8/section/55V', 'legislation.gov.uk: FSMA 2000 s.55V — determination of applications'],
  metrics: ['https://www.fca.org.uk/publication/data/authorisations-operating-service-metrics-2026-27-q1.pdf', 'FCA: 2026/27 Q1 authorisation operating targets'],
  ccr009: ['https://www.fca.org.uk/firms/consumer-credit-reporting/ccr009', 'FCA: CCR009 reporting, scope and submission'],
  ccr007: ['https://www.fca.org.uk/firms/ccr007-consumer-credit-data', 'FCA: completing CCR007'],
  dataElements: ['https://www.fca.org.uk/publication/consumer-credit-information/credit-agreement-ccr009-data-elements.xlsx', 'FCA: CCR009 data elements (Excel)'],
  flowBroking: ['https://www.fca.org.uk/publication/consumer-credit-information/ccr009-credit-broking-data-flow-diagram.pdf', 'FCA: CCR009 credit broking data flow diagram (PDF)'],
  flowPrincipal: ['https://www.fca.org.uk/publication/consumer-credit-information/ccr009-credit-broking-data-flow-diagram-principal.pdf', 'FCA: CCR009 credit broking data flow diagram for principals with appointed representatives (PDF)'],
  fees: ['https://www.fca.org.uk/firms/authorisation/apply/fees', 'FCA: authorisation application fees'],
  feeMovements: ['https://www.fca.org.uk/firms/fees-and-levies/fee-movements', 'FCA: 2026/27 fee movements and minimum fees'],
  levies: ['https://www.fca.org.uk/firms/fees/organisations-we-collect-for', 'FCA: levies collected for other organisations'],
  checkFirm: ['https://www.fca.org.uk/consumers/how-check-firm-individual-authorised', 'FCA: checking a firm’s authorisation']
};
const Q = {
  motorOwned: 'If you own the motor vehicles you\'ll be selling: You meet our definition of a supplier and can apply for Limited Permission. … Introduce customers to third party finance providers → Limited Permission Secondary Credit Broking. Offer part exchange on vehicles with outstanding finance → Limited Permission Debt Adjusting and Debt Counselling, limited to relevant credit activities. Lease/hire the vehicles you own for periods longer than 3 months → Limited Permission Consumer Hire.',
  motorFull: 'If you introduce customers to finance or leasing companies for purposes other than buying or leasing the vehicles you sell, you\'ll need to apply for Full Permission … If you don’t own the motor vehicles … Introduce customers to lenders that only ever provide consumer hire and/or hire purchase agreements AND you offer part exchange on vehicles with outstanding finance → Need to apply for Full Permission … Introduce customers to lenders that offer any other form of credit … → Need to apply for Full Permission.',
  motorOwnFinance: 'If you provide finance yourself (ie customers pay you back directly), you\'ll only be Limited Permission if you\'re the supplier of the motor vehicles you\'re selling and your lending is always free of interest and charges, and never hire purchase or conditional sale. … explain why your lending is not exempt (eg because it\'s repaid over more than 12 months).',
  motorRbp: 'In your regulatory business plan (RBP) Make sure you: set out your end-to-end customer journey; show us that you understand your business, the risks it faces, the risks it poses to consumers and how you\'ll control these risks; demonstrate how your firm plans to deliver consistently good outcomes for consumers; demonstrate how your firm will meet our Consumer Duty requirements; identify which lenders or brokers your firm intends to work with, and the types of credit or hire agreements your firm will broker; explain how your firm will ensure that its credit products aren\'t unsuitable for customers; clearly state any fees charged and what, if any, commission will be earned; provide full details of any unregulated activities …',
  motorOther: 'In your other supporting material Make sure you: show in your financial promotions policy how you\'ll ensure consumers know you\'re a broker, not a lender; demonstrate how you\'ll ensure your communications more generally alert customers to the fact they\'re dealing with your firm (a motor dealer), not the lender; demonstrate how you\'ll deal with refunds if you charge fees for finding credit or hire agreements.',
  supportingList: 'Motor dealer: Along with your main application form, you must complete these forms on our Connect system: consumer credit authorisation form; Form A; core details; individual forms (one form for each person that will hold a senior management function); IT self-assessment questionnaire; corporate corporate controller forms; trust controller forms; disclosure of significant events appendix; sole traders appendix; owners and influencers appendix. And provide the following supporting material: regulatory business plan (RBP); financial forecasts; Consumer Duty requirements; consumers in vulnerable circumstances policy; complaints policy; compliance monitoring plan (CMP); financial promotions policy; financial crime policy; outsourcing policy; senior managers\' CVs and DBS checks; appointed representative onboarding and monitoring procedures. If you plan to offer your own finance, we also need to see your: conduct risk framework; technology, cyber and resilience policy; credit risk, affordability, arrears and forbearance policies and procedures; credit and hire agreements. (Page last updated 04/06/2026.)',
  supportingDetail: 'RBP: why you need to be authorised, what you plan to do, how you\'ll identify and manage the risks … your RBP can\'t be generic. Financial forecasts: You must include financial forecasts in your application. Consumer Duty: target market analysis and identification; product and service governance framework; fair value assessment framework; customer understanding assessment and testing framework; customer support monitoring polices and supporting Management Information (MI) suite; customer outcome monitoring framework; root cause identification process. CMP: who has responsibility for carrying out these checks, how often they\'ll be done and what record you\'ll keep. Financial promotions (credit brokers): who they\'re dealing with; that your firm is a broker and not a lender; whether your firm works exclusively with one or more lenders, or works independently. Financial crime: readily accessible, effective and understood by all relevant staff. Outsourcing: which activities will be outsourced; how you\'ll select the third parties; how you\'ll oversee what they do. Senior managers: provide a CV with a detailed work history … obtain a criminal records check. AR procedures (principal firms only): how you\'ll onboard and monitor your AR(s).',
  sampleRbp: 'To help you prepare your application, this sample business plan page outlines the sections we typically expect your RBP to cover. … your RBP can\'t be generic – it must be tailored to your specific business model.',
  finInfo: 'Financial Data Template: Use our sector-specific templates below to make sure your firm sends us the right data.',
  applyOffence: 'Your firm must not start performing regulated activities while your authorisation application is under review unless an exemption or temporary permission applies. Carrying on regulated activities without being authorised is a criminal offence and we can take enforcement action.',
  applyBackground: 'We require individual controllers to have carried out a criminal background check no earlier than 6 months prior to when you apply to us for authorisation or registration.',
  s19: '(1) No person may carry on a regulated activity in the United Kingdom, or purport to do so, unless he is— (a) an authorised person; or (b) an exempt person. (2) The prohibition is referred to in this Act as the general prohibition.',
  s23: '(1) A person who contravenes the general prohibition is guilty of an offence …',
  motorSettle: 'If you own the motor vehicles you\'ll be selling … Offer part exchange on vehicles with outstanding finance → Limited Permission Debt Adjusting and Debt Counselling, limited to relevant credit activities. … If you don’t own the motor vehicles … Need to apply for Full Permission: Credit Broking; Debt Adjusting (limited to the settlement of vehicle finance); Debt Counselling (limited to the settlement of vehicle finance). … you help customers part exchange vehicles with existing finance.',
  s39: '… he is exempt from the general prohibition in relation to any regulated activity comprised in the carrying on of that business for which his principal has accepted responsibility.',
  s55V: '(1) An application under this Part must be determined … before the end of the period of 6 months beginning with the date on which it received the completed application. (2) … it must in any event determine such an application within 12 months beginning with the date on which it received the application.',
  metrics: 'A1.1 New Firm Authorisation — To process a complete application for Part 4A Permission — 95% within 4/10 months for complete/incomplete applications — Median determination time Q1 (days): 131.',
  ccr009Scope: 'CCR009 will collect data from consumer credit firms with permission to carry out any of the following regulated activities: credit broking; debt adjusting; debt counselling; providing credit information. … Limited permission firms who hold permission for credit broking, debt adjusting, debt counselling, or providing credit information services must submit data item CCR009 (Relevant Ancillary Credit Firm) plus a reduced amount of information for data item CCR007.',
  ccr009When: 'Most firms must submit CCR009 once a year. Large firms with annual revenue of £5m or more from credit-related regulated activities must report every 6 months. All firms should provide information based on calendar year (1 January to 31 December) … Check your schedule and task list on the My FCA portal. When the reporting window opens, you’ll have 40 business days to submit. … CCR009 came into effect on 7 May 2025.',
  ccr009Principal: 'Principal firms with appointed representatives must complete additional questions.',
  ccr009Resources: 'Download CCR009 data elements (xlsx). This file reflects SUP 16 Annex 38D as updated on 27 June 2025. … You can use our data flow diagrams to understand which questions to complete and what data to provide. … Principal firms with appointed representatives should use the data flow diagrams below.',
  ccr007Zero: 'If my firm hasn’t traded or I haven’t used my FCA permissions, what should I report in questions 1 and 6? In this situation, £0 can be reported.',
  ccr007Transactions: 'Referring the customer to a finance company should be recorded as a transaction, whether or not the customer is granted that credit by the finance company. … This would be recorded as 3 transactions, regardless of whether it was for the same sale.',
  fees: 'Limited permission consumer credit (CC1) — Category 2 — £560. You have to pay the application fee to submit your application … non-refundable.',
  feeMovements: 'Fee-block CC.1 (limited consumer credit permission) … minimum fee 2026/27: £1,100 (each income band). … 2026/27 is the final year of the phased uplifts to consumer credit minimum fees.',
  levies: 'We collect levies for other organisations … the Financial Guidance levy … the Financial Ombudsman Service general levy … illegal money lending levy.',
  checkFirm: 'Being authorised means that firms must meet certain standards and have our permission to provide certain products and services. … Checking if a firm has the right permissions is the most effective and simplest way to reduce your risk.'
};
const src = (key, quote) => ({ url: S[key][0], label: S[key][1], quote: Q[quote || key] });
const guideSource = key => ({ id: key, label: S[key][1], href: S[key][0] });

function getAt(obj, dotted) { return dotted.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function setAt(obj, dotted, value) {
  const keys = dotted.split('.'); const last = keys.pop();
  const target = keys.reduce((o, k) => o[k], obj); target[last] = value;
}
function change(guide, section, after, sources, reason) {
  const before = getAt(guides[guide], section);
  setAt(guides[guide], section, after);
  changes.push({ guide, section, before: before === undefined ? null : JSON.parse(JSON.stringify(before)), after: JSON.parse(JSON.stringify(after)), sources, checked: CHECKED, reason });
}
function addSources(guide, section, keys, quoteKey, reason) {
  const current = getAt(guides[guide], section);
  const additions = keys.filter(key => !current.some(s => s.href === S[key][0])).map(guideSource);
  if (!additions.length) return;
  change(guide, section, [...current, ...additions], keys.map(key => src(key, quoteKey && quoteKey[key])), reason);
}
function setTitle(guide, title, reason) {
  change(guide, 'seoTitle', title, [src('motor', 'motorOwned')], reason);
  pages[guide].title = title;
}

// ---------------------------------------------------------------- F12 / F13 / F14: application documents
const DOCS = '/fca-application-documents-motor-dealers';
change(DOCS, 'answer', 'For a motor-dealer application, the FCA lists 10 forms you complete in Connect and 11 types of supporting material, plus four more if you will offer your own finance. The supporting material starts with a regulatory business plan and financial forecasts, and includes your Consumer Duty requirements, policies on vulnerable customers, complaints, compliance monitoring, financial promotions, financial crime and outsourcing, and senior managers’ CVs and DBS checks. The full FCA list is in the table below.',
  [src('supporting', 'supportingList')], 'F12: answer-first opening built from the FCA motor-dealer list');
change(DOCS, 'sections.0.title', 'The FCA’s list for motor-dealer applications', [src('supporting', 'supportingList')], 'F12: section now holds the FCA list');
change(DOCS, 'sections.0.paragraphs', ['The FCA’s supporting-material page lists these forms and documents for motor dealers. The forms are completed on Connect along with your main application form, and the supporting material is sent with the application. The last four items apply only if you plan to offer your own finance. Individual controllers also need a criminal background check carried out no earlier than 6 months before you apply.'],
  [src('supporting', 'supportingList'), src('apply', 'applyBackground')], 'F12: explain the list and the FCA background-check timing');
change(DOCS, 'sections.0.columns', ['Item', 'Where it goes', 'What the FCA says'], [src('supporting', 'supportingList')], 'F12: table columns for the FCA list');
change(DOCS, 'sections.0.rows', docs.items.map(item => [item.item, item.where, item.note]), [src('supporting', 'supportingList'), src('supporting', 'supportingDetail')], 'F12: the FCA motor-dealer list, item for item');
change(DOCS, 'sections.0.feeNote', { prefix: 'FCA list checked', checked: CHECKED, links: [{ href: S.supporting[0], label: S.supporting[1] }] }, [src('supporting', 'supportingList')], 'F12: dated check of the FCA list');
change(DOCS, 'sections.1.paragraphs', [
  'For a motor dealer, the FCA says your regulatory business plan should cover each point below, from your customer journey to your Consumer Duty arrangements. The FCA also publishes a sample business plan showing the sections it typically expects; your plan can’t be generic and must describe your own dealership.',
  'Your supporting material should also show how your financial promotions make clear you’re a broker, not a lender; how your communications make clear customers are dealing with your dealership, not the lender; and how you’ll deal with refunds if you charge fees for finding credit or hire agreements.',
  'Useful original detail includes a diagram of your own customer journey, the job role responsible for each step and how an exception is escalated. Avoid a generic plan that describes processes your staff will not actually use.'
], [src('motor', 'motorRbp'), src('motor', 'motorOther'), src('sampleRbp')], 'F13: FCA business-plan and supporting-material expectations, plus the FCA sample plan');
change(DOCS, 'sections.1.bullets', docs.businessPlan, [src('motor', 'motorRbp')], 'F13: the FCA’s eight motor-dealer business-plan points');
addSources(DOCS, 'sections.1.sources', ['sampleRbp', 'finInfo'], null, 'S11: link the FCA sample business plan and financial-information guidance');
addSources(DOCS, 'sources', ['sampleRbp', 'finInfo'], null, 'S11: FCA resources in the source list');
change(DOCS, 'sections.3.paragraphs', ['Use a pack index with the document name, owner, version, evidence location and any unresolved question; the tracker below is pre-filled with the FCA’s list. Test it with one fictional sale: can the applicant explain the introduction, disclosures and handover using the documents? Treat gaps as preparation work, not a reason to invent an answer.'],
  [src('supporting', 'supportingList')], 'F14: point to the downloadable tracker');
setTitle(DOCS, 'FCA Application Documents for Car Dealers: Full Checklist', 'Title within 60 characters');

// ---------------------------------------------------------------- F06: limited vs full permission
const LIM = '/limited-permission-fca-authorisation-motor-dealers';
change(LIM, 'answer', 'If you own the vehicles you sell and introduce buyers to third-party finance, the FCA says you’re likely to need limited permission for secondary credit broking, plus limited debt adjusting and debt counselling if you help customers settle outstanding finance on vehicles they part exchange. You’ll need full permission if you introduce customers to finance for anything other than buying or leasing the vehicles you sell, or if you don’t own the stock and either introduce customers to lenders offering credit other than hire purchase or consumer hire, or help customers settle outstanding finance on part-exchanged vehicles.',
  [src('motor', 'motorOwned'), src('motor', 'motorFull'), src('motor', 'motorSettle')], 'F06: answer-first opening without the hedge');
setTitle(LIM, 'Limited vs Full FCA Permission for Motor Dealers', 'Title within 60 characters');

// ---------------------------------------------------------------- F17: delays
const DEL = '/why-fca-applications-get-delayed';
change(DEL, 'answer', 'By law the FCA must decide a complete application within 6 months of receiving it, and an incomplete one within 12 months. Its own target is to decide 95% of new firm authorisation applications within 4 months if complete and 10 months if incomplete; in the first quarter of 2026/27 the median determination time for new firms of all types, not only consumer credit firms, was 131 days. Missing information, inconsistent documents and questions about how the dealership will operate can add time.',
  [src('s55V'), src('metrics')], 'F17: opening states the legal periods, the FCA target and the published median');
addSources(DEL, 'sections.0.sources', ['s55V'], null, 'F17: statutory source for the legal periods');
addSources(DEL, 'sources', ['s55V'], null, 'F17: statutory source in the source list');

// ---------------------------------------------------------------- C01: what is CCR009
const C9 = '/what-is-ccr009';
change(C9, 'answer', 'CCR009 is the FCA’s ‘Relevant Ancillary Credit Firm’ return. Consumer credit firms with permission for credit broking, debt adjusting, debt counselling or providing credit information must submit it, including limited-permission motor dealers, and it came into effect on 7 May 2025. Most firms report once a year, using the calendar year from 1 January to 31 December; firms with annual revenue of £5m or more from credit-related regulated activities report every 6 months. When the reporting window opens, firms have 40 business days to submit, and the exact due date is on the firm’s schedule in My FCA.',
  [src('ccr009', 'ccr009Scope'), src('ccr009', 'ccr009When')], 'C01: who files, how often, the submission window and where the date is (no calculated date)');

// ---------------------------------------------------------------- C03: who needs to submit CCR009
const WHO = '/who-needs-to-submit-ccr009';
change(WHO, 'answer', 'Any consumer credit firm with FCA permission for credit broking, debt adjusting, debt counselling or providing credit information services submits CCR009, including limited-permission motor dealers, who also submit a reduced CCR007. Reporting follows the permissions a firm holds: the FCA describes CCR009 as collecting data from firms with permission to carry out these activities, and its CCR007 guidance says a firm that hasn’t traded or used its permissions can report £0. Principal firms also complete additional questions about their appointed representatives.',
  [src('ccr009', 'ccr009Scope'), src('ccr007', 'ccr007Zero'), src('ccr009', 'ccr009Principal')], 'C03: answer-first opening; inactive-firm wording verified against the FCA CCR009 and CCR007 pages');
addSources(WHO, 'sections.1.sources', ['flowPrincipal'], { flowPrincipal: 'ccr009Resources' }, 'S11: FCA data flow diagram for principals');
addSources(WHO, 'sources', ['ccr007', 'flowPrincipal'], { ccr007: 'ccr007Zero', flowPrincipal: 'ccr009Resources' }, 'C03/S11: sources in the source list');

// ---------------------------------------------------------------- C07: common mistakes
const MIS = '/common-ccr009-reporting-mistakes';
change(MIS, 'answer', 'The CCR009 errors to check for before submitting are the wrong reporting period, a vehicle-sales figure where the question asks for a different measure, a zero entered because records are missing, the same introduction counted twice, an outdated activity description and a saved draft mistaken for a submission. Start with the current form and its definitions; these are errors to look for, not a ranking of how often they happen.',
  [src('ccr009', 'ccr009Resources')], 'C07: list the errors first; caveat moved to the end');
change(MIS, 'sections.0.rows', [...guides[MIS].sections[0].rows, ['CCR007: under-counted transactions', 'Counting only the introductions that led to a finance agreement.', 'The FCA says each referral to a finance company counts as a transaction, whether or not credit is granted.']],
  [src('ccr007', 'ccr007Transactions')], 'C07: add the FCA’s CCR007 transaction-counting rule');
addSources(MIS, 'sections.0.sources', ['ccr007'], { ccr007: 'ccr007Transactions' }, 'C07: source for the CCR007 row');
addSources(MIS, 'sources', ['ccr007'], { ccr007: 'ccr007Transactions' }, 'C07: source in the source list');

// ---------------------------------------------------------------- S10: FAQ answers that reversed the opening
change('/do-motor-dealers-need-fca-authorisation', 'faqs.0.answer', 'Not every dealer. A dealer that only sells vehicles for cash does not need it. A dealer that introduces customers to finance, helps customers settle outstanding finance on vehicles they part exchange, hires out its own vehicles for more than 3 months or provides its own finance that is not exempt needs the relevant FCA permissions, or must act as an appointed representative of an authorised firm.',
  [src('motor', 'motorOwned'), src('motor', 'motorSettle'), src('motor', 'motorOwnFinance'), src('s39')], 'S10: FAQ no longer reverses the opening when quoted alone');
change('/fca-licence-car-dealers', 'faqs.0.answer', 'No. “FCA licence” is an informal name for FCA authorisation, which means the firm has the FCA’s permission for specific activities. An FRN is the reference number for the firm; it does not show which activities the firm may carry out, so check its status and permissions on the Financial Services Register.',
  [src('checkFirm')], 'S10: FAQ answers the question directly when quoted alone');

// ---------------------------------------------------------------- F15: how to apply
const HOW = '/how-to-apply-fca-limited-permission-car-dealers';
change(HOW, 'sections.4.paragraphs', [
  guides[HOW].sections[4].paragraphs[0],
  'By law the FCA must decide a complete application within 6 months and an incomplete one within 12 months. Until the FCA grants permission, your firm must not introduce customers to finance: carrying on regulated activities without authorisation is a criminal offence. One lawful route before then is to act as an appointed representative of an authorised firm that has accepted responsibility for that activity.'
], [src('s55V'), src('apply', 'applyOffence'), src('s19'), src('s23'), src('s39')], 'F15: replace the “temporary permission” wording with what applies to a dealer');
change(HOW, 'faqs.3.answer', 'No. Carrying on regulated activities without authorisation is a criminal offence, so wait until the FCA grants permission. Before then, one lawful route is to act as an appointed representative of an authorised firm that has accepted responsibility for the activity.',
  [src('apply', 'applyOffence'), src('s19'), src('s23'), src('s39')], 'F15: FAQ matches the corrected step');
addSources(HOW, 'sections.3.sources', ['sampleRbp', 'finInfo'], null, 'S11: FCA sample business plan and financial-information guidance');
addSources(HOW, 'sections.4.sources', ['apply', 's19', 's23', 's39'], { apply: 'applyOffence' }, 'F15: statutory source for the appointed-representative exemption');
addSources(HOW, 'sources', ['sampleRbp', 'finInfo', 's19', 's23', 's39'], null, 'S11/F15: sources in the source list');

// ---------------------------------------------------------------- F19 / F20: FCA authorisation cost
const COST = '/fca-authorisation-cost-car-dealers';
change(COST, 'answer', 'For a car dealer applying for limited permission, the FCA application fee is £560 (Category 2), paid in Connect when you submit. It is not refunded if the application is withdrawn or refused. Once authorised, you pay an annual FCA fee, with a minimum of £1,100 for limited-permission firms in 2026/27, plus levies the FCA collects for other bodies. There is no separate consumer credit licence fee: the licence is now FCA authorisation.',
  [src('fees'), src('feeMovements')], 'F20: opening states the 2026/27 minimum annual fee');
change(COST, 'openingFeeNote', { checked: CHECKED, links: [{ href: S.fees[0], label: S.fees[1] }, { href: S.feeMovements[0], label: S.feeMovements[1] }] },
  [src('fees'), src('feeMovements')], 'F19/F20: every figure in the opening links the FCA page that states it');
change(COST, 'sections.0.columns', ['FCA charge', 'Amount', 'When'], [src('fees'), src('feeMovements'), src('levies')], 'F20: FCA charges side by side');
change(COST, 'sections.0.rows', [
  ['Application fee (limited permission, Category 2)', '£560, non-refundable', 'Paid in Connect when you submit'],
  ['Annual fee, fee-block CC.1 (2026/27 minimum)', '£1,100 minimum; based on your consumer credit income', 'Invoices are issued from July each year'],
  ['Levies collected by the FCA for other bodies', 'Set each year', 'Collected by the FCA alongside its own fees']
], [src('fees'), src('feeMovements'), src('levies')], 'F20: one table of FCA charges; no total, because how a first fee year is charged was not verified');
change(COST, 'sections.0.paragraphs', [...guides[COST].sections[0].paragraphs, 'These are separate FCA charges. The table does not calculate your first invoice; check the FCA’s fee pages for how your own fees are worked out.'],
  [src('feeMovements')], 'F20: say what the table does not do');
change(COST, 'sections.0.feeNote', { checked: CHECKED, links: [{ href: S.fees[0], label: S.fees[1] }, { href: S.feeMovements[0], label: S.feeMovements[1] }] }, [src('fees'), src('feeMovements')], 'F19: FCA fee note for the new table');
change(COST, 'sections.1.rows.0.0', 'Limited permission (fee-block CC.1)', [src('feeMovements')], 'F20: one fee-block label, as in the FCA minimum-fee table');
change(COST, 'sections.2.rows.0.1', 'Fee-block CC.1 (consumer credit-related regulated activities with limited permission), based on consumer credit annual income, subject to a minimum fee.', [src('feeMovements')], 'F20: one fee-block label');
change(COST, 'sections.2.rows.4.1', 'All firms pay the Financial Guidance levy, limited-permission (CC.1) firms pay a flat illegal money lending levy, and the Financial Ombudsman Service levy may apply. The amounts are set each year.', [src('levies')], 'F20: one fee-block label');
change(COST, 'sections.2.feeNote', { checked: CHECKED, links: [{ href: S.feeMovements[0], label: S.feeMovements[1] }] }, [src('feeMovements')], 'F19: the £1,100 note links the fee-movements page that states it');
change(COST, 'faqs.0.answer', 'The FCA places limited consumer credit permission (fee-block CC.1) in Category 2, with an application fee of £560, paid in Connect when you submit.', [src('fees')], 'F20: one fee-block label');
change(COST, 'faqs.3.feeNote', { checked: CHECKED, links: [{ href: S.feeMovements[0], label: S.feeMovements[1] }] }, [src('feeMovements')], 'F19: the £1,100 FAQ note links the fee-movements page');
addSources(COST, 'sections.0.sources', ['fees', 'feeMovements', 'levies'], null, 'F20: sources for the new table');

// ---------------------------------------------------------------- S11: FCA CCR009 resources
const INFO = '/what-information-is-needed-for-ccr009';
addSources(INFO, 'sections.0.sources', ['dataElements', 'flowBroking'], { dataElements: 'ccr009Resources', flowBroking: 'ccr009Resources' }, 'S11: FCA data elements file and credit broking diagram');
addSources(INFO, 'sources', ['dataElements', 'flowBroking'], { dataElements: 'ccr009Resources', flowBroking: 'ccr009Resources' }, 'S11: sources in the source list');
const CHK = '/ccr009-reporting-checklist-motor-dealers';
addSources(CHK, 'sections.0.sources', ['dataElements'], { dataElements: 'ccr009Resources' }, 'S11: FCA data elements file');
addSources(CHK, 'sources', ['dataElements'], { dataElements: 'ccr009Resources' }, 'S11: source list');
setTitle(CHK, 'CCR009 Reporting Checklist for Motor Dealers', 'Title within 60 characters');
const PREP = '/how-to-prepare-for-ccr009-return';
addSources(PREP, 'sections.2.sources', ['dataElements', 'flowBroking'], { dataElements: 'ccr009Resources', flowBroking: 'ccr009Resources' }, 'S11: FCA resources for gathering information');
addSources(PREP, 'sources', ['dataElements', 'flowBroking'], { dataElements: 'ccr009Resources', flowBroking: 'ccr009Resources' }, 'S11: source list');

// ---------------------------------------------------------------- S12: overview links
const OVR = '/fca-compliance-motor-dealers-guide';
change(OVR, 'sections.0.links', [...guides[OVR].sections[0].links,
  ['/fca-authorisation-cost-car-dealers', 'What FCA authorisation costs'],
  ['/how-to-apply-fca-limited-permission-car-dealers', 'How to apply for limited permission'],
  ['/fca-application-refused-motor-dealers', 'If an application is refused'],
  ['/how-to-offer-car-finance-dealers', 'Offering PCP and HP finance'],
  ['/van-commercial-vehicle-dealers-fca-permissions', 'Van and commercial vehicle dealers']], [src('motor', 'motorOwned')], 'S12: overview links every authorisation guide');
change(OVR, 'sections.2.links', [...guides[OVR].sections[2].links, ['/what-is-ccr007', 'What CCR007 is']], [src('ccr009', 'ccr009Scope')], 'S12: overview links the CCR007 guide');

// ---------------------------------------------------------------- Titles of non-guide pages (60-character limit)
// /about was 61 characters; the approved experience wording is kept.
pages['/about'].title = 'About 009 Compliance | 30+ Years in the Motor Trade';

// ---------------------------------------------------------------- Dates (S06, S07)
// Freeze the 21 November 2026 release: its tokens become the real date, so the next release date
// moves only pages this batch changes.
for (const guide of Object.values(guides)) for (const key of ['published', 'modified']) if (guide[key] === 'RELEASE_DATE') guide[key] = PREVIOUS_RELEASE;
for (const page of Object.values(pages)) if (page.lastmod === 'RELEASE_DATE') page.lastmod = PREVIOUS_RELEASE;
// S06: the 18 original guides were first published on 1 June 2026 (approved date).
for (const [url, guide] of Object.entries(guides)) if (before[url].published === null) guide.published = '2026-06-01';
// S07: modified moves only when visible guide text changes (seoTitle and description are not visible).
const visibleChange = url => changes.some(c => c.guide === url && !['seoTitle', 'description'].includes(c.section));
for (const url of Object.keys(guides)) if (visibleChange(url)) guides[url].modified = 'RELEASE_DATE';

write('config/guide-content.json', guides);
write('config/seo-pages.json', pages);
write('config/guide-links.json', links);
write('docs/guide-batch-a-2026-11/content-evidence.json', { checked: CHECKED, releaseDateToken: 'RELEASE_DATE', previousRelease: PREVIOUS_RELEASE, changes });
console.log(`${changes.length} recorded changes across ${new Set(changes.map(c => c.guide)).size} guides.`);
