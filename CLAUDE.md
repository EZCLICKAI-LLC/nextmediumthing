# CLAUDE.md

The marketing hub for EZCLICK AI's businesses. Read `README.md` first. Marketing work here follows the brain's `BRAND.md` and `MARKETING.md` (talking points, the pitch, Bucks' voice).

## Shared brain: EZCLICKAI-LLC/ezclick-brain

The company's shared memory (plans, decisions, strategy, marketing, brand) is the private repo `EZCLICKAI-LLC/ezclick-brain`, cloned as a sibling of this repo: `../ezclick-brain`. If it's missing, clone it there: `git clone https://github.com/EZCLICKAI-LLC/ezclick-brain.git ../ezclick-brain`.

- **Before making any edits, and before planning, strategy, marketing, pricing or product work,** pull the brain (`git -C ../ezclick-brain pull --rebase -q`) and read it for context: `DECISIONS.md` and `BRAND.md` always, then whichever of `STRATEGY.md`, `MARKETING.md`, `PRODUCTS.md` and `OPEN_QUESTIONS.md` touch the work. This applies to every session, including unattended loop rounds. Follow what it says; if the task contradicts a decision there, say so instead of silently going against it.
- **When a plan, decision, strategy, price, pitch line, brand rule or open question is made or changed in this session,** write it to the brain in the same session:
  - a dated line at the end of `DECISIONS.md`, with who decided
  - the topic file it changes
  - a line at the top of `CHANGELOG.md` for a shipped feature or a finished phase
  - then `git pull --rebase`, commit and push the brain repo
- Write decisions and plans, not every code change. Never write student data, secrets or personal details.
- **The brain wins over local memory.** If they disagree, the brain is right; update the memory.
- **Unattended loop rounds** (sessions started by a loop script such as `loop.sh`) read the brain like any session, but don't write to it: the next attended session adds what they finished, so check the repo's progress log against `CHANGELOG.md` when you start.
