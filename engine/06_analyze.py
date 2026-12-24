"""Step 6: count, compare and score. Turns tags into findings and an opportunity scorecard.

Run:  python engine/06_analyze.py
Output (outputs/):
  summary.md            - all the tables, in plain language
  blockers.csv          - each blocker: how common, bias-adjusted, pain, complaint vs non-complaint
  opportunity_scores.csv- blockers ranked by frequency x pain x product influence x fit with constraints
  quotes_by_theme.md    - verified quotes for each top blocker (every quote checked against the post)
  summary.json          - key numbers for a dashboard
"""
import argparse
import collections
import itertools
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, CONFIG, OUT, compute_blockers, field_map, load_codebook, log_evidence, md_table, pct,  # noqa: E402
                    primary_tags_path, rank_checks, read_csv, read_json, read_jsonl, setup, write_csv, write_json)

MIN_SOURCE_N = 10  # a platform needs at least this many relevant posts to count in the bias-adjusted share


def dist(rows, field, multi=False):
    c = collections.Counter()
    for r in rows:
        v = r["tags"][field]
        if multi:
            c.update(v or ["(nothing tagged)"])
        else:
            c[v] += 1
    return c


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tags", help="tags file (default: PRIMARY_PROVIDER in .env, else the first that exists)")
    ap.add_argument("--out-dir", help="where to write results (default outputs/)")
    args = ap.parse_args()
    setup()
    out_dir = Path(args.out_dir) if args.out_dir else OUT
    out_dir.mkdir(parents=True, exist_ok=True)

    cb = load_codebook()
    fm = field_map(cb)
    omap = read_json(CONFIG / "opportunity_map.json")["blockers"]
    corpus = read_csv(CLEAN / "corpus.csv")
    cmap = {r["item_id"]: r for r in corpus}
    recall_ids = {r["item_id"] for r in corpus if r.get("recall_check") == "1"}
    tags_path = Path(args.tags) if args.tags else primary_tags_path()
    tag_rows = read_jsonl(tags_path)
    rows = []
    for t in tag_rows:
        c = cmap.get(t["item_id"])
        if c:
            rows.append({**t, "c": c})
    if not rows:
        raise SystemExit(f"No tagged posts found in {tags_path.name}. Run engine/04_tag.py first.")
    fake = any(r.get("model") == "MOCK" for r in rows)
    md = []
    if fake:
        md += ["# FAKE DATA - TEST RUN ONLY. These numbers mean nothing.", ""]
    md += ["# Discovery engine: findings", "",
           f"Tagged posts: {len(rows)}. Models: {sorted({r['model'] for r in rows})}. "
           f"Prompt versions: {sorted({r['prompt_version'] for r in rows})}.", ""]

    # 1. Funnel -----------------------------------------------------------------
    tagged_by = collections.defaultdict(collections.Counter)
    for r in rows:
        tagged_by[r["c"]["platform"]][r["tags"]["relevance"]] += 1
    collected = collections.Counter(r["platform"] for r in corpus)
    sent = collections.Counter(r["platform"] for r in corpus
                               if r["prefilter"] in ("always", "keyword_match") or r["item_id"] in recall_ids)
    funnel = []
    for p in sorted(collected):
        tb = tagged_by[p]
        funnel.append([p, collected[p], sent[p], sum(tb.values()), tb["settling_or_sharing"],
                       tb["sharing_app_other"], tb["not_relevant"]])
    md += ["## 1. From collected posts to relevant posts", "",
           md_table(["platform", "collected", "sent to AI", "tagged", "about settling", "app, other topic",
                     "not relevant"], funnel), ""]

    # 2. Keyword filter check -----------------------------------------------------
    rc = [r for r in rows if r["item_id"] in recall_ids]
    rc_rel = sum(r["tags"]["relevance"] == "settling_or_sharing" for r in rc)
    dropped_total = sum(1 for r in corpus if r["prefilter"] == "dropped")
    md += ["## 2. Did the free keyword filter throw away useful posts?", "",
           f"Random sample of dropped posts checked by the AI: {len(rc)}. Found relevant: {rc_rel} ({pct(rc_rel, len(rc))}).",
           f"Estimated relevant posts missed among all {dropped_total} dropped posts: about "
           f"{round(dropped_total * rc_rel / len(rc)) if rc else '-'}.", ""]

    # 3. Loud topics that are not about settling ---------------------------------------
    app_rows = [r for r in rows if r["c"]["source"] in ("app_store", "play_store")]
    loud = dist([r for r in app_rows if r["tags"]["relevance"] == "sharing_app_other"], "other_topic")
    md += ["## 3. Loud topics in app reviews that are NOT about settling (complaint bias)", "",
           md_table(["topic", "posts", "share of all tagged app reviews"],
                    [[k, v, pct(v, len(app_rows))] for k, v in loud.most_common()]), ""]

    # 4. Blockers ------------------------------------------------------------------
    rel = [r for r in rows if r["tags"]["relevance"] == "settling_or_sharing"]
    R = len(rel)
    md += [f"## 4. What keeps money unsettled ({R} posts about settling)", ""]
    if R == 0:
        md += ["No relevant posts yet."]
    blocker_rows, score_rows, big_sources, _ids = compute_blockers(rel, list(fm["blockers"]["values"]), omap, MIN_SOURCE_N)
    blocker_rows.sort(key=lambda x: -x["posts"])
    write_csv(out_dir / "blockers.csv", blocker_rows, list(blocker_rows[0].keys()) if blocker_rows else ["blocker"])
    md += [md_table(["blocker", "posts", "share", "bias-adjusted", "avg pain (0-3)", "in complaints",
                     "in non-complaints", "top group", "bucket"],
                    [[b["blocker"], b["posts"], pct(b["share"], 1), pct(b["bias_adjusted_share"], 1), b["avg_pain"],
                      pct(b["share_in_complaints"], 1) if b["share_in_complaints"] != "" else "-",
                      pct(b["share_in_non_complaints"], 1) if b["share_in_non_complaints"] != "" else "-",
                      b["top_group"], b["bucket"]] for b in blocker_rows if b["posts"]]), "",
           f"Bias-adjusted share = average of each platform's share (each app, YouTube, Reddit...), so one loud "
           f"platform can't dominate. Sources with fewer than {MIN_SOURCE_N} posts are pooled into one group. Groups counted: {sorted(big_sources) or 'none yet'} "
           "When only one group counts, it equals the plain share.", ""]

    # 5. Opportunity scorecard -------------------------------------------------------
    write_csv(out_dir / "opportunity_scores.csv", score_rows,
              ["blocker", "evidence", "late_posts", "score_0_100", "posts", "bias_adjusted_share", "avg_pain", "influence", "allowed", "bucket",
               "small_sample"])
    md += ["## 5. Opportunity scorecard", "",
           "Proof of overdue money comes first, because the goal is settling within 7 days. linked = 3+ overdue posts from 2+ sources, "
           "hint = 1 or more overdue posts, unproven = none. The score only orders blockers within a level.", "",
           "Score = bias-adjusted share x (pain / 3) x product influence x fit with constraints, scaled so the top = 100. "
           "Influence and fit are our judgement from Part 2 (config/opportunity_map.json).", "",
           md_table(["rank", "blocker", "overdue money", "overdue posts", "score", "posts", "bias-adj share", "pain", "influence", "fit", "bucket", "note"],
                    [[i + 1, s["blocker"], s["evidence"], len(s["overdue_ids"]), s["score_0_100"], s["posts"], pct(s["bias_adjusted_share"], 1), s["avg_pain"],
                      s["influence"], s["allowed"], s["bucket"], "small sample" if s["small_sample"] else ""]
                     for i, s in enumerate(score_rows) if s["posts"]]), ""]

    md += ["### Does the ranking hold up?", "", md_table(["assumption", "first", "second", "third"],
           [[c["check"]] + (c["top"] + ["-"] * 3)[:3] for c in rank_checks(rel, list(fm["blockers"]["values"]), omap, MIN_SOURCE_N)]), ""]

    # 6. Patterns by group ------------------------------------------------------------
    def section(title, field, multi=False, base=rel):
        d = dist(base, field, multi)
        return [f"### {title}", "", md_table(["value", "posts", "share"],
                                             [[k, v, pct(v, len(base))] for k, v in d.most_common()]), ""]
    md += ["## 6. Who, where and how", ""]
    md += section("Group type", "group_type")
    md += section("Group size", "group_size")
    md += section("Amount", "amount")
    md += section("Metric bucket (Part 2)", "metric_bucket")
    md += section("How people settled", "settle_methods", multi=True)
    md += section("Recorded in the app?", "recorded_in_app")
    md += section("Writer's role", "speaker_role")
    md += section("Trust in the numbers", "trust_signals", multi=True)
    md += section("Talk outside the app", "off_app_talk", multi=True)
    md += section("Why people add shared expenses", "add_reasons", multi=True)
    md += section("Workarounds outside the app", "workarounds", multi=True)
    md += section("What people ask for", "requested_solutions", multi=True)
    md += ["Note: reminders and in-app payment are outside the project's constraints. Look for the need behind them.", ""]

    groups = [g for g, _ in dist(rel, "group_type").most_common() if g != "unknown"][:5]
    buckets = list(fm["metric_bucket"]["values"])
    xt = []
    for g in groups:
        gr = [r for r in rel if r["tags"]["group_type"] == g]
        xt.append([g, len(gr)] + [pct(sum(r["tags"]["metric_bucket"] == b for r in gr), len(gr)) for b in buckets])
    md += ["### Metric bucket by group type", "", md_table(["group", "posts"] + buckets, xt), ""]
    speeds = ["fast_within_week", "slow_over_week", "never_or_still_open"]
    for title, field in (("group type", "group_type"), ("group size", "group_size"), ("amount", "amount")):
        rows_x = []
        for v, _ in dist(rel, field).most_common():
            if v == "unknown":
                continue
            gr = [r for r in rel if r["tags"][field] == v and r["tags"]["settle_speed"] in speeds]
            if gr:
                rows_x.append([v, len(gr)] + [pct(sum(r["tags"]["settle_speed"] == s for r in gr), len(gr)) for s in speeds])
        md += [f"### Settle speed by {title} (posts that state a speed)", "",
               md_table([field, "posts"] + speeds, rows_x) if rows_x else "Not enough data yet.", ""]

    # 7. Quiet settlers vs slow settlers --------------------------------------------------
    fast = [r for r in rel if r["tags"]["settle_speed"] == "fast_within_week" or r["tags"]["metric_bucket"] == "settled_fast"]
    slow = [r for r in rel if r["tags"]["settle_speed"] in ("slow_over_week", "never_or_still_open")]
    comp = []
    for field, multi in (("settle_methods", True), ("trust_signals", True), ("off_app_talk", True), ("group_type", False)):
        df, ds = dist(fast, field, multi), dist(slow, field, multi)
        for k in sorted(set(df) | set(ds)):
            if df[k] + ds[k] >= 3:
                comp.append([field, k, pct(df[k], len(fast)), pct(ds[k], len(slow))])
    md += ["## 7. What fast settlers do differently (the quiet side)", "",
           f"Fast: {len(fast)} posts. Slow or never: {len(slow)} posts. Public posts under-represent fast settlers, "
           "so treat this as a lead for the interviews, not a conclusion.", "",
           md_table(["field", "value", "fast settlers", "slow settlers"], comp) if comp else "Not enough data yet.", ""]

    # 8. Blockers that appear together ----------------------------------------------------
    pairs = collections.Counter()
    for r in rel:
        for a, b in itertools.combinations(sorted(set(r["tags"]["blockers"])), 2):
            pairs[(a, b)] += 1
    md += ["## 8. Blockers that appear together", "",
           md_table(["blocker A", "blocker B", "posts"], [[a, b, n] for (a, b), n in pairs.most_common(10)])
           if pairs else "None yet.", ""]

    # 9. Data quality -------------------------------------------------------------------
    q_true = sum(r["quote_ok"] is True for r in rows)
    q_false = sum(r["quote_ok"] is False for r in rows)
    probs = sum(bool(r["problems"]) for r in rows)
    low = sum(r["tags"]["confidence"] == "low" for r in rel)
    md += ["## 9. Data quality checks", "",
           f"- Quotes found word for word in the post: {q_true} of {q_true + q_false} ({pct(q_true, q_true + q_false)}).",
           f"- Posts where the AI used a value not on the tag list (auto-corrected): {probs} ({pct(probs, len(rows))}).",
           f"- Relevant posts tagged with low confidence: {low} ({pct(low, R)}).",
           "- Human agreement and AI-vs-AI agreement: see outputs/validation_report.md (step 8).", ""]

    (out_dir / "summary.md").write_text("\n".join(md), encoding="utf-8")

    # Quotes by theme -----------------------------------------------------------------
    qmd = ["# Verified quotes by blocker" + (" (FAKE TEST DATA)" if fake else ""), "",
           "Every quote below was checked word for word against the original post.", ""]
    for b in blocker_rows[:10]:
        if not b["posts"]:
            continue
        good = [r for r in rel if b["blocker"] in r["tags"]["blockers"] and r["quote_ok"] and r["tags"]["confidence"] != "low"]
        good.sort(key=lambda r: (-int(r["tags"]["pain_level"]), r["c"]["source"]))
        picked, used_sources = [], collections.Counter()
        for r in good:
            if used_sources[r["c"]["source"]] < 2:
                picked.append(r)
                used_sources[r["c"]["source"]] += 1
            if len(picked) == 4:
                break
        qmd += [f"## {b['blocker']} ({b['posts']} posts)", ""]
        for r in picked:
            star = f", {r['c']['rating']}-star" if r["c"].get("rating") else ""
            qmd.append(f"- \"{r['tags']['evidence_quote']}\"  ({r['c']['platform']}{star}, {r['c']['date']}, id {r['item_id']})")
            if r["tags"]["unmet_need"]:
                qmd.append(f"  - Need: {r['tags']['unmet_need']}")
        qmd.append("")
    (out_dir / "quotes_by_theme.md").write_text("\n".join(qmd), encoding="utf-8")

    write_json(out_dir / "summary.json", {
        "fake": fake, "tagged": len(rows), "relevant": R, "funnel": funnel,
        "blockers": blocker_rows, "opportunities": [{k: v for k, v in s.items() if k != "raw"} for s in score_rows],
        "metric_bucket": dict(dist(rel, "metric_bucket")), "group_type": dict(dist(rel, "group_type")),
        "settle_methods": dict(dist(rel, "settle_methods", True)), "loud_topics": dict(loud),
        "recall_check": {"checked": len(rc), "relevant": rc_rel, "dropped_total": dropped_total},
        "quote_check": {"found": q_true, "not_found": q_false}})
    print("\n".join(md))
    if not fake:
        log_evidence("analysis", "python", sorted({r['prompt_version'] for r in rows}), len(rows), R,
                     f"top opportunities: {[s['blocker'] for s in score_rows[:3]]}; quotes verified {q_true}/{q_true + q_false}")


if __name__ == "__main__":
    main()
