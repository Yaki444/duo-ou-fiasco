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

$('#game').addEventListener('error', e => {
 if (e.target.tagName === 'IMG') e.target.remove();
}, true);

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
 if (ui.sel !== null && (deskState(ui.sel) === 'closed' || deskState(ui.sel) === 'taken' && !ui.picked)) ui.sel = null;
 let taken = 0, open = 0;
 document.querySelectorAll('.desk').forEach(b => {
  const t = +b.dataset.t, st = deskState(t);
  b.textContent = tn(t).join(' & ') + (st === 'taken' && teamsDoc[t].team ? ' · ' + teamsDoc[t].team : '');
  b.classList.toggle('taken', st === 'taken');
  b.disabled = st === 'closed';
  b.hidden = st === 'closed' || st === 'taken' && !ui.showTaken;
  if (st === 'taken' && b.hidden) taken++;
  if (!b.hidden) open++;
  b.setAttribute('aria-pressed', t === ui.sel);
 });
 const takeover = ui.sel !== null && deskState(ui.sel) === 'taken', help = $('#deskHelp');
 const mode = takeover ? 'takeover' : taken ? 'more' + open : open ? '' : 'none';
 help.hidden = !mode;
 if (help.dataset.mode !== mode) {
  help.dataset.mode = mode;
  if (mode === 'takeover') help.textContent = 'Ce couple est déjà connecté. À choisir seulement si vous changez de téléphone.'; else help.innerHTML = (open ? '' : 'Toutes les équipes sont déjà dans la partie. ') + (taken ? '<button type="button" class="link" id="takenBtn">Vous changez de téléphone ?</button>' : '');
 }
 $('#teamField').hidden = ui.sel === null;
 $('#joinBtn').textContent = !joining ? 'Créer la partie' : takeover ? 'Reprendre cette équipe' : 'Rejoindre la partie';
 $('#joinBtn').disabled = ui.sel === null;
 $('#joinTools').hidden = !joining;
}

$('#deskHelp').addEventListener('click', e => {
 if (e.target.id !== 'takenBtn') return;
 ui.showTaken = true;
 syncForm();
});

$('#desks').addEventListener('click', e => {
 const b = e.target.closest('.desk');
 if (!b || b.disabled) return;
 ui.sel = +b.dataset.t;
 ui.picked = deskState(ui.sel) === 'taken';
 if (ui.picked) $('#teamName').value = teamsDoc[ui.sel].team || '';
 syncForm();
 $('#teamName').focus();
});

$('#joinForm').addEventListener('submit', e => {
 e.preventDefault();
 const name = $('#teamName').value.trim(), err = $('#joinErr');
 if (ui.sel === null) return;
 if (!name) {
  err.textContent = 'Donnez un nom à votre équipe.';
  err.hidden = false;
  return;
 }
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
 me.teamName = name;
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

boss = function() {
 const ts = game.started ? game.teams : present();
 return ts.includes(BOSS) ? me.team === BOSS : isHost();
};

vLobby = function() {
 const teams = present(), n = teams.length, miss = ALL.length - n;
 const tools = `<div class="tools">\n      <button type="button" class="link" data-act="leave">${me.team !== null ? 'Changer d’équipe' : 'Rejoindre'}</button>\n      <button type="button" class="link" data-act="quit">${ui.confirm ? 'Appuyer encore pour quitter' : 'Quitter cette partie'}</button>\n    </div>`;
 if (boss()) {
  const link = location.href.split('?')[0].split('#')[0] + '#' + me.room;
  const msg = 'Soirée jeu : ouvrez ce lien, un téléphone par couple. ' + link;
  const rows = teams.map(t => `<li style="--c:${TEAMS[t].c}">${face(t, 'sm')}<b>${L(t)}</b>` + `${t === me.team ? '<span class="badge">vous</span>' : ''}<span class="who">${pair(t)}</span></li>`).join('');
  return `<h2 class="show on-pink">Les équipes</h2>\n    <ul class="rank">${rows}</ul>\n    <div class="card">\n      <p class="role"><b>Envoyez ce lien aux autres couples.</b></p>\n      <input class="inp" id="shareLink" type="text" readonly aria-label="Lien de la partie" value="${esc(link)}">\n      <div class="two">\n        <a class="btn ok" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>\n        <button type="button" class="btn" data-act="copy">${ui.copied ? 'Lien copié' : 'Copier le lien'}</button>\n      </div>\n    </div>\n    <button type="button" class="btn" data-act="start" ${n < 2 ? 'disabled' : ''}>Lancer le jeu</button>\n    <p class="note">${miss > 1 ? 'Il manque encore ' + miss + ' équipes.' : miss ? 'Il manque encore 1 équipe.' : 'Tout le monde est là.'}</p>` + tools;
 }
 const seats = ALL.map((t, i) => here(t) ? `<div class="seat" style="--d:${(i * .18).toFixed(2)}s">${face(t, 'big')}<span>${L(t)}</span></div>` : `<div class="seat empty" style="--d:${(i * .18).toFixed(2)}s"><span class="face big" style="--c:#fff">?</span><span>…</span></div>`).join('');
 return `<style>\n    .seats{display:flex;justify-content:center;gap:10px;align-self:stretch}\n    .seat{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px;font-weight:800;font-size:.9rem}\n    .seat span:last-child{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n    .seat .face.big{width:78px;height:78px;animation:hop 1.1s var(--d) ease-in-out infinite}\n    .seat.empty .face.big{border-style:dashed;animation:wink 1.4s var(--d) ease-in-out infinite}\n    .dots i{font-style:normal;animation:wink 1.2s infinite} .dots i:nth-child(2){animation-delay:.2s} .dots i:nth-child(3){animation-delay:.4s}\n    @keyframes hop{50%{transform:translateY(-12px) rotate(-5deg)}}\n    @keyframes wink{50%{opacity:.25}}\n    </style>\n    <h2 class="show on-pink">L’émission va bientôt commencer</h2>\n    <div class="card center">\n      <div class="seats">${seats}</div>\n      <p class="sub">${miss ? 'On attend les derniers candidats' : 'Tout le monde est en plateau'}<span class="dots"><i>.</i><i>.</i><i>.</i></span></p>\n      <p class="role">${n} équipe${n > 1 ? 's' : ''} sur ${ALL.length}. Gardez cette page ouverte, le jeu démarre tout seul.</p>\n    </div>` + tools;
};

act.start = function() {
 const teams = present();
 if (!boss() || game.started || teams.length < 2) return;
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
  force: null,
  answers: [],
  picks: [],
  times: [],
  show: 0
 });
};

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
 $('#teamName').value = me.teamName;
 if (me.room) {
  if (me.team !== null) teamsDoc[me.team] = myDoc();
  connect();
 }
 render();
})();
