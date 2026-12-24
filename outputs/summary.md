# Discovery engine: findings

Tagged posts: 1739. Models: ['gemini-3.5-flash-lite']. Prompt versions: ['v2-87f0ad26'].

## 1. From collected posts to relevant posts

| platform | collected | sent to AI | tagged | about settling | app, other topic | not relevant |
|---|---|---|---|---|---|---|
| google_pay | 454 | 15 | 15 | 0 | 5 | 10 |
| paytm | 406 | 12 | 12 | 0 | 2 | 10 |
| phonepe | 427 | 24 | 24 | 2 | 7 | 15 |
| reddit | 10 | 10 | 10 | 9 | 1 | 0 |
| splitkaro | 121 | 118 | 118 | 7 | 111 | 0 |
| splitwise | 490 | 474 | 474 | 32 | 441 | 1 |
| splitwise_android | 475 | 421 | 421 | 82 | 339 | 0 |
| youtube | 8704 | 665 | 665 | 24 | 40 | 601 |

## 2. Did the free keyword filter throw away useful posts?

Random sample of dropped posts checked by the AI: 267. Found relevant: 2 (1%).
Estimated relevant posts missed among all 5061 dropped posts: about 38.

## 3. Loud topics in app reviews that are NOT about settling (complaint bias)

| topic | posts | share of all tagged app reviews |
|---|---|---|
| paywall_pricing | 338 | 32% |
| praise_general | 261 | 25% |
| feature_request_other | 101 | 9% |
| ui_design | 81 | 8% |
| bugs_sync | 71 | 7% |
| na | 42 | 4% |
| other | 11 | 1% |

## 4. What keeps money unsettled (156 posts about settling)

| blocker | posts | share | bias-adjusted | avg pain (0-3) | in complaints | in non-complaints | top group | bucket |
|---|---|---|---|---|---|---|---|---|
| doubt_numbers | 24 | 15% | 15% | 2.04 | 32% | 2% | trip | C |
| cannot_settle_one_bill | 11 | 7% | 4% | 1.36 | 7% | 7% | flatmates | A |
| unwilling_to_pay | 9 | 6% | 6% | 2.44 | 7% | 5% | friends_general | C |
| split_disagreement | 7 | 4% | 10% | 0.71 | 4% | 5% | friends_general | C |
| payment_friction | 7 | 4% | 5% | 1.86 | 7% | 2% | trip | C |
| awkward_to_ask | 6 | 4% | 0% | 1.83 | 0% | 7% | friends_general | C |
| app_unreliable | 6 | 4% | 1% | 3.0 | 9% | 0% | friends_general | C |
| who_pays_whom_confusion | 5 | 3% | 2% | 2.0 | 7% | 0% | event | C |
| paid_not_recorded | 1 | 1% | 1% | 1.0 | 0% | 1% |  | A |
| forgot_or_procrastinated | 1 | 1% | 0% | 2.0 | 0% | 1% | friends_general | C |
| recording_effort_or_limits | 1 | 1% | 0% | 1.0 | 0% | 1% |  | A |

Bias-adjusted share = average of each platform's share (each app, YouTube, Reddit...), so one loud platform can't dominate. Platforms counted: ['splitwise', 'splitwise_android', 'youtube'] (need 10+ relevant posts each). When only one platform counts, it equals the plain share.

## 5. Opportunity scorecard

Score = bias-adjusted share x (pain / 3) x product influence x fit with constraints, scaled so the top = 100. Influence and fit are our judgement from Part 2 (config/opportunity_map.json).

| rank | blocker | score | posts | bias-adj share | pain | influence | fit | bucket | note |
|---|---|---|---|---|---|---|---|---|---|
| 1 | doubt_numbers | 100 | 24 | 15% | 2.04 | 1.0 | 1.0 | C |  |
| 2 | cannot_settle_one_bill | 20 | 11 | 4% | 1.36 | 1.0 | 1.0 | A |  |
| 3 | who_pays_whom_confusion | 15 | 5 | 2% | 2.0 | 1.0 | 1.0 | C | small sample |
| 4 | split_disagreement | 14 | 7 | 10% | 0.71 | 0.6 | 1.0 | C | small sample |
| 5 | paid_not_recorded | 5 | 1 | 1% | 1.0 | 1.0 | 1.0 | A | small sample |
| 6 | app_unreliable | 4 | 6 | 1% | 3.0 | 0.3 | 1.0 | C | small sample |
| 7 | unwilling_to_pay | 3 | 9 | 6% | 2.44 | 0.3 | 0.2 | C | small sample |
| 8 | payment_friction | 2 | 7 | 5% | 1.86 | 0.3 | 0.2 | C | small sample |
| 9 | recording_effort_or_limits | 1 | 1 | 0% | 1.0 | 1.0 | 1.0 | A | small sample |
| 11 | awkward_to_ask | 0 | 6 | 0% | 1.83 | 0.6 | 0.5 | C | small sample |
| 12 | forgot_or_procrastinated | 0 | 1 | 0% | 2.0 | 0.3 | 0.2 | C | small sample |

## 6. Who, where and how

### Group type

| value | posts | share |
|---|---|---|
| unknown | 77 | 49% |
| friends_general | 31 | 20% |
| flatmates | 18 | 12% |
| trip | 16 | 10% |
| couple | 6 | 4% |
| multiple | 5 | 3% |
| event | 2 | 1% |
| colleagues | 1 | 1% |

### Group size

| value | posts | share |
|---|---|---|
| unknown | 117 | 75% |
| 3_4 | 14 | 9% |
| 2 | 13 | 8% |
| 5_8 | 9 | 6% |
| 9_plus | 3 | 2% |

### Amount

