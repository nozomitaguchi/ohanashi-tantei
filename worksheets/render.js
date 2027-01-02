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
    ame: ['あめ', `<path d="M9.5 16l-6.5-4.5v9zM22.5 16l6.5-4.5v9z" fill="#F6B9C6" ${S}/><circle cx="16" cy="16" r="6.8" fill="#F6B9C6" ${S}/><path d="M12.5 13.5c2 1 5 1 7 0M12.5 18.5c2-1 5-1 7 0" fill="none" stroke="#fff" stroke-width="1.6"/>`],
    // ---- 2027年1月に ふやした 絵 ----
    // 1月（お正月あそび・ゆき・たべもの）
    daruma: ['だるま', `<path d="M16 3.5C8 3.5 4.5 10 4.5 17c0 7 4.5 11 11.5 11s11.5-4 11.5-11c0-7-3.5-13.5-11.5-13.5z" fill="#E0483A" ${S}/><path d="M16 9.5c-5 0-7.5 2.5-7.5 5.5 0 3.5 3 5.5 7.5 5.5s7.5-2 7.5-5.5c0-3-2.5-5.5-7.5-5.5z" fill="#FBF1DA" ${S}/><circle cx="12.7" cy="14.3" r="1.5" fill="#1E2430"/><circle cx="19.3" cy="14.3" r="1.5" fill="#1E2430"/><path d="M14.3 18c1 .8 2.4.8 3.4 0" fill="none" ${S}/><path d="M12 24.5c2.5 1 5.5 1 8 0" fill="none" stroke="#F2C94C" stroke-width="2" stroke-linecap="round"/>`],
    hagoita: ['はごいた', `<path d="M9 3h14l-2.5 17h-9z" fill="#F0D9B0" ${S}/><path d="M14 20h4v9h-4z" fill="#B5814A" ${S}/><circle cx="16" cy="11" r="3.6" fill="#D95D39" ${S}/>`],
    hane: ['はね', `<path d="M16 20C9 17 7 10 8.5 4 13 6 16 11 16 20z" fill="#D95D39" ${S}/><path d="M16 20c7-3 9-10 7.5-16C19 6 16 11 16 20z" fill="#F2C94C" ${S}/><path d="M16 20C13 13 14 7 16 3c2 4 3 10 0 17z" fill="#6DB56D" ${S}/><circle cx="16" cy="23.5" r="4.2" fill="#1E2430"/>`],
    nabe: ['なべ', `<path d="M4 15h24v5c0 5-4 8-12 8S4 25 4 20z" fill="#7A5C8F" ${S}/><path d="M5 15c1-5 5-7.5 11-7.5S26 10 27 15z" fill="#A98BBD" ${S}/><path d="M16 7.5V4.5M13.5 4.5h5" ${S}/><path d="M4 17H1.5M28 17h2.5" ${S}/>`],
    onigiri: ['おにぎり', `<path d="M16 4c3 0 12 14 12 18s-3 5.5-12 5.5S4 26 4 22 13 4 16 4z" fill="#fff" ${S}/><path d="M10.5 20h11v7.3c-3.5.4-7.5.4-11 0z" fill="#2B3A33" ${S}/>`],
    ninjin: ['にんじん', `<path d="M10.5 9.5c3-2.5 8-2.5 11 0 1.5 6-2 15-5.5 19.5C12.5 24.5 9 15.5 10.5 9.5z" fill="#F2803A" ${S}/><path d="M16 8.5c-4-1-6-3.5-5.5-6 3 0 5 1.5 5.5 6zM16 8.5c4-1 6-3.5 5.5-6-3 0-5 1.5-5.5 6zM16 8.5V2" fill="#6DB56D" ${S}/><path d="M12 15h3M17.5 19.5h2.3" ${S}/>`],
    daikon: ['だいこん', `<path d="M10 11c2.5-2 9.5-2 12 0 1.5 6 0 15-6 18.5C10 26 8.5 17 10 11z" fill="#fff" ${S}/><path d="M16 10c-5 0-8-3-8-7 4 0 7 2 8 7zM16 10c5 0 8-3 8-7-4 0-7 2-8 7z" fill="#6DB56D" ${S}/><path d="M12 17h2.5M18 21.5h2" ${S}/>`],
    sori: ['そり', `<path d="M3 24.5h20c4 0 6.5-3 5.5-7" fill="none" ${S}/><path d="M8 24.5v-5M19 24.5v-5" ${S}/><path d="M5 14h17c2 0 3-1.5 3-4 2 1 2.5 9-3 9.5H5z" fill="#D95D39" ${S}/>`],
    pengin: ['ペンギン', `<path d="M16 3c-6 0-9 5-9 12s2.5 13.5 9 13.5S25 22 25 15 22 3 16 3z" fill="#3F5573" ${S}/><path d="M16 9.5c-1.5-2-5.5-1.5-5.5 2 0 2 1 2.5.5 5-.8 5 1 9.5 5 9.5s5.8-4.5 5-9.5c-.5-2.5.5-3 .5-5 0-3.5-4-4-5.5-2z" fill="#fff" ${S}/><circle cx="13.3" cy="11.3" r="1.2" fill="#1E2430"/><circle cx="18.7" cy="11.3" r="1.2" fill="#1E2430"/><path d="M14.3 14h3.4L16 16.3z" fill="#F2A23A" ${S}/><path d="M10 28.5h4.5M17.5 28.5H22" stroke="#F2A23A" stroke-width="2.6" stroke-linecap="round"/>`],
    koppu: ['コップ', `<path d="M7 6h15l-1.8 21H8.8z" fill="#DCEEF5" ${S}/><path d="M21.7 10.5c5-1 7 1.5 6.5 5s-4 6-7.3 5.5" fill="none" ${S}/><path d="M7.6 13h13.8l-1.2 14H8.8z" fill="#8FC3DD" ${S}/>`],
    // 2月（節分・お店・からだ）
    oni: ['おに', `<path d="M8.5 11L6.5 3l6 4.5zM23.5 11l2-8-6 4.5z" fill="#F2C94C" ${S}/><path d="M16 7c-7 0-11 4.5-11 11 0 6.5 4.5 10.5 11 10.5S27 24.5 27 18c0-6.5-4-11-11-11z" fill="#D95D39" ${S}/><path d="M8 11.5c2-3.5 5-4.5 8-4.5s6 1 8 4.5c-2 .8-3.5-.2-4.5-1.5-1 1.5-2.3 2-3.5.5-1.2 1.5-2.5 1-3.5-.5-1 1.3-2.5 2.3-4.5 1.5z" fill="#1E2430"/><circle cx="11.5" cy="17" r="1.5" fill="#1E2430"/><circle cx="20.5" cy="17" r="1.5" fill="#1E2430"/><path d="M10.5 21.5h11c-.5 3-2.5 4.5-5.5 4.5s-5-1.5-5.5-4.5z" fill="#fff" ${S}/><path d="M13 21.5v2.5M19 21.5v2.5" ${S}/>`],
    makizushi: ['えほうまき', `<path d="M8 8h16c3 0 4.5 3.5 4.5 8S27 24 24 24H8z" fill="#2B3A33" ${S}/><ellipse cx="8" cy="16" rx="5" ry="8" fill="#fff" ${S}/><circle cx="7" cy="13.5" r="1.7" fill="#F2C94C"/><circle cx="9.3" cy="16.5" r="1.7" fill="#6DB56D"/><circle cx="7" cy="19" r="1.7" fill="#D95D39"/>`],
    ume: ['うめ', `<g fill="#F49DB0" ${S}><circle cx="16" cy="8.5" r="5"/><circle cx="23.3" cy="13.8" r="5"/><circle cx="20.5" cy="22.3" r="5"/><circle cx="11.5" cy="22.3" r="5"/><circle cx="8.7" cy="13.8" r="5"/></g><circle cx="16" cy="16" r="4.6" fill="#F49DB0"/><path d="M16 16v-4.5M16 16l4.3-1.4M16 16l2.7 3.7M16 16l-2.7 3.7M16 16l-4.3-1.4" stroke="#D99B26" stroke-width="1.3" stroke-linecap="round"/><circle cx="16" cy="16" r="1.6" fill="#F2C94C"/>`],
    pan: ['パン', `<path d="M8 13c-4-1-4-8 2-8.5h12c6 .5 6 7.5 2 8.5v13.5H8z" fill="#D99B5A" ${S}/><path d="M10.5 14.5c-3-1-3-6.5 1-7h9c4 .5 4 6 1 7v9.5h-11z" fill="#FBF1DA" ${S}/>`],
    gyunyu: ['ぎゅうにゅう', `<path d="M9 12h14v16.5H9z" fill="#fff" ${S}/><path d="M9 12l3-6h8l3 6z" fill="#8FC3DD" ${S}/><path d="M12 3h8v3h-8z" fill="#4A6FA5" ${S}/><path d="M9 17h14v6H9z" fill="#4A6FA5" ${S}/>`],
    tamago: ['たまご', `<path d="M16 4c5 0 9.5 8 9.5 14.5S21.5 28 16 28s-9.5-3-9.5-9.5S11 4 16 4z" fill="#FBF1DA" ${S}/><path d="M11 14c.6-2 1.5-3.7 2.7-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`],
    hina: ['ひなにんぎょう', `<path d="M16 13L3.5 28.5h25z" fill="#D95D39" ${S}/><path d="M16 13l-6 15.5h12z" fill="#F6B9C6" ${S}/><circle cx="16" cy="9.5" r="5.5" fill="#FBF1DA" ${S}/><path d="M10.5 10c-.5-5 2-7.5 5.5-7.5s6 2.5 5.5 7.5c-2-.5-3-2-3.5-3.5-1.5 1.5-5 3-7.5 3.5z" fill="#1E2430"/><path d="M13.7 10.7h.1M18.3 10.7h.1" stroke="#1E2430" stroke-width="1.8" stroke-linecap="round"/>`],
    megane: ['めがね', `<circle cx="9" cy="17" r="6" fill="#DCEEF5" ${S}/><circle cx="23" cy="17" r="6" fill="#DCEEF5" ${S}/><path d="M15 16c.7-1 1.3-1 2 0M3 16L1.8 11M29 16l1.2-5" fill="none" ${S}/>`],
    fusen: ['ふうせん', `<path d="M16 3c6 0 9.5 4 9.5 9.5S20 22 16 22.5C12 22 6.5 18 6.5 12.5S10 3 16 3z" fill="#4A9A84" ${S}/><path d="M14.5 22.5h3L16 25z" fill="#4A9A84" ${S}/><path d="M16 25c-2 2 2 3 0 5.5" fill="none" ${S}/><path d="M11 9c.6-1.6 1.7-2.6 3.3-3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`],
    // 3月（入学直前）
    randoseru: ['ランドセル', `<path d="M8 11c0-5 3-7.5 8-7.5s8 2.5 8 7.5v16.5H8z" fill="#D95D39" ${S}/><path d="M6.5 11.5c0-4.5 4-7 9.5-7s9.5 2.5 9.5 7V19h-19z" fill="#E57B5A" ${S}/><path d="M14 17h4v4.5h-4z" fill="#F2C94C" ${S}/><path d="M12.5 3.8V2.5h7v1.3" fill="none" ${S}/><path d="M8 20H5.5v5.5H8M24 20h2.5v5.5H24" fill="#D95D39" ${S}/>`],
    hasami: ['はさみ', `<path d="M17.5 18L9 3.5c-1.5 2-1 5 .5 8zM14.5 18L23 3.5c1.5 2 1 5-.5 8z" fill="#DCEEF5" ${S}/><path d="M17.7 18.5L9.5 11.5M14.3 18.5l8.2-7" fill="none" ${S}/><ellipse cx="10.5" cy="23.5" rx="4.3" ry="5" fill="#F2A23A" ${S}/><ellipse cx="21.5" cy="23.5" rx="4.3" ry="5" fill="#F2A23A" ${S}/><ellipse cx="10.5" cy="23.7" rx="1.8" ry="2.4" fill="#fff" ${S}/><ellipse cx="21.5" cy="23.7" rx="1.8" ry="2.4" fill="#fff" ${S}/>`],
    nori: ['のり', `<path d="M10 11h12v16.5H10z" fill="#F2C94C" ${S}/><path d="M10 15.5h12v6.5H10z" fill="#fff" ${S}/><path d="M12 7.5h8V11h-8z" fill="#FBF1DA" ${S}/><path d="M13 3.5h6v4h-6z" fill="#4A9A84" ${S}/>`],
    kutsu: ['くつ', `<path d="M4 11h9c1 4 4 6 9 6.5 4 .4 6 2.5 6 5.5v1H4z" fill="#4A6FA5" ${S}/><path d="M4 23h24v3.5H4z" fill="#fff" ${S}/><path d="M13 13.5l-3 2M15.5 15.8l-3 2M19 17l-2.5 2.3" ${S}/>`],
    shingou: ['しんごう', `<rect x="2.5" y="9" width="27" height="11.5" rx="5.5" fill="#5B6675" ${S}/><circle cx="9" cy="14.7" r="3.3" fill="#4FB58C" ${S}/><circle cx="16" cy="14.7" r="3.3" fill="#F2C94C" ${S}/><circle cx="23" cy="14.7" r="3.3" fill="#E0483A" ${S}/><path d="M16 20.5V30M16 9V5" ${S}/>`],
    basu: ['バス', `<path d="M3 8.5c0-1.5 1-2.5 2.5-2.5h20c2 0 3.5 1.5 3.5 4v14H3z" fill="#6DB56D" ${S}/><path d="M6 10h5v5.5H6zM13 10h5v5.5h-5zM20 10h6v5.5h-6z" fill="#DCEEF5" ${S}/><path d="M3 19h26" stroke="#fff" stroke-width="1.8"/><circle cx="9.5" cy="24" r="3.2" fill="#fff" ${S}/><circle cx="22.5" cy="24" r="3.2" fill="#fff" ${S}/>`],
    gakkou: ['がっこう', `<path d="M2.5 14h27v14h-27z" fill="#FBF1DA" ${S}/><path d="M11 10.5L16 5.5l5 5V28H11z" fill="#F0D9B0" ${S}/><circle cx="16" cy="13" r="2.5" fill="#fff" ${S}/><path d="M16 11.8V13h1" fill="none" ${S}/><path d="M5 17.5h3.5V21H5zM23.5 17.5H27V21h-3.5zM5 23h3.5v2.5H5zM23.5 23H27v2.5h-3.5z" fill="#8FC3DD" ${S}/><path d="M13.5 21h5v7h-5z" fill="#B5814A" ${S}/><path d="M16 5.5V2l3.5 1.2L16 4.5" fill="#D95D39" ${S}/>`],
    tokei: ['とけい', `<circle cx="16" cy="17" r="11" fill="#fff" ${S}/><path d="M16 17V10.5M16 17l4.5 2.5" ${S} fill="none"/><path d="M16 7.8v1.4M16 24.8v1.4M25.2 17h-1.4M8.2 17H6.8" ${S}/><path d="M6.5 8L10 5M25.5 8L22 5M9 26.5l-2 2.5M23 26.5l2 2.5" ${S}/>`],
    hankachi: ['ハンカチ', `<path d="M4.5 5.5h23v21h-23z" fill="#F6B9C6" ${S}/><path d="M4.5 16h23M16 5.5v21" stroke="#fff" stroke-width="2.2"/><path d="M4.5 5.5h23v21h-23z" fill="none" ${S}/><path d="M27.5 18.5v8h-8z" fill="#fff" ${S}/>`],
    tsukue: ['つくえ', `<path d="M3 11h26v4.5H3z" fill="#D9A86B" ${S}/><path d="M6 15.5h20V20H6z" fill="#B5814A" ${S}/><path d="M6.5 20v8.5M25.5 20v8.5" stroke="#5B6675" stroke-width="2.4" stroke-linecap="round"/>`],
    isu: ['いす', `<path d="M9 3.5h12v9H9z" fill="#D9A86B" ${S}/><path d="M9 12.5v5M21 12.5v5" ${S}/><path d="M7 17.5h17v3.5H7z" fill="#B5814A" ${S}/><path d="M8.5 21v8M22.5 21v8" stroke="#5B6675" stroke-width="2.4" stroke-linecap="round"/>`],
    fudebako: ['ふでばこ', `<rect x="3" y="12" width="26" height="14" rx="3" fill="#4A6FA5" ${S}/><path d="M3 17h26" ${S}/><path d="M13.5 15.5h5v4h-5z" fill="#F2C94C" ${S}/><path d="M7 12V6.5L8.5 4 10 6.5V12z" fill="#F2C94C" ${S}/><path d="M12 12V7.5L13.5 5 15 7.5V12z" fill="#D95D39" ${S}/>`],
    hana: ['はなたば', `<path d="M9 14l7 15 7-15z" fill="#F2C94C" ${S}/><circle cx="10.5" cy="10.5" r="4" fill="#D95D39" ${S}/><circle cx="21.5" cy="10.5" r="4" fill="#F6B9C6" ${S}/><circle cx="16" cy="7.5" r="4" fill="#A98BBD" ${S}/><circle cx="10.5" cy="10.5" r="1.2" fill="#fff"/><circle cx="21.5" cy="10.5" r="1.2" fill="#fff"/><circle cx="16" cy="7.5" r="1.2" fill="#fff"/><path d="M12.5 21.5h7" stroke="#D95D39" stroke-width="2.2" stroke-linecap="round"/>`],
    // 7月・8月
    suika: ['すいか', `<path d="M3 10h26c0 9-5.5 17-13 17S3 19 3 10z" fill="#3B8A72" ${S}/><path d="M5.5 10h21c-.3 7-4.5 13.5-10.5 13.5S5.8 17 5.5 10z" fill="#E5584A" ${S}/><path d="M11 14h.1M16 13.5h.1M21 14h.1M13.5 18h.1M18.5 18h.1" stroke="#1E2430" stroke-width="2" stroke-linecap="round"/>`],
    himawari: ['ひまわり', `<g fill="#F2C94C" ${S}><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6"/><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6" transform="rotate(45 16 12.5)"/><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6" transform="rotate(90 16 12.5)"/><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6" transform="rotate(135 16 12.5)"/><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6" transform="rotate(180 16 12.5)"/><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6" transform="rotate(225 16 12.5)"/><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6" transform="rotate(270 16 12.5)"/><ellipse cx="16" cy="4.8" rx="2.6" ry="3.6" transform="rotate(315 16 12.5)"/></g><circle cx="16" cy="12.5" r="5" fill="#8A5A2B" ${S}/><path d="M16 23.5V31" stroke="#3B8A72" stroke-width="2.4" stroke-linecap="round"/><path d="M16 28c-4 .5-6-1-6.5-3.5 3.5-.5 6 .5 6.5 3.5zM16 28c4 .5 6-1 6.5-3.5-3.5-.5-6 .5-6.5 3.5z" fill="#6DB56D" ${S}/>`],
    asagao: ['あさがお', `<circle cx="16" cy="13" r="10.5" fill="#7A6FC0" ${S}/><path d="M16 13L16 3M16 13l9.5-3.5M16 13l6 8.3M16 13l-6 8.3M16 13L6.5 9.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="13" r="2.8" fill="#F2C94C" ${S}/><path d="M12 24c-1 3 1.5 5.5 4 6.5 2.5-1 5-3.5 4-6.5-1.5-.6-3-.3-4 .8-1-1.1-2.5-1.4-4-.8z" fill="#3B8A72" ${S}/>`],
    kabuto: ['かぶとむし', `<path d="M16 9V4.5M16 4.5l-3.5-2M16 4.5l3.5-2" fill="none" stroke="#1E2430" stroke-width="2.2" stroke-linecap="round"/><path d="M8 16l-4.5-2.5M8 20H3M8.5 24l-4 3.5M24 16l4.5-2.5M24 20h5M23.5 24l4 3.5" ${S}/><path d="M10.5 12c0-2.5 2-4 5.5-4s5.5 1.5 5.5 4z" fill="#8A5A2B" ${S}/><path d="M8 19c0-4 2.5-7 8-7s8 3 8 7c0 6-3 10-8 10s-8-4-8-10z" fill="#8A5A2B" ${S}/><path d="M16 12v17" ${S}/>`],
    tomato: ['トマト', `<path d="M16 9c6-2.5 12 1.5 12 8.5 0 6.5-5 11-12 11S4 24 4 17.5C4 10.5 10 6.5 16 9z" fill="#E0483A" ${S}/><path d="M16 9.5c-2 2-5 2-6.5 1 1-2 3-2.5 4.5-2-.5-1.5 0-3 2-4.5 2 1.5 2.5 3 2 4.5 1.5-.5 3.5 0 4.5 2-1.5 1-4.5 1-6.5-1z" fill="#3B8A72" ${S}/>`],
    kyuri: ['きゅうり', `<path d="M6 25c-3-3-2-6 1-8L18.5 6.5c3-2.5 7-1.5 8 1s0 5-2.5 7.5L14 25c-3 2.5-5.5 2.5-8 0z" fill="#5FA55B" ${S}/><path d="M11 20h.1M15 16h.1M19 12h.1M14 21h.1M19 16.5h.1M23 11.5h.1" stroke="#DDF0D0" stroke-width="1.8" stroke-linecap="round"/><path d="M26 7l3-3" ${S}/>`],
    nasu: ['なす', `<path d="M12 11c3-3 7-2.5 9 .5 4 5 7 9 4.5 13.5S16 30 12 26 8.5 16 12 11z" fill="#6B4E8E" ${S}/><path d="M9.5 13c2-.5 3-2 3.5-4 1 1.5 2.5 2 4.5 1.5-1-2.5-3-4-5.5-4L9 3.5 7.5 5 10 8c-1.5 1.5-1.5 3.5-.5 5z" fill="#4A9A84" ${S}/><path d="M22 17c1.5 2 2 4 1.5 6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`],
    aisu: ['アイス', `<path d="M10 17h12l-6 13z" fill="#D9A86B" ${S}/><path d="M12 21l6-4M14 25.5l5.5-4.5M20 21l-6-4" ${S}/><path d="M7.5 15c0-6.5 3.5-11 8.5-11s8.5 4.5 8.5 11c0 2.5-2.5 3-4 1.5-1.5 2-3 2-4.5 0-1.5 2-3 2-4.5 0C10 18 7.5 17.5 7.5 15z" fill="#F6B9C6" ${S}/>`],
    sasa: ['ささ', `<path d="M15 30C16 20 16 12 13 2" fill="none" stroke="#3B8A72" stroke-width="2.2" stroke-linecap="round"/><path d="M15.5 14c4-4 8-5 12-4-2 4-7 6-12 4zM14.5 9C11 7 8 7 4 8.5c2 3.5 6.5 4 10.5.5zM15.7 21C12 18 8 18 4 20c2.5 3.5 7.5 4 11.7 1z" fill="#6DB56D" ${S}/><path d="M21 15.5h5v9h-5z" fill="#F2C94C" ${S}/><path d="M23.5 15.5v-3M23.5 18v4" ${S}/>`],
    kai: ['かい', `<path d="M16 27C6 24 3 17 4.5 11 8 5 24 5 27.5 11 29 17 26 24 16 27z" fill="#F6CFA8" ${S}/><path d="M16 27L9 8M16 27V6.7M16 27l7-19M16 27L4.8 14M16 27l11.2-13" ${S} fill="none"/><path d="M11.5 26h9l-1.5 3h-6z" fill="#E5A56E" ${S}/>`],
    kani: ['かに', `<path d="M8 17C5 15 3.5 12 4.5 8M24 17c3-2 4.5-5 3.5-9" fill="none" ${S}/><path d="M4.5 9C2 8 1.5 4.5 3.5 2.5L5 5.5l2-2.5c1.5 2.5.5 5.5-2.5 6zM27.5 9c2.5-1 3-4.5 1-6.5L27 5.5 25 3c-1.5 2.5-.5 5.5 2.5 6z" fill="#E0483A" ${S}/><path d="M9 24l-4 3.5M8 21.5l-5 1.5M23 24l4 3.5M24 21.5l5 1.5" ${S}/><ellipse cx="16" cy="19" rx="9.5" ry="7" fill="#E0483A" ${S}/><path d="M13 12.5V9.5M19 12.5V9.5" ${S}/><circle cx="13" cy="8.8" r="1.5" fill="#1E2430"/><circle cx="19" cy="8.8" r="1.5" fill="#1E2430"/><path d="M12.5 20.5c2 1.7 5 1.7 7 0" fill="none" ${S}/>`],
    fune: ['ふね', `<path d="M3 20h26l-4 8H8z" fill="#4A6FA5" ${S}/><path d="M9 14h12v6H9z" fill="#fff" ${S}/><path d="M14 7h4.5v7H14z" fill="#D95D39" ${S}/><path d="M12 17h.1M16 17h.1M20 17h-.1" stroke="#1E2430" stroke-width="2" stroke-linecap="round"/>`],
    taiyo: ['たいよう', `<path d="M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M9 23l-3 3" stroke="#E07B2A" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="16" r="7.5" fill="#F2A23A" ${S}/><path d="M13.5 15h.1M18.5 15h.1" stroke="#1E2430" stroke-width="1.8" stroke-linecap="round"/><path d="M13.7 18c1.4 1.3 3.2 1.3 4.6 0" fill="none" ${S}/>`],
    hanabi: ['はなび', `<path d="M16 16V4M16 16V28M16 16H4M16 16H28" stroke="#D95D39" stroke-width="2.2" stroke-linecap="round"/><path d="M16 16L7.5 7.5M16 16l8.5 8.5M16 16l8.5-8.5M16 16l-8.5 8.5" stroke="#4A6FA5" stroke-width="2.2" stroke-linecap="round"/><path d="M16 16l-4.6-11M16 16l4.6 11M16 16l11-4.6M16 16L5 20.6M16 16l4.6-11M16 16l-4.6 11M16 16L5 11.4M16 16l11 4.6" stroke="#F2A23A" stroke-width="1.3" stroke-linecap="round"/><circle cx="16" cy="16" r="2.8" fill="#F2C94C" ${S}/>`],
    uchiwa: ['うちわ', `<path d="M16 3c7 0 11 4 11 9.5S22.5 22 16 22 5 18 5 12.5 9 3 16 3z" fill="#DCEEF5" ${S}/><path d="M10 9c2-1.5 3.5 1 5.5 0M15 14c2-1.5 3.5 1 5.5 0" fill="none" stroke="#4A6FA5" stroke-width="1.8" stroke-linecap="round"/><path d="M14.7 22h2.6v8h-2.6z" fill="#D9A86B" ${S}/>`],
    kingyo: ['きんぎょ', `<path d="M21 16c3-5 6-6 8.5-5-1 2-1 3-1 5s0 3 1 5c-2.5 1-5.5 0-8.5-5z" fill="#F2803A" ${S}/><path d="M3 16c3-6 8-8 13-7 4 1 6 4 6 7s-2 6-6 7c-5 1-10-1-13-7z" fill="#E0483A" ${S}/><path d="M12 9c1-3 4-4.5 7-4-.5 2.5-1.5 4-3 5M13 23c1 2.5 3 3.5 5.5 3-.3-2-1-3-2.5-4" fill="#F2803A" ${S}/><circle cx="8.5" cy="14.7" r="1.3" fill="#1E2430"/><path d="M13 12.5c1.5 2 1.5 5 0 7" fill="none" ${S}/>`],
    // 9月〜12月
    tsuki: ['つき', `<circle cx="16" cy="16" r="12" fill="#F7E08A" ${S}/><path d="M11 12.5h.1M19 20.5h.1M21 11h.1" stroke="#D9B84A" stroke-width="3.4" stroke-linecap="round"/>`],
    dango: ['だんご', `<path d="M16 27V31" stroke="#B5814A" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="6.5" r="4.7" fill="#F6B9C6" ${S}/><circle cx="16" cy="15" r="4.7" fill="#fff" ${S}/><circle cx="16" cy="23.5" r="4.7" fill="#A9CF8A" ${S}/>`],
    tonbo: ['とんぼ', `<path d="M16 12C10 6 4 6 2.5 8.5 4 12.5 11 13.5 16 12zM16 12c6-6 12-6 13.5-3.5C28 12.5 21 13.5 16 12zM16 13.5c-5 1-10.5 3.5-11 6.5 4 1.5 9-2 11-6.5zM16 13.5c5 1 10.5 3.5 11 6.5-4 1.5-9-2-11-6.5z" fill="#DCEEF5" ${S}/><path d="M16 11v18.5" stroke="#D95D39" stroke-width="3" stroke-linecap="round"/><circle cx="13.8" cy="7.5" r="2.6" fill="#D95D39" ${S}/><circle cx="18.2" cy="7.5" r="2.6" fill="#D95D39" ${S}/>`],
    susuki: ['すすき', `<path d="M15 30C16 20 15 14 10 7M17 30c0-9 2-15 6-20" fill="none" stroke="#8FA05A" stroke-width="1.8" stroke-linecap="round"/><path d="M10.5 12C4 11 3 7 4 3c5 1 8 4 6.5 9zM22 14c6 0 8-4 7.5-8-5 0-8.5 3-7.5 8z" fill="#E8D9B0" ${S}/><path d="M15.7 24c-3-4-6-5-9-5" fill="none" stroke="#8FA05A" stroke-width="1.8" stroke-linecap="round"/>`],
    donguri: ['どんぐり', `<path d="M8 13h16c1 8-3 14.5-8 16.5C11 27.5 7 21 8 13z" fill="#C98A45" ${S}/><path d="M6.5 13c0-5 4-7.5 9.5-7.5s9.5 2.5 9.5 7.5c-4 1.5-15 1.5-19 0z" fill="#8A5A2B" ${S}/><path d="M16 5.5V2.5" ${S}/><path d="M12 18c0 2.5.8 5 2 7" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>`],
    kuri: ['くり', `<path d="M16 4c3 4 12 7.5 12 15 0 5-5 8.5-12 8.5S4 24 4 19C4 11.5 13 8 16 4z" fill="#8A4B2B" ${S}/><path d="M4.5 21.5c5 2.5 18 2.5 23 0-1 4-5.5 6-11.5 6s-10.5-2-11.5-6z" fill="#D9B98A" ${S}/><path d="M10 15c1-2 2.5-3.3 4-4" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>`],
    kinoko: ['きのこ', `<path d="M12 16h8c-.5 4 2 7 1.5 11-3 2-8 2-11 0-.5-4 2-7 1.5-11z" fill="#FBF1DA" ${S}/><path d="M3.5 16C4 8 9 3.5 16 3.5S28 8 28.5 16c-5 2.5-20 2.5-25 0z" fill="#D95D39" ${S}/><circle cx="11" cy="10" r="2" fill="#fff"/><circle cx="18.5" cy="7.8" r="1.8" fill="#fff"/><circle cx="22.5" cy="13" r="2" fill="#fff"/><circle cx="15.5" cy="14" r="1.5" fill="#fff"/>`],
    budou: ['ぶどう', `<path d="M16 8V3.5M16 5c3-2 6-2 8 0" fill="none" ${S}/><g fill="#7A5C8F" ${S}><circle cx="8.5" cy="11" r="3.7"/><circle cx="16" cy="11" r="3.7"/><circle cx="23.5" cy="11" r="3.7"/><circle cx="12.2" cy="17" r="3.7"/><circle cx="19.8" cy="17" r="3.7"/><circle cx="16" cy="23" r="3.7"/></g>`],
    kaki: ['かき', `<path d="M16 9c7-1.5 12 2 12 9s-5 10.5-12 10.5S4 25 4 18 9 7.5 16 9z" fill="#F2803A" ${S}/><path d="M16 9.5c-3 2.5-6 2-7.5.5 1-2.5 3.5-3.5 6-2.5-.5-1.5 0-3 1.5-4 1.5 1 2 2.5 1.5 4 2.5-1 5 0 6 2.5-1.5 1.5-4.5 2-7.5-.5z" fill="#3B8A72" ${S}/>`],
    kabocha: ['かぼちゃ', `<path d="M16 9c-6-3-13 1-13 9.5S9 29 16 27.5C23 29 29 27 29 18.5S22 6 16 9z" fill="#F2A23A" ${S}/><path d="M16 9c-4 4-4 14 0 18.5C20 23 20 13 16 9zM9.5 8.5c-3 5-3 13.5 0 19M22.5 8.5c3 5 3 13.5 0 19" fill="none" ${S}/><path d="M15 9c0-2.5-1-3.5-2.5-4.5l2.5-1c1.5 1.5 2 3 2 5.5z" fill="#3B8A72" ${S}/>`],
    hata: ['はた', `<path d="M7 3v27" stroke="#B5814A" stroke-width="2.4" stroke-linecap="round"/><path d="M8 5h20l-4.5 6L28 17H8z" fill="#D95D39" ${S}/>`],
    momiji: ['もみじ', `<path d="M16 3l2.5 7 5-3.5-1.5 6 7 .5-5.5 4.5 3.5 4.5-6.5-.5L16 25l-4.5-3.5-6.5.5 3.5-4.5L3 13l7-.5-1.5-6 5 3.5z" fill="#D9482F" ${S}/><path d="M16 12v18M16 20l-5-4.5M16 20l5-4.5" fill="none" ${S}/>`],
    ichou: ['いちょう', `<path d="M16 21C8 21 3 17 3 10.5 6 6 11 4.5 15 5l1 6 1-6c4-.5 9 1 12 5.5C29 17 24 21 16 21z" fill="#F2C94C" ${S}/><path d="M16 21v8.5M16 21L9 10M16 21l7-11" fill="none" ${S}/>`],
    imo: ['さつまいも', `<path d="M3 12c4-5 11-6 18-3 5 2 7 6 8.5 12-5 2.5-13 4-19 1.5C5.5 20.5 2.5 17 3 12z" fill="#9A4B6E" ${S}/><path d="M9 13.5h.1M14 17h.1M19 14h.1M23 19h.1M12 11.5h1.5M17 20h1.5" stroke="#F0D9B0" stroke-width="1.5" stroke-linecap="round"/>`],
    densha: ['でんしゃ', `<path d="M6 7c0-2 1.5-3 4-3h12c2.5 0 4 1 4 3v17H6z" fill="#4A9A84" ${S}/><path d="M8.5 8h15v7h-15z" fill="#DCEEF5" ${S}/><path d="M16 8v7" ${S}/><circle cx="10.5" cy="19.5" r="1.7" fill="#F2C94C" ${S}/><circle cx="21.5" cy="19.5" r="1.7" fill="#F2C94C" ${S}/><path d="M9 24l-3 5M23 24l3 5M7.5 27h17" ${S}/>`],
    torakku: ['トラック', `<path d="M2 8h17v14H2z" fill="#F2C94C" ${S}/><path d="M19 12h6l4.5 5v5H19z" fill="#D95D39" ${S}/><path d="M21.5 14h3l2.5 3h-5.5z" fill="#DCEEF5" ${S}/><circle cx="8" cy="23.5" r="3.4" fill="#fff" ${S}/><circle cx="23.5" cy="23.5" r="3.4" fill="#fff" ${S}/>`],
    shoubou: ['しょうぼうしゃ', `<path d="M2 13h17v10H2z" fill="#E0483A" ${S}/><path d="M19 9h6l4.5 6v8H19z" fill="#E0483A" ${S}/><path d="M21.5 11.5h3l2.5 3.5h-5.5z" fill="#DCEEF5" ${S}/><path d="M2 10h15M2 7h15M4.5 7v3M8.5 7v3M12.5 7v3M16.5 7v3" ${S}/><path d="M20 9V6.5h3V9" fill="#4A6FA5" ${S}/><path d="M2 18h17" stroke="#fff" stroke-width="2"/><circle cx="8" cy="24" r="3.2" fill="#fff" ${S}/><circle cx="23.5" cy="24" r="3.2" fill="#fff" ${S}/>`],
    yuzu: ['ゆず', `<path d="M16 8c7-1 12 3.5 12 10s-5 10.5-12 10.5S4 24.5 4 18 9 7 16 8z" fill="#F2D24C" ${S}/><path d="M16 8V5" ${S}/><path d="M16 6c3-3 7-3.5 9.5-2-2 3-6 4-9.5 2z" fill="#3B8A72" ${S}/><path d="M10 17h.1M14 22h.1M19 15h.1M22 21h.1M12 24h.1" stroke="#C99A1E" stroke-width="1.7" stroke-linecap="round"/>`],
    hagaki: ['はがき', `<path d="M7 3.5h18v25H7z" fill="#fff" ${S}/><path d="M9.5 6h4v5h-4z" fill="#D95D39" ${S}/><path d="M16.5 8.5h6" stroke="#D95D39" stroke-width="1.4"/><path d="M13 14.5v9M17 14.5v9M21 14.5v6" ${S}/>`],
    houki: ['ほうき', `<path d="M25 3L15.5 16" stroke="#B5814A" stroke-width="2.8" stroke-linecap="round"/><path d="M12.5 13.5l6 4.5-5 11c-4-.5-8-3-9.5-6.5z" fill="#F2C94C" ${S}/><path d="M11.5 16.5l6 4M10 26l4-8M7.5 24l4.5-7.5" fill="none" ${S}/>`],
    // どうぶつ
    saru: ['さる', `<circle cx="5.5" cy="17" r="3.5" fill="#E8B98A" ${S}/><circle cx="26.5" cy="17" r="3.5" fill="#E8B98A" ${S}/><circle cx="16" cy="16" r="10.5" fill="#9A6A3C" ${S}/><path d="M16 12c-1.5-2.5-7-2-7 2.5 0 2 1 3 1.5 4.5 1 3.5 3 5 5.5 5s4.5-1.5 5.5-5c.5-1.5 1.5-2.5 1.5-4.5 0-4.5-5.5-5-7-2.5z" fill="#F0D0A8" ${S}/><circle cx="12.7" cy="15" r="1.3" fill="#1E2430"/><circle cx="19.3" cy="15" r="1.3" fill="#1E2430"/><path d="M13 20c1.8 1.6 4.2 1.6 6 0" fill="none" ${S}/>`],
    zou: ['ぞう', `<path d="M9 9C3 7 1.5 12 2.5 17s5 6.5 7.5 3.5zM23 9c6-2 7.5 3 6.5 8s-5 6.5-7.5 3.5z" fill="#9FB6C8" ${S}/><path d="M16 4.5c-5.5 0-8.5 4-8.5 9.5 0 4 1.5 7.5 5 8.5l.5 6.5c.2 1.5 6 1.5 6 0l.5-6.5c3.5-1 5-4.5 5-8.5 0-5.5-3-9.5-8.5-9.5z" fill="#B9CBD9" ${S}/><circle cx="12" cy="13" r="1.3" fill="#1E2430"/><circle cx="20" cy="13" r="1.3" fill="#1E2430"/><path d="M13.5 22c1.5.7 3.5.7 5 0M13.5 25.5c1.5.7 3.5.7 5 0" fill="none" ${S}/>`],
    kitsune: ['きつね', `<path d="M6 15L5 3.5l8 6zM26 15l1-11.5-8 6z" fill="#E08A3A" ${S}/><path d="M16 8.5c-7 0-11.5 4-11.5 9.5C8 24 12 28 16 28.5c4-.5 8-4.5 11.5-10.5C27.5 12.5 23 8.5 16 8.5z" fill="#E08A3A" ${S}/><path d="M4.5 18c4-1.5 8 0 11.5 10.5C19.5 18 23.5 16.5 27.5 18 24 24 20 28 16 28.5 12 28 8 24 4.5 18z" fill="#fff" ${S}/><circle cx="11.5" cy="16" r="1.3" fill="#1E2430"/><circle cx="20.5" cy="16" r="1.3" fill="#1E2430"/><circle cx="16" cy="26.5" r="1.7" fill="#1E2430"/>`],
    tanuki: ['たぬき', `<circle cx="7.5" cy="7.5" r="3.7" fill="#8A6A4A" ${S}/><circle cx="24.5" cy="7.5" r="3.7" fill="#8A6A4A" ${S}/><path d="M16 5.5C8.5 5.5 5 10.5 5 17s4.5 11 11 11 11-4.5 11-11S23.5 5.5 16 5.5z" fill="#B58F68" ${S}/><path d="M14.5 15c-2-3-8-2.5-8.5 1.5-.3 3 3.5 4.5 6 3.5zM17.5 15c2-3 8-2.5 8.5 1.5.3 3-3.5 4.5-6 3.5z" fill="#5E4630" ${S}/><circle cx="11" cy="16" r="1.4" fill="#fff"/><circle cx="21" cy="16" r="1.4" fill="#fff"/><ellipse cx="16" cy="21.5" rx="4" ry="3.3" fill="#F0D9B0" ${S}/><ellipse cx="16" cy="20.3" rx="1.6" ry="1.1" fill="#1E2430"/>`],
    panda: ['パンダ', `<circle cx="7.5" cy="7.5" r="4" fill="#2B2F3A" ${S}/><circle cx="24.5" cy="7.5" r="4" fill="#2B2F3A" ${S}/><circle cx="16" cy="17.5" r="11" fill="#fff" ${S}/><ellipse cx="11.3" cy="16" rx="2.9" ry="3.7" fill="#2B2F3A" transform="rotate(25 11.3 16)"/><ellipse cx="20.7" cy="16" rx="2.9" ry="3.7" fill="#2B2F3A" transform="rotate(-25 20.7 16)"/><circle cx="11.7" cy="15.7" r="1.1" fill="#fff"/><circle cx="20.3" cy="15.7" r="1.1" fill="#fff"/><ellipse cx="16" cy="20.5" rx="1.7" ry="1.2" fill="#1E2430"/><path d="M16 21.7v1.2c-.8 1-1.8 1-2.5.6M16 22.9c.8 1 1.8 1 2.5.6" fill="none" ${S}/>`],
    hiyoko: ['ひよこ', `<path d="M16 5c-6 0-9.5 4-9.5 9 0 2-3 3-3 7 0 5 5 8 12.5 8s12.5-3 12.5-8c0-4-3-5-3-7 0-5-3.5-9-9.5-9z" fill="#F7D94C" ${S}/><circle cx="12.5" cy="13" r="1.3" fill="#1E2430"/><circle cx="19.5" cy="13" r="1.3" fill="#1E2430"/><path d="M13.8 15.5h4.4L16 18.3z" fill="#F2803A" ${S}/><path d="M7 21c1.5 2 3.5 2.5 5 1.5M25 21c-1.5 2-3.5 2.5-5 1.5" fill="none" ${S}/>`],
    risu: ['りす', `<path d="M20 27c8 1 11-5 9.5-12C28 8 22 7 20 11c3 0 4 3 2 6-1.5 3-3 6-2 10z" fill="#C98A45" ${S}/><path d="M6 9.5L6.5 4 11 7zM16.5 7.5L19 3l1.5 5.5z" fill="#B5733A" ${S}/><path d="M13 6.5c-5 0-9 3-9 7.5 0 3 2 5 4 6-1.5 4-1 7 1.5 8.5H19c3-3 3-7 1-10 1-1.5 2-3 2-5 0-4.5-4-7-9-7z" fill="#C98A45" ${S}/><circle cx="9.5" cy="13" r="1.3" fill="#1E2430"/><circle cx="16.5" cy="13" r="1.3" fill="#1E2430"/><path d="M12 16h2l-1 1.2z" fill="#1E2430" ${S}/><path d="M10 28c-1-4 0-7 3-8 3 1 4 4 3 8z" fill="#FBF1DA" ${S}/>`],
    // かたち
    maru: ['まる', `<circle cx="16" cy="16" r="11.5" fill="#8FC3DD" ${S}/>`],
    sankaku: ['さんかく', `<path d="M16 4.5L29 27H3z" fill="#F6C28B" ${S}/>`],
    shikaku: ['ましかく', `<path d="M5 5h22v22H5z" fill="#A9CF8A" ${S}/>`],
    nagashikaku: ['ながしかく', `<path d="M2.5 9h27v14h-27z" fill="#F6B9C6" ${S}/>`],
    hako: ['はこの かたち', `<path d="M4 12h17v15H4z" fill="#F0D9B0" ${S}/><path d="M4 12l6-6h17l-6 6z" fill="#FBF1DA" ${S}/><path d="M21 12l6-6v15l-6 6z" fill="#D9B98A" ${S}/>`],
    tsutsu: ['つつの かたち', `<path d="M7 8v17c0 2.5 4 4 9 4s9-1.5 9-4V8z" fill="#8FC3DD" ${S}/><ellipse cx="16" cy="8" rx="9" ry="4" fill="#DCEEF5" ${S}/>`],
    tama: ['ボールの かたち', `<circle cx="16" cy="16" r="12" fill="#F2A23A" ${S}/><path d="M9 11c1.2-2.5 3-4 5.5-4.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`],
    // しょくじ・みじたく・のりもの
    gohan: ['ごはん', `<path d="M4 15h24c0 6-3.5 11-8 12.5v1.5h-8v-1.5C7.5 26 4 21 4 15z" fill="#4A6FA5" ${S}/><path d="M5 15c-.5-3 2-4 3-4.5C9 7 12 6 14 6.5c2-2 6-1.5 7 .5 3 0 4.5 2 4 4 1.5.8 2 2.5 2 4z" fill="#fff" ${S}/><path d="M8 20c5 1.5 11 1.5 16 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`],
    owan: ['おみそしる', `<path d="M4 14h24c0 7-3.5 11.5-8 13v2h-8v-2C7.5 25.5 4 21 4 14z" fill="#8A3B2B" ${S}/><ellipse cx="16" cy="14" rx="12" ry="3.6" fill="#D9A55B" ${S}/><path d="M12 13.5h.1M18 14.8h.1M21 13h.1" stroke="#3B8A72" stroke-width="2.2" stroke-linecap="round"/><path d="M12 8c-1.5-1.5 1.5-2.5 0-4.5M19 8c-1.5-1.5 1.5-2.5 0-4.5" fill="none" ${S}/>`],
    hashi: ['おはし', `<path d="M6 27L22.5 4M11 29L26.5 7.5" stroke="#1E2430" stroke-width="4" stroke-linecap="round"/><path d="M6 27L22.5 4M11 29L26.5 7.5" stroke="#D95D39" stroke-width="2" stroke-linecap="round"/>`],
    supun: ['スプーン', `<path d="M15 15L6 27.5" stroke="#1E2430" stroke-width="4.6" stroke-linecap="round"/><path d="M15 15L6 27.5" stroke="#DCEEF5" stroke-width="2" stroke-linecap="round"/><ellipse cx="20" cy="9.5" rx="5.2" ry="7" transform="rotate(38 20 9.5)" fill="#DCEEF5" ${S}/>`],
    sekken: ['せっけん', `<rect x="4" y="15" width="24" height="12" rx="5" fill="#F6B9C6" ${S}/><path d="M9 19.5h14" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="9" r="3" fill="#DCEEF5" ${S}/><circle cx="18" cy="6.5" r="2.2" fill="#DCEEF5" ${S}/><circle cx="22.5" cy="10.5" r="2.6" fill="#DCEEF5" ${S}/>`],
    haburashi: ['はブラシ', `<path d="M4 25L22 9" stroke="#1E2430" stroke-width="5" stroke-linecap="round"/><path d="M4 25L22 9" stroke="#6DB56D" stroke-width="2.6" stroke-linecap="round"/><path d="M18 5.5l6.5 7 3.5-3-6.5-7z" fill="#fff" ${S}/><path d="M20 7.7l3-2.7M22.3 10l3-2.7" ${S}/>`],
    suito: ['すいとう', `<path d="M10 11h12v14.5c0 2-1 3-3 3h-6c-2 0-3-1-3-3z" fill="#4A6FA5" ${S}/><path d="M11 6h10v5H11z" fill="#DCEEF5" ${S}/><path d="M13.5 3h5v3h-5z" fill="#5B6675" ${S}/><path d="M10 13C5 12 5 22 10 22" fill="none" ${S}/><path d="M10 16.5h12v5H10z" fill="#F2C94C" ${S}/>`],
    hikoki: ['ひこうき', `<path d="M3 17c0-2 2-3 5-3h15c4 0 6.5 1.5 6.5 3.5S27 21 23 21H8c-3 0-5-1.5-5-4z" fill="#fff" ${S}/><path d="M5 14L3.5 7H7l4 7zM12 21l4-3h6l-7 9h-3.5z" fill="#4A6FA5" ${S}/><path d="M13 17h.1M17 17h.1M21 17h.1" stroke="#4A6FA5" stroke-width="2.2" stroke-linecap="round"/>`],
    jitensha: ['じてんしゃ', `<circle cx="8" cy="21.5" r="5.5" fill="#fff" ${S}/><circle cx="24" cy="21.5" r="5.5" fill="#fff" ${S}/><path d="M8 21.5l4.5-9h8l3.5 9M12.5 12.5l4 9H8M16.5 21.5l4-9" fill="none" stroke="#D95D39" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 9.5h4M20.5 12.5L19.5 8.5h4" fill="none" stroke="#1E2430" stroke-width="2.2" stroke-linecap="round"/>`],
    hitsuji: ['ひつじ', `<path d="M16 5c-2.5-2-6-1-6.5 1.5C6 6 4 9 5.5 11.5 3 13 3 17 5.5 18.5 5 22 8 24 10.5 23.5 12 26.5 20 26.5 21.5 23.5 24 24 27 22 26.5 18.5 29 17 29 13 26.5 11.5 28 9 26 6 22.5 6.5 22 4 18.5 3 16 5z" fill="#fff" ${S}/><path d="M10.5 14.5c-2.5-1-5-.5-6 1.5 2 1.5 4.5 1.5 6 0zM21.5 14.5c2.5-1 5-.5 6 1.5-2 1.5-4.5 1.5-6 0z" fill="#F0D9B0" ${S}/><path d="M10.5 13c0-3 2.5-4.5 5.5-4.5s5.5 1.5 5.5 4.5c0 6-2 10-5.5 10s-5.5-4-5.5-10z" fill="#F0D9B0" ${S}/><circle cx="13.7" cy="14.5" r="1.2" fill="#1E2430"/><circle cx="18.3" cy="14.5" r="1.2" fill="#1E2430"/><path d="M15 19h2l-1 1.2z" fill="#1E2430" ${S}/>`],
    kame: ['かめ', `<path d="M8 23.5l-1.5 4h4l1-3M20 24.5l1 3h4l-1.5-4" fill="#A9CF8A" ${S}/><path d="M23 18c2-4 6-4.5 7-1.5s-2 6-6 5.5z" fill="#A9CF8A" ${S}/><path d="M3.5 22c0-8 4.5-13 11-13s11 5 11 13c0 2.5-22 2.5-22 0z" fill="#3B8A72" ${S}/><path d="M10 13l4.5-4 4.5 4v5l-4.5 3.5L10 18zM10 18l-5 1.5M19 18l5.5 1.5" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M3.5 22c0-8 4.5-13 11-13s11 5 11 13c0 2.5-22 2.5-22 0z" fill="none" ${S}/><circle cx="27" cy="17" r="1" fill="#1E2430"/>`],
    ushi: ['うし', `<path d="M9 8C6 8 5 5.5 5.5 3.5 8 4 10 5 11 7.5zM23 8c3 0 4-2.5 3.5-4.5C24 4 22 5 21 7.5z" fill="#F0D9B0" ${S}/><path d="M7 12C4 10.5 2 12 2 14c2 2 4.5 1.5 6 0zM25 12c3-1.5 5 0 5 2-2 2-4.5 1.5-6 0z" fill="#fff" ${S}/><path d="M16 6.5C10 6.5 7.5 10 7.5 14s2 7 2 9 2.5 5.5 6.5 5.5 6.5-3.5 6.5-5.5 2-5 2-9-2.5-7.5-8.5-7.5z" fill="#fff" ${S}/><path d="M16 6.5c-5 0-8 2.5-8.5 7 2.5 2.5 6 1 7-2 .5-1.5.5-3.5 1.5-5z" fill="#2B2F3A"/><ellipse cx="16" cy="23.5" rx="6.3" ry="4.5" fill="#F6B9C6" ${S}/><circle cx="12" cy="15" r="1.3" fill="#1E2430" stroke="#fff" stroke-width=".6"/><circle cx="20" cy="15" r="1.3" fill="#1E2430"/><path d="M13.7 23.5h.1M18.3 23.5h.1" stroke="#1E2430" stroke-width="1.9" stroke-linecap="round"/>`],
    // さいころの め（なまえは どれも「さいころ」。数は、見て かぞえる）
    ...Object.fromEntries([[[16, 16]], [[10, 10], [22, 22]], [[10, 10], [16, 16], [22, 22]], [[10, 10], [22, 10], [10, 22], [22, 22]], [[10, 10], [22, 10], [16, 16], [10, 22], [22, 22]], [[10, 9.5], [22, 9.5], [10, 16], [22, 16], [10, 22.5], [22, 22.5]]].map((at, i) => ['sai' + (i + 1), ['さいころ',
      `<rect x="3.5" y="3.5" width="25" height="25" rx="5" fill="#fff" ${S}/>${at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${i ? 2.5 : 4}" fill="${i ? '#1E2430' : '#D95D39'}"/>`).join('')}`]]))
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
  // 文字だけに する（解答ガイドの こたえ・ラベル）。絵は なまえに なおす。さいころは めの 数も 書く。
  // 「{mikan}みかん」「{mikan} みかん」のように 絵の あとに なまえが ある ときは なまえを 1つに し、同じ 絵が ならぶ ときは「いちご×3」に まとめる。
  const plain = s => String(s == null ? '' : s).replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1')
    .replace(/((\{(\w+)(?::([ksl]))?\})\2*)([ 　]?)/g, (m, run, one, k, v, gap, at, all) => {
      if (!ICONS[k]) return m;
      const n = run.length / one.length, dice = /^sai(\d)$/.exec(k);
      if (n === 1 && !v && all.startsWith(ICONS[k][0], at + m.length)) return '';
      return (v === 'l' ? '大きい ' : v === 's' ? '小さい ' : '') + ICONS[k][0] + (dice ? 'の ' + dice[1] : '') + (v === 'k' ? 'の かげ' : '') + (n > 1 ? '×' + n : '') + gap;
    }).replace(/__/g, '（　）');
  const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
  const notes = b => typeof b.n === 'number' ? [] : arr(b.n);   // 答えに そえる 一言（copy の n は てんの 数なので、出さない）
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
  // じゅんばん（order）の ヒントに 合う ならびを ぜんぶ。facts = [[i, j]（i は j より 前）| ['next', i, j]（i の すぐ つぎが j）| ['not', i, r]（i は r ばんめでは ない）]。かえすのは それぞれの じゅんばん
  function solveOrder(b) {
    const n = b.items.length, out = [], ok = r => b.facts.every(f => f[0] === 'not' ? r[f[1]] !== f[2] : f[0] === 'next' ? r[f[2]] === r[f[1]] + 1 : r[f[0]] < r[f[1]]);
    (function go(r) { if (r.length === n) { if (ok(r)) out.push(r); return; } for (let v = 1; v <= n; v++) if (!r.includes(v)) go(r.concat(v)); })([]);
    return out;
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
  const line = (cls, n) => `<span class="ln ${cls || ''}"${need(n)}></span>`;
  // 書く ところの はばは、答えの 字の 数に 合わせる（紙の --cw = 1字の はば。年長さんほど 広い）。数字は 1字より せまく 数える
  const chars = list => Math.max(0, ...arr(list).map(a => [...plain(a).replace(/（.*?）|\s/g, '')].reduce((t, c) => t + (/\d/.test(c) ? .7 : 1), 0)));
  const need = n => n ? ` style="--n:${+n.toFixed(1)}"` : '';
  // 文を 書く 線の 数。1行に 17字（1年生が らくに 書ける 大きさ）として、解答例の 1つめの 文が 入る だけ 引く。lines が 多ければ そちら（ことばを 書く だけの ときは 1本で たりる）
  const wrLines = b => {
    const first = plain(arr(b.a)[0] || '').replace(/^(?:自由。?)?(?:（?(?:例|れい)[：:])?/, '').split('／')[0];
    return Math.max(b.lines || 1, b.labels || /OK/.test(first) || !/。/.test(first) ? 1 : Math.ceil(chars(first) / 17));
  };
  // もんだいの ヒント（clues）：わたしは だれ？、じゅんばん すいり など。紙でも 画面でも、問題の すぐ 下に 出す
  const cluesHTML = b => b.clues ? `<div class="hints num clues"><b>ヒント</b><ol>${b.clues.map(c => `<li>${rb(c)}</li>`).join('')}</ol></div>` : '';
  const option = html => `<span class="po"><i class="ck"></i><span>${html}</span></span>`;   // えらぶ 問題の 答え：左の □に ○を つける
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
  const gridHTML = (g, cls, mark) => `<table class="igrid ${cls || ''}${g.length > 4 ? ' rows5' : ''}"><tbody>${g.map((row, r) => '<tr>' + row.map((v, c) => `<td class="${mark ? mark(r, c) : ''}${v && !ICONS[v] ? ' w' + (plain(v).length === 1 ? ' w1' : '') : ''}">${v ? (ICONS[v] ? icon(v) : rb(v)) : ''}</td>`).join('') + '</tr>').join('')}</tbody></table>`;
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
      return `<g data-d="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="6" class="hit"/><circle cx="${p[0]}" cy="${p[1]}" r="1.400" class="d"/><text x="${(p[0] + dx / len * 5.600).toFixed(1)}" y="${(p[1] + dy / len * 5.600).toFixed(1)}">${(i + 1) * (b.step || 1)}</text></g>`;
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
  const paintRow = (r, on) => `<div class="paint${r.cells > 10 ? ' two' : ''}">${r.l ? `<b${/^\d+$/.test(r.l) ? ' class="num"' : ''}>${rb(r.l)}</b>` : ''}${r.a ? '<span class="pe">ひだり</span>' : ''}${Array.from({ length: r.cells }, (_, i) => `<i class="${on && on.includes(i) ? 'on' : ''}"></i>`).join('')}${r.a ? '<span class="pe">みぎ</span>' : ''}</div>`;
  const chainText = w => plain(String(w).replace(/\{[^}]+\}/g, ''));

  /* ---------- 2027年1月に ふやした 型の 部品 ---------- */
  // ことばづくり：わくに 入る 字は【】で かこむ（り【ん】ご）
  const spellText = it => [...it.w].map((c, i) => it.b.includes(i) ? `【${c}】` : c).join('').replace(/】【/g, '');
  // さくらんぼ：{n, a, b} … n を a と b に 分ける（書いて いない ものが あな）。{e: '9+4', s: [1, 3]} … 4を 1と 3に 分けて けいさんする（show = 見せて おく ほう）
  function bondParts(it) {
    if (!it.e) { const n = it.n != null ? it.n : it.a + it.b, a = it.a != null ? it.a : n - it.b; return { n, a, b: n - a }; }
    const [x, op, y] = tokens(it.e), at = it.at != null ? it.at : op === '-' ? 0 : 1;
    return { x: Number(x), op, y: Number(y), at, n: at ? Number(y) : Number(x), a: it.s[0], b: it.s[1], r: evalExpr(it.e) };
  }
  // あなに 入る 数（画面の わくの じゅん：上の 数、左、右、こたえ）
  const bondHoles = it => { const p = bondParts(it); return it.e ? [...[p.a, p.b].filter((_, i) => !(it.show || []).includes(i)), p.r] : [it.n == null ? p.n : null, it.a == null ? p.a : null, it.b == null ? p.b : null].filter(v => v != null); };
  function bondHTML(it) {
    const p = bondParts(it), ball = (v, hole, cls) => `<span class="bc${cls || ''}${hole ? ' bx' : ''}">${hole ? '' : v}</span>`, shown = i => it.e ? (it.show || []).includes(i) : it[i ? 'b' : 'a'] != null;
    const twig = '<svg viewBox="0 0 40 12" aria-hidden="true"><path d="M18 1L9 11M22 1L31 11" fill="none" stroke="#1E2430" stroke-width="1.2" stroke-linecap="round"/></svg>', pair = `<span class="bp">${ball(p.a, !shown(0))}${ball(p.b, !shown(1))}</span>`;
    if (!it.e) return `<div class="bond">${ball(p.n, it.n == null)}${twig}${pair}</div>`;
    const num = (v, split) => split ? `<span class="bk"><b>${v}</b>${twig}${pair}</span>` : `<b>${v}</b>`;
    return `<div class="bond be">${num(p.x, p.at === 0)}<b>${p.op === '-' ? '−' : '＋'}</b>${num(p.y, p.at === 1)}<b>＝</b>${ball('', true, ' sq')}</div>`;
  }
  // けいさんの しかた（たしざんは 10を つくる、ひきざんは 10から ひく）
  function bondWhy(it) {
    const p = bondParts(it), o = p.at ? p.x : p.y, split = `${p.n}を ${p.a}と ${p.b}に わける。`;
    if (p.op === '+') return p.at ? `${split}${o}に ${p.a}を たして ${o + p.a}、${o + p.a}と ${p.b}で ${p.r}。` : `${split}${o}に ${p.b}を たして ${o + p.b}、${o + p.b}と ${p.a}で ${p.r}。`;
    return p.at ? `${split}${p.x}から ${p.a}を ひいて ${p.x - p.a}、${p.b}を ひいて ${p.r}。` : `${split}${p.a}から ${o}を ひいて ${p.a - o}、${p.a - o}と ${p.b}で ${p.r}。`;
  }
  // ことばさがし：よこ（左 → 右）と たて（上 → 下）に、ことばが かくれて いる ばしょを ぜんぶ
  function searchHits(b, word) {
    const g = b.g.map(r => [...r]), w = [...word], out = [];
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const at = w.map((_, i) => [r + dr * i, c + dc * i]);
      if (at.every(([y, x], i) => g[y] && g[y][x] === w[i])) out.push(at);
    }
    return out;
  }
  // すうじの ぬりえ（おえかきロジック）。g = ぬる ますを # で、ぬらない ますを . で 書いた だん。すうじは g から 作る
  const nuriRuns = l => { const m = String(l).match(/#+/g); return m ? m.map(x => x.length) : [0]; };
  const nuriCol = (g, c) => g.map(r => r[c]).join('');
  const nuriCells = b => b.g.flatMap((row, r) => [...row].flatMap((c, x) => c === '#' ? [[r, x]] : []));
  function nuriCount(b, max = 2) {   // すうじに 合う ぬりかたの 数（max まで かぞえる）
    const R = b.g.length, C = b.g[0].length, key = l => nuriRuns(l).join(), cols = Array.from({ length: C }, (_, c) => nuriRuns(nuriCol(b.g, c)));
    const all = Array.from({ length: 2 ** C }, (_, i) => i.toString(2).padStart(C, '0').replace(/1/g, '#').replace(/0/g, '.')), rows = b.g.map(r => all.filter(l => key(l) === key(r)));
    const ok = (s, want, done) => { const have = nuriRuns(s), last = have.length - 1; if (done) return have.join() === want.join(); if (have[0] === 0) return true; return have.length <= want.length && have.every((n, i) => i < last || !s.endsWith('.') && i === last ? (i < last ? n === want[i] : n <= want[i]) : n === want[i]); };
    let n = 0; const pick = [];
    (function go(r) {
      if (n >= max) return;
      if (r === R) { n++; return; }
      for (const l of rows[r]) { pick.push(l); if (cols.every((w, c) => ok(pick.map(p => p[c]).join(''), w, r === R - 1))) go(r + 1); pick.pop(); }
    })(0);
    return n;
  }
  const nuriTable = (b, on) => `<table class="nuri${b.g[0].length > 8 ? ' ten' : b.g[0].length > 6 ? ' many' : ''}${b.g.some(r => nuriRuns(r).length > 2) ? ' h3' : ''}"><tbody><tr><th></th>${[...b.g[0]].map((_, c) => `<th class="ct">${nuriRuns(nuriCol(b.g, c)).map(n => `<b>${n}</b>`).join('')}</th>`).join('')}</tr>${b.g.map(row => `<tr><th class="cl">${nuriRuns(row).map(n => `<b>${n}</b>`).join('')}</th>${[...row].map(c => `<td class="${on && c === '#' ? 'on' : ''}"></td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const searchCells = b => [...new Set(b.words.flatMap(w => searchHits(b, w[0])[0] || []).map(String))].map(t => t.split(',').map(Number));
  // てんを むすんで おなじ かたちを かく。n = 1れつの てんの 数、paths = [[[よこ, たて], …], …]（0はじまり）。ながい 線は、てんと てんの あいだごとに 分けて くらべる
  const gcd = (x, y) => y ? gcd(y, x % y) : x;
  function unitLines(p, q) {
    const g = gcd(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])), at = i => [p[0] + (q[0] - p[0]) / g * i, p[1] + (q[1] - p[1]) / g * i].join(',');
    return Array.from({ length: g }, (_, i) => [at(i), at(i + 1)].sort().join(' '));
  }
  const copyLines = b => new Set(b.paths.flatMap(path => path.slice(1).flatMap((q, i) => unitLines(path[i], q))));
  // half（はんぶんを かいて しあげる）のときは、give = もう かいて ある ひだり はんぶん、paths = かく みぎ はんぶん
  const copySVG = (b, drawn) => { const w = (b.n - 1) * 20 + 16, h = ((b.m || b.n) - 1) * 20 + 16, lines = [...(b.half ? b.give : []), ...(drawn ? b.paths : [])]; return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${b.half ? 'まんなかで おった かみ' : drawn ? 'おてほんの かたち' : 'かく ところ'}">${b.half ? `<path class="fold" d="M${w / 2} 2V${h - 2}"/>` : ''}${lines.map(p => `<polyline points="${p.map(([x, y]) => `${x * 20 + 8},${y * 20 + 8}`).join(' ')}"/>`).join('')}${Array.from({ length: b.n * (b.m || b.n) }, (_, i) => `<circle cx="${i % b.n * 20 + 8}" cy="${Math.floor(i / b.n) * 20 + 8}" r="1.9"/>`).join('')}</svg>`; };
  // つみき。g = おくから てまえへ、ひだりから みぎへ ならべた 高さ。てまえほど ひくく して、かくれる つみきを 作らない
  function cubesSVG(g) {
    const A = 9, B = 5, H = 10, R = g.length, C = g[0].length, top = Math.max(...g.flat()); let out = '';
    const X = (r, c) => (c - r) * A + R * A + 1, Y = (r, c) => (c + r) * B + top * H + 1, pt = (x, y) => x + ' ' + y;
    g.forEach((row, r) => row.forEach((h, c) => { for (let z = 0; z < h; z++) {
      const x = X(r, c), y = Y(r, c) - z * H - H;
      out += `<path d="M${pt(x, y)}l${A} ${B}l${-A} ${B}l${-A} ${-B}z" fill="#FBF1DA"/><path d="M${pt(x - A, y + B)}l${A} ${B}v${H}l${-A} ${-B}z" fill="#F0CF9A"/><path d="M${pt(x + A, y + B)}l${-A} ${B}v${H}l${A} ${-B}z" fill="#D9A86B"/>`;
    } }));
    const w = (R + C) * A + 2, h = (R + C) * B + top * H + 2;
    return `<svg viewBox="0 0 ${w} ${h}" style="--w:${w}" role="img" aria-label="つみき"><g stroke="#1E2430" stroke-width="1" stroke-linejoin="round">${out}</g></svg>`;
  }
  const letterGrid = (b, on) => `<table class="letters"><tbody>${b.g.map((row, r) => '<tr>' + [...row].map((c, x) => `<td class="${on && on.has(r + ',' + x) ? 'on' : ''}">${esc(c)}</td>`).join('') + '</tr>').join('')}</tbody></table>`;

  // ビンゴで そろう れつ。w = [上, 左, 左上から 右下, 右上から 左下] の 書きかた（ガイドは 漢字、画面は かな）
  function bingoLines(b, w) {
    const hit = b.g.map(r => r.map(e => evalExpr(e) === b.target)), n = b.g.length, lines = [];
    for (let i = 0; i < n; i++) { if (hit[i].every(Boolean)) lines.push(`${w[0]}から ${i + 1}ばんめの よこの れつ`); if (hit.every(r => r[i])) lines.push(`${w[1]}から ${i + 1}ばんめの たての れつ`); }
    if (hit.every((r, i) => r[i])) lines.push(`${w[2]}への ななめ`);
    if (hit.every((r, i) => r[n - 1 - i])) lines.push(`${w[3]}への ななめ`);
    return lines;
  }

  // 絵だけを いくつも ならべた こたえは「たまご×3・りんご×2」、絵と なまえを ならべた ものは なまえだけを 書く
  const countIcons = o => { const k = /^(\{\w+\}){2,}$/.test(o) ? o.match(/\w+/g) : []; return k.length ? [...new Set(k)].map(x => `${ICONS[x][0]}×${k.filter(y => y === x).length}`).join('・') : plain(String(o).replace(/^(\{\w+\}\s*)+(?=[^\s{])/, '')); };

  /* ---------- 問題ブロック: html(b) と answer(b) ---------- */
  const K = {
    text: { html: b => `<p class="tx">${rb(b.s)}</p>` },
    hints: { html: b => `<div class="hints"><b>${rb(b.title || 'ヒント')}</b><ul>${b.items.map(i => `<li>${rb(i)}</li>`).join('')}</ul></div>` },
    memo: { html: b => `<div class="memo"><b>${rb(b.title)}</b><ul>${b.items.map(i => `<li>${rb(i)}</li>`).join('')}</ul></div>` },
    calc: {
      html: b => (b.rows || [b]).map(r => `<div class="calc">${r.l ? `<span class="rl">${rb(r.l)}</span>` : ''}<span class="lab">しき</span>${line('grow')}<span class="lab">${r.uw ? 'こたえ・たんい' : 'こたえ'}</span>${line(r.uw ? 'mid' : 'short', r.uw ? chars(evalExpr(r.e) + r.uw) : 0)}${unit(r)}</div>`).join(''),
      answer: b => (b.rows || [b]).map(r => `${r.l ? plain(r.l) + '：' : ''}${fmtExpr(r.e)} ＝ ${evalExpr(r.e)}　答え：${amountText(evalExpr(r.e), r)}${r.alt ? `（${fmtExpr(r.alt)} ＝ ${evalExpr(r.alt)} でも OK）` : ''}`)
    },
    ans: {
      html: b => `<div class="ansrow ${b.stack ? 'stack' : ''} ${b.sep ? 'sepd' : ''}">${(b.rows || [b]).map(r => `<span class="ai">${r.l ? `<span class="lab${(b.rows || [b]).every(x => /^([○△□]|[あ-ん]|[①-⑳]|\d{1,2})$/.test(x.l)) ? ' sym' : ''}">${rb(r.l)}</span>` : ''}${line(r.w || (b.rows && !b.stack ? 'short' : 'mid'), chars((b.rows || [b]).map(x => x.a)))}${unit(r)}</span>`).join(b.sep ? `<span class="sep">${rb(b.sep)}</span>` : '')}</div>`,
      answer: b => [(b.rows || [b]).map(r => `${r.l ? plain(r.l).replace(/[→：]\s*$/, '') + '：' : ''}${amountText(r.a, r)}`).join(b.sep ? ' ' + plain(b.sep) + ' ' : b.stack ? '／' : '、')]
    },
    write: {
      html: b => `<div class="wr">${b.pre ? `<p class="fixed">${rb(b.pre)}</p>` : ''}${Array.from({ length: wrLines(b) }, (_, i) => `<div class="wl${i >= (b.lines || 1) ? ' more' : ''}">${b.labels && b.labels[i] ? `<span class="lab">${rb(b.labels[i])}</span>` : ''}</div>`).join('')}${b.post ? `<p class="fixed">${rb(b.post)}</p>` : ''}</div>`,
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
      html: b => `<div class="pick${b.stack ? ' stack' : ''}">${b.opts.map(o => option(rb(o))).join('')}</div>`,
      answer: b => [b.a == null ? 'どれを えらんでも OK' : arr(b.a).map(i => countIcons(b.opts[i])).join('、')]
    },
    match: {
      html: b => `<div class="match ${b.narrow ? 'narrow' : b.fit ? 'fit' : ''}">${b.l.map((x, i) => `<div class="mrow"><span class="mi">${rb(x)}</span><span class="dot"></span><span class="gap"></span><span class="dot"></span><span class="mi">${rb(b.r[i])}</span></div>`).join('')}</div>`,
      answer: b => b.l.map((x, i) => `${plain(x)} — ${plain(b.r[b.a[i]])}`)
    },
    table: {
      html: b => tableHTML(b.head, b.rows, b.cls),
      answer: b => b.rows.filter(r => r.some(c => c && typeof c === 'object')).map(r => (typeof r[0] === 'string' ? plain(r[0]) + '：' : '') +
        r.map((c, i) => c && typeof c === 'object' ? (b.head && b.head[i] && typeof r[0] === 'string' ? plain(b.head[i]) + (/^\d+$/.test(b.head[i]) ? ' → ' : ' ') : '') + plain(c.a) + plain(c.u || '') : null).filter(Boolean).join('／'))
    },
    pattern: {
      html: b => `<table class="pat ${b.noidx ? 'num' : ''}"><tbody>${b.noidx ? '' : `<tr>${b.seq.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr>`}<tr>${b.seq.map((v, i) => `<td>${b.free || (b.blanks || []).includes(i) ? '' : rb(v)}</td>`).join('')}</tr></tbody></table>`,
      answer: b => b.free ? arr(b.a).map(plain) : [b.noidx ? b.seq.map((v, i) => b.blanks.includes(i) ? `【${v}】` : v).join('、') : b.blanks.map(i => `${i + 1}ばんめ：${plain(b.seq[i])}`).join('、')].concat(arr(b.note).map(plain))
    },
    fill: {
      html: b => `${b.bank ? `<div class="bank">${b.bank.map(rb).join('<i>・</i>')}</div>` : ''}<ol class="fill${b.syms ? ' syms' : ''}"${need(chars(b.items.flatMap(i => plain(i[1]).split(/[・、／]/))))}>${b.items.map((i, n) => `<li>${b.items.length > 1 ? `<span class="cn">${CIRC[n]}</span>` : ''}${rb(i[0])}</li>`).join('')}</ol>`,
      answer: b => [b.items.map((i, n) => (b.items.length > 1 ? CIRC[n] + ' ' : '') + plain(i[1])).join('　')]
    },
    sort: {
      html: b => `<div class="bank cards">${b.bank.map(x => `<span>${rb(x)}</span>`).join('')}</div><table class="tb sortt" style="--rows:${Math.ceil(chars(b.groups.map(g => g[1].map(plain).join('、'))) / 10.5)}"><tbody>${b.groups.map(g => `<tr><th>${rb(g[0])}</th><td></td></tr>`).join('')}</tbody></table>`,
      answer: b => b.groups.map(g => `${plain(g[0])}：${g[1].map(plain).join('・')}`)
    },
    logic: {
      html: b => `<div class="hints num"><b>ヒント</b><ol>${logicHints(b).map(h => `<li>${rb(h)}</li>`).join('')}</ol></div>${
        b.table ? `<p class="tx sm">わかった ところから、ひょうに「○」と「×」を かいて せいり しよう。</p>` + tableHTML([''].concat(b.what), b.who.map(w => [w].concat(b.what.map(() => ({})))), 'grid') : ''}
        <div class="ansrow names">${b.who.map(w => `<span class="ai"><span class="lab">${rb(w)}</span>${line('mid', chars(b.what))}</span>`).join('')}</div>`,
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
    // えの グラフ。on = ぬった ますの 数（画面で、できた グラフを 見せる ときだけ）
    picto: {
      cards: b => `<div class="bank cards">${b.cards.map(x => `<span>${rb(x)}</span>`).join('')}</div>`,
      graph: (b, on) => `<table class="picto"><tbody>${Array.from({ length: b.max }, (_, i) => `<tr><th>${b.max - i}</th>${b.cols.map((_, c) => on && on[c] >= b.max - i ? '<td class="on"></td>' : '<td></td>').join('')}</tr>`).join('')}<tr><th></th>${b.cols.map(c => `<th class="cl">${rb(c)}</th>`).join('')}</tr></tbody></table>`,
      html: b => K.picto.cards(b) + K.picto.graph(b),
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
      // 紙では 3つずつ ならべる。4つの ときと、「10じ45ふん」の ように 答えが 長い ときは 2つずつに して、書く ところを 長く とる
      html: b => `<div class="clocks${b.items.length % 3 || b.items.length > 3 && b.items.some(t => t[1] % 30) ? ' c2' : ''}">${b.items.map((t, i) => `<figure>${clockSVG(t[0], t[1])}<figcaption><b class="cno">${CIRC[i]}</b><i></i>${b.hours ? 'じ' : ''}</figcaption></figure>`).join('')}</div>`,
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
      html: b => `<div class="draw ${b.face ? 'face' : ''}" style="height:calc(${b.h || 50}mm + var(--dh, 0mm))">${b.face ? '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><ellipse cx="50" cy="52" rx="40" ry="45" fill="none" stroke="#1E2430" stroke-width="1.2"/><path d="M12 40c-6-2-8 14 0 16M88 40c6-2 8 14 0 16" fill="none" stroke="#1E2430" stroke-width="1.2"/></svg>' : ''}</div>`,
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
      html: b => `<div class="walk">${K.walk.fig(b)}<div class="pick">${walkOpts(b).map(k => option(icon(k))).join('')}</div></div></div>`,
      answer: b => { const e = walkEnd(b); return [cellName(b.g[e[0]][e[1]]) + ' に つく']; },
      extra: b => { const path = walkPath(b).map(p => p.join(',')); return gridHTML(b.g, 'wg', (r, c) => (r === b.start[0] && c === b.start[1] ? 'st ' : '') + (path.includes(r + ',' + c) ? 'on' : '')); }
    },
    // まるに いろを ぬる。cells = まるの数、a = [左から なんばんめ（0はじまり）] か、count = ぬる数（どこでも よい）。rows で 何行でも
    paint: {
      html: b => (b.rows || [b]).map(r => paintRow(r, null)).join(''),
      answer: b => (b.rows || [b]).map(r => (r.l ? plain(r.l) + '：' : '') + (r.a ? `左から ${r.a.map(i => i + 1).join('・')}ばんめを ぬる` : `${r.count}こ ぬる${r.count < r.cells ? '（どこを ぬっても OK）' : ''}`)),
      extra: b => (b.rows || [b]).map(r => paintRow(r, r.a || Array.from({ length: r.count }, (_, i) => i))).join('')
    },
    // なぞる。chars / items = [{w, icon, y}]（うすい字と あいた ます。y = 漢字の 読みを 1文字ずつ）、lines = [{from, to, type}]（せん）
    trace: {
      html: b => b.lines ? `<div class="tlines">${b.lines.map(traceLine).join('')}</div>`
        : `<div class="trace">${(b.items || [...b.chars].map(c => ({ w: c }))).map(it => `<div class="trow${it.y ? ' yo' : ''}">${it.icon ? icon(it.icon) : (b.items || []).some(x => x.icon) ? '<span class="ic"></span>' : ''}${[...it.w].map((c, i) => `<span class="tc g">${it.y ? `<i>${esc(it.y[i])}</i>` : ''}${esc(c)}</span>`).join('')}${Array.from({ length: (b.boxes == null ? 2 : b.boxes) * [...it.w].length }, () => '<span class="tc"></span>').join('')}</div>`).join('')}</div>`,
      answer: b => [b.lines ? 'せんから 大きく はみ出さずに、さいごまで なぞれて いれば OK' : 'なぞった あと、あいた ますに 自分でも 書けて いれば OK（形が 少し ちがっても だいじょうぶ）']
    },
    // てんつなぎ。pts = [[x, y]]（0〜100）、name = できる 形、step = いくつとびで つなぐか（2なら 2・4・6…）
    dots: {
      html: b => dotsSVG(b, false),
      answer: b => [`${b.step ? `${b.step}から ${b.pts.length * b.step}まで ${b.step}とびで` : `1から ${b.pts.length}まで じゅんに`} つなぐと、「${plain(b.name)}」が できる`],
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
      html: b => `${amidaFig(b)}<div class="amans${b.bottom.some(x => !/^\{\w+\}$/.test(x)) ? ' tx' : b.top.length > 4 ? ' many' : ''}">${b.top.map(x => `<span>${rb(x)}<em>→</em><i class="abox"></i></span>`).join('')}</div>`,
      answer: b => { const m = amidaMap(b); return [b.top.map((x, i) => `${plain(x)} → ${plain(b.bottom[m[i]])}`).join('／')]; }
    },
    // しりとり。seq の null が あなあき、bank から えらぶ、a = あなに 入る ことば（じゅんに）
    chain: {
      html: b => `<div class="chain"${need(chars(b.bank))}>${b.seq.map((w, i) => `<em>${i ? '<i>→</i>' : ''}<span class="${w == null ? 'cb' : ''}">${w == null ? '' : rb(w)}</span></em>`).join('')}</div><div class="bank">${b.bank.map(rb).join('<i>・</i>')}</div>`,
      answer: b => { let n = 0; return [b.seq.map(w => w == null ? '【' + plain(b.a[n++]) + '】' : chainText(w)).join(' → ')]; }
    },
    // ---- 2027年1月に ふやした 型 ----
    // ことばづくり。items = [{w: ことば, b: [あなの ばしょ（0はじまり）], icon か hint}]、bank = えらぶ 字
    spell: {
      html: b => `<div class="spell${b.sm ? ' sm' : ''}">${b.items.map(it => `<div class="sp">${it.icon ? icon(it.icon) : ''}${it.hint ? `<b>${rb(it.hint)}</b>` : ''}<span class="sw">${[...it.w].map((c, i) => `<span class="sc${it.b.includes(i) ? ' hole' : ''}">${it.b.includes(i) ? '' : esc(c)}</span>`).join('')}</span></div>`).join('')}</div>${b.bank ? `<div class="bank">${b.bank.map(rb).join('<i>・</i>')}</div>` : ''}`,
      answer: b => [b.items.map(spellText).join('／')]
    },
    // さくらんぼ（いくつと いくつ、10を つくる けいさん）。items は bondParts を 見る
    bond: {
      html: b => `<div class="bonds">${b.items.map(bondHTML).join('')}</div>`,
      answer: b => b.items.some(it => it.e) ? b.items.map((it, i) => `${CIRC[i]} ${fmtExpr(it.e)} ＝ ${bondParts(it).r}（${bondWhy(it)}）`) : [b.items.map(it => { const p = bondParts(it); return `${p.n}は ${p.a}と ${p.b}`; }).join('／')]
    },
    // ことばさがし。g = 文字の ます（1だんが 1つの 文字れつ）、words = [[かくれて いる ことば, 見せる もの（絵や かな。なければ ことば）]]
    search: {
      html: b => `<div class="find">${letterGrid(b)}<div class="fw">${b.words.map(w => `<span>${rb(w[1] || w[0])}</span>`).join('')}</div></div>`,
      answer: b => [b.words.map(w => w[0]).join('・')],
      extra: b => `<div class="find">${letterGrid(b, new Set(searchCells(b).map(String)))}</div>`
    },
    // すうじの ぬりえ。g = ['.#.', '###']（# が ぬる ます）、name = でて くる もの。答えは 1つだけに なる ように する（check-worksheets が 確かめる）
    nuri: {
      html: b => nuriTable(b),
      answer: b => [`すうじの とおりに ぬると、「${plain(b.name)}」が できる`],
      extra: b => nuriTable(b, true)
    },
    // おなじ かたちを かく（てんつなぎの うつしがき）
    copy: {
      html: b => b.half ? `<div class="copy half"><figure class="to">${copySVG(b, false)}</figure></div>` : `<div class="copy"><figure><figcaption>おてほん</figcaption>${copySVG(b, true)}</figure><i>→</i><figure class="to"><figcaption>かく ところ</figcaption>${copySVG(b, false)}</figure></div>`,
      answer: b => b.half ? [`ひだりと うらがえしに なって いれば OK。「${plain(b.name)}」が できる`] : ['おてほんと 同じ点を 通って いれば OK（線は 少し まがっても だいじょうぶ）'],
      extra: b => b.half ? `<div class="copy half"><figure>${copySVG(b, true)}</figure></div>` : ''
    },
    // つみき：items = [{l: なまえ, g: 高さの ひょう}]。数は ans で きく
    cubes: { html: b => `<div class="cubes">${b.items.map(it => `<figure>${cubesSVG(it.g)}${it.l ? `<figcaption>${rb(it.l)}</figcaption>` : ''}</figure>`).join('')}</div>` },
    // かずの みち（すごろく・かずの せん）。from〜to の ますを ならべる。at = こまの いる ます、who = こまの 絵、pics = {ます: 絵}、per = 1だんの ますの 数
    track: {
      html: b => `<div class="track" style="--per:${b.per || 10}">${Array.from({ length: b.to - b.from + 1 }, (_, i) => b.from + i).map(n => `<span class="${n === b.at ? 'at' : ''}"><i>${n === b.at ? icon(b.who || 'koma') : (b.pics || {})[n] ? icon(b.pics[n]) : ''}</i>${(b.hide || []).includes(n) ? '' : n}</span>`).join('')}</div>`
    },
    // 10の はこ。items = [{l: なまえ, n: 入って いる 数, c: 色（0〜3）}]
    frames: {
      html: b => `<div class="frames">${b.items.map(it => `<div>${it.l ? `<b>${rb(it.l)}</b>` : ''}<span class="tf">${Array.from({ length: 10 }, (_, i) => `<i class="${i < it.n ? 'f c' + (it.c || 0) : ''}"></i>`).join('')}</span></div>`).join('')}</div>`
    },
    // できごとの ながれ。steps = [{l: いつ, v: 見せる 数（なければ あきの ます）, a: こたえ}, '2人 おりた', …]。ますと、ますの あいだの できごとを こうごに ならべる（紙だけ。画面の 部品は まだ ない）
    flow: {
      html: b => `<div class="flow">${b.steps.map(s => typeof s === 'string' ? `<span class="fa"><small>${rb(s)}</small><i></i></span>` : `<span class="fb"><small>${rb(s.l)}</small><b>${s.v == null ? '' : rb(s.v)}</b></span>`).join('')}</div>`,
      answer: b => [b.steps.filter(s => s.a).map(s => `${plain(s.l)}：${plain(s.a)}`).join('／')]
    },
    // そのほかの 図。svg = 中身（viewBox は 0 0 w h）、mm = 紙での はば、label = 何の 図か
    zu: { html: b => `<div class="zu"><svg viewBox="0 0 ${b.w} ${b.h}" style="width:${b.mm || 120}mm" role="img" aria-label="${esc(b.label)}">${b.svg}</svg></div>` }
  };
  function roomsTable(b, sol) {
    let s = `<table class="rooms ${sol ? 'solved' : ''}" style="--cols:${b.cols}"><tbody>`;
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
      r.map((c, i) => c && typeof c === 'object' ? nb((b.head && b.head[i] && typeof r[0] === 'string' ? rb(b.head[i]) + (/^\d+$/.test(b.head[i]) ? ' → ' : ' ') : '') + rb(c.a) + rb(c.u || '')) : null).filter(Boolean).join('／'))),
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
    scene: (b, kid) => kid.push(b.mark ? nb(`${b.mark[2]} ${b.mark[1]}こ`) : 'えの かず：' + b.items.map(([k, n]) => nb(`${ICONS[k][0]} ${n}`)).join('／')),
    diff: (b, kid) => kid.push(`ちがう ところは ${diffCells(b).length}こ。`),
    walk: (b, kid) => { const e = walkEnd(b); kid.push(cellName(b.g[e[0]][e[1]]) + 'に つくよ。'); },
    paint: (b, kid) => (b.rows || [b]).forEach(r => kid.push((r.l ? rb(r.l) + '：' : '') + (r.a ? `ひだりから ${r.a.map(i => i + 1).join('・')}ばんめを ぬる` : `${r.count}こ ぬる（どこを ぬっても いいよ）`))),
    trace: (b, kid) => kid.push(b.lines ? 'せんから おおきく はみださずに、さいごまで なぞれたら いいよ。' : 'なぞった あと、あいた ますに じぶんでも かけたら いいよ。かたちが すこし ちがっても だいじょうぶ。'),
    dots: (b, kid) => kid.push(`${b.step ? `${b.step}から ${b.pts.length * b.step}まで ${b.step}とびで` : `1から ${b.pts.length}まで じゅんに`} つなぐと、${bareKanji(b.name) ? 'えが' : `「${rb(b.name)}」が`} できるよ。`),
    road: (b, kid) => kid.push('かべに ぶつからずに、ゴールまで いけたら いいよ。'),
    amida: (b, kid) => { const m = amidaMap(b); kid.push(b.top.map((x, i) => nb(`${rb(x)} → ${rb(b.bottom[m[i]])}`)).join('／')); },
    chain: (b, kid) => { let n = 0; kid.push(b.seq.map(w => nb(w == null ? '【' + rb(b.a[n++]) + '】' : rb(String(w).replace(/\{[^}]+\}/g, '')))).join(' → ')); },
    spell: (b, kid) => kid.push(b.items.map(it => nb(spellText(it))).join('／')),
    bond: (b, kid) => b.items.some(it => it.e) ? b.items.forEach((it, i) => kid.push(nb(`${CIRC[i]} ${fmtExpr(it.e)} ＝ ${bondParts(it).r}`) + `<br>${bondWhy(it)}`)) : kid.push(b.items.map(it => { const p = bondParts(it); return nb(`${p.n}は ${p.a}と ${p.b}`); }).join('／')),
    search: (b, kid) => kid.push(b.words.map(w => w[0]).join('・')),
    nuri: (b, kid) => kid.push(`「${rb(b.name)}」が でて きたら いいよ。`),
    copy: (b, kid) => kid.push('おてほんと おなじ てんを とおって いたら いいよ。')
  };
  // { kid: 子どもむけの 行（HTML）, adult: おうちの方むけの 行（文字）, extra: 図, free: こたえが ひとつでは ない }
  function screenAnswer(b) {
    const out = { kid: [], adult: [], extra: K[b.k].extra ? K[b.k].extra(b) : '', free: false };
    const hand = text => { const r = kidText(text); out.kid.push(...r.kid); out.adult.push(...r.adult); out.free = out.free || r.free; };
    (KID[b.k] || ((x, kid, h) => arr(x.a).forEach(h)))(b, out.kid, hand);
    notes(b).forEach(hand);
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
      return `<section class="q k-${b.k}"><div class="qh"><span class="qn">${n}</span><p>${rb(b.p)}${b.hint ? `<small>${rb(b.hint)}</small>` : ''}</p></div>${cluesHTML(b)}${body}</section>`;
    }).join('');
  }
  function sheetHTML(issue, e, pageNo) {
    const s = e.s, tag = e.sec ? `${e.tag ? e.tag + ' ' : ''}${e.n}/${e.of}` : e.kind === 'om' ? `おまけ ${e.n}/8` : e.kind === 'ch' ? '★ チャレンジ' : `きほん ${e.n}/4`;
    const where = e.sec ? e.wt : e.kind === 'om' ? 'おまけワーク' : `だい${e.week}しゅう『${e.wt}』`;
    const story = s.s ? `<div class="story ${s.letter ? 'letter' : ''}">${s.letter ? `<p class="to">${rb(s.letter.to)}へ</p>` : ''}${s.s.replace(/、\n/g, '、').split('\n').map(l => `<p>${rb(l)}</p>`).join('')}${s.letter ? `<p class="from">${rb(s.letter.from)}より</p>` : ''}</div>` : '';
    const talk = talkOf(s, pageNo);
    // 紙面の 下は、左から「ほうこく（お子さん）→ ひとこと（おうちの方）→ サイン」。親子の やりとりの じゅんに ならべる。
    return `<article class="sheet ${e.kind} ${issue.big ? 'big' : issue.month >= 4 && issue.month <= 7 ? 'mid' : ''}" ${s.tight ? 'data-tight="1"' : ''} id="p${pageNo}" data-title="${esc(plain(s.t))}">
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
      <h3>ちょうさの よてい</h3><p class="cv-note">おわったら □に ✔を つけよう。${issue.sections ? '' : '★は チャレンジだよ。'} <span>えらぶ もんだいは、□に ○を つけてね。</span></p>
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
      const lines = (k.answer ? k.answer(b) : []).concat(notes(b).map(plain));
      const extra = k.extra ? k.extra(b) : '';
      if (lines.length || extra) out.push({ n: b.p ? n : 0, lines, extra });
    }
    return out;
  }
  function guideHTML(issue) {
    const mixed = Boolean(issue.sections) && flat(issue).every(e => e.s.set);   // いろいろな しゅるいを まぜた 本（パズルドリル）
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
      <p class="g-order">ガイドの見方：${mixed ? 'はじめに、4つのレベルの「解答例」を、プリントの順にのせました。そのあとに、パズルの種類ごとの「声かけ」（ほうこくのお題、きょうの ひとこと、ほめどころ、考え方のヒント）があります。' : '左が「解答例」、右が「声かけ例」です。'}「まめちしき」は、お子さんの「なんで？」に答えるための、おうちの方むけの知識です。${mixed ? '' : `<br>のっている順番：${issue.sections ? issue.sections.map(x => `「${esc(plain(x.title))}」`).join(' → ') : issue.weeks.map((w, i) => `第${i + 1}週「${esc(plain(w.title))}」`).join(' → ') + ' → おまけワーク'}`}</p>`;
    const sub = (cls, label, items) => arr(items).length ? `<div class="g-sub ${cls}"><h5>${label}</h5>${arr(items).map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '';
    // 「ほうこく」のお題と「きょうの ひとこと」は、そのプリントのために書いたものだけをのせる（共通の問いかけは紙面の下にあるので、ここではくり返さない）。
    // 同じ組み合わせが何まいも続くとき（文章題50の同じレベルなど）は、はじめに1回だけ、まとめてのせる。
    // パズルの種類ごとに 何とおりかの 声かけを 順に 使って いる ところ（シートの set が 同じで、2まい以上 つづく。パズルドリルと おまけ）は、
    // 声かけと、どのプリントにも 共通の ヒントを 種類ごとに 1回だけ まとめて のせ、1まいごとには 解答例（と、その プリントだけの ヒント）を 2列に ならべる。
    const sheets = flat(issue), talks = sheets.map((e, i) => talkOf(e.s, i + 2)), sets = sheets.map(e => (e.s.report && e.s.set) || '');
    const grouped = sets.map((k, i) => Boolean(k) && (k === sets[i - 1] || k === sets[i + 1]));
    const keys = talks.map((t, i) => t.own && !grouped[i] ? t.report + '\n' + t.ask : '');
    const membersOf = i => { if (mixed) return sheets.filter((_, n) => sets[n] === sets[i]).map(x => x.s); let a = i, b = i; while (sets[a - 1] === sets[i]) a--; while (sets[b + 1] === sets[i]) b++; return sheets.slice(a, b + 1).map(x => x.s); };
    const commonTips = i => { const m = membersOf(i); return arr(m[0].tip).filter(t => m.every(x => arr(x.tip).includes(t))); };
    const setBox = i => {
      const members = membersOf(i), seen = new Set(), common = commonTips(i);
      const rows = members.filter(m => !seen.has(m.report + '\n' + m.ask) && seen.add(m.report + '\n' + m.ask));
      const more = sub('know', 'まめちしき', members.map(m => m.know).find(Boolean)) + sub('life', 'くらしで ためそう', members.map(m => m.life).find(Boolean));
      return `<section class="g-run g-set"><h3>「${esc(sets[i])}」${members.length > 1 || !mixed ? members.length + 'まい' : ''}の声かけ<small>${rows.length > 1 ? 'プリントの下には、このうちの1組がのっています' : ''}</small></h3>
        <table><thead><tr><th>お子さんの「ほうこく」のお題</th><th>きょうの ひとこと</th><th>ほめどころ</th></tr></thead>
        <tbody>${rows.map(m => `<tr><td>${esc(plain(m.report))}</td><td>${esc(quote(m.ask))}</td><td>${arr(m.praise).map(x => esc(quote(x))).join('<br>')}</td></tr>`).join('')}</tbody></table>
        ${common.length ? `<div class="g-sub tips"><h5>考え方のヒント</h5><ul>${common.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
        ${more ? `<div class="g-more">${more}</div>` : ''}</section>`;
    };
    const ansOf = s => answersOf(s).map(a => `<div class="ga">${a.n ? `<span class="gn">(${a.n})</span>` : ''}<div>${a.lines.map(l => `<p>${esc(l)}</p>`).join('')}${a.extra}</div></div>`).join('');
    if (mixed) {
      const card = (e, i) => { const own = arr(e.s.tip).filter(t => !commonTips(i).includes(t));
        return `<section class="g-item g-mini"><h3><span>${e.n}まいめ</span>${esc(plain(e.s.t))}</h3><div class="g-box"><div class="g-ans">${ansOf(e.s)}</div>${own.length ? `<ul class="g-own">${own.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div></section>`; };
      const levels = issue.sections.map(x => `<h2 class="g-part">${esc(plain(x.title))}<small>解答例</small></h2><div class="g-minis cols">${sheets.map((e, i) => e.sec === x || plain(e.wt) === plain(x.title) ? card(e, i) : '').join('')}</div>`).join('');
      return `<div class="guide">${intro}${levels}<h2 class="g-part">パズルの種類ごとの声かけ</h2>${sets.map((k, i) => sets.indexOf(k) === i ? setBox(i) : '').join('')}</div>`;
    }
    const body = sheets.map((e, i) => {
      const s = e.s, talk = talks[i], first = keys[i] && keys[i] !== keys[i - 1];
      let run = 1; while (first && keys[i + run] === keys[i]) run++;
      const single = first && run === 1;
      const shared = first && run > 1 ? `<section class="g-run"><h3>ここからの${run}まいは、「ほうこく」のお題と「きょうの ひとこと」が共通です</h3><div class="g-run-cols">${sub('rep', 'お子さんの「ほうこく」のお題', plain(talk.report))}${sub('ask', 'きょうの ひとこと', quote(talk.ask))}</div></section>` : '';
      const head = e.sec ? `${esc(plain(e.wt))}・${e.n}まいめ` : e.kind === 'om' ? `おまけ・${e.n}まいめ` : `第${e.week}週・${e.n}まいめ`;
      const ans = ansOf(s);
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
    ['--fs', '--gap', '--lh', '--sp', '--cx', '--rx', '--hx', '--chx', '--bx', '--rdx', '--dtx', '--ck', '--pt', '--dh', '--lt', '--cp', '--df', '--cb', '--am', '--nu', '--sq', '--gr', '--ox', '--wk'].forEach(k => sheet.style.removeProperty(k));
    sheet.classList.toggle('tight', sheet.dataset.tight === '1');
    const more = [...sheet.querySelectorAll('.wl.more')];   // 足した 書く 線は、入りきらなければ うしろから はずす
    more.forEach(e => { e.hidden = false; });
    while (more.length && free() < KEEP) more.pop().hidden = true;
    if (free() < KEEP - 2) sheet.classList.add('tight');
    if (!sheet.classList.contains('tight')) {
      for (const fs of sheet.classList.contains('big') ? [20, 19, 18, 17] : [18, 17, 16, 15.5, 15, 14.5, 14].slice(sheet.classList.contains('mid') ? 0 : 1)) {   // 年長さん・1学期・そのあと、の じゅんに 字を 小さく
        sheet.style.setProperty('--fs', fs + 'pt'); if (free() >= KEEP + 4) break; sheet.style.removeProperty('--fs'); }
    }
    const grow = (sel, key, max, share) => {
      const n = sheet.querySelectorAll(sel).length, f = free() - KEEP;
      if (n && f > 0) set(key, Math.min(max, f * share / n));
    };
    grow('table.maze tr', '--cx', sheet.querySelector('table.maze.m8, table.maze.m7') ? 8 : 11, .9);
    grow('table.rooms tr', '--rx', 26, .7);
    grow('table.chart tr', '--chx', 3.4, .8);
    grow('table.bingo tr', '--bx', 8, .6);
    grow('.hid p', '--hx', 9, .6);
    grow('.body .road', '--rdx', 60, .85);
    grow('.body svg.dots', '--dtx', 60, .8);
    grow('.clocks:not(.c2) figure:nth-child(3n+1) svg, .clocks.c2 figure:nth-child(2n+1) svg', '--ck', 11, .7);   // よこ 1れつごとに 数える
    grow('table.tb.grid tr', '--gr', 4, .6);
    grow('.letters tr', '--lt', sheet.querySelector('.letters tr:nth-child(7)') ? 3.5 : 5, .8);
    grow('table.nuri tr', '--nu', sheet.querySelector('table.nuri.ten, table.nuri.many') ? 4.5 : 3.4, .85);
    grow('.spell', '--sq', 3, .25);
    grow('.diff figure:first-child tr', '--df', sheet.classList.contains('big') ? 1.5 : 3.5, .8);
    grow('.copy', '--cp', sheet.classList.contains('big') ? 6 : 14, .8);
    grow('.draw:not(.face)', '--dh', 34, .8);
    const cubes = [...sheet.querySelectorAll('.cubes svg')].map(s => s.viewBox.baseVal);   // つみきの 図：1こぶんの 大きさを、よこに ならぶ はんいで 広げる
    if (cubes.length && free() > KEEP) set('--cb', Math.max(0, Math.min(.36, (free() - KEEP) * .6 / Math.max(...cubes.map(v => v.height)), (168 - 12 * (cubes.length - 1)) / cubes.reduce((t, v) => t + v.width, 0) - .92)));
    grow('.paint', '--pt', 3.4, .5);
    grow('.amida', '--am', 30, .6);
    grow('.walk tr', '--wk', sheet.classList.contains('big') ? 0 : 3, .7);
    grow('table.ox tr', '--ox', 2.4, .5);
    grow('.body .ln, .body .wl', '--lh', 4, .4);
    grow('.story', '--sp', 3, .25);
    // 問題は 上から つめて ならべる。問題と 問題の あいだは ほどほどに あけて、あまりは いちばん 下に のこす
    const f = free() - KEEP;
    if (f > 0) set('--gap', Math.min(6, f / Math.max(1, body.children.length - 1)));
  }
  /* ---------- 号の ならび（やさしい じゅん） ---------- */
  // 一覧（アプリの ホームと プリントの ページ）は、この 棚に 分けて ならべる。上の 棚ほど やさしく、棚の 中も 月の じゅんに 少しずつ むずかしく なる。
  // 号の 年と 月は id で きまる（pre-2027-01 = 2027年1月の 入学準備編、2028-01 = 2028年1月 = 1年生の 3学期）。
  // was は 前の id。前の id で ついた 記録や、前の アドレス（print.html#2027-01）は、いまの id に 読みかえる。
  const ymOf = i => { const m = /^(?:pre-)?(\d{4})-(\d{2})$/.exec(i.id); return m ? m[1] * 12 + Number(m[2]) : Infinity; };
  const inTerm = (from, to) => i => Boolean(i.weeks && !i.big && i.month >= from && i.month <= to);
  const SHELVES = [
    { id: 'pre', name: '[入学準備|にゅうがくじゅんび]（[年長|ねんちょう]さん）', has: i => Boolean(i.big) },
    { id: 'term1', name: '1[年生|ねんせい]・1[学期|がっき]', has: inTerm(4, 7) },
    { id: 'term2', name: '1[年生|ねんせい]・なつやすみと 2[学期|がっき]', has: inTerm(8, 12) },
    { id: 'term3', name: '1[年生|ねんせい]・3[学期|がっき]', has: inTerm(1, 3) },
    { id: 'more', name: 'パズルと [文章題|ぶんしょうだい]', plain: 'パズル', has: i => !i.weeks }
  ];
  const shelves = list => SHELVES.map(s => ({ ...s, issues: (list || ISSUES).filter(s.has).sort((a, b) => ymOf(a) - ymOf(b) || 0) })).filter(s => s.issues.length);
  const findIssue = id => ISSUES.find(i => i.id === id) || ISSUES.find(i => i.was && i.was === id);

  const fitAll = scope => (scope || document).querySelectorAll('.sheet:not(.cover)').forEach(fitSheet);

  const api = { fitSheet, fitAll, shelves, ymOf, findIssue, countText, ISSUES, K, flat, workHTML, guideHTML, answersOf, sheetHTML, coverHTML, evalExpr, fmtExpr, cluesHTML, solveOrder, solveLogic, solveRooms, solveMaze, combos, logicHints, roomHints, plain, rb, quote, ICONS,
    icon, iconAt, rng, gridHTML, diffCells, walkPath, walkEnd, walkOpts, roadMaze, roadSVG, amidaMap, sceneSlots, chainText, spellText, bondParts, bondHoles, searchHits, searchCells, nuriCells, nuriCount, unitLines, copyLines, talkOf, WAZA, screenAnswer, bareKanji, CIRC };
  root.OTPrint = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
