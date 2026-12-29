/* Révisions — moteur (sans interface) : dates, correction par mots-clés, FSRS, packs, programme du jour, estimation de note, fusion des progressions.
   Utilisable dans le navigateur (window.RV) et dans Node (require) pour les tests. */
(function (root) {
'use strict';
const E = {};

/* ---------- Dates : un jour = un entier (heure locale) ---------- */
E.today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
E.dayOf = s => Math.floor(Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') / 864e5);
E.keyOf = t => new Date(t * 864e5).toISOString().slice(0, 10);
/* Date « AAAA-MM-JJ » → jour, ou la valeur par défaut si la date est absente ou illisible */
E.dayOr = (s, dflt) => { if (!s) return dflt; const d = E.dayOf(s); return Number.isFinite(d) ? d : dflt; };
E.fmtDay = (t, opt) => new Date(t * 864e5).toLocaleDateString('fr-FR', Object.assign({ timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }, opt || {}));

/* ---------- Correction par mots-clés ---------- */
const norm = s => String(s == null ? '' : s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").replace(/-/g, ' ').replace(/[^a-z0-9/' ]/g, ' ').replace(/\s+/g, ' ').trim();
E.norm = norm;
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = []; for (let j = 0; j <= n; j++) prev[j] = j; for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
E.lev = lev;
const NUMW = { un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8', neuf: '9', dix: '10', onze: '11', douze: '12', quinze: '15', vingt: '20', trente: '30', quarante: '40', cinquante: '50', soixante: '60', cent: '100' };
const words = s => norm(s).replace(/'/g, ' ').replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').split(' ').filter(Boolean).map(w => NUMW[w] || w);
E.words = words;
/* Un mot de la réponse contient-il le mot-clé (début de mot) ? Sur les mots-clés de 6 lettres ou plus, une faute est tolérée :
   lettre changée, oubliée ou en trop (on compare aux débuts de mot de longueur voisine). */
const wordHit = (w, a) => {
  if (/^\d+$/.test(a)) return w === a;
  if (w.indexOf(a) === 0) return true;
  if (a.length < 6 || w.length < a.length - 1) return false;
  for (let L = a.length - 1; L <= a.length + 1; L++) if (L <= w.length && lev(w.slice(0, L), a) <= 1) return true;
  return false;
};
const NEG1 = { pas: 1, jamais: 1, non: 1, ni: 1, aucun: 1, aucune: 1, ne: 1, n: 1, sans: 1 }, NEG2 = { ne: 1, n: 1 };
const NEGW = { pas: 1, plus: 1, jamais: 1, rien: 1, aucun: 1, aucune: 1, point: 1, guere: 1, nullement: 1, personne: 1, ni: 1 };
/* « ne … que » (« n'est tenu que », « ne peut opposer que ») : restriction, pas négation.
   Il faut un « que » dans les 3 mots après le mot-clé, sans vraie négation (pas, plus, jamais…) entre « ne » et ce « que ». */
const restrictive = (W, ne, i) => {
  for (let j = i + 1; j <= i + 3 && j < W.length; j++) {
    if (W[j] === 'que' || W[j] === 'qu') { for (let k = ne + 1; k < j; k++) if (NEGW[W[k]]) return false; return true; }
  }
  return false;
};
const negated = (W, i) => {
  if (NEG1[W[i - 1]] && !(i === 1 && W[0] === 'non')) return NEG2[W[i - 1]] ? !restrictive(W, i - 1, i) : true;
  if (NEG2[W[i - 2]]) return !restrictive(W, i - 2, i);
  return false;
};
function altHit(W, alt) {
  const A = words(alt); if (!A.length) return false;
  if (A.length === 1) return W.some((w, i) => wordHit(w, A[0]) && !negated(W, i));
  for (let i = 0; i + A.length <= W.length; i++) { let ok = true; for (let j = 0; j < A.length && ok; j++) ok = wordHit(W[i + j], A[j]); if (ok) return true; }
  return false;
}
/* spec : [["a","b"],["c"]] (chaque groupe doit être trouvé ; un groupe = des variantes acceptées), ou ["+"|"-", groupes…] (réponse attendue oui/non) */
/* Tolère les formes mal écrites sans planter : une chaîne seule = un groupe ; une liste à plat ["a","b"] = deux groupes (pas une polarité). */
const groupOk = gr => typeof gr === 'string' || typeof gr === 'number' || (Array.isArray(gr) && gr.length > 0);
function splitSpec(spec) {
  if (!spec) return { pol: 0, groups: [] };
  if (typeof spec === 'string') return { pol: 0, groups: [spec] };
  if (!Array.isArray(spec)) {
    if (typeof spec === 'object' && Array.isArray(spec.groupes)) return { pol: spec.polarite === '+' ? 1 : spec.polarite === '-' ? -1 : 0, groups: spec.groupes.filter(groupOk) };
    return { pol: 0, groups: [] };
  }
  if (spec[0] === '+' || spec[0] === '-') return { pol: spec[0] === '+' ? 1 : -1, groups: spec.slice(1).filter(groupOk) };
  return { pol: 0, groups: spec.filter(groupOk) };
}
E.specGroups = spec => splitSpec(spec).groups;
E.specPol = spec => { const p = splitSpec(spec).pol; return p > 0 ? '+' : p < 0 ? '-' : null; };
/* Défaut de forme des mots-clés d'un pack (chaîne vide si tout va bien) */
E.specIssue = function (spec) {
  if (spec == null) return '';
  if (typeof spec === 'string') return 'mots_cles est une chaîne : attendu une liste de groupes, ex. [["requalif"], ["cdi"]]';
  if (!Array.isArray(spec)) return spec && typeof spec === 'object' && Array.isArray(spec.groupes) ? '' : 'mots_cles illisible : attendu une liste de groupes';
  const body = (spec[0] === '+' || spec[0] === '-') ? spec.slice(1) : spec;
  if (body.some(gr => typeof gr === 'string')) return 'mots_cles contient des mots hors groupe : chaque mot compte comme un groupe obligatoire ; pour des variantes, écrire [["a", "b"]], pour une réponse oui/non commencer par "+" ou "-"';
  if (body.some(gr => !Array.isArray(gr) || !gr.length || gr.some(a => typeof a !== 'string' || !a.trim()))) return 'mots_cles contient un groupe vide ou illisible';
  if (!body.length && !(spec[0] === '+' || spec[0] === '-')) return 'mots_cles est vide';
  return '';
};
E.kwGrade = function (input, spec) {
  const W = words(input), sp = splitSpec(spec);
  if (!W.length || !sp.groups.length && !sp.pol) return { g: 1, hits: sp.groups.map(() => false), polOk: null, ratio: 0 };
  const w0 = W[0], said = w0 === 'oui' ? 1 : (w0 === 'non' || w0 === 'pas' || w0 === 'jamais' || w0 === 'aucun' || w0 === 'aucune') ? -1 : 0;
  const hits = sp.groups.map(gr => (Array.isArray(gr) ? gr : [gr]).some(a => altHit(W, a)));
  if (sp.pol && said && said !== sp.pol) return { g: 1, hits, polOk: false, ratio: 0 };
  let tot = sp.groups.length, h = hits.filter(Boolean).length;
  if (sp.pol && said === sp.pol) { tot++; h++; }
  /* Seulement une polarité attendue, et ni « oui » ni « non » dans la réponse : impossible de trancher */
  if (!tot) return { g: 2, hits, polOk: null, ratio: 0 };
  const ratio = h / tot;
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
  /* Carte neuve, ou abîmée (stabilité, difficulté ou date illisibles) : elle repart comme au premier passage au lieu de propager NaN */
  if (!o.n || !(o.s > 0) || !Number.isFinite(o.s) || !Number.isFinite(o.d) || !Number.isFinite(o.last)) { o.s = W[g - 1]; o.d = D0(g); o.f = Number.isFinite(o.f) ? o.f : day; o.n = o.n || 0; o.w = o.w || 0; }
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
  const c = { s: +p[1], d: +p[2], last: md(p[3]), due: md(p[4]), n: +p[5], w: Math.max(0, +p[5] - +p[6]), f: md(p[3]), g: 3 };
  if (!['s', 'd', 'last', 'due', 'n', 'w'].every(k => Number.isFinite(c[k]))) return null;
  return [p[0], c];
};

/* ---------- Packs : format d'échange (voir FORMAT_PACK.md) ---------- */
const TYPES = ['notion', 'classement', 'conditions', 'squelette', 'plan', 'examen', 'definition', 'calcul'];
E.TYPES = TYPES;
E.MEMORY = { notion: 1, classement: 1 };
E.PROD = { conditions: 1, squelette: 1, plan: 1, calcul: 1 };
const str = v => (v == null ? '' : String(v));
/* Champ liste : absent = liste vide ; autre chose qu'une liste = erreur claire (au lieu de « x.map is not a function ») */
const list = (v, what, id) => { if (v == null || v === '' || v === false) return []; if (Array.isArray(v)) return v; throw new Error(`${id} : « ${what} » doit être une liste`); };
const obj = (v, what, id) => { if (v && typeof v === 'object') return v; throw new Error(`${id} : un élément de « ${what} » est illisible`); };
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
    o.l = list(x.leurres || x.l, 'leurres', `notion ${id}`).map(str).filter(Boolean); o.e = str(x.explication || x.e);
    const vf = x.vf; if (vf && typeof vf === 'object') { o.vf = str(vf.enonce); o.vfv = !!vf.vrai; } else if (x.vf) { o.vf = str(x.vf); o.vfv = !!x.vfv; }
    const tr = x.trou; if (tr && typeof tr === 'object') { o.tr = str(tr.phrase); o.trA = list(tr.reponses, 'trou.reponses', `notion ${id}`).map(str); } else if (x.tr) { o.tr = str(x.tr); o.trA = list(x.trA, 'trA', `notion ${id}`).map(str); }
    o.kw = x.mots_cles || x.kw || null;
    /* Question courte des jeux (facultative) : { q, a, l: [leurre, leurre] } */
    const mn = x.mini || x.j; if (mn && typeof mn === 'object' && mn.q && mn.a) o.j = { q: str(mn.q), a: str(mn.a), l: list(mn.l || mn.leurres, 'mini.l', `notion ${id}`).map(str).filter(Boolean) };
    if (!o.q || !o.a) throw new Error(`notion ${id} : question ou réponse manquante`);
    if (o.l.length < 2) throw new Error(`notion ${id} : il faut au moins 2 leurres`);
    if (o.tr && !/_{3,}/.test(o.tr)) throw new Error(`notion ${id} : la phrase à trou doit contenir « ___ »`);
  } else if (t === 'classement') {
    o.set = str(x.serie || x.set); o.cons = str(x.consigne || x.cons); o.cats = list(x.categories || x.cats, 'categories', `classement ${id}`).map(str); o.x = str(x.enonce || x.x); o.c = +(x.bonne != null ? x.bonne : x.c); o.e = str(x.explication || x.e);
    if (o.cats.length < 2 || !(o.c >= 0 && o.c < o.cats.length) || !o.x) throw new Error(`classement ${id} : catégories, énoncé ou bonne réponse invalides`);
  } else if (t === 'conditions') {
    o.q = str(x.question || x.q); o.conds = list(x.conditions || x.conds, 'conditions', `conditions ${id}`).map(c => { obj(c, 'conditions', `conditions ${id}`); return { t: str(c.libelle || c.t), kw: c.mots_cles || c.kw }; });
    const ex = x.exception || x.exc; o.exc = ex ? { t: str(obj(ex, 'exception', `conditions ${id}`).libelle || ex.t), kw: ex.mots_cles || ex.kw } : null; o.e = str(x.explication || x.e);
    /* « Présentez deux statuts » : autant d'idées que demandé suffisent, parmi celles de la liste */
    const rq = +(x.requis || x.req) || 0; if (rq > 0 && rq < o.conds.length) o.req = rq;
    if (!o.q || o.conds.length < 1 || o.conds.some(c => !c.t || !c.kw)) throw new Error(`conditions ${id} : question ou conditions incomplètes`);
  } else if (t === 'squelette') {
    o.faits = str(x.faits); o.q = str(x.question || x.q); o.min = +(x.minutes || x.min || 5); o.e = str(x.explication || x.e);
    const ch = x.champs || x.fields || {};
    o.fields = ['forme', 'date', 'probleme', 'regle', 'conditions', 'exception', 'conclusion'].filter(k => ch[k]).map(k => ({ k, a: str(ch[k].attendu || ch[k].a), kw: ch[k].mots_cles || ch[k].kw || null }));
    if (!o.faits || !o.q || !o.fields.find(f => f.k === 'probleme') || !o.fields.find(f => f.k === 'regle')) throw new Error(`squelette ${id} : faits, question, problème ou règle manquants`);
  } else if (t === 'plan') {
    o.sujet = str(x.sujet); o.min = +(x.minutes || x.min || 12); o.e = str(x.explication || x.e);
    const r = x.reference || x.ref || {}; o.ref = { pb: str(r.problematique || r.pb), I: str(r.I), IA: str(r.IA), IB: str(r.IB), II: str(r.II), IIA: str(r.IIA), IIB: str(r.IIB) };
    o.notions = list(x.notions, 'notions', `plan ${id}`).map(n => { obj(n, 'notions', `plan ${id}`); return { t: str(n.libelle || n.t), kw: n.mots_cles || n.kw }; });
    o.pieges = list(x.pieges, 'pieges', `plan ${id}`).map(str);
    if (!o.sujet || !o.ref.pb || !o.ref.I || !o.ref.II) throw new Error(`plan ${id} : sujet ou plan de référence incomplet`);
  } else if (t === 'examen') {
    o.titre = str(x.titre); o.format = str(x.format || 'cas'); o.duree = +(x.duree || 180); o.sujet = str(x.sujet);
    o.etapes = list(x.etapes, 'etapes', `examen ${id}`).map(e => { obj(e, 'etapes', `examen ${id}`); return { t: str(e.libelle || e.t), min: +(e.minutes || e.min || 0) }; });
    o.grille = list(x.grille, 'grille', `examen ${id}`).map(str); o.corrige = str(x.corrige || ''); o.consignes = str(x.consignes || '');
    if (!o.sujet || !o.titre) throw new Error(`examen ${id} : titre ou sujet manquant`);
  } else if (t === 'definition') {
    /* Terme à définir. « morceaux » : la définition découpée pour l'exercice de reconstruction ; un « ~ » devant un morceau = ordre libre avec ses voisins marqués */
    o.t = str(x.terme || x.t); o.m = list(x.morceaux || x.m, 'morceaux', `définition ${id}`).map(str).filter(Boolean);
    o.d = str(x.definition || x.d) || o.m.map(p => p.replace(/^~/, '')).join(' '); o.kw = x.mots_cles || x.kw || null; o.e = str(x.note || x.explication || x.e);
    if (!o.t || !o.d) throw new Error(`définition ${id} : terme ou définition manquant`);
    if (!E.specGroups(o.kw).length) throw new Error(`définition ${id} : mots_cles manquants (la réponse écrite ne peut pas être corrigée)`);
  } else if (t === 'calcul') {
    /* Exercice de calcul dont les chiffres changent à chaque fois : voir E.tirerCalcul */
    o.t = str(x.titre || x.t); o.cas = list(x.cas, 'cas', `calcul ${id}`); o.vars = x.variables || x.vars || {}; o.calc = list(x.calculs || x.calc, 'calculs', `calcul ${id}`).map(c => [str(c[0]), str(c[1])]); o.garde = str(x.garde);
    o.enonce = str(x.enonce); o.tab = str(x.tableau || x.tab); o.meth = str(x.methode || x.meth); o.e = str(x.explication || x.e);
    o.qs = list(x.questions || x.qs, 'questions', `calcul ${id}`).map(q => { obj(q, 'questions', `calcul ${id}`); return { q: str(q.question || q.q), r: str(q.reponse || q.r), u: str(q.unite || q.u), d: q.decimales != null ? +q.decimales : q.d != null ? +q.d : 2, tol: q.tolerance != null ? +q.tolerance : q.tol != null ? +q.tol : null, a: str(q.aide || q.a), c: str(q.corrige || q.c), p: list(q.pieges || q.p, 'pieges', `calcul ${id}`).map(z => [str(z[0]), str(z[1])]) }; });
    if (!o.t || !o.enonce || !o.qs.length || o.qs.some(q => !q.q || !q.r)) throw new Error(`calcul ${id} : titre, énoncé ou questions incomplets`);
    /* Un tirage d'essai : une formule fausse est refusée à l'import, pas découverte par l'élève */
    try { E.tirerCalcul(o, () => 0); E.tirerCalcul(o, () => 0.999); } catch (e) { throw new Error(`calcul ${id} : ${e.message}`); }
  }
  return o;
};

/* ---------- Calculs : petites formules écrites dans le pack, lues sans exécuter de code ----------
   Nombres (point décimal), noms de variables, + - * / ( ), comparaisons, et arrondi(x;n) sup(x) inf(x) min max abs si(test;oui;non). */
const FONC = {
  arrondi: (x, n) => { const p = Math.pow(10, n || 0); return Math.round((x + (x < 0 ? -1e-9 : 1e-9)) * p) / p; }, sup: x => Math.ceil(x - 1e-9), inf: x => Math.floor(x + 1e-9),
  min: Math.min, max: Math.max, abs: Math.abs, si: (c, a, b) => (c ? a : b)
};
E.calcule = function (src, v) {
  const txt = String(src).replace(/\s+/g, ''), tk = txt.match(/\d+(?:\.\d+)?|[a-zA-Z_]\w*|<=|>=|==|!=|[-+*/()<>;]/g) || []; let i = 0;
  if (!tk.length || tk.join('') !== txt) throw new Error(`formule illisible « ${src} »`);
  const mange = t => { if (tk[i] !== t) throw new Error(`« ${t} » attendu dans « ${src} »`); i++; };
  const prim = () => {
    const t = tk[i++]; if (t === undefined) throw new Error(`formule incomplète « ${src} »`);
    if (t === '(') { const x = cmp(); mange(')'); return x; }
    if (/^\d/.test(t)) return +t;
    if (/^[a-zA-Z_]/.test(t)) {
      if (tk[i] === '(') { if (!Object.prototype.hasOwnProperty.call(FONC, t)) throw new Error(`fonction inconnue « ${t} »`); i++; const a = [cmp()]; while (tk[i] === ';') { i++; a.push(cmp()); } mange(')'); return FONC[t].apply(null, a); }
      if (!v || !Object.prototype.hasOwnProperty.call(v, t) || typeof v[t] !== 'number') throw new Error(`variable inconnue « ${t} »`); return v[t];
    }
    throw new Error(`formule illisible « ${src} »`);
  };
  const un = () => { if (tk[i] === '-') { i++; return -un(); } if (tk[i] === '+') { i++; return un(); } return prim(); };
  const mul = () => { let x = un(); while (tk[i] === '*' || tk[i] === '/') { const o = tk[i++], y = un(); x = o === '*' ? x * y : x / y; } return x; };
  const add = () => { let x = mul(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++], y = mul(); x = o === '+' ? x + y : x - y; } return x; };
  const cmp = () => { let x = add(); while (/^(<=|>=|==|!=|<|>)$/.test(tk[i] || '')) { const o = tk[i++], y = add(), d = x - y, e = 1e-9; x = (o === '<' ? d < -e : o === '>' ? d > e : o === '<=' ? d <= e : o === '>=' ? d >= -e : o === '==' ? Math.abs(d) <= e : Math.abs(d) > e) ? 1 : 0; } return x; };
  const r = cmp(); if (i !== tk.length) throw new Error(`formule illisible « ${src} »`); if (!Number.isFinite(r)) throw new Error(`résultat impossible « ${src} »`); return r;
};
/* Nombre à la française : 1 265,24. Sans d : jusqu'à 2 décimales, sans zéro inutile */
E.nb = function (x, d) {
  if (typeof x !== 'number') return String(x);
  const k = Math.round(x * 1e6) / 1e6; let t = d != null ? FONC.arrondi(k, d).toFixed(d) : Number.isInteger(k) ? String(k) : String(FONC.arrondi(k, 2));
  const [a, b] = t.replace('-', '').split('.'); return (k < 0 && +t !== 0 ? '−' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + (b ? ',' + b : '');
};
/* Texte à trous d'un calcul : {nom} ou {nom:2} (nombre de décimales) */
const remplit = (t, v) => String(t).replace(/\{(\w+)(?::(\d))?\}/g, (z, n, d) => { if (!Object.prototype.hasOwnProperty.call(v, n)) throw new Error(`variable inconnue « ${n} » dans un texte`); return E.nb(v[n], d != null ? +d : null); });
/* Tire les données d'un exercice : une ligne de « cas », chaque variable dans sa liste ou son intervalle, puis les calculs dans l'ordre.
   « garde » : condition à respecter, sinon on retire. Une erreur classique qui tombe sur la bonne réponse est oubliée. */
E.tirerCalcul = function (it, rnd) {
  rnd = rnd || Math.random; const un = l => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))];
  for (let essai = 0; ; essai++) {
    const v = {}; if (it.cas.length) Object.assign(v, un(it.cas));
    Object.keys(it.vars).forEach(k => { const d = it.vars[k]; v[k] = Array.isArray(d) ? un(d) : Math.round((d.min + Math.min(Math.round((d.max - d.min) / d.pas), Math.floor(rnd() * (Math.round((d.max - d.min) / d.pas) + 1))) * d.pas) * 1e6) / 1e6; });
    it.calc.forEach(([k, e]) => { v[k] = E.calcule(e, v); });
    if (it.garde && essai < 80 && !E.calcule(it.garde, v)) continue;
    return { v, enonce: remplit(it.enonce, v), meth: remplit(it.meth, v), qs: it.qs.map(q => {
      const r = E.calcule(q.r, v), tol = q.tol != null ? q.tol : q.d === 0 ? 0 : q.d >= 2 && q.u === '€' ? 0.05 : 0.011;
      return { q: remplit(q.q, v), r, u: q.u, d: q.d, tol, a: remplit(q.a, v), c: remplit(q.c, v), p: q.p.map(([e, m]) => [E.calcule(e, v), remplit(m, v)]).filter(z => Math.abs(z[0] - r) > Math.max(tol, 0.011)) };
    }) };
  }
};
/* Nombre tapé par l'élève : « 1 265,24 € », « 1.265,24 », « 1265.24 ». « 1.265 » peut se lire de deux façons : on rend les deux. */
E.lireNombres = function (t) {
  const s = String(t == null ? '' : t).replace(/[\s\u00a0\u202f€%]/g, '').replace(/−/g, '-').replace(/(euros?|eur|jours?|heures?|mois|ans?|h|j)$/i, '').replace(/^=/, '');
  if (!/^-?[\d.,]+$/.test(s) || !/\d/.test(s)) return [];
  const out = []; if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) out.push(+s.replace(/\./g, '').replace(',', '.')); if (/^-?\d*([.,]\d+)?$/.test(s)) out.push(+s.replace(',', '.'));
  return out.filter(Number.isFinite);
};
/* Note une réponse chiffrée : juste, erreur classique reconnue (message), ou presque juste (arrondi trop tôt) */
E.noteCalcul = function (txt, q) {
  const l = E.lireNombres(txt); if (!l.length) return { ok: false, vide: true, m: 'Écris un nombre.' };
  if (l.some(x => Math.abs(x - q.r) <= q.tol + 1e-9)) return { ok: true };
  for (const x of l) { const p = q.p.find(z => Math.abs(z[0] - x) <= Math.max(q.tol, 0.011) + 1e-9); if (p) return { ok: false, piege: true, m: p[1] }; }
  if (q.d > 0 && l.some(x => Math.abs(x - q.r) <= Math.max(0.02, Math.abs(q.r) * 0.005))) return { ok: false, presque: true, m: 'Presque : tu as sûrement arrondi trop tôt. Garde tous les chiffres et arrondis à la fin.' };
  if (l.some(x => Math.abs(x + q.r) <= q.tol + 1e-9) && q.r) return { ok: false, m: 'Le bon nombre, mais avec le mauvais signe.' };
  return { ok: false, m: '' };
};

