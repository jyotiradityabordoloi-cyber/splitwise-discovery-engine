# Why do shared expenses in India stay unpaid?

An AI discovery engine for Splitwise. It collects public reviews and comments, finds what gets in the way of paying a friend back, and shows how strong the evidence is for each problem.

![Dashboard: why do friends pay each other back late?](docs/images/summary.jpg)

## The problem

Splitwise records who owes what. The goal is for more shared expenses to be **fully settled within 7 days**. This project asks what gets in the way.

## The problem that matters most

> **When friends share a cost, the person who paid can be left waiting, and may find it hard to ask for the money.**

- **Why this one:** 13 of the 14 overdue posts are about a friend not paying, or about finding it awkward to ask. This is partly by definition, so it shows the problem matters for the goal, not why it happens.
- **Why not the loudest one:** "see how the amount was worked out" is more common, but none of its 42 posts mention overdue money, and 37 of them are complaints.
- **What is still unknown:** why the other person waits. In 5 of the 14 posts, the person had already asked and still wasn't paid, so asking isn't the whole story. The guess is that some aren't sure the amount is right. Interviews need to test that.

Claude drafted this statement from the evidence, and the researcher approved it on 25 December 2026.

## The evidence

**The most common complaints are not the ones linked to overdue money.** Of 281 posts about paying back, 21 describe money that isn't settled yet:

| What the 21 posts show | Posts |
|---|---|
| Overdue or refused: someone hasn't paid their share, or won't | 14 (4 of them passed 7 days) |
| App or record problem: not proof that anyone paid late | 5 |
| Not clear | 2 |

The evidence is grouped into 11 problems, and each one is compared with the 7-day goal. Four to know about:

| Problem | Posts | Share, every source equal | About overdue money | Where it stands |
|---|---|---|---|---|
| A friend doesn't pay back | 18 | 17% | 12 | Linked to overdue money |
| Asking for the money feels awkward | 10 | 12% | 4 | Only a hint, and it disappears without Reddit |
| The amount looks wrong | 42 | 20% | 0 | Common, link not shown |
| People disagree on the split | 51 | 11% | 0 | Many comments, but from only 8 places |

**The biggest gap:** only 1 of the 21 posts was written by someone who owes money, so the other side is missing.

![The problems compared](docs/images/opportunities.jpg)

This part of the project finds and compares problems. It doesn't propose a solution.

## What the brief asks, and where to see it

| The brief asks for | Where to see it |
|---|---|
| How data is gathered and analysed | How it works page, [engine guide](docs/ENGINE_GUIDE.md) |
| How themes are found | How it works page ("How themes are found"), [theme decisions](config/theme_review.json) |
| How insights are made | How it works page ("Follow one post to an insight") |
| The nine questions | Nine questions page |
| Opportunities found, measured and compared | Opportunities page, [definitions](config/opportunities.json), [results](outputs/opportunities.json) |
| Complaint bias and quiet settlers | Opportunities page ("Do only unhappy people say it?"), How it works page |
| Effect on the 7-day goal | Opportunities page: open a problem to see how it could affect the goal and what would prove it |
| Evidence against each idea | [Possible causes](outputs/causes.json), linked from the Opportunities page |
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
- **Quotes checked:** every quote on the site matches its post word for word, and 50 are set aside for a person to check.
- **No blended score:** opportunities are compared on three separate measures, and the order is tested under five priorities and by redrawing the posts 2,000 times.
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
