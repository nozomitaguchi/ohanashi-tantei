// 読み上げの点検（画面）：台本の「光らせる場所」と番号が、ほんとうの画面にあるか。正しく といた ときに、かならず 正解に なるかも 見る。
//   npm i --no-save playwright-core
//   node scripts/check-voice-screen.cjs [2027-04 drill-01 … 文章題]   （何もつけなければ、ぜんぶ）
// 文章題50問の3つのステップと答え合わせ、プリントのおはなし・問題・答え合わせ（正しいとき、まちがえたとき）・ほうこくタイムを、ぜんぶ開いて見る。
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch { try { ({ chromium } = require('playwright')); } catch { console.error('playwright-core が見つかりません。npm i --no-save playwright-core を実行してください。'); process.exit(1); } }
const root = path.resolve(__dirname, '..'), wanted = process.argv.slice(2);

// play.js の中の問題を外から進めるための口を、読みこむときだけ足す
const HOOK = ['    step();\n  }\n  window.OTPlay', `    window.__sheet = { count: steps.length, open: i => { pos = i; step(); }, self: () => widget.self, report,
      right: () => { widget.solve && widget.solve(); const ok = widget.ready() && widget.correct(); grade(steps[pos]); return ok; }, wrong: () => { const c = widget.correct; widget.correct = () => false; grade(steps[pos]); widget.correct = c; } };\n    step();\n  }\n  window.OTPlay`];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = path.join(root, name === '/' ? 'index.html' : name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(file);
  if (name === '/play.js') { const s = body.toString(); if (s.split(HOOK[0]).length !== 2) throw new Error('play.js の形が変わったので、HOOK を直してください'); body = s.replace(HOOK[0], () => HOOK[1]); }
  r.writeHead(200, { 'Content-Type': TYPE[path.extname(file)] || 'application/octet-stream' }); r.end(body);
});

// ブラウザの中で動く。台本を画面にわたすところ（OTVoice.scope）で、場所と番号を見る
async function look(ids) {
  const bad = new Set(), next = () => new Promise(r => setTimeout(r, 0)); let where = '', screens = 0, segs = 0;
  const scope = OTVoice.scope, close = () => document.querySelector('dialog')?.remove();
  OhanashiUI.settle = () => {}; OhanashiUI.playViewTransition = () => {};
  OTVoice.scope = (root, list, button) => {
    screens++;
    if (!button) bad.add(`${where}　「きく」ボタンがない`);
    for (const s of list) {
      segs++; const el = s.sel ? root.querySelector(s.sel) : root;
      if (!el) bad.add(`${where}　場所がない ${s.sel} ← ${s.m.slice(0, 30)}`);
      else if (s.no && el.querySelector('.choice-no') && el.querySelector('.choice-no').textContent.trim() !== String(s.no)) bad.add(`${where}　番号がちがう ${s.no} ← ${el.textContent.trim().slice(0, 20)}`);
      else if (!s.no && el.matches('.ot-choice-btn') && el.querySelector('.choice-no')) bad.add(`${where}　番号を読まない ${el.textContent.trim().slice(0, 20)}`);
    }
    return scope(root, list, button);
  };
  if (ids.includes('文章題')) {
    where = 'ホーム'; go([]); levels.forEach((_, i) => { where = 'レベル' + (i + 1); chooseLevel(i + 1); });
    for (const [i, q] of questions.entries()) {
      where = `文章題${i + 1}`; start([i]);
      for (const n of [0, 1, 2]) {
        step = n; if (n) formula = expectedFormula(q); selected = null; renderStep();
        for (const right of [false, true]) { selected = n === 0 ? (right ? q.target : (q.target + 1) % q.ask.length) : right ? q.a : q.a + 1; const keep = formula; if (n === 1 && !right) formula = [...formula].reverse().map(v => v === '＋' ? '−' : v === '−' ? '＋' : v); where = `文章題${i + 1} 答え合わせ${n + 1}${right ? '○' : '×'}`; checkAnswer(); close(); formula = keep; solved = false; }
      }
    }
    where = '文章題 ほうこく'; results = [{ helped: false }]; finish();
  }
  for (const issue of OTPrint.ISSUES.filter(i => ids.includes(i.id))) {
    where = issue.id + ' 一覧'; OTPlay.issuePage(issue.id);
    for (let i = 0; i < OTPrint.flat(issue).length; i++) {
      const at = `${issue.id}:${i + 1}`; where = at + ' おはなし'; OTPlay.play(issue, i);
      for (let k = 0; k < __sheet.count; k++) {
        where = `${at} もんだい${k + 1}`; __sheet.open(k); if (__sheet.self()) continue;
        where += ' ×'; __sheet.wrong(); close(); where = where.replace('×', '○'); if (!__sheet.right()) bad.add(where + '　正しく といても 正解に ならない'); close();
      }
      where = at + ' ほうこく'; __sheet.report(); await next();
    }
  }
  return { bad: [...bad], screens, segs };
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`, browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }).catch(() => chromium.launch());
  const open = async () => { const page = await browser.newPage({ viewport: { width: 1024, height: 768 } }), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await page.goto(url); return { page, errors }; };
  const first = await open(), all = ['文章題', ...await first.page.evaluate(() => OTPrint.ISSUES.filter(i => !i.autoRuby).map(i => i.id))], ids = wanted.length ? wanted : all; await first.page.close();
  const unknown = ids.filter(i => !all.includes(i)); if (unknown.length) { console.error('ない名前: ' + unknown.join(' ') + '（' + all.join(' ') + '）'); process.exit(1); }
  const queue = [...ids], bad = []; let screens = 0, segs = 0;
  await Promise.all(Array.from({ length: Math.min(3, ids.length) }, async () => {
    for (let id; (id = queue.shift());) { const { page, errors } = await open(), r = await page.evaluate(look, [id]); screens += r.screens; segs += r.segs; bad.push(...r.bad, ...errors.map(e => `${id}　エラー ${e}`)); await page.close(); }
  }));
  await browser.close(); server.close();
  if (bad.length) { console.error(`${bad.length} 件の問題があります。\n` + bad.slice(0, 40).map(x => '  ' + x).join('\n')); process.exit(1); }
  console.log(`${ids.join('、')}：${screens}の画面とカード、${segs}の文の場所と番号を確認しました。`);
})();
