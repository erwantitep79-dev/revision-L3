/* Tests du moteur (engine.js) : node --test tests/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');

const g = (input, spec) => E.kwGrade(input, spec).g;
const T0 = E.dayOf('2026-12-07');

/* ---------- Dates ---------- */
test('dates : jour <-> clé, date invalide', () => {
  assert.equal(E.keyOf(E.dayOf('2026-12-15')), '2026-12-15');
  assert.equal(E.dayOf('2026-12-15') - E.dayOf('2026-12-07'), 8);
  assert.equal(E.examDay({ date: '2026-12-15' }), E.dayOf('2026-12-15'));
  assert.equal(E.examDay({ date: 'bientôt' }), null, 'une date illisible ne doit pas donner NaN');
  assert.equal(E.examDay(null), null);
  assert.equal(E.examDay({}), null);
});

test("dates : aujourd'hui suit l'heure locale", () => {
  const d = new Date(), key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  assert.equal(E.keyOf(E.today()), key);
});

/* ---------- Normalisation ---------- */
test('norm et words', () => {
  assert.equal(E.norm('Œuvre — L’été'), "oeuvre l'ete");
  assert.deepEqual(E.words("L'article 1641 du Code civil"), ['l', 'article', '1641', 'du', 'code', 'civil']);
  assert.deepEqual(E.words('trois mois'), ['3', 'mois']);
  assert.deepEqual(E.words('L225-1'), ['l', '225', '1']);
});

/* ---------- Correction par mots-clés ---------- */
test('kwGrade : groupes et variantes', () => {
  const spec = [['exception', 'opposer'], ['inherent', 'dette']];
  assert.equal(g('Elle peut opposer les exceptions inhérentes à la dette', spec), 3);
  assert.equal(g('Elle peut opposer les exceptions', spec), 2);
  assert.equal(g('Je ne sais pas', [['exception'], ['inherent'], ['dette']]), 1);
  assert.equal(g('', spec), 1);
});

test('kwGrade : polarité oui / non', () => {
  const spec = ['+', ['exception']];
  assert.equal(g('Oui, elle peut opposer les exceptions', spec), 3);
  assert.equal(E.kwGrade('Oui, elle peut opposer les exceptions', spec).polOk, true);
  assert.equal(g('Non, les exceptions sont inopposables', spec), 1);
  assert.equal(E.kwGrade('Non, les exceptions sont inopposables', spec).polOk, false);
  assert.equal(E.kwGrade('Elle peut opposer les exceptions', spec).polOk, null);
});

test('kwGrade : polarité seule, sans groupe, ne vaut pas 3 sans oui ni non', () => {
  assert.equal(g('Oui', ['+']), 3);
  assert.equal(g('Non', ['+']), 1);
  assert.equal(g('la caution peut le faire', ['+']), 2);
});

test('kwGrade : négations', () => {
  assert.equal(g('La caution ne peut pas opposer cette exception', [['opposer']]), 1);
  assert.equal(g('La caution ne peut opposer cette exception', [['opposer']]), 1, '« ne peut » sans « pas » est une négation');
  assert.equal(g('Vente sans garantie', [['garantie']]), 1);
  assert.equal(g('Non, la garantie joue', [['garantie']]), 3, 'le « non » de tête ne nie pas le mot suivant');
});

test('kwGrade : « ne … que » est une restriction, pas une négation', () => {
  assert.equal(g("Le vendeur n'est tenu que des vices cachés", [['tenu'], ['vice']]), 3);
  assert.equal(g('La caution ne peut opposer que les exceptions inhérentes à la dette', [['opposer'], ['inherent']]), 3);
  assert.equal(g("L'article ne s'applique qu'aux ventes", [['appliqu']]), 3);
  assert.equal(g("Le vendeur n'est pas tenu que des vices", [['tenu']]), 1, 'un vrai « pas » reste une négation');
  assert.equal(g('La caution ne peut opposer la nullité, sauf que la dette', [['opposer']]), 1, '« que » trop loin : négation');
});

test('kwGrade : fautes de frappe', () => {
  assert.equal(g('requalification du contrat', [['requalif']]), 3);
  assert.equal(g('reqalification du contrat', [['requalif']]), 3, 'lettre oubliée au milieu');
  assert.equal(g('requalliification', [['requalif']]), 1, 'deux fautes : non');
  assert.equal(g('requaliffication', [['requalif']]), 3, 'lettre en trop au milieu');
  assert.equal(g('la vente', [['vendre']]), 1, 'mots courts : pas de tolérance');
  assert.equal(g('solidarité', [['solidaire']]), 1, 'deux notions distinctes');
});

test('kwGrade : nombres et articles', () => {
  assert.equal(g("L'article 1641 du Code civil", [['1641']]), 3);
  assert.equal(g("L'article 1642 du Code civil", [['1641']]), 1);
  assert.equal(g('dans les trois mois', [['3 mois']]), 3);
});

test('kwGrade : spécifications mal formées ne plantent pas', () => {
  assert.equal(g('requalification en CDI', 'requalif'), 3, 'chaîne seule = un groupe');
  assert.equal(g('Oui, requalification en CDI', ['requalif', 'cdi']), 3, 'liste à plat = groupes, pas une polarité');
  assert.equal(g('requalification', ['requalif', 'cdi']), 2);
  assert.equal(g('texte', null), 1);
  assert.equal(g('texte', 42), 1);
  assert.equal(g('Oui, requalification', { polarite: '+', groupes: [['requalif']] }), 3);
  assert.equal(E.specPol(['+', ['a']]), '+');
  assert.equal(E.specPol(['-', ['a']]), '-');
  assert.equal(E.specPol(['a', 'b']), null);
  assert.deepEqual(E.specGroups(['requalif', 'cdi']), ['requalif', 'cdi']);
});

