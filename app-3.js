function passage() {
 const res = game.results[game.q] || [];
 return `<ol class="pass" aria-label="Ordre de passage">` + order().map((t, i) => {
  const r = res[t], st = r === true ? 'ok' : r === false ? 'ko' : i === game.turn ? 'now' : '';
  return `<li class="${st}" style="--c:${TEAMS[t].c}">${TEAMS[t].n}${r === true ? ' ✓' : r === false ? ' ✗' : ''}</li>`;
 }).join('') + `</ol>`;
}

function vTurn() {
 const t = curTeam(), q = QUESTIONS[game.q], mine = t === me.team, col = `style="--c:${TEAMS[t].c}"`;
 const W = esc(Wn(t)), G = esc(Gn(t)), lastTeam = game.turn === game.teams.length - 1;
 const res = (game.results[game.q] || [])[t], rolling = Date.now() < ui.rollUntil;
 const hostSkip = isHost() && !mine ? `<div class="tools"><button type="button" class="link" data-act="skip">${ui.confirm ? 'Appuyer encore pour passer ce couple' : 'Débloquer : passer au couple suivant'}</button></div>` : '';
 if (game.stage === 'oral') {
  const list = q.t === 'qcm' ? `<ul class="choices">` + q.o.map(o => `<li>${esc(fill(o, t))}</li>`).join('') + `</ul>` : '';
  return chips() + passage() + `<div class="frame"><div class="card center">\n      <p class="turn" ${col}>${mine ? 'À vous, les ' + TEAMS[t].n + ' !' : 'Au tour des ' + TEAMS[t].n}</p>\n      <p class="role"><b>${G}</b>, à voix haute : qu’a répondu <b>${W}</b> ?</p>\n      <h2 class="question">${esc(fill(q.q, t))}</h2>\n      ${list}\n      ${mine ? `<button type="button" class="btn" data-act="reveal">Révéler la réponse ${esc(de(Wn(t)))}</button>` : `<p class="hint">Les ${TEAMS[t].n} révèlent la réponse depuis leur téléphone.</p>`}\n    </div></div>` + hostSkip;
 }
 let under = '';
 if (!rolling && game.stage === 'revealed') under = mine ? `<div class="verdict"><p class="vq">${W}, verdict ?</p><div class="two">\n        <button type="button" class="btn ok" data-act="verdict" data-ok="1">Bonne réponse</button>\n        <button type="button" class="btn ko" data-act="verdict" data-ok="0">Mauvaise réponse</button>\n      </div></div>` : `<p class="note">${W} tranche sur le téléphone des ${TEAMS[t].n}.</p>`;
 if (game.stage === 'judged') under = `<div class="verdict">\n      <p class="vq">${res ? 'Bonne réponse : +' + pts(q) + ' pour les ' : 'Raté : 0 point pour les '}${TEAMS[t].n}</p>` + (mine ? `<button type="button" class="btn" data-act="nextTeam">${lastTeam ? 'Voir le plateau' : 'Couple suivant'}</button>\n               <button type="button" class="link" data-act="undo">Changer le verdict</button>` : `<p class="note">Les ${TEAMS[t].n} passent ${lastTeam ? 'au plateau' : 'au couple suivant'} quand tout le monde a fini de rire.</p>`) + `</div>`;
 return chips() + passage() + `<div class="frame${rolling ? ' rolling' : ''}"><div class="card center">\n    <p class="turn" ${col}>Les ${TEAMS[t].n}</p>\n    <p class="question small">${esc(fill(q.q, t))}</p>\n    <p class="role">${rolling ? 'Roulement de tambour…' : `<b>${W}</b> a répondu`}</p>\n    <p class="answer${rolling || game.stage === 'judged' ? ' still' : ''}">${rolling ? '…' : esc(game.answer || '(pas de réponse)')}</p>\n  </div></div>` + under + hostSkip;
}

function boardHTML(anim) {
 const res = game.results[game.q] || [];
 return `<div class="strip big${anim ? '' : ' still'}">` + game.teams.map(t => {
  const prev = res[t] === true ? game.scores[t] - pts(QUESTIONS[game.q]) : game.scores[t];
  return `<div class="col" style="--c:${TEAMS[t].c}"><div class="track"><span class="num">${game.scores[t]}</span>` + `<div class="bar" style="--h:${hPct(game.scores[t])};--from:${hPct(prev)}"></div></div>` + `<span class="lab">${TEAMS[t].n}${t === me.team ? ' · vous' : ''}</span></div>`;
 }).join('') + `</div>`;
}

