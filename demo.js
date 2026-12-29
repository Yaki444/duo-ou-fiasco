(function () {
 clients.forEach(c => {
  try {
   c.end(true);
  } catch (e) {}
 });
 clients = [];
 save = function () {};
 connect = function () {};
 pub = function () {};
 const NAMES = [ [ 'Chloé', 'Hugo' ], [ 'Inès', 'Léo' ] ];
 const OPEN = [ [ 'Dans un bar à Bastille', 'Une pizza quatre fromages', 'Le Japon', 'Friends', '« J’arrive dans deux minutes »', 'Chaton' ], [ 'Au cinéma', 'Un burger', 'L’Islande', 'Le Seigneur des anneaux', '« On verra »', 'Doudou' ] ];
 me = freshMe();
 me.room = 'DEMO';
 teamsDoc = [ null, null, null, null ];
 [ 0, 1 ].forEach(t => {
  teamsDoc[t] = {
   id: 'BOT' + t,
   v: 1,
   joined: 1,
   gone: false,
   lock: null,
   names: NAMES[t]
  };
 });
 game = {
  rev: 1,
  by: 'BOT0',
  host: 'BOT0',
  started: false,
  gid: 0
 };
 ui.live = true;
 ui.sel = null;
 ui.picked = false;
 lastView = '';
 try {
  history.replaceState(null, '', location.pathname);
 } catch (e) {}
 const draw = render;
 render = function () {
  draw();
  const c = $('#conn');
  c.hidden = false;
  c.textContent = 'Démonstration : les Rouges et les Jaunes sont joués par l’ordinateur.';
 };
 const soon = (a, b) => Date.now() + a + Math.random() * (b - a);
 const botCommit = patch => {
  const prev = game;
  const g = cleanGame(Object.assign({}, game, patch, {
   rev: game.rev + 1,
   by: 'BOT'
  }));
  if (!g) return;
  game = g;
  effects(prev, game);
  render();
 };
 let wait = 0;
 setInterval(() => {
  const now = Date.now();
  if (!game.started) {
   if (me.team === null) return;
   if (!wait) wait = soon(2500, 3500); else if (now > wait) {
    wait = 0;
    botCommit({
     started: true,
     gid: game.gid + 1,
     teams: present(),
     q: 0,
     turn: 0,
     stage: 'oral',
     answer: null,
     results: [],
     scores: [ 0, 0, 0, 0 ],
     force: null
    });
   }
   return;
  }
  if (game.stage === 'end' || game.stage === 'board') {
   wait = 0;
   return;
  }
  if (writing()) {
   wait = 0;
   [ 0, 1 ].forEach(t => {
    const d = teamsDoc[t];
    if (d.lock === lockKey()) return;
    if (d.key !== lockKey()) {
     d.key = lockKey();
     d.at = soon(2500 + t * 2000, 4500 + t * 2500);
    } else if (now > d.at) {
     teamsDoc[t] = Object.assign({}, d, {
      lock: lockKey(),
      v: d.v + 1
     });
     render();
    }
   });
   return;
  }
  const t = curTeam();
  if (t > 1) {
   wait = 0;
   return;
  }
  if (!wait) {
   wait = soon(3500, 5000);
   return;
  }
  if (now < wait) return;
  wait = 0;
  const q = QUESTIONS[game.q];
  if (game.stage === 'oral') botCommit({
   stage: 'revealed',
   answer: q.t === 'qcm' ? fill(q.o[Math.random() * q.o.length | 0], t) : OPEN[t][game.q - 14] || 'Mystère'
  }); else if (game.stage === 'revealed') {
   const ok = Math.random() < .65, results = game.results.slice(), scores = game.scores.slice();
   results[game.q] = (results[game.q] || [ null, null, null, null ]).slice();
   results[game.q][t] = ok;
   if (ok) scores[t] += pts(q);
   botCommit({
    stage: 'judged',
    results: results,
    scores: scores
   });
  } else if (game.stage === 'judged') {
   if (game.turn + 1 >= game.teams.length) botCommit({
    stage: 'board',
    turn: 0,
    answer: null
   }); else botCommit({
    turn: game.turn + 1,
    stage: 'oral',
    answer: null
   });
  }
 }, 400);
 render();
})();
