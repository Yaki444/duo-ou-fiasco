const THEMES = [ [ 'deb', 'Les débuts' ], [ 'quo', 'Le quotidien' ], [ 'man', 'Manies et défauts' ], [ 'tab', 'À table' ], [ 'voy', 'Voyages' ], [ 'arg', 'Argent' ], [ 'fam', 'Famille et amis' ], [ 'loi', 'Loisirs' ], [ 'rom', 'Romantisme' ], [ 'dis', 'Disputes' ], [ 'si', 'Et si…' ], [ 'dos', 'Les dossiers' ], [ 'fet', 'Fêtes et apéros' ], [ 'loo', 'Look' ], [ 'bou', 'Boulot' ], [ 'enf', 'Enfance' ], [ 'tel', 'Téléphone' ], [ 'fut', 'Dans vingt ans' ], [ 'exs', 'Les ex', 1 ], [ 'cou', 'Sous la couette', 1 ], [ 'tra', 'Sans filtre', 1 ] ];

const LEVELS = [ 'Mélangé', 'Facile', 'Normal', 'Dur' ];

const BANK = window.BANK_SRC.join('\n').trim().split('\n').map((line, id) => {
 const p = line.split('|'), v = p[3].split(' // ');
 return {
  id: id,
  th: p[0],
  t: p[1][0] === 'o' ? 'open' : 'qcm',
  lv: +p[1][1],
  k: p[2],
  q: v[0],
  qo: v[1],
  o: p.slice(4)
 };
});

let qsKey = null, qsList = [];

Object.defineProperty(window, 'QUESTIONS', {
 get() {
  const k = game.qs ? game.qs.join(',') : '';
  if (k !== qsKey) {
   qsKey = k;
   qsList = (game.qs || []).map(i => BANK[i]).filter(Boolean);
  }
  return qsList;
 }
});

const N_OPEN = {
 5: 1,
 10: 3,
 15: 4,
 20: 6
};

const BOSS = 2;

const TEAMS = [ {
 names: [ 'Florine', 'Kevin' ],
 c: 'var(--t0)',
 img: 'couple-1.jpg'
}, {
 names: [ 'Mazarine', 'Lionel' ],
 c: 'var(--t1)',
 img: 'couple-2.jpg'
}, {
 names: [ 'Morgane', 'Sébastien' ],
 c: 'var(--t2)',
 img: 'couple-3.jpg'
} ];

