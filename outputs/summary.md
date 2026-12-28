# Discovery engine: findings

Tagged posts: 3560. Models: ['gemini-3.5-flash-lite']. Prompt versions: ['v2-87f0ad26'].

## 1. From collected posts to relevant posts

| platform | collected | sent to AI | tagged | about settling | app, other topic | not relevant |
|---|---|---|---|---|---|---|
| blog | 2 | 2 | 2 | 1 | 0 | 1 |
| google_pay | 454 | 15 | 18 | 0 | 6 | 12 |
| other_split_apps | 603 | 579 | 579 | 16 | 563 | 0 |
| paytm | 406 | 12 | 13 | 0 | 3 | 10 |
| phonepe | 427 | 24 | 25 | 2 | 7 | 16 |
| reddit | 15 | 12 | 12 | 11 | 1 | 0 |
| social | 9 | 6 | 6 | 5 | 1 | 0 |
| splitkaro | 121 | 118 | 118 | 7 | 111 | 0 |
| splitwise | 863 | 846 | 846 | 69 | 776 | 1 |
| splitwise_android | 554 | 492 | 492 | 89 | 403 | 0 |
| youtube | 9825 | 753 | 1449 | 94 | 161 | 1194 |

## 2. Did the free keyword filter throw away useful posts?

Random sample of dropped posts checked by the AI: 299. Found relevant: 0 (0%).
Estimated relevant posts missed among all 5841 dropped posts: about 0.

## 3. Loud topics in app reviews that are NOT about settling (complaint bias)

| topic | posts | share of all tagged app reviews |
|---|---|---|
| praise_general | 786 | 38% |
| paywall_pricing | 479 | 23% |
| feature_request_other | 243 | 12% |
| ui_design | 160 | 8% |
| bugs_sync | 116 | 6% |
| na | 68 | 3% |
| other | 17 | 1% |

## 4. What keeps money unsettled (294 posts about settling)

| blocker | posts | share | bias-adjusted | avg pain (0-3) | in complaints | in non-complaints | top group | bucket |
|---|---|---|---|---|---|---|---|---|
| doubt_numbers | 35 | 12% | 14% | 2.06 | 29% | 2% | trip | C |
| split_disagreement | 18 | 6% | 3% | 1.39 | 9% | 4% | friends_general | C |
| unwilling_to_pay | 15 | 5% | 10% | 2.33 | 7% | 4% | friends_general | C |
| cannot_settle_one_bill | 11 | 4% | 2% | 1.36 | 4% | 3% | flatmates | A |
| who_pays_whom_confusion | 9 | 3% | 4% | 1.78 | 6% | 1% | event | C |
| awkward_to_ask | 9 | 3% | 10% | 1.78 | 1% | 4% | friends_general | C |
| payment_friction | 9 | 3% | 3% | 1.67 | 6% | 2% | trip | C |
| app_unreliable | 8 | 3% | 6% | 2.88 | 7% | 0% | friends_general | C |
| bill_not_final | 2 | 1% | 2% | 0.5 | 0% | 1% | trip | B |
| forgot_or_procrastinated | 2 | 1% | 2% | 2.0 | 1% | 0% | friends_general | C |
| paid_not_recorded | 1 | 0% | 0% | 1.0 | 0% | 0% |  | A |
| recording_effort_or_limits | 1 | 0% | 0% | 1.0 | 0% | 0% |  | A |

Bias-adjusted share = average of each platform's share (each app, YouTube, Reddit...), so one loud platform can't dominate. Sources with fewer than 10 posts are pooled into one group. Groups counted: ['other_split_apps', 'reddit', 'small sources', 'splitwise', 'splitwise_android', 'youtube'] When only one group counts, it equals the plain share.

## 5. Reasons against overdue money

Proof of overdue money comes first, because the goal is settling within 7 days. linked = 3+ overdue posts from 2+ sources, hint = 2 or more overdue posts, unproven = fewer. There is no blended score. The opportunity comparison is in opportunities.json (step 14).

