import {ctx,page,done,errs,b,SP} from './lib.mjs';
const c=await ctx(),S=await page(c,SP);await S.w(1200);
const R=await S.evaluate(async()=>{lsSet('lplot.welcomed',1);hideWelcome();const out=new Map();const add=(w,t)=>{t=(t||'').replace(/\s+/g,' ').trim();if(!t)return;if(!out.has(t))out.set(t,w);};
 const seen=(root,w)=>{const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=tw.nextNode()){const p=n.parentElement;if(!p||/^(SCRIPT|STYLE|TITLE)$/.test(p.tagName)||p.closest('svg'))continue;if(p.closest('option')&&p.closest('[data-fixture],[data-sun=city],#calc [data-c]'))continue;add(w,n.textContent);}root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(e=>['title','placeholder','aria-label'].forEach(a=>e.getAttribute(a)&&add(w+' @'+a,e.getAttribute(a))));};
 UI.L=UI.R=true;applyUI();P.settings.est=true;seen(document.querySelector('#app'),'app');
 for(const t of ['shot','script','power','gear']){V.rightTab=t;renderPanel();seen($('#panel'),t);}
 for(const cat of ['Pkg','Units','Types','All','Mine']){V.libCat=cat;renderLib();seen($('#left'),'lib '+cat);}
 V.rightTab='item';const base=setup().items.slice();
 for(const k of Object.keys(LIB)){const it=newItem(k,1,1);if(k==='actor')it.label='X';setup().items=base.concat(it);V.sel=it.id;V.multi=[];try{renderPanel();renderQuick();seen($('#panel'),'item '+k);seen($('#quick'),'bar '+k);}catch(e){add('ERR '+k,String(e));}}
 for(const k of Object.keys(LINES)){const it=newLine(k,[{x:0,y:0},{x:5,y:0},{x:5,y:4}]);setup().items=base.concat(it);V.sel=it.id;renderPanel();renderQuick();seen($('#panel'),'line '+k);seen($('#quick'),'bar '+k);}
 const L=Object.values(MOVE_AMT).length;for(const m of MOVES){shot().move=m;V.rightTab='shot';renderPanel();seen($('#panel'),'move');}for(const m of ANGLES){shot().angle=m;renderPanel();seen($('#panel'),'angle');}
 setup().items=base;V.sel=null;
 CALC.open=true;for(const t of ['sun','dof','lens','fall','exp']){CALC.tab=t;renderCalc();await new Promise(r=>setTimeout(r,150));seen($('#calc'),'calc '+t);}CALC.dof.two=true;CALC.tab='dof';renderCalc();seen($('#calc'),'calc dof2');CALC.open=false;renderCalc();
 const w=async(n,f)=>{await f();await new Promise(r=>setTimeout(r,250));seen($('#modalBox'),n);closeModal();};
 await w('help',()=>openHelp('keys'));await w('projects',()=>openProjects(false));await w('acct',()=>openAcct());await w('list',()=>openShotList());await w('sd',()=>openSDImport());await w('paste',()=>openShotImport());await w('org',()=>openOrganize(scene().id));await w('days',()=>{openDays();});P.scenes[0].num='7';await w('renum',()=>renumberScenes());await w('plan',()=>openPlan());await w('room',()=>roomDialog({x:0,y:0}));await w('settings',()=>openProjSettings());for(const k of ['sheets','setups','mock','patch','prac','list','gear','backup'])for(const st of ['plot','pres','cart'])await w('print '+k,()=>{P.exportOpts=Object.assign({},P.exportOpts||{},{style:st,last:null});openExport(k);document.querySelectorAll('#hbMid details').forEach(d=>d.open=true);});
 $('#bdMore').click();seen($('#bdMenu'),'menu');menusShut();seen($('#importMenu'),'menu');seen($('#welcome'),'welcome');
 return [...out].map(([t,w])=>[w,t]);});
import fs from 'fs';fs.writeFileSync('/tmp/words.json',JSON.stringify(R));console.log(R.length,errs.join('\n').slice(0,800));await b.close();process.exit(0);
