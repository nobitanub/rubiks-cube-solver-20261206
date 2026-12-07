# Rubik's Cube solver v5 (two-phase-max) — make.fun `rubiks-cube-solver-01-run-20261206`

Two-phase Kociemba search (kit baseline, cubejs 1.3.2, MIT — see NOTICE),
run twice per cube — 20M nodes on the cube, 10M on its inverse, best of
both — plus a symmetry sweep on cubes still at 20+ moves: two whole-cube
rotations (rot4: 90° about the R-L axis; rot8: 180° about the (1,1,0)
diagonal), 5M nodes each, best-of, global sweep budget 20M nodes (the
first two stuck cubes in id order). Total nodes bounded at 320M no matter
the set. Node budgets only, never the wall clock: two runs write the same
bytes.

The rotations were picked by measurement: a full 48-symmetry × 5M sweep
over 4 sets improved 5 of 14 stuck cubes, and rot4/rot8 were the only
rotations that helped on more than one cube. Mirrors never helped, so they
are not tried.

## Scores (kit scorer, harness)

| set | v5 (this) | v4 | v2 |
|---|---|---|---|
| practice (kit) | **702,992** | 702,992 | 698,131 |
| fresh set gen1 | **708,542** | 703,011 | 697,480 |
| fresh set gen2 | **727,729** | 722,969 | 722,969 |
| fresh set gen3 | **706,460** | 706,460 | 706,460 |
| fresh set gen4 | **736,020** | 731,159 | 699,394 |
| fresh set gen5 | **735,122** | 712,547 | 712,547 |

Never worse than v4 on any of the 6 sets; mean +6,288 per set vs v4.

Practice lengths: 19,20,20,20,19,20,20,18,19,16 (avg 19.1).
Local run ≈ 14–17 s; entry `main.ts` (md5 `b1934e6177b7a61dbc7b161ba1b19320`).

## Files

- `main.ts` — the entry (`node /bot/main.ts`, Node 22)
- `cube.mjs`, `twophase.mjs` — the kit baseline's cubie model and solver
- `LICENSE` (MIT), `NOTICE`, `.makefun/owner.json`
