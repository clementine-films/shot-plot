// Step 5, Location, a plan used alone: heights, fit, fixed things, rooms turning, walls and windows drawn, kits, stairs, crew space, footprints, safety walk, continuity, cheats, pins, print. W=1440, 1280 or 390
import {ctx,page,ok,done} from './lib.mjs';import fs from 'fs';
const W=+(process.env.W||1440),PH=W<700,out='/tmp/loc'+W;fs.mkdirSync(out,{recursive:true});const c=await ctx(),S=await page(c,'http://127.0.0.1:8002/');await S.w(1200);const ev=(f,a)=>S.evaluate(f,a);
const shot=n=>S.screenshot({path:`${out}/${n}.png`});
const sample=await ev(()=>P.lay);
await ev(()=>{lsSet('lplot.welcomed',1);hideWelcome()});
/* real rendering is held while a panel field has focus, so leave the field first */
const R=async(id,tab)=>{await ev(([id,t])=>{if(document.activeElement)document.activeElement.blur();V.sel=id;V.multi=[];V.rightTab=t||'item';UI.R=true;if(innerWidth<700)UI.L=false;applyUI();renderPanel();renderQuick();renderCanvas();},[id,tab]);await S.w(120)};
const shutR=()=>ev(()=>{if(innerWidth<1300){UI.R=false;applyUI()}V.sel=null;V.multi=[];renderCanvas();renderPanel();renderQuick()});
const type=async(q,v)=>{await S.locator(q).first().fill(v);await S.keyboard.press('Tab');await S.w(150)};
const xy=(x,y)=>ev(([x,y])=>{const r=cv.getBoundingClientRect();return [r.left+(x-V.vx)*V.zoom,r.top+(y-V.vy)*V.zoom]},[x,y]);
const at=async(x,y,o)=>{const p=await xy(x,y);await S.mouse.click(p[0],p[1],o)};
const drag=async(a,b)=>{const p=await xy(...a),q=await xy(...b);await S.mouse.move(...p);await S.mouse.down();await S.mouse.move((p[0]+q[0])/2,(p[1]+q[1])/2,{steps:4});await S.mouse.move(...q,{steps:4});await S.mouse.up();await S.w(200)};
const room=()=>ev(()=>{newProject(false);const s=P.scenes[0],u=s.setups[0],h=u.shots[0],T=(x,y)=>({x,y}),W=(a,b,l)=>({id:rid(),t:'line',kind:'wall',pts:[a,b],label:l||''});s.ie='INT.';s.loc='KITCHEN';s.tod='DAY';
  u.items=[W(T(0,0),T(20,0),'Counter'),W(T(20,0),T(20,14)),W(T(20,14),T(0,14),'Hall Wall'),W(T(0,14),T(0,0)),Object.assign(newItem('window',6,0),{id:'WN',w:4}),Object.assign(newItem('door',14,14),{id:'D1',w:2.5,r:180}),
   Object.assign(newItem('k_arri650',4,9),{id:'L1',r:-20,height:9,mount:'C-stand'}),Object.assign(newItem('table',10,6),{id:'TB',w:5,h:3,label:'Table'})];
  h.items=[Object.assign(newItem('camera',16,9),{id:'C1',r:200,height:4.5,lensId:'zf35',lens:35}),Object.assign(newItem('actor',8.5,6),{id:'A1',label:'JONAH',r:0,color:'#7aa7ff'})];h.size='MS';V.setupId=u.id;V.shotId=h.id;V.sel=null;OSB=projId;if(ONSET.on)onset(false);fixView();changed(true);if(innerWidth<700){UI.L=UI.R=false;applyUI()}fit();});
