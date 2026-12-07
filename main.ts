// Rubik's Cube solver v2 — make.fun rubiks-cube-solver-01-run-20261206.
//
// Kociemba two-phase search as in the kit's house baseline
// (baselines/two-phase, cubejs 1.3.2, MIT — see NOTICE), run TWICE per cube:
// once on the cube itself, once on its inverse, taking the shorter
// solution. The two searches explore different trees, and on the practice
// set the inverse alone scores higher than the direct search alone
// (688,792 vs 667,388 at the same budget); the best of both is better
// still. Each search runs until a fixed budget of 10,000,000 nodes is
// spent looking for shorter solutions, never the wall clock, so two
// executions write the same bytes. If the budget runs out before any
// solution is found (a first solution costs up to ~2.6M nodes on
// practice), fall back to the baseline's first-solution search so every
// cube is always answered.
//
// Measured on the practice set: average 19.4 moves, score 698,131
// (v1: 19.7 moves, 667,388; baseline: 21.9 moves, 585,405),
// ~9 s per run locally.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const NODES_PER_SOLVE = 10000000;
const MAX_LENGTH = 22;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The inverse of a cube state: the cube followed by its inverse is solved. */
function invertCube(c) {
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    cp[c.cp[i]] = i;
    co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[c.ep[i]] = i;
    eo[c.ep[i]] = c.eo[i];
  }
  return new Cube({ cp, co, ep, eo });
}

/** The inverse of a move sequence: reverse the order, invert each move. */
function invertMoves(moves) {
  return moves
    .slice()
    .reverse()
    .map((m) => {
      const p = m % 3;
      return ((m / 3) | 0) * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1);
    });
}

/** The shortest solution the search finds for `cube`, or null when none fits. */
function search(cube) {
  const { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_SOLVE, first: false });
  if (moves !== null) return moves;
  return solve(cube, { maxLength: MAX_LENGTH, first: true }).moves;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const direct = search(cube);
  const inverse = search(invertCube(cube));
  let moves = direct;
  if (inverse !== null && (moves === null || inverse.length < moves.length)) {
    moves = invertMoves(inverse);
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
