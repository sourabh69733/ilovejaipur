// The lines of the ride, spoken by a voice that is on the device already (speechSynthesis). No files, no service.
//
// Only voices with localService === true: a network voice sends the text to the company that made it, and this site promises that it
// does not. On Android nobody can tell: Chrome says true for every voice (its tts_android.cc never sets it), and the phone's speech engine
// may use the network. It speaks there all the same, that was decided on 2026-12-26, and the credits page says so.
//
// Android is another world, so it has rules of its own (from reports and from Chrome's source, not tried on a phone):
//   no voice is ever set, only the language, with a hyphen: Chrome speaks by the language there, and a voice that does not match it is silent
//     (github.com/asterics/Asterics-AAC/issues/856, github.com/topearebi/reflex/issues/70)
//   the list of voices may be empty or late, so it speaks without one. If Hindi fails or is over at once, the line comes again in Latin letters
//   the engine can take seconds to wake: the first line has 10 s, no other line cuts it off, and it is never given up for not beginning
//   150 ms between cancel() and speak(), and no cancel() if nothing is being said (github.com/mjparinas/gradelings/pull/90)
//   no silent line from the tap: Chrome asks only for any tap on the page before (IsAllowedToStartByAutoplay in its speech_synthesis.cc)
//
// Which voice: measured on a Mac, where the offline dictation wrote down 24 lines read by each. An Indian English voice reads Hindi in
// Latin letters well (86% of the letters came back). A Hindi voice reads Devanagari as well (85%), but Latin letters badly (63%: "bhi"
// is spelled out, "hai" and "woh" are other words), so it never gets them. Voices of other countries: 45 to 53%, so they only get English.
import { clamp } from './kit.js';

// pitch: against the usual pitch of a man's or a woman's voice. Below 1 it hardly gets lower on a Mac. quick: 1 is the usual speed.
// blip: who of beings.js, for voice 'blips'
// One passenger is in the back at a time, so those have to differ from the others, not from each other
const PEOPLE = {
  driver: { pitch: 1, quick: 1.35, blip: 'driver' }, others: { pitch: 1.25, quick: 1.5, blip: 'driver' }, constable: { pitch: 0.5, quick: 1, blip: 'police' }, uncles: { pitch: 0.75, quick: 1.1, blip: 'uncle' },
  aunty: { woman: true, pitch: 1.05, quick: 1.2, blip: 'aunty' }, student: { pitch: 1.65, quick: 1.5, blip: 'boy' }, office: { pitch: 1.4, quick: 1.5 }, groom: { pitch: 1.5, quick: 1.15 }, tourist: { pitch: 1.1, quick: 1.15 },
  seller: { pitch: 1.12, quick: 1.45, blip: 'uncle' }, chaiwala: { pitch: 0.9, quick: 1.5, blip: 'uncle' }, clothier: { pitch: 1.2, quick: 1.1, blip: 'uncle' }, porter: { pitch: 0.55, quick: 1.4, blip: 'uncle' }, potter: { pitch: 0.65, quick: 1, blip: 'uncle' },
  sabziwali: { woman: true, pitch: 0.8, quick: 1.3, blip: 'aunty' }, feeder: { woman: true, pitch: 1.3, quick: 1.1, blip: 'aunty' }, puriwala: { pitch: 1.35, quick: 1.5, blip: 'uncle' }, shoeman: { pitch: 1.05, quick: 1.1, blip: 'uncle' }, quilter: { pitch: 0.85, quick: 0.95, blip: 'uncle' },
  tubwala: { pitch: 1.3, quick: 1.3, blip: 'uncle' }, balloonman: { pitch: 1.6, quick: 1.1, blip: 'uncle' }, walker: { pitch: 1.15, quick: 1.25 },
};
const ANYBODY = { pitch: 1.1, quick: 1.3 };
export const NAMES = Object.keys(PEOPLE), person = (who) => (Object.hasOwn(PEOPLE, who) ? PEOPLE[who] : ANYBODY);
for (const woman of [undefined, true]) Object.values(PEOPLE).filter((p) => p.woman === woman).forEach((p, i) => { p.slot = i; });

