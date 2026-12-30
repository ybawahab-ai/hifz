require('/root/quran/app/core.js');const fs=require('fs');const A=require('assert');
H.load(JSON.parse(fs.readFileSync('/root/quran/app/data/juz30.json')));
for(const z of [3,5,8]){const S=H.fresh();S.set.size=z;let n=0,mx=0;const l=[];while(true){const p=H.nextPortion(S,1);if(!p)break;n++;if(n<14||p.s==98||p.s==85)l.push(p.s+':'+p.a+'-'+p.b);mx=Math.max(mx,p.b-p.a+1);H.learned(S,p.s,p.a,p.b,1);}A.equal(H.count(S),564);const est=H.portionsLeft(Object.assign(H.fresh(),{set:S.set}));A(Math.abs(est-n)<=n*.15);console.log('size',z,'portions',n,'max ayat',mx,l.join(' '));}
// year simulation
for (const miss of [0,.1]){const S=H.fresh();let day=20000,max=0,fin=0,tot=0;H.markKnown(S,112,1,4,false,day);H.markKnown(S,78,1,40,true,day);
for(let i=0;i<300;i++,day++){const l=H.dueList(S,day);const ay=H.ayat(l);max=Math.max(max,ay);tot+=ay;let seed=i;l.forEach(it=>{const m=[];for(let a=it.a;a<=it.b;a++)if(Math.random()<miss/4)m.push(a);H.grade(S,it,m,day);});
const p=H.nextPortion(S,day);if(p)H.learned(S,p.s,p.a,p.b,day);else if(!fin)fin=i;
A.deepEqual(H.clean(JSON.parse(JSON.stringify(S))).ch.length,S.ch.length)}
console.log('miss',miss,'finish day',fin,'max review ayat/day',max,'avg',(tot/300).toFixed(1));}
// intervals
{const S=H.fresh();H.learned(S,108,1,3,100);const g=[];let d=100;for(let i=0;i<7;i++){d=S.ch[0].due;g.push(d-100);H.grade(S,H.dueList(S,d)[0],[],d);}console.log('due days',g);}
{const S=H.fresh();const s=H.markKnown(S,96,1,10,false,5);A.equal(s,10);H.forget(S,96,4,5);A.equal(H.count(S,96),8);console.log(S.ch.map(c=>[c.a,c.b]));}
let q=0,b=0;for(const g of H.groups())g.l.forEach((_,i)=>{const x=H.question(g,i,Math.random);x?q++:b++;if(x){A(x.opts.length>=2);A(new Set(x.opts).size==x.opts.length)}});console.log('groups',H.groups().length,'questions',q,'none',b);
H.groups().forEach(g=>console.log(g.p,JSON.stringify(g.l)));
