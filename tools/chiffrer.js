#!/usr/bin/env node
/* Chiffre ou relit le contenu d'un compte (data.enc, bixente.enc), et chiffre les vidéos et podcasts. Le code n'est jamais écrit dans le dépôt.
   RV_CODE=… node tools/chiffrer.js contenu.json bixente.enc         chiffrer
   RV_CODE=… node tools/chiffrer.js --lire bixente.enc contenu.json  relire
   RV_CLE=…  node tools/chiffrer.js --media fichier.mp4 bx/xxxx.bin  chiffrer un média (clé AES-256 en base64, rangée dans contenu.media.cle)
   Même format que l'appli : clé tirée du code par PBKDF2-SHA-256, puis AES-GCM. Un média = 12 octets de vecteur, puis les données chiffrées. */
'use strict';
const fs = require('fs');
const { webcrypto: crypto } = require('crypto');
const b64 = u => Buffer.from(u).toString('base64'), oct = t => new Uint8Array(Buffer.from(t, 'base64'));
async function cle(code, sel, it, usage) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sel, iterations: it, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, [usage]);
}
async function chiffrer(contenu, code, it) {
  const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), pt = new TextEncoder().encode(JSON.stringify(contenu)); it = it || 250000;
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cle(code, sel, it, 'encrypt'), pt));
  return { v: 2, it, s: b64(sel), i: b64(iv), c: b64(ct), h: Buffer.from(await crypto.subtle.digest('SHA-256', pt)).toString('hex').slice(0, 16) };
}
async function lire(enc, code) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: oct(enc.i) }, await cle(code, oct(enc.s), enc.it, 'decrypt'), oct(enc.c)))); }
async function chiffrerMedia(buf, cle64) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), k = await crypto.subtle.importKey('raw', oct(cle64), 'AES-GCM', false, ['encrypt']);
  return Buffer.concat([Buffer.from(iv), Buffer.from(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, buf))]);
}
module.exports = { chiffrer, lire, chiffrerMedia };
if (require.main === module) (async () => {
  const a = process.argv.slice(2), code = process.env.RV_CODE;
  if (a[0] === '--media') { if (!process.env.RV_CLE) throw new Error('RV_CLE manquant'); return fs.writeFileSync(a[2], await chiffrerMedia(fs.readFileSync(a[1]), process.env.RV_CLE)); }
  if (!code || a.length < 2) { console.error('Usage : RV_CODE=… node tools/chiffrer.js [--lire] entrée sortie'); process.exit(2); }
  if (a[0] === '--lire') return fs.writeFileSync(a[2], JSON.stringify(await lire(JSON.parse(fs.readFileSync(a[1], 'utf8')), code), null, 1));
  fs.writeFileSync(a[1], JSON.stringify(await chiffrer(JSON.parse(fs.readFileSync(a[0], 'utf8')), code)));
})().catch(e => { console.error(e.message); process.exit(1); });
