// "Files keep", the piano piece under the story. It was written to the film's own seconds, so it turns where the scenes turn:
//   music.film(t)    the film is at second t of the piece; called for every frame while it plays
//   music.speed(r)   how fast the film runs; the piece keeps up with it
//   music.drift()    nobody is steering any more: the quiet part at the end goes round until something else happens
//   music.rest()     silence, because somebody pressed Pause
//   music.hush(on)   silence while one of her digits is wrong
//   music.wake(tap)  call it with true inside a tap or a click, because phones allow no sound before one
// The piece and how it was made: story-music/ in the project's files.
const music = (() => {
  const ROUND = [116, 145.76], button = document.getElementById('music'), Audio = window.AudioContext || window.webkitAudioContext;
  let wanted = true, ctx = null, out, sound = null, bytes = null, voice = null, mode = '', at = 0, asked = 0, hushed = false, rate = 1;
  try { wanted = localStorage.getItem('music') !== 'off'; } catch { }
  const none = { film() {}, speed() {}, drift() {}, rest() {}, hush() {}, wake() {}, fetch() {} };
  if (!Audio) return none;

  // The second of the piece a voice has reached. It is counted from the last time the speed changed.
  const place = v => v.from + (ctx.currentTime - v.since) * v.rate;
  // Two voices cross whenever the piece has to jump, so nothing ever clicks.
  function stop(fade) {
    if (!voice) return;
    const { s, g } = voice, now = ctx.currentTime; voice = null;
    g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0, now + fade); s.stop(now + fade + .05);
  }
  function start(from, fade, kind) {
    stop(fade);
    const s = ctx.createBufferSource(), g = ctx.createGain(), now = ctx.currentTime;
    s.buffer = sound; s.playbackRate.value = rate; s.loop = true; [s.loopStart, s.loopEnd] = ROUND; s.connect(g); g.connect(out);
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + fade); s.start(now, from); voice = { s, g, kind, from, since: now, rate };
  }
  const heard = () => wanted && !!mode && !!ctx && ctx.state === 'running';
  function follow() {
    show();
    if (!sound || !ctx || ctx.state !== 'running') return;
    if (!wanted || !mode || hushed) stop(hushed ? .25 : .7);
    else if (mode === 'film') { if (!voice || voice.kind !== 'film' || Math.abs(place(voice) - at) > .3 * rate) start(at, .3, 'film'); }
    else if (voice && voice.kind === 'film' && place(voice) > ROUND[0] - 5) voice.kind = 'round';     // the film ran out: it flows on by itself
    else if (!voice || voice.kind === 'film') start(ROUND[0], voice ? 1.6 : .8, 'round');
  }
  let shown = '';
  function show() {
    const on = heard(), waiting = wanted && mode === 'film' && !!ctx && ctx.state !== 'running' && performance.now() - asked > 700, now = on ? 'on' : waiting ? 'waiting' : 'off';
    if (now === shown) return;
    shown = now; button.className = now; button.setAttribute('aria-label', on ? 'Turn the music off' : 'Turn the music on'); button.querySelector('span').hidden = !waiting;
  }
  const get = () => bytes = bytes || fetch('files-keep.mp3').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); });
  function wake(tap) {
    if (!wanted) return;
    if (tap || !ctx) asked = performance.now();
    if (tap) try { navigator.audioSession.type = 'playback'; } catch { }         // iPhones: heard like a video, also with the ringer off
    if (!ctx) {
      ctx = new Audio(); out = ctx.createGain(); out.gain.value = .85; out.connect(ctx.destination); ctx.onstatechange = follow;
      get().then(b => new Promise((yes, no) => ctx.decodeAudioData(b, yes, no))).then(b => { sound = b; follow(); }).catch(err => { console.error(err); button.hidden = true; mode = ''; wanted = false; });
    }
    if (tap && ctx.state !== 'running') ctx.resume().then(follow, () => {});
  }
  button.addEventListener('click', () => {
    if (heard()) { wanted = false; follow(); } else { wanted = true; mode = mode || 'round'; wake(true); follow(); }
    try { localStorage.setItem('music', wanted ? 'on' : 'off'); } catch { }
  });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : mode && wanted && ctx.resume().catch(() => {}); });
  show();
  return {
    film(t) { at = t; mode = 'film'; follow(); }, drift() { if (mode) { mode = 'round'; follow(); } }, rest() { mode = ''; follow(); },
    speed(r) { if (r === rate) return; rate = r; if (voice) { voice.from = place(voice); voice.since = ctx.currentTime; voice.rate = r; voice.s.playbackRate.setValueAtTime(r, ctx.currentTime); } },
    hush(on) { hushed = on; follow(); }, wake, fetch() { if (wanted && !(navigator.connection || {}).saveData) get().catch(() => {}); },
    get state() { return { mode, shown, at, hushed, ready: !!sound, ctx: ctx && ctx.state, rate, place: voice && place(voice), kind: voice && voice.kind }; },
  };
})();