function vBoard() {
 const last = game.q === QUESTIONS.length - 1, endOfRound = endsRound(game.q), r = roundOf(game.q);
 const res = game.results[game.q] || [];
 const title = last ? 'Fin du jeu' : endOfRound ? 'Fin de la manche ' + (r + 1) : 'Le plateau';
 const rows = ui.fix ? game.teams.map(t => `<div class="fixrow" style="--c:${TEAMS[t].c}"><span class="dot"></span><b>${TEAMS[t].n}</b>\n        <span class="end">${plural(game.scores[t])}</span>\n        <button type="button" data-act="adj" data-t="${t}" data-d="-1" aria-label="Retirer 1 point aux ${TEAMS[t].n}">−</button>\n        <button type="button" data-act="adj" data-t="${t}" data-d="1" aria-label="Ajouter 1 point aux ${TEAMS[t].n}">+</button></div>`).join('') : `<ul class="recap">` + game.teams.map(t => `<li style="--c:${TEAMS[t].c}"><span class="dot"></span><b>${TEAMS[t].n}</b><span class="who">${pair(t)}</span>\n        <span class="end">${res[t] === true ? '✓ +' + pts(QUESTIONS[game.q]) : res[t] === false ? '✗ raté' : '·'}</span></li>`).join('') + `</ul>`;
 const nextLabel = last ? 'Voir le podium' : endOfRound ? 'Manche suivante' : 'Question suivante';
 return chips('Après la question ' + (game.q + 1)) + `<h2 class="show on-pink">${title}</h2>` + boardHTML(!ui.fix && !ui.confirm) + rows + (playing() ? `<button type="button" class="btn" data-act="next">${nextLabel}</button>` : `<p class="note">Les joueurs lancent la suite depuis leur téléphone.</p>`) + (isHost() ? `<div class="tools"><button type="button" class="link" data-act="fix">${ui.fix ? 'Terminer la correction' : 'Corriger un score'}</button></div>` : '');
}

function vEnd() {
 const ranked = game.teams.slice().sort((a, b) => game.scores[b] - game.scores[a]);
 const top = game.scores[ranked[0]], low = game.scores[ranked[ranked.length - 1]];
 const winners = ranked.filter(t => game.scores[t] === top), solo = winners.length === 1, w = winners[0];
 return `<canvas id="confetti" aria-hidden="true"></canvas>\n    <p class="tag">${solo ? 'Et le couple gagnant est…' : 'Impossible de les départager'}</p>\n    <h2 class="show on-pink">${solo ? 'Les ' + TEAMS[w].n + ' !' : 'Égalité au sommet !'}</h2>\n    <p class="tag">${solo ? pair(w) + ', duo en or de la soirée.' : winners.map(t => 'les ' + TEAMS[t].n).join(' et ') + ' finissent à ' + plural(top) + '.'}</p>` + boardHTML(false) + `<ol class="rank">` + ranked.map(t => `<li style="--c:${TEAMS[t].c}"><span class="dot"></span><b>${TEAMS[t].n}</b><span class="who">${pair(t)}</span>\n      ${game.scores[t] === top ? '<span class="badge">Duo en or</span>' : game.scores[t] === low ? '<span class="badge low">Fiasco</span>' : ''}\n      <span class="end">${plural(game.scores[t])}</span></li>`).join('') + `</ol>` + (isHost() ? `<button type="button" class="btn" data-act="again">Nouvelle partie</button>` : '');
}

const screen = () => !me.room ? 'home' : me.team === null && !me.watch ? 'join' : !game.started ? 'lobby' : 'game';

function viewId() {
 const s = screen();
 if (s === 'home' || s === 'join') return s;
 if (s === 'lobby') return 'lobby|' + ALL.map(t => here(t) ? teamsDoc[t].id + tn(t).join('&') : '').join('|') + '|' + [ game.host, me.team, ui.copied, ui.confirm ].join('|');
 const b = [ game.gid, game.q, game.turn, game.stage, me.team, isHost(), ui.fix, ui.confirm ].join('|');
 if (game.stage === 'board' || game.stage === 'end') return 'b|' + b + '|' + game.scores.join(',');
 if (writing()) return 'w|' + b + '|' + (me.lock === lockKey()) + '|' + curQ().pick;
 return 'o|' + b + '|' + (Date.now() < ui.rollUntil) + '|' + game.rev;
}

let lastView = '', lastScroll = '';

function buildStrip() {
 $('#strip').innerHTML = game.teams.map(t => `<div class="col" style="--c:${TEAMS[t].c}"><div class="track"><span class="num" data-num="${t}">0</span><div class="bar" data-bar="${t}"></div></div>` + `<span class="lab">${TEAMS[t].n}${t === me.team ? ' · vous' : ''}</span></div>`).join('');
 $('#strip').dataset.k = game.teams.join('') + ':' + me.team;
}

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
 const strip = $('#strip');
 if (!inGame) {
  strip.hidden = true;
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
  if (end && ui.confettiFor !== ck) {
   ui.confettiFor = ck;
   confetti();
  }
 } else {
  const l = $('#locks');
  if (l) l.innerHTML = locksHTML();
  const w = $('#waiting');
  if (w) w.textContent = waitingText();
 }
 strip.hidden = s !== 'game' || game.stage === 'board' || game.stage === 'end';
 if (s === 'game') {
  if (strip.dataset.k !== game.teams.join('') + ':' + me.team) buildStrip();
  game.teams.forEach(t => {
   strip.querySelector(`[data-num="${t}"]`).textContent = game.scores[t];
   strip.querySelector(`[data-bar="${t}"]`).style.setProperty('--h', hPct(game.scores[t]));
  });
 }
}

