function passage() {
 const res = game.results[game.q] || [];
 return `<ul class="who3" aria-label="Ordre de passage">` + order().map((t, i) => {
  const r = res[t], st = r === true ? 'ok' : r === false ? 'ko' : i === game.turn ? 'now' : 'wait';
  const say = r === true ? 'bonne réponse' : r === false ? 'mauvaise réponse' : i === game.turn ? 'c’est son tour' : 'pas encore passé';
  return `<li class="${st}" style="--c:${TEAMS[t].c}" aria-label="${L(t)} : ${say}">${face(t, '')}` + `<span class="tick" aria-hidden="true">${r === false ? '✗' : '✓'}</span><span class="nm">${L(t)}</span></li>`;
 }).join('') + `</ul>`;
}

const oralQ = (q, t) => `<span class="hl">${esc(Gn(t))}</span>, ` + esc(fill(q.qo || q.q[0].toLowerCase() + q.q.slice(1), t));

function vTurn() {
 const t = curTeam(), q = QUESTIONS[game.q], mine = boss(), col = `style="--c:${TEAMS[t].c}"`;
 const W = esc(Wn(t)), G = esc(Gn(t)), lastTeam = game.turn === game.teams.length - 1;
 const res = (game.results[game.q] || [])[t], rolling = Date.now() < ui.rollUntil;
 const hostSkip = '';
 const head = `<div class="toprow">${chips()}${passage()}</div>`;
 if (game.stage === 'oral') {
  const list = q.t === 'qcm' ? `<ul class="choices">` + q.o.map(o => `<li>${esc(fill(o, t))}</li>`).join('') + `</ul>` : '';
  return head + `<div class="card tight" ${col}>\n      <div class="ask">${pface(t, 1 - game.q % 2, 'big')}<h2 class="question">${oralQ(q, t)}</h2></div>\n      ${list}\n      <p class="role">Réponse à voix haute, devant tout le monde.</p>\n      ${mine ? `<button type="button" class="btn" data-act="reveal">Révéler la réponse ${esc(de(Wn(t)))}</button>` : ''}\n    </div>` + hostSkip;
 }
 let under = '';
 if (!rolling && game.stage === 'revealed') under = mine ? `<div class="two">\n        <button type="button" class="btn ok" data-act="verdict" data-ok="1">Bonne réponse</button>\n        <button type="button" class="btn ko" data-act="verdict" data-ok="0">Mauvaise réponse</button>\n      </div>` : '';
 if (game.stage === 'judged') under = `<p class="vq">${res ? 'Bonne réponse : +' + pts(q) : 'Mauvaise réponse : 0 point'}</p>` + (mine ? `<button type="button" class="btn" data-act="nextTeam">${lastTeam ? 'Voir les scores' : 'Couple suivant'}</button>\n      <div class="tools"><button type="button" class="link" data-act="undo">Changer le verdict</button></div>` : '');
 return head + `<div class="card center">\n    <p class="turn" ${col}>${L(t)}</p>\n    <p class="question small">${esc(fill(q.q, t))}</p>\n    ${pface(t, game.q % 2, 'big')}\n    <p class="role">${rolling ? 'Roulement de tambour…' : 'Réponse ' + esc(de(Wn(t)))}</p>\n    <p class="answer${rolling || game.stage === 'judged' ? ' still' : ''}">${rolling ? '…' : esc(game.answer || '(pas de réponse)')}</p>\n  </div>` + under + hostSkip;
}

const barPx = (sc, top) => Math.round(170 * Math.max(0, sc) / Math.max(6, top));

const colDelay = i => .4 + i * 1.1;

function boardHTML(anim) {
 const res = game.results[game.q] || [], p = pts(QUESTIONS[game.q]);
 const top = Math.max.apply(null, game.teams.map(t => game.scores[t]));
 return `<div class="strip big${anim ? '' : ' still'}">` + game.teams.map((t, i) => {
  const judged = anim && (res[t] === true || res[t] === false), won = anim && res[t] === true;
  const now = game.scores[t], prev = won ? Math.max(0, now - p) : now;
  const gain = judged ? `<span class="gain ${won ? 'ok' : 'ko'}">${won ? '+' + p : '0'}</span>` : '';
  const num = won ? `<span class="num"><b class="old">${prev}</b><b class="new">${now}</b></span>` : `<span class="num"><b>${now}</b></span>`;
  return `<div class="col${judged ? won ? ' up' : ' sad' : ''}" style="--c:${TEAMS[t].c};--d:${colDelay(i).toFixed(1)}s"><div class="track">${gain}` + `${face(t, top > 0 && now === top ? 'lead' : '')}${num}` + `<div class="bar${now > 0 ? prev > 0 ? '' : ' born' : ' zero'}" style="--h:${barPx(now, top)}px;--from:${barPx(prev, top)}px"></div></div>` + `<span class="lab">${L(t)}</span></div>`;
 }).join('') + `</div>`;
}

