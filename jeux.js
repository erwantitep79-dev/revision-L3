/* Révisions — jeux de l'arène (V3.5). Jeux originaux branchés sur les cours : chaque coup se gagne avec une bonne réponse,
   et chaque réponse compte dans la mémorisation comme dans un round (api.noter).
   BÉTON : poser des blocs ; une réponse fausse livre un bloc fissuré qu'il faut réparer.
   CAPRA : traverser de dalle en dalle ; la cagnotte est à l'abri ou en jeu à chaque refuge.
   LE VIDEUR : envoyer chaque carte vers la bonne porte, contre la montre.
   LA TOUR : construire une définition étage par étage ; un bloc mal aligné est coupé.
   Aucune mise ni argent : seulement des points et des trèfles. Sons et musiques fabriqués ici (Web Audio). */
(function () {
'use strict';
const J = window.RVJEUX = {}, BIX = window.BIX;
let A = null, G = null, raf = 0, last = 0;
J.init = api => { A = api; };
const $ = id => document.getElementById(id), esc = s => A.esc(s);
/* Texte affiché : échappé, avec les espaces insécables du français (pas de « ? » seul en début de ligne) */
const txt = s => esc(s).replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const melange = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const calme = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const ROSE = '#ff2e93', ROSE2 = '#ff7ab8', NOIR = '#0b080d', BLANC = '#fff6fb', OR = '#ffd34d';
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

J.LISTE = [
  { id: 'beton', nom: 'BÉTON', sous: 'Gagne tes blocs, coule tes lignes', aide: ['Touche une pièce fermée : une question s\'ouvre. Bonne réponse, la pièce est à toi.', 'Glisse-la sur la grille. Une ligne ou une colonne pleine disparaît.', 'Mauvaise réponse : le bloc est fissuré et bloque ses lignes. Touche-le plus tard pour le réparer.', '5 bonnes réponses de suite : une dynamite.'] },
  { id: 'capra', nom: 'CAPRA', sous: 'Traverse le ravin, choisis tes risques', aide: ['Saute sur la dalle qui porte la bonne réponse. Les autres cassent.', 'Tous les 5 sauts, un refuge : mets ta cagnotte à l\'abri, ou laisse-la en jeu pour que la suite rapporte plus.', 'Une chute : tu perds la cagnotte en jeu et une vie. Tu en as trois.', 'La brume monte : ne traîne pas.'] },
  { id: 'videur', nom: 'LE VIDEUR', sous: 'Trie à l\'entrée du club, vite', aide: ['Chaque carte doit entrer par la bonne porte. Touche la porte, ou glisse la carte.', 'Bonne porte : du temps en plus. Mauvaise porte : du temps en moins, et la réponse s\'affiche.', 'Les bonnes réponses de suite multiplient les points.'] },
  { id: 'tour', nom: 'LA TOUR', sous: 'Construis tes définitions, étage par étage', aide: ['Un mot s\'affiche. Choisis le morceau qui continue sa définition.', 'Au moment où tu touches, le bloc tombe : vise juste. Ce qui dépasse est coupé, et la tour devient plus fine.', 'Mauvais morceau, ou bloc à côté : une vie en moins. Tu en as trois.', 'Une définition complète pose un étage en or et élargit la tour.'] }
];
const INFO = id => J.LISTE.find(x => x.id === id);

/* ---------- Son : petits instruments, aucune donnée enregistrée ---------- */
const SON = (() => {
  let ac = null, out = null, seq = null;
  const ouvre = () => { if (!A.son()) return null; const K = window.AudioContext || window.webkitAudioContext; if (!K) return null; try { if (!ac) { ac = new K(); out = ac.createGain(); out.gain.value = 0.55; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); } catch (e) { return null; } return ac; };
  function note(f, d, o) {
    if (!ouvre()) return; o = o || {}; const t = o.at || ac.currentTime + (o.dans || 0), os = ac.createOscillator(), g = ac.createGain();
    os.type = o.type || 'triangle'; os.frequency.setValueAtTime(f, t); if (o.vers) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.vers), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.22, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    os.connect(g); g.connect(out); os.start(t); os.stop(t + d + 0.03);
  }
  function bruit(d, o) {
    if (!ouvre()) return; o = o || {}; const t = o.at || ac.currentTime, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = o.type || 'lowpass'; f.frequency.value = o.f || 900; g.gain.value = o.vol || 0.25; s.connect(f); f.connect(g); g.connect(out); s.start(t);
  }
  const GAMME = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22], hz = m => 440 * Math.pow(2, (m - 69) / 12);
  /* Musiques originales : une basse, un arpège, une percussion ; 16 pas en boucle */
  const MUS = {
    beton: { bpm: 92, racine: 41, basse: [0, , , 0, , , 3, , 5, , , 5, , 3, , ,], arp: [, , 4, , 2, , 5, , , , 4, , 6, , 5, ,], coup: [0, 6, 8, 14], cl: [4, 12] },
    capra: { bpm: 112, racine: 45, basse: [0, , 0, , , 0, , , 7, , 5, , , 3, , ,], arp: [2, , 4, , 5, , 4, , 6, , 5, , 4, , 2, ,], coup: [0, 4, 8, 12], cl: [4, 12] },
    tour: { bpm: 104, racine: 40, basse: [0, , , 5, , , 7, , 0, , , 3, , 5, , ,], arp: [2, , , 4, , 5, , , 6, , 4, , , 5, , ,], coup: [0, 7, 8, 11], cl: [4, 12, 15] },
    videur: { bpm: 124, racine: 43, basse: [, , 0, , , , 0, 3, , , 0, , , , 5, 3], arp: [, 5, , , 4, , 6, , , 5, , 7, , , 4, ,], coup: [0, 4, 8, 12], cl: [4, 12] }
  };
  function musique(id) {
    stop(); if (!A.son() || !ouvre()) return; const M = MUS[id], pas = 60 / M.bpm / 4; let k = 0, tt = ac.currentTime + 0.1;
    seq = setInterval(() => {
      if (!ac || document.hidden) { tt = ac ? ac.currentTime + 0.1 : 0; return; }
      while (tt < ac.currentTime + 0.18) {
        const i = k % 16, mes = Math.floor(k / 16) % 4, dec = [0, 0, -4, -2][mes];
        if (M.basse[i] != null) note(hz(M.racine + dec + M.basse[i]), pas * 1.9, { type: 'sine', vol: 0.2, at: tt });
        if (M.arp[i] != null) note(hz(M.racine + 24 + dec + GAMME[M.arp[i]]), pas * 1.6, { type: 'triangle', vol: 0.035, at: tt });
        if (M.coup.includes(i)) note(120, 0.12, { type: 'sine', vers: 42, vol: 0.26, at: tt });
        if (M.cl.includes(i)) bruit(0.09, { type: 'highpass', f: 1800, vol: 0.05, at: tt });
        if (i % 2) bruit(0.025, { type: 'highpass', f: 6500, vol: 0.025, at: tt });
        k++; tt += pas;
      }
    }, 60);
  }
  function stop() { if (seq) clearInterval(seq); seq = null; }
  const gam = n => hz(69 + GAMME[clamp(n, 0, 9)]);
  return {
    ouvre, musique, stop,
    ok: s => { note(gam(s), 0.16, { vol: 0.2 }); note(gam(s + 2), 0.26, { vol: 0.18, dans: 0.07 }); },
    ko: () => { note(170, 0.26, { type: 'sawtooth', vers: 82, vol: 0.12 }); },
    pose: () => { bruit(0.07, { f: 520, vol: 0.4 }); note(96, 0.1, { type: 'sine', vers: 58, vol: 0.3 }); },
    ligne: n => { for (let i = 0; i < 4 + n; i++) note(gam(i), 0.22, { vol: 0.15, dans: i * 0.055 }); bruit(0.3, { type: 'highpass', f: 2600, vol: 0.07 }); },
    saut: () => note(280, 0.18, { type: 'sine', vers: 620, vol: 0.16 }),
    chute: () => note(520, 0.7, { type: 'sine', vers: 70, vol: 0.18 }),
    coffre: () => [0, 2, 4, 5, 7].forEach((x, i) => note(gam(x), 0.3, { vol: 0.14, dans: i * 0.08 })),
    boom: () => { bruit(0.5, { f: 380, vol: 0.6 }); note(80, 0.4, { type: 'sine', vers: 30, vol: 0.4 }); },
    clic: () => note(520, 0.05, { type: 'square', vol: 0.04 }), tic: () => note(1250, 0.03, { type: 'square', vol: 0.03 })
  };
})();
J.SON = SON;

