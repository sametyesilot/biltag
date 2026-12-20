#!/usr/bin/env python3
"""Seviyeli kelime listesi üretir: content/vocabulary/<alanId>.json

  python3 scripts/content/vocabulary/build.py <ham_klasör> [--review]

Seviye CEFR-J'den (C1-C2: Octanove), örnek cümle ve Türkçesi Tatoeba'dan, dinleme bağlantısı VOA Let's Learn English'ten gelir.
Ham veriler depoya girmez; <ham_klasör> içinde beklenenler:
  cefrj/cefrj-vocabulary-profile-1.5.csv        github.com/openlanguageprofiles/olp-en-cefrj
  cefrj/octanove-vocabulary-profile-c1c2-1.0.csv aynı depo; yalnızca C1-C2, CEFR-J'de olmayan kelimeler
  tatoeba/{eng,tur}_sentences_detailed.tsv.bz2, eng-tur_links.tsv.bz2   downloads.tatoeba.org/exports/per_language
  voa/lessons.json                              [{url, title, text}]  learningenglish.voanews.com ders sayfaları
candidates.txt hangi kelimelerin adayı olduğunu, overrides.json elle seçilen cümle numaralarını tutar."""
import bz2, collections, csv, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
RAW, REVIEW = Path(sys.argv[1]), "--review" in sys.argv
LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]
PER_LEVEL = {"C1": 5, "C2": 5}
VOA = "https://learningenglish.voanews.com"

IRREGULAR = {
    "wake": "woke woken", "sleep": "slept", "oversleep": "overslept", "read": "", "write": "wrote written", "find": "found", "lend": "lent",
    "drink": "drank drunk", "sit": "sat", "meet": "met", "eat": "ate eaten", "pay": "paid", "choose": "chose chosen", "split": "", "buy": "bought",
    "sell": "sold", "spend": "spent", "run": "ran", "swim": "swam swum", "win": "won", "lose": "lost", "hurt": "", "bleed": "bled", "learn": "learnt",
    "burn": "burnt", "spell": "spelt", "spill": "spilt", "foot": "feet", "tooth": "teeth", "knife": "knives", "potato": "potatoes", "tomato": "tomatoes",
}
# Öğrenci içeriğinde istemediğimiz konular
BLOCK = re.compile(r"\b(kill|die|dead|death|murder|sex|naked|gun|drunk|beer|wine|whisky|vodka|alcohol|cigar\w*|smok\w*|hell|damn|stupid|idiot|fat|ugly|god|"
                   r"church|muslim|jew\w*|christian|war|bomb|rape|suicide|drugs|prison|blood pressure|hate|shut up|ass|bitch|crap|devil|corpse|grave|hitler|nazi|"
                   r"terror\w*|virgin|pregnan\w*|abortion|breasts?|toilet|pee|steal|stole|stolen|rob\w*|knife|strangle\w*|beat)s?\b", re.I)
# VOA'da yalnızca başka anlamda/türde geçen kelimeler: bağlantı verilmez
NO_VOA = set("ball exercise warm water shop light train right knowledge access recommendation evaluate choose pay learn mistake fail fit scar welcome training skin asleep".split())
TOKEN = re.compile(r"[a-z]+(?:'[a-z]+)?", re.I)


def forms(word):
    """Kelimenin cümlede geçebileceği çekimler."""
    if " " in word:
        return {word, word + "s"}
    out = {word, word + "s", word + "es", word + "ed", word + "ing", *IRREGULAR.get(word, "").split()}
    if word.endswith("e"):
        out |= {word + "d", word[:-1] + "ing"}
    if re.search(r"[^aeiou]y$", word):
        out |= {word[:-1] + "ies", word[:-1] + "ied"}
    if re.search(r"[^aeiou][aeiou][^aeiouwxy]$", word):
        out |= {word + word[-1] + "ed", word + word[-1] + "ing"}
    return out


def tr_lower(s):
    return s.replace("I", "ı").replace("İ", "i").lower()


