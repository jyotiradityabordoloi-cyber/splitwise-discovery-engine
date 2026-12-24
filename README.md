# Why do shared expenses in India stay unpaid?

An AI-assisted product research project on Splitwise. It collects public reviews and comments, finds where paying a friend back gets stuck, and turns that into product ideas you can trace back to real posts.

![Dashboard summary: are people happy with Splitwise?](docs/images/summary.jpg)

## The problem

Splitwise records who owes what. This project asks what happens next: **why do some shared expenses stay open for more than 7 days, and what could the product change?**

## What I found

| Finding | Evidence |
|---|---|
| Price is the loudest complaint, but no post blames it for late payment | 72% of 362 bad reviews mention price, ads or limits; of the 3 paying-back posts that mention them, 1 describes late money and doesn't blame the limit |
| People doubt the amount they owe | 22 posts get stuck at checking the amount |
| People can't mark a single bill as paid | 21 posts get stuck at recording a payment |
| Awkwardness about asking has the clearest link to late payment | 4 of the 6 posts that show it describe late money |

**What I'd explore first:** show how each balance was worked out, and let people mark one bill as paid. Both still need testing with real users.

![Opportunity scorecard with adjustable weights](docs/images/scorecard.jpg)

## How it works

```mermaid
flowchart LR
  A["Collect<br/>12,264 posts"] --> B["Clean<br/>11,087 left"]
  B --> C["AI tags<br/>1,739 posts"]
  C --> D["Second AI confirms<br/>156 about paying back"]
  D --> E["Score the<br/>opportunities"]
  E --> F["Dashboard"]
```

- **Sources:** App Store, Play Store, YouTube and Reddit, including competitor and payment apps.
- **Bias control:** opportunity scores average across platforms, so one loud source can't dominate.
- **Traceable:** numbers in the dashboard open the posts behind them.
- **Free to run:** Python with no packages to install, and free AI tiers.

**Built with:** Python, Gemini, React, TypeScript, Vite and Tailwind CSS.

## How far to trust it

- **No person has checked the AI's tags.** A second AI (Claude) re-tagged 100 posts without seeing the first AI's answers. They agreed on the topic 77% of the time (kappa 0.65), just under the 80% target.
- **Some tags were weak.** Agreement on one status tag was only 44%, so the paying-back findings count only posts where both AIs agreed.
- **Quotes were checked.** 97% of the AI's 370 quotes matched the original post word for word.
- **The samples are small.** 156 posts are about paying back, and most don't say whether anyone paid late. These are leads for interviews, not proof.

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
| `research/` | Survey for the next stage |

## Next step

Interview people who share expenses, to test whether doubting the amount really delays payment.

---

Independent research project, not affiliated with Splitwise.
