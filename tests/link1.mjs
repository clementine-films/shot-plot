import {ctx,page,user,mail,ok,done} from './lib.mjs';import fs from 'fs';
const B='http://127.0.0.1:8010/',e=mail('own'),e2=mail('gaf'),out=process.argv[2]||'/tmp/l1';fs.mkdirSync(out,{recursive:true});
const c=await ctx(),G=await page(c,B+'the-grove/','GROVE');const ev=(f,a)=>G.evaluate(f,a);
await G.waitForFunction(()=>window.CFAccount);await ev(async e=>{await CFAccount.create(e,'testtest1','Arsh Dhillon')},e);await G.reload();await G.waitForFunction(()=>window.GroveHome&&window.GroveShell);await G.w(2500);
await ev(()=>GroveHome.sample());await G.waitForFunction(()=>GroveShell.handle()&&document.querySelector('#gShell:not([hidden])'));await G.w(4000);await ev(()=>GroveShell.tool('seq','Shot List'));await G.w(1500);
const S=await page(c,B+'shot-plot/','SP');const sv=(f,a)=>S.evaluate(f,a);const PH=+(process.env.W||1440)<1000;const L_=async()=>{if(!await sv(()=>UI.L))await S.locator('#bLeft').click();await S.w(250)},R_=async()=>{if(!await sv(()=>UI.R))await S.locator('#bRight').click();await S.w(250)},N_=async()=>{if(PH){await sv(()=>{UI.L=UI.R=false;applyUI()});await S.w(150)}};await S.waitForFunction(()=>!!ACCT_UID);await S.w(2500);
await sv(()=>{closeModal();newProject(false);P.title='Orchard Hours';changed()});await S.w(3000);const key=await sv(()=>projId);
ok('alone: no switch',await sv(()=>document.querySelector('#lkBar').hidden));await S.screenshot({path:out+'/alone.png'});
const pid=await ev(async k=>{const h=GroveBoard.handle(),u=CFAccount.user().uid;const st=Object.assign({},h.doc.settings||{},{sp:[{id:k,title:'Orchard Hours',team:false,by:u,at:Date.now()}]});h.doc.settings=st;await h.update({settings:st});await CFAccount.collection('shotplot-link').doc(k).set({grove:[h.id]});render();return h.id},key);
await sv(()=>gvOpened());ok('linked: the switch, the chip and Split View show',await S.until(()=>!document.querySelector('#lkBar').hidden&&linkOn()&&!document.querySelector('#bSplit').hidden));
ok('chip names the production',await sv(()=>document.querySelector('#gvChip').textContent.trim()),await sv(()=>document.querySelector('#gvChip').textContent));
await G.bringToFront();await G.locator('.sqbar button',{hasText:'Send To Shot Plot'}).click();await G.w(400);await G.locator('.gs2p .go').click();await S.bringToFront();
ok('shots arrive',await S.until(()=>allShots().length>5));await S.w(3000);
const st=await sv(()=>P.scenes.map(sc=>[sc.num,sceneHeading(sc),sc.setups.map(su=>[su.name,su.wait||0,su.shots.map(s=>s.num+(s.gvLens?'/'+s.gvLens:'')).join()])]));console.log(JSON.stringify(st));
ok('setups are Light IDs, nothing called No Light ID or Setup A',st.every(s=>s[2].every(u=>/^Light ID [A-Z]+$/.test(u[0])||u[1])));
await L_();for(const m of ['scene','setup','scene','setup']){await S.locator(`#bdSeg [data-bd="${m}"]`).click();await S.w(200);ok('Breakdown '+m,await sv(m=>m==='scene'?document.querySelectorAll('.bsRow').length>0:document.querySelectorAll('.suRow').length>0&&!document.querySelector('.bsRow'),m));if(m==='scene')await S.screenshot({path:out+'/by-scene.png'})}
await S.locator('#tree .shotChip').first().click();await S.w(300);await N_();await R_();await S.locator('.rtab[data-t=shot]').click();await S.w(300);await S.screenshot({path:out+'/linked.png'});
ok('shot tab: size, description, cast are read there',await sv(()=>[...document.querySelectorAll('#panel .ro')].map(x=>x.textContent)),0);
ok('no days, no estimate, no scene button',await sv(()=>!/Shooting day|Lighting Time|Crew pace/i.test(document.querySelector('#panel').textContent)&&document.querySelector('#openDays').hidden&&document.querySelector('#addScene').hidden));
// draw: lights keep numbers
await sv(()=>{snap();const su=setup();su.items.push(newItem('k_arri650',3,2,{role:'Key'}),newItem('k_q24',-3,2,{role:'Fill'}),newItem('pr_table',0,1),newItem('sun',0,-8));shot().items.push(newItem('camera',0,8,{r:-90,cam:'A',scope:'shot'}));changed()});
ok('unit numbers U1 U2 P1, sun none',await sv(()=>JSON.stringify(setup().items.map(unitNo)))==='["U1","U2","P1",""]',await sv(()=>setup().items.map(unitNo)));
await sv(()=>{snap();setup().items.splice(0,1);setup().items.push(newItem('k_q24',5,5));changed()});ok('deleting one never renumbers another',await sv(()=>JSON.stringify(setup().items.map(unitNo)))==='["U2","P1","","U3"]',await sv(()=>setup().items.map(unitNo)));
ok('camera took the lens that came',await sv(()=>[gsLensTxt(gsCam(shot())),shot().gv.lens.g]),0);
await S.locator('.rtab[data-t=shot]').click();
await R_();const t0=await sv(()=>isTurn(setup()));await S.locator('[data-lkturn]').click();ok('Turnaround sets The Grove’s mark',await S.until(t=>!!Object.values(GS.rec)[0].lid.A.tn===!t&&setup().gtn===(t?0:1),t0,25000),await sv(()=>[isTurn(setup()),setup().gtn]));await S.locator('[data-lkturn]').click();ok('and back',await S.until(t=>!!Object.values(GS.rec)[0].lid.A.tn===t,t0,25000));
console.log('lid',await sv(()=>JSON.stringify(Object.values(GS.rec)[0].lid)));
ok('picture sent, time in the chip',await S.until(()=>{const ix=Object.values(GV.idx)[0];return ix&&ix.scenes.some(s=>s.setups.some(u=>u.at))},null,30000));
await N_();for(let i=0;i<2;i++){await S.locator('#gvChip').click();await S.w(300);ok('chip opens '+i,await sv(()=>!document.querySelector('#gvPop').hidden&&/[AP]M/.test(document.querySelector('#gvPop').textContent)));if(!i)await S.screenshot({path:out+'/chip.png'});await S.keyboard.press('Escape');ok('Esc folds it '+i,await sv(()=>document.querySelector('#gvPop').hidden))}
// split view
for(let i=0;i<2;i++){await S.locator('#bSplit').click();ok('Split View opens '+i,await S.until(()=>SPLIT.ready,null,40000),0);await S.w(1500);if(!i){await S.screenshot({path:out+'/split.png'});}
  const F=S.frames().find(f=>/alone=1/.test(f.url()));ok('The Grove has the Light ID picked',!!(await F.evaluate(()=>!!document.querySelector('.gv-pick')).catch(()=>false)));
  await S.locator('#splSeg button',{hasText:'Day Shooting Order'}).click();await S.w(1500);if(!i)await S.screenshot({path:out+'/split-day.png'});await S.locator('#splSeg button',{hasText:'Lighting Plan'}).click();await S.w(1200);
  if(!i){const L=await F.evaluate(()=>{const c=[...document.querySelectorAll('#main [data-cm^="light:"]')].map(x=>x.dataset.cm.slice(6));return c});const other=L.find(x=>x!=='A')||L[0];await F.locator(`#main [data-cm="light:${other}"]`).first().click();await S.w(500);ok('pick there → shown here',await sv(L=>setup().name==='Light ID '+L,other),[L,other,await sv(()=>setup().name)]);}
  await S.locator('#splX').click();await S.w(400);ok('closes '+i,await sv(()=>document.querySelector('#split').hidden))}
