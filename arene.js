/* Révisions — arène (V3.5) : écran d'accueil ludique d'un compte (rang, quêtes, jeux, vidéos, podcasts, tenues) et lecteur.
   Le rang mesure la maîtrise réelle (E.rang), jamais le temps passé. Vidéos et podcasts sont chiffrés (AES-GCM) avec une clé rangée dans le contenu du compte. */
(function () {
'use strict';
const R = window.RVARENE = {}, BIX = window.BIX, E = window.RV;
let A = null, TOUT = false, JJ = '', FILTRE = '', L = null, BOUT = false, DL = null;
const $ = id => document.getElementById(id);
R.init = api => { A = api; };
const media = () => (A.media && A.media.items) || [];
const vu = id => (A.P.vus || {})[id] || null;
const min = s => `${Math.max(1, Math.round(s / 60))} min`, hms = s => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const QUETE = 25;
const TR = '<svg class="tr" viewBox="0 0 24 24" aria-label="trèfles"><g fill="#5fe0a0"><circle cx="12" cy="6.6" r="4.6"/><circle cx="6.8" cy="13" r="4.6"/><circle cx="17.2" cy="13" r="4.6"/></g><path d="M12 11c0 5-.6 8-2.6 11" stroke="#5fe0a0" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';

/* ---------- Trèfles, tenues, quêtes ---------- */
const solde = () => E.trefles(A.P) - BIX.TENUES.reduce((a, x) => a + ((A.P.tenues || {})[x.id] ? x.prix : 0), 0);
function quetes() {
  const t = A.T(), ds = E.dayStats(A.P, t), j = E.jourArene(A.P, t), pris = j.qs || {}, rd = A.P.lastKind && A.P.lastKind.day === t ? 1 : 0;
  return [
    { id: 'r', nom: 'Un round de révision', sous: A.suite(), n: rd, sur: 1, act: 'next' },
    { id: 'b', nom: '30 bonnes réponses', sous: 'En jeu ou en révision', n: Math.min(30, ds.ok || 0), sur: 30 },
    { id: 'm', nom: '3 minutes de vidéo ou de podcast', sous: 'Dans le bus, ça compte', n: Math.min(3, Math.floor((j.md || 0) / 60)), sur: 3 }
  ].map(q => Object.assign(q, { ok: q.n >= q.sur, pris: !!pris[q.id] }));
}

/* ---------- Écran ---------- */
R.view = function () {
  const e = A.esc, rg = E.rang(A.ctx()), pc = x => Math.round(x * 100), subs = A.matieres(), qs = quetes(), faites = qs.filter(q => q.ok).length;
  let h = `<section class="ah"><canvas id="abix" class="abix" width="132" height="150" data-ar="caresse" role="img" aria-label="Bix le bouc"></canvas><div class="ahd"><span class="ak">${e(A.nom())}</span><h1>${e(rg.nom)}</h1><div class="arg" role="img" aria-label="Progression vers le rang suivant"><i style="width:${pc(rg.p)}%"></i></div>
    <p>${rg.next ? `Prochain rang : <b>${e(rg.next)}</b>${rg.next === 'GOAT' ? ', à 80 % dans chaque matière' : `, à ${pc(E.RANGS[rg.i + 1][1])}\u00a0% de maîtrise`}` : 'Tu es le GOAT. Garde ton titre : révise ce qui revient.'}</p></div></section>`;
  h += `<div class="amat${subs.length === 4 ? ' n4' : ''}">${subs.map(s => `<button data-act="subject" data-s="${e(s.id)}"><span>${e(s.court)}</span><b>${pc(rg.by[s.id] || 0)} %</b><i style="--p:${pc(rg.by[s.id] || 0)}%"></i></button>`).join('')}</div>`;
  h += A.dates() ? `<div style="margin-top:12px">${A.dates()}</div>` : '';
  h += `<h2 class="at">Quêtes du jour <span>${faites}/3</span></h2><div class="aq">${qs.map(q => `<div class="aql ${q.ok ? 'ok' : ''}"><span class="aqc" aria-hidden="true">${q.ok ? '✓' : `${q.n}/${q.sur}`}</span><div><b>${e(q.nom)}</b><span>${e(q.sous || '')}</span></div>${q.ok ? (q.pris ? '<em>Reçu</em>' : `<button class="abtn" data-ar="quete" data-q="${q.id}">+${QUETE} ${TR}</button>`) : q.act ? `<button class="abtn" data-act="${q.act}">Go</button>` : ''}</div>`).join('')}</div>`;
  /* Comme le jour J : une matière à la fois ; celle dont le contrôle est dû d'abord, sinon celle du programme */
  const jj = A.jourJ().filter(x => x.def || x.q || x.k || x.ex.length);
  /* Dictées de définitions (podcasts « g: def ») : la première pas encore terminée */
  const dict = s => { const l = media().filter(m => m.k === 'p' && m.g === 'def' && m.s === s); if (!l.length) return ''; const m = l.find(z => !(vu(z.id) || {}).fin) || l[0], n = l.filter(z => (vu(z.id) || {}).fin).length; return `<button data-ar="lire" data-id="${e(m.id)}"><b>${n === l.length ? '<i aria-hidden="true">✓</i> ' : ''}Dictée audio</b><span>Partie ${l.indexOf(m) + 1} sur ${l.length}, ${min(m.sec)}</span></button>`; };
  if (jj.length) {
    const x = jj.find(z => z.s === JJ) || jj.find(z => z.du) || jj.find(z => z.s === A.suivante()) || jj[0], b = (attrs, t, s, ok) => `<button ${attrs}><b>${ok ? '<i aria-hidden="true">✓</i> ' : ''}${e(t)}</b><span>${e(s)}</span></button>`;
    h += `<h2 class="at">Comme le jour J</h2><div class="jmat" role="group" aria-label="Matière">${jj.map(z => `<button data-ar="jj" data-s="${e(z.s)}" aria-pressed="${z.s === x.s}">${z.ok ? '✓ ' : ''}${e(z.court)}${z.du && z.s !== x.s ? ' <em class="ajp" aria-label="contrôle à passer"></em>' : ''}</button>`).join('')}</div><div class="ajm">${x.def}<div class="ajb">${x.q ? b(`data-act="prodstart" data-k="conditions" data-s="${e(x.s)}"`, 'Questions de cours', `3 sur ${x.q}, à écrire`) : ''}${x.k ? b(`data-act="prodstart" data-k="calcul" data-s="${e(x.s)}"`, 'Calculs', 'Chiffres toujours nouveaux') : ''}${dict(x.s)}${x.ex.map(i => b(`data-act="blankask" data-id="${e(i.id)}"`, i.t, `${A.duree(i.min)}, chrono réel`, i.fait)).join('')}</div></div>`;
  }
  h += `<h2 class="at">Jeux</h2><div class="aj">${window.RVJEUX.LISTE.filter(g => g.id !== 'tour' || A.defs).map(g => `<button class="ajc j-${g.id}" data-ar="jeu" data-id="${g.id}"><canvas data-affiche="${g.id}" width="340" height="150" aria-hidden="true"></canvas><span class="ajt"><b>${g.nom}</b><span>${e(g.sous)}</span></span>${A.record(g.id) ? `<span class="ajr">Record ${A.record(g.id)}</span>` : g.id === 'tour' ? '<span class="ajr neuf">Nouveau</span>' : ''}</button>`).join('')}</div>`;
  const v = media().filter(m => m.k === 'v' && (!FILTRE || m.s === FILTRE)), p = media().filter(m => m.k === 'p' && !m.g && (!FILTRE || m.s === FILTRE));
  if (media().length) h += `<div class="jmat af" role="group" aria-label="Filtrer par matière"><button data-ar="filtre" data-s="" aria-pressed="${!FILTRE}">Tout</button>${subs.filter(s => media().some(m => m.s === s.id)).map(s => `<button data-ar="filtre" data-s="${e(s.id)}" aria-pressed="${FILTRE === s.id}">${e(s.court)}</button>`).join('')}</div>`;
  if (v.length) h += `<h2 class="at">Vidéos <span>${v.filter(m => (vu(m.id) || {}).fin).length}/${v.length} vues</span></h2><div class="av">${v.map(m => { const x = vu(m.id) || {}; return `<button class="avc" data-ar="lire" data-id="${e(m.id)}"><span class="avp" ${m.po ? `style="background-image:url(${m.po})"` : ''}>${x.fin ? '<i class="avu">✓ vue</i>' : ''}<i class="avd">${hms(m.sec)}</i>${x.t && !x.fin ? `<i class="avb" style="width:${Math.min(100, x.t / m.sec * 100)}%"></i>` : ''}</span><b>${e(m.t)}</b></button>`; }).join('')}</div>`;
  /* Sans filtre, on montre d'abord ce qui n'a pas été écouté, six à la fois */
  const pv = !FILTRE && !TOUT && p.length > 6 ? p.slice().sort((a, b) => !!(vu(a.id) || {}).fin - !!(vu(b.id) || {}).fin).slice(0, 6) : p;
  if (p.length) h += `<h2 class="at">Podcasts <span>${p.filter(m => (vu(m.id) || {}).fin).length}/${p.length} écoutés</span></h2><div class="ap">${pv.map(m => { const x = vu(m.id) || {}; return `<button class="apl" data-ar="lire" data-id="${e(m.id)}"><span class="apc" aria-hidden="true">${x.fin ? '✓' : '▶'}</span><span class="apt"><b>${e(m.t)}</b><span>${e(A.court(m.s))} · ${min(m.sec)}${x.t && !x.fin ? ` · reprendre à ${hms(x.t)}` : ''}</span>${m.d ? `<span>${e(m.d)}</span>` : ''}</span></button>`; }).join('')}${pv.length < p.length ? `<button class="btn quiet wide" data-ar="plus">Voir les ${p.length} épisodes</button>` : ''}</div>`;
  h += `<h2 class="at">Vestiaire <span>${solde()} ${TR}</span></h2><div class="ate">${BIX.TENUES.map(x => { const a = !x.prix || (A.P.tenues || {})[x.id], on = (A.tenue() || '') === x.id; return `<button data-ar="tenue" data-id="${x.id}" class="${on ? 'on' : ''}" ${!a && solde() < x.prix ? 'data-cher="1"' : ''}><canvas data-tenue="${x.id}" width="84" height="92" aria-hidden="true"></canvas><b>${e(x.nom)}</b><span>${on ? 'Portée' : a ? 'Porter' : x.prix + ' ' + TR}</span></button>`; }).join('')}</div>`;
  if (media().length) { const mo = Math.round(media().reduce((a, m) => a + (m.o || 0), 0) / 1048576); h += `<div class="card" style="margin-top:20px"><b>Écouter et regarder sans réseau</b><p class="small mut" style="margin:4px 0 10px" id="adl">${DL ? DL : `Télécharge tout une fois (${mo} Mo, en wifi) et garde vidéos et podcasts sur cet appareil.`}</p><button class="btn ghost" data-ar="tout" ${DL ? 'disabled' : ''}>Tout télécharger</button></div><p class="tiny soft">Voix de synthèse (modèle Supertonic 3). Textes écrits à partir de tes cours.</p>`; }
  return h;
};
R.monte = function () {
  /* La matière choisie reste visible dans sa rangée de boutons */
  document.querySelectorAll('.jmat').forEach(l => { const b = l.querySelector('[aria-pressed=true]'); if (b && l.scrollWidth > l.clientWidth) l.scrollLeft = b.offsetLeft - l.offsetLeft - (l.clientWidth - b.offsetWidth) / 2; });
  const b = $('abix'); if (b) BIX.portrait(b, A.tenue(), { hum: quetes().every(q => q.ok) ? 'joie' : '' });
  document.querySelectorAll('[data-affiche]').forEach(c => window.RVJEUX.affiche(c, c.dataset.affiche));
  document.querySelectorAll('[data-tenue]').forEach(c => { const a = !c.dataset.tenue || (A.P.tenues || {})[c.dataset.tenue]; BIX.portrait(c, c.dataset.tenue); if (!a) c.style.opacity = '.55'; });
};

/* ---------- Lecteur (hors de #app : il continue quand on change d'écran) ---------- */
const b64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
let CLE = null;
async function ouvre(m, prog) {
  const r = await fetch(m.f); if (!r.ok) throw new Error('http ' + r.status);
  let buf; const tot = +r.headers.get('Content-Length') || m.o || 0;
  if (r.body && r.body.getReader && prog) { const rd = r.body.getReader(), mo = []; let n = 0; for (;;) { const x = await rd.read(); if (x.done) break; mo.push(x.value); n += x.value.length; prog(tot ? Math.min(1, n / tot) : 0); } buf = new Uint8Array(n); let o = 0; mo.forEach(u => { buf.set(u, o); o += u.length; }); }
  else buf = new Uint8Array(await r.arrayBuffer());
  if (!CLE) CLE = await crypto.subtle.importKey('raw', b64(A.media.cle), 'AES-GCM', false, ['decrypt']);
  return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(0, 12) }, CLE, buf.subarray(12))], { type: m.mime });
}
/* pour : la matière d'où la vidéo de méthode est lancée ; son entraînement final porte sur elle */
R.lire = async function (id, pour) {
  const m = media().find(x => x.id === id); if (!m) return; if (L && L.m.id === id && L.el) { L.grand = true; return peins(); }
  R.ferme(true); const me = L = { m, grand: true, p: 0, pour }; peins();
  /* L'élément est créé et « touché » pendant le geste : sans cela, l'iPhone refuse de lancer le son après le déchiffrement */
  const el = document.createElement(m.k === 'v' ? 'video' : 'audio'); el.preload = 'auto'; if (m.k === 'v') { el.setAttribute('playsinline', ''); el.controls = true; } try { el.load(); } catch (e) {}
  try {
    const bl = await ouvre(m, p => { if (L === me) { me.p = p; const b = $('lch'); if (b) b.style.width = Math.round(p * 100) + '%'; } }); if (L !== me) return;
    me.url = URL.createObjectURL(bl); me.el = el; el.src = me.url;
    const x = vu(m.id); el.addEventListener('loadedmetadata', () => { if (x && x.t > 5 && !x.fin && x.t < el.duration - 8) el.currentTime = x.t; el.playbackRate = +A.P.settings.vit || 1; });
    let der = 0, tic = 0; el.addEventListener('timeupdate', () => { if (L !== me) return; const now = Date.now(); if (!el.paused && tic && now - tic < 1600) { me.acc = (me.acc || 0) + (now - tic) / 1000; if (me.acc >= 1) { const n = Math.floor(me.acc); me.acc -= n; A.ecoute(n, m.s); } } tic = now; if (Math.abs(el.currentTime - der) > 4) { der = el.currentTime; garde(me); } avance(); });
    ['play', 'pause'].forEach(ev => el.addEventListener(ev, () => { if (L === me) { boutons(); if (ev === 'pause') garde(me); } }));
    el.addEventListener('ended', () => { A.P.vus[m.id] = { t: 0, fin: Date.now(), u: Date.now() }; A.saveP(); A.syncSoon(); if (L === me) { me.fini = true; me.grand = true; peins(); } });
    peins(); session(me); el.play().catch(() => { boutons(); });
  } catch (e) { if (L === me) { me.err = navigator.onLine === false ? 'Pas de réseau, et ce fichier n\'est pas encore sur l\'appareil.' : 'Lecture impossible pour le moment. Réessaie.'; peins(); } }
};
function garde(l) { if (!l.el || l.fini) return; const x = vu(l.m.id) || {}; A.P.vus = A.P.vus || {}; A.P.vus[l.m.id] = { t: Math.floor(l.el.currentTime), fin: x.fin || 0, u: Date.now() }; A.saveP(); }
function session(l) {
  if (!('mediaSession' in navigator)) return; try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: l.m.t, artist: 'Bix · ' + A.court(l.m.s), album: 'Révisions', artwork: [{ src: 'icon-bix-512.png', sizes: '512x512', type: 'image/png' }] });
    const s = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
    s('play', () => l.el.play()); s('pause', () => l.el.pause()); s('seekbackward', () => { l.el.currentTime -= 15; }); s('seekforward', () => { l.el.currentTime += 30; });
  } catch (e) {}
}
R.ferme = function (muet) { if (!L) return; if (L.el) { garde(L); L.el.pause(); L.el.removeAttribute('src'); } if (L.url) URL.revokeObjectURL(L.url); L = null; const b = $('lecteur'); if (b) { b.innerHTML = ''; b.className = ''; } document.body.classList.remove('avlect', 'lgrand'); if (!muet && A.enArene()) A.render(); };
function boite() { let b = $('lecteur'); if (!b) { b = document.createElement('div'); b.id = 'lecteur'; document.body.appendChild(b); b.addEventListener('click', ev => { const t = ev.target.closest('[data-l]'); if (t) clic(t); }); b.addEventListener('input', ev => { if (ev.target.dataset.l === 'pos' && L && L.el) { L.el.currentTime = +ev.target.value; avance(); } }); } return b; }
function peins() {
  const b = boite(), e = A.esc, m = L.m, v = m.k === 'v'; b.className = (L.grand ? 'grand' : 'mini') + (v ? ' vid' : ' aud'); document.body.classList.toggle('avlect', !L.grand); document.body.classList.toggle('lgrand', L.grand);
  const quiz = `<div class="lfin"><canvas id="lbix" width="120" height="130"></canvas><b>${v ? 'Vidéo terminée' : 'Épisode terminé'}</b><p>Maintenant, sans regarder : est-ce que ça reste ?</p><button class="jgo" data-l="quiz">${m.g === 'def' ? 'À toi : 5 définitions' : m.ch ? '10 questions sur ce chapitre' : '10 questions sur cette matière'}</button><button class="jse" data-l="revoir">${v ? 'Revoir' : 'Réécouter'}</button></div>`;
  const corps = L.err ? `<div class="lfin"><p>${e(L.err)}</p><button class="jgo" data-l="encore">Réessayer</button></div>` : !L.el ? `<div class="lfin"><p>Chargement…</p><div class="arg"><i id="lch" style="width:${Math.round(L.p * 100)}%"></i></div></div>` : L.fini ? quiz : '';
  if (!L.grand) { b.innerHTML = `<div class="lm"><button data-l="grand" class="lmt"><b>${e(m.t)}</b><span id="ltp"></span></button><button data-l="jeu" id="ljeu" class="lp" aria-label="Lecture ou pause"></button><button data-l="ferme" aria-label="Fermer">✕</button><i class="lmb" id="lmb"></i></div>`; }
  else b.innerHTML = `<div class="lg"><header><button data-l="reduire" aria-label="${v ? 'Fermer' : 'Réduire'}">${v ? '✕' : '⌄'}</button><div><b>${e(m.t)}</b><span>${v && m.g === 'def' ? 'Méthode' : e(A.court(m.s))}</span></div>${v ? '<span></span>' : '<button data-l="ferme" aria-label="Arrêter">✕</button>'}</header><div class="lc" id="lc">${corps}</div>${!v && L.el && !L.fini ? `<div class="lk"><input type="range" id="lpos" data-l="pos" min="0" max="${Math.floor(m.sec)}" step="1" value="0" aria-label="Position"><div class="lkt"><span id="lt0">0:00</span><span>${hms(m.sec)}</span></div><div class="lkb"><button data-l="vit" id="lvit" aria-label="Vitesse">×${String(+A.P.settings.vit || 1).replace('.', ',')}</button><button data-l="m15" aria-label="Reculer de 15 secondes">−15</button><button data-l="jeu" id="ljeu" class="lp" aria-label="Lecture ou pause"></button><button data-l="p30" aria-label="Avancer de 30 secondes">+30</button><button data-l="quiz" aria-label="Se tester">Quiz</button></div></div>` : ''}</div>`;
  if (L.fini && $('lbix')) BIX.portrait($('lbix'), A.tenue(), { hum: 'joie' });
  if (L.el && !L.fini) { if (v && L.grand) { $('lc').appendChild(L.el); L.el.play().catch(() => {}); } if (!v && L.grand) $('lc').innerHTML = `<div class="ltx" id="ltx">${(m.tx || []).map((x, i) => `<p data-l="ligne" data-i="${i}" class="q${x[1]}">${x[1] ? `<span>${e((m.qui || [])[x[1] - 1] || '')}</span>` : ''}${e(x[2])}</p>`).join('')}</div>`; }
  boutons(); avance(true);
}
function boutons() { const b = $('ljeu'); if (b && L && L.el) b.innerHTML = L.el.paused ? '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>'; }
function avance(force) {
  if (!L || !L.el) return; const t = L.el.currentTime || 0, m = L.m; const a = $('lpos'); if (a && document.activeElement !== a) a.value = Math.floor(t); const c = $('lt0'); if (c) c.textContent = hms(t); const s = $('ltp'); if (s) s.textContent = `${hms(t)} / ${hms(m.sec)}`; const l = $('lmb'); if (l) l.style.width = Math.min(100, t / m.sec * 100) + '%';
  const x = $('ltx'); if (x && m.tx) { let i = 0; while (i + 1 < m.tx.length && m.tx[i + 1][0] <= t + 0.15) i++; if (i !== L.li || force) { L.li = i; [...x.children].forEach((p, k) => { p.classList.toggle('on', k === i); p.classList.toggle('av', k > i); }); /* la suite reste floue : pas de réponse avant la question */ const p = x.children[i]; if (p) x.scrollTo({ top: p.offsetTop - x.clientHeight * 0.35, behavior: force ? 'auto' : 'smooth' }); } }
}
function clic(t) {
  const a = t.dataset.l; if (!L) return; const el = L.el, m = L.m;
  if (a === 'jeu' && el) return el.paused ? el.play() : el.pause();
  if (a === 'm15' && el) { el.currentTime = Math.max(0, el.currentTime - 15); return avance(); } if (a === 'p30' && el) { el.currentTime = Math.min(m.sec, el.currentTime + 30); return avance(); }
  if (a === 'vit' && el) { const V = [1, 1.25, 1.5, 1.75, 0.85], n = V[(V.indexOf(+A.P.settings.vit || 1) + 1) % V.length]; A.P.settings.vit = n; A.saveP(); el.playbackRate = n; t.textContent = '×' + String(n).replace('.', ','); return; }
  if (a === 'ligne' && el) { el.currentTime = m.tx[+t.dataset.i][0]; el.play(); return avance(); }
  if (a === 'grand') { L.grand = true; return peins(); }
  if (a === 'reduire') { if (m.k === 'v' || L.fini || L.err || !el) return R.ferme(); L.grand = false; peins(); if (A.enArene()) A.render(); return; }
  if (a === 'ferme') return R.ferme(); if (a === 'encore' || a === 'revoir') { const id = m.id, s = L.pour; R.ferme(true); return R.lire(id, s); }
  if (a === 'quiz') { const s = L.pour || m.s; R.ferme(true); return m.g === 'def' ? A.entraineDefs(s) : A.quiz(m.s, m.ch || null, m.t); }
}

