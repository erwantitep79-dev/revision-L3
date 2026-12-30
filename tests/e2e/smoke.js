#!/usr/bin/env node
/* Parcours complet de l'appli dans Chromium, sur un site de test (contenu fictif, code « test »), avec un faux GitHub pour la synchro.
   Prérequis : Playwright et Chromium (ils ne sont pas des dépendances du dépôt).
   Usage : node tests/e2e/smoke.js [platini|bixente]   → construit le site de test dans un dossier temporaire, le sert, déroule le parcours.
   Sortie : 0 si tout passe, 1 sinon. Ne touche ni au vrai data.enc, ni à une progression réelle, ni à GitHub. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const SITE = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-site-'));
execFileSync(process.execPath, [path.join(__dirname, 'build-test-site.js'), SITE], { stdio: 'inherit' });
const HDC = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'pack-hdc-test.json'), 'utf8'), ARTICLES = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'pack-articles-test.json'), 'utf8');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.enc': 'application/json', '.md': 'text/markdown; charset=utf-8' };

/* Faux GitHub : juste ce que la synchro utilise (lister, lire, créer, modifier un gist).
   Il tourne sur une autre adresse que l'appli, comme le vrai : le cache hors ligne (sw.js) ne garde que les fichiers de l'appli. */
const GISTS = {}; let gistN = 0;
const gistOut = g => ({ id: g.id, description: g.description, files: Object.fromEntries(Object.entries(g.files).map(([k, v]) => [k, { filename: k, content: v, truncated: false }])) });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS' };
function fakeGitHub(req, res, u, body) {
  const send = (code, o) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json' }, CORS)); res.end(JSON.stringify(o)); };
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  const m = u.pathname.match(/^\/gh\/gists(?:\/([^/]+))?$/); if (!m) return send(404, {});
  if (!m[1] && req.method === 'GET') return send(200, Number(u.searchParams.get('page') || 1) > 1 ? [] : Object.values(GISTS).map(gistOut));
  if (!m[1] && req.method === 'POST') { const b = JSON.parse(body), g = { id: 'g' + (++gistN), description: b.description, files: {} }; Object.entries(b.files).forEach(([k, v]) => { g.files[k] = v.content; }); GISTS[g.id] = g; return send(201, gistOut(g)); }
  const g = GISTS[m[1]]; if (!g) return send(404, {});
  if (req.method === 'GET') return send(200, gistOut(g));
  if (req.method === 'PATCH') { Object.entries(JSON.parse(body).files || {}).forEach(([k, v]) => { g.files[k] = v.content; }); return send(200, gistOut(g)); }
  return send(405, {});
}
const ghServer = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); let body = ''; req.on('data', c => { body += c; }); req.on('end', () => fakeGitHub(req, res, u, body)); });
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = decodeURIComponent(u.pathname), f = path.join(SITE, p === '/' ? 'index.html' : p);
  if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});

