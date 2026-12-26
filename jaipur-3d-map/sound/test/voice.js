// What the voices of this device do, as plain text, so that one picture from a phone shows it all. Nothing is sent or stored.
import { whyNot } from '../speech.js';
import { LINES } from './scenes.js';

export function voiceCheck(sound, told) {
  const $ = (id) => document.getElementById(id), synth = window.speechSynthesis, opened = performance.now(), seconds = (from) => ((performance.now() - from) / 1000).toFixed(2);
  const list = () => synth?.getVoices() ?? [], first = list().length, changes = [];
  let waiting = null, heard = [];

  /* ---------- the device and its voices ---------- */
  function device() {
    const ua = navigator.userAgent, short = [/Android [\d.]+|iPhone OS [\d_]+|Mac OS X [\d_]+|Windows NT [\d.]+/, /SamsungBrowser\/[\d.]+|OPR\/[\d.]+|EdgA?\/[\d.]+|Firefox\/[\d.]+|CriOS\/[\d.]+|Chrome\/[\d.]+|Version\/[\d.]+/].map((r) => r.exec(ua)?.[0]).filter(Boolean).join(', ') || ua, all = list();
    const plan = (who, line = LINES[who]) => sound.plan(line), wide = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
    $('device').textContent = [`${short}${/; wv\)/.test(ua) ? ', inside another app' : ''}, ${wide}, language ${navigator.language}`,
      `speechSynthesis: ${synth ? 'yes' : 'NO'}. Voices at first: ${first}, now: ${all.length}. voiceschanged: ${changes.join(', ') || 'never'}`,
      ...(synth ? [`speaking ${synth.speaking}, pending ${synth.pending}, paused ${synth.paused}`] : []),
      `ride sound: ${sound.on ? 'on' : 'muted'}, ${sound.unlocked ? 'unlocked' : 'not unlocked yet'}, speaks: ${sound.speaks}`,
      `driver: ${plan('driver')}`, `aunty: ${plan('aunty')}`, `tourist: ${plan('tourist')}`].join('\n');
    const rank = (v) => (/^hi/i.test(v.lang) ? 0 : /^en[-_]IN/i.test(v.lang) ? 1 : /[-_]IN/i.test(v.lang) ? 2 : /^en/i.test(v.lang) ? 3 : 4); // what matters first, as a phone can have a hundred
    $('voices').textContent = all.length ? [`All ${all.length} voices: name | lang | localService | default`, ...[...all].sort((a, b) => rank(a) - rank(b)).map((v) => `${v.name} | ${v.lang} | ${v.localService ? 'local' : `${v.localService}`} | ${v.default ? 'default' : '-'}${whyNot(v) ? ` | OUT: ${whyNot(v)}` : ''}`)].join('\n') : 'No voices in the list';
  }
  synth?.addEventListener?.('voiceschanged', () => { changes.push(`${seconds(opened)} s, ${list().length}`); device(); });
  device(); setInterval(device, 1000);

  /* ---------- what happened ---------- */
  const show = () => { $('happened').textContent = heard.join('\n'); };
  let from = 0, words = 0;
  const log = (text) => { heard.push(`${seconds(from).padStart(5)} s  ${text}`); show(); };
  told.push((what, detail) => {
    if (!waiting) return;
    if (what === 'boundary') { if (!words++) log('first boundary'); return; }
    if (what === 'speak') words = 0;
    log(`${what}${detail === '' ? '' : `: ${detail}`}`);
  });
  const over = (h, then) => { const look = setInterval(() => { if (!h.on) { clearInterval(look); then(); } }, 50); };
  function say(who, then) {
    log(`${who}:`);
    const h = sound.say(LINES[who]);
    if (!h.on) log('nobody can say it');
    over(h, then);
  }
  $('say-line').onclick = () => {
    if (waiting) return;
    waiting = 'lines'; from = performance.now(); heard = ['1. Say a line']; show(); sound.unlock();
    say('driver', () => setTimeout(() => say('aunty', () => setTimeout(() => { log('Done'); waiting = null; }, 300)), 400));
  };
  // The simplest there is: nothing of ours in it
  $('plain').onclick = () => {
    if (waiting) return;
    waiting = 'plain'; from = performance.now(); heard = [...heard.filter((l) => l !== 'Nothing said yet'), '2. Plain test: hi-IN, no voice set']; show();
    if (!synth) { log('no speechSynthesis'); waiting = null; return; }
    const u = window.plainTest = new SpeechSynthesisUtterance('Namaste, chalo'); u.lang = 'hi-IN';
    const end = () => { clearTimeout(late); log('Done'); waiting = null; }, late = setTimeout(() => { log(`nothing after 15 s: speaking ${synth.speaking}, pending ${synth.pending}`); end(); }, 15000);
    let started = false;
    u.onstart = () => { started = true; log('start'); }; u.onboundary = () => { if (!words++) log('first boundary'); }; u.onend = () => { log(`end${started ? '' : ', without a start'}`); end(); }; u.onerror = (e) => { log(`error: ${e.error}`); end(); };
    words = 0; synth.speak(u); log(`speak called: speaking ${synth.speaking}, pending ${synth.pending}`);
  };
}
