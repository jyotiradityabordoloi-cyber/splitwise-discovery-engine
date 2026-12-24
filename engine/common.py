"""Shared helpers for the discovery engine. Standard library only: nothing to install."""
from __future__ import annotations

import copy
import csv
import datetime
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "config"
PROMPTS = ROOT / "prompts"
DATA = ROOT / "data"
RAW = DATA / "raw"
CLEAN = DATA / "clean"
TAGGED = DATA / "tagged"
HUMAN = DATA / "human"
OUT = ROOT / "outputs"
EVIDENCE = ROOT / "evidence"
USER_AGENT = "discovery-engine/1.0 (student research project)"


# ---------------------------------------------------------------- setup / files

def setup() -> None:
    for d in (RAW, CLEAN, TAGGED, HUMAN, OUT, EVIDENCE):
        d.mkdir(parents=True, exist_ok=True)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    load_env()


def load_env() -> None:
    path = ROOT / ".env"
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key, value = key.strip(), value.strip().strip('"').strip("'")
        if value and not os.environ.get(key):
            os.environ[key] = value


def env(name: str, default: str = "") -> str:
    return (os.environ.get(name) or default).strip()


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write_json(path, obj) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")


def read_jsonl(path) -> list:
    p = Path(path)
    if not p.exists():
        return []
    rows = []
    with p.open(encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def write_jsonl(path, rows) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with Path(path).open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


def append_jsonl(path, rows) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with Path(path).open("a", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


def read_csv(path) -> list:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, rows, fields) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def short_hash(text: str, n: int = 10) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:n]


def now() -> str:
    return datetime.datetime.now().isoformat(timespec="seconds")


def screened_maybe() -> set:
    """Dropped posts that the quick AI check (engine/03b_screen.py) thinks deserve a full read."""
    return {r["item_id"] for f in CLEAN.glob("screened_*.jsonl") for r in read_jsonl(f) if r["maybe"]}


def in_recall_sample(item_id: str, rate: float) -> bool:
    """Picks a fixed share of filtered-out posts by hash, so the sample stays the same when new data is added."""
    return int(short_hash("recall:" + item_id, 8), 16) / 0xFFFFFFFF < rate


# ---------------------------------------------------------------- evidence log

EVIDENCE_FIELDS = ["timestamp", "step", "tool_or_model", "prompt_version", "input_count", "output_count", "details"]


def log_evidence(step, tool_or_model="", prompt_version="", input_count="", output_count="", details="") -> None:
    """Append one row to evidence/evidence_log.csv (the automatic part of the AI Evidence Log)."""
    path = EVIDENCE / "evidence_log.csv"
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        with path.open("w", encoding="utf-8-sig", newline="") as f:
            csv.writer(f).writerow(EVIDENCE_FIELDS)
    with path.open("a", encoding="utf-8", newline="") as f:
        csv.writer(f).writerow([now(), step, tool_or_model, prompt_version, input_count, output_count, details])


# ---------------------------------------------------------------- privacy

URL_RE = re.compile(r"https?://\S+|www\.\S+")
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
UPI_RE = re.compile(r"\b[\w.\-]{2,}@[A-Za-z]{2,}\b")
PHONE_RE = re.compile(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)")
MENTION_RE = re.compile(r"(?<![\w@])@[\w.\-]{2,}")


NAME_RE = re.compile(r"(?<=\b[Nn]ame is )[A-Z][a-z]+|(?<=\b[Nn]ame )(?!Is\b)[A-Z][a-z]+")  # "my name is ..."


def scrub(text: str):
    """Remove links, emails, UPI IDs, phone numbers, @usernames and names given as "my name is ...". Returns (clean_text, counts)."""
    counts = {}
    for label, rx in (("LINK", URL_RE), ("EMAIL", EMAIL_RE), ("UPI_ID", UPI_RE), ("PHONE", PHONE_RE), ("USER", MENTION_RE), ("NAME", NAME_RE)):
        text, n = rx.subn(f"[{label}]", text)
        if n:
            counts[label] = n
    return text, counts


# ---------------------------------------------------------------- HTTP

