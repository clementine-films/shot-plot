import {ctx,page,ok,done} from '/home/claude/harness/lib.mjs';
const S=await page(await ctx(),'http://127.0.0.1:8002/');await S.w(1200);await S.evaluate(()=>{lsSet('lplot.welcomed',1);hideWelcome();newProject(true);onset(true)});await S.w(600);await S.screenshot({path:'/tmp/onset.png'});
ok('On Set shows flags and footprints, no strip, nothing changes',await S.evaluate(()=>ONSET.on&&!!cv.querySelector('[data-safe]')&&!!cv.querySelector('[data-foot]')&&!$('#safeBar').offsetParent));await S.evaluate(()=>onset(false));await done();