test('exactHit', () => {
  assert.equal(E.exactHit('Inhérentes', ['inherentes']), true);
  assert.equal(E.exactHit('inhérente', ['inherentes']), true, 'une faute sur un mot long');
  assert.equal(E.exactHit('dol', ['vol']), false, 'mot court : exact');
  assert.equal(E.exactHit("l'article 1641", ['1641']), true);
  assert.equal(E.exactHit('', ['x']), false);
});

test('isQuestion', () => {
  assert.equal(E.isQuestion('Le vendeur est-il tenu ?'), true);
  assert.equal(E.isQuestion('Le vendeur est tenu.'), false);
});

/* ---------- FSRS ---------- */
test('FSRS : invariants', () => {
  assert.ok(Math.abs(E.R(5, 5) - 0.9) < 1e-12, 'R(S, S) = 0,9');
  assert.ok(Math.abs(E.interval(5, 0.9) - 5) < 1e-9, 'intervalle à 90 % = S');
});

test('FSRS : premier passage puis révisions', () => {
  const c1 = E.review(null, 3, T0);
  assert.equal(c1.n, 1); assert.equal(c1.w, 0); assert.equal(c1.f, T0); assert.equal(c1.last, T0);
  assert.equal(c1.s, 3.715); assert.equal(c1.due, T0 + 4);
  const bad = E.review(null, 1, T0);
  assert.equal(bad.due, T0 + 1); assert.equal(bad.w, 1);
  const c2 = E.review(c1, 3, c1.due);
  assert.ok(c2.s > c1.s, 'la stabilité monte après un succès');
  assert.ok(c2.due > c1.due);
  assert.equal(c2.f, T0, 'le premier jour est gardé');
  const c3 = E.review(c2, 1, c2.due);
  assert.ok(c3.s <= c2.s, 'la stabilité baisse après un échec');
  assert.equal(c3.due, c2.due + 1); assert.equal(c3.w, 1);
});

test('FSRS : une carte abîmée (NaN, champ manquant) repart proprement', () => {
  const c = E.review({ n: 3, s: 4, d: 5 }, 3, T0);
  assert.ok(Number.isFinite(c.s) && Number.isFinite(c.d) && Number.isFinite(c.due));
  const c2 = E.review({ n: 3, s: 4, d: NaN, last: T0 - 2 }, 3, T0);
  assert.ok(Number.isFinite(c2.s) && Number.isFinite(c2.due));
});

test('niveaux', () => {
  assert.equal(E.level(null), 0);
  assert.equal(E.level({ n: 1, s: 1 }), 1);
  assert.equal(E.level({ n: 1, s: 30 }), 4);
  assert.equal(E.level({ n: 1, s: 90 }), 5);
});

test('reprise PLATINI N°10 : ligne illisible ignorée', () => {
  const ok = E.fromN10Line('soc.n001 4.2 5.1 1201 1205 3 2');
  assert.equal(ok[0], 'soc.n001'); assert.equal(ok[1].last, E.dayOf('2026-12-01')); assert.equal(ok[1].w, 1);
  assert.equal(E.fromN10Line('soc.n001 x y zz 1205 3 2'), null);
  assert.equal(E.fromN10Line('trop court'), null);
});

/* ---------- Packs ---------- */
const notion = (id, extra) => Object.assign({
  id, type: 'notion', matiere: 'sur', chapitre: 'sur1', titre: 'Accessoire',
  question: 'La caution peut-elle opposer la nullité de la dette ?',
  reponse: 'Oui, elle peut opposer les exceptions inhérentes',
  leurres: ["Non, son engagement est autonome de la dette", 'Oui, mais seulement si elle est solidaire', "Non, sauf clause contraire dans l'acte"],
  explication: 'Art. 2298 C. civ.', mots_cles: ['+', ['exception', 'opposer'], ['inherent']]
}, extra || {});
const pack = (items, extra) => Object.assign({
  format: 'revision-pack-1', id: 'test-sur', titre: 'Sûretés', version: 2,
  matieres: [{ id: 'sur', nom: 'Droit des sûretés', court: 'Sûretés', chapitres: [{ id: 'sur1', code: 'L1', titre: 'Le cautionnement' }], examen: { date: '2027-05-12', format: 'cas', duree: 180 } }],
  items
}, extra || {});

test('checkPack : pack valide', () => {
  const r = E.checkPack(pack([notion('sur.n001')]));
  assert.equal(r.ok, true, r.errors.join('\n'));
  assert.deepEqual(r.errors, []);
  assert.equal(r.items.length, 1); assert.equal(r.subjects[0].chapters[0].t, 'Le cautionnement');
  assert.equal(r.pack.version, 2);
});

test('checkPack : erreurs bloquantes', () => {
  assert.equal(E.checkPack(null).ok, false);
  assert.ok(E.checkPack(pack([], { format: 'x' })).errors.some(e => /format/.test(e)));
  assert.ok(E.checkPack(pack([notion('a'), notion('a')])).errors.some(e => /double/.test(e)));
  assert.ok(E.checkPack(pack([notion('a', { reponse: '' })])).errors.length);
  assert.ok(E.checkPack(pack([notion('a', { leurres: ['x'] })])).errors.length);
  assert.ok(E.checkPack(pack([notion('a', { trou: { phrase: 'Sans trou', reponses: ['x'] } })])).errors.length);
  assert.ok(E.checkPack(pack([{ id: 'x', type: 'inconnu', matiere: 'sur' }])).errors.length);
  assert.ok(E.checkPack(pack([notion('a', { leurres: 'pas une liste' })])).errors.some(e => /leurres/.test(e)), 'message clair');
});

