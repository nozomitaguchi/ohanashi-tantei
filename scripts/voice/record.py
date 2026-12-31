"""読み上げの録音をつくる。声の注文 → 1文ずつに切る → 耳レビュー → サイトに入れる。

  python3 scripts/voice/record.py make 10   … 録音のない文を、1回ぶん（約3,200字、10分ほど）ずつ声のモデルに注文する。10は回数の上限（無料の枠は1日10回）
  python3 scripts/voice/record.py cut       … 無音で区切って書き起こし、台本の1文ずつに切り分ける
  python3 scripts/voice/record.py listen    … 耳レビュー。台本を見せずに書き起こさせて、台本と比べる。意見が分かれた文は、べつの耳に聞かせる
  python3 scripts/voice/record.py report    … まだ合格していない文と、聞こえかた
  python3 scripts/voice/record.py publish   … 合格した文だけを audio/v/ に入れ、一覧（index.js）を書き直す
  python3 scripts/voice/record.py all 10    … 上をぜんぶ続けて

合格しなかった文は録音のないままなので、つぎの make でまた注文される。何度作り直しても合わない文は、lines.cjs の SAY に、
声のモデルへの渡し方（漢字にする、数字にする、句点で区切る）を書く。文を直すと録音の名前が変わるので、直した文もつぎの make で注文される。

いるもの: node、ffmpeg、numpy、Gemini の鍵（環境変数 GEMINI_API_KEY。鍵を通信の途中で足す環境では、なくてよい）。
とちゅうの音と記録は、リポジトリのとなりの ohanashi-voice-work/ に置く（場所は OT_VOICE_WORK で変えられる）。消すと、合格していない文は注文からやり直しになる。"""
import base64, concurrent.futures as cf, difflib, io, json, os, pathlib, re, subprocess, sys, time, unicodedata, urllib.error, urllib.request, wave
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = ROOT / 'audio/v'
WORK = pathlib.Path(os.environ.get('OT_VOICE_WORK') or ROOT.parent / 'ohanashi-voice-work')
VOICE, TTS = 'en-us-hali', 'gemini-3.8-flash-tts'
STYLE = 'やさしく落ち着いた日本人女性の読み聞かせ。小学1年生に算数のお話の問題を読んであげるように、ゆっくり、はっきり、あたたかく話す。数字はとくにはっきり読む。'
EARS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite']                                    # ふだんの耳（回数の枠が広い）
KEEN = ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3-flash-preview']   # 意見が分かれた文の耳（1日20回ずつ）
SIZE = 3200                                                                                   # 1回の注文の字数。声は1回に11分ほどが上限


# ---------- Gemini ----------
class Limit(Exception):
    """回数の上限。day は1日の枠を使いきったとき"""
    def __init__(self, text): super().__init__(text); self.day = 'PerDay' in text or 'per day' in text


def call(path, body, timeout=300):
    head = {'Content-Type': 'application/json', 'x-goog-api-key': os.environ.get('GEMINI_API_KEY') or 'placeholder'}
    for turn in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request('https://generativelanguage.googleapis.com/v1beta' + path, json.dumps(body).encode(), head), timeout=timeout) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            text = e.read().decode('utf8', 'replace')
            if e.code == 429: raise Limit(text)
            if e.code < 500 or turn == 4: raise RuntimeError(f'{e.code} {text[:400]}')
        except (TimeoutError, urllib.error.URLError):
            if turn == 4: raise
        time.sleep(4 * (turn + 1))


def patient(job, most=9):
    """1分ごとの上限なら待ってくりかえす。1日の上限ならあきらめる"""
    for turn in range(most):
        try: return job()
        except Limit as e:
            if e.day or turn == most - 1: raise
            time.sleep(15 + 8 * turn)


HEAR = '''日本語の短い音声をいくつか渡します。それぞれを、聞こえた音のとおりに、ひらがなだけで書き起こしてください（漢字・カタカナ・数字は使わない）。
- 数と助数詞は、意味から推測せず、実際の音をよく聞いて書く。まぎらわしい組: 「きゅうにん／くにん」「しち／なな」「よにん／よんにん」「はっぽん／はちほん」「ろっこ／ろくこ」「さんわ／さんば」「なんびき／なんひき」「じゅっこ／じっこ」。
- 言いまちがい、切れた言葉、よけいな音は、直さずにそのまま書く。声が入っていなければ空の文字にする。
返事は JSON の配列だけ。音声と同じ順番・同じ数で: [{"n": 番号, "kana": "書き起こし"}]'''


