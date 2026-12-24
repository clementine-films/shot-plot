// SD6: live share links are kept current by anyone who may edit the plan, with the Owner's window closed. SD5: what Import From Script Desk says
import {ctx,page,user,mail,ok,done} from './lib.mjs';import fs from 'fs';
const B='http://127.0.0.1:8010/',e=mail('own'),e2=mail('gaf'),e3=mail('view'),e4=mail('gaf2'),out='/tmp/sd6';fs.mkdirSync(out,{recursive:true});
const T=Date.now().toString(36),DAY=864e5;
const open=async(id)=>{const x=await page(await ctx(),B+'shot-plot/?share='+id,'SHARE');await x.until(()=>P&&allShots().length);return x};
// the four kinds of link, made by the Owner's own window
const make=S=>S.evaluate(async D=>{const m=o=>Object.assign({tool:'shotplot',project:projId,title:P.title,for:'Dana',by:'',expiresMs:0,off:false},o);const r={on:await shNew(m({})),fz:await shNew(m({fz:Date.now()})),off:await shNew(m({})),ex:await shNew(m({}))};
  await shCol().doc(r.off).update({off:true});await shCol().doc(r.ex).update({expiresMs:Date.now()-D});await shLoad(true);return r},DAY);
const raw=(p,l)=>p.evaluate(async l=>{const o={};for(const k in l)if(k!=='was')o[k]=(await shCol().doc(l[k]).get().then(d=>d.exists?[d.data().h,d.data().rev,!!d.data().off]:null).catch(e=>'refused'));return o},l);
async function rest(own,ed,ed2,vw,l,name,before){// own: a window signed in as the Owner that has nothing open but the account
  const L=await open(l.on);
  await ed.evaluate(()=>{snap();allShots()[0].sh.blocking='Editor was here';changed()});
  ok(name+': an editor’s change reaches the open link, Owner signed out',await L.until(()=>allShots()[0].sh.blocking==='Editor was here',null,40000),await ed.evaluate(()=>[P.shl,SHL.ed,[...SHNO],dirty,saving,SHL.sent,SHL.busy,linkOn(),SPCAN,recBusy(),!!rec(),untouchedDemo(projId)]));
  const a=await before();await vw.evaluate(()=>{allShots()[0].sh.blocking='Viewer was here';SHL.ed=1;changed();shareSoon(10)});await vw.w(6000);
  ok(name+': a Viewer’s change doesn’t',await L.evaluate(()=>allShots()[0].sh.blocking==='Editor was here'));
  // two at once, on different things and in the same moment
  await Promise.all([ed.evaluate(()=>{snap();allShots()[0].sh.notes='one';changed()}),ed2.evaluate(()=>{snap();allShots()[1].sh.notes='two';changed()})]);
  ok(name+': two editors at once, both in the link',await L.until(()=>allShots()[0].sh.notes==='one'&&allShots()[1].sh.notes==='two',null,60000),await L.evaluate(()=>allShots().slice(0,2).map(x=>x.sh.notes)));await ed.w(6000);
  ok(name+': and it stays that way',await L.evaluate(()=>allShots()[0].sh.notes==='one'&&allShots()[1].sh.notes==='two'));
  const b=await before();for(const k of ['fz','off','ex'])ok(name+': the '+({fz:'frozen',off:'turned off',ex:'expired'})[k]+' link is as it was',!!a[k]&&JSON.stringify(a[k])===JSON.stringify(l.was[k])&&JSON.stringify(b[k])===JSON.stringify(l.was[k]),[l.was[k],b[k]]);
  ok(name+': an open link never shows the ids',await L.evaluate(()=>!('shl' in P)&&!JSON.stringify(P).includes('"shl"')));return L}
