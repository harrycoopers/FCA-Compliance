/*
 * Contact details — ONE place for the public telephone number and email.
 *
 * Every "Call Us" button, the footer, the contact page, the structured data,
 * /ai-info and /llms.txt read these values. Change the number here and the
 * whole site follows.
 *
 *   phoneDisplay → how the number is written for people (UK format)
 *   phoneTel     → international form used in tel: links and structured data
 */
const contact = {
  phoneDisplay: '0330 043 2377',
  phoneTel: '+443300432377',
  email: 'info@009compliance.com',
  // Opening hours exactly as already published in the footer and on the contact page.
  hours: 'Monday–Friday: 8:30AM - 6:30PM'
};
contact.phoneHref = 'tel:' + contact.phoneTel;
contact.emailHref = 'mailto:' + contact.email;

module.exports = contact;
