"""Step 5: ask the AI what the current tags MISS (new themes), so the tag list can grow from the data.

Run after a first tagging pass:  python engine/05_discover_themes.py
Output: outputs/theme_suggestions.md  -> YOU review it, decide what to add to config/codebook.json,
        change the codebook version, and note the decision in evidence/decisions.md.
"""
import argparse
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, OUT, PROMPTS, PROVIDERS, TAGGED, load_codebook,  # noqa: E402
                    log_evidence, parse_json_loose, quote_found, read_csv, read_jsonl, render_codebook, setup,
                    short_hash, write_json)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--provider", choices=["gemini", "groq"], default="gemini")
    ap.add_argument("--tags", help="tags file (default data/tagged/tags_<provider>.jsonl)")
    ap.add_argument("--n", type=int, default=150)
    args = ap.parse_args()
    setup()

    cb = load_codebook()
    tags = read_jsonl(args.tags or TAGGED / f"tags_{args.provider}.jsonl")
    corpus = {r["item_id"]: r for r in read_csv(CLEAN / "corpus.csv")}
    relevant = [t for t in tags if t["tags"]["relevance"] == "settling_or_sharing" and t["item_id"] in corpus]
    if not relevant:
        raise SystemExit("No relevant tagged posts yet. Run engine/04_tag.py first.")
    # Posts the tags struggled with go first, then a random fill.
    hard = [t for t in relevant if "other" in t["tags"]["blockers"] or t["tags"]["new_theme_suggestion"]
            or t["tags"]["confidence"] == "low"]
    rest = [t for t in relevant if t not in hard]
    random.Random(11).shuffle(rest)
    sample = (hard + rest)[: args.n]

    posts = [{"id": t["item_id"], "text": corpus[t["item_id"]]["text"][:800],
              "tags": {k: v for k, v in t["tags"].items() if k not in ("evidence_quote", "unmet_need")}}
             for t in sample]
    system = (PROMPTS / "theme_discovery.md").read_text(encoding="utf-8")
    user = ("CURRENT TAG LIST:\n" + render_codebook(cb) + "\n\nPOSTS WITH THEIR CURRENT TAGS:\n"
            + json.dumps(posts, ensure_ascii=False))
    generate = PROVIDERS[args.provider]
    text, meta = generate(system, user)
    result = parse_json_loose(text)

    lines = ["# Theme suggestions from the AI (to review by a human)", "",
             f"Model: {meta.get('model')}. Posts reviewed: {len(sample)} ({len(hard)} were hard cases).", "",
             "Check each suggestion: Is it real? Is it different from an existing tag? Does it matter for the 7-day metric?",
             "Add the ones you accept to config/codebook.json, change its version, and re-run tagging.", ""]
    ids = {p["id"] for p in posts}
    for th in result.get("proposed_themes", []):
        sup = [i for i in th.get("supporting_ids", []) if i in ids]
        quote_ok = any(quote_found(th.get("example_quote", ""), corpus[i]["text"]) for i in sup) if sup else False
        lines += [f"## {th.get('name')}  (field: {th.get('field')})", "",
                  f"- Definition: {th.get('definition')}",
                  f"- Why it matters: {th.get('why_it_matters')}",
                  f"- Supporting posts found in the sample: {len(sup)} of {len(th.get('supporting_ids', []))} claimed",
                  f"- Example quote{'' if quote_ok else ' (NOT found word-for-word - check it)'}: \"{th.get('example_quote')}\"",
                  f"- Post ids: {', '.join(sup[:10])}", ""]
    if result.get("tags_to_split"):
        lines += ["## Tags the AI suggests splitting", ""]
        lines += [f"- {s.get('tag')} -> {s.get('suggested_split')}: {s.get('reason')}" for s in result["tags_to_split"]]
        lines.append("")
    if result.get("rarely_useful_tags"):
        lines += ["## Tags that were rarely useful", "", ", ".join(result["rarely_useful_tags"]), ""]
    (OUT / "theme_suggestions.md").write_text("\n".join(lines), encoding="utf-8")
    write_json(OUT / "theme_suggestions.json", result)
    print("\n".join(lines))
    log_evidence("theme_discovery", f"{args.provider}:{meta.get('model')}",
                 short_hash(system, 8), len(sample), len(result.get("proposed_themes", [])),
                 "AI proposed new themes; human review pending (see outputs/theme_suggestions.md)")


if __name__ == "__main__":
    main()
