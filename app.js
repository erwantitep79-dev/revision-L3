/* Révisions L3 — sociétés et contrats spéciaux, le fond du cours. Appli hors ligne (PWA). */
(() => {
'use strict';
const APP = document.getElementById('app');
const LS = 'rl3-progress-v1', LSC = 'rl3-code', LSI = 'rl3-install-hide', LSN = 'rl3-n';
const INT = [0, 1, 2, 3, 5, 8];
const BOSS_T = 600, EXAM_T = 1200, SIZES = [10, 15, 20];
const LEARN_BY = '2026-12-06', MAINT_FROM = '2026-12-07', MAINT_MAX = 60, GOALV = 2;
const KIND = { A: 'Apprendre', R: 'Réviser', B: 'Boss', E: 'Examen blanc', X: 'Mes erreurs', F: 'Renforcer', W: 'Point faible', C: 'Chapitre', H: 'Écrire' };
const GROUPS = { cs: [[0, 1, 2], [3, 4], [5, 6], [7, 8]], soc: [[0, 1, 2], [3, 4, 5, 6], [7, 8]] };
const LEGACY = { Gcs0: 'B11', Gcs1: 'B23', Gcs3: 'B41', Gsoc0: 'B18', Gsoc1: 'B30', Gsoc2: 'B40' };
let D = null, S = null, ENC = null, R = null, VIEW = 'home', CHV = null, SHEET = null;
let tickH = null, lastTs = 0, tickN = 0;
const NOT = {}, DIT = {}, BYS = { cs: [], soc: [] }, DBYS = { cs: [], soc: [] }, SUBJ = {};

/* ---------- Outils ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const T = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const keyOf = t => new Date(t * 864e5).toISOString().slice(0, 10);
const dayOf = s => Math.floor(Date.parse(s + 'T00:00:00Z') / 864e5);
const getLS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const setLS = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const delLS = k => { try { localStorage.removeItem(k); } catch (e) {} };
const pct = x => Math.round(x * 100);
const fmtHM = sec => { const m = Math.floor(sec / 60), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const fmtMS = sec => { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const standalone = () => window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/><path d="M9 7h6"/></svg>',
  err: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><path d="M12 16.5v.5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9.5 2.5h5"/></svg>',
};
let DEV = getLS('rl3-dev'); if (!DEV) { DEV = 'd' + Math.random().toString(36).slice(2, 10); setLS('rl3-dev', DEV); }
let BIP = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); BIP = e; if (D && VIEW === 'home') render(); });
let toastT = 0;
function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);z-index:20;background:var(--btn);color:var(--btnink);padding:10px 16px;border-radius:12px;font-size:15px;font-weight:600;max-width:90vw;text-align:center'; document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ---------- Réponses écrites : correction par idées clés (même méthode que PLATINI N°10) ---------- */
function norm(s) { return String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").replace(/-/g, ' ').replace(/[^a-z0-9/' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = []; for (let j = 0; j <= n; j++) prev[j] = j; for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
const NUMW = { un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8', neuf: '9', dix: '10', onze: '11', douze: '12', quinze: '15', vingt: '20', trente: '30', quarante: '40', cinquante: '50', soixante: '60' };
function kwn(s) { return norm(s).replace(/'/g, ' ').replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').split(' ').filter(Boolean).map(w => NUMW[w] || w); }
function wordHit(w, a) { if (/^\d+$/.test(a)) return w === a; if (w.indexOf(a) === 0) return true; return a.length >= 6 && w.length >= a.length - 1 && lev(w.slice(0, a.length), a) <= 1; }
const NEG1 = { pas: 1, jamais: 1, non: 1, ni: 1, aucun: 1, aucune: 1, ne: 1, n: 1, sans: 1 }, NEG2 = { ne: 1, n: 1 };
const negated = (W, i) => !!((NEG1[W[i - 1]] && !(i === 1 && W[0] === 'non')) || NEG2[W[i - 2]]);
function altHit(W, alt) { const A = kwn(alt); if (!A.length) return false; if (A.length === 1) return W.some((w, i) => wordHit(w, A[0]) && !negated(W, i)); for (let i = 0; i + A.length <= W.length; i++) { let ok = true; for (let j = 0; j < A.length && ok; j++) ok = wordHit(W[i + j], A[j]); if (ok) return true; } return false; }
function kwGrade(input, spec) {
  const W = kwn(input); if (!W.length || !spec) return { g: 1, hits: [], polOk: null };
  let pol = 0, groups = spec;
  if (typeof spec[0] === 'string') { pol = spec[0] === '+' ? 1 : -1; groups = spec.slice(1); }
  const w0 = W[0], said = w0 === 'oui' ? 1 : (w0 === 'non' || w0 === 'pas' || w0 === 'jamais' || w0 === 'aucun' || w0 === 'aucune') ? -1 : 0;
  const hits = groups.map(gr => gr.some(a => altHit(W, a)));
  if (pol && said && said !== pol) return { g: 1, hits, polOk: false };
  let tot = groups.length, h = hits.filter(Boolean).length;
  if (pol && said === pol) { tot++; h++; }
  return { g: h === tot ? 3 : (h * 2 >= tot ? 2 : 1), hits, polOk: pol ? (said === pol ? true : null) : null };
}

/* ---------- Synchronisation iPhone et PC par un gist secret GitHub ---------- */
const API = getLS('rl3-api') || 'https://api.github.com', GFILE = 'revisions-l3-progression.json';
const GH = () => getLS('rl3-gh');
let syncing = false, syncMsg = '';
async function gh(path, opt) {
  opt = opt || {};
  const headers = { Authorization: 'Bearer ' + GH(), Accept: 'application/vnd.github+json' };
  if (opt.body) headers['Content-Type'] = 'application/json';
  const r = await fetch(API + path, { method: opt.method || 'GET', body: opt.body, headers, cache: 'no-store' });
  if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
async function findGist() {
  const id = getLS('rl3-gist'); if (id) return id;
  for (let page = 1; page <= 3; page++) {
    const list = await gh(`/gists?per_page=100&page=${page}`);
    const g = list.find(x => x.files && x.files[GFILE]);
    if (g) { setLS('rl3-gist', g.id); return g.id; }
    if (list.length < 100) break;
  }
  return null;
}
async function syncNow(manual) {
  if (syncing || !GH() || !D || VIEW === 'run') return;
  if (!navigator.onLine) { if (manual) toast('Pas de réseau : la synchro se fera au prochain lancement.'); return; }
  syncing = true;
  try {
    let id = await findGist(), remote = null;
    if (id) {
      let g = null;
      try { g = await gh('/gists/' + id); } catch (e) { if (e.status === 404) { delLS('rl3-gist'); id = await findGist(); if (id) g = await gh('/gists/' + id); } else throw e; }
      const f = g && g.files[GFILE];
      if (f) { const txt = f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content; try { remote = JSON.parse(txt); } catch (e) { remote = null; } }
    }
    if (remote && remote.v === 1) { S = mergeState(S, Object.assign(blank(), remote, { tdev: remote.tdev || {} })); saveNow(); }
    const body = JSON.stringify(S);
    if (!id) { const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Révisions L3 : progression (synchro iPhone et PC)', public: false, files: { [GFILE]: { content: body } } }) }); setLS('rl3-gist', g.id); }
    else await gh('/gists/' + id, { method: 'PATCH', body: JSON.stringify({ files: { [GFILE]: { content: body } } }) });
    setLS('rl3-sync-at', String(Date.now())); syncMsg = '';
    if (manual) toast('Synchronisé.');
  } catch (e) {
    syncMsg = e.status === 401 ? 'Jeton refusé : vérifie-le, ou crée-en un nouveau.' : (e.status === 403 || e.status === 404) ? 'Jeton sans le droit « gist » : recrée-le en cochant « gist ».' : 'Synchro impossible pour le moment ; nouvel essai au prochain lancement.';
    if (manual) toast(syncMsg);
  } finally {
    syncing = false;
    if (D && (VIEW === 'home' || VIEW === 'settings')) render();
  }
}
window.addEventListener('online', () => syncNow(false));
function lastSyncTxt() { const t = +getLS('rl3-sync-at'); if (!t) return ''; const d = new Date(t); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }

/* ---------- Données et progression ---------- */
async function decrypt(enc, code) {
  if (!window.crypto || !crypto.subtle) throw new Error('nocrypto');
  const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(enc.s), iterations: enc.it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b(enc.i) }, key, b(enc.c));
  return JSON.parse(new TextDecoder().decode(pt));
}
const blank = () => ({ v: 1, cards: {}, blocks: {}, boss: {}, time: { total: 0, days: {} }, tdev: {}, goal: null, upd: 0 });
function loadState() {
  try { const o = JSON.parse(getLS(LS) || 'null'); if (o && o.v === 1) { const st = Object.assign(blank(), o); if (!o.tdev) st.tdev = { [DEV]: Object.assign({}, st.time.days) }; return st; } } catch (e) {}
  return blank();
}
/* Fusion de deux progressions (iPhone et PC) : rien de ce qui a été fait d'un côté ne se perd */
function mergeState(A, B) {
  const o = blank(), n = x => x || 0;
  o.cards = Object.assign({}, B.cards || {});
  Object.keys(A.cards || {}).forEach(id => { const a = A.cards[id], b = o.cards[id]; if (!b || n(a.n) > n(b.n) || (n(a.n) === n(b.n) && (n(a.l) > n(b.l) || (n(a.l) === n(b.l) && n(a.b) >= n(b.b))))) o.cards[id] = a; });
  o.blocks = Object.assign({}, B.blocks || {});
  Object.keys(A.blocks || {}).forEach(k => { const a = A.blocks[k], b = o.blocks[k]; if (!b || (a.done && !b.done) || (!!a.done === !!b.done && n(a.sec) > n(b.sec))) o.blocks[k] = a; });
  o.boss = Object.assign({}, B.boss || {});
  Object.keys(A.boss || {}).forEach(k => { const a = A.boss[k], b = o.boss[k]; o.boss[k] = !b ? a : { best: Math.max(n(a.best), n(b.best)), tot: Math.max(n(a.tot), n(b.tot)), won: !!(a.won || b.won), at: Math.max(n(a.at), n(b.at)) }; });
  [A.tdev || {}, B.tdev || {}].forEach(src => Object.keys(src).forEach(dv => { const d = o.tdev[dv] || (o.tdev[dv] = {}); Object.keys(src[dv]).forEach(k => { d[k] = Math.max(n(d[k]), n(src[dv][k])); }); }));
  Object.values(o.tdev).forEach(td => Object.keys(td).forEach(k => { o.time.days[k] = n(o.time.days[k]) + td[k]; o.time.total += td[k]; }));
  const ga = A.goal, gb = B.goal;
  o.goal = !ga ? (gb || null) : !gb ? ga : ga.d !== gb.d ? (ga.d > gb.d ? ga : gb) : (n(ga.q) >= n(gb.q) ? ga : gb);
  o.upd = Math.max(n(A.upd), n(B.upd));
  return o;
}
let saveTimer = 0;
function save() { S.upd = Date.now(); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); }
function saveNow() { clearTimeout(saveTimer); if (!setLS(LS, JSON.stringify(S))) toast("Sauvegarde impossible sur cet appareil."); }
function index() {
  D.subjects.forEach(s => { SUBJ[s.id] = s; });
  D.notions.forEach((n, k) => { n.k = k; NOT[n.id] = n; BYS[n.s].push(n); });
  D.defis.forEach(d => d.i.forEach((it, j) => { const o = { id: d.id + '#' + j, d, it, s: d.s, ch: it.ch }; DIT[o.id] = o; DBYS[d.s].push(o); }));
}
const card = id => S.cards[id] || (S.cards[id] = { b: 0, d: 0, n: 0, w: 0, l: 0 });
const seen = id => !!(S.cards[id] && S.cards[id].n);
const box = id => (S.cards[id] ? S.cards[id].b : 0);
function gradeCard(id, g) {
  const c = card(id), t = T();
  if (!c.n) c.f = t;
  c.n++; c.l = t; c.g = g;
  if (g === 'ok') { if (c.b === 0 || t >= c.d) c.b = Math.min(5, c.b + 1); c.d = t + INT[c.b]; }
  else if (g === 'mid') { c.b = Math.max(0, c.b - 1); c.d = t + 1; }
  else { c.b = 0; c.d = t; c.w++; }
  save();
}
function mastery(list) { if (!list.length) return 0; let t = 0; list.forEach(n => { t += Math.min(box(n.id), 3) / 3; }); return t / list.length; }
const chNotions = (s, ch) => BYS[s].filter(n => n.ch === ch);
const mastered = list => list.filter(n => box(n.id) >= 3).length;
const levelOf = () => 1 + Math.floor((mastered(BYS.cs) + mastered(BYS.soc)) / 10);
const toNext = () => 10 - ((mastered(BYS.cs) + mastered(BYS.soc)) % 10);
function addTime(dt) {
  S.time.total += dt; const k = keyOf(T()); S.time.days[k] = (S.time.days[k] || 0) + dt;
  const td = S.tdev[DEV] || (S.tdev[DEV] = {}); td[k] = (td[k] || 0) + dt;
  if (++tickN % 15 === 0) save();
}
function streak() {
  let t = T(), n = 0; const ok = d => (S.time.days[keyOf(d)] || 0) >= 600;
  if (!ok(t)) t--;
  while (ok(t)) { n++; t--; }
  return n;
}

/* ---------- Programme : des rounds, recalculé chaque jour ---------- */
let NSZ = +getLS(LSN) || 15; if (!SIZES.includes(NSZ)) NSZ = 15;
const allCh = s => SUBJ[s].chapters.map(c => c.i);
const chLabel = (s, i) => { const c = SUBJ[s].chapters[i]; return `${c.code} ${c.t}`; };
const pl = (x, w, wp) => `${x} ${x > 1 ? (wp || w + 's') : w}`;
const isRound = k => k.charAt(0) === 'r';
const roundKeysOn = t => Object.keys(S.blocks).filter(k => isRound(k) && S.blocks[k].done && S.blocks[k].at === t);
const roundsToday = () => roundKeysOn(T()).length;
const doneQ = () => roundKeysOn(T()).reduce((a, k) => a + (S.blocks[k].q || 0), 0);
function lastRound() { let o = null; Object.keys(S.blocks).forEach(k => { const x = S.blocks[k]; if (isRound(k) && (!o || (x.ts || 0) > (o.ts || 0))) o = x; }); return o; }
const unseenOf = s => BYS[s].filter(n => !seen(n.id));
const firstContact = (s, ch) => !chNotions(s, ch).some(n => seen(n.id));
function freshOf(s, chs) { return BYS[s].filter(n => chs.includes(n.ch) && !seen(n.id)).sort((a, b) => chs.indexOf(a.ch) - chs.indexOf(b.ch) || a.k - b.k); }
function dueOf(s) { const t = T(); return BYS[s].filter(n => seen(n.id) && S.cards[n.id].d <= t).sort((a, b) => S.cards[a.id].d - S.cards[b.id].d || S.cards[a.id].b - S.cards[b.id].b); }
function weakOf(s, chs) { const t = T(); return BYS[s].filter(n => seen(n.id) && (!chs || chs.includes(n.ch)) && !(S.cards[n.id].l === t && S.cards[n.id].g === 'ok')).sort((a, b) => { const A = S.cards[a.id], B = S.cards[b.id]; return (A.b - B.b) || (B.w - A.w) || (A.l - B.l); }); }
function errorsOf(s) { return BYS[s].filter(n => S.cards[n.id] && S.cards[n.id].w > 0 && S.cards[n.id].b < 3).sort((a, b) => S.cards[a.id].b - S.cards[b.id].b || S.cards[b.id].w - S.cards[a.id].w); }
function defOf(s, chs) {
  const intro = new Set(BYS[s].filter(n => seen(n.id)).map(n => n.ch)), t = T();
  return DBYS[s].filter(o => intro.has(o.ch) && (!chs || chs.includes(o.ch)) && (!seen(o.id) || S.cards[o.id].d <= t))
    .sort((a, b) => (seen(a.id) ? 1 : 0) - (seen(b.id) ? 1 : 0) || Math.random() - 0.5);
}
/* Dernier recours pour remplir un round : les notions déjà vues, en évitant celles réussies aujourd'hui */
function fillOf(s, chs) { const t = T(), okT = n => (S.cards[n.id].l === t && S.cards[n.id].g === 'ok') ? 1 : 0; return BYS[s].filter(n => seen(n.id) && (!chs || chs.includes(n.ch))).sort((a, b) => (okT(a) - okT(b)) || (box(a.id) - box(b.id)) || (S.cards[a.id].l - S.cards[b.id].l)); }
/* Boss par groupe de chapitres : proposé quand toutes les notions du groupe ont été vues */
const gKey = (s, g) => 'G' + s + g;
function groupName(s, g) { const c = [...new Set(GROUPS[s][g].map(i => SUBJ[s].chapters[i].code))]; return c.length > 2 ? `${c[0]} à ${c[c.length - 1]}` : c.join(' et '); }
function groupWon(s, g) { const k = gKey(s, g), b = S.boss[k], l = LEGACY[k] && S.boss[LEGACY[k]]; return !!((b && b.won) || (l && l.won)); }
const groupReady = (s, g) => GROUPS[s][g].every(ch => !chNotions(s, ch).some(n => !seen(n.id)));
function bossDue(s) { const t = T(); for (let g = 0; g < GROUPS[s].length; g++) { const b = S.boss[gKey(s, g)]; if (!groupWon(s, g) && groupReady(s, g) && !(b && b.at === t)) return g; } return -1; }
const examDue = s => { const b = S.boss['E' + s]; return !(b && b.at === T()); };
/* Le round suivant : un boss prêt ; sinon réviser si beaucoup de notions sont à revoir ; sinon apprendre la suite */
function learnChs(s) { const out = []; let k = 0; for (const c of allCh(s)) { const u = chNotions(s, c).filter(n => !seen(n.id)).length; if (!u) continue; out.push(c); k += u; if (k >= Math.round(NSZ * 0.6)) break; } return out; }
function learnedToday(s) { const t = T(); return BYS[s].filter(n => S.cards[n.id] && S.cards[n.id].f === t).length; }
function quotaToday(s) { const Ld = Math.max(1, dayOf(LEARN_BY) - T() + 1); return Math.ceil((unseenOf(s).length + learnedToday(s)) / Ld); }
function lastRoundOf(s) { let o = null; Object.keys(S.blocks).forEach(k => { const x = S.blocks[k]; if (isRound(k) && x.s === s && (!o || (x.ts || 0) > (o.ts || 0))) o = x; }); return o; }
function planFor(s) {
  const t = T(), due = dueOf(s).length, g = bossDue(s), un = unseenOf(s).length;
  if (g >= 0) return { s, k: 'B', g, pr: 5 };
  /* En retard sur les notions du jour : on alterne réviser et apprendre, pour ne pas finir la journée sans avoir avancé */
  const lr = lastRoundOf(s), behind = un && learnedToday(s) < quotaToday(s);
  if (due >= Math.ceil(NSZ * 0.6) && !(behind && lr && lr.at === t && lr.k === 'R')) return { s, k: 'R', due, pr: 4 };
  if (un) { const chs = learnChs(s); return { s, k: 'A', chs, un: freshOf(s, chs).length, pr: 3 }; }
  if (t >= dayOf(MAINT_FROM) && examDue(s)) return { s, k: 'E', pr: 2 };
  if (due) return { s, k: 'R', due, pr: 2 };
  if (examDue(s)) return { s, k: 'E', pr: 1 };
  return { s, k: 'F', pr: 0 };
}
function nextPlan() {
  const lr = lastRound(), a = planFor(lr && lr.s === 'soc' ? 'cs' : 'soc'), b = planFor(a.s === 'cs' ? 'soc' : 'cs');
  return a.pr <= 1 && b.pr > a.pr ? b : a;
}
function planTitle(p) {
  if (p.k === 'B') return 'Boss · ' + groupName(p.s, p.g);
  if (p.k === 'A') return 'Apprendre · ' + p.chs.map(i => chLabel(p.s, i)).join(' · ');
  if (p.k === 'R') return 'Réviser · les notions à revoir';
  if (p.k === 'E') return 'Examen blanc · tout le cours';
  return 'Renforcer · tes notions fragiles';
}
function planMeta(p) {
  if (p.k === 'B') return '20 questions en 10 min · il en faut 16 pour le battre';
  if (p.k === 'E') return '30 questions en 20 min, sur tout le cours';
  if (p.k === 'A') { const f = Math.min(p.un, Math.round(NSZ * 0.6)); return `${NSZ} questions · jusqu'à ${pl(f, 'notion nouvelle', 'notions nouvelles')}, puis révision`; }
  if (p.k === 'R') return `${NSZ} questions · ${pl(p.due, 'notion')} à revoir aujourd'hui`;
  return `${NSZ} questions · notions fragiles et défis`;
}
/* Objectif du jour, en questions : figé à la première ouverture de la journée.
   Jusqu'au dimanche 6 : voir tout le cours ; un boss ou un examen blanc imprévu s'ajoute à l'objectif, pour ne pas manger le temps d'apprentissage.
   À partir du lundi 7 : entretien léger (30 à 60 questions), le reste du temps va à la méthode ; boss et examens comptent dedans. */
const testQToday = () => roundKeysOn(T()).reduce((a, k) => a + ('BE'.includes(S.blocks[k].k) ? (S.blocks[k].q || 0) : 0), 0);
const maintDay = () => T() >= dayOf(MAINT_FROM);
const todaySec = () => S.time.days[keyOf(T())] || 0;
function computeGoal() {
  const t = T(), Ld = Math.max(1, dayOf(LEARN_BY) - t + 1);
  let un = 0, learned = 0, tq = 0;
  D.notions.forEach(n => { const c = S.cards[n.id]; if (!c || !c.n) un++; else if (c.f === t) learned++; });
  const newQ = Math.max(0, Math.ceil((un + learned) / Ld) - learned) / 0.6, dueQ = (dueOf('cs').length + dueOf('soc').length) * 1.15;
  if (maintDay()) return { q: Math.min(300, Math.ceil(newQ) + Math.min(MAINT_MAX, Math.max(30, Math.ceil(dueQ))) + doneQ()), t: 0, m: 1 };
  ['cs', 'soc'].forEach(s => { if (bossDue(s) >= 0) tq += 20; });
  return { q: Math.min(300, Math.max(30, Math.ceil(newQ + dueQ + tq) + doneQ())), t: tq + testQToday(), m: 0 };
}
function goalQ() {
  const d = keyOf(T());
  if (!S.goal || S.goal.d !== d || S.goal.v !== GOALV) { const g = computeGoal(); S.goal = { d, v: GOALV, q: g.q, t: g.t, m: g.m }; save(); }
  return S.goal.q + (S.goal.m ? 0 : Math.max(0, testQToday() - (S.goal.t || 0)));
}
function paceSec() { let n = 0; Object.values(S.cards).forEach(c => { n += c.n || 0; }); return n >= 50 && S.time.total >= 600 ? Math.min(90, Math.max(20, S.time.total / n)) : 35; }
/* Records : série de bonnes réponses (K), score par taille de round (Q10, Q15, Q20) */
const recBest = k => (S.boss[k] ? S.boss[k].best : 0);
function setRec(k, best, tot, won) { const p = S.boss[k]; S.boss[k] = { best: Math.max(p ? p.best : 0, best), tot: Math.max(p ? p.tot : 0, tot), won: !!(won || (p && p.won)), at: T() }; }
const perfectN = () => Object.keys(S.blocks).filter(k => isRound(k) && S.blocks[k].q >= 10 && S.blocks[k].ok === S.blocks[k].q).length;
/* Point faible : le chapitre (au moins à moitié vu) où la part d'erreurs en cours est la plus forte */
function weakest() {
  let best = null;
  ['cs', 'soc'].forEach(s => SUBJ[s].chapters.forEach(c => {
    const ns = chNotions(s, c.i), sn = ns.filter(n => seen(n.id));
    if (sn.length < Math.max(3, Math.ceil(ns.length / 2))) return;
    const err = sn.filter(n => S.cards[n.id].w > 0 && S.cards[n.id].b < 3).length;
    const sc = sn.reduce((a, n) => a + Math.min(box(n.id), 3) / 3, 0) / sn.length;
    const o = { s, ch: c.i, err, sc, r: err / sn.length, seen: sn.length, tot: ns.length };
    if (!best || o.r > best.r + 1e-9 || (Math.abs(o.r - best.r) < 1e-9 && o.sc < best.sc)) best = o;
  }));
  return best && (best.err || best.sc < 0.999) ? best : null;
}

/* ---------- Rendu général ---------- */
function render() {
  if (VIEW === 'run') return paintRun();
  if (VIEW === 'end') return paintEnd();
  let h = '';
  if (VIEW === 'home') h = homeView();
  else if (VIEW === 'chapters') h = chaptersView();
  else if (VIEW === 'chapter') h = chapterView();
  else if (VIEW === 'errors') h = errorsView();
  else if (VIEW === 'settings') h = settingsView();
  APP.innerHTML = `<div class="wrap">${h}</div>${tabs()}`;
  window.scrollTo(0, 0);
}
function tabs() {
  const t = [['home', 'Programme', ICON.home], ['chapters', 'Chapitres', ICON.book], ['errors', 'Erreurs', ICON.err], ['settings', 'Réglages', ICON.gear]];
  const cur = VIEW === 'chapter' ? 'chapters' : VIEW;
  return `<nav class="tabs">${t.map(x => `<button data-go="${x[0]}" class="${cur === x[0] ? 'on' : ''}" aria-label="${x[1]}">${x[2]}<span>${x[1]}</span></button>`).join('')}</nav>`;
}
function bar(p, cls) { return `<div class="bar ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`; }

function homeView() {
  const t = T(), p = nextPlan(), gq = goalQ(), dq = doneQ(), rd = roundsToday();
  const tot = D.notions.length, seenN = D.notions.filter(n => seen(n.id)).length, mastN = mastered(BYS.cs) + mastered(BYS.soc);
  let h = `<div class="top"><h1>Programme</h1><span class="who">PLATINI</span></div><p class="lvl">Niveau <b class="num">${levelOf()}</b> · encore ${toNext()} notion${toNext() > 1 ? 's' : ''} maîtrisée${toNext() > 1 ? 's' : ''} pour le niveau ${levelOf() + 1}</p>`;
  if (window.top !== window.self) {
    h += `<div class="note">Version de dépannage, ouverte dans Claude. Ta progression se transfère dans l'appli hors ligne avec le code de sauvegarde (Réglages).</div>`;
  } else if (BIP && !standalone()) {
    h += `<div class="note">Installe l'appli sur cet ordinateur : elle s'ouvrira dans sa fenêtre et marchera sans réseau. <button class="btn ghost" data-act="install" style="margin-top:10px;min-height:44px">Installer l'appli</button></div>`;
  } else if (!standalone() && /iPhone|iPad|iPod/.test(navigator.userAgent) && !getLS(LSI)) {
    h += `<div class="note">Pour l'ouvrir sans réseau : dans Safari, touche le bouton Partager, puis « Sur l'écran d'accueil ». Ouvre-la ensuite depuis son icône. <button class="btn ghost" data-act="hideinstall" style="margin-top:10px;min-height:44px">Compris</button></div>`;
  }
  const left = Math.max(0, gq - dq), nr = Math.ceil(left / NSZ);
  const unAll = unseenOf('cs').length + unseenOf('soc').length;
  const why = t < dayOf(LEARN_BY) ? 'pour avoir vu tout le cours dimanche 6 décembre au soir' : t === dayOf(LEARN_BY) ? 'dernier jour pour voir tout le cours : dès lundi, place à la méthode' : unAll ? `dont ${pl(unAll, 'notion jamais vue', 'notions jamais vues')}, à finir en priorité` : 'pour entretenir le fond ; le reste du temps va à la méthode, jusqu\'aux colles des 16 et 17 décembre';
  h += `<div class="goal"><div class="h"><b>Objectif du jour</b><span class="num">${dq} / ${gq} questions</span></div>${bar(dq / gq * 100)}<span class="mut small">${left ? `Encore ${pl(nr, 'round')} de ${NSZ}, environ ${fmtHM(left * paceSec())} à ton rythme, ${why}.` : `Atteint. Chaque round en plus te donne de l'avance.`}${rd ? ` Fait aujourd'hui : ${pl(rd, 'round')}.` : ''}</span><span class="worked">${ICON.clock}Travaillé aujourd'hui : <b class="num">${fmtHM(todaySec())}</b> · au total ${fmtHM(S.time.total)}</span></div>`;
  const test = p.k === 'B' || p.k === 'E';
  h += `<section class="next c-${p.s}"><div class="band"><span>Round suivant</span><span>${esc(KIND[p.k])}</span></div><div class="body"><span class="chip">${esc(SUBJ[p.s].nom)}</span><h2>${esc(planTitle(p))}</h2><p class="mut small">${esc(planMeta(p))}</p>${test ? '' : sizeSeg()}<button class="btn sc" data-act="round">Lancer le round</button></div></section>`;
  const w = weakest();
  if (w) h += weakBtn(w);
  h += `<div class="stats">
    <div class="stat"><b class="num">${seenN} / ${tot}</b><span>notions vues</span>${bar(seenN / tot * 100)}</div>
    <div class="stat"><b class="num">${mastN} / ${tot}</b><span>notions maîtrisées</span>${bar(mastN / tot * 100)}</div>
    <div class="stat c-cs"><b class="num">${pct(mastery(BYS.cs))} %</b><span>maîtrise contrats spé. · ${unseenOf('cs').length} à découvrir</span>${bar(pct(mastery(BYS.cs)))}</div>
    <div class="stat c-soc"><b class="num">${pct(mastery(BYS.soc))} %</b><span>maîtrise sociétés · ${unseenOf('soc').length} à découvrir</span>${bar(pct(mastery(BYS.soc)))}</div>
  </div>`;
  const st = streak(), K = recBest('K'), pf = perfectN();
  h += `<div class="recs"><div><b class="num">${K ? '×' + K : '–'}</b><span>série record</span></div><div><b class="num">${pf}</b><span>round${pf > 1 ? 's' : ''} parfait${pf > 1 ? 's' : ''}</span></div><div><b class="num">${st}</b><span>jour${st > 1 ? 's' : ''} de suite</span></div><div><b class="num">${fmtHM(S.time.total)}</b><span>au total</span></div></div>`;
  h += `<p class="mut small" style="margin-top:12px">Un round compte quand il est fini. Une notion est maîtrisée après 3 bonnes réponses, à des jours différents.</p>`;
  return h;
}
function sizeSeg() { return `<div class="seg" role="group" aria-label="Taille du round">${SIZES.map(z => `<button data-act="size" data-z="${z}" class="${z === NSZ ? 'on' : ''}" aria-pressed="${z === NSZ}">${z} questions</button>`).join('')}</div>`; }
function weakBtn(w) { return `<button class="item weak c-${w.s}" data-act="weak"><div class="h"><b>Round point faible</b><span class="chip">${esc(SUBJ[w.s].court)}</span></div><span>${esc(chLabel(w.s, w.ch))}</span><span class="mut small">${w.err ? pl(w.err, 'erreur') + ' à reprendre · ' : ''}${w.seen}/${w.tot} notions vues · ${NSZ} questions</span></button>`; }

function chaptersView() {
  let h = `<div class="top"><h1>Chapitres</h1><span class="who">PLATINI</span></div>`;
  D.subjects.forEach(s => {
    const all = BYS[s.id];
    h += `<div class="sec c-${s.id}"><span class="chip">${esc(s.nom)} · ${pct(mastery(all))} % · ${mastered(all)}/${all.length} maîtrisées</span></div><p class="mut small" style="margin:-4px 0 10px">${esc(s.examen)}</p><div class="list">`;
    s.chapters.forEach(c => {
      const ns = chNotions(s.id, c.i), m = mastery(ns), sn = ns.filter(n => seen(n.id)).length;
      const bk = S.boss['C' + s.id + c.i];
      h += `<button class="item c-${s.id}" data-act="chapter" data-s="${s.id}" data-ch="${c.i}"><div class="h"><b>${esc(c.code)} · ${esc(c.t)}</b><span class="num mut small">${pct(m)} %</span></div>${bar(pct(m))}<span class="mut small">${mastered(ns)}/${ns.length} maîtrisées · ${sn}/${ns.length} vues${bk ? ` · boss ${bk.best}/${bk.tot}` : ''}</span></button>`;
    });
    h += '</div>';
  });
  return h;
}
function chapterView() {
  const s = SUBJ[CHV.s], c = s.chapters[CHV.ch], ns = chNotions(CHV.s, CHV.ch);
  const tabsL = [['noyau', 'Noyau'], ['regles', 'Règles']];
  if (c.pieges) tabsL.push(['pieges', 'Pièges']);
  if (c.tableau) tabsL.push(['tableau', 'Tableau']);
  if (!tabsL.some(t => t[0] === CHV.tab)) CHV.tab = 'noyau';
  let h = `<div class="c-${s.id}"><button class="btn ghost" data-go="chapters" style="width:auto;min-height:44px;margin-bottom:14px">← Chapitres</button>
    <span class="chip">${esc(s.nom)}</span><h1 style="margin:6px 0 10px">${esc(c.code)} · ${esc(c.t)}</h1>
    <p class="mut small">${pct(mastery(ns))} % de maîtrise · ${mastered(ns)}/${ns.length} notions maîtrisées</p>${bar(pct(mastery(ns)))}
    <div class="row" style="margin-top:14px"><button class="btn sc" data-act="freech">Réviser</button><button class="btn ghost" data-act="write">Écrire</button><button class="btn ghost" data-act="chboss">Boss</button></div><p class="mut small" style="margin-top:6px">Réviser : un round de ${NSZ} questions sur ce chapitre. Écrire : ${Math.min(NSZ, 10)} réponses à rédiger ; l'appli vérifie les idées clés, et Claude peut corriger en un geste. Boss : 15 questions en 10 min.</p>
    <div class="seg">${tabsL.map(t => `<button data-act="chtab" data-tab="${t[0]}" class="${CHV.tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`;
  if (CHV.tab === 'noyau') h += `<div class="prose">${c.noyau}</div>`;
  else if (CHV.tab === 'pieges') h += `<div class="prose">${c.pieges}</div>`;
  else if (CHV.tab === 'tableau') h += `<div class="scroll">${c.tableau}</div>`;
  else h += `<div>${ns.map(n => `<div class="rule"><b><span class="dot b${Math.min(3, box(n.id))}"></span>${esc(n.t)}</b><span>${esc(n.a)}</span><span class="e">${esc(n.e)}</span></div>`).join('')}</div>`;
  return h + '</div>';
}
function errorsView() {
  let h = `<div class="top"><h1>Erreurs</h1><span class="who">PLATINI</span></div>`;
  ['cs', 'soc'].forEach(s => {
    const e = errorsOf(s);
    h += `<div class="sec c-${s}"><span class="chip">${esc(SUBJ[s].nom)} · ${e.length} à reprendre</span></div>`;
    if (!e.length) { h += `<p class="mut small">Aucune erreur en cours.</p>`; return; }
    h += `<button class="btn sc c-${s}" data-act="freeerr" data-s="${s}" style="margin-bottom:10px">Reprendre mes erreurs · round de ${NSZ}</button><div class="c-${s}">${e.slice(0, 40).map(n => `<div class="rule"><b><span class="dot b${Math.min(3, box(n.id))}"></span>${esc(n.t)}</b><span>${esc(n.a)}</span><span class="e">Ratée ${S.cards[n.id].w} fois · ${esc(chLabel(s, n.ch))}</span></div>`).join('')}</div>`;
  });
  return h;
}
function settingsView() {
  return `<div class="top"><h1>Réglages</h1><span class="who">PLATINI</span></div>
  <div class="list">
   <div class="item"><b>Synchroniser l'iPhone et le PC</b>${GH() ? `<span class="small">Synchro active sur cet appareil${lastSyncTxt() ? ' · dernière : ' + esc(lastSyncTxt()) : ''}.</span>${syncMsg ? `<span class="err">${esc(syncMsg)}</span>` : ''}<button class="btn ghost" data-act="syncnow">Synchroniser maintenant</button><button class="btn ghost" data-act="syncoff">Désactiver sur cet appareil</button>` : `<span class="mut small">Ta progression passe par un « gist » secret de ton compte GitHub. Elle se met à jour seule à l'ouverture et à la fin de chaque round, dès qu'il y a du réseau ; sans réseau, l'appli marche et rattrape plus tard. À faire une fois : crée un jeton qui n'a accès qu'aux gists, puis colle-le ici, sur l'iPhone et sur le PC.</span><a class="btn ghost" href="https://github.com/settings/tokens/new?scopes=gist&amp;description=Revisions%20L3" target="_blank" rel="noopener">1. Créer le jeton sur GitHub</a><input id="tok" class="field" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="2. Colle le jeton ici (ghp_…)"><button class="btn" data-act="syncon">3. Activer la synchro</button>`}</div>
   <div class="item"><b>Rappels dans ton calendrier</b><span class="mut small">Deux séances par jour jusqu'au dimanche 6 décembre, puis 30 min d'entretien par jour jusqu'au 15, avec une alerte au début. Choisis tes horaires : le fichier s'ajoute au Calendrier de l'iPhone ou du PC, et les alertes marchent même sans réseau.</span><div class="grid2">${[['9h-14h', '9 h et 14 h'], ['10h-16h', '10 h et 16 h'], ['14h-18h', '14 h et 18 h'], ['17h-20h30', '17 h et 20 h 30']].map(x => `<a class="btn ghost" href="rappels-${x[0]}.ics" target="_blank" rel="noopener">${x[1]}</a>`).join('')}</div></div>
   <div class="item"><b>Copier ma progression</b><span class="mut small">La progression reste sur l'appareil où tu révises. Ce code sert de sauvegarde et de passage entre l'iPhone et le PC : copie-le (dans Notes, par exemple), puis colle-le sur l'autre appareil.</span><button class="btn ghost" data-act="export">Copier le code de progression</button><textarea id="exp" class="field" readonly hidden></textarea></div>
   <div class="item"><b>Ajouter la progression d'un autre appareil</b><span class="mut small">Les deux progressions sont fusionnées : rien n'est perdu, ni ici ni là-bas.</span><textarea id="imp" class="field" placeholder="Colle ici le code copié sur l'autre appareil"></textarea><button class="btn ghost" data-act="import">Fusionner</button></div>
   <div class="item"><b>Installer l'appli</b><span class="mut small">Sur l'iPhone : ouvre l'adresse dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Sur le PC : ouvre l'adresse dans Chrome ou Edge, puis « Installer » (icône à droite de la barre d'adresse). Ouvre-la une fois avec du réseau : elle marche ensuite sans réseau.</span><span class="mut small">Au clavier : touches 1 à 4 pour répondre, V ou F pour vrai ou faux, I pour l'indice, Entrée pour continuer (et, sur le bilan, pour lancer le round suivant) ; pour les questions de mémoire, 1 (je ne savais pas), 2 (à moitié), 3 (je savais).</span></div>
   <div class="item"><b>Effacer toute la progression</b><span class="mut small">Irréversible, sauf si tu as copié un code de sauvegarde.</span><button class="btn ghost" data-act="reset1" id="r1">Effacer…</button><button class="btn" data-act="reset2" id="r2" hidden style="background:var(--ko);color:#fff">Oui, tout effacer</button></div>
   <div class="item"><b>Verrouiller l'appli</b><span class="mut small">Oublie le code d'accès sur cet appareil. La progression est gardée.</span><button class="btn ghost" data-act="lock">Verrouiller</button></div>
   <p class="mut small">Contenu du ${esc(D.built.split('-').reverse().join('/'))} : ${D.notions.length} notions, ${D.defis.reduce((a, d) => a + d.i.length, 0)} défis, 18 chapitres. Droit des sociétés : dissolution exclue.</p>
  </div>`;
}

/* ---------- Séance ---------- */
function newRun(o) {
  R = Object.assign({ type: 'round', k: 'R', s: 'cs', label: '', N: NSZ, active: 0, fresh: [], rev: [], def: [], weak: [], ahead: [], fill: [], requeue: [], used: {}, retry: {}, noyau: {}, shown: 0, combo: 0, cbest: 0, fsr: 0, rc: 0, results: [], recs: [], cur: null, paused: false, test: null, ended: false, exhausted: false }, o);
  R.m0 = mastery(BYS[R.s]); R.k0 = mastered(BYS[R.s]); R.lv0 = levelOf(); R.K0 = recBest('K');
}
function mkItem(id, kind, test) {
  const n = NOT[id];
  if (!n) return DIT[id] ? mkDefi(DIT[id], test) : null;
  if (kind === 'vf' && !n.vf) kind = 'qcm';
  if (kind === 'ecrit' && !n.kw) kind = 'rappel';
  const it = { kind, id, n, test: !!test };
  if (kind === 'qcm') it.opts = shuffle([{ t: n.a, ok: true }].concat(n.l.map(t => ({ t, ok: false }))));
  return it;
}
function mkDefi(o, test) { return { kind: 'defi', id: o.id, o, test: !!test }; }
function fmt(id) { if (R && R.force) return R.force; const b = box(id); if (b === 0) return 'qcm'; if (b === 1) return 'vf'; if (b === 2) return 'rappel'; const o = ['qcm', 'vf', 'rappel']; if (NOT[id] && NOT[id].kw) o.push('ecrit'); return o[Math.floor(Math.random() * o.length)]; }
function take(arr) { while (arr.length) { const x = arr.shift(); if (!R.used[x.id]) return x; } return null; }
const avail = arr => arr.some(x => !R.used[x.id]);
function makeTest(s, chs, max, limit, key) {
  const ns = BYS[s].filter(n => chs.includes(n.ch));
  const groups = chs.map(c => shuffle(ns.filter(n => n.ch === c)).sort((a, b) => box(a.id) - box(b.id)));
  const nDef = Math.min(Math.round(max * 0.15), DBYS[s].filter(o => chs.includes(o.ch)).length);
  const pick = [];
  let g = 0;
  while (pick.length < max - nDef && groups.some(x => x.length)) { const gr = groups[g % groups.length]; if (gr.length) pick.push(gr.shift()); g++; }
  const items = pick.map(n => mkItem(n.id, n.vf && Math.random() < 0.4 ? 'vf' : 'qcm', true));
  shuffle(DBYS[s].filter(o => chs.includes(o.ch))).slice(0, max - items.length).forEach(o => items.push(mkDefi(o, true)));
  return { q: shuffle(items), i: 0, ok: 0, t: 0, limit, done: false, key, need: Math.ceil(items.length * 0.8) };
}
function startPlan(p) {
  const s = p.s, all = allCh(s), base = { s, k: p.k, label: KIND[p.k], plan: p };
  if (p.k === 'A') newRun(Object.assign(base, { order: 'A', fresh: freshOf(s, p.chs), rev: dueOf(s), def: defOf(s), weak: weakOf(s), ahead: freshOf(s, all), fill: fillOf(s) }));
  else if (p.k === 'R') newRun(Object.assign(base, { order: 'R', rev: dueOf(s), def: defOf(s), weak: weakOf(s), ahead: freshOf(s, all), fill: fillOf(s) }));
  else if (p.k === 'B') { newRun(Object.assign(base, { type: 'test', label: 'Boss · ' + groupName(s, p.g) })); R.test = makeTest(s, GROUPS[s][p.g], 20, BOSS_T, gKey(s, p.g)); R.N = R.test.q.length; }
  else if (p.k === 'E') { newRun(Object.assign(base, { type: 'test' })); R.test = makeTest(s, all, 30, EXAM_T, 'E' + s); R.N = R.test.q.length; }
  else newRun(Object.assign(base, { order: 'R', rev: errorsOf(s), def: defOf(s), weak: weakOf(s), fill: fillOf(s) }));
  go();
}
function startChapter(s, ch, weakMode) {
  const errs = errorsOf(s).filter(n => n.ch === ch), due = dueOf(s).filter(n => n.ch === ch && !errs.includes(n));
  newRun({ s, k: weakMode ? 'W' : 'C', label: (weakMode ? 'Point faible · ' : '') + chLabel(s, ch), order: 'R', fresh: weakMode ? [] : freshOf(s, [ch]), rev: errs.concat(due), def: defOf(s, [ch]), weak: weakOf(s, [ch]), ahead: weakMode ? freshOf(s, [ch]) : [], fill: fillOf(s, [ch]) });
  go();
}
function startWeak() { const w = weakest(); if (w) startChapter(w.s, w.ch, true); }
function startChapterBoss(s, ch) { newRun({ type: 'test', s, k: 'B', label: 'Boss · ' + chLabel(s, ch), bossCh: ch }); R.test = makeTest(s, [ch], 15, BOSS_T, 'C' + s + ch); R.N = R.test.q.length; go(); }
function startWrite(s, ch) { const ns = chNotions(s, ch).filter(n => n.kw); const seenFirst = shuffle(ns.filter(n => seen(n.id))).sort((a, b) => box(a.id) - box(b.id)).concat(shuffle(ns.filter(n => !seen(n.id)))); newRun({ s, k: 'H', label: 'Écrire · ' + chLabel(s, ch), force: 'ecrit', N: Math.min(NSZ, 10), rev: seenFirst }); go(); }
function startErrors(s) { newRun({ s, k: 'X', label: 'Mes erreurs', rev: errorsOf(s), weak: weakOf(s) }); go(); }
function go() { VIEW = 'run'; SHEET = null; R.cur = pickNext(); if (!R.cur) { R.exhausted = true; return endRun(); } startTick(); paintRun('top'); }

function pickNext() {
  if (R.test) {
    if (R.test.done) return null;
    if (R.test.i < R.test.q.length && R.test.t < R.test.limit) { const it = R.test.q[R.test.i++]; R.used[it.id] = 1; return it; }
    finishTest(); return { kind: 'testend' };
  }
  for (let j = 0; j < R.requeue.length; j++) if (R.requeue[j].at <= R.shown) { const x = R.requeue.splice(j, 1)[0]; return mkItem(x.id, x.k); }
  /* Le noyau d'un chapitre ne s'affiche qu'au tout premier contact avec ce chapitre */
  const noyau = (s, ch) => { const k = s + ch; if (R.noyau[k]) return null; R.noyau[k] = 1; return firstContact(s, ch) ? { kind: 'noyau', s, ch } : null; };
  if (R.fresh.length && !(R.fsr >= 4 && avail(R.rev))) {
    const n = R.fresh[0];
    const ny = noyau(n.s, n.ch); if (ny) return ny;
    R.fresh.shift();
    if (R.used[n.id] || seen(n.id)) return pickNext();
    R.used[n.id] = 1; R.fsr++; return mkItem(n.id, 'qcm');
  }
  R.fsr = 0; R.rc++;
  if (R.rc % 3 === 0) { const d = take(R.def); if (d) { R.used[d.id] = 1; return mkDefi(d); } }
  const r = take(R.rev); if (r) { R.used[r.id] = 1; return mkItem(r.id, fmt(r.id)); }
  const takeAhead = () => {
    const a = R.ahead.find(n => !R.used[n.id] && !seen(n.id)); if (!a) return null;
    const ny = noyau(a.s, a.ch); if (ny) return ny;
    R.used[a.id] = 1; return mkItem(a.id, 'qcm');
  };
  const takeWeak = () => { const w = take(R.weak); if (!w) return null; R.used[w.id] = 1; return mkItem(w.id, fmt(w.id)); };
  const nx = takeWeak() || takeAhead();
  if (nx) return nx;
  const d = take(R.def); if (d) { R.used[d.id] = 1; return mkDefi(d); }
  const f = take(R.fill); if (f) { R.used[f.id] = 1; return mkItem(f.id, fmt(f.id)); }
  if (R.requeue.length) { const x = R.requeue.shift(); return mkItem(x.id, x.k); }
  return null;
}
function finishTest() {
  const t = R.test; if (t.done) return;
  t.done = true; t.tot = t.q.length; t.won = t.ok >= t.need;
  const prev = S.boss[t.key];
  S.boss[t.key] = { best: Math.max(prev ? prev.best : 0, t.ok), tot: t.tot, won: !!(t.won || (prev && prev.won)), at: T() };
  save();
}
function answer(g) {
  const it = R.cur; if (!it || it.done) return;
  it.done = true; it.g = g;
  gradeCard(it.id, g);
  R.results.push({ id: it.id, kind: it.kind, g, test: it.test });
  if (it.test && g === 'ok') R.test.ok++;
  if (g === 'ok') { R.combo++; if (R.combo > R.cbest) R.cbest = R.combo; }
  else R.combo = 0;
  if (!it.test && g !== 'ok' && (R.retry[it.id] || 0) < 2 && R.shown + 1 < R.N) { R.retry[it.id] = (R.retry[it.id] || 0) + 1; R.requeue.push({ id: it.id, k: it.kind === 'defi' ? 'defi' : 'qcm', at: Math.min(R.shown + 3, R.N - 1) }); }
  R.shown++;
  paintRun('fb');
}
function nextStep() {
  if (R.test ? (R.test.done && R.cur && R.cur.kind === 'testend') : R.shown >= R.N) return endRun();
  R.cur = pickNext();
  if (!R.cur) { if (!R.test) R.exhausted = true; return endRun(); }
  paintRun('top');
}
function startTick() { stopTick(); lastTs = Date.now(); tickH = setInterval(onTick, 1000); }
function stopTick() { if (tickH) clearInterval(tickH); tickH = null; }
function onTick() {
  const now = Date.now(); let dt = (now - lastTs) / 1000; lastTs = now;
  if (!R || R.ended || R.paused || document.visibilityState !== 'visible') return;
  if (dt > 2.5 || dt < 0) dt = 1;
  R.active += dt; if (R.test && !R.test.done) R.test.t += dt;
  addTime(dt); paintTimer();
}
document.addEventListener('visibilitychange', () => { lastTs = Date.now(); if (document.visibilityState === 'hidden' && S) saveNow(); if (document.visibilityState === 'visible' && D && VIEW !== 'run') syncNow(false); });
window.addEventListener('pagehide', () => { if (S) saveNow(); });
function endRun(quit) {
  if (!R || R.ended) return;
  R.ended = true; stopTick();
  if (R.test && !R.test.done && !quit && R.test.i > 0) finishTest();
  const firstTry = {}; R.results.forEach(x => { if (!(x.id in firstTry)) firstTry[x.id] = x.g; });
  R.ok = Object.values(firstTry).filter(g => g === 'ok').length; R.tot = Object.keys(firstTry).length;
  const full = R.test ? R.test.done : R.shown >= R.N;
  if (!quit && (full || (R.exhausted && R.shown >= Math.ceil(R.N / 2)))) {
    S.blocks['r' + DEV + Date.now().toString(36)] = { done: 1, r: 1, k: R.k, s: R.s, q: R.shown, ok: R.ok, tot: R.tot, cb: R.cbest, z: R.N, sec: Math.round(R.active), at: T(), ts: Date.now() };
    R.counted = true;
    if (!R.test && SIZES.includes(R.N) && R.shown >= R.N) {
      const k = 'Q' + R.N, prev = recBest(k), perfect = R.results.every(x => x.g === 'ok');
      if (perfect) R.recs.push(`Round parfait : ${R.N} sur ${R.N} du premier coup`);
      else if (prev && R.ok > prev) R.recs.push(`Meilleur score en round de ${R.N} : ${R.ok} justes du premier coup`);
      setRec(k, R.ok, R.N, perfect);
    }
  }
  if (R.cbest > R.K0 && R.cbest >= 3) { setRec('K', R.cbest, 0, false); R.recs.push(`Record de série : ${R.cbest} bonnes réponses d'affilée`); }
  saveNow(); VIEW = 'end'; paintEnd();
  setTimeout(() => syncNow(false), 300);
}

/* ---------- Écran de séance ---------- */
function paintRun(mode) {
  const it = R.cur; if (!it) return;
  const y0 = window.scrollY;
  const s = R.s;
  let body = '';
  if (it.kind === 'noyau') {
    const c = SUBJ[it.s].chapters[it.ch];
    body = `<div class="kind">Le noyau · ${esc(c.code)} ${esc(c.t)}</div><p class="mut small" style="margin-bottom:12px">Lis-le une fois, sans chercher à tout retenir : les questions qui suivent font le travail de mémoire.</p><div class="prose">${c.noyau}</div>${c.tableau ? `<h3 style="margin:18px 0 8px;font-size:17px">Le tableau des avant-contrats</h3><div class="scroll">${c.tableau}</div>` : ''}${c.pieges ? `<details style="margin-top:16px"><summary style="font-weight:650;min-height:44px">Les pièges de la leçon</summary><div class="prose">${c.pieges}</div></details>` : ''}`;
  } else if (it.kind === 'testend') {
    const t = R.test;
    body = `<div class="endcard" style="text-align:center"><span class="mut">${t.key[0] === 'E' ? 'Examen blanc' : 'Boss'}</span><div class="big">${t.ok}/${t.tot}</div><h2>${t.won ? (t.key[0] === 'E' ? 'Réussi' : 'Boss battu') : `Il fallait ${t.need}`}</h2><p class="mut small">Les questions ratées sont dans « Erreurs » et reviennent dans tes prochains rounds.</p></div>`;
  } else body = itemHtml(it);
  const isQ = it.kind !== 'noyau' && it.kind !== 'testend', qn = Math.min(R.N, R.shown + (isQ && !it.done ? 1 : 0)), tst = R.test && !R.test.done;
  const big = tst ? `<span class="timer boss num" id="tm" aria-label="Temps restant">${fmtMS(R.test.limit - R.test.t)}</span>` : `<span class="timer num" aria-label="Question ${qn} sur ${R.N}">${qn}/${R.N}</span>`;
  const rec = R.combo > R.K0 && R.K0 >= 3;
  const l2 = `<div class="l2"><span class="chrono num">${tst ? `Question ${qn} sur ${R.N}` : `${ICON.clock}<b id="tm">${fmtMS(R.active)}</b>`}<span class="mut">· aujourd'hui <span id="td">${fmtHM(todaySec())}</span></span></span>${R.combo >= 2 ? `<span class="combo num${rec ? ' rec' : R.combo >= 5 ? ' hot' : ''}">Série ×${R.combo}${rec ? ' · record' : ''}</span>` : ''}</div>`;
  const prog = R.shown / Math.max(1, R.N) * 100;
  APP.innerHTML = `<div class="run c-${s}"><div class="rbar"><div class="l1"><button class="icon" data-act="quit" aria-label="Quitter">${ICON.x}</button><div class="rtitle"><span class="chip">${esc(SUBJ[s].court)}</span><b>${esc(R.label)}</b></div>${big}<button class="icon" data-act="pause" aria-label="Pause">${ICON.pause}</button></div>${l2}<div class="prog"><i id="pg" style="width:${Math.max(0, Math.min(100, prog))}%"></i></div></div><div class="rbody" id="rb">${body}</div><div class="foot"><div id="ft">${footHtml()}</div></div>${R.paused ? `<div class="pause"><div><h2>En pause</h2><p class="mut">Le chrono est arrêté.</p><button class="btn sc" data-act="resume">Reprendre</button></div></div>` : ''}${SHEET === 'quit' ? quitSheet() : ''}</div>`;
  if (mode === 'top') { window.scrollTo(0, 0); return; }
  window.scrollTo(0, y0);
  if (mode === 'fb') { const el = document.querySelector('#rb .fb, #rb .answer, #rb .hint'); if (el) { const r = el.getBoundingClientRect(); if (r.top > innerHeight * 0.6) window.scrollTo({ top: window.scrollY + r.top - innerHeight * 0.28, behavior: 'smooth' }); } }
}
function paintTimer() {
  const el = document.getElementById('tm'); if (!el || !R) return;
  el.textContent = R.test && !R.test.done ? fmtMS(R.test.limit - R.test.t) : fmtMS(R.active);
  const td = document.getElementById('td'); if (td) td.textContent = fmtHM(todaySec());
}
function paintFoot() { const f = document.getElementById('ft'); if (f) f.innerHTML = footHtml(); }
function quitSheet() {
  const left = Math.max(0, R.N - R.shown), tst = !!R.test;
  return `<div class="sheet" data-act="closesheet"><div data-stop="1"><h2>${tst ? 'Abandonner le boss ?' : 'Quitter le round ?'}</h2><p class="mut small">${left ? `Encore ${pl(left, 'question')}. ` : ''}Tes réponses sont gardées, mais ${tst ? 'le boss ne compte que s\'il va jusqu\'au bout' : 'le round ne compte dans l\'objectif du jour que s\'il est fini'}.</p><button class="btn sc" data-act="closesheet">Continuer</button><button class="btn ghost" data-act="dquit">Quitter</button></div></div>`;
}
const LETTERS = ['A', 'B', 'C', 'D'];
const REF = /\b(?:[Aa]rt\.\s*(?:[LRD]\.\s*)?\d+(?:-\d+)*(?:\s*al\.\s*\d+)?|(?:Com\.|Civ\.\s*\d(?:re|e)|Ass\.\s*plén\.|Ch\.\s*mixte|Ch\.\s*réunies|Soc\.|Req\.|CJCE|CJUE)[^.;:()]{0,24}?\d{4})/;
function itemHtml(it) {
  const n = it.n;
  if (it.kind === 'qcm') {
    let h = `<div class="kind">${it.test ? 'Question' : 'QCM'}</div><div class="q">${esc(n.q)}</div><div class="opts">`;
    it.opts.forEach((o, i) => {
      let cls = '';
      if (it.done && o.ok) cls = 'ok'; else if (o.picked && !o.ok) cls = 'ko'; else if (o.off) cls = 'off';
      h += `<button class="opt ${cls}" data-act="opt" data-i="${i}" ${it.done || o.picked || o.off ? 'disabled' : ''}><span class="k">${LETTERS[i]}</span><span>${esc(o.t)}</span></button>`;
    });
    h += '</div>';
    if (it.hintShown && !it.done) h += `<div class="hint">${esc(it.hintText)}</div>`;
    if (it.done) h += fbHtml(it, it.g, `Réponse : ${n.a}`, n.e, n.t);
    return h;
  }
  if (it.kind === 'vf') {
    let h = `<div class="kind">Vrai ou faux ?</div><div class="q">${esc(n.vf)}</div>`;
    if (it.done) h += fbHtml(it, it.g, `C'est ${n.vfv ? 'vrai' : 'faux'}.`, n.e, n.t);
    return h;
  }
  if (it.kind === 'rappel') {
    let h = `<div class="kind">De mémoire</div><div class="q">${esc(n.q)}</div>`;
    if (!it.revealed) h += `<p class="mut small">Formule ta réponse dans ta tête (ou à voix haute), puis vérifie.</p>`;
    else h += `<div class="answer"><b>${esc(n.a)}</b><span class="ex">${esc(n.e)}</span><span class="mut small">Règle : ${esc(n.t)}</span></div>`;
    if (it.done) h += `<p class="mut small" style="margin-top:12px">${it.g === 'ok' ? 'Noté : tu savais.' : it.g === 'mid' ? 'Noté : à moitié, elle revient demain.' : 'Noté : elle revient dans quelques questions.'}</p>`;
    return h;
  }
  if (it.kind === 'ecrit') {
    let h = `<div class="kind">Écris ta réponse</div><div class="q">${esc(n.q)}</div>`;
    if (!it.done) h += `<textarea id="ans" class="field" rows="4" placeholder="Ta réponse, en une ou deux phrases" autocapitalize="sentences">${esc(it.draft || '')}</textarea><p class="mut small" style="margin-top:8px">L'appli cherche les idées clés de la règle, pas les mots exacts.</p>`;
    else h += ecritFb(it);
    return h;
  }
  if (it.kind === 'defi') {
    const o = it.o;
    let h = `<div class="kind">Défi · ${esc(o.d.t)}</div><p class="mut small" style="margin-bottom:8px">${esc(o.d.d)}</p><div class="q">${esc(o.it.x)}</div><div class="opts">`;
    o.d.c.forEach((c, i) => {
      let cls = ''; if (it.done && i === o.it.c) cls = 'ok'; else if (it.done && i === it.picked) cls = 'ko';
      h += `<button class="opt ${cls}" data-act="dopt" data-i="${i}" ${it.done ? 'disabled' : ''}><span class="k">${LETTERS[i]}</span><span>${esc(c)}</span></button>`;
    });
    h += '</div>';
    if (it.done) h += fbHtml(it, it.g, `Réponse : ${o.d.c[o.it.c]}`, o.it.e, '');
    return h;
  }
  return '';
}
function claudePrompt(it) {
  const n = it.n;
  return `Corrige ma réponse de cours (${SUBJ[n.s].nom}, ${chLabel(n.s, n.ch)}).\n\nQuestion : ${n.q}\n\nMa réponse : ${it.typed || '(je n\'ai pas su répondre)'}\n\nRéponse de référence, tirée de mon cours : ${n.a}. ${n.e}\n\nConsigne : corrige uniquement le fond. Dis d'abord si ma réponse est juste, incomplète ou fausse. Donne au plus 3 priorités. Termine par la règle à retenir en une phrase. Langage simple, sans métaphore.`;
}
function ecritFb(it) {
  const n = it.n, r = it.kw || { hits: [] }, spec = n.kw || [], groups = spec.filter(Array.isArray), pol = typeof spec[0] === 'string' ? spec[0] : null;
  let chips = '';
  if (pol) chips += `<span class="kw ${r.polOk === true ? 'ok' : r.polOk === false ? 'ko' : ''}">${r.polOk === true ? '✓ ' : r.polOk === false ? '✗ ' : ''}${pol === '+' ? 'Oui' : 'Non'}</span>`;
  groups.forEach((g, i) => { const hit = !!(r.hits && r.hits[i]); chips += `<span class="kw ${hit ? 'ok' : 'ko'}">${hit ? '✓' : '✗'} ${esc(g[0])}</span>`; });
  const v = it.g === 'ok' ? 'Juste' : it.g === 'mid' ? 'Incomplète' : 'À revoir';
  const url = 'https://claude.ai/new?q=' + encodeURIComponent(claudePrompt(it));
  return `<div class="fb ${it.g === 'ok' ? 'good' : it.g === 'mid' ? 'mid' : 'bad'}"><span class="verdict">${v}</span><span class="mine">${it.typed ? '« ' + esc(it.typed) + ' »' : 'Pas de réponse'}</span><div class="kws" aria-label="Idées clés attendues">${chips}</div><span class="ans">Réponse : ${esc(n.a)}</span><span class="ex">${esc(n.e)}</span><span class="mut small">Règle : ${esc(n.t)}</span><a class="btn ghost" data-act="askclaude" href="${esc(url)}" target="_blank" rel="noopener">Faire corriger par Claude</a></div>`;
}
function fbHtml(it, g, ans, ex, rule) {
  const v = g === 'ok' ? (it.kind === 'vf' || it.kind === 'defi' ? 'Juste' : 'Juste du premier coup') : g === 'mid' ? "Juste, avec l'indice" : 'Faux';
  return `<div class="fb ${g === 'ok' ? 'good' : g === 'mid' ? 'mid' : 'bad'}"><span class="verdict">${v}</span><span class="ans">${esc(ans)}</span><span class="ex">${esc(ex)}</span>${rule ? `<span class="mut small">Règle : ${esc(rule)}</span>` : ''}</div>`;
}
function footHtml() {
  const it = R.cur; if (!it) return '';
  const nextLbl = !R.test && R.shown >= R.N ? 'Voir le bilan' : 'Suite';
  if (it.kind === 'noyau') return `<button class="btn sc" data-act="next">Aux questions</button>`;
  if (it.kind === 'testend') return `<button class="btn sc" data-act="next">Voir le bilan</button>`;
  if (it.done) return `<button class="btn sc" data-act="next">${nextLbl}</button>`;
  if (it.kind === 'qcm') return it.test || it.hintShown ? '' : `<button class="btn ghost" data-act="hint">Indice</button>`;
  if (it.kind === 'vf') return `<div class="row"><button class="btn ghost" data-act="vf" data-v="1">Vrai</button><button class="btn ghost" data-act="vf" data-v="0">Faux</button></div>`;
  if (it.kind === 'ecrit') return `<div class="row"><button class="btn ghost" data-act="ecritskip">Je ne sais pas</button><button class="btn sc" data-act="ecritok">Corriger</button></div>`;
  if (it.kind === 'rappel') return it.revealed ? `<div class="grades"><button class="btn ghost" data-act="self" data-g="ko">Je ne savais pas</button><button class="btn ghost" data-act="self" data-g="mid">À moitié</button><button class="btn sc" data-act="self" data-g="ok">Je savais</button></div>` : `<button class="btn sc" data-act="reveal">Voir la réponse</button>`;
  return '';
}
function giveHint(it) {
  if (it.hintShown) return;
  const wrong = it.opts.map((o, i) => (!o.ok && !o.picked && !o.off ? i : -1)).filter(i => i >= 0);
  if (wrong.length > 1) it.opts[wrong[Math.floor(Math.random() * wrong.length)]].off = true;
  const m = (it.n.e || '').match(REF);
  it.hintText = (m ? `Piste : pense à ${m[0].replace(/\s+/g, ' ')}. ` : '') + 'Une mauvaise réponse a été retirée.';
  it.hintShown = true;
}
function pickOpt(i) {
  const it = R.cur; if (!it || it.done) return;
  const o = it.opts[i]; if (!o || o.picked || o.off) return;
  o.picked = true;
  if (o.ok) return answer(it.hintShown || it.second ? 'mid' : 'ok');
  if (!it.test && !it.second) { it.second = true; giveHint(it); paintRun('fb'); return; }
  answer('ko');
}

/* ---------- Bilan ---------- */
function paintEnd() {
  const s = R.s, m1 = mastery(BYS[s]), k1 = mastered(BYS[s]), t = R.test;
  const miss = [], seenIds = {};
  R.results.filter(x => x.g !== 'ok').sort((a, b) => (a.g === 'ko' ? 0 : 1) - (b.g === 'ko' ? 0 : 1)).forEach(x => { if (!seenIds[x.id] && miss.length < 3) { seenIds[x.id] = 1; miss.push(x.id); } });
  const keep = miss.map(id => {
    const n = NOT[id];
    if (n) return `<div class="rule"><b>${esc(n.t)}</b><span>${esc(n.a)}</span><span class="e">${esc(n.e)}</span></div>`;
    const o = DIT[id]; return `<div class="rule"><b>${esc(o.it.x)}</b><span>${esc(o.d.c[o.it.c])}</span><span class="e">${esc(o.it.e)}</span></div>`;
  }).join('');
  const exam = t && t.key[0] === 'E';
  const title = t ? (!t.done ? 'Boss abandonné' : exam ? 'Examen blanc terminé' : t.won ? 'Boss battu' : 'Boss pas encore battu') : R.counted ? 'Round terminé' : 'Round interrompu';
  const gq = goalQ(), dq = doneQ(), rd = roundsToday(), p = nextPlan(), w = weakest();
  const score = t && t.done ? `<div class="big">${t.ok}/${t.tot}</div><span class="mut">${exam ? 'justes' : `il en fallait ${t.need}`} · meilleure série ×${R.cbest}</span>` : `<div class="big">${R.ok}/${R.tot}</div><span class="mut">justes du premier coup · meilleure série ×${R.cbest} · round en ${fmtMS(R.active)}</span>`;
  let note = '';
  if (R.exhausted) note = R.counted ? `Round écourté à ${pl(R.shown, 'question')} : plus rien d'autre à travailler ici pour l'instant.` : `Plus rien à travailler ici pour l'instant${R.shown ? ' : round trop court pour compter' : ''}.`;
  else if (!R.counted && !t) note = 'Round interrompu : il ne compte pas dans l\'objectif, mais tes réponses sont gardées.';
  const retry = t && t.done && !exam && !t.won;
  APP.innerHTML = `<div class="wrap c-${s}"><span class="chip">${esc(SUBJ[s].nom)}</span><h1 style="margin:6px 0 16px">${esc(title)}</h1>
   ${levelOf() > R.lv0 ? `<div class="note" style="font-weight:650">Niveau ${levelOf()} atteint : ${mastered(BYS.cs) + mastered(BYS.soc)} notions maîtrisées.</div>` : ''}${R.recs.map(x => `<div class="note" style="font-weight:650">${esc(x)}</div>`).join('')}
   <div class="endcard">${score}</div>
   <div class="stats"><div class="stat"><b class="num">${dq} / ${gq}</b><span>questions du jour · ${pl(rd, 'round')} · ${fmtHM(todaySec())} de travail</span>${bar(dq / gq * 100)}</div><div class="stat"><b class="num">${pct(m1)} %</b><span>maîtrise (${m1 >= R.m0 ? '+' : ''}${pct(m1) - pct(R.m0)} pts) · ${k1} maîtrisées</span>${bar(pct(m1))}</div></div>
   ${note ? `<p class="note">${esc(note)}</p>` : ''}
   ${keep ? `<div class="sec">À retenir (${miss.length})</div><div class="keep">${keep}</div>` : `<p class="mut">Aucune erreur : rien à reprendre.</p>`}
   <div style="display:grid;gap:10px;margin-top:20px">${retry ? `<button class="btn sc" data-act="retry">Retenter le boss</button>` : ''}<button class="btn ${retry ? 'ghost' : 'sc'} c-${p.s}" data-act="round">Round suivant · ${esc(SUBJ[p.s].court)} · ${esc(KIND[p.k])}</button>${w ? `<button class="btn ghost" data-act="weak">Round point faible · ${esc(chLabel(w.s, w.ch))}</button>` : ''}<button class="btn ghost" data-go="home">Accueil</button></div></div>`;
  window.scrollTo(0, 0);
}

/* ---------- Verrou ---------- */
function lockView(mode) {
  const off = mode === 'offline';
  APP.innerHTML = `<div class="lock"><div><h1>Révisions L3</h1><p class="mut">Sociétés et contrats spéciaux, le fond du cours.</p>${off ? `<p class="err">Le contenu n'est pas encore sur cet appareil. Ouvre l'appli une première fois avec du réseau.</p><button class="btn" data-act="reload">Réessayer</button>` : `<form id="lf" style="display:grid;gap:12px"><label for="code" class="small mut">Code d'accès</label><input id="code" class="field" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><span id="lerr" class="err" hidden></span><button class="btn" type="submit">Ouvrir</button></form>`}</div></div>`;
  const f = document.getElementById('lf');
  if (f) f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const code = document.getElementById('code').value.trim().toLowerCase(), er = document.getElementById('lerr');
    if (!code) return;
    try { D = await decrypt(ENC, code); setLS(LSC, code); start(); }
    catch (e) { er.hidden = false; er.textContent = e && e.message === 'nocrypto' ? "Ce navigateur ne peut pas déchiffrer le contenu : ouvre l'adresse en https dans Safari." : 'Code incorrect.'; }
  });
}
function start() { index(); VIEW = 'home'; render(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} setTimeout(() => syncNow(false), 600); }

/* ---------- Événements ---------- */
APP.addEventListener('click', ev => {
  const t = ev.target.closest('[data-act],[data-go]'); if (!t) return;
  const a = t.dataset.act, g = t.dataset.go;
  if (g) { VIEW = g; SHEET = null; R = VIEW === 'home' ? null : R; render(); return; }
  switch (a) {
    case 'round': startPlan(nextPlan()); break;
    case 'size': NSZ = +t.dataset.z; setLS(LSN, String(NSZ)); render(); break;
    case 'weak': startWeak(); break;
    case 'retry': { const o = R; if (o && o.plan && o.plan.k === 'B') startPlan(o.plan); else if (o && o.bossCh != null) startChapterBoss(o.s, o.bossCh); break; }
    case 'closesheet': if (ev.target === t || t.tagName === 'BUTTON') { SHEET = null; VIEW === 'run' ? paintRun() : render(); } break;
    case 'chapter': CHV = { s: t.dataset.s, ch: +t.dataset.ch, tab: 'noyau' }; VIEW = 'chapter'; render(); break;
    case 'chtab': CHV.tab = t.dataset.tab; render(); break;
    case 'freech': startChapter(CHV.s, CHV.ch, false); break;
    case 'chboss': startChapterBoss(CHV.s, CHV.ch); break;
    case 'freeerr': startErrors(t.dataset.s); break;
    case 'hideinstall': setLS(LSI, '1'); render(); break;
    case 'next': nextStep(); break;
    case 'hint': giveHint(R.cur); paintRun('fb'); break;
    case 'opt': pickOpt(+t.dataset.i); break;
    case 'dopt': { const it = R.cur; if (it.done) break; it.picked = +t.dataset.i; answer(it.picked === it.o.it.c ? 'ok' : 'ko'); break; }
    case 'vf': { const it = R.cur; if (it.done) break; answer((t.dataset.v === '1') === it.n.vfv ? 'ok' : 'ko'); break; }
    case 'reveal': R.cur.revealed = true; paintRun('fb'); break;
    case 'self': answer(t.dataset.g); break;
    case 'pause': R.paused = true; paintRun(); break;
    case 'resume': R.paused = false; lastTs = Date.now(); paintRun(); break;
    case 'quit': SHEET = 'quit'; paintRun(); break;
    case 'dquit': SHEET = null; endRun(true); break;
    case 'export': { const code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); const ta = document.getElementById('exp'); ta.hidden = false; ta.value = code; ta.select(); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => toast('Code copié.'), () => toast('Sélectionne le code et copie-le.')); break; }
    case 'import': { try { const o = JSON.parse(decodeURIComponent(escape(atob(document.getElementById('imp').value.trim().replace(/\s+/g, ''))))); if (!o || o.v !== 1) throw 0; if (!o.tdev) o.tdev = { ['old-' + (o.upd || 0)]: Object.assign({}, (o.time && o.time.days) || {}) }; S = mergeState(S, Object.assign(blank(), o)); saveNow(); toast('Progressions fusionnées.'); VIEW = 'home'; render(); } catch (e) { toast('Code illisible : recopie-le en entier.'); } break; }
    case 'write': startWrite(CHV.s, CHV.ch); break;
    case 'ecritok': { const it = R.cur; const ta = document.getElementById('ans'); const val = ta ? ta.value.trim() : ''; if (!val) { toast("Écris au moins quelques mots, ou touche « Je ne sais pas »."); break; } it.typed = val; it.kw = kwGrade(val, it.n.kw); answer(it.kw.g === 3 ? 'ok' : it.kw.g === 2 ? 'mid' : 'ko'); break; }
    case 'ecritskip': { const it = R.cur; it.typed = ''; it.kw = { g: 1, hits: [], polOk: null }; answer('ko'); break; }
    case 'askclaude': try { navigator.clipboard && navigator.clipboard.writeText(claudePrompt(R.cur)).then(() => toast('Demande copiée aussi : colle-la si Claude ne la montre pas.'), () => {}); } catch (e) {} break;
    case 'syncon': { const v = (document.getElementById('tok').value || '').trim(); if (!/^(ghp_|github_pat_)[A-Za-z0-9_]{20,}$/.test(v)) { toast('Ce n\'est pas un jeton GitHub : il commence par ghp_.'); break; } setLS('rl3-gh', v); syncMsg = ''; toast('Synchro en cours…'); syncNow(true); break; }
    case 'syncnow': syncNow(true); break;
    case 'syncoff': delLS('rl3-gh'); delLS('rl3-gist'); delLS('rl3-sync-at'); syncMsg = ''; render(); toast('Synchro désactivée sur cet appareil.'); break;
    case 'install': if (BIP) { BIP.prompt(); BIP.userChoice.finally(() => { BIP = null; render(); }); } break;
    case 'reset1': document.getElementById('r1').hidden = true; document.getElementById('r2').hidden = false; break;
    case 'reset2': S = blank(); saveNow(); toast('Progression effacée.'); VIEW = 'home'; render(); break;
    case 'lock': delLS(LSC); location.reload(); break;
    case 'reload': location.reload(); break;
  }
});

