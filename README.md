# Why do shared expenses in India stay unpaid?

An AI discovery engine for Splitwise. It collects public reviews and comments, finds what gets in the way of paying a friend back, and shows how strong the evidence is for each problem.

![Dashboard: why do friends pay each other back late?](docs/images/summary.jpg)

## The problem

Splitwise records who owes what. The goal is for more shared expenses to be **fully settled within 7 days**. This project asks what gets in the way.

## The problem that matters most

> **When friends share a cost, the person who paid can be left waiting, and may find it hard to ask for the money.**

- **Why this one:** 13 of the 14 overdue posts are about a friend not paying, or about finding it awkward to ask. This is partly by definition, so it shows the problem matters for the goal, not why it happens.
- **Why not the loudest one:** "see how the amount was worked out" is more common, but none of its 42 posts mention overdue money, and 37 of them are complaints.
- **What is still unknown:** why the other person waits. The guess is that some aren't sure the amount is right. Interviews need to test that.

Claude drafted this statement from the evidence, and the researcher approved it on 25 December 2026.

## What I found

**The most common complaints are not the ones linked to overdue money.** Only 21 of the 281 posts about paying back describe money that isn't settled yet, for different reasons:

| What the 21 posts show | Posts |
|---|---|
| Overdue or refused: someone hasn't paid their share, or won't | 14 (4 of them passed 7 days) |
| App or record problem: not proof that anyone paid late | 5 |
| Not clear | 2 |

The stricter reading also found 2 more overdue posts that the first reading missed. They are not in the 21. Another 327 app reviews and comments name a problem or request about shared costs, and are kept out of the 281.

Next, each problem is checked against overdue money:

| Problem | Posts | Overdue or refused | Link to overdue money |
|---|---|---|---|
| A friend avoids paying | 14 | 10 | Linked, but this is the outcome more than the reason |
| Asking for the money feels awkward | 9 | 4 | A hint: all 4 are from Reddit threads picked by hand |
| The amount looks wrong | 35 | 0 | Not proven |
| You can't mark one bill as paid | 11 | 0 | Not proven |
| The app breaks or loses data | 7 | 0 | Not proven: in 4, an app fault got in the way of settling |

Counting alone can't choose between them, because the order changes with what you value. The biggest gap is that **only 1 of the 21 was written by someone who owes money**, and that person says they had already paid.

![Which problems are linked to overdue money](docs/images/problems.jpg)

### Comparing the opportunities

The engine groups the evidence into 11 opportunity areas and measures each one four ways against the 7-day goal. The top of the list:

| Opportunity | Posts | Share, every source equal | About overdue money | Does the brief allow a fix? | Where it stands |
|---|---|---|---|---|---|
| Understand why a friend doesn't pay | 18 | 17% | 12 | Limited | Real, but hard to act on |
| Make money easier to bring up | 10 | 12% | 4 | Limited | A lead to test |
| See how the amount was worked out | 42 | 20% | 0 | Yes | Common, link not shown |
| Agree on the split before paying | 51 | 11% | 0 | Yes | Many comments, but from only 8 places |

**The gap:** nothing yet is both linked to overdue money and open to a fix. **How solid it is:** the link between a friend not paying and overdue money holds whichever source we remove. The link for bringing up money disappears without Reddit. None of the 18 posts about a friend not paying were written by someone who owes money, so the other side is missing.

The next question is whether people who seem to avoid paying are really unsure about the amount. That link is a guess until interviews test it.

![The opportunities compared](docs/images/opportunities.jpg)

### Testing the causes

A second, stricter check tests 11 possible causes, for and against. Each is labelled **observed** (a writer says it kept money from being settled) or **inferred** (our idea so far). None passes the bar of 10 separate reviews, threads or videos from 3 sources.

A [data audit](docs/DATA_AUDIT.md) checked whether the filters were hiding stories of overdue money. They mostly weren't: public posts rarely tell them. It did find that the "late" label also counted app faults, so it now says "not settled yet", and that 327 app reviews with a problem or request about shared costs had been filed as "about the app only". Both are corrected.

## What the brief asks, and where to see it