class ApiError(Exception):
    def __init__(self, status, message, retry_after=None):
        super().__init__(f"HTTP {status}: {str(message)[:600]}")
        self.status = status
        self.message = str(message)
        self.retry_after = retry_after


class QuotaExhausted(ApiError):
    pass


def http_json(url, method="GET", headers=None, body=None, timeout=180):
    hdrs = {"User-Agent": USER_AGENT}
    hdrs.update(headers or {})
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        hdrs.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=data, method=method, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", errors="replace")
            return json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as e:
        msg = e.read().decode("utf-8", errors="replace")
        raise ApiError(e.code, msg, e.headers.get("Retry-After")) from None


DAILY_HINTS = ("perday", "daily", "requests_per_day", "tokensperday")


def with_retries(fn, tries=6, base=4.0):
    """Retry rate limits and server errors with backoff. A daily quota stop raises QuotaExhausted."""
    for attempt in range(tries):
        try:
            return fn()
        except ApiError as e:
            low = e.message.lower().replace(" ", "")
            if e.status == 429 and any(h.replace(" ", "") in low for h in DAILY_HINTS):
                raise QuotaExhausted(e.status, e.message) from None
            if e.status in (429, 500, 502, 503, 504) and attempt < tries - 1:
                wait = float(e.retry_after) if (e.retry_after or "").replace(".", "", 1).isdigit() else base * (2 ** attempt)
                print(f"   ...API busy or rate-limited (HTTP {e.status}); waiting {wait:.0f}s and retrying")
                time.sleep(min(wait, 120))
                continue
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            if attempt < tries - 1:
                wait = base * (2 ** attempt)
                print(f"   ...network problem ({e}); waiting {wait:.0f}s and retrying")
                time.sleep(min(wait, 120))
                continue
            raise


_last_call = [0.0]


def pace() -> None:
    try:
        gap = float(env("LLM_MIN_SECONDS_BETWEEN_CALLS", "5"))
    except ValueError:
        gap = 5.0
    wait = _last_call[0] + gap - time.time()
    if wait > 0:
        time.sleep(wait)
    _last_call[0] = time.time()


# ---------------------------------------------------------------- LLM providers

def to_openapi_schema(schema):
    """Convert a JSON schema to the older OpenAPI-style schema Gemini also accepts."""
    s = copy.deepcopy(schema)

    def walk(node):
        if isinstance(node, dict):
            node.pop("additionalProperties", None)
            if isinstance(node.get("type"), str):
                node["type"] = node["type"].upper()
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)
    walk(s)
    return s


_GEMINI_MODE = [None]


