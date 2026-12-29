/* Tests des numéros d'articles (articles.js). Contenu inventé : les règles n'ont aucune valeur juridique. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');
const V = require('../articles.js');

const nums = t => V.refs(t).map(r => r.nums.join('+')).join(' ; ');
const N = (q, a, l, x) => E.normItem(Object.assign({ id: 'x.1', type: 'notion', matiere: 'x', titre: 'Titre', question: q, reponse: a, leurres: l || ['Un', 'Deux', 'Trois'] }, x || {}), 'p');

test('références : les façons de citer un article', () => {
  for (const [t, n] of [['Art. 12 CPC', '12'], ['art. L. 1111-1 C. trav.', 'L. 1111-1'], ['C. civ., art. 12', '12'], ['Articles 4 et 5 du Code de procédure civile', '4+5'], ['CPC, art. 90 s.', '90'], ['art. 91-1 al. 2 CPC', '91-1'], ['R. 211-3-24 COJ', 'R. 211-3-24'],
    ['art. 12-1 al. 2 et 13 C. civ.', '12-1+13'], ['12 CPC', '12'], ["l'article 6 § 1 de la Convention européenne", '6'], ['art. 13 (ancien 11) C. civ.', '13'], ['art. L.113-2, 2° C. assur.', 'L. 113-2'], ['article 1er du Code civil', '1'], ['art. 12 CPC et 13 C. civ.', '12 ; 13']]) assert.equal(nums(t), n, t);
});
test('références : ce qui n’en est pas une', () => {
  for (const t of ['Soc. 12 janv. 2012, n° 10-11.111', 'loi n° 85-677 du 5 juillet 1985', '15 jours', 'en 1804, le Code civil', 'le départ 5', 'la part 3', "l'article défini", 'D. 2010, p. 123', 'livre 3, titre du louage, § 3', 'I. A. 3', '20 % en 2 ans']) assert.equal(nums(t), '', t);
  assert.equal(nums('Civ. 1re, 3 mars 2010 ; art. 12 C. civ.'), '12', "l'année d'un arrêt n'est pas un article");
  assert.equal(nums('art. 12 et 3 mois plus tard'), '12', 'un délai après « et » reste un délai');
});

test('texte propre : seules les références partent', () => {
  for (const [a, b] of [['Règle (art. 12 CPC)', 'Règle'], ['Art. 12 CPC : règle fictive', 'Règle fictive'], ['Règle, art. L. 1111-1 C. trav.', 'Règle'], ['Règle (art. 12 C. civ., depuis 2021).', 'Règle (depuis 2021).'], ['Arrêt (Civ. 1re, 3 mars 2010 ; art. 12 C. civ.)', 'Arrêt (Civ. 1re, 3 mars 2010)'],
    ['<li>Cause (<b>art. L. 1111-1</b>)</li>', '<li>Cause</li>'], ["Selon l'article 12 du CPC, la règle est fictive.", "Selon l'article 12 du CPC, la règle est fictive."], ['Art. 12 CPC', 'Art. 12 CPC'], ['Aucun numéro (3 mois)', 'Aucun numéro (3 mois)']]) assert.equal(V.propre(a), b);
});

test('question sur un numéro : mise de côté ; question sur la règle : gardée', () => {
  const l = ["L'article 13 du CPC", "L'article 14 du CPC", "L'article 15 du CPC"];
  assert.equal(V.nettoie(N('Quel article pose la règle fictive ?', "L'article 12 du CPC", l)), null);
  assert.equal(V.nettoie(N('Quel est le numéro de cet article ?', '12', ['13', '14', '15'])), null);
  assert.equal(V.nettoie(N('Quel texte ?', 'Règle fictive, art. 12', ['Règle fictive, art. 13', 'Règle fictive, art. 14', 'Règle fictive, art. 15'])), null, 'seul le numéro distingue les réponses');
  assert.ok(V.nettoie(N("Que prévoit l'article 12 ?", 'La règle fictive')), "l'article est donné, la règle est demandée");
  assert.ok(V.nettoie(N('Est-ce possible ?', "Oui, selon l'article 12 du CPC")));
  assert.ok(V.nettoie(N("Combien d'articles compte ce texte ?", '12', ['13', '14', '15'])));
  const x = N('Rien à voir ?', 'Une réponse'); assert.equal(V.nettoie(x), x, 'un élément sans article ne change pas');
});

test('correction : le numéro n’est plus exigé, les autres nombres le restent', () => {
  const a = N('Q ?', 'Une cause fictive', null, { source: 'Art. L. 1111-1 C. trav.', mots_cles: [['cause'], ['1111-1', '1111'], ['article 1111-1', 'motif']] }), c = V.nettoie(a);
  assert.deepEqual(c.kw, [['cause'], ['motif', 'article 1111-1']]); assert.deepEqual(a.kw.length, 3, "l'original n'est pas modifié");
  assert.equal(E.kwGrade('une cause, donc un motif', c.kw).g, 3);
  const d = V.nettoie(N('Délai ?', '15 jours', null, { source: 'Art. 15 CPC', mots_cles: [['15'], ['jours']] })); assert.deepEqual(d.kw, [['15'], ['jours']], 'un délai de 15 jours reste demandé même si la source est l’article 15');
  const p = V.nettoie(N('Q ?', 'Oui, la règle joue', null, { source: 'Art. 12 CPC', mots_cles: ['+', ['12']] })); assert.deepEqual(p.kw, ['+'], 'la réponse par oui ou non reste corrigée');
});

test('phrase à trou, vrai ou faux et leurres', () => {
  const s = { source: 'Art. 12 CPC' }, t = (phrase, reponses) => V.nettoie(N('Q ?', 'La règle', null, Object.assign({ trou: { phrase, reponses } }, s))).tr, v = (enonce, vrai) => V.nettoie(N('Q ?', 'La règle', null, Object.assign({ vf: { enonce, vrai } }, s))).vf;
  assert.equal(t("L'article ___ du CPC pose la règle.", ['12']), undefined); assert.ok(t("L'article 12 du CPC pose la ___.", ['règle']));
  assert.equal(v("La règle est posée par l'article 12 du CPC.", true), undefined); assert.equal(v("L'article 13 du CPC pose la règle.", false), undefined, 'faux par son numéro');
  assert.ok(v("Selon l'article 12 du CPC, la règle ne joue pas.", false)); assert.ok(v("Selon l'article 12 du CPC, la règle joue.", true));
  assert.deepEqual(V.nettoie(N('Q ?', 'Règle fictive (art. 12)', ['Règle fictive (art. 13)', 'Autre règle', 'Encore une'])).l, ['Autre règle', 'Encore une'], 'un leurre qui ne différait que par son numéro part');
});

test('conditions, cas pratique, plan, définition et grille', () => {
  const it = (type, x) => V.nettoie(E.normItem(Object.assign({ id: 'x.2', type, matiere: 'x' }, x), 'p'));
  const c = it('conditions', { question: 'Conditions (art. 12 CPC) ?', conditions: [{ libelle: 'Condition alpha (art. 12)', mots_cles: [['alpha'], ['12']] }, { libelle: 'Texte : art. 12 CPC', mots_cles: [['12']] }] });
  assert.equal(c.q, 'Conditions ?'); assert.deepEqual(c.conds, [{ t: 'Condition alpha', kw: [['alpha']] }]);
  assert.equal(it('conditions', { question: 'Texte ?', conditions: [{ libelle: 'Art. 12 CPC', mots_cles: [['12']] }] }), null);
  const s = it('squelette', { faits: 'F', question: 'Q', champs: { probleme: { attendu: 'P ?', mots_cles: [['p']] }, regle: { attendu: 'Art. 12 CPC : la règle.', mots_cles: [['12'], ['regle']] }, conditions: { attendu: 'Art. 13 CPC', mots_cles: [['13']] } } });
  assert.deepEqual(s.fields[1].kw, [['regle']]); assert.equal(s.fields[2].libre, true);
  assert.deepEqual(it('plan', { sujet: 'S', reference: { problematique: 'P ?', I: 'I', II: 'II' }, notions: [{ libelle: 'Notion (art. 12)', mots_cles: [['notion', '12']] }, { libelle: 'Art. 13 CPC', mots_cles: [['13']] }] }).notions, [{ t: 'Notion', kw: [['notion', '12']] }]);
  assert.deepEqual(it('definition', { terme: 'Objet (art. 12)', morceaux: ['Chose', 'inventée'], mots_cles: [['chose'], ['12']] }).kw, [['chose']]);
  assert.deepEqual(it('examen', { titre: 'E', sujet: 'S, art. 12 CPC', grille: ["J'ai cité les articles exacts", "J'ai posé le problème", "J'ai donné la règle (art. 12) et sa limite", "J'ai conclu"] }).grille, ["J'ai posé le problème", "J'ai donné la règle et sa limite", "J'ai conclu"]);
});

/* ---------- Matière où les numéros comptent ---------- */
const cours = [['Art. 12 CPC', 'alpha'], ['article 12 du Code de procédure civile', 'alpha bis'], ['Art. 15 CPC', 'beta'], ['Art. 90 CPC', 'gamma'], ['C. pr. civ., art. 91', 'delta'], ['Art. R. 211-3 COJ', 'epsilon'], ['Civ. 2e, 12 juin 2014', 'arrêt'], ['Art. 95 CPC', "selon l'article 95"]]
  .map(([source, m], i) => N(`Que dit la règle ${m} ?`, `La règle ${m}`, null, { id: 'x.' + i, titre: 'Titre ' + m, source }));
