# How to tag the check set

1. Open data/human/check_set.csv in Excel or Google Sheets.
2. For each row, read the text and fill the h_ columns using ONLY the values below.
3. Do this before looking at any AI tags.
4. For h_blockers and h_settle_methods you can give several values separated by ;
5. If h_relevance is not settling_or_sharing, leave the other h_ columns empty.

## h_relevance (one value)
Is this post about sharing expenses or settling money between people?

- `settling_or_sharing`: Talks about a cost shared by people (trip, meal, flat, couple, group) and how it is split, owed, paid back, tracked or settled, in any app or none.
- `sharing_app_other`: About a split-expense app but NOT about money between people: price or paywall, bugs, design, general praise.
- `not_relevant`: Not about sharing expenses at all: personal loans, landlord rent and deposits, general payments, KYC, cashback, unrelated topics.

## h_group_type (one value)
Which kind of group shares the expenses?

- `trip`: Friends or others on a trip or holiday.
- `flatmates`: Flatmates, roommates, PG or hostel mates sharing a home.
- `couple`: A couple.
- `colleagues`: Office colleagues.
- `family`: Family members.
- `friends_general`: Friends, but the situation is not specified.
- `event`: A wedding, party, gift pool or one-off event.
- `multiple`: More than one group type.
- `unknown`: Not stated.

## h_settle_speed (one value)
How quickly did the money get settled?

- `fast_within_week`: The post says or clearly shows it was settled within about 7 days. Praise for the app is not enough.
- `slow_over_week`: Took longer than about 7 days.
- `never_or_still_open`: Never settled, still open, or given up.
- `unclear`: Not stated.

## h_metric_bucket (one value)
For the expense situation described, which bucket fits best?

- `A_paid_not_recorded`: Money was paid but the app still shows it as owed.
- `B_not_due_yet`: The group means to settle later, at the end of the trip or month.
- `C_stuck`: The post says or clearly shows that a real shared cost is still unpaid or was delayed: dispute, confusion, awkwardness, no money, forgot, refused. A wrong total, a confusing app or a feature request with no unpaid money is not_applicable.
- `D_not_meant_to_settle`: Couples, family or turn-taking groups where nobody expects to settle.
- `settled_fast`: The post says or clearly shows it was settled quickly without a problem. Praise for the app is not enough.
- `not_applicable`: No specific expense or settling situation described.

## h_blockers (one or more values)
What delays or prevents settling? List every one the text supports, most important first. Use an empty list if none.

- `bill_not_final`: People wait until all expenses are added, or the trip or month ends, before paying.
- `doubt_numbers`: The balance or total looks wrong, mismatched, or is not trusted.
- `who_pays_whom_confusion`: Unclear who should pay whom, for example because of 'simplify debts' or several payers.
- `split_disagreement`: Disagreement about what is fair: who consumed what, uneven shares.
- `paid_not_recorded`: Money was paid but nobody marked it in the app.
- `awkward_to_ask`: Asking for money feels awkward or petty, or could harm the relationship.
- `forgot_or_procrastinated`: The post says the person who owes forgets or keeps postponing. Asking for a reminder feature is not enough. Refusing or dodging is unwilling_to_pay.
- `unwilling_to_pay`: Someone refuses, dodges the bill or ignores being asked.
- `cash_flow`: The person who owes is waiting for salary or allowance, or is short of money.
- `amount_too_small`: The amount is not worth the effort of settling.
- `group_went_quiet`: After the trip or event, the group stops engaging.
- `turn_taking_evens_out`: People take turns paying, so they do not settle formally.
- `cannot_settle_one_bill`: The app only settles the whole balance: people cannot pay, tick off or see the paid status of a single bill, so it is unclear which bills are already covered.
- `recording_effort_or_limits`: Marking a payment or adding an expense takes too many steps, or a plan limit stops it, AND the post links this to unsettled or untracked money. A complaint about price or limits alone is not enough. Crashes, login failures and lost data are app_unreliable.
- `app_unreliable`: A crash, login failure, sync bug or lost data stops people from seeing or settling what is owed. Wrong totals with no crash or data loss are doubt_numbers.
- `payment_friction`: Paying itself is hard: no UPI ID, switching apps, failed payments.
- `other`: Another blocker. Describe it in new_theme_suggestion.

## h_settle_methods (one or more values)
How was the money settled?

- `recorded_in_app`: Payment recorded or made inside the split app, or inside the split feature of a payment app.
- `upi_outside_app`: Paid through UPI, Google Pay, PhonePe or Paytm outside the split app.
- `cash`: Paid in cash.
- `bank_transfer`: Bank transfer.
- `offset_by_other_expenses`: Squared up by netting against other expenses, with no money moving.
- `not_settled`: Not settled.
- `unknown`: Not stated.
