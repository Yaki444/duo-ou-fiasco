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
   lines.push([ 'La question piège', hard.okN === 0 ? `Personne n’a eu bon à la question sur ${QUESTIONS[hard.k].k}.` : `La question sur ${QUESTIONS[hard.k].k} : ${hard.okN} couple sur ${n} seulement.` ]);
   lines.push([ 'La question cadeau', easy.okN === n ? `Tout le monde a eu bon à la question sur ${QUESTIONS[easy.k].k}.` : `La question sur ${QUESTIONS[easy.k].k} : ${easy.okN} couples sur ${n}.` ]);
  }
 }
 const pk = (k, t) => game.picks[k] ? game.picks[k][t] : null;
 const una = QUESTIONS.map((q, k) => k).find(k => QUESTIONS[k].t === 'qcm' && n > 1 && [ 0, 1, 2, 3 ].includes(pk(k, game.teams[0])) && game.teams.every(t => pk(k, t) === pk(k, game.teams[0])) && !/\{/.test(QUESTIONS[k].o[pk(k, game.teams[0])]));
 if (una !== undefined) lines.push([ 'Unanimité', `Les ${n} couples ont écrit la même chose à la question sur ${QUESTIONS[una].k} : « ${QUESTIONS[una].o[pk(una, game.teams[0])]} ».` ]);
 const mins = Math.round(sum(P, p => p.secs) / 60);
 if (mins >= 1) lines.push([ 'Temps de réflexion', `${mins} minute${mins > 1 ? 's' : ''} passée${mins > 1 ? 's' : ''} à écrire en secret, tous couples confondus.` ]);
 return `<div class="chips"><span class="chip">La soirée en chiffres</span></div>\n    <div class="card center"><p class="love" data-to="${good}" data-sfx="">${good}</p>\n      <p class="sub">${good > 1 ? 'bonnes réponses' : 'bonne réponse'} sur ${asked}</p></div>\n    <div class="card"><p class="sub">Filles contre garçons</p><ol class="rank pl duel">${duel}</ol><p class="note">${duelLine}</p></div>\n    <div class="card"><p class="sub">Couple par couple</p><ol class="rank">${couples}</ol></div>` + (lines.length ? `<div class="card"><ul class="lines quick">` + lines.map(x => `<li><b>${x[0]}</b>${esc(x[1])}</li>`).join('') + `</ul></div>` : '') + endNav('Voir le podium');
}

function vEnd() {
 const n = game.teams.length;
 if (game.show < n) {
  const t = verdictOrder()[game.show], v = analyse(t);
  return `<div class="chips"><span class="chip">Verdict ${game.show + 1}/${n}</span></div>\n    <div class="card center vc">\n      ${face(t, 'big')}\n      <p class="turn" style="--c:${TEAMS[t].c}">${L(t)}</p>\n      <p class="role">Taux d’amour</p>\n      <p class="love" data-to="${v.love}">${v.love} %</p>\n      <h2 class="show">${esc(v.title)}</h2>\n      <ul class="lines">${v.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>\n    </div>` + endNav(game.show === n - 1 ? 'Voir le palmarès' : 'Couple suivant');
 }
 if (game.show === n) return vAwards();
 if (game.show === n + 1) return vNumbers();
 const ranked = game.teams.slice().sort((a, b) => game.scores[b] - game.scores[a]);
 const top = game.scores[ranked[0]], low = game.scores[ranked[ranked.length - 1]];
 const winners = ranked.filter(t => game.scores[t] === top), solo = winners.length === 1, w = winners[0];
 return `<canvas id="confetti" aria-hidden="true"></canvas>\n    <h2 class="show on-pink">${solo ? L(w) + ' !' : 'Égalité au sommet !'}</h2>\n    <p class="tag">${solo ? pair(w) + ', duo en or de la soirée.' : winners.map(L).join(' et ') + ' finissent à ' + plural(top) + '.'}</p>` + boardHTML(false) + `<ol class="rank">` + ranked.map(t => `<li style="--c:${TEAMS[t].c}">${face(t, 'sm')}<b>${L(t)}</b>\n      ${game.scores[t] === top ? '<span class="badge">Duo en or</span>' : game.scores[t] === low ? '<span class="badge low">Fiasco</span>' : ''}\n      <span class="end">${plural(game.scores[t])} · ${analyse(t).love} %</span></li>`).join('') + `</ol>` + (boss() ? `<button type="button" class="btn" data-act="again">Nouvelle partie</button>` : '') + (boss() ? `<div class="tools"><button type="button" class="link" data-act="back">Revenir en arrière</button></div>` : '');
}

function countUp(el) {
 const to = +el.dataset.to, t0 = performance.now(), dur = el.dataset.sfx === undefined ? 1600 : 1200;
 (function tick(now) {
  if (!el.isConnected) return;
  const k = Math.min(1, (now - t0) / dur);
  el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + (el.dataset.sfx === undefined ? ' %' : el.dataset.sfx);
  if (k < 1) requestAnimationFrame(tick);
 })(t0);
}

