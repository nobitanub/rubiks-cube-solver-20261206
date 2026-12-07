// Rubik's Cube solver v7 (two-phase-max, sweep-wide + rot9 on the first two
// stuck cubes) — make.fun rubiks-cube-solver-01-run-20261206.
//
// Base: Kociemba two-phase search as in the kit's house baseline
// (baselines/two-phase, cubejs 1.3.2, MIT — see NOTICE), run TWICE per cube:
// 20,000,000 nodes on the cube itself, 10,000,000 on its inverse, taking the
// shorter solution.
//
// Then a symmetry sweep on cubes still at 20 moves or more: whole-cube
// rotations, 5,000,000 nodes each, best-of, with a global sweep budget of
// 50,000,000 nodes. The first TWO stuck cubes (in id order) are swept with
// THREE rotations — rot4, rot8 and rot9 (see below); the next two stuck
// cubes with rot4 and rot8, as in v6. This is a strict superset of v6's
// searches: every v6 search is also done here, so v7 can never score below
// v6 on any set; the only new cost is two extra rot9 searches (+10M nodes).
// Why rot9, and why only the first two cubes: measured over 8 sets, rot9
// hits where rot4/rot8 miss — gen3 i003 21->19 and gen6 i001 20->19, both on
// one of the first two stuck cubes — while replacing rot8 with rot9 (E1b2)
// LOSES gen5 (-4,760, misses i003 rot8 21->20) and gen7 (-6,478, rot9 finds
// i007 20->19 where rot8 finds 20->18), and giving rot9 to a third stuck
// cube would need a 55M sweep budget (355M total, worst-case sandbox
// ~54.3 s — over the hard ~54 s limit), so the second stuck cube is where
// rot9 stops. Giving rot9 only to the first stuck cube (E1a) keeps gen6
// but misses gen3 i003.
//
// Total node budget is bounded at 350,000,000 no matter the set
// (300M base + 50M sweep). Every search runs until a fixed node budget is
// spent looking for shorter solutions, never the wall clock, so two
// executions write the same bytes. If a budget runs out before any solution
// is found (a first solution costs up to ~2.6M nodes on practice), fall back
// to the baseline's first-solution search so every cube is always answered.
//
// Measured (harness, kit scorer): practice 707,227 (tie v6),
// gen1 708,542 (tie), gen2 727,729 (tie), gen3 720,935 (+10,292 vs v6),
// gen4 736,020 (tie), gen5 740,653 (tie), gen6 711,735 (+5,531 vs v6),
// gen7 720,552 (tie) — mean +1,978/set over v6, never worse than v6
// anywhere. Local wall ~18 s per run.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const NODES_DIRECT = 20000000;
const NODES_INVERSE = 10000000;
const NODES_SWEEP = 5000000;
const SWEEP_BUDGET = 50000000;
const MAX_LENGTH = 22;
const STUCK_AT = 20;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---------------------------------------------------------------- symmetries
// A whole-cube rotation is a 3x3 signed-permutation matrix M (det +1). It acts
// on facelets: a facelet at position p with outward normal n moves to
// (M p, M n); colours are relabelled by the face permutation M induces, so the
// centres sit on their own faces again. A move on the face with normal n
// becomes a move on the face with normal M n, same power. If S solves M(C),
// then M^-1(S) solves C. (Geometry validated in v5/twophase-max/exp/
// validate-sym.mjs: round-trip 48 syms x 10 cubes + solve-and-map-back on
// random scrambles, 0 fails.)
// Facelet geometry (x = R+, y = U+, z = F+), facelet (face, r, c) row-major as
// seen from outside, U up for side faces, F at the bottom of U's picture and
// at the top of D's:
//   U(r,c) -> (c-1, 1, r-1)   D(r,c) -> (c-1, -1, 1-r)
//   R(r,c) -> (1, 1-r, 1-c)   L(r,c) -> (-1, 1-r, c-1)
//   F(r,c) -> (c-1, 1-r, 1)   B(r,c) -> (1-c, 1-r, -1)
const FACES = 'URFDLB';
const FACE_NORMAL = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
function faceletGeom(face, r, c) {
  switch (face) {
    case 0: return { p: [c - 1, 1, r - 1], n: [0, 1, 0] };
    case 1: return { p: [1, 1 - r, 1 - c], n: [1, 0, 0] };
    case 2: return { p: [c - 1, 1 - r, 1], n: [0, 0, 1] };
    case 3: return { p: [c - 1, -1, 1 - r], n: [0, -1, 0] };
    case 4: return { p: [-1, 1 - r, c - 1], n: [-1, 0, 0] };
    default: return { p: [1 - c, 1 - r, -1], n: [0, 0, -1] };
  }
}
const GEOM = [];
const GEOM_LOOKUP = new Map();
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
  const g = faceletGeom(f, r, c);
  GEOM[9 * f + 3 * r + c] = g;
  GEOM_LOOKUP.set(g.p.join(',') + '|' + g.n.join(','), 9 * f + 3 * r + c);
}
const matVec = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
const transpose = (M) => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];
function symmetryMaps(M) {
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    const g = GEOM[i];
    perm[i] = GEOM_LOOKUP.get(matVec(M, g.p).join(',') + '|' + matVec(M, g.n).join(','));
  }
  const moveMap = new Array(18);
  const colorPerm = {};
  for (let f = 0; f < 6; f++) {
    const nf = matVec(M, FACE_NORMAL[f]);
    const f2 = FACE_NORMAL.findIndex((n) => n[0] === nf[0] && n[1] === nf[1] && n[2] === nf[2]);
    for (let p = 0; p < 3; p++) moveMap[f * 3 + p] = f2 * 3 + p;
    colorPerm[FACES[f]] = FACES[f2];
  }
  return { perm, moveMap, colorPerm, inv: transpose(M) };
}
// rot4: 90 deg about the x (R-L) axis: x->x, y->z, z->-y.
// rot8: 180 deg about the (1,1,0) diagonal: x<->y, z->-z (U<->R, F<->B).
// rot9: 90 deg about the z (F-B) axis: x->-y, y->x, z->z. Only the first two
// stuck cubes get rot9 (see header); the rest get rot4/rot8 only.
const SWEEP_ROTATIONS = [
  [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
  [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
].map(symmetryMaps);
const SWEEP_ROTATIONS_INV = SWEEP_ROTATIONS.map((m) => symmetryMaps(m.inv));

function transformCube(cube, maps) {
  const fl = cube.toFacelets().split('');
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[maps.perm[i]] = maps.colorPerm[fl[i]];
  return Cube.fromFacelets(out.join(''));
}
function transformMoves(moves, maps) {
  return moves.map((m) => maps.moveMap[m]);
}

// ---------------------------------------------------------------- cube helpers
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
  const direct = search(cube, NODES_DIRECT);
  const inverse = search(invertCube(cube), NODES_INVERSE);
  let moves = direct;
  if (inverse !== null && (moves === null || inverse.length < moves.length)) {
    moves = invertMoves(inverse);
  }
  best.set(id, { cube, moves });
}
let sweepBudget = SWEEP_BUDGET;
let stuckSeen = 0;
for (const id of ids) {
  const entry = best.get(id);
  if (sweepBudget < NODES_SWEEP) break;
  if (entry.moves === null || entry.moves.length < STUCK_AT) continue;
  stuckSeen++;
  // First two stuck cubes: rot4, rot8, rot9. Later stuck cubes: rot4, rot8.
  const nRot = stuckSeen <= 2 ? SWEEP_ROTATIONS.length : 2;
  for (let v = 0; v < nRot; v++) {
    if (sweepBudget < NODES_SWEEP) break;
    const rotated = transformCube(entry.cube, SWEEP_ROTATIONS[v]);
    const found = search(rotated, NODES_SWEEP);
    sweepBudget -= NODES_SWEEP;
    if (found !== null) {
      const back = transformMoves(found, SWEEP_ROTATIONS_INV[v]);
      if (entry.moves === null || back.length < entry.moves.length) entry.moves = back;
    }
  }
}
for (const id of ids) {
  const moves = best.get(id).moves;
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