const LONG = 2.25, LATE = 2400, OVER = 3300, WAIT = 2000, WAKE = 10000, REST = 30000; // seconds a line should take. ms: from here on it ends at the next word, but not before the last one, as that is the joke, or at once, how long it may take to begin,
// the same for the first line on Android, and how long it is left alone when it has not begun three times
const QUICKEST = { hi: 1.3, en: 1.6 }; // faster than that, the dictation no longer understood them
const MEN = /rishi|aman|neel|ravi|prabhat|hemant|madhur|daniel|george|david|mark|gordon|arthur|james/i, WOMEN = /lekha|kiyara|tara|isha|sangeeta|veena|heera|neerja|kalpana|swara|samantha|karen|moira|martha|hazel|susan|zira|catherine|tessa|female/i;
const TOYS = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i; // Apple's jokes, and robots
const NONE = Object.freeze({ on: false, stop() {} });

const onAndroid = () => /Android/i.test(navigator.userAgent);
// Why a voice is not used, or ''
export const whyNot = (v) => (v.localService !== true && !onAndroid() ? 'may use the network' : TOYS.test(v.name) ? 'a joke voice' : !/^(hi|en)\b/i.test(v.lang.replace('_', '-')) ? 'neither Hindi nor English' : '');

// hush(on): engine and street step back while somebody speaks. note(what, detail): what happens to a line, for the voice check of the test page
export function createSpeech({ hush = () => {}, note = () => {} } = {}) {
  const synth = window.speechSynthesis, banned = new Set();
  const steep = /^Apple/.test(navigator.vendor) ? 3 : 1; // above 1, Safari's speed goes up three times as fast as Chrome's: 1.3 there is 1.9 here
  const android = onAndroid();
  let now = null, primed = false, woken = false, cancelled = -1e9, misses = 0, missed = 0, voices = [];
  function look() {
    voices = !synth ? [] : synth.getVoices().filter((v) => !whyNot(v) && !banned.has(v.voiceURI)).map((voice) => ({ voice, name: voice.name, lang: voice.lang.toLowerCase().replace('_', '-'), sex: WOMEN.test(voice.name) ? 'woman' : MEN.test(voice.name) ? 'man' : '' }));
  }
  // On Android only Hindi, as Latin letters can always be tried. Gives whether it was banned now
  function ban(v) {
    const what = v.voice?.voiceURI ?? v.lang; if (banned.has(what) || (android && !hindi(v))) return false;
    banned.add(what); look(); note('ban', v.name); return true;
  }
  look(); synth?.addEventListener?.('voiceschanged', look); // Chrome has them a moment later

  const hindi = (v) => v.lang.startsWith('hi'), indian = (v) => v.lang === 'en-in', english = (v) => /^en\b/.test(v.lang);
  // The phone chooses the voice, we only name the language. An empty list says nothing about what it can do
  function language({ devanagari, lang }) {
    look();
    const hi = devanagari && !banned.has('hi-in') && (voices.some(hindi) || !synth.getVoices().length), v = lang === 'en' ? voices.find((v) => english(v) && !indian(v)) : voices.find(hi ? hindi : indian);
    const tag = lang === 'en' ? v?.voice.lang.replace('_', '-') ?? 'en-US' : hi ? 'hi-IN' : 'en-IN';
    return { voice: null, tag, lang: tag.toLowerCase(), sex: '', name: v?.name ?? `the phone's own voice` };
  }
  function choose({ woman, slot = 0 }, { devanagari, lang }) {
    if (android) return synth ? language({ devanagari, lang }) : undefined;
    const sex = woman ? 'woman' : 'man', all = lang === 'en' ? voices.filter((v) => english(v) && !indian(v)) : voices.filter((v) => indian(v) || (devanagari && hindi(v)));
    if (lang === 'en' && !all.length) all.push(...voices.filter(indian));
    for (const list of [all.filter((v) => v.sex === sex), all.filter((v) => !v.sex), all]) if (list.length) return list[slot % list.length]; // everybody keeps theirs, and neighbours in PEOPLE have different ones
    return undefined;
  }
  const able = () => android || misses < 3 || performance.now() - missed > REST;

  function finish(line, cut) {
    if (line.done) return;
    line.done = true; line.timers.forEach(clearTimeout);
    if (now === line) { now = null; hush(false); }
    if (cut) { synth.cancel(); cancelled = performance.now(); note('cancel', ''); }
  }
  const stop = () => { if (now) finish(now, true); };

  return {
    get speaks() { return able() && (android ? !!synth : voices.some((v) => indian(v) || hindi(v))); },
    get busy() { return !!now; },
    plan({ who, ...line }) { const v = choose(person(who), line); return v ? `${v.name}, ${v.voice?.lang ?? `asked for as ${v.tag}`}` : 'nobody'; }, // who would say it
    // From a tap. Safari lets a page speak later on only if it has spoken in a tap before, so it says nothing, silently
    prime() {
      if (android || primed || now || !synth) return;
      primed = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u);
    },
    stop,
    // devanagari: the same line in that script, if there is one
    say({ who, text, devanagari, lang = 'hi', loud = 1 }) {
      const p = person(who), first = able() && text ? choose(p, { devanagari, lang }) : null;
      if (!first) { stop(); return NONE; }
      if (android && !woken && now) return NONE; // the engine of the phone is still waking up for a line. Cutting that one off would begin the wait again
      stop();
      const line = { done: false, timers: [], began: 0, asked: 0, by: '' }, later = (f, ms) => line.timers.push(setTimeout(f, ms));
      const length = 0.13 + 0.056 * text.length + 0.29 * (text.match(/[.,!?]+ /g)?.length ?? 0); // about what it takes at the usual speed
      function speak(v) {
        const u = line.u = new SpeechSynthesisUtterance(hindi(v) ? devanagari : text), mine = () => !line.done && line.u === u; // kept in line: Chrome forgets the events of one that nobody holds
        const other = v.sex && v.sex !== (p.woman ? 'woman' : 'man'), wait = android && !woken ? WAKE : android ? WAIT * 2 : WAIT;
        const again = () => { const next = android && ban(v) && choose(p, { devanagari, lang }); if (!next) return false; line.timers.forEach(clearTimeout); line.began = 0; hush(false); speak(next); return true; }; // once: only Hindi can be banned there
        line.by = v.name;
        if (v.voice) u.voice = v.voice;
        u.lang = v.voice?.lang ?? v.tag; u.volume = clamp(loud, 0, 1);
        u.pitch = clamp(p.pitch * (other ? (p.woman ? 1.5 : 0.7) : 1), 0.5, 2);
        u.rate = 1 + (clamp(Math.max(p.quick, length / LONG), 1, hindi(v) ? QUICKEST.hi : QUICKEST.en) - 1) / steep;
        u.onstart = () => {
          note('start', ''); if (!mine() || line.began) return;
          line.began = performance.now(); misses = 0; woken = true; hush(true); later(() => finish(line, true), android ? OVER + 900 : OVER);
        };
        u.onboundary = (e) => { note('boundary', e.charIndex); if (mine() && line.began && e.charIndex > 0 && u.text.length - e.charIndex > 12 && performance.now() - line.began > LATE) finish(line, true); };
        u.onend = () => { // over at once: Android lists languages that are not installed, and an English voice says nothing in Devanagari
          note('end', ''); if (!mine()) return;
          woken = true; // some engines may never say that they begin
          if (text.length > 12 && (line.began || android) && performance.now() - (line.began || line.asked) < 250) { if (again()) return; if (!android) ban(v); }
          finish(line);
        };
        u.onerror = ({ error }) => {
          note('error', error); if (!mine()) return;
          if (error === 'not-allowed') primed = false; else if (/unavailable|failed|network/.test(error)) { if (again()) return; if (!android) ban(v); }
          finish(line);
        };
        const go = () => { line.asked = performance.now(); note('speak', `${v.name}, ${u.lang}: ${u.text}`); synth.speak(u); }, rest = cancelled + (android ? 150 : 60) - performance.now(); // right after cancel() some browsers lose it
        later(() => { if (mine() && !line.began) { note('miss', `did not begin in ${wait / 1000} s`); misses++; missed = performance.now(); primed = false; finish(line, true); } }, wait); // a line that comes late is worse than none
        if (rest > 0) later(go, rest); else go();
      }
      now = line; speak(first);
      return { get by() { return line.by; }, get on() { return !line.done; }, stop: () => finish(line, true) };
    },
  };
}