| blocker | overdue money | overdue posts | posts | bias-adj share | pain | bucket | note |
|---|---|---|---|---|---|---|---|
| unwilling_to_pay | linked | 10 | 15 | 10% | 2.33 | C |  |
| awkward_to_ask | hint | 5 | 9 | 10% | 1.78 | C | small sample |
| forgot_or_procrastinated | hint | 2 | 2 | 2% | 2.0 | C | small sample |
| doubt_numbers | unproven | 0 | 35 | 14% | 2.06 | C |  |
| app_unreliable | unproven | 0 | 8 | 6% | 2.88 | C | small sample |
| who_pays_whom_confusion | unproven | 0 | 9 | 4% | 1.78 | C | small sample |
| payment_friction | unproven | 0 | 9 | 3% | 1.67 | C | small sample |
| split_disagreement | unproven | 0 | 18 | 3% | 1.39 | C |  |
| cannot_settle_one_bill | unproven | 0 | 11 | 2% | 1.36 | A |  |
| bill_not_final | unproven | 0 | 2 | 2% | 0.5 | B | small sample |
| recording_effort_or_limits | unproven | 0 | 1 | 0% | 1.0 | A | small sample |
| paid_not_recorded | unproven | 0 | 1 | 0% | 1.0 | A | small sample |

### Does the ranking hold up?

| assumption | first | second | third |
|---|---|---|---|
| Proof of overdue money first (used here) | unwilling_to_pay | awkward_to_ask | forgot_or_procrastinated |
| Share x pain, small sources pooled | doubt_numbers | unwilling_to_pay | app_unreliable |
| Share x pain, small sources ignored | doubt_numbers | unwilling_to_pay | awkward_to_ask |

## 6. Who, where and how

### Group type

| value | posts | share |
|---|---|---|
| unknown | 127 | 43% |
| friends_general | 92 | 31% |
| trip | 27 | 9% |
| flatmates | 26 | 9% |
| multiple | 9 | 3% |
| couple | 9 | 3% |
| event | 2 | 1% |
| colleagues | 2 | 1% |

### Group size

| value | posts | share |
|---|---|---|
| unknown | 242 | 82% |
| 2 | 21 | 7% |
| 3_4 | 18 | 6% |
| 5_8 | 10 | 3% |
| 9_plus | 3 | 1% |

### Amount

| value | posts | share |
|---|---|---|
| unknown | 231 | 79% |
| medium_500_5000 | 23 | 8% |
| small_under_500 | 20 | 7% |
| large_over_5000 | 20 | 7% |

### Metric bucket (Part 2)

| value | posts | share |
|---|---|---|
| not_applicable | 254 | 86% |
| C_stuck | 27 | 9% |
| settled_fast | 4 | 1% |
| D_not_meant_to_settle | 4 | 1% |
| B_not_due_yet | 4 | 1% |
| A_paid_not_recorded | 1 | 0% |

### How people settled

| value | posts | share |
|---|---|---|
| unknown | 265 | 90% |
| not_settled | 20 | 7% |
| recorded_in_app | 5 | 2% |
| offset_by_other_expenses | 2 | 1% |
| cash | 1 | 0% |
| upi_outside_app | 1 | 0% |

### Recorded in the app?

| value | posts | share |
|---|---|---|
| unclear | 254 | 86% |
| yes | 24 | 8% |
| no | 16 | 5% |

### Writer's role

| value | posts | share |
|---|---|---|
| observer | 137 | 47% |
| unclear | 70 | 24% |
| paid_first_is_owed | 50 | 17% |
| owes | 19 | 6% |
| organiser | 18 | 6% |

### Trust in the numbers

| value | posts | share |
|---|---|---|
| none | 213 | 72% |
| doubts_balance | 66 | 22% |
| trusts_balance | 11 | 4% |
| checks_math | 6 | 2% |

### Talk outside the app

| value | posts | share |
|---|---|---|
| none_mentioned | 280 | 95% |
| chat_message | 7 | 2% |
| in_person | 6 | 2% |
| avoids_talking | 2 | 1% |

### Why people add shared expenses

| value | posts | share |
|---|---|---|
| not_mentioned | 97 | 33% |
| keep_it_fair | 96 | 33% |
| trip_or_event_costs | 50 | 17% |
| one_paid_for_group | 48 | 16% |
| household_bills | 39 | 13% |
| memory_aid | 34 | 12% |
| avoid_money_talk | 7 | 2% |