def load_levels():
    level, anyform = {}, {}
    with open(RAW / "cefrj/cefrj-vocabulary-profile-1.5.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            for w in r["headword"].lower().split("/"):
                k = (w.strip(), r["pos"])
                level[k] = min(level.get(k, "Z"), r["CEFR"])
                for form in forms(w.strip()):
                    anyform[form] = min(anyform.get(form, "Z"), r["CEFR"])
    known = {word for word, _ in level}
    with open(RAW / "cefrj/octanove-vocabulary-profile-c1c2-1.0.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            for w in (x.strip() for x in r["headword"].lower().split("/")):
                if w not in known:
                    k = (w, r["pos"])
                    level[k] = min(level.get(k, "Z"), r["CEFR"])
    return level, anyform


def load_candidates():
    areas, cur = collections.OrderedDict(), None
    for line in (HERE / "candidates.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("["):
            cur = areas.setdefault(line.strip("[]"), [])
        elif line and not line.startswith("#"):
            en, pos, tr, stems = line.split("|")
            cur.append({"en": en, "pos": pos, "tr": tr, "stems": stems.split("/")})
    return areas


def rows(name):
    with bz2.open(RAW / "tatoeba" / name, "rt", encoding="utf-8") as f:
        for line in f:
            yield line.rstrip("\n").split("\t")


def load_tatoeba(wanted):
    """Adaylardan birini içeren kısa İngilizce cümleler + Türkçe karşılıkları."""
    links = collections.defaultdict(list)
    for a, b in rows("eng-tur_links.tsv.bz2"):
        links[a].append(b)
    eng = {}
    for sid, _, text, user, *_ in rows("eng_sentences_detailed.tsv.bz2"):
        if sid in links and user != "\\N" and 3 <= len(text.split()) <= 12 and not BLOCK.search(text):
            low = text.lower()
            if wanted.intersection(TOKEN.findall(low)) or any(" " in w and w in low for w in wanted):
                eng[sid] = (text, user)
    need = {t for s in eng for t in links[s]}
    tur = {sid: (text, user) for sid, _, text, user, *_ in rows("tur_sentences_detailed.tsv.bz2") if sid in need and user != "\\N"}
    return [(s, *eng[s], t, *tur[t]) for s in eng for t in links[s] if t in tur]


def load_voa():
    lines, seen = [], set()
    for o in json.loads((RAW / "voa/lessons.json").read_text()):
        if "Lesson Plans" in o["title"]:
            continue
        for m in re.finditer(r"^\s*([A-Z][\w.&' ]{1,24}):\s+(.+?)\s*$", o["text"], re.M):
            text = re.sub(r"\s*\([^)]*\)\s*", " ", m[2]).replace("’", "'").strip()
            if (text, o["url"]) not in seen:
                seen.add((text, o["url"])); lines.append((m[1], text, o["title"], VOA + o["url"]))
    return lines


DETERMINER = set("a an the my your his her our their this that these those some any no two three more much many each every of in with".split())
SUBJECT = set("i you he she it we they to don't didn't can't can could will would should must let's please not doesn't won't i'll you'll we'll is are was were am i'm".split())


def score(text, en, pos, level, area_words, anyform):
    """Yüksek puan = kısa, seviyeye uygun, kelime doğru türde, mekânla ilgili."""
    tokens = TOKEN.findall(text.lower()); limit = max(level, "A2"); s = 0
    s -= sum(anyform.get(t, "A1") > limit for t in tokens if t not in forms(en)) * 3
    s -= abs(len(tokens) - {"A1": 5, "A2": 6, "B1": 7}.get(level, 8)) * .6
    s += min(2, len(area_words.intersection(tokens) - forms(en))) * 1.5
    s -= 1.2 * len(re.findall(r"\b(Tom|Mary|Boston|John|Layla|Sami|Ziri|Yanni|Jane|Bob)\b", text))
    at = next((i for i, t in enumerate(tokens) if t in forms(en)), None)
    if at is not None:
        prev = tokens[at - 1] if at else ""
        s += 2 if pos == "noun" and prev in DETERMINER else 2 if pos == "verb" and (prev in SUBJECT or at == 0) else 0
        s -= 3 if pos == "noun" and prev in SUBJECT - {"is", "are"} else 3 if pos == "verb" and prev in DETERMINER - {"in"} else 0
    return s + (0 if text[-1] in ".?!" else -2)


def main():
    levels, anyform = load_levels(); areas = load_candidates()
    overrides = json.loads((HERE / "overrides.json").read_text()) if (HERE / "overrides.json").exists() else {}
    wanted = {f for c in areas.values() for w in c for f in forms(w["en"])}
    pairs, voa = load_tatoeba(wanted), load_voa()
    index = collections.defaultdict(list)
    for p in pairs:
        for t in set(TOKEN.findall(p[1].lower())):
            index[t].append(p)

    used, report, done = set(), [], collections.defaultdict(list)
    # Temel listesi bu betikle üretilmemiş alanda (car) eldeki A1-B2 kelimeleri korunur.
    for area in {section.rstrip(" +") for section in areas} - set(areas):
        done[area] = [w for w in json.loads((ROOT / f"content/vocabulary/{area}.json").read_text())["words"] if w["level"][0] != "C"]
    sentences = {str(v[0]) for v in overrides.values() if v != "skip"}
    for section, cands in areas.items():
        area = section.rstrip(" +")
        existing = {v["en"].lower() for v in json.loads((ROOT / f"content/areas/{area}.json").read_text())["vocabulary"]}
        area_words = {f for c in cands for f in forms(c["en"])}; picked = collections.defaultdict(list)
        for c in cands:
            key = (c["en"].lower(), c["pos"]); level = levels.get(key)
            if level not in LEVELS or (level[0] == "C") != section.endswith("++") or key[0] in existing or key[0] in used or overrides.get(f"{area}/{c['en']}") == "skip":
                report.append(f"  ELENDİ {area}/{c['en']} ({'CEFR-J yok' if level is None else 'tekrar/atla'})"); continue
            if len(picked[level]) >= PER_LEVEL.get(level, 10):
                continue
            if " " in c["en"]:
                pool = [p for p in pairs if re.search(rf"\b{re.escape(c['en'])}s?\b", p[1].lower())]
            else:
                pool = [p for f in forms(c["en"]) for p in index.get(f, [])]
            stem = re.compile(r"(?<!\w)(" + "|".join(map(re.escape, c["stems"])) + ")")
            pool = [p for p in pool if stem.search(tr_lower(p[4]))]
            pool.sort(key=lambda p: (-score(p[1], c["en"], c["pos"], level, area_words, anyform), int(p[0]), int(p[3])))
            want = overrides.get(f"{area}/{c['en']}")
            if want:
                pool = [p for p in pool if [p[0], p[3]] == [str(x) for x in want]] or sys.exit(f"override bulunamadı: {area}/{c['en']}")
            else:
                pool = [p for p in pool if p[0] not in sentences]
            if not pool:
                report.append(f"  CÜMLE YOK {area}/{c['en']}"); continue
            if REVIEW:
                picked[level].append(0); used.add(key[0])
                print(f"{area}/{c['en']} [{level} {c['pos']}] {c['tr']}")
                for p in {q[1]: q for q in reversed(pool[:40])}.values():
                    print(f"    {p[0]},{p[3]}  {p[1]}  =  {p[4]}")
                continue
            p = pool[0]; used.add(key[0]); sentences.add(p[0])
            entry = {"en": c["en"], "pos": c["pos"], "level": level, "tr": c["tr"], "example": p[1], "exampleTr": p[4],
                     "tatoeba": {"en": int(p[0]), "enBy": p[2], "tr": int(p[3]), "trBy": p[5]}}
            lines = [v for v in voa if c["en"] not in NO_VOA and v[1].endswith((".", "?", "!")) and 3 <= len(v[1].split()) <= 14 and re.search(rf"\b({'|'.join(map(re.escape, forms(c['en'])))})\b", v[1].lower())]
            if lines:
                v = min(lines, key=lambda v: (-score(v[1], c["en"], c["pos"], level, area_words, anyform), v[3]))
                entry["voa"] = {"line": v[1], "lesson": v[2], "url": v[3]}
            picked[level].append(entry)
        report.append(f"{section}: " + " ".join(f"{lv}={len(picked[lv])}" for lv in LEVELS if picked[lv]))
        if not REVIEW:
            done[area] += [e for lv in LEVELS for e in picked[lv]]
            words = sorted(done[area], key=lambda e: LEVELS.index(e["level"]))
            out = ROOT / f"content/vocabulary/{area}.json"; out.parent.mkdir(exist_ok=True)
            out.write_text(json.dumps({"areaId": area, "words": words}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("\n".join(report), file=sys.stderr)


main()