| value | posts | share |
|---|---|---|
| unknown | 122 | 78% |
| small_under_500 | 14 | 9% |
| large_over_5000 | 12 | 8% |
| medium_500_5000 | 8 | 5% |

### Metric bucket (Part 2)

| value | posts | share |
|---|---|---|
| not_applicable | 129 | 83% |
| C_stuck | 19 | 12% |
| settled_fast | 3 | 2% |
| D_not_meant_to_settle | 2 | 1% |
| B_not_due_yet | 2 | 1% |
| A_paid_not_recorded | 1 | 1% |

### How people settled

| value | posts | share |
|---|---|---|
| unknown | 136 | 87% |
| not_settled | 14 | 9% |
| recorded_in_app | 4 | 3% |
| offset_by_other_expenses | 1 | 1% |
| cash | 1 | 1% |

### Recorded in the app?

| value | posts | share |
|---|---|---|
| unclear | 126 | 81% |
| yes | 19 | 12% |
| no | 11 | 7% |

### Writer's role

| value | posts | share |
|---|---|---|
| observer | 67 | 43% |
| unclear | 40 | 26% |
| paid_first_is_owed | 30 | 19% |
| organiser | 10 | 6% |
| owes | 9 | 6% |

### Trust in the numbers

| value | posts | share |
|---|---|---|
| none | 103 | 66% |
| doubts_balance | 44 | 28% |
| trusts_balance | 8 | 5% |
| checks_math | 3 | 2% |

### Talk outside the app

| value | posts | share |
|---|---|---|
| none_mentioned | 150 | 96% |
| chat_message | 5 | 3% |
| avoids_talking | 1 | 1% |
| in_person | 1 | 1% |

### Why people add shared expenses

| value | posts | share |
|---|---|---|
| not_mentioned | 60 | 38% |
| keep_it_fair | 31 | 20% |
| trip_or_event_costs | 31 | 20% |
| one_paid_for_group | 25 | 16% |
| household_bills | 24 | 15% |
| memory_aid | 24 | 15% |
| avoid_money_talk | 7 | 4% |

### Workarounds outside the app

| value | posts | share |
|---|---|---|
| none | 135 | 87% |
| own_tally | 7 | 4% |
| one_person_pays_all | 5 | 3% |
| (nothing tagged) | 4 | 3% |
| chat_tally | 3 | 2% |
| other_app | 1 | 1% |
| upi_request_outside | 1 | 1% |

### What people ask for

| value | posts | share |
|---|---|---|
| none | 57 | 37% |
| clearer_breakdown | 31 | 20% |
| other | 30 | 19% |
| in_app_payment | 20 | 13% |
| reminders_nudges | 9 | 6% |
| free_features | 5 | 3% |
| (nothing tagged) | 3 | 2% |
| easier_recording | 2 | 1% |
| close_or_finalize | 2 | 1% |

Note: reminders and in-app payment are outside the project's constraints. Look for the need behind them.

### Metric bucket by group type

| group | posts | A_paid_not_recorded | B_not_due_yet | C_stuck | D_not_meant_to_settle | settled_fast | not_applicable |
|---|---|---|---|---|---|---|---|
| friends_general | 31 | 0% | 0% | 29% | 0% | 0% | 71% |
| flatmates | 18 | 0% | 6% | 17% | 0% | 0% | 78% |
| trip | 16 | 0% | 6% | 0% | 0% | 6% | 88% |
| couple | 6 | 0% | 0% | 0% | 33% | 17% | 50% |
| multiple | 5 | 0% | 0% | 0% | 0% | 0% | 100% |

### Settle speed by group type (posts that state a speed)

| group_type | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| friends_general | 7 | 0% | 0% | 100% |
| flatmates | 4 | 25% | 0% | 75% |
| trip | 1 | 100% | 0% | 0% |
| couple | 1 | 100% | 0% | 0% |
| colleagues | 1 | 0% | 0% | 100% |

### Settle speed by group size (posts that state a speed)

| group_size | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| 3_4 | 2 | 0% | 0% | 100% |
| 2 | 4 | 50% | 0% | 50% |
| 5_8 | 1 | 0% | 0% | 100% |
| 9_plus | 2 | 0% | 0% | 100% |

### Settle speed by amount (posts that state a speed)

| amount | posts | fast_within_week | slow_over_week | never_or_still_open |
|---|---|---|---|---|
| small_under_500 | 4 | 25% | 0% | 75% |
| large_over_5000 | 2 | 0% | 0% | 100% |
| medium_500_5000 | 1 | 0% | 0% | 100% |

## 7. What fast settlers do differently (the quiet side)

Fast: 4 posts. Slow or never: 15 posts. Public posts under-represent fast settlers, so treat this as a lead for the interviews, not a conclusion.

| field | value | fast settlers | slow settlers |
|---|---|---|---|
| settle_methods | not_settled | 0% | 93% |
| settle_methods | unknown | 75% | 7% |
| trust_signals | none | 75% | 87% |
| off_app_talk | none_mentioned | 100% | 87% |
| group_type | flatmates | 25% | 20% |
| group_type | friends_general | 0% | 47% |
| group_type | unknown | 25% | 27% |

## 8. Blockers that appear together

| blocker A | blocker B | posts |
|---|---|---|
| awkward_to_ask | unwilling_to_pay | 2 |
| doubt_numbers | who_pays_whom_confusion | 1 |
| awkward_to_ask | forgot_or_procrastinated | 1 |
| forgot_or_procrastinated | unwilling_to_pay | 1 |

## 9. Data quality checks

- Quotes found word for word in the post: 360 of 370 (97%).
- Posts where the AI used a value not on the tag list (auto-corrected): 0 (0%).
- Relevant posts tagged with low confidence: 1 (1%).
- Human agreement and AI-vs-AI agreement: see outputs/validation_report.md (step 8).
