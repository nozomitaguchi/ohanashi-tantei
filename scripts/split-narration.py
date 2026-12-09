"""AI Studio でまとめて作った読み上げ音声を、1問ずつの audio/NN.mp3 に切る（ffmpeg で mp3・64kbps にする）。
  python3 scripts/split-narration.py <ダウンロードした.wav> 12 13 2027-01:3 ...
キーは narration.cjs と同じ（文章題は 0はじまりの番号で 12 → audio/13.mp3、プリントは 号:まい目 で 2027-01:3 → audio/sheets/2027-01-04.mp3）。
プリントのおはなしを切ったら、audio/sheets/index.js（録音のあるおはなしの一覧）も書き直す。
切り方は みのまわり図鑑の split_batch.py と同じ：無音の候補から、文字数に合う切れ目を動的計画法で選ぶ。
ただし問題と問題のあいだの間は、文と文のあいだの間と同じくらい短くなることがあるので、まず「文」ごとに合わせてから問題ごとにまとめる。"""
import json, pathlib, re, subprocess, sys, tempfile, wave
import numpy as np

root = pathlib.Path(__file__).resolve().parent.parent


def cut(src, stories):
    texts, owner = [], []
    for k, story in enumerate(stories):
        for sentence in re.findall(r'[^。？！]+[。？！]?', story):
            if sentence.strip(): texts.append(sentence); owner.append(k)
    n = len(texts)
    w = wave.open(src); sr = w.getframerate(); raw = w.readframes(w.getnframes()); w.close()
    a = np.frombuffer(raw, dtype='<i2').astype(np.float32); a /= np.abs(a).max() + 1e-9
    hop = int(sr * 0.01); fr = len(a) // hop
    db = 20 * np.log10(np.sqrt(np.mean(a[:fr * hop].reshape(fr, hop) ** 2, axis=1) + 1e-12))
    quiet = db < db.max() - 40
    runs, i = [], 0
    while i < fr:
        if quiet[i]:
            j = i
            while j < fr and quiet[j]: j += 1
            if i > 0 and j < fr and j - i >= 18: runs.append((i, j))
            i = j
        else: i += 1
    voiced = np.where(~quiet)[0]; v0, v1 = voiced[0], voiced[-1] + 1
    weight = lambda s: max(1, len(re.sub(r'[、。「」！？…・\s]', '', s)))
    W = np.array([weight(t) for t in texts], float)
    cv = np.concatenate([[0], np.cumsum(~quiet)])
    rate = (cv[v1] - cv[v0]) / W.sum()
    cand = [(s + e) / 2 for s, e in runs]; glen = [e - s for s, e in runs]
    m = len(cand); pts = [v0] + cand + [v1]
    INF = 1e18
    dp = np.full((n + 1, m + 2), INF); bk = np.zeros((n + 1, m + 2), int); dp[0][0] = 0
    for k in range(1, n + 1):
        for j in (range(k, m + 1) if k < n else [m + 1]):
            best, arg = INF, -1
            for p in range(0, j):
                if dp[k - 1][p] >= INF: continue
                seg = cv[int(pts[j])] - cv[int(pts[p])]
                r = np.log((seg + 20) / (W[k - 1] * rate + 20))
                c = 60 * r * r - (min(glen[j - 1], 160) * 0.35 if j <= m else 0)
                if dp[k - 1][p] + c < best: best, arg = dp[k - 1][p] + c, p
            dp[k][j], bk[k][j] = best, arg
    path, j = [], m + 1
    for k in range(n, 0, -1): path.append(j); j = bk[k][j]
    path = [0] + path[::-1]
    clips, info = [], []
    for k in range(len(stories)):
        mine = [i for i in range(n) if owner[i] == k]
        s, e = int(pts[path[mine[0]]]), int(pts[path[mine[-1] + 1]])
        seg = ~quiet[s:e]
        s2 = s + int(np.argmax(seg)); e2 = s + len(seg) - int(np.argmax(seg[::-1]))
        s2 = max(s, s2 - 4); e2 = min(e, e2 + 8)
        y = a[s2 * hop:e2 * hop].copy()
        f = min(len(y), int(sr * 0.01)); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
        y = np.concatenate([np.zeros(int(sr * 0.15)), y, np.zeros(int(sr * 0.3))])   # 再生の頭と終わりに少し間
        clips.append(y)
        speed = W[mine].sum() / max(1, int(seg.sum())) * 100   # 声が出ている1秒あたりの文字数
        j = path[mine[-1] + 1]
        info.append((round(len(y) / sr, 2), round(float(speed), 1), glen[j - 1] if j <= m else None, stories[k][:18]))
    return sr, clips, info

if __name__ == '__main__':
    src, ids = sys.argv[1], sys.argv[2:]
    texts = json.loads(subprocess.check_output(['node', str(root / 'scripts/narration.cjs'), 'json', *ids], text=True))
    files = subprocess.check_output(['node', str(root / 'scripts/narration.cjs'), 'file', *ids], text=True).split()
    sr, clips, info = cut(src, [texts[i] for i in ids])
    print('(秒, 1秒あたりの文字数, つぎとの無音[10ms], 文の頭)  文字数が ほかと大きくちがう所は、切れ目がずれている')
    mid = float(np.median([row[1] for row in info]))
    for i, out, y, row in zip(ids, files, clips, info):
        (root / out).parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
            with wave.open(tmp.name, 'wb') as o:
                o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr)
                o.writeframes((y * 0.95 * 32767).astype('<i2').tobytes())
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-map_metadata', '-1', '-ac', '1', '-ar', '24000',
                            '-c:a', 'libmp3lame', '-b:a', '64k', str(root / out)], check=True)
        print(out, row, '' if 0.85 <= row[1] / mid <= 1.15 else '← 要確認')
    sheets = [i for i in ids if ':' in i]
    if sheets: subprocess.run(['node', str(root / 'scripts/narration.cjs'), 'manifest', *sheets], check=True)
    short = [(i, row[2]) for i, row in zip(ids, info) if row[2] is not None and row[2] < 35]
    print('短い無音で切った所:', short or 'なし')
