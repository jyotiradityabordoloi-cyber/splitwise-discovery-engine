"""Step 1: download recent India App Store reviews through Apple's public reviews feed (no key needed).

Run:  python engine/01_collect_appstore.py
Output: data/raw/appstore/<app>.jsonl  (one file per app; each run ADDS new reviews to what is saved)
Saved pages:  python engine/01_collect_appstore.py --import-pages <folder> --pulled-on 2026-12-20
"""
import argparse
import sys
import time
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (RAW, CONFIG, ApiError, http_json, log_evidence, now, read_json, read_jsonl, setup,  # noqa: E402
                    with_retries, write_jsonl)  # noqa: E402


def resolve_app_id(term, country):
    url = "https://itunes.apple.com/search?" + urllib.parse.urlencode(
        {"term": term, "country": country, "entity": "software", "limit": 5})
    results = with_retries(lambda: http_json(url)).get("results", [])
    for r in results:
        if term.lower() in r.get("trackName", "").lower():
            return r["trackId"], r["trackName"]
    if results:
        return results[0]["trackId"], results[0]["trackName"]
    return None, None


def fetch_page(url, tries=4):
    """Apple's feed sometimes returns an empty page by mistake, so retry an empty page a few times."""
    for attempt in range(tries):
        try:
            feed = with_retries(lambda: http_json(url)).get("feed", {})
        except ApiError as e:
            print(f"   {url.split('/rss/')[1][:40]}: error {e.status}")
            return []
        entries = feed.get("entry", [])
        if isinstance(entries, dict):
            entries = [entries]
        page_reviews = [e for e in entries if "im:rating" in e]
        if page_reviews:
            return page_reviews
        time.sleep(2 + 2 * attempt)
    return []


def fetch_reviews(app_id, country, pages, sort="mostrecent"):
    reviews, seen, empty_in_a_row = [], set(), 0
    for page in range(1, pages + 1):
        url = f"https://itunes.apple.com/{country}/rss/customerreviews/page={page}/id={app_id}/sortby={sort}/json"
        page_reviews = fetch_page(url)
        if not page_reviews:
            empty_in_a_row += 1
            print(f"   page {page}: empty after retries")
            if empty_in_a_row >= 2:
                break
            continue
        empty_in_a_row = 0
        for e in page_reviews:
            r = parse_entry(e)
            if r["review_id"] not in seen:
                seen.add(r["review_id"])
                reviews.append(r)
    return reviews


def parse_entry(e):
    return {
        "review_id": e.get("id", {}).get("label", ""),
        "date": e.get("updated", {}).get("label", "")[:10],
        "rating": int(e["im:rating"]["label"]),
        "title": e.get("title", {}).get("label", ""),
        "text": e.get("content", {}).get("label", ""),
        "app_version": e.get("im:version", {}).get("label", ""),
    }


def merge_save(label, app_id, country, reviews, pulled_on, sort="mostrecent"):
    """Adds new reviews to what earlier runs saved, so the dataset grows and gaps in the feed get filled."""
    path = RAW / "appstore" / f"{label}.jsonl"
    existing = {r["review_id"]: r for r in read_jsonl(path)}
    added = 0
    for r in reviews:
        if r["review_id"] and r["review_id"] not in existing:
            r.update({"app": label, "app_id": app_id, "country": country, "pulled_on": pulled_on, "feed": sort})
            existing[r["review_id"]] = r
            added += 1
    rows = sorted(existing.values(), key=lambda r: r.get("date", ""), reverse=True)
    write_jsonl(path, rows)
    dates = sorted(r["date"] for r in rows if r.get("date"))
    span = f"{dates[0]} to {dates[-1]}" if dates else "no dates"
    return added, len(rows), span


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--import-pages", help="folder of saved feed pages named <app>_p<N>.json (instead of downloading)")
    ap.add_argument("--only", help="comma-separated app names from config/sources.json")
    ap.add_argument("--pulled-on", help="date the saved pages were downloaded (YYYY-MM-DD)")
    args = ap.parse_args()
    setup()
    cfg = read_json(CONFIG / "sources.json")["appstore"]
    country, pages = cfg["country"], cfg["pages"]
    total_added = 0
    for app in cfg["apps"]:
        app_id, label = app.get("id"), app["name"]
        if args.only and label not in args.only.split(","):
            continue
        if args.import_pages:
            files = sorted(Path(args.import_pages).glob(f"{label}_p*.json"))
            if not files:
                continue
            reviews = []
            for f in files:
                entries = read_json(f).get("feed", {}).get("entry", [])
                entries = [entries] if isinstance(entries, dict) else entries
                reviews += [parse_entry(e) for e in entries if "im:rating" in e]
            how = f"imported {len(files)} saved feed pages downloaded on {args.pulled_on}"
            pulled_on = args.pulled_on or now()[:10]
        else:
            if not app_id:
                app_id, found = resolve_app_id(app["search"], country)
                if not app_id:
                    print(f"{label}: not found in the {country.upper()} App Store, skipped")
                    continue
                print(f"{label}: matched App Store listing '{found}' (id {app_id})")
            pulled_on, how = now()[:10], ""
        # A review in more than one list keeps the label of the first list it was found in.
        for sort in (["mostrecent"] if args.import_pages else app.get("sorts", ["mostrecent"])):
            if not args.import_pages:
                reviews = fetch_reviews(app_id, country, pages, sort)
                how = f"up to {pages} pages of the {sort} list"
            added, total, span = merge_save(label, app_id or "", country, reviews, pulled_on, sort)
            print(f"{label:18s} {sort:12s} {len(reviews):4d} fetched, {added:4d} new, {total:4d} saved in total  ({span})")
            log_evidence("collect_appstore", "Apple public reviews feed", "", f"{label} (app id {app_id})", added,
                         f"{how}; country={country}; fetched={len(reviews)}; new={added}; total saved={total}; {span}")
            total_added += added
    print(f"\nDone: {total_added} new reviews added in data/raw/appstore/")


if __name__ == "__main__":
    main()
