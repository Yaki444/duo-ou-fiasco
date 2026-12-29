function slide(f0, f1, at, dur, type, vol) {
 const o = AC.createOscillator(), g = AC.createGain();
 o.type = type;
 o.frequency.setValueAtTime(f0, at);
 o.frequency.exponentialRampToValueAtTime(f1, at + dur);
 g.gain.setValueAtTime(1e-4, at);
 g.gain.linearRampToValueAtTime(vol, at + .03);
 g.gain.setValueAtTime(vol, at + dur * .8);
 g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
 o.connect(g);
 g.connect(AC.destination);
 o.start(at);
 o.stop(at + dur + .03);
}

function boardSfx(g) {
 if (!me.sound || !AC || AC.state !== 'running') return;
 if (calm()) {
  sfx('tada');
  return;
 }
 try {
  const res = g.results[g.q] || [], t0 = AC.currentTime;
  g.teams.forEach((t, i) => {
   const at = t0 + colDelay(i);
   if (res[t] === true) {
    slide(240, 900, at, .85, 'triangle', .12);
    beep(1175, at + .9, .16, 'square', .06);
    beep(1568, at + 1.02, .22, 'square', .06);
   } else if (res[t] === false) {
    slide(311, 294, at + .1, .28, 'sawtooth', .07);
    slide(277, 262, at + .42, .28, 'sawtooth', .07);
    slide(247, 165, at + .74, .7, 'sawtooth', .07);
   }
  });
 } catch (e) {}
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
 if (g.started && g.stage === 'end' && (prev.stage !== 'end' || prev.show !== g.show)) sfx(g.show >= g.teams.length + 2 ? 'win' : 'reveal');
 if (g.started && g.stage === 'board' && prev.stage !== 'board') boardSfx(g);
 if (!prev.started && g.started) sfx('tada');
}

let stampTimer = 0;

function stamp(t, ok, p) {
 const el = $('#stamp');
 el.className = 'stamp ' + (ok ? 'ok' : 'ko');
 el.innerHTML = `<div class="stamp-in"><span class="s1">${ok ? 'Bravo !' : 'Fiasco !'}</span>` + `<span class="s2">${ok ? '+' + p : '0 point'} pour ${L(t)}</span></div>`;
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
 return `<div class="chips"><span class="chip">${extra || 'Question ' + (game.q + 1) + '/' + QUESTIONS.length}</span>` + `<span class="chip pts">${plural(pts(QUESTIONS[game.q]))}</span>` + (extra ? '' : `<span class="chip lv${QUESTIONS[game.q].lv}">${LEVELS[QUESTIONS[game.q].lv]}</span>`) + `</div>`;
}

const pair = t => esc(tn(t)[0]) + ' &amp; ' + esc(tn(t)[1]);

function locksHTML() {
 if (!ui.okSeen || ui.okSeen.key !== lockKey()) ui.okSeen = {
  key: lockKey(),
  t: {}
 };
 return game.teams.map(t => {
  const ok = locked(t), fresh = ok && !ui.okSeen.t[t];
  ui.okSeen.t[t] = ok;
  return `<li class="${ok ? 'ok' : 'wait'}${fresh ? ' fresh' : ''}" style="--c:${TEAMS[t].c}" aria-label="${L(t)} : ${ok ? 'a répondu' : 'réfléchit encore'}">` + `${face(t, '')}<span class="tick" aria-hidden="true">✓</span><span class="nm">${L(t)}</span></li>`;
 }).join('');
}

const DUO = `<svg class="duo-body" viewBox="0 0 100 74" aria-hidden="true">\n  <ellipse class="sh" cx="50" cy="70" rx="44" ry="4"/>\n  <path class="a" d="M19 50 V67 M31 50 V67 M69 50 V67 M81 50 V67"/><path class="a2" d="M19 50 V67 M31 50 V67 M69 50 V67 M81 50 V67"/>\n  <g class="wl"><path class="a" d="M12 26 L3 9"/><path class="a2" d="M12 26 L3 9"/><circle class="h" cx="3" cy="8" r="4.5"/></g>\n  <g class="wr"><path class="a" d="M88 26 L97 9"/><path class="a2" d="M88 26 L97 9"/><circle class="h" cx="97" cy="8" r="4.5"/></g>\n  <rect class="b" x="10" y="10" width="30" height="46" rx="15" transform="rotate(7 25 56)"/>\n  <rect class="b" x="60" y="10" width="30" height="46" rx="15" transform="rotate(-7 75 56)"/>\n  <path class="a" d="M43 27 Q58 42 76 36"/><path class="a2" d="M43 27 Q58 42 76 36"/><circle class="h" cx="77" cy="36" r="4"/>\n  <path class="a" d="M57 30 Q43 46 25 41"/><path class="a2" d="M57 30 Q43 46 25 41"/><circle class="h" cx="24" cy="41" r="4"/>\n</svg>`;

