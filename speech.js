/* おはなし探偵 — よみあげの 台本
 * 画面に 出て いる ことばを、声に 出して 読む 文に なおす。もじを 読むのが むずかしい 子も、耳で きいて とけるように する。
 * ブラウザ（voice.js・play.js・app.js）と Node（scripts/voice/lines.cjs・check-voice.cjs）の 両方で 使うので、画面の DOM には さわらない。
 *
 * 文の 形は 3つ ある。
 *   しるしつき … プリントの データと 同じ 書きかた（[漢字|よみ]、{アイコン}、__）。画面の 文は まず この 形に そろえる。
 *   録音の 文 … kana(文)。漢字を 読みに、数を「はっこ」「よにん」に、＋を「たす」に ひらく。録音の ファイルも この 文から きめる（key）。
 *   端末の 文 … device(文)。録音が ない ときに、端末の 日本語音声に わたす。読みまちがえやすい ことばだけを かなに する。
 *
 * 台本は「ひとくぎり」の ならび。ひとくぎり = { m: しるしつきの 文, sel: 光らせる 場所, no: 番号, help: 使いかたの 説明か }
 * no が あると「1ばん、」を つけて 読む。画面の 選択肢の 番号と 同じ。 */
(function (root) {
  'use strict';
  const P = root.OTPrint;

  /* ---------- 数と 助数詞 ---------- */
  const NUM = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  function kanaNumber(n) {
    if (n === 0) return 'ゼロ';
    if (n >= 10000) return String(n);
    const k = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, o = n % 10;
    const thousands = k ? ({ 1: '', 3: 'さん', 8: 'はっ' }[k] ?? NUM[k]) + (k === 3 ? 'ぜん' : 'せん') : '';
    const hundreds = h ? ({ 1: '', 3: 'さん', 6: 'ろっ', 8: 'はっ' }[h] ?? NUM[h]) + ({ 3: 'びゃく', 6: 'ぴゃく', 8: 'ぴゃく' }[h] || 'ひゃく') : '';
    return thousands + hundreds + (t ? (t > 1 ? NUM[t] : '') + 'じゅう' : '') + NUM[o];
  }
  // 1・6・8・10（と 20、30…）で「っ」に なる 形：いっこ、ろっこ、はっこ、じゅっこ
  function sokuon(n) {
    const over = n - n % 100, t = Math.floor(n % 100 / 10), o = n % 10;
    if (over && !t && !o) return null;   // 100は 助数詞ごとに counted で きめる（ひゃっこ・ひゃくてん）
    const head = (over ? kanaNumber(over) : '') + (t ? (t > 1 ? NUM[t] : '') + 'じゅう' : '');
    if (o === 0) return head.replace(/じゅう$/, 'じゅっ');
    return { 1: head + 'いっ', 6: head + 'ろっ', 8: head + 'はっ' }[o];
  }
  const P_ROW = { 'ほん': 'ぽん', 'ひき': 'ぴき', 'ふん': 'ぷん', 'はい': 'ぱい' };
  const B_ROW = { 'ほん': 'ぼん', 'ひき': 'びき', 'はい': 'ばい' };
  function counted(n, c) {
    const plainForm = kanaNumber(n) + c;
    if (n === 0 && /^(?:てん|ふん|ぷん|じ)$/.test(c)) return 'れい' + c.replace('ぷ', 'ふ');   // 0てん・0ふん
    switch (c) {
      case 'こ': case 'かい': case 'かいめ':   // いっこ・ろっこ・はっこ・じゅっこ・ひゃっこ
        if (n && n % 100 === 0) return kanaNumber(n).replace(/く$/, 'っ') + c;
        return sokuon(n) ? sokuon(n) + c : plainForm;
      case 'さつ': case 'てん': case 'つう': case 'しゅうかん': case 'しゅう':   // いっさつ・はっさつ・じゅっさつ。6は「っ」に ならない（ろくさつ・ろくてん）
        return n % 10 !== 6 && sokuon(n) ? sokuon(n) + c : plainForm;
      case 'かげつ': case 'きょく': return sokuon(n) ? sokuon(n) + c : plainForm;   // いっかげつ・ろっかげつ、じゅういっきょく
      case 'くみ': return n % 10 === 0 && sokuon(n) ? sokuon(n) + c : plainForm;   // じゅっくみ。「1くみ」は 教室の「いちくみ」。ひとまとまりの ときは、データに「ひとくみ」と 書く
      case 'ほん': case 'ぼん': case 'ぽん': case 'ひき': case 'びき': case 'ぴき': case 'ふん': case 'ぷん': case 'はい': case 'ばい': case 'ぱい': {
        const base = { 'ぼん': 'ほん', 'ぽん': 'ほん', 'びき': 'ひき', 'ぴき': 'ひき', 'ぷん': 'ふん', 'ばい': 'はい', 'ぱい': 'はい' }[c] || c;
        if (n && n % 100 === 0) return kanaNumber(n).replace(/く$/, 'っ') + P_ROW[base];
        if (sokuon(n)) return sokuon(n) + P_ROW[base];
        if (n % 10 === 3 && B_ROW[base]) return kanaNumber(n) + B_ROW[base];
        if ((n % 10 === 3 || n % 10 === 4) && base === 'ふん') return kanaNumber(n) + 'ぷん';   // さんぷん・よんぷん
        return kanaNumber(n) + base;
      }
      case 'じ': return n % 10 === 4 && n < 10 ? 'よじ' : n === 7 ? 'しちじ' : n === 9 ? 'くじ' : plainForm;
      case 'がつ': return { 4: 'しがつ', 7: 'しちがつ', 9: 'くがつ' }[n] || plainForm;
      case 'にん': return n === 1 ? 'ひとり' : n === 2 ? 'ふたり' : n % 10 === 4 ? kanaNumber(n).replace(/よん$/, 'よ') + c : plainForm;
      case 'つぶ': return n === 1 ? 'ひとつぶ' : n === 2 ? 'ふたつぶ' : n % 10 === 0 && sokuon(n) ? sokuon(n) + 'つぶ' : plainForm;
      case 'つぶん': return counted(n, 'つ') + 'ぶん';   // 花 3つぶん
      case 'マス': case 'ます': return ({ 1: 'ひと', 2: 'ふた' }[n] || kanaNumber(n)) + c;
      case 'か': return { 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' }[n] || null;
      case 'にち': return counted(n, 'か') || plainForm.replace(/きゅうにち$/, 'くにち');   // 4日（よっか）・7日（なのか）・29日（にじゅうくにち）。1日は いちにち（「3月1日」だけ ついたち）
      case 'つ': return { 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ', 10: 'とお' }[n] || plainForm;
      case 'きれ': return n === 1 ? 'ひときれ' : n === 2 ? 'ふたきれ' : n === 4 ? 'よきれ' : plainForm;
      case 'ねん': case 'ねんせい': case 'ねんかん': case 'えん':   // 4ねん・4えん・14えん は「よ」
        return n % 10 === 4 ? kanaNumber(n).replace(/よん$/, 'よ') + c : plainForm;
      case 'まい': case 'わ': case 'ページ': case 'れつ':
      case 'だん': case 'だんめ': case 'ばん': case 'ばんめ': case 'りょう': case 'もん':
        return plainForm;
      default: return null;
    }
  }
  const COUNTER_WORDS = ['かげつ', 'きょく', 'しゅうかん', 'しゅう', 'ねんせい', 'ねんかん', 'ねん', 'つぶん', 'つぶ', 'マス', 'ます', 'かいめ', 'だんめ', 'ばんめ', 'ページ', 'りょう', 'こ', 'かい', 'さつ', 'てん', 'ほん', 'ぼん', 'ぽん', 'ひき', 'びき', 'ぴき', 'ふん', 'ぷん', 'はい', 'ばい', 'ぱい',
    'じ', 'がつ', 'にん', 'つう', 'つ', 'まい', 'わ', 'きれ', 'えん', 'にち', 'くみ', 'れつ', 'だん', 'ばん', 'もん'];
  const COUNTER_RE = new RegExp('(\\d+)(' + COUNTER_WORDS.sort((a, b) => b.length - a.length).join('|') + ')', 'g');
  const numbersToKana = text => text.replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
    .replace(/(\d+がつ、?\s*)1にち/g, '$1ついたち')
    .replace(COUNTER_RE, (all, n, c) => counted(Number(n), c) || all)
    .replace(/(\d+)か(?=[はにのも、])/g, (all, n) => counted(Number(n), 'か') || all)   // 「5かは」（5日）
    .replace(/\d+/g, n => kanaNumber(Number(n)));   // のこりの 数（「0の マス」など）

  /* ---------- 画面の 文 → しるしつきの 文 ---------- */
  // 文章題と アプリの ことばは、ふりがなを 辞書（readings.js）で つけて いる。同じ 辞書で しるしを つける。
  const mark = text => String(text == null ? '' : text).replace(root.OT_READINGS.pattern, m => `[${m}|${root.OT_READINGS.words[m]}]`);
  // 画面用に 組んだ HTML（こたえの 行など）を、しるしつきの 文に もどす。
  const unescape = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const fromHTML = html => unescape(String(html)
    .replace(/<svg[^>]*aria-label="([^"]*)"[^>]*>[\s\S]*?<\/svg>/g, '\u0001$1\u0001')
    .replace(/<ruby>([^<]*)<rt>([^<]*)<\/rt><\/ruby>/g, '[$1|$2]')
    .replace(/（<i><\/i>）/g, '__').replace(/<br\s*\/?>/g, '。').replace(/<[^>]+>/g, '').replace(/\u200b/g, '')
    .replace(/\u0001([^\u0001]*)\u0001\s*/g, (all, name, at, str) => str.startsWith(name, at + all.length) ? '' : ` ${name} `));   // 絵の すぐ あとに おなじ 名前が 書いて ある ときは、1回だけ 読む

  /* ---------- しるしつきの 文 → 声に 出す 文 ---------- */
  const LETTER = { A: 'エー', B: 'ビー', C: 'シー', D: 'ディー', E: 'イー' };
  const CIRC = '①②③④⑤⑥⑦⑧⑨⑩';
  // すすむ むきの やじるし。1つだけの「→」は「つぎは」の しるしなので、2つ いじょう ならんだ ときだけ「みぎ、みぎ」と 読む。
  const ARROW = { '→': 'みぎ', '←': 'ひだり', '↑': 'うえ', '↓': 'した' };
  // かっこの あな。「（　）こ」は「なんこ」、「＝（　）です」は「いくつですか」のように、きく 言いかたに かえる。
  const ASK_COUNTER = { 'こ': 'なんこ', 'にん': 'なんにん', 'ひき': 'なんびき', 'ほん': 'なんぼん', 'まい': 'なんまい', 'じ': 'なんじ', 'ふん': 'なんぷん', 'てん': 'なんてん', 'さつ': 'なんさつ', 'えん': 'なんえん', 'つぶ': 'なんつぶ' };
  // じの あな（は・を・へ、かぞえかた、ことばの なかの 1もじ）は、そこで ひといき おく。「ほん__ よみます」→「ほん、なになに、よみます」、「き__いに」→「き、なに、いに」
  const KANA = '[ぁ-んァ-ヶー]', letterHole = new RegExp(`${KANA}__|\\d__(?=\\s)|^[^\\d]*__(?!(?:ずつ|こ|にん|ひき|ほん|まい|じ|ふん|てん|さつ|えん|つぶ|つ)(?:[と、。\\s]|です|$))${KANA}[^\\d]*$`);
  const letterHoles = s => s.replace(new RegExp(`(${KANA})__(?=${KANA})`, 'g'), '$1、なに、').replace(new RegExp(`(${KANA}|\\d)__\\s*`, 'g'), '$1、なになに、').replace(/__/g, 'なに、');
  function blanks(s) {
    if (!s.includes('__')) return s;
    if (letterHole.test(s)) return letterHoles(s);
    const sum = /[＋−＝]/.test(s);
    return s.replace(/\s*＝\s*__\s*(?:です)?。?\s*$/, 'は、いくつですか。')
      .replace(/__つ\s*$/, 'いくつですか。').replace(/__つ(?=[と、。\s])/g, 'いくつ')
      .replace(/__ずつ/g, 'いくつずつ')
      .replace(/__(こ|にん|ひき|ほん|まい|じ|ふん|てん|さつ|えん|つぶ)(?=と|、|。|です|\s|$)/g, (m, c) => ASK_COUNTER[c])
      .replace(/は、?\s*__\s*です。/g, 'は、なんですか。').replace(/、\s*__\s*です。/g, '、いくつですか。')
      .replace(/(と|は|で)\s*__\s*$/, '$1、いくつですか。').replace(/([でて])、\s*__\s*$/, '$1、いくつですか。')
      .replace(/__/g, sum || /\d/.test(s) ? 'いくつ' : 'なになに')
      .replace(/(です|ます)。$/, '$1か。').replace(/(なん(?:こ|にん|びき|ぼん|まい|じ|ぷん|てん|さつ|えん))$/, '$1ですか。');
  }
  // 記号を ことばに する。れい：「8 ＋ 5 ＝ 13」→「8 たす 5は、13」、「○か △か」→「まるか さんかくか」
  function spoken(m) {
    let s = String(m == null ? '' : m).replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
      .replace(/\{(\w+)\}\s*/g, (all, k, at, str) => P && P.ICONS[k] && str.startsWith(P.ICONS[k][0], at + all.length) ? '' : all)   // 「{つくし} つくし」は 1回だけ 読む
      .replace(/\{sai(\d)\}(?=\s*[ぁ-ん])/g, '$1')   // 文の なかの さいころは、めの かずを 読む（絵だけの ときは「さいころ」。かぞえる 問題の こたえを 言わない）
      .replace(/\{(\w+)(?::([ksl]))?\}/g, (all, k, v) => P && P.ICONS[k] ? (v === 'l' ? 'おおきい ' : v === 's' ? 'ちいさい ' : '') + P.ICONS[k][0] + (v === 'k' ? 'の かげ' : '') : '');
    s = s.replace(/「、」/g, ' てん').replace(/「。」/g, ' まる').replace(/「[ 　]*」/g, ' かぎかっこ');   // 文字の しるしの 名前
    s = blanks(s.replace(/[○●□■△▲]{4,}/g, '').replace(/(\d)\s*（[ 　]*）\s*(?=\d)/g, '$1 かっこ '));   // ずらっと ならべて かいた 絵は 読まない。「9（　）4」は「きゅう かっこ よん」
    return s.replace(/([①-⑩])(?=[ぁ-んァ-ヶ一-龯[])(?!(?:の|は|が|を|に|と|も|で|から|まで|へ|だけ|より|なら)(?:[\s、。「」]|$))/g, '$1、')   // 「①いえを でました。」は「いちばん、いえを…」。「①の」「②から」は つづけて 読む
      .replace(/【(\d+)】/g, '$1').replace(/【([^】]*)】/g, '$1。').replace(/[『]/g, '「').replace(/[』]/g, '」')
      .replace(/\((\d+)\)/g, '$1ばん').replace(/(\S)([①-⑩])(?=\s*$)/, (all, a, c) => /[ぁ-んァ-ヶー]/.test(a) ? `${a}、その ${CIRC.indexOf(c) + 1}` : all)
      .replace(/[①-⑩]/g, c => CIRC.indexOf(c) + 1 + 'ばん')
      .replace(/×\s+と/g, '×と').replace(/([ぁ-ん])〜([ぁ-ん])(?=[をのに])/g, '「$1」から「$2」').replace(/「〜/g, '「なになに').replace(/([^\s「])〜(?=[^\s」])/g, '$1から ').replace(/\s*〜/g, ' なになに')
      .replace(/\s*[＋+]\s*(?=[とかやのをはがもに](?:[\s、。」]|$))/g, ' たす').replace(/\s*−\s*(?=[とかやのをはがもに](?:[\s、。」]|$))/g, ' ひく')   // 「＋か −を」「＋と −の」
      .replace(/\s*＝\s*/g, 'は、').replace(/\s*[＋+]\s*/g, ' たす ').replace(/\s*[−-]\s*(?=[\d[ぁ-んァ-ヶ])/g, ' ひく ').replace(/−/g, 'ひく')
      .replace(/＋/g, 'たす')
      .replace(/◎/g, 'にじゅうまる').replace(/[○〇]/g, 'まる').replace(/●/g, 'くろまる').replace(/×/g, 'ばつ').replace(/[△▲]/g, 'さんかく').replace(/[□■]/g, 'しかく').replace(/[☆★]/g, 'ほし')
      .replace(/[A-E](?![a-z])/g, c => LETTER[c])
      .replace(/[→←↑↓](?:\s*[→←↑↓])+|[←↑↓]/g, run => [...run.replace(/\s/g, '')].map(a => ARROW[a]).join('、'))
      .replace(/\s*(?:→|—|／|・|：|　)\s*/g, '、').replace(/\s*）(?=[とに](?:[\s、]|$))/g, '').replace(/\s*[（）]\s*/g, '、').replace(/…+/g, '、')
      .replace(/\s*\n\s*/g, '').replace(/ +/g, ' ')
      .replace(/([「])[、。]+/g, '$1').replace(/\s*[、。]*。[、。]*/g, '。').replace(/\s*、[、\s]*/g, '、').replace(/([！？])[、。]+/g, '$1').replace(/^[、。\s]+/, '').replace(/[、\s]+$/, '');
  }
  const MARK = /\[([^\]|]+)\|([^\]]+)\]/g;
  const KATAKANA = /^[ァ-ヶー]+$/;
  const tidy = s => s.replace(/ +/g, ' ').replace(/ (?=[、。！？」])/g, '').trim();
  // 録音の 文：ぜんぶ かな（カタカナの ことばは カタカナの まま）。わかち書きの 空白は のこす。
  const kana = m => tidy(numbersToKana(spoken(m).replace(MARK, (all, a, b) => KATAKANA.test(a) ? a : b)));
  // 端末の 文：助数詞と、読みが いくつも ある 1字の 漢字は かなで わたす。2字いじょうの ことばと、いつも 同じ 読みの 字は 漢字の まま（ことばの 高低が しぜんに なる）。
  const ONE = new Set(['花', '雪', '赤', '白', '青', '紙', '星', '糸', '空', '店', '絵', '春', '夏', '秋', '冬', '声', '街', '町', '食', '見', '考', '読', '作', '使', '残', '持', '取', '聞', '選', '答']);
  const device = m => tidy(numbersToKana(spoken(m).replace(/(\d)\[([^\]|]+)\|([^\]]+)\]/g, '$1$3')
    .replace(MARK, (all, a, b) => KATAKANA.test(a) || ONE.has(a) || (a.length > 1 && !/[\d０-９何人]/.test(a)) ? a : b))).replace(/ /g, '');
  // 録音の 名前：読む 文から きめる（空白と おわりの 句点は 数えない）。文を 直すと 名前が かわるので、古い 録音が まちがって 使われる ことは ない。
  function key(m) {
    const s = kana(m).replace(/ /g, '').replace(/[。、]+$/, '');
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0').slice(-8);
  }

  // 文字 1つの よびかた（ことばづくりの 文字の ボタン）。「っ」は「ちいさい つ」、「ー」は「のばす ぼう」
  const SMALL = { 'っ': 'つ', 'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ', 'ッ': 'ツ', 'ャ': 'ヤ', 'ュ': 'ユ', 'ョ': 'ヨ', 'ァ': 'ア', 'ィ': 'イ', 'ェ': 'エ', 'ォ': 'オ' };
  const letterName = c => c === 'ー' ? 'のばす ぼう' : SMALL[c] ? 'ちいさい ' + SMALL[c] : c;

  /* ---------- ひとくぎり ---------- */
  const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
  const seg = (m, sel, more) => ({ m: String(m), sel: sel || '', ...more });
  const said = list => list.filter(s => s && (s.no || kana(s.m).replace(/[、。\s「」]/g, '')));   // 読む ことばが ない くぎりは はずす
  // 絵だけの ことば（アイコンが ならぶだけ）。絵は 見れば わかるので、つづけて 読む ときは とばす。
  const onlyIcons = m => /^(?:\{\w+(?::[ksl])?\}|\s)+$/.test(String(m));
  const shadow = m => /\{\w+:k\}/.test(String(m));   // かげの 絵は、名前を 言うと こたえに なって しまう

  /* ---------- 画面の 使いかたの 説明（play.js が 表示にも 使う） ---------- */
  const HELP = {
    pattern: 'わくを おすと、かたちが かわるよ。',
    patternFree: 'わくを おすと、かたちが かわるよ。じぶんの きまりで ならべて みよう。',
    syms: 'わくを おすと、＋ → − と かわるよ。',
    ox: 'わくを おすと、○ → × と かわるよ。',
    order: '1ばんめに なる ものから、じゅんに おそう。',
    pick: b => Array.isArray(b.a) ? 'えらんだ ものを もう いちど おすと、とりけせるよ。' : '',
    match: 'ひだりを おしてから、あう ものを みぎから えらぼう。',
    maze: 'スタートから、となりの ますを じゅんに おそう。とおった ますを おすと、そこまで もどるよ。',
    bingo: b => `こたえが ${b.target}に なる ますを ぜんぶ おそう。`,
    bars: 'かずの ぶんだけ、ひだりから ますを おそう。',
    picto: 'かずの ぶんだけ、したから ますを おそう。',
    scene: 'えを おすと、○が つくよ。もう いちど おすと、きえるよ。',
    diff: 'みぎの えで、ちがう ところを おそう。',
    paint: '○を おすと、いろが つくよ。もう いちど おすと、きえるよ。',
    dots: b => b.step ? `${b.step}から ${b.step}とびで、じゅんばんに てんを おそう。` : '1から じゅんばんに、てんを おそう。',
    road: 'となりの ますを じゅんに おして、すすもう。とおった ますを おすと、そこまで もどるよ。',
    trace: 'ゆびで なぞって みよう。かみの [プリント|ぷりんと]では、えんぴつで かいてね。',
    draw: 'ゆびで かいて みよう。かみに かいても いいよ。',
    sort: 'いろの ついた ことばが はいる なかまを おそう。ことばを おすと、えらびなおせるよ。',
    combo: 'しなものを おすと、いろの ついた かごに はいるよ。かごの なかの しなものを おすと、もどせるよ。',
    chain: 'あいて いる わくを おしてから、ことばを えらぼう。',
    spell: 'したの もじを おすと、いろの ついた わくに はいるよ。',
    search: 'ことばの もじを、ぜんぶ おそう。もう いちど おすと、いろが きえるよ。',
    nuri: 'ますを おすと、いろが つくよ。もう いちど おすと、きえるよ。',
    copy: 'てんから てんへ ゆびを うごかすと、せんが ひけるよ。おなじ せんを もう いちど ひくと、きえるよ。'
  };
  HELP.amida = HELP.match;   // あみだくじの こたえは、せんつなぎと 同じ おしかた
  const helpOf = b => { const h = HELP[b.k]; return typeof h === 'function' ? h(b) : h || ''; };
  const PROMPT = { maze: 'きまりに あう マスを たどって、ゴールまで すすもう。', rooms: 'だれが どの へやに いるか、えらびましょう。' };
  const SELF = {
    how: 'こえに だして こたえても、かみに かいても いいよ。', example: 'おわったら、こたえの れいと くらべて みよう。',
    free: 'こたえは ひとつじゃ ないよ。おうちの ひとに はなして みよう。', adult: 'おわったら、おうちの ひとに みて もらおう。'
  };
  const selfNote = a => a.kid.length || a.extra ? SELF.example : a.free ? SELF.free : SELF.adult;

  /* ---------- プリントの 台本 ---------- */
  // ひょう：1ぎょうを ひとくぎりで 読む。たて・よこの 見出しが ある ひょうは「1じかんめ。げつようび、こくご。…」、2れつの ひょうは「ラムネ、3えん。」
  const DAY = /^\[[日月火水木金土]\|[^\]]+\]$/;
  function tableSegs(b, at) {
    const head = b.head || [], blank = c => c && typeof c === 'object', cell = c => blank(c) ? '__' + (c.u || '') : c === '' || c == null ? 'なし' : c;
    const cross = head[0] === '' || (head.length > 2 && typeof b.rows[0][0] === 'string'), day = h => DAY.test(h) ? h + 'ようび' : h;
    return [...(cross ? [] : [seg(head.join('、'), at + 'thead')]), ...b.rows.map((row, r) => row.every(blank) ? null   // こたえを 書く らんだけの 行は 読まない
      : seg(cross ? `${row[0]}。${row.slice(1).map((c, i) => `${day(head[i + 1])}、${cell(c)}。`).join('')}` : row.map(cell).join('、'), `${at}tbody tr:nth-child(${r + 1})`))];
  }
  // おはなしの 下の 図（ヒント・メモ・ひょう など）。at は その 図の 場所
  const FIG = {
    text: (b, at) => [seg(b.s, at + '.tx')],
    hints: (b, at) => [seg(b.title || 'ヒント', at + '.hints>b'), ...b.items.map((x, i) => seg(x, `${at}.hints li:nth-child(${i + 1})`))],
    memo: (b, at) => [seg(b.title, at + '.memo>b'), ...b.items.map((x, i) => seg(x, `${at}.memo li:nth-child(${i + 1})`))],
    table: tableSegs,
    strips: (b, at) => b.rows.map((r, i) => seg(r[0], `${at}tr:nth-child(${i + 1}) th`)),
    pics: (b, at) => b.line ? [] : b.rows.map((r, i) => r[2] ? seg(r[2], `${at}.pics>div:nth-child(${i + 1})`) : null),
    tens: (b, at) => b.items.map((x, i) => seg(x.label, `${at}.tg:nth-child(${i + 1})`)),
    cal: (b, at) => [b.title ? seg(String(b.title).replace(/\n/g, ' ') + 'の カレンダー', at + '.calwrap>b') : null],
    grid: (b, at) => [b.title ? seg(b.title, at + '.igwrap>b') : null]
  };
  // おはなしの カード（ひだり）。play.js が 行に data-line、図に data-fig を つける。
  function storyLines(s) {
    return [s.letter ? s.letter.to + 'へ' : '', ...(s.s ? s.s.replace(/、\n/g, '、').split('\n') : [s.lead || '']), s.letter ? s.letter.from + 'より' : ''].filter(Boolean);
  }
  function story(s) {
    const figs = s.q.filter(b => !b.p && !PROMPT[b.k]);
    return said([seg(s.t, '.sheet-title'), ...storyLines(s).map((l, i) => seg(l, `[data-line="${i}"]`)), ...figs.flatMap((b, i) => (FIG[b.k] || (() => []))(b, `[data-fig="${i}"] `))]);
  }
  // もんだいの カード（みぎ）の 中身。.widget の 中の 場所を さす。choices は「1ばん、…」と 読む 選択肢。
  // 絵だけの ものは、見れば わかるので つづけて 読む ときは とばし（quiet）、おした ときだけ 名前を 言う。かげの 絵は 番号だけ。
  // 番号を つけるのは、ことばや やじるしの ある 選択肢だけ。絵や 数だけの 選択肢に「1」と ならべると、かぞえた 数や 答えの 数に 見えて まぎらわしい。
  const numbered = list => list.some(x => /[ぁ-んァ-ヶ一-龯↑↓]/.test(String(x).replace(/\{[^}]*\}/g, '')));
  const choices = (list, sel) => { const no = numbered(list); return list.map((x, i) => word(x, sel(i), no ? { no: i + 1 } : {})); };
  const once = x => { const l = String(x).match(/\{[^}]+\}/g) || []; return onlyIcons(x) && new Set(l).size === 1 ? l[0] : x; };   // いちごが 3つ ならぶ 絵は「いちご」と 1回だけ 言う（かずは じぶんで かぞえる）
  const word = (x, sel, more) => seg(shadow(x) ? '' : once(x), sel, { ...more, ...(onlyIcons(x) ? { quiet: true } : {}) });
  const BODY = {
    pick: b => choices(b.opts, i => `[data-i="${i}"]`),
    ox: b => choices(b.items.map(x => x[0]), i => `.ox-row:nth-child(${i + 1})`),
    order: b => b.items.map((x, i) => seg(x[0], `.ox-row:nth-child(${i + 1})`)),
    logic: b => [...hintSegs(P.logicHints(b)), ...b.who.map((w, i) => seg(w, `.logic-row:nth-child(${i + 1}) .lab`)), ...b.what.map((w, i) => word(w, `[data-x="${i}"]`))],
    rooms: b => hintSegs(P.roomHints(b)),
    match: b => ['l', 'r'].flatMap(side => b[side].map((x, i) => word(x, `[data-${side}="${i}"]`))),
    table: b => tableSegs(b, 'table.tb '),
    fill: b => b.items.map((x, i) => seg(b.syms ? x[0].replace(/\s*__\s*/g, ' かっこ ') : x[0], `.fill li:nth-child(${i + 1})`, { no: i + 1 })),
    hidden: b => b.lines.map((l, i) => seg(l, `.hid p:nth-child(${i + 1})`)),
    calc: b => (b.rows || []).map((r, i) => r.l ? seg(r.l, `.calc:nth-child(${i + 1})`) : null),
    ans: b => (b.rows || [b]).map((r, i) => /^\S*$/.test(r.u || '') && !/^[がに]$/.test(r.u || '') ? (r.l && !onlyIcons(r.l) && !/^[○△□①-⑩]$/.test(r.l) ? seg(r.l, `.ai:nth-of-type(${i + 1})`) : null) : null),
    write: b => [b.pre ? seg(b.pre, '.fixed') : null, ...arr(b.labels).map((l, i) => l && !/^[①-⑩]$/.test(l) ? seg(/（[　\s]+）/.test(l) ? l.replace(/（[　\s]+）/, 'だれだれ') : l, `.wl:nth-of-type(${i + 1})`) : null)],
    bars: b => b.rows.map((r, i) => seg(r[0], `.bar-row:nth-child(${i + 1}) b`)),
    pattern: b => b.free ? [] : [seg(b.seq.map((v, i) => b.blanks.includes(i) ? 'なに' : v).join('、'), '.pat-play')],
    sort: b => [...b.bank.map((w, i) => seg(w, `[data-w="${i}"]`)), ...b.groups.map((g, i) => seg(g[0], `[data-g="${i}"]`))],
    combo: b => b.items.map((x, i) => seg(`${x[0]}、${x[1]}${b.u || '[円|えん]'}`, `[data-i="${i}"]`)),
    walk: b => choices(P.walkOpts(b).map(k => `{${k}}`), i => `[data-i="${i}"]`),
    // ことばづくり：絵の なまえ（できあがる ことば）を 読む。耳で きいて、たりない 字を さがせる ように
    spell: b => b.items.map((it, i) => seg(it.say || (it.hint && !it.icon ? it.hint : it.w), `.sp:nth-child(${i + 1})`)),
    bond: b => b.items.map((it, i) => { const p = P.bondParts(it), v = (x, hole) => hole ? 'いくつ' : x; return seg(it.e ? `${P.fmtExpr(it.e)} ＝ __` : `${v(p.n, it.n == null)}は、${v(p.a, it.a == null)}と ${v(p.b, it.b == null)}`, `.bond:nth-child(${i + 1})`); }),
    search: b => b.words.map((w, i) => seg(w[2] || w[0], `.fw span:nth-child(${i + 1})`)),
    chain: b => [seg(b.seq.map(w => w == null ? 'なになに' : String(w).replace(/\{[^}]+\}/g, '')).join('、'), '.chain'), ...b.bank.map((w, i) => seg(w, `.ot-choice-list [data-w="${i}"]`))]
  };
  const hintSegs = list => [seg('ヒント', '.hints>b'), ...list.map((h, i) => seg(h, `.hints li:nth-child(${i + 1})`, { no: i + 1 }))];
  // 画面で 答え合わせを しない（こえや 紙で 答える）ときの 中身。play.js の SELF_FIG と 同じ ものを 読む。
  const SELF_BODY = new Set(['ans', 'fill', 'table', 'pattern', 'sort', 'write']);
  // どう 答える 問題か：'self'（こえや 紙で 答えて、れいと くらべる）| 'free'（じぶんで ならべる もよう）| ''（その場で 答え合わせ）
  const isNum = v => /^\d+$/.test(String(v));
  const PLAYABLE = new Set(['calc', 'ans', 'table', 'fill', 'hidden', 'chart', 'clocks', 'pattern', 'ox', 'order', 'pick', 'match', 'logic', 'rooms', 'maze', 'bingo', 'bars', 'diff', 'walk', 'paint', 'dots', 'road', 'trace', 'draw', 'sort', 'combo', 'amida', 'chain', 'spell', 'bond', 'search', 'nuri', 'copy', 'picto', 'scene']);
  const freeSymbols = (b, sheet) => b.opts || [...new Set(sheet.q.filter(x => x.k === 'pattern' && !x.free).flatMap(x => x.seq).filter(v => v !== '' && !isNum(v)))];
  function modeOf(b, sheet) {
    if (!PLAYABLE.has(b.k)) return 'self';
    if (b.k === 'ans') return (b.rows || [b]).every(r => isNum(r.a)) ? '' : 'self';
    if (b.k === 'table') return b.rows.flat().every(c => !c || typeof c !== 'object' || isNum(c.a)) ? '' : 'self';
    if (b.k === 'scene') return b.mark ? '' : 'self';
    if (b.k === 'fill' && b.syms) return '';
    if (b.k === 'fill') { const a = b.items.flatMap(i => String(i[1]).split('、')); return a.every(isNum) && a.length === b.items.map(i => i[0]).join('').split('__').length - 1 ? '' : 'self'; }
    if (b.k === 'pattern' && b.free) return freeSymbols(b, sheet).length < 2 ? 'self' : 'free';
    return '';
  }
  function helpText(b, mode) {
    if (mode === 'self') return SELF.how + ' ' + selfNote(P.screenAnswer(b));
    if (b.k === 'pattern') return mode === 'free' ? HELP.patternFree : b.seq.every(isNum) ? '' : HELP.pattern;
    if (b.syms) return HELP.syms;
    return helpOf(b);
  }
  /* まえの もんだい：画面は 問題を 1つずつ 出すので、前の 問題の 図や 答えを 使う 問題（データの see: 1 や see: [1, 2]。紙の (1)・(2) の 番号）では、とけた あとの 前の 問題を 上に のこす。
   * 紙は 1まいに ぜんぶ 見えて いるので、プリントでは 何も しない。見せかたは 3とおり：
   *   text … 問題の 文（「あと なんこ」のように、文が ないと 何の ことか わからない もの）／ lines … 答えの 行（ことばで わかる もの）／ どちらでも ない ときは、といた あとの 図（seeFig: true なら いつも 図） */
  const SEEN_LINES = { calc: [0, 1], ans: [0, 1], pick: [0, 1], search: [0, 1], amida: [0, 1], match: [0], order: [1, 2], sort: [0], table: [0] };
  const SEEN_SAY = new Set(['ox', 'bars', 'spell']);   // 図の 中の ことばも、おすと 読む
  function seen(b, sheet) {
    return arr(b.see).map(n => {
      const q = sheet.q.filter(x => x.p)[n - 1], range = b.seeFig || (q.k === 'table' && modeOf(q, sheet) !== 'self') ? null : SEEN_LINES[q.k];
      return { n, b: q, text: q.k === 'calc' || q.k === 'pick' || q.k === 'write' || (q.k === 'ans' && (q.rows || [q]).length < 2), lines: range ? P.screenAnswer(q).kid.slice(...range) : null };
    });
  }
  const seenSegs = (b, sheet) => seen(b, sheet).flatMap(({ n, b: q, text, lines }) => {
    const at = `.seen-one[data-see="${n}"] `;
    return [text ? seg(q.p, at + '.seen-p') : null, ...(lines || []).map((l, i) => seg(answerLine(q, l), `${at}.seen-a > p:nth-child(${i + 1})`)), ...(SEEN_SAY.has(q.k) ? BODY[q.k](q).map(s => ({ ...s, sel: at + s.sel })) : [])].filter(Boolean).map(s => ({ ...s, quiet: true }));
  });
  function question(b, sheet) {
    const mode = modeOf(b, sheet), help = helpText(b, mode);
    const inside = !BODY[b.k] || (mode === 'self' && !SELF_BODY.has(b.k)) ? [] : BODY[b.k](b).filter(Boolean).map(s => ({ ...s, sel: s.sel.split(', ').map(x => '.widget ' + x).join(', ') }));
    return said([...(b.p ? [seg(b.p.replace(/\{\w+:k\}/g, ''), 'h2')] : [seg(b.label || '', 'h2'), seg(PROMPT[b.k], 'h2')]), b.hint ? seg(b.hint, '.q-hint') : null, ...seenSegs(b, sheet), ...(b.clues ? hintSegs(b.clues).map(s => ({ ...s, sel: s.sel.replace('.hints', '.clues') })) : []), ...inside, help ? seg(help, '.widget .help', { help: true }) : null]);
  }
  // こたえ：ことばの ある 行だけを 読む。数だけの 行（めいろの 道じゅん など）は、見れば わかるので 読まない。
  const ANSWER_LINE = {
    logic: m => m.replace(/：/g, 'は、').replace(/／/g, '。'), amida: m => m.replace(/\s*→\s*/g, 'は、').replace(/\s*／\s*/g, '。'),
    match: m => { const [a, b] = m.split(/\s+—\s+/).map(x => x.trim()); return /^\d+$/.test(a + b) ? `${a}と ${b}` : a === b ? '' : `${a}は、${b}`; },
    spell: m => m.replace(/[【】]/g, '').replace(/／/g, '、'), search: m => m.replace(/・/g, '、'), bond: m => m.replace(/／/g, '。').replace(/^([①-⑩]) /, '$1、'),
    table: m => m.replace(/(\d+)\s*→\s*(\d+)/g, '$1は $2'), hidden: m => /＝/.test(m) ? m.replace(/、/g, '。') : m, fill: m => m.replace(/([①-⑩]) /g, '$1、').replace(/　/g, '。')
  };
  const NO_ANSWER_VOICE = new Set(['maze', 'pattern', 'bingo', 'chart', 'clocks', 'paint', 'scene']);
  const answerLine = (b, l) => (ANSWER_LINE[b.k] || (x => x))(fromHTML(l)).replace(/しき　/g, 'しき、').replace(/　こたえ　/g, '。こたえ、');
  function answer(b, at) {
    if (NO_ANSWER_VOICE.has(b.k)) return [];
    const a = P.screenAnswer(b), lines = a.kid.map(l => answerLine(b, l)).concat(a.free ? ['こたえは ひとつじゃ ないよ。じぶんの かんがえで いいよ。'] : []).map((l, i) => seg(l, `${at} > p:nth-child(${i + 1})`));
    return said(b.k === 'combo' ? lines.slice(0, 1) : b.k === 'ox' || b.k === 'order' ? lines.slice(1) : lines);
  }

  /* ---------- 文章題の 台本 ---------- */
  const ASK = ['何を 答えれば いいかな？', 'おはなしから 式をつくろう', '答えは いくつ？'];
  const WORD_HELP = ['わくに 入れる 数字や 記号を えらぼう。', '同じ 数字も 使えるよ。わくを おすと 入れなおせるよ。'];
  const TITLE = { step: '手がかりが 見つかった！', done: '見つけたね！', retry: 'もう一度 考えてみよう', ok: 'せいかい！', again: 'もう いちど かんがえて みよう' };
  const wordStory = q => q.t.split('\n').map((l, i) => seg(mark(l), `[data-line="${i}"]`));
  // step：0 何を 求める？（選択肢は 1ばん・2ばん・3ばん）、1 式を つくる、2 答えを 見つける（つくった 式も 読む）
  const wordStep = (q, step, formula) => [seg(mark(ASK[step]), 'h2'),
    ...(step === 0 ? choices(q.ask.map(mark), i => `[data-choice="${i}"]`) : step === 1 ? WORD_HELP.map((h, i) => seg(mark(h), `.help-${i + 1}`, { help: true })) : [seg(`${formula.join(' ')} ＝ __`, '.ot-formula-bar')])];
  // 答え合わせの ひとこと。app.js が 表示にも 使うので、1文ずつの 文字で かえす。
  function wordFeedback(q, step, formula, correct) {
    const f = formula.join(' ');
    return correct ? [[q.why], [q.ex, `式は ${f} です。`], [`${f} ＝ ${q.a}。`, q.why]][step]
      : [['最後の 文を よんでみよう。', q.why], [q.ex], ['つくった 式を 見て、もう一度 かぞえてみよう。']][step];
  }
  const wordDialog = (q, step, formula, correct) => [seg(mark(correct ? step === 2 ? TITLE.done : TITLE.step : TITLE.retry), 'h2'),
    ...wordFeedback(q, step, formula, correct).map((t, i) => seg(mark(t), `[data-line="${i}"]`)),
    ...(correct && step === 2 && q.talk ? [seg(mark('はなして みよう'), '.talk-prompt strong'), seg(mark(q.talk), '.talk-prompt span')] : [])];

  // さいごの「ほうこくタイム」（文章題）
  const WORD_REPORT = 'きょうの おはなしから １つ えらんで、どうして その 式に したかを おうちの 人に はなそう。';
  const wordReport = () => [seg(mark('おはなしのヒント、見つけられたね。'), 'h1'), seg('ほうこくタイム', '.report-label'), seg(mark(WORD_REPORT), '.report-mission')];

  /* ---------- 画面の 案内 ---------- */
  const READ_ALOUD = 'よみあげを はじめるよ。ぶんや こたえを おすと、そこを よむよ。';
  const LEAD = {
    level: 'チャレンジを えらぼう。とけた 問題も、もう一度 あそべるよ。',
    issue: 'すきな おはなしを えらぼう。とけた おはなしには ✓が つくよ。おうちの ひとに ほうこく して サインを もらうと、はなまるが つくよ。',
    report: 'さいごまで よく かんがえたね。つぎは、たんていの ほうこくだよ。'
  };
  // more：「きく」を おした ときだけ 読む ところ（「よみあげ」で 画面を ひらいた ときに、一覧まで ぜんぶ 読むと 長すぎる）
  const more = list => list.map(s => ({ ...s, more: true }));
  // 一覧の 画面：見出しと、えらびかたの 説明（自動で 読むのは 1回だけ）と、ならんで いる 題名。items は [題名, 場所] の ならび
  const title = t => String(t).replace(/\n/g, '。');   // 2行に 分けて ある 題名は、行の 終わりで ひと休み
  const listPage = (name, kind, items) => [seg(title(name), 'h1'), seg(mark(LEAD[kind]).replace('✓が', 'しるしが'), '.page-lead', { help: true }), ...more((items || []).map(([t, sel]) => seg(t, sel)))];
  const HOME = { today: 'きょうの ちょうさ', levels: 'レベルを えらぶ', sheets: 'よんで かんがえる', order: 'うえから じゅんばんに、だんだん むずかしく なるよ。' };
  const homePage = ({ today, levels, shelves }) => [seg(mark('おはなしの中に、ヒントがある。'), '.ot-hero-title'), seg(mark('おはなしをよんで、式をつくろう。'), '.ot-hero-sub'),
    ...more([seg('たんていの 3つの わざ', '.waza-strip h2'), ...P.WAZA.map((w, i) => seg(`${w[0]}、${w[1]}`, `.waza-strip li:nth-child(${i + 1})`)),
      ...(today ? [seg(HOME.today, '.today-card .ot-eyebrow'), seg(today, '.today-title')] : []),
      seg(HOME.levels, '.level-head h2'), ...levels.map((t, i) => seg(mark(t), `[data-level="${i + 1}"] .ot-level-name`)),
      seg(HOME.sheets, '.sheet-head h2'), ...(shelves.length ? [seg(HOME.order, '.sheet-order')] : []),
      ...shelves.flatMap(s => [seg(s.name, `[data-shelf="${s.id}"] h3`), ...s.issues.map(([id, t]) => seg(title(t), `[data-issue="${id}"] .ot-level-name`))])])];
  // プリントの 答え合わせと「ほうこくタイム」
  const RETRY = ['おはなしを もう いちど よんで、たしかめて みよう。', 'むずかしい ときは、こたえを みて たしかめても いいよ。'];
  const comboWhy = b => [`あわせて ${b.total}${b.u || '[円|えん]'}に なって いない かごが あるよ。`, 'おなじ かいかたの かごが あるよ。ちがう かいかたを さがして みよう。'];
  const sheetDialog = (b, ok, why) => [seg(ok ? TITLE.ok : TITLE.again, 'h2'), ...(ok ? answer(b, '.sheet-answer') : [seg(why, '.retry-why')])];
  const sheetReport = (sheet, n) => [seg(sheet.t, 'h1'), seg(LEAD.report, '.page-lead'), seg('ほうこくタイム', '.report-label'), seg(P.talkOf(sheet, n).report, '.report-mission')];

  const API = { kanaNumber, counted, numbersToKana, mark, fromHTML, spoken, kana, device, key, letterName, seg, said, numbered, HELP, helpOf, PROMPT, SELF, selfNote, storyLines, story, question, answer, modeOf, SELF_BODY, freeSymbols, seen, ASK, WORD_HELP, TITLE, wordStory, wordStep, wordFeedback, wordDialog, WORD_REPORT, wordReport, READ_ALOUD, LEAD, HOME, listPage, homePage, RETRY, comboWhy, sheetDialog, sheetReport };
  root.OTSpeech = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
