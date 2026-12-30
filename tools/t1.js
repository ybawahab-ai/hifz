const U=require('./t_ui.js');(async()=>{const h=await U.start();const{pg}=h;const ok=(c,m)=>console.log(c?'ok  ':'FAIL',m);
await h.full('01-setup');await h.over('setup');await h.act('su-next');await pg.locator('[data-s="112"]').click();await pg.locator('[data-s="113"]').click();await pg.locator('[data-s="113"]').click();await h.full('02-known');await h.over('known');await h.act('su-done');
let s=await h.st();ok(s.ch.length===2&&s.ch.find(c=>c.s==112).box===3&&s.ch.find(c=>c.s==113).box===0,'known marked');
await h.full('03-today');await h.over('today');
ok(await pg.getByText('An-Nas, whole surah').count()>0,'new portion An-Nas');
await pg.locator('[data-act="adj"][data-d="-1"]').click();await pg.locator('[data-act="adj"][data-d="-1"]').click();ok(await pg.getByText('An-Nas, ayat 1 to 4').count()>0,'smaller portion');
await h.act('learn');await h.full('04-listen');await h.over('listen');await h.act('listen');await pg.waitForTimeout(5500);await h.act('go');await pg.waitForTimeout(900);await h.shot('05-echo');
let guard=0;const seen={};while(guard++<120){if(await pg.locator('[data-act="fin"]').count())break;const t=await pg.locator('.bar b').textContent();
 if(t==='Repeat aloud'){if(!seen.e){seen.e=1;await pg.waitForSelector('text=Well done',{timeout:20000});await h.shot('06-echo-done')}await h.act('go');}
 else if(t==='From memory'){const lv=await pg.locator('.lv .on').count();if(!seen['h'+lv]){seen['h'+lv]=1;await h.shot('07-hide'+lv);await h.over('hide');if(lv==1){await pg.locator('.w.hid').first().click();}}await h.act('h-show');if(!seen.m&&lv===2){seen.m=1;await h.act('h-miss');continue}await h.act('h-ok');}
 else if(t==='Join them'){if(!seen.j){seen.j=1;await h.shot('08-join');await h.act('r-hint');}await h.act('r-all');if(!seen.j2){seen.j2=1;await h.shot('09-join-open')}await h.act('r-save');}
 else if(t==='The whole portion'){await h.act('r-all');if(!seen.f){seen.f=1;await pg.locator('.rl').nth(1).click();await h.shot('10-full-miss');}await h.act('r-save');}
 }
await h.full('11-done');s=await h.st();ok(s.ch.some(c=>c.s===114&&c.a===1&&c.b===4&&c.box===0),'learned saved, steps '+guard);await h.act('fin');ok(await pg.getByText('Done for tonight').count()>0,'done tonight');await h.full('12-today2');await h.over('t2');
s=await h.st();ok(s.cur===null,'session cleared');
// review of rusty
await h.act('rev');await h.shot('13-review');await h.act('r-hint');await h.act('r-hint');await h.shot('14-hint');await h.act('r-all');await pg.locator('.rl').nth(4).click();await h.act('r-save');s=await h.st();ok(s.ch.find(c=>c.s==113).box===0&&s.weak['113:1']&&s.weak['113:5'],'misses graded '+JSON.stringify(s.weak));
// leave mid repair and resume
await pg.goBack();await pg.waitForTimeout(200);ok(await pg.getByText('Pick up where you stopped').count()>0,'resume card');await pg.reload();await pg.waitForSelector('h1');ok(await pg.getByText('Pick up where you stopped').count()>0,'resume survives reload');await h.act('resume');guard=0;while(guard++<80&&!await pg.locator('[data-act="fin"]').count()){const t=await pg.locator('.bar b').textContent();if(t==='Repeat aloud')await h.act('go');else if(t==='From memory'){await h.act('h-show');await h.act('h-ok')}else{await h.act('r-all');await h.act('r-save')}}await h.shot('15-revdone');await h.act('fin');
for(const [k,n] of [['surahs','16-surahs'],['practice','17-practice'],['more','18-more']]){await pg.locator(`#nav [data-k="${k}"]`).click();await h.full(n);await h.over(k)}
await pg.locator('#nav [data-k="surahs"]').click();await pg.locator('.list [data-s="96"]').click();await h.act('sv-mark');await pg.selectOption('#kto','8');await pg.locator('[data-act="sv-know"]').first().click();await h.act('sv-a',2);await h.full('19-surah');await h.over('surah');s=await h.st();ok(s.ch.filter(c=>c.s==96).reduce((t,c)=>t+c.b-c.a+1,0)===8,'partial known');
await h.act('sv-next');await h.act('close');await pg.locator('#nav [data-k="today"]').click();ok(await pg.locator('.pt').first().textContent().then(t=>/Alaq, ayat 9/.test(t)),'learn this next continues from ayah 9');
await pg.locator('#nav [data-k="practice"]').click();await h.act('any');await h.shot('20-any');await h.act('r-all');await h.act('r-save');await h.act('close');
await h.act('sim');await h.shot('21-sim');await h.act('s-pick');await h.shot('22-sim2');await h.act('s-next');await h.act('close');await h.act('simlist');await h.shot('23-simlist');await h.over('simlist');await h.act('close');await h.act('weak');await h.shot('24-weak');await h.act('close');
s=await h.st();ok(s.cur===null,'weak drill leaves no session');
// next morning
await pg.locator('#nav [data-k="surahs"]').click();await pg.locator('.list [data-s="114"]').click();await h.act('sv-forget');await pg.locator('dialog .big').click();s=await h.st();ok(!s.ch.some(c=>c.s==114),'forget works');
console.log('errors',h.err);await U.stop(h)})().catch(e=>{console.error(e);process.exit(1)});
