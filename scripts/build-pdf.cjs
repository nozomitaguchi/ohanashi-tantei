// プリントと解答ガイドの PDF を pdf/ に書き出す。
//   npm i --no-save playwright-core   （Chrome が入っていない場合は npx playwright install chromium）
//   node scripts/build-pdf.cjs [2027-04 pre-2027-01 ...]
// print.html を開いて印刷するだけなので、画面のプレビューと同じ見た目になる。
// OT_FONTSOURCE に @fontsource の場所を渡すと、Google Fonts の代わりに手元のフォントを使う（オフライン用）。
// ○ ★ → ① などの記号と、ガイドのページ番号の行は、パソコンに入っている Noto Sans CJK JP で描く（Ubuntu なら fonts-noto-cjk と fonts-noto-cjk-extra）。
// 入っていないと ほかのフォントで代用されるので、作ったあとに pdffonts で NotoSansCJKjp になっているかを確かめる。
const fs = require('node:fs'), path = require('node:path');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch { try { ({ chromium } = require('playwright')); } catch { console.error('playwright-core が見つかりません。npm i --no-save playwright-core を実行してください。'); process.exit(1); } }
const root = path.resolve(__dirname, '..'), out = path.join(root, 'pdf');
const wanted = process.argv.slice(2);
const fontDir = process.env.OT_FONTSOURCE;
const FONTS = [['Klee One', 'klee-one', [400, 600]], ['Zen Maru Gothic', 'zen-maru-gothic', [500, 700, 900]], ['Noto Sans JP', 'noto-sans-jp', [400, 500, 700]]];

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }).catch(() => chromium.launch());
  const page = await browser.newPage();
  if (fontDir) {
    await page.route('https://fonts.googleapis.com/**', route => route.fulfill({
      contentType: 'text/css',
      body: FONTS.flatMap(([family, pkg, weights]) => weights.flatMap(w => ['japanese', 'latin'].map(sub =>
        `@font-face{font-family:'${family}';font-weight:${w};font-style:normal;src:url(https://fonts.gstatic.com/local/${pkg}/files/${pkg}-${sub}-${w}-normal.woff2) format('woff2');${sub === 'latin' ? 'unicode-range:U+0000-00FF;' : ''}}`))).join('\n')
    }));
    await page.route('https://fonts.gstatic.com/local/**', route => route.fulfill({ path: path.join(fontDir, new URL(route.request().url()).pathname.replace('/local/', '')), contentType: 'font/woff2' }));
  }
  fs.mkdirSync(out, { recursive: true });
  await page.goto('file://' + path.join(root, 'print.html'));
  const issues = (await page.evaluate(() => OTPrint.ISSUES.map(i => ({ id: i.id, was: i.was, label: i.label, grade: i.grade || '小1' })))).filter(i => !wanted.length || wanted.includes(i.id));
  let problems = 0;
  const ROOMY = 45;   // これより 下が あいて いたら 知らせる（mm。README「紙面のきまり」）
  for (const issue of issues) for (const doc of ['work', 'guide']) {
    await page.goto('file://' + path.join(root, 'print.html') + `?issue=${issue.id}&doc=${doc}`);
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); OTPrint.fitAll(document); await new Promise(r => setTimeout(r, 50)); });
    const report = await page.evaluate(doc => ({
      fonts: (doc === 'guide' ? ['500 12px "Noto Sans JP"', '700 12px "Zen Maru Gothic"'] : ['600 12px "Klee One"', '700 12px "Zen Maru Gothic"']).filter(f => !document.fonts.check(f, 'あ漢1')),
      over: [...document.querySelectorAll('.sheet')].map((s, i) => {
        const body = s.querySelector('.body'), foot = s.querySelector('.sf');
        const cut = Math.max(s.scrollHeight - s.clientHeight, body ? body.scrollHeight - body.clientHeight : 0, s.scrollWidth - s.clientWidth);
        const wide = [...s.querySelectorAll('.body *')].some(e => e.getBoundingClientRect().right > s.getBoundingClientRect().right - 30);
        const free = body && foot ? Math.round((foot.getBoundingClientRect().top - Math.max(...[...body.children].map(c => c.getBoundingClientRect().bottom), body.getBoundingClientRect().top)) * 297 / s.getBoundingClientRect().height) : 0;   // 下に あまった 高さ（mm）
        return { page: i + 1, title: s.dataset.title, cut, wide, free, fs: s.style.getPropertyValue('--fs') || (s.classList.contains('tight') ? 'tight' : '') };
      })
    }), doc);
    if (report.fonts.length) { problems++; console.warn(`  ! フォントが読みこめていません: ${report.fonts.join(', ')}`); }
    for (const o of report.over) {
      if (o.cut > 1 || o.wide) { problems++; console.warn(`  ! ${issue.id} p${o.page}「${o.title}」が はみ出しています（たて ${o.cut}px${o.wide ? '・よこ' : ''}）`); }
      else if (process.env.OT_VERBOSE) console.log(`    p${o.page} 余白 ${o.free}mm ${o.fs} ${o.title}`);
      if (o.free >= ROOMY) console.log(`    ${issue.id} p${o.page}「${o.title}」は 下が ${o.free}mm あいています（問題を 足すか、ほかの 形に）`);
    }
    const file = path.join(out, `ohanashi-tantei-print-${issue.id}${doc === 'guide' ? '-guide' : ''}.pdf`);
    await page.pdf({
      path: file, format: 'A4', printBackground: true, preferCSSPageSize: true,
      displayHeaderFooter: doc === 'guide', headerTemplate: '<span></span>',
      footerTemplate: `<div lang="ja" style="width:100%;text-align:center;font-size:7.5pt;color:#8A909C;font-family:'Noto Sans CJK JP','Hiragino Sans','Yu Gothic',sans-serif">おはなし探偵プリント ${issue.grade}・${issue.label}　解答例・声かけガイド　<span class="pageNumber"></span> / <span class="totalPages"></span></div>`
    });
    if (issue.was) fs.copyFileSync(file, file.replace(issue.id, issue.was));   // id が かわった 号は、前の 名前でも 同じ PDF を おく（前の アドレスを ひらいた 人の ため）
    console.log(`${path.relative(root, file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
  }
  await browser.close();
  if (problems) { console.error(`${problems} 件の問題があります。`); process.exit(1); }
})();
