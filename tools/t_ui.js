const {chromium}=require('/root/qa/node_modules/playwright-core');const http=require('http'),fs=require('fs'),P=require('path');
let ROOT=process.env.ROOT||'/root/quran/site';exports.root=r=>{ROOT=r},SH='/root/quran/shots';fs.mkdirSync(SH,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=ROOT+p;if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[P.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(+process.env.P||8123);
// 0.6s silent wav
const n=4800,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
exports.start=async(o={})=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 const cx=await br.newContext({viewport:{width:360,height:740},deviceScaleFactor:2,colorScheme:o.dark?'dark':'light',hasTouch:true,isMobile:true,serviceWorkers:o.sw?'allow':'block'});const pg=await cx.newPage();const err=[];pg.on('pageerror',e=>err.push('PE '+e.message+(e.stack||'').slice(0,300)));pg.on('console',m=>{if(m.type()==='error')err.push('CE '+m.text())});
 if(!o.real)await cx.route('https://everyayah.com/**',r=>o.noaudio?r.abort():r.fulfill({status:200,headers:{'content-type':'audio/wav','access-control-allow-origin':'*'},body:b}));
 if(o.date)await pg.clock.install({time:o.date});await pg.goto('http://localhost:'+(process.env.P||8123)+'/');await pg.waitForSelector('h1');
 const h={br,cx,pg,err,shot:async f=>{await pg.waitForTimeout(150);await pg.screenshot({path:`${SH}/${f}.png`})},full:async f=>{await pg.waitForTimeout(150);await pg.screenshot({path:`${SH}/${f}.png`,fullPage:true})},act:async(k,i=0)=>{await pg.locator(`[data-act="${k}"]`).nth(i).click()},
 over:async w=>{const x=await pg.evaluate(()=>[document.documentElement.scrollWidth,[...document.querySelectorAll('button,p,h1,h2,span')].filter(e=>e.getBoundingClientRect().right>361||e.getBoundingClientRect().left<-1).slice(0,3).map(e=>e.className+':'+e.textContent.slice(0,30))]);if(x[0]>360||x[1].length)console.log('OVERFLOW',w,JSON.stringify(x))},
 st:()=>pg.evaluate(()=>JSON.parse(localStorage.getItem('hifz.v1')))};return h};
exports.stop=async h=>{await h.br.close();srv.close()};
