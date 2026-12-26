// The lines of the ride, spoken by a voice that is on the device already (speechSynthesis). No files, no service.
//
// Only voices with localService === true: a network voice sends the text to the company that made it, and this site promises that it
// does not. Chrome and Samsung Internet on Android say true for every voice, also where the phone's speech engine may use the network
// (Chrome's tts_android.cc never sets it). So on Android nobody speaks unless android: true is asked for. Firefox there tells the truth.
//
// Which voice: measured on a Mac, where the offline dictation wrote down 24 lines read by each. An Indian English voice reads Hindi in
// Latin letters well (86% of the letters came back). A Hindi voice reads Devanagari as well (85%), but Latin letters badly (63%: "bhi"
// is spelled out, "hai" and "woh" are other words), so it never gets them. Voices of other countries: 45 to 53%, so they only get English.
import { clamp } from './kit.js';

// pitch: against the usual pitch of a man's or a woman's voice. Below 1 it hardly gets lower on a Mac. quick: 1 is the usual speed.
// blip: who of beings.js, for voice 'blips'
const PEOPLE = {
  driver: { pitch: 1, quick: 1.3, blip: 'driver' }, others: { pitch: 0.8, quick: 1.5, blip: 'driver' }, constable: { pitch: 0.5, quick: 1.1, blip: 'police' }, uncles: { pitch: 0.7, quick: 1.15, blip: 'uncle' },
  aunty: { woman: true, pitch: 1.05, quick: 1.2, blip: 'aunty' }, student: { pitch: 1.45, quick: 1.5, blip: 'boy' }, office: { pitch: 1.15, quick: 1.45 }, groom: { pitch: 1.3, quick: 1.3 }, tourist: { pitch: 1.1, quick: 1.15 },
  seller: { pitch: 0.9, quick: 1.35, blip: 'uncle' }, chaiwala: { pitch: 1.05, quick: 1.4, blip: 'uncle' }, clothier: { pitch: 1.2, quick: 1.2, blip: 'uncle' }, porter: { pitch: 0.6, quick: 1.3, blip: 'uncle' }, potter: { pitch: 0.75, quick: 1.1, blip: 'uncle' },
  sabziwali: { woman: true, pitch: 0.8, quick: 1.3, blip: 'aunty' }, feeder: { woman: true, pitch: 1.3, quick: 1.15, blip: 'aunty' }, puriwala: { pitch: 1.35, quick: 1.45, blip: 'uncle' }, shoeman: { pitch: 1, quick: 1.2, blip: 'uncle' }, quilter: { pitch: 0.6, quick: 1.1, blip: 'uncle' },
  tubwala: { pitch: 1.25, quick: 1.4, blip: 'uncle' }, balloonman: { pitch: 1.5, quick: 1.25, blip: 'uncle' }, walker: { pitch: 1.1, quick: 1.35 },
};
const ANYBODY = { pitch: 1.1, quick: 1.3 };
export const NAMES = Object.keys(PEOPLE), person = (who) => (Object.hasOwn(PEOPLE, who) ? PEOPLE[who] : ANYBODY);

const LONG = 2.2, LATE = 2300, OVER = 2900, WAIT = 2000; // seconds a line should take. ms: from here on it ends at the next word, or at once, and how long it may take to begin
const QUICKEST = { hi: 1.3, en: 1.6 }; // faster than that, the dictation no longer understood them
const MEN = /rishi|aman|neel|ravi|prabhat|hemant|madhur|daniel|george|david|mark|gordon|arthur|james/i, WOMEN = /lekha|kiyara|tara|isha|sangeeta|veena|heera|neerja|kalpana|swara|samantha|karen|moira|martha|hazel|susan|zira|catherine|tessa|female/i;
const TOYS = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i; // Apple's jokes, and robots
const NONE = Object.freeze({ on: false, stop() {} });

