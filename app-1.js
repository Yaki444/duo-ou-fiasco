const QUESTIONS = [ {
 t: 'qcm',
 q: 'Qui de vous deux a fait le premier pas ?',
 o: [ '{A}', '{B}', 'Les deux en même temps', 'Un ami a dû s’en mêler' ]
}, {
 t: 'qcm',
 q: 'Pour {A}, la soirée idéale, c’est…',
 o: [ 'Canapé, plaid et série', 'Restaurant en amoureux', 'Fête jusqu’au bout de la nuit', 'Jeux de société entre amis' ]
}, {
 t: 'qcm',
 q: 'De quoi {A} serait incapable de se passer pendant un mois ?',
 o: [ 'Le café', 'Son téléphone', 'Le fromage', 'L’apéro' ]
}, {
 t: 'qcm',
 q: 'Selon {A}, à quoi ressemble {B} au réveil ?',
 o: [ 'Un ours grognon', 'Un chaton câlin', 'Un paresseux', 'Un coq en pleine forme' ]
}, {
 t: 'qcm',
 q: 'Qui de vous deux ronfle le plus ?',
 o: [ '{A}', '{B}', 'Les deux, en stéréo', 'Personne, promis juré' ]
}, {
 t: 'qcm',
 q: '10 000 € tombent du ciel. Que fait {A} en premier ?',
 o: [ 'Un grand voyage', 'Des travaux à la maison', 'Tout sur un compte épargne', 'Une folie complètement inutile' ]
}, {
 t: 'qcm',
 q: 'Qui de vous deux dépense le plus ?',
 o: [ '{A}', '{B}', 'Égalité, c’est la ruine', 'Personne, on compte tout' ]
}, {
 t: 'qcm',
 q: 'Selon {A}, qui de vous deux conduit le mieux ?',
 o: [ '{A}, évidemment', '{B}, il faut l’avouer', 'Aucun des deux', 'Sujet interdit à la maison' ]
}, {
 t: 'qcm',
 q: 'Sur une île déserte, {A} emporte…',
 o: [ '{B}, bien sûr', 'Son téléphone, même sans réseau', 'Une pile de livres', 'De quoi faire l’apéro' ]
}, {
 t: 'qcm',
 q: 'Quel serait le pire cadeau à offrir à {A} ?',
 o: [ 'Un abonnement à la salle de sport', 'Un aspirateur', 'Un livre de recettes minceur', 'Un week-end camping' ]
}, {
 t: 'qcm',
 q: 'Selon {A}, quel est le pire défaut de {B} au quotidien ?',
 o: [ 'Toujours en retard', 'Laisse tout traîner', 'Accro au téléphone', 'Ronchonne pour un rien' ]
}, {
 t: 'qcm',
 q: 'Pour {A}, quelle est la plus grande qualité de {B} ?',
 o: [ 'Son humour', 'Sa patience', 'Sa générosité', 'Sa cuisine' ]
}, {
 t: 'qcm',
 q: 'Après une dispute, qui fait le premier pas ?',
 o: [ '{A}', '{B}', 'Personne, on boude à deux', 'On ne se dispute jamais' ]
}, {
 t: 'qcm',
 q: 'D’après {A}, qui de vous deux a le plus souvent raison ?',
 o: [ '{A}', '{B}', 'Égalité parfaite', 'La personne qui parle le plus fort' ]
}, {
 t: 'open',
 q: 'Où a eu lieu votre tout premier rendez-vous ?'
}, {
 t: 'open',
 q: 'Quel plat {A} commande les yeux fermés au restaurant ?'
}, {
 t: 'open',
 q: 'Quelle est la destination de rêve de {A} ?'
}, {
 t: 'open',
 q: 'Quel film ou quelle série {A} peut revoir dix fois ?'
}, {
 t: 'open',
 q: 'Quelle phrase {B} répète tout le temps ?'
}, {
 t: 'open',
 q: 'Quel surnom {A} donne à {B} en privé ?'
} ];

const ROUNDS = [ {
 name: 'L’échauffement',
 from: 0
}, {
 name: 'Le quotidien',
 from: 5
}, {
 name: 'Les dossiers',
 from: 10
}, {
 name: 'La finale',
 from: 14
} ];

const TEAMS = [ {
 n: 'Rouges',
 c: 'var(--t0)'
}, {
 n: 'Jaunes',
 c: 'var(--t1)'
}, {
 n: 'Bleus',
 c: 'var(--t2)'
}, {
 n: 'Verts',
 c: 'var(--t3)'
} ];

const BROKERS = [ 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt' ];

const pts = q => q.t === 'open' ? 3 : 1;

const MAXPTS = QUESTIONS.reduce((s, q) => s + pts(q), 0);

const plural = n => n + (n > 1 ? ' points' : ' point');

const roundOf = q => ROUNDS.reduce((r, x, i) => x.from <= q ? i : r, 0);

const endsRound = q => q === QUESTIONS.length - 1 || ROUNDS.some(x => x.from === q + 1);

const rotate = (arr, k) => arr.map((_, i) => arr[(i + k) % arr.length]);

const ALL = [ 0, 1, 2, 3 ];

const PROFILE = new URLSearchParams(location.search).get('p') || '';

const KEY = 'duo-ou-fiasco-live-v1' + (PROFILE ? ':' + PROFILE : '');

const rid = n => Array.from({
 length: n
}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');

const freshMe = () => ({
 id: rid(10),
 room: null,
 team: null,
 watch: false,
 names: [ '', '' ],
 sound: true,
 v: 0,
 joined: 0,
 lock: null,
 answers: {},
 cur: {
  key: '',
  pick: null,
  draft: ''
 }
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

const hPct = s => (8 + 92 * Math.min(Math.max(s, 0), MAXPTS) / MAXPTS).toFixed(1) + '%';

const here = t => !!(teamsDoc[t] && !teamsDoc[t].gone);

const present = () => ALL.filter(here);

const lockKey = () => game.gid + ':' + game.q;

const locked = t => game.force === lockKey() || here(t) && teamsDoc[t].lock === lockKey();

const allLocked = () => game.teams.every(locked);

const writing = () => game.stage === 'oral' && !allLocked();

const order = () => rotate(game.teams, game.q % game.teams.length);

const curTeam = () => order()[game.turn];

const tn = t => teamsDoc[t] && teamsDoc[t].names || [ '?', '?' ];

const Wn = t => tn(t)[game.q % 2];

const Gn = t => tn(t)[1 - game.q % 2];

const fill = (s, t) => s.replace(/\{A\}/g, Wn(t)).replace(/\{B\}/g, Gn(t));

const isHost = () => !!game.host && game.host === me.id;

const playing = () => me.team !== null && game.started && game.teams.includes(me.team);

const myDoc = () => ({
 id: me.id,
 v: me.v,
 joined: me.joined,
 names: me.names.slice(),
 lock: me.lock
});

function curQ() {
 if (me.cur.key !== lockKey()) me.cur = {
  key: lockKey(),
  pick: null,
  draft: ''
 };
 return me.cur;
}

let clients = [];

const base = () => 'duofiasco/v1/' + me.room + '/';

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
 } else if (/^t\/[0-3]$/.test(sub)) mergeTeam(+sub[2], d);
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
 return g;
}