/* ---- switches ---- */
await room();
ok('new project: footprints, safety, photos on; crew space and continuity off',await ev(()=>PL_LAY.foot&&PL_LAY.safe&&PL_LAY.pins&&!PL_LAY.crew&&!PL_LAY.cont));
ok('a plan saved before this build: all five off',await ev(()=>{const j=JSON.parse(JSON.stringify(P));j.lay={inshot:1,room:1};const k=P;P=j;const r=['foot','crew','safe','cont','pins'].every(q=>!PL_LAY[q]);delete j.lay;const r2=['foot','crew','safe','cont','pins'].every(q=>!PL_LAY[q]);P=k;return r&&r2}));
/* ---- R3 ---- */
ok('R3 nothing typed, nothing flagged',await ev(()=>!placeWarns(activeItems()).length&&frameCeil()===null&&!(P.rooms||[]).length));
await R(await ev(()=>activeItems().find(isWall).id));
await type('#panel [data-rmk="ch"]',"8' 6\"");
ok('R3 CEILING typed on a wall: the room holds it',await ev(()=>P.rooms.length===1&&P.rooms[0].ch===8.5&&$('#panel [data-rmk="ch"]').value==='8′ 6″'),await ev(()=>P.rooms));
ok('R3 light at 9 ft in an 8′ 6″ room warns',await ev(()=>{const w=placeWarns(activeItems());return w.length===1&&/U1 Hits The Ceiling · 8′ 6″/.test(w[0].t)&&!!cv.querySelector('[data-warn5]')}));
await type('#panel [data-rmk="ch"]','nonsense');ok('R3 nonsense is put back',await ev(()=>P.rooms[0].ch===8.5&&$('#panel [data-rmk="ch"]').value==='8′ 6″'));
ok('R3 shows and types with nothing selected too',await (async()=>{await R(null);await type('#panel [data-rmk="ch"]','9');const a=await ev(()=>P.rooms[0].ch);await type('#panel [data-rmk="ch"]','8.5');return a===9&&await ev(()=>P.rooms[0].ch===8.5)})());
await ev(()=>{const b=Object.assign(newItem('cbeam',4,9),{id:'BM',w:12,h:.67});setup().items.push(b);findItem('L1').it.height=7.6;changed(true)});await R('BM');await type('#panel [data-uz]',"7'10\"");
ok('R3 under a 7′ 10″ beam: the light is caught by the beam',await ev(()=>/U1 Hits The Beam · 7′ 10″/.test((placeWarns(activeItems())[0]||{}).t||'')),await ev(()=>placeWarns(activeItems())));
await ev(()=>{const i=newItem('pr_pendant',12,9);i.id='PD';i.height=6;setup().items.push(i);findItem('L1').it.x=12.3;changed(true)});ok('R3 a pendant’s drop counts',await ev(()=>/Hits The Pendant/.test((placeWarns(activeItems())[0]||{}).t||'')),await ev(()=>placeWarns(activeItems())));
await ev(()=>{const L=findItem('L1').it;L.x=4;L.height=9;setup().items=setup().items.filter(i=>i.id!=='PD');changed(true)});
/* frames */
await ev(()=>frReady());
const fr=st=>ev(async st=>{frStyle(st);await frReady();const h=shot(),c=h.items[0];const r={};for(const ch of [8.5,16]){P.rooms[0].ch=ch;c.height=1;h.angle='Low';const o=shotFrames(P.scenes)[0];r[ch]=o.svg;}P.rooms[0].ch=8.5;c.height=4.5;h.angle='Eye level';return r[8.5]!==r[16]},st);
for(const st of ['drawn','3d'])ok('R3 low-angle frame follows the room’s ceiling, '+st,await fr(st));
ok('R3 the frame’s finish takes the typed height and type',await ev(()=>{P.rooms[0].ct='drop';RM_AT={items:activeItems(),cam:shot().items[0]};let f;try{f=finForMock(scene())}finally{RM_AT=null}delete P.rooms[0].ct;return f.F.ch===8.5&&f.F.ceil==='drop'}));
ok('R3 Overhead shot stays under the ceiling, both styles',await ev(async()=>{const h=shot(),c=h.items[0],a=h.items[1],k=h.angle;h.angle='Overhead';const v=shotView(h,c,a,'end',h.size,35,null,activeItems());P.rooms[0].ch=null;const w=shotView(h,c,a,'end',h.size,35,null,activeItems());P.rooms[0].ch=8.5;h.angle=k;return Math.abs(v.h-8.1)<.01&&w.h===10}));
/* ---- windows ---- */
const winOut=()=>ev(async()=>{const h=shot(),c=h.items[0],k=[c.x,c.y,c.r];h.angle='';c.x=6;c.y=10;c.r=-90;const r={};setup().items.push(Object.assign(newItem('k_arri650',6,-2),{id:'OUT',height:3.3,mount:'C-stand'}));r.dbg=camViews(h,c,activeItems()).map(q=>[q.v.x,q.v.y,q.v.r,q.v.h,q.v.t,q.f]);r.ins=inShotNow(h,activeItems(),scene()).some(x=>x.id==='OUT');setup().items=setup().items.filter(i=>i.id!=='OUT');for(const st of ['drawn','3d']){frStyle(st);await frReady();r[st]=shotFrames(P.scenes)[0].svg;}[c.x,c.y,c.r]=k;return r});
const w0=await winOut();const sun=()=>ev(()=>{setup().call=setup().call||{};return callSunSVG?1:0});
await R('WN');await type('#panel [data-opk="sill"]','4');await type('#panel [data-opk="head"]','6');
ok('R3 sill and head typed',await ev(()=>{const r=roomWinRec(findItem('WN').it);return r.sill===4&&r.head===6&&winZ(findItem('WN').it,2.8,7.2).join()==='4,6'}));
const w1=await winOut();ok('R3 the frame follows the sill and head, both styles',w0.drawn!==w1.drawn&&w0['3d']!==w1['3d']);
ok('R3 In Shot follows: a lamp outside, seen over the old sill, is hidden by the raised one',w0.ins===true&&w1.ins===false,[w0.ins,w1.ins,w0.dbg,w1.dbg]);

