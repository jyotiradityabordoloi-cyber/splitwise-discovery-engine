"""Step 13: is every quote on the website really in its post?

Run:  python engine/13_check_quotes.py      (after the export step; then run the export step once more to show the result)
      python engine/13_check_quotes.py --page               makes data/human/check_quotes.html, a page for a person to check the 50
      python engine/13_check_quotes.py --read answers.csv   copies that person's answers in, exactly as given
Output: evidence/quote_checklist.csv  - every quote the site shows, with its source and an exact-match result
        evidence/quotes_to_check.csv  - 50 of them, picked at random, for a person to check. Your answers are kept on every re-run
        outputs/quote_check.json      - the totals the website shows

A quote passes only if it is in the post word for word (ignoring capitals and spacing). match_score is a guide for the ones that fail.
"""
import argparse
import difflib
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CLEAN, EVIDENCE, HUMAN as BY_HAND, OUT, ROOT, log_evidence, now, quote_found, read_csv, read_json, setup, short_hash, write_csv, write_json  # noqa: E402

SAMPLE, DATA = 50, ROOT / "dashboard" / "public" / "data"
HUMAN = ["checked_by", "is_the_quote_right", "does_the_label_fit", "notes"]


YES_NO = lambda yes, no: [["yes", "Yes", yes], ["no", "No", no], ["unsure", "I can\u2019t tell", ""]]
ASK = [{"name": "is_the_quote_right", "title": "Do the marked words fairly show what the writer means?", "options": YES_NO("", "They mean something else when you read the whole post.")},
       {"name": "does_the_label_fit", "title": "The site uses this post to say:", "claim": True, "options": YES_NO("The post fits this.", "The post doesn\u2019t fit this.")}]


def claim(where):
    """The site's label for a quote, as a plain sentence a person can say yes or no to."""
    if not where.startswith("Possible causes: "):
        return "This post is about sharing a cost, or about paying someone back."
    title, level = where[len("Possible causes: "):].rsplit(" (", 1)
    return {"observed": f"The writer says this kept money unpaid: \u201c{title}\u201d", "associated": f"This post mentions: \u201c{title}\u201d",
            "against": f"This post goes against: \u201c{title}\u201d"}[level.rstrip(")")]


