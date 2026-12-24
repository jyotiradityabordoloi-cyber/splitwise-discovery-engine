# Validation report: can we trust the AI's tags?

Posts tagged again by a second AI (Claude), blind to the first: 100. No person checked them, so this shows whether two AIs agree, not whether they are right. Targets: agreement 80%+ and kappa 0.6+ (kappa corrects for agreement by chance; 0.6+ is 'substantial').

### Claude vs gemini

| field | posts compared | agreement | kappa | result |
|---|---|---|---|---|
| relevance | 100 | 77% | 0.65 | NEEDS WORK |
| group_type | 27 | 78% | 0.68 | NEEDS WORK |
| settle_speed | 27 | 78% | 0.38 | NEEDS WORK |
| metric_bucket | 27 | 44% | 0.20 | NEEDS WORK |
| blockers (overlap) | 27 | 73% | - | pass |
| settle_methods (overlap) | 27 | 59% | - | NEEDS WORK |

Blocker by blocker (Claude as reference): precision = when gemini says it, how often Claude agrees; recall = of Claude's cases, how many gemini found.

| blocker | Claude count | precision | recall |
|---|---|---|---|
| doubt_numbers | 7 | 83% | 71% |
| who_pays_whom_confusion | 4 | 100% | 50% |

Every disagreement (69) is listed in validation_disagreements.csv for review.

## Quote check (every tagged post)

- gemini: 360 of 370 quotes found word for word in the post (97%).

## What to do next

- gemini: fields below target: relevance, group_type, settle_speed, metric_bucket, settle_methods. Read the disagreements, sharpen those definitions in config/codebook.json or add an example to the prompt, re-tag, and re-check. Record what you changed in evidence/decisions.md.