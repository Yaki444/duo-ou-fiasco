function cleanTeam(d) {
 if (!d || typeof d !== 'object' || typeof d.id !== 'string') return null;
 return {
  id: d.id.slice(0, 20),
  v: d.v | 0,
  joined: +d.joined || 0,
  gone: !!d.gone,
  lock: typeof d.lock === 'string' ? d.lock.slice(0, 12) : null,
  names: [ 0, 1 ].map(i => String(Array.isArray(d.names) && d.names[i] || '?').slice(0, 16))
 };
}

let healT = 0;

function mergeGame(raw) {
 const d = cleanGame(raw);
 if (!d) return;
 if (d.rev > game.rev || d.rev === game.rev && d.by > game.by) {
  const prev = game;
  game = d;
  effects(prev, game);
  render();
 } else if (d.rev < game.rev || d.by !== game.by) {
  clearTimeout(healT);
  healT = setTimeout(() => {
   if (game.rev > 0) pub('g', game);
  }, 300 + Math.random() * 700);
 }
}

function commit(patch) {
 const prev = game;
 game = cleanGame(Object.assign({}, game, patch, {
  rev: game.rev + 1,
  by: me.id
 })) || prev;
 if (game === prev) return;
 pub('g', game);
 effects(prev, game);
 render();
}

function mergeTeam(t, raw) {
 const d = cleanTeam(raw);
 if (!d) return;
 const cur = teamsDoc[t];
 let take;
 if (!cur) take = true; else if (cur.id === d.id) take = d.v > cur.v; else if (cur.gone) take = !d.gone; else if (d.gone) take = false; else take = d.joined < cur.joined || d.joined === cur.joined && d.id < cur.id;
 if (!take) {
  if (me.team === t && cur.id === me.id && d.id !== me.id) pub('t/' + t, cur);
  return;
 }
 teamsDoc[t] = d;
 if (d.id === me.id) {
  if (me.team === t) {
   if (d.v > me.v) {
    me.v = d.v;
    save();
   }
  } else if (!d.gone) {
   teamsDoc[t] = Object.assign({}, d, {
    v: d.v + 1,
    gone: true
   });
   pub('t/' + t, teamsDoc[t]);
  }
 } else if (me.team === t && !d.gone) {
  me.team = null;
  me.lock = null;
  save();
  notice = 'Votre pupitre est maintenant tenu par un autre téléphone.';
 }
 render();
}

function publishTeam() {
 me.v++;
 save();
 teamsDoc[me.team] = myDoc();
 pub('t/' + me.team, teamsDoc[me.team]);
}

let AC = null;

function wake() {
 try {
  AC = AC || new (window.AudioContext || window.webkitAudioContext);
  if (AC.state === 'suspended') AC.resume();
 } catch (e) {}
}

document.addEventListener('pointerdown', wake, true);

function beep(f, at, dur, type, vol) {
 const o = AC.createOscillator(), g = AC.createGain();
 o.type = type || 'square';
 o.frequency.value = f;
 g.gain.setValueAtTime(1e-4, at);
 g.gain.linearRampToValueAtTime(vol || .07, at + .01);
 g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
 o.connect(g);
 g.connect(AC.destination);
 o.start(at);
 o.stop(at + dur + .03);
}

function sfx(k) {
 if (!me.sound || !AC || AC.state !== 'running') return;
 try {
  const t = AC.currentTime + .02;
  if (k === 'lock') {
   beep(660, t, .09);
   beep(880, t + .1, .14);
  } else if (k === 'reveal') {
   for (let i = 0; i < 16; i++) beep(180 + i * 14, t + i * .07, .05, 'triangle', .09);
   [ 523, 659, 784, 1047 ].forEach((f, i) => beep(f, t + 1.2 + i * .09, .35));
  } else if (k === 'tada') {
   [ 523, 659, 784, 1047 ].forEach((f, i) => beep(f, t + i * .09, .35));
  } else if (k === 'ok') {
   [ 784, 988, 1319 ].forEach((f, i) => beep(f, t + i * .08, .3, 'triangle', .1));
  } else if (k === 'ko') {
   beep(110, t, .55, 'sawtooth', .09);
   beep(104, t, .55, 'sawtooth', .09);
  } else if (k === 'win') {
   [ 523, 523, 523, 659, 784, 659, 784, 1047 ].forEach((f, i) => beep(f, t + i * .14, .3));
  }
 } catch (e) {}
}

