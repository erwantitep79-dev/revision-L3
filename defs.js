/* Révisions — définitions (V3.6) : contrôle noté à la fin de chaque matière, et entraînement en trois marches
   (reconstruire, compléter, écrire de mémoire). Les exercices passent par les rounds de l'appli : même chrono, même pause, même mémoire. */
(function () {
'use strict';
const V = window.RVDEFS = {}, E = window.RV, BIX = window.BIX;
let A = null;
V.init = api => { A = api; };
V.FORMATS = { dpz: 1, dtr: 1, dec: 1, dct: 1 };
const e = x => A.esc(x), melange = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const fr = n => String(Math.round(+n * 10) / 10).replace('.', ',');
const etat = s => E.defEtat(A.ctx(), s), duree = n => Math.max(1, Math.round(n * E.DEF.sec / 60)) * 60;
const net = p => p.replace(/^~/, '');
V.nb = s => E.defsDe(A.ctx(), s).length;

/* ---------- Progression ---------- */
function garde(id, x) { const D = A.P.defs || (A.P.defs = {}); D[id] = Object.assign({ m: 0, n: 0 }, D[id] || {}, x, { u: Date.now() }); }
/* Résultat d'un exercice : g = 1 raté, 2 incomplet, 3 juste ; marche = 1, 2 ou 3 */
function note(en, g, marche, sc) {
  const R = A.R, it = en.it, d = (A.P.defs || {})[it.id] || {}, m = d.m || 0;
  en.done = true; en.g = g; en.st.sc = sc != null ? sc : g === 3 ? 1 : g === 2 ? 0.5 : 0;
  garde(it.id, Object.assign({ m: g === 3 ? Math.max(m, marche) : g === 1 ? Math.min(m, marche - 1) : m }, marche === 3 ? { s: en.st.sc, n: (d.n || 0) + 1 } : {}));
  if (!en.re) { R.n++; if (g === 3) { R.ok++; R.streak++; R.best = Math.max(R.best, R.streak); } else R.streak = 0; if (!R.blind) A.winHit(g); A.dayAdd(it.s, g === 3); }
  R.pos++; const cle = it.id + en.f;
  if (g < 3 && !R.test && (R.reCount[cle] || 0) < 2) { R.reCount[cle] = (R.reCount[cle] || 0) + 1; R.re.push({ it, f: en.f, at: R.pos + 2 }); }
  R.log.push({ id: it.id, g, f: en.f, re: !!en.re, sc: en.st.sc, txt: en.st.typed || '', hits: en.st.hits || [], conf: en.st.conf || '', sec: Math.max(0, Math.round((Date.now() - (en.t0 || Date.now())) / 1000)) });
  A.saveP(); if (R.blind) return A.nextStep(); A.paintRun();
}

/* ---------- Départs ---------- */
V.controle = function (s, ids) {
  const its = ids ? ids.map(i => A.C.byId[i]).filter(Boolean) : E.defTirage(A.ctx(), s, E.DEF.n);
  if (!its.length) return A.toast('Pas encore de définitions dans cette matière.');
  A.newRun({ kind: 'defb', test: true, blind: true, wall: true, start: Date.now(), s, limit: duree(its.length), label: `Contrôle de définitions · ${A.court(s)}`, q: its.map(it => ({ it, f: 'dct', st: {} })) }); A.go();
};
/* Cinq définitions, trois marches chacune : on reconstruit les cinq, puis on les complète, puis on les écrit. Une définition déjà commencée reprend à sa marche. */
V.entraine = function (s, ch, ids) {
  const D = A.P.defs || {}, rang = i => { const d = D[i.id]; return !d ? 1 : d.m >= 3 && !(d.s < 1) ? 3 : 0; };
  let its = ids ? ids.map(i => A.C.byId[i]).filter(Boolean) : E.defsDe(A.ctx(), s, ch).map(i => ({ i, r: rang(i), u: (D[i.id] || {}).u || 0 })).sort((a, b) => a.r - b.r || (a.r === 1 ? 0 : a.u - b.u) || (a.i.k || 0) - (b.i.k || 0)).map(x => x.i);
  its = its.slice(0, 5); if (!its.length) return A.toast('Pas encore de définitions ici.');
  const q = [];
  [1, 2, 3].forEach(p => melange(its).forEach(it => { const m = ids ? 1 : Math.min(2, (D[it.id] || {}).m || 0); if (p <= m || (p === 1 && it.m.length < 3) || (p === 2 && E.defTrous(it).filter(x => x.b).length < 2)) return; q.push({ it, f: p === 1 ? 'dpz' : p === 2 ? 'dtr' : 'dec', st: {} }); }));
  A.newRun({ kind: 'defs', s, ch: ch || null, label: `Définitions · ${ch ? A.chLabel(s, ch) : A.court(s)}`, q }); A.go();
};

/* ---------- Exercices ---------- */
/* Autres définitions de la matière, le même chapitre d'abord : elles fournissent les intrus */
const voisines = it => melange(E.defsDe(A.ctx(), it.s).filter(x => x.id !== it.id)).sort((a, b) => (b.ch === it.ch) - (a.ch === it.ch));
/* Intrus pris dans ces définitions : d'abord ceux qui ressemblent aux bons morceaux, avec un mot qui change tout (« faible croissance » face à « forte croissance ») */
function intrus(it, n, prend) {
  const bons = new Set(E.racines(it.d)), vus = new Set(), l = [];
  voisines(it).forEach((v, k) => prend(v).forEach(t => { const c = E.norm(t), r = E.racines(t); if (vus.has(c) || !r.some(x => !bons.has(x))) return; vus.add(c); l.push({ t, p: r.some(x => bons.has(x)) ? 0 : 1, k }); }));
  return l.sort((a, b) => a.p - b.p || a.k - b.k).slice(0, n).map(x => x.t);
}
const suivants = (it, pose) => { let i = 0; while (pose.includes(i)) i++; if (i >= it.m.length) return []; if (it.m[i][0] !== '~') return [i]; const o = []; for (let j = i; j < it.m.length && it.m[j][0] === '~'; j++) if (!pose.includes(j)) o.push(j); return o; };
function prepare(en) {
  const it = en.it, st = en.st; if (st.pret) return; st.pret = true;
  if (en.f === 'dpz') {
    st.pose = []; st.err = 0; st.p = melange(it.m.map((p, i) => ({ t: net(p), i })).concat(intrus(it, 2, v => v.m.slice(1).map(net).filter(x => x.length > 8)).map(t => ({ t, i: -1 }))));
  } else if (en.f === 'dtr') {
    st.tr = E.defTrous(it); const bons = st.tr.filter(x => x.b).map(x => x.b);
    st.banque = melange(bons.concat(intrus(it, 3, v => E.defTrous(v).filter(x => x.b).map(x => x.b)))); st.rep = bons.map(() => null); st.sel = 0;
  }
}
const tete = (en, k) => `<div class="kind">${k}</div><div class="dft">${e(en.it.t)}</div>`;
/* Chaque idée clé est nommée avec les mots de la définition */
const jetons = (it, hits) => { const m = {}; E.defTrous(it).forEach(x => { if (x.b) m[x.g] = x.b; }); return `<div class="kws">${E.specGroups(it.kw).map((g, i) => `<span class="chip ${hits && hits[i] ? 'ok' : 'ko'}">${hits && hits[i] ? '✓' : '✗'} ${e(m[i] || (Array.isArray(g) ? g[0] : g))}</span>`).join('')}</div>`; };
/* La réponse définissait une autre notion : on la nomme, c'est l'erreur la plus utile à corriger */
const confus = id => { const x = id && A.C.byId[id]; return x ? `<p class="dfy">Tu as décrit une autre notion : ${e(x.t)}.</p>` : ''; };
const attendu = it => `<div class="dfa"><b>À savoir</b><p>${e(it.d)}.</p>${it.e ? `<span>${e(it.e)}</span>` : ''}</div>`;
/* Utilisés par le jeu LA TOUR : définitions à jouer (à apprendre d'abord), intrus, et résultat (reconstruite sans erreur = marche 1) */
V.suivants = suivants; V.intrus = (it, n, premier) => intrus(it, n, v => (premier ? v.m.slice(0, 1) : v.m.slice(1)).map(p => net(p).replace(/[,;:\s]+$/, '')));
V.pourJeu = (s, n, excl) => { const D = A.P.defs || {}, l = A.C.items.filter(i => i.type === 'definition' && i.m.length >= 3 && (s === 'tout' ? A.active(i.s) : i.s === s) && !(excl && excl.has(i.id))); return melange(l).sort((a, b) => ((D[a.id] || {}).m >= 3) - ((D[b.id] || {}).m >= 3)).slice(0, n); };
V.jeu = (it, ok) => { garde(it.id, { m: Math.max(((A.P.defs || {})[it.id] || {}).m || 0, ok ? 1 : 0) }); A.dayAdd(it.s, ok); A.winHit(ok ? 3 : 1); A.saveP(); };
V.html = function (en) {
  prepare(en); const it = en.it, st = en.st;
  if (en.f === 'dpz') {
    let h = tete(en, 'Marche 1 sur 3 · Reconstruis') + `<p class="dfl" aria-live="polite">${st.pose.map(i => `<span class="${st.vu && i === st.pose[st.pose.length - 1] ? 'pop' : ''}">${e(net(it.m[i]))}</span>`).join(' ')}${en.done ? '.' : ' <i aria-hidden="true">…</i>'}</p>`;
    if (!en.done) return h + `<p class="tiny soft">Touche les morceaux dans l'ordre. Attention : il y a des intrus.</p><div class="dfp">${st.p.map((p, k) => (p.i >= 0 && st.pose.includes(p.i) ? '' : `<button data-df="morceau" data-i="${k}" class="${p.off ? 'off' : ''} ${st.err > 1 && suivants(it, st.pose).includes(p.i) ? 'aide' : ''}" ${p.off ? 'disabled' : ''}>${e(p.t.replace(/[,;:\s]+$/, ''))}</button>`)).join('')}</div>`;
    return h + `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${en.g === 3 ? 'Sans faute' : `${st.err} erreur${st.err > 1 ? 's' : ''}`}</span>${it.e ? `<span>${e(it.e)}</span>` : ''}${en.g < 3 ? '<span class="src">Elle revient dans un instant.</span>' : ''}</div>`;
  }
  if (en.f === 'dtr') {
    let k = -1; const txt = st.tr.map(x => { if (!x.b) return e(x.t); k++; const r = st.rep[k], w = r == null ? '' : st.banque[r]; if (en.done) { const ok = E.norm(w) === E.norm(x.b); return `<span class="dfb ${ok ? 'ok' : 'ko'}">${ok ? e(x.b) : `${w ? `<s>${e(w)}</s> ` : ''}${e(x.b)}`}</span>`; } return `<button class="dfb ${k === st.sel ? 'sel' : ''}" data-df="trou" data-i="${k}" aria-label="Trou ${k + 1}">${w ? e(w) : '&nbsp;'}</button>`; }).join('');
    const h = tete(en, 'Marche 2 sur 3 · Complète') + `<p class="dfl">${txt}.</p>`;
    if (!en.done) return h + `<div class="dfp mots">${st.banque.map((w, i) => `<button data-df="mot" data-i="${i}" ${st.rep.includes(i) ? 'disabled' : ''}>${e(w)}</button>`).join('')}</div>`;
    return h + `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${st.bons}/${st.rep.length} mots justes</span>${it.e ? `<span>${e(it.e)}</span>` : ''}${en.g < 3 ? '<span class="src">Elle revient dans un instant.</span>' : ''}</div>`;
  }
  const champ = `<textarea id="ans" class="field" rows="4" placeholder="Ta définition, en une phrase" autocapitalize="sentences">${e(st.draft || '')}</textarea>`;
  if (en.f === 'dct') return tete(en, 'Définis') + champ + `<p class="tiny soft" style="margin-top:6px">Une phrase suffit : l'appli note les idées clés, pas les mots exacts. Le micro de ton clavier peut écrire à ta place.</p>`;
  let h = tete(en, 'Marche 3 sur 3 · Écris de mémoire');
  if (!en.done) return h + champ + `<p class="tiny soft" style="margin-top:6px">${E.specGroups(it.kw).length} idées clés attendues.</p>`;
  h += `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${en.g === 3 ? 'Tu la sais' : en.g === 2 ? 'Incomplète' : 'À reprendre'}</span><span>${st.typed ? '« ' + e(st.typed) + ' »' : 'Pas de réponse'}</span>${st.force ? '' : jetons(it, st.hits) + confus(st.conf)}</div>${attendu(it)}`;
  if (en.g < 3 && st.typed && !st.force) h += `<button class="btn quiet" data-df="juste" style="margin-top:8px">J'avais l'idée, avec d'autres mots</button>`;
  return h;
};
V.pied = function (en) {
  const suite = '<button class="btn sc" data-act="next1" id="primary">Continuer <kbd>Entrée</kbd></button>';
  if (en.done) return suite;
  if (en.f === 'dpz') return '<button class="btn quiet" data-df="sais">Je ne sais pas</button>';
  if (en.f === 'dtr') return `<button class="btn quiet" data-df="sais">Je ne sais pas</button><button class="btn sc" data-df="trouok" id="primary" ${en.st.rep && en.st.rep.some(r => r == null) ? 'disabled' : ''}>Corriger</button>`;
  return `<button class="btn ghost" data-df="sais">Je ne sais pas</button><button class="btn sc" data-df="ecrit" id="primary">${en.f === 'dct' ? 'Suivante' : 'Corriger'}</button>`;
};

/* ---------- Actions ---------- */
V.clic = function (t) {
  const a = t.dataset.df, s = t.dataset.s;
  if (a === 'ask') return A.feuille({ k: 'defask', s });
  if (a === 'go') { A.feuille(null, true); return V.controle(s); }
  if (a === 'train') { A.feuille(null, true); return V.entraine(s, t.dataset.ch || null); }
  if (a === 'reprendre') return V.entraine(A.fin.s, null, ratees(A.fin).slice(0, 5));
  if (a === 'compte') return compte(t.dataset.id);
  if (a === 'voir') { VOIR[t.dataset.k] = !VOIR[t.dataset.k]; const y = window.scrollY; A.render(); return window.scrollTo(0, y); }
  const R = A.R, en = R && R.cur; if (!en) return; const st = en.st, it = en.it;
  if (a === 'juste' && en.done) { const L = R.log[R.log.length - 1]; st.force = true; en.g = 3; st.sc = 1; if (L && L.id === it.id) { L.g = 3; L.sc = 1; } garde(it.id, { m: 3, s: 1 }); if (!en.re) { R.ok++; } R.re = R.re.filter(x => !(x.it.id === it.id && x.f === en.f)); A.saveP(); return A.paintRun(); }
  if (en.done) return;
  if (a === 'morceau') {
    const p = st.p[+t.dataset.i]; if (!p || p.off) return;
    if (suivants(it, st.pose).includes(p.i)) { st.pose.push(p.i); st.vu = true; if (st.pose.length === it.m.length) return note(en, st.err === 0 ? 3 : st.err === 1 ? 2 : 1, 1); return A.paintRun(); }
    st.err++; st.vu = false; if (p.i < 0) p.off = true; A.paintRun(); const b = document.querySelector(`[data-df=morceau][data-i="${t.dataset.i}"]`); if (b) b.classList.add('non'); return;
  }
  if (a === 'mot') { const i = +t.dataset.i; if (st.rep.includes(i)) return; let c = st.rep[st.sel] == null ? st.sel : st.rep.indexOf(null); if (c < 0) c = st.sel; st.rep[c] = i; const v = st.rep.indexOf(null); st.sel = v < 0 ? c : v; return A.paintRun(); }
  if (a === 'trou') { const i = +t.dataset.i; if (st.rep[i] != null) st.rep[i] = null; st.sel = i; return A.paintRun(); }
  if (a === 'trouok') { const b = st.tr.filter(x => x.b); if (st.rep.some(r => r == null)) return A.toast('Remplis tous les trous.'); st.bons = b.filter((x, k) => E.norm(st.banque[st.rep[k]]) === E.norm(x.b)).length; return note(en, st.bons === b.length ? 3 : st.bons * 2 >= b.length ? 2 : 1, 2, st.bons / b.length); }
  if (a === 'sais') { if (en.f === 'dpz') { st.pose = it.m.map((_, i) => i); st.err = Math.max(2, st.err); return note(en, 1, 1, 0); } if (en.f === 'dtr') { st.bons = 0; st.rep = st.rep.map(() => null); return note(en, 1, 2, 0); } st.typed = ''; st.hits = []; return note(en, 1, 3, 0); }
  if (a === 'ecrit') { const c = document.getElementById('ans'), v = c ? c.value.trim() : ''; if (!v) return A.toast('Écris au moins quelques mots, ou touche « Je ne sais pas ».'); const r = E.defNote(A.ctx(), v, it); st.typed = v; st.hits = r.hits; st.conf = r.conf || ''; return note(en, r.s >= 1 ? 3 : r.s >= 0.5 ? 2 : 1, 3, r.s); }
};

/* ---------- Bilans ---------- */
const VOIR = {};
const parId = L => { const o = {}; L.log.forEach(x => { if (!x.re) o[x.id] = x; }); return o; };
const ratees = L => { const b = parId(L); return (L.qids && L.qids.length ? L.qids : [...new Set(L.log.map(x => x.id))]).filter(i => !(b[i] && b[i].sc >= 1)); };
const noteDe = L => { const b = parId(L), N = L.qids.length || 1; return Math.round(200 * L.qids.reduce((a, i) => a + ((b[i] || {}).sc || 0), 0) / N) / 10; };
/* Appelé à la fin d'un round : enregistre la note du contrôle ; une définition sans réponse compte zéro */
V.clore = function (R, L, quitte) {
  if (R.kind !== 'defb') return; VOIR.j = false; const P = A.P; if (quitte) return;
  const b = parId(L); L.qids.filter(i => !b[i]).forEach(i => garde(i, { m: Math.min(2, ((P.defs || {})[i] || {}).m || 0), s: 0 }));
  L.note = noteDe(L); L.avant = P.rec.best['def:' + R.s] || 0; L.noteId = A.uid('n');
  P.notes.push({ id: L.noteId, s: R.s, label: `Contrôle de définitions · ${A.pl(L.qids.length, 'définition')}`, note: L.note, kind: 'blanc', df: true, nq: L.qids.length, w: 0.4, date: A.KEY(), u: Date.now() });
  recompense(L);
};
function recompense(L) { const P = A.P, k = 'def:' + L.s; if (L.note >= E.DEF.ok && !(P.rec.best[k] >= E.DEF.ok) && !L.gain && A.arene) { L.gain = 100; A.trefles(100); } P.rec.best[k] = Math.max(P.rec.best[k] || 0, L.note); }
/* « Compter juste » : l'élève avait l'idée avec d'autres mots ; la note est refaite */
function compte(id) {
  const L = A.fin, x = parId(L)[id]; if (!x || !x.txt) return; const y = window.scrollY;
  if (x.force) { x.sc = x.sc0; x.force = false; } else { x.sc0 = x.sc; x.sc = 1; x.force = true; }
  garde(id, { m: x.sc >= 1 ? 3 : 2, s: x.sc }); L.note = noteDe(L); const n = A.P.notes.find(z => z.id === L.noteId); if (n) { n.note = L.note; n.u = Date.now(); } recompense(L); A.saveP(); A.syncSoon(); A.render(); window.scrollTo(0, y);
}
V.bilan = function (L) {
  const b = parId(L), N = L.qids.length, ok = L.qids.filter(i => b[i] && b[i].sc >= 1), vide = L.qids.filter(i => !b[i] || !b[i].txt).length, note = L.note != null ? L.note : noteDe(L), rat = ratees(L), et = etat(L.s), bien = note >= E.DEF.ok;
  const titre = L.quit ? 'Contrôle interrompu' : L.timeout ? 'Temps écoulé' : bien ? 'Contrôle réussi' : note >= 10 ? 'Presque' : 'À reprendre';
  let h = `<div class="top"><h1>${titre}</h1></div><div class="card dfn ${bien ? 'ok' : ''}">${A.arene ? '<canvas id="dbix" width="120" height="130" aria-hidden="true"></canvas>' : ''}<div><b class="dfg">${fr(note)}<small>/20</small></b><p>${e(A.subj(L.s).nom)}</p>${L.gain ? `<span class="chip ok">Matière bouclée\u00a0! +${L.gain}\u00a0trèfles</span>` : bien ? '<span class="chip ok">Il fallait 14</span>' : `<span class="chip">Il faut 14 pour le réussir</span>`}</div></div>`;
  h += `<div class="card"><div class="kpis"><div class="kpi"><b>${ok.length}/${N}</b><span>définitions complètes</span></div><div class="kpi"><b>${vide}</b><span>sans réponse</span></div><div class="kpi"><b>${A.fmtMin(L.sec)}</b><span>durée</span></div><div class="kpi"><b>${et.sues}/${et.tot}</b><span>sues dans la matière</span></div></div><p class="small mut" style="margin:10px 0 0">${L.quit ? 'Un contrôle interrompu ne compte pas.' : bien ? "La note compte dans ton estimation. Le contrôle reviendra avant l'examen, pour vérifier que ça tient." : 'La note compte dans ton estimation. Reprends tes ratées, puis repasse-le demain.'}</p></div>`;
  if (rat.length && !L.quit) h += `<button class="btn big wide" data-df="reprendre" id="primary">Reprendre ${rat.length > 5 ? 'mes 5 premières ratées' : rat.length > 1 ? `mes ${rat.length} ratées` : 'ma ratée'}</button>`;
  const ligne = i => { const it = A.C.byId[i], x = b[i] || { sc: 0, txt: '', hits: [] }; if (!it) return ''; return `<div class="card flat dfx"><div class="row sb"><b>${e(it.t)}</b><span class="chip ${x.sc >= 1 ? 'ok' : x.sc > 0 ? 'mid' : 'ko'}">${E.nb(x.sc)} / 1</span></div><p class="small mut">${x.txt ? '« ' + e(x.txt) + ' »' : 'Pas de réponse'}</p>${x.txt && !x.force ? jetons(it, x.hits) + confus(x.conf) : ''}${attendu(it)}<div class="row sb">${x.txt && (x.sc < 1 || x.force) ? `<button class="btn quiet" data-df="compte" data-id="${e(i)}">${x.force ? 'Annuler : finalement non' : "J'avais l'idée : compter juste"}</button>` : '<span></span>'}<button class="btn quiet" data-act="flag" data-id="${e(i)}">Signaler</button></div></div>`; };
  if (!L.quit) { const l1 = L.qids.filter(i => !(b[i] && b[i].sc >= 1 && !b[i].force)), l2 = L.qids.filter(i => !l1.includes(i)); if (l1.length) h += `<h2>La correction (${l1.length})</h2>${l1.map(ligne).join('')}`; if (l2.length) h += `<button class="btn ghost wide" data-df="voir" data-k="j" style="margin-top:10px">${VOIR.j ? 'Masquer' : 'Voir'} mes ${l2.length} bonnes réponses</button>${VOIR.j ? l2.map(ligne).join('') : ''}`; }
  return h + `<button class="btn ghost wide" data-df="ask" data-s="${e(L.s)}" style="margin-top:10px">Refaire un contrôle</button><button class="btn quiet wide" data-tab="${A.arene ? 'arene' : 'today'}" style="margin-top:8px">${A.arene ? 'Arène' : 'Accueil'}</button>`;
};
V.finEntrainement = function (L) {
  const et = etat(L.s), D = A.P.defs || {}, ids = [...new Set(L.log.map(x => x.id))], su = ids.filter(i => (D[i] || {}).m >= 3);
  let h = `<div class="top"><h1>${su.length === ids.length && ids.length ? 'Tu les sais toutes' : 'Définitions travaillées'}</h1></div><div class="card"><div class="kpis"><div class="kpi"><b>${su.length}/${ids.length}</b><span>écrites de mémoire</span></div><div class="kpi"><b>${et.sues}/${et.tot}</b><span>sues dans la matière</span></div><div class="kpi"><b>${A.fmtMin(L.sec)}</b><span>durée</span></div></div>${A.bar(et.sues / Math.max(1, et.tot) * 100, 'ok')}</div><div class="card flat">${ids.map(i => { const it = A.C.byId[i]; return it ? `<div class="row sb small" style="padding:6px 0"><span>${e(it.t)}</span><span class="chip ${(D[i] || {}).m >= 3 ? 'ok' : 'mid'}">${['à reprendre', 'reconstruite', 'complétée', 'sue'][Math.min(3, (D[i] || {}).m || 0)]}</span></div>` : ''; }).join('')}</div>`;
  h += `<button class="btn big wide" data-df="train" data-s="${e(L.s)}" ${L.ch ? `data-ch="${e(L.ch)}"` : ''} id="primary">Encore 5 définitions</button><button class="btn ghost wide" data-df="ask" data-s="${e(L.s)}" style="margin-top:8px">Passer le contrôle</button><button class="btn quiet wide" data-tab="${A.arene ? 'arene' : 'today'}" style="margin-top:8px">${A.arene ? 'Arène' : 'Accueil'}</button>`;
  return h;
};
V.monte = L => { const c = document.getElementById('dbix'); if (c && BIX) BIX.portrait(c, A.tenue(), { hum: L && L.note >= E.DEF.ok ? 'joie' : '' }); };

/* ---------- Écrans : fin de matière, arène, feuille de départ ---------- */
const rond = (p, txt) => `<span class="dfr" style="--p:${Math.round(p * 100)}" aria-hidden="true"><b>${txt}</b></span>`;
const phrase = x => (x.last ? (x.last.note >= E.DEF.ok ? `Réussi : ${fr(x.best)}/20${x.du ? ". À refaire avant l'examen" : ''}` : `Dernier : ${fr(x.last.note)}/20. Il faut 14`) : x.fini ? "Tu as tout vu : c'est le moment" : x.reste ? `Prévu à la fin : encore ${A.pl(x.reste, 'question')} à voir` : 'À passer à la fin de la matière');
V.section = function (s) {
  const x = etat(s); if (!x.tot) return ''; const chs = A.subj(s).chapters.map(c => { const l = E.defsDe(A.ctx(), s, c.id), D = A.P.defs || {}; return { c, n: l.length, k: l.filter(i => (D[i.id] || {}).m >= 3).length }; }).filter(z => z.n);
  return `<h2 id="fin">Fin de la matière</h2><div class="card dfc ${x.du ? 'du' : ''}"><div class="dfh">${rond(x.sues / x.tot, x.last ? fr(x.last.note) : x.sues)}<div><h3>Contrôle de définitions</h3><p class="small mut">${e(phrase(x))}.</p><p class="tiny soft">${x.sues}/${x.tot} définitions sues</p></div></div><div class="grid2"><button class="btn ${x.fini || x.last ? '' : 'ghost'}" data-df="ask" data-s="${e(s)}">Passer le contrôle</button><button class="btn ${x.fini || x.last ? 'ghost' : ''}" data-df="train" data-s="${e(s)}">M'entraîner</button></div><details><summary>M'entraîner par chapitre</summary><div class="col" style="margin-top:8px">${chs.map(z => `<button class="btn ghost" style="justify-content:space-between" data-df="train" data-s="${e(s)}" data-ch="${e(z.c.id)}"><span>${e((z.c.code ? z.c.code + ' · ' : '') + z.c.t)}</span><span class="small">${z.k}/${z.n}</span></button>`).join('')}</div></details></div>`;
};
V.carte = s => { const x = etat(s); if (!x.tot) return ''; return `<button class="dfm ${x.du ? 'du' : ''} ${x.last && x.last.note >= E.DEF.ok ? 'ok' : ''}" data-df="ask" data-s="${e(s)}">${rond(x.sues / x.tot, x.last ? fr(x.last.note) : `${Math.round(x.sues / x.tot * 100)}%`)}<span><b>Contrôle de définitions</b><span>${e(phrase(x))}</span></span></button>`; };
V.depart = function (s) {
  const x = etat(s), n = Math.min(E.DEF.n, x.tot);
  return `<h3>Contrôle de définitions · ${e(A.subj(s).nom)}</h3><p><b>${A.pl(n, 'définition')}</b> à écrire en <b>${A.fmtMin(duree(n))}</b>. Note sur 20 et correction à la fin.</p><ul class="small mut" style="padding-left:18px;margin:0 0 10px"><li>Une phrase suffit : les idées clés comptent, pas les mots exacts.</li><li>Le chrono tourne à l'heure réelle.</li><li>Il faut 14 pour le réussir${A.arene && !(A.P.rec.best['def:' + s] >= E.DEF.ok) ? ' : 100 trèfles à la clé' : ''}.</li></ul>${!x.fini && !x.last ? `<p class="note">Il est prévu pour la fin de la matière, et il te reste ${A.pl(x.reste, 'question')} à voir. Commence plutôt par t'entraîner.</p>` : ''}<div class="col"><button class="btn ${!x.fini && !x.last ? 'ghost' : ''}" data-df="go" data-s="${e(s)}">Commencer le contrôle</button><button class="btn ${!x.fini && !x.last ? '' : 'ghost'}" data-df="train" data-s="${e(s)}">M'entraîner : 5 définitions</button>${window.RVARENE && window.RVARENE.a && A.arene && window.RVARENE.a('vdef') ? `<button class="btn ghost" data-ar="lire" data-id="vdef" data-s="${e(s)}">Voir la recette d'une définition (vidéo)</button>` : ''}<button class="btn quiet" data-act="closesheet">Plus tard</button></div>`;
};
V.texte = it => `Terme : ${it.t}\nDéfinition attendue : ${it.d}\nIdées clés : ${E.specGroups(it.kw).map(g => (Array.isArray(g) ? g.join('/') : g)).join(' ; ')}\nNote : ${it.e || ''}`;
})();
