"""Importe des questions libres de droits vers culture/import_*.txt (même format que les fichiers écrits à la main).

Usage : python3 tools/quiz-data/import_open.py <clone OpenQuizzDB> <clone quizbot-database>   (demande pyyaml)
  OpenQuizzDB      https://github.com/Zeuh/OpenQuizzDB          CC BY-SA 4.0
  QuizBot database https://github.com/calumah/quizbot-database  CC BY 4.0
Puis build_culture.py. Attention : relancer cet import écrase les corrections faites dans les fichiers import_*.txt ;
pour écarter une question pour de bon, ajouter un bout de son texte dans culture/ecarter.txt.

Chaque question va dans un seul jeu : au curseur si les quatre choix sont des nombres, en réponse libre si ce sont des
noms propres et que la question se suffit à elle-même (une sur deux), sinon en quatre choix.
"""
import collections
import glob
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

import yaml

DIR = Path(__file__).parent / "culture"
# Quiz retenus (numéro OpenQuizzDB) : ni actualité « people », ni téléréalité, ni sujets datés ou trop pointus
THEMES = {
    "sci": "71 97 123",
    "nat": "48 65 116 134 145 173 175 184 237",
    "geo": "14 22 24 54 61 66 68 82 91 104 105 109 115 121 130 133 174 246 251",
    "soc": "8 70 98 120 122 142 160 188 405",
    "arts": "69 86 139 140",
    "pop": "2 3 4 5 13 15 16 35 36 39 40 41 52 56 59 63 81 88 89 90 92 93 95 102 114 124 136 147 159 163 177 236 241 244 250 256",
    "sport": "23 60 144 150 153 185 191 212 383",
    "lang": "75 219 457 550 555",
    "vie": "1 9 11 17 19 28 44 80 96 132 157 180 181",
    "gen": "77 78 79 111 125 154 155 161 165 187 190 195 200 249 254 259 266",
}
QBOT = {"video-games": "pop", "geography": "geo", "internet": "sci", "memes": "pop", "literature": "arts", "music": "pop", "pop-culture": "pop", "movies": "pop", "general": "gen", "science": "sci", "history": "soc"}
# Ce qui change avec le temps, dépend des choix affichés, ou n'a rien à faire dans le jeu
DROP = re.compile(r"récemment|actuel|aujourd.hui|de nos jours|à ce jour|en ce moment|jusqu.ici|prochain|égérie|\bPDG\b|\bex[- ]|petite?[- ]amie?|compagn[eo]|sex|porno|\bnue?s?\b|seins|topless|ivre|cocaïne|drogue|viol\b|suicid"
                  r"|producteur(?:s)? (?:mondial|de)|plus (?:gros|grand) (?:producteur|exportateur)|par an\b|chaque année|phares jaunes|surnom (?:est )?donné|laquelle de ces (?:célébrités|stars|personnalités)|se dérouleront|se situeront|fin 201\d|le plus (?:visité|vendu|cher|riche|répandu|consommé)|la plus (?:visitée|vendue|chère|riche|répandue|consommée)"
                  r"|en moyenne|fortune|chiffre d.affaires|ministre de|sondage|ce drapeau|cette image|cette photo|ce logo|détient le record|détient-il|compte-t-il de titres|population de", re.I)
