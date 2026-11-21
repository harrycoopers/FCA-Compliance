'use strict';
const guides = require('../config/guide-content.json');
const hub = '/guides';
const overview = '/fca-compliance-motor-dealers-guide';
const preparation = new Set(['/fca-application-documents-motor-dealers', '/why-fca-applications-get-delayed']);
const groups = [
  { id: 'permissions', title: 'FCA authorisation and permissions', links: [] },
  { id: 'preparation', title: 'Application preparation', links: [] },
  { id: 'reporting', title: 'CCR009 reporting', links: [] },
  { id: 'ongoing', title: 'Ongoing compliance', links: [] }
];
const hubDetails = {
  permissions: {
    order: [
      '/do-motor-dealers-need-fca-authorisation',
      '/fca-licence-car-dealers',
      '/credit-broking-permission-motor-dealers',
      '/limited-permission-fca-authorisation-motor-dealers',
      '/fca-authorisation-cost-car-dealers',
      '/how-to-offer-car-finance-dealers',
      '/van-commercial-vehicle-dealers-fca-permissions'
    ],
    startingSummary: 'Trace how your dealership introduces customers to finance and explore the permission or principal arrangement that may apply.',
    title: 'FCA authorisation and permissions',
    description: 'Start here if you’re deciding whether you need permission, which type fits your dealership and what it might cost.'
  },
  preparation: {
    order: [
      '/how-to-apply-fca-limited-permission-car-dealers',
      '/fca-application-documents-motor-dealers',
      '/why-fca-applications-get-delayed',
      '/fca-application-refused-motor-dealers'
    ],
    startingSummary: 'Follow the application from choosing the applicant and registering for Connect through to submitting the forms.',
    title: 'Preparing your FCA application',
    description: 'Work through the forms and supporting documents, or find your next step if an application stalls.'
  },
  reporting: {
    order: [
      '/ccr009-vs-ccr007',
      '/what-is-ccr007',
      '/what-is-ccr009',
      '/who-needs-to-submit-ccr009',
      '/when-is-ccr009-due',
      '/what-information-is-needed-for-ccr009',
      '/how-to-prepare-for-ccr009-return',
      '/common-ccr009-reporting-mistakes',
      '/ccr009-reporting-checklist-motor-dealers'
    ],
    startingSummary: 'Compare what each return covers and where to check which reports your dealership is due to submit.',
    title: 'CCR007 and CCR009 reporting',
    description: 'Identify your return, check the deadline and gather the figures before you submit.'
  },
  ongoing: {
    order: [
      '/after-fca-approval-motor-dealers',
      '/fca-compliance-motor-dealers-guide',
      '/consumer-duty-motor-dealers',
      '/website-compliance-motor-dealers'
    ],
    startingSummary: 'Use your decision notice to plan the first month, organise records and check your reporting position.',
    title: 'Ongoing dealership compliance',
    description: 'Plan your next steps after authorisation and keep everyday dealership checks up to date.'
  }
};
const hubGroups = groups.map(({ id }) => ({ id, ...hubDetails[id], links: [] }));
for (const [href, guide] of Object.entries(guides)) {
  const category = guide.navigationGroup || (guide.group === 'ccr' ? 'reporting' : guide.group === 'fca' ? preparation.has(href) ? 'preparation' : 'permissions' : 'ongoing');
  const link = { href, title: guide.title, description: guide.directorySummary || guide.description };
  if (href !== overview) (groups.find(group => group.id === category) || groups[3]).links.push(link);
  // Newly published guides join their registry category until given a reading position.
  const directoryGroup = hubGroups.find(group => group.order.includes(href))
    || hubGroups.find(group => group.id === category) || hubGroups[3];
  directoryGroup.links.push(link);
}
for (const group of hubGroups) {
  const ranks = new Map(group.order.map((href, index) => [href, index]));
  group.links.sort((a, b) => (ranks.get(a.href) ?? Infinity) - (ranks.get(b.href) ?? Infinity));
}
module.exports = { hub, overview, groups, hubGroups };