function effects(prev, g) {
 if (!ui.live) return;
 const same = prev.started && g.started && prev.gid === g.gid && prev.q === g.q && prev.turn === g.turn;
 if (same && prev.stage === 'oral' && g.stage === 'revealed') {
  if (calm()) sfx('tada'); else {
   ui.rollUntil = Date.now() + 1200;
   setTimeout(render, 1230);
   sfx('reveal');
  }
 }
 if (same && prev.stage === 'revealed' && g.stage === 'judged') {
  const t = curTeam(), ok = !!(g.results[g.q] && g.results[g.q][t]);
  stamp(t, ok, pts(QUESTIONS[g.q]));
  sfx(ok ? 'ok' : 'ko');
 }
 if (g.started && g.stage === 'end' && prev.stage !== 'end') sfx('win');
 if (!prev.started && g.started) sfx('tada');
}

let stampTimer = 0;

function stamp(t, ok, p) {
 const el = $('#stamp');
 el.className = 'stamp ' + (ok ? 'ok' : 'ko');
 el.innerHTML = `<div class="stamp-in"><span class="s1">${ok ? 'Bravo !' : 'Fiasco !'}</span>` + `<span class="s2">${ok ? '+' + p : '0 point'} pour les ${TEAMS[t].n}</span></div>`;
 el.hidden = false;
 clearTimeout(stampTimer);
 stampTimer = setTimeout(() => {
  el.hidden = true;
 }, 1300);
}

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
 const q = QUESTIONS[game.q], r = roundOf(game.q);
 return `<div class="chips"><span class="chip">Manche ${r + 1} · ${ROUNDS[r].name}</span>` + `<span class="chip">${extra || 'Question ' + (game.q + 1) + ' sur ' + QUESTIONS.length}</span>` + `<span class="chip pts">${plural(pts(q))}</span></div>`;
}

const pair = t => esc(tn(t)[0]) + ' &amp; ' + esc(tn(t)[1]);

function locksHTML() {
 return game.teams.map(t => `<li class="${locked(t) ? 'ok' : ''}" style="--c:${TEAMS[t].c}">${TEAMS[t].n}${locked(t) ? ' ✓' : ' …'}</li>`).join('');
}

function waitingText() {
 const late = game.teams.filter(t => !locked(t)).map(t => 'les ' + TEAMS[t].n);
 return late.length ? 'On attend ' + late.join(' et ') + '.' : 'Tout le monde a répondu.';
}

