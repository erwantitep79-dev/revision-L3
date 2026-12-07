#!/usr/bin/env node
/* Construit une copie du site avec un contenu intégré FICTIF, chiffré avec le code « test » : de quoi essayer l'appli
   dans un navigateur sans le vrai data.enc ni son code. Usage : node tests/e2e/build-test-site.js <dossier>
   Le contenu est volontairement sans valeur juridique (« Notion de test n° 1 »…). */
'use strict';
const fs = require('fs');
const path = require('path');
const { webcrypto: crypto } = require('crypto');

const ROOT = path.join(__dirname, '..', '..');
const OUT = process.argv[2];
if (!OUT) { console.error('Usage : node tests/e2e/build-test-site.js <dossier>'); process.exit(2); }
const CODE = 'test';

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
const builtin = { packs: [pack], seed: { exams: {}, notes: [], sched: [] } };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['index.html', 'app.css', 'engine.js', 'app.js', 'sw.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'FORMAT_PACK.md']) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 1000;
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(CODE), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const pt = new TextEncoder().encode(JSON.stringify(builtin));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pt));
  const b64 = u => Buffer.from(u).toString('base64');
  const h = Buffer.from(await crypto.subtle.digest('SHA-256', pt)).toString('hex').slice(0, 16);
  fs.writeFileSync(path.join(OUT, 'data.enc'), JSON.stringify({ v: 2, it, s: b64(salt), i: b64(iv), c: b64(ct), h }));
  console.log(`Site de test prêt dans ${OUT} (code « ${CODE} »).`);
})();
