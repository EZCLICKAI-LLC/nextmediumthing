# Marketing hub

A local hub for running marketing across several businesses, with a 3D city that grows as the numbers do.

## Run it

```
npm install
npm run dev
```

Then open http://127.0.0.1:4000. It only listens on this computer.

The brain thinks by calling the Claude Code CLI (`claude`) that is installed and signed in on this machine, so it uses your Claude subscription. Connecting accounts uses the Google Chrome installed on this machine.

## Where things are

| Path | What it holds |
|---|---|
| `data/` | Your database (`hub.db`), settings and saved browser logins. Private, never committed. Back this folder up to keep everything. |
| `shared/city.ts` | The growth rules: weekly XP, building levels, condition, town hall score, city stages. |
| `shared/platforms.ts` | The seven platforms, their metrics and aims. |
| `server/brain/` | The brain: what it is told (`context.ts`), how it is called (`engine.ts`), and its jobs (`jobs/`). |
| `server/brain/company.ts` | The founders' shared brain (the private repo `EZCLICKAI-LLC/ezclick-brain`, cloned beside this repo as `../ezclick-brain`, or set `HUB_COMPANY_BRAIN`). Its `BRAND.md` and `MARKETING.md` go into the context of every task for a CollegeSwipe business (names matching `HUB_COMPANY_BRAIN_MATCH`, by default CollegeSwipe or Scholars); other businesses are unchanged. Pulled from GitHub at most hourly; if the folder is missing, nothing changes. |
| `server/connectors/` | One file per platform. Sign-in and session checks work; `publish` and `fetchMetrics` are the two functions to fill in per platform. `email.ts` is the slot for the cold email tool. |
| `server/scheduler.ts` | The daily routine, the weekly scoring, and the publisher. |
| `web/src/city/` | The 3D city. `buildings/` has one file per building type. |

## How the city grows

- A platform's lot is empty until its account is connected; then a tent goes up (level 1).
- Each finished week earns a building XP for four things: posts that went out versus planned (up to 40), progress against the weekly goal (up to 50), improvement on the week before (up to 40), and standout posts (up to 30). XP never goes down, so levels never do either.
- A building's condition is separate: thriving when its main number rose last week, neglected after two falling weeks.
- The town hall's score is the building levels (averaged per business) plus the learnings the brain has proven. It moves the city through six stages: Camp, Hamlet, Village, Town, City, Metropolis.

Demo mode on the City page previews every stage with made-up numbers. `/?demo=70` opens it at 70%, and `/?demo=100&night` shows a grown city at night.

Click a building or the town hall to fly to it; Reset view flies back. High graphics adds soft shadows, ambient occlusion, glow and colour grading; turn it off on a slower machine (the choice is remembered).

## Other commands

```
npm test          # growth rules and helpers
npm run typecheck
npm run build && npm start   # run without the dev tooling
```

After changing `server/db/schema.ts`, run `npm run db:generate`; the new migration is applied the next time the hub starts.

## Cold email: Martha

