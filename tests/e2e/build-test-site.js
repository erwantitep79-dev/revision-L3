#!/usr/bin/env node
/* Construit une copie du site avec un contenu intégré FICTIF, chiffré avec le code « test » : de quoi essayer l'appli
   dans un navigateur sans le vrai data.enc ni son code. Usage : node tests/e2e/build-test-site.js <dossier>
   Le contenu est volontairement sans valeur juridique (« Notion de test n° 1 »…). */
'use strict';
const fs = require('fs');
const path = require('path');
const { webcrypto: crypto } = require('crypto');
const { chiffrer, chiffrerMedia } = require('../../tools/chiffrer.js');

const ROOT = path.join(__dirname, '..', '..');
const OUT = process.argv[2];
if (!OUT) { console.error('Usage : node tests/e2e/build-test-site.js <dossier>'); process.exit(2); }
const CODE = 'test', CODE_B = 'chevre';

const day = n => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
const notions = [...Array(12)].map((_, i) => ({
  id: `tst.n${String(i + 1).padStart(3, '0')}`, type: 'notion', matiere: 'tst', chapitre: i < 8 ? 'tst1' : 'tst2',
  titre: `Notion de test ${i + 1}`, question: `Question de test n° ${i + 1} : quelle est la réponse ${i + 1} ?`,
  reponse: `Réponse exacte numéro ${i + 1}`, leurres: [`Réponse fausse alpha ${i + 1}`, `Réponse fausse bêta ${i + 1}`, `Réponse fausse gamma ${i + 1}`],
  explication: `Explication de test ${i + 1}.`, source: 'Source fictive',
  vf: { enonce: `Énoncé vrai de test ${i + 1}.`, vrai: true }, trou: { phrase: `La réponse est le mot ___ ${i + 1}.`, reponses: ['exact'] },
  mots_cles: [['notion'], ['test' + (i + 1)]]
}));
const pack = {
  format: 'revision-pack-1', id: 'l3-test', titre: 'Contenu de test', version: 1,
  matieres: [{ id: 'tst', nom: 'Matière de test', court: 'Test', ordre: 1,
    chapitres: [{ id: 'tst1', code: 'T1', titre: 'Premier chapitre', noyau: '<ul><li>Noyau <b>de test</b>.</li></ul>', pieges: '<ul><li>Piège de test.</li></ul>' }, { id: 'tst2', code: 'T2', titre: 'Second chapitre' }],
    examen: { date: day(5), format: 'cas', duree: 180, label: 'Examen de test · cas pratique 3 h' } }],
  items: notions.concat([
    { id: 'tst.d1#0', type: 'classement', matiere: 'tst', serie: 'Série de test', consigne: 'Range.', categories: ['Catégorie A', 'Catégorie B'], enonce: 'Situation A.', bonne: 0, explication: 'Parce que A.' },
    { id: 'tst.c01', type: 'conditions', matiere: 'tst', chapitre: 'tst1', question: 'Donne les conditions de la règle de test.', conditions: [{ libelle: 'Condition alpha', mots_cles: [['alpha']] }, { libelle: 'Condition beta', mots_cles: [['beta']] }], explication: 'Sans exception, exprès.' },
    { id: 'tst.sq01', type: 'squelette', matiere: 'tst', chapitre: 'tst1', minutes: 5, faits: 'Faits de test.', question: 'Question de test ?', champs: { probleme: { attendu: 'Le problème de test ?', mots_cles: [['probleme']] }, regle: { attendu: 'La règle de test.', mots_cles: [['regle']] } }, explication: 'Corrigé de test.' },
    { id: 'tst.pl01', type: 'plan', matiere: 'tst', chapitre: 'tst1', minutes: 12, sujet: 'Sujet de test', reference: { problematique: 'Problématique de test ?', I: 'Partie un', IA: 'A', IB: 'B', II: 'Partie deux', IIA: 'A', IIB: 'B' }, notions: [{ libelle: 'Notion attendue', mots_cles: [['attendu']] }], pieges: ['Piège de plan.'] },
    { id: 'tst.ex1', type: 'examen', matiere: 'tst', titre: 'Examen blanc de test', format: 'cas', duree: 180, sujet: 'Sujet de l\'examen blanc de test.', etapes: [{ libelle: 'Lire', minutes: 20 }, { libelle: 'Rédiger', minutes: 160 }], grille: ['Point de contrôle 1', 'Point de contrôle 2'], corrige: '<p>Corrigé de test.</p>' }
  ])
};
const qcm = [...Array(24)].map((_, i) => ({
  id: `qx.n${String(i + 1).padStart(3, '0')}`, type: 'notion', matiere: 'qx', chapitre: i < 12 ? 'qx1' : 'qx2',
  titre: `QCM de test ${i + 1}`, question: `QCM de test n° ${i + 1} : quelle proposition est juste ?`,
  reponse: `Proposition juste numéro ${i + 1}`, leurres: [`Proposition fausse un ${i + 1}`, `Proposition fausse deux ${i + 1}`, `Proposition fausse trois ${i + 1}`],
  explication: `Explication du QCM ${i + 1}.`
}));
const assur = [...Array(6)].map((_, i) => ({
  id: `as.n${String(i + 1).padStart(3, '0')}`, type: 'notion', matiere: 'as', chapitre: 'as1', titre: `Assurance ${i + 1}`,
  question: `Question d'assurance n° ${i + 1} ?`, reponse: `Réponse d'assurance ${i + 1}`, leurres: [`Leurre a ${i + 1}`, `Leurre b ${i + 1}`, `Leurre c ${i + 1}`], explication: 'Explication fictive.'
}));
const pack2 = {
  format: 'revision-pack-1', id: 'l3-test-mineures', titre: 'Mineures de test', version: 1,
  matieres: [
    { id: 'qx', nom: 'Matière en QCM', court: 'QCM', ordre: 2, chapitres: [{ id: 'qx1', code: 'Q1', titre: 'Premier thème' }, { id: 'qx2', code: 'Q2', titre: 'Second thème' }], examen: { date: day(12), format: 'qcm', duree: 90, label: 'Examen de test · QCM' } },
    { id: 'as', nom: 'Droit des assurances', court: 'Assurances', ordre: 3, chapitres: [{ id: 'as1', code: 'A1', titre: 'Le contrat d\'assurance' }], examen: { date: day(20), format: 'cas', duree: 60, label: 'UE4 · assurances' } }
  ],
  items: qcm.concat(assur, [{ id: 'as.ex1', type: 'examen', matiere: 'as', titre: 'Examen blanc d\'assurances', format: 'cas', duree: 60, sujet: 'Sujet fictif d\'assurances.', etapes: [{ libelle: 'Rédiger', minutes: 60 }], grille: ['Contrôle assurances'], corrige: '<p>Corrigé fictif.</p>' }])
};
/* Contrats spéciaux et sociétés : finis pour Platini, donc hors programme mais ouverts à la main */
const finies = ['cs', 'soc'].map((s, k) => ({ id: s, nom: k ? 'Droit des sociétés' : 'Contrats spéciaux', court: k ? 'Sociétés' : 'Contrats spé.', ordre: 4 + k, chapitres: [{ id: s + '1', code: 'C1', titre: 'Chapitre fini' }], examen: { date: day(9), format: 'cas', duree: 180, label: 'Examen fini' } }));
const pack3 = { format: 'revision-pack-1', id: 'l3-test-finies', titre: 'Majeures de test', version: 1, matieres: finies, items: finies.flatMap(m => [...Array(6)].map((_, i) => ({ id: `${m.id}.n${i}`, type: 'notion', matiere: m.id, chapitre: m.id + '1', titre: `Notion ${i}`, question: `Question ${m.id} ${i} ?`, reponse: `Réponse ${m.id} ${i}`, leurres: [`Leurre un ${i}`, `Leurre deux ${i}`, `Leurre trois ${i}`], explication: 'Fictif.' }))) };
const builtin = { packs: [pack, pack2, pack3], seed: { exams: {}, notes: [], sched: [] } };
/* Compte de Bixente : trois matières fictives sans date, avec questions courtes, classements et un « podcast » de deux secondes */
const packB = {
  format: 'revision-pack-1', id: 'bixente-test', titre: 'Cours fictifs de Bixente', version: 1,
  matieres: ['ba', 'bb', 'bc'].map((s, k) => ({ id: s, nom: `Matière B${k + 1}`, court: `B${k + 1}`, ordre: k + 1, chapitres: [{ id: s + '1', code: 'Ch. 1', titre: 'Chapitre fictif', noyau: '<p>Noyau fictif.</p>' }], examen: { format: 'cours', label: 'Partiel' } })),
  items: ['ba', 'bb', 'bc'].flatMap(s => [...[...Array(14)].map((_, i) => ({ id: `${s}.${i}`, type: 'notion', matiere: s, chapitre: s + '1', titre: `Notion ${s} ${i}`, question: `Question longue ${s} ${i} ?`, reponse: `Bonne réponse ${s} ${i}`, leurres: [`Leurre a ${i}`, `Leurre b ${i}`, `Leurre c ${i}`], explication: `Parce que ${i}.`, vf: { enonce: `Énoncé vrai ${s} ${i}.`, vrai: true }, mini: { q: `Question courte ${s} ${i} ?`, a: `Juste ${i}`, l: [`Faux ${i}`, `Non ${i}`] } })),
    ...[...Array(8)].map((_, i) => ({ id: `${s}.s1#${i}`, type: 'classement', matiere: s, chapitre: s + '1', serie: `Série ${s}`, consigne: 'Range.', categories: ['Porte A', 'Porte B'], enonce: `Carte ${s} ${i}.`, bonne: i % 2, explication: `Porte ${i % 2 ? 'B' : 'A'}.` })),
    { id: `${s}.c1`, type: 'conditions', matiere: s, chapitre: s + '1', question: 'Donne les deux idées.', conditions: [{ libelle: 'Idée alpha', mots_cles: [['alpha']] }, { libelle: 'Idée beta', mots_cles: [['beta']] }], exception: { libelle: 'Limite', mots_cles: [['limite']] }, explication: 'Fictif.' }])
};
/* B1 : huit définitions et un calcul fictifs, pour le contrôle de fin de matière et l'atelier de calcul */
['rouge', 'bleue', 'verte', 'jaune', 'noire', 'blanche', 'grise', 'rose'].forEach((c, i) => packB.items.push({ id: `ba.d.${c}`, type: 'definition', matiere: 'ba', chapitre: 'ba1', terme: `Boîte ${c}`, morceaux: ['Objet inventé', `~de couleur ${c}`, `~pesant ${i + 11} kilos`, `rangé au ${['sous-sol', 'grenier', 'garage', 'jardin', 'salon', 'bureau', 'couloir', 'placard'][i]}`], mots_cles: [['invente'], [c], [String(i + 11)], [['sous-sol', 'grenier', 'garage', 'jardin', 'salon', 'bureau', 'couloir', 'placard'][i]]], note: 'Fictif.' }));
packB.items.push({ id: 'ba.k.1', type: 'calcul', matiere: 'ba', chapitre: 'ba1', titre: 'Calcul fictif', variables: { a: { min: 11, max: 19, pas: 1 }, b: [7] }, calculs: [['p', 'a*b'], ['m', 'arrondi(p/3;2)']], enonce: 'On prend {a} caisses de {b} boîtes.', questions: [{ question: 'Combien de boîtes ?', reponse: 'p', unite: 'boîtes', decimales: 0, corrige: '{a} × {b} = {p}.', aide: 'Multiplie.', pieges: [['a+b', 'Tu as additionné au lieu de multiplier.']] }, { question: 'Et par personne, à trois ?', reponse: 'm', unite: '€', corrige: '{p} ÷ 3 = {m:2}.' }], methode: 'Multiplier, puis diviser.' });
function bip(sec) { const n = 8000 * sec, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 3) * 2000), 44 + i * 2); return b; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(path.join(OUT, 'polices'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'bx'), { recursive: true });
  for (const f of ['index.html', 'app.css', 'arene.css', 'engine.js', 'journee.js', 'journee-ui.js', 'bix.js', 'jeux.js', 'cpc.js', 'articles.js', 'defs.js', 'calcul.js', 'arene.js', 'polices/unbounded.woff2', 'app.js', 'sw.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-bix-180.png', 'icon-bix-512.png', 'FORMAT_PACK.md']) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
  fs.writeFileSync(path.join(OUT, 'data.enc'), JSON.stringify(await chiffrer(builtin, CODE, 1000)));
  const cle = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64'), son = await chiffrerMedia(bip(2), cle);
  fs.writeFileSync(path.join(OUT, 'bx', 'test.bin'), son);
  const items = [{ id: 'p1', k: 'p', s: 'ba', ch: 'ba1', t: 'Podcast fictif', d: 'Deux secondes de bip.', sec: 2, f: 'bx/test.bin', o: son.length, mime: 'audio/wav', qui: ['Nina', 'Théo'], tx: [[0, 1, 'Bonjour.'], [1, 2, 'Au revoir.']] },
    { id: 'd1', k: 'p', g: 'def', s: 'ba', ch: '', t: 'Dictée fictive', d: 'Deux secondes de bip.', sec: 2, f: 'bx/test.bin', o: son.length, mime: 'audio/wav', qui: ['Nina', 'Théo'], tx: [[0, 1, 'Une définition.']] },
    { id: 'vdef', k: 'v', g: 'def', s: 'bb', ch: '', t: 'Vidéo fictive', sec: 2, f: 'bx/test.bin', o: son.length, mime: 'audio/wav' }];
  fs.writeFileSync(path.join(OUT, 'bixente.enc'), JSON.stringify(await chiffrer({ packs: [packB], seed: {}, media: { cle, items } }, CODE_B, 1000)));
  console.log(`Site de test prêt dans ${OUT} (code « ${CODE} »).`);
})();
