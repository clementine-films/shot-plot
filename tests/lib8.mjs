// helpers for driving the scout panel: S page, PH phone
export const drive=(S,PH)=>{const sv=(f,a)=>S.evaluate(f,a),H={sv};
H.st=()=>sv(()=>{const z=sctState(sctCur());return {done:z.done,r:z.r,L:z.L.map(s=>({id:s.sid,n:s.n,len:Math.round(s.len*100)/100}))}});
H.len=async(k,f,i)=>{if(await sv(()=>document.activeElement.dataset.fk||'')!==k+'|ft')await S.locator(`[data-fk="${k}|ft"]`).click();await S.keyboard.type(String(f));await S.keyboard.press('Tab');if(i!=null)await S.keyboard.type(String(i));await S.keyboard.press('Tab');await S.w(120)};
H.row=async k=>{if(!await sv(k=>SCT.row===k,k)){await S.locator(`[data-srow=${k}]`).click();await S.w(120)}};H.ck=k=>S.locator(k).first().click().then(()=>S.w(150));
H.ph=async(sel,n)=>{const [fc]=await Promise.all([S.waitForEvent('filechooser'),S.locator(sel).first().click()]);await fc.setFiles(`/tmp/ph${n%4}.jpg`);await S.w(900)};
H.open=async()=>{if(PH){if(await sv(()=>ONSET.on))await S.locator('#osScout').click();else{await S.locator('#phBar [data-ph=more]').click();await S.w(150);await S.locator('#phScout').click()}}else await S.locator('#bScout').click();await S.w(300)};
H.back=async()=>{for(let i=0;i<3&&await S.locator('[data-sback]').count();i++)await H.ck('[data-sback]')};
H.room=async n=>{await S.locator('#scRmN').fill(n);await H.ck('[data-srnew]')};H.walls=async L=>{await H.row('walls');const z=await H.st();for(let i=0;i<L.length;i++)if(L[i])await H.len('wall:'+z.L[i].id,...L[i])};return H};
