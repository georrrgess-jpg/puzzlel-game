// Twist sweep: for every mode and every registered twist, force that twist on levels at a spread of tiers and let the
// mode's own solver finish it (puz._bot, or the hint for tap modes). Also checks snap/restore round-trips and that the
// level schedule (twistFor) matches what startLevel built.
// Usage: NODE_PATH=$(npm root -g) node tools/twists.cjs [mode-filter]       exit code 1 if anything fails
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end() } else { r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(p)] || 'application/octet-stream' }); r.end(d) } }) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const only = process.argv[2];
(async () => {
  await new Promise(r => srv.listen(0, r)); const PORT = srv.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 5'], serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://localhost:' + PORT + '/'); await sleep(1400);
  await page.evaluate(() => { __game.closeModal(); for (const t of __game.TYPES) __game.S.seen[t] = true; __game.S.login.last = today(); __game.S.welcome3 = false });
  let bad = 0; const fail = (...a) => { console.log('FAIL', ...a); bad++ };
  // the schedule: the twist startLevel builds is the one twistFor promises
  const sched = await page.evaluate(() => { const out = []; for (let n = 1; n <= 240; n += 7) { __game.startLevel(n); const c = __game.cur, t = __game.twistFor(n); if (((c.twist || {}).id || null) !== ((t || {}).id || null)) out.push(n) } return out });
  if (sched.length) fail('schedule mismatch at levels', sched.join(','));
  const list = await page.evaluate(() => { const o = []; for (const t of __game.TYPES) for (const w of (__game.TWISTS[t] || [])) o.push([t, w.id]); return o });
  console.log('twists registered:', list.length, list.map(x => x.join(':')).join(' '));
  for (const [type, id] of list) {
    if (only && !type.includes(only)) continue;
    for (const tier of [0, 4, 8, 13]) {
      const lvl = await page.evaluate(([t, tier]) => __game.levelFor(t, tier), [type, tier]);
      if (!lvl) continue;
      const gen = await page.evaluate(([n, id]) => { const t = performance.now(); __game.startLevel(n, { twist: id }); return performance.now() - t }, [lvl, id]);
      if (gen > 400) fail(type, id, 'tier', tier, 'generation took', gen.toFixed(0) + 'ms');
      await sleep(300);
      const rt = await page.evaluate(() => { const p = __game.cur.puz; try { const a = JSON.stringify(p.snap()); p.restore(JSON.parse(a)); return JSON.stringify(p.snap()) === a } catch (e) { return 'threw ' + e.message } });
      if (rt !== true) fail(type, id, 'tier', tier, 'snap/restore round trip', rt);
      let steps = 0, ok = false, st = '';
      for (; steps < 900; steps++) {
        st = await page.evaluate(() => { const c = __game.cur; if (!c) return 'gone'; if (c.over) return 'won'; const p = c.puz; if (p._bot) { const r = p._bot(); return r === false ? 'stuck' : 'ok' } p.hint(); const h = document.querySelector('#board [data-h="1"]') || document.querySelector('#board .hint'); if (!h) return 'nohint'; h.click(); const h2 = document.querySelector('#board [data-h="2"]'); if (h2) h2.click(); return 'ok' });
        if (st === 'stuck' || st === 'nohint') { for (let w = 0; w < 40 && st !== 'won'; w++) { await sleep(100); if (await page.evaluate(() => __game.cur && __game.cur.over)) st = 'won' } }
        if (st === 'won') { ok = true; break }
        if (st !== 'ok') break;
        if (steps % 4 === 3) await sleep(30);
      }
      const info = await page.evaluate(() => (document.querySelector('#hudInfo .mv') || {}).textContent);
      if (!ok) fail(type, id, 'tier', tier, 'level', lvl, 'not finished:', st, 'after', steps, 'steps');
      else console.log('ok  ', type.padEnd(8), id.padEnd(10), 'tier', String(tier).padStart(2), 'level', String(lvl).padStart(4), 'moves', info, 'gen', gen.toFixed(0) + 'ms');
      await sleep(60);
    }
  }
  if (errs.length) fail('page errors:', errs.join(' | '));
  console.log(bad ? `${bad} FAILED` : 'all twists solvable');
  await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
