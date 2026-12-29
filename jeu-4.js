function analyse(t) {
 const names = tn(t), love = Math.round(30 + 69 * Math.min(game.scores[t], MAXPTS) / MAXPTS);
 const title = love >= 88 ? 'Fusionnels' : love >= 72 ? 'Complices' : love >= 56 ? 'Bien rodés' : love >= 42 ? 'Colocataires amoureux' : 'Parfaits inconnus';
 const say = (s, q) => s.replace(/\{W\}/g, names[q % 2]).replace(/\{G\}/g, names[1 - q % 2]).replace(/\{dW\}/g, de(names[q % 2])).replace(/\{dG\}/g, de(names[1 - q % 2]));
 const ok = q => !!(game.results[q] && game.results[q][t] === true);
 const g = [ 0, 0 ], lines = [];
 QUESTIONS.forEach((_, q) => {
  if (ok(q)) g[1 - q % 2]++;
 });
 lines.push(g[0] === g[1] ? `Égalité : ${names[0]} et ${names[1]} se connaissent aussi bien, ou aussi mal, l’un que l’autre.` : `${names[g[0] > g[1] ? 0 : 1]} connaît mieux l’autre : ${Math.max(g[0], g[1])} bonnes réponses contre ${Math.min(g[0], g[1])}.`);
 const miss = [ 14, 19, 18, 15, 16, 17 ].find(q => !ok(q)), hit = [ 19, 14, 17, 16, 15, 18 ].find(ok);
 lines.push(miss === undefined ? 'Sans-faute sur les questions ouvertes. Soit vous êtes fusionnels, soit vous avez triché.' : say(MISS[miss], miss));
 if (hit !== undefined) lines.push(say(HIT[hit], hit));
 const pick = q => game.picks[q] ? game.picks[q][t] : null;
 const tq = [ 10, 3, 1, 8, 13, 4, 5 ].find(q => [ 0, 1, 2, 3 ].includes(pick(q)));
 if (tq !== undefined) lines.push(say(TRAITS[tq][pick(tq)], tq));
 return {
  love: love,
  title: title,
  lines: lines
 };
}

const verdictOrder = () => game.teams.slice().sort((a, b) => game.scores[a] - game.scores[b] || a - b);

function stats() {
 const P = [], C = {}, Q = [], n = game.teams.length;
 game.teams.forEach(t => {
  C[t] = {
   qcm: 0,
   open: 0,
   run: 0,
   best: 0
  };
  [ 0, 1 ].forEach(i => P.push({
   t: t,
   i: i,
   name: tn(t)[i],
   e: i ? '' : 'e',
   good: 0,
   asked: 0,
   pts: 0,
   read: 0,
   wrote: 0,
   run: 0,
   best: 0,
   secs: 0,
   nSecs: 0,
   chars: 0,
   nChars: 0
  }));
 });
 const who = (t, i) => P.find(p => p.t === t && p.i === i);
 QUESTIONS.forEach((q, k) => {
  let okN = 0, seen = 0;
  game.teams.forEach(t => {
   const r = game.results[k] ? game.results[k][t] : null;
   if (r !== true && r !== false) return;
   seen++;
   const g = who(t, 1 - k % 2), w = who(t, k % 2), c = C[t];
   g.asked++;
   w.wrote++;
   if (r) {
    okN++;
    g.good++;
    g.pts += pts(q);
    w.read++;
    g.run++;
    g.best = Math.max(g.best, g.run);
    c[q.t === 'open' ? 'open' : 'qcm']++;
    c.run++;
    c.best = Math.max(c.best, c.run);
   } else {
    g.run = 0;
    c.run = 0;
   }
   const sec = game.times[k] ? game.times[k][t] : null;
   if (sec) {
    w.secs += sec;
    w.nSecs++;
   }
   const a = game.answers[k] ? game.answers[k][t] : null;
   if (q.t === 'open' && a) {
    w.chars += a.length;
    w.nChars++;
   }
  });
  if (seen === n) Q.push({
   k: k,
   okN: okN
  });
 });
 return {
  P: P,
  C: C,
  Q: Q
 };
}

const endNav = label => boss() ? `<button type="button" class="btn" data-act="more">${label}</button>` + (game.show > 0 ? `<div class="tools"><button type="button" class="link" data-act="back">Revenir en arrière</button></div>` : '') : '';