def hear(clips, model):
    """音（mp3 の bytes）のならびを書き起こす。返りは {何番め: ひらがな}"""
    parts = [{'text': HEAR}]
    for i, blob in enumerate(clips): parts += [{'text': f'番号 {i + 1}'}, {'inlineData': {'mimeType': 'audio/mp3', 'data': base64.b64encode(blob).decode()}}]
    r = patient(lambda: call(f'/models/{model}:generateContent', {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'temperature': 0, 'responseMimeType': 'application/json'}}))
    text = ''.join(p.get('text', '') for p in r['candidates'][0]['content']['parts'] if not p.get('thought'))
    rows = re.findall(r'"n"\s*:\s*"?\D*(\d+)"?\s*,\s*"kana"\s*:\s*"((?:[^"\\]|\\.)*)"', text)   # かっこの閉じ忘れがあっても拾えるように、組だけを読む
    return {int(n) - 1: json.loads(f'"{k}"') for n, k in rows if 0 < int(n) <= len(clips)}


# ---------- 音 ----------
def read(path):
    with wave.open(str(path)) as w: return np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768, w.getframerate()


def mp3(a, sr, rate='48k'):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'],
                          input=(np.clip(a, -1, 1) * 32767).astype('<i2').tobytes(), capture_output=True, check=True).stdout


def loud(a, sr, step=.01):
    n = int(sr * step); f = a[:len(a) // n * n].reshape(-1, n); return 10 * np.log10((f ** 2).mean(1) + 1e-12)


def pieces(a, sr, gap=.5):
    """無音で区切ったかたまり [(はじまり, おわり)]（秒）。文と文のあいだは、いちばん短くても0.56秒だった（1,399文で実測）"""
    db = loud(a, sr); quiet = np.append(db < max(-42, np.percentile(db, 95) - 38), False); out, at, since = [], 0.0, None
    for i, q in enumerate(quiet):
        if q and since is None: since = i
        if not q and since is not None:
            if (i - since) * .01 >= gap:
                if since * .01 - at > .05: out.append((round(at, 2), round(since * .01, 2)))
                at = i * .01
            since = None
    end = len(a) / sr if since is None else since * .01
    return out + ([(round(at, 2), round(end, 2))] if end - at > .05 else [])


def part(a, sr, s, e, before=.05, after=.12):
    y = a[max(0, int((s - before) * sr)):int((e + after) * sr)].copy(); f = int(sr * .012); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); return y


def finish(a, sr, level=-19.5):
    """前後の無音と、声の大きさをそろえる。大きすぎる山だけを、やわらかくおさえる"""
    db = loud(a, sr); on = np.where(db > max(-42, np.percentile(db, 95) - 38))[0]
    if len(on): a = a[max(0, int((on[0] * .01 - .05) * sr)):int(((on[-1] + 1) * .01 + .12) * sr)].copy()
    v = loud(a, sr, .02); v = v[v > np.percentile(v, 95) - 25]; a = a * 10 ** (np.clip(level - 10 * np.log10((10 ** (v / 10)).mean()), -8, 9) / 20)
    m = np.abs(a); a = np.where(m > .8, np.sign(a) * (.8 + .17 * np.tanh((m - .8) / .17)), a); f = int(sr * .01); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f); return a


# ---------- 文字をくらべる ----------
ROWS = {'あ': 'あかさたなはまやらわがざだばぱゃぁ', 'い': 'いきしちにひみりぎじびぴぃ', 'う': 'うくすつぬふむゆるぐずぶぷゅぅ', 'え': 'えけせてねへめれげぜでべぺぇ', 'お': 'おこそとのほもよろごぞどぼぽょぉを'}
VOWEL = {c: v for v, cs in ROWS.items() for c in cs}
KANJI = {'数': 'かず', '入れ': 'いれ', '残': 'のこ', '持': 'も', '食べ': 'たべ', '好き': 'すき', '人数': 'にんずう', '一': 'いち', '二': 'に', '見': 'み'}   # ひらがなだけで、とたのんでも混じる漢字


def plain(s):
    """書き方のゆれ（カタカナ、のばす音、は/わ、へ/え、づ/ず、「を お」のつながり）をそろえる"""
    for a, b in KANJI.items(): s = s.replace(a, b)
    s = ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in unicodedata.normalize('NFKC', s))
    s = re.sub(r'[\s、。，．,.!?！？「」『』・…〜~\-:：（）()]', '', s); out = ''
    for c in s: out += VOWEL.get(out[-1], '') if c == 'ー' and out else c
    for a, b in (('づ', 'ず'), ('ぢ', 'じ'), ('を', 'お'), ('ゔ', 'ぶ'), ('は', 'わ'), ('へ', 'え')): out = out.replace(a, b)
    out = re.sub('(?<=[おこそとのほもよろごぞどぼぽょ])[おう]+', 'う', out); out = re.sub('(?<=[うくすつぬふむゆるぐずぶぷゅ])う+', 'う', out)
    return re.sub('(?<=[えけせてねめれげぜでべぺ])[えい]+', 'い', out).replace('わわ', 'わ')


