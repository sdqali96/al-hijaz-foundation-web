const SEC={
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'strict-origin-when-cross-origin',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
 'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' "+TYPOGRAPHY_HASH+"; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...SEC,'X-Robots-Tag':'noindex, nofollow','Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const safe=(s)=>typeof s==='string'?s.trim():'';
const plain=(s)=>safe(s).replace(/[\u0000-\u001f\u007f]/g,' ').trim();
function formResult(data,status,acceptsJson){
 if(acceptsJson)return json(data,status);
 const content=data.ok?'Your request has been recorded. Reference: '+data.reference:'Unable to process your request. '+data.error;
 const escaped=content.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return new Response('<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+TYPOGRAPHY_HEAD+'<title>Enquiry result | Al-Hijāz Foundation</title><main class="wrap section"><h1>Enquiry result</h1><p>'+escaped+'</p><a class="btn primary" href="/contact/">Return to contact</a></main></html>',{status,headers:{...SEC,'X-Robots-Tag':'noindex, nofollow','Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
async function submit(request,env){
 const acceptsJson=request.headers.get('Accept')?.includes('application/json');
 const fail=(error,status=400)=>formResult({ok:false,error},status,acceptsJson);
 if(!ENQUIRIES_OPEN)return fail('Online enquiries and registrations are not yet open.',503);
 const origin=request.headers.get('Origin');
 if(origin&&origin!==new URL(request.url).origin)return fail('Invalid request origin.',403);
 const length=Number(request.headers.get('Content-Length')||0);if(length>16000)return fail('Request is too large.',413);
 let data;try{const raw=await request.text();if(raw.length>16000)return fail('Request is too large.',413);const ct=request.headers.get('Content-Type')||'';data=ct.includes('application/json')?JSON.parse(raw):ct.includes('application/x-www-form-urlencoded')?Object.fromEntries(new URLSearchParams(raw)):null;}catch{return fail('Invalid request.');}
 if(!data||Array.isArray(data)||typeof data!=='object')return fail('Invalid request.');
 if(data.website)return fail('Invalid request.');
 const name=plain(data.name),email=plain(data.email),phone=plain(data.phone),message=safe(data.message),registration=data.mode==='registration';
 if(name.length<1||name.length>100||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||phone.length>40||message.length>1500||data.consent!=='yes')return fail('Please check your name, email, message and consent.');
 let kind=plain(data.kind),subject=plain(data.subject);
 if(registration){
  const courseId=plain(data.course);const course=Object.hasOwn(CATALOGUE,courseId)?CATALOGUE[courseId]:null;if(!course)return fail('Please select a valid course.');
  kind=plain(data.course)==='hifdh-intensive'?'Hifdh enquiry':'Course enquiry';
  const format=plain(data.format);
  if(!['Group session','One-to-one session','Not sure yet'].includes(format))return fail('Please choose a valid learning format.');
  subject='Registration interest: '+course+' – '+format;
 }else if(!KINDS.includes(kind)||!subject||subject.length>150||!message)return fail('Please complete your enquiry type, subject and message.');
 if(!env.DB)return fail('The enquiry service is temporarily unavailable.',503);
 const id='AH-'+crypto.randomUUID().split('-')[0].toUpperCase();
 try{
  await env.DB.prepare('INSERT INTO enquiries (id,created_at,kind,name,email,phone,subject,message,consent,status) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id,new Date().toISOString(),kind,name,email,phone||null,subject,message||null,1,'New Enquiry').run();
 }catch(err){console.error('Enquiry write failed',err?.name||'Error');return fail('The enquiry could not be saved. Please try again later.',503);}
 return formResult({ok:true,reference:id},201,acceptsJson);
}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname;
 // Canonicalise only the two known alternate hostnames, retaining paths and queries.
 if(['www.alhijazfoundation.org','al-hijaz-foundation.dimpledspark6.chatgpt.site'].includes(url.hostname)&&['GET','HEAD'].includes(request.method))return Response.redirect(PUBLIC_BASE+path+url.search,308);
 if(path==='/api/enquiries')return request.method==='POST'?submit(request,env):json({ok:false,error:'Method not allowed'},405);
 if(request.method!=='GET'&&request.method!=='HEAD')return json({ok:false,error:'Method not allowed'},405);
 if(path==='/robots.txt')return new Response(request.method==='HEAD'?null:'User-agent: *\nDisallow: /api/\nSitemap: '+PUBLIC_BASE+'/sitemap.xml\n',{headers:{...SEC,'Content-Type':'text/plain; charset=utf-8'}});
 if(path==='/sitemap.xml')return new Response(request.method==='HEAD'?null:SITEMAP,{headers:{...SEC,'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-cache'}});
 const asset=ASSETS[path];
 if(asset){const headers={...SEC,'Content-Type':asset.type,'Cache-Control':'public, max-age=86400, must-revalidate','ETag':asset.etag};
 if(request.headers.get('If-None-Match')===asset.etag)return new Response(null,{status:304,headers});
 return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),{headers});}
 if(path!=='/'&&!path.endsWith('/')&&PAGES[path+'/'])return Response.redirect(new URL(path+'/'+url.search,url.origin),308);
 const valid=Object.hasOwn(PAGES,path)&&path!=='/404/';const body=valid?PAGES[path]:PAGES['/404/'];
 const noIndex=!valid||['/student-portal/','/register/'].includes(path);
 return new Response(request.method==='HEAD'?null:body,{status:valid?200:404,headers:{...SEC,...(noIndex?{'X-Robots-Tag':'noindex, follow'}:{}),'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-cache'}});
}};
