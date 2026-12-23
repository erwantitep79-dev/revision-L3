/* Révisions — Bix le bouc : mascotte de l'arène, dessinée en vecteurs (jeux, écran d'accueil de l'arène, vidéos). Dessin original. */
(function (root) {
'use strict';
const BIX = {};
const TAU = Math.PI * 2;
/* Tenues à débloquer avec les trèfles gagnés par les bonnes réponses */
BIX.TENUES = [
  { id: '', nom: 'Bix', prix: 0 },
  { id: 'lunettes', nom: 'Lunettes roses', prix: 60 },
  { id: 'casque', nom: 'Casque audio', prix: 150 },
  { id: 'chaine', nom: 'Chaîne GOAT', prix: 300 },
  { id: 'nuit', nom: 'Bix de nuit', prix: 600 },
  { id: 'couronne', nom: 'Couronne', prix: 1000 }
];
const PAL = { base: { poil: '#fff6fb', ombre: '#f3c9de', corne: '#ff2e93', corne2: '#b3125f', museau: '#ffb3d5', noir: '#17121a', joue: '#ff8fc3' }, nuit: { poil: '#2b2230', ombre: '#1b151f', corne: '#ff5fae', corne2: '#d01f78', museau: '#6b3a55', noir: '#0b080d', joue: '#ff4fa3' } };
const ell = (g, x, y, rx, ry, r) => { g.beginPath(); g.ellipse(x, y, rx, ry, r || 0, 0, TAU); };
/* o : x, y (point des sabots), s (taille : hauteur totale en pixels), sq (écrasement −0,4 à 0,4), rot, m (bouche 0 à 1), cl (yeux fermés 0 à 1),
   hum ('', 'joie', 'aie'), t (secondes, pour le balancement), tenue, sens (1 droite, −1 gauche), ombre */
BIX.draw = function (g, o) {
  const s = (o.s || 100) / 100, sq = o.sq || 0, t = o.t || 0, C = PAL[o.tenue === 'nuit' || o.tenue === 'couronne' && o.nuit ? 'nuit' : 'base'];
  g.save(); g.translate(o.x, o.y);
  if (o.ombre !== false) { g.save(); g.globalAlpha *= 0.35; g.fillStyle = '#000'; ell(g, 0, 2 * s, 27 * s * (1 + sq * 0.5), 6 * s); g.fill(); g.restore(); }
  g.translate(0, -(o.saut || 0));
  g.rotate(o.rot || 0); g.scale(s * (1 + sq * 0.55) * (o.sens || 1), s * (1 - sq * 0.5));
  g.lineJoin = 'round'; g.lineCap = 'round';
  const bal = Math.sin(t * 2.4) * 1.1;
  /* queue */
  g.fillStyle = C.poil; g.save(); g.translate(-19, -27); g.rotate(-0.7 + Math.sin(t * 5) * 0.18); ell(g, 0, -4, 4, 7); g.fill(); g.restore();
  /* pattes */
  const pat = (x, a) => { g.save(); g.translate(x, -16); g.rotate(a); g.fillStyle = C.poil; g.beginPath(); g.roundRect(-4.6, 0, 9.2, 13, 3.4); g.fill(); g.fillStyle = C.noir; g.beginPath(); g.roundRect(-5, 10.4, 10, 5.6, 2.2); g.fill(); g.restore(); };
  const ecart = (o.saut || 0) > 1 ? 0.35 : 0;
  pat(-11, ecart); pat(11, -ecart);
  /* corps */
  g.fillStyle = C.ombre; g.beginPath(); g.roundRect(-20, -38, 40, 26, 13); g.fill();
  g.fillStyle = C.poil; g.beginPath(); g.roundRect(-20, -39.5, 40, 24, 12.5); g.fill();
  if (o.tenue === 'chaine') { g.strokeStyle = '#ffd34d'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, -40, 13, 0.25, Math.PI - 0.25); g.stroke(); g.fillStyle = '#ffd34d'; g.beginPath(); g.roundRect(-9, -29, 18, 8.4, 2.4); g.fill(); g.fillStyle = '#4a2b00'; g.font = '700 6.4px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.scale(o.sens || 1, 1); g.fillText('GOAT', 0, -24.6); g.restore(); }
  /* tête */
  g.save(); g.translate(0, -58 + bal); g.rotate((o.pen || 0) + Math.sin(t * 1.7) * 0.025);
  /* cornes : deux croissants annelés */
  [-1, 1].forEach(d => {
    g.save(); g.scale(d, 1); g.fillStyle = C.corne; g.beginPath(); g.moveTo(5, -17); g.bezierCurveTo(6, -34, 20, -42, 31, -33); g.bezierCurveTo(22, -34, 16, -27, 16.5, -14); g.closePath(); g.fill();
    g.strokeStyle = C.corne2; g.lineWidth = 1.5; [[8.2, -25.5, 16, -22], [12.4, -31.4, 19, -26.4], [18.4, -35, 22.6, -30.4]].forEach(l => { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); }); g.restore();
  });
  /* oreilles */
  [-1, 1].forEach(d => { g.save(); g.scale(d, 1); g.translate(23, -5); g.rotate(0.42 + Math.sin(t * 3 + d) * 0.07); g.fillStyle = C.poil; ell(g, 8, 0, 11.5, 5.4); g.fill(); g.fillStyle = C.museau; ell(g, 8.6, 0.6, 7.4, 2.9); g.fill(); g.restore(); });
  g.fillStyle = C.ombre; ell(g, 0, 1.4, 26, 20.6); g.fill();
  g.fillStyle = C.poil; ell(g, 0, 0, 26, 20.4); g.fill();
  /* mèche */
  g.fillStyle = C.poil; g.beginPath(); g.moveTo(-7, -17); g.quadraticCurveTo(-4, -27, 1, -20); g.quadraticCurveTo(4, -28, 7, -17); g.closePath(); g.fill();
  /* barbiche */
  g.fillStyle = C.ombre; g.beginPath(); g.moveTo(-5, 17); g.quadraticCurveTo(0, 32 + bal, 5, 17); g.closePath(); g.fill();
  /* museau */
  g.fillStyle = C.museau; ell(g, 0, 9.6, 14.6, 9.6); g.fill();
  g.fillStyle = C.noir; ell(g, -4.6, 6.4, 1.7, 1.2, 0.4); g.fill(); ell(g, 4.6, 6.4, 1.7, 1.2, -0.4); g.fill();
  const m = Math.max(0, Math.min(1, o.m || 0));
  if (o.hum === 'aie') { g.strokeStyle = C.noir; g.lineWidth = 2; g.beginPath(); g.moveTo(-5.5, 14.4); g.quadraticCurveTo(-2.6, 10.6, 0, 13.4); g.quadraticCurveTo(2.6, 16, 5.5, 12.4); g.stroke(); }
  else if (m > 0.06 || o.hum === 'joie') { const h = o.hum === 'joie' ? Math.max(m, 0.7) : m; g.fillStyle = '#5a1034'; g.beginPath(); g.moveTo(-6.4, 11); g.quadraticCurveTo(0, 12.4, 6.4, 11); g.quadraticCurveTo(5, 12 + 8 * h, 0, 12 + 8.4 * h); g.quadraticCurveTo(-5, 12 + 8 * h, -6.4, 11); g.fill(); if (h > 0.35) { g.fillStyle = '#ff6fae'; ell(g, 0, 10.6 + 7.6 * h, 3.2, 1.7 * h); g.fill(); } }
  else { g.strokeStyle = C.noir; g.lineWidth = 1.9; g.beginPath(); g.moveTo(-5, 11.4); g.quadraticCurveTo(0, 15.6, 5, 11.4); g.stroke(); }
  /* joues */
  g.save(); g.globalAlpha *= 0.55; g.fillStyle = C.joue; ell(g, -17.6, 5.4, 4.4, 2.9); g.fill(); ell(g, 17.6, 5.4, 4.4, 2.9); g.fill(); g.restore();
  /* yeux ou lunettes */
  const cl = Math.max(0, Math.min(1, o.cl || 0)), noirOeil = o.tenue === 'nuit' ? '#fff' : C.noir;
  if (o.hum === 'aie') { g.strokeStyle = noirOeil; g.lineWidth = 2.6; [-11, 11].forEach(x => { g.beginPath(); g.moveTo(x - 3.4, -7.6); g.lineTo(x + 3.4, -1.4); g.moveTo(x + 3.4, -7.6); g.lineTo(x - 3.4, -1.4); g.stroke(); }); }
  else if (o.tenue === 'lunettes') {
    g.fillStyle = '#ff2e93'; g.beginPath(); g.roundRect(-20.5, -11, 18, 12, 4.4); g.roundRect(2.5, -11, 18, 12, 4.4); g.fill(); g.fillRect(-4, -8.4, 8, 2.6);
    g.fillStyle = '#16060f'; g.beginPath(); g.roundRect(-18.6, -9.2, 14.2, 8.4, 3.2); g.roundRect(4.4, -9.2, 14.2, 8.4, 3.2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-15.4, -3); g.lineTo(-11.6, -7.4); g.moveTo(7.6, -3); g.lineTo(11.4, -7.4); g.stroke();
  } else if (o.hum === 'joie' || cl > 0.8) { g.strokeStyle = noirOeil; g.lineWidth = 2.6; [-11, 11].forEach(x => { g.beginPath(); g.arc(x, -2.6, 4.2, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }); }
  else { const rg = o.rg || 0; [-11, 11].forEach(x => { g.fillStyle = noirOeil; ell(g, x, -4.4, 4.5, 5.7 * (1 - cl * 0.9)); g.fill(); if (cl < 0.5) { g.fillStyle = o.tenue === 'nuit' ? C.noir : '#fff'; ell(g, x + 1.5 + rg, -6.4, 1.7, 1.9); g.fill(); } }); }
  if (o.tenue === 'casque') { g.strokeStyle = '#17121a'; g.lineWidth = 5; g.beginPath(); g.arc(0, -4, 26.4, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.strokeStyle = '#ff2e93'; g.lineWidth = 2; g.beginPath(); g.arc(0, -4, 26.4, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); [-1, 1].forEach(d => { g.fillStyle = '#17121a'; g.beginPath(); g.roundRect(d * 26 - 5.5, -9, 11, 16, 5); g.fill(); g.fillStyle = '#ff2e93'; g.beginPath(); g.roundRect(d * 26 - 3, -5.6, 6, 9, 3); g.fill(); }); }
  if (o.tenue === 'couronne') { g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(-10, -18); g.lineTo(-12, -30); g.lineTo(-5.4, -24.4); g.lineTo(0, -33); g.lineTo(5.4, -24.4); g.lineTo(12, -30); g.lineTo(10, -18); g.closePath(); g.fill(); g.fillStyle = '#ff2e93'; ell(g, 0, -22, 2.2, 2.2); g.fill(); }
  g.restore(); g.restore();
};
/* Clignement naturel : 0 (ouvert) à 1 (fermé) selon l'heure t */
BIX.clin = t => { const p = (t * 0.31) % 1; return p > 0.955 ? 1 : 0; };
/* Portrait dans un <canvas> (écran d'accueil de l'arène, boutique de tenues) */
BIX.portrait = function (cv, tenue, o) {
  const d = Math.min(3, root.devicePixelRatio || 1), w = cv.clientWidth || +cv.getAttribute('width') || 96, h = cv.clientHeight || +cv.getAttribute('height') || 96;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); const g = cv.getContext('2d'); g.scale(d, d);
  BIX.draw(g, Object.assign({ x: w / 2, y: h * 0.95, s: h * 0.9, tenue }, o || {}));
};
if (typeof module !== 'undefined' && module.exports) module.exports = BIX; else root.BIX = BIX;
})(typeof self !== 'undefined' ? self : this);