def far(a, b): return 1 - difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()


class Steps:
    """want に、1字ずつのびていく文を近づけるのに、何字たす・けす・かえるか（Myers のビット並列。のびるたびに数え直さない）"""
    def __init__(self, want):
        self.n, self.at = len(want), {}
        for i, c in enumerate(want): self.at[c] = self.at.get(c, 0) | 1 << i
        self.full = (1 << self.n) - 1; self.top = 1 << self.n - 1; self.up, self.down = self.full, 0

    def add(self, text):
        up, down, n, full, top = self.up, self.down, self.n, self.full, self.top
        for c in text:
            eq = self.at.get(c, 0); x = eq | down; h = (((eq & up) + up) ^ up) | eq; p = (down | ~(h | up)) & full; m = up & h
            n += bool(p & top) - bool(m & top); p = (p << 1 | 1) & full; up = (m << 1 | ~(x | p)) & full; down = p & x
        self.up, self.down, self.n = up, down, n; return n


# ---------- 1 注文 ----------
def missing():
    return json.loads(subprocess.run(['node', str(ROOT / 'scripts/voice/lines.cjs'), 'json'], capture_output=True, text=True, check=True).stdout)


def names(): return sorted((p.stem for p in WORK.glob('raw/*.json')), key=lambda n: (WORK / f'raw/{n}.json').stat().st_mtime)
def load(p, other): return json.loads(p.read_text()) if p.exists() else other


def make(most):
    waiting = {x['key'] for n in names() for x in load(WORK / f'raw/{n}.json', {})['lines'] if x['key'] not in load(WORK / 'failed.json', {}).get(n, [])}   # 注文ずみで、まだ落第していない文
    packs, size = [[]], 0
    for x in missing():
        if x['key'] in waiting: continue
        n = len(x.get('say') or x['text']) + 2
        if size + n > SIZE: packs.append([]); size = 0
        packs[-1].append(x); size += n
    packs = [p for p in packs if p]; print('注文がいる文', sum(map(len, packs)), '→', len(packs), '回ぶん。こんかいは', min(most, len(packs)), '回')

    def order(p):
        said = [(x.get('say') or x['text']).strip() for x in p]; text = ' '.join(t if re.search('[。！？」]$', t) else t + '。' for t in said)
        r = patient(lambda: call('/interactions', {'model': TTS, 'input': [{'type': 'user_input', 'content': [{'type': 'text', 'text': text, 'annotations': [{'type': 'speech_metadata', 'style': STYLE}]}]}],
                                                   'response_format': {'type': 'audio'}, 'generation_config': {'speech_config': [{'voice': VOICE}]}}, timeout=900))
        data = [c['data'] for s in r.get('steps', []) for c in s.get('content') or [] if c.get('data')]
        if not data: raise RuntimeError('音が返ってこない: ' + json.dumps(r, ensure_ascii=False)[:400])
        name = time.strftime('%m%d-%H%M%S-') + p[0]['key'][:4]; (WORK / 'raw').mkdir(parents=True, exist_ok=True)
        (WORK / f'raw/{name}.wav').write_bytes(base64.b64decode(data[0])); (WORK / f'raw/{name}.json').write_text(json.dumps({'lines': p}, ensure_ascii=False))
        with wave.open(io.BytesIO(base64.b64decode(data[0]))) as w: return f'{name} {len(p)}文 {len(text)}字 {w.getnframes() / w.getframerate():.0f}秒'
    with cf.ThreadPoolExecutor(3) as ex:                 # 1分に3回まで
        for job in cf.as_completed([ex.submit(order, p) for p in packs[:most]]):
            try: print(' ', job.result(), flush=True)
            except Limit as e: print('  きょうの回数を使いきりました（日本時間の17時に戻ります）' if e.day else f'  上限 {e}'[:200], flush=True)