def gemini_generate(system_text, user_text, schema=None, model=None):
    key = env("GEMINI_API_KEY")
    if not key:
        raise SystemExit("GEMINI_API_KEY is empty. Open the .env file and paste your free key from aistudio.google.com.")
    model = model or env("GEMINI_MODEL", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    headers = {"x-goog-api-key": key}
    modes = ["json_schema", "openapi_schema", "prompt_only"] if schema else ["prompt_only"]
    if _GEMINI_MODE[0] and schema:
        modes = [_GEMINI_MODE[0]]
    last_error = None
    for mode in modes:
        gen = {"responseMimeType": "application/json"}
        if env("GEMINI_TEMPERATURE"):
            gen["temperature"] = float(env("GEMINI_TEMPERATURE"))
        if mode == "json_schema":
            gen["responseJsonSchema"] = schema
        elif mode == "openapi_schema":
            gen["responseSchema"] = to_openapi_schema(schema)
        body = {
            "systemInstruction": {"parts": [{"text": system_text}]},
            "contents": [{"role": "user", "parts": [{"text": user_text}]}],
            "generationConfig": gen,
        }
        try:
            resp = with_retries(lambda: (pace(), http_json(url, "POST", headers, body))[1])
        except QuotaExhausted:
            raise
        except ApiError as e:
            if e.status == 400 and mode != "prompt_only":
                last_error = e
                continue
            raise
        _GEMINI_MODE[0] = mode
        cands = resp.get("candidates") or []
        if not cands:
            raise ApiError(200, f"No answer returned: {json.dumps(resp.get('promptFeedback', {}))}")
        parts = cands[0].get("content", {}).get("parts", []) or []
        text = "".join(p.get("text", "") for p in parts if not p.get("thought"))
        usage = resp.get("usageMetadata", {})
        return text, {"model": model, "mode": mode, "finish": cands[0].get("finishReason"),
                      "in_tokens": usage.get("promptTokenCount"), "out_tokens": usage.get("candidatesTokenCount")}
    raise last_error


def groq_generate(system_text, user_text, schema=None, model=None):
    key = env("GROQ_API_KEY")
    if not key:
        raise SystemExit("GROQ_API_KEY is empty. Open the .env file and paste your free key from console.groq.com.")
    model = model or env("GROQ_MODEL", "openai/gpt-oss-120b")
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {key}"}
    body = {
        "model": model,
        "messages": [{"role": "system", "content": system_text}, {"role": "user", "content": user_text}],
        "response_format": {"type": "json_object"},
    }
    resp = with_retries(lambda: (pace(), http_json(url, "POST", headers, body))[1])
    choice = (resp.get("choices") or [{}])[0]
    text = (choice.get("message") or {}).get("content") or ""
    usage = resp.get("usage", {})
    return text, {"model": model, "mode": "json_object", "finish": choice.get("finish_reason"),
                  "in_tokens": usage.get("prompt_tokens"), "out_tokens": usage.get("completion_tokens")}


PROVIDERS = {"gemini": gemini_generate, "groq": groq_generate}


def parse_json_loose(text: str):
    text = (text or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?", "", text).rstrip("`").strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end > start:
            return json.loads(text[start:end + 1])
        raise


def primary_tags_path():
    """The tags file the analysis and dashboard use: PRIMARY_PROVIDER in .env, else the tags two AIs agree on
    (tags_confirmed.jsonl), else the first that exists."""
    wanted = env("PRIMARY_PROVIDER")
    order = [wanted] if wanted else ["confirmed", "gemini", "groq"]
    for prov in order:
        p = TAGGED / f"tags_{prov}.jsonl"
        if p.exists() and p.stat().st_size:
            return p
    return TAGGED / f"tags_{order[0]}.jsonl"


# ---------------------------------------------------------------- codebook

def load_codebook():
    return read_json(CONFIG / "codebook.json")


def field_map(cb):
    return {f["name"]: f for f in cb["fields"]}


def render_codebook(cb) -> str:
    lines = []
    for f in cb["fields"]:
        how = "pick ONE value" if f["kind"] == "single" else "pick ANY number of values (a list)"
        lines.append(f"\n### {f['name']} ({how})\n{f['question'] if 'question' in f else ''}".rstrip())
        for value, definition in f["values"].items():
            lines.append(f"- {value}: {definition}")
    lines.append("\n### Free-text fields")
    for t in cb["text_fields"]:
        lines.append(f"- {t['name']}: {t['rule']}")
    return "\n".join(lines).strip()


def item_schema(cb):
    props = {"id": {"type": "string"}}
    for f in cb["fields"]:
        values = list(f["values"].keys())
        if f["kind"] == "single":
            props[f["name"]] = {"type": "string", "enum": values}
        else:
            props[f["name"]] = {"type": "array", "items": {"type": "string", "enum": values}}
    for t in cb["text_fields"]:
        props[t["name"]] = {"type": "string"}
    return {"type": "object", "properties": props, "required": list(props.keys()), "additionalProperties": False}


def batch_schema(cb):
    return {"type": "object", "properties": {"items": {"type": "array", "items": item_schema(cb)}},
            "required": ["items"], "additionalProperties": False}


def tagger_system_prompt(cb) -> str:
    template = (PROMPTS / "tagger_system.md").read_text(encoding="utf-8")
    return template.replace("{{CODEBOOK}}", render_codebook(cb))


def prompt_version(cb) -> str:
    """Changes whenever the prompt or the tag list changes, so every result can be traced to its exact instructions."""
    return f"{cb.get('version', 'v?')}-{short_hash(tagger_system_prompt(cb) + json.dumps(batch_schema(cb), sort_keys=True), 8)}"


FALLBACKS = ("unknown", "unclear", "na", "not_applicable", "none", "none_mentioned", "not_specific", "0")


def fallback_value(values):
    for v in FALLBACKS:
        if v in values:
            return v
    return values[0]


def validate_tags(item: dict, cb) -> tuple:
    """Keep only allowed values. Returns (clean_tags, list_of_problems)."""
    problems, clean = [], {}
    for f in cb["fields"]:
        name, values = f["name"], list(f["values"].keys())
        raw = item.get(name)
        if f["kind"] == "single":
            raw = str(raw) if raw is not None else ""
            if raw in values:
                clean[name] = raw
            else:
                problems.append(f"{name}={raw!r} not allowed")
                clean[name] = fallback_value(values)
        else:
            if isinstance(raw, str):
                raw = [x.strip() for x in re.split(r"[;,]", raw) if x.strip()]
            raw = raw if isinstance(raw, list) else []
            kept = [str(x) for x in raw if str(x) in values]
            bad = [str(x) for x in raw if str(x) not in values]
            if bad:
                problems.append(f"{name} had unknown {bad}")
            clean[name] = list(dict.fromkeys(kept))
    for t in cb["text_fields"]:
        v = item.get(t["name"], "")
        clean[t["name"]] = v if isinstance(v, str) else ""
    return clean, problems


def _norm(s: str) -> str:
    s = (s or "").lower()
    for a, b in (("\u2019", "'"), ("\u2018", "'"), ("\u201c", '"'), ("\u201d", '"'), ("\u2026", "...")):
        s = s.replace(a, b)
    s = re.sub(r"\s+", " ", s)
    return s.strip(" .,!?\"'")


def close_calls():
    """Posts only the first AI counted as late money, read a third time. {post id: third reading} for those that hold up."""
    path = TAGGED / "close_calls_third.json"
    corpus = {r["item_id"]: r["text"] for r in read_csv(CLEAN / "corpus.csv")} if path.exists() else {}
    return {x["id"]: x for x in (read_json(path)["posts"] if path.exists() else [])
            if x["shared"] and x["late"] and quote_found(x["quote"], corpus.get(x["id"], "")) is True}


def quote_found(quote: str, text: str):
    """True if the quote appears in the post word for word (ignoring case and spacing); None if there is no quote."""
    if not (quote or "").strip():
        return None
    return _norm(quote) in _norm(text)


# ---------------------------------------------------------------- opportunity scoring (one formula for report and dashboard)

LATE = ("slow_over_week", "never_or_still_open")
LINKED_POSTS, LINKED_SOURCES = 3, 2  # overdue posts and separate sources needed before a blocker counts as linked to overdue money


def pooled_sources(by_platform, min_n):
    """Platforms with min_n+ relevant posts stand alone. Smaller ones are pooled into one group, so they still count."""
    groups = {p: v for p, v in by_platform.items() if len(v) >= min_n}
    small = [r for p, v in by_platform.items() if len(v) < min_n for r in v]
    if len(small) >= min_n or (small and not groups):
        groups["small sources"] = small
    return groups


def late_evidence(late_posts, late_sources):
    if late_posts >= LINKED_POSTS and late_sources >= LINKED_SOURCES:
        return "linked"
    return "hint" if late_posts else "unproven"


def compute_blockers(rel, codes, omap, min_n=10, pool=True, judgement=True):
    """rel: relevant rows, each {"item_id", "tags", "c": {"platform"}}. Returns blocker rows (sorted by posts),
    score rows (sorted by score), the platforms counted in the bias adjustment, and the post ids per blocker."""
    import collections as _c
    R = len(rel)
    by_platform = _c.defaultdict(list)
    for r in rel:
        by_platform[r["c"]["platform"]].append(r)
    big = pooled_sources(by_platform, min_n) if pool else {s: v for s, v in by_platform.items() if len(v) >= min_n}
    complaints = [r for r in rel if r["tags"]["post_type"] == "complaint"]
    others = [r for r in rel if r["tags"]["post_type"] != "complaint"]
    blocker_rows, score_rows, ids = [], [], {}
    for code in codes:
        hits = [r for r in rel if code in r["tags"]["blockers"]]
        n = len(hits)
        ids[code] = [r["item_id"] for r in hits]
        shares = [sum(code in r["tags"]["blockers"] for r in v) / len(v) for v in big.values()]
        adj = sum(shares) / len(shares) if shares else (n / R if R else 0)
        pains = [int(r["tags"]["pain_level"]) for r in hits]
        avg_pain = sum(pains) / len(pains) if pains else 0
        gt = _c.Counter(r["tags"]["group_type"] for r in hits if r["tags"]["group_type"] != "unknown")
        in_c = sum(code in r["tags"]["blockers"] for r in complaints)
        in_o = sum(code in r["tags"]["blockers"] for r in others)
        m = omap.get(code, {"bucket": "?", "influence": 0.5, "allowed": 0.5})
        weight = m["influence"] * m["allowed"] if judgement else 1
        late = [r for r in hits if r["tags"]["settle_speed"] in LATE]
        overdue = [r for r in late if r.get("overdue")]  # step 4c: someone hasn't paid or won't. An app fault alone is not proof of late payment
        late_src = sorted({r["c"]["platform"] for r in overdue})
        blocker_rows.append({"blocker": code, "posts": n, "share": round(n / R, 3) if R else 0,
                             "bias_adjusted_share": round(adj, 3), "avg_pain": round(avg_pain, 2),
                             "share_in_complaints": round(in_c / len(complaints), 3) if complaints else "",
                             "share_in_non_complaints": round(in_o / len(others), 3) if others else "",
                             "top_group": gt.most_common(1)[0][0] if gt else "", "bucket": m["bucket"]})
        score_rows.append({"blocker": code, "posts": n, "bias_adjusted_share": round(adj, 3),
                           "avg_pain": round(avg_pain, 2), "influence": m["influence"], "allowed": m["allowed"],
                           "bucket": m["bucket"], "raw": adj * (avg_pain / 3) * weight,
                           "small_sample": n < 10, "sources": len({r["c"]["platform"] for r in hits}),
                           "late_posts": len(late), "late_sources": late_src,
                           "late_ids": [r["item_id"] for r in late],
                           "overdue_ids": [r["item_id"] for r in overdue],
                           "evidence": late_evidence(len(overdue), len(late_src))})
    blocker_rows.sort(key=lambda x: -x["posts"])
    top = max((s["raw"] for s in score_rows), default=0) or 1
    for s in score_rows:
        s["score_0_100"] = round(100 * s["raw"] / top)
    # The goal is settling within 7 days, so proof of overdue money comes first and the score only orders within each level.
    level = {"linked": 0, "hint": 1, "unproven": 2}
    score_rows.sort(key=lambda x: (level[x["evidence"]], -x["raw"]))
    return blocker_rows, score_rows, sorted(big), ids


def rank_checks(rel, codes, omap, min_n=10):
    """The top three blockers under different assumptions. If they change, the ranking is not settled."""
    def top(**kw):
        rows = sorted(compute_blockers(rel, codes, omap, min_n, **kw)[1], key=lambda s: -s["raw"])
        return [s["blocker"] for s in rows if s["raw"] > 0][:3]
    gated = [s["blocker"] for s in compute_blockers(rel, codes, omap, min_n)[1] if s["posts"]][:3]
    return [{"check": "Proof of overdue money first (used here)", "top": gated},
            {"check": "Score only, small sources pooled", "top": top()},
            {"check": "Score only, small sources ignored (the old way)", "top": top(pool=False)},
            {"check": "Score only, without our own judgement weights", "top": top(judgement=False)}]


# ---------------------------------------------------------------- small table helper

def md_table(headers, rows) -> str:
    out = ["| " + " | ".join(str(h) for h in headers) + " |", "|" + "|".join("---" for _ in headers) + "|"]
    for r in rows:
        out.append("| " + " | ".join(str(c) for c in r) + " |")
    return "\n".join(out)


def pct(n, d) -> str:
    return f"{(100.0 * n / d):.0f}%" if d else "-"
