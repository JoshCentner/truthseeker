// Photographs every prototype at phone size and measures the PHONE and PRIVATE gates.
// Needs Playwright on this machine (npm i -g playwright). It is not a project dependency.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
let pw; for (const p of ['playwright', path.join(execSync('npm root -g').toString().trim(), 'playwright')]) try { pw = require(p); break; } catch {}
if (!pw) throw new Error('Playwright not found: npm i -g playwright');
const here = __dirname, out = path.join(here, 'screens'); fs.mkdirSync(out, { recursive: true });
const only = process.argv[2];
const pages = fs.readdirSync(path.join(here, 'prototypes')).filter(f => f.endsWith('.html') && f !== 'index.html' && (!only || f.startsWith(only)));
const probe = () => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width && r.height && s.visibility !== 'hidden' && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0; };
  const small = new Set(), tiny = new Set(); let words = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const p = w.currentNode.parentElement, t = w.currentNode.textContent.trim(); if (!t || /SCRIPT|STYLE/.test(p.tagName) || !vis(p)) continue; words += t.split(/\s+/).length;
    let k = 1; const svg = p.closest('svg'); if (svg && p.getScreenCTM) k = p.getScreenCTM().a; if (parseFloat(getComputedStyle(p).fontSize) * k < 12.95) small.add(t.slice(0, 30)); }
  document.querySelectorAll('a,button,input:not([disabled]),[role=button],[role=option]').forEach(e => { if (!vis(e)) return; const r = e.getBoundingClientRect(); const inline = e.tagName === 'A' && getComputedStyle(e).display === 'inline'; if ((r.width < 43.5 || r.height < 43.5) && !inline) tiny.add((e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30) + ` ${r.width | 0}x${r.height | 0}`); });
  return { words, screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1), sideways: document.documentElement.scrollWidth > innerWidth, textUnder13: [...small], targetsUnder44: [...tiny] };
};
(async () => {
  const b = await pw.chromium.launch(), res = {};
  for (const f of pages) {
    const n = f.replace('.html', ''), url = 'file://' + path.join(here, 'prototypes', f); res[n] = {};
    for (const width of [390, 320]) {
      const errs = [], ext = []; const p = await b.newPage({ viewport: { width, height: width === 390 ? 844 : 640 }, deviceScaleFactor: width === 390 ? 1.5 : 1 });
      p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (/^https?:/.test(r.url())) ext.push(r.url()); });
      const snap = async name => { await p.waitForTimeout(1900); (res[n][width] ??= {})[name] = await p.evaluate(probe); if (width === 390) await p.screenshot({ path: path.join(out, `${n}-${name}.jpg`), type: 'jpeg', quality: 72 }); };
      await p.goto(url); await snap('1-home');
      if (width === 390) { await p.click('#find'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `${n}-2-find-all.jpg`), type: 'jpeg', quality: 72 }); await p.fill('#find', 'wall'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `${n}-2-find.jpg`), type: 'jpeg', quality: 72 }); await p.click('[data-id=wall]'); } else await p.goto(url + '#wall');
      await snap('3-claim');
      if (await p.$('.dots #n, .ctl #n')) { let i = 0; while (await p.$('#n[aria-label=Next]') && i++ < 6) { await p.click('#n'); await snap('3-claim-' + String.fromCharCode(97 + i)); } }
      else { const t = await p.$('[data-s=against],[data-r=against],[data-k=c0],[data-c="wall:0"],[data-k="against:0"]'); if (t) { await t.click(); await snap('4-clue'); } }
      await p.goto('about:blank'); await p.goto(url + '#half16'); await snap('5-two-for'); if (width === 390) { await p.goto('about:blank'); await p.goto(url + '#both'); await snap('6-parts'); await p.goto('about:blank'); await p.goto(url + '#how'); await snap('7-how'); if (n[0] >= 'f') for (const x of 'bcdef') { await p.click('#n'); await snap('7-how-' + x); } }
      res[n][width].errors = errs; res[n][width].outsideRequests = ext; await p.close();
    }
  }
  await b.close();
  const file = path.join(here, 'measurements.json'), old = only && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
  fs.writeFileSync(file, JSON.stringify({ ...old, ...res }, null, 1));
  for (const [n, r] of Object.entries(res)) for (const [w, v] of Object.entries(r)) for (const [s, x] of Object.entries(v)) if (Array.isArray(x) ? x.length : (x.sideways || x.textUnder13.length || x.targetsUnder44.length)) console.log(n, w, s, JSON.stringify(x));
  for (const [n, r] of Object.entries(res)) console.log(n, 'words home/claim', r[390]['1-home'].words, r[390]['3-claim'].words, 'screens', r[390]['3-claim'].screens);
})();
