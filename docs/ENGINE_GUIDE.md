# Splitwise discovery engine (Part 1)

> The planned hand-tagging check (step 11) was replaced by a blind check by a second AI. See `evidence/decisions.md`.

A free, AI-powered engine that reads public posts about sharing and settling group expenses in India,
tags each one with a fixed list of tags, counts and compares them, and checks its own accuracy.

**Cost: zero.** It uses only free sources and free AI tiers, and plain Python (nothing to install).

## How it works

```
collect  ->  clean  ->  AI tags each post  ->  find new themes  ->  count + compare  ->  check accuracy  ->  dashboard
 01, 02       03            04                     05                    06              07, 08            09
```

| Step | Script | What it does | Needs |
|---|---|---|---|
| 0 | `engine/00_check_setup.py` | Checks your keys work and lists the free models you can use | keys in `.env` |
| 1 | `engine/01_collect_appstore.py` | India App Store reviews: Splitwise, SplitKaro, Google Pay, PhonePe, Paytm | nothing |
| 2 | `engine/02_collect_youtube.py` | Comments on Indian trip, flatmate and money videos | YouTube key |
| - | `data/raw/manual/*.csv` | Reddit threads, blogs and other posts you copy in by hand (template provided) | your time |
| 3 | `engine/03_clean.py` | Merges sources, removes phone numbers, UPI IDs, emails, links and @names, drops duplicates, keyword pre-filter | nothing |
| 3b | `engine/03b_screen.py` | A quick AI check of every post the keyword filter dropped, so none is lost for lacking a keyword | Gemini key |
| 4 | `engine/04_tag.py` | The AI tags every post with the list in `config/codebook.json` (structured JSON output) | Gemini key |
| 4c | `engine/04c_recheck.py` | Re-reads posts with a stricter question about overdue money, and gives app reviews about shared costs their own group. Run `run`, then `pack` for the second AI, then `build`. Repeat `build` after 04b | Gemini key |
| 5 | `engine/05_discover_themes.py` | The AI suggests themes the tag list misses; you decide what to add | Gemini key |
| 6 | `engine/06_analyze.py` | Tables, comparisons and verified quotes in `outputs/` | nothing |
| 7 | `engine/07_make_check_set.py` | Picks 100 posts for you to tag by hand | nothing |
| 8 | `engine/08_validate.py` | Compares the AI with you (and with a second AI): agreement and kappa | your hand tags |
| 9 | `engine/09_export_dashboard.py` | Packages everything into `dashboard/public/data/` for the website | nothing |
| 13 | `engine/13_check_quotes.py` | Checks every quote on the site against its post and picks 50 for a person to check in `evidence/quotes_to_check.csv`. Run it after the export step, then export once more | nothing |
| 14 | `engine/14_opportunities.py` | Compares the opportunity areas in `config/opportunities.json` on three separate measures, says how solid each one is, and tests the order under five priorities and by redrawing the posts. Run it after 4c, 10 and 11, and before the export step | nothing |
| 15 | `engine/15_check_unsettled.py` | Makes a short page for a person to check the unsettled posts, then compares their answers with the AI's. It never changes a label | your answers |
| - | `research/interviews.csv` | Your interviews. Copy `interviews_TEMPLATE.csv` and fill it in. Only rows with `yes` under `ok_to_publish` reach the site. This file is never uploaded | your time |
| 12 | `engine/12_translate.py` | Adds English translations for posts in Indian languages. Run it before the export step | Gemini key |
| 11 | `engine/11_causes.py` | Tests each possible cause for and against with two AIs. Run it before the export step | Gemini key |

## Run it (Windows PowerShell, from the `discovery-engine` folder)

1. Get a free Gemini key at aistudio.google.com ("Get API key"). Open `.env` and paste it after `GEMINI_API_KEY=`.
   Never paste keys into a chat.
2. `python engine/00_check_setup.py` and pick a model from the list it prints if needed.
3. `python engine/01_collect_appstore.py`
4. (optional) `python engine/02_collect_youtube.py` once you have a YouTube key.
5. (optional) copy Reddit or blog posts into a CSV in `data/raw/manual/` using the template's columns.
6. `python engine/03_clean.py`
7. `python engine/04_tag.py --limit 40` for a small first run. Read `data/tagged/tags_gemini.jsonl` and check it looks sensible.
8. `python engine/04_tag.py` for the rest. If the free daily limit stops it, run the same command tomorrow: it continues where it stopped.
9. `python engine/05_discover_themes.py`, then review `outputs/theme_suggestions.md`.
10. `python engine/06_analyze.py` and read `outputs/summary.md`.
11. `python engine/07_make_check_set.py`, then open `data/human/hand_tag.html` and tag the 100 posts (its download replaces `data/human/check_set.csv`) **before** looking at the AI's tags.
12. (optional) a second key from console.groq.com, then `python engine/04_tag.py --provider groq --ids data/human/check_set.csv`
13. `python engine/08_validate.py` and read `outputs/validation_report.md`.
14. `python engine/09_export_dashboard.py`, then build or deploy the dashboard (below).

