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
  if (!isHost() || !writing()) return;
  if (!ui.confirm) {
   ui.confirm = true;
   return;
  }
  commit({
   force: lockKey()
  });
 },
 reveal() {
  if (me.team !== curTeam() || game.stage !== 'oral' || !allLocked()) return;
  commit({
   stage: 'revealed',
   answer: me.answers[lockKey()] || ''
  });
 },
 verdict(b) {
  const t = curTeam();
  if (me.team !== t || game.stage !== 'revealed') return;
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
  if (me.team !== t || game.stage !== 'judged') return;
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
  if (me.team === curTeam() && game.stage === 'judged') advance();
 },
 skip() {
  if (!isHost() || ![ 'oral', 'revealed', 'judged' ].includes(game.stage) || writing()) return;
  if (!ui.confirm) {
   ui.confirm = true;
   return;
  }
  advance();
 },
 next() {
  if (!playing() || game.stage !== 'board') return;
  if (game.q >= QUESTIONS.length - 1) commit({
   stage: 'end'
  }); else commit({
   q: game.q + 1,
   turn: 0,
   stage: 'oral',
   answer: null,
   force: null
  });
 },
 fix() {
  if (isHost()) ui.fix = !ui.fix;
 },
 adj(b) {
  if (!isHost() || game.stage !== 'board') return;
  const scores = game.scores.slice(), t = +b.dataset.t;
  scores[t] = Math.max(0, Math.min(MAXPTS, scores[t] + +b.dataset.d));
  commit({
   scores: scores
  });
 },
 start() {
  const teams = present();
  if (!isHost() || game.started || teams.length < 2) return;
  commit({
   started: true,
   gid: game.gid + 1,
   teams: teams,
   q: 0,
   turn: 0,
   stage: 'oral',
   answer: null,
   results: [],
   scores: [ 0, 0, 0, 0 ],
   force: null
  });
 },
 again() {
  if (isHost() && game.stage === 'end') commit({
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

const KEEP_CONFIRM = {
 force: 1,
 skip: 1,
 quit: 1
};

$('#game').addEventListener('click', e => {
 const b = e.target.closest('[data-act]');
 if (!b || b.disabled || !act[b.dataset.act]) return;
 const name = b.dataset.act, armed = ui.confirm;
 notice = '';
 act[name](b);
 if (!KEEP_CONFIRM[name] || armed) ui.confirm = false;
 save();
 render();
});

$('#game').addEventListener('input', e => {
 if (e.target.id !== 'openAns') return;
 curQ().draft = e.target.value;
 $('#lockBtn').disabled = e.target.value.trim() === '';
 save();
});

$('#game').addEventListener('keydown', e => {
 if (e.key === 'Enter' && e.target.id === 'openAns') {
  e.preventDefault();
  $('#lockBtn').click();
 }
});

$('#soundBtn').addEventListener('click', () => {
 me.sound = !me.sound;
 save();
 render();
 if (me.sound) {
  wake();
  setTimeout(() => sfx('lock'), 60);
 }
});

function deskState(t) {
 if (here(t) && teamsDoc[t].id !== me.id) return 'taken';
 if (game.started && !game.teams.includes(t)) return 'closed';
 return 'free';
}

function syncForm() {
 const joining = !!me.room;
 if (ui.sel === null || deskState(ui.sel) === 'closed' || !ui.picked && deskState(ui.sel) !== 'free') {
  const f = ALL.find(t => deskState(t) === 'free');
  ui.sel = f === undefined ? null : f;
 }
 document.querySelectorAll('.desk').forEach(b => {
  const t = +b.dataset.t, st = deskState(t);
  b.textContent = st === 'taken' ? TEAMS[t].n + ' · ' + tn(t).join(' & ') : TEAMS[t].n;
  b.classList.toggle('taken', st === 'taken');
  b.disabled = st === 'closed';
  b.setAttribute('aria-pressed', t === ui.sel);
 });
 const takeover = ui.sel !== null && deskState(ui.sel) === 'taken';
 const help = $('#deskHelp');
 help.hidden = !(takeover || joining && game.started);
 help.textContent = takeover ? 'Ce pupitre est déjà pris. Ne le reprenez que si c’est le vôtre, par exemple après un changement de téléphone.' : 'La partie a commencé : reprenez votre pupitre ou regardez sans jouer.';
 $('#deskLegend').textContent = joining ? 'Rejoignez la partie : votre pupitre' : 'Créez la partie : votre pupitre';
 $('#joinBtn').textContent = !joining ? 'Créer la partie' : takeover ? 'Reprendre ce pupitre' : 'Monter sur le plateau';
 $('#joinBtn').disabled = ui.sel === null;
 $('#joinTools').hidden = !joining;
}

$('#desks').addEventListener('click', e => {
 const b = e.target.closest('.desk');
 if (!b || b.disabled) return;
 ui.sel = +b.dataset.t;
 ui.picked = true;
 if (deskState(ui.sel) === 'taken') {
  $('#nameA').value = tn(ui.sel)[0];
  $('#nameB').value = tn(ui.sel)[1];
 }
 syncForm();
});

$('#joinForm').addEventListener('submit', e => {
 e.preventDefault();
 const a = $('#nameA').value.trim(), b = $('#nameB').value.trim(), err = $('#joinErr');
 if (!a || !b) {
  err.textContent = 'Entrez vos deux prénoms pour monter sur le plateau.';
  err.hidden = false;
  return;
 }
 if (ui.sel === null) return;
 err.hidden = true;
 notice = '';
 const creating = !me.room, t = ui.sel, old = teamsDoc[t];
 if (creating) {
  me.room = rid(5);
  try {
   history.replaceState(null, '', location.pathname + location.search + '#' + me.room);
  } catch (e2) {
   ignoreHash = true;
   location.hash = me.room;
  }
  connect();
 }
 me.names = [ a, b ];
 me.team = t;
 me.watch = false;
 me.answers = {};
 me.lock = old && !old.gone && old.id !== me.id && game.started && !writing() ? old.lock : null;
 me.v = old ? old.v : 0;
 me.joined = old && !old.gone && old.id !== me.id ? old.joined - 1 : Date.now();
 publishTeam();
 if (creating) commit({
  host: me.id,
  started: false,
  gid: 0
 });
 wake();
 sfx('tada');
 save();
 render();
});

$('#watchBtn').addEventListener('click', () => {
 me.watch = true;
 save();
 render();
});

$('#quitBtn').addEventListener('click', () => {
 ui.confirm = true;
 act.quit();
});

let ignoreHash = false;

window.addEventListener('hashchange', () => {
 if (ignoreHash) {
  ignoreHash = false;
  return;
 }
 location.reload();
});

(function boot() {
 load();
 const hash = location.hash.slice(1).toUpperCase();
 const valid = /^[A-Z2-9]{5}$/.test(hash);
 if (valid && hash !== me.room) {
  Object.assign(me, {
   room: hash,
   team: null,
   watch: false,
   lock: null,
   v: 0,
   joined: 0,
   answers: {},
   cur: {
    key: '',
    pick: null,
    draft: ''
   }
  });
  save();
 } else if (!valid && me.room) {
  try {
   history.replaceState(null, '', location.pathname + location.search + '#' + me.room);
  } catch (e) {}
 }
 $('#nameA').value = me.names[0];
 $('#nameB').value = me.names[1];
 if (me.room) {
  if (me.team !== null) teamsDoc[me.team] = myDoc();
  connect();
 }
 render();
})();
