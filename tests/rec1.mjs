import {ctx,page,user,mail,ok,done,SP,OLD} from './lib.mjs';
const e=mail('rec');
// ---- a plan made on v19
const c0=await ctx(),o=await page(c0,OLD,'OLD');await user(o,e);await o.w(2500);
const key=await o.evaluate(()=>{closeModal();newProject(false);P.title='Old Plan';const su=setup();su.items.push(newItem('k_arri650',2,2));su.items.push(newItem('k_q24',-3,2));su.shots.push(mkShot('1B'));su.shots[0].desc='Hello';su.plan={img:'pkey1',x:0,y:0,w:10,h:10};IMG.pkey1='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';imgPut('pkey1',IMG.pkey1);changed();return projId});
ok('v19 saves it',await o.until(async k=>{const s=await CFAccount.collection('shotplot').doc(k).get();return s.exists&&!!s.data().json&&/k_q24/.test(s.data().json)},key));await o.w(500);await c0.close();
// ---- v20, another device
const cA=await ctx(),A=await page(cA,SP,'A');await user(A,e,false);await A.w(3000);
ok('plan listed',await A.evaluate(async k=>(await listProjects()).some(p=>p.id===k),key));
await A.evaluate(k=>{closeModal();loadProject(k)},key);ok('opens an old plan',await A.until(()=>P.title==='Old Plan'&&setup().items.length===2&&shot().desc==='Hello'));
await A.evaluate(()=>scheduleSave());ok('moves over to records on the first save',await A.until(async k=>{const r=CFAccount.collection('shotplot').doc(k),s=await r.get({source:'server'});return s.data().v===2&&!s.data().json&&(await r.collection('plot').get()).size>=7},key),await A.evaluate(async k=>{const s=await CFAccount.collection('shotplot').doc(k).get();return [Object.keys(s.data()),$('#saveStat').title,OWN.fresh,OWN.wait]},key));
ok('key is the same',await A.evaluate(k=>gvKey()===k&&projId===k,key));
ok('its images go with it',await A.until(async k=>(await CFAccount.collection('shotplot').doc(k).collection('img').doc('pkey1').get({source:'server'})).exists,key));
ok('saved to account',await A.until(()=>/Saved to your account/i.test($('#saveStat').title)));
// second device
const cB=await ctx(),B=await page(cB,SP,'B');await user(B,e,false);await B.w(2500);await B.evaluate(k=>{closeModal();loadProject(k)},key);ok('second device opens it',await B.until(()=>P.title==='Old Plan'&&setup().items.length===2));
// different records
await A.evaluate(()=>{snap();setup().items[0].x=7;changed()});ok('A moves a light → B sees it',await B.until(()=>setup().items[0].x===7));
await B.evaluate(()=>{snap();shot().desc='From B';changed()});ok('B types → A sees it',await A.until(()=>shot().desc==='From B'));
ok('A undo is still there',await A.evaluate(()=>undoStack.length===1));
await A.evaluate(()=>undo());ok('A undo takes back only A',await A.evaluate(()=>setup().items[0].x===2&&shot().desc==='From B'),await A.evaluate(()=>[setup().items[0].x,shot().desc,UPS,redoStack.map(e=>[e.n])]));ok('and B follows',await B.until(()=>setup().items[0].x===2&&shot().desc==='From B'));
await A.evaluate(()=>redo());ok('redo',await A.evaluate(()=>setup().items[0].x===7&&shot().desc==='From B'));await B.until(()=>setup().items[0].x===7);
// same record, different fields, same moment
await Promise.all([A.evaluate(()=>{snap();shot().desc='A desc';changed()}),B.evaluate(()=>{snap();shot().notes='B notes';changed()})]);
ok('same shot, two fields: both stay',await A.until(()=>shot().desc==='A desc'&&shot().notes==='B notes')&&await B.until(()=>shot().desc==='A desc'&&shot().notes==='B notes'));
// same field
await Promise.all([A.evaluate(()=>{snap();shot().desc='Mine A';changed()}),B.evaluate(()=>{snap();shot().desc='Mine B';changed()})]);await A.w(4000);
const st=await Promise.all([A,B].map(p=>p.evaluate(()=>[shot().desc,CLASH.map(x=>x.v)])));ok('same field: same version showing on both',st[0][0]===st[1][0],st);ok('the other one waits in Changes on the losing side',st[0][1].length+st[1][1].length===1,st);
// offline
await cA.setOffline(true);await A.evaluate(()=>{snap();setup().items.push(newItem('k_arrilite',5,5));changed()});await A.w(2500);ok('offline says so',await A.evaluate(()=>/Saved on this device/i.test($('#saveStat').title)),await A.evaluate(()=>$('#saveStat').title));
await B.evaluate(()=>{snap();setup().items[1].x=-9;setup().shots.push(mkShot('1C'));changed()});await B.w(3000);await cA.setOffline(false);
ok('back online: B gets A’s light',await B.until(()=>setup().items.length===3,null,40000));ok('and A gets B’s',await A.until(()=>setup().items.length===3&&setup().items.some(i=>i.x===-9)&&setup().shots.length===3,null,40000),await A.evaluate(()=>[setup().items.map(i=>i.x),setup().shots.length]));
ok('saved',await A.until(()=>/Saved to your account/i.test($('#saveStat').title),null,30000));
// offline, reload, back
await cA.setOffline(true);await A.evaluate(()=>{snap();setup().notes='offline note';changed()});await A.w(2000);
const c=await A.evaluate(()=>JSON.stringify([Object.keys(planGet(projId)),idxGet()[projId]]));await cA.setOffline(false);await A.reload();await A.waitForFunction(()=>window.P!==undefined||typeof P!=='undefined');
ok('reload keeps an offline change',await A.until(()=>setup().notes==='offline note'),c);ok('and it reaches the account',await B.until(()=>setup().notes==='offline note',null,40000));
// two tabs in one browser
const A2=await page(cA,SP,'A2');await A2.until(()=>P&&!!ACCT_UID&&OWN.id&&!OWN.wait);ok('second tab opens the same plan',await A2.evaluate(k=>projId===k,key));
await A.evaluate(()=>{snap();setup().items[0].x=11;changed()});ok('tab → tab',await A2.until(()=>setup().items[0].x===11));await A2.evaluate(()=>{snap();setup().items[1].y=12;changed()});ok('tab ← tab',await A.until(()=>setup().items[1].y===12&&setup().items[0].x===11));
// refused save
await A.evaluate(()=>{const d=CFAccount.db();window.__rt=d.runTransaction.bind(d);d.runTransaction=()=>Promise.reject({code:'permission-denied'});snap();setup().notes='refused';changed()});ok('a refused save: red Not Saved',await A.until(()=>$('#saveStat').title.trim()==='Not Saved'&&$('#saveStat').className==='bad'));await A.w(1500);ok('stays until it is through',await A.evaluate(()=>$('#saveStat').className==='bad'));
await A.evaluate(()=>{CFAccount.db().runTransaction=window.__rt;doSave()});ok('then saved',await A.until(()=>/Saved to your account/i.test($('#saveStat').title))&&await B.until(()=>setup().notes==='refused'));
// nothing written twice
const n=await A.evaluate(async()=>{const d=CFAccount.db();let n=0;const rt=d.runTransaction.bind(d);d.runTransaction=f=>{n++;return rt(f)};scheduleSave();await new Promise(r=>setTimeout(r,3000));d.runTransaction=rt;return n});ok('a save with nothing changed writes nothing',n===0,n);
// delete
await B.evaluate(async k=>{newProject(false);await new Promise(r=>setTimeout(r,2500));await planGone(k);planDrop(k)},key);ok('delete takes the records too',await B.evaluate(async k=>{const r=CFAccount.collection('shotplot').doc(k);return !(await r.get({source:'server'})).exists},key));
await done();
