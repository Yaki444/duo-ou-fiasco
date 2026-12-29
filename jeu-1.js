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

const TOPICS = [ 'le premier pas', 'la soirée idéale', 'l’indispensable du mois', 'la tête au réveil', 'les ronflements', 'les 10 000 €', 'les dépenses', 'la conduite', 'l’île déserte', 'le pire cadeau', 'le pire défaut', 'la plus grande qualité', 'la réconciliation', 'qui a raison', 'le premier rendez-vous', 'le plat au restaurant', 'la destination de rêve', 'le film à revoir dix fois', 'la phrase répétée', 'le surnom' ];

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

const MISS = {
 14: 'Désaccord sur le lieu du premier rendez-vous. L’un de vous deux y était-il vraiment ?',
 15: '{G} ne sait pas ce que {W} commande au restaurant. Qui lit la carte pendant que l’autre parle ?',
 16: '{G} ne connaît pas la destination de rêve {dW}. Les prochaines vacances s’annoncent surprenantes.',
 17: '{G} ne sait pas ce que {W} regarde en boucle. Vous avez pourtant le même canapé.',
 18: '{G} ne sait pas quelle phrase sort de sa bouche toute la journée. {W} la connaît par cœur.',
 19: '{G} ne connaît pas son propre surnom. Il va falloir le dire plus fort.'
};

const HIT = {
 14: 'Le premier rendez-vous est gravé dans vos deux mémoires. C’est beau.',
 15: '{G} peut commander au restaurant à la place {dW}. Pratique.',
 16: 'Destination de rêve validée. Il ne reste plus qu’à réserver.',
 17: '{G} connaît le film préféré {dW} par cœur. Par la force des choses.',
 18: '{G} sait très bien quelle phrase agace l’autre. Et continue.',
 19: 'Le surnom est validé. On ne le répétera pas, par respect.'
};

const TRAITS = {
 1: [ 'Soirée idéale {dW} : canapé, plaid et série. Le canapé est le troisième membre du couple.', 'Soirée idéale {dW} : restaurant en amoureux. {G}, c’est un message.', 'Soirée idéale {dW} : la fête jusqu’au bout de la nuit. Prévoyez des jours de récupération.', 'Soirée idéale {dW} : jeux de société. Ce soir, {W} est donc au paradis.' ],
 3: [ 'Au réveil, {G} est un ours : {W} a appris à ne rien dire avant le café.', 'Au réveil, {G} est un chaton câlin. Ça ne dure que jusqu’au café.', 'Au réveil, {G} est un paresseux : comptez vingt minutes avant le premier mot.', 'Au réveil, {G} est en pleine forme, et {W} trouve ça suspect.' ],
 4: [ '{W} avoue ronfler le plus. Le courage, c’est aussi ça.', 'D’après {W}, c’est {G} qui ronfle. {G} dort trop bien pour vérifier.', 'Vous ronflez en stéréo. Un duo, jusque dans le sommeil.', 'Personne ne ronfle chez vous. Personne ne vous croit.' ],
 5: [ 'Avec 10 000 €, {W} part en voyage. {G} espère être sur la réservation.', 'Avec 10 000 €, {W} fait des travaux. La passion, c’est aussi le placo.', 'Avec 10 000 €, {W} met tout de côté. Couple prévoyant.', 'Avec 10 000 €, {W} s’offre une folie inutile. {G} veut voir la liste.' ],
 8: [ 'Sur une île déserte, {W} emporte {G}. C’est beau, ou c’est pour porter les valises.', 'Sur une île déserte, {W} emporte son téléphone plutôt que {G}. Sans réseau. Tout est dit.', 'Sur une île déserte, {W} emporte des livres. {G} appréciera la comparaison.', 'Sur une île déserte, {W} emporte l’apéro. Les priorités sont claires.' ],
 10: [ 'D’après {W}, {G} vit dans un autre fuseau horaire : toujours en retard.', 'D’après {W}, {G} sème ses affaires comme le Petit Poucet.', 'D’après {W}, vous êtes trois dans ce couple : vous deux et le téléphone {dG}.', 'D’après {W}, {G} ronchonne pour un rien. {G} conteste, en ronchonnant.' ],
 13: [ '{W} estime avoir le plus souvent raison. {G} a renoncé à en débattre.', '{W} reconnaît que {G} a le plus souvent raison. Gardez une capture d’écran.', 'Égalité parfaite pour savoir qui a raison : un couple de diplomates.', 'Chez vous, a raison la personne qui parle le plus fort. Les voisins confirment.' ]
};

const BROKERS = [ 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt' ];

const pts = q => q.t === 'open' ? 3 : 1;

const MAXPTS = QUESTIONS.reduce((s, q) => s + pts(q), 0);

const plural = n => n + (n > 1 ? ' points' : ' point');

const roundOf = q => ROUNDS.reduce((r, x, i) => x.from <= q ? i : r, 0);

const endsRound = q => q === QUESTIONS.length - 1 || ROUNDS.some(x => x.from === q + 1);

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

const tn = t => TEAMS[t].names;

const label = t => here(t) && teamsDoc[t].team || tn(t).join(' & ');

const L = t => esc(label(t));