/* ---------- Définitions : contrôle de fin de matière ----------
   P.defs[id] = { m : marche atteinte (1 reconstruite, 2 complétée, 3 écrite de mémoire), s : dernière note (0 à 1), n : essais écrits, u }. */
E.DEF = { n: 20, min: 6, ok: 14, sec: 75 };
/* Le terme recopié ne rapporte rien (« Le crédit d'impôt, c'est… ») : il est retiré de la réponse avant la recherche des idées clés */
const sansS = w => (w.length > 3 ? w.replace(/[sx]$/, '') : w);
function sansTerme(txt, t) {
  const W = words(txt), T = words(String(t).replace(/\([^)]*\)/g, ' ')), out = []; if (!T.length) return txt;
  for (let i = 0; i < W.length;) { let k = 0; while (k < T.length && i + k < W.length && sansS(W[i + k]) === sansS(T[k])) k++; if (k === T.length) i += k; else out.push(W[i++]); }
  return out.join(' ');
}
/* Note d'une définition écrite : part des idées clés trouvées, au quart près */
E.noteDef = function (txt, it) { const r = E.kwGrade(sansTerme(txt, it.t), it.kw), n = r.hits.length; return { s: n ? Math.round(r.hits.filter(Boolean).length / n * 4) / 4 : 0, hits: r.hits }; };
/* La réponse décrit une autre notion de la matière : elle en a toutes les idées clés et lui ressemble nettement plus qu'à la bonne définition */
const VIDES = { dans: 1, avec: 1, pour: 1, sans: 1, leur: 1, leurs: 1, cette: 1, elle: 1, elles: 1, sont: 1, entre: 1, plus: 1, moins: 1, donc: 1, comme: 1, mais: 1, etre: 1, avoir: 1, tout: 1, tous: 1, toute: 1, toutes: 1, autre: 1, autres: 1, quand: 1, chaque: 1 };
const racines = t => [...new Set(words(t).filter(w => w.length > 3 && !VIDES[w]).map(w => w.slice(0, 6)))];
E.racines = racines;
E.defConfond = function (ctx, txt, it) {
  const T = racines(sansTerme(txt, it.t)), S = new Set(T); if (T.length < 3) return null;
  const sim = x => { const D = racines(x.d); return D.filter(w => S.has(w)).length / Math.sqrt(Math.max(1, D.length) * T.length); }, s0 = sim(it) * (E.noteDef(txt, it).s > 0.5 ? 1.1 : 1.02); let best = null;
  E.defsDe(ctx, it.s).forEach(x => { if (x.id === it.id || E.noteDef(txt, x).s < 1) return; const s = sim(x); if (s >= 0.45 && s > s0 && (!best || s > best.s)) best = { x, s }; });
  return best ? best.x : null;
};
/* Note complète : une réponse qui définit une autre notion ne rapporte pas plus d'un quart de point */
E.defNote = function (ctx, txt, it) { const r = E.noteDef(txt, it); if (r.s < 1) { const x = E.defConfond(ctx, txt, it); if (x) { r.conf = x.id; r.s = Math.min(r.s, 0.25); } } return r; };
E.defsDe = (ctx, s, ch) => ctx.items.filter(i => i.type === 'definition' && i.s === s && (!ch || i.ch === ch));
const defLast = (P, s) => (P.notes || []).filter(n => n && n.df && n.s === s).sort((a, b) => (b.u || 0) - (a.u || 0))[0] || null;
/* État des définitions d'une matière : combien, combien sues (écrites de mémoire), dernier contrôle, notions encore à voir avant la fin de la matière */
E.defEtat = function (ctx, s) {
  const its = E.defsDe(ctx, s), D = ctx.P.defs || {}, mem = ctx.items.filter(i => i.s === s && E.MEMORY[i.type]), last = defLast(ctx.P, s);
  const reste = mem.filter(i => !(ctx.P.cards[i.id] && ctx.P.cards[i.id].n)).length, notes = (ctx.P.notes || []).filter(n => n && n.df && n.s === s);
  return { tot: its.length, sues: its.filter(i => D[i.id] && D[i.id].m >= 3).length, vues: its.filter(i => D[i.id] && D[i.id].m).length, last, best: notes.length ? Math.max.apply(null, notes.map(n => +n.note)) : null, reste, mem: mem.length, fini: mem.length > 0 && !reste, du: E.defDu(ctx, s) };
};
/* Contrôle à proposer dans le programme : toute la matière a été vue (ou l'examen est dans 3 jours ou moins), et
   il n'a jamais été passé, ou pas encore réussi (14/20), ou l'examen est dans 4 jours ou moins et le dernier a plus de 3 jours. Un par jour au plus. */
