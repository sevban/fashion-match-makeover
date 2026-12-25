import { findMatches, findMoves, isCombo, swapValue, type Move } from './matches';
import {
  COLS, KINDS, ROWS, cellAt, colOf, rowOf,
  type Blast, type Clear, type Grid, type Piece, type Rng, type Special, type Step, type Turn,
} from './types';

const SWEEP_MS = 32;
const BOX_MS = 45;
const BALL_WAIT_MS = 180;
const BALL_EACH_MS = 22;
const POINTS_PER_PIECE = 20;
const CREATE_BONUS: Record<Special, number> = { none: 0, row: 60, col: 60, box: 100, ball: 200 };

export interface SavedBoard {
  cells: [kind: number, special: Special][];
  score: number;
}

/**
 * The rules, with no drawing. A swap settles the whole board at once and returns the steps it took,
 * so the view can play them back at its own speed.
 */
export class Board {
  grid: Grid = [];
  score = 0;
  private nextId = 1;

  constructor(private rng: Rng = Math.random, saved?: SavedBoard) {
    if (saved) {
      this.grid = saved.cells.map(([kind, special]) => this.make(kind, special));
      this.score = saved.score;
      if (findMatches(this.grid).length || !findMoves(this.grid).length) this.rearrange();
    } else {
      this.fill();
    }
  }

  save(): SavedBoard {
    return { cells: this.grid.map((p) => [p!.kind, p!.special]), score: this.score };
  }

  hint(): Move | null {
    return findMoves(this.grid).reduce<Move | null>((best, m) => (!best || m.value > best.value ? m : best), null);
  }

  swap(a: number, b: number): Turn {
    if (swapValue(this.grid, a, b) === 0) return { valid: false, steps: [], shuffle: null };

    const combo = isCombo(this.grid, a, b);
    [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]];
    const steps: Step[] = [combo ? this.comboStep(a, b) : this.matchStep(1, [b, a])!];
    for (let step; (step = this.matchStep(steps.length + 1, [])); ) steps.push(step);
    this.score += steps.reduce((sum, s) => sum + s.points, 0);

