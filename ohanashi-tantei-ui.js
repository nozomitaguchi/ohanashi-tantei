/**
 * おはなし探偵 — UI Polish & Micro-Interaction Helper
 * 既存のゲームロジック（問題データ・3ステップ判定・音声再生・localStorage）を
 * 壊さずに、手触り・スタンプ演出・画面遷移を追加するための軽量スクリプト。
 */
(function (global) {
  'use strict';

  // settle() で決めた「タップを受けながす」時間のおわり（performance.now() の値）
  let settleUntil = 0;

  const OhanashiUI = {
    /**
     * 画面やダイアログが切りかわった直後のタップを受けながす。
     * 子どもはボタンをすばやく2度おすことがある。2度めが切りかわった先のボタンに当たると、
     * 答え合わせを読むまえに閉じたり、つぎの問題をとばしたりしてしまうので、少しのあいだだけ待つ。
     * スクリプトから呼んだ click() は止めない（指・マウス・キーボードの操作だけ）。
     * @param {number} [ms=350]
     */
    settle(ms = 350) {
      settleUntil = Math.max(settleUntil, performance.now() + ms);
    },

    /**
     * 画面切替時にふわっとページをめくるようなトランジションを付与する
     * @param {HTMLElement} container
     */
    playViewTransition(container) {
      if (!container) return;
      this.settle();
      container.classList.remove('ot-view-enter');
      // Reflow to restart animation
      void container.offsetWidth;
      container.classList.add('ot-view-enter');
    },

    /**
     * モーダル表示時に「手がかり発見！／見つけたね！」スタンプ演出を走らせる
     * @param {HTMLElement} badgeEl
     */
    playStampAnimation(badgeEl) {
      if (!badgeEl) return;
      badgeEl.classList.remove('ot-animate-stamp');
      void badgeEl.offsetWidth;
      badgeEl.classList.add('ot-animate-stamp');
    },

    /**
     * 式タイル・数字ボタンに軽い押し心地アニメーションを委譲設定する
     * @param {HTMLElement} [root=document]
     */
    attachTactileFeedback(root = document) {
      if (root.__otTactileBound) return;
      root.__otTactileBound = true;

      root.addEventListener('pointerdown', (e) => {
        const tile = e.target.closest('.ot-tile-btn, .ot-formula-slot');
        if (!tile || tile.disabled) return;
        tile.classList.add('is-popping');
        setTimeout(() => tile.classList.remove('is-popping'), 140);
      });
    },

    /**
     * 読み上げボタンの再生中ステータス表示を切り替える
     * @param {HTMLButtonElement} btn
     * @param {boolean} isPlaying
     */
    setAudioPlayingState(btn, isPlaying) {
      if (!btn) return;
      btn.classList.toggle('is-playing', Boolean(isPlaying));
      btn.setAttribute('aria-pressed', String(Boolean(isPlaying)));
    },

    /**
     * 進捗バー（data-progress="0..100"）をマウント後に滑らかに伸ばす
     * @param {HTMLElement} [root=document]
     */
    animateProgressBars(root = document) {
      const bars = root.querySelectorAll('.ot-progress-fill[data-progress]');
      bars.forEach((bar) => {
        const target = Math.max(0, Math.min(100, Number(bar.dataset.progress) || 0));
        bar.style.width = '0%';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            bar.style.width = `${target}%`;
          });
        });
      });
    },

    /**
     * 初期化（アプリ起動時に1回呼ぶだけでOK）
     */
    init() {
      document.addEventListener('click', (e) => {
        if (e.isTrusted && performance.now() < settleUntil) {
          e.stopPropagation();
          e.preventDefault();
        }
      }, true);
      this.attachTactileFeedback(document);
      this.animateProgressBars(document);
    }
  };

  global.OhanashiUI = OhanashiUI;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => OhanashiUI.init());
  } else {
    OhanashiUI.init();
  }
})(window);