const results = []; let failed = 0;
const check = (ok, label) => { results.push(`${ok ? '✓' : '✗'} ${label}`); if (!ok) failed++; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  await new Promise(r => ghServer.listen(0, '127.0.0.1', r));
  const URL0 = `http://127.0.0.1:${server.address().port}/`, GHAPI = `http://127.0.0.1:${ghServer.address().port}/gh`;
  const browser = await chromium.launch();
  const errors = [];
  const device = async (vp, extra) => {
    const ctx = await browser.newContext(Object.assign({ viewport: vp || { width: 1280, height: 860 }, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] }, extra || {}));
    await ctx.addInitScript(api => { try { localStorage.setItem('rl3-api', api); } catch (e) {} }, GHAPI);
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push('console: ' + m.text()); });
    return page;
  };
  const page = await device();
  const text = (pg = page) => pg.evaluate(() => document.getElementById('app').innerText);
  const clean = async (label, pg = page) => { const t = await text(pg); check(!/\bNaN\b|\bundefined\b|\[object Object\]/.test(t), `${label} : ni NaN, ni undefined à l'écran`); };
  const click = (sel, pg = page) => pg.click(sel);
  const tab = (k, pg = page) => pg.click(`nav.tabs [data-tab=${k}]`);
  const rv = (fn, arg, pg = page) => pg.evaluate(fn, arg);
  const unlock = async (pg, id = 'platini', code = 'test') => { await pg.goto(URL0); await pg.click(`[data-act=compte][data-id=${id}]`); await pg.waitForSelector('#code'); await pg.fill('#code', code); await pg.click('[data-act=unlock]'); await pg.waitForSelector('nav.tabs'); };
  /* Répond juste à tout ce qui se présente, jusqu'au bilan */
  const playRun = async (pg = page, wrong = () => false) => {
    let guard = 0, n = 0;
    while (guard++ < 200) {
      if (await pg.$('[data-act=coreok]')) { await pg.click('[data-act=coreok]'); continue; }
      const opts = await pg.$$('button.opt:not([disabled])');
      if (opts.length) {
        const ts = await Promise.all(opts.map(o => o.innerText())), good = ts.findIndex(t => /exacte|juste|d'assurance \d/.test(t) && !/fausse/.test(t));
        const k = wrong(n++) ? ts.findIndex((t, i) => i !== good) : good; await opts[k >= 0 ? k : 0].click();
        if (await pg.$('[data-act=next1]')) await pg.click('[data-act=next1]');
        continue;
      }
      if (await pg.$('[data-act=next1]')) { await pg.click('[data-act=next1]'); continue; }
      if (await pg.$('[data-act=idk]')) { await pg.click('[data-act=idk]'); continue; }
      if (await pg.$('[data-act=reveal]')) { await pg.click('[data-act=reveal]'); continue; }
      if (await pg.$('[data-act=self][data-g="3"]')) { await pg.click('[data-act=self][data-g="3"]'); continue; }
      break;
    }
  };

  /* Un argument (« platini » ou « bixente ») ne joue qu'une moitié du parcours : les deux peuvent tourner en même temps */
  const SEUL = process.argv[2] || '';
  if (SEUL !== 'bixente') {
  /* Déverrouillage */
  await page.goto(URL0);
  await page.waitForSelector('[data-act=compte]'); check(/Qui révise/.test(await text()) && /Platini/.test(await text()) && /Bixente/.test(await text()), 'appareil neuf : on choisit son compte');
  await click('[data-id=platini]'); await page.waitForSelector('#code');
  await page.fill('#code', 'faux'); await click('[data-act=unlock]');
  await page.waitForSelector('#cerr:not([hidden])'); check(/Code incorrect/.test(await text()), 'mauvais code refusé');
  await page.fill('#code', 'test'); await click('[data-act=unlock]');
  await page.waitForSelector('nav.tabs'); check(/PLATINI/.test(await text()), 'déverrouillage avec le bon code');
  await clean("Aujourd'hui");

  /* PC : barre latérale */
  const nb = await rv(() => { const r = document.querySelector('nav.tabs').getBoundingClientRect(); return { x: r.x, w: r.width, h: r.height }; });
  check(nb.x === 0 && Math.round(nb.w) === 232 && Math.round(nb.h) === 860, `PC : barre latérale à gauche (${JSON.stringify(nb)})`);

  /* Un round : réponses justes, « Signaler une erreur » après la correction */
  await click('#primary'); await page.waitForSelector('.run');
  for (let k = 0; k < 3 && await page.$('[data-act=coreok]'); k++) await click('[data-act=coreok]');
  const first = await page.$$('button.opt'); const ft = await Promise.all(first.map(o => o.innerText()));
  await first[ft.findIndex(t => /exacte|juste/.test(t) && !/fausse/.test(t))].click();
  check(!!(await page.$('[data-act=flag]')), 'après la correction : bouton « Signaler une erreur »');
  await click('[data-act=flag]'); await page.check('input[name=flagw][value=amb]'); await page.fill('#flagt', 'remarque de test');
  await click('[data-act=flagsave]');
  check(/Signalée/.test(await text()) && await rv(() => window.__rv.P.flags.length === 1 && window.__rv.P.flags[0].why === 'amb'), 'question signalée, avec le motif et la remarque');
  await click('[data-act=next1]'); await playRun();
  check(/Bilan du round/.test(await text()), "round d'apprentissage mené jusqu'au bilan");
  check(/Aujourd'hui : \d+ \/ \d+ questions/.test(await text()), 'bilan : où en est la journée');
  await clean('Bilan');
  const q0 = await rv(() => window.__rv.E.dayStats(window.__rv.P, window.__rv.E.today()).q);

  /* Objectif de questions choisi : compteur au-delà, journée validée avec les exercices de méthode */
  await tab('today'); await click('[data-act=qgoal]');
  check(/Objectif de questions par jour/.test(await text()), 'fenêtre « Objectif de questions par jour »');
  await page.fill('#qgv', '3'); await click('[data-act=qgoalsave]');
  const tq = await text();
  check(new RegExp(`${q0} / 3`).test(tq) && /Objectif de questions atteint/.test(tq) && /il reste 1 squelette de cas pratique et 1 exercice de conditions/.test(tq), `objectif 3 atteint (${q0} / 3) : la journée attend les exercices de méthode`);
  check(/0 jour de suite/.test(tq), 'série : pas validée sans les exercices de méthode');
  const meth0 = await rv(() => { const ex = window.__rv.P.exams.tst, m = ex.methode; ex.methode = '2099-01-01'; window.__rv.P.upd = Date.now(); return m || null; });
  await tab('progress'); await tab('today');
  const tq2 = await text();
  check(/Journée validée/.test(tq2) && /1 jour de suite/.test(tq2), 'rien de prévu en méthode : journée validée, la série compte');
  await rv(m => { const ex = window.__rv.P.exams.tst; if (m) ex.methode = m; else delete ex.methode; window.__rv.P.upd = Date.now(); }, meth0);
  await tab('settings'); check((await page.inputValue('#sqg')) === '3', "Réglages : l'objectif choisi apparaît");
  await tab('today'); await click('[data-act=qgoal]'); await click('[data-act=qgoalset][data-v="0"]');
  check(await rv(() => !window.__rv.P.settings.qgoal), "retour à l'objectif du programme");

  /* QCM blanc : aucune correction pendant l'épreuve, la note et toute la correction à la fin */
  await tab('subjects'); await click('[data-act=subject][data-s=qx]');
  await click('[data-act=qcmbask]'); check(/QCM blanc · Matière en QCM/.test(await text()), 'fenêtre du QCM blanc');
  await click('[data-act=qcmbgo][data-n="40"]'); await page.waitForSelector('.run');
  const hd = await text();
  check(/Correction à la fin/.test(hd) && !/Win streak/.test(hd), 'pendant le QCM blanc : ni série ni correction affichées');
  const r0 = await rv(() => ({ N: window.__rv.R.N, lim: window.__rv.R.limit }));
  check(r0.N === 24 && r0.lim === Math.round(42 * 60 * 24 / 40), `24 QCM disponibles : temps réduit à proportion (${r0.lim} s)`);
  let fbSeen = false;
  await playRun(page, i => { if (i < 6) return true; return false; });
  fbSeen = false;
  const tb = await text();
  check(/QCM blanc terminé/.test(tb) && /15\/20/.test(tb) && /18\/24/.test(tb), 'bilan : 18 justes sur 24, soit 15/20');
  check((tb.match(/Bonne réponse :/g) || []).length === 6, 'correction : les 6 questions ratées, avec la bonne réponse');
  check(await rv(() => window.__rv.P.notes.some(n => n.qb && n.note === 15 && n.kind === 'blanc' && n.nq === 24)), "la note compte comme un examen blanc");
  check(await rv(() => !window.__rv.E.blankDone(window.__rv.P, window.__rv.E.today())) && /ne valide pas la journée/.test(tb), 'moins de 40 questions : le QCM blanc ne valide pas la journée à lui seul');
  await click('.card.flat [data-act=flag]'); await click('[data-act=flagsave]');
  check(await rv(() => window.__rv.P.flags.length === 2), 'signaler depuis la correction du QCM blanc');
  await clean('Bilan du QCM blanc');
  /* Temps écoulé : le chrono suit l'heure réelle */
  await tab('today'); await click('[data-act=qcmbask][data-s=qx]'); await click('[data-act=qcmbgo][data-n="40"]'); await page.waitForSelector('.run');
  await rv(() => { window.__rv.R.start -= 30 * 60e3; });
  await page.waitForSelector('text=Temps écoulé', { timeout: 4000 }).catch(() => {});
  const te = await text();
  check(/Temps écoulé/.test(te) && /0\/20/.test(te) && /24\s*sans réponse/.test(te.replace(/\n/g, ' ')), 'temps écoulé (écran verrouillé compris) : questions sans réponse à 0');
  /* QCM blanc d'un chapitre : toutes ses questions, dans le désordre, au rythme de l'épreuve (86 en 1 h 30) */
  await tab('subjects'); await click('[data-act=subject][data-s=qx]'); await click('[data-act=chapter][data-ch=qx1]');
  check(/QCM blanc · 12 questions · 13 min/.test(await text()), 'page du chapitre : QCM blanc de ses 12 questions en 13 min');
  await click('[data-act=qcmbask][data-ch=qx1]');
  const tsh = await text(); check(/QCM blanc · Premier thème/.test(tsh) && /Commencer · 12 questions · 13 min/.test(tsh) && /ne valide pas la journée/.test(tsh), 'fenêtre : un seul départ, et la règle des 40 questions');
  await click('[data-act=qcmbgo][data-ch=qx1]'); await page.waitForSelector('.run');
  const r1 = await rv(() => ({ N: window.__rv.R.N, lim: window.__rv.R.limit, ch: window.__rv.R.ch, chs: window.__rv.R.q.map(e => e.it.ch) }));
  check(r1.N === 12 && r1.lim === 780 && r1.ch === 'qx1' && r1.chs.every(c => c === 'qx1'), `QCM blanc du chapitre : ses 12 questions en 13 min (${r1.N}, ${r1.lim} s)`);
  await playRun(page);
  const tc = await text();
  check(/QCM blanc terminé/.test(tc) && /20\/20/.test(tc) && /12\/12/.test(tc) && /Refaire ce QCM blanc/.test(tc) && !/Par chapitre/.test(tc), 'bilan du chapitre : 12 sur 12, soit 20/20');
  check(await rv(() => window.__rv.P.notes.some(n => n.qb && n.ch === 'qx1' && n.nq === 12 && n.w === 0.4 && /^QCM blanc · Premier thème · 12 questions$/.test(n.label))), 'la note est rangée avec son chapitre et pèse moins');
  await click('[data-act=qcmbask][data-ch=qx1]'); check(/Dernier QCM blanc : 20\/20/.test(await text()), 'refaire : la dernière note du chapitre est rappelée');
  await click('[data-act=closesheet]'); await clean('Bilan du QCM blanc du chapitre');

  /* Réglages : la liste des questions signalées, à copier pour Claude */
  await tab('settings');
  check(/Questions signalées/.test(await text()) && /2 questions signalées/.test(await text()), 'Réglages : 2 questions signalées');
  await click('[data-act=flagcopy]');
  const clip = await rv(() => navigator.clipboard.readText());
  check(/Motif : La question est ambiguë/.test(clip) && /Ma remarque : remarque de test/.test(clip) && /Réponse attendue :/.test(clip), 'liste copiée pour Claude : motif, remarque, réponse attendue');

  /* Épreuve commune UE4 : l'histoire du droit des contrats existe avant son pack, à la date des assurances */
  await tab('subjects');
  check(/Histoire du droit des contrats/.test(await text()), "Matières : l'histoire du droit des contrats est là, sans pack");
  await click('[data-act=subject][data-s=hdc]');
  const th = await text();
  check(/Pas encore de questions/.test(th) && /dans 20 jours/.test(th) && /UE4 · une seule épreuve de 2 h avec Droit des assurances/.test(th), "matière sans pack : examen à la date des assurances, épreuve commune expliquée");
  await clean('Histoire sans pack');
  check(await page.isDisabled('[data-act=subjround]') && await page.isDisabled('[data-act=subjwrite]'), 'matière sans pack : pas de bouton de révision actif pour rien');
  await click('[data-act=atelier][data-s=hdc]'); await page.waitForTimeout(300); await clean('Atelier sans pack');
  await click('nav.tabs [data-tab=subjects]');
  await tab('subjects'); await click('[data-act=subject][data-s=as]'); await click('[data-act=exedit]');
  const d25 = await rv(() => window.__rv.E.keyOf(window.__rv.E.today() + 25));
  await page.fill('#exd', d25); await click('[data-act=exsave]');
  check(await rv(d => window.__rv.P.exams.hdc && window.__rv.P.exams.hdc.date === d, d25), 'date des assurances changée : celle de l\'histoire suit');
  await tab('today'); check(/Hist\. contrats · J-25/.test(await text()), "accueil : l'examen d'histoire compte (J-25)");
  /* Import du pack d'histoire : examen blanc commun de 2 h */
  await tab('subjects'); await click('[data-act=add]');
  await rv(v => { document.getElementById('imptxt').value = v; }, HDC); await click('[data-act=imppaste]'); await click('[data-act=impok]');
  await page.waitForFunction(() => window.__rv.C.items.some(i => i.s === 'hdc' && i.type === 'notion'), null, { timeout: 5000 }).catch(() => {});
  check(await rv(() => window.__rv.C.items.filter(i => i.s === 'hdc' && i.type === 'notion').length === 1 && window.__rv.C.subjects.hdc && !window.__rv.C.subjects.hdc.stub), "pack d'histoire rangé dans la matière déjà là");
  await tab('subjects'); await click('[data-act=subject][data-s=as]'); await click('[data-act=blanks]');
  check(/Épreuve commune · UE4/.test(await text()) && /Examen blanc commun n° 1 · UE4/.test(await text()), 'examens blancs : le sujet commun de 2 h');
  await click('[data-act=blankask][data-id="ue4.blanc1"]'); await click('[data-act=blankgo]'); await page.waitForSelector('#clk');
  const tsuj = await text();
  check(/PARTIE 1 · Droit des assurances/.test(tsuj) && /PARTIE 2 · Histoire du droit des contrats/.test(tsuj), 'sujet commun : les deux parties');
  check(/^(2:00:00|1:59:5\d)$/.test(await page.textContent('#clk')), 'chrono de 2 h');
  /* Écran verrouillé une heure : le chrono continue */
  const w0 = await rv(() => window.__rv.E.timeByDay(window.__rv.P)[window.__rv.E.keyOf(window.__rv.E.today())] || 0);
  await rv(() => { const P = window.__rv.P, b = P.blanks.find(x => x.id === P.curBlank); b.lt -= 3600e3; });
  await page.waitForTimeout(1300);
  const c1 = await page.textContent('#clk');
  check(/^(1:00:00|0:59:\d\d|59:\d\d)$/.test(c1), `une heure écran verrouillé est décomptée (${c1})`);
  const w1 = await rv(() => window.__rv.E.timeByDay(window.__rv.P)[window.__rv.E.keyOf(window.__rv.E.today())] || 0);
  check(w1 - w0 >= 3590, `l'heure compte dans le temps travaillé (+${w1 - w0} s)`);
  await click('[data-act=blankpause]'); const p1 = await page.textContent('#clk'); await page.waitForTimeout(1200);
  check(p1 === await page.textContent('#clk'), 'pause : le chrono ne bouge plus');
  await click('[data-act=blankresume]'); await click('[data-act=blankdone]'); await click('[data-act=blankgrid]');
  await page.fill('#bnote0', '12'); await page.fill('#bnote1', '14'); await click('[data-act=blanknote]');
  check(await rv(() => { const ns = window.__rv.P.notes.filter(n => n.blank); return ns.some(n => n.s === 'as' && n.note === 12) && ns.some(n => n.s === 'hdc' && n.note === 14); }), 'examen commun : une note par matière');
  await click('[data-act=blankexit]');
  for (const k of ['today', 'subjects', 'progress', 'settings']) { await tab(k); await clean('Onglet ' + k); }

  /* Pack piégé : pas d'exécution de HTML */
  await tab('subjects'); await click('[data-act=add]');
  const trap = JSON.stringify({ format: 'revision-pack-1', id: 'piege', titre: 'Piège', version: 1, matieres: [{ id: 'pg', nom: 'Piège', chapitres: [{ id: 'pg1', titre: 'Chapitre', noyau: '<img src=x onerror="window.__pwned=1"><b>gras</b>' }] }], items: [{ id: 'pg.n1', type: 'notion', matiere: 'pg', chapitre: 'pg1', question: 'Q ?', reponse: 'R', leurres: ['L1', 'L2', 'L3'] }] });
  await rv(v => { document.getElementById('imptxt').value = v; }, trap); await click('[data-act=imppaste]'); await click('[data-act=impok]');
  await click('[data-act=chapter][data-ch=pg1]'); await page.waitForTimeout(300);
  check(!(await rv(() => window.__pwned)), "pas d'exécution de HTML venu d'un pack");

  /* Numéros d'articles : demandés en procédure civile, jamais ailleurs */
  await tab('subjects'); await click('[data-act=add]'); await rv(v => { document.getElementById('imptxt').value = v; }, ARTICLES); await click('[data-act=imppaste]'); await click('[data-act=impok]');
  await page.waitForFunction(() => window.__rv.C.subjects.trav, null, { timeout: 5000 }).catch(() => {});
  const art = await rv(() => { const { C } = window.__rv; return { t2: !!C.byId['trav.t2'], cote: (C.art.cote.trav || []).map(x => x.id), kw: C.byId['trav.t1'].kw, t: C.byId['trav.t1'].t, sq: C.byId['trav.sq1'].fields.find(f => f.k === 'regle').kw, ch: C.subjects.trav.chapters[0].t, noyau: C.subjects.trav.chapters[0].noyau, pc: C.subjects.pc.chapters[0].noyau, f: C.art.fiches.pc.map(f => f.a), items: C.items.filter(i => i.s === 'pc').length }; });
  check(!art.t2 && art.cote.join() === 'trav.t2' && JSON.stringify([art.kw, art.sq]) === '[[["carre"]],[["carre"]]]' && art.t === 'Règle carrée' && art.ch === 'Autre chapitre' && !/1111/.test(art.noyau), 'droit du travail : aucun numéro demandé, exigé ni affiché dans les titres');
  check(/art\. 12 CPC/.test(art.pc) && art.f.join(' ') === 'Art. 12 CPC Art. 15 CPC Art. 90 CPC Art. 95 CPC Art. R. 211-3 COJ' && art.items === 5, 'procédure civile : une fiche par article, sans gonfler les questions de la matière');
  check(await rv(() => { const { C } = window.__rv; return C.items.filter(i => i.s === 'dlf').length === 6 && !!C.byId['dlf.t6'] && C.byId['dlf.t1'].t === 'Texte 1 (art. 21 DDHC)' && /art\. 21/.test(C.subjects.dlf.chapters[0].t) && !C.art.fiches.dlf && !C.art.cote.dlf; }), 'DLF (QCM) : les articles restent, rien n’est mis de côté, pas de fiches');
  await tab('subjects'); await click('[data-act=subject][data-s=dlf]'); check(/ils comptent ici/.test(await text()) && /L'examen est un QCM/.test(await text()) && !/Articles à connaître/.test(await text()), 'page de DLF : la règle est dite');
  await tab('subjects'); await click('[data-act=subject][data-s=trav]'); check(/jamais demandés ici/.test(await text()) && /1 question mise de côté/.test(await text()), 'page du travail : ce qui est mis de côté est dit');
  const exporte = await rv(() => window.__rv.exportPack('trav')); check(exporte.items.length === 3 && /1111-1/.test(JSON.stringify(exporte.items[0].mots_cles)) && /1111-1/.test(exporte.matieres[0].chapitres[0].noyau), "export d'une matière : le contenu d'origine, numéros compris");
  await click('[data-act=prodstart][data-k=squelette]'); await page.waitForSelector('#f-regle'); check(/Règle \(et l'arrêt/i.test(await text()), 'cas pratique de travail : la règle, sans article'); await page.fill('#f-probleme', 'Une boîte ronde est-elle permise ?'); await page.fill('#f-regle', 'Tout est carré.'); await click('[data-act=sqok]'); check(await rv(() => window.__rv.R.cur.score === 1), 'cas pratique de travail : juste sans le numéro'); await click('[data-act=quit]'); await click('[data-act=quitok]');
  await tab('subjects'); await click('[data-act=subject][data-s=pc]'); check(/Trouver dans le code/.test(await text()) && /0 \/ 5/.test(await text()), 'procédure civile, code autorisé : on s’entraîne à trouver');
  await click('[data-at=voir]'); check(/R\. 211-3 COJ/.test(await text()), 'la liste des articles s’ouvre'); await click('[data-at=plan]'); check(/Les principes directeurs|Dispositions liminaires/.test(await text()) && /1528 à 1548/.test(await text()), 'le plan du code s’ouvre');
  await click('[data-at=go]'); await page.waitForSelector('#ans'); check(await rv(() => window.__rv.R.kind === 'arts' && window.__rv.R.N === 5 && window.__rv.R.q.every(e => e.f === 'code')) && /Trouve-le dans ton code/i.test(await text()) && !/art\. \d/i.test(await page.textContent('.q')), 'recherche dans le code : la règle est donnée, jamais le numéro, pas de choix multiple');
  const numero = () => rv(() => window.__rv.R.cur.it.nums[0].replace(/[^\d-]/g, '').replace(/-/g, '.'));
  await page.waitForTimeout(2200); check(/^0:0[2-9]$/.test(await page.textContent('#clk')), 'recherche : le chrono de la question tourne');
  await page.fill('#ans', '9999'); await click('[data-act=valid]'); check(await rv(() => window.__rv.R.cur.g === 1 && window.__rv.R.re.length === 1 && window.__rv.R.re[0].f === 'code'), 'mauvais numéro : raté, la question reviendra en recherche'); check(/Signaler une erreur/.test(await text()) && /C'est le code qui a raison|c'est le code qui a raison/i.test(await text()), 'mauvais numéro : le code à jour prime'); await click('[data-act=next1]');
  await rv(() => { window.__rv.R.cur.t0 -= 90000; }); await page.fill('#ans', await numero()); await page.press('#ans', 'Enter'); check(await rv(() => window.__rv.R.cur.g === 2) && /trop lent : 1 min 3/.test(await text()), 'trouvé après 90 s : à moitié seulement'); await click('[data-act=next1]');
  await page.fill('#ans', await numero()); await click('[data-act=valid]'); check(await rv(() => window.__rv.R.cur.g === 3) && /Trouvé en \d+ s/.test(await text()), 'trouvé vite : acquis');
  if (await rv(() => window.__rv.R.cur.it.cpc)) check(/Où il est : Livre/.test(await text()), 'la correction dit où est l’article');
  await click('[data-act=next1]');
  for (let k = 0; k < 8 && await page.$('#ans'); k++) { await page.fill('#ans', await numero()); await click('[data-act=valid]'); await click('[data-act=next1]'); }
  check(await rv(() => Object.keys(window.__rv.P.cards).filter(i => i.indexOf('art.pc.') === 0).length === 5) && /Encore dix articles/.test(await text()), 'articles gardés en mémoire, pour revenir au bon moment');
  await tab('subjects'); await click('[data-act=subject][data-s=pc]'); await click('[data-at=code]'); check(/Articles à connaître/.test(await text()) && await rv(() => window.__rv.P.settings.code.pc === 0), 'sans code à l’examen : retour à la récitation');
  await click('[data-at=go]'); await page.waitForSelector('.run'); await rv(() => { const R = window.__rv.R, e = R.cur; e.f = 'trou'; e.inv = false; window.__rv.paintRun(); }); await page.fill('#ans', 'art. ' + await rv(() => window.__rv.R.cur.it.trA[0].replace(/\D*(\d.*)/, '$1'))); await click('[data-act=valid]'); check(await rv(() => window.__rv.R.cur.g === 3), 'numéro écrit de mémoire : accepté sans sa lettre ni son code'); await click('[data-act=quit]'); await click('[data-act=quitok]');
  await tab('subjects'); await click('[data-act=subject][data-s=pc]'); await click('[data-at=code]'); check(await rv(() => window.__rv.P.settings.code.pc === 1) && /Trouver dans le code/.test(await text()), 'code autorisé : on le remet');
  const avantArt = await rv(() => { const { C, P, E, ctxNow } = window.__rv, t = E.today(); C.art.fiches.pc.forEach(f => { delete P.cards[f.id]; }); const x = Object.assign(ctxNow(), { only: 'pc' }), a = E.nextActivity(x, 15).next.k; C.items.filter(i => i.s === 'pc').forEach(i => { P.cards[i.id] = { n: 1, s: 4, d: 5, last: t - 1, due: t + 3, g: 3 }; }); return [a, E.nextActivity(x, 15).next]; });
  check(avantArt[0] === 'learn' && avantArt[1].k === 'arts' && avantArt[1].n === 5, 'programme : la règle d’abord, son numéro ensuite');
  await tab('settings'); check(await rv(() => [...document.querySelectorAll('[data-at=regle][aria-pressed=true]')].map(b => b.dataset.s).sort().join()) === 'dlf,pc', 'réglages : procédure civile et DLF au départ'); await click('[data-at=regle][data-s=trav]'); check(await rv(() => !!window.__rv.C.byId['trav.t2'] && window.__rv.C.byId['trav.t1'].kw.length === 2 && window.__rv.P.settings.art.trav === 1), 'réglages : une matière peut redemander ses numéros'); await click('[data-at=regle][data-s=trav]'); check(await rv(() => !window.__rv.C.byId['trav.t2'] && !window.__rv.C.art.fiches.trav), 'réglages : et changer d’avis');
  await clean('Numéros d’articles');

  /* Synchro par un faux GitHub : un vieux fichier de cours en clair est relu, puis réécrit chiffré */
  GISTS.g0 = { id: 'g0', description: 'Révisions : progression (synchro iPhone et PC)', files: { 'revisions-progression-v2.json': '{}', 'revisions-cours-importes.json': JSON.stringify([{ format: 'revision-pack-1', id: 'vieux', titre: 'Vieux pack', version: 1, _at: 1, matieres: [{ id: 'vx', nom: 'Vieille matière' }], items: [{ id: 'vx.n1', type: 'notion', matiere: 'vx', question: 'Vieille ?', reponse: 'Oui', leurres: ['a', 'b', 'c'] }] }]) } };
  await rv(() => { localStorage.setItem('rl3-gh', 'ghp_' + 'x'.repeat(36)); });
  await tab('settings'); await click('[data-act=syncnow]');
  await page.waitForFunction(() => window.__rv.C.subjects.vx, null, { timeout: 8000 }).catch(() => {});
  check(await rv(() => !!window.__rv.C.subjects.vx), 'synchro : le vieux fichier de cours en clair est relu');
  const until = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  await until(() => /rvenc/.test(GISTS.g0.files['revisions-cours-importes.json']), 10000);
  const packsTxt = GISTS.g0.files['revisions-cours-importes.json'];
  let env = null; try { env = JSON.parse(packsTxt); } catch (e) {}
  check(env && env.rvenc === 1 && env.it === 250000 && !/Histoire|Vieux pack|Vieille/.test(packsTxt), 'synchro : les cours importés partent chiffrés (illisibles sans le code)');
  /* Résumé pour le widget de l'iPhone et le cockpit : les chiffres de l'écran, sans texte de cours */
  const vue = JSON.parse(GISTS.g0.files['revisions-progression-v2.json']).vue || {}, VS = vue.s || [];
  const ecran = await rv(() => { const R = window.__rv, t = R.E.today(), ctx = { items: R.C.items, subjects: R.C.subjects, P: R.P, today: t }; return Object.keys(R.C.subjects).map(id => { const xd = R.E.examDay(R.P.exams[id]), m = R.E.mastery(ctx, id, null, xd != null ? Math.max(t, xd) : t); return [id, Math.round(m.r * 1e7) / 1e7, m.seen, m.tot].join(' '); }).sort(); });
  check(vue.v === 1 && ecran.length > 2 && JSON.stringify(VS.map(x => [x.id, x.r, x.v, x.t].join(' ')).sort()) === JSON.stringify(ecran), `résumé dans la synchro : mêmes chiffres que l'appli, ${VS.length} matières`);
  check(VS.some(x => x.id === 'hdc' && x.N === 'Histoire du droit des contrats' && x.t === 1) && (vue.p || []).length === 4 && vue.g > 0, "résumé : histoire du droit des contrats, objectif et programme des jours suivants");
  check(!/Question|Réponse|Proposition|Explication|Énoncé|Sujet/.test(JSON.stringify(vue)), 'résumé : aucun texte de cours');
  /* Deuxième appareil : il déchiffre avec le même code */
  const p2 = await device({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await unlock(p2);
  await p2.evaluate(() => { localStorage.setItem('rl3-gh', 'ghp_' + 'x'.repeat(36)); localStorage.setItem('rl3-gist', 'g0'); });
  await p2.click('nav.tabs [data-tab=settings]'); await p2.click('[data-act=syncnow]');
  await p2.waitForFunction(() => window.__rv.C.items.some(i => i.s === 'hdc' && i.type === 'notion'), null, { timeout: 8000 }).catch(() => {});
  check(await p2.evaluate(() => window.__rv.C.items.some(i => i.s === 'hdc' && i.type === 'notion') && !!window.__rv.C.subjects.vx), "iPhone : les cours importés sur le PC arrivent, déchiffrés");
  check(await p2.evaluate(() => window.__rv.P.flags.length === 2 && window.__rv.P.notes.some(n => n.qb)), 'iPhone : questions signalées et QCM blanc synchronisés');
  const mb = await p2.evaluate(() => { const r = document.querySelector('nav.tabs').getBoundingClientRect(); return { x: r.x, w: r.width, bottom: Math.round(r.y + r.height) }; });
  check(mb.x === 0 && mb.w === 390 && mb.bottom === 844, `iPhone : barre en bas (${JSON.stringify(mb)})`);

  /* Remise à zéro sur le PC : la synchro ne ramène pas l'ancienne progression, elle l'efface sur l'iPhone */
  await tab('settings'); await click('[data-act=reset1]'); await click('[data-act=reset2]');
  check(await rv(() => window.__rv.P.epoch > 0 && !Object.keys(window.__rv.P.cards).length), 'remise à zéro : époque posée, cartes effacées');
  const ep1 = await rv(() => window.__rv.P.epoch);
  await tab('settings'); await click('[data-act=syncnow]');
  await until(() => { try { return JSON.parse(GISTS.g0.files['revisions-progression-v2.json']).epoch === ep1; } catch (e) { return false; } }, 10000);
  const gp = JSON.parse(GISTS.g0.files['revisions-progression-v2.json']);
  check(gp.epoch === ep1 && !Object.keys(gp.cards || {}).length, `le gist porte la remise à zéro (époque ${gp.epoch}, ${Object.keys(gp.cards || {}).length} cartes)`);
  check(await rv(() => !Object.keys(window.__rv.P.cards).length), 'après la synchro, la progression effacée ne revient pas');
  await p2.click('nav.tabs [data-tab=settings]'); await p2.click('[data-act=syncnow]');
  await p2.waitForFunction(() => !Object.keys(window.__rv.P.cards).length, null, { timeout: 10000 }).catch(() => {});
  const z = await p2.evaluate(() => ({ cards: Object.keys(window.__rv.P.cards).length, flags: window.__rv.P.flags.length, epoch: window.__rv.P.epoch }));
  check(!z.cards && !z.flags && z.epoch > 0, `iPhone : l'effacement s'applique aussi (${JSON.stringify(z)})`);

  /* Le bloc et le gros bouton de fin de round suivent la matière choisie, pas seulement le programme (« on ne me propose que de l'histoire ») */
  const p3 = await device(); await unlock(p3);
  const rv3 = (fn, arg) => p3.evaluate(fn, arg);
  const finRound = async () => { await p3.waitForSelector('.run'); await playRun(p3); await p3.waitForSelector('.wrap #primary', { timeout: 5000 }); };
  const chapitre = async (s, ch) => { await tab('subjects', p3); await click(`[data-act=subject][data-s=${s}]`, p3); await click(`[data-act=chapter][data-ch=${ch}]`, p3); await click('[data-act=chround]', p3); await finRound(); };
  const gros = async () => ({ s: await p3.getAttribute('#primary', 'data-s'), txt: (await p3.textContent('#primary')).trim(), bloc: await rv3(() => { const b = window.__rv.currentBloc(); return b && b.s; }), page: await text(p3) });
  await rv3(() => { const { P, E } = window.__rv; P.bloc = { day: E.keyOf(E.today()), s: 'as', t0: 0, n: 1 }; });
  await chapitre('tst', 'tst1');
  let g = await gros();
  check(g.s === 'tst' && /Test/.test(g.txt) && g.bloc === 'tst', `bloc sur les assurances, round de « Test » lancé à la main : le bloc et le gros bouton suivent (${g.txt})`);
  check(!/Bloc terminé/.test(g.page), 'changer de matière à la main n\'annonce pas un bloc terminé');
  await click('#primary', p3); await p3.waitForSelector('.run');
  check(await rv3(() => window.__rv.R.s === 'tst' && !window.__rv.R.auto), 'le gros bouton continue la matière choisie');
  await click('.run [data-act=quit]', p3); await click('[data-act=quitok]', p3);
  await rv3(() => { const { P, E } = window.__rv; P.bloc = { day: E.keyOf(E.today()), s: 'as', t0: 0, n: 1 }; delete P.blocMap; });
  await tab('today', p3); await click('[data-act=next]', p3); await finRound();
  g = await gros();
  check(!g.s && /Bloc de .* en cours : Assurances/.test(g.page), `round du programme : le bouton suit le programme, et le bloc est affiché (${g.txt})`);
  await click('.wrap [data-act=blocswitch]', p3);
  const g2 = await gros();
  check(g2.bloc !== 'as' && g2.txt !== g.txt && !/Bloc terminé/.test(g2.page), `« Changer de matière » depuis le bilan : ${g.txt} → ${g2.txt}`);
  /* QCM blanc : une épreuve, il ne déplace pas le bloc */
  await tab('subjects', p3); await click('[data-act=subject][data-s=qx]', p3); await click('[data-act=qcmbask]', p3); await click('[data-act=qcmbgo][data-n="40"]', p3); await p3.waitForSelector('.run');
  check(await rv3(b => window.__rv.currentBloc().s === b, g2.bloc), 'le QCM blanc ne déplace pas le bloc');
  await click('.run [data-act=quit]', p3); await click('[data-act=quitok]', p3);
  /* Blocs désactivés : le gros bouton reste quand même sur la matière choisie */
  await rv3(() => { window.__rv.P.settings.bloc = 0; });
  await chapitre('qx', 'qx1');
  g = await gros();
  check(g.s === 'qx' && /QCM/.test(g.txt) && g.bloc === null, `blocs désactivés : après un round choisi, le gros bouton reste sur sa matière (${g.txt})`);
  await clean('Bilan après un round choisi', p3);


  /* ---------- V3.5 : programme réparti, matières finies ---------- */
  const p4 = await device(); await unlock(p4);
  const prog4 = await rv(() => [...document.querySelectorAll('.list [data-act=subject]')].map(x => x.dataset.s).join(), null, p4); check(prog4 === 'tst,qx,as', `contrats spéciaux et sociétés, finis, ne sont plus dans le programme du jour (${prog4})`);
  const vus4 = new Set([await rv(() => window.__rv.currentBloc().s, null, p4)]);
  for (let i = 0; i < 2; i++) { await click('[data-act=blocswitch]', p4); vus4.add(await rv(() => window.__rv.currentBloc().s, null, p4)); }
  check(vus4.size === 3 && !vus4.has('cs') && !vus4.has('soc'), `« Changer de matière » fait le tour des 3 matières (${[...vus4].join(', ')})`);
  check(await p4.$('[data-act=bloc60]'), 'blocs de 2 h et plusieurs matières : l\'appli propose des blocs d\'1 h'); await click('[data-act=bloc60]', p4);
  check(await rv(() => window.__rv.P.settings.bloc === 60 && !document.querySelector('[data-act=bloc60]'), null, p4), 'un geste passe les blocs à 1 h');
  await tab('subjects', p4); check(/finie/.test(await text(p4)), 'la matière finie est signalée dans Matières'); await click('[data-act=subject][data-s=cs]', p4);
  await click('[data-act=pasfini]', p4); check(await rv(() => !window.__rv.isFini('cs') && window.__rv.E.activeSubjects(window.__rv.ctxNow()).some(a => a.s === 'cs' && !a.past), null, p4), 'une matière finie se remet au programme');
  await p4.reload(); await p4.waitForSelector('nav.tabs'); check(await rv(() => !window.__rv.isFini('cs') && window.__rv.isFini('soc'), null, p4), 'le choix tient après rechargement');

  }
  if (SEUL !== 'platini') {
  /* ---------- V3.5 : compte de Bixente, arène, jeux, podcast ---------- */
  const b = await device({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await b.goto(URL0); await click('[data-id=bixente]', b); await b.waitForSelector('#code'); await b.fill('#code', 'test'); await click('[data-act=unlock]', b); await b.waitForSelector('#cerr:not([hidden])'); check(true, 'le code de Platini n\'ouvre pas le compte de Bixente');
  await b.fill('#code', 'chevre'); await click('[data-act=unlock]', b); await b.waitForSelector('.ah');
  check(/BIXENTE/.test(await text(b)) && /Chevreau/.test(await text(b)) && await rv(() => document.documentElement.dataset.theme === 'rose' && Object.keys(window.__rv.C.subjects).join() === 'ba,bb,bc', null, b), 'Bixente a son arène, son thème et ses seules matières'); await clean('arène', b);
  await click('[data-act=dates]', b); const j20 = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10); for (const s of ['ba', 'bb', 'bc']) await b.fill(`[data-date=${s}]`, j20); await click('[data-act=datesok]', b);
  check(await rv(d => Object.values(window.__rv.P.exams).every(e => e.date === d) && !document.querySelector('[data-act=dates]'), j20, b), 'les dates des partiels se règlent en une fois');
  const etat = f => b.evaluate(f), repond = ok => b.evaluate(ok => { const G = window.RVJEUX.etat(), i = G.q.opts.findIndex(o => o && !!o.ok === ok); G.rep(i); }, ok), dors = ms => b.waitForTimeout(ms);
  const jeu = async (id, s) => { await click(`[data-ar=jeu][data-id=${id}]`, b); await click(`[data-j=mat][data-s=${s}]`, b); await click('[data-j=jouer]', b); await b.waitForFunction(() => window.RVJEUX.actif()); };
  /* CAPRA */
  await jeu('capra', 'ba'); for (let i = 0; i < 5; i++) { await b.waitForFunction(() => window.RVJEUX.etat().ph === 'choix' && window.RVJEUX.etat().rep); await repond(true); } await b.waitForSelector('[data-j=abri]');
  const cag = await etat(() => window.RVJEUX.etat().cag); await click('[data-j=abri]', b); check(cag > 0 && await etat(() => window.RVJEUX.etat().score) === cag, `CAPRA : 5 sauts justes, puis la cagnotte (${cag}) est mise à l'abri`);
  await b.waitForFunction(() => window.RVJEUX.etat().ph === 'choix' && window.RVJEUX.etat().rep); await repond(false); await b.waitForSelector('[data-j=suite]'); check(await etat(() => window.RVJEUX.etat().vies === 2 && window.RVJEUX.etat().rate.length === 1) && /Parce que|Porte/.test(await text(b)), 'CAPRA : une mauvaise dalle coûte une vie et montre la réponse');
  await click('[data-j=suite]', b); await click('.jh [data-j=quitter]', b); await b.waitForSelector('[data-j=rejouer]'); check(await rv(() => window.__rv.P.rec.best['jeu:capra'] > 0 && window.__rv.E.dayStats(window.__rv.P, window.__rv.E.today()).q === 6 && Object.keys(window.__rv.P.cards).length >= 5, null, b), 'les réponses du jeu comptent dans la mémoire et la journée'); await clean('fin de partie', b);
  await click('[data-j=arene]', b); await b.waitForSelector('.ah');
  /* BÉTON */
  await jeu('beton', 'bb'); await b.evaluate(() => window.RVJEUX.etat().api.demande(0)); await repond(false); await click('[data-j=suite]', b); check(await etat(() => window.RVJEUX.etat().pieces[0].et === 'fis'), 'BÉTON : mauvaise réponse, le bloc est fissuré');
  const pose = i => b.evaluate(i => { const G = window.RVJEUX.etat(), f = G.pieces[i].f; for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) if (G.api.libre(f, x, y)) return G.api.pose(i, x, y); }, i);
  await pose(0); await dors(250); for (const i of [1, 2]) { await b.evaluate(i => window.RVJEUX.etat().api.demande(i), i); await repond(true); await b.waitForFunction(() => !window.RVJEUX.etat().q); await pose(i); await dors(250); }
  const gid = await etat(() => Object.keys(window.RVJEUX.etat().fis)[0]); await b.evaluate(g => window.RVJEUX.etat().api.repare(g), gid); await repond(true); await b.waitForFunction(() => !window.RVJEUX.etat().q); await dors(300);
  check(await etat(() => Object.keys(window.RVJEUX.etat().fis).length === 0 && window.RVJEUX.etat().gr.flat().filter(Boolean).every(c => c.k === 'ok')), 'BÉTON : la bonne réponse répare le bloc');
  /* glisser une vraie pièce au doigt (souris) */
  await b.waitForFunction(() => window.RVJEUX.etat().pieces.some(Boolean)); await b.evaluate(() => window.RVJEUX.etat().api.demande(0)); await repond(true); await b.waitForFunction(() => !window.RVJEUX.etat().q); const av = await etat(() => window.RVJEUX.etat().poses);
  const dep = await etat(() => { const G = window.RVJEUX.etat(), r = document.getElementById('jcv').getBoundingClientRect(), f = G.pieces[0].f; for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) if (G.api.libre(f, x, y)) return { de: [r.left + G.tx + G.tw / 2, r.top + G.ty + G.th / 2], a: [r.left + G.bx + (x + f.w / 2) * G.c, r.top + G.by + (y + f.h / 2) * G.c] }; });
  await b.mouse.move(...dep.de); await b.mouse.down(); await b.mouse.move(...dep.a, { steps: 6 }); await b.mouse.up(); check(await etat(() => window.RVJEUX.etat().poses) === av + 1, 'BÉTON : une pièce se glisse sur la grille');
  /* grille en damier : la pièce gagnée ne passe nulle part, la partie doit finir et non rester figée */
  await dors(300); await b.evaluate(() => { const G = window.RVJEUX.etat(); G.gr.forEach((l, y) => l.forEach((c, x) => { l[x] = (x + y) % 2 ? { k: 'ok', g: 0, tt: 0, n: 1 } : null; })); G.fis = {}; G.dyn = 0; G.serie = 0; G.pieces = [{ f: { c: [[0, 0], [1, 0]], w: 2, h: 1, p: 1 }, et: 'ferme', tt: 0 }, null, null]; G.api.demande(0); });
  await repond(true); await b.waitForSelector('[data-j=rejouer]', { timeout: 5000 }); check(/plus aucune pièce ne passe/.test(await text(b)), 'BÉTON : plus rien ne passe, la partie se termine'); await click('[data-j=arene]', b);
  /* LE VIDEUR */
  await jeu('videur', 'bc'); await b.waitForFunction(() => window.RVJEUX.etat().rep); await b.evaluate(() => { const G = window.RVJEUX.etat(); G.rep(G.q.it.c); }); await b.waitForFunction(() => window.RVJEUX.etat().n === 1 && window.RVJEUX.etat().rep); const tps = await etat(() => window.RVJEUX.etat().tps);
  await b.evaluate(() => { const G = window.RVJEUX.etat(); G.rep(1 - G.q.it.c); }); check(await etat(() => window.RVJEUX.etat().tps) < tps - 2 && await etat(() => window.RVJEUX.etat().ok) === 1, 'LE VIDEUR : bonne porte comptée, mauvaise porte pénalisée');
  await b.evaluate(() => { window.RVJEUX.etat().tps = 0.05; }); await b.waitForSelector('[data-j=rejouer]', { timeout: 9000 }); check(/temps écoulé/.test(await text(b)), 'LE VIDEUR : la partie s\'arrête au bout du temps'); await click('[data-j=arene]', b);
  /* Podcast chiffré, puis test sur le chapitre */
  await click('[data-ar=lire][data-id=p1]', b); await b.waitForSelector('#lecteur .ltx'); check(/Nina/.test(await b.innerText('#lecteur')), 'podcast : déchiffré, avec son texte'); await b.waitForSelector('[data-l=quiz].jgo', { timeout: 15000 });
  check(await rv(() => window.__rv.P.vus.p1.fin > 0, null, b), 'podcast terminé : noté'); await click('[data-l=quiz].jgo', b); await b.waitForSelector('.run'); check(/ba|B1|Test/.test(await text(b)), 'fin du podcast : 10 questions sur le chapitre'); await click('[data-act=quit]', b); await click('[data-act=quitok]', b); await b.waitForSelector('nav.tabs');
  /* ---------- V3.6 : entraînement aux définitions, contrôle de fin de matière, calculs ---------- */
  const W2 = ms => b.waitForTimeout(ms), Ct = f => rv(f, null, b); await tab('arene', b); await click('[data-ar=jj][data-s=ba]', b); check(/Contrôle de définitions\s+Prévu à la fin : encore \d+ questions/.test(await text(b)), 'arène : le contrôle de définitions est annoncé pour la fin de la matière');
  await click('.dfm[data-df=ask]', b); check(/8 définitions à écrire en 10 min/.test(await text(b)) && /Commence plutôt par t'entraîner/.test(await text(b)), 'contrôle : la feuille de départ annonce la durée et conseille de s\'entraîner d\'abord'); await clean('contrôle, départ', b); await b.setViewportSize({ width: 320, height: 480 }); await b.evaluate(() => window.scrollTo(0, 400)); await click('.sheet [data-df=train]', b); await b.waitForSelector('[data-df=morceau]'); check(await Ct(() => window.scrollY === 0 && document.documentElement.scrollHeight > innerHeight), 'petit écran : l\'exercice s\'ouvre en haut, même lancé depuis le bas de la page'); await b.setViewportSize({ width: 390, height: 844 });
  const morceau = n => b.evaluate(n => { const en = window.__rv.R.cur, k = en.st.p.findIndex(p => p.i === n); document.querySelector(`[data-df=morceau][data-i="${k}"]`).click(); }, n);
  const l0 = await Ct(() => window.__rv.R.cur.it.id); await morceau(-1); check(await Ct(() => window.__rv.R.cur.st.err === 1 && !!document.querySelector('[data-df=morceau].off')), 'marche 1 : un intrus est refusé'); await morceau(0); await morceau(2); await morceau(1); await morceau(3);
  check(await Ct(() => window.__rv.R.cur.done && window.__rv.R.cur.g === 2) && await rv(i => window.__rv.R.re.some(x => x.it.id === i), l0, b), 'marche 1 : ordre libre accepté, une erreur, la définition reviendra');
  const joue = () => b.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), vu = new Set(); for (let n = 0; n < 80 && window.__rv.VIEW === 'run'; n++) { const en = window.__rv.R.cur, it = en.it; vu.add(en.f); if (en.done) { document.getElementById('primary').click(); await w(8); continue; }
    if (en.f === 'dpz') for (let i = 0; i < it.m.length; i++) document.querySelector(`[data-df=morceau][data-i="${en.st.p.findIndex(p => p.i === i)}"]`).click();
    else if (en.f === 'dtr') { for (const t of en.st.tr.filter(x => x.b)) document.querySelector(`[data-df=mot][data-i="${en.st.banque.indexOf(t.b)}"]`).click(); document.querySelector('[data-df=trouok]').click(); }
    else { document.getElementById('ans').value = it.d; document.querySelector('[data-df=ecrit]').click(); } await w(8); } return [...vu].sort().join(); });
  check(await joue() === 'dec,dpz,dtr', 'les trois marches se suivent : reconstruire, compléter, écrire'); check(await Ct(() => Object.values(window.__rv.P.defs).filter(d => d.m >= 3).length === 5) && /5\/8/.test(await text(b)), 'entraînement : cinq définitions sues'); await clean('fin d\'entraînement', b);
  /* toute la matière vue : le programme propose le contrôle, après avoir demandé */
  await b.evaluate(() => { const { P, C, E } = window.__rv, t = E.today(); C.items.filter(i => i.s === 'ba' && E.MEMORY[i.type]).forEach(i => { P.cards[i.id] = { s: 40, d: 4, n: 3, g: 3, f: t - 5, last: t, due: t + 30 }; }); P.goal = null; }); await tab('subjects', b); await click('[data-act=subject][data-s=ba]', b);
  check(/Fin de la matière[\s\S]*Tu as tout vu : c'est le moment/.test(await text(b)) && await Ct(() => window.__rv.E.nextActivity(Object.assign(window.__rv.ctxNow(), { only: 'ba' }), 15).next.k === 'defs'), 'fin de matière : le contrôle devient la prochaine étape du programme');
  await click('.dfc [data-df=ask]', b); await click('[data-df=go]', b); await b.waitForSelector('#ans'); let fuite = false;
  for (let i = 0; i < 8; i++) { fuite = fuite || /À savoir|Fictif/.test(await text(b)); const d = await Ct(() => window.__rv.R.cur.it.d); if (i === 7) { await click('[data-df=sais]', b); break; } await b.fill('#ans', i === 6 ? d.split(' ').slice(0, 5).join(' ') : i === 5 ? await Ct(() => { const { R, C } = window.__rv; return C.items.find(x => x.type === 'definition' && x.id !== R.cur.it.id).d; }) : d); await click('[data-df=ecrit]', b); }
  await b.waitForSelector('.dfn'); check(!fuite, 'contrôle : aucune correction pendant l\'épreuve'); const nt = await Ct(() => { const { P, E } = window.__rv, n = P.notes.find(x => x.df); return { note: n.note, w: n.w, tr: E.jourArene(P, E.today()).tr, r: P.rec.best['def:ba'] }; });
  check(nt.note === 14.4 && nt.w === 0.4 && nt.r === 14.4 && /Contrôle réussi/.test(await text(b)) && /La correction \(3\)/.test(await text(b)) && /Matière bouclée/.test(await text(b)), `contrôle : noté ${nt.note}/20, corrigé à la fin, récompensé`); check(/Tu as décrit une autre notion : Boîte/.test(await text(b)), 'contrôle : la notion confondue est nommée'); await clean('bilan du contrôle', b);
  await click('[data-df=compte]', b); check(await Ct(() => window.__rv.P.notes.find(x => x.df).note === 16.3) && /16,3/.test(await text(b)), 'contrôle : « j\'avais l\'idée » refait la note'); await b.reload(); await b.waitForSelector('.ah'); check(await Ct(() => window.__rv.P.notes.some(x => x.df && x.note === 16.3) && window.__rv.E.defDu(window.__rv.ctxNow(), 'ba') === false), 'contrôle réussi : gardé, et plus demandé tout de suite');
  /* calcul */
  await click('[data-ar=jj][data-s=ba]', b); await click('[data-act=prodstart][data-k=calcul]', b); await b.waitForSelector('#cans'); const va = await Ct(() => window.__rv.R.cur.st.d.v.a); await b.fill('#cans', String(va + 7)); await click('[data-ca=ok]', b); check(/additionné au lieu de multiplier/.test(await text(b)), 'calcul : l\'erreur classique est reconnue et expliquée');
  await click('[data-ca=ouvre]', b); for (const c of String(va) + '×7=') await click(`[data-ca=t][data-t="${c}"]`, b); await click('[data-ca=copie]', b); check(await b.inputValue('#cans') === String(va * 7), 'calculatrice : le résultat passe dans la réponse'); await click('[data-ca=ok]', b); await b.fill('#cans', (va * 7 / 3).toFixed(2).replace('.', ',') + ' €'); await b.press('#cans', 'Enter');
  check(await Ct(() => { const p = window.__rv.P.prod.slice(-1)[0]; return p.type === 'calcul' && p.score === 0.75 && window.__rv.R.cur.done; }) && /75 % de réussite/.test(await text(b)), 'calcul : juste au deuxième essai, puis juste ; le score est gardé'); await clean('calcul corrigé', b);
  await click('[data-ca=encore]', b); check(await Ct(() => window.__rv.R.cur.f === 'calcul' && !window.__rv.R.cur.done && window.__rv.R.N === 2), 'calcul : le même exercice avec d\'autres chiffres'); await click('[data-act=quit]', b); await click('[data-act=quitok]', b); await b.waitForSelector('nav.tabs'); await W2(50);
  /* Dictée audio : rangée avec le contrôle, pas avec les podcasts ; elle mène aux définitions */
  await tab('arene', b); check(await Ct(() => document.querySelectorAll('[data-ar=lire][data-id=d1]').length === 1 && !!document.querySelector('.ajb [data-id=d1]')), 'dictée de définitions : dans « Comme le jour J », pas dans la liste des podcasts');
  await click('[data-ar=lire][data-id=d1]', b); await b.waitForSelector('[data-l=quiz].jgo', { timeout: 15000 }); await click('[data-l=quiz].jgo', b); await b.waitForSelector('.run'); check(await Ct(() => window.__rv.R.kind === 'defs'), 'fin de la dictée : cinq définitions à travailler'); await click('[data-act=quit]', b); if (await b.$('[data-act=quitok]')) await click('[data-act=quitok]', b); await b.waitForSelector('nav.tabs');
  /* La vidéo de méthode, lancée depuis la feuille du contrôle : la feuille se ferme, le bouton de fin se touche */
  await tab('arene', b); await click('[data-ar=jj][data-s=ba]', b); await click('.dfm[data-df=ask]', b); await click('.sheet [data-id=vdef]', b); check(await b.$('.sheet') === null, 'vidéo lancée depuis la feuille du contrôle : la feuille se ferme'); await b.waitForSelector('[data-l=quiz].jgo', { timeout: 15000 }); await b.click('[data-l=quiz].jgo', { timeout: 4000 }); await b.waitForSelector('.run'); check(await Ct(() => window.__rv.R.kind === 'defs' && window.__rv.R.s === 'ba'), 'fin de la vidéo de méthode : cinq définitions de la matière d\'où on vient'); await click('[data-act=quit]', b); if (await b.$('[data-act=quitok]')) await click('[data-act=quitok]', b); await b.waitForSelector('nav.tabs');
  /* LA TOUR */
  await tab('arene', b); await jeu('tour', 'ba'); const q0 = await Ct(() => window.__rv.E.dayStats(window.__rv.P, window.__rv.E.today()).q);
  const lache = (ok, dec) => b.evaluate(async ([ok, dec]) => { const w = ms => new Promise(r => setTimeout(r, ms)), G = window.RVJEUX.etat(); for (let i = 0; i < 250 && !(G.ph === 'choix' && G.rep); i++) await w(20); const n = G.n, t = G.et[G.et.length - 1], l = G.larg, d = G.d.pose.length; G.mob = t.c + dec; G.rep(G.q.opts.findIndex(o => o.ok === ok)); for (let i = 0; i < 250 && G.n === n; i++) await w(20); return { l, larg: G.larg, vies: G.vies, vert: document.querySelectorAll('#to .ok').length, d, ph: G.ph }; }, [ok, dec]);
  const t1 = await lache(true, 0), t2 = await lache(true, 30); check(t1.vies === 3 && t2.larg < t2.l - 20, 'LA TOUR : un morceau mal aligné est coupé, la tour s\'affine'); const t3 = await lache(false, 0); check(t3.vies === 2 && t3.vert === 1, 'LA TOUR : un mauvais morceau coûte une vie et montre le bon');
  for (let i = 0; i < 9 && !(await etat(() => window.RVJEUX.etat().defs)); i++) await lache(true, 0); await b.waitForSelector('#to [data-j=suite]'); check(await etat(() => window.RVJEUX.etat().et.slice(-1)[0].or === 1) && await Ct(() => window.__rv.E.dayStats(window.__rv.P, window.__rv.E.today()).q) === q0 + 1, 'LA TOUR : définition complète, un étage en or ; elle compte dans la journée'); await clean('LA TOUR', b);
  await click('.jh [data-j=quitter]', b); await b.waitForSelector('[data-j=rejouer]'); check(await Ct(() => window.__rv.P.rec.best['jeu:tour'] > 0) && /1 définition complète/.test(await text(b)) === false && /À revoir/.test(await text(b)), 'LA TOUR : record gardé, définition ratée à revoir'); await click('[data-j=erreurs]', b); await b.waitForSelector('.run'); check(await Ct(() => window.__rv.R.kind === 'defs'), 'LA TOUR : les définitions ratées se travaillent tout de suite'); await click('[data-act=quit]', b); if (await b.$('[data-act=quitok]')) await click('[data-act=quitok]', b); await b.waitForSelector('nav.tabs');
  /* Synchro séparée, puis changement de compte */
  await tab('settings', b); await b.fill('#tok', 'ghp_' + 'b'.repeat(36)); await click('[data-act=syncon]', b); for (let i = 0; i < 40 && !Object.values(GISTS).some(g => g.files['revisions-progression-bixente.json']); i++) await dors(150);
  const gb = Object.values(GISTS).find(g => g.files['revisions-progression-bixente.json']); check(gb && !gb.files['revisions-progression-v2.json'], 'synchro : Bixente a son propre fichier, à part de celui de Platini');
  const cartesB = await rv(() => Object.keys(window.__rv.P.cards).length, null, b); await tab('settings', b); await click('[data-act=comptes]', b); await click('[data-id=platini]', b); await b.waitForSelector('#code'); await b.fill('#code', 'test'); await click('[data-act=unlock]', b); await b.waitForSelector('nav.tabs');
  check(/PLATINI/.test(await text(b)) && await rv(() => Object.keys(window.__rv.P.cards).length === 0 && !document.querySelector('nav.tabs [data-tab=arene]') && !document.documentElement.dataset.theme && !localStorage.getItem('rl3-gh'), null, b), 'sur le même appareil, Platini retrouve ses cours : rien ne se mélange');
  await tab('settings', b); await click('[data-act=comptes]', b); await click('[data-id=bixente]', b); await b.waitForSelector('.ah'); check(await rv(() => Object.keys(window.__rv.P.cards).length, null, b) === cartesB, 'retour chez Bixente sans code, progression intacte');

  }
  check(!errors.length, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.slice(0, 4).join(' | ') : ''));
  await browser.close(); server.close(); ghServer.close();
  console.log(results.join('\n'));
  console.log(failed ? `\n${failed} échec(s).` : '\nTout passe.');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); try { server.close(); ghServer.close(); } catch (x) {} process.exit(1); });
