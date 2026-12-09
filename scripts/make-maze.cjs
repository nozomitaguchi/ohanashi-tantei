// かずの めいきゅうを つくる。例: node scripts/make-maze.cjs 5 5 5 13 7  （マス数 はじめの数 ふえる数 道のマス数 たね）
// 左上から右下まで、となりのマスへ「step ずつ」進む道が 1 本だけになる盤面を出力する。
const { solveMaze } = require('../worksheets/render.js');
const [n, start, step, len, seed0] = process.argv.slice(2).map(Number);
let seed = seed0 || 1;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
function walk() {
  const seen = Array.from({ length: n }, () => Array(n).fill(false)), path = [[0, 0]];
  seen[0][0] = true;
  let budget = 200000;
  const go = (r, c) => {
    if (--budget < 0) return false;
    if (path.length === len) return r === n - 1 && c === n - 1;
    if (r === n - 1 && c === n - 1) return false;
    for (const [dr, dc] of shuffle(DIRS.slice())) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= n || nc >= n || seen[nr][nc]) continue;
      seen[nr][nc] = true; path.push([nr, nc]);
      if (go(nr, nc)) return true;
      path.pop(); seen[nr][nc] = false;
    }
    return false;
  };
  return go(0, 0) ? path : null;
}
for (let attempt = 0; attempt < 5000; attempt++) {
  const path = walk();
  if (!path) continue;
  const g = Array.from({ length: n }, () => Array(n).fill(null));
  path.forEach(([r, c], i) => g[r][c] = start + i * step);
  const lo = Math.min(start, start + (len - 1) * step), hi = Math.max(start, start + (len - 1) * step);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (g[r][c] !== null) continue;
    const near = DIRS.map(([dr, dc]) => g[r + dr]?.[c + dc]).filter(v => v != null);
    let v;
    if (near.length && rnd() < .55) v = near[Math.floor(rnd() * near.length)] + step * (rnd() < .7 ? 1 : 2);   // まよう わき道
    else v = lo + Math.floor(rnd() * (hi - lo + 1));
    if (rnd() < .25) v += rnd() < .5 ? 1 : -1;
    g[r][c] = Math.max(Math.min(lo, 0), Math.min(Math.max(hi, v), v));
    if (g[r][c] < 0) g[r][c] = Math.abs(g[r][c]);
  }
  if (solveMaze({ g, step }).length === 1) {
    console.log(JSON.stringify(g));
    process.exit(0);
  }
}
console.error('見つかりませんでした。道のマス数（パリティ）や たねを 変えてください。');
process.exit(1);
