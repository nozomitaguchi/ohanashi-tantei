// 読み上げの点検：読む文に、読めない字（漢字・記号・数字）が残っていないか。すべての文に録音があるか。使わない録音が残っていないか。
//   node scripts/check-voice.cjs
// 画面の「光らせる場所」と番号は scripts/check-voice-screen.cjs（ブラウザを使う）で見る。
const fs = require('fs'), path = require('path');
const { lines, recorded, root, S } = require('./voice/lines.cjs');
const list = lines(), has = recorded(), problems = [];
const say = (title, items, show) => { if (items.length) problems.push(`${title}: ${items.length}\n` + items.slice(0, 12).map(x => '  ' + show(x)).join('\n')); };
const where = x => `${x.text}　〔${x.from[0]}${x.from.length > 1 ? ` ほか${x.from.length - 1}` : ''}〕`;

// 1. 録音の文は、かなと 読点・句点・かっこだけ
say('読めない字が残っている文', list.filter(x => /[^ぁ-ゖァ-ヶー、。！？「」 ]/.test(x.text)), where);
say('同じ助詞や読点が重なっている文', list.filter(x => /、、|。。|、。|「、|」」|「 *」/.test(x.text)), where);
say('あなの読みが、前のことばにくっついている文', list.filter(x => /[ぁ-んァ-ヶー]なになに|(?:^|[\s、])(?:いち|に|さん|よん|ご|ろく|なな|はち|きゅう|じゅう)いくつ|いくつつ/.test(x.text)), where);
say('名前（鍵）が重なっている文', list.filter((x, i) => list.findIndex(y => y.key === x.key) !== i), where);

// 2. 数と助数詞の読み（教科書の読み方）
const READ = { '1こ': 'いっこ', '6こ': 'ろっこ', '8こ': 'はっこ', '10こ': 'じゅっこ', '3ぼん': 'さんぼん', '1ぽん': 'いっぽん', '4にん': 'よにん', '14にん': 'じゅうよにん', '7にん': 'ななにん', '9にん': 'きゅうにん', '1ぴき': 'いっぴき', '3びき': 'さんびき',
  '4じ': 'よじ', '7じ': 'しちじ', '9じ': 'くじ', '10ぷん': 'じゅっぷん', '3ぷん': 'さんぷん', '4えん': 'よえん', '14えん': 'じゅうよえん', '4ねんせい': 'よねんせい', '4がつ': 'しがつ', '7がつ': 'しちがつ', '9がつ': 'くがつ', '1さつ': 'いっさつ', '6さつ': 'ろくさつ', '8さつ': 'はっさつ',
  '2きれ': 'ふたきれ', '3つぶ': 'さんつぶ', '10つぶ': 'じゅっつぶ', '1マス': 'ひとマス', '4にち': 'よっか', '7にち': 'なのか', '10にち': 'とおか', '20にち': 'はつか', '29にち': 'にじゅうくにち', '6かげつ': 'ろっかげつ', '3がつ1にち': 'さんがつついたち', '3つ': 'みっつ', '3つぶん': 'みっつぶん', '0てん': 'れいてん', '0こ': 'ゼロこ' };
say('数の読みがちがう', Object.entries(READ).filter(([a, b]) => S.kana(a) !== b), ([a, b]) => `${a} は「${b}」のはずが「${S.kana(a)}」`);

// あな・矢印・しるしの読み
const READ_MARK = { 'ほん__ よみます。': 'ほん、なになに、よみます。', 'みんなで、き__いに します。': 'みんなで、き、なに、いに します。', '__こが います。': 'なに、こが います。', 'ねこが 4__ います。': 'ねこが よん、なになに、います。',
  '12は、__と 2': 'じゅうには、いくつと に', '10が 4つで、__': 'じゅうが よっつで、いくつですか。', '60は、10が __つ': 'ろくじゅうは、じゅうが いくつですか。', '8 ＋ 5 ＝ __': 'はち たす ごは、いくつですか。',
  '→ ↑ ↑': 'みぎ、うえ、うえ', 'さる → うさぎ': 'さる、うさぎ', '①いえを でました。': 'いちばん、いえを でました。', '①の とけい': 'いちばんの とけい', '＋と −の なぞ': 'たすと ひくの なぞ', '「、」を うつ。': 'てんを うつ。',
  '{tsukushi} つくし': 'つくし', 'うえが {sai5}の とき': 'うえが ごの とき', '{sai5}': 'さいころ' };
say('あなや記号の読みがちがう', Object.entries(READ_MARK).filter(([a, b]) => S.kana(a) !== b), ([a, b]) => `${a} は「${b}」のはずが「${S.kana(a)}」`);

// 3. 録音
const files = new Set(fs.readdirSync(path.join(root, 'audio/v')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4))), keys = new Set(list.map(x => x.key));
say('一覧（index.js）と合わない録音', [...new Set([...files, ...has])].filter(k => files.has(k) !== has.has(k)), k => k);
say('台本にもう無い録音（record.py index で消える）', [...files].filter(k => !keys.has(k)), k => k);
say('録音のない文（端末の声で読む。record.py all で作る）', list.filter(x => !files.has(x.key)), where);

if (problems.length) { console.error(problems.join('\n\n')); process.exit(1); }
console.log(`読む文 ${list.length}、ぜんぶに録音があります。読めない字、重なり、使わない録音はありません。`);