/* ---------------- a plan of one's own, on a production ---------------- */
const c=await ctx(),G=await page(c,B+'the-grove/','GROVE');const ev=(f,a)=>G.evaluate(f,a);
await G.waitForFunction(()=>window.CFAccount);await ev(async e=>{await CFAccount.create(e,'testtest1','Arsh Dhillon')},e);await G.reload();await G.waitForFunction(()=>window.GroveHome&&window.GroveShell);await G.w(2500);
await ev(()=>GroveHome.sample());await G.waitForFunction(()=>GroveShell.handle()&&document.querySelector('#gShell:not([hidden])'));await G.w(4000);await ev(()=>GroveShell.tool('seq','Shot List'));await G.w(1500);
const S=await page(c,B+'shot-plot/','SP');const sv=(f,a)=>S.evaluate(f,a);await S.waitForFunction(()=>!!ACCT_UID);await S.w(2500);
await sv(()=>{closeModal();newProject(false);P.title='Orchard Hours';changed()});await S.w(3000);const key=await sv(()=>projId),uid=await sv(()=>ACCT_UID);
const mk=async(m,n)=>{const p=await page(await ctx(),B+'shot-plot/',n);await user(p,m);return [p,await p.evaluate(()=>ACCT_UID)]};
const [g,u2]=await mk(e2,'GAF'),[v,u3]=await mk(e3,'VIEW'),[g2,u4]=await mk(e4,'GAF2');
const pid=await ev(async([k,u2,u3,u4])=>{const h=GroveBoard.handle(),u=CFAccount.user().uid;const st=Object.assign({},h.doc.settings||{},{sp:[{id:k,title:'Orchard Hours',team:false,by:u,at:Date.now()}]});h.doc.settings=st;await h.update({settings:st});await CFAccount.collection('shotplot-link').doc(k).set({grove:[h.id]});
  const m=(ed,a,name)=>({name,b:true,ed,a});await CFAccount.db().collection('productions').doc(h.id).update({memberIds:[u,u2,u3,u4],['members.'+u2]:m(['seq'],{seq:'e'},'Gaf Fer'),['members.'+u3]:m([],{seq:'v'},'Vi Ewer'),['members.'+u4]:m(['seq'],{seq:'e'},'Best Boy')});return h.id},[key,u2,u3,u4]);
await sv(()=>gvOpened());await S.until(()=>linkOn());await G.bringToFront();await G.locator('.sqbar button',{hasText:'Send To Shot Plot'}).click();await G.w(400);await G.locator('.gs2p .go').click();ok('the shots came in',await S.until(()=>allShots().length>5));await S.w(3000);
const l1=await make(S);ok('the plan keeps the id of the live link, and only that one',await S.until(id=>JSON.stringify(P.shl)===JSON.stringify([id]),l1.on),await sv(()=>P.shl));
await S.w(4000);await sv(()=>{shareSoon(10)});await S.w(5000);l1.was=await raw(S,l1);
ok('making, freezing, turning on and off, deleting keep the list right',await sv(async()=>{const has=id=>(P.shl||[]).includes(id),R=[];const m={tool:'shotplot',project:projId,title:P.title,for:'x',by:'',expiresMs:0,off:false};openSharePlan();const w=ms=>new Promise(r=>setTimeout(r,ms)),go=async(s)=>{for(let i=0;i<40&&!document.querySelector(s);i++)await w(150);document.querySelector(s).click();await w(1800)};navigator.clipboard.writeText=async()=>{};
  await go('#shGo');const id=SHL.list[0].id;R.push(has(id));await go(`[data-shoff="${id}"]`);R.push(!has(id));await go(`[data-shon="${id}"]`);R.push(has(id));document.querySelector(`[data-shdel="${id}"]`).click();await go(`[data-shdel="${id}"]`);await w(1500);R.push(!has(id));await go('#shFz');const f=SHL.list[0];R.push(!!f.fz&&!has(f.id));await shCol().doc(f.id).delete();closeModal();return R.every(Boolean)||R}));
