// Run against the built app in a fresh browser context. All network requests are intercepted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const origin = 'http://hibiki.test';
const user = {id:'test-user', email:'test@example.invalid'};
const session = {user, access_token:'existing', refresh_token:'existing-refresh', expires_at:Date.now()+3600000};

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const loggedIn of [true, false]) {
      const context = await browser.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'});
      const page = await context.newPage();
      let mode = 'offline', release;
      await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
          const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
          if (fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({path:file});
          return route.fulfill({status:404});
        }
        if (url.pathname === '/auth/v1/token') {
          if (mode === 'offline') return route.abort('internetdisconnected');
          if (mode === 'timeout') {
            await new Promise(resolve=>setTimeout(resolve,750));
            return route.abort().catch(()=>{});
          }
          if (mode === 'delay') await new Promise(resolve => {release=resolve;});
          if (mode === 'invalid') return route.fulfill({status:400,json:{msg:'Invalid login credentials'}});
          return route.fulfill({json:{...session,access_token:'new-token',expires_at:Math.floor(session.expires_at/1000)}});
        }
        return route.fulfill({json:[]});
      });
      if (loggedIn) await page.addInitScript(s => localStorage.setItem('hibiki-session',JSON.stringify(s)),session);
      await page.goto(origin);
      const reminder = page.locator('#clDailyReminder');
      const sheet = page.locator('#ovl.open #clIn');
      const openReminder = () => reminder.evaluate(el => el.click());
      async function submit() {
        await page.locator('#clPass').fill('synthetic-input');
        await sheet.evaluate(el => el.click());
      }
      if (loggedIn) {
        await reminder.waitFor({state:'visible'});
        assert.equal(await sheet.count(),0);
        await openReminder();
        await submit();
        await sheet.waitFor({state:'hidden'});
        assert.equal(await page.evaluate(()=>localStorage.getItem('hibiki-pwday')),null);
        mode='timeout';
        const rpcTimeout=await page.evaluate(()=>CL.T.rpc);
        await page.evaluate(()=>{CL.T.rpc=120;});
        await openReminder();
        await submit();
        await sheet.waitFor({state:'hidden'});
        await page.evaluate(ms=>{CL.T.rpc=ms;},rpcTimeout);
        assert.equal(await page.evaluate(()=>localStorage.getItem('hibiki-pwday')),null);
        await openReminder();
        mode='delay';
        await submit();
        await page.waitForFunction(()=>document.getElementById('clIn').disabled);
        while (!release) await new Promise(r=>setTimeout(r,10));
        await page.locator('#clLater').evaluate(el=>el.click());
        await openReminder();
        const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/auth/v1/token');
        release();
        await response;
        await page.waitForLoadState('networkidle');
        assert.equal(await sheet.count(),1);
        assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('hibiki-session')).access_token),'existing');
      } else {
        await sheet.waitFor();
        assert.equal(await reminder.count(),0);
        await page.locator('#clEmail').fill(user.email);
        await submit();
        await page.getByText('通信が応答しません。',{exact:false}).first().waitFor();
        assert.equal(await sheet.count(),1);
        assert.equal(await page.evaluate(()=>localStorage.getItem('hibiki-session')),null);
      }
      mode='invalid';
      await submit();
      await page.locator('#clMsg').filter({hasText:'Invalid login credentials'}).waitFor();
      assert.equal(await page.evaluate(()=>localStorage.getItem('hibiki-pwday')),null);
      mode='success';
      await submit();
      await sheet.waitFor({state:'hidden'});
      assert.ok(await page.evaluate(()=>localStorage.getItem('hibiki-pwday')));
      assert.equal(await reminder.isVisible(),false);
      await context.close();
      console.log(loggedIn?'PASS daily reminder, connection loss, dismissal race and verification':'PASS signed-out login, connection loss, rejected credentials and success');
    }
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