/* ---------- Questions courtes ---------- */
const court = x => String(x).length <= 46;
const jouable = it => it.type === 'classement' ? true : it.type === 'notion' && !!((it.j && it.j.l.length) || it.vf || (court(it.a) && it.l.filter(court).length >= 2));
J.jouable = jouable;
function carte(it) {
  if (it.type === 'classement') { const autres = melange(it.cats.map((c, i) => i).filter(i => i !== it.c)).slice(0, 2); return { it, cons: it.set, q: it.x, opts: melange([it.c].concat(autres)).map(i => ({ t: it.cats[i], ok: i === it.c })), rep: it.cats[it.c] }; }
  const f = []; if (it.j && it.j.l.length) f.push('j', 'j', 'j'); if (it.vf) f.push('vf'); if (!f.length) f.push('q');
  const k = pick(f);
  if (k === 'vf') return { it, cons: 'Vrai ou faux ?', q: it.vf, opts: [{ t: 'Vrai', ok: it.vfv }, { t: 'Faux', ok: !it.vfv }], rep: it.vfv ? 'Vrai' : 'Faux' };
  const q = k === 'j' ? it.j.q : it.q, a = k === 'j' ? it.j.a : it.a, l = k === 'j' ? it.j.l : it.l.filter(court);
  return { it, cons: '', q, opts: melange([{ t: a, ok: true }].concat(melange(l).slice(0, 2).map(t => ({ t, ok: false })))), rep: a };
}
function suivante() {
  const i = G.err.findIndex(e => G.n >= e.at); if (i >= 0) return carte(G.err.splice(i, 1)[0].it);
  if (!G.file.length) { G.file = A.choisir(G.s, 14, new Set(G.vus.slice(-24)), jouable); if (!G.file.length) { G.vus = []; G.file = A.choisir(G.s, 14, new Set(), jouable); } }
  const it = G.file.shift(); if (!it) return null; G.vus.push(it.id); return carte(it);
}
/* Enregistre la réponse : mémoire, série, trèfles. rejouer = reposer la question plus tard dans la partie */
function noter(q, ok, rejouer) {
  A.noter(q.it, ok ? 3 : 1); G.n++; G.actif = Date.now();
  if (ok) { G.ok++; G.serie++; G.best = Math.max(G.best, G.serie); const t = 1 + (G.serie >= 5 ? 1 : 0); G.tr += t; A.trefles(t); SON.ok(Math.min(7, G.serie - 1)); }
  else { G.serie = 0; if (!G.rate.some(x => x.id === q.it.id)) G.rate.push({ id: q.it.id, rep: q.rep, q: q.q }); if (rejouer !== false) G.err.push({ it: q.it, at: G.n + 4 }); SON.ko(); }
  majTete();
}
const mult = () => 1 + Math.min(6, Math.floor(G.serie / 3)) * 0.5;