const down=(p,f)=>p.evaluate(async f=>{let txt='';const _b=Blob;window.Blob=function(a,o){if(typeof a[0]==='string')txt+=a[0];return new _b(a,o)};try{await eval(f)}finally{window.Blob=_b}return txt},f);
const bk=await down(S,'saveBackup()');ok('a backup has the plan and not the ids',bk.includes('Orchard Hours')&&!bk.includes('"shl"')&&!bk.includes(l1.on),bk.length);
ok('what a link, a duplicate and a file carry has no ids',await sv(()=>!JSON.stringify(planShown()).includes('"shl"')&&!JSON.stringify(gvStrip(JSON.parse(JSON.stringify(P)))).includes('"shl"')));
ok('Undo leaves them alone',await sv(()=>{const w=JSON.stringify(P.shl);snap();P.title='Q';changed();undo();return P.title==='Orchard Hours'&&JSON.stringify(P.shl)===w}));await S.w(3500);
const before=()=>raw(O,l1);
for(const p of [g,g2,v])await p.goto(B+'shot-plot/?'+new URLSearchParams({grove:pid,plot:key,by:uid}));for(const p of [g,g2,v])ok('opens for them',await p.until(()=>OWN.id&&!OWN.wait&&P.title==='Orchard Hours'&&allShots().length>5&&!document.querySelector('#cover'),null,40000));
await S.close();await G.close();
// a window that only reads what the links hold, signed in as the Owner, with no plan open in it
const O=await page(await ctx(),B+'the-grove/','READ');await O.waitForFunction(()=>window.CFAccount);await O.evaluate(e=>CFAccount.signIn(e,'testtest1'),e);await O.evaluate(()=>{window.shCol=()=>CFAccount.db().collection('shares')});
const L1=await rest(null,g,g2,v,l1,'own plan',before);
ok('Share stays the Owner’s',await g.evaluate(()=>!mayShare())&&await g.evaluate(async id=>shCol().doc(id).update({off:true}).then(()=>false,()=>true),l1.on));
// the on-set view of a linked plan, on a phone: The Grove's days and order, Light ID names, Lit reaches the others
{await g.evaluate(()=>{snap();allShots()[0].su.items.push(newItem('k_arri650',2,2));changed()});await g.w(4000);const c5=await ctx({W:390,H:844}),h=await page(c5,B+'shot-plot/','PHONE');await user(h,e2,false);await h.goto(B+'shot-plot/?'+new URLSearchParams({grove:pid,plot:key,by:uid}));await h.until(()=>OWN.id&&!OWN.wait&&allShots().length>5&&!document.querySelector('#cover')&&Object.keys(GS.rec).length,null,40000);await h.w(2500);
 const r=await h.evaluate(()=>{const on=ONSET.on;if(!on)onset(true);const D=osDays();ONSET.day=(D.find(d=>osList(d.k).length>1)||D[0]||{}).k;osGo(0);const L=osList(ONSET.day),o=x=>{const g=x.sh[0].grove;return +(GS.rec[g.pid].shots[g.id].on.find(q=>String(q.d)===ONSET.day).o)};return {on,days:D.map(d=>d.l),n:L.length,sorted:L.every((x,i)=>!i||o(L[i-1])<=o(x)),head:document.querySelector('#osFoot').innerText,day:ONSET.day}});
 ok('phone, linked: opens to a day of The Grove’s, in its order, setups as Light ID',r.on&&r.days.length>0&&r.days.every(x=>/^Day /.test(x))&&r.n>0&&r.sorted&&/Light ID/.test(r.head),r);await h.screenshot({path:out+'/onset.png'});
 await h.locator('#osLit').tap();const want=await h.evaluate(()=>[setup().id,ONSET.day]);ok('Lit reaches everyone else',await g.until(([s,d])=>P.scenes.some(x=>x.setups.some(u=>u.id===s&&(u.lit||{})[d])),want,30000));await h.reload();ok('and is there after a refresh',await h.until(([s,d])=>P.scenes.some(x=>x.setups.some(u=>u.id===s&&(u.lit||{})[d])),want,40000));await h.close();}
// Standalone: this person's changes to the plan save, and nothing of theirs is sent to a link
{const w=await raw(O,l1);await g2.goto('about:blank');/* the other editor's window would bring the link up to date by itself */const can=await g.evaluate(()=>{setAlone(true);snap();allShots()[0].sh.notes='alone';changed();return !linkOn()});await g.w(8000);const x=await raw(O,l1);ok('Standalone sends nothing',can&&JSON.stringify(w.on)===JSON.stringify(x.on),[w.on,x.on]);await g.evaluate(()=>setAlone(false));}
// an editor who sees less never puts less in: The Grove's words were in the link, this window can't open them
{const has=await g.evaluate(()=>P.scenes.some(s=>s.script)||planShown().scenes.some(s=>s.script));const w=await raw(O,l1);
 const r=await g.evaluate(async id=>{const s=await shCol().doc(id).get();const o=planShown,x=Object.assign({id},s.data());const full=await shLess(x);planShown=function(){const p=o.apply(this,arguments);p.scenes.forEach(s=>{delete s.script;s.setups.forEach(u=>u.shots.forEach(h=>{h.cover=[]}))});return p};const less=await shLess(x);planShown=o;return [full,less]},l1.on);
 ok('someone who sees less never replaces it with less',r[0]===false&&(r[1]===true||!has),[r,has]);}
// a link the Owner deleted: refused once, not tried again
{await O.evaluate(async id=>{await shCol().doc(id).update({off:true})},l1.on);const w=await raw(O,l1);await g.evaluate(()=>{snap();allShots()[0].sh.notes='after off';changed()});await g.w(8000);const n1=await g.evaluate(()=>[...SHNO].length);const x=await raw(O,l1);ok('turned off meanwhile: left as it is, and not tried again',n1===1&&JSON.stringify(w)===JSON.stringify(x),[n1,w,x]);
 await O.evaluate(async id=>{await shCol().doc(id).update({off:false})},l1.on);}
