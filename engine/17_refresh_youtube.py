"""Step 17: check that the YouTube comments we keep are still public.

YouTube's API rules let us keep comments for 30 days. After that we must fetch them again or delete them.

Run:  python engine/17_refresh_youtube.py           asks YouTube about every comment we keep. Reports only, changes no project data
      python engine/17_refresh_youtube.py --apply   also clears the text of deleted comments and renews the date on the rest.
                                                    Then run 09_export_dashboard.py. Labels and counts stay the same
Output: data/raw/youtube/refresh.json  - the ids that are gone or edited (private, not on GitHub)
Uses about 200 of the 10,000 free daily units. It sends only comment ids and saves no names.
"""
import json
import re
import sys
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CLEAN, RAW, ROOT, env, http_json, now, read_csv, read_json, read_jsonl, scrub, setup, short_hash, with_retries, write_csv, write_json, write_jsonl  # noqa: E402

API = "https://www.googleapis.com/youtube/v3/comments?"
KEEP_DAYS = 30


def fetch(ids, key):
    url = API + urllib.parse.urlencode({"part": "snippet", "id": ",".join(ids), "textFormat": "plainText", "key": key})
    return {it["id"]: it["snippet"].get("textOriginal") or it["snippet"].get("textDisplay", "") for it in with_retries(lambda: http_json(url)).get("items", [])}


GONE = "[This comment was deleted on YouTube, so its words are no longer shown.]"
WORDS = ("text", "full_post", "english", "quote", "evidence_quote")


def clear(x, gone):
    """Blank the words of deleted comments anywhere in a JSON value. Returns how many records changed."""
    if isinstance(x, list):
        return sum(clear(v, gone) for v in x)
    if not isinstance(x, dict):
        return 0
    n = 0
    if any(str(x.get(k, "")).split("|")[0] in gone for k in ("id", "item_id", "claim_id")):
        for k in WORDS:
            if isinstance(x.get(k), str) and x[k] and x[k] != GONE:
                x[k], n = GONE if k in ("text", "full_post") else "", 1
        if isinstance(x.get("tags"), dict) and x["tags"].get("evidence_quote"):
            x["tags"]["evidence_quote"], n = "", 1
    for k, v in x.items():
        if k in gone and isinstance(v, str) and v:  # files that map an id to its translation
            x[k], n = "", n + 1
        else:
            n += clear(v, gone)
    return n


def apply(raw, live, gone, edited, item):
    today = now()[:10]
    text = {item(c): r["text"] for c, r in raw.items()}
    rows = read_jsonl(RAW / "youtube" / "comments.jsonl")
    for r in rows:
        if item(r["comment_id"]) in gone:
            r["text"] = GONE
        elif r["comment_id"] in live:
            r["text"], r["pulled_on"] = live[r["comment_id"]], today
    write_jsonl(RAW / "youtube" / "comments.jsonl", rows)
    files = [p for d in ("data/clean", "data/tagged", "outputs", "evidence", "dashboard/public/data") for p in (ROOT / d).rglob("*") if p.suffix in (".csv", ".json", ".jsonl")]
    fresh = {item(c): t for c, t in live.items() if item(c) in edited}
    for p in files:
        old = p.read_text(encoding="utf-8-sig")
        if not any(i in old for i in gone | set(fresh)):
            continue
        if p.suffix == ".csv":
            rows = read_csv(p)
            n = clear(rows, gone)
            if p.name == "corpus.csv":
                for r in rows:
                    if r["item_id"] in fresh:
                        t = scrub(fresh[r["item_id"]])
                        r["text"], n = t[0] if isinstance(t, tuple) else t, n + 1
            if n:
                write_csv(p, rows, list(rows[0]))
        elif p.suffix == ".jsonl":
            rows = read_jsonl(p)
            if n := clear(rows, gone):
                write_jsonl(p, rows)
        else:
            data = json.loads(old)
            if n := clear(data, gone):
                small = "\n" not in old.strip()
                p.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) if small else json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
        print(f"  {n} cleared in {p.relative_to(ROOT)}")
    for p in files:  # short comments like "Help" would match everything, so only longer ones are searched for
        body = re.sub(r"\s+", " ", p.read_text(encoding="utf-8-sig"))
        if left := [i for i in gone if len(text[i]) > 25 and re.sub(r"\s+", " ", text[i])[:40] in body]:
            print("  STILL THERE, please check:", p.relative_to(ROOT), left)


def main():
    setup()
    key = env("YOUTUBE_API_KEY")
    if not key:
        raise SystemExit("YOUTUBE_API_KEY is empty in .env")
    kept = {r["item_id"] for r in read_csv(CLEAN / "corpus.csv") if r["platform"] == "youtube"}
    shown = {p["id"]: p for p in read_json(ROOT / "dashboard/public/data/posts.json") if p["platform"] == "youtube"}
    raw = {r["comment_id"]: r for r in read_jsonl(RAW / "youtube" / "comments.jsonl") if f"yt_{short_hash(r['comment_id'])}" in kept}
    ids = list(raw)
    live = {}
    with ThreadPoolExecutor(4) as pool:
        for part in pool.map(lambda i: fetch(ids[i:i + 50], key), range(0, len(ids), 50)):
            live |= part
    if len(live) < 0.5 * len(ids):  # a fault on our side looks the same as mass deletion
        raise SystemExit(f"YouTube returned only {len(live)} of {len(ids)}. That looks like a fault, so nothing was recorded.")
    missing = [c for c in ids if c not in live]
    if "--apply" in sys.argv:  # ask a second time, so a brief fault is never taken for a deletion
        for i in range(0, len(missing), 50):
            live |= fetch(missing[i:i + 50], key)
    item = lambda c: f"yt_{short_hash(c)}"
    gone = [item(c) for c in ids if c not in live]
    edited = [item(c) for c in ids if c in live and live[c].strip() != raw[c]["text"].strip()]
    first = min(r["pulled_on"] for r in raw.values())
    res = {"checked_on": now()[:10], "kept": len(ids), "still_public": len(live), "gone": gone, "edited": edited,
           "gone_shown": [i for i in gone if i in shown], "edited_shown": [i for i in edited if i in shown],
           "gone_about_paying_back": [i for i in gone if i in shown and shown[i]["tags"]["relevance"] == "settling_or_sharing"]}
    write_json(RAW / "youtube" / "refresh.json", res)
    print({k: len(v) if isinstance(v, list) else v for k, v in res.items()})
    if "--apply" in sys.argv:
        apply(raw, live, set(gone), set(edited), item)
    print("Not matched to a raw comment:", len(kept) - len(ids), "| first collected", first, "| refresh or delete by", date.fromisoformat(first) + timedelta(days=KEEP_DAYS))


if __name__ == "__main__":
    main()
