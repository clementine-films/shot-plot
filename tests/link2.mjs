// links in, other people's plans, build, moving to a team, live share links
import {ctx,page,user,mail,ok,done} from './lib.mjs';import fs from 'fs';
const B='http://127.0.0.1:8010/',e=mail('own'),e2=mail('gaf'),e3=mail('view'),e4=mail('none'),out='/tmp/l2';fs.mkdirSync(out,{recursive:true});
const c=await ctx(),G=await page(c,B+'the-grove/','GROVE');const ev=(f,a)=>G.evaluate(f,a);
await G.waitForFunction(()=>window.CFAccount);await ev(async e=>{await CFAccount.create(e,'testtest1','Arsh Dhillon')},e);await G.reload();await G.waitForFunction(()=>window.GroveHome&&window.GroveShell);await G.w(2500);
await ev(()=>GroveHome.sample());await G.waitForFunction(()=>GroveShell.handle()&&document.querySelector('#gShell:not([hidden])'));await G.w(4000);await ev(()=>GroveShell.tool('seq','Shot List'));await G.w(1500);
const S=await page(c,B+'shot-plot/','SP');const sv=(f,a)=>S.evaluate(f,a);await S.waitForFunction(()=>!!ACCT_UID);await S.w(2500);
await sv(()=>{closeModal();newProject(false);P.title='Orchard Hours';changed()});await S.w(3000);const key=await sv(()=>projId),uid=await sv(()=>ACCT_UID);
// other people on the production
const cg=await ctx(),g=await page(cg,B+'shot-plot/','GAF');await user(g,e2);const u2=await g.evaluate(()=>ACCT_UID);const cv=await ctx(),v=await page(cv,B+'shot-plot/','VIEW');await user(v,e3);const u3=await v.evaluate(()=>ACCT_UID);const cn=await ctx(),n=await page(cn,B+'shot-plot/','NONE');await user(n,e4);const u4=await n.evaluate(()=>ACCT_UID);
const pid=await ev(async([k,u2,u3,u4])=>{const h=GroveBoard.handle(),u=CFAccount.user().uid;const st=Object.assign({},h.doc.settings||{},{sp:[{id:k,title:'Orchard Hours',team:false,by:u,at:Date.now()}]});h.doc.settings=st;await h.update({settings:st});await CFAccount.collection('shotplot-link').doc(k).set({grove:[h.id]});
  const m=(ed,a,name)=>({name,b:true,ed,a});await CFAccount.db().collection('productions').doc(h.id).update({memberIds:[u,u2,u3,u4],['members.'+u2]:m(['seq'],{seq:'e'},'Gaf Fer'),['members.'+u3]:m([],{seq:'v'},'Vi Ewer'),['members.'+u4]:m([],{seq:'n'},'No One')});return h.id},[key,u2,u3,u4]);
