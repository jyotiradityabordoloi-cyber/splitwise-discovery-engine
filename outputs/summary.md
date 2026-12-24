# Discovery engine: findings

Tagged posts: 3479. Models: ['gemini-3.5-flash-lite']. Prompt versions: ['v2-87f0ad26'].

## 1. From collected posts to relevant posts

| platform | collected | sent to AI | tagged | about settling | app, other topic | not relevant |
|---|---|---|---|---|---|---|
| google_pay | 454 | 15 | 18 | 0 | 6 | 12 |
| other_split_apps | 603 | 579 | 579 | 16 | 563 | 0 |
| paytm | 406 | 12 | 13 | 0 | 3 | 10 |
| phonepe | 427 | 24 | 25 | 2 | 7 | 16 |
| reddit | 15 | 12 | 12 | 11 | 1 | 0 |
| splitkaro | 121 | 118 | 118 | 7 | 111 | 0 |
| splitwise | 863 | 846 | 846 | 69 | 776 | 1 |
| splitwise_android | 475 | 421 | 421 | 82 | 339 | 0 |
| youtube | 9825 | 753 | 1447 | 94 | 159 | 1194 |

## 2. Did the free keyword filter throw away useful posts?

Random sample of dropped posts checked by the AI: 299. Found relevant: 0 (0%).
Estimated relevant posts missed among all 5837 dropped posts: about 0.

## 3. Loud topics in app reviews that are NOT about settling (complaint bias)

| topic | posts | share of all tagged app reviews |
|---|---|---|
| praise_general | 785 | 39% |
| paywall_pricing | 439 | 22% |
| feature_request_other | 235 | 12% |
| ui_design | 154 | 8% |
| bugs_sync | 109 | 5% |
| na | 68 | 3% |
| other | 15 | 1% |

## 4. What keeps money unsettled (281 posts about settling)

| blocker | posts | share | bias-adjusted | avg pain (0-3) | in complaints | in non-complaints | top group | bucket |
|---|---|---|---|---|---|---|---|---|
| doubt_numbers | 35 | 12% | 16% | 2.06 | 30% | 2% | trip | C |
| split_disagreement | 18 | 6% | 4% | 1.39 | 10% | 4% | friends_general | C |
| unwilling_to_pay | 14 | 5% | 11% | 2.36 | 8% | 3% | friends_general | C |
| cannot_settle_one_bill | 11 | 4% | 3% | 1.36 | 5% | 3% | flatmates | A |
| who_pays_whom_confusion | 9 | 3% | 4% | 1.78 | 7% | 1% | event | C |
| awkward_to_ask | 9 | 3% | 12% | 1.78 | 1% | 4% | friends_general | C |
| payment_friction | 9 | 3% | 3% | 1.67 | 6% | 2% | trip | C |
| app_unreliable | 7 | 2% | 2% | 3.0 | 7% | 0% | friends_general | C |
| bill_not_final | 2 | 1% | 2% | 0.5 | 0% | 1% | trip | B |
| forgot_or_procrastinated | 2 | 1% | 2% | 2.0 | 1% | 1% | friends_general | C |
| paid_not_recorded | 1 | 0% | 0% | 1.0 | 0% | 1% |  | A |
| recording_effort_or_limits | 1 | 0% | 0% | 1.0 | 0% | 1% |  | A |

Bias-adjusted share = average of each platform's share (each app, YouTube, Reddit...), so one loud platform can't dominate. Sources with fewer than 10 posts are pooled into one group. Groups counted: ['other_split_apps', 'reddit', 'splitwise', 'splitwise_android', 'youtube'] When only one group counts, it equals the plain share.

## 5. Opportunity scorecard

Proof of overdue money comes first, because the goal is settling within 7 days. linked = 3+ overdue posts from 2+ sources, hint = 1 or more overdue posts, unproven = none. The score only orders blockers within a level.

Score = bias-adjusted share x (pain / 3) x product influence x fit with constraints, scaled so the top = 100. Influence and fit are our judgement from Part 2 (config/opportunity_map.json).

