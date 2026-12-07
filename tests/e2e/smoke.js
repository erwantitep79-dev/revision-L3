#!/usr/bin/env node
/* Parcours complet de l'appli dans Chromium, sur un site de test (contenu fictif, code « test »).
   Prérequis : Playwright et Chromium installés (ils ne sont pas des dépendances du dépôt).
   Usage : node tests/e2e/smoke.js            → construit le site de test dans un dossier temporaire, le sert, déroule le parcours
   Sortie : 0 si tout passe, 1 sinon. Ne touche ni au vrai data.enc, ni à une progression réelle. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const SITE = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-site-'));
execFileSync(process.execPath, [path.join(__dirname, 'build-test-site.js'), SITE], { stdio: 'inherit' });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.enc': 'application/json', '.md': 'text/markdown; charset=utf-8' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(SITE, u === '/' ? 'index.html' : u);
  if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});

const results = []; let failed = 0;
const check = (ok, label) => { results.push(`${ok ? '✓' : '✗'} ${label}`); if (!ok) failed++; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const URL0 = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 420, height: 860 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const text = () => page.evaluate(() => document.getElementById('app').innerText);
  const clean = async label => { const t = await text(); check(!/\bNaN\b|\bundefined\b|\[object Object\]/.test(t), `${label} : ni NaN, ni undefined à l'écran`); };
  const click = sel => page.click(sel);

  /* Déverrouillage */
  await page.goto(URL0);
  await page.fill('#code', 'faux'); await click('[data-act=unlock]');
  await page.waitForSelector('#cerr:not([hidden])'); check(/Code incorrect/.test(await text()), 'mauvais code refusé');
  await page.fill('#code', 'test'); await click('[data-act=unlock]');
  await page.waitForSelector('.tabs'); check(/PLATINI/.test(await text()), 'déverrouillage avec le bon code');
  await clean('Aujourd\'hui');

  /* Un round complet : noyau, puis QCM réussis du premier coup */
  await click('#primary');
  await page.waitForSelector('.run'); await page.waitForTimeout(2300); /* quelques secondes de chrono pendant le round */
  let guard = 0;
  while (guard++ < 80) {
    if (await page.$('[data-act=coreok]')) { await click('[data-act=coreok]'); continue; }
    const good = await page.$('button.opt:not([disabled]) >> text=/Réponse exacte numéro/');
    if (good) { await good.click(); await click('[data-act=next1]'); continue; }
    if (await page.$('[data-act=next1]')) { await click('[data-act=next1]'); continue; }
    break;
  }
  check(/Bilan du round/.test(await text()), 'round d\'apprentissage mené jusqu\'au bilan');
  const ds = await page.evaluate(() => window.__rv.E.dayStats(window.__rv.P, window.__rv.E.today()));
  check(ds.q > 0 && ds.qm === ds.q && ds.ms > 0, `rythme : questions et temps de mémoire comptés ensemble (${ds.qm} q., ${ds.ms} s)`);
  check(/Aujourd'hui : \d+ \/ \d+ questions/.test(await text()), 'bilan : où en est la journée');
  await clean('Bilan');

  /* Objectif de questions choisi : il valide la journée, puis on continue sans fin */
  await click('[data-tab=today]'); await click('[data-act=qgoal]');
  check(/Objectif de questions par jour/.test(await text()), 'fenêtre « Objectif de questions par jour »');
  await page.fill('#qgv', '3'); await click('[data-act=qgoalsave]');
  const tq = await text();
  check(new RegExp(`Objectif de questions atteint \\(${ds.q} / 3\\)`).test(tq) && /il reste 1 squelette de cas pratique et 1 exercice de conditions/.test(tq), `objectif 3 atteint (${ds.q} / 3) : la journée attend encore les exercices de méthode`);
  check(/0 jour de suite/.test(tq), 'série : pas validée sans les exercices de méthode');
  const meth0 = await page.evaluate(() => { const ex = window.__rv.P.exams.tst, m = ex.methode; ex.methode = '2099-01-01'; return m || null; });
  await click('[data-tab=progress]'); await click('[data-tab=today]');
  const tq2 = await text();
  check(new RegExp(`Journée validée \\(${ds.q} / 3\\)`).test(tq2) && /1 jour de suite/.test(tq2), 'rien de prévu en méthode : journée validée, la série compte');
  const lab = await page.textContent('#primary');
  check(/^Encore · 15 questions/.test(lab.trim()), `programme fait : le bouton propose encore des questions (« ${lab.trim()} »)`);
  for (let k = 0; k < 3; k++) {
    await click('#primary'); await page.waitForSelector('.run');
    const r = await page.evaluate(() => ({ label: window.__rv.R.label, n: window.__rv.R.q.length }));
    check(r.n > 0 && !/Bonus/.test(r.label), `round sans fin n° ${k + 1} : ${r.n} questions (« ${r.label} »)`);
    await click('[data-act=quit]'); await click('[data-act=quitok]'); await click('[data-tab=today]');
  }
  await page.evaluate(m => { const ex = window.__rv.P.exams.tst; if (m) ex.methode = m; else delete ex.methode; }, meth0);
  await click('[data-tab=settings]');
  check((await page.inputValue('#sqg')) === '3', 'Réglages : l\'objectif choisi apparaît');
  const stx = await text();
  check(/1 point de qualité à revoir/.test(stx), 'Réglages : rapport qualité du contenu intégré (exception manquante)');
  await click('[data-tab=today]'); await click('[data-act=qgoal]'); await click('[data-act=qgoalset][data-v="0"]');
  check(!/ton objectif/.test(await text()) && await page.evaluate(() => !window.__rv.P.settings.qgoal), 'retour à l\'objectif automatique');

  /* Réponse écrite : « ne … que » et faute de frappe */
  const g1 = await page.evaluate(() => window.__rv.E.kwGrade("Le vendeur n'est tenu que des vices", [['tenu']]).g);
  check(g1 === 3, 'moteur chargé dans le navigateur : « ne … que » reconnu');

  /* Onglets et vues */
  for (const [tab, label] of [['subjects', 'Matières'], ['progress', 'Progrès'], ['settings', 'Réglages'], ['today', 'Aujourd\'hui']]) { await click(`[data-tab=${tab}]`); await page.waitForTimeout(100); await clean(label); }
  await click('[data-tab=subjects]'); await click('[data-act=subject][data-s=tst]'); await clean('Matière');
  await click('[data-act=chapter][data-ch=tst1]'); await clean('Chapitre'); check(/record|Test chrono/.test(await text()), 'chapitre : bouton de test chrono');

  /* Échap ferme une fenêtre */
  await click('[data-act=subject][data-s=tst]'); await click('[data-act=exedit]');
  check(!!(await page.$('.sheet')), 'fenêtre « Modifier l\'examen » ouverte');
  await page.keyboard.press('Escape'); check(!(await page.$('.sheet')), 'Échap ferme la fenêtre');

  /* Records : pas de clé interne « test:… » affichée */
  await page.evaluate(() => { window.__rv.P.rec.best['test:tst:tst1'] = 17; window.__rv.P.rec.best['15'] = 9; });
  await click('[data-tab=progress]'); const prog = await text();
  check(!/test:/.test(prog) && /15 q\. → 9/.test(prog), 'Progrès : records lisibles, sans clé interne');

  /* Examen blanc : le chrono suit l'heure réelle, même appli fermée */
  await click('[data-tab=subjects]'); await click('[data-act=subject][data-s=tst]'); await click('[data-act=blanks]');
  await click('[data-act=blankask]'); await click('[data-act=blankgo]');
  await page.waitForSelector('#clk'); const c0 = await page.textContent('#clk');
  check(/^(3:00:00|2:59:5\d)$/.test(c0), `chrono au départ (${c0})`);
  const t0 = await page.evaluate(() => window.__rv.E.timeByDay(window.__rv.P)[window.__rv.E.keyOf(window.__rv.E.today())] || 0);
  await page.evaluate(() => { const P = window.__rv.P, b = P.blanks.find(x => x.id === P.curBlank); b.run -= 3600e3; });
  await page.waitForTimeout(1300);
  const c1 = await page.textContent('#clk');
  check(/^(2:00:00|1:59:\d\d)$/.test(c1), `une heure « écran verrouillé » est décomptée (${c1})`);
  const t1 = await page.evaluate(() => window.__rv.E.timeByDay(window.__rv.P)[window.__rv.E.keyOf(window.__rv.E.today())] || 0);
  check(t1 - t0 >= 3590, `l'heure compte dans le temps travaillé (+${t1 - t0} s)`);
  check(/Rédiger/.test(await page.evaluate(() => document.querySelector('.phase.on') && document.querySelector('.phase.on').innerText)), 'étape en cours mise à jour (« Rédiger »)');
  await page.reload(); await page.waitForSelector('#clk');
  const c2 = await page.textContent('#clk');
  check(/^(2:00:00|1:59:\d\d)$/.test(c2), `appli rouverte : l'examen continue (${c2})`);
  await click('[data-act=blankpause]'); const p1 = await page.textContent('#clk'); await page.waitForTimeout(1200);
  check(p1 === await page.textContent('#clk'), 'pause : le chrono ne bouge plus');
  await click('[data-act=blankresume]'); await click('[data-act=blankdone]');
  await page.check('[data-grid="0"]'); await click('[data-act=blankgrid]');
  check(/Examen blanc enregistré/.test(await text()), 'examen blanc enregistré');
  await click('[data-act=blankexit]');
  const st = await page.evaluate(() => window.__rv.E.stepStats(window.__rv.P));
  check(st.blanc && st.blanc.n === 1 && !st.grille, 'grille d\'examen blanc rangée à part de la grille des plans');

  /* Exercice « conditions » sans exception : pas de NaN dans les étapes */
  await click('[data-tab=subjects]'); await click('[data-act=subject][data-s=tst]');
  await click('[data-act=prodstart][data-k=conditions]'); await page.fill('#ans', 'alpha'); await click('[data-act=valid]');
  await click('[data-act=next1]'); await click('[data-tab=progress]'); await clean('Progrès après exercices');
  const st2 = await page.evaluate(() => window.__rv.E.stepStats(window.__rv.P));
  check(!('exception' in st2) && st2.liste && st2.liste.n === 1, 'pas d\'étape « exception » fantôme');

  /* Import d'un pack, avec une tentative d'injection de HTML */
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'pack-exemple.json'), 'utf8'));
  fx.matieres[0].examen.format = '<img src=x onerror="window.__xss=1">';
  await click('[data-tab=subjects]'); await click('[data-act=add]');
  await page.fill('#imptxt', JSON.stringify(fx)); await click('[data-act=imppaste]');
  check(/Exemple · Droit des sûretés/.test(await text()) && /avertissement/.test(await text()), 'aperçu du pack, avec avertissement sur le format d\'examen');
  await click('[data-act=impok]'); await page.waitForTimeout(300);
  check(/Droit des sûretés/.test(await text()), 'pack importé, matière affichée');
  check(!(await page.evaluate(() => window.__xss)), 'pas d\'exécution de HTML venu d\'un pack');

  /* Deux onglets : chacun garde ce que l'autre enregistre */
  const page2 = await ctx.newPage(); await page2.goto(URL0); await page2.waitForSelector('.tabs');
  await page2.evaluate(() => { const P = window.__rv.P; P.cards['tst.n012'] = { n: 1, s: 3, d: 5, last: 1, due: 2, w: 0, f: 1, g: 3 }; localStorage.setItem('rv-progress-v2', JSON.stringify(P)); });
  await page.waitForTimeout(300);
  check(await page.evaluate(() => !!window.__rv.P.cards['tst.n012']), 'onglet 1 : reçoit la carte enregistrée par l\'onglet 2');
  await page2.close();

  /* Remise à zéro : l'époque est posée */
  await click('[data-tab=settings]'); await click('#r1'); await click('#r2');
  check(await page.evaluate(() => window.__rv.P.epoch > 0 && !Object.keys(window.__rv.P.cards).length), 'remise à zéro : époque posée, cartes effacées');

  await page.screenshot({ path: path.join(SITE, 'final.png') });
  check(!errors.length, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close(); server.close();
  console.log(results.join('\n'));
  console.log(failed ? `\n${failed} échec(s).` : '\nTout passe.');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(results.join('\n')); console.error(e); server.close(); process.exit(1); });