def page():
    rows = read_csv(EVIDENCE / "quotes_to_check.csv")
    posts = {p["id"]: p for p in read_json(DATA / "posts.json")}
    items = []
    for r in rows:
        p = posts[r["claim_id"].split("|")[0]]
        items.append({"id": r["claim_id"], "source": p["platform"].replace("_", " ").title(), "context": p.get("context", ""), "text": r["full_post"], "quote": r["quote"],
                      "english": p.get("english", ""), "claim": claim(r["where_on_site"])})
    data = {"set": short_hash("".join(sorted(i["id"] for i in items))), "key": "quotes", "file": "quote_answers.csv", "one": "Quote", "title": "Check 50 quotes", "ask": ASK, "posts": items,
            "intro": ["The site shows short quotes from real posts. For each one, read the whole post and answer two quick questions.",
                      "A script has already checked that the words are really there. You are checking what a script can\u2019t: whether the meaning is right.",
                      "Please answer honestly. A \u201cNo\u201d is just as useful as a \u201cYes\u201d.",
                      "Your answers are saved as you go. You can stop and come back in the same browser."]}
    html = Path(__file__).with_name("check_unsettled_template.html").read_text(encoding="utf-8")
    path = BY_HAND / "check_quotes.html"
    path.write_text(html.replace("/*DATA*/null", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8", newline="\n")
    print(f"{len(items)} quotes -> {path}")


def read_answers(path):
    rows = read_csv(EVIDENCE / "quotes_to_check.csv")
    got = {r["item_id"]: r for r in read_csv(path) if r.get("is_the_quote_right", "").strip()}
    if not got or set(got) - {r["claim_id"] for r in rows}:
        raise SystemExit("No answers in this file, or they belong to other quotes. Nothing was saved.")
    if any(r[a["name"]] not in ("yes", "no", "unsure") for r in got.values() for a in ASK):
        raise SystemExit("Some answers are not yes, no or unsure. Nothing was saved.")
    for r in rows:
        if "[First answered" in r["notes"]:  # corrected after a second look, so an older download must not undo it
            continue
        if a := got.get(r["claim_id"]):
            r.update({"checked_by": "researcher", "is_the_quote_right": a["is_the_quote_right"], "does_the_label_fit": a["does_the_label_fit"], "notes": a.get("note", "")})
    write_csv(EVIDENCE / "quotes_to_check.csv", rows, list(rows[0]))
    print(f"{len(got)} answers copied in")


def score(quote, text):
    """How much of the quote can be found in the post, in order, from 0 to 100."""
    blocks = difflib.SequenceMatcher(None, quote.lower(), text.lower(), autojunk=False).get_matching_blocks()
    return round(100 * sum(b.size for b in blocks if b.size > 2) / max(1, len(quote)))


def main():
    setup()
    full = {r["item_id"]: r for r in read_csv(CLEAN / "corpus.csv")}
    posts = {p["id"]: p for p in read_json(DATA / "posts.json")}
    shown = [("Bold words in a post", i, p["tags"]["evidence_quote"]) for i, p in posts.items()
             if p["tags"]["relevance"] == "settling_or_sharing" and p["quote_ok"] and p["tags"].get("evidence_quote")]
    for c in read_json(DATA / "causes.json")["causes"]:
        shown += [(f"Possible causes: {c['title']} ({level})", e["id"], e["quote"]) for level in ("observed", "associated", "against") for e in c[level]]
    rows = []
    for where, i, quote in shown:
        ok = quote_found(quote, full[i]["text"])
        rows.append({"claim_id": f"{i}|{where}", "where_on_site": where, "quote": quote, "source": full[i]["platform"], "source_url": full[i]["url"],
                     "found": "yes" if ok else "no", "match_score": 100 if ok else score(quote, full[i]["text"]), "checked_by_script": now()[:10]})
    write_csv(EVIDENCE / "quote_checklist.csv", rows, list(rows[0]))

    path = EVIDENCE / "quotes_to_check.csv"
    old = {r["claim_id"]: r for r in read_csv(path)} if path.exists() else {}
    by_id = {r["claim_id"]: r for r in rows}
    pick = [k for k in old if k in by_id]
    rest = [k for k in by_id if k not in old]
    random.Random(2026).shuffle(rest)
    pick += rest[:max(0, SAMPLE - len(pick))]
    out = [{"no": n, **{k: by_id[c][k] for k in ("claim_id", "where_on_site", "quote")}, "full_post": full[by_id[c]["claim_id"].split("|")[0]]["text"],
            "source_url": by_id[c]["source_url"], **{h: old.get(c, {}).get(h, "") for h in HUMAN}} for n, c in enumerate(pick, 1)]
    write_csv(path, out, list(out[0]))
    done = [r for r in out if r["is_the_quote_right"].strip()]
    res = {"shown": len(rows), "found": sum(r["found"] == "yes" for r in rows), "sample": len(out), "human_done": len(done),
           "human_right": sum(r["is_the_quote_right"].strip().lower().startswith("y") for r in done),
           "label_right": sum(r["does_the_label_fit"].strip().lower().startswith("y") for r in done),
           "label_unsure": sum(r["does_the_label_fit"].strip().lower() == "unsure" for r in done)}
    write_json(OUT / "quote_check.json", res)
    log_evidence("check_quotes", "script, exact match", "", res["shown"], res["found"], f"{res['human_done']} of {res['sample']} checked by a person")
    print(res)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--page", action="store_true", help="make the page for a person")
    ap.add_argument("--read", help="the csv downloaded from the page")
    args = ap.parse_args()
    if args.page:
        page()
    else:
        if args.read:
            read_answers(args.read)
        main()