function stageHTML() {
 const seen = ui.seen || (ui.seen = {}), full = present().length === ALL.length;
 const cast = ALL.map((t, i) => {
  const on = here(t), fresh = on && !seen[t];
  seen[t] = on;
  return `<div class="guy ${on ? 'on' : 'off'}${fresh ? ' fresh' : ''}" style="--c:${TEAMS[t].c};--k:${i}">\n        ${on ? `<span class="pair"><span class="heart">♥</span><span class="heads2">${pface(t, 0)}${pface(t, 1)}</span>${DUO}</span>` : '<span class="head"><span class="face big ghost">?</span></span>'}\n        <span class="pupitre">${on ? L(t) : esc(tn(t).join(' & '))}</span>\n      </div>`;
 }).join('');
 return `<div class="stage${full ? ' full' : ''}">\n      <span class="onair">${full ? 'Antenne imminente' : 'Bientôt à l’antenne'}</span>\n      <span class="beam b1"></span><span class="beam b2"></span>\n      <div class="cast">${cast}</div>\n    </div>`;
}

function cfg() {
 const c = me.cfg || {}, ids = THEMES.map(x => x[0]);
 return {
  n: N_OPEN[c.n] ? c.n : 20,
  lv: [ 1, 2, 3 ].includes(c.lv) ? c.lv : 0,
  th: Array.isArray(c.th) ? ids.filter(id => c.th.includes(id)) : THEMES.filter(x => !x[2]).map(x => x[0])
 };
}

function shuffle(a) {
 for (let i = a.length - 1; i > 0; i--) {
  const j = Math.random() * (i + 1) | 0, x = a[i];
  a[i] = a[j];
  a[j] = x;
 }
 return a;
}

function draw(c) {
 const used = me.used || [], nO = N_OPEN[c.n], take = (type, n) => {
  const rank = q => (c.lv ? Math.abs(q.lv - c.lv) * 2 : 0) + (used.includes(q.id) ? 3 : 0);
  const piles = shuffle(c.th.slice()).map(th => shuffle(BANK.filter(q => q.th === th && q.t === type)).sort((x, y) => rank(x) - rank(y)));
  const out = [];
  for (let r = 0; out.length < n && piles.some(p => p.length > r); r++) piles.forEach(p => {
   if (p[r] && out.length < n) out.push(p[r].id);
  });
  return shuffle(out);
 };
 const qs = take('qcm', c.n - nO).concat(take('open', nO));
 me.used = used.filter(id => !qs.includes(id)).concat(qs).slice(-320);
 return qs;
}

function cfgHTML() {
 const c = cfg(), all = c.th.length === THEMES.length, nO = N_OPEN[c.n];
 const pool = BANK.filter(q => c.th.includes(q.th)), fit = pool.filter(q => !c.lv || q.lv === c.lv);
 const short = c.lv && (fit.filter(q => q.t === 'qcm').length < c.n - nO || fit.filter(q => q.t === 'open').length < nO);
 const note = !c.th.length ? 'Choisissez au moins un thème.' : `Le jeu piochera ${c.n} questions parmi ${fit.length}` + (short ? `, complétées par d’autres niveaux.` : '.');
 return `<div class="card tight cfg">\n      <p class="sub">Paramètres de la partie</p>\n      <p class="role"><b>Nombre de questions</b></p>\n      <div class="seg">${[ 5, 10, 15, 20 ].map(n => `<button type="button" data-act="cfgN" data-n="${n}" aria-pressed="${c.n === n}">${n}</button>`).join('')}</div>\n      <p class="role"><b>Niveau</b></p>\n      <div class="seg lv">${LEVELS.map((l, i) => `<button type="button" data-act="cfgLv" data-lv="${i}" aria-pressed="${c.lv === i}">${l}</button>`).join('')}</div>\n      <p class="role"><b>Thèmes</b> · <button type="button" class="link" data-act="cfgAll">${all ? 'Tout décocher' : 'Tout cocher'}</button></p>\n      <div class="tags">${THEMES.map(x => `<button type="button" class="${x[2] ? 'hot' : ''}" data-act="cfgTh" data-th="${x[0]}" aria-pressed="${c.th.includes(x[0])}">${x[1]}</button>`).join('')}</div>\n      <p class="note">En rouge : les thèmes épicés, à cocher si l’ambiance s’y prête.<br>${note}</p>\n      <button type="button" class="btn" data-act="cfg" ${c.th.length ? '' : 'disabled'}>Valider</button>\n    </div>`;
}