VAGUE = re.compile(r"(?:métier|label|verbe|climat|saveur|nationalité|couleur) |quel(?:le)? est (?:le métier|la couleur|le type)|quel (?:état|art|sport)|quelles régions|lequel|laquelle|lesquel|parmi|\bces\b|suivant|quel(?:le)? (?:type|genre|sorte|couleur|autre|animal|mot|terme|nom|prénom)|l.un des|l.une des|un des|une des|notamment|entre autres|\bautre\b|…|\.\.\.", re.I)
FIXES = (("Georges Lucas", "George Lucas"), ("Georges Clooney", "George Clooney"), ("Clémenceau", "Clemenceau"), ("Istambul", "Istanbul"), ("Père-la--victoire", "Père la Victoire"), ("Tom Sayer", "Tom Sawyer"), ("Issac Hayes", "Isaac Hayes"), ("Independance Day", "Independence Day"), ("Machu Pichu", "Machu Picchu"), ("What esle", "What else"), ("Auffray", "Aufray"), ("Que chanteur", "Quel chanteur"), ("Qui est le nom du", "Quel est le nom du"), ("Qu'est-ce Bob", "Qu'est-ce que Bob"), ("Gatsby Le", "Gatsby le"))
LV = {"débutant": 1, "confirmé": 2, "expert": 3}
# Sujets larges, où le niveau « confirmé » reste de la culture générale ; ailleurs, seulement « débutant ». « expert » n'est jamais repris.
CORE = set("22 23 39 60 61 69 70 71 72 79 82 86 97 98 111 115 118 120 122 123 128 130 140 144 151 154 155 160 161 165 174 187 190 200 219 249 251 254 259 266 91 109 133 156 173 145 49 199 183 265 89 124".split())


def h(s): return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)


def clean(s):
    # la source contient des caractères Windows-1252 bruts (« œ », apostrophes) : on les décode
    s = re.sub(r"[\x80-\x9f]", lambda m: m[0].encode("latin-1").decode("cp1252", "ignore"), str(s))
    for a, b in FIXES: s = s.replace(a, b)
    s = re.sub(r"<[^>]+>", "", s).replace("\\", "").replace("’", "'").replace("|", "/").replace(";", ",")
    s = re.sub(r"\s+", " ", s).strip().replace("...", "…")
    s = re.sub(r'"([^"]+)"', r"« \1 »", s)
    s = re.sub(r"(^|[\s(])'([^']+(?:'[^'\s][^']*)*)'(?=$|[\s.,!?):…])", r"\1« \2 »", s)
    for a, b in (("oeu", "œu"), ("Oeu", "Œu")): s = s.replace(a, b)
    return re.sub(r"\s*([?!])", r" \1", re.sub(r"«\s*", "« ", re.sub(r"\s*»", " »", s)))


def walk(x, lv=None):
    if isinstance(x, dict):
        if "question" in x: yield lv, x; return
        for k, v in x.items(): yield from walk(v, LV.get(k.lower().strip(), lv))
    elif isinstance(x, list):
        for v in x: yield from walk(v, lv)


def openquizzdb(root):
    for cat, ids in THEMES.items():
        for i in ids.split():
            f = Path(root) / "data" / f"openquizzdb_{i}"
            s = f.with_suffix(".json").read_text(encoding="utf-8-sig", errors="replace")
            s = re.sub(r'("difficulté":\s*)([\d.,]+)\s*/\s*5', r'\1"\2"', s)  # « 4 / 5 » sans guillemets : JSON invalide
            try:
                q = json.loads(s, strict=False)["quizz"]
                yield from ((cat, l or 2, x["question"], x["réponse"], x["propositions"]) for l, x in walk(q.get("fr", q) if isinstance(q, dict) else q) if (l or 2) <= (2 if i in CORE else 1))
            except (json.JSONDecodeError, KeyError):  # quelques JSON abîmés : on lit la version texte
                t = f.with_suffix(".txt").read_text(encoding="utf-8-sig", errors="replace").replace("\r", "")
                for m in re.finditer(r"\[(\w+)\]\nQuestion\s*: (.*)\n((?:[A-D] > .*\n)+)", t):
                    ps = [p[4:].strip() for p in m[3].strip().split("\n")]
                    ok = [p.rstrip("* ") for p in ps if p.endswith("*")]
                    if ok and LV.get(m[1].lower(), 2) <= (2 if i in CORE else 1): yield cat, LV.get(m[1].lower(), 2), m[2], ok[0], [p.rstrip("* ") for p in ps]