/* ---------- Cadre commun ---------- */
const SVGSON = on => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z"/>${on ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
function cadre(cls, corps) {
  A.app.innerHTML = `<div class="jeu j-${cls}" id="jeu"><header class="jh"><button class="jb" data-j="quitter" aria-label="Arrêter la partie">✕</button><div class="jsc"><b id="jscore">0</b><span id="jsub">Record ${fmt(A.record(G.id))}</span></div><div class="jco" id="jcombo" aria-live="polite"></div><button class="jb" data-j="son" aria-label="Son">${SVGSON(A.son())}</button></header><div class="jscene" id="jscene"><canvas id="jcv" aria-hidden="true"></canvas>${corps || ''}</div></div>`;
  taille(); window.scrollTo(0, 0);
}
function majTete() { const s = $('jscore'); if (s) s.textContent = fmt(G.score); const c = $('jcombo'); if (c) c.innerHTML = G.serie >= 2 ? `<b>${G.serie}</b> d'affilée${mult() > 1 ? ` · ×${String(mult()).replace('.', ',')}` : ''}` : ''; }
function taille() {
  const cv = $('jcv'), sc = $('jscene'); if (!cv || !sc) return;
  const d = Math.min(2.5, window.devicePixelRatio || 1), w = sc.clientWidth, h = sc.clientHeight; if (!w || !h) return;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; G.W = w; G.H = h; G.g = cv.getContext('2d'); G.g.setTransform(d, 0, 0, d, 0, 0); if (G.dispo) G.dispo();
}
window.addEventListener('resize', () => { if (G && $('jeu')) taille(); });
/* Particules, textes volants, secousse */
function eclats(x, y, n, col, v) { if (calme()) n = Math.min(n, 4); for (let i = 0; i < n && G.pt.length < 260; i++) { const a = Math.random() * 6.283, s = (0.3 + Math.random()) * (v || 160); G.pt.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, r: 2 + Math.random() * 3.6, l: 0.5 + Math.random() * 0.5, t: 0, col: col || pick([ROSE, ROSE2, BLANC]) }); } }
function volant(mot, x, y, o) { G.vo.push(Object.assign({ txt: mot, x, y, t: 0, l: 1.1, s: 24, col: BLANC }, o || {})); }
function secoue(f) { if (!calme()) G.sec = Math.max(G.sec, f); }
function fx(dt) {
  const g = G.g;
  G.pt = G.pt.filter(p => (p.t += dt) < p.l); G.pt.forEach(p => { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.t / p.l; g.fillStyle = p.col; g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }); g.globalAlpha = 1;
  G.vo = G.vo.filter(v => (v.t += dt) < v.l); G.vo.forEach(v => { const k = v.t / v.l, z = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(0.1, (k - 0.15)); g.save(); g.translate(v.x, v.y - 46 * k); g.scale(z, z); g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; g.font = `900 ${v.s}px Unbounded,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = v.s / 5; g.strokeStyle = NOIR; g.strokeText(v.txt, 0, 0); g.fillStyle = v.col; g.fillText(v.txt, 0, 0); g.restore(); });
}
function boucle(ts) {
  if (!G || !$('jcv')) { raf = 0; return; }
  const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts;
  if (G.g && !document.hidden) { G.t += dt; const g = G.g; g.save(); g.clearRect(0, 0, G.W, G.H); if (G.sec > 0.3) { g.translate((Math.random() - 0.5) * G.sec, (Math.random() - 0.5) * G.sec); G.sec *= Math.pow(0.002, dt); } G.image(dt); fx(dt); g.restore(); }
  raf = requestAnimationFrame(boucle);
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/* ---------- Écran de départ, fin de partie ---------- */
J.depart = function (id, s) {
  const I = INFO(id), subs = id === 'tour' ? A.matieres().filter(x => A.defs(x.id, 1).length) : A.matieres(), cur = subs.some(x => x.id === s) || s === 'tout' ? s : (A.defaut() || (subs[0] || {}).id);
  G = { id, s: cur, depart: true };
  A.app.innerHTML = `<div class="jeu jdep j-${id}" id="jeu"><header class="jh"><button class="jb" data-j="arene" aria-label="Retour à l'arène">✕</button><span></span><button class="jb" data-j="son" aria-label="Son">${SVGSON(A.son())}</button></header><div class="jd"><canvas id="jaff" class="jaff" width="330" height="190"></canvas><h1>${I.nom}</h1><p class="jsous">${esc(I.sous)}</p><p class="jrec">Record <b>${fmt(A.record(id))}</b></p>
    <div class="jmat" role="group" aria-label="Matière">${subs.map(x => `<button data-j="mat" data-s="${esc(x.id)}" aria-pressed="${x.id === cur}">${esc(x.court)}</button>`).join('')}${subs.length > 1 ? `<button data-j="mat" data-s="tout" aria-pressed="${cur === 'tout'}">Tout mélanger</button>` : ''}</div>
    <button class="jgo" data-j="jouer" id="primary">Jouer</button>
    ${id === 'capra' || id === 'tour' ? `<label class="jzen"><input type="checkbox" data-j="zen" ${A.zen() ? 'checked' : ''}> ${id === 'tour' ? 'Tranquille : la grue ne s\'accélère pas' : 'Sans la brume : pas de chrono'}</label>` : ''}
    <details class="jaide"><summary>Comment on joue</summary><ol>${I.aide.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details></div></div>`;
  J.affiche($('jaff'), id);
};
J.lancer = function (id, s) {
  G = { id, s, t: 0, n: 0, ok: 0, serie: 0, best: 0, score: 0, tr: 0, rate: [], err: [], file: [], vus: [], pt: [], vo: [], sec: 0, actif: Date.now(), t0: Date.now() };
  if (id === 'tour' ? !A.defs(s, 1).length : !A.choisir(s, 1, new Set(), id === 'videur' ? (it => it.type === 'classement') : jouable).length) { A.toast(id === 'tour' ? 'Pas encore de définitions dans cette matière.' : 'Pas encore de question courte dans cette matière.'); return J.depart(id, s); }
  SON.ouvre(); ({ beton, capra, videur, tour })[id](); SON.musique(id); last = 0; if (!raf) raf = requestAnimationFrame(boucle);
};
J.actif = () => !!(G && !G.depart && !G.fini);
J.matiere = () => (J.actif() && Date.now() - G.actif < 90000 ? (G.q && G.q.it ? G.q.it.s : G.s === 'tout' ? null : G.s) : null);
J.etat = () => G;
J.quitter = function () { SON.stop(); if (raf) cancelAnimationFrame(raf); raf = 0; G = null; };
function fin(raison) {
  if (!G || G.fini) return; G.fini = true; SON.stop();
  const rec = A.record(G.id), neuf = G.score > rec && G.score > 0, pc = G.n ? Math.round(G.ok / G.n * 100) : 0; A.finJeu(G.id, Math.round(G.score));
  if (neuf) SON.coffre();
  const titre = neuf ? 'Nouveau record !' : pc >= 90 && G.n >= 10 ? 'Goatesque.' : pc >= 70 ? 'Bien joué.' : 'On y retourne ?';
  setTimeout(() => {
    if (!G || !G.fini) return;
    A.app.innerHTML = `<div class="jeu jfin j-${G.id}" id="jeu"><header class="jh"><button class="jb" data-j="arene" aria-label="Retour à l'arène">✕</button><span></span><span></span></header><div class="jd"><canvas id="jbix" class="jbix" width="150" height="150"></canvas><p class="jrais">${esc(raison || '')}</p><h1>${titre}</h1><div class="jres"><b>${fmt(G.score)}</b><span>${neuf ? `ancien record : ${fmt(rec)}` : `record : ${fmt(rec)}`}</span></div>
      <div class="jkp"><div><b>${G.ok}/${G.n}</b><span>bonnes réponses</span></div><div><b>${G.best}</b><span>meilleure série</span></div><div><b>+${G.tr}</b><span>trèfles</span></div></div>
      <button class="jgo" data-j="rejouer" id="primary">Rejouer</button>${G.rate.length ? `<button class="jse" data-j="erreurs">${G.rate.length === 1 ? 'Réviser mon erreur' : `Réviser mes ${G.rate.length} erreurs`}</button>` : ''}<button class="jse" data-j="arene">Arène</button>
      ${G.rate.length ? `<h2>À revoir</h2><ul class="jrev">${G.rate.slice(0, 12).map(x => `<li><span>${txt(x.q)}</span><b>${txt(x.rep)}</b></li>`).join('')}</ul>` : ''}</div></div>`;
    BIX.portrait($('jbix'), A.tenue(), { hum: pc >= 60 ? 'joie' : '' }); window.scrollTo(0, 0);
  }, neuf ? 700 : 450);
}

/* Panneau de question (BÉTON) : question, réponses, correction. suite(ok) est appelée après la réponse. */
function panneau(q, o) {
  const b = $('jbas'); G.q = q; b.className = 'jbas ouvert';
  b.innerHTML = `<div class="jp"><div class="jk">${esc(o.titre || '')}${q.cons ? ` · ${txt(q.cons)}` : ''}</div><div class="jq">${txt(q.q)}</div><div class="jo n${q.opts.length}">${q.opts.map((x, i) => `<button data-j="rep" data-i="${i}">${txt(x.t)}</button>`).join('')}</div></div>`;
  G.rep = i => {
    G.rep = null; const x = q.opts[i], bs = b.querySelectorAll('[data-j=rep]'); bs.forEach((y, k) => { y.disabled = true; if (q.opts[k].ok) y.classList.add('ok'); else if (k === i) y.classList.add('ko'); else y.classList.add('off'); });
    noter(q, x.ok, false);
    const ferme = () => { b.className = 'jbas'; b.innerHTML = ''; G.q = null; G.suite = null; o.suite(x.ok); };
    if (x.ok) setTimeout(() => { if (G && $('jbas') === b) ferme(); }, 480);
    else { b.querySelector('.jp').insertAdjacentHTML('beforeend', `<div class="jex"><b>${txt(q.rep)}</b> ${txt(q.it.e || '')}</div><button class="jgo petit" data-j="suite" id="primary">Compris</button>`); G.suite = ferme; }
  };
}

/* ================= BÉTON ================= */
const FORMES = [[1, ['1']], [2, ['11']], [2, ['1', '1']], [2, ['111']], [2, ['1', '1', '1']], [2, ['10', '11']], [2, ['01', '11']], [2, ['11', '10']], [2, ['11', '01']], [3, ['11', '11']], [1, ['1111']], [1, ['1', '1', '1', '1']], [2, ['111', '010']], [2, ['010', '111']], [2, ['10', '11', '10']], [2, ['01', '11', '01']], [1, ['110', '011']], [1, ['011', '110']], [1, ['100', '111']], [1, ['001', '111']], [1, ['111', '100']], [1, ['111', '001']], [1, ['11', '11', '11']], [1, ['111', '111']], [1, ['010', '111', '010']]]
  .map(([p, f]) => ({ p, c: f.flatMap((l, y) => [...l].map((v, x) => (v === '1' ? [x, y] : null)).filter(Boolean)), w: f[0].length, h: f.length }));
const TEINTES = [['#ff2e93', '#ff86c0', '#b50f60'], ['#ff5fae', '#ffa9d3', '#c42c78'], ['#d6187a', '#ff5fae', '#8a0a4c'], ['#ff86c0', '#ffd0e6', '#cf4d8f']];
function beton() {
  const N = 7; G.N = N; G.gr = Array.from({ length: N }, () => Array(N).fill(null)); G.fis = {}; G.gid = 0; G.poses = 0; G.lignes = 0; G.dyn = 0; G.pieces = []; G.drag = null; G.eff = []; G.mode = '';
  cadre('beton', `<div class="jbas" id="jbas"></div><div class="joutils" id="joutils"></div>`);
  const libre = (f, x, y) => f.c.every(([a, b]) => x + a >= 0 && x + a < N && y + b >= 0 && y + b < N && !G.gr[y + b][x + a]);
  const place = f => { for (let y = 0; y <= N - f.h; y++) for (let x = 0; x <= N - f.w; x++) if (libre(f, x, y)) return true; return false; };
  /* Plus la partie avance, plus les grosses pièces sont fréquentes */
  const tire = () => { const d = Math.min(1, G.lignes / 25) * 0.55, po = f => f.p * (1 + (f.c.length - 2) * d), tot = FORMES.reduce((a, f) => a + po(f), 0); let r = Math.random() * tot; for (const f of FORMES) if ((r -= po(f)) < 0) return f; return FORMES[0]; };
  function livre() { let best = null, bn = -1; for (let e = 0; e < 14; e++) { const p = [tire(), tire(), tire()], n = p.filter(place).length; if (n > bn) { bn = n; best = p; } if (n >= 2) break; } G.pieces = best.map(f => ({ f, et: 'ferme', tt: rnd(4), arr: 0 })); }
  G.dispo = () => {
    const H = G.H, W = G.W, bas = clamp(H * 0.24, 118, 190); G.c = Math.floor(Math.min((W - 24) / N, (H - bas - 26) / N, 64)); G.bw = G.c * N; G.bx = Math.round((W - G.bw) / 2); G.th = clamp(H - G.bw - 74, 92, 142); G.by = Math.round(Math.max(8, (H - G.bw - 16 - G.th - 48) / 2)); G.ty = G.by + G.bw + 16; G.tw = Math.min(W - 20, 420) / 3; G.tx = (W - G.tw * 3) / 2;
    const p = $('jbas'); if (p) p.style.setProperty('--haut', Math.max(0, G.by + G.bw * 0.52) + 'px');
  };
  const outils = () => { const o = $('joutils'); if (o) o.innerHTML = `<button data-j="dyn" class="${G.mode === 'dyn' ? 'on' : ''}" ${G.dyn ? '' : 'disabled'} aria-label="Dynamite : ${G.dyn}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8" y="9" width="8" height="12" rx="2" fill="#ff2e93"/><path d="M12 9c0-4 3-3 4-6" stroke="#ffd34d" stroke-width="2" fill="none" stroke-linecap="round"/></svg> ${G.dyn}</button><span>${G.mode === 'dyn' ? 'Touche la grille : un carré de 3 × 3 saute' : G.lignes + (G.lignes > 1 ? ' lignes coulées' : ' ligne coulée')}</span>`; };
  const casePx = (x, y) => [G.bx + x * G.c, G.by + y * G.c];
  function bloc(x, y, c, cel, a) {
    const g = G.g, T = TEINTES[cel.tt || 0], m = Math.max(1, c * 0.035), r = c * 0.2; g.globalAlpha = a == null ? 1 : a;
    if (cel.k === 'fis') { g.fillStyle = '#4b4250'; rr(g, x + m, y + m, c - 2 * m, c - 2 * m, r); g.fill(); g.fillStyle = '#655a6b'; rr(g, x + m, y + m, c - 2 * m, (c - 2 * m) * 0.42, r); g.fill(); g.strokeStyle = '#1b151f'; g.lineWidth = Math.max(1.4, c * 0.045); g.beginPath(); g.moveTo(x + c * 0.28, y + c * 0.12); g.lineTo(x + c * 0.46, y + c * 0.42); g.lineTo(x + c * 0.34, y + c * 0.6); g.lineTo(x + c * 0.58, y + c * 0.9); g.moveTo(x + c * 0.46, y + c * 0.42); g.lineTo(x + c * 0.78, y + c * 0.32); g.stroke(); }
    else { g.fillStyle = T[2]; rr(g, x + m, y + m, c - 2 * m, c - 2 * m, r); g.fill(); g.fillStyle = T[0]; rr(g, x + m, y + m, c - 2 * m, (c - 2 * m) * 0.88, r); g.fill(); g.fillStyle = T[1]; rr(g, x + m + c * 0.1, y + m + c * 0.08, c * 0.5, c * 0.13, c * 0.065); g.fill(); }
    g.globalAlpha = 1;
  }
  function pleines(gr) { const L = []; for (let i = 0; i < N; i++) { if (gr[i].every(c => c && c.k === 'ok')) L.push(['l', i]); if (gr.every(l => l[i] && l[i].k === 'ok')) L.push(['c', i]); } return L; }
  function coule() {
    const L = pleines(G.gr); if (!L.length) return 0; const del = new Set(); L.forEach(([k, i]) => { for (let j = 0; j < N; j++) del.add(k === 'l' ? i + ',' + j : j + ',' + i); });
    del.forEach(k => { const [y, x] = k.split(',').map(Number), c = G.gr[y][x]; if (!c) return; G.gr[y][x] = null; const [px, py] = casePx(x, y); G.eff.push({ x: px, y: py, cel: c, t: -(x + y) * 0.018 }); eclats(px + G.c / 2, py + G.c / 2, 3); });
    const n = L.length, pts = Math.round(N * 10 * n * n * mult()); G.score += pts; G.lignes += n; SON.ligne(n); secoue(4 + n * 4);
    volant(n >= 4 ? 'GOATESQUE !' : n === 3 ? 'TRIPLE !' : n === 2 ? 'DOUBLE !' : 'COULÉ !', G.W / 2, G.by + G.bw * 0.4, { s: n > 2 ? 34 : 28, col: n > 1 ? OR : BLANC }); volant('+' + fmt(pts), G.W / 2, G.by + G.bw * 0.4 + 36, { s: 19, col: ROSE2 }); if (!G.gr.some(l => l.some(Boolean))) { G.score += 300; volant('GRILLE VIDE +300', G.W / 2, G.by + G.bw * 0.7, { s: 20, col: OR }); }
    majTete(); return n;
  }
  function verifie() {
    if (G.fini || G.q) return; if (!G.pieces.some(Boolean)) livre();
    outils(); if (G.pieces.some(p => p && place(p.f))) return;
    if (G.dyn) { G.mode = 'dyn'; outils(); return A.toast('Plus de place : fais sauter un coin avec ta dynamite.'); }
    const g = Object.keys(G.fis)[0]; if (g) { A.toast('Plus de place : dernière chance, répare un bloc.'); return setTimeout(() => G && !G.fini && repare(g, true), 500); }
    fin('Chantier bouché : plus aucune pièce ne passe.');
  }
  function demande(i) { const p = G.pieces[i], q = suivante(); if (!q) return; SON.clic(); panneau(q, { titre: 'Pièce à gagner', suite: ok => { p.et = ok ? 'ok' : 'fis'; p.it = q.it; if (ok && G.serie && G.serie % 5 === 0) { G.dyn++; volant('+1 DYNAMITE', G.W / 2, G.ty, { s: 18, col: OR }); } outils(); setTimeout(() => { if (G && !G.fini && !G.q) verifie(); }, 60); } }); } /* la pièce gagnée peut ne passer nulle part : on revérifie, sinon la partie resterait figée */
  function repare(gid, force) {
    const f = G.fis[gid]; if (!f || G.q) return; if (!force && G.poses < f.cool) return A.toast('Pose d\'abord une pièce, puis reviens réparer ce bloc.');
    panneau(carte(f.it), { titre: 'Réparer le bloc', suite: ok => { if (ok) { delete G.fis[gid]; G.gr.forEach((l, y) => l.forEach((c, x) => { if (c && c.g === +gid) { c.k = 'ok'; c.tt = rnd(4); const [px, py] = casePx(x, y); eclats(px + G.c / 2, py + G.c / 2, 5, OR); } })); G.score += 15; volant('RÉPARÉ !', G.W / 2, G.by + G.bw / 2, { s: 24, col: OR }); setTimeout(() => { if (G && !G.fini) { coule(); verifie(); } }, 200); } else { f.cool = G.poses + 1; if (force) { delete G.fis[gid]; f.mort = true; } verifie(); } } });
  }
  function pose(i, x, y) {
    const p = G.pieces[i], k = p.et === 'fis' ? 'fis' : 'ok', gid = ++G.gid; p.f.c.forEach(([a, b]) => { G.gr[y + b][x + a] = { k, g: gid, tt: p.tt, n: 0 }; }); if (k === 'fis') G.fis[gid] = { it: p.it, cool: G.poses + 2 };
    G.pieces[i] = null; G.poses++; G.score += p.f.c.length; SON.pose(); secoue(2.5); majTete(); coule(); setTimeout(() => { if (G && !G.fini) verifie(); }, 180);
  }
  function boom(cx, cy) { G.dyn--; G.mode = ''; SON.boom(); secoue(16); for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (y >= 0 && y < N && x >= 0 && x < N && G.gr[y][x]) { const c = G.gr[y][x], [px, py] = casePx(x, y); G.gr[y][x] = null; eclats(px + G.c / 2, py + G.c / 2, 9, null, 260); if (c.k === 'fis' && !G.gr.some(l => l.some(d => d && d.g === c.g))) delete G.fis[c.g]; } verifie(); }
  /* Doigt ou souris */
  const cv = $('jcv'), pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const cible = () => { const d = G.drag, f = d.p.f, x = Math.round((d.x - f.w * G.c / 2 - G.bx) / G.c), y = Math.round((d.y - f.h * G.c / 2 - G.by) / G.c); return libre(f, x, y) ? [x, y] : null; };
  cv.addEventListener('pointerdown', e => {
    if (G.q || G.fini) return; const [x, y] = pos(e); G.actif = Date.now();
    const cx = Math.floor((x - G.bx) / G.c), cy = Math.floor((y - G.by) / G.c);
    if (cx >= 0 && cx < N && cy >= 0 && cy < N) { if (G.mode === 'dyn') return boom(cx, cy); const c = G.gr[cy][cx]; if (c && c.k === 'fis') repare(c.g); return; }
    if (y > G.ty - 12) { const i = Math.floor((x - G.tx) / G.tw), p = G.pieces[i]; if (!p) return; if (p.et === 'ferme') return demande(i); G.lev = e.pointerType === 'touch' ? 74 : 0; G.drag = { i, p, x, y: y - G.lev }; try { cv.setPointerCapture(e.pointerId); } catch (err) {} SON.clic(); }
  });
  cv.addEventListener('pointermove', e => { if (!G || !G.drag) return; const [x, y] = pos(e); G.drag.x = x; G.drag.y = y - G.lev; });
  const lache = () => { if (!G || !G.drag) return; const d = G.drag, c = cible(); G.drag = null; if (c) pose(d.i, c[0], c[1]); else { d.p.ret = 1; } };
  cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', () => { if (G) G.drag = null; });
  G.api = { pose, demande, libre, repare, boom, pleines }; /* pour les tests */
  G.dynamite = () => { if (!G.dyn) return; G.mode = G.mode === 'dyn' && G.pieces.some(p => p && place(p.f)) ? '' : 'dyn'; outils(); };
  G.image = dt => {
    const g = G.g, c = G.c; g.fillStyle = '#17111b'; rr(g, G.bx - 7, G.by - 7, G.bw + 14, G.bw + 14, 16); g.fill();
    const ci = G.drag ? cible() : null, vu = ci ? G.gr.map(l => l.slice()) : null; if (ci) G.drag.p.f.c.forEach(([a, b]) => { vu[ci[1] + b][ci[0] + a] = { k: G.drag.p.et === 'fis' ? 'fis' : 'ok' }; });
    const L = ci ? pleines(vu) : [], surl = (x, y) => L.some(([k, i]) => (k === 'l' ? i === y : i === x));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [px, py] = casePx(x, y), cel = G.gr[y][x]; g.fillStyle = (x + y) % 2 ? '#221a28' : '#261d2c'; rr(g, px + 1.5, py + 1.5, c - 3, c - 3, c * 0.18); g.fill(); if (cel) { cel.n = Math.min(1, (cel.n || 0) + dt * 7); const z = 1 + (1 - cel.n) * 0.22; bloc(px - c * (z - 1) / 2, py - c * (z - 1) / 2, c * z, cel); if (cel.k === 'fis' && G.poses >= (G.fis[cel.g] || { cool: 99 }).cool) { g.globalAlpha = 0.35 + Math.sin(G.t * 5) * 0.25; g.strokeStyle = OR; g.lineWidth = 2; rr(g, px + 2.5, py + 2.5, c - 5, c - 5, c * 0.18); g.stroke(); g.globalAlpha = 1; } } if (L.length && surl(x, y)) { g.fillStyle = 'rgba(255,211,77,.26)'; rr(g, px + 1.5, py + 1.5, c - 3, c - 3, c * 0.18); g.fill(); } }
    if (ci) G.drag.p.f.c.forEach(([a, b]) => { const [px, py] = casePx(ci[0] + a, ci[1] + b); bloc(px, py, c, { k: G.drag.p.et === 'fis' ? 'fis' : 'ok', tt: G.drag.p.tt }, 0.45); });
    G.eff = G.eff.filter(e => (e.t += dt) < 0.3); G.eff.forEach(e => { const k = Math.max(0, e.t / 0.3), z = c * (1 - k); bloc(e.x + (c - z) / 2, e.y + (c - z) / 2, z, e.cel, 1 - k); });
    if (G.mode === 'dyn') { g.strokeStyle = OR; g.lineWidth = 3; g.setLineDash([10, 8]); g.lineDashOffset = -G.t * 30; rr(g, G.bx - 5, G.by - 5, G.bw + 10, G.bw + 10, 15); g.stroke(); g.setLineDash([]); }
    G.pieces.forEach((p, i) => {
      const x0 = G.tx + i * G.tw, cx = x0 + G.tw / 2, cy = G.ty + G.th / 2; if (!p) return; p.arr = Math.min(1, (p.arr || 0) + dt * 4); const passe = place(p.f);
      g.fillStyle = '#17111b'; rr(g, x0 + 5, G.ty, G.tw - 10, G.th, 14); g.fill(); if (p.et === 'ok') { g.strokeStyle = ROSE; g.lineWidth = 2; g.stroke(); }
      if (G.drag && G.drag.i === i) return; const pc = Math.min((G.tw - 38) / Math.max(3, p.f.w), (G.th - 34) / Math.max(3, p.f.h), c * 0.72), z = 0.7 + 0.3 * p.arr, a = p.et === 'ferme' ? 0.42 : passe ? 1 : 0.5;
      p.f.c.forEach(([a1, b1]) => bloc(cx + (a1 - p.f.w / 2) * pc * z, cy + (b1 - p.f.h / 2) * pc * z - (p.et === 'ferme' ? 6 : 0), pc * z, { k: p.et === 'fis' ? 'fis' : 'ok', tt: p.tt }, a));
      if (p.et === 'ferme') { const ly = G.ty + G.th - 17; g.fillStyle = ROSE; rr(g, cx - 34, ly - 10, 68, 21, 10.5); g.fill(); g.fillStyle = '#1a0510'; g.font = '800 11.5px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Gagner', cx, ly + 1); }
    });
    if (G.drag) { const d = G.drag, f = d.p.f; f.c.forEach(([a, b]) => bloc(d.x + (a - f.w / 2) * c, d.y + (b - f.h / 2) * c, c, { k: d.p.et === 'fis' ? 'fis' : 'ok', tt: d.p.tt }, 0.95)); }
  };
  livre(); taille(); outils(); majTete();
}

/* ================= CAPRA ================= */
function capra() {
  Object.assign(G, { rang: 0, voie: 1, camp: 0, vies: 3, cag: 0, enjeu: 1, ph: 'choix', cam: 0, saut: 0, traces: [{ r: 0, v: 1, ref: true }], neige: Array.from({ length: 46 }, () => [Math.random(), Math.random(), 0.4 + Math.random()]), tmp: 1, tmax: 1, bx: 0, by: 0 });
  cadre('capra', `<div class="cq" id="cq"></div><div class="cr" id="cr"></div><div class="cb" id="cb"></div><div class="jbas" id="jbas"></div>`);
  const X = v => G.W * (v * 2 + 1) / 6, DY = () => clamp(G.H * 0.2, 104, 158), base = () => G.H * 0.76, Y = r => base() - (r - G.cam) * DY();
  const barre = () => { $('cb').innerHTML = `<span class="vies" aria-label="${G.vies} vies">${[0, 1, 2].map(i => `<i class="${i < G.vies ? 'on' : ''}"></i>`).join('')}</span><span class="cag ${G.cag ? 'on' : ''}">Cagnotte <b>${fmt(G.cag)}</b>${G.enjeu > 1 ? ` <em>×${G.enjeu}</em>` : ''}</span><span>Étape <b>${G.rang}</b></span>`; };
  function question() {
    const q = G.q = suivante(); if (!q) return fin(''); G.ph = 'choix'; G.gain = Math.round(10 * mult() * G.enjeu);
    if (q.opts.length === 2) q.opts = [q.opts[0], null, q.opts[1]];
    $('cq').innerHTML = `${q.cons ? `<span class="jk">${txt(q.cons)}</span>` : ''}<p>${txt(q.q)}</p>`;
    $('cr').innerHTML = q.opts.map((o, i) => (o ? `<button data-j="rep" data-i="${i}" class="${o.t.length > 22 ? 'long' : ''}" style="left:${(i * 2 + 1) / 6 * 100}%">${txt(o.t)}</button>` : '')).join(''); placer();
    G.tmax = (9 + q.q.length / 13 + q.opts.reduce((a, o) => a + (o ? o.t.length : 0), 0) / 22) * Math.max(0.62, 1 - Math.floor(G.rang / 5) * 0.045); G.tmp = G.tmax; barre();
    G.rep = i => { if (G.ph !== 'choix' || !q.opts[i]) return; G.rep = null; const o = q.opts[i]; G.ph = 'saut'; G.saut = 0; G.vers = i; G.bon = o.ok; SON.saut(); $('cr').querySelectorAll('button').forEach(b => { b.disabled = true; if (+b.dataset.i !== i) b.classList.add('off'); }); };
  }
  function placer() { const c = $('cr'); if (c) c.style.top = Y(G.rang + 1) + 'px'; }
  G.dispo = placer;
  function arrive() {
    const q = G.q; noter(q, G.bon);
    if (!G.bon) { const b = $('cr').querySelector(`[data-i="${G.vers}"]`); if (b) b.classList.add('ko'); const o = $('cr').querySelector(`[data-i="${q.opts.findIndex(x => x && x.ok)}"]`); if (o) { o.classList.remove('off'); o.classList.add('ok'); } return tombe('La dalle a cassé.'); }
    G.rang++; G.voie = G.vers; const ref = G.rang % 5 === 0; G.traces.push({ r: G.rang, v: G.voie, ref }); if (G.traces.length > 14) G.traces.shift(); G.cag += G.gain; volant('+' + G.gain, X(G.voie) + (G.voie === 2 ? -52 : 52), base() - DY() * 0.3, { s: 20, col: G.enjeu > 1 ? OR : BLANC }); eclats(X(G.voie), base() - 8, 12); G.sq = 0.4; $('cr').innerHTML = ''; barre();
    if (ref) { G.ph = 'refuge'; $('cq').innerHTML = ''; SON.coffre(); setTimeout(refuge, 520); } else { G.ph = 'monte'; setTimeout(() => { if (G && G.ph === 'monte') question(); }, 330); }
  }
  function refuge() {
    if (!G || G.ph !== 'refuge') return; const b = $('jbas'); b.className = 'jbas ouvert'; const suiv = Math.min(5, G.enjeu + 1);
    b.innerHTML = `<div class="jp"><div class="jk">Refuge ${G.rang / 5}</div><div class="jq">Tu as <b>${fmt(G.cag)}</b> points en jeu.</div><button class="jgo" data-j="abri" id="primary">Mettre à l'abri</button><button class="jse or" data-j="risque">Laisser en jeu : la suite rapporte ×${suiv}</button><p class="jnote">Si tu tombes avant le prochain refuge, tu perds ce qui est en jeu.</p></div>`;
  }
  const repart = () => { $('jbas').className = 'jbas'; $('jbas').innerHTML = ''; G.camp = G.rang; question(); };
  G.abri = () => { if (G.ph !== 'refuge') return; G.score += G.cag; G.cag = 0; G.enjeu = 1; volant('À L\'ABRI', G.W / 2, G.H * 0.4, { s: 28, col: OR }); majTete(); repart(); };
  G.risque = () => { if (G.ph !== 'refuge') return; G.enjeu = Math.min(5, G.enjeu + 1); repart(); };
  function tombe(motif) {
    G.ph = 'chute'; G.chute = 0; SON.chute(); secoue(12); G.vies--; const perdu = G.cag; G.cag = 0; G.enjeu = 1; barre(); const q = G.q;
    setTimeout(() => { if (!G || G.ph !== 'chute') return; const b = $('jbas'); b.className = 'jbas ouvert'; b.innerHTML = `<div class="jp"><div class="jk">${esc(motif)}${perdu ? ` ${fmt(perdu)} points perdus.` : ''}</div><div class="jq">${txt(q.q)}</div><div class="jex"><b>${txt(q.rep)}</b> ${txt(q.it.e || '')}</div><button class="jgo" data-j="suite" id="primary">${G.vies ? `Repartir du refuge · ${G.vies} vie${G.vies > 1 ? 's' : ''}` : 'Voir le résultat'}</button></div>`; G.suite = () => { if (!G.vies) return fin('Plus de vies.'); G.suite = null; b.className = 'jbas'; b.innerHTML = ''; G.traces = G.traces.filter(x => x.r <= G.camp); G.rang = G.camp; G.voie = (G.traces.find(x => x.r === G.camp) || { v: 1 }).v; question(); }; }, 900);
  }
  G.stop = () => { G.score += G.cag; G.cag = 0; fin('Tu rentres avec ta cagnotte.'); };
  const dalle = (g, x, y, w, h, et) => { const o = { vu: ['#ff2e93', '#8a0a4c'], act: ['#2a1f31', '#120c16'], loin: ['#4a3357', '#241a2c'] }[et]; g.fillStyle = o[1]; rr(g, x - w / 2, y, w, h + 12, 13); g.fill(); g.fillStyle = o[0]; rr(g, x - w / 2, y, w, h, 13); g.fill(); if (et === 'act') { g.strokeStyle = ROSE; g.lineWidth = 2; g.stroke(); } };
  G.image = dt => {
    const g = G.g, W = G.W, H = G.H, dy = DY(), t = G.t; G.cam += (G.rang - G.cam) * Math.min(1, dt * 7); placer();
    const ci = g.createLinearGradient(0, 0, 0, H); ci.addColorStop(0, '#0b080d'); ci.addColorStop(0.55, '#1d0f1f'); ci.addColorStop(1, '#3a1030'); g.fillStyle = ci; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ff7ab8'; g.globalAlpha = 0.9; g.beginPath(); g.arc(W * 0.8, H * 0.3 + G.cam * 1.5, 30, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#1a0d1c'; g.beginPath(); g.arc(W * 0.8 - 12, H * 0.3 - 6 + G.cam * 1.5, 26, 0, 7); g.fill();
    [[0.62, '#1a0f1e', 0.05], [0.72, '#241329', 0.1]].forEach(([h, col, v], k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); const dec = (G.cam * dy * v) % 200; for (let i = -1; i <= 7; i++) { const x = i * W / 5; g.lineTo(x, H * h + dec + (i % 2 ? 0 : 54 + k * 14)); } g.lineTo(W, H); g.fill(); });
    g.fillStyle = BLANC; G.neige.forEach(n => { n[1] += dt * 0.03 * n[2]; if (n[1] > 1) n[1] = 0; g.globalAlpha = 0.2 + 0.3 * n[2] / 1.4; g.fillRect((n[0] * W + Math.sin(t + n[2] * 9) * 8), ((n[1] * H + G.cam * 14 * n[2]) % H), 1.6 * n[2], 1.6 * n[2]); }); g.globalAlpha = 1;
    const lw = W / 3 - 12, fl = (r, v) => Math.sin(t * 1.6 + r * 1.3 + v * 2) * 2.4;
    for (let r = G.rang + 4; r > G.rang + 1; r--) { const y = Y(r); if (y < -60) continue; g.globalAlpha = clamp(1.25 - (r - G.rang) * 0.27, 0.16, 0.8); if (r % 5 === 0) { dalle(g, W / 2, y + fl(r, 1), W - 24, 30, 'loin'); g.fillStyle = OR; g.font = '800 12px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REFUGE', W / 2, y + 16 + fl(r, 1)); } else [0, 1, 2].forEach(v => dalle(g, X(v), y + fl(r, v), lw * 0.86, 30, 'loin')); } g.globalAlpha = 1;
    G.traces.forEach(o => { const y = Y(o.r); if (y > H + 40) return; if (o.ref) { dalle(g, W / 2, y - 4, W - 24, 30, 'vu'); g.fillStyle = '#2b0a1c'; g.beginPath(); g.moveTo(W * 0.14, y - 4); g.lineTo(W * 0.2, y - 34); g.lineTo(W * 0.26, y - 4); g.fill(); g.fillStyle = OR; g.beginPath(); g.ellipse(W * 0.2, y - 8, 3.4 + Math.sin(t * 9) * 0.8, 8, 0, 0, 7); g.fill(); } else dalle(g, X(o.v), y - 4, lw * 0.86, 30, 'vu'); });
    /* Bix */
    let x = X(G.voie), y = Y(G.rang), saut = 0, rot = 0, hum = '', sens = 1; G.sq = (G.sq || 0) * Math.pow(0.001, dt);
    if (G.ph === 'saut') { G.saut += dt / 0.4; const k = Math.min(1, G.saut), x1 = X(G.vers); sens = x1 < x ? -1 : 1; x += (x1 - x) * k; y -= dy * k; saut = Math.sin(k * Math.PI) * 46; rot = (x1 - X(G.voie)) / W * 0.6 * Math.sin(k * Math.PI); if (k >= 1) arrive(); }
    else if (G.ph === 'chute') { G.chute += dt; const x1 = G.vers != null ? X(G.vers) : x; x = x1; y = Y(G.rang + (G.temps0 ? 0 : 1)) + 900 * G.chute * G.chute; rot = G.chute * 5; hum = 'aie'; }
    BIX.draw(g, { x, y: y - 2, s: clamp(dy - 62, 50, 96), t, saut, rot, hum, sens, sq: G.sq, tenue: A.tenue(), cl: BIX.clin(t), ombre: G.ph !== 'chute' });
    /* Brume : le temps qui reste */
    if (G.ph === 'choix' && !A.zen() && !document.hidden) { G.tmp -= dt; if (G.tmp <= 3.2 && Math.ceil(G.tmp * 2) !== G.tic) { G.tic = Math.ceil(G.tmp * 2); SON.tic(); } if (G.tmp <= 0) { G.vers = null; G.temps0 = true; G.rep = null; noter(G.q, false); $('cr').querySelectorAll('button').forEach(b => { b.disabled = true; b.classList.add(G.q.opts[+b.dataset.i].ok ? 'ok' : 'off'); }); tombe('La brume t\'a rattrapé.'); } else G.temps0 = false; }
    const re = A.zen() ? 1 : clamp(G.tmp / G.tmax, 0, 1), hb = H - (H - base()) * 0.55 - (1 - re) * (H - base()) * 0.55; const br = g.createLinearGradient(0, hb - 40, 0, H); br.addColorStop(0, 'rgba(255,122,184,0)'); br.addColorStop(0.35, 'rgba(255,122,184,.34)'); br.addColorStop(1, 'rgba(255,46,147,.72)'); g.fillStyle = br; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 12; i++) g.lineTo(i * W / 12, hb - 20 + Math.sin(t * 1.5 + i) * 7); g.lineTo(W, H); g.fill();
  };
  question(); majTete();
}

