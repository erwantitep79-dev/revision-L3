/* Révisions — numéros d'articles (V3.7). Dans une matière où ils ne comptent pas, aucune question ne les demande et aucune correction ne les exige ;
   dans une matière où ils comptent, un entraînement va de la règle au numéro. Sans interface en première partie : utilisable dans Node (require) pour les tests. */
(function (root) {
'use strict';
const E = root.RV || (typeof require !== 'undefined' ? require('./engine.js') : null);
const V = {};
/* Plan du Code de procédure civile (cpc.js) : [niveau, intitulé, premier article, dernier article] */
const CPC = root.RVCPC || (typeof require !== 'undefined' ? require('./cpc.js') : []);

/* ---------- Reconnaître une référence : « art. L. 1221-1 C. trav. », « articles 4 et 5 du CPC », « 455 CPC », « C. civ., art. 1103 » ---------- */
const NUM = "(?:[LRDA]\\s?\\.?\\s?(?:O\\s?\\.\\s?)?\\*?\\s?)?\\d{1,4}(?:er\\b)?(?:[-‑–]\\d{1,4})*(?:\\s(?:bis|ter|quater|quinquies)\\b)?";
const CODES = "(?:(?:nouveau |ancien )?[Cc]ode (?:civil|pénal|électoral|rural|du travail|des assurances|de commerce|de la consommation|de la route|de la mutualité|de la propriété intellectuelle|de la sécurité (?:sociale|intérieure)|de l['’]organisation judiciaire|de l['’]environnement|de l['’]urbanisme|de justice administrative|de (?:la )?procédure (?:civile|pénale)|des procédures civiles d['’]exécution|monétaire et financier|général des (?:impôts|collectivités territoriales))|[Cc]\\. ?(?:pr(?:oc)?\\. ?(?:civ|pén|exéc)\\.?(?: ?d['’]exéc\\.?)?|civ|trav|com|conso|cons|assur|ass|pén|mon\\. ?fin|séc\\. ?int|rur|envir|urb)\\.?|N?CPC(?:E|iv)?\\b|COJ\\b|CGCT\\b|CSI\\b|CJA\\b|CSP\\b|CSS\\b|CGI\\b|LPF\\b|CPP\\b|CPI\\b|DDHC\\b|CE[S]?DH\\b|TFUE\\b|TUE\\b|(?:Conv\\. ?|[Cc]onvention )(?:EDH\\b|européenne(?: des droits de l['’]homme)?)|Constitution(?: (?:française )?(?:de|du) (?:4 octobre )?1958)?|Déclaration des droits de l['’]homme(?: et du citoyen)?(?: de 1789)?|C\\.(?=\\s*(?:[);,]|$)))";
const LIEN = "(?:du |de la |de l['’]|des |d['’])?";
const ALINEA = "al(?:inéas?|\\.)\\s*\\d+(?:er)?(?:\\s*(?:et|à)\\s*[1-9](?:er)?(?![\\d-]))?|§\\s*\\d+|\\d+°(?:\\s*(?:,|et|à)\\s*\\d+°)*";
const SUITE = "(?:\\s*,?\\s*(?:" + ALINEA + "|(?:et\\s+(?:suivants|suiv\\.|s\\.)|suivants|s\\.)(?![a-zà-ÿ])))*";
const PASNB = "(?![\\d°])(?!\\s*(?:%|€|ans?\\b|mois\\b|jours?\\b|heures?\\b|minutes?\\b|euros?\\b))";
const liste = sep => NUM + SUITE + "(?:\\s*(?:" + sep + ")\\s*" + NUM + PASNB + SUITE + ")*";
const LISTE = liste(",|;|et|ou|à|puis|[-–]") + "(?:\\s*\\((?:anc(?:ien(?:nement)?|\\.)?|ex|devenu|nouv(?:eau|\\.)?)\\s*(?:art(?:icle|\\.)?\\s*)?" + NUM + "\\))?";
const DATE = "(?<!(?:janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc)[a-zé.]*\\s)";
const REF = new RegExp("(?:" + CODES + ",?\\s+)?(?:(?<![A-Za-zÀ-ÿ])(?:[Ll]['’]|(?:[Ll]es|[Aa]ux|[Dd]es|[Dd]e l['’]|[Àà] l['’])\\s*)?[Aa]rt(?:icles?|s?\\.|s?)\\s*(?:n[°o]\\s*)?(" + LISTE + ")(?:\\s*,?\\s*(?:nouveaux?|anciens?|anc\\.|nouv\\.))?(?:\\s*,?\\s*" + LIEN + CODES + ")?" +
  "|(?<![A-Za-zÀ-ÿ0-9.])((?:[LRD]\\s?\\.?\\s?\\*?\\s?)\\d{1,4}[-‑–]\\d{1,4}(?:[-‑–]\\d{1,4})*(?:\\s*(?:,|et|à)\\s*(?:[LRD]\\s?\\.?\\s?)?\\d{1,4}[-‑–]\\d{1,4}(?:[-‑–]\\d{1,4})*)*" + SUITE + ")(?:\\s*,?\\s*" + LIEN + CODES + ")?" +
  "|(?<![A-Za-zÀ-ÿ0-9.,-])" + DATE + "(" + liste(",|et|à") + ")\\s+" + LIEN + CODES + ")", 'g');
const CODE1 = new RegExp(CODES);
/* Un numéro sans son alinéa : « 1231-1 al. 2 » → « 1231-1 » */
const sansAl = t => t.replace(new RegExp(ALINEA, 'g'), ' ').replace(/\([^)]*\)/g, ' ');
const NUM1 = new RegExp(NUM, 'g');
const net = n => n.replace(/[‑–]/g, '-').replace(/er$/, '').replace(/^([LRDA])\s?\.?\s?(?:O\s?\.\s?)?\*?\s?/, '$1. ').trim();
/* Références d'un texte : position, texte, numéros (« L. 1221-1 ») et code */
const VITE = /\bart|\b[LRD]\s?\.?\s?\*?\s?\d|\d.{0,24}\b(?:C\.|N?CPC|COJ|C[EG]|CS[IPS]\b|CJA|LPF|CP[PI]\b|TF?UE\b|DDHC|Code\b|Const|Conv|Décl)/i;
V.refs = function (t) {
  const o = []; t = String(t == null ? '' : t); if (!/\d/.test(t) || !VITE.test(t)) return o;
  REF.lastIndex = 0; let m;
  while ((m = REF.exec(t))) {
    const l = m[1] || m[2] || m[3]; if (!l) { if (!m[0]) REF.lastIndex++; continue; }
    const c = CODE1.exec(m[0]);
    o.push({ i: m.index, t: m[0], nums: (sansAl(l).match(NUM1) || []).map(net), code: c ? c[0].replace(/\s+/g, ' ') : '' });
  }
  return o;
};
/* Numéro sans sa lettre */
const chiffres = n => n.replace(/^[LRDA]\.\s*/, '').toLowerCase();

/* ---------- Texte sans numéros : seules partent les parenthèses, et la référence en tête ou en fin ---------- */
const sansRef = t => { let o = '', k = 0; V.refs(t).forEach(r => { o += t.slice(k, r.i); k = r.i + r.t.length; }); return o + t.slice(k); };
const VIDE = /^(?:\s|[.,;:–—/-]|<[^>]*>|&nbsp;|\b(?:et|ou|v|cf|voir|anc|nouv|anciens?|nouveaux?|combinés?)\b\.?)*$/i;
const plusRien = t => VIDE.test(sansRef(t));
V.propre = function (t) {
  t = String(t == null ? '' : t); if (!V.refs(t).length) return t;
  let x = t.replace(/\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, (m, d) => {
    if (!V.refs(d).length) return m;
    if (plusRien(d)) return '';
    const r = sansRef(d).replace(/\s+/g, ' ').replace(/([;,:])\s*(?=[;,:])/g, '').replace(/^[\s,;:–—-]+|[\s,;:–—-]+$/g, '').replace(/\s+([,.])/g, '$1');
    return ` (${r})`;
  });
  const a = V.refs(x)[0];
  if (a && a.i === 0) { const m = /^\s*(?:\(\d{4}\)\s*)?(?::|·|—|–)\s*(?=\S)/.exec(x.slice(a.t.length)); if (m) { const r = x.slice(a.t.length + m[0].length); if (!VIDE.test(r)) x = r[0].toUpperCase() + r.slice(1); } }
  const l = V.refs(x), z = l[l.length - 1];
  if (z && z.i > 0 && /^[\s.]*$/.test(x.slice(z.i + z.t.length))) { const m = /\s*(?:[,;·—–:])\s*$/.exec(x.slice(0, z.i)); if (m && !VIDE.test(x.slice(0, m.index))) x = x.slice(0, m.index) + (/\.\s*$/.test(x) && !/\.\s*$/.test(z.t) ? '.' : ''); }
  return VIDE.test(x) || !x.trim() ? t : x.trim();
};

/* ---------- Questions qui ne testent qu'un numéro ---------- */
const PETIT = new Set('le la les l un une des du de d et ou a au aux en par pour sur dans son sa ses leur leurs ce cet cette ces selon article articles art texte textes alinea al code loi est sont se s c il elle prevu prevue prevus pose posee defini definie premier ancien nouveau suivants'.split(' '));
const reste = t => E.words(sansRef(String(t || ''))).filter(w => !PETIT.has(w));
const nuSeul = t => /^\W*(?:[LRD]\s?\.?\s?\*?\s?)?\d{1,4}(?:[-‑–]\d{1,4})*\W*$/.test(String(t || ''));
const demande = q => /\b(?:quel(?:le)?s?|lequel|num[ée]ro|n°)\b[^?]*\bart(?:icles?\b|\.)|\bart(?:icles?\b|\.)[^?]*\b(?:quel|lequel|num[ée]ro)\b/i.test(q || '');
const seul = (t, q) => (V.refs(t).length > 0 && !reste(t).length) || (nuSeul(t) && demande(q));
V.numeroSeul = function (it) {
  if (it.type === 'classement') return it.cats.every(c => seul(c, it.cons)) || seul(it.x, it.cons);
  if (it.type !== 'notion') return false;
  if (seul(it.a, it.q)) return true;
  if (!V.refs(it.a).length) return false;
  const r = reste(it.a).join(' '); return it.l.length > 0 && it.l.every(x => reste(x).join(' ') === r);
};

/* ---------- Mots-clés : un groupe fait de numéros d'articles n'est plus exigé ---------- */
const CODMOT = new Set('art article articles al alinea l r d a c code civ civil trav travail com commerce assur ass assurances cpc cpce coj cgct csi cja ddhc cedh cesdh constitution const convention proc pr procedure civile conso consommation du de la le des'.split(' '));
/* La variante est-elle un numéro cité dans l'élément, et pas un nombre ordinaire de la réponse (« 15 jours ») ? */
function estNumero(v, nums, nombres) {
  const w = E.words(v), d = w.filter(x => /^\d+$/.test(x)); if (!d.length || w.some(x => !/^\d+$/.test(x) && !CODMOT.has(x))) return false;
  const n = d.join(' '); if (d.length === 1 && nombres.has(n)) return false;
  return nums.some(x => { const c = E.words(chiffres(x)); return c.join(' ') === n || (c.length > 1 && c[0] === n && n.length >= 3); });
}
function sansNumeros(spec, nums, texte) {
  const groupes = E.specGroups(spec); if (!groupes.length) return spec;
  const nombres = new Set(E.words(sansRef(String(texte || ''))).filter(x => /^\d+$/.test(x))); let touche = false;
  const g = groupes.map(gr => { const l = Array.isArray(gr) ? gr : [gr], n = l.filter(v => estNumero(v, nums, nombres)); if (!n.length) return gr; touche = true; return n.length === l.length ? null : l.filter(v => !n.includes(v)).concat(n); }).filter(Boolean);
  if (!touche) return spec;
  const p = E.specPol(spec); if (!g.length && !p) return null;
  return p ? [p].concat(g) : g;
}
const textes = it => { const o = []; (function r(v, k) { if (typeof v === 'string') { if (k !== 'id' && k !== 'pack' && k !== 'kw') o.push(v); } else if (Array.isArray(v)) v.forEach(x => r(x, k)); else if (v && typeof v === 'object') Object.keys(v).forEach(x => { if (x !== 'kw') r(v[x], x); }); })(it, ''); return o; };
/* Un élément du cours sans numéro d'article à connaître. Rend le même objet si rien ne change, un nouvel objet si le texte ou la correction change,
   et null si la question ne portait que sur un numéro. L'élément d'origine n'est jamais modifié. */
V.nettoie = function (it) {
  const nums = []; textes(it).forEach(t => V.refs(t).forEach(r => nums.push(...r.nums)));
  if (V.numeroSeul(it)) return null; if (!nums.length) return it;
  const o = Object.assign({}, it), p = V.propre, kw = (s, t) => sansNumeros(s, nums, t);
  if (it.type === 'notion') {
    o.t = p(it.t); o.q = p(it.q); o.a = p(it.a); o.l = it.l.map(p); o.kw = kw(it.kw, it.a);
    const r = reste(it.a).join(' ');
    /* Un leurre qui ne différait que par son numéro n'apprend plus rien */
    if (it.l.length > 2) { const l = o.l.filter((x, i) => !(V.refs(it.l[i]).length && reste(it.l[i]).join(' ') === r)); if (l.length >= 2) o.l = l; }
    if (new Set([o.a].concat(o.l).map(E.norm)).size !== o.l.length + 1) { o.a = it.a; o.l = it.l.slice(); }
    if (it.tr && trouNumero(it, nums)) { delete o.tr; delete o.trA; }
    if (it.vf && vfNumero(it)) { delete o.vf; delete o.vfv; }
  } else if (it.type === 'classement') { o.x = p(it.x); o.cats = it.cats.map(p); if (new Set(o.cats.map(E.norm)).size !== o.cats.length) o.cats = it.cats; }
  else if (it.type === 'conditions') {
    o.q = p(it.q); const c = it.conds.map(x => Object.assign({}, x, { t: p(x.t), kw: kw(x.kw, x.t) })).filter(x => E.specGroups(x.kw).length);
    if (!c.length) return null;
    o.conds = c; if (it.req && it.req >= c.length) delete o.req;
    if (it.exc) { const k = kw(it.exc.kw, it.exc.t); o.exc = E.specGroups(k).length ? Object.assign({}, it.exc, { t: p(it.exc.t), kw: k }) : null; }
  } else if (it.type === 'squelette') o.fields = it.fields.map(f => { const k = kw(f.kw, f.a); return Object.assign({}, f, { kw: k, libre: !!(f.kw && !E.specGroups(k).length) || undefined }); });
  else if (it.type === 'plan') { const n = it.notions.map(x => Object.assign({}, x, { t: p(x.t), kw: kw(x.kw, x.t) })).filter(x => E.specGroups(x.kw).length); o.notions = n; o.sujet = it.sujet; }
  else if (it.type === 'definition') { const k = kw(it.kw, it.d); o.t = p(it.t); if (E.specGroups(k).length) o.kw = k; }
  else if (it.type === 'examen') { const g = it.grille.filter(x => !/^\W*(?:j['’]ai\s+)?(?:bien\s+)?(?:cit|donn|vis|indiqu)\S*\s+(?:(?:tous |toutes )?(?:les|des)|chaque|l['’]|le numéro (?:exact )?d(?:es|e l['’]|['’]))?\s*(?:bons?\s+|numéros? d['’])?articles?\b[^,;]*$/i.test(x)); if (g.length >= 3) o.grille = g.map(p); }
  return o;
};
/* « L'article ___ du Code du travail… » : le mot à trouver est un numéro */
function trouNumero(it, nums) {
  const ph = it.tr.split(/_{3,}/), av = ph[0] || '', ap = ph.slice(1).join(' '), an = new Set(E.words(sansRef(it.a)).filter(x => /^\d+$/.test(x)));
  return (it.trA || []).length > 0 && it.trA.every(x => V.refs(x).length || (nuSeul(x) && (/\b(?:articles?|arts?\.?|[LRD]\.?)\s*$/i.test(av) || new RegExp('^\\s*' + LIEN + CODES).test(ap) || (estNumero(x, nums, an) && /[-‑–]/.test(x)))));
}
/* Vrai ou faux : l'énoncé ne porte que sur l'endroit du texte, ou n'est faux que par son numéro */
function vfNumero(it) {
  const r = V.refs(it.vf); if (!r.length) return false;
  const z = r[r.length - 1], fin = it.vf.slice(z.i + z.t.length).replace(/[\s.!?»"]+$/, '');
  if (!fin && /(?:prévu|posé|défini|énoncé|consacré|codifié|régi|fixé|inscrit|organisé|visé|figure|trouve|résulte|situ|issu)\S*\s+(?:(?:par|à|aux|dans|sur|de|des)\s+)?$/i.test(it.vf.slice(0, z.i))) return true;
  if (it.vfv) return false;
  const ici = new Set(); [it.a, it.e, it.src, it.q, it.t].forEach(t => V.refs(t).forEach(x => x.nums.forEach(n => ici.add(chiffres(n)))));
  return ici.size > 0 && !r.some(x => x.nums.some(n => ici.has(chiffres(n))));
}
/* Le chapitre à lire (noyau, pièges, tableau) : les numéros entre parenthèses partent, les titres aussi */
V.chapitre = c => Object.assign({}, c, { t: V.propre(c.t), noyau: V.propre(c.noyau), pieges: V.propre(c.pieges), tableau: V.propre(c.tableau) });

/* ---------- Matière où les numéros comptent : de la règle au numéro ---------- */
V.PAR = { jour: 8, min: 4 };
const COURTS = [['CPC', /^n?cpc(iv)?$|^code de (la )?procedure civile$|^c pr(oc)? civ$/], ['CPCE', /^cpce$|^code des procedures civiles d'execution$|^c pr(oc)? (civ )?(d'?)?exec$/], ['COJ', /^coj$|^code de l'organisation judiciaire$/], ['C. civ.', /^c civ$|^code civil$/], ['C. trav.', /^c trav$|^code du travail$/], ['C. com.', /^c com$|^code de commerce$/], ['C. assur.', /^c ass(ur)?$|^code des assurances$/], ['C. consom.', /^c cons(o)?$|^code de la consommation$/], ['CEDH', /^ces?dh$|^conv/], ['Constitution', /^const|^c$/], ['DDHC', /^ddhc$|^declaration/]];
const abrege = c => { const n = E.norm(c).replace(/^(nouveau|ancien) /, ''), x = COURTS.find(y => y[1].test(n)); return x ? x[0] : c; };
const cle = r => r.nums.map(chiffres).join('_') + '-' + E.norm(abrege(r.code)).replace(/\W+/g, '');
const cite = r => `Art. ${r.nums.map(n => (n === '1' ? '1er' : n)).join(/\d\s*à\s*(?:[LRD]\s?\.?\s?)?\d/.test(sansAl(r.t)) ? ' à ' : ' et ')}${r.code ? ' ' + abrege(r.code) : ''}`;
/* L'article qui fonde une notion : le premier de sa « source », ou celui qui ouvre l'explication (« Art. 12 CPC : … »). Un article cité en passant n'est pas un fondement,
   et l'article d'une loi ou d'un décret (« Loi du …, art. 2 ») ne veut rien dire sans son texte : on ne fait pas de fiche. */
function fondement(it) {
  const src = String(it.src || ''), r = V.refs(src)[0];
  if (r) { const a = src.lastIndexOf(';', r.i) + 1, b = src.indexOf(';', r.i + r.t.length); return r.code || plusRien(src.slice(a, b < 0 ? src.length : b)) ? r : null; }
  const e = V.refs(it.e)[0]; return e && e.i === 0 && e.code && /^\s*:/.test(it.e.slice(e.t.length)) ? e : null;
}
/* Une fiche par article cité comme source dans le cours. La question montre la règle, jamais le numéro ; les leurres sont les autres articles du cours, les plus proches d'abord,
   sauf ceux que la notion cite aussi : ils seraient justes. */
V.fiches = function (items, s, jour) {
  const m = {};
  items.forEach(it => {
    if (it.s !== s || it.type !== 'notion') return;
    const r = fondement(it); if (!r || r.nums.length > 2) return;
    const dit = new Set(); [it.t, it.q, it.a].forEach(t => V.refs(t).forEach(x => x.nums.forEach(n => dit.add(chiffres(n)))));
    const fuite = r.nums.some(n => dit.has(chiffres(n))), k = cle(r), f = m[k] || (m[k] = { k, r, de: [], tous: [] });
    f.tous.push(it); if (!fuite) f.de.push(it);
  });
  /* « Art. 455 » sans code : même fiche que « Art. 455 CPC » si elle existe */
  Object.keys(m).filter(k => !m[k].r.code).forEach(k => { const x = Object.keys(m).filter(y => y !== k && y.indexOf(k) === 0); if (x.length === 1) { m[x[0]].tous.push(...m[k].tous); m[x[0]].de.push(...m[k].de); delete m[k]; } });
  const l = Object.values(m), val = f => +chiffres(f.r.nums[0]).split('-')[0] + (+(chiffres(f.r.nums[0]).split('-')[1] || 0)) / 1000;
  if (l.length < 4) return [];
  return l.sort((a, b) => val(a) - val(b)).map((f, i) => {
    const it = f.de.length ? f.de[(jour || 0) % f.de.length] : f.tous[0], n = f.r.nums, cites = new Set(n.map(chiffres)); textes(it).forEach(t => V.refs(t).forEach(x => x.nums.forEach(y => cites.add(chiffres(y)))));
    const autres = l.filter(x => x !== f && !x.r.nums.some(y => cites.has(chiffres(y))));
    const pres = autres.map(x => ({ x, d: Math.abs(val(x) - val(f)) + (x.r.code === f.r.code ? 0 : 5000) })).sort((a, b) => a.d - b.d).slice(0, 5).map(y => cite(y.x.r));
    const h = E.norm(it.id + (jour || 0)).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), lr = pres.map((x, j) => [(h * (j + 3)) % 97, x]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    const t0 = V.propre(it.t) || it.t, code = f.r.code ? abrege(f.r.code) : '';
    const o = { id: `art.${s}.${f.k}`, type: 'notion', art: true, s, ch: it.ch, pack: it.pack, src: it.src, de: it.id, notions: f.tous.map(x => x.id), num: val(f), ref: cite(f.r), nums: n.map(chiffres), plage: n.length === 2 && /\d\s*à\s*(?:[LRD]\s?\.?\s?)?\d/.test(sansAl(f.r.t)), cpc: code === 'CPC' || (!code && s === 'pc'), t: t0,
      rq: V.propre(it.q), ra: V.propre(it.a), q: `${V.propre(it.q)} ${V.propre(it.a)}. Quel article ?`, a: cite(f.r), l: lr, e: it.e, kw: null, libre: f.de.length > 0, k: i };
    if (n.length === 1) { o.tr = `${t0} : article ___${code ? ' ' + code : ''}`; o.trA = [n[0]]; }
    return o;
  }).filter(o => o.libre && o.l.length >= 2);
};
/* Numéro écrit de mémoire : seuls les chiffres comptent (« L211-3 », « art. L. 211-3 » ou « 211-3 ») */
V.juste = (txt, it) => E.words(txt).filter(x => /^\d+$/.test(x)).join('-') === chiffres(it.trA[0]).replace(/[^\d-]/g, '');
/* ---------- Code autorisé à l'examen : on ne récite pas un numéro, on le trouve dans son code ---------- */
V.VITE = 60; /* secondes : trouvé en moins d'une minute, c'est acquis */
const rang = x => String(x).split('-').map(Number), comp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
/* Le numéro tapé est-il le bon ? « 126-1 », « 126.1 » ou « 126 1 » ; dans une plage (« 122 à 126 »), tout article de la plage */
V.trouve = function (txt, it) {
  const m = E.words(txt).filter(x => /^\d+$/.test(x)).join('-'); if (!m) return false;
  const nu = it.nums.map(n => n.replace(/[^\d-]/g, ''));
  return nu.includes(m) || (!!it.plage && comp(rang(m), rang(nu[0])) >= 0 && comp(rang(m), rang(nu[1])) <= 0);
};
V.noteCode = (juste, sec) => (!juste ? 1 : sec <= V.VITE ? 3 : 2);
/* Où se trouve un article du Code de procédure civile : livre, titre, chapitre */
V.repere = function (num) {
  const n = rang(String(num).replace(/^\D+/, '')); if (!(n[0] > 0)) return [];
  const o = [];
  CPC.forEach(([niv, t, d, f]) => { const b = rang(f); if (comp(n, rang(d)) >= 0 && (comp(n, b) <= 0 || (b.length === 1 && n[0] === b[0]))) o[niv - 1] = t; });
  return o.filter(Boolean);
};
V.duree = sec => (sec < 60 ? sec + ' s' : Math.floor(sec / 60) + ' min ' + String(sec % 60).padStart(2, '0'));
/* Fiches du jour : celles à revoir, puis les nouvelles dont la règle a déjà été vue (« tout » : sans cette condition) */
V.duJour = function (fiches, P, t, tout) {
  const c = f => P.cards[f.id], vus = f => f.notions.some(i => P.cards[i] && P.cards[i].n);
  const faites = fiches.filter(f => c(f) && c(f).last === t).length, n = tout ? 10 : Math.max(0, V.PAR.jour - faites); if (!n) return [];
  const du = fiches.filter(f => c(f) && c(f).n && c(f).due <= t && c(f).last < t).sort((a, b) => E.recallAt(c(a), t) - E.recallAt(c(b), t));
  const neuves = fiches.filter(f => !(c(f) && c(f).n)), pretes = neuves.filter(vus), l = du.concat(pretes, tout ? neuves.filter(f => !vus(f)) : []);
  if (tout && l.length < n) l.push(...fiches.filter(f => !l.includes(f)).sort((a, b) => E.recallAt(c(a), t) - E.recallAt(c(b), t)));
  return l.slice(0, n);
};
V.etat = (fiches, P) => { const c = f => P.cards[f.id]; return { n: fiches.length, vues: fiches.filter(f => c(f) && c(f).n).length, sues: fiches.filter(f => c(f) && E.level(c(f)) >= 2 && c(f).g !== 1).length }; };
/* Cas pratique d'une matière où les numéros comptent : la règle attend son article, si le corrigé en donne un */
V.exige = function (it) {
  if (it.type !== 'squelette') return it;
  const f = it.fields.find(x => x.k === 'regle'); if (!f) return it;
  const n = [].concat(...V.refs(f.a).map(r => r.nums)); if (!n.length) return it;
  if (E.specGroups(f.kw).some(g => (Array.isArray(g) ? g : [g]).some(v => estNumero(v, n, new Set())))) return it;
  const alt = [].concat(...n.map(x => ['art ' + chiffres(x), chiffres(x)]));
  return Object.assign({}, it, { fields: it.fields.map(x => (x === f ? Object.assign({}, f, { kw: (E.specPol(f.kw) ? [E.specPol(f.kw)] : []).concat(E.specGroups(f.kw), [alt]) }) : x)) });
};

/* La réponse écrite donne-t-elle le numéro ? null si le cours n'en cite pas */
V.cite = function (txt, src) {
  const n = [].concat(...V.refs(src).map(r => r.nums)); if (!n.length) return null;
  const w = ' ' + E.words(txt).join(' ') + ' '; return n.some(x => w.includes(' ' + E.words(chiffres(x)).join(' ') + ' '));
};

/* ---------- Interface : branchée sur app.js par RVART.init(api) ---------- */
let A = null, VOIR = {}; V.init = api => { A = api; };
const e = x => A.esc(x), fichesDe = s => (A.C.art && A.C.art.fiches[s]) || [];
const vite = (l, P) => l.filter(f => P.cards[f.id] && P.cards[f.id].g === 3).length;
/* Question « trouve-le dans ton code » : le chrono de la question tourne dans l'en-tête du round */
V.codeHtml = function (en) {
  const it = en.it, st = en.st;
  let h = `<div class="kind">Trouve-le dans ton code</div><div class="q">${V.regle(it)}Quel article ?</div>`;
  if (!en.done) return h + `<input id="ans" class="field" inputmode="decimal" autocomplete="off" placeholder="Le numéro trouvé" value="${e(st.draft || '')}"><p class="tiny soft" style="margin-top:6px">Code papier ouvert. Choisis d'abord le livre et le titre, puis feuillette. ${V.VITE} secondes au plus. 126-1 se tape 126.1.</p>`;
  const ok = !!st.typed && V.trouve(st.typed, it), ou = it.cpc ? V.repere(it.nums[0]) : [];
  h += `<div class="fb ${en.g === 3 ? 'good' : en.g === 2 ? 'mid' : 'bad'}"><span class="verdict">${en.g === 3 ? `Trouvé en ${V.duree(st.sec)}` : en.g === 2 ? `Trouvé, mais trop lent : ${V.duree(st.sec)}` : st.typed ? 'Ce n\'est pas celui-là' : 'Pas trouvé'}</span><span class="ans">${e(it.a)}</span>${st.typed && !ok ? `<span>Ta réponse : « ${e(st.typed)} »</span>` : ''}${ou.length ? `<span class="na-o"><b>Où il est :</b> ${ou.map(e).join(' › ')}</span>` : ''}${it.e ? `<span>${e(it.e)}</span>` : ''}${V.source(it)}</div>`;
  if (en.g === 1) h += `<p class="tiny soft" style="margin-top:8px">Ton code à jour dit autre chose que l'appli ? C'est le code qui a raison : touche « Signaler une erreur ».</p>`;
  return h;
};
/* La règle d'une fiche, sans son numéro */
V.regle = it => `<span class="na-q">${e(it.rq)}</span><span class="na-r">${e(it.ra)}</span>`;
/* La source sous une correction : mise en avant quand le numéro compte */
V.source = function (it) {
  const r = A.regle(it.s) === 'oui' ? V.refs(it.src) : [], t = [it.t, it.src].filter(Boolean).join(' · ');
  if (!r.length || it.art) return t ? `<span class="src">${e(t)}</span>` : '';
  return `<span class="src">${it.t ? e(it.t) + ' · ' : ''}${A.qcm(it.s) ? '' : 'À citer : '}<b class="na-n">${e(it.src)}</b></span>`;
};
V.section = function (s) {
  if (A.regle(s) !== 'oui') return ''; const l = fichesDe(s); if (!l.length) return '';
  const P = A.P, x = V.etat(l, P), jour = V.duJour(l, P, E.today()).length, code = A.code(s), bon = code ? vite(l, P) : x.sues;
  const prevu = jour >= V.PAR.min ? `${jour} sont prévus aujourd'hui dans ton programme.` : `Le programme t'en donne jusqu'à ${V.PAR.jour} par jour, une fois la règle vue.`;
  let h = `<h2 id="art">${code ? 'Trouver dans le code' : 'Articles à connaître'}</h2><div class="card"><div class="row sb small"><span>${code ? 'Trouvés en moins d\'une minute' : 'Numéros sus'}</span><b>${bon} / ${x.n}</b></div>${A.bar(bon / x.n * 100, 'ok')}<p class="small mut" style="margin:10px 0 0">${code ? 'Le code est autorisé à l\'examen : inutile de réciter les numéros. Prends ton code papier : on te donne la règle, le chrono tourne, tu trouves l\'article.' : 'Dans cette matière, le numéro compte. On te donne la règle, tu trouves l\'article.'} ${prevu}</p><div class="grid2" style="margin-top:12px"><button class="btn" data-at="go" data-s="${e(s)}">S'entraîner · ${A.pl(Math.min(10, x.n), 'article')}</button><button class="btn ghost" data-at="voir" data-s="${e(s)}" aria-expanded="${!!VOIR[s]}">${VOIR[s] ? 'Fermer la liste' : 'Voir la liste'}</button>${l.some(f => f.cpc) ? `<button class="btn ghost" data-at="plan" data-s="${e(s)}" aria-expanded="${!!VOIR['plan' + s]}">${VOIR['plan' + s] ? 'Fermer le plan' : 'Plan du code'}</button>` : ''}</div>`;
  if (VOIR[s]) h += `<div class="na-l">${l.map(f => { const c = P.cards[f.id], n = c && c.n ? ((code ? c.g === 3 : E.level(c) >= 2 && c.g !== 1) ? 'ok' : 'mid') : ''; return `<div><b>${e(f.a.replace(/^Art\.\s*/, ''))}</b><span>${e(f.t)}</span><i class="${n}" title="${n === 'ok' ? 'su' : n ? 'à consolider' : 'pas encore vu'}"></i></div>`; }).join('')}</div>`;
  if (VOIR['plan' + s]) h += `<div class="na-p">${CPC.filter(r => r[0] <= 2).map(([niv, t, d, f]) => `<div class="n${niv}"><span>${e(t)}</span><b>${e(d === f ? d : d + ' à ' + f)}</b></div>`).join('')}</div>`;
  h += `<div class="na-g"><button class="btn quiet" data-at="code" data-s="${e(s)}">${code ? 'Pas de code à l\'examen : les réciter' : 'Le code est autorisé à l\'examen'}</button></div>`;
  return h + '</div>';
};
/* Page de la matière : ce que l'appli fait des numéros, et comment changer d'avis */
V.gestion = function (s) {
  const r = A.regle(s); if (!r) return ''; const n = ((A.C.art.cote || {})[s] || []).length;
  return `<div class="na-g"><span class="small mut">${r === 'oui' ? `Numéros d'articles : ils comptent ici.${A.qcm(s) ? " L'examen est un QCM : les questions gardent leurs articles, sans exercice à part." : fichesDe(s).length ? '' : " Ce cours n'en cite pas assez en source pour créer l'entraînement."}` : `Numéros d'articles : jamais demandés ici.${n ? ` ${A.pl(n, 'question')} mise${n > 1 ? 's' : ''} de côté, sans rien effacer.` : ''}`}</span><button class="btn ghost" data-at="regle" data-s="${e(s)}">${r === 'oui' ? 'Ne plus les demander' : 'Les faire compter'}</button></div>`;
};
V.reglages = function (l) {
  if (!l.length || !A.regle(l[0].id)) return '';
  return `<div class="card"><h3 style="margin-top:0">Numéros d'articles</h3><p class="small mut" style="margin:0 0 10px">Choisis les matières où ils comptent. Ailleurs, aucune question ne les demande et aucune correction ne les exige.</p><div class="chips na-c" role="group" aria-label="Matières où les numéros comptent">${l.map(x => `<button data-at="regle" data-s="${e(x.id)}" aria-pressed="${A.regle(x.id) === 'oui'}">${e(x.court)}</button>`).join('')}</div></div>`;
};
V.clic = function (t) {
  const a = t.dataset.at, s = t.dataset.s, y = window.scrollY;
  if (a === 'go') return A.entraine(s);
  if (a === 'voir' || a === 'plan') { const k = a === 'voir' ? s : 'plan' + s; VOIR[k] = !VOIR[k]; A.render(); return window.scrollTo(0, y); }
  if (a === 'code') { A.changeCode(s, !A.code(s)); return window.scrollTo(0, y); }
  if (a === 'regle') { const oui = A.regle(s) !== 'oui'; A.change(s, oui); A.toast(oui ? `Les numéros comptent en ${A.court(s)}.` : `Plus aucun numéro demandé en ${A.court(s)}.`); return window.scrollTo(0, y); }
};

if (typeof module !== 'undefined' && module.exports) module.exports = V; else root.RVART = V;
})(typeof self !== 'undefined' ? self : this);
