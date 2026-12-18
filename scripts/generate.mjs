import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pages,catalogue,kinds} from '../src/render.mjs';
import {typography,typographyHead} from '../src/typography.mjs';
import {base,enquiriesOpen} from '../src/content.mjs';
const assets={};
for(const name of readdirSync('assets')){
 const bytes=readFileSync('assets/'+name);
 const types={'webp':'image/webp','png':'image/png','woff2':'font/woff2','txt':'text/plain; charset=utf-8','css':'text/css; charset=utf-8','js':'text/javascript; charset=utf-8'};
 const type=types[name.split('.').pop()];if(!type)continue;
 assets['/assets/'+name]={type,data:bytes.toString('base64'),etag:'"'+createHash('sha256').update(bytes).digest('hex').slice(0,24)+'"'};
}
const publicPaths=Object.keys(pages).filter(x=>!['/404/','/student-portal/','/register/'].includes(x));
const sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+publicPaths.map(x=>'<url><loc>'+base+x+'</loc></url>').join('')+'</urlset>';
const output='const ENQUIRIES_OPEN='+JSON.stringify(enquiriesOpen)+';\nconst TYPOGRAPHY_HASH='+JSON.stringify("'sha256-"+createHash('sha256').update(typography).digest('base64')+"'")+';\nconst TYPOGRAPHY_HEAD='+JSON.stringify(typographyHead)+';\nconst PUBLIC_BASE='+JSON.stringify(base)+';\nconst PAGES='+JSON.stringify(pages)+';\nconst CATALOGUE='+JSON.stringify(catalogue)+';\nconst KINDS='+JSON.stringify(kinds)+';\nconst SITEMAP='+JSON.stringify(sitemap)+';\nconst ASSETS='+JSON.stringify(assets)+';\n'+readFileSync('src/worker-handler.js','utf8');
writeFileSync('worker/index.js',output);
console.log('Generated '+Object.keys(pages).length+' page templates and '+Object.keys(assets).length+' assets.');