# ---------- 2 切る ----------
def assign(chunks, heard, want, marks, most=16):
    """台本の1文ずつに、つづいたかたまりを順番にあてはめる。合わなさの合計がいちばん小さい分け方をえらぶ（動的計画法）。
    台本にない声（モデルのつくりごと、くりかえし）はとばせる。文の中の長い無音と、文のあいだの短い無音は、切り方のまちがいのしるしとして損にする"""
    N, M = len(want), len(chunks); gap = [0.0] + [chunks[k][0] - chunks[k - 1][1] for k in range(1, M)]; best = np.full((N + 1, M + 1), 1e9); back = {}; best[0][0] = 0

    def put(i, j, cost, came):
        if cost < best[i][j]: best[i][j] = cost; back[i, j] = came
    for i in range(N + 1):
        for j in range(M + 1):
            d = best[i][j]
            if d >= 1e9: continue
            if j < M: put(i, j + 1, d + .5 + .5 * len(heard[j]), (i, j))
            if i == N: continue
            put(i + 1, j, d + 4 + len(want[i]), (i, j)); near, size, pause = Steps(want[i]), 0, []
            for n in range(1, min(most, M - j) + 1):
                if n > 1: pause = sorted(pause + [max(0, gap[j + n - 1] - .7) * 3])
                q = near.add(heard[j + n - 1]); size += len(heard[j + n - 1]); edge = (max(0, .75 - gap[j]) if j else 0) + (max(0, .75 - gap[j + n]) if j + n < M else 0)
                put(i + 1, j + n, d + (q if q <= .5 * max(len(want[i]), 7) else 1.8 * q) + .05 * n + sum(pause[:max(0, len(pause) - marks[i])]) + 2 * edge, (i, j))
                if size > 2 * len(want[i]) + 12: break
    out, i, j = [None] * N, N, M
    while (i, j) != (0, 0):
        a, b = back[i, j]
        if a == i - 1 and b < j: out[a] = (chunks[b][0], chunks[j - 1][1])
        i, j = a, b
    return out


def agreed(texts):
    """同じかたまりの書き起こしのうち、いちばんほかと似ているもの。2つ以上が似ていれば決まり"""
    t = [plain(x) for x in texts]; near = [sorted(far(a, b) for j, b in enumerate(t) if j != i) for i, a in enumerate(t)]
    i = min(range(len(t)), key=lambda i: sum(near[i])); return t[i], bool(near[i]) and near[i][0] < .35


def cut():
    (WORK / 'cut').mkdir(parents=True, exist_ok=True)
    for name in names():
        to = WORK / f'cut/{name}.json'
        if to.exists(): continue
        a, sr = read(WORK / f'raw/{name}.wav'); lines = load(WORK / f'raw/{name}.json', {})['lines']; keep = WORK / f'cut/{name}.chunks.json'; chunks = pieces(a, sr); small = {}
        heard = {int(k): v for k, v in load(keep, {}).items()}   # {かたまり: [書き起こし…]}。2つの耳で聞いて、合わないところは少ない数で聞き直す（一度に40も聞かせると、いくつかをまとめて1つに書いてしまう）

        def job(model, ks):
            for k in ks: small.setdefault(k, mp3(part(a, sr, *chunks[k], .1, .15), sr, '64k'))
            return [(ks[i], text) for i, text in hear([small[k] for k in ks], model).items()]
        for size in (12, 5, 3):
            rest = [k for k in range(len(chunks)) if k not in heard or not agreed(heard[k])[1]]
            with cf.ThreadPoolExecutor(4) as ex:
                for got in [ex.submit(job, m, rest[i:i + size]) for m in EARS for i in range(0, len(rest), size)]:
                    for k, text in got.result(): heard.setdefault(k, []).append(text)
            keep.write_text(json.dumps(heard, ensure_ascii=False))
        at = assign(chunks, [agreed(heard[k])[0] if k in heard else '' for k in range(len(chunks))], [plain(x['text']) for x in lines], [len(re.findall('[、。！？「」]+', x['text'].rstrip('、。！？」'))) for x in lines])
        to.write_text(json.dumps([{'key': x['key'], 'text': x['text'], 'at': p} for x, p in zip(lines, at)], ensure_ascii=False)); print(name, len(lines), '文に切りました。声が見つからない文', sum(p is None for p in at), flush=True)


# ---------- 3 耳レビュー ----------
def ballots(rows, votes):
    """1文ずつの票。ok は台本どおりに聞こえた数、no は台本とちがう聞こえ方。漢字まじりの答えと、番号がずれた答え（となりの文の書き起こし）は数えない"""
    want = [plain(r['text']) for r in rows]; out = []
    for i, r in enumerate(rows):
        ok, no = [], {}
        for model, text in votes.get(r['key'], []):
            h = plain(text)
            if h == want[i]: ok.append(model); continue
            if re.search('[0-9一-龯]', h): continue
            near = min([far(h, want[j]) for j in range(max(0, i - 6), min(len(want), i + 7)) if j != i] or [1])
            if far(h, want[i]) > .3 and near < far(h, want[i]) - .1: continue
            no.setdefault(model, []).append(h)
        out.append((r, ok, no))
    return out


