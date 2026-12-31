// node sim.js [core path]: random users over 400 days, checked against rules written separately from the app
const path=process.argv[2]||'/root/quran/app/core.js';require(path);const fs=require('fs');H.load(JSON.parse(fs.readFileSync('/root/quran/app/data/juz30.json')));
let seed=1;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff,ri=n=>Math.floor(rnd()*n);const bad={};const fail=(k,x)=>{(bad[k]=bad[k]||[]).push(x)};
const key=c=>c.s+':'+c.a+'-'+c.b;const peaks=[];
for(let u=0;u<60;u++){seed=u*7919+13;let S=H.fresh();S.set.size=[3,5,8][u%3];S.set.order=u%2?'long':'short';let T=20000+u;const pMiss=[0,.02,.1,.3][u%4],pSkip=[0,.1,.4][u%3];let peak=0,pw=0;
 const known=u%5===0?H.all().map(x=>x.n).filter(()=>rnd()<.8):H.all().map(x=>x.n).filter(()=>rnd()<.15);known.forEach(s=>H.markKnown(S,s,1,rnd()<.7?H.len(s):1+ri(H.len(s)),rnd()<.3,T));
 for(let d=0;d<400;d++,T++){if(d>30&&d%97===0)T+=20;                     // a long break now and then
  if(rnd()<pSkip)continue;
  // reload every day, sometimes with an unfinished review saved
  let l=H.dueList(S,T);S.cur=null;
  for(const c of S.ch)if(c.due<=T&&!l.some(x=>x.ids.includes(c.id)))fail('due portion not shown',[u,d,key(c)]);
  const load=H.ayat(l);if(d>5&&pSkip===0&&d%97>5){if(load>peak)peak=load,pw=d}
  if(l.length>1&&rnd()<.3){S.cur={kind:'rev',s:l[0].s,a:l[0].a,b:l[0].b,i:0,steps:l.map(it=>({t:'recite',it})).concat({t:'done'})};}
  const n0=H.count(S),before=S.ch.map(key).sort().join();S=H.clean(JSON.parse(JSON.stringify(S)));if(H.count(S)!==n0||S.ch.map(key).sort().join()!==before)fail('reload loses ayat',[u,d]);
  if(S.cur){l=S.cur.steps.filter(x=>x.it).map(x=>x.it)}
  for(const it of l){const own=S.ch.filter(c=>c.s===it.s&&c.a>=it.a&&c.b<=it.b).map(c=>({...c}));const m=[];for(let a=it.a;a<=it.b;a++)if(rnd()<pMiss)m.push(a);const oth=new Map(S.ch.filter(c=>!(c.s===it.s&&c.a>=it.a&&c.b<=it.b)).map(c=>[c.id,JSON.stringify(c)]));
   H.grade(S,it,m,T);for(const c of S.ch)if(oth.has(c.id)&&oth.get(c.id)!==JSON.stringify(c))fail('another portion was changed',[u,d,key(it),key(c)]);
   for(const o of own){const c=S.ch.find(x=>x.id===o.id),mm=m.filter(a=>a>=o.a&&a<=o.b);if(!c){fail('portion vanished',[u,d]);continue}
    if(c.n===o.n){fail('recited but not counted',[u,d,key(it),key(o)]);continue}
    if(mm.length){if(c.due!==T+1)fail('missed ayah not back tomorrow',[u,d,c.due-T])}
    else if(o.due<=T){const g=c.due-T;if(g<1||g>35)fail('interval out of range',[u,d,g]);if(o.src==='new'&&o.n===0&&g!==3)fail('after the first morning not 3 days',[u,d,g]);if(o.n>0&&g<[1,3,6,11,24,24][o.box]-(o.box?0:0))fail('interval shrank after a clean recitation',[u,d,g,o.box])}
    else if(c.due<o.due)fail('early recitation brought the date closer',[u,d]);}}
  if(H.dueList(S,T).length&&!S.cur)fail('still due after reciting all',[u,d,JSON.stringify(H.dueList(S,T)[0])]);
  S.cur=null;const p=H.nextPortion(S,T);if(p&&load<=45){const n=H.count(S);H.learned(S,p.s,p.a,p.b,T);if(H.count(S)!==n+p.b-p.a+1)fail('learned count',[u,d]);if(!S.ch.some(c=>c.s===p.s&&c.a===p.a&&c.due===T+1))fail('new portion not due next morning',[u,d])}
  if(rnd()<.03){const s=H.all()[ri(37)].n,a=1+ri(H.len(s)),b=a+ri(H.len(s)-a+1);const n=H.count(S);H.forget(S,s,a,b)}
  if(rnd()<.03){const s=H.all()[ri(37)].n;H.markKnown(S,s,1,H.len(s),rnd()<.5,T)}
  const seen={};S.ch.forEach(c=>{for(let i=c.a;i<=c.b;i++){const k=c.s+':'+i;if(seen[k])fail('ayah twice',k);seen[k]=1}});const ids=new Set(S.ch.map(c=>c.id));if(ids.size!==S.ch.length)fail('same id twice',[u,d]);
  for(const x of H.all())if(H.done(S,x.n)&&S.ch.filter(c=>c.s===x.n).length>1&&!S.whole[x.n])fail('no whole-surah recitation',[u,d,x.n]);
 }peaks.push([peak,pw,known.length,u%4]);}
for(const k in bad)console.log('PROBLEM',k,bad[k].length,JSON.stringify(bad[k].slice(0,3)));if(!Object.keys(bad).length)console.log('no problems');console.log('peak review ayat a day (no missed days):',peaks.filter(x=>x[0]).map(x=>x[0]+'@'+x[1]+(x[2]>20?'K':'')).join(' '));
// known all at once
for(const f of [false,true]){const S=H.fresh();H.all().forEach(x=>H.markKnown(S,x.n,1,H.len(x.n),f,100));const o=[];for(let t=100;t<190;t++){const l=H.dueList(S,t);o.push(H.ayat(l));l.forEach(i=>H.grade(S,i,[],t))}console.log('whole juz marked',f?'rusty':'well','ayat per day',o.join(' '))}