## How it handles the brief's hard parts

- **Complaint bias.** App reviews are mostly complaints. The engine separates "about settling" from loud
  other topics (paywall, bugs), compares complaints against non-complaint posts, and reports a
  bias-adjusted share: the average of each source's share, so one loud source can't dominate.
  Sources with fewer than 10 posts are pooled into one group, so small ones such as Reddit still count.
- **Quiet settlers.** People who settle fast rarely post. The engine tags settle speed and compares what fast
  and slow settlers do differently, and flags this as a lead to test in interviews (Part 3), not a conclusion.
- **Beyond summaries.** Every blocker gets a frequency, pain level, group breakdown and a count of overdue posts.
  Step 14 groups them into opportunity areas and compares them on separate measures. There is no blended score, because its weights would be guesses.
- **Proof of overdue money first.** The goal is settling within 7 days, so blockers are ordered by proof:
  *linked* (3 or more overdue posts from 2 or more sources), *hint* (at least 2 overdue posts) or *not proven* (fewer).
  Step 6 also prints the top three under other assumptions. If they change, no blocker is treated as the winner.
- **The brief's nine questions.** `config/brief_questions.json` holds a written answer to each one and names the tags that support it.
  Step 9 counts the posts and works out the strength: good (30+ posts, 3+ sources, two AIs), some (10+ posts) or weak.
- **Themes the list missed.** `config/theme_review.json` records what to do with each suggested theme. Claude proposed the
  current decisions and the researcher approved them. The statuses in `config/hypotheses.json` are still proposals by Claude.
- **Quality checks.**
  - Every quote is checked word for word against the original post.
  - A 5% sample of posts the keyword filter dropped is still tagged, to measure what the filter misses.
  - You hand-tag 100 posts. The target is 80% or more agreement and kappa of 0.6 or more.
  - An optional second AI (Groq) tags the same posts for an independent cross-check.
- **AI Evidence Log.** Every real run adds a row to `evidence/evidence_log.csv`: the step, the model, the prompt
  version, and counts in and out. Human decisions (tag changes, thresholds) go in `evidence/decisions.md`.
- **Privacy.** Personal details are removed before anything is sent to an AI. YouTube commenter names are never saved.

## The dashboard

A static website in `dashboard/` (React, TypeScript, Vite, Tailwind). It reads two files that step 9 writes,
`meta.json` and `posts.json`, and computes nothing new: no server, no database, nothing to wake up, so it opens at once.

- **Four pages.** What we found, the brief's nine questions, every tagged post with filters, and how it works
  (steps, risks, and closed sections for the ranking, themes, accuracy checks, tag list, decisions and evidence log).
- **Bars open their posts.** Select a bar or a problem to read the posts behind it, each with its source link,
  its date and the AI's quote checked word for word.
- **Guesses are labelled.** Anything written by us, not found in a post, says so.
- **Honest before tagging.** Until real tags exist, each page shows the collected data and says the AI has not run yet.
  It never shows estimated numbers.
- **No fake data shipped.** Step 9 refuses mock tags (`--allow-fake` is only for a local layout check and puts a FAKE banner on
  every page), and `npm run build` refuses to build while fake data is in `public/data`.

Run it on your computer (needs Node.js):

```
cd dashboard
npm install
npm run dev        # opens on http://localhost:5173
```

### Put it online for free

Build it first: `npm run build` in `dashboard/` makes the `dist` folder. That folder is the whole website.
Every path is relative and pages use `#` links, so it works on any static host. Pick one:

- **Cloudflare Pages, no tools:** dash.cloudflare.com → Workers & Pages → Create → Pages → Upload assets,
  then drag in the `dist` folder. You get a free `*.pages.dev` address.
- **Cloudflare Pages, command line:** `npx wrangler login`, then
  `npx wrangler pages deploy dist --project-name splitwise-settlement-research`.
- **Netlify Drop:** drag the `dist` folder onto app.netlify.com/drop.
- **GitHub Pages or Vercel:** publish the `dist` folder as a static site.

After new tags: run steps 6 to 9 again, `npm run build`, and upload `dist` again.
`dist/_headers` tells Cloudflare and Netlify to cache the code for a year and the data for 5 minutes.

## Folders

`config/` settings, the tag list, the nine questions, the theme review, the hypotheses and plain labels · `prompts/` AI instructions ·
`engine/` scripts · `data/` raw, clean, tagged and human data · `outputs/` results · `evidence/` the AI Evidence Log ·
`dashboard/` the website

## Free-tier notes

- Gemini's free tier allows a limited number of requests per minute and per day. The exact limits for your
  key are shown in AI Studio. The engine waits between calls (`LLM_MIN_SECONDS_BETWEEN_CALLS` in `.env`) and resumes after a stop.
- On the free tier Google may use your prompts to improve its products. Only public posts, with personal details removed, are sent.
- `--provider mock` makes FAKE tags to test the scripts without a key. Never use mock output as findings.