E.defDu = function (ctx, s) {
  const its = E.defsDe(ctx, s); if (its.length < E.DEF.min) return false;
  const a = E.activeSubjects(Object.assign({}, ctx, { only: s }))[0]; if (!a || a.paused || a.past) return false;
  const t = ctx.today, left = a.xd != null ? a.xd - t : null, L = defLast(ctx.P, s), k = L ? E.dayOr(L.date, 0) : 0;
  if (L && k === t) return false;
  const mem = ctx.items.filter(i => i.s === s && E.MEMORY[i.type]); if (!mem.length) return false;
  const fini = mem.every(i => ctx.P.cards[i.id] && ctx.P.cards[i.id].n), pres = left != null && left <= 3;
  if (!fini && !pres) return false;
  return !L || L.note < E.DEF.ok || (left != null && left <= 4 && t - k > 3);
};
/* Tirage d'un contrôle : tous les chapitres représentés ; dans chacun, les définitions ratées ou jamais écrites d'abord, puis les plus anciennes */
E.defTirage = function (ctx, s, n, ch, rnd) {
  rnd = rnd || Math.random; const D = ctx.P.defs || {}, by = {}; E.defsDe(ctx, s, ch).forEach(i => { (by[i.ch] = by[i.ch] || []).push(i); });
  const key = i => { const d = D[i.id]; return !d || !d.n ? 0 : d.s < 1 ? 1 : 2 + (d.u || 0) / 1e14; };
  const ls = Object.values(by).map(l => l.map(i => ({ i, k: key(i), r: rnd() })).sort((a, b) => a.k - b.k || a.r - b.r).map(x => x.i)), tot = ls.reduce((a, l) => a + l.length, 0), out = [];
  if (tot <= n) ls.forEach(l => out.push.apply(out, l));
  else { ls.forEach(l => { l.q = Math.max(1, Math.floor(n * l.length / tot)); }); ls.forEach(l => out.push.apply(out, l.slice(0, l.q))); const reste = [].concat.apply([], ls.map(l => l.slice(l.q))).map(i => ({ i, k: key(i), r: rnd() })).sort((a, b) => a.k - b.k || a.r - b.r); while (out.length < n && reste.length) out.push(reste.shift().i); out.length = Math.min(out.length, n); }
  return out.map(i => ({ i, r: rnd() })).sort((a, b) => a.r - b.r).map(x => x.i);
};
/* Exercice « compléter » : la définition coupée en textes et en trous, un trou par idée clé retrouvée dans la phrase */
E.defTrous = function (it) {
  const re = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu, mots = []; let m; while ((m = re.exec(it.d))) mots.push({ a: m.index, b: m.index + m[0].length, w: words(m[0]) });
  const pris = new Set(), trous = [];
  E.specGroups(it.kw).forEach((gr, g) => {
    for (const alt of (Array.isArray(gr) ? gr : [gr])) {
      const A = words(alt); if (!A.length) continue;
      for (let i = 0; i < mots.length; i++) {
        /* l' ou d' collés au mot restent hors du trou */
        const w0 = mots[i].w; let k = w0.length > 1 && w0[0].length === 1 ? 1 : 0, j = i, n = 0, deb = mots[i].a; if (k) deb = mots[i].a + it.d.slice(mots[i].a, mots[i].b).search(/['’]/) + 1;
        while (n < A.length && j < mots.length) { if (k >= mots[j].w.length) { j++; k = 0; continue; } if (!wordHit(mots[j].w[k], A[n])) break; n++; k++; }
        if (n < A.length) continue; if (k === 0 && j > i) j--;
        let libre = true; for (let z = i; z <= j; z++) if (pris.has(z)) libre = false; if (!libre) continue;
        for (let z = i; z <= j; z++) pris.add(z); trous.push({ a: deb, b: mots[j].b, g }); return;
      }
    }
  });
  trous.sort((x, y) => x.a - y.a); const out = []; let p = 0;
  trous.forEach(t => { if (t.a > p) out.push({ t: it.d.slice(p, t.a) }); out.push({ b: it.d.slice(t.a, t.b), g: t.g }); p = t.b; }); if (p < it.d.length) out.push({ t: it.d.slice(p) });
  return out;
};
E.normSubject = function (m, packId) {
  if (!m || typeof m !== 'object') throw new Error('matière illisible');
  const id = str(m.id).trim(); if (!id) throw new Error('matière sans id');
  return {
    id, nom: str(m.nom || id), court: str(m.court || m.nom || id), pack: packId,
    chapters: list(m.chapitres || m.chapters, 'chapitres', `matière ${id}`).filter(c => c && typeof c === 'object').map((c, i) => ({ id: str(c.id || (id + i)), code: str(c.code || ''), t: str(c.titre || c.t || ''), noyau: str(c.noyau || ''), pieges: str(c.pieges || ''), tableau: str(c.tableau || '') })),
    examen: m.examen || null, ordre: m.ordre != null ? +m.ordre : 99
  };
};
E.FORMATS = ['cas', 'dissertation', 'commentaire', 'qcm', 'oral', 'cours'];
/* Mots absolus : s'ils n'apparaissent que dans les leurres, ils servent d'indice pour deviner */
const ABSOLUTE = ['toujours', 'jamais', 'seulement', 'uniquement', 'exclusivement', 'systematiquement', 'automatiquement', 'necessairement', 'obligatoirement', 'en aucun cas', 'dans tous les cas', 'quel que soit', 'quelle que soit'];
const absWords = s => { const w = ' ' + words(s).join(' ') + ' '; return ABSOLUTE.filter(a => w.indexOf(' ' + a + ' ') >= 0); };
/* Contrôles de qualité d'un item : uniquement des avertissements (un pack déjà importé ou intégré ne perd jamais de question) */
function itemWarnings(o, x, declared) {
  const W = [], id = o.id, kwIssue = (spec, where) => { const p = E.specIssue(spec); if (p) W.push(`${id} : ${where ? where + ' : ' : ''}${p}.`); };
  const sj = declared[o.s];
  if (sj && o.ch && !sj.has(o.ch)) W.push(`${id} : chapitre « ${o.ch} » absent de la matière « ${o.s} » (il sera créé sans titre).`);
  if (o.type === 'notion') {
    const lens = [o.a].concat(o.l).map(t => t.length), mx = Math.max.apply(null, lens), mnL = Math.min.apply(null, o.l.map(t => t.length));
    if (o.a.length === mx && o.a.length > 1.4 * mnL) W.push(`${id} : la bonne réponse du QCM est nettement la plus longue.`);
    else if (o.a.length * 1.4 < mnL) W.push(`${id} : la bonne réponse du QCM est nettement la plus courte.`);
    if (o.l.length < 3) W.push(`${id} : ${o.l.length} leurres (3 attendus).`);
    const na = norm(o.a), nl = o.l.map(norm);
    if (nl.includes(na)) W.push(`${id} : un leurre est identique à la bonne réponse.`);
    if (new Set(nl).size < nl.length) W.push(`${id} : deux leurres identiques.`);
    const inA = absWords(o.a), inL = [...new Set([].concat.apply([], o.l.map(absWords)))].filter(a => !inA.includes(a));
    if (inL.length) W.push(`${id} : mot absolu « ${inL.join(' », « ')} » seulement dans les leurres (indice pour deviner).`);
    if (x.vf && typeof x.vf === 'object' && typeof x.vf.vrai !== 'boolean') W.push(`${id} : vrai/faux sans réponse claire (« vrai » doit valoir true ou false).`);
    if (o.tr) {
      if ((o.tr.match(/_{3,}/g) || []).length > 1) W.push(`${id} : la phrase à trou contient plusieurs trous ; un seul est demandé.`);
      if (!(o.trA || []).filter(a => a.trim()).length) W.push(`${id} : phrase à trou sans réponse (elle ne sera pas posée).`);
    }
    kwIssue(o.kw);
  } else if (o.type === 'classement') {
    if (o.cats.length > 6) W.push(`${id} : ${o.cats.length} catégories ; au-delà de 6, pas de touche clavier.`);
  } else if (o.type === 'conditions') {
    o.conds.forEach((c, i) => kwIssue(c.kw, `condition ${i + 1}`));
    if (o.exc) { if (!o.exc.kw) W.push(`${id} : exception sans mots_cles (jamais trouvée).`); else kwIssue(o.exc.kw, 'exception'); }
    else W.push(`${id} : pas d'exception (règle 2 : toujours la règle et son exception ou sa limite).`);
  } else if (o.type === 'squelette') {
    o.fields.forEach(f => { if (!f.kw) W.push(`${id} : étape « ${f.k} » sans mots_cles (notée 50 % dès qu'elle est remplie).`); else kwIssue(f.kw, `étape « ${f.k} »`); });
    const pb = o.fields.find(f => f.k === 'probleme');
    if (pb && pb.a && !E.isQuestion(pb.a)) W.push(`${id} : le problème de droit attendu n'est pas formulé comme une question.`);
  } else if (o.type === 'plan') {
    o.notions.forEach((n, i) => { if (!n.kw) W.push(`${id} : notion attendue n° ${i + 1} sans mots_cles (jamais trouvée).`); else kwIssue(n.kw, `notion attendue n° ${i + 1}`); });
    if (!E.isQuestion(o.ref.pb)) W.push(`${id} : la problématique de référence n'est pas formulée comme une question.`);
  } else if (o.type === 'examen') {
    if (!E.FORMATS.includes(o.format)) W.push(`${id} : format d'examen inconnu « ${o.format} ».`);
    const tot = o.etapes.reduce((a, e) => a + (e.min || 0), 0);
    if (tot > o.duree) W.push(`${id} : les étapes durent ${tot} min pour une épreuve de ${o.duree} min.`);
  } else if (o.type === 'definition') {
    kwIssue(o.kw); const r = E.noteDef(o.d, o); if (r.s < 1) W.push(`${id} : la définition attendue ne contient pas toutes ses idées clés (${E.specGroups(o.kw).filter((g, i) => !r.hits[i]).map(g => (Array.isArray(g) ? g[0] : g)).join(', ')}).`);
    if (o.m.length && o.m.length < 3) W.push(`${id} : moins de 3 morceaux, la reconstruction est trop facile.`);
    if (o.m.length && norm(o.m.map(p => p.replace(/^~/, '')).join(' ')) !== norm(o.d)) W.push(`${id} : les morceaux ne redonnent pas la définition.`);
  } else if (o.type === 'calcul') {
    for (let i = 0; i < 25; i++) { try { const d = E.tirerCalcul(o); d.qs.forEach((q, k) => { if (!E.noteCalcul(E.nb(q.r, q.d), q).ok) W.push(`${id} : question ${k + 1}, la réponse arrondie n'est pas acceptée.`); if (q.r < 0) W.push(`${id} : question ${k + 1}, résultat négatif.`); }); } catch (e) { W.push(`${id} : ${e.message}`); } if (W.length > 3) break; }
  }
  return W;
}
function examWarnings(sj) {
  const W = [], ex = sj.examen; if (!ex) return W;
  if (typeof ex !== 'object') return [`matière « ${sj.id} » : examen illisible.`];
  [['date', "date d'examen"], ['debut', 'date de reprise (debut)'], ['fond', 'date « fond »'], ['methode', 'date « méthode »']].forEach(([k, l]) => {
    if (ex[k] && E.dayOr(ex[k], null) == null) W.push(`matière « ${sj.id} » : ${l} illisible « ${ex[k]} » (format AAAA-MM-JJ).`);
  });
  if (ex.format && !E.FORMATS.includes(ex.format)) W.push(`matière « ${sj.id} » : format d'examen inconnu « ${ex.format} » (${E.FORMATS.join(', ')}).`);
  return W;
}
/* Vérifie un pack et renvoie un rapport ; ne modifie rien.
   Erreurs : l'item est écarté (ou le pack refusé à l'import). Avertissements : l'item est gardé, mais il mérite une correction. */
E.checkPack = function (pk) {
  const errors = [], warnings = [];
  if (!pk || typeof pk !== 'object' || Array.isArray(pk)) return { ok: false, errors: ['Fichier illisible : ce n\'est pas un pack.'], warnings, subjects: [], items: [], pack: { id: '', titre: '', version: 1, auteur: '' } };
  if (pk.format !== 'revision-pack-1') errors.push('Champ « format » attendu : "revision-pack-1".');
  if (!pk.id) errors.push('Champ « id » du pack manquant.');
  if (pk.matieres != null && !Array.isArray(pk.matieres)) errors.push('Champ « matieres » : une liste est attendue.');
  if (pk.items != null && !Array.isArray(pk.items)) errors.push('Champ « items » : une liste est attendue.');
  const subjects = [], items = [], ids = new Set(), raw = [];
  (Array.isArray(pk.matieres) ? pk.matieres : []).forEach(m => { try { subjects.push(E.normSubject(m, pk.id)); } catch (e) { errors.push(e.message); } });
  (Array.isArray(pk.items) ? pk.items : []).forEach((x, i) => {
    try { const o = E.normItem(x, pk.id); if (ids.has(o.id)) errors.push(`id en double : ${o.id}`); ids.add(o.id); items.push(o); raw.push(x); }
    catch (e) { errors.push(`item n° ${i + 1} : ${e.message}`); }
  });
  const declared = {}; subjects.forEach(sj => { declared[sj.id] = new Set(sj.chapters.map(c => c.id)); warnings.push.apply(warnings, examWarnings(sj)); });
  const undeclared = {}, seenQ = {};
  items.forEach((o, i) => {
    if (!declared[o.s]) undeclared[o.s] = (undeclared[o.s] || 0) + 1;
    warnings.push.apply(warnings, itemWarnings(o, raw[i], declared));
    if (o.type === 'notion') { const k = o.s + '|' + norm(o.q); if (seenQ[k]) warnings.push(`${o.id} : même question que ${seenQ[k]}.`); else seenQ[k] = o.id; }
  });
  /* Deux définitions que la correction ne distinguerait pas (sauf si l'une est un cas de l'autre : « la TVA est un impôt indirect ») */
  const defs = items.filter(o => o.type === 'definition');
  defs.forEach(o => defs.forEach(x => { if (x !== o && x.s === o.s && !(' ' + words(x.d).join(' ') + ' ').includes(' ' + words(o.t.replace(/\([^)]*\)/g, ' ')).join(' ') + ' ') && E.noteDef(x.d, o).s >= 1) warnings.push(`${o.id} : la définition de « ${x.t} » aurait tous les points ; ajoute l'idée clé qui les distingue.`); }));
  Object.keys(undeclared).forEach(s2 => warnings.push(`matière « ${s2} » non déclarée dans le pack (${undeclared[s2]} élément${undeclared[s2] > 1 ? 's' : ''}) : normal si elle existe déjà dans l'appli.`));
  return { ok: !errors.length, errors, warnings, subjects, items, pack: { id: str(pk.id), titre: str(pk.titre || pk.id), version: +(pk.version || 1), auteur: str(pk.auteur || '') } };
};

/* ---------- Programme du jour ---------- */
/* ctx : { items: [item], subjects: {id: subject}, P (progression), today, pace (s/question) } */
E.examDay = ex => (ex && ex.date ? E.dayOr(ex.date, null) : null);
/* ctx.only : pendant un bloc, une seule matière est proposée */
E.activeSubjects = function (ctx) {
  const P = ctx.P, t = ctx.today;
  return Object.keys(ctx.subjects).filter(s => !(P.archived && P.archived[s] > 0) && (!ctx.only || s === ctx.only)).map(s => {
    const ex = (P.exams && P.exams[s]) || null, xd = E.examDay(ex);
    const debut = ex && ex.debut ? E.dayOr(ex.debut, null) : null;
    /* Matière finie (P.fini) : traitée comme un examen passé, donc hors du programme, des blocs et de l'objectif ; elle reste ouverte à la main */
    const fini = !!(P.fini && P.fini[s] > 0);
    return { s, ex, xd, paused: debut != null && t < debut, debut, fini, past: fini || (xd != null && xd < t) };
  });
};
const PROD_QUOTA = { cas: { squelette: 3, conditions: 4 }, dissertation: { plan: 2, conditions: 4 }, commentaire: { conditions: 3 }, qcm: {}, oral: { conditions: 3 }, cours: { conditions: 4, calcul: 2 } };
E.PROD_QUOTA = PROD_QUOTA;
const PROD_SEC = E.PROD_SEC = { squelette: 330, conditions: 120, plan: 780, calcul: 180 };
/* ---------- Phases d'approche de l'examen (V3.0) ----------
   1 : apprentissage et consolidation (plus de 3 jours) ; 2 : méthode intensive (J-3 et J-2) ; 3 : préparation finale (J-1 et le jour même).
   Les cartes ne sont jamais modifiées : seule la part du cours dans la journée baisse. ctx.adapt === false rend l'ancien comportement. */
E.phase = left => (left == null || left > 3 ? 1 : left >= 2 ? 2 : 3);
E.PHASE = {
  1: { n: 1, nom: 'Apprentissage et consolidation', court: 'Apprentissage', d: 'Cours, notions, mémorisation, jurisprudence, raisonnement et méthode, en proportions équilibrées.' },
  2: { n: 2, nom: 'Préparation méthodologique intensive', court: 'Méthode intensive', d: 'Très peu de cours, presque plus de notions nouvelles : mises en situation, plans, qualification, problèmes de droit, structure du raisonnement.' },
  3: { n: 3, nom: 'Préparation finale', court: 'Préparation finale', d: 'Plus de cours : la forme de l’épreuve seulement. Le droit ne sert que dans les exercices de méthode.' }
};
/* Phase 2 : au plus 5 notions nouvelles et 20 rappels par jour (les plus fragiles) ; phase 3 : ni l'un ni l'autre, sauf quand l'épreuve est elle-même une restitution (QCM, oral, questions de cours). */
E.PHASE_CAP = { 2: { nw: 5, due: 20 }, 3: { nw: 0, due: 0 } };
const PROD_PHASE = {
  2: { cas: { squelette: 4, conditions: 2 }, dissertation: { plan: 3, conditions: 2 }, commentaire: { conditions: 2 }, qcm: {}, oral: { conditions: 4 }, cours: { conditions: 5, calcul: 3 } },
  3: { cas: { squelette: 4 }, dissertation: { plan: 2 }, commentaire: {}, qcm: {}, oral: { conditions: 4 }, cours: { conditions: 3, calcul: 2 } }
};
E.PROD_PHASE = PROD_PHASE;
const restit = f => f === 'qcm' || f === 'oral' || f === 'cours';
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
    const fond = E.dayOr(a.ex && a.ex.fond, xd != null ? xd - 7 : t + 13);
    const last = t <= fond ? fond : (xd != null ? Math.max(t, xd - 2) : t);
    const left = Math.max(1, last - t + 1);
    quota = Math.ceil((unseen.length + learnedToday) / left);
    if (cap) quota = Math.min(quota, cap.nw);
  }
  let newLeft = Math.max(0, Math.min(unseen.length, quota - learnedToday));
  const prod = {};
  const meth = E.dayOr(a.ex && a.ex.methode, xd != null ? xd - 9 : null);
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
/* Arène : trèfles (tr), secondes d'écoute (md), parties jouées (jx), quêtes encaissées (qs), rangés dans la journée de chaque appareil */
E.jourArene = function (P, t) {
  const k = E.keyOf(t), o = { tr: 0, md: 0, jx: {}, qs: {} };
  Object.values(P.ddev || {}).forEach(dv => { const d = dv[k]; if (!d) return; o.tr += d.tr || 0; o.md += d.md || 0; Object.keys(d.jx || {}).forEach(j => { o.jx[j] = (o.jx[j] || 0) + d.jx[j]; }); Object.assign(o.qs, d.qs || {}); });
  return o;
};
E.trefles = P => Object.values(P.ddev || {}).reduce((a, dv) => a + Object.values(dv).reduce((b, d) => b + (d.tr || 0), 0), 0);
E.dayKeys = P => { const s = new Set(Object.keys(P.days || {})); Object.values(P.ddev || {}).forEach(dv => Object.keys(dv).forEach(k => s.add(k))); return [...s]; };
/* Matières qui ont un bloc aujourd'hui : celles déjà travaillées (15 min), puis les mieux placées, autant que la journée en contient (ctx.blocDay) */
E.blocJour = function (ctx) {
  if (!ctx.blocDay) return ctx.blocSubs;
  const ds = E.dayStats(ctx.P, ctx.today).s, fait = ctx.blocSubs.filter(s => ((ds[s] || {}).sec || 0) >= 900);
  return fait.concat(E.blocRank(ctx, ctx.blocSubs.filter(s => !fait.includes(s)))).slice(0, Math.max(fait.length, ctx.blocDay));
};
/* Objectif du jour, figé à la première ouverture (P.goal) */
E.computeGoal = function (ctx) {
  const t = ctx.today, pace = ctx.pace || 30, per = {};
  let q = 0, sec = 0; const prod = {};
  /* Seules les matières qui auront un bloc aujourd'hui (ctx.blocDay blocs dans la journée) le remplissent : pas un bloc entier par matière */
  if (ctx.blocSubs && ctx.blocDay) ctx = Object.assign({}, ctx, { blocSubs: E.blocJour(ctx) });
  E.activeSubjects(ctx).forEach(a => {
    if (a.paused || a.past) return;
    const st = E.subjectState(ctx, a), done = (E.dayStats(ctx.P, t).s[a.s] || {}).q || 0;
    const need = Math.min(E.capQ(a, pace), st.due.length + st.newLeft + (st.extra ? st.extra.length : 0) + done);
    per[a.s] = { q: need, due: st.due.length, nw: st.newLeft, prod: st.prod };
    q += need; sec += need * pace;
    Object.keys(st.prod).forEach(k => { prod[k] = (prod[k] || 0) + st.prod[k]; sec += st.prod[k] * PROD_SEC[k]; });
  });
  return { v: 6, day: t, q, prod, per, sec: Math.round(sec) };
};
/* Exercices de méthode prévus le jour t, matière par matière : { 'matière:type': nombre } (mêmes clés que dayStats().prod).
   Même calcul que le programme du jour (phases d'approche comprises), refait pour la date t. */
