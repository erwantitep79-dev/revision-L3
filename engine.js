/* Révisions — moteur (sans interface) : dates, correction par mots-clés, FSRS, packs, programme du jour, estimation de note, fusion des progressions.
   Utilisable dans le navigateur (window.RV) et dans Node (require) pour les tests. */
(function (root) {
'use strict';
const E = {};

/* ---------- Dates : un jour = un entier (heure locale) ---------- */
E.today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
E.dayOf = s => Math.floor(Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') / 864e5);
E.keyOf = t => new Date(t * 864e5).toISOString().slice(0, 10);
E.fmtDay = (t, opt) => new Date(t * 864e5).toLocaleDateString('fr-FR', Object.assign({ timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }, opt || {}));

/* ---------- Correction par mots-clés ---------- */
const norm = s => String(s == null ? '' : s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").replace(/-/g, ' ').replace(/[^a-z0-9/' ]/g, ' ').replace(/\s+/g, ' ').trim();
E.norm = norm;
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = []; for (let j = 0; j <= n; j++) prev[j] = j; for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
E.lev = lev;
const NUMW = { un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8', neuf: '9', dix: '10', onze: '11', douze: '12', quinze: '15', vingt: '20', trente: '30', quarante: '40', cinquante: '50', soixante: '60', cent: '100' };
const words = s => norm(s).replace(/'/g, ' ').replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').split(' ').filter(Boolean).map(w => NUMW[w] || w);
E.words = words;
const wordHit = (w, a) => { if (/^\d+$/.test(a)) return w === a; if (w.indexOf(a) === 0) return true; return a.length >= 6 && w.length >= a.length - 1 && lev(w.slice(0, a.length), a) <= 1; };
const NEG1 = { pas: 1, jamais: 1, non: 1, ni: 1, aucun: 1, aucune: 1, ne: 1, n: 1, sans: 1 }, NEG2 = { ne: 1, n: 1 };
const negated = (W, i) => !!((NEG1[W[i - 1]] && !(i === 1 && W[0] === 'non')) || NEG2[W[i - 2]]);
function altHit(W, alt) {
  const A = words(alt); if (!A.length) return false;
  if (A.length === 1) return W.some((w, i) => wordHit(w, A[0]) && !negated(W, i));
  for (let i = 0; i + A.length <= W.length; i++) { let ok = true; for (let j = 0; j < A.length && ok; j++) ok = wordHit(W[i + j], A[j]); if (ok) return true; }
  return false;
}
/* spec : [["a","b"],["c"]] (chaque groupe doit être trouvé ; un groupe = des variantes acceptées), ou ["+"|"-", groupes…] (réponse attendue oui/non) */
function splitSpec(spec) {
  if (!spec) return { pol: 0, groups: [] };
  if (!Array.isArray(spec) && spec.groupes) return { pol: spec.polarite === '+' ? 1 : spec.polarite === '-' ? -1 : 0, groups: spec.groupes };
  if (typeof spec[0] === 'string') return { pol: spec[0] === '+' ? 1 : -1, groups: spec.slice(1) };
  return { pol: 0, groups: spec };
}
E.specGroups = spec => splitSpec(spec).groups;
E.kwGrade = function (input, spec) {
  const W = words(input), sp = splitSpec(spec);
  if (!W.length || !sp.groups.length && !sp.pol) return { g: 1, hits: sp.groups.map(() => false), polOk: null, ratio: 0 };
  const w0 = W[0], said = w0 === 'oui' ? 1 : (w0 === 'non' || w0 === 'pas' || w0 === 'jamais' || w0 === 'aucun' || w0 === 'aucune') ? -1 : 0;
  const hits = sp.groups.map(gr => (Array.isArray(gr) ? gr : [gr]).some(a => altHit(W, a)));
  if (sp.pol && said && said !== sp.pol) return { g: 1, hits, polOk: false, ratio: 0 };
  let tot = sp.groups.length, h = hits.filter(Boolean).length;
  if (sp.pol && said === sp.pol) { tot++; h++; }
  const ratio = tot ? h / tot : 0;
  return { g: h === tot ? 3 : (h * 2 >= tot ? 2 : 1), hits, polOk: sp.pol ? (said === sp.pol ? true : null) : null, ratio };
};
/* Réponse « mot exact » : tolère accents, casse et une faute de frappe sur les mots longs */
E.exactHit = function (input, answers) {
  const x = norm(input); if (!x) return false;
  return (answers || []).some(a => { const y = norm(a); return x === y || (y.length >= 6 && lev(x, y) <= 1) || (/^\d+$/.test(y) && words(x).includes(y)); });
};
/* Problème de droit : formulé comme une question ? */
E.isQuestion = s => /\?\s*$/.test(String(s || '').trim());

/* ---------- FSRS-4.5 (paramètres par défaut) ---------- */
const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5, FACTOR = 19 / 81;
const clampD = d => Math.min(10, Math.max(1, d));
E.R = (t, s) => (s > 0 ? Math.pow(1 + FACTOR * Math.max(0, t) / s, DECAY) : 0);
E.interval = (s, r) => (s / FACTOR) * (Math.pow(r, 1 / DECAY) - 1);
const D0 = g => clampD(W[4] - (g - 3) * W[5]);
const nextD = (d, g) => clampD(W[7] * D0(3) + (1 - W[7]) * (d - W[6] * (g - 3)));
const recS = (d, s, r, g) => s * (Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1) + 1);
const failS = (d, s, r) => Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
E.RET = 0.9;
/* g : 1 raté, 2 incomplet / avec indice, 3 juste (4 facile, non utilisé) */
E.review = function (c, g, day, ret) {
  ret = ret || E.RET;
  const o = Object.assign({ n: 0, w: 0 }, c || {});
  if (!o.n || !(o.s > 0)) { o.s = W[g - 1]; o.d = D0(g); o.f = o.f != null ? o.f : day; }
  else {
    const r = E.R(day - o.last, o.s);
    o.d = nextD(o.d, g);
    o.s = g === 1 ? failS(o.d, o.s, r) : recS(o.d, o.s, r, g);
  }
  o.s = Math.max(0.1, Math.round(o.s * 1000) / 1000);
  o.d = Math.round(o.d * 1000) / 1000;
  o.n++; if (g === 1) o.w++;
  o.last = day; o.g = g;
  o.due = g === 1 ? day + 1 : day + Math.max(1, Math.round(E.interval(o.s, ret)));
  return o;
};
E.level = c => (!c || !c.n ? 0 : c.s < 2.5 ? 1 : c.s < 7 ? 2 : c.s < 21 ? 3 : c.s < 60 ? 4 : 5);
E.recallAt = (c, day) => (!c || !c.n ? 0 : E.R(day - c.last, c.s));

/* ---------- Reprise des anciennes progressions ---------- */
/* Révisions L3 (boîtes de Leitner) : {b, d, n, w, l, g, f} */
E.fromLeitner = function (c) {
  if (!c || !c.n) return null;
  const S = [0.6, 1.5, 3, 6, 12, 25][Math.min(5, Math.max(0, c.b | 0))];
  return { s: S, d: clampD(5 + (c.w || 0) - 0.5 * (c.b || 0)), last: c.l || 0, due: c.d || c.l || 0, n: c.n, w: c.w || 0, f: c.f != null ? c.f : c.l, g: c.g === 'ok' ? 3 : c.g === 'mid' ? 2 : 1 };
};
/* PLATINI N°10 (FSRS) : ligne « id s d MMJJ(dernière) MMJJ(échéance) n ok » de 2026 */
E.fromN10Line = function (line) {
  const p = line.trim().split(/\s+/); if (p.length < 7) return null;
  const md = x => E.dayOf('2026-' + x.slice(0, 2) + '-' + x.slice(2, 4));
  return [p[0], { s: +p[1], d: +p[2], last: md(p[3]), due: md(p[4]), n: +p[5], w: Math.max(0, +p[5] - +p[6]), f: md(p[3]), g: 3 }];
};

/* ---------- Packs : format d'échange (voir FORMAT_PACK.md) ---------- */
const TYPES = ['notion', 'classement', 'conditions', 'squelette', 'plan', 'examen'];
E.TYPES = TYPES;
E.MEMORY = { notion: 1, classement: 1 };
E.PROD = { conditions: 1, squelette: 1, plan: 1 };
const str = v => (v == null ? '' : String(v));
/* Convertit un item du format de pack (clés françaises) vers le format interne */
E.normItem = function (x, packId) {
  if (!x || typeof x !== 'object') throw new Error('item vide');
  const t = x.type || 'notion';
  if (!TYPES.includes(t)) throw new Error(`type inconnu « ${t} »`);
  const id = str(x.id).trim(); if (!id) throw new Error('item sans id');
  const s = str(x.matiere || x.s).trim(); if (!s) throw new Error(`item ${id} : matière manquante`);
  const o = { id, type: t, s, ch: str(x.chapitre != null ? x.chapitre : x.ch), pack: packId || x.pack || '', src: str(x.source || x.src) };
  if (t === 'notion') {
    o.t = str(x.titre || x.t); o.q = str(x.question || x.q); o.a = str(x.reponse || x.a);
    o.l = (x.leurres || x.l || []).map(str).filter(Boolean); o.e = str(x.explication || x.e);
    const vf = x.vf; if (vf && typeof vf === 'object') { o.vf = str(vf.enonce); o.vfv = !!vf.vrai; } else if (x.vf) { o.vf = str(x.vf); o.vfv = !!x.vfv; }
    const tr = x.trou; if (tr && typeof tr === 'object') { o.tr = str(tr.phrase); o.trA = (tr.reponses || []).map(str); } else if (x.tr) { o.tr = str(x.tr); o.trA = (x.trA || []).map(str); }
    o.kw = x.mots_cles || x.kw || null;
    if (!o.q || !o.a) throw new Error(`notion ${id} : question ou réponse manquante`);
    if (o.l.length < 2) throw new Error(`notion ${id} : il faut au moins 2 leurres`);
    if (o.tr && !/_{3,}/.test(o.tr)) throw new Error(`notion ${id} : la phrase à trou doit contenir « ___ »`);
  } else if (t === 'classement') {
    o.set = str(x.serie || x.set); o.cons = str(x.consigne || x.cons); o.cats = (x.categories || x.cats || []).map(str); o.x = str(x.enonce || x.x); o.c = +(x.bonne != null ? x.bonne : x.c); o.e = str(x.explication || x.e);
    if (o.cats.length < 2 || !(o.c >= 0 && o.c < o.cats.length) || !o.x) throw new Error(`classement ${id} : catégories, énoncé ou bonne réponse invalides`);
  } else if (t === 'conditions') {
    o.q = str(x.question || x.q); o.conds = (x.conditions || x.conds || []).map(c => ({ t: str(c.libelle || c.t), kw: c.mots_cles || c.kw }));
    const ex = x.exception || x.exc; o.exc = ex ? { t: str(ex.libelle || ex.t), kw: ex.mots_cles || ex.kw } : null; o.e = str(x.explication || x.e);
    if (!o.q || o.conds.length < 1 || o.conds.some(c => !c.t || !c.kw)) throw new Error(`conditions ${id} : question ou conditions incomplètes`);
  } else if (t === 'squelette') {
    o.faits = str(x.faits); o.q = str(x.question || x.q); o.min = +(x.minutes || x.min || 5); o.e = str(x.explication || x.e);
    const ch = x.champs || x.fields || {};
    o.fields = ['forme', 'date', 'probleme', 'regle', 'conditions', 'exception', 'conclusion'].filter(k => ch[k]).map(k => ({ k, a: str(ch[k].attendu || ch[k].a), kw: ch[k].mots_cles || ch[k].kw || null }));
    if (!o.faits || !o.q || !o.fields.find(f => f.k === 'probleme') || !o.fields.find(f => f.k === 'regle')) throw new Error(`squelette ${id} : faits, question, problème ou règle manquants`);
  } else if (t === 'plan') {
    o.sujet = str(x.sujet); o.min = +(x.minutes || x.min || 12); o.e = str(x.explication || x.e);
    const r = x.reference || x.ref || {}; o.ref = { pb: str(r.problematique || r.pb), I: str(r.I), IA: str(r.IA), IB: str(r.IB), II: str(r.II), IIA: str(r.IIA), IIB: str(r.IIB) };
    o.notions = (x.notions || []).map(n => ({ t: str(n.libelle || n.t), kw: n.mots_cles || n.kw }));
    o.pieges = (x.pieges || []).map(str);
    if (!o.sujet || !o.ref.pb || !o.ref.I || !o.ref.II) throw new Error(`plan ${id} : sujet ou plan de référence incomplet`);
  } else if (t === 'examen') {
    o.titre = str(x.titre); o.format = str(x.format || 'cas'); o.duree = +(x.duree || 180); o.sujet = str(x.sujet);
    o.etapes = (x.etapes || []).map(e => ({ t: str(e.libelle || e.t), min: +(e.minutes || e.min || 0) }));
    o.grille = (x.grille || []).map(str); o.corrige = str(x.corrige || ''); o.consignes = str(x.consignes || '');
    if (!o.sujet || !o.titre) throw new Error(`examen ${id} : titre ou sujet manquant`);
  }
  return o;
};
E.normSubject = function (m, packId) {
  const id = str(m.id).trim(); if (!id) throw new Error('matière sans id');
  return {
    id, nom: str(m.nom || id), court: str(m.court || m.nom || id), pack: packId,
    chapters: (m.chapitres || m.chapters || []).map((c, i) => ({ id: str(c.id || (id + i)), code: str(c.code || ''), t: str(c.titre || c.t || ''), noyau: str(c.noyau || ''), pieges: str(c.pieges || ''), tableau: str(c.tableau || '') })),
    examen: m.examen || null, ordre: m.ordre != null ? +m.ordre : 99
  };
};
/* Vérifie un pack et renvoie un rapport ; ne modifie rien */
E.checkPack = function (pk) {
  const errors = [], warnings = [];
  if (!pk || typeof pk !== 'object') return { ok: false, errors: ['Fichier illisible : ce n\'est pas un pack.'], warnings };
  if (pk.format !== 'revision-pack-1') errors.push('Champ « format » attendu : "revision-pack-1".');
  if (!pk.id) errors.push('Champ « id » du pack manquant.');
  const subjects = [], items = [], ids = new Set();
  (pk.matieres || []).forEach(m => { try { subjects.push(E.normSubject(m, pk.id)); } catch (e) { errors.push(e.message); } });
  (pk.items || []).forEach((x, i) => {
    try { const o = E.normItem(x, pk.id); if (ids.has(o.id)) errors.push(`id en double : ${o.id}`); ids.add(o.id); items.push(o); }
    catch (e) { errors.push(`item n° ${i + 1} : ${e.message}`); }
  });
  items.forEach(o => {
    if (o.type === 'notion') {
      const lens = [o.a].concat(o.l).map(s => s.length), mx = Math.max.apply(null, lens);
      if (o.a.length === mx && o.a.length > 1.4 * Math.min.apply(null, o.l.map(s => s.length))) warnings.push(`${o.id} : la bonne réponse du QCM est nettement la plus longue.`);
    }
  });
  return { ok: !errors.length, errors, warnings, subjects, items, pack: { id: str(pk.id), titre: str(pk.titre || pk.id), version: +(pk.version || 1), auteur: str(pk.auteur || '') } };
};

/* ---------- Programme du jour ---------- */
/* ctx : { items: [item], subjects: {id: subject}, P (progression), today, pace (s/question) } */
E.examDay = ex => (ex && ex.date ? E.dayOf(ex.date) : null);
/* ctx.only : pendant un bloc, une seule matière est proposée */
E.activeSubjects = function (ctx) {
  const P = ctx.P, t = ctx.today;
  return Object.keys(ctx.subjects).filter(s => !(P.archived && P.archived[s] > 0) && (!ctx.only || s === ctx.only)).map(s => {
    const ex = (P.exams && P.exams[s]) || null, xd = E.examDay(ex);
    const debut = ex && ex.debut ? E.dayOf(ex.debut) : null;
    return { s, ex, xd, paused: debut != null && t < debut, debut, past: xd != null && xd < t };
  });
};
const PROD_QUOTA = { cas: { squelette: 3, conditions: 4 }, dissertation: { plan: 2, conditions: 4 }, commentaire: { conditions: 3 }, qcm: {}, oral: { conditions: 3 } };
E.PROD_QUOTA = PROD_QUOTA;
const PROD_SEC = { squelette: 330, conditions: 120, plan: 780 };
/* ---------- Phases d'approche de l'examen (V3.0) ----------
   1 : apprentissage et consolidation (plus de 3 jours) ; 2 : méthode intensive (J-3 et J-2) ; 3 : préparation finale (J-1 et le jour même).
   Les cartes ne sont jamais modifiées : seule la part du cours dans la journée baisse. ctx.adapt === false rend l'ancien comportement. */
E.phase = left => (left == null || left > 3 ? 1 : left >= 2 ? 2 : 3);
E.PHASE = {
  1: { n: 1, nom: 'Apprentissage et consolidation', court: 'Apprentissage', d: 'Cours, notions, mémorisation, jurisprudence, raisonnement et méthode, en proportions équilibrées.' },
  2: { n: 2, nom: 'Préparation méthodologique intensive', court: 'Méthode intensive', d: 'Très peu de cours, presque plus de notions nouvelles : mises en situation, plans, qualification, problèmes de droit, structure du raisonnement.' },
  3: { n: 3, nom: 'Préparation finale', court: 'Préparation finale', d: 'Plus de cours : la forme de l’épreuve seulement. Le droit ne sert que dans les exercices de méthode.' }
};
/* Phase 2 : au plus 5 notions nouvelles et 20 rappels par jour (les plus fragiles) ; phase 3 : ni l'un ni l'autre, sauf quand l'épreuve est elle-même une restitution (QCM, oral). */
E.PHASE_CAP = { 2: { nw: 5, due: 20 }, 3: { nw: 0, due: 0 } };
const PROD_PHASE = {
  2: { cas: { squelette: 4, conditions: 2 }, dissertation: { plan: 3, conditions: 2 }, commentaire: { conditions: 2 }, qcm: {}, oral: { conditions: 4 } },
  3: { cas: { squelette: 4 }, dissertation: { plan: 2 }, commentaire: {}, qcm: {}, oral: { conditions: 4 } }
};
E.PROD_PHASE = PROD_PHASE;
const restit = f => f === 'qcm' || f === 'oral';
E.subjectState = function (ctx, a) {
  const P = ctx.P, t = ctx.today, its = ctx.items.filter(i => i.s === a.s);
  const mem = its.filter(i => E.MEMORY[i.type]);
  const card = id => P.cards[id];
  const seen = mem.filter(i => card(i.id) && card(i.id).n), unseen = mem.filter(i => !(card(i.id) && card(i.id).n));
  const learnedToday = mem.filter(i => card(i.id) && card(i.id).f === t).length;
  let due = seen.filter(i => card(i.id).due <= t && card(i.id).last < t);
  const xd = a.xd, fmt = (a.ex && a.ex.format) || 'cas';
  const ph = ctx.adapt === false || xd == null || xd < t || a.paused ? 1 : E.phase(xd - t), cap = E.PHASE_CAP[ph] || null;
  if (xd != null && xd - t <= 3 && xd >= t) {
    const ids = new Set(due.map(i => i.id));
    seen.forEach(i => { const c = card(i.id); if (!ids.has(i.id) && c.last < t && E.recallAt(c, xd) < 0.85) { due.push(i); ids.add(i.id); } });
  }
  due.sort((x, y) => E.recallAt(card(x.id), t) - E.recallAt(card(y.id), t));
  if (cap) {
    const doneToday = seen.filter(i => card(i.id).last === t && card(i.id).f !== t).length;
    const dueCap = restit(fmt) ? Math.max(cap.due, 20) : cap.due;
    due = due.slice(0, Math.max(0, dueCap - doneToday));
  }
  let quota = 0;
  if (unseen.length && !a.paused && !a.past) {
    const fond = a.ex && a.ex.fond ? E.dayOf(a.ex.fond) : (xd != null ? xd - 7 : t + 13);
    const last = t <= fond ? fond : (xd != null ? Math.max(t, xd - 2) : t);
    const left = Math.max(1, last - t + 1);
    quota = Math.ceil((unseen.length + learnedToday) / left);
    if (cap) quota = Math.min(quota, cap.nw);
  }
  let newLeft = Math.max(0, Math.min(unseen.length, quota - learnedToday));
  const prod = {};
  const meth = a.ex && a.ex.methode ? E.dayOf(a.ex.methode) : (xd != null ? xd - 9 : null);
  if (!a.paused && !a.past && xd != null && meth != null && t >= meth && t < xd) {
    const q = (cap && PROD_PHASE[ph][fmt]) || PROD_QUOTA[fmt] || {};
    Object.keys(q).forEach(k => { const n = its.filter(i => i.type === k).length; if (n) prod[k] = Math.min(q[k], n); });
  }
  /* Renforcement planifié : pendant un bloc, la journée contient assez de questions pour remplir le bloc (ctx.blocQ), avant tout « bonus ».
     Pas en phases 2 et 3 : le bloc se remplit de méthode, pas de cours. */
  let extra = [];
  if (!cap && ctx.blocQ && ctx.blocSubs && ctx.blocSubs.includes(a.s) && !a.paused && !a.past) {
    const done = ((E.dayStats(P, t).s || {})[a.s] || {}).q || 0, want = Math.max(0, ctx.blocQ - done - due.length - newLeft);
    if (want) {
      const dueSet = new Set(due.map(i => i.id));
      extra = seen.filter(i => !dueSet.has(i.id)).sort((x, y) => ((card(x.id).last === t) - (card(y.id).last === t)) || E.recallAt(card(x.id), t) - E.recallAt(card(y.id), t)).slice(0, want);
      /* Si le fond déjà vu ne suffit pas, on avance dans les notions pas encore vues plutôt que de proposer un bonus */
      if (extra.length < want && unseen.length > newLeft && !a.paused && !a.past) newLeft = Math.min(unseen.length, newLeft + (want - extra.length));
    }
  }
  return { s: a.s, a, mem, seen, unseen, due, quota, learnedToday, newLeft, extra, prod, items: its, ph };
};
/* Budget : minutes par jour (facultatif) pour une matière → nombre de questions au rythme réel */
E.capQ = (a, pace) => (a.ex && +a.ex.minutes > 0 ? Math.max(5, Math.floor(+a.ex.minutes * 60 / (pace || 30))) : Infinity);
/* Statistiques d'un jour, additionnées sur tous les appareils (P.ddev[appareil][jour]) */
E.dayStats = (P, t) => {
  const k = E.keyOf(t), o = { q: 0, ok: 0, s: {}, prod: {} };
  const add = d => {
    if (!d) return; o.q += d.q || 0; o.ok += d.ok || 0;
    Object.keys(d.s || {}).forEach(s => { const x = o.s[s] || (o.s[s] = { q: 0, ok: 0, sec: 0 }), y = d.s[s]; x.q += y.q || 0; x.ok += y.ok || 0; x.sec += y.sec || 0; });
    Object.keys(d.prod || {}).forEach(p => { o.prod[p] = (o.prod[p] || 0) + d.prod[p]; });
  };
  Object.values(P.ddev || {}).forEach(dv => add(dv[k]));
  add(P.days && P.days[k]);
  return o;
};
E.dayKeys = P => { const s = new Set(Object.keys(P.days || {})); Object.values(P.ddev || {}).forEach(dv => Object.keys(dv).forEach(k => s.add(k))); return [...s]; };
/* Objectif du jour, figé à la première ouverture (P.goal) */
E.computeGoal = function (ctx) {
  const t = ctx.today, pace = ctx.pace || 30, per = {};
  let q = 0, sec = 0; const prod = {};
  E.activeSubjects(ctx).forEach(a => {
    if (a.paused || a.past) return;
    const st = E.subjectState(ctx, a), done = (E.dayStats(ctx.P, t).s[a.s] || {}).q || 0;
    const need = Math.min(E.capQ(a, pace), st.due.length + st.newLeft + (st.extra ? st.extra.length : 0) + done);
    per[a.s] = { q: need, due: st.due.length, nw: st.newLeft, prod: st.prod };
    q += need; sec += need * pace;
    Object.keys(st.prod).forEach(k => { prod[k] = (prod[k] || 0) + st.prod[k]; sec += st.prod[k] * PROD_SEC[k]; });
  });
  return { v: 5, day: t, q, prod, per, sec: Math.round(sec) };
};
/* Prochaine activité : révisions dues, notions nouvelles, production, examen blanc prévu */
E.nextActivity = function (ctx, size) {
  const t = ctx.today, P = ctx.P, pace = ctx.pace || 30, ds = E.dayStats(P, t);
  const acts = E.activeSubjects(ctx).filter(a => !a.paused && !a.past);
  const sts = acts.map(a => E.subjectState(ctx, a));
  const left = st => { const done = (ds.s[st.s] || {}).q || 0; return Math.max(0, E.capQ(st.a, pace) - done); };
  const prio = st => (st.a.xd != null ? st.a.xd - t : 999);
  sts.sort((x, y) => prio(x) - prio(y));
  const dueBy = sts.map(st => ({ st, its: st.due.slice(0, left(st)) })).filter(x => x.its.length), dueTot = dueBy.reduce((a, x) => a + x.its.length, 0);
  const prodLeft = []; sts.forEach(st => Object.keys(st.prod).forEach(k => { const d = ((ds.prod || {})[st.s + ':' + k]) || 0; if (d < st.prod[k]) prodLeft.push({ s: st.s, k, n: st.prod[k] - d }); }));
  const lastKind = P.lastKind && P.lastKind.day === t ? P.lastKind.k : null;
  const memRoundsSinceProd = P.lastKind && P.lastKind.day === t ? (P.lastKind.mem || 0) : 0;
  const cands = sts.filter(st => st.newLeft > 0 && left(st) > 0), lastS = P.lastLearn && P.lastLearn.day === t ? P.lastLearn.s : null;
  const learnSt = cands.find(st => st.s !== lastS) || cands[0];
  const out = { review: dueTot, learn: learnSt ? learnSt.s : null, prod: prodLeft, sts };
  if (prodLeft.length && (memRoundsSinceProd >= 2 || (!dueTot && !learnSt))) { out.next = { k: 'prod', s: prodLeft[0].s, type: prodLeft[0].k, n: Math.min(prodLeft[0].k === 'plan' ? 1 : 3, prodLeft[0].n) }; return out; }
  /* Une seule matière par round : jamais de mélange. D'abord une pile assez grosse (examen le plus proche en premier), sinon la plus grosse pile. */
  const big = dueBy.find(x => x.its.length >= Math.ceil(size * 0.6));
  const rev = big || ((dueTot >= Math.ceil(size * 0.6) || (dueTot && !learnSt)) ? dueBy.slice().sort((a, b) => b.its.length - a.its.length || prio(a.st) - prio(b.st))[0] : null);
  if (rev) { out.next = { k: 'review', s: rev.st.s, n: Math.min(size, rev.its.length), ids: rev.its.slice(0, size).map(i => i.id) }; return out; }
  if (learnSt) { out.next = { k: 'learn', s: learnSt.s, n: Math.min(size, learnSt.newLeft, left(learnSt)) }; return out; }
  if (prodLeft.length) { out.next = { k: 'prod', s: prodLeft[0].s, type: prodLeft[0].k, n: Math.min(prodLeft[0].k === 'plan' ? 1 : 3, prodLeft[0].n) }; return out; }
  const exSt = sts.find(st => st.extra && st.extra.length);
  if (exSt) { out.next = { k: 'review', s: exSt.s, n: Math.min(size, exSt.extra.length), ids: exSt.extra.slice(0, size).map(i => i.id), extra: true }; return out; }
  out.next = { k: 'done' };
  return out;
};
/* Notions nouvelles d'une matière, dans l'ordre des chapitres */
E.freshOf = function (ctx, s) {
  const subj = ctx.subjects[s], order = {}; (subj ? subj.chapters : []).forEach((c, i) => { order[c.id] = i; });
  return ctx.items.filter(i => i.s === s && E.MEMORY[i.type] && !(ctx.P.cards[i.id] && ctx.P.cards[i.id].n))
    .sort((a, b) => ((order[a.ch] != null ? order[a.ch] : 99) - (order[b.ch] != null ? order[b.ch] : 99)) || (a.k || 0) - (b.k || 0));
};
/* Items de production à proposer : jamais faits d'abord, puis échus, puis les moins réussis */
E.prodPick = function (ctx, s, type, n) {
  const t = ctx.today, P = ctx.P;
  const its = ctx.items.filter(i => i.s === s && i.type === type);
  const key = i => { const c = P.cards[i.id]; if (!c || !c.n) return [0, i.k || 0]; if (c.due <= t && c.last < t) return [1, c.due]; return [2, c.last === t ? 9e9 : E.recallAt(c, t)]; };
  return its.map(i => ({ i, k: key(i) })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1]).slice(0, n).map(x => x.i);
};
/* Chapitre le plus fragile (au moins à moitié vu) */
E.weakest = function (ctx) {
  let best = null; const t = ctx.today;
  E.activeSubjects(ctx).forEach(a => {
    const subj = ctx.subjects[a.s]; if (!subj || a.paused) return;
    subj.chapters.forEach(ch => {
      const mem = ctx.items.filter(i => i.s === a.s && i.ch === ch.id && E.MEMORY[i.type]); if (!mem.length) return;
      const seen = mem.filter(i => ctx.P.cards[i.id] && ctx.P.cards[i.id].n); if (seen.length * 2 < mem.length) return;
      const r = seen.reduce((x, i) => x + E.recallAt(ctx.P.cards[i.id], t), 0) / seen.length;
      const err = seen.filter(i => ctx.P.cards[i.id].g === 1).length;
      const score = r - err / seen.length * 0.5;
      if (!best || score < best.score) best = { s: a.s, ch: ch.id, score, r, err, seen: seen.length, tot: mem.length };
    });
  });
  return best;
};

/* ---------- Maîtrise et estimation de note ---------- */
E.mastery = function (ctx, s, ch, day) {
  const mem = ctx.items.filter(i => i.s === s && E.MEMORY[i.type] && (ch == null || i.ch === ch));
  if (!mem.length) return { r: 0, seen: 0, tot: 0, acq: 0 };
  let r = 0, seen = 0, acq = 0;
  mem.forEach(i => { const c = ctx.P.cards[i.id]; if (c && c.n) { seen++; const x = E.recallAt(c, day); r += x; if (x >= 0.9) acq++; } });
  return { r: r / mem.length, seen, tot: mem.length, acq };
};
E.prodScore = function (P, s, n) {
  const L = (P.prod || []).filter(x => x.s === s).sort((a, b) => b.at - a.at).slice(0, n || 12);
  if (!L.length) return null;
  return { m: L.reduce((a, x) => a + x.score, 0) / L.length, n: L.length };
};
E.stepStats = function (P, s) {
  const acc = {};
  (P.prod || []).filter(x => !s || x.s === s).forEach(x => Object.keys(x.parts || {}).forEach(k => { const a = acc[k] || (acc[k] = { sum: 0, n: 0 }); a.sum += x.parts[k]; a.n++; }));
  return acc;
};
/* Fourchette de note : transparente, recalée sur les vraies notes et les examens blancs notés */
E.estimate = function (ctx, s) {
  const P = ctx.P, ex = P.exams && P.exams[s]; if (!ex || !ex.date) return null;
  const xd = E.examDay(ex), fmt = ex.format || 'cas';
  const M = E.mastery(ctx, s, null, Math.max(ctx.today, xd)).r;
  const ps = E.prodScore(P, s);
  const ev = [];
  let brute = null;
  if (fmt === 'qcm') brute = 20 * M;
  else if (ps) brute = 20 * (0.4 * M + 0.6 * ps.m);
  if (brute != null) ev.push({ k: 'calcul', v: brute, w: fmt === 'qcm' ? 1 : 0.3 + Math.min(1, ps.n / 10) });
  (P.notes || []).filter(n => n.s === s && n.note != null && n.note !== '').forEach(n => ev.push({ k: n.kind, label: n.label, v: +n.note, w: n.w != null ? +n.w : (n.kind === 'blanc' ? 1.5 : (n.memeFormat === false ? 0.5 : 1)) }));
  if (!ev.length) return { none: true, M, ps };
  const W = ev.reduce((a, x) => a + x.w, 0), c = ev.reduce((a, x) => a + x.v * x.w, 0) / W;
  const h = Math.max(1, 3 - 0.6 * W);
  const r2 = x => Math.round(x * 2) / 2;
  return { lo: Math.max(0, r2(c - h)), hi: Math.min(20, r2(c + h)), c: Math.round(c * 10) / 10, M, ps, brute, ev, W };
};
/* Moyenne de l'UE si l'épreuve est notée « colle », d'après la composition (simulation) */
E.ueAvg = function (ex, colle) {
  if (!ex || !ex.compo || !ex.compo.length || colle == null) return null;
  let tot = 0, acc = 0, hyp = false;
  for (const c of ex.compo) { let n = c.cible ? colle : c.note; if (n == null || n === '') { n = c.hyp; hyp = true; } if (n == null || n === '') return null; tot += +c.coef; acc += +c.coef * +n; }
  return tot ? { avg: Math.round(acc / tot * 10) / 10, hyp } : null;
};
/* Note à obtenir à l'épreuve pour une moyenne visée, d'après la composition de l'UE */
E.needed = function (ex, target) {
  if (!ex || !ex.compo || !ex.compo.length) return null;
  const tgt = ex.compo.find(c => c.cible); if (!tgt) return null;
  let tot = 0, acc = 0, hyp = false;
  ex.compo.forEach(c => { tot += +c.coef; if (c === tgt) return; let n = c.note; if (n == null || n === '') { n = c.hyp; hyp = true; } acc += +c.coef * +n; });
  const need = (target * tot - acc) / +tgt.coef;
  return { need: Math.round(need * 10) / 10, hyp };
};

/* ---------- Fusion de deux progressions (export d'un autre appareil) ---------- */
E.blankP = () => ({ v: 2, estH: {}, cards: {}, days: {}, ddev: {}, gone: {}, tdev: {}, prod: [], blanks: [], notes: [], exams: {}, sched: [], archived: {}, coreSeen: {}, rec: { best: {}, perfect: 0, streakBest: 0 }, win: { n: 0, best: 0, u: 0 }, settings: {}, mig: {}, upd: 0 });
E.merge = function (A, B) {
  const o = Object.assign(E.blankP(), A), n = x => x || 0;
  o.cards = Object.assign({}, B.cards || {});
  Object.keys(A.cards || {}).forEach(id => { const a = A.cards[id], b = o.cards[id]; if (!b || n(a.n) > n(b.n) || (n(a.n) === n(b.n) && n(a.last) >= n(b.last))) o.cards[id] = a; });
  o.days = Object.assign({}, B.days || {});
  Object.keys(A.days || {}).forEach(k => { const a = A.days[k], b = o.days[k]; if (!b || n(a.q) >= n(b.q)) o.days[k] = a; });
  o.tdev = {};
  [B.tdev || {}, A.tdev || {}].forEach(src => Object.keys(src).forEach(dv => { const d = o.tdev[dv] || (o.tdev[dv] = {}); Object.keys(src[dv]).forEach(k => { d[k] = Math.max(n(d[k]), n(src[dv][k])); }); }));
  const uni = (a, b, key) => { const m = {}; (b || []).concat(a || []).forEach(x => { const k = key(x); if (!m[k] || n(x.u) >= n(m[k].u)) m[k] = x; }); return Object.values(m); };
  o.ddev = {};
  const dsz = d => (d ? (d.q || 0) + Object.values(d.prod || {}).reduce((a, x) => a + x, 0) + (d.at || 0) : -1); // d.at : secondes de l'atelier, qui ne font que croître
  [B.ddev || {}, A.ddev || {}].forEach(src => Object.keys(src).forEach(dv => { const d = o.ddev[dv] || (o.ddev[dv] = {}); Object.keys(src[dv]).forEach(k => { if (dsz(src[dv][k]) >= dsz(d[k])) d[k] = src[dv][k]; }); }));
  o.gone = Object.assign({}, B.gone || {}); Object.keys(A.gone || {}).forEach(k => { o.gone[k] = Math.max(n(o.gone[k]), n(A.gone[k])); });
  const alive = x => !o.gone[x.id];
  o.prod = uni(A.prod, B.prod, x => x.id);
  /* Journées types (V3.0) : un programme par jour, le plus récent gagne ; exercices de méthode : union par id */
  o.meth = uni(A.meth, B.meth, x => x.id).sort((x, y) => n(x.at) - n(y.at)).slice(-600);
  o.jour = Object.assign({}, B.jour || {}); Object.keys(A.jour || {}).forEach(k => { const a = A.jour[k], b = o.jour[k]; if (!b || n(a.u) >= n(b.u)) o.jour[k] = a; });
  { const wa = A.win || {}, wb = B.win || {}; o.win = Object.assign({ n: 0, best: 0, u: 0 }, n(wa.u) >= n(wb.u) ? wa : wb); o.win.best = Math.max(n(wa.best), n(wb.best), n(o.win.n)); }
  o.estH = {}; [B.estH || {}, A.estH || {}].forEach(src => Object.keys(src).forEach(k => { o.estH[k] = Object.assign(o.estH[k] || {}, src[k]); }));
  o.blanks = uni(A.blanks, B.blanks, x => x.id).filter(alive);
  o.notes = uni(A.notes, B.notes, x => x.id).filter(alive);
  o.sched = uni(A.sched, B.sched, x => x.id).filter(alive);
  o.exams = Object.assign({}, B.exams || {}); Object.keys(A.exams || {}).forEach(s => { const a = A.exams[s], b = o.exams[s]; if (!b || n(a.u) >= n(b.u)) o.exams[s] = a; });
  o.archived = Object.assign({}, B.archived || {}); Object.keys(A.archived || {}).forEach(s => { if (Math.abs(n(A.archived[s])) >= Math.abs(n(o.archived[s]))) o.archived[s] = A.archived[s]; });
  o.coreSeen = Object.assign({}, B.coreSeen || {}, A.coreSeen || {});
  const ra = A.rec || {}, rb = B.rec || {};
  o.rec = { best: Object.assign({}, rb.best || {}), perfect: Math.max(n(ra.perfect), n(rb.perfect)), streakBest: Math.max(n(ra.streakBest), n(rb.streakBest)) };
  Object.keys(ra.best || {}).forEach(k => { o.rec.best[k] = Math.max(n(o.rec.best[k]), n(ra.best[k])); });
  o.settings = Object.assign({}, B.settings || {}, A.settings || {});
  o.mig = Object.assign({}, B.mig || {}, A.mig || {});
  o.upd = Math.max(n(A.upd), n(B.upd));
  return o;
};
/* Temps travaillé par jour, toutes machines confondues */
E.timeByDay = P => { const o = {}; Object.values(P.tdev || {}).forEach(d => Object.keys(d).forEach(k => { o[k] = (o[k] || 0) + d[k]; })); return o; };

if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.RV = E;
})(typeof self !== 'undefined' ? self : this);
