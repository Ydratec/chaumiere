"""Culture générale : lit les questions de culture/*.txt et écrit public/quiz/culture.json.

Ajoute des questions tirées des autres données du jeu : énigmes de pays (countries.json), dates à estimer (history.json).

Usage : python3 tools/quiz-data/build_culture.py   (contrôle aussi les questions ; s'arrête à la première erreur)
Les questions se corrigent dans les fichiers texte, jamais dans le JSON.
"""
import collections
import difflib
import hashlib
import json
import re
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public/quiz/culture.json"
CATS = {"sci", "nat", "geo", "soc", "arts", "pop", "sport", "lang", "vie", "gen"}
PUB = OUT.parent


def rows(name, width):
    seen = set()
    files = [f for f in (HERE / "culture" / f"{name}.txt", HERE / "culture" / f"import_{name}.txt") if f.exists()]
    for f, n, line in ((f, n, l) for f in files for n, l in enumerate(f.read_text(encoding="utf-8").splitlines(), 1)):
        if not line.strip() or line.startswith("#"):
            continue
        # typographie : apostrophes courbes, espaces insécables (jamais un « ? » ou un « » » seul en début de ligne)
        r = [re.sub(r"« | (?=[»?!:;%])", lambda m: m[0].replace(" ", "\u00a0"), x.strip().replace("'", "’")) for x in line.split("|")]
        where = f"{f.name}, ligne {n}"
        assert len(r) == width, f"{where} : {len(r)} colonnes au lieu de {width}"
        assert r[0] in CATS and r[1] in "12", f"{where} : thème ou niveau inconnu"
        key = tuple(r[2:4]) if name == "qcm" else r[2]
        assert key not in seen, f"{where} : question en double"
        seen.add(key)
        yield where, r[0], int(r[1]), r[2:]


def answers(s):
    parts = [x.strip() for x in s.split(";")]
    return [p for p in parts if not p.startswith("!")], [p[1:] for p in parts if p.startswith("!")]


out = {"qcm": [], "libre": [], "estim": [], "quisuis": []}
for w, c, l, (q, *opts) in rows("qcm", 7):
    assert len({o.lower() for o in opts}) == 4, f"{w} : choix en double"
    out["qcm"].append({"c": c, "l": l, "q": q, "a": opts[0], "w": opts[1:]})
for w, c, l, (q, a) in rows("libre", 4):
    ok, no = answers(a)
    out["libre"].append({"c": c, "l": l, "q": q, "a": ok, **({"no": no} if no else {})})
for w, c, l, (q, v, lo, hi, step, u) in rows("estim", 8):
    v, lo, hi, step = map(int, (v, lo, hi, step))
    assert lo < v < hi and (v - lo) % step == 0 and (hi - lo) % step == 0, f"{w} : valeur hors du curseur"
    # le curseur part du milieu : la réponse ne doit pas s'y trouver, sinon ne rien toucher rapporterait des points
    assert abs(v - (lo + hi) / 2) / (hi - lo) > .06, f"{w} : réponse trop proche du milieu du curseur"
    out["estim"].append({"c": c, "l": l, "q": q, "v": v, "lo": lo, "hi": hi, "st": step, "u": u})
for w, c, l, (a, *clues) in rows("quisuis", 8):
    ok, no = answers(a)
    out["quisuis"].append({"c": c, "l": l, "a": ok, "k": clues, **({"no": no} if no else {})})


def slider(key, v, hi_cap=None, year=False):
    """Bornes du curseur : la réponse tombe entre 20 et 42 %, ou entre 58 et 80 %."""
    r = int(hashlib.md5(key.encode()).hexdigest()[:6], 16) % 1000 / 1000
    r = .2 + r * .44 if r < .5 else .58 + (r - .5) * .44
    if year:
        w = 70 if v >= 1900 else 160 if v >= 1700 else 400
        if v + w * (1 - r) > 2026: r = .8
        return round(v - w * r), round(v - w * r) + w
    return 0, round(v / r)


known = {x["v"] for x in out["estim"] if x["c"] == "soc"}
for e in json.loads((PUB / "history.json").read_text(encoding="utf-8")):
    if e["y"] < 500 or e["ap"] or e["y"] in known or e["n"] == "Ordonnance de Villers-Cotterêts": continue  # déjà posée dans estim.txt
    lo, hi = slider(e["n"], e["y"], year=True)
    out["estim"].append({"c": "soc", "l": e["l"], "q": f"{e['n'].replace(chr(39), '’')} : en quelle année\u00a0?", "v": e["y"], "lo": lo, "hi": hi, "st": 1, "u": ""})

EASY = set(re.search(r"const EASY = '([^']+)'", (PUB / "index.html").read_text(encoding="utf-8"))[1].split())
COUNTRIES = json.loads((PUB / "countries.json").read_text(encoding="utf-8"))
NAME = {c["id"]: c["n"] for c in COUNTRIES}
SPOKEN = collections.Counter(l for c in COUNTRIES if c.get("s") for l in c.get("lang", []))
num = lambda v: f"{v:,}".replace(",", "\u202f")
for c in COUNTRIES:
    if not (c.get("s") and c.get("cur") and c.get("cap") and c.get("pop")): continue
    easy = 1 if c["id"] in EASY else 2
    if c["pop"] < 300_000: continue
    pop = round(c["pop"] / 1e6)
    if easy == 1 and pop >= 8:
        lo, hi = slider(c["n"], pop)
        out["estim"].append({"c": "geo", "l": 1, "q": f"{c['n']} : combien de millions d’habitants en 2019\u00a0?", "v": pop, "lo": lo, "hi": hi, "st": 1, "u": "millions"})
    nb = [NAME[i] for i in c.get("nb", []) if i in NAME]
    lang = "On parle chez moi : " + ", ".join(c["lang"]).lower() + "."
    border = f"J’ai {len(nb)} voisins par la terre, dont {nb[len(nb) // 2]} et {nb[0]}." if len(nb) > 2 else f"Par la terre, je touche seulement : {' et '.join(nb)}." if nb else "Je n’ai aucune frontière terrestre."
    size = f"Je couvre environ {num(round(c['a'], -3) if c['a'] > 20000 else round(c['a'], -2))} km²."
    people = f"J’avais environ {pop} millions d’habitants en 2019." if pop >= 2 else f"J’avais environ {num(round(c['pop'], -4))} habitants en 2019."
    rare = min(SPOKEN[l] for l in c["lang"]) == 1  # langue parlée nulle part ailleurs : elle donne presque la réponse
    near = [n for n in NAME.values() if n != c["n"] and difflib.SequenceMatcher(None, n, c["n"]).ratio() > .75]  # Irlande / Islande : pas une faute de frappe
    # « dinar algérien », « peso cubain » : la monnaie ne doit pas donner le nom du pays
    coin = c["cur"] if c["cur"] in ("Franc CFA", "Dollar américain", "Livre sterling", "Mark convertible") else "ZiG" if "ZiG" in c["cur"] else c["cur"].split()[0]
    cash = f"Ma monnaie : {coin if coin == 'ZiG' else coin[0].lower() + coin[1:]}."
    out["quisuis"].append({"c": "geo", "l": easy, "a": [c["n"]], **({"no": near} if near else {}), "k": [size + " " + people, border, cash, lang, f"Ma capitale est {c['cap']}."] if rare else [size + " " + people, lang, border, cash, f"Ma capitale est {c['cap']}."]})

OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
for k, v in out.items():
    print(k, len(v), {c: [sum(x["c"] == c and x["l"] == l for x in v) for l in (1, 2)] for c in sorted(CATS)})
