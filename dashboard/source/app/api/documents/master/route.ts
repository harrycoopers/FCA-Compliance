import {withApiErrors,sameOrigin,json} from '../../../../lib/portal-auth';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {read} from '../../../../lib/server';
import {runtime} from '../../../../../runtime/context';
import {describe,generate,contentDisposition,DocumentError} from '../../../../lib/master-documents/engine';
import {masterTemplates,masterTemplate} from '../../../../lib/master-documents/registry';
import {categoryList} from '../../../../lib/master-documents/categories';
import {z} from 'zod';

const DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
// The browser may name a company and a registered template, nothing else: no values, paths or files.
const schema=z.object({templateId:z.string().min(1).max(100),companyId:z.string().min(1).max(4000)}).strict();

/** Company-level access: a company is only ever loaded from the signed-in account's own records. */
async function ownCompany(owner:string,companyId:string){
 const {data}=await read(owner);
 return data.companies.find(c=>c.id===companyId) as Record<string,unknown>|undefined;
}

async function handleGET(request:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'Sign in required.'},401);
 const companyId=new URL(request.url).searchParams.get('companyId');
 // Without a company: just the registered documents, with no company data.
 if(companyId===null)return json({templates:masterTemplates.map(t=>({id:t.id,name:t.name})),categories:categoryList()});
 const company=await ownCompany(user.userId,companyId);
 if(!company)return json({error:'Company not found.'},404);
 return json({templates:masterTemplates.map(t=>describe(t,company)),categories:categoryList()});
}

async function handlePOST(request:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'Sign in required.'},401);
 let body:z.infer<typeof schema>;
 try{body=schema.parse(await request.json());}catch{return json({error:'Choose a company and a document to generate.'},400);}
 const template=masterTemplate(body.templateId);if(!template)return json({error:'Document not found.'},404);
 const company=await ownCompany(user.userId,body.companyId);if(!company)return json({error:'Company not found.'},404);
 try{
  const document=await generate(template,company,runtime().templatesDir);
  return new Response(document.bytes,{headers:{'Content-Type':DOCX,'Content-Disposition':contentDisposition(document.filename),'Content-Length':String(document.bytes.byteLength),'Cache-Control':'private, no-store','Pragma':'no-cache','X-Content-Type-Options':'nosniff'}});
 }catch(e){
  if(!(e instanceof DocumentError))throw e;
  if(e.status>=500)console.error(`[009 dashboard] ${template.id}: ${e.message}`);
  return json({error:e.message,missing:e.missing},e.status);
 }
}

export const GET=withApiErrors(handleGET);
export const POST=withApiErrors(async(request:Request)=>sameOrigin(request)?handlePOST(request):json({error:'Invalid request origin.'},403));
