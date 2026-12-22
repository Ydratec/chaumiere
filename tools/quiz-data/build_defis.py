"""Nouveaux jeux de culture générale (Associer, L'intrus, Tri éclair, Classement, Rafale) :
lit culture/familles.txt, paires.txt, rangs.txt, rafales.txt et countries.json, contrôle tout, écrit public/quiz/defis.json.

Usage : python3 tools/quiz-data/build_defis.py   (s'arrête à la première erreur)
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).parent
PUB = HERE.parent.parent / "public/quiz"
CATS = {"sci", "nat", "geo", "soc", "arts", "pop", "sport", "lang", "vie", "gen"}


def rows(name, width):
    for n, l in enumerate((HERE / "culture" / f"{name}.txt").read_text(encoding="utf-8").splitlines(), 1):
        if not l.strip() or l.startswith("#"): continue
        r = [re.sub(r"« | (?=[»?!:;%])", lambda m: m[0].replace(" ", " "), x.strip().replace("'", "’")) for x in l.split("|")]
        assert len(r) == width, f"{name}.txt, ligne {n} : {len(r)} colonnes au lieu de {width}"
        yield f"{name}.txt, ligne {n}", r


def ok(w, c, l): assert c in CATS and l in "12", f"{w} : thème ou niveau inconnu"; return c, int(l)
def uniq(w, xs): assert len(set(map(str.lower, xs))) == len(xs), f"{w} : doublon {[x for x in xs if xs.count(x) > 1]}"; return xs


fam, pairs, ranks, bursts = {}, [], [], []
for w, (f, c, l, n, one, xs) in rows("familles", 6):
    c, l = ok(w, c, l); xs = uniq(w, [x.strip() for x in xs.split(";")])
    assert len(xs) >= 5, f"{w} : trop peu de membres"
    F = fam.setdefault(f, {"f": f.rstrip("! "), "tri": 1 if f.endswith("!") else 0, "g": []})
    for g in F["g"]: assert not set(map(str.lower, xs)) & set(map(str.lower, g["x"])), f"{w} : membre déjà dans « {g['n']} »"
    F["g"].append({"c": c, "l": l, "n": n, "o": one, "x": xs})
for f, F in fam.items(): assert len(F["g"]) >= 2 and (not F["tri"] or len(F["g"]) == 2), f"famille {f} : groupes"
for w, (c, l, q, xs) in rows("paires", 4):
    c, l = ok(w, c, l); ps = [tuple(y.strip() for y in x.split("=")) for x in xs.split(";")]
    assert all(len(p) == 2 for p in ps), f"{w} : paire mal écrite {[p for p in ps if len(p) != 2]}"
    uniq(w, [a for a, _ in ps]); assert len({b for _, b in ps}) >= 8, f"{w} : trop peu de paires"
    pairs.append({"c": c, "l": l, "q": q, "p": ps})
gap = lambda s: {"r": float(s[:-1])} if s.endswith("x") else {"d": float(s)}
for w, (c, l, q, u, g1, g2, xs) in rows("rangs", 7):
    c, l = ok(w, c, l); ps = [x.strip().rsplit("=", 1) for x in xs.split(";")]
    uniq(w, [a for a, _ in ps])
    ranks.append({"c": c, "l": l, "q": q, "u": u, "g": [gap(g1), gap(g2)], "i": [[a, float(v) if "." in v else int(v)] for a, v in ps], "y": int(all("." not in v and 1200 < int(v) < 2100 for _, v in ps) and not u)})
for w, (c, l, q, xs) in rows("rafales", 4):
    c, l = ok(w, c, l); it = [x.strip().lstrip("+").split("=") for x in xs.split(";")]
    bursts.append({"c": c, "l": l, "q": q, "i": it, "x": [i for i, x in enumerate(xs.split(";")) if x.strip().startswith("+")]})

# Rafales de géographie tirées des données de pays
C = [c for c in json.loads((PUB / "countries.json").read_text(encoding="utf-8")) if c.get("s") and c.get("cap")]
ALSO = {"CD": ["République démocratique du Congo", "Congo-Kinshasa", "RDC"], "CG": ["Congo", "Congo-Brazzaville"], "MM": ["Myanmar"], "CZ": ["République tchèque"], "SZ": ["Swaziland"], "CI": ["Côte d’Ivoire"], "CF": ["République centrafricaine"],
        "GB": ["Angleterre", "Grande-Bretagne"], "US": ["États-Unis d’Amérique", "USA"], "AE": ["Émirats"], "NL": ["Hollande"], "MK": ["Macédoine"], "TL": ["Timor-Leste"], "BA": ["Bosnie"], "BY": ["Bélarus"], "VA": ["Cité du Vatican"], "SV": ["Salvador", "El Salvador"],
        "TT": ["Trinidad"], "PG": ["Papouasie"], "CV": ["Cabo Verde"], "ZA": ["Afrique du Sud"], "KG": ["Kirghizie"], "VN": ["Vietnam"], "DO": ["République dominicaine"], "KN": ["Saint-Christophe-et-Niévès", "Saint-Kitts-et-Nevis"]}
CAPALSO = {"Pékin": ["Beijing"], "Kiev": ["Kyiv"], "Astana": ["Noursoultan"], "Sri Jayawardenapura Kotte": ["Colombo", "Kotte"], "Ciudad de la Paz": ["Malabo"], "Taipei": ["Taipeh"], "Porto-Novo": ["Porto Novo"], "Dacca": ["Dhaka"], "La Valette": ["Valletta"]}
name = lambda c: [c["n"]] + [a for a in ALSO.get(c["id"], []) if a != c["n"]]
EDGE = {"RU", "TR", "CY", "GE", "AM", "AZ", "KZ"}  # à cheval sur deux continents : toujours acceptés, jamais réclamés
EU = set("DE AT BE BG CY HR DK ES EE FI FR GR HU IE IT LV LT LU MT NL PL PT CZ RO SK SI SE".split())
by = {c["id"]: c for c in C}


def add(q, l, ids, extra=(), f=name, also=()):
    ids = [i for i in ids if i in by]; assert len(ids) >= 5, q
    it = [f(by[i]) for i in ids + [e for e in extra if e in by and e not in ids]] + [[a] for a in also]
    bursts.append({"c": "geo", "l": l, "q": q.replace("'", "’"), "i": it, "x": list(range(len(ids), len(it)))})


cont = lambda *k: [c["id"] for c in C if c["k"] in k and c["id"] not in EDGE]
AF = cont("Africa") + ["MU", "SC"]
add("Des pays d'Afrique", 1, AF)
add("Des pays d'Europe", 1, cont("Europe"), EDGE)
add("Des pays d'Asie", 1, cont("Asia"), EDGE | {"EG"}, also=("Israël", "Palestine"))
add("Des pays d'Amérique", 1, cont("North America", "South America"))
add("Les pays d'Amérique du Sud", 1, cont("South America"))
add("Les pays de l'Union européenne", 1, sorted(EU)); assert len(EU & by.keys()) == 27
cap = lambda c: [c["cap"]] + CAPALSO.get(c["cap"], [])
add("Des capitales d'Europe", 1, cont("Europe"), EDGE, cap)
add("Des capitales d'Asie", 2, cont("Asia"), EDGE | {"EG"}, cap, ("Jérusalem", "Ramallah"))
add("Des capitales d'Afrique", 2, AF, (), cap)
for i, q, l in (("FR", "Les voisins de la France métropolitaine", 1), ("DE", "Les voisins de l'Allemagne", 1), ("CN", "Les voisins de la Chine", 2), ("BR", "Les voisins du Brésil", 2), ("RU", "Les voisins de la Russie", 2), ("AT", "Les voisins de l'Autriche", 2)):
    nb = [x for x in by[i]["nb"] if x in by and not (i == "FR" and x in ("BR", "SR"))]
    add(q, l, nb, ())

out = {"fam": list(fam.values()), "pairs": pairs, "ranks": ranks, "bursts": bursts}
for b in bursts: b["n"] = len(b["i"]) - len(b["x"]); assert b["n"] >= 5, b["q"]
(PUB / "defis.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("familles", len(fam), "groupes", sum(len(f["g"]) for f in fam.values()), "membres", sum(len(g["x"]) for f in fam.values() for g in f["g"]))
print("paires", len(pairs), sum(len(p["p"]) for p in pairs), "| classements", len(ranks), sum(len(r["i"]) for r in ranks), "| rafales", len(bursts))