E.prodPlan = function (ctx, t) {
  const cx = Object.assign({}, ctx, { today: t }), out = {};
  E.activeSubjects(cx).forEach(a => { if (a.paused || a.past) return; const pr = E.subjectState(cx, a).prod; Object.keys(pr).forEach(k => { out[a.s + ':' + k] = pr[k]; }); });
  return out;
};
/* Exercices de méthode prévus le jour t et pas encore faits, additionnés par type : { type: nombre }, ou null.
   Compté matière par matière, comme le programme : un squelette fait pour un examen lointain ne remplace pas celui de l'examen qui approche. */
E.prodLeft = function (P, t, ctx) {
  if (!ctx) return null;
  const plan = E.prodPlan(Object.assign({}, ctx, { P }), t), done = E.dayStats(P, t).prod, left = {};
  Object.keys(plan).forEach(x => { const r = plan[x] - (done[x] || 0); if (r > 0) { const ty = x.slice(x.lastIndexOf(':') + 1); left[ty] = (left[ty] || 0) + r; } });
  return Object.keys(left).length ? left : null;
};
/* Un examen blanc terminé ce jour-là (copie ou QCM blanc) */
/* Examen blanc fait ce jour-là : un examen blanc terminé, ou un QCM blanc de 40 questions au moins (nq ; les anciennes notes sans nq comptent) */
E.blankDone = (P, t) => { const k = E.keyOf(t); return (P.blanks || []).some(b => b && b.done && b.day === k) || (P.notes || []).some(n => n && n.qb && n.date === k && !(n.nq < 40)); };
/* Journée validée :
   - un examen blanc terminé la valide à lui seul (l'entraînement le plus proche de l'épreuve) ;
   - sans objectif choisi : 10 minutes de travail ;
   - avec un objectif de questions (qgoal) : l'objectif atteint ET les exercices de méthode prévus ce jour-là faits.
   L'objectif ne limite rien : au-delà, les rounds continuent. opt : { tb, ctx } */
