/* Outil de vérification des packs en ligne de commande */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CLI = path.join(__dirname, '..', 'tools', 'check-pack.js');
const run = (...a) => spawnSync(process.execPath, [CLI, ...a], { encoding: 'utf8' });

test('check-pack : le pack d\'exemple est valide', () => {
  const r = run(path.join(__dirname, 'fixtures', 'pack-exemple.json'));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /1 notion · 1 conditions/);
});

test('check-pack : erreurs et JSON invalide font échouer', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-'));
  const bad = path.join(dir, 'bad.json'), broken = path.join(dir, 'broken.json'), fenced = path.join(dir, 'fenced.json');
  fs.writeFileSync(bad, JSON.stringify({ format: 'x' }));
  fs.writeFileSync(broken, '{ "format": ');
  fs.writeFileSync(fenced, '```json\n' + fs.readFileSync(path.join(__dirname, 'fixtures', 'pack-exemple.json'), 'utf8') + '\n```');
  assert.equal(run(bad).status, 1);
  assert.match(run(broken).stderr, /JSON invalide/);
  assert.equal(run(fenced).status, 0, 'un pack collé avec ses balises ``` est accepté, comme dans l\'appli');
  assert.equal(run().status, 2);
});
