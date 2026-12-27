"""Count the survey answers (research/survey.md) and write totals only to outputs/survey.json.

The answers themselves stay in data/raw/survey/, which is never published. Times and the free-text box are dropped
as soon as the file is read, because some people typed their name there.

    python engine/16_survey.py path/to/form_responses.csv    first run, from the Google Form export
    python engine/16_survey.py                               count again from the stored answers
"""
import csv
import json
import random
import sys

from common import ROOT

STORE = ROOT / "data" / "raw" / "survey" / "answers.csv"
FIELDS = ["shared", "track", "group", "part", "share", "time", "slow", "checked", "asked", "marked"]
IN_TIME = ["Same day", "2 to 7 days"]
LATE = ["8 to 30 days", "More than 30 days", "Someone still hasn't paid"]  # the cost is more than 7 days old, so "still hasn't paid" is past 7 days
UNCLEAR = ["We never planned to settle it exactly", "I don't know"]
QUESTIONS = {  # the words on the form, and every choice that is not already listed in OPTIONS
    "shared": ("In the last 3 months, have you shared a cost with other people?", ["Yes", "No"]),
    "track": ("How do you usually keep track of who owes what?", None),
    "group": ("Who was the shared cost with?", ["Friends on a trip", "Friends (food, movie, party)", "Flatmates", "Colleagues", "Partner", "Family", "Other"]),
    "part": ("What was your part in it?", ["I paid first and others owed me", "Someone else paid and I owed them", "Both: I paid for some things and owed for others"]),
    "share": ("Roughly how much was one person's share?", ["Under ₹500", "₹500 to ₹2,000", "₹2,001 to ₹5,000", "Over ₹5,000", "Not sure"]),
    "time": ("How long did it take until everyone had paid?", IN_TIME + LATE + UNCLEAR),
    "slow": ("Did anything slow it down?", None),
    "checked": ("Before paying, did anyone check or question the amount?", ["Yes, and it delayed the payment", "Yes, but it didn't delay anything", "No", "Not sure"]),
    "asked": ("Did anyone have to ask for the money?", ["No, people paid without being asked", "Yes, asked once", "Yes, asked more than once", "Someone wanted to ask but didn't", "Not sure"]),
    "marked": ("After people paid, was it marked as paid?", ["Yes, all of it", "Only some of it", "No, it still showed as owed", "We don't keep track anywhere", "Nobody has paid yet", "Not sure"]),
}
OPTIONS = {
    "track": ["Splitwise", "Another splitting app", "Split feature in Google Pay, PhonePe or Paytm", "WhatsApp messages", "Notes or a spreadsheet", "I just remember", "We don't keep track"],
    "slow": ["Nothing, it was quick", "Waiting for the trip or month to end, or for all bills to be added", "The amount looked wrong or wasn't clear", "It wasn't clear who should pay whom",
             "We disagreed on how to split it", "Someone forgot or kept putting it off", "Someone was short of money", "Someone avoided paying or ignored it",
             "It felt uncomfortable to ask for the money", "The amount felt too small to bother with", "Paying itself was a problem (no UPI ID, failed payment)"],
}


def picked(field, value):
    """Options contain commas, so look for each option instead of splitting the text."""
    return [o for o in OPTIONS[field] if o in value] if field in OPTIONS else [value]


def store(path):
    rows = list(csv.reader(open(path, encoding="utf-8-sig", newline="")))[1:]
    kept = [[v.strip().replace("\u2019", "'") for v in r[1:11]] for r in rows]  # no time, no free text
    random.shuffle(kept)  # the order no longer says who answered when
    STORE.parent.mkdir(parents=True, exist_ok=True)
    with open(STORE, "w", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows([FIELDS, *kept])


def main():
    if len(sys.argv) > 1:
        store(sys.argv[1])
    every = list(csv.DictReader(open(STORE, encoding="utf-8", newline="")))
    rows = [r for r in every if r["shared"] == "Yes"]
    side = {"in_time": IN_TIME, "late": LATE, "unclear": UNCLEAR}
    strange = [r["time"] for r in rows if r["time"] not in IN_TIME + LATE + UNCLEAR]
    if strange:
        sys.exit(f"Unknown time answers: {strange}")
    groups = {k: [r for r in rows if r["time"] in v] for k, v in side.items()}

    def count(field):
        seen = {}
        for r in rows:
            where = next(k for k, v in side.items() if r["time"] in v)
            for o in picked(field, r[field]):
                c = seen.setdefault(o, {"label": o, "n": 0, "in_time": 0, "late": 0})
                c["n"] += 1
                if where != "unclear":
                    c[where] += 1
        return sorted(seen.values(), key=lambda c: (-c["n"], c["label"]))

    yes = sum(r["shared"] == "Yes" for r in every)
    questions = []
    for key, (text, choices) in QUESTIONS.items():
        choices = choices or OPTIONS[key]
        got = {c["label"]: c for c in count(key)} if key != "shared" else {a: {"label": a, "n": n, "in_time": 0, "late": 0} for a, n in (("Yes", yes), ("No", len(every) - yes))}
        if set(got) - set(choices):
            sys.exit(f"Answers that are not on the form, in {key}: {set(got) - set(choices)}")
        ordered = choices if key in ("share", "time", "shared") else sorted(got, key=lambda a: -got[a]["n"])
        questions.append({"key": key, "question": text, "of": len(every) if key == "shared" else len(rows), "many": key in OPTIONS,
                          "options": [got[a] for a in ordered if a in got], "none": [a for a in choices if a not in got]})
    # Answers that don't fit together. They are counted as given, and the number is shown.
    clash = [r for r in rows if (r["time"] == "Same day" and r["checked"] == "Yes, and it delayed the payment")
             or (r["marked"] == "Nobody has paid yet" and r["time"] in IN_TIME + LATE[:2])
             or ("Nothing, it was quick" in r["slow"] and len(picked("slow", r["slow"])) > 1)]
    out = {"answered": len(every), "shared": len(rows), **{k: len(v) for k, v in groups.items()}, "clash": len(clash),
           "still_open": sum(r["time"] == LATE[2] for r in rows), "questions": questions, **{f: count(f) for f in FIELDS[1:]}}
    path = ROOT / "outputs" / "survey.json"
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(every)} answered, {len(rows)} shared a cost: " + ", ".join(f"{k} {len(v)}" for k, v in groups.items()) + f", clash {len(clash)}")
    for f in FIELDS[1:]:
        print(f"\n{f}", *[f"  {c['n']:2d} (in time {c['in_time']}, late {c['late']}) {c['label']}" for c in out[f]], sep="\n")


if __name__ == "__main__":
    main()