document.addEventListener('keydown', ev => {
  if (VIEW === 'end' && ev.key === 'Enter' && !ev.metaKey && !ev.ctrlKey) { const b = document.querySelector('.wrap [data-act=round]'); if (b) { ev.preventDefault(); b.click(); } return; }
  if (VIEW !== 'run' || !R || !R.cur || R.ended || R.paused || SHEET === 'quit' || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const k = ev.key.toLowerCase(), it = R.cur, q = sel => document.querySelector(sel);
  if (k === 'enter' || k === ' ') {
    if (it.kind === 'rappel' && it.revealed && !it.done) return;
    const b = q('#ft .btn.sc'); if (b) { ev.preventDefault(); b.click(); } return;
  }
  if (it.done) return;
  if ((it.kind === 'qcm' || it.kind === 'defi') && /^[1-4a-d]$/.test(k)) { const i = /[1-4]/.test(k) ? +k - 1 : 'abcd'.indexOf(k); const b = q(`[data-act=${it.kind === 'qcm' ? 'opt' : 'dopt'}][data-i="${i}"]`); if (b && !b.disabled) b.click(); return; }
  if (it.kind === 'vf' && (k === 'v' || k === 'f')) { const b = q(`[data-act=vf][data-v="${k === 'v' ? 1 : 0}"]`); if (b) b.click(); return; }
  if (it.kind === 'qcm' && k === 'i') { const b = q('[data-act=hint]'); if (b) b.click(); return; }
  if (it.kind === 'rappel' && it.revealed && /^[123]$/.test(k)) { const b = q(`[data-act=self][data-g="${['ko', 'mid', 'ok'][+k - 1]}"]`); if (b) b.click(); }
});

APP.addEventListener('input', ev => { if (ev.target.id === 'ans' && R && R.cur) R.cur.draft = ev.target.value; });
/* ---------- Démarrage ---------- */
async function boot() {
  S = loadState();
  try { const r = await fetch('data.enc'); if (!r.ok) throw new Error('http'); ENC = await r.json(); }
  catch (e) { return lockView('offline'); }
  const code = getLS(LSC);
  if (code) { try { D = await decrypt(ENC, code); } catch (e) { D = null; } }
  if (D) start(); else lockView();
}
if ('serviceWorker' in navigator) {
  /* Nouvelle version installée : l'appli se recharge d'elle-même, sauf en plein round */
  const hadCtl = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl && !reloaded && VIEW !== 'run') { reloaded = true; location.reload(); } });
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
window.__rl3 = { get R() { return R; }, get S() { return S; }, get D() { return D; }, nextPlan: () => nextPlan(), goalQ: () => goalQ(), doneQ: () => doneQ(), weakest: () => weakest(), roundsToday: () => roundsToday() };
boot();
})();