    return { valid: true, steps, shuffle: findMoves(this.grid).length ? null : this.rearrange() };
  }

  private make(kind = Math.floor(this.rng() * KINDS.length), special: Special = 'none'): Piece {
    return { id: this.nextId++, kind, special };
  }

  /** A fresh board with no ready-made matches and at least one move. */
  private fill() {
    do {
      this.grid = [];
      for (let cell = 0; cell < COLS * ROWS; cell++) {
        const banned = [
          colOf(cell) >= 2 && this.grid[cell - 1]!.kind === this.grid[cell - 2]!.kind ? this.grid[cell - 1]!.kind : -1,
          rowOf(cell) >= 2 && this.grid[cell - COLS]!.kind === this.grid[cell - 2 * COLS]!.kind ? this.grid[cell - COLS]!.kind : -1,
        ];
        const allowed = KINDS.map((_, k) => k).filter((k) => !banned.includes(k));
        this.grid.push(this.make(allowed[Math.floor(this.rng() * allowed.length)]));
      }
    } while (!findMoves(this.grid).length);
  }

  /** Move the same pieces around until there is a move and no match. */
  private rearrange(): { id: number; to: number }[] {
    for (let attempt = 0; ; attempt++) {
      for (let i = this.grid.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [this.grid[i], this.grid[j]] = [this.grid[j], this.grid[i]];
      }
      // A set of pieces that cannot be arranged is only possible in theory: change some kinds.
      if (attempt > 200) for (const p of this.grid) if (p!.special === 'none') p!.kind = this.make().kind;
      if (!findMatches(this.grid).length && findMoves(this.grid).length) break;
    }
    return this.grid.map((p, to) => ({ id: p!.id, to }));
  }

  private emptyStep(chain: number): Step {
    return { chain, points: 0, transforms: [], clears: [], blasts: [], created: [], falls: [], spawns: [] };
  }

  private matchStep(chain: number, swapped: number[]): Step | null {
    const matches = findMatches(this.grid);
    if (!matches.length) return null;
    const step = this.emptyStep(chain);
    const into = new Map<number, number>();
    const seeds: Hit[] = [];
    for (const m of matches) {
      for (const cell of m.cells) seeds.push({ cell, delay: 0 });
      if (m.earns === 'none') continue;
      const cell = swapped.find((c) => m.cells.includes(c)) ?? m.center;
      step.created.push({ cell, piece: this.make(m.earns === 'ball' ? -1 : m.kind, m.earns) });
      for (const c of m.cells) into.set(c, cell);
    }
    this.blow(step, seeds, new Set());
    for (const c of step.clears) {
      if (c.delay === 0 && into.has(c.cell)) c.into = into.get(c.cell);
    }
    return this.finish(step);
  }

  /** Two special pieces swapped together, or a disco ball swapped with anything. */
  private comboStep(a: number, b: number): Step {
    const step = this.emptyStep(1);
    const p = this.grid[b]!;
    const q = this.grid[a]!;
    const used = new Set([p.id, q.id]);
    const seeds: Hit[] = [{ cell: a, delay: 0 }, { cell: b, delay: 0 }];
    const pair = [p.special, q.special];

    if (p.special === 'ball' && q.special === 'ball') {
      this.fire(step, seeds, 'all', b, 0, 0);
    } else if (pair.includes('ball')) {
      const other = p.special === 'ball' ? q : p;
      const ballCell = p.special === 'ball' ? b : a;
      if (other.special !== 'none') {
        for (const piece of this.grid) {
          if (piece!.kind !== other.kind || piece!.special !== 'none') continue;
          piece!.special = other.special === 'box' ? 'box' : this.rng() < 0.5 ? 'row' : 'col';
          step.transforms.push({ id: piece!.id, piece: { ...piece! } });
        }
        used.delete(other.id);
      }
      seeds.splice(0, 2, { cell: ballCell, delay: 0 });
      this.fire(step, seeds, 'ball', ballCell, 0, 0, other.kind);
    } else if (pair.every((s) => s === 'box')) {
      this.fire(step, seeds, 'box', b, 0, 2);
    } else {
      const reach = pair.includes('box') ? 1 : 0;
      this.fire(step, seeds, 'row', b, 0, reach);
      this.fire(step, seeds, 'col', b, 0, reach);
    }
    this.blow(step, seeds, used);
    return this.finish(step);
  }

  /** Clear every seed, setting off any special piece that gets hit. `used` pieces have gone off already. */
  private blow(step: Step, queue: Hit[], used: Set<number>) {
    const done = new Set<number>();
    while (queue.length) {
      const next = queue.reduce((best, h, i) => (h.delay < queue[best].delay ? i : best), 0);
      const { cell, delay } = queue.splice(next, 1)[0];
      const piece = this.grid[cell];
      if (!piece || done.has(cell)) continue;
      done.add(cell);
      const clear: Clear = { id: piece.id, cell, delay };
      step.clears.push(clear);
      if (piece.special === 'none' || used.has(piece.id)) continue;
      this.fire(step, queue, piece.special, cell, delay, piece.special === 'box' ? 1 : 0);
    }
    for (const cell of done) this.grid[cell] = null;
  }

  private fire(step: Step, queue: Hit[], type: Blast['type'], cell: number, delay: number, reach: number, kind = -1) {
    const row = rowOf(cell);
    const col = colOf(cell);
    const hits: Hit[] = [];
    const every = this.grid.map((_, c) => c).filter((c) => c !== cell && this.grid[c]);
    if (type === 'row') {
      for (const c of every) if (Math.abs(rowOf(c) - row) <= reach) hits.push({ cell: c, delay: delay + Math.abs(colOf(c) - col) * SWEEP_MS });
    } else if (type === 'col') {
      for (const c of every) if (Math.abs(colOf(c) - col) <= reach) hits.push({ cell: c, delay: delay + Math.abs(rowOf(c) - row) * SWEEP_MS });
    } else if (type === 'box' || type === 'all') {
      for (const c of every) {
        const far = Math.max(Math.abs(rowOf(c) - row), Math.abs(colOf(c) - col));
        if (type === 'all' || far <= reach) hits.push({ cell: c, delay: delay + far * BOX_MS });
      }
    } else {
      const target = kind >= 0 ? kind : this.commonestKind();
      every
        .filter((c) => this.grid[c]!.kind === target)
        .forEach((c, i) => hits.push({ cell: c, delay: delay + BALL_WAIT_MS + i * BALL_EACH_MS }));
    }
    queue.push(...hits);
    step.blasts.push({ type, cell, delay, reach, targets: hits.map((h) => h.cell) });
  }

  private commonestKind(): number {
    const count = KINDS.map((_, k) => this.grid.filter((p) => p?.kind === k).length);
    return count.indexOf(Math.max(...count));
  }

  /** Place new special pieces, let everything fall, and top up the columns. */
  private finish(step: Step): Step {
    for (const { cell, piece } of step.created) this.grid[cell] = piece;
    for (let col = 0; col < COLS; col++) {
      let floor = ROWS - 1;
      for (let row = ROWS - 1; row >= 0; row--) {
        const from = cellAt(row, col);
        const piece = this.grid[from];
        if (!piece) continue;
        const to = cellAt(floor--, col);
        if (to === from) continue;
        this.grid[to] = piece;
        this.grid[from] = null;
        step.falls.push({ id: piece.id, from, to });
      }
      const drop = floor + 1;
      for (let row = floor; row >= 0; row--) {
        const piece = this.make();
        const to = cellAt(row, col);
        this.grid[to] = piece;
        step.spawns.push({ piece, to, drop });
      }
    }
    const bonus = step.created.reduce((sum, c) => sum + CREATE_BONUS[c.piece.special], 0);
    step.points = (step.clears.length * POINTS_PER_PIECE + bonus) * step.chain;
    return step;
  }
}

interface Hit {
  cell: number;
  delay: number;
}