Cold email is written by Martha, your own cold-email agent (https://github.com/calebsamuel1026-blip/martha), installed as a git clone in `martha/`. Set `MARTHA_HOME` to use a copy somewhere else. `git -C martha pull` brings in her updates.

- **Set her up per business:** Connections → Cold email → Set up Martha. This creates `martha/knowledge/projects/<business>/CONTEXT.md` from her template, with what the hub knows filled in. The folder is kept out of Martha's own git history.
- **Train her:** Brain → Knowledge → Cold email with Martha. Fill in every `{{ }}` in the context file: customers, prices, real offers, proof you can back up, red lines and the postal address for the opt-out footer. She claims nothing that isn't there.
- **Write:** on the Content page, choose Cold email. Pick the kind of email and paste the facts you verified about the prospect.
- **Learn:** every approve, edit and reject is added to `OWNER-NOTES.md` in her project, which she reads before each email. "Get a second opinion" runs her blind judge against her rubric.
- **Sending:** she drafts; she never sends. Copy the email, send it yourself, then mark it as sent and enter sent and reply counts on the post office.
- She runs through your local Claude Code with read-only access to her own folder, and nothing else.

### Reddit: also Martha

Martha writes the Reddit posts and comments too. She keeps her voice, honesty rules and copy principles, and your Reddit playbook in the brain (Brain → Knowledge, Reddit) sets the channel's rules. The cold-email parts are off: no subject, footer or sales ask; a post ends on one honest question.

- **Write:** on the Content page, choose Reddit. Pick post or comment, name the subreddit if you have one, paste the thread for a comment, and under "What happened?" give a true event with real numbers. She tells only stories you give her; with nothing given she writes a help-first post or comment.
- **Each draft shows** where it fits and which subreddit rule to check, the proof to attach, the facts to confirm, and checks for more than one link, vote asks, naming the business without saying it's yours, blanks and long dashes. The checks run again when you edit.
- **Rules she follows:** first person as the owner, ownership stated whenever the business comes up, at most one link, never vote asks, extra accounts or hidden history.
- Your verdicts go into the same `OWNER-NOTES.md`, marked (Reddit). The daily routine uses her for Reddit too. Her judge stays email-only, since its rubric is built for sales messages.

## YouTube Shorts

YouTube Shorts is the seventh platform: the Cinema in each district, on the left side of the street next to TikTok's film studio. Its results are views, likes, comments and shares, and subscribers.

- **Connect:** Connections → YouTube Shorts. Sign in with the Google account that owns the channel, in the Chrome window that opens.
- **Train it:** Brain → Knowledge, add a YouTube Shorts playbook, the same as for the other platforms. The daily routine writes Shorts once the account is connected and trained.
- **Write:** on the Content page, choose YouTube Shorts. Each draft has the public title (searchable words first), the hook, the script beats, on-screen text and the description.
- **Posting:** as on every platform, uploading is not built yet. Approved Shorts wait as "ready to post"; upload them in YouTube Studio and mark them posted.

## Facebook following Instagram

On the Facebook card under Connections, "Where posts come from" can be set to **Follow Instagram**. Then every Instagram post you approve (or write yourself) gets a Facebook version in the queue: same video, photos or slides, mostly the same words, the same post time, at most three hashtags. It's reworked by what the business's Facebook playbook says about the audience there. Stories are left out. Each post is carried over once, and the daily routine stops writing separate Facebook posts for that business. You still approve the Facebook version.

## Instagram: the Instagram agent

Instagram drafts are written by the Instagram agent (https://github.com/Jakeschincariol/instagram-agent-skill, MIT), installed as a git clone in `instagram-agent/`. Set `IG_AGENT_HOME` to use a copy somewhere else. `git -C instagram-agent pull` brings in its updates.

- **Set it up per business:** Brain → Instagram → Set up, or from the Content page. This creates `instagram-agent/businesses/<business>/voice.md`, prefilled from the hub's business details. The `businesses/` folder is kept out of the agent's own git history.
- **Train it:** paste three or more of your own captions or Reel transcripts and press "Draft my voice profile". Review the draft and save it. Then fill in your positions, what's off limits and the proof you'll put your name on. It never invents proof.
- **Write:** on the Content page, choose Instagram. Pick a Reel, photo post, carousel or Stories, or let it choose. Give it the idea and the search phrases you want to be found for.
- **Checks:** the hub runs the agent's own tools on every draft: `humanize.py` cleans the text, `hookscore.py` ranks the hooks, `beats.py` times the script, `caption.py` checks the caption against the 125-character feed cut and `detect.py` gives a human score. If anything is flagged, the agent rewrites once on its own. Edited captions are re-checked when saved.
- **Learn:** every approve, edit and reject goes into that business's `OWNER-NOTES.md`, and approvals are logged to `log.md`. The agent reads both before each draft. The brain's own Instagram knowledge and results are passed in too.
- **Weekly plan** (Brain → Instagram → Weekly plan, `/ig-plan`): the week's posts with format, time, hook formula and angle, the daily Stories and a list of 10 accounts to engage with. Tell it what actually happened this week for better angles. "Write it" drafts a day's post, timed for its slot. Saved as `plan.md`/`plan.json`.
- **Post audit** (`/ig-audit`): ranks your posted Instagram posts by multiple over your own median views, using the views you enter on the Content page plus any insights you paste. Findings that are patterns become the brain's Instagram learnings (each audit replaces the last); notes about missing data don't. Saved as `audit.md`.
- **Trend search** (`/ig-viral`): you browse 6 to 12 accounts in your own Instagram and note each reel (account, followers, typical views, views, first line, length, ask) in the table, or paste rough notes for the agent to turn into rows. `swipe.py` ranks them by multiple over each account's typical views; the agent says what is over-indexing and writes your versions of the winning hooks, each one click from a draft. The hub never browses Instagram itself: automated collection gets accounts action-blocked. Saved as `swipe.md`, which the Reel writer and the plan read.
- **Daily routine:** for businesses with the agent set up and Instagram connected, it plans the week if there's no plan yet (Monday to Wednesday), then writes the next planned post that has no draft.
- **Posting:** it writes; you shoot and post.
