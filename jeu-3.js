function confetti() {
 const c = $('#confetti');
 if (!c || calm()) return;
 const x = c.getContext('2d'), cols = [ '#ffd034', '#19c9c2', '#fff4d9', '#ff5347', '#4a93ff' ];
 const w = c.width = innerWidth, h = c.height = innerHeight;
 const bits = Array.from({
  length: 90
 }, () => ({
  x: Math.random() * w,
  y: -Math.random() * h,
  s: 6 + Math.random() * 8,
  v: 2 + Math.random() * 3,
  a: Math.random() * 6,
  c: cols[Math.random() * cols.length | 0]
 }));
 const t0 = performance.now();
 (function tick(now) {
  if (!c.isConnected) return;
  x.clearRect(0, 0, w, h);
  if (now - t0 > 6e3) return;
  bits.forEach(b => {
   b.y += b.v;
   b.a += .08;
   x.save();
   x.translate(b.x + Math.sin(b.a) * 12, b.y);
   x.rotate(b.a);
   x.fillStyle = b.c;
   x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
   x.restore();
   if (b.y > h + 20) b.y = -20;
  });
  requestAnimationFrame(tick);
 })(t0);
}

function chips(extra) {
 return `<div class="chips"><span class="chip">${extra || 'Question ' + (game.q + 1) + '/' + QUESTIONS.length}</span>` + `<span class="chip pts">${plural(pts(QUESTIONS[game.q]))}</span></div>`;
}

const pair = t => esc(tn(t)[0]) + ' &amp; ' + esc(tn(t)[1]);

function locksHTML() {
 return game.teams.map(t => `<li class="${locked(t) ? 'ok' : 'wait'}" style="--c:${TEAMS[t].c}">${face(t, 'sm')}<b>${L(t)}</b>` + `<span class="end">${locked(t) ? '✓ a répondu' : 'en attente…'}</span></li>`).join('');
}

function vLobby() {
 const teams = present(), link = location.href.split('?')[0].split('#')[0] + '#' + me.room;
 const msg = 'Soirée jeu : ouvrez ce lien, un téléphone par couple. ' + link;
 const rows = teams.map(t => `<li style="--c:${TEAMS[t].c}"><span class="dot"></span><b>${L(t)}</b>` + `${t === me.team ? '<span class="badge">vous</span>' : ''}<span class="who">${pair(t)}</span></li>`).join('');
 const control = isHost() ? `<button type="button" class="btn" data-act="start" ${teams.length < 2 ? 'disabled' : ''}>Lancer le jeu</button>` : `<p class="note">En attente du lancement.</p>`;
 return `<h2 class="show on-pink">Les équipes</h2>\n    <ul class="rank">${rows}</ul>\n    <div class="card">\n      <p class="role"><b>Envoyez ce lien aux autres couples.</b></p>\n      <input class="inp" id="shareLink" type="text" readonly aria-label="Lien de la partie" value="${esc(link)}">\n      <div class="two">\n        <a class="btn ok" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>\n        <button type="button" class="btn" data-act="copy">${ui.copied ? 'Lien copié' : 'Copier le lien'}</button>\n      </div>\n    </div>\n    ${control}\n    <div class="tools">\n      <button type="button" class="link" data-act="leave">${me.team !== null ? 'Changer d’équipe' : 'Rejoindre'}</button>\n      <button type="button" class="link" data-act="quit">${ui.confirm ? 'Appuyer encore pour quitter' : 'Quitter cette partie'}</button>\n    </div>`;
}

function vWrite() {
 const q = QUESTIONS[game.q], c = curQ();
 const hostTool = isHost() ? `<div class="tools"><button type="button" class="link" data-act="force">${ui.confirm ? 'Appuyer encore pour passer à l’oral' : 'Débloquer : passer à l’oral'}</button></div>` : '';
 const locks = `<ul class="recap" id="locks" aria-label="Qui a répondu">${locksHTML()}</ul>`;
 if (!playing()) return chips() + `<p class="note">Les couples répondent en secret.</p>` + locks + hostTool;
 const t = me.team, W = esc(Wn(t)), G = esc(Gn(t));
 if (me.lock === lockKey()) {
  return chips() + `<div class="card center">\n      <p class="show">C’est dans la boîte !</p>\n      <button type="button" class="link" data-act="edit">Modifier la réponse</button>\n    </div>` + locks + hostTool;
 }
 const ready = q.t === 'qcm' ? c.pick !== null : c.draft.trim() !== '';
 const body = q.t === 'qcm' ? `<div class="opts">` + q.o.map((o, i) => `<button type="button" class="opt" data-act="pick" data-i="${i}" aria-pressed="${c.pick === i}"><span class="k">${'ABCD'[i]}</span><span>${esc(fill(o, t))}</span></button>`).join('') + `</div>` : `<div><label class="lbl" for="openAns">Réponse courte : un mot, un lieu, un titre</label>` + `<input class="inp" id="openAns" type="text" maxlength="60" autocomplete="off" value="${esc(c.draft)}"></div>`;
 return chips() + `<div class="card">\n    <div class="duo">${pface(t, game.q % 2)}<p class="role"><b>${W}</b> répond en secret. <b>${G}</b>, on ne regarde pas !</p></div>\n    <h2 class="question">${esc(fill(q.q, t))}</h2>\n    ${body}\n    <button type="button" class="btn" id="lockBtn" data-act="lock" ${ready ? '' : 'disabled'}>Verrouiller la réponse</button>\n  </div>` + locks + hostTool;
}

