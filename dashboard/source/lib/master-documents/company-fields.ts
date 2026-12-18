// Saved company details shared by more than one master document. Every template reads the same
// record through these fields, so the same detail is always written the same way.
import type {TemplateField} from './engine';

const part=(v:unknown)=>typeof v==='string'?v.trim():'';
const joined=(c:Record<string,unknown>,keys:string[])=>keys.map(k=>part(c[k])).filter(Boolean).join(', ');
/** Inserted instead of a VAT number when the company is explicitly not VAT registered. */
export const vatMask='XXXXXXXXX';

export const registeredCompanyName:TemplateField={key:'name',label:'Company name',missing:'Add the company legal name in Company Details and save it.',read:c=>c.name};
// Stored and inserted as text, so leading zeros and letters are kept.
export const registrationNumber:TemplateField={key:'registration',label:'Company registration number',missing:'Add the company registration number in Company Details and save it.',maxLength:40,read:c=>c.registration};
// The registered office only: non-empty saved parts in order, comma separated, on one line.
export const registeredAddress:TemplateField={key:'registeredAddress',label:'Registered office address',missing:'Add the registered office address in Company Details and save it.',fix:'addressLine1',maxLength:400,read:c=>joined(c,['addressLine1','addressLine2','city','postcode'])};
// VAT status must be an explicit Yes or No. A blank number never means "not registered".
export const vatNumber:TemplateField={key:'vat',label:'VAT number',missing:'The company is VAT registered: add its VAT number in Company Details and save it.',maxLength:40,read:c=>c.vatRegistered==='no'?vatMask:c.vatRegistered==='yes'?c.vat:{missing:'Set VAT registered to Yes or No in Company Details and save it.',fix:'vatRegistered'},hint:c=>c.vatRegistered==='no'?'Not VAT registered':''};
// Kept distinct from the registered office. "Same as the registered office" must be chosen, never assumed.
export const tradingAddress:TemplateField={key:'tradingAddress',label:'Trading address',missing:'Add the trading address in Company Details and save it.',fix:'tradingAddressLine1',maxLength:400,
 read:c=>c.tradingAddressSame==='yes'?(joined(c,['addressLine1','addressLine2','city','postcode'])||{missing:'The trading address is set to the registered office, which is blank. Add the registered office address in Company Details and save it.',fix:'addressLine1'})
  :c.tradingAddressSame==='no'?joined(c,['tradingAddressLine1','tradingAddressLine2','tradingCity','tradingPostcode'])
  :{missing:'Set whether the trading address is the same as the registered office in Company Details and save it.',fix:'tradingAddressSame'},
 hint:c=>c.tradingAddressSame==='yes'?'Same as the registered office':''};
export const phoneNumber:TemplateField={key:'phone',label:'Telephone number',missing:'Add the company phone number in Company Details and save it.',maxLength:40,read:c=>c.phone};
export const emailAddress:TemplateField={key:'email',label:'Email address',missing:'Add the company email address in Company Details and save it.',maxLength:160,read:c=>c.email};
