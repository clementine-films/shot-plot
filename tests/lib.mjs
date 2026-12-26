import {chromium} from 'playwright-core';
export const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
export let pass=0,fail=0;export const errs=[];export const ok=(n,c,x)=>{c?pass++:fail++;console.log(c?'ok  ':'FAIL',n,c||x===undefined?'':JSON.stringify(x).slice(0,900));return c};
export const done=async()=>{console.log(`${pass} passed, ${fail} failed`);if(errs.length)console.log('PAGE ERRORS',[...new Set(errs)].slice(0,8).join('\n'));await b.close();process.exit(fail||errs.length?1:0)};
for(const n of ['uncaughtException','unhandledRejection'])process.on(n,async e=>{console.log('CRASH',String(e.stack||e).split('\n').filter(l=>!/^\s*\S*\s*-|waiting|retry/.test(l)).slice(0,6).join('\n').slice(0,700));const {writeFileSync}=await import('fs');let i=0;for(const c of b.contexts())for(const p of c.pages()){try{writeFileSync('/tmp/crash'+(i++)+'.png',await p.screenshot({timeout:4000}))}catch(x){}}console.log(`${pass} passed, ${fail} failed`,[...new Set(errs)].slice(0,5).join('\n'));process.exit(1)});
const GROVE='/home/claude/the-grove/cf-account.js';
export async function ctx(o={}){const W=o.W||+(process.env.W||1440),H=o.H||+(process.env.HH||900),PH=W<700;const c=await b.newContext({viewport:{width:W,height:H},serviceWorkers:'block',hasTouch:PH,isMobile:PH,acceptDownloads:true});
  await c.addInitScript(()=>{window.CF_ACCOUNT_TEST={auth:'http://127.0.0.1:9099',fs:true}});
  await c.route(/fonts\.googleapis|fonts\.gstatic|www\.google\.com|firebaseio\.com|tile\.openstreetmap|arcgisonline|nominatim|open-meteo/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await c.route(/cf-account\.js/,r=>r.fulfill({path:GROVE,contentType:'application/javascript'}));return c;}
export async function page(c,url,name='SP'){const p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errs.push(name+' '+String(e.stack||e).slice(0,600)));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_|WebChannel|net::|Could not reach Cloud Firestore/.test(m.text()))errs.push(name+' console '+m.text().slice(0,400))});p.w=ms=>p.waitForTimeout(ms);
  p.until=async(f,a,ms)=>{const t=Date.now();while(Date.now()-t<(ms||20000)){try{if(await p.evaluate(f,a))return true}catch(e){}await p.waitForTimeout(200)}return false};if(url)await p.goto(url);return p;}
export const SP=process.env.SP||'http://127.0.0.1:8002/',OLD='http://127.0.0.1:8003/';
export async function user(p,email,make=true){await p.waitForFunction(()=>window.CFAccount);await p.evaluate(async([e,m])=>{try{m?await CFAccount.create(e,'testtest1',e.split('@')[0]):await CFAccount.signIn(e,'testtest1')}catch(x){try{await CFAccount.signIn(e,'testtest1')}catch(y){console.error('signin',y.code)}}},[email,make]);await p.waitForFunction(()=>!!ACCT_UID);}
export const mail=n=>n+Date.now()+Math.floor(Math.random()*1e4)+'@example.com';
