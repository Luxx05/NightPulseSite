// Démo de la page d'accueil : les pastilles allument les calques de lumière de la voiture.
const MAP = {"drl": ["f:drl-screenLeft", "f:drl-screenRight"], "low": ["f:low-screenLeft", "f:low-screenRight"], "high": ["f:high-screenLeft", "f:high-screenRight"], "fog": ["f:fog-screenLeft", "f:fog-screenRight"], "indL": ["f:indicator-screenRight", "r:indicator-screenLeft"], "indR": ["f:indicator-screenLeft", "r:indicator-screenRight"], "tail": ["r:tail-screenLeft", "r:tail-screenRight"], "brake": ["r:brake"], "reverse": ["r:reverse-screenLeft", "r:reverse-screenRight"], "rfog": ["r:fog"], "inside": ["f:interior", "r:interior"]};
const DIM = { indL: ['f:drl-screenRight', 'r:tail-screenLeft'], indR: ['f:drl-screenLeft', 'r:tail-screenRight'] };
// Thèmes saisonniers, activés automatiquement selon la date (ou ?theme=halloween / noel / aucun pour essayer).
// drl / tail : feux de jour / feux arrière à la couleur du thème ; interior : habitacle coloré.
const THEMES = {
  halloween: { drl: true, tail: true, label: '🎃 Édition Halloween', en: '🎃 Halloween edition' },
  noel: { label: '🎄 Édition Noël', en: '🎄 Christmas edition' },                    // couleurs et décor dessiné (site/_noel.py), feux de leur vraie couleur
  'octobre-rose': { drl: true, tail: true, interior: true, label: '🎗️ Édition Octobre rose', en: '🎗️ Pink October edition' },
  paques: { drl: true, tail: true, label: '🐣 Édition Pâques', en: '🐣 Easter edition' },
  'nouvel-an': { drl: true, tail: true, label: '🎆 Édition Nouvel An', en: '🎆 New Year edition' },
  'saint-valentin': { drl: true, label: '💘 Édition Saint-Valentin', en: "💘 Valentine's Day edition" },
  'sunset-city': { label: '🌴 Édition Sunset City', en: '🌴 Sunset City edition' },   // couleurs et décor dessiné, pas d'image sur la voiture
};
const THEME = Object.hasOwn(THEMES, document.documentElement.dataset.theme || '') ? document.documentElement.dataset.theme : null;   // choisi par theme.js
if (THEME) {
  const dir = (document.documentElement.dataset.root || '') + 'assets/theme/' + THEME + '/', v = '?v=fa77664e';   // page anglaise : un dossier plus haut
  // Photos de secours : l'adresse attend dans data-src (téléchargée seulement sans la voiture 3D, voir car360.js).
  const put = (img, url) => { if (img.hasAttribute('data-src')) img.dataset.src = url; else img.src = url; };
  if (true) document.querySelectorAll('.car').forEach((car, i) => {   // décor de saison autour de la voiture
    const side = i === 0 ? 'front' : 'rear', p = i === 0 ? 'f' : 'r', base = car.querySelector('.base');
    const twk = new Image(); twk.className = 'twk'; twk.alt = '';
    if (base.hasAttribute('data-src')) twk.dataset.src = dir + side + '-twinkle.webp' + v; else twk.src = dir + side + '-twinkle.webp' + v;
    put(base, dir + side + '-off.webp' + v); base.after(twk);
  });
  if (THEMES[THEME].tail) document.querySelectorAll('.lamp[data-id^="r:tail-"]').forEach(l => put(l, dir + l.dataset.id.slice(2) + '.webp' + v));
  if (THEMES[THEME].interior) document.querySelectorAll('.lamp[data-id$=":interior"]').forEach(l => put(l, dir + (l.dataset.id[0] === 'f' ? 'front' : 'rear') + '-interior.webp' + v));
  if (THEMES[THEME].drl) document.querySelectorAll('.lamp[data-id^="f:drl-"]').forEach(l => put(l, dir + l.dataset.id.slice(2) + '.webp' + v));
  MAP.gL = ['f:drl-screenRight', 'r:tail-screenLeft']; MAP.gR = ['f:drl-screenLeft', 'r:tail-screenRight'];
  document.querySelectorAll('[data-theme-only]').forEach(b => { b.hidden = b.dataset.themeOnly !== THEME; });
  const hint = document.querySelector('.hint');
  if (hint) hint.textContent = THEMES[THEME][document.documentElement.lang === 'en' ? 'en' : 'label'];
}
const lamps = [...document.querySelectorAll('.lamp')];
const buttons = [...document.querySelectorAll('.pbtn')];
const state = new Set();
let showTimer = null, playing = null;
// Clignotants et warning : rythme d'un vrai clignotant (~1,5 Hz), piloté ici plutôt qu'en animation CSS (Safari sur
// iPhone n'anime pas l'opacité de ces calques en mode « plus-lighter » : ils restaient allumés sans clignoter).
let blinking = new Set(), blinkPhase = true;
setInterval(() => {
  if (!blinking.size) { blinkPhase = true; return; }
  blinkPhase = !blinkPhase;
  for (const l of lamps) if (blinking.has(l.dataset.id)) l.classList.toggle('on', blinkPhase);
}, 340);
function render() {
  const lit = new Set(), blink = new Set(), dim = new Set();
  for (const k of state) {
    // Comme dans l'app : le feu de jour et le feu arrière s'atténuent du côté qui clignote.
    if (k === 'hazard') { ['indL', 'indR'].forEach(s => { MAP[s].forEach(id => blink.add(id)); DIM[s].forEach(id => dim.add(id)); }); continue; }
    // Pendant un show, un clignotant reste allumé fixe le temps du pas (comme dans l'app) ; à la main, il clignote.
    if ((k === 'indL' || k === 'indR') && !playing) { MAP[k].forEach(id => blink.add(id)); DIM[k].forEach(id => dim.add(id)); continue; }
    (MAP[k] || []).forEach(id => lit.add(id));
  }
  blinking = blink;
  for (const l of lamps) {
    l.classList.toggle('on', lit.has(l.dataset.id) || (blink.has(l.dataset.id) && blinkPhase));
    l.classList.toggle('dim', dim.has(l.dataset.id));
  }
  for (const b of buttons) {
    const on = b.dataset.show ? playing === b.dataset.show : state.has(b.dataset.l);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  }
  dispatchEvent(new CustomEvent('demo-change', { detail: { on: [...state], playing } }));
}
// Pas des shows de l'app (Shows/LightShow.swift) : [durée en temps, feux allumés], au même tempo.
const SHOWS = {
  // « Lancer un show » : le mélange de la démo d'origine (un pas toutes les 420 ms)
  mix: { bpm: 60000 / 420, steps: [[1, ['drl', 'tail', 'inside']], [1, ['drl', 'tail', 'low', 'inside']],
    [1, ['drl', 'tail', 'low', 'high', 'fog', 'inside']], [1, []], [1, ['drl', 'high', 'brake', 'inside']], [1, []],
    [1, ['drl', 'high', 'brake', 'inside']], [1, ['drl', 'tail']]] },
  // Shows des thèmes : « Hanté » (Halloween, les feux grésillent) et « Guirlande » (Noël, gauche / droite)
  hante: { bpm: 120, steps: [[0.125, ["drl"]], [0.125, []], [0.25, ["drl", "inside"]], [0.125, ["drl"]], [0.25, ["drl", "inside"]], [0.125, ["inside"]], [0.25, ["drl", "inside"]], [0.5, ["inside"]], [0.75, []], [0.25, ["tail"]], [0.5, ["drl", "inside"]], [0.5, ["drl"]], [0.75, ["drl", "tail", "inside"]], [0.125, ["high", "inside"]], [0.25, ["drl", "inside"]], [0.25, ["drl", "tail"]], [0.125, ["drl"]], [0.5, ["inside"]], [0.5, ["drl", "high"]], [0.125, ["drl", "tail", "high"]], [0.5, ["tail"]], [0.5, []], [0.25, ["drl", "high", "inside"]], [0.125, ["drl"]], [0.5, ["drl", "tail"]], [0.25, ["tail"]], [0.75, ["drl", "inside"]], [0.125, ["tail", "inside"]]] },
  ruban: { bpm: 60, steps: [[1.5, ["drl", "inside"]], [0.5, ["inside"]], [1.5, ["drl", "inside"]], [0.5, ["drl"]], [1, ["drl", "inside", "tail"]], [1, ["inside"]]] },
  printemps: { bpm: 100, steps: [[1, ["drl"]], [1, ["drl", "low"]], [1, ["drl", "inside"]], [1, ["tail", "inside"]], [1, ["tail"]], [1, ["tail", "brake"]], [1, ["drl", "tail", "inside"]], [1, []]] },
  compte: { bpm: 120, steps: [[0.4, ["high", "inside"]], [0.6, []], [0.364, ["high", "inside"]], [0.546, []], [0.328, ["high", "inside"]], [0.492, []], [0.292, ["high", "inside"]], [0.438, []], [0.256, ["high", "inside"]], [0.384, []], [0.22, ["high", "inside"]], [0.33, []], [0.184, ["high", "inside"]], [0.276, []], [0.148, ["high", "inside"]], [0.222, []], [0.112, ["high", "inside"]], [0.168, []], [0.076, ["high", "inside"]], [0.114, []], [0.25, ["drl", "low", "high", "fog", "tail", "brake", "inside"]], [0.25, []], [0.25, ["drl", "low", "high", "fog", "tail", "brake", "inside"]], [0.25, []], [0.25, ["drl", "low", "high", "fog", "tail", "brake", "inside"]], [0.25, []], [0.25, ["drl", "low", "high", "fog", "tail", "brake", "inside"]], [0.25, []], [2, ["drl", "low", "fog", "tail", "inside"]], [1, []]] },
  coeur: { bpm: 60, steps: [[0.2, ["drl", "tail", "brake"]], [0.15, ["drl"]], [0.25, ["drl", "tail", "brake", "inside"]], [1.4, ["drl"]]] },
  guirlande: { bpm: 120, steps: [[0.5, ["gL", "inside", "high"]], [0.5, ["gR", "inside"]], [0.5, ["gL", "inside"]], [0.5, ["gR", "inside"]], [0.5, ["gL", "inside", "high"]], [0.5, ["gR", "inside"]], [0.5, ["gL", "inside"]], [0.5, ["gR", "inside"]]] },
  pulsation: { bpm: 120, steps: [[0.25, ['high', 'low', 'inside']], [0.75, []]] },
  double: { bpm: 120, steps: [[0.25, ['high', 'inside']], [0.25, []], [0.25, ['high', 'inside']], [1.25, []]] },
  bienvenue: { bpm: 100, steps: [[1, ['inside']], [1, ['drl', 'inside']], [1, ['drl', 'tail', 'inside']],
    [1, ['drl', 'tail', 'fog', 'inside']], [1, ['drl', 'tail', 'fog', 'low', 'inside']],
    [0.5, ['drl', 'tail', 'fog', 'low', 'high', 'brake', 'inside']], [0.5, ['drl', 'tail', 'low', 'inside']],
    [0.5, ['drl', 'tail', 'fog', 'low', 'high', 'brake', 'inside']], [0.5, ['drl', 'tail', 'low', 'inside']],
    [2, ['drl', 'tail', 'low', 'inside']], [1, []]] },
};
Object.assign(SHOWS, {"quatre": {"nom": "Quatre temps", "style": "Tech house", "bpm": 128, "steps": [[0.5, ["drl", "high", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]]], "rows": ["high", "brake", "reverse", "tail"]}, "tunnel": {"nom": "Tunnel", "style": "Techno", "bpm": 140, "steps": [[0.5, ["drl", "high"]], [0.5, ["drl", "low"]], [0.5, ["drl", "high"]], [0.5, ["drl", "tail"]], [0.5, ["drl", "high"]], [0.5, ["drl", "brake"]], [0.5, ["drl", "high"]], [0.5, ["drl", "reverse"]], [0.5, ["drl", "high"]], [0.5, ["drl", "low"]], [0.5, ["drl", "high"]], [0.5, ["drl", "tail"]], [0.5, ["drl", "high"]], [0.5, ["drl", "brake"]], [0.5, ["drl"]], [0.5, ["drl"]]], "rows": ["high", "low", "tail", "brake", "reverse"]}, "drill": {"nom": "Drill", "style": "Drill", "bpm": 140, "steps": [[0.5, ["drl", "high", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "inside", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "inside", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "low"]], [0.5, ["drl", "high", "low"]], [0.5, ["drl", "inside", "low"]], [0.5, ["drl", "reverse", "low"]], [0.5, ["drl", "brake", "low"]], [0.5, ["drl", "reverse", "low"]], [0.5, ["drl"]], [0.5, ["drl"]]], "rows": ["high", "inside", "brake", "reverse", "tail", "low"]}, "montagem": {"nom": "Montagem", "style": "Funk brésilien", "bpm": 130, "steps": [[0.5, ["drl", "high", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "brake", "tail"]], [0.5, ["drl", "reverse", "tail"]], [0.5, ["drl", "high", "tail"]], [0.5, ["drl", "brake", "tail"]]], "rows": ["high", "brake", "reverse", "tail"]}, "phonk": {"nom": "Phonk", "style": "Phonk", "bpm": 150, "steps": [[0.5, ["drl", "high"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "indR"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "high"]], [0.5, ["drl", "indR"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "indR"]], [0.5, ["drl", "high"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "indR"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "brake"]], [0.5, ["drl", "indR"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "indR"]]], "rows": ["high", "indL", "indR", "brake"]}, "reggaeton": {"nom": "Reggaeton", "style": "Reggaeton", "bpm": 95, "steps": [[0.5, ["drl", "high"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "high", "indL"]], [0.5, ["drl", "indL", "brake"]], [0.5, ["drl", "high", "indL"]], [0.5, ["drl", "indR"]], [0.5, ["drl", "high", "indR"]], [0.5, ["drl", "indR", "brake"]], [0.5, ["drl", "high"]], [0.5, ["drl", "indL"]], [0.5, ["drl", "high", "indL"]], [0.5, ["drl", "indL", "brake"]], [0.5, ["drl", "high"]], [0.5, ["drl", "brake"]], [0.5, ["drl", "high"]], [0.5, ["drl", "brake"]]], "rows": ["high", "indL", "indR", "brake"]}});   // shows de la refonte du 13/11/2026 (site/_refonte.py) : 16 demi-temps, une ligne par feu
const BASE = document.querySelector('.stage') ? ['drl', 'tail', 'low'] : [];   // au repos : feux de jour, feux arrière et croisement (la voiture arrive phares allumés)
function stopShow() { clearTimeout(showTimer); showTimer = null; playing = null; state.clear(); BASE.forEach(k => state.add(k)); render(); }
function startShow(name) {
  stopShow();
  playing = name;
  const { bpm, steps } = SHOWS[name];
  let i = 0;
  const next = () => {
    const [beats, on] = steps[i++ % steps.length];
    state.clear(); on.forEach(k => state.add(k)); render();
    dispatchEvent(new CustomEvent('demo-step', { detail: { name, i: (i - 1) % steps.length } }));
    showTimer = setTimeout(next, beats * 60000 / bpm);
  };
  next();
}
// Comme dans l'app : « Basculer » (un appui allume, un autre éteint) ou « Maintenir » (allumé tant qu'on appuie).
// Retour immédiat dès qu'on pose le doigt (classe press) ; en Basculer, le feu change au relâchement, comme un vrai bouton.
let hold = false;
const modes = [...document.querySelectorAll('.modeseg button')];
modes.forEach(m => m.addEventListener('click', () => {
  hold = m.dataset.m === 'hold';
  modes.forEach(x => x.classList.toggle('on', x === m));
  stopShow();
}));
for (const b of buttons) {
  b.addEventListener('pointerdown', e => {
    if (e.button) return;
    b.classList.add('press');
    if (!hold || b.dataset.show) return;
    // Le doigt doit rester un instant : en faisant défiler la page, il ne fait que passer sur les pastilles.
    b._t = setTimeout(() => { if (showTimer) stopShow(); state.add(b.dataset.l); render(); b._on = true; }, 90);
  });
  const up = () => {
    b.classList.remove('press');
    clearTimeout(b._t);
    if (b._on) { b._on = false; state.delete(b.dataset.l); render(); }
  };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, up));
  b.addEventListener('click', () => {
    if (b.dataset.show) { playing === b.dataset.show ? stopShow() : startShow(b.dataset.show); return; }
    if (hold) return;
    const k = b.dataset.l;
    if (showTimer) stopShow();
    state.has(k) ? state.delete(k) : state.add(k);
    render();
  });
}
if (document.querySelector('.stage')) { state.add('drl'); state.add('tail'); state.add('low'); }   // à l'arrivée : feux de jour, feux arrière et croisement
render();
// Pour l'accueil (refonte.js) : lancer / arrêter un show, lire et poser les feux allumés.
window.__demo = { shows: SHOWS, start: startShow, stop: stopShow, playing: () => playing, get: () => [...state],
  set: list => { if (showTimer) stopShow(); state.clear(); list.forEach(k => state.add(k)); render(); } };