function vLobby() {
 const teams = present(), link = location.href.split('?')[0].split('#')[0] + '#' + me.room;
 const msg = 'Soirée jeu : ouvrez ce lien, un téléphone par couple. ' + link;
 const rows = teams.length ? teams.map(t => `<li style="--c:${TEAMS[t].c}"><span class="dot"></span><b>${TEAMS[t].n}</b><span class="who">${pair(t)}</span>` + `${t === me.team ? '<span class="badge">vous</span>' : ''}${teamsDoc[t].id === game.host ? '<span class="badge">anime</span>' : ''}</li>`).join('') : `<li><span class="who">Personne pour l’instant.</span></li>`;
 const hostTeam = teams.find(t => teamsDoc[t].id === game.host);
 const control = isHost() ? `<button type="button" class="btn" data-act="start" ${teams.length < 2 ? 'disabled' : ''}>Lancer le jeu</button>\n       <p class="note">${teams.length < 2 ? 'Il faut au moins deux couples pour lancer.' : teams.length + ' couples sur le plateau. Lancez quand tout le monde est là.'}</p>` : `<p class="note">${hostTeam !== undefined ? 'Les ' + TEAMS[hostTeam].n + ' lancent le jeu quand tout le monde est là.' : 'En attente du lancement.'}</p>`;
 return `<div class="chips"><span class="chip">Partie ${esc(me.room)}</span><span class="chip">${teams.length} pupitre${teams.length > 1 ? 's' : ''} occupé${teams.length > 1 ? 's' : ''}</span></div>\n    <h2 class="show on-pink">Les pupitres</h2>\n    <ul class="rank">${rows}</ul>\n    <div class="frame"><div class="card">\n      <p class="role"><b>Invitez les autres couples.</b> Un téléphone par couple, tout le monde ouvre ce lien.</p>\n      <input class="inp" id="shareLink" type="text" readonly aria-label="Lien de la partie" value="${esc(link)}">\n      <div class="two">\n        <a class="btn ok" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>\n        <button type="button" class="btn" data-act="copy">${ui.copied ? 'Lien copié' : 'Copier le lien'}</button>\n      </div>\n    </div></div>\n    ${control}\n    <div class="tools">\n      <button type="button" class="link" data-act="leave">${me.team !== null ? 'Changer de pupitre' : 'Prendre un pupitre'}</button>\n      <button type="button" class="link" data-act="quit">${ui.confirm ? 'Appuyer encore pour quitter' : 'Quitter cette partie'}</button>\n    </div>`;
}

function vWrite() {
 const q = QUESTIONS[game.q], c = curQ();
 const hostTool = isHost() ? `<div class="tools"><button type="button" class="link" data-act="force">${ui.confirm ? 'Appuyer encore pour passer à l’oral' : 'Débloquer : passer à l’oral sans attendre'}</button></div>` : '';
 const locks = `<ol class="pass" id="locks" aria-label="Qui a répondu">${locksHTML()}</ol>`;
 if (!playing()) {
  return chips() + locks + `<div class="frame"><div class="card center">\n      <p class="show">Chut…</p>\n      <p class="role">Les couples répondent en secret, chacun sur son téléphone.</p>\n      <p class="hint" id="waiting">${waitingText()}</p>\n    </div></div>` + hostTool;
 }
 const t = me.team, W = esc(Wn(t)), G = esc(Gn(t));
 if (me.lock === lockKey()) {
  return chips() + locks + `<div class="frame"><div class="card center">\n      <p class="show">C’est dans la boîte !</p>\n      <p class="role">La réponse ${esc(de(Wn(t)))} est verrouillée.</p>\n      <p class="hint" id="waiting">${waitingText()}</p>\n      <button type="button" class="link" data-act="edit">Modifier la réponse</button>\n    </div></div>` + hostTool;
 }
 const ready = q.t === 'qcm' ? c.pick !== null : c.draft.trim() !== '';
 const body = q.t === 'qcm' ? `<div class="opts">` + q.o.map((o, i) => `<button type="button" class="opt" data-act="pick" data-i="${i}" aria-pressed="${c.pick === i}"><span class="k">${'ABCD'[i]}</span><span>${esc(fill(o, t))}</span></button>`).join('') + `</div>` : `<div><label class="lbl" for="openAns">Réponse courte : un mot, un lieu, un titre</label>` + `<input class="inp" id="openAns" type="text" maxlength="60" autocomplete="off" value="${esc(c.draft)}"></div>`;
 return chips() + locks + `<div class="frame"><div class="card">\n    <p class="role"><b>${W}</b> répond en secret. <b>${G}</b>, on ne regarde pas !</p>\n    <h2 class="question">${esc(fill(q.q, t))}</h2>\n    ${body}\n    <button type="button" class="btn" id="lockBtn" data-act="lock" ${ready ? '' : 'disabled'}>Verrouiller la réponse</button>\n  </div></div>` + hostTool;
}