test('fiches : une par article, sans donner le numéro dans la question', () => {
  const f = V.fiches(cours, 'x', 0);
  assert.deepEqual(f.map(x => x.a), ['Art. 12 CPC', 'Art. 15 CPC', 'Art. 90 CPC', 'Art. 91 CPC', 'Art. R. 211-3 COJ'], 'même article écrit de deux façons = une fiche ; la question qui cite son article est écartée');
  f.forEach(x => { assert.equal(x.l.length, 3); assert.ok(!x.l.includes(x.a)); assert.equal(new Set(x.l).size, 3); assert.equal(V.refs(x.q).length, 0, x.q); assert.ok(x.id.startsWith('art.x.')); });
  assert.equal(f[0].notions.length, 2); assert.notEqual(V.fiches(cours, 'x', 1)[0].q, f[0].q, 'la règle montrée change d’un jour à l’autre');
  assert.deepEqual(V.fiches(cours.slice(0, 3), 'x', 0), [], 'moins de quatre articles : pas d’entraînement');
  assert.ok(['211-3', 'R211-3', 'art. R. 211-3', 'article 211-3 COJ'].every(t => V.juste(t, f[4])) && !V.juste('211-4', f[4]) && !V.juste('', f[4]));
});
test('fiches : seulement un vrai fondement, et une seule réponse juste', () => {
  const base = [12, 15, 90, 91].map((n, i) => N(`Règle ${i} ?`, `Contenu ${i}`, null, { id: 'z.' + i, source: `Art. ${n} CPC` })), plus = x => V.fiches(base.concat(N('Règle neuve ?', 'Contenu neuf', null, Object.assign({ id: 'z.neuf' }, x))), 'x', 0), neuve = x => (plus(x).find(f => f.de === 'z.neuf') || {}).a;
  assert.equal(neuve({ source: 'Art. 95 CPC' }), 'Art. 95 CPC'); assert.equal(neuve({ source: 'Art. 1er CPC' }), 'Art. 1er CPC');
  assert.equal(neuve({ source: 'Loi du 1er juillet 1901, art. 2' }), undefined, "l'article d'une loi sans son nom ne veut rien dire");
  assert.equal(neuve({ source: 'Art. 95 ; Civ. 2e, 12 juin 2014' }), 'Art. 95', 'un arrêt à côté ne gêne pas');
  assert.equal(neuve({ explication: "La règle joue. L'art. 95 CPC dit autre chose." }), undefined, 'cité en passant'); assert.equal(neuve({ explication: 'Art. 95 CPC : la règle joue.' }), 'Art. 95 CPC');
  const f = plus({ source: 'Art. 95 CPC ; art. 91 CPC', explication: "Avec l'art. 90 CPC." }).find(x => x.de === 'z.neuf'); assert.deepEqual(f.l.slice().sort(), ['Art. 12 CPC', 'Art. 15 CPC'], 'un article que la notion cite aussi ne sert jamais de leurre');
});
test('articles du jour : la règle d’abord, puis son numéro, huit au plus', () => {
  const l = [...Array(14)].map((_, i) => N(`Règle ${i} ?`, `Contenu ${i}`, null, { id: 'y.' + i, source: `Art. ${100 + i} CPC` })), f = V.fiches(l, 'x', 0), P = E.blankP(), t = E.dayOf('2026-12-29'), vu = i => { P.cards['y.' + i] = { n: 1, s: 3, d: 5, last: t - 1, due: t + 2, g: 3 }; };
  assert.deepEqual(V.duJour(f, P, t), [], 'aucune règle vue : aucun numéro'); assert.equal(V.duJour(f, P, t, true).length, 10, 'à la demande : dix, tout de suite');
  [0, 1, 2].forEach(vu); assert.deepEqual(V.duJour(f, P, t).map(x => x.a), ['Art. 100 CPC', 'Art. 101 CPC', 'Art. 102 CPC']);
  l.forEach((_, i) => vu(i)); assert.equal(V.duJour(f, P, t).length, V.PAR.jour);
  V.duJour(f, P, t).slice(0, 5).forEach(x => { P.cards[x.id] = { n: 1, s: 3, d: 5, last: t, due: t + 3, g: 3 }; }); assert.equal(V.duJour(f, P, t).length, 3, 'cinq déjà faits aujourd’hui');
  P.cards[f[12].id] = { n: 2, s: 2, d: 5, last: t - 4, due: t - 1, g: 3 }; assert.equal(V.duJour(f, P, t)[0].id, f[12].id, 'un article à revoir passe avant les nouveaux');
});
test('programme : la série d’articles vient après les rappels et avant les notions nouvelles', () => {
  const t = E.today(), items = [...Array(30)].map((_, i) => ({ id: 'x.' + i, type: 'notion', s: 'x', ch: 'x1', k: i })), P = E.blankP(); P.exams = { x: { date: E.keyOf(t + 12), format: 'cas' } };
  const ctx = { items, subjects: { x: { id: 'x', chapters: [{ id: 'x1' }] } }, P, today: t, pace: 30 }; assert.equal(E.nextActivity(ctx, 15).next.k, 'learn');
  ctx.arts = s => (s === 'x' ? ['art.x.1', 'art.x.2', 'art.x.3', 'art.x.4'] : []); assert.deepEqual(E.nextActivity(ctx, 15).next, { k: 'arts', s: 'x', n: 4, ids: ['art.x.1', 'art.x.2', 'art.x.3', 'art.x.4'] });
  for (let i = 0; i < 12; i++) P.cards['x.' + i] = { n: 1, s: 2, d: 5, last: t - 3, due: t - 1, g: 3 }; assert.equal(E.nextActivity(ctx, 15).next.k, 'review');
});
test('cas pratique : l’article est attendu là où il compte', () => {
  const s = E.normItem({ id: 'x.s', type: 'squelette', matiere: 'x', faits: 'F', question: 'Q', champs: { probleme: { attendu: 'P ?', mots_cles: [['p']] }, regle: { attendu: 'Art. 12 CPC : la règle.', mots_cles: [['regle']] } } }, 'p'), x = V.exige(s), f = x.fields.find(y => y.k === 'regle');
  assert.equal(E.kwGrade('la règle', f.kw).g, 2); assert.equal(E.kwGrade('article 12 : la règle', f.kw).g, 3); assert.equal(V.exige(x), x, 'déjà demandé : rien à ajouter'); assert.equal(s.fields.find(y => y.k === 'regle').kw.length, 1);
  assert.equal(V.cite("selon l'article 12", 'Art. 12 CPC'), true); assert.equal(V.cite('la règle', 'Art. 12 CPC'), false); assert.equal(V.cite('la règle', 'Civ. 2e, 12 juin 2014'), null);
});
test('exercices de méthode : la source exigée dépend de la matière', () => {
  const J = require('../journee.js'), ok = (r, art) => J.CHECKS.source({ r }, { f: 'r', art }).ok;
  assert.ok(!ok('La règle vient des Institutes', '') && ok('La règle vient des Institutes', 'non') && ok('Selon Domat, la règle vaut', 'non') && !ok('La règle vaut pour tous', 'non'));
  assert.ok(ok("Selon l'article 12 du CPC", 'oui') && !ok('Selon la Cour de cassation, 3 mars 2010', 'oui') && ok('Civ. 3 mars 2010', ''));
});