function vLobby() {
 const n = present().length, away = ALL.filter(t => !here(t));
 const tools = `<div class="tools">\n      <button type="button" class="link" data-act="leave">${me.team !== null ? 'Changer d’équipe' : 'Rejoindre'}</button>\n      <button type="button" class="link" data-act="quit">${ui.confirm ? 'Appuyer encore pour quitter' : 'Quitter cette partie'}</button>\n    </div>`;
 const dots = `<span class="dots"><i>.</i><i>.</i><i>.</i></span>`;
 if (!boss()) return `<h2 class="show on-pink">L’émission va bientôt commencer</h2>` + stageHTML() + `<p class="tag">${away.length ? 'On attend encore ' + away.map(pair).join(' et ') : 'Tout le monde est en plateau, ça va commencer'}${dots}</p>` + tools;
 if (ui.cfg) return `<h2 class="show on-pink">Le plateau</h2>` + cfgHTML();
 const c = cfg(), link = location.href.split('?')[0].split('#')[0] + '#' + me.room;
 const msg = 'Soirée jeu : ouvrez ce lien, un téléphone par couple. ' + link;
 const themes = c.th.length + (c.th.length > 1 ? ' thèmes' : ' thème') + (c.lv ? ', niveau ' + LEVELS[c.lv].toLowerCase() : '');
 return `<h2 class="show on-pink">Le plateau</h2>` + stageHTML() + `<div class="card tight">\n      <p class="role"><b>Envoyez ce lien aux autres couples.</b></p>\n      <input class="inp" id="shareLink" type="text" readonly aria-label="Lien de la partie" value="${esc(link)}">\n      <div class="two">\n        <a class="btn ok" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>\n        <button type="button" class="btn" data-act="copy">${ui.copied ? 'Lien copié' : 'Copier le lien'}</button>\n      </div>\n    </div>\n    <button type="button" class="btn ghost" data-act="cfg">Paramètres · ${c.n} questions, ${themes}</button>\n    <button type="button" class="btn" data-act="start" ${n < 2 || !c.th.length ? 'disabled' : ''}>Lancer le jeu</button>\n    <p class="note">${away.length ? 'On attend encore ' + away.map(pair).join(' et ') + '.' : 'Tout le monde est là.'}</p>` + tools;
}

function vWrite() {
 const q = QUESTIONS[game.q], c = curQ();
 const hostTool = boss() ? `<div class="tools"><button type="button" class="link" data-act="force">${ui.confirm ? 'Appuyer encore pour passer à l’oral' : 'Débloquer : passer à l’oral'}</button></div>` : '';
 const top = `<div class="toprow">${chips()}<ul class="who3" id="locks" aria-label="Qui a répondu">${locksHTML()}</ul></div>`;
 if (!playing()) return top + `<p class="note">Les couples répondent en secret.</p>` + hostTool;
 const t = me.team, W = esc(Wn(t)), G = esc(Gn(t));
 if (me.lock === lockKey()) {
  return top + `<div class="card center tight">\n      <p class="show">C’est dans la boîte !</p>\n      <p class="role">On attend les autres couples.</p>\n      <button type="button" class="link" data-act="edit">Modifier la réponse</button>\n    </div>` + hostTool;
 }
 const ready = q.t === 'qcm' ? c.pick !== null : c.draft.trim() !== '';
 const body = q.t === 'qcm' ? `<div class="opts">` + q.o.map((o, i) => `<button type="button" class="opt" data-act="pick" data-i="${i}" aria-pressed="${c.pick === i}"><span class="k">${'ABCD'[i]}</span><span>${esc(fill(o, t))}</span></button>`).join('') + `</div>` : `<div><label class="lbl" for="openAns">Réponse courte : un mot, un lieu, un titre</label>` + `<input class="inp" id="openAns" type="text" maxlength="60" autocomplete="off" value="${esc(c.draft)}"></div>`;
 return top + `<div class="card tight">\n    <div class="duo">${pface(t, game.q % 2)}<p class="role"><b>${W}</b> répond en secret. <b>${G}</b>, on ne regarde pas !</p></div>\n    <h2 class="question">${esc(fill(q.q, t))}</h2>\n    ${body}\n    <button type="button" class="btn" id="lockBtn" data-act="lock" ${ready ? '' : 'disabled'}>Verrouiller la réponse</button>\n  </div>` + hostTool;
}
