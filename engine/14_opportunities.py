"""Step 14: compare the opportunity areas against the goal (more expenses settled within 7 days).

Run:  python engine/14_opportunities.py     (after steps 04c, 10 and 11; before the export, step 09)
Input:  config/opportunities.json (the areas, what the brief allows, and our reasoning) and the posts two AIs agreed on
Output: outputs/opportunities.json

Four things are measured separately and never blended into one score, because a single score would hide the trade-off:
  common  - how many of the posts about paying back mention it, and its share when every source gets an equal say
  link    - how many of those posts describe overdue or refused money (step 04c)
  pain    - average pain, 0 to 3, as the AI read it
  room    - what the brief allows us to change
The order is then tested under different priorities. If the top changes, there is no winner yet.
"""
import collections
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CLEAN, CONFIG, OUT, TAGGED, log_evidence, pooled_sources, read_csv, read_json, read_jsonl, setup, write_json  # noqa: E402

LEVEL = {"linked": 0, "hint": 1, "none": 2}
ROOM = {"yes": 0, "limited": 1, "no": 2}


def link_level(overdue, sources, bars):
    if len(overdue) >= bars["linked_posts"] and len(sources) >= bars["linked_sources"]:
        return "linked"
    return "hint" if len(overdue) >= bars["hint_posts"] else "none"


def verdict(o, bars):
    """Where an area stands. Fixed rules, so the wording can't drift from the counts."""
    if o["room"] == "no":
        return "ruled_out"
    if o["link"] == "linked":
        return "strong" if o["room"] == "yes" else "real_hard"
    if o["link"] == "hint":
        return "lead"
    n = len(o["ids"])
    if n >= bars["common_posts"]:
        return "common" if o["threads"] >= bars["common_places"] else "narrow"  # many comments on a few videos are not many separate voices
    return "small" if n >= bars["some_posts"] else "few"


