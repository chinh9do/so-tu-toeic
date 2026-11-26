import { S } from './store.js';
import { isNative, plugin } from './native.js';

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let voices = [];
let currentUtterance = null; // keep a reference: Safari may garbage-collect it mid-speech
let currentAudio = null;

const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
const PREFERRED = {
  uk: [/daniel/i, /serena/i, /kate/i, /arthur/i, /martha/i, /google uk english/i, /english.*(united kingdom|uk)/i],
  us: [/samantha/i, /ava/i, /allison/i, /alex\b/i, /nicky/i, /aaron/i, /google us english/i, /english.*(united states|us)/i],
};

const voiceListeners = new Set();
function refreshVoices() {
  if (!synth) return;
  const before = voices.length;
  voices = synth.getVoices() || [];
  if (voices.length !== before) voiceListeners.forEach((f) => { try { f(); } catch {} });
}
// iOS loads voices lazily; callers can re-render when they arrive
export function onVoicesChanged(fn) {
  voiceListeners.add(fn);
  if (synth && !voices.length) setTimeout(refreshVoices, 500);
  return () => voiceListeners.delete(fn);
}
if (synth) {
  refreshVoices();
  if ('onvoiceschanged' in synth) synth.onvoiceschanged = refreshVoices;
  else synth.addEventListener?.('voiceschanged', refreshVoices);
}

const langOf = (accent) => (accent === 'us' ? 'en-US' : 'en-GB');
const norm = (l) => String(l || '').replace('_', '-').toLowerCase();

export function listVoices(accent) {
  refreshVoices();
  const want = norm(langOf(accent));
  return voices.filter((v) => norm(v.lang) === want && !NOVELTY.test(v.name));
}

function pickVoice(accent) {
  const list = listVoices(accent);
  const saved = accent === 'us' ? S.settings.voiceUS : S.settings.voiceUK;
  if (saved) { const v = list.find((x) => x.voiceURI === saved); if (v) return v; }
  for (const re of PREFERRED[accent]) { const v = list.find((x) => re.test(x.name)); if (v) return v; }
  return list.find((v) => v.localService) || list[0] || null;
}

export const ttsAvailable = () => isNative || !!synth;

export function stop() {
  try { currentAudio?.pause(); } catch {}
  currentAudio = null;
  if (isNative) { plugin('TextToSpeech')?.stop().catch(() => {}); return; }
  if (synth && (synth.speaking || synth.pending)) synth.cancel();
}

// Must be called directly inside a tap handler the first time on iOS.
export function speak(text, { accent = S.settings.accent, rate = S.settings.rate } = {}) {
  text = String(text || '').trim();
  if (!text) return;
  stop();
  if (isNative) {
    const T = plugin('TextToSpeech');
    T?.speak({ text, lang: langOf(accent), rate: Number(rate) || 0.9, pitch: 1, volume: 1, category: 'playback' }).catch(() => {});
    return;
  }
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = langOf(accent);
  const v = pickVoice(accent);
  if (v) u.voice = v;
  u.rate = Number(rate) || 0.9;
  u.pitch = 1;
  currentUtterance = u;
  u.onend = u.onerror = () => { if (currentUtterance === u) currentUtterance = null; };
  synth.speak(u);
  // iOS sometimes leaves the engine paused after the app returns from background
  if (synth.paused) synth.resume();
}

// Speak a word, preferring the dictionary's recorded audio when online.
export function speakWord(w, accent = S.settings.accent) {
  if (!w) return;
  const url = accent === 'us' ? (w.audioUS || '') : (w.audioUK || '');
  if (S.settings.realAudio && url && navigator.onLine) {
    stop();
    const a = new Audio(url);
    currentAudio = a;
    a.play().catch(() => { currentAudio = null; speak(w.word, { accent }); });
    a.onerror = () => { if (currentAudio === a) { currentAudio = null; speak(w.word, { accent }); } };
    return;
  }
  speak(w.word, { accent });
}
