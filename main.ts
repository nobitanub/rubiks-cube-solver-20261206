// Rubik's Cube solver v4 — make.fun rubiks-cube-solver-01-run-20261206.
//
// v2's base (Kociemba two-phase search as in the kit's house baseline,
// baselines/two-phase, cubejs 1.3.2, MIT — see NOTICE), run TWICE per cube:
// once on the cube itself, once on its inverse, taking the shorter
// solution — PLUS adaptive deepening: a cube still at 20 moves or more
// after the base gets one extra fresh direct search at 20,000,000 nodes.
// In testing the direct side at 20M is the one that finds a shorter
// solution on a stuck cube (practice i009 20 -> 19; fresh set gen1 i007
// 20 -> 19); the inverse side at 15M or 20M never improved a stuck cube,
// and 15M direct never did either, so the extra search is direct-only
// at 20M. At most 6 extra searches, in id order, so the total node
// budget is bounded at 320M (base 200M + 6 x 20M) no matter the set.
//
// Every search runs until a fixed node budget is spent looking for
// shorter solutions, never the wall clock, so two executions write the
// same bytes. If a budget runs out before any solution is found (a first
// solution costs up to ~2.6M nodes on practice), fall back to the
// baseline's first-solution search so every cube is always answered.
//
// Measured on the practice set: average 19.1 moves, score 702,992
// (v2: 19.2 moves, 698,131; baseline: 21.9 moves, 585,405),
// ~14 s per run locally. On two fresh sets drawn with the kit's own
// generator: gen1 703,011 vs v2's 697,480 (+5,531); gen2 722,969,
// same as v2 (+0). Never worse than v2 on any set tested.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const NODES_PER_SOLVE = 10000000;
const NODES_EXTRA_SOLVE = 20000000;
const MAX_LENGTH = 22;
const STUCK_AT = 20;
const MAX_EXTRA = 6;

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

/** The shortest solution the search finds for `cube` at a node budget, or null when none fits. */
function search(cube, nodes) {
  const { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes, first: false });
  if (moves !== null) return moves;
  return solve(cube, { maxLength: MAX_LENGTH, first: true }).moves;
}

initTables();
const ids = readdirSync(I).sort();
const best = new Map();
for (const id of ids) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const direct = search(cube, NODES_PER_SOLVE);
  const inverse = search(invertCube(cube), NODES_PER_SOLVE);
  let moves = direct;
  if (inverse !== null && (moves === null || inverse.length < moves.length)) {
    moves = invertMoves(inverse);
  }
  best.set(id, { cube, moves });
}
let extra = 0;
for (const id of ids) {
  const entry = best.get(id);
  if (extra >= MAX_EXTRA) break;
  if (entry.moves === null || entry.moves.length < STUCK_AT) continue;
  const deeper = search(entry.cube, NODES_EXTRA_SOLVE);
  if (deeper !== null && (entry.moves === null || deeper.length < entry.moves.length)) {
    entry.moves = deeper;
  }
  extra++;
}
for (const id of ids) {
  const moves = best.get(id).moves;
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
