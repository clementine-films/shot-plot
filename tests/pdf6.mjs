// every kind of print as a real-text PDF beside the same page as the browser draws it
import {ctx,page,ok,done,SP,errs} from './lib.mjs';import fs from 'fs';import {execFileSync} from 'child_process';
const out='/tmp/pdfcmp';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const c=await ctx();const S=await page(c,SP);await S.w(900);await S.evaluate(()=>{lsSet('lplot.welcomed',1);hideWelcome()});await S.addScriptTag({path:'scenes.js'});await S.addScriptTag({path:'scenes6.js'});await S.evaluate(()=>{newProject(true);T.walls=()=>{T6();const M=['Brick','Concrete','Wood paneling','Cinder block','Stone','Tile','Painted brick'];P.scenes.forEach(sc=>sc.setups.forEach(su=>{su.items.filter(isWall).forEach((w,i)=>w.mat=M[i%7]);const z=(x,y)=>({x,y});M.slice(4).forEach((m,i)=>su.items.push({id:rid(),t:'line',kind:'wall',mat:m,pts:[z(24,2+i*3),z(32,2+i*3)],label:m}))}));P.lay=Object.assign({},P.lay,{crew:1,foot:1,safe:1,pins:1});P.title='Café Ñandú — Œuvre №2';const cv=document.createElement('canvas');cv.width=320;cv.height=180;const g=cv.getContext('2d');for(let i=0;i<32;i++){g.fillStyle=`hsl(${i*11},70%,55%)`;g.fillRect(i*10,0,10,180)}const pic=cv.toDataURL('image/jpeg',.9);P.scenes[0].setups[0].shots.forEach(h=>{h.frame=pic;h.board=pic;h.sb=pic});changed(false);fixView()}});
const J=(process.env.ONLY||'walls:plot:sheets,walls:pres:sheets,walls:cart:sheets,walls:pres:setups,walls:plot:scout,walls:plot:packet,demo:plot:sheets,demo:pres:sheets,demo:cart:sheets,bar:pres:sheets,bar:plot:sheets,ext:pres:sheets,ext:plot:sheets,grips:pres:sheets,grips:plot:sheets,gear:pres:sheets,bits:pres:sheets,bits:cart:sheets,bar:pres:prac,demo:pres:mock,bar:pres:mock,ext:pres:mock').split(',');
for(const j of J){const [sc,st,what,th]=j.split(':');const r=await S.evaluate(async([sc,st,what,th])=>{if(sc!=='demo')T[sc]();const X=Object.assign(xo(st),{style:st,what,scope:what==='packet'?'day':'project',dayId:'day3',theme:th||'paper'});if(what==='mock')await frReady();const plan=printPlan(X);if(what==='mock'){}const D=await pdfNew('x',300);const im=[];const t=performance.now();for(const p of plan.pages.slice(0,3)){const g=pageSVG(p,plan);await pdfPage(D,g,null);im.push((await pageCanvas(g,2)).toDataURL('image/png'))}const b=await pdfEnd(D);const ms=performance.now()-t;const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=30000)s+=String.fromCharCode(...u.subarray(i,i+30000));return {b:btoa(s),im,n:u.length,ms}},[sc,st,what,th]);
  const f=`${out}/${j.replace(/:/g,'_')}`;fs.writeFileSync(f+'.pdf',Buffer.from(r.b,'base64'));r.im.forEach((d,i)=>fs.writeFileSync(`${f}-${i+1}-a.png`,Buffer.from(d.split(',')[1],'base64')));execFileSync('pdftoppm',['-r','144','-png',f+'.pdf',f+'-b'],{stdio:['ignore','ignore','pipe']});
  const m=execFileSync('python3',['-c',`
import sys,glob,re
from PIL import Image,ImageChops,ImageFilter
import numpy as np
f=sys.argv[1];o=[]
for a in sorted(glob.glob(f+'-?-a.png')):
  i=a[-7];b=(glob.glob(f+'-b-'+i+'.png')+glob.glob(f+'-b-0'+i+'.png'))[0]
  A=Image.open(a).convert('RGB');B=Image.open(b).convert('RGB').resize(A.size)
  d=np.asarray(ImageChops.difference(A.filter(ImageFilter.GaussianBlur(2.2)),B.filter(ImageFilter.GaussianBlur(2.2)))).max(2).astype(int)
  o.append((round(float((d>40).mean()*100),3),int(d.max())))
  Image.fromarray((255-np.clip(d*3,0,255)).astype('uint8')).save(a.replace('-a.png','-d.png'))
print(o)`,f]).toString().trim();const e=execFileSync('pdffonts',[f+'.pdf']).toString().split('\n').length-3;console.log(j,(r.n/1024).toFixed(0)+' KB',Math.round(r.ms)+' ms','fonts',e,'differs % / max',m);}
ok('done',true);await done();