def quizbot(root):
    for f in sorted(glob.glob(f"{root}/quizzes/fr/*/*.yaml")):
        d = yaml.safe_load(open(f, encoding="utf-8"))
        for q in d["questions"]:
            if d["theme"] not in QBOT or not isinstance(q["answer"], int) or isinstance(q["answer"], bool) or {"image", "media", "flag"} & q.keys(): continue
            yield QBOT[d["theme"]], 1 if q.get("difficulty", d.get("difficulty")) == "easy" else 2, q["question"], q["choices"][q["answer"]], q["choices"]


def words(s):
    s = unicodedata.normalize("NFD", s.lower().replace("œ", "oe")); s = re.sub(r"[̀-ͯ]", "", s)
    return {w for w in re.findall(r"[a-z0-9]+", s) if len(w) > 3 or w.isdigit()}


def key(s): return " ".join(re.findall(r"[a-z0-9]+", re.sub(r"[̀-ͯ]", "", unicodedata.normalize("NFD", re.sub(r"^(l'|les? |la |une? |des |du )", "", s.lower().replace("’", "'")).replace("œ", "oe")))))


NUM = re.compile(r"^(?:environ |près de )?(\d{1,3}(?:[   .]\d{3})+|\d+)(?: (?!%)(\D[^\d]{0,22}))?$", re.I)
SMALL = {"de", "du", "des", "la", "le", "les", "van", "von", "et", "d", "l", "of", "the", "and", "di", "da", "del", "à", "sur", "en"}