await type('#panel [data-opk="sill"]','0');ok('R3 a sill at the floor is allowed',await ev(()=>roomWinRec(findItem('WN').it).sill===0));
await type('#panel [data-opk="sill"]',"2'8\"");await type('#panel [data-opk="head"]','7');
await R('D1');await type('#panel [data-opk="h"]','6\'8"');ok('R3 door height',await ev(()=>Math.abs(doorH(findItem('D1').it)-6.6667)<.01));
ok('R5 6×6 and dolly through a 30″ door',await ev(()=>/Door 30″ · Dolly Fits · 6×6 Frame Tilts/.test(doorPill(findItem('D1').it))),await ev(()=>doorPill(findItem('D1').it)));
await shot('heights');
/* ---- R5 ---- */
await shutR();await ev(()=>{fit();V.zoom*=.72;fit&&0;renderCanvas();});
await R(null);await S.locator('#panel [data-lddraw]').click();ok('R5 Draw Load-In Path picks the tool',await ev(()=>V.tool==='loadin'));
if(PH)await ev(()=>{UI.R=false;applyUI()});await ev(()=>{const r=cv.getBoundingClientRect();V.zoom=Math.min(r.width/30,r.height/30);V.vx=-4;V.vy=-3;renderCanvas()});
await at(14,20);await at(14,10);await S.keyboard.press('Enter');await S.w(300);
ok('R5 path drawn: kept once with the place',await ev(()=>{const q=placeEntries();return q.length===1&&q[0].load.p.length===2&&activeItems().filter(i=>i.kind==='loadin').length===1}),await ev(()=>[placeEntries(),V.tool,activeItems().filter(i=>i.t==='line').map(i=>i.kind)]));
await ev(()=>setTool('select'));await R(null);
ok('R5 the door on the path is found',await ev(()=>loadStops(activeItems()).map(s=>s.k+Math.round(s.w)).join()==='Door30'),await ev(()=>loadStops(activeItems())));
for(const k of ['Stairs','Elevator','Hall','Door']){await S.locator(`#panel [data-ldadd="${k}"]`).click();await S.w(120);}
ok('R5 typed stops, one of each',await ev(()=>loadRec().map(s=>s.k).join()==='Stairs,Elevator,Hall,Door'));
const sid=await ev(()=>loadRec().map(s=>s.id));await S.locator(`#panel [data-ldk="turn"][data-ldi="${sid[0]}"]`).click();await S.w(150);
ok('R5 up a 36″ turning stair: dolly, 6×6',await ev(()=>{const t=Object.fromEntries(fitAll(loadStops(activeItems())).map(q=>[q.g.k,q.t+' '+(q.at?q.at.k:'')]));window._f=t;return /Carried|On Its Side|Won’t Fit/.test(t.dolly)&&/Comes Apart|Won’t Fit/.test(t.f6)}),await ev(()=>window._f));console.log('    ',await ev(()=>JSON.stringify(window._f)));
await type(`#panel [data-ldk="w"][data-ldi="${sid[3]}"]`,'24');ok('R5 a 24″ door stops the dolly',await ev(()=>fitAll(loadStops(activeItems())).find(q=>q.g.k==='dolly').t!=='Fits'));await shot('loadin');
for(const id of sid){await S.locator(`#panel [data-ldx="${id}"]`).click();await S.w(80);}ok('R5 stops removed',await ev(()=>!loadRec().length));
/* ---- R10 fixed, kept with the room ---- */
await ev(()=>{const s=scene(),a=setup();const b=clone(a);b.id=rid();b.name='Setup B';b.items.forEach(i=>i.id=rid());b.shots.forEach(h=>{h.id=rid();h.num='1B';h.items.forEach(i=>i.id=rid())});s.setups.push(b);changed(true)});
await ev(()=>{const r=Object.assign(newItem('radiator',1.2,4),{id:'RD'});setup().items.push(r);changed()});await S.w(200);
ok('R10 a radiator is in every setup of the room',await ev(()=>{const B=scene().setups[1].items.filter(i=>i.t==='radiator');return B.length===1&&Math.abs(B[0].x-1.2)<.05&&P.rooms.find(r=>!r.k).pcs.some(p=>p.k==='radiator')}),await ev(()=>P.rooms));
await ev(()=>{findItem('RD').it.y=9;changed()});await S.w(200);ok('R10 moved once, moved everywhere',await ev(()=>Math.abs(scene().setups[1].items.find(i=>i.t==='radiator').y-9)<.05));
await ev(()=>{V.sel='RD';V.multi=['RD'];delSel()});await S.w(200);ok('R10 deleted once, gone everywhere',await ev(()=>!scene().setups[1].items.some(i=>i.t==='radiator')&&!((P.rooms.find(r=>!r.k).pcs)||[]).some(p=>p.k==='radiator')));
await ev(()=>undo());await S.w(300);ok('R10 undo brings it back in both',await ev(()=>scene().setups.every(u=>u.items.filter(i=>i.t==='radiator').length===1)),await ev(()=>scene().setups.map(u=>u.items.filter(i=>i.t==='radiator').length)));
await ev(()=>{['sprinkler','smokedet','thermostat','brkpanel'].forEach((k,n)=>{const p=k==='sprinkler'?[4.5,8.5]:k==='smokedet'?[10,10]:k==='thermostat'?[19.6,5]:[19.6,8];setup().items.push(Object.assign(newItem(k,p[0],p[1]),{id:'FX'+n}))});const L=findItem('L1').it;L.height=6;changed()});await S.w(200);
ok('R10 a hot light under a sprinkler head is flagged',await ev(()=>/Under A Sprinkler Head/.test(placeWarns(activeItems()).map(w=>w.t).join())),await ev(()=>placeWarns(activeItems())));
await R('FX1');ok('R10 smoke detector: no haze, no hot lights',/Haze, Hot Lights/.test(await S.locator('#panel').innerText()));
await R(null);for(const [k,v] of [['drop','Yes'],['plaster','No']]){await S.locator('#panel [data-rmk="ct"]').first().selectOption(k);await S.w(150);ok('R10 scissor clamps, '+k,new RegExp('Scissor Clamps\\s*'+v).test(await S.locator('#panel').innerText()));}
await R('TB');await S.locator('#panel [data-tk="fix"]').click();await S.w(200);ok('R10 any piece can be ticked Can’t Be Moved',await ev(()=>findItem('TB').it.fix===1&&P.rooms.find(r=>!r.k).pcs.some(p=>p.n==='Table')));await S.locator('#panel [data-tk="fix"]').click();await S.w(200);ok('R10 and unticked',await ev(()=>!findItem('TB').it.fix&&!P.rooms.find(r=>!r.k).pcs.some(p=>p.n==='Table')));
await ev(()=>{fit()});await shutR();await shot('fixed');
/* ---- U9 U24 ---- */
await room();await ev(()=>{const T=(x,y)=>({x,y});setup().items.push(Object.assign(newItem('k_arri650',14,12),{id:'L2',r:-90,height:6,mount:'Combo stand'}),Object.assign(newItem('k_arri650',10,8.2),{id:'L3',r:-90,height:6,mount:'C-stand'}),Object.assign(newItem('k_arri650',10,2),{id:'L4',height:8,mount:'Ceiling / scissor clamp'}),Object.assign(newLine('cable',[T(14,18),T(14,12),T(8,10)]),{id:'CB'}));Object.assign(findItem('D1').it,{swing:'In',r:0});changed(true)});await S.w(300);
console.log('    ',await ev(()=>JSON.stringify([footFlags(activeItems()).map(f=>f.n+': '+f.t),safetyOf(activeItems()).map(f=>f.t+': '+f.n)])));
ok('U9 stand in the door swing, stand on the table',await ev(()=>{const f=footFlags(activeItems()).map(q=>q.t);return f.includes('Stand In Door Swing')&&f.includes('Stand Overlaps Table')}));
ok('U24 all four flags',await ev(()=>{const k=new Set(safetyOf(activeItems()).map(f=>f.k));return ['cd','sw','bag','scab'].every(q=>k.has(q))}));ok('U24 the bar is up',await S.locator('#safeBar').isVisible());await shot('safety');
await S.locator('#safeBar [data-bagall]').click();await S.w(200);ok('U24 Bag All',await ev(()=>!safetyOf(activeItems()).some(f=>f.k==='bag')));
await S.locator('#safeBar [data-sf="scab"]').click();await S.w(150);ok('U24 a flag selects its piece',await ev(()=>V.sel==='L4'));await R('L4');await S.locator('#panel [data-tk="scab"]').click();await S.w(150);ok('U24 Safety Cable tick clears it',await ev(()=>!safetyOf(activeItems()).some(f=>f.k==='scab')));
await R('L1');await S.locator('#panel [data-tk="bag"]').click();await S.w(150);ok('U24 Sandbag unticked flags again; a sandbag drawn at the stand counts',await ev(()=>{const a=safetyOf(activeItems()).some(f=>f.k==='bag'&&f.id==='L1');setup().items.push(newItem('sandbag',4.8,9.4));const b=safetyOf(activeItems()).some(f=>f.k==='bag'&&f.id==='L1');return a&&!b}));await shutR();
ok('U24 the walkway: a cable across an actor’s path',await ev(()=>{const T=(x,y)=>({x,y});const A=[newLine('cable',[T(0,5),T(10,5)]),newLine('actor',[T(5,0),T(5,10)])];return safetyOf(A)[0].k==='cw'}));
/* the layers menu, with the mouse, each twice */
const lay=async()=>{const vis=await ev(()=>$('#layerPop').classList.contains('open'));if(!vis){if(await S.locator('#bLayers').isVisible().catch(()=>false))await S.locator('#bLayers').click();else await ev(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Layers');b&&b.click()});await S.w(200)}};
const sel={foot:'[data-foot]',safe:'[data-safe]',crew:'[data-crewt]'};
for(const k of ['foot','safe','crew']){const st=()=>ev(q=>!!cv.querySelector(q),sel[k]);const a=await st();const r=[a];for(let n=0;n<4;n++){await lay();await S.locator(`#layerPop [data-play="${k}"]`).click();await S.w(150);r.push(await st());}ok('switch '+k+' on, off, on, off',r[0]===r[2]&&r[1]===r[3]&&r[0]!==r[1]&&r[0]===r[4],r);}
await lay();await shot('layers');await ev(()=>$('#layerPop').classList.remove('open'));
/* ---- R6 ---- */
await room();await ev(()=>{layPut('crew',true)});await S.w(200);
ok('R6 one shot: some floor is left',await ev(()=>crewSpace(setup()).L.length>0&&crewSpace(setup()).total>40),await ev(()=>crewSpace(setup()).total));await shot('crew1');
await ev(()=>{const u=setup(),h=clone(u.shots[0]);h.id=rid();h.num='1B';h.items.forEach(i=>i.id=rid());Object.assign(h.items[0],{x:1,y:7,r:0});Object.assign(u.shots[0].items[0],{x:19,y:7,r:180});[u.shots[0],h].forEach(q=>{const c=q.items[0];c.lens=12;c.lensId='custom';});u.shots.push(h);changed(true)});await S.w(300);console.log('     facing',await ev(()=>[crewSpace(setup()).total,crewSpace(setup()).L.length]));await shot('crew2');
ok('R6 two shots facing each other leave less floor',await ev(()=>{const u=setup(),two=crewSpace(u).total,k=u.shots;u.shots=[k[0]];const one=crewSpace(u).total;u.shots=k;return two<one}));
/* ---- R11 ---- */
await room();await ev(()=>{setup().items.push(Object.assign(newItem('couch',4,4),{id:'SF'}));const t=clone(findItem('TB').it);t.fork=1;t.x=10-1;t.y=6+3;shot().items.push(t);changed(true)});await S.w(200);
ok('R11 home outline, arrow and label',await ev(()=>{const q=cheatsOf(setup(),shot());window._q=q.map(x=>x.t);return q.length===1&&/^Table · 3′/.test(q[0].t)&&!!cv.querySelector('[data-cheat="TB"]')}),await ev(()=>window._q));console.log('    ',await ev(()=>window._q));await R('TB');await shot('cheat');
await S.locator('#panel [data-home]').click();await S.w(200);ok('R11 Back To Home',await ev(()=>!cheatsOf(setup(),shot()).length&&findItem('TB').it.y===6));
/* ---- CE35 ---- */
await room();const w=await ev(()=>activeItems().find(isWall).id);await shutR();
await ev(id=>{V.sel=id;V.multi=[];renderPanel();renderQuick();renderCanvas()},w);await S.w(150);
const h=await ev(()=>{const e=cv.querySelector('[data-h="lrot"],[data-lrot]');if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
if(ok('CE35 a turn handle',!!h)){const box=await ev(()=>{const B=boxPoly(activeItems().filter(isWall).flatMap(w=>w.pts));return [(B[0].x+B[2].x)/2,(B[0].y+B[2].y)/2]});const cc=await xy(...box);await S.mouse.move(...h);await S.mouse.down();const a0=Math.atan2(h[1]-cc[1],h[0]-cc[0]),rr=Math.hypot(h[0]-cc[0],h[1]-cc[1]);for(let i=1;i<=10;i++){const a=a0+i/10*Math.PI/6;await S.mouse.move(cc[0]+rr*Math.cos(a),cc[1]+rr*Math.sin(a));}await S.w(100);await shot('turn');await S.mouse.up();await S.w(250);
 ok('CE35 the four walls turn together, still closed, openings on them',await ev(()=>{const A=activeItems(),W=A.filter(isWall),a=W.map(w=>deg(Math.atan2(w.pts[1].y-w.pts[0].y,w.pts[1].x-w.pts[0].x)/D2R));window._a=a;const d=W.map(w=>lineLen(w.pts));return facesOf(A).length===1&&Math.abs(d[0]-20)<.05&&Math.abs(Math.abs(a[0])-30)<4&&Math.abs(Math.abs(deg(a[1]-a[0]))-90)<.5&&A.filter(isOpening).every(o=>W.some(w=>segDist({x:w.pts[0].x-o.x,y:w.pts[0].y-o.y},{x:w.pts[1].x-o.x,y:w.pts[1].y-o.y})<.1))}),await ev(()=>[window._a,facesOf(activeItems()).length]));}
await ev(()=>undo());await S.w(200);await ev(id=>{V.sel=id;V.multi=[];renderPanel();renderQuick();renderCanvas()},w);await S.w(200);
await S.locator('#quick [data-wout]').click();await S.w(200);ok('CE35 Take Out Of Room: it stands alone',await ev(id=>connectedWalls(id).length===1&&roomWalls(findItem(id).it,activeItems()).length>=1,w));await shot('takeout');
/* ---- drawing ---- */
await room();await ev(()=>{const M=['Brick','Concrete','Wood paneling','Cinder block','Stone','Tile','Painted brick'];const W=activeItems().filter(isWall);M.slice(0,4).forEach((m,i)=>W[i].mat=m);const T=(x,y)=>({x,y});M.slice(4).forEach((m,i)=>setup().items.push({id:rid(),t:'line',kind:'wall',mat:m,pts:[T(22,2+i*3),T(30,2+i*3)],label:m}));setup().items.push(Object.assign(newItem('otrmicrowave',3,12.8),{id:'MW'}),Object.assign(newItem('sinkdw',9,12.8),{id:'DW'}));findItem('TB').it.x=3;changed(true);fit()});await S.w(200);await shot('walls');
ok('DG41 a sill line, black edges, no blue',await ev(()=>{const g=cv.querySelector('[data-id="WN"]');const s=(g.closest('g')||g).outerHTML;return cv.innerHTML.includes('data-sill')&&!/9fd3ff/i.test(s)}));
ok('DG50 one label each',await ev(()=>{const n=t=>[...cv.querySelectorAll('text')].filter(x=>x.textContent.trim()===t).length;return n('MW')<=1&&n('DW')<=1}),await ev(()=>[...cv.querySelectorAll('text')].map(t=>t.textContent).filter(t=>/MW|DW|micro|dish/i.test(t))));
/* ---- kits ---- */
await room();await ev(()=>{setup().items=[];shot().items=[];scene().finish='';changed(true)});const fin0=await ev(()=>JSON.stringify([scene().finish,scene().fin,scene().finC]));
await ev(()=>{V.placing='kit_diner';placeAt({x:10,y:10});V.placing=null});await S.w(300);
ok('CE48 the kit lands as one group',await ev(()=>{const A=setup().items.filter(i=>i.kit==='kit_diner'),g=new Set(A.map(i=>i.grp));return A.length>5&&g.size===1&&![...g].includes(undefined)}));ok('CE49 the scene’s finish is left alone',await ev(()=>JSON.stringify([scene().finish,scene().fin,scene().finC]))===fin0);
ok('CE49 its own look is offered in the finish menu',await ev(()=>/From The Kit On This Plan"><option value="diner"/.test(finSelectHTML(scene(),''))),await ev(()=>finSelectHTML(scene(),'').slice(0,300)));
await S.keyboard.press('Shift+Meta+g');await S.w(200);ok('CE48 ⇧⌘G frees the pieces',await ev(()=>!setup().items.some(i=>i.grp)));
ok('CE48 the ends of the kit’s walls make rooms',await ev(()=>facesOf(activeItems()).length>=1));await ev(()=>{V.sel=null;V.multi=[];fit()});await shot('kit');
/* ---- stairs ---- */
await room();await ev(()=>{setup().items.push(Object.assign(newItem('stairs',5,5),{id:'ST'}));changed(true)});const stp=async v=>{await R('ST');await S.locator('#panel [data-k="stShape"]').selectOption(v);await S.w(200);return ev(()=>[findItem('ST').it.w,findItem('ST').it.h])};
const shapes=await (async()=>{await R('ST');return S.locator('#panel [data-k="stShape"] option').evaluateAll(o=>o.map(x=>x.value))})();const a1=await stp(shapes[1]);await ev(()=>{Object.assign(findItem('ST').it,{w:7,h:9});changed()});
for(const s of shapes)ok('CE50 stretched stair keeps 7 × 9 as '+s,(await stp(s)).join()==='7,9');ok('CE50 one at its usual size takes the shape’s usual size',await ev(()=>{const S1=stNatural(stOpt(findItem('ST').it));Object.assign(findItem('ST').it,{w:S1.Wn,h:S1.Hn});changed();return true})&&await (async()=>{const q=await stp(shapes[0]);return ev(q=>{const n=stNatural(stOpt(findItem('ST').it));return Math.abs(n.Wn-q[0])<.05&&Math.abs(n.Hn-q[1])<.05},q)})());
/* ---- U13 ---- */
await room();await ev(()=>{const s=clone(scene());s.id=rid();s.num='14';s.tod='NIGHT';delete s.set;delete s.setL;s.setups.forEach(u=>{u.id=rid();u.items.forEach(i=>{i.id=rid();if(i.t==='k_arri650')i.x=15});u.shots.forEach(h=>{h.id=rid();h.num='14A';h.items.forEach(i=>i.id=rid())})});P.scenes.push(s);changed(true);layPut('cont',true)});await S.w(200);
ok('U13 the other scene shows faintly',await ev(()=>!!cv.querySelector('[data-cont]')&&contList().length===1));await shot('cont');
await ev(()=>{P.scenes[1].loc='BACK KITCHEN';changed(true)});await S.w(100);ok('U13 renamed: still the same set, by its id',await ev(()=>P.scenes[0].set===P.scenes[1].set&&!!cv.querySelector('[data-cont]')));
ok('U13 a scene moved somewhere else is a different set',await ev(()=>{const s=clone(P.scenes[0]);s.id=rid();s.setups.forEach(u=>u.id=rid());P.scenes.push(s);changed(true);const a=s.set===P.scenes[0].set;s.setups.forEach(u=>u.items=[]);s.loc='PARK';changed(true);const b=s.set!==P.scenes[0].set;P.scenes.pop();changed(true);return a&&b}));
/* ---- U26 ---- */
await ev(()=>{const c=document.createElement('canvas');c.width=300;c.height=200;const x=c.getContext('2d');x.fillStyle='#b98';x.fillRect(0,0,300,200);x.fillStyle='#456';x.fillRect(40,60,90,140);IMG.pp1=c.toDataURL();const w=activeItems().find(isWall),R=roomEnsure(w);roomWallRec(w,0).img='pp1';P.imgs=P.imgs||{};changed(true);fit()});await S.w(300);
ok('U26 the wall’s picture has a pin',await ev(()=>pinsOf(activeItems()).length===1&&!!cv.querySelector('[data-pin]')));
const pin=async()=>{const r=await S.locator('#cv [data-pin] circle').nth(1).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};let p=await pin();await S.mouse.click(...p);await S.w(200);ok('U26 a click opens it',await S.locator('#cv [data-pinc]').count()===1);await shot('pin');
p=await pin();await S.mouse.click(...p);await S.w(150);ok('U26 again shuts it',await S.locator('#cv [data-pinc]').count()===0);await S.mouse.move(...p);await S.mouse.down();await S.mouse.move(p[0]+40,p[1]+50,{steps:5});await S.mouse.up();await S.w(200);ok('U26 the pin moves and stays with the room',await ev(()=>Array.isArray(P.rooms[0].walls.find(w=>w.img).pin)));
await S.mouse.click(...await pin());await S.w(150);await S.locator('#cv [data-pinc]').click();await S.w(200);ok('U26 the card opens large',await S.locator('#modalBox img').isVisible());await S.locator('#modalBox [data-close]').click();
/* ---- print ---- */
const svg=(o)=>ev(async o=>{const X=Object.assign(JSON.parse(JSON.stringify(xo())),o);await roomPicsReady();const sc=scene(),su=setup(),sh=shot();return drawPlan.length+'|'+JSON.stringify(Object.keys(X).filter(k=>['foot','crew','safe','cont','pins','cheats','photos','cheatList'].includes(k)).map(k=>[k,X[k]]))},o);
console.log('    ',await svg({}));
await S.w(1500);
await S.reload();await S.w(1500);ok('after a reload the switches, pins and room are as left',await ev(()=>PL_LAY.cont&&PL_LAY.foot&&!PL_LAY.crew&&(P.rooms||[]).length===1&&!!P.rooms[0].walls.find(w=>w.pin)),await ev(()=>[P.lay,P.rooms,P.title]));
await done();
