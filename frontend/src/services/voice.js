// Browser Speech-to-Text and Text-to-Speech helpers with honest capability detection

export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getSpeechRecognitionConstructor());
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function getAvailableVoices() {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function findVoiceForLanguage(bcp47) {
  const voices = getAvailableVoices();
  if (!voices.length || !bcp47) return null;

  const lower = bcp47.toLowerCase();
  const base = lower.split('-')[0];

  const exact = voices.find((v) => v.lang.toLowerCase() === lower);
  if (exact) return exact;

  const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(`${base}-`) || v.lang.toLowerCase() === base);
  return prefix || null;
}

export function speakText(text, bcp47, { onEnd, onError } = {}) {
  if (!isSpeechSynthesisSupported()) {
    onError?.('Speech synthesis is not supported in this browser.');
    return false;
  }

  const voice = findVoiceForLanguage(bcp47);
  if (!voice) {
    onError?.(`No installed browser voice found for ${bcp47}.`);
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = 1.0;
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onError?.('Unable to play spoken response.');

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}
