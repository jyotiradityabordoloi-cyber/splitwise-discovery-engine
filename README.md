# Why do shared expenses in India stay unpaid?

An AI discovery engine for Splitwise. It collects public reviews and comments, finds what gets in the way of paying a friend back, and shows how strong the evidence is for each problem.

![Dashboard: why do friends pay each other back late?](docs/images/summary.jpg)

## The problem

Splitwise records who owes what. The goal is for more shared expenses to be **fully settled within 7 days**. This project asks what gets in the way.

## What I found

**The most common complaints are not the ones linked to late payment.** Only 21 of the 295 posts about paying back say the money is late or still unpaid.

| Problem | Posts | Describe late money | Link to late payment |
|---|---|---|---|
| A friend avoids paying | 18 | 12 | Linked, but this is the outcome more than the reason |
| The app breaks or loses data | 7 | 4 | Linked |
| Asking for the money feels awkward | 9 | 4 | A hint: all 4 are from Reddit threads picked by hand |
| The amount looks wrong | 35 | 0 | Not proven |
| You can't mark one bill as paid | 11 | 0 | Not proven |

There is no winner yet, because the ranking changes when the scoring assumptions change. The biggest gap is that **only 1 of the 21 late posts was written by someone who owes money**, and that person says they had already paid.

![Which problems are linked to late payment](docs/images/problems.jpg)

A second, stricter check tests 11 possible causes, for and against. Each is labelled **observed** (a writer says it kept money late) or **inferred** (our idea so far). None passes the bar of 10 separate people or threads from 3 sources.

## How it works

```mermaid
flowchart LR
  A["Collect<br/>14,554 posts"] --> B["Clean<br/>13,189 left"]
  B --> C["AI tags<br/>3,479 posts"]
  C --> D["Second AI confirms<br/>295 about paying back"]
  D --> E["Check the link<br/>to late payment"]
  E --> F["Dashboard"]
```

- **Sources:** App Store, Play Store, YouTube and Reddit, including competitor and payment apps.
- **Nine questions:** each one gets a plain answer, a strength rating and a note on what is still unknown.
- **Bias control:** each source gets an equal say, and small sources are pooled so they still count.
- **Proof before score:** problems are ranked by their link to late payment first.
- **Traceable:** the bars in the dashboard open the posts behind them.
- **Free to run:** Python with no packages to install, and free AI tiers.

**Built with:** Python, Gemini, React, TypeScript, Vite and Tailwind CSS.

## How far to trust it

- **No person has checked the AI's tags.** A second AI (Claude) re-tagged 100 posts without seeing the first AI's answers. They agreed on the topic 77% of the time (kappa 0.65), just under the 80% target.
- **Some tags were weak.** Agreement on one status tag was only 44%, so the paying-back findings count only posts where both AIs agreed.
- **Quotes were checked.** 97% of the AI's 830 quotes matched the original post word for word.
- **The samples are small.** Of the 295 posts about paying back, 269 don't say how long it took and only 5 describe paying quickly. 72 of them are comments on three comedy videos. These are leads for interviews, not proof.
- **Some decisions are proposals.** Claude proposed the hypothesis results and the theme decisions. The researcher has not confirmed them yet.

See the [validation report](outputs/validation_report.md) and the [decision log](evidence/decisions.md).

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
