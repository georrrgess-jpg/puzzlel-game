// Screenshots for the level identity package (named levels, world skins, twist cards, map nodes).
// Usage: NODE_PATH=$(npm root -g) node tools/idshots.cjs <outdir> [phone|desk] [only]
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end() } else { r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(p)] || 'application/octet-stream' }); r.end(d) } }) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] || '/tmp/idshots'; fs.mkdirSync(OUT, { recursive: true });
const kinds = (process.argv[3] || 'phone,desk').split(','), only = process.argv[4];
(async () => {
  await new Promise(r => srv.listen(0, r)); const PORT = srv.address().port;
  const browser = await chromium.launch();
  for (const k of kinds) {
    const ctx = await browser.newContext(k === 'phone' ? { ...devices['iPhone 13'], deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage(); page.on('pageerror', e => console.log('PAGEERROR', e.message));
    await page.goto('http://localhost:' + PORT + '/'); await sleep(1200);
    await page.evaluate(() => {
      __game.closeModal(); for (const t of [...__game.TYPES, 'jigsaw', 'crossword']) __game.S.seen[t] = true; __game.S.login.last = today(); __game.S.welcome3 = false; __game.S.jig.intro = true; __game.S.cw.intro = true;
      // stand-in twists when the mode files have none registered yet
      const fake = { arrows: [['ice', 'Frost', '🧊', '#3fb8ff', 'Frozen tiles need one tap to crack first'], ['rocks', 'Boulders', '🪨', '#9a8a7a', 'Boulders block the way and never move']],
        tubes: [['cork', 'Corks', '🍾', '#d08a3a', 'A corked tube opens once another tube is sorted'], ['mystery', 'Secrets', '❓', '#8b5cf6', 'Hidden layers show when they reach the top']],
        merge: [['stones', 'Stones', '🪨', '#8a90a8', 'Merge beside a stone to chip it away']], blocks: [['stone', 'Pillars', '🧱', '#e0703a', 'Stone cells count as filled and never clear']],
        threads: [['comet', 'Comets', '☄️', '#ff8a3a', 'Each thread can only be drawn the way it points']], pics: [['facedown', 'Face Down', '🂠', '#e45bc4', 'Some cards start face down until a neighbour pops']] };
      for (const t of __game.TYPES) if (!(__game.TWISTS[t] || []).length) for (const [id, name, ic, col, desc] of fake[t] || []) registerTwist(t, { id, name, ic, col, desc, noun: name });
      __game.S.unlocked = 23; for (let n = 1; n < 23; n++) if (n < 13 || n > 14) __game.S.stars[n] = 1 + (n % 3);
    });
    const shot = async name => { if (only && !name.includes(only)) return; await page.screenshot({ path: path.join(OUT, `${k}-${name}.png`) }); console.log('shot', k, name) };
    const play = async (n, wait = 700) => { await page.evaluate(n => { __game.closeModal(); __game.startLevel(n) }, n); await sleep(wait) };
    // map
    await page.evaluate(() => __game.show('map')); await sleep(1300); await shot('map');
    await page.evaluate(() => { const w = document.querySelector('#mapwrap'), c = document.querySelector('.chapter[data-w="2"]'); w.scrollTop = c.offsetTop - 60 }); await sleep(500); await shot('map-w3');
    await page.evaluate(() => document.querySelector('.node[data-n="19"]').click()); await sleep(300);
    await page.evaluate(() => { const w = document.querySelector('#mapwrap'); document.querySelector('.node[data-n="20"]').scrollIntoView({ block: 'center' }) }); await sleep(400); await shot('map-boss');
    await page.evaluate(() => document.querySelector('.idatlasb') && document.querySelector('.idatlasb').click()); await sleep(700); await shot('atlas');
    await page.evaluate(() => __game.closeModal());
    // home
    await page.evaluate(() => __game.show('home')); await sleep(900); await shot('home');
    // levels: a plain one, a twist debut, a twist level, a finale, a bonus
    const lv = await page.evaluate(() => { const g = __game, o = {}; for (let n = 13; n < 200; n++) { const t = g.twistFor(n); if (t && t.debut && !o.debut) o.debut = n; if (t && !t.debut && !o.tw && n % 12 && n % 10) o.tw = n; if (!t && !o.plain && n % 12 && n % 10) o.plain = n } o.fin = 24; o.bon = 30; o.ember = 63; return o });
    console.log(JSON.stringify(lv));
    await page.evaluate(lv => { for (const k of ['debut', 'tw', 'plain', 'fin', 'bon']) delete __game.S.stars[lv[k]] }, lv);
    await play(lv.plain, 650); await shot('intro-plain'); await sleep(2200); await shot('play-plain');
    await play(lv.debut, 900); await shot('debut');
    await page.evaluate(() => document.querySelector('#modal .mbtns .btn').click()); await sleep(800); await shot('debut-after');
    await play(lv.tw, 750); await shot('intro-twist'); await sleep(2400); await shot('play-twist');
    await play(lv.fin, 800); await shot('intro-fin'); await sleep(2600); await shot('play-fin');
    await play(lv.bon, 800); await shot('intro-bon'); await sleep(2600); await shot('play-bon');
    for (const n of [lv.ember, 41, 90, 101, 112, 125]) { await play(n, 2900); await shot('play-L' + n) }
    await page.evaluate(n => { __game.S.stars[n] = 2; __game.startLevel(n) }, lv.tw); await sleep(350); await shot('replay-chip');
    await ctx.close();
  }
  await browser.close(); srv.close();
})();
