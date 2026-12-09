// Only the current player may update the current question's controls.
let activeVoice = null;
const synth = window.speechSynthesis;

function japaneseVoice() {
  return synth?.getVoices().find(voice => /^ja(?:[-_]|$)/i.test(voice.lang));
}

function canReadStory() {
  return Boolean(synth && window.SpeechSynthesisUtterance &&
    (japaneseVoice() || synth.getVoices().length === 0));
}

function stopVoice() {
  const previous = activeVoice;
  activeVoice = null;
  if (previous instanceof Audio) previous.pause();
  else if (previous) synth.cancel();
}

function refreshVoiceButton() {
  const button = document.querySelector('#listen');
  if (!button) return;
  const available = narratedQuestions.has(sequence[pos]) || canReadStory();
  button.disabled = !available;
  OhanashiUI.setAudioPlayingState(button, Boolean(activeVoice));
  button.textContent = activeVoice ? '■ とめる' : available ? '▶ おはなしを聞く' : 'この端末では 音声を使えません';
  addRuby(button);
}

function listen() {
  const id = sequence[pos];
  const message = document.querySelector('#voice-status');
  message.textContent = '';
  if (activeVoice) {
    stopVoice();
    refreshVoiceButton();
    return;
  }

  function play(source, recorded) {
    activeVoice = source;
    refreshVoiceButton();
    source.onend = source.onended = () => {
      if (activeVoice !== source) return;
      activeVoice = null;
      refreshVoiceButton();
    };
    source.onerror = () => {
      if (activeVoice !== source) return;
      stopVoice();
      if (recorded && canReadStory()) return speak();
      refreshVoiceButton();
      const status = document.querySelector('#voice-status');
      if (status) status.textContent = 'うまく よめなかったよ。もういちど ためしてね。';
    };
    if (recorded) source.play().catch(source.onerror);
    else synth.speak(source);
  }

  function speak() {
    const speech = new SpeechSynthesisUtterance(questions[id].t.replaceAll(' ', ''));
    speech.lang = 'ja-JP';
    speech.rate = 0.85;
    const voice = japaneseVoice();
    if (voice) speech.voice = voice;
    play(speech, false);
  }

  if (narratedQuestions.has(id)) {
    play(new Audio('audio/' + String(id + 1).padStart(2, '0') + '.mp3'), true);
  } else if (canReadStory()) speak();
}
synth?.addEventListener?.('voiceschanged', refreshVoiceButton);
window.addEventListener('pagehide', stopVoice);
