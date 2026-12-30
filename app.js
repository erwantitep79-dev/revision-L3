/* Révisions — interface. Tout reste sur l'appareil : progression (localStorage), cours importés et sources (IndexedDB). */
(() => {
'use strict';
const E = window.RV, APP = document.getElementById('app');
const VERSION = '3.8 (30 déc. 2026)';
/* ---------- Comptes (V3.5) ----------
   Un compte = un contenu chiffré et un code. Platini garde les clés de stockage d'origine ; les autres comptes ont les leurs (suffixe « @compte »).
   Rien n'est partagé : code, progression, cours importés, sources, sauvegardes, jeton et fichiers de synchro. */
const COMPTES = {
  platini: { nom: 'Platini', data: 'data.enc', semestre: true, atelier: true, articles: ['pc', 'dlf'], code: ['pc'] }, /* code : code autorisé à l'examen. */ /* matières où un numéro d'article compte : procédure civile, et DLF (l'annale 2017 pose des questions sur des articles) */
  bixente: { nom: 'Bixente', data: 'bixente.enc', theme: 'rose', arene: true }
};
const LSA = 'rv-compte';
const ACC = (() => { try { const a = localStorage.getItem(LSA); return COMPTES[a] ? a : 'platini'; } catch (e) { return 'platini'; } })();
const ME = COMPTES[ACC], SFX = ACC === 'platini' ? '' : '@' + ACC;
const LSP = 'rv-progress-v2' + SFX, LSC = 'rv-code' + SFX, LSD = 'rv-dev', OLD_P = 'rl3-progress-v1', OLD_C = 'rl3-code';
const kv = k => k + SFX;
const SIZES = [10, 15, 20];
/* Les exercices « conditions » servent de questions de cours quand l'épreuve en est faite (compte de Bixente) */
const COURS = !!SFX;
const PRODN = { squelette: 'Squelettes de cas pratique', conditions: COURS ? 'Questions de cours' : 'Conditions complètes', plan: 'Plan express', calcul: 'Atelier de calcul' };
const PROD1 = { squelette: 'squelette', conditions: COURS ? 'questions de cours' : 'conditions complètes', plan: 'plan express', calcul: 'calculs' };
const FMTN = { cas: 'Cas pratique', dissertation: 'Dissertation', commentaire: "Commentaire d'arrêt", qcm: 'QCM', oral: 'Oral', cours: 'Questions de cours' };
/* Épreuves communes : une seule épreuve de 2 h pour deux matières (livret L3 droit privé 2026-2027). La date est la même pour les deux.
   Une matière d'une épreuve commune existe même sans contenu (STUBS) : son examen compte, et son pack s'y range dès l'import. */
const GROUPS = SFX ? [] : [{ id: 'ue3', nom: 'UE3', s: ['trav', 'pc'], duree: 120 }, { id: 'ue4', nom: 'UE4', s: ['as', 'hdc'], duree: 120 }];
/* Noms des types d'éléments d'un pack, quand un simple « s » ne suffit pas */
const NOMSTYPE = { conditions: ['liste à compléter', 'listes à compléter'], definition: ['définition', 'définitions'], examen: ['examen blanc', 'examens blancs'] };
const STUBS = { hdc: { nom: 'Histoire du droit des contrats', court: 'Hist. contrats', examen: { format: 'dissertation', duree: 60, label: 'UE4 · épreuve commune de 2 h avec le droit des assurances : une question (5 pts) et une problématique avec plan en deux parties (15 pts)' } } };
const groupOf = s => GROUPS.find(g => g.s.includes(s)) || null;
const partners = s => { const g = groupOf(s); return g ? g.s.filter(x => x !== s && C.subjects[x]) : []; };
const FIELDN = { forme: 'Forme sociale et risque des associés', date: 'Date des faits et régime applicable', probleme: 'Problème de droit (une question)', regle: 'Règle et texte (article, arrêt)', conditions: "Conditions d'application", exception: "Exception ou limite (l'argument adverse)", conclusion: 'Solution', calcul: 'Calculs' };
const FIELDW = { forme: 10, date: 5, probleme: 20, regle: 20, conditions: 25, exception: 15, conclusion: 10 };
const PLANF = [['pb', 'Problématique'], ['I', 'I.'], ['IA', 'A.'], ['IB', 'B.'], ['II', 'II.'], ['IIA', 'A.'], ['IIB', 'B.'], ['refs', 'Ce que tu mettrais dedans : articles, arrêts, idées (en vrac)']];
const PLAN_GRID = ['Ma problématique est une vraie question, à laquelle mon plan répond.', 'Mes titres répondent au sujet : ce ne sont pas des thèmes de cours.', 'Le I et le II avancent une idée chacun (pas « règle / exception » plaqué).', "Chaque partie contient une règle et sa limite ou son exception.", 'Mes titres sont courts, sans verbe conjugué, et parallèles.', 'Je n\'ai rien mis hors sujet (vérifie la délimitation).'];
const BLANK_GRID = { cas: ["J'ai posé un problème de droit par question, sous forme de question.", "J'ai cité chaque règle avec toutes ses conditions et son texte.", "J'ai donné l'exception ou l'argument adverse.", "J'ai appliqué la règle aux faits, fait par fait.", "J'ai conclu nettement chaque question.", "J'ai vérifié la forme sociale et la date des faits."], dissertation: ["Mon accroche mène au sujet.", "J'ai défini les termes et délimité le sujet.", "Ma problématique est une question à laquelle mon plan répond.", "Mon plan est en deux parties qui avancent une idée chacune.", "Chaque sous-partie contient une règle précise et sa limite.", "J'ai cité les textes et les arrêts exacts."], commentaire: ["Ma fiche d'arrêt est exacte (qui parle, qui gagne).", "Mon problème de droit est abstrait.", "Mon plan est tiré de l'arrêt, pas du cours.", "J'ai donné la valeur et la portée."], qcm: [], oral: [], cours: ["J'ai répondu à toutes les questions.", "J'ai commencé chaque réponse par une définition.", "J'ai cité les textes et les arrêts.", "J'ai donné un exemple pour chaque idée.", "J'ai signalé la limite ou l'exception."] };
/* ---------- Atelier dissertation et corrections de Claude (V1.8) ---------- */
const AFMT = { analyse: { l: 'Analyse du sujet', d: 'Définition, mot-clé, spécificité, délimitation, problématique', m: 10 }, sprint: { l: 'Problématique + I et II', d: 'Le I : ce que la règle assure ; le II : ce qu’elle ne doit pas couvrir (le modèle de ta pré-colle)', m: 12 }, plan: { l: 'Plan détaillé', d: 'Problématique, plan et contenu de chaque partie', m: 60 }, intro: { l: 'Introduction et plan', d: 'Introduction rédigée, puis le plan détaillé', m: 90 }, copie: { l: 'Copie entière', d: 'Trois heures, comme le jour de la colle', m: 180 } };
const ATELIER_URL = 'https://claude.ai/artifact/A4bBcU5btXWakwYceZPyKM';
const CW = { analyse: 0.2, sprint: 0.3, plan: 0.6, intro: 0.9, copie: 1.5, cas: 1.5, partiel: 0.6 };
const CFMTL = { analyse: 'analyse du sujet', sprint: 'sprint', plan: 'plan détaillé', intro: 'introduction et plan', copie: 'copie entière', cas: 'cas pratique', partiel: 'cas pratique partiel' };
const PRIO = { pb: 'Problématique', titres: 'Titres qui ne répondent pas au sujet', plan: 'Plan descriptif ou déséquilibré', exc: 'Règle sans son exception', prof: 'Position de la prof absente', intro: 'Introduction incomplète', refs: 'Références absentes ou inexactes', redac: 'Rédaction : chapeaux, transitions, style', temps: 'Gestion du temps', def: 'Définition du terme du sujet', mot: 'Mot-clé du sujet (ce qu’il demande)', spec: 'Spécificité (voisins du sujet)', delim: 'Délimitation justifiée', qual: 'Qualification des faits', cond: 'Conditions de la règle incomplètes', appli: 'Application aux faits', concl: 'Conclusion de chaque question' };
const PRIO_D = ['def', 'mot', 'spec', 'delim', 'pb', 'titres', 'plan', 'exc', 'prof', 'intro', 'refs', 'redac', 'temps'], PRIO_K = ['qual', 'cond', 'exc', 'appli', 'concl', 'refs', 'redac', 'temps'];
const AFLDN = { def: 'la définition', mot: 'le mot-clé', spec: 'la spécificité', delim: 'la délimitation', pb: 'la problématique', intro: "l'introduction", copie: 'la copie', I: 'le titre du I', II: 'le titre du II', IA: 'I. A', IB: 'I. B', IIA: 'II. A', IIB: 'II. B' };
const codeLine = (s, fmt, suj) => `\n\nTermine ta correction par cette ligne, pour mon appli de révision, sans rien changer à sa forme :\nRV-CORR ${s} ${fmt} <note sur 20> <priorités>${suj ? ' « ' + suj + ' »' : ''}\nPriorités : jusqu'à trois codes séparés par des virgules, sans espace, parmi ${(fmt === 'cas' || fmt === 'partiel' ? PRIO_K : PRIO_D).join(', ')}.`;
const getLS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const setLS = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const delLS = k => { try { localStorage.removeItem(k); } catch (e) {} };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const T = () => E.today(), KEY = () => E.keyOf(T());
const pl = (n, w, wp) => `${n} ${n > 1 ? (wp || w + 's') : w}`;
const pct = x => Math.round((x || 0) * 100);
const fr = n => String(Math.round(+n * 10) / 10).replace('.', ',');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmtMin = sec => { const m = Math.round((sec || 0) / 60), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const fmtClock = sec => { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`; };
const fine = () => window.matchMedia && matchMedia('(pointer:fine)').matches;
const standalone = () => window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
let DEV = getLS(LSD); if (!DEV) { DEV = 'd' + Math.random().toString(36).slice(2, 9); setLS(LSD, DEV); }
const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Stockage : IndexedDB (contenu, cours importés, sources) ---------- */
const IDB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('noidb'));
    const r = indexedDB.open('revisions', 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('sources')) d.createObjectStore('sources', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = (store, mode, fn) => open().then(d => new Promise((res, rej) => { const tx = d.transaction(store, mode), rq = fn(tx.objectStore(store)); tx.oncomplete = () => res(rq ? rq.result : undefined); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }));
  return { get: (s, k) => run(s, 'readonly', st => st.get(k)), put: (s, v, k) => run(s, 'readwrite', st => (k === undefined ? st.put(v) : st.put(v, k))), del: (s, k) => run(s, 'readwrite', st => st.delete(k)), all: s => run(s, 'readonly', st => st.getAll()) };
})();

/* ---------- État ---------- */
let C = null, P = null, ENC = null, BUILTIN = null, USERPACKS = [], SOURCES = [];
let VIEW = 'today', TAB = 'today', SUBJ = null, CHAP = null, R = null, BL = null, SHEET = null, IMP = null, LASTEND = null;
let tickH = null, lastAct = Date.now(), saveTimer = 0, toastTimer = 0; let BLPM = -1;

function toast(msg, ms) { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), ms || 2600); }
async function copyText(txt, okMsg) { try { await navigator.clipboard.writeText(txt); toast(okMsg || 'Copié.'); return true; } catch (e) { toast('Copie impossible ici : sélectionne le texte et copie-le.'); return false; } }
function download(name, text, type) { const b = new Blob([text], { type: type || 'application/json' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

/* ---------- Progression ---------- */
function loadP() {
  try { const o = JSON.parse(getLS(LSP) || 'null'); if (o && o.v === 2) { const p = Object.assign(E.blankP(), o); p.ddev = p.ddev || {}; p.gone = p.gone || {}; return p; } } catch (e) {}
  return E.blankP();
}
function saveP() { P.upd = Date.now(); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }
function saveNow() { clearTimeout(saveTimer); if (!setLS(LSP, JSON.stringify(P))) toast('Sauvegarde impossible : mémoire de l\'appareil pleine ?'); }
const name = () => (P.settings.name || ME.nom.toUpperCase());
const size = () => (SIZES.includes(+P.settings.size) ? +P.settings.size : 15);
const day = () => { const k = KEY(), dv = P.ddev[DEV] || (P.ddev[DEV] = {}); return dv[k] || (dv[k] = { q: 0, ok: 0, s: {}, prod: {} }); };
const isArch = s => P.archived[s] > 0;
const isFini = s => !!(P.fini && P.fini[s] > 0);
function dayAdd(s, ok) { const d = day(); d.q++; if (ok) d.ok++; const x = d.s[s] || (d.s[s] = { q: 0, ok: 0, sec: 0 }); x.q++; if (ok) x.ok++; }
function addSec(n, s) {
  const k = KEY(), td = P.tdev[DEV] || (P.tdev[DEV] = {}); td[k] = (td[k] || 0) + n;
  if (s) { const d = day(), x = d.s[s] || (d.s[s] = { q: 0, ok: 0, sec: 0 }); x.sec = (x.sec || 0) + n; }
}
const todaySec = () => E.timeByDay(P)[KEY()] || 0;
/* Win streak : bonnes réponses d'affilée, toutes questions confondues, gardée d'un round et d'un jour à l'autre. Une réponse fausse l'éteint, une réponse incomplète ne change rien. */
const winN = () => (P.win && P.win.n) || 0;
function flame(sz, cls) { return `<svg class="flame ${cls || ''}" width="${sz}" height="${sz}" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 C36 18 52 24 52 42 C52 54 43 60 32 60 C21 60 12 54 12 42 C12 32 18 28 22 20 C24 28 28 30 30 28 C32 22 30 14 32 4 Z" fill="#D85A30"/><path d="M32 32 C35 38 42 41 42 48 C42 54 37 57 32 57 C27 57 22 54 22 48 C22 41 29 38 32 32 Z" fill="#FAC775"/></svg>`; }
function winHit(g) {
  const w = P.win || (P.win = { n: 0, best: 0, u: 0 });
  if (g === 3) { w.n++; if (w.n > (w.best || 0)) w.best = w.n; w.u = Date.now(); }
  else if (g === 1 && w.n) { w.n = 0; w.u = Date.now(); }
}
function winChip(n) { return `<span class="chip win ${n ? '' : 'out'}" title="Win streak : bonnes réponses d'affilée">${flame(14)} Win streak ${n}</span>`; }
/* Objectif de questions par jour choisi (Réglages, ou « Régler » sur l'accueil) ; 0 = celui du programme du jour.
   Avec les exercices de méthode du jour, il valide la journée ; un examen blanc la valide à lui seul. Il ne limite rien : au-delà, les rounds continuent. */
const qgoal = () => { const n = Math.round(+P.settings.qgoal || 0); return n > 0 ? Math.min(n, 2000) : 0; };
let STREAKC = null;
function streak() { const k = T() + ':' + (P.upd || 0) + ':' + qgoal() + ':' + (C ? C.items.length : 0); if (!STREAKC || STREAKC.k !== k) STREAKC = { k, v: E.streak(P, T(), qgoal(), C ? ctxNow() : null) }; return STREAKC.v; }
/* Où en est la journée : objectif visé (le tien, sinon celui du programme), questions faites, journée validée */
function qState() {
  const g = goal(), t = T(), ctx = ctxNow(), done = E.dayStats(P, t).q || 0, mine = qgoal(), target = mine || g.q;
  return { auto: g.q, mine, target, done, reached: done >= target, valid: E.dayValid(P, t, mine, { ctx }), left: mine ? E.prodLeft(P, t, ctx) : null, blank: E.blankDone(P, t) };
}
const PRODC = { squelette: ['squelette de cas pratique', 'squelettes de cas pratique'], conditions: COURS ? ['question de cours', 'questions de cours'] : ['exercice de conditions', 'exercices de conditions'], plan: ['plan express', 'plans express'], calcul: ['calcul', 'calculs'] };
const PRODS = ['conditions', 'calcul', 'squelette', 'plan'], prodN = k => (k === 'plan' ? 1 : k === 'calcul' ? 2 : 3);
const prodTxt = left => { const a = Object.keys(left).map(k => pl(left[k], (PRODC[k] || [k])[0], (PRODC[k] || [k, k + 's'])[1])); return a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1] : (a[0] || ''); };
function setQGoal(v) {
  v = Math.min(2000, Math.max(0, Math.round(+v || 0)));
  P.settings.qgoal = v || ''; saveP(); syncSoon(); SHEET = null;
  toast(v ? `Objectif : ${v} questions par jour. Au-delà, tu continues autant que tu veux.` : 'Objectif du programme du jour.');
  return render();
}
/* Vitesse estimée : 50 % plus rapide que la mesure brute (demande du 7 déc. 2026) */
const PACE_FACTOR = 1.5;
function pace() { let q = 0, sec = 0; const tb = {}; Object.keys(P.tdev || {}).filter(dv => dv !== 'atelier').forEach(dv => Object.keys(P.tdev[dv]).forEach(k => { tb[k] = (tb[k] || 0) + P.tdev[dv][k]; })); E.dayKeys(P).forEach(k => { const d = E.dayStats(P, E.dayOf(k)); if (d.q >= 10 && tb[k]) { q += d.q; sec += tb[k]; } }); return (q >= 60 ? Math.min(75, Math.max(15, sec / q)) : 30) / PACE_FACTOR; }
/* Poids de chaque matière dans la moyenne du semestre (5 UE de même poids ; UE3 et UE4 à moitié ; DLF 40 % de l'UE5) : sert à répartir le temps */
const SEMW = SFX ? {} : { cs: 1, soc: 1, trav: 0.5, pc: 0.5, as: 0.5, hdc: 0.5, dlf: 0.4 };
const baseCtx = () => ({ items: C.items, subjects: C.subjects, P, today: T(), pace: pace(), adapt: P.settings.adapt !== false, weights: SEMW, arts: artJour });
const ctxNow = () => { const c = baseCtx(), m = blocMin(); if (m) { c.blocSubs = blocSubjects(); c.blocQ = Math.ceil(m * 60 / c.pace * 1.1); c.blocDay = Math.max(1, Math.round((+P.settings.budget || 120) / m)); } return c; };
function goal() { const t = T(); if (!P.goal || P.goal.day !== t || P.goal.v !== 6) { P.goal = E.computeGoal(ctxNow()); saveP(); } return P.goal; }

/* ---------- Contenu : packs intégrés (chiffrés) + packs importés ---------- */
async function decrypt(enc, code) {
  if (!window.crypto || !crypto.subtle) throw new Error('nocrypto');
  const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(enc.s), iterations: enc.it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(enc.i) }, key, b(enc.c));
  return JSON.parse(new TextDecoder().decode(pt));
}
function clean(html) {
  if (!html) return '';
  const d = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
  d.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,button,img,svg').forEach(x => x.remove());
  const ok = /^(B|I|EM|STRONG|U|UL|OL|LI|P|BR|TABLE|THEAD|TBODY|TR|TD|TH|H3|H4|SPAN|DIV|SMALL|SUP|SUB|CODE|BLOCKQUOTE)$/;
  d.body.querySelectorAll('*').forEach(x => { if (!ok.test(x.tagName)) { x.replaceWith(...x.childNodes); return; } [...x.attributes].forEach(a => { if (!/^(class|colspan|rowspan)$/.test(a.name)) x.removeAttribute(a.name); }); });
  return d.body.firstChild ? d.body.firstChild.innerHTML : '';
}
function buildContent() {
  C = { subjects: {}, items: [], byId: {}, packs: {}, seed: (BUILTIN && BUILTIN.seed) || {} };
  const add = (pk, source) => {
    const rep = E.checkPack(pk);
    C.packs[rep.pack.id] = Object.assign(rep.pack, { source, n: rep.items.length, at: pk._at || null });
    rep.subjects.forEach(sj => {
      sj.chapters.forEach(c => { c._s = sj.id; c.noyau = clean(c.noyau); c.pieges = clean(c.pieges); c.tableau = clean(c.tableau); });
      const cur = C.subjects[sj.id];
      if (!cur) { C.subjects[sj.id] = sj; return; }
      sj.chapters.forEach(ch => { const k = cur.chapters.findIndex(c => c.id === ch.id); if (k < 0) cur.chapters.push(ch); else Object.keys(ch).forEach(f => { if (ch[f]) cur.chapters[k][f] = ch[f]; }); });
      if (!cur.examen && sj.examen) cur.examen = sj.examen;
    });
    rep.items.forEach(it => { C.byId[it.id] = it; });
  };
  ((BUILTIN && BUILTIN.packs) || []).forEach(pk => add(pk, 'builtin'));
  USERPACKS.forEach(pk => add(pk, 'user'));
  GROUPS.forEach(g => g.s.forEach(x => { if (!C.subjects[x] && STUBS[x] && g.s.some(y => y !== x && C.subjects[y])) C.subjects[x] = { id: x, nom: STUBS[x].nom, court: STUBS[x].court, chapters: [], examen: STUBS[x].examen, ordre: 99, stub: true }; }));
  /* Numéros d'articles : l'élément d'origine reste dans C.art.brut (export) ; une question qui ne portait que sur un numéro est mise de côté, pas supprimée */
  C.art = { brut: {}, cote: {}, fiches: {} };
  if (ME.articles) {
    Object.values(C.byId).forEach(it => { const r = artR(it.s), x = r === 'non' ? RVART.nettoie(it) : r === 'oui' ? RVART.exige(it) : it; if (x === it) return; C.art.brut[it.id] = it; if (x) C.byId[it.id] = x; else { delete C.byId[it.id]; (C.art.cote[it.s] = C.art.cote[it.s] || []).push(it); } });
    Object.values(C.subjects).forEach(sj => { if (artR(sj.id) === 'non') { sj.chapBrut = sj.chapters; sj.chapters = sj.chapters.map(RVART.chapitre); } });
  }
  C.items = Object.values(C.byId);
  if (ME.articles) Object.keys(C.subjects).forEach(s => { if (artR(s) !== 'oui' || artQcm(s)) return; const l = RVART.fiches(C.items, s, T()); if (l.length) { C.art.fiches[s] = l; l.forEach(f => { C.byId[f.id] = f; }); } });
  C.items.forEach((it, k) => {
    it.k = k;
    let sj = C.subjects[it.s]; if (!sj) sj = C.subjects[it.s] = { id: it.s, nom: it.s, court: it.s, chapters: [], pack: it.pack, ordre: 99 };
    if (it.ch && !sj.chapters.find(c => c.id === it.ch)) sj.chapters.push({ id: it.ch, _s: it.s, code: '', t: it.ch, noyau: '', pieges: '', tableau: '' });
  });
  GROUPS.forEach(g => {
    const [a, b] = g.s, ea = C.items.filter(i => i.s === a && i.type === 'examen' && !i.grp), eb = C.items.filter(i => i.s === b && i.type === 'examen' && !i.grp), half = Math.round(g.duree / 2);
    for (let k = 0; k < Math.min(ea.length, eb.length); k++) {
      const A = ea[k], B = eb[k], it = { id: `${g.id}.blanc${k + 1}`, type: 'examen', s: a, grp: g.id, parts: [A.id, B.id], pack: '', src: '', ch: '', k: C.items.length,
        titre: `Examen blanc commun n° ${k + 1} · ${g.nom}`, format: 'commun', duree: g.duree,
        sujet: `PARTIE 1 · ${C.subjects[a].nom} (${half} min)\n\n${A.sujet}\n\n————————\n\nPARTIE 2 · ${C.subjects[b].nom} (${half} min)\n\n${B.sujet}`,
        etapes: [{ t: 'Partie 1 · ' + C.subjects[a].court, min: half }, { t: 'Partie 2 · ' + C.subjects[b].court, min: g.duree - half }],
        consignes: `Une seule épreuve de ${g.duree / 60} h pour les deux matières : répartis ton temps comme le jour J.`,
        grille: (A.grille || []).map(x => C.subjects[a].court + ' · ' + x).concat((B.grille || []).map(x => C.subjects[b].court + ' · ' + x)),
        corrige: (A.corrige ? `<h3>${esc(C.subjects[a].nom)}</h3>${A.corrige}` : '') + (B.corrige ? `<h3>${esc(C.subjects[b].nom)}</h3>${B.corrige}` : '') };
      C.byId[it.id] = it; C.items.push(it);
    }
  });
}
/* Une date pour les deux matières d'une épreuve commune : la plus récemment réglée l'emporte */
function syncGroupDates() {
  let ch = false;
  GROUPS.forEach(g => {
    const mem = g.s.filter(x => C.subjects[x]); if (mem.length < 2) return;
    const src = mem.map(x => P.exams[x]).filter(ex => ex && ex.date).sort((a, b) => (b.u || 0) - (a.u || 0))[0]; if (!src) return;
    mem.forEach(x => { const ex = P.exams[x]; if (!ex || ex.date !== src.date) { P.exams[x] = Object.assign({}, C.subjects[x].examen || {}, ex || {}, { date: src.date, u: Math.max(src.u || 0, (ex && ex.u) || 0) }); ch = true; } });
  });
  if (ch) { P.goal = null; saveP(); }
  return ch;
}
/* Examens blancs d'une matière, examens communs de son épreuve compris */
const blanksOf = s => { const g = groupOf(s); return C.items.filter(i => i.type === 'examen' && (g && i.grp ? i.grp === g.id : i.s === s && !i.grp)); };
const subj = s => C.subjects[s] || { id: s, nom: s, court: s, chapters: [] };
const court = s => subj(s).court;
/* Numéros d'articles : 'oui' (ils comptent, avec un entraînement), 'non' (jamais demandés), '' (compte sans règle : rien ne change). Réglable par matière. */
const artR = s => { if (!ME.articles) return ''; const x = (P.settings.art || {})[s]; return (x == null ? ME.articles.includes(s) : !!x) ? 'oui' : 'non'; };
/* Examen en QCM : les questions gardent leurs articles, mais il n'y a rien à citer de mémoire, donc pas de fiches */
/* Code autorisé à l'examen : on s'entraîne à trouver l'article, pas à le réciter */
const codeOk = s => { if (!ME.articles) return false; const x = (P.settings.code || {})[s]; return x == null ? (ME.code || []).includes(s) : !!x; };
const artQcm = s => ((P.exams[s] || (C.seed.exams || {})[s] || subj(s).examen || {}).format === 'qcm');
const ARTMOT = { oui: { regle: "Règle et numéro de l'article", refs: 'Ce que tu mettrais dedans : articles, arrêts, idées (en vrac)', fond: 'Contenu : idées, articles, arrêts datés, auteurs', ecrit: "Une ou deux phrases, avec le numéro de l'article" }, non: { regle: "Règle (et l'arrêt, s'il y en a un)", refs: 'Ce que tu mettrais dedans : arrêts, auteurs, exemples, idées (en vrac)', fond: 'Contenu : idées, exemples, arrêts datés, auteurs', ecrit: 'Une ou deux phrases' }, '': { regle: FIELDN.regle, refs: PLANF[7][1], fond: 'Contenu : idées, articles, arrêts datés, auteurs', ecrit: "Une ou deux phrases, avec le texte ou l'arrêt" } };
const artMot = (s, k) => ARTMOT[artR(s)][k];
const fieldN = (k, s) => (k === 'regle' ? artMot(s, 'regle') : FIELDN[k]);
/* Articles du jour d'une matière : rien la veille ni le jour de l'épreuve (la forme d'abord) ; de petites séries attendent d'être 4, sauf à l'approche de l'examen */
const artJour = s => {
  const f = C.art.fiches[s]; if (!f) return []; const xd = E.examDay(P.exams[s]), r = xd == null ? 99 : xd - T(); if (r < 0 || (P.settings.adapt !== false && r <= 1)) return [];
  const l = RVART.duJour(f, P, T()); return l.length >= (r <= 4 ? 1 : RVART.PAR.min) ? l.map(x => x.id) : [];
};
const FIELDG = Object.assign({}, FIELDN, ME.articles ? { regle: 'Règle' } : {});
/* Consigne donnée à Claude quand il corrige */
const artMsg = s => (codeOk(s) ? "\n\nLe code est autorisé à l'examen : juge surtout le choix de l'article et son application aux faits, pas sa récitation." : '') + ({ oui: artQcm(s) ? "\n\nL'examen est un QCM, et des questions partent d'un article : si un article est en jeu, dis-moi ce qu'il prévoit." : "\n\nDans cette matière, le numéro de l'article compte : dis-moi si le mien est exact, et donne-le s'il manque.", non: "\n\nDans cette matière, les numéros d'articles ne comptent pas : ne me retire aucun point s'ils manquent et ne me demande pas de les apprendre.", '': '' }[artR(s)]);
/* Épreuve commune : une matière peut compter les numéros et pas l'autre */
const artMsgs = l => { const o = l.filter(s => artR(s) === 'oui'), n = l.filter(s => artR(s) === 'non'); return !o.length ? (n.length ? artMsg(n[0]).replace('Dans cette matière', 'Dans ces matières') : '') : `\n\nEn ${o.map(s => subj(s).nom).join(', ')}, le numéro de l'article compte : dis-moi si le mien est exact, et donne-le s'il manque.${n.length ? ` En ${n.map(s => subj(s).nom).join(', ')}, les numéros d'articles ne comptent pas : ne me retire aucun point s'ils manquent.` : ''}`; };
/* Grille d'un examen blanc sans grille propre */
const blankGrid = it => (it.grille && it.grille.length ? it.grille : (BLANK_GRID[it.format] || []).map(x => (artR(it.s) !== 'non' ? x : x === "J'ai cité chaque règle avec toutes ses conditions et son texte." ? "J'ai cité chaque règle avec toutes ses conditions." : x.replace(/^J'ai cité les textes et les arrêts( exacts)?\.$/, "J'ai cité les arrêts et les auteurs utiles."))));
const chapterOf = it => subj(it.s).chapters.find(c => c.id === it.ch) || null;
const chLabel = (s, ch) => { const c = subj(s).chapters.find(x => x.id === ch); return c ? (c.code ? c.code + ' · ' : '') + c.t : ''; };
const itemsOf = (s, f) => C.items.filter(i => i.s === s && (!f || f(i)));
const subjectsSorted = () => Object.values(C.subjects).sort((a, b) => { const xa = E.examDay(P.exams[a.id]) || 9e9, xb = E.examDay(P.exams[b.id]) || 9e9; return xa - xb || a.ordre - b.ordre || a.nom.localeCompare(b.nom); });

/* ---------- Reprise des progressions et réglages de départ ---------- */
function applySeeds() {
  const sd = C.seed || {}, now = Date.now();
  if (SFX) P.mig.rl3 = P.mig.rl3 || -1;
  if (!P.mig.rl3) {
    let old = null; try { old = JSON.parse(getLS(OLD_P) || 'null'); } catch (e) {}
    if (old && old.cards) {
      let n = 0;
      Object.keys(old.cards).forEach(id => { const c = E.fromLeitner(old.cards[id]); if (c && (!P.cards[id] || (P.cards[id].n || 0) < c.n)) { P.cards[id] = c; n++; } });
      const td = old.tdev || { old: (old.time && old.time.days) || {} };
      Object.keys(td).forEach(dv => { P.tdev['rl3-' + dv] = Object.assign({}, td[dv]); });
      if (old.boss) ['10', '15', '20'].forEach(z => { const b = old.boss['Q' + z]; if (b) P.rec.best[z] = Math.max(P.rec.best[z] || 0, b.best || 0); });
      P.mig.rl3 = now; P.mig.rl3n = n;
    } else P.mig.rl3 = -1;
  }
  if (!P.mig.n10 && sd.n10) { String(sd.n10).split('\n').forEach(l => { const x = E.fromN10Line(l); if (x && C.byId[x[0]] && !P.cards[x[0]]) P.cards[x[0]] = x[1]; }); P.mig.n10 = now; }
  Object.values(C.subjects).forEach(sj => { if (!P.exams[sj.id]) { const ex = (sd.exams && sd.exams[sj.id]) || sj.examen; if (ex) P.exams[sj.id] = Object.assign({ u: 0 }, JSON.parse(JSON.stringify(ex))); } });
  if (!P.mig.notes) { (sd.notes || []).forEach(n => P.notes.push(Object.assign({ u: 0 }, n))); P.mig.notes = now; }
  if (!P.mig.sched) { (sd.sched || []).forEach(n => P.sched.push(Object.assign({ u: 0 }, n))); P.mig.sched = now; }
  if (P.days && Object.keys(P.days).length) { const dv = P.ddev[DEV] || (P.ddev[DEV] = {}); Object.keys(P.days).forEach(k => { if (!dv[k] || (dv[k].q || 0) < (P.days[k].q || 0)) dv[k] = P.days[k]; }); P.days = {}; }
  if (!P.settings.name) P.settings.name = ME.nom.toUpperCase();
  if (P.settings.budget == null) P.settings.budget = 120;
  if (P.settings.bloc == null) P.settings.bloc = SFX ? 60 : 120;
  /* 23 déc. 2026 : contrats spéciaux et sociétés sont finis pour Platini. Date fixe : une remise au programme, plus récente, l'emporte sur tous les appareils. */
  P.fini = P.fini || {};
  if (!SFX && !P.mig.fini35) { P.mig.fini35 = 1; ['cs', 'soc'].forEach(s => { if (C.subjects[s] && !P.fini[s]) P.fini[s] = 1798000000000; }); P.goal = null; }
  P.mig = P.mig || {}; if (!P.mig.bloc120) { P.mig.bloc120 = 1; if (+P.settings.bloc === 90) P.settings.bloc = 120; }
  /* 7 déc. 2026 : le bloc de contrats spéciaux de PLATINI (1 h 09) était perdu après un changement de matière. On le remet avec le temps de contrats spéciaux du jour, et on garde l'autre bloc pour y revenir. */
  if (!SFX && !P.mig.blocCs7b && P.bloc && P.bloc.day === KEY() && itemsOf('cs').length) {
    P.mig.blocCs7b = 1; const mp = blocMap(), m = (+P.settings.bloc || 0) * 60, done = secOn('cs');
    if (P.bloc.back) { mp[P.bloc.back.s] = { t0: P.bloc.back.t0, n: P.bloc.back.n }; delete P.bloc.back; }
    const elCs = P.bloc.s === 'cs' ? done - P.bloc.t0 : mp.cs ? done - mp.cs.t0 : 0;
    if (m && done < m && done >= 300 && elCs < done) {
      if (P.bloc.s !== 'cs') { mp[P.bloc.s] = { t0: P.bloc.t0, n: P.bloc.n }; P.bloc = { day: KEY(), s: 'cs', t0: 0, n: 1, prev: P.bloc.s }; delete mp.cs; }
      else P.bloc.t0 = 0;
    }
  }
  saveNow();
}

/* ---------- Démarrage ---------- */
async function loadUserData() {
  try { USERPACKS = (await IDB.get('kv', kv('userpacks'))) || []; } catch (e) { try { USERPACKS = JSON.parse(getLS(kv('rv-userpacks')) || '[]'); } catch (e2) { USERPACKS = []; } }
  try { SOURCES = ((await IDB.all('sources')) || []).filter(x => (x.compte || 'platini') === ACC); } catch (e) { SOURCES = []; }
}
async function saveUserPacks() {
  try { await IDB.put('kv', USERPACKS, kv('userpacks')); } catch (e) { if (!setLS(kv('rv-userpacks'), JSON.stringify(USERPACKS))) throw e; }
}
async function boot() {
  P = loadP();
  /* Appareil neuf : on demande d'abord qui révise. Un appareil déjà utilisé avant les comptes reste sur Platini. */
  if (!getLS(LSA) && !getLS(LSC) && !getLS(OLD_C) && !getLS(LSP)) { let had = null; try { had = await IDB.get('kv', 'builtin'); } catch (e) {} if (!had) return comptesView(); }
  try { const r = await fetch(ME.data); if (!r.ok) throw new Error('http'); ENC = await r.json(); } catch (e) { ENC = null; }
  let cached = null; try { cached = await IDB.get('kv', kv('builtin')); } catch (e) {}
  if (cached && cached.data && (!ENC || cached.h === ENC.h)) BUILTIN = cached.data;
  if (!BUILTIN) {
    if (!ENC) return lockView('offline');
    const code = getLS(LSC) || (SFX ? null : getLS(OLD_C));
    if (code) { try { BUILTIN = await decrypt(ENC, code); setLS(LSC, code); } catch (e) { BUILTIN = null; } }
    if (!BUILTIN) return lockView();
    try { await IDB.put('kv', { h: ENC.h, data: BUILTIN }, kv('builtin')); } catch (e) {}
  }
  await loadUserData();
  start();
}
function start() {
  buildContent(); applySeeds(); syncGroupDates();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  if (P.curBlank) { const b = P.blanks.find(x => x.id === P.curBlank && !x.done); if (b && C.byId[b.item]) { BL = b; BL.paused = true; VIEW = 'blank'; render(); toast('Examen blanc en pause : reprends quand tu veux.'); return; } P.curBlank = null; }
  VIEW = TAB = ME.arene ? 'arene' : 'today'; render(); setTimeout(() => syncNow(false), 700); if (ME.arene) setTimeout(RVARENE.menage, 5000);
  if (P.mig.rl3 > 0 && !P.mig.rl3told) { P.mig.rl3told = 1; saveP(); setTimeout(() => toast(`Progression de l'ancienne appli reprise (${P.mig.rl3n || 0} notions).`, 4200), 400); }
}
/* « Qui révise ? » : choisir un compte. Le choix est gardé sur l'appareil ; chaque compte demande son code la première fois. */
function comptesView() {
  APP.innerHTML = `<div class="lock"><div><h1 style="font-size:26px;margin:0 0 6px">Qui révise ?</h1><p class="mut">Chaque compte a ses cours, son code et sa progression.</p><div class="comptes">${Object.keys(COMPTES).map(id => `<button class="compte c-${id}" data-act="compte" data-id="${id}"><span class="av" aria-hidden="true">${esc(COMPTES[id].nom[0])}</span><b>${esc(COMPTES[id].nom)}</b></button>`).join('')}</div></div></div>`;
}
function openCompte(id) { if (!COMPTES[id]) return; if (P && C) saveNow(); setLS(LSA, id); location.reload(); }
function lockView(mode) {
  const off = mode === 'offline';
  APP.innerHTML = `<div class="lock"><div><h1 style="font-size:26px;margin:0 0 6px">Salut ${esc(ME.nom)}</h1><p class="mut">Tes cours, tes examens, ta progression. Tout reste sur cet appareil.</p>${off ? `<p class="err">Le contenu n'est pas encore sur cet appareil. Ouvre l'appli une première fois avec du réseau.</p><button class="btn wide" data-act="reload">Réessayer</button>` : `<label class="lab" for="code">Code d'accès</label><input id="code" class="field" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false"><p id="cerr" class="err" hidden></p><button class="btn wide" style="margin-top:12px" data-act="unlock">Ouvrir</button>`}<button class="btn quiet wide" style="margin-top:8px" data-act="comptes">Changer de compte</button></div></div>`;
  const inp = document.getElementById('code'); if (inp) { inp.focus(); inp.addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); }); }
}
async function unlock() {
  const v = (document.getElementById('code').value || '').trim(), er = document.getElementById('cerr'); if (!v) return;
  try { BUILTIN = await decrypt(ENC, v); setLS(LSC, v); setLS(LSA, ACC); try { await IDB.put('kv', { h: ENC.h, data: BUILTIN }, kv('builtin')); } catch (e) {} await loadUserData(); start(); }
  catch (e) { er.hidden = false; er.textContent = e && e.message === 'nocrypto' ? 'Ce navigateur ne peut pas déchiffrer le contenu : ouvre l\'adresse en https.' : 'Code incorrect.'; }
}

/* ---------- Rendu général ---------- */
const ICON = {
  arene: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8.6 8.6C8.2 4.6 6 3 3 4.2c2 .6 2.6 2.4 2.7 5M15.4 8.6c.4-4 2.6-5.6 5.6-4.4-2 .6-2.6 2.4-2.7 5"/><path d="M5.6 11.6C5.6 9.2 8.4 8 12 8s6.4 1.2 6.4 3.6S16 18.8 12 18.8 5.6 14 5.6 11.6z"/><path d="M9.6 12.4v.1M14.4 12.4v.1M12 18.8v2.4"/></svg>',
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  subjects: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h6"/></svg>',
  progress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
function tabsHtml() {
  const T4 = [...(ME.arene ? [['arene', 'Arène']] : []), ['today', "Aujourd'hui"], ['subjects', 'Matières'], ['progress', 'Progrès'], ['settings', 'Réglages']];
  return `<nav class="tabs" aria-label="Navigation"><div class="brand">Révisions</div><div class="in">${T4.map(([k, l]) => `<button data-tab="${k}" class="${TAB === k ? 'on' : ''}" ${TAB === k ? 'aria-current="page"' : ''}>${ICON[k]}<span>${l}</span></button>`).join('')}</div></nav>`;
}
const bar = (p, cls) => `<div class="bar ${cls || ''}" role="presentation"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
function render() {
  if (VIEW === 'jeu') return; /* un jeu gère lui-même son écran */
  if (VIEW === 'run') return paintRun();
  if (VIEW === 'blank') return paintBlank();
  let h = '';
  try {
    switch (VIEW) {
      case 'today': h = todayView(); break;
      case 'arene': h = RVARENE.view(); break;
      case 'subjects': h = subjectsView(); break;
      case 'subject': h = subjectView(); break;
      case 'chapter': h = chapterView(); break;
      case 'tensions': h = tensionsView(); break;
      case 'atelier': h = atelierView(); break;
      case 'blanks': h = blanksView(); break;
      case 'add': h = addView(); break;
      case 'progress': h = progressView(); break;
      case 'settings': h = settingsView(); break;
      case 'end': h = endView(); break;
      case 'journee': h = RVJUI.view(); break;
      case 'jex': h = RVJUI.exView(); break;
      default: h = todayView();
    }
  } catch (e) { console.error(e); h = `<p class="err">Erreur d'affichage : ${esc(e.message)}</p><button class="btn" data-tab="today">Accueil</button>`; }
  APP.innerHTML = `<div class="wrap hasnav">${h}</div>${tabsHtml()}${sheetHtml()}`;
  if (VIEW === 'arene') RVARENE.monte();
  if (VIEW === 'end' && LASTEND && LASTEND.kind === 'defb') RVDEFS.monte(LASTEND);
}

/* ---------- Aujourd'hui ---------- */
function nextLabel(nx) {
  if (!nx) return 'Continuer';
  if (nx.k === 'review') { const ss = [...new Set(nx.ids.map(id => C.byId[id] && C.byId[id].s))].filter(Boolean).map(court); return `Réviser · ${pl(nx.n, 'question')}${ss.length ? ' · ' + ss.join(', ') : ''}`; }
  if (nx.k === 'learn') return `Apprendre · ${court(nx.s)} · ${pl(nx.n, 'notion nouvelle', 'notions nouvelles')}`;
  if (nx.k === 'prod') return `${cap(PROD1[nx.type])} · ${court(nx.s)} · ${nx.n}`;
  if (nx.k === 'defs') return `Contrôle de définitions · ${court(nx.s)}`;
  if (nx.k === 'arts') return `${pl(nx.n, 'article')}${codeOk(nx.s) ? ' à trouver' : ''} · ${court(nx.s)}`;
  if (qgoal() && (E.dayStats(P, T()).q || 0) < qgoal()) return `Continuer · ${pl(size(), 'question')} · objectif ${qgoal()}`;
  return 'Objectif atteint · round bonus';
}
/* Message sous l'objectif du jour */
function dayMsg(qs, remSec, progDone) {
  const more = "Continue autant que tu veux : le round bonus vise ton chapitre le plus fragile, puis les notions que tu risques le plus d'oublier le jour de l'examen.";
  if (qs.mine && qs.valid) return `<b>Journée validée${qs.blank && !qs.reached ? ' par ton examen blanc' : ` (${qs.done} / ${qs.mine})`}.</b> ${progDone ? more : "Le programme du jour n'est pas fini : le bouton propose la suite."}`;
  if (qs.mine && qs.reached && qs.left) return `<b>Objectif de questions atteint (${qs.done} / ${qs.mine}).</b> Pour valider la journée, il reste ${prodTxt(qs.left)} : c'est ce qui ressemble le plus à l'épreuve.`;
  if (!qs.reached || remSec > 30) return `Reste environ ${fmtMin(Math.max(60, remSec))} au rythme actuel.`;
  return progDone ? `<b>Objectif du jour atteint.</b> ${more}` : "Le programme du jour n'est pas tout à fait fini : le bouton propose la suite.";
}
function todayView() {
  const t = T(), ctx = ctxNow(), g = goal(), ds = E.dayStats(P, t), sec = todaySec(), cb = currentBloc(), na = E.nextActivity(cb ? Object.assign(ctxNow(), { only: cb.s }) : ctx, size());
  const acts = E.activeSubjects(ctx);
  let h = `<div class="top"><div><h1>${esc(name())}</h1><div class="sub">${cap(E.fmtDay(t, { weekday: 'long', month: 'long' }))}</div></div><div class="chips"><span class="chip">${pl(streak(), 'jour')} de suite</span>${winN() || (P.win && P.win.best) ? winChip(winN()) : ''}</div></div>`;
  const ups = acts.filter(a => a.xd != null && a.xd >= t && !a.paused && !a.fini).sort((a, b) => a.xd - b.xd);
  if (ups.length) h += `<div class="row" style="margin-bottom:12px">${ups.map(a => `<span class="chip ${a.xd - t <= 3 ? 'ko' : a.xd - t <= 7 ? 'mid' : ''}">${esc(court(a.s))} · ${a.xd === t ? "aujourd'hui" : 'J-' + (a.xd - t)}</span>`).join('')}</div>`;
  h += bloc60Card();
  h += datesCard();
  if (!ME.arene) h += RVJUI.todayCard();
  const bt = (P.sched || []).filter(x => E.dayOf(x.day) === t && C.byId[x.item] && !P.blanks.some(b => b.item === x.item && b.done && E.dayOf(b.day) === t));
  bt.forEach(x => { const it = C.byId[x.item]; h += `<div class="card"><div class="kind">Prévu aujourd'hui</div><h3>Examen blanc · ${esc(it.titre)}</h3><p class="small mut">${esc(court(it.s))} · ${fmtMin(it.duree * 60)} · sans support. Le sujet s'affiche quand le chrono démarre.</p><button class="btn wide" data-act="blankask" data-id="${esc(it.id)}">Commencer l'examen blanc</button></div>`; });
  const qDone = ds.q || 0, prodDone = k => Object.keys(ds.prod || {}).filter(x => x.endsWith(':' + k)).reduce((a, x) => a + ds.prod[x], 0), qs = qState();
  const progDone = !(na.next && ['review', 'learn', 'prod', 'defs', 'arts'].includes(na.next.k));
  const remQ = Math.max(0, qs.target - qDone), remSec = remQ * ctx.pace + Object.keys(g.prod).reduce((a, k) => a + Math.max(0, g.prod[k] - prodDone(k)) * (E.PROD_SEC[k] || 120), 0);
  const remRounds = Math.ceil(remQ / size()) + Object.keys(g.prod).reduce((a, k) => a + Math.ceil(Math.max(0, g.prod[k] - prodDone(k)) / (k === 'plan' ? 1 : 3)), 0);
  const totSec = Object.values(E.timeByDay(P)).reduce((a, x) => a + x, 0);
  let lateTxt = ''; { const bud = +P.settings.budget || 0, tbd = E.timeByDay(P); if (bud && Object.keys(tbd).length >= 3) { const avg = [1, 2, 3].reduce((a, i) => a + (tbd[E.keyOf(t - i)] || 0), 0) / 3; if (avg < bud * 60 * 0.7) lateTxt = `<p class="small" style="color:var(--ko);margin:0 0 10px"><b>En retard sur ton temps visé :</b> ${fmtMin(avg)} par jour ces 3 derniers jours, contre ${bud} min visées.</p>`; } }
  h += `<div class="card"><div class="kpis" style="grid-template-columns:repeat(4,1fr)"><div class="kpi"><b>${fmtMin(sec)}</b><span>aujourd'hui</span></div><div class="kpi"><b>${fmtMin(totSec)}</b><span>au total</span></div><div class="kpi"><b>${remRounds}</b><span>${remRounds > 1 ? 'rounds restants' : 'round restant'}</span></div><div class="kpi"><b>${fmtMin(remSec)}</b><span>temps restant</span></div></div><p class="tiny soft" id="syncst" style="margin:10px 0 0">${esc(syncLine())}</p></div>`;
  h += `<div class="card"><div class="row sb"><h3 style="margin:0">Objectif du jour</h3><span class="small mut">${fmtMin(sec)} travaillées</span></div>
    <div class="row sb small" style="margin-top:10px"><span>Questions de mémoire</span><b>${qDone} / ${qs.target}</b></div>${bar(qs.target ? qDone / qs.target * 100 : 100, qDone >= qs.target ? 'ok' : '')}
    <div class="row sb" style="margin-top:2px;gap:8px"><span class="tiny soft">${qs.mine ? 'Ton objectif' + (qs.mine < qs.auto ? `, sous le programme du jour (${qs.auto})` : '') : 'Objectif du programme du jour'} · au-delà, tu continues autant que tu veux</span><button class="btn quiet" style="min-height:30px;padding:2px 10px" data-act="qgoal">Régler</button></div>
    ${Object.keys(g.prod).map(k => `<div class="row sb small" style="margin-top:8px"><span>${PRODN[k]}</span><b>${prodDone(k)} / ${g.prod[k]}</b></div>${bar(prodDone(k) / g.prod[k] * 100, prodDone(k) >= g.prod[k] ? 'ok' : '')}`).join('')}
    <p class="small mut" style="margin:10px 0 12px">${dayMsg(qs, remSec, progDone)}${P.settings.budget && remSec > 0 && sec + remSec > P.settings.budget * 60 ? ` <b>Au-dessus de ton temps visé (${P.settings.budget} min).</b>` : ''}</p>
    ${cb ? `<div class="bloc"><div class="row sb small"><span><b>Bloc ${cb.n} · ${esc(court(cb.s))}</b></span><span>${fmtMin(cb.el)} / ${fmtMin(cb.m * 60)}</span></div>${bar(Math.min(100, cb.el / (cb.m * 60) * 100), cb.el >= cb.m * 60 ? 'ok' : '')}<div class="row sb" style="margin-top:6px"><span class="tiny soft">Ensuite : ${esc(court(cb.next))}${cb.prev ? ' · pause de 10 min entre deux blocs' : ''}</span><button class="btn quiet" data-act="blocswitch">Changer de matière</button></div>${cb.back ? `<div class="row sb" style="margin-top:6px"><span class="tiny soft">Bloc laissé : ${esc(court(cb.back.s))}, ${fmtMin(cb.back.el)} faites</span><button class="btn quiet" data-act="blocback">Revenir à ${esc(court(cb.back.s))}</button></div>` : ''}</div>` : ''}
    ${lateTxt}<button class="btn big wide" data-act="next" id="primary">${esc(nextLabel(na.next))}</button>
    <button class="btn ghost wide" style="margin-top:8px" data-act="quick">Mode 5 minutes</button>
    <div class="row sb" style="margin-top:10px"><div class="seg" role="group" aria-label="Taille des rounds">${SIZES.map(z => `<button data-act="size" data-z="${z}" class="${z === size() ? 'on' : ''}" aria-pressed="${z === size()}">${z}</button>`).join('')}</div><span class="small mut">questions par round</span></div></div>`;
  const ctxJ = ctx.blocSubs ? Object.assign({}, ctx, { blocSubs: E.blocJour(ctx) }) : ctx; /* seules les matières qui ont un bloc aujourd'hui le remplissent */
  const rows = acts.filter(a => !a.paused && !a.past).map(a => { const st = E.subjectState(ctxJ, a); return { a, st }; }).filter(x => x.st.mem.length || Object.keys(x.st.prod).length);
  if (rows.length) {
    h += `<h2>Par matière</h2><div class="list">`;
    rows.forEach(({ a, st }) => {
      const m = E.mastery(ctx, a.s, null, a.xd != null ? Math.max(t, a.xd) : t);
      const warn = paceWarn(a, st, ctx);
      h += `<button class="item" data-act="subject" data-s="${esc(a.s)}"><div class="h"><b>${esc(subj(a.s).nom)}</b><span class="chip">${a.xd != null ? 'J-' + (a.xd - t) : 'sans date'}</span></div><span class="small mut">${a.ex && a.ex.label ? esc(a.ex.label) + ' · ' : ''}${pl(st.due.length, 'révision due', 'révisions dues')} · ${pl(st.newLeft, 'notion nouvelle', 'notions nouvelles')} aujourd'hui · ${st.unseen.length} jamais vues sur ${st.mem.length}</span>${bar(m.r * 100)}<span class="tiny soft">Maîtrise prévue le jour de l'examen : ${pct(m.r)} %</span>${warn ? `<span class="tiny" style="color:var(--mid)">${esc(warn)}</span>` : ''}</button>`;
    });
    h += `</div>`;
  }
  const paused = acts.filter(a => a.paused);
  if (paused.length) h += `<p class="small mut" style="margin-top:14px">En pause : ${paused.map(a => `${esc(court(a.s))} (reprise le ${E.fmtDay(a.debut, { weekday: undefined })})`).join(', ')}.</p>`;
  const wk = E.weakest(ctx);
  { const st0 = E.stepStats(P), arr = Object.keys(st0).filter(k => st0[k].n >= 3).map(k => ({ k, m: st0[k].sum / st0[k].n })).sort((a, b) => a.m - b.m); if (arr.length) h += `<p class="small" style="margin:14px 0 0">Étape de méthode la plus fragile : <b>${esc(FIELDG[arr[0].k] || arr[0].k)}</b> (${pct(arr[0].m)} % de réussite). Détail dans Progrès.</p>`; }
  h += `<h2>Autres séances</h2><div class="grid2">
    ${Object.keys(C.seed.tensions || {}).filter(x => C.subjects[x] && !isArch(x) && !isFini(x)).map(x => `<button class="item" data-act="tensions" data-s="${esc(x)}"><b>Tensions · ${esc(court(x))}</b><span class="small mut">${x === 'cs' ? 'Pôles, sujets, ce que pense la prof.' : 'Les sept tensions et leurs règles.'}</span></button>`).join('')}
    ${(() => { const ds0 = E.activeSubjects(ctx).filter(a => !a.paused && !a.past && a.ex && a.ex.format === 'dissertation').map(a => a.s)[0]; if (!ds0) return ''; const A = P.atelier && P.atelier.s === ds0 ? P.atelier : null; return `<button class="item" data-act="atelier" data-s="${esc(ds0)}"><b>Atelier dissertation</b><span class="small mut">${A && A.stage === 'write' ? 'Copie en cours : « ' + esc(A.suj) + ' »' : A && A.stage === 'sent' ? 'Correction de Claude à coller' : 'Sujet tiré, chrono, correction par Claude.'}</span></button>`; })()}
    ${E.activeSubjects(ctx).filter(a => !a.paused && !a.past && qcmOnly(a.s) && qcmPool(a.s).length >= 10).map(a => { const lq = lastQcmb(a.s); return `<button class="item" data-act="qcmbask" data-s="${esc(a.s)}"><b>QCM blanc · ${esc(court(a.s))}</b><span class="small mut">${lq ? 'Dernier : ' + fr(lq.note) + '/20 · ' : ''}Chronométré, corrigé à la fin, comme le jour J.</span></button>`; }).join('')}
    ${ME.atelier ? `<a class="item" href="${ATELIER_URL}" target="_blank" rel="noopener"><b>Atelier dans Claude</b><span class="small mut">Claude corrige ta copie dans la page, la note s'enregistre.</span></a>` : ''}
    ${ME.atelier ? `<button class="item" data-act="corrpaste"><b>Coller une correction de Claude</b><span class="small mut">Ou les notes copiées depuis l'atelier : elles comptent dans ton estimation.</span></button>` : ''}
    <button class="item" data-act="weak"><b>Round point faible</b><span class="small mut">${wk ? esc(court(wk.s) + ' · ' + chLabel(wk.s, wk.ch)) : 'Tes notions les moins sûres.'}</span></button>
    ${(() => { const gs = errorsBySubject(); return gs.length ? gs.map(g => `<button class="item" data-act="errors" data-s="${esc(g.s)}"><b>Mes erreurs · ${esc(court(g.s))}</b><span class="small mut">${pl(g.its.length, 'notion ratée', 'notions ratées')} à leur dernière question.</span></button>`).join('') : `<button class="item" data-act="errors"><b>Mes erreurs récentes</b><span class="small mut">Aucune pour le moment : ce bouton lance tes notions les moins sûres.</span></button>`; })()}</div>`;
  h += estCard();
  if (!standalone()) h += `<p class="tiny soft" style="margin-top:16px">${/iPhone|iPad/.test(navigator.userAgent) ? 'Astuce : dans Safari, Partager puis « Sur l\'écran d\'accueil » pour l\'avoir comme une appli, même sans réseau.' : 'Astuce : installe l\'appli (icône dans la barre d\'adresse) pour l\'ouvrir sans réseau.'}</p>`;
  return h;
}
/* Alerte honnête : au rythme fixé, tout le cours ne sera pas vu avant l'examen */
function paceWarn(a, st, ctx) {
  if (!a.ex || !(+a.ex.minutes > 0) || a.xd == null || !st.unseen.length) return '';
  const capQ = E.capQ(a, ctx.pace), days = Math.max(1, a.xd - ctx.today);
  const room = Math.max(0, capQ - Math.min(capQ, st.due.length)) * days;
  return room < st.unseen.length ? `À ${a.ex.minutes} min par jour, environ ${st.unseen.length - room} notions ne seront pas vues avant l'examen.` : '';
}

/* ---------- Matières ---------- */
function subjectsView() {
  const t = T(), ctx = ctxNow(), all = subjectsSorted(), act = all.filter(s => !isArch(s.id)).sort((a, b) => isFini(a.id) - isFini(b.id)), arch = all.filter(s => isArch(s.id));
  let h = `<div class="top"><h1>Matières</h1><button class="btn ghost" data-act="add">+ Ajouter un cours</button></div>`;
  if (!act.length) h += `<p class="mut">Aucune matière active. Ajoute un cours ou restaure une matière archivée.</p>`;
  h += `<div class="list">`;
  act.forEach(sj => {
    const ex = P.exams[sj.id], xd = E.examDay(ex), m = E.mastery(ctx, sj.id, null, xd != null ? Math.max(t, xd) : t);
    const nP = itemsOf(sj.id, i => E.PROD[i.type]).length, nB = itemsOf(sj.id, i => i.type === 'examen').length;
    h += `<button class="item" data-act="subject" data-s="${esc(sj.id)}"><div class="h"><b>${esc(sj.nom)}</b><span class="small mut">${isFini(sj.id) ? 'finie' : xd != null ? (xd >= t ? 'J-' + (xd - t) : 'passé') : 'sans date'}</span></div><span class="small mut">${ex && ex.label ? esc(ex.label) + ' · ' : ''}${m.seen}/${m.tot} notions vues${nP ? ' · ' + pl(nP, 'exercice') + ' de production' : ''}${nB ? ' · ' + pl(nB, 'examen blanc', 'examens blancs') : ''}</span>${bar(m.r * 100)}</button>`;
  });
  h += `</div>`;
  h += estCard();
  if (arch.length) h += `<h2>Archivées</h2><div class="list">${arch.map(sj => `<div class="item" style="cursor:default"><div class="h"><b>${esc(sj.nom)}</b><button class="btn ghost" data-act="unarchive" data-s="${esc(sj.id)}">Restaurer</button></div><span class="small mut">Progression gardée.</span></div>`).join('')}</div>`;
  return h;
}
const isTension = i => /\.(tens|suj|prof)\d/.test(i.id);
function startTensions(s, ch) {
  const picks = practicePick(s, ch, size(), null, isTension);
  if (!picks.length) return startPractice(s, ch);
  newRun({ kind: 'practice', s, ch, label: 'Tensions · ' + (ch ? chLabel(s, ch).split(' · ')[0] : court(s)), q: picks.map(it => entryP(it)) }); go();
}
function tensionsView() {
  const s = SUBJ, T0 = (C.seed.tensions || {})[s];
  let h = `<button class="btn quiet" data-act="subject" data-s="${esc(s)}">← ${esc(subj(s).nom)}</button><div class="top"><h1>Tensions</h1></div>`;
  if (!T0) return h + `<p class="small mut">Pas de tensions enregistrées pour cette matière.</p>`;
  const its = itemsOf(s, isTension), seen = its.filter(i => P.cards[i.id] && P.cards[i.id].n).length;
  h += `<div class="card"><p class="small mut" style="margin:0 0 10px">${esc(T0.titre)} · ${seen} / ${its.length} cartes vues.</p><button class="btn big wide" data-act="tensround" data-s="${esc(s)}">S'entraîner sur les tensions</button></div>`;
  h += `<h2>${s === 'cs' ? 'Les sept tensions transversales' : 'Les sept tensions et les règles où elles jouent'}</h2>`;
  T0.globales.forEach(g => { h += `<details class="card tcard"><summary><b>${esc(g.n)}</b></summary><p class="small" style="margin:8px 0 0">${esc(g.ou)}</p></details>`; });
  h += `<h2>Par leçon</h2>`;
  T0.lecons.forEach(L => {
    if (L.tens) h += `<details class="card tcard"><summary><b>${esc(L.code)} · ${esc(L.t)}</b> <span class="small mut">${pl(L.tens.length, 'tension')}</span></summary>${L.tens.map(t => `<div class="tens"><b class="small">${esc(t.n)}</b><div class="poles small"><span>${esc(t.a)}</span><span class="vs">contre</span><span>${esc(t.b)}</span></div><p class="tiny soft" style="margin:4px 0 0">${esc(t.m)}</p></div>`).join('')}<button class="btn ghost" style="margin-top:8px" data-act="tensround" data-s="${esc(s)}" data-ch="${esc(L.ch)}">S'entraîner sur ${esc(L.code)}</button></details>`;
    else h += `<div class="card"><b class="small">${esc(L.code)} · ${esc(L.t)}</b><p class="small" style="margin:6px 0 0">${esc(L.txt)}</p></div>`;
  });
  if (T0.prof) h += `<h2>Ce que pense la prof</h2><div class="card"><ul class="small" style="margin:0;padding-left:18px">${T0.prof.map(x => `<li style="margin:4px 0">${esc(x)}</li>`).join('')}</ul></div>`;
  if (T0.sujets) h += `<h2>Sujets : trouve la tension, puis ouvre</h2>${T0.sujets.map(x => `<details class="card tcard"><summary><b class="small">${esc(x.s)}</b></summary><p class="small" style="margin:8px 0 0"><b>Tension :</b> ${esc(x.t)}</p><p class="small" style="margin:4px 0 0"><b>Problématique :</b> ${esc(x.pb)}</p><p class="tiny soft" style="margin:4px 0 0">${esc(x.src)} · ${x.chs.map(c => esc(chLabel(s, c).split(' · ')[0])).join(', ')}</p></details>`).join('')}`;
  h += `<p class="tiny soft" style="margin-top:14px">« Avant / après 2016 » est une grille de lecture, jamais un plan : la méthodologie de la faculté proscrit le plan chronologique.</p>`;
  return h;
}
function parseCorr(txt) {
  const out = [], re = /RV-CORR\s+([a-z]+)\s+([a-z]+)\s+(\d{1,2}(?:[.,]\d{1,2})?)(?:\s*\/\s*20)?[ \t]*([a-z]+(?:[ \t]*,[ \t]*[a-z]+)*)?[ \t]*(?:[«"“][ \t]*([^»"”\n]+?)[ \t]*[»"”])?(?:[ \t]*@(\d{4}-\d{2}-\d{2}))?(?:[ \t]*#([a-z0-9]{4,40}))?/gi;
  let m; while ((m = re.exec(String(txt || '')))) {
    const s = m[1].toLowerCase(), fmt = m[2].toLowerCase(), note = parseFloat(m[3].replace(',', '.'));
    if (!C.subjects[s] || !CW[fmt] || !(note >= 0 && note <= 20)) { out.push({ err: true, raw: m[0].trim() }); continue; }
    out.push({ s, fmt, note, prio: [...new Set((m[4] || '').toLowerCase().split(/\s*,\s*/).filter(k => PRIO[k]))].slice(0, 3), suj: (m[5] || '').trim(), day: m[6] || null, ref: m[7] || null });
  }
  return out;
}
/* Temps travaillé dans l'atelier (lignes RV-TEMPS <jour> <secondes>) : total du jour, rangé comme un appareil « atelier ». Recoller ne compte pas deux fois. */
function applyTemps(txt) {
  const re = /RV-TEMPS[ \t]+(\d{4}-\d{2}-\d{2})[ \t]+(\d{1,6})((?:[ \t]+[a-z]+=\d{1,6})*)/g, td = P.tdev.atelier || (P.tdev.atelier = {}), dd = P.ddev.atelier || (P.ddev.atelier = {}); let m, n = 0, add = 0, ch = false;
  while ((m = re.exec(String(txt || '')))) {
    n++; const k = m[1], v = Math.min(+m[2], 57600), o = td[k] || 0; if (v > o) { add += v - o; td[k] = v; ch = true; }
    // par matière : rangé comme un appareil « atelier », compté dans les blocs et le temps de chaque matière
    (m[3] || '').trim().split(/\s+/).filter(Boolean).forEach(x => { const [s, sv] = x.split('='); if (!C.subjects[s]) return; const e = dd[k] || (dd[k] = { q: 0, ok: 0, s: {}, prod: {}, at: 0 }), w = Math.min(+sv, 57600), y = e.s[s] || (e.s[s] = { q: 0, ok: 0, sec: 0 }); if (w > y.sec) { y.sec = w; e.at = Object.values(e.s).reduce((a, z) => a + (z.sec || 0), 0); ch = true; } });
  }
  if (!n) return null; if (ch) { saveP(); syncSoon(); } return { n, add, ch };
}
const tmTxt = t => !t ? '' : t.add ? fmtMin(t.add) + ' de travail de l\'atelier ajoutées' : t.ch ? 'temps de l\'atelier rangé par matière' : 'temps de l\'atelier déjà à jour';
function saveCorr(c, link) {
  const k = c.day || KEY(), dup = P.notes.find(n => n.kind === 'claude' && ((c.ref && n.ref === c.ref) || (n.s === c.s && n.fmt === c.fmt && +n.note === c.note && (n.suj || '') === c.suj && n.day === k)));
  if (dup) return { dup: true, n: dup };
  const n = { id: uid('n'), s: c.s, kind: 'claude', fmt: c.fmt, w: CW[c.fmt], note: c.note, prio: c.prio, suj: c.suj, label: 'Claude · ' + CFMTL[c.fmt] + (c.suj ? ' · « ' + c.suj + ' »' : ''), day: k, ref: c.ref || null, at: Date.now(), link: link || null, u: Date.now() };
  P.notes.push(n); saveP(); syncSoon();
  try { snapEst(); } catch (e) {}
  return { n };
}
function corrToast(r) {
  const n = r.n, es = E.estimate(ctxNow(), n.s);
  return r.dup ? 'Cette correction était déjà enregistrée.' : `${fr(n.note)}/20 enregistré · ${court(n.s)}${es && !es.none ? ` · note estimée : ${fr(es.lo)} à ${fr(es.hi)}` : ''}`;
}
const bankOf = s => (((C.seed.tensions || {})[s] || {}).sujets) || [];
const atEl = A => Math.max(0, (A.acc || 0) + (A.run ? Date.now() - A.t0 : 0));
const atF = () => (AFMT[P.settings.atfmt] ? P.settings.atfmt : 'plan');
function atStart(s, suj, bank) {
  P.atelier = { id: uid('a'), s, fmt: atF(), suj: bank ? bank.s : suj, chs: bank ? bank.chs : [], bank: !!bank, v: {}, grid: [], acc: 0, t0: Date.now(), run: true, tick: 0, paper: false, stage: 'write', at: Date.now(), u: Date.now() };
  saveP(); startTick(); window.scrollTo(0, 0); render();
}
const atMixOn = () => P.settings.atmix !== false;
// tirage colle (10 déc. 2026) : 70 % délivrance et garanties (leçons 7 à 10, périphérie de la contenance), 30 % le reste ; sujets de TD déjà faits (g = 'V') exclus
const AT_DG = ['cs6', 'cs7', 'cs8', 'cs9'], atIsDG = x => (x.chs || []).some(c => AT_DG.includes(c));
function atDraw(s) {
  let p = bankOf(s).filter(x => !ATL.size || x.chs.some(c => ATL.has(c)));
  if (s === 'cs' && atMixOn()) { const q0 = p.filter(x => x.g !== 'V'), A0 = q0.filter(atIsDG), B0 = q0.filter(x => !atIsDG(x)); if (A0.length || B0.length) p = A0.length && (!B0.length || Math.random() < 0.7) ? A0 : B0; }
  const rec = new Set((P.atRecent || []).slice(-12)), q = p.filter(x => !rec.has(x.s)); if (q.length) p = q;
  if (!p.length) return toast('Aucun sujet pour ces leçons : enlève un filtre.');
  const x = p[Math.floor(Math.random() * p.length)];
  P.atRecent = (P.atRecent || []).concat(x.s).slice(-24);
  atStart(s, null, x);
}
function atPrompt(A) {
  const v = k => (A.v[k] || '').trim(), F = AFMT[A.fmt], gN = A.grid.filter(Boolean).length, miss = PLAN_GRID.filter((g, i) => !A.grid[i]);
  let m = `Correction de dissertation · ${subj(A.s).nom}\nFormat : ${F.l} · temps ${Math.round((A.sec != null ? A.sec * 1000 : atEl(A)) / 60000)} min pour un objectif de ${F.m} min\nSujet : « ${A.suj} »\n${A.fmt === 'analyse' ? '' : `Autocontrôle : ${gN}/${PLAN_GRID.length}${miss.length ? ' (non coché : ' + miss.join(' ; ') + ')' : ''}\n`}\n`;
  if (A.fmt === 'analyse') return m + 'DÉFINITION (le terme du sujet)\n' + v('def') + '\n\nMOT-CLÉ (ce que le sujet demande)\n' + v('mot') + '\n\nSPÉCIFICITÉ (ce qui distingue ce sujet de ses voisins)\n' + v('spec') + '\n\nDÉLIMITATION (ce que j’écarte, et pourquoi)\n' + v('delim') + '\n\nPROBLÉMATIQUE\n' + v('pb') + '\n\nCorrige avec la méthodologie de la faculté et le cours de la prof : note indicative sur 20, trois priorités au maximum, puis la version corrigée de chaque ligne (définition, mot-clé, spécificité, délimitation, problématique).' + codeLine(A.s, A.fmt, A.suj);
  if (A.fmt === 'copie') m += A.paper ? 'Copie manuscrite : je joins les photos à ce message.' : v('copie');
  else {
    if (A.fmt === 'intro') m += 'INTRODUCTION\n' + v('intro') + '\n\n';
    m += 'PROBLÉMATIQUE\n' + v('pb') + '\n\nPLAN\n';
    ['I', 'II'].forEach(P0 => {
      m += P0 + '. ' + v(P0) + '\n';
      if (A.fmt !== 'sprint') ['A', 'B'].forEach(S0 => { m += '   ' + S0 + '. ' + v(P0 + S0) + '\n' + (v(P0 + S0 + 'c') ? '      ' + v(P0 + S0 + 'c').replace(/\n/g, '\n      ') + '\n' : ''); });
    });
  }
  const bk = A.s === 'cs' ? bankOf('cs').find(x => x.s === A.suj) : null;
  const note = A.s !== 'cs' ? '' : '\n\nNOTE POUR LE CORRECTEUR' + (A.fmt === 'sprint' ? ' — exercice court : problématique et titres du I et du II seulement (le modèle de ma pré-colle : le I affirme ce que la règle assure, le II ce qu’elle ne doit pas couvrir) ; ne sanctionne pas l’absence de sous-parties.' : '.') + ' Plans de référence et attentes de la prof : docs du projet L3 « sujets_garanties_contenance » et « criteres_correction_prof_TD ».' + (bk && bk.cb ? ' Bonus contenance (leçon 10, annoncé par la prof) : ' + bk.cb : '');
  return m + note + '\nCorrige avec la méthodologie de la faculté et le cours de la prof : note indicative sur 20, trois priorités au maximum, puis la version corrigée de mon plan.' + artMsg(A.s) + codeLine(A.s, A.fmt, A.suj);
}
async function atSend() {
  const A = P.atelier; if (!A) return;
  APP.querySelectorAll('[data-afld]').forEach(x => { A.v[x.dataset.afld] = x.value; });
  APP.querySelectorAll('[data-agrid]').forEach(x => { A.grid[+x.dataset.agrid] = x.checked; });
  const req = A.fmt === 'analyse' ? ['def', 'mot', 'spec', 'delim', 'pb'] : A.fmt === 'copie' ? (A.paper ? [] : ['copie']) : A.fmt === 'sprint' ? ['pb', 'I', 'II'] : ['pb', 'I', 'IA', 'IB', 'II', 'IIA', 'IIB'].concat(A.fmt === 'intro' ? ['intro'] : []);
  const miss = req.filter(k => !(A.v[k] || '').trim()), er = document.getElementById('aterr');
  if (miss.length) { if (er) er.textContent = 'Il manque encore : ' + miss.map(k => AFLDN[k]).join(', ') + '.'; return; }
  if (A.run) { A.acc += Date.now() - A.t0; A.run = false; }
  const sec = Math.round(A.acc / 1000), extra = Math.max(0, Math.min(sec, AFMT[A.fmt].m * 90) - (A.tick || 0));
  if (extra) addSec(extra, A.s);
  const score = A.grid.filter(Boolean).length / PLAN_GRID.length;
  if (A.fmt !== 'analyse') P.prod.push({ id: uid('p'), item: 'atelier', type: 'plan', s: A.s, at: Date.now(), day: KEY(), sec, score: Math.round(score * 100) / 100, parts: { grille: score }, txt: Object.assign({ sujet: A.suj, format: A.fmt }, A.v), u: Date.now() });
  if (A.fmt !== 'analyse') { const d = day(); d.prod = d.prod || {}; d.prod[A.s + ':plan'] = (d.prod[A.s + ':plan'] || 0) + 1; }
  Object.assign(A, { stage: 'sent', sentAt: Date.now(), sec, u: Date.now() });
  saveP(); syncSoon();
  const txt = atPrompt(A);
  render();
  await copyText(txt, 'Copié : colle-le dans une conversation du projet L3.');
}
function atClockTxt(A) { return fmtClock(atEl(A) / 1000); }
function atelierView() {
  const s = SUBJ || 'cs', A = P.atelier && P.atelier.s === s && P.atelier.stage !== 'done' ? P.atelier : null, B = bankOf(s);
  let h = `<button class="btn quiet" data-act="subject" data-s="${esc(s)}">← ${esc(subj(s).nom)}</button><div class="top"><h1>Atelier dissertation</h1></div>`;
  if (A && A.stage === 'write') {
    const F = AFMT[A.fmt], v = k => esc(A.v[k] || '');
    h += `<div class="card"><div class="small mut">${esc(F.l)} · objectif ${fmtMin(F.m * 60)}</div><div class="q" style="margin:6px 0 10px">« ${esc(A.suj)} »</div>
      <div class="row sb"><b id="atclock" class="atclock ${atEl(A) > F.m * 60000 ? 'warn2' : ''}">${atClockTxt(A)}</b><span class="row" style="gap:8px">${A.dropAsk ? `<button class="btn quiet" data-act="atdropok">Confirmer l'abandon</button><button class="btn quiet" data-act="atdropno">Garder</button>` : `<button class="btn quiet" data-act="atpause">${A.run ? 'Pause' : 'Reprendre'}</button><button class="btn quiet" data-act="atdrop">Abandonner</button>`}</span></div></div>`;
    const ti = (k, l, ind) => `<div class="fld" style="${ind ? 'padding-left:16px' : ''}"><label class="lab" for="af-${k}">${l}</label><input id="af-${k}" class="field" data-afld="${k}" value="${v(k)}"></div>`;
    const ta = (k, l, rows, ind, ph) => `<div class="fld" style="${ind ? 'padding-left:16px' : ''}"><label class="lab" for="af-${k}">${l}</label><textarea id="af-${k}" class="field" rows="${rows}" data-afld="${k}" placeholder="${esc(ph || '')}">${v(k)}</textarea></div>`;
    if (A.fmt === 'copie') {
      h += `<div class="row" style="gap:8px;margin:4px 0 8px"><button class="btn ${A.paper ? 'ghost' : ''}" data-act="atpaper" data-v="0">Je tape ma copie</button><button class="btn ${A.paper ? '' : 'ghost'}" data-act="atpaper" data-v="1">J'écris sur papier</button></div>`;
      h += A.paper ? `<p class="small">Écris sur ta copie, chrono lancé. À la fin : « Envoyer à Claude », colle le texte dans une conversation du projet L3 avec les photos de ta copie, puis reviens coller la correction ici.</p>` : ta('copie', 'Ta copie', 18, false, 'Introduction, puis I, A, B, II, A, B, avec chapeaux et transitions');
    } else if (A.fmt === 'analyse') {
      h += ti('def', 'Définition : le terme du sujet') + ti('mot', 'Mot-clé : ce que le sujet demande') + ti('spec', 'Spécificité : ce qui distingue ce sujet des voisins') + ti('delim', 'Délimitation : ce que tu écartes, et pourquoi') + ta('pb', 'Problématique', 3, false, 'Une seule question, qui appelle une démonstration');
    } else {
      if (A.fmt === 'intro') h += ta('intro', 'Introduction : accroche, définitions, délimitation, contexte, intérêt, problématique, annonce du I et du II', 10);
      h += ta('pb', 'Problématique', 3, false, 'Une seule question, qui appelle une démonstration');
      ['I', 'II'].forEach(P0 => {
        h += ti(P0, P0 + '. Titre');
        if (A.fmt !== 'sprint') ['A', 'B'].forEach(S0 => { h += ti(P0 + S0, S0 + '. Titre', true) + ta(P0 + S0 + 'c', artMot(A.s, 'fond'), 3, true); });
      });
    }
    h += `${A.fmt === 'analyse' ? '' : `<h3 style="margin-top:14px">Avant d'envoyer, vérifie</h3>${PLAN_GRID.map((g, i) => `<label class="chk"><input type="checkbox" data-agrid="${i}" ${A.grid[i] ? 'checked' : ''}><span class="small">${esc(g)}</span></label>`).join('')}`}
      <button class="btn big wide" style="margin-top:12px" data-act="atsend">Envoyer à Claude</button><p id="aterr" class="small" style="color:var(--ko);margin:6px 0 0"></p>
      <p class="tiny soft">Le bouton copie ta copie et arrête le chrono. Ton brouillon reste sur cet appareil, même si tu fermes l'appli.</p>`;
    return h;
  }
  if (A && A.stage === 'sent') {
    const x = A.bank ? B.find(y => y.s === A.suj) : null;
    h += `<div class="card"><div class="small mut">Envoyée à ${new Date(A.sentAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ${esc(AFMT[A.fmt].l)} · ${fmtMin(A.sec)}</div><div class="q" style="margin:6px 0 10px">« ${esc(A.suj)} »</div>
      <p class="small" style="margin:0 0 10px">Colle le texte copié dans une conversation du projet L3 sur Claude${A.paper ? ', avec les photos de ta copie' : ''}. Claude finit sa correction par une ligne « RV-CORR … » : colle-la ci-dessous.</p>
      <div class="row" style="gap:8px"><button class="btn ghost" data-act="atcopy">Copier à nouveau</button></div>
      <details style="margin-top:8px"><summary class="small">Voir le texte copié</summary><textarea class="field" rows="8" readonly style="margin-top:6px">${esc(atPrompt(A))}</textarea></details></div>`;
    if (x) h += `<details class="card tcard"><summary><b class="small">Tension attendue</b> <span class="small mut">à regarder après avoir écrit</span></summary><p class="small" style="margin:8px 0 0"><b>Tension :</b> ${esc(x.t)}</p><p class="small" style="margin:4px 0 0"><b>Problématique possible :</b> ${esc(x.pb)}</p><p class="tiny soft" style="margin:4px 0 0">${esc(x.src)} · ${x.chs.map(c => esc(chLabel(s, c).split(' · ')[0])).join(', ')}</p></details>`;
    h += `<div class="card"><h3 style="margin-top:0">Coller la correction de Claude</h3><textarea id="atcorr" class="field" rows="4" placeholder="Colle toute la réponse de Claude, ou seulement sa dernière ligne : RV-CORR ${esc(s)} ${esc(A.fmt)} …"></textarea><p id="aterr" class="small" style="color:var(--ko);margin:6px 0 0"></p>
      <button class="btn wide" style="margin-top:8px" data-act="atcorr">Enregistrer la note</button></div>
      <button class="btn quiet" data-act="atnew">Nouveau sujet (tu colleras la correction plus tard depuis l'accueil)</button>`;
    return h;
  }
  const f0 = atF();
  h += `<div class="card"><h3 style="margin-top:0">Format</h3><div class="grid2">${Object.keys(AFMT).map(k => `<button class="item" data-act="atfmt" data-f="${k}" aria-pressed="${k === f0}"><b>${esc(AFMT[k].l)} · ${fmtMin(AFMT[k].m * 60)}</b><span class="small mut">${esc(AFMT[k].d)}</span></button>`).join('')}</div>`;
  if (B.length) {
    const chs = subj(s).chapters.filter(c => B.some(x => x.chs.includes(c.id)));
    h += `<h3>Leçons à tirer <span class="small mut">(aucune choisie = toutes)</span></h3><div class="chips">${chs.map(c => `<button data-act="atles" data-ch="${esc(c.id)}" aria-pressed="${ATL.has(c.id)}">${esc(c.code || c.t)}</button>`).join('')}</div>
      ${s === 'cs' ? `<h3>Tirage <span class="small mut">(colle : 70 % délivrance et garanties, leçons 7 à 10 ; 30 % le reste)</span></h3><div class="chips"><button data-act="atmix" data-v="1" aria-pressed="${atMixOn()}">Tirage colle 70/30</button><button data-act="atmix" data-v="0" aria-pressed="${!atMixOn()}">Toute la banque</button></div>` : ''}
      <button class="btn big wide" style="margin-top:12px" data-act="atdraw">Tirer un sujet et lancer le chrono</button>`;
  }
  h += `<label class="lab" for="atown" style="margin-top:12px">Ou ton propre sujet (TD, annales)</label><div class="row" style="flex-wrap:nowrap;gap:8px"><input id="atown" class="field" placeholder="La vente, contrat consensuel ?"><button class="btn ghost" data-act="atown">Lancer</button></div></div>`;
  const ns = P.notes.filter(n => n.kind === 'claude' && n.s === s).sort((a, b) => (b.at || 0) - (a.at || 0));
  if (ns.length) {
    const tally = {}; ns.forEach(n => (n.prio || []).forEach(k => { tally[k] = (tally[k] || 0) + 1; }));
    const tk = Object.keys(tally).sort((a, b) => tally[b] - tally[a]);
    h += `<h2>Tes corrections</h2><div class="card">${ns.slice(0, 8).map(n => `<div class="row sb small" style="padding:6px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap;align-items:flex-start;gap:10px"><span>${esc(n.day ? n.day.slice(8, 10) + '/' + n.day.slice(5, 7) : '')} · ${esc(CFMTL[n.fmt] || '')}${n.suj ? ' · « ' + esc(n.suj) + ' »' : ''}${(n.prio || []).length ? `<br><span class="tiny soft">${n.prio.map(k => esc(PRIO[k])).join(' · ')}</span>` : ''}</span><b>${fr(n.note)}/20</b></div>`).join('')}
      ${tk.length ? `<p class="small" style="margin:10px 0 0">Ce que je relève le plus : ${tk.slice(0, 3).map(k => `<b>${esc(PRIO[k])}</b> (${tally[k]})`).join(', ')}.</p>` : ''}</div>`;
  }
  h += `<button class="btn quiet" data-act="corrpaste">Coller une correction faite ailleurs</button>${ME.atelier ? `<p class="small" style="margin-top:10px">Pour une correction sans copier-coller : <a href="${ATELIER_URL}" target="_blank" rel="noopener">l'atelier dans Claude</a> corrige ta copie dans la page et garde tes notes.</p>` : ''}`;
  return h;
}
function subjectView() {
  const s = SUBJ, sj = subj(s), t = T(), ctx = ctxNow(), ex = P.exams[s], xd = E.examDay(ex);
  const m = E.mastery(ctx, s, null, xd != null ? Math.max(t, xd) : t);
  let h = `<button class="btn quiet" data-tab="subjects">← Matières</button><div class="top"><h1>${esc(sj.nom)}</h1></div>`;
  h += `<div class="card"><div class="row sb"><h3 style="margin:0">${ex && ex.label ? esc(ex.label) : 'Examen'}</h3><button class="btn ghost" data-act="exedit">Modifier</button></div>`;
  if (ex && ex.date) {
    h += `<p class="small mut" style="margin:6px 0 0">${cap(E.fmtDay(xd, { weekday: 'long', month: 'long' }))} · ${xd >= t ? (xd === t ? "aujourd'hui" : 'dans ' + pl(xd - t, 'jour')) : 'passé'} · ${FMTN[ex.format] || ex.format || ''}${ex.duree ? ' · ' + fmtMin(ex.duree * 60) : ''}${ex.debut && E.dayOf(ex.debut) > t ? ' · en pause jusqu\'au ' + E.fmtDay(E.dayOf(ex.debut), { weekday: undefined }) : ''}${+ex.minutes > 0 ? ' · ' + ex.minutes + ' min par jour' : ''}</p>`;
    const n10 = E.needed(ex, 10), n12 = E.needed(ex, 12);
    if (n10) h += `<p class="small" style="margin:8px 0 0">Note à obtenir pour 10 de moyenne : <b>${fr(n10.need)}</b> · pour 12 : <b>${fr(n12.need)}</b>${n10.hyp ? ' <span class="mut">(avec une hypothèse pour la note inconnue)</span>' : ''}</p>`;
    const es = E.estimate(ctx, s); if (es && !es.none) { const u1 = E.ueAvg(ex, es.lo), u2 = E.ueAvg(ex, es.hi); h += `<p class="small" style="margin:6px 0 0">Estimation actuelle : <b>${fr(es.lo)} à ${fr(es.hi)}</b>${u1 && u2 ? ` · moyenne de l'UE : <b>${fr(u1.avg)} à ${fr(u2.avg)}</b>` : ''} <span class="mut">(détail dans Progrès)</span></p>`; }
    h += `<button class="btn quiet" style="margin-top:6px" data-act="corrpaste">Coller une correction de Claude</button>`;
  } else h += `<p class="small mut" style="margin:6px 0 0">Pas de date d'examen : ajoute-la pour que le programme du jour en tienne compte.</p>`;
  { const g = groupOf(s), pa = partners(s); if (g && pa.length) h += `<p class="tiny soft" style="margin:6px 0 0">${g.nom} · une seule épreuve de ${g.duree / 60} h avec ${pa.map(x => esc(subj(x).nom)).join(', ')} : la date réglée ici vaut pour les deux.</p>`; }
  h += `</div>`;
  if (!itemsOf(s).length) h += `<div class="card"><b>Pas encore de questions</b><p class="small mut" style="margin:6px 0 10px">L'examen compte déjà dans ton programme et dans l'estimateur. Importe le pack de cette matière pour réviser : il s'y range tout seul.</p><button class="btn ghost" data-act="add">+ Ajouter un cours</button></div>`;
  h += `<div class="card"><div class="row sb small"><span>Notions vues</span><b>${m.seen} / ${m.tot}</b></div>${bar(m.tot ? m.seen / m.tot * 100 : 0)}<div class="row sb small" style="margin-top:8px"><span>Maîtrise prévue ${xd != null ? 'le jour de l\'examen' : 'aujourd\'hui'}</span><b>${pct(m.r)} %</b></div>${bar(m.r * 100, 'ok')}
    <div class="grid2" style="margin-top:12px"><button class="btn" data-act="subjround" ${itemsOf(s, i => E.MEMORY[i.type]).length ? '' : 'disabled'}>Réviser la matière</button>${qcmOnly(s) ? `<button class="btn ghost" data-act="qcmbask" data-s="${esc(s)}" ${qcmPool(s).length >= 10 ? '' : 'disabled'}>QCM blanc chronométré</button>` : `<button class="btn ghost" data-act="subjwrite" ${itemsOf(s, i => i.type === 'notion' && i.kw && E.specGroups(i.kw).length).length ? '' : 'disabled'}>Écrire des réponses</button>`}</div>${(C.seed.tensions || {})[s] ? `<button class="btn ghost wide" style="margin-top:8px" data-act="tensions" data-s="${esc(s)}">Tensions de la matière</button>` : ''}${(P.exams[s] || {}).format === 'dissertation' ? `<button class="btn ghost wide" style="margin-top:8px" data-act="atelier" data-s="${esc(s)}">Atelier dissertation</button>` : ''}</div>`;
  h += `<button class="btn ghost wide" style="margin-top:10px" data-act="jr-setup" data-force="1" data-s="${esc(s)}">Journée type pour cette matière</button>`;
  const types = PRODS.filter(k => itemsOf(s, i => i.type === k).length);
  const nB = blanksOf(s).length;
  if (types.length || nB) {
    h += `<h2>Méthode et production</h2><div class="grid2">${types.map(k => { const its = itemsOf(s, i => i.type === k), done = its.filter(i => P.cards[i.id] && P.cards[i.id].n).length; return `<button class="item" data-act="prodstart" data-k="${k}"><b>${PRODN[k]}</b><span class="small mut">${done}/${its.length} faits</span></button>`; }).join('')}${nB ? `<button class="item" data-act="blanks"><b>Examens blancs</b><span class="small mut">${pl(nB, 'sujet')} · ${P.blanks.filter(b => b.s === s && b.done).length} fait(s)</span></button>` : ''}</div>`;
  }
  const sets = {}; itemsOf(s, i => i.type === 'classement').forEach(i => { (sets[i.set] = sets[i.set] || []).push(i); });
  if (Object.keys(sets).length) h += `<h2>Défis de classement</h2><div class="grid2">${Object.keys(sets).map(k => `<button class="item" data-act="classe" data-set="${esc(k)}"><b>${esc(k)}</b><span class="small mut">${pl(sets[k].length, 'situation')}</span></button>`).join('')}</div>`;
  h += `<h2>Chapitres</h2><div class="list">`;
  sj.chapters.forEach(c => {
    const mm = E.mastery(ctx, s, c.id, xd != null ? Math.max(t, xd) : t); if (!mm.tot && !itemsOf(s, i => i.ch === c.id).length && !c.noyau) return;
    h += `<button class="item" data-act="chapter" data-ch="${esc(c.id)}"><div class="h"><b>${esc(c.code ? c.code + ' · ' + c.t : c.t)}</b><span class="small mut">${mm.seen}/${mm.tot}</span></div>${bar(mm.r * 100)}</button>`;
  });
  h += `</div>${RVART.section(s)}${RVDEFS.section(s)}`;
  const srcs = SOURCES.filter(x => x.s === s);
  h += `<h2>Sources du cours</h2>${srcs.length ? `<div class="list">${srcs.map(x => `<div class="item" style="cursor:default"><div class="h"><b>${esc(x.name)}</b><span class="small mut">${x.size ? Math.max(1, Math.round(x.size / 1024)) + ' Ko' : ''}</span></div><div class="row"><button class="btn ghost" data-act="srcopen" data-id="${esc(x.id)}">Ouvrir</button><button class="btn quiet" data-act="srcdel" data-id="${esc(x.id)}">Retirer</button></div></div>`).join('')}</div>` : '<p class="small mut">Aucune source : ajoute tes PDF, Word, photos ou notes depuis « Ajouter un cours ».</p>'}`;
  const pk = C.packs[sj.pack];
  h += `<h2>Gestion</h2><div class="card flat"><p class="small mut">${pk ? `Contenu : ${esc(pk.titre)} (${pk.source === 'builtin' ? 'intégré' : 'importé'})` : ''} · ${pl(itemsOf(s).length, 'élément')}</p><div class="row"><button class="btn ghost" data-act="export-subj">Exporter en pack</button><button class="btn ghost" data-act="claudepack">Préparer un pack avec Claude</button>${isFini(s) ? `<button class="btn" data-act="pasfini">Remettre au programme</button>` : `<button class="btn ghost" data-act="fini">Matière finie : l'alléger</button>`}<button class="btn quiet" data-act="archive">Archiver la matière</button></div><p class="tiny soft" style="margin:8px 0 0">${isFini(s) ? 'Matière finie : plus de bloc, d\'objectif ni de notion nouvelle. Tu peux toujours lancer un round ici.' : 'Matière finie : elle sort des blocs, de l\'objectif du jour et des notions nouvelles, mais reste ouverte ici.'}</p>${RVART.gestion(s)}</div>`;
  return h;
}
function chapterView() {
  const s = SUBJ, c = subj(s).chapters.find(x => x.id === CHAP); if (!c) { VIEW = 'subject'; return subjectView(); }
  const its = itemsOf(s, i => i.ch === c.id), mem = its.filter(i => E.MEMORY[i.type]), kw = mem.filter(i => i.kw && E.specGroups(i.kw).length);
  const pr = PRODS.map(k => [k, its.filter(i => i.type === k)]).filter(x => x[1].length);
  let h = `<button class="btn quiet" data-act="subject" data-s="${esc(s)}">← ${esc(subj(s).nom)}</button><div class="top"><h1 style="font-size:21px">${esc((c.code ? c.code + ' · ' : '') + c.t)}</h1></div>`;
  h += `<div class="grid2" style="margin-bottom:14px"><button class="btn" data-act="chround" ${mem.length ? '' : 'disabled'}>Réviser le chapitre</button>${qcmOnly(s) ? '' : `<button class="btn ghost" data-act="chwrite" ${kw.length ? '' : 'disabled'}>Écrire (${kw.length})</button>`}<button class="btn ghost" data-act="chtest" ${mem.length >= 8 ? '' : 'disabled'}>Test chrono · 20 questions en 10 min</button>${qcmOnly(s) ? (n2 => `<button class="btn ghost" data-act="qcmbask" data-s="${esc(s)}" data-ch="${esc(c.id)}" ${n2 >= 10 ? '' : 'disabled'}>QCM blanc · ${pl(n2, 'question')} · ${fmtMin(qcmbLimit(n2))}</button>`)(qcmbChN(s, c.id)) : ''}${pr.map(([k, l]) => `<button class="btn ghost" data-act="chprod" data-k="${k}">${PRODN[k]} (${l.length})</button>`).join('')}</div>`;
  if (c.noyau) h += `<div class="card"><h3>Le noyau</h3><div class="core">${c.noyau}</div></div>`;
  if (c.tableau) h += `<div class="card"><h3>Tableau</h3><div class="core">${c.tableau}</div></div>`;
  if (c.pieges) h += `<div class="card"><h3>Pièges</h3><div class="core">${c.pieges}</div></div>`;
  if (!c.noyau && !c.pieges) h += `<p class="small mut">Pas de noyau pour ce chapitre.</p>`;
  return h;
}

/* ---------- Examens blancs ---------- */
function blanksView() {
  const s = SUBJ, its = blanksOf(s), t = T();
  let h = `<button class="btn quiet" data-act="subject" data-s="${esc(s)}">← ${esc(subj(s).nom)}</button><div class="top"><h1>Examens blancs</h1></div><p class="small mut">Le sujet reste caché jusqu'au départ du chrono. Écris sur papier, comme le jour J, puis envoie les photos à Claude pour la note.</p><div class="list">`;
  its.forEach((it, k) => {
    if (it.grp && !(k && its[k - 1].grp)) h += `</div><h2>Épreuve commune · ${esc(groupOf(s).nom)}</h2><p class="small mut">Les deux sujets d'un coup, en ${fmtMin(it.duree * 60)}, comme le jour J.</p><div class="list">`;
    const done = P.blanks.filter(b => b.item === it.id && b.done), sc = (P.sched || []).filter(x => x.item === it.id && E.dayOf(x.day) >= t);
    const note = P.notes.find(n => n.blank && done.some(b => b.id === n.blank) && (!it.grp || n.s === s));
    h += `<div class="item" style="cursor:default"><div class="h"><b>${esc(it.titre)}</b><span class="small mut">${FMTN[it.format] || ''} · ${fmtMin(it.duree * 60)}</span></div><span class="small mut">${done.length ? 'Fait le ' + done.map(b => E.fmtDay(E.dayOf(b.day), { weekday: undefined })).join(', ') + (note ? ` · note ${fr(note.note)}/20` : ' · note à saisir dans Progrès') : 'Pas encore fait'}${sc.length ? ' · prévu le ' + E.fmtDay(E.dayOf(sc[0].day), { weekday: 'long' }) : ''}</span><div class="row" style="margin-top:6px"><button class="btn" data-act="blankask" data-id="${esc(it.id)}">Commencer</button><button class="btn ghost" data-act="blanksched" data-id="${esc(it.id)}">Prévoir une date</button>${done.length && it.corrige ? `<button class="btn quiet" data-act="corrige" data-id="${esc(it.id)}">Voir le corrigé</button>` : ''}</div></div>`;
  });
  return h + `</div>`;
}
function startBlank(id) {
  const it = C.byId[id]; if (!it) return;
  BL = { id: uid('b'), item: id, s: it.s, day: KEY(), sec: 0, paused: false, done: false, grid: [], u: Date.now(), lt: Date.now() };
  P.blanks.push(BL); P.curBlank = BL.id; saveNow(); SHEET = null; VIEW = 'blank'; startTick(); render();
}
function paintBlank() {
  const it = C.byId[BL.item], tot = it.duree * 60, left = tot - BL.sec;
  if (BL.stage === 'grid' || BL.stage === 'after') return paintBlankEnd(it);
  let acc = 0; const ph = (it.etapes || []).map(e => { const a = acc; acc += e.min * 60; return { t: e.t, a, b: acc }; });
  APP.innerHTML = `<div class="run"><div class="rhead"><div class="l1"><button class="btn quiet" data-act="blankquit" aria-label="Quitter">✕</button><span class="cnt">${esc(court(it.s))} · examen blanc</span><span class="clk ${left < 900 ? 'warn2' : ''}" id="clk">${fmtClock(left)}</span></div><div class="l2"><span>${esc(it.titre)}</span><span>${BL.paused ? 'En pause' : 'Temps restant'}</span></div></div>
  <div class="rbody">${ph.length ? `<div class="card flat"><div class="col">${ph.map(p => `<div class="phase ${BL.sec >= p.b ? 'done' : BL.sec >= p.a ? 'on' : ''}"><span>${esc(p.t)}</span><span>${fmtMin(p.b - p.a)}</span></div>`).join('')}</div></div>` : ''}
  ${it.consignes ? `<p class="small mut">${esc(it.consignes)}</p>` : ''}<div class="card"><div class="sujet">${esc(it.sujet)}</div></div></div></div>
  <div class="rfoot"><div class="in"><button class="btn ghost" data-act="${BL.paused ? 'blankresume' : 'blankpause'}">${BL.paused ? 'Reprendre' : 'Pause'}</button><button class="btn" data-act="blankdone">J'ai fini</button></div></div>${sheetHtml()}`;
}
function paintBlankEnd(it) {
  const g = blankGrid(it);
  let body;
  if (BL.stage === 'grid') body = `<h2 style="margin-top:4px">Ta grille, avant la correction</h2><p class="small mut">Coche ce que tu as vraiment fait. Sois dur : c'est ce qui rend la grille utile.</p>${g.map((x, i) => `<label class="chk"><input type="checkbox" data-grid="${i}" ${BL.grid[i] ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}`;
  else body = `<h2 style="margin-top:4px">Examen blanc enregistré</h2><p>Durée : <b>${fmtMin(BL.sec)}</b> · grille : <b>${BL.grid.filter(Boolean).length}/${g.length}</b></p><div class="card"><h3>Faire noter ta copie</h3><p class="small mut">Prends tes pages en photo, puis envoie-les à Claude avec la demande ci-dessous (elle contient le sujet). Saisis ensuite la note dans Progrès : elle sert à l'estimation.</p><div class="row"><a class="btn" href="${esc(claudeUrl(blankPrompt(it)))}" target="_blank" rel="noopener" data-act="copyblank">Ouvrir Claude</a><button class="btn ghost" data-act="copyblank">Copier la demande</button></div></div><div class="card"><h3>${it.grp ? 'Tes notes' : 'Ta note'}</h3>${it.grp ? it.parts.map((pid, j) => `<div class="row" style="margin-top:6px"><span class="small" style="flex:1">Partie ${j + 1} · ${esc(subj(C.byId[pid] ? C.byId[pid].s : '').nom)}</span><input id="bnote${j}" class="field" style="max-width:110px" inputmode="decimal" placeholder="/20"></div>`).join('') + '<button class="btn ghost" style="margin-top:8px" data-act="blanknote">Enregistrer</button>' : '<div class="row"><input id="bnote" class="field" style="max-width:120px" inputmode="decimal" placeholder="/20"><button class="btn ghost" data-act="blanknote">Enregistrer</button></div>'}</div>${it.corrige ? `<details class="card"><summary>Voir les éléments de corrigé</summary><div class="core" style="margin-top:8px">${clean(it.corrige)}</div></details>` : ''}`;
  APP.innerHTML = `<div class="run"><div class="rhead"><div class="l1"><span class="cnt">${esc(it.titre)}</span><span class="clk">${fmtClock(BL.sec)}</span></div></div><div class="rbody">${body}</div></div><div class="rfoot"><div class="in">${BL.stage === 'grid' ? `<button class="btn" data-act="blankgrid">Enregistrer</button>` : `<button class="btn" data-act="blankexit">Terminer</button>`}</div></div>${sheetHtml()}`;
}
function blankPrompt(it) {
  return `Corrige ma copie d'examen blanc (${subj(it.s).nom}, ${FMTN[it.format] || it.format}, ${fmtMin(it.duree * 60)}). Je t'envoie les photos de mes pages.\n\nSujet :\n${String(it.sujet).replace(/<[^>]+>/g, '')}\n\nTemps réellement mis : ${fmtMin(BL ? BL.sec : 0)}.\n\nConsigne : corrige comme un correcteur de la faculté. Donne une note sur 20, puis trois priorités au maximum, le fond avant la forme. Vérifie chaque règle citée (conditions complètes, exception). Langage simple, sans métaphore.${it.grp ? artMsgs(it.parts.map(p => (C.byId[p] || {}).s).filter(Boolean)) : artMsg(it.s)}`;
}

/* ---------- Ajouter un cours ---------- */
function addView() {
  const ss = subjectsSorted();
  let h = `<button class="btn quiet" data-tab="subjects">← Matières</button><div class="top"><h1>Ajouter un cours</h1></div>`;
  if (IMP) {
    const r = IMP.rep, byT = {}; r.items.forEach(i => { byT[i.type] = (byT[i.type] || 0) + 1; });
    const replaced = USERPACKS.some(p => p.id === r.pack.id);
    h += `<div class="card"><h3>${esc(r.pack.titre)}</h3><p class="small mut">Pack « ${esc(r.pack.id)} » · version ${r.pack.version}${replaced ? ' · remplace la version déjà importée (ta progression est gardée)' : ''}</p>
      <p class="small">${r.subjects.map(x => esc(x.nom) + ' (' + pl(x.chapters.length, 'chapitre') + ')').join(', ') || 'Aucune matière déclarée'}</p>
      <p class="small">${Object.keys(byT).map(k => (NOMSTYPE[k] ? `${byT[k]} ${NOMSTYPE[k][byT[k] > 1 ? 1 : 0]}` : pl(byT[k], k))).join(' · ') || 'Aucun élément'}</p>
      ${r.errors.length ? `<div class="warn"><b>${pl(r.errors.length, 'erreur')} : import impossible.</b><br>${r.errors.slice(0, 8).map(esc).join('<br>')}${r.errors.length > 8 ? '<br>…' : ''}</div>` : ''}
      ${r.warnings.length ? `<div class="note">${pl(r.warnings.length, 'avertissement')} :<br>${r.warnings.slice(0, 6).map(esc).join('<br>')}</div>` : ''}
      <div class="row"><button class="btn" data-act="impok" ${r.errors.length ? 'disabled' : ''}>Importer</button><button class="btn ghost" data-act="impcancel">Annuler</button></div></div>`;
    return h;
  }
  h += `<div class="card"><h3>1. Importer un pack de questions</h3><p class="small mut">Un pack est un fichier .json préparé avec Claude, au format décrit dans « Format des packs ». Tes réponses restent liées à chaque question : réimporter une version corrigée garde ta progression.</p>
    <label class="btn ghost" style="margin-bottom:8px">Choisir un fichier .json<input type="file" accept=".json,application/json,text/plain" data-act="impfile" class="sr"></label>
    <textarea id="imptxt" class="field" placeholder="… ou colle ici le contenu du pack"></textarea><button class="btn ghost" style="margin-top:8px" data-act="imppaste">Vérifier le pack collé</button></div>`;
  h += `<div class="card"><h3>2. Ranger une source (PDF, Word, photos, texte)</h3><p class="small mut">La source reste sur cet appareil, consultable depuis la matière. Pour en tirer des questions, envoie-la à Claude avec « Préparer un pack avec Claude », puis importe le pack.</p>
    <label class="lab" for="srcs">Matière</label><select id="srcs" class="field">${ss.map(x => `<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('')}<option value="__new">+ Nouvelle matière…</option></select>
    <input id="srcnew" class="field hide" style="margin-top:8px" placeholder="Nom de la nouvelle matière">
    <label class="btn ghost" style="margin-top:10px">Choisir des fichiers<input type="file" multiple accept="application/pdf,image/*,.doc,.docx,.txt,.md,text/plain" data-act="srcfile" class="sr"></label>
    <textarea id="srctxt" class="field" style="margin-top:8px" placeholder="… ou colle du texte (notes, plan du cours)"></textarea><input id="srcname" class="field" style="margin-top:8px" placeholder="Titre de ce texte (facultatif)"><button class="btn ghost" style="margin-top:8px" data-act="srctext">Ranger le texte</button></div>`;
  h += `<div class="card"><h3>3. Créer une matière vide</h3><label class="lab" for="nsnom">Nom</label><input id="nsnom" class="field" placeholder="Ex. : Droit des sûretés"><div class="grid2"><div><label class="lab" for="nsdate">Date d'examen <span class="soft">(facultatif)</span></label><input id="nsdate" class="field" type="date"></div><div><label class="lab" for="nsfmt">Épreuve</label><select id="nsfmt" class="field">${Object.keys(FMTN).map(k => `<option value="${k}">${FMTN[k]}</option>`).join('')}</select></div></div><button class="btn" style="margin-top:12px" data-act="newsubj">Créer la matière</button></div>`;
  h += `<div class="card flat"><h3>Préparer un pack avec Claude</h3><ol class="small mut" style="padding-left:18px;margin:0 0 8px"><li>Appuie sur « Copier la demande et ouvrir Claude ».</li><li>Dans Claude, colle la demande, puis joins ton cours : PDF, Word ou photos des pages.</li><li>Claude te rend un fichier .json. Enregistre-le, ou copie son contenu.</li><li>Reviens ici : « Importer un pack » (étape 1) vérifie le fichier avant de l'ajouter.</li></ol><button class="btn ghost" data-act="claudepack">Copier la demande et ouvrir Claude</button> <a class="btn quiet" href="FORMAT_PACK.md" target="_blank" rel="noopener">Format des packs</a></div>`;
  return h;
}
/* Règle des numéros d'articles, pour un pack préparé avec Claude */
function artPack(sid) {
  const l = Object.keys(C.subjects).filter(s => artR(s) === 'oui').map(s => subj(s).nom), oui = "- Numéros d'articles : ils comptent dans cette matière. Mets la référence exacte dans « source » de chaque notion, et le numéro dans les mots-clés du champ « regle » des squelettes.\n", non = "- Numéros d'articles : ils ne comptent pas dans cette matière. Aucune question sur un numéro, aucun numéro dans les titres ni dans les mots-clés ; la référence reste dans « source ».\n";
  if (sid && artR(sid) === 'oui' && artQcm(sid)) return "- Numéros d'articles : l'examen est un QCM, et des questions partent d'un article. Donne le numéro dans la question et demande ce que l'article prévoit ; mets la référence exacte dans « source ».\n";
  return sid ? (artR(sid) === 'oui' ? oui : non) : `- Numéros d'articles : ils ne comptent que dans ces matières : ${l.join(', ') || 'aucune'}. Ailleurs, aucune question sur un numéro et aucun numéro dans les mots-clés ; la référence reste dans « source ».\n`;
}
function packPrompt(sid) {
  const sj = sid ? subj(sid) : null;
  return `Prépare un pack de révision pour mon outil « Révisions », à partir du cours que je joins${sj ? ` (matière : ${sj.nom}, id « ${sj.id} »)` : ''}.\n\nRègles :\n- Format exact : celui du document « Format des packs » (dans le projet L3 : claude/format_pack_outil.md ; en ligne : https://erwantitep79-dev.github.io/revision-L3/FORMAT_PACK.md).\n- Un fichier .json unique, "format": "revision-pack-1".\n- Notions : question, réponse, 3 leurres de même longueur que la bonne réponse, explication avec la référence exacte, vrai/faux, phrase à trou et mots-clés.\n- Exercices de production si l'examen s'y prête : conditions complètes, squelettes de cas pratique, plans express, un examen blanc.\n- Vérifie chaque article et chaque arrêt sur Légifrance ou Judilibre ; signale tout ce que tu n'as pas pu vérifier.\n${ME.articles ? artPack(sid) : ''}- N'invente rien qui ne soit pas dans le cours ou dans les textes.`;
}

/* ---------- Progrès ---------- */
function appSnap() {
  const t = T(), ctx = ctxNow(), tb = E.timeByDay(P), sub = {};
  ['cs', 'soc'].filter(s => C.subjects[s]).forEach(s => {
    const ex = P.exams[s] || {}, xd = E.examDay(ex), dd = xd != null ? Math.max(t, xd) : t, m = E.mastery(ctx, s, null, dd), es = E.estimate(ctx, s), cal = es && es.ev ? es.ev.find(x => x.k === 'calcul') : null;
    const st = E.stepStats(P, s), weak = Object.keys(st).filter(k => st[k].n >= 3).map(k => [k, st[k].sum / st[k].n]).sort((a, b) => a[1] - b[1])[0];
    const g = errorsBySubject().find(x => x.s === s);
    sub[s] = { M: Math.round(m.r * 1000) / 1000, seen: m.seen, tot: m.tot, acq: m.acq, err: g ? g.its.length : 0, weak: weak ? (FIELDG[weak[0]] || weak[0]) : '',
      ch: subj(s).chapters.map(c => { const mm = E.mastery(ctx, s, c.id, dd); return mm.tot ? [c.code || '', c.t, Math.round(mm.r * 100) / 100] : null; }).filter(Boolean),
      brute: cal ? Math.round(cal.v * 10) / 10 : null, wcalc: cal ? Math.round(cal.w * 100) / 100 : null,
      notes: (P.notes || []).filter(n => n.s === s && n.kind !== 'claude' && n.note != null && n.note !== '').map(n => ({ label: n.label, v: +n.note, w: n.w != null ? +n.w : (n.kind === 'blanc' ? 1.5 : (n.memeFormat === false ? 0.5 : 1)) })),
      compo: ex.compo || null };
  });
  const sec7 = [...Array(7)].reduce((a, _, i) => a + (tb[E.keyOf(t - i)] || 0), 0), q7 = [...Array(7)].reduce((a, _, i) => a + (E.dayStats(P, t - i).q || 0), 0);
  const j = JSON.stringify({ v: 1, at: Date.now(), sec7, q7, sub }), u8 = new TextEncoder().encode(j);
  let bin = ''; u8.forEach(b => { bin += String.fromCharCode(b); });
  return 'RV-APP1 ' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/* ---------- Estimateur du semestre 5 (L3 droit privé, livret 2026-2027) : interactif, notes matière par matière ---------- */
const SEMLAB = { cs_colle: 'Colle de contrats spéciaux', soc_colle: 'Colle de sociétés', trav: 'Droit du travail', pc: 'Procédure civile', as: 'Droit des assurances', hdc: 'Histoire du droit des contrats', dlf: 'Droits et libertés fondamentaux', ang: 'Anglais, épreuve écrite', angtd: 'Anglais, TD', pix: 'Numérique / PIX' };
const R1 = x => Math.round(x * 10) / 10;
const semIds = k => (P.notes || []).filter(x => x.kind === 'sem' && x.k === k && !(P.gone || {})[x.id]);
const semGet = k => { const l = semIds(k).sort((a, b) => (b.u || 0) - (a.u || 0))[0]; return l && l.note !== '' && l.note != null ? +l.note : null; };
function semSet(k, v) {
  P.gone = P.gone || {}; semIds(k).forEach(x => { P.gone[x.id] = Date.now(); });
  if (v != null) P.notes.push({ id: 'sem-' + k + '-' + Date.now().toString(36), k, s: 'sem', label: SEMLAB[k] || k, note: v, kind: 'sem', date: KEY(), u: Date.now() });
  saveP(); syncSoon();
}
function semApp(s) { const es = E.estimate(ctxNow(), s); return es && !es.none ? { lo: es.lo, hi: es.hi, hyp: false } : { lo: 8, hi: 12, hyp: true }; }
function estUEs() {
  const line = (key, w, app, o) => { const v = semGet(key), a = app || { lo: 10, hi: 10, hyp: true }; return Object.assign({ key, label: SEMLAB[key], w, app: a, own: v, lo: v != null ? v : a.lo, hi: v != null ? v : a.hi, hyp: v == null && a.hyp }, o || {}); };
  const sumUE = lines => { const W = lines.reduce((a, l) => a + l.w, 0); return { lo: R1(lines.reduce((a, l) => a + l.w * l.lo, 0) / W), hi: R1(lines.reduce((a, l) => a + l.w * l.hi, 0) / W), W }; };
  const ues = [];
  ['cs', 'soc'].forEach((s, i) => {
    const ex = P.exams[s] || {}, c = ex.compo || [];
    const lines = c.length ? c.map((x, j) => x.cible ? line(s + '_colle', +x.coef, semApp(s), { label: 'Colle' }) : { compo: s + ':' + j, label: x.l, w: +x.coef, own: x.note != null && x.note !== '' ? +x.note : null, lo: x.note != null && x.note !== '' ? +x.note : +(x.hyp != null ? x.hyp : 10), hi: x.note != null && x.note !== '' ? +x.note : +(x.hyp != null ? x.hyp : 10), hyp: x.note == null || x.note === '', app: { lo: +(x.hyp != null ? x.hyp : 10), hi: +(x.hyp != null ? x.hyp : 10), hyp: true } }) : [line(s + '_colle', 100, semApp(s), { label: 'Colle' })];
    ues.push({ ue: 'UE' + (i + 1), nom: subj(s).nom, s, lines });
  });
  ues.push({ ue: 'UE3', nom: 'Droit du travail et procédure civile', lines: [line('trav', 50, semApp('trav')), line('pc', 50, semApp('pc'))], note: 'Une épreuve unique de 2 h sur les deux matières : l\'appli compte les deux à égalité.' });
  ues.push({ ue: 'UE4', nom: 'Droit des assurances et histoire du droit des contrats', lines: [line('as', 50, semApp('as')), line('hdc', 50, itemsOf('hdc').length ? semApp('hdc') : null)], note: 'Une épreuve unique de 2 h sur les deux matières : l\'appli compte les deux à égalité.' });
  ues.push({ ue: 'UE5', nom: 'Culture juridique', lines: [line('dlf', 40, semApp('dlf')), line('ang', 20, null), line('angtd', 20, null), line('pix', 20, null)] });
  ues.forEach(u => Object.assign(u, sumUE(u.lines), { hyp: u.lines.some(l => l.hyp) }));
  return ues;
}
function estAdvice(ues, lo, hi) {
  const all = []; ues.forEach(u => u.lines.forEach(l => all.push(Object.assign({ lev: l.w / u.W / ues.length, ue: u.ue }, l))));
  const out = [], mid = x => (x.lo + x.hi) / 2;
  const mdl = (lo + hi) / 2;
  out.push(mdl >= 10 ? `Au milieu de ta fourchette (${fr(R1(mdl))}), tu es au-dessus de 10 : l'enjeu est de protéger les UE les plus fragiles, pas d'en chercher d'autres.` : `Au milieu de ta fourchette (${fr(R1(mdl))}), il te manque ${fr(R1(10 - mdl))} point de moyenne, soit ${fr(R1((10 - mdl) * ues.length))} points à gagner au total sur les ${ues.length} UE.`);
  const cands = all.filter(l => l.own == null && !l.compo && l.lev >= 0.08 && !l.hyp).sort((a, b) => mid(a) - mid(b)).slice(0, 2);
  cands.forEach((cand, k) => out.push(`${k ? 'Ensuite' : 'Priorité'} : <b>${esc(cand.label)}</b> (${cand.ue}), estimée ${cand.lo === cand.hi ? fr(cand.lo) : fr(cand.lo) + ' à ' + fr(cand.hi)}. Un point gagné ici ajoute ${fr(R1(cand.lev * 100) / 100)} point à ta moyenne du semestre.`));
  const miss = all.filter(l => l.hyp && l.own == null); if (miss.length) out.push(`Pas de note ni d'estimation pour : ${miss.map(l => esc(l.label)).join(', ')}. L'appli compte ${miss.some(l => l.app.lo !== l.app.hi) ? '8 à 12' : '10'} par défaut : saisis ta note ou ton objectif pour que la fourchette devienne vraie.`);
  if (hi - lo > 3) out.push('Ta fourchette est large : chaque copie corrigée (atelier) ou examen blanc noté la resserre.');
  return out;
}
function estCard() {
  if (!ME.semestre) return '';
  const ues = estUEs(), lo = R1(ues.reduce((a, u) => a + u.lo, 0) / ues.length), hi = R1(ues.reduce((a, u) => a + u.hi, 0) / ues.length), adv = estAdvice(ues, lo, hi);
  const fld = (attr, v, ph) => `<input class="field" style="width:84px;text-align:center;flex:none" inputmode="decimal" ${attr} value="${v != null ? esc(String(v).replace('.', ',')) : ''}" placeholder="${esc(ph)}" aria-label="Ta note sur 20">`;
  let h = `<h2>Estimateur du semestre 5</h2><div class="card"><p class="small mut" style="margin:0 0 6px">L3 droit privé : 5 UE de même poids. Saisis ta note ou ton objectif matière par matière : elle remplace l'estimation de l'appli. Vide le champ pour revenir à l'appli.</p><div class="est" id="estsem">${fr(lo)} à ${fr(hi)}</div><p class="small" style="margin:2px 0 8px">${hi < 10 ? 'Sous 10 dans tes deux bornes.' : lo >= 10 ? 'Au-dessus de 10 dans tes deux bornes.' : 'Le 10 se joue dans la fourchette.'}</p>`;
  ues.forEach(u => {
    h += `<div style="border-top:1px solid var(--line);padding:10px 0 4px"><div class="row sb"><b>${esc(u.ue)} · ${esc(u.nom)}</b><b>${u.lo === u.hi ? fr(u.lo) : fr(u.lo) + ' à ' + fr(u.hi)}</b></div>${u.note ? `<div class="tiny soft">${esc(u.note)}</div>` : ''}`;
    u.lines.forEach(l => {
      const ph = l.app.lo === l.app.hi ? fr(l.app.lo) : fr(l.app.lo) + ' à ' + fr(l.app.hi);
      h += `<div class="row sb" style="gap:10px;margin-top:6px"><div style="min-width:0;flex:1"><span class="small">${esc(l.label)}</span> <span class="tiny soft">${l.w} %</span><div class="tiny soft">${l.compo ? (l.own != null ? 'note saisie' : 'hypothèse à ' + fr(l.lo)) : l.own != null ? 'ta note · appli : ' + ph : 'appli : ' + ph + (l.hyp ? ' (hypothèse)' : '')}</div></div>${fld(l.compo ? `data-semc="${esc(l.compo)}"` : `data-sem="${esc(l.key)}"`, l.own, ph)}</div>`;
    });
    h += `</div>`;
  });
  h += `<div class="advice" style="margin-top:10px;border-left:3px solid var(--cy,#0e7490);padding:8px 0 8px 12px"><b>Conseil de l'appli</b>${adv.map(x => `<p class="small" style="margin:6px 0 0">${x}</p>`).join('')}</div><p class="tiny soft" style="margin:10px 0 0">Le livret ne donne pas les règles de compensation entre UE : vérifie-les à la scolarité.</p></div>`;
  return h;
}
function progressView() {
  const t = T(), ctx = ctxNow(), tb = E.timeByDay(P);
  const week = [...Array(7)].reduce((a, _, i) => a + (tb[E.keyOf(t - i)] || 0), 0), tot = Object.values(tb).reduce((a, x) => a + x, 0);
  let h = `<div class="top"><h1>Progrès</h1></div><div class="card"><div class="kpis"><div class="kpi"><b>${fmtMin(tb[KEY()] || 0)}</b><span>aujourd'hui</span></div><div class="kpi"><b>${fmtMin(week)}</b><span>7 derniers jours</span></div><div class="kpi"><b>${fmtMin(tot)}</b><span>au total</span></div></div>`;
  const days = [...Array(14)].map((_, i) => t - 13 + i), mx = Math.max(1800, ...days.map(d => tb[E.keyOf(d)] || 0));
  h += `<div class="chart" aria-label="Temps travaillé sur 14 jours">${days.map(d => `<i class="${d === t ? 't' : ''}" style="height:${Math.round((tb[E.keyOf(d)] || 0) / mx * 100)}%" title="${E.fmtDay(d)} : ${fmtMin(tb[E.keyOf(d)] || 0)}"></i>`).join('')}</div><div class="chartl">${days.map(d => `<span>${new Date(d * 864e5).getUTCDate()}</span>`).join('')}</div>
    ${weekCmp(t)}<p class="small mut" style="margin:10px 0 0">Série : ${pl(streak(), 'jour validé', 'jours validés')} d'affilée (${qgoal() ? qgoal() + ' questions et les exercices de méthode du jour' : '10 min au moins'}, ou un examen blanc) · Win streak : ${winN()} (record ${(P.win && P.win.best) || 0}) · record de série en round : ${Object.keys(P.rec.best).map(k => k + ' q. → ' + P.rec.best[k]).join(', ') || '—'} · rounds parfaits : ${P.rec.perfect || 0}</p></div>`;
  subjectsSorted().filter(sj => !isArch(sj.id)).forEach(sj => {
    const s = sj.id, ex = P.exams[s], xd = E.examDay(ex); if (!itemsOf(s).length) return;
    const dd = xd != null ? Math.max(t, xd) : t, m = E.mastery(ctx, s, null, dd), es = E.estimate(ctx, s), ps = E.prodScore(P, s), st = E.stepStats(P, s);
    h += `<h2>${esc(sj.nom)}</h2><div class="card">`;
    if (ex && ex.date) {
      h += `<div class="row sb"><span class="small mut">${ex.label ? esc(ex.label) + ' · ' : ''}${xd >= t ? 'J-' + (xd - t) : 'passé'}</span>${(() => { const n = E.needed(ex, 10); return n ? `<span class="small">Pour 10 de moyenne : <b>${fr(n.need)}</b></span>` : ''; })()}</div>`;
      if (es && !es.none) {
        h += `<div style="margin:8px 0 2px"><span class="small mut">Note estimée</span><div class="est">${fr(es.lo)} à ${fr(es.hi)}</div></div>${estSpark(s)}${(() => { const u1 = E.ueAvg(ex, es.lo), u2 = E.ueAvg(ex, es.hi); return u1 && u2 ? `<p class="small" style="margin:4px 0 6px">Moyenne de l'UE avec cette estimation : <b>${fr(u1.avg)} à ${fr(u2.avg)}</b>${u1.hyp ? ' <span class="mut">(avec une hypothèse pour la note inconnue)</span>' : ''}</p>` : ''; })()}<details><summary>Comment c'est calculé</summary><div class="small" style="margin-top:6px">
          <p>Ce chiffre est un repère, pas une prédiction validée. Il mélange :</p><ul style="padding-left:18px;margin:0 0 6px">
          <li>le fond : ${pct(es.M)} % de ton cours retenu à la date de l'examen (prévision de mémoire)${ex.format === 'qcm' ? '' : ', compté pour 40 %'} ;</li>
          ${ex.format === 'qcm' ? '' : `<li>la méthode : ${es.ps ? pct(es.ps.m) + ' % de réussite sur tes ' + pl(es.ps.n, 'derniers exercices', 'derniers exercices') + ' de production, compté pour 60 %' : 'aucun exercice de production fait : pas de calcul possible'} ;</li>`}
          ${es.ev.filter(x => x.k !== 'calcul').map(x => `<li>${esc(x.label || (x.k === 'blanc' ? 'examen blanc' : 'note'))} : ${fr(x.v)}/20 (poids ${fr(x.w)})</li>`).join('')}</ul>
          <p class="mut">Plus il y a de notes réelles et d'examens blancs notés, plus la fourchette se resserre.</p></div></details>`;
      } else h += `<p class="small mut" style="margin:8px 0 0">Pas encore d'estimation : fais des exercices de production ou saisis une note.</p>`;
    }
    h += `<div class="row sb small" style="margin-top:12px"><span>Maîtrise prévue ${xd != null ? "le jour de l'examen" : "aujourd'hui"}</span><b>${pct(m.r)} %</b></div>${bar(m.r * 100, 'ok')}<p class="tiny soft" style="margin:4px 0 0">${m.seen}/${m.tot} notions vues · ${m.acq} solides (au moins 9 chances sur 10 de t'en souvenir ce jour-là)</p>`;
    h += `<details><summary>Par chapitre</summary><div class="col" style="margin-top:8px">${sj.chapters.map(c => { const mm = E.mastery(ctx, s, c.id, dd); return mm.tot ? `<div><div class="row sb tiny"><span>${esc((c.code ? c.code + ' · ' : '') + c.t)}</span><span>${pct(mm.r)} %</span></div>${bar(mm.r * 100)}</div>` : ''; }).join('')}</div></details>`;
    if (Object.keys(st).length) {
      const order = ['probleme', 'regle', 'conditions', 'exception', 'conclusion', 'forme', 'date', 'grille', 'notions', 'liste', 'calcul', 'blanc'];
      const lab = Object.assign({}, FIELDG, { grille: 'Plan : grille de contrôle', notions: 'Plan : notions attendues', liste: 'Conditions citées', blanc: 'Examen blanc : grille cochée' });
      h += `<h3 style="margin-top:14px">Réussite par étape du raisonnement</h3>${order.filter(k => st[k]).map(k => `<div class="row sb tiny" style="margin-top:6px"><span>${esc(lab[k] || k)}</span><span>${pct(st[k].sum / st[k].n)} % · ${st[k].n} fois</span></div>${bar(st[k].sum / st[k].n * 100)}`).join('')}`;
    }
    if (ps) h += `<p class="small mut" style="margin:10px 0 0">Production : ${pct(ps.m)} % de réussite sur les ${pl(ps.n, 'derniers exercices', 'derniers exercices')}.</p>`;
    const ns = P.notes.filter(n => n.s === s);
    h += `<h3 style="margin-top:14px">Notes</h3>${ns.length ? ns.map(n => `<div class="row sb small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span>${esc(n.label)}${n.kind === 'blanc' ? ' <span class="chip acc">examen blanc</span>' : ''}${n.kind === 'claude' ? ' <span class="chip">Claude</span>' + ((n.prio || []).length ? '<br><span class="tiny soft">' + n.prio.map(k => esc(PRIO[k] || k)).join(' · ') + '</span>' : '') : ''}</span><span><b>${fr(n.note)}/20</b> <button class="btn quiet" style="min-height:30px;padding:2px 8px" data-act="notedel" data-id="${esc(n.id)}" aria-label="Supprimer">✕</button></span></div>`).join('') : '<p class="small mut">Aucune note.</p>'}<button class="btn ghost" style="margin-top:8px" data-act="noteadd" data-s="${esc(s)}">Ajouter une note</button>`;
    h += `</div>`;
  });
  h += RVJUI.profileCard();
  return h;
}

/* ---------- Réglages ---------- */
function settingsView() {
  let h = `<div class="top"><h1>Réglages</h1></div>`;
  h += `<div class="card"><div class="row sb"><div><h3 style="margin:0">Compte ${esc(ME.nom)}</h3><span class="small mut">Ses cours, sa progression et sa synchro sont séparés des autres comptes.</span></div><button class="btn ghost" data-act="comptes">Changer de compte</button></div></div>`;
  h += `<div class="card"><label class="lab" for="sname">Ton nom</label><input id="sname" class="field" value="${esc(name())}" data-set="name">
    <label class="lab" for="sbud">Temps visé par jour dans l'appli <span class="soft">(minutes, facultatif)</span></label><input id="sbud" class="field" inputmode="numeric" value="${esc(P.settings.budget || '')}" placeholder="Ex. : 120" data-set="budget">
    <p class="tiny soft" style="margin-top:6px">Sert à te prévenir quand l'objectif du jour le dépasse.</p>
    <label class="lab" for="sqg">Objectif de questions par jour <span class="soft">(facultatif)</span></label><input id="sqg" class="field" inputmode="numeric" value="${esc(P.settings.qgoal || '')}" placeholder="Vide : le programme du jour décide" data-set="qgoal">
    <p class="tiny soft" style="margin-top:6px">Avec les exercices de méthode du jour, il valide la journée (un examen blanc suffit à lui seul). Il ne limite rien : au-delà, tu continues autant que tu veux.</p>
    <label class="lab" for="sone">Mode une main (iPhone)</label><select id="sone" class="field" data-set="onehand"><option value="">Non</option><option value="1" ${P.settings.onehand ? 'selected' : ''}>Oui : la question se place en bas, près du pouce</option></select>
    <label class="lab" for="sbloc">Blocs par matière</label><select id="sbloc" class="field" data-set="bloc">${[['60', '1 h par matière (conseillé si les examens sont rapprochés)'], ['90', '1 h 30 par matière'], ['120', '2 h par matière'], ['150', '2 h 30 par matière'], ['0', 'Désactivés : l\'appli alterne round par round']].map(([v, l]) => `<option value="${v}" ${String(+P.settings.bloc || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <p class="tiny soft" style="margin:4px 0 0">L'ordre des matières tient compte de leur poids dans la moyenne, de ce que tu ne sais pas encore, des jours restants et du temps déjà donné : toutes passent. Pendant un bloc, « Continuer » ne propose que la matière du bloc ; si tu lances toi-même un round d'une autre matière, le bloc la suit.</p></div>`;
  h += `<div class="card"><h3 style="margin-top:0">Approche des examens</h3><p class="small mut" style="margin:0 0 10px">${P.settings.adapt === false ? 'Désactivée : le programme du jour reste le même jusqu’à la veille.' : 'Activée : à J-3 et J-2, peu de cours nouveau et plus de méthode ; à J-1 et le jour même, plus de cours ni de rappels, seulement la forme de l’épreuve. Ce que tu as appris n’est jamais effacé.'}</p><button class="btn ghost" data-act="jr-adapt">${P.settings.adapt === false ? 'Activer l’adaptation' : 'Désactiver l’adaptation'}</button></div>`;
  h += RVART.reglages(subjectsSorted().filter(x => !isArch(x.id) && !isFini(x.id)));
  if (ME.atelier) h += `<div class="card"><h3 style="margin-top:0">Atelier dans Claude</h3><p class="small mut" style="margin:0 0 10px">Copies corrigées directement par Claude, note et progression au même endroit. Pour y voir aussi ta mémoire du cours, envoie ta progression à l'atelier.</p><div class="grid2"><button class="btn" data-act="atsync">Ouvrir l'atelier avec ma progression</button><button class="btn ghost" data-act="atpull">Récupérer les notes de l'atelier</button></div><p class="small mut" style="margin:8px 0 0">Un geste dans chaque sens : le premier bouton copie ta progression et ouvre l'atelier (colle-la dans le champ de la vue Progrès de l'atelier, elle s'importe seule). Après une correction, copie les notes dans l'atelier, puis appuie sur le second bouton ici.</p><button class="btn quiet" style="margin-top:6px" data-act="corrpaste">Coller des notes à la main</button></div>`;
  h += `<div class="card"><h3>Synchroniser l'iPhone et le PC</h3>${GH() ? `<p class="small">Synchro active sur cet appareil${lastSyncTxt() ? ' · dernière : ' + esc(lastSyncTxt()) : ''}.</p>${syncMsg ? `<p class="err">${esc(syncMsg)}</p>` : ''}<div class="row"><button class="btn ghost" data-act="syncnow">Synchroniser maintenant</button><button class="btn quiet" data-act="syncoff">Désactiver sur cet appareil</button></div>` : `<p class="small mut">Ta progression passe par un fichier secret de ton compte GitHub (un « gist ») qui ne contient que tes chiffres de révision et tes cours importés, chiffrés avec ton code d'accès. Elle se met à jour seule à l'ouverture, à la fin de chaque séance et au retour du réseau ; sans réseau, l'appli marche et rattrape plus tard. À faire une fois sur chaque appareil : crée un jeton limité aux gists (choisis une durée longue, par exemple 90 jours), puis colle-le ici.</p><a class="btn ghost" href="https://github.com/settings/tokens/new?scopes=gist&amp;description=Revisions" target="_blank" rel="noopener">1. Créer le jeton sur GitHub</a><input id="tok" class="field" style="margin-top:8px" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="2. Colle le jeton ici (ghp_…)"><button class="btn" style="margin-top:8px" data-act="syncon">3. Activer la synchro</button>`}</div>`;
  h += `<div class="card"><h3>Sauvegardes de l'appareil</h3><p class="small mut">Une copie par jour, gardée 7 jours sur cet appareil. « Récupérer » fusionne la copie avec ta progression : elle rajoute ce qui manque, elle n'efface rien. Si tu supprimes l'appli de l'iPhone, ces copies partent avec elle : la synchro et l'export restent les vraies protections.</p><button class="btn ghost" data-act="bklist">Voir les sauvegardes</button><div id="bklist" style="margin-top:8px"></div></div><div class="card"><h3>Sauvegarder et passer d'un appareil à l'autre</h3><p class="small mut">Sauvegarde manuelle, et solution de secours si la synchro n'est pas activée : exporte ici, importe sur l'autre appareil. Les deux progressions sont fusionnées : rien ne se perd.</p>
    <div class="row"><button class="btn ghost" data-act="pexport">Exporter (fichier)</button><button class="btn ghost" data-act="pcopy">Copier le code</button></div>
    <label class="btn ghost" style="margin-top:10px">Importer un fichier de progression<input type="file" accept=".json,application/json,text/plain" data-act="pimpfile" class="sr"></label>
    <textarea id="pimp" class="field" style="margin-top:8px" placeholder="… ou colle un code de progression (celui de l'ancienne appli marche aussi)"></textarea><button class="btn ghost" style="margin-top:8px" data-act="pimp">Fusionner ce code</button></div>`;
  { const fs = (P.flags || []).slice().sort((a, b) => b.at - a.at);
    h += `<div class="card"><h3>Questions signalées</h3>${fs.length ? `<p class="small mut">${pl(fs.length, 'question signalée', 'questions signalées')}. Copie la liste, colle-la dans Claude : il vérifie et propose la correction du pack ; réimporte le pack corrigé, ta progression est gardée.</p><div class="col small">${fs.map(f => { const it = C.byId[f.item]; return `<div class="row sb" style="border-bottom:1px solid var(--line);padding:6px 0;gap:8px;flex-wrap:nowrap"><span style="min-width:0"><b>${esc(subj(f.s).court || f.s)}</b> · ${esc(it ? (it.t || it.q || it.x || it.sujet || it.titre) : f.item)}<br><span class="tiny soft">${esc(FLAGW[f.why] || f.why)}${f.txt ? ' · ' + esc(f.txt) : ''}</span></span><button class="btn quiet" style="min-height:30px;padding:2px 8px;flex:none" data-act="flagdel" data-id="${esc(f.id)}" aria-label="Retirer">✕</button></div>`; }).join('')}</div><div class="row" style="margin-top:10px"><button class="btn" data-act="flagcopy">Copier la liste pour Claude</button><button class="btn quiet" data-act="flagclear">Tout effacer</button></div>` : '<p class="small mut">Aucune. Pendant une correction, « Signaler une erreur » met la question ici.</p>'}</div>`; }
  h += `<div class="card"><h3>Packs</h3><div class="col small">${Object.values(C.packs).map(p => `<div class="row sb" style="border-bottom:1px solid var(--line);padding:6px 0"><span>${esc(p.titre)} <span class="soft">· v${p.version} · ${p.source === 'builtin' ? 'intégré' : 'importé'} · ${pl(p.n, 'élément')}</span></span>${p.source === 'user' ? `<button class="btn quiet" style="min-height:32px" data-act="packdel" data-id="${esc(p.id)}">Retirer</button>` : ''}</div>`).join('')}</div><p class="tiny soft" style="margin-top:8px">Retirer un pack enlève ses questions ; ta progression sur ces questions est gardée et revient si tu le réimportes.</p><a class="btn quiet" href="FORMAT_PACK.md" target="_blank" rel="noopener">Format des packs</a></div>`;
  h += `<div class="card"><h3>Appareil</h3><p class="small mut">Version ${VERSION} · appareil ${esc(DEV)}${standalone() ? ' · appli installée' : ''}</p><div class="row"><button class="btn ghost" data-act="lock">Verrouiller</button><button class="btn quiet" data-act="reset1" id="r1">Effacer la progression…</button><button class="btn danger hide" data-act="reset2" id="r2">${GH() ? 'Confirmer : effacer aussi sur les appareils synchronisés' : "Confirmer l'effacement"}</button></div></div>`;
  return h;
}

/* ---------- Feuilles (fenêtres) ---------- */
function sheetHtml() {
  if (!SHEET) return '';
  let b = '';
  if (SHEET.k === 'exedit') {
    const ex = P.exams[SUBJ] || {}, c = ex.compo || [];
    b = `<h3>Examen · ${esc(subj(SUBJ).nom)}</h3><label class="lab" for="exl">Intitulé</label><input id="exl" class="field" value="${esc(ex.label || '')}" placeholder="Ex. : Colle — cas pratique 3 h">
      <div class="grid2"><div><label class="lab" for="exd">Date</label><input id="exd" class="field" type="date" value="${esc(ex.date || '')}"></div><div><label class="lab" for="exf">Épreuve</label><select id="exf" class="field">${Object.keys(FMTN).map(k => `<option value="${k}" ${ex.format === k ? 'selected' : ''}>${FMTN[k]}</option>`).join('')}</select></div>
      <div><label class="lab" for="exdu">Durée (min)</label><input id="exdu" class="field" inputmode="numeric" value="${esc(ex.duree || '')}"></div><div><label class="lab" for="exm">Minutes par jour <span class="soft">(facultatif)</span></label><input id="exm" class="field" inputmode="numeric" value="${esc(ex.minutes || '')}"></div>
      <div><label class="lab" for="exb">En pause jusqu'au <span class="soft">(facultatif)</span></label><input id="exb" class="field" type="date" value="${esc(ex.debut || '')}"></div><div><label class="lab" for="exfo">Tout le fond vu le</label><input id="exfo" class="field" type="date" value="${esc(ex.fond || '')}"></div>
      <div><label class="lab" for="exme">Méthode à partir du</label><input id="exme" class="field" type="date" value="${esc(ex.methode || '')}"></div></div>
      ${c.length ? `<h3 style="margin-top:14px">Composition de la note</h3>${c.map((x, i) => `<div class="row" style="margin-top:6px"><span class="small" style="flex:1">${esc(x.l)} (${x.coef} %)</span>${x.cible ? '<span class="small mut">à calculer</span>' : `<input class="field" style="max-width:90px" inputmode="decimal" data-compo="${i}" value="${esc(x.note == null ? '' : x.note)}" placeholder="${x.hyp != null ? 'hyp. ' + x.hyp : '/20'}">`}</div>`).join('')}` : ''}
      <div class="row" style="margin-top:14px"><button class="btn" data-act="exsave">Enregistrer</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  } else if (SHEET.k === 'corrpaste') {
    b = `<h3>Coller une correction de Claude</h3><p class="small mut">Colle toute la réponse de Claude, ou seulement sa dernière ligne (RV-CORR …). La note entre dans ta note estimée ; une copie entière ou un cas pratique entier compte comme un examen blanc.</p><textarea id="cpaste" class="field" rows="6" placeholder="RV-CORR cs plan 11 pb,titres « Le prix dans la vente »"></textarea><p id="cperr" class="small" style="color:var(--ko);margin:6px 0 0"></p><div class="row" style="margin-top:12px"><button class="btn" data-act="corrsave">Enregistrer</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  } else if (SHEET.k === 'qgoal') {
    const a = goal().q, cur = qgoal(), pre = [100, 150, 200, 250, 300, 400];
    b = `<h3>Objectif de questions par jour</h3><p class="small mut">Avec les exercices de méthode prévus ce jour-là, il valide ta journée (la série de jours) ; un examen blanc la valide à lui seul. Il ne limite rien : une fois atteint, tu continues autant que tu veux. Le programme du jour prévoit ${pl(a, 'question')} : révisions dues et notions nouvelles.</p>
      <div class="row" role="group" aria-label="Objectif">${[0].concat(pre).map(v => `<button class="btn ${v === cur ? '' : 'ghost'}" style="min-height:40px;padding:6px 12px" data-act="qgoalset" data-v="${v}" aria-pressed="${v === cur}">${v ? v : 'Auto · ' + a}</button>`).join('')}</div>
      <label class="lab" for="qgv">Autre nombre</label><input id="qgv" class="field" inputmode="numeric" value="${cur && !pre.includes(cur) ? cur : ''}" placeholder="Ex. : 220">
      <div class="row" style="margin-top:14px"><button class="btn" data-act="qgoalsave">Enregistrer ce nombre</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  } else if (SHEET.k === 'qcmbask') {
    const s2 = SHEET.s, ch2 = SHEET.ch || null, n = qcmPool(s2, ch2).length, lq = lastQcmb(s2, ch2), k2 = Math.min(86, n);
    b = `<h3>${ch2 ? esc(qcmbName(s2, ch2)) : 'QCM blanc · ' + esc(subj(s2).nom)}</h3><p class="small mut">Comme le jour J : une seule réponse par question, aucune correction avant la fin, 1 point par bonne réponse, 0 pour une réponse fausse ou absente. Le chrono tourne à l'heure réelle, même écran verrouillé. À la fin : la note, le détail par chapitre et toute la correction ; la note compte comme un examen blanc.</p>${lq ? `<p class="small">Dernier QCM blanc : <b>${fr(lq.note)}/20</b>, le ${E.fmtDay(E.dayOf(lq.date), { weekday: undefined })}.</p>` : ''}
      <div class="col" style="margin-top:10px">${ch2 ? `<button class="btn" data-act="qcmbgo" data-s="${esc(s2)}" data-ch="${esc(ch2)}" ${k2 < 10 ? 'disabled' : ''}>Commencer · ${pl(k2, 'question')} · ${fmtMin(qcmbLimit(k2))}</button>` : QCMB.map(o => { const k = Math.min(o.n, n); return `<button class="btn ${o.n === 86 ? '' : 'ghost'}" data-act="qcmbgo" data-s="${esc(s2)}" data-n="${o.n}" data-min="${o.min}" ${k < 10 ? 'disabled' : ''}>${o.l} · ${pl(k, 'question')} · ${fmtMin(Math.round(o.min * 60 * k / o.n))}</button>`; }).join('')}<button class="btn quiet" data-act="closesheet">Plus tard</button></div>${ch2 ? `<p class="tiny soft" style="margin-top:8px">${n > 86 ? `86 questions tirées parmi les ${n} du chapitre` : 'Toutes les questions du chapitre, dans le désordre'}, au rythme de l'épreuve (86 en 1 h 30).${k2 < 40 ? ' Moins de 40 questions : la note compte, mais ne valide pas la journée à elle seule.' : ''}</p>` : n < 86 ? `<p class="tiny soft" style="margin-top:8px">${pl(n, 'QCM disponible', 'QCM disponibles')} dans cette matière : le temps est réduit à proportion.</p>` : ''}`;
  } else if (SHEET.k === 'flag') {
    const it = C.byId[SHEET.id];
    b = `<h3>Signaler une erreur</h3><p class="small mut" style="margin:0 0 8px">${esc(it ? (it.q || it.x || it.sujet || it.titre || it.t || it.id) : SHEET.id)}</p>${Object.keys(FLAGW).map((k, i) => `<label class="chk"><input type="radio" name="flagw" value="${k}" ${i ? '' : 'checked'}><span>${esc(FLAGW[k])}</span></label>`).join('')}<label class="lab" for="flagt">Ce qui ne va pas <span class="soft">(facultatif)</span></label><textarea id="flagt" class="field" rows="3" placeholder="Ex. : l'article cité est le 1855, pas le 1853"></textarea><div class="row" style="margin-top:12px"><button class="btn" data-act="flagsave">Signaler</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  } else if (SHEET.k === 'noteadd') {
    b = `<h3>Ajouter une note · ${esc(subj(SHEET.s).nom)}</h3><label class="lab" for="nl">Intitulé</label><input id="nl" class="field" placeholder="Ex. : Examen blanc du 9 décembre"><div class="grid2"><div><label class="lab" for="nn">Note sur 20</label><input id="nn" class="field" inputmode="decimal"></div><div><label class="lab" for="nk">Type</label><select id="nk" class="field"><option value="reelle">Note réelle (même épreuve)</option><option value="reelle2">Note réelle (autre exercice)</option><option value="blanc">Examen blanc noté</option></select></div></div><div class="row" style="margin-top:14px"><button class="btn" data-act="notesave">Enregistrer</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  } else if (SHEET.k === 'blankask') {
    const it = C.byId[SHEET.id];
    b = `<h3>${esc(it.titre)}</h3><p>${FMTN[it.format] || ''} · <b>${fmtMin(it.duree * 60)}</b>, sans support${/cpc|code/i.test(it.consignes || '') ? ' (sauf ce que précise la consigne)' : ''}.</p><p class="small mut">Prépare tes copies. Le sujet s'affiche au départ du chrono. Tu peux mettre en pause, mais le jour J tu ne pourras pas.</p><div class="row" style="margin-top:12px"><button class="btn" data-act="blankgo" data-id="${esc(it.id)}">Démarrer le chrono</button><button class="btn ghost" data-act="closesheet">Plus tard</button></div>`;
  } else if (SHEET.k === 'blanksched') {
    b = `<h3>Prévoir l'examen blanc</h3><label class="lab" for="bsd">Date</label><input id="bsd" class="field" type="date" value="${E.keyOf(T() + 1)}"><div class="row" style="margin-top:14px"><button class="btn" data-act="blankschedok" data-id="${esc(SHEET.id)}">Prévoir</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  } else if (SHEET.k === 'pause') {
    b = `<h3>En pause</h3><p class="small mut">Le chrono et le temps travaillé sont arrêtés. Reprends quand tu veux.</p><div class="row"><button class="btn sc" data-act="closesheet" id="primary">Reprendre <kbd>Entrée</kbd></button><button class="btn ghost" data-act="quit">Quitter le round</button></div>`;
  } else if (SHEET.k === 'prev') {
    const h = R.hist, i = Math.min(SHEET.i, h.length - 1);
    b = `<h3>Question précédente · ${i + 1}/${h.length}</h3><p class="tiny soft" style="margin:0 0 8px">Lecture seule : ta note n'est pas modifiée.</p><div class="prevbox">${entryHtml(h[i])}</div><div class="row" style="margin-top:12px">${i > 0 ? '<button class="btn ghost" data-act="prevback">← Plus avant</button>' : ''}${i < h.length - 1 ? '<button class="btn ghost" data-act="prevfwd">Plus récente →</button>' : ''}<button class="btn" data-act="closesheet">Retour à la question</button></div>`;
  } else if (SHEET.k === 'quit') {
    b = `<h3>Quitter le round ?</h3><p class="small mut">Tes réponses déjà données sont gardées.</p><div class="row"><button class="btn" data-act="closesheet">Continuer le round</button><button class="btn ghost" data-act="quitok">Quitter</button></div>`;
  } else if (SHEET.k === 'blankquit') {
    b = `<h3>Abandonner l'examen blanc ?</h3><p class="small mut">Le chrono s'arrête et l'examen n'est pas compté. Pour une simple pause, utilise « Pause ».</p><div class="row"><button class="btn" data-act="closesheet">Reprendre</button><button class="btn ghost" data-act="blankabandon">Abandonner</button></div>`;
  } else if (SHEET.k === 'corrige') {
    const it = C.byId[SHEET.id]; b = `<h3>Corrigé · ${esc(it.titre)}</h3><div class="core">${clean(it.corrige)}</div><button class="btn" style="margin-top:12px" data-act="closesheet">Fermer</button>`;
  } else if (SHEET.k === 'src') {
    b = `<h3>${esc(SHEET.name)}</h3>${SHEET.html}<div class="row" style="margin-top:12px"><a class="btn ghost" href="${esc(SHEET.url)}" download="${esc(SHEET.name)}" target="_blank" rel="noopener">Ouvrir à part</a><button class="btn" data-act="closesheet">Fermer</button></div>`;
  } else if (SHEET.k === 'dates') {
    b = `<h3>Dates des partiels</h3><p class="small mut">Laisse vide si tu ne sais pas encore : tu pourras y revenir.</p>${subjectsSorted().filter(s => !isArch(s.id) && !isFini(s.id)).map(s => `<label class="lab" for="d-${esc(s.id)}">${esc(s.nom)}</label><input id="d-${esc(s.id)}" class="field" type="date" data-date="${esc(s.id)}" value="${esc((P.exams[s.id] || {}).date || '')}">`).join('')}<div class="row" style="margin-top:14px"><button class="btn" data-act="datesok">Enregistrer</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  } else if (SHEET.k === 'defask') {
    b = RVDEFS.depart(SHEET.s);
  } else if (SHEET.k === 'archive') {
    b = `<h3>Archiver « ${esc(subj(SUBJ).nom)} » ?</h3><p class="small mut">La matière disparaît du programme du jour. Ta progression et ton historique sont gardés ; tu peux la restaurer à tout moment depuis Matières.</p><div class="row"><button class="btn" data-act="archiveok">Archiver</button><button class="btn ghost" data-act="closesheet">Annuler</button></div>`;
  }
  return `<div class="sheet" data-act="closesheet-bg" role="dialog" aria-modal="true"><div class="box">${b}</div></div>`;
}

/* ---------- Rounds ---------- */
/* Matière dont l'examen est un QCM (DLF) : uniquement des QCM, à la demande de PLATINI (14 déc. 2026) */
const qcmOnly = s => ((P.exams[s] || {}).format === 'qcm');
/* Questions signalées pendant les révisions : la liste se copie pour Claude, qui propose la correction du pack */
const FLAGW = { rep: 'La réponse attendue est fausse', amb: 'La question est ambiguë ou mal posée', fau: 'Faute, coquille ou texte coupé', aut: 'Autre' };
const flagged = id => (P.flags || []).some(f => f.item === id);
const flagBtn = id => `<div class="row" style="justify-content:flex-end;margin-top:6px">${flagged(id) ? '<span class="tiny soft">Signalée · liste dans Réglages</span>' : `<button class="btn quiet" style="min-height:30px;padding:2px 10px" data-act="flag" data-id="${esc(id)}">Signaler une erreur</button>`}</div>`;
function flagItemTxt(it) {
  if (!it) return '(question retirée du contenu)';
  if (it.type === 'notion') return `Question : ${it.q}\nRéponse attendue : ${it.a}\nLeurres : ${(it.l || []).join(' | ')}${it.vf ? `\nVrai/faux : « ${it.vf} » → ${it.vfv ? 'vrai' : 'faux'}` : ''}${it.tr ? `\nPhrase à trou : ${it.tr} → ${(it.trA || []).join(' ou ')}` : ''}\nExplication : ${it.e || ''}`;
  if (it.type === 'classement') return `Série : ${it.set}\nÉnoncé : ${it.x}\nCatégories : ${it.cats.join(' | ')}\nBonne catégorie : ${it.cats[it.c]}\nExplication : ${it.e || ''}`;
  if (it.type === 'conditions') return `Question : ${it.q}\nConditions attendues : ${it.conds.map(c => c.t).join(' ; ')}${it.exc ? '\nException : ' + it.exc.t : ''}\nExplication : ${it.e || ''}`;
  if (it.type === 'squelette') return `Faits : ${it.faits}\nQuestion : ${it.q}\nCorrigé : ${it.fields.map(f => f.k + ' : ' + f.a).join(' ; ')}`;
  if (it.type === 'plan') return `Sujet : ${it.sujet}\nProblématique : ${it.ref.pb}\nI. ${it.ref.I} (A. ${it.ref.IA} ; B. ${it.ref.IB})\nII. ${it.ref.II} (A. ${it.ref.IIA} ; B. ${it.ref.IIB})`;
  if (it.type === 'definition') return RVDEFS.texte(it);
  if (it.type === 'calcul') return RVCALC.texte(it);
  return `${it.titre || ''}\n${it.sujet || ''}`;
}
function flagPrompt() {
  const fs = (P.flags || []).slice().sort((a, b) => (a.s || '').localeCompare(b.s || '') || a.at - b.at);
  return `Voici des questions que j'ai signalées dans mon appli de révision (packs au format revision-pack-1). Pour chacune : dis ce qui est faux ou ambigu, en vérifiant sur les textes officiels (Légifrance, Judilibre) et sur mon cours ; propose la version corrigée de l'item en JSON, avec le même id, sans rien inventer ; signale ce que tu n'as pas pu vérifier. Langage simple, sans métaphore.\n\n` +
    fs.map((f, i) => { const it = C.byId[f.item]; return `${i + 1}. ${f.item} · ${subj(f.s).nom}${it && it.ch ? ' · ' + chLabel(f.s, it.ch) : ''}\nMotif : ${FLAGW[f.why] || f.why}${f.txt ? '\nMa remarque : ' + f.txt : ''}\n${flagItemTxt(it)}`; }).join('\n\n');
}
/* QCM blanc : comme le jour J (86 questions en 1 h 30 en janvier 2017), sans correction avant la fin, 1 point ou 0.
   Sur une matière : questions tirées au hasard. Sur un chapitre : toutes ses questions (86 au plus), au rythme de l'épreuve.
   Il ne valide la journée qu'à partir de 40 questions (E.blankDone). */
const QCMB = [{ n: 40, min: 42, l: 'Format court' }, { n: 86, min: 90, l: 'Épreuve complète' }];
const qcmPool = (s, ch) => itemsOf(s, i => i.type === 'notion' && i.l && i.l.length >= 2 && (!ch || i.ch === ch));
const qcmbChN = (s, ch) => Math.min(86, qcmPool(s, ch).length);
const qcmbLimit = n => Math.max(1, Math.round(n * 90 / 86)) * 60;
const qcmbName = (s, ch) => { const c = ch && subj(s).chapters.find(x => x.id === ch); return c ? (/^qcm blanc/i.test(c.t) ? c.t : 'QCM blanc · ' + c.t) : 'QCM blanc'; };
const lastQcmb = (s, ch) => P.notes.filter(x => x.qb && x.s === s && (!ch || x.ch === ch)).sort((a, b) => (b.u || 0) - (a.u || 0))[0] || null;
function fmtFor(it, forced) {
  if (it.type === 'classement') return 'classe';
  if (E.PROD[it.type]) return it.type;
  if (it.type === 'notion' && qcmOnly(it.s)) return 'qcm';
  if (forced) return forced === 'ecrit' && !(it.kw && E.specGroups(it.kw).length) ? 'rappel' : forced;
  /* Un article se choisit la première fois, puis se cite de mémoire, comme à l'épreuve */
  if (it.art) return codeOk(it.s) ? 'code' : !(P.cards[it.id] && P.cards[it.id].n) ? 'qcm' : it.tr ? pick(['trou', 'trou', 'rappel']) : 'rappel';
  const c = P.cards[it.id], L = E.level(c), has = { vf: !!it.vf, tr: !!it.tr, kw: !!(it.kw && E.specGroups(it.kw).length) };
  if (L === 0) return 'qcm';
  if (L === 1) return has.vf && Math.random() < 0.4 ? 'vf' : 'qcm';
  if (L === 2) { const o = ['rappel']; if (has.vf) o.push('vf'); if (has.tr) o.push('trou', 'trou'); if (has.kw) o.push('ecrit'); return pick(o); }
  const o = ['rappel']; if (has.kw) o.push('ecrit', 'ecrit', 'ecrit'); if (has.tr) o.push('trou'); return pick(o);
}
const LASTF = {};
/* Une notion déjà posée aujourd'hui revient dans un autre format (cela rend un bloc de 2 h possible sans bonus) */
function fmtVar(it, forced) {
  let f = fmtFor(it, forced); const c = P.cards[it.id];
  if (f === 'qcm' && it.type === 'notion' && qcmOnly(it.s)) { LASTF[it.id] = f; return f; }
  if (f !== 'code' && !forced && c && c.last === T() && LASTF[it.id] && E.MEMORY[it.type] && it.type !== 'classement' && !E.PROD[it.type]) {
    for (let k = 0; k < 8 && f === LASTF[it.id]; k++) f = fmtFor(it, forced);
    if (f === LASTF[it.id]) f = ['rappel', 'qcm'].find(x => x !== LASTF[it.id]) || f;
  }
  LASTF[it.id] = f; return f;
}
const entry = (it, forced) => { const e = { it, f: fmtVar(it, forced), st: {} }; if (e.f === 'rappel' && it.type === 'notion' && it.a && it.q && Math.random() < 0.3) e.inv = true; return e; };
function newRun(o) { if (!AUTO) blocFollow(o.s, o.kind); R = Object.assign({ auto: AUTO, id: uid('r'), q: [], qi: 0, re: [], reCount: {}, n: 0, N: 0, ok: 0, streak: 0, best: 0, w0: winN(), pos: 0, sec: 0, log: [], cur: null, paused: false, hist: [], blocN: (P.bloc && P.bloc.day === KEY()) ? P.bloc.n : 0 }, o); R.N = R.q.filter(e => e.f !== 'core').length; }
function go() { if (!R.N) { const s0 = R.s || null, ch0 = R.ch || null, k0 = R.kind; R = null; if (k0 !== 'practice') return startPractice(s0, ch0); toast('Aucune question dans l\'appli : ajoute un cours depuis Matières.'); return render(); } VIEW = 'run'; SHEET = null; R.cur = nextEntry(); lastAct = Date.now(); RVARENE.pause(); startTick(); paintRun('top'); }
function nextEntry() {
  const k = R.re.findIndex(x => x.at <= R.pos);
  if (k >= 0) { const x = R.re.splice(k, 1)[0]; return { it: x.it, f: x.f, st: {}, re: true }; }
  if (R.qi < R.q.length) return R.q[R.qi++];
  if (R.re.length) { const x = R.re.shift(); return { it: x.it, f: x.f, st: {}, re: true }; }
  return null;
}
function startReview(ids, label) {
  let its = ids.map(id => C.byId[id]).filter(Boolean);
  const s0 = its.length ? its[0].s : null; its = its.filter(i => i.s === s0); /* garde-fou : jamais deux matières dans un round */
  newRun({ kind: 'review', s: s0, label: label || ('Réviser · ' + (s0 ? court(s0) : '')), q: its.map(it => entry(it)) }); go();
}
const coreNeeded = c => !!(c && c.noyau && !P.coreSeen[c.id] && !C.items.some(i => i.ch === c.id && i.s === c._s && P.cards[i.id] && P.cards[i.id].n));
function startLearn(s, n) {
  const fresh = E.freshOf(ctxNow(), s).slice(0, n), q = [], seen = {};
  fresh.forEach(it => { const c = chapterOf(it); if (c && !seen[c.id] && coreNeeded(c)) { q.push({ core: c, s, f: 'core', st: {} }); seen[c.id] = 1; } q.push(entry(it, 'qcm')); });
  newRun({ kind: 'learn', s, label: 'Apprendre · ' + court(s), q }); go();
}
/* Articles d'une matière où les numéros comptent : ceux du programme, ou dix à la demande */
function startArts(s, ids) {
  const l = ids ? ids.map(i => C.byId[i]).filter(Boolean) : RVART.duJour(C.art.fiches[s] || [], P, T(), true); if (!l.length) return toast('Aucun article à travailler ici.');
  newRun({ kind: 'arts', s, label: (codeOk(s) ? 'Code en main · ' : 'Articles · ') + court(s), q: l.map(it => entry(it)) }); go();
}
function startProd(s, type, n, ch) {
  let its = E.prodPick(ctxNow(), s, type, 99); if (ch) its = its.filter(i => i.ch === ch); its = its.slice(0, n);
  newRun({ kind: 'prod', s, type, label: PRODN[type] + ' · ' + court(s), q: its.map(it => entry(it)) }); go();
}
/* ---------- Entraînement sans fin (jamais « plus de questions ») ----------
   Une seule matière. Ordre : erreurs, notions fragiles à la date d'examen, notions pas encore vues (dans l'ordre du cours), puis le reste.
   Les questions des derniers rounds passent en dernier ; une notion déjà vue aujourd'hui revient dans un autre format. */
let RECENT = [], LASTPRAC = null, ATL = new Set(); const BONUSW = new Set();
/* AUTO : le round en train de démarrer porte sur une matière choisie par l'appli (programme, 5 minutes, point faible, erreurs sans matière).
   Sinon, c'est toi qui l'as choisie : le bloc la suit et le bouton de fin de round la continue. */
let AUTO = false;
const byApp = fn => { AUTO = true; try { return fn(); } finally { AUTO = false; } };
/* ---------- Blocs : une seule matière pendant la durée choisie, puis la suivante ---------- */
const blocMin = () => +P.settings.bloc || 0;
const secOn = s => ((E.dayStats(P, T()).s || {})[s] || {}).sec || 0;
function blocSubjects() {
  return E.activeSubjects(baseCtx()).filter(a => !a.paused && !a.past && !(a.ex && +a.ex.minutes > 0) && itemsOf(a.s).length)
    .sort((a, b) => (a.xd == null ? 9e9 : a.xd) - (b.xd == null ? 9e9 : b.xd)).map(a => a.s);
}
/* Chaque matière garde son bloc non fini jusqu'à la fin de la journée : changer de matière ne le fait jamais repartir de zéro (P.blocMap = { day, m: { matière: { t0, n } } }) */
function blocMap() { const k = KEY(); if (!P.blocMap || P.blocMap.day !== k) P.blocMap = { day: k, m: {} }; return P.blocMap.m; }
function openBloc(s, prevS, n, m, own) {
  const r = blocMap()[s];
  return r && secOn(s) - r.t0 < m * 60 ? { day: KEY(), s, t0: r.t0, n: own ? r.n : n, prev: prevS } : { day: KEY(), s, t0: secOn(s), n, prev: prevS };
}
/* La matière qui suit « s » : la mieux placée (E.blocRank) parmi celles pas encore commencées aujourd'hui,
   sinon celle quittée depuis le plus longtemps. « Changer de matière » fait ainsi le tour de toutes les matières. */
function blocAfter(s, subs) {
  const mp = P.blocMap && P.blocMap.day === KEY() ? P.blocMap.m : {};
  const rank = E.blocRank(baseCtx(), subs).filter(x => x !== s);
  return rank.find(x => !mp[x]) || rank.sort((a, b) => (mp[a].o || 0) - (mp[b].o || 0))[0];
}
function currentBloc() {
  const m = blocMin(); if (!m) return null;
  const subs = blocSubjects(); if (subs.length < 2) return null;
  const k = KEY();
  let b = P.bloc && P.bloc.day === k && subs.includes(P.bloc.s) ? P.bloc : null;
  if (!b) { const s0 = E.blocRank(baseCtx(), subs)[0]; b = P.bloc = { day: k, s: s0, t0: secOn(s0), n: 1 }; saveP(); }
  if (secOn(b.s) - b.t0 >= m * 60) {
    const s1 = blocAfter(b.s, subs);
    delete blocMap()[b.s];
    b = P.bloc = openBloc(s1, b.s, b.n + 1, m); saveP();
  }
  const mp = P.blocMap && P.blocMap.day === k ? P.blocMap.m : {};
  let back = null;
  subs.forEach(x => { if (x === b.s || !mp[x]) return; const el = secOn(x) - mp[x].t0; if (el >= 300 && el < m * 60 && (!back || el > back.el)) back = { s: x, el, n: mp[x].n }; });
  return { s: b.s, el: Math.max(0, secOn(b.s) - b.t0), m, n: b.n, prev: b.prev || null, back, next: blocAfter(b.s, subs) };
}
/* Lancer toi-même un round sur une autre matière y déplace le bloc ; le bloc laissé garde son temps (« Revenir » le reprend).
   Le QCM blanc est une épreuve, pas une séance : il ne déplace rien. */
function blocFollow(s, kind) {
  if (!blocMin() || !s || kind === 'qcmb') return;
  const subs = blocSubjects(); if (subs.length < 2 || !subs.includes(s)) return;
  const k = KEY();
  if (!P.bloc || P.bloc.day !== k || !subs.includes(P.bloc.s)) { P.bloc = { day: k, s, t0: secOn(s), n: 1 }; saveP(); return; }
  const cb = currentBloc(); if (cb && cb.s !== s) blocTo(s, cb);
}
function blocTo(s, cb) {
  const mp = blocMap(); mp[cb.s] = { t0: P.bloc.t0, n: P.bloc.n, o: (P.blocMap.seq = (P.blocMap.seq || 0) + 1) };
  const b = openBloc(s, cb.s, cb.el < 300 ? cb.n : cb.n + 1, cb.m, true);
  if (!(mp[s] && b.t0 === mp[s].t0) && cb.el < 300) b.prev = cb.prev;
  P.bloc = b; saveP();
}
function blocSwitch() {
  const cb = currentBloc(); if (!cb) return;
  blocTo(cb.next, cb);
  toast('Bloc suivant : ' + court(cb.next) + '.');
}
/* Revenir au bloc quitté sans l'avoir fini : son temps est gardé */
function blocBack() {
  const cb = currentBloc(); if (!cb || !cb.back) return;
  blocTo(cb.back.s, cb);
  toast('Retour au bloc : ' + court(cb.back.s) + '.');
}
const ctxBloc = () => { const cb = currentBloc(); return cb ? Object.assign(ctxNow(), { only: cb.s }) : ctxNow(); };
/* Matière proposée par défaut (journée type) : celle du bloc, sinon la mieux placée dans la répartition */
function nextSubject() {
  const cb = currentBloc(); if (cb) return cb.s;
  const t = T(), ids = E.activeSubjects(baseCtx()).filter(a => !a.paused && !a.past && a.xd != null && a.xd >= t && itemsOf(a.s).length).map(a => a.s);
  return ids.length ? E.blocRank(baseCtx(), ids)[0] : Object.keys(C.subjects)[0];
}
/* Sans date d'examen, impossible de répartir le temps ni de prévoir ce qui restera le jour J : on la demande */
function datesCard() {
  const l = E.activeSubjects(baseCtx()).filter(a => !a.fini && a.xd == null && itemsOf(a.s).length); if (!l.length) return '';
  return `<div class="card"><b>Quand sont tes partiels ?</b><p class="small mut" style="margin:4px 0 10px">Sans date pour ${l.length > 1 ? `${l.length} matières` : court(l[0].s)}, l'appli ne peut pas répartir ton temps ni prévoir ce qui te restera le jour J.</p><button class="btn" data-act="dates">Mettre mes dates</button></div>`;
}
/* Blocs longs et plusieurs matières à voir avant des examens proches : on propose (sans l'imposer) des blocs d'1 h */
function bloc60Card() {
  if (blocMin() <= 60 || P.settings.bloc60no) return '';
  const t = T(), subs = blocSubjects(), first = Math.min(...subs.map(s => E.examDay(P.exams[s])).filter(d => d != null && d >= t), Infinity);
  if (subs.length < 3 || !(first - t <= 45)) return '';
  return `<div class="card bloc60"><p class="small" style="margin:0 0 8px"><b>${subs.length} matières à voir avant tes examens.</b> Avec des blocs d'1 h au lieu de ${fmtMin(blocMin() * 60)}, tu en travailles deux fois plus par jour.</p><div class="row"><button class="btn" data-act="bloc60">Passer à des blocs d'1 h</button><button class="btn quiet" data-act="bloc60no">Garder mes blocs</button></div></div>`;
}
function practicePick(s, ch, n, excl, filt) {
  const t = T(), d = E.examDay(P.exams[s]), xd = d != null && d >= t ? d : t + 7;
  const its = itemsOf(s, i => E.MEMORY[i.type] && (!ch || i.ch === ch) && !(excl && excl.has(i.id)) && (!filt || filt(i)));
  const rec = new Set(RECENT), fo = {}; E.freshOf(ctxNow(), s).forEach((i, k) => { fo[i.id] = k; });
  const key = i => {
    const c = P.cards[i.id], r = rec.has(i.id) ? 1 : 0;
    if (!c || !c.n) return [r, 2, fo[i.id] || 0];
    if (c.g === 1) return [r, 0, -(c.last || 0)];
    const p = E.recallAt(c, xd); return [r, p < 0.85 ? 1 : 3, p];
  };
  return its.map(i => ({ i, k: key(i) })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2]).slice(0, n).map(x => x.i);
}
function entryP(it) {
  const c = P.cards[it.id];
  if (!c || !c.n) return entry(it, 'qcm');
  if (c.last === T() && it.type !== 'classement') { const o = ['rappel']; if (it.vf) o.push('vf'); if (it.tr) o.push('trou'); if (it.kw && E.specGroups(it.kw).length) o.push('ecrit'); return entry(it, pick(o)); }
  return entry(it);
}
function practiceSubject() {
  const has = x => itemsOf(x, i => E.MEMORY[i.type]).length > 0;
  let pool = E.activeSubjects(ctxBloc()).filter(a => !a.paused && !a.past && has(a.s)).sort((a, b) => (a.xd == null ? 9e9 : a.xd) - (b.xd == null ? 9e9 : b.xd)).map(a => a.s);
  if (!pool.length) pool = subjectsSorted().filter(sj => !isArch(sj.id) && has(sj.id)).map(sj => sj.id);
  if (!pool.length) return null;
  return pool.length > 1 && pool[0] === LASTPRAC ? pool[1] : pool[0];
}
function startPractice(s, ch) {
  if (s && !itemsOf(s, i => E.MEMORY[i.type] && (!ch || i.ch === ch)).length) { ch = null; if (!itemsOf(s, i => E.MEMORY[i.type]).length) s = null; }
  if (!s) { s = practiceSubject(); ch = null; }
  if (!s) return toast('Aucune question dans l\'appli : ajoute un cours depuis Matières.');
  LASTPRAC = s;
  const q = [], seen = {};
  practicePick(s, ch, size()).forEach(it => { const c = chapterOf(it); if (!(P.cards[it.id] && P.cards[it.id].n) && c && !seen[c.id] && coreNeeded(c)) { q.push({ core: c, s, f: 'core', st: {} }); seen[c.id] = 1; } q.push(entryP(it)); });
  newRun({ kind: 'practice', s, ch, label: 'Encore · ' + (ch ? chLabel(s, ch) : court(s)), q }); go();
}
function startMix(s, ch, n, label) {
  const t = T(), its = itemsOf(s, i => E.MEMORY[i.type] && (!ch || i.ch === ch));
  const due = its.filter(i => P.cards[i.id] && P.cards[i.id].n && P.cards[i.id].due <= t && P.cards[i.id].last < t).sort((a, b) => E.recallAt(P.cards[a.id], t) - E.recallAt(P.cards[b.id], t));
  const weak = its.filter(i => P.cards[i.id] && P.cards[i.id].n && !due.includes(i) && P.cards[i.id].last < t).sort((a, b) => E.recallAt(P.cards[a.id], t) - E.recallAt(P.cards[b.id], t));
  const fresh = its.filter(i => !(P.cards[i.id] && P.cards[i.id].n));
  let sel = due.concat(fresh.slice(0, Math.ceil(n / 2))).concat(weak).slice(0, n);
  if (sel.length < n) { const have = new Set(sel.map(i => i.id)); sel = sel.concat(practicePick(s, ch, n - sel.length, have)); }
  const q = [], seen = {};
  sel.forEach(it => { const c = chapterOf(it); if (!(P.cards[it.id] && P.cards[it.id].n) && c && !seen[c.id] && coreNeeded(c)) { q.push({ core: c, s, f: 'core', st: {} }); seen[c.id] = 1; } q.push(entryP(it)); });
  newRun({ kind: 'mix', s, ch, label, q }); go();
}
function startWrite(s, ch) {
  if (qcmOnly(s)) { toast('Dans cette matière, l\'examen est un QCM : uniquement des QCM.'); return startPractice(s, ch); }
  const its = shuffle(itemsOf(s, i => E.MEMORY[i.type] && i.type === 'notion' && (!ch || i.ch === ch) && i.kw && E.specGroups(i.kw).length)).sort((a, b) => !!(P.cards[b.id] && P.cards[b.id].n) - !!(P.cards[a.id] && P.cards[a.id].n)).slice(0, 10);
  newRun({ kind: 'write', s, ch, label: 'Écrire · ' + (ch ? chLabel(s, ch) : court(s)), q: its.map(it => entry(it, 'ecrit')) }); go();
}
function startTest(s, ch) {
  const its = shuffle(itemsOf(s, i => E.MEMORY[i.type] && i.ch === ch)).slice(0, 20);
  newRun({ kind: 'test', test: true, s, ch, limit: 600, label: 'Test chrono · ' + chLabel(s, ch), q: its.map(it => ({ it, f: it.type === 'classement' ? 'classe' : (it.vf && !qcmOnly(s) && Math.random() < 0.3 ? 'vf' : 'qcm'), st: {} })) }); go();
}
function startQcmBlanc(s, n, min, ch) {
  ch = ch || null; const its = shuffle(qcmPool(s, ch)).slice(0, ch ? 86 : n);
  if (its.length < 10) return toast(ch ? 'Pas assez de QCM dans ce chapitre (10 au moins).' : 'Pas assez de QCM dans cette matière.');
  newRun({ kind: 'qcmb', test: true, blind: true, wall: true, start: Date.now(), s, ch, limit: ch ? qcmbLimit(its.length) : Math.round(min * 60 * its.length / n), label: ch ? `${qcmbName(s, ch)} · ${pl(its.length, 'question')}` : `QCM blanc · ${court(s)} · ${pl(its.length, 'question')}`, q: its.map(it => ({ it, f: 'qcm', st: {} })) }); go();
}
function startClasse(s, set) { const its = shuffle(itemsOf(s, i => i.type === 'classement' && i.set === set)).slice(0, 10); newRun({ kind: 'classe', s, label: set, q: its.map(it => entry(it)) }); go(); }
/* Erreurs à reprendre, rangées par matière (examen le plus proche d'abord) */
function errorsBySubject() {
  const t = T(), acts = E.activeSubjects(ctxNow()).filter(a => !a.paused && !a.fini), act = new Set(acts.map(a => a.s)), by = {};
  C.items.filter(i => E.MEMORY[i.type] && act.has(i.s) && P.cards[i.id] && P.cards[i.id].g === 1 && P.cards[i.id].last < t).forEach(i => { (by[i.s] = by[i.s] || []).push(i); });
  const xd = s => { const a = acts.find(x => x.s === s); return a && a.xd != null && a.xd >= t ? a.xd : 1e9; };
  return Object.keys(by).sort((a, b) => xd(a) - xd(b) || by[b].length - by[a].length).map(s => ({ s, its: by[s] }));
}
function startErrors(s) {
  const gs = errorsBySubject(), g = s ? gs.find(x => x.s === s) : gs[0];
  if (!g) { toast('Pas d\'erreur récente : place à tes notions les moins sûres.'); return startPractice(s); }
  const its = g.its.slice().sort((a, b) => { const ca = P.cards[a.id], cb = P.cards[b.id]; return ((cb.n - 2 * cb.w) - (ca.n - 2 * ca.w)) || (cb.last - ca.last); }).slice(0, size());
  newRun({ kind: 'errors', s: g.s, label: 'Mes erreurs · ' + court(g.s), q: its.map(it => entry(it, 'qcm')) }); go();
}
/* Mode 5 minutes : une série de questions d'une seule matière ; pas de plan ni de squelette (trop longs pour 5 minutes) */
function startQuick() { return byApp(quickRun); }
function quickRun() {
  const ctx = ctxBloc(), na = E.nextActivity(ctx, size()), nx = na.next;
  if (nx.k === 'review') startReview(nx.ids, 'Réviser · ' + court(nx.s));
  else if (nx.k === 'learn') startLearn(nx.s, nx.n);
  else if (nx.k === 'arts') startArts(nx.s, nx.ids);
  else if (nx.k === 'prod' && nx.type === 'conditions') startProd(nx.s, 'conditions', 2);
  else {
    const sts = na.sts || [], st = sts.find(x => x.due.length), gs = errorsBySubject(), w = E.weakest(ctx);
    const cond = sts.find(x => x.prod && x.prod.conditions), ahead = sts.find(x => x.unseen.length);
    if (st) startReview(st.due.slice(0, size()).map(i => i.id), 'Réviser · ' + court(st.s));
    else if (na.learn) startLearn(na.learn, size());
    else if (gs.length) startErrors(gs[0].s);
    else if (cond) startProd(cond.s, 'conditions', 2);
    else if (ahead) startLearn(ahead.s, Math.min(size(), ahead.unseen.length));
    else if (w) startMix(w.s, w.ch, size(), 'Point faible · ' + court(w.s));
    else startPractice();
  }
  if (R && !R.ended) { R.limit = 300; R.label = '5 minutes · ' + R.label; paintRun(); }
}
function startWeak() { return byApp(() => { const w = E.weakest(ctxNow()); if (!w) return startPractice(); startMix(w.s, w.ch, size(), 'Point faible · ' + chLabel(w.s, w.ch)); }); }
/* only : la matière que tu viens de faire (bouton de fin de round). Sinon, le programme, dans le bloc en cours. */
function startNext(only) { return only ? nextRun(Object.assign(ctxNow(), { only })) : byApp(() => nextRun(ctxBloc())); }
function nextRun(cx) {
  const na = E.nextActivity(cx, size()), nx = na.next;
  if (nx.k === 'review') return startReview(nx.ids, 'Réviser · ' + court(nx.s));
  if (nx.k === 'learn') return startLearn(nx.s, nx.n);
  if (nx.k === 'prod') return startProd(nx.s, nx.type, nx.n);
  if (nx.k === 'arts') return startArts(nx.s, nx.ids);
  if (nx.k === 'defs') { SHEET = { k: 'defask', s: nx.s }; return render(); } /* 25 minutes d'épreuve : on demande avant de lancer le chrono */
  const w = E.weakest(cx), wkey = w ? T() + ':' + w.s + ':' + w.ch : '';
  if (w && !BONUSW.has(wkey)) { BONUSW.add(wkey); return startMix(w.s, w.ch, size(), 'Bonus · point faible · ' + chLabel(w.s, w.ch)); }
  const t = T(), acts = E.activeSubjects(cx).filter(a => !a.paused && !a.past).sort((a, b) => (a.xd == null ? 1e9 : a.xd) - (b.xd == null ? 1e9 : b.xd));
  for (const a of acts) {
    const its = C.items.filter(i => E.MEMORY[i.type] && i.s === a.s && P.cards[i.id] && P.cards[i.id].n && P.cards[i.id].last < t).sort((x, y) => E.recallAt(P.cards[x.id], t) - E.recallAt(P.cards[y.id], t)).slice(0, size());
    if (its.length) return startReview(its.map(i => i.id), 'Bonus · renforcer · ' + court(a.s));
  }
  startPractice(cx.only);
}

/* Réponse aux questions de mémoire : g = 1 raté, 2 incomplet, 3 juste */
function answer(g) {
  const en = R.cur; if (!en || en.done) return;
  en.done = true; en.g = g; lastAct = Date.now();
  const it = en.it, t = T();
  if (!en.re) {
    let gg = g; if (g === 3 && (en.f === 'qcm' || en.f === 'classe') && !(P.cards[it.id] && P.cards[it.id].n)) gg = 2;
    P.cards[it.id] = E.review(P.cards[it.id], gg, t, E.RET);
    R.n++; if (g === 3) { R.ok++; R.streak++; R.best = Math.max(R.best, R.streak); } else R.streak = 0; if (!R.blind) winHit(g);
    dayAdd(it.s, g === 3);
  }
  R.pos++;
  if (g === 1 && !R.test && E.MEMORY[it.type] && (R.reCount[it.id] || 0) < 2) { R.reCount[it.id] = (R.reCount[it.id] || 0) + 1; R.re.push({ it, f: it.type === 'classement' ? 'classe' : en.f === 'code' ? 'code' : 'qcm', at: R.pos + 3 }); }
  RECENT.push(it.id); if (RECENT.length > 80) RECENT.shift();
  R.log.push({ id: it.id, g, f: en.f, re: !!en.re, sec: Math.max(0, Math.round((Date.now() - (en.t0 || Date.now())) / 1000)), pick: en.st.pickT });
  saveP(); if (R.blind) return nextStep(); paintRun();
}
/* Exercices de production : score de 0 à 1, détail par étape */
function answerProd(en, score, parts, txt) {
  en.done = true; lastAct = Date.now();
  const it = en.it, t = T(), g = score >= 0.8 ? 3 : score >= 0.5 ? 2 : 1;
  en.g = g; en.score = score;
  P.cards[it.id] = E.review(P.cards[it.id], g, t, E.RET);
  P.prod.push({ id: uid('p'), item: it.id, type: it.type, s: it.s, at: Date.now(), day: KEY(), sec: Math.round((Date.now() - (en.t0 || Date.now())) / 1000), score: Math.round(score * 100) / 100, parts, txt, u: Date.now() });
  const d = day(); d.prod = d.prod || {}; d.prod[it.s + ':' + it.type] = (d.prod[it.s + ':' + it.type] || 0) + 1;
  R.n++; if (g === 3) { R.ok++; R.streak++; R.best = Math.max(R.best, R.streak); } else R.streak = 0; winHit(g);
  R.log.push({ id: it.id, g, f: it.type, score });
  saveP(); paintRun();
}
function nextStep() {
  if (!R) return;
  if (R.cur && R.cur.done && R.cur.f !== 'core') { R.hist.push(R.cur); if (R.hist.length > 12) R.hist.shift(); }
  R.cur = nextEntry(); lastAct = Date.now();
  if (!R.cur) return endRun();
  paintRun('top');
}
function snapEst() { try { const ctx = ctxNow(); P.estH = P.estH || {}; E.activeSubjects(ctx).filter(a => a.ex && a.ex.date && !a.paused && !a.past).forEach(a => { const es = E.estimate(ctx, a.s); if (es && !es.none) (P.estH[a.s] = P.estH[a.s] || {})[KEY()] = [Math.round(es.lo * 10) / 10, Math.round(es.hi * 10) / 10]; }); } catch (e) {} }
function estSpark(s) {
  const H = P.estH && P.estH[s], ks = H ? Object.keys(H).sort().slice(-14) : [];
  if (ks.length < 2) return `<p class="tiny soft" style="margin:4px 0">La courbe apparaît après deux jours de séances.</p>`;
  const m = ks.map(k => (H[k][0] + H[k][1]) / 2), W = 300, Hh = 48, x = i => Math.round(i * (W / (ks.length - 1))), y = v => Math.round(Hh - 4 - (Math.min(20, Math.max(0, v)) / 20) * (Hh - 8));
  return `<svg viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}" role="img" aria-label="Note estimée au fil des jours"><polyline points="${m.map((v, i) => x(i) + ',' + y(v)).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2"/></svg><p class="tiny soft" style="margin:0 0 6px">Milieu de la fourchette : ${fr(m[0])} → ${fr(m[m.length - 1])} sur ${ks.length} jours.</p>`;
}
function weekCmp(t) {
  const tb = E.timeByDay(P), sum = (a, b) => { let s2 = 0, q = 0; for (let i = a; i <= b; i++) { s2 += tb[E.keyOf(t - i)] || 0; q += E.dayStats(P, t - i).q || 0; } return { s: s2, q }; };
  const w1 = sum(0, 6), w0 = sum(7, 13); if (!w0.s && !w0.q) return '';
  const dq = w1.q - w0.q;
  return `<p class="small" style="margin:10px 0 0">Cette semaine : <b>${fmtMin(w1.s)}</b> et <b>${w1.q} questions</b>. Semaine précédente : ${fmtMin(w0.s)} et ${w0.q} questions (${dq >= 0 ? '+' : ''}${dq}).</p>`;
}
function endRun(quit, timeout) {
  stopTick(); if (!R) return;
  R.ended = true; const t = T();
  const memKinds = { review: 1, learn: 1, mix: 1, write: 1, errors: 1, classe: 1, test: 1, practice: 1, arts: 1 };
  P.lastKind = { day: t, k: R.kind, mem: R.kind === 'prod' ? 0 : ((P.lastKind && P.lastKind.day === t ? P.lastKind.mem || 0 : 0) + (memKinds[R.kind] ? 1 : 0)) };
  if (!quit && R.n >= R.N && R.N >= 10 && memKinds[R.kind] && !R.test) { const z = String(R.N); P.rec.best[z] = Math.max(P.rec.best[z] || 0, R.best); if (R.ok === R.N) P.rec.perfect = (P.rec.perfect || 0) + 1; }
  if (R.test && R.kind === 'test') { const k = 'test:' + R.s + ':' + R.ch; P.rec.best[k] = Math.max(P.rec.best[k] || 0, R.ok); }
  if (R.wall) R.sec = Math.min(R.limit || Infinity, runEl());
  if (R.kind === 'qcmb' && !quit) P.notes.push(Object.assign({ id: uid('n'), s: R.s, label: R.ch ? `${qcmbName(R.s, R.ch)} · ${pl(R.N, 'question')}` : `QCM blanc · ${pl(R.N, 'question')}`, note: Math.round(200 * R.ok / Math.max(1, R.N)) / 10, kind: 'blanc', qb: true, nq: R.N, w: R.N >= 80 ? 1.5 : R.N >= 40 ? 0.75 : 0.4, date: KEY(), u: Date.now() }, R.ch ? { ch: R.ch } : {}));
  if (R.kind === 'learn') P.lastLearn = { day: t, s: R.s };
  if (R.jseq) RVJUI.onRunEnd(R, quit);
  LASTEND = { w0: R.w0 || 0, blocN: R.blocN || 0, label: R.label, n: R.n, N: R.N, ok: R.ok, best: R.best, sec: R.sec, quit: !!quit, timeout: !!timeout, kind: R.kind, test: !!R.test, log: R.log.slice(), s: R.s, jseq: R.jseq || null, auto: !!R.auto, qids: R.kind === 'qcmb' || R.kind === 'defb' ? R.q.map(e => e.it && e.it.id).filter(Boolean) : null, ch: R.ch || null };
  RVDEFS.clore(R, LASTEND, quit);
  const js = R.jseq; snapEst(); saveNow(); R = null; VIEW = quit ? (js ? 'journee' : ME.arene && TAB === 'arene' ? 'arene' : 'today') : 'end'; if (quit) TAB = VIEW === 'arene' ? 'arene' : 'today'; render(); syncSoon();
}
function endView() {
  const L = LASTEND || { n: 0, N: 0, ok: 0 };
  if (L.kind === 'qcmb') return qcmbEndView(L);
  if (L.kind === 'defb') return RVDEFS.bilan(L);
  if (L.kind === 'defs') return RVDEFS.finEntrainement(L);
  const errs = [...new Set(L.log.filter(x => x.g === 1 && !x.re).map(x => x.id))].map(id => C.byId[id]).filter(Boolean);
  const prod = L.log.filter(x => x.score != null);
  let h = `<div class="top"><h1>${L.timeout ? 'Temps écoulé' : 'Bilan du round'}</h1></div><div class="card"><p class="small mut" style="margin:0 0 8px">${esc(L.label)}</p><div class="kpis">`;
  if (prod.length) h += `<div class="kpi"><b>${pct(prod.reduce((a, x) => a + x.score, 0) / prod.length)} %</b><span>réussite moyenne</span></div><div class="kpi"><b>${prod.length}</b><span>${prod.length > 1 ? 'exercices' : 'exercice'}</span></div>`;
  else h += `<div class="kpi"><b>${L.ok}/${L.n}</b><span>justes du premier coup</span></div><div class="kpi"><b>${winN()}</b><span>win streak${(P.win && P.win.best) ? ' · record ' + P.win.best : ''}</span></div>`;
  const tq = L.log.filter(x => x.sec != null && x.f !== 'core'); if (tq.length && !prod.length) h += `<div class="kpi"><b>${Math.round(tq.reduce((a, x) => a + x.sec, 0) / tq.length)} s</b><span>par question</span></div>`;
  h += `<div class="kpi"><b>${fmtMin(L.sec)}</b><span>durée</span></div></div>`;
  if (L.test) h += `<p class="small" style="margin:10px 0 0">${L.ok >= 16 ? 'Réussi : 16 bonnes réponses au moins.' : 'Il en fallait 16 : recommence plus tard.'}</p>`;
  { const qs = qState(), tail = qs.mine ? (qs.valid ? ' · journée validée, et tu peux continuer' : qs.reached && qs.left ? ` · objectif atteint ; pour valider la journée, il reste ${prodTxt(qs.left)}` : '') : (qs.reached ? ' · objectif atteint, et tu peux continuer' : '');
    h += `<p class="small" style="margin:10px 0 0">Aujourd'hui : <b>${qs.done} / ${qs.target}</b> questions${tail}.</p>`; }
  h += `</div>`;
  if (errs.length) h += `<h2>À revoir</h2><div class="card flat"><ul style="padding-left:18px;margin:0">${errs.map(i => `<li class="small">${esc(i.t || i.q || i.x || i.titre || i.id)}</li>`).join('')}</ul><p class="tiny soft" style="margin:6px 0 0">Elles reviennent demain.</p></div>`;
  const cb = currentBloc(), blocDone = !!(cb && L.blocN && cb.n > L.blocN);
  if (blocDone) h += `<div class="card" style="margin-top:10px"><b>Bloc terminé : ${fmtMin(cb.m * 60)} de ${esc(court(cb.prev || ''))}</b><p class="small mut" style="margin:6px 0 0">Fais une pause d'une dizaine de minutes, puis passe à ${esc(court(cb.s))}.</p></div>`;
  h += RVJUI.endButton(L);
  /* Après un round que tu as choisi, le gros bouton reste sur sa matière (suite du programme, ou « Encore » si la part du jour est faite) ;
     après un round du programme, il suit le programme. */
  const mine = !L.auto && !blocDone && L.s && subj(L.s);
  const own = mine ? E.nextActivity(Object.assign(ctxNow(), { only: L.s }), size()).next : null;
  const prog = E.nextActivity(ctxBloc(), size()).next;
  const encore = L.s && subj(L.s) ? `Encore ${size()} questions · ${esc(court(L.s))}` : '';
  const big = (attrs, txt) => `<button class="btn big wide" ${attrs} id="primary" style="margin-top:8px">${txt}</button>`;
  const ghost = (attrs, txt) => `<button class="btn ghost wide" ${attrs} style="margin-top:8px">${txt}</button>`;
  if (mine) {
    h += own.k !== 'done' ? big(`data-act="next" data-s="${esc(L.s)}"`, esc(nextLabel(own))) + ghost(`data-act="more" data-s="${esc(L.s)}"`, encore) : big(`data-act="more" data-s="${esc(L.s)}"`, encore);
    if (prog.s && prog.s !== L.s) h += ghost('data-act="next"', 'Programme du jour : ' + esc(nextLabel(prog)));
  } else {
    h += big('data-act="next"', esc(nextLabel(prog)));
    if (cb) h += `<div class="row sb" style="margin-top:6px"><span class="tiny soft">Bloc de ${fmtMin(cb.m * 60)} en cours : ${esc(court(cb.s))}</span><button class="btn quiet" data-act="blocswitch">Changer de matière</button></div>`;
    if (encore) h += ghost(`data-act="more" data-s="${esc(L.s)}"`, encore);
  }
  if (L.kind === 'arts') h += ghost(`data-at="go" data-s="${esc(L.s)}"`, 'Encore dix articles');
  h += `<button class="btn quiet wide" style="margin-top:8px" data-tab="${ME.arene ? 'arene' : 'today'}">${ME.arene ? 'Arène' : 'Accueil'}</button>`;
  return h;
}

/* Bilan du QCM blanc : la note comme à l'examen, puis toute la correction (rien n'a été montré pendant l'épreuve) */
function qcmbEndView(L) {
  const ids = L.qids || [], N = ids.length || L.N || 1, by = {}; L.log.forEach(x => { if (!x.re) by[x.id] = x; });
  const okN = ids.filter(id => by[id] && by[id].g === 3).length, ans = ids.filter(id => by[id]).length, note = Math.round(200 * okN / N) / 10;
  let h = `<div class="top"><h1>${L.timeout ? 'Temps écoulé' : 'QCM blanc terminé'}</h1></div><div class="card"><p class="small mut" style="margin:0 0 8px">${esc(L.label)}</p><div class="kpis"><div class="kpi"><b>${fr(note)}/20</b><span>note, comme à l'examen</span></div><div class="kpi"><b>${okN}/${N}</b><span>bonnes réponses</span></div><div class="kpi"><b>${N - ans}</b><span>sans réponse</span></div><div class="kpi"><b>${fmtMin(L.sec)}</b><span>durée</span></div></div>`;
  h += `<p class="small" style="margin:10px 0 0">${L.quit ? 'QCM blanc interrompu : il ne compte pas dans ton estimation.' : `La note compte dans ton estimation, comme un examen blanc${N >= 40 ? ', et valide ta journée' : ' ; à moins de 40 questions, elle ne valide pas la journée à elle seule'}.`} Une bonne réponse vaut 1 point ; une réponse fausse ou absente, 0.</p></div>`;
  const ch = {}; ids.forEach(id => { const it = C.byId[id]; if (!it) return; const c = ch[it.ch || ''] || (ch[it.ch || ''] = { n: 0, ok: 0 }); c.n++; if (by[id] && by[id].g === 3) c.ok++; });
  const rows = Object.keys(ch).map(k => Object.assign({ k }, ch[k])).sort((a, b) => a.ok / a.n - b.ok / b.n);
  if (rows.length > 1) h += `<h2>Par chapitre</h2><div class="card">${rows.map(r => `<div class="row sb tiny" style="margin-top:6px"><span>${esc(r.k ? chLabel(L.s, r.k) : 'Sans chapitre')}</span><span>${r.ok}/${r.n}</span></div>${bar(r.ok / r.n * 100)}`).join('')}</div>`;
  const miss = ids.filter(id => !(by[id] && by[id].g === 3)).map(id => C.byId[id]).filter(Boolean);
  if (miss.length) h += `<h2>La correction (${miss.length})</h2>` + miss.map(it => { const x = by[it.id]; return `<div class="card flat"><p class="small" style="margin:0 0 6px"><b>${esc(it.q)}</b></p><p class="small" style="margin:0;color:var(--ko)">${x ? 'Ta réponse : ' + esc(x.pick || 'je ne sais pas') : 'Pas de réponse'}</p><p class="small" style="margin:4px 0 0;color:var(--ok)">Bonne réponse : ${esc(it.a)}</p>${it.e ? `<p class="tiny mut" style="margin:6px 0 0">${esc(it.e)}</p>` : ''}<div class="row" style="justify-content:flex-end"><button class="btn quiet" style="min-height:30px;padding:2px 10px" data-act="flag" data-id="${esc(it.id)}">Signaler</button></div></div>`; }).join('');
  else h += `<p class="small">Sans faute : toutes tes réponses sont justes.</p>`;
  return h + `<button class="btn big wide" data-act="qcmbask" data-s="${esc(L.s)}"${L.ch ? ` data-ch="${esc(L.ch)}"` : ''} style="margin-top:8px">Refaire ce QCM blanc</button><button class="btn quiet wide" style="margin-top:8px" data-tab="today">Accueil</button>`;
}

/* ---------- Affichage d'une question ---------- */
const LET = ['A', 'B', 'C', 'D', 'E', 'F'];
const nowT = () => (SHEET && SHEET.at ? SHEET.at : Date.now());
function unSheet() { if (SHEET && SHEET.at && VIEW === 'run' && R && R.wall) R.start += Date.now() - SHEET.at; if (SHEET && SHEET.at && VIEW === 'run' && R && R.cur && R.cur.t0 && !R.cur.done) R.cur.t0 += Date.now() - SHEET.at; SHEET = null; }
function prodLeft() { const en = R && R.cur; if (!en || en.done || !en.it || !E.PROD[en.it.type] || !en.it.min || !en.t0) return null; if (en.f === 'plan' && (en.st.stage || 'write') !== 'write') return null; return en.it.min * 60 - Math.floor((nowT() - en.t0) / 1000); }
const runEl = () => (R.wall ? Math.max(0, Math.floor((nowT() - R.start) / 1000)) : R.sec);
/* Recherche dans le code : le chrono de l'en-tête est celui de la question */
const codeSec = () => { const en = R && R.cur; return en && en.f === 'code' ? (en.done ? (en.st.sec || 0) : Math.max(0, Math.floor((nowT() - en.t0) / 1000))) : null; };
function clockTxt() { if (!R) return ''; const c = codeSec(); if (c != null) return fmtClock(c); if (R.limit) return fmtClock(R.limit - runEl()); const l = prodLeft(); if (l != null) return l >= 0 ? fmtClock(l) : '+' + fmtClock(-l); return fmtClock(R.sec); }
function clockWarn() { if (!R) return false; const c = codeSec(); if (c != null) return c > RVART.VITE; if (R.limit) return R.limit - runEl() < 60; const l = prodLeft(); return l != null && l < 60; }
function paintRun(mode) {
  { const wn = winN(); R.wpop = R.wpaint != null && wn > R.wpaint; R.wpaint = wn; }
  if (!R) return render();
  const en = R.cur; if (!en) return endRun();
  if (en.f !== 'core' && !en.t0) en.t0 = Date.now();
  const num = Math.min(R.n + (en.done || en.f === 'core' ? 0 : 1), R.N) || 1;
  APP.innerHTML = `<div class="run ${P.settings.onehand ? 'one' : ''}"><div class="rhead"><div class="l1"><button class="btn quiet" data-act="quit" aria-label="Quitter le round">✕</button><span class="cnt">${en.f === 'core' ? 'Noyau' : num + '/' + R.N}${en.re ? ' · reprise' : ''}</span><span class="clk ${clockWarn() ? 'warn2' : ''}" id="clk">${clockTxt()}</span></div><div class="l2"><span class="lbl">${esc(R.label)}</span>${R.blind ? '<span class="tiny soft">Correction à la fin</span>' : `<span class="win ${winN() ? '' : 'out'} ${R.wpop ? 'pop' : ''}" title="Win streak">${flame(18)} Win streak ${winN()}</span>`}</div><div class="l3"><button class="btn quiet" data-act="pause">Pause <kbd>P</kbd></button>${R.hist.length && !R.blind ? '<button class="btn quiet" data-act="prev">← Question précédente</button>' : ''}<span id="tday" class="tday">Aujourd'hui ${fmtMin(todaySec())}</span></div></div><div class="rbody">${SHEET && SHEET.k === 'pause' ? '<p class="small mut" style="margin-top:24px">Round en pause. La question est masquée.</p>' : entryHtml(en) + (en.done && en.f !== 'core' && !R.blind && en.it ? flagBtn(en.it.id) : '')}</div></div><div class="rfoot"><div class="in">${footHtml(en)}</div></div>${sheetHtml()}`;
  if (mode === 'top') window.scrollTo(0, 0);
  if (!en.done && fine()) { const f = APP.querySelector('.rbody textarea, .rbody input.field'); if (f) f.focus({ preventScroll: true }); }
}
/* « src » : la source en HTML, préparée par RVART.source */
function fbBox(g, title, ans, ex, src) {
  const c = g === 3 ? 'good' : g === 2 ? 'mid' : 'bad';
  return `<div class="fb ${c}"><span class="verdict">${esc(title)}</span>${ans ? `<span class="ans">${esc(ans)}</span>` : ''}${ex ? `<span>${esc(ex)}</span>` : ''}${src || ''}</div>`;
}
function entryHtml(en) {
  const it = en.it, st = en.st;
  if (RVDEFS.FORMATS[en.f]) return RVDEFS.html(en);
  if (en.f === 'calcul') return RVCALC.html(en);
  if (en.f === 'code') return RVART.codeHtml(en);
  if (en.f === 'core') { const c = en.core; return `<div class="kind">Avant de commencer · ${esc(court(en.s))}</div><h2 style="margin-top:0">${esc((c.code ? c.code + ' · ' : '') + c.t)}</h2><div class="card"><div class="core">${c.noyau}</div></div>${c.pieges ? `<div class="card"><h3>Pièges</h3><div class="core">${c.pieges}</div></div>` : ''}<p class="tiny soft">Lis-le une fois, sans t'attarder : les questions qui suivent font le travail.</p>`; }
  const ref = RVART.source(it), qh = it.art ? RVART.regle(it) : '';
  if (en.f === 'qcm') {
    if (!st.opts) st.opts = shuffle([{ t: it.a, ok: true }].concat(it.l.slice(0, 3).map(x => ({ t: x }))));
    let h = `<div class="kind">${it.art ? 'Article' : 'QCM'}</div><div class="q">${it.art ? qh + 'Quel article ?' : esc(it.q)}</div><div class="opts">`;
    st.opts.forEach((o, i) => { let cls = ''; if (en.done && o.ok) cls = 'ok'; else if (o.picked && !o.ok) cls = 'ko'; else if (o.off) cls = 'off'; h += `<button class="opt ${cls}" data-act="opt" data-i="${i}" ${en.done || o.picked || o.off ? 'disabled' : ''}><span class="k">${LET[i]}</span><span>${esc(o.t)}</span></button>`; });
    h += `</div>`;
    if (st.hint && !en.done) h += `<div class="hint">Indice : ${esc(it.t || 'relis la question mot à mot')}</div>`;
    if (en.done) h += fbBox(en.g, en.g === 3 ? 'Juste' : en.g === 2 ? 'Juste, avec l\'indice' : 'Faux', 'Réponse : ' + it.a, it.e, ref);
    return h;
  }
  if (en.f === 'vf') {
    let h = `<div class="kind">Vrai ou faux ?</div><div class="q">${esc(it.vf)}</div>`;
    if (!en.done) h += `<div class="grid2"><button class="btn ghost big" data-act="vf" data-v="1">Vrai <kbd>V</kbd></button><button class="btn ghost big" data-act="vf" data-v="0">Faux <kbd>F</kbd></button></div>`;
    else h += fbBox(en.g, en.g === 3 ? 'Juste' : 'Faux', `C'est ${it.vfv ? 'vrai' : 'faux'}.`, it.e, ref);
    return h;
  }
  if (en.f === 'trou') {
    const parts = it.tr.split(/_{3,}/);
    let h = `<div class="kind">${it.art ? 'Le numéro' : 'Le mot exact'}</div><div class="q">${it.art ? qh + 'Article ' : esc(parts[0])}<span style="border-bottom:2px solid var(--acc);padding:0 18px">&nbsp;</span>${esc(parts.slice(1).join('…'))}</div>`;
    if (!en.done) h += `<input id="ans" class="field" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${it.art ? 'Le numéro, de mémoire' : 'Le mot manquant'}" value="${esc(st.draft || '')}">`;
    else h += fbBox(en.g, en.g === 3 ? 'Juste' : 'Faux', 'Réponse : ' + (it.art ? it.a : it.trA.join(' ou ')), st.typed ? 'Ta réponse : « ' + st.typed + ' »' : '', ref);
    return h;
  }
  if (en.f === 'rappel') {
    let h = en.inv ? `<div class="kind">À l'envers</div><div class="q">${esc(it.a)}</div>` : `<div class="kind">De mémoire</div><div class="q">${it.art ? qh + 'Quel article ?' : esc(it.q)}</div>`;
    if (!st.rev) h += `<p class="small mut">${en.inv ? (it.art ? 'Que dit cet article ? Réponds dans ta tête ou à voix haute, puis vérifie.' : 'Voici la réponse : retrouve la question ou la notion, dans ta tête ou à voix haute, puis vérifie.') : 'Formule ta réponse dans ta tête ou à voix haute, puis vérifie.'}</p>`;
    else h += `<div class="fb mid" style="background:var(--acc2)">${en.inv && it.art ? qh : `<span class="ans">${esc(en.inv ? it.q : it.a)}</span>`}<span>${esc(it.e)}</span>${ref}</div>`;
    if (en.done) h += `<p class="small mut" style="margin-top:10px">${en.g === 3 ? 'Noté : tu savais.' : en.g === 2 ? 'Noté : à moitié, elle revient bientôt.' : 'Noté : elle revient dans quelques questions.'}</p>`;
    return h;
  }
  if (en.f === 'ecrit') {
    let h = `<div class="kind">Écris ta réponse</div><div class="q">${esc(it.q)}</div>`;
    if (!en.done) return h + `<textarea id="ans" class="field" rows="4" placeholder="${artMot(it.s, 'ecrit')}" autocapitalize="sentences">${esc(st.draft || '')}</textarea><p class="tiny soft" style="margin-top:6px">L'appli cherche les idées clés, pas les mots exacts. <kbd>Ctrl</kbd>+<kbd>Entrée</kbd> pour valider.</p>`;
    const r = st.kw || { hits: [] }, sp = it.kw, pol = Array.isArray(sp) && typeof sp[0] === 'string' ? sp[0] : null;
    let chips = pol ? `<span class="chip ${r.polOk === true ? 'ok' : r.polOk === false ? 'ko' : ''}">${pol === '+' ? 'Oui' : 'Non'}</span>` : '';
    E.specGroups(sp).forEach((gq, i) => { const hit = !!(r.hits && r.hits[i]); chips += `<span class="chip ${hit ? 'ok' : 'ko'}">${hit ? '✓' : '✗'} ${esc((Array.isArray(gq) ? gq[0] : gq))}</span>`; });
    /* Là où le numéro compte, on dit s'il a été cité, sans changer la note */
    { const c = st.typed && artR(it.s) === 'oui' ? RVART.cite(st.typed, it.src) : null; if (c !== null) chips += `<span class="chip ${c ? 'ok' : 'mid'}">${c ? '✓ article cité' : 'article non cité'}</span>`; }
    return h + `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${en.g === 3 ? 'Juste' : en.g === 2 ? 'Incomplète' : 'À revoir'}</span><span>${st.typed ? '« ' + esc(st.typed) + ' »' : 'Pas de réponse'}</span><div class="kws">${chips}</div><span class="ans">Réponse : ${esc(it.a)}</span><span>${esc(it.e)}</span>${ref}</div>`;
  }
  if (en.f === 'classe') {
    let h = `<div class="kind">${esc(it.set)}</div>${it.cons ? `<p class="small mut">${esc(it.cons)}</p>` : ''}<div class="q">${esc(it.x)}</div><div class="opts">`;
    it.cats.forEach((c, i) => { let cls = ''; if (en.done && i === it.c) cls = 'ok'; else if (en.done && i === st.picked) cls = 'ko'; h += `<button class="opt ${cls}" data-act="copt" data-i="${i}" ${en.done ? 'disabled' : ''}><span class="k">${LET[i]}</span><span>${esc(c)}</span></button>`; });
    h += `</div>`;
    if (en.done) h += fbBox(en.g, en.g === 3 ? 'Juste' : 'Faux', 'Réponse : ' + it.cats[it.c], it.e, '');
    return h;
  }
  if (en.f === 'squelette') return squeletteHtml(en);
  if (en.f === 'conditions') return conditionsHtml(en);
  if (en.f === 'plan') return planHtml(en);
  return '<p class="err">Format inconnu.</p>';
}
function squeletteHtml(en) {
  const it = en.it, st = en.st; st.v = st.v || {};
  let h = `<div class="kind">Squelette de cas pratique · ${esc(chLabel(it.s, it.ch) || court(it.s))}</div><div class="faits">${esc(it.faits)}</div><div class="q">${esc(it.q)}</div>`;
  if (!en.done) {
    h += `<p class="tiny soft">Objectif : ${it.min} min. Pas de rédaction : l'essentiel de chaque étape, en quelques mots.</p>`;
    it.fields.forEach(f => { h += `<div class="fld"><label class="lab" for="f-${f.k}">${esc(fieldN(f.k, it.s))}</label><textarea id="f-${f.k}" class="field" rows="2" data-fld="${f.k}">${esc(st.v[f.k] || '')}</textarea></div>`; });
    return h;
  }
  const P2 = st.res;
  h += `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${pct(en.score)} % · ${en.g === 3 ? 'raisonnement complet' : en.g === 2 ? 'raisonnement incomplet' : 'raisonnement à reprendre'}</span><span class="small">Le score pèse surtout le problème de droit, la règle et ses conditions, et l'exception.</span></div>`;
  it.fields.forEach(f => {
    const r = P2[f.k], c = r.p === 1 ? 'ok' : r.p > 0 ? 'mid' : 'ko';
    h += `<div class="fld card flat" style="margin-top:10px"><div class="row sb"><b class="small">${esc(fieldN(f.k, it.s))}</b><span class="chip ${c}">${r.p === 1 ? 'juste' : r.p > 0 ? 'incomplet' : 'manquant'}</span></div><div class="res"><span>${st.v[f.k] ? '« ' + esc(st.v[f.k]) + ' »' : '<span class="soft">vide</span>'}</span>${r.warn ? `<span style="color:var(--mid)">${esc(r.warn)}</span>` : ''}${r.hits && r.hits.length ? `<div class="kws">${E.specGroups(f.kw).map((gq, i) => `<span class="chip ${r.hits[i] ? 'ok' : 'ko'}">${r.hits[i] ? '✓' : '✗'} ${esc(Array.isArray(gq) ? gq[0] : gq)}</span>`).join('')}</div>` : ''}<span class="exp"><b>Attendu :</b> ${esc(f.a)}</span></div></div>`;
  });
  if (it.e) h += `<div class="card flat"><span class="small">${esc(it.e)}</span>${it.src ? `<br><span class="tiny soft">${esc(it.src)}</span>` : ''}</div>`;
  return h;
}
function gradeSquelette(en) {
  const it = en.it, st = en.st, res = {}; let sw = 0, sc = 0;
  it.fields.forEach(f => {
    const txt = st.v[f.k] || '', w = FIELDW[f.k] || 10; sw += w;
    let p = 0, hits = [], warn = '';
    if (txt.trim()) {
      if (f.kw && E.specGroups(f.kw).length) { const r = E.kwGrade(txt, f.kw); hits = r.hits; p = r.g === 3 ? 1 : r.g === 2 ? 0.5 : (r.ratio > 0 ? 0.25 : 0); }
      else p = f.libre && E.words(txt).length >= 4 ? 1 : 0.5; /* libre : le corrigé n'attendait qu'un numéro d'article, qui ne compte pas ici */
      if (f.k === 'probleme' && !E.isQuestion(txt)) { warn = 'Un problème de droit se pose sous forme de question.'; p = Math.min(p, 0.5); }
    }
    res[f.k] = { p, hits, warn }; sc += p * w;
  });
  st.res = res;
  const parts = {}; Object.keys(res).forEach(k => { parts[k] = res[k].p; });
  answerProd(en, sw ? sc / sw : 0, parts, Object.assign({}, st.v));
}
function conditionsHtml(en) {
  const it = en.it, st = en.st;
  let h = `<div class="kind">${COURS ? 'Question de cours' : 'Conditions complètes'} · ${esc(chLabel(it.s, it.ch) || court(it.s))}</div><div class="q">${esc(it.q)}</div>`;
  if (!en.done) return h + `<textarea id="ans" class="field" rows="6" placeholder="Une ${COURS ? 'idée' : 'condition'} par ligne${it.exc ? (COURS ? ', puis la limite ou le piège' : ', puis l\'exception') : ''}">${esc(st.draft || '')}</textarea><p class="tiny soft" style="margin-top:6px">${pl(it.req || it.conds.length, COURS ? 'idée' : 'condition')} attendue${(it.req || it.conds.length) > 1 ? 's' : ''}${it.req ? ` sur ${it.conds.length} possibles` : ''}${it.exc ? (COURS ? ' + la limite ou le piège' : ' + une exception') : ''}. Le nombre est donné exprès : c'est l'oubli qui coûte des points.</p>`;
  const r = st.res;
  h += `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${Math.min(r.found, it.req || 99)}/${it.req || it.conds.length} ${COURS ? 'idées' : 'conditions'}${it.exc ? (r.exc ? (COURS ? ' + la limite' : ' + exception') : (COURS ? ' · limite manquante' : ' · exception manquante')) : ''}</span><span>${st.typed ? '« ' + esc(st.typed) + ' »' : 'Pas de réponse'}</span></div><div class="card flat" style="margin-top:10px">`;
  it.conds.forEach((c, i) => { const p = r.parts[i]; h += `<div class="row" style="padding:5px 0;align-items:flex-start;flex-wrap:nowrap"><span class="chip ${p === 1 ? 'ok' : p > 0 ? 'mid' : 'ko'}">${p === 1 ? '✓' : p > 0 ? '~' : '✗'}</span><span class="small">${esc(c.t)}</span></div>`; });
  if (it.exc) h += `<div class="row" style="padding:5px 0;align-items:flex-start;flex-wrap:nowrap"><span class="chip ${r.exc ? 'ok' : 'ko'}">${r.exc ? '✓' : '✗'}</span><span class="small"><b>${COURS ? 'Limite' : 'Exception'} :</b> ${esc(it.exc.t)}</span></div>`;
  h += `</div>${it.e ? `<p class="small">${esc(it.e)}</p>` : ''}${it.src ? `<p class="tiny soft">${esc(it.src)}</p>` : ''}`;
  return h;
}
function gradeConditions(en, txt) {
  const it = en.it, st = en.st; st.typed = txt;
  const parts = it.conds.map(c => { const r = E.kwGrade(txt, c.kw); return r.g === 3 ? 1 : r.g === 2 ? 0.5 : 0; });
  const found = parts.filter(p => p === 1).length, exc = it.exc ? E.kwGrade(txt, it.exc.kw).g >= 2 : false;
  const nec = it.req || it.conds.length, tot = nec + (it.exc ? 0.5 : 0), score = Math.min(1, (Math.min(nec, parts.reduce((a, x) => a + x, 0)) + (exc ? 0.5 : 0)) / tot);
  st.res = { parts, found, exc };
  answerProd(en, score, { liste: Math.min(1, parts.reduce((a, x) => a + x, 0) / nec), exception: it.exc ? (exc ? 1 : 0) : undefined }, { reponse: txt });
}
function planHtml(en) {
  const it = en.it, st = en.st; st.v = st.v || {};
  const stage = st.stage || 'write';
  let h = `<div class="kind">Plan express</div><div class="q">Sujet : « ${esc(it.sujet)} »</div>`;
  if (stage === 'write') {
    h += `<p class="tiny soft">Objectif : ${it.min} min, chrono en haut. Problématique, titres, puis en vrac ce que tu mettrais dans chaque partie : c'est là que l'appli cherche les notions attendues.</p>`;
    PLANF.forEach(([k, l]) => { h += `<div class="fld" style="${/A|B/.test(k) ? 'padding-left:16px' : ''}"><label class="lab" for="p-${k}">${k === 'refs' ? artMot(it.s, 'refs') : l}</label>${k === 'pb' || k === 'refs' ? `<textarea id="p-${k}" class="field" rows="3" data-pfld="${k}">${esc(st.v[k] || '')}</textarea>` : `<input id="p-${k}" class="field" data-pfld="${k}" value="${esc(st.v[k] || '')}">`}</div>`; });
    return h;
  }
  if (stage === 'grid') {
    h += `<div class="card flat small"><b>${esc(st.v.pb || '—')}</b><br>I. ${esc(st.v.I || '')}<br>&nbsp;&nbsp;A. ${esc(st.v.IA || '')}<br>&nbsp;&nbsp;B. ${esc(st.v.IB || '')}<br>II. ${esc(st.v.II || '')}<br>&nbsp;&nbsp;A. ${esc(st.v.IIA || '')}<br>&nbsp;&nbsp;B. ${esc(st.v.IIB || '')}${st.v.refs ? `<br><span class="mut">${esc(st.v.refs)}</span>` : ''}</div><h3>Contrôle avant correction</h3><p class="small mut">Coche seulement ce qui est vrai de ton plan.</p>`;
    PLAN_GRID.forEach((g, i) => { h += `<label class="chk"><input type="checkbox" data-pgrid="${i}" ${st.grid && st.grid[i] ? 'checked' : ''}><span class="small">${esc(g)}</span></label>`; });
    return h;
  }
  const r = st.res;
  h += `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${pct(en.score)} %</span><span class="small">Grille : ${r.gridN}/${PLAN_GRID.length} · notions attendues trouvées : ${r.found}/${it.notions.length}</span></div>`;
  if (it.notions.length) h += `<div class="card flat" style="margin-top:10px"><b class="small">Notions attendues dans le plan</b>${it.notions.map((n, i) => `<div class="row" style="padding:4px 0;flex-wrap:nowrap;align-items:flex-start"><span class="chip ${r.hits[i] ? 'ok' : 'ko'}">${r.hits[i] ? '✓' : '✗'}</span><span class="small">${esc(n.t)}</span></div>`).join('')}</div>`;
  h += `<div class="card flat"><b class="small">Un plan possible (pas le seul)</b><p class="small" style="margin:6px 0 0"><b>${esc(it.ref.pb)}</b><br>I. ${esc(it.ref.I)}<br>&nbsp;&nbsp;A. ${esc(it.ref.IA)}<br>&nbsp;&nbsp;B. ${esc(it.ref.IB)}<br>II. ${esc(it.ref.II)}<br>&nbsp;&nbsp;A. ${esc(it.ref.IIA)}<br>&nbsp;&nbsp;B. ${esc(it.ref.IIB)}</p></div>`;
  if (it.pieges.length) h += `<div class="card flat"><b class="small">Pièges</b><ul style="padding-left:18px;margin:6px 0 0">${it.pieges.map(p => `<li class="small">${esc(p)}</li>`).join('')}</ul></div>`;
  if (it.e) h += `<p class="small">${esc(it.e)}</p>`;
  return h;
}
function gradePlan(en) {
  const it = en.it, st = en.st, all = PLANF.map(([k]) => st.v[k] || '').join(' \n ');
  const hits = it.notions.map(n => E.kwGrade(all, n.kw).g >= 2), found = hits.filter(Boolean).length;
  const gridN = (st.grid || []).filter(Boolean).length;
  const cov = it.notions.length ? found / it.notions.length : 0.5, grid = gridN / PLAN_GRID.length;
  st.res = { hits, found, gridN };
  answerProd(en, 0.5 * cov + 0.5 * grid, { notions: cov, grille: grid }, Object.assign({}, st.v));
}
function claudeUrl(text) { return 'https://claude.ai/new?q=' + encodeURIComponent(String(text).slice(0, 5500)); }
function claudePrompt(en) { const p = claudePrompt0(en) + artMsg(en.it.s); return en.f === 'plan' ? p + codeLine(en.it.s, 'plan', en.it.sujet) : en.f === 'squelette' ? p + codeLine(en.it.s, 'partiel', '') : p; }
function claudePrompt0(en) {
  const it = en.it, st = en.st, sn = subj(it.s).nom;
  if (en.f === 'ecrit') return `Corrige ma réponse de cours (${sn}, ${chLabel(it.s, it.ch)}).\n\nQuestion : ${it.q}\n\nMa réponse : ${st.typed || "(je n'ai pas su répondre)"}\n\nRéponse de référence : ${it.a}. ${it.e}\n\nConsigne : corrige uniquement le fond. Dis d'abord si ma réponse est juste, incomplète ou fausse. Trois priorités au maximum. Termine par la règle à retenir en une phrase. Langage simple, sans métaphore.`;
  if (en.f === 'squelette') return `Corrige le squelette de mon raisonnement de cas pratique (${sn}).\n\nFaits : ${it.faits}\nQuestion : ${it.q}\n\nMa réponse :\n${it.fields.map(f => `- ${fieldN(f.k, it.s)} : ${st.v[f.k] || '(vide)'}`).join('\n')}\n\nCorrigé de la fiche :\n${it.fields.map(f => `- ${fieldN(f.k, it.s)} : ${f.a}`).join('\n')}\n\nConsigne : dis pour chaque étape si c'est juste, incomplet ou faux, puis trois priorités au maximum. Vérifie que je n'oublie aucune condition ni l'exception. Langage simple.`;
  if (en.f === 'conditions') return `Corrige ma liste de conditions (${sn}).\n\nQuestion : ${it.q}\n\nMa réponse : ${st.typed}\n\nConditions attendues : ${it.conds.map(c => c.t).join(' ; ')}${it.exc ? '\nException : ' + it.exc.t : ''}\n\nConsigne : dis ce qui manque ou ce qui est faux, puis la règle complète à retenir. Langage simple.`;
  if (en.f === 'plan') return `Corrige mon plan de dissertation (${sn}).\n\nSujet : « ${it.sujet} »\n\nMa problématique : ${st.v.pb || ''}\nI. ${st.v.I || ''}\n  A. ${st.v.IA || ''}\n  B. ${st.v.IB || ''}\nII. ${st.v.II || ''}\n  A. ${st.v.IIA || ''}\n  B. ${st.v.IIB || ''}\nRéférences prévues : ${st.v.refs || '(aucune)'}\n\nConsigne : note ce plan sur 20 comme un correcteur de faculté, puis trois priorités au maximum (problématique, titres qui répondent au sujet, règles et exceptions qui manquent). Ne me donne pas de plan tout fait. Langage simple.`;
  const refA = en.f === 'vf' ? `C'est ${it.vfv ? 'vrai' : 'faux'}.` : en.f === 'trou' ? (it.trA || []).join(' ou ') : en.f === 'classe' ? it.cats[it.c] : it.a;
  const qq = it.q || it.vf || it.x || it.tr;
  return `Explique-moi cette question de cours (${sn}, ${chLabel(it.s, it.ch)}).\n\nQuestion : ${qq}\n\nRéponse de référence : ${refA}. ${it.e || ''}\n\nCe que j'ai répondu : ${en.g === 3 ? 'juste' : en.g === 2 ? 'à moitié' : 'faux ou « je ne sais pas »'}.\n\nConsigne : explique en trois phrases pourquoi, ${artR(it.s) === 'non' ? "cite l'arrêt ou l'auteur qui compte s'il y en a un" : "donne le texte ou l'arrêt qui fonde la règle"}, puis pose-moi une question de contrôle différente. Langage simple, sans métaphore.`;
}
function footHtml(en) {
  const it = en.it;
  if (RVDEFS.FORMATS[en.f]) return RVDEFS.pied(en);
  if (en.f === 'calcul') return RVCALC.pied(en);
  const cont = `<button class="btn sc" data-act="next1" id="primary">Continuer <kbd>Entrée</kbd></button>`;
  if (en.f === 'core') return `<button class="btn sc" data-act="coreok" id="primary">J'ai lu, je commence</button>`;
  if (en.done) {
    const ask = ['ecrit', 'squelette', 'conditions', 'plan', 'qcm', 'vf', 'trou', 'rappel', 'classe'].includes(en.f) ? `<a class="btn ghost" href="${esc(claudeUrl(claudePrompt(en)))}" target="_blank" rel="noopener" data-act="askclaude">Faire corriger par Claude</a>` : '';
    return ask + cont;
  }
  if (en.f === 'qcm' || en.f === 'classe' || en.f === 'vf') return `<button class="btn quiet" data-act="idk">Je ne sais pas</button>`;
  if (en.f === 'trou' || en.f === 'ecrit') return `<button class="btn ghost" data-act="idk">Je ne sais pas</button><button class="btn sc" data-act="valid" id="primary">Valider</button>`;
  if (en.f === 'code') return `<button class="btn ghost" data-act="idk">Je ne trouve pas</button><button class="btn sc" data-act="valid" id="primary">Valider</button>`;
  if (en.f === 'rappel') return en.st.rev ? `<button class="btn ghost" data-act="self" data-g="1">Raté <kbd>1</kbd></button><button class="btn ghost" data-act="self" data-g="2">À moitié <kbd>2</kbd></button><button class="btn sc" data-act="self" data-g="3">Je savais <kbd>3</kbd></button>` : `<button class="btn sc" data-act="reveal" id="primary">Voir la réponse</button>`;
  if (en.f === 'squelette') return `<button class="btn sc" data-act="sqok" id="primary">Corriger</button>`;
  if (en.f === 'conditions') return `<button class="btn ghost" data-act="idk">Je ne sais pas</button><button class="btn sc" data-act="valid" id="primary">Corriger</button>`;
  if (en.f === 'plan') return (en.st.stage || 'write') === 'write' ? `<button class="btn sc" data-act="planok" id="primary">J'ai fini mon plan</button>` : `<button class="btn sc" data-act="plangrid" id="primary">Voir la correction</button>`;
  return cont;
}
function pickOpt(i) {
  const en = R.cur; if (!en || en.done) return; const o = en.st.opts[i]; if (!o || o.picked || o.off) return;
  o.picked = true; lastAct = Date.now(); en.st.pickT = o.t;
  if (o.ok) return answer(en.st.hint ? 2 : 3);
  if (!en.st.hint && !R.test) { en.st.hint = true; const wrong = en.st.opts.filter(x => !x.ok && !x.picked); if (wrong.length > 1) pick(wrong).off = true; return paintRun(); }
  answer(1);
}

/* ---------- Chrono et temps travaillé ---------- */
function startTick() { if (!tickH) tickH = setInterval(onTick, 1000); }
function stopTick() { if (tickH) clearInterval(tickH); tickH = null; }
function onTick() {
  if (document.hidden) return;
  if (VIEW === 'run' && R && R.wall && !R.ended && !SHEET && R.limit && runEl() >= R.limit) return endRun(false, true);
  let s = null, on = false;
  if (VIEW === 'run' && R && !R.ended && !SHEET) { on = Date.now() - lastAct < 180000; s = R.s || (R.cur && R.cur.it && R.cur.it.s) || null; }
  else if (VIEW === 'blank' && BL && !BL.paused && !BL.stage) { on = true; s = BL.s; }
  else if (VIEW === 'atelier' && P.atelier && P.atelier.stage === 'write' && P.atelier.run && !SHEET) { on = true; s = P.atelier.s; }
  else if (VIEW === 'jex' && RVJUI.tickSubject()) { on = Date.now() - lastAct < 180000; s = RVJUI.tickSubject(); }
  else if (VIEW === 'jeu') { on = RVJEUX.actif() && Date.now() - lastAct < 90000; s = RVJEUX.matiere(); }
  else if (VIEW !== 'run' && VIEW !== 'blank' && VIEW !== 'atelier' && VIEW !== 'jex') return stopTick();
  if (on) {
    addSec(1, s);
    if (VIEW === 'run') { R.sec++; if (R.limit && !R.wall && R.sec >= R.limit) return endRun(false, true); }
    else if (VIEW === 'atelier') { P.atelier.tick = (P.atelier.tick || 0) + 1; }
    else if (VIEW === 'jex' || VIEW === 'jeu') { /* temps compté par addSec */ }
    else { const now = Date.now(), d = BL.lt ? Math.max(1, Math.min(6 * 3600, Math.round((now - BL.lt) / 1000))) : 1; BL.lt = now; BL.sec += d; if (d > 1) addSec(d - 1, s); BL.u = now; const it = C.byId[BL.item]; if (it && BL.sec >= it.duree * 60 + 1800) { BL.paused = true; toast('Temps largement dépassé : chrono en pause.'); paintBlank(); } }
    if (BL && VIEW === 'blank' && Math.floor(BL.sec / 60) !== BLPM) { BLPM = Math.floor(BL.sec / 60); paintBlank(); }
    if (Date.now() - P.upd > 15000) saveP();
  }
  const c = document.getElementById('clk');
  if (c) { if (VIEW === 'run' && R) { c.textContent = clockTxt(); c.classList.toggle('warn2', clockWarn()); } else if (VIEW === 'blank' && BL) { const it = C.byId[BL.item]; c.textContent = fmtClock(it.duree * 60 - BL.sec); } }
  if (VIEW === 'jex') RVJUI.paintClock();
  const d = document.getElementById('tday'); if (d) d.textContent = "Aujourd'hui " + fmtMin(todaySec());
  const ac = document.getElementById('atclock'); if (ac && P.atelier) { ac.textContent = atClockTxt(P.atelier); ac.classList.toggle('warn2', atEl(P.atelier) > AFMT[P.atelier.fmt].m * 60000); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && P && C) saveNow(); }); /* rien à garder tant qu'aucun compte n'est ouvert */
window.addEventListener('pagehide', () => { if (P && C) saveNow(); });

/* ---------- Synchronisation iPhone et PC par un gist secret GitHub (même jeton que l'ancienne appli) ---------- */
/* Chaque compte a son jeton et ses fichiers : deux comptes sur le même GitHub ne se mélangent pas. */
const LSG = 'rl3-gh' + SFX, LSGI = 'rl3-gist' + SFX, LSGA = 'rl3-sync-at' + SFX;
const API = getLS('rl3-api') || 'https://api.github.com', GFILE = SFX ? `revisions-progression-${ACC}.json` : 'revisions-progression-v2.json', GFILE1 = SFX ? '' : 'revisions-l3-progression.json', GPACKS = SFX ? `revisions-cours-importes-${ACC}.json` : 'revisions-cours-importes.json';
const GH = () => getLS(LSG);
let syncing = false, syncAgain = false, syncMsg = '', syncTimer = 0;
async function gh(path, opt) {
  opt = opt || {};
  const headers = { Authorization: 'Bearer ' + GH(), Accept: 'application/vnd.github+json' };
  if (opt.body) headers['Content-Type'] = 'application/json';
  const r = await fetch(API + path, { method: opt.method || 'GET', body: opt.body, headers, cache: 'no-store' });
  if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
async function findGist(fresh) {
  const id = !fresh && getLS(LSGI); if (id) return id;
  for (let page = 1; page <= 3; page++) {
    const list = await gh(`/gists?per_page=100&page=${page}`);
    const g = list.find(x => x.files && x.files[GFILE]) || (GFILE1 && list.find(x => x.files && x.files[GFILE1]));
    if (g) { setLS(LSGI, g.id); return g.id; }
    if (list.length < 100) break;
  }
  return null;
}
function fromV1(o) {
  const add = E.blankP();
  Object.keys(o.cards || {}).forEach(id => { const c = E.fromLeitner(o.cards[id]); if (c) add.cards[id] = c; });
  const td = o.tdev || { old: (o.time && o.time.days) || {} };
  Object.keys(td).forEach(dv => { add.tdev['rl3-' + dv] = Object.assign({}, td[dv]); });
  return add;
}
/* Cours importés dans le gist : chiffrés avec le code d'accès, comme data.enc (PBKDF2-SHA-256 puis AES-GCM). Sans le code, illisibles.
   Lecture des deux formats : un fichier encore en clair (ancienne version) est relu, puis réécrit chiffré. */
const PENC_IT = 250000; let PKEY = null;
const b64e = u => { let x = ''; for (let i = 0; i < u.length; i += 0x8000) x += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(x); };
const b64d = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function packKey(salt) {
  const code = getLS(LSC) || (SFX ? null : getLS(OLD_C)); if (!code || !window.crypto || !crypto.subtle) return null;
  const sk = b64e(salt); if (PKEY && PKEY.sk === sk && PKEY.code === code) return PKEY.key;
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: PENC_IT, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  PKEY = { sk, code, key }; return key;
}
async function packsEnc(txt) {
  try {
    const salt = PKEY ? b64d(PKEY.sk) : crypto.getRandomValues(new Uint8Array(16)), key = await packKey(salt); if (!key) return null;
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(txt)));
    return JSON.stringify({ rvenc: 1, it: PENC_IT, s: b64e(salt), i: b64e(iv), c: b64e(ct) });
  } catch (e) { return null; }
}
/* → { plain, enc } ; { fail: true } si le fichier est chiffré mais illisible avec ce code */
async function packsDec(txt) {
  let o = null; try { o = JSON.parse(txt); } catch (e) { return { plain: txt, enc: false }; }
  if (!o || o.rvenc !== 1) return { plain: txt, enc: false };
  try { const key = await packKey(b64d(o.s)); if (!key) return { fail: true }; return { plain: new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(o.i) }, key, b64d(o.c))), enc: true }; }
  catch (e) { return { fail: true }; }
}
/* Résumé écrit dans la synchro pour le widget de l'iPhone et le cockpit (E.summary). S'il échoue, la synchro part sans lui. */
function syncView() {
  try { return E.summary(ctxNow(), { qgoal: qgoal(), goal: P.goal && P.goal.v === 6 ? P.goal : null, ser: streak() }); }
  catch (e) { return undefined; }
}
const busy = () => VIEW === 'run' || VIEW === 'blank' || VIEW === 'jeu' || (VIEW === 'jex' && !!RVJUI.tickSubject());
async function syncNow(manual) {
  if (!GH() || !P || !C) return;
  if (syncing || busy()) { syncAgain = true; return; }
  if (!navigator.onLine) { if (manual) toast('Pas de réseau : la synchro se fera au retour du réseau.'); return; }
  syncing = true; let pulled = false;
  try {
    let id = await findGist(), g = null;
    if (id) { try { g = await gh('/gists/' + id); } catch (e) { if (e.status === 404) { delLS(LSGI); id = await findGist(true); if (id) g = await gh('/gists/' + id); } else throw e; } }
    const read = async f => (!f ? null : f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content);
    let remote = null, old = null, rpTxt = null;
    if (g) {
      try { remote = JSON.parse((await read(g.files[GFILE])) || 'null'); } catch (e) { remote = null; }
      try { rpTxt = await read(g.files[GPACKS]); } catch (e) { rpTxt = null; }
      if (GFILE1 && !P.mig.gist1 && g.files[GFILE1]) { try { old = JSON.parse((await read(g.files[GFILE1])) || 'null'); } catch (e) { old = null; } }
    }
    if (busy()) { syncAgain = true; return; }
    if (old && old.v === 1 && old.cards) { P = E.merge(P, fromV1(old)); pulled = true; }
    if (g) P.mig.gist1 = P.mig.gist1 || Date.now();
    const art0 = JSON.stringify(P.settings.art || {});
    if (remote && remote.v === 2 && remote.cards) { P = E.merge(P, remote); pulled = true; }
    let rpPlain = rpTxt, rpEnc = false, packsLocked = false;
    if (rpTxt) { const d = await packsDec(rpTxt); if (d.fail) packsLocked = true; else { rpPlain = d.plain; rpEnc = d.enc; } }
    if (busy()) { syncAgain = true; return; }
    let rpacks = null; try { rpacks = JSON.parse(rpPlain || 'null'); } catch (e) { rpacks = null; }
    const live = pk => !((P.gone['pack:' + pk.id] || 0) > (pk._at || 0));
    const byId = {}; (packsLocked ? [] : Array.isArray(rpacks) ? rpacks : []).concat(USERPACKS).forEach(pk => { if (!pk || !pk.id || !live(pk)) return; const c = byId[pk.id]; if (!c || (+pk.version || 0) > (+c.version || 0) || ((+pk.version || 0) === (+c.version || 0) && (pk._at || 0) >= (c._at || 0))) byId[pk.id] = pk; });
    const mergedPacks = Object.values(byId), mpTxt = JSON.stringify(mergedPacks);
    if (!packsLocked && mpTxt !== JSON.stringify(USERPACKS)) { USERPACKS = mergedPacks; try { await saveUserPacks(); } catch (e) {} buildContent(); pulled = true; }
    else if (ME.articles && art0 !== JSON.stringify(P.settings.art || {})) buildContent();
    if (pulled) { syncGroupDates(); P.goal = null; saveNow(); }
    const out = Object.assign({}, P); delete out.goal; delete out.curBlank; out.vue = syncView();
    const body = JSON.stringify(out);
    const files = { [GFILE]: { content: body } };
    if (!packsLocked && (mergedPacks.length || rpTxt) && (mpTxt !== rpPlain || !rpEnc)) { const enc = await packsEnc(mpTxt); files[GPACKS] = { content: enc || mpTxt }; }
    if (!id) { const ng = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: `Révisions : progression${SFX ? ' de ' + ME.nom : ''} (synchro iPhone et PC)`, public: false, files }) }); setLS(LSGI, ng.id); }
    else await gh('/gists/' + id, { method: 'PATCH', body: JSON.stringify({ files }) });
    setLS(LSGA, String(Date.now())); syncMsg = packsLocked ? 'cours importés chiffrés avec un autre code : ils ne sont pas synchronisés.' : '';
    if (manual) toast('Synchronisé.');
  } catch (e) {
    syncMsg = e.status === 401 ? 'Jeton refusé : vérifie-le, ou crée-en un nouveau.' : (e.status === 403 || e.status === 404) ? 'Jeton sans le droit « gist » : recrée-le en cochant « gist ».' : 'Synchro impossible pour le moment : nouvel essai plus tard.';
    if (manual) toast(syncMsg, 4000);
  } finally {
    syncing = false;
    if (!busy() && ((pulled && /^(arene|today|progress|subjects|subject|chapter|end|blanks)$/.test(VIEW)) || (manual && VIEW === 'settings'))) render();
    else { const el = document.getElementById('syncst'); if (el) el.textContent = syncLine(); }
    if (syncAgain) { syncAgain = false; syncSoon(); }
  }
}
function syncSoon(ms) { if (!GH()) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(false), ms || 1500); }
window.addEventListener('online', () => syncSoon(500));
document.addEventListener('visibilitychange', () => { if (!document.hidden && P && Date.now() - (+getLS(LSGA) || 0) > 60000) syncSoon(800); });
function lastSyncTxt() { const t = +getLS(LSGA); if (!t) return ''; const d = new Date(t); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
function syncLine() {
  if (!GH()) return 'Synchro iPhone et PC désactivée : Réglages.';
  if (syncMsg) return 'Synchro : ' + syncMsg;
  const t = +getLS(LSGA); if (!t) return 'Synchro : en attente.';
  const m = Math.round((Date.now() - t) / 60000);
  return 'Synchronisé ' + (m < 1 ? "à l'instant" : m < 60 ? 'il y a ' + m + ' min' : 'le ' + lastSyncTxt()) + '.';
}


/* ---------- Import et export ---------- */
function readFile(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(f); }); }
function previewPack(text) {
  let obj = null;
  try { obj = JSON.parse(String(text).trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch (e) { return toast('Ce n\'est pas du JSON valide : vérifie que le fichier est complet.', 4000); }
  IMP = { raw: obj, rep: E.checkPack(obj) }; VIEW = 'add'; render(); window.scrollTo(0, 0);
}
async function importPack() {
  if (!IMP || !IMP.rep.ok) return;
  const raw = Object.assign({}, IMP.raw, { _at: Date.now() }), id = IMP.rep.pack.id;
  if (BUILTIN && BUILTIN.packs.some(p => p.id === id)) return toast('Cet id de pack est réservé au contenu intégré : change l\'id du pack.', 4000);
  USERPACKS = USERPACKS.filter(p => p.id !== id).concat([raw]);
  try { await saveUserPacks(); } catch (e) { return toast('Enregistrement impossible sur cet appareil.'); }
  const first = IMP.rep.subjects[0] || null; IMP = null; syncSoon();
  buildContent(); applySeeds(); syncGroupDates(); P.goal = null; saveP();
  toast('Pack importé.');
  if (first) { SUBJ = first.id; VIEW = 'subject'; TAB = 'subjects'; } else { VIEW = 'subjects'; TAB = 'subjects'; }
  render();
}
function packOfSubject(s) {
  /* On exporte le contenu d'origine, numéros d'articles compris */
  const sj = subj(s), its = itemsOf(s, i => !i.grp).map(i => C.art.brut[i.id] || i).concat(C.art.cote[s] || []);
  const toPack = i => {
    const o = { id: i.id, type: i.type, matiere: i.s, chapitre: i.ch || undefined, source: i.src || undefined };
    if (i.type === 'notion') Object.assign(o, { titre: i.t, question: i.q, reponse: i.a, leurres: i.l, explication: i.e, vf: i.vf ? { enonce: i.vf, vrai: i.vfv } : undefined, trou: i.tr ? { phrase: i.tr, reponses: i.trA } : undefined, mots_cles: i.kw || undefined });
    if (i.type === 'classement') Object.assign(o, { serie: i.set, consigne: i.cons, categories: i.cats, enonce: i.x, bonne: i.c, explication: i.e });
    if (i.type === 'conditions') Object.assign(o, { question: i.q, conditions: i.conds.map(c => ({ libelle: c.t, mots_cles: c.kw })), exception: i.exc ? { libelle: i.exc.t, mots_cles: i.exc.kw } : undefined, explication: i.e });
    if (i.type === 'squelette') { const ch = {}; i.fields.forEach(f => { ch[f.k] = { attendu: f.a, mots_cles: f.kw }; }); Object.assign(o, { faits: i.faits, question: i.q, minutes: i.min, champs: ch, explication: i.e }); }
    if (i.type === 'plan') Object.assign(o, { sujet: i.sujet, minutes: i.min, reference: { problematique: i.ref.pb, I: i.ref.I, IA: i.ref.IA, IB: i.ref.IB, II: i.ref.II, IIA: i.ref.IIA, IIB: i.ref.IIB }, notions: i.notions.map(n => ({ libelle: n.t, mots_cles: n.kw })), pieges: i.pieges, explication: i.e });
    if (i.type === 'examen') Object.assign(o, { titre: i.titre, format: i.format, duree: i.duree, sujet: i.sujet, etapes: i.etapes.map(e => ({ libelle: e.t, minutes: e.min })), grille: i.grille, corrige: i.corrige || undefined, consignes: i.consignes || undefined });
    return JSON.parse(JSON.stringify(o));
  };
  return { format: 'revision-pack-1', id: 'export-' + s, titre: sj.nom, version: 1, auteur: name(), matieres: [{ id: s, nom: sj.nom, court: sj.court, chapitres: (sj.chapBrut || sj.chapters).map(c => ({ id: c.id, code: c.code, titre: c.t, noyau: c.noyau, pieges: c.pieges, tableau: c.tableau })), examen: P.exams[s] ? { date: P.exams[s].date, format: P.exams[s].format, duree: P.exams[s].duree, label: P.exams[s].label } : undefined }], items: its.map(toPack) };
}
function exportProgress() { return JSON.stringify(Object.assign({}, P, { exportedAt: Date.now(), dev: DEV })); }
function importProgress(text) {
  const raw = String(text || '').trim(); if (!raw) return toast('Rien à importer.');
  let o = null;
  try { o = JSON.parse(raw); } catch (e) { try { o = JSON.parse(decodeURIComponent(escape(atob(raw.replace(/\s+/g, ''))))); } catch (e2) { o = null; } }
  if (!o) return toast('Code ou fichier illisible : recopie-le en entier.', 3500);
  const both = x => { const ep = Math.max(+P.epoch || 0, +x.epoch || 0); return E.merge(Object.assign({}, P, { epoch: ep }), Object.assign({}, x, { epoch: ep })); };
  if (o.v === 2 && o.cards) P = both(o);
  else if (o.v === 1 && o.cards) P = both(fromV1(o)); else return toast('Ce code ne vient pas de l\'appli.', 3500);
  if (ME.articles) buildContent(); /* le choix des matières où les numéros comptent peut venir de l'autre appareil */
  P.goal = null; saveNow(); toast('Progressions fusionnées.'); VIEW = 'today'; TAB = 'today'; render(); syncSoon();
}
async function addSources(files, s) {
  let n = 0;
  for (const f of files) {
    const rec = { id: uid('src'), s, name: f.name, type: f.type || '', size: f.size, at: Date.now(), blob: f, compte: ACC };
    try { await IDB.put('sources', rec); SOURCES.push(rec); n++; } catch (e) { toast('Impossible de ranger « ' + f.name + ' » : stockage refusé.', 4000); }
  }
  if (n) toast(pl(n, 'source rangée', 'sources rangées') + '.');
  SUBJ = s; VIEW = 'subject'; TAB = 'subjects'; render();
}
async function ensureSubject(selId, newName) {
  if (selId !== '__new') return selId;
  const nm = (newName || '').trim(); if (!nm) { toast('Donne un nom à la nouvelle matière.'); return null; }
  return createSubject(nm, '', 'cas');
}
async function createSubject(nm, date, fmt) {
  let id = 'u-' + E.norm(nm).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24); if (!id || id === 'u-') id = uid('u-');
  if (C.subjects[id]) id += '-' + Math.random().toString(36).slice(2, 5);
  const pk = { format: 'revision-pack-1', id: 'pack-' + id, titre: nm, version: 1, _at: Date.now(), matieres: [{ id, nom: nm, court: nm.length > 16 ? nm.slice(0, 15) + '.' : nm, chapitres: [] }], items: [] };
  USERPACKS.push(pk); await saveUserPacks(); buildContent();
  P.exams[id] = { u: Date.now(), label: date ? 'Examen' : '', date: date || '', format: fmt || 'cas', duree: fmt === 'qcm' ? 60 : 180 };
  saveP(); return id;
}
async function openSource(id) {
  const x = SOURCES.find(y => y.id === id); if (!x) return;
  if (typeof x.text === 'string') { SHEET = { k: 'src', name: x.name, url: URL.createObjectURL(new Blob([x.text], { type: 'text/plain' })), html: `<div class="sujet small">${esc(x.text)}</div>` }; return render(); }
  const url = URL.createObjectURL(x.blob);
  let html = '<p class="small mut">Aperçu impossible pour ce type de fichier : utilise « Ouvrir à part ».</p>';
  if (/^image\//.test(x.type)) html = `<p class="tiny soft">Image</p><div style="text-align:center"><span class="hide"></span></div>`;
  if (/pdf/.test(x.type)) html = `<p class="small mut">PDF de ${Math.max(1, Math.round(x.size / 1024))} Ko. « Ouvrir à part » l'affiche en entier.</p>`;
  SHEET = { k: 'src', name: x.name, url, html }; render();
  if (/^image\//.test(x.type)) { const box = APP.querySelector('.sheet .box div[style]'); if (box) { const im = new Image(); im.src = url; im.alt = x.name; im.style.maxWidth = '100%'; im.style.borderRadius = '10px'; box.appendChild(im); } }
}

/* ---------- Événements ---------- */
APP.addEventListener('click', async ev => {
  const jb = ev.target.closest('[data-j]'); if (jb) { lastAct = Date.now(); return RVJEUX.clic(jb); }
  const ab = ev.target.closest('[data-ar]'); if (ab) { lastAct = Date.now(); if (SHEET && VIEW !== 'run') { SHEET = null; render(); } /* une vidéo lancée depuis une feuille ne reste pas derrière elle */ return RVARENE.clic(ab); }
  const atb = ev.target.closest('[data-at]'); if (atb) { lastAct = Date.now(); return RVART.clic(atb); }
  const db = ev.target.closest('[data-df]'); if (db) { lastAct = Date.now(); return RVDEFS.clic(db); }
  const cb = ev.target.closest('[data-ca]'); if (cb) { lastAct = Date.now(); return RVCALC.clic(cb); }
  const tb = ev.target.closest('[data-tab]');
  if (tb) { TAB = tb.dataset.tab; VIEW = TAB; SHEET = null; IMP = null; window.scrollTo(0, 0); return render(); }
  const t = ev.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act; lastAct = Date.now();
  if (t.tagName === 'INPUT' && t.type === 'file') return;
  switch (a) {
    case 'unlock': return unlock();
    case 'reload': return location.reload();
    case 'next': return startNext(t.dataset.s);
    case 'size': P.settings.size = +t.dataset.z; P.goal = null; saveP(); return render();
    case 'qgoal': SHEET = { k: 'qgoal' }; return render();
    case 'flag': SHEET = { k: 'flag', id: t.dataset.id, at: VIEW === 'run' ? Date.now() : 0 }; return VIEW === 'run' ? paintRun() : render();
    case 'flagsave': { const it = C.byId[SHEET.id], w = (APP.querySelector('input[name=flagw]:checked') || {}).value || 'aut', txt = ((document.getElementById('flagt') || {}).value || '').trim(); P.flags = P.flags || []; P.flags.push({ id: uid('f'), item: SHEET.id, s: it ? it.s : '', why: w, txt, at: Date.now(), u: Date.now() }); saveP(); syncSoon(); unSheet(); toast('Signalée. La liste est dans Réglages, prête à copier pour Claude.', 3200); return VIEW === 'run' ? paintRun() : render(); }
    case 'flagdel': P.gone[t.dataset.id] = Date.now(); P.flags = (P.flags || []).filter(f => f.id !== t.dataset.id); saveP(); syncSoon(); return render();
    case 'flagclear': (P.flags || []).forEach(f => { P.gone[f.id] = Date.now(); }); P.flags = []; saveP(); syncSoon(); toast('Liste vidée.'); return render();
    case 'flagcopy': return copyText(flagPrompt(), 'Liste copiée : colle-la dans Claude.');
    case 'qcmbask': SHEET = { k: 'qcmbask', s: t.dataset.s, ch: t.dataset.ch || null }; return render();
    case 'qcmbgo': SHEET = null; return startQcmBlanc(t.dataset.s, +t.dataset.n, +t.dataset.min, t.dataset.ch);
    case 'qgoalset': return setQGoal(+t.dataset.v);
    case 'qgoalsave': { const v = +(document.getElementById('qgv').value || 0); if (!(v > 0)) return toast('Un nombre de questions, ou « Auto ».'); return setQGoal(v); }
    case 'weak': return startWeak();
    case 'more': return startPractice(t.dataset.s);
    case 'errors': return t.dataset.s ? startErrors(t.dataset.s) : byApp(() => startErrors());
    case 'subject': SUBJ = t.dataset.s; VIEW = 'subject'; TAB = 'subjects'; window.scrollTo(0, 0); return render();
    case 'chapter': CHAP = t.dataset.ch; VIEW = 'chapter'; window.scrollTo(0, 0); return render();
    case 'add': IMP = null; VIEW = 'add'; return render();
    case 'subjround': return startMix(SUBJ, null, size(), 'Réviser · ' + court(SUBJ));
    case 'subjwrite': return startWrite(SUBJ, null);
    case 'chround': return startMix(SUBJ, CHAP, size(), 'Chapitre · ' + chLabel(SUBJ, CHAP));
    case 'chwrite': return startWrite(SUBJ, CHAP);
    case 'chtest': return startTest(SUBJ, CHAP);
    case 'chprod': return startProd(SUBJ, t.dataset.k, prodN(t.dataset.k), CHAP);
    case 'prodstart': return startProd(t.dataset.s || SUBJ, t.dataset.k, prodN(t.dataset.k));
    case 'classe': return startClasse(SUBJ, t.dataset.set);
    case 'blanks': VIEW = 'blanks'; return render();
    case 'blankask': SHEET = { k: 'blankask', id: t.dataset.id }; return render();
    case 'blankgo': return startBlank(t.dataset.id);
    case 'blanksched': SHEET = { k: 'blanksched', id: t.dataset.id }; return render();
    case 'blankschedok': { const d = document.getElementById('bsd').value; if (!d) return toast('Choisis une date.'); const it = C.byId[t.dataset.id]; P.sched.push({ id: uid('sc'), s: it.s, item: it.id, day: d, u: Date.now() }); saveP(); SHEET = null; toast('Prévu le ' + E.fmtDay(E.dayOf(d), { weekday: 'long' }) + '.'); return render(); }
    case 'corrige': SHEET = { k: 'corrige', id: t.dataset.id }; return render();
    case 'blankpause': BL.paused = true; saveP(); return paintBlank();
    case 'blankresume': BL.paused = false; BL.lt = Date.now(); lastAct = Date.now(); startTick(); return paintBlank();
    case 'blankquit': SHEET = { k: 'blankquit' }; return paintBlank();
    case 'blankabandon': P.gone[BL.id] = Date.now(); P.blanks = P.blanks.filter(b => b.id !== BL.id); P.curBlank = null; BL = null; SHEET = null; saveNow(); syncSoon(); VIEW = 'today'; TAB = 'today'; return render();
    case 'blankdone': BL.stage = 'grid'; BL.paused = true; saveP(); return paintBlank();
    case 'blankgrid': { APP.querySelectorAll('[data-grid]').forEach(x => { BL.grid[+x.dataset.grid] = x.checked; }); BL.stage = 'after'; BL.done = true; BL.u = Date.now(); const it = C.byId[BL.item]; const g = blankGrid(it); P.prod.push({ id: uid('p'), item: it.id, type: 'examen', s: it.s, at: Date.now(), day: KEY(), sec: BL.sec, score: g.length ? BL.grid.filter(Boolean).length / g.length : 0.5, parts: { grille: g.length ? BL.grid.filter(Boolean).length / g.length : 0.5 }, u: Date.now() }); P.curBlank = null; saveNow(); return paintBlank(); }
    case 'blanknote': { const it0 = C.byId[BL.item]; if (it0 && it0.grp) { const vs = it0.parts.map((pid, j) => { const el = document.getElementById('bnote' + j), raw = el ? String(el.value).replace(',', '.').trim() : ''; return raw === '' ? null : parseFloat(raw); }); if (vs.every(x => x == null) || vs.some(x => x != null && !(x >= 0 && x <= 20))) return toast('Une note entre 0 et 20 pour chaque partie notée.'); P.notes = P.notes.filter(n => n.blank !== BL.id); it0.parts.forEach((pid, j) => { if (vs[j] == null || !C.byId[pid]) return; P.notes.push({ id: uid('n'), s: C.byId[pid].s, label: `${it0.titre} · partie ${j + 1}`, note: vs[j], kind: 'blanc', blank: BL.id, date: KEY(), u: Date.now() }); }); saveP(); syncSoon(); return toast('Notes enregistrées : elles comptent dans l\'estimation.'); }
      const v = parseFloat(String(document.getElementById('bnote').value).replace(',', '.')); if (!(v >= 0 && v <= 20)) return toast('Une note entre 0 et 20.'); const it = C.byId[BL.item]; P.notes = P.notes.filter(n => n.blank !== BL.id); P.notes.push({ id: uid('n'), s: it.s, label: 'Examen blanc · ' + it.titre, note: v, kind: 'blanc', blank: BL.id, date: KEY(), u: Date.now() }); saveP(); syncSoon(); return toast('Note enregistrée : elle compte dans l\'estimation.'); }
    case 'copyblank': if (t.tagName === 'BUTTON') { ev.preventDefault(); return copyText(blankPrompt(C.byId[BL.item]), 'Demande copiée : colle-la dans Claude avec tes photos.'); } copyText(blankPrompt(C.byId[BL.item]), 'Demande copiée aussi.'); return;
    case 'blankexit': BL = null; VIEW = 'today'; TAB = 'today'; syncSoon(); return render();
    case 'exedit': SHEET = { k: 'exedit' }; return render();
    case 'exsave': {
      const ex = Object.assign({}, P.exams[SUBJ] || {}), v = id => (document.getElementById(id).value || '').trim();
      Object.assign(ex, { label: v('exl'), date: v('exd'), format: v('exf'), duree: +v('exdu') || '', minutes: +v('exm') || '', debut: v('exb'), fond: v('exfo'), methode: v('exme'), u: Date.now() });
      if (ex.compo) { ex.compo = ex.compo.map(c => Object.assign({}, c)); APP.querySelectorAll('[data-compo]').forEach(x => { const n = String(x.value).replace(',', '.').trim(); ex.compo[+x.dataset.compo].note = n === '' ? null : +n; }); }
      P.exams[SUBJ] = ex; const pa = partners(SUBJ); if (ex.date && pa.length) { pa.forEach(x => { P.exams[x] = Object.assign({}, C.subjects[x].examen || {}, P.exams[x] || {}, { date: ex.date, u: ex.u }); }); }
      P.goal = null; saveP(); syncSoon(); SHEET = null; toast(ex.date && pa.length ? `Examen enregistré. Même date pour ${pa.map(x => subj(x).nom).join(', ')} : épreuve commune.` : 'Examen enregistré.'); return render();
    }
    case 'noteadd': SHEET = { k: 'noteadd', s: t.dataset.s }; return render();
    case 'notesave': { const v = parseFloat(String(document.getElementById('nn').value).replace(',', '.')), l = document.getElementById('nl').value.trim(), k = document.getElementById('nk').value; if (!(v >= 0 && v <= 20)) return toast('Une note entre 0 et 20.'); P.notes.push({ id: uid('n'), s: SHEET.s, label: l || 'Note', note: v, kind: k === 'blanc' ? 'blanc' : 'reelle', memeFormat: k !== 'reelle2', date: KEY(), u: Date.now() }); saveP(); syncSoon(); SHEET = null; return render(); }
    case 'notedel': P.gone[t.dataset.id] = Date.now(); P.notes = P.notes.filter(n => n.id !== t.dataset.id); saveP(); syncSoon(); return render();
    case 'archive': SHEET = { k: 'archive' }; return render();
    case 'archiveok': P.archived[SUBJ] = Date.now(); P.goal = null; saveP(); syncSoon(); SHEET = null; VIEW = 'subjects'; return render();
    case 'unarchive': P.archived[t.dataset.s] = -Date.now(); P.goal = null; saveP(); syncSoon(); return render();
    case 'export-subj': download(`pack-${SUBJ}-${KEY()}.json`, JSON.stringify(packOfSubject(SUBJ), null, 1)); return toast('Pack exporté.');
    case 'claudepack': { const txt = packPrompt(VIEW === 'subject' ? SUBJ : null); await copyText(txt, 'Demande copiée : joins ton cours dans Claude.'); window.open(claudeUrl(txt), '_blank', 'noopener'); return; }
    case 'imppaste': return previewPack(document.getElementById('imptxt').value);
    case 'impok': return importPack();
    case 'impcancel': IMP = null; return render();
    case 'srctext': { const txt = document.getElementById('srctxt').value; if (!txt.trim()) return toast('Colle d\'abord un texte.'); const s = await ensureSubject(document.getElementById('srcs').value, document.getElementById('srcnew').value); if (!s) return; const rec = { id: uid('src'), s, name: (document.getElementById('srcname').value || '').trim() || 'Notes du ' + E.fmtDay(T()), type: 'text/plain', size: txt.length, at: Date.now(), text: txt }; try { await IDB.put('sources', rec); SOURCES.push(rec); toast('Texte rangé.'); } catch (e) { return toast('Stockage refusé sur cet appareil.'); } SUBJ = s; VIEW = 'subject'; return render(); }
    case 'newsubj': { const nm = document.getElementById('nsnom').value.trim(); if (!nm) return toast('Donne un nom à la matière.'); const id = await createSubject(nm, document.getElementById('nsdate').value, document.getElementById('nsfmt').value); SUBJ = id; VIEW = 'subject'; toast('Matière créée.'); return render(); }
    case 'srcopen': return openSource(t.dataset.id);
    case 'srcdel': { try { await IDB.del('sources', t.dataset.id); } catch (e) {} SOURCES = SOURCES.filter(x => x.id !== t.dataset.id); toast('Source retirée.'); return render(); }
    case 'packdel': { P.gone['pack:' + t.dataset.id] = Date.now(); USERPACKS = USERPACKS.filter(p => p.id !== t.dataset.id); await saveUserPacks(); buildContent(); P.goal = null; saveP(); syncSoon(); toast('Pack retiré.'); return render(); }
    case 'syncon': { const v = (document.getElementById('tok').value || '').trim(); if (!/^(ghp_|github_pat_)[A-Za-z0-9_]{20,}$/.test(v)) return toast('Ce n\'est pas un jeton GitHub : il commence par ghp_.'); setLS(LSG, v); syncMsg = ''; toast('Synchro en cours…'); render(); return syncNow(true); }
    case 'syncnow': return syncNow(true);
    case 'syncoff': delLS(LSG); delLS(LSGI); delLS(LSGA); syncMsg = ''; render(); return toast('Synchro désactivée sur cet appareil.');
    case 'bklist': { let b = {}; try { b = (await IDB.get('kv', kv('backups'))) || {}; } catch (e) {} const ks = Object.keys(b).sort().reverse(), box = document.getElementById('bklist'); if (box) box.innerHTML = ks.length ? ks.map(k => `<div class="row sb small" style="padding:4px 0"><span>${esc(E.fmtDay(E.dayOf(k), { weekday: 'long', month: 'long' }))}</span><button class="btn ghost" data-act="bkrestore" data-d="${esc(k)}">Récupérer</button></div>`).join('') : '<p class="small mut">Aucune sauvegarde pour l\'instant : la première est faite 6 secondes après l\'ouverture de l\'appli.</p>'; return; }
    case 'bkrestore': { let b = {}; try { b = (await IDB.get('kv', kv('backups'))) || {}; } catch (e) {} return importProgress(b[t.dataset.d]); }
    case 'pexport': download(`revisions-progression-${KEY()}.json`, exportProgress()); return toast('Progression exportée.');
    case 'pcopy': return copyText(btoa(unescape(encodeURIComponent(exportProgress()))), 'Code copié : colle-le sur l\'autre appareil.');
    case 'pimp': return importProgress(document.getElementById('pimp').value);
    case 'lock': delLS(LSC); if (!SFX) delLS(OLD_C); try { await IDB.del('kv', kv('builtin')); } catch (e) {} return location.reload();
    case 'dates': SHEET = { k: 'dates' }; return render();
    case 'datesok': { APP.querySelectorAll('[data-date]').forEach(i => { const s = i.dataset.date, ex = P.exams[s] || {}; if ((ex.date || '') !== i.value) P.exams[s] = Object.assign({}, subj(s).examen || {}, ex, { date: i.value, u: Date.now() }); }); syncGroupDates(); P.goal = null; saveP(); syncSoon(); SHEET = null; toast('Dates enregistrées : le programme est recalculé.'); return render(); }
    case 'compte': return openCompte(t.dataset.id);
    case 'comptes': if (P && C) saveNow(); return comptesView();
    case 'fini': P.fini[SUBJ] = Date.now(); P.goal = null; saveP(); syncSoon(); toast(`${court(SUBJ)} : finie, elle sort du programme.`); return render();
    case 'pasfini': P.fini[t.dataset.s || SUBJ] = -Date.now(); P.goal = null; saveP(); syncSoon(); toast('Remise au programme.'); return render();
    case 'reset1': document.getElementById('r1').classList.add('hide'); document.getElementById('r2').classList.remove('hide'); return;
    case 'reset2': { const keep = P.settings, gist1 = P.mig && P.mig.gist1; const fini = P.fini || {}; P = E.blankP(); P.epoch = Date.now(); P.settings = keep; P.fini = fini; P.mig = { rl3: -1, n10: 1, notes: 1, sched: 1, gist1: gist1 || 1, fini35: 1 }; Object.values(C.subjects).forEach(sj => { const ex = (C.seed.exams && C.seed.exams[sj.id]) || sj.examen; if (ex) P.exams[sj.id] = Object.assign({ u: 0 }, JSON.parse(JSON.stringify(ex))); }); saveNow(); toast('Progression effacée.'); VIEW = 'today'; TAB = 'today'; return render(); }
    case 'closesheet': unSheet(); return VIEW === 'run' ? paintRun() : VIEW === 'blank' ? paintBlank() : render();
    case 'closesheet-bg': if (ev.target === t) { unSheet(); return VIEW === 'run' ? paintRun() : VIEW === 'blank' ? paintBlank() : render(); } return;
    /* séance */
    case 'quick': return startQuick();
    case 'blocswitch': blocSwitch(); if (VIEW === 'end' && LASTEND && P.bloc) LASTEND.blocN = P.bloc.n; return render();
    case 'blocback': blocBack(); return render();
    case 'bloc60': P.settings.bloc = 60; P.goal = null; saveP(); syncSoon(); toast('Blocs d\'1 h.'); return render();
    case 'bloc60no': P.settings.bloc60no = 1; saveP(); return render();
    case 'tensions': SUBJ = t.dataset.s; VIEW = 'tensions'; TAB = 'subjects'; window.scrollTo(0, 0); return render();
    case 'tensround': return startTensions(t.dataset.s, t.dataset.ch || null);
    case 'atelier': SUBJ = t.dataset.s || SUBJ || 'cs'; VIEW = 'atelier'; TAB = 'subjects'; window.scrollTo(0, 0); render(); return startTick();
    case 'atfmt': P.settings.atfmt = t.dataset.f; saveP(); return render();
    case 'atmix': P.settings.atmix = t.dataset.v === '1'; saveP(); return render();
    case 'atles': { const c = t.dataset.ch; ATL.has(c) ? ATL.delete(c) : ATL.add(c); return render(); }
    case 'atdraw': return atDraw(SUBJ || 'cs');
    case 'atown': { const v = ((document.getElementById('atown') || {}).value || '').trim(); if (!v) return toast("Tape d'abord ton sujet."); return atStart(SUBJ || 'cs', v, null); }
    case 'atpause': { const A = P.atelier; if (!A) return; if (A.run) { A.acc += Date.now() - A.t0; A.run = false; } else { A.t0 = Date.now(); A.run = true; startTick(); } A.u = Date.now(); saveP(); return render(); }
    case 'atpaper': { const A = P.atelier; if (!A) return; A.paper = t.dataset.v === '1'; saveP(); return render(); }
    case 'atdrop': if (P.atelier) P.atelier.dropAsk = true; return render();
    case 'atdropno': if (P.atelier) P.atelier.dropAsk = false; return render();
    case 'atdropok': if (P.atelier) P.atelier.stage = 'done'; saveP(); return render();
    case 'atsend': return atSend();
    case 'atcopy': if (P.atelier) await copyText(atPrompt(P.atelier), 'Copié : colle-le dans une conversation du projet L3.'); return;
    case 'atnew': if (P.atelier) P.atelier.stage = 'done'; saveP(); return render();
    case 'atcorr': { const A = P.atelier, txt0 = (document.getElementById('atcorr') || {}).value, tm = applyTemps(txt0), r = parseCorr(txt0), ok = r.filter(x => !x.err), er = document.getElementById('aterr');
      if (!r.length && tm) { render(); return toast(tmTxt(tm)); }
      if (!r.length) { if (er) er.textContent = 'Aucune ligne RV-CORR trouvée : copie bien la fin de la correction de Claude.'; return; }
      if (!ok.length) { if (er) er.textContent = 'Ligne illisible : ' + r[0].raw; return; }
      const c = ok.find(x => A && x.s === A.s) || ok[0]; if (A && !c.suj) c.suj = A.suj;
      const res = saveCorr(c, A ? A.id : null); if (A) { A.stage = 'done'; A.noteId = res.n.id; } saveP(); render(); return toast(corrToast(res) + (tm ? ' · ' + tmTxt(tm) : ''), tm ? 4000 : undefined); }
    case 'corrpaste': SHEET = { k: 'corrpaste' }; return render();
    case 'atsync': { try { window.open(ATELIER_URL, '_blank', 'noopener'); } catch (e) {} return copyText(appSnap(), 'Progression copiée : dans l\'atelier, colle-la dans le champ de la vue Progrès.'); }
    case 'atpull': { let txt = ''; try { txt = await navigator.clipboard.readText(); } catch (e) { SHEET = { k: 'corrpaste' }; render(); return toast('Lecture du presse-papiers refusée : colle les notes ici.'); }
      const tm = applyTemps(txt), r = parseCorr(txt), ok = r.filter(x => !x.err);
      if (!ok.length && tm) { render(); return toast(tmTxt(tm)); }
      if (!ok.length) return toast('Rien à récupérer : dans l\'atelier, appuie sur « Envoyer à l\'appli » d\'abord.', 4000);
      const res = ok.map(c => saveCorr(c, null)), nn = res.filter(x => !x.dup).length; render();
      return toast((!nn ? 'Ces notes étaient déjà enregistrées.' : nn === 1 ? '1 nouvelle note enregistrée.' : nn + ' nouvelles notes enregistrées.') + (tm ? ' ' + tmTxt(tm) + '.' : ''), tm ? 4000 : undefined); }
    case 'appsnap': return copyText(appSnap(), 'Code copié : colle-le dans l\'atelier, vue Progrès.');
    case 'corrsave': { const txt0 = (document.getElementById('cpaste') || {}).value, tm = applyTemps(txt0), r = parseCorr(txt0), ok = r.filter(x => !x.err), er = document.getElementById('cperr');
      if (!r.length && tm) { SHEET = null; render(); return toast(tmTxt(tm)); }
      if (!r.length) { if (er) er.textContent = 'Aucune ligne RV-CORR trouvée : copie bien la fin de la correction de Claude.'; return; }
      if (!ok.length) { if (er) er.textContent = 'Ligne illisible : ' + r[0].raw; return; }
      const res = ok.map(c => saveCorr(c, null)), nn = res.filter(x => !x.dup).length; SHEET = null; render(); return toast((res.length === 1 ? corrToast(res[0]) : !nn ? 'Ces notes étaient déjà enregistrées.' : nn === 1 ? '1 nouvelle note enregistrée.' : nn + ' nouvelles notes enregistrées.') + (tm ? ' · ' + tmTxt(tm) : ''), tm ? 4000 : undefined); }
    case 'quit': SHEET = { k: 'quit', at: SHEET && SHEET.at || Date.now() }; return paintRun();
    case 'pause': SHEET = { k: 'pause', at: Date.now() }; return paintRun();
    case 'prev': if (!R || !R.hist.length || R.blind) return; SHEET = { k: 'prev', i: R.hist.length - 1, at: Date.now() }; return paintRun();
    case 'prevback': SHEET.i = Math.max(0, SHEET.i - 1); return paintRun();
    case 'prevfwd': SHEET.i = Math.min(R.hist.length - 1, SHEET.i + 1); return paintRun();
    case 'quitok': SHEET = null; return endRun(true);
    case 'coreok': { const en = R.cur; P.coreSeen[en.core.id] = T(); saveP(); return nextStep(); }
    case 'next1': return nextStep();
    case 'opt': return pickOpt(+t.dataset.i);
    case 'copt': { const en = R.cur; if (en.done) return; en.st.picked = +t.dataset.i; return answer(en.st.picked === en.it.c ? 3 : 1); }
    case 'vf': { const en = R.cur; if (en.done) return; return answer((t.dataset.v === '1') === en.it.vfv ? 3 : 1); }
    case 'reveal': R.cur.st.rev = true; return paintRun();
    case 'self': return answer(+t.dataset.g);
    case 'idk': { const en = R.cur; if (en.done) return; if (en.f === 'conditions') return gradeConditions(en, ''); en.st.typed = ''; en.st.kw = { g: 1, hits: [] }; return answer(1); }
    case 'valid': return validTyped();
    case 'sqok': { const en = R.cur; APP.querySelectorAll('[data-fld]').forEach(x => { en.st.v[x.dataset.fld] = x.value; }); if (!Object.values(en.st.v).some(x => String(x).trim())) return toast('Remplis au moins une étape.'); return gradeSquelette(en); }
    case 'planok': { const en = R.cur; APP.querySelectorAll('[data-pfld]').forEach(x => { en.st.v[x.dataset.pfld] = x.value; }); if (!en.st.v.pb || !en.st.v.I || !en.st.v.II) return toast('Il faut au moins la problématique, le I et le II.'); en.st.stage = 'grid'; en.st.grid = []; return paintRun('top'); }
    case 'plangrid': { const en = R.cur; APP.querySelectorAll('[data-pgrid]').forEach(x => { en.st.grid[+x.dataset.pgrid] = x.checked; }); en.st.stage = 'done'; return gradePlan(en); }
    case 'askclaude': try { navigator.clipboard && navigator.clipboard.writeText(claudePrompt(R.cur)); } catch (e) {} return;
    default: if (a.indexOf('jr-') === 0) return RVJUI.act(a, t);
  }
});
function validTyped() {
  const en = R.cur; if (!en || en.done) return;
  const ta = document.getElementById('ans'), val = ta ? ta.value.trim() : '';
  if (!val) return toast(en.f === 'code' ? 'Tape le numéro trouvé, ou touche « Je ne trouve pas ».' : 'Écris au moins quelques mots, ou touche « Je ne sais pas ».');
  if (en.f === 'code') { en.st.typed = val; en.st.sec = Math.max(0, Math.floor((Date.now() - en.t0) / 1000)); return answer(RVART.noteCode(RVART.trouve(val, en.it), en.st.sec)); }
  if (en.f === 'trou') { en.st.typed = val; return answer((en.it.art ? RVART.juste(val, en.it) : E.exactHit(val, en.it.trA)) ? 3 : 1); }
  if (en.f === 'ecrit') { en.st.typed = val; en.st.kw = E.kwGrade(val, en.it.kw); return answer(en.st.kw.g); }
  if (en.f === 'conditions') return gradeConditions(en, val);
}
APP.addEventListener('change', async ev => {
  const t = ev.target;
  if ((VIEW === 'jex' || VIEW === 'journee') && RVJUI.change(t)) return;
  if (t.dataset.act === 'impfile' && t.files && t.files[0]) { try { previewPack(await readFile(t.files[0])); } catch (e) { toast('Lecture du fichier impossible.'); } return; }
  if (t.dataset.act === 'pimpfile' && t.files && t.files[0]) { try { importProgress(await readFile(t.files[0])); } catch (e) { toast('Lecture du fichier impossible.'); } return; }
  if (t.dataset.act === 'srcfile' && t.files && t.files.length) { const s = await ensureSubject(document.getElementById('srcs').value, document.getElementById('srcnew').value); if (s) addSources([...t.files], s); return; }
  if (t.id === 'srcs') { document.getElementById('srcnew').classList.toggle('hide', t.value !== '__new'); return; }
  if (t.dataset.sem || t.dataset.semc) {
    const raw = t.value.trim().replace(',', '.'), v = raw === '' ? null : parseFloat(raw), y = window.scrollY;
    if (v != null && !(v >= 0 && v <= 20)) { t.value = ''; return toast('Une note entre 0 et 20.'); }
    if (t.dataset.sem) semSet(t.dataset.sem, v);
    else { const [sx, jx] = t.dataset.semc.split(':'), ex = P.exams[sx]; if (ex && ex.compo) { ex.compo = ex.compo.map(c => Object.assign({}, c)); ex.compo[+jx].note = v; ex.u = Date.now(); saveP(); syncSoon(); } }
    render(); window.scrollTo(0, y); return;
  }
  if (t.dataset.set) { const k = t.dataset.set; let v = t.value.trim(); if (k === 'budget') v = +v || ''; if (k === 'qgoal') v = Math.min(2000, Math.max(0, Math.round(+v || 0))) || ''; if (k === 'name') v = v || ME.nom.toUpperCase(); P.settings[k] = v; saveP(); syncSoon(); toast('Enregistré.'); }
});
APP.addEventListener('input', ev => {
  const t = ev.target; lastAct = Date.now();
  if (VIEW === 'jex') return RVJUI.input(t);
  if (t.dataset.afld && P.atelier) { P.atelier.v[t.dataset.afld] = t.value; P.atelier.u = Date.now(); const er = document.getElementById('aterr'); if (er) er.textContent = ''; return saveP(); }
  if (t.dataset.agrid != null && P.atelier) { P.atelier.grid[+t.dataset.agrid] = t.checked; return saveP(); }
  if (!R || !R.cur || RVCALC.saisie(t)) return;
  if (t.id === 'ans') R.cur.st.draft = t.value;
  if (t.dataset.fld) R.cur.st.v[t.dataset.fld] = t.value;
  if (t.dataset.pfld) R.cur.st.v[t.dataset.pfld] = t.value;
});
document.addEventListener('keydown', ev => {
  lastAct = Date.now();
  if (VIEW === 'jeu') { if (!ev.metaKey && !ev.ctrlKey && !ev.altKey) RVJEUX.touche(ev); return; }
  if (VIEW === 'jex') { if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) { const b = document.getElementById('primary'); if (b) { ev.preventDefault(); b.click(); } } return; }
  if (VIEW === 'end' && ev.key === 'Enter') { const b = document.getElementById('primary'); if (b) { ev.preventDefault(); b.click(); } return; }
  if (VIEW === 'run' && R && SHEET && !ev.altKey && !ev.metaKey && !ev.ctrlKey && (SHEET.k === 'pause' || SHEET.k === 'prev')) {
    const kk = ev.key;
    if (SHEET.k === 'pause' && (kk === 'Enter' || kk === ' ' || kk.toLowerCase() === 'p')) { ev.preventDefault(); unSheet(); return paintRun(); }
    if (SHEET.k === 'prev') {
      if (kk === 'Escape' || kk === 'Enter') { ev.preventDefault(); unSheet(); return paintRun(); }
      if (kk === 'ArrowLeft' && SHEET.i > 0) { ev.preventDefault(); SHEET.i--; return paintRun(); }
      if (kk === 'ArrowRight' && SHEET.i < R.hist.length - 1) { ev.preventDefault(); SHEET.i++; return paintRun(); }
    }
    return;
  }
  if (VIEW !== 'run' || !R || !R.cur || SHEET || ev.altKey) return;
  const en = R.cur, k = ev.key.toLowerCase(), inField = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (k === 'enter' && (ev.metaKey || ev.ctrlKey)) { const b = document.getElementById('primary'); if (b) { ev.preventDefault(); b.click(); } return; }
  if (inField) { if (k === 'enter' && document.activeElement.tagName === 'INPUT' && !en.done) { if (en.f === 'trou' || en.f === 'code') { ev.preventDefault(); validTyped(); } else if (en.f === 'calcul') { ev.preventDefault(); document.getElementById('primary').click(); } } return; }
  if (ev.metaKey || ev.ctrlKey) return;
  if (k === 'enter' || k === ' ') { const b = document.getElementById('primary') || APP.querySelector('.rfoot .btn.sc'); if (b) { ev.preventDefault(); b.click(); } return; }
  if (k === 'p') { ev.preventDefault(); SHEET = { k: 'pause', at: Date.now() }; return paintRun(); }
  if (ev.key === 'ArrowLeft' && R.hist.length && !R.blind) { ev.preventDefault(); SHEET = { k: 'prev', i: R.hist.length - 1, at: Date.now() }; return paintRun(); }
  if (en.done) return;
  if ((en.f === 'qcm' || en.f === 'classe') && /^[a-f]$/.test(k)) { const b = APP.querySelector(`[data-act=${en.f === 'qcm' ? 'opt' : 'copt'}][data-i="${'abcdef'.indexOf(k)}"]`); if (b && !b.disabled) b.click(); return; }
  if (en.f === 'vf' && (k === 'v' || k === 'f')) { const b = APP.querySelector(`[data-act=vf][data-v="${k === 'v' ? 1 : 0}"]`); if (b) b.click(); return; }
  if (en.f === 'rappel' && en.st.rev && /^[123]$/.test(k)) { const b = APP.querySelector(`[data-act=self][data-g="${k}"]`); if (b) b.click(); }
});

/* ---------- Mises à jour : la nouvelle version se charge d'elle-même, sauf en pleine séance ---------- */
if ('serviceWorker' in navigator) {
  const hadCtl = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl && !reloaded && !busy()) { reloaded = true; if (P && C) saveNow(); location.reload(); } });
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
window.__rv = { get ACC() { return ACC; }, jeuChoisir, isFini, get P() { return P; }, get C() { return C; }, get R() { return R; }, get VIEW() { return VIEW; }, E, ctxNow, currentBloc, goal, estUEs, blocSwitch, blocBack, winHit, winN, atDraw, atPrompt, parseCorr, subj, paintRun, exportPack: packOfSubject };
RVJUI.init({ get P() { return P; }, get C() { return C; }, get R() { return R; }, nextSubject, esc, KEY, T, saveP, syncSoon, itemsOf, ctxNow, errorsBySubject, qcmOnly, court, subj, bar, pct, uid, FMTN, cap, toast, paintRun, startReview, startLearn, startWrite, startProd, startErrors, size, setView: v => { VIEW = v; }, render, startTick, fmtClock, copyText, artR, artMsg });
const tenue = () => (P.settings.tenue && P.tenues && P.tenues[P.settings.tenue] ? P.settings.tenue : ''), record = id => (P.rec.best && P.rec.best['jeu:' + id]) || 0;
const plusTrefles = n => { const d = day(); d.tr = (d.tr || 0) + n; saveP(); };
/* ---------- Définitions (defs.js) et calculs (calcul.js) ---------- */
{ const api = { get P() { return P; }, get C() { return C; }, get R() { return R; }, get fin() { return LASTEND; }, arene: !!ME.arene, ctx: ctxNow, esc, clean, pl, bar, fmtMin, toast, court, subj, chLabel, KEY, uid, dayAdd, winHit, tenue, trefles: plusTrefles, newRun, go, nextStep, answerProd, saveP, syncSoon, render, paintRun, active: s => !isArch(s) && !isFini(s), feuille: (x, muet) => { SHEET = x; if (!muet) render(); } }; RVDEFS.init(api); RVCALC.init(api);
  RVART.init({ get P() { return P; }, get C() { return C; }, esc, pl, bar, court, toast, render, regle: artR, qcm: artQcm, code: codeOk, changeCode: (s, oui) => { P.settings.code = Object.assign({}, P.settings.code, { [s]: oui ? 1 : 0 }); saveP(); syncSoon(); render(); }, entraine: s => startArts(s), change: (s, oui) => { P.settings.art = Object.assign({}, P.settings.art, { [s]: oui ? 1 : 0 }); buildContent(); P.goal = null; saveP(); syncSoon(); render(); } }); }