// Animations du thème (neige / chauves-souris et brume), dessinées par-dessus la voiture.
const fx = document.querySelector('.fx');
if (THEME && THEME !== 'sunset-city' && fx && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const g = fx.getContext('2d');
  let W = 0, H = 0, visible = true;
  const size = () => { const r = fx.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; fx.width = W * d; fx.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(fx);
  const flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2, v: 0.04 + Math.random() * 0.08, p: Math.random() * 6.3 }));
  const bats = [{ x: -0.1, y: 0.12, s: 1, v: 0.06 }, { x: -0.6, y: 0.2, s: 0.7, v: 0.045 }, { x: 1.4, y: 0.08, s: 0.85, v: -0.05 }];
  const bursts = [];
  const fogs = Array.from({ length: 6 }, (_, i) => ({ x: i / 6, r: 0.25 + Math.random() * 0.2, v: 0.008 + Math.random() * 0.01 }));
  const bat = (x, y, s, flap) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, 0);
    [[-8, -6 * flap], [-16, -10 * flap], [-22, -2], [-14, 0], [-8, 4], [0, 2], [8, 4], [14, 0], [22, -2], [16, -10 * flap], [8, -6 * flap]].forEach(([a, b]) => g.lineTo(a, b));
    g.closePath(); g.fillStyle = 'rgba(12,5,14,.92)'; g.fill(); g.restore();
  };
  let last = performance.now();
  const frame = now => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (visible && W) {
      g.clearRect(0, 0, W, H);
      if (THEME === 'octobre-rose' || THEME === 'paques') {
        for (const f of flakes) {
          f.y += f.v * dt * 0.6; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
          const x = (f.x + Math.sin(now / 1000 * 0.9 + f.p) * 0.025) * W, y = f.y * H;
          g.save(); g.translate(x, y); g.rotate(now / 1000 * 1.5 + f.p); g.beginPath(); g.ellipse(0, 0, f.r * 2.4, f.r * 1.2, 0, 0, 6.3);
          g.fillStyle = THEME === 'paques' ? (f.p > 3.1 ? 'rgba(255,245,250,.85)' : 'rgba(255,170,200,.85)') : 'rgba(255,80,160,.8)';
          g.fill(); g.restore();
        }
      } else if (THEME === 'nouvel-an') {
        // dans le ciel : au-dessus des toits et entre les deux voitures
        if (Math.random() < dt * 1.1) bursts.push({ x: [0.5, 0.04, 0.96, 0.25, 0.75][Math.floor(Math.random() * 5)] + (Math.random() - 0.5) * 0.06,
          y: 0.03 + Math.random() * 0.1, t: 0,
          c: ['255,210,90', '255,120,80', '160,220,255', '255,255,255'][Math.floor(Math.random() * 4)] });
        for (const b of bursts) {
          b.t += dt; const r = Math.min(b.t / 1.2, 1), a = Math.max(0, 1 - b.t / 1.6);
          g.strokeStyle = 'rgba(' + b.c + ',' + a + ')'; g.lineWidth = 1.6; g.lineCap = 'round';
          for (let i = 0; i < 24; i++) {                 // traînées lumineuses qui s'ouvrent puis retombent
            const ang = i / 24 * 6.283, d = r * 0.07 * W, fall = b.t * b.t * 14;
            g.beginPath(); g.moveTo(b.x * W + Math.cos(ang) * d * 0.55, b.y * H + Math.sin(ang) * d * 0.55 + fall);
            g.lineTo(b.x * W + Math.cos(ang) * d, b.y * H + Math.sin(ang) * d + fall); g.stroke();
          }
        }
        for (let i = bursts.length - 1; i >= 0; i--) if (bursts[i].t > 1.6) bursts.splice(i, 1);
      } else if (THEME === 'saint-valentin') {
        for (const f of flakes) {                      // petits cœurs qui montent doucement
          f.y -= f.v * dt * 0.5; if (f.y < -0.03) { f.y = 1.03; f.x = Math.random(); }
          const x = (f.x + Math.sin(now / 1000 * 0.8 + f.p) * 0.02) * W, y = f.y * H, s = f.r * 1.6;
          g.save(); g.translate(x, y); g.scale(s / 10, s / 10); g.beginPath();
          g.moveTo(0, 3); g.bezierCurveTo(-10, -4, -5, -12, 0, -6); g.bezierCurveTo(5, -12, 10, -4, 0, 3);
          g.fillStyle = f.p > 3.1 ? 'rgba(255,60,90,.8)' : 'rgba(255,150,180,.75)'; g.fill(); g.restore();
        }
      } else if (THEME === 'noel') {
        g.fillStyle = 'rgba(255,255,255,.85)';
        for (const f of flakes) {
          f.y += f.v * dt; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
          const x = (f.x + Math.sin(now / 1000 * 1.2 + f.p) * 0.01) * W;
          g.beginPath(); g.arc(x, f.y * H, f.r, 0, 6.3); g.fill();
        }
      } else {
        for (const f of fogs) {
          f.x += f.v * dt; if (f.x > 1.3) f.x = -0.3;
          const gr = g.createRadialGradient(f.x * W, H * 0.95, 0, f.x * W, H * 0.95, f.r * H);
          gr.addColorStop(0, 'rgba(150,70,40,.22)'); gr.addColorStop(1, 'rgba(150,70,40,0)');
          g.fillStyle = gr; g.fillRect(0, 0, W, H);
        }
        for (const b of bats) {
          b.x += b.v * dt; if (b.v > 0 && b.x > 1.15) b.x = -0.15; if (b.v < 0 && b.x < -0.15) b.x = 1.15;
          bat(b.x * W, (b.y + Math.sin(now / 300 + b.s * 9) * 0.02) * H, b.s * Math.max(W / 900, 0.55), Math.abs(Math.sin(now / 70 + b.s * 5)) * 0.8 + 0.2);
        }
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
