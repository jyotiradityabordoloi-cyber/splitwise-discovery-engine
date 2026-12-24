"""Step 9: package the research for the dashboard (static JSON the website reads; nothing runs on a server).

Run:  python engine/09_export_dashboard.py
Output: dashboard/public/data/meta.json   - sources, funnel, tag definitions, questions, hypotheses,
                                            opportunity scores, accuracy checks, evidence log, decisions
        dashboard/public/data/posts.json  - every tagged post with its tags, verified quote and source link

Works before tagging too: the dashboard then shows the collected data and says tagging has not run.
Fake (mock) tags are refused; --allow-fake exports them for a layout preview with a FAKE banner on every page.
"""
import argparse
import collections
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, CONFIG, EVIDENCE, OUT, RAW, ROOT, compute_blockers, load_codebook, now,  # noqa: E402
                    primary_tags_path, prompt_version, read_csv, read_json, read_jsonl, setup, write_json)

MAX_TEXT = 700
MIN_SOURCE_N = 10
SOURCE_INFO = {
    "splitwise": ("Splitwise", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "splitwise_android": ("Splitwise on Android", "Play Store", "Public reviews copied by hand, no names kept"),
    "splitkaro": ("SplitKaro", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "google_pay": ("Google Pay", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "phonepe": ("PhonePe", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "paytm": ("Paytm", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "youtube": ("YouTube comments", "YouTube", "YouTube Data API, public comments, no names kept"),
    "reddit": ("Reddit", "Reddit", "Public threads copied by hand"),
    "blog": ("Blogs", "Web", "Public articles copied by hand"),
}


def label_for(labels, field, value):
    v = labels["values"]
    return v.get(f"{field}.{value}") or v.get(value) or value.replace("_", " ").capitalize()


def parse_decisions(path):
    rows = []
    if not path.exists():
        return rows
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.startswith("| 20"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 4:
            rows.append({"date": cells[0], "decision": cells[1], "why": cells[2], "evidence": cells[3]})
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tags", help="tags file (default: PRIMARY_PROVIDER in .env, else the first that exists)")
    ap.add_argument("--out-dir", help="default dashboard/public/data")
    ap.add_argument("--validation", help="validation.json (default outputs/validation.json)")
    ap.add_argument("--allow-fake", action="store_true", help="export mock tags for a layout preview (FAKE banner)")
    args = ap.parse_args()
    setup()
    out = Path(args.out_dir) if args.out_dir else ROOT / "dashboard" / "public" / "data"
    out.mkdir(parents=True, exist_ok=True)

    cb = load_codebook()
    labels = read_json(CONFIG / "labels.json")
    omap = read_json(CONFIG / "opportunity_map.json")["blockers"]
    questions = read_json(CONFIG / "questions.json")["questions"]
    hypotheses = read_json(CONFIG / "hypotheses.json")["hypotheses"]
    corpus = read_csv(CLEAN / "corpus.csv")
    cmap = {r["item_id"]: r for r in corpus}

    tags_path = Path(args.tags) if args.tags else primary_tags_path()
    tag_rows = [t for t in read_jsonl(tags_path) if t["item_id"] in cmap]
    fake = any(t.get("model") == "MOCK" for t in tag_rows)
    if fake and not args.allow_fake:
        raise SystemExit("These are FAKE (mock) tags. Not exported. Use --allow-fake only for a local layout preview.")

    # Collection ------------------------------------------------------------------
    raw_counts = collections.Counter()
    for f in (RAW / "appstore").glob("*.jsonl"):
        raw_counts[f.stem] = len(read_jsonl(f))
    raw_counts["youtube"] = len(read_jsonl(RAW / "youtube" / "comments.jsonl"))
    by_platform = collections.defaultdict(list)
    for r in corpus:
        by_platform[r["platform"]].append(r)
    sent_ids = {r["item_id"] for r in corpus if r["prefilter"] in ("always", "keyword_match") or r.get("recall_check") == "1"}
    tagged_by = collections.defaultdict(collections.Counter)
    for t in tag_rows:
        tagged_by[cmap[t["item_id"]]["platform"]][t["tags"]["relevance"]] += 1
    sources = []
    for p, rows in sorted(by_platform.items(), key=lambda kv: -len(kv[1])):
        name, where, access = SOURCE_INFO.get(p, (p.capitalize(), rows[0]["source"], "Public source"))
        dates = sorted(r["date"] for r in rows if r["date"])
        tb = tagged_by[p]
        sources.append({"platform": p, "name": name, "where": where, "access": access,
                        "collected": raw_counts.get(p) or len(rows), "after_cleaning": len(rows),
                        "keyword_match": sum(r["prefilter"] in ("always", "keyword_match") for r in rows),
                        "sent_to_ai": sum(r["item_id"] in sent_ids for r in rows),
                        "tagged": sum(tb.values()), "about_settling": tb["settling_or_sharing"],
                        "app_other_topic": tb["sharing_app_other"], "not_relevant": tb["not_relevant"],
                        "date_from": dates[0] if dates else "", "date_to": dates[-1] if dates else "",
                        "url": rows[0]["url"] if rows[0]["source"] in ("app_store", "play_store") else ""})

    # Tags --------------------------------------------------------------------------
    rows = [{**t, "c": cmap[t["item_id"]]} for t in tag_rows]
    rel = [r for r in rows if r["tags"]["relevance"] == "settling_or_sharing"]
    codes = [c for f in cb["fields"] if f["name"] == "blockers" for c in f["values"]]
    blocker_rows, score_rows, platforms_counted, blocker_ids = compute_blockers(rel, codes, omap, MIN_SOURCE_N)
    for s in score_rows:
        s.pop("raw", None)
        s["label"] = label_for(labels, "blockers", s["blocker"])
        s["why"] = omap.get(s["blocker"], {}).get("why", "")
        s["ids"] = blocker_ids[s["blocker"]]
    for b in blocker_rows:
        b["label"] = label_for(labels, "blockers", b["blocker"])

    recall = [r for r in rows if r["c"].get("recall_check") == "1"]
    recall_rel = sum(r["tags"]["relevance"] == "settling_or_sharing" for r in recall)
    dropped_total = sum(r["prefilter"] == "dropped" for r in corpus)
    q_found = sum(t.get("quote_ok") is True for t in tag_rows)
    q_missing = sum(t.get("quote_ok") is False for t in tag_rows)

    # Hypotheses: count the posts that bear on each; the status stays the researcher's ---------------
    hyp_out = []
    for h in hypotheses:
        tests, all_ids = [], set()
        for test in h["tests"]:
            base = rows if test["field"] == "other_topic" else rel
            ids = []
            for r in base:
                v = r["tags"][test["field"]]
                if (set(v) if isinstance(v, list) else {v}) & set(test["values"]):
                    ids.append(r["item_id"])
            all_ids.update(ids)
            tests.append({**test, "labels": [label_for(labels, test["field"], v) for v in test["values"]],
                          "posts": len(ids), "base": len(base), "base_name": "all tagged posts" if base is rows else "posts about settling",
                          "ids": ids})
        hyp_out.append({**h, "tests": tests, "evidence_posts": len(all_ids)})

    # Tag definitions for the dashboard's labels and tooltips --------------------------------------
    fields = []
    for f in cb["fields"]:
        fields.append({"name": f["name"], "kind": f["kind"], "label": labels["fields"].get(f["name"], f["name"]),
                       "question": f.get("question", ""),
                       "values": [{"value": v, "label": label_for(labels, f["name"], v), "definition": d}
                                  for v, d in f["values"].items()]})

    validation = None
    vpath = Path(args.validation) if args.validation else OUT / "validation.json"
    if vpath.exists():
        v = read_json(vpath)
        if not v.get("fake") or args.allow_fake:
            validation = v

    pay_apps = [s for s in sources if s["platform"] in ("google_pay", "phonepe", "paytm")]
    pay_kw = sum(s["keyword_match"] for s in pay_apps)
    pay_all = sum(s["after_cleaning"] for s in pay_apps)
    play = [r for r in corpus if r["source"] == "play_store"]
    stars = sorted({str(r["rating"]) for r in play})
    play_note = (f"{len(play)} Play Store reviews were copied by hand, {'a set from each star rating' if len(stars) == 5 else 'only ' + ', '.join(stars) + ' star'}, so they do not show the real mix of ratings. "
                 "The Play Store does not say where a reviewer lives, so some may not be in India." if play else
                 "App Store reviews come from iPhone users only. Most people in India use Android, and Play Store reviews are not included.")
    limitations = [
        play_note,
        "Public posts lean towards complaints and towards people who are owed money. People who settle fast rarely post.",
        "Every tag is an AI reading of a post. Each one links to its post so it can be checked."
        + ("" if validation else " The accuracy check has not been run yet."),
    ]
    if validation and validation.get("rater") == "second_ai":
        if tags_path.name == "tags_confirmed.jsonl":
            both = sum("first_ai" in t for t in tag_rows)
            limitations.append(f"The first AI counted too many posts as being about settling, so a second AI read all {both} of them. Only the {len(rel)} posts both agreed on are counted, and a reason counts only if both gave it. The agreement table compares the two before this step.")
        limitations.append(f"No person has checked the tags. A second AI ({validation['rater_name']}) tagged {validation['posts']} posts without seeing the first AI's answers. Two AIs can make the same mistake, so this shows consistency, not accuracy.")
    if pay_apps:
        limitations.append(f"Payment-app reviews almost never mention splitting: {pay_kw} of {pay_all} matched a splitting keyword.")
    abroad = sum(r["prefilter"] == "not_india" and r["source"] == "youtube" for r in corpus)
    if abroad:
        limitations.append(f"{abroad:,} YouTube comments were set aside because the video is from outside India. YouTube does not show where a commenter lives, so some who remain may not be in India.")
    # a blocker that rests mostly on one video is one audience's reaction, not a pattern
    names = read_json(CONFIG / "labels.json")
    by_blocker = collections.defaultdict(collections.Counter)
    for r in rel:
        for b in r["tags"]["blockers"]:
            by_blocker[b][cmap[r["item_id"]]["url"] if cmap[r["item_id"]]["platform"] == "youtube" else ""] += 1
    for b, c in by_blocker.items():
        total, top = sum(c.values()), max((n for u, n in c.items() if u), default=0)
        if total >= 5 and top / total >= 0.5:
            label = next((v[b] for v in names.values() if isinstance(v, dict) and b in v), b)
            limitations.append(f"\u201c{label}\u201d rests on one video: {top} of its {total} posts are comments on it, so treat it as weak evidence.")

    models = sorted({t.get("model") or "" for t in tag_rows})
    pvs = sorted({t.get("prompt_version") or "" for t in tag_rows})
    meta = {
        "generated_at": now(), "fake": fake, "status": "tagged" if tag_rows else "collected_only",
        "tagging": {"file": tags_path.name if tag_rows else "", "models": models, "prompt_versions": pvs,
                    "current_prompt_version": prompt_version(cb), "codebook_version": cb.get("version"),
                    "tagged": len(tag_rows), "relevant": len(rel),
                    "app_other_topic": sum(r["tags"]["relevance"] == "sharing_app_other" for r in rows),
                    "not_relevant": sum(r["tags"]["relevance"] == "not_relevant" for r in rows),
                    "to_tag": len(sent_ids)},
        "collection": {"sources": sources, "collected": sum(s["collected"] for s in sources),
                       "after_cleaning": len(corpus), "sent_to_ai": len(sent_ids),
                       "dates": [min((s["date_from"] for s in sources if s["date_from"]), default=""),
                                 max((s["date_to"] for s in sources if s["date_to"]), default="")]},
        "checks": {"recall": {"checked": len(recall), "relevant": recall_rel, "dropped_total": dropped_total},
                   "quotes": {"found": q_found, "not_found": q_missing},
                   "low_confidence": sum(r["tags"]["confidence"] == "low" for r in rel)},
        "opportunities": {"scores": score_rows, "blockers": blocker_rows, "platforms_counted": platforms_counted,
                          "min_posts_per_platform": MIN_SOURCE_N,
                          "formula": "bias-adjusted share × (pain ÷ 3) × product influence × fit with the brief's rules, scaled so the top is 100"},
        "codebook": {"version": cb.get("version"), "fields": fields},
        "questions": questions, "hypotheses": hyp_out, "validation": validation,
        "evidence_log": read_csv(EVIDENCE / "evidence_log.csv") if (EVIDENCE / "evidence_log.csv").exists() else [],
        "decisions": parse_decisions(EVIDENCE / "decisions.md"), "limitations": limitations,
    }

    posts = []
    for r in rows:
        c = r["c"]
        text = c["text"]
        posts.append({"id": r["item_id"], "platform": c["platform"], "source": c["source"], "url": c["url"],
                      "date": c["date"], "rating": int(c["rating"]) if c.get("rating") else None,
                      "context": c.get("context", ""), "text": text[:MAX_TEXT], "truncated": len(text) > MAX_TEXT,
                      "lang": c.get("lang_hint", ""), "recall_check": c.get("recall_check") == "1",
                      "quote_ok": r.get("quote_ok"), "model": r.get("model"), "tags": r["tags"]})

    write_json(out / "meta.json", meta)
    write_json(out / "posts.json", posts)
    if (OUT / "detective.json").exists() and not fake:
        write_json(out / "detective.json", read_json(OUT / "detective.json"))
    size = sum(f.stat().st_size for f in out.glob("*.json")) / 1024
    print(f"Exported {len(posts)} tagged posts ({len(rel)} about settling) and the research meta "
          f"to {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out} ({size:.0f} KB)."
          + ("  FAKE DATA: layout preview only, never publish." if fake else ""))
    if not tag_rows:
        print("No tags yet: the dashboard will show the collected data and say tagging has not run.")


if __name__ == "__main__":
    main()