def passed(ok, no): bad = sum(map(len, no.values())); return len(ok) >= 2 and len(ok) > bad


def listen():
    (WORK / 'heard').mkdir(parents=True, exist_ok=True)
    for name in names():
        rows = [r for r in load(WORK / f'cut/{name}.json', []) if r['at']]; to = WORK / f'heard/{name}.json'; votes = load(to, {}); a, sr = read(WORK / f'raw/{name}.wav'); small = {}

        def ask(model, group):
            for r in group: small.setdefault(r['key'], mp3(part(a, sr, *r['at']), sr, '64k'))
            return model, [(group[i]['key'], text) for i, text in hear([small[r['key']] for r in group], model).items()]
        first = [r for r in rows if len(votes.get(r['key'], [])) < 2]
        for turn, (models, size) in enumerate(((EARS, 20), (EARS, 7), (KEEN[:2], 8), (KEEN[2:], 8))):   # ふだんの耳 → 少ない数でもう一度 → 意見が分かれたままの文は、よく聞こえる耳で
            rest = first if turn == 0 else [r for r, ok, no in ballots(rows, votes) if not passed(ok, no) or (turn == 1 and no)]
            if not rest or (turn == 0 and not first): continue
            with cf.ThreadPoolExecutor(4) as ex:
                for job in cf.as_completed([ex.submit(ask, m, rest[i:i + size]) for m in models for i in range(0, len(rest), size)]):
                    try: model, got = job.result()
                    except Limit: continue             # この耳は、きょうはもう使えない
                    for key, text in got: votes.setdefault(key, []).append([model, text])
            to.write_text(json.dumps(votes, ensure_ascii=False))
        print(name, len(rows), '文を聞きました。合格', sum(passed(ok, no) for _, ok, no in ballots(rows, votes)), flush=True)


def report():
    failed = {}
    for name in names():
        rows = load(WORK / f'cut/{name}.json', []); votes = load(WORK / f'heard/{name}.json', {})
        if not votes: continue
        bad = [(r, ok, no) for r, ok, no in ballots(rows, votes) if not r['at'] or not passed(ok, no)]; failed[name] = [r['key'] for r, _, _ in bad]
        if bad: print(f'## {name}　合格していない文 {len(bad)} / {len(rows)}')
        for r, ok, no in bad:
            print(f"  {r['text']}　〔そのとおり {len(ok)}〕" if r['at'] else f"  {r['text']}　〔声が見つからない〕")
            for h in sorted({h for hs in no.values() for h in hs}): print('      →', h)
    WORK.mkdir(parents=True, exist_ok=True); (WORK / 'failed.json').write_text(json.dumps(failed)); return failed


# ---------- 4 サイトに入れる ----------
def publish():
    SITE.mkdir(parents=True, exist_ok=True); bad = report(); n = 0; need = {x['key'] for x in missing()}
    for name in names():
        if name not in bad: continue
        a, sr = read(WORK / f'raw/{name}.wav')
        for r in load(WORK / f'cut/{name}.json', []):
            if r['at'] and r['key'] in need and r['key'] not in bad[name]: (SITE / f"{r['key']}.mp3").write_bytes(mp3(finish(part(a, sr, *r['at']), sr), sr)); n += 1
    index(); print('入れた録音', n)


def index():
    """もう台本にない文の録音を消して、一覧を書き直す"""
    keys = {x['key'] for x in json.loads(subprocess.run(['node', str(ROOT / 'scripts/voice/lines.cjs'), 'all', 'json'], capture_output=True, text=True, check=True).stdout)}
    for p in SITE.glob('*.mp3'):
        if p.stem not in keys: p.unlink(); print('台本にない録音を消しました', p.name)
    have = sorted(p.stem for p in SITE.glob('*.mp3'))
    (SITE / 'index.js').write_text('// 録音のある文の一覧。scripts/voice/record.py が書く。名前は speech.js の key()（読む文から決まる）\nvar OT_VOICE = "' + ' '.join(have) + '".split(" ");\n')
    print('録音', len(have), '/', len(keys), '文')


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else ''; most = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    todo = {'make': [lambda: make(most)], 'cut': [cut], 'listen': [listen], 'report': [report], 'publish': [publish], 'index': [index], 'all': [lambda: make(most), cut, listen, publish]}.get(what)
    if not todo: sys.exit(__doc__)
    for f in todo: f()
