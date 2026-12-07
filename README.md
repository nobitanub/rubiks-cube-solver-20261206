# Rubik's Cube solver v7 (two-phase-max, sweep-wide + rot9) — make.fun `rubiks-cube-solver-01-run-20261206`

Two-phase Kociemba search (kit baseline, cubejs 1.3.2, MIT — see NOTICE),
run twice per cube — 20M nodes on the cube, 10M on its inverse, best of
both — plus a symmetry sweep on cubes still at 20+ moves: whole-cube
rotations, 5M nodes each, best-of, global sweep budget 50M nodes. The
first two stuck cubes (in id order) are swept with three rotations
(rot4: 90° about the R-L axis; rot8: 180° about the (1,1,0) diagonal;
rot9: 90° about the F-B axis); the next two stuck cubes with rot4 and
rot8, as in v6. Total nodes bounded at 350M no matter the set. Node
budgets only, never the wall clock: two runs write the same bytes.

The rot9 extension is a strict superset of v6's searches, so v7 can never
score below v6 on any set. rot9 was picked by measurement: over 8 sets it
hits where rot4/rot8 miss (gen3 i003 21->19, gen6 i001 20->19), while
replacing rot8 with rot9 loses gen5 and gen7. Mirrors never helped, so
they are not tried.

## Scores (kit scorer, harness)

| set | v7 (this) | v6 | v5 | delta vs v6 |
|---|---|---|---|---|
| practice (kit) | **707,227** | 707,227 | 702,992 | 0 |
| fresh set gen1 | **708,542** | 708,542 | 708,542 | 0 |
| fresh set gen2 | **727,729** | 727,729 | 727,729 | 0 |
| fresh set gen3 | **720,935** | 710,643 | 706,460 | +10,292 |
| fresh set gen4 | **736,020** | 736,020 | 736,020 | 0 |
| fresh set gen5 | **740,653** | 740,653 | 735,122 | 0 |
| fresh set gen6 | **711,735** | 706,204 | 706,204 | +5,531 |
| fresh set gen7 | **720,552** | 720,552 | 703,011 | 0 |
| fresh set gen8 | **706,230** | 706,230 | 701,470 | 0 |
| fresh set gen9 | **728,088** | 728,088 | 717,796 | 0 |

Never worse than v6 on any of the 10 sets (2 wins, 8 ties,
0 losses); mean +1,583 per set vs v6 over 10 sets (+1,978 over the
8 selection sets). gen8/gen9 were drawn after the v7
idea was chosen — unbiased validation (see `../REPORT.md`):
both tie v6 there, both beat v5 (+4,760 / +10,292).

Practice lengths: 19,20,20,20,19,19,20,18,19,16 (avg 19.0).
Local run ≈ 18 s; worst-case sandbox ≈ 53.5 s of the 60 s limit
(3× local rate on the 350M-node cap — the hard limit is ~54 s).

## Files

- `main.ts` — the entry (`node /bot/main.ts`, Node 22)
- `cube.mjs`, `twophase.mjs` — the kit baseline's cubie model and solver
- `LICENSE` (MIT), `NOTICE`, `.makefun/owner.json`
