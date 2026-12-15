/* Révisions — interface des journées types (V3.0). Branchée sur app.js par RVJUI.init(api) ; données : P.jour (programme par jour), P.meth (exercices de méthode faits). */
(function () {
'use strict';
const J = window.RVJ, E = window.RV;
let A = null, SETUP = null, RESET = false;
const RVJUI = window.RVJUI = {};
RVJUI.init = api => { A = api; };
const P = () => A.P, esc = s => A.esc(s), D0 = () => (P().jour || {})[A.KEY()] || null;
const save = () => { const D = D0(); if (D) D.u = Date.now(); A.saveP(); A.syncSoon(); };
const examOf = s => P().exams[s] || null;
const leftOf = s => { const xd = E.examDay(examOf(s)); return xd == null || xd < A.T() ? null : xd - A.T(); };
const jlab = l => (l == null ? '' : l === 0 ? "jour de l'examen" : 'J-' + l);
const bankOf = s => (((A.C.seed.tensions || {})[s] || {}).sujets) || [];
const mat = s => ({ pool: J.pool({ sujets: bankOf(s), plans: A.itemsOf(s, i => i.type === 'plan').map(i => ({ sujet: i.sujet, ref: i.ref, notions: i.notions, pieges: i.pieges, ch: i.ch })) }), sqs: A.itemsOf(s, i => i.type === 'squelette'), fmt: (examOf(s) || {}).format || 'cas' });
const stats = () => J.stats(P().meth || [], P().notes || []);
const stOf = s => { const a = E.activeSubjects(A.ctxNow()).find(x => x.s === s); return a ? E.subjectState(A.ctxNow(), a) : null; };
const avail = s => { const st = stOf(s), its = A.itemsOf(s); const er = (A.errorsBySubject().find(g => g.s === s) || { its: [] }).its.length; return { due: st ? st.due.length : 0, unseen: st ? st.newLeft || 0 : 0, write: A.qcmOnly(s) ? 0 : its.filter(i => i.type === 'notion' && i.kw).length, cond: its.filter(i => i.type === 'conditions').length, plan: its.filter(i => i.type === 'plan').length, squelette: its.filter(i => i.type === 'squelette').length, errors: er }; };
const defaultSubject = () => { const t = A.T(), acts = E.activeSubjects(A.ctxNow()).filter(a => !a.paused && !a.past && a.xd != null && a.xd >= t).sort((a, b) => a.xd - b.xd); return acts.length ? acts[0].s : Object.keys(A.C.subjects)[0]; };
const fmtH = d => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/* ---------- Programme ---------- */
RVJUI.active = () => { const D = D0(); return !!(D && J.nextSeq(D)); };
RVJUI.nextLabel = () => { const D = D0(); const q = D && J.nextSeq(D); return q ? `Journée type · ${q.titre}` : ''; };
RVJUI.goNext = () => { const D = D0(), q = D && J.nextSeq(D); if (q) return goSeq(q.id); };
function build(s, tpl, min) {
  const left = leftOf(s), D = J.build({ s, fmt: (examOf(s) || {}).format || 'cas', left, tpl, min, st: stats(), c: mat(s), avail: avail(s), pace: A.ctxNow().pace });
  D.id = A.uid('j'); D.day = A.KEY(); D.at = Date.now(); D.tin = tpl;
  P().jour = P().jour || {}; P().jour[A.KEY()] = D;
  /* 14 jours gardés, sans l'exercice en cours des jours passés : la synchro reste légère */
  Object.keys(P().jour).sort().slice(0, -14).forEach(k => delete P().jour[k]);
  Object.keys(P().jour).forEach(k => { if (k !== A.KEY()) P().jour[k].cur = null; });
  save(); return D;
}
function phaseLine(s) {
  const l = leftOf(s), ph = l == null || P().settings.adapt === false ? 1 : E.phase(l), F = E.PHASE[ph];
  return { l, ph, F, txt: `${esc(A.court(s))}${l != null ? ' · ' + jlab(l) : ''} · <b>Phase ${ph} : ${esc(F.court)}</b>` };
}
RVJUI.todayCard = function () {
  const D = D0();
  if (!D) {
    const s = defaultSubject(); if (!s) return '';
    const p = phaseLine(s);
    return `<div class="card jcard"><div class="row sb"><h3 style="margin:0">Journée type</h3><span class="chip ${p.ph === 3 ? 'ko' : p.ph === 2 ? 'mid' : ''}">${p.l != null ? jlab(p.l) : 'Phase 1'}</span></div><p class="small" style="margin:8px 0 4px">${p.txt}</p><p class="small mut" style="margin:0 0 10px">${esc(p.F.d)}</p><button class="btn wide" data-act="jr-setup" data-s="${esc(s)}">Préparer ma journée</button></div>`;
  }
  const pr = J.progress(D), q = J.nextSeq(D), p = phaseLine(D.s);
  return `<div class="card jcard"><div class="row sb"><h3 style="margin:0">Journée type · ${esc(A.court(D.s))}</h3><span class="small mut">${pr.fin}/${pr.tot} fait</span></div><p class="small" style="margin:6px 0 8px">${esc(J.TPL[D.tpl].l)} · ${p.txt}</p>${A.bar(pr.exTot ? pr.ex / pr.exTot * 100 : 0, pr.fin === pr.tot ? 'ok' : '')}
    ${q ? `<div class="row sb" style="margin-top:10px;flex-wrap:nowrap;gap:10px"><span class="small"><b>Ensuite :</b> ${esc(q.titre)} <span class="mut">· ${q.min} min</span></span><button class="btn" data-act="jr-go" data-q="${q.id}">Go →</button></div>` : '<p class="small" style="margin:10px 0 0;color:var(--ok)"><b>Journée terminée.</b> Le profil de méthode tient compte de tout ce que tu as fait.</p>'}
    <button class="btn ghost wide" style="margin-top:8px" data-act="jr-open">Voir le programme</button></div>`;
};
function setupView() {
  const S = SETUP || (SETUP = { s: defaultSubject(), tpl: 'auto', min: Math.max(240, +P().settings.budget || 0) }), p = phaseLine(S.s), fmt = (examOf(S.s) || {}).format;
  const subs = Object.values(A.C.subjects).filter(sj => !(P().archived[sj.id] > 0)).sort((a, b) => (E.examDay(examOf(a.id)) || 9e9) - (E.examDay(examOf(b.id)) || 9e9));
  let h = `<div class="card"><label class="lab" for="jrs">Matière</label><select id="jrs" class="field" data-jset="s">${subs.map(sj => `<option value="${esc(sj.id)}" ${sj.id === S.s ? 'selected' : ''}>${esc(sj.nom)}${leftOf(sj.id) != null ? ' · ' + jlab(leftOf(sj.id)) : ''}</option>`).join('')}</select>
    <p class="small" style="margin:10px 0 4px">${p.txt}${fmt ? ' · ' + esc(A.FMTN[fmt] || fmt) : ''}</p><p class="small mut" style="margin:0">${esc(p.F.d)}</p>
    <h3 style="margin-top:14px">Modèle</h3><div class="grid2">${Object.keys(J.TPL).map(k => `<button class="item" data-act="jr-tpl" data-v="${k}" aria-pressed="${S.tpl === k}"><b>${esc(J.TPL[k].l)}</b><span class="small mut">${esc(J.TPL[k].d)}</span></button>`).join('')}</div>
    <h3 style="margin-top:14px">Durée de la journée</h3><div class="seg" role="group">${[120, 180, 240, 300, 360, 480].map(m => `<button data-act="jr-min" data-v="${m}" class="${S.min === m ? 'on' : ''}" aria-pressed="${S.min === m}">${m / 60} h</button>`).join('')}</div>
    <button class="btn big wide" style="margin-top:14px" data-act="jr-build">Composer la journée</button></div>`;
  return h;
}
RVJUI.view = function () {
  const D = D0();
  let h = `<button class="btn quiet" data-tab="today">← Aujourd'hui</button><div class="top"><h1>Journée type</h1></div>`;
  if (!D || SETUP) return h + setupView() + (D ? `<button class="btn quiet" data-act="jr-cancel">Garder le programme actuel</button>` : '');
  const pr = J.progress(D), p = phaseLine(D.s);
  h += `<div class="card"><div class="row sb"><b>${esc(A.subj(D.s).nom)}</b><span class="chip ${p.ph === 3 ? 'ko' : p.ph === 2 ? 'mid' : ''}">${p.l != null ? jlab(p.l) : 'sans date'}</span></div>
    <p class="small" style="margin:6px 0 2px">${esc(J.TPL[D.tpl].l)} · Phase ${p.ph} : ${esc(p.F.nom)}</p><p class="small mut" style="margin:0 0 10px">${esc(D.tpl === 'dissert' ? J.TPL.dissert.d : p.F.d)}</p>
    <div class="row sb small"><span>${pr.fin} / ${pr.tot} séquences · ${pr.ex} / ${pr.exTot} exercices ou questions</span><b>${A.pct(pr.exTot ? pr.ex / pr.exTot : 0)} %</b></div>${A.bar(pr.exTot ? pr.ex / pr.exTot * 100 : 0, pr.fin === pr.tot ? 'ok' : '')}</div>`;
  /* horaires indicatifs : à partir de maintenant pour ce qui reste ; une pause de 10 min toutes les 2 h environ */
  let clock = new Date(Math.ceil(Date.now() / 3e5) * 3e5), run = 0, essDone = false;
  h += `<div class="card"><h3 style="margin-top:0">Programme</h3><div class="jseqs">`;
  D.seqs.forEach((q, i) => {
    const left = !q.fin && !q.skip, st = q.fin ? 'ok' : q.skip ? 'skip' : '';
    let time = '';
    if (left) { if (run >= 110) { h += `<div class="jpause tiny soft">${fmtH(clock)} · pause de 10 minutes, debout, sans écran</div>`; clock = new Date(clock.getTime() + 6e5); run = 0; } const a0 = new Date(clock); clock = new Date(clock.getTime() + q.min * 6e4); run += q.min; time = `${fmtH(a0)}–${fmtH(clock)}`; }
    if (!q.ess && !essDone && i > 0) { essDone = true; h += `<div class="jess tiny">Minimum vital au-dessus · journée complète en dessous</div>`; }
    h += `<div class="jseq ${st}"><span class="jst" aria-label="${q.fin ? 'fait' : q.skip ? 'passé' : 'à faire'}">${q.fin ? '✓' : q.skip ? '–' : i + 1}</span><div class="jb"><div class="row sb" style="flex-wrap:nowrap;gap:8px"><b class="small">${esc(q.titre)}</b><span class="tiny soft" style="white-space:nowrap">${time || q.min + ' min'}</span></div><div class="tiny mut">${esc(q.obj)}</div>${q.done || q.fin ? A.bar(Math.min(100, q.done / q.n * 100), q.fin ? 'ok' : '') : ''}<div class="tiny soft">${Math.min(q.done, q.n)} / ${q.n} ${J.FAM[q.k] ? 'exercices' : q.k.indexOf('prod:') === 0 ? 'exercices' : 'questions'}${q.done > q.n ? ` + ${q.done - q.n} en plus` : ''}</div></div>
      <div class="col" style="gap:4px">${left ? `<button class="btn" data-act="jr-go" data-q="${q.id}">Go →</button><button class="btn quiet tiny" data-act="jr-skip" data-q="${q.id}">Passer</button>` : q.skip ? `<button class="btn quiet tiny" data-act="jr-skip" data-q="${q.id}">Reprendre</button>` : J.FAM[q.k] ? `<button class="btn quiet tiny" data-act="jr-go" data-q="${q.id}">Encore</button>` : ''}</div></div>`;
  });
  h += `</div></div>`;
  h += profileHtml(true);
  h += RESET ? `<div class="warn">Recomposer la journée efface le programme d'aujourd'hui (les exercices faits restent dans ton profil).<div class="row" style="margin-top:8px"><button class="btn danger" data-act="jr-reset2">Recomposer</button><button class="btn quiet" data-act="jr-reset0">Annuler</button></div></div>` : `<button class="btn quiet" data-act="jr-reset">Recomposer la journée (matière, modèle, durée)</button>`;
  return h;
};
function profileHtml(todayOnly) {
  const st = stats(), ks = Object.keys(st).filter(k => J.CODES[k]).sort((a, b) => st[a].recent - st[b].recent);
  if (!ks.length) return '';
  const tdy = (P().meth || []).filter(m => m.day === A.KEY()), errT = {}; tdy.forEach(m => (m.err || []).forEach(k => { errT[k] = (errT[k] || 0) + 1; }));
  let h = `<h2>Profil de méthode</h2><div class="card">`;
  if (tdy.length) h += `<p class="small" style="margin:0 0 8px">Aujourd'hui : <b>${tdy.length} exercice${tdy.length > 1 ? 's' : ''}</b>, ${A.pct(tdy.reduce((a, m) => a + m.sc, 0) / tdy.length)} % de réussite.${Object.keys(errT).length ? ' Erreurs relevées : ' + Object.keys(errT).sort((a, b) => errT[b] - errT[a]).slice(0, 4).map(k => `${esc(J.CODES[k])} (${errT[k]})`).join(', ') + '.' : ''}</p>`;
  h += ks.slice(0, todayOnly ? 6 : 30).map(k => `<div class="row sb small" style="margin-top:6px"><span>${esc(J.CODES[k])}${st[k].acquis ? ' <span class="chip ok">acquis</span>' : ''}</span><b>${A.pct(st[k].recent)} %</b></div>${A.bar(st[k].recent * 100, st[k].acquis ? 'ok' : '')}`).join('');
  h += `<p class="tiny soft" style="margin:8px 0 0">Moyenne des 4 derniers exercices de chaque point, et priorités relevées par les corrections de Claude. Un point acquis (3 réussites de suite) est moins proposé.</p></div>`;
  return h;
}
RVJUI.profileCard = () => {
  const ms = P().meth || []; if (!ms.length) return '';
  const by = {}; ms.forEach(m => { const x = by[m.day] || (by[m.day] = { n: 0, sc: 0 }); x.n++; x.sc += m.sc; });
  const days = Object.keys(by).sort().slice(-7);
  return profileHtml(false).replace(/<\/div>$/, '') + `<div class="small" style="margin-top:10px"><b>Par jour</b>${days.map(d => `<div class="row sb"><span>${esc(A.cap(E.fmtDay(E.dayOf(d))))}</span><span>${by[d].n} ex. · <b>${A.pct(by[d].sc / by[d].n)} %</b></span></div>`).join('')}</div></div>`;
};

/* ---------- Lancer une séquence ---------- */
function goSeq(id) {
  const D = D0(), q = D && D.seqs.find(x => x.id === id); if (!q) return;
  const s = D.s, rem = Math.max(1, q.n - q.done), tag = () => { const R = A.R; if (R && !R.ended) { R.jseq = { day: A.KEY(), q: q.id }; R.label = 'Journée · ' + q.titre; A.paintRun(); } };
  if (J.FAM[q.k]) {
    /* exercice laissé en cours sur cette séquence : on le reprend tel quel */
    if (D.cur && D.cur.q === q.id && D.cur.stage !== 'd') { if (D.cur.stage === 'q') D.cur.t0 = Date.now(); save(); A.setView('jex'); window.scrollTo(0, 0); A.render(); return A.startTick(); }
    D.cur = null; return newEx(q, D.focus);
  }
  if (q.k === 'review') { const st = stOf(s), ids = st ? st.due.map(i => i.id) : []; if (!ids.length) { q.fin = true; save(); A.toast('Aucun rappel nécessaire aujourd’hui : séquence validée.'); return A.render(); } A.startReview(ids.slice(0, Math.min(rem, A.size())), 'Journée · ' + q.titre); return tag(); }
  if (q.k === 'learn') { A.startLearn(s, Math.min(rem, A.size())); return tag(); }
  if (q.k === 'write' || q.k === 'simul') { A.startWrite(s, null); return tag(); }
  if (q.k === 'cond') { A.startProd(s, 'conditions', Math.min(rem, 3)); return tag(); }
  if (q.k.indexOf('prod:') === 0) { const ty = q.k.slice(5); A.startProd(s, ty, ty === 'plan' ? 1 : Math.min(rem, 3)); return tag(); }
  if (q.k === 'errors') { A.startErrors(s); return tag(); }
}
RVJUI.onRunEnd = function (R, quit) {
  if (!R || !R.jseq) return;
  const D = (P().jour || {})[R.jseq.day], q = D && D.seqs.find(x => x.id === R.jseq.q); if (!q) return;
  q.done += R.n || 0; if (q.done >= q.n) q.fin = true;
  D.u = Date.now();
};
RVJUI.endButton = L => (L && L.jseq ? `<button class="btn ghost wide" style="margin-top:8px" data-act="jr-open">Revenir au programme de la journée</button>` : '');

/* ---------- Exercices de méthode : une question à la fois ---------- */
function newEx(q, focus) {
  const D = D0(), c = mat(D.s);
  if (D.tpl === 'plpb') c.only = J.FAM.PB.gens.concat(J.FAM.PL.gens);
  let gen = null;
  if (q.k === 'R' && D.reprise.length) gen = D.reprise.shift().gen;
  if (!gen) {
    if (q.k === 'M') { if (!D.rorder) D.rorder = J.RULES.map((r, i) => i).sort(() => Math.random() - 0.5); c.rule = D.rorder[(D.mi = (D.mi || 0) + 1) % D.rorder.length]; }
    gen = J.choose(q.k, c, stats(), focus, D.hist);
  }
  if (!gen) { q.skip = true; save(); A.toast('La banque de cette matière ne permet pas cette séquence : passée.'); A.setView('journee'); return A.render(); }
  const ex = J.make(gen, c, new Set(D.recent || []));
  D.cur = { q: q.id, ex, v: {}, stage: 'q', hint: false, crit: [], t0: Date.now(), acc: 0 };
  save(); A.setView('jex'); window.scrollTo(0, 0); A.render(); A.startTick();
}
const fldsHtml = (ex, v, dis) => (ex.champs || []).map(f => `<div class="fld" style="${f.ind ? 'padding-left:16px' : ''}"><label class="lab" for="jf-${f.k}">${esc(f.l)}</label>${f.rows ? `<textarea id="jf-${f.k}" class="field" rows="${f.rows}" data-jf="${f.k}" ${dis ? 'readonly' : ''}>${esc(v[f.k] || '')}</textarea>` : `<input id="jf-${f.k}" class="field" data-jf="${f.k}" value="${esc(v[f.k] || '')}" ${dis ? 'readonly' : ''}>`}</div>`).join('');
const ctxHtml = ex => (ex.ctx || []).filter(r => r[1]).map(r => `<div class="jctx"><div class="tiny soft">${esc(r[0])}</div><div class="small jpre">${esc(r[1])}</div></div>`).join('');
RVJUI.exView = function () {
  const D = D0(), C0 = D && D.cur; if (!C0) { A.setView('journee'); return RVJUI.view(); }
  const q = D.seqs.find(x => x.id === C0.q), ex = C0.ex, v = C0.v, stg = C0.stage;
  let h = `<div class="row sb"><button class="btn quiet" data-act="jr-open">← Programme</button><span class="small mut">${esc(q.titre)} · ${(k => k > q.n ? `${q.n} / ${q.n} + ${k - q.n} en plus` : `${k} / ${q.n}`)(q.done + (stg === 'd' ? 0 : 1))}</span><b id="jclk" class="small">${A.fmtClock(elapsed(C0) / 1000)}</b></div>`;
  h += `<div class="card"><div class="kind">${esc(J.FAM[ex.fam].l)} · ${esc(ex.titre)}</div>${ex.sujet ? `<div class="q" style="margin:6px 0 8px">« ${esc(ex.sujet)} »</div>` : ''}${ctxHtml(ex)}<p style="margin:10px 0 6px"><b>${esc(ex.consigne)}</b></p>`;
  const dis = stg !== 'q', au = C0.auto || [];
  if (ex.mode === 'choix') h += `<div class="col">${ex.options.map((o, i) => { const on = v.pick === i, cls = dis ? (o.ok ? 'ok' : on ? 'ko' : '') : on ? 'on' : ''; return `<button class="opt ${cls}" data-act="jr-pick" data-i="${i}" ${dis ? 'disabled' : ''} aria-pressed="${on}"><span>${esc(o.t)}</span>${dis && (o.ok || on) ? `<span class="tiny" style="display:block;margin-top:4px">${esc(o.why)}</span>` : ''}</button>`; }).join('')}</div>`;
  if (ex.mode === 'multi') h += `<div class="col">${ex.options.map((o, i) => { const on = !!(v.sel || [])[i], r = au[i]; return `<label class="chk ${dis ? (r && r.ok ? 'okl' : 'kol') : ''}"><input type="checkbox" data-jsel="${i}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}><span class="small">${esc(o.t)}${dis ? `<span class="tiny" style="display:block">${o.ok ? 'Oui' : 'Non'} : ${esc(o.why)}</span>` : ''}</span></label>`; }).join('')}</div>`;
  if (ex.mode === 'ordre') h += ex.ordre.map((o, i) => `<div class="row sb" style="flex-wrap:nowrap;margin:6px 0"><span class="small">${esc(o.t)}${dis && au[i] && !au[i].ok ? ` <span class="tiny" style="color:var(--ko)">${esc(au[i].why)}</span>` : ''}</span><select class="field" style="width:76px" data-jo="${i}" ${dis ? 'disabled' : ''}><option value=""></option>${ex.ordre.map((x, k) => `<option ${+(v.pos || {})[i] === k + 1 ? 'selected' : ''}>${k + 1}</option>`).join('')}</select></div>`).join('');
  h += fldsHtml(ex, v, dis);
  if (ex.justif) h += `<div class="fld"><label class="lab" for="jf-just">Ta justification</label><textarea id="jf-just" class="field" rows="2" data-jf="just" ${dis ? 'readonly' : ''}>${esc(v.just || '')}</textarea></div>`;
  if (stg === 'q') {
    h += C0.hint ? `<p class="note">${esc(ex.indice || 'Pas d’indice pour cet exercice.')}</p>` : ex.indice ? `<button class="btn quiet" data-act="jr-hint">Un indice (la note baisse un peu)</button>` : '';
    h += `<p id="jerr" class="small" style="color:var(--ko);margin:6px 0 0"></p><button class="btn big wide" style="margin-top:10px" data-act="jr-submit" id="primary">Valider ma réponse</button></div>`;
    return h;
  }
  h += `</div>`;
  /* correction : contrôles, puis référence, puis autocorrection honnête */
  const checks = ex.mode === 'ecrit' ? au : ex.mode === 'multi' ? au.slice(ex.options.length) : ex.mode === 'choix' ? au : [];
  h += `<div class="card" id="jcor"><h3 style="margin-top:0">Correction</h3>`;
  if (ex.mode === 'multi' || ex.mode === 'ordre') { const ok = au.slice(0, ex.mode === 'multi' ? ex.options.length : au.length).filter(r => r.ok).length, n = ex.mode === 'multi' ? ex.options.length : au.length; h += `<p class="small"><b>${ok} / ${n}</b> ${ex.mode === 'multi' ? 'cases justes' : 'places justes'}.</p>`; }
  if (checks.length) h += checks.map(r => `<div class="jchk ${r.ok ? 'ok' : r.half ? 'mid' : 'ko'}"><b class="small">${r.ok ? '✓' : r.half ? '≈' : '✗'} ${esc(r.l)}</b>${r.why ? `<div class="tiny">${esc(r.why)}</div>` : ''}</div>`).join('');
  if (ex.justif) h += `<p class="tiny soft" style="margin:8px 0 0">Compare ta justification à l’explication de la bonne réponse, ci-dessus.</p>`;
  (ex.ref || []).filter(r => r[1]).forEach(r => { h += `<div class="jctx jref"><div class="tiny soft">${esc(r[0])}</div><div class="small jpre">${esc(r[1])}</div></div>`; });
  if (stg === 'c') {
    if ((ex.crit || []).length) h += `<h3 style="margin-top:12px">Relis ta réponse : coche seulement ce que tu as vraiment fait</h3>${ex.crit.map((cr, i) => `<label class="chk"><input type="checkbox" data-jcrit="${i}" ${C0.crit[i] ? 'checked' : ''}><span class="small">${esc(cr[0])}</span></label>`).join('')}`;
    h += `<button class="btn big wide" style="margin-top:12px" data-act="jr-validate" id="primary">Valider ma correction</button></div>`;
    return h;
  }
  const res = C0.res, errs = res.err.filter(k => J.CODES[k]);
  h += `</div><div class="card" id="jbil"><div class="row sb"><h3 style="margin:0">Bilan</h3><b class="${res.sc >= 0.8 ? 'okc' : res.sc >= 0.5 ? 'midc' : 'koc'}">${A.pct(res.sc)} %</b></div>`;
  h += errs.length ? `<p class="small" style="margin:8px 0 4px">Erreurs relevées :</p><ul class="small" style="margin:0;padding-left:18px">${errs.map(k => `<li>${esc(J.CODES[k])}</li>`).join('')}</ul><p class="tiny soft" style="margin:6px 0 0">L’exercice suivant vise ${errs.length > 1 ? 'ces points' : 'ce point'} en priorité${res.sc < 0.6 ? ' ; celui-ci revient dans la reprise des lacunes, sur un autre sujet' : ''}.</p>` : `<p class="small" style="margin:8px 0 0">Aucune erreur relevée. Ce point sera moins proposé s’il tient encore deux fois.</p>`;
  const fin = q.done >= q.n, nx = J.nextSeq(D);
  h += `<div class="col" style="margin-top:12px">${errs.length ? `<button class="btn ${fin ? 'ghost' : ''} wide" data-act="jr-again">Une nouvelle question sur cette lacune</button>` : ''}${!fin ? `<button class="btn ${errs.length ? 'ghost' : ''} wide" data-act="jr-next" id="primary">Exercice suivant</button>` : nx ? `<button class="btn wide" data-act="jr-go" data-q="${nx.id}" id="primary">Séquence suivante : ${esc(nx.titre)}</button>` : `<button class="btn wide" data-act="jr-open" id="primary">Journée terminée : voir le bilan</button>`}${fin ? `<button class="btn ghost wide" data-act="jr-next">Encore un exercice de cette séquence</button>` : ''}${ex.mode === 'ecrit' || ex.justif ? `<button class="btn quiet wide" data-act="jr-claude">Faire relire par Claude (copie la demande)</button>` : ''}</div></div>`;
  return h;
};
const elapsed = C0 => (C0.acc || 0) + (C0.stage === 'q' && C0.t0 ? Date.now() - C0.t0 : 0);
RVJUI.tickSubject = () => { const D = D0(), C0 = D && D.cur; return C0 && C0.stage === 'q' ? D.s : null; };
RVJUI.paintClock = () => { const el = document.getElementById('jclk'), D = D0(); if (el && D && D.cur) el.textContent = A.fmtClock(elapsed(D.cur) / 1000); };
const goTo = id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
function collect(C0) { document.querySelectorAll('[data-jf]').forEach(x => { C0.v[x.dataset.jf] = x.value; }); }
function submit() {
  const D = D0(), C0 = D.cur, ex = C0.ex, er = document.getElementById('jerr'), v = C0.v; collect(C0);
  const fail = m => { if (er) er.textContent = m; };
  if (ex.mode === 'choix' && v.pick == null) return fail('Choisis une proposition.');
  if (ex.justif && E.words(v.just || '').length < 3) return fail('Justifie ton choix en une phrase : c’est elle qui montre que tu as compris.');
  if (ex.mode === 'ordre') { const ps = ex.ordre.map((o, i) => +(v.pos || {})[i]); if (ps.some(x => !x) || new Set(ps).size !== ps.length) return fail('Donne un numéro différent à chaque élément.'); }
  const empty = (ex.champs || []).filter(f => !String(v[f.k] || '').trim());
  if (empty.length) return fail('Il manque : ' + empty.map(f => f.l.replace(/\s*\(.*$/, '')).join(', ') + '.');
  C0.acc = elapsed(C0); C0.t0 = 0; C0.auto = J.auto(ex, v); C0.stage = 'c'; save(); A.render(); goTo('jcor');
}
function validate() {
  const D = D0(), C0 = D.cur, ex = C0.ex, q = D.seqs.find(x => x.id === C0.q);
  document.querySelectorAll('[data-jcrit]').forEach(x => { C0.crit[+x.dataset.jcrit] = x.checked; });
  const res = J.score(ex, C0.auto, C0.crit, C0.hint); C0.res = res; C0.stage = 'd';
  P().meth = (P().meth || []).concat({ id: ex.id, day: A.KEY(), s: D.s, gen: ex.gen, fam: ex.fam, codes: ex.codes, sc: res.sc, err: res.err, suj: ex.sujet || null, sec: Math.round(C0.acc / 1000), hint: !!C0.hint, at: Date.now(), u: Date.now() }).slice(-600);
  q.done++; if (q.done >= q.n) q.fin = true;
  D.hist = (D.hist || []).concat(ex.gen).slice(-40); D.recent = (D.recent || []).concat(ex.rk).filter(Boolean).slice(-12);
  D.focus = res.err;
  if (res.sc < 0.6 && ex.fam !== 'R' && ex.fam !== 'M') D.reprise = (D.reprise || []).concat({ gen: ex.gen, codes: res.err }).slice(-10);
  save(); A.render(); goTo('jbil');
}
function claudeText(C0, s) {
  const ex = C0.ex, v = C0.v;
  return `Exercice de méthode · ${A.subj(s).nom}\n${J.FAM[ex.fam].l} · ${ex.titre}\n${ex.sujet ? 'Sujet : « ' + ex.sujet + ' »\n' : ''}${(ex.ctx || []).map(r => r[0] + ' :\n' + r[1]).join('\n')}\nConsigne : ${ex.consigne}\n\nMA RÉPONSE\n${(ex.champs || []).map(f => f.l + ' : ' + (v[f.k] || '')).join('\n')}${ex.mode === 'choix' ? '\nChoix : ' + (ex.options[v.pick] || {}).t : ''}${v.just ? '\nJustification : ' + v.just : ''}\n\nCorrige selon la méthodologie de la dissertation de la faculté (fiche L3 2026-2027) et le cours. Ne réécris pas tout : dis précisément ce qui ne va pas, pourquoi, puis pose-moi une seule question de relance sur ma lacune principale, sans me donner la réponse.`;
}

/* ---------- Événements ---------- */
RVJUI.act = async function (a, t) {
  const D = D0();
  switch (a) {
    case 'jr-setup': SETUP = { s: t.dataset.s || defaultSubject(), tpl: 'auto', min: Math.max(240, +P().settings.budget || 0) }; if (D && !t.dataset.force) SETUP = null; A.setView('journee'); window.scrollTo(0, 0); return A.render();
    case 'jr-open': { SETUP = null; RESET = false; const C0 = D && D.cur; if (C0 && C0.stage === 'q') { collect(C0); C0.acc = elapsed(C0); C0.t0 = 0; save(); } A.setView('journee'); window.scrollTo(0, 0); return A.render(); }
    case 'jr-tpl': SETUP.tpl = t.dataset.v; return A.render();
    case 'jr-min': SETUP.min = +t.dataset.v; return A.render();
    case 'jr-build': { const S = SETUP; SETUP = null; build(S.s, S.tpl, S.min); A.toast('Journée composée.'); window.scrollTo(0, 0); return A.render(); }
    case 'jr-cancel': SETUP = null; return A.render();
    case 'jr-reset': RESET = true; return A.render();
    case 'jr-reset0': RESET = false; return A.render();
    case 'jr-reset2': RESET = false; SETUP = { s: D ? D.s : defaultSubject(), tpl: D ? D.tin || 'auto' : 'auto', min: D ? D.min : 240 }; return A.render();
    case 'jr-go': return goSeq(t.dataset.q);
    case 'jr-skip': { const q = D.seqs.find(x => x.id === t.dataset.q); if (q) { q.skip = !q.skip; save(); } return A.render(); }
    case 'jr-hint': D.cur.hint = true; collect(D.cur); save(); return A.render();
    case 'jr-pick': collect(D.cur); D.cur.v.pick = +t.dataset.i; return A.render();
    case 'jr-submit': return submit();
    case 'jr-validate': return validate();
    case 'jr-next': { const q = D.seqs.find(x => x.id === D.cur.q); return newEx(q, D.focus); }
    case 'jr-again': { const q = D.seqs.find(x => x.id === D.cur.q); if (q.fin) q.n++; return newEx(q, D.cur.res.err); }
    case 'jr-claude': { const txt = claudeText(D.cur, D.s); await A.copyText(txt, 'Demande copiée : colle-la dans une conversation du projet L3.'); return; }
    case 'jr-adapt': P().settings.adapt = P().settings.adapt === false; P().goal = null; A.saveP(); A.toast(P().settings.adapt === false ? 'Adaptation désactivée : programme du jour classique.' : 'Adaptation à l’approche des examens activée.'); return A.render();
  }
};
RVJUI.input = function (t) {
  const D = D0(); if (!D || !D.cur) return;
  if (t.dataset.jf) D.cur.v[t.dataset.jf] = t.value;
  if (t.dataset.jsel != null) { D.cur.v.sel = D.cur.v.sel || []; D.cur.v.sel[+t.dataset.jsel] = t.checked; }
  if (t.dataset.jo != null) { D.cur.v.pos = D.cur.v.pos || {}; D.cur.v.pos[+t.dataset.jo] = t.value; }
  if (t.dataset.jcrit != null) D.cur.crit[+t.dataset.jcrit] = t.checked;
  A.saveP();
};
RVJUI.change = function (t) { if (t.dataset.jset === 's' && SETUP) { SETUP.s = t.value; A.render(); return true; } if (t.dataset.jo != null || t.dataset.jsel != null) { RVJUI.input(t); return true; } return false; };
})();
