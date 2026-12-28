"""Step 3: combine all sources into one table, remove personal details, drop duplicates, and pre-filter.

Run:  python engine/03_clean.py
Input:  data/raw/appstore/*.jsonl, data/raw/youtube/comments.jsonl, data/raw/manual/*.csv
Output: data/clean/corpus.csv

Pre-filter (free, no AI) decides what is worth sending to the AI:
  always         - reviews of split-expense apps (all sent to the AI)
  keyword_match  - other posts that mention splitting, owing, settling, flatmates, trips...
  dropped        - no keyword; a fixed 5% sample (recall_check = 1) still goes to the AI to measure what the filter misses
  too_short      - fewer than 4 words
  not_india      - comment on a video from outside India (channel country, or listed in config/sources.json), or a
                   review or post that names a foreign payment service or currency; never sent to the AI. A post does not
                   need to mention India: the source decides, not the words
"""
import collections
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, CONFIG, RAW, _norm, in_recall_sample, log_evidence, md_table, read_csv,  # noqa: E402
                    read_json, read_jsonl, scrub, setup, short_hash, write_csv)

FIELDS = ["item_id", "source", "platform", "url", "date", "rating", "context", "text", "words", "lang_hint",
          "prefilter", "recall_check", "pii_removed", "feed"]
DEVANAGARI = re.compile(r"[\u0900-\u097F]")
HINGLISH = re.compile(r"\b(hai|hain|nahi|nahin|yaar|bhai|paise|paisa|karo|kya|kar|mein|bhi|wala|wapas|dost|hisaab|udhaar)\b", re.I)


def lang_hint(text):
    if DEVANAGARI.search(text):
        return "hindi_script"
    if len(HINGLISH.findall(text)) >= 2:
        return "hinglish"
    return "english"