function passage() {
 const res = game.results[game.q] || [];
 return `<ol class="pass" aria-label="Ordre de passage">` + order().map((t, i) => {
  const r = res[t], st = r === true ? 'ok' : r === false ? 'ko' : i === game.turn ? 'now' : '';
  return `<li class="${st}" style="--c:${TEAMS[t].c}">${L(t)}${r === true ? ' ✓' : r === false ? ' ✗' : ''}</li>`;
 }).join('') + `</ol>`;
}

function vTurn() {
 const t = curTeam(), q = QUESTIONS[game.q], mine = t === me.team, col = `style="--c:${TEAMS[t].c}"`;
 const W = esc(Wn(t)), G = esc(Gn(t)), lastTeam = game.turn === game.teams.length - 1;
 const res = (game.results[game.q] || [])[t], rolling = Date.now() < ui.rollUntil;
 const hostSkip = isHost() && !mine ? `<div class="tools"><button type="button" class="link" data-act="skip">${ui.confirm ? 'Appuyer encore pour passer ce couple' : 'Débloquer ce tour'}</button></div>` : '';
 const head = chips() + passage();
 if (game.stage === 'oral') {
  const list = q.t === 'qcm' ? `<ul class="choices">` + q.o.map(o => `<li>${esc(fill(o, t))}</li>`).join('') + `</ul>` : '';
  return head + `<div class="card center">\n      <p class="turn" ${col}>${L(t)}</p>\n      <h2 class="question">${esc(fill(q.q, t))}</h2>\n      ${list}\n      ${pface(t, 1 - game.q % 2, 'big')}\n      <p class="role"><b>${G}</b> répond à voix haute.</p>\n      ${mine ? `<button type="button" class="btn" data-act="reveal">Révéler la réponse ${esc(de(Wn(t)))}</button>` : ''}\n    </div>` + hostSkip;
 }
 let under = '';
 if (!rolling && game.stage === 'revealed') under = mine ? `<div class="two">\n        <button type="button" class="btn ok" data-act="verdict" data-ok="1">Bonne réponse</button>\n        <button type="button" class="btn ko" data-act="verdict" data-ok="0">Mauvaise réponse</button>\n      </div>` : `<p class="note">${W} valide ou non.</p>`;
 if (game.stage === 'judged') under = `<p class="vq">${res ? 'Bonne réponse : +' + pts(q) : 'Mauvaise réponse : 0 point'}</p>` + (mine ? `<button type="button" class="btn" data-act="nextTeam">${lastTeam ? 'Voir les scores' : 'Couple suivant'}</button>\n      <div class="tools"><button type="button" class="link" data-act="undo">Changer le verdict</button></div>` : '');
 return head + `<div class="card center">\n    <p class="turn" ${col}>${L(t)}</p>\n    <p class="question small">${esc(fill(q.q, t))}</p>\n    ${pface(t, game.q % 2, 'big')}\n    <p class="role">${rolling ? 'Roulement de tambour…' : 'Réponse ' + esc(de(Wn(t)))}</p>\n    <p class="answer${rolling || game.stage === 'judged' ? ' still' : ''}">${rolling ? '…' : esc(game.answer || '(pas de réponse)')}</p>\n  </div>` + under + hostSkip;
}

const hBig = s => (6 + 54 * Math.min(Math.max(s, 0), MAXPTS) / MAXPTS).toFixed(1) + '%';

function boardHTML(anim) {
 const res = game.results[game.q] || [], p = pts(QUESTIONS[game.q]);
 const top = Math.max.apply(null, game.teams.map(t => game.scores[t]));
 return `<div class="strip big${anim ? '' : ' still'}">` + game.teams.map((t, i) => {
  const won = res[t] === true, prev = anim && won ? game.scores[t] - p : game.scores[t];
  const gain = anim && (res[t] === true || res[t] === false) ? `<span class="gain ${won ? 'ok' : 'ko'}">${won ? '+' + p : '0'}</span>` : '';
  return `<div class="col" style="--c:${TEAMS[t].c};--d:${(.3 + i * .5).toFixed(1)}s"><div class="track">${gain}${face(t, top > 0 && game.scores[t] === top ? 'lead' : '')}` + `<div class="bar" style="--h:${hBig(game.scores[t])};--from:${hBig(prev)}"><span class="num">${game.scores[t]}</span></div></div>` + `<span class="lab">${L(t)}</span></div>`;
 }).join('') + `</div>`;
}

function vBoard() {
 const last = game.q === QUESTIONS.length - 1, endOfRound = endsRound(game.q), r = roundOf(game.q);
 const res = game.results[game.q] || [];
 const title = last ? 'Fin du jeu' : endOfRound ? 'Fin de la manche ' + (r + 1) : 'Les scores';
 const rows = ui.fix ? game.teams.map(t => `<div class="fixrow" style="--c:${TEAMS[t].c}"><span class="dot"></span><b>${L(t)}</b>\n        <span class="end">${plural(game.scores[t])}</span>\n        <button type="button" data-act="adj" data-t="${t}" data-d="-1" aria-label="Retirer 1 point à ${L(t)}">−</button>\n        <button type="button" data-act="adj" data-t="${t}" data-d="1" aria-label="Ajouter 1 point à ${L(t)}">+</button></div>`).join('') : '';
 const nextLabel = last ? 'Lancer le final' : endOfRound ? 'Manche suivante' : 'Question suivante';
 const canNext = last ? boss() : playing();
 return chips('Après la question ' + (game.q + 1)) + `<h2 class="show on-pink">${title}</h2>` + boardHTML(!ui.fix && !ui.confirm) + rows + (canNext ? `<button type="button" class="btn" data-act="next">${nextLabel}</button>` : last ? '' : `<p class="note">Les joueurs lancent la suite depuis leur téléphone.</p>`) + (isHost() ? `<div class="tools"><button type="button" class="link" data-act="fix">${ui.fix ? 'Terminer la correction' : 'Corriger un score'}</button></div>` : '');
}