/* ---------------- a team plan ---------------- */
const pj='pj'+T,A=await page(await ctx(),B+'shot-plot/','A');await user(A,e,false);await A.w(2500);
const link=JSON.stringify({kind:'scriptdesk-link',title:'Team Film',ids:['a1','a2'],shotLog:[],scenes:[{num:'1',i:0,ie:'INT',loc:'HALL',tod:'DAY',key:'k1',sid:'s1',setups:[{id:'a1',label:'1A',desc:'Wide'},{id:'a2',label:'1B',desc:'Close'}]}]});
await A.evaluate(async([pj,u,u2,u3,u4,j])=>{const d=CFAccount.db(),r=d.doc('projects/'+pj),m=(sp,n)=>({name:n,sd:sp==='o'?'o':'v',sp,sens:{}});await r.set({title:'Team Film',owners:[u],memberIds:[u],members:{[u]:m('o','Arsh Dhillon')},drafts:[{id:'d1'}],cur:'d1'});await r.update({memberIds:[u,u2,u3,u4],['members.'+u2]:m('e','Ed Itor'),['members.'+u3]:m('v','Vi Ewer'),['members.'+u4]:m('e','Ed Two')});await r.collection('drafts').doc('d1').set({title:'D1'});await r.collection('drafts').doc('d1').collection('body').doc('0').set({j:'x'});await r.collection('drafts').doc('d1').collection('lk').doc('link').set({j,at:1})},[pj,uid,u2,u3,u4,link]);
await A.evaluate(p=>{closeModal();return spOpen(p)},pj);ok('the team plan opens',await A.until(()=>P.title==='Team Film'&&allShots().length===2));await A.w(3000);
const l2=await make(A);ok('the team plan keeps the live link’s id',await A.until(id=>JSON.stringify(P.shl)===JSON.stringify([id]),l2.on));await A.w(8000);l2.was=await raw(A,l2);await A.w(1000);
for(const p of [g,g2,v]){await p.goto(B+'shot-plot/');await p.waitForFunction(()=>!!ACCT_UID);await p.w(2500);await p.evaluate(p=>{closeModal();return spOpen(p)},pj);ok('opens for them',await p.until(()=>P.title==='Team Film'&&allShots().length===2,null,40000));}
await A.close();await rest(null,g,g2,v,l2,'team plan',()=>raw(O,l2));
/* ---------------- SD5 ---------------- */
await g.evaluate(()=>{const c=CFAccount.collection('scriptdesk');const s=(id,t,at)=>c.doc('m_'+id).set({kind:'m',title:t,updated:at});return Promise.all([s('w1','Shared Film',4),s('w2','Grove Film',3),s('w3','Old Draft',2),s('w4','Never Opened',1),c.doc('l_w1').set({kind:'lm',n:1,scenes:3,shots:9}),c.doc('l_w2').set({kind:'lg',n:1,own:1,scenes:3,shots:9}),c.doc('l_w3').set({kind:'lg',n:1,own:0,scenes:3,shots:9})])});
await g.evaluate(()=>{closeModal();openSDImport()});await g.until(()=>/Never Opened/.test(document.querySelector('#sdAcct').textContent));await g.screenshot({path:out+'/sd5.png'});
const rows=await g.evaluate(()=>[...document.querySelectorAll('#sdAcct > *')].map(r=>r.innerText.replace(/\s+/g,' ')+'|'+(r.disabled||r.matches('[disabled],.off')||!!r.querySelector('[disabled]'))));console.log(rows);const row=t=>rows.find(r=>r.includes(t))||'';
ok('a shared script is offered',/3 Scenes · 9 Shots/.test(row('Shared Film')));ok('one that comes through The Grove says so',/Comes Through The Grove/.test(row('Grove Film'))&&!/Open It Once/.test(row('Grove Film')));ok('an older draft says so, and isn’t offered',/Replaced By A Newer Draft/.test(row('Old Draft'))&&!/Scenes/.test(row('Old Draft'))&&/true$/.test(row('Old Draft')));ok('one never opened still says to open it',/Open It Once In Script Desk/.test(row('Never Opened')));
ok('the command has its one name',await g.evaluate(()=>/Print & Export › Send To Shot Plot/.test(document.querySelector('#modalBox').textContent)&&!/the Shot Plot|More →/.test([...document.scripts].map(x=>x.textContent).join('').replace(/^\s*\/\/.*$/gm,''))));
await done();