test("checkPack : les nouveaux contrôles sont des avertissements (le contenu intégré ne disparaît jamais)", () => {
  const items = [
    notion('a', { mots_cles: ['requalif', 'cdi'] }),
    notion('b', { mots_cles: 'requalif' }),
    notion('c', { leurres: ['Non, jamais opposable', 'Oui, elle peut opposer les exceptions inhérentes', 'Non, sauf clause contraire'] }),
    notion('d', { chapitre: 'inconnu' }),
    notion('e', { vf: { enonce: 'La caution est tenue.' } }),
    notion('f', { trou: { phrase: 'La ___ peut opposer les ___.', reponses: ['caution'] } }),
    { id: 'g', type: 'classement', matiere: 'sur', serie: 'S', categories: ['1', '2', '3', '4', '5', '6', '7'], enonce: 'X', bonne: 0 }
  ];
  const r = E.checkPack(pack(items, { matieres: [{ id: 'sur', nom: 'Sûretés', chapitres: [{ id: 'sur1', titre: 'C' }], examen: { date: 'mai', format: 'colle' } }] }));
  assert.equal(r.ok, true, r.errors.join('\n'));
  assert.equal(r.items.length, items.length);
  const w = r.warnings.join('\n');
  assert.match(w, /a : .*mots_cles/);
  assert.match(w, /b : .*mots_cles/);
  assert.match(w, /c : .*identique/);
  assert.match(w, /c : .*jamais/);
  assert.match(w, /d : .*chapitre/);
  assert.match(w, /e : .*vrai/);
  assert.match(w, /f : .*trou/);
  assert.match(w, /g : .*catégories/);
  assert.match(w, /date d'examen/);
  assert.match(w, /format d'examen/);
});

test('checkPack : biais de longueur des QCM', () => {
  const long = notion('a', { reponse: 'Oui, la caution peut opposer au créancier toutes les exceptions inhérentes à la dette principale', leurres: ['Non', 'Oui', 'Parfois'] });
  assert.ok(E.checkPack(pack([long])).warnings.some(x => /plus longue/.test(x)));
  const short = notion('b', { reponse: 'Oui', leurres: ['Non, son engagement est autonome de la dette', 'Oui, mais seulement si elle est solidaire', "Non, sauf clause contraire dans l'acte"] });
  assert.ok(E.checkPack(pack([short])).warnings.some(x => /plus courte/.test(x)));
});

test('checkPack : matière non déclarée dans le pack', () => {
  const r = E.checkPack(pack([notion('a', { matiere: 'autre', chapitre: '' })]));
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some(x => /matière « autre »/.test(x)));
});

/* ---------- Programme du jour ---------- */
const mkItems = (n, s, ch) => [...Array(n)].map((_, i) => ({ id: `${s}.n${i}`, type: 'notion', s: s || 'a', ch: ch || 'c1', k: i }));
const ctxOf = (items, P, exams) => {
  const subjects = {}; items.forEach(i => { subjects[i.s] = subjects[i.s] || { id: i.s, chapters: [{ id: 'c1' }] }; });
  P.exams = exams || {};
  return { items, subjects, P, today: T0, pace: 30 };
};

test('programme : les notions nouvelles sont réparties jusqu\'à la date « fond »', () => {
  const P = E.blankP(), items = mkItems(22, 'a');
  const ctx = ctxOf(items, P, { a: { date: E.keyOf(T0 + 17) } });
  const st = E.subjectState(ctx, E.activeSubjects(ctx)[0]);
  assert.equal(st.unseen.length, 22);
  assert.equal(st.quota, 2, '22 notions sur 11 jours');
  assert.equal(st.newLeft, 2);
});

test('programme : révisions dues, renfort avant l\'examen, pause', () => {
  const P = E.blankP(), items = mkItems(3, 'a');
  P.cards['a.n0'] = { n: 2, s: 3, d: 5, last: T0 - 4, due: T0 - 1, w: 0, f: T0 - 10 };
  P.cards['a.n1'] = { n: 2, s: 1, d: 5, last: T0 - 1, due: T0 + 1, w: 0, f: T0 - 10 }; /* rappel le jour J : 77 % */
  P.cards['a.n2'] = { n: 2, s: 3, d: 5, last: T0, due: T0 - 1, w: 0, f: T0 - 10 };
  let ctx = ctxOf(items, P, { a: { date: E.keyOf(T0 + 30) } });
  let st = E.subjectState(ctx, E.activeSubjects(ctx)[0]);
  assert.deepEqual(st.due.map(i => i.id), ['a.n0'], 'déjà vue aujourd\'hui : pas due');
  ctx = ctxOf(items, P, { a: { date: E.keyOf(T0 + 2) } });
  st = E.subjectState(ctx, E.activeSubjects(ctx)[0]);
  assert.deepEqual(st.due.map(i => i.id).sort(), ['a.n0', 'a.n1'], 'à J-2, les notions fragiles reviennent');
  ctx = ctxOf(mkItems(5, 'a'), E.blankP(), { a: { date: E.keyOf(T0 + 30), debut: E.keyOf(T0 + 5) } });
  const a = E.activeSubjects(ctx)[0];
  assert.equal(a.paused, true);
  assert.equal(E.subjectState(ctx, a).newLeft, 0);
});

test('programme : exercices de production à partir de la date « méthode »', () => {
  const items = mkItems(5, 'a').concat([{ id: 'a.sq1', type: 'squelette', s: 'a' }, { id: 'a.c1', type: 'conditions', s: 'a' }]);
  let ctx = ctxOf(items, E.blankP(), { a: { date: E.keyOf(T0 + 5), format: 'cas' } });
  assert.deepEqual(E.subjectState(ctx, E.activeSubjects(ctx)[0]).prod, { squelette: 1, conditions: 1 });
  ctx = ctxOf(items, E.blankP(), { a: { date: E.keyOf(T0 + 20), format: 'cas' } });
  assert.deepEqual(E.subjectState(ctx, E.activeSubjects(ctx)[0]).prod, {});
  ctx = ctxOf(items, E.blankP(), { a: { date: E.keyOf(T0 + 5), format: 'cas', methode: 'n\'importe quoi' } });
  assert.deepEqual(E.subjectState(ctx, E.activeSubjects(ctx)[0]).prod, { squelette: 1, conditions: 1 }, 'date illisible : valeur par défaut');
});

test('programme : objectif et prochaine activité', () => {
  const P = E.blankP(), items = mkItems(20, 'a');
  const ctx = ctxOf(items, P, { a: { date: E.keyOf(T0 + 17) } });
  const goal = E.computeGoal(ctx);
  assert.equal(goal.q, 2); assert.equal(goal.day, T0);
  const na = E.nextActivity(ctx, 10);
  assert.equal(na.next.k, 'learn'); assert.equal(na.next.s, 'a');
  const done = E.nextActivity(ctxOf([], E.blankP(), {}), 10);
  assert.equal(done.next.k, 'done');
});

/* ---------- Statistiques ---------- */
test('dayStats additionne les appareils', () => {
  const P = E.blankP(), k = E.keyOf(T0);
  P.ddev = { d1: { [k]: { q: 10, ok: 8, s: { a: { q: 10, ok: 8, sec: 300 } }, prod: { 'a:squelette': 1 }, ms: 290 } }, d2: { [k]: { q: 5, ok: 5, s: { a: { q: 5, ok: 5, sec: 100 } }, prod: {}, ms: 95 } } };
  const d = E.dayStats(P, T0);
  assert.equal(d.q, 15); assert.equal(d.ok, 13); assert.equal(d.s.a.sec, 400); assert.equal(d.prod['a:squelette'], 1);
});

test('série de jours : 10 minutes par jour, ou l\'objectif de questions choisi', () => {
  const P = E.blankP(), put = (d, q, sec) => { const k = E.keyOf(T0 - d); (P.ddev.d1 = P.ddev.d1 || {})[k] = { q, qm: q, ok: q, s: {}, prod: {} }; (P.tdev.d1 = P.tdev.d1 || {})[k] = sec; };
  put(1, 250, 7000); put(2, 120, 4000); put(3, 300, 8000); put(5, 400, 9000);
  assert.equal(E.streak(P, T0, 0), 3, 'sans objectif : 10 min suffisent ; aujourd\'hui pas encore validé, la série part d\'hier');
  assert.equal(E.streak(P, T0, 200), 1, 'objectif 200 : le jour à 120 questions casse la série');
  assert.equal(E.dayValid(P, T0 - 3, 300), true, 'objectif atteint pile : jour validé');
  put(0, 210, 6000);
  assert.equal(E.streak(P, T0, 200), 2, 'aujourd\'hui validé : il compte');
  /* Deux appareils le même jour : les questions s'additionnent */
  P.ddev.d2 = { [E.keyOf(T0 - 2)]: { q: 90, ok: 90, s: {}, prod: {} } };
  assert.equal(E.streak(P, T0, 200), 4, '120 + 90 questions sur deux appareils = 210');
});

test('journée validée : objectif de questions ET exercices de méthode du jour, ou un examen blanc', () => {
  const items = mkItems(5, 'a').concat([{ id: 'a.sq1', type: 'squelette', s: 'a' }, { id: 'a.sq2', type: 'squelette', s: 'a' }, { id: 'a.c1', type: 'conditions', s: 'a' }],
    mkItems(2, 'b'), [{ id: 'b.sq1', type: 'squelette', s: 'b' }]);
  const P = E.blankP(), ctx = ctxOf(items, P, { a: { date: E.keyOf(T0 + 5), format: 'cas' }, b: { date: E.keyOf(T0 + 40), format: 'cas' } }), k0 = E.keyOf(T0), k1 = E.keyOf(T0 - 1);
  assert.deepEqual(E.prodPlan(ctx, T0), { 'a:squelette': 2, 'a:conditions': 1 }, 'cas pratique à J-5 : quotas plafonnés aux exercices disponibles ; examen à J-40 : rien encore');
  assert.deepEqual(E.prodPlan(ctx, T0 - 10), {}, 'avant la date « méthode » (J-9) : rien de prévu');
  P.ddev.d1 = { [k0]: { q: 250, ok: 200, s: {}, prod: { 'a:squelette': 1, 'b:squelette': 3 } } };
  assert.deepEqual(E.prodLeft(P, T0, ctx), { squelette: 1, conditions: 1 }, 'les squelettes de la matière dont l\'examen est loin ne comptent pas pour l\'autre');
  assert.equal(E.dayValid(P, T0, 200, { ctx }), false, '250 questions mais des exercices de méthode manquent');
  assert.equal(E.dayValid(P, T0, 200), true, 'sans contenu connu : les questions suffisent');
  P.ddev.d2 = { [k0]: { q: 0, ok: 0, s: {}, prod: { 'a:squelette': 1, 'a:conditions': 1 } } };
  assert.equal(E.prodLeft(P, T0, ctx), null, 'exercices faits sur deux appareils : additionnés');
  assert.equal(E.dayValid(P, T0, 200, { ctx }), true);
  assert.equal(E.dayValid(P, T0, 300, { ctx }), false, 'objectif de questions pas atteint');
  P.blanks = [{ id: 'b1', item: 'x', s: 'a', day: k1, done: true }, { id: 'b2', item: 'x', s: 'a', day: E.keyOf(T0 - 2), done: false }];
  assert.equal(E.dayValid(P, T0 - 1, 200, { ctx }), true, 'examen blanc terminé : la journée est validée, même sans question');
  assert.equal(E.dayValid(P, T0 - 2, 200, { ctx }), false, 'examen blanc abandonné ou en cours : non');
  assert.equal(E.streak(P, T0, 200, ctx), 2);
});


test('stepStats : ignore les valeurs manquantes, sépare la grille d\'examen blanc', () => {
  const P = { prod: [
    { s: 'a', type: 'conditions', parts: { liste: 1, exception: undefined } },
    { s: 'a', type: 'conditions', parts: { liste: 0.5, exception: 0 } },
    { s: 'a', type: 'plan', parts: { notions: 0.5, grille: 1 } },
    { s: 'a', type: 'examen', parts: { grille: 0.25 } },
    { s: 'b', type: 'squelette', parts: { probleme: 1 } }
  ] };
  const st = E.stepStats(P, 'a');
  assert.deepEqual(st.liste, { sum: 1.5, n: 2 });
  assert.deepEqual(st.exception, { sum: 0, n: 1 });
  assert.deepEqual(st.grille, { sum: 1, n: 1 });
  assert.deepEqual(st.blanc, { sum: 0.25, n: 1 });
  assert.equal(st.probleme, undefined);
});

/* ---------- Notes ---------- */
test('needed : note à obtenir', () => {
  const ex = { compo: [{ l: 'TD', coef: 50, note: 12 }, { l: 'Examen', coef: 50, cible: true }] };
  assert.deepEqual(E.needed(ex, 10), { need: 8, hyp: false });
  const ex2 = { compo: [{ l: 'TD', coef: 40, hyp: 11 }, { l: 'Examen', coef: 60, cible: true }] };
  assert.deepEqual(E.needed(ex2, 10), { need: 9.3, hyp: true });
  assert.equal(E.needed({ compo: [{ l: 'TD', coef: 40 }, { l: 'Examen', coef: 60, cible: true }] }, 10), null, 'ni note ni hypothèse : pas de calcul');
  assert.equal(E.needed({}, 10), null);
});

test('estimate : sans données, puis avec une note réelle', () => {
  const P = E.blankP(), items = mkItems(4, 'a');
  const ctx = ctxOf(items, P, { a: { date: E.keyOf(T0 + 10), format: 'cas' } });
  assert.equal(E.estimate(ctx, 'a').none, true);
  P.notes.push({ id: 'n1', s: 'a', note: 14, kind: 'reelle', label: 'Partiel' });
  const es = E.estimate(ctx, 'a');
  assert.equal(es.c, 14); assert.ok(es.lo <= 14 && es.hi >= 14);
});

/* ---------- Fusion des progressions ---------- */
const card = (n, last) => ({ n, s: 3, d: 5, last, due: last + 3, w: 0, f: 1 });
test('merge : union des cartes, appareils, temps, suppressions', () => {
  const A = E.blankP(), B = E.blankP(), k = E.keyOf(T0);
  A.cards = { x: card(3, 10), y: card(1, 5) }; B.cards = { x: card(2, 12), z: card(1, 7) };
  A.tdev = { d1: { [k]: 100 } }; B.tdev = { d1: { [k]: 80 }, d2: { [k]: 50 } };
  A.ddev = { d1: { [k]: { q: 3, prod: {} } } }; B.ddev = { d1: { [k]: { q: 5, prod: {} } } };
  A.notes = [{ id: 'n1', u: 1 }, { id: 'n2', u: 1 }]; B.gone = { n2: 5 };
  const M = E.merge(A, B);
  assert.equal(M.cards.x.n, 3); assert.equal(M.cards.y.n, 1); assert.equal(M.cards.z.n, 1);
  assert.deepEqual(M.tdev, { d1: { [k]: 100 }, d2: { [k]: 50 } });
  assert.equal(M.ddev.d1[k].q, 5);
  assert.deepEqual(M.notes.map(n => n.id), ['n1']);
});

test('merge : idempotente et sans perte dans les deux sens', () => {
  const A = E.blankP(), B = E.blankP();
  A.cards = { x: card(3, 10) }; B.cards = { y: card(2, 4) };
  const AB = E.merge(A, B), BA = E.merge(B, A);
  assert.deepEqual(Object.keys(AB.cards).sort(), ['x', 'y']);
  assert.deepEqual(AB.cards, BA.cards);
  assert.deepEqual(E.merge(AB, AB).cards, AB.cards);
});

test('merge : une remise à zéro faite sur un appareil gagne sur les anciennes données', () => {
  const old = E.blankP(); old.cards = { x: card(5, 10) }; old.notes = [{ id: 'n1', u: 1 }]; old.settings = { name: 'PC' };
  const reset = E.blankP(); reset.epoch = 1000; reset.cards = { y: card(1, 20) }; reset.settings = { name: 'iPhone' };
  for (const M of [E.merge(reset, old), E.merge(old, reset)]) {
    assert.deepEqual(Object.keys(M.cards), ['y'], 'la carte effacée ne revient pas');
    assert.deepEqual(M.notes, []);
    assert.equal(M.epoch, 1000);
  }
  assert.equal(E.merge(old, reset).settings.name, 'PC', 'les réglages de l\'appareil restent');
  const same = E.blankP(); same.epoch = 1000; same.cards = { z: card(1, 21) };
  assert.deepEqual(Object.keys(E.merge(reset, same).cards).sort(), ['y', 'z'], 'même époque : fusion normale');
});

test('checkPack : un fichier mal formé donne un rapport, jamais une exception', () => {
  for (const bad of [42, 'texte', [], { format: 'revision-pack-1', id: 'x', matieres: {}, items: 'non' }, { format: 'revision-pack-1', id: 'x', matieres: [null, { id: 'm', chapitres: [null, { id: 'c' }] }], items: [null, 7] }]) {
    const r = E.checkPack(bad);
    assert.equal(typeof r.ok, 'boolean');
    assert.ok(Array.isArray(r.items) && Array.isArray(r.subjects) && r.pack);
  }
  const r = E.checkPack({ format: 'revision-pack-1', id: 'x', matieres: [{ id: 'm', chapitres: [null, { id: 'c' }] }], items: [] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.subjects[0].chapters.map(c => c.id), ['c']);
});

test('checkPack : doublons de question, problème de droit et exception', () => {
  const sq = { id: 'sq', type: 'squelette', matiere: 'sur', chapitre: 'sur1', faits: 'F', question: 'Q', champs: { probleme: { attendu: 'La caution est tenue', mots_cles: [['tenu']] }, regle: { attendu: 'Art. 2288' } } };
  const cond = { id: 'co', type: 'conditions', matiere: 'sur', chapitre: 'sur1', question: 'Conditions ?', conditions: [{ libelle: 'Écrit', mots_cles: [['ecrit']] }] };
  const r = E.checkPack(pack([notion('a'), notion('b'), sq, cond]));
  assert.equal(r.ok, true, r.errors.join('\n'));
  const w = r.warnings.join('\n');
  assert.match(w, /b : même question que a/);
  assert.match(w, /sq : .*question/);
  assert.match(w, /sq : étape « regle » sans mots_cles/);
  assert.match(w, /co : pas d'exception/);
});

test('fusion : les questions signalées se fusionnent, une suppression gagne', () => {
  const A = E.blankP(), B = E.blankP();
  A.flags.push({ id: 'f1', item: 'x', u: 1 }); B.flags.push({ id: 'f2', item: 'y', u: 2 });
  assert.deepEqual(E.merge(A, B).flags.map(f => f.id).sort(), ['f1', 'f2']);
  B.gone.f1 = 5;
  assert.deepEqual(E.merge(A, B).flags.map(f => f.id), ['f2'], 'retirée sur un appareil : retirée partout');
});

test('QCM blanc : une note marquée qb valide la journée comme un examen blanc', () => {
  const P = E.blankP(), k = E.keyOf(T0);
  assert.equal(E.blankDone(P, T0), false);
  P.notes.push({ id: 'n1', s: 'a', note: 14, kind: 'blanc', qb: true, date: k, u: 1 });
  assert.equal(E.blankDone(P, T0), true);
  assert.equal(E.dayValid(P, T0, 300), true, 'même sans les 300 questions');
  assert.equal(E.blankDone(P, T0 - 1), false, 'seulement le jour du QCM blanc');
  const Q = E.blankP(); Q.notes.push({ id: 'n2', s: 'a', note: 20, kind: 'blanc', qb: true, nq: 12, date: k, u: 1 });
  assert.equal(E.blankDone(Q, T0), false, 'un QCM blanc de 12 questions ne vaut pas une journée');
  Q.notes.push({ id: 'n3', s: 'a', note: 11, kind: 'blanc', qb: true, nq: 40, date: k, u: 2 });
  assert.equal(E.blankDone(Q, T0), true, 'à partir de 40 questions, si');
});

test("programme : les phases d'approche comptent dans les exercices prévus un jour donné", () => {
  const items = mkItems(5, 'a').concat([1, 2, 3, 4, 5].map(i => ({ id: 'a.sq' + i, type: 'squelette', s: 'a' })), [1, 2, 3, 4, 5].map(i => ({ id: 'a.c' + i, type: 'conditions', s: 'a' })));
  const ctx = ctxOf(items, E.blankP(), { a: { date: E.keyOf(T0 + 5), format: 'cas' } });
  assert.deepEqual(E.prodPlan(ctx, T0), { 'a:squelette': 3, 'a:conditions': 4 }, 'J-5 : programme ordinaire');
  assert.deepEqual(E.prodPlan(ctx, T0 + 3), { 'a:squelette': 4, 'a:conditions': 2 }, 'J-2 : méthode intensive');
  assert.deepEqual(E.prodPlan(ctx, T0 + 4), { 'a:squelette': 4 }, 'J-1 : la forme de l\'épreuve seulement');
  assert.deepEqual(E.prodPlan(ctx, T0 + 5), {}, 'le jour même : plus rien de prévu');
});

/* ---------- Résumé pour le widget et le cockpit ---------- */
test("summary : les chiffres de l'appli par matière, une matière sans contenu comprise, sans texte de cours", () => {
  const items = mkItems(10, 'a').concat(mkItems(4, 'b'), [{ id: 'a.sq1', type: 'squelette', s: 'a', faits: 'TEXTE DE COURS' }]).map(i => Object.assign({ q: 'TEXTE DE COURS', a: 'TEXTE DE COURS' }, i));
  const P = E.blankP(), ctx = ctxOf(items, P, { a: { date: E.keyOf(T0 + 10), format: 'cas' }, b: { date: E.keyOf(T0 - 1), format: 'cas' }, h: { date: E.keyOf(T0 + 10), format: 'dissertation' }, z: { date: E.keyOf(T0 + 2) } });
  Object.assign(ctx.subjects.a, { nom: 'Droit A', court: 'A', ordre: 2 }); Object.assign(ctx.subjects.b, { nom: 'Droit B', court: 'B', ordre: 1 });
  ctx.subjects.h = { id: 'h', nom: 'Histoire', court: 'Hist.', chapters: [], ordre: 99, stub: true }; ctx.subjects.z = { id: 'z', nom: 'Archivée', court: 'Z', chapters: [] }; P.archived.z = 1;
  [0, 1, 2, 3].forEach(i => { P.cards['a.n' + i] = { n: 2, s: i < 2 ? 400 : 5, d: 5, last: T0 - 2, due: T0 + 1, f: T0 - 5 }; }); P.cards['b.n0'] = { n: 1, s: 30, d: 5, last: T0 - 3, due: T0 + 9, f: T0 - 3 };
  P.ddev = { pc: { [E.keyOf(T0)]: { q: 7, ok: 5, s: { a: { q: 7, ok: 5 } } } } }; P.tdev = { pc: { [E.keyOf(T0)]: 700, [E.keyOf(T0 - 1)]: 650 } };
  const v = E.summary(ctx, { at: 1 }), a = v.s.find(x => x.id === 'a'), b = v.s.find(x => x.id === 'b'), h = v.s.find(x => x.id === 'h');
  assert.deepEqual(v.s.map(x => x.id), ['b', 'a', 'h'], "par date d'examen puis par ordre, sans la matière archivée");
  const r = d => Math.round(E.mastery(ctx, 'a', null, d).r * 1e7) / 1e7;
  assert.deepEqual([a.r, a.r0, a.t, a.v, a.a, a.x, a.N, a.n], [r(T0 + 10), r(T0), 10, 4, 2, E.keyOf(T0 + 10), 'Droit A', 'A'], "maîtrise le jour de l'examen, exercices non comptés");
  assert.ok(a.r < a.r0, "la prévision est plus basse qu'aujourd'hui");
  assert.ok(Math.abs(a.r - E.mastery(ctx, 'a', null, T0 + 10).r) <= 5e-8 && Math.abs(a.r * 1000 - Math.round(a.r * 1000)) > 1e-3, 'assez de décimales pour afficher des centièmes de pour cent');
  assert.equal(b.r, b.r0, "examen passé : maîtrise d'aujourd'hui");
  assert.deepEqual([h.r, h.t, h.v, h.e, h.N], [0, 0, 0, null, 'Histoire'], 'matière sans contenu : présente, à zéro');
  assert.deepEqual([v.v, v.day, v.at, v.q, v.ok, v.sec, v.done, v.ser], [1, E.keyOf(T0), 1, 7, 5, 700, 1, 2]);
  assert.doesNotMatch(JSON.stringify(v), /TEXTE|null,null|NaN/);
  assert.deepEqual(JSON.parse(JSON.stringify(v)), v, 'passe tel quel dans un fichier JSON');
});

test('summary : objectif du jour, réglé ou non, et programme des jours suivants', () => {
  const P = E.blankP(), ctx = ctxOf(mkItems(20, 'a'), P, { a: { date: E.keyOf(T0 + 12), format: 'cas' } }), g = E.computeGoal(ctx);
  const v = E.summary(ctx, {});
  assert.deepEqual([v.g, v.mine], [g.q, 0], 'sans objectif réglé : celui du programme');
  assert.deepEqual(v.p.map(x => x.day), [0, 1, 2, 3].map(i => E.keyOf(T0 + i)));
  assert.deepEqual([v.p[0].q, v.p[0].per.a], [g.q, [g.per.a.q, g.per.a.due]]);
  assert.equal(v.p[1].q, E.computeGoal(Object.assign({}, ctx, { today: T0 + 1 })).q);
  const w = E.summary(ctx, { qgoal: 60, goal: Object.assign({}, g, { q: 33 }), ser: 9 });
  assert.deepEqual([w.g, w.mine, w.p[0].q, w.ser], [60, 1, 33, 9], 'objectif réglé, programme déjà figé, série déjà calculée');
  assert.equal(E.summary(ctx, { goal: Object.assign({}, g, { day: T0 - 1, q: 99 }) }).p[0].q, g.q, "un programme figé d'un autre jour est ignoré");
});

test('summary : la fusion garde la progression, le résumé est refait à chaque envoi', () => {
  const A = E.blankP(), B = E.blankP(); B.cards.x = { n: 1, s: 2, last: T0 }; B.vue = { v: 1 };
  const m = E.merge(A, B); assert.ok(m.cards.x); assert.equal(m.vue, undefined, "le résumé d'un autre appareil n'entre pas dans la progression");
});

/* ---------- Répartition du temps entre les matières ---------- */
const five = () => {
  const items = ['a', 'b', 'c', 'd', 'e'].flatMap(s => mkItems(20, s));
  const exams = {}; [['a', 10], ['b', 10], ['c', 11], ['d', 12], ['e', 12]].forEach(([s, j]) => { exams[s] = { date: E.keyOf(T0 + j) }; });
  return Object.assign(ctxOf(items, E.blankP(), exams), { weights: { a: 1, b: 1, c: 0.5, d: 0.5, e: 0.4 } });
};
const work = (ctx, s, sec, day) => { const k = E.keyOf(day), d = (ctx.P.ddev.x = ctx.P.ddev.x || {}), o = d[k] || (d[k] = { q: 0, ok: 0, s: {}, prod: {} }); (o.s[s] = o.s[s] || { q: 0, ok: 0, sec: 0 }).sec += sec; };

test('répartition : toutes les matières passent, les plus lourdes plus souvent', () => {
  const ctx = five(), subs = ['a', 'b', 'c', 'd', 'e'], seq = [];
  for (let i = 0; i < 14; i++) { const day = T0 + Math.floor(i / 2), s = E.blocRank(Object.assign({}, ctx, { today: day }), subs)[0]; seq.push(s); work(ctx, s, 3600, day); }
  assert.deepEqual([...new Set(seq.slice(0, 7))].sort(), subs, `7 blocs d'1 h suffisent à voir les 5 matières : ${seq.join(' ')}`);
  const n = s => seq.filter(x => x === s).length;
  assert.ok(n('a') > n('c') && n('b') > n('e'), `le poids compte : ${seq.join(' ')}`);
});

test('répartition : une matière déjà travaillée ou déjà sue descend', () => {
  const ctx = five();
  work(ctx, 'a', 7200, T0);
  assert.equal(E.blocRank(ctx, ['a', 'b'])[0], 'b');
  assert.equal(E.blocRank(ctx, ['a', 'b'])[1], 'a');
  work(ctx, 'b', 7200, T0 - 8);
  assert.equal(E.blocRank(ctx, ['a', 'b'])[0], 'b', 'au-delà de 7 jours, le temps passé ne compte plus');
  const c3 = five(); work(c3, 'a', 3600, T0 - 5); work(c3, 'b', 3600, T0); work(c3, 'b', 36000, T0 - 2);
  assert.equal(E.blocRank(c3, ['b', 'a'])[0], 'a', 'pas touchée depuis 5 jours : elle repasse devant');
  const c2 = five();
  c2.items.filter(i => i.s === 'a').forEach(i => { c2.P.cards[i.id] = { s: 60, d: 3, n: 5, g: 3, f: T0 - 3, last: T0 - 1, due: T0 + 40 }; });
  assert.equal(E.blocRank(c2, ['a', 'b'])[0], 'b', 'ce qui est déjà sûr pour le jour J passe après');
});

test("répartition : à J-2 et moins, l'examen qui arrive passe devant", () => {
  const ctx = five();
  ctx.P.exams.a = { date: E.keyOf(T0 + 2) };
  work(ctx, 'a', 7200, T0);
  assert.equal(E.blocRank(ctx, ['b', 'c', 'a'])[0], 'a');
});

test('répartition : sans blocs, les notions nouvelles ne restent pas sur les deux premiers examens', () => {
  const ctx = five();
  ['a', 'b'].forEach(s => work(ctx, s, 7200, T0));
  assert.ok(['c', 'd', 'e'].includes(E.nextActivity(ctx, 10).next.s));
});

test("objectif du jour : seules les matières qui auront un bloc aujourd'hui le remplissent", () => {
  const ctx = Object.assign(five(), { blocSubs: ['a', 'b', 'c', 'd', 'e'], blocQ: 20 });
  const plein = E.computeGoal(ctx).q, jour = E.computeGoal(Object.assign({}, ctx, { blocDay: 1 }));
  assert.equal(plein, 100, 'sans blocDay : un bloc par matière');
  assert.equal(jour.per.a.q, 20, 'la première matière de la répartition remplit son bloc');
  assert.ok(jour.per.b.q < 20 && jour.q < 40, `objectif ${jour.q}`);
  work(ctx, 'c', 1200, T0);
  const apres = E.computeGoal(Object.assign({}, ctx, { blocDay: 1 }));
  assert.equal(apres.per.c.q, 20, "une matière déjà travaillée aujourd'hui garde sa place"); assert.ok(apres.per.a.q < 20);
});

/* ---------- Comptes et arène ---------- */
test('matière finie : hors programme, objectif et point faible, mais ses cartes restent', () => {
  const ctx = five(); ctx.P.fini = { a: 1000 };
  assert.ok(E.activeSubjects(ctx).find(x => x.s === 'a').past); assert.equal(E.computeGoal(ctx).per.a, undefined); assert.notEqual(E.nextActivity(ctx, 10).next.s, 'a');
  ctx.P.fini.a = -2000; assert.equal(E.activeSubjects(ctx).find(x => x.s === 'a').past, false, 'remise au programme');
});
test('fusion : matière finie, vidéos vues et tenues', () => {
  const A = Object.assign(E.blankP(), { fini: { a: 1000 }, vus: { v1: { t: 30, fin: 0, u: 5 }, v2: { t: 0, fin: 9, u: 9 } }, tenues: { casque: 1 } });
  const B = Object.assign(E.blankP(), { fini: { a: -2000 }, vus: { v1: { t: 80, fin: 0, u: 8 }, v2: { t: 12, fin: 0, u: 12 } }, tenues: { chaine: 2 } });
  [E.merge(A, B), E.merge(B, A)].forEach(m => { assert.equal(m.fini.a, -2000, 'le choix le plus récent'); assert.equal(m.vus.v1.t, 80); assert.equal(m.vus.v2.fin, 9, 'vue un jour = vue'); assert.deepEqual(Object.keys(m.tenues).sort(), ['casque', 'chaine']); });
});
test('rang : la maîtrise réelle, et GOAT seulement si chaque matière est à 80 %', () => {
  const ctx = five(), su = s => ctx.items.filter(i => i.s === s).forEach(i => { ctx.P.cards[i.id] = { s: 400, d: 3, n: 6, g: 3, f: T0 - 9, last: T0, due: T0 + 90 }; });
  assert.equal(E.rang(ctx).nom, 'Chevreau'); ['a', 'b', 'c', 'd'].forEach(su); assert.notEqual(E.rang(ctx).nom, 'GOAT', 'une matière à zéro : pas de GOAT'); su('e'); assert.equal(E.rang(ctx).nom, 'GOAT'); assert.equal(E.rang(ctx).next, null);
});
test("arène : trèfles, écoute et quêtes s'additionnent entre appareils", () => {
  const P = E.blankP(), k = E.keyOf(T0); P.ddev = { x: { [k]: { q: 1, s: {}, tr: 5, md: 60, jx: { capra: 1 }, qs: { b: 1 } } }, y: { [k]: { q: 2, s: {}, tr: 7, jx: { capra: 2, beton: 1 } }, '2026-01-01': { tr: 3 } } };
  const j = E.jourArene(P, T0); assert.equal(j.tr, 12); assert.equal(j.md, 60); assert.deepEqual(j.jx, { capra: 3, beton: 1 }); assert.ok(j.qs.b); assert.equal(E.trefles(P), 15);
});
test('question courte des jeux et format « cours »', () => {
  const it = E.normItem({ id: 'x.1', matiere: 'x', question: 'Q ?', reponse: 'R', leurres: ['a', 'b', 'c'], mini: { q: 'q ?', a: 'r', l: ['s', 't'] } }); assert.deepEqual(it.j, { q: 'q ?', a: 'r', l: ['s', 't'] });
  assert.ok(E.FORMATS.includes('cours')); assert.deepEqual(E.PROD_QUOTA.cours, { conditions: 4 });
});
test('conditions : « requis » limite le nombre d\'idées attendues', () => {
  const x = { id: 'x.c1', type: 'conditions', matiere: 'x', question: 'Présentez trois positions.', conditions: ['un', 'deux', 'trois', 'quatre'].map(l => ({ libelle: l, mots_cles: [[l]] })) };
  assert.equal(E.normItem(Object.assign({ requis: 3 }, x)).req, 3); assert.equal(E.normItem(x).req, undefined); assert.equal(E.normItem(Object.assign({ requis: 9 }, x)).req, undefined);
});
