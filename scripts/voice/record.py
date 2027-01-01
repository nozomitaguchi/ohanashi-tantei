"""読み上げの録音をつくる。声の注文 → 1文ずつに切る → 耳レビュー → サイトに入れる。

  python3 scripts/voice/record.py make 10   … 録音のない文を、1回ぶん（約3,200字、10分ほど）ずつ声のモデルに注文する。10は回数の上限（無料の枠は1日10回）
  python3 scripts/voice/record.py cut       … 無音で区切って書き起こし、台本の1文ずつに切り分ける
  python3 scripts/voice/record.py listen    … 耳レビュー。台本を見せずに書き起こさせて、台本と比べる。2つの耳が台本どおりに聞けば合格。そうでない文は、べつの耳にも聞かせる
  python3 scripts/voice/record.py report    … まだ合格していない文と、聞こえかた。音は ohanashi-voice-work/check/鍵.mp3。自分で聞いて決めるときは record.py ok 鍵 …（合格）、record.py ng 鍵 …（作り直し）
  python3 scripts/voice/record.py publish   … 合格した文だけを audio/v/ に入れ、一覧（index.js）を書き直す
  python3 scripts/voice/record.py all 10    … 上をぜんぶ続けて

合格しなかった文は録音のないままなので、つぎの make でまた注文される。何度作り直しても合わない文は、say.txt に、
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
EARS = ['gemini-3.1-flash-lite', 'gemini-4-helium', 'gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-3.7-flash']   # 無料の枠は、はじめの耳が1日500回、ほかは20回ずつ。速くて正確な順。おわりの2つは minimal を受けつけない
SIZE = 3200                                                                                   # 1回の注文の字数。声は1回に11分ほどが上限


# ---------- Gemini ----------
class Limit(Exception):
    """回数の上限。day は1日の枠を使いきったとき"""
    def __init__(self, text): super().__init__(text); self.day = 'PerDay' in text or 'per day' in text


class Busy(Exception):
    """混み合っていて（503 など）、何度か待っても返事がない"""


def call(path, body, timeout=300, tries=5):
    head = {'Content-Type': 'application/json', 'x-goog-api-key': os.environ.get('GEMINI_API_KEY') or 'placeholder'}
    for turn in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request('https://generativelanguage.googleapis.com/v1beta' + path, json.dumps(body).encode(), head), timeout=timeout) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            text = e.read().decode('utf8', 'replace')
            if e.code == 429: raise Limit(text)
            if e.code < 500: raise RuntimeError(f'{e.code} {text[:400]}')
            if turn == tries - 1: raise Busy(f'{e.code} {text[:200]}')
        except (TimeoutError, urllib.error.URLError) as e:
            if turn == tries - 1: raise Busy(str(e))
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
    r = patient(lambda: call(f'/models/{model}:generateContent', {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'temperature': 0, 'responseMimeType': 'application/json', **({} if model == EARS[0] else {'thinkingConfig': {'thinkingLevel': 'low' if model in EARS[-2:] else 'minimal'}})}},
                               **({'tries': 5} if model == EARS[0] else {'tries': 1, 'timeout': 150})))   # 混んでいるという返事も1回に数えられるので、1日20回の耳ではくりかえさない
    text = ''.join(p.get('text', '') for p in r['candidates'][0]['content']['parts'] if not p.get('thought'))
    rows = re.findall(r'"n"\s*:\s*"?\D*(\d+)"?\s*,\s*"kana"\s*:\s*"((?:[^"\\]|\\.)*)"', text)   # かっこの閉じ忘れがあっても拾えるように、組だけを読む
    if len(rows) == len(clips): rows = [(i + 1, k) for i, (_, k) in enumerate(rows)]            # 番号を 100、200… と書く耳がある
    elif model == EARS[0] and len(clips) > 1:                                                   # 数が合わないと、番号がずれていることがある（「れい」のような短い音を飛ばす）。半分ずつ聞き直す
        half = len(clips) // 2; return {**hear(clips[:half], model), **{i + half: k for i, k in hear(clips[half:], model).items()}}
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
    db = loud(a, sr); top = np.percentile(db, 95); quiet = db < max(-42, top - 38); out, at = [], 0.0
    edge = [0, *map(int, np.flatnonzero(np.diff(quiet)) + 1), len(quiet)]; runs = [[s, e, bool(quiet[s])] for s, e in zip(edge, edge[1:]) if e > s]; joined = []
    for (b, s, _), run, (e, f, _) in zip(runs, runs[1:], runs[2:]):    # 長い無音のまん中の、ごく短い小さな音（息や口の音）は、無音のうち。声のすぐそばの短い音は「き」「く」かもしれないので残す
        if not run[2] and e - s <= 8 and min(s - b, f - e) >= 20 and db[s:e].max() < top - 12: run[2] = True
    for s, e, still in runs:
        if joined and joined[-1][2] == still: joined[-1][1] = e
        else: joined.append([s, e, still])
    for s, e, still in joined:
        if still and (e - s) * .01 >= gap or e == len(quiet):
            end = s if still else e
            if end * .01 - at > .05: out.append((round(at, 2), round(end * .01, 2)))   # ひとつだけ離れて言う「お」「ご」は0.09秒のことがある
            at = e * .01
    return out


def part(a, sr, s, e, before=.05, after=.12):
    y = a[max(0, int((s - before) * sr)):int((e + after) * sr)].copy(); f = int(sr * .012); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); return y


def finish(a, sr, level=-19.5):
    """前後の無音と、声の大きさをそろえる。大きすぎる山だけを、やわらかくおさえる"""
    db = loud(a, sr); on = np.where(db > max(-42, np.percentile(db, 95) - 38))[0]
    if len(on): a = a[max(0, int((on[0] * .01 - .05) * sr)):int(((on[-1] + 1) * .01 + .12) * sr)].copy()
    size = lambda x: (lambda v: 10 * np.log10((10 ** (v[v > np.percentile(v, 95) - 25] / 10)).mean()))(loud(x, sr, .02))
    f = np.fft.rfft(a); hz = np.fft.rfftfreq(len(a), 1 / sr)
    if size(a) - size(np.fft.irfft(f * (hz < 5000), len(a))) > 5: a = np.fft.irfft(f * (.25 + .75 / (1 + (hz / 5000) ** 6)), len(a)).astype(np.float32)   # 「いつつ」のように、息の音だけが大きいことばは、息の音をおさえてからそろえる
    a = a * 10 ** (np.clip(level - size(a), -8, 9) / 20)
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
    return re.sub('(?<=[えけせてねめれげぜでべぺ])[えい]+', 'い', out).replace('わわ', 'わ').replace('じゅっ', 'じっ')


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


def make(most, lines=None):
    waiting = {x['key'] for n in names() for x in load(WORK / f'raw/{n}.json', {})['lines'] if x['key'] not in load(WORK / 'failed.json', {}).get(n, [])}   # 注文ずみで、まだ落第していない文
    packs, size = [[]], 0
    for x in lines or missing():
        if x['key'] in waiting: continue
        n = len(x.get('say') or x['text']) + 2
        if size + n > SIZE: packs.append([]); size = 0
        packs[-1].append(x); size += n
    packs = [p for p in packs if p]; print('注文がいる文', sum(map(len, packs)), '→', len(packs), '回ぶん。こんかいは', min(most, len(packs)), '回')

    def order(p):
        said = [(x.get('say') or x['text']).strip() for x in p]; text = ' '.join(t if re.search('[。！？」]$', t) else t + '。' for t in said)
        r = patient(lambda: call('/interactions', {'model': TTS, 'input': [{'type': 'user_input', 'content': [{'type': 'text', 'text': text, 'annotations': [{'type': 'speech_metadata', 'style': STYLE}]}]}],
                                                   'response_format': {'type': 'audio'}, 'generation_config': {'speech_config': [{'voice': VOICE}]}}, timeout=900, tries=2))
        data = [c['data'] for s in r.get('steps', []) for c in s.get('content') or [] if c.get('data')]
        if not data: raise RuntimeError('音が返ってこない: ' + json.dumps(r, ensure_ascii=False)[:400])
        name = time.strftime('%m%d-%H%M%S-') + p[0]['key'][:4]; (WORK / 'raw').mkdir(parents=True, exist_ok=True)
        (WORK / f'raw/{name}.wav').write_bytes(base64.b64decode(data[0])); (WORK / f'raw/{name}.json').write_text(json.dumps({'lines': p}, ensure_ascii=False))
        with wave.open(io.BytesIO(base64.b64decode(data[0]))) as w: return f'{name} {len(p)}文 {len(text)}字 {w.getnframes() / w.getframerate():.0f}秒'
    with cf.ThreadPoolExecutor(3) as ex:                 # 1分に3回まで
        for job in cf.as_completed([ex.submit(order, p) for p in packs[:most]]):
            try: print(' ', job.result(), flush=True)
            except Limit as e: print('  きょうの回数を使いきりました（日本時間の17時に戻ります）' if e.day else f'  上限 {e}'[:200], flush=True)
            except (Busy, RuntimeError) as e: print('  できなかった注文があります。その文は、つぎの make でもう一度注文します:', str(e)[:200], flush=True)


# ---------- 2 切る ----------
def assign(chunks, heard, want, marks, most=16):
    """台本の1文ずつに、つづいたかたまりを順番にあてはめる。合わなさの合計がいちばん小さい分け方をえらぶ（動的計画法）。
    台本にない声（モデルのつくりごと、くりかえし）はとばせる。文の中の長い無音と、文のあいだの短い無音は、切り方のまちがいのしるしとして損にする（同じくらい合うなら、いちばん長い無音のところで切る）"""
    N, M = len(want), len(chunks); gap = [0.0] + [chunks[k][0] - chunks[k - 1][1] for k in range(1, M)]; best = np.full((N + 1, M + 1), 1e9); back = {}; best[0][0] = 0

    def put(i, j, cost, came):
        if cost < best[i][j]: best[i][j] = cost; back[i, j] = came
    for i in range(N + 1):
        for j in range(M + 1):
            d = best[i][j]
            if d >= 1e9: continue
            if j < M: put(i, j + 1, d + .5 + .5 * len(heard[j]), (i, j))
            if i == N: continue
            put(i + 1, j, d + 4 + len(want[i]), (i, j)); near, size, pause, inner = Steps(want[i]), 0, [], 0
            for n in range(1, min(most, M - j) + 1):
                if n > 1: pause = sorted(pause + [max(0, gap[j + n - 1] - .7) * 3]); inner += gap[j + n - 1]
                q = near.add(heard[j + n - 1]); size += len(heard[j + n - 1]); edge = (max(0, .75 - gap[j]) if j else 0) + (max(0, .75 - gap[j + n]) if j + n < M else 0)
                put(i + 1, j + n, d + (q if q <= .5 * max(len(want[i]), 7) else 1.8 * q) + .05 * n + .4 * inner + sum(pause[:max(0, len(pause) - marks[i])]) + 2 * edge, (i, j))
                if size > 2 * len(want[i]) + 12: break
    out, i, j = [None] * N, N, M
    while (i, j) != (0, 0):
        a, b = back[i, j]
        if a == i - 1 and b < j: out[a] = (chunks[b][0], chunks[j - 1][1])
        i, j = a, b
    return out


def cut():
    (WORK / 'cut').mkdir(parents=True, exist_ok=True)
    for name in names():
        to = WORK / f'cut/{name}.json'
        if to.exists(): continue
        a, sr = read(WORK / f'raw/{name}.wav'); lines = load(WORK / f'raw/{name}.json', {})['lines']; chunks = pieces(a, sr); clips = [mp3(part(a, sr, *c, .1, .15), sr, '64k') for c in chunks]
        want = [plain(x['text']) for x in lines]; marks = [len(re.findall('[、。！？「」]+', x['text'].rstrip('、。！？」'))) for x in lines]; heard = [''] * len(chunks); doubt = list(range(len(chunks)))
        for size in (12, 4, 1):       # はじめは12ずつ聞かせる（40もわたすと、いくつかをまとめて1つに書く）。台本と合わない文のところだけ、少ない数で聞き直して、切り直す
            groups = [doubt[i:i + size] for i in range(0, len(doubt), size)]
            with cf.ThreadPoolExecutor(6) as ex:
                for ks, got in zip(groups, ex.map(lambda ks: hear([clips[k] for k in ks], EARS[0]), groups)):
                    for i, k in enumerate(ks): heard[k] = plain(got.get(i, ''))
            at = assign(chunks, heard, want, marks); used, doubt = set(), []
            for w, p in zip(want, at):
                mine = [k for k, c in enumerate(chunks) if p and p[0] <= c[0] and c[1] <= p[1]]; used.update(mine)
                if far(''.join(heard[k] for k in mine), w) > .1: doubt += mine
            doubt = sorted({*doubt, *set(range(len(chunks))) - used})
            if not doubt: break
        to.write_text(json.dumps([{'key': x['key'], 'text': x['text'], 'at': p} for x, p in zip(lines, at)], ensure_ascii=False)); print(name, len(lines), '文に切りました。声が見つからない文', sum(p is None for p in at), flush=True)


# ---------- 3 耳レビュー ----------
def ballots(name):
    """1文ずつの票 [(文, 台本どおりに聞いた耳, {台本とちがって聞いた耳: 聞こえ方}, 判定)]。判定は、2つの耳が台本どおりなら「合格」、耳を4つ使っても決まらなければ「落第」、まだ耳が足りなければ「途中」。
    漢字まじりの答えと、番号がずれた答え（となりの文の書き起こし）は数えない"""
    rows = load(WORK / f'cut/{name}.json', []); votes, said = load(WORK / f'heard/{name}.json', {}), load(WORK / 'judged.json', {}).get(name, {}); want = [plain(r['text']) for r in rows]; out = []
    for i, r in enumerate(rows):
        ok, no = [], {}
        for ear, text in votes.get(r['key'], {}).items():
            h = plain(text)
            if want[i] in (h, plain(re.sub('(?<=[ごに])ー', '', text))): ok.append(ear); continue   # 「ごー たす にー」と、数をのばして書く耳がある
            near = min([far(h, want[j]) for j in range(max(0, i - 6), min(len(want), i + 7)) if j != i] or [1])
            if re.search('[0-9一-龯]', h) or far(h, want[i]) > .3 and near < far(h, want[i]) - .1: continue
            no[ear] = h
        state = '合格' if len(ok) >= 2 and len(ok) > len(no) else '落第' if len(votes.get(r['key'], {})) >= 4 else '途中'
        out.append((r, ok, no, '落第' if not r['at'] else said.get(r['key'], state)))
    return out


def listen():
    (WORK / 'heard').mkdir(parents=True, exist_ok=True); clips, spent = {}, set()
    for ear in EARS:                             # 2つの耳が台本どおりに聞くまで、つぎの耳に回す。1日20回の耳をむだにしないように、注文をまたいで40文ずつまとめる
        rest = [(name, r) for name in names() for r, _, _, state in ballots(name) if state == '途中' and ear not in load(WORK / f'heard/{name}.json', {}).get(r['key'], {})]
        for name in dict.fromkeys(name for name, r in rest if (name, r['key']) not in clips):
            a, sr = read(WORK / f'raw/{name}.wav'); mine = [r for n, r in rest if n == name]
            with cf.ThreadPoolExecutor() as ex: clips.update(zip([(name, r['key']) for r in mine], ex.map(lambda r: mp3(part(a, sr, *r['at']), sr, '64k'), mine)))

        def ask(group):
            if ear in spent: raise Limit('PerDay')
            return hear([clips[name, r['key']] for name, r in group], ear)
        size = 20 if ear == EARS[0] else 40; groups = [rest[i:i + size] for i in range(0, len(rest), size)]; n = 0
        with cf.ThreadPoolExecutor(6) as ex:
            jobs = {ex.submit(ask, group): group for group in groups}
            for job in cf.as_completed(jobs):
                try: got = job.result()
                except Limit: spent.add(ear); continue       # この耳は、きょうはもう使えない
                except Busy: continue                        # 混み合っている。つぎの耳に回す
                except RuntimeError as e: print(ear, 'は使えません:', ' '.join(str(e).split())[:200], flush=True); spent.add(ear); continue   # 注文を受けつけない耳。つぎの耳に回す
                for i, text in got.items():
                    name, r = jobs[job][i]; to = WORK / f'heard/{name}.json'; votes = load(to, {}); votes.setdefault(r['key'], {})[ear] = text; to.write_text(json.dumps(votes, ensure_ascii=False)); n += 1
        if rest: print(ear, f'に {n} / {len(rest)} 文を聞かせました' + ('（きょうの回数は、これでおわり）' if ear in spent else ''), flush=True)
    for name in names(): state = [b[3] for b in ballots(name)]; print(name, len(state), '文　' + '、'.join(f'{k} {state.count(k)}' for k in ('合格', '落第', '途中') if k in state))
    if any(b[3] == '途中' for name in names() for b in ballots(name)): print('まだ決まらない文があります。回数を使いきったか、混み合っています。しばらくしてから（1日の回数は日本時間の17時に戻ります）、もう一度 listen を実行してください')


def judge(state, keys):
    """耳の票とちがう判定を、自分で聞いて決める。その文が入っている、いちばん新しい録音につける"""
    said = load(WORK / 'judged.json', {})
    for key in keys:
        name = next((n for n in reversed(names()) if any(r['key'] == key for r in load(WORK / f'cut/{n}.json', []))), None)
        if not name: print('この鍵の録音はありません', key); continue
        said.setdefault(name, {})[key] = state
        if state == '落第' and (SITE / f'{key}.mp3').exists(): (SITE / f'{key}.mp3').unlink()
    (WORK / 'judged.json').write_text(json.dumps(said, ensure_ascii=False, indent=1)); report()


def report():
    """合格していない文と、聞こえ方。落第した文は、つぎの make でもう一度注文する"""
    (WORK / 'check').mkdir(parents=True, exist_ok=True); [p.unlink() for p in WORK.glob('check/*.mp3')]
    every, failed = {n: ballots(n) for n in names()}, {}; done = {r['key'] for b in every.values() for r, _, _, state in b if state == '合格'}
    for name, b in every.items():
        b = [x for x in b if x[0]['key'] not in done]; failed[name] = [r['key'] for r, _, _, state in b if state == '落第']
        if b: print(f'## {name}'); a, sr = read(WORK / f'raw/{name}.wav')
        for r, ok, no, state in b:
            if r['at']: (WORK / f"check/{r['key']}.mp3").write_bytes(mp3(finish(part(a, sr, *r['at']), sr), sr))   # 自分で聞いて決めるための音
            print(f"  {r['key']}　{state}　{r['text']}　〔" + (f'台本どおりに聞いた耳 {len(ok)}' if r['at'] else '声が見つからない') + '〕')
            for h in sorted(set(no.values())): print('      →', h)
    (WORK / 'failed.json').write_text(json.dumps(failed))


# ---------- 4 サイトに入れる ----------
def publish():
    SITE.mkdir(parents=True, exist_ok=True); report(); n = 0; need = {x['key'] for x in missing()}
    for name in names():
        a, sr = read(WORK / f'raw/{name}.wav')
        for r, _, _, state in ballots(name):
            if state == '合格' and r['key'] in need: (SITE / f"{r['key']}.mp3").write_bytes(mp3(finish(part(a, sr, *r['at']), sr), sr)); need.remove(r['key']); n += 1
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
    what, rest = sys.argv[1] if len(sys.argv) > 1 else '', sys.argv[2:]; most = int(rest[0]) if rest and rest[0].isdigit() else 10
    todo = {'make': [lambda: make(most)], 'cut': [cut], 'listen': [listen], 'report': [report], 'ok': [lambda: judge('合格', rest)], 'ng': [lambda: judge('落第', rest)], 'publish': [publish], 'index': [index], 'all': [lambda: make(most), cut, listen, publish]}.get(what)
    if not todo: sys.exit(__doc__)
    try:
        for f in todo: f()
    except Limit: sys.exit('きょうの聞き取りの回数を使いきりました。日本時間の17時をすぎたら、同じ命令をもう一度実行してください（できたところまでは残っています）')
    except Busy as e: sys.exit(f'混み合っています。しばらくしてから、同じ命令をもう一度実行してください（できたところまでは残っています）: {e}')
