/* Révisions — atelier de calcul (V3.6) : exercices dont les chiffres changent à chaque fois (type « calcul » des packs, E.tirerCalcul).
   Une question à la fois ; une erreur classique est reconnue et expliquée ; deuxième essai ; calculatrice intégrée. */
(function () {
'use strict';
const V = window.RVCALC = {}, E = window.RV;
let A = null;
V.init = api => { A = api; };
const e = x => A.esc(x);
/* Résultat affiché : centimes pour les euros non ronds, sinon pas de zéro inutile */
const aff = q => { let t = E.nb(q.r, q.d); if (t.includes(',') && (q.u !== '€' || /,0+$/.test(t))) t = t.replace(/0+$/, '').replace(/,$/, ''); return t + (q.u ? '\u00a0' + q.u : ''); };
function prepare(en) { const st = en.st; if (st.d) return; st.d = E.tirerCalcul(en.it); st.k = 0; st.rep = []; st.ess = 0; st.cx = ''; }
const juste = r => (r.g === 3 ? 1 : r.g === 2 ? 0.5 : 0);
V.html = function (en) {
  prepare(en); const it = en.it, st = en.st, d = st.d;
  let h = `<div class="kind">Atelier de calcul · ${e(A.chLabel(it.s, it.ch) || A.court(it.s))}</div><div class="q" style="margin-bottom:8px">${e(it.t)}</div><div class="faits">${e(d.enonce).replace(/\n/g, '<br>')}</div>${it.tab ? `<details class="catab" ${en.done || st.k ? '' : 'open'}><summary>Barème</summary><div class="core">${A.clean(it.tab)}</div></details>` : ''}`;
  h += st.rep.map((r, i) => `<div class="cal ${r.g === 3 ? 'ok' : r.g === 2 ? 'mid' : 'ko'}"><span class="cas" aria-hidden="true">${r.g === 3 ? '✓' : r.g === 2 ? '~' : '✗'}</span><div><b>${e(d.qs[i].q)}</b><span class="car">${e(aff(d.qs[i]))}</span><span class="cac">${e(d.qs[i].c)}</span></div></div>`).join('');
  if (en.done) { const p = Math.round(en.score * 100); return h + `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${p === 100 ? 'Sans faute' : p + ' % de réussite'}</span>${d.meth ? `<span><b>La méthode :</b> ${e(d.meth)}</span>` : ''}${it.e ? `<span>${e(it.e)}</span>` : ''}${it.src ? `<span class="src">${e(it.src)}</span>` : ''}</div>`; }
  const q = d.qs[st.k];
  h += `<div class="caq"><div class="row sb"><span class="tiny soft">Étape ${st.k + 1} sur ${d.qs.length}</span>${st.aide ? '' : '<button class="btn quiet" style="min-height:32px;padding:2px 10px" data-ca="aide">Un indice</button>'}</div><label class="caqt" for="cans">${e(q.q)}</label><div class="cain"><input id="cans" class="field" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${e(st.draft || '')}" placeholder="Ta réponse">${q.u ? `<span>${e(q.u)}</span>` : ''}</div>`;
  if (st.msg) h += `<p class="hint ${st.msg.k}" role="status">${e(st.msg.t)}</p>`;
  if (st.aide && q.a) h += `<p class="hint">Indice : ${e(q.a)}</p>`;
  h += `<button class="btn ghost wide" style="margin-top:10px" data-ca="ouvre" aria-expanded="${!!st.cal}">${st.cal ? 'Fermer la calculatrice' : 'Calculatrice'}</button>${st.cal ? clavier(st) : ''}</div>`;
  return h;
};
const TOUCHES = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', ',', '⌫', '='];
const NOMT = { C: 'Effacer', '÷': 'Divisé par', '×': 'Multiplié par', '−': 'Moins', '+': 'Plus', '⌫': 'Effacer le dernier signe', '=': 'Égal', ',': 'Virgule' };
const clavier = st => `<div class="cak"><div class="cad" id="cad" aria-live="polite">${e(st.cx || '0')}</div><div class="cat">${TOUCHES.map(t => `<button data-ca="t" data-t="${t}" class="${/[0-9,]/.test(t) ? '' : t === '=' ? 'eg' : 'op'}" aria-label="${NOMT[t] || t}">${t}</button>`).join('')}</div><button class="btn wide" data-ca="copie">Mettre dans ma réponse</button></div>`;
V.pied = function (en) {
  if (en.done) return '<button class="btn ghost" data-ca="encore">Autres chiffres</button><button class="btn sc" data-act="next1" id="primary">Continuer <kbd>Entrée</kbd></button>';
  return `<button class="btn ghost" data-ca="voir">Voir la réponse</button><button class="btn sc" data-ca="ok" id="primary">Valider</button>`;
};
const valeur = cx => E.calcule(cx.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.'), {});
function touche(st, t) {
  const cx = st.cx || '';
  if (t === 'C') st.cx = '';
  else if (t === '⌫') st.cx = st.fait ? '' : cx.slice(0, -1);
  else if (t === '=') { if (!cx) return; try { st.cx = String(Math.round(valeur(cx) * 1e8) / 1e8).replace('.', ',').replace('-', '−'); st.fait = true; } catch (err) { A.toast('Calcul incomplet : vérifie les signes et les parenthèses.'); } return; }
  else if (/[0-9(,]/.test(t) && st.fait) st.cx = t === ',' ? '0,' : t;
  else if (/[+×÷−]/.test(t) && /[+×÷−]$/.test(cx)) st.cx = cx.slice(0, -1) + t;
  else if (/[+×÷]/.test(t) && !cx) return;
  else st.cx = (cx + t).slice(0, 60);
  st.fait = false;
}
function suite(en, g) {
  const st = en.st; st.rep.push({ g }); st.k++; st.ess = 0; st.aide = false; st.msg = null; st.draft = ''; st.cx = ''; st.fait = false;
  if (st.k < st.d.qs.length) { A.paintRun(); const l = document.querySelector('.caq'); if (l) l.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  const sc = st.rep.reduce((a, r) => a + juste(r), 0) / st.rep.length; st.cal = false; A.answerProd(en, sc, { calcul: sc }, { enonce: st.d.enonce, etapes: st.rep.map(r => r.g) }); window.scrollTo(0, 0);
}
V.clic = function (t) {
  const a = t.dataset.ca, R = A.R, en = R && R.cur; if (!en || en.f !== 'calcul') return; const st = en.st, champ = document.getElementById('cans'); if (champ) st.draft = champ.value;
  if (a === 'encore' && en.done) { R.q.splice(R.qi, 0, { it: en.it, f: 'calcul', st: {} }); R.N++; return A.nextStep(); }
  if (en.done) return; const q = st.d.qs[st.k];
  if (a === 'ouvre') { st.cal = !st.cal; return A.paintRun(); }
  if (a === 't') { touche(st, t.dataset.t); const c = document.getElementById('cad'); if (c) { c.textContent = st.cx || '0'; c.scrollLeft = 1e5; } return; }
  if (a === 'copie') { if (!st.cx) return A.toast('Fais d\'abord un calcul.'); try { const v = valeur(st.cx); st.draft = E.nb(v, q.d).replace(/\u202f/g, ' ').replace('−', '-'); st.cx = String(Math.round(v * 1e8) / 1e8).replace('.', ','); st.fait = true; } catch (err) { return A.toast('Calcul incomplet.'); } return A.paintRun(); }
  if (a === 'aide') { st.aide = true; return A.paintRun(); }
  if (a === 'voir') return suite(en, 1);
  if (a === 'ok') {
    const r = E.noteCalcul(st.draft, q); if (r.vide) return A.toast('Écris un nombre, ou touche « Voir la réponse ».');
    if (r.ok) return suite(en, st.ess || st.aide ? 2 : 3);
    st.ess++; if (st.ess >= 2) { A.toast('La réponse était ' + aff(q)); return suite(en, 1); }
    st.msg = r.m ? { k: 'ko', t: r.m } : { k: 'ko', t: 'Pas tout à fait. Relis la question et réessaie : il te reste un essai.' }; A.paintRun(); const c = document.getElementById('cans'); if (c && window.matchMedia('(pointer:fine)').matches) c.select(); return;
  }
};
V.saisie = t => { const en = A.R && A.R.cur; if (en && en.f === 'calcul' && t.id === 'cans') { en.st.draft = t.value; return true; } return false; };
V.texte = it => `Exercice : ${it.t}\nÉnoncé : ${it.enonce}\n${it.qs.map(q => `- ${q.q} → ${q.r} (${q.c})`).join('\n')}`;
V.aff = aff;
})();