await R_();await S.locator('.rtab[data-t=shot]').click();
for(let i=0;i<3;i++){await S.locator('#lkSeg [data-lk="0"]').click();await S.w(250);ok('Standalone '+i,await sv(()=>!linkOn()&&!document.querySelector('#openDays').hidden&&!!document.querySelector('#panel [data-k="loc"]')));if(!i)await S.screenshot({path:out+'/standalone.png'});await S.locator('#lkSeg [data-lk="1"]').click();await S.w(250);ok('Linked '+i,await sv(()=>linkOn()&&document.querySelector('#openDays').hidden))}
ok('nothing changed by switching',await sv(()=>GS.conf.length===0),await sv(()=>GS.conf));
// standalone edits come back as Changes
await S.locator('#lkSeg [data-lk="0"]').click();await sv(()=>{snap();shot().desc='Typed alone';changed()});await S.locator('#lkSeg [data-lk="1"]').click();ok('back on Linked: what differs waits in Changes',await S.until(()=>!document.querySelector('#chgChip').hidden));
for(let i=0;i<2;i++){await S.locator('#chgChip').click();await S.w(250);ok('Changes opens '+i,await sv(()=>!document.querySelector('#chgPop').hidden));if(!i)await S.screenshot({path:out+'/changes.png'});await S.keyboard.press('Escape');ok('Esc folds it to the chip '+i,await sv(()=>document.querySelector('#chgPop').hidden&&!document.querySelector('#chgChip').hidden))}
await S.locator('#chgChip').click();await S.locator('#chgPop button.p').first().click();await S.w(400);ok('Use The Grove’s',await sv(()=>shot().desc!=='Typed alone'&&document.querySelector('#chgChip').hidden));
// move a shot to another Light ID here
const mv=await sv(()=>{const sc=P.scenes.find(s=>s.setups.filter(u=>setupL(u)).length>1);const su=sc.setups.find(u=>setupL(u)&&u.shots.length>1)||sc.setups[0];const to=sc.setups.find(u=>u!==su&&setupL(u));V.sceneId=sc.id;V.setupId=su.id;V.shotId=su.shots[1]?su.shots[1].id:su.shots[0].id;V.rightTab='shot';fixView();changed(true,true);return {id:shot().grove.id,to:to.id,L:setupL(to),num:shot().num}});
await R_();await S.locator('[data-mvsu]').selectOption(mv.to);ok('its setup changes at once',await sv(m=>setup().id===m.to,mv));await S.w(1000);
console.log('GROVE',await ev(m=>{const x=SEQ.shots[m.id];return JSON.stringify([x.light,x.spi,x.spd,GroveSPI.cards?String(GroveSPI.cards()).length:0,(SEQ.spl||{}),GroveSPI.pending&&JSON.stringify(GroveSPI.pending()).slice(0,300)])},mv));ok('The Grove: Light ID changed, or waits for Accept when it is in a shooting order',await G.until(m=>{const x=SEQ.shots[m.id];return x.light===m.L||GroveSPI.pending().some(p=>p.mv&&p.mv.x.id===m.id&&p.mv.to===m.L)},mv,20000),mv);
// a shot made here
const n=await sv(()=>{const b=document.querySelector('[data-addshot]');b.click();return shot().num+'|'+shot().id});await sv(()=>{shot().desc='Made here';changed()});ok('a shot made here is Suggested',await sv(()=>/Suggested/.test(document.querySelector('#panel').textContent)),n);
await S.w(6000);await G.bringToFront();await ev(()=>GroveShell.tool('seq','Shot List'));await G.w(1500);ok('it is in The Grove’s Suggested',await G.until(()=>GroveSPI.suggested().some(x=>x.s.d==='Made here'),null,15000));await G.screenshot({path:out+'/suggested.png'});
await done();
