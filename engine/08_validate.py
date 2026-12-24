"""Step 8: how good is the AI? Compares the AI's tags with YOUR tags (and the two AIs with each other).

Run:  python engine/08_validate.py
Needs: data/human/check_set.csv with your h_ columns filled, and the check-set posts tagged by the AI
       (tags_gemini.jsonl; optionally tags_groq.jsonl:  python engine/04_tag.py --provider groq --ids data/human/check_set.csv)
Output: outputs/validation_report.md and outputs/validation_disagreements.csv (every case where you and the AI differ)

No hand tags? A second AI that has not seen the first one's answers can tag the same posts instead:
  python engine/08_validate.py --check-set <posts.csv> --second-ai <tags.json> --second-ai-name "Claude"
That measures whether two AIs agree, not whether either is right. The report and dashboard say so.

Targets: agreement of 80% or more on each field; Cohen's kappa of 0.6 or more ("substantial" agreement beyond chance).
"""
import argparse
import collections
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import HUMAN, OUT, TAGGED, log_evidence, md_table, pct, read_csv, read_json, read_jsonl, setup, write_csv, write_json  # noqa: E402

SINGLE = ["relevance", "group_type", "settle_speed", "metric_bucket"]
MULTI = ["blockers", "settle_methods"]
TARGET_AGREE, TARGET_KAPPA = 0.80, 0.60
RESULTS = []


def kappa(a, b):
    n = len(a)
    if n == 0:
        return None
    po = sum(x == y for x, y in zip(a, b)) / n
    labels = set(a) | set(b)
    pe = sum((a.count(l) / n) * (b.count(l) / n) for l in labels)
    return None if pe >= 1 else (po - pe) / (1 - pe)


def split(v):
    return {x.strip() for x in (v or "").split(";") if x.strip()}


