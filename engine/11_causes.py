"""Step 11: test each possible cause of late settling against the posts, for and against.

Run:  python engine/11_causes.py run                       # first AI reads every post about paying back; safe to re-run
      python engine/11_causes.py build                     # keep what two AIs agree on, write outputs/causes.json
Definitions: config/causes.json and prompts/causes.json. Second AI answers: data/tagged/causes_second.json

How a claim earns its label:
  observed    - both AIs found that the writer says this cause kept money late or open
  associated  - both AIs saw the problem, but at least one did not find a stated link to late money
  against     - both AIs found evidence that the cause did not hold up settling
  inferred    - the cause itself has no observed post: it is our idea until people confirm it
A quote that is not word for word in its post is thrown away.
"""
import argparse
import collections
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, CONFIG, OUT, PROMPTS, TAGGED, gemini_generate, log_evidence, parse_json_loose,  # noqa: E402
                    quote_found, read_csv, read_json, read_jsonl, setup, write_json)

FIRST, SECOND = TAGGED / "causes_gemini.json", TAGGED / "causes_second.json"
LEVELS = ["says_delay", "mentions", "against"]
BAR = {"posts": 10, "sources": 3}  # what a cause needs before it counts as proven by posts alone


def load():
    corpus = {r["item_id"]: r for r in read_csv(CLEAN / "corpus.csv")}
    ids = [r["item_id"] for r in read_jsonl(TAGGED / "tags_confirmed.jsonl")
           if r["tags"]["relevance"] == "settling_or_sharing" and r["item_id"] in corpus]
    return corpus, ids, read_json(CONFIG / "causes.json")["causes"], read_json(PROMPTS / "causes.json")


def instructions(causes, p):
    return p["rules"] + "\n\nCAUSES:\n" + "\n".join(f"- {c['id']}: {c['claim']}" for c in causes)


def run():
    corpus, ids, causes, p = load()
    raw = read_json(FIRST) if FIRST.exists() else {}
    if raw.get("version") != p["version"]:
        raw = {"version": p["version"], "posts": {}}
    s = {"type": "string"}
    pick = {"type": "object", "properties": {"cause": {**s, "enum": [c["id"] for c in causes]}, "level": {**s, "enum": LEVELS}, "quote": s},
            "required": ["cause", "level", "quote"], "additionalProperties": False}
    item = {"type": "object", "properties": {"id": s, "found": {"type": "array", "items": pick}}, "required": ["id", "found"], "additionalProperties": False}
    schema = {"type": "object", "properties": {"items": {"type": "array", "items": item}}, "required": ["items"], "additionalProperties": False}
    todo = [i for i in ids if i not in raw["posts"]]
    batches = [todo[n:n + 15] for n in range(0, len(todo), 15)]

    def ask(batch):
        posts = [{"id": i, "context": corpus[i]["context"], "text": corpus[i]["text"][:2500]} for i in batch]
        try:
            text, _ = gemini_generate(instructions(causes, p), "POSTS:\n" + json.dumps(posts, ensure_ascii=False), schema)
            return {x["id"]: x["found"] for x in parse_json_loose(text)["items"] if x["id"] in batch}
        except Exception as e:  # a failed batch is picked up by the next run
            print("batch failed:", str(e)[:120])
            return {}

    with ThreadPoolExecutor(3) as pool:
        for got in pool.map(ask, batches):
            raw["posts"].update(got)
            write_json(FIRST, raw)
    print("read", sum(i in raw["posts"] for i in ids), "of", len(ids))
    log_evidence("causes", "Gemini", p["version"], len(ids), len(raw["posts"]), "each possible cause of late settling, for and against")


def build():
    corpus, ids, causes, p = load()
    first, second = read_json(FIRST)["posts"], read_json(SECOND)["posts"]
    missing = [i for i in ids if i not in first or i not in second]
    if missing:
        raise SystemExit(f"{len(missing)} posts have not been read by both AIs yet. Nothing was saved.")

    def found(side, i):
        """cause -> (level, quote) for one post, real quotes only."""
        return {x["cause"]: (x["level"], x["quote"]) for x in side[i] if quote_found(x["quote"], corpus[i]["text"]) is True}

    rows, seen = {c["id"]: {"observed": [], "associated": [], "against": []} for c in causes}, collections.Counter()
    for i in ids:
        a, b = found(first, i), found(second, i)
        for c in rows:
            if c not in a and c not in b:
                continue
            seen["either"] += 1
            if c not in a or c not in b:
                seen["one_ai_only"] += 1
                continue
            la, lb = a[c][0], b[c][0]
            if (la == "against") != (lb == "against"):
                seen["opposite"] += 1
                continue
            seen["kept"] += 1
            seen["same_level"] += la == lb
            label = "against" if la == "against" else "observed" if la == lb == "says_delay" else "associated"
            rows[c][label].append({"id": i, "quote": b[c][1]})
    out = {"version": p["version"], "posts": len(ids), "bar": BAR, "agreement": dict(seen), "causes": []}
    for c in causes:
        r = rows[c["id"]]
        # Many comments under one video or thread are not independent. App reviews are one per person.
        thread = lambda i: corpus[i]["url"] if corpus[i]["source"] in ("youtube", "reddit") and corpus[i]["url"] else i  # noqa: E731
        obs = [x["id"] for x in r["observed"]]
        sources = sorted({corpus[i]["platform"] for i in obs})
        proven = len({thread(i) for i in obs}) >= BAR["posts"] and len(sources) >= BAR["sources"] and len(obs) > 2 * len(r["against"])
        out["causes"].append({**c, **{k: sorted(v, key=lambda x: x["id"] != c.get("example")) for k, v in r.items()}, "level": "observed" if obs else "inferred",
                              "threads": len({thread(i) for i in obs}), "sources": sources, "proven": proven})
    out["causes"].sort(key=lambda c: (-c["threads"], -len(c["associated"])))
    write_json(OUT / "causes.json", out)
    print("agreement", dict(seen))
    for c in out["causes"]:
        print(c["id"], c["level"], "observed", len(c["observed"]), "threads", c["threads"], "associated", len(c["associated"]), "against", len(c["against"]), c["sources"])
    log_evidence("causes_confirm", "Claude (second reader)", p["version"], len(ids), seen["kept"], "only what both AIs found is kept; not checked by a person")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["run", "build"])
    setup()
    {"run": run, "build": build}[ap.parse_args().what]()
