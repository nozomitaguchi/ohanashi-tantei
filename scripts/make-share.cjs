// 共有画像（1200×630）を書き出す。SNS や LINE にリンクを貼ったときに出る絵。
//   assets/share.jpg        … index.html 用。ホームの 1 枚めと同じ言葉と、ねこの探偵（assets/hero-cat.webp）
//   assets/share-print.jpg  … print.html 用。文章題50の表紙の後ろに、パズルドリル1 と 4月号の 1 まいずつを重ねる
//
//   npm i --no-save playwright-core   （Chrome が入っていない場合は npx playwright install chromium）
//   node scripts/make-share.cjs
//
// 言葉や絵、プリントの見た目を変えたら作り直して、index.html と print.html にある share.jpg・share-print.jpg の
// ?v= を新しくする（SNS は古い画像を長く覚えている）。フォントは Google Fonts から読むので、ネットワークが要る。
const fs = require('node:fs'), path = require('node:path');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch { try { ({ chromium } = require('playwright')); } catch { console.error('playwright-core が見つかりません。npm i --no-save playwright-core を実行してください。'); process.exit(1); } }
const root = path.resolve(__dirname, '..');
const dataUrl = (buffer, type) => `data:${type};base64,${buffer.toString('base64')}`;

// X はカードの左下に サイト名のラベルを重ねるので、左下には何も置かない。
const card = ({ chip, title, lead, sub, art, css = '' }) => `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&display=block">
<style>
  *{box-sizing:border-box;margin:0}
  html,body{width:1200px;height:630px;overflow:hidden}
  body{position:relative;background:#FAF7F0;color:#1E2430;font-family:"Zen Maru Gothic",sans-serif}
  /* ホームと同じ、紙の上のうすい点 */
  body::before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(30,36,48,.07) 1.2px,transparent 1.4px);background-size:26px 26px}
  .glow{position:absolute;right:40px;top:70px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,#FBF1DA 0%,rgba(251,241,218,.6) 55%,rgba(251,241,218,0) 72%)}
  .words{position:absolute;left:80px;top:0;height:630px;width:620px;display:flex;flex-direction:column;justify-content:center;padding-bottom:30px}
  .chip{align-self:flex-start;padding:8px 20px;border-radius:999px;background:#FBF1DA;color:#8A5B00;font-size:25px;font-weight:700;letter-spacing:.06em}
  h1{margin-top:26px;font-size:100px;line-height:1.1;font-weight:900;letter-spacing:.03em;white-space:nowrap}
  .lead{margin-top:26px;font-size:39px;font-weight:700;letter-spacing:.04em;white-space:nowrap}
  .sub{margin-top:18px;font-size:25px;line-height:1.55;font-weight:500;letter-spacing:.05em;color:#4F5665;white-space:nowrap}
  ${css}
</style></head><body>
  <div class="glow"></div>
  <div class="words">
    <span class="chip">${chip}</span>
    <h1>${title}</h1>
    <p class="lead">${lead}</p>
    <p class="sub">${sub}</p>
  </div>
  ${art}
</body></html>`;

// プリントの紙面を、print.html から そのまま写す（PDF と同じ見た目）。
async function sheets(browser, picks) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 1400 }, deviceScaleFactor: 1 });
  const shots = [];
  for (const [issue, index] of picks) {
    await page.goto('file://' + path.join(root, 'print.html') + `?issue=${issue}&doc=work`);
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); OTPrint.fitAll(document); await new Promise(r => setTimeout(r, 200)); });
    const sheet = (await page.$$('.sheet'))[index];
    if (!sheet) throw new Error(`${issue} の ${index + 1} ページめが ありません。`);
    shots.push(dataUrl(await sheet.screenshot(), 'image/png'));
  }
  await page.close();
  return shots;
}

async function write(browser, name, html) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'networkidle' });
  const missing = await page.evaluate(async () => {
    const fonts = ['900 100px "Zen Maru Gothic"', '700 39px "Zen Maru Gothic"', '500 25px "Zen Maru Gothic"'];
    await Promise.all(fonts.map(f => document.fonts.load(f, document.body.textContent)));
    await Promise.all([...document.images].map(i => i.decode()));
    return fonts.filter(f => !document.fonts.check(f, 'お探、'));
  });
  if (missing.length) throw new Error(`フォントが読みこめていません: ${missing.join(', ')}`);
  const wide = await page.evaluate(() => [...document.querySelectorAll('.words > *')].filter(e => e.getBoundingClientRect().right > 700).map(e => e.textContent));
  if (wide.length) throw new Error(`${name}: 言葉が 絵に かかっています: ${wide.join(' / ')}`);
  const file = path.join(root, 'assets', name);
  await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
  await page.close();
  console.log(`${path.relative(root, file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }).catch(() => chromium.launch());
  try {
    await write(browser, 'share.jpg', card({
      chip: '小１の 文章題', title: 'おはなし探偵', lead: 'おはなしの中に、ヒントがある。',
      sub: 'よんで、式をつくって、考える。<br>ふりがなと 読み聞かせ音声つき',
      css: '.cat{position:absolute;right:6px;top:92px;width:600px;height:450px}',
      art: `<img class="cat" src="${dataUrl(fs.readFileSync(path.join(root, 'assets', 'hero-cat.webp')), 'image/webp')}" alt="">`
    }));
    const [cover, maze, count] = await sheets(browser, [['bunshodai-50', 0], ['drill-01', 1], ['2027-04', 16]]);
    await write(browser, 'share-print.jpg', card({
      chip: '無料の PDF・A4', title: 'おはなし探偵<br>プリント', lead: 'えんぴつで、じっくり 考える。',
      sub: '文章題・読みとり・推理パズル。<br>解答例と 声かけガイドつき',
      css: `h1{font-size:84px;line-height:1.16}
  .lead{font-size:35px}
  .glow{right:10px;top:30px;width:600px;height:600px}
  .sheet{position:absolute;width:300px;height:424px;border-radius:5px;background:#fff;box-shadow:0 1px 2px rgba(30,36,48,.16),0 14px 34px rgba(30,36,48,.16)}
  .maze{left:664px;top:84px;transform:rotate(-8deg)}
  .count{left:880px;top:84px;transform:rotate(8deg)}
  .cover{left:772px;top:118px;transform:rotate(-1deg)}`,
      art: `<img class="sheet maze" src="${maze}" alt=""><img class="sheet count" src="${count}" alt=""><img class="sheet cover" src="${cover}" alt="">`
    }));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
  await browser.close();
})();
