/* おはなし探偵プリント — 問題データを A4 のプリントと解答ガイドに描画する。
 * ブラウザ（print.html）と Node（scripts/check-worksheets.cjs）の両方で使う。
 * 文中の記法: [漢字|よみ] = ふりがな、{name} = アイコン、__ = かっこの空らん。 */
(function (root) {
  'use strict';
  const ISSUES = root.OT_ISSUES = root.OT_ISSUES || [];

  /* ---------- アイコン（白黒印刷でも形で見分けられるもの） ---------- */
  const S = 'stroke="#1E2430" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"';
  const ICONS = {
    mikan: ['みかん', `<circle cx="16" cy="18" r="10.5" fill="#F2A23A" ${S}/><path d="M16 8c1-3 4-4 7-3-1 3-4 4-7 3z" fill="#3B8A72" ${S}/><path d="M11 15h.1M20 21h.1M14 23h.1" ${S}/>`],
    mochi: ['おもち', `<path d="M5 22c0-7 5-11 11-11s11 4 11 11c0 3-3 4-11 4S5 25 5 22z" fill="#fff" ${S}/><path d="M11 15c2-2 8-2 10 0" fill="none" stroke="#D99B26" stroke-width="2" stroke-linecap="round"/>`],
    koma: ['こま', `<path d="M16 3v6" ${S}/><path d="M5 11h22l-11 17z" fill="#D95D39" ${S}/><path d="M8.5 16h15" stroke="#fff" stroke-width="2.2"/>`],
    tako: ['たこ', `<path d="M16 3l10 11-10 13L6 14z" fill="#4A6FA5" ${S}/><path d="M16 3v24M6 14h20" ${S} fill="none"/><path d="M16 27c-3 1-1 3-4 4" fill="none" ${S}/>`],
    mame: ['まめ', `<path d="M8 21c-3-5 0-12 6-13 6-1 12 4 10 10-1 4-5 4-8 5s-6 1-8-2z" fill="#E8C98A" ${S}/><path d="M13 15c2 1 4 1 6 0" fill="none" ${S}/>`],
    yuki: ['ゆきだるま', `<circle cx="16" cy="21" r="8.5" fill="#fff" ${S}/><circle cx="16" cy="9.5" r="6" fill="#fff" ${S}/><path d="M13.8 8.5h.1M18.2 8.5h.1" stroke="#1E2430" stroke-width="2" stroke-linecap="round"/><path d="M14 12c1.3 1 2.7 1 4 0" fill="none" ${S}/>`],
    heart: ['ハート', `<path d="M16 27C6 20 4 15 4 11c0-4 3-6 6-6 3 0 5 2 6 4 1-2 3-4 6-4 3 0 6 2 6 6 0 4-2 9-12 16z" fill="#D95D39" ${S}/>`],
    tebukuro: ['てぶくろ', `<path d="M9 28V14c0-4 3-8 7-8s7 4 7 8v2l3-2c2-1 4 1 3 3l-6 7v4z" fill="#7A5C8F" ${S}/><path d="M9 23h14" stroke="#fff" stroke-width="2"/>`],
    sakura: ['さくら', `<g fill="#F6B9C6" ${S}><ellipse cx="16" cy="8" rx="4.2" ry="5.5"/><ellipse cx="16" cy="8" rx="4.2" ry="5.5" transform="rotate(72 16 16)"/><ellipse cx="16" cy="8" rx="4.2" ry="5.5" transform="rotate(144 16 16)"/><ellipse cx="16" cy="8" rx="4.2" ry="5.5" transform="rotate(216 16 16)"/><ellipse cx="16" cy="8" rx="4.2" ry="5.5" transform="rotate(288 16 16)"/></g><circle cx="16" cy="16" r="2.6" fill="#D99B26" ${S}/>`],
    chou: ['ちょうちょ', `<path d="M16 16C12 6 4 5 4 11s6 7 12 5zM16 16c4-10 12-11 12-5s-6 7-12 5z" fill="#F2C94C" ${S}/><path d="M16 16c-4 2-8 5-6 9s6 0 6-9zM16 16c4 2 8 5 6 9s-6 0-6-9z" fill="#F2C94C" ${S}/><path d="M16 10v14M16 10l-3-5M16 10l3-5" fill="none" ${S}/>`],
    tulip: ['チューリップ', `<path d="M16 17v12M16 26c-4 0-7-3-7-6 4 0 7 2 7 6zM16 26c4 0 7-3 7-6-4 0-7 2-7 6z" fill="#3B8A72" ${S}/><path d="M9 5l4 3 3-5 3 5 4-3v7c0 4-3 6-7 6s-7-2-7-6z" fill="#D95D39" ${S}/>`],
    ichigo: ['いちご', `<path d="M16 29C8 25 5 18 6 12c1-4 5-5 10-3 5-2 9-1 10 3 1 6-2 13-10 17z" fill="#E0483A" ${S}/><path d="M10 9c2-4 4-5 6-2 2-3 4-2 6 2-2 1-4 1-6 0-2 1-4 1-6 0z" fill="#3B8A72" ${S}/><path d="M11 15h.1M16 14h.1M21 15h.1M13 20h.1M19 20h.1M16 24h.1" stroke="#FBF1DA" stroke-width="1.6" stroke-linecap="round"/>`],
    kasa: ['かさ', `<path d="M3 16C4 8 10 4 16 4s12 4 13 12c-2-2-4-2-6 0-2-2-5-2-7 0-2-2-5-2-7 0-2-2-4-2-6 0z" fill="#4A6FA5" ${S}/><path d="M16 4v21c0 4-5 4-5 0" fill="none" ${S}/>`],
    hoshi: ['ほし', `<path d="M16 3l3.8 8.2 9 1-6.7 6 1.9 8.8L16 22.4 8 27l1.9-8.8-6.7-6 9-1z" fill="#F2C94C" ${S}/>`],
    sakana: ['さかな', `<path d="M3 16c4-7 13-9 20-3l6-5v16l-6-5c-7 6-16 4-20-3z" fill="#7DBFA8" ${S}/><circle cx="9" cy="14.5" r="1.3" fill="#1E2430"/><path d="M14 12c2 2.5 2 5.5 0 8" fill="none" ${S}/>`],
    kaeru: ['かえる', `<ellipse cx="16" cy="19" rx="12" ry="9" fill="#6DB56D" ${S}/><circle cx="10" cy="9" r="4.2" fill="#6DB56D" ${S}/><circle cx="22" cy="9" r="4.2" fill="#6DB56D" ${S}/><circle cx="10" cy="9" r="1.4" fill="#1E2430"/><circle cx="22" cy="9" r="1.4" fill="#1E2430"/><path d="M10 20c4 3 8 3 12 0" fill="none" ${S}/>`],
    tsukushi: ['つくし', `<path d="M16 14v16" stroke="#C9A36B" stroke-width="4" stroke-linecap="round"/><path d="M12 22h8M12 27h8" ${S}/><ellipse cx="16" cy="9" rx="5" ry="7.5" fill="#B5814A" ${S}/><path d="M13 7h.1M18 6h.1M16 10h.1M13 12h.1M19 11h.1" stroke="#1E2430" stroke-width="1.6" stroke-linecap="round"/>`]
    ,ringo: ['りんご', `<path d="M16 9.5c-3-3-10.5-2-10.5 6 0 7 4 13 7.5 13 1.3 0 2-.8 3-.8s1.700.8 3 .8c3.5 0 7.5-6 7.5-13 0-8-7.5-9-10.5-6z" fill="#E0483A" ${S}/><path d="M16 9.5c0-3 1-5 3-6.5" fill="none" ${S}/><path d="M17.5 6c2-2.2 5-2.2 6.5-1-1.5 2.2-4.5 3-6.5 1z" fill="#3B8A72" ${S}/>`],
    banana: ['バナナ', `<path d="M4.5 8c0 11 8 19 19 19 3 0 5-1.2 5-3.2-9 1-16-4-18.5-14.3-.6-2.7-5.5-4-5.5-1.5z" fill="#F2C94C" ${S}/><path d="M6.5 7.5l-1-3.5" ${S}/>`],
    inu: ['いぬ', `<path d="M8.5 7C4 7 3 13.5 4.5 18.5c2.200.8 4.2-1.5 5-4.5z" fill="#B5814A" ${S}/><path d="M23.5 7c4.5 0 5.5 6.5 4 11.5-2.200.8-4.2-1.5-5-4.5z" fill="#B5814A" ${S}/><ellipse cx="16" cy="17" rx="9.5" ry="10" fill="#F0D9B0" ${S}/><circle cx="12.3" cy="15" r="1.3" fill="#1E2430"/><circle cx="19.7" cy="15" r="1.3" fill="#1E2430"/><ellipse cx="16" cy="19.3" rx="2" ry="1.4" fill="#1E2430"/><path d="M16 20.7v2c-1.3 1.4-2.8 1.4-3.800.6M16 22.7c1.3 1.4 2.8 1.4 3.800.6" fill="none" ${S}/>`],
    neko: ['ねこ', `<path d="M6 14L5 4l7 4c2.5-1 5.5-1 8 0l7-4-1 10c1 2 1.2 3.5 1.2 5 0 6-5 9-11.2 9S4.8 25 4.8 19c0-1.500.2-3 1.2-5z" fill="#F2A23A" ${S}/><circle cx="11.5" cy="16.5" r="1.3" fill="#1E2430"/><circle cx="20.5" cy="16.5" r="1.3" fill="#1E2430"/><path d="M15 20h2l-1 1.2zM16 21.2c-1 1.6-2.5 1.6-3.5 1M16 21.2c1 1.6 2.5 1.6 3.5 1" fill="none" ${S}/>`],
    usagi: ['うさぎ', `<ellipse cx="11.5" cy="8.5" rx="2.9" ry="7" fill="#fff" ${S}/><ellipse cx="20.5" cy="8.5" rx="2.9" ry="7" fill="#fff" ${S}/><ellipse cx="11.5" cy="9" rx="1" ry="4" fill="#F6B9C6"/><ellipse cx="20.5" cy="9" rx="1" ry="4" fill="#F6B9C6"/><ellipse cx="16" cy="21" rx="9.5" ry="8.3" fill="#fff" ${S}/><circle cx="12.5" cy="19.5" r="1.2" fill="#1E2430"/><circle cx="19.5" cy="19.5" r="1.2" fill="#1E2430"/><path d="M15 22.5h2l-1 1.2zM16 23.7c-.8 1.2-2 1.2-2.800.7M16 23.7c.8 1.2 2 1.2 2.800.7" fill="none" ${S}/>`],
    kuma: ['くま', `<circle cx="8" cy="8.5" r="4" fill="#B5814A" ${S}/><circle cx="24" cy="8.5" r="4" fill="#B5814A" ${S}/><circle cx="16" cy="17.5" r="10.5" fill="#B5814A" ${S}/><ellipse cx="16" cy="21" rx="4.5" ry="3.6" fill="#F0D9B0" ${S}/><circle cx="12" cy="15" r="1.3" fill="#1E2430"/><circle cx="20" cy="15" r="1.3" fill="#1E2430"/><ellipse cx="16" cy="19.8" rx="1.5" ry="1" fill="#1E2430"/><path d="M16 20.8v1.7" ${S}/>`],
    tori: ['とり', `<path d="M6 17c0-6 4-10 10-10 5 0 8 3 8 8 0 7-5 11-11 11-4 0-7-4-7-9z" fill="#7DBFA8" ${S}/><path d="M24 12.5l5 1.7-5 2z" fill="#F2A23A" ${S}/><circle cx="19.5" cy="12.5" r="1.3" fill="#1E2430"/><path d="M9 18c3-2 6-1 8 2-3 2-6 1-8-2z" fill="#4A9A84" ${S}/><path d="M13 26v3M17 25.5V29" ${S}/>`],
    kuruma: ['くるま', `<path d="M3 21v-5l5-1 3-6h10l4 6 4 1v5z" fill="#D95D39" ${S}/><path d="M12 11l-2 4h5v-4zM17 11v4h6l-2.5-4z" fill="#DCEEF5" ${S}/><circle cx="9.5" cy="22" r="3.2" fill="#fff" ${S}/><circle cx="22.5" cy="22" r="3.2" fill="#fff" ${S}/>`],
    tree: ['ツリー', `<path d="M14 25h4v4.5h-4z" fill="#B5814A" ${S}/><path d="M16 2.5l6 8h-3l5 7h-3l5.5 7.5h-21L11 17.5H8l5-7h-3z" fill="#3B8A72" ${S}/><circle cx="14" cy="14.5" r="1.3" fill="#F2C94C"/><circle cx="18.5" cy="19.5" r="1.3" fill="#F6B9C6"/><circle cx="12.5" cy="22" r="1.3" fill="#fff"/>`],
    present: ['プレゼント', `<path d="M5.5 14h21v14h-21z" fill="#4A6FA5" ${S}/><path d="M4 9.5h24V14H4z" fill="#6B8FC2" ${S}/><path d="M14 9.5h4V28h-4z" fill="#F2C94C" ${S}/><path d="M16 9.5c-3-6-9-4-6 0zM16 9.5c3-6 9-4 6 0z" fill="#F2C94C" ${S}/>`],
    bell: ['ベル', `<path d="M16 5c-5 0-7 4-7 9 0 4-2 6-4.5 8h23C25 20 23 18 23 14c0-5-2-9-7-9z" fill="#F2C94C" ${S}/><circle cx="16" cy="25.5" r="2.6" fill="#D99B26" ${S}/><path d="M16 5V2.8" ${S}/>`],
    kutsushita: ['くつした', `<path d="M11 4h9v12l6 4c3 2 2 8-3 8h-6c-4 0-6-3-6-7z" fill="#D95D39" ${S}/><path d="M11 4h9v4.5h-9z" fill="#fff" ${S}/>`],
    boushi: ['ぼうし', `<path d="M6 22c0-8 4-14 10-14s10 6 10 14z" fill="#4A6FA5" ${S}/><path d="M4 21h24v5.5H4z" fill="#fff" ${S}/><circle cx="16" cy="5.8" r="3" fill="#fff" ${S}/>`],
    ie: ['いえ', `<path d="M7 15h18v13H7z" fill="#FBF1DA" ${S}/><path d="M3.5 15.5L16 4l12.5 11.5z" fill="#D95D39" ${S}/><path d="M13.5 20h5v8h-5z" fill="#B5814A" ${S}/>`],
    keeki: ['ケーキ', `<path d="M5 16h22v11.5H5z" fill="#F0D9B0" ${S}/><path d="M5 13.5h22V16c-2 3-4 3-5.5 0-1.5 3-4 3-5.5 0-1.5 3-4 3-5.5 0-1.5 3-3.5 3-5.5 0z" fill="#fff" ${S}/><circle cx="16" cy="9" r="3.4" fill="#E0483A" ${S}/>`],
    booru: ['ボール', `<circle cx="16" cy="16" r="11.5" fill="#F2C94C" ${S}/><path d="M5.5 12c7 3.5 14 3.5 21 0M6.5 22c6-3.5 13-3.5 19 0" fill="none" stroke="#D95D39" stroke-width="2.2"/>`],
    enpitsu: ['えんぴつ', `<path d="M6 26l2-7L21 6l5 5-13 13z" fill="#F2C94C" ${S}/><path d="M6 26l2-7 5 5z" fill="#F0D9B0" ${S}/><path d="M18.5 8.5l5 5" ${S}/>`],
    hon: ['ほん', `<path d="M4 7c4-2 8-2 12 1 4-3 8-3 12-1v18c-4-2-8-2-12 1-4-3-8-3-12-1z" fill="#7DBFA8" ${S}/><path d="M16 8v18" ${S}/>`],
    ame: ['あめ', `<path d="M9.5 16l-6.5-4.5v9zM22.5 16l6.5-4.5v9z" fill="#F6B9C6" ${S}/><circle cx="16" cy="16" r="6.8" fill="#F6B9C6" ${S}/><path d="M12.5 13.5c2 1 5 1 7 0M12.5 18.5c2-1 5-1 7 0" fill="none" stroke="#fff" stroke-width="1.6"/>`]
  };
  // {なまえ} のほかに、{なまえ:k}（かげ）、{なまえ:s}（小さい）、{なまえ:l}（大きい）と書ける。
  const VARIANT = { k: 'sil', s: 'small', l: 'large' };
  const icon = (k, v) => ICONS[k] ? `<svg class="ic ${VARIANT[v] || ''}" viewBox="0 0 32 32" role="img" aria-label="${ICONS[k][0]}${v === 'k' ? 'の かげ' : ''}">${ICONS[k][1]}</svg>` : '{' + k + '}';
  const iconAt = (k, x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 32 32">${ICONS[k][1]}</svg>`;
  const ICON_RE = /\{(\w+)(?::([ksl]))?\}/g;

  /* ---------- 文字列 ---------- */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const BLANK = '<span class="bl">（<i></i>）</span>';
  function rb(s) {
    // カタカナに ふりがなを つけた ことばは、つづく 助詞と 句読点までを ひとまとまりに して（[ドッジボール|どっじぼーる]でも）、行の とちゅうで 分けない。
    // （overflow-wrap: anywhere の もとでは、Chrome が ふりがなの ついた カタカナの 中で 行を 分ける ことが あるため。しるしは さいごに span に 直す）
    return esc(s == null ? '' : s)
      .replace(/[「『（(\d]*\[[ァ-ヶー]{2,}\|[^\]]+\](?:\[[^\]|]+\|[^\]]+\]|[^\s　、。！？\[{_])*[、。！？」』）)]*/g, '\u0001$&\u0002')
      .replace(/(\d+)\[([^\]|]+)\|([^\]]+)\]/g, '<span class="nb">$1<ruby>$2<rt>$3</rt></ruby></span>')   // 「10本」を行末で分けない
      .replace(/\[([^\]|]+)\|([^\]]+)\]/g, '<ruby>$1<rt>$2</rt></ruby>')
      .replace(ICON_RE, (m, k, v) => icon(k, v))
      .replace(/__/g, BLANK).replace(/\n/g, '<br>')
      .replace(/\u0001/g, '<span class="nb">').replace(/\u0002/g, '</span>');
  }
  const plain = s => String(s == null ? '' : s).replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1')
    .replace(ICON_RE, (m, k, v) => ICONS[k] ? (v === 'l' ? '大きい ' : v === 's' ? '小さい ' : '') + ICONS[k][0] + (v === 'k' ? 'の かげ' : '') : m).replace(/__/g, '（　）');
  const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
  const CIRC = '①②③④⑤⑥⑦⑧⑨⑩';

  /* ---------- 式 ---------- */
  function tokens(e) { return String(e).replace(/\s+/g, '').match(/\d+|[+-]/g); }
  function evalExpr(e) {
    const t = tokens(e); let v = Number(t[0]);
    for (let i = 1; i < t.length; i += 2) v += t[i] === '+' ? Number(t[i + 1]) : -Number(t[i + 1]);
    return v;
  }
  const fmtExpr = e => tokens(e).map(t => t === '+' ? '＋' : t === '-' ? '−' : t).join(' ');

  /* ---------- パズルを解く（答えの自動作成と一意性の確認に使う） ---------- */
  function permutations(n, k, visit) {
    const used = Array(n).fill(false), pick = [];
    (function go() {
      if (pick.length === k) return visit(pick);
      for (let i = 0; i < n; i++) if (!used[i]) { used[i] = true; pick.push(i); go(); pick.pop(); used[i] = false; }
    })();
  }
  function solveLogic(b) {
    const out = [];
    permutations(b.what.length, b.who.length, p => {
      if (b.hints.every(h => h.is !== undefined ? p[h.w] === h.is : !h.not.includes(p[h.w]))) out.push(p.slice());
    });
    return out;
  }
  function logicHints(b) {
    const subj = b.subj || 'の もちものは、';
    return b.hints.map(h => {
      if (h.is !== undefined) return b.who[h.w] + subj + b.what[h.is] + 'です。';
      const xs = h.not.map(i => b.what[i]);
      return b.who[h.w] + subj + (xs.length > 1 ? xs.map(x => x + 'でも').join(' ') : xs[0] + 'では') + ' ありません。';
    });
  }
  const REL = { '上': [1, 0, '[上|うえ]'], '下': [-1, 0, '[下|した]'], '右': [0, 1, '[右|みぎ]'], '左': [0, -1, '[左|ひだり]'] };
  const colName = (c, n) => n === 3 ? ['[左|ひだり]', 'まん[中|なか]', '[右|みぎ]'][c] : '[左|ひだり]から ' + (c + 1) + 'ばんめ';
  function roomHints(b) {
    const unit = b.unit || 'へや', fl = b.floorWord || 'かい';
    return b.hints.map(h => {
      if (h.at) return `${b.who[h.w]}は、${h.at[0]}${fl}の ${colName(h.at[1], b.cols)}の ${unit}に います。`;
      if (h.floor) return `${b.who[h.w]}は、${h.floor}${fl}に います。`;
      if (h.none) return `${b.who[h.of]}の すぐ ${REL[h.rel][2]}の ${unit}には、だれも いません。`;
      return `${b.who[h.w]}は、${b.who[h.of]}の すぐ ${REL[h.rel][2]}の ${unit}に います。`;
    });
  }
  function solveRooms(b) {
    const cells = b.floors * b.cols, out = [];
    const pos = i => [Math.floor(i / b.cols) + 1, i % b.cols];
    permutations(cells, b.who.length, p => {
      const ok = b.hints.every(h => {
        if (h.at) return pos(p[h.w])[0] === h.at[0] && pos(p[h.w])[1] === h.at[1];
        if (h.floor) return pos(p[h.w])[0] === h.floor;
        const [f, c] = pos(p[h.of]), tf = f + REL[h.rel][0], tc = c + REL[h.rel][1];
        if (tf < 1 || tf > b.floors || tc < 0 || tc >= b.cols) return false;
        const target = (tf - 1) * b.cols + tc;
        return h.none ? !p.includes(target) : p[h.w] === target;
      });
      if (ok) out.push(p.slice());
    });
    return out;
  }
  function solveMaze(b) {
    const g = b.g, R = g.length, C = g[0].length, paths = [];
    (function go(r, c, path) {
      if (r === R - 1 && c === C - 1) { paths.push(path.slice()); return; }
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= R || nc >= C || g[nr][nc] !== g[r][c] + b.step) continue;
        path.push([nr, nc]); go(nr, nc, path); path.pop();
      }
    })(0, 0, [[0, 0]]);
    return paths;
  }
  function combos(b) {
    const out = [], items = b.items;
    (function go(i, left, pick) {
      if (left === 0) { if (pick.length) out.push(pick.slice()); return; }
      if (i === items.length) return;
      for (let n = Math.floor(left / items[i][1]); n >= 0; n--) {
        if (n) pick.push([i, n]); go(i + 1, left - n * items[i][1], pick); if (n) pick.pop();
      }
    })(0, b.total, []);
    return out;
  }
  const count = (list, v) => list.filter(x => x === v).length;

  /* ---------- 小さな部品 ---------- */
  const line = cls => `<span class="ln ${cls || ''}"></span>`;
  // 答えを 書く 線の となりの たんい。「日」と「人」には、ふりがなを つけない：数を 書くと 読みが かわる（7日＝なのか、2人＝ふたり）ので、
  // 「にち」では まちがいに なり、「なのか」では 答えが わかって しまう。読みは、問題の「なん日（にち）」に ついて いる。
  const unit = r => `<span class="unit">${rb(String(r.u || '').replace(/^\[([日人])\|[^\]]+\]$/, '$1'))}</span>`;
  // 答えの 数と たんい。つづけると 読みが かわる 答えには、データに yomi（'なのか'・'ふたり'）を 書く。画面では ふりがなに、ガイドでは「7日（なのか）」に なる。
  const amount = (n, r) => r.yomi ? `[${n}${plain(r.u)}|${r.yomi}]` : `${n}${r.uw || r.u || ''}`;
  const amountText = (n, r) => plain(amount(n, r)) + (r.yomi ? `（${r.yomi}）` : '');
  function tableHTML(head, rows, cls) {
    const cell = c => c && typeof c === 'object' ? `<td class="blank"><span class="u">${rb(c.u || '')}</span></td>` : `<td>${rb(c)}</td>`;
    return `<table class="tb ${cls || ''}">${head ? '<thead><tr>' + head.map(h => `<th>${rb(h)}</th>`).join('') + '</tr></thead>' : ''}<tbody>${
      rows.map(r => '<tr>' + r.map((c, i) => i === 0 && head && head[0] !== undefined && typeof c === 'string' ? `<th>${rb(c)}</th>` : cell(c)).join('') + '</tr>').join('')}</tbody></table>`;
  }
  function clockSVG(h, m) {
    const pt = (deg, r) => [50 + r * Math.sin(deg * Math.PI / 180), 50 - r * Math.cos(deg * Math.PI / 180)];
    let s = '<circle cx="50" cy="50" r="46" fill="#fff" stroke="#1E2430" stroke-width="2.4"/>';
    for (let i = 0; i < 60; i++) { const a = pt(i * 6, 46), b = pt(i * 6, i % 5 ? 43.4 : 40.5); s += `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="#1E2430" stroke-width="${i % 5 ? .6 : 1.5}"/>`; }
    for (let n = 1; n <= 12; n++) { const p = pt(n * 30, 33); s += `<text x="${p[0].toFixed(1)}" y="${(p[1] + 3.7).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1E2430">${n}</text>`; }
    const hh = pt((h % 12) * 30 + m * .5, 21), mm = pt(m * 6, 35);
    s += `<path d="M50 50L${hh[0].toFixed(1)} ${hh[1].toFixed(1)}" stroke="#1E2430" stroke-width="4" stroke-linecap="round"/><path d="M50 50L${mm[0].toFixed(1)} ${mm[1].toFixed(1)}" stroke="#D95D39" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="50" r="2.6" fill="#1E2430"/>`;
    return `<svg class="clock" viewBox="0 0 100 100" role="img" aria-label="とけい">${s}</svg>`;
  }
  function mazeHTML(b, solved) {
    const path = solved ? (solveMaze(b)[0] || []).map(p => p.join(',')) : [];
    const R = b.g.length, C = b.g[0].length;
    return `<table class="maze ${solved ? 'solved' : ''} m${C}"><tbody>${b.g.map((row, r) => '<tr>' + row.map((v, c) => {
      const tag = r === 0 && c === 0 ? '<small>スタート</small>' : r === R - 1 && c === C - 1 ? '<small>ゴール</small>' : '';
      return `<td class="${tag ? 'end' : ''} ${path.includes(r + ',' + c) ? 'on' : ''}">${tag}${v}</td>`;
    }).join('') + '</tr>').join('')}</tbody></table>`;
  }
  const WD = ['[日|にち]', '[月|げつ]', '[火|か]', '[水|すい]', '[木|もく]', '[金|きん]', '[土|ど]'];


  /* ---------- 入学準備編から ふやした 型の 部品 ---------- */
  // たねから 同じ ならびを 作る らんすう（紙面と 画面で 同じ 絵に なる）
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cellName = v => v ? (ICONS[v] ? ICONS[v][0] : plain(v)) : 'なし';
  const gridHTML = (g, cls, mark) => `<table class="igrid ${cls || ''}"><tbody>${g.map((row, r) => '<tr>' + row.map((v, c) => `<td class="${mark ? mark(r, c) : ''}">${v ? (ICONS[v] ? icon(v) : rb(v)) : ''}</td>`).join('') + '</tr>').join('')}</tbody></table>`;
  const diffCells = b => { const out = []; b.a.forEach((row, r) => row.forEach((v, c) => { if (v !== b.b[r][c]) out.push([r, c]); })); return out; };
  // かぞえる 絵：ますに ばらばらに おいて、すこし ずらす
  function sceneSlots(b) {
    const rnd = rng(b.seed || 1), all = b.items.flatMap(([k, n]) => Array(n).fill(k));
    const cols = b.cols || Math.min(8, Math.max(4, Math.ceil(Math.sqrt(all.length * 2.4)))), rows = Math.ceil(all.length / cols);
    const slots = Array.from({ length: cols * rows }, (_, i) => i);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    return { rows, list: all.map((k, i) => ({ k, x: (slots[i] % cols + .5 + (rnd() - .5) * .34) / cols * 100, y: (Math.floor(slots[i] / cols) + .5 + (rnd() - .5) * .3) / rows * 100, rot: Math.round((rnd() - .5) * 30) })) };
  }
  // やじるしの とおりに すすむ
  const STEP = { '→': [0, 1], '←': [0, -1], '↑': [-1, 0], '↓': [1, 0] };
  function walkPath(b) {
    const path = [b.start.slice()];
    for (const m of b.moves) { const [r, c] = path[path.length - 1], d = STEP[m]; const nr = r + d[0], nc = c + d[1]; if (!b.g[nr] || b.g[nr][nc] === undefined) return null; path.push([nr, nc]); }
    return path;
  }
  const walkEnd = b => { const p = walkPath(b); return p && p[p.length - 1]; };
  const walkOpts = b => [...new Set(b.g.flat().filter(v => ICONS[v]))];
  // みちの めいろ（かべの ある めいろ）。みちは 1本だけ。
  function roadMaze(b) {
    const W = b.w, H = b.h, rnd = rng(b.seed || 1);
    const right = Array.from({ length: H }, () => Array(W).fill(false)), down = Array.from({ length: H }, () => Array(W).fill(false));   // true = とおれる
    const seen = Array.from({ length: H }, () => Array(W).fill(false)), stack = [[0, 0]];
    seen[0][0] = true;
    while (stack.length) {
      const [r, c] = stack[stack.length - 1];
      const next = [[r, c + 1], [r, c - 1], [r + 1, c], [r - 1, c]].filter(([y, x]) => y >= 0 && x >= 0 && y < H && x < W && !seen[y][x]);
      if (!next.length) { stack.pop(); continue; }
      const [y, x] = next[Math.floor(rnd() * next.length)];
      if (y === r) right[r][Math.min(c, x)] = true; else down[Math.min(r, y)][c] = true;
      seen[y][x] = true; stack.push([y, x]);
    }
    const open = (r, c, y, x) => Math.abs(r - y) + Math.abs(c - x) === 1 && (r === y ? right[r][Math.min(c, x)] : down[Math.min(r, y)][c]);
    const from = { '0,0': null }, queue = [[0, 0]];
    while (queue.length) {
      const [r, c] = queue.shift();
      for (const [y, x] of [[r, c + 1], [r, c - 1], [r + 1, c], [r - 1, c]]) if (y >= 0 && x >= 0 && y < H && x < W && !((y + ',' + x) in from) && open(r, c, y, x)) { from[y + ',' + x] = [r, c]; queue.push([y, x]); }
    }
    const path = []; for (let p = [H - 1, W - 1]; p; p = from[p.join(',')]) path.unshift(p);
    return { right, down, open, path };
  }
  function roadSVG(b, solved) {
    const m = roadMaze(b), W = b.w, H = b.h; let d = '';
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (c < W - 1 && !m.right[r][c]) d += `M${(c + 1) * 10} ${r * 10}v10`;
      if (r < H - 1 && !m.down[r][c]) d += `M${c * 10} ${(r + 1) * 10}h10`;
    }
    return `<svg viewBox="-1 -1 ${W * 10 + 2} ${H * 10 + 2}" role="img" aria-label="めいろ"><rect x="0" y="0" width="${W * 10}" height="${H * 10}" rx="1.500" fill="#fff" stroke="#1E2430" stroke-width="1.100"/>
      <path d="${d}" fill="none" stroke="#1E2430" stroke-width="1.100" stroke-linecap="round"/>${solved ? `<polyline points="${m.path.map(([r, c]) => (c * 10 + 5) + ',' + (r * 10 + 5)).join(' ')}" fill="none" stroke="#D95D39" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      ${iconAt(b.from || 'usagi', 1.500, 1.500, 7)}${iconAt(b.to || 'ie', (W - 1) * 10 + 1.500, (H - 1) * 10 + 1.500, 7)}</svg>`.replace(/\.(\d)00/g, '.$1');
  }
  // てんつなぎ
  function dotsSVG(b, solved) {
    const cx = b.pts.reduce((a, p) => a + p[0], 0) / b.pts.length, cy = b.pts.reduce((a, p) => a + p[1], 0) / b.pts.length;
    const pts = b.pts.map(p => p.join(',')).join(' ');
    return `<svg class="dots ${solved ? 'solved' : ''}" viewBox="-6 -6 112 112" role="img" aria-label="てんつなぎ">${b.deco || ''}${solved ? `<${b.closed === false ? 'polyline' : 'polygon'} points="${pts}" class="dl"/>` : ''}${b.pts.map((p, i) => {
      const dx = p[0] - cx, dy = p[1] - cy, len = Math.hypot(dx, dy) || 1;
      return `<g data-d="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="6" class="hit"/><circle cx="${p[0]}" cy="${p[1]}" r="1.400" class="d"/><text x="${(p[0] + dx / len * 5.600).toFixed(1)}" y="${(p[1] + dy / len * 5.600).toFixed(1)}">${i + 1}</text></g>`;
    }).join('')}</svg>`.replace(/\.(\d)00/g, '.$1');
  }
  // あみだくじ：rungs = [[左から なん本めと そのとなりの あいだ（0はじまり）, 上から なんだんめ（0はじまり）]]
  function amidaMap(b) {
    const has = (c, r) => b.rungs.some(x => x[0] === c && x[1] === r), rows = b.rows || Math.max(...b.rungs.map(x => x[1])) + 1;
    return b.top.map((_, i) => { let p = i; for (let r = 0; r < rows; r++) { if (has(p, r)) p++; else if (has(p - 1, r)) p--; } return p; });
  }
  function amidaFig(b) {
    const n = b.top.length, rows = b.rows || Math.max(...b.rungs.map(x => x[1])) + 1, Hh = rows * 8 + 8;
    return `<div class="amida" style="--n:${n}"><div class="arow">${b.top.map(x => `<span>${rb(x)}</span>`).join('')}</div>
      <svg viewBox="0 0 ${n * 20} ${Hh}" preserveAspectRatio="none" role="img" aria-label="あみだくじ"><path d="${b.top.map((_, i) => `M${i * 20 + 10} 0V${Hh}`).join('')}${b.rungs.map(([c, r]) => `M${c * 20 + 10} ${r * 8 + 8}h20`).join('')}" fill="none" stroke="#1E2430" stroke-width="1.200" vector-effect="non-scaling-stroke"/></svg>
      <div class="arow">${b.bottom.map(x => `<span>${rb(x)}</span>`).join('')}</div></div>`;
  }
  const TRACE = { straight: 'M24 11H136', zig: 'M24 16L38 6 52 16 66 6 80 16 94 6 108 16 122 6 136 16', wave: 'M24 11q7-10 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0', yama: 'M24 17q28-22 56 0 28-22 56 0', kaku: 'M24 16V6H46V16H68V6H90V16H112V6H136' };
  const traceLine = l => `<svg viewBox="0 0 160 22" role="img" aria-label="なぞる せん">${iconAt(l.from, 1, 1, 20)}${iconAt(l.to, 139, 1, 20)}<path d="${TRACE[l.type]}" fill="none" stroke="#EEF0F2" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${TRACE[l.type]}" fill="none" stroke="#8D95A0" stroke-width="1.100" stroke-dasharray="2.600 2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`.replace(/\.(\d)00/g, '.$1');
  const paintRow = (r, on) => `<div class="paint">${r.l ? `<b>${rb(r.l)}</b>` : ''}${r.a ? '<span class="pe">ひだり</span>' : ''}${Array.from({ length: r.cells }, (_, i) => `<i class="${on && on.includes(i) ? 'on' : ''}"></i>`).join('')}${r.a ? '<span class="pe">みぎ</span>' : ''}</div>`;
  const chainText = w => plain(String(w).replace(/\{[^}]+\}/g, ''));

  // ビンゴで そろう れつ。w = [上, 左, 左上から 右下, 右上から 左下] の 書きかた（ガイドは 漢字、画面は かな）
  function bingoLines(b, w) {
    const hit = b.g.map(r => r.map(e => evalExpr(e) === b.target)), n = b.g.length, lines = [];
    for (let i = 0; i < n; i++) { if (hit[i].every(Boolean)) lines.push(`${w[0]}から ${i + 1}ばんめの よこの れつ`); if (hit.every(r => r[i])) lines.push(`${w[1]}から ${i + 1}ばんめの たての れつ`); }
    if (hit.every((r, i) => r[i])) lines.push(`${w[2]}への ななめ`);
    if (hit.every((r, i) => r[n - 1 - i])) lines.push(`${w[3]}への ななめ`);
    return lines;
  }

  /* ---------- 問題ブロック: html(b) と answer(b) ---------- */
  const K = {
    text: { html: b => `<p class="tx">${rb(b.s)}</p>` },
    hints: { html: b => `<div class="hints"><b>${rb(b.title || 'ヒント')}</b><ul>${b.items.map(i => `<li>${rb(i)}</li>`).join('')}</ul></div>` },
    memo: { html: b => `<div class="memo"><b>${rb(b.title)}</b><ul>${b.items.map(i => `<li>${rb(i)}</li>`).join('')}</ul></div>` },
    calc: {
      html: b => (b.rows || [b]).map(r => `<div class="calc">${r.l ? `<span class="rl">${rb(r.l)}</span>` : ''}<span class="lab">しき</span>${line('grow')}<span class="lab">${r.uw ? 'こたえ・たんい' : 'こたえ'}</span>${line(r.uw ? 'mid' : 'short')}${unit(r)}</div>`).join(''),
      answer: b => (b.rows || [b]).map(r => `${r.l ? plain(r.l) + '：' : ''}${fmtExpr(r.e)} ＝ ${evalExpr(r.e)}　答え：${amountText(evalExpr(r.e), r)}${r.alt ? `（${fmtExpr(r.alt)} ＝ ${evalExpr(r.alt)} でも OK）` : ''}`)
    },
    ans: {
      html: b => `<div class="ansrow ${b.stack ? 'stack' : ''} ${b.sep ? 'sepd' : ''}">${(b.rows || [b]).map(r => `<span class="ai">${r.l ? `<span class="lab">${rb(r.l)}</span>` : ''}${line(r.w || (b.rows && !b.stack ? 'short' : 'mid'))}${unit(r)}</span>`).join(b.sep ? `<span class="sep">${rb(b.sep)}</span>` : '')}</div>`,
      answer: b => [(b.rows || [b]).map(r => `${r.l ? plain(r.l).replace(/[→：]\s*$/, '') + '：' : ''}${amountText(r.a, r)}`).join(b.sep ? ' ' + plain(b.sep) + ' ' : b.stack ? '／' : '、')]
    },
    write: {
      html: b => `<div class="wr">${b.pre ? `<p class="fixed">${rb(b.pre)}</p>` : ''}${Array.from({ length: b.lines || 1 }, (_, i) => `<div class="wl">${b.labels && b.labels[i] ? `<span class="lab">${rb(b.labels[i])}</span>` : ''}</div>`).join('')}${b.post ? `<p class="fixed">${rb(b.post)}</p>` : ''}</div>`,
      answer: b => arr(b.a).map(plain)
    },
    ox: {
      html: b => `<table class="ox"><tbody>${b.items.map(i => `<tr><td class="box"></td><td>${rb(i[0])}</td></tr>`).join('')}</tbody></table>`,
      answer: b => b.pick ? ['○を つけるもの：' + b.items.filter(i => i[1]).map(i => '「' + plain(i[0]) + '」').join('')]
        : ['上から ' + b.items.map(i => i[1] ? '○' : '×').join('・')].concat(b.items.filter(i => i[2]).map(i => '・' + plain(i[2])))
    },
    order: {
      html: b => `<table class="ox"><tbody>${b.items.map(i => `<tr><td class="box"></td><td>${rb(i[0])}</td></tr>`).join('')}</tbody></table>`,
      answer: b => ['上から ' + b.items.map(i => i[1]).join('・'),
        '（' + b.items.slice().sort((x, y) => x[1] - y[1]).map(i => plain(i[0]).replace(/[。、]$/, '')).join(' → ') + '）']
    },
    pick: {
      html: b => b.stack ? `<ul class="pickl">${b.opts.map(o => `<li>${rb(o)}</li>`).join('')}</ul>` : `<div class="pick">${b.opts.map(o => `<span>${rb(o)}</span>`).join('<i>・</i>')}</div>`,
      answer: b => [b.a == null ? 'どれを えらんでも OK' : arr(b.a).map(i => plain(b.opts[i])).join('、')]
    },
    match: {
      html: b => `<div class="match ${b.narrow ? 'narrow' : ''}">${b.l.map((x, i) => `<div class="mrow"><span class="mi">${rb(x)}</span><span class="dot"></span><span class="gap"></span><span class="dot"></span><span class="mi">${rb(b.r[i])}</span></div>`).join('')}</div>`,
      answer: b => b.l.map((x, i) => `${plain(x)} — ${plain(b.r[b.a[i]])}`)
    },
    table: {
      html: b => tableHTML(b.head, b.rows, b.cls),
      answer: b => b.rows.filter(r => r.some(c => c && typeof c === 'object')).map(r => (typeof r[0] === 'string' ? plain(r[0]) + '：' : '') +
        r.map((c, i) => c && typeof c === 'object' ? (b.head && b.head[i] && typeof r[0] === 'string' ? plain(b.head[i]) + ' ' : '') + plain(c.a) + plain(c.u || '') : null).filter(Boolean).join('／'))
    },
    pattern: {
      html: b => `<table class="pat ${b.noidx ? 'num' : ''}"><tbody>${b.noidx ? '' : `<tr>${b.seq.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr>`}<tr>${b.seq.map((v, i) => `<td>${b.free || (b.blanks || []).includes(i) ? '' : rb(v)}</td>`).join('')}</tr></tbody></table>`,
      answer: b => b.free ? arr(b.a).map(plain) : [b.noidx ? b.seq.map((v, i) => b.blanks.includes(i) ? `【${v}】` : v).join('、') : b.blanks.map(i => `${i + 1}ばんめ：${plain(b.seq[i])}`).join('、')].concat(arr(b.note).map(plain))
    },
    fill: {
      html: b => `${b.bank ? `<div class="bank">${b.bank.map(rb).join('<i>・</i>')}</div>` : ''}<ol class="fill">${b.items.map((i, n) => `<li><span class="cn">${CIRC[n]}</span>${rb(i[0])}</li>`).join('')}</ol>`,
      answer: b => [b.items.map((i, n) => CIRC[n] + ' ' + plain(i[1])).join('　')]
    },
    sort: {
      html: b => `<div class="bank cards">${b.bank.map(x => `<span>${rb(x)}</span>`).join('')}</div><table class="tb sortt"><tbody>${b.groups.map(g => `<tr><th>${rb(g[0])}</th><td></td></tr>`).join('')}</tbody></table>`,
      answer: b => b.groups.map(g => `${plain(g[0])}：${g[1].map(plain).join('・')}`)
    },
    logic: {
      html: b => `<div class="hints num"><b>ヒント</b><ol>${logicHints(b).map(h => `<li>${rb(h)}</li>`).join('')}</ol></div>${
        b.table ? `<p class="tx sm">わかった ところから、ひょうに「○」と「×」を かいて せいり しよう。</p>` + tableHTML([''].concat(b.what), b.who.map(w => [w].concat(b.what.map(() => ({})))), 'grid') : ''}
        <div class="ansrow names">${b.who.map(w => `<span class="ai"><span class="lab">${rb(w)}</span>${line('mid')}</span>`).join('')}</div>`,
      answer: b => { const s = solveLogic(b)[0] || []; return [b.who.map((w, i) => `${plain(w)}：${plain(b.what[s[i]])}`).join('／')]; }
    },
    rooms: {
      html: b => `<div class="hints num"><b>ヒント</b><ol>${roomHints(b).map(h => `<li>${rb(h)}</li>`).join('')}</ol></div>${roomsTable(b, null)}`,
      answer: b => [], extra: b => roomsTable(b, solveRooms(b)[0] || [])
    },
    maze: {
      html: b => `<div class="mazewrap">${b.label ? `<p class="mlabel">${rb(b.label)}</p>` : ''}${mazeHTML(b, false)}</div>`,
      answer: b => { const p = solveMaze(b)[0] || []; return [(b.label ? plain(b.label) + '　' : '') + p.map(([r, c]) => b.g[r][c]).join('→\u200b')]; },
      extra: b => mazeHTML(b, true)
    },
    bars: {
      html: b => `<table class="bars"><tbody>${b.rows.map(r => `<tr><th>${rb(r[0])}</th>${Array.from({ length: b.cells }, (_, i) => `<td>${i + 1}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
      answer: b => [b.rows.map(r => `${plain(r[0])}：${r[1]}マス`).join('、') + ' を ぬる']
    },
    picto: {
      html: b => `<div class="bank cards">${b.cards.map(x => `<span>${rb(x)}</span>`).join('')}</div><table class="picto"><tbody>${Array.from({ length: b.max }, (_, i) => `<tr><th>${b.max - i}</th>${b.cols.map(() => '<td></td>').join('')}</tr>`).join('')}<tr><th></th>${b.cols.map(c => `<th class="cl">${rb(c)}</th>`).join('')}</tr></tbody></table>`,
      answer: b => [b.cols.map(c => `${plain(c)} ${count(b.cards, c)}`).join('／')]
    },
    hidden: {
      html: b => `<div class="hid">${b.lines.map(l => `<p>${rb(l)}</p>`).join('')}</div>`,
      answer: b => arr(b.a).map(plain)
    },
    chart: {
      html: b => { let s = '<table class="chart"><tbody>'; for (let r = b.from; r <= b.to; r += 10) { s += '<tr>'; for (let v = r; v < r + 10; v++) s += `<td>${v > b.to || b.blanks.includes(v) ? '' : v}</td>`; s += '</tr>'; } return s + '</tbody></table>'; },
      answer: b => ['空いているマス：' + b.blanks.slice().sort((x, y) => x - y).join('、')]
    },
    clocks: {
      html: b => `<div class="clocks">${b.items.map((t, i) => `<figure>${clockSVG(t[0], t[1])}<figcaption>${CIRC[i]}<i></i></figcaption></figure>`).join('')}</div>`,
      answer: b => [b.items.map((t, i) => `${CIRC[i]} ${t[0]}時${t[1] ? (t[1] === 30 ? '30分（' + t[0] + '時半）' : t[1] + '分') : ''}`).join('　')]
    },
    bingo: {
      html: b => `<table class="tb bingo"><tbody>${b.g.map(r => '<tr>' + r.map(e => `<td>${fmtExpr(e)}</td>`).join('') + '</tr>').join('')}</tbody></table>`,
      answer: b => [`答えが ${b.target} になる式：` + b.g.flat().filter(e => evalExpr(e) === b.target).map(fmtExpr).join('、'), 'そろう れつ：' + bingoLines(b, ['上', '左', '左上から 右下', '右上から 左下']).join('、')],
      lines: b => bingoLines(b, []).length
    },
    // 絵を ならべて 数えさせる。rows = [[アイコン名, 数, ラベル]]、line = [アイコン名…]（ひだりから みぎへ 1れつ）
    pics: {
      html: b => b.line ? `<div class="pics line"><span>ひだり</span>${b.line.map(icon).join('')}<span>みぎ</span></div>`
        : `<div class="pics">${b.rows.map(r => `<div>${r[2] ? `<b>${rb(r[2])}</b>` : ''}<span>${icon(r[0]).repeat(r[1])}</span></div>`).join('')}</div>`
    },
    tens: {
      html: b => `<div class="tens">${b.items.map(it => `<div class="tg"><b>${rb(it.label)}</b><div class="tgi">${Array.from({ length: it.tens }, () => `<span class="ten">${'<i></i>'.repeat(10)}</span>`).join('')}<span class="ones">${'<i></i>'.repeat(it.ones)}</span></div></div>`).join('')}</div>`
    },
    strips: {
      html: b => `<table class="strips"><tbody>${b.rows.map((r, n) => `<tr><th>${rb(r[0])}</th>${Array.from({ length: b.max }, (_, i) => `<td class="${i < r[1] ? 'f f' + n : ''}"></td>`).join('')}</tr>`).join('')}</tbody></table>`
    },
    cal: {
      html: b => {
        let s = `<div class="calwrap">${b.title ? `<b>${rb(b.title)}</b>` : ''}<table class="cal"><thead><tr>${WD.map(w => `<th>${rb(w)}</th>`).join('')}</tr></thead><tbody>`;
        const first = new Date(b.y, b.m - 1, b.from || 1), last = b.to || new Date(b.y, b.m, 0).getDate();
        let d = (b.from || 1) - first.getDay();
        while (d <= last) { s += '<tr>'; for (let i = 0; i < 7; i++, d++) s += `<td class="${(b.mark || []).includes(d) ? 'mk' : ''}">${d >= (b.from || 1) && d <= last ? d : ''}</td>`; s += '</tr>'; }
        return s + '</tbody></table></div>';
      }
    },
    draw: {
      html: b => `<div class="draw ${b.face ? 'face' : ''}" style="height:${b.h || 50}mm">${b.face ? '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><ellipse cx="50" cy="52" rx="40" ry="45" fill="none" stroke="#1E2430" stroke-width="1.2"/><path d="M12 40c-6-2-8 14 0 16M88 40c6-2 8 14 0 16" fill="none" stroke="#1E2430" stroke-width="1.2"/></svg>' : ''}</div>`,
      answer: b => arr(b.a).map(plain)
    },
    combo: {
      html: b => `<div class="wr">${Array.from({ length: b.count || 3 }, (_, i) => `<div class="wl"><span class="lab">${CIRC[i]}</span></div>`).join('')}</div>`,
      answer: b => { const all = combos(b); return [`次の ${all.length}通りから${all.length > (b.count || 3) ? '、ちがう ' + (b.count || 3) + '通り' : ''}。`].concat(all.map(c => '・' + c.map(([i, n]) => plain(b.items[i][0]) + (n > 1 ? ' ' + n + 'つ' : '')).join(' と ') + '（' + c.map(([i, n]) => Array(n).fill(b.items[i][1]).join('＋')).join('＋') + '＝' + b.total + '）')); }
    },
    // ---- 入学準備編から ふやした 型 ----
    // 絵や ことばを ならべた ます（たなの「うえ・した・みぎ・ひだり」など）
    grid: { html: b => `<div class="igwrap">${b.title ? `<b>${rb(b.title)}</b>` : ''}${gridHTML(b.g)}</div>` },
    // ばらばらに ならんだ 絵を かぞえる。items = [[アイコン名, 数]]
    scene: {
      html: b => { const sc = sceneSlots(b); return `<div class="scene" style="height:${sc.rows * 15 + 3}mm">${sc.list.map(i => `<span style="left:${i.x.toFixed(1)}%;top:${i.y.toFixed(1)}%;rotate:${i.rot}deg">${icon(i.k)}</span>`).join('')}</div>`; },
      answer: b => ['絵の数：' + b.items.map(([k, n]) => `${ICONS[k][0]} ${n}`).join('／')]
    },
    // まちがいさがし。a と b は 同じ 大きさの ます
    diff: {
      html: b => `<div class="diff"><figure><figcaption>ひだり</figcaption>${gridHTML(b.a)}</figure><figure><figcaption>みぎ</figcaption>${gridHTML(b.b)}</figure></div>`,
      answer: b => [`ちがう ところは ${diffCells(b).length}こ：` + diffCells(b).map(([r, c]) => `上から${r + 1}・左から${c + 1}（${cellName(b.a[r][c])} → ${cellName(b.b[r][c])}）`).join('、')],
      extra: b => `<div class="diff one">${gridHTML(b.b, '', (r, c) => b.a[r][c] !== b.b[r][c] ? 'mk' : '')}</div>`
    },
    // やじるしの とおりに すすむ。g の '' は 空きます、start = [行, 列]、moves = '→→↓'
    walk: {
      // fig は「ます ＋ すすみかた」まで（.wside を 開いたまま 返す。html や 画面の 部品が つづきを 入れて 閉じる）
      fig: b => `${gridHTML(b.g, 'wg', (r, c) => r === b.start[0] && c === b.start[1] ? 'st' : '')}<div class="wside"><div class="moves"><span>すすみかた</span>${[...b.moves].map(m => `<i>${m}</i>`).join('')}</div>`,
      html: b => `<div class="walk">${K.walk.fig(b)}<div class="pick">${walkOpts(b).map(k => `<span>${icon(k)}</span>`).join('<i>・</i>')}</div></div></div>`,
      answer: b => { const e = walkEnd(b); return [cellName(b.g[e[0]][e[1]]) + ' に つく']; },
      extra: b => { const path = walkPath(b).map(p => p.join(',')); return gridHTML(b.g, 'wg', (r, c) => (r === b.start[0] && c === b.start[1] ? 'st ' : '') + (path.includes(r + ',' + c) ? 'on' : '')); }
    },
    // まるに いろを ぬる。cells = まるの数、a = [左から なんばんめ（0はじまり）] か、count = ぬる数（どこでも よい）。rows で 何行でも
    paint: {
      html: b => (b.rows || [b]).map(r => paintRow(r, null)).join(''),
      answer: b => (b.rows || [b]).map(r => (r.l ? plain(r.l) + '：' : '') + (r.a ? `左から ${r.a.map(i => i + 1).join('・')}ばんめを ぬる` : `${r.count}こ ぬる（どこを ぬっても OK）`)),
      extra: b => (b.rows || [b]).map(r => paintRow(r, r.a || Array.from({ length: r.count }, (_, i) => i))).join('')
    },
    // なぞる。chars / items = [{w, icon}]（うすい字と あいた ます）、lines = [{from, to, type}]（せん）
    trace: {
      html: b => b.lines ? `<div class="tlines">${b.lines.map(traceLine).join('')}</div>`
        : `<div class="trace">${(b.items || [...b.chars].map(c => ({ w: c }))).map(it => `<div class="trow">${it.icon ? icon(it.icon) : ''}${[...it.w].map(c => `<span class="tc g">${esc(c)}</span>`).join('')}${Array.from({ length: (b.boxes == null ? 2 : b.boxes) * [...it.w].length }, () => '<span class="tc"></span>').join('')}</div>`).join('')}</div>`,
      answer: b => [b.lines ? 'せんから 大きく はみ出さずに、さいごまで なぞれて いれば OK' : 'なぞった あと、あいた ますに 自分でも 書けて いれば OK（形が 少し ちがっても だいじょうぶ）']
    },
    // てんつなぎ。pts = [[x, y]]（0〜100）、name = できる 形
    dots: {
      html: b => dotsSVG(b, false),
      answer: b => [`1から ${b.pts.length}まで じゅんに つなぐと、「${plain(b.name)}」が できる`],
      extra: b => dotsSVG(b, true)
    },
    // みちの めいろ。w・h = ますの数、seed = たね、from・to = アイコン名
    road: {
      html: b => `<div class="road">${roadSVG(b, false)}</div>`,
      answer: b => ['かべに ぶつからずに ゴールまで 行ければ OK（道は 1本だけ）'],
      extra: b => `<div class="road">${roadSVG(b, true)}</div>`
    },
    // あみだくじ
    amida: {
      fig: amidaFig,
      html: b => `${amidaFig(b)}<div class="amans">${b.top.map(x => `<span>${rb(x)}<em>→</em><i class="abox"></i></span>`).join('')}</div>`,
      answer: b => { const m = amidaMap(b); return [b.top.map((x, i) => `${plain(x)} → ${plain(b.bottom[m[i]])}`).join('／')]; }
    },
    // しりとり。seq の null が あなあき、bank から えらぶ、a = あなに 入る ことば（じゅんに）
    chain: {
      html: b => `<div class="chain">${b.seq.map((w, i) => `${i ? '<i>→</i>' : ''}<span class="${w == null ? 'cb' : ''}">${w == null ? '' : rb(w)}</span>`).join('')}</div><div class="bank">${b.bank.map(rb).join('<i>・</i>')}</div>`,
      answer: b => { let n = 0; return [b.seq.map(w => w == null ? '【' + plain(b.a[n++]) + '】' : chainText(w)).join(' → ')]; }
    }
  };
  function roomsTable(b, sol) {
    let s = `<table class="rooms ${sol ? 'solved' : ''}"><tbody>`;
    for (let f = b.floors; f >= 1; f--) {
      s += '<tr>';
      for (let c = 0; c < b.cols; c++) {
        const idx = (f - 1) * b.cols + c, who = sol ? sol.indexOf(idx) : -1;
        s += `<td><small>${f}0${c + 1}</small>${sol ? (who >= 0 ? rb(b.short ? b.short[who] : b.who[who]) : '×') : ''}</td>`;
      }
      s += '</tr>';
    }
    return s + '</tbody></table>';
  }

  /* ---------- 画面（play.js）で 見せる こたえ ----------
   * answer(b) は 解答ガイド（おうちの方）むけの 書きかたで、漢字に ふりがなが ない。画面の こたえは 子どもが 読むので、かなで 組みなおす。
   * 手で 書いた 解答例・説明（a・n・○×の 3つめ・note）は、ふりがなの ない 漢字が なければ 子どもむけ（kid）に、あれば おうちの方むけ（adult）に 分ける。
   * 子どもにも 読ませたい 文は、データに [漢字|よみ] で ふりがなを 書く（ガイドは plain で ふりがなを 外すので、紙は 変わらない）。
   * 「（自由）」は「こたえは ひとつでは ない」の しるし（free）として 外し、画面が ひとこと そえる。 */
  const bareKanji = s => /[一-龯々]/.test(String(s).replace(/\[[^\]|]+\|[^\]]+\]/g, ''));
  const nb = s => `<span class="nb">${s}</span>`;
  const clockWords = (h, m) => `${h}じ${m ? (m === 30 ? `30ぷん（${h}じはん）` : m + (m % 10 ? 'ふん' : 'ぷん')) : ''}`;   // 10ぷん・15ふん
  function kidText(raw) {
    let t = String(raw), free = false; const adult = [];
    if (/^自由(?:。|（|$)/.test(t)) { free = true; t = t.replace(/^自由。?/, '').replace(/^（(.*)）$/, '$1'); }
    const tail = t.match(/（([^（）]*)）$/);
    if (tail) {
      const rest = tail[1].replace(/^自由(?:。|$)/, ''), marked = rest !== tail[1], head = t.slice(0, tail.index);
      if (marked) free = true;
      // かっこの 中だけが おうちの方むけ（「（ひき算の 場面に なって いれば OK）」など）なら、かっこの 前は 子どもに 見せる。
      if (marked || (bareKanji(rest) && !bareKanji(head.replace(/^(?:例|別の答え)：/, '')))) {
        t = head;
        if (bareKanji(rest)) adult.push(plain(rest)); else if (rest) t += `（${rest}）`;
      }
    }
    if (bareKanji(t.replace(/^(?:例|別の答え)：/, ''))) { adult.unshift(plain(t)); t = ''; }
    return { kid: t ? [rb(t.replace(/^例：/, 'れい：').replace(/^別の答え：/, 'ほかの こたえ：').replace(/ ?OK/g, ' いいよ'))] : [], adult, free };
  }
  const KID = {
    calc: (b, kid) => (b.rows || [b]).forEach(r => {
      const v = evalExpr(r.e);
      kid.push(`${r.l ? rb(r.l) + '　' : ''}${nb(`しき　${fmtExpr(r.e)} ＝ ${v}`)}　${nb(`こたえ　${rb(amount(v, r))}`)}`);
      if (r.alt) kid.push(`（${fmtExpr(r.alt)} ＝ ${evalExpr(r.alt)} でも いいよ）`);
    }),
    ans: (b, kid, hand) => {
      const rows = b.rows || [b];
      if (rows.some(r => bareKanji(r.a))) return rows.forEach(r => hand(r.a));
      kid.push(rows.map(r => nb(`${r.l ? rb(r.l) + ' ' : ''}${rb(amount(r.a, r))}`)).join(b.sep ? ` ${rb(b.sep)} ` : b.stack ? '<br>' : '、'));
    },
    ox: (b, kid, hand) => {
      if (b.pick) return kid.push('○を つける もの：' + b.items.filter(i => i[1]).map(i => '「' + rb(i[0]) + '」').join(''));
      kid.push('うえから ' + b.items.map(i => i[1] ? '○' : '×').join('・'));
      b.items.forEach(i => i[2] && hand(i[2]));
    },
    order: (b, kid) => kid.push('うえから ' + b.items.map(i => i[1]).join('・'), '（' + b.items.slice().sort((x, y) => x[1] - y[1]).map(i => rb(String(i[0]).replace(/[。、]$/, ''))).join(' → ') + '）'),
    pick: (b, kid) => kid.push(b.a == null ? 'どれを えらんでも いいよ。' : arr(b.a).map(i => rb(b.opts[i])).join('、')),
    match: (b, kid) => b.l.forEach((x, i) => kid.push(`${rb(x)} — ${rb(b.r[b.a[i]])}`)),
    table: (b, kid) => b.rows.filter(r => r.some(c => c && typeof c === 'object')).forEach(r => kid.push((typeof r[0] === 'string' ? rb(r[0]) + '：' : '') +
      r.map((c, i) => c && typeof c === 'object' ? nb((b.head && b.head[i] && typeof r[0] === 'string' ? rb(b.head[i]) + ' ' : '') + rb(c.a) + rb(c.u || '')) : null).filter(Boolean).join('／'))),
    pattern: (b, kid, hand) => {
      if (b.free) return arr(b.a).forEach(hand);
      kid.push(b.noidx ? b.seq.map((v, i) => b.blanks.includes(i) ? `【${v}】` : v).join('、') : b.blanks.map(i => nb(`${i + 1}ばんめ：${rb(b.seq[i])}`)).join('、'));
      arr(b.note).forEach(hand);
    },
    fill: (b, kid, hand) => b.items.some(i => bareKanji(i[1])) ? b.items.forEach((i, n) => hand(CIRC[n] + ' ' + i[1])) : kid.push(b.items.map((i, n) => nb(CIRC[n] + ' ' + rb(i[1]))).join('　')),
    sort: (b, kid) => b.groups.forEach(g => kid.push(`${rb(g[0])}：${g[1].map(rb).join('・')}`)),
    logic: (b, kid) => { const s = solveLogic(b)[0] || []; kid.push(b.who.map((w, i) => nb(`${rb(w)}：${rb(b.what[s[i]])}`)).join('／')); },
    rooms: () => {},
    maze: (b, kid) => { const p = solveMaze(b)[0] || []; kid.push((b.label ? rb(b.label) + '　' : '') + p.map(([r, c]) => b.g[r][c]).join('→\u200b')); },
    bars: (b, kid) => kid.push(b.rows.map(r => nb(`${rb(r[0])}：${r[1]}ます`)).join('、') + ' を ぬる'),
    picto: (b, kid) => kid.push(b.cols.map(c => nb(`${rb(c)} ${count(b.cards, c)}`)).join('／')),
    chart: (b, kid) => kid.push('あいて いた ます：' + b.blanks.slice().sort((x, y) => x - y).join('、')),
    clocks: (b, kid) => kid.push(b.items.map((t, i) => nb(`${CIRC[i]} ${clockWords(t[0], t[1])}`)).join('　')),
    bingo: (b, kid) => kid.push(`こたえが ${b.target}に なる しき：` + b.g.flat().filter(e => evalExpr(e) === b.target).map(e => nb(fmtExpr(e))).join('、'),
      'そろう れつ：' + bingoLines(b, ['うえ', 'ひだり', 'ひだりうえから みぎした', 'みぎうえから ひだりした']).join('、')),
    combo: (b, kid) => {
      const all = combos(b), n = b.count || 3;
      kid.push(`ぴったりの かいかたは、ぜんぶで ${all.length}とおり。${all.length > n ? `ちがう ${n}とおりが できたら いいよ。` : ''}`,
        ...all.map(c => '・' + c.map(([i, k]) => nb(rb(b.items[i][0]) + (k > 1 ? ` ${k}つ` : ''))).join(' と ') + nb('（' + c.map(([i, k]) => Array(k).fill(b.items[i][1]).join('＋')).join('＋') + '＝' + b.total + '）')));
    },
    scene: (b, kid) => kid.push('えの かず：' + b.items.map(([k, n]) => nb(`${ICONS[k][0]} ${n}`)).join('／')),
    diff: (b, kid) => kid.push(`ちがう ところは ${diffCells(b).length}こ。`),
    walk: (b, kid) => { const e = walkEnd(b); kid.push(cellName(b.g[e[0]][e[1]]) + 'に つくよ。'); },
    paint: (b, kid) => (b.rows || [b]).forEach(r => kid.push((r.l ? rb(r.l) + '：' : '') + (r.a ? `ひだりから ${r.a.map(i => i + 1).join('・')}ばんめを ぬる` : `${r.count}こ ぬる（どこを ぬっても いいよ）`))),
    trace: (b, kid) => kid.push(b.lines ? 'せんから おおきく はみださずに、さいごまで なぞれたら いいよ。' : 'なぞった あと、あいた ますに じぶんでも かけたら いいよ。かたちが すこし ちがっても だいじょうぶ。'),
    dots: (b, kid) => kid.push(`1から ${b.pts.length}まで じゅんに つなぐと、${bareKanji(b.name) ? 'えが' : `「${rb(b.name)}」が`} できるよ。`),
    road: (b, kid) => kid.push('かべに ぶつからずに、ゴールまで いけたら いいよ。'),
    amida: (b, kid) => { const m = amidaMap(b); kid.push(b.top.map((x, i) => nb(`${rb(x)} → ${rb(b.bottom[m[i]])}`)).join('／')); },
    chain: (b, kid) => { let n = 0; kid.push(b.seq.map(w => nb(w == null ? '【' + rb(b.a[n++]) + '】' : rb(String(w).replace(/\{[^}]+\}/g, '')))).join(' → ')); }
  };
  // { kid: 子どもむけの 行（HTML）, adult: おうちの方むけの 行（文字）, extra: 図, free: こたえが ひとつでは ない }
  function screenAnswer(b) {
    const out = { kid: [], adult: [], extra: K[b.k].extra ? K[b.k].extra(b) : '', free: false };
    const hand = text => { const r = kidText(text); out.kid.push(...r.kid); out.adult.push(...r.adult); out.free = out.free || r.free; };
    (KID[b.k] || ((x, kid, h) => arr(x.a).forEach(h)))(b, out.kid, hand);
    arr(b.n).forEach(hand);
    return out;
  }

  /* ---------- プリント 1 まい ---------- */
  // 月ごとの号は weeks（4週×5まい）＋ extra（おまけ8まい）。テーマべつの本は sections（まとまりごとの まい数は自由）。
  function flat(issue) {
    const list = [];
    if (issue.sections) {
      issue.sections.forEach((sec, i) => sec.sheets.forEach((s, si) => list.push({ s, sec: i + 1, wt: sec.title, n: si + 1, of: sec.sheets.length, kind: sec.kind || 'ki', tag: sec.tag })));
      return list;
    }
    issue.weeks.forEach((w, wi) => w.sheets.forEach((s, si) => list.push({ s, week: wi + 1, wt: w.title, n: si + 1, kind: si === 4 ? 'ch' : 'ki' })));
    issue.extra.forEach((s, si) => list.push({ s, n: si + 1, kind: 'om' }));
    return list;
  }
  const countText = issue => issue.count || 'きほん 16まい ＋ チャレンジ 4まい ＋ おまけ 8まい';

  /* ---------- ほうこく と ひとこと ----------
   * おはなし探偵の 芯は「よむ → かんがえる → つたえる」。さいごの「つたえる」を、1まいごとに 形に する。
   *   report … お子さんが おうちの人に 話す お題（子どもが 読む 文。ふりがなの きまりは 本文と 同じ）
   *   ask    … ほうこくを 聞いた おうちの方が かける「きょうの ひとこと」（おうちの方が 読む 文）
   * 書いて いない まいには、下の きまった 文を 使う。紙面の 下・解答ガイド・画面（play.js）で 同じ ものを 出す。 */
  const WAZA = [['てがかりを さがす', 'よむ'], ['すいりする', 'かんがえる'], ['ほうこくする', 'つたえる']];
  const REPORT = 'どう かんがえたか、おうちの [人|ひと]に はなして みよう。';
  const ASKS = ['どこを見て、分かったの？', 'どうやって考えたの？', 'いちばん むずかしかったのは、どこ？', 'もう一度やるなら、どこから始める？'];
  const talkOf = (sheet, n) => ({ report: sheet.report || REPORT, ask: sheet.ask || ASKS[(n || 0) % ASKS.length], own: Boolean(sheet.report || sheet.ask) });
  // 「」で くくる。中に「」が あれば『』に する（「『あわせて』と…」）。
  const quote = text => '「' + String(text).replace(/「/g, '『').replace(/」/g, '』') + '」';
  function blocksHTML(sheet) {
    let n = 0;
    return sheet.q.map(b => {
      const body = (K[b.k] || K.text).html(b);
      if (!b.p) return `<div class="fig k-${b.k}">${body}</div>`;
      n++;
      return `<section class="q k-${b.k}"><div class="qh"><span class="qn">${n}</span><p>${rb(b.p)}${b.hint ? `<small>${rb(b.hint)}</small>` : ''}</p></div>${body}</section>`;
    }).join('');
  }
  function sheetHTML(issue, e, pageNo) {
    const s = e.s, tag = e.sec ? `${e.tag ? e.tag + ' ' : ''}${e.n}/${e.of}` : e.kind === 'om' ? `おまけ ${e.n}/8` : e.kind === 'ch' ? '★ チャレンジ' : `きほん ${e.n}/4`;
    const where = e.sec ? e.wt : e.kind === 'om' ? 'おまけワーク' : `だい${e.week}しゅう『${e.wt}』`;
    const story = s.s ? `<div class="story ${s.letter ? 'letter' : ''}">${s.letter ? `<p class="to">${rb(s.letter.to)}へ</p>` : ''}${s.s.replace(/、\n/g, '、').split('\n').map(l => `<p>${rb(l)}</p>`).join('')}${s.letter ? `<p class="from">${rb(s.letter.from)}より</p>` : ''}</div>` : '';
    const talk = talkOf(s, pageNo);
    // 紙面の 下は、左から「ほうこく（お子さん）→ ひとこと（おうちの方）→ サイン」。親子の やりとりの じゅんに ならべる。
    return `<article class="sheet ${e.kind} ${issue.big ? 'big' : ''}" ${s.tight ? 'data-tight="1"' : ''} id="p${pageNo}" data-title="${esc(plain(s.t))}">
      <header class="sh"><span class="where">${rb(where)}</span><span class="tag">${tag}</span></header>
      <div class="ttl"><span class="no"><b>${e.n}</b>まいめ</span><h2>${rb(s.t)}</h2></div>
      <p class="date">ひづけ：<i></i><ruby>月<rt>がつ</rt></ruby><i></i><ruby>日<rt>にち</rt></ruby></p>
      <p class="lead">${rb(s.lead || 'おはなしを よんで、もんだいに こたえよう。')}</p>
      ${story}<div class="body">${blocksHTML(s)}</div>
      <footer class="sf"><div class="fmsg"><p class="rep"><b>ほうこく</b><span>${rb(talk.report)}</span></p>
      <p class="stars">きょうの がんばりに いろを ぬろう <span>☆ ☆ ☆</span></p></div>
      <div class="fask"><b>おうちの方へ：きょうの ひとこと</b><p>${esc(quote(talk.ask))}</p></div>
      <div class="stamp"><span>おうちの<ruby>人<rt>ひと</rt></ruby>の<br>サイン</span></div>
      <p class="credit">おはなし探偵プリント　${issue.grade || '小1'}・${issue.label}　${pageNo}</p></footer></article>`;
  }
  function coverHTML(issue, base) {
    const li = (s, n, star) => `<li><span class="cb"></span>${star ? '★' : n} ${rb(s.t)}</li>`;
    const lists = issue.sections
      ? `<div class="cv-weeks">${issue.sections.map(sec => `<section><h4><span>${rb(sec.title)}</span><b>${sec.sheets.length}まい</b></h4>${sec.note ? `<p class="cv-sec">${rb(sec.note)}</p>` : ''}<p class="cv-boxes">${sec.sheets.map((_, n) => `<span class="cb"></span>${n + 1}`).join(' ')}</p></section>`).join('')}</div>`
      : `<div class="cv-weeks">${issue.weeks.map((w, i) => `<section><h4>だい${i + 1}しゅう<b>${rb(w.title)}</b></h4><ul>${w.sheets.map((s, n) => li(s, n + 1, n === 4)).join('')}</ul></section>`).join('')}</div>
      <section class="cv-extra"><h4>もっと やりたい ときの<b>おまけワーク</b></h4><ul>${issue.extra.map((s, n) => li(s, n + 1)).join('')}</ul></section>`;
    return `<article class="sheet cover ${issue.sections ? 'book' : ''}" id="p1" data-title="ひょうし">
      <div class="cv-top"><div><p class="cv-brand">おはなし<ruby>探偵<rt>たんてい</rt></ruby>プリント</p>
      <p class="cv-grade">${issue.cover ? rb(issue.cover) : '<ruby>小学<rt>しょうがく</rt></ruby>1<ruby>年生<rt>ねんせい</rt></ruby>'}${issue.month ? `　${issue.month}<ruby>月号<rt>がつごう</rt></ruby>` : ''}</p>
      <h1>${rb(issue.title)}</h1><p class="cv-count">${rb(countText(issue))}</p></div>
      <img src="${base || ''}assets/hero-cat-detective.jpg" alt=""></div>
      <p class="cv-name">なまえ<span></span></p>
      <p class="cv-waza"><b>たんていの<br>3つの わざ</b>${WAZA.map((w, i) => `<span><i>${i + 1}</i>${w[0]}<small>${w[1]}</small></span>`).join('')}</p>
      <h3>ちょうさの よてい</h3><p class="cv-note">おわったら □に ✔を つけよう。${issue.sections ? '' : '★は チャレンジだよ。'}</p>
      ${lists}
      <p class="cv-foot">こたえと「おうちの方からの声かけ例」は、べつの PDF「解答例・声かけガイド」に あります。<br>ご家庭で自由に印刷してお使いください。 https://nozomitaguchi.github.io/ohanashi-tantei/</p></article>`;
  }
  function workHTML(issue, base) {
    return coverHTML(issue, base) + flat(issue).map((e, i) => sheetHTML(issue, e, i + 2)).join('');
  }

  /* ---------- 解答例・声かけガイド ---------- */
  function answersOf(sheet) {
    let n = 0; const out = [];
    for (const b of sheet.q) {
      const k = K[b.k] || K.text;
      if (!b.p && !k.answer) continue;
      if (b.p) n++;
      const lines = (k.answer ? k.answer(b) : []).concat(arr(b.n).map(plain));
      const extra = k.extra ? k.extra(b) : '';
      if (lines.length || extra) out.push({ n: b.p ? n : 0, lines, extra });
    }
    return out;
  }
  function guideHTML(issue) {
    const intro = `<header class="g-head"><p>おはなし探偵プリント　${issue.grade || '小1'}・${issue.label}</p><h1>解答例・声かけガイド</h1><p class="g-theme">『${esc(plain(issue.title))}』　${esc(plain(countText(issue)).replace(/ /g, ''))}</p></header>
      <section class="g-intro"><h2>このプリントが 大切にしていること</h2>
      <p>おはなし探偵プリントは、答えを出す練習である前に、<b>親子で「読んで・考えて・話す」10分</b>をつくるための道具です。お子さんは探偵になって、三つの「わざ」を使います。</p>
      <ol class="g-waza"><li><b>てがかりを さがす</b><span>読む</span>お話のどこに何が書いてあるかを見つける</li>
      <li><b>すいりする</b><span>考える</span>絵や表、式にして、すじ道を立てる</li>
      <li><b>ほうこくする</b><span>伝える</span>どう考えたかを、おうちの方に話す</li></ol>
      <p>三つめの「ほうこく」が、いちばんの山場です。人に説明しようとすると、分かったつもりだったところがはっきりし、考えが自分のものになります。プリントの下には、その日の「ほうこく」のお題と、おうちの方からの「きょうの ひとこと」をのせました。</p></section>
      <section class="g-intro g-flow"><h2>1まいの 流れ（10分ほど）</h2>
      <ol><li><b>ひとりで読んで、解く。</b>おうちの方は見守ります。手が止まっても、すぐには教えません。</li>
      <li><b>「ほうこく」を聞く。</b>プリントの下のお題を話してもらいます。とちゅうで直さず、最後まで聞きます。</li>
      <li><b>「きょうの ひとこと」をたずねる。</b>答えを確かめるためではなく、考えを聞くための問いです。うまく答えられなくてもかまいません。</li>
      <li><b>したことを言葉にして、サイン。</b>「表にしてから数えたね」のように、やり方や取り組み方をほめて、サインをします。</li></ol></section>
      <section class="g-intro g-help"><h2>つまずいたときは、三つの「わざ」のどこかを探します</h2>
      <table><tbody><tr><th>読む</th><td>お話の場面がつかめていない</td><td>いっしょに声に出して読み、「だれが出てきた？」「聞かれているのは何？」とたずねます。</td></tr>
      <tr><th>考える</th><td>どう進めるかでまよっている</td><td>丸をかく、おはじきを並べる、表にする。数を小さくして考えるのも手です。</td></tr>
      <tr><th>伝える</th><td>分かっているのに書けない</td><td>口で言えれば十分です。おうちの方が書きとってもかまいません。</td></tr></tbody></table>
      <h2>こんなときは</h2>
      <ul><li><b>答えがちがっていた。</b>「ちがうよ」の前に「どう考えたの？」。話すうちに、自分で気づくことがよくあります。式や書き方が解答例とちがっても、すじが通っていれば丸です。</li>
      <li><b>やりたがらない日。</b>1問だけ、「ほうこく」だけでも十分です。全部やることが目的ではありません。週に2〜3まいでも、順番を入れかえてもかまいません。</li>
      <li><b>むずかしすぎる。</b>★チャレンジやおまけは、いっしょに考えるページです。答えを見ながら「なるほど」と話すだけでも力になります。</li>
      <li><b>かんたんすぎる。</b>「数を変えたらどうなる？」「おうちの人に問題を出してみて」と、作る側に回ってもらいます。</li></ul>
      ${issue.note ? `<p class="g-note">${esc(issue.note)}</p>` : ''}</section>
      <p class="g-order">ガイドの見方：左が「解答例」、右が「声かけ例」です。「まめちしき」は、お子さんの「なんで？」に答えるための、おうちの方むけの知識です。<br>のっている順番：${issue.sections ? issue.sections.map(x => `「${esc(plain(x.title))}」`).join(' → ') : issue.weeks.map((w, i) => `第${i + 1}週「${esc(plain(w.title))}」`).join(' → ') + ' → おまけワーク'}</p>`;
    const sub = (cls, label, items) => arr(items).length ? `<div class="g-sub ${cls}"><h5>${label}</h5>${arr(items).map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '';
    // 「ほうこく」のお題と「きょうの ひとこと」は、そのプリントのために書いたものだけをのせる（共通の問いかけは紙面の下にあるので、ここではくり返さない）。
    // 同じ組み合わせが何まいも続くとき（文章題50の同じレベルなど）は、はじめに1回だけ、まとめてのせる。
    // パズルの種類ごとに 何とおりかの 声かけを 順に 使って いる ところ（シートの set が 同じで、2まい以上 つづく。パズルドリルと おまけ）は、
    // 声かけと、どのプリントにも 共通の ヒントを 種類ごとに 1回だけ まとめて のせ、1まいごとには 解答例（と、その プリントだけの ヒント）を 2列に ならべる。
    const sheets = flat(issue), talks = sheets.map((e, i) => talkOf(e.s, i + 2)), sets = sheets.map(e => (e.s.report && e.s.set) || '');
    const grouped = sets.map((k, i) => Boolean(k) && (k === sets[i - 1] || k === sets[i + 1]));
    const keys = talks.map((t, i) => t.own && !grouped[i] ? t.report + '\n' + t.ask : '');
    const membersOf = i => { let a = i, b = i; while (sets[a - 1] === sets[i]) a--; while (sets[b + 1] === sets[i]) b++; return sheets.slice(a, b + 1).map(x => x.s); };
    const commonTips = i => { const m = membersOf(i); return arr(m[0].tip).filter(t => m.every(x => arr(x.tip).includes(t))); };
    const setBox = i => {
      const members = membersOf(i), seen = new Set(), common = commonTips(i);
      const rows = members.filter(m => !seen.has(m.report + '\n' + m.ask) && seen.add(m.report + '\n' + m.ask));
      const more = sub('know', 'まめちしき', members.map(m => m.know).find(Boolean)) + sub('life', 'くらしで ためそう', members.map(m => m.life).find(Boolean));
      return `<section class="g-run g-set"><h3>「${esc(sets[i])}」${members.length}まいの声かけ<small>プリントの下には、このうちの1組がのっています</small></h3>
        <table><thead><tr><th>お子さんの「ほうこく」のお題</th><th>きょうの ひとこと</th><th>ほめどころ</th></tr></thead>
        <tbody>${rows.map(m => `<tr><td>${esc(plain(m.report))}</td><td>${esc(quote(m.ask))}</td><td>${arr(m.praise).map(x => esc(quote(x))).join('<br>')}</td></tr>`).join('')}</tbody></table>
        ${common.length ? `<div class="g-sub tips"><h5>考え方のヒント</h5><ul>${common.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
        ${more ? `<div class="g-more">${more}</div>` : ''}</section>`;
    };
    const body = sheets.map((e, i) => {
      const s = e.s, talk = talks[i], first = keys[i] && keys[i] !== keys[i - 1];
      let run = 1; while (first && keys[i + run] === keys[i]) run++;
      const single = first && run === 1;
      const shared = first && run > 1 ? `<section class="g-run"><h3>ここからの${run}まいは、「ほうこく」のお題と「きょうの ひとこと」が共通です</h3><div class="g-run-cols">${sub('rep', 'お子さんの「ほうこく」のお題', plain(talk.report))}${sub('ask', 'きょうの ひとこと', quote(talk.ask))}</div></section>` : '';
      const head = e.sec ? `${esc(plain(e.wt))}・${e.n}まいめ` : e.kind === 'om' ? `おまけ・${e.n}まいめ` : `第${e.week}週・${e.n}まいめ`;
      const ans = answersOf(s).map(a => `<div class="ga">${a.n ? `<span class="gn">(${a.n})</span>` : ''}<div>${a.lines.map(l => `<p>${esc(l)}</p>`).join('')}${a.extra}</div></div>`).join('');
      const badge = e.kind === 'ch' ? '<em>チャレンジ</em>' : '', aim = s.aim ? `<small>${esc(plain(s.aim))}</small>` : '';
      const title = `<h3><span>${head}</span>${esc(plain(s.t))}${badge}${aim}</h3>`;
      if (grouped[i]) {
        // 2列に ならべる カードの 見出しは、1行めが「なんまいめ・題」、2行めが「チャレンジ・ねらい」。となりの カードと 高さが そろう。
        // セクションの 名前が まとめの 箱の 名前と 同じ ときは、「○まいめ」だけに する（箱の すぐ 下に ならぶので、くり返さない）。
        const own = arr(s.tip).filter(t => !commonTips(i).includes(t));
        const mini = `<h3><span>${e.sec && plain(e.wt) === sets[i] ? `${e.n}まいめ` : head}</span>${esc(plain(s.t))}${badge || aim ? `<i>${badge}${aim}</i>` : ''}</h3>`;
        return `${sets[i] !== sets[i - 1] ? setBox(i) + '<div class="g-minis">' : ''}<section class="g-item g-mini">${mini}<div class="g-box"><div class="g-ans"><h4>解答例</h4>${ans}</div>${own.length ? `<ul class="g-own">${own.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div></section>${sets[i] !== sets[i + 1] ? '</div>' : ''}`;
      }
      const more = sub('know', 'まめちしき', s.know) + sub('life', 'くらしで ためそう', s.life);
      return `${shared}<section class="g-item">${title}
        <div class="g-box"><div class="g-cols"><div class="g-ans"><h4>解答例</h4>${ans}${single ? sub('rep', 'お子さんの「ほうこく」のお題', plain(talk.report)) : ''}</div>
        <div class="g-tip"><h4>おうちの方からの声かけ例</h4>${single ? sub('ask', 'きょうの ひとこと', quote(talk.ask)) : ''}
        <ul>${arr(s.tip).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${sub('praise', 'ほめどころ', arr(s.praise).map(quote))}</div></div>
        ${more ? `<div class="g-more">${more}</div>` : ''}</div></section>`;
    }).join('');
    return `<div class="guide">${intro}${body}</div>`;
  }


  /* ---------- 紙面の調整（ブラウザのみ）: 余白に合わせて文字を大きくし、書くところを広げる ---------- */
  function fitSheet(sheet) {
    const body = sheet.querySelector('.body'), foot = sheet.querySelector('.sf');
    if (!body || !foot || !body.children.length) return;
    const KEEP = 8;   // フッターの線との間に残す余白（mm）
    const mm = px => px * 297 / sheet.getBoundingClientRect().height;
    const free = () => mm(foot.getBoundingClientRect().top - body.lastElementChild.getBoundingClientRect().bottom);
    const set = (k, v) => sheet.style.setProperty(k, v.toFixed(2) + 'mm');
    ['--fs', '--gap', '--lh', '--sp', '--cx', '--rx', '--hx', '--chx', '--bx', '--top', '--rdx', '--dtx'].forEach(k => sheet.style.removeProperty(k));
    sheet.classList.toggle('tight', sheet.dataset.tight === '1');
    if (free() < KEEP - 2) sheet.classList.add('tight');
    if (!sheet.classList.contains('tight')) {
      for (const fs of sheet.classList.contains('big') ? [20, 19, 18, 17] : [16, 15.5, 15, 14.5, 14]) { sheet.style.setProperty('--fs', fs + 'pt'); if (free() >= KEEP + 4) break; sheet.style.removeProperty('--fs'); }
    }
    const grow = (sel, key, max, share) => {
      const n = sheet.querySelectorAll(sel).length, f = free() - KEEP;
      if (n && f > 0) set(key, Math.min(max, f * share / n));
    };
    grow('table.maze tr', '--cx', sheet.querySelector('table.maze.m8, table.maze.m7') ? 8 : 11, .9);
    grow('table.rooms tr', '--rx', 14, .7);
    grow('table.chart tr', '--chx', 3.4, .8);
    grow('table.bingo tr', '--bx', 8, .6);
    grow('.hid p', '--hx', 9, .6);
    grow('.body .road', '--rdx', 45, .8);
    grow('.body svg.dots', '--dtx', 40, .8);
    grow('.body .ln, .body .wl', '--lh', 4, .4);
    grow('.story', '--sp', 3, .25);
    let f = free() - KEEP;
    if (f > 0) set('--gap', Math.min(18, f / Math.max(1, body.children.length - 1)));
    f = free() - KEEP;
    if (f > 6) set('--top', f * .4);   // それでも あまる ときは、上下に ふりわける
  }
  const fitAll = scope => (scope || document).querySelectorAll('.sheet:not(.cover)').forEach(fitSheet);

  const api = { fitSheet, fitAll, countText, ISSUES, K, flat, workHTML, guideHTML, answersOf, sheetHTML, coverHTML, evalExpr, fmtExpr, solveLogic, solveRooms, solveMaze, combos, logicHints, roomHints, plain, rb, quote, ICONS,
    icon, rng, gridHTML, diffCells, walkPath, walkEnd, walkOpts, roadMaze, roadSVG, amidaMap, sceneSlots, chainText, talkOf, WAZA, screenAnswer, bareKanji, CIRC };
  root.OTPrint = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
