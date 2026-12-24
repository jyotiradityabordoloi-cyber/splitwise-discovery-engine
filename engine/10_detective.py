"""Step 10: the AI detective. Where does paying back get stuck, what do people like, and do the posts back our beliefs?

Run:  python engine/10_detective.py run        # AI answers (free tier); safe to re-run, finished parts are kept
      python engine/10_detective.py build      # keep what two AIs agree on, write outputs/detective.json
Definitions: prompts/detective.json and config/beliefs.json
Every quote is looked up word for word in its post. A quote or post id that is not real is thrown away.
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, CONFIG, OUT, PROMPTS, TAGGED, gemini_generate, log_evidence, parse_json_loose,  # noqa: E402
                    quote_found, read_csv, read_json, read_jsonl, setup, write_json)

RAW = TAGGED / "detective_gemini.json"


def obj(props):
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


def arr(items):
    return {"type": "array", "items": items}


STR = {"type": "string"}


def load():
    corpus = {r["item_id"]: r for r in read_csv(CLEAN / "corpus.csv")}
    tags = read_jsonl(TAGGED / "tags_confirmed.jsonl")
    settling = [r["item_id"] for r in tags if r["tags"]["relevance"] == "settling_or_sharing" and r["item_id"] in corpus]
    # Apple's "most helpful" list is picked by votes, so it is left out of what people like.
    happy = [r["item_id"] for r in tags if (c := corpus.get(r["item_id"])) and c["platform"] in ("splitwise", "splitwise_android") and c.get("feed") != "mosthelpful"
             and int(c["rating"] or 0) >= 4]
    return corpus, settling, happy


def ask(system, posts, schema):
    text, _ = gemini_generate(system, "POSTS:\n" + json.dumps(posts, ensure_ascii=False), schema)
    return parse_json_loose(text)


def slim(corpus, ids, n=1500):
    return [{"id": i, "context": corpus[i].get("context", ""), "text": corpus[i]["text"][:n]} for i in ids]


def options(d):
    return "\n".join(f"- {k}: {v}" for k, v in d.items())


def run():
    p, beliefs = read_json(PROMPTS / "detective.json"), read_json(CONFIG / "beliefs.json")
    corpus, settling, happy = load()
    raw = read_json(RAW) if RAW.exists() else {}
    if raw.get("version") != p["version"]:
        raw = {"version": p["version"], "stuck": {}, "likes": {}, "beliefs": {}}
    jobs = [("stuck", settling, 20, p["rules"] + "\nFor each post give the ONE step where paying back gets stuck, and what the post says about the money.\nSTEPS:\n"
             + options(p["steps"]) + "\nMONEY:\n" + options(p["money"]) + "\nquote: the words that show the step, or empty for none.",
             obj({"id": STR, "step": {"type": "string", "enum": list(p["steps"])}, "money": {"type": "string", "enum": list(p["money"])}, "quote": STR})),
            ("likes", happy, 40, p["rules"] + "\nFor each review list what the writer says they LIKE about Splitwise. Skip complaints and wishes.\nLIKES:\n"
             + options(p["likes"]) + "\nquote: the words that show the main like, or empty for none.",
             obj({"id": STR, "likes": arr({"type": "string", "enum": list(p["likes"])}), "quote": STR}))]
    names = [b["id"] for b in beliefs["beliefs"]]
    pick = arr(obj({"belief": {"type": "string", "enum": names}, "quote": STR}))
    raw.setdefault("stance", {})
    jobs.append(("stance", settling, 20, p["rules"] + "\nYou test beliefs about why people don't pay each other back. For EVERY post, list the beliefs it backs and the beliefs it speaks against."
                 "\nbacks: the post shows the problem the belief names. against: the post says the opposite, or shows a different cause for the same situation."
                 "\nMany posts back none: then use empty lists. Never stretch a loosely related post.\nBELIEFS:\n" + options({b["id"]: b["belief"] for b in beliefs["beliefs"]}),
                 obj({"id": STR, "backs": pick, "against": pick})))
    for name, ids, size, system, item in jobs:
        todo = [i for i in ids if i not in raw[name]]
        for n in range(0, len(todo), size):
            batch = todo[n:n + size]
            for x in ask(system, slim(corpus, batch), obj({"items": arr(item)}))["items"]:
                if x["id"] in batch:
                    raw[name][x["id"]] = {k: v for k, v in x.items() if k != "id"}
            write_json(RAW, raw)
        print(name, len(raw[name]), "of", len(ids))
    ev = arr(obj({"id": STR, "quote": STR}))
    for b in beliefs["beliefs"]:
        if b["id"] in raw["beliefs"]:
            continue
        raw["beliefs"][b["id"]] = ask(
            p["rules"] + "\nYou are now the challenger: try to prove the belief WRONG. BELIEF: " + b["belief"]
            + "\nsupport: posts that directly back the belief. against: posts that directly speak against it or show a different cause for the same situation."
              " List only posts that clearly count, never loosely related ones; an empty list is a good answer."
              "\nother_reasons: up to 3 other explanations, in plain short sentences."
              "\nask_people: one simple interview question that would settle it.",
            slim(corpus, settling, 700), obj({"support": ev, "against": ev, "other_reasons": arr(STR), "ask_people": STR}))
        write_json(RAW, raw)
        print("belief", b["id"], {k: len(raw["beliefs"][b["id"]][k]) for k in ("support", "against")})
    log_evidence("detective", "Gemini", p["version"], len(settling) + len(happy), len(raw["stuck"]) + len(raw["likes"]), "stuck step, likes, beliefs challenged")


def build():
    p, beliefs = read_json(PROMPTS / "detective.json"), read_json(CONFIG / "beliefs.json")
    corpus, settling, happy = load()
    raw, second = read_json(RAW), read_json(TAGGED / "detective_second.json")
    real = lambda i, q: i in corpus and quote_found(q, corpus[i]["text"]) is True  # noqa: E731
    pairs = [(i, raw["stuck"].get(i), second["stuck"].get(i)) for i in settling]
    if any(a is None or b is None for _, a, b in pairs) or any(i not in raw["likes"] or i not in second["likes"] for i in happy):
        raise SystemExit("Some posts have not been read by both AIs yet. Nothing was saved.")

    def both(field, value):
        return [i for i, a, b in pairs if a[field] == value and b[field] == value]

    out = {"version": p["version"], "settling": len(settling), "happy": len(happy),
           "agree": {f: round(sum(a[f] == b[f] for _, a, b in pairs) / len(pairs), 3) for f in ("step", "money")},
           "steps": {k: both("step", k) for k in p["steps"]}, "money": {k: both("money", k) for k in p["money"]},
           "likes": {k: [i for i in happy if k in raw["likes"][i]["likes"] and k in second["likes"][i]["likes"]] for k in p["likes"] if k != "none"},
           "beliefs": []}
    for b in beliefs["beliefs"]:
        r, s = raw["beliefs"][b["id"]], second["beliefs"][b["id"]]
        first = {side: [{"id": i, "quote": q["quote"]} for i in settling for q in raw["stance"][i][key] if q["belief"] == b["id"]]
                 for side, key in (("support", "backs"), ("against", "against"))}
        row = {**b, "other_reasons": r["other_reasons"], "ask_people": r["ask_people"], "proposed": {}}
        for side in ("support", "against"):
            found = [x for x in first[side] if real(x["id"], x["quote"])]
            keep = [x for x in found if x["id"] in s[side]]
            row[side], row["proposed"][side] = keep, len(first[side])
        out["beliefs"].append(row)
    write_json(OUT / "detective.json", out)
    print("agree", out["agree"])
    for k in ("steps", "money", "likes"):
        print(k, {a: len(v) for a, v in out[k].items()})
    for b in out["beliefs"]:
        print(b["id"], "for", len(b["support"]), "against", len(b["against"]), "proposed", b["proposed"])
    log_evidence("detective_confirm", "Claude (second reader)", p["version"], len(settling) + len(happy), "", "only answers both AIs gave are counted; not checked by a person")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["run", "build"])
    setup()
    {"run": run, "build": build}[ap.parse_args().what]()