await sv(()=>gvOpened());await S.until(()=>linkOn()&&document.querySelector('#lkBar')&&!document.querySelector('#lkBar').hidden);
// Build for a Light ID that spans two scenes, before anything was sent
const bl=await ev(()=>{const L='A';const xs=Object.values(SEQ.shots);const by={};xs.filter(x=>x.light===L||x.sc==='14'&&x.sh==='A').forEach(x=>(by[x.sc]=by[x.sc]||[]).push({id:x.id,num:x.sc+x.sh}));xs.find(x=>x.sc==='14'&&x.sh==='A').light='A';render();return {L,scs:Object.keys(by).map(sc=>({sc,shots:by[sc]}))}});await G.w(3000);
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g,'-').replace(/\//g,'_');
const go=(p,q)=>p.goto(B+'shot-plot/?'+new URLSearchParams(Object.assign({grove:pid,plot:key},q)));
const T=await c.newPage();T.on('pageerror',x=>console.log('PE',String(x).slice(0,300)));
// flash check: nothing about signing in while it opens
const seen=[];await T.exposeFunction('__see',t=>seen.push(t));await T.addInitScript(()=>{const f=()=>{try{const b=document.querySelector('#bAcct'),w=document.querySelector('#welcome'),c=document.querySelector('#cover');if(!c&&(b&&!b.hidden&&/Sign in/.test(b.textContent)||w&&!w.hidden))window.__see('signin');if(!c&&document.querySelector('#saveStat')&&/Saved in this browser/i.test(document.querySelector('#saveStat').title))window.__see('browser')}catch(e){}requestAnimationFrame(f)};requestAnimationFrame(f)});
await go(T,{by:uid,build:enc({pid,L:'A',sc:'6',scs:bl.scs,rows:[{role:'Key',fix:['650 W']}]})});
T.until=S.until;const tu=async(f,a,ms)=>{const t=Date.now();while(Date.now()-t<(ms||30000)){try{if(await T.evaluate(f,a))return true}catch(x){}await T.waitForTimeout(200)}return false};
ok('Build opens and brings every scene on the Light ID',await tu(()=>P&&!document.querySelector('#cover')&&P.scenes.filter(s=>s.setups.some(u=>setupL(u)==='A')).length===2),await T.evaluate(()=>P.scenes.map(s=>[s.num,s.setups.map(u=>[u.name,u.shots.map(x=>x.num)])])));
ok('no made-up scene or shot',await T.evaluate(()=>!P.scenes.some(s=>s.num==='1')&&allShots().every(x=>x.sh.grove)));ok('built shots are linked: size, lens, cast came',await T.evaluate(()=>allShots().every(x=>x.sh.gvLens&&x.sh.desc)));
ok('never a flash of signing in',seen.length===0,[...new Set(seen)]);ok('Back To The Grove shows',await T.evaluate(()=>!document.querySelector('#bBack').hidden));await T.screenshot({path:out+'/build.png'});
// Build for a Light ID with no shots
await go(T,{by:uid,build:enc({pid,L:'Z',scs:[],none:1})});ok('empty Light ID: a setup, no second scene, no shot',await tu(()=>P&&!document.querySelector('#cover')&&setup().name==='Light ID Z'||setup().grove&&setup().grove.L==='Z'),await T.evaluate(()=>[setup().name,setup().grove,P.scenes.map(s=>s.num)]));/* the blank plan's own first scene goes a moment after the Light ID lands */ok('no 1A',await tu(()=>P.scenes.length===2&&!allShots().some(x=>/^1A/.test(x.sh.num))&&setup().shots.every(isPh),null,25000)&&await (async()=>{await T.waitForTimeout(1500);return T.evaluate(()=>P.scenes.length===2&&!allShots().some(x=>/^1A/.test(x.sh.num)))})());
await T.waitForTimeout(3500);
// a link to one shot, and "go" to a tab already open
const sid=await ev(()=>Object.values(SEQ.shots).find(x=>x.sc==='6'&&x.sh==='C').id);await go(T,{by:uid,shot:sid});ok('a link opens a shot',await tu(()=>shot().num==='6C'&&!document.querySelector('#cover')));
await sv(k=>{if(projId!==k)loadProject(k)},key);await S.until(()=>allShots().length>3);await T.close();
const went=await ev(([k,s,p])=>new Promise(r=>{const ch=new BroadcastChannel('cf-shotplot');const t=setTimeout(()=>r(false),4000);ch.onmessage=e=>{if(e.data.t==='went'&&e.data.key===k){clearTimeout(t);r(true)}};ch.postMessage({t:'go',key:k,grove:p,shot:s})}),[key,sid,pid]);ok('already open: it answers and goes there',went&&await S.until(()=>shot().num==='6C'));
// no su in the link → what was sent last
await G.bringToFront();await G.locator('.sqbar button',{hasText:'Send To Shot Plot'}).click();await G.w(400);await G.locator('.gs2p .go').click();await S.until(()=>allShots().some(x=>x.sh.num==='14E'));await S.w(3000);
await go(g,{by:uid});ok('a gaffer who can edit the Sequencer opens somebody else’s plan',await g.until(()=>OWN.id&&!OWN.wait&&P.title==='Orchard Hours'&&allShots().length>5&&!document.querySelector('#cover'),null,40000),await g.evaluate(()=>[OWN.id,P&&P.title,(document.querySelector('#toast')||{}).textContent]));
ok('on what was sent last',await g.evaluate(()=>scene().num!=='1'));ok('Share is not theirs, the title is read-only',await g.evaluate(()=>!mayShare()&&document.querySelector('#projTitle').readOnly));await g.screenshot({path:out+'/gaffer.png'});
await g.evaluate(()=>{snap();setup().items.push(newItem('k_arri650',2,2));changed()});ok('their light reaches the owner',await S.until(()=>P.scenes.some(s=>s.setups.some(u=>u.items.some(i=>i.t==='k_arri650'))),null,30000));
await sv(()=>{snap();shot().notes='from the owner';changed()});ok('and back',await g.until(()=>allShots().some(x=>x.sh.notes==='from the owner'),null,30000));
await g.reload();ok('a refresh opens it again',await g.until(()=>OWN.id&&!OWN.wait&&!OWN.mine&&P.title==='Orchard Hours'&&allShots().length>5&&!document.querySelector('#cover'),null,40000));
// viewer
await go(v,{by:uid});ok('someone who can see the Sequencer can look',await v.until(()=>OWN.id&&!OWN.wait&&allShots().length>5&&!document.querySelector('#cover'),null,40000));ok('but not change',await v.evaluate(()=>lookOnly()&&!SPCAN.comment&&linkOn()));await v.screenshot({path:out+'/viewer.png'});
await v.evaluate(()=>{setup().items.push(newItem('k_q24',9,9));changed()});await v.w(4000);ok('a viewer’s change is refused',await sv(()=>!P.scenes.some(s=>s.setups.some(u=>u.items.some(i=>i.x===9&&i.y===9)))));
await go(n,{by:uid});await n.w(6000);ok('someone without access can’t open it',await n.evaluate(()=>!guest()&&P.title!=='Orchard Hours'));ok('no cover left behind',await n.evaluate(()=>!document.querySelector('#cover')));
// comments
await g.evaluate(async()=>{await spComment({su:setup().id,x:'Is this the 650?',ab:{k:'setup'}})});ok('comments reach the owner',await S.until(()=>OWN.pc.length===1&&!document.querySelector('.rtab[data-t="comments"]')&&!!document.querySelector('#tree [data-pcopen]'),null,15000));
// two edits to one thing by two people
await g.evaluate(()=>onset(false));// on a phone the plan opens to the day, which only looks
await Promise.all([sv(()=>{const r=allShots().find(x=>x.sh.num==='6A');snap();r.sh.notes='owner says';changed()}),g.evaluate(()=>{const r=allShots().find(x=>x.sh.num==='6A');snap();r.sh.notes='gaffer says';changed()})]);await S.w(5000);
const cl=await Promise.all([S,g].map(p=>p.evaluate(()=>[allShots().find(x=>x.sh.num==='6A').sh.notes,CHGL.map(x=>x.t+'|'+x.m+'|'+x.g+'|'+x.gL)])));ok('both kept: one shows, the other waits in Changes',cl[0][0]===cl[1][0]&&cl[0][1].length+cl[1][1].length===1,cl);const lo=cl[0][1].length?S:g;
await lo.evaluate(()=>chgOpen(true));await lo.screenshot({path:out+'/clash.png'});await lo.locator('#chgPop button',{hasText:'Keep Mine'}).click();ok('Keep Mine puts it back for both',await S.until(()=>true)&&await (lo===S?g:S).until(w=>allShots().find(x=>x.sh.num==='6A').sh.notes!==w,cl[0][0],20000));
// live share link
await S.bringToFront();const link=await sv(()=>shNew({tool:'shotplot',project:projId,title:P.title,for:'Dana',by:'',expiresMs:0,off:false})),fz=await sv(()=>shNew({tool:'shotplot',project:projId,title:P.title,for:'Dana',by:'',expiresMs:0,off:false,fz:Date.now()}));
const cs=await ctx(),L1=await page(cs,B+'shot-plot/?share='+link,'SHARE'),L2=await page(cs,B+'shot-plot/?share='+fz,'FROZEN');ok('a link opens with no account',await L1.until(()=>P&&allShots().length>5));await L2.until(()=>P&&allShots().length>5);
await sv(()=>{snap();const r=allShots().find(x=>x.sh.num==='6B');r.sh.blocking='Moves on the last line';changed()});ok('the link follows the plan',await L1.until(()=>allShots().some(x=>x.sh.blocking==='Moves on the last line'),null,30000));ok('the frozen one doesn’t',await L2.evaluate(()=>!allShots().some(x=>x.sh.blocking)));await L1.screenshot({path:out+'/share.png'});
await sv(()=>openSharePlan());await S.w(1500);await S.screenshot({path:out+'/share-window.png'});ok('window: Live and Frozen with its date',await sv(()=>/Live/.test($('#shList').textContent)&&/Frozen [A-Z][a-z]+ \d+, 20\d\d/.test($('#shList').textContent)));await sv(()=>closeModal());
// unlink → alone again
await ev(async()=>{const h=GroveBoard.handle();const st=Object.assign({},h.doc.settings,{sp:[]});h.doc.settings=st;await h.update({settings:st})});ok('unlinked: works alone, names are setups',await S.until(()=>!planLinked()&&!linkOn(),null,20000));ok('the gaffer can’t go on',await g.until(()=>!guest(),null,20000),await g.evaluate(()=>[OWN.id]));
console.log(await sv(()=>JSON.stringify(P.scenes.map(s=>[s.num,s.setups.map(u=>u.name)]))));
await done();
