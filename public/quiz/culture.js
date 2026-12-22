/* Culture générale : correcteur tolérant des réponses libres et programme du défi du jour.
   Fichier sans dépendance ni accès à la page : chargé par index.html, testé dans tests/unit/quiz-culture.test.ts. */
globalThis.QuizCulture = (() => {
  /* ---- Réponses libres ---- */
  const ARTICLES = /^(les?|la|l|une?|des?|du|d|the|an?)\s+(?=\S)/;
  /** Minuscules, sans accents, ponctuation ni article de tête. */
  function norm(s) {
    let t = String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
    t = t.replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte');
    return t.replace(ARTICLES, '');
  }
  /** Écriture « au son » : les fautes d'orthographe courantes (ph/f, y/i, lettres doubles, h muet, e et s finaux) s'effacent. */
  function sound(s) {
    return norm(s).split(' ').map(w => w.replace(/sch|sh/g, 'ch').replace(/tch/g, 'ch').replace(/ph/g, 'f').replace(/ck|qu|q|k/g, 'c').replace(/ch/g, '#').replace(/h/g, '')
      .replace(/eau|au/g, 'o').replace(/y/g, 'i').replace(/w/g, 'v').replace(/z/g, 's').replace(/(\D)\1+/g, '$1').replace(/(?<=..)[es]+$/, '')).join('');
  }
  /** Distance d'édition, l'inversion de deux lettres voisines comptant pour une faute. */
  function dist(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  const allowed = n => n <= 5 ? 0 : n <= 8 ? 1 : n <= 13 ? 2 : 3;
  const digits = s => norm(s).replace(/\D+/g, ' ').trim();
  /** La réponse tapée est-elle bonne ? `ok` : écritures acceptées ; `no` : réponses proches mais fausses (Louis XV pour Louis XIV). */
  function match(guess, ok, no = []) {
    const g = norm(guess), gs = sound(guess);
    if (!g) return false;
    if (ok.some(a => norm(a) === g)) return true;
    if (no.some(a => norm(a) === g)) return false;
    const gap = a => dist(gs, sound(a));
    const best = Math.min(...ok.filter(a => digits(a) === digits(guess) && gap(a) <= allowed(sound(a).length)).map(gap));
    return best < Infinity && !no.some(a => gap(a) <= best);
  }

  /* ---- Défi du jour : un thème par jour de la semaine ---- */
  const CATS = ['sci', 'soc', 'arts', 'pop', 'sport', 'lang'];
  const DAYS = [ // dimanche d'abord, comme Date.getDay()
    { t: 'Langue française', c: 'lang' }, { t: 'Géographie', c: 'geo' }, { t: 'Sciences', c: 'sci' }, { t: 'Histoire', c: 'soc' },
    { t: 'Arts et lettres', c: 'arts' }, { t: 'Cinéma, musique et jeux', c: 'pop' }, { t: 'Sport', c: 'sport' },
  ];
  const GEO = ['geo', 'flag', 'cap', 'neighbor', 'cmp', 'culture'], MAPS = ['world', 'touch', 'place'], HIST = ['hdate', 'chrono', 'hplace'];
  const DEFIS = ['paires', 'intrus', 'tri', 'rang', 'rafale'];
  const START = 20802; // 15 décembre 2026 : premier jour compté pour ne pas reposer les mêmes questions
  const dayNum = key => Math.round(Date.parse(key + 'T00:00:00Z') / 864e5); // AAAA-MM-JJ
  const theme = n => DAYS[(n + 4) % 7]; // le jour 0 (1er janvier 1970) était un jeudi
  const hash = s => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /** Les 7 jeux du jour `n` : « jeu » ou « jeu:thème ». Quatre dans le thème du jour, la dernière est toujours un « Qui suis-je ? ». */
  function plan(n, room = '') {
    const r = rng(hash(`${room}|plan|${n}`)), c = theme(n).c;
    const geo = shuffle(GEO, r), maps = shuffle(MAPS, r), hist = shuffle(HIST, r);
    const extra = shuffle(DEFIS, r)[0]; // chaque jour, un des jeux à gestes : associer, trier, classer…
    let six;
    if (c === 'geo') six = [geo[0], extra, maps[0], 'qcm:geo', 'libre:geo', 'estim:geo'];
    else if (c === 'soc') six = [hist[0], 'qcm:soc', 'libre:soc', 'estim:soc', geo[0], extra];
    else six = ['qcm:' + c, 'libre:' + c, c === 'lang' ? 'estim:soc' : 'estim:' + c, geo[0], maps[0], extra];
    return shuffle(six, r).concat('quisuis:' + c);
  }
  /** Question du jour : on avance dans la réserve du thème, mélangée une fois par salle, sans en reprendre une avant d'en avoir fait le tour. */
  function dailyItem(pool, slot, n, room = '') {
    let before = 0;
    for (let d = START; d < n; d++) before += plan(d, room).filter(s => s === slot).length;
    return shuffle(pool, rng(hash(`${room}|${slot}`)))[before % pool.length];
  }
  return { match, norm, dayNum, theme, plan, dailyItem, CATS };
})();