def compare(left, right, ids, left_name, right_name):
    """left/right: dict item_id -> tags dict (lists for multi fields)."""
    lines, worst = [], []
    rel_ids = [i for i in ids if left[i]["relevance"] == "settling_or_sharing" and right[i]["relevance"] == "settling_or_sharing"]
    table = []
    for f in SINGLE:
        use = ids if f == "relevance" else rel_ids
        a = [left[i][f] for i in use]
        b = [right[i][f] for i in use]
        agree = sum(x == y for x, y in zip(a, b)) / len(use) if use else 0
        k = kappa(a, b)
        ok = agree >= TARGET_AGREE and (k is None or k >= TARGET_KAPPA)
        table.append([f, len(use), pct(agree, 1), f"{k:.2f}" if k is not None else "-", "pass" if ok else "NEEDS WORK"])
        RESULTS.append({"left": left_name, "right": right_name, "field": f, "n": len(use), "agreement": round(agree, 3),
                        "kappa": round(k, 3) if k is not None else None, "pass": ok})
        if not ok:
            worst.append(f)
    for f in MULTI:
        jac = []
        for i in rel_ids:
            a, b = set(left[i][f]), set(right[i][f])
            jac.append(1.0 if not a and not b else len(a & b) / len(a | b))
        mean = sum(jac) / len(jac) if jac else 0
        ok = mean >= 0.6
        table.append([f + " (overlap)", len(rel_ids), pct(mean, 1), "-", "pass" if ok else "NEEDS WORK"])
        RESULTS.append({"left": left_name, "right": right_name, "field": f, "n": len(rel_ids), "agreement": round(mean, 3),
                        "kappa": None, "pass": ok, "measure": "overlap"})
        if not ok:
            worst.append(f)
    lines += [f"### {left_name} vs {right_name}", "",
              md_table(["field", "posts compared", "agreement", "kappa", "result"], table), ""]
    # Per-blocker precision/recall, treating `left` as the reference.
    per = []
    codes = collections.Counter(c for i in rel_ids for c in left[i]["blockers"])
    for code, n_ref in codes.most_common():
        if n_ref < 3:
            continue
        tp = sum(code in left[i]["blockers"] and code in right[i]["blockers"] for i in rel_ids)
        fp = sum(code not in left[i]["blockers"] and code in right[i]["blockers"] for i in rel_ids)
        precision = tp / (tp + fp) if tp + fp else 0
        recall = tp / n_ref
        per.append([code, n_ref, pct(precision, 1), pct(recall, 1)])
    if per:
        lines += [f"Blocker by blocker ({left_name} as reference): precision = when {right_name} says it, how often "
                  f"{left_name} agrees; recall = of {left_name}'s cases, how many {right_name} found.", "",
                  md_table(["blocker", f"{left_name} count", "precision", "recall"], per), ""]
    return lines, worst


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check-set", help="default data/human/check_set.csv")
    ap.add_argument("--second-ai", help="json list of tags from a second AI, used in place of hand tags")
    ap.add_argument("--second-ai-name", default="second AI")
    ap.add_argument("--tags-dir", help="default data/tagged/")
    ap.add_argument("--out-dir", help="default outputs/")
    args = ap.parse_args()
    setup()
    tags_dir = Path(args.tags_dir) if args.tags_dir else TAGGED
    out_dir = Path(args.out_dir) if args.out_dir else OUT
    human_rows = read_csv(args.check_set or HUMAN / "check_set.csv")
    who = args.second_ai_name if args.second_ai else "human"
    if args.second_ai:
        second = {x["item_id"]: x for x in read_json(args.second_ai)}
        human_rows = [r for r in human_rows if r["item_id"] in second]
        for r in human_rows:
            x = second[r["item_id"]]
            r.update({f"h_{f}": x[f] for f in SINGLE}, **{f"h_{f}": ";".join(x[f]) for f in MULTI})
    human_rows = [r for r in human_rows if (r.get("h_relevance") or "").strip()]
    if not human_rows:
        raise SystemExit("No hand tags found yet. Fill the h_ columns in data/human/check_set.csv first.")
    human = {r["item_id"]: {**{f: r[f"h_{f}"].strip() for f in SINGLE}, **{f: sorted(split(r[f"h_{f}"])) for f in MULTI}}
             for r in human_rows}
    for i, h in human.items():  # empty single fields on relevant posts count as unknown
        for f in SINGLE[1:]:
            h[f] = h[f] or "unknown"

    ai = {}
    quote_stats = {}
    fake = False
    for prov in ("gemini", "groq"):
        rows = read_jsonl(tags_dir / f"tags_{prov}.jsonl")
        if rows:
            fake = fake or any(r.get("model") == "MOCK" for r in rows)
            ai[prov] = {r["item_id"]: r["tags"] for r in rows}
            qt = sum(r["quote_ok"] is True for r in rows)
            qf = sum(r["quote_ok"] is False for r in rows)
            quote_stats[prov] = (qt, qf)
    if not ai:
        raise SystemExit("No AI tags found. Run engine/04_tag.py first.")

    md = (["# FAKE DATA - TEST RUN ONLY. These numbers mean nothing.", ""] if fake else [])
    md += ["# Validation report: can we trust the AI's tags?", "",
          (f"Posts tagged again by a second AI ({who}), blind to the first: {len(human)}. No person checked them, so this shows whether two AIs agree, not whether they are right. " if args.second_ai else f"Hand-tagged posts: {len(human)}. ") + f"Targets: agreement {TARGET_AGREE:.0%}+ and kappa {TARGET_KAPPA}+ "
          "(kappa corrects for agreement by chance; 0.6+ is 'substantial').", ""]
    needs_work = {}
    for prov, tags in ai.items():
        ids = [i for i in human if i in tags]
        if not ids:
            md += [f"### {who} vs {prov}", "", f"None of the checked posts are tagged by {prov} yet.", ""]
            continue
        lines, worst = compare(human, tags, ids, who, prov)
        md += lines
        needs_work[prov] = worst
    provs = list(ai)
    for a_i, a in enumerate(provs):
        for b in provs[a_i + 1:]:
            both = [i for i in human if i in ai[a] and i in ai[b]]
            if both:
                lines, _ = compare(ai[a], ai[b], both, a, b)
                md += ["## Two AIs compared (independent cross-check)", ""] + lines

    md += ["## Quote check (every tagged post)", ""]
    for prov, (qt, qf) in quote_stats.items():
        md.append(f"- {prov}: {qt} of {qt + qf} quotes found word for word in the post ({pct(qt, qt + qf)}).")
    md += ["", "## What to do next", ""]
    for prov, worst in needs_work.items():
        if worst:
            md.append(f"- {prov}: fields below target: {', '.join(worst)}. Read the disagreements, sharpen those "
                      "definitions in config/codebook.json or add an example to the prompt, re-tag, and re-check. "
                      "Record what you changed in evidence/decisions.md.")
        else:
            md.append(f"- {prov}: all fields meet the targets.")
    texts = {r["item_id"]: r["text"] for r in human_rows}
    diffs = []
    for prov, tags in ai.items():
        for i in human:
            if i not in tags:
                continue
            for f in SINGLE:
                if f != "relevance" and human[i]["relevance"] != "settling_or_sharing":
                    continue
                if human[i][f] != tags[i][f]:
                    diffs.append({"item_id": i, "ai": prov, "field": f, "human": human[i][f], "ai_value": tags[i][f],
                                  "text": texts[i][:300]})
            if human[i]["relevance"] == "settling_or_sharing":
                for f in MULTI:
                    if set(human[i][f]) != set(tags[i][f]):
                        diffs.append({"item_id": i, "ai": prov, "field": f, "human": ";".join(sorted(human[i][f])),
                                      "ai_value": ";".join(sorted(tags[i][f])), "text": texts[i][:300]})
    if args.second_ai:
        for d in diffs:
            d["second_ai"] = d.pop("human")
    write_csv(out_dir / "validation_disagreements.csv", diffs,
              ["item_id", "ai", "field", "human", "ai_value", "text"] if not args.second_ai else ["item_id", "ai", "field", "second_ai", "ai_value", "text"])
    md.insert(md.index("## Quote check (every tagged post)"),
              f"Every disagreement ({len(diffs)}) is listed in validation_disagreements.csv for review.\n")
    (out_dir / "validation_report.md").write_text("\n".join(md), encoding="utf-8")
    write_json(out_dir / "validation.json", {"fake": fake, "rater": "second_ai" if args.second_ai else "human", "rater_name": who, "posts": len(human), "targets": {
        "agreement": TARGET_AGREE, "kappa": TARGET_KAPPA}, "results": RESULTS, "disagreements": len(diffs),
        "quote_checks": {p: {"found": a, "not_found": b} for p, (a, b) in quote_stats.items()}})
    print("\n".join(md))
    if fake:
        return
    log_evidence("validation", ", ".join(ai), "", len(human), len(needs_work),
                 f"checked by: {who}; fields below target: {needs_work}; quote checks: {quote_stats}")


if __name__ == "__main__":
    main()