def estim(q, a, opts):
    """Question au curseur : (valeur, min, max, pas, unité), ou None."""
    ms = [NUM.match(o) for o in opts]
    if not all(ms) or not re.search(r"quelle année|combien|quel(?:le)? (?:âge|taille|hauteur|longueur|altitude|profondeur|distance|vitesse|température|poids|superficie|largeur|durée)", q, re.I): return None
    units = {(m[2] or "").strip() for m in ms}
    if len(units) != 1 and len({u.rstrip("s") for u in units}) != 1: return None
    v, u, r = int(re.sub(r"\D", "", NUM.match(a)[1])), (NUM.match(a)[2] or "").strip(), h(q) % 1000 / 1000
    r = .2 + r * .22 if r < .5 else .58 + (r - .5) * .44  # place de la réponse sur le curseur : jamais vers le milieu
    if re.search(r"quelle année", q, re.I):
        if not 500 < v < 2026: return None
        w = 70 if v >= 1900 else 160 if v >= 1700 else 400
        if v + w * (1 - r) > 2026: r = .8 if v + w * .2 <= 2026 else .9
        lo = round(v - w * r); return (v, lo, lo + w, 1, "") if lo + w <= 2045 else None
    if v < 8 or re.search(r"quel siècle", q): return None
    st = 10 ** max(0, len(str(v)) - 3)
    if v % st: st = 1 if v < 30000 else 10 ** next(k for k in range(9) if v % 10 ** (k + 1))
    return v, 0, max(int(v / r) // st * st, v + st), st, u


def proper(s):
    w = [x for x in re.split(r"[\s'\-]+", s) if x]
    return 0 < len(w) <= 4 and not re.search(r"[\d«&/,()%]", s) and w[-1][0].isupper() and all(x[0].isupper() or x.lower() in SMALL for x in w) and not s.startswith(("Un ", "Une ", "Des ", "Du ", "De ", "En ", "Au ", "À ", "Dans ", "Pour "))


def libre(q, a, opts):
    """Réponse libre : écritures acceptées et réponses refusées, ou None."""
    if not re.match(r"(Qui |Quel |Quelle |Dans quel|De quel|À quel|À qui |Comment s'appel|Comment se nomm)", q) or not q.endswith("?") or VAGUE.search(q) or len(q) < 35: return None
    if not all(proper(o) for o in opts) or len(a) < 4: return None
    # « Nom commun seul avec majuscule » (Judo, Couleur…) : trop de réponses possibles, sauf lieux et personnes annoncés par la question
    two = sum(len(o.split()) >= 2 for o in opts) >= 3
    if not two and not re.search(r"\bqui\b|ville|pays|capitale|île|fleuve|région|continent|personnage|héros|héroïne|dieu|déesse|groupe|peintre|auteur|écrivain|chanteu|acteur|actrice|marque|planète|compositeur|empereur|roi|philosophe|jeu|film|série|joueur|club|équipe", q, re.I): return None
    short = lambda s: " ".join(s.split()[1:]) if two and len(s.split()) in (2, 3) and s.split()[0].lower() not in SMALL else None
    ok, no = [a] + [x for x in [short(a)] if x and len(x) > 3], []
    person = re.search(r"\bqui\b|quel(?:le)? (?:\S+ )?(?:peintre|aut|écri|chant|act|comédien|réalis|compos|empereur|roi|reine|philos|joueu|savant|scient|mathé|physic|explor|sculpt|poète|roman|homme|femme|prés|pilote|coureu|boxeu|tennis|footb|cycl|nageu|entra|général|navig|invent|archi|cinéaste|rapp|musicien|guitar|batteu)", q, re.I)
    if not person: ok = ok[:1]
    for o in opts:
        if o != a:
            no.append(o)
            if person and short(o) and short(o) not in ok: no.append(short(o))
    return ok, no


def main(oq, qb):
    skip = [l.strip() for l in (DIR / "ecarter.txt").read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
    by_answer = collections.defaultdict(list)  # réponse → mots des questions déjà retenues, pour ne pas poser deux fois la même chose
    for f in ("qcm", "libre", "estim"):
        for l in (DIR / f"{f}.txt").read_text(encoding="utf-8").splitlines():
            if l and not l.startswith("#"): r = l.split("|"); by_answer[key(r[3].split(";")[0])].append(words(r[2]))
    out, why = collections.defaultdict(list), collections.Counter()
    for src in (quizbot(qb), openquizzdb(oq)):
        for cat, lv, q, a, opts in src:
            q, a, opts = clean(q), clean(a), [clean(o) for o in opts]
            q = q[0].upper() + q[1:] if q else q
            if len(opts) != 4 or len({key(o) for o in opts}) != 4 or a not in opts or "�" in q + a or not all(key(o) for o in opts): why["format"] += 1; continue
            if len(q) > 130 or max(map(len, opts)) > 44 or len(q) < 12: why["trop long"] += 1; continue
            if DROP.search(q) or any(s in q for s in skip): why["écartée"] += 1; continue
            w = words(q)
            if any(len(w & x) >= .5 * min(len(w), len(x)) for x in by_answer[key(a)] if w and x): why["doublon"] += 1; continue
            by_answer[key(a)].append(w)
            e = estim(q, a, opts)
            t = None if e else libre(q, a, opts)
            if e: out["estim"].append([cat, lv, q, *e])
            elif t and h(q) % 2: out["libre"].append([cat, lv, q, ";".join(t[0] + ["!" + n for n in t[1]])])
            else: out["qcm"].append([cat, lv, q, a, *[o for o in opts if o != a]])
    fixed = dict(l.split(" => ", 1) for l in (DIR / "corrections.txt").read_text(encoding="utf-8").splitlines() if " => " in l and not l.startswith("#"))
    for k, v in out.items():
        v[:] = [fixed.pop(r[2]).split("|") if r[2] in fixed else r for r in v]
        (DIR / f"import_{k}.txt").write_text("# Importé par import_open.py : OpenQuizzDB (openquizzdb.org, CC BY-SA 4.0) et QuizBot database (CC BY 4.0), questions modifiées. Même format que " + k + ".txt\n"
                                            + "\n".join("|".join(map(str, r)) for r in v) + "\n", encoding="utf-8")
        print(k, len(v), dict(collections.Counter(r[0] for r in v)), "niveau 1 :", sum(str(r[1]) == "1" for r in v))
    print(dict(why))
    if fixed: print("Corrections sans question correspondante :", *fixed, sep="\n  ")


main(*sys.argv[1:3])
