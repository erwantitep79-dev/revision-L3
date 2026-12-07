#!/usr/bin/env node
/* Vérifie un ou plusieurs packs avant de les importer dans l'appli, avec exactement les mêmes règles que l'appli.
   Usage : node tools/check-pack.js pack.json [autre.json …] [--strict]
   Code de sortie : 1 s'il y a une erreur (ou un avertissement avec --strict), 0 sinon. */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));

const args = process.argv.slice(2), strict = args.includes('--strict'), files = args.filter(a => a !== '--strict');
if (!files.length) { console.error('Usage : node tools/check-pack.js pack.json [autre.json …] [--strict]'); process.exit(2); }

let bad = 0;
for (const f of files) {
  let txt, pk;
  try { txt = fs.readFileSync(f, 'utf8'); } catch (e) { console.error(`✗ ${f} : lecture impossible (${e.code || e.message})`); bad++; continue; }
  try { pk = JSON.parse(txt.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch (e) { console.error(`✗ ${f} : JSON invalide (${e.message})`); bad++; continue; }
  const r = E.checkPack(pk), byT = {};
  r.items.forEach(i => { byT[i.type] = (byT[i.type] || 0) + 1; });
  console.log(`\n${r.ok ? '✓' : '✗'} ${f} — « ${r.pack.titre} » (id ${r.pack.id || '?'}, version ${r.pack.version})`);
  r.subjects.forEach(s => console.log(`  matière ${s.id} « ${s.nom} » : ${s.chapters.length} chapitre(s)${s.examen && s.examen.date ? ', examen le ' + s.examen.date : ''}`));
  console.log('  ' + (Object.keys(byT).map(k => `${byT[k]} ${k}`).join(' · ') || 'aucun élément'));
  if (r.errors.length) { console.log(`  ${r.errors.length} erreur(s) — l'appli refusera l'import :`); r.errors.forEach(e => console.log('    - ' + e)); }
  if (r.warnings.length) { console.log(`  ${r.warnings.length} avertissement(s) :`); r.warnings.forEach(w => console.log('    - ' + w)); }
  if (!r.ok || (strict && r.warnings.length)) bad++;
}
process.exit(bad ? 1 : 0);
