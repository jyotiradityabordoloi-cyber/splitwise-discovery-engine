"""Step 7: pick 100 posts for YOU to tag by hand (the accuracy check). Run this after all data is collected.

Run:  python engine/07_make_check_set.py
Output: data/human/hand_tag.html      -> click-to-answer page; its download replaces check_set.csv
        data/human/check_set.csv      -> the same posts as a spreadsheet, if you prefer that
        outputs/labeling_guide.md      -> the allowed values and what they mean

Tag BEFORE looking at the AI's tags, so your judgement stays independent.
For list fields (h_blockers, h_settle_methods) separate values with ;  e.g.  bill_not_final;awkward_to_ask
The file is never overwritten once it exists (use --force only if you have not started tagging).
"""
import argparse
import collections
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, CONFIG, HUMAN, OUT, TAGGED, field_map, load_codebook, log_evidence, read_csv,  # noqa: E402
                    read_json, read_jsonl, setup, short_hash, write_csv)

SETTLING_SHARE = 0.45
HUMAN_FIELDS = ["relevance", "group_type", "settle_speed", "metric_bucket", "blockers", "settle_methods"]


def write_page(rows, path):
    """A one-file page for tagging by hand. It holds the posts and the tag list, never the AI's answers."""
    fm, lab = field_map(load_codebook()), read_json(CONFIG / "labels.json")["values"]
    titles = {"relevance": "What is this post about?", "blockers": "What delays or stops the money being settled?",
              "metric_bucket": "Which situation fits best?", "settle_speed": "How fast was it settled?",
              "group_type": "Who is sharing the cost?", "settle_methods": "How was it settled?"}

    def field(f):
        opts = [{"value": k, "label": lab.get(f"{f}.{k}", lab.get(k, k.replace("_", " ").capitalize())), "help": v}
                for k, v in fm[f]["values"].items()]
        if f == "blockers":
            opts.append({"value": "none", "label": "Nothing mentioned", "help": "The post names no reason for delay."})
        return {"name": f, "kind": fm[f]["kind"], "title": titles[f], "options": opts}

    cols = ["item_id", "platform", "rating", "context", "text"] + [f"h_{f}" for f in HUMAN_FIELDS] + ["h_notes"]
    data = {"set": short_hash("".join(r["item_id"] for r in rows)), "columns": cols, "relevance": field("relevance"),
            "fields": [field(f) for f in ("blockers", "metric_bucket", "settle_speed", "group_type", "settle_methods")],
            "posts": [{**{c: r[c] for c in cols[:5]}, "source": r["platform"].replace("_", " ").title()} for r in rows]}
    html = Path(__file__).with_name("hand_tag_template.html").read_text(encoding="utf-8")
    path.write_text(html.replace("/*DATA*/null", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=100)
    ap.add_argument("--out", help="default data/human/check_set.csv")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--exclude", help="csv with an item_id column: posts already used in an earlier check")
    args = ap.parse_args()
    setup()
    out = Path(args.out) if args.out else HUMAN / "check_set.csv"
    if out.exists() and not args.force:
        raise SystemExit(f"{out} already exists - not overwriting your work. Use --force only if it is still empty.")

    corpus = read_csv(CLEAN / "corpus.csv")
    pool = [r for r in corpus if r["prefilter"] in ("always", "keyword_match") or r.get("recall_check") == "1"]
    ai = {r["item_id"]: r["tags"]["relevance"] for r in read_jsonl(TAGGED / "tags_gemini.jsonl")}
    used = {r["item_id"] for r in read_csv(args.exclude)} if args.exclude else set()
    pool = [r for r in pool if r["item_id"] in ai and r["item_id"] not in used]
    rnd = random.Random(7)
    # A plain random 100 would hold about 10 posts on settling, too few to test the blocker tags.
    # So 45% come from posts the AI called settling and the rest from posts it did not.
    picked = []
    for group, want in ((True, round(args.n * SETTLING_SHARE)), (False, args.n - round(args.n * SETTLING_SHARE))):
        by_platform = collections.defaultdict(list)
        for r in pool:
            if (ai[r["item_id"]] == "settling_or_sharing") == group:
                by_platform[r["platform"]].append(r)
        size = sum(len(v) for v in by_platform.values())
        want = min(want, size)
        alloc = {p: min(len(v), max(3, round(want * len(v) / size))) for p, v in by_platform.items()}
        while sum(alloc.values()) > want:
            alloc[max(alloc, key=alloc.get)] -= 1
        while sum(alloc.values()) < want:
            alloc[max(alloc, key=lambda p: len(by_platform[p]) - alloc[p])] += 1
        for p, v in by_platform.items():
            picked += rnd.sample(v, alloc[p])
    rnd.shuffle(picked)

    rows = [{"item_id": r["item_id"], "platform": r["platform"], "rating": r["rating"], "context": r["context"],
             "text": r["text"], **{f"h_{f}": "" for f in HUMAN_FIELDS}, "h_notes": ""} for r in picked]
    write_csv(out, rows, ["item_id", "platform", "rating", "context", "text"] + [f"h_{f}" for f in HUMAN_FIELDS] + ["h_notes"])
    write_page(rows, out.with_name("hand_tag.html"))

    fm = field_map(load_codebook())
    guide = ["# How to tag the check set", "",
             "1. Open data/human/check_set.csv in Excel or Google Sheets.",
             "2. For each row, read the text and fill the h_ columns using ONLY the values below.",
             "3. Do this before looking at any AI tags.",
             "4. For h_blockers and h_settle_methods you can give several values separated by ;",
             "5. If h_relevance is not settling_or_sharing, leave the other h_ columns empty.", ""]
    for f in HUMAN_FIELDS:
        spec = fm[f]
        guide += [f"## h_{f} ({'one value' if spec['kind'] == 'single' else 'one or more values'})", spec.get("question", ""), ""]
        guide += [f"- `{k}`: {v}" for k, v in spec["values"].items()]
        guide.append("")
    (OUT / "labeling_guide.md").write_text("\n".join(guide), encoding="utf-8")
    counts = collections.Counter(r["platform"] for r in picked)
    print(f"Check set: {len(picked)} posts -> {out}\nBy platform: {dict(counts)}\nGuide: outputs/labeling_guide.md")
    log_evidence("make_check_set", "python (random sample in two groups, seed 7)", "", len(pool), len(picked),
                 f"by platform {dict(counts)}; human tags blind to AI tags; {SETTLING_SHARE:.0%} drawn from posts the AI called settling")


if __name__ == "__main__":
    main()