def main():
    setup()
    cfg = read_json(CONFIG / "opportunities.json")
    bars = cfg["bars"]
    corpus = {r["item_id"]: r for r in read_csv(CLEAN / "corpus.csv")}
    rows = read_jsonl(TAGGED / "tags_confirmed.jsonl")
    rel = {r["item_id"]: r for r in rows if r["tags"]["relevance"] == "settling_or_sharing"}
    causes = {c["id"]: c for c in read_json(OUT / "causes.json")["causes"]}
    steps = read_json(OUT / "detective.json")["steps"]
    # Same set the site shows as overdue or refused: inside the posts about unsettled money, and confirmed by the stricter reading.
    overdue = {i for i, r in rel.items() if r.get("overdue") and r["tags"]["settle_speed"] in ("slow_over_week", "never_or_still_open")}
    by_platform = collections.defaultdict(list)
    for i in rel:
        by_platform[corpus[i]["platform"]].append(i)
    groups = pooled_sources(by_platform, 10)
    thread = lambda i: corpus[i]["url"] if corpus[i]["source"] in ("youtube", "reddit") and corpus[i]["url"] else i  # noqa: E731
    app_use = lambda kind, step: [r["item_id"] for r in rows if step and r.get("app_use", {}).get("kind") == kind and r["app_use"]["step"] == step]  # noqa: E731

    out = []
    for c in cfg["opportunities"]:
        ids = {i for i, r in rel.items() if set(c["blockers"]) & set(r["tags"]["blockers"])}
        for x in c["causes"]:
            ids |= {e["id"] for level in ("observed", "associated") for e in causes[x][level]}
        for s in c["steps"]:
            ids |= set(steps.get(s, []))
        ids &= set(rel)
        late = sorted(ids & overdue)
        o = {**{k: v for k, v in c.items() if k not in ("blockers", "causes", "steps", "app")},
             "ids": late + sorted(ids - set(late)), "overdue_ids": late, "share": round(len(ids) / len(rel), 3),
             "equal_share": round(sum(len(ids & set(v)) / len(v) for v in groups.values()) / len(groups), 3),
             "sources": sorted({corpus[i]["platform"] for i in ids}), "threads": len({thread(i) for i in ids}),
             "pain": round(sum(int(rel[i]["tags"]["pain_level"]) for i in ids) / max(1, len(ids)), 2),
             "against_ids": sorted({e["id"] for x in c["causes"] for e in causes[x]["against"]}),
             "app_need_ids": app_use("need", c["app"]), "app_like_ids": app_use("benefit", c["app"]),
             "link": link_level(late, {corpus[i]["platform"] for i in late}, bars),
             "decision": next((causes[x]["decision"] for x in c["causes"] if causes[x].get("decision")), "")}
        o["stands"] = verdict(o, bars)
        out.append(o)

    enough = [o for o in out if len(o["ids"]) >= 5]
    allowed = [o for o in enough if o["room"] != "no"]
    top = lambda pool, key: [o["title"] for o in sorted(pool, key=key)[:3]]  # noqa: E731
    for o in out:
        o["top_place"] = max(collections.Counter(thread(i) for i in o["ids"]).values(), default=0)
    lenses = [
        {"name": "Count every post", "top": top(enough, lambda o: -len(o["ids"]))},
        {"name": "Give every source an equal say", "top": top(enough, lambda o: -o["equal_share"])},
        {"name": "Most posts about overdue money", "top": [o["title"] for o in sorted(enough, key=lambda o: -len(o["overdue_ids"])) if len(o["overdue_ids"]) >= bars["hint_posts"]][:3]},
        {"name": "Most painful", "top": top(enough, lambda o: -o["pain"])},
        {"name": "Most freedom to act, then most common", "top": top(allowed, lambda o: (ROOM[o["room"]], -o["equal_share"]))},
    ]
    out.sort(key=lambda o: (o["room"] == "no", LEVEL[o["link"]], len(o["ids"]) < bars["some_posts"], -o["equal_share"]))
    # One post followed from raw text to conclusion, and what the checks removed on the way.
    t, first = cfg["trace"], read_jsonl(TAGGED / "tags_gemini.jsonl")
    r, area = next(x for x in first if x["item_id"] == t["id"]), next(o for o in out if o["id"] == t["area"])
    level = next(k for k in ("observed", "associated", "against") if any(e["id"] == t["id"] for e in causes[t["cause"]][k]))
    assert t["rejected"] not in rel, "the rejected example is counted, so pick another"
    trace = {**t, "blockers": r["tags"]["blockers"], "quote": r["tags"]["evidence_quote"], "model": r["model"], "need": r["tags"]["unmet_need"], "level": level,
             "overdue": t["id"] in overdue, "area_title": area["title"], "stands": area["stands"]}
    marked = {x["item_id"] for x in first if x["tags"]["relevance"] == "settling_or_sharing"}
    funnel = {"first_ai": len(marked), "both": len(rel), "dropped_ids": sorted(marked - set(rel))}
    write_json(OUT / "opportunities.json", {"trace": trace, "funnel": funnel, "version": cfg["version"], "bars": bars, "posts": len(rel), "overdue": len(overdue), "areas": out, "lenses": lenses})
    log_evidence("opportunities", "python", cfg["version"], len(rel), len(out), "each area measured on how common, link to overdue money, pain and room to act; no blended score")
    for o in out:
        print(o["id"], len(o["ids"]), f"{o['share']:.0%} equal {o['equal_share']:.0%}", "overdue", len(o["overdue_ids"]), o["link"], "pain", o["pain"], o["room"], "threads", o["threads"], "src", len(o["sources"]),
              "| app", len(o["app_need_ids"]), len(o["app_like_ids"]), "against", len(o["against_ids"]), "->", o["stands"], o["decision"])
    for x in lenses:
        print(x["name"], x["top"])


if __name__ == "__main__":
    main()
