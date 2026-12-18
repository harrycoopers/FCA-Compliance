import {masterTemplates} from './registry';

/**
 * Document categories shown in Documents. A category is a display grouping only: template IDs,
 * masters, endpoints and stored files are unaffected by which category a document sits in.
 *
 * To add a document to a category, add its registry ID to `templateIds` (the order here is the
 * order on screen). To add a category, add another entry. Nothing in the interface needs changing.
 */
export type DocumentCategory={id:string;title:string;templateIds:string[]};

export const documentCategories:DocumentCategory[]=[
 {id:'fca-application-documents',title:'FCA Application Documents',templateIds:[
  'compliance-monitoring-programme',
  'compliance-procedures-document',
  'regulatory-business-plan',
  'financial-crime-procedures',
  'mitigation-statement',
  'organisational-structure-chart',
 ]},
];

/** Problems in the category definitions: unknown or repeated documents, repeated category IDs or titles. */
export function categoryProblems(categories:DocumentCategory[]=documentCategories,templateIds:string[]=masterTemplates.map(t=>t.id)):string[]{
 const problems:string[]=[],seen=new Map<string,string>(),ids=new Set<string>(),titles=new Set<string>();
 for(const c of categories){
  if(!c.id||ids.has(c.id))problems.push(`Category ID “${c.id}” is missing or used twice.`);ids.add(c.id);
  if(!c.title.trim()||titles.has(c.title))problems.push(`Category title “${c.title}” is missing or used twice.`);titles.add(c.title);
  for(const t of c.templateIds){
   if(!templateIds.includes(t))problems.push(`“${t}” in “${c.title}” is not a registered document.`);
   if(seen.has(t))problems.push(`“${t}” is in both “${seen.get(t)}” and “${c.title}”. A document appears once.`);else seen.set(t,c.title);
  }
 }
 return problems;
}
const problems=categoryProblems();
if(problems.length)throw Error('Document categories are not set up correctly. '+problems.join(' '));

/** Categories as sent to the Documents page. */
export const categoryList=()=>documentCategories.map(c=>({id:c.id,title:c.title,templateIds:[...c.templateIds]}));
