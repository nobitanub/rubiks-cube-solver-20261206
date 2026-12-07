# Rubik's Cube solver v4 — make.fun `rubiks-cube-solver-01-run-20261206`

Two-phase Kociemba search (kit baseline, cubejs 1.3.2, MIT — see NOTICE),
run twice per cube — on the cube and on its inverse, best of both —
plus adaptive deepening: a cube still at 20+ moves gets one extra fresh
direct search at 20M nodes (max 6 extra searches, so total nodes are
bounded at 320M). Node budgets only, never the wall clock: two runs
write the same bytes.

## Scores

| set | v4 | v2 | baseline |
|---|---|---|---|
| practice (kit) | **702,992** | 698,131 | 585,405 |
| fresh set gen1 | **703,011** | 697,480 | — |
| fresh set gen2 | 722,969 | 722,969 | — |

Practice lengths: 19,20,20,20,19,20,20,18,19,16 (avg 19.1).
Local run ≈ 14 s; entry `main.ts` (md5 `94654effb76eef729f0f29cebbbf7fcb`).

## Files

- `main.ts` — the entry (`node /bot/main.ts`, Node 22)
- `cube.mjs`, `twophase.mjs` — the kit baseline's cubie model and solver
- `LICENSE` (MIT), `NOTICE`, `.makefun/owner.json`
