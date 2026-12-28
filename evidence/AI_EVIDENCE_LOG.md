# AI evidence log

What each AI did, how it was checked, and what the check changed. The engine records every run by itself in [evidence_log.csv](evidence_log.csv), and every choice is in [decisions.md](decisions.md).

| Step | Tool | What went in | What came out | How it was checked | What changed because of the check |
|---|---|---|---|---|---|
| Find posts the keywords missed | Gemini | 5,841 dropped posts | 728 sent back for a full read, 61 confirmed | 299 dropped posts, picked at random, re-read by an AI: none relevant | The keyword filter no longer works alone |
| Label posts | Gemini, [prompt](../prompts/tagger_system.md), [label list](../config/codebook.json) | 3,560 posts | 490 marked as about paying back | 100 posts labelled blind by Claude: 77% agreement on topic, below the 80% target | A post counts only if both AIs agree |
| Confirm the labels | Claude, blind | 490 posts | 308 confirmed | 14 off-topic comments then set aside by reading | 294 posts are used |
| Look for missed themes | Gemini, [prompt](../prompts/theme_discovery.md), and Claude | The posts about paying back | 3 suggestions | Compared with the label list | 1 marked as worth adding. The researcher approved all three decisions |
| Test possible causes | Gemini and Claude, [prompt](../prompts/causes.json) | 294 posts | 139 readings both AIs gave | Every quote matched to its post | 99 readings only one AI gave were dropped. No cause passes the bar |
| Check "late" | Gemini and Claude | 294 posts | 17 of the 24 unsettled posts are overdue or refused | Both AIs had to agree. The researcher then asked whether 21 was too low, which led to a search of every post | App faults are no longer shown as a cause. 2 overdue posts that had been left outside the main count were added |
| Re-read app reviews | Gemini and Claude | 2,032 posts | 452 about shared costs, 329 of them a problem or request | 134 turned-down posts re-read, none wrong | Kept as a separate group |
| Check quotes | Script | 419 quotes on the site | 419 found word for word | Exact match | Quotes that fail are hidden |
| Compare opportunities | Script, [definitions](../config/opportunities.json) | 294 posts | 11 areas, measured three ways | The order was tested under 5 priorities, by redrawing the posts 2,000 times and by removing one source at a time | Counting alone can't choose, so the main problem is a stated judgement. The old score was removed, because two of its parts were guesses |
| Translate posts | Gemini | 55 posts in Indian languages | English translations, for reading only | The researcher spotted a comment that didn't help, so Claude re-read all 55. No person has checked the translations | 14 comments taken out. The original text is still shown |
| Answer visitors' questions | Gemini | A visitor's question and one saved analysis | A short answer beside a chart | A script checks every number in the answer against the analysis | If a number doesn't match, the AI's text is dropped and a ready answer is shown |

## Where the two AIs disagreed

Of the posts the first AI gave a reason, this is how often the second AI, reading blind, gave the same one. Only the ones where both agree are counted.

| Opportunity | Second AI agreed | What it means |
|---|---|---|
| See how the amount was worked out | 35 of 40 | Clear to both |
| Make money easier to bring up | 9 of 11 | Clear, but few posts |
| Understand why a friend doesn't pay | 16 of 26 | They often differ on what counts as avoiding |
| Agree on the split before paying | 18 of 46 | Weak. Many are opinions about what is fair, not a real bill people disagreed on |

## What a person found

The researcher read 28 posts on 2026-12-25 without seeing the AI's answers: 23 of the 24 unsettled posts and 5 others. The 24th was added later, so no person has checked it. The answers are in [unsettled_answers.csv](../data/human/unsettled_answers.csv), exactly as given.

| Question | Same as the AI | What it means |
|---|---|---|
| Is someone late or refusing? (the 16 overdue posts they saw) | 14 of 16 | Supports the main count |
| Is it about a shared cost? | 23 of 28 | The person counted all 3 posts the AIs had rejected, so they may lean towards yes |
| What does it say about the money? | 20 of 23 | They differed on 3 posts |
| Did it pass 7 days? | 5 of 18, and 5 "can't tell" | Not usable yet. The question may have been unclear |

No label was changed because of this check.

## What is not done

- **Most labels have not been checked by a person.** The researcher checked 50 randomly picked quotes ([list](quotes_to_check.csv)): 49 were fair, and the label fit 44. It didn't fit 3, and they couldn't tell for 3. None of those 6 is about overdue money. One more, an overdue post, was first marked wrong, then changed after a second look. No label was changed. 100 posts (`data/human/hand_tag.html`) are still unchecked. Two AIs can share the same mistake.
- **Some choices are AI proposals.** The hypothesis results still need the researcher's approval. The researcher has approved the main problem and the theme decisions.
