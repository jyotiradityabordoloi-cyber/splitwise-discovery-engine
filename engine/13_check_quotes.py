"""Step 13: is every quote on the website really in its post?

Run:  python engine/13_check_quotes.py      (after the export step; then run the export step once more to show the result)
Output: evidence/quote_checklist.csv  - every quote the site shows, with its source and an exact-match result
        evidence/quotes_to_check.csv  - 50 of them, picked at random, for a person to check. Your answers are kept on every re-run
        outputs/quote_check.json      - the totals the website shows

A quote passes only if it is in the post word for word (ignoring capitals and spacing). match_score is a guide for the ones that fail.
"""
import difflib
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CLEAN, EVIDENCE, OUT, ROOT, log_evidence, now, quote_found, read_csv, read_json, setup, write_csv, write_json  # noqa: E402

SAMPLE, DATA = 50, ROOT / "dashboard" / "public" / "data"
HUMAN = ["checked_by", "is_the_quote_right", "does_the_label_fit", "notes"]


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
           "human_right": sum(r["is_the_quote_right"].strip().lower().startswith("y") for r in done)}
    write_json(OUT / "quote_check.json", res)
    log_evidence("check_quotes", "script, exact match", "", res["shown"], res["found"], f"{res['human_done']} of {res['sample']} checked by a person")
    print(res)


if __name__ == "__main__":
    main()
