// I7 one snapping rule, I8 hidden and locked stay out of the way (built in 1A), by mouse, with 2B's quick bar.  W=1440|1280
import {ctx,page,ok,done,SP} from './lib.mjs';
const c=await ctx(),S=await page(c,SP),sv=(f,a)=>S.evaluate(f,a),K=k=>S.keyboard.press(k);await S.w(1300);
await sv(()=>{lsSet('lplot.welcomed',1);hideWelcome();newProject(false);UI.L=UI.R=false;applyUI();V.snap=true;V.zoom=32;V.vx=0;V.vy=0;const w=newLine('wall',[{x:-10,y:-5},{x:10,y:-5}]);setup().items.push(w);
  const add=(k,x,y,id)=>{const i=newItem(k,x,y);i.id=id;setup().items.push(i)};add('chair',-6,2,'ch');add('couch',5,4,'co');add('dolly',0,5,'do');add('k_arri650',-9,4,'li');const cam=newItem('camera',-4,5,{cam:'A',scope:'shot'});cam.id='ca';shot().items.push(cam);changed()});await S.w(300);
const at=(x,y)=>sv(([x,y])=>{const r=cv.getBoundingClientRect();return [r.left+(x-V.vx)*V.zoom,r.top+(y-V.vy)*V.zoom]},[x,y]);
await sv(()=>{V.vx=-14;V.vy=-9;changed(true)});const pos=id=>sv(i=>{const it=findItem(i).it;return [it.x,it.y]},id);const put=(id,x,y)=>sv(([i,x,y])=>{const it=findItem(i).it;it.x=x;it.y=y;delete it.dolly;delete it.rig;V.sel=null;V.multi=[];changed()},[id,x,y]);
const drag=async(id,to,alt,mid)=>{const a=await at(...await pos(id)),b=await at(...to);await S.mouse.move(...a);await S.mouse.down();await S.mouse.move(a[0]+8,a[1]+8);if(alt)await S.keyboard.down('Alt');await S.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await S.mouse.move(...b,{steps:4});if(mid)await mid();await S.mouse.up();if(alt)await S.keyboard.up('Alt');await S.w(120)};
const close=(p,q,t=.03)=>Math.abs(p[0]-q[0])<=t&&Math.abs(p[1]-q[1])<=t;const T1=[-3.13,-.37];
await drag('ch',T1);let p=await pos('ch');ok('Snap on: it lands on the grid or a guide',!close(p,T1),p);
await put('ch',-6,2);await drag('ch',T1,true);p=await pos('ch');ok('⌥ held: exactly where it was let go',close(p,T1),p);
await put('ch',-6,2);await S.locator('#viewBar label',{hasText:'Snap'}).locator('input').click();await drag('ch',T1);p=await pos('ch');ok('Snap off, from the view bar: exactly where it was let go',close(p,T1)&&!await sv(()=>V.snap),p);
const dolly=()=>sv(()=>[findItem('ca').it.dolly||null,findItem('ca').it.support]);const sup=(await dolly())[1];
await drag('ca',[-.3,5.2]);ok('Snap off: a camera over the dolly doesn’t mount',!(await dolly())[0]);await put('ca',-4,5);await S.locator('#viewBar label',{hasText:'Snap'}).locator('input').click();
await drag('ca',[-.3,5.2],true);ok('⌥ held: it doesn’t mount',!(await dolly())[0]);await put('ca',-4,5);let lit=null,mounted=null;
await drag('ca',[-.3,5.2],false,async()=>{lit=await sv(()=>!!DROP&&DROP.k==='dolly');mounted=(await dolly())[0]});ok('Snap on: the dolly lights up while over it, and mounts only on letting go',lit&&!mounted&&(await dolly())[0]==='do'&&(await dolly())[1]==='Dolly',[lit,mounted,await dolly()]);
await drag('ca',[-6,8]);ok('dragged off: its support goes back',!(await dolly())[0]&&(await dolly())[1]===sup,[await dolly(),sup]);
await put('ch',-6,2);await drag('ch',[-6,-3.4]);p=await pos('ch');const flush=p[1];await put('ch',-6,2);await drag('ch',[-6,-3.4],true);ok('flush to a wall with Snap on, not with ⌥',Math.abs(flush+3.4)>.01&&close(await pos('ch'),[-6,-3.4]),[flush,await pos('ch')]);
// hidden, locked
const sel=()=>sv(()=>selIds());const [bx,by]=await at(12,9);await sv(()=>{V.sel=null;V.multi=[];changed();document.activeElement&&document.activeElement.blur()});
await K('Meta+a');const all=await sel();ok('⌘A takes the wall too',all.length===6,all);await K('Escape');await sv(()=>{V.sel=null;V.multi=[];changed()});
await S.locator('#viewBar label',{hasText:'Lock Walls'}).locator('input').click();await sv(()=>document.activeElement.blur());await K('Meta+a');ok('Lock Walls: ⌘A leaves the walls',(await sel()).length===5,await sel());await sv(()=>{V.sel=null;V.multi=[];changed()});
const box=async()=>{const a=await at(-11,-7),b=await at(11,9);await S.keyboard.down('Shift');await S.mouse.move(...a);await S.mouse.down();await S.mouse.move(...b,{steps:6});await S.mouse.up();await S.keyboard.up('Shift');await S.w(120);return sel()};
ok('a box leaves them too',(await box()).length===5);await sv(()=>{V.sel=null;V.multi=[];const k=layerOf(findItem('li').it);HID[k]=true;changed()});ok('a hidden layer is left out, by ⌘A and by a box',!(await box()).includes('li')&&await (async()=>{await sv(()=>{V.sel=null;V.multi=[];changed()});await K('Meta+a');return !(await sel()).includes('li')})(),await sel());
await sv(()=>{delete HID[layerOf(findItem('li').it)];V.multi=[];V.sel='co';changed()});await K('Shift+l');const r0=await sv(()=>findItem('co').it.r||0);await K('r');await K('Shift+r');await K('Alt+r');ok('R never turns a locked item',await sv(r=>(findItem('co').it.r||0)===r&&(findItem('co').it.locked||findItem('co').it.lock),r0),await sv(()=>[findItem('co').it.r,Object.keys(findItem('co').it).join(),V.sel,document.activeElement.tagName,UI.lockWalls]));
await S.w(900);await S.reload();await S.w(1500);ok('Lock Walls is remembered',await sv(()=>UI.lockWalls===true)&&await S.locator('#viewBar label',{hasText:'Lock Walls'}).locator('input').isChecked());
await done();
