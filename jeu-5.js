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
 me.lock = old && !old.gone && old.id !== me.id && game.started && !writing() ? old.lock : null;
 me.answers = me.lock ? {
  [me.lock]: old.ans || ''
 } : {};
 me.picks = me.lock ? {
  [me.lock]: old.pick
 } : {};
 me.times = me.lock ? {
  [me.lock]: old.secs
 } : {};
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
 $('#teamName').value = me.teamName;
 if (me.room) {
  if (me.team !== null) teamsDoc[me.team] = myDoc();
  connect();
 }
 render();
})();
