/* Nouveaux jeux de culture générale : Associer, L'intrus, Tri éclair, Classement, Rafale, Lettres mêlées, Quitte ou double.
   Deux parties : `draw` (tirages purs : données + hasard → question, testés dans tests/unit/quiz-defis.test.ts)
   et `setup(env)` (l'affichage : index.html fournit ses outils et reçoit les fabriques de questions).
   Une question « kit » s'affiche dans #bx et sait se dessiner (draw), réagir (tap, submit) et se terminer (end). */
globalThis.QuizDefis = (() => {
  /* ================= Tirages ================= */
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const one = (a, r) => a[Math.floor(r() * a.length)];
  const lv = (list, L) => list.filter(x => L === 'expert' || x.l === 1);
  const PAIRS = 5, CARDS = 8, ROWS = 5;
  const draw = {
    /** Cinq membres : quatre du même groupe, un d'un autre groupe de la famille. */
    intrus(D, L, r) {
      const fs = D.fam.filter(f => !f.tri).map(f => ({ ...f, g: lv(f.g, L) })).filter(f => f.g.length > 1);
      const f = one(fs, r), [A, B] = shuffle(f.g, r), four = shuffle(A.x, r).slice(0, 4), ans = one(B.x, r);
      return { key: `${f.f}/${A.n}`, id: four.concat(ans).sort().join('|'), c: A.c, four, ans, A, B };
    },
    /** Huit cartes à ranger dans deux groupes d'une même famille (au moins trois de chaque). */
    tri(D, L, r) {
      const fs = D.fam.map(f => ({ ...f, g: lv(f.g, L) })).filter(f => f.g.length > 1);
      const f = one(fs, r), [A, B] = f.tri ? f.g : shuffle(f.g, r), k = 3 + Math.floor(r() * 3);
      const cards = shuffle([...shuffle(A.x, r).slice(0, k).map(t => ({ t, s: 0 })), ...shuffle(B.x, r).slice(0, CARDS - k).map(t => ({ t, s: 1 }))], r);
      return { key: `${f.f}/${[A.n, B.n].sort()}`, id: cards.map(c => c.t).sort().join('|'), c: A.c, f: f.f, A, B, cards };
    },
    /** Cinq paires d'un même ensemble, sans deux réponses identiques. */
    paires(D, L, r) {
      const s = one(lv(D.pairs, L), r), p = [];
      for (const x of shuffle(s.p, r)) if (p.length < PAIRS && !p.some(y => y[1] === x[1])) p.push(x);
      return { key: s.q + (s.l || ''), id: p.map(x => x[0]).sort().join('|'), c: s.c, q: s.q, flag: s.flag, p };
    },
    /** Cinq éléments à classer, assez écartés pour que l'ordre ne se discute pas. */
    rang(D, L, r) {
      for (let t = 0; t < 400; t++) {
        const s = one(lv(D.ranks, L), r), g = s.g[L === 'expert' && t < 200 ? 1 : 0], far = (a, b) => g.r ? a > 0 && b > 0 ? Math.max(a, b) / Math.min(a, b) >= g.r : true : Math.abs(a - b) >= g.d;
        const it = []; for (const x of shuffle(s.i, r)) if (it.length < ROWS && it.every(y => y[1] !== x[1] && far(x[1], y[1]))) it.push(x);
        if (it.length < ROWS || it.every((x, i) => !i || it[i - 1][1] < x[1])) continue;
        return { key: s.q, id: it.map(x => x[0]).sort().join('|'), c: s.c, q: s.q, u: s.u, y: s.y, it };
      }
    },
    /** Une liste dont il faut citer le plus possible. `goal` : le nombre qui donne tous les points. */
    rafale(D, L, r) { const s = one(lv(D.bursts, L), r); return { key: s.q, id: s.q, c: s.c, q: s.q, it: s.i, x: s.x, n: s.n, goal: Math.min(10, Math.ceil(s.n * .7)) }; },
  };
  /** Mot à recomposer d'une question libre : la première écriture en un seul mot de 5 à 10 lettres, sans article. */
  function wordOf(x) {
    for (const a of x.a) {
      const w = a.replace(/^(?:les?|la|une?) |^l[’']/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/gi, 'oe').toUpperCase();
      if (/^[A-Z]{5,10}$/.test(w)) return w;
    }
    return null;
  }
  /** Fausses réponses complètes d'une question libre (sans les noms de famille seuls, déjà contenus dans un nom complet). */
  const wrongs = x => (x.no || []).filter((n, i, all) => all.indexOf(n) === i && !all.some(m => m !== n && (' ' + m).endsWith(' ' + n)));
  /** La réponse tapée pendant une rafale : son numéro dans la liste, ou -1. */
  function findIn(it, v, match) {
    const C = globalThis.QuizCulture, exact = it.findIndex(x => x.some(a => C.norm(a) === C.norm(v)));
    return exact >= 0 ? exact : it.findIndex((x, i) => match(v, x, it.flatMap((y, j) => j === i ? [] : y)));
  }
  /** Frappe en cours : réponse complète, et aucune autre réponse ne commence pareil (Niger, Nigeria). */
  function sure(it, v) {
    const C = globalThis.QuizCulture, g = C.norm(v), i = g.length > 2 ? it.findIndex(x => x.some(a => C.norm(a) === g)) : -1;
    return i >= 0 && !it.some(x => x.some(a => C.norm(a) !== g && C.norm(a).startsWith(g))) ? i : -1;
  }
  const sortedPairs = o => { let n = 0; for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) if (o[i][1] < o[j][1]) n++; return n; };

  const GAMES = [
    { id: 'paires', gl: '⇄', name: 'Associer', desc: 'Relie cinq paires sans te tromper.', lead: 'Touche un élément à gauche, puis sa moitié à droite. 4 points par paire, 2 de moins par erreur.' },
    { id: 'intrus', gl: '●●○●', name: 'L’intrus', desc: 'Quatre vont ensemble, pas le cinquième.', lead: 'Cinq propositions : quatre ont un point commun. Trouve celle qui n’a rien à faire là.' },
    { id: 'tri', gl: '← →', name: 'Tri éclair', desc: 'Glisse chaque carte à gauche ou à droite.', lead: 'Huit cartes, deux camps, vingt secondes : glisse chaque carte du bon côté (ou touche un camp). Une erreur annule une bonne réponse.' },
    { id: 'rang', gl: '1 2 3', name: 'Classement', desc: 'Glisse cinq lignes dans le bon ordre.', lead: 'Altitude, date, taille… Fais glisser les lignes pour les mettre dans l’ordre, puis valide.' },
    { id: 'rafale', gl: '…', name: 'Rafale', desc: 'Cite un maximum de réponses en 45 s.', lead: 'Une liste, 45 secondes : tape tout ce qui te vient. Les petites fautes passent, les erreurs ne coûtent rien.' },
    { id: 'lettres', gl: 'TOM', name: 'Lettres mêlées', desc: 'Recompose la réponse lettre par lettre.', lead: 'La question et les lettres de la réponse, dans le désordre. Touche-les dans l’ordre. Un indice coûte 4 points.' },
    { id: 'audace', gl: '×2', name: 'Quitte ou double', desc: 'Choisis ton risque avant de répondre.', lead: 'Lis la question, puis choisis : deux réponses proposées pour 8 points, quatre pour 13, ou aucune aide pour 20. Un seul essai.' },
  ];

  /* ================= Affichage ================= */
  function setup(E) {
    const { $, esc } = E, bx = $('bx'), ch = $('choices'), rnd = () => E.rng();
    const hint = t => { $('hint').textContent = t; };
    const act = (cls, html) => { ch.className = 'choices ' + cls; ch.innerHTML = html; };
    const off = () => ch.querySelectorAll('button').forEach(b => { b.disabled = true; });
    const alive = q => !E.locked() && E.cur() === q;
    /** Évite de reposer le même sujet dans la partie et, en solo, le même tirage d'une partie à l'autre. */
    function fresh(kind, L, used, D = E.data()) {
      let x; for (let t = 0; t < 60; t++) { x = draw[kind](D, L, rnd); if (!used.has(kind + x.key) && !(t < 40 && E.known(kind + x.id))) break; }
      return { ...x, key: kind + x.key, seen: E.seenId(kind + x.id) };
    }
    const kit = (k, T, o) => Object.assign({ type: 'kit', k, T }, o);

    const GEN = {
      intrus(L, used) {
        const x = fresh('intrus', L, used);
        return E.mkChoice({ key: x.key, seen: x.seen, ans: x.ans, wrong: x.four, lab: t => t, T: 15, prompt: '', cat: E.cats[x.c], mode: 'txt', show: () => { $('txt').textContent = 'Trouve l’intrus'; },
          done: () => { $('txt').textContent = x.A.n; }, rev: `${x.ans} : ${x.B.o}`, rq: `L’intrus parmi : ${x.A.n}`, vis: '', title: `${x.ans} (${x.B.o})` });
      },

      paires(L, used) {
        const x = fresh('paires', L, used, { pairs: E.data().pairs.concat(E.morePairs(L)) }), R = E.shuf([...x.p.keys()]);
        const left = i => x.flag ? `<span class="fl">${E.flag(x.p[i][0])}</span>` : esc(x.p[i][0]);
        return kit('paires', 35, {
          key: x.key, seen: x.seen, cat: E.cats[x.c], prompt: x.q, rq: x.q, title: x.p.map(p => p[1]).slice(0, 3).join(', ') + '…',
          draw() { this.sel = null; this.ok = []; this.miss = 0; this.paint(); act('', ''); hint('Touche à gauche, puis à droite'); },
          paint() {
            const tag = i => this.ok.includes(i) ? ` class="on c${this.ok.indexOf(i)}" disabled` : '';
            bx.innerHTML = `<div class="col">${x.p.map((p, i) => `<button data-l="${i}"${tag(i) || (this.sel && this.sel[0] === 'l' && this.sel[1] === i ? ' class="sel"' : '')}>${left(i)}</button>`).join('')}</div><div class="col">${R.map(i => `<button data-r="${i}"${tag(i) || (this.sel && this.sel[0] === 'r' && this.sel[1] === i ? ' class="sel"' : '')}>${esc(x.p[i][1])}</button>`).join('')}</div>`;
          },
          tap(b) {
            const side = b.dataset.l !== undefined ? 'l' : 'r', i = +b.dataset[side];
            if (!this.sel || this.sel[0] === side) { this.sel = [side, i]; return this.paint(); }
            const j = this.sel[1]; this.sel = null;
            if (i === j) this.ok.push(i); else this.miss++;
            this.paint();
            if (i !== j) for (const e of [bx.querySelector(`[data-l="${side === 'l' ? i : j}"]`), bx.querySelector(`[data-r="${side === 'r' ? i : j}"]`)]) e.classList.add('no');
            hint(`${this.ok.length} / ${PAIRS}${this.miss ? ` · ${this.miss} erreur${this.miss > 1 ? 's' : ''}` : ''}`);
            if (this.ok.length === PAIRS) this.end();
          },
          end() {
            if (!E.lock()) return;
            const n = this.ok.length, good = n === PAIRS && this.miss < 2;
            bx.innerHTML = `<ol class="res">${x.p.map((p, i) => `<li class="${this.ok.includes(i) ? 'ok' : 'ko'}"><span>${left(i)}</span><b>${esc(p[1])}</b></li>`).join('')}</ol>`;
            E.settle({ q: this, good, pts: Math.max(0, 4 * n - 2 * this.miss), pick: `${n}/${PAIRS}${this.miss ? `, ${this.miss} erreur${this.miss > 1 ? 's' : ''}` : ''}` }, good ? 1600 : 3600);
          },
        });
      },

      tri(L, used) {
        const x = fresh('tri', L, used), side = [x.A, x.B], q = `${x.A.n} ou ${x.B.n} ?`;
        return kit('tri', 24, {
          key: x.key, seen: x.seen, cat: E.cats[x.c], prompt: '', rq: 'Tri éclair', title: q,
          draw() { this.i = 0; this.res = []; act('bi', side.map((g, s) => `<button class="choice" data-s="${s}">${s ? '' : '<i>←</i>'}<span>${esc(g.n)}</span>${s ? '<i>→</i>' : ''}</button>`).join('')); hint('Glisse la carte, ou touche un camp'); this.paint(); },
          paint() {
            const c = x.cards[this.i], nx = x.cards[this.i + 1];
            bx.innerHTML = `<div class="dots">${x.cards.map((_, i) => `<i class="${this.res[i] === undefined ? i === this.i ? 'cur' : '' : this.res[i] ? 'ok' : 'ko'}"></i>`).join('')}</div>${nx ? '<div class="tc under"></div>' : ''}<div class="tc front${c.t.length > 34 ? ' long' : ''}">${esc(c.t)}</div>`;
          },
          drag(dx) { const t = bx.querySelector('.tc.front'); if (!t) return; t.style.transition = t.style.animation = 'none'; t.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; ch.querySelectorAll('[data-s]').forEach((b, s) => b.classList.toggle('aim', Math.abs(dx) > 60 && s === (dx > 0 ? 1 : 0))); },
          drop(dx) { ch.querySelectorAll('.aim').forEach(b => b.classList.remove('aim')); if (Math.abs(dx) > 60) return this.put(dx > 0 ? 1 : 0); const t = bx.querySelector('.tc.front'); if (t) { t.style.transition = ''; t.style.transform = ''; } },
          tap(b) { if (b.dataset.s) this.put(+b.dataset.s); },
          put(s) {
            if (this.i >= CARDS) return;
            const good = x.cards[this.i].s === s, b = ch.querySelector(`[data-s="${s}"]`);
            this.res[this.i++] = good; b.classList.remove('yes', 'no'); void b.offsetWidth; b.classList.add(good ? 'yes' : 'no');
            if (this.i === CARDS) this.end(); else this.paint();
          },
          end() {
            if (!E.lock()) return; off();
            const ok = this.res.filter(Boolean).length, ko = this.res.length - ok, good = ok >= CARDS - 1;
            bx.innerHTML = `<div class="duo2">${side.map((g, s) => `<div><h4>${esc(g.n)}</h4>${x.cards.map((c, i) => c.s === s ? `<p class="${this.res[i] ? 'ok' : 'ko'}">${esc(c.t)}</p>` : '').join('')}</div>`).join('')}</div>`;
            hint(`${ok} bien rangée${ok > 1 ? 's' : ''} sur ${CARDS}`);
            E.settle({ q: this, good, pts: Math.round(20 * Math.max(0, ok - ko) / CARDS), pick: `${ok}/${CARDS}` }, good ? 1900 : 4200);
          },
        });
      },

      rang(L, used) {
        const x = fresh('rang', L, used, { ranks: E.data().ranks.concat(E.moreRanks(L)) }), val = v => x.y ? String(v) : v.toLocaleString('fr-FR') + (x.u ? ' ' + x.u : '');
        return kit('rang', 35, {
          key: x.key, seen: x.seen, cat: E.cats[x.c], prompt: x.q, rq: x.q, title: x.it.slice().sort((a, b) => a[1] - b[1]).map(i => i[0]).join(' · '),
          draw() {
            this.o = x.it.slice(); bx.innerHTML = `<ol class="rows">${this.o.map((e, i) => `<li tabindex="0" data-i="${i}"><b></b><span>${esc(e[0])}</span><i aria-hidden="true">⋮⋮</i></li>`).join('')}</ol>`;
            act('col', '<button class="choice ctr" data-go="1">Valider l’ordre</button>'); hint('Fais glisser les lignes'); this.place();
          },
          place(skip) { x.it.forEach((e, i) => { const li = bx.querySelector(`[data-i="${i}"]`), k = this.o.indexOf(e); li.querySelector('b').textContent = k + 1; if (i !== skip) { li.style.transition = ''; li.style.top = k * 100 / ROWS + '%'; } }); },
          move(i, to) { const e = x.it[i], from = this.o.indexOf(e); to = Math.max(0, Math.min(ROWS - 1, to)); if (from !== to) { this.o.splice(from, 1); this.o.splice(to, 0, e); } },
          tap(b) { if (b.dataset.go) this.end(); },
          end(late) {
            if (!E.lock()) return; off();
            const s = x.it.slice().sort((a, b) => a[1] - b[1]), n = sortedPairs(this.o), good = n === 10;
            const pts = good ? late ? 10 : Math.max(10, E.timePts()) : n;
            bx.innerHTML = `<ol class="res">${s.map((e, i) => `<li class="${this.o[i] === e ? 'ok' : 'ko'}"><span>${esc(e[0])}</span><b>${esc(val(e[1]))}</b></li>`).join('')}</ol>`;
            hint(good ? 'Ordre parfait !' : `${n} duos sur 10 dans le bon sens`);
            E.settle({ q: this, good, pts: good ? pts : Math.max(0, Math.round((n - 4) * 1.6)), pick: good ? 'ordre parfait' : `${n} duos sur 10` }, good ? 1900 : 3800);
          },
        });
      },

      rafale(L, used) {
        const x = fresh('rafale', L, used), big = x.n > x.goal;
        return kit('rafale', 45, {
          key: x.key, seen: x.seen, cat: E.cats[x.c], prompt: '', rq: x.q, typing: true, title: x.q,
          draw() { this.f = []; act('alt', '<button class="choice" data-stop="1">J’ai fini</button>'); hint(big ? `${x.goal} réponses donnent tous les points` : `Il y en a ${x.n}`); $('typeI').value = ''; $('typeF').classList.remove('ok', 'ko'); $('typeI').focus({ preventScroll: true }); this.paint(); },
          paint() { bx.innerHTML = `<h3>${esc(x.q)}</h3><div class="cnt"><b>${this.f.length}</b><span>/ ${x.goal}</span></div><div class="tags">${this.f.slice().reverse().map(i => `<span>${esc(x.it[i][0])}</span>`).join('')}</div>`; },
          add(i) { $('typeI').value = ''; if (this.f.includes(i)) return hint(`« ${x.it[i][0]} » : déjà cité`); this.f.push(i); hint(`${x.it[i][0]} : oui`); this.paint(); if (this.f.filter(k => !x.x.includes(k)).length >= x.n) this.end(); },
          type1(v) { const i = sure(x.it, v); if (i >= 0 && !this.f.includes(i)) this.add(i); },
          submit(v) { const i = findIn(x.it, v, E.match); if (i >= 0) return this.add(i); $('typeI').value = ''; const f = $('typeF'); f.classList.remove('ko'); void f.offsetWidth; f.classList.add('ko'); hint(`« ${v} » : non`); },
          tap(b) { if (b.dataset.stop) this.end(); },
          end() {
            if (!E.lock()) return; off(); $('typeI').blur(); $('typeF').hidden = true; $('play').classList.remove('typing'); // place pour la liste complète
            const n = this.f.length, good = n >= x.goal / 2, miss = x.it.map((_, i) => i).filter(i => !this.f.includes(i) && !x.x.includes(i));
            bx.innerHTML = `<h3>${esc(x.q)}</h3><div class="cnt"><b>${n}</b><span>trouvée${n > 1 ? 's' : ''}</span></div><div class="tags all">${this.f.map(i => `<span>${esc(x.it[i][0])}</span>`).join('')}${miss.slice(0, 60).map(i => `<span class="m">${esc(x.it[i][0])}</span>`).join('')}</div>`;
            hint(miss.length ? 'En gris : celles qui manquent' : 'Liste complète !');
            E.settle({ q: this, good, pts: Math.round(20 * Math.min(1, n / x.goal)), pick: `${n} réponse${n > 1 ? 's' : ''}` }, 4200);
          },
        });
      },

      lettres(L, used, cat) {
        const { x, key, seen } = E.culture('libre', L, used, cat, y => !!wordOf(y)), w = wordOf(x);
        let t; do t = E.shuf([...w]); while (t.join('') === w);
        return kit('lettres', 40, {
          key, seen, cat: E.cats[x.c], prompt: '', rq: x.q, title: x.a[0],
          draw() { this.p = []; this.fix = 0; bx.innerHTML = `<p>${esc(x.q)}</p><div class="slots"></div>`; hint('Touche les lettres dans l’ordre'); this.paint(); },
          paint() {
            bx.querySelector('.slots').innerHTML = [...w].map((_, i) => `<button data-u="${i}" class="${i < this.fix ? 'fix' : this.p[i] !== undefined ? 'on' : ''}" aria-label="Case ${i + 1}">${this.p[i] !== undefined ? t[this.p[i]] : ''}</button>`).join('');
            act('lt', `<div class="tiles">${t.map((l, i) => `<button data-t="${i}"${this.p.includes(i) ? ' disabled' : ''}>${l}</button>`).join('')}</div><div class="two"><button class="choice" data-del="1">Effacer</button><button class="choice" data-tip="1">Indice (−4)</button></div>`);
          },
          add(i) {
            if (this.wait || this.p.length >= w.length || this.p.includes(i)) return; this.p.push(i); this.paint();
            if (this.p.length < w.length) return;
            if (this.p.map(k => t[k]).join('') === w) return this.end(false, true);
            this.wait = true; const s = bx.querySelector('.slots'); s.classList.add('no');
            setTimeout(() => { this.wait = false; if (!alive(this)) return; s.classList.remove('no'); this.p.length = this.fix; this.paint(); }, 420);
          },
          tap(b) {
            if (this.wait) return; const d = b.dataset;
            if (d.t) return this.add(+d.t);
            if (d.u !== undefined && +d.u >= this.fix && +d.u < this.p.length) { this.p.length = +d.u; return this.paint(); }
            if (d.del) { this.p.length = this.fix; return this.paint(); }
            if (d.tip) { this.p.length = this.fix; this.p.push(t.findIndex((l, i) => l === w[this.fix] && !this.p.includes(i))); this.fix++; this.paint(); if (this.fix === w.length) this.end(false, true); }
          },
          key1(k) { if (k === 'Backspace') { if (this.p.length > this.fix) { this.p.pop(); this.paint(); } return true; } const i = t.findIndex((l, j) => l === k.toUpperCase() && !this.p.includes(j)); if (k.length === 1 && i >= 0) { this.add(i); return true; } },
          end(late, won) {
            if (!E.lock()) return; off();
            const good = !!won && this.fix < w.length - 1;
            bx.querySelector('.slots').innerHTML = [...w].map(l => `<button disabled class="${good ? 'ok' : 'ko'}">${l}</button>`).join('');
            $('reveal').textContent = x.a[0]; $('reveal').className = 'reveal on'; hint('');
            E.settle({ q: this, good, pts: good ? Math.max(3, Math.round(20 * Math.min(1, E.remaining() / 40 / .65)) - 4 * this.fix) : 0, pick: good ? 'trouvé' : 'pas trouvé' }, good ? 1500 : 2600);
          },
        });
      },

      audace(L, used, cat) {
        const { x, key, seen } = E.culture('libre', L, used, cat, y => wrongs(y).length >= 3), ws = E.shuf(wrongs(x)).slice(0, 3), four = E.shuf([x.a[0], ...ws]), two = E.shuf([x.a[0], ws[0]]);
        const BET = [['Deux choix', 8, two], ['Quatre choix', 13, four], ['Sans aide', 20, null]];
        return kit('audace', 35, {
          key, seen, cat: E.cats[x.c], prompt: 'Quel risque prends-tu ?', rq: x.q, title: x.a[0],
          draw() { this.b = null; bx.innerHTML = `<p>${esc(x.q)}</p>`; act('bets', BET.map((b, i) => `<button class="choice" data-b="${i}"><b>${b[1]}</b><span>${b[0]}</span></button>`).join('')); },
          tap(b) {
            const d = b.dataset;
            if (d.b !== undefined) {
              this.b = BET[+d.b]; $('qtext').textContent = `${this.b[0]} pour ${this.b[1]} points`;
              if (this.b[2]) return act('', this.b[2].map((o, k) => `<button class="choice" data-k="${k}">${esc(o)}</button>`).join(''));
              act('alt', '<button class="choice" data-give="1">J’abandonne</button>'); $('play').classList.add('typing'); $('typeF').hidden = false; $('typeF').classList.remove('ok', 'ko'); $('typeI').value = ''; $('typeI').focus({ preventScroll: true }); return hint('Un seul essai');
            }
            if (d.give) return this.end();
            if (d.k !== undefined) { const v = this.b[2][+d.k]; [...ch.children].forEach((c, k) => c.classList.add(this.b[2][k] === x.a[0] ? 'ok' : k === +d.k ? 'ko' : 'dim')); this.end(false, v === x.a[0], v); }
          },
          submit(v) { const good = E.match(v, x.a, x.no); $('typeF').classList.add(good ? 'ok' : 'ko'); this.end(false, good, v); },
          end(late, good, v) {
            if (!E.lock()) return; off(); $('typeI').blur();
            $('reveal').textContent = (good ? '' : 'Réponse : ') + x.a[0]; $('reveal').className = 'reveal on'; hint('');
            E.settle({ q: this, good: !!good, pts: good ? this.b[1] : 0, pick: v || null }, good ? 1500 : 2600);
          },
        });
      },
    };

    /* Gestes : tri (carte à glisser) et classement (lignes à glisser) */
    let g = null;
    bx.addEventListener('pointerdown', e => {
      const q = E.cur(); if (E.locked() || !q || q.type !== 'kit' || g) return;
      const card = q.k === 'tri' && e.target.closest('.tc.front'), li = q.k === 'rang' && e.target.closest('li');
      if (!card && !li) return; e.preventDefault();
      g = { q, id: e.pointerId, x: e.clientX, y: e.clientY, li, dx: 0 }; try { bx.setPointerCapture(e.pointerId); } catch (_) {}
      if (li) { g.i = +li.dataset.i; g.from = q.o.indexOf(q.o.find((_, k) => k === +li.querySelector('b').textContent - 1)); g.h = li.parentElement.clientHeight / ROWS; li.classList.add('drag'); li.focus({ preventScroll: true }); }
    });
    bx.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return; if (!alive(g.q)) { g = null; return; }
      g.dx = e.clientX - g.x;
      if (!g.li) return g.q.drag(g.dx);
      const dy = e.clientY - g.y; g.li.style.transition = 'none'; g.li.style.top = Math.max(-.3 * g.h, Math.min((ROWS - .7) * g.h, g.from * g.h + dy)) + 'px';
      g.q.move(g.i, Math.round(g.from + dy / g.h)); g.q.place(g.i);
    });
    const up = e => { if (!g || e.pointerId !== g.id) return; const { q, li, dx } = g; g = null; if (li) li.classList.remove('drag'); if (!alive(q)) return; if (li) q.place(); else q.drop(e.type === 'pointerup' ? dx : 0); };
    bx.addEventListener('pointerup', up); bx.addEventListener('pointercancel', up);
    bx.addEventListener('click', e => { const b = e.target.closest('button'), q = E.cur(); if (b && q && q.type === 'kit' && !E.locked()) q.tap(b); });
    ch.addEventListener('click', e => { const b = e.target.closest('button'), q = E.cur(); if (b && q && q.type === 'kit' && !E.locked()) q.tap(b); });
    $('typeI').addEventListener('input', () => { const q = E.cur(); if (q && q.type === 'kit' && q.k === 'rafale' && !E.locked()) q.type1($('typeI').value); });
    document.addEventListener('keydown', e => {
      const q = E.cur(); if (!q || q.type !== 'kit' || E.locked() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (q.k === 'tri' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); q.put(e.key === 'ArrowRight' ? 1 : 0); }
      if (q.k === 'lettres' && q.key1(e.key)) e.preventDefault();
      const li = q.k === 'rang' && document.activeElement && document.activeElement.closest('#bx li');
      if (li && ['ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); const i = +li.dataset.i; q.move(i, +li.querySelector('b').textContent - 1 + (e.key === 'ArrowDown' ? 1 : -1)); q.place(); }
    });
    return GEN;
  }
  return { draw, wordOf, wrongs, findIn, sure, sortedPairs, GAMES, setup };
})();