/* ================= LE VIDEUR ================= */
function videur() {
  Object.assign(G, { tps: 60, tmax: 60, ph: 'intro', soirees: [], cartes: [], hum: '', lum: 0 });
  cadre('videur', `<div class="vt"><i id="vt"></i></div><div class="vs" id="vs"></div><div class="vc" id="vc"></div><div class="vp" id="vp"></div>`);
  const pied = () => Math.min(G.H * 0.4, 236);
  function soiree() {
    if (!G.soirees.length) { const its = A.choisir(G.s, 400, new Set(), it => it.type === 'classement'), by = {}; its.forEach(it => { (by[it.set + '|' + it.s] = by[it.set + '|' + it.s] || []).push(it); }); G.soirees = melange(Object.values(by)); }
    const l = G.soirees.shift(); if (!l) return fin(''); G.set = l[0]; G.cartes = melange(l.slice(0, 7)); G.ph = 'intro';
    $('vs').innerHTML = `<span class="jk">Soirée</span><b>${txt(G.set.set)}</b>`; $('vc').innerHTML = ''; const n = G.set.cats.length;
    $('vp').className = 'vp n' + n; $('vp').innerHTML = G.set.cats.map((c, i) => `<button data-j="rep" data-i="${i}"><span>${txt(c)}</span></button>`).join(''); G.dispo(); SON.coffre(); setTimeout(() => { if (G && G.ph === 'intro') entre(); }, 850);
  }
  function entre() {
    const it = G.cartes.shift(); if (!it) return soiree(); G.q = { it, q: it.x, cons: it.set, rep: it.cats[it.c] }; G.ph = 'choix'; G.debut = G.t;
    $('vc').innerHTML = `<div class="vcarte" id="vcarte"><p>${txt(it.x)}</p></div>`; const c = $('vcarte'); let x0 = null, dx = 0;
    if (it.cats.length === 2) { c.addEventListener('pointerdown', e => { x0 = e.clientX; c.style.transition = 'none'; try { c.setPointerCapture(e.pointerId); } catch (err) {} }); c.addEventListener('pointermove', e => { if (x0 == null || G.ph !== 'choix') return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; $('vp').querySelectorAll('button').forEach((b, i) => b.classList.toggle('vise', Math.abs(dx) > 34 && i === (dx > 0 ? 1 : 0))); }); const l = () => { if (x0 == null) return; x0 = null; c.style.transition = ''; if (Math.abs(dx) > 70 && G.rep) G.rep(dx > 0 ? 1 : 0); else c.style.transform = ''; dx = 0; $('vp').querySelectorAll('button').forEach(b => b.classList.remove('vise')); }; c.addEventListener('pointerup', l); c.addEventListener('pointercancel', l); }
    G.rep = i => {
      if (G.ph !== 'choix') return; G.rep = null; const ok = i === it.c, bs = $('vp').querySelectorAll('button'); noter(G.q, ok, false); G.ph = 'sort';
      const porte = bs[it.c].getBoundingClientRect(), ca = c.getBoundingClientRect(), fx1 = porte.left + porte.width / 2 - (ca.left + ca.width / 2), fy = porte.top + porte.height / 2 - (ca.top + ca.height / 2);
      const file = () => { c.style.transform = `translate(${fx1}px,${fy}px) scale(.18)`; c.style.opacity = '0'; };
      if (ok) { const v = Math.max(0, 4 - (G.t - G.debut)), p = Math.round((10 + v * 2) * mult()); G.score += p; G.tps = Math.min(90, G.tps + 1.6); G.lum = 1; G.hum = 'joie'; bs[i].classList.add('ok'); file(); volant('+' + p, G.W / 2, G.H * 0.2, { s: 22, col: G.serie >= 6 ? OR : BLANC }); majTete(); setTimeout(() => { if (!G || G.fini) return; bs[i].classList.remove('ok'); G.hum = ''; entre(); }, 300); }
      else { G.tps = Math.max(0, G.tps - 3); G.hum = 'aie'; secoue(9); bs[i].classList.add('ko'); bs[it.c].classList.add('ok'); c.style.transform = ''; c.classList.add('non'); c.insertAdjacentHTML('beforeend', `<div class="vex"><b>${txt(it.cats[it.c])}</b> ${txt(it.e || '')}</div>`); G.suite = () => { G.suite = null; file(); setTimeout(() => { if (!G || G.fini) return; bs.forEach(b => b.classList.remove('ok', 'ko')); G.hum = ''; entre(); }, 260); }; const me = G.q; setTimeout(() => { if (G && G.q === me && G.suite) G.suite(); }, 1500 + (it.e || '').length * 32); }
    };
  }
  G.image = dt => {
    const g = G.g, W = G.W, H = G.H, t = G.t; if (G.ph === 'choix' && !document.hidden) { G.tps -= dt; if (G.tps <= 0) { G.tps = 0; G.rep = null; fin('Fermeture du club : temps écoulé.'); } if (G.tps < 6 && Math.ceil(G.tps) !== G.tic) { G.tic = Math.ceil(G.tps); SON.tic(); } } G.lum *= Math.pow(0.02, dt);
    const b = $('vt'); if (b) { b.style.width = clamp(G.tps / G.tmax, 0, 1) * 100 + '%'; b.className = G.tps < 10 ? 'peu' : ''; }
    g.fillStyle = '#0b080d'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const x = W * (0.14 + i * 0.24), a = Math.sin(t * (0.7 + i * 0.13) + i * 1.7) * 0.5; g.save(); g.translate(x, -10); g.rotate(a); const gr = g.createLinearGradient(0, 0, 0, H * 0.75); gr.addColorStop(0, `rgba(255,${i % 2 ? 122 : 46},${i % 2 ? 184 : 147},${0.2 + G.lum * 0.35})`); gr.addColorStop(1, 'rgba(255,46,147,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-5, 0); g.lineTo(-54, H * 0.75); g.lineTo(54, H * 0.75); g.lineTo(5, 0); g.fill(); g.restore(); }
    const y = pied(), s = clamp(y - 112, 70, 124), bat = Math.abs(Math.sin(t * 6.5)) * 0.1; g.font = `900 ${clamp(W * 0.062, 20, 30)}px Unbounded,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.shadowColor = ROSE; g.shadowBlur = 16 + Math.sin(t * 11) * 3; g.strokeStyle = ROSE2; g.lineWidth = 1.6; g.strokeText('GOAT CLUB', W / 2, y - s - 14); g.restore();
    g.fillStyle = '#1c1420'; rr(g, W / 2 - 92, y - 6, 184, 14, 7); g.fill(); BIX.draw(g, { x: W / 2, y: y - 4, s, t, sq: bat, tenue: A.tenue() || 'lunettes', hum: G.hum, cl: BIX.clin(t) });
  };
  G.dispo = () => { const v = $('vc'), d = $('vp'); if (v) { v.style.top = pied() + 14 + 'px'; v.style.bottom = (d ? d.offsetHeight : 120) + 22 + 'px'; } };
  taille(); soiree(); majTete();
}

/* ================= LA TOUR ================= */
/* Chaque étage est un morceau de définition : choisir le bon morceau, et le lâcher quand il est bien aligné. */
function tour() {
  const HE = 31, LM = () => Math.min(G.W * 0.58, 250), net = p => p.replace(/^~/, '').replace(/[,;:\s]+$/, '');
  Object.assign(G, { vies: 3, ph: 'choix', et: [], morts: [], cam: 0, larg: 0, mob: 0, phase: 0, saut: 0, hum: '', defs: 0, ville: Array.from({ length: 14 }, (_, i) => [i / 13, 0.25 + Math.random() * 0.5, Math.random()]) });
  cadre('tour', '<div class="cq tq" id="tq"></div><div class="to" id="to"></div><div class="tv" id="tv"></div>');
  G.larg = LM(); G.et.push({ c: 0, w: G.larg, or: 0 });
  const vies = () => { $('tv').innerHTML = `<span class="vies" aria-label="${G.vies} vies">${[0, 1, 2].map(i => `<i class="${i < G.vies ? 'on' : ''}"></i>`).join('')}</span><span>${G.et.length - 1} étage${G.et.length > 2 ? 's' : ''}</span>`; };
  const titre = fini => { const d = G.d; $('tq').innerHTML = `<span class="jk">${fini ? 'Définition complète' : 'Définis'}</span><p>${txt(d.it.t)}</p><p class="tqd">${fini ? txt(d.it.d) + '.' : d.pose.map(i => txt(d.it.m[i].replace(/^~/, ''))).join(' ') + (d.pose.length ? ' …' : '')}</p>`; };
  function definition() {
    if (!G.file.length) { G.file = A.defs(G.s, 12, new Set(G.vus.slice(-8))); if (!G.file.length) { G.vus = []; G.file = A.defs(G.s, 12); } } const it = G.file.shift(); if (!it) return fin('');
    G.vus.push(it.id); G.d = { it, pose: [], err: 0 }; etape();
  }
  function etape() {
    const d = G.d, m = d.it.m, S = A.suivants(d.it, d.pose), bon = pick(S), pris = new Set(m.map(p => net(p).toLowerCase())), faux = [];
    const plus = melange(m.map((p, i) => i).filter(i => !d.pose.includes(i) && !S.includes(i))); if (plus.length && Math.random() < 0.6) faux.push(net(m[plus[0]]));
    for (const v of A.voisines(d.it)) { if (faux.length >= 2) break; const c = melange(v.m.slice(d.pose.length ? 1 : 0, d.pose.length ? undefined : 1).map(net)).find(t => !pris.has(t.toLowerCase())); if (c) { faux.push(c); pris.add(c.toLowerCase()); } }
    G.q = { it: d.it, bon, opts: melange([{ t: net(m[bon]), ok: true, i: bon }].concat(faux.map(t => ({ t, ok: false })))) }; G.ph = 'choix'; G.hum = ''; titre(); vies();
    $('to').innerHTML = G.q.opts.map((o, i) => `<button data-j="rep" data-i="${i}">${txt(o.t)}</button>`).join(''); G.dispo();
    G.rep = i => { if (G.ph !== 'choix') return; G.rep = null; const o = G.q.opts[i]; G.ph = 'tombe'; G.tb = { c: G.mob, w: G.larg, y: 0, v: 0, o, i }; G.saut = 1; SON.saut(); $('to').querySelectorAll('button').forEach((b, k) => { b.disabled = true; if (k !== i) b.classList.add('off'); }); };
  }
  function pose(c, w, or) { G.et.push({ c, w, or: or || 0 }); G.larg = w; vies(); }
  function suite() { const d = G.d; d.pose.push(G.q.bon); if (d.pose.length < d.it.m.length) return setTimeout(() => { if (G && !G.fini && G.ph === 'pose') etape(); }, 260); acheve(); }
  function arrive() {
    const t = G.et[G.et.length - 1], b = G.tb, dx = b.c - t.c, y = topY(), X = G.W / 2 + t.c, bs = $('to').querySelectorAll('button'); G.tb = null; G.n++; G.actif = Date.now();
    if (!b.o.ok) {
      G.d.err++; G.serie = 0; G.vies--; G.hum = 'aie'; SON.boom(); secoue(13); eclats(G.W / 2 + b.c, y - 14, 26, null, 230); G.ph = 'attente'; vies(); majTete();
      bs[b.i].classList.add('ko'); const k = G.q.opts.findIndex(o => o.ok); bs[k].classList.remove('off'); bs[k].classList.add('ok');
      return setTimeout(() => { if (!G || G.fini || G.ph !== 'attente') return; if (G.vies <= 0) return perdu(); G.ph = 'pose'; pose(t.c, G.larg * 0.9); SON.pose(); suite(); }, 1500);
    }
    G.ok++; G.serie++; G.best = Math.max(G.best, G.serie); G.ph = 'pose'; bs[b.i].classList.add('ok'); const rec = G.larg - Math.abs(dx), parf = Math.abs(dx) <= Math.max(7, G.larg * 0.055);
    if (rec < 16) { G.vies--; SON.chute(); G.morts.push({ c: b.c, w: b.w, y, v: 40, r: 0 }); volant('À CÔTÉ', X, y - 40, { s: 24, col: ROSE2 }); vies(); majTete(); if (G.vies <= 0) return setTimeout(perdu, 700); pose(t.c, Math.max(44, G.larg * 0.7)); return suite(); }
    let p = Math.round(10 * mult()); if (parf) { p *= 2; pose(t.c, Math.min(LM(), G.larg + 8)); SON.ok(Math.min(7, G.serie)); volant('PARFAIT', X, y - 46, { s: 23, col: OR }); eclats(X, y, 16, OR); }
    else { const c = t.c + dx / 2, cw = Math.abs(dx); G.morts.push({ c: dx > 0 ? t.c + G.larg / 2 + cw / 2 : t.c - G.larg / 2 - cw / 2, w: cw, y, v: 30, r: dx > 0 ? 1.6 : -1.6 }); pose(c, rec); SON.pose(); volant('+' + p, X, y - 46, { s: 19 }); }
    G.score += p; secoue(4); majTete(); if (G.larg < 24) return setTimeout(() => perdu('La tour est devenue trop fine.'), 500); suite();
  }
  function acheve() {
    const d = G.d, sans = !d.err, t = G.et[G.et.length - 1], p = Math.round((sans ? 60 : 25) * mult()), tr = sans ? 2 : 1; G.ph = 'lecture'; G.defs++; G.score += p; G.tr += tr; A.trefles(tr); A.noterDef(d.it, sans);
    if (d.err) G.rate.push({ id: d.it.id, rep: d.it.d, q: d.it.t }); pose(t.c * 0.5, Math.min(LM(), G.larg + 44), 1); G.saut = 1; G.hum = 'joie'; SON.ligne(sans ? 3 : 1); volant('+' + p, G.W / 2, topY() - 60, { s: 27, col: OR }); eclats(G.W / 2, topY(), 26, OR); majTete(); titre(true);
    $('to').innerHTML = '<button class="jgo petit" data-j="suite" id="primary">Définition suivante</button>'; G.dispo(); G.suite = () => { G.suite = null; if (G.ph === 'lecture') definition(); };
  }
  const perdu = motif => { if (!G || G.fini) return; const d = G.d; if (d && d.err && !G.rate.some(x => x.id === d.it.id)) { G.rate.push({ id: d.it.id, rep: d.it.d, q: d.it.t }); A.noterDef(d.it, false); } fin(`${motif ? motif + ' ' : ''}${G.et.length - 1} étage${G.et.length > 2 ? 's' : ''}, ${G.defs} définition${G.defs > 1 ? 's' : ''} complète${G.defs > 1 ? 's' : ''}.`); };
  let bas = 200, tete = 130; G.dispo = () => { const o = $('to'), q = $('tq'); bas = (o ? o.offsetHeight : 180) + 22; tete = (q ? q.offsetHeight : 110) + 14; };
  const sol = () => G.H - bas, monte = () => Math.max(0, (G.et.length - 1) * HE - (sol() - tete) * 0.4), Y = i => sol() - (i + 1) * HE + G.cam, topY = () => Y(G.et.length - 1);
  const etage = (g, c, y, w, or, k, a) => {
    const x = G.W / 2 + c - w / 2; g.globalAlpha = a == null ? 1 : a; g.fillStyle = or ? '#b8860b' : ['#8a0a4c', '#6d1048', '#a01060'][k % 3]; rr(g, x, y, w, HE - 2, 6); g.fill(); g.fillStyle = or ? OR : ['#ff2e93', '#d6187a', '#ff5aaa'][k % 3]; rr(g, x, y, w, HE - 8, 6); g.fill();
    if (!or) { g.fillStyle = 'rgba(255,246,251,.82)'; const n = Math.floor((w - 10) / 21); for (let i = 0; i < n; i++) if ((i * 7 + k * 5) % 4) g.fillRect(x + (w - n * 21) / 2 + i * 21 + 6, y + 7, 9, 9); } g.globalAlpha = 1;
  };
  G.image = dt => {
    const g = G.g, W = G.W, H = G.H, t = G.t; G.cam += (monte() - G.cam) * Math.min(1, dt * 6);
    const ci = g.createLinearGradient(0, 0, 0, H); ci.addColorStop(0, '#0b080d'); ci.addColorStop(0.6, '#1d0f1f'); ci.addColorStop(1, '#3a1030'); g.fillStyle = ci; g.fillRect(0, 0, W, H);
    g.fillStyle = BLANC; for (let i = 0; i < 26; i++) { g.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(t + i)); g.fillRect((i * 97) % W, (i * 61 + G.cam * 0.12) % (H * 0.7), 1.6, 1.6); } g.globalAlpha = 1;
    G.ville.forEach(([x, h, r], i) => { g.fillStyle = i % 2 ? '#1c1022' : '#24132a'; const hh = h * H * 0.42, yy = sol() - hh + G.cam * 0.35; g.fillRect(x * W - 22, yy, 44, H); g.fillStyle = 'rgba(255,211,77,.35)'; for (let k = 0; k < 5; k++) if ((k + i) % 3) g.fillRect(x * W - 14 + (k % 2) * 16, yy + 12 + k * 17, 5, 6); });
    g.fillStyle = '#120c16'; g.fillRect(0, sol() + G.cam, W, H);
    for (let i = Math.max(0, G.et.length - 18); i < G.et.length; i++) { const e = G.et[i], y = Y(i); if (y < H) etage(g, e.c, y, e.w, e.or, i); }
    G.morts = G.morts.filter(m => m.y < H + 60); G.morts.forEach(m => { m.v += 900 * dt; m.y += m.v * dt; m.a = (m.a || 0) + m.r * dt; g.save(); g.translate(W / 2 + m.c, m.y + HE / 2); g.rotate(m.a); g.fillStyle = '#a01060'; rr(g, -m.w / 2, -HE / 2, m.w, HE - 4, 5); g.fill(); g.restore(); });
    const hy = Math.max(tete + 6, topY() - 128), amp = Math.max(46, W / 2 - G.larg / 2 - 8);
    if (G.ph === 'choix') { G.phase += dt * (A.zen() ? 0.85 : 1.15 + Math.min(1.25, G.et.length * 0.022)); G.mob = Math.sin(G.phase) * amp; const x = W / 2 + G.mob; g.strokeStyle = '#7d3560'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, tete - 20); g.lineTo(x - G.larg * 0.36, hy); g.moveTo(x, tete - 20); g.lineTo(x + G.larg * 0.36, hy); g.stroke(); etage(g, G.mob, hy, G.larg, 0, G.et.length); }
    G.saut = Math.max(0, G.saut - dt / 0.55); const e = G.et[G.et.length - 1];
    BIX.draw(g, { x: W / 2 + e.c, y: topY() + 1, s: 60, t, saut: Math.sin((1 - G.saut) * Math.PI) * (G.saut > 0 ? 74 : 0), hum: G.hum, sq: G.saut > 0 ? 0 : Math.sin(t * 5) * 0.015, tenue: A.tenue(), cl: BIX.clin(t) });
    const so = sol(), vo = g.createLinearGradient(0, so - 34, 0, so + 8); vo.addColorStop(0, 'rgba(18,12,22,0)'); vo.addColorStop(1, '#120c16'); g.fillStyle = vo; g.fillRect(0, so - 34, W, H - so + 34);
    if (G.ph === 'tombe' && G.tb) { const b = G.tb; if (!b.y) b.y = hy; b.v += 3600 * dt; b.y += b.v * dt; if (b.y >= topY() - HE) arrive(); else etage(g, b.c, b.y, b.w, 0, G.et.length); }
  };
  taille(); definition(); majTete();
}

/* ---------- Affiches des jeux ---------- */
J.affiche = function (cv, id) {
  if (!cv) return; const d = Math.min(2.5, window.devicePixelRatio || 1), w = cv.clientWidth || +cv.getAttribute('width'), h = cv.clientHeight || +cv.getAttribute('height'); cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d);
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#1a0f1e'); f.addColorStop(1, '#3a1030'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  if (id === 'beton') { const c = h / 5.6, M = ['.......', '..1....', '.11.2..', '3311222', '3341442'], x0 = w * 0.5 - c * 0.7; M.forEach((l, y) => [...l].forEach((v, x) => { if (v === '.') return; const T = TEINTES[+v - 1], px = x0 + (x - 1.4) * c, py = h - (5 - y) * c; g.fillStyle = v === '4' ? '#3b3340' : T[2]; rr(g, px + 1.5, py + 1.5, c - 3, c - 3, c * 0.2); g.fill(); g.fillStyle = v === '4' ? '#655a6b' : T[0]; rr(g, px + 1.5, py + 1.5, c - 3, (c - 3) * 0.86, c * 0.2); g.fill(); })); BIX.draw(g, { x: w * 0.2, y: h * 0.97, s: h * 0.86, tenue: A.tenue() || '', t: 1, hum: 'joie' }); }
  if (id === 'capra') { g.fillStyle = ROSE2; g.beginPath(); g.arc(w * 0.16, h * 0.24, h * 0.12, 0, 7); g.fill(); g.fillStyle = '#241329'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.62); g.lineTo(w * 0.24, h * 0.4); g.lineTo(w * 0.46, h * 0.7); g.lineTo(w * 0.7, h * 0.44); g.lineTo(w, h * 0.72); g.lineTo(w, h); g.fill(); [[0.18, 0.84, 1], [0.5, 0.64, 1], [0.82, 0.44, 0]].forEach(([x, y, a]) => { g.fillStyle = a ? '#8a0a4c' : '#120c16'; rr(g, w * x - w * 0.12, h * y, w * 0.24, 22, 9); g.fill(); g.fillStyle = a ? ROSE : '#2a1f31'; rr(g, w * x - w * 0.12, h * y, w * 0.24, 14, 8); g.fill(); }); BIX.draw(g, { x: w * 0.42, y: h * 0.62, s: h * 0.54, saut: 16, sq: -0.2, rot: 0.14, tenue: A.tenue() || '', t: 1, hum: 'joie', ombre: false }); }
  if (id === 'tour') { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#1c1022' : '#271430'; const hh = h * (0.28 + ((i * 37) % 40) / 100); g.fillRect(i * w / 9, h - hh, w / 9 + 1, hh); } [[0, 0.44, 0], [0.012, 0.42, 1], [-0.02, 0.36, 2], [0.004, 0.42, 3], [0.02, 0.33, 1]].forEach(([c, l, k], i) => { const H1 = h * 0.115, x = w * (0.62 + c - l * 0.32), y = h - (i + 1) * H1, L1 = w * l * 0.64; g.fillStyle = k === 3 ? '#b8860b' : '#8a0a4c'; rr(g, x, y, L1, H1 - 2, 5); g.fill(); g.fillStyle = k === 3 ? OR : ['#ff2e93', '#d6187a', '#ff5aaa'][k]; rr(g, x, y, L1, H1 - 7, 5); g.fill(); }); BIX.draw(g, { x: w * 0.64, y: h * 0.43, s: h * 0.4, tenue: A.tenue() || '', t: 1, hum: 'joie' }); }
  if (id === 'videur') { for (let i = 0; i < 4; i++) { g.save(); g.translate(w * (0.14 + i * 0.24), -8); g.rotate((i - 1.5) * -0.2); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,46,147,.5)'); gr.addColorStop(1, 'rgba(255,46,147,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-4, 0); g.lineTo(-34, h); g.lineTo(34, h); g.lineTo(4, 0); g.fill(); g.restore(); } [['A', 0.17], ['B', 0.83]].forEach(([l, x]) => { g.fillStyle = '#120c16'; rr(g, w * x - 26, h * 0.42, 52, h * 0.6, 8); g.fill(); g.strokeStyle = ROSE; g.lineWidth = 2; g.stroke(); g.fillStyle = ROSE2; g.font = '900 20px Unbounded,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(l, w * x, h * 0.72); }); BIX.draw(g, { x: w / 2, y: h * 0.97, s: h * 0.84, tenue: 'lunettes', t: 1 }); }
};

/* ---------- Actions ---------- */
J.clic = function (t) {
  const a = t.dataset.j;
  if (a === 'son') { A.basculeSon(); t.innerHTML = SVGSON(A.son()); if (!A.son()) SON.stop(); else if (J.actif()) SON.musique(G.id); return; }
  if (a === 'arene') { J.quitter(); return A.arene(); }
  if (!G) return;
  if (a === 'mat') { G.s = t.dataset.s; return document.querySelectorAll('[data-j=mat]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
  if (a === 'zen') return A.zen(t.checked);
  if (a === 'jouer') return J.lancer(G.id, G.s);
  if (a === 'rejouer') return J.lancer(G.id, G.s);
  if (a === 'erreurs') { const ids = G.rate.map(x => x.id), def = G.id === 'tour'; J.quitter(); return def ? A.reviserDefs(ids) : A.reviser(ids); }
  if (a === 'quitter') { if (G.fini) return; return G.stop && G.ph === 'refuge' ? G.stop() : fin(G.cag ? 'Partie arrêtée entre deux refuges : la cagnotte en jeu est perdue.' : 'Partie arrêtée.'); }
  if (a === 'rep') { if (G.rep) G.rep(+t.dataset.i); return; }
  if (a === 'suite') { if (G.suite) { const f = G.suite; f(); } return; }
  if (a === 'abri') return G.abri(); if (a === 'risque') return G.risque(); if (a === 'dyn') return G.dynamite();
};
/* Clavier (PC) : 1, 2, 3 ou A, B, C pour répondre ; Entrée pour continuer */
J.touche = function (ev) {
  if (!$('jeu')) return false; const k = ev.key.toLowerCase(), i = '123456'.indexOf(k) >= 0 ? '123456'.indexOf(k) : 'abcdef'.indexOf(k);
  if (k === 'enter' || k === ' ') { const b = $('primary'); if (b) { ev.preventDefault(); b.click(); } return true; }
  if (i >= 0 && k.length === 1) { const b = document.querySelectorAll('#jeu [data-j=rep]')[i]; if (b && !b.disabled) b.click(); return true; }
  if (k === 'escape') { const b = document.querySelector('#jeu .jh .jb'); if (b) b.click(); } return true;
};
})();
