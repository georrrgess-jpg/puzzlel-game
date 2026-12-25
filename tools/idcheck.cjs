// Level identity layout check: subtitle fit, title fit and the board frame/ribbon against the coach line and the toolbar.
// Usage: NODE_PATH=$(npm root -g) node tools/idcheck.cjs <outdir> [levels]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end() } else { r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(p)] || 'application/octet-stream' }); r.end(d) } }) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] || '/tmp/idcheck'; fs.mkdirSync(OUT, { recursive: true });
const LV = (process.argv[3] || '10,12,20,24,30,60,23').split(',').map(Number);
const VP = [[320, 568, 1], [360, 640, 1], [390, 664, 1], [1440, 900, 0]];
(async () => {
  await new Promise(r => srv.listen(0, r)); const PORT = srv.address().port;
  const browser = await chromium.launch(); let bad = 0;
  for (const [w, h, mob] of VP) {
    const ctx = await browser.newContext(mob ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } });
    const page = await ctx.newPage(); page.on('pageerror', e => { bad++; console.log('PAGEERROR', e.message) });
    await page.goto('http://localhost:' + PORT + '/'); await sleep(1300);
    await page.evaluate(() => { __game.closeModal(); for (const t of __game.TYPES) __game.S.seen[t] = true; __game.S.login.last = today(); __game.S.welcome3 = false; __game.S.unlocked = 200; __game.S.coins = 8888; refreshCoins && refreshCoins();
      __game.S.seenTw = new Proxy({}, { get: (o, k) => typeof k === 'string' && k.includes(':') ? true : o[k] });
      if (!(__game.TWISTS.pics || []).length) registerTwist('pics', { id: 'facedown', name: 'Face Down', ic: '🂠', col: '#e45bc4', desc: 'Some cards start face down until a neighbour pops' });
      if (!(__game.TWISTS.blocks || []).length) registerTwist('blocks', { id: 'stone', name: 'Pillars', ic: '🧱', col: '#e0703a', desc: 'Stone cells count as filled and never clear' }) });
    for (const n of LV) {
      await page.evaluate(n => { __game.closeModal(); __game.startLevel(n) }, n); await sleep(3000);
      const r = await page.evaluate(() => {
        const q = s => document.querySelector(s), R = e => e && e.getBoundingClientRect();
        const s = q('#psub'), t = q('#ptitle'), b = q('#board'), cs = getComputedStyle(b);
        const vis = [...s.children].filter(e => e.offsetWidth).map(e => e.innerText.replace(/\s+/g, ' ').trim()).join('|');
        const fy = parseFloat(cs.getPropertyValue('--fy')), fh = parseFloat(cs.getPropertyValue('--fh')), br = R(b);
        const fin = q('#play').classList.contains('idfin') || q('#play').classList.contains('idbon');
        const plateTop = br.top + fy - (fin ? 11 : 9), plateBot = br.top + fy + fh + (fin ? 11 : 9), ribTop = br.top + fy - 25;
        const coach = R(q('#coach')), tools = R(q('.toolbar'));
        const range = document.createRange(); range.selectNodeContents(t);
        return { sub: s.innerText.replace(/\s+/g, ' ').trim(), vis, cls: s.className, subOver: s.scrollWidth - s.clientWidth, titleOver: Math.round(range.getBoundingClientRect().width - t.clientWidth), tfs: getComputedStyle(t).fontSize,
          top: Math.round((fin ? ribTop : plateTop) - coach.bottom), bot: Math.round(tools.top - plateBot), vb: Math.round(innerHeight - plateBot) };
      });
      const flag = r.subOver > 1 || r.titleOver > 1 || /·\s*$/.test(r.vis) || (w < 700 ? r.top < 0 || r.bot < -2 : r.vb < 8);
      if (flag) bad++;
      console.log(`${flag ? 'BAD ' : 'ok  '}${w}x${h} L${n} sub="${r.vis}" [${r.cls}] subOver=${r.subOver} titleOver=${r.titleOver} fs=${r.tfs} gapTop=${r.top} gapTools=${r.bot} gapVp=${r.vb}`);
      await page.screenshot({ path: path.join(OUT, `${w}-L${n}.png`) });
    }
    await ctx.close();
  }
  console.log(bad ? 'FLAGS ' + bad : 'ALL OK');
  await browser.close(); srv.close();
})();