/* ---------- Actions de l'arène ---------- */
R.clic = async function (t) {
  const a = t.dataset.ar;
  if (a === 'jeu') { if (L && L.el) L.el.pause(); return A.jeu(t.dataset.id); }
  if (a === 'filtre') { FILTRE = t.dataset.s; const y = window.scrollY; A.render(); return window.scrollTo(0, y); }
  if (a === 'jj') { JJ = t.dataset.s; const y = window.scrollY; A.render(); return window.scrollTo(0, y); }
  if (a === 'plus') { TOUT = true; const y = window.scrollY; A.render(); return window.scrollTo(0, y); }
  if (a === 'lire') return R.lire(t.dataset.id, t.dataset.s);
  if (a === 'quete') { const q = quetes().find(x => x.id === t.dataset.q); if (q && q.ok && !q.pris) { A.quete(q.id, QUETE); window.RVJEUX.SON.coffre(); A.toast(`+${QUETE} trèfles`); const y = window.scrollY; A.render(); window.scrollTo(0, y); } return; }
  if (a === 'caresse') { const b = $('abix'), t0 = performance.now(); window.RVJEUX.SON.saut(); const f = n => { const k = (n - t0) / 520; if (!b.isConnected) return; BIX.portrait(b, A.tenue(), { hum: 'joie', saut: Math.max(0, Math.sin(Math.min(1, k) * Math.PI)) * 14, sq: k > 1 ? Math.max(0, 0.25 - (k - 1)) : 0 }); if (k < 1.3) requestAnimationFrame(f); else BIX.portrait(b, A.tenue()); }; return requestAnimationFrame(f); }
  if (a === 'tenue') { const x = BIX.TENUES.find(y => y.id === t.dataset.id), y0 = window.scrollY; if (!x) return; if (x.prix && !(A.P.tenues || {})[x.id]) { if (solde() < x.prix) return A.toast(`Il te manque ${x.prix - solde()} trèfles : une bonne réponse en jeu en rapporte 1 ou 2.`); A.P.tenues = A.P.tenues || {}; A.P.tenues[x.id] = Date.now(); window.RVJEUX.SON.coffre(); } A.P.settings.tenue = x.id; A.saveP(); A.syncSoon(); A.render(); return window.scrollTo(0, y0); }
  if (a === 'tout') { const l = media(); let i = 0; for (const m of l) { DL = `Téléchargement : ${++i} sur ${l.length}…`; const d = $('adl'); if (d) d.textContent = DL; try { const r = await fetch(m.f); if (!r.ok) throw 0; await r.arrayBuffer(); } catch (e) { DL = null; A.toast('Téléchargement interrompu : relance-le avec du réseau.'); return A.enArene() && A.render(); } } DL = 'Tout est sur cet appareil : vidéos et podcasts marchent sans réseau.'; if (A.enArene()) A.render(); }
};
/* Retire du téléphone les médias remplacés par une nouvelle version */
R.menage = async () => { if (!media().length || !window.caches) return; try { const c = await caches.open('rv-media-1'), ok = new Set(media().map(m => new URL(m.f, location.href).pathname)); for (const r of await c.keys()) if (!ok.has(new URL(r.url).pathname)) await c.delete(r); } catch (e) {} };
R.a = id => media().some(m => m.id === id);
R.pause = () => { if (L && L.el) L.el.pause(); };
R.etat = () => L;
})();
