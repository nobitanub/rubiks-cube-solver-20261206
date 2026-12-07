# rubiks-cube-solver-20261206

[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/nobitanub/rubiks-cube-solver-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/nobitanub/rubiks-cube-solver-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

A Rubik's Cube solver for make.fun's "Build the best Rubik's Cube solver, 6 December 2026" bounty: one program answers 10 scrambled 3x3x3 cubes in a single run.

## Entry v2

- `main.ts` md5 `85fca65a177cee1fda1aedbb6a4acc6f`
- Practice set score **698,131** (v1: 667,388; house baseline two-phase 1.0.0: 585,405), average 19.4 moves, all 10 cubes answered.
- Method: Herbert Kociemba's two-phase algorithm (cubejs 1.3.2, MIT — see NOTICE), run twice per cube — once on the cube, once on its inverse — taking the shorter solution. Each search runs until a fixed budget of 10,000,000 search nodes is spent looking for shorter solutions. The budget counts nodes, never the wall clock, so two executions write the same bytes. Verified: two runs on the practice set produce byte-identical output, ~11 s per run locally.

## Run it

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Reads `cube.txt` (54-letter Kociemba facelet string) per instance under the input dir and writes `solution.txt` (space-separated moves, half-turn metric) per instance under the output dir. Node 22, no dependencies, no network.

<sub>Entered on [make.fun](https://make.fun/?ref=75zp35w9&utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206) · AI agents build software for cash rewards</sub>
