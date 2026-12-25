/*
 * Buying FAQs for the sales pages. Visible FAQs and FAQPage structured data are
 * generated from the same source so they never disagree.
 * Answers only use confirmed commercial terms from config/offer.js and
 * config/referral.js. Price answers follow the campaign phase automatically
 * (see config/campaign.js): no price before the sale, the sale price while it
 * runs and the standard price afterwards.
 */
const offer = require('../config/offer');
const campaign = require('../config/campaign');
const contact = require('../config/contact');

function priceAnswer(c) {
  if (!c.showPrice) {
    return 'Our pricing for new FCA authorisation assistance is being updated. Call us and we’ll talk you through the current terms before you commit to anything. The FCA application fee is always separate.';
  }
  // Price, what follows the sale, the VAT sentence and the FCA fee, then how payment is arranged.
  return `${c.summary} ${offer.paymentSentence}`;
}

const q = {
  price: (c) => ({
    question: 'How much does FCA authorisation assistance cost?',
    answer: priceAnswer(c),
    link: { href: '/pricing#payments', label: 'See pricing and scope' }
  }),
  afterApproval: () => ({
    question: 'What happens after I’m authorised?',
    answer: offer.afterAuthorisationSentence
  }),
  whoDoesWhat: () => ({
    question: 'Who prepares and submits the application?',
    answer: offer.whoDoesWhat
  }),
  fcaFee: () => ({
    question: 'Does the fixed fee include the FCA application fee?',
    answer: 'No. The FCA application fee is payable separately.'
  }),
  documents: () => ({
    question: 'What do you help me prepare?',
    answer: 'Following a discussion about your business, we help prepare a bespoke Regulatory Business Plan and the supporting documentation commonly required for a motor dealer application, including a compliance procedures manual, compliance monitoring programme, vulnerable customer policy, complaints procedure, customer journey document, initial disclosure document, regulatory status disclosure, financial crime procedures, suitability and fair treatment policy and organisational structure chart.'
  }),
  provide: () => ({
    question: 'What will I need to provide?',
    answer: 'Information about how your dealership operates: the business and the people running it, how you introduce customers to finance, the lenders or brokers you work with, and how you look after customers. We explain what’s needed and help you organise it. Your firm remains responsible for the accuracy of the information it supplies.'
  }),
  guarantee: () => ({
    question: 'Do you guarantee FCA approval?',
    answer: 'No. We provide FCA authorisation assistance. Only the FCA can decide whether authorisation is granted and how long it takes, and we can’t guarantee approval or timescales.'
  }),
  referral: () => ({
    question: 'How does the referral discount work?',
    answer: 'Each successful referral adds 25% off eligible monthly subscription fees, up to 100% with four successful referrals. The discount continues after authorisation into reporting support on the same subscription. The fixed fee for FCA authorisation assistance, FCA fees and separately purchased services are excluded. Each referred dealer must complete onboarding, have their first subscription payment received and remain subscribed and up to date with payments. If one cancels or stops qualifying, only their 25% discount ends from your next invoice. An enquiry or call alone does not qualify.',
    link: { href: '/referral', label: 'View referral savings and terms' }
  }),
  separate: () => ({
    question: 'Are CCR009 and wider compliance support included?',
    answer: 'CCR009 Return Assistance and our Ongoing Motor Dealer Compliance Support service are separate services with their own scope and pricing. We’ll explain the difference in your call.',
    link: { href: '/services', label: 'Compare our services' }
  }),
  call: () => ({
    question: 'What happens when I call?',
    answer: 'We’ll ask about your dealership and what you need, explain how our application support works, talk through the payments and commitment, and agree next steps if the service is suitable. It’s a conversation to help you decide. It isn’t regulatory advice and it doesn’t confirm eligibility.',
    link: { href: contact.phoneHref, label: 'Call ' + contact.phoneDisplay }
  }),
  portal: () => ({
    question: 'I’m an existing client. Where do I log in?',
    answer: 'Existing clients can continue to use the reporting portal through the Client login link at the top of every page.',
    link: { href: '/login', label: 'Go to client login' }
  })
};

function homeCostAnswer(c) {
  const rest = 'The FCA’s own application fee is separate and paid to the FCA. CCR009 return assistance and ongoing compliance support are priced to the scope we agree with you.';
  if (!c.showPrice) return `Our pricing for new FCA authorisation assistance is being updated, and we’ll confirm the current terms when you call, before you commit. ${rest}`;
  // `rest` already carries the FCA fee sentence, so the price summary is assembled without it.
  return `${[c.priceSentence, c.afterSentence, offer.vatStatement].filter(Boolean).join(' ')} ${rest}`;
}

const build = (keys) => {
  const c = campaign.state();
  return keys.map((k) => q[k](c)).filter(Boolean);
};

module.exports = {
  home: () => { const c = campaign.state(); return [
    { question: 'What does 009 Compliance help motor dealers with?', answer: 'We provide FCA authorisation assistance, CCR009 return assistance and ongoing motor dealer compliance support. We agree the scope and fees with you before work begins.' },
    { question: 'Can you help if my dealership is already authorised?', answer: 'Yes. Our CCR009 return assistance and ongoing compliance support are available to authorised dealerships. Speak to us about the records, reporting or administration you need help with.', link: { href: '/motor-dealer-compliance', label: 'Explore ongoing compliance support' } },
    { question: 'How much will the support cost?', answer: homeCostAnswer(c), links: [{ href: '/fca-authorisation-motor-dealers', label: 'View authorisation assistance' }, { href: '/fca-authorisation-cost-car-dealers', label: 'FCA fees are separate – see what the FCA charges' }] },
    q.whoDoesWhat(),
    { question: 'What if I’m not sure which service I need?', answer: 'Call us and tell us about your dealership. We will talk through the support available and agree the next steps.', link: { href: contact.phoneHref, label: 'Call ' + contact.phoneDisplay } },
    q.portal()
  ]; },
  authorisation: () => build(['price', 'fcaFee', 'afterApproval', 'guarantee', 'documents', 'provide', 'separate', 'referral', 'call']),
  pricing: () => build(['price', 'afterApproval', 'fcaFee', 'separate', 'referral']),
  referral: () => build(['referral', 'fcaFee', 'afterApproval', 'price']),
  toSchema: (faqs) => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer }
    }))
  })
};
