const pic = n => window.PHOTOS && window.PHOTOS[n] || n;

const pface = (t, i, cls) => `<span class="face ${cls || ''}" style="--c:${TEAMS[t].c}">${esc(tn(t)[i][0])}<img src="${pic('p' + t + i + '.jpg')}" alt=""></span>`;

const face = (t, cls) => `<span class="face ${cls || ''}" style="--c:${TEAMS[t].c}">${esc(tn(t).map(n => n[0]).join(''))}<img src="${pic(TEAMS[t].img)}" alt=""></span>`;

const Wn = t => tn(t)[game.q % 2];

const Gn = t => tn(t)[1 - game.q % 2];

const fill = (s, t) => s.replace(/\{A\}/g, Wn(t)).replace(/\{B\}/g, Gn(t));

const isHost = () => !!game.host && game.host === me.id;

const playing = () => me.team !== null && game.started && game.teams.includes(me.team);

function boss() {
 return game.teams.includes(BOSS) ? me.team === BOSS : isHost();
}

const myDoc = () => ({
 id: me.id,
 v: me.v,
 joined: me.joined,
 team: me.teamName,
 lock: me.lock
});

function curQ() {
 if (me.cur.key !== lockKey()) me.cur = {
  key: lockKey(),
  pick: null,
  draft: '',
  at: Date.now()
 };
 return me.cur;
}

let clients = [];

const base = () => 'duofiasco/v2/' + me.room + '/';

const online = () => clients.some(c => c.connected);

function connect() {
 const MQ = window.__mqttMock || window.mqtt;
 if (!MQ) {
  notice = 'Le module de connexion ne s’est pas chargé. Rechargez la page.';
  return;
 }
 const tag = rid(4);
 let first = true;
 clients = BROKERS.map((url, i) => {
  const c = MQ.connect(url, {
   clientId: 'dof_' + me.id + tag + i,
   clean: true,
   keepalive: 30,
   reconnectPeriod: 3e3,
   connectTimeout: 1e4
  });
  c.on('connect', () => {
   c.subscribe(base() + '#', {
    qos: 1
   });
   try {
    c.publish(base() + 'hi', JSON.stringify({
     id: me.id
    }), {
     qos: 0,
     retain: false
    });
   } catch (e) {}
   if (me.team !== null) c.publish(base() + 't/' + me.team, JSON.stringify(myDoc()), {
    qos: 1,
    retain: true
   });
   ui.once = true;
   if (first) {
    first = false;
    setTimeout(() => {
     ui.live = true;
    }, 2500);
    setTimeout(() => {
     if (game.rev === 0 && me.team !== null) commit({
      host: me.id,
      started: false,
      gid: 0
     });
    }, 4e3);
   }
   render();
  });
  c.on('close', render);
  c.on('offline', render);
  c.on('error', () => {});
  if (i === 0) setTimeout(() => {
   ui.slow = true;
   render();
  }, 8e3);
  c.on('message', (topic, payload) => onMsg(topic, payload.toString()));
  return c;
 });
}

function pub(sub, obj) {
 const s = JSON.stringify(obj);
 clients.forEach(c => {
  try {
   c.publish(base() + sub, s, {
    qos: 1,
    retain: true
   });
  } catch (e) {}
 });
}

function onMsg(topic, text) {
 if (topic.indexOf(base()) !== 0) return;
 let d;
 try {
  d = JSON.parse(text);
 } catch (e) {
  return;
 }
 const sub = topic.slice(base().length);
 if (sub === 'g') mergeGame(d); else if (sub === 'hi') {
  if (d && d.id !== me.id) echo();
 } else if (/^t\/[0-2]$/.test(sub)) mergeTeam(+sub[2], d);
}

let echoT = 0;

function echo() {
 clearTimeout(echoT);
 echoT = setTimeout(() => {
  if (me.team !== null && teamsDoc[me.team]) pub('t/' + me.team, teamsDoc[me.team]);
  if (game.rev > 0) pub('g', game);
 }, 150 + Math.random() * 500);
}

document.addEventListener('visibilitychange', () => {
 if (document.hidden || !me.room) return;
 clients.forEach(c => {
  if (c.connected) try {
   c.publish(base() + 'hi', JSON.stringify({
    id: me.id
   }), {
    qos: 0,
    retain: false
   });
  } catch (e) {}
 });
});

function cleanGame(d) {
 if (!d || typeof d !== 'object' || !(d.rev > 0)) return null;
 const g = {
  rev: d.rev | 0,
  by: String(d.by || '').slice(0, 20),
  host: String(d.host || '').slice(0, 20),
  started: !!d.started,
  gid: d.gid | 0
 };
 if (!g.started) return g;
 g.teams = Array.isArray(d.teams) ? ALL.filter(t => d.teams.includes(t)) : [];
 if (!g.teams.length) return null;
 g.q = Math.min(Math.max(d.q | 0, 0), QUESTIONS.length - 1);
 g.turn = Math.min(Math.max(d.turn | 0, 0), g.teams.length - 1);
 g.stage = [ 'oral', 'revealed', 'judged', 'board', 'end' ].includes(d.stage) ? d.stage : 'oral';
 g.answer = typeof d.answer === 'string' ? d.answer.slice(0, 80) : null;
 g.results = Array.isArray(d.results) ? d.results.slice(0, QUESTIONS.length).map(r => Array.isArray(r) ? ALL.map(i => r[i] === true ? true : r[i] === false ? false : null) : null) : [];
 g.scores = ALL.map(i => Math.max(0, Math.min(MAXPTS, (d.scores && d.scores[i]) | 0)));
 g.force = typeof d.force === 'string' ? d.force.slice(0, 12) : null;
 g.answers = Array.isArray(d.answers) ? d.answers.slice(0, QUESTIONS.length).map(r => Array.isArray(r) ? ALL.map(i => typeof r[i] === 'string' ? r[i].slice(0, 80) : null) : null) : [];
 g.picks = Array.isArray(d.picks) ? d.picks.slice(0, QUESTIONS.length).map(r => Array.isArray(r) ? ALL.map(i => [ 0, 1, 2, 3 ].includes(r[i]) ? r[i] : null) : null) : [];
 g.times = Array.isArray(d.times) ? d.times.slice(0, QUESTIONS.length).map(r => Array.isArray(r) ? ALL.map(i => r[i] > 0 ? Math.min(600, r[i] | 0) : null) : null) : [];
 g.show = Math.min(Math.max(d.show | 0, 0), g.teams.length + 2);
 return g;
}

function cleanTeam(d) {
 if (!d || typeof d !== 'object' || typeof d.id !== 'string') return null;
 return {
  id: d.id.slice(0, 20),
  v: d.v | 0,
  joined: +d.joined || 0,
  gone: !!d.gone,
  lock: typeof d.lock === 'string' ? d.lock.slice(0, 12) : null,
  team: String(d.team || '').slice(0, 18)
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
 if (g.started && g.stage === 'end' && (prev.stage !== 'end' || prev.show !== g.show)) sfx(g.show >= g.teams.length + 2 ? 'win' : 'reveal');
 if (g.started && g.stage === 'board' && prev.stage !== 'board') sfx('tada');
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
