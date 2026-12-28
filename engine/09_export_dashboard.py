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
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (close_calls, quote_found, TAGGED, CLEAN, CONFIG, EVIDENCE, unsettled, OUT, RAW, ROOT, compute_blockers, rank_checks, load_codebook, now, screened_maybe,  # noqa: E402
                    primary_tags_path, prompt_version, read_csv, read_json, read_jsonl, setup, write_json)

MAX_TEXT = 700
MIN_SOURCE_N = 10
SOURCE_INFO = {
    "splitwise": ("Splitwise", "App Store, India", "Apple's public reviews feed, most recent and most helpful lists"),
    "splitwise_android": ("Splitwise on Android", "Play Store", "Public reviews copied by hand, no names kept"),
    "other_split_apps": ("Other split apps", "App Store, India", "Apple's public reviews feed: Splid, Splittr, tricount and other small apps"),
    "splitkaro": ("SplitKaro", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "google_pay": ("Google Pay", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "phonepe": ("PhonePe", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "paytm": ("Paytm", "App Store, India", "Apple's public reviews feed, most recent reviews"),
    "youtube": ("YouTube comments", "YouTube", "YouTube Data API, public comments, no names kept"),
    "reddit": ("Reddit", "Reddit", "Public threads copied by hand"),
    "social": ("Social posts", "LinkedIn, X and Blind", "Public posts picked and copied by hand, no names kept"),
    "blog": ("Articles", "Web", "Short extracts from public articles, copied by hand"),
}


def label_for(labels, field, value):
    v = labels["values"]
    return v.get(f"{field}.{value}") or v.get(value) or value.replace("_", " ").capitalize()


# Tags that two AIs both had to give (engine/04b_confirm.py). Everything else is one AI's reading.
TWO_AI = {"relevance", "blockers", "group_type", "settle_speed", "metric_bucket", "settle_methods"}
SILENT = {"unknown", "unclear", "na", "not_applicable", "none", "none_mentioned", "not_specific", "not_mentioned"}


def brief_answers(questions, rel, labels, steps):
    """Count the posts behind each answer to the brief's questions, and say how strong that evidence is."""
    as_list = lambda v: v if isinstance(v, list) else [v]  # noqa: E731
    platform = {r["item_id"]: r["c"]["platform"] for r in rel}

    def ids_for(field, values):
        return [r["item_id"] for r in rel if set(as_list(r["tags"][field])) & set(values)]

    def spec_ids(spec):
        if "steps" in spec:
            return [i for s in spec["steps"] for i in steps.get(s, [])]
        if "both" in spec:
            return [r["item_id"] for r in rel if all(set(as_list(r["tags"][f])) - SILENT for f in spec["both"])]
        return ids_for(spec["field"], spec["values"])

    out = []
    for q in questions:
        facts = []
        for spec in q["facts"]:
            if "steps" in spec:
                facts += [{"label": STEP_LABELS[s], "ids": steps.get(s, [])} for s in spec["steps"]]
            else:
                facts += [{"label": label_for(labels, spec["field"], v), "ids": ids_for(spec["field"], [v])} for v in spec["values"]]
        basis = q.get("basis", q["facts"])
        ids = sorted({i for s in basis for i in spec_ids(s)})
        both_ais = all("steps" in s or set(s.get("both", [s.get("field")])) <= TWO_AI for s in basis)
        n, sources = len(ids), len({platform[i] for i in ids})
        strength = "good" if n >= 30 and sources >= 3 and both_ais else "some" if n >= 10 else "weak"
        out.append({"id": q["id"], "question": q["question"], "answer": q["answer"], "unknown": q["unknown"],
                    "facts": [f for f in facts if f["ids"]], "basis_posts": n, "basis_sources": sources,
                    "two_ais": both_ais, "strength": q.get("cap", strength)})
    return out


STEP_LABELS = {"add": "Stuck adding the expense", "split": "Stuck agreeing on the split", "check_amount": "Stuck checking the amount",
               "who_to_pay": "Stuck on who to pay", "ask": "Stuck asking for the money", "pay": "Stuck sending the money",
               "mark_paid": "Stuck marking it as paid"}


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


def parse_log(path):
    """The tables and lists of evidence/AI_EVIDENCE_LOG.md, by heading, so the site and the file can't drift apart."""
    # Links to files only make sense in the file itself, so the site leaves them out.
    files = lambda t: re.sub(r" \((?:`[^`]+`|\[[^\]]+\]\([^)]+\))\)|, \[[^\]]+\]\([^)]+\)", "", t).replace(", and ", " and ", 1 if ", [" in t else 0)
    plain = lambda t: re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", files(t)).replace("**", "").replace("`", "").strip()
    out, name = {}, "steps"
    for line in path.read_text(encoding="utf-8").splitlines() if path.exists() else []:
        if line.startswith("## "):
            name = line[3:].strip()
        elif line.startswith("- "):
            out.setdefault(name, []).append([plain(line[2:])])
        elif line.startswith("|") and not line.startswith("|---"):
            out.setdefault(name, []).append([plain(c) for c in line.strip().strip("|").split("|")])
    return {"steps": out.get("steps", [])[1:], "disagreed": out.get("Where the two AIs disagreed", [])[1:],
            "person": out.get("What a person found", [])[1:], "not_done": [r[0] for r in out.get("What is not done", [])]}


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
    grouped = {a["name"]: a["platform"] for a in read_json(CONFIG / "sources.json")["appstore"]["apps"] if a.get("platform")}
    for f in (RAW / "appstore").glob("*.jsonl"):
        raw_counts[grouped.get(f.stem, f.stem)] += len(read_jsonl(f))
    raw_counts["youtube"] = len(read_jsonl(RAW / "youtube" / "comments.jsonl"))
    by_platform = collections.defaultdict(list)
    for r in corpus:
        by_platform[r["platform"]].append(r)
    maybe = screened_maybe()
    screened_n = sum(len(read_jsonl(f)) for f in CLEAN.glob("screened_*.jsonl"))
    sent_ids = {r["item_id"] for r in corpus if r["prefilter"] in ("always", "keyword_match") or r.get("recall_check") == "1" or r["item_id"] in maybe}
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
                        "url": rows[0]["url"] if rows[0]["source"] in ("app_store", "play_store") and p != "other_split_apps" else ""})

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

    checks = [{"check": c["check"], "top": [label_for(labels, "blockers", b) for b in c["top"]]} for c in rank_checks(rel, codes, omap, MIN_SOURCE_N)]
    late = [r for r in rel if unsettled(r)]
    # The unsettled posts, split by what they show. Labels are not changed here.
    first_read = {x["id"]: x for f in sorted(TAGGED.glob("recheck_late_*.jsonl")) for x in read_jsonl(f)}
    second_read = {x["id"]: x for x in read_json(TAGGED / "recheck_second_late.json")} if (TAGGED / "recheck_second_late.json").exists() else {}
    overdue_ids = [r["item_id"] for r in late if r.get("overdue")]
    app_ids = [r["item_id"] for r in late if r["item_id"] not in overdue_ids and ("app_unreliable" in r["tags"]["blockers"]
               or all(x.get(r["item_id"], {}).get("money") == "paid_unrecorded" for x in (first_read, second_read)))]
    over_7_ids = [r["item_id"] for r in late if r.get("over_7_days")]
    said = {r["item_id"]: [x.get(r["item_id"], {}).get("quote", "") for x in (first_read, second_read)] + [r["tags"]["evidence_quote"]] for r in late}
    over_7_quotes = {i: max((q for q in said[i] if q and quote_found(q, cmap[i]["text"]) is True), key=lambda q: (bool(re.search(r"month|year|week|day|saal|mahin", q, re.I)), len(q))) for i in over_7_ids}
    steps = read_json(OUT / "detective.json")["steps"] if (OUT / "detective.json").exists() else {}
    brief = brief_answers(read_json(CONFIG / "brief_questions.json")["questions"], rel, labels, steps)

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
    play_note = (f"{len(play)} Play Store reviews were copied by hand, {'a set from each star rating' if len(stars) == 5 else 'only ' + ', '.join(stars) + ' star'}, so they do not show the real mix of ratings. The last 79 were all 1 to 3 stars. "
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
        person = read_json(OUT / "human_check.json") if (OUT / "human_check.json").exists() else {"answered": 0, "ids": []}
        limitations.append(f"A person has checked only {person['answered']} posts, including {sum(r['item_id'] in person['ids'] for r in late)} of the {len(late)} unsettled ones. A second AI ({validation['rater_name']}) tagged {validation['posts']} posts without seeing the first AI's answers. Two AIs can make the same mistake, so this shows consistency, not accuracy.")
    helpful = sum(r.get("feed") == "mosthelpful" for r in corpus)
    if helpful:
        limitations.append(f"{helpful} Splitwise reviews come from Apple's \u201cmost helpful\u201d list, which goes back to 2017. Some problems in them may be fixed by now, and they are left out of the happy and unhappy percentages.")
    if pay_apps:
        limitations.append(f"Payment-app reviews almost never mention splitting: {pay_kw} of {pay_all} matched a splitting keyword.")
    abroad = sum(r["prefilter"] == "not_india" and r["source"] == "youtube" for r in corpus)
    picked = sum(r["platform"] in ("social", "blog") for r in corpus)
    if picked:
        limitations.append(f"{picked} social posts and articles were picked and copied by hand, so they add other voices but can\u2019t show how common a problem is.")
    if abroad:
        limitations.append(f"{abroad:,} YouTube comments were set aside because the video is from outside India. A post never has to mention India: we judge by its source. YouTube does not show where a commenter lives, so some who remain may not be in India.")
    per_video = collections.Counter(cmap[r["item_id"]]["url"] for r in rel if cmap[r["item_id"]]["platform"] == "youtube")
    top2 = sum(n for _, n in per_video.most_common(2))
    if per_video and top2 / sum(per_video.values()) >= 0.5:
        limitations.append(f"{top2} of the {sum(per_video.values())} YouTube comments about paying back come from two comedy videos. Most are opinions on splitting a bill, not stories of late payment.")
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
                       "left_out": {k: sum(r["prefilter"] == k and r["item_id"] not in sent_ids for r in corpus) for k in ("not_india", "too_short", "dropped")},
                       "dates": [min((s["date_from"] for s in sources if s["date_from"]), default=""),
                                 max((s["date_to"] for s in sources if s["date_to"]), default="")]},
        "checks": {"screened": {"read": screened_n, "maybe": len(maybe), "found": sum(r["item_id"] in maybe for r in rel)},
                   "recall": {"checked": len(recall), "relevant": recall_rel, "dropped_total": dropped_total},
                   "quotes": {"found": q_found, "not_found": q_missing},
                   "low_confidence": sum(r["tags"]["confidence"] == "low" for r in rel)},
        "opportunities": {"scores": score_rows, "blockers": blocker_rows, "platforms_counted": platforms_counted,
                          "min_posts_per_platform": MIN_SOURCE_N, "checks": checks,
                          "formula": "proof of overdue money first, then share x pain; no judged weights"},
        "codebook": {"version": cb.get("version"), "fields": fields},
        "brief": brief, "themes": read_json(CONFIG / "theme_review.json")["themes"],
        "compare": read_json(OUT / "opportunities.json") if (OUT / "opportunities.json").exists() else None,
        "human_check": read_json(OUT / "human_check.json") if (OUT / "human_check.json").exists() else None,
        "recheck": read_json(OUT / "recheck.json") if (OUT / "recheck.json").exists() else None,
        "app_use": {k: {s: [r["item_id"] for r in rows if r.get("app_use", {}).get("kind") == k and r["app_use"]["step"] == s]
                        for s in ("add", "split", "check", "who", "pay", "record", "na")} for k in ("need", "benefit")},
        "late": {"over_7_ids": over_7_ids, "over_7_quotes": over_7_quotes, "overdue_ids": overdue_ids, "app_ids": app_ids,
                 "unclear_ids": [r["item_id"] for r in late if r["item_id"] not in overdue_ids + app_ids],
                 "ids": [r["item_id"] for r in late], "written_by_ower": sum(r["tags"]["speaker_role"] == "owes" for r in late),
                 "fast_ids": [r["item_id"] for r in rel if r["tags"]["settle_speed"] == "fast_within_week"],
                 "no_speed": sum(r["tags"]["settle_speed"] == "unclear" for r in rel),
                 # Lending to a friend is not a shared expense, so it is shown but not counted. Only the first AI read these.
                 "loan_ids": [r["item_id"] for r in rows if r["tags"]["relevance"] == "not_relevant" and r["tags"]["other_topic"] == "personal_loan"]},
        "close_calls": {**({k: v for k, v in read_json(TAGGED / "close_calls_third.json").items() if k != "posts"} if (TAGGED / "close_calls_third.json").exists() else {}),
                        "posts": list(close_calls().values())},
        "survey": read_json(OUT / "survey.json") if (OUT / "survey.json").exists() else None,
        "interviews": [r for r in (read_csv(ROOT / "research" / "interviews.csv") if (ROOT / "research" / "interviews.csv").exists() else [])
                       if r["ok_to_publish"].strip().lower() == "yes"],
        "quote_check": read_json(OUT / "quote_check.json") if (OUT / "quote_check.json").exists() else None,
        "hypotheses": hyp_out, "validation": validation,
        "evidence_log": read_csv(EVIDENCE / "evidence_log.csv") if (EVIDENCE / "evidence_log.csv").exists() else [],
        "ai_log": parse_log(EVIDENCE / "AI_EVIDENCE_LOG.md"),
        "decisions": parse_decisions(EVIDENCE / "decisions.md"), "limitations": limitations,
    }

    kept_calls = close_calls()
    posts = []
    for r in rows:
        c = r["c"]
        text = c["text"]
        posts.append({"id": r["item_id"], "platform": c["platform"], "source": c["source"], "url": c["url"],
                      "date": c["date"], "rating": int(c["rating"]) if c.get("rating") else None,
                      "context": c.get("context", ""), "text": text[:MAX_TEXT], "truncated": len(text) > MAX_TEXT,
                      "lang": c.get("lang_hint", ""), "recall_check": c.get("recall_check") == "1",
                      "feed": c.get("feed", ""), "quote_ok": r.get("quote_ok"), "model": r.get("model"), "tags": r["tags"]})

    write_json(out / "meta.json", meta)
    english = read_json(TAGGED / "translations.json") if (TAGGED / "translations.json").exists() else {}
    for p in posts:
        if (p["tags"]["relevance"] == "settling_or_sharing" or p["id"] in kept_calls) and (tr := english.get(p["id"])):
            p.update({k: v for k, v in (("english", tr["text"]), ("english_title", "" if tr["title"].replace("Video title: ", "")[:25] == p["context"].replace("Video title: ", "")[:25] else tr["title"]), ("written_in", tr["language"])) if tr["text"] and v})
    write_json(out / "posts.json", posts)
    if (OUT / "detective.json").exists() and not fake:
        write_json(out / "detective.json", read_json(OUT / "detective.json"))
    if (OUT / "causes.json").exists() and not fake:
        write_json(out / "causes.json", read_json(OUT / "causes.json"))
    size = sum(f.stat().st_size for f in out.glob("*.json")) / 1024
    print(f"Exported {len(posts)} tagged posts ({len(rel)} about settling) and the research meta "
          f"to {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out} ({size:.0f} KB)."
          + ("  FAKE DATA: layout preview only, never publish." if fake else ""))
    if not tag_rows:
        print("No tags yet: the dashboard will show the collected data and say tagging has not run.")


if __name__ == "__main__":
    main()
