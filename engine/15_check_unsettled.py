"""Step 15: let a PERSON check the posts the main finding rests on.

Run:  python engine/15_check_unsettled.py                     makes data/human/check_unsettled.html
      python engine/15_check_unsettled.py --read answers.csv  compares your answers with the AI's

The page holds the unsettled posts plus 5 others, mixed together, because someone who knows every post is "unsettled" tends
to agree. It never shows or stores the AI's answers. Comparing only reports where you differ. It never changes a label by itself.
"""
import argparse
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CLEAN, HUMAN, OUT, ROOT, log_evidence, read_csv, read_json, setup, short_hash, write_csv, write_json  # noqa: E402

ASK = [
    {"name": "shared", "title": "Is this about a cost that friends, flatmates or a group share?", "options": [
        ["yes", "Yes", "Someone paid, or should pay, their part."], ["no", "No", "A joke, a loan, or something else."], ["unsure", "I can’t tell", ""]]},
    {"name": "state", "title": "What does it say about the money?", "options": [
        ["late", "Someone is late, avoids paying or refuses", ""],
        ["app", "It isn’t settled because of an app or recording problem", ""],
        ["open", "It isn’t settled, but it’s not clear that anyone is late", ""],
        ["none", "It’s settled, or the post doesn’t say", ""], ["unsure", "I can’t tell", ""]]},
    {"name": "over_7", "title": "Do its own words show the money took, or has been open for, more than 7 days?", "options": [
        ["yes", "Yes", "It gives a time, like “months”."], ["no", "No", "It gives less time, or no time."], ["unsure", "I can’t tell", ""]]},
]
FIELDS = [a["name"] for a in ASK]
MARK = "data/human/unsettled_answers.csv"


def picks():
    """The posts in the check and what the AIs said about each."""
    late, compare = read_json(ROOT / "dashboard/public/data/meta.json")["late"], read_json(OUT / "opportunities.json")
    state = {**{i: "late" for i in late["overdue_ids"]}, **{i: "app" for i in late["app_ids"]}, **{i: "open" for i in late["unclear_ids"]}}
    rnd = random.Random(21)
    ai = {i: {"shared": "yes", "state": s, "over_7": "yes" if i in late["over_7_ids"] else "no"} for i, s in state.items()}
    ai |= {i: {"shared": "yes", "state": "none", "over_7": "no"} for i in rnd.sample(sorted(late["fast_ids"]), 2)}
    dropped = sorted(set(compare["funnel"]["dropped_ids"]) - {compare["trace"]["rejected"]})  # that one is explained on the site
    ai |= {i: {"shared": "no", "state": "", "over_7": ""} for i in rnd.sample(dropped, 3)}
    if (ROOT / MARK).exists():  # the check is done: keep comparing the same posts, even if the data has grown since
        ai = {r["item_id"]: ai.get(r["item_id"]) or ({"shared": "yes", "state": "none", "over_7": "no"} if r["item_id"] in late["fast_ids"] else {"shared": "no", "state": "", "over_7": ""})
              for r in read_csv(ROOT / MARK)}
    order = sorted(ai)
    rnd.shuffle(order)
    return order, ai, set(late["ids"]) & set(ai)


def make():
    order, _, main_ids = picks()
    corpus = {r["item_id"]: r for r in read_csv(CLEAN / "corpus.csv")}
    shown = {p["id"]: p for p in read_json(ROOT / "dashboard/public/data/posts.json")}
    posts = [{"id": i, "source": corpus[i]["platform"].replace("_", " ").title(), "context": corpus[i]["context"], "text": corpus[i]["text"],
              "english": shown.get(i, {}).get("english", "")} for i in order]
    data = {"set": short_hash("".join(order)), "ask": ASK, "posts": posts}
    html = Path(__file__).with_name("check_unsettled_template.html").read_text(encoding="utf-8")
    path = HUMAN / "check_unsettled.html"
    path.write_text(html.replace("/*DATA*/null", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    print(f"{len(order)} posts ({len(main_ids)} unsettled, {len(order) - len(main_ids)} others) -> {path}")


def compare(path, save):
    order, ai, main_ids = picks()
    got = {r["item_id"]: r for r in read_csv(path) if r.get("shared", "").strip()}
    if set(got) - set(order):
        raise SystemExit("These answers belong to a different set of posts. Nothing was saved.")
    if not got:
        raise SystemExit("No answers in this file yet.")
    allowed = {a["name"]: {o[0] for o in a["options"]} for a in ASK}
    res, diffs = {}, []
    for f in FIELDS:
        same = n = unsure = 0
        for i in order:
            h, a = got.get(i, {}).get(f, "").strip(), ai[i][f]
            if h and h not in allowed[f]:
                raise SystemExit(f"Unknown answer '{h}' for {f}. Nothing was saved.")
            if not h or not a:
                continue
            unsure += h == "unsure"
            if h == "unsure":
                continue
            n, same = n + 1, same + (h == a)
            if h != a:
                diffs.append({"item_id": i, "question": f, "person": h, "ai": a, "note": got[i].get("note", "")})
        res[f] = {"same": same, "answered": n, "unsure": unsure}
    off_topic = [i for i in order if ai[i]["shared"] == "no" and i in got]  # posts mixed in to see whether the person just says yes
    late = [i for i in order if i in main_ids and ai[i]["state"] == "late"]
    out = {"ids": sorted(got), "answered": len(got), "posts": len(order), "main_done": len(main_ids & set(got)), "main": len(main_ids), "questions": res,
           "late_ai": len(late), "late_seen": sum(i in got for i in late),
           "late_agreed": sum(got[i]["shared"] == "yes" and got[i]["state"] == "late" for i in late if i in got), "off_topic_seen": len(off_topic),
           "off_topic_caught": sum(got[i]["shared"] == "no" for i in off_topic), "differences": diffs}
    print(json.dumps(out, ensure_ascii=False, indent=1))
    if not save:
        print("Test only. Nothing was saved.")
        return
    write_csv(ROOT / MARK, [{"item_id": i, **{f: got[i].get(f, "") for f in FIELDS}, "note": got[i].get("note", "")} for i in order if i in got], ["item_id", *FIELDS, "note"])
    write_json(OUT / "human_check.json", out)
    log_evidence("human_check", "a person, without seeing the AI's answers", "", len(got), len(diffs), "differences listed for the researcher; no label changed")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--read", help="the csv downloaded from the page")
    ap.add_argument("--dry-run", action="store_true", help="compare without saving anything")
    args = ap.parse_args()
    setup()
    compare(args.read, not args.dry_run) if args.read else make()