function vAwards() {
 const P = stats().P, good = n => n + (n > 1 ? ' bonnes réponses' : ' bonne réponse');
 const rank = P.slice().sort((a, b) => b.good - a.good || b.pts - a.pts || a.t - b.t || a.i - b.i);
 const top = rank.filter(p => p.good === rank[0].good && p.pts === rank[0].pts), solo = top.length === 1, h = top[0];
 const max = Math.max.apply(null, [ 1 ].concat(P.map(p => p.asked)));
 const rows = rank.map((p, k) => `<li style="--c:${TEAMS[p.t].c};--w:${Math.round(100 * p.good / max)}%;--d:${(.4 + (rank.length - 1 - k) * .45).toFixed(2)}s">${pface(p.t, p.i, 'sm')}<b>${esc(p.name)}</b><span class="meter"><i></i></span><span class="end">${p.good}/${p.asked}</span></li>`).join('');
 const names = top.map(p => p.name), list = names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' et ' + names[names.length - 1];
 const many = top.length > 2, score = `${good(h.good)} sur ${h.asked}, ${plural(h.pts)} ${h.pts > 1 ? 'rapportés' : 'rapporté'}`;
 const hero = `<div class="hero" style="--d:${(.8 + rank.length * .45).toFixed(2)}s"><div class="heads">${top.map(p => pface(p.t, p.i, many ? '' : 'big')).join('')}</div>\n      <h2 class="show">${top.length === P.length ? 'Égalité générale' : many ? 'Égalité en tête' : esc(list)}</h2>\n      <p class="role">${solo ? (h.i ? 'Champion' : 'Championne') + ' de la soirée : ' + score : many ? esc(list) + ' : ' + score + ' chacun' : 'Ex æquo en tête : ' + score + ' chacun'}.</p></div>`;
 const T = [], first = (arr, f) => arr.slice().sort(f)[0], rate = p => p.read / p.wrote;
 const streak = first(P, (a, b) => b.best - a.best);
 if (streak.best >= 2) T.push([ 'Série en or', streak, `${streak.name} a enchaîné ${streak.best} bonnes réponses d’affilée.` ]);
 const W = P.filter(p => p.wrote), book = first(W, (a, b) => rate(b) - rate(a)), safe = first(W, (a, b) => rate(a) - rate(b));
 if (book && rate(book) > rate(safe)) {
  T.push([ 'Livre ouvert', book, `${book.name} se lit comme un livre ouvert : deviné${book.e} ${book.read} fois sur ${book.wrote}.` ]);
  T.push([ 'Coffre-fort', safe, `Personne ne sait ce qui se passe dans la tête ${de(safe.name)} : deviné${safe.e} ${safe.read} fois sur ${safe.wrote}.` ]);
 }
 const avg = (key, cnt) => P.filter(p => p[cnt]).map(p => ({
  p: p,
  v: Math.round(p[key] / p[cnt])
 })).sort((a, b) => a.v - b.v);
 const clock = avg('secs', 'nSecs'), pens = avg('chars', 'nChars');
 if (clock.length > 1 && clock[0].v < clock[clock.length - 1].v) {
  const f = clock[0], l = clock[clock.length - 1];
  T.push([ 'L’éclair', f.p, `${f.p.name} verrouille sa réponse en ${f.v} secondes en moyenne. Instinct ou hasard ?` ]);
  T.push([ 'La tortue', l.p, `${l.p.name} met ${l.v} secondes à écrire en secret. On a eu le temps de resservir un verre.` ]);
 }
 if (pens.length > 1 && pens[0].v < pens[pens.length - 1].v) {
  const r = pens[pens.length - 1];
  T.push([ 'Le roman', r.p, `${r.p.name} écrit des romans : ${r.v} caractères par réponse ouverte.` ]);
 }
 return `<div class="chips"><span class="chip">Palmarès individuel</span></div>\n    <div class="card center"><p class="sub">Qui connaît le mieux sa moitié ?</p>${hero}<ol class="rank pl">${rows}</ol></div>` + (T.length ? `<div class="card"><p class="sub">Les trophées</p><ul class="lines late">` + T.map(x => `<li class="tro">${pface(x[1].t, x[1].i, '')}<span><b>${x[0]}</b>${esc(x[2])}</span></li>`).join('') + `</ul></div>` : '') + endNav('La soirée en chiffres');
}