| rank | blocker | overdue money | overdue posts | score | posts | bias-adj share | pain | influence | fit | bucket | note |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | unwilling_to_pay | linked | 10 | 5 | 14 | 11% | 2.36 | 0.3 | 0.2 | C |  |
| 2 | awkward_to_ask | hint | 4 | 19 | 9 | 12% | 1.78 | 0.6 | 0.5 | C | small sample |
| 3 | forgot_or_procrastinated | hint | 2 | 1 | 2 | 2% | 2.0 | 0.3 | 0.2 | C | small sample |
| 4 | doubt_numbers | unproven | 0 | 100 | 35 | 16% | 2.06 | 1.0 | 1.0 | C |  |
| 5 | who_pays_whom_confusion | unproven | 0 | 22 | 9 | 4% | 1.78 | 1.0 | 1.0 | C | small sample |
| 6 | cannot_settle_one_bill | unproven | 0 | 11 | 11 | 3% | 1.36 | 1.0 | 1.0 | A |  |
| 7 | split_disagreement | unproven | 0 | 10 | 18 | 4% | 1.39 | 0.6 | 1.0 | C |  |
| 8 | app_unreliable | unproven | 0 | 5 | 7 | 2% | 3.0 | 0.3 | 1.0 | C | small sample |
| 9 | bill_not_final | unproven | 0 | 2 | 2 | 2% | 0.5 | 0.6 | 1.0 | B | small sample |
| 10 | payment_friction | unproven | 0 | 1 | 9 | 3% | 1.67 | 0.3 | 0.2 | C | small sample |
| 11 | recording_effort_or_limits | unproven | 0 | 1 | 1 | 0% | 1.0 | 1.0 | 1.0 | A | small sample |
| 12 | paid_not_recorded | unproven | 0 | 1 | 1 | 0% | 1.0 | 1.0 | 1.0 | A | small sample |

### Does the ranking hold up?

| assumption | first | second | third |
|---|---|---|---|
| Proof of overdue money first (used here) | unwilling_to_pay | awkward_to_ask | forgot_or_procrastinated |
| Score only, small sources pooled | doubt_numbers | who_pays_whom_confusion | awkward_to_ask |
| Score only, small sources ignored (the old way) | doubt_numbers | who_pays_whom_confusion | awkward_to_ask |
| Score only, without our own judgement weights | doubt_numbers | unwilling_to_pay | awkward_to_ask |

## 6. Who, where and how

### Group type

| value | posts | share |
|---|---|---|
| unknown | 123 | 44% |
| friends_general | 89 | 32% |
| flatmates | 25 | 9% |
| trip | 25 | 9% |
| couple | 8 | 3% |
| multiple | 7 | 2% |
| event | 2 | 1% |
| colleagues | 2 | 1% |

### Group size

| value | posts | share |
|---|---|---|
| unknown | 232 | 83% |
| 2 | 18 | 6% |
| 3_4 | 18 | 6% |
| 5_8 | 10 | 4% |
| 9_plus | 3 | 1% |

### Amount

| value | posts | share |
|---|---|---|
| unknown | 222 | 79% |
| medium_500_5000 | 22 | 8% |
| small_under_500 | 20 | 7% |
| large_over_5000 | 17 | 6% |

### Metric bucket (Part 2)

| value | posts | share |
|---|---|---|
| not_applicable | 242 | 86% |
| C_stuck | 26 | 9% |
| settled_fast | 4 | 1% |
| D_not_meant_to_settle | 4 | 1% |
| B_not_due_yet | 4 | 1% |
| A_paid_not_recorded | 1 | 0% |

### How people settled

| value | posts | share |
|---|---|---|
| unknown | 254 | 90% |
| not_settled | 19 | 7% |
| recorded_in_app | 5 | 2% |
| offset_by_other_expenses | 1 | 0% |
| cash | 1 | 0% |
| upi_outside_app | 1 | 0% |

### Recorded in the app?

| value | posts | share |
|---|---|---|
| unclear | 244 | 87% |
| yes | 22 | 8% |
| no | 15 | 5% |

### Writer's role

| value | posts | share |
|---|---|---|
| observer | 131 | 47% |
| unclear | 69 | 25% |
| paid_first_is_owed | 46 | 16% |
| owes | 19 | 7% |
| organiser | 16 | 6% |

### Trust in the numbers

