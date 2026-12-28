# Data audit, 25 December 2026

> Counts are from the day of the audit. Later the same day, 11 hand-copied social posts and articles were recorded and 6 of them counted, so the site now shows 287 posts, not 281. The main count was also raised from 21 to 24, and overdue from 14 to 17 ([why](../evidence/decisions.md)). On 29 December, 79 more Play Store reviews were added, which makes it 294.

**Question:** are the filters hiding the posts that explain late payment?

**Answer:** mostly not. The sources rarely contain those stories. The data can show which problems people have with splitting apps. It is too thin to explain why people take more than 7 days to pay.

## Where every record goes

| Stage | In | Out | Removed | How |
|---|---|---|---|---|
| Remove duplicates | 14,554 | 13,189 | 1,365 | Rule |
| Not from India | 13,189 | 10,178 | 3,011 | Rule, plus 8 videos judged by reading |
| Under 4 words | 10,178 | 8,318 | 1,860 | Rule |
| No keyword, and a quick AI check said no | 8,318 | 3,479 | 4,839 | Rule and AI |
| First AI: about paying back | 3,479 | 476 | 3,003 | AI |
| Second AI agrees | 476 | 295 | 181 | AI |
| Off-topic comments set aside | 295 | 281 | 14 | Reading |

These are reviews and comments, not people. User names were never saved, so unique people can't be counted.

## Were useful posts lost?

Claude re-read 1,431 posts without seeing the earlier labels.

| Group | Re-read | Relevant | Overdue |
|---|---|---|---|
| Never read by the main AI | 200 | 2 | 0 |
| Under 4 words | 60 | 0 | 0 |
| First AI said "not relevant" | 160 | 0 | 0 |
| First AI said "about the app only" | 200 | 63 | 0 |
| The two AIs disagreed (all) | 181 | 72 | 0 |
| Not from India | 80 | 14 | 1 |

A sample can't prove zero: up to about 70 overdue posts could still sit among the 4,839 never read in full. The other re-read posts were the 281 themselves and 269 found by searching for typical phrases.

## What was fixed

1. **"Late" meant "unpaid".** Both AIs re-read all 281 posts with a stricter question. 16 are clearly overdue or refused: 14 of the original 21, plus 2 that had been missed. Only 4 clearly say more than 7 days. The researcher chose to keep the wider count of 21 on the site, so it is now worded as "not settled yet" instead of "late". The site splits them into 14 overdue or refused, 5 app or record problems and 2 unclear.
2. **App faults were counted as overdue money.** Not being able to open an app isn't an overdue payment, so "the app breaks" is shown as an app fault, not as a cause of late payment.
3. **App reviews were filed too broadly.** Of 1,965, both AIs agree 450 say something specific about shared costs: 327 name a problem or request, 123 a benefit. They stay separate from the 281. A check of 100 the first AI turned down found none wrong.

## What is still weak

- No person has checked the labels. The audit readers and the second AI are both Claude, so they can share mistakes. No precision or recall is claimed.
- 15 hand-picked Reddit posts supply 8 of the 16 overdue posts. Two comedy videos supply 57 of the 281.
- None of the overdue posts comes from someone who owes.
- 14 videos hit the comment limit, 31 returned no comments, and Apple shows at most 500 reviews per list.