def main():
    setup()
    cfg = read_json(CONFIG / "sources.json")
    always_apps = {a["name"] for a in cfg["appstore"]["apps"] if a.get("always_tag")}
    grouped = {a["name"]: a["platform"] for a in cfg["appstore"]["apps"] if a.get("platform")}  # small apps counted as one source
    keyword_re = re.compile("|".join(f"(?:{k})" for k in cfg["prefilter_keywords"]), re.I)
    recall_rate = float(cfg.get("recall_check_rate", 0.05))

    raw = []
    for f in sorted((RAW / "appstore").glob("*.jsonl"), key=lambda f: (f.stem in grouped, f.stem)):
        for r in sorted(read_jsonl(f), key=lambda r: r.get("feed", "mostrecent") != "mostrecent"):  # newest list first, so it wins ties
            text = (r.get("title", "").strip() + ". " + r.get("text", "").strip()).strip(". ")
            raw.append({"item_id": f"as_{r['app']}_{short_hash(r['review_id'] or text)}", "source": "app_store",
                        "platform": grouped.get(r["app"], r["app"]), "feed": r.get("feed", "mostrecent"), "url": f"https://apps.apple.com/in/app/id{r['app_id']}",
                        "date": r.get("date", ""), "rating": r.get("rating", ""), "context": f"App: {r['app'].replace('_', ' ').title()}" if r["app"] in grouped else "", "text": text,
                        "always": r["app"] in always_apps})
    videos = RAW / "youtube" / "videos.csv"
    country = {v["video_id"]: v.get("channel_country", "") for v in read_csv(videos)} if videos.exists() else {}
    # India is judged by the source, never by looking for the word "India" in a comment.
    not_india, indian = set(cfg["youtube"].get("not_india_videos", [])), set(cfg["youtube"].get("indian_videos", []))
    for r in read_jsonl(RAW / "youtube" / "comments.jsonl"):
        raw.append({"item_id": f"yt_{short_hash(r['comment_id'])}", "source": "youtube", "platform": "youtube",
                    "url": f"https://www.youtube.com/watch?v={r['video_id']}", "date": r.get("date", ""),
                    "rating": "", "context": f"Video title: {r.get('video_title', '')}", "text": r.get("text", ""),
                    "always": False,
                    "not_india": r["video_id"] not in indian and (country.get(r["video_id"], "") not in ("", "IN") or r["video_id"] in not_india)})
    for f in sorted((RAW / "manual").glob("*.csv")):
        if "TEMPLATE" in f.name.upper():
            continue
        for r in read_csv(f):
            if not (r.get("text") or "").strip():
                continue
            src = (r.get("source") or "other").strip().lower()
            raw.append({"item_id": f"mn_{short_hash((r.get('url') or '') + r['text'])}", "source": src, "platform": r.get("platform") or src,
                        "url": r.get("url", ""), "date": r.get("date", ""), "rating": r.get("rating") or "",
                        "not_india": r.get("not_india") == "1",
                        "context": (f"Thread or article title: {r['title']}" if r.get("title") else ""),
                        "text": r["text"], "always": src in ("reddit", "blog", "play_store", "linkedin", "x", "blind")})

    # comments deleted on YouTube all share one placeholder text (step 17): keep their earlier row, so they aren't dropped as repeats
    done = CLEAN / "corpus.csv"
    gone = {r["item_id"]: r for r in read_csv(done) if r["text"].startswith("[This comment was deleted on YouTube")} if done.exists() else {}
    corpus, seen, dupes = [], set(), 0
    pii_total = collections.Counter()
    for r in raw:
        if r["item_id"] in gone:
            corpus.append(gone[r["item_id"]])
            continue
        text, counts = scrub(r["text"])
        context, ccounts = scrub(r["context"])
        pii_total.update(counts)
        pii_total.update(ccounts)
        key = short_hash(_norm(text))
        if key in seen:
            dupes += 1
            continue
        seen.add(key)
        words = len(text.split())
        if r.get("not_india"):
            pre = "not_india"
        elif words < 4:
            pre = "too_short"
        elif r["always"]:
            pre = "always"
        elif keyword_re.search(text):
            pre = "keyword_match"
        else:
            pre = "dropped"
        recall = "1" if pre == "dropped" and in_recall_sample(r["item_id"], recall_rate) else ""
        corpus.append({**r, "text": text, "context": context, "words": words, "lang_hint": lang_hint(text),
                       "prefilter": pre, "recall_check": recall,
                       "pii_removed": json.dumps(dict(counts)) if counts else ""})

    write_csv(CLEAN / "corpus.csv", corpus, FIELDS)

    table = collections.defaultdict(collections.Counter)
    for r in corpus:
        table[r["platform"]][r["prefilter"]] += 1
    cols = ["always", "keyword_match", "dropped", "too_short", "not_india"]
    rows = [[p] + [table[p][c] for c in cols] + [sum(table[p].values())] for p in sorted(table)]
    print(md_table(["platform"] + cols + ["total"], rows))
    langs = collections.Counter(r["lang_hint"] for r in corpus)
    print(f"\n{len(raw)} raw posts -> {len(corpus)} after removing {dupes} duplicates")
    print(f"Personal details removed: {dict(pii_total) or 'none found'}")
    print(f"Language hints: {dict(langs)}")
    to_ai = sum(1 for r in corpus if r["prefilter"] in ("always", "keyword_match"))
    n_recall = sum(1 for r in corpus if r["recall_check"])
    print(f"Posts to send to the AI: {to_ai} + {n_recall} dropped posts as a check on the keyword filter "
          f"= {to_ai + n_recall}")
    log_evidence("clean_and_prefilter", "python (keyword filter, privacy scrub)", "", len(raw), len(corpus),
                 f"duplicates={dupes}; pii_removed={dict(pii_total)}; to_ai={to_ai}; recall_check={n_recall} "
                 f"({recall_rate:.0%} of dropped); "
                 f"by_prefilter={dict(collections.Counter(r['prefilter'] for r in corpus))}")


if __name__ == "__main__":
    main()
