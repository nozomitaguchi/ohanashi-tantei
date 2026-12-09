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
  };
  const icon = k => ICONS[k] ? `<svg class="ic" viewBox="0 0 32 32" role="img" aria-label="${ICONS[k][0]}">${ICONS[k][1]}</svg>` : '{' + k + '}';

  /* ---------- 文字列 ---------- */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const BLANK = '<span class="bl">（<i></i>）</span>';
  function rb(s) {
    return esc(s == null ? '' : s)
      .replace(/(\d+)\[([^\]|]+)\|([^\]]+)\]/g, '<span class="nb">$1<ruby>$2<rt>$3</rt></ruby></span>')   // 「10本」を行末で分けない
      .replace(/\[([^\]|]+)\|([^\]]+)\]/g, '<ruby>$1<rt>$2</rt></ruby>')
      .replace(/\{(\w+)\}/g, (m, k) => icon(k))
      .replace(/__/g, BLANK).replace(/\n/g, '<br>');
  }
  const plain = s => String(s == null ? '' : s).replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1')
    .replace(/\{(\w+)\}/g, (m, k) => ICONS[k] ? ICONS[k][0] : m).replace(/__/g, '（　）');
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

  /* ---------- 問題ブロック: html(b) と answer(b) ---------- */
  const K = {
    text: { html: b => `<p class="tx">${rb(b.s)}</p>` },
    hints: { html: b => `<div class="hints"><b>${rb(b.title || 'ヒント')}</b><ul>${b.items.map(i => `<li>${rb(i)}</li>`).join('')}</ul></div>` },
    memo: { html: b => `<div class="memo"><b>${rb(b.title)}</b><ul>${b.items.map(i => `<li>${rb(i)}</li>`).join('')}</ul></div>` },
    calc: {
      html: b => (b.rows || [b]).map(r => `<div class="calc">${r.l ? `<span class="rl">${rb(r.l)}</span>` : ''}<span class="lab">しき</span>${line('grow')}<span class="lab">${r.uw ? 'こたえ・たんい' : 'こたえ'}</span>${line(r.uw ? 'mid' : 'short')}<span class="unit">${rb(r.u || '')}</span></div>`).join(''),
      answer: b => (b.rows || [b]).map(r => `${r.l ? plain(r.l) + '：' : ''}${fmtExpr(r.e)} ＝ ${evalExpr(r.e)}　答え：${evalExpr(r.e)}${plain(r.uw || r.u || '')}${r.alt ? `（${fmtExpr(r.alt)} ＝ ${evalExpr(r.alt)} でも OK）` : ''}`)
    },
    ans: {
      html: b => `<div class="ansrow ${b.stack ? 'stack' : ''} ${b.sep ? 'sepd' : ''}">${(b.rows || [b]).map(r => `<span class="ai">${r.l ? `<span class="lab">${rb(r.l)}</span>` : ''}${line(r.w || (b.rows && !b.stack ? 'short' : 'mid'))}<span class="unit">${rb(r.u || '')}</span></span>`).join(b.sep ? `<span class="sep">${rb(b.sep)}</span>` : '')}</div>`,
      answer: b => [(b.rows || [b]).map(r => `${r.l ? plain(r.l).replace(/[→：]\s*$/, '') + '：' : ''}${plain(r.a)}${plain(r.u || '')}`).join(b.sep ? ' ' + plain(b.sep) + ' ' : b.stack ? '／' : '、')]
    },
    write: {
      html: b => `<div class="wr">${b.pre ? `<p class="fixed">${rb(b.pre)}</p>` : ''}${Array.from({ length: b.lines || 1 }, (_, i) => `<div class="wl">${b.labels && b.labels[i] ? `<span class="lab">${rb(b.labels[i])}</span>` : ''}</div>`).join('')}${b.post ? `<p class="fixed">${rb(b.post)}</p>` : ''}</div>`,
      answer: b => arr(b.a).map(plain)
    },
    ox: {
      html: b => `<table class="ox"><tbody>${b.items.map(i => `<tr><td class="box"></td><td>${rb(i[0])}</td></tr>`).join('')}</tbody></table>`,
      answer: b => b.pick ? ['○を つけるもの：' + b.items.filter(i => i[1]).map(i => '「' + plain(i[0]) + '」').join('')]
        : ['上から ' + b.items.map(i => i[1] ? '○' : '×').join('・')].concat(b.items.filter(i => i[2]).map(i => '・' + i[2]))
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
      html: b => `<div class="match">${b.l.map((x, i) => `<div class="mrow"><span class="mi">${rb(x)}</span><span class="dot"></span><span class="gap"></span><span class="dot"></span><span class="mi">${rb(b.r[i])}</span></div>`).join('')}</div>`,
      answer: b => b.l.map((x, i) => `${plain(x)} — ${plain(b.r[b.a[i]])}`)
    },
    table: {
      html: b => tableHTML(b.head, b.rows, b.cls),
      answer: b => b.rows.filter(r => r.some(c => c && typeof c === 'object')).map(r => (typeof r[0] === 'string' ? plain(r[0]) + '：' : '') +
        r.map((c, i) => c && typeof c === 'object' ? (b.head && b.head[i] && typeof r[0] === 'string' ? plain(b.head[i]) + ' ' : '') + c.a + plain(c.u || '') : null).filter(Boolean).join('／'))
    },
    pattern: {
      html: b => `<table class="pat ${b.noidx ? 'num' : ''}"><tbody>${b.noidx ? '' : `<tr>${b.seq.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr>`}<tr>${b.seq.map((v, i) => `<td>${b.free || (b.blanks || []).includes(i) ? '' : rb(v)}</td>`).join('')}</tr></tbody></table>`,
      answer: b => b.free ? arr(b.a).map(plain) : [b.noidx ? b.seq.map((v, i) => b.blanks.includes(i) ? `【${v}】` : v).join('、') : b.blanks.map(i => `${i + 1}ばんめ：${plain(b.seq[i])}`).join('、')].concat(arr(b.note))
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
      answer: b => {
        const hit = b.g.map(r => r.map(e => evalExpr(e) === b.target)), n = b.g.length, lines = [];
        for (let i = 0; i < n; i++) { if (hit[i].every(Boolean)) lines.push(`上から ${i + 1}ばんめの よこの れつ`); if (hit.every(r => r[i])) lines.push(`左から ${i + 1}ばんめの たての れつ`); }
        if (hit.every((r, i) => r[i])) lines.push('左上から 右下への ななめ');
        if (hit.every((r, i) => r[n - 1 - i])) lines.push('右上から 左下への ななめ');
        return [`答えが ${b.target} になる式：` + b.g.flat().filter(e => evalExpr(e) === b.target).map(fmtExpr).join('、'), 'そろう れつ：' + lines.join('、')];
      },
      lines: b => { const hit = b.g.map(r => r.map(e => evalExpr(e) === b.target)), n = b.g.length; let c = 0; for (let i = 0; i < n; i++) { if (hit[i].every(Boolean)) c++; if (hit.every(r => r[i])) c++; } if (hit.every((r, i) => r[i])) c++; if (hit.every((r, i) => r[n - 1 - i])) c++; return c; }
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
    return `<article class="sheet ${e.kind}" ${s.tight ? 'data-tight="1"' : ''} id="p${pageNo}" data-title="${esc(plain(s.t))}">
      <header class="sh"><span class="where">${rb(where)}</span><span class="tag">${tag}</span></header>
      <div class="ttl"><span class="no"><b>${e.n}</b>まいめ</span><h2>${rb(s.t)}</h2></div>
      <p class="date">ひづけ：<i></i><ruby>月<rt>がつ</rt></ruby><i></i><ruby>日<rt>にち</rt></ruby></p>
      <p class="lead">${rb(s.lead || 'おはなしを よんで、もんだいに こたえよう。')}</p>
      ${story}<div class="body">${blocksHTML(s)}</div>
      <footer class="sf"><div class="fmsg"><p>できたら おうちの <ruby>人<rt>ひと</rt></ruby>に <ruby>見<rt>み</rt></ruby>せて、どう かんがえたか はなして みよう。</p>
      <p class="stars">きょうの がんばりに いろを ぬろう <span>☆ ☆ ☆</span></p></div>
      <div class="stamp"><span>おうちの<ruby>人<rt>ひと</rt></ruby>の<br>サイン</span></div>
      <p class="credit">おはなし探偵プリント　小1・${issue.label}　${pageNo}</p></footer></article>`;
  }
  function coverHTML(issue, base) {
    const li = (s, n, star) => `<li><span class="cb"></span>${star ? '★' : n} ${rb(s.t)}</li>`;
    const lists = issue.sections
      ? `<div class="cv-weeks">${issue.sections.map(sec => `<section><h4><span>${rb(sec.title)}</span><b>${sec.sheets.length}まい</b></h4>${sec.note ? `<p class="cv-sec">${rb(sec.note)}</p>` : ''}<p class="cv-boxes">${sec.sheets.map((_, n) => `<span class="cb"></span>${n + 1}`).join(' ')}</p></section>`).join('')}</div>`
      : `<div class="cv-weeks">${issue.weeks.map((w, i) => `<section><h4>だい${i + 1}しゅう<b>${rb(w.title)}</b></h4><ul>${w.sheets.map((s, n) => li(s, n + 1, n === 4)).join('')}</ul></section>`).join('')}</div>
      <section class="cv-extra"><h4>もっと やりたい ときの<b>おまけワーク</b></h4><ul>${issue.extra.map((s, n) => li(s, n + 1)).join('')}</ul></section>`;
    return `<article class="sheet cover ${issue.sections ? 'book' : ''}" id="p1" data-title="ひょうし">
      <div class="cv-top"><div><p class="cv-brand">おはなし<ruby>探偵<rt>たんてい</rt></ruby>プリント</p>
      <p class="cv-grade"><ruby>小学<rt>しょうがく</rt></ruby>1<ruby>年生<rt>ねんせい</rt></ruby>${issue.month ? `　${issue.month}<ruby>月号<rt>がつごう</rt></ruby>` : ''}</p>
      <h1>${rb(issue.title)}</h1><p class="cv-count">${rb(countText(issue))}</p></div>
      <img src="${base || ''}assets/hero-cat-detective.jpg" alt=""></div>
      <p class="cv-name">なまえ<span></span></p>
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
    const intro = `<header class="g-head"><p>おはなし探偵プリント　小1・${issue.label}</p><h1>解答例・声かけガイド</h1><p class="g-theme">『${esc(plain(issue.title))}』　${esc(plain(countText(issue)).replace(/ /g, ''))}</p></header>
      <section class="g-intro"><h2>このガイドの使い方</h2>
      <p>左の「解答例」で答えを確かめ、右の「声かけ例」から、お子さんに合いそうなものを一つ選んで話しかけてみてください。自由に書く問題は、問いに合っていれば解答例とちがっていても丸にしてください。式がちがうときは、まちがいと決める前に「どう考えたの？」と聞いてみると、筋の通った別の考え方が見つかることがあります。</p>
      <ul><li><b>書くのが大変な日は、話せれば十分です。</b>口で答えてもらい、おうちの方が書きとってもかまいません。</li>
      <li><b>つまずきは三つに分けて探します。</b>「お話の場面がわかっているか」「計算でまよっているか」「書き方でまよっているか」。丸をかいたり、おはじきを並べたりすると見つけやすくなります。</li>
      <li><b>ほめるときは、したことを言葉に。</b>「長いお話を最後まで読めたね」「数を表にまとめたね」のように、考え方や取り組み方を伝えてください。</li>
      <li><b>全部やらなくて大丈夫です。</b>1日1まいが目安ですが、週に2〜3まいでも、順番を入れかえてもかまいません。むずかしい問題は、いっしょに考えたり後日に回したりしてください。</li></ul>
      <p class="g-order">のっている順番：${issue.sections ? issue.sections.map(x => `「${esc(plain(x.title))}」`).join(' → ') : issue.weeks.map((w, i) => `第${i + 1}週「${esc(plain(w.title))}」`).join(' → ') + ' → おまけワーク'}</p></section>`;
    const body = flat(issue).map(e => {
      const head = e.sec ? `${esc(plain(e.wt))}・${e.n}まいめ` : e.kind === 'om' ? `おまけ・${e.n}まいめ` : `第${e.week}週・${e.n}まいめ`;
      const ans = answersOf(e.s).map(a => `<div class="ga">${a.n ? `<span class="gn">(${a.n})</span>` : ''}<div>${a.lines.map(l => `<p>${esc(l)}</p>`).join('')}${a.extra}</div></div>`).join('');
      return `<section class="g-item"><h3><span>${head}</span>${esc(plain(e.s.t))}${e.kind === 'ch' ? '<em>チャレンジ</em>' : ''}</h3>
        <div class="g-cols"><div class="g-ans"><h4>解答例</h4>${ans}</div><div class="g-tip"><h4>おうちの方からの声かけ例</h4>${e.s.aim ? `<p class="aim">${esc(plain(e.s.aim))}</p>` : ''}<ul>${arr(e.s.tip).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></div></section>`;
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
    ['--fs', '--gap', '--lh', '--sp', '--cx', '--rx', '--hx', '--chx', '--bx', '--top'].forEach(k => sheet.style.removeProperty(k));
    sheet.classList.toggle('tight', sheet.dataset.tight === '1');
    if (free() < KEEP - 2) sheet.classList.add('tight');
    if (!sheet.classList.contains('tight')) {
      for (const fs of [16, 15.5, 15, 14.5, 14]) { sheet.style.setProperty('--fs', fs + 'pt'); if (free() >= KEEP + 4) break; sheet.style.removeProperty('--fs'); }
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
    grow('.body .ln, .body .wl', '--lh', 4, .4);
    grow('.story', '--sp', 3, .25);
    let f = free() - KEEP;
    if (f > 0) set('--gap', Math.min(18, f / Math.max(1, body.children.length - 1)));
    f = free() - KEEP;
    if (f > 6) set('--top', f * .4);   // それでも あまる ときは、上下に ふりわける
  }
  const fitAll = scope => (scope || document).querySelectorAll('.sheet:not(.cover)').forEach(fitSheet);

  const api = { fitSheet, fitAll, countText, ISSUES, K, flat, workHTML, guideHTML, answersOf, sheetHTML, coverHTML, evalExpr, fmtExpr, solveLogic, solveRooms, solveMaze, combos, logicHints, roomHints, plain, rb, ICONS };
  root.OTPrint = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
