"""Step 0: check your keys work and see which free models you can use. Never prints the keys themselves.

Run:  python engine/00_check_setup.py
"""
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ApiError, env, gemini_generate, groq_generate, http_json, log_evidence, parse_json_loose, setup  # noqa: E402

TINY = {"type": "object", "properties": {"ok": {"type": "boolean"}}, "required": ["ok"]}


def check_gemini():
    key = env("GEMINI_API_KEY")
    if not key:
        print("Gemini: no key yet (GEMINI_API_KEY is empty in .env)")
        return
    try:
        res = http_json("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", headers={"x-goog-api-key": key})
    except ApiError as e:
        print(f"Gemini: key rejected or unreachable ({e.status}). Check the key in .env.")
        return
    names = sorted(m["name"].split("/")[-1] for m in res.get("models", [])
                   if "generateContent" in m.get("supportedGenerationMethods", []) and "gemini" in m["name"])
    print("Gemini models your key can call:\n  " + "\n  ".join(names))
    model = env("GEMINI_MODEL", "gemini-2.5-flash")
    if model not in names:
        print(f"  !! GEMINI_MODEL={model} is not in this list. Pick a 'flash' model from the list and put it in .env.")
        return
    try:
        text, meta = gemini_generate("Reply with JSON only.", 'Return {"ok": true}', TINY)
        print(f"Gemini test call OK with {model} (structured-output mode: {meta['mode']}); answer: {parse_json_loose(text)}")
        print("  Your free-tier limits for this model are shown in AI Studio (aistudio.google.com) under rate limits.")
        log_evidence("setup_check", f"gemini:{model}", "", 1, 1, f"structured output mode {meta['mode']}")
    except ApiError as e:
        print(f"Gemini test call failed: {e}")


def check_groq():
    key = env("GROQ_API_KEY")
    if not key:
        print("Groq: no key (optional; only needed for the cross-check)")
        return
    try:
        res = http_json("https://api.groq.com/openai/v1/models", headers={"Authorization": f"Bearer {key}"})
    except ApiError as e:
        print(f"Groq: key rejected or unreachable ({e.status}).")
        return
    names = sorted(m["id"] for m in res.get("data", []))
    print("Groq models your key can call:\n  " + "\n  ".join(names))
    model = env("GROQ_MODEL", "openai/gpt-oss-120b")
    if model not in names:
        print(f"  !! GROQ_MODEL={model} is not in this list. Pick a large model from the list and put it in .env.")
        return
    try:
        text, meta = groq_generate("Reply with JSON only.", 'Return the JSON {"ok": true}')
        print(f"Groq test call OK with {model}; answer: {parse_json_loose(text)}")
        log_evidence("setup_check", f"groq:{model}", "", 1, 1, "json_object mode")
    except ApiError as e:
        print(f"Groq test call failed: {e}")


def check_youtube():
    key = env("YOUTUBE_API_KEY")
    if not key:
        print("YouTube: no key yet (YOUTUBE_API_KEY is empty in .env)")
        return
    url = "https://www.googleapis.com/youtube/v3/videos?" + urllib.parse.urlencode({"part": "id", "id": "jNQXAC9IVRw", "key": key})
    try:
        res = http_json(url)
        print("YouTube key OK" if res.get("items") else "YouTube answered but returned nothing - check the key.")
    except ApiError as e:
        print(f"YouTube key problem ({e.status}): is 'YouTube Data API v3' enabled for this key's project?")


def main():
    setup()
    print(f"Python {sys.version.split()[0]}\n")
    check_gemini()
    print()
    check_groq()
    print()
    check_youtube()


if __name__ == "__main__":
    main()
