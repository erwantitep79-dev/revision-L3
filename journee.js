/* Révisions — journées types (V3.0), sans interface : exercices de méthode, correction, profil d'erreurs, programme de la journée.
   Règles tirées de la fiche « Méthodologie de la dissertation » de la faculté (L3, 2026-2027) et de la fiche du cas pratique.
   Aucun contenu juridique ici : les sujets, problématiques et plans viennent de la banque de l'appli (contenu chiffré). */
(function (root) {
'use strict';
const E = root.RV || (typeof require !== 'undefined' ? require('./engine.js') : null);
const J = {};
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const W = s => E.words(s || '');
const STOP = new Set('le la les l un une des de du d et ou a au aux en par pour sur dans sa son ses leur leurs ce cet cette ces qui que quoi dont est sont se s n ne pas plus avec sans entre comme selon sous vers chez y il elle ils elles on lui tout tous toute toutes quel quelle quels quelles'.split(' '));
J.terms = s => [...new Set(W(s).filter(w => w.length >= 3 && !STOP.has(w)))];
/* mêmes termes, tels qu'écrits dans le sujet (accents compris), pour l'affichage */
J.termsShow = s => { const seen = new Set(); return String(s || '').split(/[^A-Za-zÀ-ÿœŒæÆ0-9]+/).filter(w => { const n = W(w)[0]; if (!n || n.length < 3 || STOP.has(n) || seen.has(n)) return false; seen.add(n); return true; }); };
const has = (txt, w) => { const X = W(txt); return X.some(x => x.indexOf(w.slice(0, Math.max(4, Math.min(w.length, 7)))) === 0); };
const share = (txt, terms) => terms.length ? terms.filter(w => has(txt, w)).length / terms.length : 0;

/* ---------- Codes d'erreur (mêmes clés que les priorités des corrections de Claude quand elles existent) ---------- */
J.CODES = {
  def: 'Définition des termes du sujet', mot: 'Ce que le sujet demande (les petits mots)', enj: 'Enjeux du sujet', hs: 'Hors-sujet et pièges', delim: 'Délimitation justifiée',
  spec: 'Tension juridique du sujet', pb: 'Problématique', idee: 'Idées directrices', plan: 'Plan descriptif ou déséquilibré', titres: 'Intitulés juridiques et précis',
  acc: 'Accroche', ctx: 'Contexte du sujet', intro: "Architecture de l'introduction", ann: 'Justification et annonce du plan', trans: 'Chapeaux et transitions',
  demo: 'Démontrer au lieu d’affirmer', refs: 'Références exactes', redac: 'Rédaction juridique', meth: 'Règles de la fiche de méthode',
  qual: 'Qualification des faits', probl: 'Problème de droit', regle: 'Règle et texte', cond: 'Conditions de la règle', exc: 'Exception ou limite', syl: 'Ordre du raisonnement'
};
J.FAM = {
  A: { l: 'Analyse du sujet', obj: 'Lire chaque mot du sujet : termes, petits mots, enjeux, pièges.', m: 6 },
  B: { l: 'Délimitation et problématisation', obj: 'Dire ce qui entre et ce qui sort, trouver la tension, poser la problématique.', m: 6 },
  C: { l: 'Construction du plan', obj: 'Deux idées qui répondent à la problématique, des titres juridiques, un plan équilibré.', m: 8 },
  D: { l: 'Introduction', obj: 'Accroche, définitions, délimitation, contexte, intérêt, problématique, annonce du I et du II.', m: 7 },
  E: { l: 'Rédaction juridique', obj: 'Chapeaux, transitions, démonstration appuyée sur une source.', m: 7 },
  F: { l: 'Évaluation et correction', obj: 'Repérer les erreurs de méthode dans des plans et des introductions, et justifier.', m: 5 },
  K: { l: 'Méthode du cas pratique', obj: 'Problème de droit, règle et texte, conditions, exception, ordre du syllogisme.', m: 5 },
  M: { l: 'Consolidation : règles de méthode', obj: 'Fixer les règles de la fiche de la faculté, sans regarder.', m: 1.5 },
  R: { l: 'Reprise des lacunes', obj: 'Refaire, sur un autre sujet, les exercices ratés aujourd’hui.', m: 6 },
  /* familles ciblées : une sélection de générateurs d'autres familles */
  PB: { l: 'Problématiques à la chaîne', obj: 'Trouver la tension, poser la problématique, la comparer à d’autres et dire pourquoi elle est meilleure.', m: 5, gens: ['B2', 'B3', 'B4'] },
  PL: { l: 'Plans à la chaîne', obj: 'Idées directrices, plan en deux parties et deux sous-parties, diagnostic de plans défectueux, plans rendus dynamiques.', m: 7, gens: ['C1', 'C2', 'C3', 'C4', 'F2', 'F3'] }
};

/* ---------- Contrôles automatiques : chacun dit ce qu'il vérifie et pourquoi il échoue ---------- */
const DESCR = /^(la notion|le regime|les conditions|les effets|la definition|le domaine|le principe|les exceptions?|les caracteres|la portee|l exception|la mise en oeuvre)\b/;
const BANAL = ['depuis toujours', 'depuis la nuit des temps', 'de tout temps', 'de nos jours', 'aujourd hui plus que jamais', 'depuis des siecles'];
const EVID = ['il est evident', 'bien entendu', 'evidemment', 'il va de soi', 'bien sur', 'forcement', 'nul doute'];
const LIAIS = ['mais', 'donc', 'or', 'car', 'certes', 'cependant', 'neanmoins', 'toutefois', 'pourtant', 'en effet', 'ainsi', 'des lors', 'partant', 'par consequent'];
const ART = /^(le|la|les|l|un|une|des|du|de)\b/;
const nw = s => W(s).length;
const hasPhrase = (txt, ph) => (' ' + E.norm(txt).replace(/'/g, ' ') + ' ').indexOf(' ' + ph + ' ') >= 0;
J.CHECKS = {
  termes: (v, a) => { const miss = a.terms.filter(w => !has(v.r, w)); return { ok: miss.length <= Math.floor(a.terms.length * 0.2), l: 'Tous les termes du sujet sont relevés', why: miss.length ? 'Absents de ta liste : ' + miss.map(w => J.termsShow(a.sujet).find(x => W(x)[0] === w) || w).join(', ') + '.' : '' }; },
  une_q: (v, a) => { const n = (String(v[a.f] || '').match(/\?/g) || []).length; return { ok: n <= 1, l: 'Une seule question, pas une liste', why: n > 1 ? `${n} points d'interrogation : garde une seule question directrice.` : '' }; },
  non_descr: (v, a) => { const x = E.norm(v[a.f]); const bad = /^(quel(le)?s? (est|sont) (le|la|les) (regime|definition|conditions|effets|regles)|qu ?est ce que|comment (se )?defini)/.test(x.replace(/'/g, ' ')); return { ok: !bad, l: 'Problématique non descriptive', why: bad ? 'Elle demande une description (régime, définition) : elle doit appeler une démonstration.' : '' }; },
  terme: (v, a) => { const ok = a.terms.some(w => has(v[a.f], w)); return { ok, l: 'Elle reprend les termes du sujet', why: ok ? '' : 'Aucun terme du sujet n’y figure : risque de hors-sujet.' }; },
  long: (v, a) => { const n = nw(v[a.f]); return { ok: n >= a.min && n <= a.max, l: `Longueur tenue (${a.min} à ${a.max} mots)`, why: n < a.min ? `${n} mots : trop court pour être précis.` : n > a.max ? `${n} mots : trop long, resserre.` : '' }; },
  banal: (v, a) => { const b = BANAL.filter(p => hasPhrase(v[a.f], p)); return { ok: !b.length, l: 'Pas de banalité d’ouverture', why: b.length ? 'La fiche proscrit « ' + b.join(' », « ') + ' ».' : '' }; },
  titres: v => { const k = ['I', 'IA', 'IB', 'II', 'IIA', 'IIB'].filter(x => v[x] != null && String(v[x]).trim()); const bad = k.filter(x => { const t = E.norm(v[x]).replace(/'/g, ' '); return DESCR.test(t) && nw(v[x]) <= 4; }); return { ok: !bad.length, l: 'Intitulés précis (pas « le principe », « la notion », « le régime »)', why: bad.length ? 'Trop vagues : ' + bad.map(x => x.replace(/^(I+)([AB])$/, '$1. $2')).join(', ') + '. La fiche proscrit « I. Le principe, II. Les exceptions ».' : '' }; },
  compact: v => { const k = ['I', 'IA', 'IB', 'II', 'IIA', 'IIB'].filter(x => v[x] && nw(v[x]) > 15); return { ok: !k.length, l: 'Titres compacts (une ligne)', why: k.length ? 'Trop longs : ' + k.join(', ') + '.' : '' }; },
  parallele: v => { const k = ['I', 'IA', 'IB', 'II', 'IIA', 'IIB'].filter(x => v[x] && String(v[x]).trim()); const art = k.map(x => ART.test(E.norm(v[x]).replace(/'/g, ' '))); const same = art.every(b => b === art[0]); const r = (x, y) => !v[x] || !v[y] || Math.max(nw(v[x]), nw(v[y])) <= 2 * Math.max(1, Math.min(nw(v[x]), nw(v[y]))) + 1; const ok = same && r('I', 'II') && r('IA', 'IB') && r('IIA', 'IIB'); return { ok, l: 'Titres qui se répondent (même construction, longueurs voisines)', why: ok ? '' : !same ? 'Certains titres commencent par un article, d’autres non : la fiche demande qu’ils se répondent.' : 'Un titre fait plus du double de son vis-à-vis : déséquilibre apparent.' }; },
  mentionne: (v, a) => { const miss = a.parts.filter(p => !p.terms.some(w => has(v[a.f], w))); return { ok: !miss.length, l: a.l, why: miss.length ? 'Rien ne renvoie à ' + miss.map(p => p.n).join(' ni à ') + '.' : '' }; },
  liaison: (v, a) => { const ok = LIAIS.some(p => hasPhrase(v[a.f], p)); return { ok, l: 'Un mot de liaison logique', why: ok ? '' : 'Ajoute un lien logique : mais, donc, or, car, certes, toutefois, en effet…' }; },
  /* a.art : 'oui' = le numéro d'article compte, 'non' = il ne compte pas (une source nommée suffit), sinon article ou arrêt daté */
  source: (v, a) => { const x = E.norm(v[a.f]);
    if (a.art === 'non') { const ok = /\b(code|loi|lois|ordonnance|edit|decret|constitution|declaration|convention|directive|reglement|institutes?|digeste|coutumes?|droit romain|droit canonique|jurisprudence|doctrine|arrets?|cour|conseil|cass|civ|com|soc|crim)\b|\b(1\d|20)\d\d\b/.test(x) || /[a-zà-ÿ,;:(«] ?[A-ZÀ-Þ][a-zà-ÿ]{2,}/.test(String(v[a.f] || '')); return { ok, l: 'Une source nommée (texte, arrêt, auteur ou date)', why: ok ? '' : 'Ni texte, ni arrêt, ni auteur, ni date : l’idée reste une affirmation.' }; }
    if (a.art === 'oui') { const ok = /\b(art|article)s? ?[lrd]? ?\d/.test(x) || /\b\d{1,4}( \d{1,3})? (du )?(cpc|coj|c civ|code)\b/.test(x); return { ok, l: 'Le numéro de l’article est donné', why: ok ? '' : 'Aucun numéro d’article : dans cette matière, il compte.' }; }
    const ok = /\b(art|article)s? ?[lrd]? ?\d/.test(x) || /\b(cass|civ|com|soc|crim|ce|cons)\b.*\b(19|20)\d\d\b/.test(x) || /\b\d{1,2} (janv|fevr|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec)\w* (19|20)\d\d\b/.test(x); return { ok, l: 'Une source exacte (article, arrêt daté)', why: ok ? '' : 'Aucun article ni arrêt daté : l’idée reste une affirmation.' }; },
  evid: (v, a) => { const b = EVID.filter(p => hasPhrase(v[a.f], p)); return { ok: !b.length, l: 'Pas d’affirmation donnée pour évidente', why: b.length ? '« ' + b.join(' », « ') + ' » remplace une démonstration.' : '' }; },
  question: (v, a) => { const ok = E.isQuestion(v[a.f]); return { ok, l: 'Posé sous forme de question', why: ok ? '' : 'Le problème de droit se formule comme une question.' }; },
  kw: (v, a) => { const g = E.kwGrade(v[a.f] || '', a.spec); return { ok: g.g === 3, half: g.g === 2, l: a.l, why: g.g === 3 ? '' : g.g === 2 ? 'Incomplet : il manque une partie des éléments attendus.' : 'Les éléments attendus n’y sont pas.' }; },
  pas_ab: (v, a) => { const x = String(v[a.f] || ''); const bad = /\(\s*[AB]\s*\)|\b[AB]\s*[).]\s|sous[- ]parties?/i.test(x); return { ok: !bad, l: 'Seuls le I et le II sont annoncés', why: bad ? 'La fiche : dans l’introduction, on n’annonce que les I et II, pas les A et B.' : '' }; }
};

/* ---------- Règles de la fiche, pour la consolidation (QCM) ---------- */
const RULES = [
  ['Que doit faire une dissertation, selon la fiche de la faculté ?', 'Répondre à toute la question posée, et rien qu’à elle', ['Montrer au correcteur tout ce que l’on sait du cours', 'Exposer le régime complet de la notion du sujet', 'Donner son opinion personnelle sur la question']],
  ['Quel temps la fiche conseille-t-elle pour comprendre le sujet ?', '10 à 15 minutes', ['1 minute, pour garder du temps', 'Une heure entière', 'Aucun : on comprend en rédigeant']],
  ['Quel est le séquençage de la fiche pour une épreuve de 3 heures ?', '1 h de préparation, 30 min d’intro, 1 h 15 de rédaction, 15 min de relecture', ['30 min de préparation, 2 h de rédaction, 30 min de relecture', '1 h 30 de plan et 1 h 30 de rédaction sans relecture', '15 min de préparation et le reste en rédaction']],
  ['Un plan « I. Le principe / II. Les exceptions » est…', 'Trop vague : la fiche le proscrit', ['Le plan conseillé en droit', 'Acceptable s’il est équilibré', 'Obligatoire pour une notion']],
  ['Le plan « avant / après » une réforme est…', 'Souvent proscrit : c’est une grille de lecture, pas un plan', ['Le meilleur plan pour un sujet d’actualité', 'Imposé dès qu’une réforme existe', 'Toujours accepté s’il est daté']],
  ['Quand un plan est-il déséquilibré, selon la fiche ?', 'Quand une partie est deux fois plus volumineuse que l’autre', ['Quand il a deux sous-parties par partie', 'Quand les titres commencent par un article', 'Quand le II contient des exceptions']],
  ['Que fait-on d’un sujet « comparer X et Y » ?', 'Ressemblances puis différences, jamais X dans le I et Y dans le II', ['X dans le I, Y dans le II', 'Une partie par notion, puis une conclusion commune', 'Un plan en quatre parties']],
  ['Dans l’introduction, que doit annoncer le plan ?', 'Seulement le I et le II', ['Le I, le II et toutes les sous-parties', 'Seulement le A du I', 'Rien : le plan apparaît dans les titres']],
  ['Quelle accroche la fiche écarte-t-elle ?', '« Depuis la nuit des temps… »', ['Une citation réelle liée au sujet', 'Une donnée sociale ou statistique', 'Une phrase de ta composition liée au sujet']],
  ['Que doit contenir un chapeau ?', 'L’annonce des sous-parties qui suivent', ['La conclusion de la partie', 'La problématique reformulée', 'Les références de la partie']],
  ['Où place-t-on une transition ?', 'Entre le A et le B, et à la fin du I', ['Uniquement avant la conclusion', 'Au début de chaque titre', 'Nulle part : elle est facultative']],
  ['Quelle part de la copie l’introduction occupe-t-elle environ ?', 'Un tiers du volume total', ['Quelques lignes seulement', 'La moitié de la copie', 'Un dixième du volume']],
  ['La conclusion, selon la fiche…', 'Est facultative et brève, et ouvre au-delà du sujet', ['Est obligatoire et reprend tout le plan', 'Traite les points oubliés dans le I et le II', 'Contient une seconde problématique']],
  ['Les intitulés du plan doivent être…', 'Juridiques, précis, compacts et se répondre entre eux', ['Longs, pour tout expliquer', 'Des phrases avec un verbe conjugué', 'Les titres des chapitres du cours']],
  ['La problématique peut-elle être affirmative ?', 'Oui : la fiche admet la forme interrogative ou affirmative', ['Non, jamais', 'Seulement en cas pratique', 'Seulement si le sujet est une question']],
  ['Que faut-il faire d’un sujet « avantages et inconvénients de… » ?', 'Ne pas reprendre la division telle quelle : un thème par partie, avantages et inconvénients dans chacune', ['I. Les avantages, II. Les inconvénients', 'Ne traiter que les avantages', 'Un plan en trois parties']],
  ['Les abréviations dans la copie…', 'Sont refusées, sauf si l’expression est écrite en entier une première fois', ['Sont libres', 'Sont recommandées pour gagner du temps', 'Sont admises seulement dans les titres']]
];

/* ---------- Matériau : la banque de l'appli (sujets, problématiques, plans de référence, squelettes) ---------- */
J.pool = function (src) {
  const by = {}, key = s => E.norm(s);
  (src.sujets || []).forEach(x => { if (x && x.s) by[key(x.s)] = { s: x.s, t: x.t || '', pb: x.pb || '', chs: x.chs || [], from: 'banque' }; });
  (src.plans || []).forEach(p => { if (!p || !p.sujet) return; const k = key(p.sujet), o = by[k] || (by[k] = { s: p.sujet, t: '', pb: '', chs: p.ch ? [p.ch] : [], from: 'plan' }); o.plan = p.ref; o.notions = (p.notions || []).map(n => n.t).filter(Boolean); o.pieges = p.pieges || []; if (!o.pb) o.pb = p.ref.pb; });
  return Object.values(by);
};
const withPlan = pool => pool.filter(x => x.plan && x.plan.I && x.plan.II);
const subOf = (x, pool, recent) => { const q = pool.filter(y => !recent.has(E.norm(y.s))); return q.length ? q : pool; };
const descrPlan = () => ({ I: 'La notion', IA: 'La définition', IB: 'Les caractères', II: 'Le régime', IIA: 'Les conditions', IIB: 'Les effets' });
const planTxt = p => `I. ${p.I}\n   A. ${p.IA || '…'}\n   B. ${p.IB || '…'}\nII. ${p.II}\n   A. ${p.IIA || '…'}\n   B. ${p.IIB || '…'}`;
const pt = (n, t) => ({ n, terms: J.terms(t) });
const CRIT_PLAN = [['Ma problématique (ou celle donnée) trouve sa réponse dans le I et le II.', 'idee'], ['Mes titres répondent au sujet : ce ne sont pas des titres de chapitres du cours.', 'titres'], ['Le II ne reprend pas ce que dit le I.', 'plan'], ['Les deux parties pèseraient à peu près autant.', 'plan']];

/* Chaque générateur reçoit (x : sujet tiré, ctx) et renvoie un exercice ; need : ce qu'il faut dans la banque */
const G = {};
G.A1 = { fam: 'A', codes: ['def', 'mot'], need: 'sujet', make: x => ({ titre: 'Les termes du sujet', consigne: 'Relève les termes importants du sujet, petits mots compris, puis donne pour chacun son sens juridique en quelques mots.', mode: 'ecrit', champs: [{ k: 'r', l: 'Un terme par ligne : terme, puis son sens juridique', rows: 6 }], indice: 'Les noms d’abord, puis les « petits mots » : et, ou, de, l’article défini ou indéfini, la ponctuation. La fiche : chaque mot du sujet a son importance.', checks: [{ k: 'termes', terms: J.terms(x.s), sujet: x.s }], crit: [['Chaque terme a un sens juridique (une notion du cours), pas le sens courant.', 'def'], [/\b(et|ou)\b|\?/.test(x.s) ? `Le sujet contient ${/\?/.test(x.s) ? 'un point d’interrogation' : /\bet\b/.test(x.s) ? '« et »' : '« ou »'} : j’ai dit ce que ce mot impose.` : 'J’ai relevé ce que l’article ou le pluriel impose (une notion, un ensemble de cas).', 'mot']], ref: [['Termes que l’appli repère', J.termsShow(x.s).join(', ')]].concat(x.t ? [['Tension du sujet (banque)', x.t]] : []) }) };
G.A2 = { fam: 'A', codes: ['mot', 'spec'], need: 'sujet', make: x => ({ titre: 'Ce que le sujet demande', consigne: 'En une ou deux phrases : quelle question se cache derrière l’intitulé ?', mode: 'ecrit', champs: [{ k: 'r', l: 'Ta reformulation', rows: 3 }], indice: 'Ne décris pas le thème : cherche ce qui fait débat, deux exigences qui s’opposent.', checks: [{ k: 'terme', f: 'r', terms: J.terms(x.s) }, { k: 'long', f: 'r', min: 8, max: 60 }], crit: [['Ma reformulation pose une question, pas un thème.', 'mot'], ['Elle garde tout le sujet, sans y ajouter de notion voisine.', 'delim'], ['Elle fait apparaître une tension, pas une simple description.', 'spec']], ref: [['Tension du sujet (banque)', x.t], ['Problématique de référence', x.pb]].filter(r => r[1]) }) };
G.A3 = { fam: 'A', codes: ['hs', 'delim'], need: 'sujet', make: x => ({ titre: 'Pièges et hors-sujets', consigne: 'Donne deux développements qui seraient hors sujet, ou deux pièges du sujet, et dis pour chacun pourquoi.', mode: 'ecrit', champs: [{ k: 'h1', l: 'Premier piège et pourquoi', rows: 2 }, { k: 'h2', l: 'Second piège et pourquoi', rows: 2 }], indice: 'Pense à la notion voisine qu’on confond avec celle du sujet, au plan chronologique, au cours récité en entier.', checks: [], crit: [['J’ai nommé des développements précis, pas des généralités.', 'hs'], ['Pour chacun, j’ai dit pourquoi il sort du sujet (notion voisine, période, champ).', 'delim'], ['Aucun des deux n’est en réalité au cœur du sujet.', 'hs']], ref: [['Tension du sujet (banque)', x.t], ['Pièges relevés dans la banque', (x.pieges || []).join(' · ')]].filter(r => r[1]) }) };
G.A4 = { fam: 'A', codes: ['enj'], need: 'sujet', make: x => ({ titre: 'Les enjeux du sujet', consigne: 'Donne un enjeu théorique et un enjeu pratique du sujet.', mode: 'ecrit', champs: [{ k: 'th', l: 'Enjeu théorique (notion, qualification, principe)', rows: 2 }, { k: 'pr', l: 'Enjeu pratique (qui gagne, qui perd, concrètement)', rows: 2 }], indice: 'La fiche classe l’intérêt du sujet en perspective théorique, pratique, historique et de droit comparé.', checks: [], crit: [['L’enjeu théorique touche une notion, une qualification ou un principe.', 'enj'], ['L’enjeu pratique dit ce qui change pour les parties.', 'enj'], ['Les deux enjeux se rattachent à la tension du sujet.', 'spec']], ref: [['Tension du sujet (banque)', x.t]].filter(r => r[1]) }) };
G.B1 = { fam: 'B', codes: ['delim'], need: 'sujet', make: x => ({ titre: 'Dedans, dehors', consigne: 'Dis ce qui entre dans le sujet, puis ce qui en est exclu et pourquoi.', mode: 'ecrit', champs: [{ k: 'in', l: 'Ce qui entre dans le sujet', rows: 3 }, { k: 'out', l: 'Ce qui en est exclu, et pourquoi', rows: 3 }], indice: 'La fiche : ne rien laisser de côté de ce qui est dans le sujet, ne rien traiter de ce qui est dehors. Dis clairement ce que tu ne traiteras pas et pourquoi.', checks: [{ k: 'terme', f: 'in', terms: J.terms(x.s) }], crit: [['Chaque exclusion est justifiée, pas seulement annoncée.', 'delim'], ['Je n’exclus rien que le sujet demande (sinon : sujet amputé).', 'delim'], ['J’ai pensé au champ (quels contrats, quelles parties) et au temps (droit applicable).', 'delim']], ref: [['Leçons de la banque pour ce sujet', (x.chs || []).join(', ')], ['Tension du sujet (banque)', x.t]].filter(r => r[1]) }) };
G.B2 = { fam: 'B', codes: ['spec'], need: 'tension', make: x => ({ titre: 'La tension juridique', consigne: 'En une phrase : quelles deux exigences s’opposent dans ce sujet ?', mode: 'ecrit', champs: [{ k: 'r', l: 'La tension', rows: 2 }], indice: 'Une tension oppose deux exigences (sécurité et justice, liberté et protection…), pas deux thèmes.', checks: [{ k: 'mentionne', f: 'r', parts: [pt('la tension de la banque', x.t)], l: 'Proche de la tension retenue par la banque' }], crit: [['Ma tension oppose deux exigences, et non deux thèmes.', 'spec'], ['Elle est propre à ce sujet, pas au droit des contrats en général.', 'spec']], ref: [['Tension du sujet (banque)', x.t]] }) };
G.B3 = { fam: 'B', codes: ['pb'], need: 'sujet', make: x => ({ titre: 'Construire la problématique', consigne: 'Pose la problématique : la question directrice, qui appelle une démonstration.', mode: 'ecrit', champs: [{ k: 'pb', l: 'Ta problématique', rows: 3 }], indice: 'Pars de la tension : « dans quelle mesure… », « … suffit-il à… ? ». La fiche admet aussi la forme affirmative.', checks: [{ k: 'une_q', f: 'pb' }, { k: 'non_descr', f: 'pb' }, { k: 'terme', f: 'pb', terms: J.terms(x.s) }, { k: 'long', f: 'pb', min: 8, max: 45 }], crit: [['Ma problématique porte sur la tension, pas sur la définition.', 'pb'], ['On peut y répondre en deux temps : elle annonce déjà le I et le II.', 'idee']], ref: [['Problématique de référence', x.pb], ['Tension du sujet (banque)', x.t]].filter(r => r[1]) }) };
G.B4 = { fam: 'B', codes: ['pb', 'hs'], need: 'pb2', make: (x, c) => { const o = pick(c.pool.filter(y => y.pb && E.norm(y.s) !== E.norm(x.s))); return { titre: 'Comparer des problématiques', consigne: 'Laquelle de ces problématiques convient le mieux au sujet ? Justifie ton choix avant de valider.', mode: 'choix', justif: true, options: shuffle([{ t: x.pb, ok: true, why: 'Elle part de la tension du sujet et appelle une démonstration.' }, { t: `Quel est le régime juridique de « ${x.s} » ?`, code: 'pb', why: 'Descriptive : elle demande un exposé du régime, pas une démonstration.' }, { t: `Qu’est-ce que « ${x.s} » ?`, code: 'def', why: 'Définitionnelle : elle s’arrête à la notion ; la définition va dans l’introduction.' }, { t: o.pb, code: 'hs', why: `Hors sujet : c’est la problématique d’un autre sujet de la banque, « ${o.s} ».` }]), crit: [['Ma justification donne la vraie raison (voir l’explication de chaque proposition).', 'pb']], ref: [] }; } };
G.C1 = { fam: 'C', codes: ['idee'], need: 'pb', make: x => ({ titre: 'Les deux idées directrices', ctx: [['Problématique', x.pb]], consigne: 'Donne, en une phrase chacune, les deux idées qui répondent à cette problématique. Pas encore de titres.', mode: 'ecrit', champs: [{ k: 'i1', l: 'Première idée (le I)', rows: 2 }, { k: 'i2', l: 'Seconde idée (le II)', rows: 2 }], indice: 'Chaque idée est une réponse partielle à la problématique ; la seconde ne répète pas la première.', checks: [], crit: [['Chaque idée répond à la problématique.', 'idee'], ['Les deux s’enchaînent, la seconde ne reprend pas la première.', 'plan'], ['Aucune n’est « la notion » puis « le régime ».', 'plan']], ref: x.plan ? [['I (référence)', x.plan.I], ['II (référence)', x.plan.II]] : [['Tension du sujet (banque)', x.t]] }) };
G.C2 = { fam: 'C', codes: ['titres', 'plan'], need: 'sujet', make: x => ({ titre: 'Plan en deux parties, deux sous-parties', ctx: x.pb ? [['Problématique', x.pb]] : [], consigne: 'Écris seulement les six intitulés : I, A, B, II, A, B.', mode: 'ecrit', champs: [{ k: 'I', l: 'I.' }, { k: 'IA', l: 'A.', ind: 1 }, { k: 'IB', l: 'B.', ind: 1 }, { k: 'II', l: 'II.' }, { k: 'IIA', l: 'A.', ind: 1 }, { k: 'IIB', l: 'B.', ind: 1 }], indice: 'Des titres juridiques et précis : à leur seule lecture, le correcteur comprend ce que tu vas démontrer.', checks: [{ k: 'titres' }, { k: 'compact' }, { k: 'parallele' }], crit: CRIT_PLAN, ref: x.plan ? [['Plan de référence', planTxt(x.plan)]] : [] }) };
G.C3 = { fam: 'C', codes: ['plan', 'hs'], need: 'plan2', make: (x, c) => {
  const o = pick(withPlan(c.pool).filter(y => E.norm(y.s) !== E.norm(x.s))), v = pick(['ok', 'descr', 'hs', 'deseq']);
  const P0 = v === 'ok' ? x.plan : v === 'descr' ? descrPlan(x.s) : v === 'hs' ? o.plan : { I: x.plan.I, IA: x.plan.IA, IB: x.plan.IB, II: 'Les autres cas', IIA: 'Une exception', IIB: '' };
  const why = { ok: 'C’est le plan de référence de la banque pour ce sujet : deux idées qui répondent à la problématique.', descr: 'Notion puis régime : la fiche le range parmi les plans descriptifs à éviter.', hs: `C’est le plan d’un autre sujet de la banque (« ${o.s} ») : il ne répond pas à celui-ci.`, deseq: 'Le II est un fourre-tout d’une ligne sans B : une partie serait plus de deux fois plus longue que l’autre.' };
  return { titre: 'Diagnostiquer un plan', ctx: [['Plan proposé', planTxt(P0)]], consigne: 'Ce plan est-il acceptable pour ce sujet ? Sinon, quel est son défaut ? Justifie.', mode: 'choix', justif: true, options: [['ok', 'Acceptable'], ['descr', 'Descriptif'], ['deseq', 'Déséquilibré'], ['hs', 'Hors sujet']].map(([k, t]) => ({ t, ok: k === v, why: why[k], code: v === 'hs' || k === 'hs' ? 'hs' : 'plan' })), crit: [['Ma justification nomme le défaut précis (ou la qualité) du plan.', 'plan']], ref: v === 'ok' ? [] : [['Plan de référence', planTxt(x.plan)]] };
} };
G.C4 = { fam: 'C', codes: ['titres', 'plan'], need: 'sujet', make: x => ({ titre: 'Rendre un plan dynamique', ctx: [['Plan descriptif', planTxt(descrPlan(x.s))]], consigne: 'Réécris le I et le II pour qu’ils démontrent quelque chose au lieu de décrire.', mode: 'ecrit', champs: [{ k: 'I', l: 'I.' }, { k: 'II', l: 'II.' }], indice: 'L’exemple de la fiche : « le principe / les exceptions » devient deux titres qui disent ce que chaque règle exprime (une logique, une conception).', checks: [{ k: 'titres' }, { k: 'parallele' }], crit: [['Chaque titre dit une idée, pas un thème.', 'titres'], ['Les deux titres répondent ensemble au sujet.', 'idee']], ref: x.plan ? [['I (référence)', x.plan.I], ['II (référence)', x.plan.II]] : [] }) };
G.D1 = { fam: 'D', codes: ['acc'], need: 'sujet', make: x => ({ titre: 'L’accroche', consigne: 'Écris la phrase d’accroche de l’introduction.', mode: 'ecrit', champs: [{ k: 'r', l: 'Ton accroche (une ou deux phrases)', rows: 3 }], indice: 'La fiche : une citation réelle et liée au sujet, une phrase de ta composition, un élément social ou statistique. Ni banalité ni humour.', checks: [{ k: 'banal', f: 'r' }, { k: 'long', f: 'r', min: 8, max: 60 }], crit: [['Mon accroche est précise : un texte, un arrêt, une réforme ou un fait concret.', 'acc'], ['Elle mène directement aux termes du sujet.', 'acc'], ['Si c’est une citation, elle est réelle (non inventée).', 'acc']], ref: [] }) };
G.D2 = { fam: 'D', codes: ['def', 'ctx', 'enj'], need: 'sujet', make: (x, c) => ({ titre: 'Définir, situer, justifier l’intérêt', consigne: 'Trois éléments courts de l’introduction.', mode: 'ecrit', champs: [{ k: 'def', l: 'Définition des termes du sujet', rows: 3 }, { k: 'ctx', l: 'Contexte (texte, réforme, revirement, doctrine)', rows: 2 }, { k: 'int', l: 'Intérêt du sujet', rows: 2 }], indice: 'La fiche : présentation du sujet (explication, délimitation), puis intérêt (perspective théorique, pratique, historique).', checks: [{ k: 'source', f: 'ctx', art: c && c.art === 'non' ? 'non' : '' }], crit: [['J’ai défini chaque terme du sujet, pas seulement le principal.', 'def'], ['Le contexte est daté et juridique (texte, arrêt, réforme).', 'ctx'], ['L’intérêt dit pourquoi le sujet mérite d’être traité aujourd’hui.', 'enj']], ref: [['Tension du sujet (banque)', x.t]].filter(r => r[1]) }) };
G.D3 = { fam: 'D', codes: ['ann'], need: 'plan', make: x => ({ titre: 'Justifier et annoncer le plan', ctx: [['Problématique', x.pb], ['I', x.plan.I], ['II', x.plan.II]], consigne: 'Rédige la fin de l’introduction : justification du plan, puis annonce.', mode: 'ecrit', champs: [{ k: 'r', l: 'Justification et annonce (deux ou trois phrases)', rows: 4 }], indice: 'L’annonce reprend l’idée de chaque partie ; on n’annonce que le I et le II.', checks: [{ k: 'mentionne', f: 'r', parts: [pt('le I', x.plan.I), pt('le II', x.plan.II)], l: 'Le I et le II sont tous deux annoncés' }, { k: 'pas_ab', f: 'r' }], crit: [['La justification relie le plan à la problématique (pourquoi cet ordre).', 'ann'], ['L’annonce reprend l’idée des parties, pas un simple « nous verrons ».', 'ann']], ref: [] }) };
G.D4 = { fam: 'D', codes: ['intro'], need: null, make: () => ({ titre: 'L’architecture de l’introduction', consigne: 'Numérote ces éléments dans l’ordre de l’introduction (1 = le premier).', mode: 'ordre', ordre: shuffle([['Accroche', 1], ['Définition des termes du sujet', 2], ['Délimitation du sujet', 3], ['Contexte historique et juridique', 4], ['Intérêt du sujet et problématique', 5], ['Justification du plan', 6], ['Annonce du plan (I et II)', 7]].map(([t, p]) => ({ t, p }))), tol: [[2, 3]], crit: [['J’ai compris pourquoi l’annonce vient en dernier : elle découle de la problématique.', 'intro']], ref: [['Ordre de la fiche', 'Accroche → définir et délimiter → contexte → intérêt et problématique → justification du plan → annonce du I et du II']] }) };
G.E1 = { fam: 'E', codes: ['trans'], need: 'plan', make: x => ({ titre: 'La transition du I au II', ctx: [['I', x.plan.I], ['II', x.plan.II]], consigne: 'Écris la transition qui clôt le I et amène le II (une phrase).', mode: 'ecrit', champs: [{ k: 'r', l: 'Ta transition', rows: 3 }], indice: 'Un bilan du I en quelques mots, puis le lien logique qui rend le II nécessaire.', checks: [{ k: 'mentionne', f: 'r', parts: [pt('le I', x.plan.I), pt('le II', x.plan.II)], l: 'Elle renvoie au I et amène le II' }, { k: 'liaison', f: 'r' }, { k: 'long', f: 'r', min: 8, max: 50 }], crit: [['Ma transition ne répète pas un titre mot pour mot.', 'trans'], ['Le lien logique est juste (opposition, conséquence, limite).', 'trans']], ref: [] }) };
G.E2 = { fam: 'E', codes: ['trans'], need: 'plan', make: x => ({ titre: 'Le chapeau du I', ctx: [['I', x.plan.I], ['A', x.plan.IA], ['B', x.plan.IB]], consigne: 'Écris le chapeau du I : il annonce le A et le B.', mode: 'ecrit', champs: [{ k: 'r', l: 'Ton chapeau', rows: 3 }], indice: 'Deux phrases au plus : l’idée du I, puis l’annonce du A et du B.', checks: [{ k: 'mentionne', f: 'r', parts: [pt('le A', x.plan.IA), pt('le B', x.plan.IB)], l: 'Le A et le B sont annoncés' }], crit: [['Le chapeau dit pourquoi on passe du A au B.', 'trans'], ['Il ne reprend pas mot pour mot les titres.', 'redac']], ref: [] }) };
G.E3 = { fam: 'E', codes: ['demo', 'refs'], need: 'plan', make: (x, c) => ({ titre: 'Démontrer, ne pas affirmer', ctx: [['Sous-partie', 'I. A. ' + x.plan.IA]], consigne: 'Démontre l’idée de cette sous-partie en trois phrases : la règle et sa source, son explication, son lien avec le sujet.', mode: 'ecrit', champs: [{ k: 'r', l: 'Tes trois phrases', rows: 5 }], indice: 'Une idée par paragraphe, des phrases courtes, une source exacte, un mot de liaison.', checks: [{ k: 'source', f: 'r', art: (c && c.art) || '' }, { k: 'evid', f: 'r' }, { k: 'liaison', f: 'r' }], crit: [['La source est exacte (je ne l’ai pas inventée).', 'refs'], ['J’ai expliqué la règle avant de la rattacher au sujet.', 'demo'], ['J’ai donné la limite ou l’exception de la règle.', 'demo']], ref: x.notions && x.notions.length ? [['Notions attendues dans ce plan (banque)', x.notions.join(' · ')]] : [] }) };
G.F1 = { fam: 'F', codes: ['intro', 'acc', 'pb', 'ann'], need: 'sujet', make: x => {
  const f = { banal: Math.random() < 0.75, nodef: true, nopb: !x.pb || Math.random() < 0.5, descr: Math.random() < 0.6, ab: Math.random() < 0.4 };
  const txt = [f.banal ? 'Depuis la nuit des temps, les hommes passent des contrats.' : '', `Le sujet « ${x.s} » est très intéressant et soulève de nombreuses questions.`, f.nopb ? '' : 'Ainsi, ' + x.pb.charAt(0).toLowerCase() + x.pb.slice(1), f.descr ? 'Nous verrons dans une première partie la notion, puis dans une seconde partie le régime.' : 'Nous verrons d’abord le premier aspect, puis le second.', f.ab ? 'Le I sera divisé en un A sur la définition et un B sur les caractères.' : ''].filter(Boolean).join(' ');
  const opts = [['acc', 'Accroche absente ou banale', true, f.banal ? 'La fiche écarte « Depuis la nuit des temps » et les banalités.' : 'L’introduction commence sans accroche : la fiche en demande une (citation réelle, phrase composée, donnée sociale).'], ['def', 'Termes du sujet non définis', true, 'Aucun terme n’est défini, ni le sujet délimité.'], ['pb', 'Pas de problématique', f.nopb, f.nopb ? 'Aucune question directrice ne lance la démonstration.' : 'La problématique est bien là.'], ['plan', 'Annonce d’un plan descriptif', f.descr, f.descr ? 'Notion puis régime : plan descriptif.' : 'L’annonce est vague, mais pas descriptive.'], ['ann', 'Les sous-parties sont annoncées', f.ab, f.ab ? 'On n’annonce que le I et le II.' : 'Seuls le I et le II sont évoqués.'], ['intro', 'Introduction trop longue', false, 'Au contraire : elle est bien trop courte (environ un tiers de la copie selon la fiche).']];
  return { titre: 'Corriger une introduction', ctx: [['Introduction proposée', txt]], consigne: 'Coche tous ses défauts, puis réécris une de ses phrases correctement.', mode: 'multi', options: opts.map(([code, t, ok, why]) => ({ t, ok, why, code })), champs: [{ k: 'r', l: 'Une phrase réécrite', rows: 2 }], crit: [['Ma phrase réécrite corrige vraiment le défaut que j’ai choisi.', 'intro']], ref: x.pb ? [['Problématique de référence', x.pb]] : [] };
} };
G.F2 = { fam: 'F', codes: ['plan', 'titres'], need: 'plan', make: x => { const good = Math.random() < 0.5; const a = good ? x.plan : descrPlan(x.s), b = good ? descrPlan(x.s) : x.plan; return { titre: 'Bonne ou mauvaise construction', ctx: [['Plan 1', planTxt(a)], ['Plan 2', planTxt(b)]], consigne: 'Lequel de ces deux plans est le meilleur pour le sujet ? Justifie.', mode: 'choix', justif: true, options: [{ t: 'Le plan 1', ok: good, why: good ? 'Plan de référence : deux idées qui répondent au sujet.' : 'Notion puis régime : descriptif.' }, { t: 'Le plan 2', ok: !good, why: good ? 'Notion puis régime : descriptif.' : 'Plan de référence : deux idées qui répondent au sujet.' }], crit: [['Ma justification parle de démonstration, pas de longueur ou de style.', 'plan']], ref: [] }; } };
G.F3 = { fam: 'F', codes: ['pb', 'titres', 'plan', 'ann'], need: 'plan', make: x => {
  const f = { q: Math.random() < 0.5, vague: Math.random() < 0.6, rep: Math.random() < 0.4 };
  const pb = f.q ? `Quelles sont les règles applicables à « ${x.s} » ? Et quelles en sont les limites ?` : x.pb;
  const P0 = Object.assign({}, x.plan, f.vague ? { I: 'Le principe', II: 'Les exceptions' } : {}, f.rep ? { IIB: x.plan.IA } : {});
  const opts = [['Problématique descriptive ou double', f.q, f.q ? 'Deux questions, et qui demandent un exposé des règles.' : 'La problématique est celle de la banque.'], ['Titres trop vagues (« le principe », « les exceptions »)', f.vague, f.vague ? 'La fiche proscrit expressément ce plan.' : 'Les titres sont précis.'], ['Le II répète le I', f.rep, f.rep ? 'Le II. B reprend le titre du I. A : la fiche interdit de reprendre dans le II ce qui est dans le I.' : 'Pas de répétition entre les parties.'], ['Plan en quatre parties', false, 'Le plan est bien en deux parties et deux sous-parties.']];
  if (!f.q && !f.vague && !f.rep) opts.push(['Aucune erreur', true, 'Problématique et plan de référence de la banque.']); else opts.push(['Aucune erreur', false, 'Il y a au moins une erreur.']);
  return { titre: 'Trouver les erreurs de méthode', ctx: [['Problématique', pb], ['Plan', planTxt(P0)]], consigne: 'Coche toutes les erreurs de méthode de cette copie au brouillon.', mode: 'multi', options: opts.map(([t, ok, why], i) => ({ t, ok, why, code: ['pb', 'titres', 'plan', 'plan', 'plan'][i] })), crit: [['Je saurais corriger chaque erreur que j’ai cochée.', 'plan']], ref: [['Plan de référence', planTxt(x.plan)]] };
} };
G.M1 = { fam: 'M', codes: ['meth'], need: null, make: (x, c) => { const r = c.rule != null ? RULES[c.rule % RULES.length] : pick(RULES); return { titre: 'Règle de méthode', consigne: r[0], mode: 'choix', options: shuffle([{ t: r[1], ok: true, why: 'C’est la règle de la fiche.' }].concat(r[2].map(t => ({ t, why: 'Ce n’est pas ce que dit la fiche.' })))), crit: [], ref: [], rule: r[0] }; } };
/* Cas pratique : à partir des squelettes de la banque, correction par mots-clés */
const sqF = (sq, k) => (sq.fields || []).find(f => f.k === k);
const sqCtx = sq => [['Faits', sq.faits], ['Question', sq.q]];
G.K1 = { fam: 'K', codes: ['probl'], need: 'sq', make: (x, c) => { const sq = c.sq, f = sqF(sq, 'probleme'); return { titre: 'Le problème de droit', ctx: sqCtx(sq), consigne: 'Formule le problème de droit, sous forme de question.', mode: 'ecrit', champs: [{ k: 'r', l: 'Problème de droit', rows: 2 }], indice: 'Abstrait : les qualifications juridiques, pas les noms des parties.', checks: [{ k: 'question', f: 'r' }, { k: 'kw', f: 'r', spec: f.kw, l: 'Les éléments du problème attendu' }], crit: [['Ma question est abstraite (qualifications, pas prénoms).', 'probl']], ref: [['Attendu', f.a]], sqid: sq.id }; } };
G.K2 = { fam: 'K', codes: ['regle', 'refs'], need: 'sq', make: (x, c) => { const sq = c.sq, f = sqF(sq, 'regle'), oui = c.art === 'oui', non = c.art === 'non'; return { titre: non ? 'La règle' : 'La règle et son texte', ctx: sqCtx(sq), consigne: non ? 'Quelle règle s’applique ? Énonce-la en entier.' : oui ? 'Quelle règle s’applique, et quel est le numéro de son article ?' : 'Quelle règle s’applique, et quel est son texte (article, arrêt) ?', mode: 'ecrit', champs: [{ k: 'r', l: non ? 'La règle' : oui ? 'Règle et numéro de l’article' : 'Règle et texte', rows: 3 }], indice: non ? 'La majeure du syllogisme : la règle entière, avec ses conditions.' : 'La majeure du syllogisme : le texte exact, puis la règle.', checks: [{ k: 'kw', f: 'r', spec: f.kw, l: 'Les éléments de la règle attendue' }], crit: [non ? ['J’ai énoncé la règle entière, pas seulement son nom.', 'regle'] : oui ? ['J’ai donné le numéro exact de l’article.', 'refs'] : ['J’ai cité le texte exact, pas seulement la règle.', 'refs']], ref: [['Attendu', f.a]], sqid: sq.id }; } };
G.K3 = { fam: 'K', codes: ['cond', 'appli'], need: 'sqc', make: (x, c) => { const sq = c.sq, f = sqF(sq, 'conditions'); return { titre: 'Les conditions, appliquées aux faits', ctx: sqCtx(sq), consigne: 'Donne toutes les conditions de la règle et vérifie chacune sur les faits.', mode: 'ecrit', champs: [{ k: 'r', l: 'Condition par condition', rows: 5 }], indice: 'Une condition, le fait qui la remplit (ou non), la conclusion partielle.', checks: [{ k: 'kw', f: 'r', spec: f.kw, l: 'Toutes les conditions attendues' }], crit: [['Pour chaque condition, j’ai cité le fait qui la remplit.', 'appli']], ref: [['Attendu', f.a]], sqid: sq.id }; } };
G.K4 = { fam: 'K', codes: ['exc'], need: 'sqe', make: (x, c) => { const sq = c.sq, f = sqF(sq, 'exception'); return { titre: 'L’argument adverse', ctx: sqCtx(sq), consigne: 'Quelle exception ou quelle limite l’adversaire invoquera-t-il ?', mode: 'ecrit', champs: [{ k: 'r', l: 'Exception ou limite', rows: 3 }], indice: 'Toujours la règle et son exception.', checks: [{ k: 'kw', f: 'r', spec: f.kw, l: 'L’exception attendue' }], crit: [['J’ai dit si l’exception joue ici, faits à l’appui.', 'exc']], ref: [['Attendu', f.a]], sqid: sq.id }; } };
G.K5 = { fam: 'K', codes: ['syl'], need: null, make: () => ({ titre: 'L’ordre du raisonnement', consigne: 'Numérote les étapes du cas pratique dans l’ordre (1 = la première).', mode: 'ordre', ordre: shuffle([['Problème de droit (une question)', 1], ['Règle applicable et son texte (majeure)', 2], ['Application aux faits (mineure)', 3], ['Solution', 4]].map(([t, p]) => ({ t, p }))), tol: [], crit: [['Je sais pourquoi on ne donne pas la solution avant la règle.', 'syl']], ref: [['Ordre de la fiche', 'Question de droit → droit applicable → application → solution']] }) };
J.GENS = G;

/* ---------- Tirage d'un exercice : le générateur aux codes les plus faibles, un sujet pas vu récemment ---------- */
J.can = (g, c) => {
  const n = g.need, pool = c.pool || [];
  if (!n) return true;
  if (n === 'sujet') return pool.length > 0;
  if (n === 'tension') return pool.some(x => x.t);
  if (n === 'pb') return pool.some(x => x.pb);
  if (n === 'pb2') return pool.filter(x => x.pb).length >= 2;
  if (n === 'plan') return withPlan(pool).length > 0;
  if (n === 'plan2') return withPlan(pool).length >= 2;
  if (n === 'sq') return (c.sqs || []).length > 0;
  if (n === 'sqc') return (c.sqs || []).some(s => sqF(s, 'conditions'));
  if (n === 'sqe') return (c.sqs || []).some(s => sqF(s, 'exception'));
  return false;
};
J.gensOf = (fam, c) => Object.keys(G).filter(k => (J.FAM[fam] && J.FAM[fam].gens ? J.FAM[fam].gens.includes(k) : G[k].fam === fam) && J.can(G[k], c));
J.make = function (gen, c, recent) {
  const g = G[gen]; recent = recent || new Set();
  let x = null; const cc = Object.assign({}, c);
  const need = g.need, pool = c.pool || [];
  const cand = need === 'tension' ? pool.filter(y => y.t) : need === 'pb' || need === 'pb2' ? pool.filter(y => y.pb) : need === 'plan' || need === 'plan2' ? withPlan(pool) : pool;
  if (need && /^sq/.test(need)) { const ss = (c.sqs || []).filter(s => need === 'sq' || sqF(s, need === 'sqc' ? 'conditions' : 'exception')); const q = ss.filter(s => !recent.has('sq:' + s.id)); cc.sq = pick(q.length ? q : ss); }
  else if (need && cand.length) x = pick(subOf(null, cand, recent));
  const ex = g.make(x, cc);
  return Object.assign(ex, { id: 'mx' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), gen, fam: g.fam, codes: g.codes, sujet: x ? x.s : null, rk: x ? E.norm(x.s) : cc.sq ? 'sq:' + cc.sq.id : null });
};
/* Profil : réussite par code d'erreur, sur les exercices de méthode et les priorités des corrections de Claude */
J.stats = function (meth, notes) {
  const o = {};
  (meth || []).forEach(m => (m.codes || []).forEach(k => { const x = o[k] || (o[k] = { n: 0, sum: 0, last: [] }); const sc = (m.err || []).includes(k) ? Math.min(m.sc, 0.4) : m.sc; x.n++; x.sum += sc; x.last.push(sc); if (x.last.length > 4) x.last.shift(); }));
  (notes || []).filter(n => n.kind === 'claude').forEach(n => (n.prio || []).forEach(k => { if (!J.CODES[k]) return; const x = o[k] || (o[k] = { n: 0, sum: 0, last: [] }); x.n++; x.sum += 0.3; x.last.push(0.3); if (x.last.length > 4) x.last.shift(); }));
  Object.values(o).forEach(x => { x.avg = x.sum / x.n; x.recent = x.last.reduce((a, b) => a + b, 0) / x.last.length; x.acquis = x.last.length >= 3 && x.last.every(v => v >= 0.8); });
  return o;
};
const genScore = (g, st) => { const v = G[g].codes.map(k => st[k] ? st[k].recent : 0.45); return v.reduce((a, b) => a + b, 0) / v.length; };
/* focus : codes ratés au dernier exercice, servis en priorité */
J.choose = function (fam, c, st, focus, hist) {
  let gs = fam === 'R' ? Object.keys(G).filter(k => G[k].fam !== 'M' && G[k].fam !== 'K' && J.can(G[k], c)) : J.gensOf(fam, c);
  if (c.fmt === 'cas' && fam === 'R') gs = J.gensOf('K', c);
  if (c.only && fam === 'R') { const o = gs.filter(g => c.only.includes(g)); if (o.length) gs = o; }
  if (!gs.length) return null;
  /* jamais trois fois de suite le même exercice, même sur une lacune qui persiste */
  const h = hist || [], two = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
  if (two && gs.length > 1) gs = gs.filter(g => g !== two);
  if (focus && focus.length) { const f = gs.filter(g => G[g].codes.some(k => focus.includes(k))); if (f.length) gs = f; }
  const used = {}; (hist || []).forEach(h => { used[h] = (used[h] || 0) + 1; });
  return gs.map(g => ({ g, k: genScore(g, st) + (used[g] || 0) * 0.15 + Math.random() * 0.08 })).sort((a, b) => a.k - b.k)[0].g;
};

/* ---------- Correction ---------- */
J.auto = function (ex, v) {
  v = v || {};
  if (ex.mode === 'choix') { const o = ex.options[v.pick]; return [{ ok: !!(o && o.ok), l: 'Bonne proposition choisie', why: o ? o.why : 'Aucune proposition choisie.', code: o && !o.ok ? o.code : null }]; }
  if (ex.mode === 'multi') {
    const sel = v.sel || [], res = ex.options.map((o, i) => ({ ok: !!o.ok === !!sel[i], l: o.t, why: o.why, want: !!o.ok, got: !!sel[i], code: o.code }));
    return res.concat((ex.checks || []).map(c => J.CHECKS[c.k](v, c)));
  }
  if (ex.mode === 'ordre') {
    const pos = v.pos || {}, tolOk = (a, b) => (ex.tol || []).some(t => t.includes(a) && t.includes(b));
    return ex.ordre.map((o, i) => { const g = +pos[i]; const ok = g === o.p || tolOk(g, o.p); return { ok, l: o.t, why: ok ? '' : `Place ${o.p}${g ? ', pas ' + g : ''}.` }; });
  }
  return (ex.checks || []).map(c => J.CHECKS[c.k](v, c));
};
/* Score final : contrôles automatiques + critères cochés honnêtement après lecture de la référence ; indice = 20 % de moins */
J.score = function (ex, auto, crit, hint) {
  const aw = ex.mode === 'choix' ? 3 : 1, cn = (ex.crit || []).length;
  const a = auto.reduce((s, r) => s + (r.ok ? 1 : r.half ? 0.5 : 0), 0) * aw, an = auto.length * aw;
  const c = (crit || []).filter(Boolean).length, tot = an + cn;
  let sc = tot ? (a + c) / tot : 0;
  if (ex.mode === 'choix' && !(auto[0] && auto[0].ok)) sc = Math.min(sc, 0.3);
  if (hint) sc *= 0.8;
  const err = new Set();
  if (ex.mode === 'choix' || ex.mode === 'multi' || ex.mode === 'ordre') auto.forEach(r => { if (!r.ok) err.add(r.code || ex.codes[0]); });
  else auto.forEach((r, i) => { if (!r.ok) { const ck = (ex.checks[i] || {}).k; err.add(ck === 'banal' ? 'acc' : ck === 'source' ? 'refs' : ck === 'evid' ? 'demo' : ck === 'liaison' ? 'redac' : ck === 'titres' || ck === 'compact' || ck === 'parallele' ? 'titres' : ck === 'une_q' || ck === 'non_descr' ? 'pb' : ck === 'question' ? 'probl' : ck === 'pas_ab' ? 'ann' : ex.codes[0]); } });
  (ex.crit || []).forEach((cr, i) => { if (!(crit || [])[i]) err.add(cr[1]); });
  return { sc: Math.round(sc * 100) / 100, err: [...err] };
};

/* ---------- Programme de la journée ---------- */
/* Recettes : [type, part du temps, titre, objectif, extra]. Types : fam (exercices de méthode), review, learn, write, cond, prod:<type>, errors */
const SEQ = {
  review: ['Mémorisation : rappels ciblés', 'Les notions qui risquent de lâcher le jour de l’examen, et elles seules.'],
  learn: ['Apprentissage du cours', 'Notions nouvelles, dans l’ordre des chapitres, avec leur noyau.'],
  write: ['Questions de connaissances', 'Répondre par écrit, sans proposition : restituer la règle exacte.'],
  cond: ['Restitution : conditions complètes', 'Citer toutes les conditions d’une règle et son exception.'],
  'prod:plan': ['Plans express', 'Problématique et plan en 12 minutes, corrigés point par point.'],
  'prod:squelette': ['Mises en situation : squelettes de cas pratique', 'Problème, règle, conditions, exception, solution, sans rédiger.'],
  errors: ['Correction : reprise des erreurs', 'Les notions ratées à leur dernière question, jusqu’à ce qu’elles tiennent.'],
  simul: ['Simulation : questions de colle', 'Les questions susceptibles d’être posées, réponse écrite et chronométrée.']
};
const R_PLPB = [['PB', 32], ['PL', 38], ['prod:plan', 20], ['R', 10]];
const R_DISS = { 3: [['A', 14], ['B', 18], ['C', 20], ['D', 15], ['E', 10], ['F', 13], ['R', 7], ['M', 3]], 2: [['review', 8], ['A', 7], ['B', 14], ['C', 16], ['prod:plan', 16], ['D', 10], ['F', 13], ['R', 10], ['M', 6]], 1: [['learn', 20], ['review', 20], ['write', 12], ['cond', 10], ['prod:plan', 14], ['meth', 14], ['errors', 10]] };
const R_CAS = { 3: [['K', 35], ['prod:squelette', 40], ['R', 25]], 2: [['review', 8], ['K', 22], ['prod:squelette', 35], ['cond', 8], ['R', 12], ['errors', 15]], 1: [['learn', 20], ['review', 20], ['write', 12], ['cond', 13], ['prod:squelette', 18], ['K', 10], ['errors', 7]] };
const R_REST = { 3: [['simul', 40], ['cond', 25], ['errors', 25], ['review', 10]], 2: [['review', 15], ['simul', 35], ['cond', 25], ['errors', 25]], 1: [['learn', 25], ['review', 25], ['write', 20], ['cond', 15], ['errors', 15]] };
J.TPL = {
  auto: { l: 'Automatique', d: 'Selon le format de l’épreuve et le nombre de jours restants.' },
  dissert: { l: 'Méthodologie de la dissertation', d: 'Uniquement des exercices courts de méthode, de l’analyse du sujet à la correction. Aucune dissertation complète.' },
  cas: { l: 'Méthode du cas pratique', d: 'Problèmes de droit, règles, conditions, exceptions et squelettes.' },
  precolle: { l: 'Préparation de précolle', d: 'Restitution, compréhension, simulations de questions, reprise des erreurs.' },
  plpb: { l: 'Plans et problématiques', d: 'Problématiques et plans à la chaîne : construire, comparer, diagnostiquer, rendre dynamique, plus des plans express chronométrés. Aucune dissertation complète, et tu peux continuer sans limite.' }
};
/* in : { s, fmt, left (jours avant l'examen ou null), tpl, min, st (profil), c (matériau), avail : { due, unseen, write, cond, plan, squelette, errors } } */
J.build = function (inp) {
  const ph = inp.left == null ? 1 : E.phase(inp.left), fmt = inp.fmt || 'cas';
  let tpl = inp.tpl || 'auto';
  if (tpl === 'auto') tpl = ph === 3 && (fmt === 'dissertation' || fmt === 'commentaire') ? 'dissert' : fmt === 'qcm' || fmt === 'oral' ? 'precolle' : fmt === 'cas' ? 'cas' : 'dissert';
  /* un modèle choisi à la main (dissertation, cas) est une journée de méthode pure, quelle que soit la phase ; la précolle suit la phase */
  const rp = inp.tpl === 'dissert' || inp.tpl === 'cas' || inp.tpl === 'plpb' ? 3 : ph;
  const R0 = tpl === 'plpb' ? { 1: R_PLPB, 2: R_PLPB, 3: R_PLPB } : tpl === 'precolle' ? R_REST : tpl === 'cas' ? R_CAS : R_DISS;
  let rec = (R0[rp] || R0[1]).slice();
  const st = inp.st || {}, c = inp.c || {}, av = inp.avail || {};
  const famMast = f => { const gs = f === 'R' ? [] : J.gensOf(f, c); if (!gs.length) return null; return gs.reduce((a, g) => a + genScore(g, st), 0) / gs.length; };
  /* 'meth' en phase 1 : les deux familles les plus faibles */
  const methFams = ['A', 'B', 'C', 'D', 'E', 'F'].filter(f => J.gensOf(f, c).length).sort((a, b) => famMast(a) - famMast(b));
  rec = rec.flatMap(([k, w]) => k === 'meth' ? (fmt === 'cas' ? [['K', w]] : methFams.slice(0, 2).map(f => [f, w / 2])) : [[k, w]]);
  const ok = k => {
    if (J.FAM[k]) return k === 'R' || k === 'M' || J.gensOf(k, c).length > 0;
    if (k === 'review') return av.due > 0; if (k === 'learn') return av.unseen > 0; if (k === 'write' || k === 'simul') return av.write > 0;
    if (k === 'cond') return av.cond > 0; if (k === 'errors') return av.errors > 0; if (k.indexOf('prod:') === 0) return av[k.slice(5)] > 0;
    return false;
  };
  rec = rec.filter(([k]) => ok(k));
  /* adaptation : une famille acquise rétrécit, une famille faible grossit */
  rec = rec.map(([k, w]) => { const m = J.FAM[k] && k !== 'R' && k !== 'M' ? famMast(k) : null; return [k, m == null ? w : w * (1.5 - m)]; });
  const M = Math.max(30, +inp.min || 240), pace = inp.pace || 30;
  /* durée d'une unité (minutes) et plafond de matière disponible ; le temps d'une séquence plafonnée revient aux autres */
  const unit = k => J.FAM[k] ? J.FAM[k].m : k === 'prod:plan' ? 13 : k === 'prod:squelette' ? 5.5 : k === 'cond' ? 2 : pace / 60;
  const capOf = k => k === 'review' ? av.due : k === 'learn' ? av.unseen : k === 'errors' ? av.errors : k === 'cond' ? av.cond : k === 'write' || k === 'simul' ? av.write : k.indexOf('prod:') === 0 ? av[k.slice(5)] : Infinity;
  const r5 = x => Math.max(5, Math.round(x / 5) * 5);
  let rows = rec.map(([k, w]) => ({ k, w, min: 0, capped: false }));
  for (let pass = 0; pass < 4; pass++) {
    const fixed = rows.filter(r => r.capped).reduce((a, r) => a + r.min, 0), free = rows.filter(r => !r.capped), fw = free.reduce((a, r) => a + r.w, 0) || 1;
    let again = false;
    free.forEach(r => { r.min = (M - fixed) * r.w / fw; const need = capOf(r.k) * unit(r.k); if (need < r.min) { r.min = Math.max(need, unit(r.k)); r.capped = true; again = true; } });
    if (!again) break;
  }
  let acc = 0;
  const seqs = rows.map(({ k, min: m0 }, i) => {
    const F = J.FAM[k], min = r5(m0);
    let n = Math.max(1, Math.round(m0 / unit(k)));
    if (F) { const m = famMast(k); n = Math.max(k === 'M' ? 4 : 2, n); if (m != null && m >= 0.85) n = Math.min(n, 2); }
    else n = Math.max(1, Math.min(n, capOf(k)));
    acc += min;
    const base = F ? [F.l, F.obj] : SEQ[k];
    return { id: 'q' + i, k, titre: base[0], obj: base[1], min, n, done: 0, fin: false, skip: false, ess: acc <= M * 0.55 || i === 0 };
  });
  return { v: 1, tpl, ph, rp, left: inp.left, s: inp.s, fmt, min: M, seqs, focus: [], reprise: [], hist: [], recent: [], cur: null };
};
J.progress = D => { const s = D.seqs.filter(q => !q.skip), f = s.filter(q => q.fin).length; return { fin: f, tot: s.length, ex: D.seqs.reduce((a, q) => a + Math.min(q.done, q.n), 0), exTot: D.seqs.filter(q => !q.skip).reduce((a, q) => a + q.n, 0) }; };
J.nextSeq = D => D.seqs.find(q => !q.fin && !q.skip) || null;
J.RULES = RULES;

if (typeof module !== 'undefined' && module.exports) module.exports = J; else root.RVJ = J;
})(typeof self !== 'undefined' ? self : this);