const screen = () => !me.room ? 'home' : me.team === null && !me.watch ? 'join' : !game.started ? 'lobby' : 'game';

function viewId() {
 const s = screen();
 if (s === 'home' || s === 'join') return s;
 if (s === 'lobby') return 'lobby|' + ALL.map(t => here(t) ? teamsDoc[t].id + teamsDoc[t].team : '').join('|') + '|' + [ game.host, me.team, ui.copied, ui.confirm, ui.cfg, JSON.stringify(me.cfg) ].join('|');
 const b = [ game.gid, game.q, game.turn, game.stage, game.show, me.team, boss(), ui.fix, ui.confirm ].join('|');
 if (game.stage === 'board' || game.stage === 'end') return 'b|' + b + '|' + game.scores.join(',');
 if (writing()) return 'w|' + b + '|' + (me.lock === lockKey()) + '|' + curQ().pick;
 return 'o|' + b + '|' + (Date.now() < ui.rollUntil) + '|' + game.rev;
}

function fit() {
 const el = $('#game');
 el.style.zoom = '';
 const on = screen() === 'game' && game.stage !== 'end' && game.stage !== 'board' && !(writing() && QUESTIONS[game.q].t === 'open');
 if (!on) return;
 const over = document.documentElement.scrollHeight - window.innerHeight;
 if (over > 0 && el.offsetHeight > 0) el.style.zoom = Math.max(.7, (el.offsetHeight - over - 2) / el.offsetHeight).toFixed(3);
}

let lastView = '', lastScroll = '';

function render() {
 const s = screen(), inGame = s === 'lobby' || s === 'game';
 $('#join').hidden = inGame;
 $('#game').hidden = !inGame;
 $('#top').hidden = !inGame;
 $('#conn').hidden = !me.room || online() || !(ui.once || ui.slow);
 $('#conn').textContent = ui.once ? 'Connexion perdue, on se reconnecte…' : 'Connexion au plateau impossible pour l’instant. Vérifiez le réseau.';
 $('#notice').hidden = !notice;
 $('#notice').textContent = notice;
 const sb = $('#soundBtn');
 sb.setAttribute('aria-pressed', me.sound);
 sb.textContent = me.sound ? 'Son activé' : 'Son coupé';
 if (!inGame) {
  lastView = s;
  syncForm();
  return;
 }
 const v = viewId();
 if (v !== lastView) {
  lastView = v;
  const end = s === 'game' && game.stage === 'end';
  $('#game').innerHTML = s === 'lobby' ? vLobby() : end ? vEnd() : game.stage === 'board' ? vBoard() : writing() ? vWrite() : vTurn();
  const sc = s + '|' + [ game.gid, game.q, game.turn, game.stage, s === 'game' && !writing(), me.lock ].join('|');
  if (sc !== lastScroll) {
   lastScroll = sc;
   window.scrollTo(0, 0);
  }
  const ck = game.gid + ':' + game.stage;
  if (end && game.show >= game.teams.length + 2 && ui.confettiFor !== ck) {
   ui.confettiFor = ck;
   confetti();
  }
  const lv = $('.love');
  if (lv && !calm()) countUp(lv);
  fit();
 } else {
  const l = $('#locks');
  if (l) l.innerHTML = locksHTML();
 }
}

function advance() {
 if (game.turn + 1 >= game.teams.length) commit({
  stage: 'board',
  turn: 0,
  answer: null
 }); else commit({
  turn: game.turn + 1,
  stage: 'oral',
  answer: null
 });
}