| The brief asks for | Where to see it |
|---|---|
| How data is gathered and analysed | How it works page, [engine guide](docs/ENGINE_GUIDE.md) |
| How themes are found | How it works page ("How themes are found"), [theme decisions](config/theme_review.json) |
| How insights are made | How it works page ("Follow one post to an insight") |
| Opportunities found, measured and compared | Opportunities page, [definitions](config/opportunities.json), [results](outputs/opportunities.json) |
| Complaint bias and quiet settlers | Opportunities page ("Do only unhappy people say it?"), How it works page |
| Effect on the 7-day goal | Opportunities page: open an area to see how it could help, what would prove it and what is unknown |
| Evidence against each idea | Possible causes page |
| How quality was checked | How it works page, [AI evidence log](evidence/AI_EVIDENCE_LOG.md), [validation report](outputs/validation_report.md) |

## How it works

```mermaid
flowchart LR
  A["Collect<br/>14,554 posts"] --> B["Clean<br/>13,189 left"]
  B --> C["AI tags<br/>3,479 posts"]
  C --> D["Second AI confirms<br/>281 about paying back"]
  D --> E["Check for money<br/>not settled yet: 21<br/>(14 overdue or refused)"]
  E --> F["Dashboard"]
```

- **Sources:** App Store, Play Store, YouTube and Reddit, including competitor and payment apps.
- **Nine questions:** each one gets a plain answer, a strength rating and a note on what is still unknown.
- **Bias control:** each source gets an equal say, small sources are pooled so they still count, and each problem is compared in complaints and in other posts.
- **Overdue money first:** reasons are listed by how many posts tie them to overdue money.
- **Quotes checked:** every quote on the site matches its post word for word, and 50 are set aside for a person to check.
- **No blended score:** opportunities are compared on four separate measures, and the order is tested under six priorities and by redrawing the posts 2,000 times.
- **Traceable:** the bars in the dashboard open the posts behind them.
- **Free to run:** Python with no packages to install, and free AI tiers.

**Built with:** Python, Gemini, React, TypeScript, Vite and Tailwind CSS.

## How far to trust it

- **A person has checked only 28 posts.** The researcher read the 21 unsettled posts plus 7 others without seeing the AI's answers. They agreed on 12 of the 14 overdue posts, but also counted all 3 posts the AIs had rejected, and rarely agreed on which posts passed 7 days (5 of 18).
- **The rest is checked only by AI.** A second AI (Claude) re-tagged 100 posts without seeing the first AI's answers. They agreed on the topic 77% of the time (kappa 0.65), just under the 80% target.
- **Some tags were weak.** Agreement on one status tag was only 44%, so the paying-back findings count only posts where both AIs agreed.
- **Quotes were checked.** 97% of the AI's 830 quotes matched the original post word for word.
- **The samples are small.** Of the 281 posts about paying back, 255 don't say how long it took and only 5 describe paying quickly. 57 of them are comments on two comedy videos. These are leads for interviews, not proof.
- **Some decisions are proposals.** Claude proposed the hypothesis results and the theme decisions. The researcher has not confirmed them yet.

See the [AI evidence log](evidence/AI_EVIDENCE_LOG.md), the [validation report](outputs/validation_report.md) and the [decision log](evidence/decisions.md).

## Run the dashboard

You need Node.js. No API keys are required.

```
cd dashboard
npm install
npm run dev
```

Then open http://localhost:5173.

To run the research pipeline yourself, copy `.env.example` to `.env`, add your own keys and follow the [engine guide](docs/ENGINE_GUIDE.md). The raw collected posts are not in this repository because some contain personal details.

## Where things are

| Folder | Contents |
|---|---|
| `dashboard/` | The website |
| `engine/`, `prompts/`, `config/` | Pipeline scripts, AI instructions and tag list |
| `data/`, `outputs/` | Cleaned and tagged posts, and results |
| `evidence/` | Decision log and a record of the AI runs |
| `research/` | Survey and interview guide for the next stage |

## Next step

Interview both sides: people who are owed money, and people who owe it. The question to settle is what happened just before they paid, or why they didn't.

---

Independent research project, not affiliated with Splitwise.
