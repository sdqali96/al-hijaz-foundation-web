import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pages} from '../src/render.mjs';
import {localDb} from './local-db.mjs';
import worker from '../dist/server/index.js';
const {db,env}=localDb();
const base='https://alhijazfoundation.org';
const fetch=(p,options={})=>worker.fetch(new Request(base+p,options),env);
const targets=new Set();
for(const path of Object.keys(pages)){
 const r=await fetch(path);assert.equal(r.status,path==='/404/'?404:200,path);
 const html=await r.text();assert.equal((html.match(/<h1[ >]/g)||[]).length,1,path+' heading');
 assert.match(html,/<meta name="description"/);assert.match(html,/<link rel="canonical"/);
 assert.doesNotMatch(html,/Abu Uwais/i,path+' former founder name');
 assert.match(html,/href="mailto:info@alhijazfoundation\.org"/,path+' official contact email');
 assert.match(html,/<link rel="preload" href="\/assets\/marcellus-regular\.woff2" as="font"/);
 assert.match(html,/href="\/assets\/styles\.css\?v=4"/);
 const inlineStyle=html.match(/<style>(.*?)<\/style>/s)?.[1];assert.ok(inlineStyle);
 assert.ok(r.headers.get('Content-Security-Policy').includes("'sha256-"+createHash('sha256').update(inlineStyle).digest('base64')+"'"));
 assert.match(html,/<html lang="en-GB"/);
 assert.ok(html.includes('rel="canonical" href="'+base+path+'"'),path+' canonical');
 const privatePath=['/404/','/register/','/student-portal/'].includes(path);
 assert.ok(html.includes('content="'+(privatePath?'noindex,follow':'index,follow')+'"'));
 assert.equal(r.headers.has('X-Robots-Tag'),privatePath);
 assert.match(html,/<div class="nav-about[^>]*">.*?href="\/about\/".*?aria-controls="about-submenu".*?id="about-submenu".*?href="\/reviews\/".*?href="\/careers\/".*?<\/nav>/s,path+' submenu');

 assert.match(r.headers.get('Content-Security-Policy'),/object-src 'none'/);
 for(const [,target] of html.matchAll(/(?:href|src)="(\/[^"?#]+|\/)(?:[?#][^"]*)?"/g))targets.add(target);
}
for(const target of targets){const r=await fetch(target,{method:'HEAD'});assert.equal(r.status,200,target);}
assert.equal((await fetch('/not-a-real-page')).status,404);
assert.equal((await fetch('/courses')).status,308);
for(const name of ['marcellus-regular.woff2','cinzel-logo-regular.woff2']){
 const response=await fetch('/assets/'+name);
 assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'font/woff2');
 assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0,4).toString(),'wOF2');
}
const stylesheet=await (await fetch('/assets/styles.css?v=4')).text();
assert.match(stylesheet,/@font-face\{font-family:Marcellus/);
assert.match(stylesheet,/@font-face\{font-family:Cinzel/);
assert.match(stylesheet,/body\{[^}]*font-family:var\(--font-body\)/);
assert.match(stylesheet,/\.brand strong\{font-family:var\(--font-logo\)/);
assert.match(await (await fetch('/about/')).text(),/Shaykh Tahir Islam/);
const image=await fetch('/assets/hero.webp');assert.equal(image.headers.get('content-type'),'image/webp');assert.equal((await fetch('/assets/hero.webp',{headers:{'If-None-Match':image.headers.get('etag')}})).status,304);
const payload={mode:'enquiry',name:'Test Visitor',email:'test@example.invalid',kind:'General enquiry',subject:'QA test',message:'Synthetic test',consent:'yes'};
const postRequest=(obj,origin=base)=>new Request(base+'/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',Origin:origin},body:JSON.stringify(obj)});
const closed=await worker.fetch(postRequest(payload),env);
assert.equal(closed.status,503);
assert.match((await closed.json()).error,/not yet open/);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM enquiries').get().n,0);
assert.doesNotMatch(await (await fetch('/contact/')).text(),/<form class="enquiry-form"/);
const contact=await (await fetch('/contact/')).text();
assert.match(contact,/Send an enquiry[\s\S]*?href="mailto:info@alhijazfoundation\.org"/);
assert.doesNotMatch(contact,/Official contact details and the enquiry form will be published/);
assert.match(await (await fetch('/')).text(),/"email":"info@alhijazfoundation\.org"/);
assert.doesNotMatch(await (await fetch('/register/')).text(),/<form class="enquiry-form"/);
// Exercise the unchanged future opt-in form handler with an in-memory test-only build.
const source=readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8');
assert.match(source,/^const ENQUIRIES_OPEN=false;/);
const testWorker=(await import('data:text/javascript;base64,'+Buffer.from(source.replace('const ENQUIRIES_OPEN=false;','const ENQUIRIES_OPEN=true;')).toString('base64'))).default;
const post=(obj,origin=base)=>testWorker.fetch(postRequest(obj,origin),env);
assert.equal((await post({...payload,email:'invalid'})).status,400);
assert.equal((await post({...payload,consent:'no'})).status,400);
assert.equal((await post(payload,'https://other.test')).status,403);
assert.equal((await post({...payload,website:'spam'})).status,400);
assert.equal((await post({...payload,mode:'registration',course:'bad'})).status,400);
const r=await post(payload);assert.equal(r.status,201);const result=await r.json();assert.match(result.reference,/^AH-/);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM enquiries').get().n,1);
const reg=await post({mode:'registration',name:'Test Learner',email:'learner@example.invalid',course:'hifdh-intensive',format:'Group session',consent:'yes'});assert.equal(reg.status,201);
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE kind='Hifdh enquiry'").get().n,1);
assert.equal((await fetch('/api/enquiries')).status,405);
assert.equal((await fetch('/robots.txt')).status,200);assert.match(await (await fetch('/robots.txt')).text(),/Disallow: \/api\//);
assert.match(await (await fetch('/robots.txt')).text(),/Sitemap: https:\/\/alhijazfoundation\.org\/sitemap\.xml/);
const sitemap=await fetch('/sitemap.xml');assert.equal(sitemap.status,200);
const sm=await sitemap.text();assert.ok(sm.includes(base+'/careers/'));assert.ok(!sm.includes('/student-portal/'));assert.ok(!sm.includes('/register/'));
for(const host of ['www.alhijazfoundation.org','al-hijaz-foundation.dimpledspark6.chatgpt.site']){
 const response=await worker.fetch(new Request('https://'+host+'/courses/?category=new-muslims'),env);
 assert.equal(response.status,308);assert.equal(response.headers.get('Location'),base+'/courses/?category=new-muslims');
}
console.log('PASS: '+Object.keys(pages).length+' pages, '+targets.size+' internal links and assets, headers & 404, redirects, validation, SQLite-backed enquiry and Hifdh registration, public canonical, sitemap and crawler controls, public collection disabled and future form flow verified in-memory.');
