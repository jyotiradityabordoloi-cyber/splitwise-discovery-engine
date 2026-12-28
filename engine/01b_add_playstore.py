"""Step 1b: add Play Store reviews that a person copied by hand from the public page. Nothing is scraped.

Run:  python engine/01b_add_playstore.py --stars 1 pasted_reviews.txt      (use - to read from standard input)
Output: data/raw/manual/playstore_<stars>star.csv (new reviews are added to the ones already there; repeats are skipped)

Reviewer names, "found this helpful" counts and the developer's replies are dropped and never saved.
The Play Store does not show a reviewer's country. Reviews that name a foreign payment service or currency
(Venmo, Zelle, PayPal, dollars, euros...) are marked not_india, and step 3 sets them aside.
"""
import argparse
import datetime as dt
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import RAW, log_evidence, read_csv, setup, short_hash, write_csv  # noqa: E402

DATE = re.compile(r"^\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$")
NOISE = re.compile(r"^(\d[\d,]* (person|people) found this review helpful|Did you find this helpful\?|</?pasted_content.*)$")
ABROAD = re.compile(r"venmo|zelle|paypal|[$€£]\s?\d|\d\s?[$€£]|\beuro'?s?\b|\beuropeans?\b|\bUK banks?\b|\baustralian?\b|social security|\bSSN\b|\brevolut\b|\bmonzo\b|\binterac\b|\btesco\b|\bpublix\b|\bcomcast\b|\bAUD\b|\bUK users\b|\bbrazil\b|\bargentina\b", re.I)
URL = "https://play.google.com/store/apps/details?id=com.Splitwise.SplitwiseMobile&hl=en_IN&gl=IN"


def parse(raw):
    raw = raw.split("</pasted_content")[0]
    lines = [x.strip() for x in raw.replace("\r", "").split("\n")]
    starts = [i for i in range(len(lines) - 1) if lines[i] and DATE.match(lines[i + 1])]
    out, replies = [], 0
    # the selection can start inside a review, below its name and date: keep that text without a date
    head = " ".join(x for x in lines[:starts[0]] if x and not NOISE.match(x)) if starts else ""
    if len(head.split()) >= 4:
        out.append({"date": "", "text": head})
    for n, i in enumerate(starts):
        if lines[i] == "Splitwise":
            replies += 1
            continue
        end = starts[n + 1] if n + 1 < len(starts) else len(lines)
        text = " ".join(x for x in lines[i + 2:end] if x and not NOISE.match(x))
        if text:
            out.append({"date": dt.datetime.strptime(lines[i + 1], "%d %B %Y").date().isoformat(), "text": text})
    return out, replies


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--stars", type=int, choices=range(1, 6), required=True)
    args = ap.parse_args()
    setup()
    raw = sys.stdin.buffer.read().decode("utf-8") if args.file == "-" else Path(args.file).read_text(encoding="utf-8")
    found, replies = parse(raw)
    out = RAW / "manual" / f"playstore_{args.stars}star.csv"
    before = read_csv(out) if out.exists() else []
    rows, seen = [], {short_hash(r["text"].lower()) for r in before}
    for r in found:
        key = short_hash(r["text"].lower())
        if key in seen:
            continue
        seen.add(key)
        rows.append({"source": "play_store", "platform": "splitwise_android", "url": URL, "date": r["date"], "title": "",
                     "text": r["text"], "rating": args.stars, "not_india": "1" if ABROAD.search(r["text"]) else ""})
    if not rows:
        raise SystemExit("No new reviews found. Each one should be a name line, then a date line, then the text.")
    write_csv(out, before + rows, ["source", "platform", "url", "date", "title", "text", "rating", "not_india"])
    abroad = sum(r["not_india"] == "1" for r in rows)
    print(f"{len(rows)} new reviews added to {out.name}, {len(before) + len(rows)} in total; {len(found) - len(rows)} repeats and {replies} developer replies dropped; "
          f"{abroad} mention a foreign payment service or currency")
    log_evidence("collect_playstore_by_hand", "copied by a person from the public page", "", len(found), len(rows),
                 f"stars={args.stars}; developer replies dropped={replies}; marked not_india={abroad}; no names saved")


if __name__ == "__main__":
    main()
