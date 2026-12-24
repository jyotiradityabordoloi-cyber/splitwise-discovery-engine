# AI evidence log

What each AI did, how it was checked, and what the check changed. The engine records every run by itself in [evidence_log.csv](evidence_log.csv), and every choice is in [decisions.md](decisions.md).

| Step | Tool | What went in | What came out | How it was checked | What changed because of the check |
|---|---|---|---|---|---|
| Find posts the keywords missed | Gemini | 5,837 dropped posts | 726 sent back for a full read, 61 confirmed | 299 dropped posts, picked at random, re-read by an AI: none relevant | The keyword filter no longer works alone |
| Label posts | Gemini, [prompt](../prompts/tagger_system.md), [label list](../config/codebook.json) | 3,479 posts | 476 marked as about paying back | 100 posts labelled blind by Claude: 77% agreement on topic, below the 80% target | A post counts only if both AIs agree |
| Confirm the labels | Claude, blind | 476 posts | 295 confirmed | 14 off-topic comments then set aside by reading | 281 posts are used |
| Look for missed themes | Gemini, [prompt](../prompts/theme_discovery.md), and Claude | The posts about paying back | 3 suggestions | Compared with the label list | 1 marked as worth adding, waiting for the researcher |
| Test possible causes | Gemini and Claude, [prompt](../prompts/causes.json) | 281 posts | 136 readings both AIs gave | Every quote matched to its post | 90 readings only one AI gave were dropped. No cause passes the bar |
| Check "late" | Gemini and Claude | 281 posts | 14 of the 21 unsettled posts are overdue or refused | Both AIs had to agree | App faults are no longer shown as a cause |
| Re-read app reviews | Gemini and Claude | 1,965 posts | 450 about shared costs, 327 of them a problem or request | 100 turned-down posts re-read, none wrong | Kept as a separate group |
| Check quotes | Script | 403 quotes on the site | 403 found word for word | Exact match | Quotes that fail are hidden |
| Compare opportunities | Script, [definitions](../config/opportunities.json) | 281 posts | 11 areas, measured three ways | The order was tested under 5 priorities, by redrawing the posts 2,000 times and by removing one source at a time | Counting alone can't choose, so the main problem is a stated judgement. The old score was removed, because two of its parts were guesses |

## Where the two AIs disagreed

Of the posts the first AI gave a reason, this is how often the second AI, reading blind, gave the same one. Only the ones where both agree are counted.

| Opportunity | Second AI agreed | What it means |
|---|---|---|
| See how the amount was worked out | 35 of 40 | Clear to both |
| Make money easier to bring up | 9 of 11 | Clear, but few posts |
| Understand why a friend doesn't pay | 15 of 25 | They often differ on what counts as avoiding |
| Agree on the split before paying | 18 of 46 | Weak. Many are opinions about what is fair, not a real bill people disagreed on |

## What a person found

The researcher read 28 posts on 2026-12-25 without seeing the AI's answers: the 21 unsettled posts and 7 others. The answers are in [unsettled_answers.csv](../data/human/unsettled_answers.csv), exactly as given.

| Question | Same as the AI | What it means |
|---|---|---|
| Is someone late or refusing? (the 14 overdue posts) | 12 of 14 | Supports the main count |
| Is it about a shared cost? | 23 of 28 | The person counted all 3 posts the AIs had rejected, so they may lean towards yes |
| What does it say about the money? | 20 of 23 | They differed on 3 posts |
| Did it pass 7 days? | 5 of 18, and 5 "can't tell" | Not usable yet. The question may have been unclear |

No label was changed because of this check.

## What is not done

- **Most labels have not been checked by a person.** 100 posts (`data/human/hand_tag.html`) and 50 quotes ([list](quotes_to_check.csv)) are waiting. Two AIs can share the same mistake.
- **Some choices are AI proposals.** The opportunity areas, the hypothesis results and the theme decisions need the researcher's approval.
