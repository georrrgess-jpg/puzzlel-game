# v10 "AAA update": status and recovery notes

Goal: a large update that makes the game look and feel like a top mobile puzzle game: appearance, animation,
rewards, and levels that feel new (twists) rather than renumbered.

## Safety protocol
- `gh-pages` (the live game) is only updated with a build that passed tools/regress.cjs, tools/twists.cjs,
  tools/solve-all.cjs and tools/matrix.cjs. Until then the live game stays on v9.1 (ec7aff3).
- Work lands on `claude/intelligent-dijkstra-ezmh7r` in small validated merges, pushed after each one, so a stop
  at any point loses at most the package in flight.
- Parallel work happens in git worktrees (one per package). A package is merged only after its own tests pass.

## Packages
| Package | Files | State |
|---|---|---|
| Groundwork: twist scheduler, level names, stubs, tools/twists.cjs | js/core.js, js/ui.js | done (8e596a8) |
| Twists: 3 per mode x 6 modes | js/modes/*, css/modes/* | all 18 merged (208de31), twists + solve-all pass |
| Identity: intro card, names, map nodes, world theming | js/identity.js, css/identity.css | merged, regress passes |
| Rewards: win sequence, chest reveal, level up, fail card | js/rewards.js, css/rewards.css | merged, regress + economy pass |
| Polish: SVG icons, titles, HUD, menus, board frames | js/icons.js, js/polish.js, css/polish.css, index.html | merged |
| Juice: press feedback, transitions, combo meter | js/juice.js, css/juice.css | merged; full build passes regress + twists |
| Final critic + fixer (8e73209), BG start race fix, README, sw.js pop-v44, publish | | released: regress, twists, solve-all, matrix (12 devices) all pass |

## Resuming
If work stops midway: check this table, `git log`, and `git worktree list` for unmerged package branches. Merge the
finished ones (mode twists first; they touch only their own files), run the tools above, then bump sw.js VERSION,
update README and publish.
