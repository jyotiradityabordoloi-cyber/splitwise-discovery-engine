"""Step 4: the AI reads each post and fills in the fixed tags (structured JSON output).

Run:
  python engine/04_tag.py --dry-run                 # show what would be sent, no AI call
  python engine/04_tag.py                           # tag with Gemini (default)
  python engine/04_tag.py --provider groq --ids data/human/check_set.csv   # second AI, only the check set
  python engine/04_tag.py --limit 40                # try a small run first

It is safe to stop and re-run: posts already tagged are skipped, so a free daily limit just means
"continue tomorrow". Output: data/tagged/tags_<provider>.jsonl
"""
import argparse
import json
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (CLEAN, PROVIDERS, TAGGED, ApiError, QuotaExhausted, append_jsonl, batch_schema,  # noqa: E402
                    load_codebook, log_evidence, now, parse_json_loose,
                    prompt_version, quote_found, read_csv, read_jsonl, screened_maybe, setup, short_hash, tagger_system_prompt,
                    validate_tags)

MAX_CHARS = 1500


def user_message(batch):
    posts = []
    for r in batch:
        p = {"id": r["item_id"], "source": r["source"]}
        if r.get("rating"):
            p["rating"] = int(r["rating"])
        if r.get("context"):
            p["context"] = r["context"]
        p["text"] = r["text"][:MAX_CHARS]
        posts.append(p)
    return ("Tag each post below. Return JSON {\"items\": [...]} with exactly one object per post id, "
            f"in the same order ({len(posts)} posts).\n\nPOSTS:\n" + json.dumps(posts, ensure_ascii=False, indent=1))


def mock_tags(row, cb):
    """FAKE tags for testing the scripts without a key. Never use these as findings."""
    rnd = random.Random(row["item_id"])
    out = {"id": row["item_id"]}
    for f in cb["fields"]:
        vals = list(f["values"].keys())
        out[f["name"]] = rnd.choice(vals) if f["kind"] == "single" else rnd.sample(vals, rnd.randint(0, 2))
    words = row["text"].split()
    out.update({"evidence_quote": " ".join(words[:8]), "unmet_need": "MOCK", "time_mentioned": "",
                "new_theme_suggestion": ""})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--provider", choices=["gemini", "groq", "mock"], default="gemini")
    ap.add_argument("--ids", help="CSV with an item_id column: tag only these posts")
    ap.add_argument("--limit", type=int, default=0, help="tag at most this many new posts")
    ap.add_argument("--batch-size", type=int, help="posts per AI call (default 20; 10 for groq)")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--out", help="output file (default data/tagged/tags_<provider>.jsonl)")
    args = ap.parse_args()
    setup()
    if not args.batch_size:
        args.batch_size = {"groq": 10}.get(args.provider, 20)

    cb = load_codebook()
    system = tagger_system_prompt(cb)
    schema = batch_schema(cb)
    pv = prompt_version(cb)
    corpus = read_csv(CLEAN / "corpus.csv")
    by_id = {r["item_id"]: r for r in corpus}

    if args.ids:
        wanted = [r["item_id"] for r in read_csv(args.ids)]
        selected = [by_id[i] for i in wanted if i in by_id]
    else:
        # Split-app posts first, then keyword matches, then the filter check, so a small first run is useful.
        order = {"always": 0, "keyword_match": 1}
        maybe = screened_maybe()
        selected = [r for r in corpus if r["prefilter"] in order or r.get("recall_check") == "1" or r["item_id"] in maybe]
        selected.sort(key=lambda r: order.get(r["prefilter"], 2))

    out = Path(args.out) if args.out else TAGGED / f"tags_{args.provider}.jsonl"
    done = {r["item_id"] for r in read_jsonl(out)}
    todo = [r for r in selected if r["item_id"] not in done]
    if args.limit:
        todo = todo[: args.limit]
    batches = [todo[i:i + args.batch_size] for i in range(0, len(todo), args.batch_size)]
    print(f"Prompt version {pv}. Selected {len(selected)} posts, {len(done)} already tagged, "
          f"{len(todo)} to do in {len(batches)} batches of up to {args.batch_size}.")

    if args.dry_run:
        print(f"\nSystem prompt: {len(system):,} characters (~{len(system) // 4:,} tokens), sent with every batch.")
        if batches:
            msg = user_message(batches[0])
            print(f"First batch message: {len(msg):,} characters (~{len(msg) // 4:,} tokens).\n")
            print(msg[:1500] + ("\n..." if len(msg) > 1500 else ""))
        return

    generate = PROVIDERS.get(args.provider)
    written = errors = quote_fail = failed_batches = 0
    model_used, mode_used = ("MOCK", "mock") if args.provider == "mock" else ("none", "no answer received")
    started = time.time()
    try:
        for bi, batch in enumerate(batches, 1):
            batch_id = short_hash(pv + args.provider + "".join(r["item_id"] for r in batch), 8)
            if args.provider == "mock":
                items, meta = [mock_tags(r, cb) for r in batch], {"model": "MOCK", "mode": "mock"}
            else:
                try:
                    text, meta = generate(system, user_message(batch), schema)
                    items = parse_json_loose(text).get("items", [])
                except QuotaExhausted:
                    raise
                except (ApiError, ValueError, json.JSONDecodeError) as e:
                    failed_batches += 1
                    print(f"batch {bi}/{len(batches)}: failed ({str(e)[:200]}). It will be retried next run.")
                    continue
            model_used, mode_used = meta.get("model", model_used), meta.get("mode", mode_used)
            got = {str(it.get("id")): it for it in items if isinstance(it, dict)}
            rows = []
            for r in batch:
                it = got.get(r["item_id"])
                if it is None:
                    continue  # missing from the answer: picked up again on the next run
                tags, problems = validate_tags(it, cb)
                qok = quote_found(tags["evidence_quote"], r["text"])
                quote_fail += qok is False
                errors += bool(problems)
                rows.append({"item_id": r["item_id"], "provider": args.provider, "model": meta.get("model"),
                             "prompt_version": pv, "batch_id": batch_id, "tagged_at": now(),
                             "tags": tags, "quote_ok": qok, "problems": problems})
            append_jsonl(out, rows)
            written += len(rows)
            print(f"batch {bi}/{len(batches)}: {len(rows)}/{len(batch)} tagged"
                  + (f"  (tokens in/out {meta.get('in_tokens')}/{meta.get('out_tokens')})" if meta.get("in_tokens") else ""))
    except QuotaExhausted:
        print("\nThe free daily limit is used up. Run the same command tomorrow: it continues where it stopped.")

    mins = (time.time() - started) / 60
    print(f"\nTagged {written} posts in {mins:.1f} min. Failed batches: {failed_batches}. "
          f"Posts with a field problem: {errors}. Quotes not found in post: {quote_fail}.")
    if args.provider == "mock":
        print("These are FAKE tags for testing only.")
        return
    log_evidence("ai_tagging", f"{args.provider}:{model_used} ({mode_used})", pv, len(todo), written,
                 f"batches={len(batches)}; failed_batches={failed_batches}; batch_size={args.batch_size}; "
                 f"posts_with_field_problems={errors}; "
                 f"quotes_not_found={quote_fail}; output={out.name}")


if __name__ == "__main__":
    main()
