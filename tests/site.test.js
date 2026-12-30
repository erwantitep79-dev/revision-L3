/* Cohérence du site publié : ce qui casserait l'appli hors ligne ou au chargement */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('les scripts du navigateur se compilent', () => {
  for (const f of ['engine.js', 'app.js', 'sw.js', 'bix.js', 'jeux.js', 'cpc.js', 'articles.js', 'defs.js', 'calcul.js', 'arene.js']) assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), f);
});

test('le service worker met en cache des fichiers qui existent', () => {
  const sw = read('sw.js'), m = sw.match(/const FILES = (\[[^\]]*\])/);
  assert.ok(m, 'liste FILES introuvable');
  const files = JSON.parse(m[1].replace(/'/g, '"'));
  files.filter(f => f !== './').forEach(f => assert.ok(fs.existsSync(path.join(ROOT, f)), `${f} manque`));
  assert.match(sw, /const V = 'rv-[^']+'/);
});

test('index.html charge des fichiers qui existent', () => {
  const html = read('index.html');
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(x => x[1]);
  assert.ok(refs.includes('engine.js') && refs.includes('app.js'));
  refs.forEach(f => assert.ok(fs.existsSync(path.join(ROOT, f)), `${f} manque`));
});

test("tout ce que charge la page est mis en cache (sinon l'appli casse hors ligne)", () => {
  const files = JSON.parse(read('sw.js').match(/const FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  const refs = [...read('index.html').matchAll(/(?:src|href)="([^"#:]+)"/g)].map(x => x[1]);
  const icons = JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src);
  const police = [...read('arene.css').matchAll(/url\(([^)]+)\)/g)].map(x => x[1]);
  refs.concat(icons, police, ['data.enc', 'bixente.enc']).forEach(f => assert.ok(files.includes(f), `${f} absent de FILES dans sw.js`));
});

test('manifest et contenu chiffré lisibles', () => {
  const mf = JSON.parse(read('manifest.webmanifest'));
  assert.equal(mf.start_url, './');
  mf.icons.forEach(i => assert.ok(fs.existsSync(path.join(ROOT, i.src)), i.src));
  for (const f of ['data.enc', 'bixente.enc']) { const enc = JSON.parse(read(f)); ['v', 'it', 's', 'i', 'c', 'h'].forEach(k => assert.ok(k in enc, `${f} : champ ${k}`)); assert.ok(enc.it >= 250000, `${f} : clé trop facile à deviner`); }
});
