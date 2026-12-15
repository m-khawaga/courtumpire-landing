# Quick Practice animation authoring

The activity catalogue and `scripts/practice-plans.mjs` own the coaching rules and timings of the practice blocks. Film time is in seconds and is independent of assigned practice minutes. The 12 new definitions live in `practice/sequences/`. The two reviewed pilots keep their own sequences in `practice/drill-sequences.mjs`.

## Authoring one drill

1. Read the existing activity, including the diagram, rotations, variations and safety notes. Register its ID and opening description in `practice/illustrations.mjs`. The loader accepts only registered IDs.
2. Export a call to `define` in a file named after the ID. Give each player a path of [seconds, foot x, foot y] on the 440 × 518 court. Keep A on the near side, B opposite in singles, and A/B near and C/D far in doubles. A team sheet can regroup the same characters during an explicitly labelled break. Its last field lists partners in row order.
3. Put contacts and dead balls in `hits`. The shared compiler derives contact positions from the sprite, foot position, racket side and incoming ball. A fraction between zero and one locates the first bounce. Zero takes the next ball in the air. One ends on the first landing. A following empty player marks a dead ball. A final destination after the duration gives a live shot somewhere to go during replay. Use the optional arc for a high lob. A sixth field can update the scoreboard at the bounce. Use a separate cue for points decided on the second bounce. End on a meaningful landing, contact or reset. The final hold displays “Replay next” before the loop.
4. Use `zones` for shaded rectangles, `moves` for timed movement arrows and `splits` for timed split steps. Set a cue at zero, add chapter labels to the meaningful decisions and choose six timestamps, titles and short annotations for `panels`. The opening still uses time zero. The print opening uses the first teaching panel so the ball path and landing are visible.
5. Update the version suffix on changed assets, entry points and transitive imports together. Regenerate the committed HTML and inspect the outputs. Keep downloads inside the website-only capability gate.

## Coaching choices

- **mini-court-depth-ladder**. Start short. Earn one step back together after six returns. The sixth return is stopped at the far end. The next rally starts with a fresh drop-feed.
- **serve-return-target**. Serve diagonally. Return deep and stop on the first bounce. Two successful points show separate totals. Each serve can have two attempts.
- **crosscourt-change-line**. Build three diagonal returns before A chooses a comfortable ball to redirect. A takes the first available change. B wins this example, then feeds the next point.
- **team-consistency**. Call the middle early. Count eight consecutive returns together and involve all four. The feed is excluded. B calls the middle first in this example. The eighth return is followed by a missed reply.
- **net-baseline-teams**. One pair volleys, one pair defends from deep. Trade jobs after four points. The first rally is shown in full. Points two to four are condensed before both pairs exchange roles on their own ends.
- **doubles-partner-rotation**. Six points per pairing. Each server serves two consecutive points. Keep the order across rounds. Round changes are shown on a team sheet with new partners side by side. The later turns continue A → C → B → D, including C on returning to AB/CD.
- **approach-and-first-volley**. Follow a short ball forward. Split as B hits, then place the first volley. Each attempt ends at the first volley bounce. Two successful attempts illustrate four points towards a possible ten, before the five-attempt role swap.
- **serve-plus-one-decision**. Recover after the serve. Play one safe groundstroke away from the receiving corner. Both returns are manageable through the middle. The examples score all three actions and stop at the third-shot bounce.
- **paired-approach-transition**. Advance in separate lanes. Split together before the first defensive reply. Both attackers arrive balanced before C replies. This observation is separate from the rally point.
- **doubles-lob-switch-point**. Call the switch early. The back player takes the lob after a bounce and opens play. Both the starting net half and the player at net alternate. D feeds the mirrored example. A safely abandoned lob is replayed.
- **middle-then-wide-doubles**. Land four returns deep through the middle. Then use the full doubles width. Each central return counts on landing. The feed is excluded. C takes the first wide option only after the fourth landing.
- **pressure-point-team-budget**. One bonus call per pair each round. Call before play and win the point to score two. AB win their called point. CD spend theirs on the next point and lose, so AB earn just one. The final board skips to the next eight-point round.

Only the near teal player has an approved overhead service sequence. Later servers and partnerships are explained with cues and team sheets. Groundstrokes and footwork use the existing artwork with eased position changes, mirrored stances and original stroke poses. No alternate running cycle or dedicated backhand artwork was added.

## Generate and verify

Run from the repository root with project development dependencies installed. The authoring tools use a local Playwright browser, Sharp and Python with ReportLab. The production site and Pages build use the committed images and PDFs.

- Run `node scripts/drill-frames.cjs` to re-render the new opening images, ink-friendly panels and metadata. Set `CHROME_BIN` to the browser executable if needed. Pass one or more new IDs for a partial render. The default leaves pilot artwork untouched.
- Run `python scripts/drill-handouts.py` to compose A4 handouts from the local panels in `.local-review/panels`. Check the six positions, player labels, grayscale contrast and coaching copy with a PDF viewer.
- Run `npm run build`, `npm run lint`, `npm test` and `npm run test:seo`. Review the generated diff for unrelated local build drift.
- With a Playwright Chromium installation or `BROWSER_CHANNEL=msedge`, run `node tests/quick-drills.cjs`. Set `DRILL_PROOF` to a directory to record the six courts, schematic, desktop, mobile and both embedded themes per drill.
- Run the browser files in `tests/` for `drill-pilot.cjs`, `inline-drills.cjs`, `mobile-practice.cjs`, `practice-plans.cjs`, `practice-export.cjs` and `browser-plan.cjs`. Compare a freshly opened session with a saved one and verify each preset in courtside mode.