function vNumbers() {
 const S = stats(), P = S.P, n = game.teams.length, sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
 const good = sum(P, p => p.good), asked = sum(P, p => p.asked);
 const girls = sum(P.filter(p => p.i === 0), p => p.good), boys = sum(P.filter(p => p.i === 1), p => p.good), mx = Math.max(1, girls, boys);
 const duel = [ [ 'Les filles', girls, 'var(--aqua)' ], [ 'Les garçons', boys, 'var(--sun)' ] ].map((d, k) => `<li style="--c:${d[2]};--w:${Math.round(100 * d[1] / mx)}%;--d:${(.5 + k * .4).toFixed(1)}s"><b>${d[0]}</b><span class="meter"><i></i></span><span class="end">${d[1]}</span></li>`).join('');
 const duelLine = girls === boys ? 'Égalité parfaite. Personne ne pourra frimer sur le trajet du retour.' : `${girls > boys ? 'Les filles' : 'Les garçons'} connaissent mieux leur moitié. ${girls > boys ? 'Messieurs' : 'Mesdames'}, il va falloir réviser.`;
 const nQ = QUESTIONS.filter(q => q.t !== 'open').length, nO = QUESTIONS.length - nQ;
 const couples = game.teams.map(t => `<li style="--c:${TEAMS[t].c}">${face(t, 'sm')}<b>${L(t)}</b>\n      <span class="who">QCM ${S.C[t].qcm}/${nQ} · ouvertes ${S.C[t].open}/${nO} · série de ${S.C[t].best}</span></li>`).join('');
 const lines = [];
 if (S.Q.length) {
  const hard = S.Q.slice().sort((a, b) => a.okN - b.okN || b.k - a.k)[0], easy = S.Q.slice().sort((a, b) => b.okN - a.okN || a.k - b.k)[0];
  if (hard.okN < easy.okN) {
   lines.push([ 'La question piège', hard.okN === 0 ? `Personne n’a eu bon à la question sur ${TOPICS[hard.k]}.` : `La question sur ${TOPICS[hard.k]} : ${hard.okN} couple sur ${n} seulement.` ]);
   lines.push([ 'La question cadeau', easy.okN === n ? `Tout le monde a eu bon à la question sur ${TOPICS[easy.k]}.` : `La question sur ${TOPICS[easy.k]} : ${easy.okN} couples sur ${n}.` ]);
  }
 }
 const pk = (k, t) => game.picks[k] ? game.picks[k][t] : null;
 const una = QUESTIONS.map((q, k) => k).find(k => QUESTIONS[k].t === 'qcm' && n > 1 && [ 0, 1, 2, 3 ].includes(pk(k, game.teams[0])) && game.teams.every(t => pk(k, t) === pk(k, game.teams[0])) && !/\{/.test(QUESTIONS[k].o[pk(k, game.teams[0])]));
 if (una !== undefined) lines.push([ 'Unanimité', `Les ${n} couples ont écrit la même chose à la question sur ${TOPICS[una]} : « ${QUESTIONS[una].o[pk(una, game.teams[0])]} ».` ]);
 const mins = Math.round(sum(P, p => p.secs) / 60);
 if (mins >= 1) lines.push([ 'Temps de réflexion', `${mins} minute${mins > 1 ? 's' : ''} passée${mins > 1 ? 's' : ''} à écrire en secret, tous couples confondus.` ]);
 return `<div class="chips"><span class="chip">La soirée en chiffres</span></div>\n    <div class="card center"><p class="love" data-to="${good}" data-sfx="">${good}</p>\n      <p class="sub">${good > 1 ? 'bonnes réponses' : 'bonne réponse'} sur ${asked}</p></div>\n    <div class="card"><p class="sub">Filles contre garçons</p><ol class="rank pl duel">${duel}</ol><p class="note">${duelLine}</p></div>\n    <div class="card"><p class="sub">Couple par couple</p><ol class="rank">${couples}</ol></div>` + (lines.length ? `<div class="card"><ul class="lines quick">` + lines.map(x => `<li><b>${x[0]}</b>${esc(x[1])}</li>`).join('') + `</ul></div>` : '') + endNav('Voir le podium');
}