const BROKERS = [ 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt' ];

const pts = q => q.t === 'open' ? 3 : 1;

const maxPts = () => QUESTIONS.reduce((s, q) => s + pts(q), 0) || 1;

const plural = n => n + (n > 1 ? ' points' : ' point');

const roundOf = q => Math.floor(q / 5);

const endsRound = q => q === QUESTIONS.length - 1 || (q + 1) % 5 === 0;

const rotate = (arr, k) => arr.map((_, i) => arr[(i + k) % arr.length]);

const ALL = [ 0, 1, 2 ];

const PROFILE = new URLSearchParams(location.search).get('p') || '';

const KEY = 'duo-ou-fiasco-live-v2' + (PROFILE ? ':' + PROFILE : '');

const rid = n => Array.from({
 length: n
}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');

const freshMe = () => ({
 id: rid(10),
 room: null,
 team: null,
 watch: false,
 teamName: '',
 sound: true,
 v: 0,
 joined: 0,
 lock: null,
 answers: {},
 picks: {},
 times: {},
 cur: {
  key: '',
  pick: null,
  draft: '',
  at: 0
 },
 cfg: null,
 used: []
});

let me = freshMe();

function save() {
 try {
  localStorage.setItem(KEY, JSON.stringify(me));
 } catch (e) {}
}

function load() {
 try {
  const r = JSON.parse(localStorage.getItem(KEY));
  if (r && typeof r.id === 'string') me = Object.assign(freshMe(), r);
 } catch (e) {}
}

let teamsDoc = [ null, null, null, null ];

let game = {
 rev: 0,
 by: '',
 host: '',
 started: false,
 gid: 0
};

let ui = {
 fix: false,
 confirm: false,
 rollUntil: 0,
 sel: null,
 copied: false,
 live: false,
 confettiFor: '',
 once: false,
 slow: false,
 picked: false
};

let notice = '';

const $ = s => document.querySelector(s);

const esc = s => String(s).replace(/[&<>"']/g, c => ({
 '&': '&amp;',
 '<': '&lt;',
 '>': '&gt;',
 '"': '&quot;',
 '\'': '&#39;'
}[c]));

const de = n => (/^[aeiouyhàâäéèêëîïôöùûü]/i.test(n) ? 'd’' : 'de ') + n;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const hPct = s => (8 + 92 * Math.min(Math.max(s, 0), maxPts()) / maxPts()).toFixed(1) + '%';

const here = t => !!(teamsDoc[t] && !teamsDoc[t].gone);

const present = () => ALL.filter(here);

const lockKey = () => game.gid + ':' + game.q;

const locked = t => game.force === lockKey() || here(t) && teamsDoc[t].lock === lockKey();

const allLocked = () => game.teams.every(locked);

const writing = () => game.stage === 'oral' && !allLocked();

const order = () => rotate(game.teams, game.q % game.teams.length);

const curTeam = () => order()[game.turn];

const tn = t => TEAMS[t].names;

const label = t => here(t) && teamsDoc[t].team || tn(t).join(' & ');

const L = t => esc(label(t));

const pic = n => window.PHOTOS && window.PHOTOS[n] || n;

const pface = (t, i, cls) => `<span class="face ${cls || ''}" style="--c:${TEAMS[t].c}">${esc(tn(t)[i][0])}<img src="${pic('p' + t + i + '.jpg')}" alt=""></span>`;

const face = (t, cls) => `<span class="face ${cls || ''}" style="--c:${TEAMS[t].c}">${esc(tn(t).map(n => n[0]).join(''))}<img src="${pic(TEAMS[t].img)}" alt=""></span>`;

const Wn = t => tn(t)[game.q % 2];

const Gn = t => tn(t)[1 - game.q % 2];

const fill = (s, t) => s.replace(/\{A\}/g, Wn(t)).replace(/\{B\}/g, Gn(t));

const creator = () => !!game.host && game.host === me.id;

const playing = () => me.team !== null && game.started && game.teams.includes(me.team);

function boss() {
 const ts = game.started ? game.teams : present();
 return ts.includes(BOSS) ? me.team === BOSS : creator();
}

const myDoc = () => ({
 id: me.id,
 v: me.v,
 joined: me.joined,
 team: me.teamName,
 lock: me.lock,
 ans: me.lock ? me.answers[me.lock] || '' : null,
 pick: me.lock && me.picks && me.picks[me.lock] !== undefined ? me.picks[me.lock] : null,
 secs: me.lock && me.times ? me.times[me.lock] || null : null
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
 g.qs = Array.isArray(d.qs) ? d.qs.filter(i => Number.isInteger(i) && BANK[i]).slice(0, 20) : [];
 if (!g.qs.length) return null;
 const nq = g.qs.length, max = g.qs.reduce((s, i) => s + pts(BANK[i]), 0);
 g.q = Math.min(Math.max(d.q | 0, 0), nq - 1);
 g.turn = Math.min(Math.max(d.turn | 0, 0), g.teams.length - 1);
 g.stage = [ 'oral', 'revealed', 'judged', 'board', 'end' ].includes(d.stage) ? d.stage : 'oral';
 g.answer = typeof d.answer === 'string' ? d.answer.slice(0, 80) : null;
 g.results = Array.isArray(d.results) ? d.results.slice(0, nq).map(r => Array.isArray(r) ? ALL.map(i => r[i] === true ? true : r[i] === false ? false : null) : null) : [];
 g.scores = ALL.map(i => Math.max(0, Math.min(max, (d.scores && d.scores[i]) | 0)));
 g.force = typeof d.force === 'string' ? d.force.slice(0, 12) : null;
 g.answers = Array.isArray(d.answers) ? d.answers.slice(0, nq).map(r => Array.isArray(r) ? ALL.map(i => typeof r[i] === 'string' ? r[i].slice(0, 80) : null) : null) : [];
 g.picks = Array.isArray(d.picks) ? d.picks.slice(0, nq).map(r => Array.isArray(r) ? ALL.map(i => [ 0, 1, 2, 3 ].includes(r[i]) ? r[i] : null) : null) : [];
 g.times = Array.isArray(d.times) ? d.times.slice(0, nq).map(r => Array.isArray(r) ? ALL.map(i => r[i] > 0 ? Math.min(600, r[i] | 0) : null) : null) : [];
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
  ans: typeof d.ans === 'string' ? d.ans.slice(0, 80) : null,
  pick: [ 0, 1, 2, 3 ].includes(d.pick) ? d.pick : null,
  secs: d.secs > 0 ? Math.min(600, d.secs | 0) : null,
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