/* ---------- Arène : jeux, vidéos, podcasts (comptes avec « arene ») ---------- */
const jeuMatieres = () => subjectsSorted().filter(s => !isArch(s.id) && !isFini(s.id) && itemsOf(s.id, i => E.MEMORY[i.type]).length).map(s => ({ id: s.id, court: s.court }));
/* Questions d'un jeu : mêmes priorités que l'entraînement (erreurs, notions fragiles, nouvelles, puis le reste) ; « tout » alterne les matières */
function jeuChoisir(s, n, excl, filt) {
  const subs = s === 'tout' ? jeuMatieres().map(x => x.id) : [s], ls = subs.map(x => practicePick(x, null, Math.ceil(n / subs.length) + 1, excl, filt)), out = [];
  for (let i = 0; out.length < n && ls.some(l => l[i]); i++) ls.forEach(l => { if (l[i] && out.length < n) out.push(l[i]); });
  return out;
}
/* Réponse donnée dans un jeu : même mémoire que dans un round. Une notion trouvée au premier passage parmi 2 ou 3 choix compte à moitié : c'est peut-être un hasard. */
function jeuNoter(it, g) {
  const c = P.cards[it.id]; P.cards[it.id] = E.review(c, g === 3 && !(c && c.n) ? 2 : g, T(), E.RET);
  winHit(g); dayAdd(it.s, g === 3); RECENT.push(it.id); if (RECENT.length > 80) RECENT.shift(); lastAct = Date.now(); saveP();
}
RVJEUX.init({
  app: APP, esc, toast, matieres: jeuMatieres, choisir: jeuChoisir, noter: jeuNoter, tenue, record,
  defaut: () => { const s = nextSubject(), l = jeuMatieres(); return l.some(x => x.id === s) ? s : (l[0] || {}).id; },
  trefles: plusTrefles,
  son: () => P.settings.son !== 0, basculeSon: () => { P.settings.son = P.settings.son === 0 ? 1 : 0; saveP(); },
  zen: v => { if (v !== undefined) { P.settings.zen = v ? 1 : 0; saveP(); } return !!P.settings.zen; },
  finJeu: (id, sc) => { const d = day(); d.jx = d.jx || {}; d.jx[id] = (d.jx[id] || 0) + 1; P.rec.best['jeu:' + id] = Math.max(record(id), sc); snapEst(); saveNow(); syncSoon(); },
  defs: (s, n, excl) => RVDEFS.pourJeu(s, n, excl), suivants: RVDEFS.suivants, intrus: RVDEFS.intrus, noterDef: (it, ok) => { RVDEFS.jeu(it, ok); lastAct = Date.now(); },
  reviserDefs: ids => { VIEW = 'arene'; const it = C.byId[ids[0]]; RVDEFS.entraine(it.s, null, ids.filter(i => C.byId[i].s === it.s).slice(0, 5)); },
  reviser: ids => { VIEW = 'arene'; startReview(ids.slice(0, 20), 'Mes erreurs en jeu'); }, arene: () => { VIEW = TAB = 'arene'; stopTick(); render(); if (syncAgain) syncSoon(); }
});
RVARENE.init({
  get P() { return P; }, get media() { return BUILTIN && BUILTIN.media; }, T, esc, toast, render, saveP, syncSoon, court, tenue, record, ctx: ctxNow, nom: name, matieres: jeuMatieres,
  get defs() { return C.items.some(i => i.type === 'definition'); }, suivante: nextSubject, dates: datesCard, duree: m => fmtMin(m * 60), jourJ: () => jeuMatieres().map(m => ({ s: m.id, court: m.court, nom: subj(m.id).nom, def: RVDEFS.carte(m.id), du: E.defDu(ctxNow(), m.id), ok: (P.rec.best['def:' + m.id] || 0) >= E.DEF.ok, q: itemsOf(m.id, i => i.type === 'conditions').length, k: itemsOf(m.id, i => i.type === 'calcul').length, ex: itemsOf(m.id, i => i.type === 'examen').map(i => ({ id: i.id, t: i.titre, min: i.duree, fait: P.blanks.some(b => b.item === i.id && b.done) })) })), suite: () => nextLabel(E.nextActivity(ctxBloc(), size()).next), enArene: () => VIEW === 'arene',
  quete: (id, n) => { const d = day(); d.qs = d.qs || {}; d.qs[id] = 1; d.tr = (d.tr || 0) + n; saveP(); syncSoon(); },
  ecoute: (n, s) => { const d = day(); d.md = (d.md || 0) + n; addSec(n, s); saveP(); },
  jeu: id => { VIEW = 'jeu'; lastAct = Date.now(); RVJEUX.depart(id); startTick(); },
  entraineDefs: s => { TAB = VIEW = 'arene'; RVDEFS.entraine(s, null); },
  quiz: (s, ch, t) => { if (!itemsOf(s).length) return toast('Pas de question sur ce chapitre.'); TAB = 'arene'; startMix(s, ch, 10, 'Test · ' + t); }
});
{ const r = document.documentElement; if (ME.theme) r.dataset.theme = ME.theme; else delete r.dataset.theme; if (ME.theme === 'rose') document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = '#0b080d'; }); }
boot();
async function dailyBackup() { try { const b = (await IDB.get('kv', kv('backups'))) || {}, k = KEY(); if (!b[k] && P && C) { b[k] = JSON.stringify(P); Object.keys(b).sort().slice(0, -7).forEach(x => delete b[x]); await IDB.put('kv', b, kv('backups')); } } catch (e) {} }
setTimeout(dailyBackup, 6000);
})();
