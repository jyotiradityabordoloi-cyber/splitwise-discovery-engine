"""Step 4b: keep only what two AIs agree on.

Run:  python engine/04b_confirm.py second_ai_file.json [more files...]
      Posts confirmed in an earlier run are kept as they are, so only new posts need a second reading.
Needs: data/tagged/tags_gemini.jsonl, and json lists of tags by a second AI that did not see the first one's answers
Output: data/tagged/tags_confirmed.jsonl (the analysis and dashboard use it when it exists)

The first AI counts too many posts as being about settling. So a post counts only if the second AI also says so, and a
reason counts only if both gave it. Where they differ on another tag, the tag becomes "unknown" or "unclear".
Posts the first AI called off topic are not read again, so a few real ones may be missed. No person has checked these tags.
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CONFIG, TAGGED, log_evidence, read_json, read_jsonl, setup  # noqa: E402

FALLBACK = {"group_type": "unknown", "settle_speed": "unclear", "metric_bucket": "not_applicable"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    args = ap.parse_args()
    setup()
    second = {x["item_id"]: x for f in args.files for x in read_json(Path(f))}
    rows, kept, removed, unread = read_jsonl(TAGGED / "tags_gemini.jsonl"), 0, 0, []
    earlier = {r["item_id"]: r for r in read_jsonl(TAGGED / "tags_confirmed.jsonl") if "first_ai" in r}
    rows = [earlier.get(r["item_id"], r) for r in rows]
    for r in rows:
        if r["item_id"] in earlier:
            continue
        t = r["tags"]
        if t["relevance"] != "settling_or_sharing":
            continue
        x = second.get(r["item_id"])
        if x is None:
            unread.append(r["item_id"])
            continue
        r["first_ai"] = {k: t[k] for k in ("relevance", "blockers", *FALLBACK, "settle_methods")}
        if x["relevance"] != "settling_or_sharing":
            t["relevance"], t["blockers"] = x["relevance"], []
            removed += 1
            continue
        kept += 1
        t["blockers"] = [b for b in t["blockers"] if b in x["blockers"]]
        t["settle_methods"] = [m for m in t["settle_methods"] if m in x["settle_methods"]] or ["unknown"]
        for f, v in FALLBACK.items():
            if t[f] != x[f]:
                t[f] = v
    aside = read_json(CONFIG / "set_aside.json")["posts"]  # taken out after reading; the labels stay in the file, so this can be undone
    for r in rows:
        if r["item_id"] in aside:
            r["tags"]["relevance"], r["set_aside"] = "not_relevant", aside[r["item_id"]]
    if unread:
        raise SystemExit(f"{len(unread)} settling posts have no second reading yet. Nothing was saved.")
    (TAGGED / "tags_confirmed.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows), encoding="utf-8")
    print(f"{kept + removed} new settling posts read by both AIs: {kept} confirmed, {removed} removed")
    log_evidence("confirm_with_second_ai", "Claude (second reader, blind)", "", kept + removed, kept,
                 f"removed={removed}; a reason counts only if both AIs gave it; not checked by a person")


if __name__ == "__main__":
    main()