### Workarounds outside the app

| value | posts | share |
|---|---|---|
| none | 259 | 88% |
| one_person_pays_all | 12 | 4% |
| own_tally | 9 | 3% |
| (nothing tagged) | 4 | 1% |
| chat_tally | 4 | 1% |
| other_app | 3 | 1% |
| upi_request_outside | 3 | 1% |
| round_off_or_waive | 1 | 0% |

### What people ask for

| value | posts | share |
|---|---|---|
| none | 137 | 47% |
| clearer_breakdown | 53 | 18% |
| other | 44 | 15% |
| in_app_payment | 33 | 11% |
| reminders_nudges | 16 | 5% |
| free_features | 6 | 2% |
| easier_recording | 4 | 1% |
| (nothing tagged) | 3 | 1% |
| close_or_finalize | 2 | 1% |

Note: reminders and in-app payment are outside the project's constraints. Look for the need behind them.

### Metric bucket by group type

| group | posts | A_paid_not_recorded | B_not_due_yet | C_stuck | D_not_meant_to_settle | settled_fast | not_applicable |
|---|---|---|---|---|---|---|---|
| friends_general | 92 | 0% | 0% | 11% | 1% | 0% | 88% |
| trip | 27 | 0% | 11% | 4% | 0% | 7% | 78% |
| flatmates | 26 | 0% | 4% | 19% | 0% | 0% | 77% |
| multiple | 9 | 0% | 0% | 0% | 0% | 0% | 100% |
| couple | 9 | 0% | 0% | 0% | 33% | 11% | 56% |

### Settle speed by group type (posts that state a speed)

| group_type | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| friends_general | 8 | 0% | 0% | 100% |
| trip | 2 | 100% | 0% | 0% |
| flatmates | 6 | 17% | 0% | 83% |
| couple | 1 | 100% | 0% | 0% |
| colleagues | 1 | 0% | 0% | 100% |

### Settle speed by group size (posts that state a speed)

| group_size | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| 2 | 7 | 29% | 0% | 71% |
| 3_4 | 3 | 0% | 0% | 100% |
| 5_8 | 2 | 50% | 0% | 50% |
| 9_plus | 2 | 0% | 0% | 100% |

### Settle speed by amount (posts that state a speed)

| amount | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| medium_500_5000 | 1 | 0% | 0% | 100% |
| small_under_500 | 5 | 20% | 0% | 80% |
| large_over_5000 | 4 | 0% | 0% | 100% |

## 7. What fast settlers do differently (the quiet side)

Fast: 5 posts. Slow or never: 24 posts. Public posts under-represent fast settlers, so treat this as a lead for the interviews, not a conclusion.

| field | value | fast settlers | slow settlers |
|---|---|---|---|
| settle_methods | not_settled | 0% | 83% |
| settle_methods | unknown | 80% | 17% |
| trust_signals | doubts_balance | 0% | 12% |
| trust_signals | none | 80% | 88% |
| off_app_talk | chat_message | 0% | 12% |
| off_app_talk | none_mentioned | 100% | 83% |
| group_type | flatmates | 20% | 21% |
| group_type | friends_general | 0% | 38% |
| group_type | trip | 40% | 4% |
| group_type | unknown | 20% | 33% |

## 8. Blockers that appear together

| blocker A | blocker B | posts |
|---|---|---|
| awkward_to_ask | split_disagreement | 3 |
| awkward_to_ask | unwilling_to_pay | 2 |
| doubt_numbers | who_pays_whom_confusion | 1 |
| awkward_to_ask | forgot_or_procrastinated | 1 |
| forgot_or_procrastinated | unwilling_to_pay | 1 |
| app_unreliable | doubt_numbers | 1 |

## 9. Data quality checks

- Quotes found word for word in the post: 817 of 846 (97%).
- Posts where the AI used a value not on the tag list (auto-corrected): 0 (0%).
- Relevant posts tagged with low confidence: 1 (0%).
- Human agreement and AI-vs-AI agreement: see outputs/validation_report.md (step 8).