E.dayValid = function (P, t, qgoal, opt) {
  opt = opt || {};
  if (E.blankDone(P, t)) return true;
  if (!(qgoal > 0)) return ((opt.tb || E.timeByDay(P))[E.keyOf(t)] || 0) >= 600;
  if (E.dayStats(P, t).q < qgoal) return false;
  return !E.prodLeft(P, t, opt.ctx);
};
/* Série : jours validés d'affilée jusqu'à aujourd'hui (ou jusqu'à hier, tant que la journée en cours n'est pas validée) */
E.streak = function (P, t, qgoal, ctx) {
  const opt = { tb: E.timeByDay(P), ctx }, ok = d => E.dayValid(P, d, qgoal, opt);
  let d = t, n = 0; if (!ok(d)) d--;
  while (n < 5000 && ok(d)) { n++; d--; }
  return n;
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
  /* Sans cela, les notions nouvelles n'alternent qu'entre les deux examens les plus proches */
  if (ctx.weights && cands.length > 1) { const order = E.blocRank(ctx, cands.map(st => st.s)); cands.sort((a, b) => order.indexOf(a.s) - order.indexOf(b.s)); }
  const learnSt = cands.find(st => st.s !== lastS) || cands[0];
  const out = { review: dueTot, learn: learnSt ? learnSt.s : null, prod: prodLeft, sts };
  if (prodLeft.length && (memRoundsSinceProd >= 2 || (!dueTot && !learnSt))) { out.next = { k: 'prod', s: prodLeft[0].s, type: prodLeft[0].k, n: Math.min(prodLeft[0].k === 'plan' ? 1 : 3, prodLeft[0].n) }; return out; }
  /* Une seule matière par round : jamais de mélange. D'abord une pile assez grosse (examen le plus proche en premier), sinon la plus grosse pile. */
  const big = dueBy.find(x => x.its.length >= Math.ceil(size * 0.6));
  const rev = big || ((dueTot >= Math.ceil(size * 0.6) || (dueTot && !learnSt)) ? dueBy.slice().sort((a, b) => b.its.length - a.its.length || prio(a.st) - prio(b.st))[0] : null);
  if (rev) { out.next = { k: 'review', s: rev.st.s, n: Math.min(size, rev.its.length), ids: rev.its.slice(0, size).map(i => i.id) }; return out; }
  /* Fin d'une matière : son contrôle de définitions passe avant les notions nouvelles des autres */
  const dq = sts.find(st => E.defDu(ctx, st.s)); if (dq) { out.next = { k: 'defs', s: dq.s, n: Math.min(E.DEF.n, E.defsDe(ctx, dq.s).length) }; return out; }
  /* Matière où les numéros d'articles comptent (ctx.arts) : la série du jour, avant les notions nouvelles */
  if (ctx.arts) for (const st of sts) { const ids = ctx.arts(st.s) || []; if (ids.length) { out.next = { k: 'arts', s: st.s, n: ids.length, ids }; return out; } }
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
    const subj = ctx.subjects[a.s]; if (!subj || a.paused || a.fini) return;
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
/* Répartition du temps entre les matières (V3.5). Dans l'ordre :
   1. une matière dont l'examen est à J-2 ou moins ;
   2. une matière qui n'a pas reçu 15 minutes sur les 5 derniers jours : aucune n'est oubliée ;
   3. les autres. À égalité de groupe : poids dans la moyenne × part pas encore sûre le jour de l'examen ÷ jours restants
      ÷ (temps des 7 derniers jours + 1 h) : chaque heure donnée à une matière la fait descendre.
   ctx.weights = { matière: poids } (0,5 si absent). Renvoie les identifiants, la matière à travailler en premier. */
E.blocRank = function (ctx, subs) {
  const P = ctx.P, t = ctx.today, W = ctx.weights || {}, secs = {}, recent = {};
  for (let d = t - 6; d <= t; d++) { const x = E.dayStats(P, d).s; Object.keys(x).forEach(s => { const v = x[s].sec || 0; secs[s] = (secs[s] || 0) + v; if (d > t - 5) recent[s] = (recent[s] || 0) + v; }); }
  return subs.map((s, i) => {
    const xd = E.examDay(P.exams && P.exams[s]), days = xd != null ? Math.max(1, xd - t) : 30;
    const m = E.mastery(ctx, s, null, xd != null ? Math.max(t, xd) : t), gap = m.tot ? Math.max(0.15, 1 - m.r) : 0.5;
    const tier = xd != null && xd >= t && xd - t <= 2 ? 0 : (recent[s] || 0) < 900 ? 1 : 2;
    return { s, i, tier, score: (W[s] != null ? W[s] : 0.5) * gap / days / ((secs[s] || 0) + 3600) };
  }).sort((a, b) => a.tier - b.tier || b.score - a.score || a.i - b.i).map(x => x.s);
};
/* Rang du compte (arène) : la maîtrise réelle, pas le temps passé. GOAT = 80 % prévus le jour de l'examen dans chaque matière. */
E.RANGS = [['Chevreau', 0], ['Cabri', 0.1], ['Chamois', 0.25], ['Bouquetin', 0.45], ['Bouc royal', 0.65], ['GOAT', 0.8]];
E.rang = function (ctx) {
  const t = ctx.today, by = {};
  E.activeSubjects(ctx).filter(a => !a.fini).forEach(a => { const m = E.mastery(ctx, a.s, null, a.xd != null ? Math.max(t, a.xd) : t); if (m.tot) by[a.s] = m.r; });
  const v = Object.values(by), moy = v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0, min = v.length ? Math.min.apply(null, v) : 0;
  let i = 0; E.RANGS.forEach((r, k) => { if (moy >= r[1]) i = k; });
  const goat = E.RANGS.length - 1; if (i === goat && min < E.RANGS[goat][1]) i = goat - 1;
  const nx = E.RANGS[i + 1] || null, base = E.RANGS[i][1];
  return { i, nom: E.RANGS[i][0], moy, min, by, next: nx ? nx[0] : null, p: nx ? Math.min(0.99, Math.max(0, (moy - base) / (nx[1] - base))) : 1 };
};
E.prodScore = function (P, s, n) {
  const L = (P.prod || []).filter(x => x.s === s).sort((a, b) => b.at - a.at).slice(0, n || 12);
  if (!L.length) return null;
  return { m: L.reduce((a, x) => a + x.score, 0) / L.length, n: L.length };
};
E.stepStats = function (P, s) {
  const acc = {};
  (P.prod || []).filter(x => !s || x.s === s).forEach(x => Object.keys(x.parts || {}).forEach(k => {
    const v = x.parts[k]; if (typeof v !== 'number' || !Number.isFinite(v)) return;
    const key = x.type === 'examen' && k === 'grille' ? 'blanc' : k;
    const a = acc[key] || (acc[key] = { sum: 0, n: 0 }); a.sum += v; a.n++;
  }));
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
  let tot = 0, acc = 0, hyp = false, ok = true;
  ex.compo.forEach(c => { tot += +c.coef; if (c === tgt) return; let n = c.note; if (n == null || n === '') { n = c.hyp; hyp = true; } if (n == null || n === '' || !Number.isFinite(+n)) ok = false; acc += +c.coef * +n; });
  const need = (target * tot - acc) / +tgt.coef;
  /* Une note inconnue sans hypothèse, ou des coefficients illisibles : pas de calcul plutôt qu'un « NaN » */
  if (!ok || !Number.isFinite(need)) return null;
  return { need: Math.round(need * 10) / 10, hyp };
};

/* ---------- Fusion de deux progressions (export d'un autre appareil) ---------- */
E.blankP = () => ({ v: 2, epoch: 0, flags: [], estH: {}, cards: {}, days: {}, ddev: {}, gone: {}, tdev: {}, prod: [], blanks: [], notes: [], exams: {}, sched: [], archived: {}, fini: {}, defs: {}, vus: {}, tenues: {}, coreSeen: {}, rec: { best: {}, perfect: 0, streakBest: 0 }, win: { n: 0, best: 0, u: 0 }, settings: {}, mig: {}, upd: 0 });
/* La fusion est une union (rien ne se perd) ; seule exception, la remise à zéro : P.epoch en garde la date,
   et tout ce qui vient d'une progression plus ancienne que cette date est écarté (sauf ses réglages). */
E.merge = function (A, B) {
  const n = x => x || 0, ea = n(A && A.epoch), eb = n(B && B.epoch);
  if (eb > ea) A = { v: 2, epoch: eb, settings: (A && A.settings) || {}, mig: (A && A.mig) || {}, upd: A && A.upd };
  else if (ea > eb) B = { v: 2, epoch: ea, settings: (B && B.settings) || {}, mig: (B && B.mig) || {}, upd: B && B.upd };
  const o = Object.assign(E.blankP(), A);
  o.epoch = Math.max(ea, eb);
  o.cards = Object.assign({}, B.cards || {});
  Object.keys(A.cards || {}).forEach(id => { const a = A.cards[id], b = o.cards[id]; if (!b || n(a.n) > n(b.n) || (n(a.n) === n(b.n) && n(a.last) >= n(b.last))) o.cards[id] = a; });
  o.days = Object.assign({}, B.days || {});
  Object.keys(A.days || {}).forEach(k => { const a = A.days[k], b = o.days[k]; if (!b || n(a.q) >= n(b.q)) o.days[k] = a; });
  o.tdev = {};
  [B.tdev || {}, A.tdev || {}].forEach(src => Object.keys(src).forEach(dv => { const d = o.tdev[dv] || (o.tdev[dv] = {}); Object.keys(src[dv]).forEach(k => { d[k] = Math.max(n(d[k]), n(src[dv][k])); }); }));
  const uni = (a, b, key) => { const m = {}; (b || []).concat(a || []).forEach(x => { const k = key(x); if (!m[k] || n(x.u) >= n(m[k].u)) m[k] = x; }); return Object.values(m); };
  o.ddev = {};
  const dsz = d => (d ? (d.q || 0) + Object.values(d.prod || {}).reduce((a, x) => a + x, 0) + (d.at || 0) + (d.tr || 0) + (d.md || 0) : -1); // d.at : secondes de l'atelier, qui ne font que croître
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
  o.flags = uni(A.flags, B.flags, x => x.id).filter(alive);
  o.sched = uni(A.sched, B.sched, x => x.id).filter(alive);
  o.exams = Object.assign({}, B.exams || {}); Object.keys(A.exams || {}).forEach(s => { const a = A.exams[s], b = o.exams[s]; if (!b || n(a.u) >= n(b.u)) o.exams[s] = a; });
  o.archived = Object.assign({}, B.archived || {}); Object.keys(A.archived || {}).forEach(s => { if (Math.abs(n(A.archived[s])) >= Math.abs(n(o.archived[s]))) o.archived[s] = A.archived[s]; });
  o.fini = Object.assign({}, B.fini || {}); Object.keys(A.fini || {}).forEach(s => { if (Math.abs(n(A.fini[s])) >= Math.abs(n(o.fini[s]))) o.fini[s] = A.fini[s]; });
  /* Vidéos et podcasts : où on en est, le plus récent gagne ; terminé un jour = terminé. Tenues : union. */
  o.vus = Object.assign({}, B.vus || {}); Object.keys(A.vus || {}).forEach(k => { const a = A.vus[k], b = o.vus[k]; o.vus[k] = !b ? a : Object.assign({}, n(a.u) >= n(b.u) ? a : b, { fin: Math.max(n(a.fin), n(b.fin)) }); });
  o.tenues = Object.assign({}, B.tenues || {}, A.tenues || {});
  /* Définitions : la note la plus récente gagne, les essais écrits gardent le plus grand nombre */
  o.defs = Object.assign({}, B.defs || {}); Object.keys(A.defs || {}).forEach(k => { const a = A.defs[k], b = o.defs[k]; o.defs[k] = !b ? a : Object.assign({}, n(a.u) >= n(b.u) ? a : b, { n: Math.max(n(a.n), n(b.n)) }); });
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

/* ---------- Résumé pour le widget de l'iPhone et le cockpit ----------
   L'appli l'écrit dans la synchro à chaque envoi (champ « vue » de la progression) : ce sont ses chiffres, calculés avec tout son contenu.
   Ceux qui le lisent n'ont donc pas à refaire les calculs avec leur propre liste de questions, qui serait périmée au premier ajout.
   Aucun texte de cours : des identifiants, des noms de matières, des dates et des nombres.
   opt : { qgoal : objectif de questions réglé (0 sinon), goal : programme du jour déjà figé, ser : série déjà calculée, at }
   → { v: 1, day, at, g : objectif visé, mine : 1 s'il est réglé, q, ok, sec : fait aujourd'hui, done : 1 si la journée est validée, ser : série,
       s : matières actives par date d'examen, [{ id, n : nom court, N : nom, x : date d'examen,
            r : maîtrise prévue le jour de l'examen (aujourd'hui s'il est passé), r0 : maîtrise aujourd'hui, t : questions de cours, v : vues, a : solides ce jour-là,
            e : [note estimée, bas, haut] ou null }],
       p : programme d'aujourd'hui et des 3 jours suivants (tel qu'il sera si rien n'est fait d'ici là), [{ day, q, sec, per : { matière : [questions, révisions dues] }, prod }] } */
E.summary = function (ctx, opt) {
  opt = opt || {};
  const P = ctx.P, t = ctx.today, k = E.keyOf(t), qg = opt.qgoal > 0 ? opt.qgoal : 0, r7 = x => Math.round((x || 0) * 1e7) / 1e7, ds = E.dayStats(P, t); /* 7 décimales : le widget et le cockpit affichent des centièmes de pour cent, sans double arrondi */
  const prog = (g, d) => { const per = {}; Object.keys(g.per || {}).forEach(s => { const x = g.per[s]; if (x.q || x.due) per[s] = [x.q || 0, x.due || 0]; }); return { day: E.keyOf(d), q: g.q || 0, sec: g.sec || 0, per, prod: g.prod || {} }; };
  const p = [0, 1, 2, 3].map(i => prog(i === 0 && opt.goal && opt.goal.day === t ? opt.goal : E.computeGoal(Object.assign({}, ctx, { today: t + i })), t + i));
  const ordre = s => (ctx.subjects[s] && ctx.subjects[s].ordre) || 0;
  const s = E.activeSubjects(ctx).sort((a, b) => (a.xd == null ? 9e9 : a.xd) - (b.xd == null ? 9e9 : b.xd) || ordre(a.s) - ordre(b.s)).map(a => {
    const sj = ctx.subjects[a.s] || {}, m = E.mastery(ctx, a.s, null, a.xd != null ? Math.max(t, a.xd) : t), es = E.estimate(ctx, a.s);
    return { id: a.s, n: sj.court || sj.nom || a.s, N: sj.nom || a.s, x: a.xd != null ? E.keyOf(a.xd) : '', r: r7(m.r), r0: r7(E.mastery(ctx, a.s, null, t).r), t: m.tot, v: m.seen, a: m.acq, e: es && !es.none && Number.isFinite(es.c) ? [es.c, es.lo, es.hi] : null };
  });
  return { v: 1, day: k, at: opt.at || Date.now(), g: qg || p[0].q, mine: qg ? 1 : 0, q: ds.q || 0, ok: ds.ok || 0, sec: E.timeByDay(P)[k] || 0, done: E.dayValid(P, t, qg, { ctx }) ? 1 : 0, ser: opt.ser != null ? opt.ser : E.streak(P, t, qg, ctx), s, p };
};

if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.RV = E;
})(typeof self !== 'undefined' ? self : this);