const act = {
 pick(b) {
  if (playing()) curQ().pick = +b.dataset.i;
 },
 lock() {
  if (!playing() || !writing()) return;
  const q = QUESTIONS[game.q], c = curQ();
  const text = q.t === 'qcm' ? c.pick === null ? '' : fill(q.o[c.pick], me.team) : c.draft.trim();
  if (!text) return;
  me.answers = {
   [lockKey()]: text
  };
  me.picks = {
   [lockKey()]: q.t === 'qcm' ? c.pick : null
  };
  me.times = {
   [lockKey()]: Math.min(600, Math.max(1, Math.round((Date.now() - (c.at || Date.now())) / 1e3)))
  };
  me.lock = lockKey();
  publishTeam();
  sfx('lock');
 },
 edit() {
  if (playing() && writing() && me.lock === lockKey()) {
   me.lock = null;
   publishTeam();
  }
 },
 force() {
  if (!boss() || !writing()) return;
  if (!ui.confirm) {
   ui.confirm = true;
   return;
  }
  commit({
   force: lockKey()
  });
 },
 reveal() {
  if (!boss() || game.stage !== 'oral' || !allLocked()) return;
  const t = curTeam(), d = teamsDoc[t], has = !!d && d.lock === lockKey();
  const text = has ? d.ans || '' : '';
  const answers = game.answers.slice(), picks = game.picks.slice(), times = game.times.slice();
  answers[game.q] = (answers[game.q] || [ null, null, null ]).slice();
  answers[game.q][t] = text;
  picks[game.q] = (picks[game.q] || [ null, null, null ]).slice();
  picks[game.q][t] = has ? d.pick : null;
  times[game.q] = (times[game.q] || [ null, null, null ]).slice();
  times[game.q][t] = has ? d.secs : null;
  commit({
   stage: 'revealed',
   answer: text,
   answers: answers,
   picks: picks,
   times: times
  });
 },
 verdict(b) {
  const t = curTeam();
  if (!boss() || game.stage !== 'revealed') return;
  const ok = b.dataset.ok === '1', results = game.results.slice(), scores = game.scores.slice();
  results[game.q] = (results[game.q] || [ null, null, null, null ]).slice();
  results[game.q][t] = ok;
  if (ok) scores[t] += pts(QUESTIONS[game.q]);
  commit({
   stage: 'judged',
   results: results,
   scores: scores
  });
 },
 undo() {
  const t = curTeam();
  if (!boss() || game.stage !== 'judged') return;
  const results = game.results.slice(), scores = game.scores.slice();
  const row = (results[game.q] || [ null, null, null, null ]).slice();
  if (row[t] === true) scores[t] = Math.max(0, scores[t] - pts(QUESTIONS[game.q]));
  row[t] = null;
  results[game.q] = row;
  commit({
   stage: 'revealed',
   results: results,
   scores: scores
  });
 },
 nextTeam() {
  if (boss() && game.stage === 'judged') advance();
 },
 next() {
  if (!boss() || game.stage !== 'board') return;
  if (game.q >= QUESTIONS.length - 1) commit({
   stage: 'end',
   show: 0
  }); else commit({
   q: game.q + 1,
   turn: 0,
   stage: 'oral',
   answer: null,
   force: null
  });
 },
 more() {
  if (boss() && game.stage === 'end' && game.show < game.teams.length + 2) commit({
   show: game.show + 1
  });
 },
 back() {
  if (boss() && game.stage === 'end' && game.show > 0) commit({
   show: game.show - 1
  });
 },
 fix() {
  if (boss()) ui.fix = !ui.fix;
 },
 adj(b) {
  if (!boss() || game.stage !== 'board') return;
  const scores = game.scores.slice(), t = +b.dataset.t;
  scores[t] = Math.max(0, Math.min(maxPts(), scores[t] + +b.dataset.d));
  commit({
   scores: scores
  });
 },
 start() {
  const teams = present(), c = cfg();
  if (!boss() || game.started || teams.length < 2 || !c.th.length) return;
  const qs = draw(c);
  if (!qs.length) return;
  ui.cfg = false;
  commit({
   started: true,
   gid: game.gid + 1,
   teams: teams,
   qs: qs,
   q: 0,
   turn: 0,
   stage: 'oral',
   answer: null,
   results: [],
   scores: [ 0, 0, 0, 0 ],
   force: null,
   answers: [],
   picks: [],
   times: [],
   show: 0
  });
 },
 cfg() {
  if (boss() && !game.started) ui.cfg = !ui.cfg;
 },
 cfgN(b) {
  if (boss()) me.cfg = Object.assign(cfg(), {
   n: +b.dataset.n
  });
 },
 cfgLv(b) {
  if (boss()) me.cfg = Object.assign(cfg(), {
   lv: +b.dataset.lv
  });
 },
 cfgTh(b) {
  if (!boss()) return;
  const c = cfg(), th = b.dataset.th;
  c.th = c.th.includes(th) ? c.th.filter(x => x !== th) : c.th.concat(th);
  me.cfg = c;
 },
 cfgAll() {
  if (!boss()) return;
  const c = cfg();
  c.th = c.th.length === THEMES.length ? [] : THEMES.map(x => x[0]);
  me.cfg = c;
 },
 again() {
  if (boss() && game.stage === 'end') commit({
   started: false
  });
 },
 leave() {
  if (me.team !== null) {
   const t = me.team;
   me.v++;
   teamsDoc[t] = Object.assign(myDoc(), {
    gone: true
   });
   pub('t/' + t, teamsDoc[t]);
   me.team = null;
   me.lock = null;
  }
  me.watch = false;
  ui.sel = null;
  ui.picked = false;
 },
 copy() {
  const el = $('#shareLink');
  const done = () => {
   ui.copied = true;
   render();
   setTimeout(() => {
    ui.copied = false;
    render();
   }, 2e3);
  };
  try {
   navigator.clipboard.writeText(el.value).then(done, () => {
    el.focus();
    el.select();
   });
  } catch (e) {
   el.focus();
   el.select();
  }
 },
 quit() {
  if (!ui.confirm) {
   ui.confirm = true;
   return;
  }
  if (me.team !== null) act.leave();
  me.room = null;
  me.watch = false;
  save();
  try {
   history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
  setTimeout(() => location.reload(), 300);
 }
};