| value | posts | share |
|---|---|---|
| none | 205 | 73% |
| doubts_balance | 63 | 22% |
| trusts_balance | 9 | 3% |
| checks_math | 6 | 2% |

### Talk outside the app

| value | posts | share |
|---|---|---|
| none_mentioned | 267 | 95% |
| chat_message | 7 | 2% |
| in_person | 6 | 2% |
| avoids_talking | 2 | 1% |

### Why people add shared expenses

| value | posts | share |
|---|---|---|
| not_mentioned | 95 | 34% |
| keep_it_fair | 93 | 33% |
| trip_or_event_costs | 46 | 16% |
| one_paid_for_group | 44 | 16% |
| household_bills | 34 | 12% |
| memory_aid | 31 | 11% |
| avoid_money_talk | 7 | 2% |

### Workarounds outside the app

| value | posts | share |
|---|---|---|
| none | 252 | 90% |
| one_person_pays_all | 10 | 4% |
| own_tally | 7 | 2% |
| (nothing tagged) | 4 | 1% |
| chat_tally | 4 | 1% |
| other_app | 2 | 1% |
| upi_request_outside | 2 | 1% |

### What people ask for

| value | posts | share |
|---|---|---|
| none | 130 | 46% |
| clearer_breakdown | 51 | 18% |
| other | 43 | 15% |
| in_app_payment | 32 | 11% |
| reminders_nudges | 15 | 5% |
| free_features | 5 | 2% |
| easier_recording | 4 | 1% |
| (nothing tagged) | 3 | 1% |
| close_or_finalize | 2 | 1% |

Note: reminders and in-app payment are outside the project's constraints. Look for the need behind them.

### Metric bucket by group type

| group | posts | A_paid_not_recorded | B_not_due_yet | C_stuck | D_not_meant_to_settle | settled_fast | not_applicable |
|---|---|---|---|---|---|---|---|
| friends_general | 89 | 0% | 0% | 11% | 1% | 0% | 88% |
| flatmates | 25 | 0% | 4% | 16% | 0% | 0% | 80% |
| trip | 25 | 0% | 12% | 4% | 0% | 8% | 76% |
| couple | 8 | 0% | 0% | 0% | 38% | 12% | 50% |
| multiple | 7 | 0% | 0% | 0% | 0% | 0% | 100% |

### Settle speed by group type (posts that state a speed)

| group_type | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| friends_general | 8 | 0% | 0% | 100% |
| flatmates | 5 | 20% | 0% | 80% |
| trip | 2 | 100% | 0% | 0% |
| couple | 1 | 100% | 0% | 0% |
| colleagues | 1 | 0% | 0% | 100% |

### Settle speed by group size (posts that state a speed)

| group_size | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| 2 | 6 | 33% | 0% | 67% |
| 3_4 | 3 | 0% | 0% | 100% |
| 5_8 | 2 | 50% | 0% | 50% |
| 9_plus | 2 | 0% | 0% | 100% |

### Settle speed by amount (posts that state a speed)

| amount | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| medium_500_5000 | 1 | 0% | 0% | 100% |
| small_under_500 | 5 | 20% | 0% | 80% |
| large_over_5000 | 3 | 0% | 0% | 100% |

## 7. What fast settlers do differently (the quiet side)

Fast: 5 posts. Slow or never: 21 posts. Public posts under-represent fast settlers, so treat this as a lead for the interviews, not a conclusion.

| field | value | fast settlers | slow settlers |
|---|---|---|---|
| settle_methods | not_settled | 0% | 90% |
| settle_methods | unknown | 80% | 10% |
| trust_signals | doubts_balance | 0% | 14% |
| trust_signals | none | 80% | 86% |
| off_app_talk | none_mentioned | 100% | 86% |
| group_type | flatmates | 20% | 19% |
| group_type | friends_general | 0% | 38% |
| group_type | unknown | 20% | 38% |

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

- Quotes found word for word in the post: 801 of 830 (97%).
- Posts where the AI used a value not on the tag list (auto-corrected): 0 (0%).
- Relevant posts tagged with low confidence: 1 (0%).
- Human agreement and AI-vs-AI agreement: see outputs/validation_report.md (step 8).