// hush(on): engine and street step back while somebody speaks
export function createSpeech({ hush = () => {}, android = false } = {}) {
  const synth = window.speechSynthesis, banned = new Set();
  const steep = /^Apple/.test(navigator.vendor) ? 3 : 1; // above 1, Safari's speed goes up three times as fast as Chrome's: 1.3 there is 1.9 here
  let now = null, primed = false, misses = 0, voices = [];
  const blind = !android && /Android/i.test(navigator.userAgent) && !/Firefox/i.test(navigator.userAgent);
  function look() {
    voices = !synth || blind ? [] : synth.getVoices().filter((v) => v.localService === true && !TOYS.test(v.name) && !banned.has(v.voiceURI)).map((voice) => ({ voice, lang: voice.lang.toLowerCase().replace('_', '-'), sex: WOMEN.test(voice.name) ? 'woman' : MEN.test(voice.name) ? 'man' : '' }));
  }
  look(); synth?.addEventListener?.('voiceschanged', look); // Chrome has them a moment later

  const hindi = (v) => v.lang.startsWith('hi'), indian = (v) => v.lang === 'en-in', english = (v) => /^en\b/.test(v.lang);
  function choose({ woman }, { devanagari, lang }) {
    const sex = woman ? 'woman' : 'man', best = (list) => list.find((v) => v.sex === sex) ?? list.find((v) => !v.sex) ?? list[0];
    if (lang === 'en') return best(voices.filter((v) => english(v) && !indian(v))) ?? best(voices.filter(indian));
    const a = devanagari ? best(voices.filter(hindi)) : undefined, b = best(voices.filter(indian));
    return a && (!b || (a.sex === sex && b.sex !== sex)) ? a : b;
  }

  function finish(line, cut) {
    if (line.done) return;
    line.done = true; line.timers.forEach(clearTimeout);
    if (now === line) { now = null; hush(false); }
    if (cut) synth.cancel();
  }
  const stop = () => { if (now) finish(now, true); };

  return {
    get speaks() { return misses < 3 && voices.some((v) => indian(v) || hindi(v)); },
    get busy() { return !!now; },
    // From a tap. Safari lets a page speak later on only if it has spoken in a tap before, so it says nothing, silently
    prime() {
      if (primed || now || !synth || blind) return;
      primed = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u);
    },
    stop,
    // devanagari: the same line in that script, if there is one
    say({ who, text, devanagari, lang = 'hi', loud = 1 }) {
      const p = person(who), v = misses < 3 && text ? choose(p, { devanagari, lang }) : null;
      if (!v) { stop(); return NONE; }
      const again = !!now; stop();
      const line = { done: false, timers: [], began: 0 }, u = line.u = new SpeechSynthesisUtterance(hindi(v) ? devanagari : text); // kept in line: Chrome forgets the events of one that nobody holds
      const other = v.sex && v.sex !== (p.woman ? 'woman' : 'man'), length = 0.13 + 0.056 * text.length + 0.29 * (text.match(/[.,!?]+ /g)?.length ?? 0); // about what it takes at the usual speed
      u.voice = v.voice; u.lang = v.voice.lang; u.volume = clamp(loud, 0, 1);
      u.pitch = clamp(p.pitch * (other ? (p.woman ? 1.5 : 0.7) : 1), 0.5, 2);
      u.rate = 1 + (clamp(Math.max(p.quick, length / LONG), 1, hindi(v) ? QUICKEST.hi : QUICKEST.en) - 1) / steep;
      now = line;
      const later = (f, ms) => line.timers.push(setTimeout(f, ms)), begin = () => { line.began = performance.now(); misses = 0; hush(true); later(() => finish(line, true), OVER); };
      u.onstart = () => { if (!line.done && !line.began) begin(); };
      u.onboundary = (e) => { if (!line.done && line.began && e.charIndex > 0 && performance.now() - line.began > LATE) finish(line, true); };
      u.onend = () => finish(line);
      u.onerror = ({ error }) => {
        if (line.done) return;
        if (error === 'not-allowed') primed = false; else if (/unavailable|failed|network/.test(error)) { banned.add(v.voice.voiceURI); look(); }
        finish(line);
      };
      later(() => { if (!line.began) { misses++; primed = false; finish(line, true); } }, WAIT); // a line that comes late is worse than none
      if (again) later(() => synth.speak(u), 60); else synth.speak(u); // right after cancel() some browsers lose it
      return { by: v.voice.name, get on() { return !line.done; }, stop: () => finish(line, true) };
    },
  };
}
