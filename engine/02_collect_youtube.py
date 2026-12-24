"""Step 2: download public YouTube comments on trip, flatmate and money videos (official YouTube Data API).

Needs YOUTUBE_API_KEY in .env (free). Uses roughly 2,000 of the 10,000 free daily quota units.
Run:  python engine/02_collect_youtube.py           # search again and replace the saved comments
      python engine/02_collect_youtube.py --extra   # only add the videos listed under extra_videos
Output: data/raw/youtube/comments.jsonl and data/raw/youtube/videos.csv
Commenter names are NOT saved.
"""
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (RAW, CONFIG, ApiError, env, http_json, log_evidence, now, read_csv, read_json, read_jsonl, setup,  # noqa: E402
                    with_retries, write_csv, write_jsonl)

API = "https://www.googleapis.com/youtube/v3/"


def get(endpoint, params):
    url = API + endpoint + "?" + urllib.parse.urlencode(params)
    return with_retries(lambda: http_json(url))


def main():
    setup()
    key = env("YOUTUBE_API_KEY")
    if not key:
        raise SystemExit("YOUTUBE_API_KEY is empty. Open the .env file and paste your free YouTube Data API key.")
    cfg = read_json(CONFIG / "sources.json")["youtube"]
    extra = "--extra" in sys.argv
    old_videos = read_csv(RAW / "youtube" / "videos.csv") if extra else []
    old_comments = read_jsonl(RAW / "youtube" / "comments.jsonl") if extra else []
    units, videos, comments, seen = 0, [], [], set()
    queries = [] if extra else cfg["queries"]
    try:
        for q in queries:
            res = get("search", {"part": "snippet", "q": q, "type": "video", "maxResults": cfg["videos_per_query"],
                                 "regionCode": cfg["region"], "key": key})
            units += 100
            new = 0
            for item in res.get("items", []):
                vid = item["id"].get("videoId")
                if not vid or vid in seen:
                    continue
                seen.add(vid)
                new += 1
                videos.append({"video_id": vid, "title": item["snippet"].get("title", ""), "query": q,
                               "published": item["snippet"].get("publishedAt", "")[:10],
                               "url": f"https://www.youtube.com/watch?v={vid}"})
            print(f"'{q}': {new} new videos")
        if extra:
            have = {v["video_id"] for v in old_videos}
            new_ids = [v for v in cfg["extra_videos"] if v not in have]
            for i in range(0, len(new_ids), 50):
                for it in get("videos", {"part": "snippet", "id": ",".join(new_ids[i:i + 50]), "key": key}).get("items", []):
                    videos.append({"video_id": it["id"], "title": it["snippet"].get("title", ""), "query": "extra_videos",
                                   "published": it["snippet"].get("publishedAt", "")[:10], "url": f"https://www.youtube.com/watch?v={it['id']}"})
                units += 1
        for i in range(0, len(videos), 50):  # channel country, so videos from outside India can be set aside
            part = videos[i:i + 50]
            info = get("videos", {"part": "snippet", "id": ",".join(v["video_id"] for v in part), "key": key})
            channel = {it["id"]: it["snippet"]["channelId"] for it in info.get("items", [])}
            chans = get("channels", {"part": "snippet", "id": ",".join(sorted(set(channel.values()))), "maxResults": 50, "key": key})
            where = {it["id"]: it["snippet"].get("country", "") for it in chans.get("items", [])}
            units += 2
            for v in part:
                v["channel_country"] = where.get(channel.get(v["video_id"]), "")
        for v in videos:
            token, got = None, 0
            for _ in range(cfg["comment_pages_per_video"]):
                params = {"part": "snippet,replies", "videoId": v["video_id"], "maxResults": 100,
                          "order": "relevance", "textFormat": "plainText", "key": key}
                if token:
                    params["pageToken"] = token
                try:
                    res = get("commentThreads", params)
                except ApiError as e:
                    if e.status == 404 or (e.status in (400, 403) and "quota" not in e.message.lower()):  # comments off, private or deleted
                        break
                    raise
                units += 1
                for th in res.get("items", []):
                    top = th["snippet"]["topLevelComment"]["snippet"]
                    comments.append({"comment_id": th["id"], "video_id": v["video_id"], "video_title": v["title"],
                                     "query": v["query"], "date": top.get("publishedAt", "")[:10],
                                     "likes": top.get("likeCount", 0), "is_reply": False,
                                     "text": top.get("textOriginal") or top.get("textDisplay", "")})
                    got += 1
                    for rep in (th.get("replies") or {}).get("comments", []):
                        s = rep["snippet"]
                        comments.append({"comment_id": rep["id"], "video_id": v["video_id"], "video_title": v["title"],
                                         "query": v["query"], "date": s.get("publishedAt", "")[:10],
                                         "likes": s.get("likeCount", 0), "is_reply": True,
                                         "text": s.get("textOriginal") or s.get("textDisplay", "")})
                        got += 1
                token = res.get("nextPageToken")
                if not token:
                    break
            print(f"   {v['title'][:60]:60s} {got} comments")
    except ApiError as e:
        if "quotaExceeded" in e.message:
            print("YouTube daily quota used up. Saving what we have; run again tomorrow for more.")
        else:
            raise
    write_jsonl(RAW / "youtube" / "comments.jsonl", old_comments + [dict(c, pulled_on=now()[:10]) for c in comments])
    write_csv(RAW / "youtube" / "videos.csv", old_videos + videos, ["video_id", "title", "query", "published", "url", "channel_country"])
    print(f"\nDone: {len(comments)} comments from {len(videos)} videos (about {units} quota units used)")
    log_evidence("collect_youtube", "YouTube Data API v3", "", "chosen extra videos" if extra else f"{len(queries)} search queries",
                 len(comments), f"{len(videos)} videos; ~{units} quota units; region={cfg['region']}; no author names stored")


if __name__ == "__main__":
    main()