function vBoard() {
 const last = game.q === QUESTIONS.length - 1, endOfRound = endsRound(game.q), r = roundOf(game.q);
 const res = game.results[game.q] || [];
 const title = last ? 'Fin du jeu' : endOfRound ? 'Fin de la manche ' + (r + 1) : 'Les scores';
 const rows = ui.fix ? game.teams.map(t => `<div class="fixrow" style="--c:${TEAMS[t].c}"><span class="dot"></span><b>${L(t)}</b>\n        <span class="end">${plural(game.scores[t])}</span>\n        <button type="button" data-act="adj" data-t="${t}" data-d="-1" aria-label="Retirer 1 point à ${L(t)}">−</button>\n        <button type="button" data-act="adj" data-t="${t}" data-d="1" aria-label="Ajouter 1 point à ${L(t)}">+</button></div>`).join('') : '';
 const nextLabel = last ? 'Lancer le final' : endOfRound ? 'Manche suivante' : 'Question suivante';
 const canNext = boss();
 return chips('Après la question ' + (game.q + 1)) + `<h2 class="show on-pink">${title}</h2>` + boardHTML(!ui.fix && !ui.confirm) + rows + (canNext ? `<button type="button" class="btn" data-act="next">${nextLabel}</button>` : '') + (boss() ? `<div class="tools"><button type="button" class="link" data-act="fix">${ui.fix ? 'Terminer la correction' : 'Corriger un score'}</button></div>` : '');
}

const SAY_MISS = [ 'Sur {k}, {G} a séché. {W} s’en souviendra.', 'La question sur {k} ? {G} et {W} ne vivent visiblement pas dans le même couple.', 'Sur {k}, {G} a répondu à côté. Il va falloir en reparler à la maison.', 'Sur {k}, {G} a tenté sa chance. Raté.' ];

const SAY_HIT = [ 'Sur {k}, {G} a visé juste : {W} n’a plus aucun secret.', 'Sur {k}, {G} lit dans les pensées {dW}.', 'Sans hésiter sur {k} : {G} connaît son sujet.', 'Sur {k}, {G} et {W} sont parfaitement raccord.' ];

const SAY_PICK = [ 'Sur {k}, {W} a répondu « {o} ». On note.', 'Sur {k}, la réponse {dW} : « {o} ». Sans commentaire.', 'D’après {W}, sur {k} : « {o} ». {G} appréciera.', '{W} assume. Sur {k} : « {o} ».' ];

function analyse(t) {
 const names = tn(t), max = maxPts(), love = Math.round(30 + 69 * Math.min(game.scores[t], max) / max);
 const title = love >= 88 ? 'Fusionnels' : love >= 72 ? 'Complices' : love >= 56 ? 'Bien rodés' : love >= 42 ? 'Colocataires amoureux' : 'Parfaits inconnus';
 const W = q => names[q % 2], G = q => names[1 - q % 2];
 const say = (list, q, o) => list[(QUESTIONS[q].id + t) % list.length].replace(/\{W\}/g, W(q)).replace(/\{G\}/g, G(q)).replace(/\{dW\}/g, de(W(q))).replace(/\{k\}/g, QUESTIONS[q].k).replace(/\{o\}/g, o || '');
 const res = q => game.results[q] ? game.results[q][t] : null, ok = q => res(q) === true, ko = q => res(q) === false;
 const g = [ 0, 0 ], lines = [];
 QUESTIONS.forEach((_, q) => {
  if (ok(q)) g[1 - q % 2]++;
 });
 lines.push(g[0] === g[1] ? `Égalité : ${names[0]} et ${names[1]} se connaissent aussi bien, ou aussi mal, l’un que l’autre.` : `${names[g[0] > g[1] ? 0 : 1]} connaît mieux l’autre : ${Math.max(g[0], g[1])} bonnes réponses contre ${Math.min(g[0], g[1])}.`);
 const all = QUESTIONS.map((_, q) => q), open = q => QUESTIONS[q].t === 'open';
 const one = (arr, salt) => arr.length ? arr[(game.gid * 7 + t * 3 + salt) % arr.length] : undefined;
 const missed = all.filter(ko), found = all.filter(ok);
 const miss = one(missed.filter(open).length ? missed.filter(open) : missed, 1);
 const hit = one(found.filter(open).length ? found.filter(open) : found, 2);
 lines.push(miss === undefined ? 'Aucune erreur. Soit vous êtes fusionnels, soit vous avez triché.' : say(SAY_MISS, miss));
 if (hit !== undefined) lines.push(say(SAY_HIT, hit));
 const pick = q => game.picks[q] ? game.picks[q][t] : null;
 const tq = one(all.filter(q => !open(q) && [ 0, 1, 2, 3 ].includes(pick(q)) && q !== miss && q !== hit), 3);
 if (tq !== undefined) lines.push(say(SAY_PICK, tq, QUESTIONS[tq].o[pick(tq)].replace(/\{A\}/g, W(tq)).replace(/\{B\}/g, G(tq))));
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
